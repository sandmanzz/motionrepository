/*
 * Dither Trail — concept variants. Same engine (a cursor velocity field: every move adds exp(−d²/r²)·Δ·.04,
 * drawn as 16 px cells split into 4×4 blocks that light in the fixed "LL" order; the intro dither dissolve),
 * new forms:
 *   original  studio hero: a full-bleed photo, the cursor leaves a trail of off-white pixels that fades in 1.5 s
 *   food      scratch the wax: no hero. A sheet of printed greaseproof paper fills the right half of the page. The
 *             trail does not fade (persist) and it uncovers instead of painting (mode "reveal"): your strokes rub the paper away block by block and show this week's secret burger. A meter counts the
 *             share uncovered; at 45 % the rest dissolves with the intro dither and the club code is yours
 *             (Patty Club)
 *   fashion   peek at the mend: a product page. The trail is an x-ray: over the worn jacket (a hole, a torn
 *             pocket, a lost button, a frayed hem) it shows the same jacket after our repairs, and the
 *             peek fades like the original trail. The four repairs in the list tick off as you uncover them; seen all four, it stays
 *             mended and the reserve button appears (Second Seam)
 *
 * All pictures are photos in assets/. Each pair (wax-paper / secret-burger, jacket-before / jacket-after) has one size,
 * so the trail swaps like for like.
 *
 * window.DitherTrailVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* both pictures of a pair are ready before the effect starts (at most 3 s): the canvas never shows an empty frame */
  function whenLoaded(urls, fn) {
    var dead = false, stop = null, timer = 0;
    var loaded = Promise.all(urls.map(function (u) { var im = new Image(); im.src = u; return im.decode().catch(function () {}); }));
    Promise.race([loaded, new Promise(function (r) { timer = setTimeout(r, 3000); })]).then(function () { clearTimeout(timer); if (!dead) stop = fn(); });
    return function () { dead = true; clearTimeout(timer); if (stop) stop(); };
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
  var WAX = "assets/wax-paper.webp", SECRET = "assets/secret-burger.webp";
  var food = [
    '<main class="dtf-page">',
    '  <header class="dtf-head"><b>Patty Club</b><span>Secret drop · week 51</span></header>',
    '  <div class="dtf-side">',
    '    <div class="dtf-copy" data-dtf-copy><p class="dtf-k">Members only</p><h1>Rub the<br>wax off.</h1><p>Something new is wrapped up for Friday. Scratch the paper with your cursor (or a finger) to see what it is.</p>',
    '      <div class="dtf-meter"><i data-dtf-bar></i></div><p class="dtf-pct"><b data-dtf-pct>0%</b> unwrapped · 45% opens it</p></div>',
    '    <div class="dtf-won" data-dtf-won inert><p class="dtf-k">Unlocked</p><h2>Hot Honey<br>Smash</h2><p>Friday only. Use the code at checkout for half off your first box.</p><p class="dtf-code"><code>CLUB-50</code><a href="#order">Pre-order Friday</a></p><button type="button" class="dtf-again" data-dtf-again>Wrap it up again</button></div>',
    '  </div>',
    '  <section class="dt dtf-card" data-dt style="background-image:url(' + WAX + ')"><img data-dt-media src="' + SECRET + '" alt="This week\'s secret burger: the Hot Honey Smash"></section>',
    '</main>'
  ].join("\n");
  function startFood(host) { return whenLoaded([WAX, SECRET], function () { return mountFood(host); }); }
  function mountFood(host) {
    var page = host.querySelector(".dtf-page"), card = host.querySelector("[data-dt]"), bar = host.querySelector("[data-dtf-bar]"), pct = host.querySelector("[data-dtf-pct]"), won = host.querySelector("[data-dtf-won]"), copy = host.querySelector("[data-dtf-copy]"), again = host.querySelector("[data-dtf-again]");
    var dt = null, done = false, raf = 0;
    function wrap() {
      if (dt) dt.destroy();
      done = false; won.inert = true; copy.inert = false; page.classList.remove("is-won"); show(0);
      global.dt = dt = DitherTrail.mount(card, { src: SECRET, cover: WAX, mode: "reveal", persist: true, touch: true, intro: 0, radius: 0.06, bg: "#efe7d6" });
    }
    function show(c) { pct.textContent = Math.round(c * 100) + "%"; bar.style.transform = "scaleX(" + Math.min(1, c / 0.45) + ")"; }
    function finish() { if (done) return; done = true; if (dt.clear) dt.clear(1.2); show(1); page.classList.add("is-won"); won.inert = false; copy.inert = true; }
    function check() {
      raf = 0; if (done || !dt.coverage) return;
      var c = dt.coverage(1);
      show(c); if (c >= 0.45) finish();
    }
    function onMove() { if (!raf) raf = requestAnimationFrame(check); }
    global.addEventListener("mousemove", onMove); card.addEventListener("touchmove", onMove, { passive: true }); again.addEventListener("click", wrap);
    wrap();
    if (reduced || card.classList.contains("dt--static")) { again.hidden = true; finish(); }   // nothing to scratch: it lies there unwrapped
    return function () { cancelAnimationFrame(raf); global.removeEventListener("mousemove", onMove); card.removeEventListener("touchmove", onMove); again.removeEventListener("click", wrap); dt.destroy(); };
  }

  /* ---------------- FASHION — peek at the mend ---------------- */
  var BEFORE = "assets/jacket-before.webp", AFTER = "assets/jacket-after.webp";
  /* the repairs in card fractions, and where the number stands (dx, dy in px from the repair) */
  var SPOTS = [
    { x: 0.137, y: 0.555, dx: 0, dy: -58, k: "Left elbow", t: "Worn through. Sashiko patch in indigo cotton." },
    { x: 0.685, y: 0.680, dx: 62, dy: 0, k: "Hand pocket", t: "Torn open. Sewn back on and bar-tacked." },
    { x: 0.499, y: 0.498, dx: -58, dy: 0, k: "Third button", t: "Lost. Replaced with a 1990s brass shank." },
    { x: 0.395, y: 0.888, dx: 0, dy: -54, k: "Hem", t: "Frayed. Re-bound with selvedge tape." }
  ];
  var fashion = [
    '<main class="dts-page">',
    '  <header class="dts-head"><b>Second Seam</b><nav><span>Shop</span><span>Mend</span><span>Sell to us</span></nav></header>',
    '  <section class="dt dts-card" data-dt style="background-image:url(' + BEFORE + ')"><img data-dt-media src="' + AFTER + '" alt="Denim chore jacket after repair">' +
      SPOTS.map(function (s, i) {
        return '<span class="dts-pin" data-dts-pin aria-hidden="true" style="left:' + s.x * 100 + '%;top:' + s.y * 100 + '%"><i style="width:' + Math.hypot(s.dx, s.dy) + 'px;transform:rotate(' + Math.atan2(s.dy, s.dx) * 180 / Math.PI + 'deg)"></i><b style="translate:' + s.dx + 'px ' + s.dy + 'px">' + (i + 1) + '</b></span>';
      }).join("") + '</section>',
    '  <aside class="dts-info">',
    '    <p class="dts-k">Denim chore jacket · 1998 · owner no. 3</p>',
    '    <h1>Peek at<br><em>the mend.</em></h1>',
    '    <p>This is the jacket as it came in. Move over it to see it the way it leaves: four repairs, all by hand.</p>',
    '    <div class="dts-buy"><span class="dts-count"><b data-dts-n>0</b> / 4 repairs found</span><button type="button" class="dts-again" data-dts-again>See it worn again</button><a class="dts-cta" href="#reserve">Reserve it · £95</a></div>',
    '    <ol class="dts-list">' + SPOTS.map(function (s) { return '<li data-dts-spot><b>' + s.k + '</b><span>' + s.t + '</span></li>'; }).join("") + '</ol>',
    '  </aside>',
    '</main>'
  ].join("\n");
  function startFashion(host) { return whenLoaded([BEFORE, AFTER], function () { return mountFashion(host); }); }
  function mountFashion(host) {
    var card = host.querySelector("[data-dt]"), items = host.querySelectorAll("[data-dts-spot]"), pins = host.querySelectorAll("[data-dts-pin]"), n = host.querySelector("[data-dts-n]"), page = host.querySelector(".dts-page");
    var dt = null, seen = [], raf = 0, endT = 0, again = host.querySelector("[data-dts-again]");
    function begin() {
      if (dt) dt.destroy();
      seen = SPOTS.map(function (s, i) { items[i].classList.remove("is-seen"); pins[i].classList.remove("is-seen"); return false; });
      n.textContent = 0; page.classList.remove("is-all");
      global.dt = dt = DitherTrail.mount(card, { src: AFTER, cover: BEFORE, mode: "reveal", touch: true, intro: 0, radius: 0.05, bg: "#e4dccd" });
    }
    function mark(i) {
      if (seen[i]) return; seen[i] = true; items[i].classList.add("is-seen"); pins[i].classList.add("is-seen");
      var c = seen.filter(Boolean).length; n.textContent = c;
      if (c === SPOTS.length) { page.classList.add("is-all"); endT = setTimeout(function () { if (dt.clear) dt.clear(1.4); }, 700); }   // all found: it stays mended
    }
    function check() {
      raf = 0; if (!dt.amountAt) return;
      var w = card.offsetWidth, h = card.offsetHeight;
      SPOTS.forEach(function (s, i) { if (dt.amountAt(s.x * w, s.y * h) > 0.6) mark(i); });
    }
    function onMove() { if (!raf) raf = requestAnimationFrame(check); }
    global.addEventListener("mousemove", onMove); card.addEventListener("touchmove", onMove, { passive: true }); again.addEventListener("click", begin);
    begin();
    if (reduced || card.classList.contains("dt--static")) { again.remove(); SPOTS.forEach(function (s, i) { mark(i); }); }   // nothing to peek at: list it all
    return function () { cancelAnimationFrame(raf); clearTimeout(endT); global.removeEventListener("mousemove", onMove); card.removeEventListener("touchmove", onMove); again.removeEventListener("click", begin); dt.destroy(); };
  }

  global.DitherTrailVariants = [
    { id: "original", label: "Original", concept: "Studio hero: the cursor leaves a trail of off-white dither pixels over a full-bleed photo, fading in 1.5 s", business: "Digital studio",
      html: original, start: startOriginal },
    { id: "food", label: "Food", concept: "Scratch the wax: a sheet of printed greaseproof paper; the trail persists and uncovers the secret burger block by block, at 45 % the rest dissolves and the code is yours", business: "Patty Club — smash-burger delivery",
      html: food, start: startFood },
    { id: "fashion", label: "Fashion", concept: "Peek at the mend: an x-ray trail over a worn jacket shows it after repair, fading like the original; the four repairs tick off as you find them", business: "Second Seam — circular resale & repair",
      html: fashion, start: startFashion }
  ];
})(window);
