/*
 * Product Swap — concept variants. Same engine (cards flow right→left at 1/2.9 card widths per second along
 * y = top + depth·(½ − ½·cos(2πx/λ)), z-index from x so they pass behind the centre figure; the card nearest the
 * focus point swaps the figure with a crossfade; click / chip locks, Esc or the auto chip releases), new forms:
 *   original  "Pick a piece. See it worn.": one wave of accessories behind a model, the model wears what passes
 *   food      combo belt: three stacked belts (mains, sides, sips) running in alternating directions behind
 *             one tall lamp-lit rack, the pass. Each belt fills its own shelf; locking a belt = keeping that
 *             part. Lock all three and the combo is priced and can be ordered (Patty Club)
 *   fashion   dye line: the wave is a clothesline across the whole page, sagging under your own sun-faded
 *             shirt; the cards are linen swatches pegged to it. Every swatch that passes soaks the shirt
 *             in that colour (a slow 700 ms crossfade); peg one down to book the over-dye (Second Seam)
 *
 * window.ProductSwapVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 * The pictures are photos in assets/food and assets/dye. The dye is laid over the shirt photo on canvas.
 */
(function (global) {
  "use strict";

  // Loads and decodes pictures before a belt starts, but never holds it up for more than 2.5 s. Resolves to the images.
  function preload(urls) {
    var list = urls.map(function (u) { var i = new Image(); i.src = u; return i; });
    return Promise.race([
      Promise.all(list.map(function (i) { return i.decode().catch(function () {}); })),
      new Promise(function (r) { setTimeout(r, 2500); })
    ]).then(function () { return list; });
  }
  // The curve the cards ride (see render() in motion.js): its height at X, for a card whose middle is at X.
  function waveAt(o, W, H, cardW, X) { return o.waveTop * H + o.waveDepth * H * (0.5 - 0.5 * Math.cos(((X - cardW / 2) / (o.waveLength * W)) * Math.PI * 2)); }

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
  var BELTS = [
    { id: "main", title: "Main", speed: 1 / 2.9, focus: 0.9, items: [
      { key: "single", label: "Single", price: 7.5 },
      { key: "double", label: "Double", price: 10.5 },
      { key: "chicken", label: "Chick'n", price: 9 },
      { key: "garden", label: "Garden", price: 9 },
      { key: "melt", label: "Melt", price: 10 }
    ] },
    { id: "side", title: "Side", speed: -1 / 2.4, focus: -0.9, items: [
      { key: "fries", label: "Fries", price: 3.5 },
      { key: "rings", label: "Rings", price: 4 },
      { key: "tots", label: "Tots", price: 4 },
      { key: "slaw", label: "Slaw", price: 3 }
    ] },
    { id: "sip", title: "Sip", speed: 1 / 3.4, focus: 0.9, items: [
      { key: "vanilla", label: "Vanilla", price: 5 },
      { key: "berry", label: "Berry", price: 5 },
      { key: "cola", label: "Cola", price: 3 },
      { key: "lemonade", label: "Lemonade", price: 3.5 }
    ] }
  ];
  var RIDE = { waveTop: 0.02, waveDepth: 0.1, waveLength: 0.62 };
  function photo(key) { return "assets/food/" + key + ".webp"; }
  var food = [
    '<div class="psf" data-psf>',
    '<header class="psf-head"><b>PATTY CLUB</b><p aria-live="polite" data-psf-sum></p><button type="button" class="psf-btn" data-psf-order disabled>Order combo</button></header>',
    '<main class="psf-page">',
    '  <div class="psf-intro"><div><p class="psf-k">Build a combo</p><h1>Stop the belt<br>on what you want.</h1></div><img class="psf-lamp" src="assets/food/lamp.webp" alt=""><p>Three belts, one pass. Whatever goes by lands on it; tap a dish (or a chip) to keep it.</p></div>',
    '  <div class="psf-belts" data-psf-belts>',
    BELTS.map(function (b, i) {
      return [
        '  <section class="ps psf-belt psf-belt--' + b.id + '" data-belt="' + i + '" aria-label="' + b.title + ' belt">',
        '    <div class="ps__stage" data-ps-stage><canvas class="psf-ribbon" aria-hidden="true"></canvas><div class="ps__track" data-ps-track></div><div class="ps__model" data-ps-model><i class="psf-shelf"></i><p class="psf-tag">' + b.title + '</p></div></div>',
        '    <div class="ps__controls" data-ps-controls role="group" aria-label="Choose a ' + b.title.toLowerCase() + '"></div>',
        '  </section>'
      ].join("\n");
    }).join("\n"),
    '  </div>',
    '  <div class="psf-ticket" data-psf-ticket><p class="psf-k">Order #57</p><b>On the grill.</b><div data-psf-dishes></div><span data-psf-list></span></div>',
    '</main>',
    '</div>'
  ].join("\n");
  function startFood(host) {
    var dead = false, stop = null, urls = ["assets/food/belt.webp", "assets/food/lamp.webp", "assets/food/rack-main.webp", "assets/food/rack-side.webp", "assets/food/rack-sip.webp"];
    BELTS.forEach(function (b) { b.items.forEach(function (it) { urls.push(photo(it.key)); }); });
    preload(urls).then(function (pics) { if (!dead) stop = mountFood(host, pics[0]); });
    return function () { dead = true; if (stop) stop(); };
  }
  function mountFood(host, steel) {
    var page = host.querySelector("[data-psf]"), sum = host.querySelector("[data-psf-sum]"), btn = host.querySelector("[data-psf-order]"), belts = host.querySelector("[data-psf-belts]");
    var kept = BELTS.map(function () { return null; }), swaps = [];
    function chosen() { return kept.map(function (k, i) { return k && BELTS[i].items.filter(function (x) { return x.key === k; })[0]; }).filter(Boolean); }
    function names() { return chosen().map(function (x) { return x.label; }); }
    function update() {
      var list = chosen(), all = list.length === BELTS.length;
      page.classList.toggle("is-combo", all); btn.disabled = !all;
      if (!all) { page.classList.remove("is-ordered"); btn.textContent = "Order combo"; }
      // combo price: 10 % off the three together
      sum.textContent = all ? names().join(" + ") + " · $" + (list.reduce(function (t, x) { return t + x.price; }, 0) * 0.9).toFixed(2) + " (combo −10 %)" : "Keep one from each belt · " + list.length + " / 3";
    }
    BELTS.forEach(function (b, i) {
      var root = host.querySelector('[data-belt="' + i + '"]');
      swaps.push(ProductSwap.mount(root, Object.assign({
        speed: b.speed, focusOffset: b.focus, autoLabel: "Let it run", modelLabel: "On the pass: ",
        products: b.items.map(function (it) { return { key: it.key, chip: it.label, label: it.label + " $" + it.price.toFixed(2).replace(".00", ""), image: photo(it.key), worn: photo(it.key) }; }),
        onLock: function (k) { kept[i] = k; root.classList.toggle("is-kept", !!k); update(); }
      }, RIDE)));
    });
    // The conveyor under the dishes: a photo of a rubber belt in a riveted steel frame, laid along the same curve slice by
    // slice. The dishes stand on the rubber, their paper price tags ride in front of the steel.
    function drawBelts() {
      if (!steel.naturalWidth) return;
      belts.querySelectorAll(".psf-ribbon").forEach(function (cv, n) {
        var stage = cv.parentNode, W = stage.clientWidth, H = stage.clientHeight, card = stage.querySelector(".ps__card"), cw = card.offsetWidth, foot = card.firstChild.offsetHeight, k = 2;
        var tall = 38, tile = steel.naturalWidth * tall / steel.naturalHeight, step = steel.naturalWidth / tile / k, from = n * tile * 0.37, c = cv.getContext("2d");
        cv.width = W * k; cv.height = (H + 30) * k;
        var line = document.createElement("canvas"), l = line.getContext("2d");
        line.width = cv.width; line.height = cv.height;
        for (var x = 0; x < cv.width; x++) l.drawImage(steel, Math.min(steel.naturalWidth - 1, (x / k + from) % tile * step * k), 0, 1, steel.naturalHeight, x, (waveAt(RIDE, W, H, cw, x / k) + foot - 8) * k, 1, tall * k);
        c.shadowColor = "rgba(60,30,12,.34)"; c.shadowBlur = 11 * k; c.shadowOffsetX = 4 * k; c.shadowOffsetY = 8 * k;
        c.drawImage(line, 0, 0);
      });
    }
    var ro = new ResizeObserver(drawBelts); ro.observe(belts); drawBelts();
    belts.classList.add("is-ready");
    global.swaps = swaps;
    btn.addEventListener("click", function () {
      if (page.classList.contains("is-ordered")) { swaps.forEach(function (s) { s.auto(); }); return; }      // let all three run again
      page.classList.add("is-ordered"); btn.textContent = "Start over";
      host.querySelector("[data-psf-dishes]").innerHTML = chosen().map(function (x) { return '<img src="' + photo(x.key) + '" alt="">'; }).join("");
      host.querySelector("[data-psf-list]").textContent = names().join(" · ") + " — ready in 12 min.";
    });
    update();
    return function () { ro.disconnect(); swaps.forEach(function (s) { s.destroy(); }); };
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
  var FADED = "#93a0ae", SHIRT = [700, 944];
  function sheet(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  // One dye bath: the colour, the grey shirt photo multiplied into it, then its weave once more so dark dyes keep their threads.
  function soak(shirt, hex, faded) {
    var cv = sheet(shirt.naturalWidth, shirt.naturalHeight), c = cv.getContext("2d"), n = parseInt(hex.slice(1), 16);
    c.fillStyle = "rgb(" + [n >> 16, n >> 8 & 255, n & 255].map(function (v) { return Math.min(255, Math.round(v * 1.06)); }).join(",") + ")"; c.fillRect(0, 0, cv.width, cv.height);
    c.globalCompositeOperation = "multiply"; c.drawImage(shirt, 0, 0);
    c.globalCompositeOperation = "soft-light"; c.globalAlpha = 0.4; c.drawImage(shirt, 0, 0); c.globalAlpha = 1;
    if (faded) {                                       // years of sun on the shoulders and the front
      var g = c.createLinearGradient(0, 120, 0, 944); g.addColorStop(0, "rgba(255,246,228,.5)"); g.addColorStop(0.45, "rgba(255,246,228,.12)"); g.addColorStop(1, "rgba(255,246,228,.3)");
      c.globalCompositeOperation = "screen"; c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
    }
    c.globalCompositeOperation = "destination-in"; c.drawImage(shirt, 0, 0);
    return cv;
  }
  // Shirt, then what no dye takes (hanger, buttons), with one shadow on the wall. The hook touches the top edge.
  function hang(cloth, hanger) {
    var all = sheet(SHIRT[0], SHIRT[1]), a = all.getContext("2d"), cv = sheet(780, 1000), c = cv.getContext("2d");
    a.drawImage(cloth, 0, 0); a.drawImage(hanger, 0, 0);
    c.shadowColor = "rgba(50,34,16,.38)"; c.shadowBlur = 30; c.shadowOffsetX = 14; c.shadowOffsetY = 22; c.drawImage(all, 40, 0);
    return cv;
  }
  // A swatch: a length of dyed linen (its folds and frayed hem are in the photo), hung slice by slice from one peg, so
  // the corners drop away. The peg's jaws hold it at PEG[1], where the clothesline passes.
  var CARD = [240, 306], PEG = [120, 90];
  function swatch(cloth, peg, turn) {
    var hung = sheet(CARD[0], CARD[1]), h = hung.getContext("2d"), cv = sheet(CARD[0], CARD[1]), c = cv.getContext("2d"), W = 184, H = W * cloth.height / cloth.width, x;
    for (x = 0; x < W; x++) { var u = x / W * 2 - 1; h.drawImage(cloth, x / W * cloth.width, 0, cloth.width / W, cloth.height, 28 + x, PEG[1] - 3 + 17 * Math.pow(Math.abs(u), 1.6), 1.6, H * (1 - .05 * u * u)); }
    c.translate(PEG[0], PEG[1]); c.rotate(turn); c.translate(-PEG[0], -PEG[1]);
    c.shadowColor = "rgba(50,34,16,.36)"; c.shadowBlur = 10; c.shadowOffsetX = 6; c.shadowOffsetY = 8; c.drawImage(hung, 0, 0);
    c.shadowBlur = 5; c.shadowOffsetX = 3; c.shadowOffsetY = 4; c.drawImage(peg, PEG[0] - 12, PEG[1] - 81, 24, 108);
    return cv;
  }
  function toURL(cv) { return new Promise(function (r) { cv.toBlob(function (b) { r(URL.createObjectURL(b)); }, "image/webp", 0.9); }); }

  var fashion = [
    '<header class="pss-head"><b>Second Seam</b><nav><span>Shop</span><span>Mend</span><span>Dye</span></nav></header>',
    '<main class="pss-page">',
    '  <section class="ps pss-line" data-product-swap aria-label="Dye swatches on a clothesline">',
    '    <div class="ps__stage" data-ps-stage><canvas class="pss-rope" data-pss-rope aria-hidden="true"></canvas><div class="ps__track" data-ps-track></div><div class="ps__model" data-ps-model></div></div>',
    '    <div class="ps__controls" data-ps-controls role="group" aria-label="Choose a dye"></div>',
    '  </section>',
    '  <div class="pss-info">',
    '    <p class="pss-k">Over-dye service</p>',
    '    <h1>Same shirt.<br><em>New colour.</em></h1>',
    '    <p>Faded is not finished. Watch your shirt take each dye as it passes; peg one down to keep it.</p>',
    '  </div>',
    '  <div class="pss-dye" aria-live="polite"><i data-pss-chip></i><div><b data-pss-name>Sun-faded, as it is</b><span data-pss-recipe>Waiting for a colour</span></div></div>',
    '  <div class="pss-book">',
    '    <div class="pss-buy"><span data-pss-price>—</span><button type="button" class="pss-btn" data-pss-book disabled>Peg a dye first</button></div>',
    '    <p class="pss-note" role="status" data-pss-note></p>',
    '  </div>',
    '</main>'
  ].join("\n");
  function startFashion(host) {
    var dead = false, stop = null, urls = [];
    preload(["shirt", "hanger", "peg", "rope", "linen"].map(function (n) { return "assets/dye/" + n + ".webp"; })).then(function (pics) {
      if (dead || !pics[0].naturalWidth) return;
      var baths = DYES.map(function (d) { return soak(pics[0], d.hex); });
      return Promise.all([toURL(hang(soak(pics[0], FADED, true), pics[1]))].concat(
        baths.map(function (b) { return toURL(hang(b, pics[1])); }),
        DYES.map(function (d, i) { return toURL(swatch(soak(pics[4], d.hex), pics[2], [-.05, .035, -.02, .05, -.035, .02][i])); })
      )).then(function (all) {
        urls = all;
        return preload(all);                           // decoded, so the first shirt is there when the line starts
      }).then(function () { if (!dead) stop = mountFashion(host, urls, pics[3]); });
    });
    return function () { dead = true; if (stop) stop(); urls.forEach(function (u) { URL.revokeObjectURL(u); }); };
  }
  function mountFashion(host, urls, cord) {
    var root = host.querySelector("[data-product-swap]"), stage = root.querySelector("[data-ps-stage]"), rope = root.querySelector("[data-pss-rope]"), model = root.querySelector("[data-ps-model]");
    var name = host.querySelector("[data-pss-name]"), recipe = host.querySelector("[data-pss-recipe]"), chip = host.querySelector("[data-pss-chip]"), price = host.querySelector("[data-pss-price]"), book = host.querySelector("[data-pss-book]"), note = host.querySelector("[data-pss-note]");
    var O = { waveTop: 0.02, waveDepth: 0.13, waveLength: 1, speed: 1 / 4.2, focusOffset: 0.9, fade: 700 };
    var current = null, pegged = null;
    function show() {
      var d = DYES.filter(function (x) { return x.key === (pegged || current); })[0];
      if (!d) return;
      name.textContent = d.label + (pegged ? " · pegged" : ""); recipe.textContent = d.recipe; chip.style.backgroundColor = d.hex;
      price.textContent = "£" + d.price; book.disabled = !pegged; book.textContent = pegged ? "Book the " + d.label.toLowerCase() + " dye" : "Peg a dye first";
    }
    var swap = global.swap = ProductSwap.mount(root, Object.assign({
      base: urls[0], autoLabel: "Keep looking", modelLabel: "Shirt dyed in: ",
      products: DYES.map(function (d, i) { return { key: d.key, label: d.label, image: urls[7 + i], worn: urls[1 + i] }; }),
      onChange: function (k) { current = k; show(); },
      onLock: function (k) { pegged = k; root.classList.toggle("is-pegged", !!k); note.textContent = ""; show(); }
    }, O));
    // The clothesline is the curve the cards ride, laid through their pegs: a photo of a cord, bent slice by slice.
    // The shirt's hook sits on its lowest point.
    function drawRope() {
      var W = stage.clientWidth, H = stage.clientHeight, card = root.querySelector(".ps__card"), cw = card.offsetWidth, grip = cw * PEG[1] / CARD[0], k = 2, thick = 7, tall = Math.ceil(H * (O.waveTop + O.waveDepth) + grip + 30);
      var c = rope.getContext("2d");
      rope.width = W * k; rope.height = tall * k; rope.style.height = tall + "px";
      c.shadowColor = "rgba(50,34,16,.3)"; c.shadowBlur = 6 * k; c.shadowOffsetX = 3 * k; c.shadowOffsetY = 7 * k;
      var line = sheet(rope.width, rope.height), l = line.getContext("2d");
      var step = cord.naturalHeight / thick / k;
      for (var x = 0; x < W * k; x++) l.drawImage(cord, x * step % (cord.naturalWidth - 1), 0, 1, cord.naturalHeight, x, (waveAt(O, W, H, cw, x / k) + grip - thick / 2) * k, 1, thick * k);
      c.drawImage(line, 0, 0);
      var hook = waveAt(O, W, H, cw, W / 2) + grip - thick / 2 - 1;
      model.style.top = hook + "px"; model.style.height = H - hook - parseFloat(getComputedStyle(stage).paddingBottom) + "px";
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
    { id: "food", label: "Food", concept: "Combo belt: three belts (main, side, sip) run behind one lamp-lit pass in alternating directions; keep one from each and the combo is priced and ordered", business: "Patty Club — smash-burger delivery",
      html: food, start: startFood },
    { id: "fashion", label: "Fashion", concept: "Dye line: swatches pegged on a sagging clothesline soak your faded shirt in each colour as they pass; peg one to book the over-dye", business: "Second Seam — circular resale & repair",
      html: fashion, start: startFashion }
  ];
})(window);
