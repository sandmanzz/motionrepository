/*
 * Tape Seam — two sections held together by a wavy strip of tape with running type on it, and an opening of rings of colour.
 * Rebuilt from the homepage of Sweet Tape (sweet-tape.com).
 *
 *   TapeSeam.mount(root, { ... }) → { measure(), destroy() }
 *
 * The seam is one SVG path, y = A · sin(kx + φ), drawn three times: as a second strip behind, as the tape and as the line the
 * type stands on. Scroll moves φ and the start of the type, so the wave and the words travel at different speeds.
 * Under the path the colour of the next section is filled in, so the joint itself is a wave.
 */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function inOut(t) { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function back(t) { t = clamp(t, 0, 1) - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t; }
  var NS = "http://www.w3.org/2000/svg", serial = 0;
  function svg(tag, at, host) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (host) host.appendChild(e); return e; }

  function mount(root, options) {
    var o = Object.assign({
      rings: ["#ff4b33", "#ff8a1f", "#ffd21f", "#b6e03a", "#6fd0ff", "#1f4bd8"],
      load: true, logo: 620, sweep: 900,      // ms the name stands, ms for one ring to cross the page
      tape: .135, wave: .085,                 // width of the tape and height of the wave, in page widths
      run: .55,                               // how far the type runs per screen of scroll, in page widths
      drift: 26,                              // px per second it runs by itself
      tilt: 5                                 // letters lean this many degrees at most
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches, html = root.innerHTML, alive = true, raf = 0, then = 0, W = 1, H = 1, clock = 0, top = 0;
    function all(s) { return Array.from(root.querySelectorAll(s)); }
    var hero = root.querySelector("[data-ts-hero]"), load = root.querySelector("[data-ts-load]"), born = -1;

    /* ---------- letters ---------- */
    var heads = all("[data-ts-pop]"); heads.forEach(function (h) {
      var n = 0, text = h.textContent.trim(); h.setAttribute("aria-label", text); h.textContent = "";
      text.split(" ").forEach(function (w, i) { if (i) h.appendChild(document.createTextNode(" ")); var box = document.createElement("span"); box.className = "ts__word"; box.setAttribute("aria-hidden", "true"); Array.from(w).forEach(function (c) { var m = document.createElement("span"), s = document.createElement("span"); m.className = "ts__pop"; s.textContent = c; s.style.setProperty("--n", n); s.style.setProperty("--a", (Math.sin(n * 2.7 + 1) * o.tilt).toFixed(1) + "deg"); m.appendChild(s); box.appendChild(m); n++; }); h.appendChild(box); });
    });
    var io = new IntersectionObserver(function (l) { l.forEach(function (e) { if (e.isIntersecting && !(hero.contains(e.target) && born >= 0)) { e.target.classList.add("is-up"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -12% 0px" });

    /* ---------- seams ---------- */
    var seams = all("[data-ts-seam]").map(function (el) {
      var id = "ts" + (++serial), s = svg("svg", { "aria-hidden": "true" }, el), next = el.nextElementSibling, before = el.previousElementSibling, defs = svg("defs", {}, s), line = svg("path", { id: id, fill: "none" }, defs), shade = svg("filter", { id: id + "s", x: "-5%", y: "-40%", width: "110%", height: "190%" }, defs);
      svg("feDropShadow", { dx: 0, dy: 7, stdDeviation: 7, "flood-color": "#2a1605", "flood-opacity": .32 }, shade);
      // a section with a paper background: the same paper as a pattern, laid so that both meet without a step
      var sheet = null; if (el.dataset.paper) { var z = el.dataset.paperSize.split(" "); sheet = svg("pattern", { id: id + "p", patternUnits: "userSpaceOnUse", width: z[0], height: z[1] }, defs); svg("image", { href: el.dataset.paper, width: z[0], height: z[1], preserveAspectRatio: "none" }, sheet); }
      var ground = svg("path", {}, s), under = svg("g", { filter: "url(#" + id + "s)" }, s), band2 = svg("path", { fill: "none", stroke: el.dataset.back }, under), over = svg("g", { filter: "url(#" + id + "s)" }, s), band = svg("path", { fill: "none", stroke: el.dataset.color }, over), glossA = svg("path", { fill: "none", stroke: "#fff", "stroke-opacity": .28 }, over), glossB = svg("path", { fill: "none", stroke: "#000", "stroke-opacity": .13 }, over);
      var t = svg("text", { fill: el.dataset.ink }, over), p = svg("textPath", { href: "#" + id }, t); p.textContent = (el.dataset.text + "  \u2022  ").replace(/ /g, "\u00a0").repeat(8);
      return { el: el, svg: s, line: line, sheet: sheet, id: id, ground: ground, band2: band2, band: band, glossA: glossA, glossB: glossB, text: t, path: p, next: next, before: before, dir: el.hasAttribute("data-flip") ? -1 : 1, unit: 1 };
    });
    // the wave as cubic pieces; the handles follow the slope, so 24 pieces are smooth at any width
    function curve(A, k, phi, y0, slope, from, to) {
      var n = 24, dx = (to - from) / n, d = "", x, y, m, px, py, pm; function at(v) { y = y0 + A * Math.sin(k * v + phi) + slope * (v - W / 2); m = (A * k * Math.cos(k * v + phi) + slope) * dx / 3; }
      for (var i = 0; i <= n; i++) { x = from + i * dx; at(x); d += i ? "C" + (px + dx / 3).toFixed(1) + " " + (py + pm).toFixed(1) + " " + (x - dx / 3).toFixed(1) + " " + (y - m).toFixed(1) + " " + x.toFixed(1) + " " + y.toFixed(1) : "M" + x.toFixed(1) + " " + y.toFixed(1); px = x; py = y; pm = m; } return d;
    }

    var posters = all("[data-ts-poster]").map(function (e, i) { return { el: e, i: i, open: -1, hero: hero.contains(e) }; });
    function measure() {
      if (!root.clientWidth) return; W = root.clientWidth; H = global.innerHeight; var small = W <= 800, thick = W * o.tape * (small ? 1.75 : 1);
      seams.forEach(function (s) { s.thick = thick; s.A = W * o.wave * (small ? 1.2 : 1); s.box = thick + s.A * 2 + 80; s.svg.setAttribute("width", W); s.svg.setAttribute("height", s.box * 2); s.svg.style.top = -s.box + "px"; s.band.setAttribute("stroke-width", thick); s.band2.setAttribute("stroke-width", thick * .72); s.glossA.setAttribute("stroke-width", thick * .05); s.glossB.setAttribute("stroke-width", thick * .05); s.text.setAttribute("font-size", (thick * .6).toFixed(1)); s.text.setAttribute("dy", (thick * .215).toFixed(1)); s.unit = s.text.getComputedTextLength() / 8 || W; s.ground.setAttribute("fill", s.sheet ? "url(#" + s.id + "p)" : getComputedStyle(s.next).backgroundColor); if (s.sheet) s.sheet.setAttribute("y", s.box); });
      posters.forEach(function (p) { var y = 0, e = p.el; while (e && e !== root) { y += e.offsetTop; e = e.offsetParent; } p.y = y; }); top = root.getBoundingClientRect().top + global.scrollY;
    }
    function paint() {
      var busy = false; seams.forEach(function (s) {
        var y = s.el.getBoundingClientRect().top; if (y < -s.box || y > H + s.box) return; busy = true; var p = reduced ? .5 : 1 - y / H, phi = s.dir * p * 2.1 + s.dir * .4, k = Math.PI * 2 / (W * (W <= 800 ? 1.5 : 1.02)), y0 = s.box, d = curve(s.A, k, phi, y0, s.dir * -.03, -80, W + 80);
        var d2 = curve(s.A * .9, k, phi + 1.5, y0, s.dir * .05, -80, W + 80); s.line.setAttribute("d", curve(s.A, k, phi, y0, s.dir * -.03, -W * .9, W * 1.9)); s.band.setAttribute("d", d); s.band2.setAttribute("d", d2);
        var e = s.thick * .465; s.glossA.setAttribute("d", d); s.glossB.setAttribute("d", d); s.glossA.setAttribute("transform", "translate(0," + -e + ")"); s.glossB.setAttribute("transform", "translate(0," + e + ")");
        s.ground.setAttribute("d", d + "L" + (W + 80) + " " + (s.box + s.A + s.thick) + "L-80 " + (s.box + s.A + s.thick) + "Z"); 
        var run = s.dir * (p * o.run * W + (reduced ? 0 : clock * o.drift)), off = -(((run % s.unit) + s.unit) % s.unit); s.path.setAttribute("startOffset", (W * .2 + off).toFixed(1));
      });
      return busy;
    }
    // posters drop flat against the wall as they come into view
    function hang() { var sy = global.scrollY - top; posters.forEach(function (p) { var t; if (p.hero) t = born < 0 ? 1 : clamp((born - o.logo - o.sweep * .9 - p.i * 130) / 620, 0, 1); else t = clamp((sy + H * .96 - p.y - (p.i % 2) * H * .05) / (H * .34), 0, 1); if (reduced) t = 1; var open = 1 - (p.hero ? back(t) : inOut(t)); open = Math.max(-.12, open); if (Math.abs(open - p.open) < .0005) return; p.open = open; p.el.style.setProperty("--open", open.toFixed(4)); }); }

    /* ---------- opening ---------- */
    var rings = []; if (o.load && !reduced && global.scrollY < 40 && load) { born = 0; load.classList.add("is-on"); o.rings.forEach(function (c) { var i = document.createElement("i"); i.style.background = c; load.insertBefore(i, load.lastElementChild); rings.push(i); }); rings[0].style.clipPath = "none"; rings.slice(1).forEach(function (r) { r.style.clipPath = "circle(0 at 50% 100%)"; }); }
    function open_() {
      var name = load.lastElementChild, R = Math.hypot(W / 2, H * 1.35) * 1.04, a = clamp(born / 420, 0, 1); name.style.transform = "translateY(-50%) perspective(700px) rotateX(" + ((1 - back(a)) * 95).toFixed(1) + "deg)"; name.style.opacity = Math.min(1, a * 3); var t0 = born - o.logo, at = "px at 50% " + (H * 1.3).toFixed(0) + "px";
      rings.forEach(function (r, i) { if (!i) return; r.style.clipPath = "circle(" + (H * .3 + (R - H * .3) * inOut((t0 - i * 75) / o.sweep) - 1).toFixed(0) + at + ")"; });
      // the page is the last ring: a hole that grows in the stack
      var g = (H * .3 + (R - H * .3) * inOut((t0 - rings.length * 75) / o.sweep) - 1); load.style.webkitMaskImage = load.style.maskImage = "radial-gradient(circle " + g.toFixed(0) + at + ",transparent calc(100% - 1px),#000 100%)"; name.style.opacity = t0 > o.sweep * .42 ? 0 : name.style.opacity;
      if (t0 > o.sweep * .62) hero.querySelector("[data-ts-pop]").classList.add("is-up"); if (t0 > o.sweep + rings.length * 75 + 30) { load.remove(); rings = []; }
    }

    function frame(now) {
      raf = 0; if (!alive) return; var dt = Math.min(50, now - (then || now)); then = now; clock += dt / 1000; if (born >= 0) { born += dt; if (rings.length) open_(); }
      var busy = paint(); hang(); if (!document.hidden && ((born >= 0 && born < o.logo + o.sweep * 2 + 900) || (busy && !reduced))) raf = requestAnimationFrame(frame); else then = 0;
    }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }
    function again() { if (!alive) return; measure(); wake(); }
    global.addEventListener("scroll", wake, { passive: true }); document.addEventListener("visibilitychange", wake); var ro = new ResizeObserver(again); ro.observe(root); global.addEventListener("resize", again);
    measure(); heads.forEach(function (h) { io.observe(h); }); wake(); if (document.fonts) document.fonts.ready.then(again);

    return {
      measure: again,
      destroy: function () { alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); global.removeEventListener("scroll", wake); global.removeEventListener("resize", again); document.removeEventListener("visibilitychange", wake); root.innerHTML = html; }
    };
  }

  global.TapeSeam = { mount: mount };
})(window);
