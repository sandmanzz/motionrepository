/*
 * BRACKET SCROLL
 * Endless vertical column of project images. The wheel pushes a scroll target, the column
 * chases it with an exponential lerp, and once it has (almost) arrived the target snaps to the
 * centre of the nearest image, which then glides into a fixed pair of brackets.
 * The centred image turns from grey to colour; a looping title list and a meta row follow it.
 *
 * Constants are copied from obys.agency (work page, "Vertical" view):
 *   scroll lerp 0.09, snap lerp 0.07, colour/opacity lerp 0.09 (all as 1 - exp(-k * dt/16.67)),
 *   snap kicks in when |cur - target| < 3px, inactive images: grayscale 1 + opacity 0.7,
 *   inner parallax py = -0.05 * clamp((cy - H/2) / (H/2 + h/2)), list lines at opacity 0.21.
 *
 * API: BracketScroll.mount(root, { items, onSelect }) -> { destroy, go, next, prev, seek, state }
 */
(function (global) {
  "use strict";

  var BRACKET_PATH = "M58 0V8C28 14 12 38 12 65S28 116 58 122V130C24 126 0 98 0 65S24 4 58 0Z";

  // width in units (1u = 1/144 vw) + aspect ratio (w/h), cycled like the source's pattern
  var SHAPES = [[13.2, 1], [17.5, 0.8], [18.4, 1], [13.2, 0.67], [19.6, 1.5]];

  function mod(a, n) { return ((a % n) + n) % n; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(k, dt) { return 1 - Math.exp(-k * dt / 16.67); }

  function el(tag, cls, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }

  function bracket(side, parent) {
    var wrap = el("div", "bs__br bs__br--" + side, parent);
    var flip = side === "r" ? ' transform="matrix(-1 0 0 1 58 0)"' : "";
    wrap.innerHTML = '<svg viewBox="0 0 58 130" preserveAspectRatio="none" aria-hidden="true">' +
      '<path fill="currentColor" d="' + BRACKET_PATH + '"' + flip + "/></svg>";
    return wrap;
  }

  function mount(root, options) {
    var o = Object.assign({
      items: [],          // [{ src, title, category, service, alt }]
      gapUnits: 0.5,      // gap between images (units)
      scrollLerp: 0.09,
      snapLerp: 0.07,
      fadeLerp: 0.09,
      snapAt: 3,          // px from target before snapping
      dimOpacity: 0.7,
      parallax: 0.05,
      wheelFactor: 1,
      startIndex: null,   // default: middle of the list (like the source)
      intro: true,
      onSelect: null      // called with (item, index) when the centred image is clicked
    }, options);

    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var items = o.items;
    var N = items.length;
    if (!N) return { destroy: function () {} };

    root.classList.add("bs");
    root.innerHTML = "";

    // ---------- DOM ----------
    var col = el("div", "bs__col", root);
    var brackets = el("div", "bs__brackets", root);
    bracket("l", brackets); bracket("r", brackets);

    var titlesBox = el("div", "bs__titles", root);
    var titles = items.map(function (it, i) {
      var b = el("button", "bs__title", titlesBox);
      b.type = "button";
      b.textContent = it.title;
      b.dataset.i = i;
      return b;
    });

    var meta = el("div", "bs__meta", root);
    var rows = items.map(function (it, i) {
      var r = el("div", "bs__row", meta);
      [it.title, it.category || "", it.service || "", String(i + 1).padStart(2, "0")].forEach(function (t, k) {
        var s = el("span", "bs__r" + k, r);
        s.textContent = t;
      });
      return r;
    });

    var modes = el("div", "bs__modes", root);
    ["Vertical", "Horizontal", "Grid"].forEach(function (m, k) {
      var b = el("button", "bs__mode" + (k === 0 ? " is-on" : ""), modes);
      b.type = "button";
      b.textContent = m;
      if (k) b.disabled = true;
      if (k < 2) modes.appendChild(document.createTextNode(", "));
    });

    // image nodes are built in measure(): the list is repeated until one loop is taller than the screen
    var nodes = [];      // { el, img, data, idx, y, w, h, bw, op, lastT, lastI, lastF }
    var unit = 10, H = 0, loop = 0;

    function buildNodes(copies) {
      if (nodes.length === copies * N) return;
      col.innerHTML = "";
      nodes = [];
      for (var c = 0; c < copies; c++) {
        for (var i = 0; i < N; i++) {
          var a = el("a", "bs__item", col);
          a.href = items[i].href || "#";
          a.setAttribute("aria-label", items[i].title);
          if (c) a.setAttribute("tabindex", "-1");
          var img = el("img", "", a);
          img.src = items[i].src;
          img.alt = items[i].alt || "";
          img.decoding = "async";
          img.draggable = false;
          nodes.push({ el: a, img: img, idx: i, y: 0, w: 0, h: 0, bw: 1, op: o.dimOpacity, lastT: "", lastI: "", lastF: "" });
        }
      }
    }

    // ---------- state ----------
    var cur = 0, tar = 0;
    var scrolling = false, snapped = true;
    var active = -1, activeNode = -1;
    var raf = 0, last = 0, dirty = true;

    function measure() {
      var W = root.clientWidth;
      H = root.clientHeight;
      unit = W >= 1024 ? W / 144 : W / 64;
      var gap = o.gapUnits * unit;
      // one pass to know the height of a single set
      var setH = 0, maxH = 0, k;
      for (k = 0; k < N; k++) {
        var s = SHAPES[k % SHAPES.length];
        var hh = s[0] * unit / s[1];
        setH += hh + gap;
        if (hh > maxH) maxH = hh;
      }
      // source rule: loop >= H + 2 * tallest + 100, so a wrapping image is always off-screen
      var copies = Math.max(1, Math.ceil((H + 2 * maxH + 100) / setH));
      buildNodes(copies);
      var y = 0;
      for (k = 0; k < nodes.length; k++) {
        var n = nodes[k], sh = SHAPES[n.idx % SHAPES.length];
        n.w = sh[0] * unit; n.h = n.w / sh[1];
        n.y = y;                        // top of the item along the strip
        n.c = y + n.h / 2;              // centre along the strip
        y += n.h + gap;
        n.el.style.width = n.w + "px";
        n.el.style.height = n.h + "px";
        n.el.style.marginLeft = (-n.w / 2) + "px";
        n.lastT = "";
      }
      loop = y;
      measureTitles();
      dirty = true;
    }

    var lineH = 13.2, titlesH = 0;
    function measureTitles() {
      lineH = titles[0].offsetHeight || 13;
      titlesH = titlesBox.clientHeight;
    }

    // distance (px) of a node's centre from the viewport centre, wrapped into [-loop/2, loop/2)
    function offset(n, scroll) {
      return mod(n.c - scroll + loop / 2, loop) - loop / 2;
    }

    function closest(scroll) {
      var best = 0, bd = Infinity;
      for (var k = 0; k < nodes.length; k++) {
        var d = Math.abs(offset(nodes[k], scroll));
        if (d < bd) { bd = d; best = k; }
      }
      return best;
    }

    // ---------- render (writes only) ----------
    function render(dt) {
      var still = true;
      var cn = closest(cur);
      if (cn !== activeNode) { activeNode = cn; setActive(nodes[cn].idx); }

      var fk = reduced ? 1 : ease(o.fadeLerp, dt);
      for (var k = 0; k < nodes.length; k++) {
        var n = nodes[k];
        var d = offset(n, cur);
        var top = H / 2 + d - n.h / 2;
        // colour + opacity chase their targets
        var on = k === cn;
        var tb = on ? 0 : 1, to = on ? 1 : o.dimOpacity;
        n.bw = Math.abs(n.bw - tb) < 0.005 ? tb : n.bw + (tb - n.bw) * fk;
        n.op = Math.abs(n.op - to) < 0.005 ? to : n.op + (to - n.op) * fk;
        if (n.bw !== tb || n.op !== to) still = false;

        if (top > H + 40 || top + n.h < -40) {
          if (n.lastT !== "off") { n.el.style.visibility = "hidden"; n.lastT = "off"; }
          continue;
        }
        var t = "translate3d(0," + top.toFixed(2) + "px,0)";
        if (t !== n.lastT) {
          if (n.lastT === "off" || n.lastT === "") n.el.style.visibility = "";
          n.el.style.transform = t; n.lastT = t;
        }
        // inner parallax: py = -0.05 * clamp(d / (H/2 + h/2)), fits the 10% overscan of scale(1.1)
        var py = -o.parallax * clamp(d / (H / 2 + n.h / 2), -1, 1) * n.h;
        var it = "translate3d(0," + py.toFixed(2) + "px,0) scale(1.1)";
        if (it !== n.lastI) { n.img.style.transform = it; n.lastI = it; }
        var f = "grayscale(" + n.bw.toFixed(3) + ")";
        if (f !== n.lastF) { n.el.style.filter = f; n.el.style.opacity = n.op.toFixed(3); n.lastF = f; }
      }

      // title list: the active line sits in the middle, the others wrap around it
      var LL = N * lineH;
      for (var i = 0; i < N; i++) {
        var oy = mod((i - active) * lineH + LL / 2, LL) - LL / 2;
        titles[i].style.transform = "translate3d(0," + (titlesH / 2 + oy - lineH / 2).toFixed(2) + "px,0)";
      }
      return still;
    }

    function setActive(i) {
      if (i === active) return;
      if (active >= 0) { titles[active].classList.remove("is-on"); rows[active].classList.remove("is-on"); }
      active = i;
      titles[i].classList.add("is-on");
      rows[i].classList.add("is-on");
    }

    // ---------- loop ----------
    function frame(now) {
      raf = 0;
      var dt = last ? Math.min(now - last, 64) : 16.67;
      last = now;

      // arrived (almost) -> snap target to the nearest image centre
      if (!snapped && scrolling && Math.abs(cur - tar) < o.snapAt && !dragging) {
        var cn = closest(cur);
        tar = cur + offset(nodes[cn], cur);
        snapped = true; scrolling = false;
      }
      var moving = Math.abs(cur - tar) > 0.5;
      if (moving && !reduced) cur += (tar - cur) * ease(snapped ? o.snapLerp : o.scrollLerp, dt);
      else cur = tar;

      var still = render(dt);
      if (moving || !still || scrolling || dirty) { dirty = false; kick(); }
      else last = 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }

    function push(delta) {
      tar += delta;
      scrolling = true; snapped = false;
      if (reduced) { cur = tar; }
      kick();
    }

    // ---------- input ----------
    function onWheel(e) {
      e.preventDefault();
      var dy = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (e.deltaMode === 1) dy *= 33; else if (e.deltaMode === 2) dy *= H;
      push(dy * o.wheelFactor);
    }

    var dragging = false, dragY = 0, dragMoved = 0;
    function onDown(e) {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true; dragY = e.clientY; dragMoved = 0;
    }
    function onMove(e) {
      if (!dragging) return;
      var dy = dragY - e.clientY;
      dragY = e.clientY;
      dragMoved += Math.abs(dy);
      if (dragMoved > 4) push(dy * (e.pointerType === "touch" ? 1.5 : 1));
    }
    function onUp() { if (dragging) { dragging = false; kick(); } }

    function onClick(e) {
      var a = e.target.closest(".bs__item");
      if (a) {
        e.preventDefault();
        if (dragMoved > 4) return;
        var k = nodes.findIndex(function (n) { return n.el === a; });
        if (k < 0) return;
        if (k === activeNode && Math.abs(cur - tar) < 2) { if (o.onSelect) o.onSelect(items[nodes[k].idx], nodes[k].idx); }
        else goNode(k);
        return;
      }
      var t = e.target.closest(".bs__title");
      if (t) go(+t.dataset.i);
    }

    function onKey(e) {
      if (e.key === "ArrowDown" || e.key === "PageDown") { e.preventDefault(); next(); }
      else if (e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); prev(); }
    }

    // ---------- API ----------
    function goNode(k) {
      tar = cur + offset(nodes[k], cur);
      snapped = true; scrolling = false;
      if (reduced) cur = tar;
      kick();
    }
    // nearest copy of project i
    function go(i) {
      i = mod(i, N);
      var best = -1, bd = Infinity;
      for (var k = 0; k < nodes.length; k++) {
        if (nodes[k].idx !== i) continue;
        var d = Math.abs(offset(nodes[k], tar));
        if (d < bd) { bd = d; best = k; }
      }
      if (best >= 0) goNode(best);
    }
    function step(s) {
      // order nodes by on-screen position relative to the current target
      var cn = closest(tar), d0 = offset(nodes[cn], tar), best = -1, bd = Infinity;
      for (var k = 0; k < nodes.length; k++) {
        var d = offset(nodes[k], tar) - d0;
        if (s > 0 ? d > 1 : d < -1) { if (Math.abs(d) < bd) { bd = Math.abs(d); best = k; } }
      }
      if (best >= 0) goNode(best);
    }
    function next() { step(1); }
    function prev() { step(-1); }
    // jump without smoothing (debugging / external control)
    function seek(px) { cur = tar = px; snapped = true; scrolling = false; dirty = true; render(16.67); }

    function onResize() {
      var frac = loop ? cur / loop : 0;
      measure();
      cur = tar = frac * loop;
      goNode(closest(cur));
      cur = tar;
      dirty = true; kick();
    }

    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("pointerdown", onDown);
    global.addEventListener("pointermove", onMove);
    global.addEventListener("pointerup", onUp);
    global.addEventListener("pointercancel", onUp);
    root.addEventListener("click", onClick);
    global.addEventListener("keydown", onKey);
    global.addEventListener("resize", onResize);

    measure();
    // start centred on the middle project, like the source
    var start = o.startIndex == null ? Math.floor(N / 2) : mod(o.startIndex, N);
    cur = tar = nodes[start].c;
    render(16.67);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measureTitles(); dirty = true; kick(); });

    var introT = 0;
    if (o.intro && !reduced) {
      nodes.forEach(function (n) { n.op = 0; n.lastF = ""; });
      introT = setTimeout(function () { root.classList.add("is-ready", "is-spread"); }, 150);
    } else root.classList.add("is-ready", "is-spread");
    kick();

    return {
      go: go, next: next, prev: prev, seek: seek,
      state: function () { return { cur: cur, tar: tar, active: active, activeNode: activeNode, loop: loop, unit: unit, snapped: snapped }; },
      destroy: function () {
        cancelAnimationFrame(raf); clearTimeout(introT);
        root.removeEventListener("wheel", onWheel);
        root.removeEventListener("pointerdown", onDown);
        global.removeEventListener("pointermove", onMove);
        global.removeEventListener("pointerup", onUp);
        global.removeEventListener("pointercancel", onUp);
        root.removeEventListener("click", onClick);
        global.removeEventListener("keydown", onKey);
        global.removeEventListener("resize", onResize);
        root.innerHTML = "";
        root.classList.remove("bs", "is-ready", "is-spread");
      }
    };
  }

  global.BracketScroll = { mount: mount };
})(window);
