/*
 * Hop Block — a big black block sits next to a giant wordmark. On load it spins in the middle of the screen,
 * flies to the bottom-left while it doubles in size, and the letters jump up beside it. On scroll the letters
 * fall off one by one (right to left), a row of giant words slides in from the right at scroll speed, and the
 * block hops over the first word (quarter turn up, glide, quarter turn down), gets shoved back to its place by
 * the next word, which then throws its letters up into the air. A black bar sweeps out of the block and back,
 * then the whole thing happens again with a longer hop.
 * Source: grids.obys.agency (Readymag scroll + load animations), rebuilt without libraries.
 *
 * All geometry is in DESIGN UNITS of the original 1024-wide Readymag page; 1 unit = stage width / 1024 px.
 * Scroll distance is measured in the same units: d = (scrollY − sectionTop) / unit.
 *
 * Measured from the Readymag widget data (and checked against the live DOM at 1440 × 820):
 *   block 191 × 191 at left 32, bottom 20 (= baseline of the 264px wordmark; cap height ≈ block height)
 *   wordmark letters fall: start d = 10 + 80·k (k = 0 for the LAST letter), path (−40, +300), rotate −7°,
 *     length √(40² + 300²) = 302.6, ease-in
 *   hop 1 at d = 1174: (0,0) → (70, −241) rot +90 ease-out [251] → (202, −241) linear [132]
 *     → (302, 0) rot +90 ease-in [261] → pushed back to 0 by the next word at 1:1 [302]
 *   hop 2, 1730 after the push ends: rise 50, glide 332, land 502 (same lift and turns)
 *   words move 1:1 with scroll; the pushing word stops when the block is home, then its letters are flung
 *     by (+812 + 101·i, −380) with a 360° turn, ease-out, over length / speed (speeds .4 .5 .4 .26)
 *   black bar 961 wide sweeps out from behind the block 56 before the first push ends (992 units, 1:1) and
 *     back the same way
 *   load: block 95 → 191 (scale .497 → 1): rot 0 → 180 (0–1.2 s), → 360 (1.6–2.8 s), flies (−384.5, +162)
 *     and → 540 (3.2–4.4 s), all CSS ease-out; letters rise 224 with −7° → 0° at 3.8 + .1·i s, .6 s ease-out;
 *     the header rule draws in three pulses (25 %, 64 %, 100 %) in time with a 00 / 20 / 70 / 100 counter.
 *
 * HopBlock.mount(root, options) → { destroy, seek(d), timeline, setGrid(on), setCrazy(on) }
 */
(function (global) {
  "use strict";

  /* ---------------- easing: CSS keywords, solved by bisection (robust for x1 = 0) ---------------- */
  function bezier(x1, y1, x2, y2) {
    function cx(u) { return 3 * x1 * u * (1 - u) * (1 - u) + 3 * x2 * u * u * (1 - u) + u * u * u; }
    function cy(u) { return 3 * y1 * u * (1 - u) * (1 - u) + 3 * y2 * u * u * (1 - u) + u * u * u; }
    return function (t) {
      if (t <= 0) return 0;
      if (t >= 1) return 1;
      var lo = 0, hi = 1, u = t;
      for (var i = 0; i < 22; i++) { u = (lo + hi) / 2; if (cx(u) < t) lo = u; else hi = u; }
      return cy(u);
    };
  }
  var EASE = { "in": bezier(0.42, 0, 1, 1), out: bezier(0, 0, 0.58, 1), both: bezier(0.42, 0, 0.58, 1), linear: function (t) { return t; } };
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(t, a, len) { return clamp01((t - a) / len); }

  var DEFAULTS = {
    unit: 1024,            // design width; 1 design unit = stage width / unit
    unitNarrow: 640,       // design width on a stage narrower than `narrow` px (phones: a bigger block and row)
    narrow: 700,
    size: 191,             // block size
    margin: 32,            // block left
    base: 20,              // baseline above the stage bottom (anchor "bottom") or below the stage top (anchor "top")
    gap: 22.5,             // block → wordmark
    anchor: "bottom",
    lift: 241,             // hop height
    lead: 45,              // the hop starts when the word is this far from the block
    smooth: 0.2,           // scroll lerp per 60 Hz frame (1 = none)
    fall: { dx: -40, dy: 300, rot: -7, start: 10, stagger: 80 },
    hops: [
      { at: 1174, rise: 70, glide: 202, land: 302, rotUp: 90, rotDown: 90 },
      { gap: 1730, rise: 50, glide: 332, land: 502, rotUp: 90, rotDown: 90 }
    ],
    fling: { dx: 812, step: 101, dy: -380, rot: 360, speeds: [0.4, 0.5, 0.4, 0.26], fade: false },
    sweep: { after: -56, len: 992, hold: 10 },
    tail: 700,
    intro: {
      rot: [180, 360, 540],          // the block's turn at the end of each of the three pulses
      scale0: 95 / 191,
      from: null,                    // [dx, dy] start offset of the block centre; default = screen centre, 162 higher
      letterRise: 224, letterRot: -7, letterAt: 3.8, letterStagger: 0.1, letterDur: 0.6,
      counts: [[0, "00"], [0.7, "20"], [2.5, "70"], [3.4, "100"]],
      progress: [[0, 1.2, 0.253], [1.6, 2.8, 0.639], [3.2, 4.4, 1]],
      textAt: 4.0, textDur: 1.2, coverAt: 4.2, coverDur: 2.6
    },
    capRatio: 0,           // cap height / font size of the wordmark; 0 = measure it
    onFrame: null          // function (d, timeline, state) after every render
  };

  function merge(a, b) {
    var o = {};
    for (var k in a) o[k] = a[k];
    for (var j in b) {
      if (b[j] && typeof b[j] === "object" && !Array.isArray(b[j]) && a[j] && typeof a[j] === "object" && !Array.isArray(a[j])) o[j] = merge(a[j], b[j]);
      else if (b[j] !== undefined) o[j] = b[j];
    }
    return o;
  }

  // wrap every character of a text element in a span (spaces stay as text)
  function split(el, attr) {
    if (el.querySelector("[" + attr + "]")) return [].slice.call(el.querySelectorAll("[" + attr + "]"));
    var text = el.textContent, out = [];
    el.textContent = "";
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (ch === " ") { el.appendChild(document.createTextNode(" ")); continue; }
      var s = document.createElement("span");
      s.setAttribute(attr, "");
      s.textContent = ch;
      el.appendChild(s);
      out.push(s);
    }
    return out;
  }

  function mount(root, options) {
    var o = merge(DEFAULTS, options || {});
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var smooth = reduced ? 1 : o.smooth;
    var $ = function (s) { return root.querySelector(s); };
    var $$ = function (s) { return [].slice.call(root.querySelectorAll(s)); };

    var stage = $("[data-hb-stage]") || root;
    var block = $("[data-hb-block]");
    var markEl = $("[data-hb-mark]");
    var marks = markEl ? split(markEl, "data-hb-char") : [];
    var items = $$("[data-hb-item]").map(function (el) {
      var role = el.getAttribute("data-hb-item");
      var stay = el.hasAttribute("data-hb-stay");
      var parts = (role === "push" && !stay) ? split(el, "data-hb-part") : [];   // custom markup: mark the parts yourself
      return { el: el, role: role, stay: stay, parts: parts, X: 0, w: 0 };
    });
    var sweep = $("[data-hb-sweep]");
    var drifts = $$("[data-hb-drift]").map(function (el) {
      return { el: el, rate: parseFloat(el.getAttribute("data-hb-drift")) || 1, delay: parseFloat(el.getAttribute("data-hb-delay") || "10") };
    });
    var loader = $("[data-hb-loader]"), count = $("[data-hb-count]");
    var progress = $("[data-hb-progress]");
    var ins = $$("[data-hb-in]");
    var cover = $("[data-hb-cover]");
    var textEls = [markEl].concat(items.map(function (it) { return it.el; })).filter(function (el) { return el && !el.hasAttribute("data-hb-box"); });

    var u = 1, W = o.unit, vh = 0, top = 0, tl = null, cap = o.capRatio;
    var d = 0, dTarget = 0, t0 = performance.now(), introDone = reduced, dirty = true, raf = 0, last = t0;

    /* ---------------- toggles (Grid / Crazy mode): instant, like the original click animations ---------------- */
    function setFlag(name, on) {
      root.classList.toggle("hb--" + name, !!on);
      $$('[data-hb-toggle="' + name + '"]').forEach(function (b) { b.setAttribute("aria-checked", on ? "true" : "false"); });
    }
    function onToggle(e) {
      var b = e.target.closest && e.target.closest("[data-hb-toggle]");
      if (!b || !root.contains(b)) return;
      var name = b.getAttribute("data-hb-toggle");
      setFlag(name, !root.classList.contains("hb--" + name));
    }
    root.addEventListener("click", onToggle);

    /* ---------------- measure: layout reads only here ---------------- */
    function measureCap() {
      if (o.capRatio || !markEl) return o.capRatio || 0.72;
      var cs = getComputedStyle(markEl), c = document.createElement("canvas").getContext("2d");
      c.font = cs.fontStyle + " " + cs.fontWeight + " 200px " + cs.fontFamily;
      var m = c.measureText("H");
      return m.actualBoundingBoxAscent ? m.actualBoundingBoxAscent / 200 : 0.72;
    }

    function measure() {
      var w = stage.clientWidth || root.clientWidth;
      W = w < o.narrow ? o.unitNarrow : o.unit;
      u = w / W;
      vh = global.innerHeight;
      root.style.setProperty("--hb-u", u + "px");
      cap = measureCap();
      var fs = o.size * u / cap;
      root.style.setProperty("--hb-fs", fs + "px");
      // a wide wordmark is shrunk to the room between the block and the right margin (cap height < block)
      if (markEl) {
        var room = (W - o.margin - (o.margin + o.size + o.gap)) * u, mw = markEl.offsetWidth;
        if (mw > room) root.style.setProperty("--hb-fs", (fs * room / mw) + "px");
      }

      // baseline: a zero-height inline-block sits on the baseline; for anchor "bottom" every text element is
      // moved so that its baseline is the row line (boxes [data-hb-box] sit on it with their bottom edge)
      textEls.forEach(function (el) {
        el.style.bottom = "";
        if (o.anchor !== "bottom") return;
        var mk = document.createElement("i");
        mk.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
        el.appendChild(mk);
        var below = el.offsetHeight - mk.offsetTop;
        el.removeChild(mk);
        el.style.bottom = (-below) + "px";
      });

      items.forEach(function (it) { it.w = it.el.offsetWidth / u; });
      var r = root.getBoundingClientRect();
      top = r.top + global.scrollY;

      tl = build();
      root.style.height = (tl.total * u + vh) + "px";
      dirty = true;
    }

    /* ---------------- timeline: a pure function of the item widths ---------------- */
    function build() {
      var L0 = o.margin, R0 = o.margin + o.size, cycles = [], hopP, prevEnd = 0, rot = 0, k = 0;
      for (var i = 0; i < items.length; i++) {
        if (items[i].role !== "hop") continue;
        var hopIt = items[i], pushIt = null;
        for (var j = i + 1; j < items.length; j++) if (items[j].role === "push") { pushIt = items[j]; break; }
        hopP = o.hops[Math.min(k, o.hops.length - 1)];
        var start = k === 0 ? (hopP.at != null ? hopP.at : 1174) : prevEnd + (hopP.gap != null ? hopP.gap : 1730);
        var A = Math.hypot(hopP.rise, o.lift), B = hopP.glide - hopP.rise, C = Math.hypot(hopP.land - hopP.glide, o.lift);
        hopIt.X = R0 + o.lead + start;
        // clearance: halfway down the landing, the word must have passed the block's left edge
        var check = start + A + B + 0.5 * C;
        var need = hopIt.X + hopIt.w - check - (L0 + hopP.glide + 0.2 * (hopP.land - hopP.glide) - 8);
        if (need > 0) B += need;
        var landEnd = start + A + B + C;
        var c = { hop: hopIt, push: pushIt, start: start, A: A, B: B, C: C, landEnd: landEnd, pushEnd: landEnd, r0: rot, p: hopP };
        if (pushIt) {
          pushIt.X = R0 + hopP.land + landEnd;
          c.pushEnd = landEnd + hopP.land;
          pushIt.flingLen = pushIt.parts.map(function (_, n) {
            return Math.hypot(o.fling.dx + n * o.fling.step, o.fling.dy) / o.fling.speeds[n % o.fling.speeds.length];
          });
        }
        rot += hopP.rotUp + hopP.rotDown;
        prevEnd = c.pushEnd;
        cycles.push(c);
        k++;
      }
      // words that are neither hop nor push ride along after the last one
      var tailX = cycles.length ? cycles[cycles.length - 1].pushEnd : 600;
      items.forEach(function (it) { if (it.role !== "hop" && it.role !== "push") { it.X = R0 + o.lead + tailX + 200; tailX += it.w + 200; } });
      var sweepAt = cycles.length && cycles[0].push ? cycles[0].pushEnd + o.sweep.after : -1;
      var total = (cycles.length ? cycles[cycles.length - 1].pushEnd : 1200) + o.tail;
      return { cycles: cycles, sweepAt: sweepAt, total: total, R0: R0 };
    }

    /* ---------------- state at scroll distance d ---------------- */
    function blockAt(dd) {
      var x = 0, y = 0, r = 0, phase = "rest", ci = -1;
      for (var i = 0; i < tl.cycles.length; i++) {
        var c = tl.cycles[i], p = c.p;
        if (dd <= c.start) { r = c.r0; break; }
        var q = dd - c.start, e;
        ci = i;
        if (q < c.A) { e = EASE.out(q / c.A); x = p.rise * e; y = -o.lift * e; r = c.r0 + p.rotUp * e; phase = "up"; break; }
        q -= c.A;
        if (q < c.B) { x = p.rise + (p.glide - p.rise) * (q / c.B); y = -o.lift; r = c.r0 + p.rotUp; phase = "glide"; break; }
        q -= c.B;
        if (q < c.C) { e = EASE["in"](q / c.C); x = p.glide + (p.land - p.glide) * e; y = -o.lift * (1 - e); r = c.r0 + p.rotUp + p.rotDown * e; phase = "down"; break; }
        r = c.r0 + p.rotUp + p.rotDown;
        if (c.push && dd < c.pushEnd) { x = p.land - (dd - c.landEnd); phase = "pushed"; break; }   // the word's front edge
        x = 0; y = 0; phase = "home";
      }
      return { x: x, y: y, r: r, phase: phase, cycle: ci };
    }

    /* ---------------- intro (seconds since mount) ---------------- */
    function introBlock(t) {
      var I = o.intro, r, f, s, e;
      if (t >= 4.4) return null;
      var from = I.from || [W / 2 - (o.margin + o.size / 2), -162 * (o.size / 191)];
      if (t < 1.6) { r = I.rot[0] * EASE.out(seg(t, 0, 1.2)); f = 1; s = I.scale0; }
      else if (t < 3.2) { r = I.rot[0] + (I.rot[1] - I.rot[0]) * EASE.out(seg(t, 1.6, 1.2)); f = 1; s = I.scale0; }
      else { e = EASE.out(seg(t, 3.2, 1.2)); r = I.rot[1] + (I.rot[2] - I.rot[1]) * e; f = 1 - e; s = I.scale0 + (1 - I.scale0) * e; }
      return { x: from[0] * f, y: from[1] * f, r: r, s: s };
    }

    /* ---------------- render: writes only ---------------- */
    function render(t) {
      var I = o.intro, k = u, i, e;
      var b = blockAt(d), ib = introDone ? null : introBlock(t);
      var bx = b.x, by = b.y, br = b.r, bs = 1;
      if (ib) { bx += ib.x; by += ib.y; br += ib.r; bs = ib.s; }
      if (block) block.style.transform = "translate3d(" + (bx * k) + "px," + (by * k) + "px,0) rotate(" + br + "deg) scale(" + bs + ")";

      // wordmark: rise on load, fall on scroll (last letter first)
      var n = marks.length, F = o.fall, flen = Math.hypot(F.dx, F.dy);
      for (i = 0; i < n; i++) {
        var fe = EASE["in"](seg(d, F.start + (n - 1 - i) * F.stagger, flen));
        var rise = 0, rr = 0;
        if (!introDone) {
          var re = EASE.out(seg(t, I.letterAt + I.letterStagger * i, I.letterDur));
          rise = I.letterRise * (1 - re); rr = I.letterRot * (1 - re);
        }
        marks[i].style.transform = "translate3d(" + (F.dx * fe * k) + "px," + ((F.dy * fe + rise) * k) + "px,0) rotate(" + (F.rot * fe + rr) + "deg)";
      }

      // word row
      items.forEach(function (it) {
        var x = it.X - d, c = null;
        if (it.role === "push") {
          for (var ci = 0; ci < tl.cycles.length; ci++) if (tl.cycles[ci].push === it) c = tl.cycles[ci];
          if (c) x = it.X - Math.min(d, c.pushEnd);
        }
        it.el.style.transform = "translate3d(" + (x * k) + "px,0,0)";
        if (c && it.parts.length) {
          var q = d - c.pushEnd;
          it.parts.forEach(function (pt, n2) {
            var fe2 = EASE.out(seg(q, 0, it.flingLen[n2]));
            pt.style.transform = fe2 > 0 ? "translate3d(" + ((o.fling.dx + n2 * o.fling.step) * fe2 * k) + "px," + (o.fling.dy * fe2 * k) + "px,0) rotate(" + (o.fling.rot * fe2) + "deg)" : "";
            if (o.fling.fade) pt.style.opacity = String(1 - fe2);
          });
        }
      });

      // sweep bar: out of the block and back
      if (sweep && tl.sweepAt >= 0) {
        var S = o.sweep, ein = seg(d, tl.sweepAt, S.len), out = Math.max(0, d - (tl.sweepAt + S.len + S.hold));
        var off = -(S.len + 40) * (1 - ein) - Math.min(out, S.len + 40);   // +40: fully out of sight at rest
        sweep.style.transform = "translate3d(" + (off * k) + "px,0,0)";
      }

      drifts.forEach(function (dr) { dr.el.style.transform = "translate3d(" + (-Math.max(0, d - dr.delay) * dr.rate * k) + "px,0,0)"; });

      // load chrome
      var tt = introDone ? 1e9 : t;
      if (count) {
        var label = I.counts[0][1];
        for (i = 0; i < I.counts.length; i++) if (tt >= I.counts[i][0]) label = I.counts[i][1];
        if (count.textContent !== label) count.textContent = label;
      }
      if (loader) loader.style.opacity = String(1 - seg(tt, I.letterAt, 0.2));
      if (progress) {
        var pv = 0;
        for (i = 0; i < I.progress.length; i++) {
          var P = I.progress[i], from = i ? I.progress[i - 1][2] : 0;
          if (tt >= P[0]) pv = from + (P[2] - from) * EASE.out(seg(tt, P[0], P[1] - P[0]));
        }
        progress.style.transform = "scaleX(" + pv + ")";
      }
      e = EASE.out(seg(tt, I.textAt, I.textDur));
      ins.forEach(function (el) { el.style.transform = e >= 1 ? "" : "translate3d(0," + ((1 - e) * 110) + "%,0)"; });
      if (cover) cover.style.transform = "translate3d(0," + (-EASE.out(seg(tt, I.coverAt, I.coverDur)) * 101) + "%,0)";

      if (o.onFrame) o.onFrame(d, tl, b);
    }

    function frame(now) {
      raf = global.requestAnimationFrame(frame);
      var dt = Math.min(64, now - last); last = now;
      dTarget = Math.max(0, Math.min(tl.total, (global.scrollY - top) / u));
      var prev = d;
      d += (dTarget - d) * (1 - Math.pow(1 - smooth, dt / 16.7));
      if (Math.abs(dTarget - d) < 0.05) d = dTarget;
      var t = (now - t0) / 1000;
      var introActive = !introDone;
      if (introActive && t > I_END) introDone = true;
      if (!dirty && !introActive && d === prev) return;     // idle
      dirty = false;
      render(t);
    }
    var I_END = Math.max(o.intro.coverAt + o.intro.coverDur, o.intro.letterAt + o.intro.letterStagger * marks.length + o.intro.letterDur, 4.5);

    function onResize() { measure(); }
    var ro = global.ResizeObserver ? new ResizeObserver(onResize) : null;
    if (ro) ro.observe(stage); else global.addEventListener("resize", onResize);
    global.addEventListener("resize", onResize);

    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (raf) measure(); });
    d = dTarget = Math.max(0, Math.min(tl.total, (global.scrollY - top) / u));
    render(0);
    raf = global.requestAnimationFrame(frame);

    return {
      destroy: function () {
        global.cancelAnimationFrame(raf); raf = 0;
        if (ro) ro.disconnect();
        global.removeEventListener("resize", onResize);
        root.removeEventListener("click", onToggle);
        root.style.height = "";
      },
      seek: function (dd) { introDone = true; global.scrollTo(0, top + dd * u); d = dTarget = dd; dirty = true; render(1e9); },
      get timeline() { return tl; },
      get d() { return d; },
      setGrid: function (on) { setFlag("grid", on); },
      setCrazy: function (on) { setFlag("crazy", on); }
    };
  }

  global.HopBlock = { mount: mount, ease: EASE };
})(window);
