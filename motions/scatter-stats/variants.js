/*
 * Scatter Stats — concept variants.
 * Same scatter maths, same odometer spring, same lighten trick. Each variant swaps, by role:
 *   the statement        studio manifesto        → Patty Club promise        → Second Seam promise
 *   the photos in digits team photos (webp)      → food texture photos       → textile texture photos
 *   the stats            awards / clients / work → ticket time, burgers, on-time → repairs, payback, resold
 * Texture photos (assets/tex-*.webp) are drawn on a canvas and turned into image URLs; the drawn patterns
 * below are the fallback when the canvas cannot be read back (file://).
 * Every texture pixel is clamped to the card colour per channel: with lighten the card stays perfectly
 * flat outside the digits (max(card, texture) = card), and the texture shows only inside them.
 *
 * window.ScatterStatsVariants = [{ id, label, concept, business, theme, nav, textures?, … }]
 */
(function (global) {
  "use strict";

  var W = 1200, H = 900;

  function canvas() { var c = document.createElement("canvas"); c.width = W; c.height = H; return c; }
  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function rand(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  /* keep every channel ≤ the card colour so lighten leaves the card untouched */
  function finish(c, card) {
    var g = c.getContext("2d"), img = g.getImageData(0, 0, W, H), d = img.data, k = hex(card);
    for (var i = 0; i < d.length; i += 4) { if (d[i] > k[0]) d[i] = k[0]; if (d[i + 1] > k[1]) d[i + 1] = k[1]; if (d[i + 2] > k[2]) d[i + 2] = k[2]; }
    g.putImageData(img, 0, 0);
    return c.toDataURL("image/jpeg", 0.88);
  }

  /* ================= FOOD textures ================= */
  function gingham(card) {
    var c = canvas(), g = c.getContext("2d"), s = 90;
    g.fillStyle = "#d7261e"; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.55; g.fillStyle = "#7a120d";
    for (var x = 0; x < W; x += s * 2) g.fillRect(x, 0, s, H);
    for (var y = 0; y < H; y += s * 2) g.fillRect(0, y, W, s);
    g.globalAlpha = 0.18; g.fillStyle = "#2b1610";                        // woven thread lines
    for (x = 0; x < W; x += 6) g.fillRect(x, 0, 1, H);
    for (y = 0; y < H; y += 6) g.fillRect(0, y, W, 1);
    g.globalAlpha = 1;
    return finish(c, card);
  }
  function sesameBun(card) {
    var c = canvas(), g = c.getContext("2d"), r = rand(11);
    var grd = g.createRadialGradient(W * 0.45, H * 0.35, 60, W * 0.5, H * 0.5, W * 0.75);
    grd.addColorStop(0, "#f2b75a"); grd.addColorStop(0.55, "#d98b2e"); grd.addColorStop(1, "#8f4f14");
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    for (var i = 0; i < 520; i++) {                                     // toasted speckle
      g.fillStyle = "rgba(90,46,26," + (0.05 + r() * 0.12) + ")";
      g.beginPath(); g.arc(r() * W, r() * H, 2 + r() * 10, 0, Math.PI * 2); g.fill();
    }
    for (i = 0; i < 240; i++) {                                         // sesame seeds
      var x = r() * W, y = r() * H, a = r() * Math.PI;
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = "rgba(43,22,16,.35)"; g.beginPath(); g.ellipse(2, 3, 13, 6.5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#f6e6c4"; g.beginPath(); g.ellipse(0, 0, 13, 6.5, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    return finish(c, card);
  }
  function burgerPattern(card) {
    var c = canvas(), g = c.getContext("2d"), s = 110;
    g.fillStyle = "#2b1610"; g.fillRect(0, 0, W, H);
    for (var row = 0, y = 30; y < H + s; y += s * 0.8, row++) {
      for (var x = (row % 2) * s / 2 - 20; x < W + s; x += s) {
        var cx = x + s / 2, cy = y + s / 2;
        g.fillStyle = "#e9a447"; g.beginPath(); g.ellipse(cx, cy - 6, 34, 22, 0, Math.PI, 0); g.fill();   // top bun
        g.fillStyle = "#6dbb3f"; g.fillRect(cx - 36, cy - 6, 72, 7);                                    // lettuce
        g.fillStyle = "#f2b705"; g.fillRect(cx - 34, cy + 1, 68, 6);                                    // cheese
        g.fillStyle = "#7a3a1e"; g.fillRect(cx - 35, cy + 7, 70, 12);                                   // patty
        g.fillStyle = "#e9a447"; g.beginPath(); g.ellipse(cx, cy + 22, 32, 8, 0, 0, Math.PI); g.fill(); g.fillRect(cx - 32, cy + 19, 64, 4);
      }
    }
    return finish(c, card);
  }

  /* ================= FASHION textures ================= */
  function houndstooth(card) {
    var c = canvas(), g = c.getContext("2d"), s = 64;
    g.fillStyle = "#8f8574"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#1f1d1b";
    for (var y = -s; y < H + s; y += s) {
      for (var x = -s; x < W + s; x += s) {
        // classic houndstooth tile: a square + two pointed "teeth"
        g.beginPath();
        g.moveTo(x, y); g.lineTo(x + s / 2, y); g.lineTo(x + s, y + s / 2); g.lineTo(x + s, y + s);
        g.lineTo(x + s / 2, y + s / 2); g.lineTo(x + s / 2, y + s); g.lineTo(x, y + s / 2); g.closePath();
        g.fill();
      }
    }
    g.globalAlpha = 0.12; g.fillStyle = "#e4dccd";
    for (y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
    g.globalAlpha = 1;
    return finish(c, card);
  }
  function denimTwill(card) {
    var c = canvas(), g = c.getContext("2d"), r = rand(29);
    g.fillStyle = "#2f3e5c"; g.fillRect(0, 0, W, H);
    g.lineWidth = 3;
    for (var i = -H; i < W; i += 7) {                                  // diagonal twill
      g.strokeStyle = (i / 7) % 2 ? "rgba(91,107,140,.55)" : "rgba(31,42,68,.7)";
      g.beginPath(); g.moveTo(i, H); g.lineTo(i + H, 0); g.stroke();
    }
    for (i = 0; i < 900; i++) { g.fillStyle = "rgba(200,205,215," + r() * 0.12 + ")"; g.fillRect(r() * W, r() * H, 1 + r() * 3, 1); }
    // terracotta mend: a darned patch with visible running stitches
    g.save(); g.translate(W * 0.58, H * 0.42); g.rotate(-0.12);
    g.fillStyle = "#1f2a44"; g.fillRect(-150, -110, 300, 220);
    g.strokeStyle = "#b5532f"; g.lineWidth = 6; g.setLineDash([18, 12]);
    for (var y = -90; y <= 90; y += 22) { g.beginPath(); g.moveTo(-135, y); g.lineTo(135, y); g.stroke(); }
    g.setLineDash([10, 14]); g.lineWidth = 4;
    for (var x = -120; x <= 120; x += 30) { g.beginPath(); g.moveTo(x, -100); g.lineTo(x, 100); g.stroke(); }
    g.restore();
    return finish(c, card);
  }
  function tartan(card) {
    var c = canvas(), g = c.getContext("2d");
    g.fillStyle = "#b5532f"; g.fillRect(0, 0, W, H);
    function bands(vertical) {
      [[0, 120, "rgba(70,30,18,.55)"], [150, 40, "rgba(31,29,27,.6)"], [210, 12, "rgba(217,180,138,.9)"], [240, 60, "rgba(47,62,92,.55)"]].forEach(function (b) {
        for (var o = 0; o < (vertical ? W : H); o += 320) {
          g.fillStyle = b[2];
          if (vertical) g.fillRect(o + b[0], 0, b[1], H); else g.fillRect(0, o + b[0], W, b[1]);
        }
      });
    }
    g.globalAlpha = 0.85; bands(true); g.globalAlpha = 0.6; bands(false); g.globalAlpha = 1;
    g.globalAlpha = 0.15; g.strokeStyle = "#1f1d1b"; g.lineWidth = 2;               // twill hatch
    for (var i = -H; i < W; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + H, H); g.stroke(); }
    g.globalAlpha = 1;
    return finish(c, card);
  }

  /* ================= photo textures =================
   * A photo in assets/ is drawn "cover" into the same canvas and clamped like the drawn patterns. The canvas
   * read-back needs the page served over http(s): on file:// (tainted canvas) or a load error the drawn
   * pattern is used instead. Returns a Promise of the data URL. */
  function photo(src, fallback) {
    return function (card) {
      return new Promise(function (resolve) {
        var im = new Image();
        im.onload = function () {
          try {
            var c = canvas(), g = c.getContext("2d"), s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
            var w = im.naturalWidth * s, h = im.naturalHeight * s;
            g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
            resolve(finish(c, card));
          } catch (e) { resolve(fallback(card)); }
        };
        im.onerror = function () { resolve(fallback(card)); };
        im.src = src;
      });
    };
  }

  global.ScatterStatsVariants = [
    {
      id: "original", label: "Original",
      concept: "Team photos inside the numbers",
      business: "Design studio — awards, clients, projects",
      theme: {}, vsBg: "rgba(18,18,18,.82)",
      nav: { brand: "Stockmotion®", links: ["WORK", "STUDIO", "FEED", "CONTACT"] }
    },
    {
      id: "food", label: "Food",
      concept: "The words print into a receipt; a pickup board calls order numbers",
      business: "Patty Club — smash-burger delivery + weekly club",
      theme: {
        "--ss-bg": "#fff3df", "--ss-ink": "#2b1610", "--ss-muted": "#8a5a3c", "--ss-font": "'Space Mono', ui-monospace, monospace",
        "--ss-card": "#fff3df", "--ss-digit": "#000", "--ss-digit-font": "'Archivo Black', 'Arial Black', sans-serif", "--ss-digit-weight": "400",
        "--ss-btn-fg": "#fff3df", "--ss-panel": "rgba(255,243,223,.9)"
      },
      vsBg: "rgba(43,22,16,.88)",
      nav: { brand: "Patty Club®", links: ["MENU", "CLUB", "KITCHENS", "ORDER"] },
      card: "#fff3df",
      textures: [photo("assets/tex-crust.webp", gingham), photo("assets/tex-fries.webp", sesameBun), photo("assets/tex-sesame.webp", burgerPattern)]
    },
    {
      id: "fashion", label: "Fashion",
      concept: "The words weave into a care label; a size tag changes per garment",
      business: "Second Seam — circular fashion: buy, mend, resell",
      theme: {
        "--ss-bg": "#e4dccd", "--ss-ink": "#1f1d1b", "--ss-muted": "#6f675c", "--ss-font": "'IBM Plex Mono', ui-monospace, monospace",
        "--ss-card": "#e4dccd", "--ss-digit": "#000", "--ss-digit-font": "'Playfair Display', Georgia, serif", "--ss-digit-style": "italic",
        "--ss-digit-weight": "900",   /* Instrument Serif is too thin to carry a textile inside the strokes */ "--ss-btn-fg": "#e4dccd", "--ss-panel": "rgba(228,220,205,.9)"
      },
      vsBg: "rgba(31,29,27,.86)",
      nav: { brand: "Second Seam®", links: ["SHOP", "SELL", "REPAIR", "JOURNAL"] },
      card: "#e4dccd",
      textures: [photo("assets/tex-houndstooth.webp", houndstooth), photo("assets/tex-denim.webp", denimTwill), photo("assets/tex-tartan.webp", tartan)]
    }
  ];
})(window);
