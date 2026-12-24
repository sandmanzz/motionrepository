/*
 * Akaru Projects Scroll
 * Half-screen hero + 3 colored project panels "peeking" in from the right. On scroll:
 *   0–5    the whole track shifts left; panels 2 & 3 catch up (accordion-style), photos grow & rise to the top of the panel.
 *   5–8    the last panel + project list shrink 50% from the top-left corner → become the left column.
 *   5–13.5 the left column scrolls up (parallax photos), on the right the title + skills list appear with their lines drawing in.
 *
 * Timeline copied from the original GSAP. On the original site one unit ≈ 0.79 screens of scroll
 * (a 16.5-unit timeline in a 14-screen-tall section), so the pacing here is matched via --ak-unit.
 *
 * Performance: all measurements are read once in measure() (resize/font load). The per-frame loop only
 * reads scrollY and then WRITES transforms — no layout reads mid-frame (no layout thrash).
 *
 * AkaruProjects.mount(root, options) → { seek, destroy }
 *
 * The maths of the timeline is also exported on its own (ease, seg, lerp, catchUp, arrive, corner, follow), so
 * another layout can run the same accordion on either axis, with any number of panels and from any input.
 */
(function (global) {
  "use strict";

  var ease = {
    p1Out: function (p) { return 1 - (1 - p) * (1 - p); },                  // power1.out
    p1InOut: function (p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }, // power1.inOut
    p2Out: function (p) { return 1 - Math.pow(1 - p, 3); },                  // power2.out
    p3Out: function (p) { return 1 - Math.pow(1 - p, 4); }                   // power3.out
  };
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(t, a, d, e) { var p = clamp01((t - a) / d); return e ? e(p) : p; }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function px(v) { return Math.round(v * 10) / 10; }

  /* ---------- the accordion, free of markup ----------
   * `ft` counts the panels that have arrived. Every panel starts moving at once and each has its own distance and its
   * own time, so the later ones start tucked under or over their neighbours and catch up faster. */
  function catchUp(from, ft, by) { return by > 0 ? lerp(from, 0, clamp01(ft / by)) : 0; }

  /* the picture of panel i: it grows, drops (in rem, 1/144 of the screen width) and zooms out until its panel is in place */
  var PICTURE = [[0.6, 5, 1.4], [0.4, 25, 1.6], [0.2, 35, 1.8]];         // later panels reuse the last row
  function arrive(ft, i) {
    var p = clamp01(ft / (i + 1)), from = PICTURE[Math.min(i, PICTURE.length - 1)];
    return { p: p, scale: lerp(from[0], 1, p), drop: lerp(from[1], 0, p), zoom: lerp(from[2], 1, p) };
  }

  /* the whole scene shrinking into its transform-origin corner, d units long from t = a */
  function corner(t, a, d, to) { return lerp(1, to, seg(t, a, d, ease.p1InOut)); }

  /* Smoothed value that chases target() and calls render(value) only when it changed.
   * smooth = lerp per frame at 60 fps, frame-rate independent (1 = none). tick(dt) runs on every frame, before the step. */
  function follow(o) {
    var cur = o.start != null ? o.start : o.target(), last = NaN, prev = 0, raf = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (o.skip && o.skip()) return;
      var dt = prev ? Math.min(100, now - prev) : 16.7; prev = now;
      if (o.tick) o.tick(dt / 1000);
      var tg = o.target();
      if (o.smooth >= 1) cur = tg;
      else {
        cur += (tg - cur) * (1 - Math.pow(1 - o.smooth, dt / 16.7));
        if (Math.abs(tg - cur) < 0.0002) cur = tg;
      }
      if (Math.abs(cur - last) < 0.00005) return; // idle → write nothing
      last = cur;
      o.render(cur);
    }
    raf = requestAnimationFrame(frame);
    return {
      value: function () { return cur; },
      jump: function (v) { cur = last = v; o.render(v); },
      invalidate: function () { last = NaN; },
      stop: function () { cancelAnimationFrame(raf); }
    };
  }

  var TUCK = [0, -31, -87];   // vw the panels start tucked over their neighbour

  var DEFAULTS = {
    units: 14,     // timeline length used (0 → 14)
    unit: 0.79,    // 1 unit = 0.79 × screen height of scroll (original site pacing)
    smooth: 0.1,   // progress lerp per frame @60fps, mimics Lenis (lerp 0.1). 1 = no smoothing
    mobile: 900    // below this width: static stacked layout
  };

  function mount(root, options) {
    var o = Object.assign({}, DEFAULTS, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var win = root.ownerDocument.defaultView || global;
    var docEl = root.ownerDocument.documentElement;

    var $ = function (s) { return root.querySelector(s); };
    var $$ = function (s) { return Array.from(root.querySelectorAll(s)); };

    var track = $(".ak__track");
    var list = $(".ak__list");
    var desc = $(".ak__desc");
    var lines = $$(".ak__skillLine");
    var cards = $$(".ak__card").map(function (c) {
      return { img: c.querySelector("img"), inner: c.querySelector(".ak__cardInner") };
    });
    var F = $$(".ak__feat").map(function (f) {
      return {
        el: f,
        bg: f.querySelector(".ak__featBg"),
        img: f.querySelector(".ak__featImg"),
        pic: f.querySelector(".ak__featImg img"),
        slide: Array.from(f.querySelectorAll(".ak__featDetails, .ak__featBtn")),
        left: 0,
        shown: false
      };
    });

    root.style.setProperty("--ak-units", o.units);
    root.style.setProperty("--ak-unit", o.unit * 100 + "vh");

    /* ---------- measurements: read once ---------- */
    var M = {};
    function measure() {
      M.w = win.innerWidth;
      M.h = win.innerHeight;
      M.vw = M.w / 100;
      M.rem = M.w / 144;   // original site: html font-size = 10px at 1440 width → 1rem = 1/144 of screen width
      M.mobile = M.w < o.mobile;
      root.classList.toggle("ak--static", M.mobile);
      if (M.mobile) return;
      M.top = root.getBoundingClientRect().top + win.scrollY;
      M.span = Math.max(1, root.offsetHeight - M.h);
      M.trackEnd = track.offsetWidth - M.w;   // not scrollWidth: transformed children would inflate it
      M.listH = list ? list.offsetHeight : 0;
      var c = $(".ak__featContent");
      M.u = c ? c.offsetHeight : M.h * 0.34;
      F.forEach(function (f) { f.left = f.el.offsetLeft; });
      if (loop) loop.invalidate();
    }

    /* ---------- intro on load ---------- */
    root.classList.add("ak--intro");
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add("ak--in"); }); });

    /* ---------- render: write only ---------- */
    var appeared = false;
    function render(t) {
      var a = seg(t, 0, 5, ease.p1Out);                                     // 0–5 track to the left
      var tx = -M.trackEnd * a;
      var lift = seg(t, 5, 8.5, ease.p1InOut) * (M.h - M.listH * 0.5);       // 5–13.5 rise
      track.style.transform = "translate3d(" + px(tx) + "px," + px(lift) + "px,0)";

      // accordion 3 units, linear inside — but its progress runs with power3.out (measured from the original site:
      // the panel is almost done when the track is only 65% through)
      var ft = ease.p3Out(clamp01(t / 5)) * 3;
      var sc = corner(t, 5, 3, 0.5);                                   // 5–8 scale to 0.5
      for (var i = 0; i < F.length; i++) {
        var f = F[i];
        var x = catchUp(TUCK[i], ft, i) * M.vw;
        f.el.style.transform = "translate3d(" + px(x) + "px,0,0) scale(" + sc.toFixed(4) + ")";

        var pic = arrive(ft, i), p = pic.p;
        f.img.style.transform = "translate3d(0," + px(pic.drop * M.rem) + "px,0) scale(" + pic.scale.toFixed(4) + ")";
        f.pic.style.transform = "scale(" + pic.zoom.toFixed(4) + ")";
        if (i === 2) {
          f.bg.style.transform = "scaleX(" + lerp(0.2, 1, p).toFixed(4) + ")";
          var sx = "translate3d(" + px(lerp(-70, 0, p) * M.rem) + "px,0,0)";
          for (var k = 0; k < f.slide.length; k++) f.slide[k].style.transform = sx;
        }
        // panel title appears once the panel has passed 45% of the screen (calculated, not measured)
        var show = f.left + tx + x < M.w * 0.45;
        if (show !== f.shown) { f.shown = show; f.el.classList.toggle("is-shown", show); }
      }

      if (list) {
        list.style.transform = "translate3d(0," + px(lift) + "px,0) scale(" + sc.toFixed(4) + ")";
        var par = "translate3d(0," + px(lerp(-9, 9, seg(t, 5, 8.5)) * M.rem) + "px,0)";
        var up = seg(t, 5, 1, ease.p1InOut);
        for (var j = 0; j < cards.length; j++) {
          if (cards[j].img) cards[j].img.style.transform = par;
          if (j < 2) cards[j].inner.style.transform = "translate3d(0," + px(lerp(M.u, 0, up)) + "px,0)";
        }
      }

      var w = seg(t, 3.5, 6, ease.p1InOut);                                  // skill lines
      var total = 1 + 0.15 * (lines.length - 1);
      for (var l = 0; l < lines.length; l++) {
        lines[l].style.transform = "scaleX(" + ease.p2Out(clamp01(w * total - l * 0.15)).toFixed(4) + ")";
      }
      var on = t >= 7.5;
      if (on !== appeared) { appeared = on; desc.classList.toggle("is-in", on); }
    }

    /* ---------- loop: read scrollY → lerp → write ---------- */
    var loop = null;
    function target() { return clamp01((win.scrollY - M.top) / M.span) * o.units; }

    var rszT = 0;
    function onResize() { clearTimeout(rszT); rszT = setTimeout(measure, 80); }

    measure();
    loop = follow({
      target: target, render: render, start: M.mobile ? 0 : target(),
      smooth: reduced ? 1 : o.smooth, skip: function () { return M.mobile; }
    });
    win.addEventListener("resize", onResize);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    win.addEventListener("load", measure);

    return {
      // render directly at unit t (0..units) without smoothing — for debugging / external control
      seek: function (t) { if (!M.mobile) loop.jump(t); },
      destroy: function () {
        loop.stop();
        clearTimeout(rszT);
        win.removeEventListener("resize", onResize);
        win.removeEventListener("load", measure);
        root.classList.remove("ak--intro", "ak--in", "ak--static");
        root.querySelectorAll("[style]").forEach(function (e) { e.style.transform = ""; });
      }
    };
  }

  global.AkaruProjects = {
    mount: mount,
    ease: ease, clamp01: clamp01, seg: seg, lerp: lerp, px: px,
    catchUp: catchUp, arrive: arrive, corner: corner, follow: follow
  };
})(window);
