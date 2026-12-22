/*
 * Spiral Index — concept variants. Same engine (wheel opens a halving staircase of squares S·0.5^|e| over a
 * blurred "visor", passed items climb the left edge, upcoming ones shrink along the bottom, 400 ms idle slides
 * it away and snaps), new forms:
 *   original  project reel: full-bleed film stills, a looping index of eight projects
 *   food      build the Double: the reel is a burger's assembly line. Each step is one layer (bun, sauce,
 *             patty, cheese …), drawn on the staircase as ingredient tiles; the visor is the burger itself,
 *             stacked layer by layer in the middle of a menu board. The reel does not loop: it starts at the
 *             bottom bun and ends with the top bun on and an order button (Patty Club)
 *   fashion   one coat, five lives: the reel is time. Each step is a chapter in the life of one chore coat
 *             (bought, patched, resold, re-dyed, re-made), the staircase shows the coat as it was at every
 *             stage, passed chapters climbing up as its history; at rest a garment passport page with the coat
 *             on the left and the stamped entry on the right. It ends on the empty line: owner no. 4, you
 *             (Second Seam)
 *
 * window.SpiralIndexVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  var reducedQ = global.matchMedia("(prefers-reduced-motion: reduce)");
  function backOut(p) { var s = 1.7; p -= 1; return p * p * ((s + 1) * p + s) + 1; }
  function rr(ctx, x, y, w, h, r) {                 // rounded rect path
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  // a canvas that fills its box at device resolution; returns a redraw helper
  function sizedCanvas(cv) {
    var w = cv.offsetWidth || 1, h = cv.offsetHeight || 1, d = Math.min(global.devicePixelRatio || 1, 2);   // layout size: the visor may be scaled ×2
    cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    var ctx = cv.getContext("2d"); ctx.setTransform(d, 0, 0, d, 0, 0);
    return { ctx: ctx, w: w, h: h };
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
   * Ingredient layers drawn side-on in code. drawLayer(ctx, kind, cx, bottomY, width) draws one layer standing
   * on bottomY and returns how much the next layer should rise (a little overlap, like a real stack). */
  function drawLayer(ctx, kind, cx, by, W) {
    var x = cx - W / 2, h;
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.strokeStyle = "#1d1410"; ctx.lineWidth = Math.max(1.5, W * 0.012);
    if (kind === "bun-bottom") {
      h = W * 0.2; rr(ctx, x, by - h, W, h, h * 0.45); ctx.fillStyle = "#e9a94b"; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f6d49a"; ctx.fillRect(x + W * 0.04, by - h + ctx.lineWidth, W * 0.92, h * 0.22);
      return h * 0.9;
    }
    if (kind === "sauce") {
      h = W * 0.05; ctx.fillStyle = "#f08a3c"; ctx.beginPath(); ctx.moveTo(x + W * 0.02, by);
      for (var i = 0; i <= 12; i++) ctx.lineTo(x + W * (0.02 + 0.96 * i / 12), by - h - (i % 2 ? h * 0.6 : 0));
      ctx.lineTo(x + W * 0.98, by); ctx.closePath(); ctx.fill(); ctx.stroke();
      [0.2, 0.55, 0.8].forEach(function (f) { ctx.beginPath(); ctx.ellipse(x + W * f, by + h * 0.5, W * 0.02, h * 0.9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
      return h * 0.8;
    }
    if (kind === "patty") {
      h = W * 0.15; ctx.fillStyle = "#5a2f1d"; ctx.beginPath(); ctx.moveTo(x - W * 0.03, by - h * 0.15);
      for (var j = 0; j <= 16; j++) ctx.lineTo(x - W * 0.03 + W * 1.06 * j / 16, by - h + (j % 2 ? h * 0.14 : 0));
      ctx.lineTo(x + W * 1.03, by - h * 0.15); ctx.quadraticCurveTo(cx, by + h * 0.12, x - W * 0.03, by - h * 0.15); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#8a4a2b"; [0.15, 0.35, 0.6, 0.82].forEach(function (f, k) { ctx.beginPath(); ctx.ellipse(x + W * f, by - h * (0.45 + 0.1 * (k % 2)), W * 0.035, h * 0.12, 0, 0, Math.PI * 2); ctx.fill(); });
      return h * 0.92;
    }
    if (kind === "cheese") {
      h = W * 0.045; ctx.fillStyle = "#f2b705"; ctx.beginPath(); ctx.moveTo(x - W * 0.02, by - h); ctx.lineTo(x + W * 1.02, by - h); ctx.lineTo(x + W * 1.02, by);
      ctx.lineTo(x + W * 0.86, by); ctx.lineTo(x + W * 0.8, by + h * 2.4); ctx.lineTo(x + W * 0.74, by); ctx.lineTo(x + W * 0.3, by);
      ctx.lineTo(x + W * 0.22, by + h * 3); ctx.lineTo(x + W * 0.14, by); ctx.lineTo(x - W * 0.02, by); ctx.closePath(); ctx.fill(); ctx.stroke();
      return h;
    }
    if (kind === "pickles") {
      h = W * 0.06; ctx.fillStyle = "#86a83a";
      [0.18, 0.42, 0.66, 0.86].forEach(function (f) { ctx.beginPath(); ctx.ellipse(x + W * f, by - h / 2, W * 0.11, h / 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
      ctx.fillStyle = "#c9dc7a"; [0.18, 0.42, 0.66, 0.86].forEach(function (f) { ctx.beginPath(); ctx.ellipse(x + W * f, by - h / 2, W * 0.05, h / 5, 0, 0, Math.PI * 2); ctx.fill(); });
      return h * 0.8;
    }
    if (kind === "onion") {
      h = W * 0.04; ctx.fillStyle = "#f4e6f0";
      [0.12, 0.3, 0.5, 0.7, 0.88].forEach(function (f) { ctx.beginPath(); ctx.ellipse(x + W * f, by - h / 2, W * 0.1, h / 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
      return h * 0.8;
    }
    // bun-top
    h = W * 0.34; ctx.fillStyle = "#e9a94b"; ctx.beginPath(); ctx.moveTo(x, by);
    ctx.bezierCurveTo(x - W * 0.02, by - h * 1.1, x + W * 1.02, by - h * 1.1, x + W, by); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff3df";
    [[0.3, 0.55], [0.45, 0.72], [0.6, 0.6], [0.72, 0.4], [0.22, 0.32], [0.52, 0.42], [0.38, 0.4], [0.82, 0.22]].forEach(function (s) {
      ctx.beginPath(); ctx.ellipse(x + W * s[0], by - h * s[1], W * 0.018, W * 0.009, 0.4, 0, Math.PI * 2); ctx.fill();
    });
    return h;
  }
  var LAYERS = [
    { kind: "bun-bottom", counter: "01", title: "Potato bun", director: "Toasted face down in the beef fat.", tile: "#f6d49a" },
    { kind: "sauce",      counter: "02", title: "Club sauce", director: "Mayo, mustard, pickle brine, smoked paprika.", tile: "#ffd7b5" },
    { kind: "patty",      counter: "03", title: "Patty one", director: "90 g chuck, smashed thin, 2 min a side.", tile: "#e8c3a8" },
    { kind: "cheese",     counter: "04", title: "American", director: "Laid on while it still sizzles.", tile: "#ffe58a" },
    { kind: "patty",      counter: "05", title: "Patty two", director: "Same again. That is the Double.", tile: "#e8c3a8" },
    { kind: "cheese",     counter: "06", title: "American", director: "A second slice to glue it shut.", tile: "#ffe58a" },
    { kind: "pickles",    counter: "07", title: "Pickles", director: "House dill, cut thick.", tile: "#dfe9b8" },
    { kind: "onion",      counter: "08", title: "Raw onion", director: "Shaved, for the crunch.", tile: "#f4e6f0" },
    { kind: "bun-top",    counter: "09", title: "Top bun", director: "Steamed on for ten seconds. Built.", tile: "#f6d49a" }
  ];
  var food = [
    '<header class="sif-head"><b>Patty Club</b><span>Build the Double</span><span class="sif-tally" data-sif-tally>Layer 01 / 09</span></header>',
    '<section class="si sif" data-si tabindex="0" aria-label="Burger builder: scroll to add layers">',
    '  <div class="si-bg sif-board" data-si-bg><canvas class="sif-build" data-sif-build aria-hidden="true"></canvas></div>',
    '  <canvas class="si-canvas" data-si-canvas aria-hidden="true"></canvas>',
    '  <div class="si-text sif-text" data-si-text>',
    '    <div class="sif-name"><small data-si-counter></small><h2 data-si-title></h2><p data-si-director></p></div>',
    '    <div class="sif-done"><p>The Double, built.</p><a href="#order">Order it · $12</a></div>',
    '  </div>',
    '  <div class="si-hint sif-hint">Scroll to add the next layer</div>',
    '</section>'
  ].join("\n");

  function startFood(host) {
    var root = host.querySelector("[data-si]"), cv = root.querySelector("[data-sif-build]");
    var tally = host.querySelector("[data-sif-tally]");
    var built = 0, drop = { i: -1, t: 1 }, raf = 0, last = 0;
    function drawBuild() {
      var c = sizedCanvas(cv), ctx = c.ctx, W = Math.min(c.w * 0.5, c.h * 0.62), y = c.h * 0.86, cx = c.w * (c.w > 900 ? 0.56 : 0.5);
      ctx.clearRect(0, 0, c.w, c.h);
      ctx.fillStyle = "rgba(29,20,16,.14)"; ctx.beginPath(); ctx.ellipse(cx, y + W * 0.03, W * 0.62, W * 0.05, 0, 0, Math.PI * 2); ctx.fill();   // plate shadow
      for (var i = 0; i <= built; i++) {
        var off = 0;
        if (i === drop.i && drop.t < 1) off = -(1 - backOut(drop.t)) * c.h * 0.5;                    // the newest layer drops in
        ctx.save(); ctx.translate(0, off); var rise = drawLayer(ctx, LAYERS[i].kind, cx, y, W); ctx.restore();
        y -= rise;
      }
    }
    function tick(now) {
      raf = 0; var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
      drop.t = Math.min(1, drop.t + dt / 0.5); drawBuild();
      if (drop.t < 1) raf = requestAnimationFrame(tick); else last = 0;
    }
    var si = SpiralIndex.mount(root, {
      items: LAYERS, loop: false, font: "Space Mono", fontSize: 13, labelColor: "#1d1410",
      label: function (it) { return it.counter + "  " + it.title.toUpperCase(); },
      paint: function (ctx, it, i, x, y, w, h) {
        ctx.fillStyle = it.tile; ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = "#1d1410"; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);
        var s = Math.min(w, h); if (s < 14) return;
        drawLayer(ctx, it.kind, x + w / 2, y + h / 2 + s * 0.1, s * 0.78);
      },
      onActive: function (i) {
        var grew = i > built; built = i;
        root.classList.toggle("sif--built", i === LAYERS.length - 1);
        if (tally) tally.textContent = "Layer " + LAYERS[i].counter + " / 09";
        if (grew && !reducedQ.matches) { drop = { i: i, t: 0 }; if (!raf) raf = requestAnimationFrame(tick); }
        else { drop.t = 1; drawBuild(); }
      }
    });
    var ro = new ResizeObserver(function () { drawBuild(); }); ro.observe(cv);
    global.si = si;
    return function () { si.destroy(); ro.disconnect(); cancelAnimationFrame(raf); };
  }

  /* ---------------- FASHION — one coat, five lives ----------------
   * drawCoat(ctx, cx, cy, size, stage): a chore coat seen from the front; every stage adds what happened to it. */
  function drawCoat(ctx, cx, cy, S, stage, ghost) {
    var k = S / 220; ctx.save(); ctx.translate(cx - 100 * k, cy - 110 * k); ctx.scale(k, k);
    ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.lineWidth = 2.2; ctx.strokeStyle = "#1f1d1b";
    var cloth = stage >= 3 ? "#b5532f" : "#34405a", shade = stage >= 3 ? "#8f3f22" : "#263045";
    if (ghost) { ctx.setLineDash([5, 5]); cloth = "rgba(31,29,27,.06)"; shade = "rgba(31,29,27,.08)"; }
    var sleeve = stage >= 2 ? 150 : 178;                                                       // stage 2: sleeves taken up
    // sleeves
    ctx.fillStyle = shade;
    ctx.beginPath(); ctx.moveTo(58, 34); ctx.lineTo(22, 70); ctx.lineTo(10, sleeve); ctx.lineTo(36, sleeve + 2); ctx.lineTo(54, 92); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(142, 34); ctx.lineTo(178, 70); ctx.lineTo(190, sleeve); ctx.lineTo(164, sleeve + 2); ctx.lineTo(146, 92); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (stage >= 1 && !ghost) {                                                                // stage 1: elbow patches
      ctx.fillStyle = "#c9b48a"; ctx.save(); ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.ellipse(24, 112, 9, 13, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(176, 112, 9, 13, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    // body
    ctx.fillStyle = cloth;
    ctx.beginPath(); ctx.moveTo(58, 30); ctx.lineTo(82, 22); ctx.lineTo(100, 40); ctx.lineTo(118, 22); ctx.lineTo(142, 30); ctx.lineTo(150, 206); ctx.lineTo(50, 206); ctx.closePath(); ctx.fill(); ctx.stroke();
    // collar + placket
    ctx.fillStyle = shade;
    ctx.beginPath(); ctx.moveTo(82, 22); ctx.lineTo(100, 40); ctx.lineTo(90, 58); ctx.lineTo(74, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(118, 22); ctx.lineTo(100, 40); ctx.lineTo(110, 58); ctx.lineTo(126, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(100, 40); ctx.lineTo(100, 206); ctx.stroke();
    // pockets
    ctx.strokeRect(62, 120, 28, 30); ctx.strokeRect(110, 120, 28, 30); ctx.strokeRect(114, 66, 20, 20);
    // buttons: brass, then (stage 3) mismatched horn ones
    for (var b = 0; b < 4; b++) {
      ctx.fillStyle = ghost ? "transparent" : stage >= 3 ? ["#e4dccd", "#6b4a2b", "#e4dccd", "#c9b48a"][b] : "#c79a3b";
      ctx.beginPath(); ctx.arc(106, 62 + b * 36, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    if (stage >= 4 && !ghost) {                                                                // stage 4: the woven label
      ctx.fillStyle = "#e4dccd"; ctx.fillRect(60, 180, 34, 14); ctx.strokeRect(60, 180, 34, 14);
      ctx.fillStyle = "#b5532f"; ctx.fillRect(64, 185, 26, 2); ctx.fillRect(64, 189, 18, 2);
    }
    ctx.restore();
  }
  var LIVES = [
    { stage: 0, counter: "2009", client: "Owner 1 · Leeds", title: "Bought new", director: "A navy chore coat, brass buttons, worn to the studio every weekday.", stamp: "Sold new" },
    { stage: 1, counter: "2014", client: "Owner 1 · Leeds", title: "Patched", director: "Both elbows gone through. Two suede patches, hand-stitched.", stamp: "Mended" },
    { stage: 2, counter: "2017", client: "Owner 2 · Lyon", title: "Resold, taken up", director: "Bought second hand; the sleeves shortened by four centimetres.", stamp: "Altered" },
    { stage: 3, counter: "2021", client: "Owner 3 · Porto", title: "Re-dyed rust", director: "The navy had faded unevenly, so it went into the dye pot. New mismatched buttons.", stamp: "Dyed" },
    { stage: 4, counter: "2026", client: "Second Seam · Bristol", title: "Re-made", director: "Seams re-sewn, lining replaced, our label stitched in. Ready for a fourth life.", stamp: "Re-made" },
    { stage: 5, counter: "Next", client: "Owner 4 · you?", title: "Your chapter", director: "17 years old and good for 17 more. Reserve it and your name goes on this page.", stamp: "Open" }
  ];
  var fashion = [
    '<header class="sis-head"><b>Second Seam</b><span>Garment passport · no. 0417</span></header>',
    '<section class="si sis" data-si tabindex="0" aria-label="The life of one coat: scroll through its owners">',
    '  <div class="si-bg sis-visor" data-si-bg><canvas class="sis-coat" data-sis-coat aria-hidden="true"></canvas></div>',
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
    var root = host.querySelector("[data-si]"), cv = root.querySelector("[data-sis-coat]"), stamp = root.querySelector("[data-sis-stamp]");
    var cur = 0;
    function drawBig() {
      var c = sizedCanvas(cv), S = Math.min(c.w * 0.7, c.h * 0.72);
      c.ctx.clearRect(0, 0, c.w, c.h);
      var st = LIVES[cur].stage;
      if (st === 5) { drawCoat(c.ctx, c.w / 2, c.h / 2, S, 4, false); drawCoat(c.ctx, c.w / 2 + S * 0.04, c.h / 2 - S * 0.02, S, 4, true); }
      else drawCoat(c.ctx, c.w / 2, c.h / 2, S, st, false);
    }
    var si = SpiralIndex.mount(root, {
      items: LIVES, loop: false, font: "IBM Plex Mono", fontSize: 13, labelColor: "#1f1d1b",
      label: function (it) { return it.counter + "  " + it.client; },
      paint: function (ctx, it, i, x, y, w, h) {
        ctx.fillStyle = it.stage === 5 ? "#e4dccd" : "#f3ede2"; ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = "#1f1d1b"; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
        var s = Math.min(w, h) * 0.8; if (s < 16) return;
        drawCoat(ctx, x + w / 2, y + h / 2, s, Math.min(4, it.stage), it.stage === 5);
      },
      onActive: function (i, it) {
        cur = i; drawBig();
        stamp.textContent = it.stamp;
        stamp.style.setProperty("--rot", (i % 2 ? 7 : -9) + "deg");
        root.classList.toggle("sis--open-line", it.stage === 5);
      }
    });
    var ro = new ResizeObserver(drawBig); ro.observe(cv);
    global.si = si;
    return function () { si.destroy(); ro.disconnect(); };
  }

  global.SpiralIndexVariants = [
    { id: "original", label: "Original", concept: "Project reel: film stills full-bleed, a looping halving staircase of eight projects", business: "Film & fashion studio",
      html: original, start: function (host) { var s = SpiralIndex.mount(host.querySelector("[data-si]"), { items: ORIGINAL_ITEMS }); global.si = s; return function () { s.destroy(); }; } },
    { id: "food", label: "Food", concept: "Build the Double: the staircase is the assembly line of ingredient tiles, the visor is the burger stacking up layer by layer, ending top bun on with an order button", business: "Patty Club — smash-burger delivery",
      html: food, start: startFood },
    { id: "fashion", label: "Fashion", concept: "One coat, five lives: the staircase is time, the coat as it was at every owner; at rest a garment passport page, ending on the empty line for owner no. 4", business: "Second Seam — circular resale & repair",
      html: fashion, start: startFashion }
  ];
})(window);
