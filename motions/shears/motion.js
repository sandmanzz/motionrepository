/*
 * Shears — a line becomes a strip of cloth, the strip is cut into a name, and the sections swing in like pattern sheets.
 * Rebuilt from the homepage of The Line (thelinestudio.com).
 *
 *   Shears.mount(root, { word }) → { cut(p), measure(), destroy() }
 *
 * Letters are not drawn, they are what is left over. Each one is a full block minus a few shapes, and every one of those
 * shapes grows from one edge. The bar through the middle is never cut, so the name stays in one piece.
 */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function span(v, a, b) { return clamp((v - a) / (b - a), 0, 1); }
  function outExpo(t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); }
  function inOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function outCubic(t) { return 1 - Math.pow(1 - t, 3); }

  // a letter is 74 wide and 100 high, its stem 26, its bars 20, the uncut middle 42..58; [x0, y0, x1, y1, edge it grows from],
  // or a list of points that grows out of the first one, or a corner to take off
  var LETTERS = {
    S: [[26, 20, 74, 42, "r"], [0, 58, 48, 80, "l"]],
    H: [[26, 0, 48, 42, "t"], [26, 58, 48, 100, "b"]],
    E: [[26, 20, 74, 42, "r"], [26, 58, 74, 80, "r"]],
    A: [[26, 20, 48, 42, "x"], [26, 58, 48, 100, "b"], "tl", "tr"],
    R: [[26, 20, 48, 42, "x"], [[26, 100], [26, 58], [35, 58], [47, 100]], [[74, 58], [74, 91], [63, 58]], "tr"],
    F: [[26, 20, 74, 42, "r"], [26, 58, 74, 100, "b"]],
    P: [[26, 20, 48, 42, "x"], [26, 58, 74, 100, "b"], "tr"],
    B: [[26, 20, 48, 42, "x"], [26, 58, 48, 80, "x"], "tr", "br"],
    G: [[26, 20, 74, 42, "r"], [26, 58, 48, 80, "x"]],
    U: [[26, 0, 48, 42, "t"], [26, 58, 48, 80, "x"]]
  };
  var WIDE = 74, GAP = 9, OUT = 13;                  // letter, gap, how far the bar sticks out on both sides

  function shape(host, word) {
    var cuts = [], chars = Array.from(word), total = chars.length * WIDE + (chars.length - 1) * GAP;
    chars.forEach(function (c, i) {
      var x = i * (WIDE + GAP);
      (LETTERS[c] || []).forEach(function (r) {
        if (Array.isArray(r[0])) cuts.push({ poly: r.map(function (q) { return [x + q[0], q[1]]; }), x0: x + r[0][0] });
        else if (typeof r === "string") cuts.push({ corner: r, x: r[1] === "l" ? x : x + WIDE, y: r[0] === "t" ? 0 : 100 });
        else cuts.push({ x0: x + r[0], y0: r[1], x1: x + r[2], y1: r[3], from: r[4] });
      });
      if (i) { cuts.push({ x0: x - GAP, y0: 0, x1: x, y1: 42, from: "t" }); cuts.push({ x0: x - GAP, y0: 58, x1: x, y1: 100, from: "b" }); }
    });
    // left to right, with a little disorder, the way someone cuts who has done it before
    cuts.forEach(function (c, i) { var x = c.corner ? c.x : c.x0; c.at = clamp(x / total * .62 + Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1) * .16, 0, .78); });
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS(svg.namespaceURI, "path"), bar = document.createElementNS(svg.namespaceURI, "path");
    svg.setAttribute("aria-hidden", "true"); svg.setAttribute("preserveAspectRatio", "none"); [path, bar].forEach(function (p) { p.setAttribute("fill", "currentColor"); svg.appendChild(p); }); path.setAttribute("fill-rule", "evenodd"); host.textContent = ""; host.appendChild(svg);
    function n(v) { return +v.toFixed(2); }
    return {
      count: cuts.length, done: 0,
      // stretch: letters may be taller than wide on narrow screens
      size: function (w, stretch) { svg.setAttribute("viewBox", -OUT + " 0 " + (total + OUT * 2) + " 100"); svg.style.height = n(w / (total + OUT * 2) * 100 * stretch) + "px"; },
      // line 0..1, height 0..1, cut 0..1
      draw: function (line, height, cut) {
        var full = total + OUT * 2, y0 = 42 * (1 - height), y1 = 58 + 42 * height, d = height > 0 ? "M0 " + n(y0) + "H" + total + "V" + n(y1) + "H0Z" : "", done = 0;
        bar.setAttribute("d", line > 0 ? "M" + -OUT + " 42H" + n(-OUT + full * line) + "V58H" + -OUT + "Z" : "");
        if (cut > 0) cuts.forEach(function (c) {
          var p = inOut(span(cut, c.at, c.at + .22)); if (p >= .5) done++; if (p <= 0) return;
          if (c.corner) { var s = 19 * p, sx = c.corner[1] === "l" ? s : -s, sy = c.corner[0] === "t" ? s * .86 : -s * .86; d += "M" + c.x + " " + c.y + "h" + n(sx) + "L" + c.x + " " + n(c.y + sy) + "Z"; return; }
          if (c.poly) { var f = c.poly[0]; d += c.poly.map(function (q, i) { return (i ? "L" : "M") + n(f[0] + (q[0] - f[0]) * p) + " " + n(f[1] + (q[1] - f[1]) * p); }).join("") + "Z"; return; }
          var a = c.x0, b = c.x1, t = c.y0, u = c.y1, w = b - a, h = u - t;
          if (c.from === "r") a = b - w * p; else if (c.from === "l") b = a + w * p; else if (c.from === "t") u = t + h * p; else if (c.from === "b") t = u - h * p; else { a += w * (1 - p) / 2; b -= w * (1 - p) / 2; }
          d += "M" + n(a) + " " + n(t) + "H" + n(b) + "V" + n(u) + "H" + n(a) + "Z";
        });
        path.setAttribute("d", d); this.done = done;
      }
    };
  }

  function mount(root, options) {
    var o = Object.assign({
      word: "SHEARS",               // letters S H E A R F P B G U
      stretch: 1.2, tall: 2.5,      // height of the letters on wide and on narrow screens
      line: 950, cloth: 380, cut: 900, // ms: the line, the line growing into cloth, the cutting
      enter: 11, leave: 7,          // degrees a sheet leans when it comes and when it goes
      shift: .08,                   // and how far it stands off to the side, in page widths
      smooth: 9, onCut: null
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches, html = root.innerHTML, cls = root.className, alive = true, raf = 0, then = 0, born = -1, opened = reduced, W = 1, H = 1, y = global.scrollY, seen = -1;
    function all(s) { return Array.from(root.querySelectorAll(s)); }
    var count = root.querySelector("[data-sh-count]"), prop = root.querySelector("[data-sh-prop]");
    var words = all("[data-sh-word]").map(function (el) { return { el: el, mend: el.dataset.shWord === "mend", s: shape(el, o.word) }; });
    var sheets = all("[data-sh-sheet]").map(function (el, i) { return { el: el, side: i % 2 ? 1 : -1, last: "" }; });

    /* ---------- pattern lines round each photo ---------- */
    var frames = all("[data-sh-cut]").map(function (el) {
      var img = el.querySelector("img"), box = document.createElement("div"), svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); el.insertBefore(box, img); box.appendChild(img); svg.setAttribute("aria-hidden", "true"); el.appendChild(svg); return { el: el, img: img, svg: svg, lines: [], texts: [] };
    });
    function lay(f) {
      var w = f.el.clientWidth, h = f.el.clientHeight, pad = parseFloat(getComputedStyle(f.el).paddingLeft), s = "", names = ["42", "40", "38"], step = pad / 3.4;
      for (var i = 0; i < 3; i++) { var a = 1 + i * step, c = pad * .9; s += '<path pathLength="1" d="M' + (a + c) + " " + a + "H" + (w - a) + "V" + (h - a - c) + "L" + (w - a - c) + " " + (h - a) + "H" + a + "V" + (a + c) + 'Z"' + "/>" + '<text x="' + (a + c + 10 + i * 30) + '" y="' + (a + step / 2 + 4) + '">' + names[i] + "</text>"; }
      // notches in the middle of each side
      s += '<path pathLength="1" d="M' + (w / 2 - 8) + " 1l8 11l8 -11M" + (w / 2 - 8) + " " + (h - 1) + "l8 -11l8 11M1 " + (h / 2 - 8) + "l11 8l-11 8M" + (w - 1) + " " + (h / 2 - 8) + 'l-11 8l11 8"/>';
      f.svg.setAttribute("viewBox", "0 0 " + w + " " + h); f.svg.innerHTML = s; f.lines = Array.from(f.svg.querySelectorAll("path")); f.texts = Array.from(f.svg.querySelectorAll("text")); f.lines.forEach(function (p) { p.style.strokeDasharray = 1; });
    }

    function measure() {
      if (!root.clientWidth) return; W = root.clientWidth; H = global.innerHeight; var top = root.getBoundingClientRect().top + global.scrollY, small = W <= 800;
      // offsetTop ignores transforms, so sheets can be measured while they lean
      sheets.forEach(function (s) { s.top = top + s.el.offsetTop; s.h = s.el.offsetHeight; });
      words.forEach(function (w) { w.s.size(w.el.clientWidth, small ? o.tall : o.stretch); });
      sheets.forEach(function (s) { s.h = s.el.offsetHeight; s.top = top + s.el.offsetTop; });
      frames.forEach(function (f) { lay(f); f.sheet = sheets.filter(function (s) { return s.el.contains(f.el); })[0]; });
      end = Math.max(1, document.documentElement.scrollHeight - H); seen = -1; wake();
    }
    var end = 1;

    function pose() {
      sheets.forEach(function (s, i) {
        // in: from the bottom edge until the sheet is almost at the top; out: while its lower edge crosses the screen
        var inn = i ? 1 - outCubic(span(y, s.top - H, s.top - H * .12)) : 0, out = i < sheets.length - 1 ? span(y, s.top + s.h - H * .9, s.top + s.h) : 0, a, x, t;
        if (reduced) inn = out = 0;
        a = inn * o.enter * s.side - out * o.leave * s.side; x = inn * o.shift * W * s.side;
        // hinge on the corner that comes first: left when leaning right, right when leaning left
        var hinge = (inn > 0 ? s.side > 0 : s.side < 0) ? 0 : W;
        t = Math.abs(a) < .002 && Math.abs(x) < .05 ? "" : "translate(" + (x + hinge).toFixed(2) + "px,0) rotate(" + a.toFixed(3) + "deg) translate(" + -hinge + "px,0)";
        if (t !== s.last) { s.el.style.transform = t; s.last = t; } s.inn = inn;
        s.near = y > s.top - H * 1.2 && y < s.top + s.h + H * .2;
      });
      frames.forEach(function (f) {
        if (!f.sheet.near) return; var p = reduced ? 1 : span(y, f.sheet.top - H * .55, f.sheet.top + H * .1), q = span(y, f.sheet.top - H, f.sheet.top + f.sheet.h);
        f.lines.forEach(function (l, i) { l.style.strokeDashoffset = (1 - inOut(span(p, i * .12, .64 + i * .12))).toFixed(4); }); f.texts.forEach(function (t, i) { t.style.opacity = p > .3 + i * .1 ? 1 : 0; });
        f.img.style.transform = reduced ? "" : "translate3d(0," + ((q - .5) * 9).toFixed(3) + "%,0) scale(1.12)";
      });
      words.forEach(function (w) {
        if (!w.mend) return; var last = sheets[sheets.length - 1], p = reduced ? 0 : span(y, last.top + H * .06, end - H * .04);
        w.s.draw(1, 1 - inOut(span(p, .7, 1)), 1 - span(p, 0, .74));
        if (prop && !reduced) prop.style.transform = "rotate(" + ((1 - p) * -46 + 12).toFixed(2) + "deg)";
      });
    }

    function opening(now) {
      if (born < 0) born = now; var t = now - born - 150, w = words[0], a = outExpo(span(t, 0, o.line)), b = inOut(span(t, o.line * .82, o.line * .82 + o.cloth)), from = o.line * .82 + o.cloth + 90, c = span(t, from, from + o.cut);
      w.s.draw(a, b, c); if (count) count.textContent = String(w.s.done).padStart(2, "0") + "/" + w.s.count + " cuts";
      if (c >= 1) { opened = true; finish(); }
    }
    function finish() { root.classList.add("is-cut"); if (count) count.classList.add("is-done"); words[0].s.draw(1, 1, 1); if (o.onCut) o.onCut(); }

    function frame(now) {
      raf = 0; if (!alive) return; var dt = Math.min(.05, (now - then) / 1000 || .016); then = now;
      var to = global.scrollY; y += (to - y) * (reduced ? 1 : 1 - Math.exp(-dt * o.smooth)); if (Math.abs(to - y) < .15) y = to;
      if (y !== seen) { pose(); seen = y; }
      if (!opened) opening(now);
      if (!opened || y !== to) wake(); else then = 0;
    }
    function wake() { if (!raf && alive) raf = global.requestAnimationFrame(frame); }

    var ro = new ResizeObserver(measure); ro.observe(root); global.addEventListener("scroll", wake, { passive: true });
    measure(); if (reduced) finish(); else words[0].s.draw(0, 0, 0);
    if (document.fonts) document.fonts.ready.then(function () { if (alive) measure(); });

    return {
      cut: function (p) { opened = true; finish(); words[0].s.draw(1, 1, clamp(p, 0, 1)); },
      measure: measure,
      destroy: function () { alive = false; global.cancelAnimationFrame(raf); ro.disconnect(); global.removeEventListener("scroll", wake); root.innerHTML = html; root.className = cls; }
    };
  }

  global.Shears = { mount: mount };
})(window);
