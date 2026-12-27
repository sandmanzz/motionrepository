/*
 * Pack Rings
 * Three concentric rings of product packs that zoom out from the centre like a tunnel, forever, and turn
 * as they go. Small rings turn fast, big rings slow down. The mouse wheel pushes the zoom forward (or back),
 * hovering the CTA spins everything up, and clicking it gives one big "breath".
 *
 * Rebuilt from deltacafes.com (home "Delta Quiz" section, GSAP) with its constants:
 *   ring        18 packs, slot i rotated i·20°, pushed out translateY(−36.75vw)  (≤1440px), then turned back by −i·20°
 *   zoom        scale .85 → 2.05 linear over 12 s, repeat; three rings at progress 0, .33, .66
 *   per pack    y 2.5vw → −7.5vw (power1.in) over the same 12 s; blur 4px + opacity 0 → clear over the first 2 s
 *   spin        ring −360° per 120 s, each pack wrapper +360° (keeps the radial angle), tilt ±10° every 15 s
 *   speed       spin timeScale = 1 + time·(1 − p)²,  time = hover(1, CTA hover → 24) + wheel(1 + clamp(v)·1000)
 *   wheel       v += deltaY / innerHeight · .0075;  progress += clamp(v·dr, ±.0225) per tick;  v ×= .93 per tick @120 Hz
 *   intro       whole field scale .1 → .92 (power2.out, 3 s), opacity 0 → 1 (power3.inOut, 3.5 s); CTA hover → scale 1
 *
 * PackRings.mount(root, options) → { destroy, boost(), breathe(), push(deltaY), turn(turns), speed(rates, s), where(r, i), seek(t), state() }
 */
(function (global) {
  "use strict";

  var DEFAULTS = {
    packs: [],              // [{ src, alt? }] — or { canvas }; cycled to fill every slot
    perRing: 18,            // packs per ring
    rings: 3,
    phases: [0, 0.33, 0.66],// zoom progress offset per ring
    scaleFrom: 0.85,
    scaleTo: 2.05,
    zoomDuration: 12,       // s for one ring to travel scaleFrom → scaleTo
    spinDuration: 120,      // s per full turn at timeScale 1
    tilt: 10,               // ± degrees each pack rocks
    radius: function (w, h) {                       // px, the original's breakpoints
      if (w <= 743) return Math.min(0.445 * h, 0.64 * w);
      if (w <= 1023) return Math.min(0.475 * h, 0.45 * w);
      if (w <= 1290) return 0.39 * w;
      return 0.3675 * w;
    },
    packSize: function (w) {                        // [width, height] px
      return [Math.min(123, Math.max(80, 67.208 + 0.0328 * w)), Math.max(34, 34 + 0.0741 * w)];
    },
    yFrom: 0.025,           // × viewport width (2.5vw)
    yTo: -0.075,
    wheel: 0.0075,          // wheel gain
    wheelClamp: 0.0225,     // max progress step per tick
    damping: 0.93,          // per 1/120 s
    hoverBoost: 24,         // spin time while the CTA is hovered
    cta: null,              // element: hover = spin-up + settle to scale 1, click = breathe
    intro: true,
    introFade: true,        // false = the intro only scales up, solid from the first frame
    birth: 1 / 6,           // share of the zoom pass in which a newborn ring fades in; 0 = it is solid from the start

    /* additions for contained rings (the defaults leave the original untouched) */
    render: null,           // (pack, r, i) → element shown instead of the <img>
    restScale: 0.92,        // field scale at rest
    blur: 4,                // px of blur a newborn ring starts with
    exit: 0,                // last share of the zoom pass over which items fade out (0 = they leave the screen instead)
    exitScale: 1,           // item scale at the end of that exit (< 1 = falls away)
    exitFade: true,         // false = items stay solid while they leave (use with exitScale 0)
    stack: false,           // keep bigger rings on top (needed once items overlap)
    touch: true,            // touch drag pushes the tunnel
    onLap: null,            // (r, dir) a ring wrapped round: dir 1 = reborn in the middle, −1 = came back in from the edge
    onFrame: null           // (dt) after every rendered frame
  };

  var p1in = function (p) { return p * p; };
  var p2out = function (p) { return 1 - (1 - p) * (1 - p) * (1 - p); };
  var p3io = function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
  var p1io = function (p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wrap1(v) { v = v % 1; return v < 0 ? v + 1 : v; }

  /* one-shot tween helper: returns a function(dt) → done */
  function tween(obj, key, to, dur, ease, delay) {
    var from = null, t = -(delay || 0);
    return function (dt) {
      t += dt;
      if (t < 0) return false;
      if (from === null) from = obj[key];
      var p = clamp(t / dur, 0, 1);
      obj[key] = from + (to - from) * (ease ? ease(p) : p);
      return p >= 1;
    };
  }

  function mount(root, options) {
    var o = Object.assign({}, DEFAULTS, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var win = root.ownerDocument.defaultView || global;
    root.classList.add("pr");

    /* ---------- DOM: field > ring > slot > lift > spin > tilt > img ---------- */
    var field = document.createElement("div");
    field.className = "pr__field";
    field.setAttribute("aria-hidden", "true");
    root.insertBefore(field, root.firstChild);

    var rings = [];
    for (var r = 0; r < o.rings; r++) {
      var ring = document.createElement("div");
      ring.className = "pr__ring";
      var slots = [];
      for (var i = 0; i < o.perRing; i++) {
        var pack = o.packs[(i + r * 3) % Math.max(o.packs.length, 1)] || {};
        var slot = document.createElement("div"); slot.className = "pr__slot";
        slot.style.setProperty("--pr-deg", (i * 360 / o.perRing) + "deg");
        var lift = document.createElement("div"); lift.className = "pr__lift";
        var spin = document.createElement("div"); spin.className = "pr__spin";
        var tilt = document.createElement("div"); tilt.className = "pr__tilt";
        var item = o.render ? o.render(pack, r, i) : document.createElement("img");
        if (!o.render) {
          item.alt = ""; item.decoding = "async"; item.draggable = false;
          item.src = pack.canvas ? pack.canvas.toDataURL("image/png") : (pack.src || "");
        }
        tilt.appendChild(item); spin.appendChild(tilt); lift.appendChild(spin); slot.appendChild(lift); ring.appendChild(slot);
        // tilt phase, the original's formula per ring (it divides by 14, not 18)
        var D = i * 360 / 14, A;
        if (r === 0) A = 1 - Math.abs(D) % 180 / 180;
        else if (r === 1) A = 1 - (((i % 14) * 360 / 14 + 90) % 180 / 180 + 0.33) % 1;
        else A = 1 - (Math.abs(D) % 180 / 180 + 0.66) % 1;
        slots.push({ lift: lift, spin: spin, tilt: tilt, tp: A, tp0: A, dir: r === 1 ? -1 : 1 });
      }
      field.appendChild(ring);
      rings.push({ el: ring, slots: slots, p: o.phases[r] || r / o.rings, spin: 0 });
    }

    /* ---------- sizing ---------- */
    var M = {};
    function measure() {
      M.w = win.innerWidth; M.h = win.innerHeight; M.r = o.radius(M.w, M.h);
      var ps = o.packSize(M.w);
      root.style.setProperty("--pr-pack-w", ps[0] + "px");
      root.style.setProperty("--pr-pack-h", ps[1] + "px");
      root.style.setProperty("--pr-radius", M.r + "px");
    }

    /* ---------- state ---------- */
    var S = { v: 0, hover: 1, zoom: 1, spin: 1, fieldScale: o.intro && !reduced ? 0.1 : o.restScale, fieldOpacity: o.intro && o.introFade && !reduced ? 0 : 1 };
    var tweens = [];
    function run(list) { list.forEach(function (t) { tweens.push(t); }); }
    if (o.intro && !reduced) run([tween(S, "fieldScale", o.restScale, 3, p2out), tween(S, "fieldOpacity", 1, 3.5, p3io)]);

    function push(deltaY) { S.v += deltaY / M.h * o.wheel; }

    /* ---------- render ---------- */
    function render() {
      field.style.opacity = S.fieldOpacity;
      field.style.transform = "scale(" + S.fieldScale.toFixed(4) + ")";
      rings.forEach(function (R) {
        var p = R.p, s = o.scaleFrom + (o.scaleTo - o.scaleFrom) * p;
        R.el.style.transform = "rotate(" + (-R.spin * 360).toFixed(3) + "deg) scale(" + s.toFixed(4) + ")";
        var y = (o.yFrom + (o.yTo - o.yFrom) * p1in(p)) * M.w;
        var c = o.birth ? clamp(p / o.birth, 0, 1) : 1, cin = p1in(c);
        var out = o.exit ? clamp((p - 1 + o.exit) / o.exit, 0, 1) : 0;
        var blur = (1 - cin) * o.blur, op = o.exitFade ? cin * (1 - out * out) : cin;
        var fall = out ? " scale(" + (1 + (o.exitScale - 1) * (o.exitFade ? out : out * out)).toFixed(4) + ")" : "";
        if (o.stack && R.z !== (R.z = Math.round(p * 20))) R.el.style.zIndex = R.z;
        R.slots.forEach(function (k) {
          // the slot is turned by its ring angle (i·20°); the lift turns it back upright, then rises along screen-up
          k.lift.style.transform = "rotate(calc(var(--pr-deg) * -1)) translate3d(0," + y.toFixed(2) + "px,0)" + fall;
          k.lift.style.opacity = op.toFixed(3);
          k.lift.style.filter = blur > 0.05 ? "blur(" + blur.toFixed(2) + "px)" : "";
          k.spin.style.transform = "rotate(" + (R.spin * 360).toFixed(3) + "deg)";
          // tilt: 0 → +x → 0 → −x → 0, four linear legs (original order; ring 2 starts with −x)
          var q = wrap1(k.tp), leg = q * 4, x = o.tilt * k.dir;
          var a = leg < 1 ? x * leg : leg < 2 ? x * (2 - leg) : leg < 3 ? -x * (leg - 2) : -x * (4 - leg);
          k.tilt.style.transform = "rotate(" + a.toFixed(3) + "deg)";
        });
      });
    }

    function step(dt) {
      for (var i = tweens.length - 1; i >= 0; i--) if (tweens[i](dt)) tweens.splice(i, 1);
      var dr = dt * 120;                                       // gsap deltaRatio(120)
      var kick = clamp(S.v * dr, -o.wheelClamp, o.wheelClamp);
      var time = S.hover + (1 + kick * 1000);
      rings.forEach(function (R, r) {
        var ts = (1 + time * (1 - R.p) * (1 - R.p)) * S.spin;
        var p = R.p + dt / o.zoomDuration * S.zoom + kick;
        R.p = wrap1(p);
        R.spin += dt / o.spinDuration * ts;
        R.slots.forEach(function (k) { k.tp += dt / (o.spinDuration / 2) * ts; });   // 4 legs × spin/8
        if (o.onLap && (p >= 1 || p < 0)) o.onLap(r, p < 0 ? -1 : 1);
      });
      var rest = 1e-4 * Math.min(1, Math.abs(S.zoom));          // never quite 0, unless speed() stopped the tunnel
      S.v = S.v > 0 ? Math.max(rest, S.v * Math.pow(o.damping, dr)) : Math.min(-rest, S.v * Math.pow(o.damping, dr));
    }

    /* ---------- loop ---------- */
    var raf = 0, last = 0, visible = true;
    function frame(now) {
      raf = 0;
      var dt = last ? Math.min((now - last) / 1000, 0.1) : 1 / 60;
      last = now;
      step(dt);
      render();
      if (o.onFrame) o.onFrame(dt);
      if (visible) raf = win.requestAnimationFrame(frame);
    }
    function start() { if (!raf && visible && !reduced) { last = 0; raf = win.requestAnimationFrame(frame); } }
    function stop() { if (raf) win.cancelAnimationFrame(raf); raf = 0; }

    /* ---------- input ---------- */
    function onWheel(e) { if (visible) push(e.deltaY); }
    var touchY = null;
    function onTouchStart(e) { touchY = e.touches[0].clientY; }
    function onTouchMove(e) { if (touchY == null) return; var y = e.touches[0].clientY; push((touchY - y) * 1.5); touchY = y; }
    function boost() {                                       // CTA hover: spin time → 24 (.5 s), back to 0 after .66 s (1 s)
      tweens = tweens.filter(function (t) { return !t.hover; });
      var a = tween(S, "hover", o.hoverBoost, 0.5, p1io); a.hover = true;
      var done = false, b = null;
      var seq = function (dt) {
        if (!done) { done = a(dt); return false; }
        if (!b) b = tween(S, "hover", 0, 1, function (p) { return 1 - (1 - p) * (1 - p); }, 0.66);
        return b(dt);
      };
      seq.hover = true;
      tweens.push(seq);
      tweens.push(tween(S, "fieldScale", 1, 2.5 * 0.775, p1io));
    }
    function breathe() {                                     // CTA click: wheel-like curve −35 → +50 → 0
      var c = { d: 0 }, legs = [[-35, 0.375, p1io], [50, 0.625, null], [0, 2.5, null]], li = 0, cur = null;
      tweens.push(function (dt) {
        if (!cur) cur = tween(c, "d", legs[li][0], legs[li][1], legs[li][2]);
        var fin = cur(dt);
        push(c.d * dt * 60);                                 // the original adds it once per (≈60 Hz) tick
        if (fin) { li++; cur = null; }
        return li >= legs.length;
      });
    }
    function onClick() { breathe(); }

    /* rigid turn of every ring, in turns (+ = clockwise); works without the loop too */
    function turn(turns) {
      rings.forEach(function (R) { R.spin -= turns; });
      if (!raf) render();
    }
    /* ease the running speeds: 1 = normal, 0 = stopped, negative = backwards */
    function speed(rates, seconds) {
      ["zoom", "spin"].forEach(function (key) {
        if (rates[key] == null) return;
        tweens = tweens.filter(function (t) { return t.rate !== key; });
        if (reduced || !seconds) { S[key] = rates[key]; return; }
        var t = tween(S, key, rates[key], seconds, p1io); t.rate = key;
        tweens.push(t);
      });
    }
    /* centre of item i on ring r, in px from the field's centre, plus its scale (no layout read) */
    function where(r, i) {
      var R = rings[r], s = (o.scaleFrom + (o.scaleTo - o.scaleFrom) * R.p) * S.fieldScale;
      var a = (i / o.perRing - R.spin) * Math.PI * 2, b = R.spin * Math.PI * 2;
      var y = (o.yFrom + (o.yTo - o.yFrom) * p1in(R.p)) * M.w;
      return { x: (Math.sin(a) * M.r + Math.sin(b) * y) * s, y: (-Math.cos(a) * M.r + Math.cos(b) * y) * s, scale: s, p: R.p };
    }

    win.addEventListener("wheel", onWheel, { passive: true });
    if (o.touch) {
      root.addEventListener("touchstart", onTouchStart, { passive: true });
      root.addEventListener("touchmove", onTouchMove, { passive: true });
    }
    if (o.cta) { o.cta.addEventListener("mouseenter", boost); o.cta.addEventListener("click", onClick); }
    win.addEventListener("resize", measure);

    var io = new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); else stop(); });
    io.observe(root);
    measure();
    render();
    start();

    return {
      boost: boost,
      breathe: breathe,
      push: push,
      turn: turn,
      speed: speed,
      where: where,
      /** render as if `t` seconds had passed from mount, with no input (for checks) */
      seek: function (t) {
        rings.forEach(function (R, r) { R.p = o.phases[r] || 0; R.spin = 0; R.slots.forEach(function (k) { k.tp = k.tp0; }); });
        S.v = 0; S.hover = 1; S.zoom = S.spin = 1; tweens = []; S.fieldScale = o.restScale; S.fieldOpacity = 1;
        var n = Math.round(t * 120); for (var i = 0; i < n; i++) step(1 / 120);
        render();
      },
      state: function () { return rings.map(function (R) { return { p: R.p, scale: o.scaleFrom + (o.scaleTo - o.scaleFrom) * R.p, angle: -R.spin * 360 }; }); },
      destroy: function () {
        visible = false; stop(); io.disconnect();
        win.removeEventListener("wheel", onWheel);
        root.removeEventListener("touchstart", onTouchStart);
        root.removeEventListener("touchmove", onTouchMove);
        win.removeEventListener("resize", measure);
        if (o.cta) { o.cta.removeEventListener("mouseenter", boost); o.cta.removeEventListener("click", onClick); }
        field.remove(); root.classList.remove("pr");
      }
    };
  }

  global.PackRings = { mount: mount };
})(window);
