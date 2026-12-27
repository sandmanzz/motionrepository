/*
 * Chevron Lock — concept variants. Same engine (the header logo leaves the header, falls with the scroll on
 * p³, docks into a gap in a title with a ×1.9 grow and a .5 s shake, the title halves react to the flight;
 * sticky cards below enter shifted 4·i rem and tilted 4·i deg and straighten), new forms:
 *   original  members club: the chevron locks into BEN▼FITS, notched folder cards stack
 *   food      drop the patty: the header logo is a photographed patty. The title is a burger standing upright,
 *             bun and fillings on both sides of a gap; while the patty falls the bun opens its mouth, on landing it clamps
 *             shut and squishes. Below, the week's kitchen tickets slide onto a ticket rail one by one, tilted,
 *             and stack; the last one is your order (Patty Club)
 *   fashion   sew on the button: the header logo is a four-hole button. It falls into the seam between
 *             SECOND and SEAM, grows, and the thread runs through its holes in a cross stitch. Below, three
 *             full-width pieces of real fabric (darned denim, houndstooth, linen) with pinked edges are laid on the
 *             table, each with a sewn-on label for a service and its tool: mend, alter, resell (Second Seam)
 *
 * Every picture is a photo cut-out in assets/; only the thread, the seam and the small icons are drawn.
 *
 * window.ChevronLockVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  /* ---------------- ORIGINAL ---------------- */
  var original = [
    '<header class="demo-head"><nav><span>Story</span><span>Members</span><span>Perks</span></nav><nav><span>Join</span></nav></header>',
    '<div class="demo-intro"><h2>Kumo Club<br>brings makers<br>and people<br>together.</h2><div><p>A members\' club for people who collect small-batch craft. Scroll down: the logo in the header is about to move.</p><img src="assets/makers.webp" width="1500" height="848" alt="A ceramist sitting among her painted vases in the studio"></div></div>',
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
    '<div class="demo-end"><h2>Three perks,<br>one club.</h2><a href="#join">Join Kumo Club</a></div>'
  ].join("\n");

  /* ---------------- FOOD — drop the patty ---------------- */
  function img(n, w, h, alt, cls) { return '<img' + (cls ? ' class="' + cls + '"' : "") + ' src="assets/' + n + '.webp" width="' + w + '" height="' + h + '" alt="' + (alt || "") + '">'; }
  var PATTY = img("layer-patty-cheese", 900, 201, "Patty Club");
  function ticket(no, day, title, pic, lines, total, extra) {
    return '<article class="cl-card clf-ticket" data-cl-card><div class="clf-ticket-in"><div class="clf-pic">' + pic + '</div><div class="clf-lines">' +
      '<p class="clf-row"><span>#' + no + '</span><span>' + day + '</span></p><h3>' + title + '</h3>' +
      '<ul>' + lines.map(function (l) { return '<li><span>' + l[0] + '</span><span>' + l[1] + '</span></li>'; }).join("") + '</ul>' +
      '<p class="clf-row clf-total"><span>Total</span><span>' + total + '</span></p>' + (extra || "") + '</div></div></article>';
  }
  var food = [
    '<header class="clf-head"><b>Patty Club</b><nav><span>Menu</span><span>The club</span><span>Order</span></nav></header>',
    '<div class="clf-slot"><span class="cl-logo clf-logo" data-cl-header-logo>' + PATTY + '</span></div>',
    '<div class="clf-intro"><div><p>Smash-burger delivery · weekly club</p><h1>Every burger starts with one drop.</h1><p class="clf-cue">Scroll. The patty up there is about to fall.</p></div>' + img("griddle", 600, 515, "A cheese-topped patty steaming on the griddle") + '</div>',
    '<section class="cl clf" data-cl>',
    '  <div class="cl-title-outer clf-title-outer">',
    '    <h2 class="cl-title clf-burger" data-cl-title>',
    '      <span class="cl-left clf-half clf-half--top"><b>Patty</b>' + img("layer-bun-top", 894, 284) + img("layer-sauce", 880, 118) + '</span>',
    '      <span class="cl-comp clf-comp" data-cl-comp><span class="cl-mid clf-wait" aria-hidden="true">patty goes here</span></span>',
    '      <span class="cl-right clf-half clf-half--bottom">' + img("layer-tomato", 860, 157) + img("layer-lettuce", 880, 182) + img("layer-bun-bottom", 900, 188) + '<b>Club</b></span>',
    '    </h2>',
    '    <p class="cl-sub clf-sub">This week on the rail</p>',
    '  </div>',
    '  <div class="cl-trigger" data-cl-trigger aria-hidden="true"></div>',
    '  <div class="clf-rail" aria-hidden="true"></div>',
    '  <div class="cl-cards clf-cards">',
    ticket("0141", "Mon drop", "The Double", img("burger-double", 599, 491, "Double smash burger"), [["2× smashed patty", "8.50"], ["American ×2", "1.50"], ["Club sauce", "0.50"]], "$10.50"),
    ticket("0142", "Wed drop", "Chili Crisp", img("burger-honey", 600, 498, "Smash burger with chilli and jalapeños"), [["1× smashed patty", "5.00"], ["Chili crisp mayo", "1.00"], ["Pickled shallots", "1.00"]], "$7.00"),
    ticket("0143", "Fri drop", "Fry Night", img("side-chilli-fries", 591, 336, "Loaded chilli cheese fries"), [["Crinkle fries", "3.50"], ["Mustard dip", "0.50"], ["Malt shake", "4.50"]], "$8.50"),
    ticket("0144", "Your order", "Join the club", img("prop-bag", 383, 411, "Kraft paper delivery bag"), [["3 drops a week", "incl."], ["Free delivery", "incl."], ["First week", "−50%"]], "$9 / week", '<a class="clf-cta" href="#join">Put me on the rail</a>'),
    '    <div class="cl-buffer" aria-hidden="true"></div>',
    '  </div>',
    '</section>',
    '<section class="clf-end">' + img("end-doorstep", 2200, 1244, "A Patty Club rider in a red jacket hands a kraft bag over a doorstep at night") + '<div><h2>From the rail<br>to your door.</h2><p>The kitchen opens at 17:00. Delivery takes about 25 minutes.</p><a href="#join">Order for tonight</a></div></section>'
  ].join("\n");

  /* ---------------- FASHION — sew on the button ---------------- */
  // a real four-hole button; on attach the thread (two stitches, drawn) runs through its holes
  function stitch(d) { return '<g><path class="cls-under" d="' + d + '" pathLength="1"/><path d="' + d + '" pathLength="1"/><path class="cls-shine" d="' + d + '" pathLength="1"/></g>'; }
  var BUTTON = img("button", 355, 367, "Second Seam") + '<svg class="cls-thread" viewBox="0 0 355 367" aria-hidden="true">' + stitch("M144 149L209 216") + stitch("M209 149L144 216") + '</svg>';
  function piece(cls, no, verb, h, p, label, tools) {
    return '<article class="cl-card cls-piece ' + cls + '" data-cl-card><div class="cls-piece-in">' +
      '<div class="cls-label"><p class="cls-no">' + no + '</p><h3><em>' + verb + '</em> ' + h + '</h3><p class="cls-text">' + p + '</p>' +
      '<p class="cls-care"><b>Second Seam</b>' + label + '</p></div><div class="cls-tools" aria-hidden="true">' + tools + '</div></div></article>';
  }
  var fashion = [
    '<header class="cls-head"><b>Second Seam</b><nav><span>Shop</span><span>Mend</span><span>Sell to us</span></nav></header>',
    '<div class="cls-slot"><span class="cl-logo cls-logo" data-cl-header-logo>' + BUTTON + '</span></div>',
    '<div class="cls-intro"><div><h1>Clothes are<br><em>never finished.</em></h1><p>We buy, mend and resell. Scroll: the button in the header has a seam to go to.</p></div>' + img("mend", 624, 832, "Hands stitching a linen patch onto a pair of jeans") + '</div>',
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
    piece("cls-denim", "01 · Denim, 14 oz", "We", "mend.", "Blown knees, split seams, lost buttons. Sashiko patches or invisible darns, your choice, back in a week.", "<span>100% cotton</span><span>Mended 3× · wash 30°</span>", img("spool", 359, 519, "", "cls-spool") + img("needle", 143, 667, "", "cls-needle")),
    piece("cls-tweed", "02 · Houndstooth wool", "We", "alter.", "Sleeves taken up, waists let out, hems dropped. A good coat should fit its next owner as well as its first.", "<span>Wool 80 / nylon 20</span><span>Altered · dry clean</span>", img("shears", 416, 754, "", "cls-shears")),
    piece("cls-linen", "03 · Washed linen", "We", "resell.", "Everything we fix goes back on the rail with its history on the tag. Bring us one piece, take store credit home.", "<span>100% linen</span><span>Owner no. 3 · line dry</span>", img("tape", 315, 557, "", "cls-tape")),
    '    <div class="cl-buffer" aria-hidden="true"></div>',
    '  </div>',
    '</section>',
    '<section class="cls-end">' + img("end-atelier", 2200, 1244, "The Second Seam atelier in the morning: a mended denim jacket beside a sewing machine, coats on a rail") + '<div><h2>Bring the piece<br><em>you stopped wearing.</em></h2><p>The atelier is open Tuesday to Saturday, 10:00 to 18:00. A fitting takes twenty minutes.</p><a href="#book">Book a fitting</a></div></section>'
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
        var root = host.querySelector("[data-cl]"), bun = host.querySelector(".clf-half--top"), logo = host.querySelector("[data-cl-header-logo]");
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
