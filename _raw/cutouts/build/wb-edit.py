import re
s=open('motion.js').read()
def R(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:60]; s=s.replace(a,b,n)
R("  //     swing: 0                                         front face turned on its left edge, radians\n","  //     swing: 0                                         front face turned on its left edge, radians\n  //     tint: 1                                          brightness of the whole block\n")
R("  // x, y from its centre; `fit`","  // `inner` (a colour) also shows it on the inside of its face, for blocks that stand `open`.\n  // x, y from its centre; `fit`")
R("      size: [1, 1, 1], solid: false, near: 0.5, far: 200,","      size: [1, 1, 1], solid: false, near: 0.5, far: 200,\n      open: false,             // with `solid`: you can look into the blocks; faces turned away show their `inner` marks")
R("        b.line = o.edge * a; b.show = a > 0.004;","        b.line = o.edge * a; b.show = a > 0.004;\n        var tint = b.tint == null ? 1 : b.tint;")
R("show: !o.solid || facing(n, ctr) });","show: !o.solid || facing(n, ctr) });")
R("          if (alpha < 0.004) continue;\n          F = frames[face];\n          if (!F.show) continue;","          if (alpha < 0.004) continue;\n          F = frames[face];\n          var col = mk.color || WHITE;\n          if (!F.show) { if (!o.open || !mk.inner) continue; col = mk.inner; }\n          if (tint !== 1) col = scl(col, tint);")
R("g.picture ? 4 : 2, mk.color || WHITE, alpha,","g.picture ? 4 : 2, col, alpha,")
R("          if (fill) core.push(F.c, F.hu, F.hv, 0, fill,","          if (fill) core.push(F.c, F.hu, F.hv, 0, tint === 1 ? fill : scl(fill, tint),")
R("1, o.edgeColor, b.line, 0, 0, 0, 0, F.key);\n        }\n        for (var m","1, o.edgeColor, b.line, 0, 0, 0, 0, F.key);\n        }\n        for (var m")
open('motion.js','w').write(s)

s=open('variants.js').read()
R("""a "How many mouths?" slider drops named takeaway boxes""","""a "How many mouths?" slider drops named kraft boxes""")
R("""cubbies ride a paternoster loop.""","""oak cubbies ride a paternoster loop.""")
R("""window.WordBlocksVariants = [{ id, label, concept, business, html, start(host) → cleanup }]""","""window.WordBlocksVariants = [{ id, label, concept, business, html, prepare() → Promise, start(host) → cleanup }]""")
R("""  /* listeners and timers that all go away""","""  /* photos are loaded once, before their variant starts; `pic` paints one into the atlas */
  var photos = {};
  function load(names) {
    return function () {
      return Promise.all(names.map(function (n) {
        if (photos[n]) return photos[n].ready;
        var i = photos[n] = new Image();
        i.src = "assets/" + n + ".webp";
        return i.ready = i.decode().catch(function () {});
      }));
    };
  }
  function has(n) { return photos[n] && photos[n].naturalWidth; }
  function pic(name, w, h) { return { w: w, h: h, draw: function (g) { if (has(name)) g.drawImage(photos[name], 0, 0, w, h); } }; }
  /* listeners and timers that all go away""")
# food
a=s.index('  var VEHICLES = ['); b=s.index('  var MIN = 4,')
s=s[:a]+'''  var VEHICLES = [
    { photo: "scooter-side", count: 1, max: 12,  name: "One scooter",       fee: 0,  rider: "Dani is riding" },
    { photo: "cargo-bike",   count: 1, max: 48,  name: "One cargo bike",    fee: 6,  rider: "Dani is pedalling" },
    { photo: "cargo-bike",   count: 3, max: 120, name: "Three cargo bikes", fee: 12, rider: "Dani leads, two follow" }
  ];
'''+s[b:]
a=s.index("  var WHEEL = "); b=s.index("  function roundRect(")
s=s[:a]+'''  function vehicleArt(v) {
    for (var i = 0, h = ""; i < v.count; i++) h += '<img src="assets/' + v.photo + '.webp" alt="">';
    return '<span class="fo-fleet" data-n="' + v.count + '">' + h + '</span>';
  }

'''+s[b:]
a=s.index("      table: { w: 1000"); b=s.index("      band: { w: 60")
s=s[:a]+'''      board: pic("board", 1000, 1000), front: pic("kraft-front", 480, 336), side: pic("kraft-side", 480, 336), lid: pic("kraft-lid", 420, 420),
      shade: { w: 200, h: 200, draw: function (g) {
        g.filter = "blur(16px)"; g.fillStyle = "#1d0d06"; g.fillRect(44, 44, 112, 112); g.filter = "none";
      } },
      ground: { w: 400, h: 400, draw: function (g) {
        var r = g.createRadialGradient(200, 200, 130, 200, 200, 200);
        r.addColorStop(0, "rgba(74,38,16,.62)"); r.addColorStop(.45, "rgba(74,38,16,.24)"); r.addColorStop(1, "rgba(74,38,16,0)");
        g.fillStyle = r; g.fillRect(0, 0, 400, 400);
      } },
      label: { w: 400, h: 190, draw: function (g) {                    // a printed paper label with a hair of shadow under it
        g.shadowColor = "rgba(50,25,8,.55)"; g.shadowBlur = 7; g.shadowOffsetY = 3;
        g.fillStyle = "#fffaf0"; roundRect(g, 8, 6, 384, 174, 5); g.fill(); g.shadowColor = "transparent";
        g.fillStyle = "#d7261e"; g.fillRect(8, 142, 384, 38);
        g.fillStyle = "#fffaf0"; g.font = '400 21px "Archivo Black", sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.letterSpacing = "3px";
        g.fillText("PATTY CLUB", 201, 162);
      } },
'''+s[b:]
a=s.index("      var KRAFT = ["); b=s.index("      var INK = rgb(")
s=s[:a]+'''      /* light from the upper left: lids bright, right side in shade; higher lids are lighter, so the steps read from above */
      var LID = [.86, .91, .96, 1].map(function (v) { return [v, v, v]; }), LEFT = [.9, .88, .86], RIGHT = [.74, .7, .67], BACK = [.8, .77, .74];
'''+s[b:]
a=s.index("        [0, 4].forEach(function (f) {"); b=s.index("        return { c: [0, 0, 0], alpha: 0, fill: KRAFT")
s=s[:a]+'''        [0, 4].forEach(function (f) {
          marks.push({ face: f, id: "front", w: 1, h: BOX_H, color: f ? BACK : null });
          marks.push({ face: f, id: "label", w: .78, h: .78 * 190 / 400, y: .115 });
          marks.push({ face: f, id: "p" + i, size: .2, fit: .66, y: .155, color: INK });
        });
        [1, 2].forEach(function (f) {
          marks.push({ face: f, id: "side", w: 1, h: BOX_H, color: f === 1 ? LEFT : RIGHT });
          marks.push({ face: f, id: "band", w: .72, h: .19, y: .115, color: f === 1 ? tint : tint.map(function (v) { return v * .8; }) });
          marks.push({ face: f, id: "d" + d, size: .1, fit: .62, y: .115, color: CREAM });
        });
        marks.push({ face: 3, id: "lid", w: 1, h: 1, color: LID[seat.y] });
        marks.push({ face: 3, id: "dot", w: .3, h: .3, y: .2, color: tint });
        marks.push({ face: 3, id: "l" + d, size: .19, y: .2, color: CREAM });
        marks.push({ face: 3, id: "p" + i, size: .22, fit: .86, y: -.18, color: INK });
'''+s[b:]
R("fill: KRAFT[seat.y], marks","fill: null, marks")
R('''      var table = { c: [0, -.02, 0], u: [1, 0, 0], v: [0, 0, -1], id: "table", alpha: 1 };''','''      /* the board: its photo-grained top over a stack of darker copies, which is its edge */
      var table = [.12, .1, .08, .06, .04, .02].map(function (y, i) {
        return { c: [0, -y, 0], u: [1, 0, 0], v: [0, 0, -1], id: "board", alpha: 1, color: i === 5 ? null : [.42, .4, .4] };
      });
      var ground = { c: [0, -.14, 0], u: [1, 0, 0], v: [0, 0, -1], id: "ground", alpha: 1 };''')
R("decals: [table].concat(shades)","decals: [ground].concat(table, shades)")
R('edge: .55, edgeWidth: 1, edgeColor: rgb("#8a5524")','edge: .3, edgeWidth: 1, edgeColor: rgb("#6d421d")')
R('''        table.u[0] = r; table.v[2] = -r;
''','''        table.forEach(function (t) { t.u[0] = r; t.v[2] = -r; });
        ground.u[0] = r * 1.36; ground.v[2] = -r * 1.36; ground.c[0] = r * .05; ground.c[2] = r * .08;
''')
s=s.replace("vehicleArt(v.id)","vehicleArt(v)").replace("vehicleArt(vehicle.id)","vehicleArt(vehicle)")
R("      '</div>',\n    start: function (host) {\n      function q(s) { return host.querySelector(s); }\n      var root = q(\"[data-fo]\")","      '</div>',\n    prepare: load([\"board\", \"kraft-front\", \"kraft-side\", \"kraft-lid\", \"cargo-bike\", \"scooter-side\"]),\n    start: function (host) {\n      function q(s) { return host.querySelector(s); }\n      var root = q(\"[data-fo]\")")
# fashion
a=s.index("  var SHELVES = ["); b=s.index("  var KEPT = .85;")
P=[("Rust linen shirt",34,"rust-shirt","Danced in every Friday by a bus driver from Hull.","Collar turned, two new buttons."),
("Blue oxford",38,"oxford","Two sisters shared it and never agreed whose it was.","Cuffs turned, so the worn edge is inside."),
("Tartan shirt",32,"tartan-shirt","Came in with a tent peg still in the pocket.","Pocket stitched back on in red."),
("Rust cords",45,"rust-cords","Bought for a first teaching job and worn until the last.","New zip, hem let down 3 cm."),
("Linen trousers",42,"linen-trousers","One summer in Rimini, then thirty years in a drawer.","Wine stain lifted, waistband relined."),
("Straight jeans",62,"jeans","Second owner was a stonemason. You can tell.","Knees backed from the inside, hem rebuilt."),
("Houndstooth coat",118,"houndstooth-coat","Kept for weddings and one very cold football match.","New lining, all three buttons resewn."),
("Camel coat",135,"camel-coat","Left on a train, claimed, then left on another.","Pocket rebuilt, one button replaced."),
("Trench coat",124,"trench","Three house moves and not one dry Sunday.","Reproofed, belt loops remade."),
("Breton jumper",48,"breton","Bought in Brest for a ferry that never sailed.","One ladder caught and closed."),
("Cable jumper",56,"jumper","Went up Ben Nevis twice. Came down with a hole.","Elbow rebuilt stitch by stitch, cuffs reknitted."),
("Green cardigan",44,"cardigan","A birthday present, one size too hopeful.","Buttonholes rebound, new neck band."),
("Striped dress",52,"striped-dress","Sewn from deckchair canvas for a trip that got rained off.","Side seams redone, sleeves let out."),
("White sundress",58,"white-dress","Cut down from a tablecloth by someone very sure of herself.","Straps replaced, skirt gathered again."),
("Satin slip",74,"slip","Worn to one prom and, much later, one divorce party.","Hem rolled by hand, one strap replaced."),
("Cord blazer",68,"cord-blazer","Eleven years at the same school in Leeds.","Elbows relined, pocket flaps reset."),
("Denim jacket",72,"denim-jacket","Had a band name on the back. The band has asked us not to say.","Sleeve darned in blue, back panel replaced."),
("Wool jacket",64,"wool-jacket","Dog walks, mostly. It has been washed. Twice.","Moth holes rewoven, new collar felt.")]
rows=",\n".join('    { name: "%s", price: %d, photo: "g-%s",\n      story: "%s", work: "%s" }'%(n,p,f,st,w) for n,p,f,st,w in P)
s=s[:a]+"var SHELVES = [\n".rjust(0)+rows+"\n  ];\n"+s[b:]
s=s.replace("  "+"var SHELVES = [","  var SHELVES = [").replace("\nvar SHELVES","\n  var SHELVES")
R("the cubbies cycle round like a paternoster","the oak cubbies cycle round like a paternoster")
R('''    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var root = q("[data-sl]")''','''    prepare: load(["oak", "oak-back"].concat(SHELVES.map(function (s) { return s.photo; }))),
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var root = q("[data-sl]")''')
R("sc = scope(), alive = true, ready = false, G = {};","sc = scope(), G = {};")
a=s.index('      var LINEN = "#e4dccd", INK'); b=s.index("      function fit(w, h) {\n        var box = root.getBoundingClientRect(), v = viewEl.getBoundingClientRect();\n        G = { w: w, h: h, vx")
s=s[:a]+'''      var INK = rgb("#1f1d1b"), RUST = rgb("#b5532f");
      var GLASS = [[1, .99, .96, .07], null, null, null, null, null];
      /* oak outside and in; light comes from the upper left, so the inside of the right wall is the bright one */
      function wall(face, w, h, out, inn, id) { return { face: face, id: id || "oak", w: w, h: h, color: [out, out, out], inner: [inn, inn * .985, inn * .96], x: 0 }; }
      var blocks = [];
      SHELVES.forEach(function (s, r) {
        SIZES.forEach(function (size, c) {
          blocks.push({
            c: [0, 0, 0], alpha: 1, tint: 1, fill: GLASS, swing: 0, row: r, col: c,
            marks: [
              { face: 0, id: "g" + r, w: .74, h: .76, y: .055, lift: -.34 },
              { face: 0, id: "h" + r, w: .74, h: .76, x: .045, y: .02, lift: .02 - DEEP },
              wall(4, 1, TALL, .7, .98, "back"), wall(1, DEEP, TALL, .8, .62), wall(2, DEEP, TALL, .78, .86), wall(3, 1, DEEP, 1, .5), wall(5, 1, DEEP, .4, 1),
              { face: 0, id: "plate", w: 1, h: .15, y: -TALL / 2 + .075, lift: -.004 },
              { face: 0, id: "n" + r, size: .115, fit: .74, x: -.05, y: -TALL / 2 + .078, color: INK },
              { face: 0, id: "s" + c, size: .062, x: .42 - (size.length - 1) * .015, y: -TALL / 2 + .078, color: RUST },
              { face: 2, id: "y" + r % 3, size: .16, color: INK, alpha: .8 },
              { face: 0, id: "kept", w: .5, h: .16, y: .04, alpha: 0, door: true }
            ]
          });
        });
      });

'''+s[b:]
a=s.index("      var drawPiece = function () {}, cloth = 0;"); b=s.index("          kept: { w: 300, h: 96")
s=s[:a]+'''      function items() {
        var a = {
          oak: pic("oak", 460, 460), back: pic("oak-back", 460, 460),
          plate: { w: 500, h: 75, draw: function (g) {                 // the shelf edge: an ivory card slipped behind a brass rail
            var k = g.createLinearGradient(0, 0, 0, 75);
            k.addColorStop(0, "#fbf6ea"); k.addColorStop(1, "#ece2cf"); g.fillStyle = k; g.fillRect(0, 0, 500, 75);
            [[0, 0], [0, 68]].forEach(function (p) {
              var m = g.createLinearGradient(0, p[1], 0, p[1] + 7);
              m.addColorStop(0, "#e9cf95"); m.addColorStop(.45, "#b8934f"); m.addColorStop(1, "#6e5227"); g.fillStyle = m; g.fillRect(0, p[1], 500, 7);
            });
            g.fillStyle = "rgba(60,40,15,.22)"; g.fillRect(0, 7, 500, 3);
          } },
'''+s[b:]
R('''          a["g" + r] = { w: 480, h: 510, draw: function (g, w, h) { drawPiece(g, w, h, TYPES[Math.floor(r / 3)].id, s.cloth, s.mend); } };''','''          a["g" + r] = { w: 480, h: 493, draw: function (g, w, h) { hang(g, w, h, s.photo); } };
          a["h" + r] = { w: 120, h: 123, draw: function (g, w, h) {      // its shadow on the back panel
            g.filter = "brightness(0) blur(5px) opacity(.5)"; hang(g, w, h, s.photo); g.filter = "none";
          } };''')
R("      function items() {\n","      function hang(g, w, h, name) {                                  // the whole garment, centred in its cell\n        if (!has(name)) return;\n        var i = photos[name], k = Math.min(w * .94 / i.naturalWidth, h * .96 / i.naturalHeight), iw = i.naturalWidth * k, ih = i.naturalHeight * k;\n        g.drawImage(i, (w - iw) / 2, (h - ih) / 2, iw, ih);\n      }\n      function items() {\n")
R("size: [1, .94, DEEP], edge: .5, edgeWidth: 1, edgeColor: INK,","size: [1, TALL, DEEP], solid: true, open: true, near: 1, far: 60, edge: .32, edgeWidth: 1, edgeColor: rgb(\"#6b4a26\"),")
a=s.index("      WordBlocksGarments(function"); b=s.index("      /* ---------- frame ---------- */\n      function ease")
s=s[:a]+s[b:]
R("        cloth = ease(cloth, ready ? 1 : 0, 5, dt);\n","")
R("rush > .001 || cloth !== (ready ? 1 : 0) || dim","rush > .001 || dim")
a=s.index("          b.fill = me ? LIT : FILL;"); b=s.index("          b.marks[5].alpha")
s=s[:a]+'''          b.tint = me ? 1 : 1 - .62 * dim * smooth(near * 1.4);        // the others step back into the dark
          b.swing = me ? -door * 1.95 : 0;
          var piece = b.marks[0], big = me ? 1 + door * .12 : 1;       // an open cubby holds its piece out to you
          piece.lift = me ? -.34 + door * .24 : -.34; piece.w = .74 * big; piece.h = .76 * big;
'''+s[b:]
R("b.marks[5].alpha = kept","b.marks[11].alpha = kept")
R("PITCH = LOOP / ROWS, DEEP = .75;","PITCH = LOOP / ROWS, DEEP = .75, TALL = .94;")
R("return function () { alive = false; sc.end();","return function () { sc.end();")
s=s.replace("  function rgba(hex, a) { return rgb(hex).concat(a); }\n","") if s.count("rgba(\"")+s.count("rgba(h")<=1 else s
open('variants.js','w').write(s)

s=open('index.html').read()
R('  <script src="garments.js"></script>\n','')
R("cleanup = null, timer = 0, first = true;","cleanup = null, timer = 0, first = true, turn = 0;")
a=s.index("      function apply(v) {"); b=s.index("      VariantSwitcher.mount({")
s=s[:a]+'''      function apply(v) {
        if (cleanup) cleanup();
        cleanup = null;
        host.innerHTML = "";
        document.body.dataset.variant = v.id;
        scrollTo(0, 0);
        document.body.classList.add("is-swapping");
        // the photos come first; a slow network gets the page after 4 s
        var my = ++turn;
        Promise.race([v.prepare ? v.prepare() : null, new Promise(function (ok) { setTimeout(ok, 4000); })]).then(function () {
          if (my !== turn) return;
          host.innerHTML = v.html;                     // own markup, trusted
          cleanup = v.start(host);
          document.body.classList.remove("is-swapping");
        });
      }
'''+s[b:]
R("timer = setTimeout(function () { apply(v); document.body.classList.remove(\"is-swapping\"); }, 250);","timer = setTimeout(function () { apply(v); }, 250);")
open('index.html','w').write(s)

s=open('variants.css').read()
R(".fo-ride svg, .fo-slip-ride svg { flex: none; width: 116px; height: 72px; overflow: visible; fill: var(--red); stroke: none; }",""".fo-fleet { flex: none; display: flex; align-items: flex-end; width: 124px; height: 84px; }
.fo-fleet img { width: 100%; height: 100%; object-fit: contain; object-position: 0 100%; }
.fo-fleet[data-n="3"] img { width: 74px; height: auto; margin-right: -49px; }
.fo-fleet[data-n="3"] img:nth-child(1) { translate: 0 -18px; }
.fo-fleet[data-n="3"] img:nth-child(2) { translate: 0 -9px; }""")
a=s.index(".fo svg .is-line"); b=s.index(".fo-ride b, .fo-ride span")
s=s[:a]+s[b:]
R(".fo-ride svg { width: 66px; height: 42px; }",".fo-fleet { width: 74px; height: 50px; }\n  .fo-fleet[data-n=\"3\"] img { width: 44px; margin-right: -29px; }")
R(".fo-slip-ride svg { width: 84px; height: 52px; }",".fo-slip-ride .fo-fleet { width: 92px; height: 60px; }")
R("padding: 24px 24px 16px 36px; background: var(--linen); color","padding: 24px 24px 16px 36px; color") if 0 else None
open('variants.css','w').write(s)
