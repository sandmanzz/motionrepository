/*
 * Foil Deck — a small deck of dark cards whose lines are printed in holographic foil: tilt them and the colours run.
 * Rebuilt from the card stack of Playback 2026 (playback.design/2026).
 *
 *   FoilDeck.mount(root, { cards, ... }) → { index, draw(), destroy() }
 *
 * Every card is one quad with two textures: what is printed in ink, and a mask of what is printed in foil. In the mask, red is
 * "foil here" and green / red is a phase, so neighbouring cells catch the light at different moments. Colour comes from
 * place on the card + tilt, brightness from a band that sweeps over it. Only lines are foil; the ground stays dark.
 */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function mod(a, n) { return ((a % n) + n) % n; }
  function ease(t) { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function out(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 4); }
  var TW = 700, TH = 1000, PI = Math.PI;

  var VS = "#version 300 es\nin vec2 p;out vec2 uv;uniform vec3 pos,rot;uniform vec2 size;uniform float asp,grow;const float D=4.;" +
    "void main(){uv=p*.5*grow+.5;vec3 v=vec3(p*.5*size*grow,0.);float c=cos(rot.x),s=sin(rot.x);v=vec3(v.x,v.y*c-v.z*s,v.y*s+v.z*c);c=cos(rot.y);s=sin(rot.y);v=vec3(v.x*c+v.z*s,v.y,-v.x*s+v.z*c);c=cos(rot.z);s=sin(rot.z);v=vec3(v.x*c-v.y*s,v.x*s+v.y*c,v.z);v+=pos;gl_Position=vec4(v.x*D/asp,v.y*D,0.,D-v.z);}";
  var FS = "#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;uniform sampler2D ink,foil,inkB,foilB;uniform vec3 rot;uniform vec2 size;uniform float shade,mode,reveal;" +
    "float box(vec2 q,float r){vec2 b=abs(q)-size*.5+r;return length(max(b,0.))+min(max(b.x,b.y),0.)-r;}" +
    "void main(){vec2 q=(uv-.5)*size;float d=box(q,.045);if(mode>.5){float a=1.-smoothstep(-.1,.13,d);o=vec4(vec3(.09,.055,.03)*a*shade,a*shade);return;}" +
    " vec2 t=vec2(gl_FrontFacing?uv.x:1.-uv.x,1.-uv.y);vec3 c;vec2 f;if(gl_FrontFacing){c=texture(ink,t).rgb;f=texture(foil,t).rg;}else{c=texture(inkB,t).rgb;f=texture(foilB,t).rg;}" +
    " float ph=f.r>.02?f.g/f.r:0.;vec2 a=vec2(sin(rot.y),sin(rot.x));if(!gl_FrontFacing)a.x=-a.x;" +
    " float w=dot(uv,vec2(.55,.95));float hue=w*1.15+a.x*1.9+a.y*1.5+ph*.55;vec3 rain=.5+.5*cos(6.2832*(hue+vec3(0.,.34,.67)));rain=mix(vec3(1.,.93,.8),rain*1.12,.62);" +
    " float band=.5+.5*sin(w*7.-a.x*13.-a.y*9.+ph*5.);float g=.56+pow(band,2.2)*.8;" +
    " float on=smoothstep(0.,.18,reveal*1.25-(1.-t.y)*.0-t.y);c+=(rain*g-c*.6)*f.r*on;" +
    // lacquer: one soft streak over ink and foil alike
    " float gl=exp(-pow((dot(uv-.5,vec2(.86,.5))-a.x*1.6+a.y*.9+.18)*4.2,2.));c+=gl*.075;c*=shade;c+=smoothstep(-.007,-.001,d)*.12;float al=1.-smoothstep(-fwidth(d),0.,d);o=vec4(c*al,al);}";

  function mount(root, options) {
    var o = Object.assign({
      cards: [],               // [{ title, no, text, more, src, cut, window: "arch" | "round", base: [light, dark] }]
      font: "serif",
      tilt: .3,                // radians the front card turns with the pointer
      time: 1.15,              // seconds for one draw
      onDraw: null
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches, N = o.cards.length;
    function $(s) { return root.querySelector("[data-fd-" + s + "]"); }
    var canvas = $("canvas"), say = $("say"), button = $("draw"), h2 = say.querySelector("h2"), par = say.querySelector("p"), gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
    var index = 0, alive = true, timer = 0;
    function tell(now, at) { var card = o.cards[at == null ? index : at]; say.classList.add("is-off"); clearTimeout(timer); timer = setTimeout(function () { h2.textContent = card.text; par.textContent = card.more || ""; say.classList.remove("is-off"); }, now || reduced ? 0 : 420); if (o.onDraw) o.onDraw(at == null ? index : at); }

    /* ---------- printing ---------- */
    function pair() { return [0, 1].map(function () { var c = document.createElement("canvas"); c.width = TW; c.height = TH; return c; }); }
    function foilInk(ph) { return "rgb(255," + Math.round(clamp(ph, 0, 1) * 255) + ",0)"; }
    function ground(x, base) { var g = x.createRadialGradient(TW / 2, TH * .4, 40, TW / 2, TH * .5, TH * .72); g.addColorStop(0, base[0]); g.addColorStop(1, base[1]); x.fillStyle = g; x.fillRect(0, 0, TW, TH); }
    function frameLines(f) { f.strokeStyle = foilInk(.1); f.lineWidth = 3.5; f.beginPath(); f.roundRect(26, 26, TW - 52, TH - 52, 26); f.stroke(); f.strokeStyle = foilInk(.55); f.lineWidth = 1.6; f.beginPath(); f.roundRect(38, 38, TW - 76, TH - 76, 18); f.stroke(); }
    function star(f, x, y, r, ph) { f.fillStyle = foilInk(ph); f.beginPath(); for (var i = 0; i < 8; i++) { var a = i * PI / 4, q = i % 2 ? r * .24 : r; f.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } f.fill(); }
    function hole(x, kind) { x.beginPath(); if (kind === "round") x.arc(TW / 2, 432, 246, 0, PI * 2); else { x.moveTo(112, 768); x.lineTo(112, 372); x.arc(TW / 2, 372, TW / 2 - 112, PI, 0); x.lineTo(TW - 112, 768); x.closePath(); } }
    function face(card, img) {
      var c = pair(), x = c[0].getContext("2d"), f = c[1].getContext("2d"), round = card.window === "round", cy = round ? 432 : 372, r0 = round ? 246 : TW / 2 - 112; ground(x, card.base); f.fillStyle = "#000"; f.fillRect(0, 0, TW, TH);
      // rays behind the window, every one with its own phase
      f.save(); f.beginPath(); f.roundRect(38, 38, TW - 76, TH - 76, 18); f.clip(); var rays = 72; for (var i = 0; i < rays; i++) { var a = i / rays * PI * 2, s = r0 + 22, e = i % 3 ? s + 34 + (i % 2) * 26 : 900; f.strokeStyle = foilInk((i * .618) % 1); f.lineWidth = i % 3 ? 2.4 : 1.5; f.beginPath(); f.moveTo(TW / 2 + Math.cos(a) * s, cy + Math.sin(a) * s); f.lineTo(TW / 2 + Math.cos(a) * e, cy + Math.sin(a) * e); f.stroke(); }
      f.fillStyle = "#000"; f.fillRect(0, 786, TW, TH); f.fillRect(TW / 2 - 66, 40, 132, 62); if (!round) { f.save(); f.translate(TW / 2, 440); f.scale(1.075, 1.045); f.translate(-TW / 2, -440); hole(f, "arch"); f.fill(); f.restore(); } f.restore();
      // the picture
      x.save(); hole(x, card.window); x.clip(); if (card.cut) { var g = x.createRadialGradient(TW / 2, cy - 30, 10, TW / 2, cy, 270); g.addColorStop(0, "#f4ead6"); g.addColorStop(.55, "#cdb892"); g.addColorStop(1, "#7d6741"); x.fillStyle = g; x.fillRect(0, 0, TW, TH); }
      if (img && img.naturalWidth) { var w = img.naturalWidth, h = img.naturalHeight, k; if (card.cut) { k = Math.min(376 / w, 376 / h); x.shadowColor = "#1a0f05aa"; x.shadowBlur = 26; x.shadowOffsetY = 20; x.drawImage(img, TW / 2 - w * k / 2, cy - h * k / 2, w * k, h * k); x.shadowColor = "transparent"; } else { k = Math.max((TW - 224) / w, 634 / h); x.drawImage(img, TW / 2 - w * k / 2, 451 - h * k / 2, w * k, h * k); } }
      var v = x.createRadialGradient(TW / 2, 440, 170, TW / 2, 440, 420); v.addColorStop(0, "#0000"); v.addColorStop(1, "#000a"); x.fillStyle = v; x.fillRect(0, 0, TW, TH); x.restore();
      f.strokeStyle = foilInk(.3); f.lineWidth = 5; hole(f, card.window); f.stroke(); f.save(); f.translate(TW / 2, round ? 432 : 440); f.scale(1.035, round ? 1.035 : 1.026); f.translate(-TW / 2, round ? -432 : -440); f.strokeStyle = foilInk(.8); f.lineWidth = 1.8; hole(f, card.window); f.stroke(); f.restore();
      frameLines(f); f.textAlign = "center"; f.textBaseline = "alphabetic"; f.fillStyle = foilInk(.2); f.font = "700 40px '" + o.font + "', serif"; f.fillText(card.no, TW / 2, 90); f.font = "700 82px '" + o.font + "', serif"; f.fillText(card.title, TW / 2, 888); star(f, TW / 2, 930, 14, .5); star(f, TW / 2 - 40, 930, 8, .8); star(f, TW / 2 + 40, 930, 8, .1); star(f, 78, 80, 15, .4); star(f, TW - 78, 80, 15, .9); return c;
    }
    // the back: a grid of outlined cells, each with a different figure and phase
    function reverse() {
      var c = pair(), x = c[0].getContext("2d"), f = c[1].getContext("2d"); ground(x, ["#1a2148", "#090c20"]); f.fillStyle = "#000"; f.fillRect(0, 0, TW, TH); frameLines(f); var nx = 5, ny = 8, m = 62, w = (TW - m * 2) / nx, h = (TH - m * 2) / ny;
      for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var px = m + i * w, py = m + j * h, k = (i * 3 + j * 5) % 7, ph = (i * .37 + j * .61) % 1, mx = px + w / 2, my = py + h / 2; f.strokeStyle = foilInk(ph); f.lineWidth = 2.2; f.beginPath(); f.roundRect(px + 5, py + 5, w - 10, h - 10, 12); f.stroke(); if (k < 2) star(f, mx, my, 32, ph); else if (k < 4) { for (var q = 1; q < 4; q++) { f.beginPath(); f.arc(mx, my, q * 11, 0, PI * 2); f.stroke(); } } else if (k === 4) { f.fillStyle = foilInk(ph); f.beginPath(); f.arc(mx, my, 27, .6, 5.1); f.arc(mx + 12, my - 4, 21, 4.7, .75, true); f.fill(); } else { f.beginPath(); for (q = -3; q <= 3; q++) { f.moveTo(mx + q * 11, py + 22); f.lineTo(mx + q * 11, py + h - 22); } f.stroke(); } }
      return c;
    }
    function load(card, done) { var im = new Image(); im.onload = im.onerror = function () { if (alive) done(im); }; im.src = card.src; return im; }

    /* ---------- without WebGL2 ---------- */
    if (!gl) {
      var flat = document.createElement("canvas"); flat.className = "fd__flat"; flat.width = TW; flat.height = TH; root.insertBefore(flat, say); canvas.style.display = "none";
      var gold = function () { var card = o.cards[index]; load(card, function (im) { var c = face(card, im), x = flat.getContext("2d"), d = c[1].getContext("2d"), px = d.getImageData(0, 0, TW, TH); for (var i = 0; i < px.data.length; i += 4) { px.data[i + 3] = px.data[i]; px.data[i] = 226; px.data[i + 1] = 196; px.data[i + 2] = 140; } d.putImageData(px, 0, 0); x.drawImage(c[0], 0, 0); x.drawImage(c[1], 0, 0); }); };
      var next = function () { index = (index + 1) % N; gold(); tell(); }; button.addEventListener("click", next); flat.addEventListener("click", next); tell(true); (document.fonts ? document.fonts.load("700 40px '" + o.font + "'") : Promise.resolve()).then(gold, gold);
      return { get index() { return index; }, draw: next, destroy: function () { alive = false; clearTimeout(timer); button.removeEventListener("click", next); flat.remove(); canvas.style.display = ""; } };
    }

    /* ---------- gl ---------- */
    var prog = gl.createProgram(), u = {}; [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (s) { var h = gl.createShader(s[0]); gl.shaderSource(h, s[1]); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(prog, h); });
    gl.bindAttribLocation(prog, 0, "p"); gl.linkProgram(prog); gl.useProgram(prog); ["pos", "rot", "size", "asp", "grow", "ink", "foil", "inkB", "foilB", "shade", "mode", "reveal"].forEach(function (n) { u[n] = gl.getUniformLocation(prog, n); });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    ["ink", "foil", "inkB", "foilB"].forEach(function (n, i) { gl.uniform1i(u[n], i); }); var aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    function fill(t, src) { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
    var deck = o.cards.map(function () { return [gl.createTexture(), gl.createTexture()]; }), backs = [gl.createTexture(), gl.createTexture()], ready = 0;
    function print() { reverse().forEach(function (c, k) { fill(backs[k], c); }); o.cards.forEach(function (card, i) { load(card, function (im) { face(card, im).forEach(function (c, k) { fill(deck[i][k], c); }); ready++; if (ready === N && born < 0) { born = reduced ? 9 : 0; if (reduced) { told = true; tell(true); } } wake(); }); }); }

    var W = 1, H = 1, asp = 1, tall = false, size = [.84, 1.2], base = [0, -.13], born = -1, told = false, clock = 0, going = -1, queue = 0, raf = 0, then = 0, seen = true, aim = [0, 0], tilt = [0, 0], over = false;
    function measure() { var dpr = Math.min(global.devicePixelRatio || 1, 2); W = root.clientWidth; H = root.clientHeight; asp = W / H; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); gl.viewport(0, 0, canvas.width, canvas.height); tall = W <= 800; var h = tall ? Math.min(.92, asp * 2 * .74 / .7) : Math.min(1.3, asp * 2 * .36 / .7); size = [h * .7, h]; base = tall ? [0, .79 - h / 2 - .2] : [0, -.1]; wake(); }
    function quad(i, p, r, shade, mode, reveal) {
      gl.uniform3f(u.pos, p[0], p[1], p[2]); gl.uniform3f(u.rot, r[0], r[1], r[2]); gl.uniform1f(u.shade, shade); gl.uniform1f(u.mode, mode); gl.uniform1f(u.grow, mode ? 1.5 : 1); gl.uniform1f(u.reveal, reveal);
      if (!mode) [deck[i][0], deck[i][1], backs[0], backs[1]].forEach(function (t, k) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function render() {
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (born < 0) return; gl.uniform2f(u.size, size[0], size[1]); gl.uniform1f(u.asp, asp);
      var t = going < 0 ? 0 : clamp(going, 0, 1), list = [], lift = size[1] * .047;
      for (var k = 0; k < N; k++) {
        var i = mod(index + k, N), at = k - ease(clamp(t * 1.6 - .35, 0, 1)), enter = out((born - .1 - (N - k) * .085) / 1.15), p, r, z = -k;
        if (k === 0 && t > 0) {
          // the drawn card leaves over the top, turns once around and slides in behind the others
          var e = ease(t), arc = Math.sin(PI * e); p = [arc * size[0] * (tall ? .16 : .84), base[1] + arc * size[1] * (tall ? .4 : .22) + lift * (N - 1) * e, arc * .55 - .13 * (N - 1) * e]; r = [arc * -.22, e * PI * 2, arc * -.16]; if (e > .5) z = -N;
        } else { p = [0, base[1] + lift * at, -.13 * at]; r = [0, 0, Math.sin(i * 2.4) * .018 * Math.min(1, Math.max(0, at))]; }
        var amount = clamp(1 - Math.abs(at), 0, 1) * (k ? 1 : 1 - Math.min(1, t * 4)) + clamp(at, 0, 1) * .3; r = [r[0] + tilt[1] * amount, r[1] + tilt[0] * amount, r[2]]; p = [p[0] + base[0], p[1] - (1 - enter) * 2.3, p[2]];
        if (k === 0 && born < 9) { var flip = 1 - ease((born - 1.05) / 1.0); r[1] += flip * PI; p[2] += Math.sin(PI * flip) * .45; }
        list.push({ i: i, p: p, r: r, z: z, shade: k === 0 && t > 0 ? 1 : mix(1, .5, clamp(at / 5, 0, 1)), at: at });
      }
      list.sort(function (a, b) { return a.z - b.z; }).forEach(function (c) { quad(c.i, [c.p[0], c.p[1] - .05, c.p[2] - .06], [0, c.r[1], c.r[2]], .34, 1, 1); quad(c.i, c.p, c.r, c.shade, 0, reduced ? 2 : clamp((born - .9) / 1.6, 0, 1.2) * 1.2); });
    }
    function frame(now) {
      raf = 0; if (!alive) return; var dt = Math.min(.05, (now - (then || now)) / 1000); then = now; clock += dt; if (born >= 0 && born < 9) { born += dt; if (!told && born > 1.7) { told = true; tell(true); } }
      if (going >= 0) { going += dt / (reduced ? .001 : o.time); if (going >= 1) { going = -1; index = (index + 1) % N; if (queue) { queue--; start(); } } }
      // with no pointer on it the deck breathes, so the foil is never dead
      var idle = reduced ? 0 : 1, ax = over ? aim[0] * o.tilt : Math.sin(clock * .7) * .13 * idle, ay = over ? aim[1] * o.tilt * .8 : Math.sin(clock * .53 + 1) * .09 * idle, q = reduced ? 1 : 1 - Math.exp(-(over ? 9 : 3) * dt); tilt[0] += (ax - tilt[0]) * q; tilt[1] += (ay - tilt[1]) * q; render();
      if (seen && !document.hidden && (!reduced || going >= 0)) raf = requestAnimationFrame(frame); else then = 0;
    }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }
    function start() { going = 0; tell(false, (index + 1) % N); }
    function draw() { if (born < 1.8) return; if (going >= 0) queue = Math.min(2, queue + 1); else start(); wake(); }
    function inside(e) { var r = root.getBoundingClientRect(), x = ((e.clientX - r.left) / W * 2 - 1) * asp, y = 1 - (e.clientY - r.top) / H * 2; aim = [clamp(x / size[0] * 1.6, -1, 1), clamp(-(y - base[1]) / size[1] * 1.6, -1, 1)]; return Math.abs(x) < size[0] / 2 && Math.abs(y - base[1]) < size[1] / 2 + .1; }
    function move(e) { var hit = inside(e); over = e.pointerType !== "mouse" ? hit : Math.abs(aim[0]) < 1 || hit; root.classList.toggle("is-over", hit); wake(); }
    function leave() { over = false; root.classList.remove("is-over"); }
    function tap(e) { if (inside(e)) draw(); }
    root.addEventListener("pointermove", move); root.addEventListener("pointerleave", leave); canvas.addEventListener("click", tap); button.addEventListener("click", draw); document.addEventListener("visibilitychange", wake);
    var ro = new ResizeObserver(measure); ro.observe(root); var io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }); io.observe(root);
    say.classList.add("is-off"); measure(); (document.fonts ? document.fonts.load("700 40px '" + o.font + "'", "The Cat") : Promise.resolve()).then(print, print);

    return {
      get index() { return index; }, draw: draw,
      destroy: function () { alive = false; cancelAnimationFrame(raf); clearTimeout(timer); ro.disconnect(); io.disconnect(); root.removeEventListener("pointermove", move); root.removeEventListener("pointerleave", leave); canvas.removeEventListener("click", tap); button.removeEventListener("click", draw); document.removeEventListener("visibilitychange", wake); root.classList.remove("is-over"); var x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); }
    };
  }

  global.FoilDeck = { mount: mount };
})(window);
