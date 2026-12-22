/*
 * Spiral Index — a full-screen reel. At rest it shows one project full-bleed with its title. The moment you
 * scroll, the photo melts into a blurred colour field and every project appears as a square on a halving
 * staircase: past projects stack up the left edge, upcoming ones line up along the bottom, the current one
 * opens up between them. Stop scrolling and the staircase slides away, the reel snaps to the new project.
 * Source: depoluxe.xyz home (canvas 2D over a blurred video "visor"), rebuilt without libraries.
 *
 * Staircase (ported from the original _drawSquare):
 *   c = scroll position in items, e = c − i for item i. The playing item is the one with −1 ≤ e < 0
 *   (the original: e = item progress − 1), i.e. i = floor(c) + 1; e ≥ 0 = already passed, e < −1 = upcoming
 *   S = max(.3·W, .35·H), r = S · 0.5^|e|
 *   e ≤ 0: x = 2(S − r), y = H − r              upcoming: along the bottom, shrinking to the right
 *   e > 0: x = 0,        y = H − 2S + r         passed: up the left edge, shrinking upwards
 *   0 ≤ e ≤ 1: the height stretches down so the square always meets the next step
 *  −1 ≤ e ≤ 0: the width stretches back to x = 0
 *   label "COUNTER         CLIENT" right of each square, EB Garamond, white
 * Scroll: target += wheel·0.5; position += (target − position)·0.08 per 60 Hz frame; item = one viewport height.
 * Focus on (first wheel): text fades .2 s, the background blurs (100 px) and scales ×2 (.2 s), the staircase
 *   slides in: y H → 0 over .8 s, x −W → 0 over 1 s (expo.out). Focus off (400 ms without wheel): reverse,
 *   x → −W .5 s, y → H .4 s (ease-in), then the reel settles on the nearest project.
 *
 * SpiralIndex.mount(root, options) → { destroy, goto(i) }
 */
(function () {
  "use strict";

  var DEFAULTS = {
    items: [],               // [{ src, counter, client, title, director }]
    wheel: 0.5,              // wheel multiplier (the original uses .5 on Mac, 1 on Windows)
    easing: 0.08,
    idle: 400,               // ms without input before the staircase hides
    range: [-4, 5],          // e range that is drawn
    font: "EB Garamond",
    fontSize: 16,
    labelGap: 24,
    // concept hooks (all off by default, so the original is unchanged)
    labelColor: "#fff",
    label: null,             // function (item, i) → label string ("" = none); default "COUNTER   CLIENT"
    paint: null,             // function (ctx, item, i, x, y, w, h, e) → draws a square instead of the photo
    onActive: null,          // function (i, item) → called when the playing item changes
    loop: true               // false: the reel stops at the first and last item instead of wrapping
  };

  function expoOut(p) { return p >= 1 ? 1 : 1 - Math.pow(2, -10 * p); }
  function quadIn(p) { return p * p; }

  function mount(root, options) {
    var o = {}, k;
    for (k in DEFAULTS) o[k] = DEFAULTS[k];
    for (k in options || {}) o[k] = options[k];
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var N = o.items.length;

    var bgA = root.querySelector("[data-si-bg]");
    var canvas = root.querySelector("[data-si-canvas]");
    var ctx = canvas.getContext("2d");
    var text = root.querySelector("[data-si-text]");
    var fields = { counter: root.querySelector("[data-si-counter]"), client: root.querySelector("[data-si-client]"),
      title: root.querySelector("[data-si-title]"), director: root.querySelector("[data-si-director]") };

    var imgs = o.items.map(function (it) { var im = new Image(); if (!it.src) return im; im.src = it.src; im.onload = function () { dirty = true; kick(); }; return im; });

    var W = 1, H = 1, dpr = 1, S = 1;
    var pos = 0, target = 0, active = -1;
    var focus = 0, fx = -1, fy = 1;           // staircase offsets as fractions of W and H
    var tw = null;                            // running focus tween
    var idleT = 0, open = false, dirty = true, raf = 0, last = 0;

    function resize() {
      var r = root.getBoundingClientRect();
      W = r.width; H = r.height; dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      S = Math.max(0.3 * W, 0.35 * H);
      dirty = true; kick();
    }

    function wrap(i) { return ((i % N) + N) % N; }
    function setActive(i) {
      i = wrap(i);
      if (i === active) return;
      active = i;
      var it = o.items[i];
      if (bgA && it.src) bgA.style.backgroundImage = "url(" + it.src + ")";
      for (var f in fields) if (fields[f]) fields[f].textContent = it[f] == null ? "" : it[f];
      if (o.onActive) o.onActive(i, it);
    }
    // loop: false keeps the playing item inside 0 … N−1 (playing = floor(pos/H) + 1)
    function clampT(v) { return o.loop ? v : Math.max(-H, Math.min((N - 2) * H, v)); }

    // ---- focus tween (staircase in / out) ----
    function focusTo(on) {
      if (open === on) return;
      open = on;
      root.classList.toggle("si--open", on);
      tw = { t: 0, from: { x: fx, y: fy }, on: on };
      kick();
    }
    function stepTween(dt) {
      if (!tw) return false;
      tw.t += dt;
      if (tw.on) {
        fx = tw.from.x + (0 - tw.from.x) * expoOut(Math.min(1, tw.t / 1.0));
        fy = tw.from.y + (0 - tw.from.y) * expoOut(Math.min(1, tw.t / 0.8));
        if (tw.t >= 1.0) tw = null;
      } else {
        var t2 = Math.max(0, tw.t - 0.2);        // the original waits .2 s before leaving
        fx = tw.from.x + (-1 - tw.from.x) * quadIn(Math.min(1, t2 / 0.5));
        fy = tw.from.y + (1 - tw.from.y) * quadIn(Math.min(1, t2 / 0.4));
        if (t2 >= 0.5) tw = null;
      }
      return true;
    }

    // ---- drawing ----
    function cover(im, w, h) {
      var iw = im.naturalWidth, ih = im.naturalHeight, s = Math.max(w / iw, h / ih), sw = w / s, sh = h / s;
      return [(iw - sw) / 2, (ih - sh) / 2, sw, sh];
    }
    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (fx <= -1 && fy >= 1) return;
      var ox = fx * W, oy = fy * H, c = pos / H;
      ctx.font = o.fontSize + "px '" + o.font + "', Georgia, serif";
      ctx.fillStyle = o.labelColor; ctx.textBaseline = "top";
      var i0 = Math.floor(c) + o.range[0], i1 = Math.ceil(c) + o.range[1];
      for (var i = i0; i <= i1; i++) {
        var e = c - i;
        if (e < o.range[0] || e > o.range[1]) continue;
        if (!o.loop && (i < 0 || i >= N)) continue;
        var r = S * Math.pow(0.5, Math.abs(e)), x, y, w = r, h = r;
        if (e <= 0) { x = 2 * (S - r); y = H - r; } else { x = 0; y = H - 2 * S + r; }
        if (e >= 0 && e <= 1) h = H - S * Math.pow(0.5, 1 - e) - y;          // stretch down to the next step
        else if (e >= -1 && e < 0) { w = r + x; x = 0; }                       // stretch back to the left edge
        var it = o.items[wrap(i)], im = imgs[wrap(i)];
        if (o.paint) { ctx.save(); o.paint(ctx, it, wrap(i), ox + x, oy + y, w, h, e); ctx.restore(); }
        else if (im.complete && im.naturalWidth) { var cr = cover(im, w, h); ctx.drawImage(im, cr[0], cr[1], cr[2], cr[3], ox + x, oy + y, w, h); }
        var lb = o.label ? o.label(it, wrap(i)) : it.counter + "   " + it.client;
        if (lb) ctx.fillText(lb, ox + x + w + o.labelGap, oy + y);
      }
    }

    // ---- loop ----
    function frame(now) {
      raf = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
      var moving = Math.abs(target - pos) > 0.3;
      if (moving) pos += (target - pos) * (1 - Math.pow(1 - o.easing, dt * 60)); else pos = target;
      setActive(Math.floor(pos / H + 1e-6) + 1);
      var tweening = stepTween(dt);
      if (moving || tweening || dirty) { draw(); dirty = false; }
      if (moving || tweening) raf = requestAnimationFrame(frame); else last = 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }

    function input(delta) {
      target = clampT(target + delta);
      if (!reduced) focusTo(true);
      clearTimeout(idleT);
      idleT = setTimeout(function () {
        target = clampT(Math.round(target / H) * H);        // settle on the nearest project
        focusTo(false); kick();
      }, o.idle);
      kick();
    }
    function onWheel(e) { e.preventDefault(); input(e.deltaY * o.wheel); }
    var ty = null;
    function onTouchStart(e) { ty = e.touches[0].clientY; }
    function onTouchMove(e) { if (ty == null) return; var y = e.touches[0].clientY; input((ty - y) * 2); ty = y; e.preventDefault(); }
    function onTouchEnd() { ty = null; }
    function onKey(e) {
      if (e.key === "ArrowDown" || e.key === "PageDown") { input(H); e.preventDefault(); }
      if (e.key === "ArrowUp" || e.key === "PageUp") { input(-H); e.preventDefault(); }
    }
    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("touchstart", onTouchStart, { passive: true });
    root.addEventListener("touchmove", onTouchMove, { passive: false });
    root.addEventListener("touchend", onTouchEnd);
    root.addEventListener("keydown", onKey);

    var ro = new ResizeObserver(resize); ro.observe(root);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { dirty = true; kick(); });
    resize();
    pos = target = -H; setActive(0);

    return {
      goto: function (i) { input((i - 1 - Math.round(pos / H)) * H); },
      get index() { return active; },
      /** testing: set the scroll position (in items) and the staircase visibility directly */
      redraw: function () { dirty = true; kick(); },
      seek: function (c, openAmount) { pos = target = c * H; var a = openAmount == null ? 1 : openAmount; fx = -1 + a; fy = 1 - a; tw = null; setActive(Math.floor(c + 1e-6) + 1); draw(); },
      destroy: function () {
        cancelAnimationFrame(raf); clearTimeout(idleT); ro.disconnect();
        root.removeEventListener("wheel", onWheel); root.removeEventListener("touchstart", onTouchStart);
        root.removeEventListener("touchmove", onTouchMove); root.removeEventListener("touchend", onTouchEnd);
        root.removeEventListener("keydown", onKey);
        root.classList.remove("si--open");
      }
    };
  }

  window.SpiralIndex = { mount: mount };
})();
