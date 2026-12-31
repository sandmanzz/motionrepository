/*
 * Type Tunnel — a spiral of type you fall through, into the next section.
 * Rebuilt from the hero of Content Architecture (contentarchitecture.dev).
 *
 *   TypeTunnel.mount(root, { phrase, list, ... }) → { progress, dive(), measure(), destroy() }
 *
 * The tunnel is one fragment shader. Screen position becomes (angle, log radius), so a zoom is a plain
 * shift of the log axis and every ring of type stays sharp at any size. The rings are one spiral:
 *   q = log(r) / STEP − zoom − angle      ring = floor(q)      place along the text = angle + ring
 * The far end of the tunnel is a hole in the canvas; the next section lies underneath in the page.
 *
 * Scroll:  dive (panel leaves, camera flies in, hole opens) → print (timesheet and counter).
 * Hold the pointer on the tunnel for `holdMs` and let go: it dives on its own.
 */
(function (global) {
  "use strict";

  var STEP = .158;          // height of one ring on the log axis
  var CHARS = 102;          // characters per turn
  var GLYPH = [44, 72];     // atlas cell in px

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function hex(c) { c = c.trim().replace("#", ""); return [0, 2, 4].map(function (i) { return parseInt(c.substr(i, 2), 16) / 255; }); }

  var VERT = "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FRAG = "#version 300 es\nprecision highp float;out vec4 o;" +
    "uniform vec2 mid;uniform float unit,zoom,spin,hole,light,len,warp,lodK;uniform vec3 ink,paper,hot;uniform sampler2D atlas;" +
    "float h1(float n){return fract(sin(n*91.345+7.1)*47453.5453);}" +
    "float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}" +
    "void main(){" +
    " vec2 d=(gl_FragCoord.xy-mid)/unit;float r=length(d);" +
    " float a=atan(d.y,d.x)/6.2831853+.5;" +
    " a=fract(a+spin+warp*.05*log(r+.02));" +
    " float q=log(max(r,1e-4))/" + STEP + "-zoom-a;float ring=floor(q),f=q-ring;" +
    " float s=(a+ring)*" + CHARS + ".;float id=floor(s);" +
    // the type fills the middle of its ring; tops of the letters face the centre
    " float v=(f-.2)/.62;float t=0.;" +
    " float px=r*unit*" + STEP + "*.62;float lod=clamp(log2(lodK/max(px,.5)),0.,6.);" +
    " if(v>0.&&v<1.)t=textureLod(atlas,vec2(fract(s/len),v),lod).r;" +
    // letters go missing: single ones at random, and whole stretches where the noise is low
    " float keep=step(.1,h1(id))*step(.27+.2*h1(ring),n1(id*.085+3.));t*=keep;" +
    // a dotted line between the rings
    " float w=px/.62;vec2 g=vec2((fract(s*.5)-.5)*2.*r*6.2831853/" + CHARS + ".*unit,(f-.04)*w);" +
    " float dotr=clamp(w*.035,.55,3.);float dt=1.-smoothstep(dotr-.6,dotr+.6,length(g));" +
    // depth: the far rings sit in the dark until light comes up
    " float near=smoothstep(.0,1.15,r);float lum=mix(mix(.1,1.,near),1.,light);" +
    " float fade=smoothstep(2.5,9.,px);" +
    " float hotOn=step(.985,h1(floor(id/ 6.)+ring*3.));" +
    " vec3 c=mix(ink,mix(paper,hot,hotOn),t*lum*fade);c=mix(c,paper,dt*.5*lum*fade);" +
    " float cut=smoothstep(hole-1.2/unit,hole+1.2/unit,r);if(hole<=0.)cut=1.;" +
    " o=vec4(c*cut,cut);}";

  function program(gl) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (s) {
      var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    });
    gl.linkProgram(p); gl.useProgram(p);
    return p;
  }

  function drawAtlas(phrase, font) {
    var c = document.createElement("canvas"), x = c.getContext("2d");
    c.width = phrase.length * GLYPH[0]; c.height = GLYPH[1];
    x.fillStyle = "#000"; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.font = font;
    for (var i = 0; i < phrase.length; i++) x.fillText(phrase[i], (i + .5) * GLYPH[0], GLYPH[1] * .88);
    return c;
  }

  function mount(root, options) {
    var o = Object.assign({
      phrase: "TYPE TUNNEL   ",           // end it with spaces, it repeats without a seam
      list: [],                           // [{ title, rows: [[label, hours]] }]
      dive: 1.55, print: 2.1,             // scroll lengths in stage heights
      spin: .012,                         // turns per second at rest
      smooth: 9,                          // scroll lerp rate, 1/s
      holdMs: 1100, diveMs: 2100,
      format: function (n) { return "~" + String(n).padStart(2, "0"); },
      onUpdate: null                      // fn({ progress, dive, print })
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function $(s) { return root.querySelector("[data-tt-" + s + "]"); }
    var stage = root.querySelector(".tt__stage"), canvas = $("canvas"), panel = $("panel"), roll = $("roll");
    var count = $("count"), pen = $("pen"), hold = $("hold"), holdText = hold.querySelector("em"), next = root.querySelector(".tt__next");

    /* ---------- timesheet ---------- */
    var rows = [], sum = 0;
    o.list.forEach(function (w) {
      var total = w.rows.reduce(function (a, r) { return a + r[1]; }, 0);
      var h = document.createElement("p"); h.className = "tt__week";
      h.innerHTML = "<span></span><span>~" + total + " hrs</span>"; h.firstChild.textContent = w.title; roll.appendChild(h);
      w.rows.forEach(function (r) {
        var p = document.createElement("p"); p.className = "tt__row";
        p.innerHTML = "<span></span><i></i><span>" + r[1] + "</span>"; p.firstChild.textContent = r[0]; roll.appendChild(p);
        rows.push({ el: p, sum: sum += r[1], bottom: 0 });
      });
    });

    /* ---------- gl ---------- */
    var gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false }), u = {}, flat = !gl;
    root.classList.toggle("is-flat", flat);
    function upload() {
      var font = "500 " + GLYPH[1] * .94 + "px " + getComputedStyle(root).getPropertyValue("--tt-mono");
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawAtlas(o.phrase, font));
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    if (gl) {
      var p = program(gl);
      ["mid", "unit", "zoom", "spin", "hole", "light", "len", "warp", "lodK", "ink", "paper", "hot"].forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(p, "p"), 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      upload();
      var css = getComputedStyle(root);
      gl.uniform3fv(u.ink, hex(css.getPropertyValue("--tt-ink"))); gl.uniform3fv(u.paper, hex(css.getPropertyValue("--tt-paper"))); gl.uniform3fv(u.hot, hex(css.getPropertyValue("--tt-accent")));
      gl.uniform1f(u.len, o.phrase.length); gl.uniform1f(u.lodK, GLYPH[1]);
    }

    /* ---------- measure (the only layout reads) ---------- */
    var W = 1, H = 1, dpr = 1, top = 0, rest = { x: 0, y: 0 }, tall = false, printTop = 0, slotW = 0, rollH = 0;
    root.style.height = (o.dive + o.print + 1) * 100 + "vh";
    function measure() {
      W = stage.clientWidth; H = stage.clientHeight; tall = W <= 900;
      dpr = Math.min(global.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
      top = root.getBoundingClientRect().top + global.scrollY;
      // the tunnel rests in the middle of whatever the panel leaves free
      rest = tall ? { x: W / 2, y: (H - panel.offsetHeight) / 2 } : { x: (W + panel.offsetWidth) / 2, y: H * .5 };
      rollH = roll.offsetHeight; slotW = pen.parentNode.clientWidth - pen.offsetWidth;
      rows.forEach(function (r) { r.bottom = r.el.offsetTop + r.el.offsetHeight + 18; });
      printTop = roll.querySelector(".tt__head").offsetHeight + 1;
      drawn = -1; if (flat) drawFlat();
    }

    // no WebGL2: the spiral is drawn once, letter by letter
    function drawFlat() {
      var x = canvas.getContext("2d"), css = getComputedStyle(root), n = CHARS * 14, unit = Math.min(W, H) * .5; if (!x) return;
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = css.getPropertyValue("--tt-ink"); x.fillRect(0, 0, W, H); x.fillStyle = css.getPropertyValue("--tt-paper"); x.textAlign = "center";
      for (var i = 0; i < n; i++) { var a = i / CHARS * Math.PI * 2, r = unit * .17 * Math.exp(STEP * i / CHARS), s = r * Math.PI * 2 / CHARS; if (s < 2) continue; x.save(); x.translate(rest.x + Math.cos(a) * r, rest.y + Math.sin(a) * r); x.rotate(a + Math.PI / 2); x.font = "500 " + (s * 1.55).toFixed(1) + "px " + css.getPropertyValue("--tt-mono"); x.fillText(o.phrase[i % o.phrase.length], 0, 0); x.restore(); }
    }

    /* ---------- state ---------- */
    var prog = 0, target = 0, drawn = -1, spin = 0, speed = 0, warp = 0, charge = 0, held = false, raf = 0, last = 0, seen = true, alive = true;
    var shown = -1, now = -1, mouse = null, label = { x: 0, y: 0 }, flight = 0;

    function renderPrint(p) {
      // rows come out one at a time: quick push, short rest
      var x = p * rows.length, i = Math.min(rows.length - 1, Math.floor(x)), f = smooth(0, .55, x - i);
      if (p >= 1) f = 1;
      var from = i ? rows[i - 1].bottom : printTop, bottom = p <= 0 || !rows.length ? printTop : from + (rows[i].bottom - from) * f;
      roll.style.transform = "translate3d(0," + (rollH - bottom).toFixed(1) + "px,0)";
      pen.style.transform = "translate3d(" + (slotW * (.5 - .5 * Math.cos(x * Math.PI * 1.7))).toFixed(1) + "px,0,0)";
      var at = p <= 0 ? -1 : i, val = at < 0 ? 0 : Math.round((i ? rows[i - 1].sum : 0) + (rows[i].sum - (i ? rows[i - 1].sum : 0)) * f);
      if (at !== now) { if (rows[now]) rows[now].el.classList.remove("is-now"); if (rows[at]) rows[at].el.classList.add("is-now"); now = at; }
      if (val !== shown) { count.textContent = o.format(val); shown = val; }
    }

    function render() {
      var total = o.dive + o.print, at = prog * total, d = clamp(at / o.dive, 0, 1), pr = clamp((at - o.dive - .12) / (o.print - .3), 0, 1);
      var leave = smooth(0, .42, d);
      if (d !== drawn) {
        panel.style.transform = tall ? "translate3d(0," + leave * 101 + "%,0)" : "translate3d(" + leave * -101 + "%,0,0)";
        panel.style.visibility = leave >= 1 ? "hidden" : "visible";
        canvas.style.visibility = d >= 1 ? "hidden" : "visible";
        next.style.visibility = d > .4 ? "visible" : "hidden";
      }
      drawn = d;
      renderPrint(pr);
      if (d < 1 && gl) {
        var mx = rest.x + (W / 2 - rest.x) * leave, my = rest.y + (H / 2 - rest.y) * leave, unit = Math.min(W, H) * .5;
        var open = clamp((d - .42) / .58, 0, 1), far = Math.hypot(W, H) / 2 / unit * 1.03;
        var hole = open > 0 ? far * Math.pow(open, 1.45) : 0;
        // the rings travel with the rim of the hole, so it reads as the end of the same tunnel
        var zoom = (Math.log(hole + .2) - Math.log(.2)) / STEP + d * 5 - charge * 1.6;
        gl.uniform2f(u.mid, mx * dpr, (H - my) * dpr); gl.uniform1f(u.unit, unit * dpr);
        gl.uniform1f(u.zoom, zoom); gl.uniform1f(u.spin, spin); gl.uniform1f(u.hole, hole);
        gl.uniform1f(u.light, Math.max(smooth(.1, .5, d), charge * .8)); gl.uniform1f(u.warp, warp + charge * 2.4);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      } else if (flat) canvas.style.clipPath = d > .42 ? "inset(0 0 " + (d - .42) / .58 * 100 + "% 0)" : "none";
      if (o.onUpdate) o.onUpdate({ progress: prog, dive: d, print: pr });
    }

    function frame(t) {
      raf = 0; if (!alive) return;
      var dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
      var before = prog;
      prog += (target - prog) * (reduced ? 1 : 1 - Math.exp(-o.smooth * dt));
      if (Math.abs(target - prog) < 2e-5) prog = target;
      var v = dt ? (prog - before) / dt : 0;
      speed += (clamp(v * 1.6, -.6, .6) - speed) * (1 - Math.exp(-6 * dt));
      charge = clamp(charge + (held ? dt * 1000 / o.holdMs : -dt * 2.6), 0, 1);
      warp += (speed * 3 - warp) * (1 - Math.exp(-5 * dt));
      if (!reduced) spin = (spin + dt * (o.spin + speed * .5 + charge * charge * .55)) % 1;
      if (mouse) {
        label.x += (mouse.x - label.x) * (1 - Math.exp(-14 * dt)); label.y += (mouse.y - label.y) * (1 - Math.exp(-14 * dt));
        hold.style.transform = "translate3d(" + label.x.toFixed(1) + "px," + label.y.toFixed(1) + "px,0)";
      }
      var over = mouse && drawn < .3; hold.classList.toggle("is-on", !!over);
      if (over) {
        hold.style.setProperty("--tt-charge", charge.toFixed(3));
        var text = held ? charge < 1 ? "Keep holding" : "Let go" : "Press and hold";
        if (holdText.textContent !== text) holdText.textContent = text;
      }
      render();
      // the tunnel turns by itself while it is visible; afterwards frames only run on scroll
      if (seen && !document.hidden && ((prog * (o.dive + o.print) < o.dive && !reduced && gl) || prog !== target || charge > 0)) raf = requestAnimationFrame(frame); else last = 0;
    }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }
    function onScroll() { target = clamp((global.scrollY - top) / Math.max(1, root.offsetHeight - H), 0, 1); wake(); }

    /* ---------- hold, let go, fly ---------- */
    function dive() {
      var y0 = global.scrollY, y1 = top + (root.offsetHeight - H) * (o.dive + .12) / (o.dive + o.print), t0 = 0;
      cancelAnimationFrame(flight);
      if (reduced) { global.scrollTo(0, y1); return; }
      flight = requestAnimationFrame(function step(t) {
        t0 = t0 || t; var k = clamp((t - t0) / o.diveMs, 0, 1), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        global.scrollTo({ top: y0 + (y1 - y0) * e, behavior: "instant" });
        if (k < 1) flight = requestAnimationFrame(step);
      });
    }
    function stopFlight() { cancelAnimationFrame(flight); }
    function onMove(e) { var r = stage.getBoundingClientRect(), first = !mouse; mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; if (first) label = { x: mouse.x, y: mouse.y }; wake(); }
    function onDown(e) { if (e.button || drawn > .3) return; onMove(e); held = true; wake(); }
    function onUp() { if (!held) return; held = false; if (charge >= 1) dive(); wake(); }
    function onLeave() { mouse = null; held = false; wake(); }
    function onCancel() { held = false; mouse = null; }
    var HANDS = ["wheel", "touchstart", "keydown"], button = $("dive");
    canvas.addEventListener("pointermove", onMove); canvas.addEventListener("pointerdown", onDown); canvas.addEventListener("pointerleave", onLeave); canvas.addEventListener("pointercancel", onCancel);
    global.addEventListener("pointerup", onUp); button.addEventListener("click", dive);
    HANDS.forEach(function (n) { global.addEventListener(n, stopFlight, { passive: true }); });
    global.addEventListener("scroll", onScroll, { passive: true });

    var ro = new ResizeObserver(function () { measure(); onScroll(); }); ro.observe(stage);
    var io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }); io.observe(root);
    document.addEventListener("visibilitychange", wake);
    measure(); onScroll(); prog = target; render(); wake();
    if (document.fonts) document.fonts.load("500 60px 'Geist Mono'").then(function () { return document.fonts.ready; }).then(function () { if (!alive) return; if (gl) upload(); measure(); wake(); });

    return {
      get progress() { return prog; }, dive: dive, measure: measure,
      destroy: function () {
        alive = false; cancelAnimationFrame(raf); stopFlight(); ro.disconnect(); io.disconnect();
        global.removeEventListener("scroll", onScroll); global.removeEventListener("pointerup", onUp); document.removeEventListener("visibilitychange", wake);
        HANDS.forEach(function (n) { global.removeEventListener(n, stopFlight); });
        canvas.removeEventListener("pointermove", onMove); canvas.removeEventListener("pointerdown", onDown); canvas.removeEventListener("pointerleave", onLeave); canvas.removeEventListener("pointercancel", onCancel);
        button.removeEventListener("click", dive);
        roll.querySelectorAll(".tt__week,.tt__row").forEach(function (n) { n.remove(); });
        if (gl && gl.getExtension("WEBGL_lose_context")) gl.getExtension("WEBGL_lose_context").loseContext();
      }
    };
  }

  global.TypeTunnel = { mount: mount };
})(window);
