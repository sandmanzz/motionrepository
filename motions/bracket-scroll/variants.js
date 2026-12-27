/*
 * Bracket Scroll — concept variants. Same engine (an endless strip you fling, which runs freely, settles and then
 * glides the nearest item into a fixed pair of brackets, where it turns from grey to colour), new forms:
 *   original  a studio's work index: a vertical column of project photos (Obys rebuild)
 *   food      round the clock: the loop is the 24 hours of a day. The light on a photographed street, the lamps in
 *             its windows and the kitchen's pick follow the hour in the brackets, full slots are passed over, and the brackets close on the booked time (Patty Club)
 *   fashion   contact sheet: three strips of film on a light table. The frame between the crop marks sits under the
 *             loupe; circle three in red pencil and they come back printed as a lookbook spread (Second Seam)
 *
 * window.BracketScrollVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  function mod(a, n) { return ((a % n) + n) % n; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function isReduced() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function money(v) { return "£" + v.toFixed(2); }

  /* listeners and timers that all go away with one call */
  function scope() {
    var offs = [], timers = [];
    return {
      on: function (el, ev, fn, opt) { el.addEventListener(ev, fn, opt); offs.push(function () { el.removeEventListener(ev, fn, opt); }); },
      later: function (fn, ms) { timers.push(setTimeout(fn, ms)); },
      end: function () { timers.forEach(clearTimeout); offs.forEach(function (f) { f(); }); }
    };
  }
  /* the wrapping lists repeat what the strip's own slider says, so they stay out of the tab order */
  function mouseOnly(list) {
    list.setAttribute("aria-hidden", "true");
    list.querySelectorAll("button").forEach(function (b) { b.tabIndex = -1; });
  }

  /* ============================== ORIGINAL ============================== */
  var WORK = [
    ["p01", "Altavilla", "Architecture", "Web Design/Dev"],
    ["p02", "Terraco Studio", "Interior", "Identity, Web Design"],
    ["p03", "Miko", "Product", "Creative Direction"],
    ["p04", "Stride Lab", "Sport", "Web Design/Dev"],
    ["p05", "Datafield", "Technology", "Web Design/Dev"],
    ["p06", "Haute Vallée", "Fashion", "Campaign, Web Design"],
    ["p07", "Lens Pavilion", "Culture", "Concept, Identity"],
    ["p08", "Keynote Hall", "Events", "Web Design/Dev"],
    ["p15", "Arunika Station", "Travel", "Creative Direction, Web Design/Dev"],
    ["p16", "The Crest", "Real Estate", "Web Design"],
    ["p17", "Tide", "Hospitality", "Identity"],
    ["p18", "Fable Cave", "Entertainment", "Concept, Web Design/Dev"],
    ["p19", "Thunder", "Music", "Campaign"],
    ["p20", "Night Market", "Food", "Identity, Web Design"]
  ];

  var original = {
    id: "original", label: "Original",
    concept: "Work index: a column of project photos glides the nearest one into the brackets",
    business: "Stock — design studio",
    html:
      '<header class="demo-head">' +
        '<div class="demo-logo">STOCK®</div>' +
        '<div class="demo-side"><u>Work</u>, About' +
          '<p>A small studio that treats every project as a case study: researched, designed and built with care.</p></div>' +
        '<div>Contact</div>' +
      '</header>' +
      '<section class="bs" data-strip aria-label="Selected work"></section>' +
      '<div class="demo-foot">Scroll, drag or use ↑ ↓</div>',
    start: function (host) {
      return BracketScroll.mount(host.querySelector("[data-strip]"), {
        items: WORK.map(function (r) {
          return { src: "assets/" + r[0] + ".webp", title: r[1], category: r[2], service: r[3], alt: r[1] };
        })
      }).destroy;
    }
  };

  /* ============================== FOOD ============================== */
  var SLOTS = 48, HOURS = 24 / SLOTS;                       // one stop every half hour
  var FULL = { 2: 1, 17: 1, 25: 1, 26: 1, 38: 1, 39: 1, 40: 1 };   // 01:00, 08:30, 12:30–13:00, 19:00–20:00
  // what the kitchen puts in its window, from this hour on
  var KITCHEN = [
    { from: 2,    img: "sharing", name: "Sharing fries",    price: 5.5,  line: "Nobody at yours is asleep. Get the big one.", alt: "A heap of golden fries with salt" },
    { from: 6,    img: "club",    name: "Club smash",       price: 8.5,  line: "Breakfast is allowed to be a burger.", alt: "Smash burger with cheese and pickles, seen from above" },
    { from: 11,   img: "double",  name: "Double smash",     price: 10.5, line: "Two patties. Dinner can wait.", alt: "Double smash burger with melted cheese" },
    { from: 15,   img: "shake",   name: "Strawberry shake", price: 4.5,  line: "Too warm to fry. The blender is on.", alt: "Strawberry milkshake with a striped straw" },
    { from: 17.5, img: "griddle", name: "Extra patty",      price: 2.5,  line: "The griddle is at its hottest. Add one.", alt: "Patties on a hot griddle, one under melting cheese" },
    { from: 22,   img: "fries",   name: "Cone of fries",    price: 3.5,  line: "One hand for the fries, one for the door.", alt: "Paper cone of fries with a pot of mayo" }
  ];
  // hour, sky top, sky middle, sky at the rooftops, darkness of the street (0 day … 1 night)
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

  function clockOf(slot) { slot = mod(slot, SLOTS); return String(slot >> 1).padStart(2, "0") + (slot % 2 ? ":30" : ":00"); }
  function feeOf(slot) { return slot < 12 || slot >= 44 ? 2.9 : 1.9; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgb(c, a) { return "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + (a == null ? 1 : a) + ")"; }
  function skyAt(h) {
    for (var i = 1; i < SKY.length; i++) if (h <= SKY[i][0]) break;
    var a = SKY[i - 1], b = SKY[i], t = (h - a[0]) / (b[0] - a[0]);
    return { top: mix(a[1], b[1], t), mid: mix(a[2], b[2], t), low: mix(a[3], b[3], t), dark: a[4] + (b[4] - a[4]) * t };
  }
  /* small seeded generator: the street has to be the same one after a resize */
  function seeded(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

  /* The street is one photograph, taken at dusk with the lamps on. On load it is graded twice, for noon and for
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
      function wash(g, mode, colour) { g.globalCompositeOperation = mode; g.fillStyle = colour; g.fillRect(0, 0, g.canvas.width, g.canvas.height); }
      // blend modes also paint where the photo is clear, so every grade is cut back to the photo at the end
      function trim(g, gw, gh) { g.globalCompositeOperation = "destination-in"; g.drawImage(photo, 0, 0, gw, gh); }
      day = sheet(w, h, function (g, gw, gh) {
        base(g, gw, gh);
        wash(g, "color-dodge", "rgb(92,92,92)"); wash(g, "soft-light", "rgba(255,250,240,.3)"); wash(g, "color", "rgba(150,158,168,.16)");       // two thirds of a stop more light
        trim(g, gw, gh);
      });
      night = sheet(w, h, function (g, gw, gh) { base(g, gw, gh); wash(g, "color", "rgba(58,68,92,.5)"); wash(g, "multiply", "rgb(62,70,94)"); trim(g, gw, gh); });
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
      sky.globalCompositeOperation = "screen"; sky.fillStyle = g; sky.fillRect(0, 0, W, H); sky.globalCompositeOperation = "source-over";
    }

    function draw(h) {
      var s = skyAt(h), roofs = box.y + box.h * .2, i, g, p;
      sky.setTransform(dpr, 0, 0, dpr, 0, 0);
      g = sky.createLinearGradient(0, 0, 0, roofs);
      g.addColorStop(0, rgb(s.top)); g.addColorStop(.3, rgb(mix(s.top, s.mid, .55))); g.addColorStop(.62, rgb(mix(s.mid, s.low, .3))); g.addColorStop(1, rgb(s.low));
      sky.fillStyle = g; sky.fillRect(0, 0, W, H);
      // no disc: the sun is where the air is bright. Up at 05:00 on the left, down at 19:30 on the right
      p = (h - 5) / 14.5;
      if (p > 0 && p < 1) glow(W * (.02 + .96 * p), roofs * (1 - .85 * Math.sin(Math.PI * p)), Math.max(W * .42, roofs * 1.6), mix([255, 176, 112], [214, 226, 232], Math.sin(Math.PI * p)), .46 - .1 * Math.sin(Math.PI * p));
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

  var food = {
    id: "food", label: "Food",
    concept: "Round the clock: fling through the day and the street follows; the brackets close on your delivery slot",
    business: "Patty Club — smash-burger delivery",
    html:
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
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var root = q("[data-rc]"), strip = q("[data-strip]"), probe = q("[data-probe]"), pick = q("[data-pick]"), done = q("[data-done]"), bike = q("[data-bike]"), beam = q("[data-beam]");
      var photo = new Image(); photo.src = "assets/street.webp";
      var reduced = isReduced(), sc = scope(), street = Street(q("[data-sky]"), q("[data-street]"), photo), G = {}, gone = false;
      var slot = 0, dish = null, hour = -1, booked = false, api = null, activeEl = null;

      var shots = KITCHEN.map(function (k) {
        var img = new Image();
        img.src = "assets/hour-" + k.img + ".webp"; img.alt = k.alt; img.draggable = false;
        q("[data-window]").appendChild(img);
        return img;
      });

      /* ---------- layout: read on load, resize and fonts-ready ---------- */
      function fit() {
        var f = parseFloat(getComputedStyle(probe).fontSize), base = parseFloat(getComputedStyle(root).paddingBottom);
        G.f = f; G.text = probe.offsetWidth;
        root.style.setProperty("--rc-text", G.text + "px");
        street.resize(root.clientWidth, root.clientHeight, base);
        hour = -1;
      }
      fit();
      sc.on(global, "resize", fit);                          // before the engine's own, which reads G
      if (document.fonts) document.fonts.ready.then(function () { if (api) { fit(); api.refresh(); } });
      // the street comes up once its photo is in, not in pieces
      photo.decode().catch(function () {}).then(function () { if (gone) return; street.load(); var h = hour; hour = -1; if (h >= 0) paint(h); root.classList.add("is-lit"); });

      /* ---------- the hour in the brackets drives everything else ---------- */
      function paint(h) {
        if (Math.abs(h - hour) < .003) return;
        hour = h;
        var dark = street.draw(h);
        beam.style.opacity = clamp(dark * 1.4 - .3, 0, 1).toFixed(3);
      }
      function kitchenAt(h) {
        var k = KITCHEN[KITCHEN.length - 1];                 // before the first entry it is still last night
        KITCHEN.forEach(function (e) { if (h >= e.from) k = e; });
        return k;
      }
      function onActive(i, item, el) {
        if (activeEl) activeEl.classList.remove("is-active");
        activeEl = el; el.classList.add("is-active");
        var k = kitchenAt(i * HOURS);
        if (k !== dish) {
          dish = k;
          shots.forEach(function (img, n) { var on = KITCHEN[n] === k; img.classList.toggle("is-on", on); img.setAttribute("aria-hidden", String(!on)); });
          q("[data-dish]").textContent = k.name; q("[data-line]").textContent = k.line; q("[data-price]").textContent = money(k.price);
        }
        if (FULL[i]) return;                                 // only passing: the brackets will not stop here
        slot = i;
        q("[data-time]").textContent = item.title;
        strip.setAttribute("aria-valuenow", i);
        strip.setAttribute("aria-valuetext", item.title + ", " + money(feeOf(i)) + " delivery");
      }

      var items = [];
      for (var i = 0; i < SLOTS; i++) items.push({ title: clockOf(i) });
      api = BracketScroll.mount(strip, {
        items: items, axis: "x", gapUnits: 0, dimOpacity: .5, wheel: root, wheelFactor: 2, fling: 700, chrome: false,
        list: q("[data-board]"),
        startIndex: reduced ? 37 : 29,
        skip: function (item, i) { return !!FULL[i]; },
        size: function () { return [G.text + G.f * .62, G.f * 1.4]; },
        render: function (item, i, el) {
          el.classList.add("rc-slot");
          if (FULL[i]) el.classList.add("is-full");
          el.innerHTML = '<span class="rc-num">' + item.title + '</span>' + (FULL[i] ? '<em>Full</em>' : '');
          return el.firstChild;
        },
        onActive: onActive,
        onFrame: function (dt, v) { paint(mod((v.cur / v.loop * v.nodes.length - .5) * HOURS, 24)); },
        onSelect: book
      });
      var board = q("[data-board]");
      board.querySelectorAll("button").forEach(function (b, i) {
        b.classList.toggle("is-full", !!FULL[i]);
        b.insertAdjacentHTML("beforeend", "<span>" + (FULL[i] ? "Full" : money(feeOf(i))) + "</span>");
      });
      mouseOnly(board);
      if (!reduced) { arrive(); sc.later(function () { api.go(37); }, 700); }           // the first thing you see: the lamps coming on, 18:30

      /* ---------- booking: the brackets close on the time ---------- */
      function book() {
        if (booked) return;
        booked = true;
        api.go(slot); api.lock(true);
        var cook = mod(slot * 30 - 18, 1440);
        q("[data-done-title]").textContent = "Booked for " + clockOf(slot);
        q("[data-done-line]").textContent = "Griddle on at " + String(Math.floor(cook / 60)).padStart(2, "0") + ":" + String(cook % 60).padStart(2, "0") + ", at your door by " + clockOf(slot) + ".";
        root.classList.add("is-booked");
        strip.tabIndex = -1; strip.setAttribute("aria-disabled", "true");
        pick.hidden = true; done.hidden = false;
        q("[data-done-title]").focus({ preventScroll: true });
        ride([{ transform: "none" }, { transform: "translateX(110vw)" }], "cubic-bezier(.55,0,.85,.55)", 2200);
      }
      function change() {
        booked = false;
        api.lock(false);
        root.classList.remove("is-booked");
        strip.tabIndex = 0; strip.removeAttribute("aria-disabled");
        done.hidden = true; pick.hidden = false;
        q("[data-book]").focus({ preventScroll: true });
        arrive();
      }
      function arrive() { ride([{ transform: "translateX(-110vw)" }, { transform: "none" }], "cubic-bezier(.15,.55,.3,1)", 2600); }
      function ride(frames, easing, ms) {
        bike.getAnimations().forEach(function (a) { a.cancel(); });
        if (!reduced) bike.animate(frames, { duration: ms, easing: easing, fill: "forwards" });
      }

      sc.on(pick, "click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.step) { api[b.dataset.step > 0 ? "next" : "prev"](); return; }
        book();
      });
      sc.on(strip, "keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); book(); } });
      sc.on(q("[data-change]"), "click", change);
      sc.on(board, "click", function (e) {
        var b = e.target.closest(".is-full");
        if (b) q("[data-status]").textContent = "That slot is full. Moving to the next free one.";
      });

      return function () { var a = api; gone = true; api = null; sc.end(); a.destroy(); };
    }
  };

  /* ============================== FASHION ============================== */
  var PIECES = {
    chore:  { name: "Rust chore jacket",   price: 64, note: "Two buttons replaced, collar turned.", alt: "Rust-red chore jacket over cream trousers" },
    jeans:  { name: "Patched jeans",       price: 42, note: "Linen patch, stitched by hand.", alt: "Hands stitching a linen patch onto blue jeans" },
    patch:  { name: "Grey tee, one patch", price: 24, note: "Denim square over the hole.", alt: "Grey T-shirt with a dark denim patch, and a tan canvas bag" },
    tailor: { name: "Tweed jacket",        price: 78, note: "Sleeves shortened in our workroom.", alt: "Tailor sewing a tweed sleeve at a sewing machine" },
    trench: { name: "Black coated trench", price: 95, note: "Buckle re-set. Nothing else to do.", alt: "Black glossy belted trench coat" },
    slip:   { name: "Slip and blazer",     price: 72, note: "Hem taken up, lapel pressed.", alt: "Wine satin slip dress under an oversized grey blazer" },
    tee:    { name: "Heavy white tee",     price: 18, note: "Washed twice, as good as new.", alt: "Oversized white T-shirt" },
    bag:    { name: "Blue shoulder bag",   price: 38, note: "Strap re-stitched at both ends.", alt: "Woman in a grey tee with a cobalt blue shoulder bag" },
    knit:   { name: "Cream wool jumper",   price: 48, note: "Left elbow darned. Try to find it.", alt: "Chunky cream wool jumper" },
    wool:   { name: "Cuff, knitted back",  price: 15, note: "The repair, not the jumper.", alt: "Hands knitting cream wool" },
    scarf:  { name: "Yellow silk scarf",   price: 16, note: "Edges rolled again by hand.", alt: "Woman in a grey tee with a yellow paisley scarf" },
    table:  { name: "Seat at the table",   price: 12, note: "Thursdays. Thread included.", alt: "People mending clothes around a long table" }
  };
  // one roll per strip: a = where its crop marks lie, tilt = how the film lies on the table (deg),
  // shots = [piece, zoom, x %, y %, exposure]. Several exposures of one piece, like any real roll.
  var ROLLS = [
    { no: 21, a: .3, tilt: -1.3, shots: [["chore", 1, 50, 50], ["chore", 1.7, 50, 8], ["chore", 1.35, 30, 40, .8], ["jeans", 1, 50, 50], ["jeans", 1.5, 45, 60], ["patch", 1, 50, 50], ["patch", 1.7, 45, 78], ["tailor", 1, 50, 50], ["tailor", 1.5, 40, 100, 1.2], ["patch", 1.25, 100, 60, .8], ["chore", 1.6, 70, 55], ["jeans", 1.25, 100, 20, 1.2], ["tailor", 1.45, 35, 15], ["chore", 1.15, 50, 100, 1.25]] },
    { no: 22, a: .55, tilt: .9, shots: [["trench", 1, 50, 50], ["trench", 1.5, 55, 75], ["trench", 1.35, 60, 0, 1.2], ["slip", 1, 50, 50], ["slip", 1.5, 50, 45, .8], ["tee", 1, 50, 50], ["tee", 1.45, 50, 20], ["bag", 1, 50, 50], ["bag", 1.7, 92, 78], ["slip", 1.3, 0, 60], ["bag", 1.35, 50, 0, 1.15], ["trench", 1.2, 0, 60, .8], ["tee", 1.2, 100, 80, .85], ["slip", 1.25, 80, 0, 1.2]] },
    { no: 23, a: .76, tilt: -.7, shots: [["knit", 1, 50, 50], ["knit", 1.6, 20, 80], ["knit", 1.3, 60, 0, 1.15], ["scarf", 1, 50, 50], ["scarf", 1.8, 50, 32], ["wool", 1, 50, 50], ["wool", 1.5, 50, 40, .85], ["table", 1, 50, 50], ["table", 1.6, 85, 60], ["knit", 1.35, 90, 50, .8], ["scarf", 1.3, 50, 0, 1.15], ["wool", 1.3, 0, 100], ["table", 1.4, 20, 55, 1.2], ["knit", 1.15, 50, 100, 1.2]] }
  ];
  var FRAME_MM = 19, MAG = 1.5;                              // half-frame 35 mm: 18 × 24 mm pictures, four perforations apart

  /* on film with its own exposure; printed, the darkroom has corrected that */
  function shotImg(f, print) {
    return '<img src="assets/film-' + f.piece + '.webp" alt="" draggable="false" style="transform-origin:' + f.x + '% ' + f.y + '%;transform:scale(' + f.zoom + ')' + (print ? "" : ";filter:brightness(" + f.ev + ")") + '">';
  }
  function cellHTML(f) {
    return '<span class="cs-edge">' + (f.n % 3 === 1 ? "Second Seam 400" : "") + '</span>' +
      '<span class="cs-photo">' + (f.fog ? "" : shotImg(f)) + '</span>' +
      '<span class="cs-edge cs-edge--n">' + (f.fog ? "end" : "▸ " + f.n) + '</span>' +
      (f.fog ? "" : '<svg class="cs-ring" viewBox="0 0 100 124" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M24 15C52-3 94 8 96 58c2 44-26 62-52 60C10 114 2 86 4 54 6 20 28 5 60 5c14 1 24 6 31 17"/></svg>');
  }

  var fashion = {
    id: "fashion", label: "Fashion",
    concept: "Contact sheet: run film past the crop marks, circle three frames, get them back as a printed spread",
    business: "Second Seam — buy, mend, resell",
    html:
      '<div class="cs" data-cs>' +
        // a dry, waxy edge for everything drawn in pencil
        '<svg class="cs-defs" aria-hidden="true"><filter id="cs-wax" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4"/></filter></svg>' +
        '<div class="cs-desk" data-desk>' +
          '<div class="cs-table" aria-hidden="true"></div>' +
          '<header class="cs-head"><span class="cs-logo">Second Seam</span><h1>Circle three frames for the lookbook.</h1><div class="cs-list" data-list></div></header>' +
          '<div class="cs-films" data-films>' +
            ROLLS.map(function (r, i) {
              return '<div class="cs-film" data-film="' + i + '"><div class="cs-strip" data-strip role="slider" tabindex="0" aria-label="Film ' + r.no + '" aria-valuemin="1" aria-valuemax="14"></div></div>';
            }).join("") +
            '<div class="cs-loupe" data-loupe aria-hidden="true"><div class="cs-glass">' + ROLLS.map(function () { return '<div class="cs-lens"></div>'; }).join("") + '</div></div>' +
          '</div>' +
          '<div class="cs-tray">' +
            '<div class="cs-mark"><button type="button" class="cs-step" data-step="-1" aria-label="Previous frame"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6 10l6.5 6"/></svg></button>' +
              '<button type="button" class="cs-circle" data-circle></button>' +
              '<button type="button" class="cs-step" data-step="1" aria-label="Next frame"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4 14 10l-6.5 6"/></svg></button></div>' +
            '<div class="cs-picks"><ol data-picks aria-label="Circled frames"><li></li><li></li><li></li></ol><div class="cs-next"><p data-left></p><button type="button" class="cs-print" data-print hidden>Print the spread</button></div></div>' +
          '</div>' +
        '</div>' +
        '<section class="cs-spread" data-spread hidden aria-label="Printed lookbook spread">' +
          '<div class="cs-paper" data-paper>' +
            '<h2 tabindex="-1">Worn before.<br><em>Worn again.</em></h2>' +
            '<figure data-shot></figure><figure data-shot></figure><figure data-shot></figure>' +
            '<p class="cs-sum">All three <b data-sum></b></p><i class="cs-folio" aria-hidden="true">14</i><i class="cs-folio" aria-hidden="true">15</i>' +
          '</div>' +
          '<button type="button" class="cs-back" data-back>Back to the light table</button>' +
        '</section>' +
        '<p class="cs-sr" role="status" data-status></p>' +
      '</div>',
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      function all(s) { return Array.prototype.slice.call(host.querySelectorAll(s)); }
      var root = q("[data-cs]"), desk = q("[data-desk]"), films = q("[data-films]"), loupe = q("[data-loupe]"), spread = q("[data-spread]"), circleBtn = q("[data-circle]"), printBtn = q("[data-print]"), status = q("[data-status]");
      var holders = all("[data-film]"), lenses = all(".cs-lens"), spots = all("[data-picks] li"), lists = q("[data-list]");
      var reduced = isReduced(), sc = scope(), G = {}, strips = [], current = 0, picks = [], alive = true, printed = false;

      /* ---------- layout: read on load, resize and fonts-ready ---------- */
      function fit() {
        var w = films.clientWidth, h = films.clientHeight, small = w < 900;
        var fh = Math.min(h / 3 * (small ? .9 : .94), w * .5);
        G = { w: w, fh: fh, mm: fh / 35, d: fh * (small ? 1.3 : 1.36) };
        root.style.setProperty("--mm", G.mm + "px");
        root.style.setProperty("--cs-d", G.d + "px");
        G.at = ROLLS.map(function (r, i) {
          // crop marks per film: staggered on a wide table, nearly in line on a phone
          var a = small ? .5 + (r.a - .46) * .5 : r.a, y = h / 3 * (i + .5);
          holders[i].style.transform = "translate3d(0," + (y - fh / 2).toFixed(1) + "px,0) rotate(" + r.tilt + "deg)";
          return { a: a, x: w * a, y: y + (a - .5) * w * Math.tan(r.tilt * Math.PI / 180), tilt: r.tilt };
        });
        placeLoupe();
      }
      function placeLoupe() {
        var p = G.at[current];
        loupe.style.transform = "translate3d(" + p.x.toFixed(1) + "px," + p.y.toFixed(1) + "px,0) rotate(" + p.tilt + "deg)";
      }

      /* ---------- films ---------- */
      ROLLS.forEach(function (r, i) {
        r.frames = r.shots.map(function (s, n) { return { roll: i, n: n + 1, piece: s[0], zoom: s[1], x: s[2], y: s[3], ev: s[4] || 1, title: String(n + 1).padStart(2) + "  " + PIECES[s[0]].name }; });
        r.frames.push({ roll: i, n: 15, fog: true, title: "15  Fogged" });       // the end of the roll: the marks pass over it
      });
      // The engine takes the place of the crop marks when it mounts, so a change of width class mounts the films again.
      var wide = null;
      function build() {
        var last = strips.map(function (s) { return s.at; });
        strips.forEach(function (s) { s.api.destroy(); });
        strips = ROLLS.map(function (r, i) {
          var el = holders[i].firstChild, s = { el: el, cells: r.frames.map(function () { return []; }), at: 0, view: null };
          el.style.setProperty("--cs-a", G.at[i].a * 100 + "%");
          var list = document.createElement("div");
          list.className = "cs-names";
          lists.appendChild(list);
          s.list = list;
          lenses[i].innerHTML = "";
          s.lens = r.frames.map(function (f, n) {
            var c = document.createElement("div");
            c.className = "cs-cell"; c.innerHTML = cellHTML(f);
            lenses[i].appendChild(c); s.cells[n].push(c);
            return { el: c, photo: c.querySelector(".cs-photo"), on: null, bw: -1 };
          });
          s.api = BracketScroll.mount(el, {
            items: r.frames, axis: "x", anchor: G.at[i].a, gapUnits: 0, dimOpacity: .78, chrome: false, keys: false, wheel: false, fling: 420, list: list,
            startIndex: last.length ? last[i] : [3, 3, 0][i],
            skip: function (f) { return !!f.fog; },
            size: function () { return [FRAME_MM * G.mm, G.fh]; },
            render: function (f, n, cell) {
              cell.classList.add("cs-cell");
              if (f.fog) cell.classList.add("is-fog");
              cell.innerHTML = cellHTML(f);
              s.cells[n].push(cell);
              return cell.querySelector(".cs-photo");
            },
            onActive: function (n, f) {
              if (f.fog) return;
              s.at = n;
              el.setAttribute("aria-valuenow", f.n);
              el.setAttribute("aria-valuetext", "Frame " + f.n + ", " + PIECES[f.piece].name + (picks.indexOf(f) > -1 ? ", circled" : ""));
              if (i === current) caption();
            },
            onFrame: function (dt, v) { s.view = v; if (i === current) magnify(s); },
            onSelect: function (f) { toggle(f); }
          });
          mouseOnly(list);
          return s;
        });
        picks.forEach(function (f) { ring(f, true); });
        setCurrent(current);
      }
      /* the loupe holds its own, larger print of the same film: positions × MAG, same greyness */
      function magnify(s) {
        var w = FRAME_MM * G.mm * MAG, seen = {};
        s.view.nodes.forEach(function (n) {
          var x = n.d * MAG;
          if (Math.abs(x) > G.d / 2 + w) return;
          var c = s.lens[n.idx], f = "grayscale(" + n.bw.toFixed(3) + ")";
          seen[n.idx] = 1;
          c.el.style.transform = "translate3d(" + (x - w / 2).toFixed(2) + "px,0,0)";
          if (c.bw !== f) { c.bw = f; c.photo.style.filter = f; }
        });
        s.lens.forEach(function (c, n) { if (c.on !== !!seen[n]) { c.on = !!seen[n]; c.el.style.visibility = c.on ? "" : "hidden"; } });
      }
      function setCurrent(i) {
        current = i;
        strips.forEach(function (s, n) {
          s.el.classList.toggle("is-current", n === i);
          s.list.classList.toggle("is-on", n === i);
          lenses[n].classList.toggle("is-on", n === i);
        });
        placeLoupe();
        if (strips[i].view) magnify(strips[i]);
        caption();
      }

      /* ---------- the red pencil ---------- */
      function here() { return ROLLS[current].frames[strips[current].at]; }
      function caption() {
        if (!strips[current]) return;
        var f = here(), on = picks.indexOf(f) > -1;
        circleBtn.innerHTML = "<b>" + (on ? "Rub out" : "Circle") + " frame " + f.n + "</b><span>" + PIECES[f.piece].name + "</span>";
      }
      function ring(f, on) { strips[f.roll].cells[f.n - 1].forEach(function (c) { c.classList.toggle("is-circled", on); }); }
      function toggle(f) {
        if (printed) return;
        var at = picks.indexOf(f), name = PIECES[f.piece].name;
        var twin = picks.findIndex(function (p) { return p !== f && p.piece === f.piece; });
        if (twin > -1) {                                     // a piece is printed once: the better exposure wins
          ring(picks[twin], false);
          picks[twin] = f;
          ring(f, true);
          paintPicks(); caption();
          status.textContent = q("[data-left]").textContent = name + ": frame " + f.n + " instead.";
          return;
        }
        if (at < 0 && picks.length === 3) {
          status.textContent = q("[data-left]").textContent = "Three is a spread. Rub one out first.";
          return;
        }
        if (at < 0) picks.push(f); else picks.splice(at, 1);
        ring(f, at < 0);
        status.textContent = name + (at < 0 ? " circled. " : " rubbed out. ") + picks.length + " of 3.";
        paintPicks();
        caption();
      }
      function paintPicks() {
        spots.forEach(function (li, n) {
          var f = picks[n];
          if (li.shot === f) return;
          li.shot = f;
          li.innerHTML = f ? '<button type="button" aria-label="Rub out ' + PIECES[f.piece].name + ', frame ' + f.n + '">' + shotImg(f) + '</button>' : "";
        });
        var left = 3 - picks.length;
        printBtn.hidden = left > 0;
        q("[data-left]").textContent = left === 3 ? "Nothing circled yet" : left ? left + " to go" : "";
      }

      /* ---------- print: the film is pulled off the table, the three frames grow onto paper ---------- */
      var figures = all("[data-shot]"), GROW = "cubic-bezier(.2,.75,.2,1)";
      function print() {
        if (printed || picks.length < 3) return;
        printed = true;
        var from = spots.map(function (li) { return li.getBoundingClientRect(); });
        figures.forEach(function (fig, n) {
          var f = picks[n], p = PIECES[f.piece];
          fig.innerHTML = '<div class="cs-shot">' + shotImg(f, true) + '</div><figcaption><b>' + p.name + '</b><span>' + p.note + '</span><strong>£' + p.price + '</strong></figcaption>';
          fig.querySelector("img").alt = p.alt;
        });
        q("[data-sum]").textContent = "£" + picks.reduce(function (s, f) { return s + PIECES[f.piece].price; }, 0);
        strips.forEach(function (s) { s.api.lock(true); });
        desk.inert = true;
        spread.hidden = false; spread.scrollTop = 0;
        root.classList.add("is-printed");
        q(".cs-paper h2").focus({ preventScroll: true });
        if (reduced) return;
        q("[data-paper]").animate([{ transform: "translateY(60px) rotate(1.2deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 700, delay: 150, easing: GROW, fill: "backwards" });
        figures.forEach(function (fig, n) {
          var shot = fig.firstChild, to = shot.getBoundingClientRect(), a = from[n];
          var t = "translate(" + (a.left - to.left) + "px," + (a.top - to.top) + "px) scale(" + a.width / to.width + "," + a.height / to.height + ")";
          shot.animate([{ transform: t }, { transform: "none" }], { duration: 900, delay: 150 + n * 110, easing: GROW, fill: "backwards" });
          fig.lastChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 800 + n * 110, fill: "backwards" });
        });
      }
      function back() {
        printed = false;
        picks.forEach(function (f) { ring(f, false); });
        picks = [];
        strips.forEach(function (s) { s.api.lock(false); });
        root.classList.remove("is-printed");
        spread.hidden = true; desk.inert = false;
        paintPicks(); caption();
        circleBtn.focus({ preventScroll: true });
        status.textContent = "Back on the light table. Nothing circled.";
      }

      /* ---------- input ---------- */
      holders.forEach(function (h, i) {
        function mine() { if (current !== i) setCurrent(i); }
        sc.on(h, "pointerdown", mine);
        sc.on(h, "focusin", mine);
        sc.on(h, "keydown", function (e) { mine(); if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(here()); } });
      });
      sc.on(loupe, "pointerdown", function (e) { strips[current].api.grab(e); });     // the glass lies on the film: pull it by the glass too
      sc.on(films, "wheel", function (e) {                                            // the wheel runs all the film, neighbours in opposite directions
        e.preventDefault();
        var d = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? G.w : 1);
        strips.forEach(function (s, i) { s.api.push(i % 2 ? -d : d); });
      }, { passive: false });
      sc.on(global, "keydown", function (e) {
        if (printed) { if (e.key === "Escape") back(); return; }
        if (e.defaultPrevented) return;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); strips[current].api[e.key === "ArrowRight" ? "next" : "prev"](); }
        else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          var to = clamp(current + (e.key === "ArrowDown" ? 1 : -1), 0, 2);
          if (holders[current].contains(document.activeElement)) strips[to].el.focus({ preventScroll: true });
          setCurrent(to);
        }
      });
      all("[data-step]").forEach(function (b) { sc.on(b, "click", function () { strips[current].api[b.dataset.step > 0 ? "next" : "prev"](); }); });
      sc.on(circleBtn, "click", function () { toggle(here()); });
      sc.on(q("[data-picks]"), "click", function (e) { var li = e.target.closest("li"); if (li && li.shot) { toggle(li.shot); (printBtn.hidden ? circleBtn : printBtn).focus({ preventScroll: true }); } });
      sc.on(printBtn, "click", print);
      sc.on(q("[data-back]"), "click", back);

      function layout() {
        fit();
        if (wide !== films.clientWidth < 900) { wide = films.clientWidth < 900; build(); }     // the crop marks move: new anchors
      }
      layout();
      sc.on(global, "resize", function () { layout(); strips.forEach(function (s) { s.api.refresh(); }); });
      if (document.fonts) document.fonts.ready.then(function () { if (alive) { fit(); strips.forEach(function (s) { s.api.refresh(); }); } });
      paintPicks();
      if (!reduced) sc.later(function () { strips.forEach(function (s, i) { s.api.push((i % 2 ? -1 : 1) * G.w * .7); }); }, 400);   // the film is being fed in

      return function () {
        alive = false;
        sc.end();
        strips.forEach(function (s) { s.api.destroy(); });
      };
    }
  };

  global.BracketScrollVariants = [original, food, fashion];
})(window);
