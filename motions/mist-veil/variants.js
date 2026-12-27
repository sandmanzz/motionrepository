/*
 * Mist Veil — concept variants. Same engine (their mouse simulation: a 1/10-res buffer advected along noise,
 * two directional blurs, persistance^(dt·10), a grungy stamp gated by the 12/3 speed factor; the veil and the
 * line logo lose alpha by 1 − clamp(trail·strength); enter() dissolves the veil through a noise edge), new forms:
 *   original  dark sound-studio gate: a grainy veil over a fog field, a line logo, "Enter with / without sound"
 *   food      the pick-up window: no full-screen gate. A shop window at night, steamed up; behind the glass the
 *             kitchen pass (a photo) with four paper bags. You wipe the steam with the cursor (it fogs back, like
 *             the original trail) to find the bag with your order number; finding it opens the window (enter) and
 *             the receipt under the heat lamp turns to "ready" (Patty Club)
 *   fashion   the steam press: a product page. The veil is a photo of the creased shirt, the world behind it the
 *             same shirt pressed (a registered pair). The trail holds (hold .999: it blooms a little, then stays),
 *             so each pass of the iron stays pressed; tailor's chalk marks (the logo) steam away. At half the
 *             shirt pressed, the last creases dissolve and the shirt can be reserved (Second Seam)
 *
 * window.MistVeilVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function picture(src) { var i = new Image(); i.src = "assets/" + src + ".webp"; return i; }
  function has(im) { return im.complete && im.naturalWidth > 0; }
  // the painters need the photos and the web fonts: wait for them (max 2.5 s), then mount; a late photo repaints
  function ready(host, fonts, pics, mountIt) {
    var dead = false, api = null, fs = document.fonts, late = false;
    var all = pics.map(function (im) { return im.decode().catch(function () {}).then(function () { if (late && api) api.redraw(); }); })
      .concat(fs && fs.load ? fonts.map(function (f) { return fs.load(f).catch(function () {}); }) : []);
    Promise.race([Promise.all(all), new Promise(function (r) { setTimeout(r, 2500); })]).then(function () {
      if (dead) return;
      api = mountIt(host, pics); late = true; host.querySelector("main").classList.add("is-ready");
    });
    return function () { dead = true; if (api) api.stop(); };
  }
  // a very soft copy of a drawing: down to a few pixels and back up (canvas filters are missing in Safari)
  function soft(src, w, h, small) {
    var a = document.createElement("canvas"), b = document.createElement("canvas"), g;
    a.width = small * 4; a.height = Math.max(2, Math.round(small * 4 * h / w)); g = a.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, a.width, a.height);
    b.width = small; b.height = Math.max(2, Math.round(small * h / w)); g = b.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(a, 0, 0, b.width, b.height);
    return b;
  }
  function sheet(w, h, draw) { var cv = document.createElement("canvas"); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); draw(cv.getContext("2d"), cv.width, cv.height); return cv; }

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
  // the photo assets/pass.webp, in shares of its size: the glass opening and the face of each bag
  var PASS = { w: 1900, h: 1074, glass: [0.054, 0.045, 0.947, 0.925] };
  var BAGS = [
    { x: 0.229, no: "#38", name: "MAYA", tilt: 0.02 }, { x: 0.41, no: "#40", name: "OTTO", tilt: -0.015 },
    { x: 0.592, no: "#42", name: "YOU", mine: true, tilt: 0.015 }, { x: 0.786, no: "#41", name: "RAF", tilt: -0.02 }
  ];
  // the photo covers the window. Wide: its right frame meets the wall. Narrow: your bag sits in the middle
  function passBox(w, h) {
    var s = Math.max(w / PASS.w, h / PASS.h), pw = PASS.w * s, ph = PASS.h * s;
    return { x: w < 640 ? Math.max(w - pw, Math.min(0, w / 2 - pw * 0.6)) : w - pw, y: h - ph, w: pw, h: ph };
  }
  function drawPass(c, w, h, photo) {                  // behind the glass: the kitchen pass, a ticket on every bag
    var B = passBox(w, h);
    c.fillStyle = "#17110e"; c.fillRect(0, 0, w, h);
    if (!has(photo)) return;
    c.imageSmoothingQuality = "high"; c.drawImage(photo, B.x, B.y, B.w, B.h);
    BAGS.forEach(function (b) {
      var tw = B.w * 0.078, th = tw * 1.22, cx = B.x + B.w * b.x, cy = B.y + B.h * 0.635;
      c.save(); c.translate(cx, cy); c.rotate(b.tilt);
      c.shadowColor = "rgba(40,14,4,.55)"; c.shadowBlur = tw * 0.09; c.shadowOffsetX = tw * 0.03; c.shadowOffsetY = tw * 0.05;
      c.fillStyle = "#f3e6d2"; c.fillRect(-tw / 2, -th / 2, tw, th); c.shadowColor = "transparent";
      c.beginPath(); c.rect(-tw / 2, -th / 2, tw, th); c.clip();
      c.globalCompositeOperation = "soft-light"; c.globalAlpha = 0.55;                      // the folds of the bag under it
      c.drawImage(photo, B.x - cx, B.y - cy, B.w, B.h);
      c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
      var g = c.createLinearGradient(0, -th / 2, 0, th / 2); g.addColorStop(0, "rgba(255,150,90,.28)"); g.addColorStop(1, "rgba(70,30,10,.16)");
      c.fillStyle = g; c.fillRect(-tw / 2, -th / 2, tw, th);
      var ink = b.mine ? "#b51a13" : "#2b1610"; c.fillStyle = ink; c.textAlign = "center"; c.textBaseline = "alphabetic";
      c.font = "700 " + (tw * 0.1).toFixed(1) + "px 'Space Mono', monospace"; c.fillText("PICK-UP", 0, -th * 0.3);
      c.font = "400 " + (tw * 0.36).toFixed(1) + "px 'Archivo Black', sans-serif"; c.fillText(b.no, 0, th * 0.08);
      c.fillRect(-tw * 0.38, th * 0.17, tw * 0.76, Math.max(1, tw * 0.012));
      c.font = "700 " + (tw * 0.14).toFixed(1) + "px 'Space Mono', monospace"; c.fillText(b.name, 0, th * 0.35);
      c.fillStyle = "rgba(60,48,40,.8)"; c.fillRect(-tw * 0.07, -th * 0.46, tw * 0.14, Math.max(1.5, tw * 0.02));     // staple
      c.restore();
    });
  }
  function drawSteam(c, w, h, photo) {                 // the veil: the same window, steamed up inside its frame
    var B = passBox(w, h), G = PASS.glass, R = rng(3), i;
    var gx = B.x + B.w * G[0], gy = B.y + B.h * G[1], gw = B.w * (G[2] - G[0]), gh = B.h * (G[3] - G[1]);
    var clear = sheet(w, h, function (g) { drawPass(g, w, h, photo); });
    c.drawImage(clear, 0, 0, w, h);
    c.save(); c.beginPath(); c.rect(gx, gy, gw, gh); c.clip();
    c.imageSmoothingQuality = "high"; c.drawImage(soft(clear, w, h, 14), 0, 0, w, h);
    c.fillStyle = "rgba(226,208,188,.6)"; c.fillRect(gx, gy, gw, gh);
    var g = c.createLinearGradient(0, gy, 0, gy + gh); g.addColorStop(0, "rgba(255,246,232,.05)"); g.addColorStop(1, "rgba(255,246,232,.3)"); c.fillStyle = g; c.fillRect(gx, gy, gw, gh);
    function see(alpha, path) {                        // let the clear glass through a painted shape
      var m = sheet(w, h, function (k) { path(k); k.globalCompositeOperation = "source-in"; k.drawImage(clear, 0, 0); });
      c.globalAlpha = alpha; c.drawImage(m, 0, 0); c.globalAlpha = 1;
    }
    see(0.34, function (k) {                           // drips: thin clear tracks, a bead at the end
      k.lineCap = "round"; k.strokeStyle = k.fillStyle = "#fff";
      for (i = 0; i < 26; i++) {
        var x = gx + R() * gw, y = gy + R() * gh * 0.7, l = gh * (0.08 + R() * 0.3), lw = 1.2 + R() * 2.2;
        k.lineWidth = lw; k.beginPath(); k.moveTo(x, y); k.bezierCurveTo(x + (R() - 0.5) * 5, y + l * 0.3, x + (R() - 0.5) * 7, y + l * 0.7, x + (R() - 0.5) * 3, y + l); k.stroke();
        k.beginPath(); k.ellipse(x, y + l, lw * 1.1, lw * 1.7, 0, 0, 7); k.fill();
      }
    });
    see(0.62, function (k) {                           // written with a finger
      var s = Math.min(w * 0.6, 440, h * 0.62) / FINGER.w, cx = w < 640 ? w / 2 : gx + Math.max(-gx, 0) + (gx + gw - Math.max(gx, 0)) / 2;
      k.translate(cx - FINGER.w * s / 2, gy + gh * 0.13); k.scale(s, s);
      k.strokeStyle = "#fff"; k.lineWidth = 11; k.lineCap = k.lineJoin = "round";
      FINGER.paths.forEach(function (d) { k.stroke(new Path2D(d)); });
    });
    var n = Math.round(gw * gh / 420);
    for (i = 0; i < n; i++) {                          // condensation: fine beads, lit from above
      var dx = gx + R() * gw, dy = gy + R() * gh, dr = 0.5 + R() * R() * 1.9;
      c.fillStyle = "rgba(70,45,30,.13)"; c.beginPath(); c.arc(dx, dy + dr * 0.35, dr, 0, 7); c.fill();
      c.fillStyle = "rgba(255,252,246,.42)"; c.beginPath(); c.arc(dx - dr * 0.2, dy - dr * 0.3, dr * 0.5, 0, 7); c.fill();
    }
    c.restore();
  }
  var FINGER = {                                       // written in the steam: a heart and "#42?"
    w: 420,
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
    '    <section class="mvf-glass" data-mv aria-label="A steamed-up window. Wipe it with the cursor to see the bags on the pass"></section>',
    '    <p class="mvf-sill">Wipe the glass · find your bag</p>',
    '  </div>',
    '  <div class="mvf-wall">',
    '    <img class="mvf-lamp" src="assets/prop-lamp.webp" alt="" width="419" height="407">',
    '    <aside class="mvf-receipt" aria-live="polite">',
    '      <p class="mvf-k">Your order</p>',
    '      <h1>#42</h1>',
    '      <ul><li><span>Double Smash</span><span>$10.50</span></li><li><span>Fries, salted</span><span>$3.50</span></li><li><span>Pickle shake</span><span>$4.00</span></li></ul>',
    '      <p class="mvf-status" data-mvf-status>Is it on the pass yet? Wipe the steam off the window and look for your number.</p>',
    '      <div class="mvf-stamp" aria-hidden="true">Ready</div>',
    '      <button type="button" class="mvf-btn" data-mvf-take>Hand it over</button>',
    '      <button type="button" class="mvf-ask" data-mvf-ask>Can\'t see it? Ask the counter</button>',
    '      <button type="button" class="mvf-ask mvf-again" data-mvf-again>Start over</button>',
    '    </aside>',
    '  </div>',
    '</main>'
  ].join("\n");
  function startFood(host) { return ready(host, ["400 40px 'Archivo Black'", "700 20px 'Space Mono'"], [picture("pass"), picture("prop-lamp")], mountFood); }
  function mountFood(host, pics) {
    var glass = host.querySelector("[data-mv]"), page = host.querySelector(".mvf-page"), status = host.querySelector("[data-mvf-status]");
    var mine = BAGS.filter(function (b) { return b.mine; })[0], rect = [0, 0, 1, 1];
    var mist = global.mist = MistVeil.mount(glass, {
      world: function (c, w, h) {
        var B = passBox(w, h), x = B.x + B.w * mine.x;   // your bag, in shares of the window: what the wipe has to clear
        rect = [(x - B.w * 0.06) / w, (B.y + B.h * 0.5) / h, (x + B.w * 0.06) / w, (B.y + B.h * 0.78) / h];
        drawPass(c, w, h, pics[0]);
      },
      veilArt: function (c, w, h) { drawSteam(c, w, h, pics[0]); },
      logo: { viewBox: [0, 0, 1, 1], paths: [] },      // the finger writing is part of the steam
      grain: 0.03, vignette: 0.1, idleSwirl: true, thickness: 0.07, strength: 8,   // a wipe, not a wisp
      enterDuration: reduced ? 0.05 : 1.6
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
    var ask = status.textContent;
    function watch() { timer = setInterval(function () { if (touched && performance.now() - touched > 1500 && mist.coverage(0.5, rect) > 0.3) find("wipe"); }, 120); }
    function again() { found = false; touched = 0; mist.reset(); page.classList.remove("is-found", "is-taken"); status.textContent = ask; watch(); }
    glass.addEventListener("pointermove", onMove); watch();
    host.querySelector("[data-mvf-again]").addEventListener("click", again);
    host.querySelector("[data-mvf-ask]").addEventListener("click", function () { find("ask"); });
    host.querySelector("[data-mvf-take]").addEventListener("click", take);
    return { redraw: function () { mist.redraw(); }, stop: function () { clearInterval(timer); glass.removeEventListener("pointermove", onMove); mist.destroy(); } };
  }

  /* ---------------- FASHION — the steam press ---------------- */
  function shirtBox(w, h) {                            // the shirt in the press area, room for the rail and the hem
    var top = w < 640 ? 56 : Math.max(64, h * 0.1), sh = Math.min(h - top - h * 0.05, w * 0.86 / 0.7415), sw = sh * 0.7415;
    return { x: (w - sw) / 2, y: top, w: sw, h: sh };
  }
  function drawShirt(c, w, h, photo, rod) {
    var B = shirtBox(w, h), g = c.createRadialGradient(w * 0.3, h * 0.2, 0, w * 0.45, h * 0.5, Math.max(w, h) * 0.85);
    g.addColorStop(0, "#e9e2d5"); g.addColorStop(1, "#cfc4b0"); c.fillStyle = g; c.fillRect(0, 0, w, h);          // the studio wall
    if (has(rod)) {                                                                                                // the rail: a photographed bronze rod
      var rh = Math.max(9, B.w * 0.022), rw = rh * rod.naturalWidth / rod.naturalHeight, ry = B.y + 2;
      c.save(); c.shadowColor = "rgba(60,40,20,.34)"; c.shadowBlur = rh * 1.6; c.shadowOffsetX = rh * 0.4; c.shadowOffsetY = rh * 1.7; c.fillRect(-20, ry + 1, w + 40, rh - 2); c.restore();
      for (var x = 0; x < w; x += rw - 1) c.drawImage(rod, x, ry, rw, rh);
    }
    if (!has(photo)) return;
    var pad = B.w * 0.25, W = B.w + pad * 2, H = B.h + pad * 2;                                                    // its shadow, to the lower right
    var cast = sheet(W / 2, H / 2, function (k, kw, kh) {
      k.scale(0.5, 0.5); k.drawImage(photo, pad, pad, B.w, B.h); k.setTransform(1, 0, 0, 1, 0, 0);
      k.globalCompositeOperation = "source-in"; k.fillStyle = "#4a3a2a"; k.fillRect(0, 0, kw, kh);
    });
    c.imageSmoothingQuality = "high";
    c.globalAlpha = 0.42; c.drawImage(soft(cast, W, H, 44), B.x - pad + B.w * 0.035, B.y - pad + B.w * 0.045, W, H); c.globalAlpha = 1;
    c.drawImage(photo, B.x, B.y, B.w, B.h);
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
    '    <img class="mvs-iron" src="assets/iron.webp" alt="" width="420" height="273">',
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
  function startFashion(host) { return ready(host, ["400 20px 'Instrument Serif'", "500 20px 'IBM Plex Mono'"], [picture("shirt-creased"), picture("shirt-pressed"), picture("iron"), picture("rod")], mountFashion); }
  function mountFashion(host, pics) {
    var press = host.querySelector("[data-mv]"), page = host.querySelector(".mvs-page"), shot = host.querySelector(".mvs-shot"), iron = host.querySelector(".mvs-iron");
    var pct = host.querySelector("[data-mvs-pct]"), bar = host.querySelector("[data-mvs-bar]"), note = host.querySelector("[data-mvs-note]"), reserve = host.querySelector("[data-mvs-reserve]");
    var area = [0, 0, 1, 1];                           // the shirt, in shares of the press area
    var opts = {
      world: function (c, w, h) { var B = shirtBox(w, h); area = [B.x / w, (B.y + B.h * 0.14) / h, (B.x + B.w) / w, (B.y + B.h) / h]; drawShirt(c, w, h, pics[1], pics[3]); },
      veilArt: function (c, w, h) { drawShirt(c, w, h, pics[0], pics[3]); },
      logo: CHALK, logoSize: 0.46, logoY: 0.56, logoWidth: 1.8, ink: "#f4efe6", grain: 0.02, vignette: 0,
      hold: 0.999, noiseIntensity: 2, thickness: 0.055, strength: 6, idleSwirl: false,   // pressed stays pressed
      enterDuration: reduced ? 0.05 : 1.4
    };
    var mist = global.mist = MistVeil.mount(press, opts), done = false;
    function finish(auto) {
      if (done) return; done = true; mist.enter(false); page.classList.add("is-pressed");
      pct.textContent = "100%"; bar.style.transform = "scaleX(1)";
      note.textContent = auto ? "Steamed by Ana, checked, ready to ship" : "You did the hard part. Checked, ready to ship";
    }
    var timer = setInterval(function () {
      if (done) return;
      var v = mist.coverage(0.6, area), p = Math.min(v / 0.45, 1);
      pct.textContent = Math.round(p * 100) + "%"; bar.style.transform = "scaleX(" + p.toFixed(3) + ")";
      if (p >= 1) finish(false);
    }, 150);
    function onMove(e) {
      if (e.pointerType === "touch") { iron.style.opacity = 0; return; }
      var r = shot.getBoundingClientRect();
      iron.style.opacity = 1; iron.style.transform = "translate(" + (e.clientX - r.left - iron.width / 2) + "px," + (e.clientY - r.top - iron.width * 0.52) + "px)";
    }
    function onLeave() { iron.style.opacity = 0; }
    press.addEventListener("pointermove", onMove); press.addEventListener("pointerleave", onLeave);
    host.querySelector("[data-mvs-auto]").addEventListener("click", function () { finish(true); });
    host.querySelector("[data-mvs-again]").addEventListener("click", function () {
      // the trail buffer is the pressing: a fresh mount gives a freshly creased shirt
      mist.destroy(); mist = global.mist = MistVeil.mount(press, opts); done = false;
      reserve.textContent = "Reserve it"; reserve.disabled = false;
      page.classList.remove("is-pressed"); pct.textContent = "0%"; bar.style.transform = "scaleX(0)";
    });
    reserve.addEventListener("click", function () { reserve.textContent = "Reserved for 24 h"; reserve.disabled = true; });
    return { redraw: function () { mist.redraw(); }, stop: function () { clearInterval(timer); press.removeEventListener("pointermove", onMove); press.removeEventListener("pointerleave", onLeave); mist.destroy(); } };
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
