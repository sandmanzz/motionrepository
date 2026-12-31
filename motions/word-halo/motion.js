/*
 * Word Halo — words that travel round a product like a ring round a planet: pale and mirrored behind it, sharp in front.
 * Rebuilt from the homepage of Chawan (chawanset.com).
 *
 *   WordHalo.mount(root, { words, ... }) → { index, progress, measure(), destroy() }
 *
 * Every letter is a flat plate on a cylinder: rotateY(angle) translateZ(radius). Its angle comes from its measured width,
 * and the type size is solved so that all words together close the ring. Letters with cos(angle) < 0 belong to a second,
 * identical ring that lies under the product, so the photo never has to be cut.
 */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function out(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); }
  var TAU = Math.PI * 2;

  function mount(root, options) {
    var o = Object.assign({
      words: [],            // [{ text, from, to, note }]: loudness before and after
      open: .9, enter: .8, travel: .85, end: 1.1,       // scroll lengths in stage heights: title leaves, ring arrives, per word, silence
      dwell: .5,            // share of a word's scroll in which it stays in front
      tilt: -5,             // the ring leans towards you, degrees
      smooth: 7, onChange: null
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches, html = root.innerHTML, N = o.words.length;
    function $(s) { return root.querySelector("[data-wh-" + s + "]"); }
    var stage = root.querySelector(".wh__stage"), title = $("title"), world = $("world"), near = $("ring"), thing = $("thing"), cast = $("cast"), sun = $("sun"), pool = $("pool"), lead = $("lead"), meter = $("meter"), number = $("number"), note = $("note"), end = $("end");
    var total = o.open + o.enter + o.travel * N + o.end; root.style.height = (total + 1) * 100 + "vh";

    var text = title.textContent; title.setAttribute("aria-label", text); title.textContent = "";
    var rolls = Array.from(text).map(function (c) { var a = document.createElement("span"), b = document.createElement("span"); a.setAttribute("aria-hidden", "true"); b.textContent = c; a.appendChild(b); title.appendChild(a); return b; });

    var far = near.cloneNode(false); far.removeAttribute("data-wh-ring"); world.insertBefore(far, thing);
    var letters = []; o.words.forEach(function (w, k) { Array.from(w.text).forEach(function (c) { var a = document.createElement("span"), b; a.textContent = c; b = a.cloneNode(true); near.appendChild(a); far.appendChild(b); letters.push({ a: a, b: b, word: k, at: 0, w: 0, side: 0, on: -1 }); }); });

    var W = 1, H = 1, R = 1, top = 0, target = 0, prog = 0, raf = 0, then = 0, alive = true, seen = true, home = [], shown = -1;
    function measure() {
      W = stage.clientWidth; H = stage.clientHeight; top = root.getBoundingClientRect().top + global.scrollY; R = W <= 800 ? W * .62 : Math.min(W * .36, H * .78);
      root.style.setProperty("--wh-type", "100px"); var sum = 0, last = -1, gap = 74; letters.forEach(function (l) { if (l.word !== last) { sum += gap; last = l.word; } l.w = l.a.offsetWidth * (l.a.textContent === " " ? 1 : .975); sum += l.w; });
      var k = TAU * R / sum, a = 0; last = -1; home = o.words.map(function () { return [9, -9]; }); root.style.setProperty("--wh-type", (100 * k).toFixed(2) + "px"); root.style.setProperty("--wh-ring-y", (thing.offsetTop + thing.offsetHeight * (W <= 800 ? .56 : .4)).toFixed(1) + "px");
      letters.forEach(function (l) { if (l.word !== last) { a += gap * k / R; last = l.word; } var half = l.w * k / R / 2; l.at = a + half; home[l.word][0] = Math.min(home[l.word][0], a); home[l.word][1] = Math.max(home[l.word][1], a + half * 2); a += half * 2; l.half = l.w * k / 2; l.side = 0; l.a.style.marginTop = l.b.style.marginTop = (-50 * k).toFixed(1) + "px"; });
      home = home.map(function (h) { return (h[0] + h[1]) / 2; });
    }
    function show(i) { if (i === shown) return; shown = i; note.textContent = i < 0 ? "" : o.words[i].note || ""; if (o.onChange) o.onChange(i); }

    function render() {
      var y = prog * total, leave = clamp(y / o.open, 0, 1), come = clamp((y - o.open * .7) / o.enter, 0, 1), v = clamp((y - o.open - o.enter) / o.travel, 0, N - .001), i = Math.floor(v), f = v - i, hush = clamp((y - total + o.end) / (o.end * .62), 0, 1);
      if (reduced) { leave = leave > .5 ? 1 : 0; come = leave; f = 0; hush = hush > .4 ? 1 : 0; }
      rolls.forEach(function (r, k) { var t = ease((leave - .12 - k * .1) / .5); r.style.transform = "translate3d(0," + (-t * 106).toFixed(2) + "%,0)"; }); title.style.visibility = leave > .96 ? "hidden" : "visible";
      lead.style.opacity = 1 - clamp(leave * 3 - .4, 0, 1); lead.style.visibility = leave > .6 ? "hidden" : "visible";

      // ring angle: a word waits in front, then the next one is wheeled in
      var turn = ease((f - o.dwell) / (1 - o.dwell)), next = i + 1 < N ? home[i + 1] : home[i] + .5, spin = mix(home[i], i + 1 < N ? next : home[i], turn); spin -= (1 - out(come)) * 2.5; spin += hush * 1.1;
      var r = R * mix(1.25, 1, out(come)) * mix(1, 1.5, ease(hush)), tilt = "rotateX(" + o.tilt + "deg) ", quiet = ease((f - .06) / (o.dwell - .06)), lit = come > 0 && hush < 1;
      near.style.transform = far.style.transform = tilt; near.style.visibility = far.style.visibility = lit ? "visible" : "hidden";
      if (lit) letters.forEach(function (l) {
        var a = l.at - spin, c = Math.cos(a), t = "rotateY(" + a.toFixed(4) + "rad) translate3d(" + (-l.half).toFixed(1) + "px,0," + r.toFixed(1) + "px)", front = c >= 0, e = front ? l.a : l.b, hide = front ? l.b : l.a;
        if (l.side !== (front ? 1 : -1)) { l.side = front ? 1 : -1; hide.style.visibility = "hidden"; e.style.visibility = "inherit"; }
        // light: the near side is bright, the far side a ghost; a word that has been muted stays dim
        var shade = front ? mix(.2, 1, Math.pow(c, 1.6)) : .05 + .1 * -c, mute = l.word < i || (l.word === i) ? (l.word < i ? 1 : quiet) : 0; if (front) shade *= mix(1, .3, mute);
        e.style.transform = t; e.style.opacity = (shade * ease(come * 1.7 - (l.at / TAU) * .6) * (1 - ease(hush * 1.3))).toFixed(3);
      });

      // the number falls while the word is in front
      var on = come >= .7 && hush < .3; meter.style.opacity = on ? 1 : 0; meter.style.visibility = on ? "visible" : "hidden"; if (on) { var w = o.words[i], s = String(Math.round(mix(w.from, w.to, quiet))); if (number.textContent !== s) number.textContent = s; show(turn > .6 && i + 1 < N ? i + 1 : i); if (turn > .6 && i + 1 < N) number.textContent = o.words[i + 1].from; }
      var bye = ease((hush - .45) / .55); end.style.opacity = bye; end.style.visibility = bye > 0 ? "visible" : "hidden"; end.style.transform = "translate3d(0," + ((1 - bye) * 26).toFixed(1) + "px,0)";

      // the sun moves on while you scroll, and the shadow with it
      var d = reduced ? .4 : prog; sun.style.transform = "translate3d(" + (mix(-10, 9, d)).toFixed(2) + "vw,0,0) skewY(" + mix(-7, -2, d).toFixed(2) + "deg)"; pool.style.transform = "translate3d(" + mix(-9, 10, d).toFixed(2) + "vw,0,0)";
      cast.style.transform = "translate3d(-50%,0,0) skewX(" + mix(-58, -34, d).toFixed(2) + "deg) scaleY(" + mix(.3, .42, d).toFixed(3) + ")";
      var lift = ease(come) * (1 - hush) * 1.4; thing.style.transform = "translate3d(-50%," + (-lift).toFixed(2) + "vh,0) scale(" + mix(1, .94, ease(come) * (1 - ease(hush))).toFixed(4) + ")";
    }

    function frame(now) {
      raf = 0; if (!alive) return; var dt = Math.min(.05, (now - (then || now)) / 1000); then = now; prog += (target - prog) * (reduced ? 1 : 1 - Math.exp(-o.smooth * dt)); if (Math.abs(target - prog) < 1e-5) prog = target;
      render(); if (seen && !document.hidden && prog !== target) raf = requestAnimationFrame(frame); else then = 0;
    }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }
    function onScroll() { target = clamp((global.scrollY - top) / Math.max(1, root.offsetHeight - H), 0, 1); wake(); }
    function again() { if (!alive) return; measure(); onScroll(); render(); }
    global.addEventListener("scroll", onScroll, { passive: true }); document.addEventListener("visibilitychange", wake);
    var ro = new ResizeObserver(again); ro.observe(stage); thing.addEventListener("load", again);
    var io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }); io.observe(root);
    measure(); onScroll(); prog = target; render(); if (document.fonts) document.fonts.ready.then(again);

    return {
      get index() { return shown; }, get progress() { return prog; }, measure: again,
      destroy: function () { alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); global.removeEventListener("scroll", onScroll); document.removeEventListener("visibilitychange", wake); root.innerHTML = html; root.style.height = ""; }
    };
  }

  global.WordHalo = { mount: mount };
})(window);
