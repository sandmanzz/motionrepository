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
 * DitherHand.mount(root, options) -> { destroy, seek, setSpeed, state, levels }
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

  function handFS(nCaps) {
    return "#version 300 es\nprecision highp float;\n" +
      "#define NC " + nCaps + "\n" +
      "uniform vec4 uCapA[NC]; uniform vec4 uCapB[NC];\n" +
      "uniform vec3 uPalmC; uniform vec3 uPalmH; uniform float uPalmR;\n" +
      "uniform vec2 uView; uniform float uCell; uniform float uTan; uniform float uTheta; uniform float uS; uniform float uOffY;\n" +
      "out vec4 o;\n" +
      "float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }\n" +
      "float cap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-r; }\n" +
      "float rbox(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }\n" +
      "float map(vec3 p){ float d = rbox(p-uPalmC, uPalmH, uPalmR);\n" +
      "  for(int i=0;i<NC;i++){ d = smin(d, cap(p, uCapA[i].xyz, uCapB[i].xyz, uCapA[i].w), 0.045); } return d; }\n" +
      "vec3 nrm(vec3 p){ vec2 e=vec2(.002,0.); return normalize(vec3(map(p+e.xyy)-map(p-e.xyy), map(p+e.yxy)-map(p-e.yxy), map(p+e.yyx)-map(p-e.yyx))); }\n" +
      "vec3 rotY(vec3 v, float a){ float c=cos(a), s=sin(a); return vec3(c*v.x+s*v.z, v.y, -s*v.x+c*v.z); }\n" +
      "void main(){\n" +
      "  vec2 px = (gl_FragCoord.xy - .5) * uCell + .5*uCell;\n" + // cell centre in CSS px (bottom-left origin)
      "  vec2 ndc = px / uView * 2. - 1.;\n" +
      "  vec3 rd = normalize(vec3(ndc.x*uTan*uView.x/uView.y, ndc.y*uTan, -1.));\n" +
      "  vec3 ro = vec3(0.,0.,10.);\n" +
      "  vec3 lo = rotY(ro - vec3(0.,uOffY,0.), -uTheta) / uS;\n" +
      "  vec3 ld = rotY(rd, -uTheta);\n" +
      // bounding box of the hand
      "  vec3 bmin=vec3(-.6,-.2,-.4), bmax=vec3(.6,1.8,.45);\n" +
      "  vec3 inv=1./ld; vec3 t0=(bmin-lo)*inv, t1=(bmax-lo)*inv; vec3 tn=min(t0,t1), tf=max(t0,t1);\n" +
      "  float tN=max(max(tn.x,tn.y),tn.z), tF=min(min(tf.x,tf.y),tf.z);\n" +
      "  if(tF<0. || tN>tF){ o=vec4(0.); return; }\n" +
      "  float t=max(tN,0.); bool hit=false;\n" +
      "  for(int i=0;i<72;i++){ vec3 p=lo+ld*t; float d=map(p); if(d<.0015){hit=true;break;} t+=d; if(t>tF) break; }\n" +
      "  if(!hit){ o=vec4(0.); return; }\n" +
      "  vec3 p=lo+ld*t; vec3 n=nrm(p);\n" +
      "  vec3 wp = rotY(p*uS, uTheta) + vec3(0.,uOffY,0.);\n" +
      "  vec3 wn = rotY(n, uTheta);\n" +
      // the three source point lights (positions), used as rim/side lights
      "  vec3 l1=normalize(vec3(3.,16.,-1.)-wp), l2=normalize(vec3(-12.,2.,-2.)-wp), l3=normalize(vec3(0.,-4.,1.)-wp);\n" +
      "  float ao=clamp(map(p+n*.05)/.05,0.,1.)*.5+clamp(map(p+n*.12)/.12,0.,1.)*.5;\n" +
      "  float lum = .66 + .55*max(dot(wn,l1),0.) + .5*max(dot(wn,l2),0.) + .28*max(dot(wn,l3),0.);\n" +
      "  lum *= mix(.45, 1., ao);\n" +
      "  o = vec4(clamp(lum,0.,1.), 0., 0., 1.);\n" +
      "}";
  }

  var FS_GLYPH = "#version 300 es\nprecision highp float;\n" +
    "uniform sampler2D uHand; uniform float uCellPx; uniform float uShades;\n" +
    "uniform vec3 uBorder, uGrey, uPink, uPurple;\n" +
    "out vec4 o;\n" +
    "void main(){\n" +
    "  vec2 g = gl_FragCoord.xy / uCellPx; ivec2 ci = ivec2(floor(g));\n" +
    "  vec4 h = texelFetch(uHand, ci, 0);\n" +
    "  if(h.a < .025) discard;\n" +
    "  float lv = clamp(floor(h.r*uShades), 0., uShades-1.);\n" +
    "  vec2 f = fract(g); float e = 1./12.;\n" +
    "  if(f.x<e || f.x>1.-e || f.y<e || f.y>1.-e){ o=vec4(uBorder,1.); return; }\n" +
    "  vec2 q = (f-e)/(1.-2.*e); vec3 c = vec3(0.);\n" +
    "  if(lv<.5){ vec2 a=abs(q-.5); if((a.x<.056 && q.y>.01 && q.y<.98) || (a.y<.056 && q.x>.02 && q.x<.97)) c=uGrey; }\n" +
    "  else if(lv<1.5){ c=uPink; }\n" +
    "  else if(lv<2.5){ if(length(q-.5)<.43) c=uGrey; }\n" +
    "  else if(lv<3.5){ if(q.x<.16||q.x>.84||q.y<.16||q.y>.84) c=uGrey; }\n" +
    "  else { c=uPurple; }\n" +
    "  o = vec4(c,1.);\n" +
    "}";

  var VS_DUST = "#version 300 es\n" +
    "layout(location=0) in vec3 aV; layout(location=1) in vec3 aRand; layout(location=2) in vec3 aPos;\n" +
    "uniform mat4 uPV; uniform float uTime, uScale, uOpen, uZ0, uZ1;\n" +
    "out vec3 vC;\n" +
    "float hash(float n){ return fract(sin(n)*43758.5453); }\n" +
    "void main(){\n" +
    "  float c = max(.1, aRand.y*.35)*2.;\n" +
    "  float g = (uTime + aRand.x)*c;\n" +
    "  float h = fract(g + aRand.x);\n" +
    "  float B = smoothstep(0.,.2,h)*(c*.3+1.)*uOpen;\n" +
    "  float a = g*920.; float cs=cos(a), sn=sin(a);\n" +
    "  vec3 v = aV*B; v = vec3(cs*v.x - sn*v.y, sn*v.x + cs*v.y, v.z);\n" +
    "  vec3 w = v*aPos.z + vec3(aPos.xy, 0.); w.z += mix(uZ0, uZ1, h);\n" +
    "  float sel = step(.98, hash(aRand.x*1e4));\n" +
    "  vC = aRand * (1. + max(uScale-1.,0.)*sel);\n" +
    "  gl_Position = uPV * vec4(w,1.);\n" +
    "}";
  var FS_COL = "#version 300 es\nprecision highp float; in vec3 vC; out vec4 o; void main(){ o=vec4(vC,1.); }";

  var VS_WIRE = "#version 300 es\n" +
    "layout(location=0) in vec3 aV;\n" +
    "uniform mat4 uPV; uniform float uTheta, uS, uOffY;\n" +
    "void main(){ vec3 p=aV*uS; float c=cos(uTheta), s=sin(uTheta);\n" +
    "  p = vec3(c*p.x+s*p.z, p.y, -s*p.x+c*p.z) + vec3(0.,uOffY,0.);\n" +
    "  gl_Position = uPV*vec4(p,1.); }";
  var FS_WIRE = "#version 300 es\nprecision highp float; uniform float uA; out vec4 o; void main(){ o=vec4(vec3(.94*1.8), uA); }";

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

  // ---------- helpers ----------
  function compile(gl, type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(gl, vs, fs) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var info = gl.getActiveUniform(p, i), name = info.name.replace(/\[0\]$/, ""); u[name] = gl.getUniformLocation(p, info.name); }
    return { p: p, u: u };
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

  // wireframe lines for capsules + palm (local units)
  function buildWire() {
    var L = [];
    function seg(a, b) { L.push(a[0], a[1], a[2], b[0], b[1], b[2]); }
    CAPS.forEach(function (c) {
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
    });
    // palm: subdivided box faces, triangulated grid
    var c = PALM.c, h = PALM.h, N = 3;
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
    return new Float32Array(L);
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
    if (!gl) { root.classList.add("dh-nogl", "is-on"); return { destroy: function () {} }; }
    var half = gl.getExtension("EXT_color_buffer_float") ? { internal: gl.RGBA16F, type: gl.HALF_FLOAT, filter: gl.LINEAR } : { internal: gl.RGBA8, type: gl.UNSIGNED_BYTE, filter: gl.LINEAR };
    var byte = { internal: gl.RGBA8, type: gl.UNSIGNED_BYTE, filter: gl.NEAREST };

    var pHand = program(gl, VS_FULL, handFS(CAPS.length));
    var pGlyph = program(gl, VS_FULL, FS_GLYPH);
    var pDust = program(gl, VS_DUST, FS_COL);
    var pWire = program(gl, VS_WIRE, FS_WIRE);
    var pBlur = program(gl, VS_FULL, FS_BLUR);
    var pFinal = program(gl, VS_FULL, FS_FINAL);

    // geometry
    var triVao = gl.createVertexArray(); gl.bindVertexArray(triVao);
    var triBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, triBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    var wire = buildWire();
    var wireVao = gl.createVertexArray(); gl.bindVertexArray(wireVao);
    var wireBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, wireBuf);
    gl.bufferData(gl.ARRAY_BUFFER, wire, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    var wireCount = wire.length / 3;

    var shard = shardLines().map(function (v) { return v * o.shardSize; }), nDust = o.dust;
    var inst = new Float32Array(nDust * 6);
    for (var i = 0; i < nDust; i++) {
      inst[i * 6] = Math.random(); inst[i * 6 + 1] = Math.random(); inst[i * 6 + 2] = Math.random();
      inst[i * 6 + 3] = -8 + Math.random() * 16;      // x  (source randFloat(-8, 8))
      inst[i * 6 + 4] = -6 + Math.random() * 12;      // y  (source randFloat(-6, 6))
      inst[i * 6 + 5] = 0.015 + Math.random() * 0.018; // scale (source .015-.033)
    }
    var dustVao = gl.createVertexArray(); gl.bindVertexArray(dustVao);
    var shardBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, shardBuf);
    gl.bufferData(gl.ARRAY_BUFFER, shard, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    var instBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    gl.bufferData(gl.ARRAY_BUFFER, inst, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 24, 12); gl.vertexAttribDivisor(2, 1);
    gl.bindVertexArray(null);
    var shardCount = shard.length / 3;

    // static uniforms
    var capA = new Float32Array(CAPS.length * 4), capB = new Float32Array(CAPS.length * 4);
    CAPS.forEach(function (c, k) { capA.set([c[0], c[1], c[2], c[6]], k * 4); capB.set([c[3], c[4], c[5], 0], k * 4); });
    gl.useProgram(pHand.p);
    gl.uniform4fv(pHand.u.uCapA, capA); gl.uniform4fv(pHand.u.uCapB, capB);
    gl.uniform3fv(pHand.u.uPalmC, PALM.c); gl.uniform3fv(pHand.u.uPalmH, PALM.h); gl.uniform1f(pHand.u.uPalmR, PALM.r);
    gl.uniform1f(pHand.u.uTan, Math.tan(22.5 * Math.PI / 180));
    gl.useProgram(pGlyph.p);
    gl.uniform3fv(pGlyph.u.uBorder, rgb(o.colors.border)); gl.uniform3fv(pGlyph.u.uGrey, rgb(o.colors.grey));
    gl.uniform3fv(pGlyph.u.uPink, rgb(o.colors.pink)); gl.uniform3fv(pGlyph.u.uPurple, rgb(o.colors.purple));
    gl.uniform1f(pGlyph.u.uShades, o.shades);

    // ---------- state ----------
    var W = 1, H = 1, dpr = 1, handRT, sceneRT, bloomA, bloomB, PV, handS = 1, handY = o.handY;
    var time = { elapsed: 0, scale: { v: reduced ? 0.35 : 1, vel: 0 }, target: reduced ? 0.35 : 1, base: 1, frames: 0 };
    var holding = false, speedIdx = 0, lastSpeedText = "", openStart = performance.now();
    var raf = 0, last = performance.now(), visible = true, lastTimerFrame = -1;

    function measure() {
      var r = root.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      dpr = Math.min(global.devicePixelRatio || 1, o.maxDpr);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      freeTarget(gl, handRT); freeTarget(gl, sceneRT); freeTarget(gl, bloomA); freeTarget(gl, bloomB);
      handRT = target(gl, Math.ceil(W / o.cell), Math.ceil(H / o.cell), byte);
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

    function render() {
      var theta = time.elapsed * o.rotationSpeed;
      var open = reduced ? 1 : power1InOut(Math.min((performance.now() - openStart) / 3000, 1));
      gl.disable(gl.DEPTH_TEST);

      // 1) hand: one ray per dither cell
      gl.bindFramebuffer(gl.FRAMEBUFFER, handRT.fb); gl.viewport(0, 0, handRT.w, handRT.h);
      gl.disable(gl.BLEND);
      gl.useProgram(pHand.p);
      gl.uniform2f(pHand.u.uView, W, H); gl.uniform1f(pHand.u.uCell, o.cell);
      gl.uniform1f(pHand.u.uTheta, theta); gl.uniform1f(pHand.u.uS, handS); gl.uniform1f(pHand.u.uOffY, handY);
      gl.bindVertexArray(triVao); gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 2) scene: bg, glyph hand, dust, wireframe (source render order)
      gl.bindFramebuffer(gl.FRAMEBUFFER, sceneRT.fb); gl.viewport(0, 0, sceneRT.w, sceneRT.h);
      var bg = rgb(o.colors.bg); gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(pGlyph.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, handRT.tex);
      gl.uniform1i(pGlyph.u.uHand, 0); gl.uniform1f(pGlyph.u.uCellPx, o.cell * dpr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.useProgram(pDust.p);
      gl.uniformMatrix4fv(pDust.u.uPV, false, PV);
      gl.uniform1f(pDust.u.uTime, time.elapsed); gl.uniform1f(pDust.u.uScale, time.scale.v);
      gl.uniform1f(pDust.u.uOpen, open); gl.uniform1f(pDust.u.uZ0, o.dustRange[0]); gl.uniform1f(pDust.u.uZ1, o.dustRange[1]);
      gl.bindVertexArray(dustVao); gl.drawArraysInstanced(gl.LINES, 0, shardCount, nDust);

      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(pWire.p);
      gl.uniformMatrix4fv(pWire.u.uPV, false, PV);
      gl.uniform1f(pWire.u.uTheta, theta); gl.uniform1f(pWire.u.uS, handS); gl.uniform1f(pWire.u.uOffY, handY);
      gl.uniform1f(pWire.u.uA, o.wireAlpha);
      gl.bindVertexArray(wireVao); gl.drawArrays(gl.LINES, 0, wireCount);
      gl.disable(gl.BLEND);

      // 3) bloom (quarter res)
      gl.useProgram(pBlur.p); gl.bindVertexArray(triVao);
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

      // 4) spectral barrel blur to screen
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(pFinal.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sceneRT.tex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bloomB.tex);
      gl.uniform1i(pFinal.u.uScene, 0); gl.uniform1i(pFinal.u.uBloom, 1);
      gl.uniform2f(pFinal.u.uOut, canvas.width, canvas.height);
      gl.uniform1f(pFinal.u.uAmt, o.streak * (o.aberration + Math.max(time.scale.v - 1, 0) * 0.45));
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
          time.target += (0.02 + (0.6 - 0.02) * smoothstep(4, 8, time.scale.v)) * (dt * 60);
          time.target = Math.min(Math.max(time.target, 0), o.maxSpeed);
        } else time.target = time.base;
        if (Math.abs(time.scale.v - time.target) > 0.01) damp(time.scale, time.target, 1, dt, 5);
        else { time.scale.v = time.target; time.scale.vel = 0; }
      }
      time.elapsed += dt * time.scale.v;
      time.frames++;
    }

    function frame(now) {
      raf = 0;
      var dt = Math.min((now - last) / 1000, 0.1); last = now;
      step(dt);
      render();
      hud(false);
      if (visible && !reduced) raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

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
    root.addEventListener("pointerdown", down);
    global.addEventListener("pointerup", up);
    global.addEventListener("pointercancel", up);
    global.addEventListener("blur", up);
    root.addEventListener("keydown", key); root.addEventListener("keyup", key);
    if (!root.hasAttribute("tabindex")) root.tabIndex = 0;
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
        [pHand, pGlyph, pDust, pWire, pBlur, pFinal].forEach(function (p) { gl.deleteProgram(p.p); });
        [triBuf, wireBuf, shardBuf, instBuf].forEach(function (b) { gl.deleteBuffer(b); });
        [triVao, wireVao, dustVao].forEach(function (v) { gl.deleteVertexArray(v); });
        root.classList.remove("is-on");
      },
      // jump to a scaled time (seconds); renders one frame
      seek: function (t) { time.elapsed = t; render(); hud(true); },
      setSpeed: function (v) { time.base = v; if (reduced) time.scale.v = v; },
      hold: function (on) { holding = !!on; },
      state: function () { return { elapsed: time.elapsed, scale: time.scale.v, target: time.target, holding: holding, cells: [handRT.w, handRT.h], handScale: handS, handY: handY }; },
      // glyph-level histogram of the current hand pass (verification helper)
      levels: function () {
        var px = new Uint8Array(handRT.w * handRT.h * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, handRT.fb);
        gl.readPixels(0, 0, handRT.w, handRT.h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        var hist = [0, 0, 0, 0, 0], minY = 1e9, maxY = -1, minX = 1e9, maxX = -1;
        for (var k = 0; k < px.length; k += 4) {
          if (px[k + 3] < 7) continue;
          hist[Math.min(Math.floor(px[k] / 255 * o.shades), o.shades - 1)]++;
          var idx = k / 4, x = idx % handRT.w, y = idx / handRT.w | 0;
          minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
        }
        // bbox in CSS px, top-left origin
        return { hist: hist, bbox: { left: minX * o.cell, right: (maxX + 1) * o.cell, top: H - (maxY + 1) * o.cell, bottom: H - minY * o.cell } };
      }
    };
  }

  global.DitherHand = { mount: mount };
})(window);
