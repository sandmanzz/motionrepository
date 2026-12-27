/*
 * Variant Switcher — a floating, draggable pill for flipping between concept variants of a demo.
 * Demo chrome only: the motion itself never depends on it. Each motion folder carries its own copy
 * (switcher.js + switcher.css) so the folder stays self-contained.
 *
 *   VariantSwitcher.mount({
 *     variants: [{ id, label, concept, business }],
 *     value: "original",            // initial id (a ?v=<id> URL param wins)
 *     storageKey: "vs:card-helix",  // remembers the dragged position (optional)
 *     onChange: function (id) {}
 *   }) → { set(id), destroy() }
 *
 * Drag anywhere on the pill (4px threshold, so clicks on the buttons still work); the grip also moves
 * with the arrow keys. The caption (concept, business) floats above the pill on hover, on focus and for 3 s
 * after a choice, so the pill covers as little of the page as possible. On release the pill eases back inside the viewport and its position is remembered.
 */
(function (global) {
  "use strict";

  var MARGIN = 12, THRESHOLD = 4;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function read(key) { try { return JSON.parse(global.localStorage.getItem(key)); } catch (e) { return null; } }
  function write(key, v) { try { global.localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }

  function mount(opts) {
    var o = Object.assign({ variants: [], value: null, storageKey: null, onChange: function () {} }, opts);
    var ids = o.variants.map(function (v) { return v.id; });
    var param = new URLSearchParams(global.location.search).get("v");
    var current = ids.indexOf(param) > -1 ? param : (ids.indexOf(o.value) > -1 ? o.value : ids[0]);

    var root = el("div", "vs");
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", "Concept variants");
    var grip = el("button", "vs__grip");
    grip.type = "button";
    grip.setAttribute("aria-label", "Move the variant switcher (arrow keys)");
    grip.innerHTML = '<svg viewBox="0 0 10 16" aria-hidden="true"><circle cx="2" cy="3" r="1.3"/><circle cx="8" cy="3" r="1.3"/><circle cx="2" cy="8" r="1.3"/><circle cx="8" cy="8" r="1.3"/><circle cx="2" cy="13" r="1.3"/><circle cx="8" cy="13" r="1.3"/></svg>';
    var seg = el("div", "vs__seg");
    var buttons = o.variants.map(function (v) {
      var b = el("button", "vs__btn", v.label);
      b.type = "button";
      b.addEventListener("click", function () { if (!suppress) set(v.id, true); });
      seg.appendChild(b);
      return b;
    });
    var info = el("p", "vs__info");
    info.setAttribute("aria-live", "polite");
    var head = el("div", "vs__head");
    head.appendChild(grip);
    head.appendChild(seg);
    root.appendChild(head);
    root.appendChild(info);
    document.body.appendChild(root);

    function paint() {
      var v = o.variants[ids.indexOf(current)];
      buttons.forEach(function (b, i) { b.setAttribute("aria-pressed", String(ids[i] === current)); });
      info.textContent = "";
      if (v.concept) info.appendChild(el("b", "", v.concept));
      if (v.business) info.appendChild(el("span", "", v.business));
      root.dataset.variant = current;
    }
    var tellTimer = 0;
    function tell() {
      root.classList.add("is-telling");
      clearTimeout(tellTimer);
      tellTimer = setTimeout(function () { root.classList.remove("is-telling"); }, 3000);
    }
    function set(id, user) {
      if (ids.indexOf(id) < 0 || id === current && !user) return;
      var changed = id !== current;
      current = id;
      paint();
      if (user) {
        tell();
        var u = new URL(global.location.href);
        if (id === ids[0]) u.searchParams.delete("v"); else u.searchParams.set("v", id);
        try { global.history.replaceState(null, "", u); } catch (e) {}
      }
      if (changed || !user) o.onChange(current);
    }

    /* ---------- position (top-left corner, px) ---------- */
    var pos = (o.storageKey && read(o.storageKey)) || null;
    function bounds() {
      return {
        x: Math.max(MARGIN, global.innerWidth - root.offsetWidth - MARGIN),
        y: Math.max(MARGIN, global.innerHeight - root.offsetHeight - MARGIN)
      };
    }
    function place(x, y) {
      pos = { x: x, y: y };
      root.classList.toggle("is-low", y > 120);  // room above: the caption goes there, else below
      root.style.transform = "translate3d(" + Math.round(x) + "px," + Math.round(y) + "px,0)";
    }
    function settle(animate) {
      var b = bounds();
      if (!pos) pos = { x: (global.innerWidth - root.offsetWidth) / 2, y: b.y - 8 };
      var x = Math.min(Math.max(pos.x, MARGIN), b.x), y = Math.min(Math.max(pos.y, MARGIN), b.y);
      root.classList.toggle("is-settling", animate === true);
      place(x, y);
    }

    /* ---------- drag ---------- */
    var start = null, dragging = false, suppress = false;
    function onDown(e) {
      if (e.button !== 0) return;
      start = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y, id: e.pointerId };
      dragging = false;
    }
    function onMove(e) {
      if (!start || e.pointerId !== start.id) return;
      var dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (!dragging && Math.hypot(dx, dy) < THRESHOLD) return;
      if (!dragging) {
        dragging = true;
        root.classList.add("is-dragging");
        root.classList.remove("is-settling");
        try { root.setPointerCapture(start.id); } catch (err) {}
      }
      place(start.px + dx, start.py + dy);
    }
    function onUp() {
      if (!start) return;
      var was = dragging;
      start = null;
      dragging = false;
      if (!was) return;
      root.classList.remove("is-dragging");
      suppress = true;                           // swallow the click that follows a drag
      setTimeout(function () { suppress = false; }, 0);
      settle(true);
      if (o.storageKey) write(o.storageKey, pos);
    }
    function onKey(e) {
      var step = e.shiftKey ? 64 : 16, d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (!d) return;
      e.preventDefault();
      place(pos.x + d[0], pos.y + d[1]);
      settle(true);
      if (o.storageKey) write(o.storageKey, pos);
    }
    function onResize() { settle(false); }

    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onUp);
    grip.addEventListener("keydown", onKey);
    global.addEventListener("resize", onResize);

    paint();
    settle(false);
    setTimeout(function () { root.classList.add("is-ready"); }, 30);   // not rAF: hidden/throttled tabs may never fire it
    o.onChange(current);

    return {
      get value() { return current; },
      set: function (id) { set(id, true); },
      destroy: function () {
        clearTimeout(tellTimer);
        global.removeEventListener("resize", onResize);
        root.remove();
      }
    };
  }

  global.VariantSwitcher = { mount: mount };
})(window);
