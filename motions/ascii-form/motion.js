/*
 * ASCII FORM
 * A small 3D scene (a lit metallic monogram plane, an SDF bust and a noise
 * plane) is rendered at 0.2x into a texture. Every second row of that texture
 * becomes a row of characters: one glyph per 5.2 x 10 px cell, picked from a
 * density ramp by luminance, drawn as instanced quads from a glyph atlas.
 * The cursor pushes the glyphs aside (lens + fading wake), clicks send
 * shockwaves, scrolling makes the rows wobble, and an idle page slowly melts.
 * On load the monogram zooms from 10x down to its size while a point light
 * fades from a bright flare into a raking side light: noise resolves into form.
 * Scrolling into the bio pops a bust out of the fog that turns and follows the
 * cursor; the bio lines rise, and hovered letters drop off the page.
 *
 * Another scene can replace all of that: `scene: { glsl, glyph, uniforms, textures }` swaps the ray-cast scene and
 * the melt for the caller's own GLSL and keeps the camera, material, ramp, lens, wake and shockwaves.
 *
 * AsciiForm.mount(root, options) -> { destroy, ripple, skipIntro, state, cells,
 *                                     setLight, update, invalidate, wake, toWorld, toScreen }
 * AsciiForm.pose(rx, ry, spin, face) -> { m, inv } rotation matrices (column-major) for a scene's uniforms
 */
(function (global) {
  "use strict";

  var DEFAULTS = {
    ramp: " .,:;i1tL0@▒▓▓▓███", // source charset 0
    glyphFont: "10px 'Andale Mono', AndaleMono, Menlo, Consolas, monospace",
    sceneScale: 0.2,         // scene texture = viewport x 0.2 (source g)
    charSpace: 5.2,          // 26 * 0.2 (source uCharSpace)
    lineHeight: 10,          // 50 * 0.2 (source uLineHeight)
    cell: [12, 16],          // glyph quad size in px (source gu, _u)
    cellOrigin: [1, 12],     // glyph pen position inside the quad (source vu, yu)
    fov: 35,
    monogram: "Ms",          // drawn into the mask when no `mask` image is given
    monogramFont: "\"Bodoni 72\", \"Bodoni MT\", Didot, \"Playfair Display\", Georgia, serif",
    mask: null,              // optional image URL: white shape on black
    maskSize: [1400, 1213],  // mask canvas size = plane aspect (source ra.jpg)
    planeDiv: 450,           // plane units = mask px / 450 (650 under 1024px)
    planeZ: -3,
    introScale: 10,          // hero plane scale 10 -> 1 (0.4 mobile) over 6 s, power3.out
    introDuration: 6,
    light: [-1.2, -1.2, -1.5],
    lightIntensity: 200,     // point light: intensity 200, distance 100, decay 10
    figure: true,
    figureX: -0.75,
    figureAlbedo: 0.55,      // the bust's base colour (the plane is white)
    figureOnMobile: false,   // the source drops the figure under 1024px
    intro: true,             // loader + dissolve reveal + zoom
    ink: null,               // glyph colour [r,g,b] 0-255; null = read --af-ink from CSS
    maxDpr: 2,
    rowStep: 2,              // scene rows per character row
    originX: null,           // x of column 0 in px; null = the source's -W * sceneScale / 10
    lightDecay: 10,          // falloff exponent of the point light
    rampSteps: null,         // density steps; null = ramp.length - 1 (a bigger atlas can hold several glyph sets)
    drawGlyph: null,         // fn(ctx, i, w, h): draw atlas cell i instead of ramp[i]
    scene: null,             // { glsl, glyph, uniforms(), textures }: a custom scene, see README "Custom scenes"
    onFrame: null            // fn(dt, t, { melt, idle, x, y, amount }) before each frame, dt in s; return true to force a render
  };

  // ---------- easing (GSAP names) ----------
  var E = {
    none: function (p) { return p; },
    power1Out: function (p) { return 1 - (1 - p) * (1 - p); },
    power2Out: function (p) { return 1 - Math.pow(1 - p, 3); },
    power3Out: function (p) { return 1 - Math.pow(1 - p, 4); },
    power2In: function (p) { return p * p * p; },
    backOut: function (s) { return function (p) { p -= 1; return 1 + (s + 1) * p * p * p + s * p * p; }; }
  };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(a, b) { return a + Math.random() * (b - a); }

  // ---------- shaders ----------
  var FULL_VS = "#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}";

  function glslFloat(v) { return v % 1 ? String(v) : v + "."; }

  // uniforms and maths shared by the built-in scene and custom ones
  function sceneCommon(o) { return [
    "#version 300 es",
    "precision highp float;",
    "uniform vec2 uRes; uniform float uAspect, uTanH, uTime;",
    "uniform sampler2D uMask; uniform vec2 uPlane; uniform float uScale, uOpacity, uPlaneZ;",
    "uniform vec3 uLight; uniform float uIntensity;",
    "uniform float uRomoOn, uFigAlbedo; uniform vec3 uRomoPos; uniform mat3 uRomoInv;",
    "out vec4 o;",
    // classic Perlin noise (same as the source's background plane)
    "vec4 m289(vec4 x){return x-floor(x*(1./289.))*289.;}",
    "vec4 perm(vec4 x){return m289(((x*34.)+1.)*x);}",
    "vec4 tis(vec4 r){return 1.79284291400159-.85373472095314*r;}",
    "vec2 fd(vec2 t){return t*t*t*(t*(t*6.-15.)+10.);}",
    "float cnoise(vec2 P){vec4 Pi=floor(P.xyxy)+vec4(0.,0.,1.,1.);vec4 Pf=fract(P.xyxy)-vec4(0.,0.,1.,1.);Pi=m289(Pi);",
    "vec4 ix=Pi.xzxz,iy=Pi.yyww,fx=Pf.xzxz,fy=Pf.yyww;vec4 i=perm(perm(ix)+iy);vec4 gx=fract(i*(1./41.))*2.-1.;vec4 gy=abs(gx)-.5;",
    "vec4 tx=floor(gx+.5);gx=gx-tx;vec2 g00=vec2(gx.x,gy.x),g10=vec2(gx.y,gy.y),g01=vec2(gx.z,gy.z),g11=vec2(gx.w,gy.w);",
    "vec4 n=tis(vec4(dot(g00,g00),dot(g01,g01),dot(g10,g10),dot(g11,g11)));g00*=n.x;g01*=n.y;g10*=n.z;g11*=n.w;",
    "float n00=dot(g00,vec2(fx.x,fy.x)),n10=dot(g10,vec2(fx.y,fy.y)),n01=dot(g01,vec2(fx.z,fy.z)),n11=dot(g11,vec2(fx.w,fy.w));",
    "vec2 f=fd(Pf.xy);vec2 nx=mix(vec2(n00,n01),vec2(n10,n11),f.x);return 2.3*mix(nx.x,nx.y,f.y);}",
    "float toSRGB(float c){return c<.0031308?c*12.92:1.055*pow(c,1./2.4)-.055;}",
    // MeshStandardMaterial, metalness .8, roughness .5, one point light (decay 10) + ambient 1
    "float shade(vec3 P, vec3 N, float base){",
    "  vec3 V=normalize(-P); if(dot(N,V)<0.) N=-N;",
    "  vec3 Lv=uLight-P; float d=length(Lv); vec3 L=Lv/d;",
    "  float att=1./max(pow(d," + glslFloat(o.lightDecay) + "),.01); float cut=clamp(1.-pow(d/100.,4.),0.,1.); att*=cut*cut;",
    "  float NL=clamp(dot(N,L),0.,1.); vec3 H=normalize(L+V);",
    "  float NH=clamp(dot(N,H),0.,1.), NV=clamp(dot(N,V),1e-3,1.), VH=clamp(dot(V,H),0.,1.);",
    "  float a2=.0625; float den=NH*NH*(a2-1.)+1.; float D=a2/(3.14159265*den*den);",
    "  float gv=NL*sqrt(a2+(1.-a2)*NV*NV), gl=NV*sqrt(a2+(1.-a2)*NL*NL); float Vis=.5/max(gv+gl,1e-6);",
    "  float diff=base*.2; float f0=mix(.04,base,.8);",
    "  float fr=exp2((-5.55473*VH-6.98316)*VH); float F=f0*(1.-fr)+fr;",
    "  float irr=NL*uIntensity*att;",
    "  return toSRGB(irr*(diff/3.14159265+F*Vis*D)+diff/3.14159265);",
    "}",
    "float sdE(vec3 p,vec3 r){float k0=length(p/r);float k1=length(p/(r*r));return k0*(k0-1.)/k1;}",
    "float sdC(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}",
    "float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}",
    "float smax(float a,float b,float k){return -smin(-a,-b,k);}"
  ]; }

  var BUILTIN_SCENE = [
    // a plinth bust, about 0.95 units tall, origin near the collar
    "float bust(vec3 p){",
    "  vec3 q=vec3(abs(p.x),p.y,p.z);",
    "  float h=sdE(p-vec3(0.,.30,0.),vec3(.122,.162,.148));",
    "  h=smin(h,sdE(p-vec3(0.,.205,.03),vec3(.092,.095,.105)),.06);",
    "  h=smin(h,sdE(p-vec3(0.,.352,-.03),vec3(.138,.138,.158)),.03);",
    "  h=smin(h,sdC(p,vec3(0.,.305,.132),vec3(0.,.245,.17),.021),.03);",
    "  h=smin(h,sdE(q-vec3(.125,.285,-.008),vec3(.022,.042,.03)),.015);",
    "  h=smax(h,-(length(q-vec3(.047,.312,.14))-.027),.02);",
    "  h=smax(h,-(length(p-vec3(0.,.198,.142))-.018),.015);",
    "  float n=sdC(p,vec3(0.,.03,-.02),vec3(0.,.22,-.01),.06);",
    "  float b=sdE(p-vec3(0.,-.21,-.01),vec3(.30,.25,.165));",
    "  b=smin(b,sdC(q,vec3(0.,-.07,-.015),vec3(.215,-.095,-.015),.092),.08);",
    "  b=smin(b,n,.07);",
    "  b=smax(b,-(p.y+.43),.02);",
    "  return smin(h,b,.05);",
    "}",
    "vec3 bustN(vec3 p){vec2 e=vec2(.0015,-.0015);return normalize(e.xyy*bust(p+e.xyy)+e.yyx*bust(p+e.yyx)+e.yxy*bust(p+e.yxy)+e.xxx*bust(p+e.xxx));}",
    "void main(){",
    "  vec2 ndc=gl_FragCoord.xy/uRes*2.-1.;",
    "  vec3 rd=normalize(vec3(ndc.x*uTanH*uAspect,ndc.y*uTanH,-1.));",
    "  vec3 col=vec3(1.);",
    // background noise plane at z -15 (30x30 units, uv = local position)
    "  { vec2 uv=rd.xy*(15./-rd.z); float n=cnoise(uv*.1+uTime*.5)*100.; float a=cnoise(uv*.2-uTime*.2)*n*5.*.0025;",
    "    col=mix(col,clamp(vec3(n),0.,1.),clamp(a,0.,1.)); }",
    // the bust (opaque, fogged 3.5 -> 4)
    "  float tB=1e9;",
    "  if(uRomoOn>.5){",
    "    vec3 ro=uRomoInv*(-uRomoPos); vec3 r=uRomoInv*rd; vec3 c=vec3(0.,.03,0.);",
    "    vec3 oc=ro-c; float b=dot(oc,r); float h=b*b-dot(oc,oc)+.36;",
    "    if(h>0.){ h=sqrt(h); float t=max(-b-h,0.), te=-b+h;",
    "      for(int i=0;i<72;i++){ float d=bust(ro+r*t); if(d<.0012){tB=t;break;} t+=d*.95; if(t>te) break; }",
    "      if(tB<1e8){ vec3 pl=ro+r*tB; vec3 nl=bustN(pl);",
    "        float ao=clamp(.5+bust(pl+nl*.04)/.04*.5,0.,1.);",
    "        vec3 P=rd*tB; vec3 N=nl*uRomoInv;",
    "        float s=shade(P,N,uFigAlbedo*mix(.55,1.,ao));",
    "        col=vec3(mix(s,1.,smoothstep(3.5,4.,-P.z))); }",
    "    }",
    "  }",
    // the monogram plane (alpha map, transparent, in front unless the bust is nearer)
    "  if(uOpacity>.001){",
    "    float t=-uPlaneZ/-rd.z; vec3 P=rd*t;",
    // sample outside any branch: a derivative across the plane edge would pick the
    // smallest mip (a grey average) and draw a dotted frame around the plane
    "    vec2 uv=P.xy/uScale/uPlane+.5;",
    "    float a=texture(uMask,vec2(uv.x,1.-uv.y)).g*uOpacity;",
    "    a*=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.)*step(t,tB);",
    "    if(a>0.){ float s=mix(shade(P,vec3(0.,0.,1.),1.),1.,smoothstep(3.5,4.,-P.z)); col=mix(col,vec3(s),a); }",
    "  }",
    "  o=vec4(col,1.);",
    "}"
  ];

  // a custom scene gets the ray and the cell's position in CSS px, and returns
  // (paper: 1 = empty cell .. 0 = densest glyph, then three free channels for its glyph hook)
  function sceneFS(o) {
    return sceneCommon(o).concat(o.scene ? [
      "uniform vec2 uView, uTexel;",
      o.scene.glsl,
      "void main(){",
      "  vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)*uTexel;",
      "  vec2 ndc=vec2(px.x/uView.x*2.-1.,1.-px.y/uView.y*2.);",
      "  o=clamp(scene(normalize(vec3(ndc.x*uTanH*uAspect,ndc.y*uTanH,-1.)),px),0.,1.);",
      "}"
    ] : BUILTIN_SCENE).join("\n");
  }

  var GLYPH_VS = function (nRip, nTrail, o) {
    var custom = o.scene;
    return [
      "#version 300 es",
      "precision highp float; precision highp int;",
      "uniform sampler2D tScene; uniform int uCols; uniform ivec2 uSceneSize;",
      "uniform vec2 uScreen, uCell, uCellOrigin; uniform float uInitialX, uCharSpace, uLineHeight, uMaxIdx, uCharCount;",
      "uniform vec3 uPointer; uniform float uWobble, uMelt, uTime;",
      "uniform vec4 uRipples[" + nRip + "]; uniform vec3 uTrail[" + nTrail + "];",
      "out vec2 vUv; out float vAlpha;",
      "float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}"
    ].concat(custom ? ["uniform vec3 uColor; out vec3 vTint;", custom.glyph] : [], [
      "void main(){",
      "  int id=gl_InstanceID; vec2 aCell=vec2(float(id%uCols),float(id/uCols));",
      "  int vi=gl_VertexID; vec2 corner=vec2(float(vi==1||vi==4||vi==5),float(vi==2||vi==3||vi==5));",
      // only every other scene row becomes characters (row 0 = top)
      "  ivec2 st=ivec2(int(aCell.x),uSceneSize.y-1-int(aCell.y)*" + o.rowStep + ");"
    ], custom ? [
      "  vec4 s=texelFetch(tScene,clamp(st,ivec2(0),uSceneSize-1),0);",
      "  float brightness=s.r;"
    ] : [
      "  vec3 color=texelFetch(tScene,clamp(st,ivec2(0),uSceneSize-1),0).rgb;",
      "  float brightness=dot(color,vec3(.2126,.7152,.0722));"
    ], [
      "  float idx=floor((1.-brightness)*uMaxIdx);",
      "  vec2 cellPos=vec2(uInitialX+aCell.x*uCharSpace,aCell.y*uLineHeight);",
      "  vec2 offset=vec2(sin(cellPos.y*.02+uTime*5.)*uWobble,0.);",
      "  float boost=0.;",
      // lens: displacement grows with distance (zero under the cursor), peaks near a third of the radius
      "  if(uPointer.z>.004){ vec2 d=cellPos-uPointer.xy; float len=length(d); float R=160.+40.*uPointer.z;",
      "    if(len<R){ float f=1.-len/R; f*=f; offset+=d*f*40.*(6.75/R)*uPointer.z; } }",
      // wake: strongest blob per cell wins
      "  float tf=0.; vec2 tp=vec2(0.);",
      "  for(int i=0;i<" + nTrail + ";i++){ vec3 tr=uTrail[i]; if(tr.z<=0.) continue; vec2 d=cellPos-tr.xy; float len=length(d);",
      "    float R=mix(40.,90.,tr.z); if(len<R){ float f=smoothstep(R,0.,len)*tr.z; if(f>tf){ tf=f; tp=d/R*(1.-len/R); } } }",
      "  offset+=tp*tf*48.;",
      // click shockwaves
      "  for(int i=0;i<" + nRip + ";i++){ vec4 r=uRipples[i]; if(r.w<=0.) continue; vec2 d=cellPos-r.xy; float len=max(length(d),1.);",
      "    float band=(len-r.z)/60.; if(abs(band)<1.){ float w=(1.-band*band)*r.w; offset+=d/len*w*14.; boost+=w*5.; } }"
    ], custom ? [] : [
      // idle melt
      "  if(uMelt>0.){ float c=hash(vec2(aCell.x,7.)); float drip=(.25+.75*c*c)*(.3+cellPos.y/uScreen.y);",
      "    offset.y+=uMelt*drip*260.; offset.x+=sin(uTime*2.+aCell.x*.3)*uMelt*3.; }"
    ], [
      "  vAlpha=1.;",
      "  if(idx<.5&&boost>0.){ vAlpha=smoothstep(0.,1.,boost); idx=min(uMaxIdx,ceil(boost)); }",
      "  else if(idx<.5&&tf>0.){ vAlpha=smoothstep(0.,.45,tf); idx=4.; }",
      "  else { idx=min(uMaxIdx,idx+floor(boost+.5)); }"
    ], custom ? ["  vTint=uColor; glyph(aCell,cellPos,s,offset,idx,vAlpha,vTint);"] : [], [
      "  vUv=vec2((idx+corner.x)/uCharCount,corner.y);",
      "  vec2 p=cellPos+offset-uCellOrigin+corner*uCell;",
      "  gl_Position=vec4(p.x/uScreen.x*2.-1.,1.-p.y/uScreen.y*2.,0.,1.);",
      "  if(idx<.5) gl_Position=vec4(2.,2.,2.,1.);",
      "}"
    ]).join("\n");
  };

  var GLYPH_FS = [
    "#version 300 es",
    "precision mediump float;",
    "uniform sampler2D tAtlas; uniform vec3 uColor;",
    "in vec2 vUv; in float vAlpha; out vec4 o;",
    "void main(){ float a=texture(tAtlas,vUv).a*vAlpha; o=vec4(uColor*a,a); }"
  ].join("\n");

  // same, with the colour chosen per glyph by the custom scene
  var TINT_FS = GLYPH_FS.replace("uniform vec3 uColor;", "in vec3 vTint;").replace("uColor*a", "vTint*a");

  var N_RIP = 4, N_TRAIL = 24;

  // ---------- rotations (column-major 3x3) ----------
  function rotX(a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c]; }
  function rotY(a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; }
  function mul(a, b) {
    var r = new Array(9);
    for (var c = 0; c < 3; c++) for (var rr = 0; rr < 3; rr++) {
      r[c * 3 + rr] = a[rr] * b[c * 3] + a[3 + rr] * b[c * 3 + 1] + a[6 + rr] * b[c * 3 + 2];
    }
    return r;
  }
  function transpose(m) { return [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]; }
  // Euler XYZ (z = 0), then the model's own spin about its vertical axis. `face` turns the whole pose first:
  // -atan(x / -z) squares an off-centre model to the camera, which otherwise sees it leaning over
  function pose(rx, ry, spin, face) {
    var m = mul(mul(rotX(rx), rotY(ry)), rotY(spin || 0));
    if (face) m = mul(rotY(face), m);
    return { m: m, inv: transpose(m) };
  }

  function mount(root, options) {
    var o = Object.assign({}, DEFAULTS, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var motion = !reduced;
    var ramp = Array.from(o.ramp);
    var maxIdx = o.rampSteps || ramp.length - 1;
    var listeners = [];
    var raf = 0, destroyed = false;
    function on(t, ev, fn, opt) { t.addEventListener(ev, fn, opt); listeners.push([t, ev, fn, opt]); }

    var q = function (s) { return root.querySelector(s); };
    var qa = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
    var canvas = q("[data-af-canvas]");
    var heroEl = q("[data-af-hero]");
    var introEl = q("[data-af-intro]");
    var heroTitles = qa("[data-af-title]");

    // ---------- tweens ----------
    var tweens = [];
    function tween(obj, to, dur, ease, opt) {
      opt = opt || {};
      var t = { obj: obj, to: to, from: {}, dur: dur * 1000, ease: ease || E.none, start: now() + (opt.delay || 0) * 1000, started: false, opt: opt };
      tweens.push(t);
      return t;
    }
    function kill(obj) { tweens = tweens.filter(function (t) { return t.obj !== obj; }); }
    function stepTweens(time) {
      for (var i = 0; i < tweens.length; i++) {
        var t = tweens[i];
        if (time < t.start) continue;
        if (!t.started) { t.started = true; for (var k in t.to) t.from[k] = t.obj[k]; }
        var p = t.dur > 0 ? clamp((time - t.start) / t.dur, 0, 1) : 1, e = t.ease(p);
        for (var key in t.to) t.obj[key] = t.from[key] + (t.to[key] - t.from[key]) * e;
        if (t.opt.onUpdate) t.opt.onUpdate(t.obj);
        if (p >= 1) { tweens.splice(i--, 1); if (t.opt.onComplete) t.opt.onComplete(t.obj); }
      }
    }
    function now() { return performance.now(); }

    // ---------- state ----------
    var W = 0, H = 0, dpr = 1, mobile = false;
    var sceneW = 1, sceneH = 1, cols = 1, rows = 1;
    var hero = { opacity: 0, shown: false, armed: false };
    var zoom = { scale: 1, active: false };
    var romo = { z: 1, rx: 0, ry: 0, spin: 0, shown: false };
    var light = { x: o.light[0], y: o.light[1], z: o.light[2], i: o.lightIntensity };
    var mouse = { x: global.innerWidth / 2, y: global.innerHeight / 2, ex: global.innerWidth / 2, ey: global.innerHeight / 2, first: true };
    var lastPointer = { x: mouse.ex, y: mouse.ey };
    var pointerInside = false, pointerAmount = 0, scrollVel = 0, lastScrollY = global.scrollY;
    var trail = [], trailHead = { x: 0, y: 0, strength: 0 };
    var ripples = [];
    var melt = { v: 0 }, melting = false;
    var lastActivity = now(), frameNo = 0, noiseTime = 0;
    var dirty = true;
    var heroTriggerEnd = 0, romoStart = 0, romoEnd = 0;

    // ---------- GL ----------
    var gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) { root.classList.add("af-nogl"); return { destroy: function () {} }; }

    function compile(vs, fs) {
      function sh(type, src) {
        var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
      }
      var p = gl.createProgram();
      var v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
      gl.attachShader(p, v); gl.attachShader(p, f);
      gl.linkProgram(p);
      gl.deleteShader(v); gl.deleteShader(f);                  // freed together with the program
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}, types = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i++) {
        var info = gl.getActiveUniform(p, i), name = info.name.replace(/\[0\]$/, "");
        u[name] = gl.getUniformLocation(p, info.name); types[name] = info.type;
      }
      return { p: p, u: u, types: types };
    }
    // a custom scene's values go to whichever of the two programs uses them (float, vec2-4, mat3 and arrays)
    function setCustom(prg, values) {
      for (var name in values) {
        var loc = prg.u[name], v = values[name];
        if (!loc) continue;
        switch (prg.types[name]) {
          case gl.FLOAT: if (typeof v === "number") gl.uniform1f(loc, v); else gl.uniform1fv(loc, v); break;
          case gl.FLOAT_VEC2: gl.uniform2fv(loc, v); break;
          case gl.FLOAT_VEC3: gl.uniform3fv(loc, v); break;
          case gl.FLOAT_VEC4: gl.uniform4fv(loc, v); break;
          case gl.FLOAT_MAT3: gl.uniformMatrix3fv(loc, false, v); break;
        }
      }
    }
    var scenePrg = compile(FULL_VS, sceneFS(o));
    var glyphPrg = compile(GLYPH_VS(N_RIP, N_TRAIL, o), o.scene ? TINT_FS : GLYPH_FS);
    var vao = gl.createVertexArray();

    var sceneTex = gl.createTexture(), fbo = gl.createFramebuffer();
    var atlasTex = gl.createTexture(), maskTex = gl.createTexture();

    function texParams(t, filter, mip) {
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    // pictures a custom scene samples: scene.textures = { uniformName: loaded image }, on units 2 and up
    var pictures = Object.keys((o.scene && o.scene.textures) || {}).map(function (name) {
      var t = gl.createTexture();
      texParams(t, gl.LINEAR, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, o.scene.textures[name]);
      return { name: name, tex: t };
    });
    function bindPictures(prg) {
      pictures.forEach(function (p, i) {
        if (!prg.u[p.name]) return;
        gl.activeTexture(gl.TEXTURE2 + i); gl.bindTexture(gl.TEXTURE_2D, p.tex); gl.uniform1i(prg.u[p.name], 2 + i);
      });
    }

    // glyph atlas: one 12x16 cell per ramp step, 10px monospace, pen at (1, 12)
    function buildAtlas() {
      var c = document.createElement("canvas"), x = c.getContext("2d");
      var ad = Math.max(1, Math.round(dpr));
      c.width = o.cell[0] * ramp.length * ad; c.height = o.cell[1] * ad;
      x.setTransform(ad, 0, 0, ad, 0, 0);
      x.font = o.glyphFont; x.fillStyle = "#fff";
      for (var i = 0; i < ramp.length; i++) {
        if (!o.drawGlyph) { x.fillText(ramp[i], i * o.cell[0] + o.cellOrigin[0], o.cellOrigin[1]); continue; }
        x.save(); x.translate(i * o.cell[0], 0);
        x.beginPath(); x.rect(0, 0, o.cell[0], o.cell[1]); x.clip();   // no bleeding into the neighbour cell
        o.drawGlyph(x, i, o.cell[0], o.cell[1]);
        x.restore();
      }
      texParams(atlasTex, gl.LINEAR, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      dirty = true;
    }

    // monogram mask: white letters on black (the source uses an inverted image as alphaMap)
    function drawMonogram() {
      var c = document.createElement("canvas"), x = c.getContext("2d");
      var w = o.maskSize[0], h = o.maskSize[1];
      c.width = w; c.height = h;
      x.fillStyle = "#000"; x.fillRect(0, 0, w, h);
      x.fillStyle = "#fff"; x.textBaseline = "alphabetic";
      var chars = Array.from(o.monogram);
      // first letter big and left, the second smaller and tucked into it (a ligature-like monogram)
      x.font = "700 " + (h * 1.02) + "px " + o.monogramFont;
      var m0 = x.measureText(chars[0] || "");
      var s0 = Math.min(1, (w * 0.74) / Math.max(1, m0.width));
      x.save(); x.translate(w * 0.02, h * 0.86); x.scale(s0, 1); x.fillText(chars[0] || "", 0, 0); x.restore();
      if (chars[1]) {
        x.font = "700 " + (h * 1.1) + "px " + o.monogramFont;
        var m1 = x.measureText(chars[1]);
        x.fillText(chars[1], w * 0.98 - m1.width, h * 0.84);
      }
      return c;
    }
    function uploadMask(src) {
      texParams(maskTex, gl.LINEAR, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.generateMipmap(gl.TEXTURE_2D);
      dirty = true;
    }
    var maskAspect = o.maskSize[0] / o.maskSize[1];
    var fontsReady = (document.fonts && document.fonts.ready) || Promise.resolve();
    var maskReady;
    if (o.scene) {
      maskReady = fontsReady;                                  // nothing samples the mask
    } else if (o.mask) {
      maskReady = new Promise(function (res) {
        var img = new Image();
        img.onload = function () { maskAspect = img.naturalWidth / img.naturalHeight; o.maskSize = [img.naturalWidth, img.naturalHeight]; uploadMask(img); res(); };
        img.onerror = function () { uploadMask(drawMonogram()); res(); };
        img.src = o.mask;
      });
    } else {
      uploadMask(drawMonogram());
      maskReady = fontsReady.then(function () { if (!destroyed) uploadMask(drawMonogram()); });
    }

    // ---------- layout ----------
    var ink = o.ink || [0, 0, 0];
    function readInk() {
      if (o.ink) return;
      var c = document.createElement("canvas").getContext("2d");
      c.fillStyle = "#000"; c.fillStyle = getComputedStyle(root).getPropertyValue("--af-ink").trim() || "#000";
      var m = c.fillStyle.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
      if (m) ink = [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
    }
    function measure() {
      readInk();
      W = global.innerWidth; H = global.innerHeight;
      dpr = Math.min(global.devicePixelRatio || 1, o.maxDpr);
      var wasMobile = mobile; mobile = W < 1024;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      canvas.style.width = W + "px"; canvas.style.height = H + "px";
      sceneW = Math.ceil(W * o.sceneScale); sceneH = Math.ceil(H * o.sceneScale);
      cols = sceneW; rows = Math.ceil(sceneH / o.rowStep);
      texParams(sceneTex, gl.NEAREST, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, sceneW, sceneH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      buildAtlas();
      // scroll triggers (source: hero fake-div "bottom 30%"; intro "top 50%" .. "bottom 75%")
      var y = global.scrollY;
      heroTriggerEnd = heroEl ? heroEl.getBoundingClientRect().top + y + H * 0.7 : H * 0.7;
      if (introEl) {
        var r = introEl.getBoundingClientRect();
        romoStart = r.top + y - H * 0.5; romoEnd = r.bottom + y - H * 0.75;
      }
      if (wasMobile !== mobile && !zoom.active) zoom.scale = baseScale(mobile);
      text.measure();
      dirty = true;
    }
    function baseScale(m) { return m ? 0.4 : 1; }
    function planeUnits() {
      var div = mobile ? 650 : o.planeDiv;
      return [o.maskSize[0] / div, o.maskSize[1] / div];
    }

    // ---------- scene objects (source: Pd = title shape, jd = "romo" shape) ----------
    function showHero() {
      if (hero.shown) return; hero.shown = true;
      kill(hero); hero.opacity = 0;
      if (!motion) { hero.opacity = 1; dirty = true; return; }
      tween(hero, { opacity: 1 }, 1, E.power3Out);
    }
    function hideHero() {
      if (!hero.shown) return; hero.shown = false;
      kill(hero);
      if (!motion) { hero.opacity = 0; dirty = true; return; }
      tween(hero, { opacity: 0 }, 1, E.power3Out);
    }
    function zoomIn() {
      kill(zoom); zoom.scale = o.introScale; zoom.active = true;
      tween(zoom, { scale: baseScale(mobile) }, o.introDuration, E.power3Out, { onComplete: function () { zoom.active = false; } });
    }
    function figureAllowed() { return o.figure && (!mobile || o.figureOnMobile); }
    function showRomo() {
      if (romo.shown || !figureAllowed()) return; romo.shown = true;
      kill(romo);
      if (!motion) { romo.z = o.planeZ; dirty = true; return; }
      romo.z = -4.4;
      tween(romo, { z: o.planeZ }, 0.9, E.backOut(2));
    }
    function hideRomo() {
      if (!romo.shown) return; romo.shown = false;
      kill(romo);
      if (!motion) { romo.z = -33; dirty = true; return; }
      tween(romo, { z: -4.4 }, 0.4, E.power1Out, { onComplete: function () { romo.z = -33; } });
    }

    // ---------- input ----------
    function mark() { lastActivity = now(); }
    on(global, "pointermove", function (e) {
      mouse.x = e.clientX; mouse.y = e.clientY; pointerInside = true;
      if (mouse.first) { mouse.ex = mouse.x; mouse.ey = mouse.y; lastPointer.x = mouse.x; lastPointer.y = mouse.y; mouse.first = false; }
    }, { passive: true });
    on(document.documentElement, "pointerleave", function () { pointerInside = false; });
    on(global, "pointerdown", function (e) { mark(); addRipple(e.clientX, e.clientY, 1); }, { passive: true });
    on(global, "keydown", mark);
    on(global, "resize", function () { measure(); });

    function addRipple(x, y, power) {
      if (!motion) return;
      ripples.push({ x: x, y: y, power: power || 1, start: now() });
      if (ripples.length > N_RIP) ripples.shift();
    }

    // ---------- uniforms buffers ----------
    var ripArr = new Float32Array(N_RIP * 4), trailArr = new Float32Array(N_TRAIL * 3);
    var romoInv = new Float32Array(9);

    function updateTrail(t) {
      var hx = mouse.ex, hy = mouse.ey;
      trailHead.x = hx; trailHead.y = hy; trailHead.strength = Math.min(1, pointerAmount) * 0.9;
      var first = trail[0], a = first ? Math.hypot(hx - first.x, hy - first.y) : Infinity;
      if (a > 10) {
        var n = first ? Math.min(4, Math.floor(a / 10)) : 1;
        for (var k = n; k >= 1; k--) {
          var s = k / n, f = 1 - s + 1 / n;
          trail.unshift({ x: first ? first.x + (hx - first.x) * f : hx, y: first ? first.y + (hy - first.y) * f : hy, time: t, base: trailHead.strength });
        }
        if (trail.length > 23) trail.length = 23;
      }
      while (trail.length && t - trail[trail.length - 1].time >= 650) trail.pop();
      for (var i = 0; i < trail.length; i++) {
        var r = 1 - (t - trail[i].time) / 650;
        trail[i].strength = r * r * (3 - 2 * r) * trail[i].base;
      }
    }

    function updateMelt(t) {
      var idle = t - lastActivity;
      if (!melting && idle > 4000) {
        melting = true; kill(melt); tween(melt, { v: 1 }, 8, E.power2In);
      } else if (melting && idle < 4000) {
        melting = false; kill(melt); tween(melt, { v: 0 }, 0.9, E.backOut(2.5));
      }
    }

    // ---------- frame ----------
    var lastT = now(), info = { melt: 0, idle: false, x: 0, y: 0, amount: 0 };
    function frame() {
      raf = requestAnimationFrame(frame);
      var t = now(), dt = Math.min(64, t - lastT); lastT = t;
      var k = dt / 16.667; // source runs these per 60 fps tick
      frameNo++;
      stepTweens(t);
      var force = false;
      if (o.onFrame) {
        info.melt = melt.v; info.idle = melting; info.x = mouse.ex; info.y = mouse.ey; info.amount = pointerAmount;
        force = o.onFrame(dt / 1000, t, info) === true;
        if (destroyed) return;
      }
      text.step(t);

      // scroll-driven triggers
      var sy = global.scrollY;
      if (hero.armed && !o.scene) { if (sy <= heroTriggerEnd) showHero(); else hideHero(); }
      if (introEl && sy >= romoStart && sy <= romoEnd) showRomo(); else hideRomo();
      var tp = clamp(sy / H, 0, 1), titleOp = 1 - E.power1Out(tp);
      for (var i = 0; i < heroTitles.length; i++) heroTitles[i].style.opacity = titleOp.toFixed(3);

      if (motion) {
        // eased mouse: 1/3.3 per tick
        var ek = 1 - Math.pow(1 - 1 / 3.3, k);
        mouse.ex += (mouse.x - mouse.ex) * ek; mouse.ey += (mouse.y - mouse.ey) * ek;
        var moved = Math.hypot(mouse.ex - lastPointer.x, mouse.ey - lastPointer.y) / Math.max(k, 1e-3);
        lastPointer.x = mouse.ex; lastPointer.y = mouse.ey;
        var target = pointerInside ? Math.min(2.2, moved / 10) : 0;
        pointerAmount += (target - pointerAmount) * (1 - Math.pow(0.65, k));
        if (Math.abs(mouse.x - mouse.ex) > 0.5) mark();
        updateTrail(t);
        var dy = sy - lastScrollY;
        if (dy !== 0) mark();
        var sv = clamp(dy * 0.3 / Math.max(k, 1e-3), -6, 6);
        scrollVel += (sv - scrollVel) * (1 - Math.pow(0.85, k));
        updateMelt(t);
        // light follows the cursor in the hero, and flares while the plane is still zoomed in
        var a = mouse.ex / W - 0.5, s = mouse.ey / H - 0.5;
        var base = baseScale(mobile), u = clamp((zoom.scale - base) / (o.introScale - base), 0, 1), d = Math.sqrt(u);
        if (hero.shown && !o.scene) {
          var lx = (o.light[0] + a * 0.5) + (0.4 - (o.light[0] + a * 0.5)) * d;
          var ly = (o.light[1] - s * 0.5) + (0.4 - (o.light[1] - s * 0.5)) * d;
          var lr = 1 - Math.pow(1 - (0.03 + d * 0.2), k);
          light.x += (lx - light.x) * lr; light.y += (ly - light.y) * lr; light.z += (o.light[2] - light.z) * lr;
        }
        var li = o.lightIntensity * (1 + (hero.shown ? Math.min(1, pointerAmount) * 0.4 : 0) + d * 2.5);
        if (!o.scene) light.i += (li - light.i) * (1 - Math.pow(1 - (li > light.i ? 0.08 : 0.02), k));
        // the bust turns slowly and leans toward the cursor
        romo.ry += (a * 0.9 - romo.ry) * (1 - Math.pow(0.92, k));
        romo.rx += (s * 0.5 - romo.rx) * (1 - Math.pow(0.92, k));
        romo.spin += 0.005 * k;
        noiseTime += 0.005 * k;
        lastScrollY = sy;
        for (var r = ripples.length - 1; r >= 0; r--) if ((t - ripples[r].start) / 1000 > 1.6) ripples.splice(r, 1);
        // idle: render every other frame (source)
        if (!force && t - lastActivity > 2000 && !ripples.length && frameNo % 2) return;
        render(t);
      } else {
        if (force || tweens.length || dirty || sy !== lastScrollY) { lastScrollY = sy; render(t); }
      }
    }

    function render(t) {
      dirty = false;
      var tanH = Math.tan(o.fov * Math.PI / 360);
      // ---- scene pass (0.2x) ----
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, sceneW, sceneH);
      gl.disable(gl.BLEND);
      gl.useProgram(scenePrg.p);
      var U = scenePrg.u;
      gl.uniform2f(U.uRes, sceneW, sceneH);
      gl.uniform1f(U.uAspect, W / H); gl.uniform1f(U.uTanH, tanH); gl.uniform1f(U.uTime, noiseTime);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, maskTex); gl.uniform1i(U.uMask, 0);
      var pu = planeUnits();
      gl.uniform2f(U.uPlane, pu[0], pu[1]);
      gl.uniform1f(U.uScale, zoom.scale); gl.uniform1f(U.uOpacity, hero.opacity); gl.uniform1f(U.uPlaneZ, o.planeZ);
      gl.uniform3f(U.uLight, light.x, light.y, light.z); gl.uniform1f(U.uIntensity, light.i);
      var romoOn = figureAllowed() && romo.z < -0.5 && romo.z > -20;
      gl.uniform1f(U.uRomoOn, romoOn ? 1 : 0);
      if (romoOn) {
        romoInv.set(pose(romo.rx, romo.ry, romo.spin).inv);
        gl.uniformMatrix3fv(U.uRomoInv, false, romoInv);
        gl.uniform3f(U.uRomoPos, mobile ? 0 : o.figureX, 0, romo.z);
        gl.uniform1f(U.uFigAlbedo, o.figureAlbedo);
      }
      var custom = o.scene ? o.scene.uniforms() : null;
      if (custom) {
        gl.uniform2f(U.uView, W, H); gl.uniform2f(U.uTexel, 1 / o.sceneScale, 1 / o.sceneScale);
        setCustom(scenePrg, custom); bindPictures(scenePrg);
      }
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // ---- glyph pass ----
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(glyphPrg.p);
      U = glyphPrg.u;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sceneTex); gl.uniform1i(U.tScene, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, atlasTex); gl.uniform1i(U.tAtlas, 1);
      gl.uniform1i(U.uCols, cols); gl.uniform2i(U.uSceneSize, sceneW, sceneH);
      gl.uniform2f(U.uScreen, W, H); gl.uniform2f(U.uCell, o.cell[0], o.cell[1]); gl.uniform2f(U.uCellOrigin, o.cellOrigin[0], o.cellOrigin[1]);
      gl.uniform1f(U.uInitialX, o.originX == null ? -W * o.sceneScale / 10 : o.originX); gl.uniform1f(U.uCharSpace, o.charSpace); gl.uniform1f(U.uLineHeight, o.lineHeight);
      gl.uniform1f(U.uMaxIdx, maxIdx); gl.uniform1f(U.uCharCount, ramp.length);
      gl.uniform3f(U.uPointer, mouse.ex, mouse.ey, motion ? pointerAmount : 0);
      gl.uniform1f(U.uWobble, motion ? scrollVel : 0); gl.uniform1f(U.uMelt, motion ? melt.v : 0);
      gl.uniform1f(U.uTime, t * 0.001);
      for (var r = 0; r < N_RIP; r++) {
        var rp = ripples[r];
        if (!rp) { ripArr[r * 4 + 3] = 0; continue; }
        var age = (t - rp.start) * 0.001, life = 1 - age / 1.6;
        ripArr[r * 4] = rp.x; ripArr[r * 4 + 1] = rp.y; ripArr[r * 4 + 2] = age * 900; ripArr[r * 4 + 3] = life * life * rp.power;
      }
      gl.uniform4fv(U.uRipples, ripArr);
      for (var j = 0; j < N_TRAIL; j++) {
        var p = motion ? (j ? trail[j - 1] : trailHead) : null;
        if (p) { trailArr[j * 3] = p.x; trailArr[j * 3 + 1] = p.y; trailArr[j * 3 + 2] = p.strength; } else trailArr[j * 3 + 2] = 0;
      }
      gl.uniform3fv(U.uTrail, trailArr);
      gl.uniform3f(U.uColor, ink[0] / 255, ink[1] / 255, ink[2] / 255);
      if (custom) { setCustom(glyphPrg, custom); bindPictures(glyphPrg); }
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, cols * rows);
    }

    // ---------- DOM text: line reveal, falling letters, scramble ----------
    var text = createText(root, motion, tween, kill, E, rand);

    // ---------- loader + dissolve reveal ----------
    var loader = q("[data-af-loader]");
    var introDone = Promise.resolve();
    function runIntro() {
      if (o.scene) return;                                     // a custom scene stages its own entrance
      if (!loader) { zoomIn(); return; }
      if (!motion || !o.intro) {
        loader.parentNode && loader.classList.add("is-done");
        if (motion) zoomIn();
        return;
      }
      var labels = qa("[data-af-decode]");
      labels.forEach(function (el) { splitData(el); });
      var nameEl = q("[data-af-loader-name]"), roleEl = q("[data-af-loader-role]"), barEl = q("[data-af-loader-bar]"), hintEl = q("[data-af-loader-hint]");
      decode(nameEl, 1, false, 0.2); decode(roleEl, 1.1, false, 0.35); decode(hintEl, 1.1, false, 0.5);
      var prog = { v: 0 };
      var progressDone = new Promise(function (res) {
        // random steps of 4..19 % over .04-.16 s (steps(3)) with 0-.18 s pauses, after .3 s
        var at = 0.3, v = 0;
        while (v < 100) {
          var nv = Math.min(100, v + Math.round(rand(4, 19)));
          (function (from, to, delay, dur) {
            tween(prog, { v: to }, dur, function (p) { return Math.floor(p * 3) / 3; }, { delay: delay, onUpdate: function () { drawBar(barEl, prog.v); } });
          })(v, nv, at, rand(0.04, 0.16));
          at += 0.16 + rand(0, 0.18); v = nv;
        }
        setTimeout(res, at * 1000 + 50);
      });
      drawBar(barEl, 0);
      Promise.all([progressDone, fontsReady, maskReady]).then(function () {
        if (destroyed) return;
        setTimeout(function () {
          if (destroyed) return;
          decode(hintEl, 0.35, true, 0.25);
          splitData(barEl);
          decode(barEl, 0.35, true, 0.25, reveal);
        }, 600);
      });
    }
    function splitData(el) {
      if (!el) return;
      var s = el.getAttribute("data-text") || el.textContent;
      el.setAttribute("data-text", s);
      el.textContent = "";
      Array.from(s).forEach(function (ch) {
        var sp = document.createElement("span"); sp.className = "af-dc"; sp.setAttribute("data-char", ch); sp.textContent = ch; sp.style.opacity = "0";
        el.appendChild(sp);
      });
    }
    function drawBar(el, v) {
      if (!el) return;
      var n = Math.round(v / 100 * 27);
      var s = new Array(n + 1).join("█") + new Array(27 - n + 1).join("░");
      el.setAttribute("data-text", s);
      if (!el.querySelector(".af-dc")) { el.textContent = s; return; }
      var sp = el.children;
      for (var i = 0; i < sp.length; i++) { sp[i].setAttribute("data-char", s[i]); sp[i].textContent = s[i]; }
    }
    var BLOCKS = "░▒▓█";
    // each char decodes inside its own window [i/len*.6 + rand*.1, +.3] of the tween
    function decode(el, duration, out, delay, done) {
      if (!el) { if (done) done(); return; }
      var spans = Array.prototype.slice.call(el.querySelectorAll("[data-char]"));
      var win = spans.map(function (s, i) { var a = ((out ? spans.length - 1 - i : i) / spans.length) * 0.6 + Math.random() * 0.1; return [a, a + 0.3]; });
      var st = { t: 0 };
      tween(st, { t: 1 }, duration, E.none, {
        delay: delay,
        onUpdate: function () {
          spans.forEach(function (sp, i) {
            var ch = sp.getAttribute("data-char"), before = st.t < win[i][0], after = st.t >= win[i][1];
            if (ch === " ") return;
            if (out ? after : before) { sp.textContent = ch; sp.style.opacity = "0"; }
            else if (out ? before : after) { sp.textContent = ch; sp.style.opacity = "1"; }
            else { sp.textContent = BLOCKS[Math.floor(Math.random() * 4)]; sp.style.opacity = "1"; }
          });
        },
        onComplete: done
      });
    }
    // dissolve: 18 px cells, drawn at 6 px per cell so squares shrink in 1/6 steps; front at 900 px/s,
    // 220 px soft band, 160 px of per-cell noise; labels vanish as the front passes them
    function reveal() {
      var rc = q("[data-af-reveal]");
      var cx = W / 2, cy = H / 2, CELL = 18, RES = 6, BAND = 220, NOISE = 160, SPEED = 900;
      var cw = Math.ceil(W / CELL), ch = Math.ceil(H / CELL);
      rc.width = cw * RES; rc.height = ch * RES; rc.style.width = cw * CELL + "px"; rc.style.height = ch * CELL + "px";
      var x = rc.getContext("2d");
      x.fillStyle = getComputedStyle(root).getPropertyValue("--af-bg").trim() || "#fff";
      var noise = new Float32Array(cw * ch); for (var i = 0; i < noise.length; i++) noise[i] = Math.random();
      var total = (Math.hypot(cx, cy) + BAND + NOISE) / SPEED * 1000;
      var labels = qa("[data-af-loader-label]").map(function (el) {
        var r = el.getBoundingClientRect();
        return { el: el, distance: Math.hypot(Math.max(Math.abs(r.left + r.width / 2 - cx) - r.width / 2, 0), r.top + r.height / 2 - cy) };
      });
      function draw(e) {
        x.clearRect(0, 0, rc.width, rc.height);
        for (var r = 0; r < ch; r++) for (var c = 0; c < cw; c++) {
          var px = (c + 0.5) * CELL, py = (r + 0.5) * CELL;
          var dist = Math.hypot(px - cx, py - cy) + noise[r * cw + c] * NOISE;
          var s = Math.min(1, Math.max(0, (e - dist) / BAND + 1));
          if (s >= 1) continue;
          var sz = Math.round((1 - s) * RES); if (!sz) continue;
          var off = Math.floor((RES - sz) / 2);
          x.fillRect(c * RES + off, r * RES + off, sz, sz);
        }
        labels.forEach(function (l) { if (e > l.distance + NOISE * 0.5) l.el.style.opacity = "0"; });
      }
      draw(-380);
      loader.classList.add("is-revealing");
      zoomIn();
      addRipple(cx, cy, 2);
      mark();
      var t0 = now();
      (function loop() {
        if (destroyed) return;
        var el = now() - t0;
        draw(el / 1000 * SPEED - BAND);
        if (el < total) requestAnimationFrame(loop); else loader.classList.add("is-done");
      })();
    }

    // ---------- boot ----------
    measure();
    fontsReady.then(function () { if (!destroyed) { buildAtlas(); measure(); } });
    // the source shows the title shape 1 s after mount (CANVAS:ENTER "hero"), behind the loader
    zoom.scale = baseScale(mobile);
    var armTimer = setTimeout(function () { hero.armed = true; }, motion ? 1000 : 0);
    runIntro();
    raf = requestAnimationFrame(frame);

    return {
      destroy: function () {
        destroyed = true;
        cancelAnimationFrame(raf); clearTimeout(armTimer);
        listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
        text.destroy();
        gl.deleteTexture(sceneTex); gl.deleteTexture(atlasTex); gl.deleteTexture(maskTex);
        pictures.forEach(function (p) { gl.deleteTexture(p.tex); });
        gl.deleteFramebuffer(fbo); gl.deleteProgram(scenePrg.p); gl.deleteProgram(glyphPrg.p); gl.deleteVertexArray(vao);
        tweens = [];
      },
      ripple: function (x, y, p) { addRipple(x, y, p); mark(); },
      skipIntro: function () {
        kill(zoom); kill(hero); hero.armed = true;
        zoom.scale = baseScale(mobile); zoom.active = false;
        if (hero.shown) hero.opacity = 1;
        if (loader) loader.classList.add("is-done");
        dirty = true;
      },
      // --- for custom scenes: the light is the caller's, and px <-> scene units keep DOM and glyphs in register
      setLight: function (x, y, z, i) { light.x = x; light.y = y; light.z = z; if (i != null) light.i = i; dirty = true; },
      update: function (opts) { Object.assign(o, opts); measure(); },
      invalidate: function () { dirty = true; },
      wake: mark,                                              // counts as input: holds the idle melt off
      toWorld: function (px, py, z) {
        var h = Math.tan(o.fov * Math.PI / 360) * -z;
        return [(px / W * 2 - 1) * h * W / H, (1 - py / H * 2) * h, z];
      },
      toScreen: function (p) {
        var h = Math.tan(o.fov * Math.PI / 360) * -p[2];
        return [(p[0] / (h * W / H) + 1) / 2 * W, (1 - p[1] / h) / 2 * H];
      },
      state: function () {
        return {
          W: W, H: H, cols: cols, rows: rows, sceneW: sceneW, sceneH: sceneH,
          heroScale: zoom.scale, heroOpacity: hero.opacity, heroShown: hero.shown,
          romoZ: romo.z, romoShown: romo.shown, spin: romo.spin,
          light: [light.x, light.y, light.z, light.i], pointerAmount: pointerAmount,
          melt: melt.v, ripples: ripples.length, trail: trail.length, scrollVel: scrollVel,
          triggers: { heroEnd: heroTriggerEnd, romoStart: romoStart, romoEnd: romoEnd }
        };
      },
      // glyph histogram straight from the scene texture (same maths as the vertex shader)
      cells: function () {
        render(now());
        var px = new Uint8Array(sceneW * sceneH * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.readPixels(0, 0, sceneW, sceneH, gl.RGBA, gl.UNSIGNED_BYTE, px);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        var hist = new Array(ramp.length).fill(0), grid = [];
        for (var r = 0; r < rows; r++) {
          var y = sceneH - 1 - r * 2, line = "";
          for (var c = 0; c < cols; c++) {
            var i = (y * sceneW + c) * 4;
            var l = (o.scene ? px[i] : px[i] * 0.2126 + px[i + 1] * 0.7152 + px[i + 2] * 0.0722) / 255;
            var idx = Math.floor((1 - l) * maxIdx);
            hist[idx]++; line += ramp[idx];
          }
          grid.push(line);
        }
        return { hist: hist, grid: grid };
      }
    };
  }

  // ---------------------------------------------------------------------------
  // DOM text helpers: lines rise (yPercent 100 -> 0, .4 s power2.out, stagger .08 at "top 80%"),
  // hovered letters fall off the page and come back, award labels scramble in.
  function createText(root, motion, tween, kill, E, rand) {
    var fallers = [], listeners = [], groups = [], scrambles = [];
    var SCR = ".,:;i1tL0@▒▓▓▓██";
    var lastWidth = -1;

    function on(t, ev, fn, opt) { t.addEventListener(ev, fn, opt); listeners.push([t, ev, fn, opt]); }

    function splitChars(el) {
      // wrap every non-space char in .af-ch (inline-block); keeps words together
      var src = el.getAttribute("data-af-src");
      if (src == null) { src = el.textContent; el.setAttribute("data-af-src", src); }
      el.textContent = "";
      src.split(/(\s+)/).forEach(function (w) {
        if (!w) return;
        if (/^\s+$/.test(w)) { el.appendChild(document.createTextNode(" ")); return; }
        var word = document.createElement("span"); word.className = "af-word";
        Array.from(w).forEach(function (c) { var s = document.createElement("span"); s.className = "af-ch"; s.textContent = c; word.appendChild(s); });
        el.appendChild(word);
      });
    }

    // group words into lines by offsetTop, then wrap each line in a mask
    function splitLines(p) {
      splitChars(p);
      var words = Array.prototype.slice.call(p.querySelectorAll(".af-word"));
      var lines = [], cur = null, top = null;
      words.forEach(function (w) {
        if (w.offsetTop !== top) { top = w.offsetTop; cur = []; lines.push(cur); }
        cur.push(w);
      });
      p.textContent = "";
      return lines.map(function (ws) {
        var mask = document.createElement("div"); mask.className = "af-mask";
        var line = document.createElement("div"); line.className = "af-line";
        ws.forEach(function (w, i) { if (i) line.appendChild(document.createTextNode(" ")); line.appendChild(w); });
        mask.appendChild(line); p.appendChild(mask);
        return line;
      });
    }

    function measure() {
      var w = global.innerWidth;
      if (w === lastWidth) { groups.forEach(function (g) { g.top = g.el.getBoundingClientRect().top + global.scrollY; }); scrambles.forEach(function (s) { s.top = s.el.getBoundingClientRect().top + global.scrollY; }); return; }
      lastWidth = w;
      groups = [];
      Array.prototype.slice.call(root.querySelectorAll("[data-af-lines]")).forEach(function (box) {
        var lines = [];
        Array.prototype.slice.call(box.querySelectorAll("p")).forEach(function (p) { lines = lines.concat(splitLines(p)); });
        var g = { el: box, lines: lines, top: box.getBoundingClientRect().top + global.scrollY, done: box.hasAttribute("data-af-shown") || !motion };
        lines.forEach(function (l) { if (g.done) l.classList.add("is-in"); });
        if (g.done) box.classList.add("is-open");
        groups.push(g);
      });
      if (!scrambles.length) {
        scrambles = Array.prototype.slice.call(root.querySelectorAll("[data-af-scramble]")).map(function (el) {
          var s = el.getAttribute("data-af-src") || el.textContent; el.setAttribute("data-af-src", s);
          if (motion) el.textContent = "";
          return { el: el, text: s, top: 0, state: motion ? 0 : 2, p: { v: 0 } };
        });
        if (!motion) scrambles.forEach(function (s) { splitChars(s.el); });
      }
      scrambles.forEach(function (s) { s.top = s.el.getBoundingClientRect().top + global.scrollY; });
      Array.prototype.slice.call(root.querySelectorAll("[data-af-fall]")).forEach(function (el) { if (!el.querySelector(".af-ch")) splitChars(el); });
    }

    function step(t) {
      var trigger = global.scrollY + global.innerHeight * 0.8;   // "top 80%"
      groups.forEach(function (g) {
        if (g.done || g.top > trigger) return;
        g.done = true; g.el.setAttribute("data-af-shown", "");
        g.lines.forEach(function (l, i) { l.style.transitionDelay = (i * 0.08).toFixed(2) + "s"; l.classList.add("is-in"); });
        setTimeout(function () { g.el.classList.add("is-open"); }, (g.lines.length * 0.08 + 0.4) * 1000);
      });
      scrambles.forEach(function (s) {
        if (s.state !== 0 || s.top > trigger) return;
        s.state = 1;
        tween(s.p, { v: 1 }, 1, E.power2In, {
          onUpdate: function () {
            var n = s.text.length, rev = Math.floor(s.p.v * n);
            var tail = Math.min(n - rev, Math.ceil(n * (1 - s.p.v) * 0.6)), out = s.text.slice(0, rev);
            for (var i = 0; i < tail; i++) out += s.text[rev + i] === " " ? " " : SCR[Math.floor(Math.random() * SCR.length)];
            s.el.textContent = out;
          },
          onComplete: function () { s.state = 2; s.el.textContent = s.text; splitChars(s.el); }
        });
      });
    }

    // a hovered letter drops to the bottom of the screen (power2.in, spin +-260deg),
    // waits 1.2-2.2 s hidden, then pops back in from 24 px above (back.out 2.5)
    function fall(ch) {
      if (ch.getAttribute("data-falling")) return;
      ch.setAttribute("data-falling", "1");
      var top = ch.getBoundingClientRect().top, n = global.innerHeight - top + 80;
      var st = { x: 0, y: 0, r: 0, o: 1 };
      var write = function () { ch.style.transform = "translate(" + st.x.toFixed(1) + "px," + st.y.toFixed(1) + "px) rotate(" + st.r.toFixed(1) + "deg)"; ch.style.opacity = st.o; };
      fallers.push(st);
      tween(st, { y: n, x: rand(-80, 80), r: rand(-260, 260) }, 0.7 + n / 1600, E.power2In, {
        onUpdate: write,
        onComplete: function () {
          st.o = 0; write();
          var wait = rand(1.2, 2.2);
          tween(st, {}, 0, E.none, { delay: wait, onComplete: function () { st.x = 0; st.y = -24; st.r = 0; write(); } });
          tween(st, { y: 0, o: 1 }, 0.5, E.backOut(2.5), {
            delay: wait, onUpdate: write,
            onComplete: function () { ch.removeAttribute("data-falling"); ch.style.transform = ""; fallers.splice(fallers.indexOf(st), 1); }
          });
        }
      });
    }
    if (motion) {
      on(root, "pointerover", function (e) {
        var ch = e.target.closest && e.target.closest(".af-ch");
        if (!ch || !root.contains(ch)) return;
        var box = ch.closest("[data-af-lines]");
        if (box && !box.classList.contains("is-open")) return;
        fall(ch);
      });
    }

    return {
      measure: measure,
      step: step,
      destroy: function () {
        listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
        fallers.forEach(kill);
      }
    };
  }

  global.AsciiForm = { mount: mount, pose: pose };
})(window);
