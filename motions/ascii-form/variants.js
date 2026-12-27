/*
 * ASCII Form — concept variants. Same engine (a lit 3D scene typed out as a dense field of characters, a point
 * light raking over it, the cursor lens and wake, click shockwaves, columns that melt), new forms:
 *   original  portfolio hero: a monogram condenses out of noise, a bust follows the cursor, an idle page melts
 *             (Romain Avalle rebuild)
 *   food      melt it: the light is a heat lamp on a cord. You hold it over a photographed cheeseburger, the
 *             cheese runs where it lingers, and you decide when to serve (Patty Club)
 *   fashion   knit from the chart: every character is a stitch, chosen by a photograph. You knit a half-finished
 *             jumper row by row; left alone it unravels from the needle, finished it turns into the
 *             photograph it was read from (Second Seam)
 *
 * window.AsciiFormVariants = [{ id, label, concept, business, html, start(host) -> cleanup }]
 */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function isReduced() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function ease(rate, dt) { return 1 - Math.exp(-rate * dt); }

  /* listeners and timers that all go away with one call */
  function scope() {
    var offs = [], timers = [];
    return {
      on: function (el, ev, fn, opt) { el.addEventListener(ev, fn, opt); offs.push(function () { el.removeEventListener(ev, fn, opt); }); },
      later: function (fn, ms) { timers.push(setTimeout(fn, ms)); },
      end: function () { timers.forEach(clearTimeout); offs.forEach(function (f) { f(); }); }
    };
  }
  /* each switch makes a new canvas; hand its GL context back now instead of waiting for the garbage collector */
  function freeContext(host) {
    var c = host.querySelector("canvas[data-af-canvas]"), gl = c && c.getContext("webgl2"), ext = gl && gl.getExtension("WEBGL_lose_context");
    if (ext) ext.loseContext();
  }
  /* the scenes sample photographs, so a scene starts once its picture is decoded; `go` returns its own clean-up */
  function withPhoto(root, src, go) {
    var img = new Image(), end = null, gone = false;
    img.src = src;
    img.decode().then(function () { if (!gone) end = go(img); }, function () { if (!gone) end = without(root, "The picture for this scene did not load. Reload the page to try again."); });
    return function () { gone = true; if (end) end(); };
  }
  /* no WebGL2: say so plainly instead of leaving controls that do nothing */
  function without(root, text) {
    var p = document.createElement("p");
    p.className = "af-without"; p.textContent = text;
    root.replaceChildren(p);
    return function () {};
  }
  /* model point -> scene point, for DOM parts that must sit on the figure */
  function place(m, s, pos, x, y, z) {
    return [pos[0] + (m[0] * x + m[3] * y + m[6] * z) * s, pos[1] + (m[1] * x + m[4] * y + m[7] * z) * s, pos[2] + (m[2] * x + m[5] * y + m[8] * z) * s];
  }
  function facing(pos) { return -Math.atan2(pos[0], -pos[2]); }          // see AsciiForm.pose

  /* ============================== ORIGINAL ============================== */
  var original = {
    id: "original", label: "Original",
    concept: "Portfolio hero: a monogram condenses out of character noise, and an idle page melts",
    business: "Mika Strand — interactive developer",
    html:
      '<div class="af">' +
      '<div class="af-stage" aria-hidden="true"><canvas class="af-canvas" data-af-canvas></canvas></div>' +
      '<div class="af-loader" data-af-loader aria-hidden="true">' +
      '  <canvas class="af-reveal" data-af-reveal></canvas>' +
      '  <div class="af-grid af-loader__row">' +
      '    <div class="af-loader__name" data-af-loader-label data-af-loader-name data-af-decode>Mika Strand</div>' +
      '    <div class="af-loader__bar" data-af-loader-bar></div>' +
      '    <div class="af-loader__role" data-af-loader-label data-af-loader-role data-af-decode>Interactive Developer</div>' +
      '    <div class="af-loader__hint" data-af-loader-hint data-af-decode>Move &middot; click &middot; scroll &middot; wait</div>' +
      '  </div>' +
      '</div>' +
      '<header class="af-bar">' +
      '  <span class="af-bar__icon" aria-hidden="true">&#9632;</span>' +
      '  <span>Mika Strand</span>' +
      '  <span class="af-bar__dim">Interactive Developer</span>' +
      '  <a class="af-bar__cta" href="#contact">Say hello</a>' +
      '  <span class="af-bar__icon" aria-hidden="true">&#9834;</span>' +
      '</header>' +
      '<section class="af-hero" data-af-hero>' +
      '  <div class="af-grid af-hero__sticky">' +
      '    <h1 class="af-title af-title--name" data-af-title><span class="af-pill" data-af-fall>Mika Strand</span></h1>' +
      '    <h2 class="af-title af-title--role" data-af-title><span class="af-pill" data-af-fall>Interactive Developer</span></h2>' +
      '  </div>' +
      '</section>' +
      '<section class="af-grid af-intro" data-af-intro>' +
      '  <div class="af-bio" data-af-lines>' +
      '    <p>I\'m Mika Strand, an interactive developer with fifteen years of building websites that move, and of leading the small teams that make them.</p>' +
      '    <p>It started with a borrowed laptop and a pile of canvas experiments, which turned into a first job animating banners for a radio station by the harbour.</p>' +
      '    <p>From there came six years at a design studio, first as a front-end developer and then as its technical lead, shipping launch sites, museum installations and the odd game.</p>' +
      '    <p>Today I work independently with agencies and brands, mostly on WebGL, motion systems and the details between them: how a page loads, how text arrives, how a cursor feels.</p>' +
      '    <p>I care about performance as much as about craft. A page that drops frames is a page that lies about its own design.</p>' +
      '    <p>When I\'m not coding I teach a weekly workshop on generative typography, or swim in cold water.</p>' +
      '  </div>' +
      '  <ul class="af-awards">' +
      '    <li><span data-af-scramble>Site of the Day &times; 12</span></li>' +
      '    <li><span data-af-scramble>Developer Award &times; 9</span></li>' +
      '    <li><span data-af-scramble>Honorable Mention &times; 7</span></li>' +
      '    <li><span data-af-scramble>Mobile Excellence &times; 3</span></li>' +
      '    <li><span data-af-scramble>Typography Pick &times; 2</span></li>' +
      '    <li><span data-af-scramble>Jury Choice &times; 1</span></li>' +
      '  </ul>' +
      '</section>' +
      '</div>',
    start: function (host) {
      var form = AsciiForm.mount(host.querySelector(".af"), { monogram: "Ms" });
      return function () { form.destroy(); freeContext(host); };
    }
  };

  /* ============================== FOOD: melt it ============================== */
  var LAMP_W = 190, LAMP_H = 184.6;                          // the photograph's size at lampScale 1
  var PRICE = "£9.50";
  var VERDICTS = {
    cold: { title: "That's a cold slice.", text: "The cheese never let go of its corners. It will still taste of burger, just not of this one.", price: PRICE },
    uneven: { title: "Good on one side.", text: "Start with the runny half and work towards the cold one.", price: PRICE },
    right: { title: "Melted just right.", text: "It runs down the patty and stops before the board. Eat it in the next four minutes.", price: PRICE },
    over: { title: "Half of it is on the board.", text: "You held on too long. It comes with a fork, and we take £3 off.", price: "£6.50" }
  };

  var food = {
    id: "food", label: "Food",
    concept: "Melt it: hold a heat lamp over the cheese and serve before it hits the board",
    business: "Patty Club — smash-burger delivery",
    html:
      '<section class="mt" data-mt aria-labelledby="mt-title">' +
        '<div class="mt-stage" aria-hidden="true"><canvas class="af-canvas" data-af-canvas></canvas></div>' +
        '<div class="mt-copy" data-mt-copy>' +
          '<h1 class="mt-title" id="mt-title">Melt<br>it.</h1>' +
          '<p class="mt-text">Pull the lamp down over the cheese and keep it moving. Serve when the drips reach the line.</p>' +
          '<p class="mt-status" data-mt-status role="status"></p>' +
          '<button class="mt-btn" type="button" data-mt-serve>Serve it</button>' +
        '</div>' +
        '<div class="mt-line" data-mt-line aria-hidden="true"><span>Melt to here</span></div>' +
        '<div class="mt-cord" data-mt-cord aria-hidden="true"></div>' +
        '<div class="mt-lamp" data-mt-lamp role="slider" tabindex="0" aria-label="Heat lamp. Left and right move it, up and down change the height" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">' +
          '<img src="assets/lamp.webp" width="419" height="407" alt="" draggable="false">' +
        '</div>' +
        '<div class="mt-wrap" data-mt-wrap inert>' +
          '<div class="mt-paper"></div>' +
          '<div class="mt-ticket">' +
            '<h2 class="mt-verdict" data-mt-verdict tabindex="-1"></h2>' +
            '<p class="mt-say" data-mt-say></p>' +
            '<div class="mt-foot"><p class="mt-price"><span>Single smash, one slice</span><b data-mt-price></b></p>' +
            '<button class="mt-btn" type="button" data-mt-again>Melt another</button></div>' +
          '</div>' +
        '</div>' +
      '</section>',
    start: function (host) { return withPhoto(host.querySelector("[data-mt]"), "assets/burger-layers.webp", function (photo) { return melt(host, photo); }); }
  };

  function melt(host, photo) {
    var s = scope(), reduced = isReduced(), $ = function (n) { return host.querySelector("[data-mt" + (n ? "-" + n : "") + "]"); };
    var root = $(""), copy = $("copy"), status = $("status"), lampEl = $("lamp"), cordEl = $("cord"), lineEl = $("line"), wrap = $("wrap");
    var B = AsciiFormScenes.burger(photo), V = B.values, BINS = V.uCook.length;
    var W = 0, H = 0, R = 0, cx = 0, cy = 0, servedR = 0, servedY = 0, lampScale = 1, top = 0, bottom = 0;
    // lamp: x across the burger (-1.15..1.15 radii), h height (0 = parked, 1 = as close as it goes)
    var lamp = { x: -0.62, h: 0.3 }, cur = { x: lamp.x, h: 1.6, a: 0, lag: 0 };
    var served = false, serve = 0, clock = 0, over = 0, lid = { t: 1, swapped: true }, changed = true, said = "";
    var small = false, drag = null, dosed = { x: lamp.x, h: lamp.h };

    // finer type than the engine's default, finer still on a phone, so the photographs keep their detail
    function type() {
      small = innerWidth < 700;
      var k = small ? 0.7 : 1;
      return {
        glyphFont: 8 * k + "px 'Andale Mono', AndaleMono, Menlo, Consolas, monospace", cell: [10 * k, 13 * k], cellOrigin: [k, 10 * k],
        charSpace: 4 * k, lineHeight: 8 * k, sceneScale: 0.25 / k
      };
    }
    var form = AsciiForm.mount(root, Object.assign({
      scene: B.scene, onFrame: frame,
      originX: 0, lightDecay: 4
    }, type()));
    if (!form.setLight) return without(root, "The burger is drawn with WebGL2, and this browser has it switched off.");

    function fresh() {
      // one corner has already had some heat, so the first look shows what the lamp does
      for (var i = 0; i < BINS; i++) { V.uCook[i] = 0.62 * Math.exp(-Math.pow((i / (BINS - 1) * 2 - 1 + 0.62) / 0.24, 2)); V.uTemp[i] = 0; }
      over = 0;
    }

    function measure() {
      W = innerWidth; H = innerHeight;
      if (small !== W < 700) form.update(type());
      var wide = W >= 900;
      R = wide ? Math.min(W * 0.21, H * 0.35) : Math.min(W * 0.365, H * 0.215);
      cx = wide ? W * 0.675 : W * 0.46; cy = wide ? H * 0.495 : H * 0.45;
      servedR = R * (wide ? 0.92 : 0.95); servedY = wide ? H * 0.33 : H * 0.3;
      lampScale = clamp(R / 330, 0.5, 1.1);
      bottom = cy - R * 0.74; top = bottom - Math.min(R * 0.42, bottom - 140 * lampScale);
      lampEl.style.width = LAMP_W * lampScale + "px";
      wrap.style.width = Math.min(servedR * 2.5, W - 16) + "px";
      wrap.style.left = clamp(cx - Math.min(servedR * 2.5, W - 16) / 2, 8, W) + "px";
      wrap.style.top = servedY + servedR * 0.06 + "px";
      wrap.style.setProperty("--dip", servedR * 0.62 + "px");
      var at = form.toWorld(cx, cy, -4), m = AsciiForm.pose(0.2, 0, 0, facing(at)).m;
      var p = form.toScreen(place(m, R * unit(), at, 1, -0.47, 0));   // the end of the ring drawn round the bun
      lineEl.classList.toggle("is-tight", W - p[0] < 170);     // no room beside the burger: the label stacks
      lineEl.style.transform = "translate3d(" + p[0].toFixed(1) + "px," + p[1].toFixed(1) + "px,0)";
      changed = true;
    }
    function unit() { return form.toWorld(0, 0, -4)[1] * 2 / H; }          // scene units per px at the burger

    function zones() {
      var z = [0, 0, 0], n = [0, 0, 0], sum = 0;
      for (var i = 1; i < BINS - 1; i++) { var k = Math.min(2, Math.floor((i - 1) / (BINS - 2) * 3)); z[k] += V.uCook[i]; n[k]++; sum += V.uCook[i]; }
      return { left: z[0] / n[0], middle: z[1] / n[1], right: z[2] / n[2], avg: sum / (BINS - 2) };
    }
    function judge(z) {
      var lo = Math.min(z.left, z.middle, z.right), hi = Math.max(z.left, z.middle, z.right);
      if (z.avg > 1 || hi > 1.3) return "over";
      if (lo >= 0.45) return "right";
      return z.avg >= 0.3 ? "uneven" : "cold";
    }
    function say(z) {
      var v = judge(z), text;
      if (v === "over") text = "Too far. It's running onto the board.";
      else if (v === "right") text = z.avg > 0.85 ? "Now. It's about to go." : "That's the one. Serve it.";
      else {
        var names = ["left", "middle", "right"].filter(function (k) { return z[k] < 0.45; });
        text = names.length === 3 ? "Still stiff. Bring the lamp closer." : "Running, but the " + names.join(" and the ") + (names.length > 1 ? " are" : " is") + " still cold.";
      }
      if (text !== said) { said = text; status.textContent = text; }
      root.dataset.melt = v;
    }

    function heat(dt) {
      var prox = 0.12 + 0.88 * Math.pow(clamp(cur.h, 0, 1), 1.4), hot = 0;
      for (var i = 0; i < BINS; i++) {
        var x = i / (BINS - 1) * 2 - 1, d = (x - cur.x) / 0.36, aim = served ? 0 : prox * Math.exp(-d * d);
        V.uTemp[i] += (aim - V.uTemp[i]) * ease(served ? 0.8 : 2.6, dt);
        if (!served) V.uCook[i] = Math.min(1.5, V.uCook[i] + Math.max(0, V.uTemp[i] - 0.2) * 0.26 * dt);
        hot += Math.max(0, V.uCook[i] - 0.95);
      }
      over += (clamp(hot / BINS * 4, 0, 1) - over) * ease(2, dt);
    }

    function paint(t) {
      var k = serve * serve * (3 - 2 * serve), u = unit();
      var r = R + (servedR - R) * k, y = cy + (servedY - cy) * k;
      var pos = form.toWorld(cx, y, -4), S = r * u;
      var lean = reduced ? 0 : cur.x * 0.10, P = AsciiForm.pose(0.2, lean, 0, facing(pos));
      V.uPos = pos; V.uS = S; V.uInv.set(P.inv); V.uOver = over; V.uClock = clock;
      V.uLid = lid.t < 1 ? Math.sin(Math.PI * Math.pow(lid.t, 0.8)) * 1.1 : 0;
      // on screen: the lamp hangs from a runner that trails behind it, so it swings when pulled
      var lx = cx + cur.x * R, ly = top + (bottom - top) * cur.h - k * (top + (LAMP_H + 40) * lampScale), ang = cur.a;
      var ax = lx - Math.tan(ang) * (ly - LAMP_H / 2 * lampScale), hgt = LAMP_H * lampScale;
      lampEl.style.transform = "translate3d(" + (lx - LAMP_W / 2 * lampScale).toFixed(1) + "px," + (ly - hgt).toFixed(1) + "px,0) rotate(" + (-ang).toFixed(4) + "rad)";
      var len = Math.max(0, ly - hgt + 6 * lampScale + 20);          // from 20 px above the screen to the cable in the photograph
      cordEl.style.transform = "translate3d(" + ax.toFixed(1) + "px,-20px,0) rotate(" + (-Math.atan2(lx - ax, len || 1)).toFixed(4) + "rad) scaleY(" + len.toFixed(1) + ")";
      V.uLamp[0] = lx; V.uLamp[1] = ly; V.uLamp[2] = r; V.uBeam = (0.55 + 0.45 * cur.h) * (1 - k);
      // once served, the lamp leaves and a fixed light stays over the wrapped burger
      var gx = lx + (cx - r * 0.45 - lx) * k, low = ly + r * 0.42, gy = low + (y - r * 0.6 - low) * k, z = -4 + S * 1.12;
      var g = form.toWorld(gx, gy, z);
      form.setLight(g[0], g[1], z, (3.4 + 3 * cur.h * (1 - k) + 2.5 * k) * Math.pow(S, 4));
    }

    function frame(dt, t) {
      dt = Math.min(dt, 0.05);
      if (reduced) {
        if (!changed) return false;
        changed = false; cur.x = lamp.x; cur.h = lamp.h; cur.a = 0; serve = served ? 1 : 0;
        paint(t); return true;
      }
      clock += dt;
      var idle = drag ? 0 : Math.sin(clock * 0.9) * 0.03, px = cur.x;
      cur.x += (lamp.x + idle - cur.x) * ease(9, dt); cur.h += (lamp.h - cur.h) * ease(served ? 4 : 7, dt);
      cur.lag += ((cur.x - px) / Math.max(dt, 1e-3) - cur.lag) * ease(7, dt);
      cur.a = clamp(cur.lag * 0.09, -0.3, 0.3);
      serve = clamp(serve + (served ? dt / 0.9 : -dt / 0.5), 0, 1);
      if (lid.t < 1) { lid.t = Math.min(1, lid.t + dt / 0.9); if (lid.t > 0.5 && !lid.swapped) { lid.swapped = true; fresh(); } }
      heat(dt);
      if (!served && lid.swapped) say(zones());
      paint(t);
      return true;
    }

    /* without motion the heat comes in doses, one per key press or stretch of drag, instead of running on a clock */
    function moved(dose) {
      if (reduced && dose) { dosed = { x: lamp.x, h: lamp.h }; cur.x = lamp.x; cur.h = lamp.h; for (var i = 0; i < 6; i++) heat(0.1); say(zones()); }
      changed = true;
      lampEl.setAttribute("aria-valuenow", Math.round((lamp.x + 1.15) / 2.3 * 100));
      var side = lamp.x < -0.4 ? "over the left" : lamp.x > 0.4 ? "over the right" : "over the middle";
      lampEl.setAttribute("aria-valuetext", side + ", " + (lamp.h > 0.7 ? "close" : lamp.h > 0.35 ? "halfway down" : "high up"));
    }
    function setLamp(x, h, dose) { lamp.x = clamp(x, -1.15, 1.15); lamp.h = clamp(h, 0, 1); moved(dose || Math.hypot(lamp.x - dosed.x, lamp.h - dosed.h) > 0.12); }

    s.on(root, "pointerdown", function (e) {
      if (served || e.button !== 0 || e.target.closest("button")) return;
      // pull from anywhere, so a finger does not have to cover the lamp
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: lamp.x, lh: lamp.h };
      root.setPointerCapture(e.pointerId); root.classList.add("is-pulling");
      moved(true);
    });
    s.on(root, "pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      setLamp(drag.lx + (e.clientX - drag.x) / R, drag.lh + (e.clientY - drag.y) / (bottom - top));
    });
    function drop(e) { if (drag && e.pointerId === drag.id) { drag = null; root.classList.remove("is-pulling"); } }
    s.on(root, "pointerup", drop); s.on(root, "pointercancel", drop);
    s.on(lampEl, "keydown", function (e) {
      var d = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key];
      if (!d) return;
      e.preventDefault(); setLamp(lamp.x + d[0], lamp.h + d[1], true);
    });

    s.on($("serve"), "click", function () {
      if (served) return;
      served = true; drag = null; changed = true; lid.t = 1;
      var v = VERDICTS[judge(zones())];
      $("verdict").textContent = v.title; $("say").textContent = v.text; $("price").textContent = v.price;
      root.classList.add("is-served"); root.classList.remove("is-pulling");
      copy.inert = true; lampEl.inert = true; wrap.inert = false;
      form.ripple(cx, servedY, 1.4);
      $("verdict").focus({ preventScroll: true });
    });
    s.on($("again"), "click", function () {
      served = false; changed = true; dosed = { x: -0.62, h: 0.3 };
      setLamp(-0.62, 0.3);
      root.classList.remove("is-served");
      copy.inert = false; lampEl.inert = false; wrap.inert = true;
      if (reduced) { fresh(); say(zones()); } else { lid.t = 0; lid.swapped = false; }   // the bun lifts and a new slice goes on
      lampEl.focus({ preventScroll: true });
    });
    s.on(global, "resize", measure);

    fresh(); measure(); setLamp(lamp.x, lamp.h); say(zones());
    root.classList.add("is-ready");
    return function () { s.end(); form.destroy(); freeContext(host); };
  }

  /* ============================== FASHION: knit from the chart ============================== */
  var FOUND = 31, RIB = 8;                                   // the row it was left at; the rib never unravels
  var PARTS = [
    { from: 1, to: 8, text: "Rib, three knit and three purl" },
    { from: 9, to: 46, text: "Body and sleeves, cables up the front" },
    { from: 47, to: 66, text: "Yoke, all three joined in one" },
    { from: 67, to: 72, text: "Neck rib, then bind off" }
  ];
  var KEY = [["knit", "Knit"], ["purl", "Purl"], ["right", "Cable right"], ["left", "Cable left"], ["live", "On the needle"]];

  var fashion = {
    id: "fashion", label: "Fashion",
    concept: "Knit from the chart: every character is a stitch, and it unravels if you stop",
    business: "Second Seam — buy, mend, resell",
    html:
      '<section class="kc" data-kc aria-labelledby="kc-title">' +
        '<div class="kc-chart" data-kc-chart aria-hidden="true"></div>' +
        '<img class="kc-cast" data-kc-cast src="assets/jumper-shadow.webp" width="297" height="328" alt="" aria-hidden="true">' +
        '<div class="kc-stage" data-kc-stage aria-hidden="true"><canvas class="af-canvas" data-af-canvas></canvas></div>' +
        '<img class="kc-real" data-kc-real src="assets/jumper.webp" width="790" height="892" alt="" aria-hidden="true">' +
        '<div class="kc-ball" data-kc-ball aria-hidden="true"><img src="assets/yarn-ball.webp" width="465" height="496" alt=""></div>' +
        '<canvas class="kc-yarn" data-kc-yarn aria-hidden="true"></canvas>' +
        '<div class="kc-needles" data-kc-needles aria-hidden="true"><img src="assets/needle.webp" width="54" height="745" alt=""><img src="assets/needle.webp" width="54" height="745" alt=""></div>' +
        '<div class="kc-scale" data-kc-scale aria-hidden="true"></div>' +
        '<div class="kc-mark" data-kc-mark aria-hidden="true"></div>' +
        '<div class="kc-sheet" data-kc-sheet>' +
          '<h1 class="kc-title" id="kc-title">Someone stopped at row&nbsp;' + FOUND + '.</h1>' +
          '<p class="kc-text">We found this jumper in a donation bag, still on the needle. Knit the rest from the chart. Put it down too long and it comes undone.</p>' +
          '<ol class="kc-parts">' + PARTS.map(function (p) { return '<li data-kc-part><span>' + p.from + '&ndash;' + p.to + '</span>' + p.text + '</li>'; }).join("") + '</ol>' +
          '<ul class="kc-key" aria-label="Chart key">' + KEY.map(function (k) { return '<li><canvas width="40" height="40" data-kc-sym="' + k[0] + '" aria-hidden="true"></canvas>' + k[1] + '</li>'; }).join("") + '</ul>' +
          '<div class="kc-work">' +
            '<p class="kc-count"><span class="kc-sr">Row </span><b data-kc-row></b><span>of 72</span></p>' +
            '<button class="kc-btn" type="button" data-kc-knit>Hold to knit</button>' +
          '</div>' +
          '<p class="kc-status" data-kc-status role="status"></p>' +
        '</div>' +
        '<div class="kc-band" data-kc-band inert>' +
          '<h2 class="kc-done" data-kc-done tabindex="-1">Bound off.</h2>' +
          '<p class="kc-text">Begun by a stranger, finished by you. Drag it or press the arrow keys to see the back.</p>' +
          '<dl class="kc-made">' +
            '<div><dt>Yarn</dt><dd>Undyed Aran wool, from the same bag</dd></div>' +
            '<div><dt>Stitch</dt><dd>Moss, rib and three cables, by hand</dd></div>' +
            '<div><dt>Size</dt><dd>Medium, 104 cm chest</dd></div>' +
          '</dl>' +
          '<div class="kc-buy"><b>£64</b><button class="kc-btn" type="button" data-kc-hold aria-pressed="false">Keep it for me</button></div>' +
          '<button class="kc-link" type="button" data-kc-again>Pull it back to row ' + FOUND + '</button>' +
        '</div>' +
      '</section>',
    start: function (host) { return withPhoto(host.querySelector("[data-kc]"), "assets/jumper-map.webp", function (photo) { return knit(host, photo); }); }
  };

  function knit(host, photo) {
    var s = scope(), reduced = isReduced(), $ = function (n) { return host.querySelector("[data-kc" + (n ? "-" + n : "") + "]"); };
    var root = $(""), sheet = $("sheet"), band = $("band"), knitBtn = $("knit"), needles = $("needles"), mark = $("mark"), scale = $("scale"), status = $("status");
    var stage = $("stage"), cast = $("cast"), real = $("real"), wool = $("ball"), yarn = $("yarn"), pen = yarn.getContext("2d"), strand = new Image();
    strand.src = "assets/yarn.webp";
    var parts = Array.prototype.slice.call(host.querySelectorAll("[data-kc-part]"));
    var J = AsciiFormScenes.jumper({ photo: photo }), V = J.values;
    var W = 0, H = 0, R = 0, cx = 0, cy = 0, doneX = 0, doneY = 0, doneR = 0, cell = 0, ball = { x: 0, y: 0 };
    var rows = FOUND, pending = 0, holding = false, holdFor = 0, loose = 0, clock = 0, shownRow = -1, shownPart = -1;
    var phase = "knit", finish = 0, proof = 0, spin = -0.26, spinV = 0, lean = 0, turning = null, changed = true;
    var light = { x: 0, y: 0 }, aim = { x: 0, y: 0, t: -1e9 }, wasIdle = false;

    function cells() {
      var c = innerWidth < 700 ? 3 : innerHeight < 900 ? 5 : 6;    // small enough for the cables to read
      return { charSpace: c, lineHeight: c, cell: [c, c], sceneScale: 1 / c };
    }
    var form = AsciiForm.mount(root, Object.assign({
      scene: J.scene, ramp: J.ramp, rampSteps: J.rampSteps, drawGlyph: J.drawGlyph, onFrame: frame,
      cellOrigin: [0, 0], rowStep: 1, originX: 0, lightDecay: 4, ink: [240, 226, 200]
    }, cells()));
    if (!form.setLight) return without(root, "The jumper is drawn with WebGL2, and this browser has it switched off.");

    host.querySelectorAll("[data-kc-sym]").forEach(function (c) {
      var x = c.getContext("2d"), id = c.getAttribute("data-kc-sym");
      x.strokeStyle = "#f7ecd6";
      AsciiFormScenes.drawStitch(x, id, 4, 40, 40);
    });

    function measure() {
      W = innerWidth; H = innerHeight;
      var wide = W >= 900, c = cells();
      if (c.charSpace !== cell) { cell = c.charSpace; form.update(c); }
      R = wide ? Math.min(W * 0.25, H * 0.42) : Math.min(W * 0.46, H * 0.265);
      cx = wide ? W * 0.665 : W * 0.48; doneX = wide ? W * 0.64 : W * 0.5;
      var box = sheet.getBoundingClientRect(), work = host.querySelector(".kc-work").getBoundingClientRect();
      cy = wide ? H * 0.455 : (host.querySelector(".kc-text").getBoundingClientRect().bottom + work.top) / 2 - R * 0.03;
      $("chart").style.left = wide ? Math.round(box.right) + "px" : "0px";
      ball.x = wide ? Math.max(cx - R * 1.12, box.right + R * 0.33) : cx - R * 0.72; ball.y = wide ? cy + R * 0.62 : Math.min(cy + R * 0.98, work.top - R * 0.36);
      var dpr = Math.min(global.devicePixelRatio || 1, 2);
      yarn.width = W * dpr; yarn.height = H * dpr; pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      // small screens: the finished piece moves up into what the label leaves free
      var free = wide ? H : H - band.offsetHeight;
      doneR = wide ? Math.min(R * 1.16, H * 0.485) : Math.min(R, free / 1.85); doneY = wide ? H * 0.47 : free * 0.52;
      light.x = cx - R; light.y = cy - R * 0.6;
      // the row numbers printed down the side of the chart
      var html = "";
      for (var r = 10; r <= 70; r += 10) html += '<span style="transform:translate3d(0,' + rowY(r).toFixed(1) + 'px,0)">' + r + "</span>";
      scale.innerHTML = html;
      scale.style.transform = "translate3d(" + Math.round(cx + R * (wide ? 1.02 : 0.93)) + "px,0,0)";
      changed = true;
    }
    function unit() { return form.toWorld(0, 0, -4)[1] * 2 / H; }
    function cutAt(r) { return J.y0 + r * J.rowHeight; }
    function rowY(r) { var at = form.toWorld(cx, cy, -4); return form.toScreen(place(AsciiForm.pose(0.15, 0, 0, facing(at)).m, R * unit(), at, 0.8, cutAt(r), 0))[1]; }

    function say(text) { if (status.textContent !== text) status.textContent = text; }
    function showRow() {
      var r = Math.floor(rows + 1e-6);
      if (r === shownRow) return;
      shownRow = r; $("row").textContent = r;
      var part = r >= J.rows ? 3 : PARTS.findIndex(function (p) { return r + 1 <= p.to; });
      if (part !== shownPart) {
        shownPart = part;
        parts.forEach(function (el, i) { el.classList.toggle("is-now", i === part); el.classList.toggle("is-past", i < part); });
        if (phase === "knit" && !loose) say(PARTS[part].text + ".");
      }
    }

    function done() {
      if (reduced) { spin = 0; }
      phase = "done"; rows = J.rows; pending = 0; stop(); showRow(); changed = true;
      root.classList.add("is-done"); sheet.inert = true; band.inert = false;
      form.ripple(cx, cy, 2);
      $("done").focus({ preventScroll: true });
    }
    function again() {
      root.classList.remove("is-done"); sheet.inert = false; band.inert = true;
      $("hold").setAttribute("aria-pressed", "false"); $("hold").textContent = "Keep it for me";
      phase = reduced ? "knit" : "frog"; changed = true;
      if (reduced) { rows = FOUND; showRow(); }
      say("Back on the needle at row " + FOUND + ".");
      knitBtn.focus({ preventScroll: true });
    }

    function paint() {
      var k = finish * finish * (3 - 2 * finish), x = cx + (doneX - cx) * k, S = (R + (doneR - R) * k) * unit();
      var pos = form.toWorld(x, cy + (doneY - cy) * k, -4), P = AsciiForm.pose((0.15 + lean * 0.12) * (1 - k), 0, spin, facing(pos));
      V.uPos = pos; V.uS = S; V.uInv.set(P.inv); V.uClock = clock;
      V.uCut = cutAt(rows); V.uLoose = loose; V.uSpool = phase === "done" ? 0 : 1;
      // the working stitch sits at the front left of the live row
      var y = clamp((rows - 46) / 20, 0, 1), a = 0.45 - 0.27 * y, b = 0.28 - 0.12 * y;
      var n = form.toScreen(place(P.m, S, pos, -a * 0.35, cutAt(rows), b * 0.92));
      var tick = holding || Math.abs(pending) > 0.2 ? Math.sin(rows * Math.PI * 2) * 9 : 0;
      needles.style.transform = "translate3d(" + n[0].toFixed(1) + "px," + n[1].toFixed(1) + "px,0) scale(" + (R / 330).toFixed(3) + ")";
      needles.firstChild.style.transform = "rotate(" + (-34 + tick).toFixed(2) + "deg)";
      needles.lastChild.style.transform = "rotate(" + (38 - tick).toFixed(2) + "deg)";
      needles.style.opacity = (1 - k).toFixed(3);
      mark.style.transform = "translate3d(" + Math.round(cx + R * (W >= 900 ? 1.02 : 0.93)) + "px," + rowY(rows).toFixed(1) + "px,0)";
      // what is not in the jumper yet is still on the ball; what is left over lies beside it at the end
      var left = (0.18 + 0.16 * (1 - rows / J.rows)) * R, bx = ball.x - R * 0.05 * k, by = ball.y;
      wool.style.transform = "translate3d(" + bx.toFixed(1) + "px," + by.toFixed(1) + "px,0) rotate(" + (reduced ? 0 : Math.sin(rows * 1.9) * 6).toFixed(2) + "deg) scale(" + (left / 232).toFixed(4) + ")";
      wool.style.opacity = W >= 900 ? 1 : (1 - k).toFixed(3);
      thread(n, [bx + R * 0.02, n[1] - R * 0.16], [bx - left * 0.3, by - left * 0.7], 1 - k);
      // the photograph the characters were taken from, laid exactly over them, and its shadow on the cloth
      var top = form.toScreen(place(P.m, S, pos, 0, 0.82, 0.1)), low = form.toScreen(place(P.m, S, pos, 0, -0.8, 0.1)), high = low[1] - top[1], wide = high * 790 / 892, turn = Math.cos(spin);
      cast.style.transform = "translate3d(" + (top[0] + R * 0.07 - wide * turn * 0.6266).toFixed(1) + "px," + (top[1] + R * 0.09 - high * 0.112).toFixed(1) + "px,0) scale(" + (wide * turn / 237).toFixed(4) + "," + (high / 268).toFixed(4) + ")";
      cast.style.clipPath = "inset(" + (9 + 82 * (1 - rows / J.rows)).toFixed(2) + "% 0 0 0)";
      var side = turn < 0 ? -1 : 1, shown = proof * proof * (3 - 2 * proof);
      real.style.transform = "translate3d(" + (top[0] - side * wide / 2).toFixed(1) + "px," + top[1].toFixed(1) + "px,0) scale(" + (side * wide / 790).toFixed(4) + "," + (high / 892).toFixed(4) + ")";
      real.style.clipPath = "inset(" + (100 - 100 * shown).toFixed(2) + "% 0 0 0)";
      stage.style.opacity = (1 - clamp((shown - 0.8) / 0.2, 0, 1)).toFixed(3);
      var z = -4 + S * 0.62, l = form.toWorld(light.x, light.y, z);
      form.setLight(l[0], l[1], z, 1.5 * Math.pow(S, 4));
    }

    /* the working yarn: a strand cut from the photograph of the ball, laid along the curve in short pieces */
    function thread(a, b, c, alpha) {
      pen.clearRect(0, 0, W, H);
      if (alpha <= 0.01 || !strand.naturalWidth) return;
      var thick = R * 0.04, tile = strand.naturalWidth, k = strand.naturalHeight / thick, long = Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1]);
      var n = Math.ceil(long / 3), pts = [], run = 0, i;
      for (i = 0; i <= n; i++) {
        var u = i / n, v = 1 - u, amp = loose * 14 * u * v * 4;
        pts.push([v * v * a[0] + 2 * u * v * b[0] + u * u * c[0] + Math.sin(u * 21 - clock * 9) * amp, v * v * a[1] + 2 * u * v * b[1] + u * u * c[1] + Math.cos(u * 17 - clock * 7) * amp * 0.5]);
      }
      pen.globalAlpha = alpha; pen.lineCap = "butt"; var dusk = pen.createLinearGradient(a[0], a[1], a[0] + (c[0] - a[0]) * 0.6, a[1]);
      dusk.addColorStop(0, "rgba(48,20,8,0)"); dusk.addColorStop(1, "rgba(48,20,8,.13)"); pen.strokeStyle = dusk;
      for (var w = 1; w < 4; w++) { pen.lineWidth = thick * (0.6 + w * 0.35); pen.beginPath(); pts.forEach(function (p) { pen.lineTo(p[0] + R * 0.02, p[1] + R * 0.03); }); pen.stroke(); }
      for (i = 0; i < n; i++) {
        var p = pts[i], q = pts[i + 1], d = Math.hypot(q[0] - p[0], q[1] - p[1]), wide = Math.min((d + 1) * k, tile), from = ((run - rows * 9) * k % tile + tile) % tile;
        pen.save(); pen.translate(p[0], p[1]); pen.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]));
        pen.drawImage(strand, Math.min(from, tile - wide), 0, wide, strand.naturalHeight, 0, -thick / 2, d + 1, thick);
        pen.restore(); run += d;
      }
      pen.globalAlpha = 1;
    }

    function frame(dt, t, info) {
      dt = Math.min(dt, 0.05);
      if (reduced) {
        if (!changed) return false;
        changed = false; finish = phase === "done" ? 1 : 0; proof = finish && Math.abs(Math.sin(spin)) < 0.02 ? 1 : 0; paint(); return true;
      }
      clock += dt;
      if (phase === "knit") {
        if (holding) { holdFor += dt; pending += dt * Math.min(7, 3 + holdFor * 3); form.wake(); }
        var step = pending * ease(10, dt);
        pending -= step;
        var before = rows;
        rows = clamp(rows + step, RIB, J.rows);
        // the engine's idle melt, given a meaning: nobody is holding the needle
        var falling = info.idle && rows > RIB;
        if (falling) {
          rows = Math.max(RIB, rows - dt * (0.4 + 2.4 * clamp(info.melt, 0, 1)));
          if (!wasIdle) say("It's coming undone. Move or press anything to catch it.");
        } else if (wasIdle) say(rows > RIB ? "Caught at row " + Math.floor(rows) + "." : "Down to the rib. It holds here.");
        wasIdle = falling;
        loose += ((falling ? 0.45 + 0.55 * clamp(info.melt, 0, 1) : step < -0.02 ? 0.5 : 0) - loose) * ease(5, dt);
        if (loose < 0.005) loose = 0;
        if (rows !== before) showRow();
        if (rows > J.rows - 0.02) done();
      } else if (phase === "frog") {
        loose += (1 - loose) * ease(6, dt); form.wake();
        rows = Math.max(FOUND, rows - dt * 26); showRow();
        if (rows <= FOUND) phase = "knit";
      } else {
        loose = 0;
        if (!turning) {
          // it comes to rest on whichever side you left it, front or back
          var side = Math.round(spin / Math.PI) * Math.PI;
          spinV += ((side - spin) * 3.4 - spinV) * ease(6, dt); spin += spinV * dt;
        }
      }
      // at rest the characters give way, row by row, to the photograph they were read from
      var still = phase === "done" && finish === 1 && !turning && Math.abs(Math.sin(spin)) < 0.012;
      proof = clamp(proof + (still ? dt / 1.7 : -dt / 0.3), 0, 1);
      finish = clamp(finish + (phase === "done" ? dt / 1.1 : -dt / 0.6), 0, 1);
      if (phase !== "done") { var home = -0.26 + Math.sin(clock * 0.4) * 0.08; spin += Math.atan2(Math.sin(home - spin), Math.cos(home - spin)) * ease(4, dt); }
      // the light rakes over the fabric by itself, or follows the cursor while it moves
      var led = t - aim.t < 2600, lx = led ? aim.x : cx + Math.cos(clock * 0.55) * R * 1.05, ly = led ? aim.y : cy - R * 0.35 + Math.sin(clock * 0.37) * R * 0.5;
      light.x += (lx - light.x) * ease(2.2, dt); light.y += (ly - light.y) * ease(2.2, dt);
      lean += ((led ? aim.y / H - 0.5 : 0) - lean) * ease(3, dt);
      paint();
      return true;
    }

    function add(n) {
      if (phase !== "knit") return;
      if (reduced) { rows = clamp(rows + n, RIB, J.rows); showRow(); changed = true; if (rows >= J.rows) done(); return; }
      pending = clamp(pending + n, -14, 14);
    }
    function hold() {
      if (phase !== "knit" || holding) return;
      if (reduced) { add(5); return; }                       // one press, five rows, no clock
      add(1);                                                // a quick tap still knits a row
      holding = true; holdFor = 0; root.classList.add("is-knitting");
    }
    function stop() { holding = false; root.classList.remove("is-knitting"); }

    s.on(root, "pointerdown", function (e) {
      if (e.button !== 0) return;
      var btn = e.target.closest("button");
      if (btn && btn !== knitBtn) return;
      (btn || root).setPointerCapture(e.pointerId);
      if (phase === "done") { turning = { id: e.pointerId, x: e.clientX, spin: spin }; return; }
      hold();
    });
    s.on(root, "pointermove", function (e) {
      aim.x = e.clientX; aim.y = e.clientY; aim.t = performance.now();
      if (turning && e.pointerId === turning.id) { spin = turning.spin + (e.clientX - turning.x) * 0.011; spinV = 0; changed = true; }
    });
    function release() { stop(); turning = null; }
    s.on(root, "pointerup", release); s.on(root, "pointercancel", release);
    s.on(root, "contextmenu", function (e) { if (holding) e.preventDefault(); });   // a long press is knitting, not a menu
    s.on(knitBtn, "keydown", function (e) { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); hold(); } });
    s.on(knitBtn, "keyup", stop); s.on(knitBtn, "blur", stop); s.on(global, "blur", release);
    // screen readers click without pressing: give them a few rows at a time
    s.on(knitBtn, "click", function (e) { if (e.detail === 0 && !holding) add(6); });
    s.on(global, "keydown", function (e) {
      if (e.target.closest && e.target.closest(".vs")) return;
      var d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      if (phase === "done") { spin += d * Math.PI / 12; spinV = 0; changed = true; } else add(d);
    });
    s.on(root, "wheel", function (e) {
      e.preventDefault();
      var px = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? H : 1);
      form.wake();
      if (phase !== "done") add(px / 50); else { spin += px * 0.002; changed = true; }
    }, { passive: false });
    s.on($("hold"), "click", function () {
      var on = this.getAttribute("aria-pressed") !== "true";
      this.setAttribute("aria-pressed", String(on)); this.textContent = on ? "Kept until Saturday" : "Keep it for me";
    });
    s.on($("again"), "click", again);
    s.on(global, "resize", measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (root.isConnected) measure(); });
    s.on(strand, "load", function () { changed = true; });

    if (reduced) knitBtn.textContent = "Knit five rows";     // a press is a step here, not a hold
    measure(); showRow();
    root.classList.add("is-ready");
    return function () { s.end(); form.destroy(); freeContext(host); };
  }

  global.AsciiFormVariants = [original, food, fashion];
})(window);
