/*
 * Scatter Stats — two reusable blocks rebuilt from the Möbius Framer template.
 *
 *   ScatterStats.mount(root, options) → { destroy, seek }
 *     mounts every [data-scatter] and [data-counter] inside root.
 *   ScatterStats.scatter(el, options)  → one scattered-word heading.
 *   ScatterStats.counter(el, options)  → one sticky "photo inside the number" section.
 *
 * Scatter: every word gets a seeded random offset (angle rand·2π, radius rand·spread).
 *   progress p = 0 while the block's top is at/below the viewport bottom,
 *   1 once the top reaches the viewport middle, linear in between.
 *   word transform = offset · (1 − p).
 *
 * Counter: digits are vertical 0–9 strips inside clipping windows on a white card;
 *   black digits + photos on top with mix-blend-mode: lighten = photo visible only inside the digits.
 *   Each text block is one viewport tall; a block becomes active when it covers the viewport middle
 *   (Framer: 50% visibility threshold). Optional [data-panel] elements inside the sticky layer (one per block)
 *   stay in place and switch together with the number; the blocks are then only the scroll length. Strips roll with a critically damped spring (~1.6 s settle).
 */
(function (global) {
  "use strict";

  var reducedMQ = global.matchMedia("(prefers-reduced-motion: reduce)");
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // Same seeded generator as the original: frac(sin(n) · 10000)
  function seeded(n) { var t = Math.sin(n) * 1e4; return t - Math.floor(t); }

  /* ------------------------------------------------------------------ */
  /* Scatter heading                                                     */
  /* ------------------------------------------------------------------ */
  function scatter(el, options) {
    var o = Object.assign({
      spread: +el.dataset.spread || 1000,   // max offset radius (px)
      seed: +el.dataset.seed || 117,
      indent: el.dataset.indent != null ? +el.dataset.indent : 0.17, // first-line indent, fraction of width
      minWidth: 1200,                       // below this the words sit still (original: spread 0 on tablet/phone)
      smooth: 0.1                           // progress lerp per 60 fps frame (stands in for Lenis)
    }, options);

    var text = el.textContent.trim();
    var words = text.split(/\s+/);
    el.textContent = "";
    el.setAttribute("aria-label", text);
    var spans = words.map(function (w, i) {
      var s = document.createElement("span");
      s.className = "ss-sw";
      s.setAttribute("aria-hidden", "true");
      s.textContent = w;
      el.appendChild(s);
      return s;
    });
    var n = o.seed;
    var offsets = words.map(function () {
      var a = seeded(n += 1) * 2 * Math.PI, r = seeded(n += 1) * o.spread;
      return { x: Math.cos(a) * r, y: Math.sin(a) * r };
    });

    var docTop = 0, vh = 0, active = true, cur = -1, target = 0;

    function measure() {
      var r = el.getBoundingClientRect();
      docTop = r.top + global.scrollY;
      vh = global.innerHeight;
      active = global.innerWidth >= o.minWidth && !reducedMQ.matches;
      spans[0].style.marginLeft = (o.indent * el.clientWidth) + "px";
    }
    function progress() {
      var top = docTop - global.scrollY;
      if (top <= vh / 2) return 1;
      if (top >= vh) return 0;
      return (vh - top) / (vh / 2);
    }
    function render(p) {
      var k = 1 - p;
      for (var i = 0; i < spans.length; i++) {
        spans[i].style.transform = k < 1e-4 ? "none"
          : "translate(" + (offsets[i].x * k).toFixed(2) + "px," + (offsets[i].y * k).toFixed(2) + "px)";
      }
    }
    function frame(dt) {
      if (!active) { if (cur !== 1) { cur = 1; render(1); } return; }
      target = progress();
      if (cur < 0) cur = target;
      else cur += (target - cur) * (1 - Math.pow(1 - o.smooth, dt / 16.7));
      if (Math.abs(target - cur) < 1e-4) cur = target;
      render(cur);
    }
    return {
      measure: measure, frame: frame,
      seek: function (p) { cur = target = clamp(p, 0, 1); render(cur); },
      destroy: function () { el.textContent = text; el.removeAttribute("aria-label"); }
    };
  }

  /* ------------------------------------------------------------------ */
  /* Counter section                                                     */
  /* ------------------------------------------------------------------ */
  function splitLines(el) {
    // wrap each word in a mask so lines can rise from below (line-staggered reveal)
    var words = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    return words.map(function (w, i) {
      var m = document.createElement("span"); m.className = "ss-lm";
      var s = document.createElement("span"); s.className = "ss-li"; s.textContent = w;
      m.appendChild(s); el.appendChild(m);
      if (i < words.length - 1) el.appendChild(document.createTextNode(" "));
      return s;
    });
  }

  function counter(el, options) {
    var o = Object.assign({
      omega: 4.4,        // spring angular frequency (1/s); critically damped → settles in ~1.6 s
      lineStagger: 0.12  // s between text lines (original: delay 120 ms, duration 600 ms)
    }, options);

    var blocks = [].slice.call(el.querySelectorAll("[data-stat]"));
    var card = el.querySelector(".ss-card");
    var wins = [].slice.call(card.querySelectorAll(".ss-win"));
    var photos = [].slice.call(card.querySelectorAll(".ss-photo"));
    var panels = [].slice.call(el.querySelectorAll("[data-panel]"));

    // build 0–9 strips
    var strips = wins.map(function (w) {
      var s = document.createElement("div"); s.className = "ss-strip"; s.setAttribute("aria-hidden", "true");
      for (var d = 0; d < 10; d++) { var c = document.createElement("span"); c.textContent = d; s.appendChild(c); }
      w.appendChild(s);
      return { el: s, x: 0, v: 0, t: 0 };
    });
    var values = blocks.map(function (b) {
      var v = String(b.dataset.stat).replace(/\D/g, "");
      while (v.length < wins.length) v = "0" + v;
      return v.slice(-wins.length).split("").map(Number);
    });
    var lines = blocks.concat(panels).map(function (b) {
      var out = [];
      [].forEach.call(b.querySelectorAll("[data-lines]"), function (t) { out = out.concat(splitLines(t)); });
      return out;
    });
    card.setAttribute("role", "img");

    var top = 0, blockH = 1, vh = 0, cellH = 1, idx = -1;

    function measure() {
      vh = global.innerHeight;
      top = el.getBoundingClientRect().top + global.scrollY;
      blockH = blocks[0].offsetHeight || vh;
      cellH = wins[0].clientHeight || 1;
      strips.forEach(function (s) { s.el.style.fontSize = (cellH * 1.25) + "px"; renderStrip(s); });
      // line index of every word → stagger by line, like Framer's "stagger by lines"
      lines.forEach(function (ws) {
        var lastTop = null, line = -1;
        ws.forEach(function (w) {
          var t = w.parentNode.offsetTop;
          if (lastTop === null || Math.abs(t - lastTop) > 2) { line++; lastTop = t; }
          w.style.transitionDelay = (line * o.lineStagger) + "s";
        });
      });
    }
    function renderStrip(s) { s.el.style.transform = "translate3d(0," + (-s.x * cellH).toFixed(2) + "px,0)"; }

    function setActive(i, instant) {
      if (i === idx) return;
      idx = i;
      blocks.forEach(function (b, k) { b.classList.toggle("is-active", k === i); });
      panels.forEach(function (p, k) { p.classList.toggle("is-active", k === i); p.inert = k !== i; });
      photos.forEach(function (p, k) { p.classList.toggle("is-active", k === i % photos.length); });
      strips.forEach(function (s, k) { s.t = values[i][k]; if (instant) { s.x = s.t; s.v = 0; renderStrip(s); } });
      card.setAttribute("aria-label", blocks[i].dataset.stat);
    }

    function frame(dt) {
      var i = clamp(Math.floor((global.scrollY + vh / 2 - top) / blockH), 0, blocks.length - 1);
      setActive(i, idx < 0 || reducedMQ.matches);
      var h = Math.min(dt, 64) / 1000, w = o.omega;
      strips.forEach(function (s) {
        if (s.x === s.t && s.v === 0) return;
        // semi-implicit Euler on x'' = −ω²(x − t) − 2ω x' (4 substeps for stability)
        for (var k = 0; k < 4; k++) {
          var sub = h / 4;
          s.v += (-w * w * (s.x - s.t) - 2 * w * s.v) * sub;
          s.x += s.v * sub;
        }
        if (Math.abs(s.x - s.t) < 1e-3 && Math.abs(s.v) < 1e-3) { s.x = s.t; s.v = 0; }
        renderStrip(s);
      });
    }

    return {
      measure: measure, frame: frame,
      seek: function (i) { setActive(clamp(i, 0, blocks.length - 1), true); },
      destroy: function () { strips.forEach(function (s) { s.el.remove(); }); }
    };
  }

  /* ------------------------------------------------------------------ */
  /* Shared loop                                                         */
  /* ------------------------------------------------------------------ */
  function mount(root, options) {
    var o = Object.assign({}, options);
    var parts = [];
    [].forEach.call(root.querySelectorAll("[data-scatter]"), function (el) { parts.push(scatter(el, o.scatter)); });
    [].forEach.call(root.querySelectorAll("[data-counter]"), function (el) { parts.push(counter(el, o.counter)); });

    var raf = 0, last = performance.now(), alive = true;
    function measure() { parts.forEach(function (p) { p.measure(); }); }
    function loop(now) {
      if (!alive) return;
      var dt = Math.min(now - last, 100); last = now;
      parts.forEach(function (p) { p.frame(dt); });
      raf = requestAnimationFrame(loop);
    }
    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (alive) measure(); });
    global.addEventListener("resize", measure);
    global.addEventListener("load", measure);
    raf = requestAnimationFrame(loop);
    root.classList.add("ss-ready");

    return {
      seek: function (i, v) { parts[i] && parts[i].seek(v); },
      destroy: function () {
        alive = false; cancelAnimationFrame(raf);
        global.removeEventListener("resize", measure);
        global.removeEventListener("load", measure);
        parts.forEach(function (p) { p.destroy(); });
      }
    };
  }

  global.ScatterStats = { mount: mount, scatter: scatter, counter: counter };
})(window);
