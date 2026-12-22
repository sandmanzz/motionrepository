/*
 * Scribble Path — concept variants. Same engine (a line is drawn by the scroll, scrubbed with τ .3 s; every item
 * pops with back.out(3.5) when the line reaches it: the icon grows from width 0 and pushes its word aside, the
 * pill pops .02 later tilted −5°), new forms:
 *   original  services list: an orange scribble loops down the page, seven services switch on
 *   food      squeeze the tray: seen from above, a ketchup bottle rides the tip of the line and squeezes a
 *             ketchup zigzag across a paper tray liner. Each food it reaches drops onto the tray (burger, fries,
 *             pickles, dip, shake) with a price sticker, and the line ends on the receipt total (Patty Club)
 *   fashion   the fitting: a tailor's tape measure winds around a dress form, a loop at the neck, across the
 *             shoulders, round chest, waist and hip, then down to the hem. Each measurement pops out to the side
 *             as a callout with the number on a tape tag and what will be altered; the tape ends on the client's
 *             fit card (Second Seam)
 *
 * window.ScribblePathVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  function nearestFraction(path, x, y, from) {
    var L = path.getTotalLength(), best = 0, bd = Infinity, i0 = Math.round((from || 0) * 800);
    for (var i = i0; i <= 800; i++) {
      var q = path.getPointAtLength(L * i / 800), d = (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y);
      if (d < bd) { bd = d; best = i / 800; }
    }
    return best;
  }
  // place each layer at a point of the viewBox; returns the line fraction (in order along the line) per item
  function placeLayers(root, line, items, vb) {
    var layers = root.querySelectorAll(".sp-layer"), from = 0;
    return items.map(function (it, i) {
      layers[i].style.setProperty("--y", (it.at[1] / vb[1] * 100) + "%");
      layers[i].style.setProperty("--x", ((it.at[0] - vb[0] / 2) / vb[0] * 100) + "%");
      layers[i].classList.toggle("sp-layer--r", it.at[0] > vb[0] / 2);                  // right half: captions hang to the left
      from = nearestFraction(line, it.hit[0], it.hit[1], from);
      return from;
    });
  }

  /* ---------------- ORIGINAL ---------------- */
  var LINE_D = "M1601 15C1241.24 56.6913 1025.14 308.977 1139.71 377.393C1191.45 408.29 1240.74 339.444 1181.39 282.059C1075.45 179.627 937.582 215.243 741.458 298.287C701.638 315.147 622.383 350.59 552.298 410.201C487.298 465.486 487.725 549.018 534.765 563.77C581.804 578.523 632.714 579.634 681.058 587.392C729.731 595.202 767.011 617.17 797.836 657.756C833.766 705.065 838.864 772.034 862.127 825.767C890.491 891.283 966.341 911.2 1033.5 915.638C1130.56 922.052 1195.74 891.215 1286.16 899.069C1347.7 904.414 1457.75 932.208 1466.92 1059.42C1477.81 1210.68 1340.4 1252.99 1221.76 1286.05C1118.2 1314.91 997.775 1397.54 862.127 1334.5C757.468 1285.86 666.411 1293.34 650.401 1384.21C634.391 1475.07 710.968 1532.13 837.283 1542.81C963.598 1553.5 1146.44 1534.93 1181.39 1676C1226.53 1858.21 954.075 1839.5 797.836 1839.5C661.891 1839.5 422.283 1807.72 385.5 1700C340.427 1568 635.939 1584.37 465.5 1917C414.516 2016.5 310 2165.31 15 2165.31";
  var LINE_M = "M542.705 10C465.727 48.981 92.8237 79.5116 92.8237 185.592C92.8237 291.673 352.712 336 346.322 440.868C339.933 545.736 104.278 543.251 92.8237 652.131C79.6013 777.82 353.287 765.564 346.322 898.5C339.358 1031.44 63.9084 911.5 68 1046C72.0916 1180.5 335.245 1170.41 328.309 1279.59C320.5 1402.5 -37.4522 1513.46 -135.704 1545.09";
  function svc(y, x, a, icon, b, pill) {
    return '<div class="sp-layer" style="--y:' + y + ';--x:' + x + '"><div class="sp-block"><span class="sp-word">' + a + '</span><span class="sp-icon"><svg viewBox="0 0 60 60">' + icon + '</svg></span>' +
      (b ? '<span class="sp-word">' + b + '</span>' : "") + '<div class="sp-pill"><p>' + pill + '</p></div></div></div>';
  }
  var original = [
    '<div class="demo-head"><span>Our services</span><h2>Here is what<br>we do best</h2></div>',
    '<section class="sp" data-sp>',
    '  <svg class="sp-line sp-line--desktop sp-line--ghost" viewBox="0 0 1616 2187" preserveAspectRatio="none" aria-hidden="true"><path d="' + LINE_D + '"/></svg>',
    '  <svg class="sp-line sp-line--desktop" viewBox="0 0 1616 2187" preserveAspectRatio="none" aria-hidden="true"><path data-sp-line d="' + LINE_D + '"/></svg>',
    '  <svg class="sp-line sp-line--mobile sp-line--ghost" viewBox="0 0 407 1556" preserveAspectRatio="none" aria-hidden="true"><path d="' + LINE_M + '"/></svg>',
    '  <svg class="sp-line sp-line--mobile" viewBox="0 0 407 1556" preserveAspectRatio="none" aria-hidden="true"><path data-sp-line d="' + LINE_M + '"/></svg>',
    '  <svg class="sp-pin" viewBox="0 0 33 38" aria-hidden="true"><ellipse cx="20.5" cy="34.5" rx="12.5" ry="3.5" fill="#000"/><ellipse cx="12.5" cy="18" rx="12.4" ry="18" fill="#ff5400" stroke="#000" stroke-width="1"/><ellipse cx="9" cy="18" rx="6" ry="13" fill="#ff7a3d"/></svg>',
    svc("5.5%", "27%", "Brand", '<g class="sp-spin"><path d="M30 6l6 16 17 1-13 11 4 17-14-9-14 9 4-17L7 23l17-1z" fill="#ff5400" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/></g>', "Naming", "We find the word people remember and the story behind it."),
    svc("19.7%", "-17%", "Visual", '<g class="sp-pulse"><circle cx="22" cy="30" r="14" fill="#ff5400" stroke="#000" stroke-width="2.5"/><rect x="28" y="16" width="26" height="26" rx="4" fill="#ffd2bd" stroke="#000" stroke-width="2.5"/></g>', "System", "Logo, type, colour and rules that hold up on every surface."),
    svc("33.8%", "5%", "Web", '<rect x="6" y="10" width="48" height="40" rx="5" fill="#fff" stroke="#000" stroke-width="2.5"/><path d="M6 20h48" stroke="#000" stroke-width="2.5"/><clipPath id="sp-web"><rect x="8" y="22" width="44" height="26"/></clipPath><g clip-path="url(#sp-web)"><g class="sp-scroll"><rect x="12" y="26" width="24" height="6" rx="2" fill="#ff5400"/><rect x="12" y="36" width="36" height="4" rx="2" fill="#ffb28c"/><rect x="12" y="44" width="30" height="4" rx="2" fill="#ffb28c"/><rect x="12" y="52" width="36" height="4" rx="2" fill="#ffb28c"/></g></g>', "Sites", "Fast, accessible websites that feel as good as they look."),
    svc("47.9%", "30%", "Illustration", '<g class="sp-wag"><path d="M14 46l4-12 26-26 8 8-26 26z" fill="#ff5400" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/><path d="M14 46l12-4-8-8z" fill="#ffd2bd" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/></g><path d="M8 54c8-4 14 2 22-2" fill="none" stroke="#000" stroke-width="2.5" stroke-linecap="round"/>', "", "Characters and drawings with a hand you can recognise."),
    svc("62%", "-10%", "Motion", '<circle cx="30" cy="30" r="24" fill="#ffd2bd" stroke="#000" stroke-width="2.5"/><g class="sp-pulse"><path d="M25 19l16 11-16 11z" fill="#ff5400" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/></g>', "Design", "Logos that move, product films and the small bits in between."),
    svc("76.1%", "20%", "Packaging", '<path d="M10 26h40v26H10z" fill="#ff5400" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/><g class="sp-bob"><path d="M8 18h44v9H8z" fill="#ffd2bd" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/></g><path d="M30 26v26" stroke="#000" stroke-width="2.5"/>', "Design", "Boxes, labels and bags that get picked off the shelf first."),
    svc("90.2%", "-21%", "Art", '<circle cx="30" cy="30" r="22" fill="#fff" stroke="#000" stroke-width="2.5"/><g class="sp-blink"><circle cx="30" cy="30" r="8" fill="#ff5400" stroke="#000" stroke-width="2.5"/></g><path d="M30 2v10M30 48v10M2 30h10M48 30h10" stroke="#000" stroke-width="2.5" stroke-linecap="round"/>', "Direction", "Shoots and campaigns with one clear point of view."),
    '</section>',
    '<div class="demo-end">End of services</div>'
  ].join("\n");

  /* ---------------- FOOD — squeeze the tray ----------------
   * Tray 1200 × 1700, seen from above. The ketchup line runs through every item; at[] is where the item lands,
   * hit[] the point on the line that drops it. */
  var KETCHUP = "M1130 70C930 60 760 120 660 190C560 260 420 220 380 270C330 330 190 330 200 410C210 480 460 420 600 450C720 475 780 470 850 530" +
    "C930 600 1060 640 1000 700C940 760 760 650 620 720C500 780 380 760 330 830C280 900 150 930 200 990C250 1050 480 960 620 1010C720 1045 790 1040 860 1090" +
    "C940 1150 1080 1200 1010 1250C940 1300 760 1190 640 1250C540 1300 440 1290 380 1350C320 1410 180 1430 230 1490C280 1550 520 1490 640 1530C720 1556 770 1556 820 1570";
  var FOOD_ITEMS = [
    { at: [380, 262], hit: [380, 270], word: "Double", price: "$10.50", note: "2 patties · 2 cheese",
      icon: '<circle cx="50" cy="50" r="44" fill="#5a2f1d" stroke="#1d1410" stroke-width="3"/><path d="M14 40l20-4-6 18 24-10-4 22 22-12 4 20 12-30" fill="#f2b705" stroke="#1d1410" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="50" r="38" fill="#e9a94b" stroke="#1d1410" stroke-width="3"/><g class="spf-seeds" fill="#fff3df"><ellipse cx="36" cy="36" rx="3.5" ry="2" transform="rotate(30 36 36)"/><ellipse cx="58" cy="32" rx="3.5" ry="2"/><ellipse cx="66" cy="52" rx="3.5" ry="2" transform="rotate(-40 66 52)"/><ellipse cx="44" cy="58" rx="3.5" ry="2" transform="rotate(20 44 58)"/><ellipse cx="54" cy="70" rx="3.5" ry="2"/><ellipse cx="30" cy="54" rx="3.5" ry="2" transform="rotate(70 30 54)"/></g>' },
    { at: [850, 530], hit: [850, 530], word: "Fries", price: "$3.50", note: "crinkle cut, salted twice",
      icon: '<g class="spf-wiggle"><path d="M30 30l4 -22M40 28l2-24M50 28l0-22M60 28l-2-24M70 30l-4-20M36 30l-6-16M64 30l8-16" stroke="#f2b705" stroke-width="9" stroke-linecap="round"/><path d="M30 30l4 -22M40 28l2-24M50 28l0-22M60 28l-2-24M70 30l-4-20" stroke="#1d1410" stroke-width="2" stroke-linecap="round" fill="none" opacity=".35"/></g><path d="M18 30h64l-8 62H26z" fill="#d7261e" stroke="#1d1410" stroke-width="3" stroke-linejoin="round"/><path d="M38 52c4 8 20 8 24 0" fill="none" stroke="#fff3df" stroke-width="4" stroke-linecap="round"/>' },
    { at: [330, 830], hit: [330, 830], word: "Pickles", price: "$1.00", note: "house dill, extra brine",
      icon: '<circle cx="50" cy="50" r="40" fill="#fffdf8" stroke="#1d1410" stroke-width="3"/><g stroke="#1d1410" stroke-width="2.5"><circle cx="38" cy="42" r="13" fill="#86a83a"/><circle cx="62" cy="44" r="12" fill="#86a83a"/><circle cx="48" cy="64" r="13" fill="#86a83a"/></g><g fill="#c9dc7a"><circle cx="38" cy="42" r="6"/><circle cx="62" cy="44" r="5.5"/><circle cx="48" cy="64" r="6"/></g>' },
    { at: [860, 1090], hit: [860, 1090], word: "Dip", price: "$0.50", note: "club sauce, for the fries",
      icon: '<circle cx="50" cy="50" r="34" fill="#fffdf8" stroke="#1d1410" stroke-width="3"/><circle cx="50" cy="50" r="26" fill="#f08a3c" stroke="#1d1410" stroke-width="2.5"/><g class="spf-spin"><path d="M50 50c8-6 4-16-4-14-10 2-12 16-2 22 12 6 24-4 20-16" fill="none" stroke="#ffd7b5" stroke-width="4" stroke-linecap="round"/></g>' },
    { at: [380, 1350], hit: [380, 1350], word: "Shake", price: "$4.50", note: "malted vanilla",
      icon: '<circle cx="50" cy="50" r="38" fill="#fff3df" stroke="#1d1410" stroke-width="3"/><circle cx="50" cy="50" r="30" fill="#f6d9c4" stroke="#1d1410" stroke-width="2.5"/><g class="spf-spin"><circle cx="58" cy="42" r="7" fill="#d7261e" stroke="#1d1410" stroke-width="2.5"/></g><path d="M50 50l34-34" stroke="#d7261e" stroke-width="7" stroke-linecap="round"/><path d="M50 50l34-34" stroke="#fff3df" stroke-width="2" stroke-dasharray="4 5"/>' },
    { at: [820, 1570], hit: [820, 1570], word: "Total", price: "$20.00", note: "Delivered in 25 min · Pay now", last: true,
      icon: '<path d="M22 8h56v84l-7-5-7 5-7-5-7 5-7-5-7 5-7-5-7 5z" fill="#fffdf8" stroke="#1d1410" stroke-width="3" stroke-linejoin="round"/><path d="M32 26h36M32 38h28M32 50h36M32 62h20" stroke="#1d1410" stroke-width="3" stroke-linecap="round"/><g class="sp-blink"><circle cx="64" cy="70" r="12" fill="none" stroke="#d7261e" stroke-width="3"/></g>' }
  ];
  var BOTTLE = '<svg viewBox="0 0 60 160"><path d="M24 4h12l2 18H22z" fill="#fff3df" stroke="#1d1410" stroke-width="3" stroke-linejoin="round"/><path d="M14 30c0-6 4-8 16-8s16 2 16 8v110c0 10-6 14-16 14s-16-4-16-14z" fill="#d7261e" stroke="#1d1410" stroke-width="3"/><rect x="18" y="62" width="24" height="44" rx="4" fill="#fff3df" stroke="#1d1410" stroke-width="2.5"/><path d="M24 78h12M24 88h8" stroke="#1d1410" stroke-width="3" stroke-linecap="round"/><path d="M20 36v20" stroke="#fff3df" stroke-width="4" stroke-linecap="round" opacity=".6"/></svg>';
  var food = [
    '<div class="spf-head"><b>Patty Club</b><h1>Squeeze<br>your tray.</h1><p>Scroll and the ketchup goes down. Everything it touches lands on your order.</p></div>',
    '<section class="sp spf" data-sp>',
    '  <svg class="spf-tray" viewBox="0 0 1200 1700" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="spf-check" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="80" height="80" fill="#fffaf0"/><rect width="40" height="40" fill="#f6d6cf"/><rect x="40" y="40" width="40" height="40" fill="#f6d6cf"/></pattern></defs>' +
      '<rect x="40" y="30" width="1120" height="1640" rx="60" fill="#d7261e" stroke="#1d1410" stroke-width="6"/><path d="M90 80h1020v1540H90z" fill="url(#spf-check)" stroke="#1d1410" stroke-width="3"/></svg>',
    '  <svg class="sp-line sp-line--ghost spf-line" viewBox="0 0 1200 1700" preserveAspectRatio="none" aria-hidden="true"><path d="' + KETCHUP + '"/></svg>',
    '  <svg class="sp-line spf-line" viewBox="0 0 1200 1700" preserveAspectRatio="none" aria-hidden="true"><path data-sp-line d="' + KETCHUP + '"/><path class="spf-gloss" d="' + KETCHUP + '"/></svg>',
    '  <div class="spf-bottle" data-spf-bottle aria-hidden="true">' + BOTTLE + '</div>',
    FOOD_ITEMS.map(function (it) {
      return '<div class="sp-layer' + (it.last ? ' spf-last' : '') + '"><div class="sp-block"><span class="sp-icon"><svg viewBox="0 0 100 100">' + it.icon + '</svg></span>' +
        '<span class="sp-word">' + it.word + '</span><div class="sp-pill"><b>' + it.price + '</b><p>' + it.note + '</p></div></div></div>';
    }).join("\n"),
    '</section>',
    '<div class="spf-end"><a href="#pay">Pay $20.00</a></div>'
  ].join("\n");

  function startFood(host) {
    var root = host.querySelector("[data-sp]"), line = root.querySelector("[data-sp-line]"), gloss = root.querySelector(".spf-gloss");
    var bottle = root.querySelector("[data-spf-bottle]"), L = line.getTotalLength();
    var pts = placeLayers(root, line, FOOD_ITEMS, [1200, 1700]);
    gloss.style.strokeDasharray = L + " " + L;
    var sp = ScribblePath.mount(root, {
      points: pts,
      onRender: function (T) {
        var t = Math.max(0, Math.min(1, T));
        gloss.style.strokeDashoffset = L * (1 - t);
        // the bottle rides the tip of the line and leans against the direction it is moving
        var a = line.getPointAtLength(L * t), b = line.getPointAtLength(Math.min(L, L * t + 4));
        var dx = b.x - a.x, len = Math.hypot(dx, b.y - a.y) || 1, lean = Math.max(-28, Math.min(28, -dx / len * 28));
        bottle.style.transform = "translate(" + (a.x / 1200 * root.offsetWidth) + "px," + (a.y / 1700 * root.offsetHeight) + "px) rotate(" + (180 + lean) + "deg)";
        bottle.style.opacity = t > 0 && t < 1 ? 1 : 0;
      }
    });
    global.sp = sp;
    return function () { sp.destroy(); };
  }

  /* ---------------- FASHION — the fitting ----------------
   * Dress form 1200 × 2000. The tape loops: neck, shoulder line, chest, waist, hip (each loop: front arc then
   * back arc), drops to the hem and runs out to the fit card. */
  var TAPE = "M1150 70C1000 110 760 200 670 300" +
    "A70 20 0 0 1 530 300A70 20 0 0 1 640 282" +
    "C760 300 850 380 820 420L380 420C300 440 320 590 370 600" +
    "A230 40 0 0 0 830 600A230 40 0 0 0 420 588" +
    "C380 700 420 800 430 830A170 34 0 0 0 770 830A170 34 0 0 0 470 820" +
    "C380 900 340 1000 350 1040A250 44 0 0 0 850 1040A250 44 0 0 0 400 1028" +
    "C360 1100 560 1140 600 1170C640 1300 900 1400 880 1500C860 1620 520 1650 380 1760";
  var FIT = [
    { at: [930, 290], hit: [600, 320], word: "Neck", num: "39", unit: "cm", note: "Collar stays. It fits." },
    { at: [210, 400], hit: [600, 420], word: "Shoulder", num: "46", unit: "cm", note: "Ease the back seam by 1 cm." },
    { at: [955, 610], hit: [600, 640], word: "Chest", num: "98", unit: "cm", note: "Let out 2 cm at the side seams." },
    { at: [190, 830], hit: [600, 864], word: "Waist", num: "84", unit: "cm", note: "Take in 3 cm, keep the darts." },
    { at: [965, 1040], hit: [600, 1084], word: "Hip", num: "102", unit: "cm", note: "Leave as it is: room to move." },
    { at: [220, 1180], hit: [600, 1170], word: "Hem", num: "−4", unit: "cm", note: "Drop the hem, the old line pressed out." },
    { at: [560, 1780], hit: [380, 1760], word: "Fit card", num: "✓", unit: "saved", note: "Your measurements stay on file for every alteration.", last: true }
  ];
  var FORM = '<svg class="sps-form" viewBox="0 0 1200 2000" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="M600 1180v460M600 1640l-150 110M600 1640l150 110M600 1640v130" stroke="#1f1d1b" stroke-width="14" stroke-linecap="round" fill="none"/>' +
    '<path d="M560 250h80l8 40c80 10 150 40 190 110 20 60 10 130-10 190-20 70-40 140-60 230 20 90 70 160 80 230 6 60-20 100-60 130H408c-40-30-66-70-60-130 10-70 60-140 80-230-20-90-40-160-60-230-20-60-30-130-10-190 40-70 110-100 190-110z" fill="#efe7da" stroke="#1f1d1b" stroke-width="5" stroke-linejoin="round"/>' +
    '<path d="M600 290v870" stroke="#b5532f" stroke-width="3" stroke-dasharray="10 10" fill="none"/>' +
    '<path d="M560 250c0-30 80-30 80 0" fill="#1f1d1b"/></svg>';
  var fashion = [
    '<div class="sps-head"><p>Second Seam · alterations</p><h1>The <em>fitting.</em></h1><p>Scroll and the tape goes round. Seven numbers, then we know what to change.</p></div>',
    '<section class="sp sps" data-sp>',
    FORM,
    '  <svg class="sp-line sps-tape" viewBox="0 0 1200 2000" preserveAspectRatio="none" aria-hidden="true">',
    '    <defs><mask id="sps-reveal" maskUnits="userSpaceOnUse" x="-100" y="-100" width="1400" height="2200"><path data-sp-line d="' + TAPE + '"/></mask></defs>',
    '    <path class="sps-ghost" d="' + TAPE + '"/>',
    '    <g mask="url(#sps-reveal)"><path class="sps-band" d="' + TAPE + '"/><path class="sps-fill" d="' + TAPE + '"/><path class="sps-ticks" d="' + TAPE + '"/><path class="sps-ticks sps-ticks--10" d="' + TAPE + '"/></g>',
    '  </svg>',
    FIT.map(function (it) {
      return '<div class="sp-layer' + (it.last ? ' sps-last' : '') + '"><div class="sp-block"><span class="sp-word">' + it.word + '</span>' +
        '<span class="sp-icon"><svg viewBox="0 0 90 48"><path d="M3 6h84v36H3z" fill="#e9d27a" stroke="#1f1d1b" stroke-width="2.5"/><path d="M12 6v8M24 6v12M36 6v8M48 6v12M60 6v8M72 6v12" stroke="#1f1d1b" stroke-width="2"/><text x="45" y="38" text-anchor="middle">' + it.num + '</text></svg></span>' +
        '<span class="sp-word sps-unit">' + it.unit + '</span><div class="sp-pill"><p>' + it.note + '</p></div></div></div>';
    }).join("\n"),
    '</section>',
    '<div class="sps-end"><a href="#book">Book the alteration · from £24</a></div>'
  ].join("\n");

  function startFashion(host) {
    var root = host.querySelector("[data-sp]"), line = root.querySelector("[data-sp-line]");
    var sp = ScribblePath.mount(root, { points: placeLayers(root, line, FIT, [1200, 2000]) });
    global.sp = sp;
    return function () { sp.destroy(); };
  }

  global.ScribblePathVariants = [
    { id: "original", label: "Original", concept: "Services list: an orange scribble loops down the page, each service switches on as it passes", business: "Branding & illustration studio",
      html: original, start: function (host) { var s = ScribblePath.mount(host.querySelector("[data-sp]")); global.sp = s; return function () { s.destroy(); }; } },
    { id: "food", label: "Food", concept: "Squeeze the tray: a ketchup bottle rides the line across a tray liner, every food it touches drops on with a price sticker, it ends on the receipt", business: "Patty Club — smash-burger delivery",
      html: food, start: startFood },
    { id: "fashion", label: "Fashion", concept: "The fitting: a tape measure winds round a dress form, each measurement pops out with what gets altered, it ends on the fit card", business: "Second Seam — circular resale & repair",
      html: fashion, start: startFashion }
  ];
})(window);
