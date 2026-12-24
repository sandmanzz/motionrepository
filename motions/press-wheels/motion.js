/*
 * Press Wheels
 * Carter Ogunsola's homepage: two printing-press "rollers" that touch in the middle (the nip).
 *   left  = project card wheel  (angle θ, cards rotate with it)
 *   right = logo plate wheel    (angle π − θ, mirrored) → both move up and down together like gears
 * Scroll / drag / arrows turn the wheel one notch (9 slots per turn) and it always settles on a detent.
 * The active card grows 1.6×; hover = sheen + orbiting light ring; click the active card = open (large video/image),
 * click another item = rotate to it. The center text swaps with a per-letter "drum" effect.
 *
 * Numbers from the original code: camera fov 30° z 3.2 · radius 1.14 · overlap .42 · cardW .7 (16:9) · focus 1.6 · plateW .3
 * · tilt X −5° Y 14° · wheel .0011 rad/px · drag .0034 · damp .08 · drift .15 · dim .22
 *
 * The turning itself (input, notches, settling, gearing) also runs other layouts: give `place` and the engine leaves
 * the drawing to you. The wheels can carry different items, be braked one at a time, or be geared by a function.
 *
 * PressWheels.mount(root, { items }) → { go, open, close, turn, lock, freeze, exchange, still, tune, active, destroy }
 * PressWheels.drum(node, axis) → set(text, dir): the rolling text on its own
 */
(function (global) {
  "use strict";

  var DEFAULTS = {
    items: [],              // [{ title, collab, year, img, mono, video?, href? }]
    slots: 9,               // items per turn
    fov: 30, camZ: 3.2,
    radius: 1.14, overlap: 0.42,
    cardW: 0.7, focusS: 1.6, plateW: 0.24, plateScale: 1.45,
    tiltX: -5, tiltY: 14,
    drift: 0.15, dim: 0.22,
    wheel: 0.0011, drag: 0.0034,
    damp: 0.08,             // per-frame lerp @60fps for the rendered angle
    calm: 260,              // ms without input before settling on a detent
    shear: 9,               // skew degrees per rad/frame of velocity (stand-in for the shader "cloth")
    onOpen: null,

    /* other layouts (all off by default) */
    place: null,            // (item record, dt) every frame per item: { el, side, i, item, n, f, vis, th, spin }
    itemsB: null,           // items of the second wheel, when they differ from the first
    renderA: null, renderB: null,   // (item, i) → element on the wheel
    gear: null,             // (side, i) → item of the other wheel that belongs to it; default is notch for notch
    brake: false,           // press and hold a wheel: it stands still and the other one turns alone
    start: 0, intro: 0,     // first active item · notches both wheels roll in from
    label: "Projects",
    input: null,            // element that listens, when it is larger than root
    touch: 0,               // rad per px for fingers; 0 = one notch per 90 px
    wheelX: false,          // sideways trackpad scrolling turns too
    sideAt: null,           // (x, y) → 0 | 1: the wheel under the pointer
    dragPx: function (dx, dy) { return dx - dy; },   // (dx, dy, side) → px of turn
    onMeasure: null,        // (w, h, { stage, wheels }) on load and resize
    onActive: null,         // (iA, iB, dirA, dirB)
    onPick: null,           // (side, i): the active item was pressed, or Enter
    onBrake: null,          // (side | -1, refused): a hold began or ended · refused = an item on a braked wheel was pressed
    onFrame: null           // (dt) before the items are placed
  };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mod(v, m) { return ((v % m) + m) % m; }
  function sstep(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  var D2R = Math.PI / 180;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* ---------- "drum" text: each letter rolls out/in; axis "x" rolls sideways ---------- */
  function drum(node, axis) {
    var cur = null;
    function tilt(d) {                                                // where a letter waits before it rolls in, or goes when it leaves
      return axis === "x" ? "translateX(" + d * 105 + "%) rotateY(" + d * 70 + "deg)" : "translateY(" + d * 105 + "%) rotateX(" + d * -70 + "deg)";
    }
    return function set(text, dir) {
      if (text === cur) return;
      var old = node.querySelector(".pw__dl:not(.is-out)");
      var line = el("span", "pw__dl");
      Array.from(String(text)).forEach(function (ch, i) {
        var s = el("span", "pw__dc"); s.textContent = ch === " " ? " " : ch;
        s.style.transitionDelay = (i * 0.018) + "s";
        s.style.transform = tilt(dir >= 0 ? 1 : -1);
        line.appendChild(s);
      });
      node.appendChild(line);
      line.getBoundingClientRect();                                   // reflow once so the transition runs
      Array.from(line.children).forEach(function (s) { s.style.transform = ""; s.style.opacity = 1; });
      if (old) {
        old.classList.add("is-out");
        Array.from(old.children).forEach(function (s, i) {
          s.style.transitionDelay = (i * 0.012) + "s";
          s.style.transform = tilt(dir >= 0 ? -1 : 1);
          s.style.opacity = 0;
        });
        setTimeout(function () { old.remove(); }, 700);
      }
      cur = text;
    };
  }

  function mount(root, options) {
    var o = Object.assign({}, DEFAULTS, options);
    var items = o.items, K = items.length, custom = !!o.place;
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)");
    var win = root.ownerDocument.defaultView || global;
    var Z = Math.PI * 2 / o.slots;                                    // angle per notch

    root.classList.add("pw");
    root.tabIndex = 0;
    root.setAttribute("role", "listbox");
    root.setAttribute("aria-label", o.label);
    var stage = el("div", "pw__stage"); root.appendChild(stage);
    var wl = el("div", "pw__wheel pw__wheel--l"), wr = el("div", "pw__wheel pw__wheel--r");
    stage.appendChild(wl); stage.appendChild(wr);

    // other layouts: one record per item and wheel, drawn by the caller
    var recs = [[], []];
    if (custom) [items, o.itemsB || items].forEach(function (list, side) {
      list.forEach(function (it, i) {
        var e = (side ? o.renderB : o.renderA)(it, i);
        recs[side].push({ el: e, side: side, i: i, item: it });
        tag(recs[side][i]);
        (side ? wr : wl).appendChild(e);
      });
    });
    function tag(rec) { rec.el.dataset.pwSide = rec.side; rec.el.dataset.i = rec.i; }

    // cards & plates
    var cards = custom ? [] : items.map(function (it, i) {
      var c = el("div", "pw__card");
      c.innerHTML = '<div class="pw__cardIn"><img alt="" draggable="false"><span class="pw__sheen"></span></div><span class="pw__ring"></span>';
      c.querySelector("img").src = it.img;
      c.dataset.i = i; wl.appendChild(c);
      var p = el("div", "pw__plate");
      p.innerHTML = '<span class="pw__mono"></span>';
      p.querySelector(".pw__mono").textContent = it.mono || (it.title || "").slice(0, 2).toUpperCase();
      p.dataset.i = i; p.style.setProperty("--seed", (i * 0.618) % 1); wr.appendChild(p);
      return { c: c, p: p, img: c.querySelector("img"), ring: c.querySelector(".pw__ring"), hov: 0, hovT: 0 };
    });

    // center column
    var mid = el("div", "pw__mid");
    mid.innerHTML = '<div class="pw__eyebrow"></div><div class="pw__title"></div><div class="pw__chips"><span class="pw__chip pw__c1"></span><span class="pw__chip pw__c2"></span></div><a class="pw__cta" href="#">View project</a>';
    if (!custom) root.appendChild(mid);
    var setEyebrow = drum(mid.querySelector(".pw__eyebrow")), setTitle = drum(mid.querySelector(".pw__title"));
    var setC1 = drum(mid.querySelector(".pw__c1")), setC2 = drum(mid.querySelector(".pw__c2"));
    var cta = mid.querySelector(".pw__cta");
    var live = el("div", "pw__sr"); live.setAttribute("aria-live", "polite"); if (!custom) root.appendChild(live);

    // open panel
    var openBox = el("div", "pw__open");
    openBox.innerHTML = '<button class="pw__close" type="button" aria-label="Close project">Close</button>';
    if (!custom) root.appendChild(openBox);

    /* ---------- measurements ---------- */
    var M = {};
    function measure() {
      M.w = root.clientWidth; M.h = root.clientHeight;
      var visH = 2 * Math.tan(o.fov / 2 * D2R) * o.camZ;           // visible height at z=0 (world units)
      M.U = M.h / visH;                                             // px per unit
      M.mobile = M.w < 820;
      stage.style.perspective = (o.camZ * M.U) + "px";
      if (custom) { if (o.onMeasure) o.onMeasure(M.w, M.h, { stage: stage, wheels: [wl, wr] }); return; }
      var visW = visH * M.w / M.h;
      var R = o.radius;
      M.R = R;
      M.Mt = visW / 2 - R * o.overlap;                              // distance nip → wheel edge
      if (M.mobile) M.Mt = visW / 2 - R * 0.15;
      M.cardW = o.cardW * M.U; M.cardH = M.cardW * 9 / 16;
      M.plate = o.plateW * M.U;
      cards.forEach(function (k) {
        k.c.style.width = M.cardW + "px"; k.c.style.height = M.cardH + "px";
        k.c.style.marginLeft = (-M.cardW / 2) + "px"; k.c.style.marginTop = (-M.cardH / 2) + "px";
        k.p.style.width = M.plate + "px"; k.p.style.height = (M.plate * 1.12) + "px";
        k.p.style.marginLeft = (-M.plate / 2) + "px"; k.p.style.marginTop = (-M.plate * 0.56) + "px";
      });
      var cx = M.w / 2, cy = M.h / 2;
      wl.style.transform = "translate3d(" + (cx - (M.Mt + R) * M.U) + "px," + cy + "px,0) rotateX(" + (-o.tiltX) + "deg) rotateY(" + o.tiltY + "deg)";
      wr.style.transform = "translate3d(" + (cx + (M.Mt + R) * M.U) + "px," + cy + "px,0) rotateX(" + (-o.tiltX) + "deg) rotateY(" + (-o.tiltY) + "deg)";
    }

    /* ---------- rotation state ---------- */
    // one rotor per wheel: V = target angle, B = rendered angle. Geared notch for notch, the two stay equal
    function rotor(n) { var v = -o.start * Z; return { K: n, V: v, B: v + (reduced.matches ? 0 : o.intro * Z), vel: 0, spin: 0, on: -1 }; }
    var S = [rotor(K), rotor(o.itemsB ? o.itemsB.length : K)];
    var lastInput = -1e9, active = -1, dragging = false, frozen = false;
    var driver = 0, meshed = null, locked = -1, held = -1;
    var openState = 0, openT = 0, openIdx = -1;
    function indexOf(s) { return mod(Math.round(-s.V / Z), s.K); }
    function free(side) { return side !== locked && side !== held; }
    function each(side, fn) {                                       // which wheels an input reaches
      if (o.gear) { if (side >= 0) driver = side; fn(S[driver]); return; }
      if (free(0)) fn(S[0]);
      if (free(1)) fn(S[1]);
    }
    function add(rad, side) { each(side, function (s) { s.V += rad; }); }
    function notch(n, side) { each(side, function (s) { s.V = (Math.round(s.V / Z) + n) * Z; }); }
    function go(i, side) {                                          // rotate to item i via the shortest path
      side = side || 0;
      if (!o.gear && !free(side)) { if (o.onBrake) o.onBrake(side, true); return; }
      var s = S[side], cur = Math.round(-s.V / Z), d = mod(i - cur + s.K / 2, s.K) - s.K / 2;
      notch(-Math.round(d), side); lastInput = performance.now() - o.calm;
    }
    // gear by function: between two notches of the driver the other wheel travels between the two items that belong to them
    function mesh() {
      var d = S[driver], s = S[1 - driver], key = driver + ":" + d.V;
      if (!o.gear || key === meshed) return;
      meshed = key;
      var p = -d.V / Z, i0 = Math.floor(p), a = o.gear(driver, mod(i0, d.K)), b = o.gear(driver, mod(i0 + 1, d.K));
      var pos = a + (mod(b - a + s.K / 2, s.K) - s.K / 2) * sstep(p - i0);
      pos += Math.round((-s.V / Z - pos) / s.K) * s.K;              // same item, on the lap the wheel is on now
      s.V = -pos * Z;
    }
    function sideOf(e) { return o.sideAt ? o.sideAt(e.clientX, e.clientY) : -1; }

    /* ---------- input ---------- */
    var lastWheel = 0;
    function onWheel(e) {
      if (e.ctrlKey) return;
      e.preventDefault();
      if (frozen) return;
      if (openState) { close(); return; }
      var raw = o.wheelX && Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      var dy = raw * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? M.h : 1);
      var now = performance.now(), gap = now - lastWheel; lastWheel = now;
      if (gap > 40 && Math.abs(dy) >= 60) {                         // notched mouse wheel → exactly one item
        notch(-Math.sign(dy), sideOf(e));
      } else {                                                       // trackpad → continuous
        var step = -dy * o.wheel, lim = gap > 40 ? Z * 0.5 : Infinity;
        add(clamp(step, -lim, lim), sideOf(e));
      }
      lastInput = now;
    }
    var px0 = 0, py0 = 0, lx = 0, ly = 0, flickV = 0, moved = false, downTarget = null, pid = -1, side = -1, holder = -1, holdT = 0;
    function brake(s, id) {
      clearTimeout(holdT); held = s; holder = id; dragging = false;
      if (o.onBrake) o.onBrake(s, false);
    }
    function onDown(e) {
      if (frozen || e.button !== 0 || e.target.closest("a, button")) return;
      if (o.brake && dragging && !moved && e.pointerId !== pid) brake(side, pid);   // second finger: the first one is holding its wheel
      dragging = true; moved = false; downTarget = e.target; pid = e.pointerId; side = sideOf(e);
      clearTimeout(holdT);
      if (o.brake && holder < 0) holdT = setTimeout(function () { if (dragging && !moved) brake(side, pid); }, 280);
      px0 = lx = e.clientX; py0 = ly = e.clientY; flickV = 0;
      try { root.setPointerCapture(e.pointerId); } catch (_) {}
      root.classList.add("is-grab");
    }
    function onMove(e) {
      mouse.x = e.clientX; mouse.y = e.clientY;
      if (!dragging || e.pointerId !== pid) return;
      var d = o.dragPx(e.clientX - lx, e.clientY - ly, side);
      if (Math.hypot(e.clientX - px0, e.clientY - py0) > 8) moved = true;
      var f = e.pointerType === "touch" ? o.touch || Z / 90 : o.drag;
      add(d * f, side); flickV = flickV * 0.7 + d * 0.3;
      lx = e.clientX; ly = e.clientY; lastInput = performance.now();
    }
    function onUp(e) {
      if (e.pointerId === holder) { brake(-1, -1); return; }
      if (!dragging || e.pointerId !== pid) return;
      clearTimeout(holdT);
      dragging = false; root.classList.remove("is-grab");
      try { root.releasePointerCapture(e.pointerId); } catch (_) {}
      if (!moved) { if (e.type === "pointerup") click(downTarget); return; }
      add(flickV * 90 * o.drag * 0.02, side); lastInput = performance.now();   // = Wt·flick(90)·drag·0.02 as in the original
    }
    function click(t) {
      if (custom) {
        var h = t && t.closest && t.closest("[data-pw-side]"), sd = h ? +h.dataset.pwSide : 0;
        if (h && +h.dataset.i !== S[sd].on) go(+h.dataset.i, sd); else if (h && o.onPick) o.onPick(sd, S[sd].on);
        return;
      }
      if (openState) { close(); return; }
      var hit = t && t.closest && t.closest(".pw__card, .pw__plate");
      if (!hit) return;
      var i = +hit.dataset.i;
      if (i === active && hit.classList.contains("pw__card")) open(i); else go(i);
    }
    function onKey(e) {
      if (frozen || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); notch(-1, -1); lastInput = performance.now() - o.calm; }
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); notch(1, -1); lastInput = performance.now() - o.calm; }
      if (custom) { if (e.key === "Enter" && e.target === root && o.onPick) o.onPick(0, S[0].on); return; }
      if (e.key === "Enter" && !openState) open(active);
      if (e.key === "Escape") close();
    }
    var mouse = { x: -1e4, y: -1e4 };

    /* ---------- open / close ---------- */
    var vid = null;
    function open(i) {
      if (i < 0) return;
      openIdx = i; openState = 1; root.classList.add("is-open");
      var it = items[i];
      if (it.video && !reduced.matches) {
        vid = el("video", "pw__video"); vid.muted = true; vid.loop = true; vid.playsInline = true; vid.src = it.video;
        cards[i].c.querySelector(".pw__cardIn").appendChild(vid); vid.play().catch(function () {});
      }
      if (typeof o.onOpen === "function") o.onOpen(it, i);
    }
    function close() {
      if (!openState) return;
      openState = 0; root.classList.remove("is-open");
      if (vid) { vid.pause(); vid.remove(); vid = null; }
    }
    openBox.querySelector(".pw__close").addEventListener("click", function (e) { e.stopPropagation(); close(); });
    cta.addEventListener("click", function (e) { e.preventDefault(); open(active); });

    /* ---------- loop ---------- */
    var raf = 0, prev = performance.now(), t0 = prev;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min(now - prev, 64) / 1000; prev = now;
      var k60 = dt * 60;

      // settle on a detent once calm
      var calm = !dragging && now - lastInput > o.calm;
      for (var w = 0; w < 2; w++) if (calm && !(o.gear && w !== driver)) S[w].V += (Math.round(S[w].V / Z) * Z - S[w].V) * (1 - Math.pow(1 - 0.24, k60));
      mesh();
      for (w = 0; w < 2; w++) {
        var s = S[w], was = s.B;
        s.B += (s.V - s.B) * (reduced.matches ? 1 : 1 - Math.pow(1 - o.damp * 1.6, k60));
        s.vel += ((s.B - was) / Math.max(k60, 0.001) - s.vel) * 0.25;
        s.spin = (s.B - was) / Math.max(dt, 0.001);
      }
      if (custom) { placeAll(dt); return; }
      var B = S[0].B, vel = S[0].vel;
      openT += (openState - openT) * (1 - Math.pow(1 - 0.12, k60));

      var idx = indexOf(S[0]);
      if (idx !== active) {
        var dir = active < 0 ? 1 : (mod(idx - active + K / 2, K) - K / 2 > 0 ? 1 : -1);
        active = idx;
        var it = items[idx];
        setEyebrow("N°" + String(idx + 1).padStart(2, "0") + " / " + K, dir);
        setTitle(it.title, dir);
        setC1((it.collab || "").toUpperCase(), dir); setC2(String(it.year || ""), dir);
        cta.href = it.href || "#";
        live.textContent = it.title + ", " + (it.collab || "") + ", " + (it.year || "") + ". " + (idx + 1) + " of " + K + ".";
        cards.forEach(function (c, j) { c.c.setAttribute("aria-selected", j === idx); });
      }

      // sheen & ring on the active card — read BEFORE writing this frame's transforms (no layout thrash)
      var a = cards[active];
      if (a) {
        var rc = a.c.getBoundingClientRect();
        var inside = mouse.x > rc.left && mouse.x < rc.right && mouse.y > rc.top && mouse.y < rc.bottom;
        cards.forEach(function (c) { c.hovT = c === a && inside && !dragging ? 1 : 0; });
        if (inside) {
          var mx = (mouse.x - rc.left) / rc.width, my = (mouse.y - rc.top) / rc.height;
          a.c.style.setProperty("--mx", (mx * 100).toFixed(1) + "%"); a.c.style.setProperty("--my", (my * 100).toFixed(1) + "%");
          a.img.style.transform = "scale(1.06) translate(" + ((0.5 - mx) * 10).toFixed(1) + "px," + ((0.5 - my) * 8).toFixed(1) + "px)";
          a.ring.style.setProperty("--cur", (Math.atan2(my - 0.5, mx - 0.5) / D2R + 90).toFixed(1) + "deg");
        } else a.img.style.transform = "";
        a.c.style.setProperty("--hov", a.hov.toFixed(3));
        a.ring.style.setProperty("--head", (((now - t0) * 0.055) % 360).toFixed(1) + "deg");
        root.classList.toggle("is-hover", inside && !openState);
      }
      var U = M.U, R = M.R * U, half = o.slots / 2;
      var shear = clamp(vel * o.shear * 60, -18, 18);
      var speed = Math.min(Math.abs(vel) * 40, 1);
      for (var i = 0; i < K; i++) {
        var k = cards[i];
        var n = mod(i + B / Z + K / 2, K) - K / 2;                 // position relative to the active slot
        var vis = 1 - sstep(Math.abs(n) - (half - 1));
        var f = 1 - sstep(Math.abs(n));                             // 1 = active
        var th = n * Z;
        var isOpen = openT > 0.001 && i === openIdx;

        // card (left wheel): centered on the circle edge, rotates with it
        var sc = (0.9 + (o.focusS - 0.9) * f) * (1 / 0.9 * 0.9);
        var drift = o.drift * o.focusS * f * U * o.cardW;
        k.hov += (k.hovT - k.hov) * (1 - Math.pow(1 - 0.14, k60));
        var x = Math.cos(th) * R + drift, y = -Math.sin(th) * R, z = (f * 0.06 + k.hov * 0.025) * U;
        var rot = -th / D2R, extra = "";
        if (isOpen) {                                              // open card: to screen center, larger, upright
          var e = openT, cxw = (M.Mt + M.R) * U;
          x = x + (cxw - x) * e; y = y * (1 - e); z = z + (0.4 * U - z) * e; rot *= (1 - e);
          sc = sc + (Math.min(M.w * 0.62 / M.cardW, M.h * 0.66 / M.cardH) - sc) * e;
          extra = " rotateY(" + (-o.tiltY * e) + "deg) rotateX(" + (o.tiltX * e) + "deg)";
        }
        k.c.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px," + z.toFixed(1) + "px) rotate(" + rot.toFixed(2) + "deg)" + extra +
          " skewY(" + (shear * (1 - f * 0.4)).toFixed(2) + "deg) scale(" + sc.toFixed(4) + ")";
        var dim = isOpen ? 1 : 1 - o.dim * (1 - f) - 0.25 * speed * (1 - f);
        k.c.style.filter = "brightness(" + dim.toFixed(3) + ")";
        k.c.style.opacity = (openT > 0.01 && !isOpen ? vis * (1 - openT * 0.85) : vis).toFixed(3);
        k.c.style.zIndex = isOpen ? 50 : Math.round(f * 10) + 1;
        k.c.style.visibility = vis < 0.01 ? "hidden" : "visible";
        k.c.classList.toggle("is-active", f > 0.5);

        // plate (right wheel): angle π − θ → moves together at the nip
        var pf = f, psc = 0.85 + (o.plateScale - 0.85) * pf;
        var px = -Math.cos(th) * R, py = -Math.sin(th) * R;
        k.p.style.transform = "translate3d(" + px.toFixed(1) + "px," + py.toFixed(1) + "px," + (pf * 0.05 * U).toFixed(1) + "px) rotate(" + (th / D2R).toFixed(2) + "deg) scale(" + psc.toFixed(4) + ")";
        k.p.style.opacity = (vis * (1 - openT * 0.85)).toFixed(3);
        k.p.style.filter = "brightness(" + (1 - o.dim * (1 - pf)).toFixed(3) + ")";
        k.p.style.visibility = vis < 0.01 ? "hidden" : "visible";
        k.p.style.zIndex = Math.round(pf * 10) + 1;
        k.p.style.setProperty("--sweep", (((now - t0) / 4000 + B * 0.35 + i * 0.13) % 2).toFixed(3));
      }

    }

    /* ---------- other layouts: same positions and focus, the caller writes the transforms ---------- */
    function placeAll(dt) {
      var changed = false, dir = [0, 0];
      for (var w = 0; w < 2; w++) {
        var s = S[w], idx = indexOf(s);
        if (idx === s.on) continue;
        dir[w] = s.on < 0 || mod(idx - s.on + s.K / 2, s.K) - s.K / 2 > 0 ? 1 : -1;
        s.on = idx; changed = true;
      }
      if (changed && o.onActive) o.onActive(S[0].on, S[1].on, dir[0], dir[1]);
      if (o.onFrame) o.onFrame(dt);
      for (w = 0; w < 2; w++) {
        for (var i = 0; i < recs[w].length; i++) {
          var k = recs[w][i];
          k.n = mod(i + S[w].B / Z + S[w].K / 2, S[w].K) - S[w].K / 2;
          k.vis = 1 - sstep(Math.abs(k.n) - (o.slots / 2 - 1));
          k.f = 1 - sstep(Math.abs(k.n));
          k.th = k.n * Z; k.spin = S[w].spin;
          o.place(k, dt);
        }
      }
    }
    function exchange(a, b) {                                       // item a of the first wheel and item b of the second trade places
      var x = recs[0][a], y = recs[1][b];
      recs[0][a] = y; recs[1][b] = x;
      y.side = 0; y.i = a; x.side = 1; x.i = b;
      var d = S[driver];
      d.V = Math.round(d.V / Z) * Z; meshed = driver + ":" + d.V;   // stay on this pair: a new match is only looked up on the next turn
      tag(x); tag(y); wl.appendChild(y.el); wr.appendChild(x.el);
    }

    var ro = new ResizeObserver(measure), inp = o.input || root;
    measure(); ro.observe(root);
    inp.addEventListener("wheel", onWheel, { passive: false });
    inp.addEventListener("pointerdown", onDown);
    win.addEventListener("pointermove", onMove);
    win.addEventListener("pointerup", onUp);
    win.addEventListener("pointercancel", onUp);
    inp.addEventListener("keydown", onKey);
    raf = requestAnimationFrame(frame);

    return {
      go: go, open: function (i) { open(i == null ? active : i); }, close: close,
      turn: function (n, side) { notch(n, side == null ? -1 : side); lastInput = performance.now() - o.calm; },
      lock: function (side) { locked = side == null ? -1 : side; },
      freeze: function (v) { frozen = v; if (v) { clearTimeout(holdT); dragging = false; if (held >= 0) brake(-1, -1); root.classList.remove("is-grab"); } },
      exchange: exchange,
      still: function () { return Math.abs(S[0].V - S[0].B) < 0.004 && Math.abs(S[1].V - S[1].B) < 0.004; },
      tune: function (opts) { Object.assign(o, opts); },
      angle: function (side) { return S[side].B; },
      active: function (side) { return S[side].on; },
      destroy: function () {
        cancelAnimationFrame(raf); clearTimeout(holdT); ro.disconnect(); close();
        inp.removeEventListener("wheel", onWheel); inp.removeEventListener("pointerdown", onDown);
        win.removeEventListener("pointermove", onMove); win.removeEventListener("pointerup", onUp);
        win.removeEventListener("pointercancel", onUp); inp.removeEventListener("keydown", onKey);
        root.innerHTML = ""; root.classList.remove("pw", "is-open", "is-hover", "is-grab");
      }
    };
  }

  global.PressWheels = { mount: mount, drum: drum };
})(window);
