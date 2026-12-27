/*
 * Pixel Paint
 * A quiet grayscale pixel landscape (8px cells) with a clear zone for the content. Moving the cursor
 * drops small blocks of saturated colour that live 3–8 s and fade out, so colour exists only where
 * you have been. On load a virtual cursor traces a figure-8 for 5 s so the effect shows without hover;
 * phones get calm random blocks that avoid the text instead.
 *
 * Rebuilt from aidesign.guide (dark hero, `#wild-hero-field`) with the same constants:
 *   density  d = .5·n(16) + .3·n(6) + .2·n(2.5) + (1−y)·.22 − hole·1.4      (value noise, cell units)
 *   hole     1 − min(1, ((x−.5)/.55)² + (y−1.1)²)                          (clear zone, centre-bottom)
 *   cell on  d + .045·sin(1.1t + phase) > .52  (.58 on phones)            (edges shimmer, cores hold)
 *   tone     n(12): <.3 light, <.58 mid, <.82 deep, else ink
 *   spawn    every .1 s at the cursor: 2–5 × 2–5 cells, ±3 cells jitter, life 3–8 s, last 1.5 s fade, alpha .9
 *   autoplay x = w/2 + sin(.7t)·.35w,  y = h/2 + sin(1.4t)·.32h  for 5 s
 *
 * Differences from the original: time is real dt (the original adds 0.016 per frame, so it runs twice as
 * fast at 120 Hz); cells that can never cross the threshold are pre-rendered once to an offscreen canvas,
 * and only the shimmering edge cells + blocks are drawn per frame; the loop pauses off-screen.
 *
 * Photo options (additive, off by default): `photo` colours the field cells from a picture (one sample per cell, two
 * per knit stitch) and can take its alpha as the shape; `blockPhoto` prints a picture on round blocks and cooks it.
 *
 * PixelPaint.mount(root, options) → { destroy, paint(x, y), regenerate(seed?) }
 */
(function (global) {
  "use strict";

  var DEFAULTS = {
    cell: 8,                 // px per cell
    gap: 1,                  // px gap between cells
    theme: "dark",           // "dark" | "light" — picks the gray ramp below when field is null
    field: null,             // { light, mid, deep, ink } gray ramp; null = from theme
    colors: ["#FC5B05", "#FFC10B", "#1F6B73", "#1D98EA", "#1D98EA", "#F27FEB", "#9ECFFE", "#FFC2FD", "#DCC2EC"],
    threshold: 0.52,
    mobileThreshold: 0.58,
    breathe: 0.045,          // shimmer amplitude around the threshold
    hole: { x: 0.5, y: 1.1, rx: 0.55, mobileRx: 0.72, ry: 1.0, strength: 1.4 },
    topBias: 0.22,           // denser toward the top
    spawnEvery: 0.1,         // s between blocks while the cursor moves
    block: [2, 6],           // block size in cells: floor(random(2, 6)) → 2..5
    mobileBlock: [2, 4],
    jitter: 3,               // ± cells around the cursor
    life: [3, 8],            // s
    mobileLife: [5, 8],
    fade: 1.5,               // s of fade-out at the end of a life
    alpha: 0.9,
    autoplay: 5,             // s of figure-8 on load (0 = off); phones use random spawns instead
    autoSpeed: 0.7,
    autoAmp: [0.35, 0.32],
    mobile: 767,             // ≤ this width: phone behaviour
    mobileEvery: 0.45,       // s between random blocks on phones
    keepOut: null,           // selector of text to keep blocks away from on phones (relative to root)
    touchPaint: true,        // extra: a finger dragging across the field also paints
    seed: null,              // number = same landscape every load; null = new landscape per load
    sprites: null,           // [{ rows: ["..##..", …], colors: { "#": "#d7261e", … } }] → the cursor drops these
                             // pixel sprites instead of plain rectangles ("." = empty cell); flipped at random
    blockShape: "square",    // "square" | "cross" (cross-stitch ×) | "dot" | "knit" (V stitch) — how a coloured cell is drawn
    fieldShape: "square",    // same choice for the grayscale field
    /* ---- form options (all off by default = original behaviour) ---- */
    noiseScales: [16, 6, 2.5],   // cells per lattice step for the .5 / .3 / .2 noise layers (smaller = smaller patches)
    shimmerSpeed: 1.1,       // rad/s of the edge shimmer
    blockForm: "rect",       // "rect" | "disc" (round block, diameter = block size)
    grow: 0,                 // s: a new block spreads from 40 % to full size (a "smash")
    colorOverLife: null,     // ["#raw", …, "#done"]: block colour moves through these stops over its life
    mask: null,              // { path: "M…", viewBox: [w, h] }: the field only exists inside this shape (fit: contain)
    onlyOnHoles: false,      // blocks snap to the nearest empty field cell and only fill empty cells (darning)
    holeSearch: 6,           // cells to search for a hole around the cursor
    photo: null,             // { image, fit: "cover"|"contain", mask: bool, contrast: 1, gain: 1, under: 0..1 }: cells take
                             // their colour from a loaded image; under = brightness of the same photo below the cells
    blockPhoto: null,        // { image, raw: ["#dark", "#light"] }: disc blocks show this picture, tinted raw at first
    spacing: 0,              // > 0: disc blocks keep this share of their radii apart (1 = never overlap)
    onSpawn: null,           // function(block)
    onExpire: null           // function(block)
  };
  var RAMPS = {
    dark: { light: "#1D1D1B", mid: "#2D2C2A", deep: "#4A4945", ink: "#7E7C76" },
    light: { light: "#E4E3DF", mid: "#B7B6B1", deep: "#54555A", ink: "#16181D" }
  };

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* smoothed value noise on a lattice, coordinates in cells (same as the original) */
  function makeNoise(scale, cols, rows, rnd) {
    var gw = Math.ceil(cols / scale) + 2, gh = Math.ceil(rows / scale) + 2, g = new Float32Array(gw * gh);
    for (var i = 0; i < g.length; i++) g[i] = rnd();
    function at(x, y) { return g[Math.min(gh - 1, y) * gw + Math.min(gw - 1, x)]; }
    return function (x, y) {
      var gx = x / scale, gy = y / scale, x0 = Math.floor(gx), y0 = Math.floor(gy);
      var fx = gx - x0, fy = gy - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      return at(x0, y0) * (1 - sx) * (1 - sy) + at(x0 + 1, y0) * sx * (1 - sy) +
        at(x0, y0 + 1) * (1 - sx) * sy + at(x0 + 1, y0 + 1) * sx * sy;
    };
  }

  /* parse sprite rows once: { w, h, cells: [dx, dy, colour, …] } */
  function parseSprites(list) {
    return (list || []).map(function (sp) {
      var cells = [], h = sp.rows.length, w = 0;
      sp.rows.forEach(function (row, y) {
        w = Math.max(w, row.length);
        for (var x = 0; x < row.length; x++) { var c = sp.colors[row[x]]; if (c) cells.push(x, y, c); }
      });
      return { w: w, h: h, cells: cells };
    });
  }

  /* one cell at (x, y) px, size S, in the chosen shape */
  function cellDraw(g, shape, x, y, S) {
    if (shape === "dot") { g.beginPath(); g.arc(x + S / 2, y + S / 2, S / 2, 0, Math.PI * 2); g.fill(); }
    else if (shape === "cross") {
      var w = Math.max(1.5, S * 0.3), a = w / 2;
      g.beginPath();
      g.moveTo(x + a, y); g.lineTo(x + S, y + S - a); g.lineTo(x + S - a, y + S); g.lineTo(x, y + a); g.closePath();
      g.moveTo(x + S - a, y); g.lineTo(x + S, y + a); g.lineTo(x + a, y + S); g.lineTo(x, y + S - a); g.closePath();
      g.fill();
    } else if (shape === "knit") {          // one knit stitch: a V of two leaning loops
      var m = S / 2;
      g.beginPath();
      g.moveTo(x, y); g.lineTo(x + m * 0.55, y); g.lineTo(x + m, y + S * 0.62); g.lineTo(x + m, y + S); g.closePath();
      g.moveTo(x + S, y); g.lineTo(x + S - m * 0.55, y); g.lineTo(x + m, y + S * 0.62); g.lineTo(x + m, y + S); g.closePath();
      g.fill();
    } else g.fillRect(x, y, S, S);
  }

  function hexRgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  /* colour at progress p (0..1) through a list of [r,g,b] stops */
  function lifeColor(stops, p) {
    var f = Math.max(0, Math.min(0.9999, p)) * (stops.length - 1), i = Math.floor(f), k = f - i, a = stops[i], b = stops[i + 1];
    return "rgb(" + Math.round(a[0] + (b[0] - a[0]) * k) + "," + Math.round(a[1] + (b[1] - a[1]) * k) + "," + Math.round(a[2] + (b[2] - a[2]) * k) + ")";
  }

  /* one stitch with its two legs in their own colours */
  function stitch(g, x, y, S, left, right) {
    var m = S / 2;
    g.fillStyle = left; g.beginPath();
    g.moveTo(x, y); g.lineTo(x + m * 0.55, y); g.lineTo(x + m, y + S * 0.62); g.lineTo(x + m, y + S); g.closePath(); g.fill();
    g.fillStyle = right; g.beginPath();
    g.moveTo(x + S, y); g.lineTo(x + S - m * 0.55, y); g.lineTo(x + m, y + S * 0.62); g.lineTo(x + m, y + S); g.closePath(); g.fill();
  }
  function rgb(r, g, b) { return "rgb(" + Math.min(255, r | 0) + "," + Math.min(255, g | 0) + "," + Math.min(255, b | 0) + ")"; }

  function mount(root, options) {
    var o = Object.assign({}, DEFAULTS, options);
    o.hole = Object.assign({}, DEFAULTS.hole, options && options.hole);
    var ramp = Object.assign({}, RAMPS[o.theme] || RAMPS.dark, o.field);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var win = root.ownerDocument.defaultView || global;
    var seed = o.seed;
    var sprites = parseSprites(o.sprites);
    var lifeStops = o.colorOverLife ? o.colorOverLife.map(hexRgb) : null;

    root.classList.add("pp");
    var canvas = document.createElement("canvas");
    canvas.className = "pp__field";
    canvas.setAttribute("aria-hidden", "true");
    root.insertBefore(canvas, root.firstChild);
    var ctx = canvas.getContext("2d");
    var stat = document.createElement("canvas");             // pre-rendered cells that never change
    var sctx = stat.getContext("2d");

    var W = 0, H = 0, dpr = 1, cols = 0, rows = 0, mobile = false;
    var edge = [];          // [index, density, phase, colour] for cells near the threshold
    var maskGrid = null;    // 1 = cell is inside the mask shape
    var tone = null;        // photo colours: 3 numbers per half cell (two halves per cell)
    var toneMean = 128;     // average brightness of the photo, so darns keep their own colour
    var solid = null;       // 1 = cell is always on (used by onlyOnHoles)
    var blocks = [];
    var rnd = Math.random;

    /* ---------- landscape ---------- */
    function generate() {
      var r = seed == null ? Math.random : mulberry32(seed);
      var ns = o.noiseScales, nA = makeNoise(ns[0], cols, rows, r), nB = makeNoise(ns[1], cols, rows, r), nD = makeNoise(ns[2], cols, rows, r), nC = makeNoise(12, cols, rows, r);
      var thr = mobile ? o.mobileThreshold : o.threshold, amp = reduced ? 0 : o.breathe, C = o.cell, S = C - o.gap;
      var h = o.hole, rx = mobile ? h.mobileRx : h.rx;
      edge = [];
      rasterMask();
      samplePhoto();
      solid = new Uint8Array(cols * rows);
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.clearRect(0, 0, stat.width, stat.height);
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (o.photo && o.photo.under) {
        var pr = photoRect();
        sctx.drawImage(o.photo.image, pr[0], pr[1], pr[2], pr[3]);
        sctx.globalCompositeOperation = "source-atop";
        sctx.fillStyle = "rgba(24,14,6," + (1 - o.photo.under) + ")"; sctx.fillRect(0, 0, W, H);
        sctx.globalCompositeOperation = "source-over";
      }
      for (var y = 0; y < rows; y++) {
        for (var x = 0; x < cols; x++) {
          if (maskGrid && !maskGrid[y * cols + x]) continue;
          var u = x / cols, v = y / rows;
          var d = 0.5 * nA(x, y) + 0.3 * nB(x, y) + 0.2 * nD(x, y) + (1 - v) * o.topBias;
          var hx = (u - h.x) / rx, hy = (v - h.y) / h.ry, hole = 1 - Math.min(1, hx * hx + hy * hy);
          if (hole > 0) d -= hole * h.strength;
          var cv = nC(x, y);
          var col = cv < 0.3 ? ramp.light : cv < 0.58 ? ramp.mid : cv < 0.82 ? ramp.deep : ramp.ink;
          var ph = r() * Math.PI * 2;
          if (tone) col = cellTone(x, y, null);
          if (d - amp > thr) { solid[y * cols + x] = 1; fieldCell(sctx, x * C, y * C, S, col); }   // always on
          else {
            if (tone && maskGrid) { sctx.fillStyle = "rgba(26,15,7,.66)"; sctx.fillRect(x * C, y * C, C + 0.5, C + 0.5); }   // a hole is dark inside
            if (d + amp > thr) edge.push(x * C, y * C, d, ph, col);                              // shimmers
          }
        }
      }
    }

    /* ---------- photo cells ---------- */
    function photoRect() {
      var im = o.photo.image, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
      var k = o.photo.fit === "contain" ? Math.min(W / iw, H / ih) : Math.max(W / iw, H / ih);
      return [(W - iw * k) / 2, (H - ih * k) / 2, iw * k, ih * k];
    }
    function samplePhoto() {
      tone = null;
      if (!o.photo) return;
      var c = document.createElement("canvas"); c.width = cols * 2; c.height = rows;
      var g = c.getContext("2d", { willReadFrequently: true }), r = photoRect(), C = o.cell;
      g.imageSmoothingQuality = "high";
      g.drawImage(o.photo.image, r[0] / C * 2, r[1] / C, r[2] / C * 2, r[3] / C);
      var px = g.getImageData(0, 0, cols * 2, rows).data, n = cols * 2 * rows, con = o.photo.contrast || 1, gain = o.photo.gain || 1;
      if (o.photo.mask) {
        maskGrid = new Uint8Array(cols * rows);
        for (var m = 0; m < maskGrid.length; m++) maskGrid[m] = px[m * 8 + 3] + px[m * 8 + 7] > 300 ? 1 : 0;
      }
      tone = new Float32Array(n * 3);
      var sum = 0, cnt = 0;
      for (var i = 0; i < n; i++) if (px[i * 4 + 3] > 8) { sum += px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]; cnt++; }
      toneMean = sum / 3 / Math.max(1, cnt);
      for (i = 0; i < n; i++) for (var q = 0; q < 3; q++)
        tone[i * 3 + q] = Math.max(0, ((px[i * 4 + q] - toneMean) * con + toneMean) * gain);
    }
    /* colour of a cell: from the photo, or `dye` (rgb) under the light of the photo. Knit cells get [left, right]. */
    function cellTone(x, y, dye) {
      var i = (y * cols * 2 + x * 2) * 3, a = [0, 0, 0], b = [0, 0, 0], q;
      for (q = 0; q < 3; q++) { a[q] = tone[i + q]; b[q] = tone[i + 3 + q]; }
      if (dye) {
        var la = Math.pow((a[0] + a[1] + a[2]) / 3 / toneMean, 1.25), lb = Math.pow((b[0] + b[1] + b[2]) / 3 / toneMean, 1.25);
        for (q = 0; q < 3; q++) { a[q] = dye[q] * la * 1.08; b[q] = dye[q] * lb * 0.94; }
      }
      if (o.fieldShape === "knit") return [rgb(a[0], a[1], a[2]), rgb(b[0], b[1], b[2])];
      return rgb((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    }
    function fieldCell(g, x, y, S, col) {
      if (typeof col === "string") { g.fillStyle = col; cellDraw(g, o.fieldShape, x, y, S); }
      else stitch(g, x, y, S, col[0], col[1]);
    }

    /* a round block with a picture on it: raw and seared pictures, drawn once in cells, crossfaded over its life */
    var crust = null;
    function pressPhoto(k) {
      var im = o.blockPhoto.image;
      if (!crust) {
        crust = document.createElement("canvas"); crust.width = im.naturalWidth || im.width; crust.height = im.naturalHeight || im.height;
        crust.getContext("2d").drawImage(im, 0, 0);
      }
      var n = k.w, pad = 3, N = n + pad * 2, C = o.cell, S = C - o.gap, i, x, y;
      var small = document.createElement("canvas"); small.width = small.height = n;
      var g = small.getContext("2d", { willReadFrequently: true }), span = Math.min(crust.width, crust.height) * 0.72;
      g.imageSmoothingQuality = "high";
      g.translate(n / 2, n / 2); g.rotate(rnd() * 6.283); g.scale(k.flip ? -1 : 1, 1);
      g.drawImage(crust, (crust.width - span) * rnd(), (crust.height - span) * rnd(), span, span, -n * 0.72, -n * 0.72, n * 1.44, n * 1.44);
      var px = g.getImageData(0, 0, n, n).data;
      var ph = [rnd() * 6.3, rnd() * 6.3, rnd() * 6.3], lo = hexRgb(o.blockPhoto.raw[0]), hi = hexRgb(o.blockPhoto.raw[1]);
      function sheet() { var c = document.createElement("canvas"); c.width = c.height = Math.ceil(N * C * dpr); var q = c.getContext("2d"); q.scale(dpr, dpr); return { c: c, g: q }; }
      var raw = sheet(), done = sheet();
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
        var dx = (x + 0.5 - N / 2) / (n / 2), dy = (y + 0.5 - N / 2) / (n / 2), an = Math.atan2(dy, dx), d = Math.sqrt(dx * dx + dy * dy);
        var rim = 0.93 + 0.035 * Math.sin(an * 5 + ph[0]) + 0.025 * Math.sin(an * 11 + ph[1]) + 0.02 * Math.sin(an * 19 + ph[2]);
        if (d > rim) {                                       // hot fat and shadow around the patty, heavier to the lower right
          var sh = 1 - (d - rim - (dx + dy) * 0.05) / 0.2;
          if (sh > 0) { raw.g.fillStyle = "rgba(10,5,2," + Math.min(0.7, sh * 0.7) + ")"; raw.g.fillRect(x * C, y * C, S, S); }
          continue;
        }
        i = (Math.min(n - 1, Math.max(0, y - pad)) * n + Math.min(n - 1, Math.max(0, x - pad))) * 4;
        var edgeL = d > rim - 0.12 ? 0.72 : 1, l = (1.06 - (dx + dy) * 0.17) * edgeL;   // light from the upper left, darker rim
        var lum = Math.min(1, (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / 150);
        raw.g.fillStyle = rgb((lo[0] + (hi[0] - lo[0]) * lum) * l, (lo[1] + (hi[1] - lo[1]) * lum) * l, (lo[2] + (hi[2] - lo[2]) * lum) * l);
        raw.g.fillRect(x * C, y * C, S, S);
        done.g.fillStyle = rgb(px[i] * l * 1.1, px[i + 1] * l * 1.05, px[i + 2] * l);
        done.g.fillRect(x * C, y * C, S, S);
      }
      k.raw = raw.c; k.done = done.c; k.pad = pad;
    }
    function drawPressed(k, a, age) {
      var C = o.cell, N = k.w + k.pad * 2, x0 = (k.x - k.pad) * C, y0 = (k.y - k.pad) * C, p = Math.max(0, Math.min(1, (age / k.total - 0.08) / 0.62));
      var gs = o.grow > 0 && age < o.grow ? 0.4 + 0.6 * (1 - Math.pow(1 - age / o.grow, 3)) : 1;
      p = p * p * (3 - 2 * p);
      if (gs === 1) {
        ctx.drawImage(k.raw, x0, y0, N * C, N * C);
        if (p) { ctx.globalAlpha = a * p; ctx.drawImage(k.done, x0, y0, N * C, N * C); }
        return;
      }
      for (var r = 0; r < N; r++) {                          // still spreading: one strip of whole cells per row
        var v = r + 0.5 - N / 2, h = Math.floor(Math.sqrt(Math.max(0, Math.pow(N / 2 * gs, 2) - v * v)));
        if (h) ctx.drawImage(k.raw, (N / 2 - h) * C * dpr, r * C * dpr, h * 2 * C * dpr, C * dpr, x0 + (N / 2 - h) * C, y0 + r * C, h * 2 * C, C);
      }
    }

    /* field shape: fill the path (fit: contain, centred) on a cols×rows canvas, keep cells with ink */
    function rasterMask() {
      maskGrid = null;
      if (!o.mask) return;
      var vb = o.mask.viewBox, sc = Math.min(cols / vb[0], rows / vb[1]);
      var c = document.createElement("canvas"); c.width = cols; c.height = rows;
      var g = c.getContext("2d");
      g.setTransform(sc, 0, 0, sc, (cols - vb[0] * sc) / 2, (rows - vb[1] * sc) / 2);
      g.fill(new Path2D(o.mask.path));
      var px = g.getImageData(0, 0, cols, rows).data;
      maskGrid = new Uint8Array(cols * rows);
      for (var i = 0; i < maskGrid.length; i++) maskGrid[i] = px[i * 4 + 3] > 127 ? 1 : 0;
    }
    function inside(x, y) { return x >= 0 && y >= 0 && x < cols && y < rows && (!maskGrid || maskGrid[y * cols + x]); }
    function isHole(x, y) { return inside(x, y) && !solid[y * cols + x]; }

    function resize() {
      var rc = root.getBoundingClientRect();
      W = Math.max(1, rc.width); H = Math.max(1, rc.height);
      dpr = Math.min(win.devicePixelRatio || 1, 2);
      mobile = win.innerWidth <= o.mobile;
      canvas.width = stat.width = Math.round(W * dpr);
      canvas.height = stat.height = Math.round(H * dpr);
      cols = Math.ceil(W / o.cell); rows = Math.ceil(H / o.cell);
      generate();
      measureKeepOut();
      draw();
    }

    /* ---------- text keep-out (phones only, like the original) ---------- */
    var keep = [];
    function measureKeepOut() {
      keep = [];
      if (!mobile || !o.keepOut) return;
      var s = root.getBoundingClientRect();
      root.querySelectorAll(o.keepOut).forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.width) keep.push([r.left - s.left - 6, r.top - s.top - 6, r.right - s.left + 6, r.bottom - s.top + 6]);
      });
    }
    function blocked(x0, y0, x1, y1) {
      for (var i = 0; i < keep.length; i++) { var k = keep[i]; if (x1 > k[0] && x0 < k[2] && y1 > k[1] && y0 < k[3]) return true; }
      return false;
    }

    /* ---------- colour blocks ---------- */
    function between(a) { return a[0] + rnd() * (a[1] - a[0]); }
    function spawn(px, py, calm) {
      var C = o.cell, sz = mobile ? o.mobileBlock : o.block;
      var sp = sprites.length ? sprites[Math.floor(rnd() * sprites.length)] : null;
      var bw = sp ? sp.w : Math.floor(between(sz)), bh = sp ? sp.h : Math.floor(between(sz));
      if (o.blockForm === "disc") bh = bw;
      var cx0 = Math.floor(px / C) + Math.floor(between([-o.jitter, o.jitter]));
      var cy0 = Math.floor(py / C) + Math.floor(between([-o.jitter, o.jitter]));
      if (o.onlyOnHoles) {                                   // darning: centre the block on the nearest hole
        var best = null, bd = Infinity, R = o.holeSearch;
        for (var dy = -R; dy <= R; dy++) for (var dx = -R; dx <= R; dx++) {
          var dd = dx * dx + dy * dy;
          if (dd < bd && dd <= R * R && isHole(cx0 + dx, cy0 + dy)) { bd = dd; best = [cx0 + dx, cy0 + dy]; }
        }
        if (!best) return false;
        cx0 = best[0]; cy0 = best[1];
      }
      if (o.spacing && blocks.some(function (q) {
        return Math.hypot(q.x + q.w / 2 - cx0, q.y + q.h / 2 - cy0) < (q.w + bw) / 2 * o.spacing;
      })) return false;
      var x = cx0 - Math.floor(bw / 2), y = cy0 - Math.floor(bh / 2);
      if (blocked(x * C, y * C, (x + bw) * C, (y + bh) * C)) return false;
      var life = between(mobile ? o.mobileLife : o.life);
      var blk = {
        x: x, y: y, w: bw, h: bh, sprite: sp, flip: rnd() < 0.5,
        color: o.colors[Math.floor(rnd() * o.colors.length)],
        life: life, total: life,
        born: calm ? 0 : -1                                  // ≥ 0 = 1 s fade-in (phones)
      };
      if (tone && o.onlyOnHoles) {                           // yarn under the light of the photo, worked out once
        var dye = hexRgb(blk.color);
        blk.cells = [];
        for (var yy = Math.max(y, 0); yy < y + bh && yy < rows; yy++) for (var xx = Math.max(x, 0); xx < x + bw && xx < cols; xx++)
          if (isHole(xx, yy)) blk.cells.push(xx * C, yy * C, cellTone(xx, yy, dye));
      }
      if (o.blockPhoto) pressPhoto(blk);
      blocks.push(blk);
      if (o.onSpawn) o.onSpawn(blk);
      return true;
    }

    /* ---------- render ---------- */
    var t = 0;
    function draw() {
      var C = o.cell, S = C - o.gap, thr = mobile ? o.mobileThreshold : o.threshold, amp = reduced ? 0 : o.breathe;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(stat, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (var i = 0; i < edge.length; i += 5) {
        if (edge[i + 2] + amp * Math.sin(t * o.shimmerSpeed + edge[i + 3]) > thr) fieldCell(ctx, edge[i], edge[i + 1], S, edge[i + 4]);
      }
      for (var b = 0; b < blocks.length; b++) {
        var k = blocks[b], a = k.life < o.fade ? k.life / o.fade : 1;
        if (k.born >= 0) a = Math.min(a, k.born);
        ctx.globalAlpha = o.alpha * a;
        if (k.sprite) {
          var cl = k.sprite.cells;
          for (var j = 0; j < cl.length; j += 3) {
            var cx = k.x + (k.flip ? k.w - 1 - cl[j] : cl[j]), cy = k.y + cl[j + 1];
            if (!inside(cx, cy)) continue;
            ctx.fillStyle = cl[j + 2]; cellDraw(ctx, o.blockShape, cx * C, cy * C, S);
          }
          continue;
        }
        var age = k.total - k.life;
        if (k.raw) { drawPressed(k, ctx.globalAlpha, age); continue; }
        if (k.cells) { for (var kc = 0; kc < k.cells.length; kc += 3) fieldCell(ctx, k.cells[kc], k.cells[kc + 1], S, k.cells[kc + 2]); continue; }
        ctx.fillStyle = lifeStops ? lifeColor(lifeStops, age / k.total) : k.color;
        var disc = o.blockForm === "disc", r2 = 0, ccx = k.x + k.w / 2, ccy = k.y + k.h / 2;
        if (disc) {
          var gs = o.grow > 0 && age < o.grow ? 0.4 + 0.6 * (1 - Math.pow(1 - age / o.grow, 3)) : 1;   // power2.out spread
          r2 = Math.pow(k.w / 2 * gs, 2);
        }
        for (var yy = Math.max(k.y, 0); yy < k.y + k.h && yy < rows; yy++)
          for (var xx = Math.max(k.x, 0); xx < k.x + k.w && xx < cols; xx++) {
            if (maskGrid && !maskGrid[yy * cols + xx]) continue;
            if (o.onlyOnHoles && solid[yy * cols + xx]) continue;
            if (disc && Math.pow(xx + 0.5 - ccx, 2) + Math.pow(yy + 0.5 - ccy, 2) > r2) continue;
            cellDraw(ctx, o.blockShape, xx * C, yy * C, S);
          }
      }
      ctx.globalAlpha = 1;
    }

    /* ---------- loop ---------- */
    var mx = -1, my = -1, timer = 0, auto = o.autoplay > 0, raf = 0, last = 0, visible = true;
    function frame(now) {
      raf = 0;
      var dt = last ? Math.min((now - last) / 1000, 0.1) : 0.016;
      last = now;
      t += dt; timer += dt;

      if (auto && !mobile) {
        if (t < o.autoplay) {
          var a = t * o.autoSpeed;
          mx = W / 2 + Math.sin(a) * W * o.autoAmp[0];
          my = H / 2 + Math.sin(a * 2) * H * o.autoAmp[1];
        } else { auto = false; mx = my = -1; }
      }
      if (mobile && !touching) {
        if (timer > o.mobileEvery) {
          timer = 0;
          for (var tries = 0; tries < 8; tries++) if (spawn(rnd() * W, rnd() * H, true)) break;
        }
      } else if (mx >= 0 && timer > o.spawnEvery) {
        timer = 0;
        spawn(mx, my, false);
      }

      for (var i = blocks.length - 1; i >= 0; i--) {
        var k = blocks[i];
        k.life -= dt;
        if (k.born >= 0) k.born += dt;
        if (k.life <= 0) { blocks.splice(i, 1); if (o.onExpire) o.onExpire(k); }
      }
      draw();
      if (visible) raf = win.requestAnimationFrame(frame);
    }
    function start() { if (!raf && visible && !reduced) { last = 0; raf = win.requestAnimationFrame(frame); } }
    function stop() { if (raf) win.cancelAnimationFrame(raf); raf = 0; }

    /* ---------- input ---------- */
    var touching = false;
    function local(e) { var r = root.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; }
    function onMove(e) {
      if (reduced) return;
      if (e.pointerType === "touch") { if (!o.touchPaint || !touching) return; }
      else if (mobile) return;
      auto = false;
      local(e);
    }
    function onDown(e) { if (e.pointerType === "touch" && o.touchPaint && !reduced) { touching = true; auto = false; local(e); } }
    function onUp(e) { if (e.pointerType === "touch") { touching = false; mx = my = -1; } }
    function onLeave(e) { if (e.pointerType !== "touch") mx = my = -1; }

    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onUp);
    root.addEventListener("pointerleave", onLeave);

    var ro = new ResizeObserver(function () { resize(); });
    var io = new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); else stop(); });
    resize();
    ro.observe(root);
    io.observe(root);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureKeepOut);
    win.addEventListener("load", measureKeepOut);
    start();

    return {
      /** drop one block at root-relative px (for scripted demos) */
      paint: function (x, y) { spawn(x, y, false); if (reduced) draw(); },
      /** new landscape; pass a number for a fixed one */
      regenerate: function (s) { if (s !== undefined) seed = s; generate(); draw(); },
      destroy: function () {
        stop(); ro.disconnect(); io.disconnect();
        root.removeEventListener("pointermove", onMove);
        root.removeEventListener("pointerdown", onDown);
        root.removeEventListener("pointerup", onUp);
        root.removeEventListener("pointercancel", onUp);
        root.removeEventListener("pointerleave", onLeave);
        win.removeEventListener("load", measureKeepOut);
        canvas.remove(); root.classList.remove("pp");
      }
    };
  }

  global.PixelPaint = { mount: mount };
})(window);
