/*
 * O Portal — concept variants. Same engine (a round shape opens into a circle that swallows the
 * screen while a round picture grows out of it), new forms:
 *   original  quote block, scroll-driven: the word "rove" flies in, its O opens into the reel,
 *             the circle collapses at the centre as you leave (Rove, ride-film studio)
 *   food      combo hop, scroll-driven: no flying word; the portal hops letter to letter — the two
 *             O's of COMBO, then the 0 of £9.00 — each time shrinking into the next hole, and the
 *             last one shrinks into the Order button, which becomes your order (Patty Club)
 *   fashion   button up, click-driven: a coat placket with four buttons; each button opens into the
 *             owner who wore it and closes back into the same button, sewn; four sewn = reserve
 *             (Second Seam)
 *
 * window.OPortalVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  var PLAY = '<button class="op__play" type="button" data-op-play aria-label="Play">' +
    '<svg class="op__i-play" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11l9-5.5z"/></svg>' +
    '<svg class="op__i-pause" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5h3v11H3zM8 1.5h3v11H8z"/></svg></button>';

  function splitWords(el) {
    var words = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    words.forEach(function (w, i) {
      var s = document.createElement("span");
      s.className = "rv-w"; s.textContent = w; s.style.transitionDelay = (i * 28) + "ms";
      el.appendChild(s); el.appendChild(document.createTextNode(" "));
    });
  }

  /* ============================== ORIGINAL ============================== */
  var original = {
    id: "original", label: "Original",
    concept: "Quote block: the word flies in, its O opens into the reel, the circle collapses as you leave",
    business: "Rove — ride-film studio",
    html:
      '<div class="rv">' +
        '<header class="rv-top"><span class="rv-logo">rove</span><span class="rv-nav">Films · Rides · Studio · Contact</span></header>' +
        '<section class="rv-intro"><p class="rv-kicker">Ride films &amp; motion</p>' +
          '<h1>We shoot the climb, the drop and the scream in between.</h1>' +
          '<p class="rv-hint">Scroll</p></section>' +
        '<section class="op op--rove" data-op>' +
          '<div class="op__stage" data-op-stage>' +
            '<header class="rv-head"><p class="rv-label">Watch</p>' +
              '<h2 class="rv-quote" data-quote>Ines Kader on why every film we make is built like a ride: a slow climb, one drop, and nothing wasted.</h2></header>' +
            '<p class="op__word" data-word aria-hidden="true"><span>r</span><span data-hole>o</span><span>ve</span></p>' +
            '<div class="op__layer" data-layer>' +
              '<figure class="op__media" data-media><video muted loop playsinline preload="metadata" poster="assets/reel-poster.webp" src="assets/reel.mp4"></video>' + PLAY + '</figure>' +
              '<p class="op__cap" data-cap><b>Ines Kader</b>Director, Rove</p>' +
            '</div>' +
          '</div>' +
        '</section>' +
        '<section class="rv-after"><h2>On our desk</h2>' +
          '<ul><li><span>Canyon Drop</span><em>POV film · 2026</em></li><li><span>Night Parade</span><em>Launch reel · 2026</em></li><li><span>Lift Hill</span><em>Title sequence · 2025</em></li></ul></section>' +
      '</div>',
    start: function (host) {
      var root = host.querySelector("[data-op]"), quote = root.querySelector("[data-quote]");
      splitWords(quote);
      var api = OPortal.mount(root, {
        word: "[data-word]",
        steps: [{ from: "[data-hole]", layer: "[data-layer]", media: "[data-media]", caption: "[data-cap]" }],
        onUpdate: function (st) { quote.classList.toggle("is-in", st.approach > .25); }
      });
      return function () { api.destroy(); };
    }
  };

  /* ============================== FOOD ============================== */
  var FOOD = [
    { img: "assets/menu-double.webp", n: "01", t: "Double smash", d: "Two patties, one bun, no apologies." },
    { img: "assets/menu-fries.webp", n: "02", t: "Skin-on fries", d: "Twice-fried. Salted while they still hiss." },
    { img: "assets/menu-shake.webp", n: "03", t: "Strawberry shake", d: "Thick enough to need the big straw." }
  ];
  var food = {
    id: "food", label: "Food",
    concept: "Combo hop: the portal jumps letter to letter (O, O, 0) and the last one shrinks into the Order button",
    business: "Patty Club — smash-burger delivery",
    html:
      '<div class="pc">' +
        '<header class="pc-top"><span class="pc-logo">PATTY CLUB</span><span class="pc-open">Open till 2am</span></header>' +
        '<section class="pc-intro"><div><p>Friday combo</p><h1>One scroll.<br>Three things.<br>Nine quid.</h1></div>' +
          '<img src="assets/combo.webp" width="1144" height="981" alt="A double smash, a tray of fries and a strawberry shake"></section>' +
        '<section class="op op--combo" data-op>' +
          '<div class="op__stage" data-op-stage>' +
            '<div class="pc-type" role="img" aria-label="Combo, nine pounds">' +
              '<p class="pc-line"><span>C</span><span data-h0>O</span><span>MB</span><span data-h1>O</span></p>' +
              '<p class="pc-line pc-price"><span>£9.</span><span data-h2>0</span><span>0</span></p>' +
            '</div>' +
            '<ol class="pc-track" data-track>' + FOOD.map(function (f) { return '<li>' + f.t + '</li>'; }).join("") + '</ol>' +
            '<button class="pc-order" type="button" data-order>Order</button>' +
            '<span class="pc-dock" data-dock aria-hidden="true"></span>' +
            FOOD.map(function (f, i) {
              return '<div class="op__layer pc-layer pc-layer--' + i + '" data-layer' + i + '>' +
                '<figure class="op__media" data-media' + i + '><img src="' + f.img + '" alt=""></figure>' +
                '<p class="op__cap pc-cap" data-cap' + i + '><b>' + f.n + ' · ' + f.t + '</b>' + f.d + '</p></div>';
            }).join("") +
          '</div>' +
        '</section>' +
        '<section class="pc-after"><h2>On the grill.<br>Ready in nine.</h2><div><b>#058</b><p>Watch for your number above counter 2. We call it once, loudly.</p></div></section>' +
      '</div>',
    start: function (host) {
      var root = host.querySelector("[data-op]"), track = root.querySelectorAll("[data-track] li"), order = root.querySelector("[data-order]"), done = false;
      var api = OPortal.mount(root, {
        smooth: 6,
        open: [0, .38], close: [.66, 1],
        steps: [0, 1, 2].map(function (i) {
          return { from: "[data-h" + i + "]", layer: "[data-layer" + i + "]", media: "[data-media" + i + "]",
                   caption: "[data-cap" + i + "]", to: i < 2 ? "[data-h" + (i + 1) + "]" : "[data-dock]" };   // the dock never grows, the button does
        }),
        onUpdate: function (st) {
          st.steps.forEach(function (s, i) {
            track[i].classList.toggle("is-on", s.o > .5 && s.c < .5);
            track[i].classList.toggle("is-done", s.c > .5 || (i < 2 && st.steps[i + 1].o > 0));
          });
          setDone(st.steps[2].c > .95);
        }
      });
      function setDone(v) {
        if (v === done) return;
        done = v;
        order.classList.toggle("is-done", v); order.classList.remove("is-sent");
        order.textContent = v ? "Add combo · £9.00" : "Order";
      }
      function go() {
        if (done) { order.classList.add("is-sent"); order.textContent = "Sent to the grill ✓"; return; }
        var end = root.getBoundingClientRect().bottom + global.scrollY - global.innerHeight;      // skip to the full combo
        global.scrollTo({ top: end, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }
      order.addEventListener("click", go);
      return function () { order.removeEventListener("click", go); api.destroy(); };
    }
  };

  /* ============================== FASHION ============================== */
  var OWNERS = [
    { img: "assets/look-03.webp", btn: "terracotta", y: "1998–2006", who: "Ada, Leeds", note: "Bought it for lectures. The top button is still the original horn." },
    { img: "assets/look-02.webp", btn: "navy",       y: "2006–2013", who: "Tom, Glasgow", note: "Re-lined the sleeves. Sewed this one back on twice." },
    { img: "assets/look-06.webp", btn: "pearl",      y: "2013–2021", who: "Mira, Bristol", note: "Eight winters on a bike. Had the pocket mended in 2017." },
    { img: "assets/look-04.webp", btn: "mustard",    y: "2021–now",  who: "Sol, London",  note: "Brought it to us with one button hanging by a thread." }
  ];
  /* the cross that sews a button on: two strands of photographed thread from hole to hole */
  function cross(i) { var t = '<i style="background-image:url(assets/thread' + (i ? "" : "-ecru") + '.webp)"></i>'; return t + t; }   // terracotta thread would vanish on the terracotta button
  var fashion = {
    id: "fashion", label: "Fashion",
    concept: "Button up: each coat button opens into the owner who wore it and closes back into the button, sewn",
    business: "Second Seam — circular resale & repair",
    html:
      '<div class="ss">' +
        '<section class="op op--coat" data-op>' +
          '<div class="op__stage" data-op-stage>' +
            '<header class="ss-top"><span class="ss-logo">Second Seam</span><span class="ss-tag">Lot 112 · Wool overcoat</span></header>' +
            '<div class="ss-copy"><h1>Four buttons.<br><em>Four owners.</em></h1>' +
              '<p data-hint>Open a button to meet who wore this coat. We sew each one back on as you close it.</p>' +
              '<p class="ss-cta" data-cta><span>All four buttons, all original.</span><button type="button" data-reserve>Reserve the coat · £140</button></p></div>' +
            '<div class="ss-coat"><div class="ss-cloth"><img src="assets/coat-front.webp" width="1200" height="1500" alt="The front of a houndstooth wool overcoat"><ul class="ss-buttons">' + OWNERS.map(function (w, i) {
              return '<li><button class="ss-btn" type="button" data-btn' + i + ' aria-label="Button ' + (i + 1) + ': ' + w.who + ', ' + w.y + '"><img src="assets/button-' + w.btn + '.webp" width="240" height="240" alt="">' + cross(i) + '</button></li>';
            }).join("") + '</ul></div></div>' +
            OWNERS.map(function (w, i) {
              return '<div class="op__layer ss-layer ss-layer--' + i + '" data-layer' + i + ' role="dialog" aria-modal="true" aria-label="' + w.who + '">' +
                '<figure class="op__media" data-media' + i + '><img src="' + w.img + '" alt="Portrait of ' + w.who + '"></figure>' +
                '<p class="op__cap ss-cap" data-cap' + i + '><b>' + w.who + ' · ' + w.y + '</b>' + w.note + '</p>' +
                '<button class="ss-close" type="button" data-close' + i + '>Sew it back on</button></div>';
            }).join("") +
          '</div>' +
        '</section>' +
      '</div>',
    start: function (host) {
      var root = host.querySelector("[data-op]"), cta = root.querySelector("[data-cta]");
      var api = OPortal.mount(root, {
        drive: "manual", mediaY: -.06, openMs: 950, closeMs: 750,
        steps: OWNERS.map(function (_, i) {
          return { from: "[data-btn" + i + "]", layer: "[data-layer" + i + "]", media: "[data-media" + i + "]",
                   caption: "[data-cap" + i + "]", to: "[data-btn" + i + "]" };
        })
      });
      var page = root.querySelectorAll(".ss-top, .ss-copy, .ss-buttons");      // everything behind the open button
      var current = -1, busy = false, sewn = {}, offs = [];
      function setInert(v) { page.forEach(function (el) { el.inert = v; }); }
      function on(el, ev, fn) { el.addEventListener(ev, fn); offs.push(function () { el.removeEventListener(ev, fn); }); }
      function openBtn(i) {
        if (busy || current > -1) return;
        busy = true; current = i;
        setInert(true);
        root.querySelector("[data-layer" + i + "]").classList.add("is-open");
        api.open(i).then(function () { busy = false; root.querySelector("[data-close" + i + "]").focus(); });
      }
      function closeCur() {
        if (busy || current < 0) return;
        var i = current, btn = root.querySelector("[data-btn" + i + "]");
        busy = true;
        api.close(i).then(function () {
          root.querySelector("[data-layer" + i + "]").classList.remove("is-open");
          setInert(false);
          btn.classList.add("is-sewn"); sewn[i] = true; current = -1; busy = false; btn.focus();
          if (Object.keys(sewn).length === OWNERS.length) cta.classList.add("is-on");
        });
      }
      OWNERS.forEach(function (_, i) {
        on(root.querySelector("[data-btn" + i + "]"), "click", function () { openBtn(i); });
        on(root.querySelector("[data-close" + i + "]"), "click", closeCur);
      });
      on(document, "keydown", function (e) { if (e.key === "Escape") closeCur(); });
      on(root.querySelector("[data-reserve]"), "click", function (e) { e.currentTarget.textContent = "Reserved for 48 hours ✓"; });
      return function () { offs.forEach(function (f) { f(); }); api.destroy(); };
    }
  };

  global.OPortalVariants = [original, food, fashion];
})(window);
