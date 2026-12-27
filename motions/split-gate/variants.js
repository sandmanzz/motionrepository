/*
 * Split Gate — concept variants. Same silk (a full-screen surface tears open along a ragged line and
 * the picture behind it climbs in layers), new garments:
 *   original  documentary studio, scroll-driven: the valley rises over the title, then splits at its
 *             horizon rule and the next chapter opens from that line (Longwave)
 *   food      between the buns, click-driven: the screen IS a shut burger; every filling you pick tears
 *             open its own band in the middle and pushes the bun halves apart, closing it packs the order
 *             (Patty Club)
 *   fashion   unzip it, drag-driven: the tear runs top to bottom; pull the zip down a coat and the front
 *             opens in a V on its second-hand lining, let go near the end and it falls open (Second Seam)
 *
 * window.SplitGateVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  function listen(offs, el, ev, fn, opt) { el.addEventListener(ev, fn, opt); offs.push(function () { el.removeEventListener(ev, fn, opt); }); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function reducedMotion() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  /* pictures first, story second: run `then` when they are decoded, or after a short limit */
  function whenReady(srcs, ms, then) {
    var over = false, go = function () { if (!over) { over = true; then(); } };
    Promise.all(srcs.map(function (src) { var im = new Image(); im.src = src; return im.decode().catch(function () {}); })).then(go);
    var t = setTimeout(go, ms);
    return function () { over = true; clearTimeout(t); };
  }
  function layer(name) { return '<img src="assets/valley-' + name + '.webp" alt="">'; }

  /* ============================== ORIGINAL ============================== */
  var original = {
    id: "original", label: "Original",
    concept: "Scroll: the valley rises over the title, then splits at its rule and the next chapter opens from the middle",
    business: "Longwave — documentary studio",
    html:
      '<div class="lw">' +
        '<div class="lw-rail" aria-hidden="true"><i data-rail></i><b>LW</b><span>Keep scrolling</span></div>' +
        '<section class="sg" data-sg><div class="sg__stage" data-sg-stage>' +
          '<div class="sg__scene lw-a" data-sg-a>' +
            '<h1>Quiet<br>places,<br>out loud.</h1>' +
            '<div class="lw-a__side"><p class="lw-serif">We make long, slow films about places nobody is shouting about yet.</p>' +
              '<p>No drones at dawn, no countdowns. One valley, one season, one crew that learns everybody’s name.</p></div>' +
            '<ul class="lw-a__list"><li>Salt Road <em>84 min</em></li><li>The Last Ferry <em>61 min</em></li><li>Winter Keeper <em>97 min</em></li></ul>' +
          '</div>' +
          '<div class="sg__shade" data-sg-shade></div>' +
          '<div class="sg__scene sg__scene--b" data-sg-b><div class="sg__content" data-sg-content>' +
            '<div class="sg__layers" data-sg-layers>' + layer("full") + layer("far") + layer("mid") + layer("near") + '</div>' +
            '<div class="sg__box lw-b" data-sg-box>' +
              '<div class="lw-b__title"><h2 data-sg-tilt="-3"><span data-sg-in="top" data-sg-at="2.35"><i>Filmed</i></span> <span data-sg-in="top" data-sg-at="2.25"><i>on foot</i></span></h2></div>' +
              '<i class="lw-b__v" data-sg-grow="y"></i><i class="lw-b__h" data-sg-origin data-sg-grow="x"></i>' +
              '<div class="lw-b__top" data-sg-tilt="3"><p class="lw-serif" data-sg-in="top" data-sg-at="2.25">We walk in, wait for the light and stay until the valley forgets we are there.</p></div>' +
              '<div class="lw-b__bottom"><p class="lw-b__film" data-sg-in="bottom" data-sg-at="2.65">Now showing · Winter Keeper</p>' +
                '<p class="lw-b__text" data-sg-in="bottom" data-sg-at="2.15">Eleven weeks in one hut, forty kilos of gear and a cat that was not in the budget.</p></div>' +
            '</div>' +
          '</div></div>' +
          '<div class="sg__scene sg__scene--c lw-c" data-sg-c><h2 class="sg__title" data-sg-title aria-label="Small crews go further than big trucks">' +
            '<span><span>Small</span></span> <span><span>crews</span></span><br><span><span>go further</span></span><br><span><span>than big</span></span><br><span><span>trucks</span></span></h2></div>' +
        '</div></section>' +
        '<section class="lw-end"><p class="lw-serif">Four people, two mules, one sound recordist who never complains.</p><p>Longwave · est. 2014</p></section>' +
      '</div>',
    start: function (host) {
      var rail = host.querySelector("[data-rail]");
      var api = SplitGate.mount(host.querySelector("[data-sg]"), {
        onUpdate: function (s) {                               // the rail fills with the same kind of ragged edge
          var y = s.progress * 100, r = s.progress > 0 && s.progress < 1 ? .6 : 0;
          rail.style.clipPath = "polygon(0 0,100% 0,100% " + (y - r).toFixed(2) + "%,55% " + (y + r).toFixed(2) + "%,0 " + (y - r / 2).toFixed(2) + "%)";
        }
      });
      return function () { api.destroy(); };
    }
  };

  /* ============================== FOOD ============================== */
  // every filling is a photograph; a second picture behind it climbs at its own speed
  function photo(name, cls) { return '<img src="assets/band-' + name + '.webp" alt=""' + (cls ? ' class="' + cls + '"' : "") + ">"; }
  var FILLINGS = [
    { id: "patty", name: "Smash patty", price: 5, art: photo("patty") },
    { id: "cheese", name: "Cheddar", price: 1.5, art: photo("patty") + photo("cheese", "is-front") },
    { id: "pickles", name: "Pickles", price: 1, art: photo("pickles-back") + photo("pickles", "is-front") },
    { id: "slaw", name: "Pink slaw", price: 1.5, art: photo("slaw-back") + photo("slaw", "is-front") },
    { id: "fries", name: "Fries, inside", price: 2, art: photo("fries") }
  ];
  var PICTURES = ["tex-sesame", "tex-crumb", "band-patty", "band-cheese", "band-pickles-back", "band-pickles", "band-slaw-back", "band-slaw", "band-fries"];
  var BUN = 6;
  function money(v) { return "£" + v.toFixed(2); }
  var food = {
    id: "food", label: "Food",
    concept: "Between the buns: each filling you pick tears open its own band and pushes the bun halves apart",
    business: "Patty Club — smash-burger delivery",
    html:
      '<section class="pb" data-pb>' +
        '<h1 class="pb-sr">Build your burger between the buns</h1>' +
        '<div class="pb-bun pb-bun--top" data-top><p data-word-top>Open</p></div>' +
        '<div class="pb-bun pb-bun--bottom" data-bottom><p data-word-bottom>wide</p></div>' +
        FILLINGS.map(function (f) {
          return '<div class="pb-band" data-band="' + f.id + '" aria-hidden="true">' +
            '<div class="pb-art">' + f.art + '</div><p><b>' + f.name + "</b><span>" + money(f.price) + "</span></p></div>";
        }).join("") +
        '<header class="pb-head"><span>Patty Club</span><output data-total aria-live="polite"></output></header>' +
        '<div class="pb-bar"><div class="pb-chips" role="group" aria-label="Fillings">' +
          FILLINGS.map(function (f) { return '<button type="button" aria-pressed="false" data-chip="' + f.id + '">' + f.name + "</button>"; }).join("") +
          '</div><button type="button" class="pb-go" data-go disabled>Close it up</button></div>' +
      "</section>",
    start: function (host) {
      var root = host.querySelector("[data-pb]"), q = function (s) { return root.querySelector(s); };
      var buns = [q("[data-top]"), q("[data-bottom]")], go = q("[data-go]"), total = q("[data-total]");
      var wordTop = q("[data-word-top]"), wordBottom = q("[data-word-bottom]");
      var offs = [], order = [], squash = 0, stopSquash = null, phase = "build", timers = [], boxH = 0, bandH = 0, fullH = 1;   // build → shut → sent
      var bands = {};
      FILLINGS.forEach(function (f) {
        var el = q('[data-band="' + f.id + '"]'), parts = el.querySelectorAll("img");
        bands[f.id] = { f: f, el: el, label: el.querySelector("p"), parts: Array.from(parts), chip: q('[data-chip="' + f.id + '"]'), p: 0, stop: null };
      });
      function measure() { boxH = bands.patty.el.offsetHeight; bandH = boxH * .84; fullH = root.clientHeight; draw(); }   // bands overlap, so their ragged edges leave no gaps
      function draw() {
        var sizes = order.map(function (id) { return SplitGate.span(bands[id].p, 0, 1, SplitGate.EASE.quad) * bandH; });
        var sum = sizes.reduce(function (a, b) { return a + b; }, 0), y = -sum / 2;
        FILLINGS.forEach(function (f) { if (order.indexOf(f.id) < 0) bands[f.id].el.style.visibility = "hidden"; });
        order.forEach(function (id, i) {
          var b = bands[id], rest = 1 - SplitGate.span(b.p, 0, 1, SplitGate.EASE.quart), n = b.parts.length;
          b.el.style.visibility = b.p > 0 ? "visible" : "hidden";
          b.el.style.transform = "translate3d(0," + (y + sizes[i] / 2 - boxH / 2).toFixed(1) + "px,0)";
          b.el.style.clipPath = SplitGate.gate("middle", b.p);
          b.parts.forEach(function (l, k) { l.style.transform = "translate(0," + (SplitGate.layerOffset(k, n) * 2 * rest).toFixed(1) + "px)"; });
          b.label.style.transform = "translate3d(0," + (90 * rest).toFixed(1) + "%,0)";
          y += sizes[i];
        });
        var s = "scale(" + (1 + squash * .02).toFixed(4) + "," + (1 - squash * .07).toFixed(4) + ")";
        buns[0].style.transform = "translate3d(0," + (-sum / 2).toFixed(1) + "px,0) " + s;
        buns[1].style.transform = "translate3d(0," + (sum / 2).toFixed(1) + "px,0) " + s;
        wordTop.style.opacity = wordBottom.style.opacity = (1 - SplitGate.span(sum / fullH, .14, .12)).toFixed(3);   // two fillings or more need the words' place
      }
      function move(b, to, ms, done) {
        if (b.stop) b.stop();
        var from = b.p;
        b.stop = SplitGate.tween(reducedMotion() ? 0 : ms, function (k) { b.p = lerp(from, to, k); draw(); }, function () { b.stop = null; if (done) done(); }, function (t) { return t; });
      }
      function words(a, b) { wordTop.textContent = a; wordBottom.textContent = b; }
      function price() { return order.reduce(function (s, id) { return s + bands[id].f.price; }, BUN); }
      function paint() {
        total.textContent = order.length ? money(price()) : "Bun " + money(BUN);
        FILLINGS.forEach(function (f) { bands[f.id].chip.setAttribute("aria-pressed", String(order.indexOf(f.id) > -1 && !bands[f.id].leaving)); });
        go.disabled = phase === "build" ? !order.length : phase === "sent";
        go.textContent = phase === "build" ? "Close it up" : phase === "shut" ? "Order · " + money(price()) : "On the grill ✓";
      }
      function drop(id) { order = order.filter(function (x) { return x !== id; }); bands[id].leaving = false; draw(); paint(); }
      function pick(id) {
        var b = bands[id];
        if (phase !== "build") {                               // picking again reopens the same burger
          if (phase === "sent") order = [];
          phase = "build"; words("Open", "wide");
          order.forEach(function (x) { if (x !== id) move(bands[x], 1, 900); });
          if (order.indexOf(id) > -1) { move(b, 1, 900); paint(); return; }
        }
        if (order.indexOf(id) < 0) order.splice(Math.floor(order.length / 2), 0, id);   // new fillings go in the middle
        else if (!b.leaving) { b.leaving = true; move(b, 0, 700, function () { drop(id); }); paint(); return; }
        b.leaving = false; move(b, 1, 1100); paint();
      }
      function shut() {
        order.filter(function (id) { return bands[id].leaving; }).forEach(drop);
        if (!order.length) return;
        phase = "shut"; paint();
        order.forEach(function (id, i) { timers.push(setTimeout(function () { move(bands[id], 0, 620, i === order.length - 1 ? land : null); }, reducedMotion() ? 0 : i * 70)); });
      }
      function land() {
        if (phase !== "shut") return;
        words("All", "yours");
        stopSquash = SplitGate.tween(reducedMotion() ? 0 : 520, function (k) { squash = Math.sin(k * Math.PI * 2) * (1 - k) * 1.2; draw(); }, null, function (t) { return t; });
      }
      FILLINGS.forEach(function (f) { listen(offs, bands[f.id].chip, "click", function () { timers.forEach(clearTimeout); timers = []; pick(f.id); }); });
      listen(offs, go, "click", function () {
        if (phase === "build") shut();
        else if (phase === "shut") { phase = "sent"; words("Nice", "one"); paint(); }
      });
      var ro = new ResizeObserver(measure); ro.observe(root);
      measure(); paint();
      var cancel = whenReady(PICTURES.map(function (n) { return "assets/" + n + ".webp"; }), 2500, function () { root.classList.add("is-ready"); });
      return function () {
        cancel(); ro.disconnect(); timers.forEach(clearTimeout); offs.forEach(function (f) { f(); });
        FILLINGS.forEach(function (f) { if (bands[f.id].stop) bands[f.id].stop(); });
        if (stopSquash) stopSquash();
      };
    }
  };

  /* ============================== FASHION ============================== */
  var fashion = {
    id: "fashion", label: "Fashion",
    concept: "Unzip it: pull the zip down and the coat tears open in a V on its second-hand lining",
    business: "Second Seam — circular resale & repair",
    html:
      '<section class="uz" data-uz>' +
        '<div class="uz-inside" data-inside>' +
          '<div class="uz-lining" data-p></div>' +
          '<div class="uz-label" data-p><small>Second Seam · relined by hand</small><h2>Was a kilt.<br>Now a secret.</h2><p>The old lining gave up in 2019. This one is a kilt from a Leith wardrobe clear-out: seven hours, one tailor, no new cloth.</p></div>' +
          '<div class="uz-tag" data-p><img src="assets/coat.webp" alt="The houndstooth coat, long, with two flap pockets"><div><b>£165</b><span>One of one · size M</span><button type="button" data-reserve>Reserve it</button><button type="button" data-zip>Zip it back up</button></div></div>' +
        '</div>' +
        '<canvas class="uz-coat" data-coat aria-hidden="true"></canvas>' +
        '<header class="uz-head"><span>Second Seam</span><span>Lot 208 · Houndstooth coat</span></header>' +
        '<div class="uz-copy"><h1>Nice coat.<br><em>Wait for the inside.</em></h1><p>Pull the zip.</p></div>' +
        '<div class="uz-pull" data-pull role="slider" tabindex="0" aria-label="Zip" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><img src="assets/zip-pull.webp" alt="" draggable="false"></div>' +
      "</section>",
    start: function (host) {
      var root = host.querySelector("[data-uz]"), q = function (s) { return root.querySelector(s); };
      var inside = q("[data-inside]"), pull = q("[data-pull]"), layers = Array.from(inside.querySelectorAll("[data-p]"));
      var coat = q("[data-coat]"), ink = coat.getContext("2d"), pic = {}, copy = q(".uz-copy"), reserve = q("[data-reserve]"), zipUp = q("[data-zip]");
      var offs = [], W = 1, H = 1, K = 1, Z = .3, cloth = null, p = 0, fall = 0, stop = null, grab = null;   // p: zip travel 0-1, fall: coat dropping open 0-1
      var TOP = 9, REACH = 82;                                                  // % of the stage height the zip travels
      var RAG = [[0, 1], [.34, .7], [.7, .3]];                                  // [share of the way down, share of the V's width]

      // left edge of the opening in px, top to tip (the right one mirrors it with its own delays)
      function edge(side) {
        var y = TOP + REACH * p, half = Math.min(6, p * 110) + 26 * SplitGate.span(p, 0, 1);
        var pts = RAG.map(function (r, i) {
          var f = SplitGate.span(fall, (side < 0 ? i : 2 - i) * .12, .7, SplitGate.EASE.quart);
          return [50 + side * lerp(half * r[1], 62, f), lerp(y * r[0], 100 * r[0], fall)];
        });
        pts.push([50 + side * 64 * SplitGate.span(fall, .2, .8, SplitGate.EASE.quart), tip()]);
        for (var out = [], i = 0; i < pts.length - 1; i++) for (var j = 0; j < 12; j++) out.push(curve(pts, i, j / 12));   // cloth falls in a curve, not in corners
        out.push(pts[pts.length - 1]);
        out = out.map(function (c) { return [c[0] / 100 * W, c[1] / 100 * H]; });
        var a = out[0], b = out[1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;                      // runs on above the screen
        out.unshift([a[0] - (b[0] - a[0]) / l * 90, a[1] - (b[1] - a[1]) / l * 90]);
        return out;
      }
      function tip() { return TOP + REACH * p + Math.min(fall * 60, 100 - TOP - REACH * p + 8); }        // % of the height; runs off the hem as the coat falls open
      function curve(pts, i, t) {                                               // Catmull-Rom through the points of the edge
        var a = pts[Math.max(i - 1, 0)], b = pts[i], c = pts[i + 1], d = pts[Math.min(i + 2, pts.length - 1)];
        return [0, 1].map(function (k) { return .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); });
      }

      /* the coat and the zip are photographs, bent to the edge on one canvas: the cloth is moved aside row by row, so its folds go
         with it, and the tapes are laid along the edge in short slices, teeth and all. Below the slider the shut chain is laid whole.
         Tiles are 10 teeth long; Z is the size of the zip photo on screen. */
      var TILE = 597, LIP = 15, TAPE = 92, HALF = 136.5;                          // in px of the zip photo: tile length, how far teeth pass the middle, tape in sight, half a shut zip
      function shifted(pts, by) {
        return pts.map(function (c, i) {
          var a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
          return [c[0] - dy / l * by, c[1] + dx / l * by];
        });
      }
      function shade(pts, width, alpha) {                                       // soft shadow: a few wide strokes on top of each other
        ink.strokeStyle = "rgba(10,7,5," + alpha * .42 + ")"; ink.lineJoin = "round";
        for (var k = 1; k <= 12; k++) {
          ink.beginPath(); pts.forEach(function (c, i) { if (i) ink.lineTo(c[0], c[1]); else ink.moveTo(c[0], c[1]); });
          ink.lineWidth = width * k / 12; ink.stroke();
        }
      }
      function tape(pts, side) {
        var im = pic[side < 0 ? "zip-left" : "zip-right"], w = im.width / .75 * Z, S = 3, total = 0, i;
        var x0 = side < 0 ? LIP * Z - w : -LIP * Z, tile = TILE * Z, k = im.height / tile, acc = 0;
        for (i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        var from = pts[pts.length - 1][1] - total + (side < 0 ? tile * .049 : 0);   // teeth are counted from the slider up, half a tooth apart
        for (i = 1; i < pts.length; i++) {
          var a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, c = dy / l * K, s = -dx / l * K;
          for (var d = 0, h; d < l; d += h) {                                   // h: this slice, never across the end of the tile
            var u = (((from + acc + d) % tile) + tile) % tile, y = a[1] + dy * d / l;
            h = Math.min(S, l - d + .01, Math.max(.05, tile - u)); if (y < -60 || y > H + 60) continue;
            ink.setTransform(c, s, -s, c, (a[0] + dx * d / l) * K, y * K);
            ink.drawImage(im, 0, u * k, im.width, h * k, x0, 0, w, h + .7);
          }
          acc += l;
        }
        ink.setTransform(K, 0, 0, K, 0, 0);
      }
      function chain(y) {
        var im = pic["zip-shut"], tile = TILE * Z, w = HALF * 2 * Z, k = im.height / tile;
        for (var i = Math.floor(y / tile); i * tile < H; i++) {
          var u = Math.max(0, y - i * tile); if (tile - u < .5) continue;
          ink.drawImage(im, 0, u * k, im.width, im.height - u * k, W / 2 - HALF * Z, i * tile + u, w, tile - u + .5);
        }
      }
      /* one front of the coat, s = -1 left, 1 right. Next to the zip the cloth follows the edge exactly; further out it follows an
         ever smoother version of it, so the V fades into soft drape. FAR: [distance from the edge, reach of the smoothing], x height */
      var FAR = [[0, 0], [.07, .05], [.2, .16], [.44, .34], [3, .5]], ROW = 2;
      function side(pts, s) {
        var im = cloth[s < 0 ? 0 : 1], edgeAt = shifted(pts, -s * TAPE * Z), rest = W / 2 + s * TAPE * Z, wide = im.width / K;
        var n = 1, last = edgeAt.length - 1, rows = Math.ceil(H / ROW), sum = new Float32Array(rows + 1), move = new Float32Array(rows), r, i;
        for (r = 0; r < rows; r++) {                                            // how far the edge has moved out at each row
          while (n < last && edgeAt[n][1] < r * ROW) n++;
          var a = edgeAt[n - 1], b = edgeAt[n], t = Math.max(0, Math.min(1, (r * ROW - a[1]) / ((b[1] - a[1]) || 1)));
          move[r] = Math.max(0, s * (lerp(a[0], b[0], t) - rest)); sum[r + 1] = sum[r] + move[r];
        }
        function soft(r, reach) {
          var k = Math.round(reach * H / ROW), lo = Math.max(0, r - k), hi = Math.min(rows, r + k + 1);
          return (sum[hi] - sum[lo]) / (hi - lo);
        }
        for (r = 0; r < rows; r++) {
          var y = r * ROW, sy = Math.round(y * K), sh = Math.min(ROW * K, im.height - sy), from = 0, x0 = move[r], lean = s * (move[Math.min(rows - 1, r + 1)] - x0) / ROW;   // each row leans with the edge, so the edge stays smooth
          for (i = 1; i < FAR.length; i++) {
            var to = Math.min(wide, FAR[i][0] * H), x1 = to + Math.max(x0 - from - (to - from) * .45, soft(r, FAR[i][1]));   // cloth bunches up, but never folds over
            var here = rest + s * x0; if (to <= from || here < -4 || here > W + 4) break;
            ink.setTransform(K, 0, lean * K, K, -lean * y * K, 0);
            ink.drawImage(im, (s < 0 ? wide - to : from) * K, sy, (to - from) * K, sh, s < 0 ? rest - x1 - .4 : here, y, x1 - x0 + .4, sh / K);
            from = to; x0 = x1;
          }
        }
        ink.setTransform(K, 0, 0, K, 0, 0);
      }
      function drawCoat(l, r, y) {
        ink.setTransform(K, 0, 0, K, 0, 0); ink.clearRect(0, 0, W, H);
        if (fall >= 1 || !cloth) return;
        var down = [[W / 2, y], [W / 2, H + 40]], wide = 34 * Z / .3;
        if (p > 0) { shade(shifted(l, wide * .1), wide * 1.5, .1); shade(shifted(r, wide * .3), wide, .07); }   // the opening's shade on the lining
        tape(l, -1); tape(r, 1);
        if (y < H) chain(y);
        [[l, -1], [r, 1]].forEach(function (f) {
          var hem = shifted(f[0].concat(down), -f[1] * TAPE * Z);
          shade(hem, wide * (f[1] < 0 ? 1 : .6), .12);                            // light comes from the upper left: the left front throws the longer shade
          side(f[0], f[1]);
        });
      }
      function draw() {
        var y = (TOP + REACH * p) / 100 * H;
        inside.style.visibility = p > 0 ? "visible" : "hidden";
        drawCoat(edge(-1), edge(1), tip() / 100 * H);
        pull.style.transform = "translate3d(" + (W / 2).toFixed(1) + "px," + (y + fall * H * .6).toFixed(1) + "px,0)";
        pull.setAttribute("aria-valuenow", Math.round(p * 100));
        copy.style.opacity = (1 - Math.min(1, p * 3)).toFixed(3);
        var rest = 1 - (p * .75 + fall * .25);
        layers.forEach(function (el, i) { el.style.transform = "translate3d(0," + (SplitGate.layerOffset(i, layers.length) * 1.4 * rest / 100 * H).toFixed(1) + "px,0)"; });
      }
      function settle(open, focus) {
        inside.inert = !open; pull.style.visibility = open ? "hidden" : "visible";
        if (focus) (open ? reserve : pull).focus({ preventScroll: true });
      }
      function animate(toP, toFall, ms, focus) {
        if (stop) stop();
        var p0 = p, f0 = fall;
        stop = SplitGate.tween(reducedMotion() ? 0 : ms, function (k) { p = lerp(p0, toP, k); fall = lerp(f0, toFall, k); draw(); }, function () { stop = null; settle(toFall === 1, focus); });
      }
      function release(focus) { if (p > .8) animate(1, 1, 1100, focus); else { settle(false); if (p < .06) animate(0, 0, 250); } }
      function measure() {
        W = root.clientWidth; H = root.clientHeight; K = Math.min(devicePixelRatio || 1, 2);
        coat.width = Math.round(W * K); coat.height = Math.round(H * K);
        Z = Math.max(.25, Math.min(.42, H * .00042, W * .0007)); root.style.setProperty("--zip", Z.toFixed(3));
        cut(); draw();
      }
      function cut() {                                                          // both fronts at screen size, bottom edges in line so the check runs on across the zip
        if (!pic["coat-left"] || !pic["coat-right"]) return;
        var A = pic["coat-left"], B = pic["coat-right"], k = Math.max((W / 2 - TAPE * Z + 2) / A.width, H / A.height) * K;
        cloth = [A, B].map(function (im) {
          var c = document.createElement("canvas"), g; c.width = Math.ceil(Math.min(im.width * k, W * K * .5)); c.height = coat.height; g = c.getContext("2d");
          g.imageSmoothingQuality = "high"; g.drawImage(im, im === A ? c.width - A.width * k : 0, c.height - im.height * k, im.width * k, im.height * k);
          return c;
        });
      }

      listen(offs, pull, "pointerdown", function (e) { if (stop) { stop(); stop = null; } grab = { y: e.clientY, p: p }; pull.setPointerCapture(e.pointerId); root.classList.add("is-pulling"); });
      listen(offs, pull, "pointermove", function (e) { if (!grab) return; p = Math.max(0, Math.min(1, grab.p + (e.clientY - grab.y) / (H * REACH / 100))); draw(); });
      ["pointerup", "pointercancel"].forEach(function (n) { listen(offs, pull, n, function () { if (!grab) return; grab = null; root.classList.remove("is-pulling"); release(false); }); });
      listen(offs, pull, "keydown", function (e) {
        var to = { ArrowDown: p + .1, ArrowRight: p + .1, ArrowUp: p - .1, ArrowLeft: p - .1, Home: 0, End: 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault(); if (stop) { stop(); stop = null; }
        p = Math.max(0, Math.min(1, to)); draw(); settle(false); if (p > .8) release(true);
      });
      listen(offs, zipUp, "click", function () { reserve.textContent = "Reserve it"; animate(0, 0, 1300, true); });
      listen(offs, reserve, "click", function () { reserve.textContent = "Held for 48 h ✓"; });
      var ro = new ResizeObserver(measure); ro.observe(root);
      measure(); settle(false);
      var PHOTOS = ["coat-left", "coat-right", "zip-left", "zip-right", "zip-shut"], live = true;
      Promise.all(PHOTOS.map(function (n) { var im = new Image(); im.src = "assets/" + n + ".webp"; return im.decode().then(function () { pic[n] = im; }); }))
        .then(function () { if (live) { cut(); draw(); } }).catch(function () {});
      var cancel = whenReady(PHOTOS.concat("tex-tartan", "folds", "zip-pull", "coat").map(function (n) { return "assets/" + n + ".webp"; }), 2500, function () { root.classList.add("is-ready"); });
      return function () { live = false; cancel(); if (stop) stop(); ro.disconnect(); offs.forEach(function (f) { f(); }); };
    }
  };

  global.SplitGateVariants = [original, food, fashion];
})(window);
