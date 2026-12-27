/*
 * C2 Lenses — concept variants.
 * Same camera, cursor push, reveal stagger, pulse, 3D word ring and lighten-masked headline. By role:
 *   the "lenses"      gradient circles forming "C2"  → round lenses, each holding its piece of one burger photo → photographed buttons filling a shirt
 *   fixed background  blue + peach gradients         → ketchup + mustard               → rust + charcoal
 *   photos            keynote / installation          → cook at the pass / burger drop    → tailor / mending weekend
 * The markup (copy) for each variant is a <template> in index.html; this file holds the canvas options.
 *
 * window.C2LensesVariants = [{ id, label, concept, business, vsBg, fonts, options | prepare() → Promise(options) }]
 */
(function (global) {
  "use strict";

  var DPR = Math.min(global.devicePixelRatio || 1, 2);
  function load(src) {
    return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; });
  }
  function sheet(size) { var c = document.createElement("canvas"); c.width = c.height = Math.ceil(size); return c; }
  /* nearest to where the camera starts first, so the opening screen fills at once */
  function outward(list, from) {
    return list.sort(function (a, b) { return Math.hypot(a.x - from[0], a.y - from[1]) - Math.hypot(b.x - from[0], b.y - from[1]); });
  }
  function points(list) { return list.map(function (p) { return [p.x, p.y]; }); }

  /* ---------- Patty Club: 44 lenses over one photo of a burger. Each keeps its own piece when it is pushed away ---------- */
  var BURGER_W = 780, LENS = 98, FOOD_CAM = [-90, 190];
  var ROWS = [[258, 6], [156, 8], [52, 8], [-52, 8], [-156, 8], [-258, 6]];   // y, how many
  function burger() {
    return load("assets/burger-tall.webp").then(function (img) {
      var k = BURGER_W / img.width, list = [];
      ROWS.forEach(function (r) { for (var i = 0; i < r[1]; i++) list.push({ x: (i - (r[1] - 1) / 2) * 107, y: r[0] }); });
      outward(list, FOOD_CAM);
      var px = DPR / k;                                                 // sprite pixels per world unit, enough for the opening close-up
      list.forEach(function (p) {
        var R = LENS * px, c = sheet(R * 2), g = c.getContext("2d"), s = k * px * 1.05;   // 1.05: a lens enlarges a little
        g.beginPath(); g.arc(R, R, R - 1, 0, Math.PI * 2); g.save(); g.clip();
        g.fillStyle = "rgba(255,243,223,.07)"; g.fillRect(0, 0, R * 2, R * 2);
        g.drawImage(img, R - (p.x + BURGER_W / 2) * px * 1.05, R - (img.height * k / 2 - p.y) * px * 1.05, img.width * s, img.height * s);
        var glass = g.createRadialGradient(R * .9, R * .85, R * .6, R, R, R);
        glass.addColorStop(0, "rgba(40,10,4,0)"); glass.addColorStop(.8, "rgba(40,10,4,.07)"); glass.addColorStop(1, "rgba(40,10,4,.24)");
        g.fillStyle = glass; g.fillRect(0, 0, R * 2, R * 2);
        g.restore();
        var rim = g.createLinearGradient(0, 0, R * 2, R * 2);          // light from the upper left
        rim.addColorStop(0, "rgba(255,243,223,.75)"); rim.addColorStop(.45, "rgba(255,243,223,.12)"); rim.addColorStop(1, "rgba(255,243,223,.3)");
        g.strokeStyle = rim; g.lineWidth = 1.2 * px; g.beginPath(); g.arc(R, R, R - px, 0, Math.PI * 2); g.stroke();
        p.art = c;
      });
      return {
        logo: points(list), radius: LENS, zoomFrom: 1.7, camFrom: FOOD_CAM, composite: "source-over", alpha: 1, stagger: .035,
        drawShape: function (g, R, i) { g.drawImage(list[i].art, -R, -R, R * 2, R * 2); }
      };
    });
  }

  /* ---------- Second Seam: a shirt filled with real buttons ---------- */
  var B = 15.5, STEP = 29.5, SHIRT_CAM = [96, 60];
  var NECK = [[-98, 242], [-52, 206], [0, 194], [52, 206], [98, 242]], CUFF = [[438, 34], [358, -48]];
  var OUTLINE = NECK.concat([[204, 226], [318, 168]], CUFF, [[264, 66], [264, -274], [-264, -274], [-264, 66]],
    CUFF.slice().reverse().map(function (p) { return [-p[0], p[1]]; }), [[-318, 168], [-204, 226]]);
  function inside(x, y) {
    for (var i = 0, j = OUTLINE.length - 1, hit = false; i < OUTLINE.length; j = i++) {
      var a = OUTLINE[i], b = OUTLINE[j];
      if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
    }
    return hit;
  }
  function near(x, y, line) {                                          // distance to a line of points
    var best = 1e9;
    for (var i = 1; i < line.length; i++) {
      var a = line[i - 1], dx = line[i][0] - a[0], dy = line[i][1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
      best = Math.min(best, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t));
    }
    return best;
  }
  function shirt() {
    return Promise.all(["navy", "pearl", "mustard", "terracotta"].map(function (n) { return load("assets/button-" + n + ".webp"); })).then(function (photos) {
      var list = [], S = 320, R = S / 2;
      function add(x, y, kind, size) { list.push({ x: x, y: y, kind: kind, size: size || 1, turn: Math.abs(Math.round(x * 3 + y * 7)) % 8 }); }
      // the edge first: one row of buttons that follows the outline, pearl on the collar, the cuffs and the hem
      var edge = OUTLINE.concat([OUTLINE[0]]), left = 0;
      for (var i = 1; i < edge.length; i++) {
        var a = edge[i - 1], b = edge[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (var d = left; d < len; d += STEP) {
          var ex = a[0] + (b[0] - a[0]) * d / len, ey = a[1] + (b[1] - a[1]) * d / len;
          add(ex, ey, near(Math.abs(ex), ey, NECK) < 9 || near(Math.abs(ex), ey, CUFF) < 9 || ey < -262 ? 1 : 0);
        }
        left = d - len;
      }
      // then the cloth: rows of navy with one mustard patch
      for (var row = -11; row <= 10; row++) {
        for (var col = -17; col <= 17; col++) {
          var x = (col + (row & 1 ? .5 : 0)) * STEP, y = row * STEP * .87 - 6;
          if (inside(x, y) && near(x, y, edge) > STEP * .74 && x) add(x, y, Math.hypot(x - 156, y + 128) < 48 ? 2 : 0);
        }
      }
      for (i = 0; i < 8; i++) add(0, 160 - i * 56, 3, 1.3);                                   // and eight to do it up
      outward(list, SHIRT_CAM);
      list.sort(function (a, b) { return (a.kind === 3) - (b.kind === 3); });                 // the placket lies on top
      var art = {};                                                                           // photo + its shadow, a few turns of each
      list.forEach(function (p) {
        var id = p.key = p.kind + "/" + p.turn;
        if (art[id]) return;
        var c = art[id] = sheet(S * 1.25), g = c.getContext("2d");
        g.shadowColor = "rgba(18,8,4,.6)"; g.shadowBlur = R * .14; g.shadowOffsetX = R * .05; g.shadowOffsetY = R * .1;
        g.translate(c.width / 2, c.height / 2); g.rotate((p.turn - 4) * .05);              // small turns only: the light stays upper left
        g.drawImage(photos[p.kind], -R, -R, S, S);
        if (p.kind === 1) { g.shadowColor = "transparent"; g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(120,96,64,.14)"; g.fillRect(-R, -R, S, S); }   // never lighter than the masked card
      });
      return {
        logo: points(list), radius: B, zoomFrom: 6.2, camFrom: SHIRT_CAM, composite: "source-over", alpha: 1, stagger: .004,
        drawShape: function (g, r, i) { var p = list[i], d = r * 1.25 * p.size; g.drawImage(art[p.key], -d, -d, d * 2, d * 2); }
      };
    });
  }

  global.C2LensesVariants = [
    { id: "original", label: "Original", concept: "Gradient lenses forming C2", business: "Creative-business conference", vsBg: "rgba(20,20,20,.84)", options: {} },
    {
      id: "food", label: "Food", concept: "Forty-four lenses, each with its piece of one giant burger; the camera starts on the sesame seeds", business: "Patty Club — a weekly burger drop", vsBg: "rgba(43,22,16,.88)",
      fonts: ["400 40px 'Archivo Black'", "400 16px 'Space Mono'"], prepare: burger
    },
    {
      id: "fashion", label: "Fashion", concept: "Four hundred buttons fill a shirt; the camera starts among them", business: "Second Seam — a weekend of repair", vsBg: "rgba(31,29,27,.86)",
      fonts: ["italic 40px 'Instrument Serif'", "400 40px 'Instrument Serif'", "400 16px 'IBM Plex Mono'"], prepare: shirt
    }
  ];
})(window);
