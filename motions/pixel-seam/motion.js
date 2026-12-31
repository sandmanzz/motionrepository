/*
 * Pixel Seam — sections that do not end in a line but fall apart into square cells, which keep changing while the seam crosses the screen.
 * Rebuilt from the homepage of Niice (niice.nl).
 *
 *   PixelSeam.mount(root, { ... }) → { measure(), destroy() }
 *
 * Everything sits on one square grid, W / columns. A seam is a small canvas on top of a section: row r above the edge is
 * filled with chance 1.2 - r / rows, plus a little more the further the seam has risen. Cells compare that chance with a
 * fixed random number, so they switch one by one and never flicker. A photo section uses its own photo, shrunk to one
 * pixel per cell. The same cells make the opening mosaic and the ragged ends of the bars over the list.
 */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hash(a, b, c) { var n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return n - Math.floor(n); }

  function mount(root, options) {
    var o = Object.assign({
      columns: 48, columnsNarrow: 18,    // cells across the page
      rows: 4,                           // height of a seam in cells
      restless: .3,                      // share of cells that change their mind while scrolling
      intro: 1100                        // ms for the photo to come out of the mosaic
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches, html = root.innerHTML, alive = true, raf = 0, W = 1, H = 1, C = 30, cols = 48;
    function all(s) { return Array.from(root.querySelectorAll(s)); }
    function sheet(host) { var c = document.createElement("canvas"); c.className = "px__cells"; c.setAttribute("aria-hidden", "true"); host.appendChild(c); return c; }

    var hero = root.querySelector("[data-px-mosaic]"), mosaic = hero && !reduced && global.scrollY < 40 ? { host: hero, img: hero.querySelector("img"), cv: sheet(hero), at: 0, last: -1 } : null;
    if (mosaic) mosaic.cv.style.zIndex = 0;
    var seams = all("[data-px-seam]").map(function (s, i) { var im = s.querySelector(":scope > img"); return { host: s, img: getComputedStyle(s).getPropertyValue("--px-ground") ? null : im, cv: sheet(s), seed: i * 17 + 3, key: "", tint: null }; });
    var list = root.querySelector("[data-px-bars]"), bars = list ? { host: list, cv: null, key: "", rows: Array.from(list.children).map(function (li) { return { el: li, color: li.dataset.color }; }) } : null;
    if (bars) { var holder = document.createElement("li"); holder.setAttribute("role", "presentation"); holder.style.cssText = "position:absolute;inset:0;height:auto;padding:0;border:0;pointer-events:none"; list.appendChild(holder); bars.cv = sheet(holder); }

    // one pixel per cell out of the part of the photo that object-fit: cover shows; `h` rows from the top
    function tint(img, bw, bh, n, h) {
      if (!img.naturalWidth) return null; var c = document.createElement("canvas"), x, k = Math.max(bw / img.naturalWidth, bh / img.naturalHeight), sw = bw / k; c.width = n; c.height = h; x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high";
      var half = document.createElement("canvas"); half.width = n * 6; half.height = h * 6; half.getContext("2d").drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - bh / k) / 2, sw, h * C / k, 0, 0, n * 6, h * 6); x.drawImage(half, 0, 0, n, h);
      var d = x.getImageData(0, 0, n, h).data; return function (i, j) { var q = (j * n + i) * 4; return "rgb(" + d[q] + "," + d[q + 1] + "," + d[q + 2] + ")"; };
    }
    // a half-tone cell: a small checkerboard
    function grain(x, px, py) { var s = C / 6; for (var a = 0; a < 6; a++) for (var b = a % 2; b < 6; b += 2) x.fillRect(px + b * s, py + a * s, s, s); }

    /* ---------- type and numbers ---------- */
    var texts = all("[data-px-type]").map(function (e) { return { el: e, text: e.textContent.trim().replace(/\s+/g, " "), on: false, w: 0 }; });
    function lines(t) {
      if (t.w === t.el.clientWidth && t.el.firstElementChild) return; t.el.textContent = ""; var words = t.text.split(" ").map(function (w, i) { if (i) t.el.appendChild(document.createTextNode(" ")); var s = document.createElement("span"); s.textContent = w; t.el.appendChild(s); return s; }), rows = [], y = null;
      words.forEach(function (s) { if (y === null || Math.abs(s.offsetTop - y) > 4) { rows.push([]); y = s.offsetTop; } rows[rows.length - 1].push(s.textContent); });
      t.el.textContent = ""; rows.forEach(function (r, i) { var l = document.createElement("span"), a = document.createElement("span"), b = document.createElement("i"); l.className = "px__line"; l.style.setProperty("--n", i); a.textContent = r.join(" ") + (i < rows.length - 1 ? " " : ""); l.append(a, b); t.el.appendChild(l); }); t.w = t.el.clientWidth;
    }
    var counts = all("[data-px-count]").map(function (e) {
      var s = e.dataset.pxCount; e.setAttribute("role", "text"); e.setAttribute("aria-label", s); var reels = s.split("").map(function (d, i) { var r = document.createElement("span"), n = 10 + (+d); r.setAttribute("aria-hidden", "true"); for (var k = 0; k <= n; k++) { var g = document.createElement("i"); g.textContent = k % 10; r.appendChild(g); } r.style.transitionDelay = i * 90 + "ms"; e.appendChild(r); return { el: r, to: n }; }); return { el: e, reels: reels };
    });
    var io = new IntersectionObserver(function (list_) {
      list_.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); e.target.classList.add("is-typed"); counts.forEach(function (c) { if (c.el === e.target) c.reels.forEach(function (r) { r.el.style.transform = "translateY(" + -r.to + "em)"; }); }); });
    }, { rootMargin: "0px 0px -16% 0px" });
    texts.concat(counts).forEach(function (t) { io.observe(t.el); });

    /* ---------- layout ---------- */
    function measure() {
      W = root.clientWidth; H = global.innerHeight; cols = W <= 800 ? o.columnsNarrow : o.columns; C = Math.ceil(W / cols); root.style.setProperty("--px-cell", C + "px"); texts.forEach(lines);
      seams.forEach(function (s) { s.cv.width = cols * C; s.cv.height = o.rows * C; s.cv.style.top = -o.rows * C + "px"; s.key = ""; s.tint = s.img ? tint(s.img, W, s.host.offsetHeight, cols, o.rows) : null; s.color = getComputedStyle(s.host).backgroundColor; });
      if (bars) { bars.key = ""; bars.cv.width = cols * C; bars.cv.height = bars.host.offsetHeight; bars.cv.style.top = 0; bars.rows.forEach(function (r) { r.y = r.el.offsetTop; r.h = r.el.offsetHeight; }); }
      if (mosaic) { mosaic.rows = Math.ceil(hero.offsetHeight / C); mosaic.cv.width = cols * C; mosaic.cv.height = mosaic.rows * C; mosaic.cv.style.top = 0; mosaic.tint = tint(mosaic.img, W, hero.offsetHeight, cols, mosaic.rows); mosaic.last = -1; }
    }

    /* ---------- painting ---------- */
    function seam(s) {
      var y = s.host.getBoundingClientRect().top; if (y < -20 || y - o.rows * C > H) return; var p = reduced ? .5 : 1 - y / H, step = Math.round(p * 26); if (s.key === step) return; s.key = step; p = step / 26;
      var x = s.cv.getContext("2d"); x.clearRect(0, 0, s.cv.width, s.cv.height);
      for (var j = 0; j < o.rows; j++) for (var i = 0; i < cols; i++) {
        var chance = 1.12 - (j + .5) / o.rows * 1.2 + (p - .5) * .75, h = hash(i, j, s.seed); if (h > 1 - o.restless) h = hash(i, j, s.seed + Math.floor(step / 3)); if (h > chance + .1) continue;
        x.fillStyle = s.tint ? s.tint(i, j) : s.color; var px = i * C, py = (o.rows - 1 - j) * C; if (h > chance) grain(x, px, py); else x.fillRect(px, py, C + .5, C + .5);
      }
    }
    function drawBars() {
      var top = bars.host.getBoundingClientRect().top; if (top > H * 1.2 || top + bars.cv.height < 0) return; var edge = 7, key = "", x = bars.cv.getContext("2d");
      var where = bars.rows.map(function (r) { var q = reduced ? 1 : clamp((H * .8 - top - r.y) / (H * .5), 0, 1), e = Math.round(q * (cols + edge)); key += e + ","; return e; }); if (key === bars.key) return; bars.key = key; x.clearRect(0, 0, bars.cv.width, bars.cv.height);
      bars.rows.forEach(function (r, k) {
        var n = Math.ceil(r.h / C); x.fillStyle = r.color; for (var i = 0; i < cols; i++) { var d = i - (where[k] - edge), full = d >= edge; if (d < 0) continue; for (var j = 0; j < n; j++) { var h = hash(i, j, k * 31 + 7), c = full ? 2 : (d + .5) / edge, px = (k % 2 ? cols - 1 - i : i) * C, hh = Math.min(C, r.h - j * C) + .5; if (h < c - .12) x.fillRect(px, r.y + j * C, C + .5, hh); else if (h < c && hh >= C) grain(x, px, r.y + j * C); } }
      });
    }
    function drawMosaic(now) {
      var m = mosaic; if (!m.tint) { if (!m.img.complete) return true; m.tint = m.img.naturalWidth ? tint(m.img, W, hero.offsetHeight, cols, m.rows) : null; if (!m.tint) { m.cv.remove(); mosaic = null; return false; } }
      if (!m.at) m.at = now; var t = clamp((now - m.at - 260) / o.intro, 0, 1), x = m.cv.getContext("2d"); x.clearRect(0, 0, m.cv.width, m.cv.height);
      // the picture clears from the middle outwards, unevenly
      for (var j = 0; j < m.rows; j++) for (var i = 0; i < cols; i++) { var d = Math.hypot((i - cols / 2) / cols, (j - m.rows / 2) / m.rows) * .8 + hash(i, j, 5) * .55, left = d - t * 1.2; if (left <= 0) continue; x.fillStyle = m.tint(i, j); if (left < .045) grain(x, i * C, j * C); else x.fillRect(i * C, j * C, C + .5, C + .5); }
      if (t >= 1) { m.cv.remove(); mosaic = null; return false; } return true;
    }
    function frame(now) { raf = 0; if (!alive) return; var more = mosaic ? drawMosaic(now) : false; seams.forEach(seam); if (bars) drawBars(); if (more && !document.hidden) raf = requestAnimationFrame(frame); }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }
    function again() { if (!alive) return; measure(); wake(); }
    global.addEventListener("scroll", wake, { passive: true }); document.addEventListener("visibilitychange", wake);
    var wide = 0, ro = new ResizeObserver(function () { if (root.clientWidth !== wide) { wide = root.clientWidth; again(); } }); ro.observe(root); global.addEventListener("resize", wake);
    seams.forEach(function (s) { if (s.img && !s.img.complete) s.img.addEventListener("load", again); }); measure(); wake(); if (document.fonts) document.fonts.ready.then(function () { texts.forEach(function (t) { t.w = -1; }); again(); });

    return {
      measure: again,
      destroy: function () { alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); global.removeEventListener("scroll", wake); global.removeEventListener("resize", wake); document.removeEventListener("visibilitychange", wake); root.innerHTML = html; root.style.removeProperty("--px-cell"); }
    };
  }

  global.PixelSeam = { mount: mount };
})(window);
