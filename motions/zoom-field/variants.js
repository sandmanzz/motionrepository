/*
 * Zoom Field — concept variants. Same engine (tiles laid out in a spiral from the centre in masonry columns,
 * floating in CSS 3D; wheel/pinch zooms, drag pans, every tile chases its target with lerp .05 and a 1–2
 * frame lag, intro fly-in from z −32, a giant wordmark on the z = 0 plane, a label that follows the cursor),
 * new forms:
 *   original  architecture portfolio: 40 project photos, click opens a project
 *   food      order from the wall: the plane is the whole menu, 40 product photos on printed card: square
 *             burgers, tall shakes, wide sides, little dips. Clicking a card puts it in your bag (a ×n mark
 *             lands on the card) and the bag in the masthead counts the order up to checkout (Patty Club)
 *   fashion   the archive by colour: 40 rescued garments sorted by hue, so the spiral from the centre is a
 *             colour wheel. Zoom is a loupe: far out every garment is a swatch of its own cloth (a palette),
 *             at rest the photographed garment, close in its hang tag with fibre, owner count, the repair and
 *             the price (Second Seam)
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

  /* The concepts start when their photos are decoded (or after a short limit), so no card flies in empty. */
  function whenReady(list, ms, go) {
    var alive = true, t = 0;
    var all = Promise.all(list.map(function (src) { var i = new Image(); i.src = src; return i.decode().catch(function () {}); }));
    Promise.race([all, new Promise(function (r) { t = setTimeout(r, ms); })]).then(function () { clearTimeout(t); if (alive) go(); });
    return function () { alive = false; clearTimeout(t); };
  }

  /* ---------------- FOOD — order from the wall ---------------- */
  // [picture (assets/f-*.webp), name, price, orientation, card stock, fit: "cover" = the photo fills the card]
  var FOOD_ITEMS = [
    ["double", "Double Smash", 10.5, "square", "paper"],
    ["strawberry", "Strawberry Shake", 4.5, "portrait", "paper", "cover"],
    ["fries-mayo", "Fries & Mayo", 5, "landscape", "paper", "cover"],
    ["honey", "Hot Honey", 9.5, "square", "mustard"],
    ["ketchup-dip", "Ketchup", 0.5, "square", "paper"],
    ["cola", "Cola", 3, "portrait", "ketchup"],
    ["chilli", "Chilli Fries", 5.5, "landscape", "sand"],
    ["garden", "Garden Smash", 9.5, "square", "paper"],
    ["cone", "Fries Cone", 3.5, "portrait", "mustard"],
    ["club-dip", "Club Sauce", 0.5, "square", "sand"],
    ["bacon", "Bacon Stack", 12, "square", "ketchup"],
    ["bite-pickle", "Pickle Spear", 1.5, "portrait", "paper"],
    ["club", "The Club", 11, "square", "paper", "cover"],
    ["tots", "Tater Tots", 3.5, "landscape", "paper"],
    ["choc", "Chocolate Shake", 5, "portrait", "sand"],
    ["chicken", "Crispy Chicken", 9.5, "square", "sand"],
    ["mustard-dip", "Mustard", 0.5, "square", "ketchup"],
    ["hot-sauce", "House Hot Sauce", 6, "portrait", "mustard"],
    ["rings", "Onion Rings", 4.5, "square", "paper"],
    ["single", "Single Smash", 7, "square", "sand"],
    ["skin-on", "Skin-on Fries", 3.5, "landscape", "paper", "cover"],
    ["lemonade", "Lemonade", 3, "portrait", "ketchup"],
    ["melt", "Patty Melt", 10, "square", "paper"],
    ["garlic-dip", "Garlic Aioli", 0.75, "square", "ink"],
    ["bite-cheese", "Cheese Stick", 2.5, "portrait", "sand"],
    ["slider", "Little Slider", 5.5, "square", "mustard"],
    ["griddle", "Extra Patty", 3, "landscape", "paper", "cover"],
    ["slaw", "Slaw", 3, "square", "paper"],
    ["vanilla", "Vanilla Shake", 4.5, "portrait", "paper", "cover"],
    ["honey-dip", "Hot Honey Dip", 0.75, "square", "sand"],
    ["pickle-honey", "Honey & Pickle", 9, "square", "paper"],
    ["bite-chicken", "Chicken Tender", 3, "portrait", "paper"],
    ["sharing", "Fries to Share", 6, "landscape", "mustard"],
    ["pickles", "Pickle Chips", 4, "square", "sand"],
    ["bite-fries", "Fat Chips", 3, "portrait", "ketchup"],
    ["cheese-double", "Double Cheese", 11, "square", "sand"],
    ["bbq-dip", "BBQ", 0.5, "square", "mustard"],
    ["bite-bun", "Toasted Bun", 1, "landscape", "paper"],
    ["bite-ring", "One Big Ring", 1, "square", "ketchup"],
    ["mayo", "House Mayo", 0.5, "square", "ink"]
  ].map(function (m) { return { src: "assets/f-" + m[0] + ".webp", title: m[1], price: m[2], orientation: m[3], stock: m[4], cover: m[5] === "cover" }; });
  function money(v) { return "$" + v.toFixed(2); }
  var food = [
    '<header class="zff-head"><b>Patty Club</b><span>The whole menu · drag around, scroll to zoom</span>',
    '<div class="zff-bag" data-zff-bag><span class="zff-bag-t">Your bag is empty. Click anything on the wall.</span><span class="zff-bag-n" data-zff-n>0</span><a href="#checkout" class="zff-bag-go" data-zff-total>Checkout</a></div></header>',
    '<div data-zf></div>'
  ].join("\n");
  function startFood(host) {
    var bag = {}, count = 0, total = 0, bagEl = host.querySelector("[data-zff-bag]"), nEl = host.querySelector("[data-zff-n]"), tEl = host.querySelector(".zff-bag-t"), go = host.querySelector("[data-zff-total]");
    var items = FOOD_ITEMS.map(function (m) { return { title: m.title + " · " + money(m.price), orientation: m.orientation, m: m }; }), f = null;
    var stop = whenReady(FOOD_ITEMS.map(function (m) { return m.src; }), 5000, function () {
      f = global.field = ZoomField.mount(host.querySelector("[data-zf]"), {
        items: items, word: "PATTY\u00a0CLUB", wordZ: -1.6, crisp: true,
        render: function (it, el) {
          var m = it.m;
          el.innerHTML = '<div class="zff-card zff-card--' + m.stock + (m.cover ? " zff-card--cover" : "") + '">' +
            '<div class="zff-pic"><img src="' + m.src + '" alt="" draggable="false"></div>' +
            '<p><b>' + m.title + '</b><span>' + money(m.price) + '</span></p><i class="zff-qty" aria-hidden="true"></i></div>';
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
    });
    return function () { stop(); if (f) f.destroy(); };
  }

  /* ---------------- FASHION — the archive by colour ---------------- */
  // sorted by hue, red to rose, so the spiral from the centre runs through the colour wheel
  // [picture (assets/g-*.webp, its cloth: assets/w-*.webp), name, orientation, fibre, year, owners, repair, price]
  var GARMENTS = [
    ["tartan-skirt", "Pleated tartan skirt", "square", "Wool 100%", 1984, 3, "pleats re-pressed", 95],
    ["tartan-shirt", "Tartan flannel shirt", "square", "Cotton 100%", 1996, 2, "collar turned", 60],
    ["scarf", "Fringed wool scarf", "portrait", "Lambswool 100%", 1991, 3, "fringe re-knotted", 45],
    ["tartan-folded", "Brushed tartan shirt", "landscape", "Wool 80 / nylon 20", 1988, 2, "cuffs replaced", 70],
    ["chore-remade", "Remade chore coat", "portrait", "Cotton 100%", 1979, 4, "elbows patched, re-dyed", 140],
    ["rust-shirt", "Rust overshirt", "square", "Cotton 100%", 2003, 2, "buttons replaced", 75],
    ["rust-cords", "Pleated cords", "portrait", "Cotton 100%", 1982, 3, "hem dropped", 80],
    ["rust-folded", "Rust linen shirt", "landscape", "Linen 100%", 2009, 2, "seams re-sewn", 65],
    ["bag", "Leather shoulder bag", "square", "Leather", 1986, 4, "strap re-stitched", 130],
    ["jumper-apricot", "Apricot cable knit", "square", "Wool 100%", 1990, 2, "darned at the cuff", 110],
    ["cord-shirt", "Needlecord shirt", "square", "Cotton 100%", 1978, 3, "seams re-sewn", 70],
    ["camel-coat", "Camel overcoat", "portrait", "Wool 80 / nylon 20", 1985, 3, "lining replaced", 180],
    ["trench", "Field trench", "portrait", "Cotton 100%", 1987, 4, "hem re-sewn", 140],
    ["cords-folded", "Ochre cords", "landscape", "Cotton 100%", 1994, 2, "zip replaced", 65],
    ["cord-blazer", "Corduroy blazer", "square", "Cotton 100%", 1981, 3, "lining replaced", 120],
    ["tee-mustard", "Mustard tee", "square", "Cotton 100%", 2011, 2, "re-dyed", 30],
    ["dress-butter", "Butter sundress", "portrait", "Linen 100%", 1998, 3, "straps shortened", 90],
    ["trousers-olive", "Olive wide trousers", "portrait", "Linen 100%", 2002, 2, "hem dropped", 85],
    ["shirt-moss", "Moss linen shirt", "portrait", "Linen 100%", 2006, 2, "re-dyed", 70],
    ["jumper-moss", "Moss fisherman knit", "square", "Wool 100%", 1983, 4, "elbow darned", 125],
    ["cardigan", "Sage cardigan", "square", "Lambswool 100%", 1992, 3, "buttons replaced", 95],
    ["cardigan-folded", "Sage lambswool knit", "landscape", "Lambswool 100%", 2004, 2, "darned at the cuff", 85],
    ["dress-fern", "Fern sundress", "portrait", "Linen 100%", 2001, 2, "re-dyed", 90],
    ["tee-bottle", "Bottle green tee", "square", "Cotton 100%", 2013, 2, "re-dyed", 30],
    ["trousers-sea", "Sea green trousers", "portrait", "Linen 100%", 1999, 3, "waist taken in", 85],
    ["jumper-lagoon", "Lagoon cable knit", "square", "Wool 100%", 1989, 3, "neck re-knitted", 115],
    ["shirt-petrol", "Petrol linen shirt", "portrait", "Linen 100%", 2008, 2, "pocket replaced", 70],
    ["oxford", "Oxford shirt", "square", "Cotton 100%", 1997, 3, "collar turned", 55],
    ["jeans", "Straight jeans", "portrait", "Cotton 100%", 1993, 4, "knee darned", 80],
    ["denim-skirt", "Button denim skirt", "square", "Cotton 100%", 1980, 3, "buttons replaced", 65],
    ["jeans-folded", "Dark rinse jeans", "landscape", "Cotton 100%", 2012, 2, "zip replaced", 75],
    ["chore-patched", "Patched chore coat", "portrait", "Cotton 100%", 1979, 3, "elbows patched", 135],
    ["tee-navy", "Navy tee", "square", "Cotton 100%", 2014, 2, "seams re-sewn", 30],
    ["chore-new", "Chore coat", "portrait", "Cotton 100%", 2010, 2, "buttons replaced", 120],
    ["dress-lilac", "Lilac sundress", "portrait", "Linen 100%", 1995, 3, "re-dyed", 90],
    ["jumper-violet", "Violet cable knit", "square", "Wool 100%", 1986, 3, "elbow darned", 115],
    ["tee-mauve", "Mauve tee", "landscape", "Cotton 100%", 2015, 2, "re-dyed", 30],
    ["cords-plum", "Plum cords", "portrait", "Cotton 100%", 1984, 3, "re-dyed", 80],
    ["tee-rose", "Rose tee", "square", "Cotton 100%", 2012, 2, "re-dyed", 30],
    ["slip", "Satin slip dress", "portrait", "Silk 100%", 1994, 3, "straps replaced", 150]
  ].map(function (g) { return { id: g[0], name: g[1], orientation: g[2], fibre: g[3], year: g[4], owners: g[5], fix: g[6], price: g[7] }; });
  var fashion = [
    '<header class="zfs-head"><b>Second Seam</b>',
    '<div class="zfs-scale" aria-hidden="true"><i data-zfs-mark></i><span>Palette</span><span>Garment</span><span>Hang tag</span></div>',
    '<span data-zfs-lod>The archive · zoom is a loupe</span></header>',
    '<div data-zf></div>'
  ].join("\n");
  function startFashion(host) {
    var root = host.querySelector("[data-zf]"), lod = host.querySelector("[data-zfs-lod]"), mark = host.querySelector("[data-zfs-mark]"), level = "";
    var items = GARMENTS.map(function (g) { return { title: g.name + " · " + g.year + " · owner no. " + (g.owners + 1), orientation: g.orientation, g: g }; }), f = null;
    function setLevel(z) {
      var l = z < -4 ? "far" : z > 2 ? "near" : "mid";
      mark.style.transform = "translateX(" + (z < 0 ? (z + 10) / 10 * 50 : 50 + z / 5 * 50).toFixed(1) + "%)";
      if (l === level) return; level = l;
      root.classList.remove("zfs--far", "zfs--mid", "zfs--near"); root.classList.add("zfs--" + l);
      lod.textContent = l === "far" ? "Palette · 40 garments by colour" : l === "near" ? "Hang tags · fibre, owners, repair" : "The archive · zoom is a loupe";
    }
    setLevel(0);
    var srcs = []; GARMENTS.forEach(function (g) { srcs.push("assets/g-" + g.id + ".webp", "assets/w-" + g.id + ".webp"); });
    var stop = whenReady(srcs, 5000, function () {
      f = global.field = ZoomField.mount(root, {
        items: items, word: "SECOND\u00a0SEAM", wordZ: -1.6, crisp: true,
        render: function (it, el) {
          var g = it.g;
          el.innerHTML = '<div class="zfs-tile">' +
            '<img class="zfs-garment" src="assets/g-' + g.id + '.webp" alt="" draggable="false">' +
            '<img class="zfs-swatch" src="assets/w-' + g.id + '.webp" alt="" draggable="false">' +
            '<div class="zfs-tag"><b>' + g.name + '</b><span>' + g.fibre + '</span><span>' + g.year + ' · ' + g.owners + ' owners</span><span>' + g.fix + '</span><em>£' + g.price + '</em></div></div>';
        },
        onZoom: setLevel
      });
    });
    return function () { stop(); if (f) f.destroy(); root.classList.remove("zfs--far", "zfs--mid", "zfs--near"); };
  }

  global.ZoomFieldVariants = [
    { id: "original", label: "Original", concept: "Architecture portfolio: 40 project photos spiral out from the centre in 3D; zoom, pan, click a project", business: "Architecture studio",
      html: original, start: startOriginal },
    { id: "food", label: "Food", concept: "Order from the wall: the plane is the whole menu, photographed; click a card and it lands in your bag, the bag counts up to checkout", business: "Patty Club — smash-burger delivery",
      html: food, start: startFood },
    { id: "fashion", label: "Fashion", concept: "The archive by colour: 40 garments sorted by hue spiral out like a colour wheel; zoom is a loupe from cloth swatch to garment to hang tag", business: "Second Seam — circular resale & repair",
      html: fashion, start: startFashion }
  ];
})(window);
