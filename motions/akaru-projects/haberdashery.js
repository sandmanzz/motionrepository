/*
 * Akaru Projects Scroll — the contents of the "Three drawers" chest, drawn in code: spools, loose buttons and cloth
 * patches (the patches are cut from our own fabric photos with a pinked edge).
 *
 *   AkaruHaberdashery(function (art) { … })   art = { id: data URL, 600 × 480, transparent }
 */
(function (global) {
  "use strict";

  var W = 300, H = 240, TAU = Math.PI * 2;

  function rnd(seed) { return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }; }
  function shade(hex, k) {                                            // k < 0 darker, k > 0 lighter
    var n = parseInt(hex.slice(1), 16), to = k < 0 ? 0 : 255, a = Math.abs(k);
    return "rgb(" + [n >> 16, n >> 8 & 255, n & 255].map(function (c) { return Math.round(c + (to - c) * a); }).join(",") + ")";
  }
  function ramp(g, x0, y0, x1, y1, stops) {
    var s = g.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (p) { s.addColorStop(p[0], p[1]); });
    return s;
  }
  function shadow(g, on) { g.shadowColor = on ? "rgba(31,29,27,.5)" : "transparent"; g.shadowBlur = on ? 18 : 0; g.shadowOffsetY = on ? 11 : 0; }

  /* a wooden spool on its side: two flanges and a body of wound thread */
  function spool(color, seed) {
    return function (g) {
      var r = rnd(seed), wood = [[0, "#7d5a36"], [.22, "#d8b27e"], [.42, "#efd2a4"], [.8, "#9c7145"], [1, "#5f4226"]], x, y;
      g.translate(150, 118); g.rotate(-.2); g.translate(-150, -118);
      shadow(g, true);
      g.fillStyle = ramp(g, 0, 34, 0, 202, wood);
      g.beginPath(); g.ellipse(62, 118, 17, 84, 0, 0, TAU); g.rect(62, 34, 12, 168); g.ellipse(74, 118, 17, 84, 0, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(78, 52); g.quadraticCurveTo(150, 44, 222, 52); g.quadraticCurveTo(234, 118, 222, 184); g.quadraticCurveTo(150, 192, 78, 184); g.closePath();
      g.fillStyle = ramp(g, 0, 44, 0, 192, [[0, shade(color, -.55)], [.3, shade(color, .16)], [.45, shade(color, .24)], [.75, shade(color, -.18)], [1, shade(color, -.62)]]);
      g.fill(); shadow(g, false);
      g.save(); g.clip();
      for (x = 70; x < 238; x += 2.6) {                               // the winding: each turn leans a little, some catch the light
        y = r();
        g.strokeStyle = y > .5 ? "rgba(255,255,255," + (.05 + r() * .16) + ")" : "rgba(20,14,10," + (.1 + r() * .22) + ")";
        g.lineWidth = .8 + r(); g.beginPath(); g.moveTo(x - 4, 40); g.quadraticCurveTo(x + 9, 118, x + 3 + r() * 3, 198); g.stroke();
      }
      g.restore();
      shadow(g, true);
      g.fillStyle = ramp(g, 0, 34, 0, 202, wood);
      g.beginPath(); g.ellipse(226, 118, 17, 84, 0, 0, TAU); g.rect(226, 34, 13, 168); g.fill(); shadow(g, false);
      g.fillStyle = ramp(g, 224, 40, 256, 196, [[0, "#f3dcb4"], [.6, "#dcb884"], [1, "#a97e4e"]]);
      g.beginPath(); g.ellipse(239, 118, 17, 84, 0, 0, TAU); g.fill();
      g.fillStyle = shade(color, -.1); g.beginPath(); g.ellipse(239, 118, 10.5, 52, 0, 0, TAU); g.fill();      // paper end label
      g.fillStyle = "#2a1c10"; g.beginPath(); g.ellipse(239, 118, 3.6, 17, 0, 0, TAU); g.fill();
      g.strokeStyle = shade(color, -.08); g.lineWidth = 2.6; g.lineCap = "round";                              // the loose end
      g.beginPath(); g.moveTo(206, 188); g.bezierCurveTo(214, 226, 160, 226, 132, 212); g.bezierCurveTo(110, 201, 92, 224, 112, 230); g.stroke();
    };
  }

  /* one button; `look` decides the material */
  function button(g, x, y, R, look, seed) {
    var r = rnd(seed), i, a, n = look.holes;
    g.save(); g.translate(x, y); g.rotate(r() * TAU);
    shadow(g, true); g.shadowBlur = 10; g.shadowOffsetY = 6;
    var s = g.createRadialGradient(-R * .35, -R * .4, R * .1, 0, 0, R * 1.05);
    s.addColorStop(0, shade(look.color, .38)); s.addColorStop(.55, look.color); s.addColorStop(1, shade(look.color, -.45));
    g.fillStyle = s; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); shadow(g, false);
    g.save(); g.clip();
    for (i = 0; i < (look.grain || 0); i++) {                         // horn streaks or mother-of-pearl
      g.strokeStyle = look.vein[i % look.vein.length]; g.globalAlpha = .12 + r() * .3; g.lineWidth = 1 + r() * R * .14;
      a = (r() - .5) * 2 * R; g.beginPath(); g.moveTo(-R, a); g.bezierCurveTo(-R * .3, a + (r() - .5) * R, R * .3, a + (r() - .5) * R, R, a + (r() - .5) * R * .6); g.stroke();
    }
    g.restore();
    g.lineWidth = R * .1; g.strokeStyle = "rgba(255,255,255,.28)"; g.beginPath(); g.arc(0, 0, R * .9, 3.3, 5.3); g.stroke();
    g.strokeStyle = "rgba(20,14,10,.34)"; g.lineWidth = R * .06; g.beginPath(); g.arc(0, 0, R * .66, 0, TAU); g.stroke();
    if (!n) {                                                         // shank button: a raised star instead of holes
      g.fillStyle = shade(look.color, -.3);
      g.beginPath(); for (i = 0; i < 10; i++) { a = i * TAU / 10; g.lineTo(Math.cos(a) * R * (i % 2 ? .2 : .46), Math.sin(a) * R * (i % 2 ? .2 : .46)); } g.fill();
    }
    for (i = 0; i < n; i++) {
      a = i * TAU / n + TAU / 8; g.fillStyle = "#17110d";
      g.beginPath(); g.arc(Math.cos(a) * R * .27, Math.sin(a) * R * .27, R * .1, 0, TAU); g.fill();
      g.strokeStyle = "rgba(255,255,255,.3)"; g.lineWidth = 1; g.beginPath(); g.arc(Math.cos(a) * R * .27, Math.sin(a) * R * .27, R * .12, .4, 2.6); g.stroke();
    }
    g.restore();
  }
  function handful(look, spots) { return function (g) { spots.forEach(function (p, i) { button(g, p[0], p[1], p[2], look, 41 * (i + 3)); }); }; }

  function toggles(g) {
    [[104, 102, -.42], [190, 150, -.3]].forEach(function (p, k) {
      g.save(); g.translate(p[0], p[1]); g.rotate(p[2]);
      g.strokeStyle = "#9a8a70"; g.lineWidth = 7; g.lineCap = "round"; shadow(g, true);
      g.beginPath(); g.moveTo(-6, 0); g.bezierCurveTo(20, 60, 84, 58, 92, 20 - k * 8); g.stroke();
      g.fillStyle = ramp(g, 0, -22, 0, 22, [[0, "#6e4526"], [.35, "#c08a52"], [.5, "#dba96c"], [1, "#54331b"]]);
      g.beginPath(); g.moveTo(-86, 0); g.bezierCurveTo(-70, -27, 70, -27, 86, 0); g.bezierCurveTo(70, 27, -70, 27, -86, 0); g.fill(); shadow(g, false);
      g.strokeStyle = "rgba(60,34,16,.5)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-70, -4); g.quadraticCurveTo(0, -15, 70, -5); g.moveTo(-66, 7); g.quadraticCurveTo(0, 1, 68, 8); g.stroke();
      g.strokeStyle = "#9a8a70"; g.lineWidth = 9; g.beginPath(); g.moveTo(-6, -19); g.quadraticCurveTo(-1, 0, -6, 19); g.stroke();
      g.restore();
    });
  }

  /* a patch: fabric photo behind a pinked edge, with a turned corner */
  function patch(name, w, h, turn, zoom) {
    return function (g, tex) {
      var x0 = -w / 2, y0 = -h / 2, step = 9, p = new Path2D(), i, nx = Math.round(w / step), ny = Math.round(h / step), t = tex[name], s;
      function to(a, b) { if (i === 0 && a === x0 && b === y0) p.moveTo(a, b); else p.lineTo(a, b); }
      for (i = 0; i < nx * 2; i++) to(x0 + i * w / nx / 2, y0 + (i % 2) * 5);
      for (i = 0; i < ny * 2; i++) to(-x0 - (i % 2) * 5, y0 + i * h / ny / 2);
      for (i = 0; i < nx * 2; i++) to(-x0 - i * w / nx / 2, -y0 - (i % 2) * 5);
      for (i = 0; i < ny * 2; i++) to(x0 + (i % 2) * 5, -y0 - i * h / ny / 2);
      p.closePath();
      g.translate(150, 118); g.rotate(turn);
      shadow(g, true); g.fillStyle = "#6d6356"; g.fill(p); shadow(g, false);
      g.save(); g.clip(p);
      s = Math.max(w / t.width, h / t.height) * zoom;
      g.drawImage(t, -t.width * s / 2, -t.height * s / 2, t.width * s, t.height * s);
      g.fillStyle = ramp(g, x0, y0, -x0, -y0, [[0, "rgba(255,255,255,.2)"], [.4, "rgba(255,255,255,0)"], [1, "rgba(20,14,10,.34)"]]); g.fillRect(x0, y0, w, h);
      g.fillStyle = ramp(g, x0 + w * .3, y0, x0 + w * .44, y0 + 12, [[0, "rgba(20,14,10,0)"], [.45, "rgba(20,14,10,.18)"], [.55, "rgba(255,255,255,.16)"], [1, "rgba(255,255,255,0)"]]); g.fillRect(x0, y0, w, h);
      g.restore();
    };
  }

  var HORN = { color: "#5a3c28", holes: 4, grain: 16, vein: ["#c99b66", "#2a1a10", "#8d623e"] };
  var SHELL = { color: "#e6dfd3", holes: 2, grain: 14, vein: ["#f9d9e0", "#bfe0dc", "#ffffff", "#d9cdb8"] };
  var BRASS = { color: "#b98c3c", holes: 0 };
  var ART = {
    indigo: spool("#2f4568", 11), charcoal: spool("#3a3733", 23), terracotta: spool("#b5532f", 37), ecru: spool("#d9ccb2", 51), moss: spool("#6a7146", 67),
    horn: handful(HORN, [[92, 84, 47], [196, 72, 47], [140, 166, 47], [236, 162, 47]]),
    shell: handful(SHELL, [[74, 76, 31], [146, 58, 31], [222, 82, 31], [104, 150, 31], [178, 138, 31], [236, 170, 31]]),
    brass: handful(BRASS, [[98, 86, 44], [204, 90, 44], [150, 172, 44]]),
    toggles: toggles,
    denim: patch("denim", 196, 176, -.08, 1), tartan: patch("tartan", 188, 182, .1, 1), hound: patch("houndstooth", 206, 160, -.05, 1.05),
    rib: patch("wool", 176, 184, .07, 1.05), satin: patch("satin", 192, 168, -.12, 1.1), darn: patch("darn", 184, 170, .09, 1)
  };
  var TEXTURES = ["denim", "tartan", "houndstooth", "wool", "satin", "darn"];

  global.AkaruHaberdashery = function (done) {
    var tex = {};
    Promise.all(TEXTURES.map(function (name) {
      var img = tex[name] = new Image();
      img.src = "assets/tex-" + name + ".webp";
      return img.decode();
    })).then(function () {
      var out = {};
      Object.keys(ART).forEach(function (id) {
        var c = document.createElement("canvas"), g = c.getContext("2d");
        c.width = W * 2; c.height = H * 2;
        g.scale(2, 2);
        ART[id](g, tex);
        out[id] = c.toDataURL("image/webp", .9);
      });
      done(out);
    });
  };
})(window);
