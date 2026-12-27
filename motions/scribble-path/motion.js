/*
 * Scribble Path — a hand-drawn line loops down the page and "switches on" each service as it passes.
 * Source: two26.studio services section (Webflow + GSAP ScrollTrigger + DrawSVG), rebuilt without libraries.
 *
 * One scrubbed timeline, driven by scroll:
 *   progress P = (0.7·vh − sectionTop) / sectionHeight   (ScrollTrigger "top 70%" → "bottom 70%")
 *   smoothed like scrub: 1.2 (exponential follow, τ ≈ 0.3 s)
 *   timeline time T = P · 1.12   (the timeline is 1.12 long because the last pill ends after the line)
 *   - dark line: draws 0 → 100 % over T 0 → 1, linear, over a faint copy of itself (opacity .25)
 *   - service i (of n): point = i/(n−1), start = max(0, point − .04)
 *       icon:  width 0 → natural, scale 0 → 1, opacity 0 → 1, .14 long, back.out(3.5)   (the two words get pushed apart)
 *       pill:  scale 0 → 1, rotate 0 → −5° (option tilt), opacity, .14 long from start + .02, back.out(3.5)
 *
 * ScribblePath.mount(root, options) → { destroy, seek(P) }
 */
(function () {
  "use strict";

  var DEFAULTS = {
    start: 0.7,          // viewport fraction where the section top starts the timeline
    end: 0.7,            // viewport fraction where the section bottom ends it
    scrub: 0.3,          // s time constant of the smoothing (≈ GSAP scrub 1.2)
    step: 0.14,          // duration of one service pop (timeline units)
    lead: 0.04,          // a service starts this much before the line reaches its point
    backOut: 3.5,
    tilt: 5,             // degrees the pill leans to the left at rest
    // concept hooks (off by default, so the original is unchanged)
    points: null,        // [fraction of the line per service]; default evenly spaced i/(n−1)
    onRender: null       // function (T, line, L) → called every render with the timeline time (line drawn to clamp(T))
  };

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function mount(root, options) {
    var o = {}, k;
    for (k in DEFAULTS) o[k] = DEFAULTS[k];
    for (k in options || {}) o[k] = options[k];
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function back(p) { var s = o.backOut; p = p - 1; return p * p * ((s + 1) * p + s) + 1; }

    var layers = Array.prototype.slice.call(root.querySelectorAll(".sp-layer")).map(function (l) {
      return { icon: l.querySelector(".sp-icon"), pill: l.querySelector(".sp-pill"), w: 0, lastI: -1, lastP: -1 };
    });
    var paths = Array.prototype.slice.call(root.querySelectorAll("[data-sp-line]"));
    // the last pill starts at 1 − lead + .02 and lasts one step → 1.12 for the defaults
    var n = layers.length;
    function pointOf(i) { return o.points ? o.points[i] : n > 1 ? i / (n - 1) : 0; }
    var TOTAL = Math.max(1, (n ? pointOf(n - 1) : 1) - o.lead + 0.02 + o.step);

    var top = 0, height = 1, vh = 1, line = null, L = 1, cur = -1, target = 0, raf = 0, last = 0;

    function measure() {
      // natural icon width: read once with the icon at full size
      layers.forEach(function (l) {
        if (!l.icon) return;
        l.icon.style.width = ""; l.icon.style.transform = "none";
        l.w = l.icon.getBoundingClientRect().width;
        l.lastI = l.lastP = -1;
      });
      var r = root.getBoundingClientRect();
      top = r.top + window.scrollY; height = r.height; vh = window.innerHeight;
      // the visible line (desktop or mobile copy)
      line = paths.filter(function (p) { return p.getBoundingClientRect().width > 0; })[0] || paths[0];
      if (line) {
        L = line.getTotalLength();
        line.style.strokeDasharray = L + " " + L;
      }
      cur = -1;     // force a full render
      update();
    }

    function progress() {
      var y = window.scrollY;
      var a = top - vh * o.start, b = top + height - vh * o.end;
      return clamp01((y - a) / (b - a));
    }

    function render(P) {
      var T = P * TOTAL;
      if (line) line.style.strokeDashoffset = L * (1 - clamp01(T));
      for (var i = 0; i < n; i++) {
        var l = layers[i], point = pointOf(i), s = Math.max(0, point - o.lead);
        var pi = clamp01((T - s) / o.step), pp = clamp01((T - s - 0.02) / o.step);
        if (l.icon && pi !== l.lastI) {
          var e = pi === 0 ? 0 : back(pi);
          l.icon.style.width = Math.max(0, l.w * e) + "px";
          l.icon.style.transform = "scale(" + Math.max(0, e) + ")";
          l.icon.style.opacity = clamp01(e);
          l.lastI = pi;
        }
        if (l.pill && pp !== l.lastP) {
          var q = pp === 0 ? 0 : back(pp);
          l.pill.style.transform = "rotate(" + (-o.tilt * q) + "deg) scale(" + Math.max(0, q) + ")";
          l.pill.style.opacity = clamp01(q);
          l.lastP = pp;
        }
      }
      if (o.onRender) o.onRender(T, line, L);
    }

    function update() {
      target = reduced ? 1 : progress();
      if (reduced || cur < 0) { cur = target; render(cur); return; }
      if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
    }
    function frame(now) {
      raf = 0;
      var dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016;
      last = now;
      cur += (target - cur) * (1 - Math.exp(-dt / o.scrub));
      if (Math.abs(target - cur) < 1e-4) cur = target;
      render(cur);
      if (cur !== target) raf = requestAnimationFrame(frame);
    }

    var rT = 0;
    function onResize() { clearTimeout(rT); rT = setTimeout(measure, 100); }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", onResize);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    window.addEventListener("load", measure);
    measure();

    return {
      seek: function (P) { cancelAnimationFrame(raf); raf = 0; cur = target = clamp01(P); render(cur); },
      get total() { return TOTAL; },
      destroy: function () {
        cancelAnimationFrame(raf); clearTimeout(rT);
        window.removeEventListener("scroll", update);
        window.removeEventListener("resize", onResize);
        window.removeEventListener("load", measure);
        layers.forEach(function (l) {
          if (l.icon) { l.icon.style.width = l.icon.style.transform = l.icon.style.opacity = ""; }
          if (l.pill) { l.pill.style.transform = l.pill.style.opacity = ""; }
        });
        paths.forEach(function (p) { p.style.strokeDasharray = p.style.strokeDashoffset = ""; });
      }
    };
  }

  window.ScribblePath = { mount: mount };
})();
