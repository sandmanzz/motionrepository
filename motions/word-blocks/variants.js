/*
 * Word Blocks — concept variants. Same blocks (one 3D field of stacked cubes with words on their faces, layers
 * that slide down into place, comets on the edges, a stepped pyramid seen from above), new forms:
 *   original  scroll story: wireframe cubes grow around one word, cycle down and close into a pyramid (Santalarch)
 *   food      feed the office: a "How many mouths?" slider drops named takeaway boxes into a stepped tower while
 *             the camera climbs; ordering closes the tower and prints the delivery slip (Patty Club)
 *   fashion   the stockroom lift: cubbies ride a paternoster loop. Ask for a piece and its shelf comes round to
 *             the front, the cubby opens and you keep it or send it back up (Second Seam)
 *
 * window.WordBlocksVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  var RAD = Math.PI / 180;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, p) { return a + (b - a) * p; }
  function smooth(p) { p = clamp(p, 0, 1); return p * p * (3 - 2 * p); }
  function isReduced() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function money(v) { return "£" + v.toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ","); }
  var rgb = WordBlocks.rgb;
  function rgba(hex, a) { return rgb(hex).concat(a); }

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
  /* camera on a sphere around a target: yaw 0 looks at the fronts, pitch 90° looks straight down */
  function orbit(tgt, yaw, pitch, dist) {
    var c = Math.cos(pitch);
    return [tgt[0] + Math.sin(yaw) * c * dist, tgt[1] + Math.sin(pitch) * dist, tgt[2] + Math.cos(yaw) * c * dist];
  }

  /* ============================== ORIGINAL ============================== */
  var original = {
    id: "original", label: "Original",
    concept: "Scroll story: wireframe cubes grow around one word, slide down like a conveyor and close into a pyramid",
    business: "+ Studio — design studio",
    html:
      '<header class="demo-nav"><span>+ Studio</span><nav><span>Approach</span><span>Work</span><span>Services</span><span>Contact</span></nav></header>' +
      '<div class="demo-intro">Scroll to discover</div>' +
      '<section class="wb" data-blocks aria-label="Approach"><div class="wb-stage">' +
        '<canvas class="wb-canvas" aria-hidden="true"></canvas>' +
        '<p class="wb-sr">Motion guides attention, frames space, shapes motion.</p>' +
      '</div></section>' +
      '<div class="demo-end">End of section</div>',
    start: function (host) {
      var api = WordBlocks.mount(host.querySelector("[data-blocks]"), {
        words: ["Motion", "Guides", "Attention", "Frames", "Space", "Shapes"],
        sideWords: ["Look", "Walk", "Pause"]
      });
      return function () {
        api.destroy();
        var gl = host.querySelector("canvas").getContext("webgl2"), lose = gl && gl.getExtension("WEBGL_lose_context");
        if (lose) lose.loseContext();                                 // browsers keep only a few contexts alive
      };
    }
  };

  /* ============================== FOOD ============================== */
  var DISHES = {
    C: { name: "Club smash",   price: 8.5,  color: "#d7261e" },
    D: { name: "Double smash", price: 10.5, color: "#2b1610" },
    G: { name: "Garden smash", price: 8.5,  color: "#3f7a35" },
    H: { name: "Hot chicken",  price: 9,    color: "#d97a06" }
  };
  var PEOPLE = ("Maya Tom Priya Joe Aisha Ben Lucia Sam Kofi Ellie Raj Nora Leo Yuki Dan Zara Finn Ines Omar Beth Theo Mei Jack Rosa Hugo Tara " +
    "Eli Amara Pete Suki Max Leila Rory Dina Cal Freya Ali Wren Marco Hana Luke Sade Gus Anya Ned Farah Jude Pilar Ravi Kate Otis Mina Kai Joan " +
    "Bilal Tess Ewan Lola Femi Ruth Nico Asha Glen Vera Idris Molly Sven Noor Drew Carla Abel Jess Tariq Ivy Koji Paula Ross Nadia Seb Olive " +
    "Hamza Greta Luis Thea Bruno Safi Alec Mira Dev Hattie Enzo Zoe Karim Pearl Milo Abena Stan Lena Arlo Uma Ivan Cleo Dara Hugh Naomi Rafi " +
    "Emma Jonas Bea Tunde Alma Vic Salma Reece Edie Ola Mateo June Bao Ada").split(" ");
  var ORDERS = "CDGHCCDCGCDHCGDC", NOTES = ["", "no onion", "", "extra pickles", "", "", "cut in half", "", "sauce on the side", "", "no cheese"];
  var VEHICLES = [
    { id: "bike",  max: 12,  name: "One bike",       fee: 0,  rider: "Dani is riding" },
    { id: "cargo", max: 48,  name: "One cargo bike", fee: 6,  rider: "Dani is pedalling" },
    { id: "van",   max: 120, name: "The van",        fee: 12, rider: "Dani is driving" }
  ];
  var MIN = 4, MAX = PEOPLE.length, FIRST = 20;
  var BOX_H = .7, LOOSE = 1.12, SHUT = 1.004;
  /* Seats in filling order. Every full pyramid (4, 20, 56, 120 boxes) is the one before it plus a skin: a wider
     ring on the floor, then the old rings again one step higher. So a box never has to move to make room. */
  var FULL = [4, 20, 56, 120];
  var SEATS = [];
  FULL.forEach(function (n, s) {
    for (var y = 0; y <= s; y++) {
      var r = s - y + .5, ring = [];
      for (var x = -r; x <= r; x++) for (var z = -r; z <= r; z++) if (Math.max(Math.abs(x), Math.abs(z)) === r) ring.push({ x: x, y: y, z: z });
      ring.sort(function (a, b) { return b.z - a.z || a.x - b.x; });     // fronts first: that is where the names are
      SEATS = SEATS.concat(ring);
    }
  });
  /* 4 → 0, 20 → 1, 56 → 2, 120 → 3 and everything between */
  function tier(n) {
    for (var s = 0, from = 0; s < 3 && n > FULL[s]; s++) from = FULL[s];
    return n <= MIN ? 0 : s - 1 + (n - from) / (FULL[s] - from);
  }
  function dishOf(i) { return DISHES[ORDERS[i % ORDERS.length]]; }

  var WHEEL = 'M0 0a13 13 0 1 0 26 0a13 13 0 1 0-26 0';
  function wheel(x) { return '<path class="is-line" d="' + WHEEL + '" transform="translate(' + x + ' 72)"/>'; }
  var ART = {
    bike: wheel(12) + wheel(82) + '<path class="is-line" d="M25 72L44 44H82L64 72H25M44 44L64 72M38 38H50M82 44L95 72M82 44L79 32H90"/><rect x="12" y="20" width="30" height="24" rx="3"/>',
    cargo: wheel(4) + wheel(110) + '<path class="is-line" d="M17 72L36 44H58L50 72H17M36 44L50 72M30 38H42M58 72H110M62 72L56 30H46M123 72L112 54"/><rect x="66" y="26" width="46" height="40" rx="3"/>',
    van: '<path d="M8 20a5 5 0 0 1 5-5H92V72H8Z"/><path class="is-cab" d="M92 28H116L134 50V72H92Z"/><path class="is-glass" d="M99 35H113L124 50H99Z"/>' + '<circle cx="34" cy="74" r="12"/><circle cx="110" cy="74" r="12"/><circle class="is-hub" cx="34" cy="74" r="4"/><circle class="is-hub" cx="110" cy="74" r="4"/>'
  };
  function vehicleArt(id) { return '<svg viewBox="0 0 146 90" aria-hidden="true">' + ART[id] + '</svg>'; }

  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  function boxAtlas() {
    var a = {
      table: { w: 1000, h: 1000, draw: function (g) {
        g.fillStyle = "#f2b705"; g.beginPath(); g.arc(500, 500, 498, 0, 7); g.fill();
        g.strokeStyle = "#dca300"; g.lineWidth = 5; g.beginPath(); g.arc(500, 500, 455, 0, 7); g.stroke();
      } },
      shade: { w: 200, h: 200, draw: function (g) {
        g.filter = "blur(16px)"; g.fillStyle = "#6b3d00"; g.fillRect(44, 44, 112, 112); g.filter = "none";
      } },
      label: { w: 320, h: 170, draw: function (g) {
        g.fillStyle = "#fff8ea"; roundRect(g, 2, 2, 316, 166, 14); g.fill();
        g.fillStyle = "#d7261e"; g.fillRect(24, 134, 272, 9);
      } },
      band: { w: 60, h: 40, draw: function (g) { g.fillStyle = "#fff"; g.fillRect(-4, 0, 68, 40); } },
      dot: { w: 120, h: 120, draw: function (g) { g.fillStyle = "#fff"; g.beginPath(); g.arc(60, 60, 58, 0, 7); g.fill(); } }
    };
    function word(text, px) { return { text: text, px: px, base: .35, tracking: -.03 }; }
    PEOPLE.forEach(function (p, i) { a["p" + i] = word(p, 88); });
    Object.keys(DISHES).forEach(function (d) { a["d" + d] = word(DISHES[d].name, 88); a["l" + d] = word(d, 88); });
    return a;
  }

  var food = {
    id: "food", label: "Food",
    concept: "Feed the office: slide up the mouths, named boxes drop into a stepped tower and the camera climbs over it",
    business: "Patty Club — smash-burger catering",
    html:
      '<div class="fo" data-fo>' +
        '<canvas class="wb-canvas fo-canvas" data-canvas aria-hidden="true"></canvas>' +
        '<div class="fo-view" data-view></div>' +
        '<header class="fo-head"><span class="fo-logo">Patty Club</span><span class="fo-by">Order by 10:30<span>, lunch at 12:30</span></span></header>' +
        '<p class="fo-tag" data-tag aria-hidden="true"><b data-tag-name></b><span data-tag-dish></span></p>' +
        '<section class="fo-ask" data-ask>' +
          '<h1 id="fo-q">How many mouths?</h1>' +
          '<p class="fo-num" data-num aria-hidden="true"></p>' +
          '<div class="fo-slide">' +
            '<button type="button" data-step="1" aria-label="One more"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3V17M3 10H17"/></svg></button>' +
            '<div class="fo-rail" data-rail role="slider" tabindex="0" aria-labelledby="fo-q" aria-valuemin="' + MIN + '" aria-valuemax="' + MAX + '">' +
              '<i class="fo-fill" data-fill></i><i class="fo-knob" data-knob></i></div>' +
            '<button type="button" data-step="-1" aria-label="One less"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10H17"/></svg></button>' +
          '</div>' +
        '</section>' +
        '<section class="fo-order" data-order aria-label="Your order">' +
          '<ul class="fo-dishes" data-dishes></ul>' +
          '<div class="fo-ride" data-ride></div>' +
          '<div class="fo-who"><button type="button" data-who="-1" aria-label="Previous box"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4L6.5 10L12.5 16"/></svg></button>' +
            '<p data-who-text aria-live="polite"></p>' +
            '<button type="button" data-who="1" aria-label="Next box"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4L13.5 10L7.5 16"/></svg></button></div>' +
          '<div class="fo-pay"><p><b data-total></b><span data-each></span></p><button type="button" class="fo-go" data-go></button></div>' +
        '</section>' +
        '<section class="fo-slip" data-slip hidden>' +
          '<p class="fo-slip-top"><span>Patty Club</span><span>Delivery slip</span></p>' +
          '<h2 tabindex="-1" data-slip-title></h2>' +
          '<ul data-slip-list></ul>' +
          '<p class="fo-slip-sum"><span>Paid on account</span><b data-slip-total></b></p>' +
          '<div class="fo-slip-ride" data-slip-ride></div>' +
          '<p>Names are on the front. Ring at 12:30 and we carry it up.</p>' +
          '<button type="button" data-again>Feed another office</button>' +
        '</section>' +
      '</div>',
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var root = q("[data-fo]"), canvas = q("[data-canvas]"), viewEl = q("[data-view]"), rail = q("[data-rail]"), knob = q("[data-knob]"), fill = q("[data-fill]");
      var num = q("[data-num]"), tag = q("[data-tag]"), ask = q("[data-ask]"), order = q("[data-order]"), slip = q("[data-slip]"), whoText = q("[data-who-text]");
      var reduced = isReduced(), sc = scope(), N = 0, live = 0, vehicle = null;
      var phase = "build", spread = LOOSE, picked = -1, over = -1, turn = 0, spin = 0, drag = null, lastRun = 0, clearing = false;

      /* ---------- the boxes: seat, person and dish are fixed, only height and opacity change ---------- */
      var KRAFT = ["#efbf7a", "#f5ca8b", "#fbd69d", "#ffe3b4"].map(function (lid) {   // higher lids are lighter, so the steps read from above
        return [rgba("#eeb469", 1), rgba("#d3924a", 1), rgba("#d99b52", 1), rgba(lid, 1), rgba("#e2a65c", 1), null];
      });
      var INK = rgb("#2b1610"), CREAM = rgb("#fff8ea");
      var blocks = SEATS.map(function (seat, i) {
        var d = ORDERS[i % ORDERS.length], tint = rgb(DISHES[d].color), marks = [];
        [0, 4].forEach(function (f) {
          marks.push({ face: f, id: "label", w: .84, h: .84 * 170 / 320 });
          marks.push({ face: f, id: "p" + i, size: .25, fit: .8, y: .03, color: INK });
        });
        [1, 2].forEach(function (f) {
          marks.push({ face: f, id: "band", w: 1, h: .27, color: tint });
          marks.push({ face: f, id: "d" + d, size: .145, fit: .96, color: CREAM });
        });
        marks.push({ face: 3, id: "dot", w: .36, h: .36, y: .22, color: tint });
        marks.push({ face: 3, id: "l" + d, size: .24, y: .22, color: CREAM });
        marks.push({ face: 3, id: "p" + i, size: .25, fit: .9, y: -.2, color: INK });
        return { c: [0, 0, 0], alpha: 0, fill: KRAFT[seat.y], marks: marks, h: 0, v: 0, on: false, bounced: false };
      });
      var table = { c: [0, -.02, 0], u: [1, 0, 0], v: [0, 0, -1], id: "table", alpha: 1 };
      var shades = SEATS.filter(function (s) { return s.y === 0; }).map(function (s, i) {   // each a hair higher than the last, or they fight for depth
        return { seat: s, box: blocks[SEATS.indexOf(s)], c: [0, -.016 + i * .0002, 0], u: [1.05, 0, 0], v: [0, 0, -1.05], id: "shade", alpha: 0 };
      });

      var G = {}, cam = null;
      function fit(w, h) {
        var box = root.getBoundingClientRect(), v = viewEl.getBoundingClientRect(), r = rail.getBoundingClientRect();
        G = {
          w: w, h: h, view: { x: v.left - box.left + v.width / 2, y: v.top - box.top + v.height / 2, w: v.width, h: v.height },
          wide: w >= 900, vert: r.height > r.width, len: Math.max(r.height, r.width)
        };
        fitEnd();
        cam = null;                                                   // a resize cuts, it does not fly
        paintSlider();
      }
      /* where the closed tower stands: left of the slip, or above it on narrow screens */
      function fitEnd() {
        var top = slip.offsetTop || G.h * .4;                         // 0 while hidden
        G.end = G.wide ? { x: G.w * .33, y: G.h * .47, w: G.w * .5, h: G.h * .62 } : { x: G.w / 2, y: (top + 56) / 2, w: G.w * .8, h: Math.max(90, top - 76) };
      }

      var scene = WordBlocks.scene(root, {
        blocks: blocks, decals: [table].concat(shades), atlas: boxAtlas(), font: '"Archivo Black", sans-serif',
        size: [1, BOX_H, 1], solid: true, near: 2, far: 120, edge: .55, edgeWidth: 1, edgeColor: rgb("#8a5524"),
        cometColor: rgb("#d7261e"), cometHot: rgb("#d7261e"), tilt: [4, 2],
        onResize: fit, onFrame: frame, onHover: function (i) { over = i; canvas.style.cursor = i > -1 && phase === "build" ? "pointer" : ""; }
      });
      if (!scene) {                                                   // no WebGL2: the form and the slip still work
        var flat = function () { fit(root.clientWidth, root.clientHeight); };
        flat(); sc.on(global, "resize", flat);
      }

      /* ---------- frame ---------- */
      function frame(dt, now) {
        var k = 1 - Math.exp(-4 * dt), i, moving = false;
        // 1. boxes leave the hatch one by one, faster when many are waiting; the last in is the first out
        var want = clearing ? 0 : N, gap = want - live;
        if (reduced) live = want;
        else if (gap) live = gap > 0 ? Math.min(want, live + Math.max(16, gap * 3.2) * dt) : Math.max(want, live - Math.max(30, -gap * 6) * dt);
        for (i = 0; i < blocks.length; i++) {
          var b = blocks[i], s = SEATS[i], on = i < live;
          if (on !== b.on) {
            b.on = on; b.v = 0;
            if (on && b.alpha < .01) { b.h = 4.2; b.bounced = false; }
          }
          if (reduced) { b.h = 0; b.alpha = on ? 1 : 0; }
          else if (on && (b.h > 0 || b.v)) {
            b.v -= 30 * dt; b.h += b.v * dt;
            if (b.h <= 0) {
              b.h = 0;
              if (b.bounced) b.v = 0;
              else { b.v *= -.16; b.bounced = true; land(i, now); }
            }
            b.alpha = clamp((4.2 - b.h) / .9, 0, 1); moving = true;
          } else if (!on && b.alpha > 0) {
            b.v += 34 * dt; b.h += b.v * dt; b.alpha = clamp(1 - b.h / 2.6, 0, 1); moving = true;
            if (!b.alpha) b.h = b.v = 0;
          }
          b.c[0] = s.x * spread; b.c[1] = (s.y + .5) * BOX_H + b.h; b.c[2] = s.z * spread;
        }
        if (clearing && !live && !moving) { clearing = false; moving = true; }
        // 2. ordering: the gaps close
        var goal = phase === "build" ? LOOSE : SHUT;
        if (Math.abs(goal - spread) > .0005) { spread = reduced ? goal : mix(spread, goal, 1 - Math.exp(-6 * dt)); moving = true; } else spread = goal;
        // 3. camera: one number, the tier, takes it from eye level to overhead
        var to = target(), key;
        if (!cam || reduced) cam = to;
        else for (key in to) { if (Math.abs(to[key] - cam[key]) > .0008) moving = true; cam[key] = mix(cam[key], to[key], k * (phase === "build" ? 1 : .7)); }
        if (!drag && Math.abs(spin) > .002) { turn += spin * dt; spin *= Math.exp(-3.2 * dt); moving = true; }
        place();
        paintTag();
        return moving || live !== want || !!drag;
      }
      function land(i, now) {
        if (now - lastRun < 90) return;                               // a few are enough when a whole layer comes down
        lastRun = now;
        scene.comet(i, [0, 1, 0], 0, 900);
      }
      function target() {
        var done = phase === "done", box = done ? G.end : G.view, t = tier(Math.max(N, MIN));
        return {
          t: t, x: box.x, y: box.y, w: box.w, h: box.h, turn: turn,
          pitch: done ? 24 * RAD : mix(9, 59, Math.pow(t / 3, 1.2)) * RAD,
          yaw: (done ? 33 : mix(27, 40, t / 3)) * RAD
        };
      }
      function place() {
        var side = (cam.t + 1) * spread, tall = (cam.t + 1) * BOX_H, sin = Math.sin(cam.pitch), cos = Math.cos(cam.pitch);
        var a = side * 1.38, up = (tall * cos + 2 * a * sin) / 2;      // half width and half height on screen
        // far enough for that at the centre, plus the part of the table that stands closer to the camera
        var tanH = .22, dist = G.h / tanH * Math.max(a / cam.w, up / cam.h) + a * .62 * cos, tgt = [0, tall * .46, 0];
        scene.look(orbit(tgt, cam.yaw + cam.turn, cam.pitch, dist), tgt, tanH, [cam.x / G.w * 2 - 1, 1 - cam.y / G.h * 2]);
        var r = side * 1.46 + .2;
        table.u[0] = r; table.v[2] = -r;
        shades.forEach(function (d) {
          d.c[0] = d.seat.x * spread; d.c[2] = d.seat.z * spread;
          d.alpha = d.box.alpha * .5 * clamp(1 - d.box.h / 2, 0, 1);
        });
      }

      /* ---------- whose box ---------- */
      function paintTag() {
        var i = over > -1 && over < N ? over : picked, on = i > -1 && i < N && blocks[i].alpha > .9 && phase === "build";
        tag.classList.toggle("is-on", on);
        if (!on) return;
        if (tag.dataset.i !== String(i)) {
          tag.dataset.i = i;
          q("[data-tag-name]").textContent = PEOPLE[i];
          q("[data-tag-dish]").textContent = dishOf(i).name + (NOTES[i % NOTES.length] ? ", " + NOTES[i % NOTES.length] : "");
        }
        var c = blocks[i].c, p = scene.project([c[0], c[1] + BOX_H / 2, c[2]]);
        tag.style.transform = "translate(" + clamp(p[0], 110, G.w - 110).toFixed(1) + "px," + Math.max(p[1], 120).toFixed(1) + "px) translate(-50%,-100%)";
      }
      /* the top box of each pile and every box with an open front can be seen; the rest are buried */
      function open(i) {
        var s = SEATS[i];
        for (var j = 0, above = false, front = false; j < N; j++) {
          var o = SEATS[j];
          if (o.x === s.x && o.z === s.z && o.y === s.y + 1) above = true;
          if (o.x === s.x && o.y === s.y && o.z === s.z + 1) front = true;
        }
        return !above || !front;
      }
      function pick(i) {
        picked = i;
        if (scene) { scene.hold(i, cam && cam.pitch > .55 ? [0, 1, 0] : [0, 0, 1]); scene.touch(); }
        var note = i > -1 && NOTES[i % NOTES.length];
        whoText.innerHTML = i < 0 ? "Whose box? Point at one." : "<b>" + PEOPLE[i] + "</b> " + dishOf(i).name + (note ? ", " + note : "");
      }
      function browse(step) {
        var i = picked;
        for (var n = 0; n < N; n++) { i = i < 0 ? (step > 0 ? 0 : N - 1) : (i + step + N) % N; if (open(i)) break; }
        over = -1;
        pick(i);
      }

      /* ---------- the order ---------- */
      function set(n) {
        n = clamp(Math.round(n), MIN, MAX);
        if (n === N || phase !== "build") return;
        N = n;
        if (picked >= N || picked > -1 && !open(picked)) pick(-1);
        paintSlider(); paintOrder();
        if (scene) scene.touch();
      }
      function paintSlider() {
        var p = (N - MIN) / (MAX - MIN);
        if (!G.len || !N) return;
        var at = p * G.len;
        knob.style.transform = G.vert ? "translateY(" + -at + "px)" : "translateX(" + at + "px)";
        fill.style.transform = G.vert ? "scaleY(" + p + ")" : "scaleX(" + p + ")";
        num.style.transform = G.vert ? "translateY(" + -at + "px)" : "";
        num.textContent = N;
        rail.setAttribute("aria-valuenow", N);
        rail.setAttribute("aria-valuetext", N + " mouths");
      }
      function counts() {
        var c = {}, sum = 0;
        for (var i = 0; i < N; i++) { var d = ORDERS[i % ORDERS.length]; c[d] = (c[d] || 0) + 1; sum += DISHES[d].price; }
        return { by: c, sum: sum + vehicle.fee };
      }
      function rows(c) {
        return Object.keys(DISHES).filter(function (d) { return c.by[d]; }).map(function (d) {
          return '<li><i style="background:' + DISHES[d].color + '" aria-hidden="true">' + d + '</i><span>' + DISHES[d].name + '</span><b>' + c.by[d] + '</b></li>';
        }).join("");
      }
      function paintOrder() {
        var v = VEHICLES.filter(function (x) { return N <= x.max; })[0], change = v !== vehicle;
        vehicle = v;
        var c = counts();
        q("[data-dishes]").innerHTML = rows(c);
        if (change) q("[data-ride]").innerHTML = vehicleArt(v.id) + "<p><b>" + v.name + "</b><span>" + (v.fee ? money(v.fee) + " to your door" : "Free to your door") + "</span></p>";
        q("[data-total]").textContent = money(c.sum);
        q("[data-each]").textContent = money(c.sum / N) + " a head";
        q("[data-go]").innerHTML = "Order " + N + "<span> boxes</span>";
      }
      function send() {
        if (phase !== "build") return;
        phase = "closing"; pick(-1); over = -1; drag = null; spin = 0;
        turn = Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
        ask.inert = order.inert = true;
        root.classList.add("is-closing");
        if (scene && !reduced) {                                      // twine: one comet per step of the tower, bottom to top
          for (var i = 0; i < N; i++) if (SEATS[i].z > 0 && open(i)) scene.comet(i, [0, 0, 1], 350 + SEATS[i].y * 170 + (SEATS[i].x + 4) * 40, 1000);
          scene.touch();
        }
        sc.later(print, reduced ? 0 : 1500);
      }
      function print() {
        var c = counts();
        q("[data-slip-title]").textContent = N + " boxes, " + N + " names";
        q("[data-slip-list]").innerHTML = rows(c);
        q("[data-slip-total]").textContent = money(c.sum);
        q("[data-slip-ride]").innerHTML = vehicleArt(vehicle.id) + "<p><b>" + vehicle.name + "</b><span>" + vehicle.rider + "</span></p>";
        slip.hidden = false;
        fitEnd();
        phase = "done";
        root.classList.add("is-done");
        if (scene) scene.touch();
        q("[data-slip-title]").focus({ preventScroll: true });
      }
      function again() {
        slip.hidden = true;
        phase = "build"; clearing = !reduced; N = 0;
        ask.inert = order.inert = false;
        root.classList.remove("is-closing", "is-done");
        set(FIRST);
        rail.focus({ preventScroll: true });
      }

      /* ---------- input ---------- */
      var sliding = false;
      function slide(e) {
        var r = rail.getBoundingClientRect();                         // read in the event, never in the frame
        set(MIN + (G.vert ? (r.bottom - e.clientY) / r.height : (e.clientX - r.left) / r.width) * (MAX - MIN));
      }
      sc.on(rail, "pointerdown", function (e) { if (e.button) return; sliding = true; rail.setPointerCapture(e.pointerId); slide(e); });
      sc.on(rail, "pointermove", function (e) { if (sliding) slide(e); });
      sc.on(rail, "pointerup", function () { sliding = false; });
      sc.on(rail, "pointercancel", function () { sliding = false; });
      sc.on(rail, "keydown", function (e) {
        var step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10, Home: -MAX, End: MAX }[e.key];
        if (!step) return;
        e.preventDefault();
        set(N + step);
      });
      sc.on(canvas, "pointerdown", function (e) {
        if (e.button || phase !== "build") return;
        drag = { id: e.pointerId, x: e.clientX, from: e.clientX, t: e.timeStamp, moved: false };
        spin = 0;
        canvas.setPointerCapture(e.pointerId);
      });
      sc.on(canvas, "pointermove", function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        if (!drag.moved && Math.abs(e.clientX - drag.from) < 6) return;
        var d = (e.clientX - drag.x) * -.007, dt = Math.max(1, e.timeStamp - drag.t) / 1000;
        drag.moved = true; drag.x = e.clientX; drag.t = e.timeStamp;
        turn += d;
        spin = mix(spin, clamp(d / dt, -5, 5), 1 - Math.exp(-18 * dt));
        if (scene) scene.touch();
      });
      function drop(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var d = drag;
        drag = null;
        if (d.moved) { if (reduced || e.timeStamp - d.t > 90) spin = 0; return; }
        if (e.type !== "pointerup" || !scene) return;
        var hit = scene.pick(e);
        pick(hit && hit.cube !== picked ? hit.cube : -1);
      }
      sc.on(canvas, "pointerup", drop);
      sc.on(canvas, "pointercancel", drop);
      sc.on(root, "click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.step) set(N + +b.dataset.step);
        else if (b.dataset.who) browse(+b.dataset.who);
        else if (b.matches("[data-go]")) send();
        else if (b.matches("[data-again]")) again();
      });

      pick(-1);
      set(FIRST);
      return function () { sc.end(); if (scene) scene.destroy(); };
    }
  };

  /* ============================== FASHION ============================== */
  var TYPES = [
    { id: "shirt", name: "Shirt" }, { id: "trousers", name: "Trousers" }, { id: "coat", name: "Coat" },
    { id: "knit", name: "Jumper" }, { id: "dress", name: "Dress" }, { id: "jacket", name: "Jacket" }
  ];
  var DECADES = ["70s", "80s", "90s"], SIZES = ["XS", "S", "M", "L", "XL"];
  /* one shelf per kind and decade, in TYPES × DECADES order; each cubby on it holds that piece in one size */
  var SHELVES = [
    { name: "Satin shirt",      price: 34, cloth: { tex: "satin", trim: "#5d0f1a" }, mend: { x: 196, y: 262, r: 15, kind: "patch" },
      story: "Danced in every Friday by a bus driver from Hull.", work: "Hem patched where it kept catching on a belt." },
    { name: "Denim shirt",      price: 38, cloth: { tex: "denim", trim: "#25344a" }, mend: { x: 118, y: 236, r: 20, kind: "darn" },
      story: "Two sisters shared it and never agreed whose it was.", work: "One side darned in red after a bike chain." },
    { name: "Tartan shirt",     price: 32, cloth: { tex: "flannel", scale: .9, trim: "#24304a" }, mend: { x: 194, y: 250, r: 17, kind: "patch" },
      story: "Came in with a tent peg still in the pocket.", work: "Burn hole patched, five new buttons." },
    { name: "Rust cords",       price: 45, cloth: { tint: "#a4522c", stripe: ["rgba(60,24,8,.35)", 7, 3] }, mend: { x: 206, y: 206, r: 22, kind: "darn" },
      story: "Bought for a first teaching job and worn until the last.", work: "Left knee darned, hem let down 3 cm." },
    { name: "White jeans",      price: 42, cloth: { tex: "cotton", tint: "#f4eee2" }, mend: { x: 116, y: 214, r: 22, kind: "patch" },
      story: "One summer in Rimini, then thirty years in a drawer.", work: "Wine stain covered with a terracotta patch." },
    { name: "Straight jeans",   price: 62, cloth: { tex: "denim", scale: .8 }, mend: { x: 206, y: 212, r: 26, kind: "darn" },
      story: "Second owner was a stonemason. You can tell.", work: "Left knee darned by hand in red." },
    { name: "Check coat",       price: 118, cloth: { tex: "tweed", scale: .7, trim: "#1f1d1b" }, mend: { x: 118, y: 282, r: 18, kind: "patch" },
      story: "Kept for weddings and one very cold football match.", work: "New lining, corner patched." },
    { name: "Camel coat",       price: 135, cloth: { tex: "wool", tint: "#cf9a5c", trim: "#8a5a2c" }, mend: { x: 204, y: 286, r: 16, kind: "patch" },
      story: "Left on a train, claimed, then left on another.", work: "Pocket rebuilt, one button replaced." },
    { name: "Wool coat",        price: 124, cloth: { tex: "wool", tint: "#46526b", trim: "#232a3a" }, mend: { x: 116, y: 200, r: 17, kind: "darn" },
      story: "Three house moves and only one moth.", work: "The moth hole is now a red darn." },
    { name: "Striped jumper",   price: 48, cloth: { tex: "wool", tint: "#efe3c8", stripe: ["rgba(181,83,47,.8)", 34, 15, 1], trim: "#b5532f" }, mend: { x: 122, y: 226, r: 16, kind: "darn" },
      story: "Knitted by a grandmother who only had two colours left.", work: "One ladder caught and closed." },
    { name: "Chunky jumper",    price: 56, cloth: { tex: "knit", scale: .8, trim: "#c9bb9e" }, mend: { x: 192, y: 230, r: 18, kind: "darn" },
      story: "Went up Ben Nevis twice. Came down with a hole.", work: "Front darned, cuffs reknitted." },
    { name: "Green lambswool",  price: 44, cloth: { tex: "wool", tint: "#6f8a66", trim: "#445a40" }, mend: { x: 118, y: 212, r: 16, kind: "patch" },
      story: "A birthday present, one size too hopeful.", work: "Small patch, new neck band." },
    { name: "Sundress",         price: 52, cloth: { tint: "#eadfca", stripe: ["rgba(181,83,47,.6)", 18, 5] }, mend: { x: 188, y: 262, r: 15, kind: "patch" },
      story: "Sewn from deckchair canvas for a trip that got rained off.", work: "Seams redone, pocket patch added." },
    { name: "Satin dress",      price: 74, cloth: { tex: "satin", trim: "#5d0f1a" }, mend: { x: 132, y: 268, r: 14, kind: "patch" },
      story: "Worn to one prom and, much later, one divorce party.", work: "Zip replaced, heel tear patched." },
    { name: "Tartan dress",     price: 58, cloth: { tex: "flannel", scale: .8, trim: "#1f1d1b" }, mend: { x: 186, y: 276, r: 15, kind: "darn" },
      story: "Cut down from a kilt by someone very sure of herself.", work: "Skirt darned near the hem." },
    { name: "Work jacket",      price: 68, cloth: { tint: "#b5532f", trim: "#8f3e21" }, mend: { x: 197, y: 210, r: 19, kind: "darn" },
      story: "Eleven years at the same allotment in Leeds.", work: "Pocket darned, new brass buttons." },
    { name: "Denim jacket",     price: 72, cloth: { tex: "denim", scale: .9, trim: "#25344a" }, mend: { x: 122, y: 214, r: 18, kind: "patch" },
      story: "Had a band name on the back. The band has asked us not to say.", work: "Back panel replaced, side patched." },
    { name: "Quilted jacket",   price: 64, cloth: { tex: "wool", tint: "#8c8455", stripe: ["rgba(31,29,27,.16)", 26, 3, 1], trim: "#5c5636" }, mend: { x: 124, y: 208, r: 17, kind: "patch" },
      story: "Dog walks, mostly. It has been washed. Twice.", work: "Torn quilting restitched and patched." }
  ];
  var KEPT = .85;                                                     // how far the camera stays in on a reserved cubby
  var ROWS = SHELVES.length, COLS = SIZES.length, COL = 1.06;
  /* the lift: a loop with straight runs front and back and a half turn at each end; cubbies stay upright on it */
  var RUN = 2.7, TURN = 1.35, LOOP = 4 * RUN + 2 * Math.PI * TURN, PITCH = LOOP / ROWS, DEEP = .75;
  function rail(u) {                                                  // distance from the front middle → [y, z]
    var a = Math.abs(u), s = u < 0 ? -1 : 1, k = (a - RUN) / TURN;
    if (a <= RUN) return [u, 0];
    if (k < Math.PI) return [s * (RUN + TURN * Math.sin(k)), TURN * (Math.cos(k) - 1)];
    return [s * (RUN - (a - RUN - Math.PI * TURN)), -2 * TURN];
  }
  function wrap(d) { return d - ROWS * Math.round(d / ROWS); }        // the short way round
  function radios(name, list, on) {
    return list.map(function (v, i) {
      return '<label><input type="radio" name="' + name + '" value="' + i + '"' + (i === on ? " checked" : "") + '><span>' + (v.name || v) + '</span></label>';
    }).join("");
  }

  var fashion = {
    id: "fashion", label: "Fashion",
    concept: "The stockroom lift: ask for a piece and the cubbies cycle round like a paternoster until yours opens at the front",
    business: "Second Seam — circular resale & repair",
    html:
      '<div class="sl" data-sl>' +
        '<canvas class="wb-canvas sl-canvas" data-canvas aria-hidden="true"></canvas>' +
        '<span class="sl-logo">Second Seam</span>' +
        '<div class="sl-view" data-view></div>' +
        '<div class="sl-panel">' +
          '<p class="sl-floor" aria-hidden="true"><svg viewBox="0 0 20 20" data-arrow><path d="M10 16L2 5H18Z"/></svg><b data-floor></b><span data-floor-name></span></p>' +
          '<form class="sl-form" data-form>' +
            '<h1>What shall we <em>bring down?</em></h1>' +
            '<fieldset class="sl-what"><legend>Piece</legend>' + radios("what", TYPES, 2) + '</fieldset>' +
            '<fieldset class="sl-keys"><legend>Size</legend>' + radios("size", SIZES, 2) + '</fieldset>' +
            '<fieldset class="sl-keys"><legend>Decade</legend>' + radios("decade", DECADES, 1) + '</fieldset>' +
            '<button type="submit" class="sl-go">Bring it down</button>' +
          '</form>' +
          '<section class="sl-piece" data-piece hidden>' +
            '<h2 tabindex="-1" data-name></h2>' +
            '<p class="sl-size" data-size></p>' +
            '<p data-story></p><p data-work></p>' +
            '<b class="sl-price" data-price></b>' +
            '<p class="sl-kept" data-kept hidden></p>' +
            '<div class="sl-acts"><button type="button" class="sl-go" data-keep></button><button type="button" data-back></button></div>' +
          '</section>' +
        '</div>' +
        '<p class="sl-sr" role="status" data-status></p>' +
      '</div>',
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var root = q("[data-sl]"), canvas = q("[data-canvas]"), viewEl = q("[data-view]"), form = q("[data-form]"), piece = q("[data-piece]"), status = q("[data-status]");
      var floor = q("[data-floor]"), floorName = q("[data-floor-name]"), arrow = q("[data-arrow]"), keep = q("[data-keep]"), back = q("[data-back]");
      var reduced = isReduced(), sc = scope(), alive = true, ready = false, G = {};
      /* pos = the shelf at the front (a real number while moving). near, door, dim: 0 → 1 */
      var pos = 6.35, vel = 0, goal = null, near = 0, door = 0, dim = 0, rush = 0, cx = 0;
      var state = "idle", ask = null, held = null, kept = {}, drag = null, hands = false, floorAt = -1;

      var LINEN = "#e4dccd", INK = rgb("#1f1d1b"), RUST = rgb("#b5532f"), PALE = rgb("#f6f1e7");
      var FILL = [rgba("#ece5d8", .34), rgba("#d8cebb", .5), rgba("#d8cebb", .5), rgba("#f3ede1", .62), rgba("#d3c8b4", .78), rgba("#cbbfa9", .6)];
      var LIT = [rgba("#e2b39c", .34)].concat(FILL.slice(1));
      var blocks = [];
      SHELVES.forEach(function (s, r) {
        SIZES.forEach(function (size, c) {
          var id = "g" + r;
          blocks.push({
            c: [0, 0, 0], alpha: 1, fill: FILL, swing: 0, row: r, col: c,
            marks: [
              { face: 0, id: id, w: .74, h: .786, y: .05, lift: -.26 },
              { face: 0, id: "plate", w: .9, h: .2, y: -.34, door: true },
              { face: 0, id: "n" + r, size: .15, fit: .82, y: -.34, color: INK, door: true },
              { face: 0, id: "s" + c, size: .15, x: -.4 + (size.length - 1) * .035, y: .37, color: INK, door: true },
              { face: 2, id: "y" + r % 3, size: .22, color: INK },
              { face: 0, id: "kept", w: .62, h: .2, y: .06, alpha: 0, door: true }
            ]
          });
        });
      });

      function fit(w, h) {
        var box = root.getBoundingClientRect(), v = viewEl.getBoundingClientRect();
        G = { w: w, h: h, vx: v.left - box.left + v.width / 2, vy: v.top - box.top + v.height / 2, vw: v.width, vh: v.height };
      }
      var drawPiece = function () {}, cloth = 0;                       // the wall is up at once, the pieces fade in when their fabrics are loaded
      function items() {
        var a = {
          plate: { w: 300, h: 66, draw: function (g) { g.fillStyle = "#f6f1e7"; g.fillRect(0, 0, 300, 66); g.fillStyle = "#b5532f"; [14, 286].forEach(function (x) { g.beginPath(); g.arc(x, 33, 5, 0, 7); g.fill(); }); } },
          kept: { w: 300, h: 96, draw: function (g) {
            g.fillStyle = "#b5532f"; g.fillRect(0, 0, 300, 96);
            g.fillStyle = "#f6f1e7"; g.font = '500 50px "IBM Plex Mono", monospace'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Reserved", 150, 51);
          } }
        };
        SHELVES.forEach(function (s, r) {
          a["n" + r] = { text: s.name, px: 110, tracking: 0, base: .3 };
          a["g" + r] = { w: 480, h: 510, draw: function (g, w, h) { drawPiece(g, w, h, TYPES[Math.floor(r / 3)].id, s.cloth, s.mend); } };
        });
        SIZES.forEach(function (s, c) { a["s" + c] = { text: s, px: 90, tracking: 0, base: .35, font: '"IBM Plex Mono", monospace', weight: 500 }; });
        DECADES.forEach(function (d, i) { a["y" + i] = { text: "19" + d, px: 110, tracking: 0, base: .33 }; });
        return a;
      }
      var scene = WordBlocks.scene(root, {
        blocks: blocks, atlas: items(), font: '"Instrument Serif", Georgia, serif',
        size: [1, .94, DEEP], edge: .5, edgeWidth: 1, edgeColor: INK,
        comets: true, cometColor: RUST, cometHot: RUST, tilt: [5, 3],
        onResize: fit, onFrame: frame,
        onHover: function (i) { canvas.style.cursor = i > -1 && state === "idle" ? "pointer" : ""; }
      });
      WordBlocksGarments(function (draw) {
        if (!alive || !scene) return;
        drawPiece = draw; ready = true;
        scene.refresh();
      });

      /* ---------- frame ---------- */
      function ease(v, to, rate, dt) { return reduced || Math.abs(to - v) < .0006 ? to : mix(v, to, 1 - Math.exp(-rate * dt)); }
      function frame(dt) {
        if (goal !== null) {
          var d = wrap(goal - pos);
          if (reduced || Math.abs(d) < .004 && Math.abs(vel) < .2) { pos = goal; vel = 0; goal = null; arrive(); }
          else if (near < .06) {                                      // the camera is out of the way: run
            // as fast as still allows a stop at the right shelf
            var want = Math.sign(d) * Math.min(6, Math.sqrt(2 * 5 * Math.abs(d)) + .02);
            vel += clamp(want - vel, -9 * dt, 9 * dt);
            if (Math.abs(vel * dt) > Math.abs(d)) vel = d / dt;
            pos += vel * dt;
          }
        } else if (state === "idle" && !drag) {
          // nobody asking: a paternoster never quite stops. After a push by hand it settles on a shelf
          if (hands) {
            vel *= Math.exp(-3 * dt);
            pos += vel * dt;
            if (Math.abs(vel) < .4) { vel = 0; pos = ease(pos, Math.round(pos), 7, dt); }
          } else if (!reduced) pos += .16 * dt;
        }
        var open = state === "open", shut = state === "kept";
        cloth = ease(cloth, ready ? 1 : 0, 5, dt);
        rush = ease(rush, clamp(Math.abs(vel) / 6, 0, 1), 3, dt);
        near = ease(near, (open || shut) && goal === null ? (shut ? KEPT : 1) : 0, open || shut ? 3 : 5, dt);
        dim = ease(dim, open || shut ? 1 : 0, 5, dt);
        door = ease(door, open && near > .6 ? 1 : 0, open ? 3.4 : 9, dt);
        if (!ask && !door && near < .02) held = null;                 // shut and back in the wall: one of many again
        cx = ease(cx, held !== null ? (held % COLS - 2) * COL : 0, 4, dt);
        layout();
        camera();
        paintFloor();
        return goal !== null || !!drag || state === "idle" && (!reduced || hands && pos !== Math.round(pos)) ||
          rush > .001 || cloth !== (ready ? 1 : 0) || dim !== (open || shut ? 1 : 0) || near !== (open ? 1 : shut ? KEPT : 0) || door !== (open ? 1 : 0);
      }
      function layout() {
        for (var i = 0; i < blocks.length; i++) {
          var b = blocks[i], p = rail(wrap(b.row - pos) * PITCH), me = held === i;
          b.c[0] = (b.col - 2) * COL; b.c[1] = p[0]; b.c[2] = p[1];
          b.fill = me ? LIT : FILL;
          b.alpha = me ? 1 : 1 - .955 * dim * smooth(near * 1.4);
          b.swing = me ? -door * 1.95 : 0;
          var piece = b.marks[0], big = me ? 1 + door * .15 : 1;       // an open cubby holds its piece out to you
          piece.lift = me ? -.26 + door * .2 : -.26; piece.w = .74 * big; piece.h = .786 * big; piece.alpha = cloth;
          b.marks[5].alpha = kept[i] ? 1 : 0;
        }
      }
      function camera() {
        var far = Math.max(6.1 / (G.vh / G.h), 5.9 * (G.h / G.vw)) * (1 + rush * .34), close = Math.max(1.42 / (G.vh / G.h), 1.55 * (G.h / G.vw));
        var n = smooth(near), tanH = .2, tall = far * Math.pow(close / far, n);   // world units over the canvas height
        var tgt = [cx * n, mix(-.1, .02, n), mix(-.9, .3, n)], yaw = mix(29 + rush * 13, 9, n) * RAD, pitch = mix(10 + rush * 4, 3, n) * RAD;
        scene.look(orbit(tgt, yaw, pitch, tall / 2 / tanH), tgt, tanH, [G.vx / G.w * 2 - 1, 1 - G.vy / G.h * 2]);
      }
      function paintFloor() {
        var r = ((Math.round(pos) % ROWS) + ROWS) % ROWS;
        arrow.style.transform = vel < -.1 ? "rotate(180deg)" : "";
        arrow.style.opacity = Math.abs(vel) > .1 ? 1 : .35;
        if (r === floorAt) return;
        floorAt = r;
        floor.textContent = (r + 1 < 10 ? "0" : "") + (r + 1);
        floorName.textContent = SHELVES[r].name + ", 19" + DECADES[r % 3];
      }

      /* ---------- asking ---------- */
      function call(row, col) {
        sc.clearTimers();                                             // asked again before the last panel came up
        ask = { row: row, col: col, i: row * COLS + col };
        held = ask.i;
        state = "coming"; hands = false; drag = null; goal = row;
        root.classList.add("is-running");
        status.textContent = "Bringing down shelf " + (row + 1) + ".";
        if (!scene) { goal = null; pos = row; paintFloor(); arrive(); return; }   // no WebGL2: the answer without the lift
        scene.hold(ask.i, [0, 0, 1]);                                 // the cubby on its way lights up
        scene.touch();
      }
      function arrive() {
        if (state === "leaving") state = "idle";
        if (state !== "coming") return;
        state = kept[ask.i] ? "kept" : "open";
        root.classList.remove("is-running");
        paintPiece();
        sc.later(function () {
          form.hidden = true; piece.hidden = false;
          status.textContent = "";
          q("[data-name]").focus({ preventScroll: true });
        }, reduced || !scene ? 0 : 650);
        if (scene) scene.touch();
      }
      function paintPiece() {
        var s = SHELVES[ask.row], isKept = state === "kept";
        q("[data-name]").textContent = s.name;
        q("[data-size]").textContent = "Size " + SIZES[ask.col] + ", 19" + DECADES[ask.row % 3];
        q("[data-story]").textContent = s.story; q("[data-work]").textContent = s.work;
        q("[data-price]").textContent = "£" + s.price;
        q("[data-kept]").textContent = "Yours until Saturday, 6 pm. Ask for shelf " + (ask.row + 1) + ", cubby " + SIZES[ask.col] + ", at 14 Mill Lane.";
        q("[data-story]").hidden = q("[data-work]").hidden = isKept; q("[data-kept]").hidden = !isKept;
        keep.textContent = isKept ? "Ask for something else" : "Reserve it";
        back.textContent = isKept ? "Let it go" : "Send it back up";
        root.classList.toggle("is-kept", isKept);
      }
      function leave(up) {
        var from = ask.row;
        state = "idle"; ask = null;
        piece.hidden = true; form.hidden = false;
        root.classList.remove("is-kept");
        if (scene) { scene.hold(null); scene.touch(); }
        hands = false;
        if (up) { state = "leaving"; goal = from - 2; if (!scene) { goal = null; state = "idle"; } }
        form.querySelector("input[name=what]:checked").focus({ preventScroll: true });
      }

      /* ---------- input ---------- */
      function value(name) { return +form.querySelector("input[name=" + name + "]:checked").value; }
      function check(name, v) { form.querySelector('input[name=' + name + '][value="' + v + '"]').checked = true; }
      sc.on(form, "submit", function (e) { e.preventDefault(); call(value("what") * 3 + value("decade"), value("size")); });
      sc.on(keep, "click", function () {
        if (state === "kept") { leave(false); return; }
        kept[ask.i] = true; state = "kept"; paintPiece();
        q("[data-name]").focus({ preventScroll: true });
        if (scene) { scene.touch(); if (!reduced) scene.comet(ask.i, [0, 0, 1], 500, 1800); }
      });
      sc.on(back, "click", function () {
        if (state === "kept") { delete kept[ask.i]; state = "open"; paintPiece(); keep.focus({ preventScroll: true }); if (scene) scene.touch(); }
        else leave(true);
      });
      sc.on(canvas, "pointerdown", function (e) {
        if (e.button || state !== "idle" && state !== "leaving") return;
        state = "idle"; goal = null;
        drag = { id: e.pointerId, y: e.clientY, from: e.clientY, t: e.timeStamp, moved: false };
        vel = 0;
        canvas.setPointerCapture(e.pointerId);
      });
      sc.on(canvas, "pointermove", function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        if (!drag.moved && Math.abs(e.clientY - drag.from) < 6) return;
        var d = (e.clientY - drag.y) / G.vh * 5.6, dt = Math.max(1, e.timeStamp - drag.t) / 1000;
        drag.moved = hands = true; drag.y = e.clientY; drag.t = e.timeStamp;
        pos += d;
        vel = mix(vel, clamp(d / dt, -9, 9), 1 - Math.exp(-18 * dt));
        scene.touch();
      });
      function drop(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var d = drag;
        drag = null;
        scene.touch();
        if (d.moved) { if (reduced || e.timeStamp - d.t > 90) vel = 0; return; }
        var hit = e.type === "pointerup" && scene.pick(e);            // point at a cubby and it is the one you asked for
        if (!hit) return;
        var b = blocks[hit.cube];
        check("what", Math.floor(b.row / 3)); check("decade", b.row % 3); check("size", b.col);
        call(b.row, b.col);
      }
      sc.on(canvas, "pointerup", drop);
      sc.on(canvas, "pointercancel", drop);

      paintFloor();
      return function () { alive = false; sc.end(); if (scene) scene.destroy(); };
    }
  };

  global.WordBlocksVariants = [original, food, fashion];
})(window);
