/*
 * Lamplighter — one window is lit; sparks pour out of it, circle the houses and switch on the street window by window.
 * Rebuilt from the homepage of Vértigo Marketing (vertigomkt.com).
 *
 *   Lamplighter.mount(root, { street, sky, size, roof, houses }) → { choose(i | -1), off(), on(), destroy() }
 *
 * One photo is enough. Its blue channel hardly contains any lamp light, so it serves as the unlit street; the full colours
 * come back only where a window is on. Sparks fly on one 3D path worked out in the vertex shader, and the half of the loop
 * that lies behind the houses is hidden by the transparent sky of the same photo.
 */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  var MAX = 28;

  var QUAD = "#version 300 es\nin vec2 p; out vec2 v; void main(){ v = p * .5 + .5; v.y = 1. - v.y; gl_Position = vec4(p, 0., 1.); }";

  // px: position on the stage in css px, from the top left. box: where the photo lies, x y w h
  var STREET = "#version 300 es\nprecision highp float; in vec2 v; out vec4 c; uniform sampler2D uStreet, uSky; uniform vec2 uStage; uniform vec4 uBox; uniform vec2 uSize; uniform vec4 uWin[" + MAX + "]; uniform float uOn[" + MAX + "]; uniform int uCount; uniform float uTime, uBeam, uBeamX, uRoof, uAll, uPan;" +
    "float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }" +
    "float ray(vec2 p, vec2 o, float a, float w){ vec2 d = p - o; float up = -d.y; if (up < 0.) return 0.; float x = d.x - tan(a) * up; float s = w * (.05 + up * .0052); return exp(-x * x / (s * s)) * exp(-up * .0052 / (uBox.w / 600.)) ; }" +
    "void main(){ vec2 px = v * uStage, q = (px - uBox.xy) / uBox.zw, at = q * uSize;" +
    // sky: a real evening sky, turned to night, a little lighter near the roofs
    "  vec3 s = texture(uSky, vec2(fract(v.x * .8 + .1 - uPan * .00004), clamp(px.y / (uBox.y + uBox.w * .3), 0., 1.))).rgb; float sl = dot(s, vec3(.2, .3, .5)); vec3 sky = mix(vec3(.0018, .0040, .0150), vec3(.020, .032, .082), sl * .9 + .35 * v.y); sky += vec3(.085, .036, .010) * uAll * smoothstep(.45, 1., px.y / (uBox.y + uBox.w * .16)) * .55;" +
    "  vec4 t = texture(uStreet, q); t.a *= step(0., q.y) * step(q.y, 1.) * step(0., q.x) * step(q.x, 1.); t.a = smoothstep(.12, .92, t.a); vec3 col = pow(t.rgb, vec3(2.1));" +
    "  float cold = col.b * .8 + min(col.r, col.g) * .25; vec3 night = cold * vec3(.060, .105, .260) + vec3(.0006, .0012, .0036);" +
    "  float warm = smoothstep(.02, .30, t.r - t.b), glow = 0., in_ = 0., wet = 0.; float ground = smoothstep(.862, .885, q.y);" +
    "  for (int i = 0; i < uCount; i++) { vec4 w = uWin[i]; float on = uOn[i]; if (on < .002) continue; vec2 m = (w.xy + w.zw) * .5, h = (w.zw - w.xy) * .5; vec2 e = abs(at - m) - h; float d = length(max(e, 0.)); float area = sqrt(h.x * h.y);" +
    "    in_ += on * smoothstep(3., -3., max(e.x, e.y)); glow += on * exp(-d / (area * .62)) * .80 + on * exp(-d / (area * 2.2)) * .13;" +
    "    if (m.y > uSize.y * .5) wet += on * exp(-pow((at.x - m.x) / (h.x * 1.25), 2.)) * min(1., area / 90.); }" +
    "  vec3 lampc = vec3(1., .56, .20); float lum = dot(col, vec3(.3, .55, .15));" +
    // behind glass: the photo's own colours, plus a warm room for windows that were dark when it was taken
    "  vec3 room = col * vec3(2.5, 1.9, 1.35) + lampc * (.055 + .20 * smoothstep(.55, .02, lum) * .5) * (1. - .5 * warm);" +
    "  vec3 lit = night + col * lampc * glow * 2.1 * (1. - ground);" +
    "  lit = mix(lit, room, clamp(in_, 0., 1.)); lit += room * max(in_ - 1., 0.) * .55;" +
    "  lit += ground * (col * vec3(1.9, 1.35, .9) * warm * 1.6 + col * lampc * .9) * min(wet, 1.4);" +
    "  lit += col * lampc * .05 * uAll;" +
    // two beams from behind the roofs for the house that was chosen
    "  float b = 0.; if (uBeam > .001) { vec2 o = vec2(uBeamX, uBox.y + uBox.w * (uRoof + .05)); float sway = sin(uTime * .5) * .05; b = ray(px, o + vec2(-14., 0.), -.42 + sway, 46.) + ray(px, o + vec2(14., 0.), .42 - sway, 46.) + ray(px, o, sway * .8, 60.) * .7; }" +
    "  sky += vec3(1., .66, .30) * b * uBeam * .30 * mix(.42, 1., smoothstep(uBox.y - uBox.w * .02, uBox.y + uBox.w * .05, px.y));" +
    "  vec3 o = mix(sky, lit, t.a); o = 1. - exp(-o * 1.7); o = pow(o, vec3(1. / 2.05)); o += (hash(px + fract(uTime)) - .5) * .014; c = vec4(o, 1.); }";

  // seed: four random numbers; aim: window and place in it. One quad per spark, stretched from where it is to where it was
  var SPARK_V = "#version 300 es\nprecision highp float; in vec2 p; in vec4 seed; in vec3 aim; out vec2 q; out float heat, behind; uniform vec2 uStage, uSize; uniform vec4 uBox, uFrom; uniform vec4 uWin[" + MAX + "]; uniform float uT, uStream, uFly, uLoop, uRoof, uDpr, uFocus, uPickN, uGain; uniform int uPick[8];" +
    "vec2 place(vec2 a){ return uBox.xy + a / uSize * uBox.zw; }" +
    "vec4 target(){ int k = uPickN > .5 ? uPick[int(floor(seed.w * uPickN * .999))] : int(aim.x); return uWin[k]; }" +
    "vec3 path(float u){ vec4 g = target(); vec2 a = place(mix(uFrom.xy, uFrom.zw, .2 + .6 * seed.xy)), b = place(mix(g.xy, g.zw, .12 + .76 * aim.yz)); float R = min(uStage.x * .40, uBox.w * .85), top = uBox.y + uBox.w * uRoof;" +
    // the loop: a spiral around the houses that gets tighter and lower; z > 0 is on our side
    "  float dir = a.x > uFocus ? 1. : -1., an = dir * (-.35 + u * 8.2), r = R * mix(1.12, .5, smoothstep(.1, .85, u)); vec2 fuzz = (seed.zw - .5) * uBox.w * mix(.05, .20, u) + vec2(sin(u * 17. + seed.x * 40.), cos(u * 13. + seed.y * 40.)) * uBox.w * .010; vec3 loop_ = vec3(uFocus + cos(an) * r + fuzz.x, top + mix(-.13, .20, u) * uBox.w + sin(an) * r * .27 + fuzz.y, sin(an));" +
    // a short hop: an arc over the roofs
    "  vec3 hop = vec3(mix(a, b, smoothstep(0., 1., u)) + fuzz * 1.1 * sin(u * 3.14159), 1.); hop.y -= sin(u * 3.14159) * uBox.w * (.30 + .22 * seed.z); vec3 m = mix(hop, loop_, uLoop);" +
    "  float leave = smoothstep(0., mix(.30, .20, uLoop), u), land = smoothstep(mix(.6, .70, uLoop), 1., u); land *= land; vec3 o = mix(vec3(a, 1.), m, leave); return vec3(mix(o.xy, b, land), mix(o.z, 1., smoothstep(.0, .5, land))); }" +
    "void main(){ float u = (uT - seed.x * .35 * uStream - aim.x * 0. - seed.y * .65 * uStream) / (uFly * (.86 + .28 * seed.z)); q = p; heat = 0.; behind = 0.; if (u <= 0. || u >= 1.) { gl_Position = vec4(2., 2., 0., 1.); return; }" +
    "  vec3 n = path(u), l = path(max(u - .011, 0.)); vec2 d = n.xy - l.xy; float len = length(d); vec2 f = len > .01 ? d / len : vec2(1., 0.), s = vec2(-f.y, f.x); float big = seed.w > .985 ? 2.6 : 1.; float w = (.8 + 1.35 * seed.z) * big * (n.z > 0. ? 1.15 : .85) * uBox.w / 620.; len = min(len, 34.);" +
    "  vec2 px = n.xy + f * (p.x * .5 - .5) * len + (f * p.x + s * p.y) * w * 2.2; heat = smoothstep(0., .04, u) * (1. - .55 * smoothstep(.93, 1., u)) * (.45 + .75 * seed.y) * (.75 + .25 * sin(u * 90. + seed.x * 60.)) / big * uGain; behind = n.z < 0. ? 1. : 0.;" +
    "  gl_Position = vec4(px.x / uStage.x * 2. - 1., 1. - px.y / uStage.y * 2., 0., 1.); }";
  var SPARK_F = "#version 300 es\nprecision highp float; in vec2 q; in float heat, behind; out vec4 c; uniform sampler2D uStreet; uniform vec4 uBox; uniform vec2 uStage; uniform float uDpr; void main(){ if (behind > .5) { vec2 px = vec2(gl_FragCoord.x, uStage.y * uDpr - gl_FragCoord.y) / uDpr, t = (px - uBox.xy) / uBox.zw; if (t.x > 0. && t.x < 1. && t.y > 0. && t.y < 1. && texture(uStreet, t).a > .5) discard; } float r = length(q); float g = exp(-r * r * 9.) + exp(-r * r * 2.6) * .24 * (1. - smoothstep(.8, 1., r)); c = vec4(mix(vec3(1., .40, .07), vec3(1., .78, .42), g * g) * g * heat * .85, 0.); }";

  function mount(root, options) {
    var o = Object.assign({
      street: "", sky: "", size: [2000, 857], // the picture and the size its coordinates are given in
      roof: 118,                    // height of the roof line in it
      houses: [],                   // { name, title, text, x: [from, to], windows: [[x0, y0, x1, y1], …] }
      sparks: 3400,                 // half of it on phones
      stream: 2.6, fly: 3.1,        // seconds the window keeps pouring, seconds one spark is on its way
      hop: 1.15,                    // seconds from one house to the next
      night: "Good night.",         // the title while the street is dark again
      autoplay: true, onLit: null, onChoose: null
    }, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches, html = root.innerHTML, cls = root.className, alive = true, raf = 0, then = 0, visible = true;
    function one(s) { return root.querySelector(s); }
    var view = one("[data-lm-view]"), count = one("[data-lm-count]"), sign = one("[data-lm-sign]"), nav = one("[data-lm-doors]"), W = 1, H = 1, dpr = 1, box = [0, 0, 1, 1];
    var title = one("[data-lm-title]"), words = title.textContent, wins = [], owner = []; o.houses.forEach(function (h, i) { h.list = h.windows.map(function (w) { wins.push(w); owner.push(i); return wins.length - 1; }); });
    var on = wins.map(function () { return 0; }), at = wins.map(function () { return 0; }), chosen = -1, state = "dark", clock = 0, now = 0, first = 0, pan = 0, panTo = 0, beam = 0, beamX = 0, all_ = 0, hops = [], lights = 0;

    /* ---------- buttons ---------- */
    var buttons = o.houses.map(function (h, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = h.name; b.setAttribute("aria-pressed", "false"); b.addEventListener("click", function () { choose(chosen === i ? -1 : i); }); nav.appendChild(b); return b; });
    var off_ = document.createElement("button"); off_.type = "button"; off_.dataset.off = ""; off_.textContent = "Lights out"; off_.addEventListener("click", function () { if (state === "out") light(); else out(); }); nav.appendChild(off_);

    /* ---------- the two programs ---------- */
    var gl = view.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" }), ready = false, flat = null;
    function program(a, b) { var p = gl.createProgram(); [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]].forEach(function (d) { var s = gl.createShader(d[0]); gl.shaderSource(s, d[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("Lamplighter: " + gl.getShaderInfoLog(s)); gl.attachShader(p, s); }); gl.linkProgram(p); var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var k = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[k] = gl.getUniformLocation(p, k); } return { p: p, u: u }; }
    var scene, spark, quadA, sparkA, N = 0, tex = [];
    function texture(im, unit) { var t = gl.createTexture(); tex.push(t); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, unit ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    function setup() {
      scene = program(QUAD, STREET); spark = program(SPARK_V, SPARK_F); N = global.innerWidth <= 800 ? o.sparks / 2 | 0 : o.sparks;
      var corners = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      function corner(pr) { var a = gl.createVertexArray(), l = gl.getAttribLocation(pr.p, "p"); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); return a; }
      quadA = corner(scene); sparkA = corner(spark); var d = new Float32Array(N * 7), areas = wins.map(function (w) { return Math.sqrt((w[2] - w[0]) * (w[3] - w[1])); }), sum = areas.reduce(function (a, b) { return a + b; }, 0);
      for (var i = 0; i < N; i++) { var r = Math.random() * sum, k = 0; while (k < wins.length - 1 && (r -= areas[k]) > 0) k++; d.set([Math.random(), Math.random(), Math.random(), Math.random(), k, Math.random(), Math.random()], i * 7); }
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); [["seed", 4, 0], ["aim", 3, 16]].forEach(function (a) { var l = gl.getAttribLocation(spark.p, a[0]); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, a[1], gl.FLOAT, false, 28, a[2]); gl.vertexAttribDivisor(l, 1); });
      gl.bindVertexArray(null);
    }

    /* ---------- where everything is ---------- */
    function measure() {
      if (!root.clientWidth) return; W = root.clientWidth; H = root.clientHeight; dpr = Math.min(global.devicePixelRatio || 1, W <= 800 ? 2 : 1.6); if (view.width !== Math.round(W * dpr) || view.height !== Math.round(H * dpr)) { view.width = Math.round(W * dpr); view.height = Math.round(H * dpr); }
      // as wide as the stage, but never lower than .62 of its height; the sky keeps the top, the road may be cut off
      var h = Math.max(W * o.size[1] / o.size[0], H * .66), w = h * o.size[0] / o.size[1]; box = [(W - w) / 2, Math.max(H - h, H * .23), w, h]; panTo = pan = limit(chosen < 0 ? 0 : centre(chosen)); first = start(); wake();
    }
    function sx(x) { return box[0] + x / o.size[0] * box[2] + pan; }
    function limit(p) { return clamp(p, box[0], -box[0]); }
    function centre(i) { return W / 2 - (box[0] + (o.houses[i].x[0] + o.houses[i].x[1]) / 2 / o.size[0] * box[2]); }
    // the window that was never dark: upstairs, on the right, but on the screen
    function start() { var best = 0, score = -1e9; wins.forEach(function (w, i) { var x = sx((w[0] + w[2]) / 2); if (w[1] < o.size[1] * .4 && x > W * .04 && x < W * .94 && x > score) { score = x; best = i; } }); return best; }

    /* ---------- the evening ---------- */
    function light() {
      state = "lighting"; clock = 0; hops = []; root.classList.remove("is-out", "is-lit"); title.textContent = words; off_.textContent = "Lights out"; if (count) { count.querySelector("b").textContent = "1"; count.querySelector("span").textContent = "window lit"; }
      // windows come on in the order in which the spiral reaches them, from far to near the first one
      var order = wins.map(function (w, i) { return i; }).filter(function (i) { return i !== first; }).sort(function (a, b) { return Math.abs(wins[b][0] - wins[first][0]) + wins[b][1] * .3 - Math.abs(wins[a][0] - wins[first][0]) - wins[a][1] * .3; });
      at[first] = -9; order.forEach(function (k, n) { at[k] = o.fly * .93 + (o.stream * .82) * Math.pow((n + .4) / order.length, .85); }); if (reduced || !gl) { on = on.map(function () { return 1; }); done(); } wake();
    }
    function done() { state = "lit"; root.classList.add("is-lit"); if (o.onLit) o.onLit(); }
    function out() { choose(-1); state = "out"; clock = 0; root.classList.add("is-out"); title.textContent = o.night; off_.textContent = "Light the street"; wake(); }
    function choose(i) {
      if (i === chosen || state === "lighting") return; var was = chosen; if (i >= 0 && state === "out") light(); if (state === "lighting" && !reduced) return; chosen = i; buttons.forEach(function (b, k) { b.setAttribute("aria-pressed", String(k === i)); });
      root.classList.toggle("has-sign", i >= 0); sign.classList.remove("is-up");
      if (i >= 0) {
        var h = o.houses[i], from = was >= 0 ? o.houses[was].list[0] : near(i); panTo = limit(centre(i)); sign.children[0].textContent = h.title; sign.children[1].textContent = h.text; void sign.offsetWidth; var half = sign.offsetWidth / 2 + 16, x = box[0] + (h.x[0] + h.x[1]) / 2 / o.size[0] * box[2] + panTo; sign.style.setProperty("--x", clamp(x, half, Math.max(half, W - half)) + "px"); sign.classList.add("is-up"); beamX = x - panTo;
        if (!reduced && ready) hops.push({ t: 0, from: from, to: h.list }); if (hops.length > 4) hops.shift();
        if (W <= 800) buttons[i].scrollIntoView({ block: "nearest", inline: "center", behavior: reduced ? "auto" : "smooth" });
      } else panTo = limit(0);
      if (o.onChoose) o.onChoose(i); wake();
    }
    // sparks come from the neighbour's window
    function near(i) { var n = i > 0 ? i - 1 : 1; return o.houses[n] ? o.houses[n].list[0] : 0; }

    /* ---------- pointer: walk along the houses ---------- */
    var over = 0; function under(e) { var r = view.getBoundingClientRect(), x = (e.clientX - r.left - box[0] - pan) / box[2] * o.size[0], y = (e.clientY - r.top - box[1]) / box[3] * o.size[1]; if (y < o.roof * .8) return -1; for (var i = 0; i < o.houses.length; i++) if (x >= o.houses[i].x[0] && x < o.houses[i].x[1]) return i; return -1; }
    function move(e) { if (e.pointerType === "touch" || state !== "lit") return; var i = under(e); view.classList.toggle("is-over", i >= 0); global.clearTimeout(over); if (i !== chosen) over = global.setTimeout(function () { if (alive && state === "lit") choose(i); }, 130); }
    function tap(e) { var i = under(e); global.clearTimeout(over); if (e.pointerType === "touch" || e.pointerType === undefined) choose(i === chosen ? -1 : i); else if (i >= 0) choose(i); }
    // on to the buttons: keep the house; anywhere else: the whole street again
    function leave(e) { global.clearTimeout(over); if (e.pointerType === "touch" || state !== "lit" || chosen < 0 || nav.contains(e.relatedTarget)) return; over = global.setTimeout(function () { if (alive && state === "lit") choose(-1); }, 130); }
    view.addEventListener("pointermove", move); view.addEventListener("click", tap); view.addEventListener("pointerleave", leave);

    /* ---------- draw ---------- */
    var winBuf = new Float32Array(MAX * 4), onBuf = new Float32Array(MAX); wins.forEach(function (w, i) { winBuf.set(w, i * 4); });
    function burst(t, from, loop, stream, fly, pick, n, gain) { var u = spark.u; gl.uniform1f(u.uT, t); gl.uniform4fv(u.uFrom, wins[from]); gl.uniform1f(u.uLoop, loop); gl.uniform1f(u.uStream, stream); gl.uniform1f(u.uFly, fly); gl.uniform1f(u.uGain, gain); gl.uniform1f(u.uPickN, pick ? pick.length : 0); if (pick) { var a = new Int32Array(8); a.set(pick.slice(0, 8)); gl.uniform1iv(u.uPick, a); } gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
    function draw() {
      var b = [box[0] + pan, box[1], box[2], box[3]], u = scene.u; gl.viewport(0, 0, view.width, view.height); gl.disable(gl.BLEND); gl.useProgram(scene.p); gl.bindVertexArray(quadA);
      wins.forEach(function (w, i) { var f = chosen < 0 ? 1 : 1 + ((owner[i] === chosen ? 1.4 : .13) - 1) * beam; onBuf[i] = on[i] * f; }); gl.uniform1i(u.uStreet, 0); gl.uniform1i(u.uSky, 1); gl.uniform2f(u.uStage, W, H); gl.uniform4fv(u.uBox, b); gl.uniform2fv(u.uSize, o.size); gl.uniform4fv(u.uWin, winBuf); gl.uniform1fv(u.uOn, onBuf); gl.uniform1i(u.uCount, wins.length); gl.uniform1f(u.uTime, reduced ? 1 : now); gl.uniform1f(u.uBeam, beam * all_); gl.uniform1f(u.uBeamX, beamX + pan); gl.uniform1f(u.uRoof, o.roof / o.size[1]); gl.uniform1f(u.uAll, all_ * (1 - .8 * beam)); gl.uniform1f(u.uPan, pan); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (state !== "lighting" && !hops.length) return;
      u = spark.u; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(spark.p); gl.bindVertexArray(sparkA); gl.uniform1i(u.uStreet, 0); gl.uniform2f(u.uStage, W, H); gl.uniform4fv(u.uBox, b); gl.uniform2fv(u.uSize, o.size); gl.uniform4fv(u.uWin, winBuf); gl.uniform1f(u.uRoof, o.roof / o.size[1]); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uFocus, W / 2);
      if (state === "lighting") burst(clock, first, 1, o.stream, o.fly, null, N, 1); hops.forEach(function (h) { burst(h.t, h.from, 0, .5, o.hop, h.to, Math.min(N, 420), .9); });
    }

    function frame(ms) {
      raf = 0; if (!alive || !visible) return; var dt = Math.min(.05, (ms - then) / 1000 || .016); then = ms; now += dt; clock += dt; var busy = false, n = 0;
      on.forEach(function (v, i) {
        var to = state === "dark" ? (i === first ? 1 : 0) : state === "lit" ? 1 : state === "lighting" ? (clock > at[i] ? 1 : 0) : (clock > .12 + (i * 7 % wins.length) / wins.length * 1.1 && i !== first ? 0 : 1);
        var next = v + (to - v) * (reduced ? 1 : 1 - Math.exp(-dt * (to ? 3.4 : 9))); if (Math.abs(to - next) < .003) next = to; else busy = true; on[i] = next; if (to) n++;
      });
      // a gas lamp stutters before it burns
      var shown = on; if (state === "lighting") shown = on.map(function (v, i) { var a = clock - at[i]; return a > 0 && a < .5 && Math.sin(a * 61 + i * 5) > .35 ? v * .35 : v; });
      if (count && state === "lighting" && n !== lights) { lights = n; count.querySelector("b").textContent = n; count.querySelector("span").textContent = n === 1 ? "window lit" : "windows lit"; }
      if (state === "lighting" && clock > o.fly + o.stream + .5) done();
      var k = reduced ? 1 : 1 - Math.exp(-dt * 4.5), sum = on.reduce(function (a, b) { return a + b; }, 0) / on.length, t = chosen >= 0 ? 1 : 0; beam += (t - beam) * k; all_ = sum; if (Math.abs(t - beam) > .002) busy = true; else beam = t; pan += (panTo - pan) * k; if (Math.abs(panTo - pan) > .1) busy = true; else pan = panTo;
      hops.forEach(function (h) { h.t += dt; }); hops = hops.filter(function (h) { return h.t < o.hop * 1.2 + .6; });
      if (ready) { var keep = on; on = shown; draw(); on = keep; }
      // beams sway and film grain moves only while somebody is looking at a house
      if (state === "lighting" || hops.length || busy || chosen >= 0 && !reduced) wake(); else then = 0;
    }
    function wake() { if (!raf && alive && visible) raf = global.requestAnimationFrame(frame); }

    function load(src) { return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = src; }); }
    var ro = new ResizeObserver(measure); ro.observe(root); var io = new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) wake(); }); io.observe(root); measure(); on[first] = 1;
    if (gl) Promise.all([load(o.street), load(o.sky)]).then(function (im) { if (!alive) return; setup(); texture(im[0], 0); texture(im[1], 1); ready = true; measure(); on = on.map(function (v, i) { return i === first ? 1 : 0; }); wake(); if (o.autoplay) global.setTimeout(function () { if (alive) light(); }, reduced ? 0 : 500); });
    else { flat = new Image(); flat.src = o.street; flat.alt = ""; flat.className = "lm__flat"; view.after(flat); view.style.display = "none"; global.setTimeout(function () { if (alive) light(); }, 400); }

    return {
      choose: choose, off: out, on: light,
      destroy: function () { alive = false; global.cancelAnimationFrame(raf); global.clearTimeout(over); ro.disconnect(); io.disconnect(); view.removeEventListener("pointermove", move); view.removeEventListener("click", tap); view.removeEventListener("pointerleave", leave); if (gl) { var x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); } root.innerHTML = html; root.className = cls; }
    };
  }

  global.Lamplighter = { mount: mount };
})(window);
