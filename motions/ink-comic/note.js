/*
 * Ink Comic — artwork for the "Paid in cloth" variant: a Second Seam credit note. Garments, portrait and paper are
 * photos; only the security print (guilloche, braid, rules) and the lettering are drawn.
 *
 *   InkComicNote.garments(done)     done({ atlas, crops: [{ name, value, code, crop, picture }], PORTRAIT, portrait, paper })
 *     atlas = the coat of the portrait and every garment on one canvas, evened out in tone, for the shader to print
 *     picture = the same garment as it lies on the counter, the plain photo
 *   InkComicNote.layout(w, h)       where everything sits on a note of w × h px
 *   InkComicNote.page(ctx, layout, state)   the flat print on its paper: guilloche, border, lettering, signature
 *   InkComicNote.sheet(canvas, …)   the uncut sheet: neighbouring notes in pale ink and crop marks
 */
(function (global) {
  "use strict";

  var TAU = Math.PI * 2, INK = "#1f1d1b", CLAY = "#b5532f", PAPER = "#f3ecdf";
  var GW = 320, GH = 340, PW = 470, PH = 745, AIR = 25;                 // the portrait has a little air above the collar

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function part(p, a, b) { return clamp01((p - a) / (b - a)); }
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

  /* ============================== garments ============================== */
  var LIST = [
    { name: "Jeans", value: 12, code: "JN", photo: "g-jeans" },
    { name: "Tartan shirt", value: 6, code: "TS", photo: "g-tartan-shirt" },
    { name: "Tweed coat", value: 24, code: "TC", photo: "g-houndstooth-coat" },
    { name: "Wool jumper", value: 10, code: "WJ", photo: "g-jumper" },
    { name: "Work jacket", value: 18, code: "WK", photo: "g-rust-shirt" },
    { name: "Linen dress", value: 8, code: "LD", photo: "g-white-dress" }
  ];

  /* the whole garment, for the counter */
  function whole(img) {
    var c = canvas(GW, GH), s = Math.min(GW / img.width, GH / img.height), w = img.width * s, h = img.height * s, g = c.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(img, (GW - w) / 2, GH - h, w, h);
    return c;
  }
  /* for the printer: grey, and every cloth, pale or dark, stretched over the same range of light, so the folds carry it */
  function sitter(img, w, h, fill) {
    var c = canvas(w, h), g = c.getContext("2d"), s = Math.min(w * fill / img.width, h * fill / img.height), light = [], i;
    g.imageSmoothingQuality = "high";
    g.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s);
    var d = g.getImageData(0, 0, w, h), p = d.data;
    function lum(i) { return p[i] * .299 + p[i + 1] * .587 + p[i + 2] * .114; }
    for (i = 0; i < p.length; i += 16) if (p[i + 3] > 200) light.push(lum(i));
    light.sort(function (a, b) { return a - b; });
    var low = light[Math.floor(light.length * .02)], high = light[Math.floor(light.length * .97)];
    for (i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = 255 * (.08 + .5 * clamp01((lum(i) - low) / (high - low)));
    g.putImageData(d, 0, 0);
    return c;
  }

  function garments(done) {
    var W = PW + GW * 3, H = PH;
    Promise.all(["portrait", "paper"].concat(LIST.map(function (item) { return item.photo; })).map(function (name) {
      var img = new Image();
      img.src = "assets/" + name + ".webp";
      return img.decode().then(function () { return img; });
    })).then(function (photos) {
      var atlas = canvas(W, H), g = atlas.getContext("2d");
      g.drawImage(sitter(photos[0], PW, PH - AIR, 1), 0, AIR);
      done({
        atlas: atlas, portrait: photos[0], paper: photos[1],
        PORTRAIT: [0, 0, PW / W, PH / H],
        crops: LIST.map(function (item, i) {
          var x = PW + (i % 3) * GW, y = Math.floor(i / 3) * 360;
          g.drawImage(sitter(photos[i + 2], GW, GH, .97), x, y);
          return { name: item.name, value: item.value, code: item.code, picture: whole(photos[i + 2]), crop: [x / W, y / H, GW / W, GH / H] };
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
      L.title = [u * .95, u * .23, u * .132]; L.sub = [u * .955, u * .325, u * .07]; L.good = [u * .955, u * .405, u * .04];
      L.vignette = { x: u * 1.1, y: u * .625, w: u * .254, h: u * .27 };
      L.sign = [u * .95, u * .9, u * .52];
      L.mark = [u * 1.26, u * .43, u * .28 + r, u * .46];
      L.thread = [u * 1.575 + r, Math.max(1.1, u * .0042)];
      L.window = [u * 1.63 + r, u * .1, u * .47, u * .72];
      L.serial = [u * 1.63 + r, u * .895, u * .038]; L.made = [u * .1, u * .925, u * .036];
    } else {
      L.rose = [u * .32, u * .59, u * .235]; L.sum = u * .24;
      L.title = [u * .08, u * .2, u * .13]; L.sub = [u * .085, u * .29, u * .07];
      L.vignette = { x: u * .71, y: u * .45, w: u * .24, h: u * .26 };
      L.sign = [u * .62, u * .87, u * .62];
      L.mark = [u * .585, u * .55, u * .2, u * .26];
      L.thread = [u * .835, 1.6];
      L.window = [u * .88, u * .09, w - u * .97, u * .6];
      L.serial = [u * .085, u * .93, u * .045];
    }
    return L;
  }

  /* ============================== engraving ============================== */
  /* a lathe rosette: many hairline rings whose petals drift a little from one to the next, so they weave a net */
  function rosette(g, cx, cy, R, n, petals, depth, twist, p, color, width) {
    g.strokeStyle = color; g.lineWidth = width;
    for (var i = 0; i < p * n; i++) {
      var base = R * (.3 + .7 * (i + 1) / n) / (1 + depth);
      g.beginPath();
      for (var j = 0; j <= 300; j++) {
        var a = j / 300 * TAU, r = base * (1 + depth * Math.cos(a * petals + i * twist)) * (1 + .035 * Math.cos(a * petals * 3 - i * twist * 2));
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
    var size = L.sum * (text.length > 2 ? .92 : 1.1), w = Math.ceil(size * 1.8 * k), h = Math.ceil(size * 1.3 * k), x = L.rose[0] - w / k / 2, y = L.rose[1] - h / k * .53;
    g.save(); g.globalCompositeOperation = "destination-out"; g.lineJoin = "round"; g.lineWidth = size * .15;
    g.font = "400 " + size + "px 'Instrument Serif', serif"; g.textAlign = "center"; g.strokeText(text, x + w / k / 2, y + h / k * .76); g.fillText(text, x + w / k / 2, y + h / k * .76); g.restore();
    plate = plate || canvas(1, 1);
    plate.width = w; plate.height = h;
    var p = plate.getContext("2d");
    p.font = "400 " + size * k + "px 'Instrument Serif', serif"; p.textAlign = "center"; p.textBaseline = "alphabetic";
    p.fillStyle = INK; p.fillText(text, w / 2, h * .76);
    p.globalCompositeOperation = "destination-out";
    var gap = Math.max(3, size * k * .032);
    for (var l = h * .76 - gap; l > h * .3; l -= gap) p.fillRect(0, l, w, gap * .5 * fine * Math.max(0, l / h - .25) * 1.7);
    g.drawImage(plate, x, y, w / k, h / k);
  }

  /* state: { v (0..1 printed so far), sum, made, serial, until, light, strokes ([[x, y] in 0..1]), paper (photo), portrait (photo, only for the neighbours) } */
  function page(ctx, L, s) {
    var k = ctx.canvas.width / L.w, u = L.h, v = s.v, hair = Math.max(.6, u * .0021);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, L.w, L.h);
    field(ctx, L, .35 + .65 * part(v, 0, .55), "rgba(181,83,47,.26)");
    rosette(ctx, L.rose[0], L.rose[1], L.rose[2], 30, 22, .075, .3, .5 + .5 * part(v, 0, .75), "rgba(181,83,47,.75)", hair * .55);
    rosette(ctx, L.rose[0], L.rose[1], L.rose[2], 30, 22, .075, -.3, .5 + .5 * part(v, 0, .75), "rgba(181,83,47,.75)", hair * .55);
    rosette(ctx, L.rose[0], L.rose[1], L.rose[2] * .74, 14, 16, .09, .4, part(v, .3, .9), "rgba(31,29,27,.5)", hair * .5);
    rosette(ctx, L.rose[0], L.rose[1], L.rose[2] * .74, 14, 16, .09, -.4, part(v, .3, .9), "rgba(31,29,27,.5)", hair * .5);
    if (L.wide) rosette(ctx, L.mark[0] + L.mark[2] * .5, u * .66, u * .2, 18, 16, .09, .4, part(v, .4, 1) * (1 - s.light), "rgba(181,83,47,.5)", hair * .5);
    if (L.wide) rosette(ctx, L.mark[0] + L.mark[2] * .5, u * .66, u * .2, 18, 16, .09, -.4, part(v, .4, 1) * (1 - s.light), "rgba(181,83,47,.5)", hair * .5);
    var m = u * .045, w = L.window, g;
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1, u * .003); ctx.strokeRect(m * .45, m * .45, L.w - m * .9, u - m * .9);
    braid(ctx, m, m, L.w - m * 2, u - m * 2, u * .015, u * .085, 6, .12 + .88 * part(v, .05, .5), CLAY, hair * .6);
    braid(ctx, m, m, L.w - m * 2, u - m * 2, u * .019, u * .17, 4, part(v, .4, .85), INK, hair * .5);

    // the window behind the coat: a dark ground, turned on the same lathe
    ctx.save();
    ctx.globalCompositeOperation = "destination-out"; ctx.fillRect(w[0] - 5, w[1] - 5, w[2] + 10, w[3] + 10);
    ctx.globalCompositeOperation = "source-over";
    ctx.beginPath(); ctx.rect(w[0], w[1], w[2], w[3]); ctx.clip();
    g = ctx.createRadialGradient(w[0] + w[2] * .3, w[1] + w[3] * .2, 0, w[0] + w[2] * .4, w[1] + w[3] * .4, w[3] * .85);
    g.addColorStop(0, "#6d4030"); g.addColorStop(1, "#241c19"); ctx.fillStyle = g; ctx.fillRect(w[0], w[1], w[2], w[3]);
    rosette(ctx, w[0] + w[2] / 2, w[1] + w[3] * .42, w[3] * .95, 46, 26, .06, .4, 1, "rgba(233,190,160,.3)", hair * .5);
    if (s.portrait) ctx.drawImage(s.portrait, w[0], w[1] + w[2] * .053, w[2], w[2] * s.portrait.height / s.portrait.width);
    ctx.restore();
    ctx.lineWidth = Math.max(.75, u * .0025); ctx.strokeRect(w[0] - 3, w[1] - 3, w[2] + 6, w[3] + 6);

    ctx.textBaseline = "alphabetic"; ctx.lineJoin = "round";
    ctx.save(); ctx.globalCompositeOperation = "destination-out";
    [L.title, L.sub].forEach(function (b, i) {                            // the waves stop short of the lettering
      ctx.lineWidth = u * .03;
      ctx.font = (i ? "italic " : "") + "400 " + b[2] + "px 'Instrument Serif', serif"; ctx.textAlign = "left";
      ctx.strokeText(i ? "Credit note" : "Second Seam", b[0], b[1]);
    });
    ctx.restore(); ctx.fillStyle = INK;
    serif(ctx, "Second Seam", L.title[0], L.title[1], L.title[2]);
    ctx.fillStyle = CLAY; serif(ctx, "Credit note", L.sub[0], L.sub[1], L.sub[2], true);
    ctx.fillStyle = INK;
    if (L.good) mono(ctx, "For mended clothes, and mending", L.good[0], L.good[1], L.good[2], u * .62);
    if (L.good && s.until) mono(ctx, s.until, L.good[0], L.good[1] + u * .054, L.good[2], u * .62);
    if (L.made && s.made) {                                               // from the bottom up, three garments to a line
      var rows = [], all = s.made.slice();
      while (all.length) rows.push(all.splice(0, 3).join(", "));
      rows.forEach(function (t, i) { mono(ctx, i ? t : "Paid with " + t + (rows[1] ? "," : ""), L.made[0], L.made[1] - (rows.length - 1 - i) * u * .043, L.made[2], u * .8); });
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
    ctx.globalCompositeOperation = "destination-over"; cotton(ctx, s.paper, L.w, L.h); ctx.globalCompositeOperation = "source-over";
  }

  /* the stock: one photo of cotton paper, laid as a seamless tile */
  function cotton(g, photo, w, h) {
    if (!photo) return;
    var tile = g.createPattern(photo, "repeat");
    tile.setTransform(new DOMMatrix().scale(.7)); g.fillStyle = tile; g.fillRect(0, 0, w, h);
  }

  /* neighbours on the uncut sheet, and the marks the knife follows */
  function sheet(c, w, h, x, y, L, k, art) {
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    var one = canvas(Math.round(L.w * k), Math.round(L.h * k)), g = c.getContext("2d"), gap = Math.max(16, L.h * .06);
    page(one.getContext("2d"), L, { v: .8, sum: 20, strokes: [], light: 0, portrait: art.portrait });
    g.setTransform(k, 0, 0, k, 0, 0);
    cotton(g, art.paper, w, h);
    g.globalAlpha = .3;
    for (var i = -2; i < 3; i++) for (var j = -2; j < 3; j++) {
      if (i || j) g.drawImage(one, x + i * (L.w + gap), y + j * (L.h + gap), L.w, L.h);
    }
    g.globalAlpha = 1; g.strokeStyle = INK; g.lineWidth = .75;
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
