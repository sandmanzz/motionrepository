B='/Users/chandra/StockMotion/motions/ink-logo/'
def e(n,ps):
    s=open(B+n).read()
    for a,b in ps: assert a in s,(n,a); s=s.replace(a,b)
    open(B+n,'w').write(s)
e('variants.js',[
(''' * window.InkLogoVariants = [{ id, label, concept, business, theme, copy, options }]''',''' * The bag, the table, the linen and the vat are photos, placed by variants.css. `pictures` lists the ones the first
 * screen needs, so the page can wait for them. Only the mark on the object is ink.
 * On an object the ink's `paper` colour is white: the canvas is multiplied into the photo, and white leaves it as it is.
 *
 * window.InkLogoVariants = [{ id, label, concept, business, theme, copy, options, pictures }]'''),
('''          colors: { paper: "#fff3df", ink: "#d7261e", wash: "#e8674a", washInverse: "#f6c3a6" }
        }''','''          centerY: .57,               // the middle of the bag's face, below the folded top
          colors: { paper: "#ffffff", ink: "#ee2a1f", wash: "#f59a82", washInverse: "#f8b8a4" }
        }'''),
('''          colors: { paper: "#e4dccd", ink: "#1f2a44", wash: "#4a5a80", washInverse: "#b8b4a8" }
        }
      }''','''          colors: { paper: "#ffffff", ink: "#2b3c6b", wash: "#8794bd", washInverse: "#a9b2cf" }
        }
      },
      pictures: ["cloth", "cloth-mask", "vat"]'''),
('''      options: {
        startInverse: false,          // first pass: ketchup ink on cream; the loop brings cream on ketchup''','''      pictures: ["table", "bag", "bag-mask"],
      options: {
        startInverse: false,          // first pass: ketchup ink on the bag; the loop brings a soaked bag with a bare mark'''),
('first pass: indigo dye on linen; the loop brings linen on indigo','first pass: indigo on linen; the loop brings a dyed cloth with a bare monogram'),
])
e('index.html',[('''        ready.then(function () {
          if (my !== token) return;''','''        // the object is a photo: never show the ink without it, but do not wait longer than 2.5 s
        var pictures = Promise.all((v.pictures || []).map(function (name) {
          var img = new Image(); img.src = "assets/" + name + ".webp"; return img.decode().catch(function () {});
        }));
        Promise.all([ready, Promise.race([pictures, new Promise(function (go) { setTimeout(go, 2500); })])]).then(function () {
          if (my !== token) return;''')])
