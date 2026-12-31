/*
 * Wind Cloth — pieces of cloth blow across a landscape as you scroll, each with a line of type printed on it, and end up on the washing line.
 * Rebuilt from the drifting leaves of Lettra (lettra.dev).
 *
 *   WindCloth.mount(root, { cloths, ... }) → { index, progress, destroy() }
 *
 * One cloth is a grid of 72 × 56 points pushed about by four waves running away from the wind. The vertex shader evaluates
 * the same function at two neighbouring points to get the true surface direction, and light, sheen and the glow of
 * the sky through the weave all come from that. Pinned to the line, the waves grow from nothing at the top edge.
 */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function part(v, a, b) { return clamp((v - a) / (b - a), 0, 1); }

  var VS = "#version 300 es\nin vec2 p;out vec2 uv;out vec3 n;out vec3 w;uniform vec3 pos,rot;uniform vec2 size;uniform float asp,t,amp,pin,seed;const float D=4.;" +
    "vec3 sheet(vec2 q){float hang=(.5-q.y);float a=amp*mix(1.,hang*hang*1.1+hang*.25,pin);float x=q.x*size.x,y=q.y*size.y;" +
    " float z=sin(x*4.1+y*1.7-t*2.3+seed)*.5+sin(x*7.3-y*3.1-t*3.7+seed*2.)*.2+sin(y*5.2+x*2.2-t*1.9+seed*3.)*.3+sin(x*13.+y*7.-t*6.1)*.045;" +
    " float c=cos(x*4.1+y*1.7-t*2.3+seed);z+=pin*.35*sin(x*9.+seed)*hang;return vec3(x-c*a*.24,y-abs(z)*a*.1,z*a);}" +
    "mat3 turn(vec3 r){float a=cos(r.x),b=sin(r.x),c=cos(r.y),d=sin(r.y),e=cos(r.z),f=sin(r.z);return mat3(e,f,0,-f,e,0,0,0,1)*mat3(c,0,-d,0,1,0,d,0,c)*mat3(1,0,0,0,a,b,0,-b,a);}" +
    "void main(){uv=p*.5+.5;vec2 q=p*.5;vec3 v=sheet(q),dx=sheet(q+vec2(.004,0.))-v,dy=sheet(q+vec2(0.,.004))-v;mat3 m=turn(rot);n=m*cross(dx,dy);w=m*v+pos;float d=D-w.z;gl_Position=vec4(w.x*D/asp,w.y*D,(d-4.)*.2*d,d);}";
  var FS = "#version 300 es\nprecision highp float;in vec2 uv;in vec3 n;in vec3 w;out vec4 o;uniform sampler2D fabric,print;uniform float scale,gloss,shade,fade;uniform vec3 ink;uniform vec2 size;" +
    "void main(){vec2 t=uv*size*scale;vec3 c=texture(fabric,t).rgb;float l0=dot(c,vec3(.33));vec3 N=normalize(n);bool back=!gl_FrontFacing;if(back)N=-N;" +
    // the weave stands up a little: tilt the surface by the slope of the photo's brightness
    " vec2 g=vec2(dot(texture(fabric,t+vec2(.004,0.)).rgb,vec3(.33))-l0,dot(texture(fabric,t+vec2(0.,.004)).rgb,vec3(.33))-l0);N=normalize(N-vec3(g*1.6*(1.-texture(print,vec2(uv.x,1.-uv.y)).b),0.));" +
    " float k=texture(print,vec2(uv.x,1.-uv.y)).r*(back?.38:.94);vec4 pr=texture(print,vec2(uv.x,1.-uv.y));if(!back){c*=1.-.5*pr.g*(1.-pr.b);c=mix(c,vec3(.93,.87,.75)*(.93+l0*.06),smoothstep(.45,.55,pr.b));float s2=pr.b*(1.-pr.b)*4.;c*=1.-s2*.35;}c=mix(c,ink*(.72+l0*.55),k);vec2 e=min(uv,1.-uv)*size;float hem=smoothstep(.026,.03,min(e.x,e.y));float st=smoothstep(.0012,0.,abs(min(e.x,e.y)-.028));c*=mix(.86,1.,hem);c*=1.-st*.28;" +
    " vec3 L=normalize(vec3(-.55,.62,.62));float d=dot(N,L);float lit=max(d*.72+.28,0.);vec3 V=normalize(vec3(-w.xy,4.-w.z));float sp=pow(max(dot(N,normalize(L+V)),0.),mix(18.,34.,gloss))*mix(.05,.5,gloss);" +
    " vec3 sky=vec3(.52,.57,.74),sun=vec3(1.18,.94,.76);vec3 col=c*(sky*.52*(.6+.4*N.y)+sun*lit*1.02);col+=c*c*vec3(1.,.55,.34)*max(-d+.1,0.)*.5;col+=sun*sp;o=vec4(mix(col*shade,vec3(.72,.55,.6),fade),1.);}";
  // the line: a thin strip with a twist drawn on it
  var LV = "#version 300 es\nin vec2 p;out vec2 uv;uniform float asp,y,sag,thick,shift;void main(){uv=vec2(p.x*asp,p.y);float x=p.x*1.02;gl_Position=vec4(x+shift,y-sag*(1.-x*x)+p.y*thick,0.,1.);}";
  var LF = "#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;uniform float thick;void main(){float s=.5+.5*sin((uv.x/thick*.55+uv.y*.9)*3.1416);float r=sqrt(max(0.,1.-uv.y*uv.y));o=vec4(mix(vec3(.34,.27,.24),vec3(.98,.9,.78),r*(.35+.65*s)*(.62+.38*uv.y)),1.);}";

  function mount(root, options) {
    var o = Object.assign({
      cloths: [],               // [{ text, ink, src, scale, gloss, label, title, note }]
      extra: null,              // fabric for the small unprinted pieces in the distance
      font: "serif",
      start: .55, travel: 1, end: 1.7,       // scroll in stage heights: before the first, per cloth, the washing line
      dwell: .42,               // share of a cloth's scroll in which it hangs before you
      wind: 1,                  // speed of the waves
      smooth: 6, onChange: null
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches, N = o.cloths.length;
    function $(s) { return root.querySelector("[data-wc-" + s + "]"); }
    var stage = root.querySelector(".wc__stage"), canvas = $("canvas"), sky = $("sky"), title = $("title"), lead = $("lead"), tag = $("tag"), end = $("end"), h2 = tag.querySelector("h2"), par = tag.querySelector("p"), gl = canvas.getContext("webgl2", { antialias: true, alpha: true });
    var total = o.start + N * o.travel + o.end; root.style.height = (total + 1) * 100 + "vh";
    var W = 1, H = 1, asp = 1, tall = false, top = 0, target = 0, prog = 0, raf = 0, then = 0, alive = true, seen = true, shown = -1, timer = 0, gust = 0, clock = 20, size = [1.3, 1.04];

    /* ---------- fabric and print ---------- */
    // red: the type, green: a soft dark halo that lifts light type off a busy weave, blue: a sewn-on label for weaves that are too busy
    function letters(text, label, soft) {
      var c = document.createElement("canvas"), x = c.getContext("2d"); c.width = 1280; c.height = 1024; x.fillStyle = "#000"; x.fillRect(0, 0, 1280, 1024); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "alphabetic"; var words = text.split(" "), best = null;
      // the largest size at which the words fit in two to four lines
      for (var f = 300; f > 60 && !best; f -= 6) { x.font = f + "px '" + o.font + "', serif"; var rows = [], r = ""; words.forEach(function (w) { var a = r ? r + " " + w : w; if (x.measureText(a).width > 1080 && r) { rows.push(r); r = w; } else r = a; }); rows.push(r); if (rows.length * f * .98 < 800 && rows.every(function (q) { return x.measureText(q).width <= 1080; })) best = { f: f, rows: rows }; }
      x.font = best.f + "px '" + o.font + "', serif"; x.globalCompositeOperation = "lighter"; var lh = best.f * .98, n = best.rows.length;
      function set(color) { x.fillStyle = color; best.rows.forEach(function (r, i) { x.fillText(r, 640, 512 + (i - (n - 1) / 2) * lh + best.f * .32); }); }
      if (label) { x.fillStyle = "#00f"; x.beginPath(); x.roundRect(110, 512 - n * lh / 2 - 60, 1060, n * lh + 120, 26); x.fill(); } else if (soft) { x.filter = "blur(26px)"; set("#0f0"); set("#0f0"); x.filter = "none"; }
      set("#f00"); return c;
    }
    function hex(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16) / 255; }); }
    function image(src, done) { var im = new Image(); im.onload = function () { if (alive) done(im); }; im.src = src; }

    /* ---------- words on the page ---------- */
    function show(i) { if (i === shown) return; shown = i; tag.classList.add("is-off"); clearTimeout(timer); if (i >= 0) timer = setTimeout(function () { h2.textContent = o.cloths[i].title; par.textContent = o.cloths[i].note; tag.classList.remove("is-off"); }, reduced ? 0 : 160); if (o.onChange) o.onChange(i); }
    function where() { var y = prog * total, v = (y - o.start) / o.travel; return { y: y, v: v, hang: part(y, total - o.end, total - o.end * .35) }; }
    function page(s) {
      var off = part(s.y, 0, o.start + .35); title.style.transform = "translate3d(0," + (-off * H * .16).toFixed(1) + "px,0)"; title.style.opacity = 1 - part(off, .5, 1); title.style.visibility = off < 1 ? "visible" : "hidden"; lead.style.opacity = 1 - part(s.y, .1, .4); lead.style.visibility = s.y < .4 ? "visible" : "hidden";
      sky.style.transform = "translate3d(0," + (-prog * 9).toFixed(2) + "%,0) scale(" + mix(1.02, 1.1, prog).toFixed(4) + ")"; show(s.v > -.05 && s.v < N ? clamp(Math.floor(s.v), 0, N - 1) : -1); var e = ease(part(s.hang, .55, 1)); end.style.opacity = e; end.style.visibility = e > 0 ? "visible" : "hidden";
    }

    /* ---------- without WebGL2 ---------- */
    var flats = null, draw3d = null, gone = function () {};
    if (!gl) {
      flats = o.cloths.map(function (c) { var f = document.createElement("canvas"); f.className = "wc__flat"; f.width = 1280; f.height = 1024; stage.insertBefore(f, tag); (document.fonts ? document.fonts.load("40px '" + o.font + "'") : Promise.resolve()).then(function () { image(c.src, function (im) { var x = f.getContext("2d"), m = letters(c.text, c.label, false), mx = m.getContext("2d"), d = mx.getImageData(0, 0, 1280, 1024), k = hex(c.ink); for (var i = 0; i < d.data.length; i += 4) { var t = d.data[i] / 255, l = d.data[i + 2] / 255; d.data[i + 3] = Math.max(t, l) * 255; [.93, .87, .75].forEach(function (v, q) { d.data[i + q] = mix(v, k[q], t) * 255; }); } mx.putImageData(d, 0, 0); var s = 1280 / (c.scale || 1) / 1.25; for (var a = 0; a < 1280; a += s) for (var b = 0; b < 1024; b += s) x.drawImage(im, a, b, s + 1, s + 1); x.drawImage(m, 0, 0); }); }); return f; });
      gone = function () { flats.forEach(function (f) { f.remove(); }); };
    } else draw3d = scene();

    function scene() {
      function build(vs, fs, names) { var p = gl.createProgram(), u = {}; [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) { var h = gl.createShader(s[0]); gl.shaderSource(h, s[1]); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }); gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); }); return { p: p, u: u }; }
      var cloth = build(VS, FS, ["pos", "rot", "size", "asp", "t", "amp", "pin", "seed", "fabric", "print", "scale", "gloss", "shade", "fade", "ink"]), rope = build(LV, LF, ["asp", "y", "sag", "thick", "shift"]), GX = 72, GY = 56, pts = [], idx = [];
      for (var j = 0; j <= GY; j++) for (var i = 0; i <= GX; i++) pts.push(i / GX * 2 - 1, j / GY * 2 - 1); for (j = 0; j < GY; j++) for (i = 0; i < GX; i++) { var a = j * (GX + 1) + i, b = a + GX + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
      var mesh = gl.createBuffer(), line = gl.createBuffer(), strip = []; for (i = 0; i <= 60; i++) strip.push(i / 30 - 1, -1, i / 30 - 1, 1); gl.bindBuffer(gl.ARRAY_BUFFER, mesh); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, line); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW); gl.enableVertexAttribArray(0);
      gl.useProgram(cloth.p); gl.uniform1i(cloth.u.fabric, 0); gl.uniform1i(cloth.u.print, 1); var aniso = gl.getExtension("EXT_texture_filter_anisotropic");
      function fill(t, src, wrap) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
      var none = document.createElement("canvas"); none.width = none.height = 2; none.getContext("2d").fillRect(0, 0, 2, 2); var blank = gl.createTexture(); fill(blank, none, gl.CLAMP_TO_EDGE);
      function stuff(src) { var t = { tex: gl.createTexture(), ok: false }; image(src, function (im) { fill(t.tex, im, gl.MIRRORED_REPEAT); t.ok = true; wake(); }); return t; }
      var kit = o.cloths.map(function (c) { return { fabric: stuff(c.src), print: gl.createTexture(), ink: hex(c.ink), scale: c.scale || 1, gloss: c.gloss || 0 }; }), far = o.extra ? stuff(o.extra) : null; kit.forEach(function (k) { fill(k.print, none, gl.CLAMP_TO_EDGE); });
      (document.fonts ? document.fonts.load("40px '" + o.font + "'", "Aa") : Promise.resolve()).then(ink, ink); function ink() { if (!alive) return; kit.forEach(function (k, i) { fill(k.print, letters(o.cloths[i].text, o.cloths[i].label, k.ink[1] > .6), gl.CLAMP_TO_EDGE); }); wake(); }
      gone = function () { var x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); };

      function piece(k, s, pos, rot, amp, pin, seed, shade, fade) {
        if (!k.fabric.ok) return; var u = cloth.u; gl.uniform2f(u.size, s[0], s[1]); gl.uniform3f(u.pos, pos[0], pos[1], pos[2]); gl.uniform3f(u.rot, rot[0], rot[1], rot[2]); gl.uniform1f(u.amp, amp); gl.uniform1f(u.pin, pin); gl.uniform1f(u.seed, seed); gl.uniform1f(u.scale, k.scale / size[0] * (size[0] / s[0])); gl.uniform1f(u.gloss, k.gloss); gl.uniform1f(u.shade, shade); gl.uniform1f(u.fade, fade); gl.uniform3f(u.ink, k.ink[0], k.ink[1], k.ink[2]);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, k.fabric.tex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, k.print || blank); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      }
      return function (s) {
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); var on = ease(part(s.hang, .1, .9));
        // the washing line swings in from the side
        var slide = (1 - ease(part(s.hang, 0, .55))) * 2.3, ly = tall ? .62 : .5, sag = .07; if (slide < 2.2) { gl.useProgram(rope.p); gl.bindBuffer(gl.ARRAY_BUFFER, line); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.uniform1f(rope.u.asp, asp); gl.uniform1f(rope.u.sag, sag); gl.uniform1f(rope.u.thick, tall ? .0042 : .0052); gl.uniform1f(rope.u.shift, slide); (tall ? [ly, ly - .5] : [ly]).forEach(function (y) { gl.uniform1f(rope.u.y, y); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 122); }); }
        gl.useProgram(cloth.p); gl.bindBuffer(gl.ARRAY_BUFFER, mesh); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.uniform1f(cloth.u.asp, asp); gl.uniform1f(cloth.u.t, clock * o.wind);
        // small unprinted pieces far away
        if (far) for (var q = 0; q < 5; q++) { var f = ((q * .37 + .1 + s.y * (.1 + q * .012) + (reduced ? 0 : clock * .012)) % 1.0), fx = mix(asp * 1.9, -asp * 1.9, f), fs = .15 + (q % 3) * .05; piece({ fabric: q % 2 ? far : kit[q % N].fabric, print: blank, ink: [0, 0, 0], scale: .5, gloss: 0 }, [fs * 1.2, fs], [fx, .5 - (q * .29) % .62 + Math.sin(f * 9 + q) * .08, -2.4], [Math.sin(f * 14 + q) * .8, Math.sin(f * 11 + q * 2) * .9, Math.sin(f * 8 + q) * .7], .11, 0, q * 2.1, 1, .3); }
        kit.forEach(function (k, i) {
          var u = s.v - i - .5, h = o.dwell / 2, a = Math.abs(u), m = a < h ? 0 : (a - h) / (.98 - h); u = Math.sign(u) * m; if (reduced) u = Math.abs(u) > .25 ? Math.sign(u) * 2 : 0; if (a > 1.05 && !on && !(i === 0 && s.v < 0)) return;
          // the first piece already hangs about at the edge of the opening picture
          var idle = reduced ? 0 : 1, breathe = Math.sin(clock * .8 + i) * idle, e = Math.sign(u) * Math.pow(Math.abs(u), 1.35), x = -e * (asp + size[0] * .75), y = (tall ? .17 : .06) + breathe * .018 + Math.sin(u * 2.6 + i) * .16 * Math.min(1, m), z = .15 - Math.abs(e) * .5 + (u > 0 ? e * .8 : 0), r = [breathe * .05 + u * .45, u * -.95 + Math.sin(clock * .6 + i * 2) * .1 * idle - .1, u * .5 + breathe * .025 - .035], am = .15 + Math.min(1, Math.abs(u)) * .13 + gust * .1, sz = size, pin = 0;
          if (on > 0) { // to its place on the line, hung by the upper edge
            var col = tall ? (i < 3 ? i : i - 3) : i, n = tall ? (i < 3 ? 3 : 2) : N, room = asp * 2 / (n + (tall ? .15 : .35)), w = Math.min(room * .9, tall ? .4 : .66), hx = (col - (n - 1) / 2) * room, nx = hx / asp, hy = (tall && i > 2 ? ly - .5 : ly) - sag * (1 - nx * nx) - w * .4 + .014; w = [w, w * .8]; var g = ease(part(s.hang, .1 + i * .07, .62 + i * .07)); if (g > 0 && s.hang > 0) { x = mix(i === N - 1 ? x : asp * 2.3, hx, g); y = mix(y + .1, hy, g) + Math.sin(g * Math.PI) * .16; z = mix(z, 0, g); r = [mix(r[0], 0, g), mix(r[1], 0, g) + Math.sin(g * Math.PI) * -.7, mix(r[2], -nx * sag * 1.6, g) + Math.sin(g * Math.PI) * .3]; sz = [mix(size[0], w[0], g), mix(size[1], w[1], g)]; pin = g; am = mix(am, .16 + gust * .1, g); } else if (i !== N - 1) return; }
          piece(k, sz, [x, y, z], r, am, pin, i * 1.7, 1, 0);
        });
      };
    }

    /* ---------- running ---------- */
    function measure() { W = stage.clientWidth; H = stage.clientHeight; asp = W / H; tall = W <= 800; top = root.getBoundingClientRect().top + global.scrollY; var h = tall ? asp * 2 * .8 / 1.25 : Math.min(1.22, asp * 2 * .56 / 1.25); size = [h * 1.25, h]; if (gl) { var dpr = Math.min(global.devicePixelRatio || 1, 2); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); gl.viewport(0, 0, canvas.width, canvas.height); } }
    function render() { var s = where(); page(s); if (draw3d) draw3d(s); else flats.forEach(function (f, i) { var u = s.v - i - .5, a = Math.abs(u), h = o.dwell / 2, m = a < h ? 0 : (a - h) / (1 - h); m = reduced ? (m > .3 ? 2 : 0) : m; f.style.visibility = m > 1 ? "hidden" : "visible"; f.style.transform = "translate(calc(-50% - " + (Math.sign(u) * m * W * .95).toFixed(1) + "px),-50%) rotate(" + (Math.sign(u) * m * 14 - 2).toFixed(2) + "deg)"; }); }
    function frame(now) {
      raf = 0; if (!alive) return; var dt = Math.min(.05, (now - (then || now)) / 1000), was = prog; then = now; prog += (target - prog) * (reduced ? 1 : 1 - Math.exp(-o.smooth * dt)); if (Math.abs(target - prog) < 1e-5) prog = target;
      // scrolling is wind: it makes the waves higher and faster
      var push = dt ? clamp(Math.abs(prog - was) * total / dt * .55, 0, 1.4) : 0; gust += (push - gust) * (1 - Math.exp(-(push > gust ? 5 : 1.4) * dt)); if (!reduced) clock += dt * (1 + gust * .9); render();
      if (seen && !document.hidden && (prog !== target || (!reduced && gl))) raf = requestAnimationFrame(frame); else then = 0;
    }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }
    function onScroll() { target = clamp((global.scrollY - top) / Math.max(1, root.offsetHeight - H), 0, 1); wake(); }
    global.addEventListener("scroll", onScroll, { passive: true }); document.addEventListener("visibilitychange", wake); var ro = new ResizeObserver(function () { measure(); onScroll(); render(); }); ro.observe(stage);
    var io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }); io.observe(root); measure(); onScroll(); prog = target; render(); wake();

    return {
      get index() { return shown; }, get progress() { return prog; },
      destroy: function () { alive = false; cancelAnimationFrame(raf); clearTimeout(timer); ro.disconnect(); io.disconnect(); global.removeEventListener("scroll", onScroll); document.removeEventListener("visibilitychange", wake); gone(); root.style.height = ""; [title, lead, sky, end].forEach(function (e) { e.style.cssText = ""; }); tag.classList.remove("is-off"); h2.textContent = par.textContent = ""; }
    };
  }

  global.WindCloth = { mount: mount };
})(window);
