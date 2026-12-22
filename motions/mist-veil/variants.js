/*
 * Mist Veil — concept variants. Same engine (their mouse simulation: a 1/10-res buffer advected along noise,
 * two directional blurs, persistance^(dt·10), a grungy stamp gated by the 12/3 speed factor; the veil and the
 * line logo lose alpha by 1 − clamp(trail·strength); enter() dissolves the veil through a noise edge), new forms:
 *   original  dark sound-studio gate: a grainy veil over a fog field, a line logo, "Enter with / without sound"
 *   food      the pick-up window: no full-screen gate. A shop front with a steamed-up window; behind the glass the
 *             kitchen pass with five paper bags. You wipe the steam with the cursor (it fogs back, like the
 *             original trail) to find the bag with your order number; finding it opens the window (enter) and
 *             the receipt turns to "ready" (Patty Club)
 *   fashion   the steam press: a product page. The veil is the creased shirt, the world behind it is the same
 *             shirt pressed. The trail holds (hold .999: it blooms a little, then stays), so each pass of the iron stays pressed;
 *             tailor's chalk marks (the logo) steam away. At half the shirt pressed, the last creases dissolve
 *             and the shirt can be reserved (Second Seam)
 *
 * window.MistVeilVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  // canvas text needs the web fonts: wait for them (max 1.5 s), then mount
  function afterFonts(fonts, fn) {
    var dead = false, stop = null, fs = document.fonts;
    var ready = fs && fs.load ? Promise.race([Promise.all(fonts.map(function (f) { return fs.load(f); })), new Promise(function (r) { setTimeout(r, 1500); })]) : Promise.resolve();
    ready.catch(function () {}).then(function () { if (!dead) stop = fn(); });
    return function () { dead = true; if (stop) stop(); };
  }

  /* ---------------- ORIGINAL ---------------- */
  var original = [
    '<section class="mv" data-mv aria-label="Move the cursor to clear the mist">',
    '  <canvas class="mv-canvas"></canvas>',
    '  <div class="mv-ui">',
    '    <h1 class="mv-title"><b>HOLLOW PEAK</b><span>SOUND STUDIO</span></h1>',
    '    <div class="mv-gate">',
    '      <button type="button" class="mv-enter" data-mv-enter="sound">Enter with sound</button>',
    '      <button type="button" class="mv-quiet" data-mv-enter="quiet">Enter without sound</button>',
    '    </div>',
    '  </div>',
    '  <div class="mv-after">',
    '    <p>Scores for places that do not exist yet</p>',
    '    <button type="button" class="mv-enter" data-mv-reset>Back to the mist</button>',
    '  </div>',
    '</section>'
  ].join("\n");
  function startOriginal(host) {
    var root = host.querySelector("[data-mv]"), mist = global.mist = MistVeil.mount(root);
    root.querySelectorAll("[data-mv-enter]").forEach(function (b) { b.addEventListener("click", function () { mist.enter(b.dataset.mvEnter === "sound"); }); });
    root.querySelector("[data-mv-reset]").addEventListener("click", function () { mist.reset(); });
    return function () { mist.destroy(); };
  }

  /* ---------------- FOOD — the pick-up window ---------------- */
  var BAGS = [
    { x: 0.13, no: "#38", name: "MAYA" }, { x: 0.31, no: "#40", name: "OTTO" }, { x: 0.49, no: "#39", name: "JUNE" },
    { x: 0.67, no: "#42", name: "YOU", mine: true }, { x: 0.85, no: "#41", name: "RAF" }
  ];
  var BAG_W = 0.135, BAG_TOP = 0.42, PASS_Y = 0.84;
  function drawPass(c, w, h) {                         // behind the glass: the kitchen pass
    c.fillStyle = "#fff3df"; c.fillRect(0, 0, w, h);
    var t = Math.max(14, h / 11);                       // subway tiles
    c.strokeStyle = "rgba(29,20,16,.14)"; c.lineWidth = 1;
    for (var y = 0, r = 0; y < h; y += t / 2, r++) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke();
      for (var x = (r % 2) * t / 2; x < w; x += t) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + t / 2); c.stroke(); }
    }
    for (var i = 0; i < 3; i++) {                       // heat lamps
      var lx = w * (0.2 + i * 0.3), g = c.createRadialGradient(lx, h * 0.08, 4, lx, h * 0.5, h * 0.6);
      g.addColorStop(0, "rgba(242,183,5,.55)"); g.addColorStop(1, "rgba(242,183,5,0)");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }
    c.fillStyle = "#1d1410"; c.fillRect(0, 0, w, h * 0.07);
    for (i = 0; i < 3; i++) { c.fillStyle = "#d7261e"; c.fillRect(w * (0.2 + i * 0.3) - 22, h * 0.07, 44, 6); }
    c.fillStyle = "#8f8a86"; c.fillRect(w * 0.04, h * 0.13, w * 0.92, 4);            // ticket rail
    var R = rng(7);
    for (i = 0; i < 7; i++) {
      var tx = w * (0.07 + i * 0.13 + R() * 0.03); c.save(); c.translate(tx, h * 0.13 + 2); c.rotate((R() - 0.5) * 0.12);
      c.fillStyle = "#fff"; c.fillRect(-14, 0, 28, h * 0.12); c.fillStyle = "rgba(29,20,16,.5)";
      for (var k = 0; k < 4; k++) c.fillRect(-10, 6 + k * 7, 20 - (k % 2) * 8, 2);
      c.restore();
    }
    var pg = c.createLinearGradient(0, h * PASS_Y, 0, h);                          // the steel pass
    pg.addColorStop(0, "#d9d6d2"); pg.addColorStop(0.15, "#a8a4a0"); pg.addColorStop(1, "#77726d");
    c.fillStyle = pg; c.fillRect(0, h * PASS_Y, w, h * (1 - PASS_Y));
    BAGS.forEach(function (b) {
      var bw = w * BAG_W, bx = w * b.x - bw / 2, by = h * BAG_TOP, bh = h * PASS_Y - by;
      c.fillStyle = "rgba(29,20,16,.18)"; c.fillRect(bx + 6, by + 8, bw, bh);
      c.fillStyle = "#c99055"; c.fillRect(bx, by, bw, bh);
      c.fillStyle = "#a9733f"; c.fillRect(bx, by, bw, bh * 0.16);                  // folded top
      c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(bx + bw * 0.7, by + bh * 0.16, bw * 0.08, bh * 0.84);
      var tw = bw * 0.78, th = bh * 0.42, tx = w * b.x - tw / 2, ty = by + bh * 0.26;
      c.fillStyle = b.mine ? "#d7261e" : "#fff"; c.fillRect(tx, ty, tw, th);
      c.fillStyle = b.mine ? "#fff3df" : "#1d1410"; c.textAlign = "center"; c.textBaseline = "middle";
      c.font = "400 " + Math.round(th * 0.38) + "px 'Archivo Black', sans-serif"; c.fillText(b.no, w * b.x, ty + th * 0.36);
      c.font = "700 " + Math.round(th * 0.18) + "px 'Space Mono', monospace"; c.fillText(b.name, w * b.x, ty + th * 0.74);
      c.fillStyle = "#77726d"; c.fillRect(w * b.x - 5, ty - 3, 10, 4);              // staple
    });
  }
  function drawSteam(c, w, h) {                        // the veil: a steamed-up window
    c.fillStyle = "#e9e0d3"; c.fillRect(0, 0, w, h);
    var R = rng(3), i;
    for (i = 0; i < 40; i++) {
      var x = R() * w, y = R() * h, r = 30 + R() * 120, g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,252,246,.55)"); g.addColorStop(1, "rgba(255,252,246,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
    }
    var red = c.createRadialGradient(0, 0, 0, 0, 0, w * 0.5);                      // the neon outside, reflected
    red.addColorStop(0, "rgba(215,38,30,.18)"); red.addColorStop(1, "rgba(215,38,30,0)"); c.fillStyle = red; c.fillRect(0, 0, w, h);
    for (i = 0; i < 260; i++) {                                                    // droplets
      var dx = R() * w, dy = R() * h, dr = 0.8 + R() * 2.4;
      c.fillStyle = "rgba(120,100,85,.18)"; c.beginPath(); c.arc(dx, dy, dr, 0, 7); c.fill();
      c.fillStyle = "rgba(255,255,255,.5)"; c.beginPath(); c.arc(dx - dr * 0.3, dy - dr * 0.3, dr * 0.4, 0, 7); c.fill();
    }
    c.strokeStyle = "rgba(150,128,110,.22)"; c.lineCap = "round";                  // drips
    for (i = 0; i < 16; i++) { var sx = R() * w, sy = R() * h * 0.6; c.lineWidth = 1.5 + R() * 2; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + (R() - 0.5) * 6, sy + 30 + R() * h * 0.35); c.stroke(); }
  }
  var FINGER = {                                       // a doodle in the steam: a heart and "#42?"
    viewBox: [0, 0, 420, 200],
    paths: [
      "M60 80 C60 50 100 50 100 80 C100 50 140 50 140 80 C140 110 100 128 100 150 C100 128 60 110 60 80",
      "M196 66 L184 150 M222 66 L210 150 M172 94 L234 94 M166 124 L228 124",
      "M270 66 L250 124 L296 124 M284 92 L284 150",
      "M312 86 C316 58 360 58 356 90 C352 112 318 128 310 150 L362 150",
      "M378 82 C380 58 410 58 408 84 C406 102 390 104 390 122 M390 146 L390 148"
    ]
  };
  var food = [
    '<header class="mvf-head"><b>PATTY CLUB</b><span>Pick-up · Canal St 12</span></header>',
    '<main class="mvf-page">',
    '  <div class="mvf-front">',
    '    <div class="mvf-awning" aria-hidden="true"></div>',
    '    <p class="mvf-neon" aria-hidden="true">Pick-up</p>',
    '    <div class="mvf-frame">',
    '      <section class="mvf-glass" data-mv aria-label="A steamed-up window. Wipe it with the cursor to see the bags on the pass"></section>',
    '      <div class="mvf-sill">Wipe the glass · find your bag</div>',
    '    </div>',
    '  </div>',
    '  <aside class="mvf-receipt" aria-live="polite">',
    '    <p class="mvf-k">Your order</p>',
    '    <h1>#42</h1>',
    '    <ul><li><span>Double Smash</span><span>$10.50</span></li><li><span>Fries, salted</span><span>$3.50</span></li><li><span>Pickle shake</span><span>$4.00</span></li></ul>',
    '    <p class="mvf-status" data-mvf-status>Is it on the pass yet? Wipe the steam off the window and look for your number.</p>',
    '    <div class="mvf-stamp" aria-hidden="true">Ready</div>',
    '    <button type="button" class="mvf-btn" data-mvf-take>Hand it over</button>',
    '    <button type="button" class="mvf-ask" data-mvf-ask>Can\'t see it? Ask the counter</button>',
    '  </aside>',
    '</main>'
  ].join("\n");
  function startFood(host) { return afterFonts(["400 40px 'Archivo Black'", "700 20px 'Space Mono'"], function () { return mountFood(host); }); }
  function mountFood(host) {
    var glass = host.querySelector("[data-mv]"), page = host.querySelector(".mvf-page"), status = host.querySelector("[data-mvf-status]");
    var mine = BAGS.filter(function (b) { return b.mine; })[0];
    var rect = [mine.x - BAG_W / 2, BAG_TOP, mine.x + BAG_W / 2, PASS_Y];
    var mist = global.mist = MistVeil.mount(glass, {
      world: drawPass, veilArt: drawSteam, logo: FINGER, logoSize: 0.3, logoY: 0.24, logoWidth: 3,
      ink: "#8d7b6d", grain: 0.05, vignette: 0.12, idleSwirl: true, thickness: 0.07, strength: 8,   // a wipe, not a wisp enterDuration: reduced ? 0.05 : 1.6
    });
    var touched = 0, found = false, timer = 0;
    // count only your own wiping: the idle ghost's trail needs ~1.5 s to fog back after the first real move
    function onMove() { if (!touched) touched = performance.now(); }
    function find(how) {
      if (found) return; found = true; clearInterval(timer);
      mist.enter(false); page.classList.add("is-found");
      status.textContent = how === "ask" ? "The counter found it: bag #42, second from the right. It's ready." : "There it is: bag #42, hot on the pass. It's ready.";
    }
    function take() { page.classList.add("is-taken"); status.textContent = "Handed over. Enjoy it while it's hot. See you next Friday."; }
    glass.addEventListener("pointermove", onMove);
    timer = setInterval(function () { if (touched && performance.now() - touched > 1500 && mist.coverage(0.5, rect) > 0.22) find("wipe"); }, 120);
    host.querySelector("[data-mvf-ask]").addEventListener("click", function () { find("ask"); });
    host.querySelector("[data-mvf-take]").addEventListener("click", take);
    return function () { clearInterval(timer); glass.removeEventListener("pointermove", onMove); mist.destroy(); };
  }

  /* ---------------- FASHION — the steam press ---------------- */
  function shirtGeo(w, h) {
    var sw = Math.min(w * 0.74, h * 0.66), cx = w / 2, y0 = h * 0.2;
    return { sw: sw, cx: cx, y0: y0, box: [(cx - sw * 0.54) / w, (y0 - sw * 0.06) / h, (cx + sw * 0.54) / w, (y0 + sw * 1.06) / h] };
  }
  function drawShirt(c, w, h, creased) {
    var G = shirtGeo(w, h), sw = G.sw, cx = G.cx, y0 = G.y0, R = rng(creased ? 11 : 5), i;
    c.fillStyle = "#e4dccd"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(31,29,27,.05)"; c.lineWidth = 1;                         // linen weave
    for (i = 0; i < h; i += 3) { c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
    c.strokeStyle = "#1f1d1b"; c.lineWidth = 3; c.lineCap = "round";             // hanger
    c.beginPath(); c.arc(cx, y0 - sw * 0.16, sw * 0.04, Math.PI, Math.PI * 2.3); c.stroke();
    c.beginPath(); c.moveTo(cx, y0 - sw * 0.12); c.lineTo(cx - sw * 0.33, y0 + sw * 0.02); c.lineTo(cx + sw * 0.33, y0 + sw * 0.02); c.closePath(); c.stroke();
    function P(x, y) { return [cx + x * sw, y0 + y * sw]; }
    var half = [[-0.1, -0.04], [-0.34, 0.02], [-0.53, 0.64], [-0.41, 0.68], [-0.3, 0.32], [-0.31, 1.02]];
    var pts = half.map(function (p) { return P(p[0], p[1] + (creased && p[1] > 0.9 ? 0.02 : 0)); });
    var right = half.slice().reverse().map(function (p) { return P(-p[0], p[1] + (creased && p[1] > 0.9 ? -0.015 : 0)); });
    var outline = pts.concat(right).concat([P(0, 0.06)]);
    c.beginPath(); outline.forEach(function (p, k) { if (k) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath();
    c.fillStyle = "#b5532f"; c.fill(); c.lineWidth = 2; c.strokeStyle = "#1f1d1b"; c.stroke();
    c.save(); c.clip();
    if (creased) {
      c.fillStyle = "rgba(60,30,20,.16)"; c.fillRect(0, 0, w, h);
      for (i = 0; i < 46; i++) {                                                   // crumples: a dark fold with a light ridge
        var x = cx + (R() - 0.5) * sw * 1.05, y = y0 + R() * sw * 1.02, l = sw * (0.06 + R() * 0.2), a = (R() - 0.5) * 1.4 + (R() < 0.5 ? 0 : Math.PI / 2);
        var mx = x + Math.cos(a) * l * 0.5 + (R() - 0.5) * 12, my = y + Math.sin(a) * l * 0.5 + (R() - 0.5) * 12;
        c.lineWidth = 2 + R() * 3; c.strokeStyle = "rgba(40,18,10,.35)";
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
        c.lineWidth = 1.5; c.strokeStyle = "rgba(255,226,200,.28)";
        c.beginPath(); c.moveTo(x + 3, y - 3); c.quadraticCurveTo(mx + 3, my - 3, x + Math.cos(a) * l + 3, y + Math.sin(a) * l - 3); c.stroke();
      }
    } else {
      c.strokeStyle = "rgba(255,226,200,.35)"; c.lineWidth = 2;                   // pressed: crisp sleeve creases only
      [[-0.44, 0.1, -0.47, 0.6], [0.44, 0.1, 0.47, 0.6]].forEach(function (s) { var a = P(s[0], s[1]), b = P(s[2], s[3]); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); });
      var sh = c.createLinearGradient(cx - sw * 0.5, 0, cx + sw * 0.5, 0);
      sh.addColorStop(0, "rgba(0,0,0,.08)"); sh.addColorStop(0.5, "rgba(255,255,255,.08)"); sh.addColorStop(1, "rgba(0,0,0,.1)");
      c.fillStyle = sh; c.fillRect(0, 0, w, h);
    }
    c.restore();
    c.strokeStyle = "#1f1d1b"; c.lineWidth = 1.5; c.fillStyle = "#9c4527";       // collar, placket, pockets, buttons
    [[[-0.1, -0.04], [-0.02, 0.14], [0, 0.06]], [[0.1, -0.04], [0.02, 0.14], [0, 0.06]]].forEach(function (t) {
      c.beginPath(); t.forEach(function (p, k) { var q = P(p[0], p[1]); if (k) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath(); c.fill(); c.stroke();
    });
    var a = P(0, 0.1), b = P(0, 1.02); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
    [-1, 1].forEach(function (s) {
      var p = P(s * 0.17 - 0.075, 0.26); c.strokeRect(p[0], p[1], sw * 0.15, sw * 0.17);
      c.beginPath(); c.moveTo(p[0], p[1] + sw * 0.05); c.lineTo(p[0] + sw * 0.15, p[1] + sw * 0.05); c.stroke();
    });
    for (i = 0; i < 6; i++) { var q = P(0.025, 0.2 + i * 0.15); c.fillStyle = "#e4dccd"; c.beginPath(); c.arc(q[0], q[1], Math.max(2.5, sw * 0.014), 0, 7); c.fill(); c.stroke(); }
  }
  var CHALK = {                                        // tailor's chalk: "press" arrows, a fold line and a cross
    viewBox: [0, 0, 400, 400],
    paths: [
      "M90 120 L90 150 M90 170 L90 200 M90 220 L90 250 M90 270 L90 300",
      "M310 120 L310 150 M310 170 L310 200 M310 220 L310 250 M310 270 L310 300",
      "M150 330 L250 330 M235 318 L250 330 L235 342",
      "M250 230 L280 260 M280 230 L250 260",
      "M140 90 C170 70 230 70 260 90"
    ]
  };
  var fashion = [
    '<header class="mvs-head"><b>Second Seam</b><nav><span>Shop</span><span>Mend</span><span>Bag (0)</span></nav></header>',
    '<main class="mvs-page">',
    '  <div class="mvs-shot">',
    '    <section class="mvs-press" data-mv aria-label="A creased linen shirt. Move the cursor over it to steam out the creases"></section>',
    '    <svg class="mvs-iron" viewBox="0 0 64 40" aria-hidden="true"><path d="M4 32 C6 14 22 6 44 6 L60 6 L60 32 Z" fill="#1f1d1b"/><path d="M20 6 C22 -2 46 -2 48 6" fill="none" stroke="#1f1d1b" stroke-width="4"/><circle cx="16" cy="36" r="2" fill="#b5532f"/><circle cx="30" cy="36" r="2" fill="#b5532f"/><circle cx="44" cy="36" r="2" fill="#b5532f"/></svg>',
    '  </div>',
    '  <aside class="mvs-info">',
    '    <p class="mvs-k">Linen overshirt · 1998 · third owner</p>',
    '    <h1>Pressed by hand<br>before it ships.</h1>',
    '    <p>Every piece leaves the studio steamed and checked. Glide the steam over the shirt: the creases stay wherever you haven\'t been.</p>',
    '    <div class="mvs-meter"><span>Creases out</span><b data-mvs-pct>0%</b><i><em data-mvs-bar></em></i></div>',
    '    <div class="mvs-done" aria-live="polite"><p class="mvs-k" data-mvs-note>Steamed, checked</p><div class="mvs-buy"><span>£68</span><button type="button" class="mvs-btn" data-mvs-reserve>Reserve it</button></div></div>',
    '    <div class="mvs-row"><button type="button" class="mvs-quiet" data-mvs-auto>Press it for me</button><button type="button" class="mvs-quiet" data-mvs-again>Crumple it again</button></div>',
    '  </aside>',
    '</main>'
  ].join("\n");
  function startFashion(host) { return afterFonts(["400 20px 'Instrument Serif'", "500 20px 'IBM Plex Mono'"], function () { return mountFashion(host); }); }
  function mountFashion(host) {
    var press = host.querySelector("[data-mv]"), page = host.querySelector(".mvs-page"), shot = host.querySelector(".mvs-shot"), iron = host.querySelector(".mvs-iron");
    var pct = host.querySelector("[data-mvs-pct]"), bar = host.querySelector("[data-mvs-bar]"), note = host.querySelector("[data-mvs-note]");
    var opts = {
      world: function (c, w, h) { drawShirt(c, w, h, false); }, veilArt: function (c, w, h) { drawShirt(c, w, h, true); },
      logo: CHALK, logoSize: 0.5, logoY: 0.5, logoWidth: 2.2, ink: "#f4efe6", grain: 0.04, vignette: 0.1,
      hold: 0.999, noiseIntensity: 2, thickness: 0.055, strength: 6, idleSwirl: false,   // pressed stays pressed enterDuration: reduced ? 0.05 : 1.4
    };
    var mist = global.mist = MistVeil.mount(press, opts), done = false;
    function finish(auto) {
      if (done) return; done = true; mist.enter(false); page.classList.add("is-pressed");
      pct.textContent = "100%"; bar.style.transform = "scaleX(1)";
      note.textContent = auto ? "Steamed by Ana, checked, ready to ship" : "You did the hard part. Checked, ready to ship";
    }
    var timer = setInterval(function () {
      if (done) return;
      var g = shirtGeo(press.offsetWidth, press.offsetHeight), v = mist.coverage(0.6, g.box), p = Math.min(v / 0.45, 1);
      pct.textContent = Math.round(p * 100) + "%"; bar.style.transform = "scaleX(" + p.toFixed(3) + ")";
      if (p >= 1) finish(false);
    }, 150);
    function onMove(e) {
      if (e.pointerType === "touch") { iron.style.opacity = 0; return; }
      var r = shot.getBoundingClientRect();
      iron.style.opacity = 1; iron.style.transform = "translate(" + (e.clientX - r.left - 30) + "px," + (e.clientY - r.top - 34) + "px)";
    }
    function onLeave() { iron.style.opacity = 0; }
    press.addEventListener("pointermove", onMove); press.addEventListener("pointerleave", onLeave);
    host.querySelector("[data-mvs-auto]").addEventListener("click", function () { finish(true); });
    host.querySelector("[data-mvs-again]").addEventListener("click", function () {
      // the trail buffer is the pressing: a fresh mount gives a freshly creased shirt
      mist.destroy(); mist = global.mist = MistVeil.mount(press, opts); done = false;
      page.classList.remove("is-pressed"); pct.textContent = "0%"; bar.style.transform = "scaleX(0)";
    });
    host.querySelector("[data-mvs-reserve]").addEventListener("click", function (e) { e.currentTarget.textContent = "Reserved for 24 h"; e.currentTarget.disabled = true; });
    return function () { clearInterval(timer); press.removeEventListener("pointermove", onMove); press.removeEventListener("pointerleave", onLeave); mist.destroy(); };
  }

  global.MistVeilVariants = [
    { id: "original", label: "Original", concept: "Sound-studio gate: a smoky cursor trail eats holes in a dark grainy veil and a line logo; Enter dissolves the veil", business: "Sound studio",
      html: original, start: startOriginal },
    { id: "food", label: "Food", concept: "The pick-up window: wipe the steamed-up shop window (it fogs back) to find your bag on the pass; finding it opens the window and marks the order ready", business: "Patty Club — smash-burger delivery",
      html: food, start: startFood },
    { id: "fashion", label: "Fashion", concept: "The steam press: the trail irons a creased shirt and stays pressed; chalk marks steam away, at half pressed the rest dissolves and it can be reserved", business: "Second Seam — circular resale & repair",
      html: fashion, start: startFashion }
  ];
})(window);
