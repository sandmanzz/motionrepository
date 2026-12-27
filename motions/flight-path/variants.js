/*
 * Flight Path — concept variants. Same engine (an object rides an SVG path by scroll, nose on the tangent,
 * items pop with back.out when it passes them, popped items can be thrown and spring back), new forms:
 *   original  travel postcards: a plane, seen from above with its shadow on the ground, loops over a sheet of brown
 *             coffee paper past a big headline and two pouches of beans; city postcards pop up; it ends on three pouches
 *   food      track your order: a scooter seen from above drives the real streets of an aerial photo at dusk, from the red
 *             roof of the kitchen, through the park, to the yellow roof that is your door; the route behind it lights up,
 *             a photo of every step pops at its corner, a fixed ETA chip counts down (Patty Club)
 *   fashion   follow the seam: on a charcoal wool table a real needle sews round the linen pieces of a shirt; the thread
 *             is laid behind it as a running stitch, tailor's notes land as it passes, the woven label is stitched on
 *             last and the finished shirt hangs at the end (Second Seam)
 * Everything that stands for a real thing is a photo or is made from one (assets/, tools/).
 *
 * window.FlightPathVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  // Start when every picture and font is in (or after 2.5 s), so nothing pops in late; then the rider travels from the
  // start of the route to the scroll position. mount() returns the engine instance.
  function whenReady(host, mount) {
    var fp = null, dead = false, raf = 0;
    host.classList.add("is-loading");
    void host.offsetWidth;                                   // asks for the fonts this version uses
    if (document.fonts) document.fonts.ready.then(function () { if (!dead) host.classList.add("is-type"); });
    var imgs = Array.prototype.map.call(host.querySelectorAll("img"), function (im) { return im.decode ? im.decode().catch(function () {}) : 0; });
    var loaded = document.readyState === "complete" ? 0 : new Promise(function (r) { global.addEventListener("load", r, { once: true }); });
    Promise.race([Promise.all(imgs.concat(loaded, document.fonts ? document.fonts.ready : 0)), new Promise(function (r) { setTimeout(r, 2500); })]).then(function () {
      if (dead) return;
      fp = global.fp = mount();
      raf = requestAnimationFrame(function () { raf = requestAnimationFrame(function () {
        if (global.scrollY < 4 && !matchMedia("(prefers-reduced-motion: reduce)").matches) { fp.seek(0); global.dispatchEvent(new Event("scroll")); }
        host.classList.remove("is-loading", "is-type");
      }); });
    });
    return function () { dead = true; cancelAnimationFrame(raf); host.classList.remove("is-loading", "is-type"); if (fp) fp.destroy(); };
  }

  // the engine's start and end for which the ride stands at p while the page is still at the top, and is over before the
  // page runs out, whatever the window height
  function range(root, p, end) {
    var r = root.querySelector("[data-fp-track]").getBoundingClientRect(), T = r.top + global.scrollY, last = document.documentElement.scrollHeight - global.innerHeight;
    end = Math.min(end, (last - T) / r.height - 0.02);
    return { start: (-p * (T + end * r.height) / (1 - p) - T) / r.height, end: end };
  }

  // the rider: a photo and its cast shadow. The shadow turns with it but always falls to the lower right
  function riderHtml(name, cls) {
    return '<div class="fp-plane ' + cls + '" data-fp-plane aria-hidden="true"><img class="fp-shadow" src="assets/' + name + '-shadow.webp" alt=""><img class="fp-rider" src="assets/' + name + '.webp" alt=""></div>';
  }
  function shadowOf(root, x, y) {                                 // offset in % of the shadow's own size
    var el = root.querySelector(".fp-shadow");
    return function (angle) {
      var a = -angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      el.style.transform = "translate(-50%,-50%) translate(" + (x * c - y * s).toFixed(2) + "em," + (x * s + y * c).toFixed(2) + "em)";
    };
  }

  /* ---------------- ORIGINAL ---------------- */
  function pc(label, note, img, alt) {
    return '<div class="fp-card fp-postcard fp-postcard--' + img.replace(".webp", "") + '" data-fp-card><div class="fp-photo"><img src="assets/' + img + '" alt="' + alt + '"></div><p class="fp-label">' + label + '<small>' + note + '</small></p></div>';
  }
  function pouch(name) { return '<img src="assets/pouch-' + name.toLowerCase() + '.webp" alt="Coffee pouch labelled ' + name + '">'; }
  var original = [
    '<section class="fp" data-fp>',
    riderHtml("plane-top", ""),
    '  <div class="fp-track" data-fp-track>',
    '    <svg class="fp-route" data-fp-route viewBox="0 0 1728 2176" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fp-fade" gradientUnits="userSpaceOnUse" x1="0" y1="250" x2="0" y2="400"><stop stop-color="#f7ead6" stop-opacity="0"/><stop offset="1" stop-color="#f7ead6" stop-opacity=".6"/></linearGradient></defs><path stroke="url(#fp-fade)" d="M500 -139C557 -139 1550.43 364.378 1610.6 653.93C1745.6 1303.59 -160.566 551.165 -11.7069 1197.36C117.259 1757.21 1470.1 925.826 1474.12 1502.33C1478.15 2080.14 63.7084 1375.34 -11.707 1896.78C-107.419 2558.55 1928.5 2042.5 1928.5 2042.5"/></svg>',
    '    <div class="fp-copy"><p class="fp-kicker">Ships worldwide</p><h2 class="fp-title">Coffee that<br>travels well</h2><p class="fp-text">Roasted on Monday, sealed on Tuesday, in your cup by the weekend. Every bag flies with a postcard from where it has been.</p></div>',
    '<div class="fp-pouches">' + pouch("Tolima") + pouch("Huila") + '</div>',
    pc("Oslo", "59.9° N", "oslo.webp", "Oslo harbour with a ferry at golden hour"),
    pc("Lisbon", "38.7° N", "lisbon.webp", "Yellow tram on a steep tiled street in Lisbon"),
    pc("Mexico City", "19.4° N", "mexico.webp", "Jacaranda trees and papel picado over a Mexico City street"),
    pc("Seoul", "37.6° N", "seoul.webp", "Hanok rooftops below the Seoul skyline"),
    pc("Cape Town", "33.9° S", "capetown.webp", "Colourful Bo-Kaap houses below Table Mountain"),
    '  </div>',
    '  <div class="fp-end"><div class="fp-pouches">' + pouch("Dalat") + pouch("Crema") + pouch("Huila") + '</div><div><h2>In your cup<br>by the weekend</h2><a href="#order">Order a bag</a></div></div>',
    '</section>'
  ].join("\n");

  function startOriginal(host) {
    var root = host.querySelector("[data-fp]"), shadow = shadowOf(root, 3.6, 5);
    return whenReady(host, function () {
      var r = range(root, .125, .75);
      return FlightPath.mount(root, { start: r.start, end: r.end, onProgress: function (p, x, y, angle) { shadow(angle); } });
    });
  }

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
    var d = "M" + pts[0].join(" ");
    for (var i = 1; i < pts.length - 1; i++) {
      var p = pts[i];
      d += [pts[i - 1], pts[i + 1]].map(function (q, k) {
        var l = Math.hypot(q[0] - p[0], q[1] - p[1]) / r, c = [p[0] + (q[0] - p[0]) / l, p[1] + (q[1] - p[1]) / l].join(" ");
        return k ? "Q" + p.join(" ") + " " + c : "L" + c;
      }).join("");
    }
    return d + "L" + pts[pts.length - 1].join(" ");
  }
  function layoutStops(root, path, stops, vb) {
    var cards = root.querySelectorAll("[data-fp-card]");
    return stops.map(function (s, i) {
      var st = cards[i].style, m = s.phone;                       // phones have their own places, in route units
      st.setProperty("--x", (s.at[0] + s.dx) / vb[0] * 100 + "%"); st.setProperty("--y", (s.at[1] + s.dy) / vb[1] * 100 + "%");
      st.setProperty("--px", m[0] / vb[0] * 100 + "%"); st.setProperty("--py", m[1] / vb[1] * 100 + "%");
      return Math.max(0.01, nearestFraction(path, s.at[0], s.at[1]) - 0.015);  // pop just before the rider arrives
    });
  }

  /* ---------------- FOOD — track your order ----------------
   * assets/city.webp is an aerial photo, graded by tools/city.py; it covers x −600…1800, y −620…2280 of the
   * 1200 × 2000 track, so it runs under the headline and past both sides. The route below was read off the photo: the
   * lane line of each street, then the footpath of the park. */
  var FOOD_D = roundedPath([[169, 185], [1067, 185], [1067, 620], [342, 620], [342, 1101], [528, 1101], [596, 1147]], 46) +
    "C634 1172 670 1200 671 1238C672 1290 622 1314 578 1344C534 1374 498 1400 499 1444" +
    roundedPath([[499, 1444], [502, 1503], [100, 1503], [100, 1853], [1001, 1853]], 40).replace("M", "L");
  var FOOD_STOPS = [
    { at: [169, 185], dx: 134, dy: 45, phone: [304, 235], time: "18:02", text: "Smashed on the grill", img: "grill", alt: "Two smashed patties on a hot griddle" },
    { at: [1067, 620], dx: -389, dy: -352, phone: [690, 335], time: "18:05", text: "Boxed &amp; sealed", img: "box", alt: "A burger next to its closed paper box" },
    { at: [342, 1101], dx: 50, dy: -345, phone: [404, 822], time: "18:08", text: "Dani picked it up", img: "pass", alt: "Paper bags waiting under the lamps of the pass" },
    { at: [671, 1238], dx: 205, dy: -100, phone: [738, 1140], time: "18:13", text: "Shortcut through the park", img: "park", alt: "Wooden bench on the grass of a park" },
    { at: [1001, 1853], dx: -161, dy: -328, phone: [806, 1578], time: "18:19", text: "At your door. Ding dong!", img: "door", alt: "Black front door with a lit window above it", last: true }
  ];
  var food = [
    '<section class="fp fpf" data-fp>',
    '  <img class="fpf-map" src="assets/city.webp" alt="">',
    '  <div class="fpf-intro"><b>Patty Club</b><h1>Your order<br>is moving</h1><p>Scroll to follow it from the grill to your door.</p></div>',
    riderHtml("scooter-top", "fpf-scooter").replace('<img', '<i class="fpf-beam"></i><img'),
    '  <div class="fp-track" data-fp-track>',
    '    <svg class="fp-route" data-fp-route viewBox="0 0 1200 2000" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="' + FOOD_D + '"/>' + ["shade", "halo", "halo2", "glow", "glow2", "line", "core"].map(function (k) { return '<path class="fpf-done fpf-done--' + k + '" d="' + FOOD_D + '"/>'; }).join("") + '</svg>',
    FOOD_STOPS.map(function (s) {
      return '<div class="fp-card fpf-stop' + (s.last ? " fpf-stop--door" : "") + '" data-fp-card><img src="assets/stop-' + s.img + '.webp" alt="' + s.alt + '"><time>' + s.time + '</time><p>' + s.text + '</p></div>';
    }).join("\n"),
    '  </div>',
    '  <div class="fpf-end"><p>Delivered in 17 minutes.<br>Still hot.</p><a href="#">Order again</a></div>',
    '</section>',
    '<p class="fpf-eta" aria-live="polite">ETA <b>17</b> min</p>'
  ].join("\n");

  function startFood(host) {
    var root = host.querySelector("[data-fp]"), path = root.querySelector(".fp-route path"), done = root.querySelectorAll(".fpf-done"), shadow = shadowOf(root, 1.5, 2);
    var eta = host.querySelector(".fpf-eta"), etaB = eta.querySelector("b"), L = path.getTotalLength(), shownEta = -1;
    var th = layoutStops(root, path, FOOD_STOPS, [1200, 2000]);
    // On a phone the track is wider than the screen: the camera (the whole section) slides sideways to keep the scooter in
    // view, and the two text blocks slide back by the same amount.
    var still = [root.querySelector(".fpf-intro"), root.querySelector(".fpf-end")], view = 0, room = 0, scale = 1, headline = 0, shownPan = -1;
    function camera() { view = host.clientWidth; room = Math.max(0, root.offsetWidth - view); scale = root.offsetWidth / 1200; headline = still[0].offsetHeight * .8; shownPan = -1; }
    function pan(x) {
      var v = Math.min(room, Math.max(0, x * scale - view / 2));
      if (v === shownPan) return;
      shownPan = v;
      root.style.transform = v ? "translate3d(" + -v + "px,0,0)" : "";
      still.forEach(function (el) { el.style.transform = v ? "translate3d(" + v + "px,0,0)" : ""; });
    }
    camera(); global.addEventListener("resize", camera);
    done.forEach(function (d) { d.style.strokeDasharray = L + " " + L; });
    var stop = whenReady(host, function () {
      var r = range(root, .035, .8);
      return FlightPath.mount(root, {
        thresholds: th, start: r.start, end: r.end,
        onProgress: function (p, x, y, angle) {
          shadow(angle); pan(x);
          done.forEach(function (d) { d.style.strokeDashoffset = L * (1 - p); });   // the road behind the scooter lights up
          var m = Math.round(17 * (1 - p));
          if (m !== shownEta) { shownEta = m; etaB.textContent = m; }
          eta.classList.toggle("is-on", global.scrollY > headline && p < 0.995);     // the chip takes over when the headline has left
        }
      });
    });
    return function () { global.removeEventListener("resize", camera); stop(); };
  }

  /* ---------------- FASHION — follow the seam ----------------
   * SEAM_D is the line the needle sews. The cloth pictures are cut 22 units outside it by tools/cloth.mjs. */
  var SEAM_D = "M240 210C300 300 420 300 470 200L820 140C790 300 840 420 960 470L1000 1020C760 1080 420 1080 200 1020" +
    "C150 1100 150 1200 260 1260C400 1160 640 1160 780 1260L960 1620L140 1620C60 1700 120 1790 260 1800C500 1760 760 1760 980 1840";
  var SEAM_PIECES = [
    { id: "front", d: "M240 210C300 300 420 300 470 200L820 140C790 300 840 420 960 470L1000 1020C760 1080 420 1080 200 1020L240 210", box: [200, 140, 800, 925] },
    { id: "sleeve", d: "M260 1260C400 1160 640 1160 780 1260L960 1620L140 1620L260 1260", box: [140, 1185, 820, 435] },
    { id: "collar", d: "M260 1800C500 1760 760 1760 980 1840L955 1925C760 1862 500 1862 285 1900L260 1800", box: [260, 1770, 720, 155], tartan: true }
  ];
  var MARGIN = 52;                                                  // cloth allowance + room for the shadow, on every side
  var SEAM_STOPS = [
    { at: [820, 140], dx: -330, dy: 110, phone: [400, 255], k: "Shoulder", text: "Re-set 2 cm, it slipped", button: 1 },
    { at: [1000, 1020], dx: -410, dy: -300, phone: [610, 660], k: "Side seam", text: "Let out 1.5 cm for owner no. 2", button: 2 },
    { at: [200, 1020], dx: 80, dy: -170, phone: [236, 785], k: "Hem", text: "Let down 3 cm, press flat", button: 3 },
    { at: [780, 1260], dx: -290, dy: 62, phone: [330, 1240], k: "Sleeve", text: "Darn the left elbow", button: 1 },
    { at: [960, 1620], dx: 20, dy: 40, phone: [785, 1175], k: "Cuff", text: "New buttons from the jar", button: 2 },
    { at: [980, 1840], dx: -480, dy: -52, phone: [150, 1850], last: true }
  ];
  function pct(v, of) { return (v / of * 100).toFixed(3) + "%"; }
  function prop(name, x, y, w) { return '<img class="fpx-prop" src="assets/' + name + '.webp" alt="" style="left:' + pct(x, 1200) + ';top:' + pct(y, 2000) + ';width:' + pct(w, 1200) + '">'; }
  var fashion = [
    '<section class="fp fpx" data-fp>',
    '  <div class="fpx-intro"><div><p>Second Seam · alterations</p><h1>Follow<br><em>the seam.</em></h1></div><div class="fpx-still"><img src="assets/shears.webp" alt="Tailor\'s shears"><img src="assets/spool.webp" alt="Spool of terracotta thread"><img src="assets/tape.webp" alt="Rolled tape measure"></div></div>',
    riderHtml("needle", "fpx-needle"),
    '  <div class="fp-track" data-fp-track>',
    SEAM_PIECES.map(function (p) {
      return '<img class="fpx-cloth" src="assets/cloth-' + p.id + '.webp" alt="" style="left:' + pct(p.box[0] - MARGIN, 1200) + ';top:' + pct(p.box[1] - MARGIN, 2000) + ';width:' + pct(p.box[2] + 2 * MARGIN, 1200) + '">';
    }).join("\n"),
    '    <p class="fpx-mark" style="left:27%;top:29%">Front · cut 2<small>Size M · grain ↕</small></p><p class="fpx-mark" style="left:21%;top:74.5%">Sleeve · cut 2</p>',
    prop("button-1", 1010, 1500, 92), prop("button-2", 1090, 1420, 92), prop("button-3", 1088, 1540, 92),
    '    <svg class="fp-route" data-fp-route viewBox="0 0 1200 2000" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="' + SEAM_D + '"/>',
    '      <defs><mask id="fpx-sewn" maskUnits="userSpaceOnUse" x="-100" y="-100" width="1400" height="2200"><path class="fpx-sewn" d="' + SEAM_D + '"/></mask></defs>',
    '      <g mask="url(#fpx-sewn)"><path class="fpx-thread fpx-thread--shade" d="' + SEAM_D + '"/><path class="fpx-thread" d="' + SEAM_D + '"/><path class="fpx-thread fpx-thread--light" d="' + SEAM_D + '"/></g></svg>',
    SEAM_STOPS.map(function (s) {
      return s.last
        ? '<div class="fp-card fpx-label" data-fp-card><b>Second Seam</b><span>Re-made 12.2026 · owner no. 2</span></div>'
        : '<div class="fp-card fpx-note" data-fp-card><img class="fpx-pin" src="assets/button-' + s.button + '.webp" alt=""><b>' + s.k + '</b><p>' + s.text + '</p></div>';
    }).join("\n"),
    '  </div>',
    '  <div class="fpx-end"><img src="assets/shirt.webp" alt="The finished linen shirt on a hanger"><p>Five fixes, one label. Back on the rail on Friday.</p><a href="#rail">Reserve it · £38</a></div>',
    '</section>'
  ].join("\n");

  function startFashion(host) {
    var root = host.querySelector("[data-fp]"), path = root.querySelector(".fp-route path"), sewn = root.querySelector(".fpx-sewn"), shadow = shadowOf(root, .5, .7);
    var L = path.getTotalLength(), th = layoutStops(root, path, SEAM_STOPS, [1200, 2000]);
    sewn.style.strokeDasharray = L + " " + L;                       // the stitch pattern is fixed, the uncovered part grows
    return whenReady(host, function () {
      var r = range(root, .06, .8);
      return FlightPath.mount(root, {
        thresholds: th, autoRotate: -90, start: r.start, end: r.end,     // the needle points down in its picture: −90 puts the tip on the direction of travel
        onProgress: function (p, x, y, angle) { shadow(angle); sewn.style.strokeDashoffset = L * (1 - p); }
      });
    });
  }

  global.FlightPathVariants = [
    { id: "original", label: "Original", concept: "Travel postcards: a plane loops over a sheet of coffee paper, city cards pop as it passes", business: "Coffee roaster — ships worldwide",
      html: original, start: startOriginal },
    { id: "food", label: "Food", concept: "Track your order: a scooter drives the real streets of an aerial photo at dusk, a photo of every step pops at its corner, the ETA counts to your door", business: "Patty Club — smash-burger delivery",
      html: food, start: startFood },
    { id: "fashion", label: "Fashion", concept: "Follow the seam: a needle sews round the linen pieces of a shirt, the thread lays behind it, notes land, the label is stitched last", business: "Second Seam — circular resale & repair",
      html: fashion, start: startFashion }
  ];
})(window);
