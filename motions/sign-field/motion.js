/*
 * Sign Field — a full screen of two signs that keeps changing its mind.
 * Rebuilt from booleanSequence (booleansequence.niceunderground.xyz).
 *
 *   SignField.mount(root, { modes, ... }) → { mode, setMode(i), ripple(x, y), measure(), destroy() }
 *
 * The field is a 2D canvas grid. 3D noise decides each cell: above .5 it shows the first sign as a filled
 * tile, below it the second sign as an empty one. On top of the noise a cell flips when the pointer is
 * near (lens), when a click wave passes (ripple) and when the mode sweeps through. Only cells whose state
 * changed are drawn again.
 *
 * Markup: [data-sf-canvas], [data-sf-photo] behind it (shows where cells have opened), [data-sf-modes]
 * (buttons are added), [data-sf-block] (cells behind these stay blank, so text sits on the grid),
 * [data-sf-line] (split into letters that scramble into the current signs), [data-sf-loader].
 */
(function (global) {
  "use strict";

  var OPEN = 254, BLANK = 253, NONE = 255;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function expoOut(t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); }
  function inOut(n, t) { return t < .5 ? Math.pow(2 * t, n) / 2 : 1 - Math.pow(2 - 2 * t, n) / 2; }

  /* ---------- 3D Perlin noise ---------- */
  var P = (function () {
    var p = [], s = 1337, i, j, t; for (i = 0; i < 256; i++) p[i] = i;
    for (i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; j = s % (i + 1); t = p[i]; p[i] = p[j]; p[j] = t; }
    return new Uint8Array(p.concat(p));
  })();
  function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function grad(h, x, y, z) { h &= 15; var u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v); }
  function noise(x, y, z) {
    var X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; X &= 255; Y &= 255; Z &= 255;
    var u = fade(x), v = fade(y), w = fade(z), A = P[X] + Y, B = P[X + 1] + Y, AA = P[A & 255] + Z, AB = P[(A + 1) & 255] + Z, BA = P[B & 255] + Z, BB = P[(B + 1) & 255] + Z;
    function m(t, a, b) { return a + t * (b - a); }
    return m(w, m(v, m(u, grad(P[AA], x, y, z), grad(P[BA], x - 1, y, z)), m(u, grad(P[AB], x, y - 1, z), grad(P[BB], x - 1, y - 1, z))),
      m(v, m(u, grad(P[AA + 1], x, y, z - 1), grad(P[BA + 1], x - 1, y, z - 1)), m(u, grad(P[AB + 1], x, y - 1, z - 1), grad(P[BB + 1], x - 1, y - 1, z - 1))));
  }
  function fbm(x, y, z) { var a = .5, s = 0, n = 0; for (var i = 0; i < 4; i++) { s += a * noise(x, y, z); n += a; a *= .5; x *= 2; y *= 2; z *= 2; } return .5 + s / n * .82 * 1.4; }
  function hash(c, r) { var h = Math.sin(c * 127.1 + r * 311.7) * 43758.5453; return h - Math.floor(h); }

  function mount(root, options) {
    var o = Object.assign({
      modes: [{ signs: ["+", "-"], ink: "#fff", ground: "#000", scale: .0065 }],
      cell: 0,                  // px; 0 = 22 on phones, 28, 32 from 1400 px
      length: 1.7,              // scroll length after the first screen, in stage heights
      zoom: 3.2,                // the cells grow to 1 + zoom while you scroll
      speed: .6,                // noise time per second
      lens: 3.6,                // cells flipped around the pointer
      sweep: 1150,              // ms for a new mode to cross the screen
      autoplay: 9000,           // ms between modes until someone picks one; 0 = off
      intro: true,
      font: "700 1px 'JetBrains Mono', monospace"
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function $(s) { return root.querySelector("[data-sf-" + s + "]"); }
    var stage = root.querySelector(".sf__stage"), canvas = $("canvas"), ctx = canvas.getContext("2d"), ui = $("ui"), loader = $("loader"), modesEl = $("modes");
    var blocks = Array.from(root.querySelectorAll("[data-sf-block]"));

    /* ---------- title letters ---------- */
    var letters = [], lines = Array.from(root.querySelectorAll("[data-sf-line]")), texts = lines.map(function (l) { return l.textContent; });
    lines.forEach(function (l) {
      var s = l.textContent; l.textContent = "";
      s.split("").forEach(function (ch) {
        var w = document.createElement("i"), g = document.createElement("i"); g.textContent = ch; w.appendChild(g); l.appendChild(w);
        letters.push({ box: w, el: g, ch: ch, shown: ch, at: 0 });
      });
    });

    /* ---------- buttons ---------- */
    var buttons = o.modes.map(function (m, i) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = m.signs.join(" "); b.setAttribute("aria-label", "Signs " + m.signs.join(" and "));
      b.addEventListener("click", function () { auto = false; setMode(i); }); modesEl.appendChild(b); return b;
    });
    var pauseBtn = document.createElement("button"); pauseBtn.type = "button"; pauseBtn.textContent = "Pause"; modesEl.appendChild(pauseBtn);
    pauseBtn.addEventListener("click", function () { paused = !paused; pauseBtn.textContent = paused ? "Play" : "Pause"; pauseBtn.setAttribute("aria-pressed", paused); wake(); });

    /* ---------- state ---------- */
    var W = 1, H = 1, dpr = 1, base = 28, top = 0, rects = [], state = new Uint8Array(0), cols = 0, rows = 0, cellNow = -1;
    var tiles = {}, tileSize = 0, t = 40, raf = 0, last = 0, alive = true, seen = true, paused = reduced, auto = !!o.autoplay && !reduced;
    var mode = 0, prev = 0, mix = 1, sweepAt = 0, modeAt = 0, waves = [], pointer = null, target = 0, prog = 0;
    var t0 = 0, introDone = !o.intro || reduced, scrambleAt = -1e9, risen = introDone;

    function measure() {
      W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(global.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      base = o.cell || (W < 600 ? 22 : W >= 1400 ? 32 : 28);
      top = root.getBoundingClientRect().top + global.scrollY;
      letters.forEach(function (l) { l.box.style.width = ""; l.el.style.marginInline = ""; if (l.shown !== l.ch) l.el.textContent = l.shown = l.ch; });
      letters.forEach(function (l) { l.w = l.box.offsetWidth; });
      letters.forEach(function (l) { l.box.style.width = l.w + "px"; l.el.style.textAlign = "center"; l.el.style.marginInline = "-.3em"; });
      var s = stage.getBoundingClientRect(), pad = base * .3;
      rects = blocks.concat(modesEl).map(function (b) { var r = b.getBoundingClientRect(); return [r.left - s.left - pad, r.top - s.top - pad * .6, r.right - s.left + pad, r.bottom - s.top + pad * .6]; });
      cellNow = -1;
    }

    /* ---------- tiles: two per mode, drawn once per size ---------- */
    function tile(m, on) {
      var k = m * 2 + (on ? 1 : 0); if (tiles[k]) return tiles[k];
      var c = document.createElement("canvas"), x = c.getContext("2d"), q = o.modes[m], s = tileSize; c.width = c.height = s;
      x.fillStyle = on ? q.ink : q.ground; x.fillRect(0, 0, s, s);
      x.fillStyle = on ? q.ground : q.ink; x.font = o.font.replace("1px", s * .6 + "px"); x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText(q.signs[on ? 0 : 1], s / 2, s * .54);
      return tiles[k] = c;
    }

    function draw(cell, open) {
      var px = cell * dpr, fresh = Math.abs(cell - cellNow) > .01, i, j, c, r;
      var cx = W / 2, cy = H / 2, c0 = -Math.ceil(cx / cell), r0 = -Math.ceil(cy / cell);
      if (fresh) {
        cellNow = cell; cols = Math.ceil(W / cell) + 2; rows = Math.ceil(H / cell) + 2;
        if (Math.ceil(px) !== tileSize) { tileSize = Math.ceil(px); tiles = {}; }
        state = new Uint8Array(cols * rows).fill(NONE);
      }
      var from = o.modes[prev], to = o.modes[mode], lens = pointer ? o.lens * base : 0;
      for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) {
        c = c0 + i; r = r0 + j;
        var x = cx + c * cell, y = cy + r * cell, mx = x + cell / 2, my = y + cell / 2, h = hash(c, r);
        var turned = mix >= 1 || (i / cols * .55 + j / rows * .45 + h * .18) / 1.18 < mix, m = turned ? mode : prev, q = turned ? to : from;
        var v = fbm(c * base * q.scale, r * base * q.scale, t * .12), on = v > .5, s;
        if (open > 0 && v * .7 + h * .3 < open * 1.15) s = OPEN;
        else {
          if (pointer) { var dx = mx - pointer[0], dy = my - pointer[1]; if (dx * dx + dy * dy < lens * lens) on = !on; }
          for (var w = 0; w < waves.length; w++) { var d = Math.hypot(mx - waves[w].x, my - waves[w].y); if (Math.abs(d - waves[w].r) < base * 1.4) on = !on; }
          s = m * 2 + (on ? 1 : 0);
          if (!open && risen) for (var b = 0; b < rects.length; b++) { var R = rects[b]; if (mx > R[0] && mx < R[2] && my > R[1] && my < R[3]) { s = BLANK - m; break; } }
        }
        var k = j * cols + i; if (state[k] === s) continue; state[k] = s;
        var X = Math.round(x * dpr), Y = Math.round(y * dpr), S = Math.round((x + cell) * dpr) - X, T = Math.round((y + cell) * dpr) - Y;
        if (s === OPEN) ctx.clearRect(X, Y, S, T);
        else if (s > 200) { ctx.fillStyle = q.ground; ctx.fillRect(X, Y, S, T); }
        else ctx.drawImage(tile(m, on), X, Y, S, T);
      }
    }

    /* ---------- modes ---------- */
    function paint(i) {
      root.style.setProperty("--sf-ink", o.modes[i].ink); root.style.setProperty("--sf-ground", o.modes[i].ground);
      buttons.forEach(function (b, k) { b.setAttribute("aria-pressed", k === i); });
    }
    function setMode(i) {
      if (i === mode && mix >= 1) return;
      prev = mode; mode = i; mix = reduced ? 1 : 0; sweepAt = modeAt = performance.now(); if (reduced) { paint(i); cellNow = -1; } else scrambleAt = sweepAt + 180;
      wake();
    }
    function ripple(x, y) { if (reduced) return; waves.push({ x: x, y: y, at: performance.now(), r: 0 }); if (waves.length > 6) waves.shift(); wake(); }

    function drawLetters(now) {
      letters.forEach(function (l, i) {
        var p = (now - scrambleAt - i * 40) / 800, ch = l.ch;
        if (p > 0 && p < 1) ch = o.modes[mode].signs[(Math.floor((now - scrambleAt) / 166) + i * 7) % 5 % 2];   // new sign every sixth of a second
        if (ch !== l.shown) { l.el.textContent = ch; l.shown = ch; }
      });
    }

    /* ---------- intro: count, shut the panel, let the cells settle ---------- */
    function intro(ms) {
      var num = loader.querySelector("b"), pane = loader.querySelector("i");
      var n = ms < 1100 ? 72 * inOut(2, ms / 1100) : 72 + 28 * inOut(3, clamp((ms - 1100) / 700, 0, 1)), txt = String(Math.round(n)).padStart(3, "0");
      if (num.textContent !== txt) num.textContent = txt;
      var a = clamp((ms - 1950) / 350, 0, 1), b = clamp((ms - 2150) / 500, 0, 1), c = clamp((ms - 2650) / 320, 0, 1);
      num.style.transform = "scaleY(" + (1 - a * a * a) + ")";
      pane.style.transform = "scale(" + (1 - c) + "," + (1 - .996 * b * b * b * b) + ")";
      pane.style.background = b >= 1 ? o.modes[0].ink : "";
      var z = clamp((ms - 2350) / 1800, 0, 1);
      letters.forEach(function (l, i) { l.el.style.transform = "translate3d(0," + 115 * (1 - expoOut(clamp((ms - 2900 - i * 60) / 1200, 0, 1))) + "%,0)"; });
      risen = ms > 2750; ui.style.opacity = ms > 2750 ? 1 : 0;
      if (ms > 2900 && scrambleAt < 0) scrambleAt = t0 + 3000;
      if (ms > 4400 + letters.length * 60) { introDone = true; loader.style.display = "none"; letters.forEach(function (l) { l.el.style.transform = ""; }); modeAt = performance.now(); }
      return 1 + (150 / base - 1) * (1 - expoOut(z));
    }

    function frame(now) {
      raf = 0; if (!alive) return;
      var dt = Math.min(.05, (now - (last || now)) / 1000); last = now; if (!t0) t0 = now;
      if (!paused) t += dt * o.speed;
      prog += (target - prog) * (reduced ? 1 : 1 - Math.exp(-9 * dt)); if (Math.abs(target - prog) < 1e-4) prog = target;
      if (mix < 1) { mix = inOut(2, clamp((now - sweepAt) / o.sweep, 0, 1)); if (mix > .42 && mode !== painted) { painted = mode; paint(mode); } }
      waves = waves.filter(function (w) { w.r = (now - w.at) * .9; return now - w.at < 2200; });
      var z = introDone ? 1 : intro(now - t0);
      drawLetters(now);
      var grow = 1 + clamp(prog / .72, 0, 1) * o.zoom, open = clamp((prog - .3) / .62, 0, 1);
      ui.style.opacity = introDone ? 1 - clamp((prog - .04) / .14, 0, 1) : ui.style.opacity; ui.style.visibility = prog > .19 ? "hidden" : "visible";
      if (introDone) risen = prog < .12;
      draw(base * z * grow, open);
      if (auto && introDone && !paused && prog < .1 && now - modeAt > o.autoplay) setMode((mode + 1) % o.modes.length);
      if (seen && !document.hidden && (!paused || mix < 1 || waves.length || prog !== target || !introDone || now - scrambleAt < 1600)) raf = requestAnimationFrame(frame); else last = 0;
    }
    var painted = 0;
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }

    function at(e) { var r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function onMove(e) { if (e.pointerType === "touch") return; pointer = at(e); wake(); }
    function onLeave() { pointer = null; wake(); }
    function onClick(e) { var p = at(e); ripple(p[0], p[1]); }
    function onScroll() { target = clamp((global.scrollY - top) / Math.max(1, root.offsetHeight - H), 0, 1); wake(); }
    canvas.addEventListener("pointermove", onMove); canvas.addEventListener("pointerleave", onLeave); canvas.addEventListener("click", onClick);
    global.addEventListener("scroll", onScroll, { passive: true }); document.addEventListener("visibilitychange", wake);
    var ro = new ResizeObserver(function () { measure(); onScroll(); }); ro.observe(stage);
    var io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }); io.observe(root);

    root.style.height = (1 + o.length) * 100 + "vh";
    paint(0); if (introDone) loader.style.display = "none"; if (paused) { pauseBtn.textContent = "Play"; pauseBtn.setAttribute("aria-pressed", "true"); }
    measure(); onScroll();
    if (global.scrollY > top + H * .4) { introDone = risen = true; loader.style.display = "none"; }   // came back mid-page: no intro
    if (document.fonts) document.fonts.ready.then(function () { if (alive) { tiles = {}; measure(); wake(); } });

    return {
      get mode() { return mode; }, setMode: setMode, ripple: ripple, measure: measure,
      destroy: function () {
        alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
        global.removeEventListener("scroll", onScroll); document.removeEventListener("visibilitychange", wake);
        canvas.removeEventListener("pointermove", onMove); canvas.removeEventListener("pointerleave", onLeave); canvas.removeEventListener("click", onClick);
        modesEl.textContent = ""; lines.forEach(function (l, i) { l.textContent = texts[i]; });
      }
    };
  }

  global.SignField = { mount: mount };
})(window);
