/*
 * Scribble Path — concept variants. Same engine (a line is drawn by the scroll, scrubbed with τ .3 s; every item
 * pops with back.out(3.5) when the line reaches it: the object grows from width 0 and pushes its word aside, the
 * note pops .02 later), new forms:
 *   original  services list: an orange marker rides the tip of a scribble that loops down the page and switches on
 *             seven services, each with a real studio object between its two words
 *   food      squeeze the tray: a ketchup bottle rides the tip of the line and squeezes it over a kraft tray liner.
 *             Each food it reaches lands on the paper with its price, and the line ends on the receipt (Patty Club)
 *   fashion   the fitting: a tailor's tape winds round a linen dress form, neck, shoulders, chest, waist, hip and
 *             hem. Each number comes out to the side with what will be altered; the tape runs out on the client's
 *             fit card (Second Seam)
 * Everything that stands for a real thing is a photo (assets/). The ketchup and the tape are pictures too, made from
 * the same path the engine draws (tools/), and uncovered by it.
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
  // the line fraction (in order along the line) that pops each item
  function pointsOf(line, items) { var from = 0; return items.map(function (it) { return from = nearestFraction(line, it.hit[0], it.hit[1], from); }); }

  // Start when every picture and font is in (or after 2.5 s), so nothing pops in late; then the line draws itself up to
  // the scroll position. mount() returns the engine instance.
  function whenReady(host, mount) {
    var sp = null, dead = false, raf = 0;
    host.classList.add("is-loading");
    void host.offsetWidth;                                   // asks for the fonts this version uses
    if (document.fonts) document.fonts.ready.then(function () { if (!dead) host.classList.add("is-type"); });
    var imgs = Array.prototype.map.call(host.querySelectorAll("img"), function (im) { return im.decode ? im.decode().catch(function () {}) : 0; });
    var loaded = document.readyState === "complete" ? 0 : new Promise(function (r) { global.addEventListener("load", r, { once: true }); });
    Promise.race([Promise.all(imgs.concat(loaded, document.fonts ? document.fonts.ready : 0)), new Promise(function (r) { setTimeout(r, 2500); })]).then(function () {
      if (dead) return;
      sp = global.sp = mount();
      raf = requestAnimationFrame(function () { raf = requestAnimationFrame(function () {
        if (global.scrollY < 4 && !matchMedia("(prefers-reduced-motion: reduce)").matches) { sp.seek(0); global.dispatchEvent(new Event("scroll")); }
        host.classList.remove("is-loading", "is-type");
      }); });
    });
    return function () { dead = true; cancelAnimationFrame(raf); host.classList.remove("is-loading", "is-type"); if (sp) sp.destroy(); };
  }

  // the engine's start and end for which the line is drawn up to p while the page is still at the top, and is finished
  // before the page runs out, whatever the window height
  function range(root, p, end) {
    var r = root.getBoundingClientRect(), vh = global.innerHeight, below = document.documentElement.scrollHeight - global.scrollY - r.bottom;
    end = Math.max(end, 1.04 - below / vh);
    return { start: (r.top + global.scrollY + p * (r.height - vh * end)) / (vh * (1 - p)), end: end };
  }

  // A picture that rides the tip of the line. pose(dx, t) → degrees, from the horizontal part of the direction of travel.
  // The shadow is a second picture, turned a little further, so it meets the object only where it touches the page.
  function rider(root, el, pose, shadowTurn) {
    var shadow = el.querySelector(".sp-rider__shadow"), body = el.querySelector(".sp-rider__body"), W = 1, H = 1;
    function size() { W = root.clientWidth; H = root.clientHeight; }
    size(); global.addEventListener("resize", size);
    return {
      place: function (line, L, t) {
        var vb = line.ownerSVGElement.viewBox.baseVal, p = line.getPointAtLength(L * t), a = line.getPointAtLength(Math.max(0, L * t - 16)), b = line.getPointAtLength(Math.min(L, L * t + 16));
        var len = Math.hypot(b.x - a.x, b.y - a.y) || 1, turn = pose((b.x - a.x) / len, t);
        el.style.transform = "translate3d(" + p.x / vb.width * W + "px," + p.y / vb.height * H + "px,0)";
        body.style.transform = "rotate(" + turn + "deg)";
        shadow.style.transform = "rotate(" + (turn + shadowTurn) + "deg)";
      },
      destroy: function () { global.removeEventListener("resize", size); }
    };
  }
  function riderHtml(name, cls) {
    return '<div class="sp-rider ' + cls + '" aria-hidden="true"><img class="sp-rider__shadow" src="assets/' + name + '-shadow.webp" alt=""><img class="sp-rider__body" src="assets/' + name + '.webp" alt=""></div>';
  }

  /* ---------------- ORIGINAL ---------------- */
  var LINE_D = "M1601 15C1241.24 56.6913 1025.14 308.977 1139.71 377.393C1191.45 408.29 1240.74 339.444 1181.39 282.059C1075.45 179.627 937.582 215.243 741.458 298.287C701.638 315.147 622.383 350.59 552.298 410.201C487.298 465.486 487.725 549.018 534.765 563.77C581.804 578.523 632.714 579.634 681.058 587.392C729.731 595.202 767.011 617.17 797.836 657.756C833.766 705.065 838.864 772.034 862.127 825.767C890.491 891.283 966.341 911.2 1033.5 915.638C1130.56 922.052 1195.74 891.215 1286.16 899.069C1347.7 904.414 1457.75 932.208 1466.92 1059.42C1477.81 1210.68 1340.4 1252.99 1221.76 1286.05C1118.2 1314.91 997.775 1397.54 862.127 1334.5C757.468 1285.86 666.411 1293.34 650.401 1384.21C634.391 1475.07 710.968 1532.13 837.283 1542.81C963.598 1553.5 1146.44 1534.93 1181.39 1676C1226.53 1858.21 954.075 1839.5 797.836 1839.5C661.891 1839.5 422.283 1807.72 385.5 1700C340.427 1568 635.939 1584.37 465.5 1917C414.516 2016.5 310 2165.31 15 2165.31";
  var LINE_M = "M542.705 10C465.727 48.981 92.8237 79.5116 92.8237 185.592C92.8237 291.673 352.712 336 346.322 440.868C339.933 545.736 104.278 543.251 92.8237 652.131C79.6013 777.82 353.287 765.564 346.322 898.5C339.358 1031.44 63.9084 911.5 68 1046C72.0916 1180.5 335.245 1170.41 328.309 1279.59C320.5 1402.5 -37.4522 1513.46 -135.704 1545.09";
  // [y, x, word, word, object, width and height of the object in em, note]; the pictures carry a 14 % margin for their shadow
  var SERVICES = [
    ["5.5%", "25%", "Brand", "Naming", "balloon", 3.7, 3.5, "We find the word people remember and the story behind it."],
    ["19.7%", "-17%", "Visual", "System", "swatches", 3.3, 3.24, "Logo, type, colour and rules that hold up on every surface."],
    ["33.8%", "5%", "Web", "Sites", "laptop", 4.5, 3.44, "Fast, accessible websites that feel as good as they look."],
    ["47.9%", "27%", "Illustration", "", "pencil", 2.45, 3.43, "Characters and drawings with a hand you can recognise."],
    ["62%", "-10%", "Motion", "Design", "clapper", 3.2, 3.35, "Logos that move, product films and the small bits in between."],
    ["76.1%", "18%", "Packaging", "Design", "box", 3.8, 3.38, "Boxes, labels and bags that get picked off the shelf first."],
    ["90.2%", "-19%", "Art", "Direction", "camera", 4.5, 2.86, "Shoots and campaigns with one clear point of view."]
  ];
  function lineSvg(cls, vb, d) {
    return '<svg class="sp-line ' + cls + ' sp-line--ghost" viewBox="0 0 ' + vb + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + d + '"/></svg>' +
      '<svg class="sp-line ' + cls + '" viewBox="0 0 ' + vb + '" preserveAspectRatio="none" aria-hidden="true"><path data-sp-line d="' + d + '"/></svg>';
  }
  function object(s, cls, unit) {
    return '<span class="' + cls + '" style="--w:' + s[5] + unit + ';--h:' + s[6] + unit + '"><img src="assets/' + s[4] + '.webp" alt="">' + (s[4] === "laptop" ? '<span class="sp-screen"><img src="assets/site.webp" alt=""></span>' : "") + '</span>';
  }
  var original = [
    '<div class="demo-head"><span>Our services</span><h2>Here is what<br>we do best</h2></div>',
    '<section class="sp" data-sp>',
    lineSvg("sp-line--desktop", "1616 2187", LINE_D),
    lineSvg("sp-line--mobile", "407 1556", LINE_M),
    SERVICES.map(function (s) {
      var note = '<span class="sp-pill">' + s[7] + '</span>';
      return '<div class="sp-layer' + (parseFloat(s[1]) > 15 ? " sp-layer--edge" : "") + '" style="--y:' + s[0] + ';--x:' + s[1] + '"><div class="sp-block"><span class="sp-word">' + s[2] + (s[3] ? "" : note) + '</span>' +
        object(s, "sp-icon", "em") + (s[3] ? '<span class="sp-word">' + s[3] + note + '</span>' : "") + '</div></div>';
    }).join("\n"),
    riderHtml("marker", "sp-marker"),
    '</section>',
    '<div class="demo-end"><div class="demo-end__row" aria-hidden="true">' + SERVICES.map(function (s) { return object(s, "sp-object", "em"); }).join("") + '</div><p>End of services</p></div>'
  ].join("\n");

  function startOriginal(host) {
    var root = host.querySelector("[data-sp]"), pen = rider(root, root.querySelector(".sp-marker"), function (dx, t) {
      return -Math.asin(dx * .82) * 180 / Math.PI * Math.min(1, (1 - t) / .05);              // the felt tip points where it is going; it stands up at the end
    }, 13);
    var off = whenReady(host, function () {
      var at = range(root, .215, .7);
      return ScribblePath.mount(root, { start: at.start, end: at.end, tilt: 3, onRender: function (T, line, L) { pen.place(line, L, Math.max(0, Math.min(1, T))); } });
    });
    return function () { off(); pen.destroy(); };
  }

  /* ---------------- FOOD — squeeze the tray ----------------
   * The liner is 1200 × 2420, seen from above. The ketchup line snakes down it: every food lies on a bend, its name
   * and price in the clear between two runs. hit[] is the point on the line that drops it. */
  var KETCHUP = "M1130 96C960 40 850 150 700 118C540 84 480 74 350 110C210 150 150 220 172 322C196 432 300 498 452 470C610 440 700 540 850 498" +
    "C980 462 1062 540 1040 668C1018 790 930 850 790 834C640 816 560 900 420 862C260 820 150 900 166 1040C182 1170 300 1222 450 1192C600 1162 700 1256 860 1218" +
    "C1000 1186 1060 1270 1036 1394C1010 1520 920 1576 780 1552C630 1526 560 1622 420 1584C260 1540 150 1620 168 1758C186 1884 300 1950 450 1908C590 1870 690 1880 780 1950C812 1976 826 2000 834 2030";
  var FOOD_ITEMS = [
    { at: [292, 318], hit: [172, 322], img: "double", w: 380, h: 311, word: "Double", price: "$10.50", note: "2 patties · 2 cheese" },
    { at: [968, 668], hit: [1040, 668], img: "fries", w: 172, h: 362, word: "Fries", price: "$3.50", note: "crinkle cut, salted twice" },
    { at: [262, 1040], hit: [166, 1040], img: "pickles", w: 262, h: 290, word: "Pickles", price: "$1.00", note: "house dill, extra brine" },
    { at: [946, 1394], hit: [1036, 1394], img: "dip", w: 256, h: 238, word: "Dip", price: "$0.50", note: "club sauce, for the fries" },
    { at: [264, 1752], hit: [168, 1758], img: "shake", w: 212, h: 385, word: "Shake", price: "$4.50", note: "malted vanilla" },
    { at: [850, 2190], hit: [834, 2030], w: 360, h: 500, word: "Total", price: "$20.00", note: "Delivered in 25 min · Pay now", last: true }
  ];
  var RECEIPT = '<span class="spf-receipt"><b>Patty Club</b><small>Order 0412 · tray 7</small>' + FOOD_ITEMS.slice(0, 5).map(function (it) { return '<i>' + it.word + '<u>' + it.price.slice(1) + '</u></i>'; }).join("") + '<i class="spf-sum">Total<u>$20.00</u></i><small>Thank you. Eat it hot.</small></span>';
  var food = [
    '<div class="spf-head"><b>Patty Club</b><h1>Squeeze<br>your tray.</h1><p>Scroll and the ketchup goes down. Everything it touches lands on your order.</p></div>',
    '<section class="sp spf" data-sp>',
    '  <img class="spf-liner" src="assets/liner.webp" alt="">',
    '  <svg class="sp-line spf-line" viewBox="0 0 1200 2420" aria-hidden="true"><defs><pattern id="spf-ketchup" width="1200" height="2420" patternUnits="userSpaceOnUse"><image href="assets/ketchup.webp" width="1200" height="2420"/></pattern></defs>',
    '    <path data-sp-line d="' + KETCHUP + '"/><path class="spf-squeeze" d="' + KETCHUP + '"/></svg>',
    '  <img class="spf-preload" src="assets/ketchup.webp" alt="">',
    FOOD_ITEMS.map(function (it) {
      return '<div class="sp-layer' + (it.at[0] > 600 ? " spf-right" : "") + (it.last ? " spf-last" : "") + '" style="--px:' + it.at[0] + ';--py:' + it.at[1] + ';--w:' + it.w + ';--h:' + it.h + '"><div class="sp-block">' +
        '<span class="sp-icon">' + (it.last ? RECEIPT : '<img src="assets/' + it.img + '.webp" alt="">') + '</span>' +
        '<div class="spf-text"><span class="sp-word">' + it.word + '</span><div class="sp-pill"><b>' + it.price + '</b><p>' + it.note + '</p></div></div></div></div>';
    }).join("\n"),
    riderHtml("bottle", "spf-bottle"),
    '</section>',
    '<section class="spf-end"><img src="assets/end-booth.webp" width="2200" height="1244" alt="The order on a steel tray in a red diner booth: double smash, fries, pickles, dip and a shake"><div><h2>That’s your<br>tray, table 7.</h2><p>Five things, still hot. Pay here and stay in your seat.</p><a href="#pay">Pay $20.00</a></div></section>'
  ].join("\n");

  function startFood(host) {
    var root = host.querySelector("[data-sp]"), line = root.querySelector("[data-sp-line]"), squeeze = root.querySelector(".spf-squeeze"), L = line.getTotalLength();
    var el = root.querySelector(".spf-bottle"), bottle = rider(root, el, function (dx) { return 180 - dx * 30; }, 14);     // it leans against the direction it moves in
    squeeze.style.strokeDasharray = L + " " + (L + 100);
    var off = whenReady(host, function () {
      var at = range(root, .087, .8);
      return ScribblePath.mount(root, {
        points: [0].concat(pointsOf(line, FOOD_ITEMS).slice(1)), step: .07,                     // the burger is there from the first squeeze
        start: at.start, end: at.end, tilt: 0,
        onRender: function (T) {
          var t = Math.max(0, Math.min(1, T));
          squeeze.style.strokeDashoffset = L * (1 - t) + 24;                         // the round end of the uncovered part sits under the nozzle
          bottle.place(line, L, t);
          el.style.opacity = Math.max(0, Math.min(1, (1.03 - T) / .03));              // empty: it leaves when the receipt is down
        }
      });
    });
    return function () { off(); bottle.destroy(); };
  }

  /* ---------------- FASHION — the fitting ----------------
   * 1200 × 2400. TAPE is printed by tools/tape.mjs together with the two tape pictures: its loose end hangs over the left
   * shoulder, it goes round the form six times (each front from right to left, then hidden behind it) and runs out to the fit card.
   * "+" pieces lie on the front and each has its own mask line, "-" pieces are hidden, the tip just travels there. */
  var TAPE = [
    "+M462 742L465 715L466 689L467 663L468 636L468 610L468 584L469 557L469 531L469 504L470 478L471 451L473 425L475 398L478 372L482 345L487 319L492 294L499 268L502 258",
    "-M502 258L528 258L555 261L581 264L608 270L634 277L659 285L677 291",
    "+M677 291L655 297L629 299L603 300L576 300L550 299L524 296L510 292",
    "-M510 292L534 301L559 311L585 320L611 329L635 338L661 347L686 355L711 364L737 373L762 382L787 391L813 400L839 410L863 419L874 423",
    "+M874 423L849 429L822 431L796 433L768 434L741 435L714 436L688 436L660 437L632 437L606 437L579 437L553 437L527 437L499 437L473 436L445 435L418 434L392 433L365 432L339 429L313 425L311 423",
    "-M311 423L335 433L360 442L386 452L412 461L438 470L465 479L490 488L515 497L542 506L568 515L595 524L621 533L647 542L672 550L698 559L724 568L750 578L775 587L800 596L820 605",
    "+M820 605L797 614L771 617L745 620L718 622L691 623L664 624L638 625L611 625L584 625L557 625L531 625L503 624L477 623L450 621L423 619L397 616L371 611L359 605",
    "-M359 605L382 618L405 631L429 643L452 655L476 667L501 680L525 692L549 704L574 716L598 729L622 741L647 753L671 766L694 778L718 790L741 803L752 810",
    "+M752 810L729 820L703 824L676 826L649 828L623 829L596 829L570 829L543 828L516 827L490 825L464 822L438 816L431 810",
    "-M431 810L452 826L473 842L495 858L517 873L539 889L561 904L583 919L607 935L628 950L650 964L672 979L695 995L718 1010L740 1025L762 1041L784 1056L805 1072L827 1088L848 1104L848 1104",
    "+M848 1104L824 1115L798 1119L772 1122L744 1125L717 1126L690 1128L664 1129L636 1129L608 1130L582 1130L554 1129L527 1129L500 1128L473 1127L445 1125L419 1123L393 1120L366 1116L341 1109L337 1104",
    "-M337 1104L360 1117L383 1128L408 1140L433 1152L458 1164L483 1176L507 1187L531 1198L557 1209L582 1221L607 1232L632 1244L657 1255L681 1266L705 1277L730 1289L755 1301L779 1313L802 1324L822 1335",
    "+M822 1335L798 1342L771 1345L745 1347L719 1349L692 1350L666 1350L640 1351L613 1351L586 1351L558 1351L532 1351L504 1350L477 1349L451 1348L424 1346L396 1344L370 1344L344 1346L319 1352L294 1360L271 1372L249 1387L230 1406L213 1427L200 1449L190 1474L182 1500L177 1525L174 1551L174 1578L176 1605L180 1631L186 1657L194 1682L205 1706L218 1729L233 1751L251 1771L272 1788L296 1802L321 1811L347 1816L373 1817L400 1817L426 1815L453 1811L480 1807L506 1803L534 1799L560 1796L586 1793L613 1792L640 1791L667 1792L694 1796L720 1800L746 1807L760 1812"];
  var FIT = [
    { y: 291, side: "l", lead: 218, hit: [600, 300], word: "Neck", num: "39", unit: "cm", note: "Collar stays. It fits." },
    { y: 423, side: "r", lead: 26, hit: [600, 437], word: "Shoulder", num: "46", unit: "cm", note: "Ease the back seam by 1 cm." },
    { y: 605, side: "l", lead: 50, hit: [600, 627], word: "Chest", num: "98", unit: "cm", note: "Let out 2 cm at the side seams." },
    { y: 810, side: "r", lead: 146, hit: [600, 830], word: "Waist", num: "84", unit: "cm", note: "Take in 3 cm, keep the darts." },
    { y: 1104, side: "l", lead: 34, hit: [600, 1130], word: "Hip", num: "102", unit: "cm", note: "Leave as it is: room to move." },
    { y: 1335, side: "r", lead: 76, hit: [600, 1351], word: "Hem", num: "−4", unit: "cm", note: "Drop the hem, the old line pressed out." }
  ];
  var CARD = { hit: [760, 1812], word: "Fit card", note: "Saved. Your measurements stay on file for every alteration." };
  var fashion = [
    '<div class="sps-head"><p>Second Seam · alterations</p><p>Scroll and the tape goes round. Six numbers, then we know what to change.</p><h1>The <em>fitting.</em></h1></div>',
    '<section class="sp sps" data-sp>',
    '  <img class="sps-form" src="assets/form.webp" alt="Linen dress form on a turned wooden stand">',
    '  <svg class="sp-line sps-tape" viewBox="0 0 1200 2400" aria-hidden="true">',
    '    <defs>' + ["end", "tape"].map(function (id, k) {
      return '<mask id="sps-' + id + '" maskUnits="userSpaceOnUse" x="-100" y="-100" width="1500" height="2600">' + TAPE.map(function (d, i) { return d[0] === "+" && (i === 0) === (k === 0) ? '<path data-i="' + i + '" d="' + d.slice(1) + '"/>' : ""; }).join("") + '</mask>';
    }).join("") + '</defs>',
    '    <path data-sp-line d="' + TAPE.map(function (d, i) { return i ? d.slice(1).replace("M", "L") : d.slice(1); }).join("") + '"/>',
    '    <image href="assets/tape-end.webp" width="1200" height="2400" mask="url(#sps-end)"/><image href="assets/tape.webp" width="1200" height="2400" mask="url(#sps-tape)"/>',
    '  </svg>',
    '  <img class="spf-preload" src="assets/tape-end.webp" alt=""><img class="spf-preload" src="assets/tape.webp" alt="">',
    FIT.map(function (it) {
      return '<div class="sp-layer sps-' + it.side + '" style="--py:' + it.y + ';--lead:' + it.lead + '"><div class="sp-block"><span class="sp-word">' + it.word + '</span>' +
        '<div class="sps-row"><span class="sp-icon">' + it.num + '</span><span class="sps-unit">' + it.unit + '</span></div><div class="sp-pill"><p>' + it.note + '</p></div></div></div>';
    }).join("\n"),
    '<div class="sp-layer sps-last"><div class="sp-block"><span class="sp-icon"><span class="sps-card"><b>' + CARD.word + '</b><small>Client 0212 · measured today</small>' + FIT.map(function (it) { return '<i>' + it.word + '<u>' + it.num + ' cm</u></i>'; }).join("") + '</span></span>' +
      '<div class="sp-pill"><p>' + CARD.note + '</p></div></div></div>',
    '</section>',
    '<section class="sps-end"><img src="assets/end-hem.webp" width="2200" height="1244" alt="A tailor kneels to pin the hem of a houndstooth coat"><div><h2>Pinned today,<br><em>worn on Friday.</em></h2><p>We keep your numbers on file, so the next coat only needs one visit.</p><a href="#book">Book the alteration · from £24</a></div></section>'
  ].join("\n");

  function startFashion(host) {
    var root = host.querySelector("[data-sp]"), line = root.querySelector("[data-sp-line]");
    var at = 0, pieces = TAPE.map(function (d, i) {
      var el = root.querySelector('mask [data-i="' + i + '"]'), len, p = el;
      if (!p) { p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", d.slice(1)); }
      len = p.getTotalLength();
      if (el) el.style.strokeDasharray = len + " " + (len + 10);
      return { el: el, from: (at += len) - len, len: len, last: -1 };
    }).filter(function (p) { return p.el; });
    function uncover(T, line, L) {
      var d = Math.max(0, Math.min(1, T)) * L;
      pieces.forEach(function (p) { var v = p.len - Math.max(0, Math.min(p.len, d - p.from)); if (v !== p.last) p.el.style.strokeDashoffset = p.last = v; });
    }
    return whenReady(host, function () {
      var r = range(root, .2, .75);
      return ScribblePath.mount(root, { onRender: uncover, points: pointsOf(line, FIT.concat(CARD)), start: r.start, end: r.end, tilt: 0 });
    });
  }

  global.ScribblePathVariants = [
    { id: "original", label: "Original", concept: "Services list: a marker draws an orange scribble down the page, each service switches on as it passes", business: "Branding & illustration studio",
      html: original, start: startOriginal },
    { id: "food", label: "Food", concept: "Squeeze the tray: a ketchup bottle rides the line across a kraft tray liner, every food it touches lands with its price, it ends on the receipt", business: "Patty Club — smash-burger delivery",
      html: food, start: startFood },
    { id: "fashion", label: "Fashion", concept: "The fitting: a tape measure winds round a dress form, each measurement comes out with what gets altered, it ends on the fit card", business: "Second Seam — circular resale & repair",
      html: fashion, start: startFashion }
  ];
})(window);
