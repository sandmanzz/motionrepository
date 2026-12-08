/*
 * Orbit Words — concept variants.
 * Same silk, different garment: the stepped clockwise orbit (polar interpolation between four anchors,
 * pause at each, scroll-driven) stays; what orbits, around what, and what reaching a point means change.
 *   original  four brand values orbit a chrome star                                   (centred, decorative)
 *   food      a lazy Susan seen from above: four sides ride the turning table; each one that passes your
 *             seat (bottom) is served onto the receipt with a running total           (top-down table + receipt)
 *   fashion   a repair tracker: four repair stages orbit a coat whose mend stitches draw as you scroll; the
 *             left column shows the current stage large, with its ETA              (asymmetric, ring on the right)
 *
 * window.OrbitWordsVariants = [{ id, label, concept, business, cls, theme, eyebrow, object, words, extra, options, setup }]
 *   setup(section) → onUpdate({ p, n, s })
 */
(function (global) {
  "use strict";

  /* ---------- food: the table seen from above ---------- */
  var TABLE = [
    '<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A turning table with a burger on a plate">',
    '<defs><radialGradient id="owt-wood" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#c98b4f"/><stop offset="1" stop-color="#8e5528"/></radialGradient>',
    '<radialGradient id="owt-bun" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#ffd79a"/><stop offset=".6" stop-color="#e9a447"/><stop offset="1" stop-color="#b8661f"/></radialGradient></defs>',
    '<circle cx="200" cy="200" r="196" fill="url(#owt-wood)"/>',
    '<g fill="none" stroke="#7a4520" stroke-opacity=".35" stroke-width="2"><circle cx="200" cy="200" r="160"/><circle cx="200" cy="200" r="120"/><circle cx="200" cy="200" r="182"/></g>',
    '<circle cx="200" cy="200" r="92" fill="#fff8ec" stroke="#e8d9c0" stroke-width="6"/>',
    '<circle cx="200" cy="200" r="60" fill="#6dbb3f"/>',
    '<path d="M200 142c30 0 56 24 56 56 0 6-1 12-3 17l12 6-16 6c-10 14-28 23-49 23s-39-9-49-23l-16-6 12-6c-2-5-3-11-3-17 0-32 26-56 56-56z" fill="#f6c431"/>',
    '<circle cx="200" cy="200" r="52" fill="url(#owt-bun)"/>',
    '<g fill="#fff6e5"><ellipse cx="184" cy="180" rx="4" ry="2.4" transform="rotate(-30 184 180)"/><ellipse cx="212" cy="176" rx="4" ry="2.4" transform="rotate(20 212 176)"/><ellipse cx="226" cy="198" rx="4" ry="2.4" transform="rotate(70 226 198)"/><ellipse cx="196" cy="206" rx="4" ry="2.4"/><ellipse cx="176" cy="216" rx="4" ry="2.4" transform="rotate(40 176 216)"/><ellipse cx="214" cy="224" rx="4" ry="2.4" transform="rotate(-50 214 224)"/></g>',
    '<rect x="196" y="140" width="8" height="30" rx="2" fill="#d7261e"/>',
    '</svg>'
  ].join("");

  function side(svg, name, price) {
    return '<span class="owf-side">' + svg + '<span class="owf-tag"><b>' + name + '</b><i>$' + price + '</i></span></span>';
  }
  var SIDES = [
    side('<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="36" fill="#d7261e"/><g fill="#f2b705" stroke="#c98b2a" stroke-width="1.5"><rect x="24" y="14" width="7" height="40" rx="2" transform="rotate(-14 27 34)"/><rect x="34" y="10" width="7" height="44" rx="2"/><rect x="44" y="13" width="7" height="42" rx="2" transform="rotate(12 47 34)"/><rect x="30" y="18" width="7" height="38" rx="2" transform="rotate(6 33 37)"/></g><path d="M18 46h44l-6 22H24z" fill="#fff3df"/></svg>', "Fries", 4),
    side('<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" fill="#ffc2c2" stroke="#fff3df" stroke-width="6"/><circle cx="40" cy="40" r="20" fill="#fff8ec"/><circle cx="52" cy="28" r="5" fill="#d7261e"/><rect x="38" y="4" width="5" height="36" rx="2" fill="#d7261e" transform="rotate(25 40 22)"/></svg>', "Shake", 6),
    side('<svg viewBox="0 0 80 80"><g fill="none" stroke="#e9a447" stroke-width="9"><circle cx="28" cy="30" r="14"/><circle cx="52" cy="32" r="14"/><circle cx="38" cy="52" r="14"/></g><g fill="none" stroke="#b8661f" stroke-width="2"><circle cx="28" cy="30" r="14"/><circle cx="52" cy="32" r="14"/><circle cx="38" cy="52" r="14"/></g></svg>', "Onion rings", 5),
    side('<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" fill="#fff8ec" stroke="#e8d9c0" stroke-width="4"/><g fill="#8aa83a" stroke="#5e7a1e" stroke-width="2"><circle cx="30" cy="34" r="10"/><circle cx="50" cy="32" r="10"/><circle cx="40" cy="52" r="10"/></g><g fill="#cfe08a"><circle cx="30" cy="34" r="3"/><circle cx="50" cy="32" r="3"/><circle cx="40" cy="52" r="3"/></g></svg>', "Pickles", 2)
  ];

  /* ---------- fashion: the coat being mended ---------- */
  var COAT = [
    '<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A coat being mended">',
    '<path d="M200 40c-14 0-22 6-30 12l-74 30-46 150 40 12 30-96v214h160V148l30 96 40-12-46-150-74-30c-8-6-16-12-30-12z" fill="#b89a6a" stroke="#1f1d1b" stroke-width="4" stroke-linejoin="round"/>',
    '<path d="M170 52l30 70 30-70M200 122v240" fill="none" stroke="#1f1d1b" stroke-width="3"/>',
    '<g fill="#1f1d1b"><circle cx="214" cy="176" r="6"/><circle cx="214" cy="230" r="6"/><circle cx="214" cy="284" r="6"/></g>',
    '<path d="M108 250l-14 40" stroke="#1f1d1b" stroke-width="3"/>',
    // the tear on the elbow + the hem, mended by --mend (0..1)
    '<path d="M70 196c10-6 22-4 30 4" fill="none" stroke="#1f1d1b" stroke-width="3" stroke-dasharray="4 5" opacity=".55"/>',
    '<path class="owk-mend" pathLength="1" d="M62 186l12 6 4-12 10 8 6-12 10 8 4-12 10 8" fill="none" stroke="#b5532f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
    '<path class="owk-mend" pathLength="1" d="M128 352h144" fill="none" stroke="#b5532f" stroke-width="5" stroke-dasharray=".04 .03" stroke-linecap="round"/>',
    '</svg>'
  ].join("");
  function stage(icon, name) { return '<span class="owk-stage"><span class="owk-icon">' + icon + '</span><b>' + name + '</b></span>'; }
  var STAGES = [
    stage("⟳", "Collected"),
    stage("⌕", "Assessed"),
    stage("✕", "Mended"),
    stage("✓", "Back on the rail")
  ];
  var STAGE_TEXT = [
    ["Collected", "Picked up from your door on Monday. It is in the queue.", "ETA 6 days"],
    ["Assessed", "Elbow tear 4 cm, hem down 20 cm, one button loose.", "ETA 4 days"],
    ["Mended", "Darned in terracotta wool, hem re-sewn by hand.", "ETA 1 day"],
    ["Back on the rail", "Pressed, tagged and ready. Second life starts now.", "Ready"]
  ];

  global.OrbitWordsVariants = [
    {
      id: "original",
      label: "Original",
      concept: "Four brand values orbit a chrome star",
      business: "Brand studio — a mark that radiates",
      cls: "",
      theme: { bg: "#ffffff", fg: "#0d0d0d", pad: "#888888", font: "\"Archivo\", Helvetica, Arial, sans-serif", vsBg: "rgba(18,18,18,.82)" },
      eyebrow: ["A Mark", "That Radiates"],
      object: '<img src="assets/star.webp" alt="">',
      words: ["Clarity", "Conviction", "Collaboration", "Care"]
    },
    {
      id: "food",
      label: "Food",
      concept: "A lazy Susan: sides ride the turning table and get served to your receipt",
      business: "Patty Club — share-plates for the table",
      cls: "ow--food",
      theme: { bg: "#2b1610", fg: "#fff3df", pad: "#2b1610", font: "\"Space Mono\", monospace", vsBg: "rgba(20,10,6,.9)" },
      eyebrow: ["Patty Club", "Table for four"],
      object: TABLE,
      words: SIDES,
      extra: '<aside class="owf-receipt"><h3>Your table</h3><ol data-receipt></ol><p class="owf-total">Total <b data-total>$0</b></p><p class="owf-hint" data-hint>Scroll to turn the table.</p></aside><div class="owf-seat" aria-hidden="true">Your seat</div>',
      options: { html: true, spin: 0, objectRotate: 90 },
      setup: function (root) {
        var list = root.querySelector("[data-receipt]"), total = root.querySelector("[data-total]"), hint = root.querySelector("[data-hint]");
        var order = [0, 3, 2, 1], names = ["Fries", "Shake", "Onion rings", "Pickles"], prices = [4, 6, 5, 2], served = -1;
        return function (st) {
          // an item has been served once it has travelled past the bottom anchor (2 steps after it appeared)
          var got = [];
          for (var i = 0; i < 4; i++) if (st.s - order[i] >= 2 - 0.02) got.push(i);
          if (got.length === served) return;
          served = got.length;
          got.sort(function (a, b) { return order[a] - order[b]; });
          list.innerHTML = got.map(function (i) { return "<li><span>" + names[i] + "</span><span>$" + prices[i] + "</span></li>"; }).join("");
          total.textContent = "$" + (12 + got.reduce(function (s, i) { return s + prices[i]; }, 0));
          hint.textContent = got.length === 4 ? "Everything is on the table." : got.length ? "Keep turning." : "Scroll to turn the table.";
        };
      }
    },
    {
      id: "fashion",
      label: "Fashion",
      concept: "A repair tracker: stages orbit a coat whose mend stitches draw in",
      business: "Second Seam — mail-in repairs",
      cls: "ow--fashion",
      theme: { bg: "#e4dccd", fg: "#1f1d1b", pad: "#e4dccd", font: "\"IBM Plex Mono\", monospace", vsBg: "rgba(31,29,27,.86)" },
      eyebrow: ["Second Seam", "Repair no. 2291"],
      object: COAT,
      words: STAGES,
      extra: '<div class="owk-panel"><span class="owk-kicker">Your repair · trench, 1994</span><h2 data-stage>Collected</h2><p data-stage-text></p><p class="owk-eta" data-eta></p><div class="owk-bar"><i data-bar></i></div></div>',
      options: { html: true, spin: 6 },
      setup: function (root) {
        var h = root.querySelector("[data-stage]"), t = root.querySelector("[data-stage-text]"), eta = root.querySelector("[data-eta]");
        var bar = root.querySelector("[data-bar]"), obj = root.querySelector(".ow__object"), cur = -1;
        return function (st) {
          var k = Math.max(0, Math.min(3, Math.floor(st.n + 0.0001)));
          obj.style.setProperty("--mend", Math.max(0, Math.min(1, (st.s - 1) / 2)).toFixed(3));
          bar.style.transform = "scaleX(" + Math.min(1, st.s / 3).toFixed(3) + ")";
          if (k === cur) return;
          cur = k;
          h.textContent = STAGE_TEXT[k][0]; t.textContent = STAGE_TEXT[k][1]; eta.textContent = STAGE_TEXT[k][2];
        };
      }
    }
  ];
})(window);
