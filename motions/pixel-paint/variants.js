/*
 * Pixel Paint — concept variants.
 * Same silk, different garment: every variant keeps the core effect (a noise-thresholded cell field whose
 * edges shimmer + timed cell blocks left by the pointer) but changes its FORM:
 *
 *   original  field = background landscape, blocks = colour you leave behind        (centred hero)
 *   food      field = the seasoned steel of a griddle (an object on the page, shimmer = heat haze);
 *             blocks = round patties that spread when pressed and cook raw → crust over their life;
 *             when a patty's life ends it is "served" and ticks a line on the order ticket   (two-column order page)
 *   fashion   field = the knit of a sweater (masked to a garment silhouette, noise gaps = moth holes);
 *             blocks = yarn darns that snap to the nearest hole, fill only the gaps, and wear thin   (product page)
 *
 * window.PixelPaintVariants = [{ id, label, concept, business, template, options, setup(scope, api) }]
 *   template  id of a <template> in index.html (null = keep the original markup)
 *   options   PixelPaint options; target = selector inside the variant markup that gets the field
 *   setup     optional demo wiring (counters); returns a cleanup function
 */
(function (global) {
  "use strict";

  /* sweater silhouette, viewBox 400 × 420 */
  var SWEATER = "M128 26 C150 18 160 16 168 18 C180 48 220 48 232 18 C240 16 250 18 272 26 L352 64 C368 72 376 84 380 100 " +
    "L398 252 C399 262 393 268 384 270 L346 278 C336 280 330 274 328 264 L314 168 L314 392 C314 404 306 410 296 410 " +
    "L104 410 C94 410 86 404 86 392 L86 168 L72 264 C70 274 64 280 54 278 L16 270 C7 268 1 262 2 252 L20 100 " +
    "C24 84 32 72 48 64 Z";

  global.PixelPaintVariants = [
    {
      id: "original",
      label: "Original",
      concept: "Gray landscape behind the hero, colour blocks where the cursor has been",
      business: "Design-education platform — weekly guides",
      template: null,
      options: { theme: "dark", keepOut: ".demo-pill, h1, p, .demo-cta" }
    },
    {
      id: "food",
      label: "Food",
      concept: "The field is a griddle; the cursor smashes patties that cook, then get served to the ticket",
      business: "Patty Club — smash burgers, you press the patty",
      template: "tpl-food",
      options: {
        target: "[data-pp]",
        cell: 8, gap: 1,
        field: { light: "#2b2421", mid: "#332b27", deep: "#3d332e", ink: "#4a3e37" },   // seasoned steel
        threshold: 0.5, mobileThreshold: 0.54,
        hole: { strength: 0 }, topBias: 0,
        breathe: 0.07, shimmerSpeed: 3.2,          // faster, wider shimmer = heat haze over the plate
        blockForm: "disc", block: [6, 10], mobileBlock: [5, 8], grow: 0.35,   // a smash spreads out
        colorOverLife: ["#f39a93", "#e07264", "#b5573a", "#7b3a1f", "#4a210f"],   // raw → seared → crust
        spawnEvery: 0.45, jitter: 1, life: [4, 7], mobileLife: [4, 7], mobileEvery: 1.1, fade: 0.7, alpha: 1,
        autoAmp: [0.3, 0.3]
      },
      setup: function (scope, hooks) {
        var count = scope.querySelector("[data-count]"), lines = scope.querySelectorAll("[data-line]");
        var up = scope.querySelector("[data-orderup]"), served = 0, done = 0, t = 0;
        hooks.onExpire = function () {
          served++;
          count.textContent = String(served).padStart(2, "0");
          if (done < lines.length) lines[done++].classList.add("is-done");
          if (done === lines.length && !t) {
            up.classList.add("is-on");
            t = setTimeout(function () {
              lines.forEach(function (l) { l.classList.remove("is-done"); });
              up.classList.remove("is-on"); done = 0; t = 0;
            }, 1800);
          }
        };
        return function () { clearTimeout(t); };
      }
    },
    {
      id: "fashion",
      label: "Fashion",
      concept: "The field is a knit sweater with moth holes; the cursor darns the holes with coloured yarn",
      business: "Second Seam — archive knitwear, mended and re-homed",
      template: "tpl-fashion",
      options: {
        target: "[data-pp]",
        cell: 10, gap: 0,
        mask: { path: SWEATER, viewBox: [400, 420] },
        field: { light: "#d6c39c", mid: "#c9b287", deep: "#b89d70", ink: "#a2865a" },   // oatmeal wool
        fieldShape: "knit", blockShape: "knit",
        noiseScales: [7, 3.5, 1.6],                // small, scattered patches = moth holes, not continents
        threshold: 0.36, mobileThreshold: 0.36,      // dense knit, the noise lows become holes
        hole: { strength: 0 }, topBias: 0,
        breathe: 0.025, shimmerSpeed: 0.6,         // holes fray slowly
        onlyOnHoles: true, holeSearch: 7,
        colors: ["#d9472b", "#2f5fb0", "#e3a21a", "#3c8c5a", "#c95d97"],
        block: [4, 8], mobileBlock: [4, 6], jitter: 1,
        spawnEvery: 0.12, life: [10, 16], mobileLife: [10, 16], mobileEvery: 0.6, fade: 4, alpha: 1,
        autoAmp: [0.28, 0.3]
      },
      setup: function (scope, hooks) {
        var count = scope.querySelector("[data-count]"), n = 0;
        hooks.onSpawn = function () { n++; count.textContent = n; };
        return function () {};
      }
    }
  ];
})(window);
