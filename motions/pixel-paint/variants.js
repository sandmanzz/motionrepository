/*
 * Pixel Paint — concept variants.
 * Same silk, different garment: every variant keeps the core effect (a noise-thresholded cell field whose
 * edges shimmer + timed cell blocks left by the pointer) but changes its FORM:
 *
 *   original  field = background landscape, blocks = colour you leave behind        (centred hero)
 *   food      field = the seasoned steel of a griddle, sampled from a photo (shimmer = heat haze);
 *             blocks = round patties printed from a photo of seared crust: they spread when pressed and go raw → crust;
 *             when a patty's life ends it is "served" and ticks a line on the order ticket   (two-column order page)
 *   fashion   field = an Aran jumper: every V stitch takes its two colours and its shape from the photo (noise gaps = moth
 *             holes); blocks = yarn darns lit like the wool around them, they fill only the gaps and wear thin (product page)
 *
 * window.PixelPaintVariants = [{ id, label, concept, business, template, images, options(loadedImages) | options, setup(scope, api) }]
 *   template  id of a <template> in index.html (null = keep the original markup)
 *   options   PixelPaint options; target = selector inside the variant markup that gets the field
 *   images    photos the engine reads; the page loads them first and hands them to options()
 *   setup     optional demo wiring (counters); returns a cleanup function
 */
(function (global) {
  "use strict";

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
      images: { steel: "assets/griddle.webp", crust: "assets/crust.webp" },
      options: function (img) {
        return {
          target: "[data-pp]",
          cell: global.innerWidth > 1600 ? 7 : 5, gap: 1,
          photo: { image: img.steel, fit: "cover", contrast: 1.15, under: 0.34 },
          blockPhoto: { image: img.crust, raw: ["#3d120f", "#c9756a"] },
          threshold: 0.33, mobileThreshold: 0.33,
          hole: { strength: 0 }, topBias: 0,
          breathe: 0.05, shimmerSpeed: 3.2,          // fast shimmer = heat haze over the plate
          blockForm: "disc", block: [27, 35], mobileBlock: [22, 27], spacing: 1.02, grow: 0.35,   // a smash spreads out
          spawnEvery: 0.4, jitter: 1, life: [5, 9], mobileLife: [5, 9], mobileEvery: 0.9, fade: 0.7, alpha: 1,
          autoplay: 1e6, autoAmp: [0.36, 0.34]       // the grill keeps working until a hand takes over
        };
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
            }, 3200);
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
      images: { jumper: "assets/jumper.webp" },
      options: function (img) {
        return {
          target: "[data-pp]",
          cell: global.innerWidth > 1600 ? 8 : 6, gap: 0,
          photo: { image: img.jumper, fit: "contain", mask: true, contrast: 1.5, gain: 1.16, under: 0.74 },
          fieldShape: "knit", blockShape: "knit",
          noiseScales: [11, 4.5, 1.8],               // small, scattered patches = moth holes, not continents
          threshold: 0.27, mobileThreshold: 0.27,    // dense knit, the noise lows become holes
          hole: { strength: 0 }, topBias: 0,
          breathe: 0.02, shimmerSpeed: 0.6,          // holes fray slowly
          onlyOnHoles: true, holeSearch: 12,
          colors: ["#b5532f", "#33507f", "#c8922c", "#5c7350", "#a85a63"],
          block: [6, 11], mobileBlock: [5, 9], jitter: 2,
          spawnEvery: 0.12, life: [14, 22], mobileLife: [14, 22], mobileEvery: 0.5, fade: 4, alpha: 1,
          autoplay: 1e6, autoAmp: [0.34, 0.36]
        };
      },
      setup: function (scope, hooks) {
        var count = scope.querySelector("[data-count]"), n = 0;
        hooks.onSpawn = function () { n++; count.textContent = n; };
        return function () {};
      }
    }
  ];
})(window);
