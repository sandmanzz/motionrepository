/*
 * Hop Block — concept variants (demo only). Each variant brings its own markup into #stage and mounts the same
 * engine (HopBlock) on it. Same silk, different garment: the block still hops what passes and is shoved home by
 * what comes next, but what the block is, what the row carries, what a hop or a push means and how it ends change.
 * Every picture is a photo cut-out in assets/; only type, rules and the paper of the tickets are drawn.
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
  function pic(n, w, h, cls, attr) { return '<img' + (cls ? ' class="' + cls + '"' : "") + (attr ? " " + attr : "") + ' src="assets/' + n + '.webp" width="' + w + '" height="' + h + '" alt="">'; }
  // the same slices, photographed from the side, laid on top of each other
  function pile(n, h, count) { var s = ""; for (var i = 0; i < count; i++) s += pic(n, 640, h, "pcf-layer"); return '<span class="pcf-pile">' + s + '</span>'; }

  var food = [
    '<section class="hb pcf" data-hb aria-label="Patty Club — hold the pickles">',
    '  <div class="hb-stage" data-hb-stage>',
    '    <header class="hb-head">',
    '      <span><span class="hb-in" data-hb-in><i class="hb-logo-mark"></i>Patty Club</span></span>',
    '      <span class="hb-nav"><span class="hb-in" data-hb-in>Order #214 · Pickup 18:24</span></span>',
    '      <span class="hb-credit"><span class="hb-in" data-hb-in>Kitchen cam · live</span></span>',
    '      <i class="hb-rule pcf-rail" data-hb-progress></i>',
    '    </header>',
    '    <div class="hb-upper pcf-upper">',
    '      <div class="pcf-slip"><div class="pcf-ticket"><b><span>#214 · Double smash</span><span class="pcf-ready">Ready 18:24</span></b>',
    '        <p data-pcf-line="0">— No pickles</p><p data-pcf-line="1">+ Extra cheese</p><p data-pcf-line="2">— No onion</p><p data-pcf-line="3">+ Fries</p></div></div>',
    '      <p class="pcf-lede"><span data-hb-in>Hold the pickles.</span></p>',
    '      <div class="hb-cover" data-hb-cover></div>',
    '    </div>',
    '    <div class="pcf-belt" aria-hidden="true"><i data-hb-drift="1" data-hb-delay="0"></i></div>',
    '    <div class="hb-row">',
    '      <i class="pcf-shade" data-pcf-shade aria-hidden="true"></i>',
    '      <div class="hb-mark" data-hb-mark aria-label="Smash">Smash</div>',
    '      <div class="hb-item pcf-thing pcf-no" data-hb-item="hop" data-hb-box style="--w:260"><span class="pcf-tag">No pickles</span>' + pile("layer-pickles", 109, 3) + '</div>',
    '      <div class="hb-item pcf-thing" data-hb-item="push" data-hb-box style="--w:260"><span class="pcf-tag" data-hb-part>+ Extra cheese</span><span class="pcf-pile">' + [0, 1, 2].map(function () { return pic("layer-cheese", 640, 117, "pcf-layer", "data-hb-part"); }).join("") + '</span></div>',
    '      <div class="hb-item pcf-thing pcf-no" data-hb-item="hop" data-hb-box style="--w:300"><span class="pcf-tag">No onion</span>' + pile("layer-onion", 109, 2) + '</div>',
    '      <div class="hb-item pcf-thing" data-hb-item="push" data-hb-stay data-hb-box style="--w:88"><span class="pcf-tag">+ Fries</span>' + pic("fries", 300, 632, "pcf-fries") + '</div>',
    '      <div class="hb-block pcf-box" data-hb-block>' + pic("box", 449, 327) + '</div>',
    '    </div>',
    '    <div class="hb-loader" data-hb-loader>Firing the grill… <b data-hb-count>00</b></div>',
    '  </div>',
    '</section>',
    '<div class="demo-end pcf-end"><img src="assets/pass.webp" width="2000" height="1131" alt="Four paper bags waiting under the heat lamps on the kitchen pass"><p>Order #214 is on the pass.</p></div>'
  ].join("\n");

  function ticker(root, kinds) {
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
    var root = host.querySelector("[data-hb]"), tick = ticker(root, "pcf"), shade = root.querySelector("[data-pcf-shade]");
    var hb = HopBlock.mount(root, {
      size: 214,                          // the box is wider than high; capRatio makes the letters as high as the box
      capRatio: 0.96,
      lift: Math.max(150, Math.min(204, innerHeight * 1024 / innerWidth - 308)),  /* lower on very wide screens, to stay under the headline */
      hops: [
        { at: 1174, rise: 70, glide: 202, land: 302, rotUp: 180, rotDown: 180 },   // a takeaway box backflips
        { gap: 1100, rise: 50, glide: 332, land: 502, rotUp: 180, rotDown: 180 }
      ],
      fall: { dx: -40, dy: 340, rot: -12, start: 10, stagger: 80 },
      fling: { dx: -260, step: -60, dy: -170, rot: -160, speeds: [0.7, 0.55, 0.45, 0.35], fade: true },  // slices drop into the box
      intro: { rot: [180, 360, 720] },
      // the shadow stays on the steel: it follows the box sideways and fades as the box goes up
      onFrame: function (d, tl, b) {
        tick(d, tl);
        shade.style.transform = "translate3d(calc(var(--hb-u) * " + b.x.toFixed(2) + "),0,0)";
        shade.style.opacity = String(1 + b.y / 250);
      }
    });
    global.hb = hb;
    return function () { hb.destroy(); };
  }

  /* ================= FASHION — Second Seam "Rail day" =================
   * Everything hangs from a rail. The block is our boxy tee on its hanger: fine pieces slide past and it is
   * LIFTED off the rail over them (a small lift and a swing, not a tumble); a piece that needs mending shoves
   * it along the rail and its repair tags fly off as the job is done. The last piece stays beside it: a pair. */
  // a real wooden hanger behind a real garment; the garment's picture has its shadow on the wall in it
  function hung(cloth) { return pic("hook", 135, 146, "ssr-hook") + '<span class="ssr-cloth">' + cloth + '</span>'; }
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
    '    </header>',
    '    <div class="ssr-rail" aria-hidden="true"><i data-hb-progress></i></div>',
    '    <div class="hb-row">',
    '      <div class="hb-mark" data-hb-mark aria-label="Seam">Seam</div>',
    '      <div class="hb-item ssr-piece" data-hb-item="hop" data-hb-box style="--w:140">' + hung(pic("coat", 465, 756)) + '<span class="ssr-tag ssr-check">Checked</span></div>',
    '      <div class="hb-item ssr-piece" data-hb-item="push" data-hb-box style="--w:206"><span data-hb-part class="ssr-lift">' + hung(pic("jacket-mended", 624, 721) + pic("jacket-worn", 624, 721, "ssr-worn")) + '</span>' + tag("Elbow", -6, 42) + tag("Pocket", 66, 66) + tag("Hem", 26, 96) + '</div>',
    '      <div class="hb-item ssr-piece" data-hb-item="hop" data-hb-box style="--w:130">' + hung(pic("dress", 419, 747)) + '<span class="ssr-tag ssr-check">Checked</span></div>',
    '      <div class="hb-item ssr-piece" data-hb-item="push" data-hb-stay data-hb-box style="--w:206">' + hung(pic("cardigan", 598, 700)) + '</div>',
    '      <div class="hb-block ssr-tee" data-hb-block>' + hung(pic("tee", 598, 626)) + '</div>',
    '    </div>',
    '    <div class="ssr-copy"><h2><span data-hb-in>Rail day.</span></h2><p><span data-hb-in>Lift what is fine. Mend what is not.</span></p></div>',
    '    <ol class="ssr-ledger"><li data-ssr-line="0">Coat — checked</li><li data-ssr-line="1">Denim jacket — elbow, pocket, hem</li><li data-ssr-line="2">Striped dress — checked</li><li data-ssr-line="3">Cardigan — new buttons</li>',
    '      <li class="ssr-pair">Back on the shop floor: 4 pieces, 1 pair.</li></ol>',
    '    <div class="hb-loader" data-hb-loader>Sorting the rail… <b data-hb-count>00</b></div>',
    '  </div>',
    '</section>',
    '<div class="demo-end ssr-end"><p>Mended, pressed,<br>back on the rail.</p><img src="assets/tailor.webp" width="624" height="832" alt="A tailor sewing a wool jacket by hand at his table"></div>'
  ].join("\n");

  function startFashion(host) {
    var root = host.querySelector("[data-hb]"), tick = ticker(root, "ssr"), worn = root.querySelector(".ssr-worn");
    var hb = HopBlock.mount(root, {
      anchor: "top",
      lift: 46,                           // just over the next hook
      lead: 30,
      hops: [
        { at: 900, rise: 40, glide: 240, land: 300, rotUp: -9, rotDown: 9 },
        { gap: 1000, rise: 30, glide: 300, land: 420, rotUp: -9, rotDown: 9 }
      ],
      fall: { dx: -30, dy: 900, rot: 14, start: 10, stagger: 90 },
      fling: { dx: 380, step: 90, dy: -460, rot: 24, speeds: [0.35, 0.5, 0.4, 0.33], fade: true },   // the mended piece is lifted off the rail, its tags go first
      intro: { rot: [7, -5, 0], from: [380, 260], letterRise: -400, letterRot: 6 },
      // the tears close while the jacket shoves the tee: the worn photo fades over the mended one
      onFrame: function (d, tl) {
        tick(d, tl);
        var c = tl.cycles[0];
        worn.style.opacity = String(1 - Math.min(1, Math.max(0, (d - c.landEnd) / Math.max(1, (c.pushEnd - c.landEnd) * .8))));
      }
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
