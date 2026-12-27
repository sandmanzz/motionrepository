p='/Users/chandra/StockMotion/motions/bracket-scroll/variants.js'; s=open(p).read()
def cut(a,b,new):
    global s
    i=s.index(a); j=s.index(b,i); s=s[:i]+new+s[j:]
def r(a,b):
    global s
    assert a in s,a[:80]; s=s.replace(a,b)
r("Sky, windows and the kitchen's pick follow the hour\n","The light on a photographed street, its lamps and the\n *             kitchen's pick follow the hour\n") if False else None
cut("  // hour, sky top, sky middle","  function clockOf(slot)",'''  // hour, sky top, sky middle, sky at the rooftops, darkness of the street (0 day … 1 night)
  var SKY = [
    [0,    [6, 9, 18],      [13, 18, 33],    [38, 40, 56],    1],
    [4.5,  [9, 13, 27],     [22, 30, 52],    [58, 58, 76],    .97],
    [6,    [40, 56, 92],    [112, 112, 140], [214, 160, 132], .55],
    [7.5,  [66, 106, 148],  [122, 154, 178], [220, 200, 172], .12],
    [12,   [44, 100, 154],  [92, 146, 188],  [164, 196, 214], 0],
    [16,   [54, 104, 152],  [106, 150, 184], [194, 200, 194], 0],
    [17,   [58, 90, 136],   [124, 138, 162], [224, 184, 148], .2],
    [18.2, [36, 48, 88],    [104, 88, 116],  [222, 142, 98],  .58],
    [19.5, [18, 26, 52],    [48, 52, 84],    [132, 90, 86],   .86],
    [21,   [8, 12, 25],     [18, 24, 44],    [48, 46, 62],    .98],
    [24,   [6, 9, 18],      [13, 18, 33],    [38, 40, 56],    1]
  ];

''')
cut("  /* The street behind the shop: everything","  var SCOOTER = ",'''  /* The street is one photograph, taken at dusk with the lamps on. On load it is graded twice, for noon and for
     midnight, and its lamplight is lifted off as a layer of its own. What is on screen is a pure function of the
     hour: the two grades crossfade, and each house gets its lamplight back between its own two hours. */
  // houses in shares of the photo: x0, x1, y0, y1, lights on, lights off (hours, past 24 = after midnight)
  var LAMPS = [
    [.032, .084, .23, .45, 17.6, 23.6], [.114, .166, .23, .45, 18.4, 21.6], [.01, .121, .49, .75, 16.9, 25.4], [.123, .19, .5, .83, 17, 30],
    [.217, .268, .23, .45, 19.2, 22.4], [.284, .334, .23, .45, 18.8, 24.6], [.215, .268, .53, .75, 17.3, 23.1], [.281, .337, .53, .75, 17.3, 23.1],
    [.39, .447, .23, .45, 18, 24.9], [.475, .532, .23, .45, 17.8, 26.4], [.56, .617, .23, .45, 18.1, 24.2],
    [.69, .744, .23, .45, 18.6, 22.9], [.778, .838, .23, .45, 17.4, 25.8], [.67, .79, .5, .75, 17.1, 24.1], [.793, .867, .5, .83, 17, 30],
    [.892, .944, .23, .45, 18.2, 23.3], [.97, 1, .23, .45, 17.7, 25.1], [.87, .995, .5, .75, 16.8, 26.9]
  ];
  var SHOP = [.343, .667, .4, .885];                         // open round the clock
  function Street(skyCanvas, canvas, photo) {
    var sky = skyCanvas.getContext("2d"), ctx = canvas.getContext("2d"), W = 0, H = 0, dpr = 1, box = null, stars = [], day, night, lamps, grain;
    var ready = photo.complete && photo.naturalWidth > 0;

    function sheet(w, h, paint) { var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); paint(c.getContext("2d", { willReadFrequently: w === 600 }), c.width, c.height); return c; }

    /* the name on the blank sign board, lit by the three lamps over it */
    function sign(g, w, h, lit) {
      var x = w * .5035, y = h * .5035, f = h * .046, grad = g.createLinearGradient(w * .4, 0, w * .61, 0);
      [["0", .8], [".08", 1], [".28", .84], [".5", 1], [".72", .84], [".92", 1], ["1", .8]].forEach(function (k) { grad.addColorStop(+k[0], rgb([255, 236, 208], k[1])); });
      g.font = "400 " + f.toFixed(1) + "px 'Archivo Black', Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      if ("letterSpacing" in g) g.letterSpacing = (f * .02).toFixed(2) + "px";
      if (!lit) { g.fillStyle = "rgba(0,0,0,.55)"; g.fillText("Patty Club", x + f * .03, y + f * .06); }
      g.fillStyle = grad; g.fillText("Patty Club", x, y);
    }

    /* where the photo is warm and bright, there is a lamp: that becomes the alpha of the lamplight layer */
    function warmth() {
      return sheet(600, 253, function (g, w, h) {
        g.drawImage(photo, 0, 0, w, h);
        var d = g.getImageData(0, 0, w, h), p = d.data, i, l, a;
        for (i = 0; i < p.length; i += 4) {
          l = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11;
          a = clamp((p[i] - p[i + 2] - 46) / 60, 0, 1) * clamp((l - 62) / 64, 0, 1);
          p[i + 3] = p[i + 3] * a;
        }
        g.putImageData(d, 0, 0);
      });
    }

    function grade() {
      var w = box.w * dpr, h = box.h * dpr;
      function base(g, gw, gh) { g.imageSmoothingQuality = "high"; g.drawImage(photo, 0, 0, gw, gh); sign(g, gw, gh); g.globalCompositeOperation = "source-atop"; }
      function wash(g, mode, colour) { g.globalCompositeOperation = "source-over"; g.globalCompositeOperation = mode; g.fillStyle = colour; g.fillRect(0, 0, g.canvas.width, g.canvas.height); }
      // blend modes also paint where the photo is clear, so every grade is cut back to the photo at the end
      function trim(g, gw, gh) { g.globalCompositeOperation = "destination-in"; g.drawImage(photo, 0, 0, gw, gh); }
      day = sheet(w, h, function (g, gw, gh) {
        base(g, gw, gh);
        wash(g, "screen", "rgb(54,62,72)"); wash(g, "soft-light", "rgba(255,250,240,.7)"); wash(g, "color", "rgba(150,158,168,.18)");
        trim(g, gw, gh);
      });
      night = sheet(w, h, function (g, gw, gh) { base(g, gw, gh); wash(g, "color", "rgba(40,56,96,.45)"); wash(g, "multiply", "rgb(62,74,112)"); trim(g, gw, gh); });
      lamps = sheet(w, h, function (g, gw, gh) {
        var m = warmth();
        g.imageSmoothingQuality = "high"; g.drawImage(m, 0, 0, gw, gh); g.drawImage(m, 0, 0, gw, gh);
        // the light of the shop falls on its own front, awning and pavement
        var s = g.createRadialGradient(gw * .505, gh * .72, 0, gw * .505, gh * .72, gw * .19);
        s.addColorStop(0, "rgba(0,0,0,.8)"); s.addColorStop(.55, "rgba(0,0,0,.55)"); s.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = s; g.fillRect(gw * .3, gh * .38, gw * .41, gh * .62);
        g.globalCompositeOperation = "source-in"; g.drawImage(photo, 0, 0, gw, gh);
        g.globalCompositeOperation = "source-over"; sign(g, gw, gh, true);
      });
    }

    function resize(w, h, base) {
      var rnd = seeded(77);
      W = w; H = h; dpr = Math.min(global.devicePixelRatio || 1, 1.5);
      skyCanvas.width = canvas.width = Math.round(W * dpr); skyCanvas.height = canvas.height = Math.round(H * dpr);
      // the photo fills the width and leaves a quarter of the height to the sky and the time
      var room = H - base, bw = Math.max(W, room * .74 * 2.3724), bh = bw / 2.3724;
      box = { x: (W - bw) / 2, y: Math.max(room - bh * .965, room * .24), w: bw, h: bh };
      stars = [];
      for (var s = 0; s < 130; s++) stars.push([rnd() * W, Math.pow(rnd(), 1.4) * (box.y + bh * .1), .5 + rnd() * .7, rnd()]);
      grain = grain || sheet(160, 160, function (g, gw, gh) { var d = g.createImageData(gw, gh); for (var i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = rnd() * 255; d.data[i + 3] = 9; } g.putImageData(d, 0, 0); });
      if (ready) grade();
      return box;
    }

    function lit(v, h) {
      var late = h < 12 ? h + 24 : h;                        // the evening runs on past midnight
      return clamp((late - v[4]) / .3, 0, 1) * clamp((v[5] - late) / .3, 0, 1);
    }
    function glow(x, y, r, c, a) {
      var g = sky.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgb(c, a)); g.addColorStop(.35, rgb(c, a * .38)); g.addColorStop(1, rgb(c, 0));
      sky.fillStyle = g; sky.fillRect(0, 0, W, H);
    }

    function draw(h) {
      var s = skyAt(h), roofs = box.y + box.h * .2, i, g, p;
      sky.setTransform(dpr, 0, 0, dpr, 0, 0);
      g = sky.createLinearGradient(0, 0, 0, roofs);
      g.addColorStop(0, rgb(s.top)); g.addColorStop(.3, rgb(mix(s.top, s.mid, .55))); g.addColorStop(.62, rgb(mix(s.mid, s.low, .3))); g.addColorStop(1, rgb(s.low));
      sky.fillStyle = g; sky.fillRect(0, 0, W, H);
      // no disc: the sun is where the air is bright. Up at 05:00 on the left, down at 19:30 on the right
      p = (h - 5) / 14.5;
      if (p > 0 && p < 1) glow(W * (.02 + .96 * p), roofs * (1 - .85 * Math.sin(Math.PI * p)), Math.max(W * .42, roofs * 1.6), mix([255, 188, 128], [255, 246, 226], Math.sin(Math.PI * p)), .34 + .2 * Math.sin(Math.PI * p));
      if (s.dark > .7) {
        sky.fillStyle = "#e8ecf6";
        for (i = 0; i < stars.length; i++) { sky.globalAlpha = (s.dark - .7) / .3 * (.15 + .6 * stars[i][3]) * (1 - stars[i][1] / roofs * .8); sky.fillRect(stars[i][0], stars[i][1], stars[i][2], stars[i][2]); }
        sky.globalAlpha = 1;
      }
      sky.fillStyle = sky.createPattern(grain, "repeat"); sky.fillRect(0, 0, W, H);        // keeps the gradient from banding

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#16140f"; ctx.fillRect(0, box.y + box.h - 2, W, H);
      if (!ready) return s.dark;
      ctx.drawImage(day, box.x, box.y, box.w, box.h);
      if (s.dark > 0) { ctx.globalAlpha = s.dark; ctx.drawImage(night, box.x, box.y, box.w, box.h); }
      for (i = 0; i < LAMPS.length; i++) part(LAMPS[i], lit(LAMPS[i], h));
      part(SHOP, clamp(.2 + s.dark, 0, 1)); part([0, 1, .885, 1], clamp(s.dark * 1.3 - .2, 0, 1));                 // the shop, the wet road
      ctx.globalAlpha = 1;
      return s.dark;
    }
    function part(v, a) {
      if (a <= 0) return;
      var lw = lamps.width, lh = lamps.height, sx = Math.round(v[0] * lw), sy = Math.round(v[2] * lh), sw = Math.round(v[1] * lw) - sx, sh = Math.round(v[3] * lh) - sy;
      ctx.globalAlpha = a; ctx.drawImage(lamps, sx, sy, sw, sh, box.x + sx / lw * box.w, box.y + sy / lh * box.h, sw / lw * box.w, sh / lh * box.h);
    }
    return { resize: resize, draw: draw, load: function () { ready = photo.naturalWidth > 0; if (ready && box) grade(); } };
  }

''')
cut("  var SCOOTER = ","  var food = {","")
r("  var INK = [43, 22, 16], FACADES","  var X") if "INK = [43, 22, 16], FACADES" in s else None
cut("    html:\n      '<div class=\"rc\"","    start: function (host) {",'''    html:
      '<div class="rc" data-rc>' +
        '<canvas class="rc-sky" data-sky aria-hidden="true"></canvas>' +
        '<header class="rc-head"><span class="rc-logo">Patty Club</span><h1>Pick an hour. We’re up.</h1></header>' +
        '<div class="rc-clock"><span class="rc-seal" aria-hidden="true"></span><span class="rc-probe" data-probe aria-hidden="true">00:00</span>' +
          '<div class="rc-strip" data-strip role="slider" tabindex="0" aria-label="Delivery time" aria-valuemin="0" aria-valuemax="47"></div></div>' +
        '<canvas class="rc-street" data-street aria-hidden="true"></canvas>' +
        '<div class="rc-bike" data-bike><i class="rc-beam" data-beam></i><img src="assets/scooter-side.webp" alt="" width="474" height="423" draggable="false"></div>' +
        '<div class="rc-cards">' +
          '<section class="rc-card rc-kitchen" aria-label="From the kitchen">' +
            '<div class="rc-window" data-window></div>' +
            '<div class="rc-dish"><h2 data-dish></h2><p data-line></p><b data-price></b></div>' +
          '</section>' +
          '<div class="rc-card rc-order">' +
            '<div class="rc-board" data-board></div>' +
            '<div class="rc-pick" data-pick>' +
              '<button type="button" class="rc-step" data-step="-1" aria-label="Earlier slot"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6 10l6.5 6"/></svg></button>' +
              '<button type="button" class="rc-book" data-book>Book <span data-time></span></button>' +
              '<button type="button" class="rc-step" data-step="1" aria-label="Later slot"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4 14 10l-6.5 6"/></svg></button>' +
            '</div>' +
            '<section class="rc-done" data-done hidden><h2 tabindex="-1" data-done-title></h2><p data-done-line></p>' +
              '<button type="button" data-change>Change the time</button></section>' +
          '</div>' +
        '</div>' +
        '<p class="rc-sr" role="status" data-status></p>' +
      '</div>',
''')
r('''bike = q("[data-bike]"), dusk = q("[data-dusk]");
      var reduced = isReduced(), sc = scope(), street = Street(q("[data-street]")), G = {};''','''bike = q("[data-bike]"), beam = q("[data-beam]");
      var photo = new Image(); photo.src = "assets/street.webp";
      var reduced = isReduced(), sc = scope(), street = Street(q("[data-sky]"), q("[data-street]"), photo), G = {}, gone = false;''')
cut("        var f = parseFloat(getComputedStyle(probe).fontSize), box","      fit();\n",'''        var f = parseFloat(getComputedStyle(probe).fontSize), base = parseFloat(getComputedStyle(root).paddingBottom);
        G.f = f; G.text = probe.offsetWidth;
        root.style.setProperty("--rc-text", G.text + "px");
        street.resize(root.clientWidth, root.clientHeight, base);
        hour = -1;
      }
''')
r('''      if (document.fonts) document.fonts.ready.then(function () { if (api) { fit(); api.refresh(); } });
''','''      if (document.fonts) document.fonts.ready.then(function () { if (api) { fit(); api.refresh(); } });
      // the street comes up once its photo is in, not in pieces
      photo.decode().catch(function () {}).then(function () { if (gone) return; street.load(); hour = -1; if (api) api.refresh(); root.classList.add("is-lit"); });
''')
r('''        dusk.style.opacity = (dark * .5).toFixed(3);
        var light = dark > .3 ? "night" : "day";
        if (root.dataset.light !== light) root.dataset.light = light;
''','''        beam.style.opacity = clamp(dark * 1.4 - .3, 0, 1).toFixed(3);
''')
r('''          var night = i < 13 || i > 33;
''','')
r('''          el.innerHTML = '<span class="rc-num ' + (night ? "is-late" : "is-day") + '">' + item.title + '</span>' + (FULL[i] ? '<em>Full</em>' : '<small>' + money(feeOf(i)) + ' delivery</small>');''','''          el.innerHTML = '<span class="rc-num">' + item.title + '</span>' + (FULL[i] ? '<em>Full</em>' : '');''')
r('''        ride([{ transform: "none" }, { transform: "translateX(-14px) rotate(-3deg)", offset: .16 }, { transform: "translateX(110vw)" }], "cubic-bezier(.5,0,.8,.6)");''','''        ride([{ transform: "none" }, { transform: "translateX(110vw)" }], "cubic-bezier(.55,0,.85,.55)", 2200);''')
r('''        ride([{ transform: "translateX(-110vw)" }, { transform: "none" }], "cubic-bezier(.2,.7,.3,1)");
      }
      function ride(frames, easing) {''','''        arrive();
      }
      function arrive() { ride([{ transform: "translateX(-110vw)" }, { transform: "none" }], "cubic-bezier(.15,.55,.3,1)", 2600); }
      function ride(frames, easing, ms) {''')
r('''bike.animate(frames, { duration: 1900, easing''','''bike.animate(frames, { duration: ms, easing''')
r('''      if (!reduced) sc.later(function () { api.go(37); }, 700);           // the first thing you see: the sun going down to 18:30
''','''      if (!reduced) { arrive(); sc.later(function () { api.go(37); }, 700); }           // the first thing you see: the lamps coming on, 18:30
''')
r('''      return function () { var a = api; api = null; sc.end(); a.destroy(); };
    }
  };

  /* ============================== FASHION''','''      return function () { var a = api; gone = true; api = null; sc.end(); a.destroy(); };
    }
  };

  /* ============================== FASHION''')
r('''the loop is the 24 hours of a day. Sky, windows and the kitchen's pick follow the hour
 *             in the brackets, full slots''','''the loop is the 24 hours of a day. The light on a photographed street, the lamps in
 *             its windows and the kitchen's pick follow the hour in the brackets, full slots''')
open(p,'w').write(s)

p='/Users/chandra/StockMotion/motions/bracket-scroll/variants.css'; s=open(p).read()
cut("/* ============================== FOOD: round the clock","/* ============================== FASHION: contact sheet",'''/* ============================== FOOD: round the clock ============================== */
.rc {
  --rc-red: #d7261e; --rc-mustard: #f2b705; --rc-cream: #fff3df; --rc-ink: #2b1610;
  --rc-f: clamp(76px, min(15vw, 25vh), 300px);      /* height of the numerals */
  --rc-top: 44px;
  position: relative;
  box-sizing: border-box;
  height: 100vh; height: 100svh;
  min-height: 600px;
  overflow: hidden;
  background: #16140f;
  color: var(--rc-ink);
  font: 400 14px/1.5 "Space Mono", ui-monospace, monospace;
}
.rc *, .rc *::before, .rc *::after { box-sizing: border-box; }
.rc h1, .rc h2, .rc p { margin: 0; }
.rc h1, .rc h2, .rc-logo, .rc-book { font-family: "Archivo Black", Impact, sans-serif; font-weight: 400; }
.rc-sky, .rc-street { position: absolute; inset: 0; width: 100%; height: 100%; }
/* the street lies over the numerals: they stand in the sky, behind the chimneys */
.rc-street { z-index: 2; pointer-events: none; }
.rc-street, .rc-bike { opacity: 0; transition: opacity .7s; }
.rc.is-lit .rc-street, .rc.is-lit .rc-bike { opacity: 1; }
.rc-sr, .cs-sr { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.rc-head {
  position: absolute; inset: 0 0 auto; z-index: 3;
  display: flex; align-items: baseline; justify-content: space-between; gap: 24px;
  padding: 24px 32px;
  color: var(--rc-cream);
  pointer-events: none;
}
.rc-logo, .rc-head h1 { font-size: 20px; line-height: 1.1; letter-spacing: -.02em; }

/* ---- the strip of hours ---- */
.rc-clock { position: absolute; top: var(--rc-top); left: 0; right: 0; height: calc(var(--rc-f) * 1.4); z-index: 1; }
.rc-probe, .rc-num { font: 400 var(--rc-f)/1 "Archivo Black", Impact, sans-serif; letter-spacing: -.055em; white-space: nowrap; }
.rc-probe { position: absolute; visibility: hidden; }
.rc-strip.bs { height: 100%; background: none; font-size: inherit; line-height: inherit; touch-action: pan-y; cursor: grab; outline: none; }
.rc-strip.bs:active { cursor: grabbing; }
.rc-slot.bs__item {
  display: grid; justify-items: center; align-content: center;
  overflow: visible; background: none; cursor: inherit;
  transition: opacity .35s;
}
.rc-num { padding: 0 .06em; will-change: opacity; color: var(--rc-cream); }
/* a full slot is only an outline */
.rc-slot.is-full .rc-num { color: transparent; -webkit-text-stroke: 1.5px var(--rc-cream); }
.rc-slot em { position: absolute; top: 50%; left: 50%; color: var(--rc-cream); font: 400 clamp(14px, calc(var(--rc-f) * .1), 26px)/1 "Archivo Black", Impact, sans-serif; transform: translate(-50%, -50%); }

.rc-strip .bs__brackets { width: 0; height: calc(var(--rc-f) * 1.18); mix-blend-mode: normal; color: var(--rc-mustard); }
.rc-strip .bs__br { width: calc(var(--rc-f) * .36); --rc-half: calc(var(--rc-text) / 2 + var(--rc-f) * .06); }
.rc-strip .bs__br--l { left: auto; right: 0; }
.rc-strip .bs__br--r { right: auto; left: 0; }
.rc-strip.is-spread .bs__br--l { transform: translateX(calc(var(--rc-half) * -1)); }
.rc-strip.is-spread .bs__br--r { transform: translateX(var(--rc-half)); }
.rc-strip:focus-visible .bs__brackets { color: #fff; }

/* booked: the ticket is shaped to the inner curve of the brackets, which close on it */
.rc-seal {
  position: absolute; top: 50%; left: 50%;
  width: calc(var(--rc-text) + var(--rc-f) * .4); height: calc(var(--rc-f) * 1.04);
  border-radius: calc(var(--rc-f) * .3) / 50%; background: var(--rc-red);
  opacity: 0; transform: translate(-50%, -50%) scale(.7, .5);
  transition: opacity .2s, transform .55s cubic-bezier(.16, 1, .3, 1);
}
.rc.is-booked .rc-seal { opacity: 1; transform: translate(-50%, -50%); transition-delay: .3s; }
.rc.is-booked .rc-strip { cursor: default; }
.rc.is-booked .rc-slot:not(.is-active) { opacity: 0; }
.rc.is-booked .rc-strip .bs__br { --rc-half: calc(var(--rc-text) / 2 - var(--rc-f) * .1); transition-duration: .6s; }

/* ---- the two cards, one on each side of the shop ---- */
.rc-cards { position: absolute; left: 32px; right: 32px; bottom: clamp(150px, 21vh, 230px); z-index: 4; display: flex; justify-content: space-between; align-items: stretch; pointer-events: none; }
.rc-card { width: clamp(250px, 21.5vw, 360px); background: #fffaf0; box-shadow: 0 1px 2px rgba(10,8,6,.3), 0 18px 40px rgba(10,8,6,.35); pointer-events: auto; }
.rc-kitchen { display: flex; flex-direction: column; }
.rc-window { position: relative; flex: 1 1 auto; min-height: clamp(130px, 19vh, 230px); overflow: hidden; background: var(--rc-ink); }
.rc-window img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity .45s; }
.rc-window img.is-on { opacity: 1; }
.rc-dish { display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; padding: 14px 18px 16px; }
.rc-dish h2 { font-size: 18px; line-height: 1.2; }
.rc-dish p { grid-row: 2; grid-column: 1 / -1; min-height: 3em; font-size: 13px; }
.rc-dish b { font: 400 18px/1.2 "Archivo Black", Impact, sans-serif; color: #b51a13; }

.rc-order { display: flex; flex-direction: column; }
.rc-board { position: relative; flex: 1 1 auto; min-height: 154px; }
.rc-board .bs__titles { inset: 0; width: 100%; height: auto; transform: none; }
.rc-board .bs__title { display: flex; justify-content: space-between; width: 100%; max-width: none; padding: 0 18px; font-size: 14px; line-height: 28px; opacity: .72; }
.rc-board .bs__title.is-full { text-decoration: line-through; opacity: .5; }
.rc-board .bs__title.is-on { background: #f6e7cd; font-weight: 700; opacity: 1; }
.rc.is-booked .rc-board { pointer-events: none; }

/* ---- controls and confirmation ---- */
.rc-pick { display: flex; gap: 8px; padding: 14px; }
.rc-pick[hidden], .rc-done[hidden] { display: none; }
.rc button { cursor: pointer; }
.rc-step, .rc-book { height: 50px; border: 0; border-radius: 25px; transition: background-color .2s, color .2s; }
.rc-step { flex: none; width: 50px; padding: 0; background: #f3e4cb; color: var(--rc-ink); }
.rc-step svg { display: block; width: 18px; margin: auto; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.rc-book { flex: 1; padding: 0 10px; background: var(--rc-red); color: #fff; font-size: 17px; white-space: nowrap; }
.rc-step:hover { background: #ead5b2; }
.rc-book:hover { background: #b51a13; }
.rc button:focus-visible { outline: 2px solid var(--rc-ink); outline-offset: 2px; }
.rc-done { padding: 14px 18px 12px; border-top: 1px solid rgba(43,22,16,.16); }
.rc-done h2 { font-size: 19px; line-height: 1.2; outline: none; }
.rc-done p { margin-top: 4px; font-size: 13px; }
.rc-done button { min-height: 40px; padding: 0; border: 0; background: none; color: var(--rc-ink); font: 400 13px/1 "Space Mono", monospace; text-decoration: underline; text-underline-offset: 4px; }

/* ---- the rider: waits on the road beside the shop, headlight on after dark ---- */
.rc-bike { position: absolute; z-index: 3; left: calc(50% + 200px); bottom: 14px; width: clamp(140px, 11.5vw, 230px); pointer-events: none; }
.rc-bike img { position: relative; display: block; width: 100%; height: auto; }
.rc-bike::before { content: ""; position: absolute; left: 0; right: -2%; bottom: -5%; height: 13%; background: radial-gradient(50% 50% at 50% 50%, rgba(6,5,4,.75), rgba(6,5,4,.35) 55%, transparent); }
.rc-beam { position: absolute; left: 77%; top: 38%; width: 190%; height: 74%; opacity: 0; transform-origin: 0 0;
  background: radial-gradient(9% 26% at 0 2%, rgba(255,236,196,.95), transparent), linear-gradient(97deg, rgba(255,224,170,.5), rgba(255,214,150,.12) 45%, transparent 78%);
  -webkit-mask: linear-gradient(172deg, transparent 28%, #000 52%, #000 56%, transparent 84%); mask: conic-gradient(from 88deg at 0 2%, transparent 0deg, #000 9deg, #000 20deg, transparent 36deg); }

@media (max-width: 1119px) and (min-width: 900px) { .rc-card { width: 250px; } }
/* small screens: the cards become a panel under the street */
@media (max-width: 899px) {
  .rc { --rc-f: min(23vw, 17vh); --rc-top: 72px; height: auto; min-height: max(100svh, 700px); padding-bottom: 282px; }
  .rc-head { padding: 20px; }
  .rc-logo, .rc-head h1 { font-size: 17px; }
  .rc-cards { left: 0; right: 0; bottom: 0; height: 282px; padding: 14px 20px 0; flex-direction: column; justify-content: flex-start; gap: 6px; background: #17110e; pointer-events: auto; }
  .rc-card { width: 100%; background: none; box-shadow: none; color: var(--rc-cream); }
  .rc-kitchen { flex-direction: row; gap: 16px; }
  .rc-window { flex: 0 0 104px; min-height: 92px; }
  .rc-dish { flex: 1; align-content: center; padding: 0; }
  .rc-dish b { color: var(--rc-mustard); }
  .rc-board { display: none; }
  .rc-pick { padding: 8px 0; }
  .rc-done { padding: 10px 0 0; border: 0; }
  .rc-done h2 { font-size: 18px; }
  .rc-done button { min-height: 34px; color: var(--rc-cream); }
  .rc-bike { left: auto; right: 16px; bottom: 290px; width: 104px; }
}

''')
open(p,'w').write(s)
