/*
 * Screen Tornado — concept variants. Same engine (curved panels on stacked rings, neighbours turning against each
 * other, input that adds spin which then eases out, the overshooting burst), new forms:
 *   original  portfolio hero: project screens orbit a figure, scrolling spins them into a tornado (Yuusuke rebuild)
 *   food      the swirl: the funnel stands on its head. Its panels are ribbons of soft serve that a lever winds down
 *             into a waffle bowl; it is topped, named after what is in it and handed over (Patty Club)
 *   fashion   give it a twirl: the rings are the tiers of a skirt cut from remnants. Spin lifts them, the hem shows
 *             what is sewn under it, and the skirt comes to rest beside its maker's card (Second Seam)
 *
 * window.ScreenTornadoVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  var TAU = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function mix3(a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
  function smooth(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function isReduced() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function money(v) { return "£" + v.toFixed(2); }
  function sheet(w, h, paint) {
    var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    paint(cv.getContext("2d"), w, h);
    return cv;
  }
  // seeded, so a swirl looks the same every time it is poured
  function noise(n) { var t = Math.sin(n * 127.1 + 311.7) * 43758.5453; return t - Math.floor(t); }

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
  /* a spring that rings a little before it stands still; fixed small steps keep it the same at any frame rate */
  function spring(k, zeta) {
    var c = 2 * zeta * Math.sqrt(k);
    return {
      x: 0, v: 0,
      step: function (goal, dt) {
        for (var n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; n--;) { this.v += ((goal - this.x) * k - this.v * c) * h; this.x += this.v * h; }
        return this.x;
      }
    };
  }

  /* ============================== ORIGINAL ============================== */
  var SHOTS = ["01", "02", "03", "04", "05", "06", "07", "08", "15", "16", "17", "18", "19"];
  var original = {
    id: "original", label: "Original",
    concept: "Portfolio hero: project screens orbit a figure in counter-turning rings; scrolling spins them into a tornado",
    business: "Stock Motion — creative developer",
    html:
      '<div class="st" data-stage style="position:fixed; inset:0"></div>' +
      '<div class="demo-ui" aria-hidden="true">' +
        '<nav><span>Cases</span><span>About</span><span>Contact</span></nav>' +
        '<div class="logo">STOCKMOTION</div>' +
        '<div class="title">Creative<br>Developer</div>' +
        '<div class="from">From Jakarta to the world</div>' +
        '<div class="hint">Scroll / drag to spin ↻</div>' +
      '</div>',
    start: function (host) {
      var api = ScreenTornado.mount(host.querySelector("[data-stage]"), {
        images: SHOTS.map(function (id) { return "assets/s" + id + ".webp"; }),
        figure: "assets/figure.webp",
        labels: ["Hillside House", "Terraco", "Soft Studio", "Stride", "Datafield", "Alpine", "Festival", "Keynote", "Coaster", "Lagoon", "Tide", "Carnival", "Dusk Loop"]
      });
      return api.destroy;
    }
  };

  /* pictures first, story second: run `then` when they are decoded, or after a short limit */
  function whenReady(srcs, ms, then) {
    var over = false, pics = srcs.map(function (src) { var im = new Image(); im.src = src; return im; });
    function go() { if (!over) { over = true; then(pics); } }
    Promise.all(pics.map(function (im) { return im.decode().catch(function () {}); })).then(go);
    var t = setTimeout(go, ms);
    return function () { over = true; clearTimeout(t); };
  }

  /* no WebGL2: say so plainly instead of leaving controls that turn nothing */
  function without(root, api, text) {
    var p = document.createElement("p");
    p.className = "st-without"; p.textContent = text;
    root.replaceChildren(p);
    return api.destroy;
  }

  /* ============================== FOOD ============================== */
  var RIBBONS = 20, PER_TURN = 5, STEP = TAU / PER_TURN, TURNS = RIBBONS / PER_TURN;
  var NOZZLE = 2.32, FLOOR = -1.04;                                   // world heights; the rim of the bowl is 0
  // `col` is the lit body of each flavour. Vanilla is the photograph itself, the others are graded from it
  var FLAVOURS = [
    { id: "vanilla",    name: "Vanilla",    head: "Van",   tail: "illa",  col: [.851, .784, .655] },
    { id: "strawberry", name: "Strawberry", head: "Straw", tail: "berry", col: [.90, .635, .625] },
    { id: "chocolate",  name: "Chocolate",  head: "Choc",  tail: "olate", col: [.42, .25, .17] },
    { id: "honeycomb",  name: "Honeycomb",  head: "Honey", tail: "comb",  col: [.86, .60, .29] }
  ];
  var TOPPINGS = [
    { id: "strawberry", name: "A strawberry"    , prefix: "Crowned ", price: .6 },
    { id: "fries",      name: "Salted fries",     prefix: "Salted ",  price: .8 },
    { id: "chilli",     name: "Red chilli",       prefix: "Fired-up ", price: .4 },
    { id: "plain",      name: "Nothing, thanks",  prefix: "",         price: 0 }
  ];
  var BASE = 2.8, EXTRA = .3;                                         // one flavour; every further flavour

  // the finished swirl: where the rope of ice cream runs at `s` ribbons from its start
  var RISE = (function () {                                           // height is the sum of the rope's own thickness
    for (var out = [-.5], i = 0; i < RIBBONS * 8; i++) out.push(out[i] + ropeWidth(i / 8) * 1.42 / PER_TURN / 8);
    return out;
  })();
  function ropeWidth(s) { return .4 * (1 - Math.pow(clamp(s / PER_TURN / TURNS, 0, 1), 2.6)) * mix(.7, 1, smooth(0, 4, s)) + .012; }
  function ropeRadius(s) { var t = clamp(s / PER_TURN / TURNS, 0, 1); return .68 * (1 - Math.pow(t, 1.6)) * mix(.42, 1, smooth(0, 7, s)); }   // starts down inside the bowl
  function ropeHeight(s) {
    var i = clamp(s, 0, RIBBONS) * 8, n = Math.min(Math.floor(i), RIBBONS * 8 - 1), tip = Math.max(0, s / PER_TURN - TURNS + .5) / .5;
    return mix(RISE[n], RISE[n + 1], i - n) + .34 * tip * tip;
  }
  // the photographed rope has .65 ridges per unit of length and thickness; counted along the swirl, so turns run on
  function ridges(length, thick) { return length * .65 / Math.max(thick, .06); }
  var RIDGE = (function () {
    for (var out = [0], i = 0; i < RIBBONS * 8; i++) out.push(out[i] - ridges((ropeRadius(i / 8) + .7 * ropeWidth(i / 8)) * STEP / 8, ropeWidth(i / 8)));
    return out;
  })();
  function three(fn, a, b) { return [fn(a), fn((a + b) / 2), fn(b)]; }

  function css(c) { return "rgb(" + c.map(function (v) { return Math.round(v * 255); }).join(",") + ")"; }
  function flat(col) { return sheet(8, 8, function (c) { c.fillStyle = col; c.fillRect(0, 0, 8, 8); }); }
  function choice(kind, d, i) {
    return '<button type="button" data-' + kind + '="' + i + '" aria-pressed="false">' + (d.id === "plain" ? "" : '<img src="assets/' + (kind === "flavour" ? "pick-" : "top-") + d.id + '.webp" alt="">') +
      '<span>' + d.name + (d.price ? " <b>+" + Math.round(d.price * 100) + "p</b>" : "") + "</span></button>";
  }

  var food = {
    id: "food", label: "Food",
    concept: "The swirl: pull the lever, whirl soft serve into a waffle bowl, top it and take it",
    business: "Patty Club — smash-burger delivery",
    html:
      '<div class="sw" data-sw data-step="pour">' +
        '<div class="st sw-stage" data-stage></div>' +
        '<p class="sw-logo">Patty Club <span>soft serve</span></p>' +
        '<button type="button" class="sw-lever" data-lever aria-label="Pull the lever" aria-describedby="sw-help"><span data-pull>Pull</span></button>' +
        '<div class="sw-side" data-side>' +
          '<h1>Swirl <span>your own.</span></h1>' +
          '<div data-pouring><p id="sw-help">Hold the red lever down. Swap flavour half way and you get a twist.</p>' +
            '<div class="sw-picks" role="group" aria-label="Flavour">' + FLAVOURS.map(function (d, i) { return choice("flavour", d, i); }).join("") + "</div></div>" +
          '<div data-topping hidden><p tabindex="-1" data-ask>That is a tall one. What goes on top?</p>' +
            '<div class="sw-picks" role="group" aria-label="Topping">' + TOPPINGS.map(function (d, i) { return choice("top", d, i); }).join("") + "</div></div>" +
        "</div>" +
        '<section class="sw-slip" data-slip hidden>' +
          '<p>Eat it from the top. One</p><h2 tabindex="-1" data-name></h2>' +
          '<span class="sw-bar" data-bar aria-hidden="true"></span><ul data-list></ul>' +
          '<div class="sw-pay"><b data-price></b><button type="button" data-add></button></div>' +
          '<button type="button" class="sw-again" data-again>Pull another</button>' +
        "</section>" +
        '<p class="sw-sr" role="status" data-status></p>' +
      "</div>",
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var root = q("[data-sw]"), stage = q("[data-stage]"), lever = q("[data-lever]");
      var slip = q("[data-slip]"), add = q("[data-add]"), status = q("[data-status]");
      var reduced = isReduced(), sc = scope();
      var flavour = 1, before = 1, since = 11, air = FLAVOURS[1].col.slice();   // `since`: ribbons launched after the last change
      var pour = 0, launched = 0, landed = 0, pull = 0, pulled = 0, step = "pour", topping = null, crumb = null, added = false;
      var yaw = 0, spun = 0, serve = 0, away = 0, bendX = spring(150, .12), bendZ = spring(170, .13), squash = spring(260, .18), bend = [0, 0, 0, 0], N = {};

      /* ---------- layout: the camera is set from the page, then the lever's button is placed from the camera ---------- */
      function fit() {
        var w = stage.clientWidth, h = stage.clientHeight, small = w < 900;
        N = small
          ? { cx: w * .45, top: Math.max(240, h * .305), low: h - 330, w: w, h: h, small: true }
          : { cx: w * .635, top: (h - 116) * .39 + 10, low: h - 116, w: w, h: h, small: false };                  // the whole lever has to fit above the nozzle
        N.unit = (N.low - N.top) / (NOZZLE - FLOOR);
        N.wide = Math.min(1, (Math.min(N.cx, w - N.cx) + 30) / (2.3 * N.unit));
        // where the bowl ends up: left of the slip, or in what the slip leaves free above it (its text is 9.6vw)
        var free = h - 390 - 2.7 * clamp(w * .096, 36, 72);
        N.end = small ? { x: .5, y: (60 + free / 2) / h, unit: Math.min(h * .08, free / 4.2), look: .45 } : { x: .29, y: .5, unit: Math.min(h * .2, w * .15), look: .45 };
        aim();
      }
      function aim() {                                                // `serve` 0 → 1 carries the view from the hatch to the hand-over
        var e = smooth(0, 1, serve), end = N.end;
        var unit = mix(N.unit, end.unit, e), look = mix(1, end.look, e), x = mix(N.cx / N.w, end.x, e);
        var y = mix((N.top + (NOZZLE - 1) * N.unit) / N.h, end.y, e), d = N.h / (2 * Math.tan(14 * Math.PI / 180) * unit), a = .27;
        api.camera({ fov: 28, pos: [0, look + d * Math.sin(a), d * Math.cos(a)], target: [0, look, 0], shift: [x * 2 - 1, 1 - y * 2] });
      }
      function furnish() {                                            // the button lies over the lever in the picture
        var a = api.project([(LEVER.x + 30) / MACHINE.px, NOZZLE + (LEVER.y + 130) / MACHINE.px, 0]);
        lever.style.transform = "translate(" + a[0].toFixed(1) + "px," + a[1].toFixed(1) + "px)";
      }

      // the machine and the bowl are photographs. The machine is cut in three so that the lever can swing: its axle runs
      // from left to right, so a pull brings the grip towards you and down, and the rod shortens
      var MACHINE = { px: 345, w: 530, h: 1498, x: 218, y: 32 };      // pixels per unit; the nozzle's mouth, from the lower left
      var LEVER = { x: 262, y: 374, long: 297, lean: -.242 };         // from the mouth to the axle; to the middle of the ball; its lean
      var BOWL = { w: 2.42, h: 2.42 * 570 / 849, rim: 370 / 570 };
      var api = ScreenTornado.mount(stage, {
        scene: "solid", input: false, count: RIBBONS, rings: Math.ceil(TURNS), rotateSpeed: .32, damping: .95, maxSpin: .11,
        burstDuration: 2.8, burstTurns: 2, overshoot: .45,
        light: { dir: [-.62, .8, .55], sun: [1.55, 1.42, 1.2], sky: [.42, .42, .43], ground: [.34, .25, .19] },
        floor: { y: FLOOR, size: 7, alpha: .5, tint: [.27, .15, .07], contact: [.72, .95] },
        shadow: { at: [0, .8, 0], reach: 3.4, blur: .02, strength: 1 },
        layout: function (p) { p.ring = Math.floor(p.index / PER_TURN); p.angle = p.index % PER_TURN * STEP; p.at = -1; p.cols = null; },
        // never seen: the shape of the photographed bowl, for the shadow it throws
        solids: [{ unseen: true, points: [[.05, FLOOR], [.5, FLOOR + .03], [.8, -.62], [1, -.2], [1.12, 0], [1.05, 0], [.7, -.7]] },
          { unseen: true, round: true, alpha: 0, points: [[0, -.3], [.18, -.2], [.25, 0], [.18, .2], [0, .3]] }],   // and of a strawberry
        onFrame: frame, place: place
      });
      if (!api.panels) return without(root, api, "Our swirls are drawn with WebGL2, and this browser has it switched off.");
      function card(o) { return api.card(Object.assign({ alpha: 0 }, o)); }   // shown when its picture is there
      var bowl = { back: card({ w: BOWL.w, h: BOWL.h, pivot: [.5, BOWL.rim], push: -1 }), front: card({ w: BOWL.w, h: BOWL.h, pivot: [.5, BOWL.rim], push: 1 }) };
      var machine = card({ at: [0, NOZZLE, 0], w: MACHINE.w / MACHINE.px, h: MACHINE.h / MACHINE.px, pivot: [MACHINE.x / MACHINE.w, MACHINE.y / MACHINE.h], push: .7 });
      var rod = card({ w: 63 / MACHINE.px, h: 220 / MACHINE.px, pivot: [.45, .01], turn: LEVER.lean, push: .71 }), knob = card({ w: 170 / MACHINE.px, h: 170 / MACHINE.px, push: .72 });
      fit(); furnish();
      var PICS = [["rope"], ["bowl-back", bowl.back], ["bowl-front", bowl.front], ["head", machine], ["lever-rod", rod], ["lever-ball", knob]];
      var stopLoading = whenReady(PICS.map(function (p) { return "assets/" + p[0] + ".webp"; }).concat(FLAVOURS.map(function (f) { return "assets/pick-" + f.id + ".webp"; })), 4000, function (pics) {
        PICS.forEach(function (p, i) {
          var im = pics[i];
          function use() { if (!p[1]) api.skin(im); else { p[1].tex = api.texture(im, false, true); p[1].alpha = 1; } }
          if (im.naturalWidth) use(); else sc.on(im, "load", use);
        });
        root.classList.add("is-ready"); api.replay();
      });
      sc.on(global, "resize", function () { fit(); if (step !== "served") furnish(); });

      /* ---------- one frame of the machine ---------- */
      function frame(dt, S) {
        pulled += (pull - pulled) * (1 - Math.exp(-14 * dt));
        if (step === "pour" && pulled > .04 && pull) {
          if (!reduced) api.spin(pulled * .0062 * dt * 60);           // the pull is what turns everything
          pour = Math.min(RIBBONS, pour + pulled * 5.6 * dt);
          while (launched < Math.floor(pour)) launch(S);
          if (launched >= RIBBONS) release();
        }
        air = mix3(air, FLAVOURS[flavour].col, 1 - Math.exp(-7 * dt));
        yaw += S.spinOffset - spun; spun = S.spinOffset;
        if (!reduced) {
          bendX.step(0, dt); bendZ.step(0, dt); squash.step(0, dt);
          bend[0] = bendX.x; bend[1] = bendZ.x; bend[2] = squash.x;
        }
        if (step === "served" && serve < 1) { serve = reduced ? 1 : Math.min(1, serve + dt / 1.3); aim(); }
        away = serve * serve * (3 - 2 * serve);                       // the machine lifts out of the picture
        machine.at[1] = NOZZLE + 6 * away; machine.alpha = rod.alpha = knob.alpha = serve < .98 && machine.tex ? 1 : 0;
        var swing = 1.75 * pulled, reach = Math.cos(swing), side = LEVER.long * Math.sin(-LEVER.lean) * reach, tall = LEVER.long * Math.cos(LEVER.lean) * reach;
        rod.at = onMachine(LEVER.x, LEVER.y); rod.sy = reach;
        knob.at = onMachine(LEVER.x + side, LEVER.y + tall); knob.sx = knob.sy = 1 + .16 * Math.sin(swing);
        var full = 1 - .42 * smooth(0, 6, landed); bowl.back.tint = [full, full * .97, full * .93];   // the ice cream shades the inside
        if (crumb) fall(crumb, dt);
        api.solids[1].alpha = topping && topping.id === "strawberry" && crumb ? 1 : 0; if (crumb) api.solids[1].y = crumb.at[1] + .2;
        if (step === "pour" && landed === RIBBONS) offerToppings();
      }

      // a point of the photographed machine, in the plane the cards stand in
      function onMachine(x, y) { return [x / MACHINE.px, machine.at[1] + y / MACHINE.px * Math.cos(.27), -y / MACHINE.px * Math.sin(.27)]; }

      /* ---------- where a ribbon is: whirling in the funnel, on its way down, or part of the swirl ---------- */
      var F = {};
      function funnel(p, pose, S) {                                   // wide at the bottom, narrow at the nozzle
        var turns = Math.max(0, p.index - pour) / PER_TURN, k = clamp(turns / 3.1, 0, 1), low = .5 + .5 * ropeHeight(launched);
        F.r = mix(2.15, .3, Math.pow(k, .85)) * N.wide * S.grow;
        F.y = mix(NOZZLE, mix(low, NOZZLE - .1, k), S.rise);
        F.t = .225 * (1 - smooth(.86, 1, k)) * S.appear * N.wide;
        F.arc = Math.min(2.6 * N.wide / Math.max(F.r, .3), 2.6);
        F.th = pose.th;
      }
      // after a change both flavours run side by side for two turns: that is what makes the twist
      function share(n) { return n < 9 ? .5 * smooth(0, 1.5, n) : mix(.5, 1, smooth(9, 11, n)); }
      function launch(S) {
        var p = api.panels[launched];
        p.cols = { a: FLAVOURS[before].col, b: FLAVOURS[flavour].col, from: share(since), to: share(since + 1), id: flavour };
        var turn = ((p.pose.th - (p.index + .5) * STEP - yaw) % TAU + TAU) % TAU;
        p.turn = p.ring % 2 === 0 ? turn - TAU : turn;                // keep going the way it was already whirling
        p.at = 0; since++; launched++;
        if (reduced) p.at = 1;
      }
      function place(p, pose, S) {
        pose.bend = bend;
        var i = p.index, flying = p.at < 1;
        if (p.at >= 0 && flying && (p.at = Math.min(1, p.at + S.dt / .95)) === 1) land(p);
        else if (p.at === 1 && !p.done) land(p);
        if (p.at < 1) funnel(p, pose, S);
        var start = RIDGE[i * 8], len = -.5 * ridges((F.r + .7 * F.t) * (F.arc || STEP), F.t || .2);   // drawn out while it falls
        if (p.at < 0) {
          pose.hide = F.t < .01;
          pose.th = F.th; pose.arc = F.arc;
          pose.R[0] = pose.R[1] = pose.R[2] = F.r;
          pose.Y[0] = F.y - .17; pose.Y[1] = F.y; pose.Y[2] = F.y + .17;
          pose.T[0] = pose.T[1] = pose.T[2] = F.t;
          pose.cap[0] = pose.cap[1] = 1;
          pose.colA = pose.colB = air; pose.ao = .35;
          pose.rope[0] = start; pose.rope[1] = start + len;
        } else {
          var e = p.at * p.at * (3 - 2 * p.at), R = p.slotR || (p.slotR = three(ropeRadius, i, i + 1)), Y = p.slotY || (p.slotY = three(ropeHeight, i, i + 1)), T = p.slotT || (p.slotT = three(ropeWidth, i, i + 1));
          var out = .3 * Math.sin(Math.PI * p.at) * N.wide;
          pose.hide = false;
          pose.th = (i + .5) * STEP + yaw + p.turn * (1 - e);
          pose.arc = mix(F.arc || STEP, STEP + .012, e);
          for (var n = 0; n < 3; n++) {
            pose.R[n] = p.at < 1 ? mix(F.r, R[n], e) + out : R[n];
            pose.Y[n] = p.at < 1 ? mix(F.y, Y[n], e) + .25 * Math.sin(Math.PI * p.at) : Y[n];
            pose.T[n] = p.at < 1 ? mix(F.t, T[n], e) : T[n];
          }
          pose.cap[0] = i ? 1 - smooth(.75, 1, p.at) : 1;
          pose.cap[1] = i === RIBBONS - 1 || i === launched - 1 || api.panels[i + 1].at < 1 ? 1 : 0;   // the open end stays rounded
          pose.colA = p.cols.a; pose.colB = p.cols.b;
          pose.mix[0] = p.cols.from; pose.mix[1] = p.cols.to; pose.ao = mix(.35, 1, e);
          pose.rope[0] = start; pose.rope[1] = p.at < 1 ? mix(start + len, RIDGE[(i + 1) * 8], e) : RIDGE[(i + 1) * 8];
        }
        pose.cap[2] = p.at < 0 ? .5 : mix(.5, .3, p.at);              // long points in the air, blunt once it is part of the rope
        pose.flute[0] = .07; pose.flute[1] = 6; pose.flute[2] = -TAU * (pose.rope[0] + .96); pose.flute[3] = -TAU * (pose.rope[1] + .96);   // raised where the photograph is light
      }
      function land(p) {
        p.done = true; landed++;
        if (reduced) return;
        var a = p.pose.th, last = landed === RIBBONS;                 // every ribbon nudges the pile, the last one shakes it
        bendX.v += Math.cos(a) * (last ? .75 : .07); bendZ.v += Math.sin(a) * (last ? .5 : .05); squash.v -= last ? 1.5 : .3;
      }

      /* ---------- the lever ---------- */
      function release() { pull = 0; held = null; root.classList.remove("is-pulling"); }
      function grip(v) { if (step !== "pour" || launched >= RIBBONS) return; pull = v; root.classList.add("is-pulling"); }
      var held = null, keyed = false;
      sc.on(lever, "pointerdown", function (e) {
        if (e.button) return;
        lever.setPointerCapture(e.pointerId);
        held = { id: e.pointerId, y: e.clientY };
        grip(.8);
      });
      sc.on(lever, "pointermove", function (e) { if (held && e.pointerId === held.id && pull) pull = clamp(.8 + (e.clientY - held.y) / 160, .15, 1); });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ev) { sc.on(lever, ev, function (e) { if (held && e.pointerId === held.id) release(); }); });
      sc.on(lever, "contextmenu", function (e) { e.preventDefault(); });   // a long press is the gesture here
      sc.on(lever, "keydown", function (e) {
        if (e.key === " " || e.key === "Enter" || e.key === "ArrowDown") { e.preventDefault(); keyed = true; grip(.9); }
        else if (FLAVOURS[+e.key - 1]) setFlavour(+e.key - 1);        // change flavour without letting go
      });
      sc.on(lever, "keyup", function (e) { if (e.key === " " || e.key === "Enter" || e.key === "ArrowDown") { e.preventDefault(); keyed = false; release(); } });
      sc.on(lever, "blur", function () { keyed = false; release(); });
      sc.on(lever, "click", function (e) {                            // assistive tech sends a click and nothing else: one turn's worth
        if (e.detail || keyed || e.pointerType) return;
        grip(.9); sc.later(release, 1400);
      });

      function setFlavour(i) {
        if (i !== flavour) { if (since > 0) before = flavour; flavour = i; since = launched ? 0 : 11; if (!launched) before = i; }
        host.querySelectorAll("[data-flavour]").forEach(function (b, n) { b.setAttribute("aria-pressed", String(n === i)); });
      }

      /* ---------- toppings come down the same way: out of the nozzle, round and round, onto the swirl ---------- */
      function offerToppings() {
        step = "top"; root.dataset.step = step;
        var focused = document.activeElement === lever;
        lever.disabled = true;
        q("[data-pouring]").hidden = true; q("[data-topping]").hidden = false;
        status.textContent = "Your swirl is full. Pick a topping.";
        if (focused) q("[data-ask]").focus({ preventScroll: true });
      }
      // where each photograph ends up: leaning on the swirl, its foot buried behind the turns in front of it
      var SEATS = {
        strawberry: { w: .62, h: .626, pivot: [.42, .1], at: [.02, ropeHeight(RIBBONS) - .34, .1], push: .3, turn: .1, whirl: .5 },
        fries: { w: .56, h: 1.174, pivot: [.5, 0], at: [.42, ropeHeight(11), -.12], push: 0, turn: -.32, whirl: .25 },
        chilli: { w: 1.25, h: .294, pivot: [.97, .8], at: [-.3, ropeHeight(12.5), -.1], push: 0, turn: -1.0, whirl: -.3 }
      };
      function pickTopping(i) {
        if (step !== "top") return;
        step = "drop"; topping = TOPPINGS[i];
        q("[data-side]").inert = true;
        root.dataset.step = step;
        if (SEATS[topping.id]) {
          var seat = SEATS[topping.id], pic = host.querySelector('[data-top="' + i + '"] img');
          crumb = api.card(Object.assign({}, seat, { at: seat.at.slice(), alpha: 0, tex: api.texture(pic, false, true), seat: seat, t: reduced ? 1 : 0 }));
          if (!reduced) { api.spin(.05); sc.later(function () { squash.v -= .8; bendX.v += .5; }, 950); }
        }
        sc.later(hand, reduced ? 0 : crumb ? 1900 : 350);
      }
      function fall(c, dt) {
        c.t = Math.min(1, c.t + dt / 1.05);
        var t = c.t, g = Math.pow(1 - t, 3), s = c.seat, a = s.whirl * TAU * g * 3, r = 1.7 * N.wide * Math.sin(Math.PI * Math.pow(t, .7)) * g;
        var up = Math.max(0, s.at[1]), sway = up * up;                // it leans with the swirl it sits on
        c.alpha = Math.min(1, t * 6); c.turn = s.turn + s.whirl * TAU * g;
        c.at = [s.at[0] + Math.sin(a) * r + bend[0] * sway, s.at[1] + (NOZZLE - .1 - s.at[1]) * g * g + bend[2] * up, s.at[2] + Math.cos(a) * r + bend[1] * sway];
      }

      /* ---------- the hand-over ---------- */
      function hand() {
        var used = [], runs = [], price = BASE + topping.price;
        api.panels.forEach(function (p) { if (!p.cols) return; var id = p.cols.id; if (used.indexOf(id) < 0) used.push(id); runs.push(id); });
        price += EXTRA * (used.length - 1);
        var a = FLAVOURS[used[0]], z = FLAVOURS[used[used.length - 1]];
        var name = used.length === 1 ? "Straight " + a.name : used.length === FLAVOURS.length ? "Full House" : a.head + z.tail + (used.length === 2 ? " Twist" : " Triple");
        q("[data-name]").textContent = topping.prefix + name;
        q("[data-bar]").innerHTML = runs.map(function (id) { return '<i style="background:' + css(FLAVOURS[id].col) + '"></i>'; }).join("");
        q("[data-list]").innerHTML = "<li><span>" + used.map(function (id) { return FLAVOURS[id].name; }).join(", ") + "</span><span>" + money(BASE + EXTRA * (used.length - 1)) + "</span></li>" +
          (topping.price ? "<li><span>" + topping.name + "</span><span>" + money(topping.price) + "</span></li>" : "");
        q("[data-price]").textContent = money(price);
        added = false; paintAdd();
        step = "served"; root.dataset.step = step;
        q("[data-side]").hidden = true; slip.hidden = false;
        q("[data-name]").focus({ preventScroll: true });
      }
      function paintAdd() { add.textContent = added ? "It is in your bag ✓" : "Add to my order"; add.setAttribute("aria-pressed", String(added)); }
      function again() {
        if (crumb) { api.uncard(crumb); crumb = null; }
        api.panels.forEach(function (p) { p.at = -1; p.done = false; p.cols = null; p.pose.mix[0] = p.pose.mix[1] = 0; });
        pour = launched = landed = serve = 0; since = 11; before = flavour; step = "pour"; topping = null;
        root.dataset.step = step;
        lever.disabled = false; slip.hidden = true;
        var side = q("[data-side]"); side.hidden = side.inert = false;
        q("[data-pouring]").hidden = false; q("[data-topping]").hidden = true;
        aim(); furnish(); api.replay();
        lever.focus({ preventScroll: true });
      }
      sc.on(root, "click", function (e) {
        var b = e.target.closest("button");
        if (!b || b === lever) return;
        if (b.dataset.flavour) setFlavour(+b.dataset.flavour);
        else if (b.dataset.top) pickTopping(+b.dataset.top);
        else if (b === add) { added = !added; paintAdd(); }
        else if (b.matches("[data-again]")) again();
      });

      setFlavour(flavour);
      return function () { stopLoading(); sc.end(); api.destroy(); };
    }
  };

  /* ============================== FASHION ============================== */
  var CLOTHS = [
    { id: "wool",    name: "Rib knit",    from: "a jumper",           price: 2 },
    { id: "denim",   name: "Denim",       from: "a pair of jeans",    price: 1.5 },
    { id: "flannel", name: "Flannel",     from: "a work shirt",       price: 1.5 },
    { id: "satin",   name: "Satin",       from: "a bridesmaid dress", price: 2 },
    { id: "tweed",   name: "Houndstooth", from: "a blazer",           price: 2.5 },
    { id: "cotton",  name: "Cotton",      from: "a bed sheet",        price: 1 }
  ];
  var MAKING = 58;
  // three tiers, waist to hem: panels, length, and the angle it hangs at, still and at full twirl (0 = straight down).
  // The last one passes the horizontal: the hem kicks up and shows its underside
  var RAD = Math.PI / 180, WAIST = 3.3, GROUND = -.68;
  // the dress form is a photograph; its waist (row 676 of 1833) sits in the belt, 285 of its pixels are one unit
  var FORM = { src: "assets/form.webp", w: 508 / 285, h: 1833 / 285, waist: 676 / 285, axis: 255 / 285 };
  var TIERS = [
    { n: 7,  len: .95,  rest: 34 * RAD, full: 64 * RAD,  cut: [2, 0, 1, 3, 4, 5, 1] },
    { n: 9,  len: 1.05, rest: 23 * RAD, full: 84 * RAD,  cut: [4, 3, 5, 1, 2, 0, 1, 5, 3] },
    { n: 11, len: 1.12, rest: 16 * RAD, full: 101 * RAD, cut: [1, 2, 0, 4, 3, 1, 5, 2, 0, 1, 4] }
  ];
  var PANELS = TIERS.reduce(function (s, t) { return s + t.n; }, 0);

  function underside(i, darn, cotton) {                                       // what is sewn under the hem
    return sheet(512, 512, function (c, w, h) {
      c.drawImage(cotton, 0, 0, w, h);
      c.fillStyle = c.strokeStyle = "#b5532f";
      if (i === 1) {                                                  // the top of the sheet is the hem: read from below
        c.font = 'italic 400 82px "Instrument Serif", serif'; c.textAlign = "center";
        c.fillText("If you can read", w / 2, 150); c.fillText("this, keep going", w / 2, 234);
      } else if (i === 2) {
        c.save(); c.translate(w / 2, 205); c.rotate(-.12);
        c.drawImage(darn, -165, -116, 330, 232);
        c.lineWidth = 3.5; c.lineCap = "round"; c.setLineDash([11, 9]); c.strokeRect(-176, -127, 352, 254);   // stitches round the patch
        c.restore();
      }
    });
  }

  var fashion = {
    id: "fashion", label: "Fashion",
    concept: "Give it a twirl: spin a skirt of remnants until the hem shows its mend",
    business: "Second Seam — circular resale & repair",
    html:
      '<div class="tw" data-tw data-step="twirl">' +
        '<header class="tw-copy"><p class="tw-logo">Second Seam</p><h1>Give it <em>a twirl.</em></h1></header>' +
        '<div class="st tw-stage" data-stage tabindex="0" role="application" aria-label="The skirt" aria-describedby="tw-help"></div>' +
        '<div class="tw-tape" aria-hidden="true"><ol>' + [90, 75, 60, 45, 30, 15, 0].map(function (n) { return "<li>" + n + "</li>"; }).join("") + '</ol><i data-chalk></i></div>' +
        '<p class="tw-found" data-found></p>' +
        '<div class="tw-rail" data-rail><p data-held></p>' +
          '<div role="group" aria-label="Remnant to sew in">' + CLOTHS.map(function (c, i) { return '<button type="button" data-cloth="' + i + '" aria-label="' + c.name + ", from " + c.from + '"><img src="assets/fab-' + c.id + '.webp" alt=""></button>'; }).join("") + '</div>' +
          '<p id="tw-help" class="tw-help">Click a panel to sew it in. <span>Arrow keys spin the skirt and choose a tier, Enter swaps the panel in front.</span></p></div>' +
        '<div class="tw-do" data-do><button type="button" data-twirl></button><button type="button" class="is-main" data-finish>Make it up <b data-sum></b></button></div>' +
        '<section class="tw-card" data-card hidden>' +
          '<h2 tabindex="-1" data-title>One skirt, ' + PANELS + ' panels</h2>' +
          '<ul data-list></ul><p data-mend></p>' +
          '<div class="tw-pay"><b data-price></b><button type="button" data-reserve></button></div>' +
          '<button type="button" class="tw-again" data-again>Cut another</button>' +
        '</section>' +
        '<p class="tw-sr" role="status" data-status></p>' +
      '</div>',
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var root = q("[data-tw]"), stage = q("[data-stage]"), chalk = q("[data-chalk]"), card = q("[data-card]"), reserve = q("[data-reserve]"), twirlBtn = q("[data-twirl]"), status = q("[data-status]");
      var reduced = isReduced(), sc = scope(), alive = true;
      var held = 3, step = "twirl", found = false, lifted = false, reserved = false, tier = 2, way = 1, boost = 0, marked = null, focused = false, settle = 0;
      var tex = [], linings = [], flare = [spring(70, .34), spring(40, .28), spring(24, .24)], lag = [spring(60, .2), spring(42, .17), spring(30, .15)];
      var swing = [spring(26, .13), spring(26, .13)], bend = [0, 0, 0, WAIST], shape = [], view = reduced ? 0 : -.5, card01 = 0, N = {};
      TIERS.forEach(function () { shape.push({ R: [0, 0, 0], Y: [0, 0, 0], fold: [0, 0, 0, 0], twist: 0 }); });

      /* ---------- layout ---------- */
      function fit() {
        var w = stage.clientWidth, h = stage.clientHeight, small = w < 900;
        var head = 36 + w * .156, u = Math.min(w * .2, (h - 262 - head) / 6.4);   // small: the form stands between headline and remnants
        N = small ? { w: w, h: h, x: .5, y: (head + 3.05 * u) / h, unit: u, small: true } : { w: w, h: h, x: .6, y: .425, unit: Math.min(h / 6.1, w / 8.4), small: false };
        N.tape = q(".tw-tape").clientHeight;
        aim();
      }
      function aim() {                                                // the camera drops as the hem rises, so you look up under it
        var a = mix(.12, -.2, view), look = mix(2.55, 2.75, view), e = N.small ? smooth(0, 1, card01) : 0;
        var unit = N.unit * mix(1, .68, e), y = mix(N.y, .17, e), d = N.h / (2 * Math.tan(15 * RAD) * unit);
        api.camera({ fov: 30, pos: [0, look + d * Math.sin(a), d * Math.cos(a)], target: [0, look, 0], shift: [N.x * 2 - 1, 1 - y * 2] });
      }

      var api = ScreenTornado.mount(stage, {
        scene: "solid", count: PANELS, rings: 3, rotateSpeed: .12, maxSpin: .15,
        damping: reduced ? 0 : .98, touchSensitivity: reduced ? .008 : .0004, wheelSensitivity: reduced ? .004 : .00016,   // reduced motion: follows the hand and stops with it
        burstDuration: 3.4, burstTurns: 3, thread: [.93, .88, .78],
        light: { dir: [-.6, .72, .62], sun: [1.6, 1.5, 1.34], sky: [.44, .44, .45], ground: [.36, .31, .26] },
        shadow: { at: [0, 1.6, 0], reach: 4.2, blur: .013, strength: 1 }, floor: { y: GROUND, size: 8, alpha: .5, tint: [.27, .2, .13] },
        photo: { image: flat("rgba(0,0,0,0)"), box: [-FORM.axis, WAIST + FORM.waist - FORM.h, FORM.w, FORM.h] },
        layout: function (p) {
          for (var l = 0, n = p.index; n >= TIERS[l].n; l++) n -= TIERS[l].n;
          p.ring = l; p.angle = (n + .5) * TAU / TIERS[l].n; p.cloth = TIERS[l].cut[n]; p.n = n;
          p.crop = [.62 + l * .1, .62, noise(p.index * 3.7), noise(p.index * 6.1)];
        },
        solids: [
          // a stand-in with the shape of the photographed form: never seen, but it throws the shadow the photo cannot
          { round: true, unseen: true, squash: .75, points: [[.6, 1.62], [.74, 2.04], [.77, 2.35], [.68, 2.83], [.5, 3.14], [.47, 3.3], [.56, 3.6], [.69, 3.93], [.82, 4.25], [.8, 4.56], [.38, 4.72], [.24, 5.04], [.1, 5.46], [0, 5.5]] },
          { unseen: true, points: [[.75, GROUND], [.2, -.1], [.1, .1], [.09, 1.62]] },
          { points: [[.5, 3.17], [.535, 3.2], [.515, 3.38], [.47, 3.4]], texture: flat("#8a4026"), squash: .86, rough: .9 }        // wears the photographed waistband of a pair of cords
        ],
        onFrame: frame, place: place, onTap: function (e) { var p = api.pick(e.clientX, e.clientY); if (p) sew(p); }
      });
      if (!api.panels) return without(root, api, "The skirt is drawn with WebGL2, and this browser has it switched off.");

      /* ---------- the skirt: spin speed is the only input, every tier answers later than the one above ---------- */
      function frame(dt, S) {
        if (step !== "twirl") {                                       // a hand on the skirt while the card is written
          api.spin(-S.spinVel * (1 - Math.exp(-2.4 * dt)));
          card01 = reduced ? 1 : Math.min(1, card01 + dt / 1.1);
        }
        if (boost > 0) { boost -= dt; api.spin(way * .9 * dt); }      // one good push of the arm, not a kick
        var v = Math.abs(S.spinVel), F = v * v / (v * v + .0021) * 1.1, sum = 0;
        if (S.burst !== null) F = Math.max(F, 1.08 * Math.sin(Math.PI * Math.pow(S.burst / 3.4, .62)));   // the intro is one big twirl
        if (reduced) F = lifted ? 1 : 0;
        var r = .46, y = WAIST - .02, before = TIERS[0].rest;
        TIERS.forEach(function (t, l) {
          var f = flare[l], s = shape[l], sign = l % 2 ? -1 : 1;
          if (reduced) f.x = F; else f.step(l ? mix(F, flare[l - 1].x, .6) : F, dt);
          var x = f.x, a = mix(t.rest, t.full, x), up1 = clamp(x, 0, 1), m = l ? mix(a, before, .5 + .5 * up1) : a * .8;
          s.R[0] = r; s.Y[0] = y;
          s.R[1] = r + Math.sin(m) * t.len * .5; s.Y[1] = y - Math.cos(m) * t.len * .5;
          s.R[2] = s.R[1] + Math.sin(a) * t.len * .5; s.Y[2] = s.Y[1] - Math.cos(a) * t.len * .5;
          var still = 1 - up1, tuck = mix(.55, .36, up1);                  // flared, a tier starts further in, or you would look through the gap
          s.fold[0] = mix(.045, .1 + l * .012, still); s.fold[1] = t.n * 2; s.fold[2] = reduced ? 0 : S.clock * 1.6 * (1 - still) * sign;
          s.twist = reduced ? 0 : lag[l].step(-sign * S.spinVel * 3.4, dt);
          before = a;
          r = mix(s.R[1], s.R[2], tuck) - .13 * still; y = mix(s.Y[1], s.Y[2], tuck) - .09 * up1;   // the next tier starts under this hem
          sum += x;
        });
        if (!reduced) {
          bend[0] = swing[0].step(Math.cos(S.spinOffset * .7) * S.spinVel * .16, dt);
          bend[1] = swing[1].step(Math.sin(S.spinOffset * .7) * S.spinVel * .16, dt);
        }
        var hem = shape[2], up = clamp(flare[2].x, 0, 1), was = view + card01;
        view += ((S.burst === null ? up : -.5) - view) * (reduced ? 1 : 1 - Math.exp(-3.2 * dt));   // the intro is seen from above: what is underneath stays a secret
        if (Math.abs(was - view - card01) > 1e-5 || step !== "twirl") aim();
        chalk.style.transform = "translateY(" + (-clamp((hem.Y[2] - GROUND) / (WAIST - GROUND), 0, 1) * N.tape).toFixed(1) + "px)";
        if (!found && flare[2].x > .93 && S.burst === null) reveal();
        marked = focused && step === "twirl" ? front() : null;
        if (step === "resting" && (reduced || (settle += dt) > .5 && Math.abs(flare[2].x) < .07 && Math.abs(flare[2].v) < .5)) writeCard();
      }
      function place(p, pose) {
        var s = shape[p.ring];
        pose.kind = "cloth"; pose.R = s.R; pose.Y = s.Y; pose.fold = s.fold; pose.twist = s.twist; pose.bend = bend; pose.bendDir = -1;
        pose.arc = TAU / TIERS[p.ring].n; pose.local = p.angle; pose.crop = p.crop;
        pose.tex = tex[p.cloth] || null; pose.lining = p.ring === 2 && linings.length ? linings[p.n ? p.n % 2 : 2] : null;
        pose.hi = p === marked ? 1 : 0;
      }
      function paintFound(v) {
        found = v; root.classList.toggle("is-found", v);
        q("[data-found]").innerHTML = v ? "<b>There it is.</b> Darned in red, under the hem, where only a good twirl shows it." : "<b>One hole, already mended.</b> Twirl it hard enough and you will see where.";
      }
      function reveal() {
        paintFound(true);
        status.textContent = "Under the hem there is a hole, darned in red.";
      }

      /* ---------- photographs: the cloths, the form, and the underside once its font is here too ---------- */
      var stopLoading = whenReady([FORM.src, "assets/tex-darn.webp"].concat(CLOTHS.map(function (c) { return "assets/fab-" + c.id + ".webp"; }), "assets/waistband.webp"), 3000, function (pics) {
        function use(im, then) { if (im.complete && im.naturalWidth) then(); else im.addEventListener("load", function () { if (alive) then(); }); }
        use(pics[0], function () { api.photo(pics[0]); });
        use(pics[8], function () { api.solids[2].tex = api.texture(pics[8], true); });
        CLOTHS.forEach(function (c, i) { use(pics[i + 2], function () { tex[i] = api.texture(pics[i + 2], true); }); });
        document.fonts.load('italic 82px "Instrument Serif"').then(function () {
          if (alive && pics[1].naturalWidth && pics[7].naturalWidth) linings = [0, 1, 2].map(function (i) { return api.texture(underside(i, pics[1], pics[7])); });
        });
        root.classList.add("is-ready"); api.replay();
      });

      /* ---------- swapping ---------- */
      function front() {                                              // the panel of the chosen tier that faces you
        return api.panels.reduce(function (best, p) { return p.ring === tier && (!best || Math.sin(p.pose.th) > Math.sin(best.pose.th)) ? p : best; }, null);
      }
      function sew(p) {
        if (step !== "twirl") return;
        if (p.cloth === held) hold((held + 1) % CLOTHS.length);       // already this one: reach for the next remnant
        p.cloth = held; paintSum();
        status.textContent = CLOTHS[held].name + " sewn in. " + money(total()) + ".";
      }
      function hold(i) {
        held = i;
        host.querySelectorAll("[data-cloth]").forEach(function (b, n) { b.setAttribute("aria-pressed", String(n === i)); });
        q("[data-held]").textContent = CLOTHS[i].name + ", from " + CLOTHS[i].from;
      }
      function total() { return api.panels.reduce(function (s, p) { return s + CLOTHS[p.cloth].price; }, MAKING); }
      function paintSum() { q("[data-sum]").textContent = money(total()); }

      /* ---------- input: the engine already takes wheel and drag ---------- */
      function twirl() {
        if (reduced) { lifted = !lifted; paintTwirl(); }
        else { boost = .9; way = -way; }
      }
      function paintTwirl() { twirlBtn.textContent = reduced ? (lifted ? "Let the hem fall" : "Lift the hem") : "Twirl it"; }
      sc.on(stage, "keydown", function (e) {
        if (step !== "twirl") return;
        var k = e.key;
        if (k === "ArrowLeft" || k === "ArrowRight") { var d = k === "ArrowLeft" ? 1 : -1; if (reduced) api.turn(d * TAU / TIERS[tier].n * (tier % 2 ? -1 : 1)); else api.spin(d * .035); }
        else if (k === "ArrowUp" || k === "ArrowDown") tier = clamp(tier + (k === "ArrowDown" ? 1 : -1), 0, 2);
        else if (k === "Enter" || k === " ") { var p = front(); if (p) sew(p); }
        else return;
        focused = true; e.preventDefault();
      });
      sc.on(stage, "focus", function () { focused = stage.matches(":focus-visible"); });
      sc.on(stage, "blur", function () { focused = false; });
      sc.on(stage, "pointerdown", function () { focused = false; });

      /* ---------- the ending: the skirt comes to rest, the card says what it is made of ---------- */
      function controls(off) { [stage, q("[data-rail]"), q("[data-do]")].forEach(function (el) { el.inert = off; }); }
      function finish() {
        if (step !== "twirl") return;
        step = "resting"; settle = boost = 0; lifted = false; root.dataset.step = step;
        controls(true); api.idle(0);
      }
      function writeCard() {
        step = "card"; root.dataset.step = step;
        var count = CLOTHS.map(function (c, i) { return { c: c, n: api.panels.filter(function (p) { return p.cloth === i; }).length }; })
          .filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; });
        q("[data-list]").innerHTML = count.map(function (x) { return "<li><b>" + x.n + "</b><span>" + x.c.name + ", from " + x.c.from + "</span></li>"; }).join("");
        q("[data-mend]").textContent = found ? "One hole, darned in red under the hem. You have seen it." : "One hole, darned in red under the hem. Look for it on your first good twirl.";
        q("[data-price]").textContent = money(total());
        reserved = false; paintReserve();
        card.hidden = false;
        q("[data-title]").focus({ preventScroll: true });
      }
      function paintReserve() { reserve.textContent = reserved ? "Held until Saturday ✓" : "Reserve it"; reserve.setAttribute("aria-pressed", String(reserved)); }
      function again() {
        step = "twirl"; root.dataset.step = step; paintFound(false); card01 = boost = 0; tier = 2;
        api.panels.forEach(function (p) { p.cloth = TIERS[p.ring].cut[p.n]; });
        card.hidden = true; controls(false); paintSum(); paintTwirl(); api.idle(1); aim(); api.replay();
        twirlBtn.focus({ preventScroll: true });
      }
      sc.on(root, "click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.cloth) hold(+b.dataset.cloth);
        else if (b === twirlBtn) twirl();
        else if (b.matches("[data-finish]")) finish();
        else if (b === reserve) { reserved = !reserved; paintReserve(); }
        else if (b.matches("[data-again]")) again();
      });

      fit(); paintFound(false); hold(held); paintSum(); paintTwirl();
      sc.on(global, "resize", fit);
      return function () { alive = false; stopLoading(); sc.end(); api.destroy(); };
    }
  };

  global.ScreenTornadoVariants = [original, food, fashion];
})(window);
