/*
 * ASCII Morph — concept variants. Same engine (characters that fly and change glyph), new forms:
 *   original  studio hero: shapes cycle on their own, click shatters, work cards decode into photos
 *   food      order counter: you pick from a menu, the ticket screen redraws the item; "Order" drops
 *             it into a pile and the pile rebuilds into your order number (Patty Club)
 *   fashion   life of a shirt: scroll-driven chapters (spun, sewn, worn, torn, mended); the last
 *             chapter decodes the characters into a real photo (Second Seam)
 *
 * window.AsciiMorphVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  /* ---------- drawing helpers (dark = dense glyph, white = empty) ---------- */
  function radial(g, x, y, r, inner, outer) {
    var gr = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r);
    gr.addColorStop(0, inner); gr.addColorStop(1, outer); return gr;
  }
  function sphere(g, w, h) {
    var r = Math.min(w, h) * .42;
    g.fillStyle = radial(g, w / 2, h / 2, r, "#cfcfcf", "#050505");
    g.beginPath(); g.arc(w / 2, h / 2, r, 0, Math.PI * 2); g.fill();
  }
  function ring(g, w, h) {
    var R = Math.min(w, h) * .4;
    g.save(); g.translate(w / 2, h / 2); g.scale(1, .55); g.rotate(-.25);
    var gr = g.createLinearGradient(-R, -R, R, R); gr.addColorStop(0, "#111"); gr.addColorStop(.5, "#bbb"); gr.addColorStop(1, "#000");
    g.lineWidth = R * .42; g.strokeStyle = gr; g.beginPath(); g.arc(0, 0, R * .78, 0, Math.PI * 2); g.stroke(); g.restore();
  }
  function stairs(g, w, h) {
    var n = 7, s = Math.min(w / (n + 1), h / (n + 1));
    for (var i = 0; i < n; i++) {
      var x = w / 2 - n * s / 2 + i * s, y = h / 2 + n * s / 2 - (i + 1) * s;
      var gr = g.createLinearGradient(x, y, x, h); gr.addColorStop(0, "#222"); gr.addColorStop(1, "#9a9a9a");
      g.fillStyle = gr; g.fillRect(x, y, s * .96, (i + 1) * s);
    }
  }
  function word(text, font) { return { text: text, font: font, size: .7 }; }
  function img(src) { var i = new Image(); i.src = src; return i; }

  /* ---------- food silhouettes ---------- */
  function burger(g, w, h) {
    // stacked layers with clear white gaps, so each one reads as its own band of glyphs
    var cx = w / 2, W = Math.min(w * .8, h * 1.25), y = h / 2 - W * .3;
    g.fillStyle = radial(g, cx, y + W * .12, W * .5, "#b5b5b5", "#151515");
    g.beginPath(); g.ellipse(cx, y + W * .2, W * .45, W * .2, 0, Math.PI, 0); g.closePath(); g.fill();          // top bun
    g.fillStyle = "#fff"; for (var s = 0; s < 7; s++) { g.beginPath(); g.ellipse(cx - W * .27 + s * W * .09, y + W * (.1 + (s % 2) * .04), W * .02, W * .011, .5, 0, 7); g.fill(); }
    y += W * .24;
    g.fillStyle = "#4a4a4a"; g.beginPath(); g.moveTo(cx - W * .48, y); g.lineTo(cx + W * .48, y);              // cheese with drips
    g.lineTo(cx + W * .48, y + W * .03); g.lineTo(cx + W * .3, y + W * .1); g.lineTo(cx + W * .22, y + W * .03); g.lineTo(cx - W * .06, y + W * .12); g.lineTo(cx - W * .14, y + W * .03); g.lineTo(cx - W * .48, y + W * .03); g.closePath(); g.fill();
    y += W * .05;
    g.fillStyle = "#000"; g.beginPath(); g.ellipse(cx, y + W * .06, W * .47, W * .07, 0, 0, Math.PI * 2); g.fill(); // patty
    y += W * .16;
    g.strokeStyle = "#7a7a7a"; g.lineWidth = W * .035; g.beginPath();                                          // lettuce wave
    for (var x = -W * .48; x <= W * .48; x += W * .06) g.lineTo(cx + x, y + Math.sin(x / W * 30) * W * .015);
    g.stroke();
    y += W * .05;
    g.fillStyle = radial(g, cx, y + W * .02, W * .45, "#a0a0a0", "#2a2a2a");
    g.beginPath(); g.moveTo(cx - W * .44, y); g.lineTo(cx + W * .44, y); g.quadraticCurveTo(cx + W * .44, y + W * .12, cx, y + W * .12); g.quadraticCurveTo(cx - W * .44, y + W * .12, cx - W * .44, y); g.fill(); // bottom bun
  }
  function fries(g, w, h) {
    var cx = w / 2, H = h * .82, top = h * .09, bw = H * .5;
    for (var i = 0; i < 9; i++) {
      var x = cx - bw * .42 + i * bw * .105, ht = H * (.38 + ((i * 37) % 7) * .03);
      g.save(); g.translate(x, top + H * .5); g.rotate((i - 4) * .05);
      g.fillStyle = i % 2 ? "#5a5a5a" : "#7a7a7a"; g.fillRect(-bw * .04, -ht, bw * .08, ht); g.restore();
    }
    var gr = g.createLinearGradient(cx - bw / 2, 0, cx + bw / 2, 0); gr.addColorStop(0, "#050505"); gr.addColorStop(.5, "#555"); gr.addColorStop(1, "#050505");
    g.fillStyle = gr; g.beginPath();
    g.moveTo(cx - bw * .5, top + H * .42); g.lineTo(cx + bw * .5, top + H * .42); g.lineTo(cx + bw * .36, top + H); g.lineTo(cx - bw * .36, top + H); g.closePath(); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); g.arc(cx, top + H * .66, bw * .1, 0, 7); g.fill();
  }
  function shake(g, w, h) {
    var cx = w / 2, H = h * .86, top = h * .07, cw = H * .36;
    g.strokeStyle = "#222"; g.lineWidth = cw * .07; g.beginPath(); g.moveTo(cx + cw * .1, top + H * .2); g.lineTo(cx + cw * .35, top); g.stroke();
    g.fillStyle = radial(g, cx, top + H * .25, cw * .7, "#e5e5e5", "#6a6a6a");
    g.beginPath(); g.ellipse(cx, top + H * .26, cw * .55, cw * .3, 0, Math.PI, 0); g.fill();                   // cream
    var gr = g.createLinearGradient(cx - cw / 2, 0, cx + cw / 2, 0); gr.addColorStop(0, "#111"); gr.addColorStop(.45, "#888"); gr.addColorStop(1, "#111");
    g.fillStyle = gr; g.beginPath(); g.moveTo(cx - cw * .55, top + H * .26); g.lineTo(cx + cw * .55, top + H * .26); g.lineTo(cx + cw * .4, top + H); g.lineTo(cx - cw * .4, top + H); g.closePath(); g.fill();
    g.fillStyle = "#cfcfcf"; g.fillRect(cx - cw * .5, top + H * .5, cw, H * .1);
  }
  function combo(g, w, h) {
    g.save(); g.translate(-w * .2, h * .08); g.scale(.75, .75); burger(g, w, h); g.restore();
    g.save(); g.translate(w * .42, h * .14); g.scale(.72, .72); fries(g, w, h); g.restore();
  }

  /* ---------- fashion silhouettes ---------- */
  function shirtPath(g, w, h) {
    var cx = w / 2, S = Math.min(w, h * 1.1) * .45, t = h / 2 - S * .85;
    g.beginPath();
    g.moveTo(cx - S * .25, t); g.quadraticCurveTo(cx, t + S * .22, cx + S * .25, t);
    g.lineTo(cx + S * .95, t + S * .3); g.lineTo(cx + S * .75, t + S * .72); g.lineTo(cx + S * .5, t + S * .6);
    g.lineTo(cx + S * .5, t + S * 1.7); g.lineTo(cx - S * .5, t + S * 1.7); g.lineTo(cx - S * .5, t + S * .6);
    g.lineTo(cx - S * .75, t + S * .72); g.lineTo(cx - S * .95, t + S * .3); g.closePath();
    return { cx: cx, S: S, t: t };
  }
  function spool(g, w, h) {
    var cx = w / 2, cy = h / 2, R = Math.min(w, h) * .34;
    g.fillStyle = "#111"; g.fillRect(cx - R * .9, cy - R * 1.15, R * 1.8, R * .18); g.fillRect(cx - R * .9, cy + R * .97, R * 1.8, R * .18);
    for (var i = 0; i < 26; i++) { g.fillStyle = i % 2 ? "#3a3a3a" : "#777"; g.fillRect(cx - R * .7, cy - R * .97 + i * R * .075, R * 1.4, R * .075); }
    g.strokeStyle = "#333"; g.lineWidth = R * .04; g.beginPath(); g.moveTo(cx + R * .7, cy); g.bezierCurveTo(cx + R * 1.6, cy + R * .2, cx + R * .9, cy + R * 1.3, cx + R * 1.8, cy + R * 1.4); g.stroke();
  }
  function shirt(fillA, fillB, extra) {
    return function (g, w, h) {
      var s = shirtPath(g, w, h), gr = g.createLinearGradient(s.cx - s.S, 0, s.cx + s.S, 0);
      gr.addColorStop(0, fillA); gr.addColorStop(.5, fillB); gr.addColorStop(1, fillA);
      g.fillStyle = gr; g.fill();
      if (extra) extra(g, s, w, h);
    };
  }
  var seams = shirt("#1a1a1a", "#4a4a4a", function (g, s) {
    g.strokeStyle = "#c8c8c8"; g.lineWidth = s.S * .03; g.setLineDash([s.S * .06, s.S * .05]);
    g.beginPath(); g.moveTo(s.cx, s.t + s.S * .2); g.lineTo(s.cx, s.t + s.S * 1.68); g.stroke();
    g.beginPath(); g.moveTo(s.cx - s.S * .5, s.t + s.S * .6); g.lineTo(s.cx - s.S * .5, s.t + s.S * 1.68); g.moveTo(s.cx + s.S * .5, s.t + s.S * .6); g.lineTo(s.cx + s.S * .5, s.t + s.S * 1.68); g.stroke();
    g.setLineDash([]);
  });
  var worn = shirt("#808080", "#bdbdbd", function (g, s) {
    g.fillStyle = "#e0e0e0"; for (var i = 0; i < 5; i++) g.fillRect(s.cx - s.S * .45, s.t + s.S * (.75 + i * .2), s.S * .9, s.S * .05);
  });
  var torn = shirt("#808080", "#bdbdbd", function (g, s) {
    g.fillStyle = "#fff"; g.beginPath();
    var x = s.cx + s.S * .1, y = s.t + s.S * 1.05;
    g.moveTo(x - s.S * .28, y); g.lineTo(x - s.S * .1, y - s.S * .16); g.lineTo(x, y - s.S * .05); g.lineTo(x + s.S * .14, y - s.S * .2);
    g.lineTo(x + s.S * .26, y + s.S * .02); g.lineTo(x + s.S * .08, y + s.S * .2); g.lineTo(x - s.S * .06, y + s.S * .08); g.lineTo(x - s.S * .2, y + s.S * .18); g.closePath(); g.fill();
  });
  var mended = shirt("#808080", "#bdbdbd", function (g, s) {
    var x = s.cx + s.S * .1, y = s.t + s.S * 1.05, P = s.S * .34;
    g.fillStyle = "#050505"; g.fillRect(x - P, y - P * .75, P * 2, P * 1.5);
    g.strokeStyle = "#d8d8d8"; g.lineWidth = s.S * .025; g.setLineDash([s.S * .04, s.S * .04]); g.strokeRect(x - P * .85, y - P * .62, P * 1.7, P * 1.24); g.setLineDash([]);
  });

  /* =================================================================== */
  var V = [];

  /* ---------- ORIGINAL: studio hero ---------- */
  V.push({
    id: "original", label: "Original", concept: "Studio hero", business: "Design & code studio (Kerf)",
    html:
      '<div class="amo">' +
      '  <header class="amo-nav"><b>Kerf</b><nav><a href="#">Work</a><a href="#">Studio</a><a href="#">Notes</a><a href="#">Contact</a></nav></header>' +
      '  <section class="amo-hero"><pre class="amo-field" data-field></pre>' +
      '    <div class="amo-meta"><span data-count>01 / 05</span><span data-name>Sphere</span><span>Click the picture to break it</span></div></section>' +
      '  <section class="amo-intro"><h1>We cut ideas<br>into working things.</h1><p>A small design and engineering studio. Brands, products and the odd experiment, built by the same five people who drew them.</p></section>' +
      '  <section class="amo-work">' +
      '    <a class="amo-card" href="#"><div class="amo-pic"><img src="assets/northfold.webp" alt="Hiker in a green shell jacket above a misty fjord"><pre></pre></div><p><b>K012</b> Northfold Outdoor</p></a>' +
      '    <a class="amo-card" href="#"><div class="amo-pic"><img src="assets/halden.webp" alt="Timber and glass house on a hillside at dusk"><pre></pre></div><p><b>K014</b> Halden Architects</p></a>' +
      '    <a class="amo-card" href="#"><div class="amo-pic"><img src="assets/ume.webp" alt="Ceramics studio with shelves of glazed bowls"><pre></pre></div><p><b>K019</b> Studio Ume</p></a>' +
      '  </section></div>',
    start: function (host) {
      var names = ["Sphere", "Ring", "Kerf", "Stairs", "Halden house"];
      var m = AsciiMorph.mount(host.querySelector("[data-field]"), {
        scenes: [sphere, ring, word("KERF", "900 {s}px 'Archivo Black', sans-serif"), stairs, img("assets/halden.webp")],
        interval: 2600,
        onScene: function (i) {
          host.querySelector("[data-count]").textContent = "0" + (i + 1) + " / 05";
          host.querySelector("[data-name]").textContent = names[i];
        }
      });
      var cards = [].map.call(host.querySelectorAll(".amo-pic"), function (c) { return AsciiMorph.decode(c); });
      return function () { m.destroy(); cards.forEach(function (c) { c.destroy(); }); };
    }
  });

  /* ---------- FOOD: order counter ---------- */
  V.push({
    id: "food", label: "Food", concept: "Order counter", business: "Smash-burger delivery club (Patty Club)",
    html:
      '<div class="amf">' +
      '  <aside class="amf-menu"><p class="amf-kicker">Patty Club · counter 2</p><h1>What are<br>we frying?</h1>' +
      '    <ul data-menu>' +
      '      <li><button data-i="0" class="is-on"><b>Double smash</b><i>$12</i></button></li>' +
      '      <li><button data-i="1"><b>Shoestring fries</b><i>$4</i></button></li>' +
      '      <li><button data-i="2"><b>Burnt honey shake</b><i>$6</i></button></li>' +
      '      <li><button data-i="3"><b>The whole combo</b><i>$19</i></button></li>' +
      '    </ul><button class="amf-order" data-order>Order it</button><p class="amf-hint">Click the screen to knock it over.</p></aside>' +
      '  <div class="amf-screen"><div class="amf-bar"><span>KDS · ticket</span><span data-status>preview</span></div><pre class="amf-field" data-field></pre></div>' +
      '</div>',
    start: function (host) {
      var no = 46, buttons = host.querySelectorAll("[data-i]"), status = host.querySelector("[data-status]");
      var font = "400 {s}px 'Archivo Black', sans-serif";
      var scenes = [burger, fries, shake, combo, word("#047", font), word("READY", font)];
      var m = AsciiMorph.mount(host.querySelector("[data-field]"), { scenes: scenes, interval: 0, repel: 6 });
      var t1 = 0, t2 = 0;
      function pick(i) {
        clearTimeout(t1); clearTimeout(t2);
        buttons.forEach(function (b) { b.classList.toggle("is-on", +b.dataset.i === i); });
        status.textContent = "preview"; m.show(i);
      }
      function onMenu(e) { var b = e.target.closest("[data-i]"); if (b) pick(+b.dataset.i); }
      function onOrder() {
        clearTimeout(t1); clearTimeout(t2);
        no++; scenes[4] = word("#0" + no, font); m.setScenes(scenes);
        status.textContent = "firing";
        m.explode(.35, false);                                          // the item falls into a pile …
        t1 = setTimeout(function () { m.show(4); status.textContent = "order #0" + no; }, 1150);       // … which rebuilds as the ticket number
        t2 = setTimeout(function () { m.show(5); status.textContent = "ready at the pass"; }, 4200);
      }
      host.querySelector("[data-menu]").addEventListener("click", onMenu);
      host.querySelector("[data-order]").addEventListener("click", onOrder);
      return function () { clearTimeout(t1); clearTimeout(t2); m.destroy(); };
    }
  });

  /* ---------- FASHION: life of a shirt (scroll) ---------- */
  V.push({
    id: "fashion", label: "Fashion", concept: "Life of a shirt", business: "Circular resale & repair label (Second Seam)",
    html:
      '<div class="amk">' +
      '  <div class="amk-sticky"><div class="amk-left"><p class="amk-kicker">Second Seam · garment 0381</p><div class="amk-steps" data-steps></div><p class="amk-scroll">Scroll</p></div>' +
      '    <div class="amk-right"><pre class="amk-field" data-field></pre><div class="amk-photo"><img src="assets/mended-shirt.webp" alt="The grey shirt with its dark hand-stitched patch, worn again"><pre></pre></div></div></div>' +
      '</div>',
    start: function (host) {
      var chapters = [
        ["Spun", "Organic cotton, 2019. Twelve hundred metres of thread on one spool."],
        ["Sewn", "Cut and flat-felled in Porto. Every seam you can see, we can open again."],
        ["Worn", "Three years, two owners, one music festival. Faded where it should be."],
        ["Torn", "Caught on a bike rack. Most shirts end here."],
        ["Mended", "A dark patch, hand-stitched. Not hidden, just finished."],
        ["Yours", "Garment 0381 is back on the rail. It has a story, now it has you."]
      ];
      var steps = host.querySelector("[data-steps]");
      chapters.forEach(function (c, i) {
        var d = document.createElement("div"); d.className = "amk-step";
        d.innerHTML = "<span>0" + (i + 1) + "</span><h2></h2><p></p>";
        d.querySelector("h2").textContent = c[0]; d.querySelector("p").textContent = c[1];
        steps.appendChild(d);
      });
      var root = host.querySelector(".amk"), field = host.querySelector("[data-field]"), photo = host.querySelector(".amk-photo");
      var m = AsciiMorph.mount(field, { scenes: [spool, seams, worn, torn, mended], interval: 0, clickToBreak: false, repel: 5 });
      var dec = AsciiMorph.decode(photo, { trigger: "manual" });
      var cur = 0, raf = 0;
      function onScroll() {
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = 0;
          var r = root.getBoundingClientRect(), p = Math.max(0, Math.min(.999, -r.top / (r.height - innerHeight)));
          var i = Math.floor(p * chapters.length);
          if (i === cur) return;
          var prev = cur; cur = i;
          [].forEach.call(steps.children, function (s, k) { s.classList.toggle("is-on", k === i); s.classList.toggle("is-past", k < i); });
          if (i === 5) { root.classList.add("is-final"); dec.play(); }          // the characters become the photo
          else {
            if (prev === 5) { root.classList.remove("is-final"); dec.reverse(); }
            m.show(i);
          }
        });
      }
      steps.children[0].classList.add("is-on");
      addEventListener("scroll", onScroll, { passive: true });
      return function () { removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); m.destroy(); dec.destroy(); };
    }
  });

  global.AsciiMorphVariants = V;
})(window);
