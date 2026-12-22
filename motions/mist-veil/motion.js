/*
 * Mist Veil
 * A dark, grainy veil covers a lit, foggy world. Moving the cursor leaves a smoky trail that eats
 * holes in the veil (and in the thin line logo on top), so the fog behind shows through as drifting
 * wisps of mist. "Enter" dissolves the veil with a noise edge and the world takes over.
 *
 * Rebuilt from overworldaudio.com (three.js + Theatre.js). The trail is their "mouse simulation":
 *   - a ping-pong buffer at 1/10 of the screen (dpr capped at 1.5)
 *   - each frame the old buffer is advected along a 3-octave noise field (offset = (noise−.5)·noise·20·
 *     noiseIntensity·0.001), mixed with two directional 5-tap blurs (diffusion, diffusionSize·darkness)
 *     and multiplied by persistance^(dt·10)
 *   - a soft circle (thickness + speed·.3) eroded by the noise is stamped at the previous pointer,
 *     strength 0.05·speedFactor; speedFactor follows |v|/0.3 (fade in 12/s, fade out 3/s)
 *   - the pointer itself is lerped with dt·7.5
 *   Live values (Theatre "PostProcessing.mouseSim"): persistance .92, thickness .0342, diffusion .756,
 *   diffusionSize .354, noiseIntensity 4.
 *   The veil plane and the MSDF logo outline multiply their alpha by 1 − clamp(trail·4).
 * The original world is a 3D terrain in fog; here it is a procedural fog field (domain-warped fbm lit
 * from one side) in the same colours, so the motion needs no assets.
 *
 * MistVeil.mount(root, options) → { destroy, enter(sound?), reset(), splat(x, y), coverage(th, rect), amountAt(x, y), redraw() }
 * Variant options (all off by default): world / veilArt painters replace the fog field / flat veil, logoY, vignette, hold.
 */
(function (global) {
  "use strict";

  var DEFAULTS = {
    veil: "#13151f",              // the intro colour (their PostProcessing.reveal.color)
    fog: "#3d415d",               // fog colour (their Fog.color)
    moss: "#38556d",              // second fog tone (their Terrain.moss.color)
    light: "#d7d9ff",             // key light (their point light)
    ink: "#8e9bab",               // logo line colour (faint, grainy like the original)
    grain: 0.079,                 // grain intensity
    persistance: 0.92,
    thickness: 0.0342,
    diffusion: 0.756,
    diffusionSize: 0.354,
    noiseIntensity: 4,
    speedScale: 0.3,
    speedFadeIn: 12,
    speedFadeOut: 3,
    follow: 7.5,                  // pointer lerp, per second
    strength: 4,                  // how strongly the trail eats the veil and the logo
    simScale: 0.1,                // sim buffer = screen × min(dpr, 1.5) × simScale
    logo: null,                   // { paths: [svg path strings], viewBox: [x, y, w, h] } — line art drawn as outlines
    logoSize: 0.42,               // logo height as a fraction of the screen height
    logoWidth: 1.2,               // line width in css px
    enterDuration: 2.5,           // s for the veil to dissolve after enter
    softness: 0.15,               // dissolve edge softness (their revealSoftness)
    idleSwirl: true,              // extra: a slow ghost cursor stirs the veil until the first real move
    sound: true,                  // enter(true) plays a soft WebAudio pad (never before a click)
    // additive options (concept variants); the defaults keep the original exactly
    world: null,                  // painter (ctx, w, h) → draws what is behind the veil, instead of the fog field
    veilArt: null,                // painter (ctx, w, h) → draws the veil itself, instead of the flat veil colour
    logoY: 0.47,                  // logo centre, as a fraction of the height from the top
    vignette: 0.38,               // how much the vignette darkens the corners (0 = none)
    hold: 0                       // 0..1: each frame the trail keeps at least hold^(dt·10) of what it had (1 = never fades)
  };

  var DEFAULT_LOGO = {
    viewBox: [0, 0, 400, 400],
    paths: [
      "M200 40 A160 160 0 1 1 199.9 40",                     // outer ring, open at the top
      "M200 80 A120 120 0 1 1 199.9 80",
      "M130 290 L200 150 L270 290",                         // peak
      "M160 290 L200 210 L240 290",
      "M60 330 Q130 300 200 330 T340 330",                  // sound wave
      "M90 355 Q145 335 200 355 T310 355"
    ]
  };

  /* ------------------------------------------------------------------ shaders */
  var VERT = "#version 300 es\nin vec2 aPos; out vec2 vUv; void main(){ vUv = aPos*.5+.5; gl_Position = vec4(aPos,0.,1.); }";

  var SIM = [
    "#version 300 es",
    "precision highp float;",
    "uniform sampler2D uTexture, uNoise;",
    "uniform vec2 uPosOld, uCoords;",
    "uniform float uSpeed, uSpeedFactor, uPersistance, uThickness, uTime, uDiffusionSize, uDiffusion, uNoiseIntensity, uHold;",
    "in vec2 vUv; out vec4 o;",
    "vec4 blur(sampler2D img, vec2 uv, vec2 res, vec2 dir){",
    "  vec4 c = vec4(0.); vec2 o1 = vec2(.013846153846)*dir, o2 = vec2(.032307692308)*dir;",
    "  c += texture(img, uv)*.2270270270;",
    "  c += texture(img, uv + o1*res)*.3162162162; c += texture(img, uv - o1*res)*.3162162162;",
    "  c += texture(img, uv + o2*res)*.0702702703; c += texture(img, uv - o2*res)*.0702702703;",
    "  return c; }",
    "void main(){",
    "  vec4 n1 = texture(uNoise, vUv*4. + vec2(uTime*.1, 0.));",
    "  vec4 n2 = texture(uNoise, vUv*8. + vec2(0., uTime*.1) + n1.rg*.5);",
    "  vec4 n3 = texture(uNoise, vUv*16. + vec2(-uTime*.05, 0.) + n2.rg*.5);",
    "  vec4 nz = (n1 + n2*.5 + n3*.25)/1.75;",
    "  float dx = (-.5 + nz.g)*nz.r*20.*uNoiseIntensity, dy = (-.5 + nz.b)*nz.r*20.*uNoiseIntensity;",
    "  vec4 old = texture(uTexture, vUv + vec2(dx, dy)*.001);",          // advect along the noise
    "  float br = 1. - (old.r + old.g + old.b)/3.;",
    "  vec4 col = old*(1. - uDiffusion); float p2 = uDiffusion/2.;",
    "  col += blur(uTexture, vUv, vec2(uDiffusionSize*br), vec2(dx, dy))*p2;",
    "  col += blur(uTexture, vUv, vec2(uDiffusionSize*br), vec2(dy, dx))*p2;",
    "  col.rgb *= uPersistance;",
    "  col.rgb = max(col.rgb, texture(uTexture, vUv).rgb*uHold);",       // variant option: the trail keeps what it had (0 = off)
    "  if (uSpeed > 0.){",
    "    float th = clamp(uThickness + uSpeed*.3, .0001, 1.);",
    "    float ratio = uCoords.x/uCoords.y; vec2 uv = vUv; uv.y /= ratio; vec2 p = uPosOld; p.y /= ratio;",
    "    float v = 1. - smoothstep(0., th, length(uv - p));",
    "    v *= mix(1., clamp(nz.r*2., 0., 1.), uNoiseIntensity);",          // grungy stamp edge
    "    col.rgb = clamp(mix(col.rgb, vec3(1.), v*.05*uSpeedFactor), 0., 1.);",
    "  }",
    "  o = vec4(col.rgb, 1.);",
    "}"
  ].join("\n");

  var MAIN = [
    "#version 300 es",
    "precision highp float;",
    "uniform sampler2D uTrail, uNoise, uLogo, uWorld, uVeilArt;",
    "uniform vec2 uRes; uniform float uTime, uReveal, uSoft, uStrength, uGrain, uLogoAlpha, uUseWorld, uUseVeil, uVignette;",
    "uniform vec3 uVeil, uFog, uMoss, uLight, uInk;",
    "in vec2 vUv; out vec4 o;",
    "float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }",
    "float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<3;i++){ s += a*(texture(uNoise, p).r); p = p*2.03 + 17.1; a*=.5; } return s/.875; }",
    "vec3 world(vec2 uv){",
    "  vec2 q = vec2(uv.x*uRes.x/uRes.y, uv.y);",
    "  float t = uTime*.0378;",                                        // their fog noiseSpeed
    "  vec2 w = vec2(fbm(q*.07 + vec2(t, 0.)), fbm(q*.07 + vec2(3.1, -t*.7)));",
    "  float f = fbm(q*.09 + w*.55 + vec2(-t*.6, t*.2));",
    "  float bank = smoothstep(.3, .8, f);",
    "  float low = smoothstep(.75, .05, uv.y);",                       // heavier fog low in the frame
    "  vec2 lp = vec2(.72, .78); float lightD = length((uv - lp)*vec2(uRes.x/uRes.y, 1.));",
    "  float glow = exp(-lightD*lightD*2.2);",
    "  vec3 c = mix(uVeil*1.1, uMoss*.8, bank*.55 + low*.2);",
    "  c = mix(c, uFog, bank*low*.8);",
    "  c += uLight*glow*(.06 + .3*bank);",
    "  c = (c - .12)*1.15 + .12;",                                     // a little contrast
    "  return max(c, 0.);",
    "}",
    "void main(){",
    "  vec2 uv = vUv;",
    "  float trail = texture(uTrail, uv).r;",
    "  vec3 col; if (uUseWorld > .5) col = texture(uWorld, uv).rgb; else col = world(uv);",
    // veil: dissolve by noise on enter, eaten by the trail
    "  float n = texture(uNoise, uv*vec2(uRes.x/uRes.y, 1.)*.6 + uTime*.02).r;",
    "  float soft = max(uSoft, 1e-4), prog = uReveal*(1. + 2.*soft) - soft;",
    "  float keep = 1. - smoothstep(prog - soft, prog + soft, n);",   // reveal=1 → veil on
    "  float veilA = keep*(1. - clamp(trail*uStrength, 0., 1.));",
    "  vec3 vc = uVeil; if (uUseVeil > .5) vc = texture(uVeilArt, uv).rgb;",
    "  col = mix(col, vc, veilA);",
    // logo outline, grungy, eaten by the trail
    "  float lg = texture(uLogo, uv).r;",
    "  float gn = texture(uNoise, uv*vec2(uRes.x/uRes.y, 1.)*3. + uTime*.02).r;",
    "  lg *= mix(1., smoothstep(.25, .75, gn), .6);",
    "  lg *= uLogoAlpha*(1. - clamp(trail*uStrength, 0., 1.));",
    "  col = mix(col, uInk*(.75 + .5*hash(uv*uRes)), clamp(lg, 0., 1.));",
    // grain + vignette (their outer .799 / inner .108)
    "  float g = hash(uv*uRes + fract(uTime*7.)*91.);",
    "  col = mix(col*(.6 + .8*g), col, 1. - uGrain*3.);",
    "  float d = distance(uv, vec2(.5));",
    "  col *= mix(1., 1. - uVignette, smoothstep(.108, .799, d));",
    "  o = vec4(col, 1.);",
    "}"
  ].join("\n");

  function hex(c) { c = c.replace("#", ""); if (c.length === 3) c = c.replace(/./g, "$&$&"); var n = parseInt(c, 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

  /* tileable smoothed value noise, different field per channel (stands in for their perlin1 texture) */
  function noiseCanvas(size) {
    var cv = document.createElement("canvas"); cv.width = cv.height = size;
    var g = cv.getContext("2d"), img = g.createImageData(size, size), d = img.data;
    var cells = 8, grids = [];
    for (var ch = 0; ch < 4; ch++) { var a = new Float32Array(cells * cells); for (var i = 0; i < a.length; i++) a[i] = Math.random(); grids.push(a); }
    function at(a, x, y) { return a[(((y % cells) + cells) % cells) * cells + (((x % cells) + cells) % cells)]; }
    function sample(a, u, v, oct) {
      var s = 0, amp = 0.5, tot = 0;
      for (var o = 0; o < oct; o++) {
        var f = Math.pow(2, o), gx = u * f, gy = v * f, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
        var sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);   // every octave wraps on the same 8-cell lattice → tileable
        var v00 = at(a, x0, y0), v10 = at(a, x0 + 1, y0), v01 = at(a, x0, y0 + 1), v11 = at(a, x0 + 1, y0 + 1);
        s += amp * (v00 * (1 - sx) * (1 - sy) + v10 * sx * (1 - sy) + v01 * (1 - sx) * sy + v11 * sx * sy); tot += amp; amp *= 0.5;
      }
      return s / tot;
    }
    for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) {
      var u = x / size * cells, v = y / size * cells, k = (y * size + x) * 4;
      for (ch = 0; ch < 4; ch++) d[k + ch] = Math.round(sample(grids[ch], u, v, 4) * 255);
    }
    g.putImageData(img, 0, 0);
    return cv;
  }

  function mount(root, options) {
    var o = Object.assign({}, DEFAULTS, options);
    var logo = o.logo || DEFAULT_LOGO;
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var win = root.ownerDocument.defaultView || global;

    root.classList.add("mv");
    // always a fresh canvas: a re-mount must not reuse a WebGL context that destroy() released
    var canvas = document.createElement("canvas"); canvas.className = "mv-canvas";
    var prev = root.querySelector(".mv-canvas");
    if (prev) prev.replaceWith(canvas); else root.insertBefore(canvas, root.firstChild);
    canvas.setAttribute("aria-hidden", "true");
    var gl = canvas.getContext("webgl2", { antialias: false, alpha: false, premultipliedAlpha: false });
    if (!gl) { root.classList.add("mv--nogl"); return { destroy: function () { root.classList.remove("mv", "mv--nogl"); }, enter: function () {}, reset: function () {}, splat: function () {}, coverage: function () { return 0; }, amountAt: function () { return 0; }, redraw: function () {} }; }
    var halfFloat = !!gl.getExtension("EXT_color_buffer_float");

    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    function prog(fs) {
      var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(p, 0, "aPos"); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i++) { var name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
      return { p: p, u: u };
    }
    var simP = prog(SIM), mainP = prog(MAIN);

    var vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    function tex(src, repeat) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      var w = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
      if (src) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
      return t;
    }
    var noiseTex = tex(noiseCanvas(256), true);
    var logoCv = document.createElement("canvas"), logoTex = tex(null, false);
    var worldCv = o.world && document.createElement("canvas"), worldTex = o.world ? tex(null, false) : null;
    var veilCv = o.veilArt && document.createElement("canvas"), veilTex = o.veilArt ? tex(null, false) : null;

    /* ping-pong sim buffers */
    var sim = [null, null], cur = 0, SW = 1, SH = 1;
    function makeTarget(w, h) {
      var t = tex(null, false);
      if (halfFloat) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      var fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      return { t: t, fb: fb };
    }
    function freeTargets() { sim.forEach(function (s) { if (s) { gl.deleteTexture(s.t); gl.deleteFramebuffer(s.fb); } }); }

    var W = 1, H = 1, dpr = 1;
    function drawLogo() {
      logoCv.width = Math.round(W * dpr); logoCv.height = Math.round(H * dpr);
      var g = logoCv.getContext("2d"), vb = logo.viewBox, sz = H * o.logoSize * dpr, s = sz / vb[3];
      g.clearRect(0, 0, logoCv.width, logoCv.height);
      g.save();
      g.translate(logoCv.width / 2 - vb[2] * s / 2 - vb[0] * s, logoCv.height * o.logoY - sz / 2 - vb[1] * s);
      g.scale(s, s);
      g.strokeStyle = "#fff"; g.lineWidth = o.logoWidth * dpr / s; g.lineCap = "round"; g.lineJoin = "round";
      logo.paths.forEach(function (d) { g.stroke(new Path2D(d)); });
      g.restore();
      gl.bindTexture(gl.TEXTURE_2D, logoTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, logoCv);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    }
    function paintArt(cv, t, painter) {               // world / veil art: drawn in css px, uploaded like the logo
      if (!cv) return;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      var g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      painter(g, W, H);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    }
    function drawArt() { paintArt(worldCv, worldTex, o.world); paintArt(veilCv, veilTex, o.veilArt); }
    function resize() {
      var r = root.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      dpr = Math.min(win.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      var w = Math.max(8, Math.round(W * dpr * o.simScale)), h = Math.max(8, Math.round(H * dpr * o.simScale));
      if (w !== SW || h !== SH || !sim[0]) { freeTargets(); SW = w; SH = h; sim = [makeTarget(w, h), makeTarget(w, h)]; }
      drawLogo(); drawArt();
    }

    /* ---------- pointer (their YZ class) ---------- */
    var target = [0.5, 0.5], pos = [0.5, 0.5], old = [0.5, 0.5], speedFactor = 0, moved = false, lastPointer = 0;
    function onMove(e) {
      var r = root.getBoundingClientRect();
      target = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
      if (!moved) { pos = target.slice(); old = target.slice(); }
      moved = true; lastPointer = performance.now();
    }

    /* ---------- enter gate ---------- */
    var reveal = 1, revealTo = 1, logoAlpha = 1, entered = false, audio = null;
    function enter(withSound) {
      if (entered) return; entered = true; revealTo = 0;
      root.classList.add("is-entered");
      if (withSound && o.sound) startSound();
    }
    function reset() { entered = false; revealTo = 1; root.classList.remove("is-entered"); stopSound(); }
    function startSound() {
      try {
        var A = global.AudioContext || global.webkitAudioContext; if (!A) return;
        var ctx = new A(), master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
        var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900; lp.connect(master);
        [110, 164.8, 220, 277.2].forEach(function (f, i) {
          var osc = ctx.createOscillator(); osc.type = i % 2 ? "sine" : "triangle"; osc.frequency.value = f; osc.detune.value = (i - 1.5) * 4;
          var g = ctx.createGain(); g.gain.value = 0.12 / (i + 1); osc.connect(g); g.connect(lp); osc.start();
        });
        master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 3);
        audio = { ctx: ctx, master: master };
      } catch (err) { audio = null; }
    }
    function stopSound() { if (!audio) return; var a = audio; audio = null; a.master.gain.linearRampToValueAtTime(0, a.ctx.currentTime + 0.6); setTimeout(function () { a.ctx.close(); }, 800); }

    /* ---------- trail read-back (coverage / amountAt), cached per frame ---------- */
    var readBuf = null, readFrame = -1, frameNo = 0;
    function readTrail() {
      if (readFrame === frameNo && readBuf) return readBuf;
      var n = SW * SH * 4;
      gl.bindFramebuffer(gl.FRAMEBUFFER, sim[cur].fb);
      if (halfFloat) {
        if (!readBuf || readBuf.length !== n || !(readBuf instanceof Float32Array)) readBuf = new Float32Array(n);
        gl.readPixels(0, 0, SW, SH, gl.RGBA, gl.FLOAT, readBuf);
      } else {
        var b = new Uint8Array(n); gl.readPixels(0, 0, SW, SH, gl.RGBA, gl.UNSIGNED_BYTE, b);
        if (!readBuf || readBuf.length !== n) readBuf = new Float32Array(n);
        for (var i = 0; i < n; i++) readBuf[i] = b[i] / 255;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      readFrame = frameNo; return readBuf;
    }

    /* ---------- frame ---------- */
    var raf = 0, last = 0, t0 = performance.now(), visible = true, splats = [];
    function step(now) {
      raf = 0;
      var dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60; last = now;
      var time = (now - t0) / 1000;

      // ghost cursor until the first real move (so the effect reads without hover)
      if (o.idleSwirl && !moved && !reduced) {
        target = [0.5 + Math.sin(time * 0.55) * 0.28, 0.5 + Math.sin(time * 1.1) * 0.2];
      }
      if (splats.length) { var s = splats.shift(); pos = s.slice(); old = [s[0] - 0.02, s[1]]; }

      var k = Math.min(dt * o.follow, 1);
      pos = [pos[0] + (target[0] - pos[0]) * k, pos[1] + (target[1] - pos[1]) * k];
      var sx = pos[0] - old[0], sy = pos[1] - old[1], sl = Math.hypot(sx, sy);
      var sp = Math.min(sl / Math.max(dt, 1e-4) / o.speedScale, 1);
      var rate = sp > speedFactor ? o.speedFadeIn : o.speedFadeOut;
      speedFactor += (sp - speedFactor) * Math.min(rate * dt, 1);

      // sim pass
      var src = sim[cur], dst = sim[1 - cur];
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, SW, SH);
      gl.useProgram(simP.p); var u = simP.u;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform1i(u.uTexture, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, noiseTex); gl.uniform1i(u.uNoise, 1);
      gl.uniform2f(u.uPosOld, old[0], old[1]); gl.uniform2f(u.uCoords, W, H);
      gl.uniform1f(u.uSpeed, reduced ? 0 : Math.max(sl, 1e-4)); gl.uniform1f(u.uSpeedFactor, speedFactor);
      gl.uniform1f(u.uPersistance, Math.pow(o.persistance, dt * 10)); gl.uniform1f(u.uThickness, o.thickness);
      gl.uniform1f(u.uTime, time); gl.uniform1f(u.uDiffusion, o.diffusion); gl.uniform1f(u.uDiffusionSize, o.diffusionSize);
      gl.uniform1f(u.uNoiseIntensity, o.noiseIntensity); gl.uniform1f(u.uHold, o.hold ? Math.pow(o.hold, dt * 10) : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      cur = 1 - cur; old = pos.slice(); frameNo++;

      // reveal (veil dissolve) and logo fade
      var rs = dt / Math.max(o.enterDuration, 0.01);
      reveal += Math.max(-rs, Math.min(rs, revealTo - reveal));
      logoAlpha += ((entered ? 0 : 1) - logoAlpha) * Math.min(dt * 2.5, 1);

      // main pass
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(mainP.p); u = mainP.u;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sim[cur].t); gl.uniform1i(u.uTrail, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, noiseTex); gl.uniform1i(u.uNoise, 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, logoTex); gl.uniform1i(u.uLogo, 2);
      gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uTime, reduced ? 0 : time);
      gl.uniform1f(u.uReveal, reveal); gl.uniform1f(u.uSoft, o.softness); gl.uniform1f(u.uStrength, o.strength);
      gl.uniform1f(u.uGrain, o.grain); gl.uniform1f(u.uLogoAlpha, logoAlpha);
      gl.uniform3fv(u.uVeil, hex(o.veil)); gl.uniform3fv(u.uFog, hex(o.fog)); gl.uniform3fv(u.uMoss, hex(o.moss));
      gl.uniform3fv(u.uLight, hex(o.light)); gl.uniform3fv(u.uInk, hex(o.ink));
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, worldTex || noiseTex); gl.uniform1i(u.uWorld, 3);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, veilTex || noiseTex); gl.uniform1i(u.uVeilArt, 4);
      gl.uniform1f(u.uUseWorld, worldTex ? 1 : 0); gl.uniform1f(u.uUseVeil, veilTex ? 1 : 0); gl.uniform1f(u.uVignette, o.vignette);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (visible) raf = win.requestAnimationFrame(step);
    }
    function start() { if (!raf && visible) { last = 0; raf = win.requestAnimationFrame(step); } }

    var ro = new ResizeObserver(resize), io = new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting; if (visible) start(); else if (raf) { win.cancelAnimationFrame(raf); raf = 0; }
    });
    resize(); ro.observe(root); io.observe(root);
    root.addEventListener("pointermove", onMove);
    if (reduced) { revealTo = reveal = 1; }
    start();

    return {
      enter: enter,
      reset: reset,
      /** stamp the trail at root-relative 0..1 coordinates (scripted demos, tests) */
      splat: function (x, y) { splats.push([x, 1 - y]); speedFactor = 1; moved = true; },
      /** share of sim texels where the veil is eaten by at least `th` (0..1), optionally inside rect [x0, y0, x1, y1] (0..1, y down) */
      coverage: function (th, rect) {
        var px = readTrail(), r = rect || [0, 0, 1, 1], n = 0, c = 0, lim = th == null ? 0.5 : th;
        var x0 = Math.floor(r[0] * SW), x1 = Math.ceil(r[2] * SW), y0 = Math.floor((1 - r[3]) * SH), y1 = Math.ceil((1 - r[1]) * SH);
        for (var y = Math.max(0, y0); y < Math.min(SH, y1); y++) for (var x = Math.max(0, x0); x < Math.min(SW, x1); x++) {
          c++; if (Math.min(px[(y * SW + x) * 4] * o.strength, 1) >= lim) n++;
        }
        return c ? n / c : 0;
      },
      /** how much the veil is eaten at root-relative 0..1 coordinates (0 = intact, 1 = gone) */
      amountAt: function (x, y) {
        var px = readTrail(), sx = Math.min(SW - 1, Math.max(0, Math.floor(x * SW))), sy = Math.min(SH - 1, Math.max(0, Math.floor((1 - y) * SH)));
        return Math.min(px[(sy * SW + sx) * 4] * o.strength, 1);
      },
      /** repaint the world / veil art (e.g. after web fonts load) */
      redraw: function () { drawArt(); },
      get state() { return { reveal: reveal, entered: entered, speedFactor: speedFactor, sim: [SW, SH], halfFloat: halfFloat }; },
      destroy: function () {
        if (raf) win.cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
        root.removeEventListener("pointermove", onMove); stopSound();
        freeTargets(); gl.deleteTexture(noiseTex); gl.deleteTexture(logoTex);
        if (worldTex) gl.deleteTexture(worldTex); if (veilTex) gl.deleteTexture(veilTex);
        var lc = gl.getExtension("WEBGL_lose_context"); if (lc) lc.loseContext();
        root.classList.remove("mv", "is-entered");
      }
    };
  }

  global.MistVeil = { mount: mount };
})(window);
