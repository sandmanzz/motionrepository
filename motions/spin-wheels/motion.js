/*
 * Spin Wheels — two wheels, one button: each wheel throws three to five turns and stops on something new,
 * and where they meet is the answer.
 * Rebuilt from the "spin" picker on the homepage of Fine Acts (fineacts.co), where the wheels carry words.
 *
 *   SpinWheels.mount(root, { main, side, result, ... }) → { spin(), pick(wheel, i), value, destroy() }
 *
 * A wheel is one number: its angle in degrees. Item i sits at home + i * step + angle, so it is chosen when
 * angle = -i * step. Spinning only ever eases that number to a new target with a quartic ease-out.
 */
(function (global) {
  "use strict";

  function mod(a, n) { return ((a % n) + n) % n; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function power4(t) { return 1 - Math.pow(1 - t, 5); }           // GSAP's "power4.out"

  function mount(root, options) {
    var o = Object.assign({
      main: [], side: [],                  // [{ name, src, … }]
      result: function (a, b) { return { text: a.name + " + " + b.name, link: "View", href: "#" }; },
      turns: [3, 5], seconds: [2, 2.5],    // one throw: random between these
      pegs: 4,                             // pegs on the rim per item
      onResult: null
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches, narrow = global.matchMedia("(max-width: 800px)");
    function $(s) { return root.querySelector("[data-sp-" + s + "]"); }
    var button = $("spin"), box = $("result"), text = $("text"), link = $("link"), raf = 0, last = 0, clock = 0, alive = true, off = [];
    function on(el, t, f) { el.addEventListener(t, f); off.push(function () { el.removeEventListener(t, f); }); }

    var wheels = ["main", "side"].map(function (key, k) {
      var el = root.querySelector('[data-sp-wheel="' + key + '"]'), items = o[key], step = 360 / items.length, disc = document.createElement("div"), hub = document.createElement("div"), tick = document.createElement("i");
      disc.className = "sp__disc"; hub.className = "sp__hub"; tick.className = "sp__tick"; hub.setAttribute("aria-hidden", "true"); el.textContent = "";
      var w = { el: el, disc: disc, hub: hub, tick: tick, items: items, step: step, sign: k ? -1 : 1, ang: 0, vel: 0, goal: 0, run: null, held: null, name: -1, flick: 0, pegWas: 0, nodes: [], pegs: [] };
      for (var p = 0; p < items.length * o.pegs; p++) { var peg = document.createElement("i"); peg.className = "sp__peg"; disc.appendChild(peg); w.pegs.push(peg); }
      items.forEach(function (it, i) {
        var b = document.createElement("button"), m = new Image(); b.type = "button"; b.className = "sp__item"; b.setAttribute("aria-label", it.name); m.src = it.src; m.alt = ""; m.draggable = false; b.appendChild(m); disc.appendChild(b); w.nodes.push(b);
        on(b, "click", function (e) { if (e.detail === 0) pick(w, i); });     // keyboard; pointers are handled below
      });
      el.append(disc, hub, tick); return w;
    });

    /* ---------- where an item sits; home = the clock position where the wheels meet ---------- */
    function home(w) { return narrow.matches ? (w.sign > 0 ? 90 : -90) : (w.sign > 0 ? 0 : 180); }
    function layout() {
      wheels.forEach(function (w) {
        var h = home(w), d = w.el.offsetWidth; w.r = d * .335; w.edge = d * .5;
        w.pegs.forEach(function (p, i) { p.style.transform = "rotate(" + (h + (i + .5) * w.step / o.pegs) + "deg) translate(" + d * .482 + "px)"; });
        w.name = -1; draw(w);
      });
    }
    function chosen(w) { return mod(Math.round(-w.ang / w.step), w.items.length); }
    function draw(w) {
      w.disc.style.transform = "rotate(" + w.ang.toFixed(3) + "deg)"; var h = home(w);
      w.nodes.forEach(function (n, i) {
        var a = i * w.step, d = Math.abs(mod(a + w.ang + 180, 360) - 180), near = Math.max(0, 1 - d / (w.step * .75)); near = near * near * (3 - 2 * near);
        n.style.transform = "rotate(" + (h + a) + "deg) translate(" + (w.r * (1 + near * .03)).toFixed(1) + "px) rotate(" + -h + "deg) scale(" + (.8 + .42 * near).toFixed(3) + ")";
      });
      // the flap: every peg that passes knocks it, a spring brings it back
      w.tick.style.transform = "rotate(" + h + "deg) translate(" + (w.edge * .93).toFixed(1) + "px) rotate(" + w.flick.toFixed(2) + "deg)"; w.tick.style.transformOrigin = "0 50%";
      var c = chosen(w); if (c !== w.name) { w.name = c; w.hub.textContent = w.items[c].name; w.nodes.forEach(function (n, i) { n.setAttribute("aria-pressed", i === c); }); }
    }

    /* ---------- moves ---------- */
    function moveTo(w, target, seconds, ease, delay) { w.run = { from: w.ang, to: target, t: -(delay || 0), d: seconds, ease: ease }; w.goal = target; box.classList.add("is-off"); wake(); }
    function pick(w, i) { var t = -i * w.step, turn = Math.round((w.ang - t) / 360) * 360; settle(w, t + turn, .7); }
    function settle(w, target, s) { if (reduced) s = .001; moveTo(w, target, s, function (t) { return 1 - Math.pow(1 - t, 4); }); }
    function between(r) { return r[0] + Math.random() * (r[1] - r[0]); }
    function busy() { return wheels.some(function (w) { return w.run || w.held; }); }
    function spin() {
      if (busy()) return; button.setAttribute("aria-disabled", "true");
      wheels.forEach(function (w, k) {
        var n = w.items.length, now = chosen(w), next = mod(now + 1 + Math.floor(Math.random() * (n - 1)), n);      // never the same one twice
        var turns = Math.round(between(o.turns)), dir = w.sign, d = mod(dir * (-next * w.step - w.ang), 360); if (d < 1) d += 360;
        if (reduced) settle(w, -next * w.step, .001); else moveTo(w, w.ang + dir * (d + turns * 360), between(o.seconds), power4, k * .09);
      });
    }
    function done() {
      button.removeAttribute("aria-disabled"); wheels.forEach(function (w) { w.ang = mod(w.ang, 360); });
      var a = wheels[0].items[chosen(wheels[0])], b = wheels[1].items[chosen(wheels[1])], r = o.result(a, b); text.textContent = r.text; link.textContent = r.link; link.href = r.href; box.classList.remove("is-off"); if (o.onResult) o.onResult(a, b);
    }

    /* ---------- intro: the wheels roll in from outside ---------- */
    var intro = reduced ? 1 : 0;
    function drawIntro() {
      var e = 1 - Math.pow(1 - intro, 4); wheels.forEach(function (w) { var out = (1 - e) * 1.15 * w.edge * 2, v = narrow.matches; w.el.style.transform = intro >= 1 ? "" : "translate3d(" + (v ? 0 : -w.sign * out) + "px," + (v ? -w.sign * out : 0) + "px,0) rotate(" + (-w.sign * (1 - e) * 150) + "deg)"; });
      button.style.scale = intro >= 1 ? "" : String(clamp((intro - .5) * 2.4, 0, 1));
    }

    function frame(now) {
      raf = 0; if (!alive) return; var dt = Math.min(.05, (now - (last || now)) / 1000), moving = false; last = now; clock += dt;
      if (intro < 1) { intro = Math.min(1, intro + dt / 1.3); drawIntro(); moving = true; }
      wheels.forEach(function (w) {
        var was = w.ang;
        if (w.run) { var r = w.run; r.t += dt; var t = clamp(r.t / r.d, 0, 1); w.ang = r.from + (r.to - r.from) * r.ease(t); moving = true; if (t >= 1) { w.ang = r.to; w.run = null; if (!busy()) done(); } }
        if (w.held) { w.ang += (w.held.ang - w.ang) * (1 - Math.exp(-30 * dt)); moving = true; }
        w.vel = dt ? (w.ang - was) / dt : 0;
        var peg = Math.floor(w.ang / (w.step / o.pegs) + .5); if (peg !== w.pegWas) { w.flick = clamp(w.flick + Math.sign(w.ang - was) * 24, -34, 34); w.pegWas = peg; }
        w.flick *= Math.exp(-13 * dt); if (Math.abs(w.flick) > .1) moving = true; else w.flick = 0;
        draw(w);
      });
      if (moving) raf = requestAnimationFrame(frame); else last = 0;
    }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }

    /* ---------- turning a wheel by hand ---------- */
    wheels.forEach(function (w) {
      function at(e) { var r = w.el.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; }
      on(w.el, "pointerdown", function (e) { if (e.button || button.hasAttribute("aria-disabled") || intro < 1) return; w.run = null; w.held = { last: at(e), ang: w.ang, v: 0, t: e.timeStamp, moved: 0, target: e.target.closest(".sp__item") }; w.el.setPointerCapture(e.pointerId); w.el.classList.add("is-held"); box.classList.add("is-off"); wake(); });
      on(w.el, "pointermove", function (e) { var h = w.held; if (!h) return; var a = at(e), d = mod(a - h.last + 180, 360) - 180, dt = Math.max(1, e.timeStamp - h.t); h.last = a; h.t = e.timeStamp; h.ang += d; h.moved += Math.abs(d); h.v = h.v * .6 + d / dt * .4; });
      function up(e) {
        var h = w.held; if (!h) return; w.held = null; w.el.classList.remove("is-held");
        if (h.moved < 2 && h.target) return pick(w, w.nodes.indexOf(h.target));
        var v = e.timeStamp - h.t > 80 ? 0 : h.v, far = h.ang + clamp(v * 620, -1500, 1500); settle(w, Math.round(far / w.step) * w.step, clamp(.5 + Math.abs(v) * .9, .5, 2.4));
      }
      on(w.el, "pointerup", up); on(w.el, "pointercancel", up);
    });
    on(button, "click", spin);
    var ro = new ResizeObserver(layout); ro.observe(root); layout(); drawIntro(); done(); wake();

    return {
      spin: spin, pick: function (wheel, i) { pick(wheels[wheel === "side" ? 1 : 0], i); },
      get value() { return wheels.map(function (w) { return w.items[chosen(w)]; }); },
      destroy: function () { alive = false; cancelAnimationFrame(raf); ro.disconnect(); off.forEach(function (f) { f(); }); wheels.forEach(function (w) { w.el.textContent = ""; w.el.style.transform = ""; }); }
    };
  }

  global.SpinWheels = { mount: mount };
})(window);
