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
 * The strip can also run sideways, with items drawn by the page, blocked stops that are never settled
 * on and callbacks per frame and per active item. All of that is opt-in: see "Options" in the README.
 *
 * API: BracketScroll.mount(root, { items, onSelect })
 *   -> { destroy, go, next, prev, seek, push, grab, lock, refresh, state }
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
      onSelect: null,     // called with (item, index) when the centred image is clicked

      // ---- everything below is for other forms of the same strip; the defaults are the original ----
      axis: "y",          // "x" runs the strip sideways
      anchor: 0.5,        // where the brackets sit along the axis, as a fraction of the view (CSS places them)
      size: null,         // (item, i, { W, H, unit }) -> [w, h] in px, instead of SHAPES
      render: null,       // (item, i, el) draws the item into el; may return the part that goes grey
      skip: null,         // (item, i) -> true: may pass through the brackets, never stops in them
      fling: 0,           // ms of the release speed that a drag throws on with
      list: true,         // true, false, or an element of the page that holds the title list
      chrome: true,       // the meta row and the view toggle
      wheel: true,        // true = over the root, an element = over that element, false = off
      keys: true,         // arrow and page keys, anywhere on the page
      onActive: null,     // (index, item, el): another item is nearest to the brackets
      onFrame: null       // (dt, { cur, loop, nodes }) after every render; nodes[k] = { idx, d, bw, … }
    }, options);

    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var items = o.items;
    var N = items.length;
    if (!N) return { destroy: function () {} };

    var X = o.axis === "x";

    root.classList.add("bs");
    root.innerHTML = "";

    // ---------- DOM ----------
    var col = el("div", "bs__col", root);
    var brackets = el("div", "bs__brackets", root);
    bracket("l", brackets); bracket("r", brackets);

    var listAway = !!o.list && o.list !== true;       // the list lives outside the root
    var titlesBox = el("div", "bs__titles", o.list === false ? null : listAway ? o.list : root);
    var titles = items.map(function (it, i) {
      var b = el("button", "bs__title", titlesBox);
      b.type = "button";
      b.textContent = it.title;
      b.dataset.i = i;
      return b;
    });

    var meta = el("div", "bs__meta", o.chrome ? root : null);
    var rows = items.map(function (it, i) {
      var r = el("div", "bs__row", meta);
      [it.title, it.category || "", it.service || "", String(i + 1).padStart(2, "0")].forEach(function (t, k) {
        var s = el("span", "bs__r" + k, r);
        s.textContent = t;
      });
      return r;
    });

    var modes = el("div", "bs__modes", o.chrome ? root : null);
    ["Vertical", "Horizontal", "Grid"].forEach(function (m, k) {
      var b = el("button", "bs__mode" + (k === 0 ? " is-on" : ""), modes);
      b.type = "button";
      b.textContent = m;
      if (k) b.disabled = true;
      if (k < 2) modes.appendChild(document.createTextNode(", "));
    });

    // image nodes are built in measure(): the list is repeated until one loop is taller than the screen
    // s = size along the axis, c = centre along the strip, d = distance from the brackets
    var nodes = [];      // { el, img, skin, idx, w, h, s, c, d, bw, op, lastT, lastI, lastF }
    var unit = 10, H = 0, loop = 0;      // H = extent of the view along the axis

    function buildNodes(copies) {
      if (nodes.length === copies * N) return;
      col.innerHTML = "";
      nodes = [];
      for (var c = 0; c < copies; c++) {
        for (var i = 0; i < N; i++) {
          var a, img = null, skin;
          if (o.render) {
            a = el("div", "bs__item", col);
            skin = o.render(items[i], i, a) || a;
          } else {
            a = skin = el("a", "bs__item", col);
            a.href = items[i].href || "#";
            a.setAttribute("aria-label", items[i].title);
            if (c) a.setAttribute("tabindex", "-1");
            img = el("img", "", a);
            img.src = items[i].src;
            img.alt = items[i].alt || "";
            img.decoding = "async";
            img.draggable = false;
          }
          nodes.push({ el: a, img: img, skin: skin, idx: i, w: 0, h: 0, s: 0, c: 0, d: 0, bw: 1, op: o.dimOpacity, lastT: "", lastI: "", lastF: "" });
        }
      }
    }

    // ---------- state ----------
    var cur = 0, tar = 0;
    var scrolling = false, snapped = true;
    var active = -1, activeNode = -1;
    var raf = 0, last = 0, dirty = true;

    function shape(i, env) {
      if (o.size) return o.size(items[i], i, env);
      var s = SHAPES[i % SHAPES.length];
      return [s[0] * unit, s[0] * unit / s[1]];
    }

    function measure() {
      var W = root.clientWidth, viewH = root.clientHeight;
      H = X ? W : viewH;
      unit = W >= 1024 ? W / 144 : W / 64;
      var gap = o.gapUnits * unit, env = { W: W, H: viewH, unit: unit };
      // one pass to know the length of a single set
      var setL = 0, maxL = 0, k;
      for (k = 0; k < N; k++) {
        var len = shape(k, env)[X ? 0 : 1];
        setL += len + gap;
        if (len > maxL) maxL = len;
      }
      // source rule: loop >= H + 2 * tallest + 100, so a wrapping image is always off-screen.
      // Off-centre brackets see further on one side, so that side counts double.
      var reach = 2 * Math.max(o.anchor, 1 - o.anchor) * H;
      var copies = Math.max(1, Math.ceil((reach + 2 * maxL + 100) / setL));
      buildNodes(copies);
      var y = 0;
      for (k = 0; k < nodes.length; k++) {
        var n = nodes[k], sh = shape(n.idx, env);
        n.w = sh[0]; n.h = sh[1];
        n.s = X ? n.w : n.h;
        n.c = y + n.s / 2;              // centre along the strip
        y += n.s + gap;
        n.el.style.width = n.w + "px";
        n.el.style.height = n.h + "px";
        if (X) {
          n.el.style.left = "0";
          n.el.style.top = "50%";
          n.el.style.marginTop = (-n.h / 2) + "px";
        } else n.el.style.marginLeft = (-n.w / 2) + "px";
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

    function blocked(k) { return !!o.skip && !!o.skip(items[nodes[k].idx], nodes[k].idx); }
    // from node k onwards in the direction of travel: the first one that may stop in the brackets
    function free(k, dir) {
      for (var j = 0; j < nodes.length; j++) {
        var q = mod(k + j * dir, nodes.length);
        if (!blocked(q)) return q;
      }
      return k;
    }

    // ---------- render (writes only) ----------
    function render(dt) {
      var still = true;
      var cn = closest(cur);
      if (cn !== activeNode) {
        activeNode = cn;
        setActive(nodes[cn].idx);
        if (o.onActive) o.onActive(nodes[cn].idx, items[nodes[cn].idx], nodes[cn].el);
      }

      var fk = reduced ? 1 : ease(o.fadeLerp, dt);
      for (var k = 0; k < nodes.length; k++) {
        var n = nodes[k];
        var d = offset(n, cur);
        n.d = d;
        var top = H * o.anchor + d - n.s / 2;      // leading edge: top, or left on the x axis
        // colour + opacity chase their targets
        var on = k === cn;
        var tb = on ? 0 : 1, to = on ? 1 : o.dimOpacity;
        n.bw = Math.abs(n.bw - tb) < 0.005 ? tb : n.bw + (tb - n.bw) * fk;
        n.op = Math.abs(n.op - to) < 0.005 ? to : n.op + (to - n.op) * fk;
        if (n.bw !== tb || n.op !== to) still = false;

        if (top > H + 40 || top + n.s < -40) {
          if (n.lastT !== "off") { n.el.style.visibility = "hidden"; n.lastT = "off"; }
          continue;
        }
        var t = X ? "translate3d(" + top.toFixed(2) + "px,0,0)" : "translate3d(0," + top.toFixed(2) + "px,0)";
        if (t !== n.lastT) {
          if (n.lastT === "off" || n.lastT === "") n.el.style.visibility = "";
          n.el.style.transform = t; n.lastT = t;
        }
        // inner parallax: py = -0.05 * clamp(d / (H/2 + h/2)), fits the 10% overscan of scale(1.1)
        if (n.img) {
          var py = -o.parallax * clamp(d / (H / 2 + n.s / 2), -1, 1) * n.s;
          var it = (X ? "translate3d(" + py.toFixed(2) + "px,0,0)" : "translate3d(0," + py.toFixed(2) + "px,0)") + " scale(1.1)";
          if (it !== n.lastI) { n.img.style.transform = it; n.lastI = it; }
        }
        var f = "grayscale(" + n.bw.toFixed(3) + ")";
        var op = n.op.toFixed(3), key = f + op;     // grey and opacity settle at different moments: write when either moved
        if (key !== n.lastF) { n.skin.style.filter = f; n.skin.style.opacity = op; n.lastF = key; }
      }

      // title list: the active line sits in the middle, the others wrap around it
      var LL = N * lineH;
      for (var i = 0; i < N; i++) {
        var oy = mod((i - active) * lineH + LL / 2, LL) - LL / 2;
        titles[i].style.transform = "translate3d(0," + (titlesH / 2 + oy - lineH / 2).toFixed(2) + "px,0)";
      }
      if (o.onFrame) o.onFrame(dt, { cur: cur, loop: loop, nodes: nodes });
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
        var cn = free(closest(cur), heading);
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

    var locked = false, heading = 1;     // heading: last direction of travel, a blocked stop is left that way
    function push(delta) {
      if (locked) return;
      if (delta) heading = delta > 0 ? 1 : -1;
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
    var speed = 0, movedAt = 0, pointer = null;     // px per ms, for the throw
    function onDown(e) {
      if (locked || (e.button !== undefined && e.button !== 0)) return;
      if (o.render) {
        if (dragging) return;                      // one finger at a time
        // Capture on press: a fast flick can leave the strip before its first move. (Not for the original's
        // links, whose click has to land on the link itself.)
        pointer = e.pointerId;
        try { root.setPointerCapture(pointer); } catch (err) {}
      }
      dragging = true; dragY = X ? e.clientX : e.clientY; dragMoved = 0;
      speed = 0; movedAt = e.timeStamp;
    }
    function onMove(e) {
      if (!dragging || (pointer !== null && e.pointerId !== pointer)) return;
      var at = X ? e.clientX : e.clientY, dy = dragY - at;
      dragY = at;
      dragMoved += Math.abs(dy);
      if (dragMoved > 4) {
        var by = dy * (e.pointerType === "touch" ? 1.5 : 1), ms = Math.max(1, e.timeStamp - movedAt);
        speed += (by / ms - speed) * 0.4;
        push(by);
      }
      movedAt = e.timeStamp;
    }
    function onUp(e) {
      if (!dragging || (pointer !== null && e.pointerId !== pointer)) return;
      dragging = false; pointer = null;
      if (o.fling && dragMoved > 4 && e.type === "pointerup" && e.timeStamp - movedAt < 80) push(speed * o.fling);
      if (o.render && dragMoved <= 4 && e.type === "pointerup") tap(e);
      kick();
    }

    // drawn items are not links: a press without a drag is their click
    function tap(e) {
      var hit = document.elementFromPoint(e.clientX, e.clientY), a = hit && hit.closest(".bs__item");
      var k = a ? nodes.findIndex(function (n) { return n.el === a; }) : -1;
      pick(k < 0 ? activeNode : k);
    }
    function pick(k) {
      if (k === activeNode && Math.abs(cur - tar) < 2) { if (o.onSelect) o.onSelect(items[nodes[k].idx], nodes[k].idx); }
      else goNode(free(k, 1));
    }

    function onClick(e) {
      var a = e.target.closest(".bs__item");
      if (a) {
        if (o.render) return;                      // handled in tap()
        e.preventDefault();
        if (dragMoved > 4) return;
        var k = nodes.findIndex(function (n) { return n.el === a; });
        if (k >= 0) pick(k);
        return;
      }
      var t = e.target.closest(".bs__title");
      if (t) go(+t.dataset.i);
    }

    function onKey(e) {
      if (locked || e.defaultPrevented) return;
      if (e.key === "ArrowDown" || e.key === "PageDown" || (X && e.key === "ArrowRight")) { e.preventDefault(); next(); }
      else if (e.key === "ArrowUp" || e.key === "PageUp" || (X && e.key === "ArrowLeft")) { e.preventDefault(); prev(); }
    }

    // ---------- API ----------
    function goNode(k) {
      if (locked) return;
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
      if (best >= 0) goNode(free(best, 1));
    }
    function step(s) {
      // order nodes by on-screen position relative to the current target
      var cn = closest(tar), d0 = offset(nodes[cn], tar), best = -1, bd = Infinity;
      for (var k = 0; k < nodes.length; k++) {
        var d = offset(nodes[k], tar) - d0;
        if (blocked(k)) continue;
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
      tar = cur + offset(nodes[free(closest(cur), 1)], cur);
      snapped = true; scrolling = false;
      cur = tar;
      dirty = true; kick();
    }

    var wheelOn = o.wheel === true ? root : o.wheel;
    if (wheelOn) wheelOn.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("pointerdown", onDown);
    global.addEventListener("pointermove", onMove);
    global.addEventListener("pointerup", onUp);
    global.addEventListener("pointercancel", onUp);
    root.addEventListener("click", onClick);
    if (listAway) titlesBox.addEventListener("click", onClick);
    if (o.keys) global.addEventListener("keydown", onKey);
    global.addEventListener("resize", onResize);

    measure();
    // start centred on the middle project, like the source
    var start = o.startIndex == null ? Math.floor(N / 2) : mod(o.startIndex, N);
    cur = tar = nodes[start].c;
    render(16.67);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (gone) return; measureTitles(); dirty = true; kick(); });

    var introT = 0, gone = false;
    if (o.intro && !reduced) {
      nodes.forEach(function (n) { n.op = 0; n.lastF = ""; });
      introT = setTimeout(function () { root.classList.add("is-ready", "is-spread"); }, 150);
    } else root.classList.add("is-ready", "is-spread");
    kick();

    return {
      go: go, next: next, prev: prev, seek: seek,
      push: push,                                   // travel by px, like a wheel event
      grab: onDown,                                 // start a drag from a pointerdown outside the root
      lock: function (v) { locked = !!v; },         // ignore all input
      refresh: onResize,                            // measure again (sizes from size() changed)
      state: function () { return { cur: cur, tar: tar, active: active, activeNode: activeNode, loop: loop, unit: unit, snapped: snapped }; },
      destroy: function () {
        gone = true;
        cancelAnimationFrame(raf); clearTimeout(introT);
        if (wheelOn) wheelOn.removeEventListener("wheel", onWheel);
        root.removeEventListener("pointerdown", onDown);
        global.removeEventListener("pointermove", onMove);
        global.removeEventListener("pointerup", onUp);
        global.removeEventListener("pointercancel", onUp);
        root.removeEventListener("click", onClick);
        global.removeEventListener("keydown", onKey);
        global.removeEventListener("resize", onResize);
        root.innerHTML = "";
        titlesBox.remove();
        root.classList.remove("bs", "is-ready", "is-spread");
      }
    };
  }

  global.BracketScroll = { mount: mount };
})(window);
