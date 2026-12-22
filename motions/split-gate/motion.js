/*
 * Split Gate — three full-screen scenes that tear open into each other, scrubbed by scroll.
 * Rebuilt from the homepage of Monument (monument.tv):
 *   1 → 2  a ragged edge rises from the bottom (six-point clip-path, every corner on its own clock)
 *          while the four cut-out layers of one photo climb at different speeds
 *   2 → 3  scene 2 splits at its horizontal rule: the upper half slides up, the lower half down, and
 *          scene 3 tears open from that line
 *
 *   SplitGate.mount(root, { smooth, snap, enter, hold, exit, rest, onUpdate }) → { progress, measure(), destroy() }
 *
 * Markup: root[data-sg] is the tall section, [data-sg-stage] its sticky stage, holding
 *   [data-sg-a]                 scene 1, static
 *   [data-sg-shade]             dark veil between scene 1 and 2
 *   [data-sg-b] > [data-sg-content]   scene 2; the content is cloned once to make the second half
 *       [data-sg-layers] > img*n      parallax layers, back to front (the first one is the full photo)
 *       [data-sg-box]                 everything above the photo
 *       [data-sg-origin]              its top edge is the line scene 2 splits at
 *       [data-sg-in="top|bottom"][data-sg-at="2.35"]   flies in from beyond that stage edge
 *       [data-sg-tilt="-3"]           starts rotated, settles straight
 *       [data-sg-grow="x|y"]          rule that draws itself
 *   [data-sg-c] > [data-sg-title] > span > span*n      scene 3; words arrive from the middle outwards
 *
 * All times (data-sg-at, delays, durations) are the original timeline's units, not seconds: scroll
 * drives them. Pure helpers are exported too: gate(), layerOffset(), span(), tween(), EASE.
 * Layout is read only in measure(); frames write clip-path, transform and opacity.
 */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function inOut(n) { return function (t) { return t < .5 ? Math.pow(2 * t, n) / 2 : 1 - Math.pow(2 - 2 * t, n) / 2; }; }
  function out(n) { return function (t) { return 1 - Math.pow(1 - t, n); }; }
  // GSAP's Quad / Quart
  var EASE = { quad: inOut(2), quart: inOut(4), quadOut: out(2), quartOut: out(4) };

  // eased 0-1 progress of a tween that starts at `at` and lasts `dur`, at timeline time t
  function span(t, at, dur, ease) { return (ease || EASE.quad)(clamp((t - at) / dur, 0, 1)); }

  /* ---------- gates: ragged clip-path polygons, p 0 (shut) → 1 (open) ---------- */
  function poly(points) {
    return "polygon(" + points.map(function (q) { return q[0].toFixed(2) + "% " + q[1].toFixed(2) + "%"; }).join(",") + ")";
  }
  var GATES = {
    rise: function (t) {
      return [
        [0, 100 - 100 * span(t, .9, 1.1, EASE.quart)],
        [lerp(27.7, 10, span(t, 0, 2)), 100 - 100 * span(t, .65, 1.35, EASE.quart)],
        [lerp(92.7, 75, span(t, 0, 2, EASE.quart)), 100 - 100 * span(t, 0, 2)],
        [100, 100 - 100 * span(t, .25, 1.75)],
        [100, 100], [0, 100]
      ];
    },
    middle: function (t, origin) {
      function up(at, dur) { return origin * (1 - span(t, at, dur, EASE.quart)); }
      function down(at, dur) { return origin + (100 - origin) * span(t, at, dur, EASE.quart); }
      var k = span(t, 0, 2, EASE.quart);
      return [
        [0, up(.5, 1.5)], [lerp(45.6, 35, k), up(0, 2)], [100, up(.2, 1.8)],
        [100, down(.7, 1.3)], [lerp(43, 30, k), down(0, 2)], [0, down(.3, 1.7)]
      ];
    }
  };
  function gate(kind, p, origin) { return poly(GATES[kind](clamp(p, 0, 1) * 2, origin == null ? 50 : origin)); }

  // how far below its place layer i of n starts, in % of its own height (back layer travels furthest)
  function layerOffset(i, n) { return 10 + Math.pow(2.5, n - i); }

  // plain time tween for click / drag variants; returns a cancel function
  function tween(ms, onStep, onDone, ease) {
    var id = 0, t0 = 0;
    function step(now) {
      t0 = t0 || now;
      var t = ms > 0 ? clamp((now - t0) / ms, 0, 1) : 1;
      onStep((ease || EASE.quad)(t));
      if (t < 1) id = requestAnimationFrame(step); else if (onDone) onDone();
    }
    id = requestAnimationFrame(step);
    return function () { cancelAnimationFrame(id); };
  }

  /* ---------- the three-scene scroller ---------- */
  function mount(root, options) {
    var o = Object.assign({
      smooth: 8,                          // scroll lerp rate, 1/s
      enter: 3.1, hold: .7, exit: 1.6, rest: .8,   // lengths in stage heights
      snap: .3,                           // let go past this share of a transition and it finishes itself; 0 = off
      snapMs: 1750,
      onUpdate: null                      // fn({ progress, enter, exit })
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var stage = root.querySelector("[data-sg-stage]"), shade = root.querySelector("[data-sg-shade]");
    var sceneB = root.querySelector("[data-sg-b]"), sceneC = root.querySelector("[data-sg-c]");
    var content = sceneB.querySelector("[data-sg-content]"), title = sceneC.querySelector("[data-sg-title]");
    var words = Array.from(title.querySelectorAll(":scope > span > span"));

    var clone = content.cloneNode(true);  // the upper half; only shown while the scene splits
    clone.setAttribute("aria-hidden", "true"); clone.inert = true;
    sceneB.appendChild(clone);
    function parts(el, dir) {
      var all = function (s) { return Array.from(el.querySelectorAll(s)); };
      return {
        el: el, dir: dir, wrap: el.querySelector("[data-sg-layers]"), box: el.querySelector("[data-sg-box]"),
        layers: Array.from(el.querySelector("[data-sg-layers]").children),
        fly: all("[data-sg-in]").map(function (n) { return { el: n, side: n.dataset.sgIn, at: +n.dataset.sgAt || 2.25, d: 0 }; }),
        tilt: all("[data-sg-tilt]").map(function (n) { return { el: n, deg: +n.dataset.sgTilt }; }),
        grow: all("[data-sg-grow]").map(function (n) { return { el: n, axis: n.dataset.sgGrow.toUpperCase() }; })
      };
    }
    var lower = parts(content, 1), upper = parts(clone, -1), halves = [lower, upper];

    var H = 1, unit = 1, top = 0, origin = 50, target = 0, prog = 0;
    var total = o.enter + o.hold + o.exit + o.rest;
    var raf = 0, last = 0, alive = true, drawn = { e: -1, x: -1 }, idle = 0, stopSnap = null;
    root.style.height = (total + 1) * 100 + "vh";

    /* ---------- measure (the only layout reads) ---------- */
    function measure() {
      halves.forEach(function (h) {
        h.box.style.transform = "none";
        h.fly.forEach(function (f) { f.el.style.transform = "none"; });
        h.tilt.forEach(function (q) { q.el.style.transform = "none"; });
      });
      var sr = stage.getBoundingClientRect();
      H = sr.height;
      origin = (content.querySelector("[data-sg-origin]").getBoundingClientRect().top - sr.top) / H * 100;
      lower.fly.forEach(function (f, i) {
        var r = f.el.getBoundingClientRect();
        f.d = upper.fly[i].d = f.side === "top" ? -(r.bottom - sr.top) - 20 : sr.bottom - r.top + 20;
      });
      top = root.getBoundingClientRect().top + global.scrollY;
      unit = Math.max(1, root.offsetHeight - H) / total;   // px of scroll per timeline stage-height
      content.style.clipPath = clone.style.clipPath = "none";
      drawn.e = drawn.x = -1;
      render();
    }

    /* ---------- render (writes only) ---------- */
    function renderEnter(p) {
      var t = p * 3.8;
      sceneB.style.visibility = p > 0 ? "visible" : "hidden";
      sceneB.style.clipPath = t < 2 ? gate("rise", t / 2) : "none";
      shade.style.opacity = (.75 * span(t, 0, 2, EASE.quart)).toFixed(3);
      halves.forEach(function (h) {
        h.wrap.style.transform = "translate3d(0," + (-6.5 * span(t, 1.65, 2)).toFixed(3) + "%,0)";
        h.fly.forEach(function (f) { f.el.style.transform = "translate3d(0," + (f.d * (1 - span(t, f.at, 1.15, EASE.quadOut))).toFixed(1) + "px,0)"; });
        h.tilt.forEach(function (q) { q.el.style.transform = "rotate(" + (q.deg * (1 - span(t, 2.35, 1.15, EASE.quadOut))).toFixed(3) + "deg)"; });
        h.grow.forEach(function (g) { g.el.style.transform = "scale" + g.axis + "(" + span(t, 1.75, 1.75).toFixed(4) + ")"; });
      });
    }
    function renderExit(p) {
      var t = p * 2.5, splitting = p > 0 && p < 1;
      sceneC.style.visibility = p > 0 ? "visible" : "hidden";
      sceneC.style.clipPath = t < 2 ? gate("middle", t / 2, origin) : "none";
      clone.style.visibility = splitting ? "inherit" : "hidden";
      content.style.clipPath = splitting ? "inset(" + origin.toFixed(2) + "% 0 0 0)" : "none";
      clone.style.clipPath = "inset(0 0 " + (100 - origin).toFixed(2) + "% 0)";
      halves.forEach(function (h) { h.box.style.transform = "translate3d(0," + (h.dir * 30 * span(t, .5, 2)).toFixed(3) + "%,0)"; });
      title.style.transform = "scale(" + lerp(.85, 1, span(t, 0, 2)).toFixed(4) + ")";
      var mid = (words.length - 1) / 2;
      words.forEach(function (w, i) {
        var d = Math.abs(i - mid) / (mid || 1);              // 0 in the middle, 1 at the ends
        w.style.transform = "translate3d(0," + ((i < mid ? 105 : -105) * (1 - span(t, .25 + 1.5 * d, .75, EASE.quartOut))).toFixed(2) + "%,0)";
      });
    }
    function renderLayers(e, x) {
      var enter = 1 - span(e * 3.8, 0, 2.7, EASE.quart), exit = span(x * 2.5, 0, 2.5, EASE.quart), n = lower.layers.length;
      halves.forEach(function (h) {
        h.layers.forEach(function (l, i) {
          // lower half: the sky sinks furthest; upper half: the front layer lifts furthest
          var away = h.dir > 0 ? 7 + Math.pow(2, n - i) : -(7 + Math.pow(2, i + 1));
          l.style.transform = "translate3d(0," + (layerOffset(i, n) * enter + away * exit).toFixed(3) + "%,0)";
        });
      });
    }
    function render() {
      var at = prog * total, e = clamp(at / o.enter, 0, 1), x = clamp((at - o.enter - o.hold) / o.exit, 0, 1);
      if (reduced) { e = e > .5 ? 1 : 0; x = x > .5 ? 1 : 0; }
      var moved = e !== drawn.e || x !== drawn.x;
      if (e !== drawn.e) renderEnter(e);
      if (x !== drawn.x) renderExit(x);
      if (moved) { renderLayers(e, x); drawn.e = e; drawn.x = x; }
      if (o.onUpdate) o.onUpdate({ progress: prog, enter: e, exit: x });
    }

    /* ---------- scroll drive ---------- */
    function frame(now) {
      raf = 0; if (!alive) return;
      var dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      prog += (target - prog) * (reduced ? 1 : 1 - Math.exp(-o.smooth * dt));
      if (Math.abs(target - prog) < 5e-5) prog = target;
      render();
      if (prog !== target) raf = requestAnimationFrame(frame); else last = 0;
    }
    function onScroll() {
      target = clamp((global.scrollY - top) / (total * unit), 0, 1);
      if (!raf) raf = requestAnimationFrame(frame);
      clearTimeout(idle);
      if (o.snap && !reduced && !stopSnap) idle = setTimeout(settle, 160);
    }
    // stopped halfway through a transition: finish it, or go back if it had barely started
    function settle() {
      var at = target * total, exitAt = o.enter + o.hold;
      var from = at > 0 && at < o.enter ? 0 : at > exitAt && at < exitAt + o.exit ? exitAt : null;
      if (from === null) return;
      var len = from ? o.exit : o.enter, y0 = global.scrollY, y1 = top + (from + ((at - from) / len > o.snap ? len : 0)) * unit;
      if (Math.abs(y1 - y0) < 2) return;
      stopSnap = tween(o.snapMs, function (k) { global.scrollTo({ top: lerp(y0, y1, k), behavior: "instant" }); }, function () { stopSnap = null; });
    }
    function interrupt() { clearTimeout(idle); if (stopSnap) { stopSnap(); stopSnap = null; } }

    var HANDS = ["wheel", "touchstart", "pointerdown", "keydown"];
    function onResize() { interrupt(); measure(); onScroll(); }
    var ro = new ResizeObserver(onResize);
    ro.observe(stage); ro.observe(document.body);
    global.addEventListener("scroll", onScroll, { passive: true });
    HANDS.forEach(function (n) { global.addEventListener(n, interrupt, { passive: true }); });
    measure(); onScroll(); prog = target; render();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (alive) onResize(); });

    return {
      get progress() { return prog; },
      measure: measure,
      destroy: function () {
        alive = false; cancelAnimationFrame(raf); interrupt(); ro.disconnect();
        global.removeEventListener("scroll", onScroll);
        HANDS.forEach(function (n) { global.removeEventListener(n, interrupt); });
        clone.remove();
      }
    };
  }

  global.SplitGate = { mount: mount, gate: gate, layerOffset: layerOffset, span: span, tween: tween, EASE: EASE };
})(window);
