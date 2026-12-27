/*
 * Ink Comic — artwork for the "Name your poison" variant, composed from photos (a chilli, a bottle, its paper, and the
 * light on a steel counter as gold foil) as two printing plates that share one layout:
 *   tone    only light and dark, for the pen: the shader hatches and outlines it
 *   colour  the finished print; the shader lets it soak in over the pen work
 * Only the chillies are engraved. The lettering is on the colour plate, so it stays sharp, and so is the bottle.
 *
 *   InkComicSauce(done)   done(art) once the photos are in
 *   art.paint({ heat, sauce, who, number, price })   redraws both plates
 *   art.tone, art.colour   canvases      art.BOTTLE, art.LABEL   crops in 0..1 (x, y, w, h)
 *   art.box(x, y, w, h)    where the bottle crop goes so that the bottle itself fills x, y, w, h (the rest is shadow)
 */
(function (global) {
  "use strict";

  var W = 1455, H = 1140, LW = 780, LH = 808, BW = 335, BH = 1079, BX = LW + 80, SIDE = 240, ROOM = 60, EDGE = 12;     // SIDE and ROOM leave space for its shadow; EDGE is trimmed off the label, so no pen line runs along it
  var INK = "#2b1610", L0 = 60, R0 = LW - 60;                // the lettering runs from L0 to R0
  // the chillies of the fan, in the order they arrive: one for mild, five for lava. Each hangs a little differently
  var FAN = [0, 1, -1, 2, -2], BEND = [0, -20, 24, 16, -30], OPEN = 13.5, LEAN = -31, PAD = 40;

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  /* colour at p on a list of [position, hex] stops */
  function ramp(stops, p) {
    var i = 1;
    while (i < stops.length - 1 && p > stops[i][0]) i++;
    var a = stops[i - 1], b = stops[i], k = clamp01((p - a[0]) / (b[0] - a[0])), c = rgb(a[1]), d = rgb(b[1]);
    return c.map(function (v, j) { return lerp(v, d[j], k); });
  }
  function css(c) { return "rgb(" + c.map(Math.round).join(",") + ")"; }
  /* a chilli ripens as it gets hotter, and so does the sauce */
  /* half ripe is a bright orange: a hue swap alone turns a dark red photo brown, so light is added around that point */
  function glow(heat) { return "rgba(255,150,20," + (.62 * Math.max(0, 1 - Math.abs(heat - .32) / .22)).toFixed(3) + ")"; }
  var RIPE = [[0, "#8a9a1c"], [.3, "#ee9a12"], [.52, "#dc1e0e"], [1, "#cf2208"]];

  function plate(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function load(name) { var img = new Image(); img.src = "assets/" + name + ".webp"; return img.decode().then(function () { return img; }); }

  /* one photo, bent a little: a length of chilli that curls up or hangs */
  function bend(photo, by) {
    var w = photo.width, c = plate(w, photo.height + PAD * 2), g = c.getContext("2d");
    for (var x = 0; x < w; x++) g.drawImage(photo, x, 0, 1, photo.height, x, PAD + by * Math.pow(x / w, 2), 1, photo.height);
    return c;
  }
  /* what the pen follows: its light, from the channel that carries it. The stalk is kept apart, it stays green */
  function separate(photo) {
    var w = photo.width, h = photo.height, light = plate(w, h), stalk = plate(w, h), g = light.getContext("2d"), s = stalk.getContext("2d");
    g.drawImage(photo, 0, 0);
    var a = g.getImageData(0, 0, w, h), b = s.createImageData(w, h), p = a.data, q = b.data;
    for (var i = 0; i < p.length; i += 4) {
      var green = p[i + 1] > p[i] * .78, v = green ? p[i + 1] * 1.5 : p[i] * .8 + p[i + 1] * .5;
      v = Math.pow(clamp01((v - 26) / 172), .68) * 255;
      if (green) { q[i] = p[i]; q[i + 1] = p[i + 1]; q[i + 2] = p[i + 2]; q[i + 3] = p[i + 3]; }
      p[i] = p[i + 1] = p[i + 2] = v;
    }
    g.putImageData(a, 0, 0); s.putImageData(b, 0, 0);
    return { photo: photo, light: light, stalk: stalk, skin: plate(w, h) };
  }

  function studio(chilliPhoto, bottlePhoto, paperPhoto, foilPhoto) {
    var tone = plate(W, H), colour = plate(W, H), T = tone.getContext("2d"), C = colour.getContext("2d"), lastHeat = -1;
    var pods = BEND.map(function (b) { return separate(bend(chilliPhoto, b)); }), cw = chilliPhoto.width, ch = pods[0].photo.height, one = plate(cw, ch), O = one.getContext("2d");
    function both(fn) { fn(T); fn(C); }
    var grain = C.createPattern(paperPhoto, "repeat"), foil = foils();

    /* the same photo in the colour of this heat; the stalk stays green */
    function ripen(heat) {
      pods.forEach(function (pod, i) {
        var K = pod.skin.getContext("2d");
        K.globalCompositeOperation = "copy"; K.drawImage(pod.photo, 0, 0);
        K.globalCompositeOperation = "hue"; K.fillStyle = css(ramp(RIPE, clamp01(heat - i * .02))); K.fillRect(0, 0, cw, ch);
        K.globalCompositeOperation = "color-dodge"; K.fillStyle = glow(heat); K.fillRect(0, 0, cw, ch);
        K.globalCompositeOperation = "soft-light"; K.fillStyle = "rgba(255,255,255," + lerp(.34, .1, heat) + ")"; K.fillRect(0, 0, cw, ch);
        K.globalCompositeOperation = "destination-in"; K.drawImage(pod.photo, 0, 0);
        K.globalCompositeOperation = "source-over"; K.drawImage(pod.stalk, 0, 0);
      });
    }

    /* gold leaf, blocked onto the label: a double frame and a band, with a pressed edge */
    function foils() {
      var c = plate(LW, LH), g = c.getContext("2d");
      g.strokeStyle = g.fillStyle = "#000";
      g.lineWidth = 5; g.strokeRect(34.5, 34.5, LW - 69, LH - 69);
      g.lineWidth = 1.6; g.strokeRect(43, 43, LW - 86, LH - 86);
      g.fillRect(L0, 702, R0 - L0, 50);
      var m = plate(LW, LH), k = m.getContext("2d");                     // the metal itself: one photo, its light slanting across
      k.setTransform(1, -.16, .5, 1, -LH * .5, LW * .16);
      for (var y = -2; y < 12; y++) k.drawImage(foilPhoto, 0, y * 90, 1300, 91);
      g.globalCompositeOperation = "source-in"; g.drawImage(m, 0, 0);
      var out = plate(LW, LH), o = out.getContext("2d");
      o.shadowColor = "rgba(70,38,8,.55)"; o.shadowOffsetX = 1; o.shadowOffsetY = 1.6; o.shadowBlur = 1.5; o.drawImage(c, 0, 0);
      return out;
    }

    function bottle(heat) {
      C.clearRect(LW, 0, W - LW, H);
      C.save(); C.translate(BX + BW / 2, BH * .985);         // its shadow on the table: tight at the base, long to the right
      [[.2, 1.38, .085, .34], [.04, .62, .032, .62]].forEach(function (s) {
        C.save(); C.translate(s[0] * BW, 0); C.scale(s[1] * BW * .62, s[2] * BW);
        var g = C.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, "rgba(43,22,16," + s[3] + ")"); g.addColorStop(.5, "rgba(43,22,16," + s[3] * .5 + ")"); g.addColorStop(1, "rgba(43,22,16,0)");
        C.fillStyle = g; C.beginPath(); C.arc(0, 0, 1, 0, 7); C.fill(); C.restore();
      });
      C.restore();
      var b = plate(BW, BH), g = b.getContext("2d");
      g.drawImage(bottlePhoto, 0, 0, BW, BH);
      g.globalCompositeOperation = "hue"; g.fillStyle = css(ramp(RIPE, heat));
      g.fillRect(0, BH * .118, BW, BH * .382); g.fillRect(0, BH * .82, BW, BH * .15);                                   // sauce above and below the paper
      g.globalCompositeOperation = "color-dodge"; g.fillStyle = glow(heat); g.fillRect(0, BH * .118, BW, BH * .382); g.fillRect(0, BH * .82, BW, BH * .15);
      g.globalCompositeOperation = "destination-in"; g.drawImage(bottlePhoto, 0, 0, BW, BH);
      C.drawImage(b, BX, 0);
    }

    function chillies(heat) {
      var full = clamp01((heat - .5) / .4), x = L0 + lerp(34, 60, full), y = lerp(540, 505, full), s = lerp(1.08, .93, heat), open = lerp(OPEN, 11, full);
      for (var i = FAN.length - 1; i >= 0; i--) {
        var k = i ? clamp01((heat * 5 - i) / .7) : 1;
        if (!k) continue;
        var a = (LEAN + FAN[i] * open * (.75 + .25 * k)) * Math.PI / 180, size = s * (1 - i * .035), pod = pods[i], top = -PAD - (ch - PAD * 2) * .22;
        both(function (g) { g.save(); g.translate(x, y); g.rotate(a); g.scale(size, size); });
        T.drawImage(grown(pod.light, k), 0, top);
        C.shadowColor = "rgba(58,22,10,.5)"; C.shadowBlur = 20; C.shadowOffsetX = 7; C.shadowOffsetY = 15;                  // each lies on the one behind, light from the upper left
        C.drawImage(grown(pod.skin, k), 0, top);
        both(function (g) { g.restore(); });
      }
    }
    /* it is drawn from the stalk to the tip */
    function grown(src, k) {
      if (k === 1) return src;
      O.globalCompositeOperation = "copy"; O.drawImage(src, 0, 0);
      var g = O.createLinearGradient(cw * (k * 1.15 - .15), 0, cw * k * 1.15, 0); g.addColorStop(0, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
      O.globalCompositeOperation = "destination-in"; O.fillStyle = g; O.fillRect(0, 0, cw, ch);
      return one;
    }

    /* ---------- lettering ---------- */
    function words(text, x, y, size, max, align, face) {
      face = face || "400 #px 'Archivo Black', sans-serif";
      C.font = face.replace("#", size);
      size = Math.min(size, size * max / C.measureText(text).width);
      C.font = face.replace("#", size);
      C.textAlign = align || "left"; C.textBaseline = "alphabetic"; C.fillStyle = INK;
      C.fillText(text, x, y);
    }
    var MONO = "700 #px 'Space Mono', monospace";

    function label(o) {
      var mid = LW / 2;
      C.save(); C.beginPath(); C.rect(0, 0, LW, LH); C.clip();
      T.fillStyle = "#fff"; T.fillRect(0, 0, LW, LH); C.fillStyle = "#fff"; C.fillRect(0, 0, LW, LH);
      chillies(o.heat);
      words("Patty Club", L0 + 6, 104, 40, 300);
      words("Hot sauce", R0 - 6, 104, 40, 300, "right");
      words("Small batch", L0 + 6, 136, 21, 300, "left", MONO);
      words("150 ml", R0 - 6, 136, 21, 200, "right", MONO);
      words(o.sauce, mid, 672, 120, R0 - L0, "center");
      C.globalCompositeOperation = "multiply"; C.fillStyle = grain; C.fillRect(0, 0, LW, LH);      // everything is printed on the same cotton paper
      C.globalCompositeOperation = "source-over"; C.drawImage(foil, 0, 0);
      if (o.number) {
        words(o.number, L0 + 18, 737, 27, 160);
        words(o.who, mid, 737, 27, 300, "center");
        words(o.price, R0 - 18, 737, 27, 140, "right");
      } else words(o.who, mid, 737, 27, R0 - L0 - 60, "center");
      C.restore();
    }

    return {
      tone: tone, colour: colour, ramp: ramp,
      BOTTLE: [(BX - ROOM) / W, 0, (ROOM + BW + SIDE) / W, 1], LABEL: [EDGE / W, EDGE / H, (LW - EDGE * 2) / W, (LH - EDGE * 2) / H],
      bottleAspect: BW / BH, labelAspect: (LW - EDGE * 2) / (LH - EDGE * 2),
      box: function (x, y, w, h) { return [x - w * ROOM / BW, y, w * (ROOM + BW + SIDE) / BW, h * H / BH]; },
      paint: function (o) {
        if (Math.abs(o.heat - lastHeat) > .004) { ripen(o.heat); bottle(o.heat); lastHeat = o.heat; }
        label(o);
      }
    };
  }

  global.InkComicSauce = function (done) {
    Promise.all(["chilli", "hot-sauce", "paper", "foil"].map(load)).then(function (p) { done(studio(p[0], p[1], p[2], p[3])); });
  };
})(window);
