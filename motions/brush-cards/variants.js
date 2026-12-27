/*
 * Brush Cards — concept variants. Same engine (a giant brush stroke draws across a card, a second stroke
 * inside an SVG mask paints the hover picture in), new forms:
 *   original  agency work grid: three tall photo cards, hover paints the second photo in, leave wipes it away
 *   food      sauce the menu: a menu LIST of wide rows; hover squirts a ketchup/mustard zig-zag that turns a
 *             one-ink print on kraft paper into the same photo in full colour, clicking a row puts it on a tray,
 *             the tray ends in an order
 *   fashion   mend the quilt: a 3 × 3 patchwork of worn swatches; each stroke is an indigo dye pass that
 *             mends the square for good (latch), and when all nine are mended the quilt is cut into a coat
 *
 * Every picture is a photo in assets/: print-* → menu-* (food), worn-* → mended-* and coat (fashion).
 * window.BrushCardsVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  var ARROW = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M1.17 17.94 18.65 2.3M5.84 1.17l12.81 1.13-.3 12.86" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---------------- ORIGINAL ---------------- */
  function oCard(ink, base, hover, alt, logo, logoColor, name, cat) {
    return '<a class="bc-card" href="#" style="--bc-ink:' + ink + '"><div class="bc-media">' +
      '<img class="bc-base" src="assets/' + base + '" alt="' + alt + '"><img class="bc-hover" src="assets/' + hover + '" alt=""></div>' +
      '<div class="bc-detail"><span class="bc-logo"' + (logoColor ? ' style="color:' + logoColor + '"' : "") + '>' + logo + '</span>' +
      '<span class="bc-name"><b>' + name + '</b><small>' + cat + '</small></span><span class="bc-arrow">' + ARROW + '</span></div></a>';
  }
  var original = [
    '<div class="demo-head"><span>Selected work</span><h2>Things we<br>made lately</h2></div>',
    '<section class="bc" data-bc><div class="bc-grid">',
    oCard("#fde1fd", "p12.webp", "northwool-knit.webp", "Cream knit sweater on a model", "N", "", "Northwool", "Apparel"),
    oCard("#1a54e4", "p04.webp", "sole-lab-run.webp", "Black running shoe with orange glow", "S", "#fff", "Sole Lab", "Sport &amp; Tech"),
    oCard("#f25525", "p07.webp", "lantern-week-river.webp", "Crowd under paper lanterns at a festival", "L", "#fff", "Lantern Week", "Events &amp; Culture"),
    '</div></section>',
    '<div style="height:80px"></div>'
  ].join("\n");

  /* the pictures fade in together once they can be drawn, or after 2.5 s on a slow line */
  function whenReady(root, urls) {
    var limit = setTimeout(show, 2500);
    function show() { clearTimeout(limit); root.classList.add("is-ready"); }
    Promise.all(urls.map(function (u) { var im = new Image(); im.src = u; return im.decode().catch(function () {}); })).then(show);
    return function () { clearTimeout(limit); };
  }

  /* ---------------- FOOD — sauce the menu ----------------
   * Each row starts as a brown print on kraft paper (print-*); the hover picture is the same shot in colour (menu-*). */
  var MENU = [
    { id: "club", name: "Club Stack", note: "Single smash, cheddar, pickles", price: 11, ink: "#d7261e" },
    { id: "double", name: "Double Smash", note: "Two patties, two slices", price: 14, ink: "#f2b705" },
    { id: "fries", name: "Chilli Fries", note: "Skin-on, beef chilli, cheese", price: 7, ink: "#d7261e" },
    { id: "shake", name: "Choc Shake", note: "Malt, whipped cream, flakes", price: 6, ink: "#4a2416" }
  ];
  // sauce-bottle zig-zags (viewBox 1200 × 560): back and forth across a wide row, not a scribble down a tall card
  var FOOD_FG = "M60 70C400 10 800 130 1140 60C800 150 400 170 60 210C400 250 800 230 1140 300C800 360 400 380 60 420C400 470 800 520 1140 500";
  var FOOD_MASK = "M1140 40C800 90 400 0 60 110C400 160 800 170 1140 250C800 300 400 290 60 370C400 420 800 470 1140 530C800 600 400 620 40 580";
  var food = [
    '<section class="bc bcf" data-bc>',
    '  <header class="bcf-head"><b>Patty Club</b><h2>Sauce<br>your<br>order</h2><p>Hover a row to sauce it. Click to put it on your tray.</p></header>',
    '  <div class="bc-grid bcf-list">',
    MENU.map(function (m, i) {
      return '<a class="bc-card bcf-row" href="#" data-i="' + i + '" style="--bc-ink:' + m.ink + '"><div class="bc-media"><img class="bc-base" src="assets/print-' + m.id + '.webp" alt="' + m.name + '"><img class="bc-hover" src="assets/menu-' + m.id + '.webp" alt=""></div>' +
        '<div class="bc-detail"><span class="bc-logo">0' + (i + 1) + '</span><span class="bc-name"><b>' + m.name + '</b><small>' + m.note + '</small></span>' +
        '<span class="bcf-price">$' + m.price + '</span><span class="bc-arrow" aria-label="Add to tray"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2v16M2 10h16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></span></div></a>';
    }).join("\n"),
    '  </div>',
    '  <div class="bcf-tray" aria-live="polite"><span class="bcf-tray-label">Your tray</span><ul class="bcf-items"><li class="bcf-empty">Empty. Pick something saucy.</li></ul>',
    '    <button type="button" class="bcf-go" disabled>Send to the grill · $0</button></div>',
    '</section>'
  ].join("\n");

  function startFood(host) {
    var root = host.querySelector("[data-bc]");
    var stop = whenReady(root, [].concat.apply([], MENU.map(function (m) { return ["assets/print-" + m.id + ".webp", "assets/menu-" + m.id + ".webp"]; })));
    var bc = BrushCards.mount(root, { fgPath: FOOD_FG, fgViewBox: [1200, 560], maskPath: FOOD_MASK, maskViewBox: [1200, 560], strokeWidth: 330 });
    var tray = [], list = root.querySelector(".bcf-items"), go = root.querySelector(".bcf-go"), sent = false;
    function paint() {
      var total = 0; list.innerHTML = "";
      if (!tray.length) list.innerHTML = '<li class="bcf-empty">Empty. Pick something saucy.</li>';
      MENU.forEach(function (m, i) {                                                  // one chip per dish, with a count
        var n = tray.filter(function (t) { return t === i; }).length, li;
        if (!n) return;
        total += n * m.price; li = document.createElement("li"); li.textContent = m.name + (n > 1 ? " × " + n : ""); list.appendChild(li);
      });
      go.disabled = !tray.length || sent;
      go.textContent = sent ? "Order #015 is on the grill · ready in 7 min" : "Send to the grill · $" + total;
    }
    function onClick(e) {
      var row = e.target.closest(".bcf-row"); if (!row) return;
      e.preventDefault();
      if (sent) { sent = false; tray = []; root.classList.remove("is-sent"); }
      tray.push(+row.dataset.i); paint();
    }
    function onGo() { if (!tray.length) return; sent = true; root.classList.add("is-sent"); paint(); }
    root.addEventListener("click", onClick); go.addEventListener("click", onGo);
    global.bc = bc;
    return function () { stop(); root.removeEventListener("click", onClick); go.removeEventListener("click", onGo); bc.destroy(); };
  }

  /* ---------------- FASHION — mend the quilt ---------------- */
  var CLOTH = ["Denim", "Tartan", "Corduroy", "Linen", "Houndstooth", "Lambswool", "Breton", "Satin", "Cable knit"];
  function swatch(state, name) { return "assets/" + state + "-" + name.split(" ")[0].toLowerCase() + ".webp"; }
  var fashion = [
    '<section class="bc bcx" data-bc>',
    '  <div class="bcx-side"><p class="bcx-k">Second Seam · patchwork desk</p><h2 tabindex="-1">Nine offcuts,<br><em>one coat.</em></h2>',
    '    <div class="bcx-steps"><div class="bcx-work"><p>Pass over a worn square to dye and mend it. A mend stays mended.</p><p class="bcx-count" aria-live="polite"><b>0</b> / 9 mended</p></div>',
    '      <div class="bcx-done" inert><p>Patchwork chore coat · 9 offcuts · ready to wear</p><button type="button" class="bcx-again">Start another coat</button></div></div></div>',
    '  <div class="bcx-stage"><div class="bcx-shade"></div><div class="bc-grid bcx-quilt">',
    CLOTH.map(function (c, i) {
      return '<div class="bc-card bcx-sq" tabindex="0" style="--bc-ink:' + (i % 2 ? "#b5532f" : "#1f2f57") + '"><div class="bc-media"><img class="bc-base" src="' + swatch("worn", c) + '" alt="Worn ' + c.toLowerCase() + ' offcut with a hole"><img class="bc-hover" src="' + swatch("mended", c) + '" alt=""></div><span class="bcx-tag">' + c + '</span></div>';
    }).join("\n"),
    '  </div><img class="bcx-coat" src="assets/coat.webp" alt="Chore coat made of the nine mended offcuts"></div>',
    '</section>'
  ].join("\n");

  function startFashion(host) {
    var root = host.querySelector("[data-bc]"), sq = root.querySelectorAll(".bcx-sq"), count = root.querySelector(".bcx-count b"), done = root.querySelector(".bcx-done"), again = root.querySelector(".bcx-again"), title = root.querySelector("h2");
    var bc = null, n = 0, coatT = 0;
    var stop = whenReady(root, ["assets/coat.webp"].concat(CLOTH.map(swatch.bind(null, "worn")), CLOTH.map(swatch.bind(null, "mended"))));
    function begin() {
      if (bc) bc.destroy();
      n = 0; count.textContent = 0; done.inert = true;
      root.classList.remove("is-coat");
      sq.forEach(function (el) { el.classList.remove("is-mended"); el.tabIndex = 0; });
      global.bc = bc = BrushCards.mount(root, {
        latch: true, strokeWidth: 1000,
        onComplete: function (i, el) {
          el.classList.add("is-mended"); n++; count.textContent = n;
          if (n === CLOTH.length) coatT = setTimeout(cut, 350);
        }
      });
    }
    function cut() { root.classList.add("is-coat"); done.inert = false; sq.forEach(function (el) { el.tabIndex = -1; }); }
    function restart() { begin(); title.focus({ preventScroll: true }); }
    again.addEventListener("click", restart);
    begin();
    return function () { clearTimeout(coatT); stop(); again.removeEventListener("click", restart); bc.destroy(); };
  }

  global.BrushCardsVariants = [
    { id: "original", label: "Original", concept: "Work grid: hover paints the second photo in, leave wipes it away", business: "Agency — selected work",
      html: original, start: function (host) { var b = BrushCards.mount(host.querySelector("[data-bc]")); global.bc = b; return function () { b.destroy(); }; } },
    { id: "food", label: "Food", concept: "Sauce the menu: a sauce zig-zag turns each printed row into the real dish; click fills a tray that ends in an order", business: "Patty Club — smash-burger delivery",
      html: food, start: startFood },
    { id: "fashion", label: "Fashion", concept: "Mend the quilt: each dye stroke mends a worn swatch for good; nine mends cut the quilt into a coat", business: "Second Seam — circular resale & repair",
      html: fashion, start: startFashion }
  ];
})(window);
