/*
 * Flight Path — concept variants. Same engine (an object rides an SVG path by scroll, nose on the tangent,
 * items pop with back.out when it passes them, popped items can be thrown and spring back), new forms:
 *   original  travel postcards: a sticker plane loops over a big headline, city photo cards pop up
 *   food      track your order: a top-down scooter drives right-angled streets on a neighbourhood map from
 *             the kitchen to your door; the route behind it turns solid, order-status bubbles pop at each
 *             corner, a fixed ETA chip counts down and the ride ends at your door (Patty Club)
 *   fashion   follow the seam: a needle sews around the pieces of a shirt pattern; the thread is laid behind
 *             it as a running stitch, tailor's notes pin themselves on as it passes and it ends by stitching
 *             the woven label on (Second Seam)
 *
 * window.FlightPathVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  /* ---------------- ORIGINAL ---------------- */
  var PLANE = '<svg viewBox="0 0 200 200"><g stroke-linejoin="round" stroke-linecap="round"><g stroke="#fff" stroke-width="14" fill="#fff"><path d="M100 10c9 0 14 12 14 30v38l70 34v16l-70-18v40l20 14v12l-34-8-34 8v-12l20-14v-40l-70 18v-16l70-34V40c0-18 5-30 14-30z"/></g><path d="M100 10c9 0 14 12 14 30v38l70 34v16l-70-18v40l20 14v12l-34-8-34 8v-12l20-14v-40l-70 18v-16l70-34V40c0-18 5-30 14-30z" fill="#fff8ec" stroke="#c4232b" stroke-width="3.5"/><path d="M100 18v152" stroke="#c4232b" stroke-width="2" opacity=".45"/><path d="M92 30h16M93 36h14" stroke="#c4232b" stroke-width="2.5"/><g fill="#c4232b"><circle cx="54" cy="112" r="5"/><circle cx="146" cy="112" r="5"/><circle cx="72" cy="104" r="4"/><circle cx="128" cy="104" r="4"/></g><path d="M40 120l18-5M142 115l18 5" stroke="#c4232b" stroke-width="2.5"/><path d="M96 60h8M96 70h8M96 80h8M96 90h8" stroke="#c4232b" stroke-width="2" opacity=".6"/></g></svg>';
  function pc(side, pos, label, img, alt) {
    return '<div class="fp-card fp-card--' + side + '" data-fp-card style="' + pos + '"><p class="fp-label">' + label + '”</p><div class="fp-photo"><img src="assets/' + img + '" alt="' + alt + '"></div></div>';
  }
  var original = [
    '<div class="demo-top">Scroll to take off</div>',
    '<section class="fp" data-fp>',
    '  <div class="fp-plane" data-fp-plane aria-hidden="true">' + PLANE + '</div>',
    '  <div class="fp-track" data-fp-track>',
    '    <svg class="fp-route" data-fp-route viewBox="0 0 1728 2176" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="M500 -139C557 -139 1550.43 364.378 1610.6 653.93C1745.6 1303.59 -160.566 551.165 -11.7069 1197.36C117.259 1757.21 1470.1 925.826 1474.12 1502.33C1478.15 2080.14 63.7084 1375.34 -11.707 1896.78C-107.419 2558.55 1928.5 2042.5 1928.5 2042.5"/></svg>',
    '    <div class="fp-copy"><p class="fp-kicker">Ships worldwide</p><h2 class="fp-title">Coffee that<br>travels well</h2><p class="fp-text">Roasted on Monday, sealed on Tuesday, in your cup by the weekend. Every bag flies with a postcard from where it has been.</p></div>',
    pc("r", "right:5vw;top:50vw", "Oslo", "oslo.webp", "Oslo harbour with a ferry at golden hour"),
    pc("l", "left:35vw;top:64vw", "Lisbon", "lisbon.webp", "Yellow tram on a steep tiled street in Lisbon"),
    pc("r", "right:20vw;top:80vw", "Mexico City", "mexico.webp", "Jacaranda trees and papel picado over a Mexico City street"),
    pc("l", "left:15vw;top:105vw", "Seoul", "seoul.webp", "Hanok rooftops below the Seoul skyline"),
    pc("r", "right:14vw;top:130vw", "Cape Town", "capetown.webp", "Colourful Bo-Kaap houses below Table Mountain"),
    '  </div>',
    '</section>',
    '<div class="demo-end"></div>'
  ].join("\n");

  /* ---------------- shared: build a stops layout from path points ----------------
   * Each stop names a point; its threshold is the path fraction nearest to that point, and the card is placed
   * there in % of the viewBox (the track has the viewBox's aspect ratio, so % maps 1:1). */
  function nearestFraction(path, x, y) {
    var L = path.getTotalLength(), best = 0, bd = Infinity;
    for (var i = 0; i <= 600; i++) {
      var q = path.getPointAtLength(L * i / 600), d = (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y);
      if (d < bd) { bd = d; best = i / 600; }
    }
    return best;
  }
  function roundedPath(pts, r) {                                 // polyline with rounded corners (streets)
    var d = "M" + pts[0][0] + " " + pts[0][1];
    for (var i = 1; i < pts.length - 1; i++) {
      var p = pts[i], a = pts[i - 1], b = pts[i + 1];
      var ux = Math.sign(p[0] - a[0]), uy = Math.sign(p[1] - a[1]), vx = Math.sign(b[0] - p[0]), vy = Math.sign(b[1] - p[1]);
      d += "L" + (p[0] - ux * r) + " " + (p[1] - uy * r) + "Q" + p[0] + " " + p[1] + " " + (p[0] + vx * r) + " " + (p[1] + vy * r);
    }
    var z = pts[pts.length - 1];
    return d + "L" + z[0] + " " + z[1];
  }
  function layoutStops(root, path, stops, vb) {
    var cards = root.querySelectorAll("[data-fp-card]");
    return stops.map(function (s, i) {
      cards[i].style.left = (s.at[0] + (s.dx || 0)) / vb[0] * 100 + "%";
      cards[i].style.top = (s.at[1] + (s.dy || 0)) / vb[1] * 100 + "%";
      return Math.max(0.01, nearestFraction(path, s.at[0], s.at[1]) - 0.015);  // pop just before the rider arrives
    });
  }

  /* ---------------- FOOD — track your order ---------------- */
  var XS = [90, 330, 570, 810, 1050], YS = [180, 620, 1100, 1500, 1850];
  var ROUTE = [[90, 180], [1050, 180], [1050, 620], [330, 620], [330, 1100], [810, 1100], [810, 1500], [90, 1500], [90, 1850], [960, 1850]];
  var FOOD_STOPS = [
    { at: [90, 180], dx: 40, dy: 50, time: "18:02", text: "Smashed on the grill", eta: 17 },
    { at: [1050, 620], dx: -330, dy: -190, time: "18:05", text: "Boxed &amp; sealed", eta: 14 },
    { at: [330, 1100], dx: 40, dy: -180, time: "18:08", text: "Dani picked it up", eta: 11 },
    { at: [810, 1500], dx: -400, dy: -300, time: "18:13", text: "Shortcut through the park", eta: 6 },
    { at: [960, 1850], dx: -330, dy: -210, time: "18:19", text: "At your door. Ding dong!", eta: 0, last: true }
  ];
  function mapSvg() {
    var blocks = "", parkI = 6;
    for (var j = 0; j < YS.length - 1; j++) for (var i = 0; i < XS.length - 1; i++) {
      var x = XS[i] + 34, y = YS[j] + 34, w = XS[i + 1] - XS[i] - 68, h = YS[j + 1] - YS[j] - 68, k = j * 4 + i;
      if (k === parkI) {
        blocks += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="26" fill="#bcd59a"/>';
        for (var t = 0; t < 7; t++) blocks += '<circle cx="' + (x + 30 + (t * 53) % (w - 50)) + '" cy="' + (y + 40 + (t * 97) % (h - 70)) + '" r="22" fill="#8fb36a"/>';
      } else {
        blocks += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="26" fill="#f6dfb9"/>';
        for (var b = 0; b < 3; b++) blocks += '<rect x="' + (x + 22 + b * (w - 44) / 3) + '" y="' + (y + 22) + '" width="' + ((w - 44) / 3 - 14) + '" height="' + Math.min(110, h - 44) + '" rx="8" fill="#efcf9c"/>';
      }
    }
    // the kitchen (start) and the house (end)
    return '<svg class="fpf-map" viewBox="0 0 1200 2000" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' + blocks +
      '<g transform="translate(120 70)"><rect width="220" height="76" rx="14" fill="#d7261e"/><text x="110" y="50" text-anchor="middle" font-family="Archivo Black, sans-serif" font-size="30" fill="#fff3df">PATTY CLUB</text></g>' +
      '<g transform="translate(1000 1770)"><path d="M0 50 60 0l60 50v70H0z" fill="#1d1410"/><rect x="45" y="70" width="30" height="50" fill="#f2b705"/></g></svg>';
  }
  var SCOOTER = '<svg viewBox="0 0 120 200"><g stroke="#1d1410" stroke-width="5" stroke-linejoin="round"><rect x="44" y="8" width="32" height="40" rx="10" fill="#1d1410"/><rect x="44" y="152" width="32" height="40" rx="10" fill="#1d1410"/>' +
    '<path d="M38 50h44l8 96H30z" fill="#d7261e"/><rect x="22" y="104" width="76" height="62" rx="10" fill="#f2b705"/><path d="M8 52h104" stroke-width="9" stroke-linecap="round"/>' +
    '<circle cx="60" cy="84" r="20" fill="#fff3df"/><text x="60" y="144" text-anchor="middle" font-family="Archivo Black, sans-serif" font-size="20" stroke="none" fill="#1d1410">PC</text></g></svg>';
  var FOOD_D = roundedPath(ROUTE, 70);
  var food = [
    '<div class="fpf-intro"><b>Patty Club</b><h1>Your order<br>is moving</h1><p>Scroll to follow it from the grill to your door.</p></div>',
    '<section class="fp fpf" data-fp>',
    '  <p class="fpf-eta" aria-live="polite">ETA <b>17</b> min</p>',
    '  <div class="fp-plane fpf-scooter" data-fp-plane aria-hidden="true">' + SCOOTER + '</div>',
    '  <div class="fp-track" data-fp-track>',
    mapSvg(),
    '    <svg class="fp-route" data-fp-route viewBox="0 0 1200 2000" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="' + FOOD_D + '"/><path class="fpf-done" d="' + FOOD_D + '"/></svg>',
    FOOD_STOPS.map(function (s) {
      return '<div class="fp-card fpf-stop' + (s.last ? " fpf-stop--door" : "") + '" data-fp-card><time>' + s.time + '</time><p>' + s.text + '</p></div>';
    }).join("\n"),
    '  </div>',
    '</section>',
    '<div class="fpf-end"><p>Delivered in 17 minutes. Still hot.</p><a href="#">Order again</a></div>'
  ].join("\n");

  function startFood(host) {
    var root = host.querySelector("[data-fp]"), path = root.querySelector(".fp-route path"), done = root.querySelector(".fpf-done");
    var eta = root.querySelector(".fpf-eta"), etaB = eta.querySelector("b"), L = path.getTotalLength(), shownEta = -1;
    var th = layoutStops(root, path, FOOD_STOPS, [1200, 2000]);
    done.style.strokeDasharray = L + " " + L;
    var fp = FlightPath.mount(root, {
      thresholds: th, autoRotate: 90, start: -0.25, end: 0.8,
      onProgress: function (p) {
        done.style.strokeDashoffset = L * (1 - p);                       // the road behind the scooter turns solid
        var m = Math.round(17 * (1 - p));
        if (m !== shownEta) { shownEta = m; etaB.textContent = m; }
        eta.classList.toggle("is-on", p > 0 && p < 0.995);
        eta.classList.toggle("is-done", p >= 0.995);           // the scroll lerp only approaches 1
      }
    });
    global.fp = fp;
    return function () { fp.destroy(); };
  }

  /* ---------------- FASHION — follow the seam ---------------- */
  var SEAM_D = "M240 210C300 300 420 300 470 200L820 140C790 300 840 420 960 470L1000 1020C760 1080 420 1080 200 1020" +
    "C150 1100 150 1200 260 1260C400 1160 640 1160 780 1260L960 1620L140 1620C60 1700 120 1790 260 1800C500 1760 760 1760 980 1840";
  var SEAM_STOPS = [
    { at: [820, 140], dx: -300, dy: -40, k: "Shoulder", text: "Re-set 2 cm, it slipped" },
    { at: [1000, 1020], dx: -400, dy: -260, k: "Side seam", text: "Let out 1.5 cm for owner no. 2" },
    { at: [200, 1020], dx: 40, dy: 70, k: "Hem", text: "Let down 3 cm, press flat" },
    { at: [780, 1260], dx: -60, dy: 70, k: "Sleeve", text: "Darn the left elbow" },
    { at: [960, 1620], dx: -330, dy: -160, k: "Cuff", text: "New buttons from the jar" },
    { at: [980, 1840], dx: -290, dy: -170, k: "Label", text: "Second Seam · re-made 12.2026 · owner no. 2", last: true }
  ];
  function patternSvg() {
    return '<svg class="fpx-sheet" viewBox="0 0 1200 2000" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
      '<g fill="#efe7d6" stroke="#1f1d1b" stroke-width="3">' +
      '<path d="M240 210C300 300 420 300 470 200L820 140C790 300 840 420 960 470L1000 1020C760 1080 420 1080 200 1020L240 210z"/>' +
      '<path d="M260 1260C400 1160 640 1160 780 1260L960 1620H140z"/>' +
      '<path d="M260 1800C500 1760 760 1760 980 1840L960 1900C760 1830 500 1830 280 1870z"/></g>' +
      '<g fill="none" stroke="#b5532f" stroke-width="3"><path d="M600 420v480M585 440l15-24 15 24M585 880l15 24 15-24"/><path d="M540 1300v260M525 1320l15-24 15 24M525 1540l15 24 15-24"/></g>' +
      '<g font-family="IBM Plex Mono, monospace" font-size="30" fill="#1f1d1b" letter-spacing="2"><text x="380" y="700">FRONT · CUT 2</text><text x="380" y="740" font-size="22" fill="#6b655d">SIZE M · GRAIN ↕</text>' +
      '<text x="370" y="1460">SLEEVE · CUT 2</text><text x="470" y="1846" font-size="22">COLLAR · CUT 1</text></g>' +
      '<g fill="#1f1d1b"><path d="M640 168l10 22 10-22zM952 440l22 2-14 18zM570 1196l10 22 10-22z"/></g></svg>';
  }
  var NEEDLE = '<svg viewBox="0 0 60 240"><path d="M30 4c6 0 9 6 9 14v170l-9 48-9-48V18c0-8 3-14 9-14z" fill="#d9dcdf" stroke="#1f1d1b" stroke-width="3"/><ellipse cx="30" cy="30" rx="4" ry="12" fill="#e4dccd" stroke="#1f1d1b" stroke-width="2"/><path d="M30 30C10 50 6 90 26 120" stroke="#b5532f" stroke-width="4" fill="none" stroke-linecap="round"/></svg>';
  var fashion = [
    '<div class="fpx-intro"><p>Second Seam · alterations</p><h1>Follow<br><em>the seam.</em></h1></div>',
    '<section class="fp fpx" data-fp>',
    '  <div class="fp-plane fpx-needle" data-fp-plane aria-hidden="true">' + NEEDLE + '</div>',
    '  <div class="fp-track" data-fp-track>',
    patternSvg(),
    '    <svg class="fp-route" data-fp-route viewBox="0 0 1200 2000" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="' + SEAM_D + '"/><path class="fpx-thread" d="' + SEAM_D + '"/></svg>',
    SEAM_STOPS.map(function (s) {
      return s.last
        ? '<div class="fp-card fpx-label" data-fp-card><b>Second Seam</b><span>Re-made 12.2026 · owner no. 2</span></div>'
        : '<div class="fp-card fpx-note" data-fp-card><i class="fpx-pin" aria-hidden="true"></i><b>' + s.k + '</b><p>' + s.text + '</p></div>';
    }).join("\n"),
    '  </div>',
    '</section>',
    '<div class="fpx-end"><p>Five fixes, one label. Back on the rail on Friday.</p></div>'
  ].join("\n");

  function startFashion(host) {
    var root = host.querySelector("[data-fp]"), path = root.querySelector(".fp-route path"), thread = root.querySelector(".fpx-thread");
    var L = path.getTotalLength();
    var th = layoutStops(root, path, SEAM_STOPS, [1200, 2000]);
    // the thread is a running stitch, so reveal it with a mask-like clip: dash pattern is fixed, the drawn part grows
    var clip = root.querySelector(".fp-route");
    var ns = "http://www.w3.org/2000/svg", defs = document.createElementNS(ns, "defs"), mask = document.createElementNS(ns, "mask"), mp = document.createElementNS(ns, "path");
    mask.id = "fpx-sewn"; mask.setAttribute("maskUnits", "userSpaceOnUse"); mask.setAttribute("x", "-100"); mask.setAttribute("y", "-100"); mask.setAttribute("width", "1400"); mask.setAttribute("height", "2200");
    mp.setAttribute("d", SEAM_D); mp.setAttribute("fill", "none"); mp.setAttribute("stroke", "#fff"); mp.setAttribute("stroke-width", "30");
    mp.style.cssText = "stroke:#fff;stroke-opacity:1;stroke-width:30;stroke-dasharray:" + L + " " + L;   // inline: beats the .fp-route path rules
    mask.appendChild(mp); defs.appendChild(mask); clip.appendChild(defs);                          // after the route path: the engine rides the first <path>
    thread.setAttribute("mask", "url(#fpx-sewn)");
    var fp = FlightPath.mount(root, {
      thresholds: th, autoRotate: -90, start: -0.25, end: 0.8,     // the needle is drawn tip-down: −90 puts the tip on the direction of travel
      onProgress: function (p) { mp.style.strokeDashoffset = L * (1 - p); }
    });
    global.fp = fp;
    return function () { fp.destroy(); };
  }

  global.FlightPathVariants = [
    { id: "original", label: "Original", concept: "Travel postcards: a sticker plane loops the page, city cards pop as it passes", business: "Coffee roaster — ships worldwide",
      html: original, start: function (host) { var f = FlightPath.mount(host.querySelector("[data-fp]")); global.fp = f; return function () { f.destroy(); }; } },
    { id: "food", label: "Food", concept: "Track your order: a scooter drives the street map, status bubbles pop at corners, the ETA counts to your door", business: "Patty Club — smash-burger delivery",
      html: food, start: startFood },
    { id: "fashion", label: "Fashion", concept: "Follow the seam: a needle sews round a shirt pattern, the thread lays behind it, notes pin on, the label is stitched last", business: "Second Seam — circular resale & repair",
      html: fashion, start: startFashion }
  ];
})(window);
