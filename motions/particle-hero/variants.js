/*
 * Particle Relief Hero — concept variants.
 * Same engine, same sampling, birth and hover maths. By role:
 *   the relief      gold bird bas-relief (image)  → smash burger relief (drawn)      → trench coat on a hanger (drawn)
 *   the red accent  red crest                     → ketchup drips                     → the mending thread + needle eye
 *   palette         gold on night blue            → bun gold on grill brown           → linen on indigo
 * The reliefs are drawn in code into a 920×515 canvas: luminance on black (brighter = denser particles),
 * pure #ff0000 = accent particles — the same contract as the source image.
 *
 * window.ParticleHeroVariants = [{ id, label, concept, business, theme, copy, options }]
 */
(function (global) {
  "use strict";

  var W = 920, H = 515;
  function canvas() {
    var c = document.createElement("canvas");
    c.width = W; c.height = H;
    var g = c.getContext("2d");
    g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    g.lineJoin = "round"; g.lineCap = "round";
    return { c: c, g: g };
  }
  function vgrad(g, y0, y1, stops) {
    var gr = g.createLinearGradient(0, y0, 0, y1);
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); });
    return gr;
  }
  function hgrad(g, x0, x1, stops) {
    var gr = g.createLinearGradient(x0, 0, x1, 0);
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); });
    return gr;
  }
  function rand(seed) { var s = seed; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }


  /* ---------- Food (new form): the delivery map ---------- */
  function drawMap() {
    var k = canvas(), g = k.g, r = rand(5);
    // blocks: grey city grid, brightness = density
    for (var y = 20; y < H - 20; y += 46) for (var x = 20; x < W - 20; x += 62) {
      var v = 70 + Math.floor(r() * 90); g.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
      g.fillRect(x + 4, y + 4, 54 - r() * 14, 38 - r() * 12);
    }
    // river and park (dark = few particles)
    g.strokeStyle = "#000"; g.lineWidth = 34;
    g.beginPath(); g.moveTo(-10, 380); g.bezierCurveTo(260, 300, 420, 470, 930, 360); g.stroke();
    g.fillStyle = "#1c1c1c"; g.beginPath(); g.ellipse(700, 140, 90, 60, 0.3, 0, 7); g.fill();
    // main roads: bright
    g.strokeStyle = "#f4f4f4"; g.lineWidth = 9;
    [[0, 160, 920, 210], [300, 0, 340, 515], [600, 0, 560, 515], [0, 470, 920, 430]].forEach(function (l) { g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); g.stroke(); });
    // delivery radius ring
    g.strokeStyle = "#d8d8d8"; g.lineWidth = 4; g.setLineDash([10, 10]);
    g.beginPath(); g.arc(330, 190, 230, 0, 7); g.stroke(); g.setLineDash([]);
    // route + pins in pure red (accent)
    g.strokeStyle = "#ff0000"; g.lineWidth = 10;
    g.beginPath(); g.moveTo(330, 190); g.lineTo(320, 300); g.lineTo(460, 322); g.lineTo(566, 300); g.lineTo(580, 400); g.stroke();
    g.fillStyle = "#ff0000"; [[330, 190, 22], [580, 400, 16]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], p[2], 0, 7); g.fill(); });
    g.fillStyle = "#fff"; g.beginPath(); g.arc(330, 190, 9, 0, 7); g.fill();
    return k.c;
  }

  /* ---------- Fashion (new form): the sewing pattern sheet ---------- */
  function drawPattern() {
    var k = canvas(), g = k.g;
    // faint paper grid
    g.strokeStyle = "#2a2a2a"; g.lineWidth = 1;
    for (var x = 0; x < W; x += 23) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (var y = 0; y < H; y += 23) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    function piece(pts, fill) {
      g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath();
      g.fillStyle = fill; g.fill();
      g.strokeStyle = "#ffffff"; g.lineWidth = 5; g.stroke();
      // cut line just outside: pure red accent, dashed
      g.save(); g.strokeStyle = "#ff0000"; g.lineWidth = 5; g.setLineDash([16, 10]);
      g.translate(0, 0); g.stroke(); g.restore();
    }
    piece([[60, 40], [250, 40], [280, 90], [270, 470], [60, 470]], "#8a8a8a");             // back
    piece([[320, 40], [470, 60], [500, 110], [480, 470], [320, 470]], "#a8a8a8");         // front
    piece([[560, 60], [720, 40], [880, 60], [860, 230], [580, 230]], "#6c6c6c");         // sleeve
    piece([[580, 290], [860, 290], [850, 360], [590, 360]], "#c4c4c4");                  // collar
    piece([[600, 400], [840, 400], [840, 470], [600, 470]], "#9a9a9a");                  // pocket
    // grain arrows + notches
    g.strokeStyle = "#ffffff"; g.lineWidth = 4;
    [[165, 120, 165, 400], [400, 130, 400, 410], [720, 90, 720, 200]].forEach(function (a) {
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[2], a[3]); g.stroke();
      g.beginPath(); g.moveTo(a[0] - 12, a[1] + 16); g.lineTo(a[0], a[1]); g.lineTo(a[0] + 12, a[1] + 16); g.stroke();
    });
    return k.c;
  }

  /* ---------- Food: smash burger relief ---------- */
  function drawBurger() {
    var k = canvas(), g = k.g, cx = W / 2, r = rand(11);

    // steam: faint wisps (low luminance = sparse particles)
    g.strokeStyle = "#3a3a3a"; g.lineWidth = 7;
    [-70, 0, 70].forEach(function (dx, i) {
      g.beginPath(); g.moveTo(cx + dx, 120);
      g.bezierCurveTo(cx + dx - 26, 92, cx + dx + 26, 70, cx + dx - 6 + i * 4, 30); g.stroke();
    });

    // bottom bun
    g.fillStyle = vgrad(g, 380, 452, [[0, "#d8d8d8"], [0.5, "#9a9a9a"], [1, "#4a4a4a"]]);
    g.beginPath(); g.roundRect(cx - 214, 382, 428, 70, [10, 10, 40, 40]); g.fill();

    // lettuce
    g.fillStyle = "#8f8f8f";
    g.beginPath(); g.moveTo(cx - 236, 376);
    for (var i = 0; i <= 14; i++) g.quadraticCurveTo(cx - 236 + i * 34 - 17, 400 + (i % 2 ? 6 : -4), cx - 236 + i * 34, 372 + (i % 2) * 8);
    g.lineTo(cx + 240, 362); g.lineTo(cx - 236, 362); g.closePath(); g.fill();

    // patty with char marks (black gaps = no particles)
    g.fillStyle = vgrad(g, 300, 362, [[0, "#a0a0a0"], [0.45, "#6c6c6c"], [1, "#3c3c3c"]]);
    g.beginPath(); g.roundRect(cx - 236, 298, 472, 64, 32); g.fill();
    g.strokeStyle = "#000"; g.lineWidth = 5;
    for (i = 0; i < 9; i++) { var x = cx - 190 + i * 48; g.beginPath(); g.moveTo(x - 12, 318 + (i % 2) * 6); g.lineTo(x + 12, 334 + (i % 2) * 6); g.stroke(); }
    for (i = 0; i < 160; i++) { g.fillStyle = r() < 0.5 ? "#000" : "#b5b5b5"; g.fillRect(cx - 220 + r() * 440, 304 + r() * 52, 3, 3); }

    // cheese: bright, with drips over the patty
    g.fillStyle = vgrad(g, 284, 350, [[0, "#ffffff"], [1, "#cfcfcf"]]);
    g.beginPath(); g.moveTo(cx - 228, 284); g.lineTo(cx + 228, 284); g.lineTo(cx + 228, 300);
    [[0.9, 46], [0.72, 18], [0.55, 58], [0.38, 22], [0.2, 40], [0.06, 12]].forEach(function (d) {
      var x = cx - 228 + 456 * d[0];
      g.lineTo(x + 16, 300); g.quadraticCurveTo(x + 16, 300 + d[1], x, 300 + d[1]); g.quadraticCurveTo(x - 16, 300 + d[1], x - 16, 300);
    });
    g.lineTo(cx - 228, 300); g.closePath(); g.fill();

    // top bun: domed, lit from the top-left
    g.save();
    g.beginPath(); g.moveTo(cx - 226, 282);
    g.bezierCurveTo(cx - 238, 150, cx - 110, 118, cx, 118);
    g.bezierCurveTo(cx + 110, 118, cx + 238, 150, cx + 226, 282); g.closePath();
    g.fillStyle = vgrad(g, 118, 282, [[0, "#f4f4f4"], [0.55, "#b8b8b8"], [1, "#5a5a5a"]]); g.fill();
    g.clip();
    var hl = g.createRadialGradient(cx - 80, 160, 10, cx - 80, 160, 190);
    hl.addColorStop(0, "rgba(255,255,255,.55)"); hl.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = hl; g.fillRect(0, 0, W, H);
    g.restore();
    // sesame: bright seeds with a black rim so they read as separate
    for (i = 0; i < 26; i++) {
      var a = r() * Math.PI, rad = 0.25 + r() * 0.7;
      var sx = cx + Math.cos(a) * 190 * rad * (r() < 0.5 ? -1 : 1), sy = 262 - Math.sin(a) * 120 * (0.35 + rad * 0.6);
      g.save(); g.translate(sx, sy); g.rotate(r() * 1.4 - 0.7);
      g.beginPath(); g.ellipse(0, 0, 9, 4.5, 0, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill();
      g.lineWidth = 2.5; g.strokeStyle = "#000"; g.stroke(); g.restore();
    }

    // black gaps between the layers so each one reads as its own band of particles
    g.strokeStyle = "#000"; g.lineWidth = 7;
    g.beginPath(); g.moveTo(cx - 250, 284); g.lineTo(cx + 250, 284); g.stroke();
    g.beginPath(); g.moveTo(cx - 250, 381); g.lineTo(cx + 250, 381); g.stroke();

    // ketchup: pure red = accent particles (drips off the patty, a splash on the board)
    g.fillStyle = "#ff0000";
    [[-150, 58], [-40, 40], [96, 66], [176, 34]].forEach(function (d) {
      var x = cx + d[0];
      g.beginPath(); g.moveTo(x - 22, 360); g.lineTo(x + 22, 360);
      g.quadraticCurveTo(x + 10, 360 + d[1] * 0.6, x + 8, 360 + d[1]); g.arc(x, 360 + d[1], 8, 0, Math.PI); g.quadraticCurveTo(x - 10, 360 + d[1] * 0.6, x - 22, 360); g.fill();
    });
    g.beginPath(); g.ellipse(cx + 250, 470, 44, 12, -0.1, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(cx + 308, 462, 7, 0, Math.PI * 2); g.fill();
    return k.c;
  }

  /* ---------- Fashion: trench coat on a hanger, mended with a red thread ---------- */
  function drawCoat() {
    var k = canvas(), g = k.g, cx = W / 2;
    // hanger hook + bar
    g.strokeStyle = "#e6e6e6"; g.lineWidth = 7;
    g.beginPath(); g.moveTo(cx, 66); g.lineTo(cx, 44); g.arc(cx + 16, 44, 16, Math.PI, Math.PI * 1.9); g.stroke();
    g.lineWidth = 9; g.beginPath(); g.moveTo(cx - 150, 112); g.quadraticCurveTo(cx, 50, cx + 150, 112); g.stroke();

    // coat body (the trench silhouette, 2.1× the hang-tag drawing)
    var P = new Path2D("M70 10 L130 10 L150 22 L178 40 L194 150 L174 155 L160 72 L160 214 L40 214 L40 72 L26 155 L6 150 L22 40 L50 22 Z");
    g.save(); g.translate(cx - 210, 52); g.scale(2.1, 2.1);
    g.fillStyle = hgrad(g, 0, 200, [[0, "#3c3c3c"], [0.3, "#d6d6d6"], [0.5, "#f2f2f2"], [0.72, "#b0b0b0"], [1, "#3a3a3a"]]);
    g.fill(P);
    // seams & lapels as black gaps; belt as a brighter band
    g.strokeStyle = "#000"; g.lineWidth = 2.4;
    g.stroke(new Path2D("M70 10 L100 70 L130 10 M100 70 L100 214 M40 72 L40 214 M160 72 L160 214 M58 30 L72 60 M142 30 L128 60"));
    g.fillStyle = "#ffffff"; g.fillRect(40, 118, 120, 13);
    g.strokeStyle = "#000"; g.lineWidth = 1.6; g.strokeRect(40, 118, 120, 13); g.strokeRect(92, 116, 16, 17);
    [[86, 92], [114, 92], [86, 158], [114, 158]].forEach(function (b) {
      g.beginPath(); g.arc(b[0], b[1], 5, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 1.6; g.stroke();
    });
    // the mend: pure red running stitch along the hem + a patch on the elbow
    g.strokeStyle = "#ff0000"; g.lineWidth = 4.5; g.setLineDash([7, 5]);
    g.beginPath(); g.moveTo(46, 202); g.lineTo(154, 202); g.stroke();
    g.beginPath(); g.moveTo(172, 108); g.lineTo(186, 146); g.stroke();
    g.setLineDash([]);
    g.restore();

    // needle (bright) + thread (red) running off it
    g.strokeStyle = "#ffffff"; g.lineWidth = 5;
    g.beginPath(); g.moveTo(cx + 250, 210); g.lineTo(cx + 330, 410); g.stroke();
    g.lineWidth = 2; g.strokeStyle = "#000"; g.beginPath(); g.ellipse(cx + 254, 220, 1.6, 5, -0.38, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = "#ff0000"; g.lineWidth = 7;
    g.beginPath(); g.moveTo(cx + 254, 220);
    g.bezierCurveTo(cx + 210, 140, cx + 330, 120, cx + 300, 260);
    g.bezierCurveTo(cx + 280, 350, cx + 200, 430, cx + 120, 478); g.stroke();
    return k.c;
  }

  global.ParticleHeroVariants = [
    {
      id: "original",
      label: "Original",
      concept: "Gold bird relief, red crest",
      business: "Luxury lacquer & gold atelier",
      theme: { "--ph-bg": "#070a1a", "--ph-bg-glow": "#171c3d", "--ph-ink": "#f4eadb", "--ph-gold": "#e2bd6e",
        "--ph-serif": "\"Bodoni Moda\", \"Bodoni 72\", Didot, Georgia, serif", "--ph-sans": "\"Space Grotesk\", Helvetica, Arial, sans-serif" },
      vsBg: "rgba(7,10,26,.84)",
      copy: { nav: ["Collection", "Atelier", "Enquire"], eyebrow: "Lacquer &amp; Gold", title: "GRUS", sub: "Stillness, in full flight.", hint: "Move to polish the gold" },
      options: { image: "assets/relief.webp" }
    },
    {
      id: "food",
      label: "Food",
      concept: "A delivery map in particles: the route and pins are the accent",
      business: "Patty Club — smash-burger delivery + weekly club",
      theme: { "--ph-bg": "#160b07", "--ph-bg-glow": "#3d1a0e", "--ph-ink": "#fff3df", "--ph-gold": "#f2b705",
        "--ph-serif": "\"Archivo Black\", \"Arial Black\", sans-serif", "--ph-sans": "\"Space Mono\", ui-monospace, monospace" },
      vsBg: "rgba(43,22,16,.88)",
      copy: { nav: ["Menu", "Zones", "Order"], eyebrow: "Patty Club · Delivery check", title: "25 MIN", sub: "Kemang kitchen → your door. You are inside the zone.", hint: "Move over the map to light up the streets" },
      options: { source: drawMap, fitWidth: 0.56, fitHeight: 0.8, offsetX: 0.2, offsetY: 0, colors: { base: "#e9a447", highlight: "#fff3df", accent: "#d7261e" } }
    },
    {
      id: "fashion",
      label: "Fashion",
      concept: "A sewing pattern sheet in particles: the cut lines are the accent",
      business: "Second Seam — circular fashion: buy, mend, resell",
      theme: { "--ph-bg": "#11172a", "--ph-bg-glow": "#2f3e5c", "--ph-ink": "#f3eee4", "--ph-gold": "#d9b8a3",
        "--ph-serif": "\"Instrument Serif\", Georgia, serif", "--ph-sans": "\"IBM Plex Mono\", ui-monospace, monospace" },
      vsBg: "rgba(17,23,42,.86)",
      copy: { nav: ["Patterns", "Repairs", "Sell"], eyebrow: "Second Seam · Pattern Nº 07", title: "Field Trench", sub: "Five pieces, cut from the 1987 original. Size M.", hint: "Trace the pieces with your cursor" },
      options: { source: drawPattern, fitWidth: 0.58, fitHeight: 0.8, offsetX: 0.19, offsetY: 0, colors: { base: "#e4dccd", highlight: "#ffffff", accent: "#d0643f" } }
    }
  ];
})(window);
