/*
 * Slat Flip — the page turns over like a shutter: thin lines, then slats that widen until the next scene has closed over the last.
 * Rebuilt from the opening of Siena Film Foundation (siena.film).
 *
 *   SlatFlip.mount(root, { ... }) → { progress, measure(), destroy() }
 *
 * A scene is cut by a clip-path of n upright rectangles. Rectangle k is `open` wide, measured from the edge its slat hangs on.
 * What is behind the slats slides: the new scene arrives from the side while the old one leaves, so type and pictures
 * break into strips and only fit together when the shutter is shut. The opening runs on time, the rest on scroll.
 */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function inOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  // n rectangles in one polygon, joined along the bottom edge; hang: 0 left, 1 right, .5 middle of the slat
  function slats(n, w, h, open, hang) {
    if (open >= 1) return "none"; if (open <= 0) return "polygon(0 0,0 0,0 0)";
    var s = w / n, a = []; for (var k = 0; k < n; k++) { var x0 = (k + hang * (1 - open)) * s, x1 = x0 + open * s + .3; a.push(x0.toFixed(1) + "px " + h + "px", x0.toFixed(1) + "px 0px", x1.toFixed(1) + "px 0px", x1.toFixed(1) + "px " + h + "px"); }
    return "polygon(" + a.join(",") + ")";
  }

  function mount(root, options) {
    var o = Object.assign({
      slat: 66,             // width of a slat in px; narrower on phones
      travel: 1.15,         // scroll per scene, in stage heights
      hold: .34,            // share of that scroll in which a scene stands open
      shift: 1.5,           // how far the picture slides behind the slats, in slats
      intro: 1050,          // ms for the opening flip
      smooth: 8, onUpdate: null
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches, stage = root.querySelector(".sl__stage"), shade = root.querySelector("[data-sl-shade]"), bar = root.querySelector(".sl__bar");
    var scenes = Array.from(root.querySelectorAll("[data-sl-scene]")).map(function (e) { return { el: e, inner: e.querySelector(".sl__in"), kind: e.dataset.slScene, clip: "", ink: e.style.getPropertyValue("--sl-ink") }; });
    var blank = scenes.filter(function (s) { return s.kind === "blank"; })[0], list = scenes.filter(function (s) { return s !== blank; }), N = list.length;
    root.style.height = ((N - 1) * o.travel + 1) * 100 + "vh"; scenes.forEach(function (s, i) { s.el.style.zIndex = i; });
    shade.style.zIndex = scenes.length; bar.style.zIndex = scenes.length + 1;

    var W = 1, H = 1, n = 20, top = 0, target = 0, pos = 0, raf = 0, then = 0, alive = true, seen = true, born = reduced ? 9e9 : 0;
    function measure() { if (!stage.clientWidth) return; W = stage.clientWidth; H = stage.clientHeight; top = root.getBoundingClientRect().top + global.scrollY; n = clamp(Math.round(W / o.slat), 8, 34); shade.style.setProperty("--w", W / n + "px"); }
    function put(s, open, hang, x) { var c = slats(n, W, H, open, hang); if (c !== s.clip) { s.clip = c; s.el.style.clipPath = c; s.el.style.visibility = open > 0 ? "visible" : "hidden"; s.el.style.pointerEvents = open > .9 ? "" : "none"; } s.inner.style.transform = x ? "translate3d(" + x.toFixed(1) + "px,0,0)" : ""; }
    // the turning slat: bright edge, dark hollow
    function turn(open, hang) {
      var a = Math.sin(clamp(open, 0, 1) * Math.PI); if (a < .02) { shade.style.visibility = "hidden"; return; }
      var s = W / n, e = open * s, x = hang * (s - e); shade.style.visibility = "visible"; shade.style.opacity = a.toFixed(3);
      shade.style.background = "repeating-linear-gradient(90deg,rgba(0,0,0,0) 0,rgba(0,0,0,0) " + x.toFixed(1) + "px,rgba(255,255,255,.2) " + x.toFixed(1) + "px,rgba(0,0,0,0) " + (x + e * .16).toFixed(1) + "px,rgba(0,0,0,.34) " + (x + e).toFixed(1) + "px,rgba(0,0,0,.5) " + (x + e).toFixed(1) + "px,rgba(0,0,0,.06) " + Math.min(s, x + e + (s - e) * .7).toFixed(1) + "px,rgba(0,0,0,0) " + s.toFixed(1) + "px)";
    }
    function render() {
      var s = W / n, at = clamp(pos, 0, N - 1), i = Math.min(N - 2, Math.floor(at)), f = clamp((at - i - o.hold / 2) / (1 - o.hold), 0, 1), first = inOut(clamp((born - 350) / o.intro, 0, 1)), busy = born < 350 + o.intro;
      if (reduced) f = f < .5 ? 0 : 1; var open = f, hang = i % 3 === 0 ? 1 : i % 3 === 1 ? 0 : .5, dir = hang === 0 ? -1 : 1;
      if (blank) put(blank, busy ? 1 : 0, 0, busy ? first * -s * .7 : 0);
      list.forEach(function (sc, k) {
        if (k === i) put(sc, k === 0 ? first : 1, 0, k === 0 && busy ? (1 - first) * s * .9 : -dir * f * s * o.shift * .55); else if (k === i + 1) put(sc, busy ? 0 : open, hang, dir * (1 - f) * s * o.shift); else put(sc, 0, 0, 0);
      });
      if (busy) { shade.style.visibility = "hidden"; } else turn(open, hang);
      var ink = busy ? (first > .5 ? list[0].ink : blank ? blank.ink : "") : list[f > .5 ? i + 1 : i].ink; if (bar.dataset.ink !== ink) { bar.dataset.ink = ink; bar.style.setProperty("--sl-bar", ink); }
      if (o.onUpdate) o.onUpdate({ progress: at / (N - 1), scene: f > .5 ? i + 1 : i });
    }
    function frame(now) {
      raf = 0; if (!alive) return; var dt = Math.min(50, now - (then || now)); then = now; if (born < 1e6) born += dt;
      var wait = born < 1e6 && born < 350 + o.intro; pos += (target - pos) * (reduced ? 1 : 1 - Math.exp(-o.smooth * dt / 1000)); if (Math.abs(target - pos) < 1e-4) pos = target;
      render(); if (seen && !document.hidden && (wait || pos !== target)) raf = requestAnimationFrame(frame); else then = 0;
    }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }
    function onScroll() { target = clamp((global.scrollY - top) / (H * o.travel), 0, N - 1); if (target > .02 && born < 350 + o.intro) born = 350 + o.intro; wake(); }
    global.addEventListener("scroll", onScroll, { passive: true }); document.addEventListener("visibilitychange", wake);
    var ro = new ResizeObserver(function () { measure(); scenes.forEach(function (s) { s.clip = "?"; }); onScroll(); render(); }); ro.observe(stage);
    var io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }); io.observe(root);
    measure(); onScroll(); pos = target; render(); wake();

    return {
      get progress() { return pos / (N - 1); }, measure: measure,
      destroy: function () { alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); global.removeEventListener("scroll", onScroll); document.removeEventListener("visibilitychange", wake); scenes.forEach(function (s) { s.el.style.clipPath = s.el.style.visibility = s.el.style.pointerEvents = s.el.style.zIndex = ""; s.inner.style.transform = ""; }); root.style.height = ""; }
    };
  }

  global.SlatFlip = { mount: mount, slats: slats };
})(window);
