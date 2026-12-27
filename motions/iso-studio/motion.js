/*
 * Iso Studio
 * Hero + stats section from breydaqs.com, rewritten without libraries:
 *   HERO   – headline with words that "melt" into each other (SVG threshold + blur), rotating ASCII rays
 *            (scroll speed boosts the rotation), ASCII trail under the cursor (mix-blend-difference),
 *            word intro rising from a mask, parallax media + case cards.
 *   STATS  – dark sticky section: paragraph lights up word by word on scroll, numbers switch one at a time,
 *            isometric wireframe illustrations (boxes / plate stack / panels) that "build up" when active.
 * Wireframe: isometric projection (orthographic camera at (20,20,20)), hidden lines removed with the
 * painter's algorithm (visible faces filled with the background color, back to front) — equivalent to the original depth-only trick.
 *
 * IsoStudio.mount(root, options) → { destroy }   (root may contain [data-iso-hero] and/or [data-iso-stats])
 *   options.ramp    characters for the ASCII rays + trail, light → dense (default ".:-=+*#")
 *   options.scenes  array of scene builders (pose 0..1 → primitives) replacing the three built-in scenes;
 *                   primitives: IsoStudio.box / IsoStudio.cyl / IsoStudio.dome (see below). data-scene indexes it.
 *   options.scrub   true = the scroll drives each stat: the wireframe draws itself first, then resolves into photos.
 *                   Photos are either printed on the faces of the boxes (box.faces) or one [data-stat-photo] element
 *                   that is wiped in over the canvas from the bottom up. (default false: timed, wireframe only)
 *                   With a [data-stat-plate] instead of a canvas, a toned print of the photo is put together from
 *                   squares first, so no line drawing is shown at all.
 */
(function (global) {
  "use strict";

  var DEFAULT_RAMP = ".:-=+*#";
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sstep(x, a, b) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }  // = THREE.MathUtils.smoothstep(x,a,b)
  function stagger(e, i, n, share) { share = share == null ? 0.5 : share; var r = i / Math.max(1, n - 1) * share; return sstep(e, r, r + (1 - share)); }

  /* =====================================================================
   * 1. Melting word swap
   * ===================================================================== */
  function morphWord(host, texts, fit) {
    var a = document.createElement("span"), b = document.createElement("span");
    host.classList.add("iso-morph");
    texts.filter(function (t, i) { return texts.indexOf(t) === i; }).forEach(function (t) {
      var g = document.createElement("span"); g.className = "iso-morph__ghost"; g.textContent = t; g.setAttribute("aria-hidden", "true"); host.appendChild(g);
    });
    a.className = "iso-morph__a"; b.className = "iso-morph__b"; b.setAttribute("aria-hidden", "true");
    host.appendChild(a); host.appendChild(b);
    function look(el, t) { el.style.filter = t >= 1 ? "" : "blur(" + Math.min(8 / Math.max(t, 1e-3) - 8, 100) + "px)"; el.style.opacity = Math.pow(t, 0.4) * 100 + "%"; }
    function widthOf(t) {
      var g = Array.from(host.children).find(function (c) { return c.textContent === t && c.classList.contains("iso-morph__ghost"); });
      return g ? g.offsetWidth / parseFloat(getComputedStyle(host).fontSize) : 0;
    }
    function setW(em) { if (fit) host.style.width = em + "em"; }
    var i = 0; a.textContent = texts[0]; b.textContent = ""; look(a, 1); look(b, 0); setW(widthOf(texts[0]));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!b.textContent) setW(widthOf(a.textContent)); });   // re-measure once the font is ready
    var hold = 0, last = 0;
    return function tick(now) {
      if (texts.length < 2) return;
      hold += Math.min((now - (last || now)) / 1000, 0.1); last = now;
      if (hold <= 2.4) return;
      var k = Math.min((hold - 2.4) / 1.1, 1), next = texts[(i + 1) % texts.length];
      if (next !== texts[i]) {
        b.textContent = next; look(a, 1 - k); look(b, k);
        var w0 = widthOf(texts[i]); setW(w0 + (widthOf(next) - w0) * k * k * (3 - 2 * k));
      }
      if (k === 1) { i = (i + 1) % texts.length; a.textContent = texts[i]; b.textContent = ""; look(a, 1); look(b, 0); setW(widthOf(texts[i])); hold = 0; }
    };
  }

  /* =====================================================================
   * 2. Rotating ASCII rays (4 rays inside a circle, follow scroll speed)
   * ===================================================================== */
  function asciiRays(canvas, ramp) {
    var RAMP = ramp || DEFAULT_RAMP;
    var ctx = canvas.getContext("2d"), cw = 6.6, cols = 0, rows = 0, LH = 12.1;
    function size() {
      var d = Math.min(devicePixelRatio, 2), r = canvas.getBoundingClientRect();
      canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.font = "500 11px " + getComputedStyle(canvas).fontFamily; ctx.textBaseline = "top";
      cw = ctx.measureText("M").width; cols = Math.floor(r.width / cw); rows = Math.floor(r.height / LH);
    }
    var ang = 0, spin = 0, lastY = scrollY, acc = 0, prev = 0;
    function draw(t) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = getComputedStyle(canvas).color;
      var hx = cols * cw / 2, hy = rows * LH / 2, R = 0.96 * Math.min(hx, hy);
      for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
        var px = x * cw + cw / 2 - hx, py = y * LH + LH / 2 - hy, d = Math.hypot(px, py);
        if (d > R) continue;
        var u = d / R, g = 0;
        for (var k = 0; k < 4; k++) {
          var th = ang + k * Math.PI / 4;
          g = Math.max(g, 1 - Math.abs(-Math.sin(th) * px + Math.cos(th) * py + 0.07 * Math.sin(7 * u - 1.4 * t + 1.7 * k) * d) / (R * (0.075 * (1 - u) + 0.012)));
        }
        g *= Math.pow(1 - u, 0.55);
        if (g > 0.04) ctx.fillText(RAMP[Math.min(RAMP.length - 1, Math.floor(g * RAMP.length))], x * cw, y * LH);
      }
    }
    return {
      size: size,
      tick: function (now) {                                       // capped at 30 fps like the original
        var dt = Math.min((now - (prev || now)) / 1000, 0.1); prev = now; acc += dt;
        if (acc < 1 / 30) return;
        var step = acc; acc = 0;
        var v = (scrollY - lastY) / innerHeight / step; lastY = scrollY;
        spin += (0.6 * clamp(v, -4, 4) - spin) * Math.min(1, 3 * step);
        ang += (0.12 + spin) * step;
        draw(now / 1000);
      },
      still: function () { draw(0); }
    };
  }

  /* =====================================================================
   * 3. ASCII trail under the cursor (decays)
   * ===================================================================== */
  function asciiTrail(canvas, o) {
    o = Object.assign({ font: 11, radius: 64, exponent: 2, fade: 1.2, strength: 0.48, alpha: 0.68, ramp: DEFAULT_RAMP }, o);
    var RAMP = o.ramp;
    var ctx = canvas.getContext("2d"), host = canvas.parentElement, LH = 1.1 * o.font, cw = 0.6 * o.font, cols = 0, rows = 0, heat = new Float32Array(0);
    function size() {
      var d = Math.min(devicePixelRatio, 2), w = host.clientWidth, h = host.clientHeight;
      canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
      ctx.setTransform(d, 0, 0, d, 0, 0); ctx.font = "500 " + o.font + "px " + getComputedStyle(canvas).fontFamily;
      ctx.textBaseline = "top"; ctx.fillStyle = "#fff"; ctx.globalAlpha = o.alpha;
      cw = ctx.measureText("M").width; cols = Math.ceil(w / cw); rows = Math.ceil(h / LH); heat = new Float32Array(cols * rows);
    }
    function stamp(x, y, s) {
      var c0 = Math.max(0, Math.floor((x - o.radius) / cw)), c1 = Math.min(cols - 1, Math.ceil((x + o.radius) / cw));
      var r0 = Math.max(0, Math.floor((y - o.radius) / LH)), r1 = Math.min(rows - 1, Math.ceil((y + o.radius) / LH));
      for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) {
        var d = Math.hypot((c + 0.5) * cw - x, (r + 0.5) * LH - y) / o.radius;
        if (d < 1) { var n = r * cols + c; heat[n] = Math.min(1, heat[n] + s * Math.pow(1 - d, o.exponent)); }
      }
    }
    var last = null, running = false, prev = 0, raf = 0;
    function frame(now) {
      var dt = Math.min((now - prev) / 1000, 0.05); prev = now;
      ctx.clearRect(0, 0, cols * cw, rows * LH);
      var alive = false;
      for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
        var n = r * cols + c, v = heat[n];
        if (v <= 0) continue;
        v = Math.max(0, v - o.fade * dt); heat[n] = v;
        if (v > 0) { alive = true; if (v >= 0.04) ctx.fillText(RAMP[Math.min(RAMP.length - 1, Math.floor(v * RAMP.length))], c * cw, r * LH); }
      }
      running = alive; raf = alive ? requestAnimationFrame(frame) : 0;
    }
    function move(e) {
      var b = canvas.getBoundingClientRect(), t = e.target;
      var inside = e.clientX >= b.left && e.clientX < b.right && e.clientY >= b.top && e.clientY < b.bottom;
      if (!inside || (t instanceof Element && (t.closest("a[href], button, input, label, [role='button']") || getComputedStyle(t).cursor === "pointer"))) { last = null; return; }
      var p = { x: e.clientX - b.left, y: e.clientY - b.top };
      if (last) {
        var steps = Math.max(1, Math.ceil(Math.hypot(p.x - last.x, p.y - last.y) / (o.radius / 2)));
        for (var s = 1; s <= steps; s++) stamp(last.x + (p.x - last.x) * s / steps, last.y + (p.y - last.y) * s / steps, o.strength / 2);
      } else stamp(p.x, p.y, o.strength / 2);
      last = p;
      if (!running) { running = true; prev = performance.now(); raf = requestAnimationFrame(frame); }
    }
    function leave() { last = null; }
    return {
      size: size,
      bind: function () { addEventListener("pointermove", move, { passive: true }); document.documentElement.addEventListener("pointerleave", leave); },
      unbind: function () { removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", leave); cancelAnimationFrame(raf); }
    };
  }

  /* =====================================================================
   * 4. Isometric wireframe (Canvas 2D, hidden-line via painter's algorithm)
   * ===================================================================== */
  var S2 = Math.SQRT2, S6 = Math.sqrt(6), S3 = Math.sqrt(3);
  function proj(x, y, z) { return [(x - z) / S2, (-x + 2 * y - z) / S6, (x + y + z) / S3]; }   // screen x, screen y (up), depth

  // Box: base center (cx, by, cz), size w (x) × h (y) × d (z). extras = lines on top (in the top surface's local coordinates)
  function box(cx, by, cz, w, h, d, extras) { return { cx: cx, by: by, cz: cz, w: w, h: h, d: d, extras: extras || null }; }
  // b.faces = { top, front, right }: images printed on the faces once the figure resolves (options.scrub)
  // Vertical cylinder (radius r, height h) and dome (half-ellipsoid of radius r, height h) on a base centre.
  // Drawn as a filled convex hull (hidden lines) + the visible top ellipse. extras: { type: "line", pts: [[x,y,z]…] }
  // in local coordinates relative to the base centre, drawn on top.
  function cyl(cx, by, cz, r, h, extras) { return { kind: "cyl", cx: cx, by: by, cz: cz, r: r, h: h, w: 2 * r, d: 2 * r, extras: extras || null }; }
  function dome(cx, by, cz, r, h, extras) { return { kind: "dome", cx: cx, by: by, cz: cz, r: r, h: h, w: 2 * r, d: 2 * r, extras: extras || null }; }
  function ring(b, y, n) { var out = []; for (var k = 0; k < n; k++) { var a = k / n * Math.PI * 2; out.push([b.cx + Math.cos(a) * b.r, y, b.cz + Math.sin(a) * b.r]); } return out; }
  function shapePoints(b) {                                         // 3D points whose 2D hull is the silhouette
    if (b.kind === "cyl") return ring(b, b.by, 48).concat(ring(b, b.by + b.h, 48));
    if (b.kind === "dome") {
      var pts = ring(b, b.by, 48);
      for (var i = 1; i <= 8; i++) {
        var phi = i / 8 * Math.PI / 2, rr = Math.cos(phi) * b.r, yy = b.by + Math.sin(phi) * b.h;
        for (var k = 0; k < 32; k++) { var a = k / 32 * Math.PI * 2; pts.push([b.cx + Math.cos(a) * rr, yy, b.cz + Math.sin(a) * rr]); }
      }
      return pts;
    }
    var x0 = b.cx - b.w / 2, x1 = b.cx + b.w / 2, z0 = b.cz - b.d / 2, z1 = b.cz + b.d / 2, y0 = b.by, y1 = b.by + b.h;
    return [[x0, y0, z0], [x1, y0, z0], [x0, y1, z0], [x1, y1, z0], [x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1]];
  }
  function hull(p) {                                                // monotone chain, 2D points [x, y]
    p = p.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function cross(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var lo = [], up = [], i;
    for (i = 0; i < p.length; i++) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p[i]) <= 0) lo.pop(); lo.push(p[i]); }
    for (i = p.length - 1; i >= 0; i--) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p[i]) <= 0) up.pop(); up.push(p[i]); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }

  var SCENES = [
    // 15 brands → 4 boxes with a 3-line label on top, growing from flat in turn
    function (e) {
      var spots = [{ x: -2.5, z: -2.5, h: 5 }, { x: 2.5, z: -2.5, h: 3.2 }, { x: -2.5, z: 2.5, h: 3.8 }, { x: 2.5, z: 2.5, h: 2.4 }];
      var label = [-0.45, 0, 0.45].map(function (k) { return { type: "seg", a: [-0.7, k], b: [0.7, k] }; });
      return spots.map(function (s, i) { return box(s.x, 0, s.z, 4.6, s.h * lerp(0.06, 1, stagger(e, i, 4)), 4.6, label); });
    },
    // 40+ projects → 6 upright panels getting taller, spreading backward
    function (e) {
      var t = 5.6 / 6, sp = 1.224744871391589 * lerp(0.42, 0.95, sstep(e, 0, 0.7));
      var out = [];
      for (var n = 0; n < 6; n++) out.push(box(0.28 * n, 0, (5 - n) * sp - 5 * sp / 2, 6, (1 + n * t) * lerp(0.3, 1, stagger(e, n, 6, 0.6)), 0.22));
      return out;
    },
    // 6 years → 7 stacked plates that spread apart; the top plate carries 3 circles and lifts
    function (e) {
      var gap = lerp(0.12, 0.62, sstep(e, 0, 0.8)), out = [];
      for (var n = 0; n < 7; n++) {
        var lift = n === 6 ? 1.2 * sstep(e, 0.4, 1) : 0;
        out.push(box(0, n * (0.45 + gap) + lift, 0, 6.2, 0.45, 6.2, n === 6 ? [2.3, 1.6, 0.35].map(function (r) { return { type: "circle", r: r }; }) : null));
      }
      return out;
    }
  ];

  function isoFigure(canvas, sceneIndex, scenes) {
    var list = scenes && scenes.length ? scenes : SCENES;
    var ctx = canvas.getContext("2d"), build = list[sceneIndex] || list[0];
    var fit = null, h = 0, target = 0, prev = 0, raf = 0, W = 0, H = 0, mix = 0;
    function corners(b) {
      var x0 = b.cx - b.w / 2, x1 = b.cx + b.w / 2, z0 = b.cz - b.d / 2, z1 = b.cz + b.d / 2, y0 = b.by, y1 = b.by + b.h;
      return { x0: x0, x1: x1, y0: y0, y1: y1, z0: z0, z1: z1 };
    }
    function bounds(pose) {                                         // 2D bounds of the figure at a given pose
      var mx = [1e9, -1e9, 1e9, -1e9];
      build(pose).forEach(function (b) {
        shapePoints(b).forEach(function (q) {
          var p = proj(q[0], q[1], q[2]); mx[0] = Math.min(mx[0], p[0]); mx[1] = Math.max(mx[1], p[0]); mx[2] = Math.min(mx[2], p[1]); mx[3] = Math.max(mx[3], p[1]);
        });
      });
      return mx;
    }
    function computeFit() {                                         // union of pose 0 and 1, ×1.08 (as in the original)
      var a = bounds(1), b = bounds(0);
      var x0 = Math.min(a[0], b[0]), x1 = Math.max(a[1], b[1]), y0 = Math.min(a[2], b[2]), y1 = Math.max(a[3], b[3]);
      fit = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, ex: (x1 - x0) * 1.08, ey: (y1 - y0) * 1.08 };
    }
    function size() {
      var d = Math.min(devicePixelRatio, 2), r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0);
      if (!fit) computeFit();
      draw();
    }
    function draw() {
      if (!W || !H) return;
      var zoom = Math.min(W / fit.ex, H / fit.ey);
      function S(x, y, z) { var p = proj(x, y, z); return [W / 2 + (p[0] - fit.cx) * zoom, H / 2 - (p[1] - fit.cy) * zoom, p[2]]; }
      var cs = getComputedStyle(canvas), ink = cs.color, bg = cs.getPropertyValue("--iso-fill").trim() || "#121211";
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1; ctx.lineJoin = "round"; ctx.strokeStyle = ink;
      var boxes = build(h).filter(function (b) { return b.h > 1e-4; });
      boxes.forEach(function (b) { b.depth = proj(b.cx, b.by + b.h / 2, b.cz)[2] + (b.order || 0); });   // order: optional bias for things resting on top
      boxes.sort(function (p, q) { return p.depth - q.depth; });   // far first
      function poly(f) {
        ctx.beginPath(); f.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath();
        ctx.fillStyle = bg; ctx.fill(); ctx.stroke();
      }
      // photo on a face: tl, tr, bl = its corners on screen, ratio = width / height, dim = how far it turns from the light
      function print(img, tl, tr, bl, ratio, dim) {
        if (!mix || !img || !img.naturalWidth) return;
        var iw = img.naturalWidth, ih = img.naturalHeight, sw = Math.min(iw, ih * ratio), sh = sw / ratio;
        ctx.save(); ctx.globalAlpha = mix;
        ctx.transform(tr[0] - tl[0], tr[1] - tl[1], bl[0] - tl[0], bl[1] - tl[1], tl[0], tl[1]);
        ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, 1, 1);
        if (dim) { ctx.fillStyle = "rgba(8,8,8," + dim + ")"; ctx.fillRect(0, 0, 1, 1); }
        ctx.restore();
      }
      function lines(b) {
        (b.extras || []).forEach(function (x) {
          if (x.type !== "line") return;
          ctx.beginPath();
          x.pts.forEach(function (q, i) { var p = S(b.cx + q[0], b.by + q[1], b.cz + q[2]); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
          if (x.closed) ctx.closePath();
          ctx.stroke();
        });
      }
      boxes.forEach(function (b) {
        if (b.kind === "cyl" || b.kind === "dome") {
          poly(hull(shapePoints(b).map(function (q) { return S(q[0], q[1], q[2]); })));
          if (b.kind === "cyl") poly(ring(b, b.by + b.h, 48).map(function (q) { return S(q[0], q[1], q[2]); }));
          lines(b);
          return;
        }
        var c = corners(b);
        // three faces facing the camera (+y top, +x, +z)
        var top = [S(c.x0, c.y1, c.z0), S(c.x1, c.y1, c.z0), S(c.x1, c.y1, c.z1), S(c.x0, c.y1, c.z1)];
        var right = [S(c.x1, c.y0, c.z0), S(c.x1, c.y1, c.z0), S(c.x1, c.y1, c.z1), S(c.x1, c.y0, c.z1)];
        var front = [S(c.x0, c.y0, c.z1), S(c.x1, c.y0, c.z1), S(c.x1, c.y1, c.z1), S(c.x0, c.y1, c.z1)];
        [top, right, front].forEach(function (f) {
          ctx.beginPath(); f.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath();
          ctx.fillStyle = bg; ctx.fill(); ctx.stroke();
        });
        if (b.faces && mix) {
          print(b.faces.top, top[3], top[0], top[2], b.d / b.w, 0);
          print(b.faces.front, front[3], front[2], front[0], b.w / b.h, 0.12);
          print(b.faces.right, right[2], right[1], right[3], b.d / b.h, 0.42);
        }
        ctx.globalAlpha = b.faces ? 1 - mix : 1;             // the drawn label gives way to the photo
        if (b.extras) b.extras.forEach(function (x) {
          ctx.beginPath();
          if (x.type === "seg") {
            var p = S(b.cx + x.a[0], c.y1 + 0.02, b.cz + x.a[1]), q = S(b.cx + x.b[0], c.y1 + 0.02, b.cz + x.b[1]);
            ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
          } else if (x.type === "line") {
            return;
          } else {
            for (var k = 0; k <= 48; k++) { var a = k / 48 * Math.PI * 2, p2 = S(b.cx + Math.cos(a) * x.r, c.y1 + 0.02, b.cz + Math.sin(a) * x.r); k ? ctx.lineTo(p2[0], p2[1]) : ctx.moveTo(p2[0], p2[1]); }
          }
          ctx.stroke();
        });
        lines(b);
        ctx.globalAlpha = 1;
      });
    }
    function frame(now) {
      var dt = prev ? Math.min((now - prev) / 1000, 1 / 30) : 1 / 30; prev = now;
      var r = lerp(h, target, 1 - Math.exp(-4 * dt));              // THREE.MathUtils.damp(h, target, 4, dt)
      h = reduced() || Math.abs(target - r) < 0.001 ? target : r;
      draw();
      raf = h === target ? 0 : requestAnimationFrame(frame);
      if (!raf) prev = 0;
    }
    return {
      size: size,
      play: function (on) { target = on ? 1 : 0; if (!raf) raf = requestAnimationFrame(frame); },
      set: function (pose, m) { if (Math.abs(pose - h) < 5e-4 && Math.abs(m - mix) < 5e-4) return; h = target = pose; mix = m; draw(); },   // scroll-driven
      redraw: draw,
      stop: function () { cancelAnimationFrame(raf); raf = 0; }
    };
  }
  function reduced() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }

  /* =====================================================================
   * Mounting
   * ===================================================================== */
  function mountHero(hero, cleanups, ticks, o) {
    hero.querySelectorAll("[data-morph]").forEach(function (el) {
      var words = el.getAttribute("data-morph").split("|");
      el.textContent = "";
      var t = morphWord(el, words, el.hasAttribute("data-fit"));
      if (!reduced()) ticks.push(t);
    });
    var rays = hero.querySelector(".iso-rays");
    if (rays) {
      var R = asciiRays(rays, o.ramp);
      var ready = (document.fonts && document.fonts.ready) || Promise.resolve();
      ready.then(function () { R.size(); if (reduced()) R.still(); else ticks.push(R.tick); });
      var ro = new ResizeObserver(function () { R.size(); }); ro.observe(rays); cleanups.push(function () { ro.disconnect(); });
    }
    var trail = hero.querySelector(".iso-trail");
    if (trail && matchMedia("(hover: hover) and (pointer: fine)").matches && !reduced()) {
      var T = asciiTrail(trail, o.ramp ? { ramp: o.ramp } : null); T.size(); T.bind();
      var ro2 = new ResizeObserver(T.size); ro2.observe(trail.parentElement);
      cleanups.push(function () { T.unbind(); ro2.disconnect(); });
    }
    requestAnimationFrame(function () { hero.classList.add("is-in"); });   // word intro rise + fade
    var media = hero.querySelector("[data-hero-media]"), img = media && media.querySelector(":scope > img, :scope > video");
    if (img) ticks.push(function () {                                   // media parallax −15%
      var r = media.getBoundingClientRect(), p = clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1);
      img.style.transform = "translate3d(0," + (-15 * p).toFixed(2) + "%,0)";
    });
  }

  /* A photo print that comes together out of its own squares: [data-stat-plate] holds one toned print of the photo that
   * follows. Same interface as isoFigure: set(pose, mix), pose 0 = squares apart, 1 = one picture. */
  function platePieces(plate, cols, rows) {
    var tiles = [], n = cols * rows, holder = document.createDocumentFragment();
    function pct(v) { return (v * 100).toFixed(3) + "% "; }
    for (var i = 0; i < n; i++) {
      var c = i % cols, r = Math.floor(i / cols), t = document.createElement("div");
      t.className = plate.className.replace("iso-plate", "iso-tile");
      Array.prototype.forEach.call(plate.children, function (e) { t.appendChild(e.cloneNode(true)); });
      t.style.clipPath = "inset(" + pct(r / rows) + pct(1 - (c + 1) / cols) + pct(1 - (r + 1) / rows) + pct(c / cols) + ")";
      tiles.push({ el: t, x: (c + 0.5) / cols - 0.5, y: (r + 0.5) / rows - 0.5, d: (rows - 1 - r + ((c * 5 + r * 3) % cols) / cols) / rows });
      holder.appendChild(t);
    }
    var kept = Array.prototype.slice.call(plate.childNodes), pose = -1;
    plate.textContent = ""; plate.appendChild(holder);
    return {
      size: function () {}, play: function () {},
      stop: function () { plate.textContent = ""; kept.forEach(function (k) { plate.appendChild(k); }); },
      set: function (p) {
        if (p > 0.999) p = 1;
        if (p === pose || (Math.abs(p - pose) < 4e-4 && p !== 1)) return;
        pose = p;
        tiles.forEach(function (t) {                                     // bottom row first, each square lands on its own beat
          var k = sstep(p, t.d * 0.55, t.d * 0.55 + 0.45), a = 1 - k;
          t.el.style.opacity = Math.min(1, k * 2.4).toFixed(3);
          t.el.style.transform = a < 0.001 ? "none" : "translate3d(" + (t.x * a * 34).toFixed(2) + "%," + (t.y * a * 26 - a * 16).toFixed(2) + "%,0) rotate(" + (t.x * a * 14).toFixed(2) + "deg)";
        });
      }
    };
  }

  function mountStats(sec, cleanups, ticks, o) {
    // paragraph: each word becomes a span, opacity .2 → 1 following scroll (stagger like gsap scrub)
    var words = [];
    sec.querySelectorAll("[data-reveal]").forEach(function (p) {
      var parts = p.textContent.split(/(\s+)/); p.textContent = "";
      parts.forEach(function (w) {
        if (/^\s+$/.test(w)) { p.appendChild(document.createTextNode(w)); return; }
        var s = document.createElement("span"); s.className = "iso-w"; s.textContent = w; p.appendChild(s); words.push(s);
      });
    });
    var col = sec.querySelector("[data-statement]");
    var slides = Array.from(sec.querySelectorAll("[data-stat]"));
    var figs = slides.map(function (s, i) {
      var plate = s.querySelector("[data-stat-plate]"); if (plate) return platePieces(plate, 4, 3);
      var cv = s.querySelector("canvas"); var f = isoFigure(cv, +(s.getAttribute("data-scene") || i), o.scenes);
      return f;
    });
    var ro = new ResizeObserver(function () { figs.forEach(function (f) { f.size(); }); });
    slides.forEach(function (s) { var cv = s.querySelector("canvas"); if (cv) ro.observe(cv); });
    cleanups.push(function () { ro.disconnect(); figs.forEach(function (f) { f.stop(); }); });

    function light() {                                             // words light up: column top at 85% of the screen → 15%
      var r = col.getBoundingClientRect(), vh = innerHeight;
      var p = clamp((vh * 0.85 - r.top) / (vh * 0.7), 0, 1), total = 1 + 0.1 * (words.length - 1);
      return function () { words.forEach(function (w, i) { var t = clamp((p * total - i * 0.1) / 1, 0, 1); w.style.opacity = (0.2 + 0.8 * t).toFixed(3); }); };
    }
    var want = 0, shown = -1, lastStep = -1e9;
    function show(i) {
      slides.forEach(function (s, k) { s.classList.toggle("is-active", k === i); s.setAttribute("aria-hidden", k !== i); });
      if (!o.scrub) figs.forEach(function (f, k) { f.play(k === i); });
      shown = i; lastStep = performance.now();
    }
    show(0);
    if (o.scrub) { ticks.push(scrubbed()); return; }
    ticks.push(function (now) {
      var paint = light(), vh = innerHeight;
      // active stat: sticky progress split evenly
      var sr = sec.getBoundingClientRect(), span = Math.max(1, sec.offsetHeight - vh);
      var sp = clamp(-sr.top / span, 0, 0.9999);
      paint();
      want = Math.min(slides.length - 1, Math.floor(sp * slides.length));
      if (want !== shown) {
        var edge = want === 0 || want === slides.length - 1;
        var wait = edge ? 0 : Math.max(0, 1400 - (now - lastStep));   // move one step, min 1.4 s
        if (now - lastStep >= wait) show(edge ? want : shown + Math.sign(want - shown));
      }
    });

    /* scroll-driven: every stat gets an equal stretch of the sticky stage. In it the wireframe draws itself (first
     * quarter), then a line climbs through the figure and leaves the photo behind it, then the photo holds. */
    function scrubbed() {
      var stage = slides[0].parentElement, track = stage.parentElement, n = slides.length, last = 0;
      var state = slides.map(function (s) {
        return { photo: s.querySelector("[data-stat-photo]"), canvas: s.querySelector("[data-stat-plate]") || s.querySelector("canvas"), scan: s.querySelector("[data-stat-scan]"), pose: 0, mix: 0 };
      });
      return function (now) {
        var paint = light(), tr = track.getBoundingClientRect(), sr = stage.getBoundingClientRect(), vh = innerHeight;
        var dt = last ? Math.min(now - last, 100) : 1e3; last = now;
        var p = clamp((sr.top - tr.top) / Math.max(1, tr.height - sr.height), 0, 0.9999) * n, enter = clamp((vh - tr.top) / vh, 0, 1);
        var i = Math.floor(p), k = reduced() ? 1 : 1 - Math.pow(0.86, dt / 16.7);
        paint();
        if (i !== shown) show(i);
        state.forEach(function (s, j) {
          var q = p - j, pose = sstep(q, 0, 0.26), mix = j ? sstep(q, 0.2, 0.56) : sstep(q, 0.02, 0.4);
          if (!j) pose = Math.max(pose, sstep(enter, 0.3, 0.95));
          s.pose += (pose - s.pose) * k; s.mix += (mix - s.mix) * k;
          if (Math.abs(mix - s.mix) < 5e-4) s.mix = mix;
          figs[j].set(s.pose, s.mix);
          if (!s.photo || s.drawn === s.mix) return;
          s.drawn = s.mix;
          var left = (100 - s.mix * 100).toFixed(2);
          s.photo.style.clipPath = "inset(" + left + "% 0 0 0)";
          s.canvas.style.clipPath = "inset(0 0 " + (s.mix * 100).toFixed(2) + "% 0)";
          if (s.scan) { s.scan.style.transform = "translate3d(0," + left + "%,0)"; s.scan.style.opacity = s.mix > 0.002 && s.mix < 0.998 ? 1 : 0; }
        });
      };
    }
  }

  function mount(root, options) {
    var o = Object.assign({ ramp: null, scenes: null, scrub: false }, options);
    var cleanups = [], ticks = [], raf = 0, alive = true;
    var hero = root.matches("[data-iso-hero]") ? root : root.querySelector("[data-iso-hero]");
    var stats = root.matches("[data-iso-stats]") ? root : root.querySelector("[data-iso-stats]");
    if (hero) mountHero(hero, cleanups, ticks, o);
    if (stats) mountStats(stats, cleanups, ticks, o);
    function frame(now) { if (!alive) return; raf = requestAnimationFrame(frame); for (var i = 0; i < ticks.length; i++) ticks[i](now); }
    raf = requestAnimationFrame(frame);
    return { destroy: function () { alive = false; cancelAnimationFrame(raf); cleanups.forEach(function (f) { f(); }); } };
  }

  global.IsoStudio = {
    mount: mount, isoFigure: isoFigure,
    box: box, cyl: cyl, dome: dome,                                  // primitives for custom scenes
    helpers: { lerp: lerp, sstep: sstep, stagger: stagger }
  };
})(window);
