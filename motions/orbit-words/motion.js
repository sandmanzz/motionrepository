/*
 * Orbit Words
 * A sticky section several screens tall. While scrolling, words appear one by one at the top position
 * then rotate clockwise around the center object, pausing briefly at each point (top → right → bottom → left).
 *
 * Algorithm copied from Switchblade: positions are computed in polar coordinates (radius + angle) between 4 anchors,
 * scroll progress is smoothed (lerp 0.045/frame) then "stair-stepped" with smoothstep so there is a pause at each point.
 *
 * OrbitWords.mount(root, options) → { destroy }
 */
(function (global) {
  "use strict";

  var DEFAULTS = {
    words: ["Clarity", "Conviction", "Collaboration", "Care"], // anchor order: top, right, bottom, left
    order: [0, 3, 2, 1],   // turn in which each word appears (same indices as words)
    steps: 3,              // stops the orbit makes; more than 3 keeps every word travelling on round the circle
    from: 0,               // where the orbit stands before any scroll; .2 = eyebrow and first word are already there
    orbitEnd: 0.72,        // portion of section progress used for the orbit (the rest: hold, then fade)
    fadeStart: 0.86,       // start fading at this progress; 1 = never
    smooth: 0.045,         // lerp factor per frame (60fps) — smaller = "heavier"
    spin: 24,              // sway of the center object in degrees (rotateY) over the scroll; 0 = still
    html: false,           // true = words are trusted HTML (icons, prices…) instead of plain text
    objectRotate: 0,       // deg of in-plane rotation of the center object per orbit step (a turntable: 90)
    land: 0,               // > 0 = a word is set down from above, this much larger, solid almost at once; 0 = it fades in from a blur
    onUpdate: null         // function({ p, n, s }) each frame: p = section progress, n = 0..steps + .5 appear, s = stepped 0..steps
  };

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function mount(root, options) {
    var o = Object.assign({}, DEFAULTS, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var win = root.ownerDocument.defaultView || global;

    var ring = root.querySelector(".ow__ring");
    var object = root.querySelector(".ow__object");
    var eyebrow = root.querySelector(".ow__eyebrow");
    var POS = ["top", "right", "bottom", "left"];

    // build 4 anchors + items (dot + word)
    ring.innerHTML = "";
    var anchors = [], items = [];
    o.words.slice(0, 4).forEach(function (w, i) {
      var a = document.createElement("div");
      a.className = "ow__anchor ow__anchor--" + POS[i];
      var it = document.createElement("div");
      it.className = "ow__item";
      it.innerHTML = '<span class="ow__dot"></span><span class="ow__word"></span>';
      if (o.html) it.lastChild.innerHTML = w; else it.lastChild.textContent = w;
      a.appendChild(it); ring.appendChild(a);
      anchors.push(a); items.push(it);
    });

    /* ---------- geometry: anchor centers → polar around the centroid ---------- */
    var home = null, polar = [], centre = { x: 0, y: 0 };
    function measure() {
      var rb = ring.getBoundingClientRect();
      home = anchors.map(function (a) {
        var r = a.getBoundingClientRect();
        return { x: r.left + r.width / 2 - rb.left, y: r.top + r.height / 2 - rb.top };
      });
      centre.x = home.reduce(function (s, p) { return s + p.x; }, 0) / home.length;
      centre.y = home.reduce(function (s, p) { return s + p.y; }, 0) / home.length;
      polar = home.map(function (p) {
        return { r: Math.hypot(p.x - centre.x, p.y - centre.y), a: Math.atan2(p.y - centre.y, p.x - centre.x) };
      });
    }
    // point on the orbit for value e (0 = top, 1 = right, 2 = bottom, 3 = left), angle always advances clockwise
    function orbit(e) {
      var k = ((Math.floor(e) % 4) + 4) % 4, f = e - Math.floor(e);
      var A = polar[k], B = polar[(k + 1) % 4];
      var d = B.a - A.a;
      while (d <= 0) d += Math.PI * 2;
      var ang = A.a + d * f, rad = A.r + (B.r - A.r) * f;
      return { x: centre.x + Math.cos(ang) * rad, y: centre.y + Math.sin(ang) * rad };
    }

    /* ---------- per-frame render ---------- */
    var V = 0, raf = 0, last = 0, alive = true;

    function progress() {
      var r = root.getBoundingClientRect();
      var span = root.offsetHeight - win.innerHeight;
      return span > 0 ? clamp01(-r.top / span) : 0;
    }

    function apply(v, p) {
      if (!home) measure();
      var n = o.from + (o.steps + 0.5 - o.from) * clamp01(v / 0.9);
      var a = Math.min(n, o.steps), fl = Math.floor(a);
      var t = clamp01((a - fl - 0.2) / 0.6);
      var s = Math.min(fl + t * t * (3 - 2 * t), o.steps);   // staircase: pause at each anchor, move with smoothstep

      items.forEach(function (it, i) {
        var turn = o.order[i];
        var op = clamp01((n - turn) / 0.16);
        it.style.opacity = o.land ? clamp01(op * 7) : op;
        it.style.filter = op < 1 && !o.land ? "blur(" + ((1 - op) * 3).toFixed(2) + "px)" : "";
        if (op <= 0) return;
        var pt = orbit(Math.max(0, s - turn));
        it.style.transform = "translate(" + (pt.x - home[i].x).toFixed(1) + "px," + (pt.y - home[i].y).toFixed(1) + "px)" +
          (o.land && op < 1 ? " scale(" + (1 + o.land * (1 - op) * (1 - op)).toFixed(4) + ")" : "");
      });

      // fade at the end of the section
      var f = o.fadeStart < 1 ? clamp01((p - o.fadeStart) / (1 - o.fadeStart)) : 0;
      ring.style.opacity = 1 - f;
      ring.style.filter = f > 0 ? "blur(" + (f * 3).toFixed(2) + "px)" : "";
      if (eyebrow) {
        var e = o.from > 0 ? 1 : clamp01(p / 0.04);
        eyebrow.style.opacity = e * (1 - f);
        eyebrow.style.transform = "translate(-50%," + ((1 - e) * -14) + "px)";
      }
      if (object && (o.spin || o.objectRotate)) {
        object.style.transform = "translate(-50%,-50%) rotateY(" + (Math.sin(p * Math.PI * 2) * o.spin).toFixed(2) + "deg)" +
          (o.objectRotate ? " rotate(" + (s * o.objectRotate).toFixed(2) + "deg)" : "");
      }
      if (o.onUpdate) o.onUpdate({ p: p, n: n, s: s });
    }

    function frame(now) {
      if (!alive) return;
      var dt = last ? Math.min(64, now - last) : 16.7; last = now;
      var p = progress();
      var G = clamp01(p / o.orbitEnd);
      if (reduced) V = G;
      else V += (G - V) * (1 - Math.pow(1 - o.smooth, dt / 16.7));
      apply(V, p);
      raf = requestAnimationFrame(frame);
    }

    function onResize() { home = null; }
    win.addEventListener("resize", onResize);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize);
    raf = requestAnimationFrame(frame);

    return {
      destroy: function () {
        alive = false;
        cancelAnimationFrame(raf);
        win.removeEventListener("resize", onResize);
        ring.innerHTML = "";
        ring.removeAttribute("style");
        if (eyebrow) eyebrow.removeAttribute("style");
        if (object) object.style.transform = "";
      }
    };
  }

  global.OrbitWords = { mount: mount };
})(window);
