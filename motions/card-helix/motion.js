/*
 * Card Helix
 * Playing cards bent around a cylinder, arranged along a helix path and rotating continuously (ebuka.marketing).
 *   position of the n-th card from the center:  angle = −n · 2π/cardsPerTurn,  y = n · verticalSpacing
 *   x = sin(angle)·R,  z = cos(angle)·R,  rotY = angle
 *   a = (1 − cos angle)/2  (0 = frontmost, 1 = backmost) → shear, blur (mip bias), dim
 * Rewritten with raw WebGL2 (the original uses three.js). Card faces are drawn on a 2D canvas,
 * or use an image (items[].src option). The card back = a separate image/ornament.
 *
 * options.face / options.backFace replace the built-in playing-card drawing, so one engine can carry any
 * card language (receipts, hang tags, tickets…) — see variants.js.
 *
 * CardHelix.mount(root, options) → { destroy }
 */
(function (global) {
  "use strict";

  var VERT = [
    "#version 300 es",
    "in vec3 aPos; in vec2 aUv;",
    "uniform mat4 uProj, uView, uModel; uniform float uShear;",
    "out vec2 vUv;",
    "void main(){ vUv = aUv; vec3 p = aPos; p.y += uShear * p.x; gl_Position = uProj * uView * uModel * vec4(p, 1.0); }"
  ].join("\n");

  var FRAG = [
    "#version 300 es",
    "precision highp float;",
    "uniform sampler2D uFront, uBack; uniform float uBlur, uDim, uOpacity, uGray;",
    "in vec2 vUv; out vec4 o;",
    "void main(){",
    "  vec4 c = gl_FrontFacing ? texture(uFront, vUv, uBlur) : texture(uBack, vec2(1.0 - vUv.x, vUv.y), uBlur);",
    "  float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));",
    "  c.rgb = mix(c.rgb, vec3(l), uGray) * uDim;",
    "  o = c * uOpacity;",                                   // premultiplied texture
    "}"
  ].join("\n");

  var TEX_W = 400, PAD = 64;                     // card face width in the texture + transparent margin (room for blur)

  var DEFAULTS = {
    items: [],              // [{ label, suit, src? }]
    back: null,             // back-side image url; null = ornament drawn in code
    repeat: 4,              // list repeated so the helix is full
    speed: 0.5,             // cards per second
    direction: "down",
    radius: 300,
    cardWidth: 200,
    cardHeight: 280,
    verticalSpacing: 80,
    perspective: 4000,
    cardsPerTurn: 9,
    rotation: 0,
    cardTilt: 25,           // tilt in degrees at the back
    centerScale: 0.9,
    edgeFade: 0.5,
    edgeBlur: 10,
    depthDim: 0.5,
    grayscale: 0,
    viewHeight: null,       // null = container height
    drag: true,             // drag to rotate (extra; the original is automatic only)
    colors: { card: "#141414", gold: "#c9a64b", ink: "#e7cf8a" },
    font: "'DM Serif Display', Georgia, serif",
    fonts: null,            // extra font strings to wait for before drawing, e.g. ["700 40px 'Space Mono'"]
    face: null,             // custom face drawer: function (ctx, w, h, item, options); w×h = texture px, PAD margin outside
    backFace: null,         // custom back drawer: function (ctx, w, h, options)
    texScale: 1,            // texture pixels per face unit; 2 keeps photos sharp on large cards (face code still works in 400 wide)
    snap: false,            // when the helix is at rest (speed 0, not dragged) it settles on the nearest card
    onFront: null           // function(itemIndex) when the card at the front changes
  };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wrap(v, m) { return ((v % m) + m) % m; }
  function smooth(a, b, v) { var t = clamp((v - a) / (b - a || 1), 0, 1); return t * t * (3 - 2 * t); }

  /* ---------- small matrices (column-major) ---------- */
  function perspective(fovy, asp, n, f) {
    var t = 1 / Math.tan(fovy / 2), nf = 1 / (n - f);
    return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]);
  }
  function model(x, y, z, ry, s) {
    var c = Math.cos(ry), sn = Math.sin(ry);
    return new Float32Array([c * s, 0, -sn * s, 0, 0, s, 0, 0, sn * s, 0, c * s, 0, x, y, z, 1]);
  }

  /* ---------- card faces & backs drawn on canvas ---------- */
  function cardCanvas(h, draw, k) {
    var cv = document.createElement("canvas");
    k = k || 1; cv.width = (TEX_W + PAD * 2) * k; cv.height = (h + PAD * 2) * k;
    var g = cv.getContext("2d");
    g.scale(k, k);
    g.translate(PAD, PAD);
    draw(g, TEX_W, h);
    return cv;
  }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }

  function drawFace(o, item) {
    if (typeof o.face === "function") return function (g, w, h) { o.face(g, w, h, item, o); };
    return function (g, w, h) {
      var C = o.colors;
      roundRect(g, 0, 0, w, h, 10); g.fillStyle = C.card; g.fill();
      g.lineWidth = 7; g.strokeStyle = C.gold; roundRect(g, 3.5, 3.5, w - 7, h - 7, 8); g.stroke();
      g.fillStyle = C.gold; g.textAlign = "center"; g.textBaseline = "middle";
      var suit = item.suit || "♠";
      // corner index
      g.font = "34px " + o.font; g.fillText("A", 34, 44); g.font = "26px serif"; g.fillText(suit, 34, 78);
      g.save(); g.translate(w - 34, h - 44); g.rotate(Math.PI);
      g.font = "34px " + o.font; g.fillText("A", 0, 0); g.font = "26px serif"; g.fillText(suit, 0, -34); g.restore();
      if (item.image) {
        var iw = w * 0.62, ih = iw * item.image.height / item.image.width;
        g.drawImage(item.image, (w - iw) / 2, (h - ih) / 2, iw, ih);
      } else {
        // brand label in the center, split per word
        var words = String(item.label || "").split(" ");
        var size = words.length > 1 ? 46 : 54;
        g.font = size + "px " + o.font; g.fillStyle = C.ink;
        words.forEach(function (wd, i) { g.fillText(wd, w / 2, h / 2 + (i - (words.length - 1) / 2) * size * 1.05); });
        g.fillStyle = C.gold; g.fillRect(w / 2 - 22, h / 2 + words.length * size * 0.6 + 6, 44, 3);
      }
    };
  }
  function drawBack(o) {
    if (typeof o.backFace === "function") return function (g, w, h) { o.backFace(g, w, h, o); };
    return function (g, w, h) {
      var C = o.colors;
      roundRect(g, 0, 0, w, h, 10); g.fillStyle = C.card; g.fill();
      g.save(); roundRect(g, 18, 18, w - 36, h - 36, 6); g.clip();
      g.strokeStyle = C.gold; g.globalAlpha = 0.55; g.lineWidth = 1.5;
      for (var i = -h; i < w + h; i += 22) {                 // diamond lattice
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke();
        g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke();
      }
      g.restore();
      g.globalAlpha = 1; g.lineWidth = 6; g.strokeStyle = C.gold; roundRect(g, 3, 3, w - 6, h - 6, 8); g.stroke();
      g.lineWidth = 2; roundRect(g, 18, 18, w - 36, h - 36, 6); g.stroke();
      g.beginPath(); g.arc(w / 2, h / 2, 52, 0, Math.PI * 2); g.fillStyle = C.card; g.fill(); g.lineWidth = 3; g.stroke();
      g.fillStyle = C.gold; g.font = "64px " + o.font; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("S", w / 2, h / 2 + 4);
    };
  }

  /* ---------- geometry: 64-segment plane bent onto a cylinder ---------- */
  function bentPlane(w, h, R) {
    var seg = 64, pos = [], uv = [], idx = [];
    for (var i = 0; i <= seg; i++) {
      var u = i / seg, x = (u - 0.5) * w, t = x / R;
      [0, 1].forEach(function (j) {
        pos.push(Math.sin(t) * R, (j - 0.5) * h, Math.cos(t) * R - R);
        uv.push(u, j);
      });
    }
    for (i = 0; i < seg; i++) { var a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }   // CCW from the front → front face points at the camera
    return { pos: new Float32Array(pos), uv: new Float32Array(uv), idx: new Uint16Array(idx) };
  }

  function mount(root, options) {
    var o = Object.assign({}, DEFAULTS, options);
    o.colors = Object.assign({}, DEFAULTS.colors, options && options.colors);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)");
    var win = root.ownerDocument.defaultView || global;

    root.classList.add("ch");
    var canvas = document.createElement("canvas"); canvas.className = "ch__canvas"; root.appendChild(canvas);
    var sr = document.createElement("ul"); sr.className = "ch__sr"; sr.setAttribute("aria-label", "Rotating card gallery");
    o.items.forEach(function (it) { var li = document.createElement("li"); li.textContent = it.alt || it.label || ""; sr.appendChild(li); });
    root.appendChild(sr);

    var gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) { root.classList.add("ch--nogl"); return { destroy: function () {} }; }

    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);
    var U = {};
    ["uProj", "uView", "uModel", "uShear", "uFront", "uBack", "uBlur", "uDim", "uOpacity", "uGray"].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    gl.uniform1i(U.uFront, 0); gl.uniform1i(U.uBack, 1);

    // geometry sized to include the texture margin
    var F = o.cardWidth / TEX_W;
    var geo = bentPlane(o.cardWidth + PAD * 2 * F, o.cardHeight + PAD * 2 * F, o.radius);
    var vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    function attr(name, data, size) {
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      var l = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0);
    }
    attr("aPos", geo.pos, 3); attr("aUv", geo.uv, 2);
    var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.idx, gl.STATIC_DRAW);

    gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    function texture(cv) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      gl.generateMipmap(gl.TEXTURE_2D);                       // mipmap = blur source (bias)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var an = gl.getExtension("EXT_texture_filter_anisotropic");
      if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      return t;
    }
    function load(src) { return new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = src; }); }

    var texH = Math.round(TEX_W * o.cardHeight / o.cardWidth);
    var backTex = null, faces = [], dead = false, lateT = 0;
    var fontList = ["54px " + o.font].concat(o.fonts || []);
    var fontsReady = (document.fonts && document.fonts.load)
      ? Promise.all(fontList.map(function (f) { return document.fonts.load(f).catch(function () {}); }))
      : Promise.resolve();
    fontsReady.then(function () {
      if (dead) return;
      var backP = o.back ? load(o.back).then(function (img) {
        return texture(cardCanvas(texH, function (g, w, h) { roundRect(g, 0, 0, w, h, 10); g.save(); g.clip(); g.drawImage(img, 0, 0, w, h); g.restore(); }, o.texScale));
      }) : Promise.resolve(texture(cardCanvas(texH, drawBack(o), o.texScale)));
      backP.then(function (t) { if (!dead) backTex = t; });
      // photos first (a failed or slow one is skipped after 5 s), then every face at once: no card shows up empty or late
      var late = new Promise(function (r) { lateT = setTimeout(r, 5000); });
      Promise.all(o.items.map(function (it) {
        return it.src ? Promise.race([load(it.src).catch(function () {}), late]).then(function (img) { return Object.assign({}, it, { image: img }); }) : it;
      }).concat(backP)).then(function (all) {
        clearTimeout(lateT); if (dead) return;
        o.items.forEach(function (_, i) { faces[i] = texture(cardCanvas(texH, drawFace(o, all[i]), o.texScale)); });
        root.classList.add("ch--ready");
      });
    });

    var cards = [];
    for (var r = 0; r < Math.max(o.repeat, 1); r++) o.items.forEach(function (_, i) { cards.push({ face: i }); });

    /* ---------- sizing ---------- */
    var M = {};
    function resize() {
      var rc = root.getBoundingClientRect();
      M.w = Math.max(rc.width, 1); M.h = Math.max(rc.height, 1);
      var dpr = Math.min(win.devicePixelRatio || 1, 2);
      canvas.width = Math.round(M.w * dpr); canvas.height = Math.round(M.h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      var vh = o.viewHeight || M.h;
      M.proj = perspective(2 * Math.atan(vh / 2 / o.perspective), M.w / M.h, 1, 20000);
      M.view = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -o.perspective, 1]);
    }

    /* ---------- drag to rotate ---------- */
    var dragV = 0, down = false, lastY = 0, lastT = 0;
    function onDown(e) { if (!o.drag) return; down = true; lastY = e.clientY; lastT = performance.now(); root.classList.add("is-dragging"); }
    function onMove(e) {
      if (!down) return;
      var now = performance.now(), dy = e.clientY - lastY, dt = Math.max(now - lastT, 1) / 1000;
      k += -dy / o.verticalSpacing; dragV = -dy / o.verticalSpacing / dt; lastY = e.clientY; lastT = now;
    }
    function onUp() { if (!down) return; down = false; root.classList.remove("is-dragging"); A = clamp(dragV, -12, 12); }

    /* ---------- loop (same as the original: speed lerp exp 7, position lerp exp 11) ---------- */
    var A = 0, k = 0, O = 0, raf = 0, last = performance.now(), visible = true, frontIdx = -1;
    var tilt = Math.tan(o.cardTilt * Math.PI / 180);
    function frame(now) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min((now - last) / 1000, 0.05); last = now;
      var dir = o.direction === "up" ? -1 : 1;
      var target = reduced.matches ? 0 : o.speed * dir;
      if (!down) { A += (target - A) * (1 - Math.exp(-dt * 7)); k += A * dt; }
      if (o.snap && !down && Math.abs(A) < 0.15) k += (Math.round(k) - k) * (1 - Math.exp(-dt * 6));
      O += (k - O) * (1 - Math.exp(-dt * 11));
      if (o.onFront) {
        var fi = cards[wrap(Math.round(O), cards.length)].face;
        if (fi !== frontIdx) { frontIdx = fi; o.onFront(fi); }
      }

      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (!backTex) return;
      gl.useProgram(prog); gl.bindVertexArray(vao);
      gl.uniformMatrix4fv(U.uProj, false, M.proj); gl.uniformMatrix4fv(U.uView, false, M.view);
      gl.uniform1f(U.uGray, clamp(o.grayscale, 0, 1));
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, backTex);

      var u = cards.length, half = u / 2, fadeStart = clamp(1 - o.edgeFade, 0, 0.98), per = Math.max(o.cardsPerTurn, 1), step = Math.PI * 2 / per;
      var list = [];
      for (var i = 0; i < u; i++) {
        var n = wrap(i - O + half, u) - half;
        var ang = -n * step + o.rotation * Math.PI / 180, c = Math.cos(ang), a = (1 - c) / 2;
        var dist = Math.min(Math.abs(n) / Math.max(half, 1), 1);
        var op = 1 - smooth(fadeStart, 1, dist);
        if (op <= 0.005 || !faces[cards[i].face]) continue;
        var centre = 1 - Math.min(Math.abs(n) / (per * 0.5), 1);
        list.push({
          i: i, z: c * o.radius, a: a, op: op,
          m: model(Math.sin(ang) * o.radius, n * o.verticalSpacing,c * o.radius, ang, 1 + (o.centerScale - 1) * centre)
        });
      }
      list.sort(function (p, q) { return p.z - q.z; });          // back first (transparent, no depth)
      list.forEach(function (it) {
        gl.uniformMatrix4fv(U.uModel, false, it.m);
        gl.uniform1f(U.uShear, -tilt * it.a);
        gl.uniform1f(U.uBlur, Math.log2(1 + o.edgeBlur * smooth(0.3, 1, it.a) * 1.6));
        gl.uniform1f(U.uDim, 1 - o.depthDim * smooth(0.2, 1, it.a));
        gl.uniform1f(U.uOpacity, it.op);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, faces[cards[it.i].face]);
        gl.drawElements(gl.TRIANGLES, geo.idx.length, gl.UNSIGNED_SHORT, 0);
      });
    }

    // run only while visible
    var io = new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting; cancelAnimationFrame(raf);
      if (visible) { last = performance.now(); raf = requestAnimationFrame(frame); }
    });
    var ro = new ResizeObserver(resize);
    resize(); ro.observe(root); io.observe(root);
    root.addEventListener("pointerdown", onDown);
    win.addEventListener("pointermove", onMove);
    win.addEventListener("pointerup", onUp);

    return {
      /** step n cards (positive = next) */
      goto: function (n) { A = 0; k = Math.round(k) + n; },
      /** drive the helix from outside (e.g. scroll), in cards */
      setPosition: function (x) { A = 0; k = x; },
      get position() { return O; },
      destroy: function () {
        dead = true; clearTimeout(lateT);
        cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
        root.removeEventListener("pointerdown", onDown); win.removeEventListener("pointermove", onMove); win.removeEventListener("pointerup", onUp);
        var lc = gl.getExtension("WEBGL_lose_context"); if (lc) lc.loseContext();
        canvas.remove(); sr.remove(); root.classList.remove("ch", "ch--nogl", "ch--ready", "is-dragging");
      }
    };
  }

  global.CardHelix = { mount: mount };
})(window);
