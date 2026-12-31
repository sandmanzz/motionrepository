/*
 * Tube Fan — film posters in plastic sleeves, held like a hand of cards inside an old television.
 * Rebuilt from the homepage of Arc Marumo (arcmarumo.com).
 *
 *   TubeFan.mount(root, { items, hud, ... }) → { index, go(i), destroy() }
 *
 * Two passes. Pass 1 draws the fan into a texture: every card turns round one far pivot below the screen,
 * so the middle one stands upright and its neighbours lean and drop. Pass 2 is the tube: it bends that
 * texture over curved glass and adds scan lines, the shadow mask, glow, noise, a rolling band and the
 * reflection of a window. The corner text is part of the first texture, so it bends too.
 */
(function (global) {
  "use strict";

  var STEP = .238, PIVOT = 1.86, CARD = [.366, .52];      // angle between cards; sizes in stage heights

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mod(a, n) { return ((a % n) + n) % n; }
  function smooth(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }

  var QUAD = "#version 300 es\nin vec2 p;out vec2 uv;void main(){uv=p;gl_Position=vec4(p,0.,1.);}";
  var CARDV = "#version 300 es\nin vec2 p;out vec2 uv,world;uniform vec4 at;uniform vec2 size,stage;uniform float lean;" +
    "void main(){uv=p*1.08;vec2 q=uv*size*.5;q.y+=lean*q.x*q.x*.55/size.x;float s=sin(at.z),c=cos(at.z);vec2 w=vec2(c*q.x+s*q.y,c*q.y-s*q.x)+at.xy;world=w;" +
    " gl_Position=vec4(w.x*2./stage.x,w.y*2.,0.,1.);}";
  // poster, then a sleeve of clear film: seam, header fold, creases that catch the light
  var CARDF = "#version 300 es\nprecision highp float;in vec2 uv,world;out vec4 o;uniform sampler2D pic;uniform float lit,seed,px,ang;uniform vec2 size;" +
    "float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.55);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}" +
    "float box(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}" +
    "void main(){vec2 p=uv*size*.5;float d=box(p,size*.5,.004);float a=1.-smoothstep(-px,px,d);" +
    " float sh=.55*exp(-max(d,0.)*70.);if(a<=0.&&sh<.01)discard;" +
    " vec2 b=vec2(size.x*.5-.012,size.y*.5-.026);vec2 c=p+vec2(0.,.014);float e=box(c,b,.001);float in_=1.-smoothstep(-px,px,e);" +
    " vec2 t=c/b*.5+.5;vec3 film=vec3(.13,.14,.145);vec3 col=mix(film,texture(pic,vec2(t.x,1.-t.y)).rgb,in_);" +
    " float w=n(p*9.+seed)+.5*n(p*23.+seed*3.)+.25*n(p*61.);float g=dot(p,normalize(vec2(.8,.62)))*7.+ang*5.+w*1.3+seed;" +
    " float streak=smoothstep(.93,1.,sin(g*2.1))*.13+smoothstep(.97,1.,sin(g*5.3+2.))*.07;" +
    " col+=vec3(.86,.93,1.)*streak*(.4+.4*w);" +
    " float seam=smoothstep(.0035,.0,abs(d+.0045))*(.35+.5*n(p*90.));float fold=smoothstep(.0022,0.,abs(p.y-size.y*.5+.03))*.5;" +
    " col+=vec3(.75,.8,.82)*(seam*.5+fold*.45);float hole=length(p-vec2(0.,size.y*.5-.0155));col*=mix(.15,1.,smoothstep(.0045,.0045+px*2.,hole));" +
    " col*=lit;o=vec4(col*a,max(a,sh));}";
  var TUBEF = "#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;uniform sampler2D scene,hud;uniform vec2 res;uniform float time,on,shake,dpr;" +
    "float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}" +
    "vec2 bend(vec2 p){float a=res.x/res.y;vec2 k=a>1.?vec2(.052,.085):vec2(.05,.032);return p*(1.+k*p.yx*p.yx+.012*dot(p,p));}" +
    "float box(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}" +
    "void main(){float asp=res.x/res.y;vec2 q=bend(uv*1.035);vec2 m=vec2(q.x*asp,q.y);float edge=box(m,vec2(asp,1.)*.985,.13);" +
    " float pic=1.-smoothstep(-.012,.004,edge);vec2 t=q*.5+.5;" +
    // switching channels shakes the lines sideways
    " float row=floor(t.y*120.);t.x+=shake*(h(vec2(row,floor(time*30.)))-.5)*.03+sin(t.y*9.+time*1.7)*.0004;" +
    " float open=clamp(on*1.6,0.,1.);t.y=(t.y-.5)/max(open,.004)+.5;float slit=step(0.,t.y)*step(t.y,1.);" +
    " float fr=dot(uv,uv);vec2 ca=uv*(.0007+.0024*fr+shake*.004);" +
    " vec3 c=vec3(texture(scene,t+ca).r,texture(scene,t).g,texture(scene,t-ca).b);" +
    " vec3 glow=textureLod(scene,t,3.5).rgb*.5+textureLod(scene,t,5.5).rgb*.5;c=c*.9+glow*.34;" +
    " float hd=texture(hud,vec2(t.x,1.-t.y)).a;c=mix(c,vec3(.9,.94,.9),hd*.92);" +
    " c+=vec3(.026,.032,.034);" +
    " float line=.5+.5*cos(gl_FragCoord.y/dpr*2.0944);c*=mix(1.,.8,line);" +
    " float col=mod(gl_FragCoord.x/dpr,3.);c*=vec3(1.)+.09*vec3(step(col,1.)-.33,step(1.,col)*step(col,2.)-.33,step(2.,col)-.33);" +
    " float roll=fract(t.y+time*.07);c*=1.+.07*smoothstep(.0,.16,roll)*smoothstep(.34,.18,roll);" +
    " c+=(h(gl_FragCoord.xy+fract(time)*91.)-.5)*.045;" +
    " c*=slit;c+=vec3(.8,.9,1.)*(1.-smoothstep(.0,.6,on))*smoothstep(.03,0.,abs(q.y))*(1.-smoothstep(0.,.2+on*2.,abs(q.x)));" +
    " c*=mix(1.,.5,smoothstep(.4,1.6,fr));" +
    // a window behind you, on the glass
    " vec2 r=q-vec2(.36,.62);r.x+=r.y*.42;float win=smoothstep(.13,.1,abs(r.x))*smoothstep(.36,.18,abs(r.y))*(1.-smoothstep(.008,.004,abs(r.x-.005))*.8);c+=vec3(.55,.68,.72)*win*.035;" +
    // the cabinet: a dark lip that catches a little of the picture
    " float lip=smoothstep(.09,0.,abs(edge-.02));vec3 cab=vec3(.018,.02,.021)+glow*lip*.12+vec3(.05,.055,.06)*lip*(.35+.65*smoothstep(-.4,1.,uv.y));" +
    " o=vec4(mix(cab,c,pic),1.);}";

  function mount(root, options) {
    var o = Object.assign({
      items: [],                    // [{ title, note, src, top: [lines], bottom: [lines], font: "600 {s}px X", ink, tint }]
      hud: ["", "", "", ""],        // corner texts: top left, top middle, top right, bottom right
      wheel: true,                  // the wheel turns the fan instead of the page
      autoplay: 5200,               // ms per poster until someone touches it; 0 = off
      dim: .4                       // light on the posters that are not in the middle
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches, N = o.items.length;
    function $(s) { return root.querySelector("[data-tf-" + s + "]"); }
    var canvas = $("canvas"), card = $("card"), h2 = card.querySelector("h2"), par = card.querySelector("p"), prev = $("prev"), next = $("next");
    var gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
    var pos = 0, goal = 0, vel = 0, shown = -1, drag = null, clock = 0, raf = 0, last = 0, alive = true, seen = true, auto = !!o.autoplay && !reduced, turnAt = 0, wheelSum = 0, wheelAt = 0, power = reduced ? 1 : 0, shake = 0, wait = 0;

    function show(i) {
      if (i === shown) return; shown = i; card.classList.add("is-off"); clearTimeout(wait);
      wait = setTimeout(function () { h2.textContent = o.items[i].title; par.textContent = o.items[i].note || ""; card.classList.remove("is-off"); }, reduced ? 0 : 180);
    }
    function go(i, byHand) { if (byHand) auto = false; goal = i; shake = reduced ? 0 : 1; turnAt = clock; show(mod(Math.round(goal), N)); wake(); }
    function back() { go(Math.round(goal) - 1, true); } function forth() { go(Math.round(goal) + 1, true); }
    prev.addEventListener("click", back); next.addEventListener("click", forth);
    function onKey(e) { if (e.key === "ArrowLeft") back(); else if (e.key === "ArrowRight") forth(); else return; e.preventDefault(); }
    root.addEventListener("keydown", onKey);

    if (!gl) {
      var flat = document.createElement("div"); flat.className = "tf__flat"; o.items.forEach(function (it) { var m = new Image(); m.src = it.src; m.alt = it.title; flat.appendChild(m); }); root.insertBefore(flat, card); show(0);
      return { get index() { return mod(Math.round(goal), N); }, go: go, destroy: function () { flat.remove(); } };
    }

    /* ---------- gl helpers ---------- */
    function build(vs, fs, names) {
      var p = gl.createProgram(), u = {};
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) { var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); });
      gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); }); return { p: p, u: u };
    }
    var fan = build(CARDV, CARDF, ["at", "size", "stage", "lean", "pic", "lit", "seed", "px", "ang"]), tube = build(QUAD, TUBEF, ["scene", "hud", "res", "time", "on", "shake", "dpr"]);
    var grid = []; for (var g = 0; g <= 12; g++) grid.push(-1 + g / 6, -1, -1 + g / 6, 1);           // a strip, so a card can bow
    var strip = gl.createBuffer(), quad = gl.createBuffer(); gl.enableVertexAttribArray(0);
    gl.bindBuffer(gl.ARRAY_BUFFER, strip); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(grid), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    function texture(src, mip) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (src) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) gl.generateMipmap(gl.TEXTURE_2D); }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
    }
    var scene = texture(null, true), fbo = gl.createFramebuffer(), hud = texture(null, false), pics = [];

    /* ---------- posters: a tinted photo with type fitted to the full width ---------- */
    function poster(it, img) {
      var c = document.createElement("canvas"), x = c.getContext("2d"), w = c.width = 520, h = c.height = 740, m = 26; x.fillStyle = it.tint || "#444"; x.fillRect(0, 0, w, h);
      if (img) { x.drawImage(img, 0, 0, w, h); x.globalCompositeOperation = "soft-light"; x.globalAlpha = .75; x.fillStyle = it.tint || "#888"; x.fillRect(0, 0, w, h); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; }
      x.fillStyle = it.ink || "#fff"; x.textAlign = "left"; x.textBaseline = "alphabetic";
      function line(s) { x.font = it.font.replace("{s}", 100); var b = x.measureText(s), wide = b.actualBoundingBoxLeft + b.actualBoundingBoxRight, k = Math.min((w - 2 * m) / wide, 235 / b.actualBoundingBoxAscent); return { s: s, k: k, h: b.actualBoundingBoxAscent * k, w: wide * k, l: b.actualBoundingBoxLeft * k }; }
      function put(l, y) { x.font = it.font.replace("{s}", (100 * l.k).toFixed(1)); x.fillText(l.s, (w - l.w) / 2 + l.l, y); }
      var y = m; (it.top || []).map(line).forEach(function (l) { y += l.h; put(l, y); y += 14; });
      y = h - m; (it.bottom || []).map(line).reverse().forEach(function (l) { put(l, y); y -= l.h + 14; });
      return c;
    }
    function drawHud() {
      var c = document.createElement("canvas"), x = c.getContext("2d"); c.width = canvas.width; c.height = canvas.height; x.scale(dpr, dpr);
      x.fillStyle = "#fff"; x.font = "500 " + (W <= 800 ? 13 : 15) + "px 'Martian Mono', monospace"; x.textBaseline = "top"; var mx = W <= 800 ? 34 : W * .068, my = W <= 800 ? 40 : H * .085, right = W - mx;
      x.fillText(o.hud[0], mx, my); x.textAlign = "right"; x.fillText(W <= 800 ? o.hud[3] : o.hud[2], right, my);
      if (W > 800) { x.textAlign = "center"; x.fillText(o.hud[1], W / 2, my); x.textAlign = "right"; x.fillText(o.hud[3], right, my + 24); x.textAlign = "left"; x.fillText(N + " films", mx, my + 24); }
      gl.bindTexture(gl.TEXTURE_2D, hud); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    }

    var W = 1, H = 1, dpr = 1, unit = 1;
    function measure() {
      W = root.clientWidth; H = root.clientHeight; dpr = Math.min(global.devicePixelRatio || 1, 1.5); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      unit = Math.min(1, W * .86 / H / CARD[0] * .8);                     // narrow screens: smaller cards, same fan
      gl.bindTexture(gl.TEXTURE_2D, scene); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height); drawHud();
    }

    function render() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.clearColor(.022, .028, .03, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(fan.p); gl.bindBuffer(gl.ARRAY_BUFFER, strip); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      var R = PIVOT * unit, cy = W <= 800 ? .085 : .055, enter = smooth(.25, 1, power), list = [];
      for (var k = -4; k <= 4; k++) { var i = Math.round(pos) + k; list.push({ i: i, d: i - pos }); }
      list.sort(function (a, b) { return Math.abs(b.d) - Math.abs(a.d); });
      gl.uniform2f(fan.u.size, CARD[0] * unit, CARD[1] * unit); gl.uniform2f(fan.u.stage, W / H, 1); gl.uniform1f(fan.u.px, 1 / (H * dpr)); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(fan.u.pic, 0);
      list.forEach(function (c) {
        var id = mod(c.i, N), a = c.d * STEP * (.35 + .65 * enter), near = Math.max(0, 1 - Math.abs(c.d)), lift = near * .02 * unit;
        if (!pics[id]) return; gl.bindTexture(gl.TEXTURE_2D, pics[id]);
        gl.uniform4f(fan.u.at, Math.sin(a) * (R + lift), cy + Math.cos(a) * (R + lift) - R - (1 - enter) * .5, a, 0);
        gl.uniform1f(fan.u.ang, a + pos * .7); gl.uniform1f(fan.u.lean, clamp(-c.d * .1 - vel * .05, -.3, .3)); gl.uniform1f(fan.u.seed, id * 7.31); gl.uniform1f(fan.u.lit, o.dim + (.96 - o.dim) * smooth(0, 1, near));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, grid.length / 2);
      });
      gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, scene); gl.generateMipmap(gl.TEXTURE_2D);
      gl.useProgram(tube.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1i(tube.u.scene, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, hud); gl.uniform1i(tube.u.hud, 1); gl.activeTexture(gl.TEXTURE0);
      gl.uniform2f(tube.u.res, canvas.width, canvas.height); gl.uniform1f(tube.u.dpr, dpr); gl.uniform1f(tube.u.time, reduced ? 0 : clock); gl.uniform1f(tube.u.on, power); gl.uniform1f(tube.u.shake, shake * shake);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    var ready = false;
    function frame(t) {
      raf = 0; if (!alive) return; var dt = Math.min(.05, (t - (last || t)) / 1000); last = t; clock += dt;
      if (ready) power = Math.min(1, power + dt / 1.25); shake = Math.max(0, shake - dt * 2.6);
      var b = pos; if (!drag) pos += (goal - pos) * (reduced ? 1 : 1 - Math.exp(-6.2 * dt)); if (Math.abs(goal - pos) < 1e-4) pos = goal;
      vel += ((dt ? (pos - b) / dt : 0) - vel) * (1 - Math.exp(-10 * dt));
      if (auto && ready && !drag && clock - turnAt > o.autoplay / 1000) go(Math.round(goal) + 1);
      render();
      if (seen && !document.hidden && (!reduced || pos !== goal || !ready)) raf = requestAnimationFrame(frame); else last = 0;     // noise and scan lines never rest
    }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }

    /* ---------- hands ---------- */
    function onDown(e) { if (e.button) return; auto = false; drag = { x: e.clientX, x0: e.clientX, from: pos, v: 0, t: e.timeStamp }; canvas.setPointerCapture(e.pointerId); root.classList.add("is-dragging"); wake(); }
    function onMove(e) { if (!drag) return; var w = STEP * PIVOT * unit * H, dt = Math.max(1, e.timeStamp - drag.t); drag.v = drag.v * .6 + (drag.x - e.clientX) / dt * .4; drag.x = e.clientX; drag.t = e.timeStamp; pos = goal = drag.from - (e.clientX - drag.x0) / w; show(mod(Math.round(goal), N)); wake(); }
    function onUp(e) {
      if (!drag) return; var d = drag; drag = null; root.classList.remove("is-dragging");
      if (Math.abs(e.clientX - d.x0) < 6) {                               // a tap on a neighbour brings it to the middle
        var r = root.getBoundingClientRect(), a = Math.atan2((e.clientX - r.left - W / 2) / H, PIVOT * unit); go(Math.round(d.from + a / STEP), true);
      } else go(Math.round(pos + clamp(d.v * .28, -1.4, 1.4)), true);
    }
    function onWheel(e) {
      if (!o.wheel) return; e.preventDefault(); var now = performance.now(), d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (now - wheelAt > 260) wheelSum = 0; wheelAt = now; wheelSum += d;
      if (Math.abs(wheelSum) > 60) { go(Math.round(goal) + Math.sign(wheelSum), true); wheelSum = -Math.sign(wheelSum) * 60; }
    }
    canvas.addEventListener("pointerdown", onDown); canvas.addEventListener("pointermove", onMove); canvas.addEventListener("pointerup", onUp); canvas.addEventListener("pointercancel", onUp);
    root.addEventListener("wheel", onWheel, { passive: false }); document.addEventListener("visibilitychange", wake);
    var ro = new ResizeObserver(function () { measure(); render(); wake(); }); ro.observe(root);
    var io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }); io.observe(root);
    measure(); show(0); render();

    var fonts = document.fonts ? Promise.all(o.items.map(function (it) { return document.fonts.load(it.font.replace("{s}", 40)); }).concat(document.fonts.load("500 15px 'Martian Mono'"))) : Promise.resolve();
    Promise.all([Promise.race([fonts.catch(function () {}), new Promise(function (r) { setTimeout(r, 2500); })])].concat(o.items.map(function (it) {
      return new Promise(function (ok) { var m = new Image(); m.onload = function () { ok(m); }; m.onerror = function () { ok(null); }; m.src = it.src; });
    }))).then(function (r) { if (!alive) return; o.items.forEach(function (it, i) { pics[i] = texture(poster(it, r[i + 1]), true); }); drawHud(); ready = true; turnAt = clock; wake(); });

    return {
      get index() { return mod(Math.round(goal), N); }, go: function (i) { go(i, true); },
      destroy: function () {
        alive = false; cancelAnimationFrame(raf); clearTimeout(wait); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", wake);
        prev.removeEventListener("click", back); next.removeEventListener("click", forth); root.removeEventListener("keydown", onKey); root.removeEventListener("wheel", onWheel);
        canvas.removeEventListener("pointerdown", onDown); canvas.removeEventListener("pointermove", onMove); canvas.removeEventListener("pointerup", onUp); canvas.removeEventListener("pointercancel", onUp);
        if (gl.getExtension("WEBGL_lose_context")) gl.getExtension("WEBGL_lose_context").loseContext();
      }
    };
  }

  global.TubeFan = { mount: mount };
})(window);
