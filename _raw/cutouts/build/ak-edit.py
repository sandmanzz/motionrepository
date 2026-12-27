s=open('variants.js').read()
def R(a,b,n=1):
    global s
    assert a in s,a[:70]; s=s.replace(a,b,n)
# ---- food
R('''    fries:   { name: "Cone of fries",    price: 3.5,  w: 56,  r: 632 / 300, stand: "tall" },
    sharing: { name: "Sharing fries",    price: 5.5,  w: 126, r: 269 / 420, stand: "wide" },
    ketchup: { name: "Ketchup",          price: .5,   w: 62,  r: 1, stand: "pot" },
    mustard: { name: "Mustard",          price: .5,   w: 62,  r: 1, stand: "pot" },
    mayo:    { name: "Garlic mayo",      price: 1,    w: 62,  r: 1, stand: "pot" },
    shake:   { name: "Strawberry shake", price: 4.5,  w: 60,  r: 545 / 300, stand: "tall" },
    vanilla: { name: "Vanilla shake",    price: 4.5,  w: 60,  r: 545 / 300, stand: "tall" }''','''    sharing: { name: "Sharing fries",    price: 5.5,  w: 126, r: 310 / 440, stand: "wide" },
    rings:   { name: "Onion rings",      price: 4,    w: 76,  r: 382 / 300, stand: "wide" },
    ketchup: { name: "Ketchup",          price: .5,   w: 62,  r: 232 / 260, stand: "pot" },
    mustard: { name: "Mustard",          price: .5,   w: 62,  r: 243 / 260, stand: "pot" },
    mayo:    { name: "Garlic mayo",      price: 1,    w: 62,  r: 242 / 260, stand: "pot" },
    shake:   { name: "Strawberry shake", price: 4.5,  w: 60,  r: 545 / 300, stand: "tall" },
    choc:    { name: "Chocolate shake",  price: 4.5,  w: 46,  r: 768 / 300, stand: "tall" }''')
R('goods: ["fries", "sharing"]','goods: ["sharing", "rings"]'); R('goods: ["shake", "vanilla"]','goods: ["shake", "choc"]')
R('''  function pot(id) { return MENU[id].stand === "pot" ? '<i class="tc-pot"></i>' : ""; }\n''','')
R("""'">' + pot(g) + art(g) + '</span>'""","""'">' + art(g) + '</span>'""")
R("el.innerHTML = pot(id) + art(id);","el.innerHTML = art(id);")
R('''          id: id, el: el, place: place, top: MENU[id].stand === "pot" ? el.querySelector("img") : null,''','''          id: id, el: el, place: place,''')
R('''          if (t.top) t.top.style.transform = "scaleY(" + lerp(.52, 1, t.fly < 1 ? 0 : q).toFixed(3) + ")";\n''','')
R(' - (m.stand === "pot" ? 12 * f * (1 - q) : 0);',';')
R("t.big = Math.min((few ? few.size : 1) * (MENU[t.id].stand === \"tall\" ? 1.3 : 1), 225 / t.h);","t.big = Math.min((few ? few.size : 1) * (MENU[t.id].stand === \"tall\" ? 1.3 : 1), (taken.length < 4 ? 215 : 124) / t.h);    // two rows never overlap")
R("  var LAID = [-5, 3, 6, -7, 4, 8];","  var LAID = [-3, 2, 3, -3, 2, 3];")
R("y: h * .765, f: Math.min(w * (small ? .66 : .33), 460) / UNIT","y: h * .785, f: Math.min(w * (small ? .66 : .3), h * .56, 460) / UNIT")
R("n = Math.sign(gone) * Math.floor(Math.abs(gone) + .72);\n","n = Math.sign(gone) * Math.min(Math.floor(Math.abs(gone) + .72), Math.max(1, Math.round((d.tray ? 1.8 : 1) * Math.abs(d.dx) / G.W)));    // a flick never skips a station\n")
R("&nbsp;","&nbsp;") if "&nbsp;" in s else None
# ---- fashion
a=s.index('    { id: "buttons", name: "Buttons", goods: ['); b=s.index('    { id: "patches", name: "Patches"')
s=s[:a]+'''    { id: "buttons", name: "Buttons", goods: [
      { id: "navy",    name: "Navy horn, four",  price: 4.5, fixes: "The front of a winter coat" },
      { id: "pearl",   name: "Pearl, six",       price: 3.8, fixes: "Shirt cuffs and collars" },
      { id: "clay",    name: "Marbled, three",   price: 4.2, fixes: "Dungarees and work jackets" },
      { id: "mustard", name: "Mustard, a pair",  price: 3.6, fixes: "A cardigan that will not close" }
    ] },
'''+s[b:]
R('ROLL = { name: "Linen roll, two needles"','ROLL = { name: "Felt book, two needles"')
R("""<div class="dr-pile" aria-hidden="true"><i></i><i></i><i></i><i></i></div>""","""<img class="dr-pile" src="assets/pile.webp" width="800" height="700" alt="">""")
R('''<img data-art="' + g.id + '" alt="" width="300" height="240">''','''<img src="assets/kit-' + g.id + '.webp" alt="" width="480" height="384">''')
a=s.index('<svg viewBox="0 0 120 150"'); b=s.index("</svg>",a)+6
s=s[:a]+'<img src="assets/kit-needles.webp" alt="" width="480" height="384">'+s[b:]
R("alive = true, art = {}, picked","alive = true, picked")
R('''el.innerHTML = '<img alt=""><b></b>';
          if (art[th.info.id]) el.firstChild.src = art[th.info.id]; else el.firstChild.dataset.art = th.info.id;''','''el.innerHTML = '<img src="assets/kit-' + th.info.id + '.webp" alt="" width="480" height="384"><b></b>';''')
R('img.src = art[th.info.id] || "";','img.src = "assets/kit-" + th.info.id + ".webp";')
a=s.index("      global.AkaruHaberdashery(function"); b=s.index("      tally(); fit();\n      function target()")
s=s[:a]+s[b:]
R('''c: small ? .32 : .3 };''','''c: small ? .22 : .3 };''')
R("var ch = small ? cw * .74","var ch = small ? cw * .6")
R("G.foot = foot.offsetHeight; G.row = small ? 42 : 46;","G.foot = foot.offsetHeight;\n        rowHeight();")
R('''        list.style.top = px(G.listY) + "px";
        root.style.setProperty("--dr-row", G.row + "px");
''','''        list.style.top = px(G.listY) + "px";
''')
R("      /* ---------- the timeline: a pure function of t ---------- */\n      function arrived","""      /* the list always fits under the chest, so the title never has to leave: more things, tighter lines */
      function rowHeight() {
        G.row = clamp((G.h - G.listY - G.foot - (G.small ? 92 : 24)) / (picked.length + 1), G.small ? 28 : 36, G.small ? 42 : 46);
        root.style.setProperty("--dr-row", px(G.row) + "px");
        root.classList.toggle("is-tight", G.row < (G.small ? 38 : 40));
      }

      /* ---------- the timeline: a pure function of t ---------- */
      function arrived""")
R("* G.row + G.foot + (G.small ? 146 : 20) - G.h)","* G.row + G.foot + (G.small ? 92 : 20) - G.h)")
R('''        rows.innerHTML = row("", ROLL)''','''        if (G.h) rowHeight();
        rows.innerHTML = row("", ROLL)''')
R('q("[data-sum-up]").textContent = picked.length ?','q("[data-sum-up]").textContent = held ? "Kit 014 is yours until Saturday." : picked.length ?')
open('variants.js','w').write(s)

s=open('index.html').read()
R('  <script src="haberdashery.js"></script>\n','')
R("timer = 0, first = true;","timer = 0, first = true, turn = 0;")
R('''        cleanup = v.start(host);
      }''','''        cleanup = v.start(host);
        // the photos come first; a slow network gets the page after 3 s
        var my = ++turn, imgs = Array.from(host.querySelectorAll("img")).map(function (i) { return i.complete || new Promise(function (ok) { i.onload = i.onerror = ok; }); });
        document.body.classList.add("is-loading");
        Promise.race([Promise.all(imgs), new Promise(function (ok) { setTimeout(ok, 3000); })]).then(function () {
          if (my === turn) document.body.classList.remove("is-loading");
        });
      }''')
R("body.is-swapping { opacity: 0; }","body.is-swapping, body.is-loading { opacity: 0; }")
open('index.html','w').write(s)

s=open('variants.css').read()
def cut(a,b,new):
    global s
    i=s.index(a); j=s.index(b,i); s=s[:i]+new+s[j:]
R("  --shelf: 50%; ","  --front: linear-gradient(rgba(30, 12, 6, .38), rgba(30, 12, 6, 0) 90px, rgba(30, 12, 6, .3)), url(assets/reed.webp);   /* light on the reeded counter front */\n  --shelf: 50%; ")
cut("  background:\n    linear-gradient(90deg, rgba(43, 22, 16, .13) 2px",".tc-wall h1 {","  background: linear-gradient(100deg, rgba(43, 22, 16, 0) 40%, rgba(43, 22, 16, .12)), url(assets/tiles.webp) 0 0 / 300px 300px;\n}\n")
R("  content: \"\"; position: absolute; inset: var(--shelf) 0 0 0;\n","  content: \"\"; position: absolute; inset: var(--shelf) 0 0 0;\n") 
cut("  background:\n    linear-gradient(#fafafa, #c9ccd0 22%","\n/* stations: later hatches","  background: url(assets/steel.webp) 0 0 / auto 46px repeat-x, var(--front); background-size: auto 46px, 100% 100%, 88px 100%; background-color: var(--c, #fdeed3);\n  background-blend-mode: normal, normal, multiply;\n}\n")
s=s.replace("inset: 0 auto 0 0; width: calc(var(--tc-x) + 2px);","inset: 0 auto 0 0; width: calc(var(--tc-x) + 2px);")
R("--c: #3a1f16;","--c: #4a271b;")
R("font-size: min(5.8vw, 9.1vh); letter-spacing: -.035em; text-transform: uppercase;\n}","font-size: min(5vw, 7.2vh); letter-spacing: -.035em; text-transform: uppercase;\n}")
R("box-shadow: -14px 0 30px rgba(43, 22, 16, .28);","box-shadow: -10px 0 34px rgba(43, 22, 16, .3);")
R("transition: transform .3s cubic-bezier(.2, .9, .3, 1.3);","transition: transform .3s cubic-bezier(.2, .8, .2, 1);")
R("drop-shadow(0 7px 6px rgba(20, 8, 4, .5))","drop-shadow(0 5px 4px rgba(20, 8, 4, .5))")
cut(".tc-art--pot { padding",".tc-tag {",".tc-art--pot { padding: 0 1vw; }\n.tc-art--pot img { width: min(8.4vw, 12.6vh); height: auto; }\n.tc-goods [data-good=\"rings\"] img { width: min(10.6vw, 15.6vh); }\n")
cut("  position: relative; display: flex; gap: 12px; align-items: baseline;",".tc-tag b {","  position: relative; display: flex; gap: 14px; align-items: baseline; justify-content: center; width: max-content; margin: 2px auto 0; padding: 7px 13px 8px;\n  background: linear-gradient(#fffaf0, #f6e9d2); color: var(--ink); border-radius: 2px; box-shadow: 0 1px 1px rgba(30, 12, 6, .3), 0 6px 12px rgba(30, 12, 6, .3); font-size: 14px; line-height: 1.3;\n}\n")
R("transition: transform .25s cubic-bezier(.2, .9, .3, 1.4); }\n.tc-tag[data-n]","transition: transform .25s cubic-bezier(.2, .8, .2, 1); }\n.tc-tag[data-n]")
R("right: -26px; top: -17px;","right: -22px; top: -12px;")
R(".tc-till p { max-width: 34ch; padding: 11px 15px; background: var(--cream); border-radius: 2px 14px 14px 14px; font-size: 14px; }",".tc-till p { max-width: 36ch; font-size: 14px; }")
R("top: calc(var(--shelf) + 38px); display: flex;","top: calc(var(--shelf) + 60px); display: flex;")
R("border: 0; border-radius: 6px; background: var(--ketchup); color: #fff;","border: 0; border-radius: 99px; background: var(--ketchup); color: #fff;")
R("box-shadow: 0 5px 0 #8d140f; transition: transform .12s, box-shadow .12s; }\n.tc .tc-till button:active, .tc .tc-pay:active { transform: translateY(4px); box-shadow: 0 1px 0 #8d140f; }","transition: transform .15s, background-color .2s; }\n.tc .tc-till button:hover, .tc .tc-pay:hover { background: var(--ink); }\n.tc .tc-till button:active, .tc .tc-pay:active { transform: scale(.98); }")
cut(".tc-rail { position: absolute;",".tc-bar { position",""".tc-rail { position: absolute; left: 0; right: 0; top: calc(78.5% - 41px); height: 82px; pointer-events: none; filter: drop-shadow(0 9px 7px rgba(20, 8, 4, .4)); }
.tc-rail::after { content: ""; position: absolute; inset: 0; background: url(assets/rail.webp) 0 0 / auto 100% repeat-x; }
.tc-rail div { position: absolute; inset: -4px 0 -8px; right: calc(var(--tc-w) * -1); background: linear-gradient(90deg, transparent 60px, #77797c 60px, #e4e5e6 65px, #a4a6a9 69px, #55575a 74px, transparent 74px) 0 0 / calc(var(--tc-w) / 2) 100% repeat-x; }

""")
R(".tc-lip { background: #180b07;",".tc-lip { background: #3c2112;")
cut(" background: linear-gradient(160deg, #6b3a28",".is-dragging .tc-plate"," background: url(assets/tray.webp) 0 0 / 100% 100%; }\n")
cut(".tc-item .tc-pot","\n.tc .tc-full","")
R("filter: drop-shadow(0 calc(4px * var(--tc-f)) calc(4px * var(--tc-f)) rgba(20, 8, 4, .5));","filter: drop-shadow(calc(2px * var(--tc-f)) calc(4px * var(--tc-f)) calc(4px * var(--tc-f)) rgba(20, 8, 4, .45));")
R("top: calc(75% - 18px); width: max-content;","top: calc(90% - 18px); width: max-content;")
R("background: var(--ink); color: var(--cream); border-radius: 4px; font-size: 14px; transform","background: var(--ink); color: var(--cream); border-radius: 99px; font-size: 14px; transform")
R("radial-gradient(circle at 70% 40%, #f9c92b, #eaad00 85%)","radial-gradient(circle at 46% 22%, #fbcb2c, #eeb204 58%, #d99c00)")
R("border-top: 2px dashed var(--ink);","border-top: 1px solid rgba(43, 22, 16, .4);")
R(".is-paid .tc-pay { background: var(--ink); box-shadow: 0 5px 0 #000; }",".is-paid .tc-pay { background: var(--ink); }")
cut(".tc-stamp { position",".tc-back { position",""".tc-stamp { position: absolute; left: 44%; top: 20px; padding: 0 9px; border: 1.5px solid var(--ketchup); border-radius: 99px; color: var(--ketchup); font: 400 14px/24px "Archivo Black", sans-serif; opacity: 0; transition: opacity .3s; }
.is-paid .tc-stamp { opacity: 1; }
""")
s=s.replace("  .tc-art--pot .tc-pot { width: min(17.2vw, 12.4vh); height: min(9vw, 6.4vh); }\n","")
R("  .tc-stamp { left: 47.5%; top: 8px; padding: 0 6px; border-width: 3px; font-size: 18px; }","  .tc-stamp { left: 47.5%; top: 11px; font-size: 12px; line-height: 19px; }")
R("  .tc-art--pot img { width: min(18vw, 13vh); }","  .tc-art--pot img { width: min(17vw, 11.6vh); }\n  .tc-goods [data-good=\"rings\"] img { width: min(21vw, 14vh); }")
R("font-size: min(10vw, 9vh); }","font-size: min(9vw, 7.2vh); }")
# fashion css
R("--clay-dark: #8f3e21; --pine: #d9b88a;","--clay-dark: #8f3e21;")
R("background: repeating-linear-gradient(90deg, rgba(31, 29, 27, .22) 0 2px, transparent 2px 12.5vw), linear-gradient(#a99a83, #93846e);","background: radial-gradient(circle at 26% 12%, #ddd2bf, #c9bba4 62%, #b3a48c);")
cut("  background:\n    linear-gradient(#cf6d45",".dr-top h1 {","""  background:
    linear-gradient(rgba(255, 236, 214, .3), rgba(255, 236, 214, 0) 3px, rgba(20, 8, 2, .1) 5px, rgba(20, 8, 2, .55) 20px) 0 100% / 100% 20px no-repeat,
    url(assets/chest-top.webp) 50% 0 / cover;
  box-shadow: 0 16px 26px rgba(31, 29, 27, .5);
}
""")
cut(".dr-pile { position",".dr-frame { z-index",".dr .dr-pile { position: absolute; right: 5vw; bottom: 2.6vh; width: min(25vw, 47vh); height: auto; filter: drop-shadow(5px 14px 10px rgba(18, 8, 3, .55)); }\n")
R("background: #3f1a0c; box-shadow: 0 20px 34px","background: #26140a; box-shadow: 0 20px 34px")
cut(".dr-well { position",".dr-well ul {",""".dr-well { position: absolute; inset: 0 0 var(--dr-f); overflow: hidden; overflow: clip; background: linear-gradient(90deg, rgba(40, 20, 6, .38), rgba(40, 20, 6, 0) 16px, rgba(40, 20, 6, 0) calc(100% - 16px), rgba(40, 20, 6, .22)), url(assets/oak.webp) 0 100% / 900px auto; }
.dr-well::before { content: ""; position: absolute; inset: 0 16px 10px; background: url(assets/felt.webp) 0 0 / 256px 256px var(--felt); background-blend-mode: multiply; }
.dr-well::after { content: ""; position: absolute; inset: 0 16px 10px; pointer-events: none; box-shadow: inset 0 34px 34px -16px rgba(20, 14, 10, .6), inset 22px 0 26px -14px rgba(20, 14, 10, .6), inset -14px 0 20px -14px rgba(20, 14, 10, .4); }
.dr-drawer--threads { --felt: #e3d8c4; }
.dr-drawer--buttons { --felt: #46584f; }
.dr-drawer--patches { --felt: #cdb698; }
""")
R(".dr-drawer--buttons img { width: min(18.5vw, 38vh); }",".dr-drawer--buttons img { width: min(19vw, 36vh); }")
R(".dr-well img { width: min(17vw, 23.5vh); height: auto; margin-bottom: -.6vh; transition: transform .3s cubic-bezier(.2, .9, .3, 1.2),",".dr-well img { width: min(18.5vw, 25vh); height: auto; margin-bottom: -.6vh; transition: transform .3s cubic-bezier(.2, .8, .2, 1),")
R(".dr-well li:nth-child(3n + 2) img { rotate: 17deg; }\n.dr-well li:nth-child(4n) img { rotate: -13deg; }",".dr-drawer--threads li:nth-child(3n + 2) img { rotate: 14deg; }\n.dr-drawer--threads li:nth-child(4n) img { rotate: -11deg; }")
R("background: #f4eee2; border-radius: 2px; box-shadow: 0 2px 4px rgba(20, 14, 10, .4); white-space","background: #f8f3e8; border-radius: 1px; box-shadow: 0 1px 1px rgba(20, 14, 10, .25), 0 4px 9px rgba(20, 14, 10, .28); white-space")
cut('.dr-well [aria-pressed="true"]::before','.dr-well [aria-pressed="true"] span','')
cut("  background:\n    linear-gradient(rgba(255, 255, 255, .26), transparent 4px",".dr-front:hover::before","""  background: linear-gradient(rgba(255, 236, 214, .34), rgba(255, 236, 214, 0) 3px, rgba(20, 8, 2, 0) calc(100% - 9px), rgba(20, 8, 2, .5)), url(assets/chest-front.webp) 50% 0 / 100% auto;
}
.dr-drawer--buttons .dr-front { background-position: 0 0, 50% 46%; }
.dr-drawer--patches .dr-front { background-position: 0 0, 50% 100%; }
.dr-front::before, .dr-front::after {               /* turned brass knobs */
  content: ""; position: absolute; bottom: 14px; width: 46px; height: 46px; border-radius: 50%;
  background: url(assets/knob.webp) 0 0 / 100% 100%; box-shadow: 5px 9px 10px rgba(12, 5, 2, .6), 2px 3px 3px rgba(12, 5, 2, .5); transition: transform .2s;
}
.dr-front::before { left: 18%; }
.dr-front::after { right: 18%; }
""")
R(".dr-front:hover::before, .dr-front:hover::after { transform: translateY(3px); }",".dr-front:hover::before, .dr-front:hover::after { transform: scale(1.05); }")
cut("min-width: 150px; padding: 5px 18px 8px;","font: 400 25px/1.05","min-width: 158px; padding: 9px 20px 12px; background: url(assets/frame.webp) 0 0 / 100% 100%, linear-gradient(#efe6d3, #fbf6ea 40%) content-box, #f3ebda; border-radius: 3px; box-shadow: 2px 5px 8px rgba(12, 5, 2, .5); color: var(--ink); ")
R("background: repeating-linear-gradient(90deg, rgba(31, 29, 27, .035) 0 1px, transparent 1px 4px), repeating-linear-gradient(rgba(31, 29, 27, .035) 0 1px, transparent 1px 4px), #f5efe3; box-shadow: 0 22px 46px rgba(31, 29, 27, .34), 0 2px 0 #cfc3ad;","background: #f3ece0 url(assets/cloth.webp) 0 0 / cover; box-shadow: 0 2px 3px rgba(31, 29, 27, .2), 0 22px 46px rgba(31, 29, 27, .3);")
R("inset: 14px; border: 2px dashed var(--clay); opacity: .75; }","inset: 13px; border: 1px solid rgba(143, 62, 33, .35); }")
cut(".dr-needles { position",".dr-kit { position",".dr-needles { position: absolute; left: 0; top: 0; width: 25%; }\n.dr-needles img { width: 100%; height: auto; }\n")
cut(".dr .dr-tag { position","/* the price list",""".dr .dr-tag { position: absolute; right: 26px; top: -30px; padding: 12px 20px 14px; background: var(--clay); color: #fff; font-size: 13px; border-radius: 2px; transform: translateY(10px); opacity: 0; box-shadow: 0 8px 18px rgba(31, 29, 27, .28); transition: transform .5s cubic-bezier(.2, .8, .2, 1), opacity .3s; }
.dr-tag b { display: block; font: 400 30px/1 "Instrument Serif", serif; }
.is-held .dr-tag { opacity: 1; transform: none; }
""")
s=s.replace("  .dr-tag::before { left: 10px; }\n","").replace("padding: 7px 12px 7px 28px; font-size: 12px;","padding: 7px 12px 8px; font-size: 12px;")
R("border-radius: 4px; background: var(--ink); color: var(--linen); font-size: 12px; line-height: 1.35;","border-radius: 2px; background: var(--ink); color: var(--linen); font-size: 12px; line-height: 1.35;")
R("border: 0; border-radius: 4px; background: var(--clay-dark); color: #fff;","border: 0; border-radius: 99px; background: var(--clay-dark); color: #fff;")
R(".dr-foot { padding-top",".is-tight .dr-list li b { font-size: 18px; line-height: 1.05; }\n.is-tight .dr-list li span { font-size: 11px; line-height: 1.2; }\n.dr-foot { padding-top")
cut("  .dr-pile { right: 14px;","  .dr-well { border-width","  .dr .dr-pile { right: 16px; bottom: auto; top: 14px; width: 34vw; }\n")
R("  .dr-well { border-width: 0 8px 7px; }\n","  .dr-well::before, .dr-well::after { inset: 0 8px 7px; }\n")
R("  .dr-front::before, .dr-front::after { width: 62px; height: 26px; bottom: 24px; }","  .dr-front::before, .dr-front::after { width: 38px; height: 38px; bottom: 20px; }")
R("  .dr-kit b { font-size: 17px; }","  .is-tight .dr-list li b { font-size: 17px; }\n  .is-tight .dr-list li span, .dr-foot [data-note] { display: none; }\n  .dr .dr-foot button { margin-top: 4px; }\n  .dr-foot { padding-top: 4px; }\n  .dr-total b { font-size: 30px; }\n  .dr-kit b { font-size: 17px; }")
R("  .dr-head { left: 14px; top: 20px; right: 35%; }\n  .dr-head h2 { font-size: min(12vw, 76px); line-height: .95; }\n  .dr-head p { margin-top: 10px; font-size: 13px; }","  .dr-head { left: 14px; top: 18px; right: 26%; }\n  .dr-head h2 { font-size: min(11vw, 76px); line-height: .95; }\n  .dr-head p { margin-top: 8px; font-size: 13px; max-width: 24ch; }")
open('variants.css','w').write(s)
