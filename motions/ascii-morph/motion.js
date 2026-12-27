/*
 * ASCII Morph — pictures made of characters. Every character is a particle: when the picture changes,
 * each one flies to the nearest cell of the next picture that wants the same character, and on the way
 * it walks through the density ramp ("$MBNQ … -.· ") so the glyph changes as it moves. Click to shatter
 * the picture: the characters fall, bounce on the floor and the next picture is assembled from the pile.
 *
 *   var m = AsciiMorph.mount(preElement, {
 *     scenes: [img | canvas | function (g, w, h) {} | { text: "HELLO", font: "…" } |
 *              { photo: img, invert: false, gamma: 1, floor: .1 }],   // cut-out photo: transparent = empty cells
 *     duration: 1700,      // ms per morph
 *     interval: 3800,      // auto-advance (0 = off)
 *     fit: "contain",      // or "cover", for images
 *     repel: 7,            // pointer push radius in cells (0 = off)
 *     clickToBreak: true,  // click shatters the picture and builds the next one from the pile
 *     onScene: function (i) {}
 *   }) → { show(i), next(), explode(), sample(source), morphTo(particles), index, destroy() }
 *
 *   var d = AsciiMorph.decode(cardElement, { trigger: "hover" | "view" | "manual" }) → { play(), reverse(), destroy() }
 *     cardElement holds an <img> and a <pre>: the photo is shown as characters, and decodes into the real
 *     photo (characters scramble, settle, then a row sweep swaps glyphs for pixels).
 *
 * Photo scenes: images must be loaded first. `invert` is for light glyphs on a dark screen (bright = dense),
 * `floor` keeps the weakest parts of the object visible as thin glyphs.
 *
 * Scene functions draw on a white canvas in "square pixel" space (w × h already corrected for the tall
 * character cell): dark = dense character, white = empty cell.
 */
(function (global) {
  "use strict";

  // Darkest → lightest. The trailing space is "empty".
  var RAMP = "$MBNQØW@&R8GD6S9ÖOH#ÉE5UK0ÄÅA2XP34ZC%VIF17YTJL[]?}{()<>|=+\\/^!\";*_:~,'-.·` ";
  var CODES = []; for (var ci = 0; ci < RAMP.length; ci++) CODES.push(RAMP.charCodeAt(ci));
  var SPACE = RAMP.length - 1;
  var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }   // cubic in-out

  /* ---------- grid metrics: how many monospace cells fit in the element ---------- */
  function metrics(pre) {
    var probe = document.createElement("span");
    probe.textContent = "MMMMMMMMMM";
    probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre;";
    pre.appendChild(probe);
    var chW = probe.getBoundingClientRect().width / 10, lineH = probe.getBoundingClientRect().height;
    var cs = getComputedStyle(pre), lh = parseFloat(cs.lineHeight);
    if (lh) lineH = lh;
    pre.removeChild(probe);
    var r = pre.getBoundingClientRect();
    return { cols: Math.max(1, Math.round(r.width / chW)), rows: Math.max(1, Math.round(r.height / lineH)), aspect: lineH / chW };
  }

  /* ---------- source → list of { x, y, v } (x, y normalised 0..1, v = ramp index) ---------- */
  function rasterise(source, cols, rows, aspect, fit) {
    var S = 4, w = cols * S, h = Math.round(rows * aspect * S);
    var big = document.createElement("canvas"), isImage = false; big.width = w; big.height = h;
    var g = big.getContext("2d");
    var photo = source && source.photo ? source : null;
    if (photo) source = photo.photo;
    else { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); }
    if (typeof source === "function") source(g, w, h);
    else if (source && source.text != null) {
      g.fillStyle = source.color || "#000";
      var size = h * (source.size || .6);
      g.font = (source.font || "900 {s}px sans-serif").replace("{s}", size);
      var tw = g.measureText(source.text).width;
      if (tw > w * .92) { size *= w * .92 / tw; g.font = (source.font || "900 {s}px sans-serif").replace("{s}", size); }
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(source.text, w / 2, h / 2 + size * .04);
    } else if (source) {
      var iw = source.naturalWidth || source.videoWidth || source.width, ih = source.naturalHeight || source.videoHeight || source.height;
      if (iw && ih) {
        isImage = true;
        var k = Math[fit === "cover" ? "max" : "min"](w / iw, h / ih), dw = iw * k, dh = ih * k;
        g.drawImage(source, (w - dw) / 2, (h - dh) / 2, dw, dh);
      }
    }
    var small = document.createElement("canvas"); small.width = cols; small.height = rows;
    var s = small.getContext("2d");
    s.imageSmoothingEnabled = true; s.imageSmoothingQuality = "high";
    s.drawImage(big, 0, 0, cols, rows);
    var d = s.getImageData(0, 0, cols, rows).data, out = [], n = cols * rows, L = new Float32Array(n), i;
    if (photo) return photoCells(photo, d, cols, rows);
    for (i = 0; i < n; i++) L[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2];
    // photos sit in the mid-tones: stretch the 4th..96th percentile to full range, so the ramp reads
    if (isImage) {
      var sorted = Array.prototype.slice.call(L).sort(function (a, b) { return a - b; });
      var lo = sorted[Math.floor(n * .04)], hi = sorted[Math.floor(n * .96)], span = Math.max(1, hi - lo);
      for (i = 0; i < n; i++) L[i] = 255 * Math.pow(clamp((L[i] - lo) / span, 0, 1), .75);
    }
    for (i = 0; i < n; i++) {
      var v = Math.ceil(SPACE * L[i] / 255);
      if (v < SPACE) out.push({ x: (i % cols) / cols, y: Math.floor(i / cols) / rows, v: v });
    }
    return out;
  }

  /* A cut-out photo: only opaque cells count, their light is stretched to the whole ramp. */
  function photoCells(photo, d, cols, rows) {
    var n = cols * rows, L = [], at = [], out = [], floor = photo.floor == null ? .1 : photo.floor;
    for (var i = 0; i < n; i++) if (d[i * 4 + 3] > 110) { at.push(i); L.push(.299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]); }
    var sorted = L.slice().sort(function (a, b) { return a - b; }), lo = sorted[Math.floor(L.length * .03)] || 0, hi = sorted[Math.floor(L.length * .97)] || 255;
    for (i = 0; i < at.length; i++) {
      var t = Math.pow(clamp((L[i] - lo) / Math.max(1, hi - lo), 0, 1), photo.gamma || 1), dense = floor + (1 - floor) * (photo.invert ? t : 1 - t);
      out.push({ x: (at[i] % cols) / cols, y: Math.floor(at[i] / cols) / rows, v: Math.round((1 - dense) * (SPACE - 1)) });
    }
    return out;
  }

  /* ---------- nearest-neighbour pool with a uniform grid (items are taken once) ---------- */
  function Pool(items, n) {
    this.n = n; this.cells = new Array(n * n); this.left = items.length;
    for (var i = 0; i < items.length; i++) {
      var it = items[i], k = this.key(it.x, it.y);
      (this.cells[k] || (this.cells[k] = [])).push(it);
    }
  }
  Pool.prototype.key = function (x, y) { var n = this.n; return clamp(Math.floor(y * n), 0, n - 1) * n + clamp(Math.floor(x * n), 0, n - 1); };
  Pool.prototype.take = function (x, y, keep) {
    if (!this.left) return null;
    var n = this.n, cx = clamp(Math.floor(x * n), 0, n - 1), cy = clamp(Math.floor(y * n), 0, n - 1);
    var best = null, bd = Infinity, bc = null, bi = -1;
    for (var ring = 0; ring < n; ring++) {
      for (var gy = cy - ring; gy <= cy + ring; gy++) {
        if (gy < 0 || gy >= n) continue;
        for (var gx = cx - ring; gx <= cx + ring; gx++) {
          if (gx < 0 || gx >= n || (Math.abs(gx - cx) !== ring && Math.abs(gy - cy) !== ring)) continue;
          var c = this.cells[gy * n + gx]; if (!c) continue;
          for (var j = 0; j < c.length; j++) {
            var dx = c[j].x - x, dy = c[j].y - y, dd = dx * dx + dy * dy;
            if (dd < bd) { bd = dd; best = c[j]; bc = c; bi = j; }
          }
        }
      }
      // anything in a further ring is at least `ring` cells away
      if (best && Math.sqrt(bd) <= ring / n) break;
    }
    if (best && !keep) { bc[bi] = bc[bc.length - 1]; bc.pop(); this.left--; }
    return best;
  };

  /* =================================================================== */
  function mount(pre, options) {
    var o = Object.assign({ scenes: [], duration: 1700, interval: 3800, fit: "contain", repel: 7, clickToBreak: true, onScene: null }, options);
    var M, parts = [], cache = [], index = -1, raf = 0, last = 0, timer = 0, visible = true, dirty = true;
    var pointer = { x: 0, y: 0, on: 0, amt: 0 }, buf = null;
    pre.setAttribute("aria-hidden", "true");
    pre.classList.add("am-field");

    function sample(src) { return rasterise(src, M.cols, M.rows, M.aspect, o.fit); }
    function sceneAt(i) {
      var key = M.cols + "x" + M.rows;
      if (!cache[i] || cache[i].key !== key) cache[i] = { key: key, list: sample(o.scenes[i]) };
      return cache[i].list;
    }

    // Each current character picks the nearest free target that wants the same glyph, else the nearest of any.
    function morphTo(targets) {
      var now = performance.now(), dur = o.duration;
      if (!targets.length) targets = [{ x: .5, y: .5, v: SPACE }];
      var byV = {}, i;
      for (i = 0; i < targets.length; i++) (byV[targets[i].v] || (byV[targets[i].v] = [])).push(targets[i]);
      var pools = {}; for (var v in byV) pools[v] = new Pool(byV[v], 24);
      var all = new Pool(targets, 24), used = new Set(), fresh = parts.filter(function (p) { return !p.dead; });
      var recycle = null;
      // pass 1: same glyph
      var rest = [];
      for (i = 0; i < fresh.length; i++) {
        var p = fresh[i], pl = pools[p.v], t = null;
        while (pl && (t = pl.take(p.x, p.y)) && used.has(t)) t = null;
        if (t) { used.add(t); go(p, t, false); } else rest.push(p);
      }
      // pass 2: any glyph; when the targets run out the leftovers fly to a target anyway and vanish there
      for (i = 0; i < rest.length; i++) {
        var q = rest[i], tt = null;
        while ((tt = all.take(q.x, q.y)) && used.has(tt)) tt = null;
        if (tt) { used.add(tt); go(q, tt, false); }
        else { recycle = recycle || new Pool(targets, 24); go(q, recycle.take(q.x, q.y, true) || targets[0], true); }
      }
      // pass 3: targets nobody took are born as blanks next to the nearest character and grow in
      var src = fresh.length ? new Pool(fresh, 24) : null;
      for (i = 0; i < targets.length; i++) {
        if (used.has(targets[i])) continue;
        var near = src ? src.take(targets[i].x, targets[i].y, true) : null;
        var b = { x: near ? near.x : targets[i].x, y: near ? near.y : targets[i].y, v: SPACE, vx: 0, vy: 0 };
        parts.push(b); go(b, targets[i], false);
      }
      function go(p, t, remove) { p.t = t; p.t0 = now; p.dur = dur; p.v0 = p.v; p.remove = remove; p.g = 0; }
      if (reduced) settleAll();
      dirty = true; wake();
    }
    function settleAll() {
      parts = parts.filter(function (p) { return !(p.t && p.remove); });
      parts.forEach(function (p) { if (p.t) { p.x = p.t.x; p.y = p.t.y; p.v = p.t.v; p.t = null; } p.vx = p.vy = 0; p.g = 0; });
    }

    function show(i) {
      if (!o.scenes.length) return;
      index = ((i % o.scenes.length) + o.scenes.length) % o.scenes.length;
      morphTo(sceneAt(index));
      if (o.onScene) o.onScene(index);
      schedule();
    }
    function next() { show(index + 1); }

    // Shatter: outward kick by horizontal position + random lift, then gravity, floor bounce and friction.
    function explode(spread, autoNext) {
      spread = spread == null ? .3 : spread;
      if (reduced) { if (autoNext !== false) next(); return; }
      var minX = Infinity, maxX = -Infinity;
      parts.forEach(function (p) { if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x; });
      if (minX === maxX) { minX = 0; maxX = 1; }
      parts.forEach(function (p) {
        if (p.t) { if (p.remove) p.dead = true; p.t = null; }
        var r = (p.x - minX) / (maxX - minX);
        p.vx = (-spread + 2 * spread * r) + (Math.random() - .5) * spread * .5;
        p.vy = -(.5 + Math.random() * spread);
        p.g = 2.4;
      });
      parts = parts.filter(function (p) { return !p.dead; });
      clearTimeout(timer);
      if (autoNext !== false) timer = setTimeout(next, 1100);
      dirty = true; wake();
    }

    function step(dt) {
      var now = performance.now(), floor = (M.rows - 1) / M.rows, active = false;
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        if (p.t) {
          var r = ease(clamp((now - p.t0) / p.dur, 0, 1)), k = Math.min(1, dt * 10 * r);
          p.x += (p.t.x - p.x) * k; p.y += (p.t.y - p.y) * k; p.vx -= p.vx * k; p.vy -= p.vy * k;
          // free-fall continues underneath the pull while the morph is still weak
          if (p.vx || p.vy) { p.x += p.vx * dt * (1 - r); p.y += p.vy * dt * (1 - r); }
          p.v = p.v0 === p.t.v ? p.t.v : Math.round(p.v0 + (p.t.v - p.v0) * r);
          if (r >= 1 && Math.abs(p.x - p.t.x) < .001 && Math.abs(p.y - p.t.y) < .001) {
            if (p.remove) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
            p.x = p.t.x; p.y = p.t.y; p.v = p.t.v; p.vx = p.vy = 0; p.t = null;
          }
          active = true;
        } else if (p.g) {
          p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.x < 0) { p.x = 0; p.vx *= -.7; } else if (p.x > 1 - 1 / M.cols) { p.x = 1 - 1 / M.cols; p.vx *= -.7; }
          if (p.y >= floor) {
            p.y = floor; p.vy *= -.4; p.vx *= .9;
            if (Math.abs(p.vy) < .05) { p.vy = 0; p.vx *= .9; if (Math.abs(p.vx) < .005) { p.vx = 0; p.g = 0; } }
          }
          active = true;
        }
      }
      return active;
    }

    function render() {
      var cols = M.cols, rows = M.rows, n = cols * rows;
      if (!buf || buf.length !== n) buf = new Uint16Array(n);
      buf.fill(CODES[SPACE]);
      var px = pointer.x * cols, py = pointer.y * rows, R = o.repel, amt = pointer.amt, asp = M.aspect;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i], cx = p.x * cols, cy = p.y * rows;
        if (amt > .001 && R) {
          var dx = cx - px, dy = (cy - py) * asp, d = Math.sqrt(dx * dx + dy * dy);
          if (d < R && d > .0001) { var f = (1 - d / R); f = f * f * R * .7 * amt; cx += dx / d * f; cy += dy / d * f / asp; }
        }
        var c = Math.round(cx), r = Math.round(cy);
        if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
        var j = r * cols + c;
        if (p.remove && buf[j] !== CODES[SPACE]) continue;
        if (p.v < SPACE) buf[j] = CODES[p.v];
      }
      var lines = [];
      for (var y = 0; y < rows; y++) lines.push(String.fromCharCode.apply(null, buf.subarray(y * cols, y * cols + cols)));
      pre.textContent = lines.join("\n");
    }

    function frame(ts) {
      raf = 0;
      var dt = last ? Math.min(.1, (ts - last) / 1000) : 1 / 60; last = ts;
      var target = pointer.on, before = pointer.amt;
      pointer.amt += (target - pointer.amt) * (1 - Math.exp(-dt * 8));
      var moving = step(dt), poke = Math.abs(pointer.amt - before) > .0005 || (pointer.on && pointer.moved);
      pointer.moved = false;
      if (moving || poke || dirty) { render(); dirty = false; }
      if (moving || Math.abs(pointer.amt - target) > .001) wake(); else last = 0;
    }
    function wake() { if (!raf && visible) raf = requestAnimationFrame(frame); }

    function schedule() {
      clearTimeout(timer);
      if (o.interval && visible && !document.hidden) timer = setTimeout(next, o.interval + o.duration);
    }

    function resize() {
      var m = metrics(pre);
      if (M && m.cols === M.cols && m.rows === M.rows) return;
      M = m; cache = [];
      if (index < 0) { if (o.scenes.length) show(0); return; }
      parts = sceneAt(index).map(function (t) { return { x: t.x, y: t.y, v: t.v, vx: 0, vy: 0 }; });
      dirty = true; wake();
    }

    function onMove(e) {
      var r = pre.getBoundingClientRect();
      pointer.x = (e.clientX - r.left) / r.width; pointer.y = (e.clientY - r.top) / r.height;
      pointer.on = 1; pointer.moved = true; wake();
    }
    function onLeave() { pointer.on = 0; wake(); }
    function onClick() { explode(); }  // shatter, then the next picture is built from the pile
    function onVis() { if (document.hidden) clearTimeout(timer); else schedule(); }

    var ro = new ResizeObserver(resize); ro.observe(pre);
    var io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) { wake(); schedule(); } else clearTimeout(timer); });
    io.observe(pre);
    if (o.repel && !reduced) { pre.addEventListener("pointermove", onMove); pre.addEventListener("pointerleave", onLeave); }
    if (o.clickToBreak) pre.addEventListener("click", onClick);
    document.addEventListener("visibilitychange", onVis);
    resize();
    if (document.fonts) document.fonts.ready.then(function () { M = null; resize(); });

    return {
      show: show, next: next, explode: explode, morphTo: morphTo,
      sample: function (src) { return sample(src); },
      get index() { return index; },
      setScenes: function (s) { o.scenes = s; cache = []; },
      destroy: function () {
        cancelAnimationFrame(raf); clearTimeout(timer); ro.disconnect(); io.disconnect();
        pre.removeEventListener("pointermove", onMove); pre.removeEventListener("pointerleave", onLeave);
        pre.removeEventListener("click", onClick); document.removeEventListener("visibilitychange", onVis);
        pre.textContent = ""; pre.classList.remove("am-field");
      }
    };
  }

  /* =================================================================== */
  /* Decode: a photo shown as characters; on trigger the glyphs scramble, settle, and a row sweep
     swaps them for the real photo. Reverse plays the sweep backwards. */
  function decode(card, options) {
    var o = Object.assign({ trigger: "hover", scramble: 520, sweep: 700, fit: "cover" }, options);
    var img = card.querySelector("img"), pre = card.querySelector("pre");
    var M, target = null, settle = null, raf = 0, t0 = 0, dir = 0, p = 0, from = 0;
    card.classList.add("am-decode");
    pre.setAttribute("aria-hidden", "true");

    function build() {
      if (!(img.complete && img.naturalWidth)) return;
      M = metrics(pre);
      var list = rasterise(img, M.cols, M.rows, M.aspect, o.fit);
      target = new Uint16Array(M.cols * M.rows).fill(SPACE);
      list.forEach(function (q) { target[Math.round(q.y * M.rows) * M.cols + Math.round(q.x * M.cols)] = q.v; });
      // each cell settles at its own moment, rows from the top a little earlier
      settle = new Float32Array(target.length);
      for (var i = 0; i < settle.length; i++) settle[i] = Math.random() * .7 + Math.floor(i / M.cols) / M.rows * .3;
      draw(1);
    }
    function draw(s) {          // s: 0 = all scrambled, 1 = all settled
      var cols = M.cols, lines = [], row = new Uint16Array(cols);
      for (var y = 0; y < M.rows; y++) {
        for (var x = 0; x < cols; x++) {
          var i = y * cols + x, v = target[i];
          if (s < settle[i]) v = v === SPACE && Math.random() > .25 ? SPACE : (Math.random() * (SPACE - 1)) | 0;
          row[x] = CODES[v];
        }
        lines.push(String.fromCharCode.apply(null, row));
      }
      pre.textContent = lines.join("\n");
    }
    function frame(ts) {
      raf = 0;
      if (!t0) t0 = ts;
      var total = o.scramble + o.sweep, t = clamp((ts - t0) / total, 0, 1);
      p = dir > 0 ? from + (1 - from) * t : from * (1 - t);
      var sp = p * total;
      // phase 1 (forward only): the glyphs scramble and lock in; phase 2: the sweep reveals the photo
      if (dir > 0 && sp < o.scramble) draw(sp / o.scramble);
      var sw = ease(clamp((sp - o.scramble) / o.sweep, 0, 1));
      card.style.setProperty("--am-sweep", (sw * 120 - 10).toFixed(2) + "%");
      if (t < 1) raf = requestAnimationFrame(frame); else if (dir > 0) draw(1);
    }
    function run(d) {
      if (!target) return;
      if (reduced) { card.style.setProperty("--am-sweep", d > 0 ? "110%" : "-10%"); return; }
      from = p; dir = d; t0 = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    }
    function play() { run(1); }
    function reverse() { run(-1); }

    var io = null;
    if (o.trigger === "hover") { card.addEventListener("pointerenter", play); card.addEventListener("pointerleave", reverse); card.addEventListener("focusin", play); card.addEventListener("focusout", reverse); }
    if (o.trigger === "view") { io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { play(); io.disconnect(); } }, { threshold: .5 }); io.observe(card); }
    if (img.complete) build(); else img.addEventListener("load", build, { once: true });
    var ro = new ResizeObserver(function () { if (target) build(); }); ro.observe(pre);
    card.style.setProperty("--am-sweep", "-10%");

    return {
      play: play, reverse: reverse,
      destroy: function () {
        cancelAnimationFrame(raf); ro.disconnect(); if (io) io.disconnect();
        card.removeEventListener("pointerenter", play); card.removeEventListener("pointerleave", reverse);
        card.removeEventListener("focusin", play); card.removeEventListener("focusout", reverse);
      }
    };
  }

  global.AsciiMorph = { mount: mount, decode: decode, rasterise: rasterise, RAMP: RAMP };
})(window);
