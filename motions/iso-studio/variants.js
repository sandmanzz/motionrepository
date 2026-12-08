/*
 * Iso Studio — concept variants.
 * Same engine (motion.js): melting words, ASCII rays + trail, word-by-word statement, sticky stats with
 * isometric hidden-line figures. Each variant swaps, by role:
 *   ASCII ramp         .:-=+*#                → sesame "·.:°oO@"          → stitches ".-+x×X#"
 *   isometric figures  boxes / panels / plates → burger stack, grill, ticket rail → folded stack, clothes rail, sewing table
 *   hero + card images library photos         → gingham + burger, kraft, mustard → denim darn, linen, houndstooth (drawn in code)
 *   copy, colours, type                        → Patty Club                     → Second Seam
 *
 * window.IsoStudioVariants = [{ id, label, concept, business, vsBg, nav, images, options }]
 * Markup for each variant lives in <template data-variant> in index.html; theme classes in variants.css.
 */
(function (global) {
  "use strict";

  var I = global.IsoStudio, box = I.box, cyl = I.cyl, dome = I.dome;
  var lerp = I.helpers.lerp, sstep = I.helpers.sstep, stagger = I.helpers.stagger;
  function on(b) { b.order = 10; return b; }        // resting on another part: paint after it

  /* ================= FOOD scenes ================= */
  function sesame(r, h) {                          // short seeds on the camera-facing side of the bun
    var seeds = [[0.2, 0.35], [0.55, 0.3], [0.9, 0.42], [1.25, 0.28], [0.05, 0.7], [0.45, 0.68], [0.85, 0.72], [1.3, 0.62], [0.65, 0.95]];
    return seeds.map(function (s) {
      var a = s[0], ph = s[1], c = Math.cos(ph), sn = Math.sin(ph), da = 0.12;
      return { type: "line", pts: [[Math.cos(a) * c * r, sn * h, Math.sin(a) * c * r], [Math.cos(a + da) * c * r, sn * h + 0.05, Math.sin(a + da) * c * r]] };
    });
  }
  var FOOD_SCENES = [
    // 6 smashes → a burger stacking up layer by layer
    function (e) {
      var L = [["cyl", 3, 0.8], ["cyl", 3.25, 0.7], ["box", 5.6, 0.14], ["cyl", 2.9, 0.35], ["cyl", 3.3, 0.22], ["dome", 3, 2.2]];
      var out = [], y = 0;
      L.forEach(function (l, i) {
        var k = stagger(e, i, L.length, 0.6), h = l[2] * lerp(0.06, 1, k), drop = (1 - sstep(k, 0, 1)) * 1.2;
        if (l[0] === "cyl") out.push(cyl(0, y + drop, 0, l[1], h));
        else if (l[0] === "box") out.push(box(0, y + drop, 0, l[1], h, l[1]));
        else out.push(dome(0, y + drop, 0, l[1], h, sesame(l[1], h)));
        y += h + 0.05;
      });
      return out;
    },
    // 48k smashed → counter + flat-top with six patties popping on in turn, squeeze bottle
    function (e) {
      var ch = 2.4 * lerp(0.3, 1, sstep(e, 0, 0.4)), out = [box(0, 0, 0, 8, ch, 4.4), box(0, ch, 0, 7.4, 0.3, 3.8)];
      var top = ch + 0.3;
      [[-2.4, -0.9], [0, -0.9], [2.4, -0.9], [-2.4, 0.9], [0, 0.9], [2.4, 0.9]].forEach(function (p, i) {
        var k = stagger(e, i, 6, 0.6);
        out.push(on(cyl(p[0], top, p[1], 0.8, 0.3 * lerp(0.05, 1, k), [{ type: "line", pts: [[-0.35, 0.3 * k + 0.01, 0.3], [0.35, 0.3 * k + 0.01, -0.3]] }])));
      });
      var bh = 1.6 * sstep(e, 0.5, 1);
      out.push(on(cyl(3.3, top, 1.5, 0.42, bh)), on(cyl(3.3, top + bh, 1.5, 0.14, 0.45 * sstep(e, 0.7, 1))));
      return out;
    },
    // 12' per ticket → order tickets dropping onto the rail
    function (e) {
      var post = 5 * lerp(0.4, 1, sstep(e, 0, 0.4)), out = [box(-3.9, 0, 0, 0.3, post, 0.3), box(3.9, 0, 0, 0.3, post, 0.3), box(0, post, 0, 8.1, 0.25, 0.3)];
      for (var i = 0; i < 5; i++) {
        var k = stagger(e, i, 5, 0.6), hk = 2.6 * lerp(0.05, 1, k);
        var lines = [0.8, 0.66, 0.52, 0.3].map(function (f) { return { type: "line", pts: [[-0.45, hk * f, 0.032], [f === 0.3 ? 0.1 : 0.45, hk * f, 0.032]] }; });
        out.push(box(-2.8 + i * 1.4, post - hk, 0.3, 1.2, hk, 0.06, lines));
      }
      return out;
    }
  ];

  /* ================= FASHION scenes ================= */
  var FASHION_SCENES = [
    // 4.2k mended → folded garments stacking up, each with its fold lines and collar
    function (e) {
      var out = [], y = 0;
      for (var n = 0; n < 6; n++) {
        var k = stagger(e, n, 6, 0.6), h = 0.55 * lerp(0.06, 1, k), x = n % 2 ? 0.25 : -0.25;
        var folds = [
          { type: "line", pts: [[-0.9, h + 0.01, -1.8], [-0.9, h + 0.01, 1.8]] },
          { type: "line", pts: [[0.9, h + 0.01, -1.8], [0.9, h + 0.01, 1.8]] },
          { type: "line", pts: [[-0.6, h + 0.01, -1.8], [0, h + 0.01, -1.1], [0.6, h + 0.01, -1.8]] }
        ];
        out.push(box(x, y, 0, 5, h, 3.6, folds));
        y += h + 0.04 + 0.5 * (1 - sstep(e, 0.3, 1));
      }
      return out;
    },
    // 60% paid back → a clothes rail filling up with hanging garments
    function (e) {
      var ph = 6 * lerp(0.35, 1, sstep(e, 0, 0.4));
      var out = [box(-4, 0, 0, 0.25, ph, 0.25), box(4, 0, 0, 0.25, ph, 0.25), box(-4, 0, 0, 0.25, 0.2, 2.2), box(4, 0, 0, 0.25, 0.2, 2.2), box(0, ph, 0, 8.25, 0.22, 0.22)];
      [3, 3.8, 2.6, 3.4, 2.2].forEach(function (L, i) {
        var k = stagger(e, i, 5, 0.6), hk = L * lerp(0.04, 1, k), top = ph - 0.35;
        out.push(box(-3 + i * 1.5, top - hk, 0, 1.3, hk, 0.5, [
          { type: "line", pts: [[0, hk, 0], [0, hk + 0.35, 0]] },
          { type: "line", pts: [[-0.55, hk, 0.25], [0, hk + 0.2, 0.25], [0.55, hk, 0.25]] }
        ]));
      });
      return out;
    },
    // 2nd life → a tailoring table, then the sewing machine builds up on it
    function (e) {
      var lg = 3 * lerp(0.35, 1, sstep(e, 0, 0.35)), out = [];
      [[-3.6, -2], [3.6, -2], [-3.6, 2], [3.6, 2]].forEach(function (p) { out.push(box(p[0], 0, p[1], 0.35, lg, 0.35)); });
      out.push(box(0, lg, 0, 8, 0.35, 4.6));
      var t = lg + 0.35, k = function (i) { return stagger(e, i, 5, 0.6); };
      out.push(on(box(-1.6, t, 1.1, 3.2, 0.05 * lerp(0.2, 1, k(0)), 2.4)));                     // fabric
      out.push(on(box(0.4, t, -0.6, 4.2, 0.45 * lerp(0.06, 1, k(1)), 1.8)));                     // bed
      var pil = 2.2 * lerp(0.05, 1, k(2));
      out.push(on(box(1.9, t + 0.45, -0.6, 0.8, pil, 1.5)));                                     // pillar
      var arm = 0.8 * lerp(0.05, 1, k(3));
      out.push(on(box(0.3, t + 0.45 + pil, -0.6, 4, arm, 1.5)));                                  // arm
      out.push(on(box(-1.55, t + 0.45 + pil - 0.9 * k(4), -0.6, 0.22, 0.9 * k(4), 0.22)));        // needle bar
      out.push(on(cyl(1.2, t + 0.45 + pil + arm, -0.6, 0.28, 0.7 * k(4))));                      // spool on the arm
      out.push(on(cyl(3.2, t, 1.4, 0.35, 0.8 * k(3))), on(cyl(2.3, t, 1.6, 0.3, 0.6 * k(4))));        // thread spools
      return out;
    }
  ];

  /* ================= code-drawn images ================= */
  function canvas(w, h, draw) { var c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return c.toDataURL("image/jpeg", 0.86); }
  function gingham(g, w, h, a, b, s) { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (var x = 0; x < w; x += s * 2) g.fillRect(x, 0, s, h); for (var y = 0; y < h; y += s * 2) g.fillRect(0, y, w, s); }
  function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  function inked(g, fill, lw) { g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.lineJoin = "round"; g.strokeStyle = "#2b1610"; g.stroke(); }
  function burger(g, cx, cy, s) {                    // flat burger, base at cy, width s
    var w = s, lw = s * 0.022;
    rr(g, cx - w / 2, cy - w * 0.14, w, w * 0.14, [w * 0.03, w * 0.03, w * 0.08, w * 0.08]); inked(g, "#e9a447", lw);
    rr(g, cx - w * 0.54, cy - w * 0.27, w * 1.08, w * 0.14, w * 0.07); inked(g, "#5a2e1a", lw);
    g.beginPath(); g.moveTo(cx - w * 0.53, cy - w * 0.28); g.lineTo(cx + w * 0.53, cy - w * 0.28);
    [0.82, 0.55, 0.3, 0.12].forEach(function (f, i) { var x = cx - w * 0.53 + w * 1.06 * f, d = w * (i % 2 ? 0.07 : 0.13); g.lineTo(x + w * 0.04, cy - w * 0.28); g.quadraticCurveTo(x + w * 0.04, cy - w * 0.28 + d, x, cy - w * 0.28 + d); g.quadraticCurveTo(x - w * 0.04, cy - w * 0.28 + d, x - w * 0.04, cy - w * 0.28); });
    g.closePath(); inked(g, "#f6c431", lw);
    g.beginPath(); g.moveTo(cx - w * 0.56, cy - w * 0.31);
    for (var i = 0; i < 8; i++) g.quadraticCurveTo(cx - w * 0.56 + w * 0.14 * (i + 0.5), cy - w * 0.25, cx - w * 0.56 + w * 0.14 * (i + 1), cy - w * 0.33);
    g.lineTo(cx + w * 0.56, cy - w * 0.36); g.lineTo(cx - w * 0.56, cy - w * 0.36); g.closePath(); inked(g, "#6dbb3f", lw);
    g.beginPath(); g.moveTo(cx - w * 0.52, cy - w * 0.35); g.bezierCurveTo(cx - w * 0.56, cy - w * 0.72, cx - w * 0.2, cy - w * 0.8, cx, cy - w * 0.8);
    g.bezierCurveTo(cx + w * 0.2, cy - w * 0.8, cx + w * 0.56, cy - w * 0.72, cx + w * 0.52, cy - w * 0.35); g.closePath(); inked(g, "#e9a447", lw);
    g.fillStyle = "#fff6e5"; g.strokeStyle = "#2b1610"; g.lineWidth = lw * 0.5;
    [[-0.25, -0.55], [-0.05, -0.66], [0.18, -0.6], [0.3, -0.48], [-0.35, -0.45], [0.05, -0.5]].forEach(function (p) {
      g.save(); g.translate(cx + p[0] * w, cy + p[1] * w); g.rotate(p[0]); g.beginPath(); g.ellipse(0, 0, w * 0.03, w * 0.016, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore();
    });
  }
  function twill(g, w, h, base, line, step) { g.fillStyle = base; g.fillRect(0, 0, w, h); g.strokeStyle = line; g.lineWidth = step * 0.35; for (var x = -h; x < w; x += step) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.stroke(); } }
  function weave(g, w, h, base, a, b, step) { g.fillStyle = base; g.fillRect(0, 0, w, h); for (var y = 0; y < h; y += step) { g.fillStyle = (y / step) % 2 ? a : b; g.fillRect(0, y, w, step * 0.45); } for (var x = 0; x < w; x += step) { g.fillStyle = "rgba(255,255,255,.08)"; g.fillRect(x, 0, step * 0.4, h); } }
  function stitches(g, pts, color, lw) { g.save(); g.strokeStyle = color; g.lineWidth = lw; g.lineCap = "round"; g.setLineDash([lw * 3, lw * 2.2]); g.beginPath(); pts.forEach(function (p, i) { i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke(); g.restore(); }
  function button(g, cx, cy, r, fill) {
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); g.lineWidth = r * 0.08; g.strokeStyle = "#1f1d1b"; g.stroke();
    g.beginPath(); g.arc(cx, cy, r * 0.72, 0, Math.PI * 2); g.stroke();
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (d) { g.beginPath(); g.arc(cx + d[0] * r * 0.22, cy + d[1] * r * 0.22, r * 0.09, 0, Math.PI * 2); g.fillStyle = "#1f1d1b"; g.fill(); });
    stitches(g, [[cx - r * 0.22, cy - r * 0.22], [cx + r * 0.22, cy + r * 0.22]], "#b5532f", r * 0.07);
    stitches(g, [[cx + r * 0.22, cy - r * 0.22], [cx - r * 0.22, cy + r * 0.22]], "#b5532f", r * 0.07);
  }
  var IMAGES = {
    food: function () {
      return {
        hero: canvas(1450, 1200, function (g, w, h) { gingham(g, w, h, "#fff3df", "rgba(215,38,30,.42)", 60); burger(g, w * 0.56, h * 0.74, w * 0.5); }),
        card1: canvas(224, 224, function (g, w, h) { g.fillStyle = "#e7c48d"; g.fillRect(0, 0, w, h); burger(g, w / 2, h * 0.8, w * 0.7); }),
        card2: canvas(224, 224, function (g, w, h) {
          g.fillStyle = "#f2b705"; g.fillRect(0, 0, w, h);
          g.fillStyle = "#f6c431"; g.strokeStyle = "#2b1610"; g.lineWidth = 5;
          for (var i = 0; i < 7; i++) { g.save(); g.translate(62 + i * 17, 120); g.rotate((i - 3) * 0.06); rr(g, -6, -80, 12, 90, 3); g.fill(); g.stroke(); g.restore(); }
          g.beginPath(); g.moveTo(48, 110); g.quadraticCurveTo(112, 136, 176, 110); g.lineTo(164, 206); g.lineTo(60, 206); g.closePath(); inked(g, "#d7261e", 5);
          g.beginPath(); g.arc(112, 160, 20, 0, Math.PI * 2); g.lineWidth = 4; g.strokeStyle = "#fff3df"; g.stroke();
        })
      };
    },
    fashion: function () {
      return {
        hero: canvas(1450, 1200, function (g, w, h) {
          twill(g, w, h, "#2f3e5c", "rgba(255,255,255,.07)", 14);
          g.save(); g.translate(w * 0.58, h * 0.52); g.rotate(-0.08);          // linen patch darned onto the denim
          rr(g, -230, -170, 460, 340, 14); g.clip();
          g.translate(-230, -170); weave(g, 460, 340, "#e4dccd", "#d6ccb9", "#ddd4c3", 12);
          g.restore();
          g.save(); g.translate(w * 0.58, h * 0.52); g.rotate(-0.08);
          stitches(g, [[-214, -154], [214, -154], [214, 154], [-214, 154], [-214, -154]], "#b5532f", 7);
          for (var y = -120; y <= 120; y += 30) stitches(g, [[-170, y], [170, y + 6]], "rgba(181,83,47,.75)", 5);
          button(g, 150, -90, 46, "#e4dccd");
          g.restore();
        }),
        card1: canvas(224, 224, function (g, w, h) { weave(g, w, h, "#e4dccd", "#d6ccb9", "#ddd4c3", 8); button(g, w / 2, h / 2, 64, "#f3eee4"); }),
        card2: canvas(224, 224, function (g, w, h) {
          g.fillStyle = "#e4dccd"; g.fillRect(0, 0, w, h); g.fillStyle = "#1f1d1b";
          var s = 28;
          for (var y = 0; y < h; y += s) for (var x = 0; x < w; x += s) {          // houndstooth
            g.beginPath(); g.moveTo(x, y); g.lineTo(x + s / 2, y); g.lineTo(x + s, y + s / 2); g.lineTo(x + s, y + s); g.lineTo(x + s / 2, y + s);
            g.lineTo(x + s / 2, y + s * 0.75); g.lineTo(x + s / 4, y + s / 2); g.lineTo(x, y + s / 2); g.closePath(); g.fill();
          }
        })
      };
    }
  };

  global.IsoStudioVariants = [
    {
      id: "original", label: "Original",
      concept: "Studio: boxes, panels and plates in wireframe",
      business: "Design & AI tooling studio",
      vsBg: "rgba(18,18,17,.84)",
      nav: { brand: "STOCKMOTION", links: ["About", "Work", "Services", "Process"], cta: "Contact ↗" },
      options: {}
    },
    {
      id: "food", label: "Food",
      concept: "A kitchen display: the melting word is the live order status, the rays are the griddle",
      business: "Patty Club — smash-burger kitchen + weekly club",
      vsBg: "rgba(43,22,16,.88)",
      nav: { brand: "PATTY CLUB", links: ["Menu", "Burger Club", "Catering", "Franchise"], cta: "Order ↗" },
      images: IMAGES.food,
      options: { ramp: "·.:°oO@", scenes: FOOD_SCENES }
    },
    {
      id: "fashion", label: "Fashion",
      concept: "A tailor's repair ledger: melting entries, a pin-cushion dial, mirrored stats",
      business: "Second Seam — circular fashion: buy, mend, resell",
      vsBg: "rgba(31,29,27,.86)",
      nav: { brand: "SECOND SEAM", links: ["Shop", "Sell", "Repairs", "Journal"], cta: "Visit ↗" },
      images: IMAGES.fashion,
      options: { ramp: ".-+x×X#", scenes: FASHION_SCENES }
    }
  ];
})(window);
