/*
 * Ink Comic — concept variants. Same engine (a picture engraved live: two flat tones, hatching that follows
 * darkness, pen outlines, an 8 fps boil under 60 fps movement, hard-edged ink clouds, typed caption), new forms:
 *   original  a comic page: a wanderer in the mist, close-up panels and a caption arrive on scroll (Santioni rebuild)
 *   food      name your poison: a hot sauce label. The heat slider drives the ink itself, from calm engraving to
 *             smoke, flame and a rattling panel; then the label is pressed onto the bottle (Patty Club)
 *   fashion   paid in cloth: a credit note on an uncut sheet. Old garments go on the counter and the note is engraved
 *             for what they are worth; hold it to the light, sign it, cut it out, spend it (Second Seam)
 *
 * window.InkComicVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function part(p, a, b) { return clamp01((p - a) / (b - a)); }
  function inOut(p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function follow(cur, to, rate, dt) { return cur + (to - cur) * (1 - Math.exp(-rate * dt)); }
  function rnd(n) { var s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }
  /* no WebGL2: say so plainly instead of leaving controls that do nothing */
  function without(root, text) {
    var p = document.createElement("p");
    p.className = "ic-without"; p.textContent = text;
    root.replaceChildren(p);
    return function () {};
  }
  function isReduced() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }

  /* listeners and timers that all go away with one call */
  function scope() {
    var offs = [], timers = [];
    return {
      on: function (el, ev, fn, opt) { el.addEventListener(ev, fn, opt); offs.push(function () { el.removeEventListener(ev, fn, opt); }); },
      later: function (fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; },
      end: function () { timers.forEach(clearTimeout); offs.forEach(function (f) { f(); }); }
    };
  }

  /* ============================== ORIGINAL ============================== */
  var original = {
    id: "original", label: "Original",
    concept: "Comic page: a wanderer engraved from one photo, panels and a typed caption arrive on scroll",
    business: "Wanderer — spirits story",
    html:
      '<section class="ic"><div class="ic__stage"><canvas class="ic__canvas"></canvas><div class="ic__caption"></div></div></section>' +
      '<div class="demo-end">SCROLL BACK UP TO REPLAY</div>',
    start: function (host) {
      return InkComic.mount(host.querySelector(".ic"), { image: "assets/wanderer.webp" }).destroy;
    }
  };

  /* ============================== FOOD ============================== */
  var SAUCES = [
    { name: "Mild Manners", heat: "mild",   price: "£4.50", warn: ["SAFE NEAR GRANDPARENTS.", "THEY MAY ASK FOR MORE."] },
    { name: "Warm Regards", heat: "warm",   price: "£4.50", warn: ["YOU MAY WANT TO", "LOOSEN YOUR COLLAR."] },
    { name: "Hot Gossip",   heat: "hot",    price: "£5.00", warn: ["IT STARTS AS A WHISPER.", "THEN EVERYONE KNOWS."] },
    { name: "Bad Decision", heat: "fierce", price: "£5.50", warn: ["KEEP MILK WITHIN REACH.", "TELL SOMEONE WHERE YOU ARE."] },
    { name: "Last Words",   heat: "lava",   price: "£6.00", warn: ["DO NOT TOUCH YOUR EYES.", "OR ANYONE ELSE'S."] }
  ];
  /* the scene burns down from a sunny kitchen to a night fire */
  var SKY = [[0, "#f2b705"], [.5, "#ee8a18"], [.8, "#98260f"], [1, "#4a120c"]];
  var SMOKE = [[0, "#fff3df"], [.45, "#fff3df"], [.85, "#d0603a"], [1, "#8a3322"]];
  var OPENING = .56, PRESS = 1.15, HIT = .62;                            // first heat shown; press length in s, and when it lands

  function sauceAt(heat) { return SAUCES[Math.min(4, Math.floor(heat * 5))]; }

  var food = {
    id: "food", label: "Food",
    concept: "Hot sauce: a heat slider sets the engraving on fire, then its label is pressed on",
    business: "Patty Club — smash-burger delivery",
    html:
      '<section class="np" data-np>' +
        '<div class="ic__stage np-stage"><canvas class="ic__canvas" aria-hidden="true"></canvas><div class="ic__caption np-warning" aria-hidden="true"></div></div>' +
        '<header class="np-title" data-title><span>Patty Club hot sauce</span><h1>Name your poison</h1></header>' +
        '<form class="np-mix" data-mix>' +
          '<label class="np-heat"><b>How hot?</b><output data-level></output>' +
            '<span class="np-track"><i aria-hidden="true"></i><input type="range" min="0" max="100" step="1" data-heat></span></label>' +
          '<label class="np-name"><b>Who is it for?</b><input type="text" maxlength="12" autocomplete="off" spellcheck="false" placeholder="Your name" data-who></label>' +
          '<button type="submit">Press the label</button>' +
        '</form>' +
        '<section class="np-order" data-order hidden>' +
          '<h2 tabindex="-1" data-name></h2>' +
          '<dl><div><dt>Bottle</dt><dd data-number></dd></div><div><dt>For</dt><dd data-for></dd></div><div><dt>Heat</dt><dd data-hot></dd></div><div><dt>150 ml</dt><dd data-price></dd></div></dl>' +
          '<button type="button" class="np-add" data-add>Add to my order</button>' +
          '<p data-added hidden>In the bag. It rides with your next burger.</p>' +
          '<button type="button" class="np-again" data-again>Mix another</button>' +
        '</section>' +
        '<p class="np-sr" role="status" data-status></p>' +
      '</section>',
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var root = q("[data-np]"), slider = q("[data-heat]"), who = q("[data-who]"), mix = q("[data-mix]"), order = q("[data-order]"), added = q("[data-added]");
      var add = q("[data-add]"), warning = q(".np-warning"), status = q("[data-status]");
      var reduced = isReduced(), sc = scope(), art = InkComicSauce(), api = null;
      var goal = reduced ? OPENING : 0, heat = goal, touched = reduced, shown = null, warned = 0;
      var press = 0, pressing = false, pressed = false, shake = 0, dirty = true, tick = -1, serial = "";
      var S = { figureCrop: art.BOTTLE, horizon: .8, colors: {}, hatch: [1, 1, 0, 1], flow: [0, 0], offset: [0, 0], figure: [0, 0, 0, 0], caption: 0 };
      var L = S.label = { crop: art.LABEL, sky: true };

      /* ---------- layout: read once per load, resize and fonts-ready ---------- */
      var G = {};
      function fit() {
        var w = root.clientWidth, h = root.clientHeight, tall = w < 900;
        if (tall) {
          var top = q("[data-title]").offsetTop + q("[data-title]").offsetHeight + warning.offsetHeight + 14;
          var low = Math.min(mix.hidden ? 1e5 : mix.offsetTop, order.hidden ? 1e5 : order.offsetTop) - 12, room = low - top;
          G.lh = Math.min(room * .92, w * .72 / art.labelAspect); G.lx = w * .42; G.ly = top + room / 2;
          G.bh = room * 1.16; G.bx = w * .84; G.by = low + 14 - G.bh;
          G.eh = room * 1.5; G.ex = w * .5; G.ey = low + 14 - G.eh;
        } else {
          G.lh = Math.min(h * .61, w * .36); G.lx = w * .585; G.ly = h * .49;
          G.bh = h * .9; G.bx = w * .845; G.by = h * .905 - G.bh;
          G.eh = h * 1.06; G.ex = w * .67; G.ey = h * .935 - G.eh;
        }
        S.horizon = tall ? (low - 26) / h : .84;
      }

      /* ---------- the ink follows the heat ---------- */
      function repaint(time) {
        art.paint({ heat: heat, time: time, still: reduced, sauce: shown.name, who: who.value.trim() ? "For " + who.value.trim() : serial ? "For whoever dares" : "Your name here", number: serial, price: shown.price });
        api.refresh("image"); api.refresh("plate");
        dirty = false;
      }
      function name() {
        var next = sauceAt(goal);
        q("[data-level]").textContent = next.name;
        slider.setAttribute("aria-valuetext", next.name + ", " + next.heat);
        if (next === shown) return;
        shown = next; dirty = true;
        clearTimeout(warned);
        warned = sc.later(function () { api.type(next.warn); sc.later(fit, 0); }, touched && !reduced ? 220 : 0);   // skip the names the slider only passes
      }

      function scene(v) {
        if (!touched && v.time > .7) {                                   // the opening turns the heat up by itself
          goal = OPENING * inOut(part(v.time, .7, 2.3));
          slider.value = Math.round(goal * 100);
          name();
          if (goal === OPENING) touched = true;
        }
        heat = reduced ? goal : follow(heat, goal, 7, v.dt);
        var h2 = heat * heat, beat = Math.floor(v.time * lerp(6, 16, heat)), p = 0;
        if (pressing) {
          press = reduced ? 1 : Math.min(1, press + v.dt / PRESS);
          p = press;
          if (p >= HIT && !pressed) land();
        }
        shake = reduced ? 0 : follow(shake, 0, 5, v.dt);
        if (beat !== tick && (!reduced || dirty) || dirty) { tick = beat; repaint(v.time); }

        var wild = reduced ? 0 : h2 * (pressed ? .25 : 1) + shake;
        S.hatch[0] = lerp(.74, 1.5, heat); S.hatch[1] = lerp(.2, 9, h2) + shake * 8; S.hatch[2] = lerp(-.07, .15, heat); S.hatch[3] = lerp(.3, 3, heat);
        S.boil = lerp(4, 16, heat);
        S.clouds = lerp(.88, 1, heat) + shake * .25;
        S.flame = clamp01((heat - .42) / .58) * (1 + shake * .35);
        if (!reduced) { S.flow[0] += v.dt * h2 * .8; S.flow[1] += v.dt * (.35 + heat * 1.5); }
        S.offset[0] = (rnd(beat) - .5) * 4 * wild + heat * 5; S.offset[1] = heat * -4;
        S.colors.sky = art.ramp(SKY, heat).map(unit); S.colors.cloud = art.ramp(SMOKE, heat).map(unit);

        // bottle: waits beside the label, then steps into the middle to take it
        var go = inOut(part(p, 0, HIT)), bh = lerp(G.bh, G.eh, go), bw = bh * art.bottleAspect, jx = (rnd(beat + 9) - .5) * wild * 9;
        var bx = lerp(G.bx, G.ex, go) + jx, by = lerp(G.by, G.ey, go) + Math.max(0, shake) * 10;
        S.figure[0] = bx - bw / 2; S.figure[1] = by; S.figure[2] = bw; S.figure[3] = bh;

        // label: lifts off, slams down, then wraps round the glass
        var lift = Math.sin(Math.PI * part(p, 0, .5)), wrap = inOut(part(p, HIT - .08, HIT + .16));
        var lw = lerp(G.lh * art.labelAspect * (1 + lift * .1), bw * .97, go);
        L.w = lw; L.h = lw / art.labelAspect;
        L.x = lerp(G.lx + (rnd(beat + 3) - .5) * wild * 16, bx, go);
        L.y = lerp(G.ly + (rnd(beat + 5) - .5) * wild * 12, by + bh * .682, go) - lift * G.lh * .12;
        L.rot = lerp(-.06 + (rnd(beat + 7) - .5) * wild * .13, 0, go) - lift * .1;
        L.curve = wrap; L.sag = wrap * .05;
        S.caption = v.time > (reduced ? 0 : .5) ? 1 : 0;
        return S;
      }
      function unit(c) { return c / 255; }

      /* ---------- the label meets the bottle ---------- */
      function land() {
        pressed = true; shake = reduced ? 0 : 1; dirty = true;
        serial = "No. " + (1000 + Math.floor(rnd(who.value.length * 7 + goal * 100 + (who.value.charCodeAt(0) || 3)) * 8999));
        q("[data-name]").textContent = shown.name;
        q("[data-number]").textContent = serial;
        q("[data-for]").textContent = who.value.trim() || "Whoever dares";
        q("[data-hot]").textContent = shown.heat;
        q("[data-price]").textContent = shown.price;
        sc.later(function () {
          mix.hidden = true; order.hidden = false; add.hidden = false; added.hidden = true;
          status.textContent = shown.name + " is pressed and ready to order. " + serial + ", " + shown.price + ".";
          q("[data-name]").focus({ preventScroll: true });
        }, reduced ? 0 : 420);
      }

      fit();
      name();
      api = InkComic.mount(root, {
        image: art.tone, plate: art.colour, levels: [0, 1], caption: shown.warn, scene: scene,
        colors: { ink: "#2b1610", tan: "#d9a77a", paper: "#fff3df", sky: "#f2b705", ground: "#fff3df", flameA: "#d7261e", flameB: "#f2b705" }
      });
      if (!api.type) { sc.end(); return without(root, "Our labels are engraved with WebGL2, and this browser has it switched off."); }
      slider.value = Math.round(goal * 100);
      sc.on(global, "resize", fit);
      if (document.fonts) Promise.all([document.fonts.load("400 40px 'Archivo Black'"), document.fonts.ready]).then(function () { if (api) { fit(); dirty = true; } });

      sc.on(slider, "input", function () { touched = true; goal = slider.value / 100; name(); });
      sc.on(who, "input", function () { dirty = true; });
      sc.on(mix, "submit", function (e) {
        e.preventDefault();
        if (pressing) return;
        touched = true; pressing = true;
        mix.classList.add("is-busy");
      });
      sc.on(add, "click", function () {
        add.hidden = true; added.hidden = false;
        status.textContent = shown.name + " added to your order.";
        q("[data-again]").focus({ preventScroll: true });
      });
      sc.on(q("[data-again]"), "click", function () {
        press = 0; pressing = pressed = false; serial = ""; who.value = ""; dirty = true;
        order.hidden = true; mix.hidden = false; mix.classList.remove("is-busy");
        status.textContent = "";
        fit();
        slider.focus({ preventScroll: true });
      });

      return function () { sc.end(); api.destroy(); api = null; };
    }
  };

  /* ============================== FASHION ============================== */
  var REPAIRS = [["Button sewn back on", 4], ["Zip replaced", 14], ["Darned jeans", 38], ["Rewoven coat", 64]];
  var CUT = 1.7, FULL = 78;                                              // seconds to cut the note out; every garment together, £

  var fashion = {
    id: "fashion", label: "Fashion",
    concept: "Old clothes on the counter engrave a credit note; light it, sign it, cut it out",
    business: "Second Seam — buy, mend, resell",
    html:
      '<section class="pc" data-pc>' +
        '<div class="pc-sheet" data-sheet><canvas aria-hidden="true"></canvas></div>' +
        '<div class="pc-dark" data-dark></div>' +
        '<div class="pc-slot" data-slot>' +
          '<div class="ic__stage pc-note" data-note><canvas class="ic__canvas" role="img" aria-label="A Second Seam credit note with an engraved portrait of a hooded wanderer"></canvas></div>' +
          '<svg class="pc-cut" data-cut aria-hidden="true"><rect/></svg>' +
          '<svg class="pc-blades" data-blades viewBox="-30 -20 60 40" aria-hidden="true"><g><path d="M26 0L-8 -3L-14 -8"/><circle cx="-19" cy="-11" r="6.5"/></g><g><path d="M26 0L-8 3L-14 8"/><circle cx="-19" cy="11" r="6.5"/></g></svg>' +
        '</div>' +
        '<header class="pc-head"><span>Second Seam</span><button type="button" aria-pressed="false" data-light>Hold it to the light</button></header>' +
        '<div class="ic__caption pc-good" aria-hidden="true"></div>' +
        '<section class="pc-counter" data-counter>' +
          '<div class="pc-intro"><h1>Paid in cloth</h1><p data-hint></p></div>' +
          '<ul class="pc-bag" data-bag></ul>' +
          '<div class="pc-act" data-act><b data-sum>£0</b>' +
            '<button type="button" class="is-main" data-sign hidden>Sign the note</button>' +
            '<button type="button" class="is-main" data-snip hidden>Cut it out</button>' +
            '<button type="button" data-auto hidden>Sign for me</button>' +
            '<button type="button" data-rub hidden>Rub it out</button>' +
            '<button type="button" data-back hidden>Back</button>' +
          '</div>' +
        '</section>' +
        '<section class="pc-spend" data-spend hidden>' +
          '<div><h2 tabindex="-1" data-yours></h2><p data-valid></p></div>' +
          '<ul data-list></ul>' +
          '<div class="pc-act"><p data-left></p><button type="button" data-again>Start a new note</button></div>' +
        '</section>' +
        '<p class="pc-sr" role="status" data-status></p>' +
      '</section>',
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var root = q("[data-pc]"), slot = q("[data-slot]"), note = q("[data-note]"), dark = q("[data-dark]"), sheet = q("[data-sheet]"), counter = q("[data-counter]"), spend = q("[data-spend]");
      var bag = q("[data-bag]"), hint = q("[data-hint]"), status = q("[data-status]"), lightBtn = q("[data-light]"), knife = q("[data-cut] rect"), blades = q("[data-blades]"), legs = blades.querySelectorAll("g");
      var btn = {}; ["sign", "snip", "auto", "rub", "back", "again"].forEach(function (k) { btn[k] = q("[data-" + k + "]"); });
      var reduced = isReduced(), sc = scope(), alive = true, api = null, art = null, page = document.createElement("canvas"), L = null, G = {};
      var step = "fill", put = [], strokes = [], total = 0, spent = [], flying = [];
      var v = 0, count = 0, dirty = true, tick = -1, stamp = { show: 0, i: -1 }, zoom = 0, lift = 0, cut = 0, lit = 0, held = false, holding = false;
      var tilt = { x: 0, y: 0, tx: 0, ty: 0 }, writing = null, auto = null, opening = 0;
      var until = new Date(); until.setFullYear(until.getFullYear() + 1);
      until = until.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
      var S = { horizon: 2, colors: {}, hatch: [1, 1, 0, 1], panel: null, flow: [0, 0] };

      /* ---------- layout: read once per load, resize and fonts-ready ---------- */
      function fit() {
        var w = root.clientWidth, h = root.clientHeight, small = w < 700, top = small ? 60 : 72;
        var low = Math.min(counter.hidden ? 1e5 : counter.offsetTop, spend.hidden ? 1e5 : spend.offsetTop), room = low - top - (small ? 50 : 66);
        var nh = Math.min(room, (w - (small ? 28 : 120)) / (small ? 1.36 : 2.2)), nw = nh * (small ? 1.36 : 2.2);
        if (!small && nh === room) nw = Math.min(w - 120, nh * 2.45);
        nw = Math.round(nw); nh = Math.round(nh);
        G = { x: Math.round((w - nw) / 2), y: Math.round(top + (room - nh) / 2), w: nw, h: nh, k: Math.max(1, Math.min(2, devicePixelRatio || 1)), gap: Math.max(16, nh * .06) };
        L = InkComicNote.layout(nw, nh);
        slot.style.cssText = "left:" + G.x + "px;top:" + G.y + "px;width:" + nw + "px;height:" + nh + "px";
        root.style.setProperty("--pc-glow", Math.round(G.y + nh / 2) + "px");
        q(".pc-good").style.top = G.y + nh + (small ? 12 : 18) + "px";
        page.width = Math.round(nw * G.k); page.height = Math.round(nh * G.k);
        InkComicNote.sheet(sheet.firstChild, w, h, G.x, G.y, L, G.k);
        var m = G.gap / 2;
        [["x", -m], ["y", -m], ["width", nw + m * 2], ["height", nh + m * 2]].forEach(function (a) { knife.setAttribute(a[0], a[1]); });
        G.around = 2 * (nw + nh + m * 4);
        knife.style.strokeDasharray = G.around; knife.style.strokeDashoffset = G.around * (1 - cut);
        S.label = Object.assign({ rot: -.04, sky: true, t: 0 }, L.vignette);
        S.mark = L.mark; S.thread = L.thread;
        var a = L.window, x = a[0], y = a[1], b = a[2], c = a[3];
        S.panel = [[x, y + 1], [x + b, y - 1], [x + b + 1, y + c], [x - 1, y + c]];
        S.figure = cover(a, 560 / 730);
        dirty = true;
        if (api) api.measure();
      }
      function cover(r, aspect) {                                        // fills the window, keeps the hood in, lets the shoulder run off
        var h = Math.max(r[3], r[2] / aspect) * 1.02, w = h * aspect;
        return [r[0] + (r[2] - w) * .62, r[1] + r[3] - h + 2, w, h];
      }

      /* ---------- the note ---------- */
      function print() {
        InkComicNote.page(page.getContext("2d"), L, {
          v: v, sum: Math.round(count), strokes: strokes, light: held ? 1 : 0,
          made: put.map(function (i) { return art.crops[i].name.toLowerCase(); }),
          serial: put.length ? "SS-" + put.map(function (i) { return art.crops[i].code; }).join("-") + "-" + total : "SPECIMEN",
          until: step === "fill" ? "" : "Valid until " + until
        });
        api.refresh("page");
        dirty = false;
      }
      function scene(V) {
        var dt = V.dt, goal = .1 + .9 * Math.pow(total / FULL, .62), beat = Math.floor(V.time * 14);
        v = reduced ? goal : follow(v, goal, 2.2, dt);
        count = reduced || Math.abs(total - count) < .4 ? total : follow(count, total, 4, dt);
        if (Math.abs(v - goal) > .002 || count !== total) dirty = true;
        if (auto) write(dt);
        if (dirty && (reduced || beat !== tick)) { tick = beat; print(); }   // the plate is cut in the same choppy beat as the ink

        // crude woodcut when it is worth nothing, bank-grade line when it is worth a coat
        S.hatch[0] = lerp(2.1, .74, v); S.hatch[1] = lerp(3.4, .4, v); S.hatch[2] = lerp(.12, 0, v); S.hatch[3] = lerp(2.4, .3, v);
        S.boil = lerp(9, 5, v); S.clouds = lerp(.9, 1, v);

        // small panel: the last garment put down
        var want = put.length ? put[put.length - 1] : -1;
        if (stamp.i !== want) { stamp.show = reduced ? 0 : Math.max(0, stamp.show - dt * 5); if (!stamp.show) { stamp.i = want; } }
        else if (want > -1) stamp.show = reduced ? 1 : Math.min(1, stamp.show + dt * 2.4);
        S.label.t = 1 - Math.pow(1 - stamp.show, 3);
        if (stamp.i > -1) S.label.crop = art.crops[stamp.i].crop;

        // light, tilt, zoom to the signature, lift off the sheet
        var lean = Math.min(1, Math.hypot(tilt.x, tilt.y)), glow = held || holding ? 1 : step === "sign" ? 0 : lean * .55;
        lit = reduced ? glow : follow(lit, glow, 7, dt);
        S.light = lit;
        var flat = step === "sign" || step === "cut" ? 0 : 1;
        tilt.x = reduced ? 0 : follow(tilt.x, tilt.tx * flat, 8, dt); tilt.y = reduced ? 0 : follow(tilt.y, tilt.ty * flat, 8, dt);
        zoom = reduced ? +(step === "sign") : follow(zoom, step === "sign" ? 1 : 0, 7, dt);
        lift = reduced ? +(step === "spend") : follow(lift, step === "spend" ? 1 : 0, 4, dt);
        G.z = 1 + zoom * (L.wide ? .1 : .42) - lift * .05;
        G.dx = (.5 - (L.sign[0] + L.sign[2] / 2) / L.w) * L.w * G.z * zoom * (L.wide ? .6 : .92);
        G.dy = (.5 - L.sign[1] / L.h) * L.h * zoom * (L.wide ? .3 : .75);
        note.style.transform = "perspective(1300px) translate3d(" + G.dx.toFixed(2) + "px," + G.dy.toFixed(2) + "px,0) scale(" + G.z.toFixed(4) + ") rotateX(" + (-tilt.y * 13).toFixed(3) + "deg) rotateY(" + (tilt.x * 15).toFixed(3) + "deg) rotateZ(" + (-lift * 1.2).toFixed(3) + "deg)";
        dark.style.opacity = (Math.max(0, lit - .55) / .45).toFixed(3);

        if (step === "cut") {
          cut = reduced ? 1 : Math.min(1, cut + dt / CUT);
          knife.style.strokeDashoffset = G.around * (1 - cut);
          snip(cut);
          if (cut === 1) { step = "spend"; sc.later(open, reduced ? 0 : 60); }
        }
        return S;
      }
      function snip(c) {                                                 // blades walk clockwise round the note
        var m = G.gap / 2, w = G.w + m * 2, h = G.h + m * 2, d = c * G.around, x, y, r;
        if (d < w) { x = d; y = 0; r = 0; } else if (d < w + h) { x = w; y = d - w; r = 90; }
        else if (d < 2 * w + h) { x = w - (d - w - h); y = h; r = 180; } else { x = 0; y = h - (d - 2 * w - h); r = 270; }
        blades.style.transform = "translate(" + (x - m) + "px," + (y - m) + "px) rotate(" + r + "deg)";
        var bite = Math.abs(Math.sin(c * 60)) * 15;
        legs[0].style.transform = "rotate(" + bite + "deg)"; legs[1].style.transform = "rotate(" + -bite + "deg)";
      }

      /* ---------- the counter ---------- */
      function say(text) { hint.textContent = text; }
      function refresh() {
        total = put.reduce(function (n, i) { return n + art.crops[i].value; }, 0);
        q("[data-sum]").textContent = "£" + total;
        Array.prototype.forEach.call(bag.children, function (li, i) {
          var on = put.indexOf(i) > -1;
          li.firstChild.classList.toggle("is-put", on);
          li.firstChild.setAttribute("aria-pressed", on);
        });
        show();
        say(total ? "Add more, or tap a garment to take it back." : "Put old clothes on the counter. We engrave a note for what they are worth.");
        api.type([total ? "GOOD FOR £" + total + " AT SECOND SEAM." : "WORTH NOTHING YET."]);
        dirty = true;
      }
      function show() {
        var signing = step === "sign", signed = strokes.length > 0 && !auto;
        btn.sign.hidden = step !== "fill" || !total;
        btn.auto.hidden = !signing || strokes.length > 0;
        btn.snip.hidden = btn.rub.hidden = !signing || !signed;
        btn.back.hidden = !signing;
        bag.inert = step !== "fill";
        counter.dataset.step = step;
        root.classList.toggle("is-signing", signing || step === "cut");
      }
      function toggle(i, from) {
        if (step !== "fill") return;
        clearTimeout(opening);
        var at = put.indexOf(i);
        if (at > -1) { put.splice(at, 1); status.textContent = art.crops[i].name + " taken back. The note is worth £" + (total - art.crops[i].value) + "."; refresh(); return; }
        put.push(i);
        status.textContent = art.crops[i].name + " on the counter. The note is worth £" + (total + art.crops[i].value) + ".";
        fly(i, from);
        refresh();
      }
      /* a copy of the garment goes to the small panel and is pressed flat there */
      function fly(i, from) {
        if (reduced) return;
        var src = bag.children[i].querySelector("canvas"), a = from || src.getBoundingClientRect(), b = root.getBoundingClientRect(), c = copy(i, a.width);
        var tx = G.x + L.vignette.x - a.width / 2, ty = G.y + L.vignette.y - a.height / 2, s = L.vignette.h / a.height;
        root.appendChild(c); flying.push(c);
        var x = a.left - b.left, y = a.top - b.top;
        c.animate([
          { transform: "translate(" + x + "px," + y + "px) scale(1)", opacity: 1, easing: "cubic-bezier(.3,.1,.2,1)" },
          { transform: "translate(" + (x + tx) / 2 + "px," + (Math.min(y, ty) - 30) + "px) scale(1.15) rotate(-6deg)", opacity: 1, offset: .5, easing: "cubic-bezier(.5,0,.7,.4)" },
          { transform: "translate(" + tx + "px," + ty + "px) scale(" + s + ")", opacity: .1 }
        ], { duration: 620, fill: "both" }).onfinish = function () { c.remove(); };
      }
      function copy(i, width) {
        var c = document.createElement("canvas"), p = art.crops[i].picture;
        c.width = p.width; c.height = p.height; c.getContext("2d").drawImage(p, 0, 0);
        c.className = "pc-fly"; c.style.width = width + "px";
        return c;
      }
      function carry(li, i) {                                            // press = tap, pull = drag to the note
        var b = li.firstChild, d = null, quiet = false;
        sc.on(b, "pointerdown", function (e) {
          if (e.button || put.indexOf(i) > -1) return;
          b.setPointerCapture(e.pointerId);
          var r = b.querySelector("canvas").getBoundingClientRect(), o = root.getBoundingClientRect();
          d = { x: e.clientX, y: e.clientY, r: r, ox: o.left, oy: o.top, el: null };
        });
        sc.on(b, "pointermove", function (e) {
          if (!d) return;
          var dx = e.clientX - d.x, dy = e.clientY - d.y;
          if (!d.el && Math.hypot(dx, dy) < 6) return;
          if (!d.el) { d.el = copy(i, d.r.width); root.appendChild(d.el); flying.push(d.el); b.classList.add("is-held"); }
          d.at = { left: d.r.left + dx, top: d.r.top + dy, width: d.r.width, height: d.r.height };
          d.el.style.transform = "translate(" + (d.at.left - d.ox) + "px," + (d.at.top - d.oy) + "px) rotate(" + Math.max(-12, Math.min(12, dx * .06)) + "deg)";
        });
        function drop(e) {
          if (!d) return;
          var was = d; d = null;
          if (!was.el) return;
          was.el.remove(); b.classList.remove("is-held");
          quiet = true; setTimeout(function () { quiet = false; }, 0);    // the click that follows a drag
          if (e.type === "pointerup" && was.at.top + was.at.height / 2 - was.oy < counter.offsetTop) toggle(i, was.at);
        }
        sc.on(b, "pointerup", drop); sc.on(b, "pointercancel", drop);
        sc.on(b, "click", function () { if (!quiet) toggle(i); });
      }

      /* ---------- the note under the hand: tilt, light, signature ---------- */
      function local(e) {                                                // pointer → 0..1 on the flat note, undoing zoom and shift
        var o = root.getBoundingClientRect();
        return [((e.clientX - o.left - G.x - G.w / 2 - G.dx) / G.z + G.w / 2) / G.w, ((e.clientY - o.top - G.y - G.h / 2 - G.dy) / G.z + G.h / 2) / G.h];
      }
      function lean(e) {
        var o = root.getBoundingClientRect();
        tilt.tx = Math.max(-1, Math.min(1, (e.clientX - o.left - G.x - G.w / 2) / (G.w / 2)));
        tilt.ty = Math.max(-1, Math.min(1, (e.clientY - o.top - G.y - G.h / 2) / (G.h / 2)));
      }
      function write(dt) {                                               // "Sign for me": a quick looping hand
        auto.t = Math.min(1, auto.t + (reduced ? 1 : dt / 1.1));
        var line = strokes[0], n = Math.round(auto.t * 90), sx = L.sign[0] / L.w, sw = L.sign[2] / L.w, sy = L.sign[1] / L.h;
        for (var i = line.length; i <= n; i++) {
          var t = i / 90, turn = t * 34, tall = (i < 14 ? .1 : .045 + .03 * Math.sin(t * 19)) * (1 - t * .45);
          line.push([sx + sw * (.08 + t * .8 + Math.cos(turn) * .035), sy - .035 - tall * .5 * (1 - Math.sin(turn))]);
        }
        dirty = true;
        if (auto.t === 1) { auto = null; show(); btn.snip.focus({ preventScroll: true }); status.textContent = "Signed. The note can be cut out."; }
      }
      sc.on(note, "pointerdown", function (e) {
        if (e.button) return;
        if (step === "sign") {
          if (auto) return;
          note.setPointerCapture(e.pointerId);
          writing = [local(e)]; strokes.push(writing); dirty = true;
        } else if (step !== "cut") { note.setPointerCapture(e.pointerId); holding = true; lean(e); }
      });
      sc.on(note, "pointermove", function (e) {
        if (writing) {
          (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (p) { writing.push(local(p)); });
          dirty = true;
        } else lean(e);
      });
      function up() { holding = false; tilt.tx = tilt.ty = 0; if (writing) { writing = null; show(); } }
      sc.on(note, "pointerup", function (e) { up(); if (e.pointerType === "mouse") lean(e); });
      sc.on(note, "pointercancel", up);
      sc.on(note, "pointerleave", function () { if (!holding && !writing) tilt.tx = tilt.ty = 0; });
      sc.on(lightBtn, "click", function () {
        held = !held; dirty = true;
        lightBtn.setAttribute("aria-pressed", held);
        root.classList.toggle("is-lit", held);
        if (held) status.textContent = "Against the light: a second portrait as a watermark, and one unbroken thread.";
      });

      /* ---------- sign, cut, spend ---------- */
      sc.on(btn.sign, "click", function () { step = "sign"; show(); say("Sign on the line, with your finger or the mouse."); btn.auto.focus({ preventScroll: true }); dirty = true; });
      sc.on(btn.auto, "click", function () { strokes = [[]]; auto = { t: 0 }; show(); btn.back.focus({ preventScroll: true }); });
      sc.on(btn.rub, "click", function () { strokes = []; show(); dirty = true; btn.auto.focus({ preventScroll: true }); });
      sc.on(btn.back, "click", function () { step = "fill"; strokes = []; auto = null; refresh(); btn.sign.focus({ preventScroll: true }); });
      sc.on(btn.snip, "click", function () { step = "cut"; cut = 0; show(); counter.classList.add("is-busy"); root.classList.add("is-cutting"); });
      function open() {
        root.classList.remove("is-cutting", "is-signing"); root.classList.add("is-free");
        counter.hidden = true; spend.hidden = false; spent = [];
        q("[data-yours]").textContent = "£" + total + ", yours to spend";
        q("[data-valid]").textContent = "Valid until " + until + ", in the shop or at the mending table. Spend it in one go or bit by bit.";
        bill();
        q("[data-yours]").focus({ preventScroll: true });
      }
      function bill() {
        var left = total - spent.reduce(function (n, i) { return n + REPAIRS[i][1]; }, 0);
        REPAIRS.forEach(function (r, i) {
          var b = q("[data-list]").children[i].firstChild, on = spent.indexOf(i) > -1, short = !on && r[1] > left;
          b.setAttribute("aria-pressed", on); b.disabled = short;
          b.lastChild.textContent = short ? "£" + (r[1] - left) + " short" : "£" + r[1];
        });
        q("[data-left]").textContent = "£" + left + " left";
        api.type([spent.length ? "£" + left + " LEFT ON THE NOTE." : "SIGNED, CUT AND GOOD FOR £" + total + "."]);
      }
      REPAIRS.forEach(function (r, i) {
        var li = document.createElement("li"), b = document.createElement("button");
        b.type = "button"; b.appendChild(document.createElement("span")).textContent = r[0]; b.appendChild(document.createElement("b"));
        li.appendChild(b); q("[data-list]").appendChild(li);
        sc.on(b, "click", function () {
          var at = spent.indexOf(i);
          if (at > -1) spent.splice(at, 1); else spent.push(i);
          bill();
          status.textContent = q("[data-left]").textContent + " on the note.";
        });
      });
      sc.on(btn.again, "click", function () {
        step = "fill"; put = []; strokes = []; cut = 0;
        root.classList.remove("is-free"); counter.classList.remove("is-busy");
        spend.hidden = true; counter.hidden = false;
        knife.style.strokeDashoffset = G.around;
        refresh();
        bag.querySelector("button").focus({ preventScroll: true });
      });

      say("Put old clothes on the counter. We engrave a note for what they are worth.");
      InkComicNote.garments(function (a) {
        if (!alive) return;
        art = a;
        a.crops.forEach(function (c, i) {
          var li = document.createElement("li"), b = document.createElement("button"), pic = copy(i, 0);
          pic.className = ""; pic.style.width = "";
          b.type = "button"; b.appendChild(pic);
          b.appendChild(document.createElement("span")).textContent = c.name;
          b.appendChild(document.createElement("b")).textContent = "£" + c.value;
          li.appendChild(b); bag.appendChild(li);
          carry(li, i);
        });
        fit();
        S.figureCrop = a.PORTRAIT; S.markCrop = [a.PORTRAIT[0] + a.PORTRAIT[2], 0, -a.PORTRAIT[2], a.PORTRAIT[3]];   // the watermark is the portrait, seen from behind
        api = InkComic.mount(root, {
          image: a.atlas, page: page, levels: [.05, .6], maxDpr: 2, scene: scene, caption: [""],
          colors: { ink: "#1f1d1b", tan: "#cf8f6c", paper: InkComicNote.PAPER, sky: "#b5532f", thread: "#b5532f" }
        });
        if (!api.type) { alive = false; sc.end(); without(root, "Our credit notes are engraved with WebGL2, and this browser has it switched off."); return; }
        refresh();
        root.classList.add("is-ready");
        opening = sc.later(function () { toggle(0); }, reduced ? 0 : 1100);       // the first garment goes down by itself and shows how it works
        if (document.fonts) Promise.all([document.fonts.load("400 40px 'Instrument Serif'"), document.fonts.load("italic 400 40px 'Instrument Serif'"), document.fonts.load("500 12px 'IBM Plex Mono'"), document.fonts.ready]).then(function () { if (alive) fit(); });
        sc.on(global, "resize", fit);
      });

      return function () { alive = false; sc.end(); flying.forEach(function (c) { c.remove(); }); if (api) api.destroy(); };
    }
  };

  global.InkComicVariants = [original, food, fashion];
})(window);
