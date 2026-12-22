/*
 * Product Swap — concept variants. Same engine (cards flow right→left at 1/2.9 card widths per second along
 * y = top + depth·(½ − ½·cos(2πx/λ)), z-index from x so they pass behind the centre figure; the card nearest the
 * focus point swaps the figure with a crossfade; click / chip locks, Esc or the auto chip releases), new forms:
 *   original  "Pick a piece. See it worn.": one wave of accessories behind a model, the model wears what passes
 *   food      combo belt: three stacked belts (mains, sides, sips) running in alternating directions through
 *             one tall tray. Each belt fills its own slot on the tray; locking a belt = keeping that part. Lock
 *             all three and the combo is priced and can be ordered (Patty Club)
 *   fashion   dye line: the wave is a clothesline sagging across the stage, the cards are pegged dye swatches,
 *             and the figure is your own sun-faded shirt on a hanger. Every swatch that passes soaks the shirt
 *             in that colour (a slow 700 ms crossfade); peg one down to book the over-dye (Second Seam)
 *
 * window.ProductSwapVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 * Every picture of the two concepts is drawn on canvas here (toDataURL): no new assets.
 */
(function (global) {
  "use strict";

  function paper(w, h, draw) { var c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return c.toDataURL("image/png"); }
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  /* ---------------- ORIGINAL ---------------- */
  var original = [
    '<section class="ps" data-product-swap aria-label="Product swap">',
    '  <h2 class="ps__title">Pick a piece.<br>See it worn.</h2>',
    '  <div class="ps__stage" data-ps-stage>',
    '    <div class="ps__track" data-ps-track></div>',
    '    <div class="ps__model" data-ps-model></div>',
    '  </div>',
    '  <div class="ps__controls" data-ps-controls role="group" aria-label="Choose a product"></div>',
    '</section>'
  ].join("\n");
  function startOriginal(host) {
    var swap = global.swap = ProductSwap.mount(host.querySelector("[data-product-swap]"), {
      base: "assets/model/base.webp",
      products: [
        { key: "cap", label: "Cap", image: "assets/products/cap.webp", worn: "assets/model/cap.webp" },
        { key: "headphones", label: "Audio", image: "assets/products/headphones.webp", worn: "assets/model/headphones.webp" },
        { key: "sunglasses", label: "Eyewear", image: "assets/products/sunglasses.webp", worn: "assets/model/sunglasses.webp" },
        { key: "watch", label: "Watch", image: "assets/products/watch.webp", worn: "assets/model/watch.webp" },
        { key: "bag", label: "Bag", image: "assets/products/bag.webp", worn: "assets/model/bag.webp" },
        { key: "scarf", label: "Scarf", image: "assets/products/scarf.webp", worn: "assets/model/scarf.webp" }
      ]
    });
    return function () { swap.destroy(); };
  }

  /* ---------------- FOOD — combo belt ---------------- */
  var INK = "#1d1410";
  function line(c, lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = "round"; c.lineCap = "round"; }
  function slab(c, x, y, w, h, r, fill) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); c.stroke(); }
  function drawItem(c, w, h, k) {                      // one menu item, centred, about 70 % of the box
    var s = Math.min(w, h) / 100, cx = w / 2, by = h / 2 + 30 * s; line(c, 3.2 * s);
    if (k.type === "main") {
      var W = 74 * s, x = cx - W / 2, y = by;
      slab(c, x + 2 * s, y - 12 * s, W - 4 * s, 12 * s, 6 * s, k.bun || "#e9a54b");                     // heel
      if (k.melt) { slab(c, x, y - 12 * s, W, 12 * s, 2 * s, "#8a5a3a"); }
      var pats = k.patties || 1, py = y - 12 * s;
      for (var i = 0; i < pats; i++) {
        slab(c, x - 2 * s, py - 13 * s, W + 4 * s, 13 * s, 6 * s, k.patty || "#5b3220");
        if (k.cheese) { c.beginPath(); c.moveTo(x, py - 13 * s); c.lineTo(x + W, py - 13 * s); c.lineTo(x + W * 0.7, py - 4 * s); c.lineTo(x + W * 0.55, py - 13 * s); c.lineTo(x + W * 0.3, py - 3 * s); c.closePath(); c.fillStyle = "#f2b705"; c.fill(); c.stroke(); }
        py -= 13 * s;
      }
      if (k.green) { c.beginPath(); c.moveTo(x - 4 * s, py); for (var j = 0; j <= 8; j++) c.lineTo(x - 4 * s + j * (W + 8 * s) / 8, py - (j % 2 ? 7 : 2) * s); c.lineTo(x + W + 4 * s, py); c.closePath(); c.fillStyle = k.green; c.fill(); c.stroke(); py -= 5 * s; }
      if (k.tomato) { slab(c, x + 4 * s, py - 6 * s, W - 8 * s, 6 * s, 3 * s, "#d7261e"); py -= 6 * s; }
      if (k.melt) { slab(c, x, py - 12 * s, W, 12 * s, 2 * s, "#8a5a3a"); }
      else {
        c.beginPath(); c.moveTo(x, py); c.bezierCurveTo(x, py - 34 * s, x + W, py - 34 * s, x + W, py); c.closePath(); c.fillStyle = k.bun || "#e9a54b"; c.fill(); c.stroke();
        c.fillStyle = "#fff3df"; [[0.3, 14], [0.5, 19], [0.7, 13], [0.42, 9], [0.6, 9]].forEach(function (d) { c.beginPath(); c.ellipse(x + W * d[0], py - d[1] * s, 2.6 * s, 1.4 * s, 0.4, 0, 7); c.fill(); });
      }
    } else if (k.type === "side") {
      if (k.shape === "fries") {
        c.fillStyle = "#f2b705";
        for (var f = 0; f < 7; f++) { c.save(); c.translate(cx - 18 * s + f * 6 * s, by - 34 * s); c.rotate((f - 3) * 0.07); c.beginPath(); c.rect(-2.6 * s, -26 * s, 5.2 * s, 30 * s); c.fill(); c.stroke(); c.restore(); }
        c.beginPath(); c.moveTo(cx - 26 * s, by - 40 * s); c.lineTo(cx + 26 * s, by - 40 * s); c.lineTo(cx + 20 * s, by); c.lineTo(cx - 20 * s, by); c.closePath(); c.fillStyle = "#d7261e"; c.fill(); c.stroke();
        c.fillStyle = "#fff3df"; c.font = "400 " + 10 * s + "px 'Archivo Black', sans-serif"; c.textAlign = "center"; c.fillText("PC", cx, by - 15 * s);
      } else if (k.shape === "rings") {
        for (var r = 0; r < 4; r++) { c.beginPath(); c.ellipse(cx + (r % 2 ? 6 : -6) * s, by - 8 * s - r * 11 * s, 26 * s, 9 * s, 0, 0, 7); c.fillStyle = "#d99a3f"; c.fill(); c.stroke(); c.beginPath(); c.ellipse(cx + (r % 2 ? 6 : -6) * s, by - 9 * s - r * 11 * s, 12 * s, 3.5 * s, 0, 0, 7); c.fillStyle = "#fff3df"; c.fill(); c.stroke(); }
      } else if (k.shape === "tots") {
        slab(c, cx - 34 * s, by - 12 * s, 68 * s, 12 * s, 3 * s, "#f2b705");
        for (var t = 0; t < 9; t++) slab(c, cx - 30 * s + (t % 5) * 13 * s + (t > 4 ? 6 * s : 0), by - (t > 4 ? 32 : 22) * s, 10 * s, 12 * s, 3 * s, "#c98a3b");
      } else {
        c.beginPath(); c.moveTo(cx - 22 * s, by - 38 * s); c.lineTo(cx + 22 * s, by - 38 * s); c.lineTo(cx + 17 * s, by); c.lineTo(cx - 17 * s, by); c.closePath(); c.fillStyle = "#fff3df"; c.fill(); c.stroke();
        c.beginPath(); c.ellipse(cx, by - 40 * s, 24 * s, 9 * s, 0, 0, 7); c.fillStyle = "#b9d36a"; c.fill(); c.stroke();
        c.fillStyle = "#d7261e"; [-10, 2, 12].forEach(function (d) { c.fillRect(cx + d * s, by - 44 * s, 5 * s, 2 * s); });
      }
    } else {
      var cw = 22 * s;
      c.beginPath(); c.moveTo(cx + 4 * s, by - 52 * s); c.lineTo(cx + 14 * s, by - 80 * s); c.lineWidth = 4 * s; c.stroke(); line(c, 3.2 * s);   // straw
      if (k.whip) { c.beginPath(); c.arc(cx - 8 * s, by - 52 * s, 10 * s, Math.PI, 0); c.arc(cx + 8 * s, by - 52 * s, 10 * s, Math.PI, 0); c.closePath(); c.fillStyle = "#fff3df"; c.fill(); c.stroke(); }
      else { slab(c, cx - cw - 3 * s, by - 56 * s, 2 * cw + 6 * s, 7 * s, 3 * s, "#fff3df"); }
      c.beginPath(); c.moveTo(cx - cw, by - 50 * s); c.lineTo(cx + cw, by - 50 * s); c.lineTo(cx + cw * 0.78, by); c.lineTo(cx - cw * 0.78, by); c.closePath(); c.fillStyle = k.cup; c.fill(); c.stroke();
      if (k.lemon) { c.beginPath(); c.arc(cx + cw * 0.9, by - 48 * s, 10 * s, 0, 7); c.fillStyle = "#f2b705"; c.fill(); c.stroke(); }
      c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(cx - cw * 0.55, by - 42 * s, 4 * s, 30 * s);
    }
  }
  var BELTS = [
    { id: "main", title: "Main", speed: 1 / 2.9, focus: 0.9, items: [
      { key: "single", label: "Single", price: 7.5, type: "main", cheese: 1 },
      { key: "double", label: "Double", price: 10.5, type: "main", patties: 2, cheese: 1 },
      { key: "chick", label: "Chick'n", price: 9, type: "main", patty: "#d99a3f", green: "#b9d36a" },
      { key: "veg", label: "Garden", price: 9, type: "main", patty: "#6f7f3a", tomato: 1, green: "#4f8a3a" },
      { key: "melt", label: "Melt", price: 10, type: "main", melt: 1, cheese: 1 }
    ] },
    { id: "side", title: "Side", speed: -1 / 2.4, focus: -0.9, items: [
      { key: "fries", label: "Fries", price: 3.5, type: "side", shape: "fries" },
      { key: "rings", label: "Rings", price: 4, type: "side", shape: "rings" },
      { key: "tots", label: "Tots", price: 4, type: "side", shape: "tots" },
      { key: "slaw", label: "Slaw", price: 3, type: "side", shape: "slaw" }
    ] },
    { id: "sip", title: "Sip", speed: 1 / 3.4, focus: 0.9, items: [
      { key: "vanilla", label: "Vanilla", price: 5, type: "sip", cup: "#fff3df", whip: 1 },
      { key: "berry", label: "Berry", price: 5, type: "sip", cup: "#f3a0a6", whip: 1 },
      { key: "cola", label: "Cola", price: 3, type: "sip", cup: "#d7261e" },
      { key: "lemon", label: "Lemonade", price: 3.5, type: "sip", cup: "#f6e27a", lemon: 1 }
    ] }
  ];
  var food = [
    '<header class="psf-head"><b>PATTY CLUB</b><span>Combo belt · pick three</span></header>',
    '<main class="psf-page">',
    '  <div class="psf-intro"><p class="psf-k">Build a combo</p><h1>Stop the belt<br>on what you want.</h1><p>Three belts, one tray. Whatever passes the tray lands on it; tap a card (or a chip) to keep it.</p></div>',
    '  <div class="psf-belts">',
    BELTS.map(function (b, i) {
      return [
        '  <section class="ps psf-belt psf-belt--' + b.id + '" data-belt="' + i + '" aria-label="' + b.title + ' belt">',
        '    <div class="ps__stage" data-ps-stage><p class="psf-tag">' + b.title + '</p><div class="ps__track" data-ps-track></div><div class="ps__model" data-ps-model></div></div>',
        '    <div class="ps__controls" data-ps-controls role="group" aria-label="Choose a ' + b.title.toLowerCase() + '"></div>',
        '  </section>'
      ].join("\n");
    }).join("\n"),
    '  </div>',
    '  <div class="psf-bar" aria-live="polite"><span data-psf-sum>Keep one from each belt · 0 / 3</span><button type="button" class="psf-btn" data-psf-order disabled>Order combo</button></div>',
    '  <div class="psf-ticket" data-psf-ticket><p class="psf-k">Order #57</p><b>On the grill.</b><span data-psf-list></span></div>',
    '</main>'
  ].join("\n");
  function startFood(host) {
    var dead = false, stop = null, fs = document.fonts;
    var ready = fs && fs.load ? Promise.race([fs.load("400 20px 'Archivo Black'"), new Promise(function (r) { setTimeout(r, 1500); })]) : Promise.resolve();
    ready.catch(function () {}).then(function () { if (!dead) stop = mountFood(host); });
    return function () { dead = true; if (stop) stop(); };
  }
  function mountFood(host) {
    var page = host.querySelector(".psf-page"), sum = host.querySelector("[data-psf-sum]"), btn = host.querySelector("[data-psf-order]");
    var kept = BELTS.map(function () { return null; }), swaps = [];
    function price() { return kept.reduce(function (t, k, i) { return t + (k ? BELTS[i].items.filter(function (x) { return x.key === k; })[0].price : 0); }, 0); }
    function names() { return kept.map(function (k, i) { return k && BELTS[i].items.filter(function (x) { return x.key === k; })[0].label; }).filter(Boolean); }
    function update() {
      var n = kept.filter(Boolean).length, all = n === BELTS.length;
      page.classList.toggle("is-combo", all); btn.disabled = !all;
      if (!all) page.classList.remove("is-ordered");
      // combo price: 10 % off the three together
      sum.textContent = all ? names().join(" + ") + " · $" + (price() * 0.9).toFixed(2) + " (combo −10 %)" : "Keep one from each belt · " + n + " / 3";
    }
    BELTS.forEach(function (b, i) {
      var empty = paper(520, 400, function (c, w, h) {
        c.setLineDash([10, 8]); c.lineWidth = 4; c.strokeStyle = "rgba(255,243,223,.75)"; c.beginPath(); c.ellipse(w / 2, h * 0.6, w * 0.26, h * 0.2, 0, 0, 7); c.stroke();
        c.setLineDash([]); c.fillStyle = "rgba(255,243,223,.85)"; c.font = "400 34px 'Archivo Black', sans-serif"; c.textAlign = "center"; c.fillText(b.title.toUpperCase() + "?", w / 2, h * 0.64);
      });
      var root = host.querySelector('[data-belt="' + i + '"]');
      swaps.push(ProductSwap.mount(root, {
        base: empty, speed: b.speed, focusOffset: b.focus, waveTop: 0.1, waveDepth: 0.32, waveLength: 0.62, autoLabel: "Let it run", modelLabel: "On the tray: ",
        products: b.items.map(function (it) {
          return { key: it.key, label: it.label + " $" + it.price.toFixed(2).replace(".00", ""), image: paper(300, 300, function (c, w, h) { drawItem(c, w, h, it); }), worn: paper(520, 400, function (c, w, h) { drawItem(c, w, h, it); }) };
        }),
        onLock: function (k) { kept[i] = k; root.classList.toggle("is-kept", !!k); update(); }
      }));
    });
    global.swaps = swaps;
    btn.addEventListener("click", function () {
      page.classList.add("is-ordered");
      host.querySelector("[data-psf-list]").textContent = names().join(" · ") + " — ready in 12 min.";
    });
    update();
    return function () { swaps.forEach(function (s) { s.destroy(); }); };
  }

  /* ---------------- FASHION — dye line ---------------- */
  var DYES = [
    { key: "indigo", label: "Indigo", hex: "#2f3e63", recipe: "Plant indigo · four dips · deepens with wear", price: 24 },
    { key: "rust", label: "Rust", hex: "#9a4a24", recipe: "Iron and madder · one long bath", price: 18 },
    { key: "moss", label: "Moss", hex: "#5b6a3a", recipe: "Weld over indigo · two baths", price: 22 },
    { key: "charcoal", label: "Charcoal", hex: "#3a3735", recipe: "Logwood and iron · the safe choice", price: 18 },
    { key: "terracotta", label: "Terracotta", hex: "#b5532f", recipe: "Madder root · our house colour", price: 20 },
    { key: "ochre", label: "Ochre", hex: "#c08a2b", recipe: "Pomegranate rind · ages to honey", price: 20 }
  ];
  function shade(hex, f) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; function m(v) { return Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f); } return "rgb(" + m(r) + "," + m(g) + "," + m(b) + ")"; }
  function drawSwatch(c, w, h, d) {                    // a pinked fabric square, pegged at the top
    var x = w * 0.12, y = h * 0.16, s = w * 0.76, R = rng(d.key.length * 31), i;
    c.save(); c.translate(w / 2, h / 2); c.rotate((R() - 0.5) * 0.12); c.translate(-w / 2, -h / 2);
    c.beginPath(); var n = 12, t = s / n;
    for (i = 0; i <= n; i++) c.lineTo(x + i * t, y + (i % 2 ? 4 : 0));
    for (i = 0; i <= n; i++) c.lineTo(x + s - (i % 2 ? 4 : 0), y + i * t);
    for (i = 0; i <= n; i++) c.lineTo(x + s - i * t, y + s - (i % 2 ? 4 : 0));
    for (i = 0; i <= n; i++) c.lineTo(x + (i % 2 ? 4 : 0), y + s - i * t);
    c.closePath(); c.fillStyle = d.hex; c.fill(); c.save(); c.clip();
    c.strokeStyle = "rgba(255,255,255,.08)"; c.lineWidth = 1; for (i = 0; i < s; i += 3) { c.beginPath(); c.moveTo(x, y + i); c.lineTo(x + s, y + i); c.stroke(); }
    c.strokeStyle = "rgba(0,0,0,.08)"; for (i = 0; i < s; i += 3) { c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i, y + s); c.stroke(); }
    var g = c.createLinearGradient(x, y, x, y + s); g.addColorStop(0, "rgba(255,255,255,.12)"); g.addColorStop(1, "rgba(0,0,0,.18)"); c.fillStyle = g; c.fillRect(x, y, s, s);
    c.restore(); c.restore();
    c.fillStyle = "#c9a878"; c.strokeStyle = "#1f1d1b"; c.lineWidth = 2;          // the wooden peg
    c.beginPath(); c.roundRect(w / 2 - 7, 2, 14, h * 0.26, 4); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(w / 2, 6); c.lineTo(w / 2, h * 0.26); c.stroke();
    c.fillStyle = "#8f8a86"; c.fillRect(w / 2 - 9, h * 0.1, 18, 5);
  }
  function drawShirt(c, w, h, col, faded) {            // the customer's shirt on a hanger, same framing for every dye
    var sw = w * 0.86, cx = w / 2, y0 = h * 0.17, R = rng(9);
    function P(x, y) { return [cx + x * sw, y0 + y * sw]; }
    c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = "#1f1d1b"; c.lineWidth = 4;
    c.beginPath(); c.arc(cx, y0 - sw * 0.14, sw * 0.04, Math.PI, Math.PI * 2.3); c.stroke();
    c.beginPath(); c.moveTo(cx, y0 - sw * 0.1); c.lineTo(cx - sw * 0.33, y0 + sw * 0.03); c.lineTo(cx + sw * 0.33, y0 + sw * 0.03); c.closePath(); c.stroke();
    var half = [[-0.1, -0.04], [-0.34, 0.02], [-0.5, 0.58], [-0.38, 0.62], [-0.29, 0.3], [-0.3, 1.0]];
    var out = half.map(function (p) { return P(p[0], p[1]); }).concat(half.slice().reverse().map(function (p) { return P(-p[0], p[1]); })).concat([P(0, 0.06)]);
    var body = new Path2D(); out.forEach(function (p, k) { if (k) body.lineTo(p[0], p[1]); else body.moveTo(p[0], p[1]); }); body.closePath();
    c.fillStyle = col; c.fill(body); c.save(); c.clip(body);
    if (faded) {                                       // sun-faded: lighter shoulders, blotches, worn seams
      var g = c.createLinearGradient(0, y0, 0, y0 + sw); g.addColorStop(0, "rgba(255,250,240,.45)"); g.addColorStop(0.5, "rgba(255,250,240,.12)"); g.addColorStop(1, "rgba(255,250,240,.25)");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (var i = 0; i < 9; i++) { c.fillStyle = "rgba(255,250,240," + (0.08 + R() * 0.12) + ")"; c.beginPath(); c.ellipse(cx + (R() - 0.5) * sw, y0 + R() * sw, sw * (0.06 + R() * 0.1), sw * (0.04 + R() * 0.08), R() * 3, 0, 7); c.fill(); }
    } else {
      var sh = c.createLinearGradient(cx - sw / 2, 0, cx + sw / 2, 0); sh.addColorStop(0, "rgba(0,0,0,.16)"); sh.addColorStop(0.5, "rgba(255,255,255,.06)"); sh.addColorStop(1, "rgba(0,0,0,.2)");
      c.fillStyle = sh; c.fillRect(0, 0, w, h);
    }
    c.restore();
    c.lineWidth = 2.5; c.stroke(body);
    c.lineWidth = 2; c.fillStyle = faded ? "#c9c2b6" : shade(col.indexOf("#") === 0 ? col : "#888888", -0.2);
    [[[-0.1, -0.04], [-0.02, 0.14], [0, 0.06]], [[0.1, -0.04], [0.02, 0.14], [0, 0.06]]].forEach(function (t) { c.beginPath(); t.forEach(function (p, k) { var q = P(p[0], p[1]); if (k) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath(); c.fill(); c.stroke(); });
    var a = P(0, 0.1), b = P(0, 1.0); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
    var pk = P(-0.24, 0.24); c.strokeRect(pk[0], pk[1], sw * 0.15, sw * 0.16);
    for (i = 0; i < 6; i++) { var q = P(0.03, 0.2 + i * 0.14); c.fillStyle = "#e4dccd"; c.beginPath(); c.arc(q[0], q[1], sw * 0.016, 0, 7); c.fill(); c.stroke(); }
  }
  var fashion = [
    '<header class="pss-head"><b>Second Seam</b><nav><span>Shop</span><span>Mend</span><span>Dye</span></nav></header>',
    '<main class="pss-page">',
    '  <section class="ps pss-line" data-product-swap aria-label="Dye swatches on a clothesline">',
    '    <div class="ps__stage" data-ps-stage><svg class="pss-rope" aria-hidden="true"><path data-pss-rope /></svg><div class="ps__track" data-ps-track></div><div class="ps__model" data-ps-model></div></div>',
    '    <div class="ps__controls" data-ps-controls role="group" aria-label="Choose a dye"></div>',
    '  </section>',
    '  <aside class="pss-info" aria-live="polite">',
    '    <p class="pss-k">Over-dye service</p>',
    '    <h1>Same shirt.<br><em>New colour.</em></h1>',
    '    <p>Faded is not finished. Watch your shirt take each dye as it passes; peg one down to keep it.</p>',
    '    <div class="pss-dye"><i data-pss-chip></i><div><b data-pss-name>Sun-faded, as it is</b><span data-pss-recipe>Waiting for a colour</span></div></div>',
    '    <div class="pss-buy"><span data-pss-price>—</span><button type="button" class="pss-btn" data-pss-book disabled>Peg a dye first</button></div>',
    '    <p class="pss-note" data-pss-note></p>',
    '  </aside>',
    '</main>'
  ].join("\n");
  function startFashion(host) {
    var root = host.querySelector("[data-product-swap]"), stage = root.querySelector("[data-ps-stage]"), rope = root.querySelector("[data-pss-rope]"), svg = root.querySelector(".pss-rope");
    var name = host.querySelector("[data-pss-name]"), recipe = host.querySelector("[data-pss-recipe]"), chip = host.querySelector("[data-pss-chip]"), price = host.querySelector("[data-pss-price]"), book = host.querySelector("[data-pss-book]"), note = host.querySelector("[data-pss-note]");
    var O = { waveTop: 0.05, waveDepth: 0.26, waveLength: 1, speed: 1 / 4.2, focusOffset: 0.9, fade: 700 };
    var current = null, pegged = null;
    function show() {
      var d = DYES.filter(function (x) { return x.key === (pegged || current); })[0];
      if (!d) return;
      name.textContent = d.label + (pegged ? " · pegged" : ""); recipe.textContent = d.recipe; chip.style.background = d.hex;
      price.textContent = "£" + d.price; book.disabled = !pegged; book.textContent = pegged ? "Book the " + d.label.toLowerCase() + " dye" : "Peg a dye first";
    }
    var swap = global.swap = ProductSwap.mount(root, Object.assign({
      base: paper(600, 800, function (c, w, h) { drawShirt(c, w, h, "#7f8fa3", true); }),
      autoLabel: "Keep looking", modelLabel: "Shirt dyed in: ",
      products: DYES.map(function (d) {
        return { key: d.key, label: d.label, image: paper(240, 260, function (c, w, h) { drawSwatch(c, w, h, d); }), worn: paper(600, 800, function (c, w, h) { drawShirt(c, w, h, d.hex, false); }) };
      }),
      onChange: function (k) { current = k; show(); },
      onLock: function (k) { pegged = k; root.classList.toggle("is-pegged", !!k); note.textContent = ""; show(); }
    }, O));
    function drawRope() {                              // the clothesline = the same cosine the cards ride, through their pegs
      var W = stage.clientWidth, H = stage.clientHeight, card = root.querySelector(".ps__card"), cw = card ? card.offsetWidth : 0, d = "";
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      for (var X = -10; X <= W + 10; X += 8) {
        var x = X - cw / 2, y = O.waveTop * H + O.waveDepth * H * (0.5 - 0.5 * Math.cos((x / (O.waveLength * W)) * Math.PI * 2)) + 4;
        d += (d ? "L" : "M") + X.toFixed(1) + " " + y.toFixed(1);
      }
      rope.setAttribute("d", d);
    }
    var ro = new ResizeObserver(drawRope); ro.observe(stage); drawRope();
    book.addEventListener("click", function () {
      var d = DYES.filter(function (x) { return x.key === pegged; })[0]; if (!d) return;
      note.textContent = "Booked: dye lot " + (400 + d.price * 7) + ". Post the shirt to us; it comes back " + d.label.toLowerCase() + " in 9 days.";
      book.disabled = true; book.textContent = "Booked";
    });
    return function () { ro.disconnect(); swap.destroy(); };
  }

  global.ProductSwapVariants = [
    { id: "original", label: "Original", concept: "Pick a piece, see it worn: accessories ride a wave behind the model, the one at the focus point is what she wears", business: "Accessories shop",
      html: original, start: startOriginal },
    { id: "food", label: "Food", concept: "Combo belt: three belts (main, side, sip) run through one tray in alternating directions; keep one from each and the combo is priced and ordered", business: "Patty Club — smash-burger delivery",
      html: food, start: startFood },
    { id: "fashion", label: "Fashion", concept: "Dye line: swatches pegged on a sagging clothesline soak your faded shirt in each colour as they pass; peg one to book the over-dye", business: "Second Seam — circular resale & repair",
      html: fashion, start: startFashion }
  ];
})(window);
