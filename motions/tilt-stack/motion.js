/*
 * TILT STACK
 * Sticky background words + service cards that slide up one viewport apart,
 * land tilted/oversized and settle flat on top of each other (back.out ease).
 * TiltStack.mount(root, options) → { destroy, seek, refresh }
 */
(function (global) {
  "use strict";

  var C1 = 1.70158, C3 = C1 + 1;
  function backOut(p) { var q = p - 1; return 1 + C3 * q * q * q + C1 * q * q; }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function mount(root, options) {
    var o = Object.assign({
      rotations: "random",   // array of degrees per card, or "random" (-25..25 step 5)
      fromScale: 1.25,       // entry scale
      fromY: 0.15,           // entry offset, fraction of card height
      restTilt: 0,           // final tilt (deg), alternating sign per card; 0 = flat like the source.
                             // An array gives each card its own final tilt (cycles, no sign flip)
      offsets: null,         // rest offset per card from the viewport centre: array of [x, y] px, or
                             // function (i, vw, vh) → [x, y], re-read on resize. null = all centred (source)
      tweenStart: 115 / 820, // vh offset of card i tween start from i × 100vh (card top enters viewport)
      tweenLength: 1040 / 820, // …and lasts this many vh
      blurMax: 16,           // px blur on the background words
      fadeTo: 0.5,           // background word opacity at the end
      blurStart: 0.325,      // vh after the section top
      blurEnd: 1.52,         // vh after the section top
      smooth: 0.095          // per-frame lerp ≈ GSAP scrub: 0.5
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var head = root.querySelector(".ts-head");
    var cards = Array.prototype.slice.call(root.querySelectorAll(":scope > .ts-card"));
    var n = cards.length;

    var rots = cards.map(function (_, i) {
      if (Array.isArray(o.rotations)) return o.rotations[i % o.rotations.length];
      return (Math.round(Math.random() * 10) - 5) * 5;
    });
    var rest = cards.map(function (_, i) {
      if (Array.isArray(o.restTilt)) return o.restTilt[i % o.restTilt.length];
      return o.restTilt * (i % 2 ? 1 : -1);
    });
    var offs = cards.map(function () { return [0, 0]; });

    // Wrap each card: layer (absolute, full height, padded) > pin (sticky, 100vh)
    var layers = cards.map(function (card, i) {
      var layer = document.createElement("div");
      layer.className = "ts-layer";
      layer.style.zIndex = String(i + 1);
      var pin = document.createElement("div");
      pin.className = "ts-pin";
      card.parentNode.insertBefore(layer, card);
      layer.appendChild(pin);
      pin.appendChild(card);
      return layer;
    });

    var top = 0, vh = 1, cardH = [];
    var target = 0, cur = 0, raf = 0, last = 0, seeking = false;

    function measure() {
      vh = global.innerHeight;
      root.style.height = (n + 1) * vh + "px";
      layers.forEach(function (l, i) { l.style.paddingTop = (i + 1) * vh + "px"; });
      var r = root.getBoundingClientRect();
      top = r.top + global.scrollY;
      cardH = cards.map(function (c) { return c.offsetHeight; });
      offs = cards.map(function (_, i) {
        var v = typeof o.offsets === "function" ? o.offsets(i, global.innerWidth, vh) : (o.offsets && o.offsets[i]);
        return v || [0, 0];
      });
    }

    function render(y) { // y = px scrolled past the section top
      for (var i = 0; i < n; i++) {
        var s = (i + o.tweenStart) * vh; // card top meets the viewport bottom
        var p = clamp01((y - s) / (o.tweenLength * vh));
        var e = reduced ? 1 : backOut(p);
        var k = 1 - e;
        cards[i].style.transform =
          "translate3d(" + offs[i][0].toFixed(2) + "px," + (offs[i][1] + o.fromY * cardH[i] * k).toFixed(2) + "px,0) " +
          "rotate(" + (rots[i] * k + rest[i]).toFixed(3) + "deg) " +
          "scale(" + (1 + (o.fromScale - 1) * k).toFixed(4) + ")";
      }
      var q = clamp01((y - o.blurStart * vh) / ((o.blurEnd - o.blurStart) * vh));
      head.style.filter = q > 0 ? "blur(" + (o.blurMax * q).toFixed(2) + "px)" : "";
      head.style.opacity = String(1 - (1 - o.fadeTo) * q);
    }

    function frame(now) {
      raf = 0;
      var dt = last ? Math.min(now - last, 100) : 16.7;
      last = now;
      if (!seeking) target = global.scrollY - top;
      var k = reduced ? 1 : 1 - Math.pow(1 - o.smooth, dt / 16.7);
      cur += (target - cur) * k;
      if (Math.abs(target - cur) < 0.1) cur = target;
      render(cur);
      if (cur !== target) raf = global.requestAnimationFrame(frame);
      else last = 0;
    }
    function kick() { if (!raf) raf = global.requestAnimationFrame(frame); }
    function onScroll() { seeking = false; kick(); }
    function onResize() { measure(); target = cur = global.scrollY - top; render(cur); }

    measure();
    target = cur = global.scrollY - top;
    render(cur);
    global.addEventListener("scroll", onScroll, { passive: true });
    global.addEventListener("resize", onResize);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize);

    return {
      /* t: 0..1 across the section's scroll length ((n) × 100vh), instant */
      seek: function (t) { seeking = true; target = cur = t * n * vh; render(cur); },
      refresh: onResize,
      destroy: function () {
        global.removeEventListener("scroll", onScroll);
        global.removeEventListener("resize", onResize);
        if (raf) global.cancelAnimationFrame(raf);
        layers.forEach(function (l, i) {
          root.insertBefore(cards[i], l); l.remove(); cards[i].style.transform = "";
        });
        head.style.filter = head.style.opacity = root.style.height = "";
      }
    };
  }

  global.TiltStack = { mount: mount };
})(window);
