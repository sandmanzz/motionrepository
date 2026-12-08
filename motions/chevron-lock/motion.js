/*
 * Chevron Lock — the header logo (a chevron) leaves the header, flies down to a section title and locks
 * into it (BEN▼FITS), then the section's cards stack like folders while you scroll.
 * Source: sakazuki.io benefits section (Next.js + Lenis, hand-written scroll code), rebuilt without libraries.
 *
 * Flight (numbers from the original):
 *   start  X = scroll at which ≥ 90 % of the trigger strip (4vh, right under the title) is visible
 *   length K = clamp(0.24·vh, 150, 480) px of scroll
 *   p = clamp((scrollY − X)/K), eased p³ (ease-in: it leaves slowly, then snaps in)
 *   position = lerp(header logo centre, title gap centre (live), p³); the title halves drift apart by p·unit
 *   p = 1 → attach: the logo becomes part of the section, scales ×1.9 (.45 s quint-out), the halves open to
 *            the full gap, the hidden middle letter drops away, and a .5 s "attach shake" plays
 *   scrolling back reverses the flight; once the title has left the top, the logo docks back in the header
 * Folders: sticky cards (top 1.25rem) with a notched clip-path; card i > 0 enters shifted 4·i rem and
 *   rotated 4·i deg (alternating side) and straightens as it becomes visible: r = 1 − min(1, ratio/.5).
 *   The header logo turns black while the first (red) card is under it.
 *
 * ChevronLock.mount(root, options) → { destroy, progress }
 */
(function () {
  "use strict";

  var DEFAULTS = {
    header: "[data-cl-header-logo]",
    expandScale: 1.9,
    attachShake: 500
  };

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function mount(root, options) {
    var o = {}, k;
    for (k in DEFAULTS) o[k] = DEFAULTS[k];
    for (k in options || {}) o[k] = options[k];
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var headerLogo = document.querySelector(o.header);
    var title = root.querySelector("[data-cl-title]");
    var comp = root.querySelector("[data-cl-comp]");
    var trigger = root.querySelector("[data-cl-trigger]");
    var cards = Array.prototype.slice.call(root.querySelectorAll("[data-cl-card]"));
    if (!headerLogo || !title || !comp || !trigger) return { destroy: function () {} };

    // the flying copy of the logo
    var fly = headerLogo.cloneNode(true);
    fly.removeAttribute("data-cl-header-logo");
    fly.className = "cl-fly";
    fly.setAttribute("aria-hidden", "true");
    document.body.appendChild(fly);

    // dock: where the logo lives once attached (inside the title, so it scrolls with it, no lag)
    var dock = document.createElement("span");
    dock.className = "cl-dock";
    title.appendChild(dock);

    var vh = 1, X = 0, K = 1, headW = 0, headC = { x: 0, y: 0 }, state = "home", shakeT = 0, last = -1, raf = 0;

    function measure() {
      vh = window.innerHeight;
      var hr = headerLogo.getBoundingClientRect();
      headW = hr.width; headC = { x: hr.left + hr.width / 2, y: hr.top + hr.height / 2 };
      var tr = trigger.getBoundingClientRect(), top = tr.top + window.scrollY;
      X = top + 0.9 * tr.height - vh;
      K = Math.max(150, Math.min(480, 0.24 * vh));
      fly.style.width = headW + "px";
      var tR = title.getBoundingClientRect(), cR = comp.getBoundingClientRect();
      dock.style.left = (cR.left + cR.width / 2 - tR.left) + "px";
      dock.style.top = (cR.top + cR.height / 2 - tR.top) + "px";
      last = -1;
      update();
    }

    function setState(s) {
      if (state === s) return;
      var prev = state;
      state = s;
      root.classList.toggle("cl--attached", s === "attached");
      headerLogo.style.visibility = s === "home" ? "" : "hidden";
      fly.style.visibility = s === "home" ? "hidden" : "visible";
      fly.classList.toggle("is-expanded", s === "attached");
      if (s === "attached") { dock.appendChild(fly); fly.style.transform = ""; }
      else if (fly.parentNode !== document.body) document.body.appendChild(fly);
      if (s === "attached" && prev === "flying" && !reduced) {
        fly.classList.remove("is-shaking"); void fly.offsetWidth; fly.classList.add("is-shaking");
        clearTimeout(shakeT); shakeT = setTimeout(function () { fly.classList.remove("is-shaking"); }, o.attachShake);
      }
    }

    function render() {
      var y = window.scrollY;
      var p = reduced ? (y >= X ? 1 : 0) : clamp01((y - X) / K);
      var e = p * p * p;
      var cr = comp.getBoundingClientRect(), tc = { x: cr.left + cr.width / 2, y: cr.top + cr.height / 2 };
      var rootR = root.getBoundingClientRect();

      if (p <= 0) {
        setState("home");
        title.style.setProperty("--cl-flight", 0);
      } else if (p < 1) {
        setState("flying");
        fly.style.transform = "translate3d(" + (headC.x + (tc.x - headC.x) * e) + "px," + (headC.y + (tc.y - headC.y) * e) + "px,0) translate(-50%,-50%)";
        title.style.setProperty("--cl-flight", e);
      } else if (rootR.bottom <= headC.y || tc.y < headC.y - 40 && cr.bottom < 0) {
        setState("home");                              // the title is gone: dock back in the header
      } else {
        setState("attached");
        title.style.setProperty("--cl-flight", 1);
      }

      // folder cards
      var black = false;
      cards.forEach(function (c, i) {
        var r = c.getBoundingClientRect(), stickTop = parseFloat(getComputedStyle(c).top) || 20;
        if (i === 0) black = r.top <= stickTop + 10 && r.bottom > stickTop + 48;
        if (i === 0 || reduced) return;
        var vis = clamp01((vh - r.top) / Math.min(r.height, vh));     // ≈ intersectionRatio
        var t = r.top <= stickTop + 60 ? 0 : 1 - Math.min(1, vis / 0.5);
        var dir = i === 1 ? 1 : -1;
        c.style.setProperty("--cl-tx", (4 * i * t * dir) + "rem");
        c.style.setProperty("--cl-rot", (4 * i * t * dir) + "deg");
      });
      document.documentElement.classList.toggle("cl-logo-dark", black);
    }

    function update() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; render(); }); }
    var rT = 0;
    function onResize() { clearTimeout(rT); rT = setTimeout(measure, 100); }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", onResize);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    window.addEventListener("load", measure);
    measure();

    return {
      get progress() { return clamp01((window.scrollY - X) / K); },
      get state() { return state; },
      destroy: function () {
        cancelAnimationFrame(raf); clearTimeout(rT); clearTimeout(shakeT);
        window.removeEventListener("scroll", update);
        window.removeEventListener("resize", onResize);
        window.removeEventListener("load", measure);
        fly.remove(); dock.remove(); headerLogo.style.visibility = "";
        root.classList.remove("cl--attached");
        document.documentElement.classList.remove("cl-logo-dark");
        title.style.removeProperty("--cl-flight");
        cards.forEach(function (c) { c.style.removeProperty("--cl-tx"); c.style.removeProperty("--cl-rot"); });
      }
    };
  }

  window.ChevronLock = { mount: mount };
})();
