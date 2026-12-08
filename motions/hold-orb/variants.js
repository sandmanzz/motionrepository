/*
 * Hold Orb — brand variants (Food, Fashion) next to the three polytope shapes.
 * Same ratchet, timings, glow and sound engine. By role:
 *   the point      a point of light        → a sesame seed            → a needle point
 *   stage 1        line                    → the grill line           → needle & thread
 *   stage 2        square                  → a cheese slice           → a stitched patch (dashed)
 *   stage 3        cube                    → bun, patty and lettuce rings stacking up → a button
 *   stage 4        tesseract               → the top bun with sesame: a burger        → the shirt it all belongs to
 * Objects are lists of 3D segments (options.shapes); colours are HDR so they still glow after tone mapping.
 *
 * window.HoldOrbVariants = { shapes, themes, entries }
 */
(function (global) {
  "use strict";

  /* ---------- helpers: segments are [ax, ay, az, bx, by, bz, stage, colour] ---------- */
  function ring(out, y, r, n, stage, col, wobble, phase) {
    for (var i = 0; i < n; i++) {
      var a0 = (i / n) * Math.PI * 2 + (phase || 0), a1 = ((i + 1) / n) * Math.PI * 2 + (phase || 0);
      var w0 = wobble ? (i % 2 ? wobble : -wobble) : 0, w1 = wobble ? ((i + 1) % 2 ? wobble : -wobble) : 0;
      out.push([Math.cos(a0) * r, y + w0, Math.sin(a0) * r, Math.cos(a1) * r, y + w1, Math.sin(a1) * r, stage, col]);
    }
  }
  function seg(out, a, b, stage, col) { out.push([a[0], a[1], a[2] || 0, b[0], b[1], b[2] || 0, stage, col]); }
  function poly(out, pts, stage, col) { for (var i = 0; i < pts.length - 1; i++) seg(out, pts[i], pts[i + 1], stage, col); }

  /* ---------- Patty Club: a burger assembles out of a sesame seed (62 segments) ---------- */
  var HOT = [1.7, 0.36, 0.16], CHEESE = [1.6, 1.12, 0.2], PATTY = [1.15, 0.52, 0.26], LETTUCE = [0.55, 1.3, 0.35],
    BUN = [1.5, 0.86, 0.4], SEED = [1.7, 1.6, 1.4];
  var burger = [];
  seg(burger, [-0.64, -0.22, 0], [0.64, -0.22, 0], 1, HOT);                         // 1 · the grill line
  var C = 0.42, cy = -0.13;                                                         // 2 · cheese slice + 4 drips
  poly(burger, [[-C, cy, -C], [C, cy, -C], [C, cy, C], [-C, cy, C], [-C, cy, -C]], 2, CHEESE);
  [[-C, -C], [C, -C], [C, C], [-C, C]].forEach(function (p, i) { seg(burger, [p[0], cy, p[1]], [p[0], cy - 0.1 - (i % 2) * 0.06, p[1]], 2, CHEESE); });
  ring(burger, -0.44, 0.46, 10, 3, BUN);                                             // 3 · bottom bun, patty, lettuce
  ring(burger, -0.24, 0.58, 10, 3, PATTY);
  ring(burger, -0.04, 0.6, 10, 3, LETTUCE, 0.035, 0.31);
  ring(burger, 0.02, 0.56, 10, 4, BUN);                                              // 4 · top bun: crown + 4 meridians
  for (var m = 0; m < 4; m++) {
    var ang = m * Math.PI / 2 + Math.PI / 4, cx = Math.cos(ang), cz = Math.sin(ang);
    poly(burger, [[cx * 0.56, 0.02, cz * 0.56], [cx * 0.4, 0.3, cz * 0.4], [0, 0.42, 0]], 4, BUN);
  }
  [[0.18, 0.33, 0.1], [-0.2, 0.3, 0.12], [0.02, 0.38, -0.12], [0.3, 0.2, -0.22], [-0.28, 0.24, -0.16]].forEach(function (p) {
    seg(burger, [p[0] - 0.025, p[1], p[2]], [p[0] + 0.025, p[1] + 0.012, p[2]], 4, SEED);   // sesame seeds: short, bright
  });

  /* ---------- Second Seam: needle → thread → patch → button → the shirt (39 segments) ---------- */
  var STEEL = [1.3, 1.32, 1.4], THREAD = [1.55, 0.55, 0.3], PATCH = [0.6, 0.75, 1.5], BONE = [1.5, 1.36, 1.1], LINEN = [1.25, 1.15, 1.0];
  var shirt = [];
  seg(shirt, [0.24, 0.04, 0.02], [0.6, -0.3, 0.02], 1, STEEL);                       // 1 · needle & thread
  var x0 = -0.34, x1 = -0.04, y0 = -0.44, y1 = -0.14;                                // 2 · stitched patch, 3 dashes a side
  [[[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]].forEach(function (side) {
    for (var k = 0; k < 3; k++) {
      var t0 = k / 3 + 0.04, t1 = (k + 1) / 3 - 0.04, a = side[0], b = side[1];
      seg(shirt, [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0, 0.01], [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1, 0.01], 2, THREAD);
    }
  });
  for (var b = 0; b < 10; b++) {                                                     // 3 · a button + its cross of thread
    var a0 = b / 10 * Math.PI * 2, a1 = (b + 1) / 10 * Math.PI * 2;
    seg(shirt, [Math.cos(a0) * 0.09, 0.12 + Math.sin(a0) * 0.09, 0.03], [Math.cos(a1) * 0.09, 0.12 + Math.sin(a1) * 0.09, 0.03], 3, BONE);
  }
  seg(shirt, [-0.035, 0.085, 0.03], [0.035, 0.155, 0.03], 3, THREAD);
  seg(shirt, [-0.035, 0.155, 0.03], [0.035, 0.085, 0.03], 3, THREAD);
  poly(shirt, [[-0.16, 0.5], [-0.42, 0.42], [-0.68, 0.1], [-0.52, 0.0], [-0.4, 0.16], [-0.4, -0.6], [0.4, -0.6],   // 4 · the shirt
    [0.4, 0.16], [0.52, 0.0], [0.68, 0.1], [0.42, 0.42], [0.16, 0.5]], 4, LINEN);
  poly(shirt, [[0.16, 0.5], [0, 0.34], [-0.16, 0.5]], 4, LINEN);                     // collar
  seg(shirt, [0, 0.34], [0, -0.6], 4, LINEN);                                        // placket

  var shapes = {
    food: { segments: burger, pose: [0.42, -0.5], spin3d: true, scale: 1.4 },
    fashion: { segments: shirt, pose: [0.1, -0.32], spin3d: true, scale: 1.3 }
  };

  /* ---------- page + engine looks ---------- */
  var base = {
    css: { "--ho-ink": "#121214", "--ho-paper": "#f4f4f4", "--ho-paper-2": "#f4f4f4bd", "--ho-paper-3": "#f4f4f48a", "--ho-paper-4": "#f4f4f43d",
      "--ho-accent": "#ffe5cf", "--ho-sans": '"Geist", ui-sans-serif, system-ui, sans-serif', "--ho-mono": '"Geist Mono", ui-monospace, monospace',
      "--ho-voice-style": "normal", "--ho-voice-tracking": "-0.01em" },
    look: { tint: [0.905, 0.905, 0.905], room: [[0.052, 0.052, 0.052], [0.008, 0.008, 0.008]], chord: [50, 57, 62, 64], bloomChord: [55, 59, 66, 69], drone: 38, wave: "triangle" },
    text: { welcome: "A single point, waiting in the dark.", prompt: "Press and hold", fine: "or hold the space bar", sub: "best with sound on" },
    vsBg: "rgba(18,18,20,.82)"
  };
  var themes = {
    polytope: base,
    food: {
      css: { "--ho-ink": "#1a0d08", "--ho-paper": "#fff3df", "--ho-paper-2": "#fff3dfbd", "--ho-paper-3": "#fff3df8a", "--ho-paper-4": "#fff3df3d",
        "--ho-accent": "#f2b705", "--ho-sans": "'Archivo Black', 'Arial Black', sans-serif", "--ho-mono": "'Space Mono', ui-monospace, monospace",
        "--ho-voice-style": "normal", "--ho-voice-tracking": "0" },
      // warm grill room, major chord in a brighter register, square-ish sizzle
      look: { tint: [1.5, 0.86, 0.4], room: [[0.15, 0.07, 0.04], [0.035, 0.012, 0.006]], chord: [48, 55, 60, 64], bloomChord: [52, 55, 60, 67], drone: 36, wave: "triangle" },
      text: { welcome: "Patty Club. Friday, a little before six.", prompt: "Press and hold to fire the grill", fine: "or hold the space bar", sub: "sound on · it sizzles" },
      vsBg: "rgba(43,22,16,.88)"
    },
    fashion: {
      css: { "--ho-ink": "#141a2b", "--ho-paper": "#e4dccd", "--ho-paper-2": "#e4dccdbd", "--ho-paper-3": "#e4dccd8a", "--ho-paper-4": "#e4dccd3d",
        "--ho-accent": "#d0643f", "--ho-sans": "'Instrument Serif', Georgia, serif", "--ho-mono": "'IBM Plex Mono', ui-monospace, monospace",
        "--ho-voice-style": "italic", "--ho-voice-tracking": "0" },
      // indigo room, soft sines, a calmer minor-to-major resolve
      look: { tint: [1.25, 1.15, 1.0], room: [[0.09, 0.12, 0.21], [0.02, 0.028, 0.06]], chord: [50, 57, 62, 65], bloomChord: [50, 57, 62, 66], drone: 38, wave: "sine" },
      text: { welcome: "Second Seam. The repair table is open.", prompt: "Press and hold to mend", fine: "or hold the space bar", sub: "sound on · headphones help" },
      vsBg: "rgba(31,29,27,.86)"
    }
  };

  var entries = [
    {
      id: "food", label: "Food", concept: "Ticket printer: every stage you hold for prints a line, then ORDER UP", business: "Patty Club — seed → grill → cheese → stack → burger", theme: "food", shape: "food",
      panel: '<aside class="hof-printer" data-ho-ui><div class="hof-slot"></div><div class="hof-paper"><p class="hof-head">PATTY CLUB · #0412</p><ol data-lines></ol><p class="hof-stamp">ORDER UP</p><a class="hof-cta" href="#">Add to bag →</a></div></aside>',
      lines: ["1× GRILL LINE ......... 230°", "1× AMERICAN CHEESE .... MELT", "1× STACK: BUN·PATTY·LETTUCE", "1× SMASH BURGER ....... $11"],
      copy: {
        stanza: ["A seed, pressed, becomes the grill line.", "The grill, pressed, melts a slice of cheese.", "The cheese pulls up the bun, the patty, the lettuce.", "Hold a little longer,"],
        finale: "and it is a smash burger.",
        labels: ["grill", "cheese", "stack", "burger"], cursorHint: "hold"
      }
    },
    {
      id: "fashion", label: "Fashion", concept: "Repair card: every stage you hold for ticks a step, then MENDED", business: "Second Seam — needle → thread → patch → button → shirt", theme: "fashion", shape: "fashion",
      panel: '<aside class="hok-card" data-ho-ui><p class="hok-kicker">Repair card · Nº 2291</p><h3>Oxford shirt, size M</h3><ul data-lines><li>Thread the needle</li><li>Patch the elbow</li><li>Sew the button back</li><li>Press the shirt</li></ul><p class="hok-stamp">Mended</p></aside>',
      copy: {
        stanza: ["A needle point draws out a thread.", "The thread stitches a patch.", "The patch holds a button in place.", "Keep holding, and the mend"],
        finale: "becomes a shirt worth wearing again.",
        labels: ["thread", "patch", "button", "shirt"], cursorHint: "hold"
      }
    }
  ];

  global.HoldOrbVariants = { shapes: shapes, themes: themes, entries: entries };
})(window);
