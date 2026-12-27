/*
 * Iso Studio — concept variants.
 * Same engine (motion.js): melting words, ASCII rays + trail, word-by-word statement, sticky stats whose
 * pictures come together and then resolve into photographs (Original: isometric wireframes; variants: toned photo
 * prints put together from squares, [data-stat-plate], no line drawing). Each variant swaps, by role:
 *   ASCII ramp         .:-=+*#                → sesame "·.:°oO@"          → stitches ".-+x×X#"
 *   first state        isometric wireframes    → the photo as a heat camera sees it → the photo as a cyanotype print
 *   what they become   projects printed on the faces → the burger, the griddle, the pass → the stack, the rail, the workroom
 *   copy, colours, type                        → Patty Club                     → Second Seam
 *
 * window.IsoStudioVariants = [{ id, label, concept, business, vsBg, nav, preload, options }]
 * Markup for each variant lives in <template data-variant> in index.html; theme classes in variants.css.
 */
(function (global) {
  "use strict";

  var I = global.IsoStudio, box = I.box;
  var lerp = I.helpers.lerp, sstep = I.helpers.sstep, stagger = I.helpers.stagger;

  /* ================= ORIGINAL scenes ================= */
  var WORK = [];                                                   // projects, printed on the faces when the wireframe resolves
  for (var w = 1; w <= 9; w++) WORK.push("assets/work-" + w + ".webp");
  var work = WORK.map(function () { return new Image(); });
  function loadWork() { work.forEach(function (im, i) { if (!im.src) im.src = WORK[i]; }); return work; }
  function printed(b, faces) { b.faces = faces; return b; }

  var STUDIO_SCENES = [
    // 15 brands → four blocks growing from flat in turn, a project on every side
    function (e) {
      return [{ x: -2.5, z: -2.5, h: 5 }, { x: 2.5, z: -2.5, h: 3.2 }, { x: -2.5, z: 2.5, h: 3.8 }, { x: 2.5, z: 2.5, h: 2.4 }].map(function (s, i) {
        var label = [-0.45, 0, 0.45].map(function (k) { return { type: "seg", a: [-0.7, k], b: [0.7, k] }; });
        return printed(box(s.x, 0, s.z, 4.6, s.h * lerp(0.06, 1, stagger(e, i, 4)), 4.6, label), { top: work[i], front: work[i + 4], right: work[(i + 5) % 9] });
      });
    },
    // 6 years → six upright prints, one per year, fanning backward
    function (e) {
      var t = 5.6 / 6, sp = 1.224744871391589 * lerp(0.42, 1.5, sstep(e, 0, 0.8)), out = [], order = [6, 1, 8, 2, 7, 0];
      for (var n = 0; n < 6; n++) out.push(printed(box(0.28 * n, 0, (5 - n) * sp - 5 * sp / 2, 6, (1.6 + n * t) * lerp(0.3, 1, stagger(e, n, 6, 0.6)), 0.22), { front: work[order[n]] }));
      return out;
    },
    // 40+ projects → a stack of plates that spreads apart; every plate is a print, the top one lifts
    function (e) {
      var gap = lerp(0.12, 0.95, sstep(e, 0, 0.8)), out = [], order = [5, 7, 4, 8, 1, 0];
      for (var n = 0; n < 6; n++) {
        var lift = n === 5 ? 1.2 * sstep(e, 0.4, 1) : 0;
        out.push(printed(box(0, n * (0.3 + gap) + lift, 0, 6.2, 0.3, 6.2, n === 5 ? [2.3, 1.6, 0.35].map(function (r) { return { type: "circle", r: r }; }) : null), { top: work[order[n]] }));
      }
      return out;
    }
  ];

  global.IsoStudioVariants = [
    {
      id: "original", label: "Original",
      concept: "Studio: boxes, panels and plates in wireframe that fill up with the work",
      business: "Design & AI tooling studio",
      vsBg: "rgba(18,18,17,.84)",
      nav: { brand: "STOCKMOTION", links: ["About", "Work", "Services", "Process"], cta: "Contact ↗" },
      preload: function () { return loadWork(); },
      options: { scrub: true, scenes: STUDIO_SCENES }
    },
    {
      id: "food", label: "Food",
      concept: "A kitchen display: the melting word is the live order status, the rays are the heat around the burger",
      business: "Patty Club — smash-burger kitchen + weekly club",
      vsBg: "rgba(43,22,16,.88)",
      nav: { brand: "PATTY CLUB", links: ["Menu", "Burger Club", "Catering", "Franchise"], cta: "Order ↗" },
      options: { scrub: true, ramp: "·.:°oO@" }
    },
    {
      id: "fashion", label: "Fashion",
      concept: "A tailor's repair ledger: melting entries, rays from a pin cushion, cyanotype prints that develop into garments",
      business: "Second Seam — circular fashion: buy, mend, resell",
      vsBg: "rgba(31,29,27,.86)",
      nav: { brand: "Second Seam", links: ["Shop", "Sell", "Repairs", "Journal"], cta: "Visit ↗" },
      options: { scrub: true, ramp: ".-+x×X#" }
    }
  ];
})(window);
