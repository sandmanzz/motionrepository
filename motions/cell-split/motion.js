/*
 * Cell Split — a diamond opens into a warm liquid where one bubble divides into two, more drift in, and the
 * camera falls through one of them to the product.
 * Rebuilt from the homepage of Polpharma Biologics (polpharmabiologics.com), where the scene is a rendered film.
 * Here it is one fragment shader, so it answers to every pixel of scroll.
 *
 *   CellSplit.mount(root, { length, bubbles, ... }) → { progress, measure(), destroy() }
 *
 * score(t) is the whole choreography: scroll position → diamond size, bubbles [x, y, radius, tint], camera,
 * product and frame. Units: 1 = half the stage height (less on narrow screens), y up, origin in the middle.
 */
(function (global) {
  "use strict";

  var MAX = 16;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function soft(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * v * (v * (v * 6 - 15) + 10); }
  function hex(c) { c = c.trim(); return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16) / 255; }); }

  var VERT = "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FRAG = "#version 300 es\nprecision highp float;out vec4 o;uniform vec2 res;uniform float unit,time,frame;uniform vec4 gate,cam;uniform vec4 b[" + MAX + "];uniform vec3 top,mid,low;uniform vec4 box;" +
    "float rbox(vec2 p,vec2 s,float r){vec2 d=abs(p)-s+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}" +
    "float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}" +
    // the liquid: a vertical gradient that leans a little and breathes
    "vec3 liquid(vec2 p){float y=.5-p.y*.46+.05*sin(p.x*1.3+time*.25)+.03*sin(p.x*2.7-time*.2);vec3 c=mix(top,mid,smoothstep(.0,.56,y));return mix(c,low,smoothstep(.5,1.06,y));}" +
    "void main(){vec2 s=(gl_FragCoord.xy-.5*res)/unit;float px=1.4/unit;" +
    " vec2 g=s-gate.xy;float ca=cos(gate.w),sa=sin(gate.w);g=vec2(ca*g.x+sa*g.y,ca*g.y-sa*g.x);float door=1.-smoothstep(-px,px,rbox(g,vec2(gate.z),gate.z*.24));if(door<=0.){o=vec4(0.);return;}" +
    " vec2 p=(s/cam.z)+cam.xy;float q=px/cam.z;vec3 c=liquid(s*mix(1.,.55,cam.w));" +
    " for(int i=0;i<" + MAX + ";i++){float r=b[i].z;if(r<=.0005)continue;vec2 n=(p-b[i].xy)/r;float d=length(n);if(d>1.+q/r*2.)continue;" +
    "  float in_=1.-smoothstep(1.-q/r,1.+q/r,d);float z=sqrt(max(0.,1.-d*d));vec2 e=d>1e-4?n/d:vec2(0.);" +
    // glass: the liquid behind it, upside down towards the rim, tinted by the roast
    "  vec3 k=liquid(p*mix(1.,.6,cam.w)-n*r*(1.-z)*1.9);vec3 tint=mix(vec3(1.14,1.06,.9),vec3(.5,.36,.3),b[i].w);k*=tint;k=mix(k,c*mix(vec3(1.),tint,.5),.3);" +
    "  k*=mix(.8,1.13,smoothstep(.9,-1.,n.y));" +
    "  float rim=smoothstep(.9,.995,d);float up=max(0.,dot(e,normalize(vec2(-.45,.9)))),dn=max(0.,dot(e,normalize(vec2(.6,-.8))));" +
    "  k*=1.-.4*smoothstep(.72,.965,d)*(1.-rim)*(.35+.65*max(up,dn));" +
    "  k+=vec3(1.,.9,.74)*rim*(.1+.62*pow(up,2.)+.8*pow(dn,3.));" +
    "  k+=vec3(1.,.93,.8)*(.16*smoothstep(.5,0.,length((n-vec2(-.38,.55))*vec2(1.,1.7)))+.09*smoothstep(.34,0.,length((n-vec2(.42,-.62))*vec2(1.,1.9))));" +
    "  c=mix(c,k,in_);}" +
    // the glass frame round the product: rounded square and circle
    " if(frame>0.){vec2 f=s-box.xy;float cb=cos(box.w),sb=sin(box.w);f=vec2(cb*f.x+sb*f.y,cb*f.y-sb*f.x);float R=box.z;" +
    "  float a=rbox(f,vec2(R),R*.16),d2=length(f)-R*.955;float w=.012*R+px;vec2 e=normalize(f+1e-5);float li=.35+.65*pow(abs(dot(e,normalize(vec2(-.6,.8)))),2.);" +
    "  c=mix(c,c*1.1+.03,frame*(1.-smoothstep(-px,px,a)));" +
    "  float l1=smoothstep(w,0.,abs(a+w)),l2=smoothstep(w,0.,abs(d2));float s1=smoothstep(w,0.,abs(a+w*3.)),s2=smoothstep(w,0.,abs(d2+w*2.));" +
    "  c*=1.-.35*frame*max(s1,s2);c+=vec3(1.,.9,.74)*frame*max(l1,l2)*li*.85;}" +
    " c+=(h(gl_FragCoord.xy)-.5)*.022;o=vec4(c*door,door);}";

  function mount(root, options) {
    var o = Object.assign({
      length: 5.2,                 // scroll length in stage heights
      // the ones that drift in after the split: [x, y, radius, tint 0 light – 1 dark, delay 0–1]
      bubbles: [[-1.32, .72, .62, .75, 0], [1.05, 1.08, .52, .3, .1], [-.28, -.86, .3, .05, .25], [.16, .82, .11, .6, .3], [-.86, -.12, .08, .2, .4], [.98, .34, .13, .8, .35], [1.3, .02, .07, .1, .5], [-.5, .74, .05, .4, .55], [.62, -.72, .06, .2, .45], [-1.3, -.42, .1, .5, .5]],
      smooth: 7, onUpdate: null
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function $(s) { return root.querySelector("[data-cs-" + s + "]"); }
    var stage = root.querySelector(".cs__stage"), canvas = $("canvas"), intro = $("intro"), product = $("product"), copy = $("copy"), facts = Array.from($("facts").children);
    var gl = canvas.getContext("webgl2", { alpha: true, antialias: false }), U = {}, colour = {}, copyText = copy.textContent, rolls = [];
    root.classList.toggle("is-flat", !gl); root.style.height = (o.length + 1) * 100 + "vh";
    if (gl) {
      var pr = gl.createProgram();
      [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (s) { var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(pr, sh); });
      gl.linkProgram(pr); gl.useProgram(pr); ["res", "unit", "time", "frame", "gate", "cam", "b", "top", "mid", "low", "box"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      var css = getComputedStyle(root); ["top", "mid", "low"].forEach(function (n) { gl.uniform3fv(U[n], colour[n] = hex(css.getPropertyValue("--cs-" + n))); });
    }

    var W = 1, H = 1, dpr = 1, unit = 1, top = 0, far = 1, tall = false, introH = 0;
    function measure() {
      W = stage.clientWidth; H = stage.clientHeight; tall = W < H; dpr = Math.min(global.devicePixelRatio || 1, 1.5); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
      unit = Math.min(H / 2, W * .62); far = Math.hypot(W, H) / 2 / unit; top = root.getBoundingClientRect().top + global.scrollY; introH = intro.offsetHeight;
      copy.innerHTML = copyText.trim().split(/\s+/).map(function (w) { return "<span>" + w + "</span>"; }).join(" ");
      var rows = [], y = null; Array.from(copy.children).forEach(function (s) { if (y === null || Math.abs(s.offsetTop - y) > 4) { rows.push([]); y = s.offsetTop; } rows[rows.length - 1].push(s.textContent); });
      copy.innerHTML = ""; copy.setAttribute("aria-label", copyText.trim()); rolls = rows.map(function (r) { var l = document.createElement("span"), t = document.createElement("span"); l.className = "cs__roll"; l.setAttribute("aria-hidden", "true"); t.textContent = r.join(" "); l.appendChild(t); copy.appendChild(l); return t; });
    }

    /* ---------- the choreography ---------- */
    function score(t, time) {
      var S = { list: [], cam: [0, 0, 1, 0] };
      // 1. the diamond rises from the bottom edge and swallows the page
      var a = soft(.06, .24, t), edge = H / 2 / unit; S.gate = [0, mix(-edge - .06, 0, soft(.08, .22, t)), mix(0, far * 1.62, Math.pow(a, 1.35)), Math.PI / 4];
      // 2. one bubble, two bubbles: apart, round each other, apart again
      var part = soft(.25, .37, t), turn = soft(.35, .49, t), away = soft(.5, .64, t), r = mix(mix(.8, .72, part), .56, turn); r = mix(r, .5, away);
      var gap = mix(mix(.0, .74, part), 1.13, turn); gap = mix(gap, .98, away); var ang = mix(0, Math.PI / 2, turn) + away * .92, wob = Math.sin(time * .6) * .02;
      var x = Math.cos(ang) * gap / 2, y = Math.sin(ang) * gap / 2 + wob, cx = away * .1;
      S.list.push([cx - x, y + .02, r, part * .85], [cx + x, -y, r * (1 + .1 * away), 0]);
      // 3. the others float in from outside, each on its own clock
      o.bubbles.forEach(function (b, i) {
        var k = soft(.5 + b[4] * .1, .68 + b[4] * .08, t); if (k <= 0) return; var l = Math.hypot(b[0], b[1]) || 1, d = (1 - k) * 1.5;
        S.list.push([b[0] * (tall ? .62 : 1) + b[0] / l * d + Math.sin(time * .35 + i) * .02, b[1] * (tall ? 1.2 : 1) + b[1] / l * d + Math.cos(time * .3 + i * 2) * .025 + (t - .6) * .5 * b[2], b[2] * (.4 + .6 * k), b[3]]);
      });
      // 4. the camera falls into the light half
      var z = soft(.68, .84, t), T = S.list[1]; S.cam = [mix(0, T[0], smooth(0, .5, z)), mix(0, T[1], smooth(0, .5, z)), Math.pow(9, z), z];
      // 5. product and frame settle
      var p = soft(.76, .93, t); S.product = { a: smooth(.76, .82, t), s: mix(1.75, 1, p), r: mix(-.62, .16, p), y: mix(.42, 0, p) };
      S.frame = smooth(.8, .88, t); S.box = [0, 0, mix(1.9, tall ? .66 : .64, soft(.78, .95, t)), mix(-.5, 0, soft(.78, .95, t))];
      return S;
    }

    var prog = 0, target = 0, clock = 0, raf = 0, last = 0, alive = true, seen = true, data = new Float32Array(MAX * 4);
    function render() {
      var t = prog; if (reduced) { var stops = [0, .3, .46, .66, 1]; t = stops.reduce(function (a, b) { return Math.abs(b - prog) < Math.abs(a - prog) ? b : a; }); }
      var S = score(t, reduced ? 0 : clock), rise = soft(.05, .2, t);
      intro.style.transform = "translate3d(0," + (-rise * introH * .5).toFixed(1) + "px,0)"; intro.style.visibility = t > .24 ? "hidden" : "visible";
      if (gl) {
        data.fill(0); S.list.slice(0, MAX).forEach(function (b, i) { data.set(b, i * 4); });
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.res, canvas.width, canvas.height); gl.uniform1f(U.unit, unit * dpr); gl.uniform1f(U.time, reduced ? 0 : clock);
        gl.uniform4fv(U.gate, S.gate); gl.uniform4fv(U.cam, S.cam); gl.uniform4fv(U.b, data); gl.uniform4fv(U.box, S.box);
        var dusk = smooth(.44, .55, t); gl.uniform3fv(U.low, colour.low.map(function (v, i) { return mix(v, colour.mid[i] * 1.22, dusk); }));   // the bright bottom dims before the text lands on it
         gl.uniform1f(U.frame, S.frame); gl.drawArrays(gl.TRIANGLES, 0, 3);
      } else canvas.style.clipPath = "circle(" + soft(.06, .24, t) * 75 + "% at 50% 50%)";
      var P = S.product, bob = reduced ? 0 : Math.sin(clock * .9) * .012; product.style.visibility = P.a > 0 ? "visible" : "hidden"; product.style.opacity = P.a.toFixed(3);
      product.style.transform = "translate(-50%,-50%) translate3d(0," + (-(P.y + bob) * unit).toFixed(1) + "px,0) rotate(" + (P.r + bob).toFixed(4) + "rad) scale(" + P.s.toFixed(4) + ")";
      copy.style.visibility = t > .52 ? "visible" : "hidden"; rolls.forEach(function (l, i) { l.style.transform = "translate3d(0," + (110 * (1 - soft(.54 + i * .012, .61 + i * .012, t))).toFixed(1) + "%,0)"; });
      facts.forEach(function (f, i) { var k = soft(.6 + i * .025, .68 + i * .025, t); f.style.opacity = k.toFixed(3); f.style.transform = "translate3d(0," + (24 * (1 - k)).toFixed(1) + "px,0)"; f.style.visibility = k > 0 ? "visible" : "hidden"; });
      if (o.onUpdate) o.onUpdate({ progress: prog });
    }
    function frame(t) {
      raf = 0; if (!alive) return; var dt = Math.min(.05, (t - (last || t)) / 1000); last = t; clock += dt;
      prog += (target - prog) * (reduced ? 1 : 1 - Math.exp(-o.smooth * dt)); if (Math.abs(target - prog) < 1e-5) prog = target; render();
      if (seen && !document.hidden && (prog !== target || (!reduced && prog > .06))) raf = requestAnimationFrame(frame); else last = 0;
    }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }
    function onScroll() { target = clamp((global.scrollY - top) / Math.max(1, root.offsetHeight - H), 0, 1); wake(); }
    global.addEventListener("scroll", onScroll, { passive: true }); document.addEventListener("visibilitychange", wake);
    var ro = new ResizeObserver(function () { measure(); onScroll(); }); ro.observe(stage);
    var io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }); io.observe(root);
    measure(); onScroll(); prog = target; render(); wake(); if (document.fonts) document.fonts.ready.then(function () { if (alive) { measure(); render(); } });

    return {
      get progress() { return prog; }, measure: measure,
      destroy: function () {
        alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); global.removeEventListener("scroll", onScroll); document.removeEventListener("visibilitychange", wake); copy.textContent = copyText;
        if (gl && gl.getExtension("WEBGL_lose_context")) gl.getExtension("WEBGL_lose_context").loseContext();
      }
    };
  }

  global.CellSplit = { mount: mount };
})(window);
