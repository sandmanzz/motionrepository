# Stock Motion — Pattern Catalog

A summary of **how every motion in this library works**, broken into reusable building blocks that can be mixed for new designs.
The README in each folder holds per-motion detail; this file holds the *techniques*.

---

## 1. Library map

| Motion | Feel | Core technique | Trigger |
| --- | --- | --- | --- |
| [`outfit-loader`](motions/outfit-loader/) | Editorial, bold | Tween timeline + stagger + `clip-path` reveal + `mix-blend: difference` | Load |
| [`product-swap`](motions/product-swap/) | Catalog, playful | Card conveyor on a cosine path + z-index from position + crossfade | Auto + click |
| [`particle-hero`](motions/particle-hero/) | Premium, magical (+ Food, Fashion variants) | Image → ±90k WebGL particles, cursor paints a trail texture | Load + hover |
| [`orbit-words`](motions/orbit-words/) | Philosophical, calm (+ Food, Fashion variants) | Polar interpolation between anchors + "stepped" progress | Scroll |
| [`drift-footer`](motions/drift-footer/) | Architectural, light (+ Food, Fashion variants) | Data-attribute-driven X-shift scrub + growing lines + reveal | Scroll |
| [`akaru-projects`](motions/akaru-projects/) | Agency portfolio | Horizontal track in a sticky section + accordion + scale into a column | Scroll |
| [`c2-lenses`](motions/c2-lenses/) | Festival, colorful (+ Food, Fashion variants) | Fixed background + `difference` circle canvas + `lighten` masked text + 3D ring | Load + scroll + cursor |
| [`zoom-field`](motions/zoom-field/) | Architecture, exploratory | CSS 3D field: zoom (wheel/pinch) + pan (drag) + edge bounce + tiles chasing with layered lerp | Wheel + drag + hover |
| [`ink-comic`](motions/ink-comic/) | Comic, hand-drawn | Full-screen shader: photo → engraving (hatching + tone + outline), procedural ink clouds, trembling panels, 8 fps boil | Load + scroll + cursor |
| [`card-helix`](motions/card-helix/) | Premium, casino/cards (+ Food, Fashion variants) | Curved planes on a helix: shear + mipmap blur + dimming by depth, loop with lerped speed | Auto + drag |
| [`press-wheels`](motions/press-wheels/) | Portfolio, mechanical | Two paired notched wheels (θ and π−θ), per-letter drum text, shine + orbit ring on hover, click to open | Wheel + drag + hover + click |
| [`iso-studio`](motions/iso-studio/) | Studio, technical-editorial (+ Food, Fashion variants) | Melting words (SVG threshold), ASCII beams & trail, isometric wireframe with hidden-line (painter's algorithm), per-scroll word reveal | Load + scroll + cursor |
| [`scatter-stats`](motions/scatter-stats/) | Studio, editorial-minimal (+ Food, Fashion variants) | Seeded scattered words converging on scroll + sticky "photo inside the number" (digit strips rolled by a spring, photos `lighten`-blended into black digits) | Scroll |
| [`screen-tornado`](motions/screen-tornado/) | Immersive portfolio, 3D | Curved project screens in 3 counter-rotating rings (funnel: wider & higher outward) around a figure; wheel velocity spins rings against each other = tornado; intro burst from the center | Load + wheel + drag |
| [`ink-logo`](motions/ink-logo/) | Minimal, tactile (+ Food, Fashion variants) | Logo as an ink mask in a GPU fluid: the cursor pushes it, it swirls and reforms; scroll floods the screen; the page bottom shows the opposite theme and loops to the top | Cursor + scroll |
| [`chip-drop`](motions/chip-drop/) | Playful, personal portfolio (+ Food, Fashion variants) | Preloader of big chips falling through the screen (power1.in + spin, stagger) → hero chips pile up with a hand-written rigid-body engine, draggable | Load + drag |
| [`brush-cards`](motions/brush-cards/) | Agency portfolio, playful | Hover: giant brush stroke (stroke-width 0→1200) + second stroke as SVG mask reveals the hover image | Hover |
| [`scribble-path`](motions/scribble-path/) | Agency, illustrative | Scrubbed hand-drawn SVG line; items pop (back.out 3.5) when the line reaches them, icon width pushes words apart | Scroll |
| [`dither-trail`](motions/dither-trail/) | Agency, techy-pixel | WebGL2: cursor velocity field → 4×4 dither blocks trail over hero media; dither dissolve intro | Load + cursor |
| [`chevron-lock`](motions/chevron-lock/) | Members club, editorial | Header logo flies (scroll, p³) into a gap in the title and docks there; sticky notched "folder" cards slide in tilted | Scroll |
| [`flight-path`](motions/flight-path/) | Playful food/travel | Object rides an SVG path by scroll (point + tangent), items pop when it passes, throwable cards | Scroll + hover |
| [`spiral-index`](motions/spiral-index/) | Luxury, cinematic | Wheel opens a halving staircase of squares (S·0.5^|e|) on canvas over a blurred full-bleed visor; idle snaps back | Wheel |
| [`ascii-morph`](motions/ascii-morph/) | Agency, techy, editorial (+ Food, Fashion variants) | Pictures made of characters in a `<pre>`; each glyph is a particle that flies to the nearest same-glyph cell of the next picture while walking the density ramp; click shatters into a pile that rebuilds; photo cards decode from glyphs into pixels | Auto + click + hover |
| [`hold-orb`](motions/hold-orb/) | Calm, cosmic, experimental (+ Food, Fashion variants) | A glowing point you press and hold: it brightens, then unfolds dimension by dimension (line → square → cube → tesseract; or simplex / orthoplex families) with a latching ratchet; 65k WebGL2 points from `gl_VertexID` + HDR bloom; segmented progress cursor; synthesized chord that tunes up as you hold | Press & hold / space |
| [`pixel-paint`](motions/pixel-paint/) | Calm, generative, playful | Grayscale value-noise pixel field with a clear zone; the cursor drops short-lived coloured blocks, figure-8 autoplay on load | Load + cursor |
| [`projects/arunika-park`](projects/arunika-park/) | Immersive, cinematic | Scroll scrubs `video.currentTime` + chapters + shake + WebAudio | Scroll + automatic |
| [`mist-veil`](motions/mist-veil/) | Dark, atmospheric | Low-res noise-advected trail buffer eats a grainy veil + line logo to reveal a fog field; noise-dissolve enter gate | Cursor + click |
| [`pack-rings`](motions/pack-rings/) | Product, playful | 3 rings of pouches zooming out like a tunnel (scale .85→2.05 / 12 s), spin speed falls with ring size, wheel-driven progress | Auto + wheel + hover |
| [`dither-hand`](motions/dither-hand/) | Futuristic, lab | Ray-marched SDF hand rendered as dither glyphs per 12px cell, warp shards, spectral edge blur, hold for speed | Auto + hold |
| [`bracket-scroll`](motions/bracket-scroll/) | Editorial agency | Endless image column; wheel lerp then snap the nearest image into fixed brackets, grey→colour, synced title list | Wheel + drag |
| [`tilt-stack`](motions/tilt-stack/) | Bold studio | Cards rise tilted and oversized, settle with back.out onto a sticky pile over blurred sticky words | Scroll |

---

## 2. Architecture shared by all motions

**One folder = one self-contained motion.** It contains `index.html` (demo), `motion.css` (all classes with a unique prefix), `motion.js` (one global `Name.mount(root, options) → { destroy, … }`), `assets/` and `README.md`.

**Standard loop** (most mature in [akaru-projects/motion.js](motions/akaru-projects/motion.js)):
```
measure()   ← called ONLY on load / resize / fonts ready. All layout reads happen here.
frame(now)  ← every rAF: read scrollY → compute target → lerp → render(t)
render(t)   ← ONLY writes style.transform / opacity. No getBoundingClientRect.
```
- **Never read layout inside the frame after writing.** That is the source of jank (layout thrash). Computed positions (cached offsetLeft + transform) beat re-measuring.
- **Frame-rate-independent lerp:** `cur += (target - cur) * (1 - Math.pow(1 - k, dt / 16.7))`. `k = 0.1` mimics Lenis.
- **Skip rendering when idle:** `if (Math.abs(cur - last) < 1e-4) return;`.
- **`seek(t)` in the API**: render immediately at a given point with no smoothing. Useful for debugging and external control.
- **Timeline = pure function of t.** `seg(t, start, duration, ease)` → progress 0..1. Many tweens = many `seg`s summed into the transform. One `t` drives everything, so scrolling backwards is automatically correct.
- **`prefers-reduced-motion`**: every motion has a calm path (no smoothing, no intro, or jump straight to the end state).

**Frequently used easings (GSAP equivalents):**
| Name | Formula | Feel |
| --- | --- | --- |
| power1.out | `1-(1-p)²` | Natural track slide |
| power2.out | `1-(1-p)³` | Growing lines, light reveals |
| power3.out | `1-(1-p)⁴` | Firm appearance (letters, cards) |
| power1/2.inOut | `p<.5 ? 2p² : 1-(-2p+2)²/2` | Scale & phase transitions |
| circ.inOut | circle | Loader counter |
| expo.inOut | `2^(20p-10)/2 …` | Dramatic exit (letters/cards disappearing) |
| expo.out (CSS) | `cubic-bezier(.19,1,.22,1)` | Letter rotateX, button hover |

---

## 3. Building blocks

### A. Text
| Technique | How | Where |
| --- | --- | --- |
| **Letters rising from a mask** | `overflow:hidden` container, each letter `translateY(110%)` → 0, random 0.2s stagger | outfit-loader |
| **Letters rotating upward** | Per letter `translateY(10rem) rotateX(-90deg)` + opacity → 0, 1.2s expo.out transition, +0.035s/letter delay | c2-lenses (`split()`) |
| **Text as a window** | Light section + dark text + `mix-blend-mode: lighten` over a fixed colored background. No JS | c2-lenses `.c2__masked` |
| **Letters inverting color** | Wordmark `mix-blend-mode: difference` over a photo → automatically dark over bright photo areas | outfit-loader |
| **Orbiting words** | CSS anchors → polar (r, θ) relative to the centroid → lerp the angle (always forward) + radius = curved path | orbit-words `orbit()` |
| **Stepped progress** | `n = 3.5·v/0.9`; integer part = anchor; fraction goes through smoothstep in the 0.2–0.8 window → pauses briefly at each point | orbit-words |
| **3D word ring** | Items `transform-origin: 50% 50% -R`, `rotateX(-step·(i+1))`, list rotated `+(n+1)·step` over the scroll; letters in/out scheduled | c2-lenses |
| **Scattered words converging** | Seeded `frac(sin(n)·1e4)` → each word gets angle rand·2π, radius rand·spread; `translate = offset·(1−p)`, p = 0 at block top = viewport bottom → 1 at viewport middle. Same seed = same layout every load | scatter-stats `scatter()` |
| **Odometer digits** | Each digit = a clipped window with a 0–9 strip (font-size = window × 1.25, line-height .8 → cell = window); `translateY(−d·cell)` driven by a critically damped spring (ω 4.4 → settles ~1.6 s), so 2→4 rolls through 3 | scatter-stats `counter()` |
| **Line-staggered reveal** | Words in `overflow:hidden` masks rise from 105%; line index from `offsetTop` measured once → delay = line·0.12 s | scatter-stats |
| **Counter** | Tween a number 0→100, `padStart(3,"0")`, then rise out | outfit-loader |
| **Ruled list** | Number + text rise from 200% (stagger 0.15), line `scaleX` from the right | akaru-projects `.ak__desc` |

### B. Images & cards
| Technique | How | Where |
| --- | --- | --- |
| **Tossed stack** | Cards at one point, `scale 0→1` + `rotate random(±20°)`, stagger 0.2 | outfit-loader |
| **Wave conveyor** | Linear `x` + wrap; `y = top + depth·(0.5-0.5·cos(2πx/λ))`; z-index from x so items pass "behind" the model | product-swap |
| **State crossfade** | All photos stacked & preloaded, 250ms opacity. Identical framing is mandatory | product-swap |
| **Horizontal accordion** | Equal-size panels stacked with overlap (z rising). The n-th panel starts at −Xvw then catches up; background `scaleX .2→1` | akaru-projects |
| **Photo growing in a panel** | Photo container `scale .2→1` + moves down (left origin), photo content `scale 1.8→1` (counter-zoom) | akaru-projects |
| **Column from a panel** | Last panel + list `scale(.5)` from the top-left corner → left column; then everything rises `−(H·.5)+vh` | akaru-projects |
| **Parallax photo inside a card** | Photo taller than the card (+2×offset), shifts `−off → +off` linearly | akaru-projects |
| **Photo inside a number** | White card, black digits, photos on top with `mix-blend-mode: lighten` (white stays white, black → photo). Blend layers must share one stacking context (`isolation: isolate` on the card). Photos crossfade per state | scatter-stats |
| **Landing illustration** | `data-fd-drift="from,to"` + `data-fd-range`; % = the element's own width | drift-footer |

### C. Backgrounds & canvas
| Technique | How | Where |
| --- | --- | --- |
| **Layered fixed background** | Gradient panels `position:fixed`; transparent content on top. Panels can be parallaxed out | c2-lenses |
| **`difference` canvas** | Fixed canvas `mix-blend-mode: difference`: one set of shapes yields different colors on each background | c2-lenses |
| **Additive circles** | Canvas 2D `globalCompositeOperation = "lighter"` + vertical gradient → glowing stack | c2-lenses `draw()` |
| **Orthographic camera** | `screen = (world − camera)·zoom + center`; zoom 2→1 + camera shift across the hero = "zoom out to the logo" | c2-lenses |
| **Shapes dodging the cursor** | Cursor → world coordinates; push if distance < 2·strength; return with lerp 0.05 | c2-lenses |
| **Coin pulse** | `scaleX` 1 → 0.8 → 1 per shape, stagger 0.08 (3D spin impression) | c2-lenses |
| **Particles from an image** | Downsample → luminance → rejection sampling `lum^γ`; accent color from pure-red pixels | particle-hero |
| **Brush trail** | 192×128 grid painted with ellipses following the cursor, decays `exp(-dt/decay)`; the shader reads the grid → changes color, not position | particle-hero |
| **Dimming behind the headline** | Particles in the headline area multiplied by `titleDim` → text stays readable without a scrim | particle-hero |
| **Characters as particles (ASCII morph)** | Rasterise the source on white at cols × rows (canvas drawn in "square pixel" space, h = rows · lineH/chW), luminance → ramp `$MBNQØW@&R8GD…-.· ` (dark = dense, white = empty cell). Morph: each glyph takes the nearest free target with the same glyph (grid pool), else the nearest of any; spare targets are born as blanks beside a neighbour, spare glyphs fly to a target and vanish. Pull per frame `k = dt·10·ease(r)` (accelerating), glyph index lerps v0 → v1 by r. Render = one `textContent` per frame | ascii-morph |
| **Shatter into a pile** | Kick `vx = lerp(−s, s, relX) + noise`, `vy = −(.5 + rand·s)`, gravity 2.4/s², floor bounce ×−.4, friction .9; the resting pile is simply the source of the next morph | ascii-morph |
| **Glyph → photo decode** | Each cell settles at its own time (rand·.7 + row·.3) while unsettled cells show random glyphs; then a soft mask edge (`--am-sweep`) swaps the `<pre>` for the `<img>` top to bottom. Auto-levels (4th–96th percentile, γ .75) before the ramp, or photos turn into a solid wall of dense glyphs | ascii-morph |

### D. Scroll & structure
| Technique | How | Where |
| --- | --- | --- |
| **Sticky section + timeline** | Tall container `units·unit + 100vh`, content `position:sticky; height:100vh`; progress → t | akaru, orbit-words, c2 |
| **Tempo per unit** | 1 unit ≈ 0.79 screen feels "fast & responsive"; 1 unit = 1 screen feels heavy | akaru-projects |
| **Scrubbed video** | Chapter (vh) → video time (smoothed) → `currentTime`; encode with `-g 3 -bf 0` for fast seeking | arunika-park |
| **Automatic chapters** | Lock scroll, play native video, then sync scroll to the video; hand control back | arunika-park |
| **Speed sensation** | Shake + zoom + "tunnel" vignette ∝ scroll speed; jolt + sound at specific moments | arunika-park |
| **Synthetic sound** | WebAudio with no files: click, heartbeat, whoosh, thunder | arunika-park `sound.js` |
| **Zoom & pan field** | CSS 3D: `perspective=(H/2)/tan(fov/2)`, 1 unit = perspective/distance; wheel → z, drag → x/y (1/64 unit/px) | zoom-field |
| **Edge bounce** | Bound = field − visible area at depth z; past b/2 → lerp .06 back after release | zoom-field |
| **Layered lerp** | Each item lerps .05 toward the target, some read the value from 1 frame earlier → fluid, not stiff motion | zoom-field |
| **Spiral from the center** | Fill the grid ring by ring from the center; masonry columns vertically centered | zoom-field |
| **Card helix** | angle −n·2π/k, y = n·spacing; depth a=(1−cos)/2 → tilt, blur, dim; ends fade out | card-helix |
| **Cheap blur via mipmap** | `texture(tex, uv, bias)` with bias log2(1+k) — no blur pass; leave a transparent margin in the texture | card-helix |
| **Curved plane** | 64-segment plane: x→sin(x/R)·R, z→cos(x/R)·R−R; double-sided with a back texture | card-helix |
| **Paired wheels (gear)** | Left θ, right π−θ → same y, x mirrored; nip in the middle for the title | press-wheels |
| **Notch & dock** | Mouse notch = 1 item; trackpad continuous; after 260 ms of calm → lerp to round(V/Z)·Z; render lerped again | press-wheels |
| **Drum text** | New line per letter enters from below (rotateX), old line exits upward; direction follows spin direction | press-wheels |
| **Orbiting light ring** | Rotating conic-gradient (`--head`) + shine at the cursor corner (`--cur`), masked into a border line | press-wheels |
| **Sticky stat switcher** | Section = n blocks × 100vh with a sticky 100vh layer overlapping them (`margin-top:−100vh`); active = floor((scrollY + vh/2 − top)/blockH) ≈ Framer's 50% visibility threshold | scatter-stats |
| **Counter-rotating rings (tornado)** | Rings l: radius 4+2l, height 1+2l; panel angle = idle + ringAngle_l + spinOffset·(l even ? +1 : −1). Wheel: v += deltaY·0.0008, offset += v, v ×= 0.8/frame (total = v/(1−0.8)) | screen-tornado |
| **Screen bent along its ring** | One (u,v) strip mesh; vertex angle = θ + localX/R so every panel lies on its ring cylinder — no per-panel geometry. Flip u so it reads from outside, mirrored on the far side | screen-tornado |
| **Burst intro** | Radius × (easeOutCubic(g) + 1.5·sin(πg)) blended to 1 by smootherstep(.6,1,g), y × easeOut, +3 turns × eased, scale-in over the first 20% | screen-tornado |
| **Cheap bloom halo** | Draw each panel again 16% larger, additive, alpha = exp(−16·distance outside the rect) — glow without a post pass | screen-tornado |
| **Liquid logo (ink fluid)** | Logo drawn into a 1024² mask blurred 16 px; 128² stable-fluids velocity (push → vorticity 2.2 → divergence → 20 Jacobi → gradient → advect); ink = mix(advected, mask, 1−e^(−2.2·dt)); render bicubic + threshold .5 with fwidth AA. Sim only runs 4 s after the last push | ink-logo |
| **Organic brush** | Velocity splat = gaussian stretched 2.4× along the motion, outline warped by two octaves of gradient noise, direction rotated by noise → no visible solver pattern under the cursor | ink-logo |
| **SDF flood** | Exact distance transform (Felzenszwalb) of the logo; front = 1.3·H·e^1.7 − sd + low-freq lobes; smoky edge + pale wash ahead; black from e .82→.97 | ink-logo |
| **Seamless loop page** | Bottom section = the hero screen in the opposite theme (200vh sticky); at its end swap themes and `scrollTo` the identical hero offset → endless page | ink-logo |
| **Melting words** | Two layers: blur(8/t−8) + opacity t^0.4, wrapped in `feColorMatrix` alpha×255−140 → letters merge like liquid | iso-studio |
| **ASCII beams** | Character grid `.:-=+*#`; intensity = distance to 4 rotating lines inside a circle; rotation += scroll speed; 30 fps | iso-studio |
| **ASCII cursor trail** | Heat grid: cursor adds heat (falloff²), decays 1.2/s, character from heat level; `mix-blend-difference` | iso-studio |
| **Isometric wireframe without 3D** | Projection (x−z)/√2, (−x+2y−z)/√6; fill the 3 visible faces with the background color then stroke, ordered far→near = hidden lines disappear | iso-studio |
| **Per-scroll word reveal** | Each word a span; opacity .2→1 with stagger .1 as the column top moves from 85%→15% of the screen | iso-studio |

| **Pixel landscape** | 8px cells; density = 3 octaves of value noise (16/6/2.5 cells) + top bias − elliptic hole for the content; tone from a 4th noise; binary on/off at .52 | pixel-paint |
| **Shimmering coastline** | Add `amp·sin(1.1t+φ)` to the density before thresholding: only near-threshold cells flip, cores stay still. Pre-render cells with `d−amp > thr` once, redraw only the edge list | pixel-paint |
| **Colour only from the cursor** | Field stays grayscale; the cursor drops 2–5-cell blocks every .1 s (±3 cells jitter, life 3–8 s, 1.5 s fade). Autoplay a figure-8 virtual cursor for 5 s so it shows before hover; phones spawn at random spots outside the text rects | pixel-paint |

| **Mist trail (not a fluid)** | 1/10-res ping-pong buffer: advect along 3-octave noise, two 5-tap blurs, ×persistance^(dt·10), stamp a noise-eroded circle at the pointer weighted by speed; use it as an alpha eraser ×4 on a veil | mist-veil |
| **Product tunnel rings** | Items at i·20° on a circle, rings scale .85→2.05 linearly in a loop at phases 0/.33/.66, counter-rotate items to stay upright; spin timeScale 1+t·(1−p)² so inner rings turn faster | pack-rings |

### E. Transitions & reveals
| Technique | How | Where |
| --- | --- | --- |
| **Uncovering overlay** | `clip-path: inset(0 0 100% 0)` 1.4s power2.inOut | outfit-loader |
| **Rising box** | Pseudo-element `translateY(100%)→0` inside an `overflow:hidden` container | c2-lenses `.c2__black` |
| **Panel entering from an edge** | Inner `translateY(±100%)→0`, 1.6s `cubic-bezier(.22,1,.36,1)` | c2-lenses background |
| **Growing line** | `width 0→100%` / `scaleX`, once on entering the screen | drift-footer, akaru |
| **Filled button** | `::before scaleY(0→1)`, origin switches top/bottom on enter/leave | c2-lenses `.c2__ctaBtn` |
| **Logo that travels and locks in** | Clone the header logo; scroll p over a fixed distance (clamp(.24vh,150,480)), ease p³, lerp from header centre to the LIVE centre of a gap in a heading; at p = 1 dock it inside the heading (no scroll lag), scale up, open the gap, shake. Reverse = same math backwards | chevron-lock |
| **Folder stack** | Sticky cards with a notched `clip-path` (tab + V notch), alternating colours; each enters shifted/rotated 4·i and straightens as it becomes half visible | chevron-lock |
| **Object on a route** | `getPointAtLength(p·L)` + tangent from two nearby points → translate + rotate; SVG in "meet" mode so the route maps to fixed px; things along the route pop at progress thresholds | flight-path |
| **Halving staircase index** | While scrolling, item i is a square of size S·0.5^|c − i| placed on a staircase (passed items up the left, upcoming along the bottom); the current one stretches to fill the gap; at rest only the current item is shown, full-bleed | spiral-index |
| **Brush-stroke reveal** | Fat SVG stroke (`stroke-width` 0→1200, dash grows from the path end) paints a colour, then the same trick inside an SVG `<mask>` paints in a second `<image>`; leave = reverse ×1.3 | brush-cards |
| **Line that switches things on** | One scrubbed timeline: path dashoffset `L·(1−T)` + item i starting at `i/(n−1) − .04`, so each item pops exactly as the line passes it; animating an icon's *width* (not just scale) pushes the neighbouring words apart | scribble-path |
| **Dithered cursor trail** | Low-res velocity field (W/36) fed by mousemove deltas with a gaussian; shader turns |v| into how many 4×4 sub-blocks of a 16 px cell are lit (fixed order) → pixel trail; same dither for the intro reveal | dither-trail |
| **Raining-tag preloader** | Clone the page's tags at 2–3× size into a fixed layer above an opaque overlay; tag i starts at `top −150−80i`, falls `innerHeight−top+400` px rotating `r0→r0+r1`, power1.in 1.4 s, stagger 0.08 s; remove overlay → hero reveal. The tags reappear later as the real UI = the loader "becomes" the page | chip-drop |
| **Physics tag pile** | DOM chips driven by a 2D rigid-body sim; each frame writes only `translate3d + rotate`. Floor + two walls, spawn above the box staggered by index, slight sideways gravity so the pile leans; grab with a spring (closes 20 %/frame) | chip-drop |
| **Hold-to-unfold ratchet** | `pull += dt/T` while held; each integer crossed latches (event + sound + text line); on release `pull = max(latched, pull − drain·dt)`. Shown value = `latched + smoothstep(pull − latched)` through a spring that snaps while held and springs after. Rewards commitment without punishing a short slip | hold-orb `Unfolding` |
| **Shape from `gl_VertexID`** | No vertex buffers: an integer hash of the id picks edge, axis, corner and position along the edge; one `drawArrays(POINTS, 0, n)` draws a whole tesseract that unfolds via a single `level` uniform | hold-orb |
| **4D → 3D projection** | Rotate in 4D planes (xw, zw …) then `xyz · d / (d − w)` (d 1.8): the w axis shows as an inner/outer cube that turns inside out | hold-orb |
| **Energy-conserving fade-in** | Draw only a fraction `q` of particles (`step(hash, q)`) and multiply each by `1/q`: the glow stays equally bright while it is a dot, and fills out as `q → 1` | hold-orb |
| **HDR point glow** | Additive sprites `exp(−7r²)` into RGBA16F, 6-level mip bloom (13-tap down, tent up), AgX tone map: overlapping points saturate into a white core whose halo grows with brightness — "the dot grows" with no size change | hold-orb |
| **Segmented progress cursor** | SVG ring → N arcs (radius 20, 14° gaps), each `stroke-dashoffset = 1 − clamp(level − i)`, `pathLength="1"`; active arc warm + 4 px halo; ring lags the dot with a critically damped spring clamped by `tanh` to 6 px | hold-orb |
| **Polytope families from one shader** | Same `level` uniform, three edge tables: tesseract (32 edges, every vertex pulled along each new axis), simplex (10 edges, each new vertex rises from the centroid of the previous ones), orthoplex (24 edges, ±R on each new axis joined to every non-opposite vertex). Points per edge = count / edges, so one draw call serves all three | hold-orb `uShape` |
| **Hide the next dimension's spokes** | In shapes that grow from a centroid, edges of a not-yet-unfolded axis collapse into spokes to the centre that make a triangle read as a tetrahedron. Dim them to ~6 % from the 2D stage on (and hide edges whose both ends are still collapsed), raise the lit edges to keep the stage's total brightness, and tilt the base pose so each new axis rises up the screen, not toward the camera | hold-orb |

---

### F. Concept variants (one motion, several businesses)

> **Rule: same silk, different garment.** A variant keeps the *effect* (the physics, the shader, the timing maths) and changes its *form*: what the effect is applied to, the layout of the page, what the interaction means, and how the story ends. Swapping colours, fonts, icons and copy on the same layout is **not** a variant; it is a reskin and gets rejected.
> Before building, write one line per variant: *the effect acts on ___, laid out as ___, the user does ___, and it ends with ___.* If two variants share the same layout skeleton, redesign one. Reference: `pixel-paint` (background landscape → a griddle object where patties cook and get served → a knit sweater whose moth holes you darn).

The rows below are building blocks that still help *inside* a new form; "re-skin by role" on its own is the old, rejected method.

| Technique | How | Where |
| --- | --- | --- |
| **Re-skin by role** (only as a part of a new form) | List what each visual element *does* in the choreography (wide object on a line, tall post, thing that slides through, thing that enters), then replace it with an object from the new business that has the same silhouette class and size. The motion data (ranges, easing, stagger) is untouched | drift-footer (chair → burger / valet stand) |
| **Card language** | Keep the 3D layout, change what a card *is*: playing card → kitchen order ticket → garment hang tag. Drawn in code via `options.face/backFace`, so a new concept costs no assets | card-helix `variants.js` |
| **Tune motion to the brand** | Same engine, different temperament: fast and rising for food (tickets printing), slow and calm for fashion | card-helix |
| **Layered burger** | Ordered layer list, each draws in its own band, next layer overlaps by 3px; drips drawn after the layer they cover | card-helix |
| **Hidden lines in line art** | Draw back-to-front and fill shapes with the background colour so closer objects hide the lines behind them | drift-footer variants, iso-studio |
| **Paint with sprites** | Replace the painted primitive, keep the rhythm: `options.sprites` = character rows + colour map (burger, fries… / heart, button…), drawn cell by cell, flipped at random; `blockShape: "cross"` turns every cell into a cross-stitch × | pixel-paint |
| **Brand ink** | A shader with hardcoded paper/ink colours gets them as uniforms (`logo.colors`), defaults unchanged; the mask becomes the brand's mark (SVG path or text). Start the food/fashion pass with coloured ink on paper so the flood fills the page with the brand colour | ink-logo |
| **Drawn source instead of a photo** | An engine that samples an image (particles, lighten-blend fills) gets a `source` canvas / painter function; the concept art is drawn in code, so a new brand costs no photography | particle-hero, scatter-stats |
| **Flat card under lighten** | When a texture fills black digits with `mix-blend-mode: lighten` on a coloured card, clamp every texture pixel per channel to the card colour: outside the digits the card stays exactly flat | scatter-stats |
| **Brand object built stage by stage** | A staged build (point → line → square → cube) becomes the brand's object assembling: seed → grill line → cheese → bun & patty → burger; needle → thread → patch → button → shirt. Custom segment lists tagged by stage, same latch timing | hold-orb |
| **Logo from objects** | Shapes that form a mark (lenses → C2) become brand objects (buns, buttons) at sampled positions of the new mark; with `lighten` masks keep every shape colour ≤ the card colour per channel | c2-lenses |
| **Isometric brand scenes** | Add cylinders/domes to a box-only isometric engine (filled convex hull + visible top ellipse = hidden lines), plus a depth bias for parts resting on parts | iso-studio |
| **Floating variant switcher** | Fixed pill, drag anywhere (4px threshold so clicks still work, the click after a drag is swallowed), clamped to the viewport with an eased settle, position in `localStorage`, `?v=<id>` in the URL, arrow keys on the grip. Demo chrome only: copied into each motion folder (`switcher.js/.css`) | card-helix, drift-footer |

Variant brands used so far (keep them consistent across motions): **Patty Club** (smash-burger delivery + weekly club; ketchup #d7261e, mustard #f2b705, cream #fff3df; Archivo Black + Space Mono) and **Second Seam** (circular fashion: buy, mend, resell; linen #e4dccd, charcoal #1f1d1b, terracotta #b5532f; Instrument Serif + IBM Plex Mono).

## 4. Pitfalls we have already hit

1. **A stacking context kills blending.** `mix-blend-mode` only sees layers in the same stacking context. The parent must not have `transform`, `opacity<1`, `filter` or `isolation`.
2. **`scrollWidth` inflates** because of transformed children. Use `offsetWidth` or an explicit width.
3. **The source site's `rem` ≠ 16px.** Many sites use `html { font-size: 10px }` or vw-based sizing. Check `getComputedStyle(html).fontSize` before copying numbers.
4. **The default GSAP easing = `power1.out`**, and a child timeline's progress can have a different ease than the track. Measure positions at 2–3 points, don't guess.
5. **An iframe as tall as the document breaks `vh`/sticky.** Scroll motions in the viewer need `frame: "viewport"` in the registry.
6. **The browser pane in this session is limited to ±7 fps.** Screenshots lag one step behind. Verify with numbers (`getBoundingClientRect`, `seek(t)`), not screenshots.
7. **Inline `<a>` elements ignore `height`.** Cards need `display:block`.
8. **CSS transition + JS transform on the same element** = lagging motion. Separate them: CSS on the wrapper, JS inside it (or `transition:none`).
9. **Hand-written rigid-body physics jitters forever unless:** (a) penetration is fixed by a separate position pass, not a velocity (Baumgarte) bias, because with restitution that bias turns into real energy; (b) bounces trigger on the bodies' *linear* approach speed, otherwise a box rocking on two supports pumps energy; (c) warm starting never reuses a bounce impulse; (d) sleeping bodies act as static in the solver; (e) sleep also triggers on "no real displacement for 0.5 s", since sub-pixel solver noise keeps velocities above a speed threshold. Test the engine headless in Node with seeded `Math.random` over several seeds.
10. **WebGPU canvases come out black in the browser pane's screenshots** (three.js r18x `WebGPURenderer`). Study such sites from the bundle (`npx prettier` the minified JS, grep the visible copy, follow the uniforms) and calibrate against the owner's screenshot instead.
11. **`gl_PointSize` below 1 px is clamped up**, which silently adds energy to tiny additive sprites. Draw them at ≥ 1.5 px and scale their colour by `(size/1.5)²`.

---

## 5. Method for extracting a motion from a site

1. `curl` the page, download all JS/CSS chunks to the scratchpad, then `grep` the class names visible in the DOM.
2. Read the GSAP timeline or component. Note durations, positions (`"<"`, `">-1.5"`), easing, and ScrollTrigger ranges (`start/end`).
3. Measure the real DOM at 1440×820: positions, sizes, root `font-size`, transforms at several scroll points.
4. Rewrite without dependencies. Compare position numbers with the original at the same points (target difference < 30px).
5. Replace brand, logo, photos and text with your own. Assets are made with Higgsfield, PNG sources in `_raw/<id>/`.

---

## 6. Asset recipes (Higgsfield)

| Need | Model & settings | Cost |
| --- | --- | --- |
| Project / editorial photo | GPT Image 2.6, medium, 2K | 1 credit |
| Transparent 3D object (chrome, product) | GPT Image 2.6, high, 2K, `background: transparent` | 2.75 credits |
| Model + product with the same framing | Edit with reference `[base model, product]`, "keep everything else identical" | per image |
| Particle source | Gold relief on pure black, pure-red accent `#ff0000` | 1–2.75 credits |
| Continuous cinematic video | Seedance; the next clip's start = the previous clip's last frame | expensive, plan first |

Conversion: `cwebp -q 80 -resize 1600 0` (photo), `-alpha_q 100` for transparent. Batch at most ±12 requests; a 429 error = not billed, resend.

---

## 7. Mixed recipes (starting points for new designs)

- **Premium product landing:** `particle-hero` (logo/product turned into particles) → `orbit-words` (brand values orbiting a chrome product) → `drift-footer`.
- **Event / festival site:** `outfit-loader` (counter + event photos) → `c2-lenses` (colored background + masked text) → speaker cards in `akaru` column style.
- **Architecture studio / exploratory gallery:** `zoom-field` as the homepage (zoom & pan), click a tile → `clip-path` transition to a project page in `akaru` column style.
- **Agency portfolio:** half-screen hero + `akaru-projects` accordion, list titles with `c2` rotateX letters, `drift-footer` footer.
- **Fashion e-commerce:** `outfit-loader` as the intro → `product-swap` as the interactive hero → `lighten` masked text over a fixed lookbook photo.
- **Personal portfolio / studio:** `chip-drop` (service tags rain down, then pile up) as the hero, project cards rising in from below, `press-wheels` or `akaru-projects` for the work list.
- **Storytelling / travel:** `arunika` scrub video per chapter + info boards that appear by video time + `clip-path` overlay between chapters.

Rule for choosing: **one big idea per screen**, supporting motion must be calmer than the main motion, and every motion must remain readable under `prefers-reduced-motion`.

---

## 8. Dissected (a light version has been built: `ink-comic`)

### Santioni Spirits — living engraved comic ([santionispirits.com](https://santionispirits.com/))
> **Full study (how it works, design, how it's built, and a playbook for any website): [studies/santioni-spirits.md](studies/santioni-spirits.md)**
**Not video, not SVG.** A single full-screen WebGL `<canvas>` (Active Theory's Hydra engine). Everything visible is a real-time 3D scene shaded to look like an ink/engraving illustration.
- **The robed character** = a rigged 3D model (skinning, Draco), not an image. The engraved look comes from shaders:
  - The `lines.jpg` line texture is projected at a slant onto the surface, then thresholded (`aastep`) by the light `dot(normal, lightDir)`. Dark areas get dense lines, bright areas get lines that break into dots (noise × light²), and the light-dark boundary becomes an ink edge.
  - Only 2–3 flat colors: black, brownish cream, white.
- **The "boiling" typical of hand animation**: time is rounded `floor(time·8)/8` or `·24`, so lines and noise move in jerks like 8–24 fps hand drawing, even though rendering stays at 60 fps.
- **Small comic panels** (face from the side, hand) = "floating frame". The same model is rendered again with another camera, then clipped per pixel to a 4-point quadrilateral (`isLeft` per side). The edges get noise so they tremble like pen lines and grow from the center point during the transition.
- **Sky and clouds** = procedural shader. Two noise textures multiplied then thresholded → white ink blots with sharp edges, plus a halo gradient in the middle. Clouds "sweep" in with scroll, and the blots can be stirred by the cursor (`mousefluid` fluid simulation).
- **Wind & ground lines** = 3D curves from a JSON file (`wind-curves.json`). Lines are built as ribbons in the vertex shader and chopped up by noise into dashed scribbles.
- **The large panel frame** = a border mesh that shrinks from full screen to its position following scroll (expo easing).
- **Text boxes** = MSDF text in WebGL, synchronized with the voice narration (`vo/*.mp3` + `all_timestamps.json`) and typing sounds.
- **Cost**: comparable to a small game production (model + rig + animation + dozens of custom shaders).

**A realistic light version for this library** (no 3D):
1. Layered 2D illustrations (background, character, panels) from Higgsfield in a "woodcut / engraving, flat 3 colors" style, then parallaxed.
2. "Boiling" with SVG `feTurbulence` + `feDisplacementMap`, `seed` changed every 1/8 second.
3. Clouds/ink blots = noise in a small Canvas/WebGL + threshold (`step`).
4. Trembling panels = `clip-path: polygon()` with corner points randomly jittered per time step.
5. Narration text typed letter by letter.
