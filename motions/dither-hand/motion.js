/*
 * DITHER HAND
 * A procedural low-poly hand rotates in the centre of a warp field. The hand is
 * ray-marched (SDF) at one sample per 12 px cell, its luminance is quantised to
 * 5 shades and every cell draws a glyph (plus, pink square, circle, outlined
 * square, purple square). A grey wireframe of the same primitives sits on top,
 * 450 wireframe shards fly towards the camera, and a 10-sample spectral barrel
 * blur turns everything near the edges into rainbow streaks.
 * Hold the pointer (or Space) to speed time up to 20x; release to ease back.
 *
 * The hand is only the default model: `scene` swaps in any SDF (GLSL + uniforms + wireframe), `palette` gives
 * its materials their own glyph colours, and `layers` put flat canvases behind it.
 * `photos` replaces the model altogether: a picture, cut into the same glyph cells, that resolves cell by cell into
 * the photograph itself.
 *
 * DitherHand.mount(root, options) -> { destroy, seek, setSpeed, hold, setCell, render, project, state, levels }
 * DitherHand.wire -> line builders for a scene's wireframe
 */
(function (global) {
  "use strict";

  var DEFAULTS = {
    cell: 12,              // dither cell size in CSS px (source: 12)
    shades: 5,             // luminance steps = glyph count (source: lumShades 5)
    rotationSpeed: 0.65,   // hand rad per (scaled) second (source: elapsed * .65)
    dust: 450,             // shard count (source: amount 450)
    dustRange: [-12, 12],  // z travel of a shard (source)
    handFill: 0.9,         // hand height / visible height (source: .9 desktop, .7 mobile)
    handY: -5.3,           // hand base y in world units (source: -5.3 desktop, -4.3 mobile)
    speeds: [1, 2, 4, 10, 20], // speed button cycle (source)
    maxSpeed: 20,
    wireAlpha: 0.22,       // wireframe opacity (source is fluid/audio driven)
    bloom: 0.9,
    aberration: 1.1,       // spectral barrel strength at 1x (source: 1.1 + (scale-1)*.45)
    streak: 4.5,           // multiplier on the barrel offset (ours; the source streaks read longer than its formula)
    shardSize: 2.4,        // shard geometry radius (stand-in for the source's dust.glb)
    maxDpr: 1.5,
    // ---- for other models and other businesses; the defaults are the hand ----
    scene: null,           // { glsl, declare, uniforms(), place, wire, bounds, steps, ambient, glass } (see README)
    palette: null,         // per material { border, paper, line, mid, fill } as [r,g,b], or null = see-through
    layers: [],            // { canvas, rect: [x, y, w, h] in CSS px, dirty } drawn behind the model
    photos: [],            // { textures, glsl, declare, uniforms(), at, paper, gamma }: photographs instead of a model (see README)
    fit: null,             // function({ w, h, unit }) -> { scale, x, y } in world units (+ streak, 0-1); read every frame
    yaw: null,             // function(elapsed) -> radians, instead of the steady turn
    pitch: 0,              // camera looks down on the model by this much (radians)
    cellMin: null,         // smallest cell setCell() may ask for (sizes the ray texture once)
    baseSpeed: 1,          // clock speed when nobody holds
    holdRate: [0.02, 0.6], // how fast the target climbs while held: gentle start, then the kick
    holdTime: 1,           // smooth time of the clock while held (s)
    releaseTime: 1,        // and while it eases back (s)
    input: true,           // false = the caller decides what counts as holding, through hold()
    onFrame: null,         // function(dt, state) after the clock moved, before drawing
    shard: null,           // { verts: [x, y, z, shade]..., cull } solid triangles instead of the wire octahedron
    dustColors: null,      // shard colours; default = random
    dustBox: [8, 6],       // half width and half height the shards are spread over
    streakGain: 0.45,      // extra barrel strength per 1x of speed
    wireColor: null,       // [r,g,b], default the source's over-bright grey
    colors: {
      border: [0x4a, 0x13, 0x49],
      grey: [0xc0, 0xc0, 0xc0],
      pink: [0xff, 0x6e, 0xba],
      purple: [0x8c, 0x6e, 0xbe],
      bg: [8, 8, 8]
    }
  };

  // ---------- hand model (local units, base of the forearm at y = 0) ----------
  // capsules: [ax, ay, az, bx, by, bz, radius]
  var CAPS = [
    [-0.07, 0.00, 0.00, -0.06, 0.74, 0.00, 0.13],  // forearm (two capsules = flat wrist)
    [ 0.07, 0.00, 0.00,  0.07, 0.74, 0.00, 0.13],
    [-0.13, 1.12, 0.00, -0.14, 1.39, 0.01, 0.058], // index, straight up
    [-0.14, 1.39, 0.01, -0.15, 1.60, 0.02, 0.052],
    [ 0.01, 1.16, 0.00,  0.01, 1.25, 0.13, 0.058], // middle, curled
    [ 0.01, 1.25, 0.13,  0.01, 1.12, 0.21, 0.052],
    [ 0.12, 1.13, 0.00,  0.12, 1.21, 0.12, 0.055], // ring, curled
    [ 0.12, 1.21, 0.12,  0.12, 1.09, 0.19, 0.05],
    [ 0.21, 1.07, 0.00,  0.21, 1.14, 0.10, 0.048], // pinky, curled
    [ 0.21, 1.14, 0.10,  0.21, 1.04, 0.16, 0.044],
    [-0.17, 0.86, 0.04, -0.30, 0.99, 0.08, 0.066], // thumb, out to the side
    [-0.30, 0.99, 0.08, -0.37, 1.12, 0.09, 0.056]
  ];
  var PALM = { c: [0.02, 0.95, 0.0], h: [0.19, 0.19, 0.05], r: 0.06 };
  // enlarge everything above the wrist (y 0.74) by 1.25 and shorten the forearm,
  // so the hand reads big like the source while the model height stays the same
  (function () {
    var K = 1.25, W0 = 0.74, W1 = 0.51;
    function t(x, y, z) { return y < W0 - 1e-6 ? [x * 1.15, y * W1 / W0, z * 1.15] : [x * K, W1 + (y - W0) * K, z * K]; }
    CAPS.forEach(function (c, i) {
      var fore = i < 2, a = t(c[0], c[1], c[2]), b = t(c[3], c[4], c[5]);
      if (fore) { a = [c[0] * 1.15, 0, 0]; b = [c[3] * 1.15, W1 + 0.04, 0]; }
      CAPS[i] = [a[0], a[1], a[2], b[0], b[1], b[2], c[6] * (fore ? 1.15 : K)];
    });
    var pc = t(PALM.c[0], PALM.c[1], PALM.c[2]);
    PALM = { c: pc, h: PALM.h.map(function (v) { return v * K; }), r: PALM.r * K };
  })();
  var MODEL_H = 1.66; // forearm base to index tip

  // ---------- shaders ----------
  var VS_FULL = "#version 300 es\nlayout(location=0) in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }";

  // The hand as a scene: this is the shape `options.scene` has to follow.
  function handScene() {
    var capA = new Float32Array(CAPS.length * 4), capB = new Float32Array(CAPS.length * 4);
    CAPS.forEach(function (c, k) { capA.set([c[0], c[1], c[2], c[6]], k * 4); capB.set([c[3], c[4], c[5], 0], k * 4); });
    var still = { uCapA: capA, uCapB: capB, uPalmC: PALM.c, uPalmH: PALM.h, uPalmR: PALM.r };
    return {
      declare: "#define NC " + CAPS.length + "\nuniform vec4 uCapA[NC]; uniform vec4 uCapB[NC]; uniform vec3 uPalmC; uniform vec3 uPalmH; uniform float uPalmR;\n",
      glsl: "float map(vec3 p){ float d = rbox(p-uPalmC, uPalmH, uPalmR);\n" +
        "  for(int i=0;i<NC;i++){ d = smin(d, cap(p, uCapA[i].xyz, uCapB[i].xyz, uCapA[i].w), 0.045); } return d; }\n" +
        "float material(vec3 p){ return 0.; }\n",
      uniforms: function () { return still; },
      wire: buildWire(),
      bounds: [[-0.6, -0.2, -0.4], [0.6, 1.8, 0.45]]
    };
  }

  // model <-> world: turn round y, then tip towards the camera, then scale and offset
  var GLSL_POSE = "uniform float uTheta, uPitch, uS; uniform vec3 uOff;\n" +
    "vec3 rotY(vec3 v, float a){ float c=cos(a), s=sin(a); return vec3(c*v.x+s*v.z, v.y, -s*v.x+c*v.z); }\n" +
    "vec3 rotX(vec3 v, float a){ float c=cos(a), s=sin(a); return vec3(v.x, c*v.y-s*v.z, s*v.y+c*v.z); }\n" +
    "vec3 turnOut(vec3 v){ return rotX(rotY(v, uTheta), uPitch); }\n" +
    "vec3 turnIn(vec3 v){ return rotY(rotX(v, -uPitch), -uTheta); }\n";

  function modelFS(sc) {
    var glass = sc.glass != null;
    return "#version 300 es\nprecision highp float;\n" + (sc.declare || "") + GLSL_POSE +
      "uniform vec2 uView; uniform float uCell; uniform float uTan; uniform vec3 uBMin, uBMax; uniform float uAmbient;\n" +
      "out vec4 o;\n" +
      "float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }\n" +
      "float cap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-r; }\n" +
      "float rbox(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }\n" +
      sc.glsl +
      "vec3 nrm(vec3 p){ vec2 e=vec2(.002,0.); return normalize(vec3(map(p+e.xyy)-map(p-e.xyy), map(p+e.yxy)-map(p-e.yxy), map(p+e.yyx)-map(p-e.yyx))); }\n" +
      (glass ? "vec3 gnrm(vec3 p){ vec2 e=vec2(.002,0.); return normalize(vec3(glass(p+e.xyy)-glass(p-e.xyy), glass(p+e.yxy)-glass(p-e.yxy), glass(p+e.yyx)-glass(p-e.yyx))); }\n" : "") +
      "void main(){\n" +
      "  vec2 px = (gl_FragCoord.xy - .5) * uCell + .5*uCell;\n" + // cell centre in CSS px (bottom-left origin)
      "  vec2 ndc = px / uView * 2. - 1.;\n" +
      "  vec3 rd = normalize(vec3(ndc.x*uTan*uView.x/uView.y, ndc.y*uTan, -1.));\n" +
      "  vec3 ro = vec3(0.,0.,10.);\n" +
      "  vec3 lo = turnIn(ro - uOff) / uS;\n" +
      "  vec3 ld = turnIn(rd);\n" +
      // bounding box of the model
      "  vec3 inv=1./ld; vec3 t0=(uBMin-lo)*inv, t1=(uBMax-lo)*inv; vec3 tn=min(t0,t1), tf=max(t0,t1);\n" +
      "  float tN=max(max(tn.x,tn.y),tn.z), tF=min(min(tf.x,tf.y),tf.z);\n" +
      "  if(tF<0. || tN>tF){ o=vec4(0.); return; }\n" +
      "  float t=max(tN,0.); bool hit=false;\n" +
      "  for(int i=0;i<" + (sc.steps || 72) + ";i++){ vec3 p=lo+ld*t; float d=map(p); if(d<.0015){hit=true;break;} t+=d; if(t>tF) break; }\n" +
      // glass is what a ray meets when it hits nothing solid: only its rim is bright, its middle stays almost empty
      (glass ?
        "  if(!hit){ t=max(tN,0.);\n" +
        "    for(int i=0;i<48;i++){ vec3 p=lo+ld*t; float d=glass(p); if(d<.002){hit=true;break;} t+=d; if(t>tF) break; }\n" +
        "    if(hit){ float rim=1.-abs(dot(gnrm(lo+ld*t), ld)); o=vec4(rim*rim, " + sc.glass.toFixed(1) + "/255., 0., 1.); return; } }\n" : "") +
      "  if(!hit){ o=vec4(0.); return; }\n" +
      "  vec3 p=lo+ld*t; vec3 n=nrm(p);\n" +
      "  vec3 wp = turnOut(p*uS) + uOff;\n" +
      "  vec3 wn = turnOut(n);\n" +
      // the three source point lights (positions), used as rim/side lights
      "  vec3 l1=normalize(vec3(3.,16.,-1.)-wp), l2=normalize(vec3(-12.,2.,-2.)-wp), l3=normalize(vec3(0.,-4.,1.)-wp);\n" +
      "  float ao=clamp(map(p+n*.05)/.05,0.,1.)*.5+clamp(map(p+n*.12)/.12,0.,1.)*.5;\n" +
      "  float lum = uAmbient + .55*max(dot(wn,l1),0.) + .5*max(dot(wn,l2),0.) + .28*max(dot(wn,l3),0.);\n" +
      "  lum *= mix(.45, 1., ao);\n" +
      "  o = vec4(clamp(lum,0.,1.), material(p)/255., 0., 1.);\n" +
      "}";
  }

  // uPal holds five colours per material: border, paper, line, mid, fill. Alpha 0 = leave the cell see-through there.
  function glyphFS(nMat) {
    return "#version 300 es\nprecision highp float;\n" +
      "uniform sampler2D uHand; uniform float uCellPx; uniform float uShades; uniform vec4 uPal[" + nMat * 5 + "];\n" +
      "out vec4 o;\n" +
      "void main(){\n" +
      "  vec2 g = gl_FragCoord.xy / uCellPx; ivec2 ci = ivec2(floor(g));\n" +
      "  vec4 h = texelFetch(uHand, ci, 0);\n" +
      "  if(h.a < .025) discard;\n" +
      "  float lv = clamp(floor(h.r*uShades), 0., uShades-1.);\n" +
      "  int m = int(h.g*255.+.5)*5;\n" +
      "  vec2 f = fract(g); float e = max(1./12., 1./uCellPx);\n" +   // never thinner than a pixel, for small cells
      "  vec4 c = uPal[m+1];\n" +
      "  if(f.x<e || f.x>1.-e || f.y<e || f.y>1.-e) c = uPal[m];\n" +
      "  else {\n" +
      "    vec2 q = (f-e)/(1.-2.*e);\n" +
      "    if(lv<.5){ vec2 a=abs(q-.5); if((a.x<.056 && q.y>.01 && q.y<.98) || (a.y<.056 && q.x>.02 && q.x<.97)) c=uPal[m+2]; }\n" +
      "    else if(lv<1.5){ c=uPal[m+3]; }\n" +
      "    else if(lv<2.5){ if(length(q-.5)<.43) c=uPal[m+2]; }\n" +
      "    else if(lv<3.5){ if(q.x<.16||q.x>.84||q.y<.16||q.y>.84) c=uPal[m+2]; }\n" +
      "    else { c=uPal[m+4]; }\n" +
      "  }\n" +
      "  if(c.a < .5) discard;\n" +
      "  o = vec4(c.rgb,1.);\n" +
      "}";
  }

  var VS_LAYER = "#version 300 es\nlayout(location=0) in vec2 p; uniform vec4 uRect; out vec2 vUv;\n" +
    "void main(){ vec2 q = p*.5+.5; vUv = vec2(q.x, 1.-q.y); gl_Position = vec4(uRect.xy + q*uRect.zw, 0., 1.); }";
  var FS_LAYER = "#version 300 es\nprecision highp float; in vec2 vUv; uniform sampler2D uT; out vec4 o;\n" +
    "void main(){ vec2 s=step(vec2(0.),vUv)*step(vUv,vec2(1.)); o = texture(uT, vUv)*s.x*s.y; }";

  var VS_DUST = "#version 300 es\n" +
    "layout(location=0) in vec4 aV; layout(location=1) in vec3 aRand; layout(location=2) in vec3 aPos; layout(location=3) in vec3 aTint;\n" +
    "uniform mat4 uPV; uniform float uTime, uScale, uOpen, uZ0, uZ1, uTinted;\n" +
    "out vec3 vC;\n" +
    "float hash(float n){ return fract(sin(n)*43758.5453); }\n" +
    "void main(){\n" +
    "  float c = max(.1, aRand.y*.35)*2.;\n" +
    "  float g = (uTime + aRand.x)*c;\n" +
    "  float h = fract(g + aRand.x);\n" +
    "  float B = smoothstep(0.,.2,h)*(c*.3+1.)*uOpen;\n" +
    "  float a = g*920.; float cs=cos(a), sn=sin(a);\n" +
    "  vec3 v = aV.xyz*B; v = vec3(cs*v.x - sn*v.y, sn*v.x + cs*v.y, v.z);\n" +
    "  vec3 w = v*aPos.z + vec3(aPos.xy, 0.); w.z += mix(uZ0, uZ1, h);\n" +
    "  float sel = step(.98, hash(aRand.x*1e4));\n" +
    "  vC = uTinted > .5 ? aTint*aV.w : aRand * (1. + max(uScale-1.,0.)*sel);\n" +
    "  gl_Position = uPV * vec4(w,1.);\n" +
    "}";
  var FS_COL = "#version 300 es\nprecision highp float; in vec3 vC; out vec4 o; void main(){ o=vec4(vC,1.); }";

  // each wire vertex carries the number of the part it belongs to, so `place` can move parts on their own
  function wireVS(sc) {
    return "#version 300 es\nprecision highp float;\nlayout(location=0) in vec4 aV;\n" + (sc.place ? sc.declare || "" : "") + GLSL_POSE +
      "uniform mat4 uPV;\n" + (sc.place || "vec3 place(vec3 p, float part){ return p; }\n") +
      "void main(){ gl_Position = uPV*vec4(turnOut(place(aV.xyz, aV.w)*uS) + uOff, 1.); }";
  }
  var FS_WIRE = "#version 300 es\nprecision highp float; uniform float uA; uniform vec3 uInk; out vec4 o; void main(){ o=vec4(uInk, uA); }";

  // bloom: bright pass + 9-tap blur (direction uDir), quarter resolution
  var FS_BLUR = "#version 300 es\nprecision highp float;\n" +
    "uniform sampler2D uT; uniform vec2 uTexel; uniform vec2 uDir; uniform float uThr; uniform vec2 uOut;\n" +
    "out vec4 o;\n" +
    "vec3 bp(vec2 uv){ vec3 c=texture(uT,uv).rgb; float l=max(c.r,max(c.g,c.b)); return c*smoothstep(uThr,uThr+.35,l); }\n" +
    "void main(){ vec2 uv=gl_FragCoord.xy/uOut; vec3 s=vec3(0.); float w[5]=float[](.227,.195,.122,.054,.016);\n" +
    "  s += bp(uv)*w[0];\n" +
    "  for(int i=1;i<5;i++){ vec2 d=uDir*uTexel*float(i)*1.6; s += (bp(uv+d)+bp(uv-d))*w[i]; }\n" +
    "  o=vec4(s,1.); }";

  // final: spectral barrel blur (port of the source's 10-sample chromatic pass)
  var FS_FINAL = "#version 300 es\nprecision highp float;\n" +
    "uniform sampler2D uScene, uBloom; uniform vec2 uOut; uniform float uAmt; uniform float uBloomK;\n" +
    "out vec4 o;\n" +
    "vec2 barrel(vec2 n, float amt){ vec2 a=n-.5; return n + a*dot(a,a)*amt; }\n" +
    "vec3 spectrum(float t){ float lo=step(t,.5); float hi=1.-lo; float w=clamp(1.-abs(2.*clamp((t-1./6.)/(4./6.),0.,1.)-1.),0.,1.);\n" +
    "  return pow(vec3(lo,1.,hi)*vec3(1.-w,w,1.-w), vec3(1./2.2)); }\n" +
    "void main(){ vec2 uv=gl_FragCoord.xy/uOut; vec3 sum=vec3(0.), acc=vec3(0.);\n" +
    "  for(int i=0;i<10;i++){ float a=float(i)/10.; vec3 wgt=spectrum(a); sum+=wgt;\n" +
    "    vec2 c = clamp(barrel(uv, -.044*a*uAmt), 0., 1.);\n" +
    "    acc += wgt*(texture(uScene,c).rgb + texture(uBloom,c).rgb*uBloomK); }\n" +
    "  o = vec4(acc/sum, 1.); }";

  // A photograph in glyph cells. The caller's GLSL says what stands at a point (`photo`, premultiplied colour) and how far
  // it has come through there (`reveal`, 0-1); each cell flips from its glyph to the real picture at its own moment.
  // Points are in CSS px from the top left. `pic` picks the mip level for whatever one sample has to cover.
  function photoFS(ph) {
    return "#version 300 es\nprecision highp float;\n" +
      "uniform vec2 uView; uniform float uDpr, uCell, uShades, uPaper, uGamma; out vec4 o;\n" +
      "float grain;\n" +                                              // CSS px covered by the sample being taken
      "float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }\n" +
      "float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }\n" +
      "vec4 pic(sampler2D s, vec2 uv, float k){ vec2 a=step(vec2(0.),uv)*step(uv,vec2(1.)); return textureLod(s, uv, log2(max(grain*k,1.)))*a.x*a.y; }\n" +
      "vec4 over(vec4 a, vec4 b){ return a+b*(1.-a.a); }\n" +
      (ph.declare || "") + ph.glsl +
      "void main(){\n" +
      "  vec2 px = vec2(gl_FragCoord.x, uView.y*uDpr-gl_FragCoord.y)/uDpr, g = px/uCell, id = floor(g), f = fract(g), at = (id+.5)*uCell;\n" +
      "  float th = .1+.8*hash(id*.731+3.), k = smoothstep(th-.09, th+.09, reveal(at));\n" +
      "  vec4 real = vec4(0.), mark = vec4(0.);\n" +
      "  if(k>.001){ grain = 1./uDpr; real = photo(px); }\n" +
      "  if(k<.999){ grain = uCell; vec4 c = photo(at);\n" +
      "    if(c.a>.3){ vec3 v = pow(c.rgb/c.a, vec3(uGamma)); float lv = clamp(floor(pow(dot(v,vec3(.3,.59,.11)),.7)*uShades), 0., uShades-1.);\n" +
      "      float e = max(1./12., 1./(uCell*uDpr)); vec2 q = (f-e)/(1.-2.*e), a = abs(q-.5); float on;\n" +
      "      if(lv<.5) on = max(step(a.x,.07)*step(a.y,.42), step(a.y,.07)*step(a.x,.42));\n" +      // the same five glyphs: plus,
      "      else if(lv<1.5) on = step(max(a.x,a.y),.24);\n" +                                        // small square,
      "      else if(lv<2.5) on = 1.-smoothstep(.40,.46,length(q-.5));\n" +                             // circle,
      "      else if(lv<3.5) on = step(max(a.x,a.y),.5)*(1.-.45*step(max(a.x,a.y),.3));\n" +          // outlined square,
      "      else on = step(max(a.x,a.y),.5);\n" +                                                    // full square
      "      mark = mix(vec4(v*.3,1.)*uPaper, vec4(min(v*1.12+.02,1.),1.), on)*c.a; } }\n" +
      "  o = mix(mark, real, k);\n" +
      "}";
  }

  // ---------- helpers ----------
  function compile(gl, type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(gl, vs, fs) {
    var p = gl.createProgram();
    var a = compile(gl, gl.VERTEX_SHADER, vs), b = compile(gl, gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, a); gl.attachShader(p, b);
    gl.linkProgram(p);
    gl.deleteShader(a); gl.deleteShader(b);      // they live on until the program goes
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, types = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var info = gl.getActiveUniform(p, i), name = info.name.replace(/\[0\]$/, ""); u[name] = gl.getUniformLocation(p, info.name); types[name] = info.type; }
    return { p: p, u: u, types: types };
  }
  // write a { name: number | array } bag into whichever of those uniforms the program really uses
  function setAll(gl, prog, bag) {
    for (var k in bag) {
      if (!prog.u[k]) continue;
      var v = bag[k], arr = typeof v === "number" ? [v] : v, t = prog.types[k];
      gl[t === gl.FLOAT_VEC4 ? "uniform4fv" : t === gl.FLOAT_VEC3 ? "uniform3fv" : t === gl.FLOAT_VEC2 ? "uniform2fv" : "uniform1fv"](prog.u[k], arr);
    }
  }
  function target(gl, w, h, fmt) {
    var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, fmt.internal, w, h, 0, gl.RGBA, fmt.type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fmt.filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fmt.filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    var f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { tex: t, fb: f, w: w, h: h };
  }
  function freeTarget(gl, t) { if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); } }
  function rgb(a) { return [a[0] / 255, a[1] / 255, a[2] / 255]; }
  function smoothstep(a, b, x) { var t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); }
  function power1InOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  // maath-style critically damped spring (source: damp(time, "scale", target, 1, realDelta, 5))
  function damp(st, to, smoothTime, dt, maxSpeed) {
    if (Math.abs(st.v - to) <= 0.001) { st.v = to; return; }
    smoothTime = Math.max(1e-4, smoothTime);
    var omega = 2 / smoothTime, x = omega * dt, exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    var change = st.v - to, orig = to, maxChange = maxSpeed * smoothTime;
    change = Math.min(Math.max(change, -maxChange), maxChange);
    to = st.v - change;
    var temp = (st.vel + omega * change) * dt;
    st.vel = (st.vel - omega * temp) * exp;
    var out = to + (change + temp) * exp;
    if ((orig - st.v > 0) === (out > orig)) { out = orig; st.vel = (out - orig) / dt; }
    st.v = out;
  }

  // ---------- wireframe builders ----------
  // Every builder returns [x, y, z, part]... line vertices in model units; part goes to the scene's `place()`.
  var wireKit = {
    capsule: function (c, part) {
      var L = [];
      function seg(a, b) { L.push(a[0], a[1], a[2], part || 0, b[0], b[1], b[2], part || 0); }
      var a = [c[0], c[1], c[2]], b = [c[3], c[4], c[5]], r = c[6];
      var ax = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(ax[0], ax[1], ax[2]);
      ax = ax.map(function (v) { return v / len; });
      var up = Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      var u = [ax[1] * up[2] - ax[2] * up[1], ax[2] * up[0] - ax[0] * up[2], ax[0] * up[1] - ax[1] * up[0]];
      var ul = Math.hypot(u[0], u[1], u[2]); u = u.map(function (v) { return v / ul; });
      var w = [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]];
      var SEG = 7, rings = [];
      // rings: cap(-) 1 ring, body 3 rings, cap(+) 1 ring, plus poles
      var defs = [[-0.6, 0.8], [0, 1], [0.5, 1], [1, 1], [1.6, 0.8]];
      defs.forEach(function (d) {
        var t = d[0], k = d[1], ring = [];
        var along = t < 0 ? t * r / 0.6 * 0.6 : t > 1 ? len + (t - 1) * r : t * len;
        for (var i = 0; i < SEG; i++) {
          var an = i / SEG * Math.PI * 2, cs = Math.cos(an) * r * k, sn = Math.sin(an) * r * k;
          ring.push([a[0] + ax[0] * along + u[0] * cs + w[0] * sn, a[1] + ax[1] * along + u[1] * cs + w[1] * sn, a[2] + ax[2] * along + u[2] * cs + w[2] * sn]);
        }
        rings.push(ring);
      });
      var p0 = [a[0] - ax[0] * r, a[1] - ax[1] * r, a[2] - ax[2] * r], p1 = [b[0] + ax[0] * r, b[1] + ax[1] * r, b[2] + ax[2] * r];
      rings.forEach(function (ring, ri) {
        for (var i = 0; i < SEG; i++) {
          seg(ring[i], ring[(i + 1) % SEG]);
          if (ri < rings.length - 1) { seg(ring[i], rings[ri + 1][i]); seg(ring[i], rings[ri + 1][(i + 1) % SEG]); }
        }
      });
      for (var i = 0; i < SEG; i++) { seg(p0, rings[0][i]); seg(p1, rings[rings.length - 1][i]); }
      return L;
    },
    // box faces as a triangulated grid; c = centre, h = half sizes, n = divisions
    box: function (c, h, part, n) {
      var L = [], N = n || 3;
      function seg(a, b) { L.push(a[0], a[1], a[2], part || 0, b[0], b[1], b[2], part || 0); }
      function P(x, y, z) { return [c[0] + x * h[0], c[1] + y * h[1], c[2] + z * h[2]]; }
      [[0, 1, 2], [1, 0, 2], [2, 0, 1]].forEach(function (ax) {
        [-1, 1].forEach(function (side) {
          for (var i = 0; i <= N; i++) for (var j = 0; j <= N; j++) {
            var s = -1 + 2 * i / N, t = -1 + 2 * j / N, s2 = -1 + 2 * (i + 1) / N, t2 = -1 + 2 * (j + 1) / N;
            function at(sv, tv) { var v = [0, 0, 0]; v[ax[0]] = side; v[ax[1]] = sv; v[ax[2]] = tv; return P(v[0], v[1], v[2]); }
            if (i < N) seg(at(s, t), at(s2, t));
            if (j < N) seg(at(s, t), at(s, t2));
            if (i < N && j < N) seg(at(s, t), at(s2, t2));
          }
        });
      });
      return L;
    },
    // surface of revolution round y through c: profile = [[radius, y], ...]
    lathe: function (c, profile, segs, part) {
      var L = [], pt = part || 0;
      function at(q, k) { var a = k / segs * Math.PI * 2; return [c[0] + Math.cos(a) * q[0], c[1] + q[1], c[2] + Math.sin(a) * q[0], pt]; }
      profile.forEach(function (q, r) {
        for (var k = 0; k < segs; k++) {
          L.push.apply(L, at(q, k).concat(at(q, k + 1)));
          if (r < profile.length - 1) L.push.apply(L, at(q, k).concat(at(profile[r + 1], k)));
        }
      });
      return L;
    },
    lines: function (pts, part) {
      var L = [];
      for (var i = 1; i < pts.length; i++) L.push.apply(L, pts[i - 1].concat(part || 0, pts[i], part || 0));
      return L;
    }
  };

  function buildWire() {
    var L = [];
    CAPS.forEach(function (c) { L = L.concat(wireKit.capsule(c)); });
    return new Float32Array(L.concat(wireKit.box(PALM.c, PALM.h)));
  }

  // octahedron edges (dust shard, wireframe like the source's dust.glb)
  function shardLines() {
    var V = [[1, 0, 0], [-1, 0, 0], [0, 1.3, 0], [0, -1.3, 0], [0, 0, 0.8], [0, 0, -0.8]];
    var E = [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [4, 3], [3, 5], [5, 2]];
    var out = [];
    E.forEach(function (e) { out.push.apply(out, V[e[0]]); out.push.apply(out, V[e[1]]); });
    return new Float32Array(out);
  }

  function perspective(fovy, aspect, near, far) {
    var f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
  }

  var TAN = Math.tan(22.5 * Math.PI / 180), CAM_Z = 10;

  // no WebGL2: the page still works, it just has no picture
  function noGL() {
    function nothing() {}
    return {
      still: true, destroy: nothing, seek: nothing, setSpeed: nothing, hold: nothing, setCell: nothing, render: nothing,
      project: function () { return [0, 0]; }, state: function () { return { elapsed: 0, scale: 0, target: 0, holding: false }; }
    };
  }

  // ---------- mount ----------
  function mount(root, options) {
    var o = Object.assign({}, DEFAULTS, options);
    o.colors = Object.assign({}, DEFAULTS.colors, options && options.colors);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var canvas = root.querySelector("[data-dh-canvas]");
    if (!canvas) { canvas = document.createElement("canvas"); canvas.className = "dh-canvas"; root.prepend(canvas); }
    var elTimer = root.querySelector("[data-dh-timer]");
    var elSpeedBtn = root.querySelector("[data-dh-speed]");
    var elSpeedVal = root.querySelector("[data-dh-speed-value]");

    var gl = canvas.getContext("webgl2", { antialias: true, alpha: false, premultipliedAlpha: false });
    if (!gl) { root.classList.add("dh-nogl", "is-on"); return noGL(); }
    var half = gl.getExtension("EXT_color_buffer_float") ? { internal: gl.RGBA16F, type: gl.HALF_FLOAT, filter: gl.LINEAR } : { internal: gl.RGBA8, type: gl.UNSIGNED_BYTE, filter: gl.LINEAR };
    var byte = { internal: gl.RGBA8, type: gl.UNSIGNED_BYTE, filter: gl.NEAREST };

    var photos = o.photos.map(function (ph) { return { p: program(gl, VS_FULL, photoFS(ph)), ph: ph, tex: {}, up: {}, at: ph.at == null ? o.layers.length : ph.at }; });
    var model = !photos.length;                              // photographs take the place of the model, its glyphs and its wireframe
    var scene = model ? o.scene || handScene() : { bounds: [[0, 0, 0], [0, 0, 0]], wire: new Float32Array(0), uniforms: function () { return {}; } };
    var palette = o.palette || [{ border: o.colors.border, paper: [0, 0, 0], line: o.colors.grey, mid: o.colors.pink, fill: o.colors.purple }];
    var pHand = model ? program(gl, VS_FULL, modelFS(scene)) : null;
    var pGlyph = model ? program(gl, VS_FULL, glyphFS(palette.length)) : null;
    var pDust = program(gl, VS_DUST, FS_COL);
    var pWire = model ? program(gl, wireVS(scene), FS_WIRE) : null;
    var pBlur = program(gl, VS_FULL, FS_BLUR);
    var pFinal = program(gl, VS_FULL, FS_FINAL);
    var pLayer = o.layers.length ? program(gl, VS_LAYER, FS_LAYER) : null;

    // geometry
    var triVao = gl.createVertexArray(); gl.bindVertexArray(triVao);
    var triBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, triBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    var wire = scene.wire;
    var wireVao = gl.createVertexArray(); gl.bindVertexArray(wireVao);
    var wireBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, wireBuf);
    gl.bufferData(gl.ARRAY_BUFFER, wire, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    var wireCount = wire.length / 4;

    var shardLen = o.shard ? 4 : 3, nDust = o.dust;
    var shard = new Float32Array(o.shard ? o.shard.verts : shardLines()).map(function (v, k) { return k % 4 === 3 && o.shard ? v : v * o.shardSize; });
    var inst = new Float32Array(nDust * 6);
    for (var i = 0; i < nDust; i++) {
      inst[i * 6] = Math.random(); inst[i * 6 + 1] = Math.random(); inst[i * 6 + 2] = Math.random();
      inst[i * 6 + 3] = o.dustBox[0] * (Math.random() * 2 - 1); // x  (source randFloat(-8, 8))
      inst[i * 6 + 4] = o.dustBox[1] * (Math.random() * 2 - 1); // y  (source randFloat(-6, 6))
      inst[i * 6 + 5] = 0.015 + Math.random() * 0.018; // scale (source .015-.033)
    }
    var dustVao = gl.createVertexArray(); gl.bindVertexArray(dustVao);
    var shardBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, shardBuf);
    gl.bufferData(gl.ARRAY_BUFFER, shard, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, shardLen, gl.FLOAT, false, 0, 0);
    var instBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    gl.bufferData(gl.ARRAY_BUFFER, inst, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 24, 12); gl.vertexAttribDivisor(2, 1);
    var tintBuf = null;
    if (o.dustColors) {
      var tint = new Float32Array(nDust * 3);
      for (i = 0; i < nDust; i++) tint.set(rgb(o.dustColors[i % o.dustColors.length]), i * 3);
      tintBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tintBuf);
      gl.bufferData(gl.ARRAY_BUFFER, tint, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(3, 1);
    }
    gl.bindVertexArray(null);
    var shardCount = shard.length / shardLen;

    // static uniforms
    if (model) {
      gl.useProgram(pHand.p);
      gl.uniform1f(pHand.u.uTan, TAN);
      gl.uniform3fv(pHand.u.uBMin, scene.bounds[0]); gl.uniform3fv(pHand.u.uBMax, scene.bounds[1]);
      gl.uniform1f(pHand.u.uAmbient, scene.ambient == null ? 0.66 : scene.ambient);
      var pal = new Float32Array(palette.length * 20);
      palette.forEach(function (m, k) {
        [m.border, m.paper, m.line, m.mid, m.fill].forEach(function (c, j) { if (c) pal.set(rgb(c).concat(1), k * 20 + j * 4); });
      });
      gl.useProgram(pGlyph.p);
      gl.uniform4fv(pGlyph.u.uPal, pal);
      gl.uniform1f(pGlyph.u.uShades, o.shades);
    }

    // ---------- state ----------
    var W = 1, H = 1, dpr = 1, handRT, sceneRT, bloomA, bloomB, PV, handS = 1, handY = o.handY;
    var cell = o.cell, cellMin = Math.min(o.cellMin || o.cell, o.cell), gridW = 1, gridH = 1, pose = { scale: 1, x: 0, y: 0, streak: 1 };
    var rest = reduced ? 0.35 * o.baseSpeed : o.baseSpeed;
    var time = { elapsed: 0, scale: { v: rest, vel: 0 }, target: rest, base: o.baseSpeed, frames: 0 };
    var holding = false, speedIdx = 0, lastSpeedText = "", openStart = performance.now();
    var raf = 0, layerTex = [], last = performance.now(), visible = true, lastTimerFrame = -1;

    function measure() {
      var r = root.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      dpr = Math.min(global.devicePixelRatio || 1, o.maxDpr);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      freeTarget(gl, handRT); freeTarget(gl, sceneRT); freeTarget(gl, bloomA); freeTarget(gl, bloomB);
      handRT = target(gl, Math.ceil(W / cellMin), Math.ceil(H / cellMin), byte);
      sceneRT = target(gl, canvas.width, canvas.height, half);
      var bw = Math.max(1, canvas.width >> 2), bh = Math.max(1, canvas.height >> 2);
      bloomA = target(gl, bw, bh, half); bloomB = target(gl, bw, bh, half);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      var mobile = W < 1024;
      var visH = 2 * Math.tan(22.5 * Math.PI / 180) * 10;
      handS = visH * (mobile ? o.handFill * 0.78 : o.handFill) / MODEL_H;
      handS = Math.min(handS, visH * (W / H) * 0.62 / 0.85); // portrait: also fit the ~0.85-wide hand into 62% of the width
      handY = mobile ? o.handY + 1 : o.handY;
      var P = perspective(45 * Math.PI / 180, W / H, 1, 100);
      P[14] += P[10] * -10; P[15] += P[11] * -10; // * translate(0,0,-10)
      PV = P;
    }

    // where the model stands this frame
    function place() {
      if (o.fit) { var f = o.fit({ w: W, h: H, unit: 2 * TAN * CAM_Z / H }); pose.scale = f.scale; pose.x = f.x; pose.y = f.y; pose.streak = f.streak == null ? 1 : f.streak; }
      else { pose.scale = handS; pose.y = handY; }
      pose.theta = o.yaw ? o.yaw(time.elapsed) : time.elapsed * o.rotationSpeed;
      gridW = Math.ceil(W / cell); gridH = Math.ceil(H / cell);
    }
    function setPose(prog) {
      gl.uniform1f(prog.u.uTheta, pose.theta); gl.uniform1f(prog.u.uPitch, o.pitch);
      gl.uniform1f(prog.u.uS, pose.scale); gl.uniform3f(prog.u.uOff, pose.x, pose.y, 0);
    }
    // one photograph: its textures go up when they change, then every pixel asks it what stands there
    function drawPhoto(P) {
      var n = 0;
      gl.useProgram(P.p.p);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      Object.keys(P.ph.textures).forEach(function (name) {
        var t = P.ph.textures[name], had = P.tex[name];
        gl.activeTexture(gl.TEXTURE0 + n);
        if (!had) {
          P.tex[name] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, P.tex[name]);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        } else gl.bindTexture(gl.TEXTURE_2D, had);
        if (t.source && P.up[name] !== t.source) {
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t.source);
          gl.generateMipmap(gl.TEXTURE_2D);
          P.up[name] = t.source;
        }
        gl.uniform1i(P.p.u[name], n++);
      });
      gl.uniform2f(P.p.u.uView, W, H); gl.uniform1f(P.p.u.uDpr, dpr); gl.uniform1f(P.p.u.uCell, cell); gl.uniform1f(P.p.u.uShades, o.shades);
      gl.uniform1f(P.p.u.uPaper, P.ph.paper == null ? 1 : P.ph.paper); gl.uniform1f(P.p.u.uGamma, P.ph.gamma || 1);
      setAll(gl, P.p, P.ph.uniforms ? P.ph.uniforms() : {});
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0);
    }
    function drawLayers(from, to) {
      if (from >= to) return;
      gl.useProgram(pLayer.p); gl.uniform1i(pLayer.u.uT, 0); gl.activeTexture(gl.TEXTURE0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      o.layers.forEach(function (l, k) {
        if (k < from || k >= to) return;
        var t = layerTex[k], r = l.rect;
        if (!t) {
          t = layerTex[k] = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, t);
          [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); });
          [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE); });
          l.dirty = true;
        } else gl.bindTexture(gl.TEXTURE_2D, t);
        if (l.dirty) {
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, l.canvas);
          l.dirty = false;
        }
        gl.uniform4f(pLayer.u.uRect, r[0] / W * 2 - 1, 1 - (r[1] + r[3]) / H * 2, r[2] / W * 2, r[3] / H * 2);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      });
      gl.disable(gl.BLEND);
    }

    function drawBloom() {
      gl.useProgram(pBlur.p);
      gl.uniform1i(pBlur.u.uT, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, bloomA.fb); gl.viewport(0, 0, bloomA.w, bloomA.h);
      gl.bindTexture(gl.TEXTURE_2D, sceneRT.tex);
      gl.uniform2f(pBlur.u.uTexel, 1 / bloomA.w, 1 / bloomA.h); gl.uniform2f(pBlur.u.uOut, bloomA.w, bloomA.h);
      gl.uniform2f(pBlur.u.uDir, 1, 0); gl.uniform1f(pBlur.u.uThr, 0.55);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, bloomB.fb);
      gl.bindTexture(gl.TEXTURE_2D, bloomA.tex);
      gl.uniform2f(pBlur.u.uDir, 0, 1); gl.uniform1f(pBlur.u.uThr, -1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function render() {
      place();
      var bag = scene.uniforms ? scene.uniforms() : {};
      var open = reduced ? 1 : power1InOut(Math.min((performance.now() - openStart) / 3000, 1));
      gl.disable(gl.DEPTH_TEST);

      // 1) hand: one ray per dither cell
      gl.bindVertexArray(triVao);
      if (model) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, handRT.fb); gl.viewport(0, 0, gridW, gridH);
        gl.disable(gl.BLEND);
        gl.useProgram(pHand.p);
        gl.uniform2f(pHand.u.uView, W, H); gl.uniform1f(pHand.u.uCell, cell);
        setPose(pHand); setAll(gl, pHand, bag);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      // 2) scene: bg, glyph hand, dust, wireframe (source render order)
      gl.bindFramebuffer(gl.FRAMEBUFFER, sceneRT.fb); gl.viewport(0, 0, sceneRT.w, sceneRT.h);
      var bg = rgb(o.colors.bg); gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);
      var under = 0;
      photos.forEach(function (P) { drawLayers(under, P.at); under = P.at; drawPhoto(P); });
      if (pLayer) drawLayers(under, o.layers.length);
      if (model) {
        gl.useProgram(pGlyph.p);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, handRT.tex);
        gl.uniform1i(pGlyph.u.uHand, 0); gl.uniform1f(pGlyph.u.uCellPx, cell * dpr);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      gl.useProgram(pDust.p);
      gl.uniformMatrix4fv(pDust.u.uPV, false, PV);
      gl.uniform1f(pDust.u.uTime, time.elapsed); gl.uniform1f(pDust.u.uScale, time.scale.v);
      gl.uniform1f(pDust.u.uOpen, open); gl.uniform1f(pDust.u.uZ0, o.dustRange[0]); gl.uniform1f(pDust.u.uZ1, o.dustRange[1]);
      gl.uniform1f(pDust.u.uTinted, o.dustColors ? 1 : 0);
      if (o.shard && o.shard.cull) gl.enable(gl.CULL_FACE);
      gl.bindVertexArray(dustVao); gl.drawArraysInstanced(o.shard ? gl.TRIANGLES : gl.LINES, 0, shardCount, nDust);
      gl.disable(gl.CULL_FACE);

      if (model) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(pWire.p);
        gl.uniformMatrix4fv(pWire.u.uPV, false, PV);
        setPose(pWire); if (scene.place) setAll(gl, pWire, bag);
        gl.uniform1f(pWire.u.uA, o.wireAlpha);
        gl.uniform3fv(pWire.u.uInk, o.wireColor ? rgb(o.wireColor) : [0.94 * 1.8, 0.94 * 1.8, 0.94 * 1.8]);
        gl.bindVertexArray(wireVao); gl.drawArrays(gl.LINES, 0, wireCount);
        gl.disable(gl.BLEND);
      }

      // 3) bloom (quarter res); off on light pages, where everything would pass as bright
      gl.bindVertexArray(triVao);
      if (o.bloom > 0) drawBloom();

      // 4) spectral barrel blur to screen
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(pFinal.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sceneRT.tex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bloomB.tex);
      gl.uniform1i(pFinal.u.uScene, 0); gl.uniform1i(pFinal.u.uBloom, 1);
      gl.uniform2f(pFinal.u.uOut, canvas.width, canvas.height);
      gl.uniform1f(pFinal.u.uAmt, o.streak * pose.streak * (o.aberration + Math.max(time.scale.v - 1, 0) * o.streakGain));
      gl.uniform1f(pFinal.u.uBloomK, o.bloom);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
    }

    function fmtSpeed(v) { var t = Math.round(v * 100); return Math.floor(t / 100) + ":" + String(t % 100).padStart(2, "0"); }
    function fmtTime(e) {
      var m = e / 60 | 0, s = e % 60 | 0, ms = (e - (e | 0)) * 1000 | 0;
      return (m < 10 ? "0" + m : m) + ":" + (s < 10 ? "0" + s : s) + ":" + String(ms).padStart(3, "0");
    }
    function hud(force) {
      var st = fmtSpeed(time.scale.v);
      if (elSpeedVal && st !== lastSpeedText) { elSpeedVal.textContent = st; lastSpeedText = st; }
      if (elTimer && (force || time.frames % 4 === 0)) elTimer.textContent = fmtTime(time.elapsed); // source: every 4 frames
    }

    function step(dt) {
      if (!reduced) {
        if (holding) {
          // source: +lerp(.02, .6, smoothstep(scale, 4, 8)) per 60 fps frame, clamp 0..20
          time.target += (o.holdRate[0] + (o.holdRate[1] - o.holdRate[0]) * smoothstep(4, 8, time.scale.v)) * (dt * 60);
          time.target = Math.min(Math.max(time.target, 0), o.maxSpeed);
        } else time.target = time.base;
        if (Math.abs(time.scale.v - time.target) > 0.01) damp(time.scale, time.target, holding ? o.holdTime : o.releaseTime, dt, 5);
        else { time.scale.v = time.target; time.scale.vel = 0; }
      }
      time.elapsed += dt * time.scale.v;
      time.frames++;
    }

    function frame(now) {
      raf = 0;
      var dt = Math.min((now - last) / 1000, 0.1); last = now;
      step(dt);
      if (o.onFrame) o.onFrame(dt, state());
      render();
      hud(false);
      if (visible && !reduced) raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

    function state() { return { elapsed: time.elapsed, scale: time.scale.v, target: time.target, holding: holding, cells: [gridW, gridH], handScale: pose.scale, handY: pose.y }; }

    // ---------- input ----------
    function down(e) { if (e.button != null && e.button > 2) return; holding = true; }
    function up() { holding = false; }
    function key(e) { if (e.code === "Space" && !e.repeat && e.target === root) { e.preventDefault(); holding = e.type === "keydown"; } }
    function clickSpeed(e) {
      e.stopPropagation();
      if (time.base === 1) speedIdx = 0;
      speedIdx++;
      time.base = o.speeds[speedIdx % o.speeds.length];
      if (reduced) { time.scale.v = time.base * 0.35; render(); hud(true); }
    }
    if (o.input) {
      root.addEventListener("pointerdown", down);
      root.addEventListener("keydown", key); root.addEventListener("keyup", key);
      if (!root.hasAttribute("tabindex")) root.tabIndex = 0;
    }
    global.addEventListener("pointerup", up);
    global.addEventListener("pointercancel", up);
    global.addEventListener("blur", up);
    if (elSpeedBtn) elSpeedBtn.addEventListener("click", clickSpeed);

    var ro = new ResizeObserver(function () { measure(); if (!raf) { render(); } });
    ro.observe(root);
    var io = new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible && !reduced) start(); });
    io.observe(root);

    measure();
    render(); hud(true);
    requestAnimationFrame(function () { root.classList.add("is-on"); });
    if (!reduced) start();

    return {
      destroy: function () {
        if (raf) cancelAnimationFrame(raf); raf = 0; visible = false;
        ro.disconnect(); io.disconnect();
        root.removeEventListener("pointerdown", down);
        global.removeEventListener("pointerup", up);
        global.removeEventListener("pointercancel", up);
        global.removeEventListener("blur", up);
        root.removeEventListener("keydown", key); root.removeEventListener("keyup", key);
        if (elSpeedBtn) elSpeedBtn.removeEventListener("click", clickSpeed);
        freeTarget(gl, handRT); freeTarget(gl, sceneRT); freeTarget(gl, bloomA); freeTarget(gl, bloomB);
        [pHand, pGlyph, pDust, pWire, pBlur, pFinal, pLayer].concat(photos.map(function (P) { return P.p; })).forEach(function (p) { if (p) gl.deleteProgram(p.p); });
        photos.forEach(function (P) { for (var k in P.tex) gl.deleteTexture(P.tex[k]); });
        layerTex.forEach(function (t) { gl.deleteTexture(t); });
        [triBuf, wireBuf, shardBuf, instBuf].concat(tintBuf || []).forEach(function (b) { gl.deleteBuffer(b); });
        [triVao, wireVao, dustVao].forEach(function (v) { gl.deleteVertexArray(v); });
        root.classList.remove("is-on");
      },
      // jump to a scaled time (seconds); renders one frame
      seek: function (t) { time.elapsed = t; render(); hud(true); },
      setSpeed: function (v) { time.base = v; if (reduced) time.scale.v = v; },
      hold: function (on) { holding = !!on; },
      // dither cell in CSS px, any time; never below cellMin
      setCell: function (v) { cell = Math.max(v, cellMin); },
      // draw one frame now, for pages that stand still (reduced motion)
      render: function () { render(); hud(true); },
      // model point -> [x, y] in CSS px of the root, to hang real buttons and labels on the model
      project: function (p) {
        place();
        var c = Math.cos(pose.theta), n = Math.sin(pose.theta), cp = Math.cos(o.pitch), sp = Math.sin(o.pitch);
        var x = c * p[0] + n * p[2], z = -n * p[0] + c * p[2], y = cp * p[1] - sp * z;
        z = sp * p[1] + cp * z;
        var k = H / 2 / (TAN * (CAM_Z - z * pose.scale));
        return [W / 2 + (x * pose.scale + pose.x) * k, H / 2 - (y * pose.scale + pose.y) * k];
      },
      state: state,
      // glyph-level histogram of the current hand pass (verification helper)
      levels: function () {
        var px = new Uint8Array(gridW * gridH * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, handRT.fb);
        gl.readPixels(0, 0, gridW, gridH, gl.RGBA, gl.UNSIGNED_BYTE, px);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        var hist = [0, 0, 0, 0, 0], minY = 1e9, maxY = -1, minX = 1e9, maxX = -1;
        for (var k = 0; k < px.length; k += 4) {
          if (px[k + 3] < 7) continue;
          hist[Math.min(Math.floor(px[k] / 255 * o.shades), o.shades - 1)]++;
          var idx = k / 4, x = idx % gridW, y = idx / gridW | 0;
          minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
        }
        // bbox in CSS px, top-left origin
        return { hist: hist, bbox: { left: minX * cell, right: (maxX + 1) * cell, top: H - (maxY + 1) * cell, bottom: H - minY * cell } };
      }
    };
  }

  global.DitherHand = { mount: mount, wire: wireKit };
})(window);
