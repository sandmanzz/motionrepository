exec(open('ic.py').read().split("# ---- engine")[0])
# food: clean label edge, mobile ending, redder chilli
r,cut,save=edit('sauce.js')
r('LABEL: [0, 0, LW / W, LH / H]','LABEL: [EDGE / W, EDGE / H, (LW - EDGE * 2) / W, (LH - EDGE * 2) / H]')
r('labelAspect: LW / LH,','labelAspect: (LW - EDGE * 2) / (LH - EDGE * 2),')
r('SIDE = 240;','SIDE = 240, EDGE = 12;     // EDGE is trimmed off the label, so no pen line runs along it')
r('/ 172), .8) * 255;','/ 172), .68) * 255;')
save()
r,cut,save=edit('variants.js')
r('''          var top = Math.max(''','''          var up = order.hidden;                                         // the panel that takes over once pressed is taller: measure it too
          order.hidden = false; var end = order.offsetTop - 14; order.hidden = up;
          var top = Math.max(''')
r('''          var low = Math.min(mix.hidden ? 1e5 : mix.offsetTop, order.hidden ? 1e5 : order.offsetTop) - 16, room = low - top;''','''          var low = mix.hidden ? end : mix.offsetTop - 16, room = low - top;''')
r('''          G.eh = Math.min(room * 1.9, w * 2.6); G.ex = w * .5; G.ey = top + room * .5 - G.eh * .69;
          G.table = low - 34;''','''          G.eh = Math.min(end * 1.8, w * 2.7); G.ex = w * .5; G.ey = end - G.eh * .985;
          G.table = low - 34;''')
r('G.ex = w * .69;','G.ex = w * .715;')
r('''        mix.classList.add("is-busy");''','''        mix.classList.add("is-busy"); root.classList.add("is-pressed");''')
r('classList.remove("is-done"); order','classList.remove("is-done", "is-pressed"); order')
# fashion
cut('''          '<svg class="pc-blades"''',"""        '</div>' +""",'''          '<div class="pc-blades" data-blades aria-hidden="true"><img src="assets/shears.webp" alt=""><img src="assets/shears.webp" alt=""></div>' +
''')
r('legs = blades.querySelectorAll("g")','legs = blades.children')
r('var bite = Math.abs(Math.sin(c * 60)) * 15;','var bite = Math.abs(Math.sin(c * 30)) * 13;')
r('"rotate(" + bite + "deg)"; legs[1].style.transform = "rotate(" + -bite + "deg)"','"rotate(" + bite + "deg)"; legs[1].style.transform = "rotate(" + -bite + "deg)"')
save()
r,cut,save=edit('variants.css')
r('''  .np-title h1 { margin-top: 4px;''','''  .np-title, .np-warning.ic__caption { transition: opacity .25s, color .5s; }
  .is-pressed .np-title, .is-pressed .np-warning.ic__caption { opacity: 0 !important; }                /* the bottle comes up through here */
  .np-title h1 { margin-top: 4px;''')
cut('.pc-blades { position','.is-cutting .pc-cut','''/* one photo of a pair of shears, used once for each arm: a blade and the handle across from it */
.pc-blades { position: absolute; left: -31px; top: -64px; width: 65px; height: 134px; pointer-events: none; opacity: 0; transform-origin: 47.6% 47.5%; }
.pc-blades img { position: absolute; inset: 0; width: 100%; height: 100%; transform-origin: 47.6% 47.5%; }
.pc-blades img:first-child { clip-path: polygon(0 0, 47% 0, 47% 40%, 62% 47%, 100% 56%, 100% 100%, 54% 100%, 47% 58%, 30% 47%, 0 40%); }
.pc-blades img:last-child { clip-path: polygon(100% 0, 47% 0, 47% 40%, 33% 47%, 0 56%, 0 100%, 54% 100%, 47% 58%, 65% 47%, 100% 40%); }
''')
r('color: var(--ic-paper); }\n.pc-counter { grid','color: var(--ic-paper); background: radial-gradient(90% 150% at 34% 0, #47403a, #2a2623 58%, #1f1d1b); }\n.pc-counter { grid')
r('122px; background: #1f1d1b; color','122px; color')
save()
r,cut,save=edit('note.js')
r('a Second Seam credit note, drawn in code.','a Second Seam credit note. The\n * engraving is drawn in code; the garments and the portrait are photos.')
r(''' *     atlas = the wanderer's portrait and every garment on one canvas, for the shader to engrave
''',''' *     atlas = the wanderer's portrait and every garment on one canvas, for the shader to engrave
 *     picture = the same garment as it lies on the counter, the plain photo
''')
r(''' *
 * The garment drawings follow pack-rings/garments.js (silhouette, fabric photo, seams).
''','')
r('''  var SEAM = "rgba(31,29,27,.6)", GW = 320, GH = 340;''','''  var GW = 320, GH = 340;''')
cut('  var JEANS = new','  /* the portrait: hood','''  var LIST = [
    { name: "Jeans", value: 12, code: "JN", photo: "g-jeans" },
    { name: "Tartan shirt", value: 6, code: "TS", photo: "g-tartan-shirt" },
    { name: "Tweed coat", value: 24, code: "TC", photo: "g-houndstooth-coat" },
    { name: "Wool jumper", value: 10, code: "WJ", photo: "g-jumper" },
    { name: "Work jacket", value: 18, code: "WK", photo: "g-rust-shirt" },
    { name: "Linen dress", value: 8, code: "LD", photo: "g-white-dress" }
  ];

  /* the whole garment, for the counter */
  function whole(img) {
    var c = canvas(GW, GH), s = Math.min(GW / img.width, GH / img.height), w = img.width * s, h = img.height * s, g = c.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(img, (GW - w) / 2, GH - h, w, h);
    return c;
  }
  /* closer in for the engraver, half size so the weave gives way to the folds, and every cloth, pale or dark,
     stretched over the same range of light */
  function sitter(img) {
    var w = GW / 2, h = GH / 2, c = canvas(w, h), g = c.getContext("2d"), s = Math.min(w * .94 / img.width, h * 1.5 / img.height), light = [], i;
    g.imageSmoothingQuality = "high";
    g.drawImage(img, (w - img.width * s) / 2, h * .05, img.width * s, img.height * s);
    var d = g.getImageData(0, 0, w, h), p = d.data;
    function lum(i) { return p[i] * .299 + p[i + 1] * .587 + p[i + 2] * .114; }
    for (i = 0; i < p.length; i += 4) if (p[i + 3] > 200) light.push(lum(i));
    light.sort(function (a, b) { return a - b; });
    var low = light[Math.floor(light.length * .04)], high = light[Math.floor(light.length * .9)];
    for (i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = 255 * (.09 + .5 * clamp01((lum(i) - low) / (high - low)));
    g.putImageData(d, 0, 0);
    return c;
  }

''')
cut('    var t = {}, W = PW','      done({','''    var W = PW + GW * 3, H = PH;
    Promise.all(["wanderer"].concat(LIST.map(function (item) { return item.photo; })).map(function (name) {
      var img = new Image();
      img.src = "assets/" + name + ".webp";
      return img.decode().then(function () { return img; });
    })).then(function (photos) {
      var atlas = canvas(W, H), g = atlas.getContext("2d");
      portrait(g, photos[0]);
''')
r('''          var c = canvas(GW, GH), x =''','''          var x =''')
r('''          item.draw(c.getContext("2d"), t);
          g.drawImage(c, x, y);''','''          g.drawImage(sitter(photos[i + 1]), x, y, GW, GH);''')
r('picture: c,','picture: whole(photos[i + 1]),')
save()
