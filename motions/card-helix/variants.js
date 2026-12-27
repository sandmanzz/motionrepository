/*
 * Card Helix — concept variants.
 * Same engine (motion.js), same helix maths. Each variant swaps the *card language* to fit a business:
 *   original  playing cards        agency "trusted by" wall
 *   food      kitchen order tickets  smash-burger delivery club (Patty Club)
 *   fashion   garment hang tags      circular-fashion resale & repair label (Second Seam)
 * The faces are printed on canvas through options.face / options.backFace: real product photos (items[].src) with
 * type, at twice the texture size (texScale: 2) so they stay sharp at the front of the helix.
 *
 * window.CardHelixVariants = [{ id, label, concept, business, theme, copy, options }]
 */
(function (global) {
  "use strict";

  /* ================= shared canvas helpers ================= */
  function spaced(g, px) { if ("letterSpacing" in g) g.letterSpacing = px + "px"; }
  function rand(seed) { var s = seed * 9301 + 49297; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function rule(g, x1, x2, y, color, dash) {
    g.save(); g.strokeStyle = color; g.lineWidth = 1; if (dash) g.setLineDash(dash);
    g.beginPath(); g.moveTo(x1, y); g.lineTo(x2, y); g.stroke(); g.restore();
  }
  function text(g, str, x, y, font, color, align) { g.font = font; g.fillStyle = color; g.textAlign = align || "left"; g.fillText(str, x, y); }
  function photo(g, img, x, y, w) { if (img) { g.imageSmoothingQuality = "high"; g.drawImage(img, x, y, w, w * img.height / img.width); } }
  function light(g, w, h) {                                     // the sheet is lit from the upper left, like the photos
    var l = g.createLinearGradient(0, 0, w, h); l.addColorStop(0, "rgba(255,255,255,.5)"); l.addColorStop(0.45, "rgba(255,255,255,0)"); l.addColorStop(1, "rgba(43,22,16,.07)");
    g.fillStyle = l; g.fillRect(0, 0, w, h);
  }

  /* ================= FOOD — Patty Club order tickets ================= */
  var FOOD = { paper: "#fff6e6", ink: "#2b1610", muted: "#8a6550", hair: "rgba(43,22,16,.22)", red: "#d7261e", deep: "#a3150f" };
  var MONO = "'Space Mono', ui-monospace, monospace", BLACK = "'Archivo Black', 'Arial Black', sans-serif";
  var TEAR = 478;                                               // the stub tears off here

  function ticketPath(g, w, h) {                                // round corners and a notch on each side of the tear line
    var r = 10, n = 11;
    g.beginPath(); g.moveTo(r, 0); g.arcTo(w, 0, w, r, r); g.lineTo(w, TEAR - n); g.arc(w, TEAR, n, -Math.PI / 2, Math.PI / 2, true);
    g.lineTo(w, h - r); g.arcTo(w, h, w - r, h, r); g.lineTo(r, h); g.arcTo(0, h, 0, h - r, r); g.lineTo(0, TEAR + n);
    g.arc(0, TEAR, n, Math.PI / 2, -Math.PI / 2, true); g.lineTo(0, r); g.arcTo(0, 0, r, 0, r); g.closePath();
  }

  function foodFace(g, w, h, item) {
    g.save(); ticketPath(g, w, h); g.fillStyle = FOOD.paper; g.fill(); g.clip(); light(g, w, h);
    g.textBaseline = "alphabetic";
    spaced(g, -0.4); text(g, "Patty Club", 28, 46, "22px " + BLACK, FOOD.red); spaced(g, 0);
    text(g, item.no + "  " + item.time, w - 28, 45, "400 16px " + MONO, FOOD.muted, "right");

    // the burger, as wide as the paper allows; every photo stands on the same line
    if (item.image) { var pw = item.wide, ph = pw * item.image.height / item.image.width; photo(g, item.image, (w - pw) / 2, 344 - ph, pw); }

    spaced(g, -1.4); text(g, item.label, 28, 398, "42px " + BLACK, FOOD.ink); spaced(g, 0);
    rule(g, 28, w - 28, 420, FOOD.hair);
    text(g, item.note, 28, 450, "400 18px " + MONO, FOOD.ink); text(g, item.kcal, w - 28, 450, "400 18px " + MONO, FOOD.muted, "right");

    rule(g, 22, w - 22, TEAR, "rgba(43,22,16,.4)", [3, 6]);
    spaced(g, -1.4); text(g, item.price, 28, 556, "42px " + BLACK, FOOD.red); spaced(g, 0);
    var r = rand(+item.no), x = w - 178; g.fillStyle = FOOD.ink;
    while (x < w - 31) { var bw = 1.5 + Math.floor(r() * 3) * 1.2; g.fillRect(x, 510, Math.min(bw, w - 28 - x), 46); x += bw + 1.8 + Math.floor(r() * 3) * 1.4; }
    g.restore();
  }

  function foodBack(g, w, h) {
    g.save(); ticketPath(g, w, h); g.fillStyle = FOOD.deep; g.fill();
    g.textBaseline = "alphabetic"; spaced(g, -3);
    text(g, "Patty", w / 2, 270, "92px " + BLACK, FOOD.red, "center"); text(g, "Club", w / 2, 350, "92px " + BLACK, FOOD.red, "center"); spaced(g, 0);
    g.restore();
  }

  /* ================= FASHION — Second Seam hang tags ================= */
  var FAB = { paper: "#f7f2e8", ink: "#1f1d1b", muted: "#7a7065", terra: "#b5532f", hair: "rgba(31,29,27,.2)", back: "#dccdb2" };
  var SERIF = "'Instrument Serif', Georgia, serif", PLEX = "'IBM Plex Mono', ui-monospace, monospace";

  function tagPath(g, w, h) {
    var c = 58, r = 5;
    g.beginPath(); g.moveTo(c, 0); g.lineTo(w - c, 0); g.lineTo(w, c); g.lineTo(w, h - r);
    g.quadraticCurveTo(w, h, w - r, h); g.lineTo(r, h); g.quadraticCurveTo(0, h, 0, h - r); g.lineTo(0, c); g.closePath();
  }
  function eyelet(g, w) {                                       // a brass ring around a real hole
    var x = w / 2, y = 44;
    g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fill(); g.restore();
    var b = g.createLinearGradient(x - 16, y - 16, x + 16, y + 16); b.addColorStop(0, "#f0dca6"); b.addColorStop(0.45, "#b98f4a"); b.addColorStop(1, "#7d5a28");
    g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.lineWidth = 6; g.strokeStyle = b; g.stroke();
    g.beginPath(); g.arc(x, y, 16.5, 0, Math.PI * 2); g.lineWidth = 1; g.strokeStyle = "rgba(60,40,15,.45)"; g.stroke();
  }
  function cord(g, w) {                                         // two waxed threads run through the hole into the texture margin
    g.save(); g.lineCap = "round";
    [[26, 30], [-14, -22]].forEach(function (d) {
      [["#8f7a58", 3.4, 0.7], ["#e9dcc0", 2.4, 0]].forEach(function (s) {
        var c = g.createLinearGradient(0, -60, 0, 10); c.addColorStop(0, s[0] + "00"); c.addColorStop(0.5, s[0]);   // fades out before the texture ends
        g.strokeStyle = c; g.lineWidth = s[1]; g.beginPath(); g.moveTo(w / 2 + s[2], 36 + s[2]);
        g.bezierCurveTo(w / 2 + d[0] * 0.2, 8, w / 2 + d[0], -14, w / 2 + d[1], -60); g.stroke();
      });
    });
    g.restore();
  }

  function fashionFace(g, w, h, item) {
    var top = 100, bottom = 446;
    g.save(); tagPath(g, w, h); g.fillStyle = FAB.paper; g.fill(); g.clip(); light(g, w, h);
    g.textBaseline = "alphabetic";
    text(g, "Second Seam", w / 2, 88, "22px " + SERIF, FAB.ink, "center");

    // the photo window: the same coat, framed on what changed
    g.save(); g.beginPath(); g.rect(0, top, w, bottom - top); g.clip();
    g.fillStyle = item.ground; g.fillRect(0, top, w, bottom - top); light(g, w, h);
    photo(g, item.image, item.view[0], item.view[1], item.view[2]);
    g.restore();

    spaced(g, -1.5); text(g, item.price, 26, 522, "italic 84px " + SERIF, FAB.ink); spaced(g, 0);
    text(g, item.label, w - 28, 496, "500 17px " + PLEX, FAB.ink, "right"); text(g, "Nº " + item.no, w - 28, 521, "400 17px " + PLEX, FAB.muted, "right");
    [["Size", item.size], ["Fibre", item.fibre], ["Mended", item.mended]].forEach(function (r, i) {
      var y = 546 + i * 36; rule(g, 28, w - 28, y, FAB.hair);
      text(g, r[0], 28, y + 24, "400 17px " + PLEX, FAB.muted); text(g, r[1], w - 28, y + 24, "500 17px " + PLEX, r[0] === "Mended" && r[1] !== "Nothing yet" ? FAB.terra : FAB.ink, "right");
    });
    g.restore();
    eyelet(g, w); cord(g, w);
  }

  function fashionBack(g, w, h) {
    g.save(); tagPath(g, w, h); g.fillStyle = FAB.back; g.fill();
    g.textBaseline = "alphabetic";
    text(g, "Ss", w / 2, h / 2 + 60, "italic 190px " + SERIF, FAB.terra, "center");
    text(g, "Made to last twice", w / 2, h - 60, "500 15px " + PLEX, FAB.ink, "center");
    g.restore();
    eyelet(g, w); cord(g, w);
  }

  /* ================= the variants ================= */
  global.CardHelixVariants = [
    {
      id: "original",
      label: "Original",
      concept: "Playing cards",
      business: "Agency — client logos dealt as a deck",
      theme: { bg: "#ffffff", fg: "#111111", muted: "#777777", rule: "#dddddd", btnBg: "#111111", btnFg: "#ffffff",
        display: "'DM Serif Display', Georgia, serif", displayStyle: "normal", body: "Inter, Helvetica, Arial, sans-serif", vsBg: "rgba(18,18,18,.82)" },
      copy: {
        eyebrow: "Trusted by incredible companies",
        title: "Making good brands great with motion",
        text: "The difference between good and great is in the details. Let us make your brand great together.",
        cta: "Book a Call",
        stats: [["20+", "Brands worked with"], ["3m+", "New customers acquired"], ["35", "Motions in this library"]]
      },
      options: {
        items: [
          { label: "Arunika", suit: "♠" }, { label: "Stride Lab", suit: "♦" }, { label: "Terraco", suit: "♣" },
          { label: "Miko", suit: "♥" }, { label: "Lens Pavilion", suit: "♠" }, { label: "Haute Vallée", suit: "♦" }
        ],
        viewHeight: 900, radius: 300, cardWidth: 200, cardHeight: 280
      }
    },
    {
      id: "food",
      label: "Food",
      concept: "Pick your smash: drag the helix, it snaps to one burger, add it to the bag",
      business: "Patty Club — order from the rail",
      theme: { bg: "#d7261e", fg: "#fff3df", muted: "#ffd9c9", rule: "#f08a7e", btnBg: "#fff3df", btnFg: "#2b1610",
        display: "'Archivo Black', 'Arial Black', sans-serif", displayStyle: "normal", body: "Archivo, 'Helvetica Neue', Arial, sans-serif", vsBg: "rgba(43,22,16,.86)" },
      copy: { eyebrow: "", title: "", text: "", cta: "", stats: [] },
      extra: '<div class="chf-name" aria-hidden="true" data-front-name>Classic</div>' +
        '<div class="chf-bag">Bag <b data-bag>0</b></div>' +
        '<span class="chf-hint">Drag the rail to choose</span>' +
        '<button type="button" class="chf-add" data-add>Add to bag <b data-front-price>$8.50</b></button>',
      options: {
        items: [
          { label: "Classic Smash", short: "Classic", src: "assets/classic.webp", wide: 380, price: "$8.50", note: "Pickles on", kcal: "640 kcal", no: "0412", time: "12:41" },
          { label: "Double Down", short: "Double", src: "assets/double.webp", wide: 352, price: "$11.00", note: "Extra cheese", kcal: "980 kcal", no: "0413", time: "12:42" },
          { label: "Hot Honey", short: "Hot Honey", src: "assets/honey.webp", wide: 360, price: "$10.00", note: "Chilli glaze", kcal: "720 kcal", no: "0414", time: "12:44" },
          { label: "Garden Smash", short: "Garden", src: "assets/garden.webp", wide: 360, price: "$9.50", note: "Plant patty", kcal: "520 kcal", no: "0415", time: "12:46" },
          { label: "Bacon Stack", short: "Bacon", src: "assets/bacon.webp", wide: 290, price: "$12.00", note: "Smoked bacon", kcal: "1040 kcal", no: "0416", time: "12:47" },
          { label: "Little Slider", short: "Slider", src: "assets/slider.webp", wide: 268, price: "$6.00", note: "Kids size", kcal: "380 kcal", no: "0417", time: "12:49" }
        ],
        viewHeight: 900, radius: 500, cardWidth: 332, cardHeight: 498, texScale: 2, centerScale: 1,
        verticalSpacing: 112, speed: 0, snap: true, depthDim: 0.3, edgeBlur: 14,
        fonts: ["42px 'Archivo Black'", "400 18px 'Space Mono'"],
        face: foodFace, backFace: foodBack
      },
      // demo wiring: the front card drives the big name, the price and the bag
      after: function (helix, items) {
        var name = document.querySelector("[data-front-name]"), price = document.querySelector("[data-front-price]");
        var bag = document.querySelector("[data-bag]"), add = document.querySelector("[data-add]"), n = 0;
        helix.onFront = function (i) { name.textContent = items[i].short; name.style.setProperty("--n", items[i].short.length); price.textContent = items[i].price; };
        function onAdd() { n++; bag.textContent = n; bag.parentNode.classList.remove("is-bump"); void bag.offsetWidth; bag.parentNode.classList.add("is-bump"); helix.goto(1); }
        add.addEventListener("click", onAdd);
        return function () { add.removeEventListener("click", onAdd); };
      }
    },
    {
      id: "fashion",
      label: "Fashion",
      concept: "One coat, four owners: scroll turns the helix through its life",
      business: "Second Seam — provenance for every piece",
      theme: { bg: "#ece6da", fg: "#1f1d1b", muted: "#6f675c", rule: "#cbbfab", btnBg: "#1f1d1b", btnFg: "#ece6da",
        display: "'Instrument Serif', Georgia, serif", displayStyle: "italic", body: "'Instrument Sans', 'Helvetica Neue', Arial, sans-serif", vsBg: "rgba(31,29,27,.84)" },
      copy: { eyebrow: "", title: "", text: "", cta: "", stats: [] },
      extra: '<div class="chk-story"><span class="chk-kicker">The Field Trench · Nº 0217</span><h2 data-owner-title>1987, Glasgow</h2>' +
        '<p data-owner-text></p><ol class="chk-steps" data-owner-steps><li></li><li></li><li></li><li></li></ol><a href="#" class="chk-cta">Be the fifth owner · €140</a></div>',
      options: {
        items: [
          { label: "Owner one", alt: "Owner one, 1987", src: "assets/owner-1.webp", view: [103, 106, 194], ground: "#dddbd3", size: "M", fibre: "Cotton gabardine", mended: "Nothing yet", price: "1987", no: "0217" },
          { label: "Owner two", alt: "Owner two, 1999", src: "assets/owner-2.webp", view: [-6, 112, 412], ground: "#e5dac6", size: "M", fibre: "Cotton gabardine", mended: "Horn buttons", price: "1999", no: "0217" },
          { label: "Owner three", alt: "Owner three, 2012", src: "assets/owner-3.webp", view: [-80, -278, 560], ground: "#d9d3c4", size: "M", fibre: "Cotton gabardine", mended: "Hem, by hand", price: "2012", no: "0217" },
          { label: "Owner four", alt: "Owner four, 2026", src: "assets/owner-4.webp", view: [20, 112, 400], ground: "#ead8c8", size: "M", fibre: "Cotton gabardine", mended: "Elbow, darned", price: "2026", no: "0217" }
        ],
        // small screens give the helix the space under the text, so the camera moves closer (read at mount)
        get viewHeight() { return global.innerWidth <= 1100 ? 640 : 900; },
        repeat: 6, radius: 440, cardWidth: 294, cardHeight: 490, texScale: 2, centerScale: 1,
        verticalSpacing: 118, speed: 0, drag: false, cardTilt: 18, edgeBlur: 12, depthDim: 0.12,
        fonts: ["italic 84px 'Instrument Serif'", "22px 'Instrument Serif'", "500 17px 'IBM Plex Mono'", "400 17px 'IBM Plex Mono'"],
        face: fashionFace, backFace: fashionBack
      },
      after: function (helix) {
        var STORY = [
          ["1987, Glasgow", "Bought new for a first job at the shipyard office. Worn every wet morning for twelve years."],
          ["1999, Leeds", "Found in a church sale for four pounds. The new owner sewed on horn buttons from her grandmother's tin."],
          ["2012, Rotterdam", "Taken on a bicycle through ten winters. The hem was let down and re-sewn by hand."],
          ["2026, with us", "Elbow darned in terracotta wool, pressed and tagged. It is waiting for its fifth owner."]
        ];
        var t = document.querySelector("[data-owner-title]"), x = document.querySelector("[data-owner-text]");
        var steps = document.querySelectorAll("[data-owner-steps] li"), sec = document.querySelector(".demo");
        helix.onFront = function (i) {
          t.textContent = STORY[i][0]; x.textContent = STORY[i][1];
          steps.forEach(function (s, k) { s.classList.toggle("is-done", k <= i); });
        };
        function onScroll() {
          var r = sec.getBoundingClientRect(), span = sec.offsetHeight - innerHeight;
          var p = span > 0 ? Math.max(0, Math.min(1, -r.top / span)) : 0;
          helix.setPosition(p * 3);
        }
        addEventListener("scroll", onScroll, { passive: true }); onScroll();
        return function () { removeEventListener("scroll", onScroll); };
      }
    }
  ];
})(window);
