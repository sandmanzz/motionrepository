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
 * window.OutfitLoaderVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  var OL = global.OutfitLoader, EASE = OL.EASE, rand = OL.rand, lerp = OL.lerp;

  function reducedMotion() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function listen(offs, el, ev, fn) { el.addEventListener(ev, fn); offs.push(function () { el.removeEventListener(ev, fn); }); }
  function many(n, fn) { var s = ""; for (var i = 0; i < n; i++) s += fn(i); return s; }
  function money(v) { return "£" + v.toFixed(2); }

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
  // Card art, drawn on a 100 × 100 sheet.
  function rect(x, y, w, h, r, fill) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '"/>'; }
  function burger(layers) {
    var h = layers.reduce(function (s, l) { return s + l[1]; }, 0), y = 50 - (h - 12) / 2, top = y;
    var fill = layers.map(function (l) { var r = rect(l[2] || 14, y, 100 - 2 * (l[2] || 14), l[1] + 1, l[1] / 2, l[0]); y += l[1]; return r; }).join("");
    return '<path d="M16 ' + top + "Q16 " + (top - 28) + " 50 " + (top - 28) + "T84 " + top + 'Z" fill="#d98a3d"/>' +
      [[36, 12], [50, 18], [64, 12], [43, 8], [57, 8]].map(function (s) { return '<ellipse cx="' + s[0] + '" cy="' + (top - s[1]) + '" rx="2.6" ry="1.5" fill="#fff3df"/>'; }).join("") +
      fill + '<path d="M16 ' + y + "H84V" + (y + 5) + "Q84 " + (y + 14) + " 74 " + (y + 14) + "H26Q16 " + (y + 14) + " 16 " + (y + 5) + 'Z" fill="#c9772c"/>';
  }
  function cup(drink, extra) {
    return (extra || "") + '<path d="M58 34 66 6l8 3" fill="none" stroke="#d7261e" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M28 30H72L66 90H34Z" fill="#fff"/><path d="M30 42H70L65.500 86H34.500Z" fill="' + drink + '"/>' + rect(24, 26, 52, 8, 4, "#2b1a12");
  }
  function bottle(color, cap) {
    return '<path d="M44 26h12l6 16v44a6 6 0 0 1-6 6H44a6 6 0 0 1-6-6V42Z" fill="' + color + '"/>' +
      '<path d="M46 26 49 8h2l3 18Z" fill="' + cap + '"/>' + rect(38, 52, 24, 22, 0, "#fff3df") + rect(43, 60, 14, 5, 2, color);
  }
  var RINGS = [[36, 60, 20], [64, 62, 18], [50, 36, 19]], PICKLES = [[34, 36], [64, 40], [46, 68]];
  var DECK = [
    { kind: "main", name: "Smash single", price: 8.5, art: burger([["#7fa03a", 5, 11], ["#4a2113", 11], ["#ffe98f", 5, 12]]) },
    { kind: "main", name: "Double smash", price: 10.5, art: burger([["#4a2113", 10], ["#ffe98f", 5, 12], ["#4a2113", 10], ["#ffe98f", 5, 12]]) },
    { kind: "main", name: "Chicken club", price: 9.5, art: burger([["#7fa03a", 6, 11], ["#e8a33a", 14, 12], ["#d7261e", 5]]) },
    { kind: "main", name: "Halloumi stack", price: 9, art: burger([["#d7261e", 5], ["#fff3df", 8, 12], ["#7fa03a", 5, 11], ["#fff3df", 8, 12]]) },
    { kind: "side", name: "Skin-on fries", price: 3.5, art: many(7, function (i) { return '<rect x="' + (25 + i * 7.3) + '" y="' + (16 + i * 7 % 13) + '" width="6" height="50" fill="' + (i % 2 ? "#f2b705" : "#ffd042") + '" transform="rotate(' + (i * 4 - 12) + ' 50 80)"/>'; }) + '<path d="M22 46Q50 60 78 46L70 92H30Z" fill="#fff3df"/><path d="M42 54h16l-2 38H44Z" fill="#2b1a12"/>' },
    { kind: "side", name: "Onion rings", price: 4, art: RINGS.map(function (r) { return '<circle cx="' + r[0] + '" cy="' + r[1] + '" r="' + r[2] + '" fill="none" stroke="#f2b705" stroke-width="9"/><circle cx="' + r[0] + '" cy="' + r[1] + '" r="' + r[2] + '" fill="none" stroke="#ffe08a" stroke-width="2" stroke-dasharray="5 9"/>'; }).join("") },
    { kind: "side", name: "Fried pickles", price: 3, art: PICKLES.map(function (c) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="19" fill="#5d7a26"/><circle cx="' + c[0] + '" cy="' + c[1] + '" r="15" fill="#c5d86a"/>' + many(6, function (j) { return '<ellipse cx="' + (c[0] + Math.cos(j * 1.047) * 8).toFixed(1) + '" cy="' + (c[1] + Math.sin(j * 1.047) * 8).toFixed(1) + '" rx="2.400" ry="1.600" fill="#7fa03a"/>'; }); }).join("") },
    { kind: "drink", name: "Strawberry shake", price: 5, art: cup("#f08fb0", '<path d="M28 28Q30 8 50 10T72 28Z" fill="#fff"/>') },
    { kind: "drink", name: "Cherry cola", price: 3, art: cup("#5a1712") },
    { kind: "drink", name: "Sharp lemonade", price: 3, art: cup("#ffd042", '<circle cx="30" cy="26" r="13" fill="#f2b705"/><circle cx="30" cy="26" r="9" fill="#ffe08a"/>') },
    { kind: "sauce", name: "Burnt mustard", price: 1, art: bottle("#f2b705", "#fff3df") },
    { kind: "sauce", name: "Hot ketchup", price: 1, art: bottle("#d7261e", "#fff3df") }
  ];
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
          '<h2 id="dd-up" tabindex="-1" data-up>Order up.</h2>' +
          '<div class="dd-slip" data-slip><p class="dd-slip__head"><b>Patty Club</b><span>Ticket 058</span></p>' +
            '<ul data-lines></ul><p class="dd-slip__total"><span>Total</span><b data-sum></b></p>' +
            '<p class="dd-slip__foot" role="status" data-sent></p></div>' +
          '<div class="dd-actions"><button type="button" data-send></button><button type="button" class="is-quiet" data-again>Deal another hand</button></div>' +
        '</section>' +
        '<section class="dd-table" data-table aria-label="Deal me dinner">' +
          '<header class="dd-head"><span>Patty Club</span><p class="dd-count"><span data-count>£00.00</span></p></header>' +
          '<h1 class="dd-sr">Can’t decide? Let the kitchen deal you dinner.</h1>' +
          '<div class="dd-word" data-word aria-hidden="true"></div>' +
          '<ul class="dd-hand" data-hand>' + many(HAND, function (i) {
            return '<li style="z-index:' + (HAND - i) + '"><button type="button" class="dd-card" data-card><span class="dd-card__in">' +
              '<span class="dd-face" data-face></span><span class="dd-face dd-face--back"><i></i></span></span></button></li>';
          }) + '</ul>' +
          '<div class="dd-bar"><p role="status" data-note></p>' +
            '<div class="dd-actions"><button type="button" data-deal>Deal me dinner</button><button type="button" class="is-light" data-take hidden></button></div></div>' +
        '</section>' +
      '</div>',
    start: function (host) {
      var q = function (s) { return host.querySelector(s); };
      var table = q("[data-table]"), ticket = q("[data-ticket]"), hand = q("[data-hand]"), note = q("[data-note]"), count = q("[data-count]");
      var deal = q("[data-deal]"), take = q("[data-take]"), send = q("[data-send]"), sent = q("[data-sent]"), slip = q("[data-slip]");
      var offs = [], play = player(), setWord = maskedWord(q("[data-word]"), play);
      var countTo = counter(count, play, function (v) { return "£" + v.toFixed(2).padStart(5, "0"); });
      var phase = "pile", busy = false, redeals = REDEALS, seen = [], piling = null, far = 0;      // pile → hand → ticket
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
        c.face.innerHTML = "<b>" + money(c.item.price) + '</b><svg viewBox="0 0 100 100" aria-hidden="true">' + c.item.art + "</svg><em>" + c.item.name + "</em>";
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
        paintSent(false);
        setWord("");
        var last = .6 + (HAND - 1) * .1, up = last * .3;
        play.run(cards.map(function (c, i) {
          return fly(c, { s: 0, r: rand(-20, 20) }, (HAND - 1 - i) * .1, .6, EASE.expoInOut);
        }).concat(exitUp(count, 0),
          { s: up, d: 1.4, e: EASE.power2InOut, a: function (p) { wipe(table, p); } },
          { s: up + .3, d: 1.1, e: EASE.power3Out, a: function (p) { slip.style.transform = "translate3d(0," + (-60 * (1 - p)).toFixed(2) + "%,0)"; } }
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
      return function () { ro.disconnect(); play.clear(); offs.forEach(function (f) { f(); }); };
    }
  };

  /* ============================== FASHION ============================== */
  // Garments are flat cut-outs on a 200 × 200 sheet: a photo of the cloth clipped to a pattern piece, plus seams.
  var GARMENTS = [
    { id: "denim", name: "Jeans", word: "Denim", grams: 640, turns: "a tool roll",
      cut: "M58 14H142L158 188H112L101 78 88 188H42Z", seams: "M57 30H143M100 30V78M62 34Q66 54 84 52M138 34Q134 54 116 52M45 180H88M113 180H156" },
    { id: "wool", name: "Jumper", word: "Lambswool", grams: 520, turns: "two pairs of mittens",
      cut: "M66 26 82 20Q100 34 118 20L134 26Q158 32 166 58L192 148 164 158 144 100V184H56V100L36 158 8 148 34 58Q42 32 66 26Z", seams: "M80 26Q100 42 120 26M56 170H144M144 100 146 70M56 100 54 70M12 136 39 146M188 136 161 146" },
    { id: "tweed", name: "Skirt", word: "Tweed", grams: 380, turns: "a flat cap",
      cut: "M66 26H134L178 172Q100 194 22 172Z", seams: "M64 42H136M100 42V182M82 42 60 180M118 42 140 180" },
    { id: "flannel", name: "Shirt", word: "Flannel", grams: 290, turns: "a cushion cover",
      cut: "M70 24 88 16 100 28 112 16 130 24Q152 30 160 54L184 146 158 154 142 104V176Q100 194 58 176V104L42 154 16 146 40 54Q48 30 70 24Z", seams: "M100 28V184M88 16 82 36 100 28 118 36 112 16M20 134 46 142M180 134 154 142M114 68H134V90H114Z" },
    { id: "satin", name: "Slip dress", word: "Satin", grams: 210, turns: "a coat lining",
      cut: "M66 58Q84 72 100 58 116 72 134 58L138 98 164 188Q100 200 36 188L62 98ZM65 60 69 12H72L70 62ZM130 62 128 12H131L135 60Z", seams: "M62 98Q100 110 138 98M42 180Q100 192 158 180" },
    { id: "cotton", name: "T-shirt", word: "Cotton", grams: 180, turns: "pocket linings",
      cut: "M62 28 82 20Q100 38 118 20L138 28 188 64 166 96 146 82V184H54V82L34 96 12 64Z", seams: "M78 24Q100 48 122 24M54 176H146M146 82 142 50M54 82 58 50M29 88 18 71M171 88 182 71" }
  ];
  var KILO = 9, FULL = 2500, SWEEP = 300;                        // £ per kilo, grams on a full dial, degrees it covers
  var MOST = GARMENTS.reduce(function (s, g) { return s + g.grams; }, 0);
  function grams(v) { return Math.round(v).toLocaleString("en-GB"); }
  function cloth(g) {
    return '<svg viewBox="0 0 200 200"><clipPath id="wi-' + g.id + '"><path d="' + g.cut + '"/></clipPath>' +
      '<image href="assets/fab-' + g.id + '.webp" width="200" height="200" clip-path="url(#wi-' + g.id + ')"/>' +
      '<path class="wi-edge" d="' + g.cut + '"/><path class="wi-seam" d="' + g.seams + '"/></svg>';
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
            '<div class="wi-pan wi-pan--back" data-dip><svg viewBox="0 0 400 600"><path d="M200 0 30 512M200 0 370 512"/><ellipse cx="200" cy="512" rx="178" ry="16"/></svg></div>' +
            '<i class="wi-anchor" data-anchor></i>' +
          '</div>' +
          '<div class="wi-bag" data-bag>' +
            '<h1 class="wi-sr">Weigh in your old clothes</h1>' +
            '<div class="wi-word" data-word aria-hidden="true"></div>' +
            '<p class="wi-note" role="status" data-note></p>' +
            '<ul class="wi-slots">' + GARMENTS.map(function (g) {
              return '<li><button type="button" class="wi-slot" data-slot><svg viewBox="0 0 200 200" aria-hidden="true"><path d="' + g.cut + '"/></svg><span>' + g.name + "</span></button></li>";
            }).join("") + '</ul>' +
            '<div class="wi-actions"><button type="button" data-pack disabled></button></div>' +
          '</div>' +
          '<div class="wi-pile" aria-hidden="true">' + GARMENTS.map(function (g) { return '<div class="wi-g" data-g>' + cloth(g) + "</div>"; }).join("") +
            '<div class="wi-g wi-parcel" data-parcel><svg viewBox="0 0 200 200"><rect x="22" y="46" width="156" height="118" rx="3"/><path d="M22 105H178M100 46V164M100 105Q76 78 84 96T100 105Q126 78 116 96T100 105"/><rect class="wi-parcel__tag" x="122" y="120" width="42" height="26" rx="2"/></svg></div></div>' +
          '<div class="wi-scale wi-scale--front" aria-hidden="true">' +
            '<div class="wi-pan" data-dip><svg viewBox="0 0 400 600"><path class="wi-lip" d="M22 512Q200 540 378 512L352 556Q200 580 48 556Z"/></svg></div>' +
            '<div class="wi-dial"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="97"/>' + many(26, function (i) {
              return '<path d="M100 8V' + (i % 5 ? 15 : 22) + '" transform="rotate(' + (i * SWEEP / 25 - SWEEP / 2) + ' 100 100)"/>';
            }) + '</svg><i class="wi-needle" data-needle></i><p class="wi-count"><span data-count>0000</span></p><small>grams</small></div>' +
          '</div>' +
        '</section>' +
      '</div>',
    start: function (host) {
      var q = function (s) { return host.querySelector(s); };
      var stage = q("[data-stage]"), after = q("[data-after]"), bag = q("[data-bag]"), scale = q("[data-scale]"), anchor = q("[data-anchor]"), needle = q("[data-needle]");
      var pack = q("[data-pack]"), note = q("[data-note]"), save = q("[data-save]"), credit = q("[data-credit]"), strip = q("[data-strip]"), count = q("[data-count]");
      var pans = host.querySelectorAll("[data-dip]"), slots = host.querySelectorAll("[data-slot]"), els = host.querySelectorAll("[data-g]");
      var offs = [], play = player(), setWord = maskedWord(q("[data-word]"), play);
      var countTo = counter(count, play, function (v) { return String(Math.round(v)).padStart(4, "0"); });
      var things = GARMENTS.map(function (g, i) { return thing(els[i], g, slots[i]); }), parcel = thing(q("[data-parcel]"), null, null);
      var onScale = [], total = 0, busy = false, top = 1;        // onScale: landed garments, oldest first
      var size = 1, reach = 0, box = null, at = { x: 0, y: 0 };  // garment size, how far a full scale dips, scale area, pile centre (px in the stage)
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
        needle.style.transform = "rotate(" + (dip * MOST / FULL * SWEEP - SWEEP / 2).toFixed(2) + "deg)";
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
        size = parcel.el.offsetWidth; reach = r.height * .1;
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
        t.spot = { x: rand(-.22, .22), y: rand(-.07, .05), r: rand(-20, 20) };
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
        pack.textContent = "Tying the string…";
        fillAfter();
        setWord("Parcelled");
        parcel.state = "on"; parcel.spot = { x: 0, y: .14, r: rand(-6, 6) };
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
      return function () { alive = false; ro.disconnect(); cancelAnimationFrame(raf); play.clear(); offs.forEach(function (f) { f(); }); };
    }
  };

  global.OutfitLoaderVariants = [original, food, fashion];
})(window);
