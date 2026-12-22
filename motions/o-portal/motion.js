/*
 * O Portal — a letter (or any round shape) opens into a coloured circle that swallows the screen,
 * and a round video grows out of it. Rebuilt from the Monks "Watch" quote block (monks.com).
 *
 *   OPortal.mount(root, {
 *     stage:  el,                 // the box the portal covers (default: [data-op-stage] or root)
 *     word:   el | null,          // flies in from the top right while the section scrolls into view
 *     steps:  [{ from, layer, media, caption, to }],   // portals, in order
 *     drive:  "scroll" | "manual",
 *     ...
 *   }) → { open(i), close(i), set(i, o, c), progress, measure(), destroy() }
 *
 * One step: `from` is the shape it opens from (its centre and size are measured, never animated),
 * `layer` is a full-stage element that gets clip-path: circle(r at x y), `media` is a round element
 * inside the layer that scales from the hole's size to its own and travels to the stage centre,
 * `caption` fades in once the portal is open. `to` is where the circle collapses: "center" (default,
 * like the original) or another element (the circle shrinks into it — used to hop letter to letter).
 *
 * Scroll drive: root is a tall section with a sticky stage. While the section's top travels from the
 * bottom of the viewport to the top, the word flies in (translate 150%,-150% → 0, rotate 0 → -3deg).
 * Pinned progress is split evenly across the steps; each slice is open .00–.42, hold, close .70–1.
 * Progress is smoothed with a frame-rate-independent lerp (1 − e^(−rate·dt)).
 * Manual drive: open(i) / close(i) tween the same values (900 / 700 ms, easeInOutCubic).
 *
 * Layout is read only in measure() (load, resize, fonts ready); the loop writes clip-path,
 * transform and opacity only, and skips portals whose state did not change.
 */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(v, a, b) { return clamp((v - a) / (b - a), 0, 1); }
  function inOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function outCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function $(root, x) { return typeof x === "string" ? root.querySelector(x) : x || null; }

  function mount(root, options) {
    var o = Object.assign({
      stage: null, word: null, steps: [], drive: "scroll",
      smooth: 7,                    // scroll lerp rate, 1/s
      wordFrom: [150, -150],        // % of the word's own size
      wordRotate: -3,               // deg at rest
      open: [0, .42], close: [.7, 1], // inside each step's slice of pinned progress
      mediaY: -.04,                 // media end centre, fraction of stage height from the middle
      startScale: null,             // media scale at the hole; default hole height / media height
      openMs: 900, closeMs: 700,
      onUpdate: null                // fn({ approach, progress, steps:[{o,c}] })
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var stage = $(root, o.stage) || root.querySelector("[data-op-stage]") || root;
    var word = $(root, o.word);
    var steps = o.steps.map(function (s) {
      var layer = $(root, s.layer), media = $(root, s.media);
      return {
        from: $(root, s.from), to: s.to && s.to !== "center" ? $(root, s.to) : null,
        layer: layer, media: media, caption: $(root, s.caption),
        video: media ? media.querySelector("video") : null,
        o: 0, c: 0,               // open / close amounts, 0-1
        tw: null,                 // running tween (manual drive)
        userPaused: reduced,      // reduced motion: the video waits for the play button
        shown: null, drawn: "",   // last written visibility / state
        f: null, t: null, m: null // measured: hole, collapse target, media
      };
    });
    var W = 0, H = 0, top = 0, span = 1, target = 0, prog = 0, approach = reduced ? 1 : 0, approachT = approach;
    var raf = 0, last = 0, alive = true;

    /* ---------- measure (the only layout reads) ---------- */
    function centre(el, sr) {
      var r = el.getBoundingClientRect();
      return { x: r.left - sr.left + r.width / 2, y: r.top - sr.top + r.height / 2, w: r.width, h: r.height };
    }
    function measure() {
      if (word) word.style.transform = wordTransform(1);
      steps.forEach(function (s) { if (s.media) s.media.style.transform = "none"; });
      var sr = stage.getBoundingClientRect();
      W = sr.width; H = sr.height;
      steps.forEach(function (s) {
        s.f = s.from ? centre(s.from, sr) : { x: W / 2, y: H / 2, w: 0, h: 0 };
        s.t = s.to ? centre(s.to, sr) : null;
        if (s.media) {
          var mw = s.media.offsetWidth, mh = s.media.offsetHeight;
          s.m = { w: mw, h: mh, x: W / 2, y: H / 2 + H * o.mediaY,
                  s0: o.startScale != null ? o.startScale : clamp(s.f.h * .92 / (mh || 1), .05, 1) };
        }
      });
      var rr = root.getBoundingClientRect();
      top = rr.top + global.scrollY;
      span = Math.max(1, root.offsetHeight - H);         // the sticky stage is pinned for this long
      stage.style.setProperty("--op-my", (50 + o.mediaY * 100) + "%");   // the caption hangs below the media
      steps.forEach(function (s) { s.drawn = ""; });
      render();
    }

    /* ---------- render (writes only) ---------- */
    function wordTransform(a) {
      var e = outCubic(a);
      return "translate(" + (o.wordFrom[0] * (1 - e)).toFixed(2) + "%," + (o.wordFrom[1] * (1 - e)).toFixed(2) + "%) rotate(" + (o.wordRotate * e).toFixed(3) + "deg)";
    }
    function cover(x, y) {
      return Math.max(Math.hypot(x, y), Math.hypot(W - x, y), Math.hypot(x, H - y), Math.hypot(W - x, H - y)) + 2;
    }
    function play(s) { var p = s.video.play(); if (p && p.catch) p.catch(function () {}); }
    function renderStep(s) {
      var state = s.o + "/" + s.c;
      if (state === s.drawn) return;
      s.drawn = state;
      var eo = inOut(s.o), ec = inOut(s.c), x, y, r;
      if (s.c > 0) {
        var tx = s.t ? s.t.x : W / 2, ty = s.t ? s.t.y : H / 2, tr = s.t ? Math.min(s.t.w, s.t.h) / 2 : 0;
        x = tx; y = ty; r = lerp(cover(tx, ty), tr, ec);
      } else { x = s.f.x; y = s.f.y; r = cover(x, y) * eo; }
      var on = r > .5;
      if (s.shown !== on) { s.layer.style.visibility = on ? "visible" : "hidden"; s.shown = on; }
      s.layer.style.clipPath = "circle(" + r.toFixed(1) + "px at " + x.toFixed(1) + "px " + y.toFixed(1) + "px)";
      if (s.media && s.m) {
        var m = s.m, mx = lerp(s.f.x, m.x, eo), my = lerp(s.f.y, m.y, eo), sc = lerp(m.s0, 1, eo);
        if (s.c > 0 && s.t) {
          mx = lerp(m.x, s.t.x, ec); my = lerp(m.y, s.t.y, ec);
          sc = lerp(1, Math.min(s.t.w, s.t.h) / (m.h || 1), ec);
        }
        s.media.style.transform = "translate3d(" + (mx - m.w / 2).toFixed(1) + "px," + (my - m.h / 2).toFixed(1) + "px,0) scale(" + sc.toFixed(4) + ")";
      }
      if (s.caption) s.caption.style.opacity = (seg(s.o, .82, 1) * (1 - seg(s.c, 0, .3))).toFixed(3);
      if (s.video) {
        var want = s.o > .6 && s.c < .5 && !s.userPaused;
        if (want && s.video.paused) play(s);
        else if (!want && !s.video.paused) s.video.pause();
      }
    }
    function render() {
      if (word) word.style.transform = wordTransform(approach);
      steps.forEach(renderStep);
      if (o.onUpdate) o.onUpdate({ approach: approach, progress: prog, steps: steps.map(function (s) { return { o: s.o, c: s.c }; }) });
    }

    /* ---------- scroll drive ---------- */
    function fromScroll() {
      var y = global.scrollY, vh = global.innerHeight;
      approachT = reduced ? 1 : clamp((y - (top - vh)) / vh, 0, 1);
      target = clamp((y - top) / span, 0, 1);
    }
    function applyProgress(p) {
      var n = steps.length || 1;
      steps.forEach(function (s, i) {
        var local = clamp(p * n - i, 0, 1);
        var so = seg(local, o.open[0], o.open[1]), sc = seg(local, o.close[0], o.close[1]);
        if (reduced) { so = so > .5 ? 1 : 0; sc = sc > .5 ? 1 : 0; }
        s.o = so; s.c = sc;
      });
    }
    function frame(now) {
      raf = 0; if (!alive) return;
      var dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      var k = reduced ? 1 : 1 - Math.exp(-o.smooth * dt);
      prog += (target - prog) * k; approach += (approachT - approach) * k;
      if (Math.abs(target - prog) < 1e-4) prog = target;
      if (Math.abs(approachT - approach) < 1e-4) approach = approachT;
      applyProgress(prog); render();
      if (prog !== target || approach !== approachT) raf = requestAnimationFrame(frame); else last = 0;
    }
    function kick() { if (!raf && alive) raf = requestAnimationFrame(frame); }
    function onScroll() { fromScroll(); kick(); }

    /* ---------- manual drive ---------- */
    function stop(s) { if (s.tw) { cancelAnimationFrame(s.tw.id); s.tw.done(false); s.tw = null; } }
    // resolves true when it ran to the end, false when another tween or destroy() cut it short
    function tween(s, key, to, ms) {
      stop(s);
      var from = s[key], t0 = 0, dur = reduced ? 1 : ms;
      return new Promise(function (done) {
        function step(now) {
          if (!alive) return;
          t0 = t0 || now;
          var t = clamp((now - t0) / dur, 0, 1);
          s[key] = lerp(from, to, t);
          render();
          if (t < 1) s.tw.id = requestAnimationFrame(step); else { s.tw = null; done(true); }
        }
        s.tw = { id: requestAnimationFrame(step), done: done };
      });
    }
    function open(i) { var s = steps[i]; if (!s) return Promise.resolve(false); s.c = 0; return tween(s, "o", 1, o.openMs); }
    function close(i) {
      var s = steps[i]; if (!s) return Promise.resolve(false);
      return tween(s, "c", 1, o.closeMs).then(function (finished) {
        if (finished) { s.o = 0; s.c = 0; render(); }
        return finished;
      });
    }

    /* ---------- play / pause button inside media ---------- */
    var unbind = [];
    steps.forEach(function (s) {
      if (!s.video || !s.media) return;
      var btn = s.media.querySelector("[data-op-play]");
      if (!btn) return;
      function sync() { btn.setAttribute("aria-label", s.video.paused ? "Play" : "Pause"); btn.dataset.state = s.video.paused ? "paused" : "playing"; }
      function toggle() { s.userPaused = !s.video.paused; if (s.userPaused) s.video.pause(); else play(s); }
      btn.addEventListener("click", toggle);
      s.video.addEventListener("play", sync); s.video.addEventListener("pause", sync); sync();
      unbind.push(function () {
        btn.removeEventListener("click", toggle);
        s.video.removeEventListener("play", sync); s.video.removeEventListener("pause", sync);
      });
    });

    /* ---------- wiring ---------- */
    function onResize() { measure(); if (o.drive === "scroll") onScroll(); }
    var ro = new ResizeObserver(onResize);
    ro.observe(stage);
    ro.observe(document.body);                             // content above the section can still move it
    global.addEventListener("resize", onResize);
    if (o.drive === "scroll") global.addEventListener("scroll", onScroll, { passive: true });
    else approach = approachT = 1;
    measure();
    if (o.drive === "scroll") { fromScroll(); prog = target; approach = approachT; applyProgress(prog); render(); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (alive) onResize(); });

    return {
      open: open, close: close,
      set: function (i, ov, cv) { var s = steps[i]; if (!s) return; s.o = ov; s.c = cv || 0; render(); },
      get progress() { return prog; },
      measure: measure,
      destroy: function () {
        alive = false; cancelAnimationFrame(raf);
        steps.forEach(function (s) { stop(s); if (s.video) s.video.pause(); });
        global.removeEventListener("scroll", onScroll);
        global.removeEventListener("resize", onResize);
        ro.disconnect(); unbind.forEach(function (f) { f(); });
      }
    };
  }

  global.OPortal = { mount: mount };
})(window);
