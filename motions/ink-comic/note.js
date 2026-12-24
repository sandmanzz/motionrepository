/*
 * Ink Comic — artwork for the "Paid in cloth" variant: a Second Seam credit note, drawn in code.
 *
 *   InkComicNote.garments(done)     done({ atlas, crops: [{ name, value, code, crop, picture }], PORTRAIT })
 *     atlas = the wanderer's portrait and every garment on one canvas, for the shader to engrave
 *   InkComicNote.layout(w, h)       where everything sits on a note of w × h px
 *   InkComicNote.page(ctx, layout, state)   the flat print: guilloche, border, lettering, signature (transparent paper)
 *   InkComicNote.sheet(canvas, …)   the uncut sheet: neighbouring notes in pale ink and crop marks
 *
 * The garment drawings follow pack-rings/garments.js (silhouette, fabric photo, seams).
 */
(function (global) {
  "use strict";

  var TAU = Math.PI * 2, INK = "#1f1d1b", CLAY = "#b5532f", PAPER = "#f3ecdf";
  var SEAM = "rgba(31,29,27,.6)", GW = 320, GH = 340;

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function part(p, a, b) { return clamp01((p - a) / (b - a)); }
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

  /* ============================== garments ============================== */
  var JEANS = new Path2D("M98 18H222Q230 62 236 112Q242 220 242 324H176L161 142L144 324H78Q78 220 84 112Q90 62 98 18Z");
  var SHIRT = new Path2D("M130 30Q160 46 190 30L232 48Q262 118 292 204L250 226L226 150Q224 226 230 306Q160 318 90 306Q96 226 94 150L70 226L28 204Q58 118 88 48Z");
  var COAT = new Path2D("M132 22H188L232 42Q262 122 284 232L244 244L224 158Q226 240 240 328H80Q94 240 96 158L76 244L36 232Q58 122 88 42Z");
  var KNIT = new Path2D("M128 34Q160 58 192 34L238 54Q272 130 290 236L250 246L228 160Q230 230 226 300H94Q90 230 92 160L70 246L30 236Q48 130 82 54Z");
  var DRESS = new Path2D("M116 22H128Q134 74 160 78Q186 74 192 22H204Q206 74 222 98Q210 130 208 152Q236 240 254 322Q160 338 66 322Q84 240 112 152Q110 130 98 98Q114 74 116 22Z");

  function cover(g, img, x, y, w, h) {
    var s = Math.max(w / img.width, h / img.height);
    g.drawImage(img, x + (w - img.width * s) / 2, y + (h - img.height * s) / 2, img.width * s, img.height * s);
  }
  function line(g, d, color, width, dash) {
    g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash || []);
    g.stroke(new Path2D(d)); g.setLineDash([]);
  }
  function dots(g, list, color, r) {
    g.fillStyle = color;
    list.forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.fill(); });
  }
  function body(g, path, fill) {
    g.save(); g.clip(path);
    fill();
    var s = g.createLinearGradient(40, 0, 280, 0);
    s.addColorStop(0, "rgba(31,29,27,.42)"); s.addColorStop(.3, "rgba(255,255,255,.08)");
    s.addColorStop(.55, "rgba(255,255,255,.06)"); s.addColorStop(1, "rgba(31,29,27,.46)");
    g.fillStyle = s; g.fillRect(0, 0, GW, GH);
    g.restore();
    g.strokeStyle = SEAM; g.lineWidth = 2.5; g.lineJoin = "round"; g.stroke(path);
  }
  var LIST = [
    { name: "Jeans", value: 12, code: "JN", draw: function (g, t) {
      body(g, JEANS, function () {
        g.drawImage(t.denim, 74, 14, 88, 314);
        g.save(); g.translate(248, 0); g.scale(-1, 1); g.drawImage(t.denim, 0, 14, 88, 314); g.restore();
      });
      line(g, "M95 40Q160 48 225 40M160 44V142M100 48Q104 84 92 100M220 48Q216 84 228 100", SEAM, 2.4);
      line(g, "M168 46Q176 104 162 132M96 36Q160 43 224 36M150 318L160 160L170 318", "#e0a25e", 1.6, [5, 3]);
      dots(g, [[160, 30]], "#c98a4b", 5);
    } },
    { name: "Tartan shirt", value: 6, code: "TS", draw: function (g, t) {
      body(g, SHIRT, function () { cover(g, t.tartan, 20, 20, 280, 300); });
      line(g, "M94 150Q92 100 88 60M226 150Q228 100 232 60M160 44V310M152 44V310", SEAM, 2);
      g.fillStyle = "#24304a"; g.fill(new Path2D("M130 30L160 48L142 74L118 38ZM190 30L160 48L178 74L202 38Z"));
      dots(g, [[156, 92], [156, 140], [156, 188], [156, 236], [156, 284]], "#e4dccd", 4);
    } },
    { name: "Tweed coat", value: 24, code: "TC", draw: function (g, t) {
      body(g, COAT, function () { cover(g, t.houndstooth, 20, 10, 280, 320); });
      line(g, "M96 158Q94 104 90 60M224 158Q226 104 230 60M160 150V328", SEAM, 2.5);
      g.fillStyle = INK; g.fill(new Path2D("M132 22L160 150L106 92L116 82L104 70ZM188 22L160 150L214 92L204 82L216 70Z"));
      dots(g, [[172, 172], [172, 222], [172, 272]], CLAY, 6);
      line(g, "M100 226H140M182 226H222", INK, 5);
    } },
    { name: "Wool jumper", value: 10, code: "WJ", draw: function (g, t) {
      body(g, KNIT, function () { cover(g, t.knit, 26, 30, 270, 274); });
      line(g, "M92 160Q90 110 86 70M228 160Q230 110 234 70M94 278H226", SEAM, 2);
      line(g, "M128 34Q160 58 192 34", "#b7a98f", 9);
      for (var x = 100; x < 226; x += 9) line(g, "M" + x + " 280V299", "rgba(31,29,27,.3)", 2);
    } },
    { name: "Work jacket", value: 18, code: "WK", draw: function (g) {
      body(g, SHIRT, function () { g.fillStyle = CLAY; g.fillRect(0, 0, GW, GH); });
      line(g, "M94 150Q92 100 88 60M226 150Q228 100 232 60M160 46V310", SEAM, 2.5);
      line(g, "M168 50V308M104 190H146V240H104ZM178 190H220V240H178ZM178 104H216V138H178Z", "#f0c9a8", 1.8, [5, 4]);
      g.fillStyle = "#8f3e21"; g.fill(new Path2D("M130 30L160 48L138 82L112 40ZM190 30L160 48L182 82L208 40Z"));
      dots(g, [[160, 100], [160, 150], [160, 200], [160, 250]], INK, 4.5);
    } },
    { name: "Linen dress", value: 8, code: "LD", draw: function (g) {
      body(g, DRESS, function () {
        g.fillStyle = "#efe8da"; g.fillRect(0, 0, GW, GH);
        g.fillStyle = "rgba(181,83,47,.5)"; for (var x = 60; x < 262; x += 18) g.fillRect(x, 0, 4, GH);
      });
      line(g, "M112 152Q160 162 208 152", INK, 5);
      line(g, "M130 158Q118 240 108 326M160 160V330M190 158Q202 240 212 326", SEAM, 1.6);
    } }
  ];

  /* the portrait: hood, face and shoulder out of the full figure */
  var FACE = { x: .535, y: 0, w: .37, h: .32 }, PW = 560, PH = 730;

  /* drawn small first: the weave of the wool would turn into specks, an engraver only wants the folds */
  function portrait(g, m) {
    var c = canvas(PW / 2, PH / 2), p = c.getContext("2d"), glow;
    function man() { p.drawImage(m, FACE.x * m.width, FACE.y * m.height, FACE.w * m.width, FACE.h * m.height, 0, 0, c.width, c.height); }
    p.imageSmoothingQuality = "high";
    man();
    glow = p.createRadialGradient(PW * .35, PH * .22, 0, PW * .35, PH * .22, PW * .13);     // a lamp on the face, which sits deep in the hood
    glow.addColorStop(0, "rgba(255,255,255,.34)"); glow.addColorStop(1, "rgba(255,255,255,0)");
    p.globalCompositeOperation = "color-dodge"; p.fillStyle = glow; p.fillRect(0, 0, c.width, c.height);
    p.globalCompositeOperation = "destination-in"; man();
    g.drawImage(c, 0, 0, PW, PH);
  }

  function garments(done) {
    var t = {}, W = PW + GW * 3, H = PH;
    Promise.all([["wanderer", "wanderer"], ["denim", "tex-denim"], ["tartan", "tex-tartan"], ["houndstooth", "tex-houndstooth"], ["knit", "tex-knit"]].map(function (f) {
      var img = t[f[0]] = new Image();
      img.src = "assets/" + f[1] + ".webp";
      return img.decode();
    })).then(function () {
      var atlas = canvas(W, H), g = atlas.getContext("2d"), m = t.wanderer;
      portrait(g, m);
      done({
        atlas: atlas,
        PORTRAIT: [0, 0, PW / W, PH / H],
        crops: LIST.map(function (item, i) {
          var c = canvas(GW, GH), x = PW + (i % 3) * GW, y = Math.floor(i / 3) * 360;
          item.draw(c.getContext("2d"), t);
          g.drawImage(c, x, y);
          return { name: item.name, value: item.value, code: item.code, picture: c, crop: [x / W, y / H, GW / W, GH / H] };
        })
      });
    });
  }

  /* ============================== layout ============================== */
  function layout(w, h) {
    var wide = w / h > 1.8, u = h, L = { w: w, h: h, wide: wide };
    if (wide) {
      var r = w - u * 2.2;                                                // whatever is wider than 2.2 : 1 goes to the watermark field
      L.rose = [u * .5, u * .47, u * .35]; L.sum = u * .34;
      L.title = [u * .95, u * .23, u * .132]; L.sub = [u * .955, u * .325, u * .07]; L.good = [u * .955, u * .4, u * .032];
      L.vignette = { x: u * 1.09, y: u * .615, w: u * .25, h: u * .28 };
      L.sign = [u * .95, u * .89, u * .52];
      L.mark = [u * 1.26, u * .43, u * .28 + r, u * .46];
      L.thread = [u * 1.575 + r, Math.max(1.6, u * .0065)];
      L.window = [u * 1.63 + r, u * .1, u * .47, u * .72];
      L.serial = [u * 1.63 + r, u * .9, u * .034]; L.made = [u * .1, u * .925, u * .03];
    } else {
      L.rose = [u * .32, u * .59, u * .235]; L.sum = u * .24;
      L.title = [u * .08, u * .2, u * .13]; L.sub = [u * .085, u * .29, u * .07];
      L.vignette = { x: u * .7, y: u * .42, w: u * .2, h: u * .22 };
      L.sign = [u * .62, u * .87, u * .62];
      L.mark = [u * .585, u * .55, u * .2, u * .26];
      L.thread = [u * .835, 1.6];
      L.window = [u * .88, u * .09, w - u * .97, u * .6];
      L.serial = [u * .085, u * .93, u * .045];
    }
    return L;
  }

  /* ============================== engraving ============================== */
  /* a lathe rosette: nested rings whose petals drift, drawn one after another as p goes 0..1 */
  function rosette(g, cx, cy, R, n, petals, depth, twist, p, color, width) {
    var done = p * n;
    g.strokeStyle = color; g.lineWidth = width;
    for (var i = 0; i < done; i++) {
      var k = (i + 1) / n, base = R * (.24 + .76 * k) / (1 + depth), end = Math.min(1, done - i) * TAU;
      g.beginPath();
      for (var a = 0; a <= end + .001; a += TAU / 240) {
        var r = base * (1 + depth * Math.cos(a * petals + i * twist)) * (1 + .03 * Math.cos(a * petals * 3 - i * twist));
        g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      g.stroke();
    }
  }
  /* a braid of sine lines along the four sides */
  function braid(g, x, y, w, h, amp, waves, strands, p, color, width) {
    g.strokeStyle = color; g.lineWidth = width;
    var total = 2 * (w + h), nx = Math.round(w / waves), ny = Math.round(h / waves);
    for (var s = 0; s < strands; s++) {
      g.beginPath();
      for (var d = 0; d <= total * p; d += 2.5) {
        var phase = s / strands * TAU, off, px, py;
        if (d < w) { off = Math.sin(d / w * nx * TAU + phase) * amp; px = x + d; py = y + off; }
        else if (d < w + h) { off = Math.sin((d - w) / h * ny * TAU + phase) * amp; px = x + w - off; py = y + d - w; }
        else if (d < 2 * w + h) { off = Math.sin((d - w - h) / w * nx * TAU + phase) * amp; px = x + w - (d - w - h); py = y + h - off; }
        else { off = Math.sin((d - 2 * w - h) / h * ny * TAU + phase) * amp; px = x + off; py = y + h - (d - 2 * w - h); }
        g.lineTo(px, py);
      }
      g.stroke();
    }
  }
  function field(g, L, p, color) {
    var n = L.wide ? 46 : 30, u = L.h;
    g.strokeStyle = color; g.lineWidth = Math.max(.5, u * .0016);
    for (var i = 0; i < n * p; i++) {
      var y = u * (.09 + .82 * i / n);
      g.beginPath();
      for (var x = u * .06; x < L.w - u * .06; x += 5) {
        g.lineTo(x, y + Math.sin(x / u * 5 + i * .3) * u * .02 + Math.sin(x / u * 13 - i * .22) * u * .008);
      }
      g.stroke();
    }
  }
  function serif(g, text, x, y, size, italic, align) {
    g.font = (italic ? "italic " : "") + "400 " + size + "px 'Instrument Serif', serif";
    g.textAlign = align || "left"; g.fillText(text, x, y);
  }
  function mono(g, text, x, y, size, max) {
    g.font = "500 " + size + "px 'IBM Plex Mono', monospace"; g.textAlign = "left"; g.fillText(text, x, y, max);
  }

  /* the sum, cut with fine lines like the numerals on an engraved plate */
  var plate = null;
  function sum(g, L, k, text, fine) {
    var size = L.sum * (text.length > 2 ? .92 : 1.1), w = Math.ceil(size * 1.8 * k), h = Math.ceil(size * 1.3 * k);
    plate = plate || canvas(1, 1);
    plate.width = w; plate.height = h;
    var p = plate.getContext("2d");
    p.font = "400 " + size * k + "px 'Instrument Serif', serif"; p.textAlign = "center"; p.textBaseline = "alphabetic";
    p.lineJoin = "round"; p.strokeStyle = PAPER; p.lineWidth = size * k * .13;
    p.strokeText(text, w / 2, h * .76);
    p.fillStyle = INK; p.fillText(text, w / 2, h * .76);
    p.globalCompositeOperation = "source-atop"; p.fillStyle = PAPER;
    var gap = Math.max(3, size * k * .045);
    for (var y = h * .76 - gap; y > h * .3; y -= gap) p.fillRect(0, y, w, gap * .42 * fine * (y / h - .2) * 1.7);
    p.globalCompositeOperation = "source-over";
    g.drawImage(plate, L.rose[0] - w / k / 2, L.rose[1] - h / k * .53, w / k, h / k);
  }

  /* state: { v (0..1 engraved so far), sum, made, serial, until, light, strokes ([[x, y] in 0..1]) } */
  function page(ctx, L, s) {
    var k = ctx.canvas.width / L.w, u = L.h, v = s.v, hair = Math.max(.6, u * .0021);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, L.w, L.h);
    field(ctx, L, part(v, 0, .55), "rgba(181,83,47,.3)");
    rosette(ctx, L.rose[0], L.rose[1], L.rose[2], 26, 12, .13, .32, .2 + .8 * part(v, 0, .75), CLAY, hair);
    rosette(ctx, L.rose[0], L.rose[1], L.rose[2] * .8, 12, 7, .2, -.5, part(v, .35, .9), "rgba(31,29,27,.75)", hair * .8);
    if (L.wide) rosette(ctx, L.mark[0] + L.mark[2] * .5, u * .66, u * .2, 11, 9, .1, .4, part(v, .5, 1) * (1 - s.light), "rgba(181,83,47,.42)", hair * .8);
    var m = u * .045;
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1, u * .004); ctx.strokeRect(m * .45, m * .45, L.w - m * .9, u - m * .9);
    braid(ctx, m, m, L.w - m * 2, u - m * 2, u * .015, u * .085, 5, .12 + .88 * part(v, .05, .5), CLAY, hair);
    braid(ctx, m, m, L.w - m * 2, u - m * 2, u * .019, u * .17, 3, part(v, .4, .85), INK, hair * .8);

    ctx.textBaseline = "alphabetic"; ctx.lineJoin = "round";
    ctx.fillStyle = INK;
    [L.title, L.sub].forEach(function (b, i) {                            // paper-coloured halo: the waves stop short of the lettering
      ctx.strokeStyle = PAPER; ctx.lineWidth = u * .03;
      ctx.font = (i ? "italic " : "") + "400 " + b[2] + "px 'Instrument Serif', serif"; ctx.textAlign = "left";
      ctx.strokeText(i ? "Credit note" : "Second Seam", b[0], b[1]);
    });
    serif(ctx, "Second Seam", L.title[0], L.title[1], L.title[2]);
    ctx.fillStyle = CLAY; serif(ctx, "Credit note", L.sub[0], L.sub[1], L.sub[2], true);
    ctx.fillStyle = INK;
    if (L.good) mono(ctx, "For mended clothes, and mending", L.good[0], L.good[1], L.good[2], u * .62);
    if (L.good && s.until) mono(ctx, s.until, L.good[0], L.good[1] + u * .045, L.good[2], u * .62);
    if (L.made && s.made) {                                               // from the bottom up, three garments to a line
      var rows = [], all = s.made.slice();
      while (all.length) rows.push(all.splice(0, 3).join(", "));
      rows.forEach(function (t, i) { mono(ctx, i ? t : "Paid with " + t + (rows[1] ? "," : ""), L.made[0], L.made[1] - (rows.length - 1 - i) * u * .036, L.made[2], u * .8); });
    }
    if (s.serial) mono(ctx, s.serial, L.serial[0], L.serial[1], L.serial[2], L.wide ? L.window[2] : u * .48);

    // signature line and signature
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1, u * .003);
    ctx.beginPath(); ctx.moveTo(L.sign[0], L.sign[1]); ctx.lineTo(L.sign[0] + L.sign[2], L.sign[1]); ctx.stroke();
    ctx.lineWidth = Math.max(1.8, u * .0085); ctx.lineCap = "round";
    s.strokes.forEach(function (st) {
      ctx.beginPath();
      st.forEach(function (p, i) {                                        // through the midpoints: smooth at any sampling rate
        var x = p[0] * L.w, y = p[1] * L.h, q = st[i + 1];
        if (!i) ctx.moveTo(x, y);
        if (q) ctx.quadraticCurveTo(x, y, (x + q[0] * L.w) / 2, (y + q[1] * L.h) / 2); else ctx.lineTo(x + .01, y);
      });
      ctx.stroke();
    });
    sum(ctx, L, k, "£" + s.sum, part(v, .1, .6));
  }

  /* neighbours on the uncut sheet, and the marks the knife follows */
  function sheet(c, w, h, x, y, L, k) {
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    var one = canvas(Math.round(L.w * k), Math.round(L.h * k)), g = c.getContext("2d"), gap = Math.max(16, L.h * .06);
    page(one.getContext("2d"), L, { v: .8, sum: 20, strokes: [], light: 0 });
    g.setTransform(k, 0, 0, k, 0, 0);
    g.globalAlpha = .34;
    for (var i = -2; i < 3; i++) for (var j = -2; j < 3; j++) {
      if (i || j) g.drawImage(one, x + i * (L.w + gap), y + j * (L.h + gap), L.w, L.h);
    }
    g.globalAlpha = 1; g.strokeStyle = INK; g.lineWidth = 1;
    var m = gap / 2, a = gap * .8;
    [[x, y, -1, -1], [x + L.w, y, 1, -1], [x, y + L.h, -1, 1], [x + L.w, y + L.h, 1, 1]].forEach(function (p) {
      g.beginPath();
      g.moveTo(p[0] + p[2] * m, p[1]); g.lineTo(p[0] + p[2] * (m + a), p[1]);
      g.moveTo(p[0], p[1] + p[3] * m); g.lineTo(p[0], p[1] + p[3] * (m + a));
      g.stroke();
    });
  }

  global.InkComicNote = { garments: garments, layout: layout, page: page, sheet: sheet, PAPER: PAPER };
})(window);
