/*
 * Deck Forms — one deck of soft cards that keeps changing shape: a ribbon that rolls up into a ring,
 * uncoils into a wall, peels off again into a small carousel.
 * Rebuilt from the homepage of Premotio (premotio.com), with raw WebGL2.
 *
 *   DeckForms.mount(root, { items, ... }) → { progress, show(i), measure(), destroy() }
 *
 * A form is a function: card number → pose { p: [x,y,z], q: quaternion, h: height, bend, haze, a: opacity }.
 * Changing form means blending two poses per card, each card on its own slightly later clock, with a lift
 * in the middle of the flight. To add a form, write one more function.
 *
 * World units: the stage is 2 high at z = 0, the camera sits at z = CAM.
 */
(function (global) {
  "use strict";

  var CAM = 4, RATIO = 5 / 7, SEG = 14, MARGIN = .16;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * v * (v * (v * 6 - 15) + 10); }
  function expoOut(t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); }

  /* ---------- quaternions [x, y, z, w] ---------- */
  function axis(x, y, z, a) { var s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; }
  function mul(a, b) {
    return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
      a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  }
  function slerp(a, b, t) {
    var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = d < 0 ? -1 : 1; d *= s;
    var x = 1 - t, y = t; if (d < .9995) { var o = Math.acos(d), n = Math.sin(o); x = Math.sin((1 - t) * o) / n; y = Math.sin(t * o) / n; }
    y *= s; return [a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y, a[3] * x + b[3] * y];
  }
  function turn(q, v) {
    var x = q[0], y = q[1], z = q[2], w = q[3], a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]);
    return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a];
  }

  var VERT = "#version 300 es\nprecision highp float;in vec2 g;uniform vec3 pos;uniform vec4 q,cam;uniform float h,bend,flut;out vec2 uv;out vec3 nor;" +
    "vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}" +
    "void main(){uv=g*(1.+" + MARGIN.toFixed(2) + ");vec2 s=uv*vec2(" + RATIO.toFixed(5) + ",1.)*h*.5;" +
    " float b=bend/h+1e-4,a=s.x*b;vec3 v=vec3(sin(a)/b,s.y,(1.-cos(a))/b+flut*h*sin(uv.y*2.4)*.16);" +
    " nor=rot(q,vec3(-sin(a),0.,cos(a)));v=rot(q,v)+pos;" +
    " gl_Position=vec4(v.x*cam.x/cam.y,v.y*cam.x,(cam.x-v.z)*.98-.4,cam.x-v.z);gl_Position.xy+=cam.zw*gl_Position.w;}";
  // each colour channel gets its own offset and softness, so far cards melt into red and blue at the rims
  var FRAG = "#version 300 es\nprecision highp float;in vec2 uv;in vec3 nor;out vec4 o;uniform sampler2D pic;uniform float haze,alpha,px;uniform vec2 dir;uniform vec3 paper;uniform vec4 clip;" +
    "vec2 c(vec2 p,float soft){vec2 b=vec2(" + RATIO.toFixed(5) + ",1.);vec2 d=abs(p*b)-b+.055;float s=length(max(d,0.))+min(max(d.x,d.y),0.)-.055;return vec2(1.-smoothstep(-soft,soft,s),0.);}" +
    "void main(){if(gl_FragCoord.x>clip.x||gl_FragCoord.y<clip.y)discard;" +
    " float back=gl_FrontFacing?0.:1.;float soft=px+haze*.085;vec2 k=dir*haze*.075;vec3 col,cov;float lod=haze*4.6;" +
    " for(int i=0;i<3;i++){vec2 p=uv+k*float(i-1);cov[i]=c(p,soft).x;vec2 t=clamp(p*.5+.5,.002,.998);t.x=mix(t.x,1.-t.x,back);" +
    "  float v=0.;for(int j=-1;j<=1;j++)v+=textureLod(pic,vec2(t.x,1.-t.y)+dir*float(j)*haze*.03,lod)[i];col[i]=v/3.;}" +
    " float lit=.84+.16*abs(nor.z)+.05*nor.y;col*=lit;" +
    " float m=max(cov.x,max(cov.y,cov.z));if(m*alpha<.01)discard;" +
    " o=vec4(col*cov+paper*(m-cov),m)*alpha;}";

  function mount(root, options) {
    var o = Object.assign({
      items: [],                                   // [{ title, by, src, bg, ink, cut }]
      cards: 40,                                   // cards in the deck; pictures repeat
      length: 4.6,                                 // scroll length in stage heights
      toWall: [.1, .4], toCarousel: [.6, .86],     // parts of the scroll where the deck changes form
      font: "'Schibsted Grotesk'", serif: "'Instrument Serif'",
      smooth: 7, onUpdate: null
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function $(s) { return root.querySelector("[data-df-" + s + "]"); }
    var stage = root.querySelector(".df__stage"), canvas = $("canvas"), hero = $("hero"), wallText = $("wall"), list = $("list");
    var N = o.cards, M = o.items.length, gl = canvas.getContext("webgl2", { alpha: true, antialias: false }), U = {}, tex = [], count = 0, flat = gl ? null : canvas.getContext("2d"), faces = [];
    root.classList.toggle("is-flat", !gl);

    var buttons = o.items.map(function (it, i) {
      var li = document.createElement("li"), b = document.createElement("button"), s = document.createElement("span");
      b.type = "button"; b.append(it.title, s); s.textContent = it.by || ""; b.addEventListener("click", function () { show(i); }); li.appendChild(b); list.appendChild(li); return b;
    });

    /* ---------- faces: picture (full or cut out on a colour) plus a line of type ---------- */
    function face(it, img) {
      var c = document.createElement("canvas"), x = c.getContext("2d"), w = c.width = 500, h = c.height = 700;
      x.fillStyle = it.bg || "#d8d8dc"; x.fillRect(0, 0, w, h);
      if (img) {
        var k = it.cut ? Math.min(w * it.cut / img.width, h * .74 / img.height) : Math.max(w / img.width, h / img.height);
        if (it.cut) { x.shadowColor = "rgba(0,0,0,.28)"; x.shadowBlur = 34; x.shadowOffsetY = 20; }
        x.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2 + (it.cut ? 34 : 0), img.width * k, img.height * k); x.shadowColor = "transparent";
      }
      x.fillStyle = it.ink || "#fff"; x.textBaseline = "alphabetic"; x.font = "72px " + o.serif + ", serif"; x.fillText(it.by || "", 30, 88);
      x.font = "500 21px " + o.font + ", sans-serif"; x.fillText(it.title, 32, h - 32); x.textAlign = "right"; x.fillText("Twelvefold", w - 32, h - 32);
      return c;
    }
    function upload(i, src) {
      gl.bindTexture(gl.TEXTURE_2D, tex[i] || (tex[i] = gl.createTexture()));
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    function load() {
      var pics = o.items.map(function (it) { return new Promise(function (ok) { var m = new Image(); m.onload = function () { ok(m); }; m.onerror = function () { ok(null); }; m.src = it.src; }); });
      var fonts = document.fonts ? Promise.all([document.fonts.load("72px " + o.serif), document.fonts.load("500 20px " + o.font)]) : Promise.resolve();
      return Promise.all([Promise.race([fonts.catch(function () {}), new Promise(function (r) { setTimeout(r, 2500); })])].concat(pics)).then(function (r) {
        if (alive) o.items.forEach(function (it, i) { var f = face(it, r[i + 1]); if (gl) upload(i, f); else faces[i] = f; });
      });
    }

    if (gl) {
      var pr = gl.createProgram();
      [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (s) { var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(pr, sh); });
      gl.linkProgram(pr); gl.useProgram(pr);
      ["pos", "q", "cam", "h", "bend", "flut", "haze", "alpha", "px", "dir", "paper", "clip"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
      var strip = []; for (var s = 0; s <= SEG; s++) { var gx = -1 + 2 * s / SEG; for (var r = 0; r < 7; r++) strip.push(gx, -1 + r / 3); }
      var idx = []; for (s = 0; s < SEG; s++) for (r = 0; r < 6; r++) { var a0 = s * 7 + r; idx.push(a0, a0 + 7, a0 + 1, a0 + 1, a0 + 7, a0 + 8); }
      count = idx.length;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(pr, "g"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      var bg = getComputedStyle(root).getPropertyValue("--df-bg").trim(); gl.uniform3f(U.paper, parseInt(bg.substr(1, 2), 16) / 255, parseInt(bg.substr(3, 2), 16) / 255, parseInt(bg.substr(5, 2), 16) / 255);
      o.items.forEach(function (it, i) { upload(i, face(it, null)); });
    }

    /* ---------- measure ---------- */
    var W = 1, H = 1, dpr = 1, asp = 1, top = 0, tall = false, wallH = 0, listH = 0;
    root.style.height = (o.length + 1) * 100 + "vh";
    function measure() {
      W = stage.clientWidth; H = stage.clientHeight; asp = W / H; tall = W <= 800; dpr = Math.min(global.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
      top = root.getBoundingClientRect().top + global.scrollY; wallH = wallText.offsetHeight; listH = list.offsetHeight;
    }

    /* ---------- the forms ---------- */
    var clock = 0, dealt = reduced ? 9 : 0, spin = 0, spinTo = null, front = -1;
    function ring(i) {                             // pages of a round book, standing on edge
      var k = tall ? .72 : 1, a = i / N * Math.PI * 2 + clock * .22 + (1 - expoOut(clamp(dealt / 2.6, 0, 1))) * 3, R = .56 * k;
      var tilt = axis(1, 0, 0, .27), q = mul(tilt, axis(0, 1, 0, -a)), p = turn(tilt, [Math.cos(a) * R, 0, Math.sin(a) * R]);
      return { p: [p[0], p[1] - (tall ? .05 : .14), p[2]], q: q, h: .74 * k, bend: .55, haze: .42 * Math.pow(Math.abs(Math.sin(a)), 6), a: 1 };
    }
    function ribbon(i, u) {                        // the way in: a long S from the top right corner
      var x = mix(asp * 1.5, -asp * .45, u) + Math.sin(u * 5) * .2, y = 1.7 - 2.5 * u + Math.sin(u * 6.3) * .5, z = Math.sin(u * 4 + 1) * .7;
      return { p: [x, y, z], q: mul(axis(0, 0, 1, -.5 + u), axis(0, 1, 0, u * 9 + i * .05)), h: .6, bend: 1.1, haze: .8 * (1 - u), a: 1 };
    }
    var COLS = 5, ROWS = Math.ceil(N / COLS);
    function wall(i) {                             // a leaning grid that keeps sliding up
      var h = tall ? .52 : .74, sx = h * RATIO * 1.13, sy = h * 1.09, c = i % COLS, r = Math.floor(i / COLS), span = ROWS * sy;
      var y = (r + .5) * sy - span / 2 + ((c % 2) * .5) * sy + clock * .05; y = ((y + span / 2) % span + span) % span - span / 2;
      var q = mul(axis(1, 0, 0, -.62), axis(0, 0, 1, .42)), p = turn(q, [(c - (COLS - 1) / 2) * sx, y, 0]);
      var d = Math.hypot(p[0], p[1] * 1.1), e = Math.abs(y) / (span / 2);
      return { p: [p[0] - (tall ? 0 : asp * .53), p[1] + (tall ? .52 : 0), p[2] - .15], q: q, h: h, bend: .05, haze: .5 * smooth(.95, 1.7, d), a: 1 - smooth(.9, 1, e) };
    }
    function carousel(i) {                         // twelve faces outwards, the rest falls back into the distance
      var k = tall ? .62 : 1, cx = tall ? 0 : asp * .47, cy = tall ? .36 : 0;
      if (i >= M) { var g = i * 2.4; return { p: [cx + Math.cos(g) * 2.6 - 1.2, cy + Math.sin(g) * 1.2 + .5, -9], q: mul(axis(0, 1, 0, g), axis(1, 0, 0, .8)), h: .5, bend: .6, haze: .9, a: 0 }; }
      var a = i / M * Math.PI * 2 + spin, tilt = axis(1, 0, 0, .13), R = .84 * k, p = turn(tilt, [Math.sin(a) * R, 0, Math.cos(a) * R]);
      return { p: [cx + p[0], cy + p[1], p[2] - .4], q: mul(tilt, axis(0, 1, 0, a)), h: .52 * k, bend: -.4, haze: .5 * smooth(.2, -1, Math.cos(a)), a: 1 };
    }
    function blend(A, B, t, lift) {
      if (t <= 0) return A; if (t >= 1) return B;
      var s = Math.sin(Math.PI * t) * lift;
      return { p: [mix(A.p[0], B.p[0], t), mix(A.p[1], B.p[1], t) + s * .45, mix(A.p[2], B.p[2], t) + s * .5], q: slerp(A.q, B.q, t), h: mix(A.h, B.h, t), bend: mix(A.bend, B.bend, t) + s * 1.1, flut: s * .9, haze: mix(A.haze, B.haze, t), a: mix(A.a, B.a, t) };
    }
    // progress of one card inside a change of form: the first card starts at 0, the last one lands at 1
    function own(p, order) { return smooth(0, 1, (p - order * .55) / .45); }

    function pose(i, w, c) {
      var u = clamp((dealt - i * .028) / 1.5, 0, 1), P;
      if (c <= 0 || w < 1) { P = ring(i); if (u < 1) P = blend(ribbon(i, u), P, smooth(.45, 1, u), 0); if (dealt < i * .028) P.a = 0; }
      if (w > 0) { var W2 = wall(i), t = own(w, ((i * 1) % N) / N); P = P ? blend(P, W2, t, .8) : W2; }
      if (c > 0) P = blend(P, carousel(i), own(c, i < M ? .25 + .75 * i / M : (i % 7) / 9), i < M ? .9 : .2);
      return P;
    }

    /* ---------- frame ---------- */
    var prog = 0, target = 0, raf = 0, last = 0, alive = true, seen = true, ready = false, vel = 0;
    function fadeText(el, v, y) { el.style.opacity = v.toFixed(3); el.style.visibility = v > .01 ? "visible" : "hidden"; el.style.transform = "translate3d(0," + y.toFixed(1) + "px,0)"; el.inert = v < .5; }
    function render() {
      var w = clamp((prog - o.toWall[0]) / (o.toWall[1] - o.toWall[0]), 0, 1), c = clamp((prog - o.toCarousel[0]) / (o.toCarousel[1] - o.toCarousel[0]), 0, 1);
      if (reduced) { w = Math.round(w); c = Math.round(c); }
      fadeText(hero, (1 - smooth(.02, .1, prog)) * smooth(.5, 1.5, dealt), -40 * smooth(.02, .1, prog));
      var tw = smooth(.86, 1, w) * (1 - smooth(0, .07, c)); fadeText(wallText, tw, -wallH / 2 + 40 * (1 - smooth(.86, 1, w)));
      fadeText(list, smooth(.62, .96, c), -listH / 2 + 30 * (1 - smooth(.62, .96, c)));
      var at = ((Math.round(-spin / (Math.PI * 2) * M) % M) + M) % M; if (at !== front) { if (buttons[front]) buttons[front].removeAttribute("aria-current"); if (buttons[at]) buttons[at].setAttribute("aria-current", "true"); front = at; }
      if (gl) {
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        // the edge of the wall panel slides in as the last cards land
        var edge = smooth(.66, 1, w) * (1 - smooth(0, .3, c));
        gl.uniform4f(U.cam, CAM, asp, 0, 0); gl.uniform4f(U.clip, tall ? 1e5 : canvas.width * mix(1.02, .5, edge), tall ? canvas.height * mix(-.02, .47, edge) : -1, 0, 0);
        var set = []; for (var i = 0; i < N; i++) { var P = pose(i, w, c); if (P.a > .01 && P.p[2] < CAM - .3) { P.i = i; set.push(P); } }
        set.sort(function (a, b) { return a.p[2] - b.p[2]; });
        set.forEach(function (P) {
          var d = CAM / (CAM - P.p[2]), sx = P.p[0] * d / asp, sy = P.p[1] * d, len = Math.hypot(sx, sy) || 1, rim = smooth(.7, 1.25, Math.max(Math.abs(sx), Math.abs(sy)));
          gl.bindTexture(gl.TEXTURE_2D, tex[P.i % M]);
          gl.uniform3fv(U.pos, P.p); gl.uniform4fv(U.q, P.q); gl.uniform1f(U.h, P.h); gl.uniform1f(U.bend, P.bend); gl.uniform1f(U.flut, (P.flut || 0) + clamp(vel, -1, 1) * .25);
          gl.uniform1f(U.haze, clamp(Math.max(P.haze, rim * .7), 0, 1)); gl.uniform2f(U.dir, sx / len, sy / len); gl.uniform1f(U.alpha, P.a); gl.uniform1f(U.px, 3 / (P.h * d * H * dpr / 2));
          gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
        });
      } else if (flat) renderFlat(w, c);
      if (o.onUpdate) o.onUpdate({ progress: prog, wall: w, carousel: c });
    }
    // no WebGL2: the same poses, each card drawn flat through its two turned axes
    function renderFlat(w, c) {
      flat.setTransform(1, 0, 0, 1, 0, 0); flat.clearRect(0, 0, canvas.width, canvas.height); var set = [], edge = smooth(.66, 1, w) * (1 - smooth(0, .3, c));
      flat.save(); flat.beginPath(); if (tall) flat.rect(0, 0, canvas.width, canvas.height * mix(1.02, .53, edge)); else flat.rect(0, 0, canvas.width * mix(1.02, .5, edge), canvas.height); flat.clip();
      for (var i = 0; i < N; i++) { var P = pose(i, w, c); if (P.a > .01 && P.p[2] < CAM - .3 && faces[i % M]) { P.i = i; set.push(P); } }
      set.sort(function (a, b) { return a.p[2] - b.p[2]; }).forEach(function (P) {
        var k = CAM / (CAM - P.p[2]) * H / 2 * dpr, X = turn(P.q, [1, 0, 0]), Y = turn(P.q, [0, 1, 0]), h = P.h * k; flat.globalAlpha = P.a;
        flat.setTransform(X[0] * h * RATIO, -X[1] * h * RATIO, -Y[0] * h, Y[1] * h, canvas.width / 2 + P.p[0] * k, canvas.height / 2 - P.p[1] * k); flat.drawImage(faces[P.i % M], -.5, -.5, 1, 1);
      });
      flat.restore();
    }
    function frame(t) {
      raf = 0; if (!alive) return; var dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
      if (!reduced) { clock += dt; if (ready) dealt += dt; }
      var b = prog; prog += (target - prog) * (reduced ? 1 : 1 - Math.exp(-o.smooth * dt)); if (Math.abs(target - prog) < 1e-5) prog = target;
      vel += (((dt ? (prog - b) / dt : 0) * 3) - vel) * (1 - Math.exp(-8 * dt));
      if (spinTo !== null) { spin += (spinTo - spin) * (1 - Math.exp(-5 * dt)); if (Math.abs(spinTo - spin) < .001) { spin = spinTo; if (reduced) spinTo = null; } } else if (!reduced) spin -= dt * .16;
      render();
      if (seen && !document.hidden && (!reduced || prog !== target || spinTo !== null)) raf = requestAnimationFrame(frame); else last = 0;
    }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }
    function show(i) { var full = Math.PI * 2, want = -i / M * full; spinTo = want + Math.round((spin - want) / full) * full; wake(); }
    function release() { spinTo = null; }
    function onScroll() { target = clamp((global.scrollY - top) / Math.max(1, root.offsetHeight - H), 0, 1); wake(); }
    global.addEventListener("scroll", onScroll, { passive: true }); document.addEventListener("visibilitychange", wake); list.addEventListener("pointerleave", release);
    var ro = new ResizeObserver(function () { measure(); onScroll(); }); ro.observe(stage); ro.observe(wallText); ro.observe(list);
    var io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }); io.observe(root);
    measure(); onScroll(); prog = target; if (prog > .05) dealt = 9; render(); wake();
    load().then(function () { ready = true; if (alive) { measure(); wake(); } });

    return {
      get progress() { return prog; }, show: show, measure: measure,
      destroy: function () {
        alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); list.textContent = "";
        global.removeEventListener("scroll", onScroll); document.removeEventListener("visibilitychange", wake); list.removeEventListener("pointerleave", release);
        if (gl && gl.getExtension("WEBGL_lose_context")) gl.getExtension("WEBGL_lose_context").loseContext();
      }
    };
  }

  global.DeckForms = { mount: mount };
})(window);
