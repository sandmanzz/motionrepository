/*
 * Tile Bloom — a loader whose guide lines become the frame of the page: the square stretches, the panel lifts,
 * tiles grow from the middle outwards, and the round one later drops out and rolls down the page.
 * Rebuilt from the homepage of Loopsii (loopsii.com).
 *
 *   TileBloom.mount(root, { tiles, words, ... }) → { replay(), measure(), destroy() }
 *
 * The loader never hands over to a second element. One set of lines and one button are placed by the same
 * rectangle all the way: small square → wide frame → full page width while scrolling.
 */
(function (global) {
  "use strict";

  var COUNT = 1.5, STRETCH = .95, LIFT = .85, TILE = .75, LINE = .9;      // seconds
  var SHAPES = ["square", "square", "square", "square", "square", "square", "square", "square", "circle", "circle", "arch", "leaf", "quarter", "quarter2", "diamond", "tri", "tri2", "scoop"];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function inOut(t) { t = clamp(t, 0, 1); return t < .5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2; }
  function out(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 4); }
  function pop(t) { t = clamp(t, 0, 1) - 1; return 1 + 2.1 * t * t * t + 1.1 * t * t; }       // a small overshoot
  function random(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function mount(root, options) {
    var o = Object.assign({
      tiles: [],                    // picture URLs, square
      words: [], wordMs: 2600,      // second line of the headline takes turns
      columns: 11, rows: 3,         // tiles in the frame; narrow screens use 5 x 4
      seed: 23,                     // another number, another pattern
      drift: [-.34, .26, -.18, .3], // sideways px per scrolled px, per row
      lock: true                    // no scrolling while the loader runs
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches, page = document.documentElement;
    function $(s) { return root.querySelector("[data-tb-" + s + "]"); }
    var hero = $("hero"), mosaic = $("mosaic"), panel = $("panel"), guides = $("guides"), count = $("count"), button = $("button"), slot = $("slot"), words = $("words"), about = root.querySelector(".tb__text"), aboutText = about.textContent;
    var lines = Array.from(guides.querySelectorAll("i")), dots = Array.from(guides.querySelectorAll("b")), names = Array.from(guides.querySelectorAll("span")), heads = Array.from(hero.querySelectorAll(".tb__line > span")), rolls = [];
    var W = 1, H = 1, T = 100, C = 11, R = 3, top = 0, frameBox = null, tiles = [], rows = [], home = null, end = null, seen = [], inView = 0;

    function measure() {
      W = root.clientWidth; H = hero.offsetHeight; var narrow = W <= 800, c = narrow ? 5 : o.columns, r = narrow ? 4 : o.rows; T = Math.round(Math.min(W * (narrow ? .176 : .0725), H * (narrow ? .1 : .126))); root.style.setProperty("--tb-t", T + "px"); top = root.getBoundingClientRect().top + global.scrollY;
      var fw = T * c, fh = T * r; frameBox = { x: Math.round((W - fw) / 2), y: Math.round(H - fh - H * (narrow ? .09 : .1)), w: fw, h: fh };
      if (c !== C || r !== R || !tiles.length) { C = c; R = r; build(); }
      mosaic.style.top = frameBox.y + "px"; mosaic.style.height = fh + "px"; rows.forEach(function (el, i) { el.style.top = i * T + "px"; }); tiles.forEach(function (t) { t.el.style.left = (t.c - .5) * T + "px"; });
      var mid = Math.floor((R - 1) / 2); home = { x: W / 2, y: frameBox.y + (mid + .5) * T, s: T };
      var a = root.getBoundingClientRect(), b = slot.getBoundingClientRect(); end = { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, s: b.width * 1.06 };
      splitAbout();
    }
    // rows reach past the screen, so they can drift; the cell of the button stays empty
    function build() {
      mosaic.textContent = ""; tiles = []; rows = []; var rnd = random(o.seed), half = Math.ceil(C / 2) + 6, mid = Math.floor((R - 1) / 2), lastPic = -1;
      for (var r = 0; r < R; r++) {
        var row = document.createElement("div"); row.className = "tb__row"; mosaic.appendChild(row); rows.push(row);
        for (var c = -half; c <= half; c++) {
          if (r === mid && c === 0) continue; if (rnd() < .13) continue;
          var el = document.createElement("i"), p = Math.floor(rnd() * o.tiles.length); if (p === lastPic) p = (p + 1) % o.tiles.length; lastPic = p; el.className = "tb__tile"; el.dataset.s = SHAPES[Math.floor(rnd() * SHAPES.length)]; el.style.backgroundImage = 'url("' + new URL(o.tiles[p], document.baseURI).href + '")'; row.appendChild(el);
          tiles.push({ el: el, c: c, r: r, late: Math.hypot(c, (r - mid) * 1.4) * .052 + rnd() * .06, was: -1 });
        }
      }
    }
    function splitAbout() {
      about.innerHTML = aboutText.trim().split(/\s+/).map(function (w) { return "<span>" + w + "</span>"; }).join(" "); var list = [], y = null;
      Array.from(about.children).forEach(function (s) { if (y === null || Math.abs(s.offsetTop - y) > 6) { list.push([]); y = s.offsetTop; } list[list.length - 1].push(s.textContent); });
      about.innerHTML = ""; about.setAttribute("aria-label", aboutText.trim()); rolls = list.map(function (l) { var a = document.createElement("span"), b = document.createElement("span"); a.className = "tb__line"; a.setAttribute("aria-hidden", "true"); b.textContent = l.join(" "); a.appendChild(b); about.appendChild(a); return b; });
      inView = about.getBoundingClientRect().top + global.scrollY - top;
    }

    /* ---------- loader ---------- */
    var clock = 0, loaded = 0, shownCount = 0, begun = false, start = 0, textAt = -1, word = 0, wordAt = 0, by = 0, turn = 0, alive = true, raf = 0, last = 0, unlocked = false;
    function lock(yes) { if (!o.lock) return; page.style.overflow = yes ? "clip" : ""; }
    function place(x, y, w, h) {                            // the one rectangle everything hangs on
      lines[0].style.transform = "translate3d(" + x + "px,0,0)"; lines[1].style.transform = "translate3d(" + (x + w) + "px,0,0)"; lines[2].style.transform = "translate3d(0," + y + "px,0)"; lines[3].style.transform = "translate3d(0," + (y + h) + "px,0)";
      [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].forEach(function (p, i) { dots[i].style.transform = "translate3d(" + p[0] + "px," + p[1] + "px,0)"; names[i].style.transform = "translate3d(" + (i % 2 ? p[0] + 10 : p[0] - 10) + "px," + (i < 2 ? p[1] - 20 : p[1] + 8) + "px,0)" + (i % 2 ? "" : " translateX(-100%)"); });
    }

    // where the button wants to be: 60 % down the screen, and always home before the section runs out of scroll
    function aim(s) { var ih = global.innerHeight, from = home.y - ih * .6, to = Math.min(end.y - ih * .6, root.offsetHeight - ih - 24); return mix(home.y, end.y, clamp((s - from) / Math.max(1, to - from), 0, 1)); }

    function render(dt) {
      var s = global.scrollY - top, t = begun ? clock - start : -1, k = inOut(t / STRETCH), lift = inOut((t - STRETCH * .82) / LIFT), sq = Math.min(210, W * .4), F = frameBox;
      var wide = reduced ? 0 : out(s / (H * .55)), x = mix((W - sq) / 2, F.x, k), w = mix(sq, F.w, k), y = mix((H - sq) / 2, F.y, k), h = mix(sq, F.h, k);
      x = mix(x, 0, wide); w = mix(w, W, wide); place(+x.toFixed(1), +y.toFixed(1), +w.toFixed(1), +h.toFixed(1));
      names.forEach(function (n) { n.style.opacity = clamp((t - 1.9) / .4, 0, 1) * (1 - clamp(wide * 1.6, 0, 1)); });
      panel.style.clipPath = "inset(0 0 " + (lift * 100).toFixed(2) + "% 0)"; panel.style.visibility = lift >= 1 ? "hidden" : ""; count.textContent = ("00" + Math.round(shownCount * 100)).slice(-3) + " %"; count.style.opacity = 1 - clamp(t / .25, 0, 1); count.style.visibility = t > .3 ? "hidden" : "";
      mosaic.style.clipPath = "inset(0 " + Math.max(0, W - x - w).toFixed(1) + "px 0 " + Math.max(0, x).toFixed(1) + "px)";
      var bloom = t - STRETCH * .82 - LIFT * .42;
      tiles.forEach(function (q) { var v = reduced ? (t >= 0 ? 1 : 0) : pop((bloom - q.late) / TILE); if (v !== q.was) { q.was = v; q.el.style.transform = v === 1 ? "none" : "scale(" + Math.max(0, v).toFixed(4) + ")"; } });
      rows.forEach(function (r, i) { r.style.transform = "translate3d(" + (reduced ? 0 : Math.max(0, s) * o.drift[i % o.drift.length]).toFixed(1) + "px,0,0)"; });
      heads.forEach(function (l, i) { if (l === words && textAt >= 0) return; var v = out((bloom - .25 - i * .08) / LINE); l.style.transform = "translate3d(0," + ((1 - v) * 115).toFixed(1) + "%,0)"; });

      /* the button: logo of the loader → tile → rolls down the page → a letter */
      var bx = W / 2, size = mix(sq * .52, home.s, k), yy = mix(H / 2, home.y, k);
      if (t > STRETCH) {
        var goal = aim(s), far = end.y - home.y; by += (goal - by) * (reduced ? 1 : 1 - Math.exp(-7 * dt)); if (Math.abs(goal - by) < .05) by = goal; yy = by;
        var go = clamp((by - home.y) / far, 0, 1), land = inOut((go - .74) / .26); bx = mix(W / 2, end.x, land); size = mix(mix(home.s, T * 1.45, inOut(go / .2)), end.s, land); turn = reduced ? 0 : (by - home.y) / (T * 1.1) * 57.3; turn = mix(turn, Math.round(far / (T * 1.1) * 57.3 / 360) * 360, land);
      } else { by = home.y; if (!begun) turn = reduced ? 0 : shownCount * 360; else turn = 360; }
      button.style.transform = "translate3d(" + (bx - 100).toFixed(1) + "px," + (yy - 100).toFixed(1) + "px,0) rotate(" + (turn % 360).toFixed(2) + "deg) scale(" + (size / 200).toFixed(4) + ")";

      if (textAt < 0 && s + global.innerHeight * .86 > inView && t > 0) textAt = clock;
      rolls.forEach(function (l, i) { var v = reduced ? 1 : textAt < 0 ? 0 : out((clock - textAt - i * .08) / LINE); l.style.transform = "translate3d(0," + ((1 - v) * 125).toFixed(1) + "%,0)"; });
      return bloom;
    }

    // headline: the old words roll up and away, the new ones follow
    var swap = -1, swapped = false;
    function renderWords(bloom) {
      if (o.words.length < 2 || reduced) return; if (bloom < 1.6) { wordAt = clock; return; }
      if (swap < 0 && clock - wordAt > o.wordMs / 1000) { swap = clock; swapped = false; }
      if (swap >= 0) {
        var t = (clock - swap) / .45; if (t >= 1 && !swapped) { swapped = true; word = (word + 1) % o.words.length; words.textContent = o.words[word]; }
        words.style.transform = "translate3d(0," + (t < 1 ? -115 * t * t * t : 115 * (1 - out((t - 1) / 1.4))).toFixed(1) + "%,0)"; if (t >= 2.4) { swap = -1; wordAt = clock; }
      } else words.style.transform = "none";
    }

    function frame(now) {
      raf = 0; if (!alive) return; var dt = Math.min(.05, (now - (last || now)) / 1000); last = now; clock += dt;
      if (!begun) { shownCount = Math.min(loaded, shownCount + dt / (reduced ? .2 : COUNT)); if (shownCount >= 1) { begun = true; start = clock + (reduced ? -9 : .18); } }
      var bloom = render(dt); renderWords(bloom); if (!unlocked && bloom > .35) { unlocked = true; lock(false); }
      var visible = root.getBoundingClientRect().bottom > 0 && root.getBoundingClientRect().top < global.innerHeight, busy = !reduced && (bloom < 3 || o.words.length > 1 && global.scrollY - top < H || clock - textAt < 2 || Math.abs(by - aim(global.scrollY - top)) > .05);
      if (!document.hidden && visible && (!begun || busy)) raf = requestAnimationFrame(frame); else last = 0;
    }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }

    var got = 0, all = o.tiles.length + 1; function one() { got++; loaded = got / all; wake(); }
    o.tiles.forEach(function (u) { var m = new Image(); m.onload = m.onerror = one; m.src = u; }); (document.fonts ? Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 2500); })]) : Promise.resolve()).then(function () { if (alive) { measure(); one(); } });
    measure();
    if (global.scrollY > top + H * .5) { shownCount = 1; begun = true; start = -9; unlocked = true; by = aim(global.scrollY - top); }   // opened further down: no loader
    else lock(true);
    render(0); wake();
    global.addEventListener("scroll", wake, { passive: true }); document.addEventListener("visibilitychange", wake); var ro = new ResizeObserver(function () { measure(); render(0); wake(); }); ro.observe(root);

    return {
      measure: measure, replay: function () { shownCount = 0; begun = false; textAt = -1; unlocked = false; swap = -1; global.scrollTo(0, top); lock(true); wake(); },
      destroy: function () { alive = false; cancelAnimationFrame(raf); lock(false); ro.disconnect(); global.removeEventListener("scroll", wake); document.removeEventListener("visibilitychange", wake); mosaic.textContent = ""; about.textContent = aboutText; }
    };
  }

  global.TileBloom = { mount: mount };
})(window);
