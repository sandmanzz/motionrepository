/*
 * Ink Comic — artwork for the "Name your poison" variant, drawn in code as two printing plates that share one layout:
 *   tone    only light and dark; the shader turns it into hatching, solid ink and pen lines
 *   colour  only flat colour; the shader lays it underneath, slightly out of register
 *
 *   var art = InkComicSauce();
 *   art.paint({ heat, time, sauce, who, number, price, still })   redraws both plates
 *   art.tone, art.colour   canvases      art.BOTTLE, art.LABEL   crops in 0..1 (x, y, w, h)
 *   art.sauceColour(heat)  → "rgb(…)"
 */
(function (global) {
  "use strict";

  var W = 1280, H = 1024, LW = 800, LH = 760, BX = 822, BY = 10, BW = 450, BH = 1004;
  var CREAM = "#fff3df", INK = "#2b1610", MUSTARD = "#f2b705", KETCHUP = "#d7261e", GREEN = "#4d6b22";

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function grey(v) { v = Math.round(clamp01(v) * 255); return "rgb(" + v + "," + v + "," + v + ")"; }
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
  var RIPE = [[0, "#7d9a2e"], [.28, "#f0a51e"], [.55, "#e2361f"], [1, "#b3140f"]];

  function plate(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

  global.InkComicSauce = function () {
    var tone = plate(W, H), colour = plate(W, H), T = tone.getContext("2d"), C = colour.getContext("2d"), lastHeat = -1;

    /* one shape on both plates */
    function shape(path, light, flat) {
      T.fillStyle = typeof light === "number" ? grey(light) : light; T.fill(path);
      C.fillStyle = flat; C.fill(path);
    }
    function pen(path, width) {
      T.strokeStyle = "#000"; T.lineWidth = width; T.lineCap = T.lineJoin = "round"; T.stroke(path);
    }
    function both(fn) { fn(T); fn(C); }
    function across(x0, x1, stops) {
      var g = T.createLinearGradient(x0, 0, x1, 0);
      stops.forEach(function (s) { g.addColorStop(s[0], grey(s[1])); });
      return g;
    }

    /* ---------- the bottle: glass, sauce, cap ---------- */
    function bottle(heat) {
      both(function (g) { g.clearRect(BX - 10, 0, BW + 20, H); g.save(); g.translate(BX, BY); });
      var round = [[0, .12], [.07, .42], [.2, .98], [.32, .98], [.42, .74], [.74, .5], [.92, .2], [1, .06]];
      var glass = new Path2D("M176 112V286C176 372 6 356 6 470V960Q6 1000 48 1000H402Q444 1000 444 960V470C444 356 274 372 274 286V112Z");
      shape(glass, across(6, 444, round), CREAM);
      C.save(); C.clip(glass); C.fillStyle = css(ramp(RIPE, heat)); C.fillRect(0, 226, BW, BH); C.restore();
      T.save(); T.clip(glass);
      T.fillStyle = "rgba(0,0,0,.4)"; T.fillRect(0, 222, BW, 8);
      T.fillStyle = "rgba(255,255,255,.9)"; T.beginPath(); T.ellipse(70, 640, 11, 230, 0, 0, 7); T.fill();
      T.restore();
      pen(glass, 7);
      var cap = new Path2D("M152 24Q152 4 172 4H278Q298 4 298 24V118H152Z"), ring = new Path2D("M160 118H290V146H160Z");
      shape(ring, .5, KETCHUP); pen(ring, 5);
      shape(cap, across(152, 298, [[0, .2], [.25, .95], [.5, .7], [1, .1]]), KETCHUP); pen(cap, 7);
      for (var x = 172; x < 292; x += 19) pen(new Path2D("M" + x + " 34V108"), 3.5);
      both(function (g) { g.restore(); });
    }

    /* ---------- the chilli: a tapering tube along a curve, lit from the left ---------- */
    function tube(heat, sway) {
      var a = [330 + sway * .4, 188], b = [214 - heat * 26, 430 + sway], c = [400, 548 - heat * 14], d = [640 + sway, 372 - heat * 70], pts = [];
      for (var i = 0; i <= 36; i++) {
        var t = i / 36, u = 1 - t;
        var x = u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0];
        var y = u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1];
        var dx = 3 * (u * u * (b[0] - a[0]) + 2 * u * t * (c[0] - b[0]) + t * t * (d[0] - c[0]));
        var dy = 3 * (u * u * (b[1] - a[1]) + 2 * u * t * (c[1] - b[1]) + t * t * (d[1] - c[1]));
        var l = Math.hypot(dx, dy), r = 112 * Math.pow(1 - Math.pow(t, 1.9), .8) * (t < .14 ? .5 + t * 3.57 : 1) + 3;
        pts.push([x, y, dy / l * r, -dx / l * r]);
      }
      return pts;
    }
    function strip(pts, s0, s1) {
      var p = new Path2D(), i;
      for (i = 0; i < pts.length; i++) p.lineTo(pts[i][0] - pts[i][2] * s0, pts[i][1] - pts[i][3] * s0);
      for (i = pts.length - 1; i >= 0; i--) p.lineTo(pts[i][0] - pts[i][2] * s1, pts[i][1] - pts[i][3] * s1);
      p.closePath();
      return p;
    }
    function blend(poses, heat) {                                        // poses at heat 0, .5 and 1
      var k = heat < .5 ? heat * 2 : heat * 2 - 1, a = poses[heat < .5 ? 0 : 1], b = poses[heat < .5 ? 1 : 2];
      return a.map(function (v, i) { return lerp(v, b[i], k); });
    }
    /* arm as [shoulder, elbow, hand]: folded, on the hips, thrown up */
    var LEFT = [[232, 330, 176, 404, 268, 420], [228, 330, 128, 372, 214, 426], [226, 316, 118, 300, 78, 176]];
    var RIGHT = [[408, 338, 462, 410, 352, 424], [404, 336, 530, 372, 440, 420], [398, 322, 520, 300, 566, 176]];

    function chilli(heat, time, still) {
      var beat = still ? 0 : time, wave = Math.sin(beat * (1.6 + heat * 9)), sway = wave * (4 + heat * 10);
      var pts = tube(heat, sway), body = strip(pts, 1, -1), skin = css(ramp(RIPE, heat)), i, p;

      // fire for hair, drawn first so the calyx sits on it
      var fire = clamp01((heat - .62) / .33);
      if (fire > 0) [[1, KETCHUP], [.62, MUSTARD]].forEach(function (f) {
        p = new Path2D(); p.moveTo(226, 206);
        for (i = 0; i < 7; i++) {
          var x = 226 + i * 35, up = (76 + 46 * Math.sin(i * 2.4 + beat * 11) + (3 - Math.abs(i - 3)) * 22) * fire * f[0];
          p.quadraticCurveTo(x + 2, 196 - up * .4, x + 20, 190 - up); p.quadraticCurveTo(x + 28, 196 - up * .4, x + 35, 206);
        }
        p.closePath();
        shape(p, 1, f[1]); pen(p, 4);
      });

      shape(body, .5, skin);
      for (i = 0; i < 16; i++) {                                         // 16 facets: the hatching needs a rounded form to follow
        var s = 1 - i / 8, n = Math.sin((s - 1 / 16) * Math.PI / 2);
        T.fillStyle = grey(.64 + n * .42 - Math.pow(Math.max(0, -n), 3) * .1);
        T.fill(strip(pts, s, s - .14));
      }
      T.save(); T.clip(body);
      T.fillStyle = "rgba(255,255,255,.9)"; T.beginPath(); T.ellipse(252, 262, 12, 46, .1, 0, 7); T.fill();
      T.restore();
      pen(body, 7);

      // calyx and stalk
      p = new Path2D("M330 196C300 214 256 214 224 196C236 156 288 138 316 140Q312 108 286 92L318 78Q346 104 344 140C378 140 424 158 438 198C402 214 362 212 330 196Z");
      shape(p, across(224, 438, [[0, .9], [.4, .66], [1, .22]]), GREEN); pen(p, 6);

      face(heat, beat, skin, sway * .35);

      [LEFT, RIGHT].forEach(function (poses, side) {
        var a = blend(poses, heat), shake = heat > .6 && !still ? Math.sin(beat * 23 + side * 2) * 9 * (heat - .6) * 2.5 : 0;
        var arm = new Path2D("M" + a[0] + " " + a[1] + "Q" + a[2] + " " + a[3] + " " + (a[4] + shake) + " " + (a[5] - shake));
        pen(arm, 30);
        [[T, grey(.7)], [C, skin]].forEach(function (g) { g[0].strokeStyle = g[1]; g[0].lineWidth = 17; g[0].lineCap = "round"; g[0].stroke(arm); });
        var hand = new Path2D(); hand.arc(a[4] + shake, a[5] - shake, 27, 0, 7);
        for (var j = -1; j < 2; j++) {
          var ang = lerp(side ? Math.PI : 0, -Math.PI / 2, heat) + j * .55;
          hand.moveTo(a[4] + shake + Math.cos(ang) * 32 + 12, a[5] - shake + Math.sin(ang) * 32);
          hand.arc(a[4] + shake + Math.cos(ang) * 32, a[5] - shake + Math.sin(ang) * 32, 12, 0, 7);
        }
        pen(hand, 9); shape(hand, .97, CREAM);
      });

      // sweat, once it stops being funny
      var sweat = clamp01((heat - .3) / .25) * (1 - clamp01((heat - .9) / .1));
      if (sweat > 0) [[196, 250, 0], [470, 236, .4], [500, 306, .75]].forEach(function (d) {
        var fall = still ? .3 : (beat * .9 + d[2]) % 1, x = d[0], y = d[1] + fall * 54, r = 13 * sweat * (1 - fall * .4);
        var drop = new Path2D("M" + x + " " + (y - r * 1.9) + "Q" + (x + r * 1.3) + " " + y + " " + x + " " + (y + r) + "Q" + (x - r * 1.3) + " " + y + " " + x + " " + (y - r * 1.9) + "Z");
        shape(drop, 1, CREAM); pen(drop, 4);
      });
    }

    function face(heat, beat, skin, sway) {
      both(function (g) { g.save(); g.translate(318 + sway, 280); });
      var blink = heat < .6 && beat % 3.4 > 3.25 ? .1 : 1;
      var lid = clamp01(.56 - heat * 1.3), size = lerp(27, 41, heat), dot = lerp(12, 7, heat);
      [-1, 1].forEach(function (s) {
        var x = s * 46, eye = new Path2D(), p = new Path2D();
        eye.ellipse(x, 0, size, size * 1.12 * blink, 0, 0, 7);
        pen(eye, 9); shape(eye, 1, CREAM);
        p.arc(x + 6 - s * heat * 7, 5 + Math.sin(beat * 31) * heat * heat * 3, dot * (blink < 1 ? 0 : 1), 0, 7);
        T.fillStyle = "#000"; T.fill(p);
        if (lid > 0 && blink === 1) {                                    // half asleep
          both(function (g) { g.save(); g.clip(eye); });
          var cover = new Path2D(); cover.rect(x - 60, -60, 120, 60 - size + size * 2 * lid);
          shape(cover, .74, skin); pen(cover, 7);
          both(function (g) { g.restore(); });
        }
        // brows: raised and round when mild, a V when it hurts
        var y = -size - lerp(20, 12, heat), slope = lerp(-7, 26, heat);
        pen(new Path2D("M" + (x + s * 34) + " " + (y - slope * .7) + "Q" + x + " " + (y - lerp(16, 0, heat)) + " " + (x - s * 32) + " " + (y + slope)), lerp(8, 15, heat));
      });
      // mouth: a smile that opens into a scream
      var w = lerp(34, 74, heat), open = clamp01((heat - .3) / .7) * 92, curve = lerp(24, -20, heat), my = 72;
      if (open < 4) pen(new Path2D("M" + -w + " " + my + "Q0 " + (my + curve * 2) + " " + w + " " + my), 8);
      else {
        var mouth = new Path2D("M" + -w + " " + (my + 8) + "Q0 " + (my + curve) + " " + w + " " + (my + 8) + "Q" + w * .9 + " " + (my + open + 14) + " 0 " + (my + open + 14) + "Q" + -w * .9 + " " + (my + open + 14) + " " + -w + " " + (my + 8) + "Z");
        shape(mouth, 0, INK);
        both(function (g) { g.save(); g.clip(mouth); });
        var teeth = new Path2D(); teeth.rect(-w, my - 30, w * 2, 34 + open * .24);
        shape(teeth, 1, CREAM);
        for (var i = -3; i < 4; i++) pen(new Path2D("M" + i * w / 3.4 + " " + (my - 20) + "V" + (my + 4 + open * .24)), 4);
        var tongue = new Path2D(); tongue.ellipse(0, my + open + 16, w * .62, open * .42, 0, 0, 7);
        shape(tongue, .74, KETCHUP);
        both(function (g) { g.restore(); });
        pen(mouth, 7);
      }
      both(function (g) { g.restore(); });
    }

    /* ---------- lettering ---------- */
    function words(text, x, y, size, max, align) {
      text = text.toUpperCase();
      T.font = "400 " + size + "px 'Archivo Black', sans-serif";
      size = Math.min(size, size * max / T.measureText(text).width);
      T.font = "400 " + size + "px 'Archivo Black', sans-serif";
      T.textAlign = align || "left"; T.textBaseline = "alphabetic"; T.fillStyle = "#000";
      T.fillText(text, x, y);
    }

    function label(o) {
      both(function (g) { g.clearRect(0, 0, LW, LH); });
      var sheet = new Path2D(); sheet.rect(0, 0, LW, LH);
      shape(sheet, 1, CREAM);
      words("Patty Club", 34, 66, 44, 380);
      words("Hot sauce", LW - 34, 66, 44, 300, "right");
      // the window is a hole: the shader's own smoke and fire show through it
      both(function (g) { g.clearRect(34, 90, LW - 68, 440); g.save(); g.beginPath(); g.rect(34, 90, LW - 68, 440); g.clip(); });
      C.fillStyle = CREAM; C.fillRect(34, 90, LW - 68, 440);
      chilli(o.heat, o.time, o.still);
      both(function (g) { g.restore(); });
      words(o.sauce, LW / 2, 634, 112, LW - 68, "center");
      var band = new Path2D(); band.rect(34, 662, LW - 68, 64);
      shape(band, 1, MUSTARD); pen(band, 5);
      if (o.number) {
        words(o.number, 54, 709, 40, 170);
        words(o.who, LW / 2, 709, 40, 330, "center");
        words(o.price, LW - 54, 709, 40, 150, "right");
      } else words(o.who, LW / 2, 709, 40, LW - 120, "center");
    }

    return {
      tone: tone, colour: colour,
      BOTTLE: [BX / W, BY / H, BW / W, BH / H], LABEL: [0, 0, LW / W, LH / H],
      bottleAspect: BW / BH, labelAspect: LW / LH,
      ramp: ramp,
      sauceColour: function (heat) { return css(ramp(RIPE, heat)); },
      paint: function (o) {
        if (Math.abs(o.heat - lastHeat) > .004) { bottle(o.heat); lastHeat = o.heat; }
        label(o);
      }
    };
  };
})(window);
