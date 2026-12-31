# Animation fundamentals

The low-level layer under every motion in this library: how time, easing, smoothing, input and rendering are wired. [PATTERNS.md](../PATTERNS.md) lists the building blocks (what to combine); this file explains the machinery they all share, with the exact formulas used in the code. [recipes.md](recipes.md) maps common requests to blocks.

Every snippet here is lifted from a motion in this repo. Use it as-is; the links show it in context.

---

## 1. The frame loop

Every motion runs the same three-phase loop ([tilt-stack/motion.js](../motions/tilt-stack/motion.js) is the shortest complete example, ~120 lines):

```js
function measure() {            // ONLY on mount, resize, document.fonts.ready
  vh = innerHeight;
  top = root.getBoundingClientRect().top + scrollY;   // cache layout here
  sizes = items.map(el => el.offsetHeight);
}
function frame(now) {           // every rAF while something moves
  raf = 0;
  const dt = last ? Math.min(now - last, 100) : 16.7; last = now;   // clamp dt: tab switches give huge gaps
  target = scrollY - top;                                           // 1. read input (cheap reads only)
  cur += (target - cur) * (1 - Math.pow(1 - k, dt / 16.7));         // 2. smooth
  if (Math.abs(target - cur) < 0.1) cur = target;                   //    snap when close
  render(cur);                                                      // 3. write transforms/opacity only
  if (cur !== target) raf = requestAnimationFrame(frame); else last = 0;  // 4. stop when idle
}
function kick() { if (!raf) raf = requestAnimationFrame(frame); }
addEventListener("scroll", kick, { passive: true });
```

Rules that keep it at 60 fps:
- **Reads before writes, and only cheap reads in the frame.** `scrollY`, cached numbers, pointer values. Never `getBoundingClientRect`/`offsetTop` after writing a style in the same frame (forced layout).
- **Write only `transform`, `opacity`, `filter` (sparingly) and CSS custom properties.** Never `top/left/width/height` per frame — except when the layout change *is* the effect (scribble-path animates an icon's `width` so neighbouring words get pushed apart; that is a deliberate exception).
- **Skip writes that would not change anything.** Cache the last string (`if (t !== n.lastT) el.style.transform = t`) — [bracket-scroll](../motions/bracket-scroll/motion.js).
- **Stop the loop when idle**, restart on input (`kick()`). Continuous motions (shaders, auto-play) pause off-screen with an `IntersectionObserver` (card-helix, dither-hand, mist-veil, pack-rings, particle-hero, pixel-paint, hold-orb, product-swap, ascii-morph, dither-trail).
- **Clamp `dt`** (64–100 ms max): after a background tab, an unclamped `dt` teleports everything.
- **Cap DPR** for canvases: `Math.min(devicePixelRatio, 1.5)` (`maxDpr` option in the WebGL motions).

## 2. Timeline = pure function of `t`

A scrubbed or scheduled sequence is never a set of running tweens; it is one function `render(t)` that computes every property from `t`. Scrolling backwards, `seek(t)`, and reduced motion then come for free.

```js
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const seg = (t, start, dur, ease) => { const p = clamp01((t - start) / dur); return ease ? ease(p) : p; };

// GSAP equivalent:  tl.to(a, {x: 200, duration: 2}, 0).to(b, {y: -50, duration: 1, ease: "power3.out"}, 1.5)
a.style.transform = `translateX(${200 * seg(t, 0, 2)}px)`;
b.style.transform = `translateY(${-50 * seg(t, 1.5, 1, p3Out)}px)`;
```

- **Several tweens on one property** add up: `x = x0 + dx1·seg(t,…) + dx2·seg(t,…)` ([akaru-projects](../motions/akaru-projects/motion.js) `render()`).
- **Stagger** = offset the start: `seg(t, start + i·stagger, dur)`; random order = shuffle the indices once ([outfit-loader](../motions/outfit-loader/motion.js) `orderIn`).
- **GSAP position parameters**: `"<"` = start of previous tween, `">-1.5"` = 1.5 s before the end of the previous one. Convert them to absolute start times by hand when porting.
- **Load-time sequences** use the same idea with `t = (now − t0)/1000` ([outfit-loader](../motions/outfit-loader/motion.js) `add(start, dur, ease, fn)`, [chip-drop](../motions/chip-drop/motion.js)).
- **Event-triggered pops** (go forward past a threshold → play a short tween, go back → reverse tween) are the one place a running tween is fine: [flight-path](../motions/flight-path/motion.js) postcards, [scribble-path](../motions/scribble-path/motion.js) is the scrubbed alternative.

## 3. Easing

`p` is linear progress 0..1. GSAP names on the left because most reference sites use GSAP. **GSAP's default ease is `power1.out`**, not linear.

| GSAP | Formula | CSS `cubic-bezier` (approx.) | Used in |
| --- | --- | --- | --- |
| `none` / linear | `p` | `linear` | flight-path (plane), drift-footer, pack-rings zoom |
| `power1.in` | `p²` | `(.55,.085,.68,.53)` | chip-drop falling chips, pack-rings rise |
| `power1.out` | `1−(1−p)²` | `(.25,.46,.45,.94)` | akaru track |
| `power2.out` | `1−(1−p)³` | `(.215,.61,.355,1)` | growing lines, light reveals, outfit-loader cards (named `power3Out` in its code) |
| `power3.out` | `1−(1−p)⁴` | `(.165,.84,.44,1)` | akaru accordion & titles, chip-drop |
| `power4.out` | `1−(1−p)⁵` | `(.23,1,.32,1)` (quint) | akaru panels intro, chevron-lock `--cl-quint` |
| `powerN.inOut` | `p<.5 ? 2^N·p^(N+1) : 1−(−2p+2)^(N+1)/2` — N=1: `p<.5 ? 2p² : 1−(−2p+2)²/2` | `(.45,0,.55,1)` | akaru scale, dither-hand opening, outfit overlay (`power2InOut`) |
| `circ.inOut` | `p<.5 ? (1−√(1−(2p)²))/2 : (√(1−(−2p+2)²)+1)/2` | `(.785,.135,.15,.86)` | outfit-loader counter |
| `expo.out` | `1−2^(−10p)` | `(.19,1,.22,1)` / `(.16,1,.3,1)` | ink-comic panel, spiral-index, c2 letters, iso-studio, hold-orb |
| `expo.inOut` | `p<.5 ? 2^(20p−10)/2 : (2−2^(−20p+10))/2` | `(.87,0,.13,1)` | outfit-loader exit |
| `back.out(s)` | `1 + (s+1)(p−1)³ + s(p−1)²`, s = 1.70158 default | `(.34,1.56,.64,1)` | tilt-stack (s 1.70158), scribble-path (s 3.5), flight-path (s 2.2) |
| `back.in(s)` | `(s+1)p³ − s·p²` | `(.36,0,.66,−.56)` | flight-path card exit (s 1.2) |
| `sine.inOut` | `−(cos(πp)−1)/2` | `(.37,0,.63,1)` | screen-tornado |
| smoothstep | `p²(3−2p)` | — | thresholds, shader edges, orbit-words stepped progress |
| smootherstep | `p³(6p²−15p+10)` | — | screen-tornado burst blend |

Choosing:
- **Entrances**: `power3/expo.out` (fast start, long settle). **Exits**: `expo.inOut` or `power2.in` — exits should be quicker than entrances.
- **Scroll-scrubbed positions**: linear or `power1.out`. Strong easing on a scrubbed value fights the user's hand.
- **Overshoot** (`back.out`) only for small, playful things (cards, pills, icons). Raise `s` for more bounce (3.5 = very springy).
- **Stepped / "pause at each stop"**: integer part + smoothstep on a window of the fraction ([orbit-words](../motions/orbit-words/motion.js)):
  `n = 3.5·v/0.9; i = floor(n); f = smoothstep(clamp01((n − i − .2)/.6)); value = i + f`.

## 4. Smoothing: lerp, damping, springs

### 4.1 Frame-rate-independent lerp (the default)
Two equivalent spellings exist in the code. Both converge the same way at any frame rate.

```js
// per-frame factor k tuned at 60 fps (Lenis-like): akaru, ink-comic, orbit-words, scatter-stats, tilt-stack
cur += (target - cur) * (1 - Math.pow(1 - k, dt / 16.7));
// time constant tau in seconds (or rate λ = 1/tau): flight-path, scribble-path, ink-logo damp(), iso-studio
cur += (target - cur) * (1 - Math.exp(-dt / tau));
```
Conversion: `tau = −16.7 ms / ln(1 − k)`. k 0.1 ≈ τ 0.16 s, k 0.095 ≈ τ 0.17 s, k 0.07 ≈ τ 0.23 s.
**Never write `cur += (target − cur) * 0.1` without `dt`**: it runs twice as fast on a 120 Hz screen.

| Feel | Value | Where | Source equivalent |
| --- | --- | --- | --- |
| Lenis smooth scroll | k 0.1 | akaru, ink-comic | `lerp: 0.1` |
| GSAP `scrub: 0.5` | k 0.095 | tilt-stack | |
| GSAP `scrub: 1` | τ 0.33 s | flight-path | |
| GSAP `scrub: 1.2` | τ 0.30 s | scribble-path | |
| Wheel column chase / snap | `1−e^(−0.09·dt/16.67)` / 0.07 | bracket-scroll | obys constants |
| Pointer follow | λ 7.5/s | mist-veil | |
| Card helix speed / offset | λ 7 / 11 per s | card-helix | |

### 4.2 Critically damped spring (no overshoot, keeps velocity)
Use when the target jumps and the motion must carry momentum (odometer digits, cursors, speed ramps). A lerp starts at full speed; a spring accelerates in.

```js
// semi-implicit Euler, 4 substeps — scatter-stats counter (ω 4.4 → settles ≈ 1.6 s)
for (let k = 0; k < 4; k++) { const h = dt / 4;
  v += (-w * w * (x - target) - 2 * w * v) * h;  x += v * h; }
```
Analytic alternatives: [hold-orb](../motions/hold-orb/motion.js) `Follow` (`e = exp(−ω·dt)`, exact), [dither-hand](../motions/dither-hand/motion.js) `damp()` (Unity/maath `SmoothDamp` with `smoothTime` and `maxSpeed`). Settle time ≈ `7/ω`.

### 4.3 Under-damped spring (overshoot, wobble)
`a = −k·(x − target) − c·v` with `c < 2√k`. [flight-path](../motions/flight-path/motion.js) thrown cards: k 70, c 11 (≈ 0.66 of critical) → one visible overshoot. The chip-drop mouse grab closes 20 % of the gap per 60 Hz frame (Matter.js `stiffness .2`).

### 4.4 Velocity with friction (inertia, flicks)
```js
v += input;            // wheel delta, drag delta
pos += v;  v *= 0.8;   // per frame → total travel = input / (1 − 0.8)
```
Make the decay frame-rate independent with `Math.pow(decay, dt·60)` (pack-rings: `×0.93` per 1/120 s; chip-drop air drag). [screen-tornado](../motions/screen-tornado/motion.js): `v += deltaY·0.0008`, `v ×= 0.8`.

### 4.5 Snap / dock after input
Run free while input is active, then retarget to the nearest slot once calm:
- [bracket-scroll](../motions/bracket-scroll/motion.js): when `|cur − target| < 3 px`, `target = nearest image centre` and switch the lerp 0.09 → 0.07.
- [press-wheels](../motions/press-wheels/motion.js): after 260 ms without wheel events, `target = round(V/Z)·Z`.
- [card-helix](../motions/card-helix/motion.js): when speed `|A| < 0.15`, pull `k` toward `round(k)`.
- [spiral-index](../motions/spiral-index/motion.js): idle → snap back to the current item.

## 5. Input → value mapping

### 5.1 Scroll
- **Progress of a section** (ScrollTrigger `start: "top 70%"`, `end: "bottom 70%"`):
  `p = (A·vh − rect.top) / (rect.height + (A − B)·vh)` with A = start viewport fraction, B = end viewport fraction. Pre-compute `top` (document offset) in `measure()` and use `rect.top = top − scrollY` in the frame.
  Generic form used across the repo: `p = clamp01((scrollY − startPx) / (endPx − startPx))`.
- **Sticky stage**: a tall wrapper (`units·unit·vh + 100vh`) with a `position: sticky; top: 0; height: 100vh` child. Progress = `(scrollY − wrapperTop) / (wrapperHeight − vh)`. Pacing matters: 1 unit ≈ 0.79 screens feels responsive, 1 screen feels heavy ([akaru-projects](../motions/akaru-projects/README.md)).
- **Sticky piles**: each item in its own full-height absolute layer with `padding-top: (i+1)·100vh` and a sticky 100vh pin → items pin one after another and stay until the section ends ([tilt-stack](../motions/tilt-stack/README.md)); `margin-top: −100vh` overlays a sticky layer on n blocks ([scatter-stats](../motions/scatter-stats/README.md)).
- **Active index from scroll**: `floor((scrollY + vh/2 − top) / blockH)` ≈ Framer's 50 % visibility rule.
- **Scroll speed** for sensation: `speed = (scrollY − lastScrollY)/dt`, smoothed; drive shake/zoom/blur from it ([arunika-park](../projects/arunika-park/README.md), [iso-studio](../motions/iso-studio/motion.js) beam rotation).
- **In iframes** (the viewer), sticky and `vh` only work because the frame is one screen high and never sized to its content.

### 5.2 Wheel (no page scroll)
`addEventListener("wheel", fn, { passive: false })` + `preventDefault()`. Normalise: `deltaMode 1` (lines) ×33, `deltaMode 2` (pages) ×height ([bracket-scroll](../motions/bracket-scroll/motion.js) `onWheel`). Then either feed a target (bracket-scroll: raw px), a velocity (screen-tornado, pack-rings), or a notch counter (press-wheels: mouse notch = 1 item, trackpad continuous). Give touch an equivalent (drag) — the source sites often don't.

### 5.3 Drag / pointer
Pointer Events everywhere (`pointerdown` on the root, `pointermove/up/cancel` on window). A 4 px threshold separates click from drag, and the click after a drag is swallowed (bracket-scroll, the variant switcher). Release velocity = last move delta / dt → feed §4.4 or a spring.

### 5.4 Cursor
- Map to the element: `x = (clientX − rect.left)/rect.width` with the rect cached in `measure()` (re-measure on scroll only if the element moves).
- Follow with a lerp or spring so the effect lags the hand a little.
- **Speed** (not position) is what makes trails feel alive: `speed = |Δpos|/dt`, normalised and smoothed with separate rise/fall rates (mist-veil: `min(speed/0.3, 1)`, rise 12/s, fall 3/s).
- **Autoplay a ghost cursor** until the first real move, so the effect is visible without hover (pixel-paint figure-8 for 5 s, mist-veil `idleSwirl`).
- Touch has no hover: either disable (dither-trail), spawn at random spots (pixel-paint), or map to drag.

### 5.5 Press and hold
`pull += dt/T` while held; latch each integer crossed; on release drain to the last latch ([hold-orb](../motions/hold-orb/README.md) "ratchet"). Speed-up variant: while held `target += rate·dt·60`, released `target = 1`, followed by a damped spring ([dither-hand](../motions/dither-hand/README.md)). Always mirror on Space for keyboards, and release on `pointercancel` and window `blur`.

### 5.6 Keyboard and focus
Arrow/Page keys step discrete motions (bracket-scroll, press-wheels). Root gets `tabIndex = 0` when it listens to keys. Real links/buttons stay real elements even if the visuals are canvas.

## 6. Picking a rendering technology

| Tech | Use when | Cost | Examples |
| --- | --- | --- | --- |
| **CSS transforms + transitions** | Fire-and-forget UI states (hover, reveal on enter). Let CSS own the easing | Cheapest; compositor-only | drift-footer reveals, c2 letters, brush-cards host, iso-studio words |
| **JS → `style.transform` per frame** | Scrubbed timelines, physics, anything input-driven with < ~300 elements | Cheap if you only write transforms/opacity | akaru, tilt-stack, chip-drop, bracket-scroll, product-swap |
| **CSS 3D** (`perspective`, `preserve-3d`) | Real 3D layout of flat DOM cards (rings, fields, drums) | Medium; each card a layer. Keep < ~100 | zoom-field, press-wheels, c2-lenses ring, orbit-words |
| **SVG** | Paths an object rides, line drawing (`stroke-dashoffset`), masks, filters (`feColorMatrix` threshold, `feTurbulence`) | Cheap for few paths; SVG filters are CPU-heavy at full screen | flight-path, scribble-path, brush-cards, iso-studio melting words |
| **Canvas 2D** | Many simple shapes, pixel grids, generative fields, character grids, drawn sprites | Medium; cost ∝ pixels touched per frame. Redraw only what changed | pixel-paint, spiral-index, c2-lenses circles, ascii-morph (`<pre>` + 2D sampling), pack-rings packs |
| **WebGL / WebGL2** | Per-pixel effects on images (dither, engraving, fluid, mist), > 10k particles, post-processing (bloom, aberration) | Highest setup cost; GPU cheap per pixel. Needs a no-GL fallback | particle-hero, card-helix, screen-tornado, ink-logo, ink-comic (WebGL1), dither-trail, dither-hand, hold-orb, mist-veil |
| **Video scrub** | Cinematic camera moves that would be impossible live | Big files; seek needs `-g 3 -bf 0` encoding and HTTP Range | arunika-park |

Rule of thumb: start with DOM + transforms; move to Canvas when element count or per-pixel look demands it; move to WebGL only for per-pixel shading, huge particle counts or post effects.

## 7. Shader recipes (WebGL2)

All shaders here are hand-written GLSL ES 3.00 strings with a tiny `program()` helper that collects uniforms; full-screen passes draw one oversized triangle `[-1,-1, 3,-1, -1,3]`.

| Recipe | Core | Where |
| --- | --- | --- |
| **Ping-pong buffer** | Two FBO textures, read A write B, swap. Half-float (`EXT_color_buffer_float`) with an RGBA8 fallback | mist-veil, ink-logo |
| **Ordered dither / cell glyphs** | Sample once per cell (`texelFetch` at `floor(fragCoord/cell)`), quantise `floor(lum·N)`, pick a pattern by level from `fract(fragCoord/cell)` | dither-hand (5 glyphs, 12 px), dither-trail (4×4 sub-blocks in a fixed order, block k on when `amount ≥ 1 − k/7`) |
| **Noise** | Value noise / fbm (2–4 octaves, ×2 frequency, ×0.5 amplitude), domain warp `noise(p + noise(p))`. Threshold with `aastep`/`smoothstep(e − fw, e + fw)` for ink edges | ink-comic clouds, mist-veil fog, pixel-paint (CPU) |
| **Boil** | Quantise time: `floor(t·8)/8` for lines, `·24` for texture — hand-drawn jitter at 60 fps | ink-comic, santioni study |
| **Stable fluid** | 128² velocity: splat → vorticity → divergence → 20 Jacobi pressure iterations → subtract gradient → advect. Run only for a few seconds after input | ink-logo |
| **Mist trail (cheap fluid look)** | 1/10-res buffer: advect along noise, 2 directional blurs, × persistence^(dt·10), stamp at pointer weighted by speed | mist-veil |
| **Particles from an image** | Sample pixels by luminance (rejection sampling `lum^γ`), store positions in a static buffer, animate in the vertex shader | particle-hero (±90k), hold-orb (65k from `gl_VertexID`, no buffers) |
| **Instancing** | `vertexAttribDivisor(attr, 1)` per-instance data, one `drawArraysInstanced` | dither-hand shards (450) |
| **Bloom** | Bright pass at ¼ res → separable blur (9-tap) or mip chain (13-tap down, tent up) → add. HDR target + tone map (AgX) for glowing points | dither-hand, hold-orb |
| **Cheap blur** | Sample with a mip bias `texture(t, uv, log2(1+k))` after `generateMipmap` | card-helix |
| **Cheap halo** | Draw the quad again slightly larger, additive, alpha `exp(−16·dist outside)` | screen-tornado |
| **Chromatic / barrel blur** | N samples along `uv + (uv−.5)·|uv−.5|²·amt·i/N`, each weighted by a spectrum colour | dither-hand |
| **Ray-marched SDF** | Smooth-union of capsules/boxes, 72 steps, AABB early-out, normal by central differences, AO from 2 SDF probes. Render at 1 ray per cell, not per pixel | dither-hand |
| **Image → engraving** | Luminance levels → 2–3 flat tones + hatching lines whose width follows darkness + Sobel outline | ink-comic |
| **Shape mask + threshold** | Render text/logo to a 2D canvas, upload as texture, blur, threshold at .5 with `fwidth` AA → liquid edges | ink-logo, iso-studio (SVG version) |
| **Cover fit in shader** | Scale UVs by `max(viewAspect/imgAspect, 1)` per axis around .5 | dither-trail |
| **Log-polar spiral** | `q = log(r)/STEP − zoom − angle`; `floor(q)` is the ring, `angle + ring` the place along one endless line | type-tunnel |
| **Sphere without a mesh** | `z = √(1 − x² − y²)`, rotate the point, read longitude and latitude; inverse of the same maths for picking | globe-floor |
| **Barrel distortion** | `p · (1 + k · p.yx²)` with a different `k` per axis (.052, .085 on wide screens), rounded-box SDF for the edge | tube-fan |
| **Fake refraction** | Evaluate the background function at a point pushed towards the inside of the shape by `(1 − z)` | cell-split |
| **Foil** | `hue = dot(uv, d) + dot(tilt, k) + phase`, cosine rainbow, brightness `.56 + .8·band^2.2` | foil-deck |
| **Normals of a moving surface** | Evaluate the displacement at `q`, `q + dx`, `q + dy` in the vertex shader and cross the differences | wind-cloth |
| **Streaks without history** | Evaluate the path at `u` and `u − .011`, stretch a quad between both points; no trail buffer | lamplighter |

Pitfalls: pass texel size as a uniform; `gl_PointSize` < 1 px is clamped (draw ≥ 1.5 px, scale colour by `(size/1.5)²`); check triangle winding for double-sided cards; free textures/FBOs/programs in `destroy()` (or `WEBGL_lose_context`); always provide a no-GL class (`*-nogl`) with a static fallback.

## 8. Physics

- **Integrator**: semi-implicit Euler (`v += a·dt; x += v·dt`) on a fixed step with an accumulator: `acc += dt; while (acc >= STEP) { world.step(STEP); acc -= STEP; }` (chip-drop: `STEP = 1/120`). Per-step constants tuned "per 60 Hz frame" become `Math.pow(1 − c, dt·60)`.
- **Particles with gravity and floor** (ascii-morph shatter): gravity 2.4/s², floor bounce ×−0.4, friction 0.9.
- **Rigid boxes** ([chip-drop](../motions/chip-drop/motion.js)): oriented boxes, SAT + edge clipping → contact manifold, sequential impulses with warm starting (never for bouncing contacts), separate position-correction pass, sleep after 0.5 s of low speed or no real displacement, sleepers act as static. Read [PATTERNS §4 pitfall 9](../PATTERNS.md#4-pitfalls-we-have-already-hit) before writing another one. Test headless in Node with a seeded random over several seeds.
- **DOM output**: one `translate3d(x,y,0) rotate(a)` write per body per frame.

## 9. Randomness

- **Seeded** when the layout must be identical every load: `frac(sin(n)·1e4)` (scatter-stats), `mulberry32(seed)` (pixel-paint). Unseeded `Math.random()` only for per-load variety (outfit-loader tilt, tilt-stack `"random"`).
- **Hash in shaders**: `fract(sin(n)·43758.5453)` or an integer hash of `gl_VertexID`.
- **Per-item phase** breaks lockstep: `sin(t·w + i·φ)` (pack-rings rocking, pixel-paint coastline shimmer).

## 10. Reduced motion

Check once: `matchMedia("(prefers-reduced-motion: reduce)").matches`. Every motion must have a calm path. The patterns used:
- **No smoothing, still follows input**: lerp factor 1 (akaru, tilt-stack, bracket-scroll).
- **Jump to the end state**: intros skipped, cards/letters shown in place (outfit-loader, scribble-path, flight-path, chip-drop).
- **Freeze time**: render one still frame, no loop (dither-hand at 0.35×, pack-rings at rest, ink-comic no boil, mist-veil no stamping).
- **Fade instead of move**: overlays only fade (outfit-loader).
- Never auto-play sound, shake or flashing in this path.

## 11. Mount contract (checklist)

```js
(function (global) {
  "use strict";
  function mount(root, options) {
    const o = Object.assign({ /* defaults, all content via options */ }, options);
    const reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    /* build DOM / GL, measure(), first render() */
    return { destroy() { /* remove every listener, observer, rAF, timer, GL object; restore DOM */ }, seek(t) {} };
  }
  global.Name = { mount };
})(window);
```
- One global, IIFE, `"use strict"`, CSS prefix per motion, theming via custom properties.
- `seek(t)` renders instantly at a point — it is the main verification tool in the fps-throttled pane.
- Measure text **after** `document.fonts.ready`; re-measure on resize (`ResizeObserver` for element-sized canvases).
- Expose a `state()` getter when the motion has hidden numeric state worth checking (bracket-scroll, dither-hand, pack-rings, screen-tornado).
