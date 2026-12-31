/*
 * Glyph Slabs — a small wordmark fills up like a loading bar, tumbles towards you, and its stencil letters
 * become walls as wide as the screen that you then scroll past.
 * Rebuilt from CRL, the Creative Reference Library (crl-2026.webflow.io).
 *
 *   GlyphSlabs.mount(root, { rooms: [{ path, photo }], ... }) → { progress, measure(), destroy() }
 *
 * One 2D canvas. Every letter has two places: in the row (upright, .12 of the stage high) and in the stack
 * (turned a quarter, stretched to the stage). The intro interpolates position, size and angle; afterwards
 * scroll moves the stack. Each letter is drawn over its own photo, which opens as the letter arrives.
 *
 * Markup: [data-gs-type] holds the text, one [data-gs-room] per letter; its h2, b and p lines are split
 * and roll in and out when their letter takes over.
 */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function expoInOut(t) { return t <= 0 ? 0 : t >= 1 ? 1 : t < .5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2; }
  function cubicOut(t) { return 1 - Math.pow(1 - t, 3); }
  function smooth(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }

  function mount(root, options) {
    var o = Object.assign({
      rooms: [],                 // [{ path: SVG path in a 100 x 100 box, photo }]
      row: .12, spread: 5.5,     // letter height in the row (share of stage height), gap in letter widths
      travel: 1.25,              // scroll per letter in stage heights
      gap: .02,                  // space between two walls, share of stage height
      fill: 1500,                // ms for the letters to fill up
      smooth: 8, onUpdate: null
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var stage = root.querySelector(".gs__stage"), canvas = root.querySelector("[data-gs-canvas]"), x = canvas.getContext("2d"), type = root.querySelector("[data-gs-type]");
    var chrome = Array.from(type.children).filter(function (n) { return !n.hasAttribute("data-gs-room"); });
    var N = o.rooms.length, W = 1, H = 1, dpr = 1, top = 0, css = getComputedStyle(root), ground = css.getPropertyValue("--gs-ground").trim(), slab = css.getPropertyValue("--gs-slab").trim();
    var rooms = o.rooms.map(function (r) { var m = new Image(); m.onload = wake; m.src = r.photo || ""; return { path: new Path2D(r.path), img: m }; });

    /* ---------- text: split into lines that can roll ---------- */
    var articles = Array.from(type.querySelectorAll("[data-gs-room]")), original = articles.map(function (a) { return a.innerHTML; }), lines = [];
    function split() {
      lines = articles.map(function (a, k) {
        a.innerHTML = original[k]; var out = [];
        Array.from(a.children).forEach(function (el) {
          var words = el.textContent.trim().split(/\s+/), rows = [], y = null, text = el.textContent.trim();
          el.innerHTML = words.map(function (w) { return "<span>" + w + "</span>"; }).join(" ");
          Array.from(el.children).forEach(function (s, i) { if (y === null || Math.abs(s.offsetTop - y) > 4) { rows.push([]); y = s.offsetTop; } rows[rows.length - 1].push(words[i]); });
          el.textContent = ""; el.setAttribute("aria-label", text);
          rows.forEach(function (r) { var l = document.createElement("span"), t = document.createElement("span"); l.className = "gs__line"; l.setAttribute("aria-hidden", "true"); t.textContent = r.join(" "); l.appendChild(t); el.appendChild(l); out.push(t); });
        });
        return out;
      });
    }

    function measure() {
      W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(global.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); top = root.getBoundingClientRect().top + global.scrollY;
      split(); pose.forEach(function (p) { p.k = -1; }); dirty = true;
    }

    /* ---------- the two places of a letter: centre, size, angle ---------- */
    function inRow(i, gather) {
      var s = Math.min(H * o.row, W * .16), wide = Math.min(s * (1 + o.spread), (W - s * 1.4) / Math.max(1, N - 1)), step = mix(wide, s * 1.07, gather);
      return { x: W / 2 + (i - (N - 1) / 2) * step, y: H / 2, w: s, h: s, a: 0 };
    }
    // turned by a quarter: the letter's height runs along the screen's width
    function inStack(i, scroll) {
      var m = Math.max(10, W * .016), h = H * .97, unit = h + H * o.gap;
      return { x: W / 2, y: H * .5 + i * unit - scroll * unit, w: h, h: W - 2 * m, a: Math.PI / 2 };
    }

    function drawRoom(i, P, fill, open, par) {
      var r = rooms[i], m = r.img, upright = Math.abs(Math.sin(P.a)) < .5, bw = upright ? P.w : P.h, bh = upright ? P.h : P.w;
      if (P.y - bh > H * 1.1 || P.y + bh < -H * .1) return;
      if (open > 0 && m.complete && m.naturalWidth) {                     // the photo opens from the middle of the wall
        var ph = bh * open; x.save(); x.beginPath(); x.rect(P.x - bw / 2 + 1, P.y - ph / 2 + 1, bw - 2, ph - 2); x.clip();
        var k = Math.max(bw / m.naturalWidth, bh * 1.24 / m.naturalHeight) * mix(1.18, 1, open);
        x.drawImage(m, P.x - m.naturalWidth * k / 2, P.y - m.naturalHeight * k / 2 + par * bh * .11, m.naturalWidth * k, m.naturalHeight * k); x.restore();
      }
      x.save(); x.translate(P.x, P.y); x.rotate(P.a); x.scale(P.w / 100, P.h / 100); x.translate(-50, -50);
      if (fill < 1) { x.globalAlpha = .13 * Math.min(1, clock * 4); x.fillStyle = slab; x.fill(r.path); x.globalAlpha = 1; x.beginPath(); x.rect(-1, 100 - 100 * fill, 102, 100 * fill + 1); x.clip(); }
      x.fillStyle = slab; x.fill(r.path); x.restore();
    }

    /* ---------- state ---------- */
    var prog = 0, target = 0, clock = 0, t0 = 0, done = reduced, dirty = true, raf = 0, last = 0, alive = true, seen = true, room = -1, pose = articles.map(function () { return { k: -1, to: 0, at: 0 }; });
    root.style.height = ((N - 1) * o.travel + 1.45) * 100 + "vh";

    function setRoom(i) {
      if (i === room) return; room = i;
      pose.forEach(function (p, k) { var to = k === i ? 1 : 0; if (to !== p.to) { p.to = to; p.from = p.k < 0 ? 0 : p.k; p.at = clock + (to && done ? .5 : 0); p.dir = to ? 1 : -1; } });
    }
    function renderText() {
      var busy = false;
      pose.forEach(function (p, k) {
        var t = clamp((clock - p.at) / (p.to ? 1.15 : .45), 0, 2); if (reduced) t = 2; if (p.k === p.to && !dirty) return; busy = true;
        var n = lines[k].length, all = 0;
        lines[k].forEach(function (l, j) { var u = cubicOut(clamp(t - j * .035, 0, 1)), v = p.to ? 115 * (1 - u) : -115 * u; if (p.to === 0 && !p.from) v = 115; all += u; l.style.transform = "translate3d(0," + v.toFixed(2) + "%,0)"; });
        articles[k].style.visibility = p.to || (all < n && p.from) ? "visible" : "hidden"; if (all >= n - .001) p.k = p.to; else p.from = p.from || (p.to ? 1 : 0);
      });
      return busy;
    }

    function render() {
      var ms = clock * 1000, fill = done ? 1 : clamp(ms / o.fill, 0, 1), gather = done ? 1 : expoInOut(clamp((ms - o.fill) / 1000, 0, 1));
      var scroll = prog * ((N - 1) * o.travel + .45) / o.travel, over = Math.max(0, scroll - (N - 1)); scroll = Math.min(scroll, N - 1) + over * .5;
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = ground; x.fillRect(0, 0, W, H);
      for (var i = N - 1; i >= 0; i--) {
        var t = done ? 1 : expoInOut(clamp((ms - o.fill - 800 - i * 50) / 1500, 0, 1)), A = inRow(i, gather), B = inStack(i, scroll);
        // sizes grow on a log scale, so the zoom keeps an even speed
        var P = t >= 1 ? B : t <= 0 ? A : { x: mix(A.x, B.x, t), y: mix(A.y, B.y, t), w: A.w * Math.pow(B.w / A.w, t), h: A.h * Math.pow(B.h / A.h, t), a: mix(A.a, B.a, t) };
        var near = 1 - Math.abs(B.y - H / 2) / H, open = t < 1 ? 0 : i === 0 ? cubicOut(clamp((ms - o.fill - 2500) / 1400, 0, 1)) : smooth(.12, .72, near);
        if (reduced || (done && i === 0)) open = 1;
        drawRoom(i, P, fill, open, clamp((B.y - H / 2) / H, -1, 1));
      }
      if (!done && ms > o.fill + 2350) setRoom(clamp(Math.round(scroll), 0, N - 1));
      if (done) setRoom(clamp(Math.round(scroll), 0, N - 1));
      var c = done ? 1 : clamp((ms - o.fill - 2300) / 700, 0, 1); chrome.forEach(function (n) { n.style.opacity = c; });
      if (!done && ms > o.fill + 4200) done = true;
      if (o.onUpdate) o.onUpdate({ progress: prog, room: room });
    }

    function frame(t) {
      raf = 0; if (!alive) return; var dt = Math.min(.05, (t - (last || t)) / 1000); last = t; clock += dt;
      prog += (target - prog) * (reduced ? 1 : 1 - Math.exp(-o.smooth * dt)); if (Math.abs(target - prog) < 2e-5) prog = target;
      render(); var busy = renderText(); dirty = false;
      if (seen && !document.hidden && (!done || busy || prog !== target)) raf = requestAnimationFrame(frame); else last = 0;
    }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }
    function onScroll() { target = clamp((global.scrollY - top) / Math.max(1, root.offsetHeight - H), 0, 1); wake(); }
    global.addEventListener("scroll", onScroll, { passive: true }); document.addEventListener("visibilitychange", wake);
    var ro = new ResizeObserver(function () { measure(); onScroll(); }); ro.observe(stage);
    var io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }); io.observe(root);
    measure(); onScroll(); if (target > .02) { prog = target; done = true; } wake();
    if (document.fonts) document.fonts.ready.then(function () { if (alive) { measure(); wake(); } });

    return {
      get progress() { return prog; }, measure: measure,
      destroy: function () {
        alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
        global.removeEventListener("scroll", onScroll); document.removeEventListener("visibilitychange", wake); articles.forEach(function (a, k) { a.innerHTML = original[k]; a.style.visibility = ""; });
      }
    };
  }

  global.GlyphSlabs = { mount: mount };
})(window);
