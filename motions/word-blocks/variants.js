/*
 * Word Blocks — concept variants. Same blocks (one 3D field of stacked cubes with words on their faces, layers
 * that slide down into place, comets on the edges, a stepped pyramid seen from above), new forms:
 *   original  scroll story: wireframe cubes grow around one word, cycle down and close into a pyramid (Santalarch)
 *   food      feed the office: a "How many mouths?" slider drops named kraft boxes into a stepped tower while
 *             the camera climbs; ordering closes the tower and prints the delivery slip (Patty Club)
 *   fashion   the stockroom lift: oak cubbies ride a paternoster loop. Ask for a piece and its shelf comes round to
 *             the front, the cubby opens and you keep it or send it back up (Second Seam)
 *
 * window.WordBlocksVariants = [{ id, label, concept, business, html, prepare() → Promise, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  var RAD = Math.PI / 180;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, p) { return a + (b - a) * p; }
  function smooth(p) { p = clamp(p, 0, 1); return p * p * (3 - 2 * p); }
  function isReduced() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function money(v) { return "£" + v.toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ","); }
  var rgb = WordBlocks.rgb;

  /* photos are loaded once, before their variant starts; `pic` paints one into the atlas */
  var photos = {};
  function load(names) {
    return function () {
      return Promise.all(names.map(function (n) {
        if (photos[n]) return photos[n].ready;
        var i = photos[n] = new Image();
        i.ready = new Promise(function (ok) { i.onload = i.onerror = ok; });
        i.src = "assets/" + n + ".webp";
        return i.ready;
      }));
    };
  }
  function has(n) { return photos[n] && photos[n].naturalWidth; }
  function pic(name, w, h) { return { w: w, h: h, draw: function (g) { if (has(name)) g.drawImage(photos[name], 0, 0, w, h); } }; }
  /* listeners and timers that all go away with one call */
  function scope() {
    var offs = [], timers = [];
    return {
      on: function (el, ev, fn, opt) { el.addEventListener(ev, fn, opt); offs.push(function () { el.removeEventListener(ev, fn, opt); }); },
      later: function (fn, ms) { timers.push(setTimeout(fn, ms)); },
      clearTimers: function () { timers.forEach(clearTimeout); timers = []; },
      end: function () { this.clearTimers(); offs.forEach(function (f) { f(); }); }
    };
  }
  /* camera on a sphere around a target: yaw 0 looks at the fronts, pitch 90° looks straight down */
  function orbit(tgt, yaw, pitch, dist) {
    var c = Math.cos(pitch);
    return [tgt[0] + Math.sin(yaw) * c * dist, tgt[1] + Math.sin(pitch) * dist, tgt[2] + Math.cos(yaw) * c * dist];
  }

  /* ============================== ORIGINAL ============================== */
  var original = {
    id: "original", label: "Original",
    concept: "Scroll story: wireframe cubes grow around one word, slide down like a conveyor and close into a pyramid",
    business: "+ Studio — design studio",
    html:
      '<header class="demo-nav"><span>+ Studio</span><nav><span>Approach</span><span>Work</span><span>Services</span><span>Contact</span></nav></header>' +
      '<div class="demo-intro">Scroll to discover</div>' +
      '<section class="wb" data-blocks aria-label="Approach"><div class="wb-stage">' +
        '<canvas class="wb-canvas" aria-hidden="true"></canvas>' +
        '<p class="wb-sr">Motion guides attention, frames space, shapes motion.</p>' +
      '</div></section>' +
      '<div class="demo-end">End of section</div>',
    start: function (host) {
      var api = WordBlocks.mount(host.querySelector("[data-blocks]"), {
        words: ["Motion", "Guides", "Attention", "Frames", "Space", "Shapes"],
        sideWords: ["Look", "Walk", "Pause"]
      });
      return function () {
        api.destroy();
        var gl = host.querySelector("canvas").getContext("webgl2"), lose = gl && gl.getExtension("WEBGL_lose_context");
        if (lose) lose.loseContext();                                 // browsers keep only a few contexts alive
      };
    }
  };

  /* ============================== FOOD ============================== */
  var DISHES = {
    C: { name: "Club smash",   price: 8.5,  color: "#d7261e" },
    D: { name: "Double smash", price: 10.5, color: "#2b1610" },
    G: { name: "Garden smash", price: 8.5,  color: "#3f7a35" },
    H: { name: "Hot chicken",  price: 9,    color: "#d97a06" }
  };
  var PEOPLE = ("Maya Tom Priya Joe Aisha Ben Lucia Sam Kofi Ellie Raj Nora Leo Yuki Dan Zara Finn Ines Omar Beth Theo Mei Jack Rosa Hugo Tara " +
    "Eli Amara Pete Suki Max Leila Rory Dina Cal Freya Ali Wren Marco Hana Luke Sade Gus Anya Ned Farah Jude Pilar Ravi Kate Otis Mina Kai Joan " +
    "Bilal Tess Ewan Lola Femi Ruth Nico Asha Glen Vera Idris Molly Sven Noor Drew Carla Abel Jess Tariq Ivy Koji Paula Ross Nadia Seb Olive " +
    "Hamza Greta Luis Thea Bruno Safi Alec Mira Dev Hattie Enzo Zoe Karim Pearl Milo Abena Stan Lena Arlo Uma Ivan Cleo Dara Hugh Naomi Rafi " +
    "Emma Jonas Bea Tunde Alma Vic Salma Reece Edie Ola Mateo June Bao Ada").split(" ");
  var ORDERS = "CDGHCCDCGCDHCGDC", NOTES = ["", "no onion", "", "extra pickles", "", "", "cut in half", "", "sauce on the side", "", "no cheese"];
  var VEHICLES = [
    { photo: "scooter-side", count: 1, max: 12,  name: "One scooter",       fee: 0,  rider: "Dani is riding" },
    { photo: "cargo-bike",   count: 1, max: 48,  name: "One cargo bike",    fee: 6,  rider: "Dani is pedalling" },
    { photo: "cargo-bike",   count: 3, max: 120, name: "Three cargo bikes", fee: 12, rider: "Dani leads, two follow" }
  ];
  var MIN = 4, MAX = PEOPLE.length, FIRST = 20, RIM = 72, THICK = .34;     // the board: slices round its rim, and how thick it is
  var BOX_H = .7, LOOSE = 1.12, SHUT = 1.004;
  /* Seats in filling order. Every full pyramid (4, 20, 56, 120 boxes) is the one before it plus a skin: a wider
     ring on the floor, then the old rings again one step higher. So a box never has to move to make room. */
  var FULL = [4, 20, 56, 120];
  var SEATS = [];
  FULL.forEach(function (n, s) {
    for (var y = 0; y <= s; y++) {
      var r = s - y + .5, ring = [];
      for (var x = -r; x <= r; x++) for (var z = -r; z <= r; z++) if (Math.max(Math.abs(x), Math.abs(z)) === r) ring.push({ x: x, y: y, z: z });
      ring.sort(function (a, b) { return b.z - a.z || a.x - b.x; });     // fronts first: that is where the names are
      SEATS = SEATS.concat(ring);
    }
  });
  /* 4 → 0, 20 → 1, 56 → 2, 120 → 3 and everything between */
  function tier(n) {
    for (var s = 0, from = 0; s < 3 && n > FULL[s]; s++) from = FULL[s];
    return n <= MIN ? 0 : s - 1 + (n - from) / (FULL[s] - from);
  }
  function dishOf(i) { return DISHES[ORDERS[i % ORDERS.length]]; }

  function vehicleArt(v) {
    for (var i = 0, h = ""; i < v.count; i++) h += '<img src="assets/' + v.photo + '.webp" alt="">';
    return '<span class="fo-fleet" data-n="' + v.count + '">' + h + '</span>';
  }

  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  function boxAtlas() {
    var a = {
      board: pic("board", 900, 900), front: pic("kraft-front", 480, 336), side: pic("kraft-side", 480, 336), lid: pic("kraft-lid", 420, 420),
      shade: { w: 200, h: 200, draw: function (g) {
        g.filter = "blur(16px)"; g.fillStyle = "#1d0d06"; g.fillRect(44, 44, 112, 112); g.filter = "none";
      } },
      ground: { w: 400, h: 400, draw: function (g) {
        var r = g.createRadialGradient(200, 200, 130, 200, 200, 200);
        r.addColorStop(0, "rgba(74,38,16,.42)"); r.addColorStop(.4, "rgba(74,38,16,.12)"); r.addColorStop(1, "rgba(74,38,16,0)");
        g.fillStyle = r; g.fillRect(0, 0, 400, 400);
      } },
      // where a taller neighbour keeps the light off: darkest along the left (or back) edge
      cast: { w: 60, h: 60, draw: function (g) {
        var r = g.createLinearGradient(0, 0, 60, 0);
        r.addColorStop(0, "rgba(38,18,6,.72)"); r.addColorStop(.3, "rgba(38,18,6,.34)"); r.addColorStop(1, "rgba(38,18,6,0)");
        g.fillStyle = r; g.fillRect(-10, -10, 80, 80);
      } },
      gap: { w: 60, h: 60, draw: function (g) {
        var r = g.createLinearGradient(0, 0, 0, 60);
        r.addColorStop(0, "rgba(52,26,10,.8)"); r.addColorStop(.3, "rgba(34,16,6,.97)"); r.addColorStop(1, "rgb(26,12,5)");
        g.fillStyle = r; g.fillRect(-10, -10, 80, 80);
      } },
      // the bottom of every box, where it touches what it stands on
      foot: { w: 60, h: 60, draw: function (g) {
        var r = g.createLinearGradient(0, 60, 0, 0);
        r.addColorStop(0, "rgba(38,18,6,.6)"); r.addColorStop(.25, "rgba(38,18,6,.16)"); r.addColorStop(1, "rgba(38,18,6,0)");
        g.fillStyle = r; g.fillRect(-10, -10, 80, 80);
      } },
      label: { w: 400, h: 190, draw: function (g) {                    // a printed paper label with a hair of shadow under it
        g.shadowColor = "rgba(50,25,8,.55)"; g.shadowBlur = 7; g.shadowOffsetY = 3;
        g.fillStyle = "#fffaf0"; roundRect(g, 8, 6, 384, 174, 5); g.fill(); g.shadowColor = "transparent";
        grain(g, 8, 6, 384, 174);
        g.fillStyle = "#d7261e"; g.fillRect(8, 142, 384, 38);
        g.fillStyle = "#fffaf0"; g.font = '400 21px "Archivo Black", sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.letterSpacing = "3px";
        g.fillText("PATTY CLUB", 201, 162);
      } }
    };
    // paper is never flat: the fibres of the photographed board, very faint, over whatever is printed
    function grain(g, x, y, w, h) {
      if (!has("kraft-lid")) return;
      g.save(); g.globalAlpha = .22; g.globalCompositeOperation = "soft-light"; g.filter = "grayscale(1) contrast(3)"; g.drawImage(photos["kraft-lid"], 60, 60, w, h, x, y, w, h); g.restore();
    }
    // the rim of the board, unrolled from the photo into slices for half a turn; the other half uses them mirrored
    for (var n = 0; n < RIM / 2; n++) (function (n) {
      a["rim" + n] = { w: 60, h: 110, draw: function (g) {
        if (!has("board-rim")) return;
        var p = photos["board-rim"], w = p.naturalWidth * 2 / RIM;
        g.drawImage(p, clamp(n * w - w / 10, 0, p.naturalWidth - w * 1.2), 0, w * 1.2, 110, n ? n === RIM / 2 - 1 ? -12 : -6 : 0, -6, 72, 122);
      } };
    })(n);
    // the dish: a round die-cut sticker (white rim, one print, a lifted edge); the band on the sides is the same paper
    Object.keys(DISHES).forEach(function (d) {
      a["stick" + d] = { w: 150, h: 150, draw: function (g) {
        g.save(); g.shadowColor = "rgba(45,22,6,.6)"; g.shadowBlur = 7; g.shadowOffsetX = 3; g.shadowOffsetY = 4;
        g.fillStyle = "#fbf4e4"; g.beginPath(); g.arc(75, 75, 64, 0, 7); g.fill(); g.restore();
        g.fillStyle = DISHES[d].color; g.beginPath(); g.arc(75, 75, 57, 0, 7); g.fill();
        g.strokeStyle = "rgba(251,244,228,.85)"; g.lineWidth = 2.5; g.beginPath(); g.arc(75, 75, 48, 0, 7); g.stroke();
        g.fillStyle = "#fbf4e4"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = '400 58px "Archivo Black", sans-serif'; g.fillText(d, 75, 96);
        g.save(); g.beginPath(); g.arc(75, 75, 64, 0, 7); g.clip(); grain(g, 0, 0, 150, 150); g.restore();
        var l = g.createLinearGradient(20, 10, 130, 140); l.addColorStop(0, "rgba(255,255,255,.26)"); l.addColorStop(.45, "rgba(255,255,255,0)"); l.addColorStop(1, "rgba(30,10,0,.2)");
        g.save(); g.beginPath(); g.arc(75, 75, 64, 0, 7); g.clip(); g.fillStyle = l; g.fillRect(0, 0, 150, 150); g.restore();
      } };
      a["band" + d] = { w: 260, h: 80, draw: function (g) {
        g.save(); g.shadowColor = "rgba(45,22,6,.55)"; g.shadowBlur = 5; g.shadowOffsetY = 3; g.fillStyle = DISHES[d].color; roundRect(g, 5, 4, 250, 68, 4); g.fill(); g.restore();
        grain(g, 5, 4, 250, 68);
      } };
    });
    function word(text, px) { return { text: text, px: px, base: .35, tracking: -.03 }; }
    PEOPLE.forEach(function (p, i) { a["p" + i] = word(p, 88); });
    Object.keys(DISHES).forEach(function (d) { a["d" + d] = word(DISHES[d].name, 88); });
    return a;
  }

  var food = {
    id: "food", label: "Food",
    concept: "Feed the office: slide up the mouths, named boxes drop into a stepped tower and the camera climbs over it",
    business: "Patty Club — smash-burger catering",
    html:
      '<div class="fo" data-fo>' +
        '<canvas class="wb-canvas fo-canvas" data-canvas aria-hidden="true"></canvas>' +
        '<div class="fo-view" data-view></div>' +
        '<header class="fo-head"><span class="fo-logo">Patty Club</span><span class="fo-by">Order by 10:30<span>, lunch at 12:30</span></span></header>' +
        '<p class="fo-tag" data-tag aria-hidden="true"><b data-tag-name></b><span data-tag-dish></span></p>' +
        '<section class="fo-ask" data-ask>' +
          '<h1 id="fo-q">How many mouths?</h1>' +
          '<p class="fo-num" data-num aria-hidden="true"></p>' +
          '<div class="fo-slide">' +
            '<button type="button" data-step="1" aria-label="One more"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3V17M3 10H17"/></svg></button>' +
            '<div class="fo-rail" data-rail role="slider" tabindex="0" aria-labelledby="fo-q" aria-valuemin="' + MIN + '" aria-valuemax="' + MAX + '">' +
              '<i class="fo-fill" data-fill></i><i class="fo-knob" data-knob></i></div>' +
            '<button type="button" data-step="-1" aria-label="One less"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10H17"/></svg></button>' +
          '</div>' +
        '</section>' +
        '<section class="fo-order" data-order aria-label="Your order">' +
          '<ul class="fo-dishes" data-dishes></ul>' +
          '<div class="fo-ride" data-ride></div>' +
          '<div class="fo-who"><button type="button" data-who="-1" aria-label="Previous box"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4L6.5 10L12.5 16"/></svg></button>' +
            '<p data-who-text aria-live="polite"></p>' +
            '<button type="button" data-who="1" aria-label="Next box"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4L13.5 10L7.5 16"/></svg></button></div>' +
          '<div class="fo-pay"><p><b data-total></b><span data-each></span></p><button type="button" class="fo-go" data-go></button></div>' +
        '</section>' +
        '<section class="fo-slip" data-slip hidden>' +
          '<p class="fo-slip-top"><span>Patty Club</span><span>Delivery slip</span></p>' +
          '<h2 tabindex="-1" data-slip-title></h2>' +
          '<ul data-slip-list></ul>' +
          '<p class="fo-slip-sum"><span>Paid on account</span><b data-slip-total></b></p>' +
          '<div class="fo-slip-ride" data-slip-ride></div>' +
          '<p>Names are on the front. Ring at 12:30 and we carry it up.</p>' +
          '<button type="button" data-again>Feed another office</button>' +
        '</section>' +
      '</div>',
    prepare: load(["board", "board-rim", "kraft-front", "kraft-side", "kraft-lid", "cargo-bike", "scooter-side"]),
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var root = q("[data-fo]"), canvas = q("[data-canvas]"), viewEl = q("[data-view]"), rail = q("[data-rail]"), knob = q("[data-knob]"), fill = q("[data-fill]");
      var num = q("[data-num]"), tag = q("[data-tag]"), ask = q("[data-ask]"), order = q("[data-order]"), slip = q("[data-slip]"), whoText = q("[data-who-text]");
      var reduced = isReduced(), sc = scope(), N = 0, live = 0, vehicle = null;
      var phase = "build", spread = LOOSE, picked = -1, over = -1, turn = 0, spin = 0, drag = null, lastRun = 0, clearing = false;

      /* ---------- the boxes: seat, person and dish are fixed, only height and opacity change ---------- */
      /* light from the upper left: lids bright, right side in shade; higher lids are lighter, so the steps read from above */
      var LID = [.93, .96, .99, 1.02].map(function (v) { return [v * 1.14, v * 1.1, v * 1.04]; }), LEFT = [.98, .94, .9], RIGHT = [.8, .75, .7], BACK = [.8, .77, .74];
      var at = {};                                                    // which box stands on a seat
      SEATS.forEach(function (s, i) { at[s.x + "," + s.y + "," + s.z] = i; });
      function next(s, x, y, z) { var i = at[(s.x + x) + "," + (s.y + y) + "," + (s.z + z)]; return i == null ? -1 : i; }
      var INK = rgb("#2b1610"), CREAM = rgb("#fff8ea");
      var blocks = SEATS.map(function (seat, i) {
        var d = ORDERS[i % ORDERS.length], tint = rgb(DISHES[d].color), marks = [];
        [0, 4].forEach(function (f) {
          marks.push({ face: f, id: "front", w: 1, h: BOX_H, color: f ? BACK : [1.1, 1.05, 1] });
          marks.push({ face: f, id: "foot", w: 1, h: BOX_H });
          marks.push({ face: f, id: "label", w: .78, h: .78 * 190 / 400, y: .115 });
          marks.push({ face: f, id: "p" + i, size: .2, fit: .66, y: .155, color: INK });
        });
        [1, 2].forEach(function (f) {
          var c = f === 1 ? LEFT : RIGHT;
          marks.push({ face: f, id: "side", w: 1, h: BOX_H, color: c });
          marks.push({ face: f, id: "foot", w: 1, h: BOX_H });
          marks.push({ face: f, id: "band" + d, w: .74, h: .74 * 80 / 260, y: .115, color: c });
          marks.push({ face: f, id: "d" + d, size: .1, fit: .62, y: .118, color: CREAM });
        });
        marks.push({ face: 3, id: "lid", w: 1, h: 1, color: LID[seat.y] });
        marks.push({ face: 3, id: "stick" + d, w: .4, h: .4, x: .02 * (i % 3 - 1), y: .19 });
        marks.push({ face: 3, id: "p" + i, size: .22, fit: .86, y: -.18, color: INK, alpha: .9 });
        // the shadow of the next step up falls on this lid: light comes from the upper left
        var cast = [{ face: 3, id: "cast", w: .5, h: 1, x: -.25, alpha: 0, from: next(seat, -1, 1, 0) }];
        // and between two boxes that stand side by side it is nearly dark
        [[0, 0, 1], [1, -1, 0], [2, 1, 0], [4, 0, -1]].forEach(function (f) { cast.push({ face: f[0], id: "gap", w: 1, h: BOX_H, alpha: 0, from: next(seat, f[1], 0, f[2]) }); });
        cast = cast.filter(function (m) { return m.from > -1; });
        return { c: [0, 0, 0], alpha: 0, fill: null, marks: marks.concat(cast), cast: cast, h: 0, v: 0, on: false, bounced: false };
      });
      /* the board: the photo from above, laid flat, and its rim standing round it slice by slice */
      var table = { c: [0, 0, 0], u: [1, 0, 0], v: [0, 0, -1], id: "board", alpha: 1, color: [1.12, 1.08, 1.04] }, rim = [];
      for (var n = 0; n < RIM; n++) {
        var ang = (n + .5) / RIM * Math.PI * 2, nx = Math.sin(ang), nz = Math.cos(ang), lit = .95 + .12 * nz - .2 * nx;
        rim.push({ nx: nx, nz: nz, c: [0, -THICK / 2, 0], u: [1, 0, 0], v: [0, THICK / 2, 0], flip: n < RIM / 2 ? 1 : -1, id: "rim" + (n < RIM / 2 ? n : RIM - 1 - n), alpha: 1, color: [lit, lit * .98, lit * .96] });
      }
      var ground = { c: [0, -THICK - .01, 0], u: [1, 0, 0], v: [0, 0, -1], id: "ground", alpha: 1 };
      var shades = SEATS.filter(function (s) { return s.y === 0; }).map(function (s, i) {   // each a hair higher than the last, or they fight for depth
        return { seat: s, box: blocks[SEATS.indexOf(s)], c: [0, .004 + i * .0002, 0], u: [1.05, 0, 0], v: [0, 0, -1.05], id: "shade", alpha: 0 };
      });

      var G = {}, cam = null;
      function fit(w, h) {
        var box = root.getBoundingClientRect(), v = viewEl.getBoundingClientRect(), r = rail.getBoundingClientRect();
        G = {
          w: w, h: h, view: { x: v.left - box.left + v.width / 2, y: v.top - box.top + v.height / 2, w: v.width, h: v.height },
          wide: w >= 900, vert: r.height > r.width, len: Math.max(r.height, r.width)
        };
        if (G.wide) { G.view.x -= G.view.w * .022; G.view.w *= .94; G.view.h *= .9; G.view.y -= G.view.h * .02; }   // air between the board and the list, and over the switcher
        fitEnd();
        cam = null;                                                   // a resize cuts, it does not fly
        paintSlider();
      }
      /* where the closed tower stands: left of the slip, or above it on narrow screens */
      function fitEnd() {
        var top = slip.offsetTop || G.h * .4;                         // 0 while hidden
        G.end = G.wide ? { x: G.w * .33, y: G.h * .47, w: G.w * .5, h: G.h * .62 } : { x: G.w / 2, y: (top + 56) / 2, w: G.w * .8, h: Math.max(90, top - 76) };
      }

      var scene = WordBlocks.scene(root, {
        blocks: blocks, decals: [ground].concat(rim, table, shades), atlas: boxAtlas(), font: '"Archivo Black", sans-serif',
        size: [1, BOX_H, 1], step: .0004, solid: true, near: 2, far: 120, edge: .04, edgeWidth: 1, edgeColor: rgb("#6d421d"),
        cometColor: rgb("#d7261e"), cometHot: rgb("#d7261e"), tilt: [4, 2],
        onResize: fit, onFrame: frame, onHover: function (i) { over = i; canvas.style.cursor = i > -1 && phase === "build" ? "pointer" : ""; }
      });
      if (!scene) {                                                   // no WebGL2: the form and the slip still work
        var flat = function () { fit(root.clientWidth, root.clientHeight); };
        flat(); sc.on(global, "resize", flat);
      }

      /* ---------- frame ---------- */
      function frame(dt, now) {
        var k = 1 - Math.exp(-4 * dt), i, moving = false;
        // 1. boxes leave the hatch one by one, faster when many are waiting; the last in is the first out
        var want = clearing ? 0 : N, gap = want - live;
        if (reduced) live = want;
        else if (gap) live = gap > 0 ? Math.min(want, live + Math.max(16, gap * 3.2) * dt) : Math.max(want, live - Math.max(30, -gap * 6) * dt);
        for (i = 0; i < blocks.length; i++) {
          var b = blocks[i], s = SEATS[i], on = i < live;
          if (on !== b.on) {
            b.on = on; b.v = 0;
            if (on && b.alpha < .01) { b.h = 4.2; b.bounced = false; }
          }
          if (reduced) { b.h = 0; b.alpha = on ? 1 : 0; }
          else if (on && (b.h > 0 || b.v)) {
            b.v -= 30 * dt; b.h += b.v * dt;
            if (b.h <= 0) {
              b.h = 0;
              if (b.bounced) b.v = 0;
              else { b.v *= -.16; b.bounced = true; land(i, now); }
            }
            b.alpha = clamp((4.2 - b.h) / .9, 0, 1); moving = true;
          } else if (!on && b.alpha > 0) {
            b.v += 34 * dt; b.h += b.v * dt; b.alpha = clamp(1 - b.h / 2.6, 0, 1); moving = true;
            if (!b.alpha) b.h = b.v = 0;
          }
          for (var m = 0; m < b.cast.length; m++) { var up = blocks[b.cast[m].from]; b.cast[m].alpha = up.alpha * clamp(1 - up.h / 1.5, 0, 1) * (b.cast[m].id === "gap" ? 1 : .8); }
          b.c[0] = s.x * spread; b.c[1] = (s.y + .5) * BOX_H + b.h; b.c[2] = s.z * spread;
        }
        if (clearing && !live && !moving) { clearing = false; moving = true; }
        // 2. ordering: the gaps close
        var goal = phase === "build" ? LOOSE : SHUT;
        if (Math.abs(goal - spread) > .0005) { spread = reduced ? goal : mix(spread, goal, 1 - Math.exp(-6 * dt)); moving = true; } else spread = goal;
        // 3. camera: one number, the tier, takes it from eye level to overhead
        var to = target(), key;
        if (!cam || reduced) cam = to;
        else for (key in to) { if (Math.abs(to[key] - cam[key]) > .0008) moving = true; cam[key] = mix(cam[key], to[key], k * (phase === "build" ? 1 : .7)); }
        if (!drag && Math.abs(spin) > .002) { turn += spin * dt; spin *= Math.exp(-3.2 * dt); moving = true; }
        place();
        paintTag();
        return moving || live !== want || !!drag;
      }
      function land(i, now) {
        if (now - lastRun < 90) return;                               // a few are enough when a whole layer comes down
        lastRun = now;
        scene.comet(i, [0, 1, 0], 0, 900);
      }
      function target() {
        var done = phase === "done", box = done ? G.end : G.view, t = tier(Math.max(N, MIN));
        return {
          t: t, s: .25 * t + .75 * Math.ceil(t), ring: Math.ceil(t), x: box.x, y: box.y, w: box.w, h: box.h, turn: turn,
          pitch: done ? 24 * RAD : mix(9, 59, Math.pow(t / 3, 1.2)) * RAD,
          yaw: (done ? 33 : mix(27, 40, t / 3)) * RAD
        };
      }
      function place() {
        var side = (cam.s + 1) * spread, tall = (cam.t + 1) * BOX_H, sin = Math.sin(cam.pitch), cos = Math.cos(cam.pitch);
        var a = side * 1.38, up = ((tall + THICK * 1.6) * cos + 2 * a * sin) / 2;      // half width and half height on screen
        // far enough for that at the centre, plus the part of the table that stands closer to the camera
        var tanH = .22, dist = G.h / tanH * Math.max(a / cam.w, up / cam.h) + a * .62 * cos, tgt = [0, tall * .46, 0];
        scene.look(orbit(tgt, cam.yaw + cam.turn, cam.pitch, dist), tgt, tanH, [cam.x / G.w * 2 - 1, 1 - cam.y / G.h * 2]);
        var r = (cam.ring + 1) * spread * 1.46 + .2;                  // always wide enough for the ring being filled
        table.u[0] = r; table.v[2] = -r;
        var wide = r * Math.tan(Math.PI / RIM) * 1.004;
        rim.forEach(function (t) {
          t.c[0] = t.nx * r * .995; t.c[2] = t.nz * r * .995;
          t.u[0] = t.nz * wide * t.flip; t.u[2] = -t.nx * wide * t.flip;
        });
        ground.u[0] = r * 1.26; ground.v[2] = -r * 1.26; ground.c[0] = r * .05; ground.c[2] = r * .08;
        shades.forEach(function (d) {
          d.c[0] = d.seat.x * spread; d.c[2] = d.seat.z * spread;
          d.alpha = d.box.alpha * .5 * clamp(1 - d.box.h / 2, 0, 1);
        });
      }

      /* ---------- whose box ---------- */
      function paintTag() {
        var i = over > -1 && over < N ? over : picked, on = i > -1 && i < N && blocks[i].alpha > .9 && phase === "build";
        tag.classList.toggle("is-on", on);
        if (!on) return;
        if (tag.dataset.i !== String(i)) {
          tag.dataset.i = i;
          q("[data-tag-name]").textContent = PEOPLE[i];
          q("[data-tag-dish]").textContent = dishOf(i).name + (NOTES[i % NOTES.length] ? ", " + NOTES[i % NOTES.length] : "");
        }
        var c = blocks[i].c, p = scene.project([c[0], c[1] + BOX_H / 2, c[2]]);
        tag.style.transform = "translate(" + clamp(p[0], 110, G.w - 110).toFixed(1) + "px," + Math.max(p[1], 120).toFixed(1) + "px) translate(-50%,-100%)";
      }
      /* the top box of each pile and every box with an open front can be seen; the rest are buried */
      function open(i) {
        var s = SEATS[i];
        for (var j = 0, above = false, front = false; j < N; j++) {
          var o = SEATS[j];
          if (o.x === s.x && o.z === s.z && o.y === s.y + 1) above = true;
          if (o.x === s.x && o.y === s.y && o.z === s.z + 1) front = true;
        }
        return !above || !front;
      }
      function pick(i) {
        picked = i;
        if (scene) { scene.hold(i, cam && cam.pitch > .55 ? [0, 1, 0] : [0, 0, 1]); scene.touch(); }
        var note = i > -1 && NOTES[i % NOTES.length];
        whoText.innerHTML = i < 0 ? "Whose box? Point at one." : "<b>" + PEOPLE[i] + "</b> " + dishOf(i).name + (note ? ", " + note : "");
      }
      function browse(step) {
        var i = picked;
        for (var n = 0; n < N; n++) { i = i < 0 ? (step > 0 ? 0 : N - 1) : (i + step + N) % N; if (open(i)) break; }
        over = -1;
        pick(i);
      }

      /* ---------- the order ---------- */
      function set(n) {
        n = clamp(Math.round(n), MIN, MAX);
        if (n === N || phase !== "build") return;
        N = n;
        if (picked >= N || picked > -1 && !open(picked)) pick(-1);
        paintSlider(); paintOrder();
        if (scene) scene.touch();
      }
      function paintSlider() {
        var p = (N - MIN) / (MAX - MIN);
        if (!G.len || !N) return;
        var at = p * G.len;
        knob.style.transform = G.vert ? "translateY(" + -at + "px)" : "translateX(" + at + "px)";
        fill.style.transform = G.vert ? "scaleY(" + p + ")" : "scaleX(" + p + ")";
        num.style.transform = G.vert ? "translateY(" + -at + "px)" : "";
        num.textContent = N;
        rail.setAttribute("aria-valuenow", N);
        rail.setAttribute("aria-valuetext", N + " mouths");
      }
      function counts() {
        var c = {}, sum = 0;
        for (var i = 0; i < N; i++) { var d = ORDERS[i % ORDERS.length]; c[d] = (c[d] || 0) + 1; sum += DISHES[d].price; }
        return { by: c, sum: sum + vehicle.fee };
      }
      function rows(c) {
        return Object.keys(DISHES).filter(function (d) { return c.by[d]; }).map(function (d) {
          return '<li><i style="background:' + DISHES[d].color + '" aria-hidden="true">' + d + '</i><span>' + DISHES[d].name + '</span><b>' + c.by[d] + '</b></li>';
        }).join("");
      }
      function paintOrder() {
        var v = VEHICLES.filter(function (x) { return N <= x.max; })[0], change = v !== vehicle;
        vehicle = v;
        var c = counts();
        q("[data-dishes]").innerHTML = rows(c);
        if (change) q("[data-ride]").innerHTML = vehicleArt(v) + "<p><b>" + v.name + "</b><span>" + (v.fee ? money(v.fee) + " to your door" : "Free to your door") + "</span></p>";
        q("[data-total]").textContent = money(c.sum);
        q("[data-each]").textContent = money(c.sum / N) + " a head";
        q("[data-go]").innerHTML = "Order " + N + "<span> boxes</span>";
      }
      function send() {
        if (phase !== "build") return;
        phase = "closing"; pick(-1); over = -1; drag = null; spin = 0;
        turn = Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
        ask.inert = order.inert = true;
        root.classList.add("is-closing");
        if (scene && !reduced) {                                      // twine: one comet per step of the tower, bottom to top
          for (var i = 0; i < N; i++) if (SEATS[i].z > 0 && open(i)) scene.comet(i, [0, 0, 1], 350 + SEATS[i].y * 170 + (SEATS[i].x + 4) * 40, 1000);
          scene.touch();
        }
        sc.later(print, reduced ? 0 : 1500);
      }
      function print() {
        var c = counts();
        q("[data-slip-title]").textContent = N + " boxes, " + N + " names";
        q("[data-slip-list]").innerHTML = rows(c);
        q("[data-slip-total]").textContent = money(c.sum);
        q("[data-slip-ride]").innerHTML = vehicleArt(vehicle) + "<p><b>" + vehicle.name + "</b><span>" + vehicle.rider + "</span></p>";
        slip.hidden = false;
        fitEnd();
        phase = "done";
        root.classList.add("is-done");
        if (scene) scene.touch();
        q("[data-slip-title]").focus({ preventScroll: true });
      }
      function again() {
        slip.hidden = true;
        phase = "build"; clearing = !reduced; N = 0;
        ask.inert = order.inert = false;
        root.classList.remove("is-closing", "is-done");
        set(FIRST);
        rail.focus({ preventScroll: true });
      }

      /* ---------- input ---------- */
      var sliding = false;
      function slide(e) {
        var r = rail.getBoundingClientRect();                         // read in the event, never in the frame
        set(MIN + (G.vert ? (r.bottom - e.clientY) / r.height : (e.clientX - r.left) / r.width) * (MAX - MIN));
      }
      sc.on(rail, "pointerdown", function (e) { if (e.button) return; sliding = true; rail.setPointerCapture(e.pointerId); slide(e); });
      sc.on(rail, "pointermove", function (e) { if (sliding) slide(e); });
      sc.on(rail, "pointerup", function () { sliding = false; });
      sc.on(rail, "pointercancel", function () { sliding = false; });
      sc.on(rail, "keydown", function (e) {
        var step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10, Home: -MAX, End: MAX }[e.key];
        if (!step) return;
        e.preventDefault();
        set(N + step);
      });
      sc.on(canvas, "pointerdown", function (e) {
        if (e.button || phase !== "build") return;
        drag = { id: e.pointerId, x: e.clientX, from: e.clientX, t: e.timeStamp, moved: false };
        spin = 0;
        canvas.setPointerCapture(e.pointerId);
      });
      sc.on(canvas, "pointermove", function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        if (!drag.moved && Math.abs(e.clientX - drag.from) < 6) return;
        var d = (e.clientX - drag.x) * -.007, dt = Math.max(1, e.timeStamp - drag.t) / 1000;
        drag.moved = true; drag.x = e.clientX; drag.t = e.timeStamp;
        turn += d;
        spin = mix(spin, clamp(d / dt, -5, 5), 1 - Math.exp(-18 * dt));
        if (scene) scene.touch();
      });
      function drop(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var d = drag;
        drag = null;
        if (d.moved) { if (reduced || e.timeStamp - d.t > 90) spin = 0; return; }
        if (e.type !== "pointerup" || !scene) return;
        var hit = scene.pick(e);
        pick(hit && hit.cube !== picked ? hit.cube : -1);
      }
      sc.on(canvas, "pointerup", drop);
      sc.on(canvas, "pointercancel", drop);
      sc.on(root, "click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.step) set(N + +b.dataset.step);
        else if (b.dataset.who) browse(+b.dataset.who);
        else if (b.matches("[data-go]")) send();
        else if (b.matches("[data-again]")) again();
      });

      pick(-1);
      set(FIRST);
      return function () { sc.end(); if (scene) scene.destroy(); };
    }
  };

  /* ============================== FASHION ============================== */
  var TYPES = [
    { id: "shirt", name: "Shirt" }, { id: "trousers", name: "Trousers" }, { id: "coat", name: "Coat" },
    { id: "knit", name: "Jumper" }, { id: "dress", name: "Dress" }, { id: "jacket", name: "Jacket" }
  ];
  var DECADES = ["70s", "80s", "90s"], SIZES = ["XS", "S", "M", "L", "XL"];
  /* one shelf per kind and decade, in TYPES × DECADES order; each cubby on it holds that piece in one size */
  var SHELVES = [
    { name: "Rust linen shirt", price: 34, photo: "g-rust-shirt",
      story: "Danced in every Friday by a bus driver from Hull.", work: "Collar turned, two new buttons." },
    { name: "Blue oxford", price: 38, photo: "g-oxford",
      story: "Two sisters shared it and never agreed whose it was.", work: "Cuffs turned, so the worn edge is inside." },
    { name: "Tartan shirt", price: 32, photo: "g-tartan-shirt",
      story: "Came in with a tent peg still in the pocket.", work: "Pocket stitched back on in red." },
    { name: "Rust cords", price: 45, photo: "g-rust-cords",
      story: "Bought for a first teaching job and worn until the last.", work: "New zip, hem let down 3 cm." },
    { name: "Linen trousers", price: 42, photo: "g-linen-trousers",
      story: "One summer in Rimini, then thirty years in a drawer.", work: "Wine stain lifted, waistband relined." },
    { name: "Straight jeans", price: 62, photo: "g-jeans",
      story: "Second owner was a stonemason. You can tell.", work: "Knees backed from the inside, hem rebuilt." },
    { name: "Houndstooth coat", price: 118, photo: "g-houndstooth-coat",
      story: "Kept for weddings and one very cold football match.", work: "New lining, all three buttons resewn." },
    { name: "Camel coat", price: 135, photo: "g-camel-coat",
      story: "Left on a train, claimed, then left on another.", work: "Pocket rebuilt, one button replaced." },
    { name: "Trench coat", price: 124, photo: "g-trench",
      story: "Three house moves and not one dry Sunday.", work: "Reproofed, belt loops remade." },
    { name: "Breton jumper", price: 48, photo: "g-breton",
      story: "Bought in Brest for a ferry that never sailed.", work: "One ladder caught and closed." },
    { name: "Cable jumper", price: 56, photo: "g-jumper",
      story: "Went up Ben Nevis twice. Came down with a hole.", work: "Elbow rebuilt stitch by stitch, cuffs reknitted." },
    { name: "Green cardigan", price: 44, photo: "g-cardigan",
      story: "A birthday present, one size too hopeful.", work: "Buttonholes rebound, new neck band." },
    { name: "Striped dress", price: 52, photo: "g-striped-dress",
      story: "Sewn from deckchair canvas for a trip that got rained off.", work: "Side seams redone, sleeves let out." },
    { name: "White sundress", price: 58, photo: "g-white-dress",
      story: "Cut down from a tablecloth by someone very sure of herself.", work: "Straps replaced, skirt gathered again." },
    { name: "Satin slip", price: 74, photo: "g-slip",
      story: "Worn to one prom and, much later, one divorce party.", work: "Hem rolled by hand, one strap replaced." },
    { name: "Cord blazer", price: 68, photo: "g-cord-blazer",
      story: "Eleven years at the same school in Leeds.", work: "Elbows relined, pocket flaps reset." },
    { name: "Denim jacket", price: 72, photo: "g-denim-jacket",
      story: "Had a band name on the back. The band has asked us not to say.", work: "Sleeve darned in blue, back panel replaced." },
    { name: "Wool jacket", price: 64, photo: "g-wool-jacket",
      story: "Dog walks, mostly. It has been washed. Twice.", work: "Moth holes rewoven, new collar felt." }
  ];
  var KEPT = .85;                                                     // how far the camera stays in on a reserved cubby
  var ROWS = SHELVES.length, COLS = SIZES.length, COL = 1.004;
  /* the lift: a loop with straight runs front and back and a half turn at each end; cubbies stay upright on it */
  /* Distance along it is counted in cubbies, not in metres: a step that is one cubby high or one cubby deep. So on the
     turns, where they pass each other diagonally, they spread out by themselves and never run into each other. */
  var RUN = 2.7, TURN = 1.55, DEEP = .75, TALL = .94, ARC = [0];
  for (var q = 0; q < 240; q++) ARC.push(ARC[q] + Math.max(Math.abs(Math.cos((q + .5) / 240 * Math.PI)) / TALL, Math.sin((q + .5) / 240 * Math.PI) / DEEP) * TURN * Math.PI / 240);
  var STEP = (4 * RUN / TALL + 2 * ARC[240]) / ROWS;                  // from one shelf to the next, a little over 1
  function rail(shelves) {                                            // shelves from the front middle → [y, z]
    var a = Math.abs(shelves) * STEP, s = shelves < 0 ? -1 : 1, up = RUN / TALL, lo = 0, hi = 240, mid;
    if (a <= up) return [s * a * TALL, 0];
    if (a >= up + ARC[240]) return [s * (RUN - (a - up - ARC[240]) * TALL), -2 * TURN];
    while (hi - lo > 1) { mid = lo + hi >> 1; if (ARC[mid] < a - up) lo = mid; else hi = mid; }
    var k = (lo + (a - up - ARC[lo]) / (ARC[hi] - ARC[lo])) / 240 * Math.PI;
    return [s * (RUN + TURN * Math.sin(k)), TURN * (Math.cos(k) - 1)];
  }
  function wrap(d) { return d - ROWS * Math.round(d / ROWS); }        // the short way round
  function radios(name, list, on) {
    return list.map(function (v, i) {
      return '<label><input type="radio" name="' + name + '" value="' + i + '"' + (i === on ? " checked" : "") + '><span>' + (v.name || v) + '</span></label>';
    }).join("");
  }

  var fashion = {
    id: "fashion", label: "Fashion",
    concept: "The stockroom lift: ask for a piece and the oak cubbies cycle round like a paternoster until yours opens at the front",
    business: "Second Seam — circular resale & repair",
    html:
      '<div class="sl" data-sl>' +
        '<canvas class="wb-canvas sl-canvas" data-canvas aria-hidden="true"></canvas>' +
        '<span class="sl-logo">Second Seam</span>' +
        '<div class="sl-view" data-view></div>' +
        '<div class="sl-panel">' +
          '<p class="sl-floor" aria-hidden="true"><svg viewBox="0 0 20 20" data-arrow><path d="M10 16L2 5H18Z"/></svg><b data-floor></b><span data-floor-name></span></p>' +
          '<form class="sl-form" data-form>' +
            '<h1>What shall we <em>bring down?</em></h1>' +
            '<fieldset class="sl-what"><legend>Piece</legend>' + radios("what", TYPES, 2) + '</fieldset>' +
            '<fieldset class="sl-keys"><legend>Size</legend>' + radios("size", SIZES, 2) + '</fieldset>' +
            '<fieldset class="sl-keys"><legend>Decade</legend>' + radios("decade", DECADES, 1) + '</fieldset>' +
            '<button type="submit" class="sl-go">Bring it down</button>' +
          '</form>' +
          '<section class="sl-piece" data-piece hidden>' +
            '<h2 tabindex="-1" data-name></h2>' +
            '<p class="sl-size" data-size></p>' +
            '<p data-story></p><p data-work></p>' +
            '<b class="sl-price" data-price></b>' +
            '<p class="sl-kept" data-kept hidden></p>' +
            '<div class="sl-acts"><button type="button" class="sl-go" data-keep></button><button type="button" data-back></button></div>' +
          '</section>' +
        '</div>' +
        '<p class="sl-sr" role="status" data-status></p>' +
      '</div>',
    prepare: load(["cubby-back", "cubby-left", "cubby-right", "cubby-top", "cubby-floor", "cubby-frame", "cubby-side", "cubby-label", "hanger"].concat(SHELVES.map(function (s) { return s.photo; }))),
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var root = q("[data-sl]"), canvas = q("[data-canvas]"), viewEl = q("[data-view]"), form = q("[data-form]"), piece = q("[data-piece]"), status = q("[data-status]");
      var floor = q("[data-floor]"), floorName = q("[data-floor-name]"), arrow = q("[data-arrow]"), keep = q("[data-keep]"), back = q("[data-back]");
      var reduced = isReduced(), sc = scope(), G = {};
      /* pos = the shelf at the front (a real number while moving). near, door, dim: 0 → 1 */
      var pos = 6.35, vel = 0, goal = null, near = 0, door = 0, dim = 0, rush = 0, cx = 0;
      var state = "idle", ask = null, held = null, kept = {}, drag = null, hands = false, floorAt = -1;

      var INK = rgb("#1f1d1b"), RUST = rgb("#b5532f");
      var GLASS = [[1, .99, .96, .07], null, null, null, null, null];
      /* One oak cubby, photographed and taken apart: its back, its four inner walls (each with the light and the shade it
         had in the photo), its front frame. `inner` marks are only seen from inside; the plain side is only seen from
         outside, where no neighbour stands against it. */
      // Walls lie flush on their faces and meet in the corners; any overlap would show in the next cubby.
      function wall(face, w, h, id, lit) { return { outer: false, flush: true, face: face, id: id, w: w + .002, h: h + .002, inner: [lit, lit, lit] }; }
      function outside(face, w, h, lit) { return { face: face, id: "side", w: w + .004, h: h, color: [lit, lit * .985, lit * .96] }; }
      var blocks = [];
      SHELVES.forEach(function (s, r) {
        SIZES.forEach(function (size, c) {
          var marks = [
            { face: 0, id: "g" + r, w: .7, h: .74, y: .06, lift: -.36 },
            { face: 0, id: "h" + r, w: .7, h: .74, x: .05, y: .03, lift: .02 - DEEP },
            { face: 0, id: "kept", w: .34, h: .109, x: .27, y: .33, alpha: 0, door: true },
            wall(4, 1, TALL, "back", 1.12), wall(1, DEEP, TALL, "left", 1.08), wall(2, DEEP, TALL, "right", 1.12), wall(3, 1, DEEP, "top", 1), wall(5, 1, DEEP, "floor", 1.12),
            outside(3, 1, DEEP, 1.06), outside(5, 1, DEEP, .45),
            { face: 0, id: "frame", w: 1.004, h: TALL, lift: -.003 },
            { face: 0, id: "plate", w: .9, h: .15, y: -TALL / 2 + .09, lift: -.0025 },
            { face: 0, id: "n" + r, size: .098, fit: .56, x: -.035, y: -TALL / 2 + .093, color: INK },
            { face: 0, id: "s" + c, size: .058, x: .325 - (size.length - 1) * .015, y: -TALL / 2 + .092, color: RUST }
          ];
          if (c === 0) marks.push(outside(1, DEEP, TALL, .92));
          if (c === COLS - 1) marks.push(outside(2, DEEP, TALL, .8), { face: 2, id: "y" + r % 3, size: .16, color: INK, alpha: .72 });
          blocks.push({ c: [0, 0, 0], alpha: 1, tint: 1, fill: GLASS, swing: 0, row: r, col: c, marks: marks });
        });
      });

      function fit(w, h) {
        var box = root.getBoundingClientRect(), v = viewEl.getBoundingClientRect();
        G = { w: w, h: h, vx: v.left - box.left + v.width / 2, vy: v.top - box.top + v.height / 2, vw: v.width, vh: v.height };
      }
      // the garment on its wooden hanger; the hook reaches the top of the cell, which is the ceiling of the cubby
      function hang(g, w, h, name) {
        if (!has(name)) return;
        var i = photos[name], top = h * .13, k = Math.min(w * .96 / i.naturalWidth, (h - top) * .86 / i.naturalHeight), iw = i.naturalWidth * k, ih = i.naturalHeight * k;
        if (has("hanger")) { var p = photos.hanger, ph = h * .205, pw = ph * p.naturalWidth / p.naturalHeight; g.drawImage(p, (w - pw) / 2, 0, pw, ph); }
        g.drawImage(i, (w - iw) / 2, top, iw, ih);
      }
      function items() {
        var a = {
          back: { w: 480, h: 451, draw: function (g) { if (has("cubby-back")) { g.translate(480, 0); g.scale(-1, 1); g.drawImage(photos["cubby-back"], 0, 0, 480, 451); } } },   // seen from the front, so mirrored
          left: pic("cubby-left", 200, 410), right: pic("cubby-right", 200, 410), top: pic("cubby-top", 480, 220), floor: pic("cubby-floor", 480, 220),
          side: pic("cubby-side", 480, 451), frame: pic("cubby-frame", 640, 602), plate: pic("cubby-label", 840, 140),
          kept: { w: 300, h: 96, draw: function (g) {
            g.fillStyle = "#b5532f"; g.fillRect(0, 0, 300, 96);
            g.fillStyle = "#f6f1e7"; g.font = '500 50px "IBM Plex Mono", monospace'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Reserved", 150, 51);
          } }
        };
        // things of one height together: the atlas is packed in rows
        SHELVES.forEach(function (s, r) {
          a["g" + r] = { w: 400, h: 423, draw: function (g, w, h) { hang(g, w, h, s.photo); } };
        });
        SHELVES.forEach(function (s, r) { a["n" + r] = { text: s.name, px: 80, tracking: 0, base: .3 }; });
        SHELVES.forEach(function (s, r) {
          a["h" + r] = { w: 110, h: 116, draw: function (g, w, h) {      // its shadow on the back panel
            g.filter = "brightness(0) blur(5px) opacity(.5)"; hang(g, w, h, s.photo); g.filter = "none";
          } };
        });
        SIZES.forEach(function (s, c) { a["s" + c] = { text: s, px: 90, tracking: 0, base: .35, font: '"IBM Plex Mono", monospace', weight: 500 }; });
        DECADES.forEach(function (d, i) { a["y" + i] = { text: "19" + d, px: 110, tracking: 0, base: .33 }; });
        return a;
      }
      var scene = WordBlocks.scene(root, {
        blocks: blocks, atlas: items(), font: '"Instrument Serif", Georgia, serif',
        size: [1, TALL, DEEP], step: .0008, solid: true, open: true, near: 1, far: 60, edge: .02, edgeWidth: 1, edgeColor: rgb("#4a2c10"),
        comets: true, cometColor: RUST, cometHot: RUST, tilt: [5, 3],
        onResize: fit, onFrame: frame,
        onHover: function (i) { canvas.style.cursor = i > -1 && state === "idle" ? "pointer" : ""; }
      });
      /* ---------- frame ---------- */
      function ease(v, to, rate, dt) { return reduced || Math.abs(to - v) < .0006 ? to : mix(v, to, 1 - Math.exp(-rate * dt)); }
      function frame(dt) {
        if (goal !== null) {
          var d = wrap(goal - pos);
          if (reduced || Math.abs(d) < .004 && Math.abs(vel) < .2) { pos = goal; vel = 0; goal = null; arrive(); }
          else if (near < .06) {                                      // the camera is out of the way: run
            // as fast as still allows a stop at the right shelf
            var want = Math.sign(d) * Math.min(6, Math.sqrt(2 * 5 * Math.abs(d)) + .02);
            vel += clamp(want - vel, -9 * dt, 9 * dt);
            if (Math.abs(vel * dt) > Math.abs(d)) vel = d / dt;
            pos += vel * dt;
          }
        } else if (state === "idle" && !drag) {
          // nobody asking: a paternoster never quite stops. After a push by hand it settles on a shelf
          if (hands) {
            vel *= Math.exp(-3 * dt);
            pos += vel * dt;
            if (Math.abs(vel) < .4) { vel = 0; pos = ease(pos, Math.round(pos), 7, dt); }
          } else if (!reduced) pos += .16 * dt;
        }
        var open = state === "open", shut = state === "kept";
        rush = ease(rush, clamp(Math.abs(vel) / 6, 0, 1), 3, dt);
        near = ease(near, (open || shut) && goal === null ? (shut ? KEPT : 1) : 0, open || shut ? 3 : 5, dt);
        dim = ease(dim, open || shut ? 1 : 0, 5, dt);
        door = ease(door, open && near > .6 ? 1 : 0, open ? 3.4 : 9, dt);
        if (!ask && !door && near < .02) held = null;                 // shut and back in the wall: one of many again
        cx = ease(cx, held !== null ? (held % COLS - 2) * COL : 0, 4, dt);
        layout();
        camera();
        paintFloor();
        return goal !== null || !!drag || state === "idle" && (!reduced || hands && pos !== Math.round(pos)) ||
          rush > .001 || dim !== (open || shut ? 1 : 0) || near !== (open ? 1 : shut ? KEPT : 0) || door !== (open ? 1 : 0);
      }
      function layout() {
        for (var i = 0; i < blocks.length; i++) {
          var b = blocks[i], p = rail(wrap(b.row - pos)), me = held === i;
          b.c[0] = (b.col - 2) * COL; b.c[1] = p[0]; b.c[2] = p[1];
          b.tint = me ? 1 : 1 - .62 * dim * smooth(near * 1.4);        // the others step back into the dark
          b.swing = me ? -door * 1.95 : 0;
          var piece = b.marks[0], big = me ? 1 + door * .12 : 1;       // an open cubby holds its piece out to you
          piece.lift = me ? -.36 + door * .24 : -.36; piece.w = .7 * big; piece.h = .74 * big; piece.y = .06 - .37 * (big - 1);
          b.marks[2].alpha = kept[i] ? 1 : 0;
        }
      }
      function camera() {
        var far = Math.max(6.1 / (G.vh / G.h), 5.9 * (G.h / G.vw)) * (1 + rush * .34), close = Math.max(1.42 / (G.vh / G.h), 1.55 * (G.h / G.vw));
        var n = smooth(near), tanH = .2, tall = far * Math.pow(close / far, n);   // world units over the canvas height
        var tgt = [cx * n, mix(-.1, .02, n), mix(-.9, .3, n)], yaw = mix(29 + rush * 13, 9, n) * RAD, pitch = mix(10 + rush * 4, 3, n) * RAD;
        scene.look(orbit(tgt, yaw, pitch, tall / 2 / tanH), tgt, tanH, [G.vx / G.w * 2 - 1, 1 - G.vy / G.h * 2]);
      }
      function paintFloor() {
        var r = ((Math.round(pos) % ROWS) + ROWS) % ROWS;
        arrow.style.transform = vel < -.1 ? "rotate(180deg)" : "";
        arrow.style.opacity = Math.abs(vel) > .1 ? 1 : .35;
        if (r === floorAt) return;
        floorAt = r;
        floor.textContent = (r + 1 < 10 ? "0" : "") + (r + 1);
        floorName.textContent = SHELVES[r].name + ", 19" + DECADES[r % 3];
      }

      /* ---------- asking ---------- */
      function call(row, col) {
        sc.clearTimers();                                             // asked again before the last panel came up
        ask = { row: row, col: col, i: row * COLS + col };
        held = ask.i;
        state = "coming"; hands = false; drag = null; goal = row;
        root.classList.add("is-running");
        root.classList.remove("is-near");
        status.textContent = "Bringing down shelf " + (row + 1) + ".";
        if (!scene) { goal = null; pos = row; paintFloor(); arrive(); return; }   // no WebGL2: the answer without the lift
        scene.hold(ask.i, [0, 0, 1]);                                 // the cubby on its way lights up
        scene.touch();
      }
      function arrive() {
        if (state === "leaving") state = "idle";
        if (state !== "coming") return;
        state = kept[ask.i] ? "kept" : "open";
        root.classList.remove("is-running");
        root.classList.add("is-near");
        paintPiece();
        sc.later(function () {
          form.hidden = true; piece.hidden = false;
          status.textContent = "";
          q("[data-name]").focus({ preventScroll: true });
        }, reduced || !scene ? 0 : 650);
        if (scene) scene.touch();
      }
      function paintPiece() {
        var s = SHELVES[ask.row], isKept = state === "kept";
        q("[data-name]").textContent = s.name;
        q("[data-size]").textContent = "Size " + SIZES[ask.col] + ", 19" + DECADES[ask.row % 3];
        q("[data-story]").textContent = s.story; q("[data-work]").textContent = s.work;
        q("[data-price]").textContent = "£" + s.price;
        q("[data-kept]").textContent = "Yours until Saturday, 6 pm. Ask for shelf " + (ask.row + 1) + ", cubby " + SIZES[ask.col] + ", at 14 Mill Lane.";
        q("[data-story]").hidden = q("[data-work]").hidden = isKept; q("[data-kept]").hidden = !isKept;
        keep.textContent = isKept ? "Ask for something else" : "Reserve it";
        back.textContent = isKept ? "Let it go" : "Send it back up";
        root.classList.toggle("is-kept", isKept);
      }
      function leave(up) {
        var from = ask.row;
        state = "idle"; ask = null;
        piece.hidden = true; form.hidden = false;
        root.classList.remove("is-kept", "is-near");
        if (scene) { scene.hold(null); scene.touch(); }
        hands = false;
        if (up) { state = "leaving"; goal = from - 2; if (!scene) { goal = null; state = "idle"; } }
        form.querySelector("input[name=what]:checked").focus({ preventScroll: true });
      }

      /* ---------- input ---------- */
      function value(name) { return +form.querySelector("input[name=" + name + "]:checked").value; }
      function check(name, v) { form.querySelector('input[name=' + name + '][value="' + v + '"]').checked = true; }
      sc.on(form, "submit", function (e) { e.preventDefault(); call(value("what") * 3 + value("decade"), value("size")); });
      sc.on(keep, "click", function () {
        if (state === "kept") { leave(false); return; }
        kept[ask.i] = true; state = "kept"; paintPiece();
        q("[data-name]").focus({ preventScroll: true });
        if (scene) { scene.touch(); if (!reduced) scene.comet(ask.i, [0, 0, 1], 500, 1800); }
      });
      sc.on(back, "click", function () {
        if (state === "kept") { delete kept[ask.i]; state = "open"; paintPiece(); keep.focus({ preventScroll: true }); if (scene) scene.touch(); }
        else leave(true);
      });
      sc.on(canvas, "pointerdown", function (e) {
        if (e.button || state !== "idle" && state !== "leaving") return;
        state = "idle"; goal = null;
        drag = { id: e.pointerId, y: e.clientY, from: e.clientY, t: e.timeStamp, moved: false };
        vel = 0;
        canvas.setPointerCapture(e.pointerId);
      });
      sc.on(canvas, "pointermove", function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        if (!drag.moved && Math.abs(e.clientY - drag.from) < 6) return;
        var d = (e.clientY - drag.y) / G.vh * 5.6, dt = Math.max(1, e.timeStamp - drag.t) / 1000;
        drag.moved = hands = true; drag.y = e.clientY; drag.t = e.timeStamp;
        pos += d;
        vel = mix(vel, clamp(d / dt, -9, 9), 1 - Math.exp(-18 * dt));
        scene.touch();
      });
      function drop(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var d = drag;
        drag = null;
        scene.touch();
        if (d.moved) { if (reduced || e.timeStamp - d.t > 90) vel = 0; return; }
        var hit = e.type === "pointerup" && scene.pick(e);            // point at a cubby and it is the one you asked for
        if (!hit) return;
        var b = blocks[hit.cube];
        check("what", Math.floor(b.row / 3)); check("decade", b.row % 3); check("size", b.col);
        call(b.row, b.col);
      }
      sc.on(canvas, "pointerup", drop);
      sc.on(canvas, "pointercancel", drop);

      paintFloor();
      return function () { sc.end(); if (scene) scene.destroy(); };
    }
  };

  global.WordBlocksVariants = [original, food, fashion];
})(window);
