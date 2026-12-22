/*
 * Zoom Field — concept variants. Same engine (tiles laid out in a spiral from the centre in masonry columns,
 * floating in CSS 3D; wheel/pinch zooms, drag pans, every tile chases its target with lerp .05 and a 1–2
 * frame lag, intro fly-in from z −32, a giant wordmark on the z = 0 plane, a label that follows the cursor),
 * new forms:
 *   original  architecture portfolio: 40 project photos, click opens a project
 *   food      order from the wall: the plane is the whole menu, drawn in code: square burgers, tall shakes,
 *             wide sides, little dips. Clicking a card puts it in your bag (a ×n sticker lands on the card) and
 *             a fixed bag bar counts the order up to checkout (Patty Club)
 *   fashion   the archive by colour: 40 rescued garments sorted by hue, so the spiral from the centre is a
 *             colour wheel. Zoom is a loupe: far out every garment is just its colour swatch (a palette), at
 *             rest the drawn garment, close in its hang tag with fibre, owner count, the repair and the price
 *             (Second Seam)
 *
 * window.ZoomFieldVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  /* ---------------- ORIGINAL ---------------- */
  var SRC = [
    ["p01", "Altavilla", "landscape"], ["p09", "Lookbook 01", "portrait"], ["p15", "Arunika Station", "landscape"],
    ["p02", "Terraco Studio", "square"], ["p10", "Lookbook 02", "portrait"], ["p04", "Stride Lab", "square"],
    ["p16", "The Crest", "landscape"], ["p05", "Datafield", "landscape"], ["p11", "Lookbook 03", "portrait"],
    ["p06", "Haute Vallée", "landscape"], ["p17", "Tide", "square"], ["p07", "Lens Pavilion", "landscape"],
    ["p12", "Lookbook 04", "portrait"], ["p03", "Miko", "square"], ["p18", "Fable Cave", "landscape"],
    ["p08", "Keynote Hall", "landscape"], ["p13", "Lookbook 05", "portrait"], ["p19", "Thunder", "square"],
    ["p20", "Night Market", "landscape"], ["p14", "Lookbook 06", "portrait"]
  ];
  var original = [
    '<nav class="demo-nav"><a href="#">Projects</a><a href="#">Team</a><a href="#">Stories</a><a href="#">About</a><a href="#">Contact</a></nav>',
    '<div data-zf></div>',
    '<div class="demo-hint">Scroll / pinch to zoom · drag to pan</div>'
  ].join("\n");
  function startOriginal(host) {
    // 40 tiles: the list is repeated with a shifted order so duplicates aren't adjacent
    var items = SRC.concat(SRC.slice(7), SRC.slice(0, 7)).map(function (s) { return { src: "assets/" + s[0] + ".webp", title: s[1], orientation: s[2] }; });
    var f = ZoomField.mount(host.querySelector("[data-zf]"), { items: items, word: "STOCKMOTION" });
    global.field = f;
    return function () { f.destroy(); };
  }

  /* ---------------- FOOD — order from the wall ---------------- */
  var BURGER = '<svg viewBox="0 0 100 80"><path d="M10 40C10 12 90 12 90 40z" fill="#e9a94b" stroke="#1d1410" stroke-width="3"/><g fill="#fff3df"><ellipse cx="36" cy="26" rx="3" ry="1.6"/><ellipse cx="52" cy="22" rx="3" ry="1.6"/><ellipse cx="64" cy="30" rx="3" ry="1.6"/></g><path d="M6 44h88l-8 7-10-5-12 7-14-6-14 6-12-6-10 5z" fill="#f2b705" stroke="#1d1410" stroke-width="3" stroke-linejoin="round"/><rect x="8" y="48" width="84" height="12" rx="5" fill="#5a2f1d" stroke="#1d1410" stroke-width="3"/><rect x="10" y="62" width="80" height="12" rx="6" fill="#e9a94b" stroke="#1d1410" stroke-width="3"/></svg>';
  var SHAKE = '<svg viewBox="0 0 60 110"><path d="M38 4l-6 22" stroke="#d7261e" stroke-width="5" stroke-linecap="round"/><path d="M10 26c0-12 40-12 40 0z" fill="#fff3df" stroke="#1d1410" stroke-width="3"/><circle cx="30" cy="12" r="5" fill="#d7261e" stroke="#1d1410" stroke-width="2.5"/><path d="M8 28h44l-6 76H14z" fill="#f6d9c4" stroke="#1d1410" stroke-width="3" stroke-linejoin="round"/><path d="M12 52h36" stroke="#d7261e" stroke-width="6"/></svg>';
  var FRIES = '<svg viewBox="0 0 120 80"><g stroke="#1d1410" stroke-width="2.5" stroke-linecap="round"><path d="M34 40l-4-30M46 38l-1-34M58 38v-32M70 38l2-32M82 40l5-28" stroke="#f2b705" stroke-width="9"/></g><path d="M24 34h72l-8 44H32z" fill="#d7261e" stroke="#1d1410" stroke-width="3" stroke-linejoin="round"/><path d="M48 52c4 7 20 7 24 0" fill="none" stroke="#fff3df" stroke-width="4" stroke-linecap="round"/></svg>';
  var DIP = '<svg viewBox="0 0 80 80"><ellipse cx="40" cy="48" rx="30" ry="22" fill="#fffdf8" stroke="#1d1410" stroke-width="3"/><ellipse cx="40" cy="44" rx="24" ry="14" fill="currentColor" stroke="#1d1410" stroke-width="2.5"/><path d="M30 42c6-6 16-6 20 0" stroke="#fff" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/></svg>';
  var MENU = [];
  [["Double Smash", 10.5], ["Single Smash", 7], ["Chili Crisp", 9], ["Mushroom Melt", 9.5], ["The Club", 11], ["Onion Smash", 8.5], ["Hot Honey", 9.5], ["Patty Melt", 10], ["Bacon Jam", 10.5], ["Green Chile", 9], ["Kid Smash", 5.5], ["Triple Threat", 13]]
    .forEach(function (b, i) { MENU.push({ kind: "burger", title: b[0], price: b[1], orientation: "square", tone: ["#fff3df", "#f2b705", "#d7261e"][i % 3] }); });
  [["Malt Vanilla", 4.5], ["Strawberry", 4.5], ["Black Cocoa", 5], ["Banana Pud", 5], ["Cold Brew", 3.5], ["Root Beer", 3], ["Lemonade", 3], ["Cherry Cola", 3], ["Coffee Shake", 5], ["Mint Chip", 5]]
    .forEach(function (b, i) { MENU.push({ kind: "shake", title: b[0], price: b[1], orientation: "portrait", tone: ["#f6d9c4", "#fff3df", "#f3cfc6"][i % 3] }); });
  [["Crinkle Fries", 3.5], ["Cheese Fries", 5], ["Onion Rings", 4.5], ["Chili Fries", 5.5], ["Tots", 3.5], ["Slaw", 3], ["Pickle Chips", 4], ["Sweet Fries", 4]]
    .forEach(function (b, i) { MENU.push({ kind: "fries", title: b[0], price: b[1], orientation: "landscape", tone: ["#f2b705", "#fff3df"][i % 2] }); });
  [["Club Sauce", 0.5, "#f08a3c"], ["Mustard", 0.5, "#f2b705"], ["Ketchup", 0.5, "#d7261e"], ["Ranch", 0.5, "#fffdf8"], ["Hot Honey", 0.75, "#e9a94b"], ["Pickle Mayo", 0.75, "#c9dc7a"], ["Chili Oil", 0.75, "#b5321e"], ["Cheese Dip", 1, "#ffd23f"], ["BBQ", 0.5, "#5a2f1d"], ["Garlic Aioli", 0.75, "#fff3df"]]
    .forEach(function (b) { MENU.push({ kind: "dip", title: b[0], price: b[1], orientation: "square", sauce: b[2], tone: "#fffdf8" }); });
  // mix the kinds so neighbours in the spiral differ
  var FOOD_ITEMS = []; (function () { var k = { burger: [], shake: [], fries: [], dip: [] }; MENU.forEach(function (m) { k[m.kind].push(m); }); var order = ["burger", "shake", "fries", "burger", "dip", "shake"]; var i = 0; while (FOOD_ITEMS.length < MENU.length) { var q = k[order[i++ % order.length]]; if (q.length) FOOD_ITEMS.push(q.shift()); } })();
  function money(v) { return "$" + v.toFixed(2); }
  var food = [
    '<header class="zff-head"><b>Patty Club</b><span>The whole menu · drag around, scroll to zoom</span></header>',
    '<div data-zf></div>',
    '<div class="zff-bag" data-zff-bag><span class="zff-bag-n" data-zff-n>0</span><span class="zff-bag-t">Your bag is empty. Click anything on the wall.</span><a href="#checkout" class="zff-bag-go" data-zff-total>Checkout</a></div>'
  ].join("\n");
  function startFood(host) {
    var bag = {}, count = 0, total = 0, bagEl = host.querySelector("[data-zff-bag]"), nEl = host.querySelector("[data-zff-n]"), tEl = host.querySelector(".zff-bag-t"), go = host.querySelector("[data-zff-total]");
    var items = FOOD_ITEMS.map(function (m) { return { title: m.title + " · " + money(m.price), orientation: m.orientation, m: m }; });
    var f = ZoomField.mount(host.querySelector("[data-zf]"), {
      items: items, word: "PATTY\u00a0CLUB",
      render: function (it, el) {
        var m = it.m, pic = m.kind === "burger" ? BURGER : m.kind === "shake" ? SHAKE : m.kind === "fries" ? FRIES : DIP;
        el.innerHTML = '<div class="zff-card zff-card--' + m.kind + '" style="--tone:' + m.tone + ';--sauce:' + (m.sauce || "#d7261e") + '">' +
          '<div class="zff-pic">' + pic + '</div><p><b>' + m.title + '</b><span>' + money(m.price) + '</span></p><i class="zff-qty" aria-hidden="true"></i></div>';
      },
      onOpen: function (it, i) {
        var tile = host.querySelectorAll(".zf__tile")[i], q = (bag[i] = (bag[i] || 0) + 1);
        count++; total += it.m.price;
        tile.querySelector(".zff-qty").textContent = "×" + q;
        tile.classList.remove("is-added"); void tile.offsetWidth; tile.classList.add("is-added");
        nEl.textContent = count; tEl.textContent = it.m.title + " added";
        go.textContent = "Checkout · " + money(total);
        bagEl.classList.add("has-items"); bagEl.classList.remove("is-bump"); void bagEl.offsetWidth; bagEl.classList.add("is-bump");
      }
    });
    global.field = f;
    return function () { f.destroy(); };
  }

  /* ---------------- FASHION — the archive by colour ---------------- */
  var TYPES = {
    coat:     { o: "portrait",  d: "M34 6l-12 8-16 26 10 60h10l4-50v86h60V50l4 50h10l10-60-16-26-12-8-16 10z", extra: "M50 16v120M44 40h12" },
    dress:    { o: "portrait",  d: "M38 6h24l6 22-8 10 30 98H10l30-98-8-10z", extra: "M30 70h40" },
    trousers: { o: "portrait",  d: "M24 6h52l10 130H58l-8-90-8 90H14z", extra: "M24 18h52" },
    shirt:    { o: "square",    d: "M34 8l-18 8-14 26 14 6 6-8v52h56V40l6 8 14-6-14-26-18-8-16 10z", extra: "M50 18v74M40 30h6" },
    knit:     { o: "square",    d: "M32 10l-20 8-10 50 14 2 8-34v56h52V36l8 34 14-2-10-50-20-8c-4 8-32 8-36 0z", extra: "M24 86h52M14 64h10M76 64h10" },
    scarf:    { o: "landscape", d: "M4 20h112v22H4zM90 42h14v34H90z", extra: "M4 31h112M94 66v10M100 66v10" },
    bag:      { o: "landscape", d: "M20 30h80l8 46H12zM40 30c0-24 40-24 40 0", extra: "M12 50h96" }
  };
  var NAMES = { coat: ["Chore coat", "Wool overcoat", "Trench", "Field coat", "Duffle"], dress: ["Shift dress", "Slip dress", "Wrap dress", "Smock"], trousers: ["Pleated trousers", "Carpenter pants", "Cords", "Wide trousers"],
    shirt: ["Oxford shirt", "Work shirt", "Camp shirt", "Grandad shirt"], knit: ["Fisherman knit", "Lambswool crew", "Cardigan", "Mohair knit"], scarf: ["Silk scarf", "Wool scarf"], bag: ["Tote", "Satchel"] };
  var FIBRES = ["Wool 100%", "Cotton 100%", "Linen 100%", "Wool 80 / nylon 20", "Silk 100%", "Cotton 60 / linen 40"];
  var FIXES = ["elbow patched", "hem dropped", "buttons replaced", "re-dyed", "lining replaced", "seams re-sewn", "darned at the cuff", "zip replaced"];
  var GARMENTS = (function () {
    var keys = Object.keys(TYPES), out = [], seed = 7;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (var i = 0; i < 40; i++) {
      var t = keys[i % keys.length], hue = Math.round(i * 360 / 40 + rnd() * 6), sat = 22 + Math.round(rnd() * 26), lig = 34 + Math.round(rnd() * 26);
      out.push({ type: t, hue: hue, col: "hsl(" + hue + "," + sat + "%," + lig + "%)", name: NAMES[t][i % NAMES[t].length], fibre: FIBRES[i % FIBRES.length],
        owners: 2 + (i % 3), fix: FIXES[(i * 3) % FIXES.length], price: 30 + Math.round(rnd() * 22) * 5, year: 1978 + Math.round(rnd() * 40) });
    }
    return out.sort(function (a, b) { return a.hue - b.hue; });     // sorted by hue: the spiral from the centre becomes a colour wheel
  })();
  var fashion = [
    '<header class="zfs-head"><b>Second Seam</b><span data-zfs-lod>The archive · zoom is a loupe</span></header>',
    '<div data-zf></div>',
    '<div class="zfs-scale" aria-hidden="true"><span>Palette</span><i data-zfs-mark></i><span>Garment</span><span>Hang tag</span></div>'
  ].join("\n");
  function startFashion(host) {
    var root = host.querySelector("[data-zf]"), lod = host.querySelector("[data-zfs-lod]"), mark = host.querySelector("[data-zfs-mark]"), level = "";
    var items = GARMENTS.map(function (g) { return { title: g.name + " · " + g.year + " · owner no. " + (g.owners + 1), orientation: TYPES[g.type].o, g: g }; });
    function setLevel(z) {
      var l = z < -4 ? "far" : z > 2 ? "near" : "mid";
      mark.style.transform = "translateX(" + ((z + 10) / 15 * 100).toFixed(1) + "%)";
      if (l === level) return; level = l;
      root.classList.remove("zfs--far", "zfs--mid", "zfs--near"); root.classList.add("zfs--" + l);
      lod.textContent = l === "far" ? "Palette · 40 garments by colour" : l === "near" ? "Hang tags · fibre, owners, repair" : "The archive · zoom is a loupe";
    }
    var f = ZoomField.mount(root, {
      items: items, word: "SECOND\u00a0SEAM",
      render: function (it, el) {
        var g = it.g, T = TYPES[g.type], vb = T.o === "landscape" ? "0 0 120 96" : T.o === "portrait" ? "0 0 100 150" : "0 0 100 100";
        el.innerHTML = '<div class="zfs-tile" style="--c:' + g.col + '">' +
          '<span class="zfs-swatch"></span>' +
          '<svg class="zfs-garment" viewBox="' + vb + '" preserveAspectRatio="xMidYMid meet"><path d="' + T.d + '" fill="var(--c)" stroke="#1f1d1b" stroke-width="2" stroke-linejoin="round"/><path d="' + T.extra + '" fill="none" stroke="#1f1d1b" stroke-width="1.5" stroke-dasharray="3 3"/></svg>' +
          '<div class="zfs-tag"><b>' + g.name + '</b><span>' + g.fibre + '</span><span>' + g.year + ' · ' + g.owners + ' owners</span><span>' + g.fix + '</span><em>£' + g.price + '</em></div></div>';
      },
      onZoom: setLevel
    });
    setLevel(0);
    global.field = f;
    return function () { f.destroy(); root.classList.remove("zfs--far", "zfs--mid", "zfs--near"); };
  }

  global.ZoomFieldVariants = [
    { id: "original", label: "Original", concept: "Architecture portfolio: 40 project photos spiral out from the centre in 3D; zoom, pan, click a project", business: "Architecture studio",
      html: original, start: startOriginal },
    { id: "food", label: "Food", concept: "Order from the wall: the plane is the whole menu drawn in code; click a card and it lands in your bag, a bag bar counts up to checkout", business: "Patty Club — smash-burger delivery",
      html: food, start: startFood },
    { id: "fashion", label: "Fashion", concept: "The archive by colour: 40 garments sorted by hue spiral out like a colour wheel; zoom is a loupe from palette to garment to hang tag", business: "Second Seam — circular resale & repair",
      html: fashion, start: startFashion }
  ];
})(window);
