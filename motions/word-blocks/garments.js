/*
 * Word Blocks — the eighteen pieces in "The stockroom lift", drawn in code: a silhouette is clipped, filled with one
 * of our fabric photos (tinted) or a drawn pattern, then gets its seams and its mend.
 *
 *   WordBlocksGarments(function (draw) { … })     called when the fabrics are loaded
 *     draw(ctx, w, h, type, cloth, mend)          paints one piece, fitted into w × h
 *       type   shirt | trousers | coat | knit | dress | jacket
 *       cloth  { tex, tint, scale, stripe, trim }  tex = file in assets/tex-*.webp
 *       mend   { x, y, r, kind: "darn" | "patch" } in the 320 × 340 drawing space
 */
(function (global) {
  "use strict";

  var W = 320, H = 340, INK = "rgba(31,29,27,.6)";
  var TEXTURES = ["cotton", "denim", "flannel", "satin", "tweed", "wool", "knit", "darn"];

  var PATHS = {
    shirt: "M130 30Q160 46 190 30L232 48Q262 118 292 204L250 226L226 150Q224 226 230 306Q160 318 90 306Q96 226 94 150L70 226L28 204Q58 118 88 48Z",
    trousers: "M98 18H222Q230 62 236 112Q242 220 242 324H176L161 142L144 324H78Q78 220 84 112Q90 62 98 18Z",
    coat: "M132 22H188L232 42Q262 122 284 232L244 244L224 158Q226 240 240 328H80Q94 240 96 158L76 244L36 232Q58 122 88 42Z",
    knit: "M128 34Q160 58 192 34L238 54Q272 130 290 236L250 246L228 160Q230 230 226 300H94Q90 230 92 160L70 246L30 236Q48 130 82 54Z",
    dress: "M116 22H128Q134 74 160 78Q186 74 192 22H204Q206 74 222 98Q210 130 208 152Q236 240 254 322Q160 338 66 322Q84 240 112 152Q110 130 98 98Q114 74 116 22Z",
    jacket: "M130 34Q160 50 190 34L234 54Q264 124 288 222L246 238L226 160Q228 220 228 276H92Q92 220 94 160L74 238L32 222Q56 124 86 54Z"
  };

  function line(g, d, color, width, dash) {
    g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash || []);
    g.stroke(new Path2D(d)); g.setLineDash([]);
  }
  function dots(g, list, color, r) {
    g.fillStyle = color;
    list.forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], r, 0, Math.PI * 2); g.fill(); });
  }
  function shape(g, d, color) { g.fillStyle = color; g.fill(new Path2D(d)); }

  function cloth(g, img, c) {
    if (img) {
      var s = (c.scale || 1) * W / img.width, w = img.width * s, h = img.height * s;
      for (var y = 0; y < H; y += h) for (var x = 0; x < W; x += w) g.drawImage(img, x, y, w + 1, h + 1);
    }
    if (c.tint || !img) {
      g.globalCompositeOperation = img ? "multiply" : "source-over";
      g.fillStyle = c.tint || "#8a8070"; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "source-over";
    }
    if (c.stripe) {                                                 // [colour, step, width, across]
      g.fillStyle = c.stripe[0];
      for (var i = 0; i < W + H; i += c.stripe[1]) {
        if (c.stripe[3]) g.fillRect(0, i, W, c.stripe[2]); else g.fillRect(i, 0, c.stripe[2], H);
      }
    }
  }

  var DETAIL = {
    shirt: function (g, t) {
      line(g, "M94 150Q92 100 88 60M226 150Q228 100 232 60M168 44V310M152 44V310", INK, 2);
      line(g, "M176 112H214V152H176Z", INK, 1.8);
      shape(g, "M130 30L160 48L142 78L116 38ZM190 30L160 48L178 78L204 38Z", t);
      dots(g, [[160, 92], [160, 140], [160, 188], [160, 236], [160, 284]], "#f3ecdf", 4);
    },
    trousers: function (g) {
      line(g, "M95 40Q160 48 225 40M160 44V142M100 48Q104 84 92 100M220 48Q216 84 228 100", INK, 2.4);
      line(g, "M168 46Q176 104 162 132M96 36Q160 43 224 36M150 318L160 160L170 318", "rgba(224,162,94,.9)", 1.6, [5, 3]);
      dots(g, [[160, 30]], "#c98a4b", 5);
    },
    coat: function (g, t) {
      line(g, "M96 158Q94 104 90 60M224 158Q226 104 230 60M160 150V328", INK, 2.5);
      shape(g, "M132 22L160 150L106 92L116 82L104 70ZM188 22L160 150L214 92L204 82L216 70Z", t);
      dots(g, [[172, 172], [172, 222], [172, 272]], "#1f1d1b", 6);
      line(g, "M100 226H140M182 226H222", "#1f1d1b", 5);
    },
    knit: function (g, t) {
      line(g, "M92 160Q90 110 86 70M228 160Q230 110 234 70M94 278H226", INK, 2);
      line(g, "M128 34Q160 58 192 34", t, 10);
      for (var x = 100; x < 226; x += 9) line(g, "M" + x + " 280V299", "rgba(31,29,27,.35)", 2);
    },
    dress: function (g, t) {
      line(g, "M112 152Q160 162 208 152", t, 6);
      line(g, "M130 158Q118 240 108 326M160 160V330M190 158Q202 240 212 326", INK, 1.6);
    },
    jacket: function (g, t) {
      line(g, "M94 160Q92 104 87 64M226 160Q228 104 233 64M160 48V276M94 258H226", INK, 2.5);
      line(g, "M168 52V256M106 118H146V160H106ZM176 118H216V160H176ZM106 132H146M176 132H216", "rgba(240,201,168,.95)", 1.8, [5, 4]);
      shape(g, "M130 34L160 50L138 86L110 44ZM190 34L160 50L182 86L210 44Z", t);
      dots(g, [[160, 100], [160, 146], [160, 192], [160, 238]], "#c98a4b", 5);
    }
  };

  function mended(g, m, t) {
    g.save();
    g.translate(m.x, m.y); g.rotate(-.06);
    g.beginPath(); g.roundRect(-m.r, -m.r * .8, m.r * 2, m.r * 1.6, 4);
    if (m.kind === "darn" && t.darn) { g.save(); g.clip(); g.drawImage(t.darn, -m.r * 1.15, -m.r, m.r * 2.3, m.r * 2); g.restore(); }
    else {
      g.fillStyle = "#b5532f"; g.fill();
      g.strokeStyle = "#f3ecdf"; g.lineWidth = 2; g.setLineDash([5, 4]);
      g.beginPath(); g.roundRect(-m.r + 4, -m.r * .8 + 4, m.r * 2 - 8, m.r * 1.6 - 8, 2); g.stroke();
    }
    g.restore();
  }

  global.WordBlocksGarments = function (done) {
    var t = {};
    Promise.all(TEXTURES.map(function (name) {
      return new Promise(function (ok) {
        var img = new Image();
        img.onload = function () { t[name] = img; ok(); };
        img.onerror = ok;                                           // a missing fabric leaves a flat colour, not an empty wall
        img.src = "assets/tex-" + name + ".webp";
      });
    })).then(function () {
      done(function (g, w, h, type, c, m) {
        var s = Math.min(w / W, h / H), path = new Path2D(PATHS[type]);
        g.save();
        g.translate((w - W * s) / 2, (h - H * s) / 2); g.scale(s, s);
        g.save(); g.clip(path);
        cloth(g, t[c.tex], c);
        var side = g.createLinearGradient(40, 0, 280, 0);             // side shading, so a flat fill reads as cloth
        side.addColorStop(0, "rgba(31,29,27,.42)"); side.addColorStop(.3, "rgba(255,255,255,.08)");
        side.addColorStop(.55, "rgba(255,255,255,.06)"); side.addColorStop(1, "rgba(31,29,27,.46)");
        g.fillStyle = side; g.fillRect(0, 0, W, H);
        g.restore();
        DETAIL[type](g, c.trim || "#1f1d1b");
        if (m) mended(g, m, t);
        g.strokeStyle = INK; g.lineWidth = 2.5; g.lineJoin = "round"; g.stroke(path);
        g.restore();
      });
    });
  };
})(window);
