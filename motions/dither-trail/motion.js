/*
 * Dither Trail — a full-bleed hero image/video; moving the cursor leaves a trail of tiny pixel blocks
 * (a 4×4 dither pattern per 16 px cell) that fades out. The media itself appears through the same dither.
 * Source: lamalama.com hero (custom WebGL2 composer), rebuilt with one WebGL2 program and no library.
 *
 * Velocity field (CPU, ~W/36 × H/36 cells, same as the original's CURSOR_SCALE_FACTOR 36):
 *   on every mousemove:  v += exp(−d²/r²) · (Δx, Δy) · 0.04        r = 0.04 (in height units, aspect-corrected)
 *   every frame:         v *= 1 − min(0.5, dt_ms / 250)
 *   the loop stops 1.5 s after the last move (original: lastTime − lastCursorTime < 1500)
 * Shader (ported): cell = 16 px, each cell split into 4×4 sub-blocks that switch on in the fixed order of
 *   the "LL" logo (drawLLLogo); |v| decides how many of the first 7 blocks are lit → a dithered blob that
 *   thins out as it decays. Lit blocks are painted in the cursor colour on top of the media.
 *   Intro: media opacity 1 − smoothstep(0, 1, 1 − p + 0.1·noise·(1 − p)) is ditherd with all 16 blocks;
 *   underneath, the media is shown as a 7-level halftone in the content colour.
 *
 * DitherTrail.mount(root, options) → { destroy, setIntro(p), poke(x, y, dx, dy) }
 */
(function () {
  "use strict";

  var DEFAULTS = {
    src: null,               // image or video URL (else: first [data-dt-media] inside root)
    pixel: 16,               // CSS px per cell (GRID_SIZE)
    scale: 36,               // CSS px per velocity cell (CURSOR_SCALE_FACTOR)
    radius: 0.04,
    strength: 0.04,
    keepAlive: 1500,         // ms the loop keeps running after the last move
    bg: "#1a1c1c",           // theme dark  (26, 28, 28)
    cursor: "#f9f4eb",       // offWhite    (249, 244, 235)
    content: "#f9f4eb",      // halftone colour during the intro
    intro: 1.6,              // s, dither reveal of the media (0 = none)
    introDelay: 0.2,
    distort: 0,              // 0..1: also push the media along the field (the hero uses 0)
    // concept hooks (off by default, so the original is unchanged)
    mode: "paint",           // "reveal": the trail uncovers the media (all 16 blocks) through a cover layer
    cover: null,             // reveal mode: URL of the cover image (default: the bg colour)
    persist: false,          // true: the field never decays (a scratch-off); false: decays as in the original
    touch: false             // true: also run on touch devices (touchmove draws the trail)
  };

  var VERT = "#version 300 es\nin vec2 p;out vec2 v_uv;void main(){v_uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
  var FRAG = [
    "#version 300 es",
    "precision highp float;",
    "in vec2 v_uv;",
    "uniform vec2 u_res;uniform float u_px;uniform vec2 u_dims;uniform float u_reveal;uniform float u_time;uniform float u_distort;",
    "uniform sampler2D u_content;uniform sampler2D u_cursor;",
    "uniform vec3 u_bg;uniform vec3 u_content_col;uniform vec3 u_cursor_col;",
    "uniform float u_mode;uniform float u_clear;uniform sampler2D u_cover;",
    "out vec4 o;",
    "float rand(vec2 n){return fract(sin(dot(n,vec2(12.98923445328,4.137643425614414)))*43758.54432453);}",
    "float noise(vec2 p){vec2 ip=floor(p);vec2 u=fract(p);u=u*u*(3.-2.*u);",
    " float r=mix(mix(rand(ip),rand(ip+vec2(1.,0.)),u.x),mix(rand(ip+vec2(0.,1.)),rand(ip+vec2(1.,1.)),u.x),u.y);return r*r;}",
    "mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}",
    "float eq(float a,float b){return 1.-ceil(abs(a-b)/20.);}",
    // the 4×4 order of the LL logo: block k turns on when opacity ≥ 1 − k/divider
    "float ll(vec2 r,float op,float full){",
    " float x=mod(round(mod(r.x,1.)*4.+1.5),4.);float y=mod(round(mod(r.y,1.)*4.+.5),4.);",
    " float pr=1./(7.+9.*full);float t=1.-op;float s=0.;",
    " s+=step(t,0.)*eq(0.,x)*eq(0.,y);s+=step(t,pr)*eq(0.,x)*eq(2.,y);s+=step(t,pr*2.)*eq(2.,x)*eq(1.,y);",
    " s+=step(t,pr*3.)*eq(3.,x)*eq(3.,y);s+=step(t,pr*4.)*eq(1.,x)*eq(3.,y);s+=step(t,pr*5.)*eq(0.,x)*eq(1.,y);",
    " s+=step(t,pr*6.)*eq(2.,x)*eq(0.,y);",
    " s+=full*(step(t,pr*7.)*eq(0.,x)*eq(3.,y)+step(t,pr*8.)*eq(1.,x)*eq(2.,y)+step(t,pr*9.)*eq(3.,x)*eq(2.,y)",
    "   +step(t,pr*10.)*eq(3.,x)*eq(0.,y)+step(t,pr*11.)*eq(2.,x)*eq(3.,y)+step(t,pr*12.)*eq(2.,x)*eq(2.,y)",
    "   +step(t,pr*13.)*eq(1.,x)*eq(0.,y)+step(t,pr*14.)*eq(1.,x)*eq(1.,y)+step(t,pr*15.)*eq(3.,x)*eq(1.,y));",
    " return min(1.,s);}",
    "void main(){",
    " vec2 uv=v_uv;vec2 full=u_res/u_px;vec2 ur=uv*full;",
    " vec2 rs=round(uv*full)/full;",
    " vec2 vf=texture(u_cursor,rs).rg;",
    " float cur=ll(ur,length(vf),0.);",
    // image cover
    " float cr=u_res.x/u_res.y,ir=u_dims.x/u_dims.y;vec2 st=uv;",
    " st.x/=max(1.,ir/cr);st.y/=max(1.,cr/ir);st.y+=max(0.,(cr-ir)/cr)/2.;st.x+=max(0.,(ir-cr)/ir)/2.;",
    " st-=vf*(.08+.02)*u_distort;",
    " vec4 tex=texture(u_content,vec2(st.x,1.-st.y));",
    // reveal mode: the same dither blocks (all 16) uncover the media through the cover; u_clear dissolves the rest
    " if(u_mode>.5){",
    "  float m=ll(ur,length(vf),1.);",
    "  float cz=.1*noise(rs*2.*rot(u_time/20000.)*4.);",
    "  float cl=ll(ur,1.-smoothstep(0.,1.,1.-u_clear+cz*(1.-u_clear)),1.);",
    "  m=max(m,cl);",
    "  vec3 cv=mix(u_bg,texture(u_cover,vec2(uv.x,1.-uv.y)).rgb,step(.5,u_mode-1.)+0.);",
    "  o=vec4(mix(cv,tex.rgb,m),1.);return;",
    " }",
    " float lum=(tex.r+tex.g+tex.b)/3.;",
    " float f=ll(ur,lum,0.);",
    " float co=clamp(f-cur,0.,1.);",
    " vec3 ng=clamp(tex.rgb-cur,0.,1.);",
    " float nz=.1*noise(rs*2.*rot(u_time/20000.)*4.);",
    " float nop=1.-smoothstep(0.,1.,1.-u_reveal+nz*(1.-u_reveal));",
    " nop=ll(ur,nop,1.);",
    " vec3 back=nop*ng+(1.-nop)*co*u_content_col;",
    " float cop=clamp(cur,0.,1.);",
    " float bop=nop+(1.-nop)*co+(1.-nop)*cop;",
    " float bgop=1.-min(1.,bop);",
    " o=vec4(u_bg*bgop+back+cop*u_cursor_col,1.);",
    "}"
  ].join("\n");

  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function smooth2(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }   // power1.inOut

  function mount(root, options) {
    var o = {}, k;
    for (k in DEFAULTS) o[k] = DEFAULTS[k];
    for (k in options || {}) o[k] = options[k];
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var touch = window.matchMedia("(hover: none)").matches;

    var media = root.querySelector("[data-dt-media]");
    var src = o.src || (media && (media.currentSrc || media.getAttribute("src")));
    var isVideo = /\.(mp4|webm|mov)(\?|$)/i.test(src || "") || (media && media.tagName === "VIDEO");

    var canvas = document.createElement("canvas");
    canvas.className = "dt-canvas";
    canvas.setAttribute("aria-hidden", "true");
    var gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: false });
    if (!gl || (touch && !o.touch)) {                       // like the original: no effect on touch devices / without WebGL2
      root.classList.add("dt--static");
      return { destroy: function () { root.classList.remove("dt--static"); }, setIntro: function () {}, poke: function () {} };
    }
    root.insertBefore(canvas, root.firstChild);
    root.classList.add("dt--live");

    function sh(type, s) { var x = gl.createShader(type); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ["u_res", "u_px", "u_dims", "u_reveal", "u_time", "u_distort", "u_content", "u_cursor", "u_bg", "u_content_col", "u_cursor_col", "u_mode", "u_clear", "u_cover"].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    gl.uniform1f(U.u_px, o.pixel); gl.uniform1f(U.u_distort, o.distort);
    gl.uniform3fv(U.u_bg, hex(o.bg)); gl.uniform3fv(U.u_content_col, hex(o.content)); gl.uniform3fv(U.u_cursor_col, hex(o.cursor));
    gl.uniform1i(U.u_content, 0); gl.uniform1i(U.u_cursor, 1); gl.uniform1i(U.u_cover, 2);
    var revealMode = o.mode === "reveal";
    gl.uniform1f(U.u_mode, revealMode ? (o.cover ? 2 : 1) : 0);
    var clearV = revealMode && reduced ? 1 : 0, clearTw = null;      // reduced motion: nothing to scratch, show the media
    gl.uniform1f(U.u_clear, clearV);

    // textures
    var linearFloat = !!gl.getExtension("OES_texture_float_linear");
    var tContent = gl.createTexture(), tField = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tContent);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([40, 40, 40, 255]));
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tField);
    var ff = linearFloat ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, ff); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, ff);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform2f(U.u_dims, 1, 1);
    var tCover = gl.createTexture();
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tCover);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    if (revealMode && o.cover) {
      var cim = new Image(); cim.crossOrigin = "anonymous";
      cim.onload = function () { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tCover); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cim); kick(); };
      cim.src = o.cover;
    }

    var el = null, ready = false;
    if (src) {
      if (isVideo) {
        el = document.createElement("video");
        el.muted = true; el.loop = true; el.playsInline = true; el.crossOrigin = "anonymous"; el.src = src;
        el.addEventListener("loadeddata", function () { ready = true; gl.uniform2f(U.u_dims, el.videoWidth, el.videoHeight); kick(); });
        el.play().catch(function () {});
      } else {
        el = new Image(); el.crossOrigin = "anonymous";
        el.onload = function () { upload(); ready = true; gl.uniform2f(U.u_dims, el.naturalWidth, el.naturalHeight); kick(); };
        el.src = src;
      }
    }
    function upload() {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tContent);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
    }

    // velocity field (rows bottom → top, like a GL texture)
    var W = 1, H = 1, dpr = 1, gw = 1, gh = 1, field = new Float32Array(2);
    function resize() {
      var r = root.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.u_res, W, H);
      gw = Math.max(2, Math.round(dpr * W / o.scale)); gh = Math.max(2, Math.round(dpr * H / o.scale));
      field = new Float32Array(gw * gh * 2);
      pushField();
      kick();
    }
    function pushField() {
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tField);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, gw, gh, 0, gl.RG, gl.FLOAT, field);
    }
    function inject(cx, cy, vx, vy) {          // cx, cy in uv (y up); v in px (y up)
      var asp = W / H, r2 = o.radius * o.radius;
      for (var j = 0; j < gh; j++) for (var i = 0; i < gw; i++) {
        var dx = (cx - (i + 0.5) / gw) * asp, dy = cy - (j + 0.5) / gh, inf = Math.exp(-(dx * dx + dy * dy) / r2);
        if (inf < 1e-4) continue;
        var q = (j * gw + i) * 2;
        field[q] += inf * vx * o.strength; field[q + 1] += inf * vy * o.strength;
      }
    }

    // input (window-level like the original, mapped into the hero)
    var last = null, lastMove = -1e9;
    function onMove(e) {
      var r = canvas.getBoundingClientRect();
      var cur = [e.clientX - r.left, r.height - (e.clientY - r.top)];
      if (last && !reduced) { inject(cur[0] / W, cur[1] / H, cur[0] - last[0], cur[1] - last[1]); lastMove = performance.now(); kick(); }
      last = cur;
    }
    window.addEventListener("mousemove", onMove);
    function onTouch(e) { var t = e.touches[0]; if (!t) return; onMove(t); }
    function onTouchEnd() { last = null; }
    if (o.touch) { root.addEventListener("touchmove", onTouch, { passive: true }); root.addEventListener("touchend", onTouchEnd); }

    // loop
    var raf = 0, prev = 0, t0 = 0, reveal = reduced || !o.intro ? 1 : 0, introDone = reveal === 1, visible = true;
    function frame(now) {
      raf = 0;
      if (!t0) t0 = now;
      var dt = prev ? now - prev : 16.7; prev = now;
      if (!introDone && ready) {
        var p = Math.max(0, Math.min(1, ((now - t0) / 1000 - o.introDelay) / o.intro));
        reveal = smooth2(p);
        if (p >= 1) introDone = true;
      } else if (!ready) t0 = now;
      var active = now - lastMove < o.keepAlive;
      if (clearTw) {                             // reveal mode: dissolve whatever is left (power1.inOut)
        var cp = Math.min(1, (now - clearTw.t0) / clearTw.ms);
        clearV = smooth2(cp); gl.uniform1f(U.u_clear, clearV);
        if (cp >= 1) clearTw = null;
      }
      if (o.persist) active = false;
      else if (active) { var d = 1 - Math.min(0.5, dt / 250); for (var i = 0; i < field.length; i++) field[i] *= d; }
      else if (field.length && field[0] !== 0) field.fill(0);
      pushField();
      if (isVideo && ready) upload();
      gl.uniform1f(U.u_reveal, reveal);
      gl.uniform1f(U.u_time, now);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (visible && (active || clearTw || !introDone || (isVideo && ready))) raf = requestAnimationFrame(frame);
      else prev = 0;
    }
    function kick() { if (!raf && visible) raf = requestAnimationFrame(frame); }

    var ro = new ResizeObserver(resize); ro.observe(root);
    var io = new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) kick(); else { cancelAnimationFrame(raf); raf = 0; } });
    io.observe(root);
    resize();

    return {
      /** |field| at root px (x, y from top-left) */
      amountAt: function (x, y) {
        var i = Math.max(0, Math.min(gw - 1, Math.floor(x / W * gw))), j = Math.max(0, Math.min(gh - 1, Math.floor((1 - y / H) * gh))), q = (j * gw + i) * 2;
        return Math.hypot(field[q], field[q + 1]);
      },
      /** share of field cells with |v| ≥ threshold (reveal mode: 1 = all 16 blocks lit) */
      coverage: function (th) {
        th = th == null ? 1 : th; var n = 0, c = gw * gh;
        for (var q = 0; q < field.length; q += 2) if (field[q] * field[q] + field[q + 1] * field[q + 1] >= th * th) n++;
        return Math.max(n / c, clearV);
      },
      /** reveal mode: dissolve the whole cover with the intro dither over `seconds` */
      clear: function (seconds) { if (reduced || !seconds) { clearV = 1; gl.uniform1f(U.u_clear, 1); kick(); return; } clearTw = { t0: performance.now(), ms: seconds * 1000 }; kick(); },
      setIntro: function (p) { introDone = true; reveal = Math.max(0, Math.min(1, p)); kick(); },
      /** inject a move at root px (x, y from top-left) with delta (dx, dy) in px — for demos/tests */
      poke: function (x, y, dx, dy) { inject(x / W, 1 - y / H, dx, -dy); lastMove = performance.now(); kick(); },
      destroy: function () {
        cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
        window.removeEventListener("mousemove", onMove);
        root.removeEventListener("touchmove", onTouch); root.removeEventListener("touchend", onTouchEnd);
        if (el && isVideo) { el.pause(); el.removeAttribute("src"); el.load(); }
        var lose = gl.getExtension("WEBGL_lose_context"); if (lose) lose.loseContext();
        canvas.remove(); root.classList.remove("dt--live");
      }
    };
  }

  window.DitherTrail = { mount: mount };
})();
