/*
 * Drift Footer
 * Footer with things that stand on its lines: they shift horizontally with scroll until they "land" in place
 * (scrub, linear), divider lines grow from the left, and text appears in sequence.
 *
 * Copied from the Floema footer (GSAP ScrollTrigger) and made generic via data attributes:
 *   data-fd-drift="from,to"        e.g. "-3vw,0vw" | "100%,0%" (% = the element's own width) | "-40px,0px"
 *   data-fd-range="start,end"      optional, default "1,0": starts when the trigger's TOP is at 100% of the viewport height,
 *                                  ends when the trigger's BOTTOM is at 0% (exits at the top). Floema chair: "1,1".
 *   data-fd-trigger                on the ancestor that acts as the trigger (default: the direct parent)
 *   data-fd-line                   line that grows 0 → 100% when its top passes 98% of the viewport
 *   data-fd-reveal                 group; its children appear (fade + rise) in sequence when the group top is at 80% of the viewport,
 *                                  or at the end of the page, whichever comes first
 *
 * DriftFooter.mount(root, options) → { destroy }
 */
(function (global) {
  "use strict";

  var DEFAULTS = {
    lineAt: 0.98,     // line starts growing when its top is at 98% of the viewport height
    revealAt: 0.8,    // text group appears when its top is at 80% of the viewport height
    stagger: 0.07     // seconds between children within a group
  };

  function parse(v) {
    var m = String(v).trim().match(/^(-?[\d.]+)(vw|vh|%|px)?$/);
    return m ? { n: parseFloat(m[1]), u: m[2] || "px" } : { n: 0, u: "px" };
  }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function mount(root, options) {
    var o = Object.assign({}, DEFAULTS, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var win = root.ownerDocument.defaultView || global;

    root.classList.add("fd--js");

    var drifts = Array.from(root.querySelectorAll("[data-fd-drift]")).map(function (el) {
      var parts = el.getAttribute("data-fd-drift").split(",");
      var range = (el.getAttribute("data-fd-range") || "1,0").split(",").map(parseFloat);
      return {
        el: el,
        from: parse(parts[0]), to: parse(parts[1]),
        start: range[0], end: range[1],
        trigger: el.closest("[data-fd-trigger]") || el.parentElement
      };
    });
    var lines = Array.from(root.querySelectorAll("[data-fd-line]"));
    var groups = Array.from(root.querySelectorAll("[data-fd-reveal]")).map(function (g) {
      var kids = Array.from(g.children);
      kids.forEach(function (k, i) { k.classList.add("fd__rv"); k.style.transitionDelay = (i * o.stagger) + "s"; });
      return { el: g, kids: kids, done: false };
    });

    function update() {
      var vh = win.innerHeight;
      var last = win.scrollY + vh >= root.ownerDocument.documentElement.scrollHeight - 2;   // end of the page: nothing can come higher

      drifts.forEach(function (d) {
        var r = d.trigger.getBoundingClientRect();
        var a = vh * d.start;                 // top at start
        var b = vh * d.end - r.height;        // top at end (bottom at vh*end)
        var p = reduced ? 1 : clamp01((a - r.top) / (a - b || 1));
        var u = d.to.u;                       // assumes from & to use the same unit
        var x = d.from.n + (d.to.n - d.from.n) * p;
        d.el.style.transform = "translate3d(" + x.toFixed(3) + u + ",0,0)";
      });

      lines.forEach(function (l) {
        if (!l.classList.contains("is-in") && l.getBoundingClientRect().top <= vh * o.lineAt) l.classList.add("is-in");
      });

      groups.forEach(function (g) {
        if (g.done) return;
        var r = g.el.getBoundingClientRect();
        if ((r.top <= vh * o.revealAt || last) && r.bottom >= 0) {
          g.done = true;
          g.kids.forEach(function (k) { k.classList.add("is-in"); });
        }
      });
    }

    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; update(); });
    }
    win.addEventListener("scroll", onScroll, { passive: true });
    win.addEventListener("resize", onScroll);
    update();

    return {
      destroy: function () {
        win.removeEventListener("scroll", onScroll);
        win.removeEventListener("resize", onScroll);
        root.classList.remove("fd--js");
        drifts.forEach(function (d) { d.el.style.transform = ""; });
        lines.forEach(function (l) { l.classList.remove("is-in"); });
        groups.forEach(function (g) { g.kids.forEach(function (k) { k.classList.remove("fd__rv", "is-in"); k.style.transitionDelay = ""; }); });
      }
    };
  }

  global.DriftFooter = { mount: mount };
})(window);
