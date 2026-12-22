/*
 * Dither Trail — concept variants. Same engine (a cursor velocity field: every move adds exp(−d²/r²)·Δ·.04,
 * drawn as 16 px cells split into 4×4 blocks that light in the fixed "LL" order; the intro dither dissolve),
 * new forms:
 *   original  studio hero: a full-bleed photo, the cursor leaves a trail of off-white pixels that fades in 1.5 s
 *   food      scratch the wax: no hero. A square scratch card in the middle of the page, wrapped in checked wax
 *             paper. The trail does not fade (persist) and it uncovers instead of painting (mode "reveal"): your
 *             strokes rub the paper away block by block and show this week's secret burger. A meter counts the
 *             share uncovered; at 45 % the rest dissolves with the intro dither and the club code is yours
 *             (Patty Club)
 *   fashion   peek at the mend: a product page. The trail is an x-ray: over the worn jacket (holes, frayed cuff,
 *             a lost button) it shows the same jacket after our repairs, and the peek fades like the original
 *             trail. The four repairs in the list tick off as you uncover them; seen all four, the reserve
 *             button appears (Second Seam)
 *
 * window.DitherTrailVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function paper(w, h, draw) {                         // draw into an offscreen canvas, return a data URL
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h); return c.toDataURL("image/png");
  }

  /* ---------------- ORIGINAL ---------------- */
  var original = [
    '<section class="dt" data-dt>',
    '  <img data-dt-media src="assets/hero.webp" alt="">',
    '  <nav class="dt-nav" data-labels="Nice to see you|Pixels on duty|Mind the trail|Looking sharp today">',
    '    <svg class="dt-logo" viewBox="0 0 16 16" fill="currentColor" aria-label="Studio logo"><rect x="1" y="1" width="3" height="11"/><rect x="6" y="4" width="3" height="8"/><rect x="1" y="12" width="14" height="3"/><rect x="11" y="9" width="3" height="3"/></svg>',
    '    <span data-label>Looking sharp today</span><span class="dt-burger" aria-hidden="true"></span>',
    '  </nav>',
    '  <div class="dt-content">',
    '    <div class="dt-label">[ We are Field Office ]</div>',
    '    <div class="dt-row"><h1 class="dt-title">A digital studio that<br>works in the details<br>or not at all.</h1>',
    '      <p class="dt-copy">We design brands, products and sites that move people, built by a small team that cares about every pixel.</p></div>',
    '    <div class="dt-foot"><span>Digital makers</span><span>Rotterdam based</span><span data-clock>[ 00 : 00 : 00 ]</span><span>Instagram +</span><span>LinkedIn +</span></div>',
    '  </div>',
    '</section>'
  ].join("\n");
  function startOriginal(host) {
    var dt = DitherTrail.mount(host.querySelector("[data-dt]")); global.dt = dt;
    // demo chrome: rotating nav label + live clock (not part of the motion)
    var nav = host.querySelector(".dt-nav"), lab = nav.querySelector("[data-label]"), list = nav.dataset.labels.split("|"), i = 0;
    var a = setInterval(function () { i = (i + 1) % list.length; lab.textContent = list[i]; }, 3200);
    var clock = host.querySelector("[data-clock]");
    function tick() { var d = new Date(), p = function (n) { return String(n).padStart(2, "0"); }; clock.textContent = "[ " + p(d.getHours()) + " : " + p(d.getMinutes()) + " : " + p(d.getSeconds()) + " ]"; }
    tick(); var b = setInterval(tick, 1000);
    return function () { clearInterval(a); clearInterval(b); dt.destroy(); };
  }

  /* ---------------- FOOD — scratch the wax ---------------- */
  function drawSecret(ctx, w, h) {                     // what is under the paper: this week's secret burger
    ctx.fillStyle = "#f2b705"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#d7261e"; for (var i = 0; i < 14; i++) { ctx.beginPath(); ctx.moveTo(w / 2, h * 0.55); ctx.arc(w / 2, h * 0.55, w, i / 14 * Math.PI * 2, (i + 0.5) / 14 * Math.PI * 2); ctx.fill(); }
    var cx = w / 2, by = h * 0.7, W = w * 0.62;
    ctx.lineWidth = 6; ctx.strokeStyle = "#1d1410"; ctx.lineJoin = "round";
    function slab(y, hh, col, r) { ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(cx - W / 2, y - hh, W, hh, r); ctx.fill(); ctx.stroke(); }
    slab(by, W * 0.16, "#e9a94b", 30);                                   // bottom bun
    slab(by - W * 0.15, W * 0.13, "#5a2f1d", 14);                        // patty
    ctx.fillStyle = "#d7261e"; ctx.beginPath(); ctx.moveTo(cx - W * 0.52, by - W * 0.28); ctx.lineTo(cx + W * 0.52, by - W * 0.28); ctx.lineTo(cx + W * 0.4, by - W * 0.2); ctx.lineTo(cx + W * 0.3, by - W * 0.27); ctx.lineTo(cx - W * 0.1, by - W * 0.18); ctx.lineTo(cx - W * 0.3, by - W * 0.27); ctx.closePath(); ctx.fill(); ctx.stroke();   // chili crisp
    slab(by - W * 0.28, W * 0.12, "#5a2f1d", 14);                        // patty 2
    ctx.fillStyle = "#e9a94b"; ctx.beginPath(); ctx.moveTo(cx - W / 2, by - W * 0.4); ctx.bezierCurveTo(cx - W / 2, by - W * 0.78, cx + W / 2, by - W * 0.78, cx + W / 2, by - W * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff3df"; [[-0.2, -0.6], [0, -0.66], [0.18, -0.58], [-0.08, -0.52], [0.1, -0.5]].forEach(function (s) { ctx.beginPath(); ctx.ellipse(cx + W * s[0], by + W * s[1], 9, 5, 0.4, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = "#1d1410"; ctx.textAlign = "center";
    ctx.font = "400 " + Math.round(w * 0.085) + "px 'Archivo Black', sans-serif"; ctx.fillText("CHILI CRISP", cx, h * 0.15); ctx.fillText("DOUBLE", cx, h * 0.24);
    ctx.font = "700 " + Math.round(w * 0.032) + "px 'Space Mono', monospace"; ctx.fillText("FRIDAY ONLY · CODE CLUB-50", cx, h * 0.9);
  }
  function drawWax(ctx, w, h) {                        // the wax paper wrap on top
    var s = w / 10;
    for (var y = 0; y < 10; y++) for (var x = 0; x < 10; x++) { ctx.fillStyle = (x + y) % 2 ? "#fff6e6" : "#f3cfc6"; ctx.fillRect(x * s, y * s, s + 1, s + 1); }
    ctx.fillStyle = "rgba(233, 169, 75, .28)"; [[0.3, 0.3, 0.1], [0.7, 0.62, 0.14], [0.22, 0.78, 0.07], [0.78, 0.2, 0.06]].forEach(function (g) { ctx.beginPath(); ctx.arc(w * g[0], h * g[1], w * g[2], 0, Math.PI * 2); ctx.fill(); });
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(-0.12);
    ctx.fillStyle = "#d7261e"; ctx.fillRect(-w * 0.36, -h * 0.07, w * 0.72, h * 0.14);
    ctx.fillStyle = "#fff3df"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "400 " + Math.round(w * 0.07) + "px 'Archivo Black', sans-serif"; ctx.fillText("SCRATCH ME", 0, 4);
    ctx.restore();
  }
  var food = [
    '<header class="dtf-head"><b>Patty Club</b><span>Secret drop · week 51</span></header>',
    '<main class="dtf-page">',
    '  <div class="dtf-copy"><p class="dtf-k">Members only</p><h1>Rub the<br>wax off.</h1><p>Something new is wrapped up for Friday. Scratch the paper with your cursor (or a finger) to see what it is.</p>',
    '    <div class="dtf-meter"><i data-dtf-bar></i></div><p class="dtf-pct"><b data-dtf-pct>0%</b> unwrapped · 45% opens it</p></div>',
    '  <section class="dt dtf-card" data-dt><img data-dt-media alt="This week\'s secret burger: the Chili Crisp Double"></section>',
    '  <div class="dtf-won" data-dtf-won><p class="dtf-k">Unlocked</p><h2>Chili Crisp Double</h2><p>Friday only. Use the code at checkout for half off your first box.</p><code>CLUB-50</code><a href="#order">Pre-order Friday</a></div>',
    '</main>'
  ].join("\n");
  // canvas text needs the web fonts: wait for them (max 1.5 s), then build the pictures and mount
  function afterFonts(fonts, fn) {
    var dead = false, stop = null, fs = document.fonts;
    var ready = fs && fs.load ? Promise.race([Promise.all(fonts.map(function (f) { return fs.load(f); })), new Promise(function (r) { setTimeout(r, 1500); })]) : Promise.resolve();
    ready.catch(function () {}).then(function () { if (!dead) stop = fn(); });
    return function () { dead = true; if (stop) stop(); };
  }
  function startFood(host) { return afterFonts(["400 40px 'Archivo Black'", "700 20px 'Space Mono'"], function () { return mountFood(host); }); }
  function startFashion(host) { return afterFonts(["500 20px 'IBM Plex Mono'"], function () { return mountFashion(host); }); }
  function mountFood(host) {
    var card = host.querySelector("[data-dt]"), bar = host.querySelector("[data-dtf-bar]"), pct = host.querySelector("[data-dtf-pct]"), won = host.querySelector("[data-dtf-won]");
    var secret = paper(900, 900, drawSecret), wax = paper(900, 900, drawWax);
    card.querySelector("[data-dt-media]").src = secret;
    var dt = DitherTrail.mount(card, { src: secret, cover: wax, mode: "reveal", persist: true, touch: true, intro: 0, radius: 0.06, bg: "#fff3df" });
    var done = false, raf = 0;
    function finish() { if (done) return; done = true; dt.clear(1.2); host.querySelector(".dtf-page").classList.add("is-won"); pct.textContent = "100%"; bar.style.transform = "scaleX(1)"; }
    function check() {
      raf = 0; if (done) return;
      var c = dt.coverage ? dt.coverage(1) : 1;
      pct.textContent = Math.round(c * 100) + "%"; bar.style.transform = "scaleX(" + Math.min(1, c / 0.45) + ")";
      if (c >= 0.45) finish();
    }
    function onMove() { if (!raf) raf = requestAnimationFrame(check); }
    global.addEventListener("mousemove", onMove); card.addEventListener("touchmove", onMove, { passive: true });
    if (reduced || card.classList.contains("dt--static")) finish();
    global.dt = dt;
    return function () { cancelAnimationFrame(raf); global.removeEventListener("mousemove", onMove); card.removeEventListener("touchmove", onMove); dt.destroy(); };
  }

  /* ---------------- FASHION — peek at the mend ---------------- */
  var SPOTS = [                                        // repair hotspots, in card fractions
    { x: 0.16, y: 0.64, k: "Left elbow", t: "Worn through. Sashiko patch in undyed cotton." },
    { x: 0.36, y: 0.58, k: "Hand pocket", t: "Torn corner. Darned and bar-tacked." },
    { x: 0.53, y: 0.4, k: "Third button", t: "Lost. Replaced with a 1990s brass shank." },
    { x: 0.85, y: 0.84, k: "Right cuff", t: "Frayed. Re-bound with selvedge tape." }
  ];
  function drawJacket(ctx, w, h, mended) {
    ctx.fillStyle = mended ? "#e4dccd" : "#d9d0bf"; ctx.fillRect(0, 0, w, h);
    ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.lineWidth = 5; ctx.strokeStyle = "#1f1d1b";
    var denim = mended ? "#3b4d6e" : "#6e80a0";
    function poly(pts, fill) { ctx.beginPath(); ctx.moveTo(pts[0][0] * w, pts[0][1] * h); pts.slice(1).forEach(function (p) { ctx.lineTo(p[0] * w, p[1] * h); }); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); }
    poly([[0.3, 0.16], [0.08, 0.3], [0.05, 0.9], [0.2, 0.9], [0.27, 0.42]], denim);                                    // sleeves
    poly([[0.7, 0.16], [0.92, 0.3], [0.95, 0.9], [0.8, 0.9], [0.73, 0.42]], denim);
    poly([[0.3, 0.14], [0.42, 0.1], [0.5, 0.2], [0.58, 0.1], [0.7, 0.14], [0.74, 0.92], [0.26, 0.92]], denim);           // body
    poly([[0.42, 0.1], [0.5, 0.2], [0.45, 0.3], [0.36, 0.14]], mended ? "#2f3e5a" : "#5b6d8c");                          // collar
    poly([[0.58, 0.1], [0.5, 0.2], [0.55, 0.3], [0.64, 0.14]], mended ? "#2f3e5a" : "#5b6d8c");
    ctx.beginPath(); ctx.moveTo(0.5 * w, 0.2 * h); ctx.lineTo(0.5 * w, 0.92 * h); ctx.stroke();
    ctx.strokeRect(0.29 * w, 0.5 * h, 0.15 * w, 0.14 * h); ctx.strokeRect(0.56 * w, 0.5 * h, 0.15 * w, 0.14 * h);       // pockets
    ctx.strokeStyle = "#c79a3b"; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);                                              // topstitching
    ctx.strokeRect(0.3 * w, 0.51 * h, 0.13 * w, 0.12 * h); ctx.strokeRect(0.57 * w, 0.51 * h, 0.13 * w, 0.12 * h); ctx.setLineDash([]);
    ctx.strokeStyle = "#1f1d1b"; ctx.lineWidth = 5;
    [0.28, 0.4, 0.52, 0.64, 0.76].forEach(function (y, i) {                                                              // buttons
      if (i === 2 && !mended) { ctx.strokeStyle = "#e4dccd"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0.53 * w - 6, y * h); ctx.lineTo(0.53 * w + 8, y * h + 10); ctx.stroke(); ctx.strokeStyle = "#1f1d1b"; ctx.lineWidth = 5; return; }
      ctx.fillStyle = i === 2 ? "#b88a2e" : "#c79a3b"; ctx.beginPath(); ctx.arc(0.53 * w, y * h, w * 0.018, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
    if (!mended) {
      ctx.fillStyle = "rgba(255,255,255,.22)"; [[0.6, 0.3, 0.08], [0.35, 0.75, 0.07], [0.2, 0.4, 0.05]].forEach(function (f) { ctx.beginPath(); ctx.ellipse(f[0] * w, f[1] * h, f[2] * w, f[2] * h * 1.4, 0.3, 0, Math.PI * 2); ctx.fill(); });   // fading
      ctx.fillStyle = "#1f1d1b"; ctx.beginPath(); ctx.ellipse(0.16 * w, 0.64 * h, 0.04 * w, 0.03 * h, 0.4, 0, Math.PI * 2); ctx.fill();    // elbow hole
      ctx.beginPath(); ctx.moveTo(0.33 * w, 0.56 * h); ctx.lineTo(0.4 * w, 0.6 * h); ctx.lineTo(0.35 * w, 0.62 * h); ctx.closePath(); ctx.fill();   // pocket tear
      ctx.strokeStyle = "#e4dccd"; ctx.lineWidth = 3;                                                                       // frayed cuff
      for (var f = 0; f < 9; f++) { ctx.beginPath(); ctx.moveTo((0.8 + f * 0.017) * w, 0.9 * h); ctx.lineTo((0.8 + f * 0.017 + (f % 2 ? 0.006 : -0.006)) * w, (0.93 + (f % 3) * 0.008) * h); ctx.stroke(); }
    } else {
      function sashiko(x, y, s) {
        ctx.fillStyle = "#4a5f86"; ctx.fillRect((x - s) * w, (y - s) * h * 0.8, 2 * s * w, 2 * s * h * 0.8); ctx.strokeRect((x - s) * w, (y - s) * h * 0.8, 2 * s * w, 2 * s * h * 0.8);
        ctx.save(); ctx.strokeStyle = "#f3ede2"; ctx.lineWidth = 2.5; ctx.setLineDash([7, 6]);
        for (var k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo((x - s) * w + 6, (y - s) * h * 0.8 + k * 2 * s * h * 0.8 / 5); ctx.lineTo((x + s) * w - 6, (y - s) * h * 0.8 + k * 2 * s * h * 0.8 / 5); ctx.stroke(); }
        ctx.restore();
      }
      sashiko(0.16, 0.8, 0.06);                                                                                             // elbow patch (y in 0.8·h units)
      ctx.save(); ctx.strokeStyle = "#f3ede2"; ctx.lineWidth = 3; ctx.setLineDash([5, 5]);                                  // pocket darn
      for (var d = 0; d < 6; d++) { ctx.beginPath(); ctx.moveTo(0.32 * w, (0.55 + d * 0.012) * h); ctx.lineTo(0.41 * w, (0.56 + d * 0.012) * h); ctx.stroke(); }
      ctx.restore();
      ctx.fillStyle = "#e4dccd"; ctx.fillRect(0.8 * w, 0.885 * h, 0.15 * w, 0.025 * h); ctx.strokeRect(0.8 * w, 0.885 * h, 0.15 * w, 0.025 * h);   // cuff binding
    }
    ctx.fillStyle = "#1f1d1b"; ctx.font = "500 " + Math.round(w * 0.026) + "px 'IBM Plex Mono', monospace"; ctx.textAlign = "left";
    ctx.fillText(mended ? "AFTER · SECOND SEAM 12.2026" : "BEFORE · AS IT CAME IN", 0.05 * w, 0.06 * h);
  }
  var fashion = [
    '<header class="dts-head"><b>Second Seam</b><nav><span>Shop</span><span>Mend</span><span>Sell to us</span></nav></header>',
    '<main class="dts-page">',
    '  <section class="dt dts-card" data-dt><img data-dt-media alt="Denim chore jacket after repair"></section>',
    '  <aside class="dts-info">',
    '    <p class="dts-k">Denim chore jacket · 1998 · owner no. 3</p>',
    '    <h1>Peek at<br><em>the mend.</em></h1>',
    '    <p>This is the jacket as it came in. Move over it to see it the way it leaves: four repairs, all by hand.</p>',
    '    <ol class="dts-list">' + SPOTS.map(function (s) { return '<li data-dts-spot><b>' + s.k + '</b><span>' + s.t + '</span></li>'; }).join("") + '</ol>',
    '    <p class="dts-count"><b data-dts-n>0</b> / 4 repairs found</p>',
    '    <a class="dts-cta" href="#reserve">Reserve it · £95</a>',
    '  </aside>',
    '</main>'
  ].join("\n");
  function mountFashion(host) {
    var card = host.querySelector("[data-dt]"), items = host.querySelectorAll("[data-dts-spot]"), n = host.querySelector("[data-dts-n]"), page = host.querySelector(".dts-page");
    var after = paper(800, 1000, function (c, w, h) { drawJacket(c, w, h, true); }), before = paper(800, 1000, function (c, w, h) { drawJacket(c, w, h, false); });
    card.querySelector("[data-dt-media]").src = after;
    var dt = DitherTrail.mount(card, { src: after, cover: before, mode: "reveal", touch: true, intro: 0, radius: 0.05, bg: "#e4dccd" });
    var seen = SPOTS.map(function () { return false; }), raf = 0;
    function mark(i) {
      if (seen[i]) return; seen[i] = true; items[i].classList.add("is-seen");
      var c = seen.filter(Boolean).length; n.textContent = c;
      if (c === SPOTS.length) page.classList.add("is-all");
    }
    function check() {
      raf = 0; if (!dt.amountAt) return;
      var w = card.offsetWidth, h = card.offsetHeight;
      SPOTS.forEach(function (s, i) { if (dt.amountAt(s.x * w, s.y * h) > 0.6) mark(i); });
    }
    function onMove() { if (!raf) raf = requestAnimationFrame(check); }
    global.addEventListener("mousemove", onMove); card.addEventListener("touchmove", onMove, { passive: true });
    if (reduced || card.classList.contains("dt--static")) SPOTS.forEach(function (s, i) { mark(i); });   // nothing to peek at: list it all
    global.dt = dt;
    return function () { cancelAnimationFrame(raf); global.removeEventListener("mousemove", onMove); card.removeEventListener("touchmove", onMove); dt.destroy(); };
  }

  global.DitherTrailVariants = [
    { id: "original", label: "Original", concept: "Studio hero: the cursor leaves a trail of off-white dither pixels over a full-bleed photo, fading in 1.5 s", business: "Digital studio",
      html: original, start: startOriginal },
    { id: "food", label: "Food", concept: "Scratch the wax: a scratch card in wax paper; the trail persists and uncovers the secret burger block by block, at 45 % the rest dissolves and the code is yours", business: "Patty Club — smash-burger delivery",
      html: food, start: startFood },
    { id: "fashion", label: "Fashion", concept: "Peek at the mend: an x-ray trail over a worn jacket shows it after repair, fading like the original; the four repairs tick off as you find them", business: "Second Seam — circular resale & repair",
      html: fashion, start: startFashion }
  ];
})(window);
