/*
 * ASCII Morph — concept variants. Same engine (characters that fly and change glyph), new forms:
 *   original  studio hero: shapes cycle on their own, click shatters, work cards decode into photos
 *   food      order counter: you pick from a menu, the ticket screen redraws the item; "Order" drops
 *             it into a pile and the pile rebuilds into your order number (Patty Club)
 *   fashion   life of a shirt: scroll-driven chapters (spun, sewn, worn, torn, mended); the last
 *             chapter decodes the characters into a real photo (Second Seam)
 *
 * All pictures are photos: the engine turns their light into characters, then their real colours are laid over the
 * characters. window.AsciiMorphVariants = [{ id, label, concept, business, html, start(host) → cleanup }]
 */
(function (global) {
  "use strict";

  /* every picture is a cut-out photo; they are loaded before the field starts (2.5 s at most) */
  function load(names) {
    var out = {}, jobs = names.map(function (n) { var i = out[n] = new Image(); i.src = "assets/" + n + ".webp"; return i.decode(); });
    var late = new Promise(function (r) { setTimeout(r, 2500); });
    return Promise.race([Promise.all(jobs.concat(document.fonts ? document.fonts.ready : null)), late]).catch(function () {}).then(function () { return out; });
  }
  function word(text, font) { return { text: text, font: font, size: .7 }; }
  /* The real colours of the photo, laid over the characters (blend mode in variants.css) once they have landed. */
  function colour(img, delay) {
    var t = 0;
    return {
      off: function () { clearTimeout(t); img.style.opacity = 0; },
      on: function (src) { clearTimeout(t); img.style.opacity = 0; t = setTimeout(function () { img.src = src; img.style.opacity = 1; }, reduced ? 0 : delay); },
      stop: function () { clearTimeout(t); }
    };
  }
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* =================================================================== */
  var V = [];

  /* ---------- ORIGINAL: studio hero ---------- */
  V.push({
    id: "original", label: "Original", concept: "Studio hero", business: "Design & code studio (Kerf)",
    html:
      '<div class="amo">' +
      '  <header class="amo-nav"><b>Kerf</b><nav><a href="#">Work</a><a href="#">Studio</a><a href="#">Notes</a><a href="#">Contact</a></nav></header>' +
      '  <section class="amo-hero"><pre class="amo-field" data-field></pre>' +
      '    <div class="amo-meta"><span data-count>01 / 05</span><span data-name>Camera</span><span>Click the picture to break it</span></div></section>' +
      '  <section class="amo-intro"><h1>We cut ideas<br>into working things.</h1><p>A small design and engineering studio. Brands, products and the odd experiment, built by the same five people who drew them.</p></section>' +
      '  <section class="amo-work">' +
      '    <a class="amo-card" href="#"><div class="amo-pic"><img src="assets/northfold.webp" alt="Hiker in a green shell jacket above a misty fjord"><pre></pre></div><p><b>K012</b> Northfold Outdoor</p></a>' +
      '    <a class="amo-card" href="#"><div class="amo-pic"><img src="assets/halden.webp" alt="Timber and glass house on a hillside at dusk"><pre></pre></div><p><b>K014</b> Halden Architects</p></a>' +
      '    <a class="amo-card" href="#"><div class="amo-pic"><img src="assets/ume.webp" alt="Ceramics studio with shelves of glazed bowls"><pre></pre></div><p><b>K019</b> Studio Ume</p></a>' +
      '  </section></div>',
    start: function (host) {
      var names = ["Camera", "Loupe", "Kerf", "Swatches", "Halden house"], m = null, gone = false;
      load(["camera", "loupe", "swatches", "halden"]).then(function (img) {
        if (gone) return;
        m = AsciiMorph.mount(host.querySelector("[data-field]"), {
          scenes: [{ photo: img.camera, gamma: .9 }, { photo: img.loupe, gamma: .9 }, word("KERF", "900 {s}px 'Archivo Black', sans-serif"), { photo: img.swatches, gamma: .9 }, img.halden],
          interval: 2600,
          onScene: function (i) {
            host.querySelector("[data-count]").textContent = "0" + (i + 1) + " / 05";
            host.querySelector("[data-name]").textContent = names[i];
          }
        });
      });
      var cards = [].map.call(host.querySelectorAll(".amo-pic"), function (c) { return AsciiMorph.decode(c); });
      return function () { gone = true; if (m) m.destroy(); cards.forEach(function (c) { c.destroy(); }); };
    }
  });

  /* ---------- FOOD: order counter ---------- */
  V.push({
    id: "food", label: "Food", concept: "Order counter", business: "Smash-burger delivery club (Patty Club)",
    html:
      '<div class="amf">' +
      '  <aside class="amf-menu"><div><p class="amf-kicker">Patty Club, counter 2</p><h1>What are<br>we frying?</h1></div>' +
      '    <div><ul data-menu>' +
      '      <li><button data-i="0" class="is-on"><img src="assets/burger.webp" alt=""><b>Double smash</b><i>$12</i></button></li>' +
      '      <li><button data-i="1"><img src="assets/fries.webp" alt=""><b>Shoestring fries</b><i>$4</i></button></li>' +
      '      <li><button data-i="2"><img src="assets/shake.webp" alt=""><b>Burnt honey shake</b><i>$6</i></button></li>' +
      '      <li><button data-i="3"><img src="assets/combo.webp" alt=""><b>The whole combo</b><i>$19</i></button></li>' +
      '    </ul><button class="amf-order" data-order>Order it</button></div></aside>' +
      '  <div class="amf-screen"><div class="amf-bar"><span>KDS, line 1</span><span data-status>preview</span></div>' +
      '    <div class="amf-stage"><pre class="amf-field" data-field></pre><img class="amf-colour" data-colour src="assets/burger.webp" alt="">' +
      '      <img class="amf-real" data-real src="assets/burger.webp" alt=""></div>' +
      '    <p class="amf-hint">Click the screen to knock it over.</p></div>' +
      '</div>',
    start: function (host) {
      var no = 46, item = 0, m = null, gone = false, t1 = 0, t2 = 0, t3 = 0;
      var buttons = host.querySelectorAll("[data-i]"), status = host.querySelector("[data-status]"), real = host.querySelector("[data-real]");
      var font = "400 {s}px 'Archivo Black', sans-serif", files = ["burger", "fries", "shake", "combo"], scenes = [];
      var tint = colour(host.querySelector("[data-colour]"), 1500);
      function src(i) { return "assets/" + files[i] + ".webp"; }
      function quiet() { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); real.classList.remove("is-on"); }
      function pick(i) {
        quiet(); item = i;
        buttons.forEach(function (b) { b.classList.toggle("is-on", +b.dataset.i === i); });
        status.textContent = "preview"; m.show(i);
      }
      function onMenu(e) { var b = e.target.closest("[data-i]"); if (b && m) pick(+b.dataset.i); }
      function onOrder() {
        if (!m) return;
        quiet(); tint.off();
        no++; scenes[4] = word("#0" + no, font); m.setScenes(scenes);
        status.textContent = "firing";
        m.explode(.35, false);                                          // the item falls into a pile …
        t1 = setTimeout(function () { m.show(4); status.textContent = "order #0" + no; }, 1150);       // … which rebuilds as the ticket number
        t2 = setTimeout(function () { m.show(5); status.textContent = "ready at the pass"; }, 4200);
        t3 = setTimeout(function () { m.show(item); real.src = src(item); t3 = setTimeout(function () { real.classList.add("is-on"); status.textContent = "order #0" + no + ", served"; }, 1900); }, 7200);   // the characters turn into the plate
      }
      function onScreen() { if (m) { quiet(); tint.off(); m.explode(.3, false); status.textContent = "knocked over"; t1 = setTimeout(function () { pick((item + 1) % 4); }, 1100); } }
      load(files).then(function (img) {
        if (gone) return;
        scenes = files.map(function (f) { return { photo: img[f], invert: true, gamma: .8, floor: .12 }; }).concat(word("#047", font), word("READY", font));
        m = AsciiMorph.mount(host.querySelector("[data-field]"), {
          scenes: scenes, interval: 0, repel: 6, clickToBreak: false,
          onScene: function (i) { if (i < 4) tint.on(src(i)); else tint.off(); }
        });
      });
      var field = host.querySelector("[data-field]");
      field.addEventListener("click", onScreen);
      host.querySelector("[data-menu]").addEventListener("click", onMenu);
      host.querySelector("[data-order]").addEventListener("click", onOrder);
      return function () { gone = true; quiet(); tint.stop(); field.removeEventListener("click", onScreen); if (m) m.destroy(); };
    }
  });

  /* ---------- FASHION: life of a shirt (scroll) ---------- */
  V.push({
    id: "fashion", label: "Fashion", concept: "Life of a shirt", business: "Circular resale & repair label (Second Seam)",
    html:
      '<div class="amk">' +
      '  <div class="amk-sticky"><div class="amk-left"><p class="amk-kicker">Second Seam · garment 0381</p><div class="amk-steps" data-steps></div><p class="amk-scroll">Scroll</p></div>' +
      '    <div class="amk-right"><div class="amk-stage"><pre class="amk-field" data-field></pre><img class="amk-colour" data-colour src="assets/spool.webp" alt=""></div><div class="amk-photo"><img src="assets/mended-shirt.webp" alt="The grey shirt with its dark hand-stitched patch, worn again"><pre></pre></div></div></div>' +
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
      var files = ["spool", "tee-new", "tee-worn", "tee-torn", "tee-mended"], m = null, gone = false;
      var tint = colour(host.querySelector("[data-colour]"), 1500);
      load(files).then(function (img) {
        if (gone) return;
        m = AsciiMorph.mount(field, {
          scenes: files.map(function (f, i) { return { photo: img[f], invert: true, gamma: i ? 1.15 : .9, floor: .1 }; }),
          interval: 0, clickToBreak: false, repel: 5,
          onScene: function (i) { tint.on("assets/" + files[i] + ".webp"); }
        });
        if (cur && cur < 5) m.show(cur);
      });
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
            if (m) m.show(i);
          }
        });
      }
      steps.children[0].classList.add("is-on");
      addEventListener("scroll", onScroll, { passive: true });
      return function () { removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); gone = true; tint.stop(); if (m) m.destroy(); dec.destroy(); };
    }
  });

  global.AsciiMorphVariants = V;
})(window);
