/*
 * Scatter Stats — concept variants.
 * Same scatter maths, same odometer spring, same lighten trick. Each variant swaps, by role:
 *   the statement        studio manifesto        → an order printing on a receipt    → the life of a coat on its care label
 *   the photos in digits team photos             → seared crust, fries, sesame bun   → houndstooth, darned denim, tartan
 *   the stats            awards / clients / work → the order being called            → the size of the garment beside it
 * The photos inside the digits (assets/in-*.webp) are clamped to the card colour per channel, so with lighten the
 * card stays perfectly flat outside the digits (max(card, photo) = card).
 *
 * window.ScatterStatsVariants = [{ id, label, concept, business, theme, nav, vsBg }]; markup is in index.html.
 */
(function (global) {
  "use strict";

  global.ScatterStatsVariants = [
    {
      id: "original", label: "Original",
      concept: "Team photos inside the numbers",
      business: "Design studio — awards, clients, projects",
      theme: {}, vsBg: "rgba(18,18,18,.82)",
      nav: { brand: "Stockmotion®", links: ["WORK", "STUDIO", "FEED", "CONTACT"] }
    },
    {
      id: "food", label: "Food",
      concept: "The words print into a receipt; a pickup board calls the number and shows the order",
      business: "Patty Club — smash-burger delivery + weekly club",
      theme: {
        "--ss-bg": "#fff3df", "--ss-ink": "#2b1610", "--ss-muted": "#8a5a3c", "--ss-font": "Archivo, 'Helvetica Neue', Arial, sans-serif",
        "--ss-card": "#fff3df", "--ss-digit": "#000", "--ss-digit-font": "'Archivo Black', 'Arial Black', sans-serif", "--ss-digit-weight": "400",
        "--ss-btn-fg": "#fff3df", "--ss-panel": "rgba(255,243,223,.9)"
      },
      vsBg: "rgba(43,22,16,.88)",
      nav: { brand: "Patty Club", links: ["MENU", "CLUB", "KITCHENS", "ORDER"] }
    },
    {
      id: "fashion", label: "Fashion",
      concept: "The words weave into a care label; the size on the tag rolls with the garment beside it",
      business: "Second Seam — circular fashion: buy, mend, resell",
      theme: {
        "--ss-bg": "#e4dccd", "--ss-ink": "#1f1d1b", "--ss-muted": "#6f675c", "--ss-font": "'Instrument Sans', 'Helvetica Neue', Arial, sans-serif",
        "--ss-card": "#e4dccd", "--ss-digit": "#000", "--ss-digit-font": "'Playfair Display', Georgia, serif", "--ss-digit-style": "italic",
        "--ss-digit-weight": "900",   /* Instrument Serif is too thin to carry a textile inside the strokes */ "--ss-btn-fg": "#e4dccd", "--ss-panel": "rgba(228,220,205,.9)"
      },
      vsBg: "rgba(31,29,27,.86)",
      nav: { brand: "Second Seam", links: ["SHOP", "SELL", "REPAIR", "JOURNAL"] }
    }
  ];
})(window);
