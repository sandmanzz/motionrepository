/*
 * Tilt Stack — concept variants. Same engine (things rise tilted and oversized, settle with back.out onto a
 * sticky pile over blurring background type), new forms:
 *   original  studio services: four equal cards land dead centre, one on top of the other
 *   food      build-a-burger: thin burger layers land one ABOVE the other (bun, patty, cheese, pickles, bun),
 *             the menu board behind blurs, and the stack ends with the order ticket landing beside it (Patty Club)
 *   fashion   patch the jacket: a worn denim jacket lands first, then fabric patches land scattered on its
 *             tears at their own resting tilt; it ends with a repair tag pinned to the hem (Second Seam)
 *
 * window.TiltStackVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  /* ---------------- ORIGINAL ---------------- */
  var original = [
    '<div class="demo-pad">Scroll down</div>',
    '<section class="ts" data-ts aria-label="Services">',
    '  <div class="ts-head">',
    '    <div class="ts-row"><p class="ts-word ts-w1">What</p></div>',
    '    <div class="ts-row">',
    '      <p class="ts-lede">Ideas only matter once they ship. We shape the thinking and build the thing, from first sketch to final frame.</p>',
    '      <p class="ts-word ts-w2">We</p>',
    '    </div>',
    '    <div class="ts-row"><p class="ts-word ts-w3">Do</p></div>',
    '  </div>',
    card("Brand &amp; Identity", "We find the core idea, then give it a name, a voice and a system.", ["Strategy", "Naming", "Systems"], "01"),
    card("Campaign &amp; Film", "We tell stories people feel first and remember later.", ["Concept", "Script", "Production"], "02"),
    card("Space &amp; Experience", "We turn rooms, stands and launches into moments you can walk through.", ["Events", "Retail", "Install"], "03"),
    card("Growth &amp; Ops", "We connect the creative work to the plan that keeps it running.", ["Planning", "Partners", "Scale"], "04"),
    '</section>',
    '<div class="demo-pad">End of section</div>'
  ].join("\n");
  function card(t, s, keys, n) {
    return '<article class="ts-card"><div><h3 class="ts-title">' + t + '</h3><p class="ts-sub">' + s + '</p></div>' +
      '<div class="ts-foot"><ul class="ts-keys"><li>' + keys.join("</li><li>") + '</li></ul><span class="ts-num">' + n + '</span></div></article>';
  }

  /* ---------------- FOOD — build-a-burger ----------------
   * Layers are drawn in a 520-wide unit space. `c` = layer centre measured UP from the burger's baseline. */
  var LAYERS = [
    { name: "Bottom bun", h: 92, c: 46, rot: -16, svg:
      '<path d="M18 8h484q14 0 11 22-10 58-253 60Q17 88 7 30 4 8 18 8z" fill="#d98a3d"/><path d="M22 10h476q10 0 9 10H13q-1-10 9-10z" fill="#f3c27d"/><path d="M40 40q220 34 440 0" stroke="#b96c28" stroke-width="5" fill="none" opacity=".5" stroke-linecap="round"/>' },
    { name: "Smash patty", h: 82, c: 112, rot: 12, svg:
      '<path d="M14 40q-6-26 30-30 20-8 44-2 22-8 46 0 26-8 52 0 30-8 58 0 28-6 54 2 26-8 52 0 28-4 44 4 30 6 24 30 6 26-24 32-22 10-50 4-26 8-52 0-30 8-58 0-28 6-54-2-26 6-52 0-30 6-50-2-36-2-30-24 8-6 2-10z" fill="#5b2c19"/><path d="M40 30q60-12 120 2M200 26q70-10 140 4M370 30q50-8 100 4M60 52q80 10 160 0M260 56q90 8 190-4" stroke="#8a4a29" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="120" cy="44" r="3" fill="#2b130a"/><circle cx="300" cy="40" r="3" fill="#2b130a"/><circle cx="420" cy="48" r="3" fill="#2b130a"/>' },
    { name: "Cheddar", h: 58, c: 144, rot: -9, svg:
      '<path d="M8 6h504v14l-30 4 10 30-34-26-70 2 16 22-40-22-120 0 4 28-30-28-90 2 14 18-38-18-60 0z" fill="#f2b705"/><path d="M8 6h504v6H8z" fill="#ffd54a"/>' },
    { name: "Pickles &amp; onion", h: 46, c: 170, rot: 15, svg:
      '<g fill="#7da34a" stroke="#4e6f25" stroke-width="4"><ellipse cx="110" cy="24" rx="54" ry="15"/><ellipse cx="250" cy="20" rx="56" ry="15"/><ellipse cx="392" cy="25" rx="54" ry="15"/></g><g fill="#c4dc86"><circle cx="96" cy="22" r="3"/><circle cx="124" cy="26" r="3"/><circle cx="236" cy="18" r="3"/><circle cx="266" cy="22" r="3"/><circle cx="380" cy="24" r="3"/><circle cx="406" cy="27" r="3"/></g><path d="M30 34q60 14 130 0M300 36q80 12 190-2" stroke="#fff3df" stroke-width="7" fill="none" stroke-linecap="round"/>' },
    { name: "Top bun", h: 140, c: 236, rot: -22, svg:
      '<path d="M10 132q-6-118 250-124 256 6 250 124z" fill="#e08a32"/><path d="M40 84q40-64 220-68" stroke="#f6c27e" stroke-width="14" fill="none" stroke-linecap="round" opacity=".8"/><g fill="#fff3df"><ellipse cx="150" cy="52" rx="9" ry="5" transform="rotate(-20 150 52)"/><ellipse cx="220" cy="36" rx="9" ry="5" transform="rotate(10 220 36)"/><ellipse cx="300" cy="40" rx="9" ry="5" transform="rotate(-8 300 40)"/><ellipse cx="370" cy="62" rx="9" ry="5" transform="rotate(24 370 62)"/><ellipse cx="110" cy="88" rx="9" ry="5" transform="rotate(-30 110 88)"/><ellipse cx="260" cy="76" rx="9" ry="5" transform="rotate(4 260 76)"/><ellipse cx="410" cy="100" rx="9" ry="5" transform="rotate(30 410 100)"/><ellipse cx="190" cy="104" rx="9" ry="5" transform="rotate(-6 190 104)"/><ellipse cx="330" cy="104" rx="9" ry="5" transform="rotate(14 330 104)"/></g>' }
  ];
  var food = [
    '<div class="tsf-intro"><b>Patty Club</b><p>Build the Club Stack</p><span>Scroll to stack it ↓</span></div>',
    '<section class="ts ts--food" data-ts aria-label="Build your burger">',
    '  <div class="ts-head tsf-board" aria-hidden="true">',
    '    <p class="tsf-board-title">Today’s stack</p>',
    '    <ol class="tsf-menu">' + LAYERS.map(function (l, i) {
      return '<li><span>' + l.name + '</span><i></i><em>0' + (i + 1) + '</em></li>'; }).join("") + '</ol>',
    '  </div>',
    LAYERS.map(function (l) {
      return '<div class="ts-card tsf-layer" style="aspect-ratio:520/' + l.h + '" role="img" aria-label="' + l.name.replace("&amp;", "and") + '">' +
        '<svg viewBox="0 0 520 ' + l.h + '" aria-hidden="true">' + l.svg + '</svg></div>';
    }).join("\n"),
    '  <article class="ts-card tsf-ticket">',
    '    <p class="tsf-tk-head"><span>Patty Club</span><span>#014</span></p>',
    '    <h3>The Club Stack</h3>',
    '    <ul><li>Bun, toasted</li><li>Smash patty ×1</li><li>Cheddar</li><li>Pickles &amp; onion</li><li>Bun, sesame</li></ul>',
    '    <p class="tsf-tk-total"><span>Total</span><b>$11</b></p>',
    '    <p class="tsf-tk-foot">Ready in 6 min · pick-up counter 2</p>',
    '  </article>',
    '</section>',
    '<div class="tsf-end"><p>Stacked. Your ticket is on the rail.</p><a href="#">Order the Club Stack →</a></div>'
  ].join("\n");

  function startFood(host) {
    var root = host.querySelector("[data-ts]");
    function W(vw) { return Math.min(520, vw * 0.78); }
    var n = LAYERS.length;
    var stack = TiltStack.mount(root, {
      rotations: LAYERS.map(function (l) { return l.rot; }).concat([18]),
      restTilt: [0, 0, 0, 0, 0, 5],
      fromScale: 1.3, blurMax: 10, fadeTo: 0.35,
      offsets: function (i, vw, vh) {
        var s = W(vw) / 520, narrow = vw < 1024, lift = narrow ? -0.12 * vh : 0, base = 150 * s + lift;
        if (i < n) return [0, base - LAYERS[i].c * s];
        return narrow ? [0, base + 130] : [W(vw) / 2 + 170, -20];         // the ticket lands beside (or below) the burger
      }
    });
    global.stack = stack;
    return function () { stack.destroy(); };
  }

  /* ---------------- FASHION — patch the jacket ----------------
   * Jacket drawn in a 560 × 600 space; tears (and the patches that cover them) sit at these points. */
  var TEARS = [
    { x: 72, y: 392, w: 112, rot: -10, rest: -7, fabric: "tartan", label: "Left elbow · tartan offcut" },
    { x: 350, y: 318, w: 96, rot: 14, rest: 6, fabric: "cord", label: "Front panel · ochre corduroy" },
    { x: 205, y: 468, w: 104, rot: -18, rest: -3, fabric: "linen", label: "Lower front · sashiko linen" },
    { x: 474, y: 214, w: 84, rot: 20, rest: 11, fabric: "check", label: "Right shoulder · charcoal check" }
  ];
  function jacketSvg() {
    var tears = TEARS.map(function (t) {
      var r = t.w * 0.32;
      return '<g transform="translate(' + t.x + ' ' + t.y + ')"><ellipse rx="' + r + '" ry="' + (r * .62) + '" fill="#c9d4e2"/>' +
        '<path d="M' + (-r) + ' 0q' + r * .5 + ' -' + r * .3 + ' ' + r * 2 + ' 0M' + (-r * .8) + ' ' + r * .25 + 'q' + r * .8 + ' -' + r * .2 + ' ' + r * 1.6 + ' 0" stroke="#f4f1ea" stroke-width="2" fill="none"/>' +
        '<ellipse rx="' + r * .55 + '" ry="' + r * .28 + '" fill="#1f1d1b" opacity=".55"/></g>';
    }).join("");
    return '<svg viewBox="0 0 560 600" aria-hidden="true">' +
      '<g stroke="#26405e" stroke-width="3" stroke-linejoin="round">' +
      '<path d="M150 88 40 140 18 500l84 20 40-282z" fill="#46658c"/><path d="M410 88l110 52 22 360-84 20-40-282z" fill="#46658c"/>' +
      '<path d="M150 80l80-20 50 30 50-30 80 20 10 160 10 330H130l10-330z" fill="#4f6f98"/>' +
      '<path d="M130 538h300v32H130z" fill="#3b5779"/><path d="M18 470l84 18-4 32-84-20zM542 470l-84 18 4 32 84-20z" fill="#3b5779"/>' +
      '<path d="M230 60l50 30-30 82-52-92zM330 60l-50 30 30 82 52-92z" fill="#5d7ea8"/>' +
      '<path d="M172 196h84v58h-84zM304 196h84v58h-84z" fill="#46658c"/><path d="M172 196h84v20l-42 12-42-12zM304 196h84v20l-42 12-42-12z" fill="#5d7ea8"/>' +
      '</g>' +
      '<g stroke="#d9a35b" stroke-width="2" stroke-dasharray="6 5" fill="none"><path d="M280 96v438M140 248l-8 290M420 248l8 290M178 222h72M310 222h72M136 548h288"/></g>' +
      '<g fill="#d9a35b">' + [160, 236, 312, 388, 464].map(function (y) { return '<circle cx="280" cy="' + y + '" r="7"/>'; }).join("") + '</g>' +
      tears + '</svg>';
  }
  var FABRICS = {
    tartan: '<rect width="100" height="100" fill="#b5532f"/><g fill="#1f1d1b" opacity=".55"><rect x="18" width="14" height="100"/><rect x="62" width="14" height="100"/><rect y="18" width="100" height="14"/><rect y="62" width="100" height="14"/></g><g fill="#e4dccd" opacity=".7"><rect x="45" width="3" height="100"/><rect y="45" width="100" height="3"/></g>',
    cord: '<rect width="100" height="100" fill="#c8922f"/>' + Array.apply(null, Array(12)).map(function (_, i) { return '<rect x="' + (i * 8.5 + 2) + '" width="4" height="100" fill="#a8741d"/>'; }).join(""),
    linen: '<rect width="100" height="100" fill="#e4dccd"/><g stroke="#1f1d1b" stroke-width="2.4" stroke-linecap="round" opacity=".8">' +
      [20, 40, 60, 80].map(function (v) { return '<path d="M' + v + ' 10v8M' + v + ' 28v8M' + v + ' 46v8M' + v + ' 64v8M' + v + ' 82v8M10 ' + v + 'h8M28 ' + v + 'h8M46 ' + v + 'h8M64 ' + v + 'h8M82 ' + v + 'h8"/>'; }).join("") + '</g>',
    check: '<rect width="100" height="100" fill="#e4dccd"/>' + Array.apply(null, Array(25)).map(function (_, i) {
      var x = (i % 5) * 20, y = Math.floor(i / 5) * 20; return (i + Math.floor(i / 5)) % 2 ? "" : '<rect x="' + x + '" y="' + y + '" width="20" height="20" fill="#1f1d1b"/>'; }).join("")
  };
  function patchSvg(f) {
    return '<svg viewBox="-6 -6 112 112" aria-hidden="true"><path d="M2 4 98 0l2 96-96 4z" fill="#1f1d1b" opacity=".25" transform="translate(3 4)"/>' +
      '<clipPath id="tsx-c-' + f + '"><path d="M2 4 98 0l2 96-96 4z"/></clipPath><g clip-path="url(#tsx-c-' + f + ')">' + FABRICS[f] + '</g>' +
      '<path d="M8 10 92 7l2 83-84 4z" fill="none" stroke="#f4f1ea" stroke-width="2.4" stroke-dasharray="7 6"/></svg>';
  }
  var fashion = [
    '<div class="tsx-intro"><p class="tsx-kicker">Second Seam · repair desk</p><h1>One jacket,<br><em>four</em> offcuts.</h1><span>Scroll to patch it</span></div>',
    '<section class="ts ts--fashion" data-ts aria-label="Repairing a denim jacket">',
    '  <div class="ts-head tsx-mat" aria-hidden="true">',
    '    <p class="tsx-word tsx-a">Worn,</p><p class="tsx-word tsx-b">not done.</p>',
    '    <p class="tsx-note">Ticket 2291 · denim trucker, 1998 · four tears, both elbows thin</p>',
    '  </div>',
    '  <div class="ts-card tsx-jacket" role="img" aria-label="Worn denim jacket with four tears">' + jacketSvg() + '</div>',
    TEARS.map(function (t) {
      return '<div class="ts-card tsx-patch" style="--w:' + t.w + '" role="img" aria-label="Patch: ' + t.label + '">' + patchSvg(t.fabric) + '</div>';
    }).join("\n"),
    '  <article class="ts-card tsx-tag">',
    '    <p class="tsx-tag-hole" aria-hidden="true"></p>',
    '    <p class="tsx-tag-k">Mended by Second Seam</p>',
    '    <h3>Owner no. 2</h3>',
    '    <dl><dt>Patches</dt><dd>4 offcuts</dd><dt>Hand time</dt><dd>2 h 40 min</dd><dt>Saved</dt><dd>1 jacket</dd></dl>',
    '  </article>',
    '</section>',
    '<div class="tsx-end"><p>Back on the rail, ready for its second life.</p><a href="#">Book a repair</a></div>'
  ].join("\n");

  function startFashion(host) {
    var root = host.querySelector("[data-ts]");
    function JW(vw, vh) { return Math.min(560, vw * 0.84, vh * 0.728); }   // keep in sync with --tsx-jw in variants.css
    var stack = TiltStack.mount(root, {
      rotations: [-6].concat(TEARS.map(function (t) { return t.rot; })).concat([-14]),
      restTilt: [0].concat(TEARS.map(function (t) { return t.rest; })).concat([8]),
      fromScale: 1.18, fromY: 0.25, blurMax: 8, fadeTo: 0.6,
      offsets: function (i, vw, vh) {
        var w = JW(vw, vh), s = w / 560;
        if (i === 0) return [0, 0];
        if (i <= TEARS.length) { var t = TEARS[i - 1]; return [(t.x - 280) * s, (t.y - 300) * s]; }
        return [Math.min(w * 0.36, vw / 2 - 95), w * 0.44];                  // tag pinned to the hem, bottom right, kept on screen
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
    { id: "fashion", label: "Fashion", concept: "Patch the jacket: a worn jacket lands, patches settle on its tears, a repair tag pins to the hem", business: "Second Seam — circular resale & repair",
      html: fashion, start: startFashion }
  ];
})(window);
