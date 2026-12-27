/*
 * Pack Rings — garments for the "Wash cycle" variant: product photos, each in two layers, clean and dirt, so the page
 * can wash a piece by fading the dirt. The dirt is cut to the photo's own outline.
 *
 *   PackRingsGarments(function (g) { … })
 *     g.load    [{ name, clean, dirt }]   clean = photo path, dirt = data URL, same size
 *     g.mended  data URL: the jeans with the darned knee
 */
(function (global) {
  "use strict";

  var LOAD = [
    { id: "jeans", name: "Jeans" }, { id: "tartan-shirt", name: "Tartan shirt" }, { id: "jumper", name: "Wool jumper" },
    { id: "striped-dress", name: "Linen dress" }, { id: "rust-shirt", name: "Rust overshirt" }, { id: "cardigan", name: "Sage cardigan" }
  ];

  function rnd(seed) { return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }; }
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function load(name) { var img = new Image(); img.src = "assets/" + name + ".webp"; return img.decode().then(function () { return img; }); }

  function dirt(photo, seed) {
    var w = photo.width, h = photo.height, k = Math.max(w, h) / 340, c = canvas(w, h), g = c.getContext("2d"), r = rnd(seed), i, x, y, s, m;
    g.fillStyle = "rgba(92,72,48,.38)"; g.fillRect(0, 0, w, h);
    for (i = 0; i < 9; i++) {
      x = r() * w; y = r() * h; s = (22 + r() * 50) * k;
      m = g.createRadialGradient(x, y, 0, x, y, s);
      m.addColorStop(0, "rgba(58,40,22,.85)"); m.addColorStop(.6, "rgba(66,47,27,.6)"); m.addColorStop(1, "rgba(66,47,27,0)");
      g.fillStyle = m; g.fillRect(x - s, y - s, s * 2, s * 2);
    }
    g.fillStyle = "rgba(48,33,18,.75)";
    for (i = 0; i < 60; i++) { g.beginPath(); g.arc(r() * w, r() * h, (.6 + r() * 2.6) * k, 0, 7); g.fill(); }
    g.globalCompositeOperation = "destination-in"; g.drawImage(photo, 0, 0);
    return c.toDataURL("image/png");
  }

  /* a photo of real sashiko darning, sewn over the knee; its edge is softened so it sits in the cloth */
  function mended(jeans, darn) {
    var c = canvas(jeans.width, jeans.height), g = c.getContext("2d"), p = canvas(74, 82), q = p.getContext("2d");
    g.drawImage(jeans, 0, 0);
    q.filter = "blur(1.2px)"; q.beginPath(); q.roundRect(4, 4, 66, 74, 9); q.fill(); q.filter = "none";
    q.globalCompositeOperation = "source-in"; q.drawImage(darn, 0, 0, 74 * 1.35, 82);
    g.save(); g.translate(jeans.width * .73, jeans.height * .53); g.rotate(-.03);
    g.shadowColor = "rgba(15,14,13,.45)"; g.shadowBlur = 4; g.shadowOffsetY = 1; g.drawImage(p, -37, -41); g.restore();
    return c.toDataURL("image/png");
  }

  global.PackRingsGarments = function (done) {
    Promise.all(LOAD.map(function (it) { return load("g-" + it.id); }).concat(load("tex-darn"))).then(function (img) {
      done({
        load: LOAD.map(function (it, i) { return { name: it.name, clean: img[i].src, dirt: dirt(img[i], 311 * (i + 2)) }; }),
        mended: mended(img[0], img[LOAD.length])
      });
    });
  };
})(window);
