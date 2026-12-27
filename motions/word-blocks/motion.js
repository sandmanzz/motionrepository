/*
 * WORD BLOCKS
 * A field of see-through wireframe cubes with words lying on their faces.
 * Scroll grows the field around one big word, cycles the cube layers down
 * like a conveyor (each layer takes the next layer's place and shape), then
 * fades the filler layers and flattens the rest into a stepped pyramid while
 * the camera swings over the top. Light comets run along cube edges.
 *
 * WordBlocks.mount(root, options) → { destroy, seek, refresh, progress }   the scroll story above
 * WordBlocks.scene(root, options) → { blocks, look, pick, … }              the same blocks, placed and moved by you
 * Dependency-free WebGL2: one instanced quad draw per frame, sorted back to front.
 */
(function (global) {
  "use strict";

  // ---------------------------------------------------------------- constants
  // All numbers below come from the source bundle (see README).
  var FONT = 0.175;               // word em size in world units (cube = 1)
  var LINE = 0.88;                // line-height ratio used by the intro offsets
  var MIN_LAYER = -4, MAX_LAYER = 6;
  var NEG_ALPHA = [0.2, 0.12, 0.1];   // layer opacity for C = -1, -2, -3 (C = -4 → 0)
  var PLANE_ALPHA = [0.7, 0.4, 0.2, 0.6]; // front, left, right, top face fill
  var LINE_ALPHA = 0.2;
  var GROUP = [0, -2, 0.25];      // pyramid group offset
  var DEPTH = 9;                  // camera end target z = -DEPTH / 2
  var CAM_R = 8, CAM_ELEV = 25;
  var T_REVEAL = 0.75, T_CYCLE = 0.5, CYCLES = 3;
  var T_FIRST = T_REVEAL + CYCLES * T_CYCLE;   // 2.25
  var T_SECOND = 3;
  var T_END = T_FIRST + T_SECOND;              // 5.25 scroll units (1 unit = 100vh)
  var CAM_START = 0.25, CAM_DUR = T_END - CAM_START;
  var TILT_YAW = 6, TILT_PITCH = 3;            // degrees
  var COMET_GAP = [350, 1100], COMET_LIFE = [1400, 2400], COMET_MAX = 4;
  var FLOATS = 18;                // per-instance floats

  // ------------------------------------------------------------------ easings
  function bezier(x1, y1, x2, y2) {
    function a(p1, p2) { return 1 - 3 * p2 + 3 * p1; }
    function b(p1, p2) { return 3 * p2 - 6 * p1; }
    function c(p1) { return 3 * p1; }
    function at(t, p1, p2) { return ((a(p1, p2) * t + b(p1, p2)) * t + c(p1)) * t; }
    function slope(t, p1, p2) { return 3 * a(p1, p2) * t * t + 2 * b(p1, p2) * t + c(p1); }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var t = x;
      for (var i = 0; i < 8; i++) {
        var s = slope(t, x1, x2);
        if (Math.abs(s) < 1e-6) break;
        t -= (at(t, x1, x2) - x) / s;
      }
      if (t < 0 || t > 1 || Math.abs(at(t, x1, x2) - x) > 1e-4) {
        var lo = 0, hi = 1; t = x;
        for (var j = 0; j < 30; j++) { var v = at(t, x1, x2); if (Math.abs(v - x) < 1e-6) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      }
      return at(t, y1, y2);
    };
  }
  var E = {
    none: function (p) { return p; },
    Out: bezier(0.25, 1, 0.5, 1),       // source CustomEase "Out"
    In: bezier(0.5, 0, 0.75, 0),        // source CustomEase "In"
    p2io: function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }, // power2.inOut
    p2o: function (p) { return 1 - (1 - p) * (1 - p) * (1 - p); }                              // power2.out
  };
  function lenisEase(p) { return Math.min(1, 1.001 - Math.pow(2, -10 * p)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(r) { return r[0] + Math.random() * (r[1] - r[0]); }

  // A property track: GSAP-style sequential "to" tweens. Each tween starts
  // from whatever the previous one ended at, so value(t) is a pure function.
  function Track(v0) { this.v0 = v0; this.s = []; }
  Track.prototype.to = function (t0, dur, v, ease) { this.s.push([t0, dur, v, ease || E.none]); return this; };
  Track.prototype.at = function (t) {
    var v = this.v0;
    for (var i = 0; i < this.s.length; i++) {
      var g = this.s[i], t0 = g[0], d = g[1];
      if (t < t0 || (d === 0 && t < t0)) break;
      if (d === 0 || t >= t0 + d) { v = g[2]; continue; }
      return v + (g[2] - v) * g[3]((t - t0) / d);
    }
    return v;
  };

  // Layer shape (source w0): columns × cubes per column, and whether the layer is filler.
  function layerShape(C) {
    var e = MIN_LAYER, t = 3, i = e + t - 1, a = MAX_LAYER - t + 2, h;
    if (C >= e && C <= i) { h = 2 * (t - 1 - (C - e)) + 1; return { min: -(h - 1) / 2, max: (h - 1) / 2, per: h, hide: false }; }
    if (C >= a && C <= MAX_LAYER) { h = 2 * (0 - (e + (C - a))) + 1; return { min: -(h - 1) / 2, max: (h - 1) / 2, per: h, hide: false }; }
    return { min: -MAX_LAYER + 1, max: MAX_LAYER - 1, per: 3, hide: true };
  }
  function layerZ(E_) { // stagger back per |C|
    if (E_ === 0) return 0;
    return -(0.25 * Math.min(E_, 1) + 0.5 * Math.min(Math.max(E_ - 1, 0), 1) + Math.max(E_ - 2, 0));
  }
  function columnZ(w) { // staircase per column
    var r = 0, n = Math.abs(w);
    for (var d = 1; d <= n; d++) r += 0.25 * Math.min(Math.ceil(d / 2), 4);
    return -r;
  }

  // -------------------------------------------------------------------- math
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function scl(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function rot(v, k, ang) { // Rodrigues: rotate v about unit axis k
    var c = Math.cos(ang), s = Math.sin(ang), kv = cross(k, v), kd = dot(k, v) * (1 - c);
    return [v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd];
  }

  // ----------------------------------------------------------------- shaders
  var VS = "#version 300 es\n" +
    "layout(location=0) in vec3 aC; layout(location=1) in vec3 aU; layout(location=2) in vec3 aV;\n" +
    "layout(location=3) in float aMode; layout(location=4) in vec4 aCol; layout(location=5) in vec4 aX;\n" +
    "uniform mat4 uVP;\n" +
    "out vec2 vPos; out vec2 vUv; flat out float vMode; flat out vec4 vCol; flat out vec4 vX;\n" +
    "void main(){\n" +
    "  vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;\n" +
    "  vPos = q * 0.5;\n" +
    "  vUv = mix(aX.xy, aX.zw, q * 0.5 + 0.5);\n" +
    "  vMode = aMode; vCol = aCol; vX = aX;\n" +
    "  gl_Position = uVP * vec4(aC + aU * q.x + aV * q.y, 1.0);\n" +
    "}";
  var FS = "#version 300 es\nprecision highp float;\n" +
    "uniform sampler2D uAtlas; uniform float uLine; uniform vec3 uHot;\n" +
    "in vec2 vPos; in vec2 vUv; flat in float vMode; flat in vec4 vCol; flat in vec4 vX;\n" +
    "out vec4 outColor;\n" +
    "float perimeterPos(vec2 p, vec2 e){\n" +
    "  if (e.y <= e.x) return p.y < 0.0 ? p.x + 0.5 : 2.0 + (0.5 - p.x);\n" +
    "  return p.x > 0.0 ? 1.0 + (p.y + 0.5) : 3.0 + (0.5 - p.y);\n" +
    "}\n" +
    "void main(){\n" +
    "  if (vMode < 0.5) { outColor = vCol; return; }\n" +                       // face fill
    "  if (vMode < 1.5) {\n" +                                                   // cube edges (+ top diagonal)
    "    vec2 d = 0.5 - abs(vPos);\n" +
    "    vec2 px = d / max(fwidth(vPos), vec2(1e-4));\n" +
    "    float edges = 1.0 - step(uLine, min(px.x, px.y));\n" +
    "    float s = vPos.x - vPos.y;\n" +
    "    float diag = (1.0 - step(0.5, abs(s) / max(fwidth(s), 1e-4))) * vX.x;\n" +
    "    float a = max(edges, diag) * vCol.a;\n" +
    "    if (a <= 0.0) discard;\n" +
    "    outColor = vec4(vCol.rgb, a); return;\n" +
    "  }\n" +
    "  if (vMode < 2.5) {\n" +                                                   // word
    "    float a = texture(uAtlas, vUv).a * vCol.a;\n" +
    "    if (a < 0.004) discard;\n" +
    "    outColor = vec4(vCol.rgb, a); return;\n" +
    "  }\n" +
    "  if (vMode > 3.5) {\n" +                                                   // picture from the atlas, tinted
    "    vec4 p = texture(uAtlas, vUv);\n" +
    "    if (p.a * vCol.a < 0.004) discard;\n" +
    "    outColor = vec4(p.rgb * vCol.rgb, p.a * vCol.a); return;\n" +
    "  }\n" +
    // comet running along the face perimeter (vX = time, offset, dir, once)
    "  vec2 e = 0.5 - abs(vPos);\n" +
    "  vec2 dv = max(fwidth(vPos), vec2(1e-4));\n" +
    "  float edgePx = min(e.x / dv.x, e.y / dv.y);\n" +
    "  float t = perimeterPos(vPos, e);\n" +
    "  t = mod((vX.z < 0.0 ? 4.0 - t : t) - vX.y, 4.0);\n" +
    "  float head = vX.x * 2.4;\n" +
    "  float behind = vX.w > 0.5 ? head - t : mod(head - t, 4.0);\n" +
    "  float light = behind < 0.0 ? 0.0 : exp(-behind * 3.2) + (1.0 - smoothstep(0.0, 0.035, behind)) * 0.6;\n" +
    "  float core = 1.0 - smoothstep(0.5, 1.6, edgePx);\n" +
    "  float glow = exp(-edgePx / 3.5);\n" +
    "  float a = (light * (core + glow * 0.55) + core * 0.18) * vCol.a;\n" +
    "  if (a < 0.01) discard;\n" +
    "  outColor = vec4(mix(vCol.rgb, uHot, clamp(light * 1.4, 0.0, 1.0)), clamp(a, 0.0, 1.0));\n" +
    "}";

  // Faces of a unit cube: center offset, u half-axis, v half-axis.
  var BOX = [
    [[0, 0, 0.5], [0.5, 0, 0], [0, 0.5, 0]],
    [[0, 0, -0.5], [0.5, 0, 0], [0, 0.5, 0]],
    [[0.5, 0, 0], [0, 0, 0.5], [0, 0.5, 0]],
    [[-0.5, 0, 0], [0, 0, 0.5], [0, 0.5, 0]],
    [[0, 0.5, 0], [0.5, 0, 0], [0, 0, -0.5]],  // top: vPos = (x, -z) → diagonal x + z = 0
    [[0, -0.5, 0], [0.5, 0, 0], [0, 0, 0.5]]
  ];
  var PLANES = [BOX[0], BOX[3], BOX[2], BOX[4]]; // front, left, right, top
  // Comet faces: +z, +y, -x, +x (source "ri")
  var COMET_FACES = [[0, 0, 1], [0, 1, 0], [-1, 0, 0], [1, 0, 0]];
  function faceAxes(n) {
    if (n[2]) return [[0.5, 0, 0], [0, 0.5, 0]];
    if (n[1]) return [[0.5, 0, 0], [0, 0, -0.5]];
    return [[0, 0, 0.5], [0, 0.5, 0]];
  }

  function hexRGB(s, fb) {
    var m = /#?([0-9a-f]{6})/i.exec(String(s || "").trim());
    if (!m) return fb;
    var n = parseInt(m[1], 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }

  // -------------------------------------------------------------------- core
  // What both mounts share: sorted instanced quads, the atlas, the camera, picking and comets.
  // `cubes` is a live array; the core needs { c, line, show } on each cube. Returns null without WebGL2.
  function Core(canvas, cubes, maxQuads, options) {
    var k = Object.assign({
      size: [1, 1, 1],     // box width, height, depth
      solid: false,        // true = opaque boxes with a depth buffer, false = see-through
      near: 0.1, far: 1000,
      line: 0.5,           // edge width, device px on each side of the edge
      hot: [1, 1, 1]       // head colour of a comet
    }, options);
    var gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) return null;
    var half = k.size.map(function (v) { return v / 2; });
    function fit(v) { return [v[0] * k.size[0], v[1] * k.size[1], v[2] * k.size[2]]; }

    function compile(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    var prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    var uVP = gl.getUniformLocation(prog, "uVP");
    var uAtlas = gl.getUniformLocation(prog, "uAtlas");

    var uLine = gl.getUniformLocation(prog, "uLine"), uHot = gl.getUniformLocation(prog, "uHot");

    var MAXI = maxQuads;
    var stageBuf = new Float32Array(MAXI * FLOATS);
    var outBuf = new Float32Array(MAXI * FLOATS);
    var keys = new Float32Array(MAXI);
    var order = [];
    var vao = gl.createVertexArray();
    var vbo = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, outBuf.byteLength, gl.DYNAMIC_DRAW);
    [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 1, 9], [4, 4, 10], [5, 4, 14]].forEach(function (a) {
      gl.enableVertexAttribArray(a[0]);
      gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, FLOATS * 4, a[2] * 4);
      gl.vertexAttribDivisor(a[0], 1);
    });
    gl.bindVertexArray(null);

    // Atlas: every word or picture is drawn once on a canvas and sampled with mipmaps.
    // item = { text, px, weight, font, tracking, base } or { draw(ctx, w, h), w, h }
    var atlasTex = gl.createTexture();
    function atlas(items, font) {
      var W = 2048, PAD = 24, c = document.createElement("canvas"), x = c.getContext("2d");
      var cx = 0, cy = 0, rowH = 0;
      function setFont(it) {
        var F = it.px || 200;
        x.font = (it.weight || 400) + " " + F + "px " + (it.font || font);
        try { x.letterSpacing = ((it.tracking == null ? -0.05 : it.tracking) * F) + "px"; } catch (e) { /* older engines: no tracking */ }
        return F;
      }
      var cells = items.map(function (it) {
        var w, h, F = 1;
        if (it.draw) { w = it.w + PAD; h = it.h + PAD; }
        else { F = setFont(it); w = Math.ceil(x.measureText(it.text).width) + PAD * 2; h = Math.ceil(F * 1.3); }
        if (cx + w > W) { cx = 0; cy += rowH; rowH = 0; }
        var cell = [cx, cy, w, h, F];
        cx += w; rowH = Math.max(rowH, h);
        return cell;
      });
      var H = cy + rowH;
      c.width = W; c.height = H;
      var infos = items.map(function (it, i) {
        var r = cells[i];
        if (it.draw) {
          var p = PAD / 2;
          x.save(); x.translate(r[0] + p, r[1] + p); it.draw(x, it.w, it.h); x.restore();
          return { picture: true, uv: [(r[0] + p) / W, (r[1] + p + it.h) / H, (r[0] + p + it.w) / W, (r[1] + p) / H] };
        }
        setFont(it);
        x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "alphabetic";
        // anchor "middle" of the source text = baseline + 0.27em (Helvetica ascender .77 / descender .23)
        x.fillText(it.text, r[0] + r[2] / 2, r[1] + r[3] / 2 + (it.base || 0.27) * r[4]);
        // w and h in em, padding included
        return { w: r[2] / r[4], h: r[3] / r[4], uv: [r[0] / W, (r[1] + r[3]) / H, (r[0] + r[2]) / W, r[1] / H] };
      });
      gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var an = gl.getExtension("EXT_texture_filter_anisotropic");
      if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      return infos;
    }

    // ------------------------------------------------------------- camera
    var W = 1, H = 1;
    var cam = { pos: [0, 0, 8], f: [0, 0, -1], up: [0, 1, 0], right: [1, 0, 0], tanH: 0.125, aspect: 1, sx: 0, sy: 0 };
    var vp = new Float32Array(16);
    function resize(w, h) {
      var dpr = Math.min(global.devicePixelRatio || 1, 2);
      W = w; H = h;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    // yaw/pitch (radians) swing the camera around the target; shift moves the picture's centre, in NDC
    function look(pos, tgt, upHint, tanH, yaw, pitch, shift) {
      var f = norm(sub(tgt, pos));
      var right = norm(cross(f, upHint));
      var up = cross(right, f);
      if (Math.abs(yaw) > 1e-6 || Math.abs(pitch) > 1e-6) {
        var Y = [0, 1, 0], rel = sub(pos, tgt);
        rel = rot(rot(rel, right, pitch), Y, yaw);
        f = rot(rot(f, right, pitch), Y, yaw);
        up = rot(rot(up, right, pitch), Y, yaw);
        right = rot(right, Y, yaw);
        pos = add(tgt, rel);
      }
      cam.pos = pos; cam.f = f; cam.up = up; cam.right = right; cam.tanH = tanH; cam.aspect = W / H;
      cam.sx = shift ? shift[0] : 0; cam.sy = shift ? shift[1] : 0;
      // view-projection
      var n = k.near, fa = k.far, ft = 1 / tanH, a = cam.aspect;
      var P = [ft / a, 0, 0, 0, 0, ft, 0, 0, -cam.sx, -cam.sy, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0];
      var z = scl(f, -1);
      var V = [right[0], up[0], z[0], 0, right[1], up[1], z[1], 0, right[2], up[2], z[2], 0,
        -dot(right, pos), -dot(up, pos), -dot(z, pos), 1];
      for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
        var s = 0; for (var m = 0; m < 4; m++) s += P[m * 4 + r] * V[c * 4 + m];
        vp[c * 4 + r] = s;
      }
    }
    function depth(p) { return dot(sub(p, cam.pos), cam.f); }

    var count = 0;
    function push(c, u, v, mode, col, alpha, x0, x1, x2, x3, key) {
      var b = count * FLOATS;
      stageBuf[b] = c[0]; stageBuf[b + 1] = c[1]; stageBuf[b + 2] = c[2];
      stageBuf[b + 3] = u[0]; stageBuf[b + 4] = u[1]; stageBuf[b + 5] = u[2];
      stageBuf[b + 6] = v[0]; stageBuf[b + 7] = v[1]; stageBuf[b + 8] = v[2];
      stageBuf[b + 9] = mode;
      stageBuf[b + 10] = col[0]; stageBuf[b + 11] = col[1]; stageBuf[b + 12] = col[2]; stageBuf[b + 13] = alpha;
      stageBuf[b + 14] = x0; stageBuf[b + 15] = x1; stageBuf[b + 16] = x2; stageBuf[b + 17] = x3;
      keys[count] = key;
      count++;
    }

    // back to front (stable: quads with the same key keep their order), then the comets on top
    function sortQuads() {
      var n = count;
      order.length = n;
      for (var j = 0; j < n; j++) order[j] = j;
      order.sort(function (a, b) { return keys[b] - keys[a]; });
      for (var q = 0; q < n; q++) {
        var src = order[q] * FLOATS, dst = q * FLOATS;
        for (var z = 0; z < FLOATS; z++) outBuf[dst + z] = stageBuf[src + z];
      }
      count = n;
    }
    function pushComets(now, col, lineAlpha) {
      // renderOrder 3 in the source: copied straight to outBuf, after the sorted quads
      var comets = ambient.concat(ghosts, hover ? [hover] : []);
      for (var m = 0; m < comets.length; m++) {
        var cm = comets[m], cube = cubes[cm.cube];
        var amp = cm.amp * clamp(cube.line / lineAlpha, 0, 1);
        if (amp < 0.004) continue;
        var nn = cm.n, ax = faceAxes(nn);
        var ctr = add(cube.c, fit(scl(nn, 0.502)));
        var bIdx = count * FLOATS;
        push(ctr, fit(ax[0]), fit(ax[1]), 3, col, amp, (now - cm.start) / 1000, cm.offset, cm.dir, cm.once, 0);
        outBuf.set(stageBuf.subarray(bIdx, bIdx + FLOATS), bIdx);
      }
    }

    function draw() {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | (k.solid ? gl.DEPTH_BUFFER_BIT : 0));
      if (!count) return;
      gl.useProgram(prog);
      gl.uniformMatrix4fv(uVP, false, vp);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.uniform1i(uAtlas, 0);
      gl.uniform1f(uLine, k.line);
      gl.uniform3fv(uHot, k.hot);
      if (k.solid) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); } else gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, outBuf, 0, count * FLOATS);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      gl.bindVertexArray(null);
    }

    // --------------------------------------------------------------- comets
    var ambient = [], nextAmbient = 0;
    var hover = null, ghosts = [];
    function project(p) {
      var x = vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12];
      var y = vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13];
      var z = vp[2] * p[0] + vp[6] * p[1] + vp[10] * p[2] + vp[14];
      var w = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
      return [x / w, y / w, z / w, w];
    }
    function stepComets(now, on, allow, lineAlpha) {
      var i;
      for (i = ambient.length - 1; i >= 0; i--) {
        var a = ambient[i], q = (now - a.start) / a.life;
        if (q >= 1 || !cubes[a.cube].show) { ambient.splice(i, 1); continue; }
        var s = clamp(q / 0.3, 0, 1), u = Math.min((1 - q) / 0.4, 1);
        a.amp = s * s * (3 - 2 * s) * u * u * (3 - 2 * u);
      }
      if (!on) { ambient = ambient.filter(function (c) { return c.asked; }); }
      else if (!allow) {
        for (i = 0; i < ambient.length; i++) { var g = now - ambient[i].start; if (ambient[i].life - g > 1100) ambient[i].life = g + 1100; }
      } else if (now >= nextAmbient) {
        nextAmbient = now + rand(COMET_GAP);
        if (ambient.length < COMET_MAX) spawnAmbient(now, lineAlpha);
      }
      // hover comet + fading ghosts
      for (i = ghosts.length - 1; i >= 0; i--) { tween(ghosts[i], now); if (ghosts[i].amp < 0.01 && now - ghosts[i].t0 >= ghosts[i].dur) ghosts.splice(i, 1); }
      if (hover) { tween(hover, now); if (hover.goal === 0 && hover.amp < 0.01 && now - hover.t0 >= hover.dur) hover = null; }
    }
    function tween(h, now) {
      h.amp = h.from + (h.goal - h.from) * E.p2io(clamp((now - h.t0) / h.dur, 0, 1));
    }
    function setGoal(h, goal, now) {
      if (h.goal === goal) return;
      h.from = h.amp; h.goal = goal; h.t0 = now; h.dur = goal ? 900 : 1100;
    }
    function spawnAmbient(now, lineAlpha) {
      var cand = [];
      for (var i = 0; i < cubes.length; i++) {
        var cb = cubes[i];
        if (!cb.show || cb.line / lineAlpha < 0.25) continue;
        if (hover && hover.cube === i && hover.goal === 1) continue;
        var busy = false;
        for (var j = 0; j < ambient.length; j++) if (ambient[j].cube === i) { busy = true; break; }
        if (busy) continue;
        var p = project(cb.c);
        if (Math.abs(p[0]) < 0.9 && Math.abs(p[1]) < 0.9 && p[2] < 1 && p[3] > 0) cand.push(i);
      }
      if (!cand.length) return;
      var ci = cand[Math.floor(Math.random() * cand.length)];
      var toCam = norm(sub(cam.pos, cubes[ci].c));
      var faces = COMET_FACES.filter(function (n) { return dot(n, toCam) > 0.15; });
      if (!faces.length) return;
      ambient.push({
        cube: ci, n: faces[Math.floor(Math.random() * faces.length)], start: now, life: rand(COMET_LIFE), amp: 0,
        offset: Math.floor(Math.random() * 4), dir: Math.random() < 0.5 ? -1 : 1, once: 1
      });
    }
    function pick(nx, ny) {
      // ray from the pointer (NDC) through the (tilted) camera, slab test against visible cubes
      var d = norm(add(cam.f, add(scl(cam.right, (nx - cam.sx) * cam.tanH * cam.aspect), scl(cam.up, (ny - cam.sy) * cam.tanH))));
      var best = Infinity, hit = -1, hp = null;
      for (var i = 0; i < cubes.length; i++) {
        var cb = cubes[i];
        if (!cb.show) continue;
        var tmin = -Infinity, tmax = Infinity, ok = true;
        for (var ax = 0; ax < 3; ax++) {
          var lo = cb.c[ax] - half[ax], hi = cb.c[ax] + half[ax];
          if (Math.abs(d[ax]) < 1e-9) { if (cam.pos[ax] < lo || cam.pos[ax] > hi) { ok = false; break; } continue; }
          var t1 = (lo - cam.pos[ax]) / d[ax], t2 = (hi - cam.pos[ax]) / d[ax];
          if (t1 > t2) { var tt = t1; t1 = t2; t2 = tt; }
          if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2;
          if (tmin > tmax) { ok = false; break; }
        }
        if (!ok || tmax < 0) continue;
        var th = tmin > 0 ? tmin : tmax;
        if (th < best) { best = th; hit = i; hp = add(cam.pos, scl(d, th)); }
      }
      if (hit < 0) return null;
      var lp = sub(hp, cubes[hit].c), axi = 0;
      lp = [lp[0] / k.size[0], lp[1] / k.size[1], lp[2] / k.size[2]];
      if (Math.abs(lp[1]) > Math.abs(lp[axi])) axi = 1;
      if (Math.abs(lp[2]) > Math.abs(lp[axi])) axi = 2;
      var n = [0, 0, 0]; n[axi] = lp[axi] < 0 ? -1 : 1;
      return { cube: hit, n: n };
    }
    // f = { cube, n }: the face that should carry the looping comet, or null
    function stepHover(now, f) {
      if (f) {
        var same = hover && hover.cube === f.cube && hover.n.join() === f.n.join();
        if (!same) {
          if (hover && hover.amp > 0.01) { var g = hover; setGoal(g, 0, now); ghosts.push(g); }
          hover = { cube: f.cube, n: f.n, start: now, amp: 0, from: 0, goal: 0, t0: now, dur: 900, offset: 0, dir: 1, once: 0 };
        } else if (hover.amp < 0.01 && hover.goal === 0) hover.start = now;
        setGoal(hover, 1, now);
      } else if (hover) setGoal(hover, 0, now);
    }

    return {
      cam: cam, resize: resize, look: look, depth: depth, project: project, pick: pick, atlas: atlas,
      begin: function () { count = 0; }, push: push, sort: sortQuads, comets: pushComets, draw: draw,
      stepHover: stepHover, stepComets: stepComets,
      hovering: function () { return !!hover; },
      busy: function () { return !!(ambient.length || hover || ghosts.length); },
      // one comet, asked for by the caller: n = face normal
      comet: function (cube, n, start, life) {
        ambient.push({ cube: cube, n: n, start: start, life: life, amp: 0, offset: 0, dir: 1, once: 1, asked: true });
      },
      // drop: also give the context back. Browsers keep only a few alive, but the canvas cannot be mounted again
      free: function (drop) {
        gl.deleteBuffer(vbo); gl.deleteVertexArray(vao); gl.deleteTexture(atlasTex); gl.deleteProgram(prog);
        var lose = drop && gl.getExtension("WEBGL_lose_context");
        if (lose) lose.loseContext();
      }
    };
  }

  // Pointer for tilt and hover, shared by both mounts. `on` registers a removable listener.
  function trackPointer(canvas, on, kick) {
    var ptr = { x: 0, y: 0, sx: 0, sy: 0, inside: false, over: false, nx: 0, ny: 0, moved: false };
    on(global, "pointermove", function (e) {
      if (e.pointerType === "touch") { ptr.inside = false; return; }
      if (global.innerWidth >= 1024) {
        ptr.x = clamp(e.clientX / global.innerWidth * 2 - 1, -1, 1);
        ptr.y = clamp(e.clientY / global.innerHeight * 2 - 1, -1, 1);
      }
      var r = canvas.getBoundingClientRect(); // read in the event, never in the frame
      var u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height;
      ptr.over = e.target === canvas;
      ptr.inside = u >= 0 && u <= 1 && v >= 0 && v <= 1;
      ptr.nx = u * 2 - 1; ptr.ny = -(v * 2 - 1);
      ptr.moved = true;
      kick();
    }, { passive: true });
    function leave() { ptr.x = 0; ptr.y = 0; ptr.inside = false; ptr.moved = true; kick(); }
    on(document.documentElement, "mouseleave", leave);
    on(global, "blur", leave);
    return ptr;
  }

  // ------------------------------------------------------------------- mount
  function mount(root, options) {
    var o = Object.assign({
      words: ["Motion", "Guides", "Attention", "Frames", "Space", "Shapes"], // front faces, read as a loop
      sideWords: ["Look", "Walk", "Pause"],                                   // left faces
      font: '"Helvetica Neue", Helvetica, Arial, sans-serif',
      introSize: null,     // px size of the first word at the start (null = 6.8vw, 10vw under 1024px)
      startOffset: 0.05,   // timeline starts when the section top is at 5% of the viewport
      tail: 0.6,           // extra viewport heights holding the final pyramid
      smooth: 0.1,         // scroll lerp per 16.7ms (Lenis-like); 1 = none
      tilt: true,          // pointer tilt (6° yaw, 3° pitch), desktop only
      comets: true,        // ambient light comets on cube edges
      hover: true,         // comet loop on the face under the pointer, desktop only
      snap: true           // proximity snap to the timeline labels after scrolling stops
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var canvas = root.querySelector(".wb-canvas");
    var stage = root.querySelector(".wb-stage") || canvas.parentNode;
    var layers = [], cubes = [];
    var core = Core(canvas, cubes, 363 * 12 + 16);   // 363 cubes (README)
    if (!core) { root.classList.add("wb--nogl"); return { destroy: function () {}, seek: function () {}, refresh: function () {}, progress: function () { return 0; } }; }

    // ------------------------------------------------------------ scene data
    var nW = o.words.length, nS = o.sideWords.length;
    var slotPos = [], slotA = [];
    var counter = 4;
    for (var C = MIN_LAYER; C <= MAX_LAYER; C++) {
      var shape = layerShape(C), ab = Math.abs(C);
      var A = C < 0 ? (NEG_ALPHA[ab - 1] || 0) : 1;
      slotPos.push([0, C, layerZ(ab)]);
      slotA.push(A);
      var L = { C: C, A: A, hide: shape.hide, cubes: [], tr: null };
      var G = 0;
      for (var w = shape.min; w <= shape.max; w++) {
        var R = counter * 5 + G * 2;
        for (var D = 0; D < shape.per; D++) {
          var O = ((R % nW) + nW) % nW;
          var cube = {
            layer: layers.length, w: w, cz: columnZ(w), D: D, top: C !== 0,
            front: O, side: (((O + w * 2) % nS) + nS) % nS,
            kind: C === 2 && w === 0 ? (D === 0 ? 1 : D < 3 ? 2 : 0) : 0, // 1 first word, 2 intro words
            c: [0, 0, 0], show: false
          };
          L.cubes.push(cube); cubes.push(cube);
          R += 1;
        }
        G += 1;
      }
      layers.push(L);
      counter += 1;
    }
    var NL = layers.length;

    // Timeline tracks per layer (pure functions of t, in scroll units).
    layers.forEach(function (L, a) {
      var tr = {
        x: new Track(slotPos[a][0]), y: new Track(slotPos[a][1]), z: new Track(slotPos[a][2]),
        plane: new Track(0), line: new Track(0), text: new Track(0),
        first: new Track(1), mid: new Track(0), diag: new Track(1), col: new Track(1)
      };
      // 1. reveal (0 → 0.75)
      tr.mid.to(0, 0.25, 1, E.Out);
      tr.text.to(0.25, 0.5, L.A, E.In);
      tr.line.to(0.25, 0.5, L.A, E.Out);
      tr.plane.to(0.25, 0.5, L.A, E.Out);
      // 2. three conveyor cycles: layer a takes slot (a − k) mod 11; the one wrapping to the top jumps
      for (var k = 1; k <= CYCLES; k++) {
        var s = ((a - k) % NL + NL) % NL, t0 = T_REVEAL + (k - 1) * T_CYCLE, d = s === NL - 1 ? 0 : T_CYCLE;
        tr.x.to(t0, d, slotPos[s][0]); tr.y.to(t0, d, slotPos[s][1]); tr.z.to(t0, d, slotPos[s][2]);
        ["plane", "line", "text", "first", "mid"].forEach(function (key) { tr[key].to(t0, d, slotA[s], E.In); });
      }
      // 3. filler layers fade, kept layers lose their top diagonals and their column stagger
      if (L.hide) ["plane", "line", "text", "first", "mid"].forEach(function (key) { tr[key].to(T_FIRST, T_SECOND, 0, E.Out); });
      else { tr.diag.to(T_FIRST, T_SECOND, 0, E.Out); tr.col.to(T_FIRST, T_SECOND, 0, E.In); }
      L.tr = tr;
    });
    var introPos = new Track(0).to(0.2, 0.5, 1);   // intro words slide onto their faces
    var introScl = new Track(0).to(0.25, 0.5, 1);  // …and shrink to face size

    var wordFront = [], wordSide = [];
    function buildAtlas() {
      var info = core.atlas(o.words.concat(o.sideWords).map(function (s) { return { text: s }; }), o.font).map(function (w) {
        return { hw: w.w * FONT / 2, hh: w.h * FONT / 2, uv: w.uv };
      });
      wordFront = info.slice(0, nW); wordSide = info.slice(nW);
      dirty = true;
    }

    // --------------------------------------------------------------- state
    var W = 1, H = 1, vh = 1, top = 0, desktop = true;
    var colText = [0.94, 0.94, 0.94], colLine = [0.95, 0.94, 0.94], colPlane = [0.067, 0.067, 0.067];
    var introS = [1, 1, 1], introOff = [[0, 0], [0, 0], [0, 0]];
    var target = 0, cur = 0, shown = -1, dirty = true;
    var raf = 0, lastNow = 0, visible = true, running = false;
    var tiltW = { v: 1, from: 1, to: 1, t0: 0 };
    var allow = true;   // tilt and new comets, until the pyramid is closed
    var snapAnim = null, snapTimer = 0, snapMuteUntil = 0;
    var listeners = [];

    function on(el, ev, fn, opt) { el.addEventListener(ev, fn, opt); listeners.push([el, ev, fn, opt]); }
    var ptr = trackPointer(canvas, on, kick);

    function measure() {
      W = stage.clientWidth || global.innerWidth;
      H = stage.clientHeight || global.innerHeight;
      vh = H;
      core.resize(W, H);
      desktop = global.innerWidth >= 1024;
      root.style.setProperty("--wb-units", String(T_END + 0.95 + o.tail));
      var r = root.getBoundingClientRect();
      top = r.top + (global.pageYOffset || 0);
      var cs = getComputedStyle(root);
      colText = hexRGB(cs.getPropertyValue("--wb-ink"), colText);
      colLine = hexRGB(cs.getPropertyValue("--wb-line"), colLine);
      colPlane = hexRGB(cs.getPropertyValue("--wb-face"), colPlane);
      // Intro: the three words of layer 2 / column 0 start at "headline" size
      // (same screen px for each, so farther words are scaled more), stacked as three lines.
      var px = o.introSize || (desktop ? 0.068 * global.innerWidth : 0.1 * global.innerWidth);
      var offs = desktop ? [0, 0.29, -0.088] : [-0.107, -0.258, -0.119];
      for (var i = 0; i < 3; i++) {
        var dist = CAM_R - (GROUP[2] + layerZ(2) - i + 0.501);
        var visH = 2 * dist / CAM_R;   // zoom 1: half-height 1 at the camera target
        var S = px * visH / (FONT * H);
        introS[i] = S;
        introOff[i] = [offs[i] * S, (FONT * LINE * (1 - i) + 0.02) * S];
      }
      dirty = true;
    }

    function scrollT() {
      var y = global.pageYOffset || 0;
      return (y - top + o.startOffset * vh) / vh;
    }

    // ------------------------------------------------------------- camera
    function setCamera(t, now) {
      var v = clamp((t - CAM_START) / CAM_DUR, 0, 1);
      var zoom = 1 + (0.6 - 1) * v;
      var ang = Math.PI * v;
      var pos = [6.25 * Math.sin(ang), CAM_ELEV * v, 1.75 + 6.25 * Math.cos(ang)];
      var tgt = [0, 4 * v, -DEPTH / 2 * v];
      var upHint = norm([0, 1 - v, v]);
      var dist = Math.max(Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]), CAM_R * 0.25);
      var tanH = 1 / (zoom * dist);
      // pointer tilt around the target (yaw about world Y, pitch about camera X)
      allow = v < 0.999;
      if ((allow ? 1 : 0) !== tiltW.to) { tiltW.from = tiltW.v; tiltW.to = allow ? 1 : 0; tiltW.t0 = now; }
      tiltW.v = tiltW.from + (tiltW.to - tiltW.from) * E.p2o(clamp((now - tiltW.t0) / 700, 0, 1));
      var yaw = -ptr.sx * tiltW.v * TILT_YAW * Math.PI / 180;
      var pitch = -ptr.sy * tiltW.v * TILT_PITCH * Math.PI / 180;
      core.look(pos, tgt, upHint, tanH, yaw, pitch);
    }

    // -------------------------------------------------------- frame state
    var LS = []; // per-layer evaluated values
    function evalLayers(t) {
      for (var a = 0; a < NL; a++) {
        var tr = layers[a].tr;
        LS[a] = {
          p: [GROUP[0] + tr.x.at(t), GROUP[1] + tr.y.at(t), GROUP[2] + tr.z.at(t)],
          plane: tr.plane.at(t), line: tr.line.at(t), text: tr.text.at(t),
          first: tr.first.at(t), mid: tr.mid.at(t), diag: tr.diag.at(t), col: tr.col.at(t)
        };
      }
      for (var i = 0; i < cubes.length; i++) {
        var cb = cubes[i], s = LS[cb.layer];
        cb.c[0] = s.p[0] + cb.w; cb.c[1] = s.p[1]; cb.c[2] = s.p[2] + cb.cz * s.col - cb.D;
        cb.line = s.line * LINE_ALPHA;
        cb.show = cb.line > 0.001;
      }
    }

    var push = core.push, depth = core.depth;
    function build(t, now) {
      core.begin();
      var ip = introPos.at(t), is = introScl.at(t);
      for (var i = 0; i < cubes.length; i++) {
        var cb = cubes[i], s = LS[cb.layer], cc = cb.c;
        var kc = depth(cc);
        // box edges: 6 faces, one sort key (one mesh in the source)
        if (cb.line > 0.001) {
          for (var f = 0; f < 6; f++) {
            var fc = BOX[f];
            push(add(cc, fc[0]), fc[1], fc[2], 1, colLine, cb.line, f === 4 ? s.diag : 0, 0, 0, 0, kc);
          }
        }
        // face fills
        if (s.plane > 0.001) {
          for (var p = 0; p < 4; p++) {
            if (p === 3 && !cb.top) continue;
            var pl = PLANES[p], pc = add(cc, pl[0]);
            push(pc, pl[1], pl[2], 0, colPlane, PLANE_ALPHA[p] * s.plane, 0, 0, 0, 0, depth(pc));
          }
        }
        // front word
        var ta = cb.kind === 1 ? s.first : cb.kind === 2 ? s.mid : s.text;
        if (ta > 0.001) {
          var wf = wordFront[cb.front], sc = 1, ox = 0, oy = 0;
          if (cb.kind) {
            var k = cb.D, S0 = introS[k];
            sc = S0 + (1 - S0) * is;
            ox = introOff[k][0] * (1 - ip); oy = introOff[k][1] * (1 - ip);
          }
          var tc = [cc[0] + ox, cc[1] + oy, cc[2] + 0.501];
          push(tc, [wf.hw * sc, 0, 0], [0, wf.hh * sc, 0], 2, colText, ta, wf.uv[0], wf.uv[1], wf.uv[2], wf.uv[3], depth(tc));
        }
        // side word, on the left face, rotated +90° about Y (reads from +x)
        if (s.text > 0.001) {
          var ws = wordSide[cb.side], sc2 = [cc[0] - 0.501, cc[1], cc[2]];
          push(sc2, [0, 0, -ws.hw], [0, ws.hh, 0], 2, colText, s.text, ws.uv[0], ws.uv[1], ws.uv[2], ws.uv[3], depth(sc2));
        }
      }
      core.sort();
      core.comets(now, colLine, LINE_ALPHA);
    }

    // ---------------------------------------------------------------- loop
    function frame(now) {
      raf = 0;
      var dt = lastNow ? Math.min(now - lastNow, 50) : 16.7;
      lastNow = now;
      if (snapAnim) {
        var k = clamp((now - snapAnim.t0) / snapAnim.dur, 0, 1);
        global.scrollTo(0, snapAnim.from + (snapAnim.to - snapAnim.from) * lenisEase(k));
        if (k >= 1) snapAnim = null;
      }
      target = scrollT();
      var kk = reduced ? 1 : 1 - Math.pow(1 - o.smooth, dt / 16.7);
      cur += (target - cur) * kk;
      if (Math.abs(target - cur) < 1e-4) cur = target;
      var t = clamp(cur, 0, T_END);
      // pointer tilt: lerp 1 − e^(−4·dt)
      var tiltOn = o.tilt && !reduced && desktop;
      var g = 1 - Math.exp(-4 * Math.min(dt / 1000, 0.05));
      var tx = tiltOn ? ptr.x : 0, ty = tiltOn ? ptr.y : 0;
      ptr.sx += (tx - ptr.sx) * g; ptr.sy += (ty - ptr.sy) * g;
      var tilting = Math.abs(tx - ptr.sx) > 1e-4 || Math.abs(ty - ptr.sy) > 1e-4 || (tiltW.v !== tiltW.to);
      setCamera(t, now);
      evalLayers(t);
      if (ptr.moved || core.hovering()) {
        core.stepHover(now, o.hover && !reduced && desktop && allow && ptr.inside ? core.pick(ptr.nx, ptr.ny) : null);
        ptr.moved = false;
      }
      core.stepComets(now, o.comets && !reduced, allow, LINE_ALPHA);
      var animating = core.busy();
      if (t !== shown || tilting || animating || dirty) {
        build(t, now);
        core.draw();
        shown = t; dirty = false;
      }
      var more = cur !== target || tilting || animating || snapAnim || (o.comets && !reduced && allow);
      if (more && visible) raf = requestAnimationFrame(frame);
      else running = false;
    }
    function kick() {
      if (!running && visible) { running = true; lastNow = 0; raf = requestAnimationFrame(frame); }
      else if (running && !raf && visible) raf = requestAnimationFrame(frame);
    }

    // --------------------------------------------------------------- snap
    var SNAP_POINTS = [0.1, T_END];   // timeline labels "first-part" and "second-part"
    function scheduleSnap() {
      if (!o.snap || reduced || performance.now() < snapMuteUntil) return;
      clearTimeout(snapTimer);
      snapTimer = setTimeout(function () {
        if (snapAnim) return;
        var y = global.pageYOffset || 0, t = scrollT();
        if (t < 0 || t > T_END + o.tail) return;   // only while the section is active
        var best = null;
        SNAP_POINTS.forEach(function (p) {
          var py = top - o.startOffset * vh + p * vh;
          if (Math.abs(py - y) <= vh * 0.5 && (!best || Math.abs(py - y) < Math.abs(best - y))) best = py;
        });
        if (best !== null && Math.abs(best - y) > 1) { snapAnim = { from: y, to: best, t0: performance.now(), dur: 1800 }; kick(); }
      }, 500);
    }
    function cancelSnap() { snapAnim = null; clearTimeout(snapTimer); }

    // -------------------------------------------------------------- events
    on(global, "scroll", function () { if (!snapAnim) scheduleSnap(); kick(); }, { passive: true });
    on(global, "wheel", cancelSnap, { passive: true });
    on(global, "touchstart", cancelSnap, { passive: true });
    on(global, "keydown", cancelSnap);
    var resizeT = 0;
    on(global, "resize", function () { clearTimeout(resizeT); resizeT = setTimeout(function () { measure(); kick(); }, 150); });
    var io = new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      if (visible) kick();
    });
    io.observe(stage);

    measure();
    buildAtlas();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (canvas.isConnected) { buildAtlas(); measure(); kick(); } });
    cur = target = scrollT();
    kick();

    return {
      seek: function (t) {
        // jump to timeline time t (scroll units, 0 … 5.25) without smoothing
        var y = top - o.startOffset * vh + clamp(t, 0, T_END) * vh;
        cancelSnap();
        snapMuteUntil = performance.now() + 1000; // a seek is not a user scroll: don't snap away from it
        global.scrollTo(0, y);
        cur = target = scrollT(); dirty = true; kick();
      },
      progress: function () { return clamp(cur, 0, T_END) / T_END; },
      duration: T_END,
      refresh: function () { measure(); kick(); },
      destroy: function () {
        cancelAnimationFrame(raf); raf = 0; running = false;
        clearTimeout(snapTimer); clearTimeout(resizeT);
        listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
        io.disconnect();
        core.free();
        root.style.removeProperty("--wb-units");
      }
    };
  }

  // ------------------------------------------------------------------- scene
  // The same blocks, faces, comets and camera without the scroll story: the caller owns every position.
  //   block = {
  //     c: [x, y, z], alpha: 1,
  //     fill: [front, left, right, top, back, bottom],   each [r, g, b, a] or null
  //     marks: [{ face: 0-5, id, size + fit | w + h, x, y, lift, color, alpha, door }],
  //     swing: 0                                         front face turned on its left edge, radians
  //     tint: 1                                          brightness of the whole block
  //   }
  // A mark is a word (`size` = em in world units) or a picture (`w`, `h`) from the atlas, lying on a face at
  // `inner` (a colour) also shows it on the inside of its face, for blocks that stand `open`;
  // `outer: false` then hides it from outside (where a neighbour stands against it).
  // x, y from its centre; `fit` shrinks a word that would be wider than that. `lift` moves it off the face (negative = inside the block); `door` marks swing with the front;
  // `flush` ones lie exactly on the face, so walls meet in the corners.
  var FRAMES = [   // normal, right and up of each face, as read from outside
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
    [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]
  ];
  var WHITE = [1, 1, 1];

  function scene(root, options) {
    var o = Object.assign({
      blocks: [], decals: [],  // live arrays; a decal is { c, u, v, id, color, alpha }, drawn under the blocks
      atlas: {},               // id → { text, … } or { draw(ctx, w, h), w, h }
      font: "sans-serif",
      size: [1, 1, 1], solid: false, near: 0.5, far: 200,
      open: false,             // with `solid`: you can look into the blocks; faces turned away show their `inner` marks
      edge: LINE_ALPHA, edgeWidth: 0.5, edgeColor: [0, 0, 0],
      comets: false, cometColor: [1, 1, 1], cometHot: [1, 1, 1],
      hover: true,             // looping comet on the face under the mouse
      step: 0.002,             // how far each mark lies above the one before it, in world units
      tilt: [TILT_YAW, TILT_PITCH],
      onFrame: null,           // (dt s, now) → true while something still moves
      onResize: null,          // (w, h) before the first frame and after every resize
      onHover: null            // (block index or -1)
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var canvas = root.querySelector(".wb-canvas"), blocks = o.blocks, ids = Object.keys(o.atlas);
    var core = Core(canvas, blocks, blocks.length * 26 + o.decals.length + 16, {
      size: o.size, solid: o.solid, near: o.near, far: o.far, line: o.edgeWidth, hot: o.cometHot
    });
    if (!core) { root.classList.add("wb--nogl"); return null; }

    var half = o.size.map(function (v) { return v / 2; }), info = {}, listeners = [];
    var W = 1, H = 1, raf = 0, last = 0, visible = true, dirty = true, alive = true, held = null, over = -1, resizeT = 0;
    var view = { pos: [0, 0, 8], tgt: [0, 0, 0], tanH: 0.25, shift: null, up: [0, 1, 0] };
    function on(el, ev, fn, opt) { el.addEventListener(ev, fn, opt); listeners.push([el, ev, fn, opt]); }
    function kick() { if (alive && visible && !raf) raf = requestAnimationFrame(frame); }
    function touch() { dirty = true; kick(); }
    var ptr = trackPointer(canvas, on, kick);

    function measure() {
      W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
      core.resize(W, H);
      if (o.onResize) o.onResize(W, H);
      dirty = true;
    }
    function buildAtlas() {
      core.atlas(ids.map(function (id) { return o.atlas[id]; }), o.font).forEach(function (v, i) { info[ids[i]] = v; });
      dirty = true;
    }

    function facing(n, c) { return dot(n, sub(core.cam.pos, c)) > 0; }
    function build(now) {
      core.begin();
      o.decals.forEach(function (d) {
        var uv = info[d.id].uv;
        if (d.alpha > 0.004) core.push(d.c, d.u, d.v, 4, d.color || WHITE, d.alpha, uv[0], uv[1], uv[2], uv[3], 1e6);
      });
      for (var i = 0; i < blocks.length; i++) {
        var b = blocks[i], a = b.alpha == null ? 1 : b.alpha;
        b.line = o.edge * a; b.show = a > 0.004;
        var tint = b.tint == null ? 1 : b.tint;
        if (!b.show) continue;
        var frames = [], f, F;
        for (f = 0; f < 6; f++) {
          F = FRAMES[f];
          var n = F[0], u = F[1], ctr;
          if (f === 0 && b.swing) {
            var cs = Math.cos(b.swing), sn = Math.sin(b.swing);
            n = [-sn, 0, cs]; u = [cs, 0, sn];
            ctr = add(b.c, [(cs - 1) * half[0], 0, half[2] + sn * half[0]]);
          } else ctr = add(b.c, [n[0] * half[0], n[1] * half[1], n[2] * half[2]]);
          var hu = f === 1 || f === 2 ? half[2] : half[0], hv = f === 3 || f === 5 ? half[2] : half[1];
          frames.push({ n: n, u: u, v: F[2], c: ctr, hu: scl(u, hu), hv: scl(F[2], hv), key: core.depth(ctr), show: !o.solid || facing(n, ctr) });
        }
        // see-through: all edges share the block's key, so its faces dim them as in the original
        if (!o.solid) {
          var kc = core.depth(b.c);
          frames.forEach(function (g) { core.push(g.c, g.hu, g.hv, 1, o.edgeColor, b.line, 0, 0, 0, 0, kc); });
        }
        for (f = 0; f < 6; f++) {
          F = frames[f];
          var fill = b.fill && b.fill[f];
          if (!F.show) continue;
          if (fill) core.push(F.c, F.hu, F.hv, 0, tint === 1 ? fill : scl(fill, tint), fill[3] * a, 0, 0, 0, 0, F.key);
          if (o.solid) core.push(F.c, F.hu, F.hv, 1, o.edgeColor, b.line, 0, 0, 0, 0, F.key);
        }
        for (var m = 0; b.marks && m < b.marks.length; m++) {
          var mk = b.marks[m], g = info[mk.id], alpha = (mk.alpha == null ? 1 : mk.alpha) * a, face = mk.face || 0;
          if (alpha < 0.004) continue;
          F = frames[face];
          var col = mk.color || WHITE;
          if (!F.show && !(o.open && face === 0 && !mk.door)) { if (!o.open || !mk.inner) continue; col = mk.inner; }
          else if (mk.outer === false && F.show) continue;
          if (tint !== 1) col = scl(col, tint);
          var fu = F.u, fn = F.n, base = F.c, key = F.key;
          if (face === 0 && b.swing && !mk.door) { fu = FRAMES[0][1]; fn = FRAMES[0][0]; base = add(b.c, [0, 0, half[2]]); key = core.depth(base); }
          var lift = mk.lift || 0;
          var c = add(base, add(scl(fn, lift + (mk.flush ? 0 : o.step * (m + 1))), add(scl(fu, mk.x || 0), scl(F.v, mk.y || 0))));
          var size = mk.fit ? Math.min(mk.size, mk.fit / g.w) : mk.size;
          var hw = (g.picture ? mk.w : g.w * size) / 2, hh = (g.picture ? mk.h : g.h * size) / 2;
          core.push(c, scl(fu, hw), scl(F.v, hh), g.picture ? 4 : 2, col, alpha,
            g.uv[0], g.uv[1], g.uv[2], g.uv[3], lift < 0 ? core.depth(c) : key);
        }
      }
      core.sort();
      core.comets(now, o.cometColor, o.edge);
    }

    function frame(now) {
      raf = 0;
      var dt = last ? Math.min(now - last, 50) / 1000 : 1 / 60;
      last = now;
      var moving = o.onFrame ? o.onFrame(dt, now) : false;
      var tiltOn = !reduced && global.innerWidth >= 1024, g = 1 - Math.exp(-4 * dt);
      var tx = tiltOn ? ptr.x : 0, ty = tiltOn ? ptr.y : 0;
      ptr.sx += (tx - ptr.sx) * g; ptr.sy += (ty - ptr.sy) * g;
      var tilting = Math.abs(tx - ptr.sx) > 1e-3 || Math.abs(ty - ptr.sy) > 1e-3;
      core.look(view.pos, view.tgt, view.up, view.tanH, -ptr.sx * o.tilt[0] * Math.PI / 180, -ptr.sy * o.tilt[1] * Math.PI / 180, view.shift);
      if (ptr.moved || moving || tilting) {                           // the blocks can move away under a still mouse
        var hit = o.hover && ptr.inside && ptr.over ? core.pick(ptr.nx, ptr.ny) : null, h = hit ? hit.cube : -1;
        ptr.moved = false;
        core.stepHover(now, reduced ? null : held || hit);
        if (h !== over) { over = h; if (o.onHover) o.onHover(h); }
      } else if (core.hovering() || held) core.stepHover(now, reduced ? null : held || (over > -1 ? core.pick(ptr.nx, ptr.ny) : null));
      core.stepComets(now, o.comets && !reduced, true, o.edge);
      if (dirty || moving || tilting || core.busy()) { build(now); core.draw(); dirty = false; }
      if (moving || tilting || core.busy() || (o.comets && !reduced)) kick();
      else last = 0;
    }

    on(global, "resize", function () { clearTimeout(resizeT); resizeT = setTimeout(function () { measure(); kick(); }, 120); });
    var io = new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) touch(); });
    io.observe(canvas);
    buildAtlas(); measure(); kick();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (alive) { buildAtlas(); measure(); kick(); } });

    return {
      blocks: blocks,
      // camera: where it stands, what it looks at, tan(half the vertical angle), centre of the picture in NDC
      look: function (pos, tgt, tanH, shift, up) {
        view.pos = pos; view.tgt = tgt; view.tanH = tanH; view.shift = shift || null; view.up = up || [0, 1, 0];
      },
      // world point → CSS px on the canvas, as of the last frame
      project: function (p) { var q = core.project(p); return [(q[0] + 1) / 2 * W, (1 - q[1]) / 2 * H]; },
      // block index and face normal under a pointer event, or null
      pick: function (e) {
        var r = canvas.getBoundingClientRect();
        return core.pick((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
      },
      // one comet around a face; `hold` keeps one looping until it is moved or cleared with null
      comet: function (i, n, delay, life) { if (!reduced) { core.comet(i, n, performance.now() + (delay || 0), life || 1600); kick(); } },
      hold: function (i, n) { held = i == null || i < 0 ? null : { cube: i, n: n || [0, 0, 1] }; kick(); },
      refresh: function () { buildAtlas(); measure(); kick(); },
      touch: touch,
      destroy: function () {
        alive = false; cancelAnimationFrame(raf); clearTimeout(resizeT);
        listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
        io.disconnect(); core.free(true);
      }
    };
  }

  global.WordBlocks = { mount: mount, scene: scene, rgb: hexRGB };
})(window);
