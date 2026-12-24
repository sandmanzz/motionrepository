/*
 * Dither Hand — concept variants. Same engine (an SDF object ray-marched into glyph cells with its wireframe on
 * top, shards flying past, spectral streaks at the edges, and press-and-hold driving one scaled clock), new forms:
 *   original  the lab hand: hold for speed (AstroDither rebuild)
 *   food      hold to blend: the object is a blender and the clock is the blend timer. Holding runs the motor, the
 *             glyph cells get finer as it blends, and when you stop decides what ends up in the cup (Patty Club)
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
  function hex(s) { return s && [1, 3, 5].map(function (i) { return parseInt(s.substr(i, 2), 16); }); }
  function material(border, paper, line, mid, fill) { return { border: hex(border), paper: hex(paper), line: hex(line), mid: hex(mid), fill: hex(fill) }; }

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
  var BERRY = 0, ICE = 1, SCOOP = 2;
  /* what goes in, bottom to top: [kind, layer height, angle in turns, share of the way out to the glass] */
  var FILLING = [
    [SCOOP, .14, .30, 1], [BERRY, .14, .06, 1], [ICE, .15, .80, 1], [BERRY, .14, .55, 1],
    [ICE, .37, .19, 1], [BERRY, .39, .42, 1], [SCOOP, .38, .96, 1], [BERRY, .37, .70, 1],
    [BERRY, .62, .27, 1], [SCOOP, .64, .54, 1], [ICE, .61, .02, 1], [BERRY, .63, .79, 1],
    [ICE, .86, .36, .7], [BERRY, .88, .12, .8], [SCOOP, .86, .75, .6]
  ];
  var CHUNK = .142;                                 // radius of a whole piece, in model units
  var JUG_Y = .48, SPOUT = [-.44, 1.1], CUP_X = -.85, TILT = 1.25;
  function jugR(y) { return lerp(.27, .37, clamp(y / 1.1, 0, 1)); }
  function cupR(y) { return lerp(.17, .25, clamp(y / .62, 0, 1)); }

  /* the blend clock decides. Upper limits in scaled seconds */
  var SHAKES = [
    { id: "whole",  until: 1.5, live: "Hold to blend.",     name: "Cold Fruit Salad", price: 4,
      note: "That was barely a rattle. It is whole strawberries, ice and ice cream in a cup. We'll put a fork in." },
    { id: "chunky", until: 8,   live: "Still chunky.",      name: "The Rubble", price: 4.5,
      note: "Lumps in every sip, and the ice still crunches. You get the wide straw and a spoon." },
    { id: "right",  until: 14,  live: "That looks right.",  name: "Strawberry Thick", price: 4.5,
      note: "Smooth, cold, a few pips. The straw stands up by itself. This is the one on the menu." },
    { id: "soup",   until: 1e9, live: "That's soup now.",   name: "Pink Soup", price: 3.5,
      note: "The motor warmed it and the ice is gone. It tastes fine. Drink it fast, and take a pound off." }
  ];
  function shakeFor(units) { return SHAKES.filter(function (s) { return units < s.until; })[0]; }

  var BLENDER = {
    declare:
      "#define N " + FILLING.length + "\n" +
      "uniform vec4 uCh[N], uCt[N]; uniform vec3 uJug; uniform vec2 uTilt; uniform vec4 uCup; uniform vec3 uFrom, uTo;\n" +
      "uniform float uLevel, uVort, uSpin, uLump, uLid, uCap, uFlow;\n" +
      "vec3 toJug(vec3 p){ p-=uJug; return vec3(uTilt.x*p.x+uTilt.y*p.y, uTilt.x*p.y-uTilt.y*p.x, p.z); }\n" +
      "vec3 fromJug(vec3 p){ return vec3(uTilt.x*p.x-uTilt.y*p.y, uTilt.y*p.x+uTilt.x*p.y, p.z)+uJug; }\n",
    glsl:
      "float jugR(float y){ return mix(.27,.37,clamp(y/1.1,0.,1.)); }\n" +
      "float cupR(float y){ return mix(.17,.25,clamp(y/.62,0.,1.)); }\n" +
      "float tube(vec3 p, float r, float h){ return max(length(p.xz)-r, abs(p.y)-h); }\n" +
      "float ring(vec3 p, float R, float r){ return length(vec2(length(p.xz)-R, p.y))-r; }\n" +
      "float chunk(int i, vec3 p, float far){ vec4 c=uCh[i], t=uCt[i]; if(c.w<.012) return 9.; vec3 q=p-c.xyz;\n" +
      "  float l=length(q); if(l-1.5*c.w>far) return 9.;\n" +                    // too far away to matter
      "  q.xy=vec2(t.x*q.x+t.y*q.y, t.x*q.y-t.y*q.x); q/=c.w; float d;\n" +
      "  if(t.z<.5) d=min(smin(length(q-vec3(0.,.22,0.))-.74, length(q+vec3(0.,.62,0.))-.24, .55), length((q-vec3(0.,.92,0.))*vec3(1.,2.4,1.))-.55);\n" +
      "  else if(t.z<1.5){ q.xz=mat2(.8,.6,-.6,.8)*q.xz; d=rbox(q, vec3(.74), .14); }\n" +
      "  else d=length(q)-.98+.05*sin(q.x*6.)*sin(q.y*6.)*sin(q.z*6.);\n" +
      "  return d*c.w*.9; }\n" +
      "float base(vec3 p){ float f=1.-.5*max(p.y,0.); return rbox(vec3(p.x/f,p.y-.21,p.z/f), vec3(.42,.21,.36), .07)*.8; }\n" +
      "float dark(vec3 p, vec3 j){ float d=tube(p-vec3(0.,.44,0.), .3, .035);\n" +
      "  d=min(d, min(cap(j,vec3(.34,.98,0.),vec3(.57,.93,0.),.036), min(cap(j,vec3(.57,.93,0.),vec3(.54,.36,0.),.036), cap(j,vec3(.54,.36,0.),vec3(.28,.28,0.),.036))));\n" +
      "  vec3 l=j-vec3(0.,1.14+uLid,0.); return min(d, min(tube(l,.375,.03), tube(l-vec3(0.,.07,0.),.14,.05))); }\n" +
      "float steel(vec3 p, vec3 j){ vec2 s=vec2(cos(uSpin*3.),sin(uSpin*3.)); vec3 b=vec3(s.x*j.x+s.y*j.z, j.y-.05, s.x*j.z-s.y*j.x);\n" +
      "  return min(rbox(b,vec3(.18,.012,.03),.01), min(ring(j-vec3(0.,1.1,0.),.37,.016), ring(p-uCup.xyz-vec3(0.,.62,0.),.25,.013))); }\n" +
      "float shake(vec3 p, vec3 j){ float r=length(j.xz); vec2 s=vec2(cos(uSpin),sin(uSpin)); vec2 w=vec2(s.x*j.x+s.y*j.z, s.x*j.z-s.y*j.x);\n" +
      // the surface stays level with the world while the jug tilts, and sinks in the middle while the motor pulls
      "  float top=dot(j,vec3(uTilt.y,uTilt.x,0.))-uLevel+uVort*exp(-r*r*20.);\n" +
      "  float d=max(r-jugR(j.y)+.035, max(top*.7, .03-j.y));\n" +
      "  d-=uLump*sin(w.x*18.+j.y*6.)*sin(j.y*21.)*sin(w.y*18.)+uVort*.045*sin(w.x*10.+j.y*17.);\n" +
      "  vec3 c=p-uCup.xyz; if(uCup.w>.01) d=min(d, max(length(c.xz)-cupR(c.y)+.022, max(c.y-.03-.55*uCup.w, .03-c.y))-uLump*.5*sin(c.x*24.)*sin(c.y*24.)*sin(c.z*24.));\n" +
      "  if(uFlow>.001) d=min(d, cap(p,uFrom,uTo,uFlow*(.9+.25*sin(p.y*22.+uSpin*4.))));\n" +
      "  return d*.8; }\n" +
      "float straw(vec3 p){ vec3 c=p-uCup.xyz; return cap(c, vec3(.0,.12+uCap,.02), vec3(.13,1.02+uCap,.02), .024); }\n" +
      "float map(vec3 p){ vec3 j=toJug(p); float d=min(min(base(p),dark(p,j)), min(steel(p,j), min(shake(p,j),straw(p))));\n" +
      "  for(int i=0;i<N;i++) d=min(d, chunk(i,p,d)); return d; }\n" +
      "float material(vec3 p){ vec3 j=toJug(p); float d=base(p), m=0., e=dark(p,j); if(e<d){d=e;m=1.;} e=shake(p,j); if(e<d){d=e;m=2.;}\n" +
      "  e=steel(p,j); if(e<d){d=e;m=8.;} e=straw(p); if(e<d){d=e; m=fract(p.y*9.)<.5?0.:5.;}\n" +
      "  for(int i=0;i<N;i++){ e=chunk(i,p,d); if(e<d){ d=e; float k=uCt[i].z; m=k<.5?3.:k<1.5?4.:5.;\n" +
      "    if(k<.5){ vec3 q=p-uCh[i].xyz; if(uCt[i].x*q.y-uCt[i].y*q.x>uCh[i].w*.78) m=7.; } } }\n" +   // the green end of a strawberry
      "  return m; }\n" +
      "float glass(vec3 p){ vec3 j=toJug(p); float d=max(length(j.xz)-jugR(j.y), abs(j.y-.55)-.55);\n" +
      "  d=smin(d, cap(j,vec3(-.33,1.03,0.),vec3(-.42,1.09,0.),.045), .08);\n" +
      "  vec3 c=p-uCup.xyz; d=min(d, max(length(c.xz)-cupR(c.y), abs(c.y-.31)-.31));\n" +
      "  return min(d, max(length(c-vec3(0.,.62+uCap,0.))-.25, .62+uCap-c.y))*.9; }\n",
    glass: 6,
    // wire parts: 0 stands still, 1 the jug, 2 the lid, 3 the cup, 10+ the pieces of fruit and ice
    place:
      "vec3 place(vec3 p, float part){\n" +
      "  if(part<.5) return p; if(part<1.5) return fromJug(p); if(part<2.5) return fromJug(p+vec3(0.,uLid,0.)); if(part<3.5) return p+uCup.xyz;\n" +
      "  int i=int(part+.5)-10; vec4 t=uCt[i]; p*=uCh[i].w; return vec3(t.x*p.x-t.y*p.y, t.y*p.x+t.x*p.y, p.z)+uCh[i].xyz; }\n",
    bounds: [[-1.5, 0, -.45], [.95, 2.6, .45]],
    steps: 80
  };
  function blenderWire() {
    var K = DitherHand.wire, L = [];
    function add(a) { L.push.apply(L, a); }
    add(K.lathe([0, 0, 0], [[.27, .02], [.295, .28], [.32, .55], [.345, .82], [.37, 1.1]], 14, 1));
    add(K.lathe([0, 1.14, 0], [[.375, -.03], [.375, .03], [.14, .03], [.14, .12]], 14, 2));
    add(K.box([0, .21, 0], [.38, .19, .32], 0, 3));
    add(K.lathe([0, 0, 0], [[.17, .02], [.197, .21], [.223, .41], [.25, .62]], 12, 3));
    FILLING.forEach(function (f, i) {
      add(f[0] === BERRY ? K.lathe([0, 0, 0], [[.02, -.86], [.45, -.5], [.72, .1], [.6, .66], [.1, 1]], 7, 10 + i) :
        f[0] === ICE ? K.box([0, 0, 0], [.72, .72, .72], 10 + i, 1) :
        K.lathe([0, 0, 0], [[.4, -.88], [.86, -.45], [.97, 0], [.86, .45], [.4, .88]], 8, 10 + i));
    });
    return new Float32Array(L);
  }

  /* splashes and ice chips: small solid cubes, shaded per face ([x, y, z, shade] per vertex) */
  function cubeShard() {
    var v = [];
    [[0, 1, 2], [1, 2, 0], [2, 0, 1]].forEach(function (ax, n) {
      [1, -1].forEach(function (side) {
        var quad = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        if (side < 0) quad.reverse();
        [0, 1, 2, 0, 2, 3].forEach(function (k) {
          var p = [0, 0, 0];
          p[ax[0]] = side * .8; p[ax[1]] = quad[k][0] * .8; p[ax[2]] = quad[k][1] * .8;
          v.push(p[0], p[1], p[2], [.86, .74, 1][n]);
        });
      });
    });
    return { verts: v, cull: true };
  }

  var KITCHEN = [                                             // border, paper, line, mid, fill
    material("#9d140e", "#b51c14", "#ffc9b0", "#f2b705", "#d7261e"),   // 0 enamel
    material("#1c0d08", "#2b1610", "#a98672", "#6e4a3b", "#4a2b20"),   // 1 rubber, handle, lid
    material("#ef7f98", "#ff9db1", "#ffffff", "#ffd5dd", "#ffb4c4"),   // 2 shake
    material("#9c0d1c", "#c2162c", "#ffd27a", "#ff7d86", "#e42b40"),   // 3 strawberry
    material("#8cc3dc", "#c9e8f5", "#4f9fc4", "#ffffff", "#eaf8ff"),   // 4 ice
    material("#dfae4d", "#ffe6a3", "#c98f2b", "#fff6dc", "#fff0c2"),   // 5 ice cream
    material(null, null, "#9cc4cf", "#c4dfe6", "#a9d0da"),             // 6 glass: only its marks, no cell behind them
    material("#1f6b34", "#2d8a45", "#c8efb4", "#7ccf72", "#46a85a"),   // 7 leaf
    material("#7e7a76", "#a8a39d", "#f4f1ec", "#cfcac4", "#d9d5cf")    // 8 steel
  ];
  /* coarse while there are lumps, fine once it is smooth: [blend seconds, cell px] */
  var GRIND = [[0, 15], [2, 13], [4.5, 11], [7, 9], [9.5, 8], [12, 7], [14.5, 6], [17, 5]];
  var IDLE = .2, POUR_END = 5;

  var food = {
    id: "food", label: "Food",
    concept: "Hold to blend. The glyphs get finer, and when you stop names the shake",
    business: "Patty Club — smash-burger delivery",
    html:
      '<div class="hb" data-hb>' +
        '<canvas class="hb-canvas" data-dh-canvas aria-hidden="true"></canvas>' +
        '<header class="hb-top"><span class="hb-logo">Patty Club</span><span>Shakes, till 2am</span></header>' +
        '<section class="hb-copy" data-copy>' +
          '<h1 data-title>Hold to blend.</h1>' +
          '<p data-intro>Strawberries, ice, three scoops. Stop when you like the look of it. The motor coasts, so let go a little early.</p>' +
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
      var phase = "blend", units = 0, spin = 0, whirl = 0, sway = 0, pourT = 0, cellNow = 0, shown = {}, G = { grain: 1 };

      /* ---------- the numbers behind the picture ---------- */
      var ch = new Float32Array(FILLING.length * 4), ct = new Float32Array(FILLING.length * 4);
      var u = { uCh: ch, uCt: ct, uJug: [0, JUG_Y, 0], uTilt: [1, 0], uCup: [CUP_X, 0, 0, 0], uFrom: [0, 0, 0], uTo: [0, 0, 0],
        uLevel: 0, uVort: 0, uSpin: 0, uLump: 0, uLid: 0, uCap: 3, uFlow: 0 };

      function pose() {
        var T = pourT, up = ramp(.45, 1.35, T) * (1 - ramp(3.3, 4.1, T)), th = TILT * up, c = Math.cos(th), s = Math.sin(th);
        var flow = ramp(1.35, 3.1, T), full = lerp(.17, .84, ramp(0, 9, units)), size = clamp(1 - units / 15, 0, 1);
        u.uTilt = [c, s];
        // where the jug has to hang so its lip is above the cup
        u.uJug = [lerp(0, CUP_X - (SPOUT[0] * Math.cos(TILT) - SPOUT[1] * Math.sin(TILT)), up), lerp(JUG_Y, 1.02, up), 0];
        u.uLevel = T < 1.35 ? lerp(full, .03, up) : lerp(.03, -.42, flow);
        if (T > 3.3) u.uLevel = -1;
        u.uVort = whirl * .3;
        u.uSpin = spin;
        u.uLump = .024 * clamp(1 - units / 13, 0, 1) * clamp(units / 1.5, 0, 1);
        u.uLid = 6 * ramp(0, .7, T);
        u.uCup = [CUP_X - 3 * (1 - ramp(0, .8, T)), 0, 0, flow * .96];
        u.uCap = lerp(1.6, 0, ramp(3.5, 4.1, T));
        if (T < 3.4) u.uCap = 3;
        var lip = [u.uJug[0] + c * SPOUT[0] - s * SPOUT[1], u.uJug[1] + s * SPOUT[0] + c * SPOUT[1], 0];
        u.uFrom = lip;
        u.uTo = [CUP_X, .04 + .53 * flow, 0];
        u.uFlow = .045 * ramp(1.3, 1.5, T) * (1 - ramp(2.95, 3.15, T));

        FILLING.forEach(function (f, i) {
          var r = CHUNK * size * (f[0] === ICE ? .92 : f[0] === SCOOP ? 1.04 : 1), k = i * 4, loose = .7 + (i * .37 % 1) * .6;
          // at rest the pile sinks as the pieces shrink; with the motor on they ride the vortex round the wall
          var y = f[1] * lerp(1, full, 1 - size);
          y = lerp(y, clamp(full * (.25 + .7 * (i * .618 % 1)) + .06 * Math.sin(spin * .6 * loose + i), .05 + r, 1.02), whirl);
          var a = f[2] * PI2 + spin * loose, out = Math.max(jugR(y) - r, 0) * lerp(f[3], 1, whirl);
          var x = Math.sin(a) * out, z = Math.cos(a) * out, at = 1.5 + i / FILLING.length * 1.3;
          if (T > 0) {
            var slide = ramp(at - .5, at, T), fall = clamp((T - at) / .26, 0, 1);
            x = lerp(x, SPOUT[0], slide); y = lerp(y, SPOUT[1], slide); z *= 1 - slide;
            var wx = u.uJug[0] + c * x - s * y, wy = u.uJug[1] + s * x + c * y;
            var rc = Math.min(r, .085), cy = .07 + rc + (i / FILLING.length) * .4, cr = Math.max(cupR(cy) - rc - .004, 0);
            x = lerp(wx, CUP_X + Math.sin(a) * cr, fall); y = lerp(wy, cy, fall * fall); z = lerp(z, Math.cos(a) * cr, fall);
            r = lerp(r, rc, fall);
          } else y += JUG_Y;
          var spinTo = i * 1.7 + spin * loose * .8;
          if (f[0] === BERRY) spinTo = .5 * Math.sin(i * 2.4) + whirl * spinTo;       // berries lie readable until the motor takes them
          ch[k] = x; ch[k + 1] = y; ch[k + 2] = z; ch[k + 3] = r < .02 ? 0 : r;
          ct[k] = Math.cos(spinTo); ct[k + 1] = Math.sin(spinTo); ct[k + 2] = f[0];
        });
        return u;
      }

      /* ---------- framing: blender, then blender and cup, then the cup alone ---------- */
      function fit(v) {
        var small = v.w < 900, floor = v.h - (small ? 270 : 104), top = small ? 232 : 76, cx = v.w * (small ? .5 : .69);
        var tall = floor - top, wide = small ? v.w : v.w * .56;
        var A = { s: tall / 1.75, x: 0 }, B = { s: Math.min(tall / 2.0, wide / 2.15), x: -.44 }, C = { s: tall / (small ? 1.15 : 1.1), x: CUP_X };
        var b = ramp(0, .7, pourT), c = ramp(3.8, POUR_END, pourT);
        var s = lerp(lerp(A.s, B.s, b), C.s, c), x = lerp(lerp(A.x, B.x, b), C.x, c);
        var rattle = whirl * .0035 * Math.sin(spin * 11);
        if (!small) floor -= 24 * b;                                              // the cup stands clear of whatever sits at the bottom of the page
        G.grain = small ? .68 : 1;                                                // a smaller blender needs smaller cells to stay readable
        G.s = s; G.cx = cx - x * s; G.floor = floor;
        return { scale: s * v.unit, x: (G.cx - v.w / 2) * v.unit + rattle * s * v.unit, y: (v.h / 2 - floor) * v.unit };
      }

      /* ---------- the kitchen ---------- */
      var wall = { canvas: document.createElement("canvas"), rect: [0, 0, 1, 1], dirty: true };
      var shade = document.createElement("canvas");
      shade.width = shade.height = 64;
      (function () {
        var c = shade.getContext("2d"), g = c.createRadialGradient(32, 32, 4, 32, 32, 32);
        g.addColorStop(0, "rgba(94,56,0,.55)"); g.addColorStop(1, "rgba(94,56,0,0)");
        c.fillStyle = g; c.fillRect(0, 0, 64, 64);
      })();
      var underBase = { canvas: shade, rect: [0, 0, 1, 1] }, underCup = { canvas: shade, rect: [0, 0, 1, 1] };

      function paintKitchen() {
        var w = root.clientWidth, h = root.clientHeight, k = Math.min(devicePixelRatio || 1, 1.5), small = w < 900;
        var c = wall.canvas.getContext("2d"), t = small ? 47 : 82, top = h - (small ? 304 : 150), band = t * .5;
        wall.canvas.width = Math.round(w * k); wall.canvas.height = Math.round(h * k);
        c.setTransform(k, 0, 0, k, 0, 0);
        c.fillStyle = "#f1dfbd"; c.fillRect(0, 0, w, h);                          // grout
        for (var y = top - band - t, r = 0; y > -t; y -= t, r++) for (var x = -t * .5, n = 0; x < w; x += t, n++) {
          c.fillStyle = (n * 7 + r * 11) % 13 === 0 ? "#ffe7ab" : (n + r * 3) % 5 === 0 ? "#fff6e6" : "#fffaf0";
          c.fillRect(x + 1.5, y + 1.5, t - 3, t - 3);
        }
        for (x = -band * .5, n = 0; x < w; x += band, n++) { c.fillStyle = n % 2 ? "#d7261e" : "#fff3df"; c.fillRect(x + 1.5, top - band + 1.5, band - 3, band - 3); }
        c.fillStyle = "#f2b705"; c.fillRect(0, top, w, h - top);
        c.fillStyle = "#ffd34d"; c.fillRect(0, top, w, 7);
        wall.rect = [0, 0, w, h]; wall.dirty = true;
        root.classList.toggle("is-small", small);
      }

      /* ---------- mount ---------- */
      BLENDER.wire = BLENDER.wire || blenderWire();
      BLENDER.uniforms = pose;
      paintKitchen();
      sc.on(global, "resize", function () { paintKitchen(); if (reduced) draw(); });   // before the engine's own resize work
      var api = DitherHand.mount(root, {
        scene: BLENDER, palette: KITCHEN, layers: [wall, underBase, underCup], fit: fit, pitch: .1,
        yaw: function () { return .16 * Math.sin(sway * .5) * (1 - ramp(0, .7, pourT)); },
        cell: GRIND[0][1], cellMin: 3.4, bloom: 0, input: false, onFrame: frame,
        baseSpeed: IDLE, maxSpeed: 10, wireColor: hex("#7c3a2a"), wireAlpha: .3,
        dust: 220, dustColors: ["#ff9db1", "#d7261e", "#bfe3f2", "#ffe08a", "#ffb4c4", "#8fcbe4", "#f2b705"].map(hex),
        shard: cubeShard(), shardSize: 2.1, streakGain: .3, aberration: .7, colors: { bg: hex("#fffaf0") }
      });
      reduced = reduced || api.still;                                           // no WebGL2, no clock: step through it instead

      function text(el, key, v) { if (shown[key] !== v) { shown[key] = v; el.textContent = v; } }
      function show(name) { Object.keys(panels).forEach(function (k) { panels[k].hidden = k !== name; }); }

      function draw() {                                                          // reduced motion: one still at a time
        api.render();                                                            // also works out the framing the rest needs
        readouts(0);
        api.render();
        placeDom();
      }
      function placeDom() {
        var b = api.project([0, .21, .36]), s = G.s, c = api.project([CUP_X, .33, .2]);
        hold.style.transform = "translate(" + b[0].toFixed(1) + "px," + b[1].toFixed(1) + "px) translate(-50%,-50%)";
        sticker.style.transform = "translate(" + c[0].toFixed(1) + "px," + c[1].toFixed(1) + "px) translate(-50%,-50%) rotate(-4deg)";
        underBase.rect = [G.cx - s * .56, G.floor - s * .11, s * 1.12, s * .22];
        underCup.rect = [G.cx + u.uCup[0] * s - s * .27, G.floor - s * .06, s * .54, s * .12];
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
        units = Math.min(units + stirring * dt, 99.9);
        spin += Math.min(drive * 2.3, 15) * dt;
        whirl += (ramp(.3, 4.5, stirring) - whirl) * (1 - Math.exp(-4 * dt));
        sway += dt;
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
        q("[data-intro]").textContent = "Strawberries, ice, three scoops. Each press blends it a little more. Stop when you like the look of it.";
      }
      draw();

      return function () { sc.end(); unmount(api, host); };
    }
  };

  /* ============================== FASHION ============================== */
  var MACHINE = {
    declare: "uniform vec2 uWheel; uniform float uBar, uFoot;\n",
    glsl:
      "float drum(vec3 p, float r, float h){ return max(length(p.xz)-r, abs(p.y)-h); }\n" +
      "float body(vec3 p){ float d=rbox(p-vec3(0.,.50,0.), vec3(.16,.48,.16), .08);\n" +
      "  d=smin(d, rbox(p-vec3(-.50,.95,0.), vec3(.66,.15,.13), .09), .16);\n" +
      "  d=smin(d, rbox(p-vec3(-1.1,.75,0.), vec3(.145,.35,.13), .07), .06);\n" +
      "  return smin(d, rbox(p-vec3(-.02,.05,0.), vec3(.32,.05,.26), .04), .07); }\n" +
      "float steel(vec3 p){\n" +
      "  vec3 q=vec3(p.x-.31, uWheel.x*(p.y-.93)+uWheel.y*p.z, uWheel.x*p.z-uWheel.y*(p.y-.93)); float r=length(q.yz);\n" +
      "  float d=max(abs(r-.225)-.042, abs(q.x)-.042);\n" +                                     // handwheel: rim, spokes, axle, crank
      "  d=min(d, min(rbox(q,vec3(.02,.21,.03),.01), rbox(q,vec3(.02,.03,.21),.01)));\n" +
      "  d=min(d, min(cap(p,vec3(.1,.93,0.),vec3(.36,.93,0.),.045), cap(q,vec3(.03,.225,0.),vec3(.15,.225,0.),.036)));\n" +
      "  vec3 b=p-vec3(-1.1,uBar,0.);\n" +                                                      // needle bar, clamp, needle
      "  d=min(d, min(cap(b,vec3(0.,.22,0.),vec3(0.,.6,0.),.026), min(cap(b,vec3(0.,.2,0.),vec3(0.,.24,0.),.046), cap(b,vec3(0.,.02,0.),vec3(0.,.22,0.),.015))));\n" +
      "  vec3 f=p-vec3(-1.1,uFoot,0.);\n" +                                                     // presser foot
      "  d=min(d, min(cap(f,vec3(.09,.05,-.1),vec3(.09,.5,-.1),.02), min(rbox(f-vec3(.05,.02,-.02),vec3(.026,.014,.11),.01), rbox(f-vec3(-.05,.02,-.02),vec3(.026,.014,.11),.01))));\n" +
      "  return min(d, length(p-vec3(-1.1,.93,.13))-.034); }\n" +
      "float spool(vec3 p){ return drum(p-vec3(-.34,1.23,0.), .085, .1); }\n" +
      "float ends(vec3 p){ vec3 q=p-vec3(-.34,1.23,0.); q.y=abs(q.y)-.11; return min(drum(q,.115,.014), drum(p-vec3(-.34,1.35,0.),.02,.06)); }\n" +
      "float map(vec3 p){ return min(min(body(p),steel(p)),min(spool(p),ends(p))); }\n" +
      "float material(vec3 p){ float b=body(p), s=steel(p), t=spool(p), e=ends(p), d=min(min(b,s),min(t,e));\n" +
      "  if(d==s) return 1.; if(d==t) return 2.; if(d==e) return 3.;\n" +
      "  bool line=(p.x<.1 && p.x>-.92 && abs(abs(p.y-.95)-.095)<.014) || (p.y<.8 && p.y>.18 && abs(abs(p.x)-.105)<.012);\n" +
      "  return line && p.z>.09 ? 3. : 0.; }\n",
    // wire parts: 0 stands still, 1 the handwheel, 2 the needle bar
    place:
      "vec3 place(vec3 p, float part){ if(part<.5) return p; if(part>1.5) return p+vec3(0.,uBar,0.);\n" +
      "  return vec3(p.x, uWheel.x*(p.y-.93)-uWheel.y*p.z+.93, uWheel.y*(p.y-.93)+uWheel.x*p.z); }\n",
    bounds: [[-1.3, -.12, -.3], [.52, 1.45, .3]],
    ambient: .6
  };
  function machineWire() {
    var K = DitherHand.wire, L = [], T = Math.PI * 2, i, rim = [];
    function add(a) { L.push.apply(L, a); }
    add(K.box([0, .5, 0], [.15, .45, .15], 0, 3));
    add(K.box([-.5, .95, 0], [.64, .14, .12], 0, 5));
    add(K.box([-1.1, .75, 0], [.14, .34, .12], 0, 3));
    [.268, .183].forEach(function (r) {
      [-.042, .042].forEach(function (x) {
        rim = [];
        for (i = 0; i <= 20; i++) rim.push([.31 + x, .93 + Math.cos(i / 20 * T) * r, Math.sin(i / 20 * T) * r]);
        add(K.lines(rim, 1));
      });
    });
    add(K.lines([[.31, .72, 0], [.31, 1.14, 0]], 1)); add(K.lines([[.31, .93, -.21], [.31, .93, .21]], 1));
    add(K.capsule([-1.1, .22, 0, -1.1, .5, 0, .026], 2)); add(K.lines([[-1.1, .22, 0], [-1.1, 0, 0]], 2));
    add(K.lathe([-.34, 1.23, 0], [[.085, -.1], [.085, -.05], [.085, 0], [.085, .05], [.085, .1]], 10, 0));
    // the thread: spool, two guides, down the head to the needle
    add(K.lines([[-.42, 1.25, .02], [-.72, 1.16, .05], [-1.1, 1.13, .1], [-1.13, .7, .17], [-1.1, .4, .14], [-1.1, .22, .04]], 0));
    return new Float32Array(L);
  }

  /* lint: a short curl of thread, as a flat ribbon */
  function lintShard() {
    var v = [], N = 7, i;
    function at(t) { return [t * 1.5, .42 * Math.sin(t * 3.4), .3 * Math.cos(t * 2.2)]; }
    for (i = 0; i < N; i++) {
      var a = at(-1 + 2 * i / N), b = at(-1 + 2 * (i + 1) / N), w = .13;
      [[a, -w], [b, -w], [b, w], [a, -w], [b, w], [a, w]].forEach(function (p) { v.push(p[0][0], p[0][1] + p[1], p[0][2], 1); });
    }
    return { verts: v };
  }

  var ENAMEL = [                                              // border, paper, line, mid, fill
    material("#12100f", "#1f1d1b", "#8f867a", "#6b3a28", "#3b3733"),   // 0 black enamel
    material("#6d6a66", "#98948e", "#f6f2ea", "#c9c4bb", "#dcd7cd"),   // 1 steel
    material("#7d331a", "#a1451f", "#f3c4a8", "#d98a63", "#c65c36"),   // 2 thread
    material("#6f531f", "#97742f", "#f4dfa8", "#d2ac5a", "#c79a45")    // 3 gold line, spool ends
  ];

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

  var FABRICS = { denim: "assets/fab-denim.webp", wool: "assets/fab-wool.webp", tweed: "assets/fab-tweed.webp" };
  var RES = 1.5;                                              // strip pixels per cloth unit

  /* the strip before anybody sewed on it */
  function paintStrip(c, img) {
    var x, w;
    function fill(name, scale, turn) {
      var im = img[name];
      if (!im) return { denim: "#4a6484", wool: "#d9cbb0", tweed: "#8d877c" }[name];
      var p = c.createPattern(im, "repeat");
      p.setTransform(new DOMMatrix().rotate(turn || 0).scale(scale));
      return p;
    }
    function stripes(ground, ink, top, to) {                // shirting
      c.fillStyle = ground; c.fillRect(0, top, to, HALF + 10 - top);
      c.fillStyle = ink; for (x = 4; x < to; x += 13) { c.fillRect(x, top, 2, HALF + 10 - top); c.fillRect(x + 4, top, .8, HALF + 10 - top); }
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

    stripes("#e9e6df", "rgba(74,104,146,.55)", -HALF - 10, JOBS[1].from + JOIN / 2);
    c.fillStyle = fill("denim", .62, 90); c.fillRect(JOBS[1].from + JOIN / 2, -HALF - 10, JOBS[2].from - JOBS[1].from, 2 * HALF + 20);
    c.fillStyle = fill("wool", .7, 90); c.fillRect(JOBS[2].from + JOIN / 2, -HALF - 10, LENGTH, 2 * HALF + 20);

    // hem: the lower edge is folded up, the stitches hold its raw edge down
    var hemTo = JOBS[1].from + JOIN / 2;
    c.save(); c.beginPath(); c.rect(0, -HALF, hemTo, 2 * HALF); c.clip();
    c.shadowColor = "rgba(31,29,27,.45)"; c.shadowBlur = 9; c.shadowOffsetY = -2;
    c.fillStyle = "#f7f4ee"; c.fillRect(-20, 12, hemTo + 40, HALF + 20);
    c.shadowColor = "transparent";
    stripes("#f7f4ee", "rgba(74,104,146,.26)", 12, hemTo);                   // the wrong side of the cloth: same stripes, paler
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
    // tailor's chalk: the line you are asked to follow
    c.setLineDash([9, 7]); c.lineWidth = 2; c.lineCap = "round";
    [[START, hemTo, "#2f4d78"], [hemTo, JOBS[2].from + JOIN / 2, "#ffffff"], [JOBS[2].from + JOIN / 2, LAST, "#3f79b8"]].forEach(function (s) {
      c.strokeStyle = s[2]; c.beginPath();
      for (x = s[0]; x <= s[1]; x += 4) c.lineTo(x, lineAt(x));
      c.stroke();
    });
    c.setLineDash([]);
    c.fillStyle = "#2f4d78"; c.font = "italic 38px 'Instrument Serif', serif"; c.textBaseline = "middle";
    c.fillText("No. 118", 44, -58); c.fillText("hem, pocket, elbow", 44, -20);
    c.restore();
  }

  function sewOne(c, a, b) {
    var dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, gx = dx / l * 4, gy = dy / l * 4;
    c.lineCap = "round";
    c.fillStyle = "rgba(20,14,10,.6)";
    c.beginPath(); c.arc(b.x, b.y, 2, 0, PI2); c.fill();
    c.strokeStyle = "rgba(20,14,10,.4)"; c.lineWidth = 4;
    c.beginPath(); c.moveTo(a.x + gx, a.y + gy + 1.8); c.lineTo(b.x - gx, b.y - gy + 1.8); c.stroke();
    c.strokeStyle = "#d8521f"; c.lineWidth = 4.6;
    c.beginPath(); c.moveTo(a.x + gx, a.y + gy); c.lineTo(b.x - gx, b.y - gy); c.stroke();
    c.strokeStyle = "rgba(255,214,186,.75)"; c.lineWidth = 1.1;
    c.beginPath(); c.moveTo(a.x + gx, a.y + gy - 1); c.lineTo(b.x - gx, b.y - gy - 1); c.stroke();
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
          '<button type="button" class="fp-pedal" data-hold><span data-pedal-label>Hold to sew</span></button>' +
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
      var reduced = isReduced(), sc = scope(), dead = false, img = {}, shown = {};
      var phase, stitches, at, next, turns, wander, cutT, G = {};

      var strip = document.createElement("canvas"), sx = strip.getContext("2d");
      strip.width = LENGTH * RES; strip.height = (2 * HALF + 20) * RES;
      var cloth = { canvas: document.createElement("canvas"), rect: [0, 0, 1, 1], dirty: true }, cx = cloth.canvas.getContext("2d");
      var table = { canvas: document.createElement("canvas"), rect: [0, 0, 1, 1], dirty: true };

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
        var cs = small ? clamp(w / 560, .67, 1) : 1;
        // on a phone or tablet the cloth sits right above the job list, with room for its widest swing
        G = { w: w, h: h, small: small, k: k, cs: cs, nx: w * (small ? .36 : .5), ny: small ? Math.max(h - 324 - 137 * cs, 250) : h * .63 };
        G.top = small ? 150 : 200; G.bottom = small ? Math.max(290, h * .36) : 190;
        cloth.canvas.width = Math.round(w * k); cloth.canvas.height = Math.round((G.top + G.bottom) * k);
        cloth.rect = [0, G.ny - G.top, w, G.top + G.bottom]; cloth.dirty = true;
        paintTable();
      }
      /* the bench: a cutting mat with a ruled edge */
      function paintTable() {
        var c = table.canvas.getContext("2d"), y0 = G.ny - (HALF + 33) * G.cs, x, y, step = G.small ? 26 : 40;
        table.canvas.width = Math.round(G.w * G.k); table.canvas.height = Math.round(G.h * G.k);
        c.setTransform(G.k, 0, 0, G.k, 0, 0);
        c.fillStyle = "#e4dccd"; c.fillRect(0, 0, G.w, G.h);
        c.fillStyle = "#d3c8b4"; c.fillRect(0, y0, G.w, G.h - y0);
        c.fillStyle = "#c2b59d"; c.fillRect(0, y0, G.w, 2);
        c.fillStyle = "rgba(31,29,27,.09)";
        for (x = step / 2; x < G.w; x += step) c.fillRect(x, y0, 1, G.h - y0);
        for (y = y0 + step; y < G.h; y += step) c.fillRect(0, y, G.w, 1);
        c.fillStyle = "rgba(31,29,27,.4)";
        for (x = step / 2, y = 0; x < G.w; x += step / 5, y++) c.fillRect(x, y0, 1, y % 5 ? 5 : 11);
        table.rect = [0, 0, G.w, G.h]; table.dirty = true;
      }

      /* put the needle's point exactly on (nx, ny): undo the perspective at the needle's own depth */
      var YAW = .74, PITCH = .42, NEEDLE = [-1.1, .02, 0];
      function fit(v) {
        var out = ramp(0, 1, cutT), T = Math.tan(Math.PI / 8);
        var s = (G.small ? Math.min((G.ny - 142) / 1.8, G.w / 1.8) : (G.ny - 34) / 1.84) * v.unit * lerp(1, G.small ? .8 : .92, out);
        var X = lerp(G.nx, G.small ? G.w * 1.5 : G.w * .66, out), Y = lerp(G.ny, G.ny - (G.small ? 0 : 60), out);
        var c = Math.cos(YAW), n = Math.sin(YAW), cp = Math.cos(PITCH), sp = Math.sin(PITCH);
        var x = c * NEEDLE[0], z = -n * NEEDLE[0], y = cp * NEEDLE[1] - sp * z, k;
        z = sp * NEEDLE[1] + cp * z;
        k = v.h / 2 / (T * (10 - z * s));
        return { scale: s, x: (X - v.w / 2) / k - x * s, y: (v.h / 2 - Y) / k - y * s, streak: lerp(1, .2, out) };   // the finished seam has to be readable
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
        sewOne(sx, at, next);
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

      var bag = { uWheel: [1, 0], uBar: 0, uFoot: 0 };
      function uniforms() {
        var a = turns * PI2;
        bag.uWheel = [Math.cos(a), Math.sin(a)];
        bag.uBar = phase === "sew" ? .085 * (1 - Math.cos(a)) - .02 : .15;      // down on every whole turn
        bag.uFoot = phase === "sew" ? 0 : .09;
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
          var x = G.nx + (a - px) * s, y = G.top + (-HALF - 10 - py) * s, k = s;
          if (out) {
            // laid out: one strip where there is room, otherwise one piece under the other
            var k1 = G.small ? Math.min((G.w - 32) / 740, (G.bottom + 20) / 3 / H) : (G.w - 80) / (CROP[1] - CROP[0]);
            var x1 = G.small ? (G.w - w * k1) / 2 : 40 + (a - CROP[0]) * k1, y1 = G.small ? G.top - 36 + i * H * k1 : G.top - 22;
            x = lerp(x, x1, out); y = lerp(y, y1, out); k = lerp(k, k1, out);
          }
          if (x > G.w || x + w * k < 0) return;
          cx.drawImage(strip, a * RES, 0, w * RES, strip.height, x, y, w * k, H * k);
        });
        if (out && out < 1) [[0, CROP[0], -1], [CROP[1], LENGTH, 1]].forEach(function (p) {      // what is left over goes its own way
          cx.drawImage(strip, p[0] * RES, 0, (p[1] - p[0]) * RES, strip.height, G.nx + (p[0] - px) * s + p[2] * out * G.w * 1.2, G.top + (-HALF - 10 - py) * s, (p[1] - p[0]) * s, H * s);
        });
        cx.shadowColor = "transparent";
        if (phase === "sew") {                                                    // the stitch being pulled tight right now
          cx.setTransform(G.k * s, 0, 0, G.k * s, (G.nx - px * s) * G.k, (G.top - py * s) * G.k);
          cx.strokeStyle = "#d8521f"; cx.lineWidth = 3; cx.lineCap = "round";
          cx.beginPath(); cx.moveTo(at.x, at.y); cx.lineTo(px, py); cx.stroke();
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

      function frame(dt, st) {
        var drive = Math.max(st.scale - REST, 0), spm = drive * SPM;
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
        drawCloth(); readouts(0); api.render();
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
        if (reduced) { cutT = 1; drawCloth(); api.render(); showLabel(); }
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
          d += "M" + (x0 + 1.6).toFixed(1) + " " + y0.toFixed(1) + "L" + (x1 - 1.6).toFixed(1) + " " + y1.toFixed(1);
          x0 = x1; y0 = y1;
        }
        q("[data-seam]").innerHTML = '<path d="' + d + '"/>';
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
        if (reduced) api.render();
        pedal.focus({ preventScroll: true });
      }

      /* ---------- mount ---------- */
      MACHINE.wire = MACHINE.wire || machineWire();
      MACHINE.uniforms = uniforms;
      layout(); reset(); announce(0); drawCloth();
      sc.on(global, "resize", function () { layout(); drawCloth(); if (reduced) api.render(); });       // before the engine's own resize work
      var api = DitherHand.mount(root, {
        scene: MACHINE, palette: ENAMEL, layers: [table, cloth], fit: fit, pitch: PITCH, yaw: function () { return YAW; },
        cell: innerWidth < 900 ? 5 : 8, bloom: 0, input: false, onFrame: frame,
        baseSpeed: REST, maxSpeed: 9 + REST, holdRate: [.035, .16], holdTime: .5, releaseTime: .32,
        wireColor: hex("#fff3e2"), wireAlpha: .3, shard: lintShard(), shardSize: 2.3, dust: 170,
        dustColors: ["#b5532f", "#1f1d1b", "#fffaf0", "#5b7391", "#fffaf0", "#8f867a"].map(hex), streakGain: .24, aberration: .8, colors: { bg: hex("#e4dccd") }
      });
      reduced = reduced || api.still;                                           // no WebGL2, no clock: step through it instead
      readouts(0);

      // the photographs of the cloth arrive after the first drawing: repaint, then put back whatever is already sewn
      var names = Object.keys(FABRICS), left = names.length;
      names.forEach(function (n) {
        var im = new Image();
        im.onload = im.onerror = function () {
          if (im.naturalWidth) img[n] = im;
          if (--left || dead) return;
          repaint();
        };
        im.src = FABRICS[n];
      });
      function repaint() {
        paintStrip(sx, img);
        var a = { x: START, y: lineAt(START) };
        stitches.forEach(function (s) { sewOne(sx, a, s.to); a = s.to; });
        drawCloth();
        if (reduced) api.render();
      }

      holdable(sc, pedal, root, setHold);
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
        api.render();
      }

      return function () { dead = true; sc.end(); unmount(api, host); };
    }
  };

  global.DitherHandVariants = [original, food, fashion];
})(window);
