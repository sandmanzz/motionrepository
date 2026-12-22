/*
 * Pack Rings — garments for the "Wash cycle" variant, drawn in code: a silhouette is clipped, filled with one of
 * our fabric photos (or a flat colour), then gets its seams. Each garment comes in two layers, clean and dirt, so
 * the page can wash it by fading the dirt.
 *
 *   PackRingsGarments(function (g) { … })
 *     g.load    [{ name, clean, dirt }]   data URLs, 320 × 340
 *     g.mended  data URL, 640 × 760: the jeans on a hanger with the darned knee
 */
(function (global) {
  "use strict";

  var W = 320, H = 340, INK = "rgba(31,29,27,.55)";
  var TEXTURES = ["denim", "darn", "tartan", "houndstooth", "knit"];

  function rnd(seed) { return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }; }
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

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
    list.forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], r, 0, Math.PI * 2); g.fill(); });
  }
  /* soft side shading and an outline, so a flat fill reads as cloth */
  function body(g, path, fill) {
    g.save(); g.clip(path);
    fill(g);
    var s = g.createLinearGradient(40, 0, 280, 0);
    s.addColorStop(0, "rgba(31,29,27,.42)"); s.addColorStop(.3, "rgba(255,255,255,.08)");
    s.addColorStop(.55, "rgba(255,255,255,.06)"); s.addColorStop(1, "rgba(31,29,27,.46)");
    g.fillStyle = s; g.fillRect(0, 0, W, H);
    g.restore();
    g.strokeStyle = INK; g.lineWidth = 2.5; g.lineJoin = "round"; g.stroke(path);
  }

  var LIST = [
    { name: "Jeans", path: JEANS, draw: jeans },
    { name: "Tartan shirt", path: SHIRT, draw: function (g, t) {
      body(g, SHIRT, function () { cover(g, t.tartan, 20, 20, 280, 300); });
      line(g, "M94 150Q92 100 88 60M226 150Q228 100 232 60M160 44V310M152 44V310", INK, 2);
      g.fillStyle = "#24304a"; g.fill(new Path2D("M130 30L160 48L142 74L118 38ZM190 30L160 48L178 74L202 38Z"));
      dots(g, [[156, 92], [156, 140], [156, 188], [156, 236], [156, 284]], "#e4dccd", 4);
    } },
    { name: "Houndstooth coat", path: COAT, draw: function (g, t) {
      body(g, COAT, function () { cover(g, t.houndstooth, 20, 10, 280, 320); });
      line(g, "M96 158Q94 104 90 60M224 158Q226 104 230 60M160 150V328", INK, 2.5);
      g.fillStyle = "#1f1d1b"; g.fill(new Path2D("M132 22L160 150L106 92L116 82L104 70ZM188 22L160 150L214 92L204 82L216 70Z"));
      dots(g, [[172, 172], [172, 222], [172, 272]], "#b5532f", 6);
      line(g, "M100 226H140M182 226H222", "#1f1d1b", 5);
    } },
    { name: "Wool jumper", path: KNIT, draw: function (g, t) {
      body(g, KNIT, function () { cover(g, t.knit, 26, 30, 270, 274); });
      line(g, "M92 160Q90 110 86 70M228 160Q230 110 234 70M94 278H226", INK, 2);
      line(g, "M128 34Q160 58 192 34", "#b7a98f", 9);
      for (var x = 100; x < 226; x += 9) line(g, "M" + x + " 280V299", "rgba(31,29,27,.3)", 2);
    } },
    { name: "Work jacket", path: SHIRT, draw: function (g) {
      body(g, SHIRT, function () { g.fillStyle = "#b5532f"; g.fillRect(0, 0, W, H); });
      line(g, "M94 150Q92 100 88 60M226 150Q228 100 232 60M160 46V310", INK, 2.5);
      line(g, "M168 50V308M104 190H146V240H104ZM178 190H220V240H178ZM178 104H216V138H178Z", "#f0c9a8", 1.8, [5, 4]);
      g.fillStyle = "#8f3e21"; g.fill(new Path2D("M130 30L160 48L138 82L112 40ZM190 30L160 48L182 82L208 40Z"));
      dots(g, [[160, 100], [160, 150], [160, 200], [160, 250]], "#1f1d1b", 4.5);
    } },
    { name: "Linen dress", path: DRESS, draw: function (g) {
      body(g, DRESS, function () {
        g.fillStyle = "#e4dccd"; g.fillRect(0, 0, W, H);
        g.fillStyle = "rgba(181,83,47,.5)"; for (var x = 60; x < 262; x += 18) g.fillRect(x, 0, 4, H);
      });
      line(g, "M112 152Q160 162 208 152", "#1f1d1b", 5);
      line(g, "M130 158Q118 240 108 326M160 160V330M190 158Q202 240 212 326", INK, 1.6);
    } }
  ];

  /* the denim photo is one long strip: one leg each, the second mirrored */
  function jeans(g, t) {
    body(g, JEANS, function () {
      g.drawImage(t.denim, 74, 14, 88, 314);
      g.save(); g.translate(248, 0); g.scale(-1, 1); g.drawImage(t.denim, 0, 14, 88, 314); g.restore();
    });
    line(g, "M95 40Q160 48 225 40M160 44V142M100 48Q104 84 92 100M220 48Q216 84 228 100", INK, 2.4);
    line(g, "M168 46Q176 104 162 132M96 36Q160 43 224 36M150 318L160 160L170 318", "#e0a25e", 1.6, [5, 3]);
    dots(g, [[160, 30]], "#c98a4b", 5);
  }

  function dirt(g, path, seed) {
    var r = rnd(seed), i, x, y, s, c;
    g.save(); g.clip(path);
    g.fillStyle = "rgba(92,72,48,.42)"; g.fillRect(0, 0, W, H);
    for (i = 0; i < 9; i++) {
      x = 60 + r() * 200; y = 40 + r() * 270; s = 22 + r() * 46;
      c = g.createRadialGradient(x, y, 0, x, y, s);
      c.addColorStop(0, "rgba(58,40,22,.92)"); c.addColorStop(.65, "rgba(66,47,27,.72)"); c.addColorStop(1, "rgba(66,47,27,0)");
      g.fillStyle = c; g.fillRect(x - s, y - s, s * 2, s * 2);
    }
    for (i = 0; i < 46; i++) dots(g, [[40 + r() * 240, 30 + r() * 290]], "rgba(48,33,18,.8)", 1 + r() * 4);
    g.restore();
  }

  function mended(t) {
    var c = canvas(640, 760), g = c.getContext("2d");
    g.scale(2, 2);
    line(g, "M160 24V14Q160 4 169 6Q177 9 171 16M84 54L160 24L236 54", "#1f1d1b", 4);
    g.translate(0, 44);
    jeans(g, t);
    g.save();                                                       // the darned knee: a photo of real sashiko darning
    g.translate(206, 212); g.rotate(-.05);
    g.beginPath(); g.roundRect(-29, -24, 58, 48, 5); g.clip();
    g.drawImage(t.darn, -34, -24, 68, 48);
    g.restore();
    line(g, "M106 4V16M214 4V16", "#c98a4b", 5);                     // clips
    return c.toDataURL("image/png");
  }

  global.PackRingsGarments = function (done) {
    var t = {};
    Promise.all(TEXTURES.map(function (name) {
      var img = t[name] = new Image();
      img.src = "assets/tex-" + name + ".webp";
      return img.decode();
    })).then(function () {
      done({
        load: LIST.map(function (item, i) {
          var a = canvas(W, H), b = canvas(W, H);
          item.draw(a.getContext("2d"), t);
          dirt(b.getContext("2d"), item.path, 311 * (i + 2));
          return { name: item.name, clean: a.toDataURL("image/png"), dirt: b.toDataURL("image/png") };
        }),
        mended: mended(t)
      });
    });
  };
})(window);
