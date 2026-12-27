/*
 * Chip Drop — falling-chip preloader + physics chip pile (no dependencies)
 * Source: stevenatallah.com (GSAP preloader + Matter.js pile), rewritten from scratch.
 *
 * Stage 1 (preloader): big clones of the chips hang above the viewport and fall
 *   through it (power1.in, 1.4 s, stagger 0.08 s) while rotating, then the overlay is removed
 *   and the hero reveals (headline words, subline, media cards).
 * Stage 2 (pile): at 2.35 s the small chips drop into their box and are simulated by a tiny
 *   rigid-body engine (oriented boxes, SAT + edge clipping, sequential impulses). Draggable.
 *
 * API: ChipDrop.mount(root, options) → { destroy, replay, bodies }
 */
(function () {
  "use strict";

  var DEFAULTS = {
    preloader: true,
    // per-chip { x: % of viewport, r0: start deg, r1: extra deg while falling } (values from the original)
    fall: [
      { x: 15, r0: -5, r1: 45 }, { x: 72, r0: 3, r1: -60 }, { x: 35, r0: -7, r1: 80 }, { x: 85, r0: 4, r1: -45 },
      { x: 25, r0: 6, r1: -70 }, { x: 58, r0: -4, r1: 55 }, { x: 45, r0: 7, r1: -85 }, { x: 78, r0: -6, r1: 65 }
    ],
    fallDuration: 1.4,   // s
    fallStagger: 0.08,   // s
    pileDelay: 2350,     // ms after mount (original: 2200 + 150)
    gravity: { x: -15, y: 2000 },   // px/s²  (Matter gravity {-0.015, 2} × scale 0.001 × 1e6)
    restitution: 0.65,
    friction: 0.1,
    airFriction: 0.03,   // per 60 Hz step, like Matter's frictionAir
    dragStiffness: 0.2,
    mobileBreakpoint: 768,
    spawnAngle: 0.75,    // rad, full width of the random start angle
    upright: 0,          // rad/s², turns every awake chip back to level (things with a right way up)
    spawnX: null,        // [0..1 of the pile width] per chip, for an ordered drop; wins over spawnSpread
    spawnSpread: null,   // null = original spawn (rand·W/2 + w/1.75); a number = centred, ±spread·W/2
    dividers: []         // static walls inside the pile: [{ x: 0..1 of width, h: 0..1 of height, w: px (default 8) }]
  };

  // ---------- easing / timeline helpers ----------
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(t, start, dur) { return clamp01((t - start) / dur); }
  var ease = {
    p1in: function (p) { return p * p; },
    p2out: function (p) { return 1 - (1 - p) * (1 - p) * (1 - p); },
    p3out: function (p) { var q = 1 - p; return 1 - q * q * q * q; }
  };

  // =====================================================================
  //  Tiny 2D rigid-body engine: boxes only.
  // =====================================================================
  function Body(x, y, w, h, angle, opts) {
    this.x = x; this.y = y; this.a = angle || 0;
    this.vx = 0; this.vy = 0; this.w = 0;           // w = angular velocity
    this.hw = w / 2; this.hh = h / 2;
    var m = opts.isStatic ? 0 : w * h * 0.001;
    this.invM = m ? 1 / m : 0;
    this.invI = m ? 1 / (m * (w * w + h * h) / 12) : 0;
    this.e = opts.restitution || 0;
    this.mu = opts.friction == null ? 0.2 : opts.friction;
    this.sleep = 0;      // seconds spent nearly still; > SLEEP_AFTER = asleep (not integrated)
  }
  Body.prototype.axes = function () {
    var c = Math.cos(this.a), s = Math.sin(this.a);
    return [{ x: c, y: s }, { x: -s, y: c }];
  };
  Body.prototype.corners = function () {
    var c = Math.cos(this.a), s = Math.sin(this.a), hw = this.hw, hh = this.hh, x = this.x, y = this.y;
    return [
      { x: x - c * hw + s * hh, y: y - s * hw - c * hh },
      { x: x + c * hw + s * hh, y: y + s * hw - c * hh },
      { x: x + c * hw - s * hh, y: y + s * hw + c * hh },
      { x: x - c * hw - s * hh, y: y - s * hw + c * hh }
    ];
  };
  Body.prototype.contains = function (px, py) {
    var dx = px - this.x, dy = py - this.y, c = Math.cos(this.a), s = Math.sin(this.a);
    return Math.abs(dx * c + dy * s) <= this.hw && Math.abs(-dx * s + dy * c) <= this.hh;
  };

  function project(b, ax) {
    var r = b.hw * Math.abs(ax.x * Math.cos(b.a) + ax.y * Math.sin(b.a)) +
            b.hh * Math.abs(-ax.x * Math.sin(b.a) + ax.y * Math.cos(b.a));
    var c = b.x * ax.x + b.y * ax.y;
    return { min: c - r, max: c + r };
  }

  // SAT + clipping → contact manifold { n (A→B), pts:[{x,y,d}] } or null
  function collide(A, B) {
    var axes = A.axes().concat(B.axes()), best = Infinity, n = null, owner = 0;
    for (var i = 0; i < 4; i++) {
      var ax = axes[i], pa = project(A, ax), pb = project(B, ax);
      var o = Math.min(pa.max - pb.min, pb.max - pa.min);
      if (o <= 0) return null;
      if (o < best - 1e-6) { best = o; n = { x: ax.x, y: ax.y }; owner = i < 2 ? 0 : 1; }
    }
    if ((B.x - A.x) * n.x + (B.y - A.y) * n.y < 0) { n.x = -n.x; n.y = -n.y; }
    // reference box R owns the axis, incident box I is the other one
    var R = owner === 0 ? A : B, I = owner === 0 ? B : A;
    var rn = owner === 0 ? n : { x: -n.x, y: -n.y };          // reference normal, pointing R → I
    // reference face: R's face whose normal is rn
    var rc = R.corners(), ic = I.corners();
    var refFace = bestFace(rc, R, rn, 1), incFace = bestFace(ic, I, rn, -1);
    var v1 = rc[refFace], v2 = rc[(refFace + 1) % 4];
    var tx = v2.x - v1.x, ty = v2.y - v1.y, tl = Math.hypot(tx, ty); tx /= tl; ty /= tl;
    var pts = [ic[incFace], ic[(incFace + 1) % 4]];
    pts = clip(pts, tx, ty, tx * v1.x + ty * v1.y);
    if (pts.length < 2) return null;
    pts = clip(pts, -tx, -ty, -(tx * v2.x + ty * v2.y));
    if (pts.length < 2) return null;
    var refC = rn.x * v1.x + rn.y * v1.y, out = [];
    for (var k = 0; k < pts.length; k++) {
      var d = refC - (rn.x * pts[k].x + rn.y * pts[k].y);   // penetration depth
      if (d >= 0) out.push({ x: pts[k].x, y: pts[k].y, d: d });
    }
    return out.length ? { n: n, pts: out } : null;
  }
  // face i goes corner i → i+1; dir=1 picks the face most aligned with nrm, -1 the most opposed
  function bestFace(cs, b, nrm, dir) {
    var bi = 0, bv = -Infinity;
    for (var i = 0; i < 4; i++) {
      var a = cs[i], c = cs[(i + 1) % 4];
      var mx = (a.x + c.x) / 2 - b.x, my = (a.y + c.y) / 2 - b.y, l = Math.hypot(mx, my);
      var v = dir * (mx * nrm.x + my * nrm.y) / l;
      if (v > bv) { bv = v; bi = i; }
    }
    return bi;
  }
  // keep points with dot(p, t) >= o
  function clip(ps, tx, ty, o) {
    var out = [], d0 = ps[0].x * tx + ps[0].y * ty - o, d1 = ps[1].x * tx + ps[1].y * ty - o;
    if (d0 >= 0) out.push(ps[0]);
    if (d1 >= 0) out.push(ps[1]);
    if (d0 * d1 < 0) {
      var f = d0 / (d0 - d1);
      out.push({ x: ps[0].x + (ps[1].x - ps[0].x) * f, y: ps[0].y + (ps[1].y - ps[0].y) * f });
    }
    return out;
  }

  var SLEEP_AFTER = 0.5, SLEEP_V = 6, SLEEP_W = 0.05, WAKE_V = 40;
  function asleep(b) { return b.sleep > SLEEP_AFTER; }
  function wake(b) { b.sleep = 0; }

  function World(o) {
    this.bodies = [];
    this.g = o.gravity; this.air = o.airFriction; this.up = o.upright;
    this.drag = null;  // { body, lx, ly, px, py, k }
    this.cache = {};   // warm starting: last step's impulses per body pair
  }
  World.prototype.step = function (dt) {
    var bs = this.bodies, i, j, b, damp = Math.pow(1 - this.air, dt * 60);
    for (i = 0; i < bs.length; i++) {
      b = bs[i]; if (!b.invM || asleep(b)) continue;
      b.vx = (b.vx + this.g.x * dt) * damp;
      b.vy = (b.vy + this.g.y * dt) * damp;
      b.w *= damp;
      if (this.up) b.w = b.w * (1 - 6 * dt) - Math.sin(b.a) * this.up * dt;
    }
    // contacts
    var cs = [], mans = [], cache = this.cache, next = {};
    for (i = 0; i < bs.length; i++) for (j = i + 1; j < bs.length; j++) {
      var A = bs[i], B = bs[j];
      if (!A.invM && !B.invM) continue;
      var sa = !A.invM || asleep(A), sb = !B.invM || asleep(B);
      if (sa && sb) continue;
      var m = collide(A, B);
      if (!m) continue;
      // a fast awake body hitting a sleeper wakes it
      if (A.invM && asleep(A) && Math.hypot(B.vx, B.vy) > WAKE_V) wake(A);
      if (B.invM && asleep(B) && Math.hypot(A.vx, A.vy) > WAKE_V) wake(B);
      mans.push({ A: A, B: B, n: m.n, d: m.pts.reduce(function (x, q) { return Math.max(x, q.d); }, 0) });
      var e = Math.max(A.e, B.e), mu = Math.sqrt(A.mu * B.mu);
      var key = i + "|" + j, old = cache[key], list = next[key] = [];
      for (var k = 0; k < m.pts.length; k++) {
        var p = m.pts[k], c = prep(A, B, m.n, p, dt, e, mu);
        // warm start: reuse the impulse of the matching contact from the previous step
        // (never for a bouncing contact: re-applying a bounce impulse would add energy)
        if (old && !c.bounce) for (var q = 0; q < old.length; q++) {
          if (Math.abs(old[q].x - p.x) < 3 && Math.abs(old[q].y - p.y) < 3) {
            c.Pn = old[q].Pn; c.Pt = old[q].Pt;
            applyImp(c, c.Pn * c.n.x - c.Pt * c.n.y, c.Pn * c.n.y + c.Pt * c.n.x);
            break;
          }
        }
        c.px = p.x; c.py = p.y;
        cs.push(c); list.push(c);
      }
    }
    var d = this.drag;
    if (d) for (i = 0; i < bs.length; i++) wake(bs[i]);   // dragging can pull support away
    if (d) solveDrag(d);
    for (var it = 0; it < 10; it++) {
      for (i = 0; i < cs.length; i++) solve(cs[i]);
    }
    for (var key2 in next) next[key2] = next[key2].map(function (c) { return { x: c.px, y: c.py, Pn: c.bounce ? 0 : c.Pn, Pt: c.bounce ? 0 : c.Pt }; });
    this.cache = next;
    for (i = 0; i < bs.length; i++) {
      b = bs[i]; if (!b.invM) continue;
      if (asleep(b)) { b.vx = b.vy = b.w = 0; continue; }
      // asleep after 0.5 s of either low speed or no real displacement (sub-pixel solver noise)
      if (b.sleep === 0) { b.sx = b.x; b.sy = b.y; b.sa = b.a; }
      var still = Math.hypot(b.vx, b.vy) < SLEEP_V && Math.abs(b.w) < SLEEP_W;
      var parked = Math.hypot(b.x - b.sx, b.y - b.sy) < 1.5 && Math.abs(b.a - b.sa) < 0.02;
      if (still || parked) b.sleep += dt; else b.sleep = 0;
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
    }
    // position correction: push overlapping pairs apart by 20 % of (depth − slop), mass-weighted
    for (i = 0; i < mans.length; i++) {
      var M = mans[i], corr = Math.max(0, M.d - 0.5) * 0.2;
      var ma = asleep(M.A) ? 0 : M.A.invM, mb = asleep(M.B) ? 0 : M.B.invM, sum = ma + mb;
      if (!corr || !sum) continue;
      M.A.x -= M.n.x * corr * ma / sum; M.A.y -= M.n.y * corr * ma / sum;
      M.B.x += M.n.x * corr * mb / sum; M.B.y += M.n.y * corr * mb / sum;
    }
  };

  function prep(A, B, n, p, dt, e, mu) {
    // a sleeping body acts as static ground for this step
    var mA = asleep(A) ? 0 : A.invM, iA = asleep(A) ? 0 : A.invI, mB = asleep(B) ? 0 : B.invM, iB = asleep(B) ? 0 : B.invI;
    var rax = p.x - A.x, ray = p.y - A.y, rbx = p.x - B.x, rby = p.y - B.y;
    var rnA = rax * n.y - ray * n.x, rnB = rbx * n.y - rby * n.x;
    var kn = mA + mB + iA * rnA * rnA + iB * rnB * rnB;
    var tx = -n.y, ty = n.x;
    var rtA = rax * ty - ray * tx, rtB = rbx * ty - rby * tx;
    var kt = mA + mB + iA * rtA * rtA + iB * rtB * rtB;
    var dvx = (B.vx - B.w * rby) - (A.vx - A.w * ray), dvy = (B.vy + B.w * rbx) - (A.vy + A.w * rax);
    var vn = dvx * n.x + dvy * n.y;
    // no Baumgarte bias: penetration is fixed by a separate position pass (adds no energy)
    var bias = 0;
    // Bounce is triggered by the bodies' LINEAR approach speed only (≥ 2 px/frame). Using the
    // full point velocity lets a chip rocking on two supports pump energy back in forever.
    var vlin = (B.vx - A.vx) * n.x + (B.vy - A.vy) * n.y;
    var bounce = vlin < -120;
    if (bounce) bias = -e * Math.max(vn, vlin);
    return { A: A, B: B, n: n, rax: rax, ray: ray, rbx: rbx, rby: rby, mA: mA, iA: iA, mB: mB, iB: iB, mn: 1 / kn, mt: 1 / kt, bias: bias, mu: mu, Pn: 0, Pt: 0, bounce: bounce };
  }
  function applyImp(c, px, py) {
    var A = c.A, B = c.B;
    A.vx -= px * c.mA; A.vy -= py * c.mA; A.w -= c.iA * (c.rax * py - c.ray * px);
    B.vx += px * c.mB; B.vy += py * c.mB; B.w += c.iB * (c.rbx * py - c.rby * px);
  }
  function solve(c) {
    var A = c.A, B = c.B, n = c.n;
    var dvx = (B.vx - B.w * c.rby) - (A.vx - A.w * c.ray), dvy = (B.vy + B.w * c.rbx) - (A.vy + A.w * c.rax);
    var vn = dvx * n.x + dvy * n.y;
    var dPn = c.mn * (-vn + c.bias), Pn0 = c.Pn;
    c.Pn = Math.max(Pn0 + dPn, 0); dPn = c.Pn - Pn0;
    applyImp(c, dPn * n.x, dPn * n.y);
    // friction
    dvx = (B.vx - B.w * c.rby) - (A.vx - A.w * c.ray); dvy = (B.vy + B.w * c.rbx) - (A.vy + A.w * c.rax);
    var tx = -n.y, ty = n.x, vt = dvx * tx + dvy * ty;
    var dPt = -c.mt * vt, max = c.mu * c.Pn, Pt0 = c.Pt;
    c.Pt = Math.max(-max, Math.min(max, Pt0 + dPt)); dPt = c.Pt - Pt0;
    applyImp(c, dPt * tx, dPt * ty);
  }
  // soft mouse spring (Matter MouseConstraint stiffness .2 ≈ closes 20 % of the gap per 60 Hz frame):
  // drive the grabbed point's velocity to gap·k·60 with one impulse per axis
  function solveDrag(d) {
    var b = d.body, c = Math.cos(b.a), s = Math.sin(b.a);
    var rx = d.lx * c - d.ly * s, ry = d.lx * s + d.ly * c;
    var ax = b.x + rx, ay = b.y + ry;
    var vx = b.vx - b.w * ry, vy = b.vy + b.w * rx;
    var tvx = (d.px - ax) * d.k * 60, tvy = (d.py - ay) * d.k * 60;
    var kx = b.invM + b.invI * ry * ry, ky = b.invM + b.invI * rx * rx;
    var jx = (tvx - vx) / kx * 0.5, jy = (tvy - vy) / ky * 0.5;   // 0.5 = a little give, like a spring
    b.vx += jx * b.invM; b.vy += jy * b.invM; b.w += b.invI * (rx * jy - ry * jx);
  }

  // =====================================================================
  function mount(root, options) {
    var o = {}, k;
    for (k in DEFAULTS) o[k] = DEFAULTS[k];
    for (k in options || {}) o[k] = options[k];

    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var mobile = window.matchMedia("(max-width: " + o.mobileBreakpoint + "px)").matches;
    var pile = root.querySelector("[data-cd-pile]");
    var chips = pile ? Array.prototype.slice.call(pile.querySelectorAll(".cd-chip")) : [];
    var chrome = root.querySelectorAll("[data-cd-chrome]");
    var words = root.querySelectorAll("[data-cd-words] .cd-word");
    var sub = root.querySelector("[data-cd-sub]");
    var cards = root.querySelectorAll("[data-cd-card]");

    var raf = 0, timers = [], overlay = null, layer = null, world = null, bodies = [], alive = true;
    var listeners = [];
    function on(t, ev, fn, opt) { t.addEventListener(ev, fn, opt); listeners.push([t, ev, fn, opt]); }

    root.classList.remove("cd--static", "cd--ready");

    if (reduced || mobile) {
      root.classList.add("cd--static", "cd--ready");
      return { destroy: function () { root.classList.remove("cd--static"); }, replay: function () {}, bodies: [] };
    }

    // ---------- hero intro state ----------
    var t0 = 0, preDone = !o.preloader, introStart = 0;
    function setIntro(t) {   // t in seconds since the intro started
      for (var i = 0; i < words.length; i++) {
        var p = ease.p3out(seg(t, i * 0.1, 1));
        words[i].style.transform = "translateY(" + (100 - p * 100) + "%)";
        words[i].style.opacity = p;
      }
      if (sub) { var ps = ease.p3out(seg(t, 0.4, 0.8)); sub.style.transform = "translateY(" + (20 - ps * 20) + "px)"; sub.style.opacity = ps; }
      for (var c = 0; c < cards.length; c++) {
        var pc = ease.p3out(seg(t, c * 0.12, 0.8));
        cards[c].style.transform = "translateY(" + (60 - pc * 60) + "px)"; cards[c].style.opacity = pc;
      }
      var pf = ease.p2out(seg(t, 0, 0.35));
      for (var h = 0; h < chrome.length; h++) chrome[h].style.opacity = pf;
      return t > 1.6;
    }

    // ---------- preloader ----------
    var falls = [];
    function buildPreloader() {
      overlay = document.createElement("div"); overlay.className = "cd-overlay";
      layer = document.createElement("div"); layer.className = "cd-fall";
      root.appendChild(overlay); root.appendChild(layer);
      chips.forEach(function (chip, i) {
        var g = chip.cloneNode(true);
        g.className = "cd-fall__chip";
        g.style.setProperty("--cd-chip-bg", getComputedStyle(chip).getPropertyValue("--cd-chip-bg"));
        var f = o.fall[i] || { x: 50, r0: 0, r1: 45 }, top = -150 - i * 80;
        g.style.left = f.x + "%"; g.style.top = top + "px";
        layer.appendChild(g);
        falls.push({ el: g, f: f, dist: window.innerHeight - top + 400 });
      });
    }
    function renderFall(t) {
      for (var i = 0; i < falls.length; i++) {
        var F = falls[i], p = ease.p1in(seg(t, i * o.fallStagger, o.fallDuration));
        F.el.style.transform = "translate3d(-50%," + (p * F.dist) + "px,0) rotate(" + (F.f.r0 + p * F.f.r1) + "deg)";
      }
      return t >= (falls.length - 1) * o.fallStagger + o.fallDuration;
    }

    // ---------- physics pile ----------
    var W = 0, H = 0, walls = [];
    function startPile() {
      W = pile.offsetWidth; H = pile.offsetHeight;
      world = new World(o);
      var t = 50;
      walls = [
        new Body(W / 2, H + t / 2, W * 3, t, 0, { isStatic: true, friction: 0.6 }),
        new Body(-t / 2, H / 2, t, H * 4, 0, { isStatic: true }),
        new Body(W + t / 2, H / 2, t, H * 4, 0, { isStatic: true })
      ];
      (o.dividers || []).forEach(function (d) {
        var dh = d.h * H, wall = new Body(d.x * W, H - dh / 2, d.w || 8, dh, 0, { isStatic: true, friction: 0.4 });
        wall.div = d; walls.push(wall);
      });
      walls.forEach(function (w) { world.bodies.push(w); });
      bodies = chips.map(function (el, i) {
        var w = el.offsetWidth, h = el.offsetHeight;
        var x = o.spawnX ? o.spawnX[i % o.spawnX.length] * W : o.spawnSpread == null
          ? Math.min(W - w / 2, Math.random() * (W * 0.5) + w / 1.75)
          : Math.max(w / 2, Math.min(W - w / 2, W / 2 + (Math.random() - 0.5) * W * o.spawnSpread));
        var y = -50 - Math.random() * 100 - i * 55;
        var b = new Body(x, y, w, h, (Math.random() - 0.5) * o.spawnAngle, { restitution: o.restitution, friction: o.friction });
        b.el = el; b.cw = w; b.ch = h;
        world.bodies.push(b);
        return b;
      });
      root.classList.add("cd--ready");
    }
    function renderPile() {
      for (var i = 0; i < bodies.length; i++) {
        var b = bodies[i];
        b.el.style.transform = "translate3d(" + (b.x - b.cw / 2) + "px," + (b.y - b.ch / 2) + "px,0) rotate(" + b.a + "rad)";
      }
    }

    // drag
    var pRect = null;
    function local(e) { return { x: e.clientX - pRect.left, y: e.clientY - pRect.top }; }
    on(pile, "pointerdown", function (e) {
      if (!world) return;
      pRect = pile.getBoundingClientRect();
      var p = local(e);
      for (var i = bodies.length - 1; i >= 0; i--) {
        var b = bodies[i];
        if (b.contains(p.x, p.y)) {
          var dx = p.x - b.x, dy = p.y - b.y, c = Math.cos(-b.a), s = Math.sin(-b.a);
          world.drag = { body: b, lx: dx * c - dy * s, ly: dx * s + dy * c, px: p.x, py: p.y, k: o.dragStiffness };
          pile.setPointerCapture(e.pointerId);
          b.el.classList.add("is-grabbed");
          e.preventDefault();
          break;
        }
      }
    });
    on(pile, "pointermove", function (e) {
      if (!world || !world.drag) return;
      var p = local(e); world.drag.px = p.x; world.drag.py = p.y;
    });
    function release() {
      if (world && world.drag) { world.drag.body.el.classList.remove("is-grabbed"); world.drag = null; }
    }
    on(pile, "pointerup", release);
    on(pile, "pointercancel", release);

    var rT = 0;
    on(window, "resize", function () {
      clearTimeout(rT);
      rT = setTimeout(function () {
        if (!world) return;
        W = pile.offsetWidth; H = pile.offsetHeight;
        walls[0].x = W / 2; walls[0].y = H + 25; walls[0].hw = W * 1.5;
        walls[2].x = W + 25;
        walls.forEach(function (w) { if (w.div) { w.x = w.div.x * W; w.hh = w.div.h * H / 2; w.y = H - w.hh; } });
        bodies.forEach(function (b) { b.x = Math.min(Math.max(b.x, b.cw / 2), W - b.cw / 2); });
      }, 100);
    });

    // ---------- main loop ----------
    var last = 0, acc = 0, STEP = 1 / 120, introDone = false;
    function frame(now) {
      if (!alive) return;
      if (!t0) { t0 = now; last = now; }
      var t = (now - t0) / 1000;

      if (!preDone) {
        if (renderFall(t)) {
          preDone = true; introStart = t;
          overlay.remove(); layer.remove(); overlay = layer = null;
        }
      }
      if (preDone && !introDone) introDone = setIntro(t - introStart);

      if (!world && now - t0 >= o.pileDelay) startPile();
      if (world) {
        acc += Math.min(now - last, 32) / 1000;
        while (acc >= STEP) { world.step(STEP); acc -= STEP; }
        renderPile();
      }
      last = now;
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (o.preloader) { buildPreloader(); renderFall(0); }
      setIntro(0);
      if (!o.preloader) introStart = 0;
      raf = requestAnimationFrame(frame);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (alive) start(); });
    else start();

    function cleanup() {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout); clearTimeout(rT);
      if (overlay) overlay.remove(); if (layer) layer.remove();
      overlay = layer = null; falls = []; world = null; bodies = [];
    }

    return {
      destroy: function () {
        alive = false; cleanup();
        listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
      },
      replay: function () {
        cleanup(); t0 = 0; preDone = !o.preloader; introDone = false;
        chips.forEach(function (c) { c.style.transform = ""; });
        root.classList.remove("cd--ready");
        start();
      },
      get bodies() { return bodies; },
      get world() { return world; }
    };
  }

  window.ChipDrop = { mount: mount, engine: { Body: Body, World: World, collide: collide } };
})();
