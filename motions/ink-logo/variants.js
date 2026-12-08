/*
 * Ink Logo — concept variants.
 * Same fluid engine and numbers; each variant swaps, by role: the mark that becomes ink, the ink / paper /
 * diluted-wash colours (both themes of the loop), the phrase that arrives out of the flood, the copy and type.
 *   original  "sm" wordmark, black ink on cream      studio
 *   food      burger silhouette, ketchup on cream    Patty Club — smash-burger delivery club
 *   fashion   "Ss" monogram, indigo dye on linen     Second Seam — circular fashion: buy, mend, resell
 *
 * window.InkLogoVariants = [{ id, label, concept, business, theme, copy, options }]
 */
(function (global) {
  "use strict";

  /* burger in a 100×100 box: bun / cheese with drips / patty / bun, gaps wide enough to survive the 16px blur */
  var BURGER =
    "M10 44 C10 19 30 9 50 9 C70 9 90 19 90 44 Z " +                                    // top bun
    "M7 50 H93 V58 H84 L79 67 L74 58 H46 L40 69 L34 58 H18 L14 64 L10 58 H7 Z " +         // cheese + drips
    "M11 62 H89 A7 7 0 0 1 89 76 H11 A7 7 0 0 1 11 62 Z " +                               // patty
    "M12 82 H88 Q90 94 79 94 H21 Q10 94 12 82 Z";                                         // bottom bun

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
      concept: "A ketchup burger printed on a takeaway bag; scrolling soaks the bag",
      business: "Patty Club — smash-burger delivery + weekly club",
      theme: { paper: "#fff3df", ink: "#d7261e", accent: "#f2b705", display: "'Archivo Black', 'Arial Black', sans-serif", displayWeight: 400,
        mono: "'Space Mono', ui-monospace, monospace", body: "'Space Mono', ui-monospace, monospace", vsBg: "rgba(43,22,16,.88)", upper: true },
      copy: {
        label: "Patty Club", fallback: "PC", metaTop: "Bag Nº 0412", metaBottom: "Scroll to soak the bag",
        phrase: "Smashed<br>to order.",
        title: "Smashed to order.",
        text: "The burger on the bag is printed in sauce. Smear it with your cursor and it pulls itself back. Scroll and the sauce soaks the whole bag, then the stamp comes through: four burgers a week, every Friday, from $29 a month.",
        footL: "Patty Club — Burger Club", footR: "Keep scrolling ↓"
      },
      options: {
        startInverse: false,          // first pass: ketchup ink on cream; the loop brings cream on ketchup
        logo: {
          path: BURGER, viewBox: [0, 0, 100, 100],
          colors: { paper: "#fff3df", ink: "#d7261e", wash: "#e8674a", washInverse: "#f6c3a6" }
        }
      }
    },
    {
      id: "fashion",
      label: "Fashion",
      concept: "A cloth hanging in a dye vat; scrolling dips it in indigo",
      business: "Second Seam — circular fashion: buy, mend, resell",
      theme: { paper: "#e4dccd", ink: "#1f2a44", accent: "#b5532f", display: "'Instrument Serif', Georgia, serif", displayWeight: 400, italic: true,
        mono: "'IBM Plex Mono', ui-monospace, monospace", body: "'IBM Plex Mono', ui-monospace, monospace", vsBg: "rgba(31,29,27,.86)" },
      copy: {
        label: "Second Seam", fallback: "Ss", metaTop: "Vat 3 · indigo", metaBottom: "Scroll to dip the cloth",
        phrase: "Made to<br>last twice.",
        title: "Made to last twice.",
        text: "The monogram is resist-dyed on a linen panel hanging over the vat. Stir it with your cursor and the dye bleeds, then settles back. Scroll to dip the panel until it is fully indigo. Every piece we resell is mended and re-dyed by hand.",
        footL: "Second Seam — atelier", footR: "Keep scrolling ↓"
      },
      options: {
        startInverse: false,          // first pass: indigo dye on linen; the loop brings linen on indigo
        logo: {
          text: "Ss", font: "italic 400 400px 'Instrument Serif', Georgia, serif",
          colors: { paper: "#e4dccd", ink: "#1f2a44", wash: "#4a5a80", washInverse: "#b8b4a8" }
        }
      }
    }
  ];
})(window);
