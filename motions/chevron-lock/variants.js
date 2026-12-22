/*
 * Chevron Lock — concept variants. Same engine (the header logo leaves the header, falls with the scroll on
 * p³, docks into a gap in a title with a ×1.9 grow and a .5 s shake, the title halves react to the flight;
 * sticky cards below enter shifted 4·i rem and tilted 4·i deg and straighten), new forms:
 *   original  members club: the chevron locks into BEN▼FITS, notched folder cards stack
 *   food      drop the patty: the header logo is a smashed patty. The title is a burger standing upright, a
 *             top bun and a bottom bun; while the patty falls the bun opens its mouth, on landing it clamps
 *             shut and squishes. Below, the week's kitchen tickets slide onto a ticket rail one by one, tilted,
 *             and stack; the last one is your order (Patty Club)
 *   fashion   sew on the button: the header logo is a four-hole button. It falls into the seam between
 *             SECOND and SEAM, grows, and the thread runs through its holes in a cross stitch. Below, three
 *             full-width pieces of fabric (denim, herringbone, linen) with pinked edges are laid on the table,
 *             each with a sewn-in care label for a service: mend, alter, resell (Second Seam)
 *
 * window.ChevronLockVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  /* ---------------- ORIGINAL ---------------- */
  var original = [
    '<header class="demo-head"><nav><span>Story</span><span>Members</span><span>Perks</span></nav><nav><span>Join</span></nav></header>',
    '<div class="demo-intro"><h2>Kumo Club<br>brings makers<br>and people<br>together.</h2><p>A members\' club for people who collect small-batch craft. Scroll down: the logo in the header is about to move.</p></div>',
    '<div class="demo-logo-slot"><span class="cl-logo" data-cl-header-logo><svg viewBox="0 0 200 80" aria-label="Kumo Club"><polygon points="0,0 88,0 100,10 112,0 200,0 100,80" fill="currentColor"/></svg></span></div>',
    '<section class="cl" data-cl>',
    '  <div class="cl-title-outer">',
    '    <h2 class="cl-title" data-cl-title><span class="cl-left">BEN</span><span class="cl-comp" data-cl-comp><span class="cl-mid" aria-hidden="true">E</span></span><span class="cl-right">FITS</span></h2>',
    '    <p class="cl-sub">Members get</p>',
    '  </div>',
    '  <div class="cl-trigger" data-cl-trigger aria-hidden="true"></div>',
    '  <div class="cl-cards">',
    '    <article class="cl-card" data-cl-card><div class="cl-card-in"><img src="assets/b1.webp" alt="Mountain village at sunset"><div class="cl-text">',
    '      <div class="cl-num"><span>Perk 01</span><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="10" cy="10" r="8"/><rect x="2" y="22" width="16" height="16"/><path d="M30 2l8 8-8 8-8-8z"/><path d="M30 22l9 16H21z"/></svg></div>',
    '      <h3>Collect pieces<br>from the makers</h3><p>Every season we commission small runs from independent studios. Members get the first pick, before anything goes public.</p></div></div></article>',
    '    <article class="cl-card" data-cl-card><div class="cl-card-in"><img src="assets/b2.webp" alt="Glass house on a hillside"><div class="cl-text">',
    '      <div class="cl-num"><span>Perk 02</span><svg viewBox="0 0 40 40" fill="currentColor" aria-hidden="true"><path d="M2 34l18-10 18 10z"/><circle cx="33" cy="9" r="4"/></svg></div>',
    '      <h3>Stay where<br>the work is made</h3><p>Not a tour. A visit. Small groups, a few nights in the studios and homes behind the pieces.</p><ul><li>Two nights, all included</li><li>Bring a plus-one</li><li>A new route each season</li></ul></div></div></article>',
    '    <article class="cl-card" data-cl-card><div class="cl-card-in"><img src="assets/b3.webp" alt="Speaker on a stage in front of an audience"><div class="cl-text">',
    '      <div class="cl-num"><span>Perk 03</span><svg viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="4" width="32" height="32" rx="16"/></svg></div>',
    '      <h3>A seat at<br>every gathering</h3><p>Talks, tastings and late dinners in three cities. Your pass gets you in, and a friend too.</p></div></div></article>',
    '    <div class="cl-buffer" aria-hidden="true"></div>',
    '  </div>',
    '</section>',
    '<div class="demo-end"></div>'
  ].join("\n");

  /* ---------------- FOOD — drop the patty ---------------- */
  var PATTY = '<svg viewBox="0 0 200 64" aria-label="Patty Club"><path d="M8 30C4 14 30 6 100 6s96 8 92 24c4 10-2 22-14 26-30 8-126 8-156 0C10 52 4 40 8 30z" fill="#5a2f1d" stroke="#1d1410" stroke-width="5" stroke-linejoin="round"/>' +
    '<path d="M20 22c14-6 34-4 48-8M120 14c22 0 44 2 60 10M40 44c30 4 80 4 120 0" fill="none" stroke="#8a4a2b" stroke-width="7" stroke-linecap="round"/>' +
    '<path d="M2 40l16-2 4 14 12-10 10 16 10-14 14 14 8-14 14 12 8-14 12 14 10-14 14 12 6-14 14 10 6-12 12 4" fill="#f2b705" stroke="#1d1410" stroke-width="4" stroke-linejoin="round" class="clf-cheese"/></svg>';
  function ticket(no, day, title, lines, total, extra) {
    return '<article class="cl-card clf-ticket" data-cl-card><div class="clf-ticket-in">' +
      '<p class="clf-row"><span>#' + no + '</span><span>' + day + '</span></p><h3>' + title + '</h3>' +
      '<ul>' + lines.map(function (l) { return '<li><span>' + l[0] + '</span><span>' + l[1] + '</span></li>'; }).join("") + '</ul>' +
      '<p class="clf-row clf-total"><span>Total</span><span>' + total + '</span></p>' + (extra || "") + '</div></article>';
  }
  var food = [
    '<header class="clf-head"><b>Patty Club</b><nav><span>Menu</span><span>The club</span><span>Order</span></nav></header>',
    '<div class="clf-slot"><span class="cl-logo clf-logo" data-cl-header-logo>' + PATTY + '</span></div>',
    '<div class="clf-intro"><p>Smash-burger delivery · weekly club</p><h1>Every burger starts<br>with one drop.</h1><p class="clf-cue">Scroll. The patty up there is about to fall.</p></div>',
    '<section class="cl clf" data-cl>',
    '  <div class="cl-title-outer clf-title-outer">',
    '    <h2 class="cl-title clf-burger" data-cl-title>',
    '      <span class="cl-left clf-bun clf-bun--top"><i aria-hidden="true"></i>Patty</span>',
    '      <span class="cl-comp clf-comp" data-cl-comp><span class="cl-mid clf-wait" aria-hidden="true">patty goes here</span></span>',
    '      <span class="cl-right clf-bun clf-bun--bottom">Club</span>',
    '    </h2>',
    '    <p class="cl-sub clf-sub">This week on the rail</p>',
    '  </div>',
    '  <div class="cl-trigger" data-cl-trigger aria-hidden="true"></div>',
    '  <div class="clf-rail" aria-hidden="true"></div>',
    '  <div class="cl-cards clf-cards">',
    ticket("0141", "Mon drop", "The Double", [["2× smashed patty", "8.50"], ["American ×2", "1.50"], ["Club sauce", "0.50"]], "$10.50"),
    ticket("0142", "Wed drop", "Chili Crisp", [["1× smashed patty", "5.00"], ["Chili crisp mayo", "1.00"], ["Pickled shallots", "1.00"]], "$7.00"),
    ticket("0143", "Fri drop", "Fry Night", [["Crinkle fries", "3.50"], ["Mustard dip", "0.50"], ["Malt shake", "4.50"]], "$8.50"),
    ticket("0144", "Your order", "Join the club", [["3 drops a week", "incl."], ["Free delivery", "incl."], ["First week", "−50%"]], "$9 / week", '<a class="clf-cta" href="#join">Put me on the rail</a>'),
    '    <div class="cl-buffer" aria-hidden="true"></div>',
    '  </div>',
    '</section>',
    '<div class="clf-end"><p>Kitchen opens 17:00 · Delivery in 25 min</p></div>'
  ].join("\n");

  /* ---------------- FASHION — sew on the button ---------------- */
  // the four-hole button; on attach the thread (two strokes) is drawn through the holes
  var BUTTON = '<svg viewBox="0 0 120 120" aria-label="Second Seam"><circle cx="60" cy="60" r="54" fill="#b5532f" stroke="#1f1d1b" stroke-width="4"/>' +
    '<circle cx="60" cy="60" r="40" fill="none" stroke="#8f3f22" stroke-width="3"/>' +
    '<g fill="#e4dccd" stroke="#1f1d1b" stroke-width="2.5"><circle cx="46" cy="46" r="7"/><circle cx="74" cy="46" r="7"/><circle cx="46" cy="74" r="7"/><circle cx="74" cy="74" r="7"/></g>' +
    '<g class="cls-thread" fill="none" stroke="#1f1d1b" stroke-width="6" stroke-linecap="round"><path d="M46 46L74 74" pathLength="1"/><path d="M74 46L46 74" pathLength="1"/></g></svg>';
  function piece(cls, no, verb, h, p, label) {
    return '<article class="cl-card cls-piece ' + cls + '" data-cl-card><div class="cls-piece-in">' +
      '<p class="cls-no">' + no + '</p><h3><em>' + verb + '</em> ' + h + '</h3><p class="cls-text">' + p + '</p>' +
      '<div class="cls-label"><b>Second Seam</b>' + label + '</div></div></article>';
  }
  var fashion = [
    '<header class="cls-head"><b>Second Seam</b><nav><span>Shop</span><span>Mend</span><span>Sell to us</span></nav></header>',
    '<div class="cls-slot"><span class="cl-logo cls-logo" data-cl-header-logo>' + BUTTON + '</span></div>',
    '<div class="cls-intro"><h1>Clothes are<br><em>never finished.</em></h1><p>We buy, mend and resell. Scroll: the button in the header has a seam to go to.</p></div>',
    '<section class="cl cls" data-cl>',
    '  <div class="cl-title-outer cls-title-outer">',
    '    <h2 class="cl-title cls-seam" data-cl-title>',
    '      <span class="cl-left">Second</span>',
    '      <span class="cl-comp cls-comp" data-cl-comp><span class="cl-mid cls-hole" aria-hidden="true"></span></span>',
    '      <span class="cl-right">Seam</span>',
    '    </h2>',
    '    <p class="cl-sub cls-sub">Three things we do to a garment</p>',
    '  </div>',
    '  <div class="cl-trigger" data-cl-trigger aria-hidden="true"></div>',
    '  <div class="cl-cards">',
    piece("cls-denim", "01 · Denim, 14 oz", "We", "mend.", "Blown knees, split seams, lost buttons. Sashiko patches or invisible darns, your choice, back in a week.", "<span>100% cotton</span><span>Mended 3× · wash 30°</span>"),
    piece("cls-tweed", "02 · Herringbone wool", "We", "alter.", "Sleeves taken up, waists let out, hems dropped. A good coat should fit its next owner as well as its first.", "<span>Wool 80 / nylon 20</span><span>Altered · dry clean</span>"),
    piece("cls-linen", "03 · Washed linen", "We", "resell.", "Everything we fix goes back on the rail with its history on the tag. Bring us one piece, take store credit home.", "<span>100% linen</span><span>Owner no. 3 · line dry</span>"),
    '    <div class="cl-buffer" aria-hidden="true"></div>',
    '  </div>',
    '</section>',
    '<div class="cls-end"><a href="#book">Book a fitting</a></div>'
  ].join("\n");

  // pinked (zigzag) top edge for the fabric pieces, as a clip-path polygon
  function pinked(teeth, depth) {
    var pts = [];
    for (var i = 0; i <= teeth * 2; i++) pts.push((i / (teeth * 2) * 100).toFixed(3) + "% " + (i % 2 ? depth : "0px"));
    return "polygon(" + pts.join(",") + ",100% 100%,0 100%)";
  }

  function mountOn(host) {
    var c = ChevronLock.mount(host.querySelector("[data-cl]"));
    global.cl = c;
    return function () { c.destroy(); };
  }

  global.ChevronLockVariants = [
    { id: "original", label: "Original", concept: "Members club: the chevron locks into BEN▼FITS, notched folder cards stack", business: "Members club for craft collectors",
      html: original, start: mountOn },
    { id: "food", label: "Food", concept: "Drop the patty: the logo falls into an upright bun that opens, then clamps shut; the week's kitchen tickets slide onto a rail, your order last", business: "Patty Club — smash-burger delivery",
      html: food, start: function (host) {
        // the patty lands at the width of the bun: --cl-expand = bun width / header patty width
        var root = host.querySelector("[data-cl]"), bun = host.querySelector(".clf-bun--top"), logo = host.querySelector("[data-cl-header-logo]");
        function fit() { root.style.setProperty("--cl-expand", (bun.offsetWidth * 1.02 / Math.max(1, logo.offsetWidth)).toFixed(3)); }
        fit(); global.addEventListener("resize", fit);
        var stop = mountOn(host);
        return function () { stop(); global.removeEventListener("resize", fit); };
      } },
    { id: "fashion", label: "Fashion", concept: "Sew on the button: the logo falls into the seam of SECOND SEAM and is cross-stitched on; pinked fabric pieces with care labels are laid out, one per service", business: "Second Seam — circular resale & repair",
      html: fashion, start: function (host) {
        Array.prototype.forEach.call(host.querySelectorAll(".cls-piece"), function (p) { p.style.clipPath = pinked(48, "14px"); });
        return mountOn(host);
      } }
  ];
})(window);
