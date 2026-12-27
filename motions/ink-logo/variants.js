/*
 * Ink Logo — concept variants.
 * Same fluid engine and numbers; each variant swaps, by role: the mark that becomes ink, the ink / paper /
 * diluted-wash colours (both themes of the loop), the phrase that arrives out of the flood, the copy and type.
 *   original  "sm" wordmark, black ink on cream      studio
 *   food      brand lettering, ketchup on kraft      Patty Club — smash-burger delivery club
 *   fashion   "Ss" monogram, indigo dye on linen     Second Seam — circular fashion: buy, mend, resell
 *
 * The bag, the table, the linen and the tub are photos, placed by variants.css. `relief` is a small map made from the same
 * photo (folds, grain, slope), so the ink bends over the creases and creeps along the threads of what it lies on. `pictures` lists the ones the first
 * screen needs, so the page can wait for them. Only the mark on the object is ink.
 * On an object the ink's `paper` colour is white: the canvas is multiplied into the photo, and white leaves it as it is.
 *
 * window.InkLogoVariants = [{ id, label, concept, business, theme, copy, options, pictures }]
 */
(function (global) {
  "use strict";

  global.InkLogoVariants = [
    {
      id: "original",
      label: "Original",
      concept: "Wordmark in black ink",
      business: "Studio — the logo you can touch",
      theme: { paper: "#f6f5f2", ink: "#050505", accent: "#f6f5f2", display: "Inter, Arial, sans-serif", displayWeight: 800,
        mono: "'JetBrains Mono', ui-monospace, monospace", body: "Inter, sans-serif", vsBg: "rgba(18,18,18,.82)" },
      copy: {
        label: "Stockmotion", fallback: "sm", metaTop: "Scroll top", metaBottom: "Scroll down",
        phrase: "Radical<br>art direction.",
        title: "Radical art direction.",
        text: "Move the cursor over the logo to push the ink: it swirls like ink in water, then pulls itself back together. Scroll to flood the screen. At the very bottom the logo returns in the other colour and the page loops back to the top.",
        footL: "Stockmotion — ink logo", footR: "Keep scrolling ↓"
      },
      options: { logo: { text: "sm", font: "900 400px Inter, Arial, sans-serif" } }
    },
    {
      id: "food",
      label: "Food",
      concept: "The name printed in ketchup on a takeaway bag; scrolling soaks the bag",
      business: "Patty Club — smash-burger delivery + weekly club",
      theme: { paper: "#fff3df", ink: "#d7261e", accent: "#f2b705", display: "'Archivo Black', 'Arial Black', sans-serif", displayWeight: 400,
        mono: "Archivo, 'Helvetica Neue', Arial, sans-serif", body: "Archivo, 'Helvetica Neue', Arial, sans-serif", vsBg: "rgba(43,22,16,.88)", upper: true },
      copy: {
        label: "Patty Club", fallback: "Patty Club", metaTop: "Bag Nº 0412", metaBottom: "Scroll to soak the bag",
        phrase: "Smashed<br>to order.",
        title: "Red right through.",
        text: "The name on the bag is printed in sauce. Smear it with your cursor and it pulls itself back. Scroll and the sauce soaks the whole bag, then the stamp comes through: four burgers a week, every Friday, from $29 a month.",
        footL: "Patty Club — Burger Club", footR: "Keep scrolling ↓"
      },
      pictures: ["table", "bag", "bag-mask", "bag-relief"],
      options: {
        startInverse: false,          // first pass: ketchup ink on the bag; the loop brings a soaked bag with a bare mark
        logo: {
          text: "PATTY\nCLUB", font: "400 400px 'Archivo Black', 'Arial Black', sans-serif", leading: .05, blur: 4, size: 1.12,
          centerY: .57,               // the middle of the bag's face, below the folded top
          relief: { src: "assets/bag-relief.webp", aspect: 1.073, bend: .012, fray: .025, wear: .5, lead: .05, wick: .05 },
          colors: { paper: "#ffffff", ink: "#ee2a1f", wash: "#f59a82", washInverse: "#f8b8a4" }
        }
      }
    },
    {
      id: "fashion",
      label: "Fashion",
      concept: "A linen panel hanging in a tub of indigo; scrolling lets the dye climb it",
      business: "Second Seam — circular fashion: buy, mend, resell",
      theme: { paper: "#e4dccd", ink: "#1f2a44", accent: "#b5532f", display: "'Instrument Serif', Georgia, serif", displayWeight: 400, italic: true,
        mono: "'Instrument Sans', 'Helvetica Neue', Arial, sans-serif", body: "'Instrument Sans', 'Helvetica Neue', Arial, sans-serif", vsBg: "rgba(31,29,27,.86)" },
      copy: {
        label: "Second Seam", fallback: "Ss", metaTop: "Tub 3 · indigo", metaBottom: "Scroll to dip the cloth",
        phrase: "Made to<br>last twice.",
        title: "Blue to the last thread.",
        text: "The monogram is resist-dyed on a linen panel hanging in the tub. Stir it with your cursor and the dye bleeds, then settles back. Scroll and it climbs the folds until the panel is fully indigo. Every piece we resell is mended and re-dyed by hand.",
        footL: "Second Seam — atelier", footR: "Keep scrolling ↓"
      },
      options: {
        startInverse: false,          // first pass: indigo on linen; the loop brings a dyed cloth with a bare monogram
        logo: {
          text: "Ss", font: "italic 400 400px 'Instrument Serif', Georgia, serif",
          blur: 5, size: 1.08, centerY: .43,
          relief: { src: "assets/cloth-relief.webp", aspect: 2.475, bend: .017, fray: .07, lead: .22, wick: .2, rise: 1.15 },
          colors: { paper: "#ffffff", ink: "#22357a", wash: "#8794bd", washInverse: "#a9b2cf" }
        }
      },
      pictures: ["cloth", "cloth-relief", "vat"]
    }
  ];
})(window);
