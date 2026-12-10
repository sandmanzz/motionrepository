/*
 * Brush Cards — project cards whose hover image is painted in by a giant brush stroke.
 * Source: two26.studio (Webflow + GSAP DrawSVG), rebuilt without libraries.
 *
 * On hover, one timeline (t in seconds, 0 → 1.40):
 *   1. a coloured foreground stroke (stroke-width 50 → 1200) draws along a scribble path, 0 → .95 s, power1.inOut
 *   2. a second scribble inside an SVG <mask> draws the same way, .35 → 1.40 s, revealing the hover image
 *   3. the arrow kicks to −45° (0 → .28 s, power2.out) and springs back (elastic.out(1.15, .35), .28 → .93 s)
 * Both strokes grow from the END of their path toward the start (DrawSVG "100% 100%" → "0% 100%").
 * Leaving plays the same timeline backwards at 1.3× speed, from wherever it is.
 *
 * BrushCards.mount(root, options) → { destroy, seek(card, t) }
 */
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var DEFAULTS = {
    card: ".bc-card",
    // foreground scribble, viewBox 728 × 1020 (original)
    fgPath: "M25.002 153.857C25.002 153.857 151.002 -28.0122 236.002 40.3572C351.002 132.857 -86.2292 534.598 62.5019 617.857C173.257 679.857 466.502 -70.1428 646.002 40.3572C889.446 190.221 -74.3269 862.107 151.002 983.857C337.002 1084.36 526.502 453.148 665.002 551.357C803.502 649.566 415.502 926.187 501.002 983.857C586.502 1041.53 703.002 794.357 703.002 794.357",
    fgViewBox: [728, 1020],
    // mask scribble, viewBox 709 × 1012 (original)
    maskPath: "M25.007 729.507C25.007 729.507 136.507 1065.7 290.007 969.007C506.711 832.495 -164.765 175.16 89.5069 44.5066C315.057 -71.3883 462.507 559.507 615.507 515.007C768.507 470.507 615.507 25.0068 615.507 25.0068",
    maskViewBox: [709, 1012],
    strokeWidth: 1200,
    fgDuration: 0.95,
    maskStart: 0.35,
    maskDuration: 1.05,
    reverseSpeed: 1.3,
    latch: false,          // true: once a card's timeline completes it stays revealed (leave no longer reverses it)
    onComplete: null       // function (index, cardEl): called when a card's timeline reaches its end going forward
  };

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function p1inOut(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
  function p2out(p) { return 1 - (1 - p) * (1 - p); }
  // GSAP elastic.out(amplitude, period)
  function elasticOut(a, per) {
    var p1 = a >= 1 ? a : 1, p3 = per / (a < 1 ? a : 1), p2 = p3 / (2 * Math.PI) * (Math.asin(1 / p1) || 0);
    return function (p) { return p >= 1 ? 1 : p1 * Math.pow(2, -10 * p) * Math.sin((p - p2) * (2 * Math.PI / p3)) + 1; };
  }
  var arrowSpring = elasticOut(1.15, 0.35);

  function el(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  var uid = 0;
  function mount(root, options) {
    var o = {}, k;
    for (k in DEFAULTS) o[k] = DEFAULTS[k];
    for (k in options || {}) o[k] = options[k];
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var END = Math.max(o.fgDuration, o.maskStart + o.maskDuration);

    var cards = Array.prototype.slice.call(root.querySelectorAll(o.card)).map(setup).filter(Boolean);
    cards.forEach(function (c, i) { c.index = i; });

    function setup(card) {
      var media = card.querySelector(".bc-media");
      var hover = card.querySelector(".bc-hover");
      if (!media || !hover) return null;
      var id = "bc-mask-" + (++uid);

      // 1. foreground brush (colour = --bc-ink, i.e. currentColor)
      var fg = el("svg", { class: "bc-brush", viewBox: "0 0 " + o.fgViewBox.join(" "), preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true" });
      var fgPath = el("path", { d: o.fgPath, fill: "none", stroke: "currentColor", "stroke-linecap": "round", "stroke-linejoin": "round" });
      fg.appendChild(fgPath);

      // 2. mask layer holding the hover image
      var ms = el("svg", { class: "bc-reveal", viewBox: "0 0 " + o.maskViewBox.join(" "), preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true" });
      var defs = el("defs", {}), mask = el("mask", { id: id, maskUnits: "userSpaceOnUse", x: -200, y: -200, width: o.maskViewBox[0] + 400, height: o.maskViewBox[1] + 400 });
      var mPath = el("path", { d: o.maskPath, fill: "none", stroke: "#fff", "stroke-linecap": "round", "stroke-linejoin": "round" });
      mask.appendChild(mPath); defs.appendChild(mask); ms.appendChild(defs);
      var img = el("image", { x: 0, y: 0, width: o.maskViewBox[0], height: o.maskViewBox[1], preserveAspectRatio: "xMidYMid slice", mask: "url(#" + id + ")" });
      img.setAttribute("href", hover.currentSrc || hover.getAttribute("src"));
      ms.appendChild(img);
      hover.style.display = "none";

      media.appendChild(fg);
      media.appendChild(ms);

      var c = {
        el: card, fg: fgPath, mp: mPath, img: img, hover: hover,
        fgLen: fgPath.getTotalLength(), mLen: mPath.getTotalLength(),
        arrow: card.querySelector(".bc-arrow svg") || card.querySelector(".bc-arrow"),
        t: 0, dir: 0, last: 0, raf: 0
      };
      // a lazily-loaded hover image may swap its src later
      c.onLoad = function () { img.setAttribute("href", hover.currentSrc || hover.src); };
      hover.addEventListener("load", c.onLoad);

      c.enter = function () { if (c.done) return; if (reduced) { render(c, END); finish(c); return; } c.dir = 1; play(c); };
      c.leave = function () { if (c.done) return; if (reduced) { render(c, 0); return; } c.dir = -o.reverseSpeed; play(c); };
      card.addEventListener("mouseenter", c.enter);
      card.addEventListener("mouseleave", c.leave);
      card.addEventListener("focus", c.enter);
      card.addEventListener("blur", c.leave);
      render(c, 0);
      return c;
    }

    // stroke from (1 − p)·L to L: a dash of length p·L, offset so it starts (1 − p)·L along the path
    function draw(path, L, p, w) {
      path.style.strokeDasharray = (p * L) + " " + (L + 1);
      path.style.strokeDashoffset = -(1 - p) * L;
      path.style.strokeWidth = w;
      path.style.visibility = p > 0 ? "visible" : "hidden";
    }

    function render(c, t) {
      c.t = t;
      var pf = p1inOut(clamp01(t / o.fgDuration));
      var pm = p1inOut(clamp01((t - o.maskStart) / o.maskDuration));
      draw(c.fg, c.fgLen, pf, pf * o.strokeWidth);
      draw(c.mp, c.mLen, pm, pm * o.strokeWidth);
      if (c.arrow) {
        var r = t < 0.28 ? -45 * p2out(t / 0.28) : -45 * (1 - arrowSpring(clamp01((t - 0.28) / 0.65)));
        c.arrow.style.transform = "rotate(" + r + "deg)";
      }
    }

    function finish(c) {
      if (o.latch) c.done = true;
      if (typeof o.onComplete === "function") o.onComplete(c.index, c.el);
    }

    function play(c) {
      if (c.raf) return;
      c.last = 0;
      c.raf = requestAnimationFrame(function tick(now) {
        var dt = c.last ? Math.min(0.05, (now - c.last) / 1000) : 0.016;
        c.last = now;
        var t = Math.max(0, Math.min(END, c.t + dt * c.dir));
        render(c, t);
        if ((c.dir > 0 && t >= END) || (c.dir < 0 && t <= 0)) { c.raf = 0; if (c.dir > 0) finish(c); return; }
        c.raf = requestAnimationFrame(tick);
      });
    }

    return {
      seek: function (i, t) { var c = cards[i]; if (c) { cancelAnimationFrame(c.raf); c.raf = 0; render(c, t); } },
      get duration() { return END; },
      destroy: function () {
        cards.forEach(function (c) {
          cancelAnimationFrame(c.raf);
          c.el.removeEventListener("mouseenter", c.enter); c.el.removeEventListener("mouseleave", c.leave);
          c.el.removeEventListener("focus", c.enter); c.el.removeEventListener("blur", c.leave);
          c.hover.removeEventListener("load", c.onLoad);
          c.hover.style.display = "";
          c.fg.ownerSVGElement.remove(); c.mp.ownerSVGElement.remove();
          if (c.arrow) c.arrow.style.transform = "";
        });
        cards = [];
      }
    };
  }

  window.BrushCards = { mount: mount };
})();
