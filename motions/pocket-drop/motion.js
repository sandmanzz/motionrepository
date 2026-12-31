/*
 * Pocket Drop — small pictures sitting inside a sentence fall out of it as you scroll, tumble down the page and land in a tray.
 * Rebuilt from the homepage of Butter (butter.video).
 *
 *   PocketDrop.mount(root, { items, ... }) → { landed, measure(), destroy() }
 *
 * Each tile knows two places in the page: its gap in the sentence and its slot in the tray. Scroll gives every tile its own
 * progress, a little later than the one before; the path is a straight line plus a sideways swing, and the last sixth is a bounce.
 * Tiles are absolutely placed in the page, so between landing and leaving nothing has to run.
 */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function back(t) { var c = 1.9; t = clamp(t, 0, 1) - 1; return 1 + (c + 1) * t * t * t + c * t * t; }

  function mount(root, options) {
    var o = Object.assign({
      items: [],            // [{ name, src, tile: [light, dark], fit, kg }]
      start: .1,            // the first tile lets go after this much scroll, in stage heights
      span: .62, gap: .05,  // scroll per fall, delay from tile to tile
      swing: .16,           // sideways swing in screen widths
      turns: [-1, 1, -1, 1, 1, -1],     // which way each one tumbles
      smooth: 9, onLand: null
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches, html = root.innerHTML, N = o.items.length;
    function $(s) { return root.querySelector("[data-pd-" + s + "]"); }
    var say = $("say"), tray = $("tray"), slots = $("slots"), fly = $("fly"), count = $("count"), weight = $("weight");

    // words get their own span, so the sentence can colour in one by one
    var words = [], seats = []; Array.from(say.childNodes).forEach(function (n) {
      if (n.nodeType !== 3) { seats[+n.dataset.pdItem] = n; words.push({ el: n, tile: +n.dataset.pdItem }); return; }
      n.textContent.split(/(\s+)/).forEach(function (w) { if (!w) return; if (/^\s+$/.test(w)) { say.insertBefore(document.createTextNode(" "), n); return; } var s = document.createElement("span"); s.textContent = w; say.insertBefore(s, n); words.push({ el: s, tile: -1 }); }); n.remove();
    });
    var pads = o.items.map(function (it) { var li = document.createElement("li"), i = document.createElement("i"), s = document.createElement("span"); s.textContent = it.name; li.append(i, s); slots.appendChild(li); return { el: li, box: i }; });
    var tiles = o.items.map(function (it) {
      var t = document.createElement("div"), d = document.createElement("div"), s = document.createElement("div"), m = new Image(); t.className = "pd__tile"; d.className = "pd__drop"; s.className = "pd__skin"; m.src = it.src; m.alt = ""; s.style.setProperty("--a", it.tile[0]); s.style.setProperty("--b", it.tile[1]); s.style.setProperty("--fit", it.fit || .8);
      s.appendChild(m); t.append(d, s); fly.appendChild(t); return { el: t, shade: d, skin: s, from: [0, 0, .2], to: [0, 0], p: -1, in: false, kg: it.kg || 0 };
    });

    var W = 1, H = 1, top = 0, size = 1, begin = 0, target = 0, y = 0, raf = 0, then = 0, alive = true, seen = true, born = reduced ? 99 : 0, landed = -1;
    function measure() {
      var r = root.getBoundingClientRect(); W = r.width; H = global.innerHeight; top = r.top + global.scrollY; function mid(e) { var q = e.getBoundingClientRect(); return [q.left - r.left + q.width / 2, q.top - r.top + q.height / 2, q.width, q.height]; }
      size = pads[0].box.getBoundingClientRect().width * .985; root.style.setProperty("--pd-size", size.toFixed(1) + "px");
      tiles.forEach(function (t, k) { var a = mid(seats[k]), b = mid(pads[k].box); t.from = [a[0], a[1], a[3] / size]; t.to = b; t.p = -1; });
      // the last tile lands when the tray stands in the middle of the screen
      var q = tray.getBoundingClientRect(), rest = q.top - r.top + q.height / 2 - H * .5, need = (o.span + o.gap * (N - 1)) * H; begin = Math.max(o.start * H, rest - need * .98);
    }

    function render() {
      var n = 0, kg = 0, busy = born < 1.7;
      words.forEach(function (w, k) { var on = born > .1 + k * .022; if (w.on !== on) { w.on = on; if (w.tile < 0) { w.el.style.opacity = on ? 1 : .12; w.el.style.color = on ? "" : "#8a6bd8"; } } });
      tiles.forEach(function (t, k) {
        var p = clamp((y - begin - k * o.gap * H) / (o.span * H), 0, 1); if (reduced) p = p < .5 ? 0 : 1; if (p === t.p && !busy) { if (p >= .84) { n++; kg += t.kg; } return; } t.p = p;
        var pop = back((born - .35 - k * .11) / .55), e = clamp(p / .84, 0, 1), f = ease(e), fall = mix(f, e * e, .45), dir = o.turns[k % o.turns.length], hit = clamp((p - .84) / .16, 0, 1), sq = hit > 0 && hit < 1 ? Math.sin(hit * Math.PI * 2) * (1 - hit) * .13 : 0;
        var x = mix(t.from[0], t.to[0], f) + Math.sin(e * Math.PI) * dir * o.swing * W * .6, v = mix(t.from[1], t.to[1], fall), s = mix(t.from[2], 1, ease(e * 1.5)) * pop, a = dir * (Math.sin(e * Math.PI) * 26 + (e < 1 ? e * (1 - e) * 60 : 0));
        t.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + (v + sq * size * .5).toFixed(1) + "px,0) rotate(" + a.toFixed(2) + "deg) scale(" + (s * (1 + sq)).toFixed(4) + "," + (s * (1 - sq)).toFixed(4) + ")"; t.shade.style.opacity = (Math.sin(e * Math.PI) * .34).toFixed(3); t.el.style.zIndex = p > 0 && p < 1 ? 2 : 1;
        var in_ = p >= .84; if (in_) { n++; kg += t.kg; } if (in_ !== t.in) { t.in = in_; pads[k].el.classList.toggle("is-in", in_); }
      });
      if (n !== landed) { landed = n; count.textContent = n; weight.textContent = kg.toFixed(1); if (o.onLand) o.onLand(n); }
      return busy;
    }
    function frame(now) {
      raf = 0; if (!alive) return; var dt = Math.min(.05, (now - (then || now)) / 1000); then = now; if (born < 99) born += dt; y += (target - y) * (reduced ? 1 : 1 - Math.exp(-o.smooth * dt)); if (Math.abs(target - y) < .2) y = target;
      var busy = render(); if (seen && !document.hidden && (busy || y !== target)) raf = requestAnimationFrame(frame); else then = 0;
    }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }
    function onScroll() { target = global.scrollY - top; wake(); }
    function again() { if (!alive) return; measure(); onScroll(); render(); }
    global.addEventListener("scroll", onScroll, { passive: true }); document.addEventListener("visibilitychange", wake);
    var ro = new ResizeObserver(again); ro.observe(root);
    var io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }); io.observe(root);
    measure(); onScroll(); y = target; render(); wake(); if (document.fonts) document.fonts.ready.then(again);

    return {
      get landed() { return landed; }, measure: again,
      destroy: function () { alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); global.removeEventListener("scroll", onScroll); document.removeEventListener("visibilitychange", wake); root.innerHTML = html; }
    };
  }

  global.PocketDrop = { mount: mount };
})(window);
