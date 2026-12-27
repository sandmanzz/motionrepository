/*
 * Tilt Stack — concept variants. Same engine (things rise tilted and oversized, settle with back.out onto a
 * sticky pile over blurring background type), new forms. Everything that lands is a photo:
 *   original  studio services: four equal cards, each with its object, land dead centre, one on top of the other
 *   food      build-a-burger: photographed burger layers land one ABOVE the other (bun, patty, cheddar, pickles and
 *             onion, bun) and close into one burger; the menu board behind blurs, the order ticket lands last (Patty Club)
 *   fashion   patch the jacket: a worn denim jacket lands first, then real fabric patches and a button land on its
 *             holes at their own resting tilt; it ends with a repair tag on the sleeve (Second Seam)
 *
 * window.TiltStackVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  function img(name, alt, w, h, cls) {
    return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="assets/' + name + '.webp" width="' + w + '" height="' + h + '" alt="' + (alt || '') + '" draggable="false">';
  }

  /* ---------------- ORIGINAL ---------------- */
  var original = [
    '<div class="tso-hero" aria-label="Studio objects: swatches, a laptop, a camera and a star balloon" role="img">',
    '  <figure class="tso-a">' + img("st-swatches", "", 447, 438) + '</figure>',
    '  <figure class="tso-b">' + img("st-laptop", "", 537, 410) + '</figure>',
    '  <figure class="tso-c">' + img("st-camera", "", 560, 356) + '</figure>',
    '  <figure class="tso-d">' + img("star-balloon", "", 525, 496) + '</figure>',
    '  <p>Scroll down</p>',
    '</div>',
    '<section class="ts" data-ts aria-label="Services">',
    '  <div class="ts-head">',
    '    <div class="ts-row"><p class="ts-word ts-w1">What</p></div>',
    '    <div class="ts-row">',
    '      <p class="ts-lede">Ideas only matter once they ship. We shape the thinking and build the thing, from first sketch to final frame.</p>',
    '      <p class="ts-word ts-w2">We</p>',
    '    </div>',
    '    <div class="ts-row"><p class="ts-word ts-w3">Do</p></div>',
    '  </div>',
    card("Brand &amp; Identity", "We find the core idea, then give it a name, a voice and a system.", ["Strategy", "Naming", "Systems"], "01", img("st-swatches", "", 447, 438)),
    card("Campaign &amp; Film", "We tell stories people feel first and remember later.", ["Concept", "Script", "Production"], "02", img("st-camera", "", 560, 356)),
    card("Space &amp; Experience", "We turn rooms, stands and launches into moments you can walk through.", ["Events", "Retail", "Install"], "03", img("star-balloon", "", 525, 496)),
    card("Growth &amp; Ops", "We connect the creative work to the plan that keeps it running.", ["Planning", "Partners", "Scale"], "04", img("st-laptop", "", 537, 410)),
    '</section>',
    '<div class="demo-pad">End of section</div>'
  ].join("\n");
  function card(t, s, keys, n, pic) {
    return '<article class="ts-card"><div><h3 class="ts-title">' + t + '</h3><p class="ts-sub">' + s + '</p></div>' +
      '<figure class="tso-pic">' + pic + '</figure>' +
      '<div class="ts-foot"><ul class="ts-keys"><li>' + keys.join("</li><li>") + '</li></ul><span class="ts-num">' + n + '</span></div></article>';
  }

  /* ---------------- FOOD — build-a-burger ----------------
   * One unit = the bun width. `w` = layer width, `h` = its picture height, `up` = how far the bottom of the picture
   * sits above the bottom of the burger. The overlaps close the photos into one burger. */
  var LAYERS = [
    { name: "Bottom bun", w: 1, h: 0.209, up: 0, rot: -16, pic: img("layer-bun-bottom", "", 860, 180) },
    { name: "Smash patty", w: 1.04, h: 0.207, up: 0.105, rot: 12, pic: img("layer-patty", "", 860, 171) },
    { name: "Cheddar", w: 1, h: 0.183, up: 0.18, rot: -9, pic: img("layer-cheese", "", 860, 157) },
    { name: "Pickles &amp; onion", w: 0.92, h: 0.192, up: 0.265, rot: 15, pic: img("layer-onion", "", 860, 147, "tsf-onion") + img("layer-pickles", "", 860, 146, "tsf-pickles") },
    { name: "Top bun", w: 1, h: 0.318, up: 0.36, rot: -22, pic: img("layer-bun-top", "", 860, 273) }
  ];
  var BURGER_H = 0.678;
  var food = [
    '<div class="tsf-intro">',
    '  <div class="tsf-copy"><b>Patty Club</b><h1>Build the Club Stack</h1><span>Scroll to stack it ↓</span></div>',
    '  <div class="tsf-parts" role="img" aria-label="The layers of the Club Stack: sesame bun, pickles, onion, cheddar, smash patty, bun">',
         img("layer-bun-top", "", 860, 273) + img("layer-pickles", "", 860, 146) + img("layer-onion", "", 860, 147) + img("layer-cheese", "", 860, 157) + img("layer-patty", "", 860, 171) + img("layer-bun-bottom", "", 860, 180),
    '  </div>',
    '</div>',
    '<section class="ts ts--food" data-ts aria-label="Build your burger">',
    '  <div class="ts-head tsf-board" aria-hidden="true">',
    '    <p class="tsf-board-title">Today’s stack</p>',
    '    <ol class="tsf-menu">' + LAYERS.map(function (l, i) {
      return '<li><span>' + l.name + '</span><i></i><em>0' + (i + 1) + '</em></li>'; }).join("") + '</ol>',
    '  </div>',
    LAYERS.map(function (l, i) {
      return '<div class="ts-card tsf-layer' + (i ? "" : " tsf-base") + '" style="--w:' + l.w + ';aspect-ratio:' + l.w + '/' + l.h + '" role="img" aria-label="' + l.name.replace("&amp;", "and") + '">' + l.pic + '</div>';
    }).join("\n"),
    '  <article class="ts-card tsf-ticket">',
    '    <p class="tsf-tk-head"><span>Patty Club</span><span>#014</span></p>',
    '    <h3>The Club Stack</h3>',
    '    <ul><li>Bun, toasted</li><li>Smash patty ×1</li><li>Cheddar</li><li>Pickles &amp; onion</li><li>Bun, sesame</li></ul>',
    '    <p class="tsf-tk-total"><span>Total</span><b>$11</b></p>',
    '    <p class="tsf-tk-foot">Ready in 6 min · pick-up counter 2</p>',
    '  </article>',
    '</section>',
    '<div class="tsf-end">' + img("end-pass", "The finished burger on the steel pass, under a rail of order tickets", 2200, 1244) + '<div><p>Stacked. Six minutes from now it’s yours.</p><a href="#">Order the Club Stack →</a></div></div>'
  ].join("\n");

  function startFood(host) {
    var root = host.querySelector("[data-ts]");
    function W(vw, vh) { return Math.min(680, vw * 0.8, vh * 0.86); }        // keep in sync with --tsf-w in variants.css
    var n = LAYERS.length;
    var stack = TiltStack.mount(root, {
      rotations: LAYERS.map(function (l) { return l.rot; }).concat([18]),
      restTilt: [0, 0, 0, 0, 0, 3],
      fromScale: 1.3, blurMax: 14, fadeTo: 0.16,
      offsets: function (i, vw, vh) {
        var w = W(vw, vh), narrow = vw < 1024;
        var x = narrow ? 0 : -Math.min(150, vw * 0.1), base = w * BURGER_H / 2 - (narrow ? 0.14 : 0.02) * vh;   // the burger sits in the middle
        if (i < n) return [x, base - (LAYERS[i].up + LAYERS[i].h / 2) * w];
        return narrow ? [0, base + 124] : [x + w / 2 + 175, -20];              // the ticket lands beside (or below) the burger
      }
    });
    global.stack = stack;
    return function () { stack.destroy(); };
  }

  /* ---------------- FASHION — patch the jacket ----------------
   * Positions are pixels of the jacket photo (875 × 1052); x, y = centre of the hole and of the patch that covers it.
   * The patches are cut from fabric photos and carry the light of the jacket folds they land on. */
  var JW = 875, JH = 1052;
  var MENDS = [
    { x: 84, y: 612, w: 138, h: 150, rot: -10, rest: 8, src: "patch-tartan", label: "Patch: elbow, tartan offcut" },
    { x: 609, y: 756, w: 206, h: 196, rot: 16, rest: 2, src: "patch-check", label: "Patch: torn pocket, houndstooth tweed" },
    { x: 602, y: 440, w: 146, h: 138, rot: -18, rest: -2, src: "patch-wool", label: "Patch: chest pocket, cream wool with sashiko stitches" },
    { x: 318, y: 972, w: 176, h: 100, rot: 20, rest: 1, src: "patch-cord", label: "Patch: frayed hem, ochre corduroy" },
    { x: 437, y: 540, w: 36, h: 37, rot: -60, rest: 0, src: "button", label: "The missing button, in terracotta" }
  ];
  var fashion = [
    '<div class="tsx-intro"><p class="tsx-kicker">Second Seam · repair desk</p><h1>One jacket,<br><em>four</em> offcuts.</h1><span>Scroll to patch it</span>' + img("jacket-worn", "A worn denim chore jacket with a hole in the elbow, a torn pocket and a missing button", 875, 1052) + '</div>',
    '<section class="ts ts--fashion" data-ts aria-label="Repairing a denim jacket">',
    '  <div class="ts-head tsx-table" aria-hidden="true">',
    '    <p class="tsx-word tsx-a">Worn,</p><p class="tsx-word tsx-b">not done.</p>',
    '    <p class="tsx-note">Ticket 2291 · denim chore jacket, 1998 · four tears, one button lost</p>',
         img("shears", "", 300, 617, "tsx-t1") + img("spool", "", 240, 379, "tsx-t2") + img("needle", "", 90, 519, "tsx-t3") + img("button-pearl", "", 150, 154, "tsx-t4") + img("button-mustard", "", 150, 154, "tsx-t5"),
    '  </div>',
    '  <div class="ts-card tsx-jacket">' + img("jacket-worn", "The jacket on the repair table", 875, 1052) + '</div>',
    MENDS.map(function (m) {
      return '<div class="ts-card tsx-patch" style="--w:' + m.w + ';aspect-ratio:' + m.w + '/' + m.h + '">' + img(m.src, m.label, m.w * 2, m.h * 2) + '</div>';
    }).join("\n"),
    '  <article class="ts-card tsx-tag">',
    '    <p class="tsx-tag-hole" aria-hidden="true"></p>',
    '    <p class="tsx-tag-k">Mended by Second Seam</p>',
    '    <h3>Owner no. 2</h3>',
    '    <dl><dt>Patches</dt><dd>4 offcuts</dd><dt>Hand time</dt><dd>2 h 40 min</dd><dt>Saved</dt><dd>1 jacket</dd></dl>',
    '  </article>',
    '</section>',
    '<div class="tsx-end"><p>Back on the rail, ready for its second life.</p><a href="#">Book a repair</a>',
    '  <div class="tsx-rail">' + img("g-camel-coat", "", 357, 648) + img("g-jumper", "", 420, 474) + img("g-rust-shirt", "", 420, 513) + img("jacket-repaired", "The mended jacket with its four patches and new button, among other second-hand pieces", 700, 842, "is-ours") + img("g-cord-blazer", "", 420, 489) + img("g-breton", "", 420, 499) + img("g-trench", "", 339, 650) + '</div>',
    '</div>'
  ].join("\n");

  function startFashion(host) {
    var root = host.querySelector("[data-ts]"), n = MENDS.length;
    function width(vw, vh) { return Math.min(700, vw * 0.84, vh * 0.7); }      // keep in sync with --tsx-jw in variants.css
    var stack = TiltStack.mount(root, {
      rotations: [-6].concat(MENDS.map(function (m) { return m.rot; })).concat([-14]),
      restTilt: [0].concat(MENDS.map(function (m) { return m.rest; })).concat([5]),
      fromScale: 1.18, fromY: 0.25, blurMax: 8, fadeTo: 0.55,
      offsets: function (i, vw, vh) {
        var w = width(vw, vh), s = w / JW, narrow = vw < 1024, up = narrow ? -0.07 * vh : 0;
        if (i === 0) return [0, up];
        if (i <= n) { var m = MENDS[i - 1]; return [(m.x - JW / 2) * s, up + (m.y - JH / 2) * s]; }
        // the tag hangs on the right sleeve; on a narrow screen it hangs from the hem, clear of the patches
        return narrow ? [w * 0.5 - 74, up + w * 0.6 + 66] : [w * 0.5 + 34, w * 0.27];
      }
    });
    global.stack = stack;
    return function () { stack.destroy(); };
  }

  global.TiltStackVariants = [
    { id: "original", label: "Original", concept: "Studio services: four cards land dead centre on one pile", business: "Studio — brand, film, space, growth",
      html: original, start: function (host) { var s = TiltStack.mount(host.querySelector("[data-ts]"), { rotations: [-5, 5, 0, -20] }); global.stack = s; return function () { s.destroy(); }; } },
    { id: "food", label: "Food", concept: "Build-a-burger: layers land one above the other, the menu board blurs, the order ticket lands last", business: "Patty Club — smash-burger delivery",
      html: food, start: startFood },
    { id: "fashion", label: "Fashion", concept: "Patch the jacket: a worn jacket lands, fabric patches settle on its holes, a button and a repair tag finish it", business: "Second Seam — circular resale & repair",
      html: fashion, start: startFashion }
  ];
})(window);
