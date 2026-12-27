/*
 * Ink Logo — a logo made of real ink: the cursor pushes a GPU fluid, the ink swirls, then reforms by itself.
 * Scrolling the hero floods the screen with ink; the page bottom shows the same live logo in the opposite
 * theme and loops back to the top seamlessly. Rebuilt (WebGL2, no library) from neuv.fr.
 *
 *   InkLogo.mount(root, options) → { destroy, logos, setProgress(e) }
 *   InkLogo.create(canvas, options) → one standalone liquid logo { draw(e, dt, now, vif), theme(inv), resize(), destroy() }
 *
 * How the liquid works (per frame, only while the cursor recently moved):
 *   1. push:    add a noisy, stretched gaussian of velocity at the cursor (velocity grid 128²)
 *   2. vorticity confinement (force 2.2) → curls
 *   3. divergence → pressure (20 Jacobi iterations, previous pressure ×0.8) → subtract gradient (incompressible)
 *   4. advect velocity (dissipation 3.2/s), advect the ink mask (1024²) and pull it back to the logo:
 *        ink = mix(advected, logoMask, 1 − e^(−2.2·dt))   ← the logo always reforms in ~½ s
 *   Render: ink mask (logo blurred 16 px) read bicubic and thresholded at .5 → crisp liquid edges at any size.
 * Scroll takeover (e 0→1): ink front = signed distance to the logo < 1.3·H·e^1.7 with low-frequency lobes,
 *   a smoky grey wash ahead of it, and full black from e ≈ .82 → .97.
 * Optional relief (a small map of the surface under the ink): the logo bends over its folds and the flood runs along them.
 */
(function (global) {
  "use strict";

  var calm = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = global.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function clamp(x, a, b) { return Math.min(b, Math.max(a, x)); }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function damp(x, target, tau, dt) { return x + (target - x) * (1 - Math.exp(-dt / tau)); } // frame-rate independent

  /* ---------- signed distance field of the mask (exact 2-pass Felzenszwalb transform), in box widths ---------- */
  function signedDistance(ctx, M, N) {
    var img = ctx.getImageData(0, 0, M, M).data, step = M / N, half = step >> 1, INF = 1e20;
    var inside = new Uint8Array(N * N);
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) inside[y * N + x] = img[((y * step + half) * M + x * step + half) * 4] > 127 ? 1 : 0;
    var v = new Int32Array(N), z = new Float64Array(N + 1), f = new Float64Array(N), d = new Float64Array(N);
    function pass() {
      var k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
      for (var q = 1; q < N; q++) {
        var s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
        while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
        k++; v[k] = q; z[k] = s; z[k + 1] = INF;
      }
      k = 0;
      for (q = 0; q < N; q++) { while (z[k + 1] < q) k++; var dq = q - v[k]; d[q] = dq * dq + f[v[k]]; }
    }
    function sq(target) {
      var g = new Float64Array(N * N), i, x, y;
      for (i = 0; i < N * N; i++) g[i] = inside[i] === target ? 0 : INF;
      for (x = 0; x < N; x++) { for (y = 0; y < N; y++) f[y] = g[y * N + x]; pass(); for (y = 0; y < N; y++) g[y * N + x] = d[y]; }
      for (y = 0; y < N; y++) { for (x = 0; x < N; x++) f[x] = g[y * N + x]; pass(); for (x = 0; x < N; x++) g[y * N + x] = d[x]; }
      return g;
    }
    var toInk = sq(1), toPaper = sq(0), out = new Float32Array(N * N);
    for (var i = 0; i < N * N; i++) out[i] = (inside[i] ? -(Math.sqrt(toPaper[i]) - .5) : Math.sqrt(toInk[i]) - .5) / N;
    return out;
  }

  /* ---------- shaders ---------- */
  var VS = "#version 300 es\nin vec2 a; out vec2 vUv; void main(){ vUv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }";
  var HEAD = "#version 300 es\nprecision highp float; in vec2 vUv; out vec4 o;\n";
  var NOISE = "float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n" +
    "vec2 gr(vec2 i){ float a = hh(i) * 6.2831853; return vec2(cos(a), sin(a)); }\n" +
    "float fn(vec2 p){ vec2 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6.-15.)+10.);\n" +
    "  return .5 + .7 * mix(mix(dot(gr(i), f), dot(gr(i+vec2(1.,0.)), f-vec2(1.,0.)), u.x), mix(dot(gr(i+vec2(0.,1.)), f-vec2(0.,1.)), dot(gr(i+vec2(1.,1.)), f-vec2(1.,1.)), u.x), u.y); }\n";
  var FS = {
    // cursor push: stretched gaussian along the motion, outline warped by gradient noise, direction slightly rotated
    push: HEAD + NOISE + "uniform sampler2D uVel; uniform vec2 uPoint, uForce; uniform float uRadius, uTime;\n" +
      "void main(){\n" +
      "  vec2 p = vUv - uPoint, v0 = uForce; float l = length(v0);\n" +
      "  vec2 d = l > 1e-5 ? v0 / l : vec2(1., 0.), n = vec2(-d.y, d.x);\n" +
      "  float n1 = fn(vUv * 5.5 + vec2(uTime * .25, 3.1)), n2 = fn(vUv * 5.5 + vec2(8.7, -uTime * .2));\n" +
      "  float n3 = fn(vUv * 14. + vec2(-uTime * .4, 5.3)), n4 = fn(vUv * 14. + vec2(2.9, uTime * .35));\n" +
      "  p += (vec2(n1, n2) - .5) * uRadius * .9 + (vec2(n3, n4) - .5) * uRadius * .45;\n" +
      "  vec2 q = vec2(dot(p, d) / (uRadius * 2.4), dot(p, n) / (uRadius * .9));\n" +
      "  float g = exp(-dot(q, q)) * (.65 + .5 * n2 + .25 * (n3 - .5));\n" +
      "  float a = (n1 - .5) * 1.2 + (n4 - .5) * .4;\n" +
      "  vec2 v = mat2(cos(a), sin(a), -sin(a), cos(a)) * v0 * (.75 + .5 * n1);\n" +
      "  o = vec4(texture(uVel, vUv).xy + g * v, 0., 1.); }",
    // semi-Lagrangian advection with dissipation, edge fade, and a pull back toward uShape
    advect: HEAD + "uniform sampler2D uVel, uSrc, uShape; uniform vec2 uTexel; uniform float uDt, uLoss, uPull, uEdge;\n" +
      "void main(){ vec2 co = vUv - uDt * texture(uVel, vUv).xy * uTexel;\n" +
      "  vec4 r = clamp(texture(uSrc, co) / (1. + uLoss * uDt), -3000., 3000.);\n" +
      "  vec2 b = min(vUv, 1. - vUv); r *= mix(1., smoothstep(0., .06, min(b.x, b.y)), uEdge);\n" +
      "  o = mix(r, texture(uShape, vUv), uPull); }",
    curl: HEAD + "uniform sampler2D uVel; uniform vec2 uTexel;\n" +
      "void main(){ float L = texture(uVel, vUv - vec2(uTexel.x, 0.)).y, R = texture(uVel, vUv + vec2(uTexel.x, 0.)).y,\n" +
      "  B = texture(uVel, vUv - vec2(0., uTexel.y)).x, T = texture(uVel, vUv + vec2(0., uTexel.y)).x;\n" +
      "  o = vec4(.5 * (R - L - T + B), 0., 0., 1.); }",
    vorticity: HEAD + "uniform sampler2D uVel, uCurl; uniform vec2 uTexel; uniform float uForce, uDt;\n" +
      "void main(){ float L = texture(uCurl, vUv - vec2(uTexel.x, 0.)).x, R = texture(uCurl, vUv + vec2(uTexel.x, 0.)).x,\n" +
      "  B = texture(uCurl, vUv - vec2(0., uTexel.y)).x, T = texture(uCurl, vUv + vec2(0., uTexel.y)).x, C = texture(uCurl, vUv).x;\n" +
      "  vec2 f = .5 * vec2(abs(T) - abs(B), abs(R) - abs(L)); f /= length(f) + .0001; f *= uForce * C; f.y *= -1.;\n" +
      "  o = vec4(texture(uVel, vUv).xy + f * uDt, 0., 1.); }",
    divergence: HEAD + "uniform sampler2D uVel; uniform vec2 uTexel;\n" +
      "void main(){ float L = texture(uVel, vUv - vec2(uTexel.x, 0.)).x, R = texture(uVel, vUv + vec2(uTexel.x, 0.)).x,\n" +
      "  B = texture(uVel, vUv - vec2(0., uTexel.y)).y, T = texture(uVel, vUv + vec2(0., uTexel.y)).y;\n" +
      "  o = vec4(.5 * (R - L + T - B), 0., 0., 1.); }",
    scale: HEAD + "uniform sampler2D uSrc; uniform float uK; void main(){ o = uK * texture(uSrc, vUv); }",
    pressure: HEAD + "uniform sampler2D uP, uDiv; uniform vec2 uTexel;\n" +
      "void main(){ float L = texture(uP, vUv - vec2(uTexel.x, 0.)).x, R = texture(uP, vUv + vec2(uTexel.x, 0.)).x,\n" +
      "  B = texture(uP, vUv - vec2(0., uTexel.y)).x, T = texture(uP, vUv + vec2(0., uTexel.y)).x;\n" +
      "  o = vec4((L + R + B + T - texture(uDiv, vUv).x) * .25, 0., 0., 1.); }",
    gradient: HEAD + "uniform sampler2D uP, uVel; uniform vec2 uTexel;\n" +
      "void main(){ float L = texture(uP, vUv - vec2(uTexel.x, 0.)).x, R = texture(uP, vUv + vec2(uTexel.x, 0.)).x,\n" +
      "  B = texture(uP, vUv - vec2(0., uTexel.y)).x, T = texture(uP, vUv + vec2(0., uTexel.y)).x;\n" +
      "  o = vec4(texture(uVel, vUv).xy - vec2(R - L, T - B), 0., 1.); }",
    copy: HEAD + "uniform sampler2D uSrc; void main(){ o = texture(uSrc, vUv); }",
    // final image: liquid logo + (optional) scroll takeover from the signed distance field
    render: HEAD + NOISE +
      "uniform sampler2D uInk, uSdf; uniform vec2 uRes; uniform float uS, uZoom, uE, uFlow, uInverse, uCy;\n" +
      "uniform vec3 uPaper, uWash, uCore, uWashInv; uniform sampler2D uRel; uniform vec4 uRelK, uRelW;\n" +
      "float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n" +
      "float n(vec2 p){ vec2 i = floor(p), q = fract(p); q = q*q*(3.-2.*q); return mix(mix(h(i), h(i+vec2(1,0)), q.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), q.x), q.y); }\n" +
      "vec4 wts(float v){ vec4 n = vec4(1., 2., 3., 4.) - v, s = n * n * n; float x = s.x, y = s.y - 4. * s.x, z = s.z - 4. * s.y + 6. * s.x; return vec4(x, y, z, 6. - x - y - z) / 6.; }\n" +
      // bicubic B-spline in 4 taps: bilinear magnification leaves facets once thresholded
      "float bicubic(sampler2D t, vec2 uv, vec2 size){ uv = uv * size - .5; vec2 f = fract(uv); uv -= f;\n" +
      "  vec4 px = wts(f.x), py = wts(f.y), c = uv.xxyy + vec2(-.5, 1.5).xyxy, s = vec4(px.xz + px.yw, py.xz + py.yw);\n" +
      "  vec4 off = (c + vec4(px.yw, py.yw) / s) / size.xxyy; float sx = s.x / (s.x + s.y), sy = s.z / (s.z + s.w);\n" +
      "  return mix(mix(texture(t, off.yw).r, texture(t, off.xw).r, sx), mix(texture(t, off.yz).r, texture(t, off.xz).r, sx), sy); }\n" +
      "float dist(vec2 pw){ vec2 q = pw / (uS * uZoom), qc = clamp(q, -.5, .5); return (texture(uSdf, qc + .5).r + (length(q) - length(qc))) * uS * uZoom; }\n" +
      "void main(){\n" +
      "  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y), c = px - vec2(uRes.x * .5, uRes.y * uCy); float H = uRes.y;\n" +
      "  vec3 rel = vec3(0.);\n" +                                // relief of the thing the ink lies on: folds, grain, slope of the folds
      "  if (uRelK.x > 0.) { rel = texture(uRel, vec2(px.x / uRes.x, 1. - (uRes.y - px.y) / (uRes.x * uRelK.x))).rgb - .5; c += vec2(rel.b, rel.r) * uRelK.y * uRes.x; }\n" +
      "  vec2 q = c / (uS * uZoom);\n" +
      "  float a0 = bicubic(uInk, clamp(q, -.5, .5) + .5, vec2(1024.)) + rel.g * uRelW.x;\n" +
      "  float aa = max(fwidth(a0) * .75, .002);\n" +
      "  float k = smoothstep(.5 - aa, .5 + aa, a0) * step(max(abs(q.x), abs(q.y)), .5);\n" +
      "  k *= 1. - uRelW.y * smoothstep(.0, .42, rel.g) * (1. - smoothstep(0., .25, uE));\n" +   // worn print: the grain shows through
      "  if (uE > 0.) {\n" +
      "    vec2 u = c / H; float sd = dist(c), Rf = 1.3 * H * pow(uE, 1.7);\n" +
      "    if (uRelW.z > 0.) { float up = (uRes.y - px.y) * uRelW.z, m = clamp(.5 + .5 * (sd - up) / (.12 * H), 0., 1.); sd = mix(sd, up, m) - .12 * H * m * (1. - m); }\n" +   // ink also climbs from the lower edge
      "    float lobes = .6 * n(u * 2.4 + vec2(1.7, 4.1 + uFlow * .05)) + .4 * n(u * 4.6 + vec2(8.3 - uFlow * .04, 2.8));\n" +
      "    float arg = Rf - sd + (lobes - .5) * (.03 + .12 * uE) * H * smoothstep(0., .1, uE) + (rel.g * uRelW.w - rel.r * uRelK.z) * H * smoothstep(0., .1, uE);\n" +
      "    float D = smoothstep(0., H * (.006 + .035 * uE), arg);\n" +                                   // smoky front
      "    D = max(D, (1. - smoothstep(0., H * (.03 + .1 * uE), -arg)) * .2 * smoothstep(.03, .15, uE));\n" + // pale wash ahead
      "    D *= .6 + .4 * smoothstep(0., H * (.03 + .1 * uE), arg);\n" +
      "    D = mix(D, 1., smoothstep(.82, .97, uE));\n" +
      "    k = mix(k, D, smoothstep(0., .08, uE));\n" +
      "  }\n" +
      "  vec3 paper = uPaper, wash = uWash, core = uCore;\n" +   // default: diluted ink = blue-black wash, never neutral grey
      "  if (uInverse > .5) { paper = uCore; wash = uWashInv; core = uPaper; }\n" +
      "  vec3 col = mix(paper, wash, smoothstep(0., .6, k) * .85); col = mix(col, core, smoothstep(.35, .9, k));\n" +
      "  if (k > .004 && k < .996) col = floor(col * 255. + fract(52.9829189 * fract(dot(floor(px), vec2(.06711056, .00583715))))) / 255.;\n" + // dither the gradients only
      "  o = vec4(clamp(col, 0., 1.), 1.); }"
  };

  /* ---------- the logo shape: drawn once into a 1024² mask, blurred 16 px (blur = liquid edges) ---------- */
  function drawMask(M, opts) {
    var cv = document.createElement("canvas"); cv.width = cv.height = M;
    var c = cv.getContext("2d");
    c.fillStyle = "#000"; c.fillRect(0, 0, M, M);
    var box = M * 0.625;                         // the shape fills 62.5 % of the texture (margin for the liquid)
    var tmp = document.createElement("canvas"); tmp.width = tmp.height = M;
    var t = tmp.getContext("2d"); t.fillStyle = "#fff";
    if (opts.path) {
      var vb = opts.viewBox || [0, 0, 100, 100], s = box / Math.max(vb[2], vb[3]);
      t.setTransform(s, 0, 0, s, M / 2 - (vb[0] + vb[2] / 2) * s, M / 2 - (vb[1] + vb[3] / 2) * s);
      t.fill(new Path2D(opts.path));
    } else if (/\n/.test(opts.text)) {
      // several lines, each set to the full width of the box
      t.font = opts.font; t.textBaseline = "alphabetic";
      var gap = opts.leading * box, rows = opts.text.split("\n").map(function (s) {
        var m = t.measureText(s), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, k = box / w;
        return { s: s, k: k, l: m.actualBoundingBoxLeft, up: m.actualBoundingBoxAscent, h: (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) * k };
      });
      var tall = rows.reduce(function (a, r) { return a + r.h; }, gap * (rows.length - 1)), fit = Math.min(1, box / tall), top = M / 2 - tall * fit / 2;
      rows.forEach(function (r) {
        t.setTransform(r.k * fit, 0, 0, r.k * fit, M / 2 - box * fit / 2 + r.l * r.k * fit, top + r.up * r.k * fit); t.fillText(r.s, 0, 0);
        top += (r.h + gap) * fit;
      });
    } else {
      // text logo: measure, then scale its real ink bounds into the box
      t.font = opts.font; t.textBaseline = "alphabetic";
      var m = t.measureText(opts.text), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
        hgt = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, sc = box / Math.max(w, hgt);
      t.setTransform(sc, 0, 0, sc, M / 2 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2 * sc,
        M / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 * sc);
      t.fillText(opts.text, 0, 0);
    }
    if ("filter" in c) c.filter = "blur(" + opts.blur + "px)";
    c.drawImage(tmp, 0, 0);
    c.filter = "none";
    return { canvas: cv, ctx: c, sharp: t };
  }

  function create(canvas, options) {
    var o = Object.assign({
      text: "sm", font: "900 400px Inter, Arial, sans-serif", path: null, viewBox: null,
      blur: 16, inverse: false, centerY: 0.46,
      pull: 2.2,          // reform speed (1/s)
      curl: 2.2,          // vorticity confinement
      radius: 0.04,       // brush radius (fraction of the logo box), grows to ×2 with speed
      size: 1,            // scales the logo box
      leading: 0.045,     // text with line breaks: gap between the lines, as a fraction of the box
      relief: null,       // { src, aspect, bend, lead, wick, fray, wear, rise }: the ink follows the thing it lies on, see README
      colors: null        // { paper, ink, wash, washInverse } as hex; null = the original cream/black/blue-black
    }, options);
    var C = Object.assign({ paper: "#f6f5f2", ink: "#050505", wash: "#292b33", washInverse: "#b3b3ad" }, o.colors);
    function rgb(hex) { var v = parseInt(String(hex).replace("#", ""), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; }
    var COL = { paper: rgb(C.paper), ink: rgb(C.ink), wash: rgb(C.wash), washInv: rgb(C.washInverse) };
    var gl = canvas.getContext("webgl2", { alpha: false, antialias: false, premultipliedAlpha: true });
    if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;

    var progs = {}, textures = [], fbs = [];
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    var vs = sh(gl.VERTEX_SHADER, VS);
    Object.keys(FS).forEach(function (k) {
      var p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS[k]));
      gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}; for (var i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { var nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
      progs[k] = { p: p, u: u };
    });
    var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    function tex(w, h, internal, format, type, data) {
      var t = gl.createTexture(); textures.push(t); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (data && data.nodeName) gl.texImage2D(gl.TEXTURE_2D, 0, internal, format, type, data);
      else gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data || null);
      return t;
    }
    function target(w, h) {
      var t = tex(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT), fb = gl.createFramebuffer(); fbs.push(fb);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { tex: t, fb: fb, w: w, h: h };
    }
    function pingpong(w, h) { return { r: target(w, h), w: target(w, h), swap: function () { var t = this.r; this.r = this.w; this.w = t; } }; }

    var M = 1024, SIM = 128, NS = 512;
    var shape, shapeTex, sdfTex, relTex = null, dead = false, R = o.relief;
    function buildShape() {
      var mask = drawMask(M, o);
      if (shapeTex) gl.deleteTexture(shapeTex);
      shapeTex = tex(M, M, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask.canvas);
      // SDF from the sharp (unblurred) shape
      var sharp = mask.sharp; sharp.setTransform(1, 0, 0, 1, 0, 0);
      var tmp = document.createElement("canvas"); tmp.width = tmp.height = M; var tc = tmp.getContext("2d");
      tc.fillStyle = "#000"; tc.fillRect(0, 0, M, M); tc.drawImage(sharp.canvas, 0, 0);
      if (sdfTex) gl.deleteTexture(sdfTex);
      sdfTex = tex(NS, NS, gl.R16F, gl.RED, gl.FLOAT, signedDistance(tc, M, NS));
      copy(ink.r); copy(ink.w);
    }
    var vel = pingpong(SIM, SIM), pres = pingpong(SIM, SIM), div = target(SIM, SIM), curl = target(SIM, SIM), ink = pingpong(M, M);

    function use(name, dst) {
      var p = progs[name]; gl.useProgram(p.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null);
      gl.viewport(0, 0, dst ? dst.w : canvas.width, dst ? dst.h : canvas.height);
      return p.u;
    }
    function bind(unit, t, loc) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); }
    function draw() { gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    function copy(dst) { var u = use("copy", dst); bind(0, shapeTex, u.uSrc); draw(); }
    var texel = [1 / SIM, 1 / SIM];

    function step(dt, push, x, y, vx, vy, radius) {
      var u;
      if (push) {
        u = use("push", vel.w); bind(0, vel.r.tex, u.uVel);
        gl.uniform2f(u.uPoint, x, y); gl.uniform2f(u.uForce, vx, vy); gl.uniform1f(u.uRadius, radius); gl.uniform1f(u.uTime, performance.now() / 1000);
        draw(); vel.swap();
      }
      u = use("curl", curl); bind(0, vel.r.tex, u.uVel); gl.uniform2fv(u.uTexel, texel); draw();
      u = use("vorticity", vel.w); bind(0, vel.r.tex, u.uVel); bind(1, curl.tex, u.uCurl); gl.uniform2fv(u.uTexel, texel);
      gl.uniform1f(u.uForce, o.curl); gl.uniform1f(u.uDt, dt); draw(); vel.swap();
      u = use("divergence", div); bind(0, vel.r.tex, u.uVel); gl.uniform2fv(u.uTexel, texel); draw();
      u = use("scale", pres.w); bind(0, pres.r.tex, u.uSrc); gl.uniform1f(u.uK, Math.pow(0.8, dt * 60)); draw(); pres.swap();
      for (var i = 0; i < 20; i++) {
        u = use("pressure", pres.w); bind(0, pres.r.tex, u.uP); bind(1, div.tex, u.uDiv); gl.uniform2fv(u.uTexel, texel); draw(); pres.swap();
      }
      u = use("gradient", vel.w); bind(0, pres.r.tex, u.uP); bind(1, vel.r.tex, u.uVel); gl.uniform2fv(u.uTexel, texel); draw(); vel.swap();
      u = use("advect", vel.w); bind(0, vel.r.tex, u.uVel); bind(1, vel.r.tex, u.uSrc); bind(2, shapeTex, u.uShape);
      gl.uniform2fv(u.uTexel, texel); gl.uniform1f(u.uDt, dt); gl.uniform1f(u.uLoss, 3.2); gl.uniform1f(u.uPull, 0); gl.uniform1f(u.uEdge, 1); draw(); vel.swap();
      u = use("advect", ink.w); bind(0, vel.r.tex, u.uVel); bind(1, ink.r.tex, u.uSrc); bind(2, shapeTex, u.uShape);
      gl.uniform2fv(u.uTexel, texel); gl.uniform1f(u.uDt, dt); gl.uniform1f(u.uLoss, 0); gl.uniform1f(u.uPull, 1 - Math.exp(-dt * o.pull)); gl.uniform1f(u.uEdge, 1); draw(); ink.swap();
    }

    // ---------- size & pointer ----------
    var W = 0, H = 0, DPR = 1, S = 1, inverse = o.inverse ? 1 : 0;
    function resize() {
      W = canvas.clientWidth; H = canvas.clientHeight;
      DPR = Math.max(1, Math.min(global.devicePixelRatio || 1, Math.sqrt(9e6 / Math.max(W * H, 1))));
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
      // logo box (original): 46 % of the width (62 % in portrait), max 95 % of the height, −20 % on large desktops
      S = Math.min(W * (W < H ? 0.62 : 0.46), H * 0.95) * (W >= 1440 && W >= H ? 0.8 : 1) / 0.625 * o.size;
    }
    var mx = -1e4, my = -1e4, moved = false, lx = 0, ly = 0, px = 0, py = 0, last = 0, first = true;
    function onMove(e) {
      var r = canvas.getBoundingClientRect();
      mx = e.clientX - r.left; my = e.clientY - r.top;
      if (!moved || first) { lx = px = mx; ly = py = my; first = false; }
      moved = true;
    }
    global.addEventListener("pointermove", onMove, { passive: true });

    buildShape(); resize();
    if (R) (function () {
      var im = new Image();
      im.onload = function () { if (!dead) relTex = tex(0, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); };
      im.src = R.src;
    })();

    var api = {
      resize: resize,
      theme: function (inv) { inverse = inv ? 1 : 0; },
      get inverse() { return !!inverse; },
      rebuild: buildShape,
      /** e: scroll takeover 0..1, flow: phase for the lobes */
      draw: function (now, dt, e, flow) {
        dt = Math.max(1 / 1000, Math.min(dt, 1 / 30));
        if (!calm) {
          lx = damp(lx, mx, finePointer ? 0.009 : 0.03, dt); ly = damp(ly, my, finePointer ? 0.009 : 0.03, dt);
          var size = S, du = (lx - px) / size, dv = (ly - py) / size; px = lx; py = ly;
          var d = Math.hypot(du, dv), d60 = d / (dt * 60);
          var x = (lx - W / 2) / size + 0.5, y = (ly - H * o.centerY) / size + 0.5;
          var speed = Math.min(1, d / dt), radius = o.radius + o.radius * speed, margin = radius * 3;
          var inside = x >= -margin && x <= 1 + margin && y >= -margin && y <= 1 + margin;
          var push = moved && d60 > 1e-5 && d60 < 0.08 && inside;
          if (push) last = now;
          if (last && now - last < 4000) {              // keep simulating 4 s after the last push, then rest
            var k = d ? Math.min(1, 1800 / (d / dt * SIM * 0.3)) : 0;
            var force = SIM * 0.3 * k * 60 * 0.38;
            step(dt, push, x, y, du * force, dv * force, radius);   // texture space = canvas space (y down, row 0 = top)
          } else if (last) { copy(ink.r); last = 0; }
        }
        var u = use("render", null);
        bind(0, ink.r.tex, u.uInk); bind(1, sdfTex, u.uSdf); bind(2, relTex || sdfTex, u.uRel);
        gl.uniform4f(u.uRelK, relTex ? R.aspect || 1 : 0, R && R.bend || 0, R && R.lead || 0, 0);
        gl.uniform4f(u.uRelW, relTex ? R.fray || 0 : 0, relTex ? R.wear || 0 : 0, R && R.rise || 0, R && R.wick || 0);
        gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform1f(u.uS, S * DPR); gl.uniform1f(u.uZoom, 1);
        gl.uniform1f(u.uE, e); gl.uniform1f(u.uFlow, flow); gl.uniform1f(u.uInverse, inverse); gl.uniform1f(u.uCy, o.centerY);
        gl.uniform3fv(u.uPaper, COL.paper); gl.uniform3fv(u.uCore, COL.ink); gl.uniform3fv(u.uWash, COL.wash); gl.uniform3fv(u.uWashInv, COL.washInv);
        draw();
        return !!last;
      },
      destroy: function () {
        dead = true; global.removeEventListener("pointermove", onMove);
        textures.forEach(function (t) { gl.deleteTexture(t); }); fbs.forEach(function (f) { gl.deleteFramebuffer(f); });
        Object.keys(progs).forEach(function (k) { gl.deleteProgram(progs[k].p); });
        var lc = gl.getExtension("WEBGL_lose_context"); if (lc) lc.loseContext();   // free the context right away (re-mounts)
      }
    };
    return api;
  }

  /* ---------- page: hero takeover + looping bottom ---------- */
  function mount(root, options) {
    var o = Object.assign({ heroScreens: 1.5, lock: 0.35, phrase: [1.25, 1.65], loop: true, startInverse: true }, options);
    var hero = root.querySelector("[data-ink-hero]"), loopSec = root.querySelector("[data-ink-loop]");
    var phrase = root.querySelector("[data-ink-phrase]");
    var logos = [];
    var heroLogo = hero && create(hero.querySelector("canvas"), Object.assign({}, o.logo, { inverse: o.startInverse }));
    var loopLogo = loopSec && create(loopSec.querySelector("canvas"), Object.assign({}, o.logo, { inverse: !o.startInverse }));
    if (heroLogo) logos.push(heroLogo); if (loopLogo) logos.push(loopLogo);
    if (!heroLogo && hero) hero.classList.add("ink-noGL");
    if (!loopLogo && loopSec) loopSec.classList.add("ink-noGL");

    var TOTAL = o.phrase[1] + 0.3;
    var top = 0, heroH = 0, vh = 0, loopTop = 0, loopH = 0;
    function measure() {
      vh = global.innerHeight;
      if (hero) { hero.style.height = ((TOTAL + 1 + o.lock) * 100).toFixed(0) + "vh"; top = hero.getBoundingClientRect().top + global.scrollY; heroH = hero.offsetHeight; }
      if (loopSec) { loopTop = loopSec.getBoundingClientRect().top + global.scrollY; loopH = loopSec.offsetHeight; }
      logos.forEach(function (l) { l.resize(); });
    }
    var inv = o.startInverse;
    function setThemes() {
      heroLogo && heroLogo.theme(inv); loopLogo && loopLogo.theme(!inv);
      hero && hero.classList.toggle("is-dark", inv); loopSec && loopSec.classList.toggle("is-dark", !inv);
      // the page after the flood takes the ink colour (original: the whole site swaps --fond per occurrence)
      root.classList.toggle("ink-site-cream", inv);
    }
    setThemes();

    var alive = true, raf = 0, prev = performance.now(), ul = -1, flow = 0, forced = null;
    function frame(now) {
      if (!alive) return;
      var dt = Math.min(1 / 30, Math.max(0, (now - prev) / 1000)); prev = now;
      var y = global.scrollY;

      // hero: screens scrolled past the lock → takeover progress e
      if (heroLogo) {
        var u = calm ? 0 : clamp((y - top) / vh - o.lock, 0, TOTAL);
        ul = ul < 0 || calm ? u : damp(ul, u, 0.084, dt);
        if (Math.abs(u - ul) < 5e-4) ul = u;
        var e = forced != null ? forced : smooth(0, o.heroScreens, ul);
        var vif = clamp(Math.abs(u - ul) / 0.12, 0, 1);
        flow += dt * (0.5 + 3.5 * vif);                 // the current speeds up while scrolling fast
        var heroVisible = y < top + heroH && y + vh > top;
        if (heroVisible && e < 0.985) heroLogo.draw(now, dt, e, flow);
        hero.classList.toggle("is-flooded", e >= 0.985);
        hero.style.setProperty("--ink-chrome", (1 - smooth(0, 0.3, ul)).toFixed(3));
        if (phrase) {
          var arrive = smooth(o.phrase[0], o.phrase[1], ul);
          phrase.style.setProperty("--ink-pa", smooth(o.phrase[0], o.phrase[0] + 0.3, ul).toFixed(3));
          phrase.style.setProperty("--ink-pz", (1 - arrive).toFixed(4));
        }
      }
      // loop: draw the bottom logo while visible; at its end jump to the identical hero screen
      if (loopLogo) {
        var lv = y + vh > loopTop && y < loopTop + loopH;
        if (lv) loopLogo.draw(now, dt, 0, flow);
        if (o.loop && !calm && hero && y >= loopTop + loopH - vh - 1) {
          inv = !inv; setThemes();
          ul = -1;
          global.scrollTo(0, top + (y - (loopTop + loopH - vh)));   // same frame, same picture → seamless
        }
      }
      raf = requestAnimationFrame(frame);
    }
    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!alive) return; logos.forEach(function (l) { l.rebuild(); }); measure(); });
    global.addEventListener("resize", measure);
    global.addEventListener("load", measure);
    raf = requestAnimationFrame(frame);

    return {
      logos: logos,
      setProgress: function (e) { forced = e; },
      destroy: function () {
        alive = false; cancelAnimationFrame(raf);
        global.removeEventListener("resize", measure); global.removeEventListener("load", measure);
        logos.forEach(function (l) { l.destroy(); });
      }
    };
  }

  global.InkLogo = { mount: mount, create: create };
})(window);
