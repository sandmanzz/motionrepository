/*
 * Pack Rings — concept variants. Same engine (rings of upright items zooming out of the centre like a tunnel,
 * turning as they go, input pushing the speed), new forms:
 *   original  quiz block: pouches fly past the headline, the wheel and the button push the tunnel
 *             (Delta Cafés rebuild)
 *   food      the big table: a red tray runs out of the kitchen wall. You drag it round, plates come faster or
 *             wind back, and you grab the ones you want; an order winds the rest back into the kitchen (Patty Club)
 *   fashion   wash cycle: the tunnel is the drum behind a washing machine door. A timer dial runs wash (tumbles both
 *             ways), rinse (inwards) and spin; the dirt fades and the door opens on one mended piece (Second Seam)
 *
 * window.PackRingsVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function isReduced() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function money(v) { return "£" + v.toFixed(2); }

  /* listeners and timers that all go away with one call */
  function scope() {
    var offs = [], timers = [];
    return {
      on: function (el, ev, fn, opt) { el.addEventListener(ev, fn, opt); offs.push(function () { el.removeEventListener(ev, fn, opt); }); },
      later: function (fn, ms) { timers.push(setTimeout(fn, ms)); },
      clearTimers: function () { timers.forEach(clearTimeout); timers = []; },
      end: function () { this.clearTimers(); offs.forEach(function (f) { f(); }); }
    };
  }

  /* ============================== ORIGINAL ============================== */
  var PACKS = ["lagos", "sidamo", "huila", "dalat", "crema", "flores", "kivu", "tolima", "minas", "oaxaca"].map(function (n) {
    return { src: "assets/pouch-" + n + ".webp" };
  });
  var original = {
    id: "original", label: "Original",
    concept: "Quiz block: pouches zoom out past the headline, the wheel and the button push the tunnel",
    business: "Stock Roast — coffee roaster",
    html:
      '<section class="demo-quiz" data-rings>' +
        '<small>Roast Quiz</small>' +
        '<h2>What is your coffee profile?</h2>' +
        '<p>From intensity to balance, find the origin that suits your morning.</p>' +
        '<button class="demo-cta" type="button">Start the quiz <i aria-hidden="true">→</i></button>' +
      '</section>',
    start: function (host) {
      var api = PackRings.mount(host.querySelector("[data-rings]"), {
        packs: PACKS, cta: host.querySelector(".demo-cta"),
        packSize: function (w) { var h = Math.max(100, 40 + .104 * w); return [h * .655, h]; }   // tall pouches: 314 × 471 photos
      });
      return api.destroy;
    }
  };

  /* ============================== FOOD ============================== */
  var MENU = [
    { id: "club",    name: "Club smash",      price: 8.5 },
    { id: "fries",   name: "Skin-on fries",   price: 3.5 },
    { id: "rings",   name: "Onion rings",     price: 4 },
    { id: "chicken", name: "Chicken strips",  price: 6.5 },
    { id: "dips",    name: "Three dips",      price: 2 },
    { id: "tots",    name: "Tater tots",      price: 4 },
    { id: "pickle",  name: "Pickle spears",   price: 2.5 },
    { id: "cheese",  name: "Mozzarella sticks", price: 5 }
  ];
  var RINGS = 3, SEATS = 12, SPOTS = 4;

  var food = {
    id: "food", label: "Food",
    concept: "The big table: drag the tray, grab plates as they pass; order and the rest winds back into the kitchen",
    business: "Patty Club — smash-burger delivery",
    html:
      '<div class="bt" data-bt>' +
        '<div class="bt-table" data-table><div class="bt-top" data-top></div><div class="bt-rings" data-rings></div></div>' +
        '<header class="bt-wall"><span class="bt-logo">Patty Club</span><span class="bt-hatch" aria-hidden="true">Kitchen</span><span class="bt-open">Open till 2am</span></header>' +
        '<div class="bt-copy"><h1>Turn the table. Grab what you like.</h1>' +
          '<p>Drag it clockwise and plates come faster. Missed one? Wind it back.</p></div>' +
        '<div class="bt-seat" data-seat>' +
          '<button type="button" data-turn="-1" aria-label="Wind the table back"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 9a6.5 6.5 0 1 1 1.6 5.6M4 3.6V9h5.4"/></svg></button>' +
          '<button type="button" class="bt-grab" data-grab><span data-grab-name></span><b data-grab-price></b></button>' +
          '<button type="button" data-turn="1" aria-label="Turn the table clockwise"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 9a6.5 6.5 0 1 0-1.6 5.6M16 3.6V9h-5.4"/></svg></button>' +
        '</div>' +
        '<section class="bt-tray" data-tray aria-label="Your tray">' +
          '<ul>' + new Array(SPOTS + 1).join("<li></li>") + '</ul>' +
          '<p data-empty>Your tray. Room for four.</p>' +
          '<button type="button" class="bt-order" data-order hidden>Order <b data-sum></b></button>' +
        '</section>' +
        '<section class="bt-ticket" data-ticket hidden>' +
          '<h2 tabindex="-1" data-ticket-title>Order #064</h2><ul data-ticket-list></ul>' +
          '<p class="bt-total"><span>Total</span><b data-ticket-total></b></p><p>On the grill. At your door in 24 minutes.</p>' +
          '<button type="button" data-again>Start a new tray</button>' +
        '</section>' +
        '<p class="bt-sr" role="status" data-status></p>' +
      '</div>',
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var root = q("[data-bt]"), table = q("[data-table]"), top = q("[data-top]"), seat = q("[data-seat]"), trayEl = q("[data-tray]");
      var grabName = q("[data-grab-name]"), grabPrice = q("[data-grab-price]"), order = q("[data-order]"), ticket = q("[data-ticket]"), status = q("[data-status]");
      var spots = Array.prototype.slice.call(trayEl.querySelectorAll("li"));
      var reduced = isReduced(), sc = scope(), dishes = [], tray = [], front = null, busy = false, flights = [];

      /* ---------- layout: read once per load, resize and fonts-ready ---------- */
      var G = {};
      function fit() {
        var w = root.clientWidth, h = root.clientHeight, small = w < 900, wall = small ? 56 : 64;
        var r = small ? Math.min(h - 430, w * 1.15) : Math.min(h - wall - 212, w * .42);
        G = { r: r, cx: w / 2, cy: wall };
        root.style.setProperty("--bt-r", r + "px");
        var box = root.getBoundingClientRect();
        G.left = box.left + scrollX; G.top = box.top + scrollY;
        G.spots = spots.map(function (li) { var b = li.getBoundingClientRect(); return { x: b.left - box.left + b.width / 2, y: b.top - box.top + b.height / 2, w: b.width }; });
      }
      fit();
      sc.on(global, "resize", fit);                                   // before the engine's own, which reads G.r
      if (document.fonts) document.fonts.ready.then(function () { if (api) fit(); });

      var api = PackRings.mount(q("[data-rings]"), {
        packs: MENU, rings: RINGS, perRing: SEATS, phases: [.2, .53, .86],   // none unborn, also when it stands still
        scaleFrom: .1, scaleTo: 1, restScale: 1, zoomDuration: 17, tilt: 5, yFrom: 0, yTo: 0, blur: 0, touch: false,
        birth: 0, introFade: false, exit: .024, exitScale: 0, exitFade: false,       // plates slide out from under the hatch and drop away at the rim, never see-through
        radius: function () { return G.r * .775; },
        packSize: function () { return [G.r * .3, G.r * .3]; },
        render: function (item, r, i) {
          var el = document.createElement("div");
          el.className = "bt-dish";
          el.innerHTML = '<img src="assets/plate-' + item.id + '.webp" alt="" draggable="false"><span>' + money(item.price) + '</span>';
          el.dataset.n = dishes.push({ el: el, item: item, r: r, i: i, gone: false }) - 1;
          return el;
        },
        onLap: function (r, dir) {                                    // reborn in the kitchen: full again. Wound back in: put away
          dishes.forEach(function (d) { if (d.r === r) setGone(d, busy && dir < 0); });
        },
        onFrame: frame
      });
      function setGone(d, v) { if (d.gone !== v) { d.gone = v; d.el.classList.toggle("is-gone", v); } }

      /* ---------- turning: a rigid turn of the rings plus a push outwards (or back) ---------- */
      var angle = 0, vel = 0, drag = null, look = 0;
      function turn(rad) {
        api.turn(rad / (Math.PI * 2));
        api.push(rad * innerHeight * .9);
        angle += rad;
        top.style.transform = "rotate(" + angle.toFixed(4) + "rad)";
      }
      function frame(dt) {
        turnIdle(dt);
        if (!drag && Math.abs(vel) > .01) { turn(vel * dt); vel *= Math.exp(-2.2 * dt); }
        if ((look += dt) > .12) { look = 0; findFront(); }
      }
      function turnIdle(dt) { angle -= dt * .08; top.style.transform = "rotate(" + angle.toFixed(4) + "rad)"; }

      /* ---------- the plate in front of you ---------- */
      function findFront() {
        if (busy) return;
        var best = null, score = 1e9;
        dishes.forEach(function (d) {
          if (d.gone) return;
          var w = api.where(d.r, d.i);
          if (w.p < .25 || w.p > .96) return;
          var s = Math.hypot(w.x, w.y - G.r * .64) - (d === front ? G.r * .07 : 0);   // the current one holds on a little
          if (s < score) { score = s; best = d; }
        });
        if (best === front) return;
        if (front) front.el.classList.remove("is-front");
        front = best;
        if (!front) return;
        front.el.classList.add("is-front");
        grabName.textContent = "Grab " + front.item.name;
        grabPrice.textContent = money(front.item.price);
      }

      /* ---------- tray ---------- */
      function total() { return tray.reduce(function (s, t) { return s + (t ? t.item.price : 0); }, 0); }
      function paintTray() {
        spots.forEach(function (li, n) {
          var t = tray[n];
          if (!t) { li.textContent = ""; return; }
          if (li.firstChild) return;
          var b = document.createElement("button");
          b.type = "button"; b.dataset.back = n; b.setAttribute("aria-label", "Put back " + t.item.name);
          b.innerHTML = '<img src="assets/plate-' + t.item.id + '.webp" alt="">';
          li.appendChild(b);
        });
        var sum = total();
        order.hidden = !sum; q("[data-empty]").hidden = !!sum;
        q("[data-sum]").textContent = money(sum);
      }
      function grab(d) {
        if (busy || !d || d.gone) return;
        var w = api.where(d.r, d.i), item = d.item, n = 0;
        if (w.p < .1) return;                                         // still under the hatch
        while (tray[n]) n++;
        if (n >= SPOTS) {
          status.textContent = "Your tray is full. Put a plate back or order.";
          if (!reduced) trayEl.animate([{ transform: "none" }, { transform: "translateX(-8px)" }, { transform: "translateX(7px)" }, { transform: "none" }], 260);
          return;
        }
        setGone(d, true);
        tray[n] = { item: item };
        paintTray();
        status.textContent = item.name + " is on your tray. Total " + money(total()) + ".";
        findFront();
        if (!reduced) fly(item, w, n);
      }
      function fly(item, w, n) {
        var li = spots[n], to = G.spots[n], size = G.r * .3, el = document.createElement("div");
        var x = G.cx + w.x, y = G.cy + w.y, end = to.w / size;
        el.className = "bt-dish bt-fly";
        el.innerHTML = '<img src="assets/plate-' + item.id + '.webp" alt="">';
        root.appendChild(el);
        li.firstChild.classList.add("is-landing");
        var at = function (px, py, s) { return "translate(" + px + "px," + py + "px) translate(-50%,-50%) scale(" + s + ")"; };
        el.animate([
          { transform: at(x, y, w.scale), easing: "cubic-bezier(.3,0,.6,1)" },
          { transform: at((x + to.x) / 2, Math.min(y, to.y) - 30, Math.max(w.scale, end) * 1.18), easing: "cubic-bezier(.4,0,.4,1)" },
          { transform: at(to.x, to.y, end) }
        ], { duration: 560, fill: "both" });
        var land = function () { el.remove(); if (li.firstChild) li.firstChild.classList.remove("is-landing"); };
        flights.push(land);
        sc.later(land, 560);
      }
      function putBack(n) {
        status.textContent = tray[n].item.name + " is back with the kitchen.";
        tray[n] = null;
        paintTray();
        (trayEl.querySelector("[data-back]") || q("[data-grab]")).focus();
      }

      /* ---------- order: the table winds back into the kitchen, the ticket is what stays ---------- */
      function send() {
        busy = true; vel = 0; drag = null;
        sc.clearTimers(); flights.forEach(function (f) { f(); }); flights = [];
        seat.inert = trayEl.inert = true;
        root.classList.add("is-sending");
        if (front) { front.el.classList.remove("is-front"); front = null; }
        api.speed({ zoom: -11, spin: 5 }, .35);
        sc.later(serve, reduced ? 0 : 1700);
      }
      function serve() {
        dishes.forEach(function (d) { setGone(d, true); });
        api.speed({ zoom: 0, spin: 0 }, .3);
        q("[data-ticket-list]").innerHTML = tray.filter(Boolean).map(function (t) { return "<li><span>" + t.item.name + "</span><span>" + money(t.item.price) + "</span></li>"; }).join("");
        q("[data-ticket-total]").textContent = money(total());
        ticket.hidden = false;
        root.classList.add("is-served");
        q("[data-ticket-title]").focus({ preventScroll: true });
      }
      function again() {
        ticket.hidden = true; busy = false; tray = [];
        spots.forEach(function (li) { li.textContent = ""; });
        paintTray();
        seat.inert = trayEl.inert = false;
        root.classList.remove("is-sending", "is-served");
        dishes.forEach(function (d) { setGone(d, false); });
        api.speed({ zoom: 1, spin: 1 }, .6);
        findFront();
        q("[data-grab]").focus();
      }

      /* ---------- input ---------- */
      function polar(e) { return Math.atan2(e.pageY - G.top - G.cy, e.pageX - G.left - G.cx); }
      sc.on(table, "pointerdown", function (e) {
        if (busy || e.button) return;
        var hit = e.target.closest(".bt-dish");
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, a: polar(e), t: e.timeStamp, moved: false, dish: hit && dishes[hit.dataset.n] };
        vel = 0;
      });
      sc.on(table, "pointermove", function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        if (!drag.moved) {
          if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
          drag.moved = true; drag.a = polar(e); drag.t = e.timeStamp;
          table.setPointerCapture(e.pointerId); root.classList.add("is-dragging");
          return;
        }
        var a = polar(e), d = a - drag.a, dt = Math.max(1, e.timeStamp - drag.t) / 1000;
        if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
        d = clamp(d, -.35, .35);                                      // close to the hatch a small move is a big angle
        drag.a = a; drag.t = e.timeStamp;
        vel += (clamp(d / dt, -7, 7) - vel) * (1 - Math.exp(-18 * dt));
        turn(d);
        if (reduced) findFront();
      });
      function drop(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var d = drag;
        drag = null; root.classList.remove("is-dragging");
        if (!d.moved) { if (e.type === "pointerup") grab(d.dish); }
        else if (e.timeStamp - d.t > 90) vel = 0;                     // held still before letting go
      }
      sc.on(table, "pointerup", drop);
      sc.on(table, "pointercancel", drop);
      sc.on(root, "click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.turn) { if (reduced) { turn(b.dataset.turn * Math.PI * 2 / SEATS); findFront(); } else vel = clamp(vel + b.dataset.turn * 1.7, -5, 5); }
        else if (b.dataset.back) putBack(+b.dataset.back);
        else if (b.matches("[data-grab]")) grab(front);
        else if (b === order) send();
        else if (b.matches("[data-again]")) again();
      });

      paintTray();
      findFront();
      return function () { sc.end(); api.destroy(); api = null; };
    }
  };

  /* ============================== FASHION ============================== */
  var CYCLE = 15;                                                     // s from the first tick to the door
  var STAGES = [
    { id: "wash",  until: .42, name: "Wash, 40°",    note: "Tumbling both ways to loosen the mud." },
    { id: "rinse", until: .7,  name: "Rinse",        note: "Clean water in, everything pulled back through it." },
    { id: "spin",  until: 1,   name: "Spin, 1200",   note: "Out to the wall of the drum. Stand clear." }
  ];
  var OFF = { id: "off", name: "Ready", note: "Load 112. Six pieces, bought back this week." };
  var SWEEP = 300;                                                    // degrees of the dial from off to open

  function dialMark(p, text) {
    var a = (p * SWEEP - 150) * Math.PI / 180, x = 120 + Math.sin(a) * 114, y = 120 - Math.cos(a) * 104;
    return '<text x="' + x.toFixed(1) + '" y="' + (y + 5).toFixed(1) + '">' + text + '</text>';
  }
  function dialTicks() {
    for (var i = 0, s = ""; i <= 50; i++) {
      var big = [0, 21, 35, 50].indexOf(i) > -1;
      s += '<path d="M120 ' + (big ? 32 : 38) + 'V46" transform="rotate(' + (i / 50 * SWEEP - 150) + ' 120 120)"' + (big ? ' class="is-big"' : '') + '/>';
    }
    return s;
  }

  var fashion = {
    id: "fashion", label: "Fashion",
    concept: "Wash cycle: turn the timer dial and a drum of worn clothes washes, rinses and spins clean; the door opens on one mended piece",
    business: "Second Seam — circular resale & repair",
    html:
      '<div class="wc" data-wc data-stage="off">' +
        '<header class="wc-head"><span class="wc-logo">Second Seam</span><span>Laundry room</span></header>' +
        '<div class="wc-machine">' +
          '<div class="wc-drum" data-drum>' +
            '<div class="wc-holes" data-holes></div><div class="wc-load" data-load></div>' +
            '<div class="wc-water wc-water--dirty"><i></i></div><div class="wc-water wc-water--clear"><i></i></div>' +
            '<div class="wc-suds" aria-hidden="true">' + new Array(5).join("<i></i>") + '</div>' +
          '</div>' +
          '<img class="wc-piece" data-piece alt="Blue jeans, the left knee darned by hand" hidden>' +
          '<div class="wc-door" aria-hidden="true"></div>' +
        '</div>' +
        '<div class="wc-panel" data-panel>' +
          '<h1>One good wash <em>before the mending.</em></h1>' +
          '<div class="wc-controls">' +
            '<div class="wc-dial" data-dial role="slider" tabindex="0" aria-label="Wash programme" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">' +
              '<svg viewBox="0 0 240 240" aria-hidden="true">' + dialTicks() + dialMark(0, "Off") + dialMark(.21, "Wash") + dialMark(.56, "Rinse") + dialMark(.85, "Spin") + dialMark(1, "Open") + '</svg>' +
              '<i class="wc-bezel"></i><i class="wc-knob" data-knob></i></div>' +
            '<div class="wc-read"><p class="wc-stage" role="status" data-name></p><p data-note></p>' +
              '<span class="wc-bar" aria-hidden="true"><i data-bar></i></span>' +
              '<button type="button" data-start></button></div>' +
          '</div>' +
        '</div>' +
        '<section class="wc-ticket" data-ticket hidden>' +
          '<p>Out of the wash, off the mending table</p>' +
          '<h2 tabindex="-1" data-ticket-title>Straight-leg jeans, 1994</h2>' +
          '<ul><li>Mud and axle grease, gone at 40°</li><li>Left knee darned by hand in red</li><li>Waist 32, leg 32, third owner wanted</li></ul>' +
          '<div class="wc-buy"><b>£62</b><button type="button" class="wc-reserve" data-reserve></button><button type="button" data-again>Wash another load</button></div>' +
        '</section>' +
      '</div>',
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var root = q("[data-wc]"), panel = q("[data-panel]"), dial = q("[data-dial]"), knob = q("[data-knob]"), bar = q("[data-bar]"), holes = q("[data-holes]");
      var start = q("[data-start]"), ticket = q("[data-ticket]"), piece = q("[data-piece]"), reserve = q("[data-reserve]");
      var reduced = isReduced(), sc = scope(), api = null, dirts = [], alive = true;
      var P = 0, shown = -1, running = false, stage = null, ended = false, reserved = false, beat = 0, dir = 1;

      var G = {};
      function fit() {
        var d = dial.getBoundingClientRect();
        G = { r: q("[data-drum]").clientWidth / 2, x: d.left + scrollX + d.width / 2, y: d.top + scrollY + d.height / 2 };
      }
      fit();
      sc.on(global, "resize", fit);                                   // before the engine's own, which reads G.r
      if (document.fonts) document.fonts.ready.then(function () { if (alive && !ended) fit(); });

      PackRingsGarments(function (g) {
        if (!alive) return;
        piece.src = g.mended;
        api = PackRings.mount(q("[data-load]"), {
          packs: g.load, rings: 3, perRing: 6, phases: [.12, .45, .78],
          scaleFrom: .3, scaleTo: 2.3, restScale: 1, zoomDuration: 14, spinDuration: 120, tilt: 34, yFrom: 0, yTo: 0, blur: 2, stack: true, touch: false, birth: .09, introFade: false,
          radius: function () { return G.r * .49; },
          packSize: function () { return [G.r * .58, G.r * .62]; },
          render: function (item) {
            var el = document.createElement("div");
            el.className = "wc-cloth";
            el.innerHTML = '<img src="' + item.clean + '" alt="" draggable="false"><img src="' + item.dirt + '" alt="" draggable="false">';
            dirts.push(el.lastChild);
            return el;
          },
          onFrame: frame
        });
        shown = -1; paint(); setSpeed();
      });

      /* ---------- one number, P (0 off → 1 open), drives the dial, the dirt and the programme ---------- */
      function paint() {
        if (P === shown) return;
        shown = P;
        knob.style.transform = "rotate(" + (P * SWEEP - 150).toFixed(2) + "deg)";
        bar.style.transform = "scaleX(" + P.toFixed(4) + ")";
        var left = clamp(1 - P / .82, 0, 1).toFixed(3);               // clean just before the spin is over
        dirts.forEach(function (el) { el.style.opacity = left; });
        var pct = Math.round(P * 20) * 5;
        if (dial.getAttribute("aria-valuenow") !== String(pct)) dial.setAttribute("aria-valuenow", pct);
        var s = P <= 0 ? OFF : STAGES.filter(function (x) { return P <= x.until; })[0];
        if (s === stage) return;
        stage = s;
        root.dataset.stage = s.id;
        q("[data-name]").textContent = s.name; q("[data-note]").textContent = s.note;
        dial.setAttribute("aria-valuetext", s.name);
        setSpeed();
      }
      function setSpeed() {
        if (!api || ended) return;
        beat = 0; dir = 1;
        if (!running) api.speed({ zoom: .35, spin: 1.2 }, .8);        // hand-turned or paused: barely drifting
        else if (stage.id === "wash") api.speed({ zoom: 1.6, spin: 13 }, .6);
        else if (stage.id === "rinse") api.speed({ zoom: -1.8, spin: -6 }, .9);
        else if (stage.id === "spin") api.speed({ zoom: 3, spin: 75 }, 1.8);
      }
      function frame(dt) {
        if (running) {
          P = Math.min(1, P + dt / CYCLE);
          paint();
          if (stage.id === "wash" && (beat += dt) > 1.7) { beat = 0; dir = -dir; api.speed({ spin: 13 * dir }, .6); }
          if (P >= 1) open();
        }
        holes.style.transform = "rotate(" + (api.state()[0].angle % 360).toFixed(2) + "deg)";
      }
      function set(p) {                                               // by hand: turning the timer also pushes the drum
        if (ended) return;
        p = clamp(p, 0, 1);
        if (api) api.push((p - P) * innerHeight * 6);
        P = p; paint();
        if (P >= 1) open();
      }
      function label() { start.textContent = running ? "Pause" : P > 0 ? "Carry on" : "Start the wash"; }
      function run(v) {
        if (ended || v === running) return;
        running = v; label(); setSpeed();
        sc.clearTimers();
        if (reduced && v) hop();
      }
      function hop() {                                                // reduced motion: one still step per stage
        sc.later(function () {
          P = { off: .2, wash: .56, rinse: .85, spin: 1 }[stage.id];
          paint();
          if (P >= 1) open(); else hop();
        }, stage.id === "off" ? 200 : 1300);
      }

      /* ---------- the door ---------- */
      function open() {
        if (ended) return;
        ended = true; running = false; drag = null;
        sc.clearTimers();
        var focused = panel.contains(document.activeElement);
        panel.inert = true;
        if (api) api.speed({ zoom: 0, spin: 0 }, .9);
        sc.later(function () {
          root.dataset.stage = "open";
          panel.hidden = true; ticket.hidden = false; piece.hidden = false;
          if (focused || document.activeElement === document.body) q("[data-ticket-title]").focus({ preventScroll: true });
        }, reduced ? 0 : 950);
      }
      function again() {
        ended = false; P = 0; reserved = false; stage = null;
        ticket.hidden = true; piece.hidden = true; panel.hidden = false; panel.inert = false;
        paintReserve(); paint(); label();
        start.focus({ preventScroll: true });
      }
      function paintReserve() { reserve.textContent = reserved ? "Reserved for 48 hours ✓" : "Reserve this pair"; }

      /* ---------- input ---------- */
      var drag = null;
      function polar(e) { return Math.atan2(e.pageY - G.y, e.pageX - G.x) * 180 / Math.PI; }
      sc.on(dial, "pointerdown", function (e) {
        if (e.button || ended) return;
        run(false);
        drag = { id: e.pointerId, a: polar(e), from: P };
        dial.setPointerCapture(e.pointerId);
      });
      sc.on(dial, "pointermove", function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var a = polar(e), d = a - drag.a;
        if (d > 180) d -= 360; else if (d < -180) d += 360;
        drag.a = a;
        set(P + d / SWEEP);
      });
      function drop(e) {                                              // let go and the timer ticks on by itself
        if (!drag || e.pointerId !== drag.id) return;
        drag = null;
        if (P > 0) run(true); else label();
      }
      sc.on(dial, "pointerup", drop);
      sc.on(dial, "pointercancel", drop);
      sc.on(dial, "keydown", function (e) {
        var step = { ArrowRight: .05, ArrowUp: .05, ArrowLeft: -.05, ArrowDown: -.05, PageUp: .2, PageDown: -.2 }[e.key];
        if (e.key === "Home") step = -1; else if (e.key === "End") step = 1;
        else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); run(!running); return; }
        if (!step) return;
        e.preventDefault();
        run(false); set(P + step); label();
      });
      sc.on(start, "click", function () { run(!running); });
      sc.on(reserve, "click", function () { reserved = !reserved; paintReserve(); });
      sc.on(q("[data-again]"), "click", again);

      paint(); label(); paintReserve();
      return function () { alive = false; sc.end(); if (api) api.destroy(); };
    }
  };

  global.PackRingsVariants = [original, food, fashion];
})(window);
