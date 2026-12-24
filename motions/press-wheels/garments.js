/*
 * Press Wheels — garments for "The swap rails", drawn in code: a silhouette hanging from a hanger is clipped, filled
 * with one of our fabric photos or a plain cloth, then gets folds, seams, trims and a paper tag with its credits.
 *
 *   PressWheelsGarments.make(item) → { front, side, shade }   empty canvases, so the rails can be built at once
 *   PressWheelsGarments.paint(list) → Promise                 fills them when the fabrics and the tag font are in
 *
 * item: { cut, cloth, trim?, credits, … }, see CUTS and CLOTH for the names.
 * front = the garment seen flat on, side = the thin profile you see edge on, shade = its flat silhouette (for haze).
 */
(function (global) {
  "use strict";

  var W = 300, H = 440, SIDE = 84, RES = 1.7, INK = "rgba(31,29,27,.5)";
  var FABRICS = ["tartan", "houndstooth", "denim", "darn", "wool", "satin"];
  var tex = {};

  /* body, then the parts that hang in front of it (sleeves). Shoulders sit on the hanger at y ≈ 76 */
  var SLEEVE_L = "M78 74Q54 84 49 134L40 292Q56 300 73 296L90 158Z", SLEEVE_R = "M222 74Q246 84 251 134L260 292Q244 300 227 296L210 158Z";
  var CUTS = {
    shirt:  { body: "M118 58Q150 76 182 58L224 75L218 170Q216 250 222 322Q186 338 150 326Q114 338 78 322Q84 250 82 170L76 75Z", sleeves: [SLEEVE_L, SLEEVE_R], neck: "M118 58Q150 76 182 58Q150 66 118 58Z" },
    tee:    { body: "M116 60Q150 88 184 60L224 76L217 168Q216 236 220 300Q150 314 80 300Q84 236 83 168L76 76Z", sleeves: ["M78 74Q52 88 38 150Q56 164 78 164L92 112Z", "M222 74Q248 88 262 150Q244 164 222 164L208 112Z"], neck: "M116 60Q150 88 184 60Q150 72 116 60Z" },
    knit:   { body: "M116 60Q150 82 184 60L222 74Q230 96 224 168Q222 240 226 300Q150 314 74 300Q78 240 76 168Q70 96 78 74Z", sleeves: ["M80 73Q48 84 42 138L32 288Q52 300 74 294L92 156Z", "M220 73Q252 84 258 138L268 288Q248 300 226 294L208 156Z"], neck: "M116 60Q150 82 184 60Q150 68 116 60Z" },
    jacket: { body: "M118 58Q150 70 182 58L224 75L220 168Q220 230 224 290Q150 302 76 290Q80 230 80 168L76 75Z", sleeves: [SLEEVE_L, SLEEVE_R], neck: "M118 58Q150 70 182 58Q150 62 118 58Z" },
    coat:   { body: "M118 58Q150 70 182 58L226 75L222 176Q228 300 240 414Q150 430 60 414Q72 300 78 176L74 75Z", sleeves: ["M78 74Q52 84 46 134L34 306Q52 316 72 310L90 160Z", "M222 74Q248 84 254 134L266 306Q248 316 228 310L210 160Z"], neck: "M118 58Q150 70 182 58Q150 62 118 58Z" },
    dress:  { body: "M108 62Q118 104 150 108Q182 104 192 62L214 70Q208 112 216 146Q204 180 206 200Q232 300 246 402Q150 424 54 402Q68 300 94 200Q96 180 84 146Q92 112 86 70Z", sleeves: [], neck: "" },
    slip:   { body: "M100 118Q122 96 134 116Q150 130 166 116Q178 96 200 118Q206 170 204 206Q224 300 230 396Q150 416 70 396Q76 300 96 206Q94 170 100 118Z", sleeves: [], neck: "" },
    skirt:  { body: "M96 70Q150 78 204 70L208 92Q232 180 244 274Q150 296 56 274Q68 180 92 92Z", sleeves: [], neck: "", clips: true },
    jeans:  { body: "M92 70Q150 77 208 70Q216 108 220 148Q226 280 222 414H160L151 178L140 414H78Q74 280 80 148Q84 108 92 70Z", sleeves: [], neck: "", clips: true }
  };

  function cover(g, img, x, y, w, h) {
    var s = Math.max(w / img.width, h / img.height);
    g.drawImage(img, x + (w - img.width * s) / 2, y + (h - img.height * s) / 2, img.width * s, img.height * s);
  }
  function plain(color) { return function (g) { g.fillStyle = color; g.fillRect(0, 0, W, H); }; }
  function photo(name, tint) {
    return function (g) {
      cover(g, tex[name], 0, 40, W, H - 40);
      if (tint) { g.globalCompositeOperation = "multiply"; g.fillStyle = tint; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "source-over"; }
    };
  }
  function denim(tint) {                                             // the photo is one long strip: a leg each, the second mirrored
    return function (g) {
      g.drawImage(tex.denim, 20, 40, 131, H - 40);
      g.save(); g.translate(281, 0); g.scale(-1, 1); g.drawImage(tex.denim, 0, 40, 131, H - 40); g.restore();
      if (tint) { g.globalCompositeOperation = "multiply"; g.fillStyle = tint; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "source-over"; }
    };
  }
  function stripes(ground, line, gap, thick, across) {
    return function (g) {
      plain(ground)(g); g.fillStyle = line;
      for (var p = 0; p < (across ? H : W); p += gap) if (across) g.fillRect(0, p, W, thick); else g.fillRect(p, 0, thick, H);
    };
  }
  var CLOTH = {
    white: plain("#f3efe6"), navy: plain("#27304a"), terracotta: plain("#b5532f"), sage: plain("#8a9478"), camel: plain("#b98a54"),
    ink: plain("#2b2927"), linen: stripes("#efe7d6", "rgba(181,83,47,.62)", 17, 4),
    breton: stripes("#f3efe6", "#27304a", 21, 8, true), cord: stripes("#8a5a34", "rgba(43,22,16,.34)", 6, 2.4), rustcord: stripes("#a8482a", "rgba(43,22,16,.32)", 6, 2.4),
    tartan: photo("tartan"), houndstooth: photo("houndstooth"), wool: photo("wool"), sagewool: photo("wool", "#8fa07e"),
    satin: photo("satin"), denim: denim(), black: denim("#4c4a4d")
  };

  function stroke(g, d, color, width, dash) {
    g.strokeStyle = color; g.lineWidth = width; g.lineCap = "round"; g.lineJoin = "round"; g.setLineDash(dash || []);
    g.stroke(typeof d === "string" ? new Path2D(d) : d); g.setLineDash([]);
  }
  function dots(g, list, color, r) { g.fillStyle = color; list.forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); }); }
  /* a soft crease: the same line in three widths, so no canvas filter is needed */
  function crease(g, d, dark, w) { [1, .55, .22].forEach(function (k) { stroke(g, d, dark ? "rgba(20,16,14,.075)" : "rgba(255,255,255,.07)", w * k); }); }

  function hanger(g, clips) {
    stroke(g, "M150 46V27Q150 20 156 16Q163 11 160 5Q155 -2 146 3Q142 6 142 11", "#4a4642", 3.4);
    if (clips) { stroke(g, "M84 52H216M150 46V52", "#4a4642", 4); stroke(g, "M104 52V74M196 52V74", "#b98a54", 9); }
    else stroke(g, "M70 78Q104 52 150 46Q196 52 230 78", "#9a6b3f", 8);
  }

  /* one piece of cloth: fill, round shading across, long folds down, outline */
  function piece(g, d, fill, x0, x1, folds) {
    var p = new Path2D(d), s = g.createLinearGradient(x0, 0, x1, 0);
    g.save(); g.clip(p); fill(g);
    s.addColorStop(0, "rgba(20,16,14,.4)"); s.addColorStop(.22, "rgba(255,255,255,.1)"); s.addColorStop(.6, "rgba(20,16,14,.02)"); s.addColorStop(1, "rgba(20,16,14,.46)");
    g.fillStyle = s; g.fillRect(0, 0, W, H);
    (folds || []).forEach(function (f, i) { crease(g, f, i % 2 === 0, 15); });
    g.restore();
    stroke(g, p, INK, 2);
  }
  var FOLDS = {
    skirt: ["M112 90Q104 190 88 282", "M126 90Q122 190 114 284", "M150 90Q150 190 150 288", "M166 90Q172 190 176 284", "M188 90Q198 190 212 280"],
    jeans: ["M108 160Q112 280 102 412", "M124 150Q124 280 122 412", "M150 92Q148 130 151 178", "M180 150Q178 280 186 412", "M200 160Q204 280 204 412"],
    top:   ["M106 96Q116 190 104 330", "M126 110Q130 210 126 330", "M160 130Q152 220 164 330", "M178 110Q176 210 180 330", "M198 96Q190 200 200 330"]
  };
  FOLDS.long = ["M104 200Q96 300 80 420", "M122 180Q120 300 112 420", "M150 210Q146 300 152 420", "M170 190Q176 300 184 420", "M196 200Q206 300 220 420"];

  /* seams and trims per cut */
  var DETAILS = {
    shirt: function (g, trim) {
      stroke(g, "M145 72V327M155 72V327", INK, 1.6);
      g.fillStyle = trim; g.fill(new Path2D("M118 57L150 76L134 100L106 66ZM182 57L150 76L166 100L194 66Z")); stroke(g, "M118 57L150 76L134 100L106 66ZM182 57L150 76L166 100L194 66Z", INK, 1.6);
      dots(g, [[150, 112], [150, 154], [150, 196], [150, 238], [150, 280]], "#efe7d6", 3.2);
      stroke(g, "M172 138H204V170L188 178L172 170Z", INK, 1.6);
      stroke(g, "M43 272L74 276M257 272L226 276", INK, 2);
    },
    tee: function (g, trim) { stroke(g, "M116 60Q150 88 184 60", trim, 6); stroke(g, "M41 142Q58 154 80 154M259 142Q242 154 220 154M80 291Q150 305 220 291", INK, 1.2, [4, 3]); },
    knit: function (g, trim) {
      stroke(g, "M116 60Q150 82 184 60", trim, 8);
      stroke(g, "M75 284Q150 298 225 284M34 272Q54 282 75 278M266 272Q246 282 225 278", INK, 1.6);
      for (var x = 80; x < 224; x += 7) stroke(g, "M" + x + " 287V302", "rgba(31,29,27,.22)", 1.5);
    },
    cardigan: function (g, trim) {
      g.save(); g.globalAlpha = .9; stroke(g, "M118 58Q132 128 150 152Q168 128 182 58", trim, 9); stroke(g, "M150 152V304", trim, 11); g.restore();
      dots(g, [[150, 168], [150, 198], [150, 228], [150, 258], [150, 288]], "#2b2927", 4);
      stroke(g, "M34 272Q54 282 75 278M266 272Q246 282 225 278M92 236H130V282H92ZM170 236H208V282H170Z", INK, 1.6);
    },
    work: function (g, trim) {
      stroke(g, "M150 74V298", INK, 2.2);
      stroke(g, "M157 76V296M94 208H136V262H94ZM164 208H206V262H164ZM164 122H204V158H164Z", "rgba(255,236,214,.75)", 1.5, [5, 4]);
      g.fillStyle = trim; g.fill(new Path2D("M118 56L150 74L128 106L100 64ZM182 56L150 74L172 106L200 64Z")); stroke(g, "M118 56L150 74L128 106L100 64ZM182 56L150 74L172 106L200 64Z", INK, 1.6);
      dots(g, [[143, 118], [143, 162], [143, 206], [143, 250]], "#1f1d1b", 4);
      stroke(g, "M43 272L74 276M257 272L226 276", INK, 2);
    },
    tailored: function (g, trim, cut) {
      var end = cut === "coat" ? 420 : 296;
      g.fillStyle = trim; g.fill(new Path2D("M118 56L150 176L98 108L112 98L96 84ZM182 56L150 176L202 108L188 98L204 84Z")); stroke(g, "M118 56L150 176L98 108L112 98L96 84ZM182 56L150 176L202 108L188 98L204 84Z", INK, 1.4);
      stroke(g, "M150 176V" + end, INK, 2.2);
      dots(g, [[160, 192], [160, 226]].concat(cut === "coat" ? [[160, 260], [160, 294]] : []), "#1f1d1b", 5);
      var y = cut === "coat" ? 262 : 224;
      stroke(g, "M92 " + y + "H134M170 " + y + "H208", "rgba(31,29,27,.75)", 5);
    },
    dress: function (g) { stroke(g, "M94 200Q150 212 206 200", INK, 3); stroke(g, "M108 62Q118 104 150 108Q182 104 192 62", "#1f1d1b", 2.4); dots(g, [[150, 128], [150, 150], [150, 172]], "#1f1d1b", 3); },
    slip: function (g) { stroke(g, "M112 106L118 56M188 106L182 56", "#6d1420", 3); stroke(g, "M100 118Q122 96 134 116Q150 130 166 116Q178 96 200 118", "rgba(255,220,210,.5)", 2); },
    skirt: function (g, trim) { stroke(g, "M92 92Q150 100 208 92", INK, 2); stroke(g, "M176 98V270", INK, 1.6); g.save(); g.translate(182, 130); g.rotate(.2); stroke(g, "M0 -16V16", trim, 4); g.restore(); },
    jeans: function (g, trim) {
      stroke(g, "M89 90Q150 98 211 90M150 94V176M96 94Q102 128 84 142M204 94Q198 128 216 142", INK, 2);
      stroke(g, "M157 96Q164 146 152 170M80 404H138M162 404H220", trim, 1.5, [5, 3]);
      stroke(g, "M112 71V92M188 71V92", INK, 5); dots(g, [[150, 82]], "#c98a4b", 4.5);
    }
  };

  function price(g, credits, x, y) {                                  // the paper tag: credits are what gears the two rails
    g.save(); g.translate(x, y); g.rotate(-.07);
    stroke(g, "M0 -26Q-6 -12 0 2", "#1f1d1b", 1.3);
    g.fillStyle = "#fbf6ea"; g.shadowColor = "rgba(31,29,27,.35)"; g.shadowBlur = 8; g.shadowOffsetY = 3;
    g.fill(new Path2D("M-21 8L-11 -4H11L21 8V50H-21Z"));
    g.shadowColor = "transparent"; stroke(g, "M-21 8L-11 -4H11L21 8V50H-21Z", "rgba(31,29,27,.35)", 1);
    dots(g, [[0, 5]], "#b5532f", 3.2);
    g.fillStyle = "#1f1d1b"; g.textAlign = "center"; g.font = '500 24px "IBM Plex Mono", monospace'; g.fillText(credits, 0, 37);
    g.restore();
  }

  function canvas(cls, w, h, res) { var c = document.createElement("canvas"); c.className = cls; c.width = w * res; c.height = h * res; return c; }

  function draw(entry) {
    var it = entry.item, cut = CUTS[it.cut], fill = CLOTH[it.cloth], g = entry.front.getContext("2d");
    g.scale(RES, RES); g.translate(0, 4);
    if (cut.neck) { g.fillStyle = "rgba(31,29,27,.72)"; g.fill(new Path2D(cut.neck)); }
    hanger(g, cut.clips);
    piece(g, cut.body, fill, it.cut === "jeans" ? 74 : 58, it.cut === "jeans" ? 226 : 242, FOLDS[it.cut] || (/coat|dress|slip/.test(it.cut) ? FOLDS.long : FOLDS.top));
    if (it.darned) {                                                  // a photo of real darning on the knee
      g.save(); g.translate(194, 262); g.rotate(-.05); g.beginPath(); g.roundRect(-22, -20, 44, 40, 4); g.clip(); g.drawImage(tex.darn, -30, -20, 60, 40); g.restore();
    }
    DETAILS[it.detail || it.cut](g, it.trim || "#efe7d6", it.cut);
    cut.sleeves.forEach(function (d, i) { piece(g, d, fill, i ? 206 : 34, i ? 268 : 94, i ? ["M238 96Q240 190 240 296"] : ["M62 96Q60 190 58 296"]); });
    if (it.cut === "shirt" || it.detail === "work") stroke(g, "M42 272L73 277M258 272L227 277", INK, 2);
    if (it.cut === "knit") stroke(g, "M34 270Q54 280 75 276M266 270Q246 280 225 276", INK, 2);
    price(g, it.credits, it.cut === "jeans" ? 208 : it.cut === "skirt" ? 214 : it.cut === "dress" || it.cut === "slip" ? 212 : 236, it.cut === "skirt" ? 128 : it.cut === "tee" ? 190 : it.cut === "jeans" ? 128 : it.cut === "dress" || it.cut === "slip" ? 176 : 318);

    // edge on: one narrow fold of the same cloth
    var e = entry.side.getContext("2d"), end = { coat: 414, dress: 402, slip: 396, jeans: 412, skirt: 276, tee: 300 }[it.cut] || 306, top = cut.clips ? 66 : 64;
    e.scale(RES, RES); e.translate(0, 4);
    stroke(e, "M42 " + top + "V14Q42 4 49 4", "#4a4642", 3.4);
    e.save(); e.translate(-108, 0);
    piece(e, "M150 " + top + "Q170 72 172 120L178 " + end + "Q150 " + (end + 12) + " 122 " + end + "L128 120Q130 72 150 " + top + "Z", fill, 118, 182, ["M144 110Q140 220 138 " + end, "M160 110Q164 220 164 " + end]);
    e.restore();

    // haze: the silhouette as one flat colour at a quarter of the size
    var h = entry.shade.getContext("2d");
    h.drawImage(entry.front, 0, 0, entry.shade.width, entry.shade.height);
    h.globalCompositeOperation = "source-in"; h.fillStyle = "#d9cfbd"; h.fillRect(0, 0, entry.shade.width, entry.shade.height);
  }

  /* a slow font must not keep the rails empty: after a moment the tags take the fallback */
  function tagFont() {
    return document.fonts ? Promise.race([document.fonts.load('500 24px "IBM Plex Mono"').catch(function () {}), new Promise(function (r) { setTimeout(r, 700); })]) : [];
  }

  global.PressWheelsGarments = {
    size: { w: W, h: H, side: SIDE },
    make: function (item) {
      return { item: item, front: canvas("rl-front", W, H, RES), side: canvas("rl-side", SIDE, H, RES), shade: canvas("rl-shade", W, H, .5) };
    },
    paint: function (list) {
      return Promise.all(FABRICS.map(function (name) {
        var img = tex[name] = new Image();
        img.src = "assets/tex-" + name + ".webp";
        return img.decode();
      }).concat(tagFont())).then(function () { list.forEach(draw); });
    }
  };
})(window);
