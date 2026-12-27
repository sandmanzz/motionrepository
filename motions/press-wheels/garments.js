/*
 * Press Wheels — the garments of "The swap rails". Every piece is one photo on its hanger (assets/rail-<id>.webp, all in
 * the same 300 : 440 box with the hook at the top centre). From that photo this file makes the two layers the turning
 * rail needs: the piece seen edge on, and its flat silhouette for depth haze. Plus the paper tag with its credits.
 *
 *   PressWheelsGarments.make(item) → { front, side, shade, tag }   elements, so the rails can be built at once
 *   PressWheelsGarments.paint(list) → Promise                      fills side and shade when the photos are in
 *
 * item: { id, credits, … }
 */
(function (global) {
  "use strict";

  var W = 300, H = 440, SIDE = 84, RES = 1.8;

  function canvas(cls, w, h, res) { var c = document.createElement("canvas"); c.className = cls; c.width = w * res; c.height = h * res; return c; }

  function draw(entry) {
    var im = entry.front;
    if (!im.naturalWidth) return;
    // edge on: the photo pressed together, light on its left fold and shade on the right one
    var c = entry.side, g = c.getContext("2d"), k = im.naturalHeight / H, hook = 53, w = c.width, y = hook * RES;
    g.drawImage(im, 0, 0, im.naturalWidth, hook * k, w * .39, 0, w * .22, y);
    g.drawImage(im, 0, hook * k, im.naturalWidth, im.naturalHeight - hook * k, w * .1, y, w * .8, c.height - y);
    var l = g.createLinearGradient(w * .16, 0, w * .84, 0);
    [[0, "rgba(20,14,8,.5)"], [.28, "rgba(255,246,230,.12)"], [.5, "rgba(20,14,8,.1)"], [.62, "rgba(20,14,8,.42)"], [.74, "rgba(20,14,8,.16)"], [1, "rgba(20,14,8,.6)"]].forEach(function (s) { l.addColorStop(s[0], s[1]); });
    g.globalCompositeOperation = "source-atop"; g.fillStyle = l; g.fillRect(0, y, w, c.height);

    // haze: the silhouette as one flat colour at half the size
    var h = entry.shade.getContext("2d");
    h.drawImage(im, 0, 0, entry.shade.width, entry.shade.height);
    h.globalCompositeOperation = "source-in"; h.fillStyle = "#cfc4b0"; h.fillRect(0, 0, entry.shade.width, entry.shade.height);
  }

  global.PressWheelsGarments = {
    size: { w: W, h: H, side: SIDE },
    make: function (item) {
      var im = new Image(), tag = document.createElement("span");
      im.className = "rl-front"; im.alt = ""; im.draggable = false; im.src = "assets/rail-" + item.id + ".webp";
      tag.className = "rl-tag"; tag.innerHTML = "<i></i><b>" + item.credits + "</b>";
      return { front: im, side: canvas("rl-side", SIDE, H, RES), shade: canvas("rl-shade", W, H, .5), tag: tag };
    },
    paint: function (list) {
      return Promise.all(list.map(function (e) { return e.front.decode().catch(function () {}).then(function () { draw(e); }); }));
    }
  };
})(window);
