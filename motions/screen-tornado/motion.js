/*
 * Screen Tornado — curved screens orbiting a figure in counter-rotating rings; scroll spins them into a tornado.
 * Rebuilt (WebGL2, no library) from the home scene of yuusuke.work (three.js).
 *
 *   ScreenTornado.mount(root, options) → { destroy, spin(v), replay(), … }
 *
 * Layout (original constants):
 *   13 panels split round-robin over 3 rings. Ring l: radius 4 + 2l, height 1 + 2l (wider & higher = funnel).
 *   Panel: angle d/n·2π ± noise, radius ±0.25, y ±0.2, roll ±0.075 rad, size 1.5·1.6 units wide, 16:9.
 * Motion:
 *   ring angle = base(0.35·l) + clock·speed_l·0.1 + sway_l(t)   (speed_l = ±(0.6..1.4), sign alternates per ring)
 *   panel angle = idle + ring angle + spinOffset·(ring even ? +1 : −1)   ← scroll spins rings against each other
 *   wheel: spinVelocity += deltaY·0.0008;  spinOffset += v;  v *= 0.8 per frame
 *   intro burst 3.5 s: panels fly out from the center (easeOutCubic + 1.5·sin(πg) overshoot) turning 3 times.
 * Solid scene (scene: "solid"):
 *   the same rings, spin and burst, but the panels are lit things instead of screens: ribbons (kind "tube") or
 *   cloth (kind "cloth"). options.place(panel, pose, state) gets the engine's angle, radius and height for every
 *   panel and frame and may bend them into another shape. See the README.
 */
(function (global) {
  "use strict";

  // ---------- tiny math ----------
  function noise(e) { var t = Math.sin(e * 127.1 + 311.7) * 43758.5453; return t - Math.floor(t); } // original seededNoise
  function easeInOutSine(x) { return -(Math.cos(Math.PI * x) - 1) / 2; }
  function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }
  function smootherstep(a, b, x) { x = Math.min(Math.max((x - a) / (b - a), 0), 1); return x * x * x * (x * (x * 6 - 15) + 10); }
  function perspective(fovy, aspect, near, far) {
    var f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
  }
  function lookAt(e, c, u) {
    var z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = norm(cross(u, z)), y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
      -dot(x, e), -dot(y, e), -dot(z, e), 1];
  }
  function mul(a, b) { // column-major a·b
    var o = new Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

  // ---------- shaders ----------
  // Panel: a strip bent along its own ring circle. One mesh (u,v grid) shared by every panel.
  var PANEL_VS = "#version 300 es\n" +
    "in vec2 aUV; uniform mat4 uVP; uniform float uR, uRpos, uTheta, uY, uW, uH, uRoll, uScale, uPad;\n" +
    "out vec2 vUV; out vec2 vLocal;\n" +
    "void main(){\n" +
    "  vec2 l = (aUV - .5) * vec2(uW, uH) * uScale * (1. + uPad);\n" +
    "  float c = cos(uRoll), s = sin(uRoll); l = vec2(l.x*c - l.y*s, l.x*s + l.y*c);\n" +
    "  float a = uTheta + l.x / uR;\n" +                        // bend: arc length along the ring circle
    "  vec3 center = vec3(cos(uTheta), 0., sin(uTheta)) * uRpos;\n" +
    "  vec3 p = center + vec3(cos(a) - cos(uTheta), 0., sin(a) - sin(uTheta)) * uR + vec3(0., uY + l.y, 0.);\n" +
    "  vUV = aUV; vLocal = (aUV - .5) * (1. + uPad);\n" +
    "  gl_Position = uVP * vec4(p, 1.);\n" +
    "}";
  var PANEL_FS = "#version 300 es\nprecision highp float;\n" +
    "in vec2 vUV; in vec2 vLocal; uniform sampler2D uTex; uniform float uAlpha, uGain, uHalo; uniform vec2 uAspect; out vec4 o;\n" +
    "void main(){\n" +
    "  if (uHalo > 0.) {\n" +                                  // soft additive glow around the panel (stands in for bloom)
    "    vec2 d = max(abs(vLocal) - .5, 0.) * uAspect;\n" +
    "    float g = exp(-length(d) * 16.) * uHalo * uAlpha;\n" +
    "    o = vec4(vec3(1., .93, .9) * g, g); return;\n" +
    "  }\n" +
    "  vec3 c = texture(uTex, vec2(1. - vUV.x, 1. - vUV.y)).rgb * uGain;\n" +   // readable from outside the ring (camera side), mirrored on the far side — as the original\n
    "  o = vec4(c, uAlpha);\n" +
    "}";
  // Floor: red glow disc (the original's lit ground) + figure shadow
  var FLOOR_VS = "#version 300 es\nin vec2 aUV; uniform mat4 uVP; uniform float uSize; out vec2 vP;\n" +
    "void main(){ vP = (aUV - .5) * 2.; gl_Position = uVP * vec4(vP.x * uSize, 0., vP.y * uSize, 1.); }";
  var FLOOR_FS = "#version 300 es\nprecision highp float;\nin vec2 vP; uniform vec3 uColor; uniform float uSize; out vec4 o;\n" +
    "void main(){ float r = length(vP); float a = smoothstep(1., .55, r);\n" +
    "  float shadow = smoothstep(.09, 0., length(vec2(vP.x * 2.2, vP.y + .075) * uSize / 7.)) * .7;\n" +
    "  vec3 c = uColor * (1.15 - r * .55) * (1. - shadow);\n" +
    "  o = vec4(c * a, a); }";
  var STAR_VS = "#version 300 es\nin vec3 aPos; uniform mat4 uVP; uniform float uPx; out float vA;\n" +
    "void main(){ gl_Position = uVP * vec4(aPos, 1.); gl_PointSize = uPx * (1. + fract(aPos.x * 13.1)); vA = .25 + fract(aPos.y * 7.3) * .6; }";
  var STAR_FS = "#version 300 es\nprecision mediump float;\nin float vA; out vec4 o;\n" +
    "void main(){ float d = length(gl_PointCoord - .5); o = vec4(vec3(1.), smoothstep(.5, .1, d) * vA); }";
  var FIG_VS = "#version 300 es\nin vec2 aUV; uniform mat4 uVP; uniform vec3 uRight; uniform float uH, uW; out vec2 vUV;\n" +
    "void main(){ vUV = aUV; vec3 p = uRight * (aUV.x - .5) * uW + vec3(0., aUV.y * uH, 0.); gl_Position = uVP * vec4(p, 1.); }";
  var FIG_FS = "#version 300 es\nprecision highp float;\nin vec2 vUV; uniform sampler2D uTex; out vec4 o;\n" +
    "void main(){ vec4 c = texture(uTex, vec2(vUV.x, 1. - vUV.y)); if (c.a < .02) discard; o = c; }";

  // ---------- solid scene: lit, opaque panels and turned (lathe) props on a transparent page ----------
  // Both panel shapes are surfaces P(u, v); the normal is the cross product of two finite differences, so folds and
  // flutes are lit without any extra maths. uR/uY/uT hold a value at the start, middle and end of the panel.
  var SOLID_HEAD = "#version 300 es\nprecision highp float;\n" +
    "in vec2 aUV; uniform mat4 uVP; uniform float uTheta, uArc; uniform vec3 uR, uY, uT; uniform vec4 uBend; uniform float uBendDir;\n" +
    "out vec3 vN, vW; out vec2 vUV; out float vSide;\n" +
    "float q3(vec3 k, float t){ return k.x*(1.-t)*(1.-2.*t) + k.y*4.*t*(1.-t) + k.z*t*(2.*t-1.); }\n" +
    "vec3 bend(vec3 p){ float d = max((p.y - uBend.w) * uBendDir, 0.); p.xz += uBend.xy*d*d; p.y += uBend.z*d*uBendDir; return p; }\n";
  var SOLID_MAIN =
    "void main(){ float e = .004; vec2 a = vec2(aUV.x < .5 ? e : -e, 0.), b = vec2(0., aUV.y < .5 ? e : -e);\n" +
    "  vec3 p = P(aUV), n = cross(P(aUV + b) - p, P(aUV + a) - p) * sign(a.x) * sign(b.y);\n" +
    "  vN = n; vW = p; vUV = aUV; vSide = sin(aUV.y * 6.28318);\n" +
    "  gl_Position = uVP * vec4(p, 1.); }";
  // ribbon: a fluted tube along an arc; uCap rounds its two ends off (a full cap at both ends makes a ball)
  var TUBE_VS = SOLID_HEAD +
    "uniform vec3 uCap; uniform vec4 uFlute;\n" +
    "vec3 C(float u){ float a = uTheta + (u - .5)*uArc, r = q3(uR, u); return vec3(cos(a)*r, q3(uY, u), sin(a)*r); }\n" +
    "float cap(float d, float k){ float x = 1. - clamp(d / uCap.z, 0., 1.); return mix(1., sqrt(max(1. - x*x, 0.)), k); }\n" +
    "vec3 P(vec2 q){\n" +
    "  float u = clamp(q.x, 0., 1.), f = q.y * 6.28318, a = uTheta + (u - .5)*uArc;\n" +
    "  vec3 t = normalize(C(u + .01) - C(u - .01)), r = vec3(cos(a), 0., sin(a));\n" +
    "  if (abs(dot(r, t)) > .95) r = vec3(0., 1., 0.);\n" +
    "  vec3 n = normalize(r - dot(r, t)*t), b = cross(t, n);\n" +
    "  float w = q3(uT, u) * cap(u, uCap.x) * cap(1. - u, uCap.y) * (1. + uFlute.x*cos(f*uFlute.y + mix(uFlute.z, uFlute.w, u)));\n" +
    "  return bend(C(u) + (n*cos(f) + b*sin(f)) * w);\n" +
    "}\n" + SOLID_MAIN;
  // cloth: a strip hanging between two circles, with folds pushed out along the strip's own normal
  var CLOTH_VS = SOLID_HEAD +
    "uniform vec4 uFold; uniform float uTwist, uLocal;\n" +
    "vec3 P(vec2 q){\n" +
    "  float a = (q.x - .5)*uArc, v = q.y, r = q3(uR, v), y = q3(uY, v);\n" +
    "  vec2 m = normalize(vec2(q3(uR, v + .02) - q3(uR, v - .02), q3(uY, v + .02) - q3(uY, v - .02)));\n" +
    "  float k = (uLocal + a)*uFold.y, w = uFold.x * v * (cos(k + uFold.z) + .35*cos(k*.5 + 1.3 - uFold.z*.7)) + uFold.w;\n" +
    "  r += -m.y*w; y += m.x*w; a += uTheta + uTwist*v*v;\n" +
    "  return bend(vec3(cos(a)*r, y, sin(a)*r));\n" +
    "}\n" + SOLID_MAIN;
  var LATHE_VS = "#version 300 es\nprecision highp float;\n" +
    "in vec3 aPos, aNor; in vec2 aUV; uniform mat4 uVP; uniform vec4 uPlace; out vec3 vN, vW; out vec2 vUV; out float vSide;\n" +   // uPlace: yaw, y, scale xz
    "void main(){ float c = cos(uPlace.x), s = sin(uPlace.x); mat3 m = mat3(c, 0., s, 0., 1., 0., -s, 0., c);\n" +
    "  vec3 p = m * aPos; p.xz *= uPlace.z; p.y += uPlace.y; vN = m * aNor; vW = p; vUV = aUV; vSide = 0.; gl_Position = uVP * vec4(p, 1.); }";
  var SOLID_FS = "#version 300 es\nprecision highp float;\n" +
    "in vec3 vN, vW; in vec2 vUV; in float vSide; out vec4 o; uniform vec3 uEye, uLight, uSun, uSky, uGround;\n" +
    "vec3 shade(vec3 c, vec3 n, vec3 v, float soft, float gloss, float ao){\n" +
    "  float w = clamp((dot(n, uLight) + soft) / (1. + soft), 0., 1.);\n" +
    "  vec3 l = (mix(uGround, uSky, n.y*.5 + .5) + uSun*w) * ao;\n" +
    "  vec3 lit = pow(c, mix(vec3(1.4), vec3(1.), clamp(l, 0., 1.))) * l;\n" +                         // shadows keep the hue instead of going grey
    "  return lit + pow(max(dot(n, normalize(uLight + v)), 0.), 38.) * gloss * ao; }\n";
  var TUBE_FS = SOLID_FS +
    "uniform vec3 uColA, uColB; uniform vec4 uMix; uniform float uAO, uGloss;\n" +                      // uMix: share of B at start/end, twist of the split
    "void main(){ vec3 n = normalize(vN), v = normalize(uEye - vW);\n" +
    "  float k = mix(uMix.x, uMix.y, vUV.x)*2.6 - 1.3, f = cos(vUV.y*6.28318 + mix(uMix.z, uMix.w, vUV.x));\n" +
    "  vec3 c = mix(uColA, uColB, smoothstep(-.12, .12, f + k));\n" +
    "  float ao = 1. - uAO*(.4*smoothstep(-.1, -.95, vSide) + .28*smoothstep(.6, 1., vSide));\n" +
    "  o = vec4(shade(c, n, v, .7, uGloss, ao), 1.); }";
  var CLOTH_FS = SOLID_FS +
    "uniform sampler2D uTex, uLining; uniform vec4 uCrop; uniform float uUseLining, uHi; uniform vec3 uThread;\n" +
    "void main(){ vec3 n = -normalize(vN), v = normalize(uEye - vW); bool under = dot(n, v) < 0.; if (under) n = -n;\n" +
    "  vec2 st = vec2((vUV.x - .5)*mix(.72, 1., vUV.y)*uCrop.x + uCrop.z, vUV.y*uCrop.y + uCrop.w);\n" +
    "  vec3 c = texture(uTex, st).rgb, li = texture(uLining, vec2(1. - vUV.x, 1. - vUV.y)).rgb;\n" +
    "  if (under) c = uUseLining > .5 ? li : mix(c, vec3(dot(c, vec3(.33))), .35)*.86;\n" +              // wrong side of the cloth
    "  float edge = min(vUV.x, 1. - vUV.x), px = fwidth(vUV.x), py = fwidth(vUV.y);\n" +
    "  c *= mix(.62, 1., smoothstep(0., .035, edge));\n" +                                              // seam
    "  float dv = step(.45, fract(vUV.y*22.)), du = step(.45, fract(vUV.x*18.));\n" +
    "  float st1 = (1. - smoothstep(.006, .006 + px*1.5, abs(edge - .06))) * dv;\n" +
    "  float st2 = (1. - smoothstep(.007, .007 + py*1.5, abs(vUV.y - .95))) * du;\n" +
    "  float sel = 1. - smoothstep(.018, .018 + px*1.5, abs(edge - .06)); sel = max(sel, 1. - smoothstep(.022, .022 + py*1.5, abs(vUV.y - .93))); sel = max(sel, 1. - smoothstep(.022, .022 + py*1.5, abs(vUV.y - .22)));\n" +
    "  if (!under) { c = mix(c, uThread, max(st1, st2)*.85); c = mix(c, uThread, sel*uHi*step(.2, vUV.y)); }\n" +
    "  float ao = mix(.55, 1., smoothstep(0., .34, vUV.y)); if (under) { ao = mix(.62, 1.08, vUV.y); n.y = abs(n.y)*.5; n = normalize(n); }   // light bounced off the floor\n" +
    "  o = vec4(shade(c, n, v, .45, .03, ao), 1.); }";
  var LATHE_FS = SOLID_FS +
    "uniform sampler2D uTex; uniform float uFlat, uAlpha, uGloss;\n" +
    "void main(){ vec4 c = texture(uTex, vUV); if (uFlat > .5) { o = vec4(c.rgb*c.a, c.a)*uAlpha; return; }\n" +
    "  o = vec4(shade(c.rgb, normalize(vN), normalize(uEye - vW), .4, uGloss, 1.), 1.); }";
  var PICK_FS = "#version 300 es\nprecision highp float;\nin vec3 vN, vW; in vec2 vUV; in float vSide; uniform float uId; out vec4 o;\n" +
    "void main(){ o = vec4(uId / 255., 0., 0., 1.); }";

  // surface of revolution from [[radius, y], …], bottom to top; squash flattens it front to back.
  // Long pieces are cut up, or the texture would shear where the two ends differ in width; `round` runs a curve through the points
  function lathe(gl, prog, raw, squash, round) {
    var N = 64, data = [], idx = [], len = [0], pts = [raw[0]], i, j;
    for (i = 1; i < raw.length; i++) {
      var A = raw[i - 1], B = raw[i], O = raw[Math.max(i - 2, 0)], Z = raw[Math.min(i + 1, raw.length - 1)];
      var cuts = round ? 8 : Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / 0.12);
      for (j = 1; j <= cuts; j++) {
        var q = j / cuts;
        pts.push([0, 1].map(function (c) {                      // Catmull-Rom
          return round ? 0.5 * (2 * A[c] + (B[c] - O[c]) * q + (2 * O[c] - 5 * A[c] + 4 * B[c] - Z[c]) * q * q + (3 * A[c] - O[c] - 3 * B[c] + Z[c]) * q * q * q) : A[c] + (B[c] - A[c]) * q;
        }));
      }
    }
    for (i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    pts.forEach(function (p, r) {
      var a = pts[Math.max(r - 1, 0)], b = pts[Math.min(r + 1, pts.length - 1)], n = norm([b[1] - a[1], a[0] - b[0], 0]);
      for (j = 0; j <= N; j++) {
        var t = j / N * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), m = norm([c * n[0], n[1], s * n[0] / squash]);
        data.push(c * p[0], p[1], s * p[0] * squash, m[0], m[1], m[2], 1 - j / N, 1 - len[r] / len[len.length - 1]);
      }
    });
    for (i = 0; i < pts.length - 1; i++) for (j = 0; j < N; j++) {
      var k = i * (N + 1) + j;
      idx.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1);
    }
    var vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    [["aPos", 3, 0], ["aNor", 3, 12], ["aUV", 2, 24]].forEach(function (at) {
      var loc = gl.getAttribLocation(prog.p, at[0]);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, at[1], gl.FLOAT, false, 32, at[2]);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao: vao, count: idx.length };
  }

  function compile(gl, vs, fs) {
    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    var p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
    return { p: p, u: u };
  }
  function grid(gl, prog, nx, ny) { // (u,v) grid as indexed triangles
    var pos = [], idx = [];
    for (var y = 0; y <= ny; y++) for (var x = 0; x <= nx; x++) pos.push(x / nx, y / ny);
    for (y = 0; y < ny; y++) for (x = 0; x < nx; x++) {
      var a = y * (nx + 1) + x, b = a + 1, c = a + nx + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
    var vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog.p, "aUV"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao: vao, count: idx.length };
  }
  function canvasTexture(gl, cv, wrap) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap || gl.CLAMP_TO_EDGE);
    return t;
  }
  // 16:9 card: dark base, cover-cropped photo, thin UI chrome like a website screenshot
  function drawCard(img, label) {
    var cv = document.createElement("canvas"); cv.width = 1024; cv.height = 576;
    var c = cv.getContext("2d");
    c.fillStyle = "#0b0b12"; c.fillRect(0, 0, 1024, 576);
    if (img) {
      var s = Math.max(1024 / img.width, 576 / img.height), w = img.width * s, h = img.height * s;
      c.drawImage(img, (1024 - w) / 2, (576 - h) / 2, w, h);
    }
    c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(0, 0, 1024, 40);
    c.fillStyle = "#fff"; c.font = "600 18px Inter, Arial, sans-serif"; c.fillText(label || "", 24, 27);
    c.globalAlpha = .7; [880, 930, 980].forEach(function (x) { c.fillRect(x, 17, 26, 6); }); c.globalAlpha = 1;
    return cv;
  }
  // stand-in figure: long-coat silhouette with a soft red rim (swap with options.figure for a real cut-out PNG)
  function drawFigure() {
    var cv = document.createElement("canvas"); cv.width = 256; cv.height = 512;
    var c = cv.getContext("2d");
    c.translate(128, 0);
    c.shadowColor = "rgba(255,90,70,.55)"; c.shadowBlur = 10;
    c.fillStyle = "#140707";
    c.beginPath(); c.ellipse(0, 52, 22, 27, 0, 0, Math.PI * 2); c.fill();           // head
    c.beginPath(); c.moveTo(-14, 76); c.lineTo(14, 76); c.lineTo(46, 104); c.lineTo(56, 230); c.lineTo(46, 330);
    c.lineTo(-46, 330); c.lineTo(-56, 230); c.lineTo(-46, 104); c.closePath(); c.fill(); // coat
    c.beginPath(); c.moveTo(-48, 108); c.lineTo(-66, 240); c.lineTo(-54, 244); c.lineTo(-40, 140); c.fill();  // arms
    c.beginPath(); c.moveTo(48, 108); c.lineTo(66, 240); c.lineTo(54, 244); c.lineTo(40, 140); c.fill();
    c.fillRect(-30, 326, 22, 160); c.fillRect(8, 326, 22, 160);                    // legs
    c.fillRect(-36, 478, 30, 14); c.fillRect(6, 478, 30, 14);                      // shoes
    return cv;
  }

  function mount(root, options) {
    var o = Object.assign({
      images: [], labels: [],
      count: 13, rings: 3, radius: 4, radiusGrowth: 2, baseHeight: 1, heightStep: 2,
      panelWidth: 1.5 * 1.6,      // world units (original: 1.5 / maxDim · idlePanelScale 1.6)
      rotateSpeed: 0.1,           // idle ring speed factor
      wheelSensitivity: 0.0008,   // rad per wheel px
      touchSensitivity: 0.0006,   // rad per touch/drag px
      damping: 0.8,               // spin velocity kept per 60 fps frame
      burst: true, burstDuration: 3.5, burstTurns: 3, overshoot: 1.5, appearAt: 0.2,
      camera: { pos: [0, 7.4, 8.6], target: [0, 2.4, 0], fov: 60 }, // matched by eye to the original Blender camera
      floorColor: [0.86, 0.31, 0.27],
      figure: null, figureHeight: 1.9,
      gain: 1.1,
      input: true,                // wheel, touch and drag on the root spin the rings
      maxSpin: Infinity,          // rad per 60 fps frame
      onTap: null,                // (event) a press that did not become a drag
      onFrame: null,              // (dt, state) before every render
      layout: null,               // (panel) edits a panel's ring, angle, radius… once, on mount
      scene: "screens",           // or "solid": lit panels, no stars, floor, figure or glow
      place: null,                // solid: (panel, pose, state) the pose of every panel, every frame
      solids: [],                 // solid: turned props, { points, round, squash, texture, flat, gloss, yaw, y, scale, alpha }
      light: { dir: [-0.5, 0.75, 0.6], sun: [0.52, 0.5, 0.46], sky: [0.62, 0.63, 0.66], ground: [0.5, 0.45, 0.44] }
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches, solid = o.scene === "solid";

    var canvas = document.createElement("canvas");
    canvas.className = "st-canvas";
    root.appendChild(canvas);
    var gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: solid });
    if (!gl) { root.classList.add("st-noGL"); return { destroy: function () { canvas.remove(); } }; }

    var P, F, S, G, panelMesh, floorMesh, figMesh, starVao, stars = [];
    if (!solid) {
      P = compile(gl, PANEL_VS, PANEL_FS); F = compile(gl, FLOOR_VS, FLOOR_FS); S = compile(gl, STAR_VS, STAR_FS); G = compile(gl, FIG_VS, FIG_FS);
      panelMesh = grid(gl, P, 32, 1); floorMesh = grid(gl, F, 1, 1); figMesh = grid(gl, G, 1, 1);

      // stars on a big sphere around the scene
      for (var si = 0; si < 900; si++) {
        var th = noise(si * 1.7) * Math.PI * 2, ph = Math.acos(noise(si * 3.3) * 2 - 1), rr = 40 + noise(si * 5.1) * 20;
        stars.push(Math.sin(ph) * Math.cos(th) * rr, Math.abs(Math.cos(ph)) * rr * 0.9 - 6, Math.sin(ph) * Math.sin(th) * rr);
      }
      starVao = gl.createVertexArray(); gl.bindVertexArray(starVao);
      var sb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(stars), gl.STATIC_DRAW);
      var sl = gl.getAttribLocation(S.p, "aPos"); gl.enableVertexAttribArray(sl); gl.vertexAttribPointer(sl, 3, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
    }

    // ---------- layout (same seeded formulas as the original) ----------
    var ringSpins = [], panels = [];
    for (var l = 0; l < o.rings; l++) {
      var sign = l % 2 === 0 ? 1 : -1;
      ringSpins.push({
        speed: sign * (0.6 + noise(l * 17.3) * 0.8), swayAmp: 0.35 + noise(l * 23.1) * 0.5,
        swayFreq: 0.4 + noise(l * 31.7) * 0.5, phase: noise(l * 41.9) * Math.PI * 2, baseAngle: l * 0.35
      });
    }
    var perRing = new Array(o.rings).fill(0);
    for (var k = 0; k < o.count; k++) perRing[k % o.rings]++;
    var a = 0;
    for (l = 0; l < o.rings; l++) {
      for (var d = 0; d < perRing[l]; d++) {
        panels.push({
          ring: l, index: a,
          scale: 1 + (noise(a * 3.1) - 0.5) * 0.2,
          angle: d / perRing[l] * Math.PI * 2 + (noise(a * 12.9) - 0.5) * 0.15,
          radius: o.radius + l * o.radiusGrowth + (noise(a * 7.7) - 0.5) * 0.5,
          y: o.baseHeight + l * o.heightStep + (noise(a * 5.3) - 0.5) * 0.4,
          roll: (noise(a * 9.2) - 0.5) * 0.15,
          tex: null
        });
        a++;
      }
    }

    if (o.layout) panels.forEach(o.layout);

    // textures: placeholder first, photo when loaded
    if (!solid) {
      var blank = canvasTexture(gl, drawCard(null, ""));
      panels.forEach(function (p) { p.tex = blank; });
    }
    var imgs = [];
    o.images.forEach(function (src, i) {
      var im = new Image(); im.decoding = "async";
      im.onload = function () {
        if (!alive) return;
        var t = canvasTexture(gl, drawCard(im, o.labels[i] || ""));
        panels.forEach(function (p) { if (p.index % o.images.length === i) p.tex = t; });
      };
      im.src = src; imgs.push(im);
    });
    var figTex = solid ? null : canvasTexture(gl, drawFigure()), figAspect = 0.5;
    if (o.figure) {
      var fim = new Image();
      fim.onload = function () { if (!alive) return; figTex = canvasTexture(gl, fim); figAspect = fim.width / fim.height; };
      fim.src = o.figure;
    }

    // ---------- state ----------
    var alive = true, raf = 0, last = performance.now();
    var clock = 0, rotPhase = 0, spinOffset = 0, spinVel = 0;
    var burstT = o.burst && !reduced ? 0 : null;
    var idleRate = 1, idleGoal = 1;
    var W = 0, H = 0, dpr = 1, VP = null, right = [1, 0, 0];

    function resize() {
      dpr = Math.min(global.devicePixelRatio || 1, 2);
      W = root.clientWidth; H = root.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      aim();
    }
    function aim() {
      var aspect = W / H, cam = o.camera;
      if (solid) {                                              // framed by the page: no pull-back, optional tilt and shift (NDC)
        var sh = cam.shift || [0, 0], lens = perspective(cam.fov * Math.PI / 180, aspect, 0.1, 200);
        lens[8] = -sh[0]; lens[9] = -sh[1];
        VP = mul(lens, lookAt(cam.pos, cam.target, cam.up || [0, 1, 0]));
        return;
      }
      // portrait: pull the camera back so the widest ring still fits
      var back = aspect < 1 ? 1 + (1 - aspect) * 0.9 : 1;
      var pos = [cam.pos[0] * back, cam.pos[1] * back, cam.pos[2] * back];
      var view = lookAt(pos, cam.target, [0, 1, 0]);
      VP = mul(perspective(cam.fov * Math.PI / 180, aspect, 0.1, 200), view);
      right = [view[0], view[4], view[8]];
    }

    // ---------- input: wheel / touch / drag all feed the spin velocity ----------
    function push(v) { spinVel = Math.min(Math.max(spinVel + v, -o.maxSpin), o.maxSpin); }
    function onWheel(e) {
      e.preventDefault();
      var dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 100 : e.deltaY;
      push(dy * o.wheelSensitivity);
    }
    var drag = null;
    function onDown(e) { drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false }; root.setPointerCapture && root.setPointerCapture(e.pointerId); root.classList.add("is-dragging"); }
    function onMove(e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
      push((Math.abs(dx) > Math.abs(dy) ? -dx : dy) * o.touchSensitivity);
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) drag.moved = true;
    }
    function onUp(e) {
      var tap = drag && !drag.moved && e.type === "pointerup";
      drag = null; root.classList.remove("is-dragging");
      if (tap && o.onTap) o.onTap(e);
    }
    if (o.input) {
      root.addEventListener("wheel", onWheel, { passive: false });
      root.addEventListener("pointerdown", onDown);
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerup", onUp);
      root.addEventListener("pointercancel", onUp);
    }
    global.addEventListener("resize", resize);

    function frame(now) {
      if (!alive) return;
      var dt = Math.min(Math.max(now - last, 0) / 1000, 0.1); last = now;   // the first frame's stamp can be older than the mount
      var f = dt * 60;
      if (idleRate !== idleGoal) {
        idleRate += (idleGoal - idleRate) * (1 - Math.exp(-3 * dt));
        if (Math.abs(idleGoal - idleRate) < 0.001) idleRate = idleGoal;
      }
      if (!reduced) { clock += dt * idleRate; rotPhase += dt * idleRate; }
      if (Math.abs(spinVel) > 1e-5) {
        spinOffset += spinVel * f;
        spinVel *= Math.pow(o.damping, f);
        if (Math.abs(spinVel) < 1e-5) spinVel = 0;
      }
      if (burstT !== null) { burstT += dt; if (burstT >= o.burstDuration) burstT = null; }
      if (solid) drawSolid(dt); else { if (o.onFrame) o.onFrame(dt, state()); draw(); }
      raf = requestAnimationFrame(frame);
    }

    // ring angles and the intro burst (original updatePanels), shared by both scenes
    function rings() {
      var g = burstT === null ? 1 : Math.min(burstT / o.burstDuration, 1);
      var eg = easeOutCubic(g);
      var m = eg + o.overshoot * Math.sin(Math.PI * g), pS = smootherstep(0.6, 1, g), M = burstT === null ? 1 : m * (1 - pS) + pS;
      var appear = burstT === null ? 1 : (o.appearAt > 0 ? Math.min(g / o.appearAt, 1) : 1);
      var burstSpin = burstT === null ? 0 : Math.round(o.burstTurns) * Math.PI * 2 * eg;
      var ringAngle = ringSpins.map(function (rs) {
        var sway = (easeInOutSine((Math.sin(clock * rs.swayFreq + rs.phase) + 1) / 2) - 0.5) * 2 * rs.swayAmp;
        var sgn = Math.sign(rs.speed) || 1;
        return rs.baseAngle + rotPhase * rs.speed * o.rotateSpeed + sway + (burstT === null ? 0 : burstSpin * sgn);
      });
      return { grow: M, rise: burstT === null ? 1 : eg, appear: appear, angles: ringAngle };
    }

    function draw() {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      // stars
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(S.p); gl.uniformMatrix4fv(S.u.uVP, false, VP); gl.uniform1f(S.u.uPx, 1.3 * dpr);
      gl.bindVertexArray(starVao); gl.drawArrays(gl.POINTS, 0, stars.length / 3);

      // floor
      gl.useProgram(F.p); gl.uniformMatrix4fv(F.u.uVP, false, VP);
      gl.uniform1f(F.u.uSize, 9); gl.uniform3fv(F.u.uColor, o.floorColor);
      gl.bindVertexArray(floorMesh.vao); gl.drawElements(gl.TRIANGLES, floorMesh.count, gl.UNSIGNED_SHORT, 0);

      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);

      // figure (billboard around the y axis)
      gl.useProgram(G.p); gl.uniformMatrix4fv(G.u.uVP, false, VP);
      var r = norm([right[0], 0, right[2]]);
      gl.uniform3fv(G.u.uRight, r); gl.uniform1f(G.u.uH, o.figureHeight); gl.uniform1f(G.u.uW, o.figureHeight * figAspect);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, figTex); gl.uniform1i(G.u.uTex, 0);
      gl.bindVertexArray(figMesh.vao); gl.drawElements(gl.TRIANGLES, figMesh.count, gl.UNSIGNED_SHORT, 0);

      var m = rings(), M = m.grow, eg = m.rise, appear = m.appear, ringAngle = m.angles;

      gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, VP);
      gl.uniform1f(P.u.uW, o.panelWidth); gl.uniform1f(P.u.uH, o.panelWidth * 9 / 16);
      gl.uniform1f(P.u.uGain, o.gain); gl.uniform2f(P.u.uAspect, 16 / 9, 1);
      gl.activeTexture(gl.TEXTURE0); gl.uniform1i(P.u.uTex, 0);
      gl.bindVertexArray(panelMesh.vao);

      // depth-sorted (far → near) so the halos blend correctly
      var cam = o.camera.pos;
      var list = panels.map(function (p) {
        var z = p.ring % 2 === 0 ? 1 : -1;
        var th = p.angle + ringAngle[p.ring] + spinOffset * z;
        var rp = p.radius * M, y = burstT === null ? p.y : p.y * eg;
        var x = Math.cos(th) * rp, zz = Math.sin(th) * rp;
        return { p: p, th: th, rp: rp, y: y, dist: Math.hypot(x - cam[0], y - cam[1], zz - cam[2]) };
      }).sort(function (A, B) { return B.dist - A.dist; });

      list.forEach(function (it) {
        var p = it.p;
        gl.uniform1f(P.u.uR, p.radius); gl.uniform1f(P.u.uRpos, it.rp); gl.uniform1f(P.u.uTheta, it.th);
        gl.uniform1f(P.u.uY, it.y); gl.uniform1f(P.u.uRoll, p.roll); gl.uniform1f(P.u.uScale, p.scale * appear);
        gl.uniform1f(P.u.uAlpha, appear);
        // halo: additive, no depth write
        gl.depthMask(false); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.uniform1f(P.u.uHalo, 0.55); gl.uniform1f(P.u.uPad, 0.16);
        gl.drawElements(gl.TRIANGLES, panelMesh.count, gl.UNSIGNED_SHORT, 0);
        // panel
        gl.depthMask(true); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform1f(P.u.uHalo, 0); gl.uniform1f(P.u.uPad, 0);
        gl.bindTexture(gl.TEXTURE_2D, p.tex);
        gl.drawElements(gl.TRIANGLES, panelMesh.count, gl.UNSIGNED_SHORT, 0);
      });
    }

    // ---------- solid scene ----------
    var T, C, L, K = null, tubeMesh, plainMesh, clothMesh, props = [], pickBuffer = null;
    if (solid) {
      T = compile(gl, TUBE_VS, TUBE_FS); C = compile(gl, CLOTH_VS, CLOTH_FS); L = compile(gl, LATHE_VS, LATHE_FS);
      tubeMesh = grid(gl, T, 26, 84); plainMesh = grid(gl, T, 10, 10);   // flutes need many points round the rope, crumbs do not
      clothMesh = grid(gl, C, 22, 16);
      props = o.solids.map(function (d) { return Object.assign({ squash: 1, flat: false, gloss: 0, yaw: 0, y: 0, scale: 1, alpha: 1 }, d, { mesh: lathe(gl, L, d.points, d.squash || 1, d.round), tex: canvasTexture(gl, d.texture, d.flat ? 0 : gl.REPEAT) }); });
      panels.forEach(function (p) { p.pose = newPose(); });
    }
    // every field a panel can be drawn with; place() overwrites what it needs
    function newPose() {
      return {
        kind: "tube", hide: false, th: 0, arc: 0.5, R: [1, 1, 1], Y: [0, 0, 0], T: [0.2, 0.2, 0.2], bend: [0, 0, 0, 0], bendDir: 1,
        cap: [1, 1, 0.3], flute: [0, 6, 0, 0], colA: [1, 1, 1], colB: [1, 1, 1], mix: [0, 0, 0, 0], ao: 0, gloss: 0.3,
        fold: [0, 12, 0, 0], twist: 0, local: 0, tex: null, crop: [1, 1, 0, 0], lining: null, hi: 0
      };
    }
    function eachPose(m, S, fn) {
      panels.forEach(function (p) {
        var q = p.pose;
        q.th = p.angle + m.angles[p.ring] + spinOffset * (p.ring % 2 === 0 ? 1 : -1);
        q.radius = p.radius * m.grow; q.y = p.y * m.rise;
        if (o.place) o.place(p, q, S);
        if (!q.hide) fn(p, q);
      });
    }
    function sendPose(u, q) {
      gl.uniform1f(u.uTheta, q.th); gl.uniform1f(u.uArc, q.arc);
      gl.uniform3fv(u.uR, q.R); gl.uniform3fv(u.uY, q.Y);
      gl.uniform4fv(u.uBend, q.bend); gl.uniform1f(u.uBendDir, q.bendDir);
      if (q.kind === "tube") { gl.uniform3fv(u.uT, q.T); gl.uniform3fv(u.uCap, q.cap); gl.uniform4fv(u.uFlute, q.flute); }
      else { gl.uniform4fv(u.uFold, q.fold); gl.uniform1f(u.uTwist, q.twist); gl.uniform1f(u.uLocal, q.local); }
    }
    function useSolid(prog) {
      var l = o.light;
      gl.useProgram(prog.p); gl.uniformMatrix4fv(prog.u.uVP, false, VP);
      gl.uniform3fv(prog.u.uEye, o.camera.pos); gl.uniform3fv(prog.u.uLight, norm(l.dir));
      gl.uniform3fv(prog.u.uSun, l.sun); gl.uniform3fv(prog.u.uSky, l.sky); gl.uniform3fv(prog.u.uGround, l.ground);
    }
    function drawSolid(dt) {
      var m = rings(), S = state(), cloth = [], tube = [];
      S.dt = dt; S.grow = m.grow; S.rise = m.rise; S.appear = m.appear;
      if (o.onFrame) o.onFrame(dt, S);
      eachPose(m, S, function (p, q) { (q.kind === "tube" ? tube : cloth).push(q); });
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.activeTexture(gl.TEXTURE0);

      useSolid(L); gl.uniform1i(L.u.uTex, 0);
      props.forEach(function (d) {
        if (!d.alpha) return;
        gl.depthMask(!d.flat);
        gl.uniform4f(L.u.uPlace, d.yaw, d.y, d.scale, 0); gl.uniform1f(L.u.uFlat, d.flat ? 1 : 0);
        gl.uniform1f(L.u.uAlpha, d.alpha); gl.uniform1f(L.u.uGloss, d.gloss);
        gl.bindTexture(gl.TEXTURE_2D, d.tex); gl.bindVertexArray(d.mesh.vao);
        gl.drawElements(gl.TRIANGLES, d.mesh.count, gl.UNSIGNED_SHORT, 0);
      });
      gl.depthMask(true);

      if (tube.length) {
        useSolid(T);
        tube.forEach(function (q) {
          var mesh = q.flute[0] ? tubeMesh : plainMesh;
          gl.bindVertexArray(mesh.vao);
          sendPose(T.u, q);
          gl.uniform3fv(T.u.uColA, q.colA); gl.uniform3fv(T.u.uColB, q.colB); gl.uniform4fv(T.u.uMix, q.mix);
          gl.uniform1f(T.u.uAO, q.ao); gl.uniform1f(T.u.uGloss, q.gloss);
          gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
        });
      }
      if (cloth.length) {
        useSolid(C); gl.bindVertexArray(clothMesh.vao);
        gl.uniform1i(C.u.uTex, 0); gl.uniform1i(C.u.uLining, 1); gl.uniform3fv(C.u.uThread, o.thread || [0.71, 0.33, 0.18]);
        cloth.forEach(function (q) {
          if (!q.tex) return;                                   // its cloth is still loading
          sendPose(C.u, q);
          gl.uniform4fv(C.u.uCrop, q.crop); gl.uniform1f(C.u.uHi, q.hi); gl.uniform1f(C.u.uUseLining, q.lining ? 1 : 0);
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, q.lining || q.tex);
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, q.tex);
          gl.drawElements(gl.TRIANGLES, clothMesh.count, gl.UNSIGNED_SHORT, 0);
        });
      }
    }
    // which cloth panel is under a point? The one pixel is drawn again with panel numbers as colours, so folds and
    // overlaps are exact and no geometry is repeated on the CPU
    function pick(clientX, clientY) {
      if (!solid) return null;
      var box = canvas.getBoundingClientRect(), x = (clientX - box.left) / W * 2 - 1, y = 1 - (clientY - box.top) / H * 2, zoom = VP.slice();
      for (var c = 0; c < 4; c++) { zoom[c * 4] = (VP[c * 4] - x * VP[c * 4 + 3]) * W; zoom[c * 4 + 1] = (VP[c * 4 + 1] - y * VP[c * 4 + 3]) * H; }
      if (!K) {
        K = compile(gl, CLOTH_VS, PICK_FS); pickBuffer = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, pickBuffer);
        [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT16, gl.DEPTH_ATTACHMENT]].forEach(function (b) {
          var rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
          gl.renderbufferStorage(gl.RENDERBUFFER, b[0], 1, 1); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, b[1], gl.RENDERBUFFER, rb);
        });
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, pickBuffer); gl.viewport(0, 0, 1, 1);
      gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(K.p); gl.uniformMatrix4fv(K.u.uVP, false, zoom); gl.bindVertexArray(clothMesh.vao);
      panels.forEach(function (p, i) {
        if (p.pose.kind !== "cloth" || p.pose.hide) return;
        sendPose(K.u, p.pose); gl.uniform1f(K.u.uId, i + 1);
        gl.drawElements(gl.TRIANGLES, clothMesh.count, gl.UNSIGNED_SHORT, 0);
      });
      var px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return panels[px[0] - 1] || null;
    }
    function state() { return { spinOffset: spinOffset, spinVel: spinVel, clock: clock, burst: burstT, reduced: reduced }; }

    resize();
    raf = requestAnimationFrame(frame);

    return {
      panels: panels, solids: props,
      spin: push,
      turn: function (rad) { spinOffset += rad; },              // rigid, no inertia
      idle: function (rate) { idleGoal = rate; },               // 1 = normal drift and sway, 0 = eases to a stop
      add: function (p) { p.pose = newPose(); panels.push(p); return p; },
      remove: function (p) { var i = panels.indexOf(p); if (i > -1) panels.splice(i, 1); },
      texture: function (source, repeat) { return canvasTexture(gl, source, repeat ? gl.MIRRORED_REPEAT : 0); },
      camera: function (cam) { Object.assign(o.camera, cam); aim(); },
      project: function (p) {                                   // world point → px in the root
        var w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
        return [((VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12]) / w + 1) / 2 * W, (1 - (VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13]) / w) / 2 * H];
      },
      pick: pick,
      replay: function () { if (!reduced) burstT = 0; },
      state: state,
      destroy: function () {
        alive = false; cancelAnimationFrame(raf);
        root.removeEventListener("wheel", onWheel);
        root.removeEventListener("pointerdown", onDown);
        root.removeEventListener("pointermove", onMove);
        root.removeEventListener("pointerup", onUp);
        root.removeEventListener("pointercancel", onUp);
        global.removeEventListener("resize", resize);
        canvas.remove();
        var lose = gl.getExtension("WEBGL_lose_context");       // gives every GL object back at once
        if (lose) lose.loseContext();
      }
    };
  }

  global.ScreenTornado = { mount: mount };
})(window);
