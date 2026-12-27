/*
 * Akaru Projects Scroll — concept variants. Same engine (panels that start tucked and catch up at their own speed,
 * pictures that grow into place as their panel arrives, then the whole scene shrinking into a corner beside a list),
 * new forms:
 *   original  portfolio opening, scrubbed by page scroll (Akaru rebuild)
 *   food      slide your tray: a cafeteria counter pushed along by hand. Its stations open like an accordion, what you
 *             take drops on the tray, and at the till the counter becomes the head of a printing bill (Patty Club)
 *   fashion   three drawers: the accordion on its side. Scroll runs the drawers of a chest out one under the other;
 *             what you take lays itself out on cloth as a mending kit with its own list (Second Seam)
 *
 * window.AkaruProjectsVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  var AK = global.AkaruProjects, ease = AK.ease, seg = AK.seg, lerp = AK.lerp, px = AK.px;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function isReduced() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function money(v) { return "£" + v.toFixed(2); }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  /* listeners and timers that all go away with one call */
  function scope() {
    var offs = [], timers = [];
    return {
      on: function (el, ev, fn, opt) { el.addEventListener(ev, fn, opt); offs.push(function () { el.removeEventListener(ev, fn, opt); }); },
      later: function (fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; },
      end: function () { timers.forEach(clearTimeout); offs.forEach(function (f) { f(); }); }
    };
  }

  /* Something loose on something that moves (food on a tray, spools in a drawer): it lags behind when its carrier
   * speeds up, slides on when it stops, and settles. push() takes the change in the carrier's speed, in px/s. */
  function loose(stiff, damp, grip, max) {
    var x = 0, v = 0;
    return {
      push: function (dv) { v -= dv * grip; },
      step: function (dt) {
        for (var n = Math.max(1, Math.ceil(dt / .016)), h = dt / n; n--;) { v += (-stiff * x - damp * v) * h; x += v * h; }
        if (x > max) { x = max; v = Math.min(v, 0); } else if (x < -max) { x = -max; v = Math.max(v, 0); }
        if (Math.abs(x) < .05 && Math.abs(v) < 1) x = v = 0;
        return x;
      },
      moving: function () { return x !== 0 || v !== 0; },
      get x() { return x; }
    };
  }

  /* ============================== ORIGINAL ============================== */
  var original = {
    id: "original", label: "Original",
    concept: "Three project panels slide in like an accordion and shrink into the list",
    business: "Stock Motion — studio portfolio",
    html:
      '<section class="ak" data-ak>\n' +
      '  <div class="ak__sticky">\n' +
      '    <div class="ak__track">\n' +
      '      <header class="ak__hero">\n' +
      '        <nav class="ak__nav">\n' +
      '          <a href="#"><i></i>Projects</a>\n' +
      '          <a href="#"><i style="--c:#798e7b"></i>Expertise</a>\n' +
      '          <a href="#"><i style="--c:#b692a1"></i>Studio</a>\n' +
      '          <a href="#"><i style="--c:#bfccd8"></i>Contact</a>\n' +
      '        </nav>\n' +
      '        <h1 class="ak__word"><span style="--j:0">STOCK</span></h1>\n' +
      '        <p class="ak__intro">A small motion library built with precision.<br>Interactions worth keeping, rebuilt to be lifted into any project.</p>\n' +
      '        <div class="ak__social"><a href="#">INSTAGRAM</a><a href="#">LINKEDIN</a><a href="#">BEHANCE</a><a href="#">DRIBBBLE</a></div>\n' +
      '      </header>\n' +
      '      <article class="ak__feat" style="--i:0; --c:#bfccd8">\n' +
      '        <div class="ak__featIntro">\n' +
      '          <div class="ak__featBg"></div>\n' +
      '          <a class="ak__featImg" href="#"><img src="assets/0-villa.webp" alt=""></a>\n' +
      '          <div class="ak__featContent">\n' +
      '            <div class="ak__featHead"><span class="ak__pill">2025</span><span class="ak__featDetails"><span>Architecture</span><span>Showcase site for a hillside villa studio</span></span></div>\n' +
      '            <div class="ak__featTitle"><span>Altavilla</span></div>\n' +
      '            <span class="ak__featIndex">01</span>\n' +
      '            <a class="ak__featBtn" href="#">↗</a>\n' +
      '          </div>\n' +
      '        </div>\n' +
      '      </article>\n' +
      '      <article class="ak__feat" style="--i:1; --c:#b692a1">\n' +
      '        <div class="ak__featIntro">\n' +
      '          <div class="ak__featBg"></div>\n' +
      '          <a class="ak__featImg" href="#"><img src="assets/1-ceramics.webp" alt=""></a>\n' +
      '          <div class="ak__featContent">\n' +
      '            <div class="ak__featHead"><span class="ak__pill">2025</span><span class="ak__featDetails"><span>Art direction</span><span>Online shop for a ceramic artist</span></span></div>\n' +
      '            <div class="ak__featTitle"><span>Terraco</span></div>\n' +
      '            <span class="ak__featIndex">02</span>\n' +
      '            <a class="ak__featBtn" href="#">↗</a>\n' +
      '          </div>\n' +
      '        </div>\n' +
      '      </article>\n' +
      '      <article class="ak__feat" style="--i:2; --c:#798e7b">\n' +
      '        <div class="ak__featIntro">\n' +
      '          <div class="ak__featBg"></div>\n' +
      '          <a class="ak__featImg" href="#"><img src="assets/2-cat.webp" alt=""></a>\n' +
      '          <div class="ak__featContent">\n' +
      '            <div class="ak__featHead"><span class="ak__pill">2024</span><span class="ak__featDetails"><span>E-commerce</span><span>Premium pet care brand and store</span></span></div>\n' +
      '            <div class="ak__featTitle"><span>Miko</span></div>\n' +
      '            <span class="ak__featIndex">03</span>\n' +
      '            <a class="ak__featBtn" href="#">↗</a>\n' +
      '          </div>\n' +
      '        </div>\n' +
      '      </article>\n' +
      '    </div>\n' +
      '    <div class="ak__list">\n' +
      '      <a class="ak__card" href="#"><div class="ak__cardInner"><img src="assets/3-sneaker.webp" alt="">\n' +
      '        <div class="ak__cardMeta"><span>Product design</span><span class="ak__pill">2025</span></div>\n' +
      '        <div class="ak__cardTitle">Stride Lab</div><span class="ak__cardBtn">↗</span></div></a>\n' +
      '      <a class="ak__card" href="#"><div class="ak__cardInner"><img src="assets/4-ledwall.webp" alt="">\n' +
      '        <div class="ak__cardMeta"><span>Installation</span><span class="ak__pill">2024</span></div>\n' +
      '        <div class="ak__cardTitle">Datafield</div><span class="ak__cardBtn">↗</span></div></a>\n' +
      '      <a class="ak__card" href="#"><div class="ak__cardInner"><img src="assets/5-valley.webp" alt="">\n' +
      '        <div class="ak__cardMeta"><span>Tourism</span><span class="ak__pill">2024</span></div>\n' +
      '        <div class="ak__cardTitle">Haute Vallée</div><span class="ak__cardBtn">↗</span></div></a>\n' +
      '      <a class="ak__card" href="#"><div class="ak__cardInner"><img src="assets/0-villa.webp" alt="">\n' +
      '        <div class="ak__cardMeta"><span>Architecture</span><span class="ak__pill">2023</span></div>\n' +
      '        <div class="ak__cardTitle">Altavilla</div><span class="ak__cardBtn">↗</span></div></a>\n' +
      '    </div>\n' +
      '    <div class="ak__desc">\n' +
      '      <h2 class="ak__descTitle"><span>Projects</span></h2>\n' +
      '      <ul class="ak__skills">\n' +
      '        <li class="ak__skill"><span><b style="--d:.2">00</b></span><span class="--text"><b style="--d:.25">Visual identity, brand guidelines, logo</b></span><i class="ak__skillLine"></i></li>\n' +
      '        <li class="ak__skill"><span><b style="--d:.35">01</b></span><span class="--text"><b style="--d:.4">Custom showcase websites</b></span><i class="ak__skillLine"></i></li>\n' +
      '        <li class="ak__skill"><span><b style="--d:.5">02</b></span><span class="--text"><b style="--d:.55">Art direction, web design, UX &amp; UI</b></span><i class="ak__skillLine"></i></li>\n' +
      '        <li class="ak__skill"><span><b style="--d:.65">03</b></span><span class="--text"><b style="--d:.7">E-commerce &amp; sales platforms</b></span><i class="ak__skillLine"></i></li>\n' +
      '      </ul>\n' +
      '      <p class="ak__descText"><span style="--d:.4">Creation and craft sit at the heart of the process —</span> <span style="--d:.48">doing things differently, always made to measure.</span> <span style="--d:.56">No to the already done, already seen, already read.</span></p>\n' +
      '    </div>\n' +
      '  </div>\n' +
      '</section>\n' +
      '<div class="demo-end">Done</div>\n',
    start: function (host) { return AK.mount(host.querySelector("[data-ak]")).destroy; }
  };

  /* ============================== FOOD ============================== */
  /* w = width on a tray 430 units wide; stand = "wide", "tall" or "pot" decides which places it looks for first */
  var MENU = {
    double:  { name: "Double smash",     price: 10.5, w: 122, r: 324 / 420, stand: "wide" },
    honey:   { name: "Hot honey smash",  price: 9.5,  w: 118, r: 363 / 420, stand: "wide" },
    sharing: { name: "Sharing fries",    price: 5.5,  w: 126, r: 310 / 440, stand: "wide" },
    rings:   { name: "Onion rings",      price: 4,    w: 76,  r: 382 / 300, stand: "wide" },
    ketchup: { name: "Ketchup",          price: .5,   w: 62,  r: 232 / 260, stand: "pot" },
    mustard: { name: "Mustard",          price: .5,   w: 62,  r: 243 / 260, stand: "pot" },
    mayo:    { name: "Garlic mayo",      price: 1,    w: 62,  r: 242 / 260, stand: "pot" },
    shake:   { name: "Strawberry shake", price: 4.5,  w: 60,  r: 545 / 300, stand: "tall" },
    choc:    { name: "Chocolate shake",  price: 4.5,  w: 46,  r: 768 / 300, stand: "tall" }
  };
  var STATIONS = [
    { id: "grill",  name: "Grill",  alt: "Two smash patties on the griddle, one under melting cheese", goods: ["double", "honey"] },
    { id: "fryer",  name: "Fryer",  alt: "A pile of salted fries", goods: ["sharing", "rings"] },
    { id: "sauces", name: "Sauces", alt: "A zigzag of ketchup on brown paper", goods: ["ketchup", "mustard", "mayo"] },
    { id: "shakes", name: "Shakes", alt: "A strawberry shake with a striped straw", goods: ["shake", "choc"] },
    { id: "till",   name: "Till",   alt: "Our cook behind the counter, holding out a burger", goods: [] }
  ];
  var TILL = STATIONS.length, TABLE = TILL + 1;                       // stops: 0 start, 1–5 stations, 6 the table
  var PLACES = [[-.31, -.21], [0, -.23], [.31, -.21], [-.31, .23], [0, .21], [.31, .23]];
  var LAID = [-3, 2, 3, -3, 2, 3];                                    // degrees each place is turned once it lies on the table
  /* a half-empty tray is laid with its few things larger and in the middle: { size, places } by how many there are */
  var FEW = {
    1: { size: 2, at: [[0, 0]] }, 2: { size: 1.55, at: [[-.21, 0], [.21, 0]] }, 3: { size: 1.15, at: [[-.3, 0], [0, 0], [.3, 0]] },
    4: { size: 1.3, at: [[-.21, -.21], [.21, -.21], [-.21, .21], [.21, .21]] }
  };
  var LOOKS = { wide: [1, 0, 2, 4, 3, 5], tall: [3, 5, 4, 0, 2, 1], pot: [4, 1, 3, 5, 0, 2] };
  var UNIT = 430, DEEP = .725, LOW = .36;                              // tray width in units, its depth, and how flat it looks on the rail

  function art(id) { return '<img src="assets/cut-' + id + '.webp" alt="" width="100" height="' + Math.round(100 * MENU[id].r) + '" draggable="false">'; }

  var food = {
    id: "food", label: "Food",
    concept: "The counter opens up as you push your tray along it; the till prints what you took",
    business: "Patty Club — smash-burger delivery",
    html:
      '<div class="tc" data-tc>' +
        '<div class="tc-room" data-room>' +
          '<section class="tc-slot" data-slot aria-label="Your bill"><div class="tc-bill" data-bill>' +
            '<h2 tabindex="-1" data-bill-title>Patty Club <span>Tray 27</span></h2><ul data-lines></ul>' +
            '<p class="tc-total"><span>Total</span><b data-total></b></p>' +
            '<p class="tc-note" data-note>Card or phone, whichever is less greasy.</p>' +
            '<button type="button" class="tc-pay" data-pay></button><i class="tc-stamp" aria-hidden="true">Paid</i>' +
          '</div></section>' +
          '<p class="tc-seat" data-seat></p>' +
        '</div>' +
        '<div class="tc-scene" data-scene>' +
          '<div class="tc-track" data-track>' +
            '<header class="tc-wall"><h1>Slide your tray.</h1><p>Push it along the rail and the counter opens up. What you take rides with you.</p></header>' +
            STATIONS.map(function (s, i) {
              return '<section class="tc-st tc-st--' + s.id + '" data-st="' + i + '" aria-label="' + s.name + '"><div class="tc-in" style="--i:' + i + '">' +
                '<span class="tc-spine" aria-hidden="true">' + s.name + '</span>' +
                '<div class="tc-hatch" data-hatch><img src="assets/at-' + s.id + '.webp" alt="' + s.alt + '" draggable="false"></div>' +
                '<div class="tc-front"></div>' +
                (s.goods.length ?
                  '<ul class="tc-goods">' + s.goods.map(function (g) {
                    return '<li data-good="' + g + '"><button type="button" data-take="' + g + '">' +
                      '<span class="tc-art tc-art--' + MENU[g].stand + '">' + art(g) + '</span>' +
                      '<span class="tc-tag"><b>' + MENU[g].name + '</b><span>' + money(MENU[g].price) + '</span></span></button></li>';
                  }).join("") + '</ul>' :
                  '<div class="tc-till"><p data-say></p><button type="button" data-ring></button></div>' +
                  '<p class="tc-way" aria-hidden="true">Tables<br>this way<svg viewBox="0 0 200 34"><path d="M0 17H188M172 3L188 17L172 31"/></svg></p>') +
              '</div></section>';
            }).join("") +
          '</div>' +
          '<div class="tc-rail"><div data-joints></div></div>' +
        '</div>' +
        '<nav class="tc-bar" data-bar aria-label="Counter"><span class="tc-logo">Patty Club</span><ul>' +
          STATIONS.map(function (s, i) { return '<li><button type="button" data-go="' + (i + 1) + '">' + s.name + '</button></li>'; }).join("") +
        '</ul></nav>' +
        '<button type="button" class="tc-back" data-back hidden><span>Back to the counter</span></button>' +
        '<div class="tc-tray" data-tray>' +
          '<div class="tc-lip" data-lip></div>' +
          '<div class="tc-plate" data-plate role="slider" tabindex="0" aria-label="Your tray, along the counter" aria-valuemin="0" aria-valuemax="' + TABLE + '"></div>' +
          '<div data-load></div>' +
        '</div>' +
        '<p class="tc-full" data-full aria-hidden="true">The tray is full. Tap something to put it back.</p>' +
        '<p class="tc-sr" role="status" data-status></p>' +
      '</div>',
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var root = q("[data-tc]"), scene = q("[data-scene]"), track = q("[data-track]"), joints = q("[data-joints]"), bar = q("[data-bar]");
      var tray = q("[data-tray]"), plate = q("[data-plate]"), lip = q("[data-lip]"), load = q("[data-load]");
      var bill = q("[data-bill]"), room = q("[data-room]"), pay = q("[data-pay]"), ring = q("[data-ring]"), back = q("[data-back]"), status = q("[data-status]");
      var S = Array.prototype.map.call(host.querySelectorAll("[data-st]"), function (el) {
        return {
          el: el, open: el.querySelector(".tc-goods, .tc-till"), hatch: el.querySelector("[data-hatch]"), pic: el.querySelector("[data-hatch] img"),
          goods: Array.prototype.map.call(el.querySelectorAll("[data-good]"), function (li) { return { el: li, id: li.dataset.good }; })
        };
      });
      var tabs = host.querySelectorAll("[data-go]");
      var reduced = isReduced(), sc = scope(), loop = null, alive = true;
      var full = q("[data-full]"), fullOff = 0;
      var aim = 0, taken = [], paid = false, drag = null, stop = -1, atTable = null;

      /* ---------- layout: read once per load, resize and fonts-ready ---------- */
      var G = {};
      function fit() {
        var w = root.clientWidth, h = root.clientHeight, small = w < 900;
        var W = w * (small ? .84 : .62), x0 = w * (small ? .64 : .5), c = .3;
        var peek = small ? [.64, .86, .93, .97, 1.01] : [.5, .83, .94, .98, 1.005];     // where each hatch shows at the start
        var top = small ? h * .52 : 104, room = h - 118 - top, wide = small ? w - 24 : w * (1 - c) - 72;
        G = {
          w: w, h: h, W: W, x0: x0, x1: w * (small ? .04 : .05), rem: w / 144, c: c,
          from: peek.map(function (p, i) { return p * w - (x0 + i * W); }),
          rail: { x0: w * (small ? .4 : .25), x: w * (small ? .46 : .36), y: h * .785, f: Math.min(w * (small ? .66 : .3), h * .56, 460) / UNIT },
          table: { x: small ? w / 2 : w * c + (w * (1 - c)) / 2, y: top + room / 2, f: Math.min(wide, room / DEEP, 900) / UNIT }
        };
        root.style.setProperty("--tc-w", px(W) + "px");
        root.style.setProperty("--tc-x", px(x0) + "px");
        root.style.setProperty("--tc-r", G.rail.f);
        G.post = UNIT * G.rail.f * .3 * 5.23;                         // from one post of the rail to the next, as in variants.css
        root.style.setProperty("--tc-f", G.table.f);                  // the tray is laid out at its large size and scaled down on the rail
        S.forEach(function (s) {
          s.goods.forEach(function (g) {
            var b = g.el.querySelector(".tc-art img"), x = b.offsetWidth / 2, y = b.offsetHeight / 2;
            for (var n = b; n && n !== s.el; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
            g.x = x; g.y = y; g.w = b.offsetWidth;
          });
        });
        taken.forEach(size);
        if (loop) loop.invalidate();
      }

      /* ---------- the counter: a pure function of s, the stops passed ---------- */
      function camera(s) { return s <= 1 ? (G.x0 - G.x1) * s : G.x0 - G.x1 + G.W * (Math.min(s, TILL) - 1); }
      function panelX(i, s) { return G.x0 + i * G.W + AK.catchUp(G.from[i], s, i) - camera(s); }
      function render(s) {
        var x = -camera(s);
        track.style.transform = "translate3d(" + px(x) + "px,0,0)";
        joints.style.transform = "translate3d(" + px(x % G.post) + "px,0,0)";
        S.forEach(function (st, i) {
          st.el.style.transform = "translate3d(" + px(AK.catchUp(G.from[i], s, i)) + "px,0,0)";
          var a = AK.arrive(s, i);
          st.hatch.style.transform = "translate3d(0," + px(a.drop * G.rem) + "px,0) scale(" + a.scale.toFixed(4) + ")";
          st.pic.style.transform = "scale(" + a.zoom.toFixed(4) + ")";
          st.goods.forEach(function (g, j) {                          // the food is pushed forward a little after its hatch
            var late = AK.clamp01((a.p - .55 - j * .06) / (.45 - j * .06));
            g.el.style.transform = "translate3d(" + px((1 - ease.p1Out(late)) * G.W * (.16 + j * .1)) + "px,0,0)";
          });
        });
        scene.style.transform = "scale(" + AK.corner(s, TILL, 1, G.c).toFixed(4) + ")";
        var n = Math.round(s), up = s > TILL + .8;
        if (n !== stop) { stop = n; mark(); }
        if (up !== atTable) { atTable = up; seat(); }
        paint(s);
      }

      /* ---------- the tray: on the rail, or tipped up towards you as the laid table ---------- */
      var lead = 0, lean = 0, dip = loose(260, 20, 1, 16), lastX = 0, lastV = 0, busy = false;
      function trayX(s) { return lerp(G.rail.x0, G.rail.x, AK.clamp01(s)) + lead + lean; }
      function paint(s) {
        var q = seg(s, TILL, 1, ease.p1InOut), k = lerp(LOW, 1, q), f = lerp(G.rail.f, G.table.f, q), z = f / G.table.f;
        var cx = lerp(clamp(trayX(s), UNIT * G.rail.f * .5, G.w - UNIT * G.rail.f * .5), G.table.x, q), cy = lerp(G.rail.y, G.table.y, q) + dip.x * (1 - q);
        var at = function (dy) { return "translate3d(" + px(cx) + "px," + px(cy + dy) + "px,0) translate(-50%,-50%) scale(" + z.toFixed(4) + "," + (z * k).toFixed(4) + ")"; };
        plate.style.transform = at(0);
        lip.style.transform = at(f * lerp(13, 7, q));
        taken.forEach(function (t) {
          var m = MENU[t.id], p = PLACES[t.place], tall = m.stand === "tall" ? 1 : .6;
          var grow = lerp(1, t.big, q), edge = Math.max(0, 142 - t.h * grow / 2), scale = z * grow;
          var x = cx + (lerp(p[0], t.lie[0], q) * UNIT + t.slide.x * (1 - q * .5)) * f;
          var y = cy + lerp(p[1] * UNIT * DEEP, clamp(t.lie[1] * UNIT * DEEP, -edge, edge), q) * f * k;     // tall things lie nearer the middle
          y -= t.h * f * .5 * (1 - q);          // standing on its base, or lying on its middle
          var turn = t.slide.x * .45 * tall * (1 - q) + LAID[t.place] * q;
          if (t.fly < 1) {
            var e = ease.p1InOut(t.fly);
            x = lerp(t.x, x, e); y = lerp(t.y, y, e) - Math.sin(Math.PI * t.fly) * G.h * .1;
            scale = lerp(t.scale, scale, e); turn += Math.sin(Math.PI * t.fly) * 9;
          }
          t.el.style.transform = "translate3d(" + px(x) + "px," + px(y) + "px,0) translate(-50%,-50%) rotate(" + turn.toFixed(2) + "deg) scale(" + scale.toFixed(4) + ")";
        });
      }
      /* runs every frame: what the hand, the flights and the sliding food still have to do */
      function tick(dt) {
        var s = loop.value(), was = lead + lean, moving = busy;
        if (!drag || !drag.tray) lead *= Math.exp(-7 * dt);
        var want = drag || reduced ? 0 : clamp((aim - s) * G.W * .14, -G.w * .09, G.w * .09);
        lean += (want - lean) * (1 - Math.exp(-9 * dt));
        if (Math.abs(lead) < .05) lead = 0;
        if (Math.abs(lean - want) < .05) lean = want;
        if (lead + lean !== was) moving = true;
        busy = false;
        if (!reduced) {
          var x = camera(s) + trayX(s), v = clamp((x - lastX) / Math.max(dt, .001), -2600, 2600), dv = v - lastV;
          lastX = x; lastV = v;
          taken.forEach(function (t) {
            if (t.fly < 1) {
              t.fly = Math.min(1, t.fly + dt / .5); busy = true;
              if (t.fly === 1) { dip.push(-190); taken.forEach(function (o) { if (o !== t) o.slide.push((o.place % 3 - t.place % 3 || 1) * -26); }); }
              return;
            }
            t.slide.push(dv); t.slide.step(dt);
            if (t.slide.moving()) busy = true;
          });
          dip.step(dt);
          if (dip.moving()) busy = true;
        }
        if (moving || busy) paint(s);
      }

      /* ---------- taking and putting back ---------- */
      function size(t) { t.h = MENU[t.id].w * MENU[t.id].r; t.el.style.width = MENU[t.id].w * G.table.f + "px"; }
      function total() { return taken.reduce(function (sum, t) { return sum + MENU[t.id].price; }, 0); }
      function take(id) {
        var st = S[stop - 1], good = st && st.goods.filter(function (g) { return g.id === id; })[0];
        if (!good || paid) return;
        var used = taken.map(function (t) { return t.place; }), place = LOOKS[MENU[id].stand].filter(function (p) { return used.indexOf(p) < 0; })[0];
        if (place == null) {
          status.textContent = "The tray is full. Put something back or push on to the till.";
          full.classList.add("is-on");
          clearTimeout(fullOff);
          fullOff = sc.later(function () { full.classList.remove("is-on"); }, 2600);
          dip.push(-220); busy = true;
          return;
        }
        var el = document.createElement("button"), s = loop.value();
        el.type = "button"; el.className = "tc-item"; el.dataset.item = "";
        el.setAttribute("aria-label", "Put back " + MENU[id].name);
        el.style.zIndex = place > 2 ? 2 : 1;                          // front row over back row
        el.innerHTML = art(id);
        load.appendChild(el);
        var t = {
          id: id, el: el, place: place,
          slide: loose(95 + place * 9, 7.5, .045, 13), fly: reduced ? 1 : 0,
          x: panelX(stop - 1, s) + good.x, y: good.y, scale: good.w / (MENU[id].w * G.table.f)
        };
        taken.push(t); size(t); busy = true;
        tally(); paint(s);
        status.textContent = MENU[id].name + " is on your tray. " + money(total()) + " so far.";
      }
      function putBack(el) {
        full.classList.remove("is-on");
        var i = taken.map(function (t) { return t.el; }).indexOf(el);
        if (i < 0 || paid || atTable) return;
        var t = taken.splice(i, 1)[0];
        t.el.remove(); tally();
        status.textContent = MENU[t.id].name + " is back on the counter.";
        ((taken[i] || taken[i - 1] || {}).el || plate).focus({ preventScroll: true });
      }
      function lay() {
        var few = FEW[taken.length];
        taken.slice().sort(function (a, b) { return a.place - b.place; }).forEach(function (t, i) {
          t.lie = few ? few.at[i] : PLACES[t.place];
          t.big = Math.min((few ? few.size : 1.1) * (MENU[t.id].stand === "tall" ? 1.3 : 1), (taken.length < 4 ? 250 : 145) / t.h);    // two rows never overlap
        });
      }
      function tally() {
        var sum = total(), count = {};
        lay();
        taken.forEach(function (t) { count[t.id] = (count[t.id] || 0) + 1; });
        each(host.querySelectorAll("[data-take]"), function (b) {
          var n = count[b.dataset.take], tag = b.querySelector(".tc-tag");
          if (n) tag.dataset.n = "×" + n; else delete tag.dataset.n;
        });
        ring.textContent = sum ? "Ring it up, " + money(sum) : "Back to the grill";
        q("[data-say]").textContent = sum ? "That everything? Push the tray past me and grab a table." : "Nothing on the tray yet. I can wait.";
        q("[data-lines]").innerHTML = Object.keys(count).map(function (id) {
          return "<li><span>" + (count[id] > 1 ? count[id] + " × " : "") + MENU[id].name + "</span><span>" + money(count[id] * MENU[id].price) + "</span></li>";
        }).join("");
        q("[data-total]").textContent = money(sum);
        pay.textContent = "Pay " + money(sum);
      }

      /* ---------- stops ---------- */
      function mark() {
        S.forEach(function (s, i) { s.open.inert = stop !== i + 1; });
        each(tabs, function (b, i) { if (stop === i + 1) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
        plate.setAttribute("aria-valuenow", stop);
        plate.setAttribute("aria-valuetext", stop ? stop === TABLE ? "At your table" : "At the " + STATIONS[stop - 1].name.toLowerCase() : "At the start of the counter");
      }
      function last() { return taken.length ? TABLE : TILL; }
      function go(n) {
        n = clamp(n, 0, last());
        if (paid) n = TABLE;
        aim = n;
      }

      /* ---------- the table: the counter is a picture in the corner and the bill prints under it ---------- */
      var printing = 0, lines = 0;
      function seat() {
        root.classList.toggle("is-table", atTable);
        back.hidden = !atTable || paid;
        bar.inert = atTable; room.inert = !atTable;
        q("[data-seat]").textContent = atTable ? "Your table. Eat while it is hot." : "";
        each(load.children, function (b) { b.disabled = atTable; });
        clearTimeout(printing);
        if (atTable) { lines = 0; print(); } else bill.style.clipPath = "";
      }
      function print() {                                              // one line per step, like a till
        var n = q("[data-lines]").children.length, rows = Math.min(lines, n);
        if (reduced || lines > n) { bill.style.clipPath = "inset(0 0 -10px)"; return; }
        bill.style.clipPath = "inset(0 0 calc(100% - var(--tc-head) - " + rows + " * var(--tc-row)))";
        lines++;
        printing = sc.later(print, lines === 1 ? 260 : 190);
      }
      function settle() {
        if (!paid) {
          paid = true;
          root.classList.add("is-paid");
          back.hidden = true;
          q("[data-note]").textContent = "Paid, " + money(total()) + ". We bring the napkins.";
          pay.textContent = "Take a new tray";
          q("[data-seat]").textContent = "All yours. Enjoy.";
          status.textContent = "Paid. Enjoy your meal.";
          return;
        }
        paid = false;
        root.classList.remove("is-paid");
        q("[data-note]").textContent = "Card or phone, whichever is less greasy.";
        taken.forEach(function (t) { t.el.remove(); });
        taken = [];
        tally(); go(0);
        status.textContent = "New tray, back at the start.";
        plate.focus({ preventScroll: true });
      }

      /* ---------- input ---------- */
      /* Tray: it stays under the hand while the counter runs past it the other way. Anywhere else: pull the counter itself. */
      sc.on(root, "pointerdown", function (e) {
        if (e.button || drag || paid || e.target.closest("[data-bar], [data-room], [data-ring], [data-back]")) return;
        drag = { id: e.pointerId, x: e.clientX, t: e.timeStamp, v: 0, from: loop.value(), dx: 0, moved: false, tray: !!e.target.closest("[data-tray]"), hit: e.target };
        root.setPointerCapture(e.pointerId);                          // on press: a fast flick may leave before the first move
      });
      sc.on(root, "pointermove", function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dx = e.clientX - drag.x, dt = Math.max(8, e.timeStamp - drag.t);
        drag.v = lerp(drag.v, (dx - drag.dx) / dt, .4); drag.t = e.timeStamp; drag.dx = dx;
        if (!drag.moved && Math.abs(dx) < 5) return;
        drag.moved = true;
        root.classList.add("is-dragging");
        if (drag.tray) { lead = clamp(dx, -G.w * .5, G.w * .5); busy = true; }
        var s = drag.from + (drag.tray ? .8 : -1) * dx / G.W, end = last();
        aim = s < 0 ? s * .15 : s > end ? end + Math.min(.12, (s - end) * .15) : s;          // rubber at both ends
      });
      function release(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var d = drag, hit;
        drag = null;
        root.classList.remove("is-dragging");
        if (d.moved) {
          var gone = (d.tray ? 1.8 : -1) * (d.dx + (e.timeStamp - d.t < 90 ? clamp(d.v, -2, 2) * 150 : 0)) / G.W, n = Math.sign(gone) * Math.min(Math.floor(Math.abs(gone) + .72), Math.max(1, Math.round((d.tray ? 1.8 : 1) * Math.abs(d.dx) / G.W)));    // a flick never skips a station
          go(Math.round(d.from) + n);
        } else if (e.type === "pointerup") {
          if ((hit = d.hit.closest("[data-item]"))) putBack(hit);
          else if ((hit = d.hit.closest("[data-st]")) && +hit.dataset.st !== stop - 1) go(+hit.dataset.st + 1);   // a hatch peeking in: go there
          else if ((hit = d.hit.closest("[data-take]"))) take(hit.dataset.take);
        } else go(Math.round(aim));
      }
      sc.on(root, "pointerup", release);
      sc.on(root, "pointercancel", release);
      sc.on(root, "click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.go) go(+b.dataset.go);
        else if (b === ring) go(taken.length ? TABLE : 1);
        else if (b === back) { go(TILL); plate.focus({ preventScroll: true }); }
        else if (b === pay) settle();
        else if (e.detail === 0) {                                    // keyboard; a pointer was already answered on release
          if (b.dataset.take) take(b.dataset.take);
          else if (b.dataset.item != null) putBack(b);
        }
      });
      sc.on(plate, "keydown", function (e) {
        var n = { ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1 }[e.key];
        if (n) go(Math.round(aim) + n);
        else if (e.key === "Home") go(0);
        else if (e.key === "End") go(last());
        else return;
        e.preventDefault();
      });
      var rest = 0;
      sc.on(root, "wheel", function (e) {
        if (paid || drag) return;
        var d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? G.h : 1);
        aim = clamp(aim + d / 620, 0, last());
        var way = Math.sign(d);
        clearTimeout(rest);
        rest = sc.later(function () { go(way > 0 ? Math.ceil(aim - .22) : Math.floor(aim + .22)); }, 200);     // then roll on to the next stop
      }, { passive: true });
      sc.on(global, "resize", fit);
      if (document.fonts) document.fonts.ready.then(function () { if (alive) fit(); });

      fit(); tally();
      loop = AK.follow({ target: function () { return aim; }, render: render, tick: tick, start: 0, smooth: reduced ? 1 : .1 });
      loop.jump(0);
      lastX = camera(0) + trayX(0);
      return function () { alive = false; loop.stop(); sc.end(); };
    }
  };

  /* ============================== FASHION ============================== */
  var DRAWERS = [
    { id: "threads", name: "Threads", goods: [
      { id: "indigo",     name: "Indigo topstitch",   price: 2.8, fixes: "Jeans seams that gave way" },
      { id: "terracotta", name: "Terracotta sashiko", price: 3.2, fixes: "Darns you want people to see" },
      { id: "ecru",       name: "Ecru linen",         price: 2.8, fixes: "Shirts and pillowcases" },
      { id: "charcoal",   name: "Charcoal cotton",    price: 2.4, fixes: "Fallen hems, open linings" },
      { id: "moss",       name: "Moss wool",          price: 3.4, fixes: "Moth holes in a jumper" }
    ] },
    { id: "buttons", name: "Buttons", goods: [
      { id: "navy",    name: "Navy horn, four",  price: 4.5, fixes: "The front of a winter coat" },
      { id: "pearl",   name: "Pearl, six",       price: 3.8, fixes: "Shirt cuffs and collars" },
      { id: "clay",    name: "Marbled, three",   price: 4.2, fixes: "Dungarees and work jackets" },
      { id: "mustard", name: "Mustard, a pair",  price: 3.6, fixes: "A cardigan that will not close" }
    ] },
    { id: "patches", name: "Patches", goods: [
      { id: "denim",  name: "Washed denim",   price: 3.5, fixes: "A blown-out knee" },
      { id: "tartan", name: "Tartan wool",    price: 4,   fixes: "Elbows worn to a shine" },
      { id: "rib",    name: "Ribbed knit",    price: 3.8, fixes: "Frayed jumper cuffs" },
      { id: "hound",  name: "Houndstooth",    price: 4,   fixes: "A pocket corner torn off" },
      { id: "satin",  name: "Oxblood satin",  price: 3.6, fixes: "A split coat lining" },
      { id: "darn",   name: "Darned square",  price: 4.5, fixes: "Any hole you would rather show off" }
    ] }
  ];
  var ROOM = 7, ROLL = { name: "Felt book, two needles", price: 6, fixes: "Comes with every kit" };
  /* the timeline, in the engine's units: three runs, the closing with the shrink, then the list */
  var RUN = 1.25, RUNS = [.12, 1.77, 3.42], CLOSE = 5.1, LIST = 6.5, ROWS = 1.7, LIFT = 8.3, END = 9.2;
  var STOPS = [0, RUNS[0] + 1.35, RUNS[1] + 1.35, RUNS[2] + 1.35, END];
  /* the cloth is laid in one or two rows, larger when there is little on it: { rows, size } by number of things, needles included */
  var CLOTH = [null, { rows: [1], size: 1.6 }, { rows: [2], size: 1.6 }, { rows: [3], size: 1.25 }, { rows: [2, 2], size: 1.25 },
    { rows: [3, 2], size: 1.15 }, { rows: [3, 3], size: 1.15 }, { rows: [4, 3], size: 1 }, { rows: [4, 4], size: 1 }];
  var TURNS = [-4, -7, 5, -4, 6, -5, 8, -6];
  function spot(i, n) {
    var rows = CLOTH[n].rows, second = i >= rows[0], across = rows[second ? 1 : 0], c = second ? i - rows[0] : i;
    return { x: (c + .5) / across, y: rows.length === 1 ? .48 : second ? .715 : .265, turn: TURNS[i], size: CLOTH[n].size };
  }

  var fashion = {
    id: "fashion", label: "Fashion",
    concept: "Scroll runs three drawers out of a chest; what you take is laid out as a mending kit",
    business: "Second Seam — buy, mend, resell",
    html:
      '<section class="dr" data-dr><div class="dr-stage" data-stage>' +
        '<header class="dr-head" data-head><h2 tabindex="-1" data-title>Your mending kit</h2><p data-sum-up></p></header>' +
        '<div class="dr-scene" data-scene><div class="dr-track" data-track>' +
          '<div class="dr-wall"></div><div class="dr-frame"></div>' +
          '<div class="dr-top"><div class="dr-pilebox"><img class="dr-pile" src="assets/pile.webp" width="800" height="691" alt=""></div>' +
            '<div class="dr-text"><h1>Three drawers, one small kit.</h1><p>Scroll and they run out one after the other. Take what your clothes are asking for.</p></div></div>' +
          '<div class="dr-run">' +
          DRAWERS.map(function (d, i) {
            return '<section class="dr-drawer dr-drawer--' + d.id + '" data-drawer aria-label="' + d.name + '" style="z-index:' + (4 - i) + '">' +
              '<div class="dr-well" data-well><ul>' + d.goods.map(function (g) {
                return '<li><button type="button" aria-pressed="false" data-thing="' + g.id + '"><img src="assets/kit-' + g.id + '.webp" alt="" width="480" height="384"><span><b>' + g.name + '</b><i>' + money(g.price) + '</i></span></button></li>';
              }).join("") + '</ul></div>' +
              '<button type="button" class="dr-front" data-front="' + i + '"><span class="dr-label">' + d.name + '</span></button></section>';
          }).join("") +
          '</div>' +
        '</div></div>' +
        '<section class="dr-list" data-list aria-label="What is in the kit"><ol data-rows></ol>' +
          '<div class="dr-foot" data-foot><p class="dr-total"><span>The kit</span><b data-total></b></p><p data-note></p>' +
          '<button type="button" data-reserve></button></div></section>' +
        '<div class="dr-cloth" data-cloth><div class="dr-needles" data-needles><img src="assets/kit-needles.webp" alt="" width="480" height="384"></div><div data-kit></div>' +
          '<p class="dr-tag" aria-hidden="true">Held for you<b>Kit 014</b></p></div>' +
        '<button type="button" class="dr-chip" data-chip></button>' +
        '<p class="dr-sr" role="status" data-status></p>' +
      '</div></section>',
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var root = q("[data-dr]"), stage = q("[data-stage]"), scene = q("[data-scene]"), track = q("[data-track]"), head = q("[data-head]");
      var cloth = q("[data-cloth]"), kit = q("[data-kit]"), needles = q("[data-needles]"), chip = q("[data-chip]"), list = q("[data-list]"), rows = q("[data-rows]"), foot = q("[data-foot]");
      var reserve = q("[data-reserve]"), status = q("[data-status]");
      var reduced = isReduced(), sc = scope(), loop = null, alive = true, picked = [], held = false, here = -1, shown = null, full = 0, flights = [], arrive = null;
      var D = Array.prototype.map.call(host.querySelectorAll("[data-drawer]"), function (el, i) {
        return {
          el: el, well: el.querySelector("[data-well]"), front: el.querySelector("[data-front]"), y: 0, v: 0,
          things: Array.prototype.map.call(el.querySelectorAll("[data-thing]"), function (b, j) {
            return { el: b, info: DRAWERS[i].goods[j], slide: loose(82 + (j * 37 % 5) * 9, 8 + j % 3, .1, 30), depth: .8 + (j * 2 % 3) * .16, turn: (j % 2 ? 1 : -1) * (9 + j * 3) };
          })
        };
      });

      /* ---------- layout: read once per load, resize and fonts-ready ---------- */
      var G = {};
      function fit() {
        var w = stage.clientWidth, h = stage.clientHeight, small = w < 900;
        /* the chest: everything in pixels of its photo (U), 2028 wide, or 960 for the narrow cut on a phone */
        var W = small ? Math.min(w + 10, h * .6) : Math.min((w - 270) * 1.08, h * 1.38), U = W / (small ? 960 : 2028);   // on a wide screen the small roll keeps its place beside it
        var F = 222 * U, stop = small ? h * .15 : F * .33;            // stop: what stays in view above an open drawer, just below the label
        var I = small ? Math.min(816 * 1.3 * U, h * .9 - stop - 2 * F) : 1878 * .409 * U, top = clamp(h * .915 - 3 * F - 14, 500 * U, (small ? 1500 : 900) * U);
        var o = Math.max(small ? 10 : 14, (h * .915 - 3 * F - top) / 2), gap = small ? 12 : 22, cw = small ? w - 24 : Math.min(w * .7 - 96, 1200);
        G = { w: w, h: h, small: small, F: F, H: F + I, T: o + top, stop: stop, rem: w / 144, c: small ? .22 : .3 };
        G.from = [1, 2, 3].map(function (n) { return n * (F - G.H); });   // closed: the fronts lie edge to edge, as in the photo
        G.unit = h * .79;                                             // the original's pacing
        root.style.height = px(G.unit * END + h) + "px";
        root.style.setProperty("--u", U + "px");
        [["w", W], ["o", o], ["t", G.T], ["f", F], ["i", I], ["cw", cw]].forEach(function (v) { root.style.setProperty("--dr-" + v[0], px(v[1]) + "px"); });
        var ch = small ? cw * .6 : Math.min(h - 276, cw * .66);
        root.style.setProperty("--dr-ch", px(ch) + "px");
        G.top = root.getBoundingClientRect().top + scrollY;
        G.cw = cw; G.ch = ch;
        G.mini = { x: gap, y: gap * (small ? 1 : .6), s: (small ? 80 : 132) / cw };
        G.cloth = { x: small ? 12 : (w * .7 - cw) / 2, y: small ? h * G.c + 20 : 138 };
        G.listY = small ? G.cloth.y + ch + 14 : h * G.c + 22;
        G.foot = foot.offsetHeight;
        rowHeight();
        list.style.top = px(G.listY) + "px";
        D.forEach(function (d) {
          d.things.forEach(function (t) {
            var x = t.el.offsetWidth / 2, y = t.el.firstChild.offsetHeight / 2;
            for (var n = t.el; n && n !== d.el; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
            t.x = x + d.el.offsetLeft; t.y = y; t.w = t.el.firstChild.offsetWidth;
          });
        });
        if (loop) loop.invalidate();
      }

      /* the list always fits under the chest, so the title never has to leave: more things, tighter lines */
      function rowHeight() {
        G.row = clamp((G.h - G.listY - G.foot - (G.small ? 74 : 24)) / (picked.length + 1), G.small ? 28 : 36, G.small ? 42 : 46);
        root.style.setProperty("--dr-row", px(G.row) + "px");
        root.classList.toggle("is-tight", G.row < (G.small ? 38 : 40));
      }

      /* ---------- the timeline: a pure function of t ---------- */
      function arrived(t) {
        var ft = 0;
        RUNS.forEach(function (a) { ft += seg(t, a, RUN, ease.p3Out); });
        return ft * (1 - seg(t, CLOSE, 1.3, ease.p1InOut));
      }
      function camera(ft) { return ft <= 1 ? (G.T - G.stop) * ft : G.T - G.stop + G.H * (ft - 1); }
      function drawerY(i, ft) { return G.T + i * G.H + AK.catchUp(G.from[i], ft, i + 1); }
      function render(t) {
        var ft = arrived(t), lift = -Math.max(0, G.listY + (picked.length + 1) * G.row + G.foot + (G.small ? 74 : 20) - G.h) * seg(t, LIFT, END - LIFT - .1, ease.p1InOut);
        track.style.transform = "translate3d(0," + px(-camera(ft)) + "px,0)";
        D.forEach(function (d, i) { d.el.style.transform = "translate3d(0," + px(drawerY(i, ft)) + "px,0)"; });
        contents(ft);
        scene.style.transform = "translate3d(0," + px(lift) + "px,0) scale(" + AK.corner(t, CLOSE, 1.9, G.c).toFixed(4) + ")";

        var g = seg(t, CLOSE + .1, 1.8, ease.p1InOut), a = G.mini, b = G.cloth;
        cloth.style.transform = "translate3d(" + px(lerp(a.x, b.x, g)) + "px," + px(lerp(a.y, b.y, g) + lift) + "px,0) scale(" + lerp(a.s, 1, g).toFixed(4) + ")";
        var step = ROWS / (picked.length + 2), n0 = spot(0, picked.length + 1);
        needles.style.transform = "translate(-50%,-50%) translate3d(" + px(G.cw * n0.x) + "px," + px(G.ch * n0.y) + "px,0) rotate(" + n0.turn + "deg) scale(" + n0.size + ")";
        picked.forEach(function (p, j) {                              // out of the heap, one with each new line of the list
          var e = seg(t, LIST + (j + 1) * step - .15, .5, ease.p2Out), c = spot(j + 1, picked.length + 1);
          p.el.style.transform = "translate(-50%,-50%) translate3d(" + px(G.cw * lerp(.5 + ((j * 3) % 5 - 2) * .055, c.x, e)) + "px," + px(G.ch * lerp(.5 + ((j * 2) % 3 - 1) * .1, c.y, e)) + "px,0) rotate(" + (lerp(j * 47 % 90 - 45, c.turn, e)).toFixed(1) + "deg) scale(" + lerp(1.35, c.size, e).toFixed(3) + ")";
          p.no.style.opacity = e.toFixed(3);
        });
        head.style.transform = list.style.transform = "translate3d(0," + px(lift) + "px,0)";
        head.style.opacity = seg(t, CLOSE + 1.2, .5).toFixed(3);
        each(rows.children, function (li, j) {
          var e = seg(t, LIST + j * step, .45, ease.p1InOut);
          li.firstChild.style.transform = "translate3d(0," + px((1 - e) * G.row) + "px,0)";
          li.lastChild.style.transform = "scaleX(" + ease.p2Out(e).toFixed(4) + ")";
        });
        foot.style.opacity = seg(t, LIST + ROWS - .1, .4).toFixed(3);

        var n = t >= CLOSE + .5 ? 4 : Math.round(ft);
        if (n !== here) { here = n; mark(); }
        var end = t > LIST + ROWS - .1;
        if (end !== shown) { shown = end; foot.inert = !end; }
      }
      /* contents lag behind while the drawer runs out, then slide on to the front when it stops */
      function contents(ft) {
        D.forEach(function (d, i) {
          var a = AK.arrive((ft - i) * (i + 1), i), lag = 1 - a.p;
          d.things.forEach(function (th) {
            th.el.style.transform = "translate3d(0," + px(-a.drop * G.rem * th.depth + th.slide.x * th.depth) + "px,0) rotate(" + (lag * th.turn + th.slide.x * .12 * Math.sign(th.turn)).toFixed(2) + "deg) scale(" + lerp(1, a.scale, .55).toFixed(4) + ")";
          });
        });
      }
      function tick(dt) {
        if (reduced) return;
        var ft = arrived(loop.value()), moving = false;
        D.forEach(function (d, i) {
          var y = drawerY(i, ft), v = clamp((y - d.y) / Math.max(dt, .001), -2400, 2400), dv = v - d.v;
          d.y = y; d.v = v;
          d.things.forEach(function (th) { th.slide.push(dv); th.slide.step(dt); if (th.slide.moving()) moving = true; });
        });
        if (moving) contents(ft);
      }

      /* ---------- which drawer is open ---------- */
      function mark() {
        D.forEach(function (d, i) {
          d.well.inert = here !== i + 1;
          d.front.disabled = here > 3;
          d.front.setAttribute("aria-label", here !== i + 1 ? "Open the " + DRAWERS[i].id + " drawer" : i < 2 ? "Next drawer: " + DRAWERS[i + 1].id : "Close the chest and lay out the kit");
        });
        root.classList.toggle("is-open", here > 0);
        root.classList.toggle("is-kit", here > 3);
        chip.disabled = here > 3 || here < 1;
        if (arrive && here === arrive.at) { arrive.el.focus({ preventScroll: true }); arrive = null; }
      }
      function go(n) {
        arrive = n === 4 ? { at: 4, el: q("[data-title]") } : n === 0 ? { at: 0, el: D[0].front } : null;      // the control just used is about to switch off
        scrollTo({ top: G.top + STOPS[n] * G.unit, behavior: reduced ? "auto" : "smooth" });
      }

      /* ---------- picking ---------- */
      function sum() { return picked.reduce(function (s, p) { return s + p.th.info.price; }, ROLL.price); }
      function row(no, info) {
        return '<li><div><i>' + no + '</i><p><b>' + info.name + '</b><span>' + info.fixes + '</span></p><em>' + money(info.price) + '</em></div><u></u></li>';
      }
      function tally() {
        if (G.h) rowHeight();
        rows.innerHTML = row("", ROLL) + picked.map(function (p, j) { p.no.textContent = j + 1; return row(j + 1, p.th.info); }).join("");
        q("[data-total]").textContent = money(sum());
        chip.innerHTML = picked.length ? "<b>" + picked.length + " of " + ROOM + "</b> See the kit" : "<b>Your roll</b> Empty so far";
        q("[data-sum-up]").textContent = held ? "Kit 014 is yours until Saturday." : picked.length ? "Everything you took, and what it is for." : "Only the roll so far. The drawers are still up there.";
        q("[data-note]").textContent = held ? "Kit 014 is yours. Collect it by Saturday, pay at the bench." : "Reserve it now, pay when you collect it.";
        reserve.textContent = held ? "Put it all back" : "Reserve this kit";
        root.classList.toggle("is-held", held);
        if (loop) loop.invalidate();
      }
      function toggle(th) {
        var at = picked.map(function (p) { return p.th; }).indexOf(th);
        if (at < 0 && picked.length >= ROOM) {
          status.textContent = "The roll is full. Put something back first.";
          chip.innerHTML = "<b>Roll is full</b> Put one back";
          clearTimeout(full);
          full = sc.later(tally, 2400);
          return;
        }
        held = false;
        if (at > -1) picked.splice(at, 1)[0].el.remove();
        else {
          var el = document.createElement("div"), p;
          el.className = "dr-kit"; el.innerHTML = '<img src="assets/kit-' + th.info.id + '.webp" alt="" width="480" height="384"><b></b>';
          kit.appendChild(el);
          picked.push(p = { th: th, el: el, no: el.lastChild });
          if (!reduced) fly(th, p);
        }
        th.el.setAttribute("aria-pressed", String(at < 0));
        status.textContent = th.info.name + (at < 0 ? " is in your roll. " : " is back in the drawer. ") + picked.length + " of " + ROOM + ".";
        tally();
      }
      function fly(th, p) {
        var ft = arrived(loop.value()), i = DRAWERS.map(function (d) { return d.goods.indexOf(th.info) > -1; }).indexOf(true);
        var x = th.x, y = drawerY(i, ft) - camera(ft) + th.y, tx = G.mini.x + G.cw * G.mini.s / 2, ty = G.mini.y + G.ch * G.mini.s / 2, img = new Image();
        img.src = "assets/kit-" + th.info.id + ".webp"; img.className = "dr-fly"; img.alt = "";
        img.style.width = th.w + "px";
        stage.appendChild(img);
        p.el.classList.add("is-coming");
        var pos = function (a, b, s, r) { return "translate(" + px(a) + "px," + px(b) + "px) translate(-50%,-50%) rotate(" + r + "deg) scale(" + s + ")"; };
        img.animate([
          { transform: pos(x, y, 1, 0), easing: "cubic-bezier(.3,0,.5,1)" },
          { transform: pos(lerp(x, tx, .45), Math.min(y, ty + G.h * .3) - 50, 1.12, -10), offset: .45, easing: "cubic-bezier(.5,0,.6,1)" },
          { transform: pos(tx, ty, .24, -30) }
        ], { duration: 620, fill: "both" });
        var land = function () { img.remove(); p.el.classList.remove("is-coming"); };
        flights.push(land); sc.later(land, 620);
      }
      function clear() {
        held = false;
        picked.forEach(function (p) { p.el.remove(); p.th.el.setAttribute("aria-pressed", "false"); });
        picked = []; tally(); go(0);
        status.textContent = "Everything is back in its drawer.";
      }

      /* ---------- input ---------- */
      sc.on(root, "click", function (e) {
        var b = e.target.closest("button"), i;
        if (!b) return;
        if (b === chip) { go(4); return; }
        if (b === reserve) {
          if (held) { clear(); return; }
          held = true; tally();
          status.textContent = "Kit 014 is reserved.";
          return;
        }
        if (b.dataset.front) { i = +b.dataset.front; go(here === i + 1 ? i + 2 : i + 1); return; }
        D.forEach(function (d) { d.things.forEach(function (t) { if (t.el === b) toggle(t); }); });
      });
      sc.on(global, "resize", fit);
      if (document.fonts) document.fonts.ready.then(function () { if (alive) fit(); });
      tally(); fit();
      function target() { return AK.clamp01((scrollY - G.top) / (G.unit * END)) * END; }
      loop = AK.follow({ target: target, render: render, tick: tick, smooth: reduced ? 1 : .1 });
      loop.jump(target());
      D.forEach(function (d, i) { d.y = drawerY(i, arrived(loop.value())); });
      return function () { alive = false; loop.stop(); sc.end(); flights.forEach(function (f) { f(); }); };
    }
  };

  global.AkaruProjectsVariants = [original, food, fashion];
})(window);
