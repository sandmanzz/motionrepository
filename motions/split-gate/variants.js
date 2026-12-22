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
  function many(n, fn) { var s = ""; for (var i = 0; i < n; i++) s += fn(i); return s; }
  // drawn fillings: a 1440 × 200 strip, repeated layers get their own <g data-l> so they climb at different speeds
  function strip(inner) { return '<svg viewBox="0 0 1440 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + inner + "</svg>"; }
  var FILLINGS = [
    { id: "patty", name: "Smash patty", price: 5, bg: "#4a2113", ink: "#fff3df", art: '<img src="assets/tex-crust.webp" alt="">' },
    { id: "cheese", name: "Cheddar", price: 1.5, bg: "#f2b705", ink: "#2b1a12", art: strip(
      '<g data-l><path fill="#ffd042" d="M0 0h1440v74c-60 60-120-30-190 6s-80 74-150 40-120-52-190-10-90 60-170 24-130-66-210-14-110 40-180 8-130-50-190-4-110 34-160 0z"/></g>' +
      '<g data-l fill="#d99a00">' + many(16, function (i) { return '<ellipse cx="' + (50 + i * 92) + '" cy="' + (120 + (i * 37 % 60)) + '" rx="' + (12 + i % 3 * 6) + '" ry="' + (7 + i % 3 * 3) + '"/>'; }) + "</g>") },
    { id: "pickles", name: "Pickles", price: 1, bg: "#2f4a1c", ink: "#fff3df", art: strip([["#6f8f2f", 0, 96], ["#8fb03f", 48, 118]].map(function (c, k) {
      return "<g data-l>" + many(13, function (i) {
        var x = c[1] + i * c[2], y = 50 + (i * 53 + k * 40) % 110;
        return '<circle cx="' + x + '" cy="' + y + '" r="52" fill="' + c[0] + '"/><circle cx="' + x + '" cy="' + y + '" r="42" fill="#c5d86a"/>' +
          many(6, function (j) { return '<ellipse cx="' + (x + Math.cos(j * 1.047) * 22).toFixed(1) + '" cy="' + (y + Math.sin(j * 1.047) * 22).toFixed(1) + '" rx="6" ry="4" fill="#8fb03f"/>'; });
      }) + "</g>";
    }).join("")) },
    { id: "slaw", name: "Pink slaw", price: 1.5, bg: "#7a1648", ink: "#fff3df", art: strip(["#a82a68", "#d95a94", "#f7b7cf"].map(function (c, k) {
      return '<g data-l fill="none" stroke="' + c + '" stroke-width="' + (16 - k * 3) + '" stroke-linecap="round">' + many(15, function (i) {
        var x = i * 100 - 20 + k * 34, y = 40 + (i * 61 + k * 47) % 120;
        return '<path d="M' + x + " " + y + "q40 " + (i % 2 ? -60 : 60) + " 90 0t90 " + (i % 3 * 14 - 14) + '"/>';
      }) + "</g>";
    }).join("")) },
    { id: "fries", name: "Fries, inside", price: 2, bg: "#b9731c", ink: "#fff3df", art: '<img src="assets/tex-fries.webp" alt="">' }
  ];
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
          return '<div class="pb-band" data-band="' + f.id + '" style="color:' + f.ink + '" aria-hidden="true">' +
            '<div class="pb-art" style="background:' + f.bg + '">' + f.art + '</div><p><b>' + f.name + "</b><span>" + money(f.price) + "</span></p></div>";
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
      var offs = [], order = [], squash = 0, stopSquash = null, phase = "build", timers = [], boxH = 0, bandH = 0;   // build → shut → sent
      var bands = {};
      FILLINGS.forEach(function (f) {
        var el = q('[data-band="' + f.id + '"]'), parts = el.querySelectorAll("[data-l], img");
        bands[f.id] = { f: f, el: el, label: el.querySelector("p"), parts: Array.from(parts), chip: q('[data-chip="' + f.id + '"]'), p: 0, stop: null };
      });
      function measure() { boxH = bands.patty.el.offsetHeight; bandH = boxH * .84; draw(); }   // bands overlap, so their ragged edges leave no gaps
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
      return function () {
        ro.disconnect(); timers.forEach(clearTimeout); offs.forEach(function (f) { f(); });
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
        '<div class="uz-coat" aria-hidden="true"><i></i><i></i></div>' +
        '<header class="uz-head"><span>Second Seam</span><span>Lot 208 · Houndstooth coat</span></header>' +
        '<div class="uz-copy"><h1>Nice coat.<br><em>Wait for the inside.</em></h1><p>Pull the zip.</p></div>' +
        '<div class="uz-inside" data-inside>' +
          '<div class="uz-lining" data-p></div>' +
          '<div class="uz-label" data-p><small>Second Seam · relined by hand</small><h2>Was a kilt.<br>Now a secret.</h2><p>The old lining gave up in 2019. This one is a kilt from a Leith wardrobe clear-out: seven hours, one tailor, no new cloth.</p></div>' +
          '<div class="uz-tag" data-p><b>£165</b><span>One of one · size M</span><button type="button" data-reserve>Reserve it</button><button type="button" data-zip>Zip it back up</button></div>' +
        '</div>' +
        '<svg class="uz-teeth" aria-hidden="true"><polyline data-teeth/><polyline data-teeth/><line data-shut/></svg>' +
        '<div class="uz-pull" data-pull role="slider" tabindex="0" aria-label="Zip" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>' +
      "</section>",
    start: function (host) {
      var root = host.querySelector("[data-uz]"), q = function (s) { return root.querySelector(s); };
      var inside = q("[data-inside]"), pull = q("[data-pull]"), layers = Array.from(inside.querySelectorAll("[data-p]"));
      var teeth = root.querySelectorAll("[data-teeth]"), shutLine = q("[data-shut]"), copy = q(".uz-copy"), reserve = q("[data-reserve]"), zipUp = q("[data-zip]");
      var offs = [], W = 1, H = 1, p = 0, fall = 0, stop = null, grab = null;   // p: zip travel 0-1, fall: coat dropping open 0-1
      var TOP = 9, REACH = 82;                                                  // % of the stage height the zip travels
      var RAG = [[0, 1], [.34, .7], [.7, .3]];                                  // [share of the way down, share of the V's width]

      // left edge of the opening in % (the right one mirrors it with its own delays)
      function edge(side) {
        var y = TOP + REACH * p, half = 6 + 26 * SplitGate.span(p, 0, 1);
        var pts = RAG.map(function (r, i) {
          var f = SplitGate.span(fall, (side < 0 ? i : 2 - i) * .12, .7, SplitGate.EASE.quart);
          return [50 + side * lerp(p > 0 ? half * r[1] : 0, 56, f), lerp(y * r[0], 100 * r[0], fall)];
        });
        var tip = SplitGate.span(fall, .2, .8, SplitGate.EASE.quart);
        pts.push([50 + side * 56 * tip, lerp(y, 100, fall)]);
        return pts;
      }
      function draw() {
        var l = edge(-1), r = edge(1), all = l.concat(r.slice().reverse());
        inside.style.visibility = p > 0 ? "visible" : "hidden";
        inside.style.clipPath = "polygon(" + all.map(function (c) { return c[0].toFixed(2) + "% " + c[1].toFixed(2) + "%"; }).join(",") + ")";
        [l, r].forEach(function (side, i) { teeth[i].setAttribute("points", side.map(function (c) { return (c[0] / 100 * W).toFixed(1) + "," + (c[1] / 100 * H).toFixed(1); }).join(" ")); });
        var y = (TOP + REACH * p) / 100 * H;
        shutLine.setAttribute("x1", W / 2); shutLine.setAttribute("x2", W / 2); shutLine.setAttribute("y1", y); shutLine.setAttribute("y2", H);
        shutLine.style.opacity = 1 - Math.min(1, fall * 4);
        pull.style.transform = "translate3d(" + (W / 2).toFixed(1) + "px," + (y + fall * H * .4).toFixed(1) + "px,0)";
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
      function measure() { W = root.clientWidth; H = root.clientHeight; draw(); }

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
      return function () { if (stop) stop(); ro.disconnect(); offs.forEach(function (f) { f(); }); };
    }
  };

  global.SplitGateVariants = [original, food, fashion];
})(window);
