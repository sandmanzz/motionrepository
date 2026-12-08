/*
 * C2 Lenses — concept variants.
 * Same camera, cursor push, reveal stagger, pulse, 3D word ring and lighten-masked headline. By role:
 *   the "lenses"      gradient circles forming "C2"  → sesame buns & patties forming "PC" → buttons & spools forming "SS"
 *   fixed background  blue + peach gradients         → ketchup + mustard               → indigo + terracotta
 *   photos            keynote / installation          → drawn burger / gingham + fries   → drawn coat / tweed + spool
 * The markup (copy) for each variant is a <template> in index.html; this file holds the canvas options.
 *
 * window.C2LensesVariants = [{ id, label, concept, business, vsBg, fonts, options }]
 */
(function (global) {
  "use strict";

  function rand(seed) { var s = seed * 9301 + 49297; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  /* ---------- marks: world positions, y up, same scale as the C2 logo (±480 × ±260) ---------- */
  var C_LETTER = [
    [-69.27, 130.55], [-120, 212.87], [-216.65, 257], [-321.41, 248.78], [-406, 194.4], [-463, 105], [-483, -10],
    [-463, -105], [-406, -199.22], [-320.65, -251], [-216.65, -260.62], [-120, -215.72], [-69.27, -133.4]
  ];
  // "PC": a P built from a stem + bowl on the left, the original C moved to the right
  var PC = [
    [-450, -260], [-450, -163], [-450, -58], [-450, 47], [-450, 152], [-450, 257],
    [-345, 262], [-240, 238], [-168, 160], [-190, 66], [-285, 28], [-378, 36]
  ].concat(C_LETTER.map(function (p) { return [p[0] + 570, p[1]]; }));

  // "SS": each S = two arcs (top arc counter-clockwise, bottom arc clockwise), sampled evenly
  function sLetter(cx, n) {
    var r = 128, path = [], i;
    for (i = 0; i <= 40; i++) { var a = (25 + i / 40 * 245) * Math.PI / 180; path.push([cx + Math.cos(a) * r, 128 + Math.sin(a) * r]); }
    for (i = 1; i <= 40; i++) { var b = (90 - i / 40 * 245) * Math.PI / 180; path.push([cx + Math.cos(b) * r, -128 + Math.sin(b) * r]); }
    var len = [0];
    for (i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    var out = [], total = len[len.length - 1], j = 0;
    for (i = 0; i < n; i++) {
      var d = total * i / (n - 1);
      while (j < len.length - 2 && len[j + 1] < d) j++;
      var t = (d - len[j]) / (len[j + 1] - len[j] || 1);
      out.push([path[j][0] + (path[j + 1][0] - path[j][0]) * t, path[j][1] + (path[j + 1][1] - path[j][1]) * t]);
    }
    return out;
  }
  var SS = sLetter(-270, 12).concat(sLetter(270, 12));

  /* ---------- Patty Club: sesame buns from the top, every 4th a patty ---------- */
  function foodShape(g, R, i) {
    if (i % 4 === 3) {                                         // patty, seen from above
      var pg = g.createRadialGradient(-R * 0.2, -R * 0.25, R * 0.1, 0, 0, R);
      pg.addColorStop(0, "#7a4126"); pg.addColorStop(1, "#4a2414");
      g.fillStyle = pg; g.beginPath(); g.arc(0, 0, R * 0.96, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = R * 0.07; g.lineCap = "round";
      for (var k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(-R * 0.6, k * R * 0.3 - R * 0.12); g.lineTo(R * 0.6, k * R * 0.3 + R * 0.12); g.stroke(); }
      g.fillStyle = "#f6c431";                                 // a corner of melted cheese
      g.beginPath(); g.moveTo(R * 0.1, -R * 0.95); g.lineTo(R * 0.95, -R * 0.2); g.lineTo(R * 0.35, R * 0.1); g.closePath(); g.fill();
      return;
    }
    var bg = g.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R);
    bg.addColorStop(0, "#f7c46c"); bg.addColorStop(0.55, "#e9a447"); bg.addColorStop(1, "#b8722a");
    g.fillStyle = bg; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
    var r = rand(i + 3); g.fillStyle = "#fff3df";             // = the masked card colour, so lighten never shows it
    for (var s = 0; s < 14; s++) {
      var a = r() * Math.PI * 2, d = Math.sqrt(r()) * R * 0.72;
      g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(r() * Math.PI);
      g.beginPath(); g.ellipse(0, 0, R * 0.075, R * 0.04, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
  }

  /* ---------- Second Seam: four-hole buttons, every 5th a spool of thread from the top ---------- */
  var BUTTONS = ["#e4dccd", "#c9a227", "#b5532f", "#e4dccd", "#7d8f6a"];   // never lighter than the masked card (#f3eee4)
  var THREAD = ["#b5532f", "#1f1d1b", "#c9a227", "#e4dccd"];
  function fashionShape(g, R, i) {
    if (i % 5 === 4) {                                         // spool: wound thread + wooden core
      var th = THREAD[i % THREAD.length];
      g.fillStyle = "#c79a64"; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();      // flange
      g.fillStyle = th; g.beginPath(); g.arc(0, 0, R * 0.82, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = R * 0.025;
      for (var k = 0.42; k < 0.82; k += 0.07) { g.beginPath(); g.arc(0, 0, R * k, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = "#e7cfa6"; g.beginPath(); g.arc(0, 0, R * 0.36, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#1f1d1b"; g.beginPath(); g.arc(0, 0, R * 0.12, 0, Math.PI * 2); g.fill();
      return;
    }
    var c = BUTTONS[i % BUTTONS.length];
    g.fillStyle = c; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(0,0,0,.22)"; g.lineWidth = R * 0.06;                                 // raised rim
    g.beginPath(); g.arc(0, 0, R * 0.8, 0, Math.PI * 2); g.stroke();
    var h = R * 0.22, hr = R * 0.1;
    g.fillStyle = "#1f1d1b";
    [[-h, -h], [h, -h], [-h, h], [h, h]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], hr, 0, Math.PI * 2); g.fill(); });
    g.strokeStyle = c === "#b5532f" ? "#e4dccd" : "#b5532f"; g.lineWidth = R * 0.07; g.lineCap = "round";   // sewn on with a cross
    g.beginPath(); g.moveTo(-h, -h); g.lineTo(h, h); g.moveTo(h, -h); g.lineTo(-h, h); g.stroke();
  }


  /* ---------- new forms: the shapes build an OBJECT instead of a monogram ---------- */
  // Food: a burger cross-section, layer by layer (world units, y up)
  var BURGER = [], LAYER = [];
  function row(y, n, x0, x1, kind) { for (var i = 0; i < n; i++) { BURGER.push([x0 + (x1 - x0) * i / (n - 1), y]); LAYER.push(kind); } }
  for (var a = 0; a <= 8; a++) { var t = (12 + a * 19.5) * Math.PI / 180; BURGER.push([Math.cos(t) * 420, 70 + Math.sin(t) * 190]); LAYER.push("bun"); }
  row(140, 5, -240, 240, "bun");
  row(40, 9, -400, 400, "cheese");
  row(-40, 9, -390, 390, "patty");
  row(-115, 9, -410, 410, "lettuce");
  row(-200, 8, -360, 360, "bun-bottom");
  function burgerShape(g, R, i) {
    var k = LAYER[i] || "bun";
    if (k === "patty") { foodShape(g, R, 3); return; }
    if (k === "cheese") { g.fillStyle = "#f6c431"; g.beginPath(); g.moveTo(-R, -R * 0.7); g.lineTo(R, -R * 0.7); g.lineTo(R * 0.8, R * 0.4); g.lineTo(R * 0.2, R * 0.95); g.lineTo(-R * 0.3, R * 0.5); g.lineTo(-R, R * 0.6); g.closePath(); g.fill(); return; }
    if (k === "lettuce") { g.fillStyle = "#6dbb3f"; g.beginPath(); for (var j = 0; j <= 24; j++) { var an = j / 24 * Math.PI * 2, rr = R * (0.82 + 0.16 * Math.sin(an * 7)); g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.fill(); return; }
    if (k === "bun-bottom") { g.fillStyle = "#d9933e"; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill(); g.fillStyle = "#f0b562"; g.beginPath(); g.arc(-R * 0.2, -R * 0.2, R * 0.55, 0, Math.PI * 2); g.fill(); return; }
    foodShape(g, R, i % 4 === 3 ? 0 : i);           // sesame bun
  }

  // Fashion: a shirt drawn with buttons along its outline, spools on the shoulders, a placket down the middle
  var SHIRT = (function () {
    var poly = [[-110, 240], [0, 165], [110, 240], [330, 200], [470, 40], [380, -20], [262, 90], [262, -262], [-262, -262], [-262, 90], [-380, -20], [-470, 40], [-330, 200]];
    var len = [0], i;
    for (i = 1; i <= poly.length; i++) { var p0 = poly[i - 1], p1 = poly[i % poly.length]; len.push(len[i - 1] + Math.hypot(p1[0] - p0[0], p1[1] - p0[1])); }
    var out = [], total = len[len.length - 1], n = 30, j = 0;
    for (i = 0; i < n; i++) {
      var d = total * i / n;
      while (len[j + 1] < d) j++;
      var A = poly[j], B = poly[(j + 1) % poly.length], tt = (d - len[j]) / (len[j + 1] - len[j]);
      out.push([A[0] + (B[0] - A[0]) * tt, A[1] + (B[1] - A[1]) * tt]);
    }
    for (i = 0; i < 6; i++) out.push([0, 110 - i * 64]);   // placket buttons
    return out;
  })();
  function shirtShape(g, R, i) { fashionShape(g, R, i >= 30 ? 0 : (i % 6 === 0 ? 4 : i)); }

  global.C2LensesVariants = [
    { id: "original", label: "Original", concept: "Gradient lenses forming C2", business: "Creative-business conference", vsBg: "rgba(20,20,20,.84)", options: {} },
    {
      id: "food", label: "Food", concept: "The ingredients build a giant burger cross-section; the camera starts on one sesame seed", business: "Patty Club — a weekly burger drop", vsBg: "rgba(43,22,16,.88)",
      fonts: ["400 40px 'Archivo Black'", "400 16px 'Space Mono'"],
      options: { logo: BURGER, drawShape: burgerShape, composite: "source-over", alpha: 1, radius: 66, zoomFrom: 3.2, camFrom: [-150, 230] }
    },
    {
      id: "fashion", label: "Fashion", concept: "Buttons and spools trace a shirt; the camera starts on one button", business: "Second Seam — a weekend of repair", vsBg: "rgba(31,29,27,.86)",
      fonts: ["italic 40px 'Instrument Serif'", "400 40px 'Instrument Serif'", "400 16px 'IBM Plex Mono'"],
      options: { logo: SHIRT, drawShape: shirtShape, composite: "source-over", alpha: 1, radius: 38, zoomFrom: 3, camFrom: [0, 110] }
    }
  ];
})(window);
