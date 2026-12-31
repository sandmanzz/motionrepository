/*
 * Photo Swarm — loose photos drift past, swing in one after another to form a ring around a question, and scatter; one stays and fills the screen.
 * Rebuilt from the opening of Opportunity, Walton Family Foundation (opportunity.waltonfamilyfoundation.org).
 *
 *   PhotoSwarm.mount(root, { photos, chips, ... }) → { progress, measure(), destroy() }
 *
 * Every piece has three places that are plain functions of scroll: drifting (seeded spot, moving up at the speed of its depth),
 * on the ring (an angle, turning slowly) and gone (ring × 2.3). Between the first two it follows a curve that leaves
 * sideways and arrives along the ring, each piece a little later than the one before.
 */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function part(v, a, b) { return clamp((v - a) / (b - a), 0, 1); }
  var TAU = Math.PI * 2;
  // spots for the drift, in stage units from the middle, and a depth; laid out by hand so the title stays readable
  var SPOTS = [[-.4, -.3, 1.1], [.36, -.34, .8], [.43, .22, 1.25], [-.32, .36, .9], [.05, .47, 1], [-.12, -.43, .7], [.2, .72, 1.3], [-.45, .85, 1.15], [.42, .8, .85], [-.2, 1.02, 1], [.1, 1.2, .75], [.34, 1.3, 1.2], [-.4, 1.4, .9], [-.06, 1.6, 1.1], [.45, 1.7, 1], [-.28, 1.8, 1.3]];

  function mount(root, options) {
    var o = Object.assign({
      photos: [], chips: [],
      keep: 14,                    // which photo grows at the end (the big image shows the same scene)
      percent: 67,
      drift: 1.3, gather: 1.3, rest: .75, grow: 1.1, stat: 1,       // scroll lengths in stage heights
      turn: .55,                   // radians the ring turns while it stands
      smooth: 7, onUpdate: null
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches, html = root.innerHTML;
    function $(s) { return root.querySelector("[data-ps-" + s + "]"); }
    var stage = root.querySelector(".ps__stage"), field = $("field"), title = $("title"), ask = $("ask"), big = $("big"), pic = big.querySelector("img"), stat = $("stat"), arc = $("arc"), number = $("number"), bar = $("bar");
    var A = o.drift, B = A + o.gather, C = B + o.rest, D = C + o.grow, total = D + o.stat; root.style.height = (total + 1) * 100 + "vh";
    var round = TAU * 92; arc.style.strokeDasharray = round;

    var N = o.photos.length, M = o.chips.length, pieces = [];
    o.photos.forEach(function (src, i) { var m = new Image(); m.src = src; m.alt = ""; field.appendChild(m); pieces.push({ el: m, photo: true, i: i, spot: SPOTS[i % SPOTS.length], tilt: ((i * 37) % 13 - 6) * .7, at: i / N * TAU - Math.PI / 2 }); });
    o.chips.forEach(function (c, i) { var e = document.createElement("i"); e.style.background = c; field.appendChild(e); var s = SPOTS[(i * 5 + 3) % SPOTS.length]; pieces.push({ el: e, photo: false, i: i, spot: [-s[0] * .82, s[1] + .17, .55 + (i % 4) * .16], tilt: (i * 29) % 40 - 20, at: (i + .5) / M * TAU - Math.PI / 2 }); });

    var W = 1, H = 1, R = 1, S = 1, top = 0, target = 0, prog = 0, raf = 0, then = 0, alive = true, seen = true, tall = false;
    function measure() {
      W = stage.clientWidth; H = stage.clientHeight; top = root.getBoundingClientRect().top + global.scrollY; tall = W <= 800; R = tall ? Math.min(W * .4, H * .3) : Math.min(H * .39, W * .3); S = tall ? W * .27 : Math.min(W * .125, H * .235);
      pieces.forEach(function (p) {
        if (p.photo) { var a = p.el.naturalWidth ? p.el.naturalWidth / p.el.naturalHeight : 1; p.w = S * Math.sqrt(a); p.h = S / Math.sqrt(a); } else p.w = p.h = S * (.1 + (p.i % 3) * .05);
        p.el.style.width = p.w.toFixed(1) + "px"; p.el.style.height = p.h.toFixed(1) + "px"; p.el.style.margin = (-p.h / 2).toFixed(1) + "px 0 0 " + (-p.w / 2).toFixed(1) + "px";
      });
    }
    // on a phone the ring is an upright oval, so it can hold sixteen photos
    function ring(p, spin, r) { var a = p.at + spin, k = p.photo ? 1 : .8; return [W / 2 + Math.cos(a) * R * r * k * (tall ? 1.02 : 1.28), H / 2 + Math.sin(a) * R * r * k * (tall ? 1.32 : 1)]; }
    // size on the ring, so neighbours just touch
    function small() { return tall ? .56 : .74; }

    function render() {
      var y = prog * total; if (reduced) y = y < A * .7 ? 0 : y < C ? (B + C) / 2 : total; var out = part(y, C, C + o.grow * .75), g = ease(part(y, C + .12, D)), spin = part(y, A, D) * o.turn * 2 - o.turn, light = g > .75;
      var gone = part(y, A * .45, A * 1.05); title.style.opacity = 1 - gone; title.style.transform = "translateY(calc(-50% - " + (y * H * .22).toFixed(1) + "px))"; title.style.visibility = gone < 1 ? "visible" : "hidden";
      var q = part(y, B - .35, B + .05) * (1 - part(y, C, C + .3)); ask.style.opacity = q; ask.style.visibility = q > 0 ? "visible" : "hidden"; ask.style.transform = "translate(-50%,-50%) scale(" + mix(.94, 1, ease(q)).toFixed(4) + ")";
      var start = null, n = pieces.length;
      pieces.forEach(function (p, k) {
        var late = p.photo ? p.i / N : p.i / M, t = ease(part(y, A * .62 + late * o.gather * .62, A * .62 + late * o.gather * .62 + o.gather * .74)), dx = W / 2 + p.spot[0] * W, dy = H / 2 + (p.spot[1] - y * p.spot[2] * .5) * H, r = ring(p, spin, 1);
        // curve: out to the side first, then along the tangent into the ring
        var side = ring(p, spin - 1.15, 1.75), u = 1 - t, x = u * u * dx + 2 * u * t * side[0] + t * t * r[0], v = u * u * dy + 2 * u * t * side[1] + t * t * r[1], s = mix(p.photo ? .72 + p.spot[2] * .42 : 1, p.photo ? small() : 1.1, t), tilt = p.tilt * (1 - t * .55) * (1 + Math.sin(t * Math.PI) * 2), fade = 1;
        if (out > 0) { var e = ease(out), far = ring(p, spin + e * .5, 1 + e * 1.5); x = far[0]; v = far[1]; s *= 1 + e * .5; fade = 1 - part(out, .35, 1); }
        if (p.photo && p.i === o.keep) { start = [r[0], r[1], p.w * small(), p.h * small()]; if (y > C + .12) fade = 0; }
        var off = fade <= 0 || v < -S * 1.6 || v > H + S * 1.6; p.el.style.visibility = off ? "hidden" : "visible"; if (off) return;
        p.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + v.toFixed(1) + "px,0) rotate(" + tilt.toFixed(2) + "deg) scale(" + s.toFixed(4) + ")"; p.el.style.opacity = fade.toFixed(3); p.el.style.zIndex = p.photo ? Math.round(p.spot[2] * 10) : 1;
      });
      big.style.visibility = y > C + .12 ? "visible" : "hidden";
      if (y > C + .12) {
        var bx = mix(start[0], W / 2, g), by = mix(start[1], H / 2, g), bw = mix(start[2], W + 2, g), bh = mix(start[3], H + 2, g), z = Math.max(bw / W, bh / H); z = mix(z * 1.04, 1 + .07 * (1 - part(y, D - .2, total)), g);
        big.style.clipPath = g >= 1 ? "none" : "inset(" + (by - bh / 2).toFixed(1) + "px " + (W - bx - bw / 2).toFixed(1) + "px " + (H - by - bh / 2).toFixed(1) + "px " + (bx - bw / 2).toFixed(1) + "px round " + (6 * (1 - g)).toFixed(1) + "px)"; pic.style.transform = "translate3d(" + (bx - W / 2).toFixed(1) + "px," + (by - H / 2).toFixed(1) + "px,0) scale(" + z.toFixed(4) + ")";
      }
      var c = part(y, D - .28, D + o.stat * .55); big.style.setProperty("--ps-veil", part(y, D - .4, D + .1).toFixed(3)); stat.style.visibility = c > 0 ? "visible" : "hidden"; stat.style.opacity = part(c, 0, .3); arc.style.strokeDashoffset = (round * (1 - o.percent / 100 * ease(c))).toFixed(1); var s = String(Math.round(o.percent * ease(c))); if (number.textContent !== s) number.textContent = s;
      bar.classList.toggle("is-light", light); if (o.onUpdate) o.onUpdate(prog);
    }
    function frame(now) {
      raf = 0; if (!alive) return; var dt = Math.min(.05, (now - (then || now)) / 1000); then = now; prog += (target - prog) * (reduced ? 1 : 1 - Math.exp(-o.smooth * dt)); if (Math.abs(target - prog) < 1e-5) prog = target;
      render(); if (seen && !document.hidden && prog !== target) raf = requestAnimationFrame(frame); else then = 0;
    }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }
    function onScroll() { target = clamp((global.scrollY - top) / Math.max(1, root.offsetHeight - H), 0, 1); wake(); }
    function again() { if (!alive) return; measure(); onScroll(); render(); }
    global.addEventListener("scroll", onScroll, { passive: true }); document.addEventListener("visibilitychange", wake); pieces.forEach(function (p) { if (p.photo) p.el.addEventListener("load", again); });
    var ro = new ResizeObserver(again); ro.observe(stage); var io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }); io.observe(root);
    measure(); onScroll(); prog = target; render();

    return {
      get progress() { return prog; }, measure: again,
      destroy: function () { alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); global.removeEventListener("scroll", onScroll); document.removeEventListener("visibilitychange", wake); root.innerHTML = html; root.style.height = ""; }
    };
  }

  global.PhotoSwarm = { mount: mount };
})(window);
