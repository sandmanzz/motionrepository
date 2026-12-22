/*
 * Hop Block — concept variants (demo only). Each variant brings its own markup into #stage and mounts the same
 * engine (HopBlock) on it. Same silk, different garment: the block still hops what passes and is shoved home by
 * what comes next, but what the block is, what the row carries, what a hop or a push means and how it ends change.
 */
(function (global) {
  "use strict";

  function toggle(name, label) {
    return '<span class="hb-switch">' + label + ': <button type="button" data-hb-toggle="' + name + '" role="switch" aria-checked="false" aria-label="' + label + '"><span>On</span><span>Off</span></button></span>';
  }
  function rules(list) {
    return list.map(function (g) {
      return g.x.map(function (x) { return '<i style="left:calc(var(--hb-u) * ' + x + ')"></i>'; }).join("") +
        (g.label ? '<b style="left:calc(var(--hb-u) * ' + (g.x[g.x.length - 1] + 6) + ')">' + g.label + '</b>' : "");
    }).join("");
  }

  /* ================= ORIGINAL — a type specimen that pushes back ================= */
  var original = [
    '<section class="hb" data-hb aria-label="Field — every block needs room">',
    '  <div class="hb-stage" data-hb-stage>',
    '    <header class="hb-head">',
    '      <span><span class="hb-in" data-hb-in><i class="hb-logo-mark"></i>FIELD</span></span>',
    '      <span class="hb-nav"><span class="hb-in" data-hb-in>Intro / Rules / Index</span></span>',
    '      <span><span class="hb-in" data-hb-in>' + toggle("grid", "Grid") + '</span></span>',
    '      <span><span class="hb-in" data-hb-in>' + toggle("crazy", "Crazy mode") + '</span></span>',
    '      <span class="hb-credit"><span class="hb-in" data-hb-in>Field Studio ©2026</span></span>',
    '      <i class="hb-rule" data-hb-progress></i>',
    '    </header>',
    '    <div class="hb-upper">',
    '      <div class="hb-rules" data-hb-drift="1" aria-hidden="true">' + rules([
           { x: [486] }, { x: [608], label: "Columns" }, { x: [836, 856, 866, 870], label: "Modules" },
           { x: [1174, 1204, 1209], label: "Baseline" }, { x: [1728, 1762, 1892, 1897, 1907, 1937], label: "Margins" },
           { x: [2317, 2790, 2804, 2884, 2904], label: "Rhythm" }, { x: [3420, 3426, 3436], label: "Golden section" }]) + '</div>',
    '      <p class="hb-lede" data-hb-drift="1"><span><span data-hb-in>Field is a small studio for grids and type.</span></span><span><span data-hb-in>This page shows how one block keeps its place.</span></span></p>',
    '      <div class="hb-cover" data-hb-cover></div>',
    '    </div>',
    '    <p class="hb-caption" data-hb-drift="1"><span class="hb-in" data-hb-in>4 rules of spacing</span></p>',
    '    <div class="hb-row">',
    '      <div class="hb-sweep" data-hb-sweep></div>',
    '      <div class="hb-mark" data-hb-mark aria-label="Field">Field</div>',
    '      <div class="hb-item" data-hb-item="hop">Every</div>',
    '      <div class="hb-item" data-hb-item="push">Block</div>',
    '      <div class="hb-item" data-hb-item="hop">Needs</div>',
    '      <div class="hb-item" data-hb-item="push" data-hb-stay>Room</div>',
    '      <div class="hb-block" data-hb-block></div>',
    '    </div>',
    '    <div class="hb-loader" data-hb-loader>Loading… <b data-hb-count>00</b></div>',
    '    <div class="hb-cols" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>',
    '  </div>',
    '</section>',
    '<div class="demo-end"><p>Every block needs room.</p></div>'
  ].join("\n");

  function startOriginal(host) {
    var hb = HopBlock.mount(host.querySelector("[data-hb]"));
    global.hb = hb;
    return function () { hb.destroy(); };
  }

  /* ================= FOOD — Patty Club "Hold the pickles" =================
   * The block is a takeaway box on the pass conveyor. What you said NO to rides in and the box backflips over it;
   * what you ADDED shoves the box back and drops into it. The order ticket ticks as it happens; the fries stay. */
  var BOX = '<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="3" fill="#c98f55"/><rect width="100" height="24" rx="3" fill="#b5793f"/>' +
    '<path d="M0 24h100" stroke="#7d4f23" stroke-width="1.6"/><path d="M40 24v7h20v-7" fill="#7d4f23"/><path d="M8 92h84" stroke="#b5793f" stroke-width="1.2" stroke-dasharray="3 3"/>' +
    '<circle cx="50" cy="61" r="21" fill="#d7261e"/><text x="50" y="68.5" text-anchor="middle" font-family="Archivo Black, sans-serif" font-size="19" fill="#fff3df">PC</text></svg>';
  var PICKLES = '<svg viewBox="0 0 260 120" aria-hidden="true"><g stroke="#3f5a14" stroke-width="3">' +
    [[60, 92], [130, 70], [200, 92], [95, 40], [165, 40]].map(function (p) {
      return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="44" ry="26" fill="#7ea33a"/><ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="30" ry="16" fill="#a9c45e" stroke="none"/>' +
        '<g fill="#e8efc6" stroke="none"><circle cx="' + (p[0] - 12) + '" cy="' + p[1] + '" r="3"/><circle cx="' + p[0] + '" cy="' + (p[1] - 6) + '" r="3"/><circle cx="' + (p[0] + 12) + '" cy="' + p[1] + '" r="3"/><circle cx="' + p[0] + '" cy="' + (p[1] + 6) + '" r="3"/></g>';
    }).join("") + '</g></svg>';
  var ONION = '<svg viewBox="0 0 300 120" aria-hidden="true"><g fill="none" stroke-linecap="round">' +
    [[70, 80, 46], [150, 62, 54], [230, 82, 44]].map(function (p) {
      return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + p[2] + '" ry="' + (p[2] * .7) + '" stroke="#e7d3f0" stroke-width="14"/><ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + p[2] + '" ry="' + (p[2] * .7) + '" stroke="#9a5ba8" stroke-width="3"/>' +
        '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + (p[2] * .55) + '" ry="' + (p[2] * .38) + '" stroke="#e7d3f0" stroke-width="9"/>';
    }).join("") + '</g></svg>';
  function slice(i) {
    return '<svg class="pcf-slice" data-hb-part viewBox="0 0 260 46" style="--i:' + i + '" aria-hidden="true"><path d="M8 8h244l-12 30H20z" fill="#f2b705" stroke="#c98a00" stroke-width="3"/>' +
      '<g fill="#fff3df" opacity=".75"><circle cx="' + (60 + i * 30) + '" cy="22" r="6"/><circle cx="' + (150 - i * 20) + '" cy="18" r="4"/><circle cx="' + (200 + i * 10) + '" cy="27" r="5"/></g></svg>';
  }
  var FRIES = '<svg viewBox="0 0 200 260" aria-hidden="true"><g fill="#f2b705" stroke="#c98a00" stroke-width="3">' +
    [[44, 30, -8], [68, 12, -3], [92, 4, 2], [116, 10, 5], [140, 26, 9], [80, 40, -5], [128, 44, 6]].map(function (f) {
      return '<rect x="' + f[0] + '" y="' + f[1] + '" width="18" height="130" rx="3" transform="rotate(' + f[2] + ' ' + (f[0] + 9) + ' 150)"/>';
    }).join("") + '</g><path d="M22 100h156l-22 160H44z" fill="#d7261e"/><path d="M22 100q78 40 156 0" fill="#b81d16"/>' +
    '<circle cx="100" cy="190" r="30" fill="#fff3df"/><text x="100" y="198" text-anchor="middle" font-family="Archivo Black, sans-serif" font-size="22" fill="#d7261e">PC</text></svg>';

  var food = [
    '<section class="hb pcf" data-hb aria-label="Patty Club — hold the pickles">',
    '  <div class="hb-stage" data-hb-stage>',
    '    <header class="hb-head">',
    '      <span><span class="hb-in" data-hb-in><i class="hb-logo-mark"></i>Patty Club</span></span>',
    '      <span class="hb-nav"><span class="hb-in" data-hb-in>Order #214 · Pickup 18:24</span></span>',
    '      <span class="hb-credit"><span class="hb-in" data-hb-in>Kitchen cam · live</span></span>',
    '      <i class="hb-rule" data-hb-progress></i>',
    '    </header>',
    '    <div class="hb-upper pcf-upper">',
    '      <div class="pcf-rail" aria-hidden="true"><div class="pcf-rail-track" data-hb-drift=".6">' +
           ["#209 · 2× single", "#210 · club box", "#211 · double, no bun", "#212 · shake ×3", "#213 · fries only", "#215 · double smash", "#216 · kids box", "#217 · 4× single"].map(function (t) { return '<span>' + t + '</span>'; }).join("") + '</div></div>',
    '      <div class="pcf-ticket" data-pcf-ticket><b>#214 · Double smash</b>',
    '        <p data-pcf-line="0">— No pickles</p><p data-pcf-line="1">+ Extra cheese</p><p data-pcf-line="2">— No onion</p><p data-pcf-line="3">+ Fries</p>',
    '        <em class="pcf-ready">Ready 18:24</em></div>',
    '      <p class="pcf-lede"><span data-hb-in>Hold the pickles.</span></p>',
    '      <div class="hb-cover" data-hb-cover></div>',
    '    </div>',
    '    <div class="pcf-belt" aria-hidden="true"><i data-hb-drift="1" data-hb-delay="0"></i></div>',
    '    <div class="hb-row">',
    '      <div class="hb-mark" data-hb-mark aria-label="Smash">Smash</div>',
    '      <div class="hb-item pcf-thing pcf-no" data-hb-item="hop" data-hb-box style="--w:260"><span class="pcf-tag">No pickles</span>' + PICKLES + '</div>',
    '      <div class="hb-item pcf-thing" data-hb-item="push" data-hb-box style="--w:260"><span class="pcf-tag" data-hb-part>+ Extra cheese</span><span class="pcf-stack">' + slice(0) + slice(1) + slice(2) + '</span></div>',
    '      <div class="hb-item pcf-thing pcf-no" data-hb-item="hop" data-hb-box style="--w:300"><span class="pcf-tag">No onion</span>' + ONION + '</div>',
    '      <div class="hb-item pcf-thing" data-hb-item="push" data-hb-stay data-hb-box style="--w:200"><span class="pcf-tag">+ Fries</span>' + FRIES + '</div>',
    '      <div class="hb-block pcf-box" data-hb-block>' + BOX + '</div>',
    '    </div>',
    '    <div class="hb-loader" data-hb-loader>Firing the grill… <b data-hb-count>00</b></div>',
    '  </div>',
    '</section>',
    '<div class="demo-end pcf-end"><p>Order #214 is on the pass.</p></div>'
  ].join("\n");

  function ticker(host, root, kinds) {
    var lines = [].slice.call(root.querySelectorAll("[data-" + kinds + "-line]"));
    var state = [];
    return function (d, tl) {
      var marks = [], els = [];
      tl.cycles.forEach(function (c) { marks.push(c.landEnd, c.pushEnd); els.push(c.hop.el, c.push && c.push.el); });
      lines.forEach(function (el, i) {
        var on = marks[i] != null && d >= marks[i];
        if (state[i] !== on) { state[i] = on; el.classList.toggle("is-done", on); if (els[i]) els[i].classList.toggle("is-done", on); }
      });
      var done = marks.length && d >= marks[marks.length - 1] + 120;
      if (state.done !== done) { state.done = done; root.classList.toggle("is-ready", done); }
    };
  }

  function startFood(host) {
    var root = host.querySelector("[data-hb]");
    var hb = HopBlock.mount(root, {
      hops: [
        { at: 1174, rise: 70, glide: 202, land: 302, rotUp: 180, rotDown: 180 },   // a takeaway box backflips
        { gap: 1100, rise: 50, glide: 332, land: 502, rotUp: 180, rotDown: 180 }
      ],
      fall: { dx: -40, dy: 340, rot: -12, start: 10, stagger: 80 },
      fling: { dx: -260, step: -60, dy: -170, rot: -160, speeds: [0.7, 0.55, 0.45, 0.35], fade: true },  // slices drop into the box
      intro: { rot: [180, 360, 720] },
      onFrame: ticker(host, root, "pcf")
    });
    global.hb = hb;
    return function () { hb.destroy(); };
  }

  /* ================= FASHION — Second Seam "Rail day" =================
   * Everything hangs from a rail. The block is our boxy tee on its hanger: fine pieces slide past and it is
   * LIFTED off the rail over them (a small lift and a swing, not a tumble); a piece that needs mending shoves
   * it along the rail and its repair tags fly off as the job is done. The last piece stays beside it: a pair. */
  var HOOK = '<path d="M50 0c6 0 8 7 3 10l-3 2v6" fill="none" stroke="#1f1d1b" stroke-width="2.4" stroke-linecap="round"/><path d="M50 18L16 32h68z" fill="none" stroke="#1f1d1b" stroke-width="2.4" stroke-linejoin="round"/>';
  var TEE = '<svg viewBox="0 0 100 100" aria-hidden="true">' + HOOK +
    '<path d="M18 32L4 44l7 13 9-5v46h60V52l9 5 7-13-14-12q-12 7-32 7t-32-7z" fill="#b5532f"/><path d="M40 32q10 6 20 0" fill="none" stroke="#8a3c20" stroke-width="2"/>' +
    '<rect x="44" y="40" width="12" height="7" fill="#e4dccd"/><path d="M20 90h60" stroke="#8a3c20" stroke-width="1.2" stroke-dasharray="2 2"/></svg>';
  var COAT = '<svg viewBox="0 0 120 200" aria-hidden="true"><g transform="translate(10 0)">' + HOOK + '</g>' +
    '<path d="M26 32L8 50l4 88 14 2 2-90 4 146h56l4-146 2 90 14-2 4-88-18-18q-14 8-34 8t-34-8z" fill="#1f1d1b"/>' +
    '<path d="M60 40v148" stroke="#4a4642" stroke-width="1.5"/><g fill="#6b655d"><circle cx="66" cy="70" r="2.5"/><circle cx="66" cy="100" r="2.5"/><circle cx="66" cy="130" r="2.5"/></g></svg>';
  var JEANS = '<svg viewBox="0 0 110 200" aria-hidden="true"><g transform="translate(5 0)">' + HOOK + '</g><path d="M20 32h70" stroke="#1f1d1b" stroke-width="4"/>' +
    '<path d="M24 34h62l6 160H62l-7-110-7 110H18z" fill="#3d5a80"/><path d="M24 46h62" stroke="#2b4160" stroke-width="2"/><path d="M55 46v30" stroke="#2b4160" stroke-width="1.5"/>' +
    '<g class="ssr-dmg"><ellipse cx="38" cy="130" rx="7" ry="5" fill="#e4dccd"/><path d="M70 186l10 4" stroke="#e4dccd" stroke-width="3"/></g></svg>';
  var DRESS = '<svg viewBox="0 0 110 200" aria-hidden="true"><g transform="translate(5 0)">' + HOOK + '</g>' +
    '<path d="M38 32l-4 30-14 120h70l-14-120-4-30q-8 6-17 6t-17-6z" fill="#cdbfa6"/><path d="M36 64q19 8 38 0" fill="none" stroke="#a8977a" stroke-width="2"/>' +
    '<path d="M30 150q25 8 50 0" fill="none" stroke="#a8977a" stroke-width="1.5" stroke-dasharray="3 3"/></svg>';
  var CARDI = '<svg viewBox="0 0 130 150" aria-hidden="true"><g transform="translate(15 0)">' + HOOK + '</g>' +
    '<path d="M32 32L10 48l2 92h16l2-80v84h70V60l2 80h16l2-92-22-16q-16 8-33 8t-33-8z" fill="#8f8a5e"/><path d="M65 40v108" stroke="#6f6a44" stroke-width="2"/>' +
    '<g fill="#b5532f"><ellipse cx="18" cy="100" rx="7" ry="10"/><ellipse cx="112" cy="100" rx="7" ry="10"/></g><g fill="#e4dccd"><circle cx="70" cy="62" r="2.5"/><circle cx="70" cy="84" r="2.5"/><circle cx="70" cy="106" r="2.5"/></g></svg>';
  function tag(text, x, y) {
    return '<span class="ssr-tag" data-hb-part style="left:' + x + '%;top:' + y + '%">' + text + '</span>';
  }

  var fashion = [
    '<section class="hb ssr" data-hb aria-label="Second Seam — rail day">',
    '  <div class="hb-stage" data-hb-stage>',
    '    <header class="hb-head">',
    '      <span><span class="hb-in" data-hb-in>Second Seam</span></span>',
    '      <span class="hb-nav"><span class="hb-in" data-hb-in>Repair rail · Friday</span></span>',
    '      <span class="hb-credit"><span class="hb-in" data-hb-in>Rack 3 of 5</span></span>',
    '      <i class="hb-rule" data-hb-progress></i>',
    '    </header>',
    '    <div class="ssr-rail" aria-hidden="true"><i></i></div>',
    '    <div class="hb-row">',
    '      <div class="hb-mark" data-hb-mark aria-label="Seam">Seam</div>',
    '      <div class="hb-item ssr-piece" data-hb-item="hop" data-hb-box style="--w:190">' + COAT + '<span class="ssr-check">checked ✓</span></div>',
    '      <div class="hb-item ssr-piece" data-hb-item="push" data-hb-box style="--w:180">' + JEANS.replace("<svg ", '<svg data-hb-part ') + tag("Hem", 62, 86) + tag("Knee", 18, 62) + tag("Button", 50, 24) + '</div>',
    '      <div class="hb-item ssr-piece" data-hb-item="hop" data-hb-box style="--w:180">' + DRESS + '<span class="ssr-check">checked ✓</span></div>',
    '      <div class="hb-item ssr-piece" data-hb-item="push" data-hb-stay data-hb-box style="--w:220">' + CARDI + '</div>',
    '      <div class="hb-block ssr-tee" data-hb-block>' + TEE + '</div>',
    '    </div>',
    '    <div class="ssr-copy"><h2><span data-hb-in>Rail day.</span></h2><p><span data-hb-in>Lift what is fine. Mend what is not.</span></p></div>',
    '    <ol class="ssr-ledger"><li data-ssr-line="0">Coat — checked</li><li data-ssr-line="1">Jeans — hem, knee, button</li><li data-ssr-line="2">Slip dress — checked</li><li data-ssr-line="3">Cardigan — elbow patches</li>',
    '      <li class="ssr-pair">Back on the shop floor: 4 pieces, 1 pair.</li></ol>',
    '    <div class="hb-loader" data-hb-loader>Sorting the rail… <b data-hb-count>00</b></div>',
    '  </div>',
    '</section>',
    '<div class="demo-end ssr-end"><p>Mended, pressed, back on the rail.</p></div>'
  ].join("\n");

  function startFashion(host) {
    var root = host.querySelector("[data-hb]");
    var hb = HopBlock.mount(root, {
      anchor: "top",
      lift: 70,                           // just over the next hook
      lead: 30,
      hops: [
        { at: 900, rise: 40, glide: 240, land: 300, rotUp: -9, rotDown: 9 },
        { gap: 1000, rise: 30, glide: 300, land: 420, rotUp: -9, rotDown: 9 }
      ],
      fall: { dx: -30, dy: 900, rot: 14, start: 10, stagger: 90 },
      fling: { dx: 380, step: 90, dy: -460, rot: 24, speeds: [0.35, 0.5, 0.4, 0.33], fade: true },   // the mended piece is lifted off the rail, its tags go first
      intro: { rot: [7, -5, 0], from: [380, 260], letterRise: -260, letterRot: 6 },
      onFrame: ticker(host, root, "ssr")
    });
    global.hb = hb;
    return function () { hb.destroy(); };
  }

  global.HopBlockVariants = [
    { id: "original", label: "Original", concept: "Type specimen: a black block hops the words that slide in and is shoved home by the next one, whose letters fly", business: "Field — grid & type studio",
      html: original, start: startOriginal },
    { id: "food", label: "Food", concept: "Hold the pickles: a takeaway box backflips over what you said no to, extras shove it back and drop in, the ticket ticks, the fries stay", business: "Patty Club — smash-burger delivery",
      html: food, start: startFood },
    { id: "fashion", label: "Fashion", concept: "Rail day: our tee on its hanger is lifted over fine pieces, a piece to mend shoves it along the rail and its repair tags fly off, the last one hangs beside it", business: "Second Seam — circular resale & repair",
      html: fashion, start: startFashion }
  ];
})(window);
