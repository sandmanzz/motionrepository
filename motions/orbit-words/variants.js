/*
 * Orbit Words — concept variants.
 * Same silk, different garment: the stepped clockwise orbit (polar interpolation between four anchors,
 * pause at each, scroll-driven) stays; what orbits, around what, and what reaching a point means change.
 *   original  four brand values orbit a chrome star                                   (centred, decorative)
 *   food      a lazy Susan seen from above: four plates ride the turning oak board; each one that passes your
 *             seat (bottom) is served onto the receipt with a running total           (top-down table + receipt)
 *   fashion   a repair tracker: four repair stages orbit a torn denim jacket that is sewn up as you scroll; the
 *             left column shows the current stage large, with its ETA              (asymmetric, ring on the right)
 * Every object is a photo (assets/). Drawn in code: the terracotta thread, which is the effect, and type.
 *
 * window.OrbitWordsVariants = [{ id, label, concept, business, cls, theme, eyebrow, object, words, extra, options, setup }]
 *   setup(section) → onUpdate({ p, n, s })
 */
(function (global) {
  "use strict";

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  /* ---------- food: the table seen from above ---------- */
  var SIDES = [                                        // in the order they are put on the table
    { id: "fries", name: "Fries", price: 4 },
    { id: "chicken", name: "Chicken strips", price: 6 },
    { id: "rings", name: "Onion rings", price: 5 },
    { id: "pickle", name: "Pickles", price: 2 }
  ];
  var DOUBLE = 12;
  function plate(d) {
    return '<span class="owf-side"><span class="owf-plate"><img data-plate src="assets/food-' + d.id + '.webp" alt="" width="340" height="340"></span>' +
      '<span class="owf-tag"><b>' + d.name + '</b><i>$' + d.price + '</i></span></span>';
  }

  /* ---------- fashion: the jacket being mended ---------- */
  var STAGES = [
    ["Collected", "Picked up from your door on Monday. It is in the queue.", "ETA 6 days"],
    ["Assessed", "Elbow torn through, pocket hanging, hem frayed, one button missing.", "ETA 4 days"],
    ["Mended", "Elbow patched, pocket and hem re-sewn by hand in terracotta thread.", "ETA 1 day"],
    ["Back on the rail", "Pressed, tagged and ready. Second life starts now.", "Ready"]
  ];
  function stage(s, i) { return '<span class="owk-stage"><i>0' + (i + 1) + '</i><b>' + s[0] + '</b></span>'; }

  /* The two photos are registered. Each repair is a box [x, y, w, h] in photo pixels where the mended photo wipes over the
     worn one, from t0 to t1 of the whole mend; `d` is the seam the thread follows meanwhile. */
  var FIXES = [
    { box: [0, 552, 134, 142], dx: 3, down: true, t0: 0, t1: .28, d: "M46 568H125V654H46Z" },
    { box: [410, 516, 70, 100], down: true, t0: .28, t1: .4, d: "M424 545q14 -16 26 0t-26 0" },
    { box: [512, 560, 212, 402], t0: .4, t1: .7, d: "M530 690V872Q530 912 566 912H664Q698 912 698 874V690" },
    { box: [140, 962, 584, 90], t0: .7, t1: 1, d: "M160 984Q280 1004 408 1004Q560 1006 712 984" }
  ];
  function sewing(root) {
    var canvas = root.querySelector("[data-jacket]"), needle = root.querySelector("[data-needle]"), g = canvas.getContext("2d");
    var worn = root.querySelector("[data-worn]"), mended = root.querySelector("[data-mended]"), W = canvas.width, H = canvas.height, shown = -1;
    var seams = FIXES.map(function (f) {
      var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", f.d);
      var len = p.getTotalLength(), pts = [];
      for (var i = 0; i <= 120; i++) { var q = p.getPointAtLength(len * i / 120); pts.push([q.x, q.y]); }
      return { path: new Path2D(f.d), len: len, pts: pts };
    });
    function thread(seam, t) {                         // running stitch: dashes that stop where the needle is
      if (t <= 0) return;
      var dash = [], done = seam.len * t;
      for (var at = 0; at < done; at += 17) dash.push(Math.min(11, done - at), 6);
      dash.push(0, seam.len);
      g.setLineDash(dash); g.lineCap = "round";
      g.strokeStyle = "rgba(20,24,34,.45)"; g.lineWidth = 5; g.translate(1.5, 2); g.stroke(seam.path); g.translate(-1.5, -2);
      g.strokeStyle = "#c9633a"; g.lineWidth = 4.4; g.stroke(seam.path);
    }
    return function (m) {
      if (m === shown || !worn.complete || !mended.complete || !worn.naturalWidth) return;
      shown = m;
      g.clearRect(0, 0, W, H);
      g.drawImage(worn, 0, 0, W, H);
      var tip = null;
      FIXES.forEach(function (f, i) {
        var t = clamp01((m - f.t0) / (f.t1 - f.t0)), b = f.box;
        if (!t) return;
        var w = f.down ? b[2] : Math.round(b[2] * t), h = f.down ? Math.round(b[3] * t) : b[3];
        g.clearRect(b[0], b[1], w, h);
        if (w && h) g.drawImage(mended, b[0], b[1], w, h, b[0] + (f.dx || 0), b[1], w, h);   // dx lines the sleeve edges up
        if (i !== 1) thread(seams[i], t);              // the button gets no seam, only the needle
        if (t < 1) tip = seams[i].pts[Math.round(t * 120)];
      });
      needle.style.opacity = tip ? 1 : 0;
      if (tip) needle.style.transform = "translate(" + (tip[0] / W * canvas.clientWidth).toFixed(1) + "px," + (tip[1] / H * canvas.clientHeight).toFixed(1) + "px) rotate(-52deg)";
    };
  }

  global.OrbitWordsVariants = [
    {
      id: "original",
      label: "Original",
      concept: "Four brand values orbit a chrome star",
      business: "Brand studio — a mark that radiates",
      cls: "",
      theme: { bg: "#ffffff", fg: "#0d0d0d", font: "\"Archivo\", Helvetica, Arial, sans-serif", vsBg: "rgba(18,18,18,.82)" },
      eyebrow: ["A Mark", "That Radiates"],
      object: '<img src="assets/star.webp" alt="">',
      words: ["Clarity", "Conviction", "Collaboration", "Care"],
      options: { from: .2 }
    },
    {
      id: "food",
      label: "Food",
      concept: "A lazy Susan: sides ride the turning table and get served to your receipt",
      business: "Patty Club — share-plates for the table",
      cls: "ow--food",
      theme: { bg: "#1d0f0a", fg: "#fff3df", font: "Archivo, 'Helvetica Neue', Arial, sans-serif", vsBg: "rgba(20,10,6,.9)" },
      eyebrow: ["Patty Club", "Table for four"],
      object: '<div class="owf-board"><img src="assets/turntable.webp" alt=""></div>',
      words: SIDES.map(plate),
      extra: '<aside class="owf-receipt"><h3>Your table</h3><ol data-receipt><li><span>Double smash</span><span>$' + DOUBLE + '</span></li></ol><p class="owf-total">Total <b data-total>$' + DOUBLE + '</b></p><p class="owf-hint" data-hint>Scroll to turn the table.</p></aside>' +
        '<div class="owf-seat" aria-hidden="true">Your seat</div><img hidden src="assets/table.webp" alt=""><img hidden src="assets/turntable-light.webp" alt=""><img hidden src="assets/plate.webp" alt="">' +   // backgrounds, so the page waits for them too
        '<div class="owf-club"><img data-club src="assets/club.webp" alt="A double smash on a plate, in the middle of a turning oak board"></div>',
      options: { html: true, spin: 0, objectRotate: 90, order: [0, 1, 2, 3], steps: 5, from: .2, fadeStart: 1, land: .3 },
      setup: function (root) {
        var list = root.querySelector("[data-receipt]"), total = root.querySelector("[data-total]"), hint = root.querySelector("[data-hint]");
        var plates = null, served = 0, club = root.querySelector("[data-club]");
        return function (st) {
          if (!plates) plates = root.querySelectorAll("[data-plate]");   // the engine builds them after setup
          club.style.transform = "rotate(" + (st.s * 90).toFixed(2) + "deg)";
          // the food turns, the enamel under it does not: the light on a plate belongs to the room
          plates.forEach(function (p, i) { p.style.transform = "rotate(" + (Math.max(0, st.s - i) * 90).toFixed(2) + "deg)"; });   // it stands on the board, so it turns with it
          // a plate is served when it reaches your seat, two steps after it was put on the table
          var got = Math.max(0, Math.min(SIDES.length, Math.floor(st.s - 2 + 1.02)));
          if (got === served) return;
          while (list.children.length > got + 1) list.lastChild.remove();
          for (var i = list.children.length - 1; i < got; i++) list.insertAdjacentHTML("beforeend", "<li><span>" + SIDES[i].name + "</span><span>$" + SIDES[i].price + "</span></li>");
          served = got;
          total.textContent = "$" + SIDES.slice(0, got).reduce(function (sum, d) { return sum + d.price; }, DOUBLE);
          hint.textContent = got === SIDES.length ? "Everything is on the table." : got ? "Keep turning." : "Scroll to turn the table.";
        };
      }
    },
    {
      id: "fashion",
      label: "Fashion",
      concept: "A repair tracker: stages orbit a torn jacket that is sewn up as you scroll",
      business: "Second Seam — mail-in repairs",
      cls: "ow--fashion",
      theme: { bg: "#e4dccd", fg: "#1f1d1b", font: "'Instrument Sans', 'Helvetica Neue', Arial, sans-serif", vsBg: "rgba(31,29,27,.86)" },
      eyebrow: ["Second Seam", "Repair no. 2291"],
      object: '<div class="owk-jacket"><img class="owk-shade" src="assets/jacket-shadow.webp" alt=""><img hidden data-worn src="assets/jacket-worn.webp" alt=""><img hidden data-mended src="assets/jacket-mended.webp" alt="">' +
        '<canvas data-jacket width="875" height="1052" role="img" aria-label="A denim jacket being mended"></canvas><img class="owk-needle" data-needle src="assets/needle.webp" alt=""></div>',
      words: STAGES.map(stage),
      extra: '<div class="owk-panel"><span class="owk-kicker">Your repair · denim jacket, 1994</span><h2 data-stage>Collected</h2><p data-stage-text></p><p class="owk-eta" data-eta></p><div class="owk-bar"><i data-bar></i></div></div>',
      options: { html: true, spin: 5, order: [0, 1, 2, 3], from: .2, fadeStart: 1 },
      setup: function (root) {
        var h = root.querySelector("[data-stage]"), t = root.querySelector("[data-stage-text]"), eta = root.querySelector("[data-eta]");
        var bar = root.querySelector("[data-bar]"), pills = null, sew = sewing(root), cur = -1;
        return function (st) {
          if (!pills) pills = root.querySelectorAll(".owk-stage");      // the engine builds them after setup
          var k = Math.max(0, Math.min(3, Math.floor(st.n + 0.0001)));
          sew(Math.round(clamp01((st.n - 1.5) / 1.4) * 400) / 400);
          bar.style.transform = "scaleX(" + Math.min(1, st.n / 3).toFixed(3) + ")";
          if (k === cur) return;
          cur = k;
          h.textContent = STAGES[k][0]; t.textContent = STAGES[k][1]; eta.textContent = STAGES[k][2];
          pills.forEach(function (p, i) { p.classList.toggle("is-now", i === k); });
        };
      }
    }
  ];
})(window);
