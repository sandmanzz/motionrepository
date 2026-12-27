/*
 * Dither Hand — concept variants. Same engine (an object cut into glyph cells, squares flying past, spectral streaks
 * at the edges, and press-and-hold driving one scaled clock), new forms. In both the object is a photograph: it starts
 * half in glyphs and resolves, cell by cell, into the real picture while you hold.
 *   original  the lab hand: hold for speed (AstroDither rebuild)
 *   food      hold to blend: the object is a blender and the clock is the blend timer. Holding runs the motor, the
 *             glyphs get finer and give way to the photo, and when you stop decides what ends up in the glass (Patty Club)
 *   fashion   foot on the pedal: the object is a sewing machine and the clock is its motor. A strip of cloth runs
 *             under the needle, every stitch is really placed, and too much pedal makes them wander (Second Seam)
 *
 * window.DitherHandVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  var PI2 = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ramp(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function isReduced() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function money(v) { return "£" + v.toFixed(2); }
  function hex(s) { return [1, 3, 5].map(function (i) { return parseInt(s.substr(i, 2), 16); }); }
  /* stray cells of the picture: small flat squares */
  var CELL = { verts: [-1, -1, 0, 1, 1, -1, 0, 1, 1, 1, 0, 1, -1, -1, 0, 1, 1, 1, 0, 1, -1, 1, 0, 1] };

  /* listeners and timers that all go away with one call */
  function scope() {
    var offs = [], timers = [];
    return {
      on: function (el, ev, fn, opt) { el.addEventListener(ev, fn, opt); offs.push(function () { el.removeEventListener(ev, fn, opt); }); },
      later: function (fn, ms) { timers.push(setTimeout(fn, ms)); },
      end: function () { timers.forEach(clearTimeout); offs.forEach(function (f) { f(); }); }
    };
  }

  /* Press-and-hold on a button and on the stage around it: mouse, touch, Space and Enter.
     A click that no pointer or key made (assistive tech) counts as a one-second press. */
  function holdable(sc, button, stage, set) {
    var id = null;
    function press(e) {
      if (id !== null || e.button > 0 || (e.currentTarget === stage && e.target.closest("button, a"))) return;
      id = e.pointerId;
      try { e.currentTarget.setPointerCapture(id); } catch (err) {}
      set(true);
    }
    function lift(e) { if (e.pointerId === id) { id = null; set(false); } }
    [button, stage].forEach(function (el) {
      sc.on(el, "pointerdown", press);
      sc.on(el, "pointerup", lift);
      sc.on(el, "pointercancel", lift);
      sc.on(el, "lostpointercapture", lift);
    });
    function isKey(e) { return e.code === "Space" || e.key === "Enter"; }
    sc.on(button, "keydown", function (e) { if (isKey(e)) { e.preventDefault(); if (!e.repeat) set(true); } });
    sc.on(button, "keyup", function (e) { if (isKey(e)) { e.preventDefault(); set(false); } });
    sc.on(button, "click", function (e) { if (e.detail === 0) { set(true); sc.later(function () { set(false); }, 1000); } });
    sc.on(button, "blur", function () { set(false); });
    sc.on(global, "blur", function () { id = null; set(false); });
    sc.on(stage, "contextmenu", function (e) { if (e.target.closest("[data-hold]")) e.preventDefault(); });   // long press on touch
  }

  /* a round contact shadow, drawn once and stretched under whatever stands on the table */
  function softShadow(rgb) {
    var cv = document.createElement("canvas"), c = cv.getContext("2d"), g = c.createRadialGradient(64, 64, 4, 64, 64, 64);
    cv.width = cv.height = 128;
    g.addColorStop(0, "rgba(" + rgb + ",.85)"); g.addColorStop(.45, "rgba(" + rgb + ",.5)"); g.addColorStop(1, "rgba(" + rgb + ",0)");
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    return cv;
  }

  /* pictures first, story second: run `then` when they are decoded, or after a short limit */
  function whenReady(srcs, ms, then) {
    var over = false, pics = srcs.map(function (src) { var im = new Image(); im.src = src; return im; });
    function go() { if (!over) { over = true; then(pics.map(function (im) { return im.complete && im.naturalWidth ? im : null; })); } }
    Promise.all(pics.map(function (im) { return im.decode().catch(function () {}); })).then(go);
    var t = setTimeout(go, ms);
    return function () { over = true; clearTimeout(t); };
  }

  /* the canvas is thrown away with the variant, so hand its GL context back at once */
  function unmount(api, host) {
    api.destroy();
    var c = host.querySelector("canvas"), gl = c && c.getContext("webgl2"), ext = gl && gl.getExtension("WEBGL_lose_context");
    if (ext) ext.loseContext();
  }

  /* ============================== ORIGINAL ============================== */
  var original = {
    id: "original", label: "Original",
    concept: "A dithered hand turns in a warp field; hold anywhere to speed time up, let go and it eases back",
    business: "Signal Lab — experiment page",
    html:
      '<section class="dh" data-dh aria-label="Rotating dithered hand in a warp field. Hold to speed up.">' +
        '<canvas class="dh-canvas" data-dh-canvas></canvas>' +
        '<div class="dh-hud dh-hud--top">' +
          '<div>@signal_ lab<span class="dh-sep"></span><span class="dh-bold">Learn more</span></div>' +
          '<div>Dither hand</div>' +
        '</div>' +
        '<div class="dh-hud dh-hud--bottom">' +
          '<div class="dh-num" data-dh-timer>00:00:000</div>' +
          '<div><button class="dh-speed" type="button" data-dh-speed>Hold for speed<span class="dh-sep"></span><span class="dh-num" data-dh-speed-value>1:00</span>x</button></div>' +
        '</div>' +
      '</section>',
    start: function (host) {
      var api = DitherHand.mount(host.querySelector("[data-dh]"));
      return function () { unmount(api, host); };
    }
  };

  /* ============================== FOOD ============================== */
  /* the blend clock decides. Upper limits in scaled seconds */
  var SHAKES = [
    { id: "whole",  until: 1.5, live: "Hold to blend.",     name: "Cold Fruit Salad", price: 4,
      note: "That was barely a rattle. It is whole strawberries, ice and ice cream in a tall glass. We'll put a fork in." },
    { id: "chunky", until: 8,   live: "Still chunky.",      name: "The Rubble", price: 4.5,
      note: "Lumps in every sip, and the ice still crunches. You get the wide straw and a spoon." },
    { id: "right",  until: 14,  live: "That looks right.",  name: "Strawberry Thick", price: 4.5,
      note: "Smooth, cold, a few pips. The straw stands up by itself. This is the one on the menu." },
    { id: "soup",   until: 1e9, live: "That's soup now.",   name: "Pink Soup", price: 3.5,
      note: "The motor warmed it and the ice is gone. It tastes fine. Drink it fast, and take a pound off." }
  ];
  function shakeFor(units) { return SHAKES.filter(function (s) { return units < s.until; })[0]; }

  /* The picture: two photographs of one blender, before and after, and one of a tall glass. Points are in photo px
     (blender 396 x 866, glass 284 x 727). The jar is treated as a cylinder, so its contents can turn behind glass that
     stands still; the ribs and highlights of that glass are read off the second photograph. */
  var BW = 396, BH = 866, GW = 284, GH = 727, KNOB = [175, 711];
  var BLENDER = {
    declare:
      "uniform sampler2D uFull, uDone, uGlass; uniform vec4 uB, uG; uniform vec3 uPtr;\n" +       // x, y, scale; + dim, + how full
      "uniform float uSpin, uWhirl, uP, uSoup, uKnob, uR, uT, uFloor, uFlow;\n" +
      "const float PI=3.14159265; const vec2 BS=vec2(396.,866.), GS=vec2(284.,727.);\n",
    glsl:
      "vec2 wall(float y){ return vec2(35.+(y-118.)*.072, 318.-(y-118.)*.088); }\n" +             // inside of the jar, left and right
      // what is still whole at a place in the jar: colour, and how much of it is left (a)
      "vec4 fruit(vec2 at, float k){\n" +
      "  float phi=asin(clamp(at.x,-.999,.999)); vec4 sum=vec4(0.);\n" +
      "  for(int j=0;j<6;j++){\n" +
      "    float a=phi+uSpin+uWhirl*(.55*sin(at.y*7.)+.8*(float(j)/5.-.5));\n" +
      "    float p=PI*.5-abs(mod(a+PI*.5,2.*PI)-PI), v=clamp(at.y+uWhirl*.05*sin(a*2.+at.y*6.),.012,.985);\n" +   // the far half mirrors the near one
      "    float y=118.+v*394.; vec2 e=wall(y); float x=(e.x+e.y)*.5+sin(p)*.965*(e.y-e.x)*.5;\n" +
      "    float n=noise(vec2(p*2.6+9.,v*9.))*.62+noise(vec2(p*7.,v*22.))*.38;\n" +
      "    vec3 c=pic(uFull,vec2(x,y)/BS,k*(1.+2.*uWhirl)).rgb; float hi=max(c.r,max(c.g,c.b)), lo=min(c.r,min(c.g,c.b));\n" +
      "    n-=.3*(1.-smoothstep(.08,.2,(hi-lo)/max(hi,.01)))*(1.-smoothstep(.75,.9,lo));\n" +          // ice and bare glass go first
      "    sum+=vec4(c,1.)*(1.-smoothstep(n-.05,n+.05,pow(uP,1.6)*1.12-.06)); }\n" +
      "  return sum/6.; }\n" +
      "float gleam(sampler2D s, vec2 uv, vec3 c){ vec3 m=textureLod(s,uv,5.).rgb; return clamp(dot(c,vec3(1.))/max(dot(m,vec3(1.)),.1),.62,1.7); }\n" +
      "vec3 ripe(vec3 c){ return c*mix(vec3(.9,.68,.7),vec3(1.),smoothstep(0.,.9,uP))*mix(vec3(1.),vec3(.98,.76,.77),uSoup); }\n" +
      "vec4 blender(vec2 px){\n" +
      "  vec2 q=(px-uB.xy)/uB.z; float k=(1.+3.*uB.w)/uB.z; if(q.x<0.||q.y<0.||q.x>396.||q.y>866.) return vec4(0.);\n" +
      "  vec2 t=q-vec2(175.,711.); float d=length(t);\n" +
      "  if(d<50.){ float a=-uKnob*(1.-smoothstep(45.5,48.,d)); t=vec2(cos(a)*t.x-sin(a)*t.y, sin(a)*t.x+cos(a)*t.y); q=vec2(175.,711.)+t; }\n" +
      "  vec4 c=pic(uFull,q/BS,k); vec2 e=wall(q.y);\n" +
      "  float m=smoothstep(116.,124.,q.y)*(1.-smoothstep(505.,515.,q.y))*smoothstep(e.x-2.,e.x+4.,q.x)*(1.-smoothstep(e.y-4.,e.y+2.,q.x));\n" +
      "  if(m>0. && uP+abs(uSpin)>0.){\n" +
      "    vec2 at=vec2((q.x-(e.x+e.y)*.5)/((e.y-e.x)*.5),(q.y-118.)/394.);\n" +
      "    vec2 dq=vec2(q.x,mix(q.y,max(q.y,205.)+(q.y-205.)*.0,uSoup*step(q.y,205.)*.8));\n" +         // the foam goes when it is overdone
      "    vec4 f=fruit(at,k), z=pic(uDone,dq/BS,k); float g=mix(1.,gleam(uDone,q/BS,z.rgb),smoothstep(0.,.2,uP+uWhirl*.6));\n" +
      "    float lines=1.+uWhirl*.16*(noise(vec2(asin(clamp(at.x,-.99,.99))*3.+uSpin,at.y*26.+at.x*3.))-.5);\n" +
      "    c.rgb=mix(c.rgb, f.rgb*g+ripe(z.rgb)*lines*(1.-f.a), m); }\n" +
      "  c.rgb*=1.-.5*uB.w; return c; }\n" +
      "vec4 glass(vec2 px){\n" +
      "  vec2 q=(px-uG.xy)/uG.z; if(uG.w<=0.||q.x<0.||q.y<0.||q.x>284.||q.y>727.) return vec4(0.);\n" +
      "  vec4 c=pic(uGlass,q/GS,1./uG.z); if(c.a<.01) return c;\n" +
      "  float m=smoothstep(.05,.16,(c.r-(c.g+c.b)*.5)/c.a)*smoothstep(176.,190.,q.y)*(1.-smoothstep(560.,590.,q.y));\n" +
      "  if(m>0.){ float v=clamp((q.y-176.)/400.,0.,1.), h=mix(133.,64.,pow(v,1.5));\n" +
      "    vec4 f=fruit(vec2((q.x-141.)/h,.05+.9*v),1./uG.z); c.rgb=mix(c.rgb, f.rgb*gleam(uGlass,q/GS,c.rgb)+ripe(c.rgb)*(1.-f.a), m); }\n" +
      "  return c*step(hash(floor(px/uCell))*.22, uG.w*1.25-(1.-q.y/727.)); }\n" +
      // on its way from the jar to the glass it is loose cells again
      "vec4 stream(vec2 px){\n" +
      "  vec2 A=uB.xy+vec2(34.,112.)*uB.z, B=uG.xy+vec2(141.,150.)*uG.z; float t=(A.x-px.x)/max(A.x-B.x,1.); if(t<0.||t>1.) return vec4(0.);\n" +
      "  float y=mix(A.y,B.y,t*t*t)-sin(PI*t)*(A.x-B.x)*.22, w=mix(10.,34.,t)*uB.z*1.4, n=hash(vec2(floor(px.y/uCell),floor(t*34.-uT*15.)));\n" +
      "  float on=step(abs(px.y-y+(n-.5)*w),w)*step(1.-uFlow*.72,n); vec2 h=vec2(hash(floor(px/uCell)+floor(uT*9.)),n);\n" +
      "  return vec4(mix(pic(uFull,vec2(.2+.5*h.x,.2+.35*h.y),1.).rgb, ripe(pic(uDone,vec2(.2+.5*h.x,.24+.3*h.y),1.).rgb), step(h.y,.25+uP)),1.)*on; }\n" +
      "vec4 photo(vec2 px){\n" +
      "  vec4 c=blender(px);\n" +
      "  float dip=px.y-uFloor; if(dip>-6.*uB.z && c.a<.9){ grain*=4.; c=over(c, blender(vec2(px.x,2.*uFloor-px.y-8.*uB.z))*.3*(1.-smoothstep(0.,150.*uB.z,dip))); grain/=4.; }\n" +   // the steel gives a little of it back
      "  c=over(glass(px),c);\n" +
      "  if(uFlow>0. && c.a<.5) c=over(stream(px),c);\n" +
      "  return c; }\n" +
      "float reveal(vec2 px){\n" +
      "  vec2 q=(px-uB.xy)/uB.z; float d=length((q-vec2(175.,711.))*vec2(1.2,1.))+(noise(px*.022+vec2(0.,uT*.35))-.5)*130.;\n" +
      "  float r=smoothstep(uR+130.,uR-130.,d);\n" +
      "  r=max(r, smoothstep(uPtr.z,uPtr.z*.4,length(px-uPtr.xy)+(noise(px*.03-uT*.3)-.5)*uPtr.z*.5));\n" +
      "  if(uG.w>0.){ vec2 g=(px-uG.xy)/uG.z; grain=1.; if(g.x>0.&&g.y>0.&&g.x<284.&&g.y<727.&&pic(uGlass,g/GS,1./uG.z).a>.4) r=smoothstep(0.,.3,uG.w*1.62-.32-(1.-g.y/727.)); }\n" +
      "  return r; }\n"
  };
  /* coarse while there are lumps, fine once it is smooth: [blend seconds, cell px] */
  var GRIND = [[0, 8], [2, 7.5], [4.5, 7], [7, 6], [9.5, 5], [12, 4.5], [14.5, 5], [17, 6]];
  var IDLE = .2, POUR_END = 5;

  var food = {
    id: "food", label: "Food",
    concept: "Hold to blend. A photo comes out of the glyphs, and when you stop names the shake",
    business: "Patty Club — smash-burger delivery",
    html:
      '<div class="hb" data-hb>' +
        '<canvas class="hb-canvas" data-dh-canvas aria-hidden="true"></canvas>' +
        '<header class="hb-top"><span class="hb-logo">Patty Club</span><span>Shakes, till 2am</span></header>' +
        '<section class="hb-copy" data-copy>' +
          '<h1 data-title>Hold to blend.</h1>' +
          '<p data-intro>Strawberries, ice, two scoops. Stop when you like the look of it. The motor coasts, so let go a little early.</p>' +
        '</section>' +
        '<section class="hb-copy" data-verdict hidden>' +
          '<h2 data-name></h2><p data-note></p>' +
          '<button type="button" class="hb-btn" data-pour>Pour it</button><p class="hb-more" data-more></p>' +
        '</section>' +
        '<section class="hb-copy" data-served hidden>' +
          '<h2 data-served-name tabindex="-1"></h2><p data-served-note></p>' +
          '<div class="hb-row"><button type="button" class="hb-btn" data-order></button><button type="button" class="hb-btn hb-btn--line" data-again>Blend another</button></div>' +
        '</section>' +
        '<div class="hb-read" data-read>' +
          '<p class="hb-clock"><b data-clock>0.0</b><span>seconds blended</span></p>' +
          '<p class="hb-rpm"><b data-rpm>0</b> rpm</p>' +
          '<ol class="hb-zones"><li data-zone="chunky"><b>Chunky</b><span>under 8 s</span></li><li data-zone="right"><b>Just right</b><span>8 to 14 s</span></li><li data-zone="soup"><b>Soup</b><span>after 14 s</span></li></ol>' +
        '</div>' +
        '<button type="button" class="hb-hold" data-hold><span>Hold</span></button>' +
        '<div class="hb-sticker" data-sticker aria-hidden="true"><i>Patty Club</i><b data-sticker-name></b><span data-sticker-meta></span></div>' +
        '<p class="hb-sr" role="status" data-status></p>' +
      '</div>',
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var root = q("[data-hb]"), hold = q("[data-hold]"), title = q("[data-title]"), clock = q("[data-clock]"), rpm = q("[data-rpm]");
      var sticker = q("[data-sticker]"), status = q("[data-status]"), read = q("[data-read]"), order = q("[data-order]");
      var zones = Array.prototype.slice.call(host.querySelectorAll("[data-zone]"));
      var panels = { copy: q("[data-copy]"), verdict: q("[data-verdict]"), served: q("[data-served]") };
      var reduced = isReduced(), sc = scope();
      var phase = "blend", units = 0, spin = 0, whirl = 0, clock2 = 0, pourT = 0, cellNow = 0, clear = 0, shown = {}, G = {};
      var ptr = { x: 0, y: 0, r: 0, to: 0 };

      /* ---------- framing: the blender, then the glass in front with the blender behind it ---------- */
      function place() {
        var w = root.clientWidth, h = root.clientHeight, small = w < 900;
        G.w = w; G.h = h; G.small = small;
        G.floor = small ? h - 212 : h - Math.max(78, h * .108); G.top = small ? 264 : 28;
        G.cx = w * (small ? .5 : .7); G.grain = small ? .7 : clamp(h / 760, 1, 1.35);
        G.lens = small ? 60 : 105;
      }
      function pose() {
        var tall = G.floor - G.top, back = ramp(.1, 1.3, pourT), s = tall / BH * lerp(1, G.small ? .74 : .8, back);
        var cx = lerp(G.cx, G.w * (G.small ? .9 : .885), back), base = lerp(G.floor, G.floor - (G.small ? 14 : 22), back);
        var rattle = whirl * 1.1 * Math.sin(spin * 11);
        G.s = s; G.x = cx - 174 * s; G.y = base - BH * s;
        var gs = (tall - (G.small ? 4 : 10)) / GH; G.gs = gs; G.gx = lerp(G.cx, G.w * (G.small ? .4 : .655), back) - 141 * gs; G.gy = G.floor + 4 - GH * gs;
        u.uB = [G.x + rattle, G.y, s, ramp(2.6, 4.4, pourT)];
        u.uG = [G.gx, G.gy, gs, clamp((pourT - 1.1) / 2.6, 0, 1.6)];
        u.uFlow = ramp(.9, 1.3, pourT) * (1 - ramp(2.7, 3.3, pourT));
        u.uFloor = base; u.uSpin = spin; u.uWhirl = whirl; u.uT = reduced ? 0 : clock2;
        u.uP = clamp(units / 9.5, 0, 1); u.uSoup = ramp(14, 17, units);
        u.uKnob = lerp(0, 2.1, ramp(0, 5, G.drive || 0));
        // how far the photograph has come through: from the knob up, and it starts to fall apart again when it is overdone
        var far = pourT > 0 ? 1200 : lerp(350, 860, ramp(0, 8, units)) + 130 * whirl - 330 * u.uSoup * (1 - ramp(0, .5, pourT));
        clear = reduced || !clear ? far : clear + (far - clear) * .08;
        u.uR = clear;
        u.uPtr = [ptr.x, ptr.y, Math.max(ptr.r, .01)];
        return u;
      }
      var u = {};

      /* ---------- the kitchen: the pass behind the counter, out of focus, and the steel in front ---------- */
      var wall = { canvas: document.createElement("canvas"), rect: [0, 0, 1, 1], dirty: true }, photos = [];
      var shade = softShadow("8,3,2");
      var underBase = { canvas: shade, rect: [0, 0, 1, 1] }, underCup = { canvas: shade, rect: [0, 0, 1, 1] };
      var skin = { uFull: { source: null }, uDone: { source: null }, uGlass: { source: null } };

      function paintKitchen() {
        place();
        var w = G.w, h = G.h, k = Math.min(devicePixelRatio || 1, 1.5), small = G.small;
        var c = wall.canvas.getContext("2d"), top = G.floor - (small ? 58 : h * .098), x = G.cx, g;
        function wash(from, to, stops, box) {
          g = to.length === 2 ? c.createLinearGradient(from[0], from[1], to[0], to[1]) : c.createRadialGradient(from[0], from[1], 0, from[0], from[1], to[0]);
          stops.forEach(function (s, i) { g.addColorStop(i / (stops.length - 1), "rgba(" + s + ")"); });
          c.fillStyle = g; c.fillRect.apply(c, box);
        }
        wall.canvas.width = Math.round(w * k); wall.canvas.height = Math.round(h * k);
        c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingQuality = "high";
        c.fillStyle = "#1c0f0a"; c.fillRect(0, 0, w, h);
        // cover the wall, with the right-hand lamp up behind the blender's shoulder
        if (photos[0]) { var s = Math.max(w / photos[0].width, top / photos[0].height) * 1.02, dw = photos[0].width * s, dx = clamp(w * (small ? .84 : .93) - dw * .74, w - dw, 0); c.drawImage(photos[0], dx, top - photos[0].height * s, dw, photos[0].height * s); }
        wash([0, 0], [w, 0], small ? ["18,8,5,.55", "18,8,5,.55"] : ["18,8,5,.9", "18,8,5,.78", "18,8,5,.4", "18,8,5,.3", "18,8,5,.42"], [0, 0, w, top]);
        if (small) wash([0, 0], [0, top], ["18,8,5,.86", "18,8,5,.5", "18,8,5,.2"], [0, 0, w, top]);
        if (photos[1]) { c.fillStyle = "#1a0f0b"; c.fillRect(0, top, w, h - top); c.drawImage(photos[1], 0, top, Math.max(w, small ? 900 : w), small ? 170 : (h - top) * 1.35); } else { c.fillStyle = "#4b3a30"; c.fillRect(0, top, w, h - top); }
        wash([0, top], [0, h], small ? ["18,8,5,.35", "18,8,5,.6", "18,8,5,.86", "18,8,5,.9"] : ["18,8,5,.3", "18,8,5,.2", "18,8,5,.6"], [0, top, w, h - top]);
        if (!small) wash([0, 0], [w * .62, 0], ["18,8,5,.82", "18,8,5,.7", "18,8,5,0"], [0, top, w, h - top]);
        wall.rect = [0, 0, w, h]; wall.dirty = true;
        root.classList.toggle("is-small", small);
      }

      /* ---------- mount ---------- */
      paintKitchen();
      sc.on(global, "resize", function () { paintKitchen(); if (reduced) draw(); });   // before the engine's own resize work
      var api = DitherHand.mount(root, {
        photos: [{ declare: BLENDER.declare, glsl: BLENDER.glsl, textures: skin, uniforms: pose, paper: .92 }], layers: [wall, underBase, underCup],
        fit: function () { return { scale: 1, x: 0, y: 0, streak: .3 }; },
        cell: GRIND[0][1] * 1.35, cellMin: 2, bloom: 0, input: false, onFrame: frame,
        baseSpeed: IDLE, maxSpeed: 10, dust: 46, dustColors: ["#efc3c2", "#b51f17", "#f6e9cb", "#e38a8d"].map(hex),
        shard: CELL, shardSize: .7, streakGain: .3, aberration: .3, colors: { bg: hex("#1c0f0a") }
      });
      reduced = reduced || api.still;                                           // no WebGL2, no clock: step through it instead

      function text(el, key, v) { if (shown[key] !== v) { shown[key] = v; el.textContent = v; } }
      function show(name) { Object.keys(panels).forEach(function (k) { panels[k].hidden = k !== name; }); }

      function draw() {                                                          // reduced motion: one still at a time
        pose(); readouts(0); placeDom();
        api.render();
      }
      function placeDom() {
        var s = G.s, d = Math.max(122 * s, 64);
        hold.style.transform = "translate(" + (G.x + KNOB[0] * s).toFixed(1) + "px," + (G.y + KNOB[1] * s).toFixed(1) + "px) translate(-50%,-50%)";
        if (d !== shown.knob) { shown.knob = d; root.style.setProperty("--knob", d.toFixed(1) + "px"); }
        sticker.style.transform = "translate(" + (G.gx + 141 * G.gs).toFixed(1) + "px," + (G.gy + 366 * G.gs).toFixed(1) + "px) translate(-50%,-50%) scale(" + clamp(G.gs / (G.small ? .46 : .82), .7, 1.6).toFixed(3) + ")";
        underBase.rect = [G.x - 30 * s, u.uFloor - 40 * s, 560 * s, 76 * s];          // the light comes from the left
        var g = u.uG[3] > 0 ? G.gs * Math.min(u.uG[3], 1) : 0;
        underCup.rect = [G.gx + 141 * G.gs - 150 * g, G.floor - 30 * g, 400 * g, 50 * g];
      }
      function readouts(drive) {
        text(clock, "clock", units.toFixed(1));
        text(rpm, "rpm", String(Math.round(drive * 1500 / 100) * 100));
        var now = shakeFor(units);
        text(title, "title", now.live);
        if (shown.zone !== now.id) { shown.zone = now.id; zones.forEach(function (z) { z.classList.toggle("is-on", z.dataset.zone === now.id); }); }
        var cell = GRIND.filter(function (g) { return units >= g[0]; }).pop()[1] * G.grain;
        if (cell !== cellNow) { cellNow = cell; api.setCell(cell); }
      }

      function frame(dt, st) {
        var drive = Math.max(st.scale - IDLE, 0), stirring = phase === "blend" ? drive : 0;
        G.drive = stirring;
        units = Math.min(units + stirring * dt, 99.9);
        spin += Math.min(drive * 2.3, 15) * dt;
        whirl += (ramp(.3, 4.5, stirring) - whirl) * (1 - Math.exp(-4 * dt));
        clock2 += dt;
        ptr.r += (ptr.to - ptr.r) * (1 - Math.exp(-7 * dt));
        if (phase === "blend") {
          readouts(drive);
          if (!st.holding && drive < .06 && units > .3 && shown.judged !== units) judge();
        } else if (phase === "pour") {
          pourT = Math.min(pourT + dt, POUR_END);
          if (pourT >= POUR_END) serve();
        }
        placeDom();
      }

      /* ---------- the story ---------- */
      function setHold(on) {
        if (phase !== "blend") return;
        root.classList.toggle("is-holding", on);
        if (reduced) { if (on) { units = Math.min(units + 2.5, 20); draw(); judge(); } return; }
        if (on) show("copy");
        api.hold(on);
      }
      function judge() {
        var s = shakeFor(units), soup = s.id === "soup";
        shown.judged = units;
        q("[data-name]").textContent = s.name;
        q("[data-note]").textContent = s.note;
        q("[data-more]").textContent = soup ? "There is no un-blend button. We looked." : "Or hold again. It only gets smoother.";
        show("verdict");
        status.textContent = "Stopped at " + units.toFixed(1) + " seconds. " + s.name + ". " + s.note;
      }
      function pour() {
        var s = shakeFor(units);
        api.hold(false);
        phase = "pour";
        root.classList.add("is-pouring");
        hold.disabled = true;
        q("[data-sticker-name]").textContent = s.name;
        q("[data-sticker-meta]").textContent = units.toFixed(1) + " s, " + money(s.price);
        q("[data-served-name]").textContent = s.name;
        q("[data-served-note]").textContent = s.note;
        order.textContent = "Add to order " + money(s.price); order.disabled = false;
        panels.verdict.hidden = true;
        read.hidden = true;
        if (reduced) { pourT = POUR_END; draw(); serve(); }
      }
      function serve() {
        phase = "served";
        root.classList.add("is-served");
        show("served");
        q("[data-served-name]").focus({ preventScroll: true });
      }
      function again() {
        phase = "blend"; units = 0; pourT = 0; spin = 0; whirl = 0; shown.judged = null;
        root.classList.remove("is-pouring", "is-served");
        hold.disabled = false; read.hidden = false;
        show("copy");
        status.textContent = "Fresh jug. Hold to blend.";
        hold.focus({ preventScroll: true });
        if (reduced) draw();
      }

      holdable(sc, hold, root, setHold);
      sc.on(root, "pointermove", function (e) { var b = root.getBoundingClientRect(); ptr.x = e.clientX - b.left; ptr.y = e.clientY - b.top; ptr.to = e.pointerType === "mouse" ? G.lens : 0; });   // the picture also comes clear under the hand
      sc.on(root, "pointerleave", function () { ptr.to = 0; });
      sc.on(q("[data-pour]"), "click", pour);
      sc.on(q("[data-again]"), "click", again);
      sc.on(order, "click", function () {
        order.disabled = true;
        order.textContent = "Added to your order";
        status.textContent = shakeFor(units).name + " is on your order.";
        q("[data-again]").focus({ preventScroll: true });
      });
      if (reduced) {
        hold.firstChild.textContent = "Press";
        q("[data-intro]").textContent = "Strawberries, ice, two scoops. Each press blends it a little more. Stop when you like the look of it.";
      }
      draw();
      var stopLoading = whenReady(["assets/kitchen.webp", "assets/counter.webp", "assets/blender-full.webp", "assets/blender-shake.webp", "assets/shake-glass.webp"], 4000, function (pics) {
        photos = pics; skin.uFull.source = pics[2]; skin.uDone.source = pics[3]; skin.uGlass.source = pics[4];
        paintKitchen(); if (reduced) draw();
        root.classList.add("is-ready");
      });

      return function () { stopLoading(); sc.end(); unmount(api, host); };
    }
  };

  /* ============================== FASHION ============================== */
  /* The picture: one photograph of a cast-iron machine, taken apart. `uBody` is the machine without its moving parts,
     `uParts` holds those: needle bar with its screws, presser foot, take-up lever, the post on the head, presser bar and
     needle. Points are in px of the photograph; the needle comes down at NEEDLE. */
  var NEEDLE = [132, 458], MW = 707;
  var MACHINE = {
    declare:
      "uniform sampler2D uBody, uParts; uniform vec3 uM, uPtr; uniform float uLift, uSpin, uR, uT, uLoose;\n" +
      "const float PI=3.14159265;\n" +
      "vec4 part(vec2 q, vec4 a, vec2 at){ vec2 p=q-at; if(p.x<0.||p.y<0.||p.x>a.z||p.y>a.w) return vec4(0.); return pic(uParts,(a.xy+p)/vec2(300.,110.),1.4/uM.z); }\n" +
      "float reveal(vec2 px){\n" +
      "  vec2 q=(px-uM.xy)/uM.z; float n=noise(px*.022+vec2(uT*.3,0.)), d=length(q-vec2(131.,400.))+(n-.5)*150.;\n" +
      "  float r=smoothstep(uR+140.,uR-140.,d)-uLoose*(.35+.5*noise(px*.012-uT*1.7));\n" +             // over the limit the picture shakes loose
      "  return max(r, smoothstep(uPtr.z,uPtr.z*.4,length(px-uPtr.xy)+(n-.5)*uPtr.z*.5)); }\n",
    body:
      "vec4 photo(vec2 px){\n" +
      "  vec2 q=(px-uM.xy)/uM.z, s=q; if(q.x<0.||q.y<0.||q.x>707.||q.y>512.) return vec4(0.);\n" +
      "  if(q.x>491.&&q.x<558.&&q.y>21.&&q.y<100.){ float a=asin((q.x-524.5)/33.8)-uSpin*.3; s.x=524.5+33.*sin(PI*.5-abs(mod(a+PI*.5,2.*PI)-PI)); }\n" +   // the spool gives thread
      "  vec2 e=(q-vec2(648.,203.))/vec2(23.,114.); float r=length(e), glint=0.;\n" +
      "  if(r<1.&&q.x>648.){ float t=mod(atan(e.y,e.x)-uSpin+PI*.25,PI*.5)-PI*.25; s=vec2(648.,203.)+r*vec2(cos(t),sin(t))*vec2(23.,114.); }\n" +    // spokes
      "  vec2 w=(q-vec2(663.,203.))/vec2(43.,136.); if(length(w)<1.05&&r>1.&&q.x>640.) glint=.16*(noise(vec2(atan(w.y,w.x)*5.-uSpin*5.,3.))-.5);\n" +               // and light running round the rim
      "  vec4 b=pic(uBody,s/vec2(707.,512.),1.4/uM.z); if(r<1.&&r>.9&&q.x>648.) b=mix(b,pic(uBody,q/vec2(707.,512.),1.4/uM.z),smoothstep(.9,.98,r)); b.rgb*=1.+glint*min(abs(uSpin),1.);\n" +
      "  vec4 post=q.y<80.?part(vec2(q.x,min(q.y+uLift,74.)),vec4(190.,2.,36.,36.),vec2(112.,42.)):vec4(0.);\n" +
      "  float a=.12*sin(uSpin)+.02; vec2 p=q-vec2(159.,251.7); p=vec2(cos(a)*p.x-sin(a)*p.y, sin(a)*p.x+cos(a)*p.y)+vec2(159.,251.7);\n" +
      "  vec4 lever=length(q-vec2(159.,251.7))>27.5?part(p,vec4(128.,0.,56.,110.),vec2(156.,126.)):vec4(0.);\n" +
      "  return over(lever,over(b,post)); }\n",
    // everything that comes down on the cloth
    foot:
      "vec4 photo(vec2 px){\n" +
      "  vec2 q=(px-uM.xy)/uM.z, up=q+vec2(0.,uLift); if(q.x<20.||q.y<330.||q.x>300.||q.y>520.) return vec4(0.);\n" +
      "  vec2 h=(q-vec2(143.,464.))/vec2(27.,6.), g=(q-vec2(150.,470.))/vec2(110.,30.);\n" +
      "  vec4 c=vec4(0.,0.,0.,.55*exp(-dot(h,h)*1.4)+.2*exp(-dot(g,g)*1.5));\n" +
      "  if(q.y<337.8) return vec4(0.);\n" +
      "  c=over(part(q,vec4(232.,2.,9.,86.),vec2(116.,338.)),c);\n" +
      "  c=over(part(up,vec4(248.,2.,6.,66.),vec2(129.,394.)),c);\n" +
      "  c=over(part(up,vec4(2.,2.,72.,88.),vec2(98.,334.)),c);\n" +
      "  return over(part(q,vec4(80.,2.,42.,50.),vec2(110.,414.)),c); }\n"
  };

  /* one strip, three jobs. Everything along the strip is in cloth units (1 = 1 px on a desktop) */
  var HALF = 95, START = 400, STITCH = 17, SPARE = 560, CROOKED = 4;
  var JOBS = [
    { id: "hem",    name: "Shirt hem",   from: START, to: 980,  limit: 900, max: "any speed",  tip: "Straight line. Put your foot down.", a: 26, b: 26 },
    { id: "pocket", name: "Torn pocket", from: 980, to: 1620, limit: 450, max: "under 450",  tip: "Two corners. Half pedal, then ease off.", a: -40, b: -40 },
    { id: "curve",  name: "Elbow patch", from: 1620, to: 2260, limit: 240, max: "under 240",  tip: "Tight curve. Tap the pedal, don't hold it.", a: -42, b: 42 }
  ];
  var JOIN = 80, LAST = JOBS[2].to, LENGTH = LAST + SPARE;
  var CROP = [START - 70, LAST + 70];                         // where the finished piece is cut out of the strip

  /* the line to follow: how far across the strip it runs at each point along it */
  function lineAt(x) {
    var j = x < JOBS[1].from ? 0 : x < JOBS[2].from ? 1 : 2, job = JOBS[j], t = clamp((x - job.from - (j ? JOIN : 0)) / (job.to - job.from - (j ? JOIN : 0)), 0, 1);
    if (j && x < job.from + JOIN) return lerp(JOBS[j - 1].b, job.a, ramp(0, 1, (x - job.from) / JOIN));
    if (j === 0) return job.a;
    if (j === 1) return lerp(-40, 48, ramp(.04, .27, t) * (1 - ramp(.73, .96, t)));
    return -42 * Math.cos(t * Math.PI * 3);
  }
  var WARN = 170;                                             // the next job is announced this far ahead, in time to lift your foot
  function jobAt(x) { return x < JOBS[0].to ? 0 : x < JOBS[1].to ? 1 : 2; }

  var FABRICS = { denim: "assets/fab-denim.webp", wool: "assets/fab-wool.webp", tweed: "assets/fab-tweed.webp", oxford: "assets/fab-oxford.webp", linen: "assets/fab-linen.webp", curtain: "assets/curtain.webp", stitch: "assets/stitch.webp" };
  var RES = 1.5, FLAT = .66;                                   // strip pixels per cloth unit; how much the lens flattens cloth lying on the table

  /* the strip before anybody sewed on it */
  function paintStrip(c, img) {
    var x, w;
    function fill(name, scale, turn) {
      var im = img[name];
      if (!im) return { denim: "#4a6484", wool: "#d9cbb0", tweed: "#8d877c", oxford: "#93a0c4" }[name];
      var p = c.createPattern(im, "repeat");
      p.setTransform(new DOMMatrix().rotate(turn || 0).scale(scale));
      return p;
    }
    function under(from, to, side) {                         // everything on one side of the line
      c.beginPath(); c.moveTo(from, side * (HALF + 9));
      for (x = from; x <= to; x += 4) c.lineTo(x, lineAt(x) + side * -11);
      c.lineTo(to, side * (HALF + 9)); c.closePath();
    }
    c.setTransform(RES, 0, 0, RES, 0, (HALF + 10) * RES);
    c.clearRect(0, -HALF - 10, LENGTH, 2 * HALF + 20);
    // outline: pinked ends, slightly worn long edges
    c.save(); c.beginPath(); c.moveTo(0, -HALF);
    for (x = 0; x <= LENGTH; x += 20) c.lineTo(x, -HALF + 1.6 * Math.sin(x * .31) + Math.sin(x * .113));
    for (w = -HALF, x = 0; w <= HALF; w += 9.5, x++) c.lineTo(LENGTH - (x % 2 ? 9 : 0), w);
    for (x = LENGTH; x >= 0; x -= 20) c.lineTo(x, HALF + 1.6 * Math.sin(x * .27) + Math.sin(x * .097));
    for (w = HALF, x = 0; w >= -HALF; w -= 9.5, x++) c.lineTo(x % 2 ? 9 : 0, w);
    c.closePath(); c.clip();

    c.fillStyle = fill("oxford", .5); c.fillRect(0, -HALF - 10, JOBS[1].from + JOIN / 2, 2 * HALF + 20);
    c.fillStyle = fill("denim", .62, 90); c.fillRect(JOBS[1].from + JOIN / 2, -HALF - 10, JOBS[2].from - JOBS[1].from, 2 * HALF + 20);
    c.fillStyle = fill("wool", .7, 90); c.fillRect(JOBS[2].from + JOIN / 2, -HALF - 10, LENGTH, 2 * HALF + 20);

    // hem: the lower edge is folded up, the stitches hold its raw edge down
    var hemTo = JOBS[1].from + JOIN / 2;
    c.save(); c.beginPath(); c.rect(0, -HALF, hemTo, 2 * HALF); c.clip();
    c.shadowColor = "rgba(31,29,27,.45)"; c.shadowBlur = 9; c.shadowOffsetY = -2;
    c.fillStyle = fill("oxford", .5, 180); c.fillRect(-20, 12, hemTo + 40, HALF + 20);
    c.shadowColor = "transparent";
    c.fillStyle = "rgba(244,242,240,.42)"; c.fillRect(-20, 12, hemTo + 40, HALF + 20);   // the wrong side of the cloth is paler
    c.restore();

    // pocket: its lower edge has come away, with the threads still hanging out
    var pf = JOBS[1].from + JOIN, pt = JOBS[1].to;
    c.save(); c.beginPath(); c.rect(pf - 8, -HALF - 10, pt - pf + 16, 2 * HALF + 20); c.clip();
    c.save(); c.shadowColor = "rgba(8,12,24,.75)"; c.shadowBlur = 12; c.shadowOffsetY = 5;
    under(pf - 4, pt + 4, -1); c.fillStyle = fill("denim", .5, 84); c.fill(); c.restore();
    under(pf - 4, pt + 4, -1); c.fillStyle = "rgba(206,222,240,.3)"; c.fill();
    c.strokeStyle = "rgba(240,238,230,.8)"; c.lineWidth = 1.2; c.beginPath();
    for (x = pf + 150; x < pt - 150; x += 6) { w = lineAt(x) + 11; c.moveTo(x, w - 2); c.quadraticCurveTo(x + 5 * Math.sin(x), w + 6, x + 7 * Math.sin(x * 2.3), w + 9 + 6 * Math.abs(Math.sin(x * .7))); }
    c.stroke(); c.restore();

    // elbow patch: tweed on wool
    var cf = JOBS[2].from + JOIN, ct = JOBS[2].to;
    c.save(); c.shadowColor = "rgba(31,29,27,.5)"; c.shadowBlur = 8; c.shadowOffsetY = 2;
    under(cf - 30, ct + 26, 1); c.fillStyle = fill("tweed", .34); c.fill(); c.restore();

    // joins between the three pieces
    [JOBS[1].from + JOIN / 2, JOBS[2].from + JOIN / 2].forEach(function (s) {
      c.fillStyle = "rgba(20,18,16,.35)"; c.fillRect(s - 1.5, -HALF - 10, 3, 2 * HALF + 20);
      c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(s + 1.5, -HALF - 10, 6, 2 * HALF + 20);
    });
    // the strip lies on a table under a lamp: a little darker towards both long edges
    var g = c.createLinearGradient(0, -HALF, 0, HALF);
    g.addColorStop(0, "rgba(24,18,12,.16)"); g.addColorStop(.22, "rgba(255,248,235,.1)"); g.addColorStop(.7, "rgba(24,18,12,0)"); g.addColorStop(1, "rgba(24,18,12,.24)");
    c.fillStyle = g; c.fillRect(0, -HALF - 10, LENGTH, 2 * HALF + 20);
    // tailor's chalk: the line you are asked to follow
    c.setLineDash([9, 7]); c.lineWidth = 2; c.lineCap = "round";
    [[START, hemTo, "#ffffff"], [hemTo, JOBS[2].from + JOIN / 2, "#ffffff"], [JOBS[2].from + JOIN / 2, LAST, "#3f79b8"]].forEach(function (s) {
      c.strokeStyle = s[2]; c.beginPath();
      for (x = s[0]; x <= s[1]; x += 4) c.lineTo(x, lineAt(x));
      c.stroke();
    });
    c.setLineDash([]);
    c.fillStyle = "rgba(255,255,255,.92)"; c.font = "italic 38px 'Instrument Serif', serif"; c.textBaseline = "middle";
    c.translate(44, 0); c.scale(.74, 1); c.fillText("No. 118", 0, -56); c.fillText("hem, pocket, elbow", 0, -16);
    c.restore();
  }

  /* one stitch: a length of the photographed thread, pulled down into the cloth at both ends */
  function sewOne(c, a, b, thread) {
    var dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
    c.save();
    c.translate(a.x, a.y); c.rotate(Math.atan2(dy, dx));
    c.fillStyle = "rgba(20,14,10,.5)"; c.beginPath(); c.ellipse(l, .6, 2.4, 2, 0, 0, PI2); c.fill();
    c.globalAlpha = .45; c.filter = "none"; c.fillRect(2.5, 1.6, l - 4, 4); c.globalAlpha = 1;
    if (thread) c.drawImage(thread, .8, -4, l - 1.6, 7.6); else { c.fillStyle = "#c4512f"; c.fillRect(1.6, -2.4, l - 3.2, 4.8); }
    c.restore();
  }

  var REST = .15, SPM = 100;                                  // idle clock; stitches a minute per 1x of speed

  var fashion = {
    id: "fashion", label: "Fashion",
    concept: "Foot on the pedal. Every stitch is real; rush the curve and they wander",
    business: "Second Seam — buy, mend, resell",
    html:
      '<div class="fp" data-fp>' +
        '<canvas class="fp-canvas" data-dh-canvas aria-hidden="true"></canvas>' +
        '<header class="fp-top"><span class="fp-logo">Second Seam</span><span>The mending bench</span></header>' +
        '<section class="fp-copy" data-copy><h1>Foot on the pedal</h1><p data-intro>Three small repairs on one strip. Hold to sew, let go to slow down, follow the chalk.</p></section>' +
        '<ol class="fp-jobs" data-jobs>' + JOBS.map(function (j) {
          return '<li><b>' + j.name + '</b><span>' + j.max + '</span><i aria-hidden="true"><em></em></i></li>';
        }).join("") + '</ol>' +
        '<div class="fp-foot" data-foot>' +
          '<p class="fp-tip" data-tip></p>' +
          '<div class="fp-speed"><b data-spm>0</b><span>stitches a minute</span></div>' +
          '<div class="fp-gauge" aria-hidden="true"><i data-needle></i><u data-limit></u></div>' +
          '<button type="button" class="fp-pedal" data-hold><span data-pedal-label>Hold to&nbsp;sew</span></button>' +
          '<button type="button" class="fp-cut" data-cut hidden>Cut the cloth</button>' +
        '</div>' +
        '<section class="fp-label" data-label hidden>' +
          '<svg data-seam viewBox="0 0 400 26" preserveAspectRatio="none" aria-hidden="true"></svg>' +
          '<h2 tabindex="-1" data-label-title>Mended by you</h2>' +
          '<p class="fp-sum"><b data-total></b><span>stitches</span><b data-bad></b><span>crooked</span></p>' +
          '<ul data-per></ul><p data-comment></p>' +
          '<div class="fp-row"><button type="button" class="fp-btn" data-post>Post us yours, £14.00</button><button type="button" class="fp-btn fp-btn--line" data-again>Sew it again</button></div>' +
        '</section>' +
        '<p class="fp-sr" role="status" data-status></p>' +
      '</div>',
    start: function (host) {
      function q(s) { return host.querySelector(s); }
      var root = q("[data-fp]"), pedal = q("[data-hold]"), cut = q("[data-cut]"), foot = q("[data-foot]"), label = q("[data-label]"), copy = q("[data-copy]");
      var spmEl = q("[data-spm]"), needleEl = q("[data-needle]"), limitEl = q("[data-limit]"), tip = q("[data-tip]"), status = q("[data-status]"), post = q("[data-post]");
      var jobEls = Array.prototype.slice.call(q("[data-jobs]").children), bars = jobEls.map(function (li) { return li.querySelector("em"); });
      var reduced = isReduced(), sc = scope(), img = {}, shown = {};
      var phase, stitches, at, next, turns, wander, cutT, G = {}, clear = 0, loose = 0, time = 0, ptr = { x: 0, y: 0, r: 0, to: 0 };

      var strip = document.createElement("canvas"), sx = strip.getContext("2d");
      strip.width = LENGTH * RES; strip.height = (2 * HALF + 20) * RES;
      var cloth = { canvas: document.createElement("canvas"), rect: [0, 0, 1, 1], dirty: true }, cx = cloth.canvas.getContext("2d");
      var table = { canvas: document.createElement("canvas"), rect: [0, 0, 1, 1], dirty: true }, under = { canvas: softShadow("40,28,16"), rect: [0, 0, 1, 1] };

      function reset() {
        phase = "sew"; stitches = []; turns = 0; wander = 0; cutT = 0;
        at = { x: START, y: lineAt(START), off: 0 };
        next = plan(0);
        shown = {};
        paintStrip(sx, img);
        cloth.dirty = true;
      }

      /* ---------- layout: read once per load, resize and fonts-ready ---------- */
      function layout() {
        var w = root.clientWidth, h = root.clientHeight, small = w < 900, k = Math.min(devicePixelRatio || 1, 1.5);
        var cs = small ? clamp(w / 560, .67, 1) : clamp(h / 880, .78, 1);
        // on a phone or tablet the cloth sits right above the job list, with room for its widest swing
        G = { w: w, h: h, small: small, k: k, cs: cs, nx: w * (small ? .27 : .53), ny: small ? Math.max(h - 324 - 137 * cs, 250) : h * .6 };
        G.ms = Math.min((G.ny - (small ? 150 : 14)) / NEEDLE[1], (w - G.nx - (small ? 4 : 30)) / (MW - NEEDLE[0]));
        G.top = small ? 150 : 200; G.bottom = small ? Math.max(290, h * .36) : Math.max(190, h - G.ny - 60);
        cloth.canvas.width = Math.round(w * k); cloth.canvas.height = Math.round((G.top + G.bottom) * k);
        cloth.rect = [0, G.ny - G.top, w, G.top + G.bottom]; cloth.dirty = true;
        paintTable();
      }
      /* the bench: a linen cloth in front of a linen curtain, both photographed. The lamp stands on the upper left */
      function paintTable() {
        var c = table.canvas.getContext("2d"), y0 = G.ny - 92 * G.ms, g;
        function wash(x0, y0, r, a, b, box) { g = r ? c.createRadialGradient(x0, y0, 0, x0, y0, r) : c.createLinearGradient(0, x0, 0, y0); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect.apply(c, box); }
        table.canvas.width = Math.round(G.w * G.k); table.canvas.height = Math.round(G.h * G.k);
        c.setTransform(G.k, 0, 0, G.k, 0, 0); c.imageSmoothingQuality = "high";
        c.fillStyle = "#e4dccd"; c.fillRect(0, 0, G.w, G.h);
        if (img.curtain) { var s = Math.max(G.w / img.curtain.width, y0 / img.curtain.height); c.drawImage(img.curtain, 0, y0 - img.curtain.height * s, img.curtain.width * s, img.curtain.height * s); }
        c.fillStyle = "rgba(240,233,220,.5)"; c.fillRect(0, 0, G.w, y0);
        wash(0, y0, 0, "rgba(120,96,66,0)", "rgba(96,74,46,.26)", [0, 0, G.w, y0]);
        if (img.linen) { var p = c.createPattern(img.linen, "repeat"); p.setTransform(new DOMMatrix().translate(0, y0).scale(.5, .4)); c.fillStyle = p; } else c.fillStyle = "#cdc2b0";
        c.fillRect(0, y0, G.w, G.h - y0);
        wash(y0, y0 + 46, 0, "rgba(60,42,22,.5)", "rgba(60,42,22,0)", [0, y0, G.w, 46]);
        wash(y0, G.h, 0, "rgba(70,50,28,0)", "rgba(70,50,28,.26)", [0, y0, G.w, G.h - y0]);
        wash(G.w * .22, G.h * .1, Math.max(G.w, G.h) * .7, "rgba(255,250,238,.55)", "rgba(255,250,238,0)", [0, 0, G.w, G.h]);
        table.rect = [0, 0, G.w, G.h]; table.dirty = true;
      }

      /* ---------- sewing ---------- */
      /* where the needle will come down next: one stitch along the line, plus however far the cloth has slipped */
      function plan(spm) {
        var job = JOBS[jobAt(at.x)], n = stitches.length;
        var over = clamp(spm / job.limit - 1, 0, 1.5) * ramp(job.from, job.from + JOIN + 60, at.x);   // the join itself forgives
        var slip = (Math.sin(n * 1.13) + .7 * Math.sin(n * .47 + 1)) * 15 * over;
        wander += (slip - wander) * (over ? .6 : .35);
        var slope = (lineAt(at.x + 4) - lineAt(at.x)) / 4, step = STITCH * (1 + .3 * over);
        var x = Math.min(at.x + step / Math.sqrt(1 + slope * slope), LAST);
        return { x: x, y: lineAt(x) + clamp(wander, -26, 26), off: wander };
      }
      function stitch(spm) {
        sewOne(sx, at, next, img.stitch);
        stitches.push({ job: jobAt(at.x), off: next.off, to: next });
        at = next;
        if (at.x >= LAST) { finish(); return false; }
        var j = jobAt(at.x + WARN);
        if (j !== shown.job) announce(j);
        next = plan(spm);
        return true;
      }
      function announce(j) {
        shown.job = j;
        tip.textContent = reduced ? "Next: " + JOBS[j].name.toLowerCase() + "." : JOBS[j].tip;
        limitEl.style.transform = "translateX(" + (JOBS[j].limit / 900 * 100) + "%)";
        jobEls.forEach(function (li, i) { li.classList.toggle("is-on", i === j); li.classList.toggle("is-done", i < j); });
        status.textContent = "Job " + (j + 1) + " of 3. " + JOBS[j].name + ". " + (reduced ? "" : JOBS[j].tip);
      }

      var bag = {};
      function uniforms() {
        var a = turns * PI2, out = ramp(0, 1, cutT), s = G.ms * lerp(1, G.small ? .8 : .9, out);
        var x = lerp(G.nx, G.small ? G.w * 1.4 : G.w * .52, out), y = lerp(G.ny, G.ny - (G.small ? 0 : 26), out);
        G.at = [x - NEEDLE[0] * s, y - NEEDLE[1] * s, s];
        bag.uM = G.at; bag.uSpin = a;
        bag.uLift = phase === "sew" ? 9.5 * (1 - Math.cos(a)) : 17;               // down on every whole turn
        bag.uT = reduced ? 0 : time; bag.uLoose = loose;
        bag.uR = clear; bag.uPtr = [ptr.x, ptr.y, Math.max(ptr.r, .01)];
        return bag;
      }

      /* ---------- the cloth: under the needle, then cut off and laid out ---------- */
      function drawCloth() {
        var f = ramp(.2, .8, turns % 1), out = ramp(0, 1, cutT), H = 2 * HALF + 20, s = G.cs;
        var px = lerp(at.x, next.x, f), py = lerp(at.y, next.y, f);               // it only moves while the needle is up
        cx.setTransform(G.k, 0, 0, G.k, 0, 0);
        cx.clearRect(0, 0, G.w, G.top + G.bottom);
        cx.shadowColor = "rgba(31,29,27,.35)"; cx.shadowBlur = 14 * G.k; cx.shadowOffsetY = 5 * G.k;
        JOBS.forEach(function (j, i) {
          var a = i ? j.from + JOIN / 2 : out ? CROP[0] : 0, b = i < 2 ? JOBS[i + 1].from + JOIN / 2 : out ? CROP[1] : LENGTH, w = b - a;
          function h0(k1) { return G.h - 92 - H * k1 - G.ny; }                    // clear of the bottom edge
          var x = G.nx + (a - px) * s, y = G.top + (-HALF - 10 - py) * s * FLAT, k = s, tall = lerp(FLAT, 1, out);
          if (out) {
            // laid out: one strip where there is room, otherwise one piece under the other
            var k1 = G.small ? Math.min((G.w - 32) / 740, (G.bottom + 20) / 3 / H) : (G.w - 80) / (CROP[1] - CROP[0]);
            var x1 = G.small ? (G.w - w * k1) / 2 : 40 + (a - CROP[0]) * k1, y1 = G.small ? G.top - 36 + i * H * k1 : G.top + Math.min(h0(k1), 60);
            x = lerp(x, x1, out); y = lerp(y, y1, out); k = lerp(k, k1, out);
          }
          if (x > G.w || x + w * k < 0) return;
          cx.drawImage(strip, a * RES, 0, w * RES, strip.height, x, y, w * k, H * k * tall);
        });
        if (out && out < 1) [[0, CROP[0], -1], [CROP[1], LENGTH, 1]].forEach(function (p) {      // what is left over goes its own way
          cx.drawImage(strip, p[0] * RES, 0, (p[1] - p[0]) * RES, strip.height, G.nx + (p[0] - px) * s + p[2] * out * G.w * 1.2, G.top + (-HALF - 10 - py) * s * FLAT, (p[1] - p[0]) * s, H * s * FLAT);
        });
        cx.shadowColor = "transparent";
        if (phase === "sew") {                                                    // the stitch being pulled tight right now
          cx.setTransform(G.k * s, 0, 0, G.k * s * FLAT, (G.nx - px * s) * G.k, (G.top - py * s * FLAT) * G.k);
          if (px - at.x > 3) sewOne(cx, at, { x: px, y: py }, img.stitch);
        }
        cloth.dirty = true;
      }

      function readouts(spm) {
        var r = Math.round(spm / 10) * 10, over = r > JOBS[shown.job].limit;
        if (r !== shown.spm) { shown.spm = r; spmEl.textContent = r; }
        if (over !== shown.over) { shown.over = over; foot.classList.toggle("is-over", over); }
        needleEl.style.transform = "scaleX(" + Math.min(spm / 900, 1).toFixed(3) + ")";
        JOBS.forEach(function (j, i) { bars[i].style.transform = "scaleX(" + clamp((at.x - j.from) / (j.to - j.from), 0, 1).toFixed(3) + ")"; });
      }

      function still() { clear = 1000; uniforms(); placeShadow(); api.render(); }   // reduced motion: one frame at a time
      function placeShadow() {
        var m = G.at, s = m[2];
        under.rect = [m[0] - 30 * s, m[1] + 470 * s, 820 * s, 74 * s];            // the light comes from the left
      }
      function frame(dt, st) {
        uniforms(); placeShadow();
        time += dt; ptr.r += (ptr.to - ptr.r) * (1 - Math.exp(-7 * dt));
        var drive = Math.max(st.scale - REST, 0), spm = drive * SPM;
        // the photograph comes through while the machine runs, and shakes loose again above the limit
        var far = phase === "sew" ? lerp(330, 860, ramp(20, 200, spm)) : 1000, over = phase === "sew" ? ramp(1, 1.5, spm / JOBS[shown.job].limit) : 0;
        clear += (far - clear) * (1 - Math.exp(-(far > clear ? 3 : .8) * dt)); loose += (over - loose) * (1 - Math.exp(-5 * dt));
        if (phase === "sew") {
          if (spm > 1) {
            var before = Math.floor(turns);
            turns += spm / 60 * dt;
            for (var n = Math.floor(turns) - before; n > 0; n--) if (!stitch(spm)) break;
            drawCloth();
          }
          if (phase === "sew") readouts(spm);
        } else if (phase === "cut" && cutT < 1) {
          cutT = Math.min(cutT + dt / 1.5, 1);
          drawCloth();
          if (cutT === 1) showLabel();
        }
      }

      /* ---------- the story ---------- */
      function setHold(on) {
        if (phase !== "sew") return;
        pedal.classList.toggle("is-down", on);
        if (!reduced) { api.hold(on); return; }
        if (!on) return;                                                          // standing still: a press sews one whole job, at its own pace
        var j = shown.job;
        while (phase === "sew" && jobAt(at.x) === j) { turns += 1; if (!stitch(0)) break; }
        drawCloth(); readouts(0); still();
      }
      function finish() {
        phase = "sewn"; turns = Math.ceil(turns);
        api.hold(false);
        next = at;
        pedal.classList.remove("is-down");
        pedal.hidden = true; cut.hidden = false;
        jobEls.forEach(function (li) { li.classList.remove("is-on"); li.classList.add("is-done"); });
        tip.textContent = "That's all three. Cut it off and see.";
        status.textContent = "All three jobs sewn. Cut the cloth.";
        drawCloth(); readouts(0);
        cut.focus({ preventScroll: true });
      }
      function cutOff() {
        phase = "cut";
        foot.hidden = true; q("[data-jobs]").hidden = true; copy.hidden = true;
        writeLabel();
        if (reduced) { cutT = 1; drawCloth(); still(); showLabel(); }
      }
      function writeLabel() {
        var bad = stitches.filter(function (s) { return Math.abs(s.off) > CROOKED; }), total = stitches.length, per = JOBS.map(function (j, i) {
          return { name: j.name, all: stitches.filter(function (s) { return s.job === i; }).length, bad: bad.filter(function (s) { return s.job === i; }).length };
        });
        var worst = per.slice().sort(function (a, b) { return b.bad - a.bad; })[0], share = bad.length / total;
        q("[data-total]").textContent = total;
        q("[data-bad]").textContent = bad.length;
        q("[data-per]").innerHTML = per.map(function (p) { return "<li><span>" + p.name + "</span><span>" + p.all + " sewn, " + (p.bad || "none") + " crooked</span></li>"; }).join("");
        q("[data-comment]").textContent = !bad.length ? "Every one on the chalk. Nobody will ever know it was torn." :
          share < .15 ? "It wobbles a little on the " + worst.name.toLowerCase() + ". It will hold for years." :
          "The " + worst.name.toLowerCase() + " went for a walk. It still holds, and now it is yours.";
        // the label is sewn on with the same hand: its seam is a sample of your own stitches
        var n = Math.min(34, total), d = "", x0 = 6, y0 = 13;
        for (var i = 0; i < n; i++) {
          var x1 = 6 + (i + 1) * 388 / n, y1 = 13 + stitches[Math.floor(i * total / n)].off * .42;
          d += '<image href="assets/stitch.webp" preserveAspectRatio="none" x="' + (x0 + .6).toFixed(1) + '" y="' + (y0 - 2.8).toFixed(1) + '" width="' + (Math.hypot(x1 - x0, y1 - y0) - 1.2).toFixed(1) + '" height="5.6" transform="rotate(' + (Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI).toFixed(1) + " " + x0.toFixed(1) + " " + y0.toFixed(1) + ')"/>';
          x0 = x1; y0 = y1;
        }
        q("[data-seam]").innerHTML = d;
      }
      function showLabel() {
        phase = "label";
        label.hidden = false;
        q("[data-label-title]").focus({ preventScroll: true });
        status.textContent = stitches.length + " stitches, " + q("[data-bad]").textContent + " crooked. " + q("[data-comment]").textContent;
      }
      function again() {
        reset();
        label.hidden = true; copy.hidden = false; foot.hidden = false; q("[data-jobs]").hidden = false;
        pedal.hidden = false; cut.hidden = true;
        post.disabled = false; post.textContent = "Post us yours, £14.00";
        announce(0); drawCloth(); readouts(0);
        if (reduced) still();
        pedal.focus({ preventScroll: true });
      }

      /* ---------- mount ---------- */
      var skin = { uBody: { source: null }, uParts: { source: null } };
      layout(); reset(); announce(0); drawCloth(); clear = 330;
      sc.on(global, "resize", function () { layout(); drawCloth(); if (reduced) still(); });       // before the engine's own resize work
      function pass(glsl, at) { return { declare: MACHINE.declare, glsl: glsl, textures: { uBody: skin.uBody, uParts: skin.uParts }, uniforms: uniforms, at: at, paper: .96, gamma: .72 }; }
      var api = DitherHand.mount(root, {
        photos: [pass(MACHINE.body, 2), pass(MACHINE.foot, 3)], layers: [table, under, cloth], fit: function () { return { scale: 1, x: 0, y: 0, streak: lerp(.3, .1, cutT) }; },
        cell: innerWidth < 900 ? 4 : clamp(innerHeight / 125, 5.5, 8), bloom: 0, input: false, onFrame: frame,
        baseSpeed: REST, maxSpeed: 9 + REST, holdRate: [.035, .16], holdTime: .5, releaseTime: .32,
        shard: CELL, shardSize: .55, dust: 22,
        dustColors: ["#b5532f", "#c79a45", "#fffaf0"].map(hex), streakGain: .16, aberration: .3, colors: { bg: hex("#e4dccd") }
      });
      reduced = reduced || api.still;                                           // no WebGL2, no clock: step through it instead
      readouts(0);

      // the photographs of the cloth: repaint with them, and put back whatever is already sewn
      var names = Object.keys(FABRICS);
      var stopLoading = whenReady(names.map(function (n) { return FABRICS[n]; }).concat("assets/machine.webp", "assets/machine-parts.webp"), 4000, function (pics) {
        names.forEach(function (n, i) { img[n] = pics[i]; });
        skin.uBody.source = pics[names.length]; skin.uParts.source = pics[names.length + 1];
        paintTable(); repaint();
        root.classList.add("is-ready");
      });
      function repaint() {
        paintStrip(sx, img);
        var a = { x: START, y: lineAt(START) };
        stitches.forEach(function (s) { sewOne(sx, a, s.to, img.stitch); a = s.to; });
        drawCloth();
        if (reduced) still();
      }

      holdable(sc, pedal, root, setHold);
      sc.on(root, "pointermove", function (e) { var b = root.getBoundingClientRect(); ptr.x = e.clientX - b.left; ptr.y = e.clientY - b.top; ptr.to = e.pointerType === "mouse" ? 110 : 0; });
      sc.on(root, "pointerleave", function () { ptr.to = 0; });
      sc.on(cut, "click", cutOff);
      sc.on(q("[data-again]"), "click", again);
      sc.on(post, "click", function () {
        post.disabled = true; post.textContent = "A prepaid bag is on its way";
        status.textContent = "A prepaid bag is on its way to you.";
        q("[data-again]").focus({ preventScroll: true });
      });
      if (reduced) {
        announce(0);
        q("[data-pedal-label]").textContent = "Press to sew";
        q("[data-intro]").textContent = "Three small repairs on one strip. Each press sews one of them, at the right speed.";
        still();
      }

      return function () { stopLoading(); sc.end(); unmount(api, host); };
    }
  };

  global.DitherHandVariants = [original, food, fashion];
})(window);
