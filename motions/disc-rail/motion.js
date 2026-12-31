/*
 * Disc Rail — printed discs that travel past on a slanted rail, turning as they go, and a pen that circles the one you stop at.
 * Rebuilt from Ravi Klaassens' tribute to A24 (a24.raviklaassens.com).
 *
 *   DiscRail.mount(root, { items, ... }) → { index, progress, go(i), measure(), destroy() }
 *
 * The rail is a straight line in space: disc number u (0 = the chosen one) sits at u · (dx, dy, dz) and every disc
 * keeps the same tilt, 46° about the diagonal. Scroll moves u; a dwell curve holds each disc for part of its scroll,
 * so the page never has to be snapped. The pen draws only while a disc is at rest.
 */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t * t * (3 - 2 * t); }
  function expo(t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // two laps of a hand-drawn ring, as SVG path data. The ring lies on an ellipse (a, b) turned by `turn`
  function scribble(cx, cy, a, b, turn, seed, laps) {
    var pts = [], n = Math.round(46 * laps), c = Math.cos(turn), s = Math.sin(turn);
    for (var i = 0; i <= n; i++) {
      var t = i / 46 * 6.2832 + 2.2 + seed, k = i / n, r = 1.035 + .03 * Math.sin(t * 2 + seed * 3) + .022 * Math.sin(t * 3.3 + seed * 7) + .04 * k + .1 * Math.pow(Math.abs(k * 2 - 1), 9);
      var x = Math.cos(t) * a * r, y = Math.sin(t) * b * (r + .03); pts.push([cx + x * c - y * s, cy + x * s + y * c]);
    }
    var d = "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1);
    for (i = 1; i < pts.length - 1; i++) d += "Q" + pts[i][0].toFixed(1) + " " + pts[i][1].toFixed(1) + " " + ((pts[i][0] + pts[i + 1][0]) / 2).toFixed(1) + " " + ((pts[i][1] + pts[i + 1][1]) / 2).toFixed(1);
    return d;
  }

  function mount(root, options) {
    var o = Object.assign({
      items: [],              // [{ title, src, font, weight, size, y, ink, rows: [[label, value]], notes: [text, text] }]
      travel: .85,            // scroll per disc, in stage heights
      dwell: .4,              // share of that scroll in which the disc stands still
      spin: 95,               // degrees a disc turns on its own axis from one place to the next
      intro: true, smooth: 7, onChange: null
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches, html = root.innerHTML, N = o.items.length, uid = "dr" + Math.random().toString(36).slice(2, 7);
    function $(s) { return root.querySelector("[data-dr-" + s + "]"); }
    var stage = root.querySelector(".dr__stage"), rail = $("rail"), info = $("info"), words = $("words"), pen = $("pen"), strokes = pen.querySelectorAll("path"), count = $("count");
    root.style.height = ((N - 1) * o.travel + 1.35) * 100 + "vh";

    /* ---------- discs ---------- */
    var discs = o.items.map(function (it, i) {
      var b = el("button", "dr__disc"), face = el("span", "dr__face"), print = el("span", "dr__print"), im = new Image(), light = el("span", "dr__light"); b.type = "button"; b.setAttribute("aria-label", it.title);
      im.src = it.src; im.alt = ""; print.appendChild(im);
      var small = (it.rows || []).map(function (r) { return r[1]; }).join("   ·   ").toUpperCase();
      var t = document.createElementNS("http://www.w3.org/2000/svg", "svg"); t.setAttribute("viewBox", "0 0 400 400"); t.setAttribute("aria-hidden", "true");
      t.innerHTML = '<defs><path id="' + uid + i + '" d="M200 384a184 184 0 1 1 .1 0"/></defs><text text-anchor="middle" x="200"></text><text font-size="7.4" letter-spacing="1.7" font-family="Instrument Sans, sans-serif" opacity=".85"><textPath href="#' + uid + i + '" startOffset="22%"></textPath></text>';
      var big = t.querySelector("text"), curve = t.querySelector("textPath"); big.textContent = it.title; big.setAttribute("y", it.y || 116); big.setAttribute("font-size", it.size || 54); big.setAttribute("font-family", "'" + (it.font || "Gloock") + "', serif"); big.setAttribute("font-weight", it.weight || 400);
      t.setAttribute("fill", it.ink || "#fff"); curve.textContent = small; print.appendChild(t);
      face.append(print, el("span", "dr__hub")); b.append(el("span", "dr__edge"), face, light, el("span", "dr__rainbow")); rail.appendChild(b); b.addEventListener("click", function () { go(i); });
      return { el: b, face: face };
    });

    /* ---------- text sets ---------- */
    function clip(text, n) { var c = el("span", "dr__clip"), s = el("span", "", text); s.style.setProperty("--n", n); c.appendChild(s); return c; }
    var sets = o.items.map(function (it) {
      var a = el("div", "dr__set"), w = el("div", "dr__set"), h = el("h2"); h.appendChild(clip(it.title, 0)); a.appendChild(h);
      (it.rows || []).forEach(function (r, k) { var row = el("div", "dr__row"); row.append(clip(r[0], k + 1), clip(r[1], k + 1)); a.appendChild(row); });
      (it.notes || []).forEach(function (q, k) { var p = el("p"); p.appendChild(clip(q, k + 2)); w.appendChild(p); });
      info.appendChild(a); words.appendChild(w); [a, w].forEach(function (s) { s.style.setProperty("--in", 0); s.setAttribute("aria-hidden", "true"); }); return [a, w];
    });
    function show(i) {
      if (i === shown) return; if (shown >= 0) sets[shown].forEach(function (s) { s.style.setProperty("--in", 0); s.classList.add("is-gone"); s.setAttribute("aria-hidden", "true"); });
      shown = i; if (i < 0) return; sets[i].forEach(function (s) { s.classList.remove("is-gone"); void s.offsetWidth; s.style.setProperty("--in", 1); s.removeAttribute("aria-hidden"); }); if (o.onChange) o.onChange(i);
    }

    /* ---------- place ---------- */
    var W = 1, H = 1, size = 1, cx = 0, cy = 0, step = [1, 1, 1], top = 0, target = 0, pos = 0, raf = 0, then = 0, alive = true, seen = true, shown = -1, inked = 0, inkOn = -1, length = [1, 1], clock = 0, born = o.intro && !reduced ? 0 : 99;
    var narrow = false, TILT = 46, DIAG = -Math.PI / 4;
    function measure() {
      W = stage.clientWidth; H = stage.clientHeight; top = root.getBoundingClientRect().top + global.scrollY; narrow = W <= 800;
      size = narrow ? Math.min(W * .86, H * .5) : Math.min(H * .64, W * .4); cx = W * (narrow ? .5 : .52); cy = H * (narrow ? .57 : .49); step = narrow ? [W * .8, -H * .16, 170] : [Math.max(W * .31, size * .86), -H * .13, 230];
      stage.style.setProperty("--dr-size", size.toFixed(1) + "px"); pen.setAttribute("viewBox", "0 0 " + W + " " + H); inkOn = -1;
    }
    function draw(i) {
      var a = size / 2 * 1.03, b = a * Math.cos(TILT * Math.PI / 180) * 1.04;
      strokes[0].setAttribute("d", scribble(cx, cy, a, b, DIAG, i * 1.7, 1.72)); strokes[1].setAttribute("d", scribble(cx, cy, a * 1.015, b * 1.03, DIAG, i * 1.7 + .5, .62));
      strokes[0].setAttribute("stroke-width", narrow ? 2.4 : 3.4); strokes[1].setAttribute("stroke-width", narrow ? 1.4 : 2);
      strokes.forEach(function (p, k) { length[k] = p.getTotalLength(); p.style.strokeDasharray = length[k] + " " + (length[k] + 9); }); inkOn = i;
    }

    // scroll → disc number; flat around every whole number
    function dwell(v) { var i = Math.floor(v), f = v - i, h = o.dwell / 2; return i + ease(clamp((f - h) / (1 - 2 * h), 0, 1)); }

    function render(dt) {
      var p = reduced ? Math.round(pos) : dwell(pos), i0 = clamp(Math.round(p), 0, N - 1), rest = Math.abs(p - i0) < .004 && Math.abs(target - pos) < .2;
      var flip = expo(clamp(born / 1.1, 0, 1)), rise = expo(clamp((born - 1.75) / 1.2, 0, 1));
      discs.forEach(function (d, i) {
        var u = i - p, far = u < -2.4 || u > 1.9; d.el.style.visibility = far ? "hidden" : "visible"; if (far) return;
        var out = u > .5 ? (1 - rise) : 0, x = cx + step[0] * u + out * W * .5, y = cy + step[1] * u + out * H * .4, first = i === 0 && born < 9 ? (1 - flip) : 0;
        d.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px," + (step[2] * u).toFixed(1) + "px) scale(" + (first ? mix(.3, 1, flip) * mix(.86, 1, rise) : born < 9 && i === 0 ? mix(.86, 1, rise) : 1).toFixed(4) + ") rotate3d(1,-1,0," + (TILT + first * 150).toFixed(2) + "deg)";
        d.face.style.transform = "rotate(" + (-9 + (reduced ? 0 : -u * o.spin)).toFixed(2) + "deg)"; d.el.style.zIndex = i + 1; d.el.tabIndex = i === i0 || Math.abs(u) < 1.6 ? 0 : -1;
      });
      if (born > 1.7) show(rest || shown < 0 || Math.abs(p - shown) > .5 ? i0 : shown);
      // the counter climbs while the first disc turns up
      var c = clamp(born / 1.65, 0, 1); count.style.visibility = c < 1 && o.intro && !reduced ? "visible" : "hidden"; if (c < 1) { var v = String(Math.round(100 * ease(c))); if (count.textContent !== v) count.textContent = v; count.style.transform = "translate3d(0," + (-H * .48 * ease(c)).toFixed(1) + "px,0)"; }
      // pen
      var want = rest && born > 2.3; if (want && inkOn !== i0 && inked <= .001) draw(i0);
      var go_ = want && inkOn === i0; inked = reduced ? (go_ ? 1 : 0) : clamp(inked + (go_ ? dt / 1.15 : -dt / .28), 0, 1);
      strokes.forEach(function (s, k) { var q = ease(clamp(inked * 1.35 - k * .35, 0, 1)); s.style.strokeDashoffset = length[k] * (1 - q); s.style.visibility = q > .001 ? "visible" : "hidden"; });
      return !(go_ ? inked >= 1 : inked <= 0 && !want) || born < 3.2;
    }
    function frame(now) {
      raf = 0; if (!alive) return; var dt = Math.min(.05, (now - (then || now)) / 1000); then = now; clock += dt; if (born < 99) born += dt; if (born > 9 && born < 99) born = 99;
      pos += (target - pos) * (reduced ? 1 : 1 - Math.exp(-o.smooth * dt)); if (Math.abs(target - pos) < 1e-4) pos = target;
      var busy = render(dt); if (seen && !document.hidden && (busy || pos !== target)) raf = requestAnimationFrame(frame); else then = 0;
    }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }
    function onScroll() { target = clamp((global.scrollY - top) / (H * o.travel), 0, N - 1); if (global.scrollY - top > 4 && born < 1.75) born = 1.75; wake(); }
    function go(i) { global.scrollTo({ top: top + clamp(i, 0, N - 1) * H * o.travel, behavior: reduced ? "auto" : "smooth" }); }
    global.addEventListener("scroll", onScroll, { passive: true }); document.addEventListener("visibilitychange", wake);
    var ro = new ResizeObserver(function () { measure(); onScroll(); }); ro.observe(stage);
    var io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }); io.observe(root);
    measure(); onScroll(); pos = target; render(0); wake();

    return {
      get index() { return shown; }, get progress() { return pos / Math.max(1, N - 1); }, go: go, measure: measure,
      destroy: function () { alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); global.removeEventListener("scroll", onScroll); document.removeEventListener("visibilitychange", wake); root.innerHTML = html; root.style.height = ""; }
    };
  }

  global.DiscRail = { mount: mount, scribble: scribble };
})(window);
