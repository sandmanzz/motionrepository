B='/Users/chandra/StockMotion/motions/ink-comic/'
def edit(name):
    s=open(B+name).read()
    def r(a,b,n=None):
        nonlocal s
        assert a in s,(name,a[:90]); s=s.replace(a,b)
    def save(): open(B+name,'w').write(s)
    def cut(a,b,new):
        nonlocal s
        i=s.index(a); j=s.index(b,i); s=s[:i]+new+s[j:]
    return r,cut,save
# ---- engine: four additive scene settings
r,cut,save=edit('motion.js')
r('''    "uniform float uLight; uniform vec4 uMark''','''    "uniform float uBare, uPhoto, uBLine, uBShadow;",                // no sky or ground; figure printed straight from the plate; small panel: outline px, shadow
    "uniform float uLight; uniform vec4 uMark''')
r('''    "  float lw = 3.0;",''','''    "  float lw = map.x > 0.5 ? uBLine : 3.0;",''')
r('''    "  return vec4(col, 1.0);",
    "}",

    // paper held''','''    "  return vec4(col, lw < 1.0 ? clamp(0.5 - sd, 0.0, 1.0) : 1.0);",   // without an outline the paper edge needs its own smoothing
    "}",

    // paper held''')
r('''    "  if (sd > lw) return vec4(0.0);",''','''    "  if (sd > max(lw, 0.5)) return vec4(0.0);",''')
r('''    "    float horizon = lo.y''','''    "    if (uBare < 0.5){",
    "    float horizon = lo.y''')
r('''    "    else col = mix(uGround, uInk, wind(px, lo, size, s8));",''','''    "    else col = mix(uGround, uInk, wind(px, lo, size, s8));",
    "    }",''')
r('''    "      vec4 e = engrave(uFigCrop.xy + fuv * uFigCrop.zw, px, s8, 1.0, 0.0);",
    "      col = mix(col, e.rgb, e.a);",''','''    "      vec2 at = uFigCrop.xy + fuv * uFigCrop.zw;",
    "      if (uPhoto > 0.5){ vec4 t = texture2D(uPlate, at); col = t.rgb + col * (1.0 - t.a); }",      // premultiplied
    "      else { vec4 e = engrave(at, px, s8, 1.0, 0.0); col = mix(col, e.rgb, e.a); }",''')
r('''    "  vec4 fb = frame(''','''    "  if (uBShadow > 0.0){",                                          // a loose sheet: soft shadow to the lower right
    "    vec2 o = vec2(10.0, 22.0), x = normalize(uB1 - uB0), y = normalize(uB3 - uB0), q = px - o - (uB0 + uB2) * 0.5;",
    "    vec2 r = abs(vec2(dot(q, x), dot(q, y))) - vec2(length(uB1 - uB0), length(uB3 - uB0)) * 0.5 + 26.0;",
    "    col = mix(col, uInk, uBShadow * exp(-pow(length(max(r, 0.0)) / 24.0, 2.0)));",
    "  }",
    "  vec4 fb = frame(''')
r('''    plate: null,        // canvas or URL aligned with image: flat colours, image then only carries light and dark''','''    plate: null,        // canvas or URL aligned with image: the colours, image then only carries light and dark''')
r('''{ x, y, w, h (centre + size), rot, curve, sag, t, crop, sky }''','''{ x, y, w, h (centre + size), rot, curve, sag, t, crop, sky, line, shadow }''')
r('''    figure: [0, 0, 0, 0], figureCrop: [0, 0, 1, 1],
''','''    figure: [0, 0, 0, 0], figureCrop: [0, 0, 1, 1],
    photo: 0,                       // 1 prints the figure as it is on the plate, not engraved
    bare: 0,                        // 1 leaves sky and ground out: the paper (and page) shows behind the figure
''')
r('''"uLight", "uMark",''','''"uBare", "uPhoto", "uBLine", "uBShadow", "uLight", "uMark",''')
r('''o.plate && texture(1, o.plate, false)''','''o.plate && texture(1, o.plate, true)''')
r('''      gl.uniform1f(U.uLight, v("light"));''','''      gl.uniform1f(U.uBare, v("bare")); gl.uniform1f(U.uPhoto, o.plate ? v("photo") : 0);
      gl.uniform1f(U.uLight, v("light"));''')
r('''gl.uniform1f(U.uCT, 0);
''','''gl.uniform1f(U.uCT, 0);
      gl.uniform1f(U.uBLine, L && L.line != null ? L.line : 3); gl.uniform1f(U.uBShadow, L && L.shadow || 0);
''')
save()
# ---- the sauce
open(B+'sauce.js','w').write('''/*
 * Ink Comic — artwork for the "Name your poison" variant, composed from two photos (a chilli and a bottle) as two
 * printing plates that share one layout:
 *   tone    only light and dark; the shader turns it into hatching, solid ink and pen lines
 *   colour  only colour; the shader lays it underneath, slightly out of register
 * The label (chillies, lettering) is engraved. The bottle is not: it stands on the colour plate as a photo.
 *
 *   InkComicSauce(done)   done(art) once both photos are in
 *   art.paint({ heat, time, sauce, who, number, price, still })   redraws both plates
 *   art.tone, art.colour   canvases      art.BOTTLE, art.LABEL   crops in 0..1 (x, y, w, h)
 *   art.box(x, y, w, h)    where the bottle crop goes so that the bottle itself fills x, y, w, h (the rest is shadow)
 */
(function (global) {
  "use strict";

  var W = 1420, H = 1140, LW = 780, LH = 808, BW = 300, BH = 1079, BX = LW + 80, SIDE = 240;
  var WIN = [44, 106, 692, 456];                             // the picture window on the label
  var CREAM = "#fff3df", INK = "#2b1610", MUSTARD = "#f2b705";
  // the chillies of the fan, in the order they arrive: one for mild, five for lava
  var FAN = [0, 1, -1, 2, -2], OPEN = 15, LEAN = -33;

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  /* colour at p on a list of [position, hex] stops */
  function ramp(stops, p) {
    var i = 1;
    while (i < stops.length - 1 && p > stops[i][0]) i++;
    var a = stops[i - 1], b = stops[i], k = clamp01((p - a[0]) / (b[0] - a[0])), c = rgb(a[1]), d = rgb(b[1]);
    return c.map(function (v, j) { return lerp(v, d[j], k); });
  }
  function css(c) { return "rgb(" + c.map(Math.round).join(",") + ")"; }
  /* a chilli ripens as it gets hotter, and so does the sauce */
  var RIPE = [[0, "#8a9a1c"], [.3, "#ee9a12"], [.58, "#dc2a14"], [1, "#c40f0c"]];

  function plate(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function load(name) { var img = new Image(); img.src = "assets/" + name + ".webp"; return img.decode().then(function () { return img; }); }

  /* the photo of the chilli taken apart: its light (from the channel that carries it) and its green stalk */
  function separate(photo) {
    var w = photo.width, h = photo.height, light = plate(w, h), stalk = plate(w, h), g = light.getContext("2d"), s = stalk.getContext("2d");
    g.drawImage(photo, 0, 0);
    var a = g.getImageData(0, 0, w, h), b = s.createImageData(w, h), p = a.data, q = b.data;
    for (var i = 0; i < p.length; i += 4) {
      var green = p[i + 1] > p[i] * .78, v = green ? p[i + 1] * 1.5 : p[i] * .8 + p[i + 1] * .5;
      v = Math.pow(clamp01((v - 66) / 160), 1.15) * 255;
      if (green) { q[i] = p[i]; q[i + 1] = p[i + 1]; q[i + 2] = p[i + 2]; q[i + 3] = p[i + 3]; }
      p[i] = p[i + 1] = p[i + 2] = v;
    }
    g.putImageData(a, 0, 0); s.putImageData(b, 0, 0);
    return { light: light, stalk: stalk };
  }

  function studio(chilliPhoto, bottlePhoto) {
    var tone = plate(W, H), colour = plate(W, H), T = tone.getContext("2d"), C = colour.getContext("2d"), lastHeat = -1;
    var parts = separate(chilliPhoto), cw = chilliPhoto.width, ch = chilliPhoto.height, skin = plate(cw, ch), K = skin.getContext("2d");

    function both(fn) { fn(T); fn(C); }

    /* the same photo in the colour of this heat; the stalk stays green */
    function ripen(heat) {
      K.globalCompositeOperation = "copy"; K.drawImage(chilliPhoto, 0, 0);
      K.globalCompositeOperation = "hue"; K.fillStyle = css(ramp(RIPE, heat)); K.fillRect(0, 0, cw, ch);
      K.globalCompositeOperation = "soft-light"; K.fillStyle = "rgba(255,255,255,.45)"; K.fillRect(0, 0, cw, ch);      // the ink will darken it
      K.globalCompositeOperation = "destination-in"; K.drawImage(chilliPhoto, 0, 0);
      K.globalCompositeOperation = "source-over"; K.drawImage(parts.stalk, 0, 0);
    }

    function bottle(heat) {
      C.clearRect(LW, 0, W - LW, H);
      C.save(); C.translate(BX + BW / 2, BH * .985);         // its shadow on the table: tight at the base, long to the right
      [[.2, 1.75, .085, .3], [.04, .62, .032, .62]].forEach(function (s) {
        C.save(); C.translate(s[0] * BW, 0); C.scale(s[1] * BW * .62, s[2] * BW);
        var g = C.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, "rgba(43,22,16," + s[3] + ")"); g.addColorStop(.5, "rgba(43,22,16," + s[3] * .5 + ")"); g.addColorStop(1, "rgba(43,22,16,0)");
        C.fillStyle = g; C.beginPath(); C.arc(0, 0, 1, 0, 7); C.fill(); C.restore();
      });
      C.restore();
      var b = plate(BW, BH), g = b.getContext("2d");
      g.drawImage(bottlePhoto, 0, 0, BW, BH);
      g.globalCompositeOperation = "hue"; g.fillStyle = css(ramp(RIPE, heat));
      g.fillRect(0, BH * .185, BW, BH * .362); g.fillRect(0, BH * .833, BW, BH * .13);                                   // sauce above and below the paper
      g.globalCompositeOperation = "destination-in"; g.drawImage(bottlePhoto, 0, 0, BW, BH);
      C.drawImage(b, BX, 0);
    }

    function chillies(heat, time, still) {
      var x = WIN[0] + 46, y = WIN[1] + WIN[3] - 26, s = lerp(1.12, .98, heat);
      for (var i = FAN.length - 1; i >= 0; i--) {
        var k = i ? clamp01((heat * 5 - i) / .7) : 1;
        if (!k) continue;
        var shiver = still ? 0 : Math.sin(time * 41 + i * 2.1) * heat * heat * 1.6, a = (LEAN + FAN[i] * OPEN * (.6 + .4 * k) + shiver) * Math.PI / 180, size = s * (.35 + .65 * k) * (1 - i * .035);
        both(function (g) { g.save(); g.translate(x, y); g.rotate(a); g.scale(size, size * (i % 2 ? .94 : 1)); });
        T.shadowColor = "rgba(0,0,0,.75)"; T.shadowBlur = 16; T.shadowOffsetX = 5; T.shadowOffsetY = 16;                  // each lies on the one behind
        T.drawImage(parts.light, 0, -ch * .22); C.drawImage(skin, 0, -ch * .22);
        both(function (g) { g.restore(); });
      }
    }

    /* ---------- lettering ---------- */
    function words(text, x, y, size, max, align) {
      T.font = "400 " + size + "px 'Archivo Black', sans-serif";
      size = Math.min(size, size * max / T.measureText(text).width);
      T.font = "400 " + size + "px 'Archivo Black', sans-serif";
      T.textAlign = align || "left"; T.textBaseline = "alphabetic"; T.fillStyle = "#000";
      T.fillText(text, x, y);
    }

    function label(o) {
      var l = WIN[0], r = WIN[0] + WIN[2], mid = LW / 2;
      T.fillStyle = "#fff"; T.fillRect(0, 0, LW, LH); C.fillStyle = CREAM; C.fillRect(0, 0, LW, LH);
      words("Patty Club", l, 80, 38, 380);
      words("Hot sauce", r, 80, 38, 300, "right");
      // the window is a hole in the light plate: the shader's own smoke and fire show through it
      T.clearRect(WIN[0], WIN[1], WIN[2], WIN[3]);
      C.fillStyle = css(ramp(RIPE, o.heat)); C.fillRect(WIN[0], WIN[1], WIN[2], WIN[3]);
      both(function (g) { g.save(); g.beginPath(); g.rect(WIN[0], WIN[1], WIN[2], WIN[3]); g.clip(); });
      chillies(o.heat, o.time, o.still);
      both(function (g) { g.restore(); });
      words(o.sauce, mid, 676, 118, WIN[2], "center");
      C.fillStyle = MUSTARD; C.fillRect(l, 712, WIN[2], 60);
      if (o.number) {
        words(o.number, l + 20, 754, 32, 170);
        words(o.who, mid, 754, 32, 320, "center");
        words(o.price, r - 20, 754, 32, 150, "right");
      } else words(o.who, mid, 754, 32, WIN[2] - 60, "center");
    }

    return {
      tone: tone, colour: colour, ramp: ramp,
      BOTTLE: [(BX - 80) / W, 0, (80 + BW + SIDE) / W, 1], LABEL: [0, 0, LW / W, LH / H],
      bottleAspect: BW / BH, labelAspect: LW / LH,
      box: function (x, y, w, h) { return [x - w * 80 / BW, y, w * (80 + BW + SIDE) / BW, h * H / BH]; },
      paint: function (o) {
        if (Math.abs(o.heat - lastHeat) > .004) { ripen(o.heat); bottle(o.heat); lastHeat = o.heat; }
        label(o);
      }
    };
  }

  global.InkComicSauce = function (done) {
    Promise.all([load("chilli"), load("hot-sauce")]).then(function (p) { done(studio(p[0], p[1])); });
  };
})(window);
''')
# ---- food variant
r,cut,save=edit('variants.js')
r(''' *   food      name your poison: a hot sauce label. The heat slider drives the ink itself, from calm engraving to
 *             smoke, flame and a rattling panel; then the label is pressed onto the bottle (Patty Club)''',''' *   food      name your poison: a hot sauce label. The heat slider drives the ink itself, from one calm engraved
 *             chilli to five in smoke and flame; then the label is pressed onto a real bottle (Patty Club)''')
r('''  /* the scene burns down from a sunny kitchen to a night fire */
  var SKY = [[0, "#f2b705"], [.5, "#ee8a18"], [.8, "#98260f"], [1, "#4a120c"]];
  var SMOKE = [[0, "#fff3df"], [.45, "#fff3df"], [.85, "#d0603a"], [1, "#8a3322"]];''','''  /* the room and the window on the label burn down from midday to embers */
  var ROOM = [[0, "#f4c22b"], [.5, "#ef9a1d"], [.8, "#8e2413"], [1, "#3f100b"]];
  var SKY = [[0, "#f6cf52"], [.5, "#f0a52a"], [.8, "#7d1c0e"], [1, "#380c08"]];
  var SMOKE = [[0, "#fff3df"], [.45, "#ffe7c2"], [.85, "#b8432a"], [1, "#7a2318"]];''')
cut('''      var add = q("[data-add]"), warning''','''      var press = 0, pressing''','''      var add = q("[data-add]"), warning = q(".np-warning"), status = q("[data-status]"), page = document.createElement("canvas");
      var reduced = isReduced(), sc = scope(), art = null, api = null, alive = true;
      var goal = reduced ? OPENING : 0, heat = goal, touched = reduced, shown = null, warned = 0, clock = 0;
''')
r('''      var S = { figureCrop: art.BOTTLE, horizon: .8, colors: {}, hatch: [1, 1, 0, 1], flow: [0, 0], offset: [0, 0], figure: [0, 0, 0, 0], caption: 0 };
      var L = S.label = { crop: art.LABEL, sky: true };
''','''      var S = { bare: 1, photo: 1, colors: {}, hatch: [1, 1, 0, 1], flow: [0, 0], offset: [0, 0], caption: 0 };
      var L = S.label = { sky: true, line: 0 };
''')
cut('''        if (tall) {
          var top''','''      /* ---------- the ink follows''','''        if (tall) {
          var top = Math.max(q("[data-title]").offsetTop + q("[data-title]").offsetHeight, warning.offsetTop + warning.offsetHeight) + 14;
          var low = Math.min(mix.hidden ? 1e5 : mix.offsetTop, order.hidden ? 1e5 : order.offsetTop) - 16, room = low - top;
          G.lh = Math.min(room * .96, w * .7 / art.labelAspect); G.lx = w * .41; G.ly = top + room / 2;
          G.bh = room * 1.02; G.bx = w * .885; G.by = low - G.bh * .99;
          G.eh = Math.min(room * 1.9, w * 2.6); G.ex = w * .5; G.ey = top + room * .5 - G.eh * .69;
          G.table = low - 34;
        } else {
          G.lh = Math.min(h * .7, w * .36); G.lx = w * .6; G.ly = h * .5;
          G.bh = h * .86; G.bx = w * .895; G.by = h * .925 - G.bh;
          G.eh = Math.min(h * 1.56, w * 1.1); G.ex = w * .69; G.ey = h * .945 - G.eh;
          G.table = h * .8;
        }
        stage(w, h);
      }
      /* the studio: light from the upper left on a wall that rolls into a table. Laid over the room colour */
      function stage(w, h) {
        page.width = Math.round(w / 2); page.height = Math.round(h / 2);
        var c = page.getContext("2d"), g;
        c.scale(.5, .5);
        g = c.createRadialGradient(w * .42, h * .2, 0, w * .42, h * .2, Math.max(w, h) * .75);
        g.addColorStop(0, "rgba(255,246,222,.34)"); g.addColorStop(1, "rgba(255,246,222,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
        g = c.createLinearGradient(0, G.table - h * .16, 0, h);
        g.addColorStop(0, "rgba(43,22,16,0)"); g.addColorStop(.42, "rgba(43,22,16,.17)"); g.addColorStop(.6, "rgba(43,22,16,.08)"); g.addColorStop(1, "rgba(43,22,16,.2)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
        if (api) api.refresh("page");
      }

''')
r('''        if (next === shown) return;
        shown = next; dirty = true;''','''        root.classList.toggle("is-hot", goal > .66);
        if (next === shown) return;
        shown = next; dirty = true;''')
r('''        if (!touched && v.time > .7) {''','''        clock = v.time;
        if (!touched && v.time > .7) {''')
r('''S.hatch[1] = lerp(.2, 9, h2) + shake * 8; S.hatch[2] = lerp(-.07, .15, heat); S.hatch[3] = lerp(.3, 3, heat);''','''S.hatch[1] = lerp(.2, 5, h2) + shake * 6; S.hatch[2] = lerp(-.1, .04, heat); S.hatch[3] = lerp(.3, 2.4, heat);''')
r('''S.hatch[0] = lerp(.74, 1.5, heat);''','''S.hatch[0] = lerp(.7, 1.05, heat);''')
r('''        S.clouds = lerp(.88, 1, heat) + shake * .25;
        S.flame = clamp01((heat - .42) / .58) * (1 + shake * .35);''','''        S.clouds = lerp(.7, .96, heat) + shake * .2;
        S.flame = clamp01((heat - .42) / .58) * (1 + shake * .3);''')
r('''        S.offset[0] = (rnd(beat) - .5) * 4 * wild + heat * 5; S.offset[1] = heat * -4;
''','''        S.offset[0] = (rnd(beat) - .5) * 3 * wild + heat * 3; S.offset[1] = heat * -2;
''')
r('''        S.colors.sky = art.ramp(SKY''','''        S.colors.paper = art.ramp(ROOM, heat).map(unit);
        S.colors.sky = art.ramp(SKY''')
r('''jx = (rnd(beat + 9) - .5) * wild * 9;''','''jx = (rnd(beat + 9) - .5) * shake * 7;''')
r('''        S.figure[0] = bx - bw / 2; S.figure[1] = by; S.figure[2] = bw; S.figure[3] = bh;''','''        S.figure = art.box(bx - bw / 2, by, bw, bh);''')
r('''bw * .97, go);''','''bw * .985, go);''')
r('''(rnd(beat + 3) - .5) * wild * 16, bx, go);''','''(rnd(beat + 3) - .5) * wild * 7, bx, go);''')
r('''(rnd(beat + 5) - .5) * wild * 12, by + bh * .682, go) - lift * G.lh * .12;''','''(rnd(beat + 5) - .5) * wild * 6, by + bh * .6885, go) - lift * G.lh * .1;''')
r('''        L.rot = lerp(-.06 + (rnd(beat + 7) - .5) * wild * .13, 0, go) - lift * .1;
        L.curve = wrap; L.sag = wrap * .05;''','''        L.rot = lerp((rnd(beat + 7) - .5) * wild * .035, 0, go) - lift * .05;
        L.curve = wrap; L.sag = 0; L.shadow = .34 * (1 - part(p, HIT - .2, HIT));''')
r('''      fit();
      name();
      api = InkComic.mount(root, {
        image: art.tone, plate: art.colour, levels: [0, 1], caption: shown.warn, scene: scene,
        colors: { ink: "#2b1610", tan: "#d9a77a", paper: "#fff3df", sky: "#f2b705", ground: "#fff3df", flameA: "#d7261e", flameB: "#f2b705" }
      });
      if (!api.type) { sc.end(); return without(root, "Our labels are engraved with WebGL2, and this browser has it switched off."); }
      slider.value''','''      name();
      InkComicSauce(function (a) {
        if (!alive) return;
        art = a; S.figureCrop = a.BOTTLE; L.crop = a.LABEL;
        fit();
        api = InkComic.mount(root, {
          image: art.tone, plate: art.colour, page: page, levels: [0, 1], caption: shown.warn, scene: scene,
          colors: { ink: "#2b1610", tan: "#d9a77a", paper: ROOM[0][1], sky: SKY[0][1], cloud: SMOKE[0][1], flameA: "#d7261e", flameB: "#f2b705" }
        });
        if (!api.type) { alive = false; sc.end(); without(root, "Our labels are engraved with WebGL2, and this browser has it switched off."); return; }
        root.classList.add("is-ready");
        sc.on(global, "resize", fit);
        if (document.fonts) Promise.all([document.fonts.load("400 40px 'Archivo Black'"), document.fonts.ready]).then(function () { if (alive) { fit(); dirty = true; } });
      });
      slider.value''')
r('''      sc.on(global, "resize", fit);
      if (document.fonts) Promise.all([document.fonts.load("400 40px 'Archivo Black'"), document.fonts.ready]).then(function () { if (api) { fit(); dirty = true; } });

''','')
r('''        warned = sc.later(function () { api.type(next.warn); sc.later(fit, 0); }''','''        warned = sc.later(function () { if (!api) return; api.type(next.warn); sc.later(fit, 0); }''')
r('''        if (pressing) return;
        touched''','''        if (pressing || !api) return;
        touched''')
r('''      return function () { sc.end(); api.destroy(); api = null; };''','''      return function () { alive = false; sc.end(); if (api) api.destroy(); };''')
r('clock = v.time;\n        ','')
r(', warned = 0, clock = 0;',', warned = 0;')
save()
r,cut,save=edit('variants.css')
cut("body[data-variant=\"food\"]","/* ============================== FASHION",'''body[data-variant="food"] { background: #f4c22b; }
.np { --np-fg: #2b1610; --np-on: #fff3df; --edge: clamp(16px, 4vw, 72px); position: relative; height: 100vh; height: 100svh; min-height: 640px; overflow: hidden; background: #f4c22b; color: var(--np-fg); font: 400 15px/1.45 "Space Mono", monospace; transition: color .5s; }
.np.is-hot { --np-fg: #fff3df; --np-on: #2b1610; }
.np *, .np *::before, .np *::after { box-sizing: border-box; }
.np [hidden] { display: none; }
.np h1, .np h2, .np p, .np dl, .np dd { margin: 0; }
.np-stage { position: absolute; inset: 0; height: 100%; opacity: 0; transition: opacity .5s; }
.np.is-ready .np-stage { opacity: 1; }
.np-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.np :focus-visible { outline: 2px solid var(--np-fg); outline-offset: 4px; }

.np-title, .np-mix, .np-order { position: absolute; left: var(--edge); width: min(31vw, 460px); }
.np-title { top: clamp(28px, 5vh, 56px); }
.np-title span { font-weight: 700; }
.np-title h1 { margin-top: clamp(16px, 4vh, 48px); font: 400 clamp(46px, 6vw, 112px)/.92 "Archivo Black", sans-serif; letter-spacing: -.045em; }
.np-mix, .np-order { bottom: clamp(40px, 8vh, 90px); }
.np-mix { display: grid; gap: 20px; transition: opacity .2s; }
.np-mix.is-busy { opacity: 0; pointer-events: none; }

.np-heat { display: grid; grid-template-columns: 1fr auto; }
.np-heat b, .np-name b { font-weight: 400; }
.np-heat output { font-weight: 700; }
.np-track { position: relative; grid-column: 1 / -1; display: block; height: 44px; margin-top: 2px; }
/* the scale is a wedge of hatching: thin lines at the mild end, solid at the other */
.np-track i { position: absolute; inset: 8px 0; clip-path: polygon(0 calc(100% - 1.5px), 100% 0, 100% 100%, 0 100%); background: linear-gradient(90deg, transparent 30%, var(--np-fg) 112%), repeating-linear-gradient(115deg, var(--np-fg) 0 1px, transparent 1px 5px); }
.np-track input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; appearance: none; -webkit-appearance: none; background: none; cursor: grab; touch-action: none; }
.np-track input:active { cursor: grabbing; }
.np-track input::-webkit-slider-thumb { appearance: none; -webkit-appearance: none; width: 28px; height: 28px; border: 0; border-radius: 50%; background: #d7261e; box-shadow: 0 0 0 4px #fff3df, 0 6px 14px rgba(43, 22, 16, .4); }
.np-track input::-moz-range-thumb { width: 28px; height: 28px; border: 0; border-radius: 50%; background: #d7261e; box-shadow: 0 0 0 4px #fff3df, 0 6px 14px rgba(43, 22, 16, .4); }
.np-name { display: grid; gap: 2px; }
.np-name input { width: 100%; height: 44px; padding: 0; border: 0; border-bottom: 1.5px solid var(--np-fg); border-radius: 0; background: none; color: inherit; font: 700 18px "Space Mono", monospace; }
.np-name input:focus-visible { outline: 0; box-shadow: 0 1.5px 0 var(--np-fg); }
.np-name input::placeholder { color: inherit; opacity: .75; font-weight: 400; }
.np button { width: 100%; min-height: 56px; border: 0; border-radius: 999px; background: var(--np-fg); color: var(--np-on); font: 400 17px/1.1 "Archivo Black", sans-serif; cursor: pointer; transition: background-color .3s, color .3s; }
.np button:hover { background: #d7261e; color: #fff; }
.np .np-again { min-height: 44px; margin-top: 6px; background: none; color: var(--np-fg); font: 400 15px "Space Mono", monospace; text-decoration: underline; text-underline-offset: 5px; }
.np .np-again:hover { background: none; color: var(--np-fg); text-decoration-thickness: 2px; }

.np-order h2 { font: 400 clamp(34px, 3.4vw, 60px)/.95 "Archivo Black", sans-serif; letter-spacing: -.035em; }
.np-order h2:focus { outline: none; }
.np-order dl { margin: 18px 0 22px; border-top: 1px solid currentColor; }
.np-order dl div { display: flex; justify-content: space-between; padding: 7px 0; border-bottom: 1px solid color-mix(in srgb, currentColor 35%, transparent); }
.np-order dd { font-weight: 700; }
.np-order p { min-height: 56px; display: grid; align-items: center; font-weight: 700; }
.np:has([data-order]:not([hidden])) .np-warning { visibility: hidden; }

/* the engine tilts its caption box by -.6deg; this one is plain type */
.np-warning.ic__caption { left: var(--edge); top: calc(clamp(28px, 5vh, 56px) + 1.45em + clamp(16px, 4vh, 48px) + clamp(46px, 6vw, 112px) * 2.76 + 20px); right: auto; bottom: auto; z-index: 1; max-width: none; padding: 0; border: 0; background: none; color: var(--np-fg); font: 400 15px/1.5 "Space Mono", monospace; letter-spacing: 0; rotate: .6deg; transition: color .5s; }

@media (max-width: 899px) {
  .np { --edge: 20px; font-size: 14px; }
  .np-title, .np-mix, .np-order { width: auto; right: var(--edge); }
  .np-title { top: 18px; }
  .np-title h1 { margin-top: 4px; font-size: min(9.4vw, 64px); white-space: nowrap; }
  .np-warning.ic__caption { top: calc(18px + 1.45em + 4px + min(9.4vw, 64px) + 10px); font-size: 13px; }
  .np-mix, .np-order { bottom: 104px; }
  .np-mix { gap: 8px; }
  .np-track { height: 40px; }
  .np-name { grid-template-columns: auto 1fr; align-items: center; gap: 14px; }
  .np-name input { height: 42px; }
  .np button { min-height: 50px; }
  .np-mix button { margin-top: 6px; }
  .np-order dl { display: grid; grid-template-columns: 1fr 1fr; gap: 0 20px; margin: 12px 0; }
  .np .np-again { margin-top: 0; }
}
@media (prefers-reduced-motion: reduce) { .np, .np-mix, .np-stage { transition: none; } }

''')
save()
