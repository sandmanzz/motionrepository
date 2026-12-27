/*
 * Hold Orb — brand variants (Food, Fashion) next to the three polytope shapes.
 * Same ratchet, timings, glow and sound engine. By role:
 *   the point      a point of light        → a sesame seed            → a needle point
 *   stage 1        line                    → the grill line           → needle & thread
 *   stage 2        square                  → a cheese slice           → a stitched patch (dashed)
 *   stage 3        cube                    → bun, lettuce and a second patty stacking up → a button
 *   stage 4        tesseract               → the top bun with sesame: a burger        → the shirt it all belongs to
 * The light only throws sparks (options.shapes); every object is a photo that develops out of the glow while you hold
 * and slips back when you let go (options.onFrame → entry.frame).
 *
 * window.HoldOrbVariants = { shapes, themes, entries }
 */
(function (global) {
  "use strict";

  /* ---------- the light: loose sparks that fly out of the point, stage by stage. No drawing of the object: the
   * object itself is made of photos (set() below). Segments are [ax, ay, az, bx, by, bz, stage, colour]. ---------- */
  function sparks(n, seed, rx, ry, len, cols) {
    var out = [], s = seed;
    function r() { s = (s * 9301 + 49297) % 233280; return s / 233280; }
    for (var i = 0; i < n; i++) {
      var a = r() * Math.PI * 2, z = r() * 2 - 1, k = Math.sqrt(1 - z * z), d = 0.86 + r() * 0.5, l = len * (0.4 + r());
      var x = Math.cos(a) * k * rx * d, y = z * ry * d, w = Math.sin(a) * k * rx * d;
      out.push([x, y, w, x * (1 + l), y * (1 + l) + l * 0.5, w * (1 + l), 1 + i % 4, cols[i % cols.length]]);
    }
    return out;
  }
  var EMBER = [1.7, 0.5, 0.16], GOLD = [1.6, 1.05, 0.3], WARM = [1.5, 0.86, 0.4];
  var LINT = [1.25, 1.15, 1.0], THREAD = [1.5, 0.62, 0.36], STEEL = [1.1, 1.2, 1.45];
  var shapes = {
    food: { segments: sparks(60, 7, 0.86, 0.62, 0.05, [EMBER, GOLD, EMBER, WARM]), pose: [0.42, -0.5], spin3d: true, scale: 1.4 },
    fashion: { segments: sparks(48, 11, 0.74, 0.8, 0.035, [LINT, STEEL, LINT, THREAD]), pose: [0.1, -0.32], spin3d: true, scale: 1.3 }
  };

  /* ---------- the object: photos that develop out of the light. Every piece belongs to one stage and follows the
   * level both ways, so letting go too early pulls it back into the dark.
   *   src, stage, w (share of the set width), x, y (centre, in set widths; y up), r (deg)
   *   open: extra height while the stack is still apart · from: how far it falls in · to: where it goes in the last stage ---------- */
  var BURGER = [
    { src: "bun-bottom", stage: 3, w: 0.97, x: 0, y: -0.262, open: -0.2, from: -0.3 },
    { src: "lettuce", stage: 3, w: 1.0, x: 0, y: -0.16, open: -0.1, from: -0.2 },
    { src: "patty", stage: 1, w: 1.0, x: 0, y: -0.098, open: -0.02, from: 0 },
    { src: "cheese", stage: 2, w: 0.98, x: 0, y: -0.04, open: 0.03, from: 0.26 },
    { src: "patty-cheese", stage: 3, w: 0.99, x: 0.004, y: 0.036, open: 0.09, from: 0.34 },
    { src: "pickles", stage: 3, w: 0.86, x: 0, y: 0.112, open: 0.15, from: 0.4 },
    { src: "bun-top", stage: 4, w: 0.96, x: 0, y: 0.232, open: 0.34, from: 0.3 }
  ];
  var SHIRT = [
    { src: "shirt", stage: 4, w: 1.0, x: 0, y: 0, from: 0, grow: 0.1 },
    { src: "needle", stage: 1, w: 0.13, x: 0.3, y: 0.02, r: 34, from: -0.1, to: { x: 0.43, y: -0.36, k: 0.62, r: 20 } },
    { src: "patch", stage: 2, w: 0.46, x: -0.2, y: -0.24, r: -7, from: -0.12, to: { x: 0.318, y: -0.14, k: 0.27, r: -9 } },
    { src: "button", stage: 3, w: 0.2, x: -0.06, y: 0.27, r: 8, from: 0.14, to: { x: 0.004, y: 0.079, k: 0.15, r: 0 } }
  ];
  function set(cls, list, alt) {
    return '<div class="ho-set ' + cls + '" role="img" aria-label="' + alt + '">' + list.map(function (p) {
      var img = '<img src="assets/' + p.src + '.webp" alt="" draggable="false">';
      return '<span class="ho-piece" style="width:' + p.w * 100 + '%"><i>' + img + "</i>" + img + "</span>";
    }).join("") + "</div>";
  }
  function ease(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  var still = global.matchMedia("(prefers-reduced-motion: reduce)");
  function follow(list) {                                        // → frame(panel, level, time, azimuth, elevation)
    return function (panel, level, time, az, el) {
      var S = panel._set;
      if (!S) {
        var box = panel.querySelector(".ho-set");
        S = panel._set = { box: box, room: panel.querySelector(".ho-room"), w: 0, all: Array.prototype.map.call(box.children, function (e) { return { el: e, glow: e.children[0], photo: e.children[1], on: null }; }) };
        S.ro = new ResizeObserver(function () { S.w = box.clientWidth; }); S.ro.observe(box); S.w = box.clientWidth;
      }
      var last = ease(3, 4, level);
      S.room.style.opacity = (0.5 + 0.45 * ease(0, 4, level)).toFixed(3);          // the lights come up as you hold
      list.forEach(function (p, i) {
        var E = S.all[i], f = Math.max(0, Math.min(1, level - p.stage + 1)), on = f > 0.001;
        if (on !== E.on) { E.on = on; E.el.style.visibility = on ? "visible" : "hidden"; }
        if (!on) return;
        var come = ease(0, 1, f), t = p.to, m = t ? last : 0, depth = p.stage * 0.05;
        var sway = still.matches ? 0 : Math.sin(time * 0.9 + i * 1.7) * 0.006 * (1 - last * 0.7);
        var x = p.x + (t ? (t.x - p.x) * m : 0) + az * depth * 1.6;
        var y = p.y + (t ? (t.y - p.y) * m : 0) + (p.open || 0) * (1 - last) * 0.72 + p.from * (1 - come) + sway - el * depth;
        var k = (p.grow ? 1 - p.grow * (1 - come) : 0.94 + 0.06 * come) * (t ? 1 + (t.k - 1) * m : 1), r = (p.r || 0) + (t ? (t.r - p.r) * m : 0);
        E.el.style.transform = "translate3d(" + (x * S.w).toFixed(2) + "px," + (-y * S.w).toFixed(2) + "px,0) translate(-50%,-50%) rotate(" + r.toFixed(2) + "deg) scale(" + k.toFixed(4) + ")";
        E.photo.style.opacity = ease(0.22, 0.86, f).toFixed(3);
        E.glow.style.opacity = (ease(0, 0.4, f) * (1 - ease(0.55, 1, f))).toFixed(3);
      });
    };
  }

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
        "--ho-accent": "#f2b705", "--ho-sans": "'Archivo Black', 'Arial Black', sans-serif", "--ho-mono": "Archivo, 'Helvetica Neue', Arial, sans-serif",
        "--ho-voice-style": "normal", "--ho-voice-tracking": "0" },
      // warm grill room, major chord in a brighter register, square-ish sizzle
      look: { tint: [1.5, 0.86, 0.4], room: [[0.15, 0.07, 0.04], [0.035, 0.012, 0.006]], chord: [48, 55, 60, 64], bloomChord: [52, 55, 60, 67], drone: 36, wave: "triangle" },
      text: { welcome: "Patty Club. Friday, a little before six.", prompt: "Press and hold to fire the grill", fine: "or hold the space bar", sub: "sound on · it sizzles" },
      vsBg: "rgba(43,22,16,.88)"
    },
    fashion: {
      css: { "--ho-ink": "#141a2b", "--ho-paper": "#e4dccd", "--ho-paper-2": "#e4dccdbd", "--ho-paper-3": "#e4dccd8a", "--ho-paper-4": "#e4dccd3d",
        "--ho-accent": "#d0643f", "--ho-sans": "'Instrument Serif', Georgia, serif", "--ho-mono": "'Instrument Sans', 'Helvetica Neue', Arial, sans-serif",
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
      frame: follow(BURGER),
      panel: '<div class="ho-room hof-room"></div>' + set("hof-set", BURGER, "Double smash burger with melted cheese") + '<aside class="hof-printer" data-ho-ui><div class="hof-slot"></div><div class="hof-paper"><p class="hof-head">PATTY CLUB · #0412</p><ol data-lines></ol><p class="hof-stamp">ORDER UP</p><a class="hof-cta" href="#">Add to bag →</a></div></aside>',
      lines: ["1× GRILL LINE ......... 230°", "1× AMERICAN CHEESE .... MELT", "1× STACK: BUN·PATTY·LETTUCE", "1× SMASH BURGER ....... $11"],
      copy: {
        stanza: ["A seed, pressed, becomes the grill line.", "The grill, pressed, melts a slice of cheese.", "The cheese pulls up the bun, the patty, the lettuce.", "Hold a little longer,"],
        finale: "and it is a smash burger.",
        labels: ["grill", "cheese", "stack", "burger"], cursorHint: "hold"
      }
    },
    {
      id: "fashion", label: "Fashion", concept: "Repair card: every stage you hold for ticks a step, then MENDED", business: "Second Seam — needle → thread → patch → button → shirt", theme: "fashion", shape: "fashion",
      frame: follow(SHIRT),
      panel: '<div class="ho-room hok-room"></div>' + set("hok-set", SHIRT, "Linen shirt on a wooden hanger, patched and pressed") + '<aside class="hok-card" data-ho-ui><p class="hok-kicker">Repair card · Nº 2291</p><h3>Linen shirt, size M</h3><ul data-lines><li>Thread the needle</li><li>Patch the elbow</li><li>Sew the button back</li><li>Press the shirt</li></ul><p class="hok-stamp">Mended</p></aside>',
      copy: {
        stanza: ["A needle point draws out a thread.", "The thread stitches a patch.", "The patch holds a button in place.", "Keep holding, and the mend"],
        finale: "becomes a shirt worth wearing again.",
        labels: ["thread", "patch", "button", "shirt"], cursorHint: "hold"
      }
    }
  ];

  global.HoldOrbVariants = { shapes: shapes, themes: themes, entries: entries };
})(window);
