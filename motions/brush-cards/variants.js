/*
 * Brush Cards — concept variants. Same engine (a giant brush stroke draws across a card, a second stroke
 * inside an SVG mask paints the hover picture in), new forms:
 *   original  agency work grid: three tall photo cards, hover paints the second photo in, leave wipes it away
 *   food      sauce the menu: a menu LIST of wide rows; hover squirts a ketchup/mustard zig-zag that turns a
 *             pencil sketch into the cooked item, clicking a row puts it on a tray, the tray ends in an order
 *   fashion   mend the quilt: a 3 × 3 patchwork of worn swatches; each stroke is an indigo dye pass that
 *             mends the square for good (latch), and when all nine are mended the quilt is cut into a coat
 *
 * Food and fashion pictures are drawn in code (canvas → data URL), so the concepts need no photography.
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
    oCard("#fde1fd", "p12.webp", "p09.webp", "Cream knit sweater on a model", "N", "", "Northwool", "Apparel"),
    oCard("#1a54e4", "p04.webp", "p05.webp", "Black running shoe with orange glow", "S", "#fff", "Sole Lab", "Sport &amp; Tech"),
    oCard("#f25525", "p07.webp", "p08.webp", "Crowd under paper lanterns at a festival", "L", "#fff", "Lantern Week", "Events &amp; Culture"),
    '</div></section>',
    '<div style="height:80px"></div>'
  ].join("\n");

  /* ---------------- shared canvas helpers ---------------- */
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  /* ---------------- FOOD — sauce the menu ----------------
   * Each item is drawn twice from the same shapes: "sketch" (pencil outline on kraft) and "cooked" (filled, sauced). */
  function shapeBurger(double) {
    return function (P, cx, base) {
      P.shape("#d98a3d", function (g) { g.moveTo(cx - 200, base - 40); g.lineTo(cx + 200, base - 40); g.quadraticCurveTo(cx + 196, base + 10, cx, base + 12); g.quadraticCurveTo(cx - 196, base + 10, cx - 200, base - 40); });
      var y = base - 40;
      for (var k = 0; k < (double ? 2 : 1); k++) {
        P.shape("#5b2c19", function (g) { g.ellipse(cx, y - 24, 214, 30, 0, 0, Math.PI * 2); });
        P.shape("#f2b705", function (g) { g.moveTo(cx - 210, y - 52); g.lineTo(cx + 210, y - 52); g.lineTo(cx + 190, y - 38); g.lineTo(cx + 120, y - 6); g.lineTo(cx + 96, y - 40); g.lineTo(cx - 30, y - 40); g.lineTo(cx - 60, y - 2); g.lineTo(cx - 90, y - 40); g.lineTo(cx - 210, y - 40); g.closePath(); });
        y -= 54;
      }
      P.shape("#7da34a", function (g) { for (var x = -200; x <= 200; x += 25) g.lineTo(cx + x, y - 8 + (x / 25 % 2 ? 10 : -4)); g.lineTo(cx + 200, y - 20); g.lineTo(cx - 200, y - 20); g.closePath(); });
      P.shape("#e08a32", function (g) { g.moveTo(cx - 206, y - 16); g.quadraticCurveTo(cx - 210, y - 190, cx, y - 194); g.quadraticCurveTo(cx + 210, y - 190, cx + 206, y - 16); g.closePath(); });
      P.seeds(cx, y - 120, 150, 50);
    };
  }
  function shapeFries(P, cx, base) {
    for (var i = 0; i < 9; i++) {
      var x = cx - 120 + i * 30, h = 150 + (i * 47 % 5) * 18, r = (i - 4) * .06;
      P.shape(i % 2 ? "#f2b705" : "#f7c948", function (g) { g.save(); g.translate(x, base - 160); g.rotate(r); g.rect(-12, -h, 24, h + 40); g.restore(); });
    }
    P.shape("#d7261e", function (g) { g.moveTo(cx - 160, base - 190); g.lineTo(cx + 160, base - 190); g.lineTo(cx + 120, base + 10); g.lineTo(cx - 120, base + 10); g.closePath(); });
    P.shape("#fff3df", function (g) { g.arc(cx, base - 90, 42, 0, Math.PI * 2); });
  }
  function shapeShake(P, cx, base) {
    P.shape("#1d1410", function (g) { g.moveTo(cx + 18, base - 290); g.lineTo(cx + 70, base - 400); g.lineTo(cx + 86, base - 394); g.lineTo(cx + 36, base - 284); g.closePath(); });
    P.shape("#fff3df", function (g) { g.ellipse(cx, base - 290, 118, 60, 0, Math.PI, 0); g.closePath(); });
    P.shape("#f4a7b9", function (g) { g.moveTo(cx - 120, base - 290); g.lineTo(cx + 120, base - 290); g.lineTo(cx + 84, base + 10); g.lineTo(cx - 84, base + 10); g.closePath(); });
    P.shape("#d7261e", function (g) { g.arc(cx + 10, base - 356, 18, 0, Math.PI * 2); });
    P.shape("#fff3df", function (g) { g.rect(cx - 106, base - 170, 212, 34); });
  }
  function painter(g, mode, seed) {
    var R = rng(seed);
    return {
      shape: function (fill, build) {
        g.beginPath(); build(g);
        if (mode === "cooked") { g.fillStyle = fill; g.fill(); g.lineWidth = 6; g.strokeStyle = "#1d1410"; g.stroke(); return; }
        g.strokeStyle = "rgba(40,30,20,.78)"; g.lineWidth = 2.2;        // pencil: two slightly offset passes
        g.save(); g.translate(R() * 3 - 1.5, R() * 3 - 1.5); g.stroke(); g.restore();
        g.save(); g.globalAlpha = .45; g.translate(R() * 5 - 2.5, R() * 5 - 2.5); g.stroke(); g.restore();
      },
      seeds: function (cx, cy, rx, ry) {
        for (var i = 0; i < 14; i++) {
          var a = R() * Math.PI * 2, r = Math.sqrt(R());
          g.beginPath(); g.ellipse(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, 9, 5, R() * 2, 0, Math.PI * 2);
          if (mode === "cooked") { g.fillStyle = "#fff3df"; g.fill(); } else { g.lineWidth = 1.6; g.strokeStyle = "rgba(40,30,20,.6)"; g.stroke(); }
        }
      }
    };
  }
  function foodPicture(shape, mode, sauce, seed, scale) {
    var W = 1200, H = 560, c = canvas(W, H), g = c.getContext("2d"), R = rng(seed + 7);
    if (mode === "cooked") {
      g.fillStyle = "#fff3df"; g.fillRect(0, 0, W, H);
      g.fillStyle = "rgba(215,38,30,.12)";                                 // gingham tray liner
      for (var x = 0; x < W; x += 80) g.fillRect(x, 0, 40, H);
      for (var y = 0; y < H; y += 80) g.fillRect(0, y, W, 40);
    } else {
      g.fillStyle = "#e6cfa6"; g.fillRect(0, 0, W, H);
      for (var i = 0; i < 2600; i++) { g.fillStyle = "rgba(90,60,20," + (R() * .08) + ")"; g.fillRect(R() * W, R() * H, 2, 2); }   // kraft fibres
      g.strokeStyle = "rgba(40,30,20,.25)"; g.lineWidth = 1.5; g.setLineDash([10, 8]);
      g.beginPath(); g.moveTo(120, H - 60); g.lineTo(W - 120, H - 60); g.stroke(); g.setLineDash([]);
    }
    g.save(); g.translate(W / 2, H - 80); g.scale(scale || 1, scale || 1);
    shape(painter(g, mode, seed), 0, 0);
    g.restore();
    if (mode === "cooked" && sauce) {                                       // the sauce zig-zag the brush just "squirted"
      g.strokeStyle = sauce; g.lineWidth = 16; g.lineCap = g.lineJoin = "round"; g.beginPath();
      for (var k = 0; k <= 12; k++) g.lineTo(W / 2 - 190 + k * 32, 150 + (k % 2 ? 46 : 0));
      g.stroke();
    }
    return c.toDataURL("image/jpeg", .86);
  }

  var MENU = [
    { name: "Club Stack", note: "Single smash, cheddar, pickles", price: 11, scale: 1.3, shape: shapeBurger(false), ink: "#d7261e", sauce: "#d7261e" },
    { name: "Double Smash", note: "Two patties, two slices", price: 14, scale: 1.2, shape: shapeBurger(true), ink: "#f2b705", sauce: "#f2b705" },
    { name: "Club Fries", note: "Skin-on, sea salt, dip", price: 5, shape: shapeFries, ink: "#d7261e", sauce: "#d7261e" },
    { name: "Pink Shake", note: "Strawberry, soft serve", price: 6, shape: shapeShake, ink: "#f4a7b9", sauce: null }
  ];
  // sauce-bottle zig-zags (viewBox 1200 × 560): back and forth across a wide row, not a scribble down a tall card
  var FOOD_FG = "M60 70C400 10 800 130 1140 60C800 150 400 170 60 210C400 250 800 230 1140 300C800 360 400 380 60 420C400 470 800 520 1140 500";
  var FOOD_MASK = "M1140 40C800 90 400 0 60 110C400 160 800 170 1140 250C800 300 400 290 60 370C400 420 800 470 1140 530";
  var food = [
    '<section class="bc bcf" data-bc>',
    '  <header class="bcf-head"><b>Patty Club</b><h2>Sauce<br>your<br>order</h2><p>Hover a row to sauce it. Click to put it on your tray.</p></header>',
    '  <div class="bc-grid bcf-list">',
    MENU.map(function (m, i) {
      return '<a class="bc-card bcf-row" href="#" data-i="' + i + '" style="--bc-ink:' + m.ink + '"><div class="bc-media"><img class="bc-base" alt="' + m.name + ', pencil sketch"><img class="bc-hover" alt=""></div>' +
        '<div class="bc-detail"><span class="bc-logo">0' + (i + 1) + '</span><span class="bc-name"><b>' + m.name + '</b><small>' + m.note + '</small></span>' +
        '<span class="bcf-price">$' + m.price + '</span><span class="bc-arrow" aria-label="Add to tray"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2v16M2 10h16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></span></div></a>';
    }).join("\n"),
    '  </div>',
    '  <div class="bcf-tray" aria-live="polite"><span class="bcf-tray-label">Your tray</span><ul class="bcf-items"><li class="bcf-empty">Empty. Pick something saucy.</li></ul>',
    '    <button type="button" class="bcf-go" disabled>Send to the grill · $0</button></div>',
    '</section>'
  ].join("\n");

  function startFood(host) {
    var root = host.querySelector("[data-bc]"), rows = root.querySelectorAll(".bcf-row");
    MENU.forEach(function (m, i) {
      rows[i].querySelector(".bc-base").src = foodPicture(m.shape, "sketch", null, 11 + i, m.scale);
      rows[i].querySelector(".bc-hover").src = foodPicture(m.shape, "cooked", m.sauce, 11 + i, m.scale);
    });
    var bc = BrushCards.mount(root, { fgPath: FOOD_FG, fgViewBox: [1200, 560], maskPath: FOOD_MASK, maskViewBox: [1200, 560], strokeWidth: 300 });
    var tray = [], list = root.querySelector(".bcf-items"), go = root.querySelector(".bcf-go"), sent = false;
    function paint() {
      var total = 0; list.innerHTML = "";
      if (!tray.length) list.innerHTML = '<li class="bcf-empty">Empty. Pick something saucy.</li>';
      tray.forEach(function (i) { total += MENU[i].price; var li = document.createElement("li"); li.textContent = MENU[i].name; list.appendChild(li); });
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
    return function () { root.removeEventListener("click", onClick); go.removeEventListener("click", onGo); bc.destroy(); };
  }

  /* ---------------- FASHION — mend the quilt ---------------- */
  var CLOTH = [
    { name: "Denim", base: "#3f5f8a", line: "#2b4466", kind: "twill" },
    { name: "Tartan", base: "#b5532f", line: "#1f1d1b", kind: "tartan" },
    { name: "Corduroy", base: "#c8922f", line: "#9c6c1a", kind: "cord" },
    { name: "Linen", base: "#d8cdb8", line: "#b9ab92", kind: "slub" },
    { name: "Gingham", base: "#f4f1ea", line: "#2f4a39", kind: "gingham" },
    { name: "Tweed", base: "#6f6455", line: "#3c352c", kind: "tweed" },
    { name: "Canvas", base: "#a9a284", line: "#7f7960", kind: "slub" },
    { name: "Chambray", base: "#8aa3c2", line: "#5f7ea6", kind: "twill" },
    { name: "Knit", base: "#7a2f2a", line: "#511c18", kind: "knit" }
  ];
  function weave(g, c, S, R) {
    g.fillStyle = c.base; g.fillRect(0, 0, S, S);
    g.strokeStyle = c.line; g.fillStyle = c.line;
    var i;
    if (c.kind === "twill") { g.lineWidth = 5; for (i = -S; i < S; i += 14) { g.beginPath(); g.moveTo(i, S); g.lineTo(i + S, 0); g.stroke(); } }
    if (c.kind === "cord") { for (i = 0; i < S; i += 24) g.fillRect(i, 0, 10, S); }
    if (c.kind === "tartan") { g.globalAlpha = .55; for (i = 40; i < S; i += 150) { g.fillRect(i, 0, 46, S); g.fillRect(0, i, S, 46); } g.globalAlpha = .8; g.fillStyle = "#e4dccd"; for (i = 100; i < S; i += 150) { g.fillRect(i, 0, 6, S); g.fillRect(0, i, S, 6); } g.globalAlpha = 1; }
    if (c.kind === "gingham") { g.globalAlpha = .45; for (i = 0; i < S; i += 60) { g.fillRect(i, 0, 30, S); g.fillRect(0, i, S, 30); } g.globalAlpha = 1; }
    if (c.kind === "slub" || c.kind === "tweed") { for (i = 0; i < (c.kind === "tweed" ? 2400 : 900); i++) { g.globalAlpha = R() * .5; g.fillRect(R() * S, R() * S, c.kind === "tweed" ? 4 : 18 * R() + 4, 2); } g.globalAlpha = 1; }
    if (c.kind === "knit") { g.lineWidth = 4; for (var y = 0; y < S; y += 26) for (var x = 0; x < S; x += 26) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 13, y + 20); g.lineTo(x + 26, y); g.stroke(); } }
  }
  function swatch(c, mended, seed) {
    var S = 600, cv = canvas(S, S), g = cv.getContext("2d"), R = rng(seed);
    weave(g, c, S, R);
    var hx = 180 + R() * 240, hy = 180 + R() * 240;
    if (!mended) {
      g.fillStyle = "rgba(244,241,234,.42)"; g.fillRect(0, 0, S, S);                     // sun-faded
      g.fillStyle = "rgba(120,90,40,.18)"; g.beginPath(); g.ellipse(S - hx, S - hy * .8, 90, 60, .4, 0, 7); g.fill();   // stain
      g.fillStyle = "#1f1d1b"; g.beginPath();                                           // the hole
      for (var a = 0; a < Math.PI * 2; a += .35) { var r = 54 + R() * 26; g.lineTo(hx + Math.cos(a) * r, hy + Math.sin(a) * r * .8); }
      g.closePath(); g.fill();
      g.strokeStyle = "#f4f1ea"; g.lineWidth = 2;                                       // frayed threads
      for (var f = 0; f < 18; f++) { var b = R() * Math.PI * 2; g.beginPath(); g.moveTo(hx + Math.cos(b) * 60, hy + Math.sin(b) * 48); g.lineTo(hx + Math.cos(b) * (82 + R() * 30), hy + Math.sin(b) * (64 + R() * 24)); g.stroke(); }
    } else {
      g.save(); g.translate(hx, hy); g.rotate((R() - .5) * .3);                         // a contrasting patch over the hole
      g.fillStyle = "#1f2f57"; g.fillRect(-110, -96, 220, 192);
      g.strokeStyle = "#f4f1ea"; g.lineWidth = 5; g.lineCap = "round"; g.setLineDash([16, 12]);
      g.strokeRect(-96, -82, 192, 164);
      for (var k = -60; k <= 60; k += 30) { g.beginPath(); g.moveTo(-80, k); g.lineTo(80, k); g.stroke(); g.beginPath(); g.moveTo(k, -66); g.lineTo(k, 66); g.stroke(); }  // sashiko grid
      g.restore();
    }
    return cv.toDataURL("image/jpeg", .85);
  }
  var fashion = [
    '<section class="bc bcx" data-bc>',
    '  <div class="bcx-side"><p class="bcx-k">Second Seam · patchwork desk</p><h2>Nine offcuts,<br><em>one coat.</em></h2>',
    '    <p>Pass over a worn square to dye and mend it. A mend stays mended.</p><p class="bcx-count" aria-live="polite"><b>0</b> / 9 mended</p></div>',
    '  <div class="bcx-stage"><div class="bc-grid bcx-quilt">',
    CLOTH.map(function (c, i) {
      return '<div class="bc-card bcx-sq" tabindex="0" style="--bc-ink:' + (i % 2 ? "#b5532f" : "#1f2f57") + '"><div class="bc-media"><img class="bc-base" alt="Worn ' + c.name.toLowerCase() + ' offcut with a hole"><img class="bc-hover" alt=""></div><span class="bcx-tag">' + c.name + '</span></div>';
    }).join("\n"),
    '  </div><p class="bcx-done">Patchwork chore coat · 9 offcuts · ready to wear</p></div>',
    '</section>'
  ].join("\n");

  function startFashion(host) {
    var root = host.querySelector("[data-bc]"), sq = root.querySelectorAll(".bcx-sq"), count = root.querySelector(".bcx-count b"), n = 0, coatT = 0;
    CLOTH.forEach(function (c, i) {
      sq[i].querySelector(".bc-base").src = swatch(c, false, 31 + i);
      sq[i].querySelector(".bc-hover").src = swatch(c, true, 31 + i);
    });
    var bc = BrushCards.mount(root, {
      latch: true, strokeWidth: 1000,
      onComplete: function (i, el) {
        el.classList.add("is-mended"); n++; count.textContent = n;
        if (n === CLOTH.length) coatT = setTimeout(function () { root.classList.add("is-coat"); }, 350);
      }
    });
    global.bc = bc;
    return function () { clearTimeout(coatT); bc.destroy(); };
  }

  global.BrushCardsVariants = [
    { id: "original", label: "Original", concept: "Work grid: hover paints the second photo in, leave wipes it away", business: "Agency — selected work",
      html: original, start: function (host) { var b = BrushCards.mount(host.querySelector("[data-bc]")); global.bc = b; return function () { b.destroy(); }; } },
    { id: "food", label: "Food", concept: "Sauce the menu: a sauce zig-zag turns each sketched row into the cooked item; click fills a tray that ends in an order", business: "Patty Club — smash-burger delivery",
      html: food, start: startFood },
    { id: "fashion", label: "Fashion", concept: "Mend the quilt: each dye stroke mends a worn swatch for good; nine mends cut the quilt into a coat", business: "Second Seam — circular resale & repair",
      html: fashion, start: startFashion }
  ];
})(window);
