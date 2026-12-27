/*
 * Outfit Preloader — concept variants. Same silk (cards thrown onto a pile at random angles, big letters
 * rising out of a mask in random order, a counter running up, everything shrinking away and the screen
 * wiping upward), new garments:
 *   original  preloader, plays by itself: six looks land on one pile, 000 → 100, the page is behind it (OUTFIT®)
 *   food      deal me dinner, a card game: the kitchen throws five menu cards, the counter adds up the price and
 *             the big word calls the hand like poker; turn cards down, redeal, and the wipe reveals the ticket
 *             (Patty Club)
 *   fashion   weigh-in, thrown by hand: drag or tap your old clothes onto a hanging scale, it dips and the counter
 *             shows grams; the pile shrinks into a parcel and the wipe reveals what the cloth becomes (Second Seam)
 *
 * Dishes, garments, cloth, bag and platform are photos in assets/ (dish-*, g-*, fab-*), and so is
 * every part of the scale (scale*, pan-*, pointer). Only the numbers on its dial are typed.
 *
 * window.OutfitLoaderVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  var OL = global.OutfitLoader, EASE = OL.EASE, rand = OL.rand, lerp = OL.lerp;

  function reducedMotion() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function listen(offs, el, ev, fn) { el.addEventListener(ev, fn); offs.push(function () { el.removeEventListener(ev, fn); }); }
  function many(n, fn) { var s = ""; for (var i = 0; i < n; i++) s += fn(i); return s; }
  function money(v) { return "£" + v.toFixed(2); }

  // Loads and decodes pictures before a story starts, but never holds it up for more than 2.5 s.
  function preload(names) {
    return Promise.race([
      Promise.all(names.map(function (n) { var i = new Image(); i.src = "assets/" + n + ".webp"; return i.decode().catch(function () {}); })),
      new Promise(function (r) { setTimeout(r, 2500); })
    ]);
  }

  // Runs step lists and remembers which are still going, so cleanup can stop them all.
  function player() {
    var live = new Set();
    return {
      run: function (steps, done) {
        var over = false;
        var stop = OL.run(steps, function () { over = true; live.delete(cancel); if (done) done(); }, reducedMotion());
        function cancel() { live.delete(cancel); stop(); }
        if (!over) live.add(cancel);
        return cancel;
      },
      clear: function () { Array.from(live).forEach(function (f) { f(); }); }
    };
  }

  // The masked word: set(text) sends the current letters out through the top, then the new ones rise, both in random order.
  function maskedWord(box, play) {
    var now = [], stop = null;
    function lift(l, y) { l.y = y; l.el.style.transform = "translateY(" + y + "%)"; }
    function move(list, to, gap, dur, ease, done) {
      var order = OL.shuffle(list.length);
      stop = play.run(list.map(function (l, i) {
        var from = l.y;
        return { s: order[i] * gap, d: dur, e: ease, a: function (p) { lift(l, lerp(from, to, p)); } };
      }), done);
    }
    return function set(text) {
      if (stop) stop();
      move(now, -120, .03, now.length ? .45 : 0, EASE.expoInOut, function () {
        box.style.setProperty("--n", Math.max(text.length, 6));      // the CSS fits the type size to the letter count
        now = OL.letters(box, text).map(function (el) { return { el: el, y: 110 }; });
        move(now, 0, .05, .6, EASE.power3Out);
      });
    };
  }

  // The counter: to(value, seconds) runs from whatever it shows now.
  function counter(el, play, format) {
    var shown = 0, stop = null;
    return function to(v, dur) {
      if (stop) stop();
      var from = shown;
      stop = play.run([{ s: 0, d: dur, e: EASE.circInOut, a: function (p) { shown = lerp(from, v, p); el.textContent = format(shown); } }]);
    };
  }
  function exitUp(el, at) {
    return { s: at, d: 1, e: EASE.circInOut, a: function (p) { el.style.transform = "translateY(" + (-100 * p) + "%)"; el.style.opacity = 1 - p; } };
  }
  function wipe(el, p) { el.style.clipPath = "inset(0% 0% " + (p * 100).toFixed(3) + "% 0%)"; }

  /* ============================== ORIGINAL ============================== */
  var original = {
    id: "original", label: "Original",
    concept: "Preloader: looks thrown on one pile, 000 → 100, then a wipe up",
    business: "OUTFIT® — fashion studio site",
    html:
      '<div class="demo-page">' +
        '<h1>OUTFIT®</h1>' +
        '<p>The page is visible once the loader wipes away.</p>' +
        '<button class="demo-replay" type="button">Replay</button>' +
        '<div class="ol" data-loader></div>' +
      '</div>',
    start: function (host) {
      var offs = [];
      var loader = OL.mount(host.querySelector("[data-loader]"), {
        word: "OUTFIT",
        mark: "®",
        images: [1, 2, 3, 4, 5, 6].map(function (i) { return "assets/look-0" + i + ".webp"; }),
        loop: true
      });
      listen(offs, host.querySelector(".demo-replay"), "click", function () { loader.replay(); });
      return function () { offs.forEach(function (f) { f(); }); loader.destroy(); };
    }
  };

  /* ============================== FOOD ============================== */
  // w: width of the photo on its card (% of the card). u: [width, height] when it stands on the counter at the end, a burger is about 1 high.
  var DECK = [
    { kind: "main", name: "Smash single", price: 8.5, pic: "single", w: 97, u: [1.29, .96] },
    { kind: "main", name: "Double smash", price: 10.5, pic: "double", w: 95, u: [1.29, 1.06] },
    { kind: "main", name: "Chicken club", price: 9.5, pic: "chicken", w: 96, u: [1.29, 1.06] },
    { kind: "main", name: "Garden stack", price: 9, pic: "garden", w: 96, u: [1.29, 1.06] },
    { kind: "side", name: "Skin-on fries", price: 3.5, pic: "fries", w: 94, u: [1.26, .97] },
    { kind: "side", name: "Onion rings", price: 4, pic: "rings", w: 66, u: [.86, 1.1] },
    { kind: "side", name: "House pickles", price: 3, pic: "pickles", w: 74, u: [.79, .87] },
    { kind: "drink", name: "Strawberry shake", price: 5, pic: "berry", w: 47, u: [.88, 1.6] },
    { kind: "drink", name: "Cherry cola", price: 3, pic: "cola", w: 42, u: [.68, 1.5] },
    { kind: "drink", name: "Sharp lemonade", price: 3, pic: "lemonade", w: 44, u: [.76, 1.5] },
    { kind: "sauce", name: "Burnt mustard", price: 1, pic: "mustard", w: 76, u: [.57, .53] },
    { kind: "sauce", name: "Hot ketchup", price: 1, pic: "ketchup", w: 78, u: [.59, .53] }
  ];
  function dish(d) { return '<img src="assets/dish-' + d.pic + '.webp" alt="" draggable="false">'; }
  // The big word calls the hand; the first rule that fits wins.
  var CALLS = [
    { word: "Empty", note: "All five are face down. Turn one back up or redeal.", test: function (n) { return !n.all; } },
    { word: "Date night", off: 4, note: "Two mains, two drinks. £4.00 off.", test: function (n) { return n.main > 1 && n.drink > 1; } },
    { word: "Full house", off: 3, note: "Main, side and drink. £3.00 off.", test: function (n) { return n.main && n.side && n.drink; } },
    { word: "Triple stack", note: "Three mains. We respect it.", test: function (n) { return n.main > 2; } },
    { word: "Snack flush", note: "Not a burger in sight. Bold.", test: function (n) { return !n.main; } },
    { word: "Dry run", note: "Add a drink and it’s a full house, £3.00 off.", test: function (n) { return n.side && !n.drink; } },
    { word: "No fries?", note: "Add a side and it’s a full house, £3.00 off.", test: function (n) { return n.drink; } },
    { word: "All bun", note: "A side and a drink make it a full house, £3.00 off.", test: function () { return true; } }
  ];
  var HAND = 5, REDEALS = 2;

  var food = {
    id: "food", label: "Food",
    concept: "Deal me dinner: five menu cards, one big word that calls the hand",
    business: "Patty Club — smash-burger delivery",
    html:
      '<div class="dd">' +
        '<section class="dd-ticket" data-ticket aria-labelledby="dd-up">' +
          '<div class="dd-meal"><h2 id="dd-up" tabindex="-1" data-up>Order up.</h2><div class="dd-counter" data-counter aria-hidden="true"></div></div>' +
          '<div class="dd-bill"><div class="dd-slip" data-slip><p class="dd-slip__head"><b>Patty Club</b><span>Ticket 058</span></p>' +
            '<ul data-lines></ul><p class="dd-slip__total"><span>Total</span><b data-sum></b></p>' +
            '<p class="dd-slip__foot" role="status" data-sent></p></div>' +
          '<div class="dd-actions"><button type="button" data-send></button><button type="button" class="is-quiet" data-again>Deal another hand</button></div></div>' +
        '</section>' +
        '<section class="dd-table" data-table aria-label="Deal me dinner">' +
          '<header class="dd-head"><span>Patty Club</span><p class="dd-count"><span data-count>£00.00</span></p></header>' +
          '<h1 class="dd-sr">Can’t decide? Let the kitchen deal you dinner.</h1>' +
          '<div class="dd-word" data-word aria-hidden="true"></div>' +
          '<ul class="dd-hand" data-hand>' + many(HAND, function (i) {
            return '<li style="z-index:' + (HAND - i) + '"><button type="button" class="dd-card" data-card><span class="dd-card__in">' +
              '<span class="dd-face" data-face></span><span class="dd-face dd-face--back"><i></i><img src="assets/card-back.webp" alt="" draggable="false"><b>Patty Club</b></span></span></button></li>';
          }) + '</ul>' +
          '<div class="dd-bar"><p role="status" data-note></p>' +
            '<div class="dd-actions"><button type="button" data-deal>Deal me dinner</button><button type="button" class="is-light" data-take hidden></button></div></div>' +
        '</section>' +
      '</div>',
    start: function (host) {
      var q = function (s) { return host.querySelector(s); };
      var table = q("[data-table]"), ticket = q("[data-ticket]"), hand = q("[data-hand]"), note = q("[data-note]"), count = q("[data-count]");
      var deal = q("[data-deal]"), take = q("[data-take]"), send = q("[data-send]"), sent = q("[data-sent]"), slip = q("[data-slip]"), counterTop = q("[data-counter]");
      var offs = [], play = player(), setWord = maskedWord(q("[data-word]"), play);
      var countTo = counter(count, play, function (v) { return "£" + v.toFixed(2).padStart(5, "0"); });
      var phase = "pile", busy = false, redeals = REDEALS, seen = [], piling = null, far = 0, ready = false, alive = true;      // pile → hand → ticket
      var cards = Array.from(host.querySelectorAll("[data-card]")).map(function (el) {
        return { el: el, inner: el.firstChild, face: el.querySelector("[data-face]"), item: null, down: false, stop: null,
                 pile: { x: 0, y: 0, r: rand(-20, 20) }, pose: { x: 0, y: 0, r: 0, s: 0, f: 180 } };      // f: 0 face up, 180 face down
      });

      /* ---------- poses ---------- */
      function draw(c) {
        var p = c.pose;
        c.el.style.transform = "translate3d(" + p.x.toFixed(1) + "px," + p.y.toFixed(1) + "px,0) rotate(" + p.r.toFixed(2) + "deg) scale(" + p.s.toFixed(4) + ")";
        c.inner.style.transform = "perspective(900px) rotateY(" + p.f.toFixed(1) + "deg)";
      }
      function set(c, pose) { Object.assign(c.pose, pose); draw(c); }
      function fly(c, to, at, dur, ease) {                       // starts from wherever the card is by then
        var from = null;
        return { s: at, d: dur, e: ease, a: function (p) {
          if (!from) from = Object.assign({}, c.pose);
          Object.keys(to).forEach(function (k) { c.pose[k] = lerp(from[k], to[k], p); });
          draw(c);
        } };
      }
      function measure() {
        far = hand.offsetTop + hand.offsetHeight;                // far enough up to be off the table
        cards.forEach(function (c) {
          var li = c.el.parentNode;
          c.pile.x = hand.clientWidth / 2 - li.offsetLeft - li.offsetWidth / 2;
          c.pile.y = hand.clientHeight / 2 - li.offsetTop - li.offsetHeight / 2;
        });
        if (phase === "pile" && !piling) cards.forEach(function (c) { set(c, c.pile); });
      }
      function offTable(c) { set(c, { x: c.pile.x + rand(-80, 80), y: -far, r: rand(-90, 90), s: 1.3, f: 180 }); }
      function landing() { return { x: rand(-5, 5), y: rand(-9, 9), r: rand(-7, 7), s: 1, f: 0 }; }

      /* ---------- the hand ---------- */
      function kept() { return cards.filter(function (c) { return !c.down; }); }
      function sum(list) { return list.reduce(function (s, c) { return s + c.item.price; }, 0); }
      function read() {
        var list = kept(), n = { all: list.length, main: 0, side: 0, drink: 0, sauce: 0 };
        list.forEach(function (c) { n[c.item.kind]++; });
        var call = CALLS.filter(function (r) { return r.test(n); })[0];
        return { list: list, call: call, total: sum(list) - (call.off || 0) };
      }
      function setBusy(v) {
        busy = v;
        cards.forEach(function (c) { c.el.disabled = v || phase !== "hand"; });
        [deal, take].forEach(function (b) { b.setAttribute("aria-disabled", String(v)); });      // aria only: the pressed button keeps its focus
      }
      function paint() {
        var r = read(), down = HAND - r.list.length;
        cards.forEach(function (c) {
          c.el.setAttribute("aria-label", "Keep " + c.item.name + ", " + money(c.item.price));
          c.el.setAttribute("aria-pressed", String(!c.down));
        });
        note.textContent = r.call.note;
        deal.textContent = "Redeal " + (down || "all") + " · " + redeals + " left";
        take.disabled = !r.list.length;
        take.textContent = r.list.length ? "Take it · " + money(r.total) : "Nothing to take";
        take.hidden = false;
        if (!redeals && !deal.hidden) { if (document.activeElement === deal) take.focus(); deal.hidden = true; }
      }
      function call(dur) { var r = read(); setWord(r.call.word); countTo(r.total, dur); paint(); }
      function give(c) {                                         // a card nobody has seen yet, else any that is not on the table
        var free = DECK.filter(function (d) { return !cards.some(function (x) { return x.item === d; }); });
        var fresh = free.filter(function (d) { return seen.indexOf(d) < 0; }), from = fresh.length ? fresh : free;
        c.item = from[Math.floor(Math.random() * from.length)]; seen.push(c.item); c.down = false;
        c.face.className = "dd-face dd-face--" + c.item.kind;
        c.face.style.setProperty("--w", c.item.w + "%");
        c.face.innerHTML = "<i></i><b>" + money(c.item.price) + "</b><small>" + c.item.kind + "</small><u>" + dish(c.item) + "</u><em>" + c.item.name + "</em>";
      }
      function throwIn(list, at) {                               // each landing adds its price
        var total = sum(kept().filter(function (c) { return list.indexOf(c) < 0; })), steps = [];
        list.forEach(function (c, i) {
          var t = at + i * .2;
          steps.push(fly(c, landing(), t, .6, EASE.power3Out));
          steps.push({ s: t + .3, d: 0, a: function () { total += c.item.price; countTo(total, .3); } });
        });
        return steps;
      }

      /* ---------- moves ---------- */
      function shuffleIn() {
        phase = "pile"; redeals = REDEALS; seen = [];
        cards.forEach(function (c) { c.item = null; c.down = false; c.pile.r = rand(-20, 20); c.el.setAttribute("aria-label", "Face-down card"); c.el.removeAttribute("aria-pressed"); offTable(c); });
        setBusy(false);                                          // the deal may start while the pile is still landing
        deal.hidden = false; deal.textContent = "Deal me dinner"; take.hidden = true;
        note.textContent = "Can’t decide? The kitchen deals five cards. Keep what you fancy.";
        setWord("Hungry?");
        if (!ready) { setBusy(true); return; }
        var over = false;
        piling = play.run(cards.map(function (c, i) {
          return fly(c, { x: c.pile.x, y: c.pile.y, r: c.pile.r, s: 1 }, .2 + (HAND - 1 - i) * .14, .6, EASE.power3Out);
        }), function () { over = true; piling = null; measure(); });
        if (over) piling = null;
      }
      function dealFive() {
        if (piling) { piling(); piling = null; }
        phase = "hand"; setBusy(true);
        cards.forEach(give);
        setWord(""); note.textContent = "Dealing…";
        play.run(throwIn(cards, .1), function () { setBusy(false); call(.5); });
      }
      function redeal() {
        var out = cards.filter(function (c) { return c.down; });
        if (!out.length) out = cards;
        redeals--; settle(); setBusy(true);
        setWord(""); note.textContent = "Dealing…";
        var gone = .45 + (out.length - 1) * .08;
        countTo(sum(kept().filter(function (c) { return out.indexOf(c) < 0; })), .3);
        play.run(out.map(function (c, i) {
          return fly(c, { s: 0, r: rand(-20, 20) }, (out.length - 1 - i) * .08, .45, EASE.expoInOut);
        }).concat({ s: gone, d: 0, a: function () {
          out.forEach(function (c) { give(c); offTable(c); });
          play.run(throwIn(out, 0), function () { setBusy(false); call(.5); });
        } }));
      }
      function settle() { cards.forEach(function (c) { if (c.stop) c.stop(); }); }      // a card may still be turning
      function flip(c) {
        if (c.stop) c.stop();
        c.down = !c.down;
        c.stop = play.run([fly(c, c.down ? { f: 180, s: .9, r: rand(-14, 14) } : landing(), 0, .5, EASE.power3Out)]);
        call(.4);
      }
      function takeIt() {
        var order = read(); phase = "ticket"; settle(); setBusy(true);
        q("[data-lines]").innerHTML = order.list.map(function (c) { return "<li><span>" + c.item.name + "</span><span>" + money(c.item.price) + "</span></li>"; }).join("") +
          (order.call.off ? '<li class="is-off"><span>' + order.call.word + "</span><span>−" + money(order.call.off) + "</span></li>" : "");
        q("[data-sum]").textContent = money(order.total);
        counterTop.style.setProperty("--sum", order.list.reduce(function (s, c) { return s + c.item.u[0]; }, 0));
        counterTop.innerHTML = order.list.map(function (c) { return '<u style="--uw:' + c.item.u[0] + ";--uh:" + c.item.u[1] + '">' + dish(c.item) + "</u>"; }).join("");
        paintSent(false);
        setWord("");
        var last = .6 + (HAND - 1) * .1, up = last * .3;
        play.run(cards.map(function (c, i) {
          return fly(c, { s: 0, r: rand(-20, 20) }, (HAND - 1 - i) * .1, .6, EASE.expoInOut);
        }).concat(exitUp(count, 0),
          { s: up, d: 1.4, e: EASE.power2InOut, a: function (p) { wipe(table, p); } },
          { s: up + .3, d: 1.1, e: EASE.power3Out, a: function (p) { slip.style.transform = "translate3d(0," + (-60 * (1 - p)).toFixed(2) + "%,0)"; } },
          Array.from(counterTop.children).map(function (el, i) {     // what was on the cards lands on the counter
            return { s: up + .45 + i * .09, d: .7, e: EASE.power3Out, a: function (p) { el.style.transform = "translate3d(0," + (-70 * (1 - p)).toFixed(2) + "%,0)"; el.style.opacity = Math.min(1, p * 2); } };
          })
        ), function () { show(ticket); q("[data-up]").focus({ preventScroll: true }); });
      }
      function paintSent(v) {
        send.setAttribute("aria-pressed", String(v));
        send.textContent = v ? "Sent. Cancel it?" : "Send to the grill";
        sent.textContent = v ? "On the grill · ready in 11 min" : "Not sent yet";
      }
      function show(el) {                                        // only the visible scene can be reached
        table.inert = el !== table; ticket.inert = el !== ticket;
        table.style.visibility = el === table ? "visible" : "hidden";
      }
      function again() {
        cards.forEach(offTable);
        count.style.transform = count.style.opacity = "";
        countTo(0, 0);
        show(table); setBusy(true);
        play.run([{ s: 0, d: .9, e: EASE.power2InOut, a: function (p) { wipe(table, 1 - p); } }], function () { shuffleIn(); deal.focus({ preventScroll: true }); });
      }

      listen(offs, deal, "click", function () { if (!busy) { if (phase === "pile") dealFive(); else redeal(); } });
      listen(offs, take, "click", function () { if (!busy) takeIt(); });
      cards.forEach(function (c) { listen(offs, c.el, "click", function () { flip(c); }); });
      listen(offs, send, "click", function () { paintSent(send.getAttribute("aria-pressed") !== "true"); });
      listen(offs, q("[data-again]"), "click", again);
      var ro = new ResizeObserver(measure); ro.observe(hand);
      measure(); show(table); shuffleIn();
      preload(["card-back"].concat(DECK.map(function (d) { return "dish-" + d.pic; }))).then(function () { if (alive) { ready = true; shuffleIn(); } });
      return function () { alive = false; ro.disconnect(); play.clear(); offs.forEach(function (f) { f(); }); };
    }
  };

  /* ============================== FASHION ============================== */
  // Every photo is a square sheet with the garment and its shadow on it. w, h: what the garment fills of that square.
  var GARMENTS = [
    { id: "denim", pic: "jeans", name: "Jeans", word: "Denim", grams: 640, turns: "a tool roll", w: .38, h: .93 },
    { id: "wool", pic: "jumper", name: "Jumper", word: "Lambswool", grams: 520, turns: "two pairs of mittens", w: .73, h: .82 },
    { id: "tweed", pic: "skirt", name: "Skirt", word: "Tweed", grams: 380, turns: "a flat cap", w: .68, h: .65 },
    { id: "flannel", pic: "shirt", name: "Shirt", word: "Flannel", grams: 290, turns: "a cushion cover", w: .66, h: .84 },
    { id: "satin", pic: "slip", name: "Slip dress", word: "Satin", grams: 210, turns: "a coat lining", w: .38, h: .93 },
    { id: "cotton", pic: "tee", name: "T-shirt", word: "Cotton", grams: 180, turns: "pocket linings", w: .72, h: .76 }
  ], PARCEL = { w: .74, h: .8 };
  var KILO = 9, FULL = 2400;                                     // £ per kilo, grams in one turn of the dial: its 96 marks are 25 g each
  var MOST = GARMENTS.reduce(function (s, g) { return s + g.grams; }, 0);
  function grams(v) { return Math.round(v).toLocaleString("en-GB"); }
  function sheet(name) { return '<img src="assets/g-' + name + '.webp" alt="" draggable="false">'; }
  function dialFace() {                                          // the marks are on the photo; only the numbers are typed on it
    return '<svg viewBox="0 0 200 200">' + many(FULL / 300, function (i) {
      var a = i * 300 / FULL * Math.PI * 2;
      return '<text x="' + (100 + Math.sin(a) * 53).toFixed(1) + '" y="' + (104 - Math.cos(a) * 55).toFixed(1) + '">' + i * 300 + "</text>";
    }) + "</svg>";
  }

  var fashion = {
    id: "fashion", label: "Fashion",
    concept: "Weigh-in: throw old clothes on a scale that dips and counts grams",
    business: "Second Seam — circular resale & repair",
    html:
      '<div class="wi">' +
        '<section class="wi-after" data-after aria-labelledby="wi-h2">' +
          '<h2 id="wi-h2" tabindex="-1" data-title></h2>' +
          '<ul class="wi-strip" data-strip></ul>' +
          '<div class="wi-pay"><p role="status" data-credit></p><div class="wi-actions"><button type="button" data-save></button><button type="button" class="is-quiet" data-more>Weigh more</button></div></div>' +
        '</section>' +
        '<section class="wi-stage" data-stage aria-label="Weigh-in">' +
          '<header class="wi-head"><span>Second Seam</span><span>Drop-off counter</span></header>' +
          '<div class="wi-scale" data-scale aria-hidden="true">' +
            '<div class="wi-pan" data-dip><i class="wi-rod"></i><i class="wi-rod"></i><i class="wi-tray"></i></div>' +
            '<i class="wi-anchor" data-anchor></i>' +
          '</div>' +
          '<div class="wi-bag" data-bag>' +
            '<h1 class="wi-sr">Weigh in your old clothes</h1>' +
            '<div class="wi-word" data-word aria-hidden="true"></div>' +
            '<ul class="wi-slots">' + GARMENTS.map(function (g) {
              return '<li><button type="button" class="wi-slot" data-slot><span class="wi-ghost">' + sheet(g.pic) + "</span><span>" + g.name + "</span></button></li>";
            }).join("") + '</ul>' +
            '<div class="wi-actions"><button type="button" data-pack disabled></button><p class="wi-note" role="status" data-note></p></div>' +
          '</div>' +
          '<div class="wi-pile" data-pile aria-hidden="true">' + GARMENTS.map(function (g) { return '<div class="wi-g" data-g>' + sheet(g.pic) + "</div>"; }).join("") +
            '<div class="wi-g wi-parcel" data-parcel>' + sheet("parcel") + '<p><b>Second Seam</b>Drop-off</p></div></div>' +
          '<div class="wi-scale wi-scale--front" aria-hidden="true">' +
            '<div class="wi-pan" data-dip><i class="wi-spring"></i><i class="wi-hook"></i><i class="wi-tray"></i><i class="wi-rod"></i><i class="wi-rod"></i></div>' +
            '<div class="wi-dial"><div class="wi-print">' + dialFace() + '<small>grams</small><p class="wi-count"><span data-count>0000</span></p><div class="wi-point"><i class="wi-needle" data-needle></i></div><i class="wi-hub"></i></div></div>' +
          '</div>' +
        '</section>' +
      '</div>',
    start: function (host) {
      var q = function (s) { return host.querySelector(s); };
      var stage = q("[data-stage]"), after = q("[data-after]"), bag = q("[data-bag]"), scale = q("[data-scale]"), anchor = q("[data-anchor]"), needle = q("[data-needle]");
      var pack = q("[data-pack]"), note = q("[data-note]"), save = q("[data-save]"), credit = q("[data-credit]"), strip = q("[data-strip]"), count = q("[data-count]"), pile = q("[data-pile]");
      var pans = host.querySelectorAll("[data-dip]"), slots = host.querySelectorAll("[data-slot]"), els = host.querySelectorAll("[data-g]");
      var offs = [], play = player(), setWord = maskedWord(q("[data-word]"), play);
      var countTo = counter(count, play, function (v) { return String(Math.round(v)).padStart(4, "0"); });
      var things = GARMENTS.map(function (g, i) { return thing(els[i], g, slots[i]); }), parcel = thing(q("[data-parcel]"), null, null);
      var onScale = [], total = 0, busy = false, top = 1;        // onScale: landed garments, oldest first
      var size = 1, reach = 0, box = null, at = { x: 0, y: 0 };  // garment size, how far a full scale dips, scale area, middle of the platform (px in the stage)
      var dip = 0, speed = 0, raf = 0, last = 0;

      function thing(el, g, slot) {
        return { el: el, g: g, slot: slot, state: "home", stop: null, spot: { x: 0, y: 0, r: 0 }, home: { x: 0, y: 0, s: .4 }, pose: { x: 0, y: 0, r: 0, s: 0, on: 0 } };   // on: 1 = moves with the pan
      }

      /* ---------- drawing ---------- */
      function draw(t) {
        var p = t.pose;
        t.el.style.transform = "translate3d(" + (p.x - size / 2).toFixed(1) + "px," + (p.y + dip * reach * p.on - size / 2).toFixed(1) + "px,0) rotate(" + p.r.toFixed(2) + "deg) scale(" + p.s.toFixed(4) + ")";
      }
      function set(t, pose) { Object.assign(t.pose, pose); draw(t); }
      function drawScale() {
        pans.forEach(function (p) { p.style.transform = "translate3d(0," + (dip * reach).toFixed(2) + "px,0)"; });
        needle.style.transform = "rotate(" + (dip * MOST / FULL * 360 + .9).toFixed(2) + "deg)";
        things.concat(parcel).forEach(function (t) { if (t.pose.on) draw(t); });
      }
      // the pan hangs on a spring: every landing gives it a knock, then it settles at the new weight
      function wake(knock) {
        if (reducedMotion()) { dip = total / MOST; speed = 0; drawScale(); return; }
        speed += knock;
        if (!raf) { last = performance.now(); raf = requestAnimationFrame(swing); }
      }
      function swing(now) {
        var left = Math.min(.05, Math.max(0, (now - last) / 1000)), to = total / MOST;
        last = now;
        while (left > 0) { var dt = Math.min(.008, left); speed += ((to - dip) * 170 - speed * 9) * dt; dip += speed * dt; left -= dt; }
        var still = Math.abs(speed) < .002 && Math.abs(to - dip) < .0005;
        if (still) { dip = to; speed = 0; }
        drawScale();
        raf = still ? 0 : requestAnimationFrame(swing);
      }
      function measure() {
        var s = stage.getBoundingClientRect(), a = anchor.getBoundingClientRect(), r = scale.getBoundingClientRect();
        size = parcel.el.offsetWidth; reach = r.height * .07;
        at = { x: a.left - s.left, y: a.top - s.top };
        box = { l: r.left - s.left, r: r.right - s.left, t: r.top - s.top, b: r.bottom - s.top };
        things.forEach(function (t) {
          var b = t.slot.firstChild.getBoundingClientRect();
          t.home = { x: b.left - s.left + b.width / 2, y: b.top - s.top + b.height / 2, s: b.height / size };
          if (t.state === "home" && !t.stop) set(t, { x: t.home.x, y: t.home.y, s: t.home.s, r: 0, on: 0 });
          if (t.state === "on") set(t, spotOf(t));
        });
        if (parcel.state === "on") set(parcel, spotOf(parcel));
        drawScale();
      }
      function stand(t, r) {                                     // height of the middle of a garment that touches the platform at angle r
        var g = t.g || PARCEL, a = Math.abs(r) * Math.PI / 180;
        return -(Math.sin(a) * g.w + Math.cos(a) * g.h) / 2 + .03;
      }
      function spotOf(t) { return { x: at.x + t.spot.x * size, y: at.y + t.spot.y * size, r: t.spot.r, on: 1 }; }

      /* ---------- throwing ---------- */
      function fly(t, to, dur, hop, extra) {
        var from = Object.assign({}, t.pose), over = false;
        if (t.stop) t.stop();
        t.stop = play.run([{ s: 0, d: dur, e: EASE.power3Out, a: function (p) {
          Object.keys(to).forEach(function (k) { t.pose[k] = lerp(from[k], to[k], p); });
          t.pose.y -= Math.sin(p * Math.PI) * hop;               // a small arc
          draw(t);
        } }].concat(extra || []), function () { over = true; t.stop = null; });
        if (over) t.stop = null;                                 // reduced motion: it is already there
      }
      function mark(t, on) {
        t.slot.classList.toggle("is-on", on);
        t.slot.lastChild.textContent = on ? "Take back" : t.g.name;
        t.slot.setAttribute("aria-label", on ? "Take back: " + t.g.name : t.g.name);
      }
      function throwOn(t) {
        t.state = "air"; t.el.style.zIndex = ++top;
        var r = rand(-20, 20);
        t.spot = { x: rand(-.34, .34), y: stand(t, r), r: r };
        mark(t, true);
        fly(t, Object.assign({ s: 1 }, spotOf(t)), .6, size * .25, { s: .3, d: 0, a: function () { land(t); } });
      }
      function land(t) { t.state = "on"; onScale.push(t); weigh(t.g.grams / 90); }
      function takeBack(t) {
        var was = onScale.indexOf(t);
        t.state = "home"; mark(t, false);
        if (was > -1) { onScale.splice(was, 1); weigh(-t.g.grams / 160); }
        goHome(t);
      }
      function goHome(t) { t.state = "home"; fly(t, { x: t.home.x, y: t.home.y, s: t.home.s, r: 0, on: 0 }, .6, 0); }
      function weigh(knock) {
        total = onScale.reduce(function (s, t) { return s + t.g.grams; }, 0);
        countTo(total, .7); wake(knock);
        setWord(onScale.length ? onScale[onScale.length - 1].g.word : "Weigh-in");
        paint();
      }
      function worth() { return money(total / 1000 * KILO); }
      function paint() {
        note.textContent = total ? grams(total) + " g so far, worth " + worth() + " in credit." : "Throw what you no longer wear onto the scale. We pay " + money(KILO) + " a kilo.";
        pack.disabled = !total;
        pack.textContent = total ? "Parcel it up" : "Nothing on the scale";
      }

      /* ---------- the end ---------- */
      function parcelUp() {
        busy = true; bag.inert = true;
        things.forEach(function (t) { if (t.state === "air") { t.stop(); t.stop = null; set(t, Object.assign({ s: 1 }, spotOf(t))); land(t); } });
        pack.textContent = "Folding it over…";
        fillAfter();
        setWord("Parcelled");
        parcel.state = "on"; parcel.spot = { x: 0, y: stand(parcel, 0), r: rand(-3, 3) };
        parcel.el.style.zIndex = ++top;
        set(parcel, spotOf(parcel));
        var n = onScale.length, tied = .6 + (n - 1) * .1, up = tied + 1.1, turn = rand(-20, 20), steps = [];
        onScale.forEach(function (t, i) {
          var from = Object.assign({}, t.pose), r = rand(-20, 20);
          steps.push({ s: (n - 1 - i) * .1, d: .6, e: EASE.expoInOut, a: function (p) {      // top garment first, into the parcel
            t.pose.x = lerp(from.x, parcel.pose.x, p); t.pose.y = lerp(from.y, parcel.pose.y, p);
            t.pose.r = lerp(from.r, r, p); t.pose.s = 1 - p; draw(t);
          } });
        });
        steps.push({ s: tied * .5, d: .6, e: EASE.expoInOut, a: function (p) { parcel.pose.s = p; parcel.pose.r = lerp(turn, parcel.spot.r, p); draw(parcel); } });
        steps.push({ s: tied * .5 + .5, d: 0, a: function () { wake(3); } });
        steps.push({ s: up - .35, d: 0, a: function () { setWord(""); } });
        steps.push(exitUp(count, up - .35));
        steps.push({ s: up - .2, d: .6, e: EASE.expoInOut, a: function (p) { parcel.pose.s = 1 - p; draw(parcel); } });
        steps.push({ s: up, d: 1.4, e: EASE.power2InOut, a: function (p) { wipe(stage, p); } });
        Array.from(strip.querySelectorAll("i")).forEach(function (bar, i) {
          steps.push({ s: up + .35 + i * .08, d: .9, e: EASE.power3Out, a: function (p) { bar.style.clipPath = "inset(" + (100 * (1 - p)).toFixed(2) + "% 0% 0% 0%)"; } });
        });
        play.run(steps, function () { busy = false; show(after); q("[data-title]").focus({ preventScroll: true }); });
      }
      function fillAfter() {                                     // each strip of cloth is as wide as its share of the weight
        q("[data-title]").textContent = grams(total) + " grams, back to work.";
        strip.innerHTML = onScale.slice().sort(function (a, b) { return b.g.grams - a.g.grams; }).map(function (t) {
          return '<li style="flex-grow:' + t.g.grams + '"><i style="background-image:url(assets/fab-' + t.g.id + '.webp)"></i><p>' + t.g.name + " → <b>" + t.g.turns + "</b><small>" + t.g.grams + " g</small></p></li>";
        }).join("");
        paintSaved(false);
      }
      function paintSaved(v) {
        save.setAttribute("aria-pressed", String(v));
        save.textContent = v ? "Saved. Donate it instead?" : "Keep " + worth() + " credit";
        credit.textContent = v ? worth() + " is on your account. It never expires." : worth() + " goes to our free repair café unless you keep it.";
      }
      function show(el) {                                        // only the visible scene can be reached
        stage.inert = el !== stage; after.inert = el !== after;
        stage.style.visibility = el === stage ? "visible" : "hidden";
      }
      function reset() {
        onScale = []; total = 0; dip = 0; speed = 0;
        parcel.state = "home"; set(parcel, { s: 0, on: 0 });
        things.forEach(function (t) { t.state = "home"; mark(t, false); set(t, { x: t.home.x, y: t.home.y, s: t.home.s, r: 0, on: 0 }); });
        count.style.transform = count.style.opacity = "";
        countTo(0, 0); drawScale(); paint();
      }
      function more() {
        reset(); show(stage); bag.inert = false; busy = true;
        play.run([{ s: 0, d: .9, e: EASE.power2InOut, a: function (p) { wipe(stage, 1 - p); } }], function () { busy = false; setWord("Weigh-in"); slots[0].focus({ preventScroll: true }); });
      }

      /* ---------- hands ---------- */
      things.forEach(function (t) {
        var grab = null, dragged = false;
        listen(offs, t.slot, "pointerdown", function (e) {
          dragged = false;
          if (busy || e.button || t.state !== "home") return;
          t.slot.setPointerCapture(e.pointerId);                 // on press: a quick flick can leave the slot before its first move
          grab = { id: e.pointerId, x: e.clientX, y: e.clientY, px: t.pose.x, py: t.pose.y, lx: e.clientX, ly: e.clientY, lt: e.timeStamp, vx: 0, vy: 0 };
        });
        listen(offs, t.slot, "pointermove", function (e) {
          if (!grab || e.pointerId !== grab.id) return;
          var dx = e.clientX - grab.x, dy = e.clientY - grab.y, dt = Math.max(1, e.timeStamp - grab.lt);
          if (!dragged) {
            if (Math.hypot(dx, dy) < 6) return;
            dragged = true;
            if (t.stop) { t.stop(); t.stop = null; }
            t.el.style.zIndex = ++top;
          }
          grab.vx = lerp(grab.vx, (e.clientX - grab.lx) / dt, .5); grab.vy = lerp(grab.vy, (e.clientY - grab.ly) / dt, .5);
          grab.lx = e.clientX; grab.ly = e.clientY; grab.lt = e.timeStamp;
          set(t, { x: grab.px + dx, y: grab.py + dy, r: Math.max(-18, Math.min(18, grab.vx * 12)), s: lerp(t.home.s, 1, Math.min(1, Math.hypot(dx, dy) / 120)), on: 0 });
        });
        function release(e) {
          if (!grab || e.pointerId !== grab.id) return;
          var g = grab, idle = e.timeStamp - g.lt > 80 ? 0 : 220;              // a flick carries on for 220 ms worth of its speed
          grab = null;
          if (!dragged) return;
          var x = t.pose.x + g.vx * idle, y = t.pose.y + g.vy * idle;
          var hit = [[t.pose.x, t.pose.y], [x, y]].some(function (p) { return p[0] > box.l && p[0] < box.r && p[1] > box.t && p[1] < box.b; });
          if (hit && !busy && e.type === "pointerup") throwOn(t); else goHome(t);
        }
        listen(offs, t.slot, "pointerup", release);
        listen(offs, t.slot, "pointercancel", release);
        listen(offs, t.slot, "click", function () {
          if (dragged) { dragged = false; return; }              // the click that follows a drag
          if (busy) return;
          if (t.state === "home") throwOn(t); else takeBack(t);
        });
      });
      listen(offs, pack, "click", function () { if (!busy) parcelUp(); });
      listen(offs, save, "click", function () { paintSaved(save.getAttribute("aria-pressed") !== "true"); });
      listen(offs, q("[data-more]"), "click", function () { if (!busy) more(); });

      var ro = new ResizeObserver(measure), alive = true;
      ro.observe(stage);
      document.fonts.ready.then(function () { if (alive) measure(); });
      measure(); reset(); show(stage); setWord("Weigh-in");
      preload(GARMENTS.map(function (g) { return "g-" + g.pic; }).concat("g-parcel", "scale", "scale-hook", "scale-hub", "scale-rod", "pointer", "pan-back", "pan-front")).then(function () {
        if (!alive) return;
        pile.classList.add("is-ready");
        preload(GARMENTS.map(function (g) { return "fab-" + g.id; }));      // for the last scene
      });
      return function () { alive = false; ro.disconnect(); cancelAnimationFrame(raf); play.clear(); offs.forEach(function (f) { f(); }); };
    }
  };

  global.OutfitLoaderVariants = [original, food, fashion];
})(window);
