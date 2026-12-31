/*
 * Stair Wipe — bars of colour as wide as each line of type climb in like stairs and turn into the text;
 * the same stairs change the pictures and blow one of them up to the full screen.
 * Rebuilt from the homepage of PSP Production (productionportugal.com).
 *
 *   StairWipe.mount(root, { items, ... }) → { progress, pick(i), measure(), destroy() }
 *
 * A wiped line has two halves, both a scaleX on one bar:
 *   fill    0 → 1 from the right edge,  .46 s, cubic-bezier(.76, 0, .24, 1)
 *   reveal  1 → 0 towards the left,     .40 s, cubic-bezier(.16, 1, .3, 1)      next line .065 s later
 * The text is switched on at the moment the bar covers it. wipe(bar, text, t) takes any clock, so the list
 * runs it on time and the headline on scroll.
 */
(function (global) {
  "use strict";

  var FILL = .46, REVEAL = .4, GAP = .065;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  // cubic-bezier as a function of time
  function bezier(x1, y1, x2, y2) {
    function f(a, b, s) { return 3 * a * s * (1 - s) * (1 - s) + 3 * b * s * s * (1 - s) + s * s * s; }
    return function (x) { if (x <= 0) return 0; if (x >= 1) return 1; var lo = 0, hi = 1, s = x; for (var i = 0; i < 18; i++) { if (f(x1, x2, s) < x) lo = s; else hi = s; s = (lo + hi) / 2; } return f(y1, y2, s); };
  }
  var IN = bezier(.76, 0, .24, 1), OUT = bezier(.16, 1, .3, 1), CLIMB = bezier(.85, 0, .15, 1);

  // t in "seconds" of the line's own clock
  function wipe(l, t, flip) {
    var a = IN(t / FILL), b = OUT((t - FILL) / REVEAL), left = t < FILL ? !!flip : !flip;
    l.mask.style.transformOrigin = left ? "left center" : "right center"; l.mask.style.transform = "scaleX(" + (t < FILL ? a : 1 - b).toFixed(4) + ")";
    if (l.on !== t >= FILL) { l.on = t >= FILL; l.text.classList.toggle("is-in", l.on); }
  }
  function toLine(el) {
    var t = document.createElement("span"), m = document.createElement("i"); t.className = "sw__text"; m.className = "sw__mask"; m.setAttribute("aria-hidden", "true");
    while (el.firstChild) t.appendChild(el.firstChild); el.classList.add("sw__line"); el.append(t, m); return { el: el, text: t, mask: m, on: false };
  }

  function mount(root, options) {
    var o = Object.assign({
      items: [],                       // [{ title, place, src }]
      steps: 5,                        // stairs in a picture change
      rise: 1, head: 1.35, hold: .5, leave: 1, grow: 1, end: .9,      // scroll lengths in stage heights
      autoplay: 3600,                  // ms per picture until someone picks one; 0 = off
      smooth: 8, onUpdate: null
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches, html = root.innerHTML;
    function $(s) { return root.querySelector("[data-sw-" + s + "]"); }
    var stage = root.querySelector(".sw__stage"), hero = $("hero"), pics = $("pics"), list = $("list"), page = $("page"), lead = $("lead"), shot = $("shot"), end = $("end"), head = root.querySelector(".sw__head"), bar = root.querySelector(".sw__bar"), N = o.items.length;
    root.style.height = (o.rise + o.head + o.hold + o.leave + o.grow * .6 + o.end + 1) * 100 + "vh";

    /* ---------- build ---------- */
    var big = o.items.map(function (it, i) { var m = new Image(); m.src = it.src; m.alt = i ? "" : it.title; m.style.visibility = i ? "hidden" : "visible"; pics.appendChild(m); return m; });
    var small = o.items.map(function (it) { var m = new Image(); m.src = it.src; m.alt = ""; shot.appendChild(m); return m; });
    var rows = o.items.map(function (it, i) {
      var li = document.createElement("li"), b = document.createElement("button"), s = document.createElement("span"), sm = document.createElement("small"); b.type = "button"; sm.textContent = it.place || ""; s.append(it.title, sm);
      b.appendChild(s); li.appendChild(b); list.appendChild(li); b.addEventListener("click", function () { auto = false; pick(i); }); b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { auto = false; pick(i); } }); b.addEventListener("focus", function () { if (b.matches(":focus-visible")) { auto = false; pick(i); } });
      var l = toLine(s); l.button = b; return l;
    });
    var lines = Array.from(head.querySelectorAll("[data-sw-line]")).map(toLine), last = Array.from(end.querySelectorAll("[data-sw-line]")).map(toLine);

    /* ---------- stairs over a rectangle: polygon of `steps` bands, band k open by f(k) from the right ---------- */
    function stairs(f) {
      var n = o.steps, a = [], b = []; for (var k = 0; k < n; k++) { var x = (100 - 100 * f(k)).toFixed(2) + "%", y0 = (k * 100 / n).toFixed(3) + "%", y1 = ((k + 1) * 100 / n).toFixed(3) + "%"; a.push(x + " " + y0, x + " " + y1); b.unshift("100% " + y0, "100% " + y1); if (k < n) { var t = b[0]; b[0] = b[1]; b[1] = t; } }
      return "polygon(" + a.concat(b).join(",") + ")";
    }

    /* ---------- state ---------- */
    var W = 1, H = 1, top = 0, target = 0, prog = 0, clock = 0, raf = 0, then = 0, alive = true, seen = true, auto = !!o.autoplay && !reduced, cur = 0, old = -1, swapAt = -9, queue = -1, headTop = 0, headH = 1, widths = [], card = null, on = -1, shown = 0;
    function measure() {
      W = stage.clientWidth; H = stage.clientHeight; top = root.getBoundingClientRect().top + global.scrollY; headTop = head.offsetTop; headH = head.offsetHeight; widths = lines.map(function (l) { return l.el.offsetWidth; });
      var w = Math.min(W * .3, 440) * (W <= 800 ? 1.35 : 1), h = w * .62; card = { x: W <= 800 ? W * .1 : W * .24, y: headTop - h * .42, w: w, h: h };
    }

    function pick(i) { if (i === cur && queue < 0) return; if (clock - swapAt < .85 && !reduced) { queue = i; return; } queue = -1; if (i === cur) return; old = cur; cur = i; swapAt = clock; mark(); wake(); }
    function mark() { rows.forEach(function (r, i) { r.button.setAttribute("aria-pressed", i === cur); }); }
    function renderSwap() {
      var t = reduced ? 9 : clock - swapAt; if (old < 0) return;
      big.forEach(function (m, i) { m.style.visibility = i === cur || i === old ? "visible" : "hidden"; m.style.zIndex = i === cur ? 1 : 0; });
      big[cur].style.clipPath = t > .95 ? "none" : stairs(function (k) { return IN((t - k * GAP) / .62); });
      big[old].style.transform = t > .95 ? "" : "translate3d(" + (-3 * IN(t / .9)).toFixed(2) + "%,0,0)";
      if (t > .95) { big[old].style.visibility = "hidden"; old = -1; if (queue >= 0) pick(queue); }
    }

    // the small picture: a full-size layer scaled into the card; growing, every stair gets there on its own time
    function renderShot(p, picture, show) {
      if (picture !== on) { if (small[on]) small[on].classList.remove("is-on"); if (small[picture]) small[picture].classList.add("is-on"); on = picture; }
      shot.style.visibility = show > 0 ? "visible" : "hidden"; if (show <= 0) return;
      var n = o.steps, own = []; for (var k = 0; k < n; k++) own.push(CLIMB((p - (n - 1 - k) * .07) / .72)); var lead_ = Math.max.apply(null, own);
      var s = Math.max(mix(card.w / W, 1, lead_), mix(card.h / H, 1, lead_)), cx = mix(card.x + card.w / 2, W / 2, lead_), cy = mix(card.y + card.h / 2, H / 2, lead_);
      small[on].style.transform = "translate3d(" + (cx - W * s / 2).toFixed(1) + "px," + (cy - H * s / 2).toFixed(1) + "px,0) scale(" + s.toFixed(4) + ")";
      var L = [], R = [], y = mix(card.y, 0, own[0]), sh = show < 1 ? card.w * (1 - show) : 0;
      for (k = 0; k < n; k++) {
        var e = own[k], x0 = mix(card.x + sh, 0, e), x1 = mix(card.x + card.w, W, e), y1 = mix(card.y + card.h * (k + 1) / n, H * (k + 1) / n, k < n - 1 ? (e + own[k + 1]) / 2 : e);
        L.push(x0.toFixed(1) + "px " + y.toFixed(1) + "px", x0.toFixed(1) + "px " + y1.toFixed(1) + "px"); R.push(x1.toFixed(1) + "px " + y.toFixed(1) + "px", x1.toFixed(1) + "px " + y1.toFixed(1) + "px"); y = y1;
      }
      shot.style.clipPath = p >= 1 ? "none" : "polygon(" + L.concat(R.reverse()).join(",") + ")";
    }

    function render() {
      var total = o.rise + o.head + o.hold + o.leave + o.grow * .6 + o.end, at = prog * total; if (reduced) at = at < .5 ? 0 : at < o.rise + o.head + o.hold + .5 ? o.rise + o.head + .1 : total;
      var up = clamp(at / o.rise, 0, 1); page.style.transform = "translate3d(0," + ((1 - up) * H).toFixed(1) + "px,0)"; page.style.visibility = up > 0 ? "visible" : "hidden"; hero.style.transform = "translate3d(0," + (-up * H * .22).toFixed(1) + "px,0)"; hero.style.visibility = up < 1 ? "visible" : "hidden";
      // headline: the whole stair fits in `head` stage heights
      var span = FILL + REVEAL + GAP * 1.6 * (lines.length - 1), t = clamp((at - o.rise * .82) / o.head, 0, 1) * span;
      lines.forEach(function (l, i) { wipe(l, t - i * GAP * 1.6); });
      // leaving: each line has its own speed, the lower ones are slower
      var out = clamp((at - o.rise - o.head - o.hold) / o.leave, 0, 1), go = out * out * (3 - 2 * out);
      lines.forEach(function (l, i) { var x = (W + 40) * clamp(go * (1.5 - i * .13), 0, 1.6); l.el.style.transform = "translate3d(" + -x.toFixed(1) + "px,0,0)"; l.el.style.visibility = x > W * 1.2 ? "hidden" : ""; });
      lead.style.transform = "translate3d(" + (-W * 1.2 * go).toFixed(1) + "px,0,0)";
      var grow = clamp((at - o.rise - o.head - o.hold - o.leave * .4) / o.grow, 0, 1), show = IN(clamp((at - o.rise * .95) / .55, 0, 1));
      // pictures are cut, not faded, until one starts to grow
      var cut = Math.floor(clamp((at - o.rise) / (o.head + o.hold + o.leave * .4), 0, .999) * N * 1.5) % N; renderShot(grow, grow > 0 ? shown : (shown = cut), show);
      var lt = clamp((at - total + o.end) / (o.end * .72), 0, 1) * (FILL + REVEAL + GAP * 2); end.style.visibility = lt > 0 ? "visible" : "hidden"; last.forEach(function (l, i) { wipe(l, lt - i * GAP * 2); });
      if (o.onUpdate) o.onUpdate({ progress: prog, picture: cur });
    }

    var listDone = false;
    function frame(now) {
      raf = 0; if (!alive) return; var dt = Math.min(.05, (now - (then || now)) / 1000); then = now; clock += dt;
      prog += (target - prog) * (reduced ? 1 : 1 - Math.exp(-o.smooth * dt)); if (Math.abs(target - prog) < 1e-5) prog = target;
      if (!listDone) { rows.forEach(function (r, i) { wipe(r, reduced ? 9 : clock - .35 - (i % 3) * GAP * 1.4 - Math.floor(i / 3) * .12, true); }); listDone = clock > 2.2 || reduced; }
      renderSwap(); render();
      var idle = prog * 5 < .4; if (auto && idle && clock - Math.max(swapAt, 1) > o.autoplay / 1000) pick((cur + 1) % N);
      if (seen && !document.hidden && (prog !== target || !listDone || old >= 0 || (auto && idle))) raf = requestAnimationFrame(frame); else then = 0;
    }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }
    function onScroll() { target = clamp((global.scrollY - top) / Math.max(1, root.offsetHeight - H), 0, 1); wake(); }
    global.addEventListener("scroll", onScroll, { passive: true }); document.addEventListener("visibilitychange", wake);
    var ro = new ResizeObserver(function () { measure(); onScroll(); }); ro.observe(stage);
    var io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }); io.observe(root);
    mark(); measure(); onScroll(); prog = target; render(); wake(); if (document.fonts) document.fonts.ready.then(function () { if (alive) { measure(); render(); } });

    return {
      get progress() { return prog; }, pick: function (i) { auto = false; pick(i); }, measure: measure,
      destroy: function () { alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); global.removeEventListener("scroll", onScroll); document.removeEventListener("visibilitychange", wake); root.innerHTML = html; }
    };
  }

  global.StairWipe = { mount: mount, wipe: wipe, toLine: toLine };
})(window);
