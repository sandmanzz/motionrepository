/*
 * Card Helix — concept variants.
 * Same engine (motion.js), same helix maths. Each variant swaps the *card language* to fit a business:
 *   original  playing cards        agency "trusted by" wall
 *   food      kitchen order tickets  smash-burger delivery club (Patty Club)
 *   fashion   garment hang tags      circular-fashion resale & repair label (Second Seam)
 * The faces are drawn in code through options.face / options.backFace, so no image assets are needed.
 *
 * window.CardHelixVariants = [{ id, label, concept, business, theme, copy, options }]
 */
(function (global) {
  "use strict";

  /* ================= shared canvas helpers ================= */
  function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  function spaced(g, px) { if ("letterSpacing" in g) g.letterSpacing = px + "px"; }
  function rand(seed) { var s = seed * 9301 + 49297; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function dashed(g, x1, y, x2, color, dash) {
    g.save(); g.strokeStyle = color; g.lineWidth = 2; g.setLineDash(dash || [6, 6]);
    g.beginPath(); g.moveTo(x1, y); g.lineTo(x2, y); g.stroke(); g.restore();
  }
  function leader(g, label, value, x1, x2, y, font) {
    g.font = font; g.textAlign = "left"; g.fillText(label, x1, y);
    g.textAlign = "right"; g.fillText(value, x2, y);
    var a = x1 + g.measureText(label).width + 10, b = x2 - g.measureText(value).width - 10;
    g.save(); g.setLineDash([2, 6]); g.lineWidth = 2; g.beginPath(); g.moveTo(a, y - 5); g.lineTo(b, y - 5); g.stroke(); g.restore();
  }
  function fitLines(g, text, maxW) {
    var words = String(text).split(" "), lines = [""];
    words.forEach(function (w) {
      var t = lines[lines.length - 1] ? lines[lines.length - 1] + " " + w : w;
      if (g.measureText(t).width > maxW && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = t;
    });
    return lines;
  }

  /* ================= FOOD — Patty Club order tickets ================= */
  var FOOD = {
    paper: "#fffaf0", ink: "#2b1610", muted: "#9b7356", red: "#d7261e", mustard: "#f2b705",
    bun: "#e9a447", bunDark: "#c97f2a", patty: "#5a2e1a", plant: "#4f5a2a", cheese: "#f6c431",
    lettuce: "#6dbb3f", tomato: "#e2412f", bacon: "#b2432b", onion: "#f3e6f0", pickle: "#8aa83a"
  };
  var MONO = "'Space Mono', ui-monospace, monospace", BLACK = "'Archivo Black', 'Arial Black', sans-serif";

  function ticketPath(g, w, h) {                    // zig-zag torn top & bottom, like a printer ticket
    var t = 12, n = 16, s = w / n, i;
    g.beginPath(); g.moveTo(0, t);
    for (i = 0; i < n; i++) { g.lineTo(i * s + s / 2, 0); g.lineTo((i + 1) * s, t); }
    g.lineTo(w, h - t);
    for (i = n; i > 0; i--) { g.lineTo(i * s - s / 2, h); g.lineTo((i - 1) * s, h - t); }
    g.closePath();
  }

  /* burger layers, bottom → top; each draws inside [y − h, y] at width w around cx */
  var LAYERS = {
    "bun-bottom": { h: 34, draw: function (g, cx, y, w) { rr(g, cx - w / 2, y - 34, w, 34, [6, 6, 18, 18]); fillStroke(g, FOOD.bun); } },
    patty: { h: 30, draw: function (g, cx, y, w, k) {
      rr(g, cx - w * 0.53, y - 30, w * 1.06, 30, 15); fillStroke(g, k && k.plant ? FOOD.plant : FOOD.patty);
      g.save(); g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 3;
      for (var i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(cx + i * w * 0.18 - 10, y - 20); g.lineTo(cx + i * w * 0.18 + 10, y - 12); g.stroke(); }
      g.restore();
    } },
    cheese: { h: 8, draw: function (g, cx, y, w) {
      var x0 = cx - w * 0.52, x1 = cx + w * 0.52;
      g.beginPath(); g.moveTo(x0, y - 8); g.lineTo(x1, y - 8); g.lineTo(x1, y);
      [[0.86, 22], [0.7, 6], [0.52, 30], [0.36, 8], [0.18, 18], [0.06, 4]].forEach(function (d) {
        var x = x0 + (x1 - x0) * d[0]; g.lineTo(x + 9, y); g.quadraticCurveTo(x + 9, y + d[1], x, y + d[1]); g.quadraticCurveTo(x - 9, y + d[1], x - 9, y);
      });
      g.lineTo(x0, y); g.closePath(); fillStroke(g, FOOD.cheese);
    } },
    lettuce: { h: 14, draw: function (g, cx, y, w) {
      var x0 = cx - w * 0.56, n = 9, s = w * 1.12 / n;
      g.beginPath(); g.moveTo(x0, y - 12);
      for (var i = 0; i < n; i++) g.quadraticCurveTo(x0 + s * (i + 0.5), y + 8, x0 + s * (i + 1), y - 6 + (i % 2) * -6);
      g.lineTo(cx + w * 0.56, y - 14); g.lineTo(x0, y - 14); g.closePath(); fillStroke(g, FOOD.lettuce);
    } },
    tomato: { h: 14, draw: function (g, cx, y, w) {
      rr(g, cx - w * 0.5, y - 14, w * 0.48, 14, 7); fillStroke(g, FOOD.tomato);
      rr(g, cx + w * 0.02, y - 14, w * 0.48, 14, 7); fillStroke(g, FOOD.tomato);
    } },
    bacon: { h: 12, draw: function (g, cx, y, w) {
      g.beginPath(); var x0 = cx - w * 0.55, n = 6, s = w * 1.1 / n; g.moveTo(x0, y - 6);
      for (var i = 0; i < n; i++) g.quadraticCurveTo(x0 + s * (i + 0.5), y - 6 + (i % 2 ? 9 : -9), x0 + s * (i + 1), y - 6);
      g.save(); g.lineWidth = 16; g.strokeStyle = FOOD.ink; g.stroke(); g.lineWidth = 10; g.strokeStyle = FOOD.bacon; g.stroke(); g.restore();
    } },
    pickle: { h: 10, draw: function (g, cx, y, w) {
      [-0.32, 0, 0.32].forEach(function (f) { g.beginPath(); g.ellipse(cx + f * w, y - 5, w * 0.12, 7, 0, 0, Math.PI * 2); fillStroke(g, FOOD.pickle); });
    } },
    onion: { h: 8, draw: function (g, cx, y, w) {
      [-0.25, 0.08, 0.36].forEach(function (f) { g.beginPath(); g.ellipse(cx + f * w, y - 4, w * 0.14, 6, 0, 0, Math.PI * 2); fillStroke(g, FOOD.onion); });
    } },
    "bun-top": { h: 78, draw: function (g, cx, y, w) {
      g.beginPath(); g.moveTo(cx - w * 0.52, y);
      g.bezierCurveTo(cx - w * 0.56, y - 70, cx - w * 0.2, y - 80, cx, y - 80);
      g.bezierCurveTo(cx + w * 0.2, y - 80, cx + w * 0.56, y - 70, cx + w * 0.52, y); g.closePath(); fillStroke(g, FOOD.bun);
      g.save(); g.clip(); g.fillStyle = FOOD.bunDark; g.globalAlpha = 0.35; g.fillRect(cx - w, y - 14, w * 2, 14); g.restore();
      var r = rand(7); g.fillStyle = FOOD.paper; g.strokeStyle = FOOD.ink; g.lineWidth = 2;
      for (var i = 0; i < 11; i++) {
        var a = r() * Math.PI, rad = r() * 0.8;
        var x = cx + Math.cos(a) * w * 0.42 * rad * (r() < 0.5 ? -1 : 1), yy = y - 24 - Math.sin(a) * 44 * (0.4 + rad * 0.6);
        g.save(); g.translate(x, yy); g.rotate(r() * 1.2 - 0.6); g.beginPath(); g.ellipse(0, 0, 6, 3.2, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore();
      }
    } }
  };
  function fillStroke(g, fill) { g.fillStyle = fill; g.fill(); g.lineWidth = 4; g.lineJoin = "round"; g.strokeStyle = FOOD.ink; g.stroke(); }

  function drawBurger(g, cx, base, w, layers, kind) {
    var y = base;
    layers.forEach(function (name) { var L = LAYERS[name]; L.draw(g, cx, y, w, kind); y -= L.h - 3; });
    return y;
  }

  function foodFace(g, w, h, item) {
    g.save(); ticketPath(g, w, h); g.fillStyle = FOOD.paper; g.fill(); g.clip();
    g.fillStyle = FOOD.ink; g.textAlign = "center"; g.textBaseline = "alphabetic";
    spaced(g, 6); g.font = "700 22px " + MONO; g.fillText("PATTY CLUB", w / 2, 60); spaced(g, 0);
    g.fillStyle = FOOD.muted; g.font = "400 16px " + MONO; g.fillText("ORDER #" + item.no + "  ·  " + item.time, w / 2, 88);
    dashed(g, 26, 108, w - 26, FOOD.muted);

    // the burger (ground shadow first)
    g.fillStyle = "rgba(43,22,16,.12)"; g.beginPath(); g.ellipse(w / 2, 318, 120, 10, 0, 0, Math.PI * 2); g.fill();
    drawBurger(g, w / 2, 316, (item.scale || 1) * 230, item.layers, item);
    if (item.stamp) {
      g.save(); g.translate(w - 78, 150); g.rotate(-0.28); g.strokeStyle = FOOD.red; g.fillStyle = FOOD.red; g.globalAlpha = 0.9;
      g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 42, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 35, 0, Math.PI * 2); g.stroke();
      g.font = "26px " + BLACK; g.textBaseline = "middle"; g.fillText(item.stamp, 0, 2); g.restore();
    }

    g.fillStyle = FOOD.ink; g.textBaseline = "alphabetic"; g.font = "38px " + BLACK;
    var lines = fitLines(g, item.label.toUpperCase(), w - 60);
    lines.forEach(function (l, i) { g.fillText(l, w / 2, 380 + i * 40); });
    var y = 380 + (lines.length - 1) * 40 + 28;
    dashed(g, 26, y, w - 26, FOOD.muted);
    leader(g, "1× " + item.short, item.price, 34, w - 34, y + 32, "700 17px " + MONO);
    g.fillStyle = FOOD.muted; leader(g, item.note, item.kcal, 34, w - 34, y + 58, "400 15px " + MONO);

    // barcode
    var r = rand(item.no), x = 70;
    g.fillStyle = FOOD.ink;
    while (x < w - 70) { var bw = 2 + Math.floor(r() * 4); g.fillRect(x, h - 76, bw, 32); x += bw + 2 + Math.floor(r() * 4); }
    g.font = "400 13px " + MONO; g.textAlign = "center"; g.fillText("SMASHED TO ORDER", w / 2, h - 24);
    g.restore();
  }

  function foodBack(g, w, h) {
    g.save(); ticketPath(g, w, h); g.fillStyle = "#fff6e5"; g.fill(); g.clip();
    g.fillStyle = "rgba(215,38,30,.5)";                     // diner gingham: rows + columns overlap darker
    for (var i = 0; i < w; i += 50) g.fillRect(i, 0, 25, h);
    for (i = 0; i < h; i += 50) g.fillRect(0, i, w, 25);
    g.beginPath(); g.arc(w / 2, h / 2, 96, 0, Math.PI * 2); g.fillStyle = FOOD.red; g.fill();
    g.lineWidth = 8; g.strokeStyle = "#fff6e5"; g.stroke();
    g.beginPath(); g.arc(w / 2, h / 2, 80, 0, Math.PI * 2); g.lineWidth = 2; g.stroke();
    g.fillStyle = "#fff6e5"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "64px " + BLACK; g.fillText("PC", w / 2, h / 2 - 4);
    spaced(g, 4); g.font = "700 14px " + MONO; g.fillText("EST. 2026", w / 2, h / 2 + 44); spaced(g, 0);
    g.restore();
  }

  /* ================= FASHION — Second Seam hang tags ================= */
  var FAB = { paper: "#f3eee4", panel: "#e3dccd", ink: "#1f1d1b", muted: "#7a7065", terra: "#b5532f", cord: "#d9c9ad" };
  var SERIF = "'Instrument Serif', Georgia, serif", PLEX = "'IBM Plex Mono', ui-monospace, monospace";

  function tagPath(g, w, h) {
    var c = 64, r = 16;
    g.beginPath(); g.moveTo(c, 0); g.lineTo(w - c, 0); g.lineTo(w, c); g.lineTo(w, h - r);
    g.quadraticCurveTo(w, h, w - r, h); g.lineTo(r, h); g.quadraticCurveTo(0, h, 0, h - r); g.lineTo(0, c); g.closePath();
  }
  function punch(g, w, ring) {
    g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(w / 2, 56, 15, 0, Math.PI * 2); g.fill(); g.restore();
    g.beginPath(); g.arc(w / 2, 56, 24, 0, Math.PI * 2); g.lineWidth = 5; g.strokeStyle = ring; g.stroke();
  }
  function cord(g, w) {                                        // the string runs through the hole into the texture margin
    g.save(); g.lineCap = "round";
    [[FAB.ink, 7], [FAB.cord, 4]].forEach(function (s) {
      g.strokeStyle = s[0]; g.lineWidth = s[1]; g.beginPath(); g.moveTo(w / 2, 50);
      g.bezierCurveTo(w / 2 + 6, 10, w / 2 + 50, 0, w / 2 + 34, -58); g.stroke();
      g.beginPath(); g.moveTo(w / 2, 50); g.bezierCurveTo(w / 2 - 10, 14, w / 2 - 40, -10, w / 2 - 20, -58); g.stroke();
    });
    g.restore();
  }

  /* garment silhouettes in a 200×220 box (SVG path syntax → Path2D) */
  var GARMENTS = {
    trench: { body: "M70 10 L130 10 L150 22 L178 40 L194 150 L174 155 L160 72 L160 214 L40 214 L40 72 L26 155 L6 150 L22 40 L50 22 Z",
      lines: "M70 10 L100 70 L130 10 M100 70 L100 214 M40 120 L160 120 M40 132 L160 132", dots: [[86, 92], [114, 92], [86, 158], [114, 158]], stitch: "M48 200 L152 200" },
    slip: { body: "M78 56 Q100 66 122 56 L130 100 L168 214 L32 214 L70 100 Z",
      lines: "M72 6 L78 56 M128 6 L122 56 M70 100 Q100 110 130 100", dots: [], stitch: "M128 8 L122 54" },
    denim: { body: "M60 14 L140 14 L176 34 L196 150 L174 156 L160 74 L160 170 L40 170 L40 74 L26 156 L4 150 L24 34 Z",
      lines: "M60 14 L80 44 L100 30 L120 44 L140 14 M100 30 L100 170 M54 80 L88 80 L88 106 L54 106 Z M112 80 L146 80 L146 106 L112 106 Z M40 154 L160 154", dots: [[100, 64], [100, 100], [100, 136]], stitch: "M8 138 L26 142" },
    knit: { body: "M64 18 Q100 34 136 18 L176 34 L194 176 L170 180 L158 80 L158 200 L42 200 L42 80 L30 180 L6 176 L24 34 Z",
      lines: "M64 18 Q100 46 136 18 M42 184 L158 184 M60 184 L60 200 M80 184 L80 200 M100 184 L100 200 M120 184 L120 200 M140 184 L140 200 M72 70 L80 82 L88 70 M112 70 L120 82 L128 70 M92 110 L100 122 L108 110", dots: [], stitch: "M8 164 L30 168" },
    trouser: { body: "M50 10 L150 10 L172 214 L112 214 L100 80 L88 214 L28 214 Z",
      lines: "M50 26 L150 26 M76 26 L70 130 M124 26 L130 130 M100 26 L100 70", dots: [[100, 18]], stitch: "M34 200 L84 200" },
    shirt: { body: "M66 16 L134 16 L172 36 L192 120 L172 126 L158 70 L158 210 L42 210 L42 70 L28 126 L8 120 L28 36 Z",
      lines: "M66 16 L84 40 L100 26 L116 40 L134 16 M100 26 L100 210 M118 70 L144 70 L144 92 L118 92 Z", dots: [[100, 60], [100, 96], [100, 132], [100, 168]], stitch: "M70 18 L84 38" }
  };
  function drawGarment(g, type, cx, cy) {
    var G = GARMENTS[type], s = 1.05;
    g.save(); g.translate(cx - 100 * s, cy - 110 * s); g.scale(s, s);
    g.lineJoin = "round"; g.lineCap = "round";
    var body = new Path2D(G.body);
    g.fillStyle = FAB.panel; g.fill(body); g.strokeStyle = FAB.ink; g.lineWidth = 3.6; g.stroke(body);
    g.lineWidth = 2.4; g.stroke(new Path2D(G.lines));
    G.dots.forEach(function (d) { g.beginPath(); g.arc(d[0], d[1], 3.4, 0, Math.PI * 2); g.fillStyle = FAB.ink; g.fill(); });
    g.setLineDash([5, 5]); g.strokeStyle = FAB.terra; g.lineWidth = 3; g.stroke(new Path2D(G.stitch));   // the visible mend
    g.restore();
  }

  function fashionFace(g, w, h, item) {
    g.save(); tagPath(g, w, h); g.fillStyle = FAB.paper; g.fill(); g.clip();
    g.fillStyle = FAB.ink; g.textAlign = "center"; g.textBaseline = "alphabetic";
    spaced(g, 7); g.font = "500 18px " + PLEX; g.fillText("SECOND SEAM", w / 2, 122); spaced(g, 2);
    g.fillStyle = FAB.muted; g.font = "400 12px " + PLEX; g.fillText("PRE-LOVED · MENDED · RESOLD", w / 2, 146); spaced(g, 0);
    drawGarment(g, item.garment, w / 2, 288);
    g.fillStyle = FAB.ink; g.font = "italic 50px " + SERIF;
    var lines = fitLines(g, item.label, w - 56);
    lines.forEach(function (l, i) { g.fillText(l, w / 2, 450 + i * 46); });
    var y = 450 + (lines.length - 1) * 46 + 40;
    g.fillStyle = FAB.ink;
    [["SIZE", item.size], ["FIBRE", item.fibre], ["LIFE", item.life], ["MENDED", item.mended]].forEach(function (r, i) {
      leader(g, r[0], r[1], 32, w - 32, y + i * 26, "500 14px " + PLEX);
    });
    // stitched band with the price
    var by = h - 70;
    g.fillStyle = FAB.terra; g.fillRect(0, by, w, 70);
    dashed(g, 14, by + 9, w - 14, "rgba(243,238,228,.7)", [7, 6]);
    g.fillStyle = FAB.paper; g.textAlign = "left"; g.font = "38px " + SERIF; g.fillText(item.price, 28, h - 18);
    g.textAlign = "right"; g.font = "500 13px " + PLEX; g.fillText("Nº " + item.no, w - 28, h - 24);
    g.restore();
    punch(g, w, FAB.terra);
    cord(g, w);
  }

  function fashionBack(g, w, h) {
    g.save(); tagPath(g, w, h); g.fillStyle = FAB.terra; g.fill(); g.clip();
    g.globalAlpha = 0.1; g.fillStyle = "#000";                // woven texture
    for (var i = 0; i < h; i += 5) g.fillRect(0, i, w, 1.5);
    g.fillStyle = "#fff"; for (i = 0; i < w; i += 5) g.fillRect(i, 0, 1.5, h);
    g.globalAlpha = 1;
    g.strokeStyle = "rgba(243,238,228,.55)"; g.setLineDash([7, 6]); g.lineWidth = 2; tagPath(g, w, h);
    g.save(); g.translate(w * 0.06, h * 0.04); g.scale(0.88, 0.92); tagPath(g, w, h); g.restore(); g.stroke(); g.setLineDash([]);
    g.fillStyle = FAB.paper; g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.font = "italic 150px " + SERIF; g.fillText("Ss", w / 2, h / 2 + 50);
    spaced(g, 5); g.font = "500 14px " + PLEX; g.fillText("MADE TO LAST TWICE", w / 2, h / 2 + 110); spaced(g, 0);
    g.restore();
    punch(g, w, FAB.paper);
    cord(g, w);
  }

  /* ================= the variants ================= */
  global.CardHelixVariants = [
    {
      id: "original",
      label: "Original",
      concept: "Playing cards",
      business: "Agency — client logos dealt as a deck",
      theme: { bg: "#ffffff", fg: "#111111", muted: "#777777", rule: "#dddddd", btnBg: "#111111", btnFg: "#ffffff",
        display: "'DM Serif Display', Georgia, serif", displayStyle: "normal", body: "Inter, Helvetica, Arial, sans-serif", vsBg: "rgba(18,18,18,.82)" },
      copy: {
        eyebrow: "Trusted by incredible companies",
        title: "Making good brands great with motion",
        text: "The difference between good and great is in the details. Let us make your brand great together.",
        cta: "Book a Call",
        stats: [["20+", "Brands worked with"], ["3m+", "New customers acquired"], ["9", "Motions in this library"]]
      },
      options: {
        items: [
          { label: "Arunika", suit: "♠" }, { label: "Stride Lab", suit: "♦" }, { label: "Terraco", suit: "♣" },
          { label: "Miko", suit: "♥" }, { label: "Lens Pavilion", suit: "♠" }, { label: "Haute Vallée", suit: "♦" }
        ],
        viewHeight: 900, radius: 300, cardWidth: 200, cardHeight: 280
      }
    },
    {
      id: "food",
      label: "Food",
      concept: "Pick your smash: drag the helix, it snaps to one burger, add it to the bag",
      business: "Patty Club — order from the rail",
      theme: { bg: "#d7261e", fg: "#fff3df", muted: "#ffd9c9", rule: "#f08a7e", btnBg: "#fff3df", btnFg: "#2b1610",
        display: "'Archivo Black', 'Arial Black', sans-serif", displayStyle: "normal", body: "'Space Mono', ui-monospace, monospace", vsBg: "rgba(43,22,16,.86)" },
      copy: { eyebrow: "", title: "", text: "", cta: "", stats: [] },
      extra: '<div class="chf-name" aria-hidden="true" data-front-name>Classic</div>' +
        '<div class="chf-bag">Bag <b data-bag>0</b></div>' +
        '<div class="chf-bar"><span class="chf-hint">Drag the rail to choose</span><b data-front-price>$8.50</b><button type="button" data-add>Add to bag</button></div>',
      options: {
        items: [
          { label: "Classic Smash", short: "CLASSIC", price: "$8.50", note: "PICKLES ON", kcal: "640 KCAL", no: "0412", time: "12:41",
            layers: ["bun-bottom", "patty", "cheese", "lettuce", "tomato", "bun-top"] },
          { label: "Double Down", short: "DOUBLE", price: "$11.00", note: "EXTRA CHEESE", kcal: "980 KCAL", no: "0413", time: "12:42",
            layers: ["bun-bottom", "patty", "cheese", "patty", "cheese", "bun-top"] },
          { label: "Hot Honey", short: "HOT HONEY", price: "$10.00", note: "CHILLI GLAZE", kcal: "720 KCAL", no: "0414", time: "12:44", stamp: "HOT",
            layers: ["bun-bottom", "lettuce", "patty", "cheese", "pickle", "bun-top"] },
          { label: "Garden Smash", short: "GARDEN", price: "$9.50", note: "PLANT PATTY", kcal: "520 KCAL", no: "0415", time: "12:46", plant: true,
            layers: ["bun-bottom", "lettuce", "patty", "tomato", "onion", "bun-top"] },
          { label: "Bacon Stack", short: "BACON", price: "$12.00", note: "SMOKED BACON", kcal: "1040 KCAL", no: "0416", time: "12:47",
            layers: ["bun-bottom", "patty", "cheese", "bacon", "patty", "cheese", "bun-top"], scale: 0.94 },
          { label: "Little Slider", short: "SLIDER", price: "$6.00", note: "KIDS SIZE", kcal: "380 KCAL", no: "0417", time: "12:49",
            layers: ["bun-bottom", "patty", "cheese", "bun-top"], scale: 0.78 }
        ],
        viewHeight: 900, radius: 300, cardWidth: 200, cardHeight: 300,
        speed: 0, snap: true, depthDim: 0.5, edgeBlur: 14,
        fonts: ["40px 'Archivo Black'", "700 22px 'Space Mono'", "400 16px 'Space Mono'"],
        face: foodFace, backFace: foodBack
      },
      // demo wiring: the front card drives the big name, the price and the bag
      after: function (helix, items) {
        var name = document.querySelector("[data-front-name]"), price = document.querySelector("[data-front-price]");
        var bag = document.querySelector("[data-bag]"), add = document.querySelector("[data-add]"), n = 0;
        helix.onFront = function (i) { name.textContent = items[i].short; price.textContent = items[i].price; };
        function onAdd() { n++; bag.textContent = n; bag.parentNode.classList.remove("is-bump"); void bag.offsetWidth; bag.parentNode.classList.add("is-bump"); helix.goto(1); }
        add.addEventListener("click", onAdd);
        return function () { add.removeEventListener("click", onAdd); };
      }
    },
    {
      id: "fashion",
      label: "Fashion",
      concept: "One coat, four owners: scroll turns the helix through its life",
      business: "Second Seam — provenance for every piece",
      theme: { bg: "#ece6da", fg: "#1f1d1b", muted: "#6f675c", rule: "#cbbfab", btnBg: "#1f1d1b", btnFg: "#ece6da",
        display: "'Instrument Serif', Georgia, serif", displayStyle: "italic", body: "'IBM Plex Mono', ui-monospace, monospace", vsBg: "rgba(31,29,27,.84)" },
      copy: { eyebrow: "", title: "", text: "", cta: "", stats: [] },
      extra: '<div class="chk-story"><span class="chk-kicker">The Field Trench · Nº 0217</span><h2 data-owner-title>1987, Glasgow</h2>' +
        '<p data-owner-text></p><ol class="chk-steps" data-owner-steps><li></li><li></li><li></li><li></li></ol><a href="#" class="chk-cta">Be the fifth owner · €140</a></div>',
      options: {
        items: [
          { label: "Owner one, 1987", garment: "trench", size: "M", fibre: "COTTON GABARDINE", life: "1ST", mended: "—", price: "1987", no: "0217" },
          { label: "Owner two, 1999", garment: "trench", size: "M", fibre: "COTTON GABARDINE", life: "2ND", mended: "BUTTONS", price: "1999", no: "0217" },
          { label: "Owner three, 2012", garment: "trench", size: "M", fibre: "COTTON GABARDINE", life: "3RD", mended: "HEM", price: "2012", no: "0217" },
          { label: "Owner four, 2026", garment: "trench", size: "M", fibre: "COTTON GABARDINE", life: "4TH", mended: "ELBOW", price: "2026", no: "0217" }
        ],
        repeat: 6, viewHeight: 900, radius: 300, cardWidth: 180, cardHeight: 300,
        verticalSpacing: 84, speed: 0, drag: false, cardTilt: 18, edgeBlur: 12, depthDim: 0.45,
        fonts: ["italic 50px 'Instrument Serif'", "50px 'Instrument Serif'", "500 14px 'IBM Plex Mono'", "400 12px 'IBM Plex Mono'"],
        face: fashionFace, backFace: fashionBack
      },
      after: function (helix) {
        var STORY = [
          ["1987, Glasgow", "Bought new for a first job at the shipyard office. Worn every wet morning for twelve years."],
          ["1999, Leeds", "Found in a church sale for four pounds. The new owner sewed on horn buttons from her grandmother's tin."],
          ["2012, Rotterdam", "Taken on a bicycle through ten winters. The hem was let down and re-sewn by hand."],
          ["2026, with us", "Elbow darned in terracotta wool, pressed and tagged. It is waiting for its fifth owner."]
        ];
        var t = document.querySelector("[data-owner-title]"), x = document.querySelector("[data-owner-text]");
        var steps = document.querySelectorAll("[data-owner-steps] li"), sec = document.querySelector(".demo");
        helix.onFront = function (i) {
          t.textContent = STORY[i][0]; x.textContent = STORY[i][1];
          steps.forEach(function (s, k) { s.classList.toggle("is-done", k <= i); });
        };
        function onScroll() {
          var r = sec.getBoundingClientRect(), span = sec.offsetHeight - innerHeight;
          var p = span > 0 ? Math.max(0, Math.min(1, -r.top / span)) : 0;
          helix.setPosition(p * 3);
        }
        addEventListener("scroll", onScroll, { passive: true }); onScroll();
        return function () { removeEventListener("scroll", onScroll); };
      }
    }
  ];
})(window);
