/*
 * Spiral Index — concept variants. Same engine (wheel opens a halving staircase of squares S·0.5^|e| over a
 * blurred "visor", passed items climb the left edge, upcoming ones shrink along the bottom, 400 ms idle slides
 * it away and snaps), new forms. All pictures are photos:
 *   original  project reel: full-bleed film stills, a looping index of eight projects
 *   food      build the Double: the reel is a burger's assembly line. Each step is one layer (bun, sauce,
 *             patty, cheese …); the staircase shows it as a close-up tile, the visor is the burger itself: the
 *             built layers closed into one burger, the next ones waiting in the air above it. The reel does not
 *             loop: it starts at the bottom bun and ends with the top bun on and an order button (Patty Club)
 *   fashion   one coat, five lives: the reel is time. Each step is a chapter in the life of one chore coat
 *             (bought, patched, resold, re-dyed, re-made). The five photos are registered by collar and hem, so
 *             the coat changes in place; at rest a garment passport page with the coat on the left and the stamped
 *             entry on the right. It ends on the empty line: the coat only pressed into the paper, owner no. 4,
 *             you (Second Seam)
 *
 * window.SpiralIndexVariants = [{ id, label, concept, business, photos, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  var reducedQ = global.matchMedia("(prefers-reduced-motion: reduce)");
  function backOut(p) { var s = 1.7; p -= 1; return p * p * ((s + 1) * p + s) + 1; }
  function photo(name) { var im = new Image(); im.src = "assets/" + name + ".webp"; return im; }
  function whenLoaded(list, fn) { list.forEach(function (im) { if (!im.complete) im.addEventListener("load", fn); }); }
  // The visor is blurred while the index is open. Run fn once it closes, so the change is seen sharp.
  function onClose(root, fn) {
    var mo = new MutationObserver(function () { if (!root.classList.contains("si--open")) fn(); });
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return function () { mo.disconnect(); };
  }

  /* ---------------- ORIGINAL ---------------- */
  var original = [
    '<header class="demo-head"><div><span>Still</span><span>Frames</span></div><em>A quiet, cinematic studio for fashion and film</em><nav><span>Featured</span><span>Archive</span><span>People</span><span>Contact</span></nav></header>',
    '<section class="si" data-si tabindex="0" aria-label="Project reel: scroll to browse">',
    '  <div class="si-bg" data-si-bg></div>',
    '  <canvas class="si-canvas" data-si-canvas aria-hidden="true"></canvas>',
    '  <div class="si-text" data-si-text><div>',
    '    <p><small data-si-counter></small><span data-si-client></span></p>',
    '    <h2 data-si-title></h2>',
    '    <p data-si-director></p>',
    '  </div></div>',
    '  <div class="si-hint">Scroll to browse</div>',
    '</section>'
  ].join("\n");
  var ORIGINAL_ITEMS = [
    { src: "assets/s1.webp", counter: "I",    client: "Noir Atelier",  title: "After Midnight", director: "Mara Linde" },
    { src: "assets/s2.webp", counter: "II",   client: "Velvet & Co",   title: "Red Hour",       director: "Ines Varga" },
    { src: "assets/s3.webp", counter: "III",  client: "Halo Audio",    title: "Signal",         director: "Theo Brandt" },
    { src: "assets/s4.webp", counter: "IV",   client: "Archive Wear",  title: "Present Tense",  director: "Jun Okada" },
    { src: "assets/s5.webp", counter: "V",    client: "Pink Room",     title: "Soft Machines",  director: "Lou Ferris" },
    { src: "assets/s6.webp", counter: "VI",   client: "Rust Tailors",  title: "Wool Season",    director: "Ana Costa" },
    { src: "assets/s7.webp", counter: "VII",  client: "Lantern Week",  title: "Night Market",   director: "Sami Haddad" },
    { src: "assets/s8.webp", counter: "VIII", client: "Sole Lab",      title: "Ember",          director: "Kit Moreau" }
  ];

  /* ---------------- FOOD — build the Double ----------------
   * One unit = the bun width. w = layer width, h = its picture height, rise = how far its bottom sits above the
   * bottom of the layer before it. The overlaps close the photos into one burger. */
  var PICS = {
    "bun-bottom": { w: 1, h: 0.209 }, sauce: { w: 0.98, h: 0.131 }, patty: { w: 1.04, h: 0.207 }, cheese: { w: 1, h: 0.182 },
    pickles: { w: 0.9, h: 0.153 }, onion: { w: 0.92, h: 0.157 }, "bun-top": { w: 1, h: 0.318 }
  };
  var CREAM = "#fff3df", RED = "#d7261e", GOLD = "#ffdb85";
  var LAYERS = [
    { kind: "bun-bottom", rise: 0,     counter: "01", title: "Potato bun", director: "Toasted face down in the beef fat.", tile: CREAM },
    { kind: "sauce",      rise: 0.085, counter: "02", title: "Club sauce", director: "Mayo, mustard, pickle brine, smoked paprika.", tile: RED },
    { kind: "patty",      rise: 0.05,  counter: "03", title: "Patty one", director: "90 g chuck, smashed thin, 2 min a side.", tile: GOLD },
    { kind: "cheese",     rise: 0.075, counter: "04", title: "American", director: "Laid on while it still sizzles.", tile: RED },
    { kind: "patty",      rise: 0.055, counter: "05", title: "Patty two", director: "Same again. That is the Double.", tile: CREAM },
    { kind: "cheese",     rise: 0.075, counter: "06", title: "American", director: "A second slice to glue it shut.", tile: RED },
    { kind: "pickles",    rise: 0.085, counter: "07", title: "Pickles", director: "House dill, cut thick.", tile: CREAM },
    { kind: "onion",      rise: 0.04,  counter: "08", title: "Raw onion", director: "Shaved, for the crunch.", tile: GOLD },
    { kind: "bun-top",    rise: 0.06,  counter: "09", title: "Top bun", director: "Steamed on for ten seconds. Built.", tile: RED }
  ];
  LAYERS.reduce(function (up, l) { return l.up = up + l.rise; }, 0);
  var food = [
    '<header class="sif-head"><b>Patty Club</b><span>Build the Double</span></header>',
    '<section class="si sif" data-si tabindex="0" aria-label="Burger builder: scroll to add layers">',
    '  <div class="si-bg sif-board" data-si-bg><canvas class="sif-build" data-sif-build aria-hidden="true"></canvas></div>',
    '  <canvas class="si-canvas" data-si-canvas aria-hidden="true"></canvas>',
    '  <div class="si-text sif-text" data-si-text>',
    '    <div class="sif-name"><small data-si-counter></small><h2 data-si-title></h2><p data-si-director></p>',
    '      <div class="sif-done"><p>The Double, built.</p><a href="#order">Order it · $12</a></div></div>',
    '  </div>',
    '  <div class="si-hint sif-hint">Scroll to add the next layer</div>',
    '</section>'
  ].join("\n");

  function startFood(host) {
    var root = host.querySelector("[data-si]"), cv = root.querySelector("[data-sif-build]"), ctx = cv.getContext("2d");
    var pics = {}, w = 1, h = 1;
    for (var k in PICS) pics[k] = photo("layer-" + k);
    var built = 0, shown = 0, from = 0, t = 1, dur = 1, raf = 0, last = 0;          // shown = layers on the stack, as a moving number

    function shade(c, cx, cy, rx, ry, a) {                                             // soft contact shadow
      c.save(); c.translate(cx, cy); c.scale(1, ry / rx);
      var g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, "rgba(43,18,6," + a + ")"); g.addColorStop(0.55, "rgba(43,18,6," + a * 0.72 + ")"); g.addColorStop(1, "rgba(43,18,6,0)");
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, Math.PI * 2); c.fill(); c.restore();
    }
    function layer(c, kind, cx, bottom, W) {
      var p = PICS[kind], im = pics[kind];
      if (im.complete && im.naturalWidth) c.drawImage(im, cx - W * p.w / 2, bottom - W * p.h, W * p.w, W * p.h);
    }
    function resize() {                                                                // layout size: the visor may be scaled ×2
      var d = Math.min(global.devicePixelRatio || 1, 2);
      w = cv.offsetWidth || 1; h = cv.offsetHeight || 1; cv.width = Math.round(w * d); cv.height = Math.round(h * d);
      ctx.setTransform(d, 0, 0, d, 0, 0); drawBuild();
    }
    function drawBuild() {
      var wide = w > 900, W = wide ? Math.min(w * 0.46, h * 0.76) : Math.min(w * 0.84, h * 0.46), cx = w * (wide ? 0.68 : 0.5), base = h * (wide ? 0.83 : 0.82);
      ctx.clearRect(0, 0, w, h);
      shade(ctx, cx + W * 0.04, base - W * 0.004, W * 0.6, W * 0.055, 0.5);
      LAYERS.forEach(function (l, i) {
        var air = Math.max(0, i - shown), y = base - (l.up + air * 0.2) * W;             // waiting layers hang above, evenly spaced
        if (y < -W * 0.02) return;
        // on a narrow screen the text sits on top: waiting layers fade out before they reach it
        var a = wide || !air ? 1 : Math.max(0, Math.min(1, (y - PICS[l.kind].h * W - Math.max(190, h * 0.25)) / 50 + (1 - Math.min(1, air))));
        if (!a) return;
        ctx.globalAlpha = a;
        if (i && air < 1) shade(ctx, cx, y - W * 0.02, W * PICS[l.kind].w * 0.46, W * 0.034, 0.6 * (1 - air));
        layer(ctx, l.kind, cx, y, W);
      });
      ctx.globalAlpha = 1;
    }
    function tick(now) {
      raf = 0; var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
      t = Math.min(1, t + dt / dur); shown = from + (built - from) * backOut(t); drawBuild();
      if (t < 1) raf = requestAnimationFrame(tick); else last = 0;
    }
    function settle() {                                                                // drop (or lift) the layers up to the playing one
      if (shown === built || (t < 1 && raf)) return;
      if (reducedQ.matches) { shown = built; drawBuild(); return; }
      from = shown; t = 0; dur = 0.55 + 0.09 * Math.abs(built - from); if (!raf) raf = requestAnimationFrame(tick);
    }
    var si = SpiralIndex.mount(root, {
      items: LAYERS, loop: false, font: "Space Mono", fontSize: 13, labelColor: "#2b1610",
      label: function (it) { return it.counter + "  " + it.title.toUpperCase(); },
      paint: function (c, it, i, x, y, tw, th) {
        var W = Math.min(tw * 1.12, th * 1.7), p = PICS[it.kind];
        c.beginPath(); c.rect(x, y, tw, th); c.clip();
        c.fillStyle = it.tile; c.fillRect(x, y, tw, th);
        if (Math.min(tw, th) < 8) return;
        var bottom = y + th / 2 + W * p.h * 0.5;
        shade(c, x + tw / 2 + W * 0.02, bottom - W * 0.004, W * 0.5, W * 0.05, 0.42);
        layer(c, it.kind, x + tw / 2, bottom, W);
      },
      onActive: function (i) {
        built = i;
        root.classList.toggle("sif--built", i === LAYERS.length - 1);
        if (!root.classList.contains("si--open")) settle();
      }
    });
    var off = onClose(root, settle), ro = new ResizeObserver(resize); ro.observe(cv); resize();
    whenLoaded(Object.keys(pics).map(function (k) { return pics[k]; }), function () { drawBuild(); si.redraw(); });
    global.si = si;
    return function () { si.destroy(); off(); ro.disconnect(); cancelAnimationFrame(raf); };
  }

  /* ---------------- FASHION — one coat, five lives ---------------- */
  var COATS = ["coat-1-new", "coat-2-patched", "coat-3-short", "coat-4-dyed", "coat-5-remade", "coat-next"];   // 560 × 720 each, registered
  var LIVES = [
    { counter: "2009", client: "Owner 1 · Leeds", title: "Bought new", director: "A navy chore coat, brass buttons, worn to the studio every weekday.", stamp: "Sold new" },
    { counter: "2014", client: "Owner 1 · Leeds", title: "Patched", director: "Both elbows gone through. Two suede patches, hand-stitched.", stamp: "Mended" },
    { counter: "2017", client: "Owner 2 · Lyon", title: "Resold, taken up", director: "Bought second hand; the sleeves shortened to three-quarter length.", stamp: "Altered" },
    { counter: "2021", client: "Owner 3 · Porto", title: "Re-dyed rust", director: "The navy had faded unevenly, so it went into the dye pot. Sleeves let down again, new mismatched buttons.", stamp: "Dyed" },
    { counter: "2026", client: "Second Seam · Bristol", title: "Re-made", director: "Seams re-sewn, lining replaced, our label stitched in. Ready for a fourth life.", stamp: "Re-made" },
    { counter: "Next", client: "Owner 4 · you?", title: "Your chapter", director: "17 years old and good for 17 more. Reserve it and your name goes on this page.", stamp: "Open" }
  ];
  var fashion = [
    '<header class="sis-head"><b>Second Seam</b><span>Garment passport · no. 0417</span></header>',
    '<section class="si sis" data-si tabindex="0" aria-label="The life of one coat: scroll through its owners">',
    '  <div class="si-bg sis-visor" data-si-bg><div class="sis-coat" data-sis-coat>' + COATS.map(function (c) {
      return '<img src="assets/' + c + '.webp" width="560" height="720" alt="" draggable="false">'; }).join("") + '</div></div>',
    '  <canvas class="si-canvas" data-si-canvas aria-hidden="true"></canvas>',
    '  <div class="si-text sis-page" data-si-text>',
    '    <div class="sis-entry">',
    '      <p class="sis-k"><span data-si-client></span></p>',
    '      <p class="sis-year" data-si-counter></p>',
    '      <h2 data-si-title></h2>',
    '      <p data-si-director></p>',
    '      <span class="sis-stamp" data-sis-stamp></span>',
    '      <a class="sis-cta" href="#reserve">Reserve · £140</a>',
    '    </div>',
    '  </div>',
    '  <div class="si-hint sis-hint">Scroll through its owners</div>',
    '</section>'
  ].join("\n");

  function startFashion(host) {
    var root = host.querySelector("[data-si]"), stamp = root.querySelector("[data-sis-stamp]");
    var coats = [].slice.call(root.querySelectorAll("[data-sis-coat] img")), cur = 0;
    function dress() { coats.forEach(function (im, i) { im.classList.toggle("is-on", i === cur); }); }   // CSS crossfades in place
    var si = SpiralIndex.mount(root, {
      items: LIVES, loop: false, font: "IBM Plex Mono", fontSize: 13, labelColor: "#1f1d1b",
      label: function (it) { return it.counter + "  " + it.client; },
      paint: function (c, it, i, x, y, w, h) {
        var im = coats[i], s = Math.min(w * 0.88 / 560, h * 0.9 / 720);
        c.fillStyle = i % 2 ? "#e4dccd" : "#f1eadd"; c.fillRect(x, y, w, h);
        if (im.complete && im.naturalWidth) c.drawImage(im, x + w / 2 - 280 * s, y + h / 2 - 360 * s, 560 * s, 720 * s);
      },
      onActive: function (i, it) {
        cur = i;
        if (!root.classList.contains("si--open")) dress();
        stamp.textContent = it.stamp;
        root.classList.toggle("sis--open-line", i === LIVES.length - 1);
      }
    });
    var off = onClose(root, dress);
    whenLoaded(coats, function () { si.redraw(); });
    global.si = si;
    return function () { si.destroy(); off(); };
  }

  global.SpiralIndexVariants = [
    { id: "original", label: "Original", concept: "Project reel: film stills full-bleed, a looping halving staircase of eight projects", business: "Film & fashion studio", photos: ORIGINAL_ITEMS.map(function (it) { return it.src; }),
      html: original, start: function (host) { var s = SpiralIndex.mount(host.querySelector("[data-si]"), { items: ORIGINAL_ITEMS }); global.si = s; return function () { s.destroy(); }; } },
    { id: "food", label: "Food", concept: "Build the Double: the staircase is the assembly line of ingredient tiles, the visor is the burger closing layer by layer, ending top bun on with an order button", business: "Patty Club — smash-burger delivery", photos: Object.keys(PICS).map(function (k) { return "assets/layer-" + k + ".webp"; }),
      html: food, start: startFood },
    { id: "fashion", label: "Fashion", concept: "One coat, five lives: the staircase is time, the coat as it was at every owner; at rest a garment passport page, ending on the empty line for owner no. 4", business: "Second Seam — circular resale & repair", photos: COATS.map(function (c) { return "assets/" + c + ".webp"; }),
      html: fashion, start: startFashion }
  ];
})(window);
