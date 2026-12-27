/*
 * Press Wheels — the photos of "Dip school", and the sauce on them. A dipped side keeps its own photo; the coat is a
 * second layer, computed once per pairing from that photo: its outline swells a little, its crumbs and edges become a
 * height map, and that is lit from the upper left like the photos are.
 *
 *   PressWheelsSides.load(sides, sauces) → Promise      every picture is decoded
 *   PressWheelsSides.side(side)          → element      the food on its skewer, fills a box of 4 : 5
 *   PressWheelsSides.coat(element, side, sauce)         puts the coat on (hidden until `.is-coated`); null takes it off
 *   PressWheelsSides.pot(sauce, front)   → <img>        front = only what stands before the dipped side
 */
(function (global) {
  "use strict";

  var BOX = 4 / 5, TOP = .13, LONG = 105, RES = 250, PAD = 16;       // box ratio · room for the skewer · how far the skewer
  // reaches above the box in % of it (it stays behind the tray while a side is dipped) · px height of a coat · px around it
  var images = {}, coats = {};

  function url(kind, id) { return "assets/" + kind + "-" + id + ".webp"; }
  function load(sides, sauces) {
    var list = sides.map(function (s) { return ["bite", s.id]; }).concat(sauces.map(function (s) { return ["pot", s.id]; }));
    return Promise.all(list.map(function (l) {
      var im = images[l.join("-")] = new Image();
      im.src = url(l[0], l[1]);
      return im.decode().catch(function () {});
    }));
  }

  function side(s) {
    var k = Math.min(BOX / s.w, (1 - TOP) / s.h), h = s.h * k * 100, el = document.createElement("div");
    el.className = "ds-food";
    el.innerHTML = '<img class="ds-skewer" src="assets/skewer.webp" alt="" style="height:' + (LONG + TOP * 100 + h * s.low) + '%">' +
      '<div class="ds-bite" style="top:' + TOP * 100 + '%;height:' + h + '%;aspect-ratio:' + s.w + "/" + s.h + '"><img src="' + url("bite", s.id) + '" alt="" draggable="false"></div>';
    return el;
  }

  function pot(s, front) {
    var im = new Image();
    im.src = url("pot", s.id); im.alt = ""; im.draggable = false;
    im.className = front ? "ds-near" : "ds-far";
    return im;
  }

  /* ---------- the coat ---------- */
  function step(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function blur(src, w, h, r) {                                        // two box passes each way
    var a = src, b, x, y, i, sum, n = 2 * r + 1;
    for (var p = 0; p < 4; p++) {
      var across = p % 2 === 0, len = across ? w : h, rows = across ? h : w, d = across ? 1 : w, e = across ? w : 1;
      b = new Float32Array(w * h);
      for (y = 0; y < rows; y++) {
        sum = 0;
        for (i = -r; i <= r; i++) sum += a[y * e + Math.min(len - 1, Math.max(0, i)) * d];
        for (x = 0; x < len; x++) {
          b[y * e + x * d] = sum / n;
          sum += a[y * e + Math.min(len - 1, x + r + 1) * d] - a[y * e + Math.max(0, x - r) * d];
        }
      }
      a = b;
    }
    return a;
  }
  function make(s, sauce) {
    var key = s.id + sauce.id, im = images["bite-" + s.id];
    if (coats[key] || !im || !im.naturalWidth) return coats[key];
    var fh = RES, fw = Math.round(RES * s.w / s.h), w = fw + 2 * PAD, h = fh + 2 * PAD, cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    var g = cv.getContext("2d", { willReadFrequently: true });
    g.drawImage(im, PAD, PAD, fw, fh);
    var out = g.getImageData(0, 0, w, h), px = out.data, N = w * h, shape = new Float32Array(N), grain = new Float32Array(N), i, x, y;
    var line = PAD + fh * .44, foot = 0;                              // the sauce stops here, in a slow wave
    for (i = 0; i < N; i++) {
      x = i % w; y = (i / w) | 0;
      var a = px[i * 4 + 3] / 255, wave = line + Math.sin(x * .047 + s.w) * 5 + Math.sin(x * .13 + s.h) * 2.4;
      shape[i] = a * step(-2, 2, y - wave); grain[i] = a * (px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11) / 255;
      if (shape[i] > .5) foot = y;
    }
    // three runs hang from the lowest edge
    [[.34, 11], [.55, 15], [.7, 8]].forEach(function (d) {
      var cx = PAD + fw * d[0], top = foot;
      while (top > 0 && shape[(top * w + cx) | 0] < .5) top--;
      if (top < foot - fh * .2) return;
      for (var yy = top - 6; yy < Math.min(h - 2, top + d[1]); yy++) for (var xx = -5; xx <= 5; xx++) {
        var r = 3 + 1.8 * step(top, top + d[1], yy); if (yy > top + d[1] - r) r = Math.sqrt(Math.max(0, r * r - Math.pow(yy - top - d[1] + r, 2)));
        if (Math.abs(xx) <= r) shape[yy * w + Math.round(cx + xx)] = 1;
      }
    });
    var swollen = blur(shape, w, h, 2), body = blur(shape, w, h, 7), crumb = blur(grain, w, h, 2), H = new Float32Array(N), A = new Float32Array(N);
    for (i = 0; i < N; i++) {
      x = i % w; y = (i / w) | 0;
      A[i] = step(.16, .42, swollen[i]);
      H[i] = body[i] * 15 + crumb[i] * 9 + (Math.sin(x * .09 + y * .05) + Math.sin(y * .12 - x * .04 + 2)) * .5;
    }
    H = blur(H, w, h, 1);
    var c = sauce.rgb, pale = (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255;      // a pale sauce lets light through: softer shade
    for (i = 0; i < N; i++) {
      x = i % w; y = (i / w) | 0;
      if (A[i] < .01 || x < 1 || y < 1 || x > w - 2 || y > h - 2) { px[i * 4 + 3] = 0; continue; }
      var nx = H[i - 1] - H[i + 1], ny = H[i - w] - H[i + w], l = 1 / Math.sqrt(nx * nx + ny * ny + 1.6);
      nx *= l; ny *= l;
      var nz = 1.265 * l, diff = Math.max(0, -nx * .46 - ny * .62 + nz * .64);
      var spec = Math.pow(Math.max(0, -nx * .25 - ny * .36 + nz * .9), 42) * sauce.gloss, wide = Math.pow(Math.max(0, -nx * .3 - ny * .46 + nz * .84), 9) * .16 * sauce.gloss;
      var lit = .42 + .3 * pale + (.74 - .32 * pale) * diff, rim = 1 - (.32 - .16 * pale) * (1 - step(.3, .85, body[i]));
      for (var k = 0; k < 3; k++) px[i * 4 + k] = Math.min(255, c[k] * lit * rim + 255 * (spec * .8 + wide));
      px[i * 4 + 3] = 255 * A[i] * Math.min(1, sauce.thick + spec);
    }
    g.putImageData(out, 0, 0);
    if (sauce.bits) {                                                 // herbs, chilli, relish
      g.globalCompositeOperation = "source-atop";
      for (i = 0; i < sauce.bits[1]; i++) {
        var u = PAD + fw * ((i * .7549 + .13) % 1), v = PAD + fh * (.5 + .46 * ((i * .5698 + .4) % 1)), sz = 1.6 + (i * .73 % 1) * 1.7;
        g.fillStyle = "rgba(0,0,0,.22)"; g.beginPath(); g.ellipse(u + .8, v + 1, sz * 1.3, sz * .8, i, 0, 7); g.fill();
        g.fillStyle = "rgba(" + sauce.bits[0].join() + ",.9)"; g.beginPath(); g.ellipse(u, v, sz * 1.3, sz * .8, i, 0, 7); g.fill();
      }
    }
    cv.pad = [PAD / fw * 100, PAD / fh * 100];
    return coats[key] = cv;
  }
  function coat(el, s, sauce) {
    var bite = el.querySelector(".ds-bite"), old = bite.querySelector("canvas"), src = sauce && make(s, sauce);
    if (old) old.remove();
    if (!src) return;
    var cv = document.createElement("canvas");
    cv.width = src.width; cv.height = src.height; cv.className = "ds-coat";
    cv.getContext("2d").drawImage(src, 0, 0);
    cv.style.cssText = "left:" + -src.pad[0] + "%;top:" + -src.pad[1] + "%;width:" + (100 + 2 * src.pad[0]) + "%;height:" + (100 + 2 * src.pad[1]) + "%";
    bite.appendChild(cv);
  }

  global.PressWheelsSides = { load: load, side: side, coat: coat, pot: pot };
})(window);
