/*
 * Wave Wall — pictures on one long strip that runs past in a dark room and bends in a slow wave, lit by a single lamp.
 * Rebuilt from the homepage of Jesper Landberg (jesperlandberg.com).
 *
 *   WaveWall.mount(root, { items, ... }) → { index, go(i), destroy() }
 *
 * The wave stands still in the room; the pictures travel through it. So depth is a function of the place on screen,
 * z = A · cos(k·x + φ), and each picture bends only while it passes. The same mesh is drawn three times:
 * once for the wall, once upside down for the polished floor, and a thin strip with the title under the frame.
 */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mod(a, n) { return ((a % n) + n) % n; }
  function out(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 4); }

  var WAVE = "uniform vec4 wave;float bend(float x){return wave.x*cos(x*wave.y+wave.z)+wave.w*sin(x*wave.y*.5);}";
  var VS = "#version 300 es\nin vec2 p;out vec2 uv;out vec3 w;out float slope;uniform vec4 box;uniform vec3 cam;uniform float flip,open;" + WAVE +
    "void main(){uv=p*.5+.5;float x=box.x+p.x*.5*box.z;float y=box.y+p.y*.5*box.w*open;float z=bend(x);slope=(bend(x+.01)-z)*100.;" +
    " y=mix(y,-y-1.36,flip);w=vec3(x,y,z);float d=cam.y-z;gl_Position=vec4(x*cam.x/cam.z,(y+.06)*cam.x+d*.02,0.,d);}";
  var FS = "#version 300 es\nprecision highp float;in vec2 uv;in vec3 w;in float slope;out vec4 o;uniform sampler2D pic;uniform vec4 box;uniform float flip,lamp,strip,hover;" +
    "void main(){vec2 q=(uv-.5)*box.zw;vec2 b=abs(q)-box.zw*.5+.055;float d=length(max(b,0.))+min(max(b.x,b.y),0.)-.055;float a=strip>.5?1.:1.-smoothstep(-fwidth(d),0.,d);" +
    " vec2 t=vec2(uv.x,1.-uv.y);vec4 c=texture(pic,t);" +
    // the lamp hangs in front of the middle, a little to the left; the side of the wave that turns away gets less
    " float l=exp(-pow(abs(w.x+.12)*1.02,2.6));float top=mix(.62,1.12,smoothstep(-.6,.55,w.y));float turn=clamp(1.-slope*slope*.35+slope*-.12,0.,1.2);" +
    " float k=(.075+l*1.02)*mix(top,1.,strip)*turn*lamp+hover*.05;vec3 col=c.rgb*k;" +
    " if(strip>.5){a=c.a*min(1.,k*1.5+.12);col=vec3(1.);}" +
    " if(flip>.5){float depth=(-.68-w.y);a*=.3*exp(-depth*3.4);}" +
    " o=vec4(col*a,a);}";
  // floor: lines in perspective, fading out from under the lamp
  var FLOORV = "#version 300 es\nin vec2 p;out vec2 uv;void main(){uv=p;gl_Position=vec4(p,0.,1.);}";
  var FLOORF = "#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;uniform vec3 cam;uniform float shift,lamp;" +
    "float line(float v){float f=abs(fract(v-.5)-.5);return 1.-smoothstep(0.,1.4,f/max(fwidth(v),1e-4));}" +
    "void main(){float s=(-.02-uv.y);vec3 c=vec3(.018);if(s>.0){float d=.86*cam.x/ (s+.0001)*.62;vec2 g=vec2(uv.x*cam.z*d/cam.x,cam.y-d);float n=max(line((g.x+shift)*3.),line(g.y*3.));" +
    " float f=exp(-length(g*vec2(.62,.5))*1.05);c+=vec3(.95,.93,.88)*n*f*.2*lamp;c+=vec3(1.,.95,.86)*f*.035*lamp;}" +
    " c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5)*.012;o=vec4(c,1.);}";

  function mount(root, options) {
    var o = Object.assign({
      items: [],                 // [{ title, by, src, text, font: "600 {s}px X", size, ink, at: [x, y] }]
      gap: .07,                  // between pictures, in picture heights
      depth: .3, bend: 1.55,     // height of the wave and how tight it is
      drift: .07,                // pictures per second while nobody touches it
      wheel: true, autoplay: true
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches, N = o.items.length;
    function $(s) { return root.querySelector("[data-ww-" + s + "]"); }
    var canvas = $("canvas"), card = $("card"), h2 = card.querySelector("h2"), par = card.querySelector("p"), prev = $("prev"), next = $("next"), gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
    var pos = 0, goal = 0, vel = 0, shown = -1, held = null, auto = o.autoplay && !reduced, raf = 0, then = 0, alive = true, seen = true, born = reduced ? 9 : 0, clock = 0, wait = 0, settle = 0, over = -1;

    function show(i) { if (i === shown) return; shown = i; card.classList.add("is-off"); clearTimeout(wait); wait = setTimeout(function () { h2.textContent = o.items[i].title; par.textContent = o.items[i].by || ""; card.classList.remove("is-off"); }, reduced ? 0 : 170); }
    function go(i) { auto = false; goal = i; wake(); }
    function near(i) { var k = Math.round(goal); return k + mod(i - k + N / 2, N) - N / 2; }
    function back() { go(Math.round(goal) - 1); } function forth() { go(Math.round(goal) + 1); }
    function onKey(e) { if (e.key === "ArrowLeft") back(); else if (e.key === "ArrowRight") forth(); else return; e.preventDefault(); }
    prev.addEventListener("click", back); next.addEventListener("click", forth); root.addEventListener("keydown", onKey);
    function unbind() { prev.removeEventListener("click", back); next.removeEventListener("click", forth); root.removeEventListener("keydown", onKey); clearTimeout(wait); }

    if (!gl) {
      var flat = document.createElement("div"); flat.className = "ww__flat"; o.items.forEach(function (it) { var m = new Image(); m.src = it.src; m.alt = it.title; flat.appendChild(m); }); root.insertBefore(flat, card); show(0);
      wake = function () { var i = mod(Math.round(goal), N), m = flat.children[i]; flat.scrollTo({ left: m.offsetLeft - (flat.clientWidth - m.offsetWidth) / 2, behavior: "smooth" }); show(i); };
      return { get index() { return shown; }, go: function (i) { go(near(i)); }, destroy: function () { unbind(); flat.remove(); } };
    }

    /* ---------- gl ---------- */
    function build(vs, fs, names) {
      var p = gl.createProgram(), u = {}; [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) { var h = gl.createShader(s[0]); gl.shaderSource(h, s[1]); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); });
      gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); }); return { p: p, u: u };
    }
    var wall = build(VS, FS, ["box", "cam", "flip", "open", "wave", "pic", "lamp", "strip", "hover"]), floor = build(FLOORV, FLOORF, ["cam", "shift", "lamp"]);
    var SEG = 48, grid = []; for (var g = 0; g <= SEG; g++) grid.push(-1 + 2 * g / SEG, -1, -1 + 2 * g / SEG, 1);
    var strip = gl.createBuffer(), quad = gl.createBuffer(); gl.enableVertexAttribArray(0); gl.bindBuffer(gl.ARRAY_BUFFER, strip); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(grid), gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    var aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    function fill(t, src) { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
    var dark = document.createElement("canvas"); dark.width = dark.height = 2; dark.getContext("2d").fillStyle = "#1a1917"; dark.getContext("2d").fillRect(0, 0, 2, 2);
    var pics = o.items.map(function (it, i) {
      var t = gl.createTexture(), l = gl.createTexture(), im = new Image(); fill(t, dark); var r = { pic: t, label: l, it: it, im: im, at: 9 };
      im.onload = function () { if (alive) { paint(r); if (r.at === 9) r.at = born; wake(); } }; im.src = it.src; label(r); return r;
    });
    // photo and title share one texture, cut to the shape the screens have at this window size
    function paint(r) {
      if (!r.im.naturalWidth) return; var c = document.createElement("canvas"), x = c.getContext("2d"), h = c.height = 800, w = c.width = Math.round(h * PW / PH), it = r.it, iw = r.im.naturalWidth, ih = r.im.naturalHeight, k = Math.max(w / iw, h / ih); x.drawImage(r.im, (w - iw * k) * (it.focus == null ? .5 : it.focus), (h - ih * k) / 2, iw * k, ih * k);
      if (it.text) { var f = it.size * h, m; x.font = it.font.replace("{s}", f.toFixed(0)); m = x.measureText(it.text).width; if (m > w - 110) { f *= (w - 110) / m; x.font = it.font.replace("{s}", f.toFixed(0)); } x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillStyle = it.ink; m = x.measureText(it.text); x.fillText(it.text, clamp(it.at[0] * w, m.width / 2 + 55, w - m.width / 2 - 55), it.at[1] * h + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }
      fill(r.pic, c);
    }
    function label(r) { var c = document.createElement("canvas"), x = c.getContext("2d"); c.width = 1024; c.height = 64; x.font = "500 38px 'Schibsted Grotesk', sans-serif"; x.textBaseline = "middle"; x.fillStyle = "#fff"; x.fillText(r.it.title, 34, 34); fill(r.label, c); }

    var W = 1, H = 1, PW = 1.6, PH = 1, STEP = 1.67, cam = [1.7, 2, 1.7], shape = null;
    function size() {
      var dpr = Math.min(global.devicePixelRatio || 1, 2); W = root.clientWidth; H = root.clientHeight; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); gl.viewport(0, 0, canvas.width, canvas.height);
      var asp = W / H, tall = asp < .9; PW = tall ? 1.02 : 1.6; PH = tall ? 1.24 : 1; STEP = PW + o.gap; if (shape !== tall) { shape = tall; pics.forEach(paint); } cam = [1.7, Math.max(1.7 * PW / (2 * asp * (tall ? .84 : .56)), tall ? 1.7 * PH : 1.62) + o.depth, asp]; if (!raf) render();
    }
    function sheet(r, x, open, flip, lamp, stripOn, hot) {
      var u = wall.u; gl.uniform4f(u.box, x, stripOn ? -PH / 2 - .075 : 0, PW, stripOn ? PW / 16 : PH); gl.uniform1f(u.flip, flip); gl.uniform1f(u.open, stripOn ? 1 : open); gl.uniform1f(u.lamp, lamp); gl.uniform1f(u.strip, stripOn ? 1 : 0); gl.uniform1f(u.hover, hot || 0);
      gl.bindTexture(gl.TEXTURE_2D, stripOn ? r.label : r.pic); gl.drawArrays(gl.TRIANGLE_STRIP, 0, SEG * 2 + 2);
    }
    function render() {
      var lamp = out((born - .25) / 1.6), i0 = Math.round(pos), fast = clamp(Math.abs(vel) * .05, 0, .16);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.useProgram(floor.p); gl.uniform3f(floor.u.cam, cam[0], cam[1], cam[2]); gl.uniform1f(floor.u.shift, mod(pos * STEP, 1)); gl.uniform1f(floor.u.lamp, lamp); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.useProgram(wall.p); gl.bindBuffer(gl.ARRAY_BUFFER, strip); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.uniform3f(wall.u.cam, cam[0], cam[1], cam[2]);
      gl.uniform4f(wall.u.wave, o.depth + fast, o.bend, .35 + (reduced ? 0 : Math.sin(clock * .35) * .35), .1);
      for (var pass = 0; pass < 3; pass++) for (var k = -3; k <= 3; k++) {
        var n = i0 + k, r = pics[mod(n, N)], open = Math.max(.012, out((born - .35 - Math.abs(k) * .13) / 1.1)), wide = out((born - Math.abs(k) * .1) / .5); if (wide <= 0) continue;
        sheet(r, (n - pos) * STEP, open, pass === 0 ? 1 : 0, lamp, pass === 2, pass === 1 && over === n ? 1 : 0);
      }
    }

    /* ---------- moving ---------- */
    function frame(now) {
      raf = 0; if (!alive) return; var dt = Math.min(.05, (now - (then || now)) / 1000); then = now; clock += dt; if (born < 9) born += dt;
      if (auto && !held && born > 2) goal += o.drift * dt; if (!held && settle > 0 && (settle -= dt) <= 0) goal = Math.round(goal);
      var was = pos; pos += (goal - pos) * (reduced ? 1 : 1 - Math.exp(-6 * dt)); if (Math.abs(goal - pos) < 1e-4) pos = goal; if (dt) vel += ((pos - was) / dt - vel) * .2; show(mod(Math.round(pos), N)); render();
      if (seen && !document.hidden && (!reduced || pos !== goal || held)) raf = requestAnimationFrame(frame); else then = 0;
    }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }
    // screen x → number of the picture there: walk along the wall and project it
    function pick(px) { var want = (px / W * 2 - 1), best = 0, d = 9; for (var x = -4; x <= 4; x += .03) { var z = o.depth * Math.cos(x * o.bend + .35) + .1 * Math.sin(x * o.bend * .5), sx = x * cam[0] / cam[2] / (cam[1] - z), e = Math.abs(sx - want); if (e < d) { d = e; best = x; } } return Math.round(pos + best / STEP); }
    function down(e) { if (e.button || e.target.closest("a,button")) return; held = { x: e.clientX, from: goal, moved: 0, id: e.pointerId, v: 0, t: e.timeStamp, last: e.clientX }; auto = false; wake(); }
    function move(e) {
      if (!held) { if (e.pointerType === "mouse") { var y = e.clientY - root.getBoundingClientRect().top; over = y > H * .2 && y < H * .75 ? pick(e.clientX) : -99; } return; }
      var dx = e.clientX - held.x; held.moved = Math.max(held.moved, Math.abs(dx)); if (held.moved > 5 && !root.classList.contains("is-held")) { root.classList.add("is-held"); root.setPointerCapture(held.id); } goal = held.from - dx / W * (W < 800 ? 1.25 : 2); var dtt = Math.max(1, e.timeStamp - held.t); held.v = held.v * .7 + (e.clientX - held.last) / dtt * .3; held.t = e.timeStamp; held.last = e.clientX;
    }
    function up(e) { if (!held) return; var h = held; held = null; root.classList.remove("is-held"); if (h.moved < 6) { if (e.type === "pointerup") { var r = root.getBoundingClientRect(), y = e.clientY - r.top; if (y > H * .2 && y < H * .75) goal = pick(e.clientX - r.left); } return; } goal = Math.round(goal - h.v * .55); wake(); }
    function onWheel(e) { if (!o.wheel || e.ctrlKey) return; e.preventDefault(); auto = false; var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; goal += clamp(d * (e.deltaMode ? 20 : 1), -160, 160) / 620; settle = .22; wake(); }
    root.addEventListener("pointerdown", down); root.addEventListener("pointermove", move); root.addEventListener("pointerup", up); root.addEventListener("pointercancel", up); root.addEventListener("wheel", onWheel, { passive: false }); document.addEventListener("visibilitychange", wake);
    var ro = new ResizeObserver(size); ro.observe(root); var io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }); io.observe(root);
    size(); wake(); if (document.fonts) Promise.all(o.items.map(function (it) { return it.font ? document.fonts.load(it.font.replace("{s}", "40"), it.text) : 0; }).concat(document.fonts.load("500 38px 'Schibsted Grotesk'"))).then(function () { if (alive) { pics.forEach(function (r) { paint(r); label(r); }); wake(); } }, function () {});

    return {
      get index() { return mod(Math.round(goal), N); }, go: function (i) { go(near(i)); },
      destroy: function () { alive = false; cancelAnimationFrame(raf); unbind(); ro.disconnect(); io.disconnect(); root.removeEventListener("pointerdown", down); root.removeEventListener("pointermove", move); root.removeEventListener("pointerup", up); root.removeEventListener("pointercancel", up); root.removeEventListener("wheel", onWheel); document.removeEventListener("visibilitychange", wake); var x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); }
    };
  }

  global.WaveWall = { mount: mount };
})(window);
