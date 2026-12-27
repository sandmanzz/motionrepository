p='/Users/chandra/StockMotion/motions/mist-veil/variants.js'; s=open(p).read()
def cut(a,b,new):
    global s
    i=s.index(a); j=s.index(b,i); s=s[:i]+new+s[j:]
s=s.replace(''' *   food      the pick-up window: no full-screen gate. A shop front with a steamed-up window; behind the glass the
 *             kitchen pass with five paper bags. You wipe the steam with the cursor (it fogs back, like the
 *             original trail) to find the bag with your order number; finding it opens the window (enter) and
 *             the receipt turns to "ready" (Patty Club)
 *   fashion   the steam press: a product page. The veil is the creased shirt, the world behind it is the same
 *             shirt pressed. The trail holds (hold .999: it blooms a little, then stays), so each pass of the iron stays pressed;
 *             tailor's chalk marks (the logo) steam away. At half the shirt pressed, the last creases dissolve
 *             and the shirt can be reserved (Second Seam)
''',''' *   food      the pick-up window: no full-screen gate. A shop window at night, steamed up; behind the glass the
 *             kitchen pass (a photo) with four paper bags. You wipe the steam with the cursor (it fogs back, like
 *             the original trail) to find the bag with your order number; finding it opens the window (enter) and
 *             the receipt under the heat lamp turns to "ready" (Patty Club)
 *   fashion   the steam press: a product page. The veil is a photo of the creased shirt, the world behind it the
 *             same shirt pressed (a registered pair). The trail holds (hold .999: it blooms a little, then stays),
 *             so each pass of the iron stays pressed; tailor's chalk marks (the logo) steam away. At half the
 *             shirt pressed, the last creases dissolve and the shirt can be reserved (Second Seam)
''')
cut("  // canvas text needs the web fonts","  /* ---------------- ORIGINAL",'''  function picture(src) { var i = new Image(); i.src = "assets/" + src + ".webp"; return i; }
  function has(im) { return im.complete && im.naturalWidth > 0; }
  // the painters need the photos and the web fonts: wait for them (max 2.5 s), then mount; a late photo repaints
  function ready(host, fonts, pics, mountIt) {
    var dead = false, api = null, fs = document.fonts, late = false;
    var all = pics.map(function (im) { return im.decode().catch(function () {}).then(function () { if (late && api) api.redraw(); }); })
      .concat(fs && fs.load ? fonts.map(function (f) { return fs.load(f).catch(function () {}); }) : []);
    Promise.race([Promise.all(all), new Promise(function (r) { setTimeout(r, 2500); })]).then(function () {
      if (dead) return;
      api = mountIt(host, pics); late = true; host.firstElementChild.parentNode.querySelector("main").classList.add("is-ready");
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

''')
cut("  var BAGS = [","  var FINGER = {",'''  // the photo assets/pass.webp, in shares of its size: the glass opening and the face of each bag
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
''')
s=s.replace('''  var FINGER = {                                       // a doodle in the steam: a heart and "#42?"
    viewBox: [0, 0, 420, 200],''','''  var FINGER = {                                       // written in the steam: a heart and "#42?"
    w: 420,''')
cut("  var food = [","  /* ---------------- FASHION",'''  var food = [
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
    '      <button type="button" class="mvf-ask" data-mvf-ask>Can\\'t see it? Ask the counter</button>',
    '    </aside>',
    '  </div>',
    '</main>'
  ].join("\\n");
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
    glass.addEventListener("pointermove", onMove);
    timer = setInterval(function () { if (touched && performance.now() - touched > 1500 && mist.coverage(0.5, rect) > 0.3) find("wipe"); }, 120);
    host.querySelector("[data-mvf-ask]").addEventListener("click", function () { find("ask"); });
    host.querySelector("[data-mvf-take]").addEventListener("click", take);
    return { redraw: function () { mist.redraw(); }, stop: function () { clearInterval(timer); glass.removeEventListener("pointermove", onMove); mist.destroy(); } };
  }

''')
cut("  function shirtGeo(w, h) {","  var CHALK = {",'''  function shirtBox(w, h) {                            // the shirt in the press area, room for the rail and the hem
    var top = w < 640 ? h * 0.03 : Math.max(64, h * 0.1), sh = Math.min(h - top - h * 0.05, w * 0.86 / 0.7415), sw = sh * 0.7415;
    return { x: (w - sw) / 2, y: top, w: sw, h: sh };
  }
  function drawShirt(c, w, h, photo) {
    var B = shirtBox(w, h), g = c.createRadialGradient(w * 0.3, h * 0.2, 0, w * 0.45, h * 0.5, Math.max(w, h) * 0.85);
    g.addColorStop(0, "#e9e2d5"); g.addColorStop(1, "#cfc4b0"); c.fillStyle = g; c.fillRect(0, 0, w, h);          // the studio wall
    c.fillStyle = "#1f1d1b"; c.fillRect(0, B.y + 1, w, 2);                                                        // the rail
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
''')
s=s.replace('''    '    <svg class="mvs-iron" viewBox="0 0 64 40" aria-hidden="true"><path d="M4 32 C6 14 22 6 44 6 L60 6 L60 32 Z" fill="#1f1d1b"/><path d="M20 6 C22 -2 46 -2 48 6" fill="none" stroke="#1f1d1b" stroke-width="4"/><circle cx="16" cy="36" r="2" fill="#b5532f"/><circle cx="30" cy="36" r="2" fill="#b5532f"/><circle cx="44" cy="36" r="2" fill="#b5532f"/></svg>',''','''    '    <img class="mvs-iron" src="assets/iron.webp" alt="" width="420" height="273">',''')
s=s.replace('''  function startFashion(host) { return afterFonts(["400 20px 'Instrument Serif'", "500 20px 'IBM Plex Mono'"], function () { return mountFashion(host); }); }
  function mountFashion(host) {''','''  function startFashion(host) { return ready(host, ["400 20px 'Instrument Serif'", "500 20px 'IBM Plex Mono'"], [picture("shirt-creased"), picture("shirt-pressed"), picture("iron")], mountFashion); }
  function mountFashion(host, pics) {''')
s=s.replace('''    var opts = {
      world: function (c, w, h) { drawShirt(c, w, h, false); }, veilArt: function (c, w, h) { drawShirt(c, w, h, true); },
      logo: CHALK, logoSize: 0.5, logoY: 0.5, logoWidth: 2.2, ink: "#f4efe6", grain: 0.04, vignette: 0.1,
      hold: 0.999, noiseIntensity: 2, thickness: 0.055, strength: 6, idleSwirl: false,   // pressed stays pressed enterDuration: reduced ? 0.05 : 1.4
    };''','''    var area = [0, 0, 1, 1];                           // the shirt, in shares of the press area
    var opts = {
      world: function (c, w, h) { var B = shirtBox(w, h); area = [B.x / w, (B.y + B.h * 0.14) / h, (B.x + B.w) / w, (B.y + B.h) / h]; drawShirt(c, w, h, pics[1]); },
      veilArt: function (c, w, h) { drawShirt(c, w, h, pics[0]); },
      logo: CHALK, logoSize: 0.46, logoY: 0.56, logoWidth: 1.8, ink: "#f4efe6", grain: 0.02, vignette: 0,
      hold: 0.999, noiseIntensity: 2, thickness: 0.055, strength: 6, idleSwirl: false,   // pressed stays pressed
      enterDuration: reduced ? 0.05 : 1.4
    };''')
s=s.replace('''      var g = shirtGeo(press.offsetWidth, press.offsetHeight), v = mist.coverage(0.6, g.box), p''','''      var v = mist.coverage(0.6, area), p''')
s=s.replace('''      iron.style.opacity = 1; iron.style.transform = "translate(" + (e.clientX - r.left - 30) + "px," + (e.clientY - r.top - 34) + "px)";''','''      iron.style.opacity = 1; iron.style.transform = "translate(" + (e.clientX - r.left - iron.width / 2) + "px," + (e.clientY - r.top - iron.width * 0.52) + "px)";''')
s=s.replace('''    return function () { clearInterval(timer); press.removeEventListener("pointermove", onMove); press.removeEventListener("pointerleave", onLeave); mist.destroy(); };''','''    return { redraw: function () { mist.redraw(); }, stop: function () { clearInterval(timer); press.removeEventListener("pointermove", onMove); press.removeEventListener("pointerleave", onLeave); mist.destroy(); } };''')
s=s.replace('host.firstElementChild.parentNode.querySelector("main")','host.querySelector("main")')
open(p,'w').write(s)

p='/Users/chandra/StockMotion/motions/mist-veil/variants.css'; s=open(p).read()
cut("/* ================= FOOD","/* ================= FASHION",'''/* ================= FOOD — the pick-up window (Patty Club) ================= */
body[data-variant="food"] { background: #17110e; color: #2b1610; }
.mvf-head { position: fixed; inset: 0 0 auto; z-index: 5; display: flex; justify-content: space-between; align-items: center; height: 60px; box-sizing: border-box; padding: 0 32px; background: #17110e; color: #fff3df; font: 400 12px "Space Mono", monospace; letter-spacing: .04em; }
.mvf-head b { font: 400 18px "Archivo Black", sans-serif; letter-spacing: -.01em; }
.mvf-page { min-height: 100vh; min-height: 100svh; box-sizing: border-box; display: grid; grid-template-columns: minmax(0, 1fr) clamp(340px, 29vw, 520px); padding-top: 60px; }
.mvf-front, .mvf-wall, .mvs-shot { opacity: 0; transition: opacity .6s ease; }
.is-ready > .mvf-front, .is-ready > .mvf-wall, .is-ready > .mvs-shot { opacity: 1; }
.mvf-front { position: relative; }
.mv.mvf-glass { position: absolute; inset: 0; min-height: 0; background: #17110e; cursor: grab; touch-action: none; }
.mv--nogl.mvf-glass { background: #17110e url(assets/pass.webp) 100% 100% / cover; }
.mvf-sill { position: absolute; left: 32px; bottom: 2.2%; margin: 0; color: #fff3df; font: 400 12px "Space Mono", monospace; letter-spacing: .04em; text-shadow: 0 1px 6px #17110e; pointer-events: none; }
.mvf-wall { position: relative; display: flex; flex-direction: column; align-items: center; gap: 22px; padding: 0 clamp(20px, 3vw, 56px) 40px; background: radial-gradient(90% 60% at 50% 46%, #6b3a24 0%, #3a2219 45%, #17110e 100%); }
.mvf-lamp { display: block; width: clamp(150px, 26vh, 270px); height: auto; margin-top: -2px; }
.mvf-receipt { position: relative; width: 100%; max-width: 330px; box-sizing: border-box; padding: 24px 24px 22px; background: linear-gradient(168deg, #fffdf8, #f4ead9); box-shadow: 0 2px 4px rgba(0,0,0,.25), 8px 22px 44px rgba(0,0,0,.45); font: 400 13px/1.55 "Space Mono", monospace; }
.mvf-k { margin: 0; color: #b51a13; font-size: 12px; }
.mvf-receipt h1 { margin: 0 0 12px; font: 400 clamp(48px, 9vh, 72px)/1.05 "Archivo Black", sans-serif; letter-spacing: -.04em; }
.mvf-receipt ul { margin: 0 0 14px; padding: 10px 0; list-style: none; border-block: 1px solid rgba(43,22,16,.25); }
.mvf-receipt li { display: flex; justify-content: space-between; }
.mvf-status { min-height: 4.6em; margin: 0 0 12px; }
.mvf-stamp { position: absolute; top: 34px; right: 22px; padding: 5px 12px; border: 2px solid #c8221a; color: #c8221a; font: 400 20px/1 "Archivo Black", sans-serif; opacity: 0; transform: rotate(-7deg) scale(1.5); transition: opacity .2s, transform .4s cubic-bezier(.2, .8, .2, 1); mix-blend-mode: multiply; }
.is-found .mvf-stamp { opacity: .9; transform: rotate(-7deg) scale(1); }
.mvf-btn { display: none; width: 100%; padding: 15px; border: 0; border-radius: 999px; background: #d7261e; color: #fff; font: 400 15px "Archivo Black", sans-serif; cursor: pointer; }
.is-found .mvf-btn { display: block; }
.is-taken .mvf-btn { background: #2b1610; pointer-events: none; }
.mvf-ask { padding: 4px 0; border: 0; border-bottom: 1px solid currentColor; background: none; color: #2b1610; font: inherit; font-size: 12px; cursor: pointer; }
.is-found .mvf-ask { display: none; }
.mvf-btn:focus-visible, .mvf-ask:focus-visible { outline: 2px solid #f2b705; outline-offset: 3px; }
@media (max-width: 820px) {
  .mvf-head { padding: 0 20px; }
  .mvf-page { grid-template-columns: 1fr; grid-template-rows: 46vh auto; grid-template-rows: 46svh auto; }
  .mvf-sill { left: 20px; }
  .mvf-wall { padding: 26px 20px 110px; background: radial-gradient(120% 60% at 50% 30%, #6b3a24 0%, #3a2219 50%, #17110e 100%); }
  .mvf-lamp { display: none; }
  .mvf-receipt { max-width: 420px; }
}

''')
s=s.replace('''.mvs-page { min-height: 100vh; box-sizing: border-box; display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: clamp(24px, 5vw, 80px); align-items: center; padding: 96px clamp(20px, 5vw, 80px) 48px; }
.mvs-shot { position: relative; width: 100%; max-width: 600px; justify-self: end; }
.mv.mvs-press { min-height: 0; aspect-ratio: 4 / 5; border: 1px solid #1f1d1b; cursor: none; touch-action: none; }
.mvs-iron { position: absolute; top: 0; left: 0; z-index: 2; width: 60px; pointer-events: none; opacity: 0; transition: opacity .2s; filter: drop-shadow(0 6px 4px rgba(31,29,27,.3)); }''','''.mvs-page { min-height: 100vh; min-height: 100svh; box-sizing: border-box; display: grid; grid-template-columns: 54vw minmax(0, 1fr); gap: clamp(24px, 5vw, 96px); align-items: center; padding-right: clamp(20px, 4vw, 80px); }
.mvs-shot { position: relative; align-self: stretch; overflow: hidden; }
.mv.mvs-press { position: absolute; inset: 0; min-height: 0; background: #dcd3c3; cursor: none; touch-action: none; }
.mv--nogl.mvs-press { background: #dcd3c3 url(assets/shirt-pressed.webp) 50% 60% / auto 82% no-repeat; }
.mvs-iron { position: absolute; top: 0; left: 0; z-index: 2; width: clamp(130px, 13vw, 210px); height: auto; pointer-events: none; opacity: 0; transition: opacity .2s; }''')
s=s.replace('''padding: 18px 32px; background: #e4dccd; font: 400 12px "IBM Plex Mono", monospace; text-transform: uppercase; letter-spacing: .08em; }
.mvs-head b { font: 400 28px "Instrument Serif", serif; text-transform: none; letter-spacing: 0; }''','''padding: 18px 32px; font: 400 13px "IBM Plex Mono", monospace; pointer-events: none; }
.mvs-head b { font: 400 28px "Instrument Serif", serif; }''')
s=s.replace('''.mvs-k { margin: 0 0 14px; font: 400 12px "IBM Plex Mono", monospace; text-transform: uppercase; letter-spacing: .08em; color: #b5532f; }''','''.mvs-info { padding: 90px 0 110px; }
.mvs-k { margin: 0 0 14px; font: 400 13px "IBM Plex Mono", monospace; color: #9c4527; }''')
s=s.replace('''clamp(40px, 5.4vw, 76px)/.95 "Instrument Serif", serif; letter-spacing: -.01em;''','''clamp(40px, 5.2vw, 92px)/.96 "Instrument Serif", serif; letter-spacing: -.015em;''')
s=s.replace('''max-width: 360px; font: 400 12px "IBM Plex Mono", monospace; text-transform: uppercase; letter-spacing: .06em; }''','''max-width: 400px; font: 400 13px "IBM Plex Mono", monospace; }''')
s=s.replace('''font: 500 13px "IBM Plex Mono", monospace; text-transform: uppercase; letter-spacing: .08em; cursor: pointer; }''','''font: 500 14px "IBM Plex Mono", monospace; cursor: pointer; }''')
s=s.replace('''color: inherit; font: 400 12px "IBM Plex Mono", monospace; text-transform: uppercase; letter-spacing: .06em; cursor: pointer; }''','''color: inherit; font: 400 13px "IBM Plex Mono", monospace; cursor: pointer; }''')
s=s.replace('''  .mvs-page { grid-template-columns: 1fr; padding-top: 80px; }
  .mvs-shot { justify-self: stretch; }''','''  .mvs-head { padding: 14px 20px; }
  .mvs-page { grid-template-columns: 1fr; grid-template-rows: 58vh auto; grid-template-rows: 58svh auto; gap: 0; padding-right: 0; }
  .mvs-info { padding: 26px 20px 110px; }''')
s=s.replace(".mvs-done, .mvs-meter em { transition",".mvs-done, .mvs-meter em, .mvf-front, .mvf-wall, .mvs-shot { transition")
open(p,'w').write(s)
