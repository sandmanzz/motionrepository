/*
 * Globe Floor — a small wire globe grows until its top is the floor of the page, with pictures lying on it.
 * Rebuilt from Griflan Labs (labs.griflan.com).
 *
 *   GlobeFloor.mount(root, { atlas, cols, rows, sets, ... }) → { grow, moveTo(x, y), destroy() }
 *
 * One fragment shader. Each pixel is taken as a point on a ball seen from far away (no perspective):
 *   x, y = (pixel − centre) / radius,  z = √(1 − x² − y²)
 * The ball is tipped back by `tip`, then longitude and latitude give the cell. Pictures, lines and picking
 * all read that one cell address, so moving the floor is just adding an offset to it, without an end.
 * Growing = radius .115 → 1.0, centre from the middle of the stage to far below it, tip 14° → 36°.
 */
(function (global) {
  "use strict";

  var CELL = [.108, .088];           // one cell in radians, longitude x latitude
  var PITCH = [4, 4], SET = [3, 2];  // a set of 3 x 2 pictures in every 4 x 4 cells

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function mod(a, n) { return ((a % n) + n) % n; }
  function hex(c) { c = c.trim(); return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16) / 255; }); }

  var VERT = "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FRAG = "#version 300 es\nprecision highp float;precision highp sampler2DArray;out vec4 o;" +
    "uniform vec2 mid,off;uniform float R,tip,tiles,glow,time,dpr;uniform vec3 bg,line,hot;uniform vec4 over;uniform sampler2DArray pics;" +
    "vec3 rainbow(float h){return .5+.5*cos(6.2831853*(h+vec3(0.,.33,.67)));}" +
    "void main(){vec2 q=(gl_FragCoord.xy-mid)/R;float d=dot(q,q);vec3 col=bg;" +
    " if(d<1.){float z=sqrt(1.-d);vec3 p=vec3(q,z);float c=cos(tip),s=sin(tip);p=vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);" +
    "  float u=atan(p.x,p.z),v=asin(clamp(p.y,-1.,1.));" +
    // cell address, and how many cells one pixel covers (from the ball itself, so it never jumps)
    "  vec2 g=vec2(u/" + CELL[0] + ",v/" + CELL[1] + ");vec2 fw=max(fwidth(g),1e-4);if(abs(u)>3.)fw=vec2(9.);g+=off;" +
    "  float side=mix(.22,1.,smoothstep(.0,.95,cos(u)));float rim=1.-sqrt(d);" +
    "  vec2 a=abs(fract(g-.5)-.5)/fw;vec2 l=(1.-smoothstep(.35*dpr,.35*dpr+1.,a))*clamp(.55/fw/dpr,0.,1.);float ln=max(l.x,l.y);" +
    // small globe: the lines carry a slow spectrum that gathers low on the ball
    "  float m=smoothstep(1.05,.1,length(q-vec2(sin(time*.9)*.25,-.32+.2*cos(time*.7))));" +
    "  vec3 spec=rainbow(.62+q.y*.55+q.x*.18+time*.08);" +
    "  col=mix(col,mix(line*side,mix(line,spec*1.25,m),glow),ln*mix(1.,.95,glow)*smoothstep(0.,.012,rim+glow));col+=spec*m*glow*.1;" +
    // pictures
    "  vec2 b=floor(g/vec2(" + PITCH.join(".,") + ".)),f=g-b*vec2(" + PITCH.join(".,") + ".);" +
    "  if(tiles>.001&&f.x<" + SET[0] + ".&&f.y<" + SET[1] + "."+"){vec2 i=floor(f),t=f-i;float id=i.x+(1.-i.y)*3.+6.*mod(b.x+b.y*2.,4.);" +
    "   vec2 gx=dFdx(g-off),gy=dFdy(g-off);vec3 pic=textureGrad(pics,vec3(t.x,1.-t.y,id),vec2(gx.x,-gx.y),vec2(gy.x,-gy.y)).rgb;" +
    "   vec2 e=smoothstep(vec2(0.),fw*1.2,t-.012)*smoothstep(vec2(0.),fw*1.2,.988-t);float k=tiles*e.x*e.y*smoothstep(.004,.075,rim);" +
    "   float on=over.z*(b==over.xy?1.:0.);float lit=side*mix(1.,mix(.42,1.08,on),over.z*over.w);" +
    "   col=mix(col,pic*lit,k);}" +
    " }" +
    // a faint halo round the small globe
    " else col+=line*.5*glow*exp(-(sqrt(d)-1.)*9.);" +
    " o=vec4(col,1.);}";

  function mount(root, options) {
    var o = Object.assign({
      atlas: "", cols: 6, rows: 4,       // one image with cols x rows pictures; every row of six is one set
      sets: [],                          // name of each row
      drift: .22,                        // cells per second towards you
      hold: 900, growMs: 2300,           // the small globe turns for `hold` ms, then grows
      wheel: true,                       // the wheel moves the floor instead of the page
      onPick: null                       // fn({ index, name })
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function $(s) { return root.querySelector("[data-gf-" + s + "]"); }
    var canvas = $("canvas"), head = $("head"), brand = $("brand"), label = $("label"), news = $("news");
    var gl = canvas.getContext("webgl2", { antialias: false, alpha: false }), U = {}, count = o.cols * o.rows;
    news.firstElementChild.innerHTML += news.firstElementChild.innerHTML;       // twice, for a seamless loop
    if (!gl) { root.classList.add("is-flat"); root.style.setProperty("--gf-sheet", "url(" + new URL(o.atlas, location.href) + ")"); return { grow: 1, moveTo: function () {}, destroy: function () {} }; }

    var pr = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (s) { var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(pr, sh); });
    gl.linkProgram(pr); gl.useProgram(pr);
    ["mid", "off", "R", "tip", "tiles", "glow", "time", "dpr", "bg", "line", "hot", "over"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var css = getComputedStyle(root); gl.uniform3fv(U.bg, hex(css.getPropertyValue("--gf-bg"))); gl.uniform3fv(U.line, hex(css.getPropertyValue("--gf-line")));
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture()); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA, 1, 1, count, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

    var img = new Image(), ready = false;
    img.onload = function () {
      if (!alive) return;
      var w = Math.floor(img.width / o.cols), h = Math.floor(img.height / o.rows), c = document.createElement("canvas"), x = c.getContext("2d"); c.width = w; c.height = h;
      gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA, w, h, count, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (var i = 0; i < count; i++) { x.drawImage(img, i % o.cols * w, Math.floor(i / o.cols) * h, w, h, 0, 0, w, h); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, c); }
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      var an = gl.getExtension("EXT_texture_filter_anisotropic"); if (an) gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      ready = true; wake();
    };
    img.src = o.atlas;

    /* ---------- state ---------- */
    var W = 1, H = 1, dpr = 1, headH = 0, brandAt = { x: 0, y: 0 };
    var off = { x: 1.5, y: 0 }, vel = { x: 0, y: 0 }, clock = 0, born = 0, grow = reduced ? 1 : 0, tilesIn = reduced ? 1 : 0;
    var raf = 0, last = 0, alive = true, seen = true, mouse = null, drag = null, over = { bx: 0, by: 0, on: 0, id: -1 }, goal = null, lab = { x: 0, y: 0 };

    function measure() {
      W = root.clientWidth; H = root.clientHeight; dpr = Math.min(global.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); gl.viewport(0, 0, canvas.width, canvas.height);
      headH = head.offsetHeight;
      brand.style.transform = "none"; var r = brand.getBoundingClientRect(), s = root.getBoundingClientRect(); brandAt = { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2 };
    }
    // where the ball is for a given growth; y grows downwards here
    function ball(g) {
      var big = Math.max(W * 1.02, H * 1.05), r0 = Math.min(W, H) * .115, r = r0 * Math.pow(big / r0, g), t = Math.pow(g, .8);
      return { r: r, x: W / 2, y: mix(H * .54, headH + H * .035 + r, t), tip: mix(.24, .63, g) };
    }
    // the cell under a point of the stage, same maths as the shader
    function cellAt(x, y) {
      var B = ball(1), qx = (x - B.x) / B.r, qy = (B.y - y) / B.r, d = qx * qx + qy * qy; if (d >= 1) return null;
      var z = Math.sqrt(1 - d), c = Math.cos(B.tip), s = Math.sin(B.tip), py = c * qy - s * z, pz = s * qy + c * z;
      return { x: Math.atan2(qx, pz) / CELL[0] + off.x, y: Math.asin(clamp(py, -1, 1)) / CELL[1] + off.y };
    }
    function pick(x, y) {
      var g = y > headH && cellAt(x, y); if (!g) return null;
      var bx = Math.floor(g.x / PITCH[0]), by = Math.floor(g.y / PITCH[1]), fx = g.x - bx * PITCH[0], fy = g.y - by * PITCH[1];
      return fx < SET[0] && fy < SET[1] ? { bx: bx, by: by, id: mod(bx + by * 2, o.rows) } : null;
    }

    function render() {
      var B = ball(grow), g1 = smooth(.0, .8, grow);
      gl.uniform2f(U.mid, B.x * dpr, (H - B.y) * dpr); gl.uniform1f(U.R, B.r * dpr); gl.uniform1f(U.tip, B.tip); gl.uniform1f(U.dpr, dpr);
      gl.uniform2f(U.off, off.x, off.y); gl.uniform1f(U.time, clock); gl.uniform1f(U.glow, (1 - smooth(.35, 1, grow)) * smooth(0, .9, clock || 1)); gl.uniform1f(U.tiles, tilesIn);
      gl.uniform4f(U.over, over.bx, over.by, over.on, 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // the wordmark starts above the globe and rides up into the header
      var k = 1 - g1, bx = (W / 2 - brandAt.x) * k, by = (H * .54 - Math.min(W, H) * .115 - 56 - brandAt.y) * k;
      brand.style.transform = grow < 1 ? "translate3d(" + bx.toFixed(1) + "px," + by.toFixed(1) + "px,0) scale(" + (1 + .35 * k).toFixed(3) + ")" : "";
      var h = smooth(.7, 1, grow); head.style.borderColor = h > .5 ? "" : "transparent"; head.style.background = h > .5 ? "" : "none";
      Array.prototype.forEach.call(head.children, function (n) { if (n !== brand) n.style.opacity = h; else n.style.borderColor = h > .5 ? "" : "transparent"; }); news.style.opacity = h;
    }

    function frame(t) {
      raf = 0; if (!alive) return; var dt = Math.min(.05, (t - (last || t)) / 1000); last = t; if (!born) born = t; clock += dt;
      var e = clamp((t - born - o.hold) / o.growMs, 0, 1); if (!reduced) grow = e < .5 ? 8 * e * e * e * e : 1 - Math.pow(-2 * e + 2, 4) / 2;
      if (ready && grow > .86) tilesIn = Math.min(1, tilesIn + dt * 1.5);
      if (goal) { var k = 1 - Math.exp(-5.5 * dt); off.x += (goal.x - off.x) * k; off.y += (goal.y - off.y) * k; if (Math.hypot(goal.x - off.x, goal.y - off.y) < .003) goal = null; }
      else if (!drag) {
        var f = Math.exp(-3.2 * dt); vel.x *= f; vel.y *= f; off.x += vel.x * dt; off.y += vel.y * dt;
        if (!reduced && !over.hold) off.y += o.drift * dt * (grow < 1 ? 5 * (1 - grow) + 1 : 1);
      }
      var hit = mouse && !drag && grow >= 1 ? pick(mouse.x, mouse.y) : null; over.hold = !!hit;
      if (hit) { if (hit.bx !== over.bx || hit.by !== over.by) { over.bx = hit.bx; over.by = hit.by; } if (hit.id !== over.id) { over.id = hit.id; label.textContent = o.sets[hit.id] || "Set " + (hit.id + 1); } }
      over.on += ((hit ? 1 : 0) - over.on) * (1 - Math.exp(-9 * dt)); label.classList.toggle("is-on", !!hit); canvas.style.cursor = hit ? "pointer" : "";
      if (mouse) { lab.x += (mouse.x - lab.x) * (1 - Math.exp(-16 * dt)); lab.y += (mouse.y - lab.y) * (1 - Math.exp(-16 * dt)); label.style.transform = "translate3d(" + Math.min(lab.x + 18, W - 160).toFixed(1) + "px," + (lab.y + 18).toFixed(1) + "px,0)"; }
      render();
      if (seen && !document.hidden && (!reduced || goal || drag || mouse || Math.hypot(vel.x, vel.y) > .01 || tilesIn < 1)) raf = requestAnimationFrame(frame); else last = 0;
    }
    function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }

    /* ---------- hands ---------- */
    function at(e) { var r = root.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function onDown(e) { if (e.button || grow < 1) return; var p = at(e); drag = { id: e.pointerId, x: p.x, y: p.y, moved: 0, t: e.timeStamp }; goal = null; vel.x = vel.y = 0; canvas.setPointerCapture(e.pointerId); root.classList.add("is-dragging"); wake(); }
    function onMove(e) {
      var p = at(e); if (!mouse) { lab.x = p.x; lab.y = p.y; } mouse = e.pointerType === "touch" && !drag ? null : p;
      if (drag && e.pointerId === drag.id) {
        // the grabbed cell stays under the finger
        var a = cellAt(drag.x, drag.y), b = cellAt(p.x, p.y), dt = Math.max(8, e.timeStamp - drag.t) / 1000; drag.moved += Math.abs(p.x - drag.x) + Math.abs(p.y - drag.y);
        if (a && b) { var dx = a.x - b.x, dy = a.y - b.y; off.x += dx; off.y += dy; vel.x = mix(vel.x, clamp(dx / dt, -30, 30), .35); vel.y = mix(vel.y, clamp(dy / dt, -30, 30), .35); }
        drag.x = p.x; drag.y = p.y; drag.t = e.timeStamp;
      }
      wake();
    }
    function onUp(e) {
      if (!drag || e.pointerId !== drag.id) return; var p = at(e), tap = drag.moved < 6; if (e.timeStamp - drag.t > 90) vel.x = vel.y = 0;
      drag = null; root.classList.remove("is-dragging"); if (e.pointerType === "touch") mouse = null;
      var hit = tap && pick(p.x, p.y); if (hit) { vel.x = vel.y = 0; moveTo(hit.bx, hit.by); if (o.onPick) o.onPick({ index: hit.id, name: o.sets[hit.id] }); } wake();
    }
    function onLeave() { mouse = null; wake(); }
    function onWheel(e) { if (!o.wheel || grow < 1) return; e.preventDefault(); goal = null; vel.y = clamp(vel.y + e.deltaY * .022, -26, 26); vel.x = clamp(vel.x + e.deltaX * .022, -26, 26); wake(); }
    function onKey(e) { var k = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (!k || e.target !== root) return; e.preventDefault(); goal = null; vel.x += k[0] * 5; vel.y += k[1] * 5; wake(); }
    // bring one set to the middle of the floor
    function moveTo(bx, by) { var c = cellAt(W / 2, mix(headH, H, .52)); if (!c) return; goal = { x: off.x + (bx * PITCH[0] + SET[0] / 2) - c.x, y: off.y + (by * PITCH[1] + SET[1] / 2) - c.y }; if (reduced) { off.x = goal.x; off.y = goal.y; } wake(); }

    canvas.addEventListener("pointerdown", onDown); canvas.addEventListener("pointermove", onMove); canvas.addEventListener("pointerup", onUp); canvas.addEventListener("pointercancel", onUp); canvas.addEventListener("pointerleave", onLeave);
    root.addEventListener("wheel", onWheel, { passive: false }); root.addEventListener("keydown", onKey); document.addEventListener("visibilitychange", wake);
    var ro = new ResizeObserver(function () { measure(); render(); wake(); }); ro.observe(root);
    var io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }); io.observe(root);
    measure(); render(); wake(); if (document.fonts) document.fonts.ready.then(function () { if (alive) { measure(); wake(); } });

    return {
      get grow() { return grow; }, moveTo: moveTo,
      destroy: function () {
        alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", wake);
        canvas.removeEventListener("pointerdown", onDown); canvas.removeEventListener("pointermove", onMove); canvas.removeEventListener("pointerup", onUp); canvas.removeEventListener("pointercancel", onUp); canvas.removeEventListener("pointerleave", onLeave);
        root.removeEventListener("wheel", onWheel); root.removeEventListener("keydown", onKey);
        if (gl.getExtension("WEBGL_lose_context")) gl.getExtension("WEBGL_lose_context").loseContext();
      }
    };
  }

  global.GlobeFloor = { mount: mount };
})(window);
