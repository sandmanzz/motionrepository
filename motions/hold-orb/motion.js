/*
 * Hold Orb
 * A single point of light on a dark screen. Press and hold (pointer or space bar) and the point
 * unfolds one dimension at a time: point → line → square → cube → tesseract (4D cube).
 * Each step "latches" (a ratchet with a tick sound); letting go early drains back to the last latch.
 *
 * Ported from the original's numbers (three.js WebGPU + TSL there, WebGL2 here):
 *   hold:    pull += dt / 1.1          (1.1 s per dimension, 4.4 s total)
 *   release: pull -= 0.3 · dt          (never below the last latched dimension)
 *   shown:   settle spring (k 220, c 16) → latched + smoothstep(pull − latched); snaps while holding
 *   render:  65k GPU points on the 32 edges of a tesseract, axis e extends by clamp(level − e, 0, 1),
 *            4D → 3D by w-perspective 1.8 / (1.8 − w), additive sprites exp(−7r²), HDR bloom, AgX tone map.
 *
 * Custom objects (options.shapes): a list of 3D segments, each tagged with the stage 1..4 that pulls it out of the
 * point — so a brand object (a burger, a shirt) can assemble with the same ratchet, glow and sound.
 *
 * HoldOrb.mount(root, options) → { destroy, seek(level), complete(), replay(), setShape(id, copy), setSound(on), level }
 */
(function (global) {
  "use strict";

  var DEFAULTS = {
    secondsPerDimension: 1.1,   // hold time per unfolded dimension
    drain: 0.3,                 // dimensions per second lost after release (down to the last latch)
    pointsPerEdge: 2048,        // particle count = 32 × this (original high tier: 4096 per edge)
    shape: "tesseract",         // tesseract (hypercube) · simplex (5-cell) · orthoplex (16-cell)
    bloom: 0.55,                // bloom strength during the hold (original lens value)
    exposure: 0.7,              // tone-map exposure; tuned so the glow profile matches the original at 1440×820
    grain: 0.018,
    labels: ["line", "square", "cube", "tesseract"],  // cursor label after release: the next shape
    cursorHint: "hold",
    stanza: [],                 // one line per latched dimension (shown while holding)
    finale: "",                 // appended when the last dimension latches
    sound: false,               // WebAudio starts muted
    onLatch: null,              // fn(dimension 1..4)
    onComplete: null,
    // ---- theming / custom objects (defaults = the original look) ----
    shapes: null,               // extra shapes { id: { segments: [[ax,ay,az, bx,by,bz, stage 1..4, [r,g,b]?], …], pose, spin3d, scale } }
                                // each 3D segment is pulled out of the point when its stage unfolds (max 64 segments)
    tint: [0.905, 0.905, 0.905],              // particle colour for the polytopes (and custom segments without a colour)
    room: [[0.052, 0.052, 0.052], [0.008, 0.008, 0.008]],   // the dark 'room' gradient, centre → edges (display space)
    chord: [50, 57, 62, 64],    // MIDI notes, one voice per dimension
    bloomChord: [55, 59, 66, 69],
    drone: 38,
    wave: "triangle"            // oscillator type of the chord voices
  };
  var MAX_SEGMENTS = 64;

  /* ---------- small math ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(e0, e1, x) { var t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }

  // damped spring with sub-stepping (original: hF)
  function Spring(v, k, c) { this.value = v; this.target = v; this.velocity = 0; this.k = k; this.c = c; }
  Spring.prototype.step = function (dt) {
    var n = Math.max(1, Math.ceil(dt / (1 / 240))), h = dt / n;
    for (var i = 0; i < n; i++) {
      var a = -this.k * (this.value - this.target) - this.c * this.velocity;
      this.velocity += a * h; this.value += this.velocity * h;
    }
    return this.value;
  };
  Spring.prototype.snap = function (v) { this.value = this.target = v; this.velocity = 0; };

  // critically damped follower (original: mF)
  function Follow(v, omega) { this.value = v; this.target = v; this.velocity = 0; this.omega = omega; }
  Follow.prototype.step = function (dt) {
    var x = this.value - this.target, e = Math.exp(-this.omega * dt), t = (this.velocity + this.omega * x) * dt;
    this.velocity = (this.velocity - this.omega * t) * e;
    this.value = this.target + (x + t) * e;
    return this.value;
  };
  Follow.prototype.snap = function (v) { this.value = this.target = v; this.velocity = 0; };

  /* ---------- the unfolding ratchet (original: bF) ---------- */
  function Unfolding(o) {
    this.spd = o.secondsPerDimension; this.drain = o.drain;
    this.reset();
  }
  Unfolding.prototype.reset = function () {
    this.holding = false; this.done = false; this.latched = 0; this.pull = 0; this.peak = 0;
    this.settle = new Spring(0, 220, 16);
  };
  Object.defineProperty(Unfolding.prototype, "level", { get: function () { return this.settle.value; } });
  Object.defineProperty(Unfolding.prototype, "tension", { get: function () { return this.done ? 0 : this.pull - this.latched; } });
  Unfolding.prototype.update = function (dt, emit) {
    if (this.holding && !this.done) {
      this.pull = Math.min(4, this.pull + dt / this.spd);
      this.peak = Math.max(this.peak, this.pull);
      while (this.pull >= this.latched + 1) {
        this.latched++; this.peak = this.latched;
        emit("latch", this.latched);
        if (this.latched === 4) { this.done = true; this.holding = false; emit("unfolded"); break; }
      }
    } else if (!this.done) {
      this.pull = Math.max(this.latched, this.pull - this.drain * dt);
      if (this.pull === this.latched && this.peak > this.latched + 0.1) { emit("slip", this.peak); this.peak = this.latched; }
    }
    var r = this.done ? 0 : this.pull - this.latched;
    this.settle.target = this.latched + r * r * (3 - 2 * r);
    if (this.holding) this.settle.snap(this.settle.target); else this.settle.step(dt);
    if (this.settle.value < this.latched) { this.settle.value = this.latched; this.settle.velocity = Math.abs(this.settle.velocity) * 0.25; }
  };
  Unfolding.prototype.complete = function () {
    this.latched = 4; this.pull = 4; this.done = true; this.holding = false; this.settle.snap(4);
  };
  Object.defineProperty(Unfolding.prototype, "settled", {
    get: function () { return Math.abs(this.settle.value - this.settle.target) < 0.01 && Math.abs(this.settle.velocity) < 0.05; }
  });

  /* ---------- WebGL2 renderer ---------- */
  var VS_POINTS = [
    "#version 300 es",
    "precision highp float; precision highp int;",
    "uniform float uLevel, uBreath, uScale, uBright, uQ, uZe, uCount, uEdges, uSize, uPx, uShift;",
    "uniform int uShape;",                                  // 0 tesseract · 1 simplex · 2 orthoplex · 3 custom segments
    "uniform vec3 uTint;",
    "uniform vec4 uSegA[64], uSegB[64], uSegC[64];",        // custom: start xyz + (stage−1), end xyz, colour
    "uniform mat4 uRot, uView, uProj;",
    "out vec3 vColor;",
    "uint pcg(uint v){ uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }",
    "float h(uint i){ return float(pcg(i)) / 4294967295.0; }",
    "float N(float e){ return clamp(uLevel - e, 0.0, 1.0); }",   // how far axis e has unfolded
    "vec4 axis(int k){ vec4 v = vec4(0.0); v[k] = 1.0; return v; }",
    // the 6 axis pairs (i<j), shared by the simplex and orthoplex edge tables
    "ivec2 pairOf(int k){ return k == 0 ? ivec2(0,1) : k == 1 ? ivec2(0,2) : k == 2 ? ivec2(1,2) : k == 3 ? ivec2(0,3) : k == 4 ? ivec2(1,3) : ivec2(2,3); }",
    "void main(){",
    "  uint i = uint(gl_VertexID);",
    "  float ef = float(i) * uEdges / uCount;",
    "  uint s = uint(floor(ef));",                          // edge index
    "  float per = uCount / uEdges;",
    "  float c = clamp(fract(ef) + (h(i + 4099u) - 0.5) / per, 0.0, 1.0);",  // position along the edge
    "  float l = c * 2.0 - 1.0;",
    "  vec4 m; float d; float d0 = -1.0;",   // d0: the edge's other unfolding axis (−1 = none)
    "  vec3 tint = uTint;",
    "  if (uShape == 3) {",
    // custom object: segment k belongs to a stage; as that stage unfolds the segment moves out of the point
    // to its place (first half) while it draws itself from A towards B
    "    int k = int(s); vec4 A = uSegA[k], B = uSegB[k];",
    "    d = A.w; float ga = N(d);",
    "    m = vec4(mix(A.xyz, B.xyz, c * ga) * smoothstep(0.0, 0.5, ga), 0.0);",
    "    tint = uSegC[k].rgb;",
    "  } else if (uShape == 1) {",
    // simplex: vertex j grows out of the centroid of vertices 0..j-1 along axis j-1 (regular, edge 1.5)
    "    vec4 V[5]; V[0] = vec4(0.0); vec4 sum = vec4(0.0);",
    "    for (int j = 1; j < 5; j++) {",
    "      sum += V[j - 1];",
    "      float fj = float(j);",
    "      V[j] = sum / fj + axis(j - 1) * sqrt((fj + 1.0) / (2.0 * fj)) * 1.5 * N(fj - 1.0);",
    "    }",
    "    vec4 centre = (sum + V[4]) / 5.0;",
    "    int k = int(s); int a = 0, b = 1;",               // edge k → vertex pair (a,b), b ascending
    "    for (int bb = 1, kk = 0; bb < 5; bb++) for (int aa = 0; aa < 4; aa++) { if (aa < bb) { if (kk == k) { a = aa; b = bb; } kk++; } }",
    "    m = mix(V[a], V[b], c) - centre;",
    "    d = float(b - 1); d0 = float(a - 1);",
    "  } else if (uShape == 2) {",
    // orthoplex: vertices ±R·e_k, every pair of non-opposite vertices is an edge (6 pairs × 4 sign combos)
    "    ivec2 p = pairOf(int(s) / 4); uint sg = s % 4u;",
    "    float si = float(sg & 1u) * 2.0 - 1.0, sj = float((sg >> 1) & 1u) * 2.0 - 1.0;",
    "    vec4 A = axis(p.x) * si * N(float(p.x)) * 0.78, B = axis(p.y) * sj * N(float(p.y)) * 0.78;",
    "    m = mix(A, B, c);",
    "    d = float(p.y); d0 = float(p.x);",
    "  } else {",
    // tesseract: 32 edges = 4 axes × 8 corners of the other three axes (original layout)
    "    uint u = s % 32u; d = float(u / 8u); uint f = u % 8u;",
    "    for (int e = 0; e < 4; e++) {",
    "      float fe = float(e);",
    "      uint t = uint(d < fe ? fe - 1.0 : fe);",
    "      float corner = float((f >> t) & 1u) * 2.0 - 1.0;",
    "      m[e] = (d == fe ? l : corner) * N(fe);",
    "    }",
    "    m *= 0.5;",
    "  }",
    "  float hh = 1.0 - clamp(uLevel - d, 0.0, 1.0);",       // the not-yet-unfolded part stays a soft ball
    // simplex/orthoplex: edges of a dimension still to come sit as spokes to the centre; from the 2D stage on
    // they are dimmed to 6 % (they overlap, so they still read as faint construction lines) and brighten as their axis unfolds, so each stage reads as its own shape
    "  float spoke = (uShape == 0 || uShape == 3) ? 1.0 : mix(1.0, mix(0.06, 1.0, smoothstep(0.0, 0.2, N(d))) * (d0 < 0.0 ? 1.0 : smoothstep(0.0, 0.2, N(d0))), smoothstep(1.2, 1.6, uLevel));",
    "  vec4 jr = vec4(h(i + 11u), h(i + 23u), h(i + 37u), h(i + 53u)) - 0.5;",
    "  vec4 g = normalize(jr + 1e-5) * pow(h(i + 71u), 0.34) * hh * (uBreath * 0.4 + 0.9) * 0.042;",
    "  vec4 r = uRot * (m + g);",
    "  vec3 p = r.xyz * (1.8 / max(1.8 - r.w, 0.035)) * uScale;",   // 4D → 3D perspective through w
    "  vec4 clip = uProj * uView * vec4(p, 1.0);",
    "  clip.x += uShift * clip.w;",                         // film offset: subject left of centre
    "  float a = h(i + 104729u), o = h(i + 32452843u);",
    "  float vis = step(h(i + 611953u), uQ);",              // only a fraction is drawn while small
    "  float size = uSize * (o * 0.9 + 0.55);",             // world-space sprite diameter
    "  float px = size * uPx / clip.w;",
    "  float keep = px < 1.5 ? (px * px) / 2.25 : 1.0;",    // sub-pixel points: keep the energy, not the size
    "  float bright = a * 0.5 + 0.5 + pow(a, 26.0) * 5.0;", // a few sparkles
    "  vColor = tint * bright * 0.078 * uZe * uBright / uQ * keep * spoke;",
    "  gl_PointSize = max(px, 1.5);",
    "  gl_Position = vis > 0.5 ? clip : vec4(2.0, 2.0, 2.0, 1.0);",
    "}"
  ].join("\n");

  var FS_POINTS = [
    "#version 300 es",
    "precision highp float;",
    "in vec3 vColor; out vec4 outColor;",
    "void main(){ float e = length(gl_PointCoord - 0.5) * 2.0; if (e > 1.0) discard; outColor = vec4(vColor * exp(-7.0 * e * e), 1.0); }"
  ].join("\n");

  var VS_QUAD = "#version 300 es\nout vec2 vUv; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }";

  // 13-tap downsample (Jimenez 2014)
  var FS_DOWN = [
    "#version 300 es", "precision highp float;",
    "uniform sampler2D uTex; uniform vec2 uTexel; in vec2 vUv; out vec4 o;",
    "vec3 s(vec2 d){ return texture(uTex, vUv + d * uTexel).rgb; }",
    "void main(){",
    "  vec3 a = s(vec2(-2,2)), b = s(vec2(0,2)), c = s(vec2(2,2)), d = s(vec2(-2,0)), e = s(vec2(0)), f = s(vec2(2,0));",
    "  vec3 g = s(vec2(-2,-2)), h = s(vec2(0,-2)), i = s(vec2(2,-2)), j = s(vec2(-1,1)), k = s(vec2(1,1)), l = s(vec2(-1,-1)), m = s(vec2(1,-1));",
    "  o = vec4(e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125, 1.0);",
    "}"
  ].join("\n");

  // 9-tap tent upsample, blended additively onto the next larger level
  var FS_UP = [
    "#version 300 es", "precision highp float;",
    "uniform sampler2D uTex; uniform vec2 uTexel; uniform float uWeight; in vec2 vUv; out vec4 o;",
    "vec3 s(vec2 d){ return texture(uTex, vUv + d * uTexel).rgb; }",
    "void main(){",
    "  vec3 c = s(vec2(0)) * 4.0 + (s(vec2(-1,0)) + s(vec2(1,0)) + s(vec2(0,-1)) + s(vec2(0,1))) * 2.0",
    "         + s(vec2(-1,-1)) + s(vec2(1,-1)) + s(vec2(-1,1)) + s(vec2(1,1));",
    "  o = vec4(c / 16.0 * uWeight, 1.0);",
    "}"
  ].join("\n");

  var FS_COMPOSITE = [
    "#version 300 es", "precision highp float;",
    "uniform sampler2D uScene, uBloom; uniform float uBloomK, uAberr, uVignette, uGrain, uTime, uAspect, uExposure; uniform vec3 uRoomA, uRoomB;",
    "in vec2 vUv; out vec4 o;",
    "vec3 agxC(vec3 x){ vec3 x2 = x * x; vec3 x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232; }",
    "vec3 agx(vec3 v){",
    "  const mat3 m = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104);",
    "  const mat3 mi = mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116);",
    "  v = m * max(v, 1e-10); v = clamp(log2(v), -12.47393, 4.026069); v = (v + 12.47393) / 16.499999;",
    "  return pow(max(mi * agxC(v), 0.0), vec3(2.2));",
    "}",
    "vec3 hdr(vec2 uv){ return texture(uScene, uv).rgb + texture(uBloom, uv).rgb * uBloomK; }",
    "float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }",
    "void main(){",
    "  vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0); float r = length(q);",
    "  vec2 off = (vUv - 0.5) * uAberr * 0.06;",            // radial chromatic aberration
    "  vec3 c = vec3(hdr(vUv + off).r, hdr(vUv).g, hdr(vUv - off).b);",
    "  c = agx(c * uExposure);",
    "  c *= mix(1.0, smoothstep(1.05, 0.2, r), uVignette);",
    "  c = pow(c, vec3(1.0 / 2.2));",                       // display gamma
    "  c += mix(uRoomA, uRoomB, smoothstep(0.05, 0.95, r));",  // the dark 'room' gradient
    "  c += (hash(gl_FragCoord.xy + fract(uTime * 0.6173) * vec2(197.0, 73.0)) - 0.5) * uGrain;",
    "  o = vec4(c, 1.0);",
    "}"
  ].join("\n");

  function makeRenderer(canvas, o) {
    var gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, premultipliedAlpha: false });
    if (!gl) return null;
    var floatOk = !!gl.getExtension("EXT_color_buffer_float");
    gl.getExtension("OES_texture_float_linear");
    var IF = floatOk ? gl.RGBA16F : gl.RGBA8, TY = floatOk ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;

    function shader(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    function program(vs, fs) {
      var p = gl.createProgram();
      gl.attachShader(p, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i++) { var info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
      return { p: p, u: u };
    }
    var P = {
      points: program(VS_POINTS, FS_POINTS),
      down: program(VS_QUAD, FS_DOWN),
      up: program(VS_QUAD, FS_UP),
      comp: program(VS_QUAD, FS_COMPOSITE)
    };
    var vao = gl.createVertexArray();   // no attributes: everything comes from gl_VertexID

    function target(w, h) {
      var t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, IF, w, h, 0, gl.RGBA, TY, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t: t, f: f, w: w, h: h };
    }
    var scene = null, mips = [];
    function free() {
      [scene].concat(mips).forEach(function (r) { if (r) { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); } });
      scene = null; mips = [];
    }
    function resize(w, h) {
      free();
      scene = target(w, h);
      var mw = w, mh = h;
      for (var i = 0; i < 6; i++) { mw = Math.max(1, mw >> 1); mh = Math.max(1, mh >> 1); mips.push(target(mw, mh)); }
    }
    function pass(prog, dst) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null);
      gl.viewport(0, 0, dst ? dst.w : canvas.width, dst ? dst.h : canvas.height);
      gl.useProgram(prog.p);
    }
    function bindTex(prog, name, unit, tex) {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(prog.u[name], unit);
    }

    var count = 32 * o.pointsPerEdge;
    function draw(U) {
      gl.bindVertexArray(vao);
      // 1. particles, additive into the HDR scene
      pass(P.points, scene);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      var u = P.points.u;
      gl.uniform1f(u.uLevel, U.level); gl.uniform1f(u.uBreath, U.breath); gl.uniform1f(u.uScale, U.scale);
      gl.uniform1f(u.uBright, U.bright); gl.uniform1f(u.uQ, U.q); gl.uniform1f(u.uZe, U.ze);
      gl.uniform1f(u.uCount, count); gl.uniform1f(u.uEdges, U.edges); gl.uniform1i(u.uShape, U.shape); gl.uniform1f(u.uSize, U.size); gl.uniform1f(u.uPx, U.px);
      gl.uniform1f(u.uShift, U.shift);
      gl.uniform3fv(u.uTint, U.tint);
      if (U.segs) { gl.uniform4fv(u["uSegA[0]"], U.segs.a); gl.uniform4fv(u["uSegB[0]"], U.segs.b); gl.uniform4fv(u["uSegC[0]"], U.segs.c); }
      gl.uniformMatrix4fv(u.uRot, false, U.rot); gl.uniformMatrix4fv(u.uView, false, U.view); gl.uniformMatrix4fv(u.uProj, false, U.proj);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.disable(gl.BLEND);
      // 2. bloom: downsample chain, then tent upsample back up (additive)
      var src = scene;
      for (var i = 0; i < mips.length; i++) {
        pass(P.down, mips[i]);
        gl.uniform2f(P.down.u.uTexel, 1 / src.w, 1 / src.h);
        bindTex(P.down, "uTex", 0, src.t);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        src = mips[i];
      }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      for (var j = mips.length - 1; j > 0; j--) {
        pass(P.up, mips[j - 1]);
        gl.uniform2f(P.up.u.uTexel, 1 / mips[j].w, 1 / mips[j].h);
        gl.uniform1f(P.up.u.uWeight, 1);
        bindTex(P.up, "uTex", 0, mips[j].t);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.disable(gl.BLEND);
      // 3. composite to screen
      pass(P.comp, null);
      var c = P.comp.u;
      bindTex(P.comp, "uScene", 0, scene.t); bindTex(P.comp, "uBloom", 1, mips[0].t);
      gl.uniform1f(c.uBloomK, U.bloom / mips.length);
      gl.uniform1f(c.uExposure, U.exposure); gl.uniform1f(c.uAberr, U.aberr); gl.uniform1f(c.uVignette, 0.55); gl.uniform1f(c.uGrain, U.grain);
      gl.uniform1f(c.uTime, U.time); gl.uniform1f(c.uAspect, canvas.width / canvas.height);
      gl.uniform3fv(c.uRoomA, U.room[0]); gl.uniform3fv(c.uRoomB, U.room[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function destroy() {
      free();
      Object.keys(P).forEach(function (k) { gl.deleteProgram(P[k].p); });
      gl.deleteVertexArray(vao);
      var lose = gl.getExtension("WEBGL_lose_context"); if (lose) lose.loseContext();
    }
    return { resize: resize, draw: draw, destroy: destroy, hdr: floatOk };
  }

  /* ---------- shapes: the three regular polytope families that exist in every dimension ---------- */
  var SHAPES = {
    // pose = [yz, xz] tilt in radians. Tesseract: the original intro pose. The other two tilt the floor further back
    // so the third axis rises up the screen instead of straight at the camera (otherwise a tetrahedron reads as a triangle).
    // boost = brightness at levels 2 and 3: with the spokes dimmed only a few edges carry the light
    // (simplex 3/10 and 6/10 lit, orthoplex 4/24 and 12/24, tesseract 1/2 and 3/4), so the lit ones are raised to match.
    tesseract: { id: 0, edges: 32, gain: 1, boost: [1, 1], pose: [0.46, -0.62] },        // point → line → square → cube → tesseract
    simplex: { id: 1, edges: 10, gain: 0.5, boost: [1.67, 1.25], pose: [1.12, -0.38] },   // point → line → triangle → tetrahedron → 5-cell
    orthoplex: { id: 2, edges: 24, gain: 0.85, boost: [4, 1.6], pose: [0.72, -0.5] }     // point → line → diamond → octahedron → 16-cell
  };

  /* ---------- 4×4 matrices (column-major) ---------- */
  function ident() { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function mul(a, b) {
    var r = new Array(16);
    for (var c = 0; c < 4; c++) for (var rr = 0; rr < 4; rr++) {
      var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + rr] * b[c * 4 + k];
      r[c * 4 + rr] = s;
    }
    return r;
  }
  // rotation in the plane of axes i, j (0=x 1=y 2=z 3=w)
  function plane(i, j, t) {
    var m = ident(), c = Math.cos(t), s = Math.sin(t);
    m[i * 4 + i] = c; m[j * 4 + j] = c; m[i * 4 + j] = s; m[j * 4 + i] = -s;
    return m;
  }
  function perspective(fovDeg, aspect, near, far) {
    var f = 1 / Math.tan(fovDeg * Math.PI / 360), nf = 1 / (near - far);
    return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
  }
  function lookAt(e, t) {
    var zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2], zl = Math.hypot(zx, zy, zz);
    zx /= zl; zy /= zl; zz /= zl;
    var xx = zz, xy = 0, xz = -zx, xl = Math.hypot(xx, xy, xz) || 1;   // up = (0,1,0)
    xx /= xl; xz /= xl;
    var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return [xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
      -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1];
  }

  /* ---------- sound (WebAudio, no files; original: threshold voice) ---------- */
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function Sound(o) {
    this.o = o;
    this.ctx = null; this.on = false; this.voices = null; this.shown = [-1, -1, -1, -1]; this.done = false;
  }
  Sound.prototype.ensure = function () {
    if (this.ctx) return this.ctx;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    var ctx = this.ctx = new AC();
    this.bus = ctx.createGain(); this.bus.gain.value = 0;
    var comp = ctx.createDynamicsCompressor();
    this.bus.connect(comp); comp.connect(ctx.destination);
    var len = ctx.sampleRate, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    return ctx;
  };
  Sound.prototype.set = function (on) {
    this.on = on;
    var ctx = this.ensure(); if (!ctx) return;
    if (on && ctx.state === "suspended") ctx.resume();
    this.bus.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.08);
  };
  Sound.prototype.build = function () {
    var ctx = this.ctx, v = { gains: [], detunes: [], oscs: [] }, wave = this.o.wave;
    this.chord = this.o.chord.slice(); this.bloomChord = this.o.bloomChord.slice();
    this.chord.forEach(function (n) {
      var g = ctx.createGain(); g.gain.value = 0;
      var tri = ctx.createOscillator(); tri.type = wave; tri.frequency.value = midi(n); tri.detune.value = -300;
      var sin = ctx.createOscillator(); sin.frequency.value = midi(n + 12); sin.detune.value = -300;
      var sg = ctx.createGain(); sg.gain.value = 0.3;
      tri.connect(g); sin.connect(sg); sg.connect(g); g.connect(this.bus);
      tri.start(); sin.start();
      v.gains.push(g); v.detunes.push(tri.detune, sin.detune); v.oscs.push(tri, sin);
    }, this);
    v.drone = ctx.createGain(); v.drone.gain.value = 0;
    var dr = ctx.createOscillator(); dr.frequency.value = midi(this.o.drone); dr.connect(v.drone); v.drone.connect(this.bus); dr.start();
    v.oscs.push(dr);
    return (this.voices = v);
  };
  // level 0..4: each voice fades in as its dimension unfolds; detune slides −300 → 0 cents while held
  Sound.prototype.update = function (level, holding) {
    if (!this.ctx || !this.on || this.done) return;
    var t = this.ctx.currentTime, v = this.voices || this.build();
    for (var e = 0; e < 4; e++) {
      var i = clamp(level - e, 0, 1);
      if (Math.abs(i - this.shown[e]) < 0.001) continue;
      this.shown[e] = i;
      v.gains[e].gain.setTargetAtTime(Math.pow(i, 1.5) * 0.055, t, 0.05);
      if (holding) { v.detunes[2 * e].setTargetAtTime(-300 * (1 - i), t, 0.05); v.detunes[2 * e + 1].setTargetAtTime(-300 * (1 - i), t, 0.05); }
    }
    v.drone.gain.setTargetAtTime(0.03 * Math.min(level, 1), t, 0.05);
  };
  Sound.prototype.blip = function (freq, peak, attack, decay, at) {
    var ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = freq; g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + attack); g.gain.exponentialRampToValueAtTime(1e-4, at + attack + decay * 4);
    o.connect(g); g.connect(this.bus); o.start(at); o.stop(at + attack + decay * 4 + 0.05);
    return o;
  };
  // a click + a high sine at each latch
  Sound.prototype.latch = function (n) {
    if (!this.ctx || !this.on) return;
    var ctx = this.ctx, t = ctx.currentTime, last = n === 4;
    var src = ctx.createBufferSource(); src.buffer = this.noise;
    var hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2000;
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(last ? 0.24 : 0.18, t + 0.0005); g.gain.linearRampToValueAtTime(0, t + (last ? 0.006 : 0.003));
    src.connect(hp); hp.connect(g); g.connect(this.bus); src.start(t); src.stop(t + 0.02);
    this.blip(midi(this.o.chord[n - 1] + 24), last ? 0.08 : 0.05, 0.003, 0.037, t);
  };
  // let go too early: a short falling sine
  Sound.prototype.slip = function (level) {
    if (!this.ctx || !this.on || this.done) return;
    var ctx = this.ctx, t = ctx.currentTime;
    var o = ctx.createOscillator(); o.frequency.value = midi(this.o.chord[Math.min(3, Math.floor(clamp(level, 0, 4)))]);
    o.detune.setValueAtTime(0, t); o.detune.linearRampToValueAtTime(-500, t + 0.4);
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.02); g.gain.linearRampToValueAtTime(0, t + 0.45);
    o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + 0.5);
  };
  // fully unfolded: chord bends up to its new voicing and fades, a sub swell, a rising noise sweep
  Sound.prototype.bloom = function () {
    if (!this.ctx || this.done) return;
    this.done = true;
    var ctx = this.ctx, t = ctx.currentTime, v = this.voices;
    if (v) {
      for (var e = 0; e < 4; e++) {
        var cents = (this.bloomChord[e] - this.chord[e]) * 100;
        v.detunes[2 * e].cancelScheduledValues(t); v.detunes[2 * e].setTargetAtTime(cents, t, 0.4);
        v.detunes[2 * e + 1].cancelScheduledValues(t); v.detunes[2 * e + 1].setTargetAtTime(cents, t, 0.4);
        v.gains[e].gain.setTargetAtTime(0, t, 1);
      }
      v.drone.gain.setTargetAtTime(0, t, 1);
      v.oscs.forEach(function (o) { o.stop(t + 4.1); });
      this.voices = null;
    }
    if (!this.on) return;
    this.blip(midi(this.o.drone), 0.14 * 0.6, 0.01, 1.25, t);
    this.blip(midi(this.o.drone + 12), 0.14 * 0.4, 0.01, 1.25, t);
    var src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    var bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(200, t); bp.frequency.exponentialRampToValueAtTime(3000, t + 2.5);
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2, t + 2.5); g.gain.linearRampToValueAtTime(0, t + 3);
    src.connect(bp); bp.connect(g); g.connect(this.bus); src.start(t); src.stop(t + 3.1);
  };
  Sound.prototype.reset = function () {
    this.done = false; this.shown = [-1, -1, -1, -1];
    if (this.voices && this.ctx) {
      var t = this.ctx.currentTime;
      this.voices.gains.concat([this.voices.drone]).forEach(function (g) { g.gain.setTargetAtTime(0, t, 0.2); });
      this.voices.oscs.forEach(function (o) { o.stop(t + 1.2); });
      this.voices = null;
    }
  };
  Sound.prototype.destroy = function () { if (this.ctx) this.ctx.close(); this.ctx = null; };

  /* ---------- cursor (SVG ring → four arc segments while unfolding) ---------- */
  function arc(i) {
    var R = 20, gap = 14;
    function pt(deg) { var r = deg * Math.PI / 180; return (R * Math.cos(r)).toFixed(3) + " " + (R * Math.sin(r)).toFixed(3); }
    return "M" + pt(-90 + i * 90 + gap / 2) + "A" + R + " " + R + " 0 0 1 " + pt(i * 90 - gap / 2);
  }
  function makeCursor(doc) {
    var el = doc.createElement("div"); el.className = "ho-cursor"; el.setAttribute("aria-hidden", "true"); el.dataset.mode = "begin";
    var segs = [0, 1, 2, 3].map(function (i) {
      return '<path class="ho-c-track" d="' + arc(i) + '"/><path class="ho-c-halo" pathLength="1" d="' + arc(i) + '"/><path class="ho-c-fill" pathLength="1" d="' + arc(i) + '"/>';
    }).join("");
    el.innerHTML =
      '<svg class="ho-cursor-svg" viewBox="-48 -48 96 96" width="96" height="96"><g class="ho-c-body"><g class="ho-c-trail">' +
      '<g class="ho-c-ring"><circle r="13" vector-effect="non-scaling-stroke"/></g>' +
      '<g class="ho-c-ticks"><path d="M0-17.5v-3M17.5 0h3M0 17.5v3M-17.5 0h-3" vector-effect="non-scaling-stroke"/></g>' +
      '<g class="ho-c-segs">' + segs + "</g></g>" +
      '<circle class="ho-c-dot" r="1.5"/></g></svg><span class="ho-cursor-label"></span>';
    var q = function (s) { return el.querySelector(s); };
    return {
      el: el, body: q(".ho-c-body"), trail: q(".ho-c-trail"), ring: q(".ho-c-ring"), ticks: q(".ho-c-ticks"), segs: q(".ho-c-segs"),
      label: q(".ho-cursor-label"),
      fills: Array.prototype.slice.call(el.querySelectorAll(".ho-c-fill")),
      halos: Array.prototype.slice.call(el.querySelectorAll(".ho-c-halo"))
    };
  }

  /* ---------- mount ---------- */
  function mount(root, options) {
    var o = Object.assign({}, DEFAULTS, options);
    var doc = root.ownerDocument, win = doc.defaultView || global;
    var reduced = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var fine = win.matchMedia("(hover: hover) and (pointer: fine)").matches;
    var $ = function (s) { return root.querySelector(s); };

    var canvas = $(".ho-canvas");
    var threshold = $(".ho-threshold");
    var stanzaEl = $(".ho-stanza");
    var skipBtn = $("[data-ho-skip]");
    var soundBtn = $("[data-ho-sound]");
    var replayBtn = $("[data-ho-replay]");

    // shape table: the built-in polytopes plus any custom segment objects from options.shapes
    var TABLE = Object.assign({}, SHAPES);
    Object.keys(o.shapes || {}).forEach(function (key) {
      var def = o.shapes[key], list = (def.segments || []).slice(0, MAX_SEGMENTS), n = list.length;
      var a = new Float32Array(MAX_SEGMENTS * 4), b = new Float32Array(MAX_SEGMENTS * 4), c = new Float32Array(MAX_SEGMENTS * 4);
      list.forEach(function (g, i) {
        var col = g[7] || o.tint, k = def.scale || 1;
        a.set([g[0] * k, g[1] * k, g[2] * k, (g[6] || 1) - 1], i * 4); b.set([g[3] * k, g[4] * k, g[5] * k, 0], i * 4); c.set([col[0], col[1], col[2], 1], i * 4);
      });
      TABLE[key] = { id: 3, edges: Math.max(n, 1), gain: def.gain || 1, boost: def.boost || [1, 1], pose: def.pose || [0.35, -0.5],
        spin3d: def.spin3d !== false, segs: { a: a, b: b, c: c } };
    });

    var U = new Unfolding(o);
    var sound = new Sound(o);
    var R = null;
    try { R = makeRenderer(canvas, o); } catch (err) { if (global.console) console.warn("HoldOrb: WebGL2 unavailable", err); }
    if (!R) root.classList.add("ho--noGL");

    var cursor = fine ? makeCursor(doc) : null;
    if (cursor) { root.appendChild(cursor.el); root.classList.add("ho--cursor"); }

    /* ---- state ---- */
    var S = {
      w: 0, h: 0, dpr: 1, wide: true,
      mx: 0, my: 0, seen: false, over: false, pressed: false,
      hands: {},                    // pointer / key
      clock: 0, idle: 0, intro: 0,  // seconds
      promptVisible: true, stanzaShown: -1, skipShown: false,
      spin: 0, done: false, folding: false, shape: o.shape, pending: null,
      time: 0, visible: true, running: false, last: 0, raf: 0
    };
    var look = { az: new Follow(0, 4), el: new Follow(0, 4) };
    var cur = { x: new Follow(0, 55), y: new Follow(0, 55), r: new Follow(13, 18), press: new Follow(1, 28), fill: [-1, -1, -1, -1], active: -1, mode: "", text: null, out: {} };

    /* ---- measure: only on load / resize ---- */
    function measure() {
      S.w = root.clientWidth; S.h = root.clientHeight;
      S.dpr = Math.min(win.devicePixelRatio || 1, 2);
      S.wide = S.w / S.h >= 1.15;
      root.classList.toggle("ho--wide", S.wide);
      if (R) {
        canvas.width = Math.max(1, Math.round(S.w * S.dpr)); canvas.height = Math.max(1, Math.round(S.h * S.dpr));
        R.resize(canvas.width, canvas.height);
      }
      var r = root.getBoundingClientRect();
      S.left = r.left; S.top = r.top;
      kick();
    }

    /* ---- text: prompt ↔ stanza ---- */
    function setPrompt(on) {
      if (on === S.promptVisible) return;
      S.promptVisible = on;
      threshold.classList.toggle("is-in", on);
      if (on) { S.stanzaShown = -1; stanzaEl.textContent = ""; }
    }
    function showStanza(upTo) {
      if (!o.stanza.length || upTo === S.stanzaShown) return;
      for (var i = S.stanzaShown + 1; i <= upTo && i < o.stanza.length; i++) {
        var p = doc.createElement("p"); p.className = "ho-line"; p.textContent = o.stanza[i];
        stanzaEl.appendChild(p);
        (function (p) { win.requestAnimationFrame(function () { p.classList.add("is-in"); }); })(p);
      }
      Array.prototype.forEach.call(stanzaEl.children, function (c, k, all) { c.classList.toggle("is-past", k < all.length - 1); });
      S.stanzaShown = upTo;
    }
    function showFinale() {
      if (!o.finale) return;
      var p = doc.createElement("p"); p.className = "ho-line ho-line--finale"; p.textContent = o.finale;
      stanzaEl.appendChild(p);
      win.requestAnimationFrame(function () { p.classList.add("is-in"); });
      Array.prototype.forEach.call(stanzaEl.children, function (c, k, all) { c.classList.toggle("is-past", k < all.length - 1); });
    }
    function setSkip(on) {
      if (!skipBtn || on === S.skipShown) return;
      S.skipShown = on; skipBtn.classList.toggle("is-in", on); skipBtn.tabIndex = on ? 0 : -1;
    }

    /* ---- events from the ratchet ---- */
    function emit(kind, v) {
      if (kind === "latch") {
        sound.latch(v);
        showStanza(Math.min(v, 3));
        if (o.onLatch) o.onLatch(v);
        root.dataset.dimension = v;
      } else if (kind === "unfolded") {
        finish();
      } else if (kind === "slip") {
        sound.slip(v);
      }
    }
    function finish() {
      if (S.done) return;
      S.done = true;
      root.classList.add("is-unfolded");
      sound.bloom();
      showFinale();
      setSkip(false);
      if (replayBtn) replayBtn.hidden = false;
      if (o.onComplete) o.onComplete();
    }

    /* ---- input ---- */
    function press(hand) {
      if (S.done || S.folding) return;
      S.hands[hand] = true;
      if (!U.done) U.holding = true;
      S.idle = 0;
      setSkip(false);
      kick();
    }
    function release(hand) {
      if (!S.hands[hand]) return;
      delete S.hands[hand];
      if (!Object.keys(S.hands).length) U.holding = false;
      kick();
    }
    function isUi(t) { return t && t.closest && t.closest("button, a, [data-ho-ui]"); }
    function onDown(e) {
      if (e.button > 0 || isUi(e.target)) return;
      track(e);
      S.pressed = true;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      press("pointer");
      e.preventDefault();
    }
    function onUp(e) { S.pressed = false; release("pointer"); }
    function track(e) {
      S.mx = e.clientX - S.left; S.my = e.clientY - S.top;
      S.seen = true; S.over = e.pointerType === "mouse";
      S.overUi = !!isUi(e.target);
      kick();
    }
    function onLeave() { S.over = false; kick(); }
    function typing(t) { return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); }
    function onKeyDown(e) {
      if (e.code !== "Space" || typing(e.target) || isUi(e.target)) return;
      if (!S.visible) return;
      e.preventDefault();
      if (!e.repeat) press("key");
    }
    function onKeyUp(e) { if (e.code === "Space") release("key"); }
    function onSkip() { api.complete(); }
    function onSound() { api.setSound(!sound.on); }
    function onReplay() { api.replay(); }

    canvas.addEventListener("pointerdown", onDown);
    win.addEventListener("pointerup", onUp);
    win.addEventListener("pointercancel", onUp);
    win.addEventListener("pointermove", track, { passive: true });
    doc.documentElement.addEventListener("pointerleave", onLeave);
    win.addEventListener("keydown", onKeyDown);
    win.addEventListener("keyup", onKeyUp);
    function onBlur() { S.hands = {}; S.pressed = false; U.holding = false; }
    win.addEventListener("blur", onBlur);
    if (skipBtn) skipBtn.addEventListener("click", onSkip);
    if (soundBtn) soundBtn.addEventListener("click", onSound);
    if (replayBtn) replayBtn.addEventListener("click", onReplay);
    var ro = new ResizeObserver(measure); ro.observe(root);
    var io = new IntersectionObserver(function (en) { S.visible = en[0].isIntersecting; kick(); });
    io.observe(root);
    function onVis() { kick(); }
    doc.addEventListener("visibilitychange", onVis);

    /* ---- frame ---- */
    var FOV = 38;
    function uniforms(dt) {
      var level = U.level;
      var SH = TABLE[S.shape] || SHAPES.tesseract;
      // camera: tiny parallax from the cursor (±0.09 rad azimuth, ±0.06 rad elevation)
      var nx = S.seen && fine ? (S.mx / S.w - 0.5) * 2 : 0, ny = S.seen && fine ? (S.my / S.h - 0.5) * 2 : 0;
      look.az.target = reduced ? 0 : nx * 0.09; look.el.target = reduced ? 0 : -ny * 0.06;
      look.az.step(dt); look.el.step(dt);
      var aspect = S.w / S.h, tanH = Math.tan(FOV * Math.PI / 360);
      var dist = Math.max(5.7, 1.35 / (tanH * aspect));
      var a = look.az.value, e = look.el.value;
      var eye = [Math.sin(a) * Math.cos(e) * dist, Math.sin(e) * dist, Math.cos(a) * Math.cos(e) * dist];
      var g = smooth(0.4, 2.4, level);
      var ty = S.wide ? 0 : -0.36 * g;         // narrow screens: the shape rises to make room for the text
      // 4D orientation: the original's intro pose (xz −0.62, yz +0.46), then a slow spin through w once unfolded
      var rot = mul(plane(1, 2, SH.pose[0]), plane(0, 2, SH.pose[1]));
      if (S.spin) rot = SH.spin3d ? mul(rot, plane(0, 2, S.spin)) : mul(rot, mul(plane(0, 3, S.spin), plane(2, 3, S.spin * 0.62)));   // objects turn in 3D
      var q = 0.08 + (1 - 0.08) * smooth(0.35, 2, level);
      // fewer, longer edges pack more points per unit length: dim the lines (not the dot) to match the tesseract
      var ze = (0.3 + (1.9 - 0.3) * smooth(0, 1.4, level)) * (1 + (SH.gain - 1) * smooth(2.5, 4, level));
      var B = level < 2 ? 1 + (SH.boost[0] - 1) * clamp(level - 1, 0, 1) : level < 3 ? SH.boost[0] + (SH.boost[1] - SH.boost[0]) * (level - 2) : SH.boost[1] + (1 - SH.boost[1]) * clamp(level - 3, 0, 1);
      ze *= 1 + (B - 1) * smooth(1.2, 1.6, level);
      var ppeScale = Math.min(Math.sqrt(4096 / o.pointsPerEdge), 1.6);
      return {
        level: level,
        breath: level < 1 && !reduced ? 0.5 + 0.5 * Math.sin(S.time * 1.35) : 0,
        scale: 0.95,
        bright: Math.pow(ppeScale, 0.7) * S.intro,
        q: q, ze: ze, shape: SH.id, edges: SH.edges, segs: SH.segs || null, tint: o.tint,
        size: 0.0105 * ppeScale,
        px: (1 / tanH) * canvas.height / 2,
        shift: S.wide ? -0.26 : 0,
        rot: rot,
        view: lookAt(eye, [0, ty, 0]),
        proj: perspective(FOV, aspect, 0.05, 100),
        bloom: o.bloom * (S.done ? 1 + 0.4 * smooth(0, 1, S.spinTime || 0) : 1),
        aberr: 0.03, grain: o.grain, time: S.time, exposure: o.exposure,
        room: o.room
      };
    }

    function updateCursor(dt) {
      if (!cursor) return;
      var vis = S.seen && S.over && !S.overUi;
      cursor.el.classList.toggle("is-visible", vis);
      var mode = U.holding || U.level > 0.02 ? "unfolding" : "begin";
      if (S.done) mode = "done";
      if (mode !== cur.mode) { cur.mode = mode; cursor.el.dataset.mode = mode; }
      cursor.el.style.transform = "translate3d(" + S.mx.toFixed(2) + "px," + S.my.toFixed(2) + "px,0)";
      cur.x.target = S.mx; cur.y.target = S.my;
      if (reduced || !vis) { cur.x.snap(S.mx); cur.y.snap(S.my); } else { cur.x.step(dt); cur.y.step(dt); }
      // the ring lags a little behind the dot, clamped to 6 px with tanh
      var dx = cur.x.value - S.mx, dy = cur.y.value - S.my, d = Math.hypot(dx, dy);
      if (d > 0.001) { var k = 6 * Math.tanh(d / 6) / d; dx *= k; dy *= k; }
      cursor.trail.setAttribute("transform", "translate(" + dx.toFixed(2) + " " + dy.toFixed(2) + ")");
      cur.r.target = mode === "unfolding" ? 20 : 15;
      cur.press.target = S.pressed || S.hands.key ? 0.86 : 1;
      var r = cur.r.step(dt), p = cur.press.step(dt);
      cursor.body.setAttribute("transform", "scale(" + p.toFixed(4) + ")");
      cursor.ring.setAttribute("transform", "scale(" + (r / 13).toFixed(4) + ")");
      cursor.ticks.setAttribute("transform", "scale(" + (r / 15).toFixed(4) + ")");
      cursor.segs.setAttribute("transform", "scale(" + (r / 20).toFixed(4) + ")");
      for (var e = 0; e < 4; e++) {
        var n = clamp(U.level - e, 0, 1);
        if (Math.abs(n - cur.fill[e]) < 0.002) continue;
        cur.fill[e] = n;
        cursor.fills[e].style.strokeDashoffset = String(1 - n);
        cursor.halos[e].style.strokeDashoffset = String(1 - n);
      }
      var f = U.level < 4 && U.level % 1 > 0.002 ? Math.floor(U.level) : -1;
      if (f !== cur.active) {
        if (cur.active >= 0) { cursor.fills[cur.active].classList.remove("is-active"); cursor.halos[cur.active].classList.remove("is-active"); }
        if (f >= 0) { cursor.fills[f].classList.add("is-active"); cursor.halos[f].classList.add("is-active"); }
        cur.active = f;
      }
      var text = mode === "begin" ? o.cursorHint : mode === "unfolding" && !U.holding ? o.labels[Math.min(U.latched, 3)] : null;
      if (text !== cur.text) {
        if (text) cursor.label.textContent = text;
        cursor.label.classList.toggle("is-on", !!text);
        cur.text = text;
      }
      var off = r * p + 14, flip = S.mx > S.w - 150;
      cursor.label.style.transform = flip ? "translate(calc(-100% - " + off.toFixed(1) + "px),-50%)" : "translate(" + off.toFixed(1) + "px,-50%)";
    }

    function frame(now) {
      S.raf = 0;
      if (S.dead) return;
      var dt = S.last ? Math.min(0.05, (now - S.last) / 1000) : 1 / 60;
      S.last = now;
      S.time += dt; S.clock += dt;
      S.intro = reduced ? 1 : Math.min(1, S.intro + dt / 0.7);

      if (S.folding) {
        U.settle.step(dt);
        if (Math.abs(U.settle.value) < 0.02 && Math.abs(U.settle.velocity) < 0.05) {
          S.folding = false; U.reset(); S.spin = 0; S.spinTime = 0;
          if (S.pending) { S.shape = S.pending; S.pending = null; root.dataset.shape = S.shape; }
          setPrompt(true);
        }
      } else {
        U.update(dt, emit);
      }
      sound.update(U.level, U.holding);
      if (S.done && !reduced) { S.spinTime = (S.spinTime || 0) + dt; S.spin += dt * 0.35 * smooth(0, 1.5, S.spinTime); }

      // text: hide the prompt once the point starts to move; bring it back after 1.2 s of calm
      if (!S.done && !S.folding) {
        if (U.holding) {
          S.idle = 0;
          if (S.promptVisible && U.level > 0.08) { setPrompt(false); showStanza(Math.min(U.latched, 3)); }
        } else {
          S.idle += dt;
          if (!S.promptVisible && U.tension < 0.01 && S.idle > 1.2 && U.settled && U.latched === 0) setPrompt(true);
        }
        setSkip(!U.holding && S.idle > 0.6 && S.clock > 3.5);
      }

      updateCursor(dt);
      if (o.onFrame) o.onFrame(U.level, S.time, look.az.value, look.el.value);   // page-owned pictures can follow the ratchet
      if (R && S.w && S.h) R.draw(uniforms(dt));
      if (S.visible && !doc.hidden) S.raf = win.requestAnimationFrame(frame);
      else { S.running = false; S.last = 0; }
    }
    function kick() {
      if (S.dead || S.raf || !S.visible || doc.hidden) return;
      S.running = true; S.raf = win.requestAnimationFrame(frame);
    }

    // fold whatever is showing back into a point (original replay spring: k 26, c 9)
    function fold() {
      S.hands = {}; S.pressed = false; U.holding = false;
      S.done = false; S.folding = true; S.clock = 0; S.idle = 0;
      root.classList.remove("is-unfolded"); delete root.dataset.dimension;
      sound.reset();
      U.settle.k = 26; U.settle.c = 9; U.settle.target = 0;
      setPrompt(false); stanzaEl.textContent = ""; S.stanzaShown = -1;
      setSkip(false);
      if (replayBtn) replayBtn.hidden = true;
      kick();
    }

    /* ---- API ---- */
    var api = {
      get level() { return U.level; },
      get dimension() { return U.latched; },
      // jump to a level 0..4 with no smoothing (debugging / external control)
      seek: function (level) {
        level = clamp(level, 0, 4);
        S.folding = false; S.done = false; root.classList.remove("is-unfolded");
        if (S.pending) { S.shape = S.pending; S.pending = null; root.dataset.shape = S.shape; }
        U.reset(); U.latched = Math.floor(level); U.pull = level; U.peak = level; U.settle.snap(level);
        if (level >= 4) { U.done = true; setPrompt(false); showStanza(3); finish(); }
        setPrompt(level === 0);
        if (level > 0 && level < 4) showStanza(Math.min(U.latched, 3));
        if (R && S.w) R.draw(uniforms(0));
        return api;
      },
      complete: function () {
        if (S.done) return api;
        for (var n = U.latched + 1; n <= 4; n++) { root.dataset.dimension = n; if (o.onLatch) o.onLatch(n); }
        U.complete(); setPrompt(false); showStanza(3); finish(); kick();
        return api;
      },
      // fold back into a point (original: spring k 26, c 9), then show the prompt again
      replay: function () {
        if (S.done) fold();
        return api;
      },
      // switch to another polytope family. Copy (stanza, finale, labels, cursorHint) can come along.
      // If something is unfolded it folds back to a point first, then the new shape takes over.
      setShape: function (shape, copy) {
        if (!TABLE[shape]) return api;
        // copy and look can come along: text, particle tint, room colours, sound
        if (copy) ["stanza", "finale", "labels", "cursorHint", "tint", "room", "chord", "bloomChord", "drone", "wave", "bloom", "exposure"].forEach(function (k) { if (copy[k] != null) o[k] = copy[k]; });
        if (shape === S.shape && !S.pending) return api;
        if (U.level < 0.02 && !S.done && !S.folding) {
          S.hands = {}; U.reset(); sound.reset(); S.shape = shape; root.dataset.shape = shape;
          stanzaEl.textContent = ""; S.stanzaShown = -1; setPrompt(true);
        } else {
          S.pending = shape; fold();
        }
        kick();
        return api;
      },
      get shape() { return S.pending || S.shape; },
      setSound: function (on) {
        sound.set(on);
        if (soundBtn) { soundBtn.setAttribute("aria-pressed", String(on)); soundBtn.classList.toggle("is-on", on); }
        return api;
      },
      destroy: function () {
        S.dead = true;
        if (S.raf) win.cancelAnimationFrame(S.raf);
        canvas.removeEventListener("pointerdown", onDown);
        win.removeEventListener("pointerup", onUp);
        win.removeEventListener("pointercancel", onUp);
        win.removeEventListener("pointermove", track);
        doc.documentElement.removeEventListener("pointerleave", onLeave);
        win.removeEventListener("keydown", onKeyDown);
        win.removeEventListener("keyup", onKeyUp);
        win.removeEventListener("blur", onBlur);
        if (skipBtn) skipBtn.removeEventListener("click", onSkip);
        if (soundBtn) soundBtn.removeEventListener("click", onSound);
        if (replayBtn) replayBtn.removeEventListener("click", onReplay);
        doc.removeEventListener("visibilitychange", onVis);
        ro.disconnect(); io.disconnect();
        if (cursor) cursor.el.remove();
        root.classList.remove("ho--cursor", "ho--wide", "is-unfolded");
        sound.destroy();
        if (R) R.destroy();
      }
    };

    if (reduced) root.classList.add("ho--reduced");
    root.dataset.shape = S.shape;
    threshold.classList.add("is-in");
    if (o.sound) api.setSound(true);
    measure();
    return api;
  }

  global.HoldOrb = { mount: mount };
})(window);
