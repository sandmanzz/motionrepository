/*
 * Press Wheels — concept variants. Same engine (two big wheels meeting at a nip, geared, one notch per wheel click,
 * soft detents, the item at the nip growing, drum text rolling with the turn), new forms:
 *   original  portfolio as a printing press: project cards left, logo plates right (Carter Ogunsola rebuild)
 *   food      Dip school: the pair is turned by 90°. Sides hang from a wheel above, sauce pots ride one below; hold a
 *             wheel to turn the other alone, press at the nip to dip, keep three for a box (Patty Club)
 *   fashion   The swap rails: two round clothes rails geared by value, not by notch. The pair at the nip trades places
 *             and the swap slip is printed (Second Seam)
 *
 * Food, pots and garments are photos in assets/; sides.js puts the sauce on them, garments.js hangs them on the rails.
 * window.PressWheelsVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  var DEG = 180 / Math.PI;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sstep(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function isReduced() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function money(v) { return "£" + v.toFixed(2); }

  /* listeners and timers that all go away with one call */
  function scope() {
    var offs = [], timers = [];
    return {
      on: function (el, ev, fn, opt) { el.addEventListener(ev, fn, opt); offs.push(function () { el.removeEventListener(ev, fn, opt); }); },
      later: function (fn, ms) { timers.push(setTimeout(fn, ms)); },
      end: function () { timers.forEach(clearTimeout); offs.forEach(function (f) { f(); }); }
    };
  }

  /* ============================== ORIGINAL ============================== */
  var PROJECTS = [
    ["Altavilla", "w/altavilla", 2026, "AV"], ["Terraco", "w/terraco", 2026, "TE"], ["Miko", "w/miko", 2025, "MK"],
    ["Stride Lab", "w/stride", 2025, "SL"], ["Datafield", "w/datafield", 2025, "DF"], ["Haute Vallée", "w/hv", 2024, "HV"],
    ["Lens Pavilion", "w/c2", 2024, "LP"], ["Keynote Hall", "w/summit", 2024, "KH"], ["Daybreak", "w/daybreak", 2024, "DB"],
    ["The Crest", "w/daybreak", 2023, "CR"], ["Tidewater", "w/tidewater", 2023, "TW"], ["Fable", "w/fable", 2023, "FB"],
    ["Thunder", "w/thunder", 2022, "TH"], ["Night Market", "w/nightmarket", 2022, "NM"]
  ];
  var GUESTS = [["quiet heron", "#9db4ff"], ["bright lux", "#ffb38a"]];

  var original = {
    id: "original", label: "Original",
    concept: "Portfolio as a printing press: project cards and logo plates turn together and meet at the headline",
    business: "Studio portfolio",
    html:
      '<div class="demo-hud"><span>UT::<b data-clock></b></span><span>FPS::<b data-fps>0</b></span><span>PRESENCE::<b>ON</b></span></div>' +
      '<nav class="demo-nav"><a href="#">About</a><a href="#">Lab</a><a href="#">Writing</a><a href="#">Studio</a><a href="#">Contact</a></nav>' +
      '<div class="demo-wheels" data-wheels></div>' +
      '<div class="demo-joined">2 people joined<small>scroll · drag · ← → · click</small></div>' +
      GUESTS.map(function (g) {
        return '<div class="demo-guest"><svg viewBox="0 0 14 14"><path d="M1 1l11 5-5 1.5L5.5 13z" fill="' + g[1] + '" stroke="#111" stroke-width="1"/></svg><span style="background:' + g[1] + '">' + g[0] + '</span></div>';
      }).join(""),
    start: function (host) {
      var api = PressWheels.mount(host.querySelector("[data-wheels]"), {
        items: PROJECTS.map(function (p, i) {
          return { title: p[0], collab: p[1], year: p[2], mono: p[3], img: "assets/w" + String(i + 1).padStart(2, "0") + ".webp", href: "#" };
        })
      });

      // demo chrome: real clock and FPS, two "guest" cursors drifting slowly
      var clock = host.querySelector("[data-clock]"), fps = host.querySelector("[data-fps]"), n = 0, t = performance.now(), raf = 0;
      var guests = Array.prototype.map.call(host.querySelectorAll(".demo-guest"), function (el, i) {
        var x = innerWidth * (.3 + i * .4), y = innerHeight * .7;
        return { el: el, x: x, y: y, tx: x, ty: y };
      });
      function loop(now) {
        raf = requestAnimationFrame(loop);
        n++;
        if (now - t > 500) { fps.textContent = Math.round(n * 1000 / (now - t)); n = 0; t = now; clock.textContent = new Date().toTimeString().slice(0, 5); }
        guests.forEach(function (g) {
          if (Math.random() < .012) { g.tx = innerWidth * (.1 + Math.random() * .8); g.ty = innerHeight * (.15 + Math.random() * .7); }
          g.x += (g.tx - g.x) * .02; g.y += (g.ty - g.y) * .02;
          g.el.style.transform = "translate3d(" + g.x.toFixed(1) + "px," + g.y.toFixed(1) + "px,0)";
        });
      }
      loop(t);
      return function () { cancelAnimationFrame(raf); api.destroy(); };
    }
  };

  /* ============================== FOOD ============================== */
  /* w, h: size of the photo in assets/bite-<id>.webp; low: how far the skewer goes in, 0..1 of its height */
  var SIDES = [
    { id: "fries",   name: "Fries",         price: 1.8, w: 188, h: 394, low: .4 },
    { id: "ring",    name: "Onion ring",    price: 1.6, w: 353, h: 355, low: .1 },
    { id: "bun",     name: "Toasted bun",   price: .9,  w: 399, h: 310, low: .1 },
    { id: "slider",  name: "Club slider",   price: 3.4, w: 386, h: 347, low: .1 },
    { id: "pickle",  name: "Pickle spear",  price: 1.1, w: 125, h: 413, low: .1 },
    { id: "chicken", name: "Chicken strip", price: 2.6, w: 217, h: 442, low: .1 },
    { id: "tots",    name: "Tater tots",    price: 1.9, w: 242, h: 377, low: .6 },
    { id: "cheese",  name: "Cheese stick",  price: 2.2, w: 155, h: 436, low: .1 }
  ];
  /* rgb: the sauce, thick: how much of the food it hides, gloss: strength of the highlights, bits: [rgb, count] of what floats in it */
  var SAUCES = [
    { id: "ketchup", name: "Ketchup",     rgb: [186, 24, 16],   thick: .97, gloss: .9 },
    { id: "honey",   name: "Hot honey",   rgb: [206, 104, 8],   thick: .62, gloss: 1.15, bits: [[122, 18, 8], 16] },
    { id: "garlic",  name: "Garlic mayo", rgb: [240, 229, 196], thick: .97, gloss: .35, bits: [[74, 104, 38], 14] },
    { id: "bbq",     name: "Smoky BBQ",   rgb: [74, 22, 12],    thick: .96, gloss: 1.05 },
    { id: "club",    name: "Club sauce",  rgb: [232, 144, 100], thick: .97, gloss: .5, bits: [[142, 128, 48], 10] },
    { id: "mustard", name: "Mustard",     rgb: [226, 172, 8],   thick: .97, gloss: .65 }
  ];
  var POT = .6;                                                       // £ per pot of sauce

  /* every pairing: [name, verdict], a "|" splits the two drum lines */
  var PAIRS = {
    fries: {
      ketchup: ["First|Love", "Everyone starts here.|Nobody really leaves."], mustard: ["Ballpark|Row Nine", "Sharp, salty and loud.|Bring napkins."],
      club: ["The|Regular", "What the kitchen eats|at one in the morning."], garlic: ["Night|Bus", "Magnificent. Sit alone|on the way home."],
      bbq: ["Camp|Fire", "Smoke on salt.|Two sticky thumbs up."], honey: ["Sweet|Talker", "Starts out polite.|Ends with a cough."]
    },
    ring: {
      ketchup: ["Red|Halo", "Simple, round, correct.|No notes."], mustard: ["Brass|Band", "Too loud for some.|Not for us."],
      club: ["Gold|Medal", "Crunch, then cream.|Best thing on the wheel."], garlic: ["Double|Breath", "Onion on garlic.|Cancel your meeting."],
      bbq: ["Smoke|Ring", "It had to happen.|It was worth it."], honey: ["Hot|Hoop", "Sticky fingers,|no regrets."]
    },
    bun: {
      ketchup: ["Nearly a|Burger", "All it needs is a burger.|Still, nice."], mustard: ["Picnic|Bench", "Soft and sharp.|Tastes like August."],
      club: ["Mop|Up", "Exactly what|the last slice is for."], garlic: ["Garlic|Bread-ish", "Nobody will check.|We did not."],
      bbq: ["Sunday|Driver", "Slow, soft, smoky.|Pull over for it."], honey: ["Breakfast|At Nine", "Toast and honey,|with a temper."]
    },
    slider: {
      ketchup: ["The|Obvious", "Obvious because|it is right."], mustard: ["Old|School", "How the first one|was meant to taste."],
      club: ["Full|Member", "Club on club.|You can stop looking."], garlic: ["Slow|Kiss", "Rich on rich.|Lie down afterwards."],
      bbq: ["Low And|Slow", "Beef and smoke.|A quiet nod from us."], honey: ["Short|Fuse", "Sweet for two seconds.|Count them."]
    },
    pickle: {
      ketchup: ["Blind|Date", "They did not get on.|We tried."], mustard: ["Sour|Twins", "Same jar, same jokes.|Very good company."],
      club: ["Secret|Handshake", "Club sauce is half pickle.|It knows."], garlic: ["Cold|Shoulder", "Cool, crisp,|better than it sounds."],
      bbq: ["Odd|Socks", "Should not match.|Wear them anyway."], honey: ["Lip|Service", "Sour, sweet, hot.|In that order."]
    },
    chicken: {
      ketchup: ["School|Dinner", "Ten years old again.|Ten out of ten."], mustard: ["Yellow|Card", "A firm warning.|Then you go again."],
      club: ["Safe|Hands", "Never let anyone down.|Not once."], garlic: ["Sunday|Best", "Roast dinner manners,|eaten standing up."],
      bbq: ["Back|Yard", "Smells like next door|is having more fun."], honey: ["House|Favourite", "This is the one.|Get two."]
    },
    tots: {
      ketchup: ["Tiny|Classic", "Small, red, gone.|Order more."], mustard: ["Pocket|Rocket", "Little tot,|big opinion."],
      club: ["Room|Service", "Fancier than it has|any right to be."], garlic: ["Cloud|Nine", "Crisp outside,|cloud all the way in."],
      bbq: ["Coal|Miner", "Dark and smoky.|Three to a bite."], honey: ["Hot|Potato", "Pass it on quickly.|Or do not."]
    },
    cheese: {
      ketchup: ["Pizza|Shortcut", "Cheese, tomato, crumb.|We see it too."], mustard: ["Welsh|Cousin", "Rarebit on a stick.|Proper."],
      club: ["Long|Pull", "Keeps stretching.|Do not fight it."], garlic: ["White|Out", "Pale, rich, silent.|So was the table."],
      bbq: ["Night|Shift", "Heavy going.|Worth staying up for."], honey: ["Slow|Burn", "Melts, then glows.|Our pick for Fridays."]
    }
  };
  var ROOM = 3, SLOTS = 24, DIP = 1.5;                                // dips per box · notches per turn · s for one dip

  function low(it) { return it.name.toLowerCase().replace("bbq", "BBQ"); }
  function spaced(s) { return s.replace("|", " "); }
  var PADLOCK = '<svg viewBox="0 0 16 18" aria-hidden="true"><path class="ds-shackle" d="M4.5 8V5a3.5 3.5 0 0 1 7 0v3"/><rect x="2" y="8" width="12" height="9" rx="2"/></svg>';

  var food = {
    id: "food", label: "Food",
    concept: "Dip school: sides hang above, sauces ride below. Hold one wheel, turn the other, dip",
    business: "Patty Club — smash-burger delivery",
    html:
      '<div class="ds" data-ds>' +
        '<div class="ds-wheels" data-wheels></div>' +
        '<div class="ds-front" data-front><div class="ds-base ds-base--a" data-base-a></div><div class="ds-disc ds-disc--a" data-disc-a></div><div class="ds-pots" data-pots></div><div class="ds-base ds-base--b" data-base-b></div><div class="ds-disc ds-disc--b" data-disc-b></div><div class="ds-light ds-light--b" data-light-b></div></div>' +
        '<span class="ds-logo">Patty Club</span>' +
        '<div class="ds-ui" data-ui>' +
          '<button type="button" class="ds-lock ds-lock--a" data-lock="0" aria-pressed="false">' + PADLOCK + 'Hold the sides</button>' +
          '<button type="button" class="ds-lock ds-lock--b" data-lock="1" aria-pressed="false">' + PADLOCK + 'Hold the sauces</button>' +
          '<div class="ds-name" aria-hidden="true"><p class="ds-big pw__drum" data-t1></p><p class="ds-big pw__drum" data-t2></p><p class="ds-sub" data-sub></p></div>' +
          '<ul class="ds-tray" data-tray aria-label="Your dip box, room for three">' + new Array(ROOM + 1).join("<li></li>") + '</ul>' +
          '<div class="ds-say"><div aria-hidden="true"><p class="pw__drum" data-v1></p><p class="pw__drum" data-v2></p></div>' +
            '<div class="ds-acts"><button type="button" class="ds-go" data-go></button><button type="button" class="ds-wipe" data-wipe hidden>Wipe it clean</button></div>' +
            '<p class="ds-hint">Scroll, drag or use ← →. Press and hold a wheel and only the other one turns.</p></div>' +
        '</div>' +
        '<section class="ds-box" data-box hidden>' +
          '<h2 tabindex="-1" data-box-title>Class dismissed. Here is your dip box.</h2>' +
          '<ol data-box-list></ol>' +
          '<div class="ds-pay"><p><span>Three dips, three pots</span><b data-sum></b></p>' +
            '<button type="button" class="ds-go" data-order>Order the box</button><button type="button" class="ds-wipe" data-again>Build another box</button></div>' +
        '</section>' +
        '<p class="ds-sr" role="status" data-status></p>' +
      '</div>',
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var art = global.PressWheelsSides, root = q("[data-ds]"), wheels = q("[data-wheels]"), pots = q("[data-pots]"), ui = q("[data-ui]");
      var discA = q("[data-disc-a]"), discB = q("[data-disc-b]"), stillA = [q("[data-base-a]")], stillB = [q("[data-base-b]"), q("[data-light-b]")], go = q("[data-go]"), wipe = q("[data-wipe]"), box = q("[data-box]"), status = q("[data-status]");
      var locks = Array.prototype.slice.call(host.querySelectorAll("[data-lock]")), spots = Array.prototype.slice.call(q("[data-tray]").children);
      var set = { t1: PressWheels.drum(q("[data-t1]"), "x"), t2: PressWheels.drum(q("[data-t2]"), "x"), v1: PressWheels.drum(q("[data-v1]"), "x"), v2: PressWheels.drum(q("[data-v2]"), "x") };
      var reduced = isReduced(), sc = scope(), api = null, alive = true, sidesEl = [], fronts = [];
      var POTS = SAUCES.concat(SAUCES);                               // twelve pots for eight sides: geared turning keeps making new pairs
      var A = 0, B = 0, phase = "idle", t = 0, dipX = 0, dipY = 0, squash = 0, kept = [], part = 0, locked = -1;

      /* ---------- layout: the two centres sit far above and below, so the rims curve away and leave room for text ---------- */
      var G = {};
      function measure(w, h) {
        var small = w < 1000, itemH = small ? Math.min(h * .2, w * .46) : h * .265, potW = small ? Math.min(h * .19, w * .42) : h * .262, potH = potW * .93;
        var rimA = small ? h * .13 : h * .165, potTop = rimA + itemH + h * (small ? .022 : .018), rimB = potTop + potH * .93;
        var R = small ? Math.max(w * 1.3, h * .72) : h * 1.1;
        G = { w: w, h: h, cx: w / 2, R: R, a: rimA - R, b: rimB + R, itemW: itemH * .8, itemH: itemH, potW: potW, potH: potH, surface: potTop + potH * .4 };
        G.depth = G.surface - rimA - itemH * .5;                      // down to the line where the sauce stops
        var st = root.style;
        st.setProperty("--item", G.itemW + "px"); st.setProperty("--pot", G.potW + "px"); st.setProperty("--r", R + "px");
        st.setProperty("--rim-a", rimA + "px"); st.setProperty("--rim-b", rimB + "px");
        var r = root.getBoundingClientRect();
        G.spots = spots.map(function (li) { var b = li.getBoundingClientRect(); return { x: b.left - r.left + b.width / 2, y: b.top - r.top, h: b.height }; });
        if (api) grip();
      }
      function grip() { api.tune({ drag: 1 / G.R, touch: 1 / G.R }); }   // the rim follows the hand

      /* ---------- items ---------- */
      function element(cls, html) { var e = document.createElement("div"); e.className = cls; e.innerHTML = html; return e; }
      function wrap(cls, child) { var e = element(cls, ""); e.appendChild(child); return e; }
      function renderSide(it, i) { return sidesEl[i] = wrap("ds-side", art.side(it)); }
      function renderPot(it, i) {
        var f = wrap("ds-pot", art.pot(it, true));                    // the near wall lives above the sides, the open mouth below them
        f.dataset.pwSide = 1; f.dataset.i = i;
        pots.appendChild(f); fronts[i] = f;
        return wrap("ds-pot", art.pot(it));
      }
      function place(k) {
        var x = G.cx + Math.sin(k.th) * G.R, on = Math.abs(k.n) < .5, tr, a;
        if (!k.side) {
          var y = G.a + Math.cos(k.th) * G.R - part * G.h;
          tr = "translate3d(" + (x + (on ? dipX : 0)).toFixed(1) + "px," + (y + (on ? dipY : 0)).toFixed(1) + "px,0) rotate(" + (-k.th * DEG).toFixed(2) + "deg) scale(" + (.66 + .34 * k.f).toFixed(4) + ")";
          a = 1 - sstep((Math.abs(k.n) - 2.1) / .8);
        } else {
          tr = "translate3d(" + x.toFixed(1) + "px," + (G.b - Math.cos(k.th) * G.R + part * G.h).toFixed(1) + "px,0) rotate(" + (k.th * DEG).toFixed(2) + "deg) scale(" +
            ((.72 + .28 * k.f) * (1 + (on ? squash * .05 : 0))).toFixed(4) + "," + ((.72 + .28 * k.f) * (1 - (on ? squash * .08 : 0))).toFixed(4) + ")";
          a = 1 - sstep((Math.abs(k.n) - 3.4) / .8);
          show(fronts[k.i], tr, a);
        }
        show(k.el, tr, a);
      }
      function show(el, tr, a) { el.style.transform = tr; el.style.opacity = a.toFixed(3); el.style.visibility = a < .01 ? "hidden" : "visible"; }

      function frame(dt) {
        var to = phase === "box" ? 1 : 0;
        part = reduced ? to : part + (to - part) * (1 - Math.exp(-5 * dt));
        turn(discA, stillA, G.a - G.R - part * G.h, -api.angle(0));
        turn(discB, stillB, G.b - G.R + part * G.h, api.angle(1));
        if (phase === "dipping" && (t > 0 || api.still())) dive(dt);
      }

      function turn(disc, still, y, angle) {                          // the marks on the enamel turn, the light on it stays
        var at = "translate3d(" + (G.cx - G.R).toFixed(1) + "px," + y.toFixed(1) + "px,0)";
        disc.style.transform = at + " rotate(" + (angle * DEG).toFixed(3) + "deg)"; still.forEach(function (el) { el.style.transform = at; });
      }

      /* ---------- one dip: up a little, plunge, stir, lift out coated ---------- */
      function dive(dt) {
        var was = t;
        t = reduced ? DIP : t + dt;
        var down = sstep((t - .14) / .24), up = sstep((t - .8) / .55), stir = sstep((t - .36) / .1) * (1 - sstep((t - .74) / .12));
        dipY = -G.h * .02 * Math.sin(Math.PI * clamp(t / .16, 0, 1)) + G.depth * (down - up) + stir * Math.cos(t * 24) * G.potH * .05;
        dipX = stir * Math.sin(t * 17) * G.potW * .1;
        squash = Math.sin(Math.PI * clamp((t - .3) / .34, 0, 1));
        if (!was) art.coat(sidesEl[A], SIDES[A], POTS[B]);             // worked out before the plunge, shown under the surface
        if (was < .34 && t >= .34) { splash(); if (navigator.vibrate) navigator.vibrate(12); }
        if (was < .6 && t >= .6) coat(true);
        if (was < 1.15 && t >= 1.15) { reveal(); drip(); }
        if (t >= DIP) surfaced();
      }
      function surfaced() { t = dipX = dipY = squash = 0; phase = "dipped"; api.freeze(false); }
      function coat(v) {
        sidesEl.forEach(function (el, i) { el.classList.toggle("is-coated", v && i === A); });
      }
      var drops = 0;                                                 // three shapes per sauce, cut from the photo of its pot
      function drop(x, y, size, frames, ms, delay) {
        var d = document.createElement("i");
        d.className = "ds-drop"; d.style.cssText = "width:" + size + "px;height:" + size + "px;background-image:url(assets/drop-" + POTS[B].id + ".webp);background-position:" + (drops++ % 3) * 50 + "% 0";
        root.insertBefore(d, ui);
        d.animate(frames.map(function (f) { return { transform: "translate(" + (x + f[0]) + "px," + (y + f[1]) + "px) scale(" + f[2] + ")", easing: f[3] || "linear" }; }), { duration: ms, delay: delay, fill: "both" })
          .onfinish = function () { d.remove(); };
      }
      function splash() {
        if (reduced) return;
        for (var i = 0; i < 9; i++) {
          var a = (i / 8 - .5) * 2.3, far = G.potW * (.35 + (i * .37 % 1) * .35), x = Math.sin(a) * far, y = -Math.cos(a) * far;
          drop(G.cx, G.surface, G.potW * (.05 + (i * .61 % 1) * .07), [[x * .2, 0, .4, "cubic-bezier(.2,.7,.5,1)"], [x * .8, y, 1, "cubic-bezier(.5,0,.8,.4)"], [x * 1.15, G.potH * .3, .5]], 460 + i * 22, 0);
        }
      }
      function drip() {
        if (reduced) return;
        var y = G.surface - G.itemH * .3;
        [[-.13, 200], [.02, 520], [.12, 980]].forEach(function (d) { drop(G.cx + d[0] * G.itemW, y, G.potW * .06, [[0, 0, .3, "ease-in"], [0, G.surface - y, 1]], 340, d[1]); });
      }

      /* ---------- what the drums say ---------- */
      function pair() { return PAIRS[SIDES[A].id][POTS[B].id]; }
      function price() { return SIDES[A].price + POT; }
      function both() { return SIDES[A].name + " in " + low(POTS[B]); }
      function untested(da, db) {
        set.t1(SIDES[A].name, da); set.t2(POTS[B].name, db);
        set.v1("Not tried yet.", da || db); set.v2("Dip it and find out.", da || db);
        q("[data-sub]").textContent = money(price()) + " with its own pot";
        go.textContent = "Dip it"; wipe.hidden = true;
        wheels.setAttribute("aria-valuenow", A + 1);
        wheels.setAttribute("aria-valuetext", SIDES[A].name + " over " + low(POTS[B]));
      }
      function reveal() {
        var p = pair(), n = p[0].split("|"), v = p[1].split("|");
        set.t1(n[0], 1); set.t2(n[1], -1); set.v1(v[0], 1); set.v2(v[1], 1);
        q("[data-sub]").textContent = both();
        go.textContent = "Keep it, " + money(price()); wipe.hidden = false;
        status.textContent = both() + ": " + spaced(p[0]) + ". " + spaced(p[1]);
      }
      function turned(a, b, da, db) {
        A = a; B = b;
        if (phase === "dipped") { phase = "idle"; coat(false); }
        untested(da, db);
      }

      /* ---------- actions ---------- */
      function dip() {
        if (phase === "box" || phase === "dipping") return;
        phase = "dipping"; t = 0; api.freeze(true);
      }
      function clean() { phase = "idle"; coat(false); untested(-1, 1); go.focus({ preventScroll: true }); }
      function keep() {
        var n = 0;
        while (kept[n]) n++;
        kept[n] = { side: SIDES[A], sauce: POTS[B], name: spaced(pair()[0]), price: price() };
        var b = document.createElement("button");
        b.type = "button"; b.dataset.out = n; b.setAttribute("aria-label", "Take out " + kept[n].name);
        b.appendChild(dipped(kept[n]));
        spots[n].appendChild(b);
        status.textContent = kept[n].name + " is in your box. " + kept.filter(Boolean).length + " of " + ROOM + ".";
        if (!reduced) fly(n, b);
        phase = "idle"; coat(false);
        if (kept.filter(Boolean).length === ROOM) { api.freeze(true); ui.inert = true; phase = "full"; sc.later(serve, reduced ? 0 : 620); }
        else untested(1, 1);
      }
      function dipped(k) {
        var el = wrap("ds-mini is-coated", art.side(k.side));
        art.coat(el, k.side, k.sauce);
        return el;
      }
      function fly(n, b) {
        var to = G.spots[n], y = G.a + G.R, end = to.h / G.itemH;
        var ghost = wrap("ds-side ds-ghost is-coated", art.side(SIDES[A]));
        art.coat(ghost, SIDES[A], POTS[B]);
        root.appendChild(ghost); b.classList.add("is-landing");
        function at(x, yy, s, r) { return "translate(" + x + "px," + yy + "px) rotate(" + r + "deg) scale(" + s + ")"; }
        ghost.animate([
          { transform: at(G.cx, y, 1, 0), easing: "cubic-bezier(.3,0,.6,1)" },
          { transform: at((G.cx + to.x) / 2, y + G.h * .06, .75, 14), easing: "cubic-bezier(.4,0,.3,1)" },
          { transform: at(to.x, to.y, end, 0) }
        ], { duration: 580, fill: "both" });
        sc.later(function () { ghost.remove(); b.classList.remove("is-landing"); }, 580);
      }
      function takeOut(n) {
        status.textContent = kept[n].name + " is out of the box.";
        kept[n] = null; spots[n].textContent = ""; go.focus({ preventScroll: true });
      }
      function hold(side) {
        locked = locked === side ? -1 : side;
        api.lock(locked);
        locks.forEach(function (b, i) { b.setAttribute("aria-pressed", String(i === locked)); });
      }
      function braked(side, refused) {
        if (refused) { if (!reduced) locks[side].animate([{ translate: "0" }, { translate: "-7px" }, { translate: "6px" }, { translate: "0" }], 260); return; }
        locks.forEach(function (b, i) { b.classList.toggle("is-held", i === side); });
      }

      /* ---------- the ending: the wheels roll apart, the box is what stays ---------- */
      function serve() {
        phase = "box"; root.classList.add("is-boxed");
        var list = q("[data-box-list]");
        list.textContent = "";
        kept.forEach(function (k) {
          var li = document.createElement("li"), cell = wrap("ds-cell", art.pot(k.sauce));
          cell.appendChild(dipped(k)); cell.appendChild(art.pot(k.sauce, true));
          li.appendChild(cell);
          li.insertAdjacentHTML("beforeend", "<h3>" + k.name + "</h3><p>" + k.side.name + ", " + low(k.sauce) + "<b>" + money(k.price) + "</b></p>");
          list.appendChild(li);
        });
        q("[data-sum]").textContent = money(kept.reduce(function (s, k) { return s + k.price; }, 0));
        q("[data-order]").hidden = false;
        q("[data-box-title]").textContent = "Class dismissed. Here is your dip box.";
        box.hidden = false;
        q("[data-box-title]").focus({ preventScroll: true });
      }
      function order() {
        q("[data-order]").hidden = true;
        q("[data-box-title]").textContent = "Ordered. With you in 24 minutes, still warm.";
        q("[data-box-title]").focus({ preventScroll: true });
      }
      function again() {
        kept = []; spots.forEach(function (li) { li.textContent = ""; });
        box.hidden = true; ui.inert = false; phase = "idle"; root.classList.remove("is-boxed");
        api.freeze(false); untested(1, 1);
        go.focus({ preventScroll: true });
      }

      function mount() {
        api = PressWheels.mount(wheels, {
          items: SIDES, itemsB: POTS, slots: SLOTS, start: 1, intro: 3, brake: true, wheelX: true, input: root,
          renderA: renderSide, renderB: renderPot, place: place, onMeasure: measure, onFrame: frame, onActive: turned, onBrake: braked,
          dragPx: function (dx) { return dx; },
          sideAt: function (x, y) { return y < root.getBoundingClientRect().top + G.surface ? 0 : 1; },
          onPick: dip
        });
        grip();
        wheels.setAttribute("role", "slider");
        wheels.setAttribute("aria-label", "Turn the wheels. Enter dips");
        wheels.setAttribute("aria-valuemin", 1); wheels.setAttribute("aria-valuemax", SIDES.length);
        go.textContent = "Dip it";
        root.classList.add("is-ready");
      }
      // the wheels roll in once every photo is there, or after 3 s on a slow line
      Promise.race([art.load(SIDES, SAUCES), new Promise(function (r) { sc.later(r, 3000); })]).then(function () { if (alive) mount(); });

      sc.on(root, "click", function (e) {
        var b = e.target.closest("button");
        if (!b || !api) return;
        if (phase === "dipping" && !wipe.hidden && (b === go || b === wipe)) surfaced();   // the choice shows just before the side is fully up
        if (b === go) { if (phase === "dipped") keep(); else dip(); }
        else if (b === wipe) clean();
        else if (b.dataset.lock) hold(+b.dataset.lock);
        else if (b.dataset.out) { if (phase !== "full") takeOut(+b.dataset.out); }
        else if (b.matches("[data-order]")) order();
        else if (b.matches("[data-again]")) again();
      });
      return function () { alive = false; sc.end(); if (api) api.destroy(); };
    }
  };

  /* ============================== FASHION ============================== */
  /* both rails are hung by value; one credit is worth £1 */
  var YOURS = [
    { id: "tee-white",        name: "Cotton tee",        note: "Washed soft, no holes",     credits: 12 },
    { id: "breton",           name: "Breton jumper",     note: "Cuffs re-knitted",          credits: 16 },
    { id: "tartan-shirt",     name: "Tartan shirt",      note: "One button replaced",       credits: 24 },
    { id: "denim-skirt",      name: "Denim skirt",       note: "Faded evenly",              credits: 28 },
    { id: "jumper",           name: "Cable jumper",      note: "Left elbow re-knitted",     credits: 34 },
    { id: "jeans",            name: "Straight jeans",    note: "Worn in, not out",          credits: 40 },
    { id: "striped-dress",    name: "Striped dress",     note: "Linen, two summers old",    credits: 46 },
    { id: "coat-1-new",       name: "Work jacket",       note: "Pocket corners reinforced", credits: 55 },
    { id: "wool-jacket",      name: "Wool jacket",       note: "Dry cleaned, pressed",      credits: 62 },
    { id: "houndstooth-coat", name: "Houndstooth coat",  note: "New lining in 2023",        credits: 90 }
  ];
  var THEIRS = [
    { id: "tee-navy",          name: "Navy tee",          note: "Neckband resewn",          credits: 12 },
    { id: "oxford",            name: "Oxford shirt",      note: "Collar turned",            credits: 18 },
    { id: "tartan-skirt",      name: "Tartan skirt",      note: "Pleat re-stitched",        credits: 24 },
    { id: "black-jeans",       name: "Black jeans",       note: "Hem taken up, spare kept", credits: 30 },
    { id: "rust-cords",        name: "Rust cords",        note: "Zip replaced",             credits: 34 },
    { id: "cardigan",          name: "Sage cardigan",     note: "Moth holes mended",        credits: 40 },
    { id: "houndstooth-skirt", name: "Houndstooth skirt", note: "Waistband let out",        credits: 44 },
    { id: "slip",              name: "Satin slip",        note: "Straps shortened",         credits: 50 },
    { id: "jacket-mended",     name: "Denim jacket",      note: "Elbow patched, hem rebound", credits: 56 },
    { id: "cord-blazer",       name: "Cord blazer",       note: "Elbows patched inside",    credits: 64 },
    { id: "camel-coat",        name: "Camel coat",        note: "Two buttons matched",      credits: 85 },
    { id: "trench",            name: "Trench coat",       note: "Relined, belt remade",     credits: 95 }
  ];
  var HUNG = 10, PARTED = .7, CROSS = 1.35;                           // garments per turn · extra room beside the nip (rad) · s to swap
  /* measured on the photo of the rack: radius of the ring in photo px, sine and cosine of the angle the camera looks down at it,
     radius over camera distance (how much bigger the near side is), radius of the tube over the radius of the ring */
  var RACK = { r: 648, sin: .3246, cos: .9458, deep: .159, tube: .034 };

  var fashion = {
    id: "fashion", label: "Fashion",
    concept: "The swap rails: turn yours, the other brings round its match in value, swap the two",
    business: "Second Seam — circular resale & repair",
    html:
      '<div class="rl" data-rl>' +
        '<header class="rl-head"><span class="rl-logo">Second Seam</span><h1>Turn your rail. Ours brings round what it is worth.</h1><span class="rl-place">Swap shop, 14 Thread Lane</span></header>' +
        '<div class="rl-racks" aria-hidden="true"><div class="rl-far" data-far></div><div class="rl-far" data-far></div></div><div class="rl-wheels" data-wheels></div>' +
        '<div class="rl-info" data-info>' +
          '<div class="rl-col rl-col--l"><p class="rl-role">You bring</p><p class="rl-name pw__drum" data-nl aria-hidden="true"></p><p class="rl-note" data-tl></p></div>' +
          '<div class="rl-mid"><p class="rl-sum" aria-hidden="true"><span class="pw__drum" data-vl></span><span class="rl-op pw__drum" data-op></span><span class="pw__drum" data-vr></span></p>' +
            '<p class="rl-diff" data-diff></p><button type="button" class="rl-swap" data-swap>Swap</button></div>' +
          '<div class="rl-col rl-col--r"><p class="rl-role">You take home</p><p class="rl-name pw__drum" data-nr aria-hidden="true"></p><p class="rl-note" data-tr></p></div>' +
        '</div>' +
        '<section class="rl-slip" data-slip hidden>' +
          '<div class="rl-part"><h2 tabindex="-1" data-slip-title></h2><dl><div><dt>Goes</dt><dd data-goes></dd></div><div><dt>Comes home</dt><dd data-comes></dd></div><div><dt>Difference</dt><dd data-owed></dd></div></dl></div>' +
          '<div class="rl-part"><h3>Drop off by Saturday, 6 pm</h3><p data-drop></p>' +
            '<div class="rl-acts"><button type="button" class="rl-swap" data-more>Swap another piece</button><button type="button" class="rl-undo" data-undo>Swap them back</button></div></div>' +
        '</section>' +
        '<p class="rl-sr" role="status" data-status></p>' +
      '</div>',
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var cloth = global.PressWheelsGarments, root = q("[data-rl]"), wheels = q("[data-wheels]"), info = q("[data-info]"), slip = q("[data-slip]"), swapB = q("[data-swap]"), status = q("[data-status]");
      function drum(s, axis) { return PressWheels.drum(q(s), axis); }
      var set = { nl: drum("[data-nl]", "x"), nr: drum("[data-nr]", "x"), vl: drum("[data-vl]"), vr: drum("[data-vr]"), op: drum("[data-op]") };
      var reduced = isReduced(), sc = scope(), api = null, alive = true, rails = [[], []], G = {};
      var pick = [0, 0], sw = null, number = 418;

      /* ---------- the garments: a flat front, a thin side across it, and a haze silhouette for depth ---------- */
      function render(it, side) {
        var c = cloth.make(it), el = document.createElement("div"), face = document.createElement("div"), thin = document.createElement("div");
        el.className = "rl-item"; face.className = "rl-face"; thin.className = "rl-thin";
        face.appendChild(c.front); face.appendChild(c.tag); face.appendChild(c.shade); thin.appendChild(c.side);
        el.appendChild(face); el.appendChild(thin);
        el.garment = { cloth: c, face: face, thin: thin, a: 0, av: 0, stiff: 62 + rails[side].length * 7 % 40 };   // each hanger swings at its own pace
        rails[side].push(it);
        return el;
      }
      /* the rack is a photo. Its far half of the ring and its shadow lie behind every garment; the rest (near half, spokes, pole,
         base) is a plane through the axis, in one 3D scene with the garments: what hangs beyond the axis goes behind it */
      var far = host.querySelectorAll("[data-far]"), near = [0, 1].map(function () {
        var el = document.createElement("div");
        el.className = "rl-near"; el.innerHTML = '<i class="rl-pole"></i><i class="rl-base"></i><i class="rl-ring"></i>';
        return el;
      });

      function measure(w, h, dom) {
        var small = w < 900, gh = small ? Math.min(h * .31, w * .78) : h * .39, gw = gh * cloth.size.w / cloth.size.h;
        var R = small ? w * .43 : Math.min(w * .25, h * .42), gap = gw * (small ? .4 : .46), y = h * (small ? .165 : .205), P;
        P = R * RACK.cos / RACK.deep;
        G = { w: w, h: h, R: R, gap: gap, gh: gh };
        root.style.setProperty("--gw", gw + "px"); root.style.setProperty("--gh", gh + "px"); root.style.setProperty("--thin", gh * cloth.size.side / cloth.size.h + "px");
        root.style.setProperty("--u", R / RACK.r + "px"); root.style.setProperty("--pole", h * (small ? .285 : .22) + "px");
        dom.stage.style.perspective = P + "px"; dom.stage.style.perspectiveOrigin = "50% " + y + "px";
        dom.wheels.forEach(function (el, side) {
          el.style.transform = far[side].style.transform = "translate3d(" + (w / 2 + (side ? 1 : -1) * (gap + R)).toFixed(1) + "px," + y.toFixed(1) + "px,0)";
          if (!near[side].parentNode) el.appendChild(near[side]);
        });
        if (api) grip();
      }
      function grip() { api.tune({ drag: .8 / G.R, touch: .8 / G.R }); }

      /* ---------- a garment on its rail: radial to the ring, so the one at the nip faces you and the front ones are edge on ---------- */
      function place(k, dt) {
        var g = k.el.garment, a = Math.abs(k.n), dir = k.side ? -1 : 1;
        var th = (k.n < 0 ? -1 : 1) * (a * Math.PI * 2 / HUNG + PARTED * Math.sin(Math.PI * Math.pow(Math.min(1, a * 2 / HUNG), .85)));   // neighbours are parted from the one you look at
        var cos = Math.cos(th), sin = Math.sin(th);
        var x = dir * cos * G.R, y = 0, z = 0, d = RACK.deep * sin, carry = 0;
        if (!reduced) {                                               // damped pendulum hanging behind the turn
          var goal = clamp(-k.spin * .16, -.6, .6);
          g.av += (g.stiff * (goal - g.a) - 3.4 * g.av) * dt;
          g.a = clamp(g.a + g.av * dt, -.8, .8);
        }
        if (sw && k.i === pick[k.side]) {                             // off the hook, across, onto the other rail
          var e = sstep((sw.t - .14) / .72), arc = Math.sin(Math.PI * e), lift = sstep(sw.t / .14) * (1 - sstep((sw.t - .86) / .14));
          x += dir * 2 * G.gap * e;
          y -= lift * G.gh * (k.side ? .1 : .05) + arc * G.gh * (k.side ? .05 : -.04);
          z += arc * G.R * (k.side ? -.35 : .28);
          carry = dir * arc * 11;
        }
        // where the camera of the photo sees this point of the ring, undone for the camera of this scene, which stands between the two racks
        var off = (k.side ? 1 : -1) * (G.gap + G.R);
        y += sin * G.R * RACK.sin - RACK.tube * G.R;
        k.el.style.transform = "translate3d(" + (x - off * d).toFixed(1) + "px," + y.toFixed(1) + "px," + (d * G.R * RACK.cos / RACK.deep + z + k.f * 14).toFixed(1) + "px) rotateY(" + (-dir * th * DEG).toFixed(2) + "deg) rotateX(" + (g.a * 26).toFixed(2) +
          "deg) rotateZ(" + (dir * g.a * 15 + carry).toFixed(2) + "deg) scale(" + (.86 + .2 * k.f).toFixed(4) + ")";
        g.face.style.transform = cos * G.R + G.gap < 0 ? "scaleX(-1)" : "";   // from behind you see a back, not mirrored figures on the tag
        leaf(g.face, Math.abs(cos) > .1 ? k.vis : 0);
        leaf(g.thin, Math.abs(cos) < .6 ? k.vis : 0);
        g.cloth.shade.style.opacity = (clamp(-sin, 0, 1) * .55 + clamp(-cos, 0, 1) * .25 * (1 - k.f)).toFixed(3);
      }
      function leaf(el, v) { el.style.opacity = v.toFixed(3); el.style.visibility = v < .01 ? "hidden" : "visible"; }

      function frame(dt) {
        if (!sw || !sw.t && !api.still()) return;
        var was = sw.t;
        sw.t = reduced ? 1 : Math.min(1, sw.t + dt / CROSS);
        if (was < .5 && sw.t >= .5) say(rails[1][pick[1]], rails[0][pick[0]], 1, 1);
        if (sw.t < 1) return;
        var done = sw.done, a = pick[0], b = pick[1], it = rails[0][a];
        rails[0][a] = rails[1][b]; rails[1][b] = it;
        api.exchange(a, b);
        sw = null;
        if (!reduced) wheels.querySelectorAll('[data-pw-side="0"][data-i="' + a + '"],[data-pw-side="1"][data-i="' + b + '"]').forEach(function (el) { el.garment.av = 3.2; });
        done();
      }

      /* ---------- the gear: the piece on the other rail that is worth the most nearly the same ---------- */
      function match(side, i) {
        var v = rails[side][i].credits, best = 0;
        rails[1 - side].forEach(function (it, j, all) { if (Math.abs(it.credits - v) < Math.abs(all[best].credits - v)) best = j; });
        return best;
      }

      /* ---------- words ---------- */
      function settle(l, r) {
        var d = r.credits - l.credits;
        return !d ? "Worth the same. Nothing to pay." : d > 0 ? "You add " + money(d) + ". That is the difference." : "We pay you " + money(-d) + " back.";
      }
      function say(l, r, dl, dr) {
        var d = r.credits - l.credits;
        set.nl(l.name, dl); set.nr(r.name, -dr); set.vl(l.credits, dl); set.vr(r.credits, -dr);   // the rails turn against each other, so do the drums
        set.op(!d ? "=" : (d > 0 ? "+" : "−") + Math.abs(d) + " =", dl);
        q("[data-tl]").textContent = l.note; q("[data-tr]").textContent = r.note;
        q("[data-diff]").textContent = settle(l, r);
        var text = l.name + ", " + l.credits + " credits, for " + r.name + ", " + r.credits + " credits. " + settle(l, r);
        wheels.setAttribute("aria-valuenow", pick[0] + 1); wheels.setAttribute("aria-valuetext", text);
      }

      /* ---------- swap, slip, swap back ---------- */
      function swap(done) {
        if (sw) return;
        api.freeze(true); info.inert = true; slip.hidden = true; root.classList.remove("is-done");
        sw = { t: 0, done: done };
      }
      function print() {
        var home = rails[0][pick[0]], gone = rails[1][pick[1]], d = home.credits - gone.credits;
        q("[data-slip-title]").textContent = "Swap slip " + String(++number).padStart(4, "0");
        q("[data-goes]").textContent = gone.name + ", " + gone.credits + " credits";
        q("[data-comes]").textContent = home.name + ", " + home.credits + " credits";
        q("[data-owed]").textContent = !d ? "None" : d > 0 ? money(d) + ", you pay at the counter" : money(-d) + ", we pay you at the counter";
        q("[data-drop]").textContent = "Bring the " + gone.name.toLowerCase() + ", washed, to 14 Thread Lane. We keep the " + home.name.toLowerCase() + " for you until then.";
        root.classList.add("is-done"); slip.hidden = false;
        q("[data-slip-title]").focus({ preventScroll: true });
      }
      function resume() {
        slip.hidden = true; root.classList.remove("is-done"); info.inert = false; api.freeze(false);
        swapB.focus({ preventScroll: true });
      }

      api = PressWheels.mount(wheels, {
        items: YOURS, itemsB: THEIRS, slots: HUNG, start: 5, intro: 2.4, wheelX: true, input: root,
        renderA: function (it) { return render(it, 0); }, renderB: function (it) { return render(it, 1); },
        place: place, gear: match, onMeasure: measure, onFrame: frame,
        onActive: function (a, b, da, db) { pick = [a, b]; say(rails[0][a], rails[1][b], da, db); },
        dragPx: function (dx, dy, side) { return side ? dx : -dx; },   // the front of each ring follows the hand
        sideAt: function (x) { return x < innerWidth / 2 ? 0 : 1; },
        onPick: function () { swap(print); }
      });
      grip();
      wheels.setAttribute("role", "slider");
      wheels.setAttribute("aria-label", "Turn your rail. Enter swaps");
      wheels.setAttribute("aria-valuemin", 1); wheels.setAttribute("aria-valuemax", YOURS.length);
      var photos = cloth.paint(Array.prototype.map.call(wheels.querySelectorAll(".rl-item"), function (el) { return el.garment.cloth; }));
      Promise.race([photos, new Promise(function (r) { sc.later(r, 3000); })]).then(function () { if (alive) root.classList.add("is-hung"); });

      sc.on(root, "click", function (e) {
        var b = e.target.closest("button");
        if (!b || sw) return;
        if (b === swapB) swap(print);
        else if (b.matches("[data-more]")) resume();
        else if (b.matches("[data-undo]")) { status.textContent = "Swapped back."; swap(resume); }
      });
      return function () { alive = false; sc.end(); api.destroy(); };
    }
  };

  global.PressWheelsVariants = [original, food, fashion];
})(window);
