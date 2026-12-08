/*
 * Pack Rings — demo packs drawn in code (no image assets).
 * Nine stand-up coffee pouches for a fictional roaster, "Stock Roast": matte pouch, zip seal, folk-pattern band,
 * a condensed origin name, a roundel and a little cup. window.PackRingsPacks(names?) → [{ canvas, alt }]
 */
(function (global) {
  "use strict";

  var W = 300, H = 370;
  var LIST = [
    { name: "LAGOS",  body: "#1f6b48", deep: "#13432d", band: ["#f2b705", "#e2412f", "#f3e6cf", "#7cc4a4"], motif: "flower" },
    { name: "SIDAMO", body: "#e9b23a", deep: "#b9831c", band: ["#d7261e", "#1f2a44", "#fff3df", "#2f7d5c"], motif: "diamond" },
    { name: "HUILA",  body: "#2457b8", deep: "#163a80", band: ["#f2b705", "#f27feb", "#fff3df", "#e2412f"], motif: "flower" },
    { name: "DALAT",  body: "#b3243a", deep: "#7c1626", band: ["#f2b705", "#1d98ea", "#fff3df", "#2f7d5c"], motif: "zigzag" },
    { name: "CREMA",  body: "#4a2c1d", deep: "#2b1810", band: ["#c99a5e", "#e9a447", "#fff3df", "#7a4a2e"], motif: "beans" },
    { name: "FLORES", body: "#5b2f91", deep: "#3a1c62", band: ["#f2b705", "#e2412f", "#9ecffe", "#fff3df"], motif: "diamond" },
    { name: "KIVU",   body: "#d8662a", deep: "#a3461a", band: ["#1f2a44", "#f2b705", "#fff3df", "#2f7d5c"], motif: "zigzag" },
    { name: "TOLIMA", body: "#1f8a8a", deep: "#145e5e", band: ["#f27feb", "#f2b705", "#fff3df", "#e2412f"], motif: "flower" },
    { name: "MINAS",  body: "#1e4d35", deep: "#112e20", band: ["#d9b45a", "#e2412f", "#fff3df", "#9ecffe"], motif: "tile" }
  ];

  function rnd(seed) { var s = seed; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  function pouchPath(g, x0, y0, w, h, r) {
    // a soft stand-up pouch: slightly pinched waist, rounded bottom gusset, flat sealed top
    g.beginPath();
    g.moveTo(x0 + 6, y0);
    g.lineTo(x0 + w - 6, y0);
    g.quadraticCurveTo(x0 + w + 2, y0 + h * 0.45, x0 + w - 2, y0 + h - 16);
    g.quadraticCurveTo(x0 + w - 4, y0 + h, x0 + w - 20, y0 + h);
    g.lineTo(x0 + 20, y0 + h);
    g.quadraticCurveTo(x0 + 4, y0 + h, x0 + 2, y0 + h - 16);
    g.quadraticCurveTo(x0 - 2, y0 + h * 0.45, x0 + 6, y0);
    g.closePath();
  }

  function band(g, x, y, w, h, P, motif, rr) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = P[2]; g.fillRect(x, y, w, h);
    var s = 26;
    for (var j = 0; j * s < h + s; j++) {
      for (var i = 0; i * s < w + s; i++) {
        var cx = x + i * s + (j % 2 ? s / 2 : 0), cy = y + j * s + s / 2;
        g.fillStyle = P[(i + j) % 2];
        if (motif === "diamond") { g.beginPath(); g.moveTo(cx, cy - 11); g.lineTo(cx + 11, cy); g.lineTo(cx, cy + 11); g.lineTo(cx - 11, cy); g.fill(); g.fillStyle = P[3]; g.fillRect(cx - 3, cy - 3, 6, 6); }
        else if (motif === "zigzag") { g.strokeStyle = P[(i + j) % 2]; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 13, cy + 6); g.lineTo(cx - 6, cy - 6); g.lineTo(cx, cy + 6); g.lineTo(cx + 6, cy - 6); g.lineTo(cx + 13, cy + 6); g.stroke(); }
        else if (motif === "beans") { g.save(); g.translate(cx, cy); g.rotate(rr() * 3); g.beginPath(); g.ellipse(0, 0, 8, 5.5, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = P[2]; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(0, 3, 6, 0); g.stroke(); g.restore(); }
        else if (motif === "tile") { g.fillRect(cx - 12, cy - 12, 24, 24); g.fillStyle = P[2]; g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.fill(); g.fillStyle = P[3]; g.beginPath(); g.arc(cx, cy, 3.5, 0, Math.PI * 2); g.fill(); }
        else { for (var k = 0; k < 5; k++) { var a = k / 5 * Math.PI * 2; g.beginPath(); g.ellipse(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6, 5, 3, a, 0, Math.PI * 2); g.fill(); } g.fillStyle = P[3]; g.beginPath(); g.arc(cx, cy, 3.5, 0, Math.PI * 2); g.fill(); }
      }
    }
    g.restore();
  }

  function draw(spec, seed) {
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var g = cv.getContext("2d"), rr = rnd(seed + 3);
    var x0 = 28, y0 = 14, w = W - 56, h = H - 46;

    // contact shadow
    var sh = g.createRadialGradient(W / 2, y0 + h + 4, 4, W / 2, y0 + h + 4, w * 0.6);
    sh.addColorStop(0, "rgba(60,35,20,.28)"); sh.addColorStop(1, "rgba(60,35,20,0)");
    g.fillStyle = sh; g.fillRect(0, y0 + h - 30, W, 60);

    g.save();
    pouchPath(g, x0, y0, w, h);
    g.fillStyle = spec.body; g.fill();
    g.clip();

    // pattern band, lower third, with a darker hem under it
    band(g, x0 - 4, y0 + h * 0.6, w + 8, h * 0.4, spec.band, spec.motif, rr);
    g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(x0 - 4, y0 + h * 0.6, w + 8, 3);

    // zip seal + top crimp
    g.fillStyle = spec.deep; g.fillRect(x0 - 4, y0, w + 8, 22);
    g.fillStyle = "rgba(255,255,255,.16)";
    for (var i = 0; i < w; i += 6) g.fillRect(x0 + i, y0 + 4, 3, 14);
    g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(x0 - 4, y0 + 34, w + 8, 2);

    // crumple light: soft vertical sheen + a few creases
    var lg = g.createLinearGradient(x0, 0, x0 + w, 0);
    lg.addColorStop(0, "rgba(0,0,0,.28)"); lg.addColorStop(0.18, "rgba(255,255,255,.10)"); lg.addColorStop(0.32, "rgba(255,255,255,.22)");
    lg.addColorStop(0.5, "rgba(255,255,255,0)"); lg.addColorStop(0.82, "rgba(0,0,0,.08)"); lg.addColorStop(1, "rgba(0,0,0,.32)");
    g.fillStyle = lg; g.fillRect(x0 - 4, y0, w + 8, h);
    g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 2;
    for (i = 0; i < 4; i++) {
      var cx = x0 + w * (0.2 + rr() * 0.6), cy = y0 + 50 + rr() * h * 0.7;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + (rr() - 0.5) * 40, cy + 30 + rr() * 40); g.stroke();
    }

    // roundel mark
    g.fillStyle = "#fff6e5"; g.beginPath(); g.arc(W / 2, y0 + 70, 22, 0, Math.PI * 2); g.fill();
    g.fillStyle = spec.body; g.font = "900 15px 'Arial Black', Helvetica, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("SR", W / 2, y0 + 71);
    g.fillStyle = "rgba(255,246,229,.85)"; g.font = "700 9px Helvetica, Arial, sans-serif";
    if ("letterSpacing" in g) g.letterSpacing = "3px";
    g.fillText("STOCK ROAST", W / 2, y0 + 104);
    if ("letterSpacing" in g) g.letterSpacing = "0px";

    // origin name: tall condensed, scaled into the width
    g.save();
    g.font = "900 64px 'Arial Narrow', 'Arial Black', Impact, sans-serif";
    var tw = g.measureText(spec.name).width, sx = Math.min(1, (w - 30) / tw);
    g.translate(W / 2, y0 + 158); g.scale(sx, 1.15);
    g.fillStyle = "rgba(0,0,0,.22)"; g.fillText(spec.name, 1.5, 2);
    g.fillStyle = "#fff6e5"; g.fillText(spec.name, 0, 0);
    g.restore();
    g.fillStyle = "rgba(255,246,229,.75)"; g.font = "600 9px Helvetica, Arial, sans-serif";
    g.fillText("SINGLE ORIGIN · 250 g", W / 2, y0 + 196);

    // little saucer and cup at the bottom
    var by = y0 + h - 30;
    g.fillStyle = "#fff6e5"; g.beginPath(); g.ellipse(W / 2, by, 46, 24, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#e9a447"; g.beginPath(); g.ellipse(W / 2, by - 2, 24, 13, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#c97f2a"; g.beginPath(); g.ellipse(W / 2, by - 3, 15, 8, 0, 0, Math.PI * 2); g.fill();
    g.restore();

    // edge line
    pouchPath(g, x0, y0, w, h); g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 1.5; g.stroke();
    return cv;
  }

  global.PackRingsPacks = function () {
    return LIST.map(function (spec, i) {
      return { canvas: draw(spec, i + 1), alt: spec.name + " coffee pouch" };
    });
  };
})(window);
