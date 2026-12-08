/*
 * Screen Tornado — curved screens orbiting a figure in counter-rotating rings; scroll spins them into a tornado.
 * Rebuilt (WebGL2, no library) from the home scene of yuusuke.work (three.js).
 *
 *   ScreenTornado.mount(root, options) → { destroy, spin(v), replay() }
 *
 * Layout (original constants):
 *   13 panels split round-robin over 3 rings. Ring l: radius 4 + 2l, height 1 + 2l (wider & higher = funnel).
 *   Panel: angle d/n·2π ± noise, radius ±0.25, y ±0.2, roll ±0.075 rad, size 1.5·1.6 units wide, 16:9.
 * Motion:
 *   ring angle = base(0.35·l) + clock·speed_l·0.1 + sway_l(t)   (speed_l = ±(0.6..1.4), sign alternates per ring)
 *   panel angle = idle + ring angle + spinOffset·(ring even ? +1 : −1)   ← scroll spins rings against each other
 *   wheel: spinVelocity += deltaY·0.0008;  spinOffset += v;  v *= 0.8 per frame
 *   intro burst 3.5 s: panels fly out from the center (easeOutCubic + 1.5·sin(πg) overshoot) turning 3 times.
 */
(function (global) {
  "use strict";

  var reducedMQ = global.matchMedia("(prefers-reduced-motion: reduce)");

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
  function canvasTexture(gl, cv) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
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
      gain: 1.1
    }, options);
    var reduced = reducedMQ.matches;

    var canvas = document.createElement("canvas");
    canvas.className = "st-canvas";
    root.appendChild(canvas);
    var gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: false });
    if (!gl) { root.classList.add("st-noGL"); return { destroy: function () { canvas.remove(); } }; }

    var P = compile(gl, PANEL_VS, PANEL_FS), F = compile(gl, FLOOR_VS, FLOOR_FS),
      S = compile(gl, STAR_VS, STAR_FS), G = compile(gl, FIG_VS, FIG_FS);
    var panelMesh = grid(gl, P, 32, 1), floorMesh = grid(gl, F, 1, 1), figMesh = grid(gl, G, 1, 1);

    // stars on a big sphere around the scene
    var stars = [];
    for (var si = 0; si < 900; si++) {
      var th = noise(si * 1.7) * Math.PI * 2, ph = Math.acos(noise(si * 3.3) * 2 - 1), rr = 40 + noise(si * 5.1) * 20;
      stars.push(Math.sin(ph) * Math.cos(th) * rr, Math.abs(Math.cos(ph)) * rr * 0.9 - 6, Math.sin(ph) * Math.sin(th) * rr);
    }
    var starVao = gl.createVertexArray(); gl.bindVertexArray(starVao);
    var sb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(stars), gl.STATIC_DRAW);
    var sl = gl.getAttribLocation(S.p, "aPos"); gl.enableVertexAttribArray(sl); gl.vertexAttribPointer(sl, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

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

    // textures: placeholder first, photo when loaded
    var blank = canvasTexture(gl, drawCard(null, ""));
    panels.forEach(function (p) { p.tex = blank; });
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
    var figTex = canvasTexture(gl, drawFigure()), figAspect = 0.5;
    if (o.figure) {
      var fim = new Image();
      fim.onload = function () { if (!alive) return; figTex = canvasTexture(gl, fim); figAspect = fim.width / fim.height; };
      fim.src = o.figure;
    }

    // ---------- state ----------
    var alive = true, raf = 0, last = performance.now();
    var clock = 0, rotPhase = 0, spinOffset = 0, spinVel = 0;
    var burstT = o.burst && !reduced ? 0 : null;
    var W = 0, H = 0, dpr = 1, VP = null, right = [1, 0, 0];

    function resize() {
      dpr = Math.min(global.devicePixelRatio || 1, 2);
      W = root.clientWidth; H = root.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      var aspect = W / H, cam = o.camera;
      // portrait: pull the camera back so the widest ring still fits
      var back = aspect < 1 ? 1 + (1 - aspect) * 0.9 : 1;
      var pos = [cam.pos[0] * back, cam.pos[1] * back, cam.pos[2] * back];
      var view = lookAt(pos, cam.target, [0, 1, 0]);
      VP = mul(perspective(cam.fov * Math.PI / 180, aspect, 0.1, 200), view);
      right = [view[0], view[4], view[8]];
    }

    // ---------- input: wheel / touch / drag all feed the spin velocity ----------
    function onWheel(e) {
      e.preventDefault();
      var dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 100 : e.deltaY;
      spinVel += dy * o.wheelSensitivity;
    }
    var drag = null;
    function onDown(e) { drag = { x: e.clientX, y: e.clientY }; root.setPointerCapture && root.setPointerCapture(e.pointerId); root.classList.add("is-dragging"); }
    function onMove(e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
      spinVel += (Math.abs(dx) > Math.abs(dy) ? -dx : dy) * o.touchSensitivity;
    }
    function onUp() { drag = null; root.classList.remove("is-dragging"); }
    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onUp);
    global.addEventListener("resize", resize);

    function frame(now) {
      if (!alive) return;
      var dt = Math.min((now - last) / 1000, 0.1); last = now;
      var f = dt * 60;
      if (!reduced) { clock += dt; rotPhase += dt; }
      if (Math.abs(spinVel) > 1e-5) {
        spinOffset += spinVel * f;
        spinVel *= Math.pow(o.damping, f);
        if (Math.abs(spinVel) < 1e-5) spinVel = 0;
      }
      if (burstT !== null) { burstT += dt; if (burstT >= o.burstDuration) burstT = null; }
      draw();
      raf = requestAnimationFrame(frame);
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

      // ring angles (original updatePanels)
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

    resize();
    raf = requestAnimationFrame(frame);

    return {
      spin: function (v) { spinVel += v; },
      replay: function () { if (!reduced) burstT = 0; },
      state: function () { return { spinOffset: spinOffset, spinVel: spinVel, clock: clock, burst: burstT }; },
      destroy: function () {
        alive = false; cancelAnimationFrame(raf);
        root.removeEventListener("wheel", onWheel);
        root.removeEventListener("pointerdown", onDown);
        root.removeEventListener("pointermove", onMove);
        root.removeEventListener("pointerup", onUp);
        root.removeEventListener("pointercancel", onUp);
        global.removeEventListener("resize", resize);
        canvas.remove();
      }
    };
  }

  global.ScreenTornado = { mount: mount };
})(window);
