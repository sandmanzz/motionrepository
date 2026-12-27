/*
 * Flight Path — a plane seen from above flies along a dashed route as you scroll, and city postcards pop up as it
 * passes them. Throw a postcard with the mouse and it swings back.
 * Source: cravburgers.shop "Quality that travels with you" (GSAP MotionPathPlugin + ScrollTrigger + Inertia),
 * rebuilt without libraries.
 *
 * Scroll mapping (measured on the live site):
 *   p = (scrollY − (T − 0.10·H)) / (0.85·H)      ScrollTrigger start "-10% top", end "75% top"
 *   followed with an exponential lerp, τ 0.33 s   (≈ scrub: 1)
 *   plane centre = path point at p·L (ease none); rotation = path tangent + autoRotate (90° here, nose up;
 *   the original uses −90° because its plane.png points down)
 *   The route SVG (viewBox 1728 × 2176) is 100vw wide and centred in a box 163vw tall. With preserveAspectRatio="none"
 *   the page may stretch it (taller on phones); position and rotation follow the stretched line.
 * Postcards: each has a threshold (.14 .28 .5 .68 .91). Crossing it forward pops it in
 *   (opacity 0 → 1, scale .8 → 1.08, rotate random ±15° → random ±5°, .45 s back.out(2.2));
 *   crossing back hides it (.28 s back.in(1.2)).
 * Throw (InertiaPlugin replacement): on mouseleave a card gets velocity 30·Δx/Δy px/s and 2·Δx °/s from the last
 *   mousemove and springs back to rest.
 *
 * FlightPath.mount(root, options) → { destroy, seek(p) }
 */
(function () {
  "use strict";

  var DEFAULTS = {
    start: -0.10,          // fraction of the trigger height (negative = before it reaches the top)
    end: 0.75,
    smooth: 0.33,          // s
    autoRotate: 90,        // deg added to the tangent angle: 90 for an image whose nose points up (the original
                           // plane.png points down, so it uses −90)
    thresholds: [0.14, 0.28, 0.5, 0.68, 0.91],
    throwX: 30, throwRot: 2,
    onProgress: null       // function (p, x, y, angle): every time the object is placed; x/y in route (viewBox) units
  };

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function backOut(s) { return function (p) { p -= 1; return p * p * ((s + 1) * p + s) + 1; }; }
  function backIn(s) { return function (p) { return p * p * ((s + 1) * p - s); }; }
  var popEase = backOut(2.2), hideEase = backIn(1.2);
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function mount(root, options) {
    var o = {}, k;
    for (k in DEFAULTS) o[k] = DEFAULTS[k];
    for (k in options || {}) o[k] = options[k];
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var track = root.querySelector("[data-fp-track]");
    var svg = root.querySelector("[data-fp-route]");
    var path = svg && svg.querySelector("path");
    var plane = root.querySelector("[data-fp-plane]");
    var cards = Array.prototype.slice.call(root.querySelectorAll("[data-fp-card]")).map(function (el, i) {
      return { el: el, th: o.thresholds[i] != null ? o.thresholds[i] : (i + 1) / 6, shown: false, anim: null,
        s: { o: 0, sc: 0.8, r: 0 }, tx: 0, ty: 0, vx: 0, vy: 0, rr: 0, vr: 0, lx: 0, ly: 0, dx: 0, dy: 0 };
    });

    var L = 1, T = 0, H = 1, sx = 1, sy = 1, offX = 0, offY = 0, cur = -1, target = 0, raf = 0, last = 0;

    function measure() {
      L = path.getTotalLength();
      var r = track.getBoundingClientRect(), rr = root.getBoundingClientRect();
      T = r.top + window.scrollY; H = r.height;
      var vb = svg.viewBox.baseVal, sr = svg.getBoundingClientRect();
      sx = sr.width / vb.width; sy = sr.height / vb.height;
      if (svg.preserveAspectRatio.baseVal.align !== 1) sx = sy = Math.min(sx, sy);          // 1 = "none": the route may be stretched
      offX = sr.left - rr.left + (sr.width - vb.width * sx) / 2;
      offY = sr.top - rr.top + (sr.height - vb.height * sy) / 2;
      cur = -1;
      onScroll();
    }
    function progress() {
      var a = T + o.start * H, b = T + o.end * H;
      return clamp01((window.scrollY - a) / (b - a));
    }

    function place(p) {
      var d = p * L, a = path.getPointAtLength(Math.max(0, d - 1)), b = path.getPointAtLength(Math.min(L, d + 1)), c = path.getPointAtLength(d);
      var ang = Math.atan2((b.y - a.y) * sy, (b.x - a.x) * sx) * 180 / Math.PI + o.autoRotate;
      plane.style.transform = "translate3d(" + (offX + c.x * sx) + "px," + (offY + c.y * sy) + "px,0) translate(-50%,-50%) rotate(" + ang + "deg)";
      if (typeof o.onProgress === "function") o.onProgress(p, c.x, c.y, ang);
      cards.forEach(function (cd) {
        if (p >= cd.th && !cd.shown) { cd.shown = true; tween(cd, true); }
        else if (p < cd.th && cd.shown) { cd.shown = false; tween(cd, false); }
      });
    }

    // ---- postcard pop tweens + throw springs (one loop for everything) ----
    function tween(cd, show) {
      var from = { o: cd.s.o, sc: cd.s.sc, r: cd.s.r };
      if (show) { from = { o: 0, sc: 0.8, r: rnd(-15, 15) }; }
      cd.anim = { t: 0, dur: show ? 0.45 : 0.28, ease: show ? popEase : hideEase, from: from,
        to: show ? { o: 1, sc: 1.08, r: rnd(-5, 5) } : { o: 0, sc: 0.8, r: rnd(-15, 15) } };
      if (reduced) { cd.anim.t = cd.anim.dur; }
      kick();
    }
    function drawCard(cd) {
      cd.el.style.opacity = Math.max(0, Math.min(1, cd.s.o));
      cd.el.style.transform = "translate3d(" + cd.tx + "px," + cd.ty + "px,0) rotate(" + (cd.s.r + cd.rr) + "deg) scale(" + cd.s.sc + ")";
    }

    function frame(now) {
      raf = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
      var busy = false;
      if (cur !== target) {
        cur += (target - cur) * (1 - Math.exp(-dt / o.smooth));
        if (Math.abs(target - cur) < 1e-4) cur = target;
        place(cur);
        busy = cur !== target;
      }
      cards.forEach(function (cd) {
        if (cd.anim) {
          var a = cd.anim; a.t += dt;
          var q = Math.min(1, a.t / a.dur), e = a.ease(q);
          cd.s.o = a.from.o + (a.to.o - a.from.o) * e;
          cd.s.sc = a.from.sc + (a.to.sc - a.from.sc) * e;
          cd.s.r = a.from.r + (a.to.r - a.from.r) * e;
          if (q >= 1) cd.anim = null; else busy = true;
          drawCard(cd);
        }
        if (cd.vx || cd.vy || cd.vr || cd.tx || cd.ty || cd.rr) {         // damped spring back to rest
          var K = 70, C = 11;
          cd.vx += (-K * cd.tx - C * cd.vx) * dt; cd.vy += (-K * cd.ty - C * cd.vy) * dt; cd.vr += (-K * cd.rr - C * cd.vr) * dt;
          cd.tx += cd.vx * dt; cd.ty += cd.vy * dt; cd.rr += cd.vr * dt;
          if (Math.abs(cd.tx) + Math.abs(cd.ty) + Math.abs(cd.rr) < 0.05 && Math.abs(cd.vx) + Math.abs(cd.vy) + Math.abs(cd.vr) < 0.5) { cd.tx = cd.ty = cd.rr = cd.vx = cd.vy = cd.vr = 0; }
          else busy = true;
          drawCard(cd);
        }
      });
      if (busy) raf = requestAnimationFrame(frame); else last = 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    function onScroll() {
      target = progress();
      if (reduced || cur < 0) { cur = target; place(cur); }
      kick();
    }

    // throw
    var offs = [];
    cards.forEach(function (cd) {
      if (reduced) return;
      function move(e) { cd.dx = e.clientX - cd.lx; cd.dy = e.clientY - cd.ly; cd.lx = e.clientX; cd.ly = e.clientY; }
      function enter(e) { cd.dx = cd.dy = 0; cd.lx = e.clientX; cd.ly = e.clientY; }
      function leave() {
        if (!cd.shown) return;
        cd.vx += o.throwX * cd.dx; cd.vy += o.throwX * cd.dy; cd.vr += o.throwRot * cd.dx * 10;
        kick();
      }
      cd.el.addEventListener("mousemove", move); cd.el.addEventListener("mouseenter", enter); cd.el.addEventListener("mouseleave", leave);
      offs.push(function () { cd.el.removeEventListener("mousemove", move); cd.el.removeEventListener("mouseenter", enter); cd.el.removeEventListener("mouseleave", leave); });
    });

    var rT = 0;
    function onResize() { clearTimeout(rT); rT = setTimeout(measure, 100); }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("load", measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    measure();

    return {
      seek: function (p) { cur = target = clamp01(p); place(cur); },
      get progress() { return cur; },
      destroy: function () {
        cancelAnimationFrame(raf); clearTimeout(rT);
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onResize);
        window.removeEventListener("load", measure);
        offs.forEach(function (f) { f(); });
        plane.style.transform = "";
        cards.forEach(function (cd) { cd.el.style.opacity = cd.el.style.transform = ""; });
      }
    };
  }

  window.FlightPath = { mount: mount };
})();
