# Stock Motion — Pattern Catalog

A summary of **how every motion in this library works**, broken into reusable building blocks that can be mixed for new designs.
The README in each folder holds per-motion detail; this file holds the *techniques*.

**Where to look:**
| Need | Doc |
| --- | --- |
| "What should I build for request X?" | [docs/recipes.md](docs/recipes.md): section type / trigger → lead motion + supporting blocks, with cost |
| How the machinery works (frame loop, timeline of `t`, easing formulas, lerp vs spring, scroll/wheel/drag/hold mapping, Canvas vs WebGL vs SVG vs CSS 3D, shader recipes, physics, reduced motion) | [docs/fundamentals.md](docs/fundamentals.md) |
| Which motion does what | §1 below |
| The reusable building blocks with their formulas | §3 below (§3G = index by technique family) |
| Mistakes already paid for | §4 below |
| Exact numbers for one motion | `motions/<id>/README.md` |

---

## 1. Library map

| Motion | Feel | Core technique | Trigger |
| --- | --- | --- | --- |
| [`outfit-loader`](motions/outfit-loader/) | Editorial, bold (+ Food, Fashion variants) | Tween timeline + stagger + `clip-path` reveal + `mix-blend: difference` | Load |
| [`product-swap`](motions/product-swap/) | Catalog, playful (+ Food, Fashion variants) | Card conveyor on a cosine path + z-index from position + crossfade | Auto + click |
| [`particle-hero`](motions/particle-hero/) | Premium, magical (+ Food, Fashion variants) | Image → ±90k WebGL particles, cursor paints a trail texture | Load + hover |
| [`orbit-words`](motions/orbit-words/) | Philosophical, calm (+ Food, Fashion variants) | Polar interpolation between anchors + "stepped" progress | Scroll |
| [`drift-footer`](motions/drift-footer/) | Architectural, light (+ Food, Fashion variants) | Data-attribute-driven X-shift scrub + growing lines + reveal | Scroll |
| [`akaru-projects`](motions/akaru-projects/) | Agency portfolio (+ Food, Fashion variants) | Horizontal track in a sticky section + accordion + scale into a column | Scroll |
| [`c2-lenses`](motions/c2-lenses/) | Festival, colorful (+ Food, Fashion variants) | Fixed background + `difference` circle canvas + `lighten` masked text + 3D ring | Load + scroll + cursor |
| [`zoom-field`](motions/zoom-field/) | Architecture, exploratory (+ Food, Fashion variants) | CSS 3D field: zoom (wheel/pinch) + pan (drag) + edge bounce + tiles chasing with layered lerp | Wheel + drag + hover |
| [`ink-comic`](motions/ink-comic/) | Comic, hand-drawn (+ Food, Fashion variants) | Full-screen shader: photo → engraving (hatching + tone + outline), procedural ink clouds, trembling panels, 8 fps boil | Load + scroll + cursor |
| [`card-helix`](motions/card-helix/) | Premium, casino/cards (+ Food, Fashion variants) | Curved planes on a helix: shear + mipmap blur + dimming by depth, loop with lerped speed | Auto + drag |
| [`press-wheels`](motions/press-wheels/) | Portfolio, mechanical (+ Food, Fashion variants) | Two paired notched wheels (θ and π−θ), per-letter drum text, shine + orbit ring on hover, click to open | Wheel + drag + hover + click |
| [`iso-studio`](motions/iso-studio/) | Studio, technical-editorial (+ Food, Fashion variants) | Melting words (SVG threshold), ASCII beams & trail, isometric wireframe with hidden-line (painter's algorithm), per-scroll word reveal | Load + scroll + cursor |
| [`scatter-stats`](motions/scatter-stats/) | Studio, editorial-minimal (+ Food, Fashion variants) | Seeded scattered words converging on scroll + sticky "photo inside the number" (digit strips rolled by a spring, photos `lighten`-blended into black digits) | Scroll |
| [`screen-tornado`](motions/screen-tornado/) | Immersive portfolio, 3D (+ Food, Fashion variants) | Curved project screens in 3 counter-rotating rings (funnel: wider & higher outward) around a figure; wheel velocity spins rings against each other = tornado; intro burst from the center | Load + wheel + drag |
| [`ink-logo`](motions/ink-logo/) | Minimal, tactile (+ Food, Fashion variants) | Logo as an ink mask in a GPU fluid: the cursor pushes it, it swirls and reforms; scroll floods the screen; the page bottom shows the opposite theme and loops to the top | Cursor + scroll |
| [`chip-drop`](motions/chip-drop/) | Playful, personal portfolio (+ Food, Fashion variants) | Preloader of big chips falling through the screen (power1.in + spin, stagger) → hero chips pile up with a hand-written rigid-body engine, draggable | Load + drag |
| [`brush-cards`](motions/brush-cards/) | Agency portfolio, playful (+ Food, Fashion variants) | Hover: giant brush stroke (stroke-width 0→1200) + second stroke as SVG mask reveals the hover image | Hover |
| [`scribble-path`](motions/scribble-path/) | Agency, illustrative (+ Food, Fashion variants) | Scrubbed hand-drawn SVG line; items pop (back.out 3.5) when the line reaches them, icon width pushes words apart | Scroll |
| [`dither-trail`](motions/dither-trail/) | Agency, techy-pixel (+ Food, Fashion variants) | WebGL2: cursor velocity field → 4×4 dither blocks trail over hero media; dither dissolve intro | Load + cursor |
| [`chevron-lock`](motions/chevron-lock/) | Members club, editorial (+ Food, Fashion variants) | Header logo flies (scroll, p³) into a gap in the title and docks there; sticky notched "folder" cards slide in tilted | Scroll |
| [`flight-path`](motions/flight-path/) | Playful food/travel (+ Food, Fashion variants) | Object rides an SVG path by scroll (point + tangent), items pop when it passes, throwable cards | Scroll + hover |
| [`spiral-index`](motions/spiral-index/) | Luxury, cinematic (+ Food, Fashion variants) | Wheel opens a halving staircase of squares (S·0.5^|e|) on canvas over a blurred full-bleed visor; idle snaps back | Wheel |
| [`ascii-morph`](motions/ascii-morph/) | Agency, techy, editorial (+ Food, Fashion variants) | Pictures made of characters in a `<pre>`; each glyph is a particle that flies to the nearest same-glyph cell of the next picture while walking the density ramp; click shatters into a pile that rebuilds; photo cards decode from glyphs into pixels | Auto + click + hover |
| [`hold-orb`](motions/hold-orb/) | Calm, cosmic, experimental (+ Food, Fashion variants) | A glowing point you press and hold: it brightens, then unfolds dimension by dimension (line → square → cube → tesseract; or simplex / orthoplex families) with a latching ratchet; 65k WebGL2 points from `gl_VertexID` + HDR bloom; segmented progress cursor; synthesized chord that tunes up as you hold | Press & hold / space |
| [`pixel-paint`](motions/pixel-paint/) | Calm, generative, playful | Grayscale value-noise pixel field with a clear zone; the cursor drops short-lived coloured blocks, figure-8 autoplay on load | Load + cursor |
| [`projects/arunika-park`](projects/arunika-park/) | Immersive, cinematic | Scroll scrubs `video.currentTime` + chapters + shake + WebAudio | Scroll + automatic |
| [`mist-veil`](motions/mist-veil/) | Dark, atmospheric (+ Food, Fashion variants) | Low-res noise-advected trail buffer eats a grainy veil + line logo to reveal a fog field; noise-dissolve enter gate | Cursor + click |
| [`pack-rings`](motions/pack-rings/) | Product, playful (+ Food, Fashion variants) | 3 rings of pouches zooming out like a tunnel (scale .85→2.05 / 12 s), spin speed falls with ring size, wheel-driven progress | Auto + wheel + hover |
| [`dither-hand`](motions/dither-hand/) | Futuristic, lab (+ Food, Fashion variants) | Ray-marched SDF hand rendered as dither glyphs per 12px cell, warp shards, spectral edge blur, hold for speed | Auto + hold |
| [`bracket-scroll`](motions/bracket-scroll/) | Editorial agency (+ Food, Fashion variants) | Endless image column; wheel lerp then snap the nearest image into fixed brackets, grey→colour, synced title list | Wheel + drag |
| [`tilt-stack`](motions/tilt-stack/) | Bold studio (+ Food, Fashion variants) | Cards rise tilted and oversized, settle with back.out onto a sticky pile over blurred sticky words | Scroll |
| [`word-blocks`](motions/word-blocks/) | Architectural, typographic (+ Food, Fashion variants) | Translucent wireframe cubes with words on their faces; scroll grows the field around one word, cycles the layers down like a conveyor, then flattens the rest into a stepped pyramid while the camera arcs overhead; comets run along edges | Scroll + cursor |
| [`ascii-form`](motions/ascii-form/) | Personal portfolio, typographic (+ Food, Fashion variants) | A lit 3D scene (monogram plane, SDF bust, noise plane) rendered at 0.2x and redrawn as instanced glyphs; zoom-in intro resolves noise into form; cursor lens + wake, click shockwaves, idle melt; falling letters on hover | Load + scroll + cursor + click |
| [`hop-block`](motions/hop-block/) | Swiss type specimen, playful (+ Food, Fashion variants) | A block beside a giant wordmark: load spin-and-fly intro, letters fall on scroll, a word row slides in 1:1, the block hops one word (quarter turn up, glide, quarter turn down) and is shoved home by the next, whose letters are flung; design-unit stage (1 unit = width/1024) | Load + scroll |
| [`o-portal`](motions/o-portal/) | Agency quote, video reveal (+ Food, Fashion variants) | A letter of a big word opens into a `clip-path: circle()` layer that swallows the screen while a round video grows from the letter's size; collapses at the centre, or shrinks into another element to hop letter to letter; scroll- or click-driven | Scroll |
| [`split-gate`](motions/split-gate/) | Film studio, editorial, bold type (+ Food, Fashion variants) | Full-screen scenes tear open into each other: a layered landscape rises along a ragged polygon edge, then splits at its rule and the next scene opens from that line; scroll-scrubbed with snap, or click / drag | Scroll |
| [`type-tunnel`](motions/type-tunnel/) | Clever, dry, typographic | Log-polar shader spiral of glyphs with a hole that opens onto the next section; receipt that prints by scroll | Scroll, press and hold |
| [`sign-field`](motions/sign-field/) | Loud, binary, festival | Noise-driven two-state cell grid with additive flips (lens, wave, sweep), redrawn cell by cell | Load + cursor + click + scroll |
| [`deck-forms`](motions/deck-forms/) | Soft, editorial, tactile | Pose functions per form (ribbon, ring, wall, carousel) blended per card with lerp + slerp | Load + scroll + click |
| [`globe-floor`](motions/globe-floor/) | Dark, spacious, library | Orthographic sphere in one shader; one cell address for lines, pictures and picking | Load + drag + wheel |
| [`glyph-slabs`](motions/glyph-slabs/) | Architectural, monumental | Stencil letter paths interpolated from a logo row to full-screen walls over photos | Load + scroll |
| [`tube-fan`](motions/tube-fan/) | Late-night, analogue | Fan round a far pivot drawn to a texture, then a CRT pass (barrel, scan lines, glow) | Auto + drag + wheel + keys |
| [`cell-split`](motions/cell-split/) | Warm, slow, luxurious | Glass circles in one shader driven by a pure score(t); camera dive into a circle | Scroll |
| [`stair-wipe`](motions/stair-wipe/) | Bold, film crew, colour blocks | Line-wide bars, fill from the right and reveal to the left; same stairs as a clip-path polygon | Load + hover + scroll |
| [`spin-wheels`](motions/spin-wheels/) | Playful, hungry, game | Two angles, quartic ease-out throws, a flap knocked by pegs | Click + drag |
| [`tile-bloom`](motions/tile-bloom/) | Crafted, friendly, geometric | One rectangle drives loader lines, frame and clip; seeded tiles bloom by distance; travelling tile lands as a letter | Load + scroll |
| [`disc-rail`](motions/disc-rail/) | Dry, musical, collector | Straight 3D rail with a dwell curve, turning faces, a two-lap pen scribble at rest | Load + scroll |
| [`slat-flip`](motions/slat-flip/) | Quiet, graphic, sunlit | One clip-path polygon of n rectangles, contents sliding behind it | Load + scroll |
| [`word-halo`](motions/word-halo/) | Calm, warm, precise | Letters on a CSS 3D cylinder, split into a ring under and a ring over a flat photo | Scroll |
| [`pocket-drop`](motions/pocket-drop/) | Friendly, glossy, practical | Measured seat → slot paths with swing, tumble and squash, mapped to the scroll that exists | Load + scroll |
| [`wave-wall`](motions/wave-wall/) | Dark, calm, cinematic | Standing sine wave in world space, strip drawn as reflection, wall and labels | Load + wheel + drag |
| [`pixel-seam`](motions/pixel-seam/) | Blunt, colourful, hands-on | Per-cell thresholds on one shared grid: seams, mosaic, ragged bars | Load + scroll |
| [`foil-deck`](motions/foil-deck/) | Mysterious, crafted, funny | Ink texture + foil mask with per-line phase; stack poses with one full turn per draw | Load + cursor + click |
| [`photo-swarm`](motions/photo-swarm/) | Open, human, editorial | Seeded drift → curved entry → ring → clip-path growth, all from one progress | Scroll |
| [`tape-seam`](motions/tape-seam/) | Loud, cheerful, handmade | One SVG sine path as tape, text path and section edge; ring loader with the page as last ring | Load + scroll |
| [`wind-cloth`](motions/wind-cloth/) | Airy, warm, a little silly | Wave-displaced grid with analytic normals, print mixed into fabric, scroll speed as gust | Scroll |
| [`lamplighter`](motions/lamplighter/) | Warm, neighbourly, cinematic | Spiral of streaks in the vertex shader, night derived from the photo's blue channel, per-window light | Load + hover + click |
| [`shears`](motions/shears/) | Confident, tactile, dry | Letters as an evenodd block minus growing cuts; whole sections hinged by scroll | Load + scroll |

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

**Frequently used easings (GSAP equivalents)** — full table with CSS beziers and where each is used: [docs/fundamentals.md §3](docs/fundamentals.md#3-easing).
| Name | Formula | Feel |
| --- | --- | --- |
| power1.out | `1-(1-p)²` | Natural track slide (GSAP's default ease) |
| power2.out | `1-(1-p)³` | Growing lines, light reveals |
| power3.out | `1-(1-p)⁴` | Firm appearance (letters, cards) |
| power1.inOut | `p<.5 ? 2p² : 1-(-2p+2)²/2` | Scale & phase transitions |
| power2.inOut | `p<.5 ? 4p³ : 1-(-2p+2)³/2` | Overlay wipes |
| circ.inOut | `p<.5 ? (1-√(1-(2p)²))/2 : (√(1-(-2p+2)²)+1)/2` | Loader counter |
| expo.out | `1-2^(-10p)`; CSS `cubic-bezier(.19,1,.22,1)` or `(.16,1,.3,1)` | Letter rotateX, button hover, panel shrink |
| expo.inOut | `p<.5 ? 2^(20p-10)/2 : (2-2^(-20p+10))/2` | Dramatic exit (letters/cards disappearing) |
| back.out(s) | `1+(s+1)(p-1)³+s(p-1)²`, s 1.70158 | Cards landing (tilt-stack), pops (s 2.2–3.5: flight-path, scribble-path) |

**Smoothing in one line** (details and the constants table: [fundamentals §4](docs/fundamentals.md#4-smoothing-lerp-damping-springs)): lerp `cur += (t−cur)·(1−(1−k)^(dt/16.7))` for followers; critically damped spring when the value must carry velocity; `v ×= decay^(dt·60)` for flicks; retarget to the nearest slot once calm for snapping.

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
| **Log-polar type** | `q = log(r)/STEP − zoom − angle`, `ring = floor(q)`; zoom is a shift, so type stays sharp for ever. Read the atlas with `textureLod`, never with implicit derivatives (seam at the angle) | type-tunnel |
| **Two-state cell field** | Noise > .5 picks one of two signs; pointer, click wave and mode sweep each flip the result (XOR). Redraw only cells whose state changed | sign-field |
| **Ball as a floor** | Orthographic sphere in the fragment shader: pixel → point on the ball → longitude / latitude → cell. Grow the radius and sink the centre and a globe becomes a horizon | globe-floor |
| **CRT pass** | Render to a mipmapped texture, then bend, fringe, glow (mip 3.5 + 5.5), scan lines, mask, noise, reflection. Draw interface text into the first texture so it bends too | tube-fan |
| **Cheap glass circle** | Read the same background function again at `p − n·r·(1−z)·1.9`, tint it, darken the rim, add two rim lights. No ray tracing and no second pass | cell-split |
| **Ring in front of and behind a flat photo** | Draw the ring twice, under and over the photo; show each letter in the copy that `cos(angle)` picks. No cutting, no depth buffer | word-halo |
| **Standing wave, moving pictures** | Depth is a function of the world x, not of the mesh, so things bend as they pass; reuse the mesh for floor reflection and labels | wave-wall |
| **Holographic foil** | Mask texture: red = foil, green / red = phase. Hue from place + tilt + phase, brightness from a sweeping band. Keep foil to lines on a dark ground and mix about 40% warm white into the rainbow | foil-deck |
| **Cloth without simulation** | Grid + four travelling sines; normal from the same function at two neighbours; scroll speed raises the amplitude; multiply amplitude by the distance from the top edge to hang it | wind-cloth |
| **Day photo, night photo** | Lamp light is nearly absent from the blue channel: `b · .8 + min(r, g) · .25`, tinted blue, is the street with the lamps off. Give the colours back per window rectangle | lamplighter |
| **Sparks that pass behind a photo** | Path with a depth as a pure function of time; in the fragment shader discard the far half where the cut-out is opaque | lamplighter |
| **Pen scribble** | Ellipse with sines in its radius, 1.7 laps, quadratic segments, `stroke-dashoffset`; draw at rest, take back fast on movement | disc-rail `scribble()` |
| **Flat fallback from 3D poses** | Without WebGL2 draw each card with `setTransform(X.x, −X.y, −Y.x, Y.y, …)` on a 2D canvas, where X and Y are the card's turned axes: the same choreography, only without bend | deck-forms `renderFlat()` |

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
| **Endless snapping column** | Items repeated until one loop `L ≥ H + 2·tallest + 100` (wrap happens off-screen); offset from centre `d = mod(c − scroll + L/2, L) − L/2`; wheel adds raw px to the target, lerp `1−e^(−.09·dt/16.67)`; when `|cur − target| < 3 px` retarget to the nearest centre and switch to lerp .07 → a flick runs free, then glides home | bracket-scroll |
| **Focus by grey → colour** | Nearest-to-centre item lerps `grayscale 1→0`, `opacity .7→1` at .09/frame; image `scale(1.1)` + inner parallax `−0.05·clamp(d/(H/2+h/2))·h` uses exactly the overscan | bracket-scroll |
| **Looping title list** | Line i at `mod((i − active)·lineH + LL/2, LL) − LL/2` from the box centre → active line always centred, list wraps; switch instantly, no transition | bracket-scroll |
| **Fixed brackets with `difference`** | Two static halves with `mix-blend-mode: difference`: black on white, inverted over the photo passing through; spread from centre on load (1 s `cubic-bezier(.16,1,.3,1)`) | bracket-scroll |
| **Sticky card pile** | Section `(n+1)·100vh`; each card in an absolute full-height layer with `padding-top: (i+1)·100vh` and a sticky 100vh pin; later layers have higher z → cards pin one after another and pile up until the section ends | tilt-stack |
| **Tilted landing** | Per card `p = clamp((y − (i + .14)·vh)/(1.27·vh))`, `k = 1 − backOut(p)`: `translateY(.15·h·k) rotate(rot_i·k) scale(1 + .25·k)`, rot_i random −25…25 step 5; scroll lerp k .095 ≈ `scrub: .5` | tilt-stack |
| **Words blur behind** | Sticky headline: `blur(16q px)`, `opacity 1 − .5q`, q linear over .33→1.52 vh after the section top — the background recedes as the first card lands | tilt-stack |
| **Layer conveyor** | Stack of layers with different shapes (5×5, 3×3, 1, 11×3 fillers, 9×9, 7×7); each cycle layer a tweens to slot `(a − k) mod n` (position linear, opacity to the slot's opacity with ease In), the layer wrapping to the top slot jumps (`set`). 3 cycles of .5 units reshape the whole field; then the filler layers fade and the column stagger eases to 0 → a stepped pyramid | word-blocks |
| **Camera arc over a scene** | Scroll phase v: x = 6.25·sin(πv), z = 1.75 + 6.25·cos(πv), y = 25v, target (0, 4v, −4.5v), up lerps (0,1,0)→(0,0,1); fov from a zoom so the target plane always shows `2/zoom` units: `fov = 2·atan(1/(zoom·dist))`, zoom 1→.6 | word-blocks |
| **See-through cubes in one draw** | Every face fill, edge box, word and comet is an instanced quad (center, u, v, mode, rgba, extra); sort back to front per frame (one key per cube box, like one mesh) and draw once with blending and no depth → words behind 1–2 dark faces come out as the fainter grey copies | word-blocks |
| **Edge comets** | Quad on a face at .502; perimeter coordinate 0–4 → head = time·2.4 edges/s, tail `exp(−behind·3.2)` + spark; ambient one every 350–1100 ms (max 4, life 1.4–2.4 s, smoothstep in 30% / out 40%); the face under the pointer loops one (power2.inOut .9 s in / 1.1 s out) | word-blocks |
| **Pixel landscape** | 8px cells; density = 3 octaves of value noise (16/6/2.5 cells) + top bias − elliptic hole for the content; tone from a 4th noise; binary on/off at .52 | pixel-paint |
| **Shimmering coastline** | Add `amp·sin(1.1t+φ)` to the density before thresholding: only near-threshold cells flip, cores stay still. Pre-render cells with `d−amp > thr` once, redraw only the edge list | pixel-paint |
| **Colour only from the cursor** | Field stays grayscale; the cursor drops 2–5-cell blocks every .1 s (±3 cells jitter, life 3–8 s, 1.5 s fade). Autoplay a figure-8 virtual cursor for 5 s so it shows before hover; phones spawn at random spots outside the text rects | pixel-paint |
| **Mist trail (not a fluid)** | 1/10-res ping-pong buffer: advect along 3-octave noise, two 5-tap blurs, ×persistance^(dt·10), stamp a noise-eroded circle at the pointer weighted by speed; use it as an alpha eraser ×4 on a veil | mist-veil |
| **Speed-gated trail** | `speedFactor = min(|Δpos|/dt / .3, 1)`, followed at 12/s up and 3/s down; stamp weight `.05·speedFactor`, radius `thickness + speed·.3` → the trail only grows while moving and dies ~⅓ s after stopping | mist-veil |
| **Noise-dissolve gate** | `prog = reveal·(1 + 2·soft) − soft`, veil kept where `1 − smoothstep(prog − soft, prog + soft, noise)`; reveal runs over 2.5 s, softness .15 (the range is widened by 2·soft so both ends are fully on/off) → the cover burns away in ragged islands | mist-veil |
| **Product tunnel rings** | Items at i·20° on a circle, rings scale .85→2.05 linearly in a loop at phases 0/.33/.66, counter-rotate items to stay upright; spin timeScale 1+t·(1−p)² so inner rings turn faster | pack-rings |
| **Wheel-driven loop progress** | Wheel adds `v += deltaY/innerHeight·.0075`; each tick `progress += clamp(v·dt·120, ±.0225)`, `v ×= .93` per 1/120 s; scrolling up runs the loop backwards. The loop never stops, the wheel only bends its speed | pack-rings |
| **Hover spin-up / click breath** | CTA hover tweens a shared `time` 0→24 (.5 s) that multiplies every ring's spin; click plays a wheel-like curve −35 → +50 → 0 over .375/.625/2.5 s | pack-rings |
| **Glyph dither of a 3D object** | Ray-march an SDF at 1 ray per 12 px cell into a small texture; quantise luminance to 5 levels; each cell draws a glyph by level (plus, pink square, circle, outlined square, purple square) with a 1/12 border; empty cells skipped | dither-hand |
| **Hold to speed up time** | While held `target += lerp(.02, .6, smoothstep(4, 8, speed))·dt·60` (clamp 0–20), released → 1; `speed` follows with SmoothDamp (smoothTime 1, maxSpeed 5); every animation reads `elapsed += dt·speed` | dither-hand |
| **Warp shards** | 450 instanced wireframe octahedra; per shard `h = fract((t + r.x)·c + r.x)`, `z = mix(−12, 12, h)`, size `smoothstep(0, .2, h)` → endless fly-through with no spawning logic | dither-hand |
| **Spectral barrel blur** | 10 samples at `uv + (uv−.5)·|uv−.5|²·(−.044·i/10·amt)`, each tinted by a spectrum colour and normalised → rainbow streaks at the edges, sharp centre; `amt` grows with speed | dither-hand |
| **Scene → glyph grid** | Render the real scene into a texture at 0.2x, then draw one instanced quad per character cell (no buffers: cell from `gl_InstanceID`, corner from `gl_VertexID`); the vertex shader `texelFetch`es every other scene row, `idx = floor((1 − luma)·maxIdx)` picks the glyph from an atlas, blank cells are pushed out of clip space. Cells 5.2 × 10 px, 12 × 16 quads, pen at (1, 12) | ascii-form |
| **Light as the density ramp** | A flat white metallic plane (metalness .8, roughness .5) lit by a point light with decay 10: ambient alone lands on `▓`, the light's falloff paints `▒ @ 0 L t i` bands. Move the light with the cursor (`−1.2 + a·.5`, lerp .03/tick) and the letterform's "print" shifts | ascii-form |
| **Zoom-in resolve** | Intro: plane scale 10 → 1 over 6 s power3.out while `d = √((s − 1)/9)` pulls the light to (.4, .4) and multiplies intensity by `1 + 2.5d`: magnified, over-lit noise settles into the solid shape | ascii-form |
| **Glyph lens + wake** | Per cell `offset += d·(1 − |d|/R)²·40·(6.75/R)·amount`, R = 160 + 40·amount (zero under the cursor, so nothing flips sides); 24 trail points every 10 px, life 650 ms, the strongest blob per cell pushes `48·(d/R)(1 − |d|/R)`, blank cells under the wake fade in a `;` | ascii-form |
| **Glyph shockwave & melt** | Click ring: radius `age·900`, band ±60 px, weight `(1 − age/1.6)²`, pushes 14 px and steps glyphs up the ramp by `5·w`. Idle 4 s → melt 0 → 1 (8 s power2.in): column drip `(.25 + .75h²)(.3 + y/H)·260 px`; any input → back.out(2.5) | ascii-form |
| **Bust from the fog** | SDF bust ray-marched inside the scene pass, linear fog 3.5 → 4 units; show = z −4.4 → −3 (back.out 2, .9 s), so the figure condenses out of white; spin .3 rad/s, lean `ry = a·.9`, `rx = s·.5` (lerp .08) | ascii-form |
| **Falling letters** | Split text into inline-block chars; `pointerover` a char → falls `innerHeight − top + 80` px (power2.in, `.7 + n/1600` s, x ±80, rotate ±260°), hidden 1.2–2.2 s, back from −24 px with back.out(2.5) .5 s | ascii-form |
| **Square dissolve reveal** | Cover canvas of 18 px cells drawn at 6 px/cell; each square shrinks with `s = clamp((e − dist − noise·160)/220 + 1)`, front `e` at 900 px/s from the centre; loader labels vanish when the front passes them | ascii-form |
| **Design-unit stage** | Re-create a fixed-width page builder (Readymag 1024 wide) by setting `--u = stageWidth/1024` and writing every size as `calc(var(--u) * N)`; scroll distance is measured in the same units (`d = scrollY/u`), so all keyframe numbers stay the original's. Under 700px switch to 640 units so the row stays big on phones | hop-block |
| **Hop and shove** | Words ride a track at 1:1 with scroll (`x = X − d`). The block's path is piecewise: up (rise, −lift) ease-out + quarter turn, glide linear, down to (land, 0) ease-in + quarter turn; segment lengths = path lengths, so scroll speed = travel speed. The hop word is placed so it is `lead` units from the block when the hop starts; the push word so its front edge touches the block exactly when it lands, then `x = land − (d − landEnd)` (pure contact) until home, where the word stops. If a word is too wide to clear, the glide gets longer, not higher | hop-block |
| **Fling on stop** | When a pushing word stops, split it into parts that fly by `(dx + i·step, dy)` with a 360° turn, ease-out, each over `length/speed` (speeds .4 .5 .4 .26) so they scatter at different rates; with `fade` and a vector toward the block, parts "drop into" it instead (food), or a whole mended garment is lifted off the rail (fashion) | hop-block |
| **Hand-turned rings** | A drag turns every ring rigidly by the pointer's angle around the centre and also pushes the zoom; release keeps the momentum. `exit` / `exitScale` make items fall off an edge on screen, or a round clip hides them, so the endless tunnel fits in a table or a drum | pack-rings |
| **Pick from a moving loop** | Compute an item's position from the loop's own numbers (`where(r, i)`), never from layout; use it for the flight to a tray and for a keyboard button that grabs the item in front. Refill the gap when the ring starts its next lap (`onLap`) | pack-rings |
| **Spring scale** | Each landing adds a speed knock to one damped spring; pan, needle and pile all read that single value, so they never drift apart | outfit-loader |
| **Fit the wordmark to the room** | Font-size = block size / cap ratio (measured with canvas `actualBoundingBoxAscent` of "H"), so cap height = block; if the word is wider than the room beside the block, scale the size down to fit. Align baselines with a 0-height inline-block marker measured once | hop-block |

### E. Transitions & reveals
| Technique | How | Where |
| --- | --- | --- |
| **Uncovering overlay** | `clip-path: inset(0 0 100% 0)` 1.4s power2.inOut | outfit-loader |
| **Masked word swap** | Letters leave through the top of a mask while new ones rise from below, both in random order; a new swap can interrupt a running one | outfit-loader |
| **Letter portal** | Full-stage layer clipped with `clip-path: circle(r at x y)` on a measured letter centre; r 0 → farthest-corner distance (crisp edge, no scaling); a round media inside scales from holeH·.92/mediaH → 1 while travelling to the centre. Close by re-centring (both circles cover, no jump) and shrinking to 0, or shrink into another element's centre and radius to hop letter → letter → button | o-portal |
| **Ragged gate** | `clip-path: polygon()` where every corner has its own delay, duration and ease (one side leads), and inner corners slide sideways; opens from an edge or from a line in the middle (three points up, three down) | split-gate |
| **Split at a rule** | Clone the scene once, clip one copy above and one below a visible line with `inset()`, move their contents ±30% apart; the next scene opens from the same line | split-gate |
| **Forms as pose functions** | Card number → `{ position, quaternion, height, bend, haze, opacity }`, one function per form. Change form by blending two poses, each card on its own later clock, plus a lift of `sin(πt)` | deck-forms |
| **Photo in cut-out layers** | Stack the full photo plus transparent cut-outs of far / mid / near; offset layer i of n by `10 + 2.5^(n−i)` % and ease to 0. The full photo at the back means no holes and no inpainting | split-gate |
| **Stair wipe** | One bar per text line, as wide as the line: `scaleX` 0 → 1 from the right (.46 s), switch the text on, 1 → 0 to the left (.4 s), next line .065 s later. A pure function of `t`, so it runs on time or on scroll. For pictures: a `clip-path` polygon of n bands, each a step later | stair-wipe `wipe()`, `stairs()` |
| **Hole at the end of a tunnel** | Transparent circle in a canvas, radius `far · open^1.45`, the next section lies under it in the page; shift the log-radius zoom by the log of the hole so rings and rim travel together | type-tunnel |
| **Shape gate** | Any rounded SDF shape (diamond, square) grows in a transparent shader until it covers the stage; the scene inside is already moving | cell-split |
| **Loader that becomes the layout** | Guide lines, dots, labels and a clip all read one rectangle: small square → frame → page width. No swap between a loader and the page | tile-bloom `place()` |
| **Logo to walls** | Give every letter path two places (row, stack) and interpolate position, size and angle; draw the photo first and the letter over it, so openings become windows | glyph-slabs |
| **Travelling element lands as a letter** | Leave an empty inline box in the last headline, measure it, and map scroll so that the element reaches it before the page runs out: `to = min(end − .6 vh, maxScroll − 24)` | tile-bloom `aim()` |
| **Shutter change** | One `clip-path` polygon of n upright rectangles, `open` wide, joined along the bottom edge; slide what is behind them by 1.5 slats so the strips only fit when it is shut | slat-flip `slats()` |
| **Crumbling section edge** | Small canvas on top of a section; cell on when `hash(i, j) < 1.12 − 1.2·row/rows + .75·(p − .5)`. Redraw only when the rounded progress changes. Photo section: read its colours at one pixel per cell | pixel-seam |
| **Wave as a section edge** | One SVG path is tape, text path and the top edge of the next section; lay a photo background as a pattern with the same origin so both meet without a step | tape-seam |
| **Page as the last ring** | Coloured circles grow from below the page; the page is a `radial-gradient` mask opening in the stack | tape-seam `open_()` |
| **Dwell instead of snap** | Bend scroll with `i + smoothstep((f − h) / (1 − 2h))`: flat around whole numbers, so items rest and the page still scrolls freely | disc-rail, word-halo, wind-cloth |
| **Falling out of a sentence** | Leave a sized gap in the text, measure it and the target in page coordinates, work the start of the fall back from the moment the target is in view | pocket-drop |
| **Small photo grows to full screen** | Full-size layer, `clip-path: inset()` at the small box, picture scaled to `max(bw/W, bh/H)`; open both with one eased value | photo-swarm |
| **Letters cut from a block** | Block minus shapes in one `evenodd` path; every shape grows from one edge; leave a middle bar uncut. Backwards it mends | shears `shape()` |
| **Hinged sections** | `translate(x + hinge) rotate(a) translate(-hinge)`, lean 11° in and 7° out, side alternates; `offsetTop` ignores transforms, so measuring is safe | shears `pose()` |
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
| **Re-skin by role** (only as a part of a new form) | List what each visual element *does* in the choreography (wide object on a line, tall post, thing that slides through, thing that enters), then replace it with an object from the new business that has the same silhouette class and size. The motion data (ranges, easing, stagger) is untouched | orbit-words (the centrepiece and what travels round it) |
| **Card language** | Keep the 3D layout, change what a card *is*: playing card → kitchen order ticket → garment hang tag. `options.face/backFace` print the type on canvas around a product photo (`item.image`), so a new concept costs a few cut-outs | card-helix `variants.js` |
| **Tune motion to the brand** | Same engine, different temperament: fast and rising for food (tickets printing), slow and calm for fashion | card-helix |
| **Layered burger** | One photo cut-out per layer, stacked in build order with a small overlap; whatever drips over another layer sits above it | chip-drop, tilt-stack, spiral-index |
| **Contact shadow** | A cut-out only looks real once it touches something: a soft ellipse in a `::before` at its foot, wider than the object and clear of its own box edge, moving with the wrapper. Keep one light direction per page | drift-footer `.fd__stand` |
| **Headline first** | While pictures decode, hide the stage with `visibility`, not `opacity`, and show the headline again as soon as `document.fonts.ready` resolves. Nothing pops in late and the first screen is never empty for long | scribble-path, flight-path `whenReady` |
| **Hidden lines in line art** | Draw back-to-front and fill shapes with the background colour so closer objects hide the lines behind them | iso-studio |
| **Paint with sprites** | Replace the painted primitive, keep the rhythm: `options.sprites` = character rows + colour map (burger, fries… / heart, button…), drawn cell by cell, flipped at random; `blockShape: "cross"` turns every cell into a cross-stitch × | pixel-paint |
| **Brand ink** | A shader with hardcoded paper/ink colours gets them as uniforms (`logo.colors`), defaults unchanged; the mask becomes the brand's mark (SVG path, or one or more lines of text). Start the food/fashion pass with coloured ink on paper so the flood fills the page with the brand colour | ink-logo |
| **Photo as the source** | An engine that samples an image (particles, ASCII, lighten-blend fills) gets a relief baked from a real photo: grey = density, black = empty, pure red = accent. Bake a new form too: tilt an aerial photo into a night flight (streets as light, parks dark), or unpick a coat at its seams and let the thread be the accent. For photo greys use `tone` ≈ 1, `drift` ≤ .2, sampleWidth ≥ 1200 and 300k+ small particles | particle-hero |
| **Camera follows the rider** | On phones make the track wider than the screen; in `onProgress` translate the whole section by −clamp(x − vw/2, 0, spare width) and the text blocks back by the same amount. Keep `position: fixed` parts outside that section | flight-path Food |
| **Glaze overlay** | Keep only the light and shade of a photographed surface (black and white with alpha) and lay it over flat colour and type: one file turns any colour into real glazed tile, with no blend modes | akaru-projects `tiles.webp` |
| **One photo, many moving parts** | Slice a straight front-view photo and place every slice in pixels of that photo (`--u`), so parts that slide apart line up exactly when they close | akaru-projects Fashion |
| **Ink on a photographed surface** | A small map made from the photo itself (red = folds, green = threads, blue = slope) shifts the mark over the folds and offsets the flood front, so dye climbs the hollows first | ink-logo |
| **Photo cloth that opens** | Canvas: move each 2 px row of the photo aside by the distance the edge moved, following an ever smoother edge further out; lay a photo tile of ten zip teeth along the edge in 3 px slices | split-gate |
| **Characters resolve into their photograph** | Lay the source photo exactly over the glyph figure (project its top and bottom edge to px), and when the figure is at rest facing front or back reveal it with a clip-path from the bottom over 1.7 s; any turn fades back to glyphs in .3 s | ascii-form `variants.js` (Fashion) |
| **Photo-skinned ribbon** | Unroll a photographed rope so one row = one angle round the tube, run the mesh ridges at the picture's slope and phase, then recolour in the shader: relief, light and shadow agree | screen-tornado `skin()` |
| **Photo out of glyph cells** | Sample a photo once per cell and draw the glyph of its brightness in its colour; each cell flips to the full-resolution photo at its own hashed moment as `reveal(px)` passes. Parts of the photo (knob, needle, wheel, jar contents) move inside the same `photo(px)` function | dither-hand `motion.js` (`photos`) |
| **Photo that develops out of light** | Two copies of one cut-out: bright and `blur(16px)` first (opacity in over 0 → 0.4, out over 0.55 → 1), the sharp one over it (0.22 → 0.86). Driven by a continuous value, so it runs backwards as well. The blur is static; only opacity changes | hold-orb `follow()` |
| **Toned print → photo** | Bake a second version of the same photo (heat-camera or cyanotype colour map), build it from 4 × 3 clipped squares, then wipe a line over it that leaves the real colours. Same framing, so nothing jumps | iso-studio `[data-stat-plate]` |
| **Flat card under lighten** | When a texture fills black digits with `mix-blend-mode: lighten` on a coloured card, clamp every texture pixel per channel to the card colour: outside the digits the card stays exactly flat | scatter-stats |
| **Brand object built stage by stage** | A staged build (point → line → square → cube) becomes the brand's object assembling out of photos: patty → cheese → bun, lettuce, patty → top bun; needle → patch → button → shirt. Each piece has a stage and reads the shared level (`onFrame`), same latch timing; the last stage closes the gaps | hold-orb |
| **Logo from objects** | Shapes that form a mark (lenses → C2) become brand objects at sampled positions of a new shape: pieces of one photo that slide together into the whole (`stagger`), or hundreds of photographed buttons placed on a garment's outline | c2-lenses |
| **More isometric primitives** | Add cylinders/domes to a box-only isometric engine (filled convex hull + visible top ellipse = hidden lines), plus a depth bias for parts resting on parts | iso-studio |
| **Pile becomes a build** | A sticky pile where every card lands in the same spot becomes an object assembled part by part: give each part a rest offset (`offsets`) measured up from a baseline so the pile grows upward (burger layers), or scatter the parts onto a base object that landed first (patches on a jacket's tears, per-part `restTilt`). End with a different kind of card landing beside it (ticket, repair tag) | tilt-stack |
| **Reveal as a verb** | A hover reveal (before → after picture) gets a meaning from the business: print → dish (preview, then click to order) or worn → mended (`latch`: the reveal stays, `onComplete` counts). Change the stroke path to the gesture of the trade (a sauce-bottle zig-zag across a wide row) and the layout to the thing being worked on (menu list, 3 × 3 quilt) | brush-cards |
| **Finish by reshaping the set** | When every item of a set is done, tween the container's `clip-path` between two polygons with the **same vertex count** (square quilt → chore coat, 12 points each) so the collection becomes the product | brush-cards |
| **Ride leaves a trace** | A path-follower reports its progress (`onProgress`); the trail behind it is the same path with `strokeDasharray L L` and `strokeDashoffset L·(1 − p)` (a road turning solid), or a dashed thread revealed through an SVG `<mask>` whose white stroke grows the same way (a running stitch). Set the mask stroke inline: `.route path` CSS would override its presentation attributes | flight-path |
| **Stops from path points** | Place pop-up items at named points on the route (in % of a viewBox-aspect track) and derive each threshold as the nearest path fraction (600 samples) minus a little, so items always pop just before the rider arrives, whatever the route | flight-path |
| **Pyramid by skins** | Seat list where every full pyramid (4, 20, 56, 120 boxes) is the one before it plus a skin: a wider ring on the floor, then each old ring again one step higher. Adding or removing items never moves the ones already seated; `tier(n)` gives a smooth 0–3 for the camera to climb by | word-blocks `variants.js` (`SEATS`, `tier`) |
| **Paternoster loop** | Rows on a closed rail. Distance to the asked row takes the short way round, `d − N·round(d/N)`; speed is capped at `min(6, √(2·5·|d|))`, the speed it can still brake from, so it starts firmly and stops exactly at the front | word-blocks `variants.js` (`wrap`, `rail`) |
| **Dither resolution as state** | The cell size of a glyph render says how far the user has got: 8 px cells step down to 4.5 px as the blender runs (table of [units, cell]). Change it in steps, not continuously, so the grid never swims | dither-hand `variants.js` (`GRIND`, `setCell`) |
| **Gear by function** | One wheel drives, the other's position comes from a lookup `gear(driver, item)` instead of a fixed ratio: blend between neighbouring items with smoothstep along the short way round, then add whole laps to stay on the current one. Two rails then always meet at matching value | press-wheels `motion.js` (`mesh`) |
| **Front / back split** | An object that goes *into* another needs the container drawn twice: the back (mouth, far wall) behind it and the front (near half of the liquid, near wall) over it. No masks, no z-fighting | press-wheels `sides.js` (`potBack`, `potFront`) |
| **One-pixel pick** | To know what is under the pointer on a deforming mesh, re-render with a projection that blows that single pixel up to a 1 × 1 framebuffer, write the object id as colour, read one pixel back. Exact for any vertex shader | screen-tornado `motion.js` (`pick`) |
| **Spin drives shape** | Speed sets a target flare; three springs, each softer than the last (k 70 / 40 / 24, ζ .34 / .28 / .24), follow it and each tier aims 60 % at the tier above. A skirt lifts from waist to hem, overshoots and settles; the camera drops as the hem rises | screen-tornado `variants.js` (fashion) |
| **Symbol by structure, weight by light** | In a glyph render, let the *object* choose the character (knit, purl, cable, on the needle) and the *light* choose how heavy it is drawn. The picture then reads as a chart and as a lit form at once | ascii-form `scenes.js` (`jumper`) |
| **Local melt** | A page-wide glyph effect limited to one material: the scene returns a softness channel, and the column drip `.25 + .75h²` is multiplied by it. 24 bins across the object hold heat and melt, fed by the lamp's position | ascii-form `scenes.js` (`burger`) |
| **Scroll as a clock** | Loop position mod 24 h drives a whole scene (one street, photographed by day and by night), so an endless list is also a day passing. Items that are not available are skipped by the snap | bracket-scroll `variants.js` (`Street`, `skip`) |
| **Loupe over a moving strip** | Do not zoom the DOM: keep a second, larger print of the strip in a round window and place each frame at `d × 1.5`, with the same grey value as the small one, from the same `onFrame` | bracket-scroll `variants.js` (`magnify`) |
| **Two-plate artwork** | Draw the art as two canvases with one layout: a tone plate (light and dark, which the shader turns into hatching and pen lines) and a colour plate (the finished photo print). The pen work shows first, then the colour plate soaks in over it in noisy patches with a darker wet edge | ink-comic `sauce.js` (`plate`, `soak`) |
| **Value drives line quality** | One 0–1 number sets the line screen of a duotone photo print: spacing 4.4 → 2.4 px and the share of tone carried by lines .7 → .42, so a worthless note prints coarse and a valuable one bank-grade | ink-comic `variants.js` (`S.screen`) |
| **Loose cargo** | Things standing on a carrier get a spring pushed by the *change* in the carrier's speed: they lag on a jerk, slide forward on a stop and settle. Costs one spring per item and makes any dragged tray, shelf or cart feel real | akaru-projects `variants.js` (`loose`) |
| **Accordion maths without markup** | The horizontal accordion's two curves as pure functions, `catchUp` (panel starts early, then catches up) and `arrive`, so the same overlap can run on another axis or input: a counter opened by a dragged tray, drawers pulled out by scroll | akaru-projects `motion.js` |
| **Floating variant switcher** | Fixed pill, drag anywhere (4px threshold so clicks still work, the click after a drag is swallowed), clamped to the viewport with an eased settle, position in `localStorage`, `?v=<id>` in the URL, arrow keys on the grip. Demo chrome only: copied into each motion folder (`switcher.js/.css`) | card-helix, drift-footer |

Variant brands used so far (keep them consistent across motions): **Patty Club** (smash-burger delivery + weekly club; ketchup #d7261e, mustard #f2b705, cream #fff3df; Archivo Black for display, Archivo for interface text) and **Second Seam** (circular fashion: buy, mend, resell; linen #e4dccd, charcoal #1f1d1b, terracotta #b5532f; Instrument Serif for display, Instrument Sans for interface text).

Interface rules of the two brands: monospace (Space Mono, IBM Plex Mono) only on things that are printed in the scene, such as receipts, tickets, hang tags, film edges, scales and stamps. Patty Club buttons are pills; Second Seam buttons have 2 px corners. Interface text is 12 px or larger; print inside a photo may be smaller. A scrolling variant ends on a full-screen photo with one line and one action, not on an empty page.

### G. Index by technique family

Pick the family first, then the row in §3A–F. Cost: ● DOM/CSS · ●● Canvas 2D or many layers · ●●● WebGL / heavy assets. Machinery behind each family: [docs/fundamentals.md](docs/fundamentals.md).

| Family | Use it when | Cost | Implemented in | Fundamentals |
| --- | --- | --- | --- | --- |
| **Load timeline** (scheduled tweens, stagger, mask reveals) | A sequence plays once on load: preloader, hero intro | ● | [outfit-loader](motions/outfit-loader/motion.js), [chip-drop](motions/chip-drop/motion.js), [screen-tornado](motions/screen-tornado/motion.js) intro, [pack-rings](motions/pack-rings/motion.js) intro, [hop-block](motions/hop-block/motion.js) intro, [tile-bloom](motions/tile-bloom/motion.js), [tape-seam](motions/tape-seam/motion.js), [shears](motions/shears/motion.js) | [§2](docs/fundamentals.md#2-timeline--pure-function-of-t), [§3](docs/fundamentals.md#3-easing) |
| **Scroll-scrubbed sticky timeline** | A section tells a story as you scroll and must reverse cleanly | ● | [akaru-projects](motions/akaru-projects/motion.js), [orbit-words](motions/orbit-words/motion.js), [c2-lenses](motions/c2-lenses/motion.js), [tilt-stack](motions/tilt-stack/motion.js), [chevron-lock](motions/chevron-lock/motion.js), [scatter-stats](motions/scatter-stats/motion.js), [drift-footer](motions/drift-footer/motion.js), [hop-block](motions/hop-block/motion.js), [cell-split](motions/cell-split/motion.js), [photo-swarm](motions/photo-swarm/motion.js) | [§2](docs/fundamentals.md#2-timeline--pure-function-of-t), [§5.1](docs/fundamentals.md#51-scroll) |
| **Path following / line drawing** | Something travels or a line draws along a route | ● | [flight-path](motions/flight-path/motion.js), [scribble-path](motions/scribble-path/motion.js), [brush-cards](motions/brush-cards/motion.js) | [§6](docs/fundamentals.md#6-picking-a-rendering-technology) (SVG) |
| **Wheel / drag carousels with snap** | An index of items browsed one at a time | ● – ●● | [bracket-scroll](motions/bracket-scroll/motion.js), [press-wheels](motions/press-wheels/motion.js), [spiral-index](motions/spiral-index/motion.js), [card-helix](motions/card-helix/motion.js), [screen-tornado](motions/screen-tornado/motion.js), [tube-fan](motions/tube-fan/motion.js), [wave-wall](motions/wave-wall/motion.js) | [§4.4–4.5](docs/fundamentals.md#44-velocity-with-friction-inertia-flicks), [§5.2](docs/fundamentals.md#52-wheel-no-page-scroll) |
| **3D layout of flat things** (CSS 3D or GL planes) | Rings, helixes, fields, drums of cards/words | ●● – ●●● | [zoom-field](motions/zoom-field/motion.js), [press-wheels](motions/press-wheels/motion.js), [c2-lenses](motions/c2-lenses/motion.js) ring, [card-helix](motions/card-helix/motion.js), [screen-tornado](motions/screen-tornado/motion.js), [pack-rings](motions/pack-rings/motion.js), [deck-forms](motions/deck-forms/motion.js), [word-halo](motions/word-halo/motion.js) | [§6](docs/fundamentals.md#6-picking-a-rendering-technology) |
| **Blend-mode compositing** (`difference`, `lighten`) | Text or shapes that must change colour over what is behind them, photos inside type | ● | [c2-lenses](motions/c2-lenses/motion.css), [scatter-stats](motions/scatter-stats/motion.css), [outfit-loader](motions/outfit-loader/motion.css), [bracket-scroll](motions/bracket-scroll/motion.css) | §4 pitfall 1 |
| **Cursor fields** (trail grids, velocity fields, buffers) | The hero should react to where and how fast the pointer moves | ●● – ●●● | [particle-hero](motions/particle-hero/motion.js), [dither-trail](motions/dither-trail/motion.js), [mist-veil](motions/mist-veil/motion.js), [ink-logo](motions/ink-logo/motion.js), [pixel-paint](motions/pixel-paint/motion.js), [iso-studio](motions/iso-studio/motion.js) | [§5.4](docs/fundamentals.md#54-cursor), [§7](docs/fundamentals.md#7-shader-recipes-webgl2) |
| **Image → stylised render** (particles, dither, engraving, ASCII) | A photo or object must look generated, printed or drawn | ●● – ●●● | [particle-hero](motions/particle-hero/motion.js), [ink-comic](motions/ink-comic/motion.js), [ascii-morph](motions/ascii-morph/motion.js), [dither-hand](motions/dither-hand/motion.js), [dither-trail](motions/dither-trail/motion.js) | [§7](docs/fundamentals.md#7-shader-recipes-webgl2) |
| **Generative fields** (noise, pixels, ASCII grids) | A living background with no assets | ●● | [pixel-paint](motions/pixel-paint/motion.js), [iso-studio](motions/iso-studio/motion.js) beams, [mist-veil](motions/mist-veil/motion.js) fog, [ink-comic](motions/ink-comic/motion.js) clouds, [sign-field](motions/sign-field/motion.js), [pixel-seam](motions/pixel-seam/motion.js), [lamplighter](motions/lamplighter/motion.js) | [§7](docs/fundamentals.md#7-shader-recipes-webgl2), [§9](docs/fundamentals.md#9-randomness) |
| **Fluid / liquid** | Logos or ink that swirl and reform | ●●● | [ink-logo](motions/ink-logo/motion.js) (stable fluids), [mist-veil](motions/mist-veil/motion.js) (cheap advected trail) | [§7](docs/fundamentals.md#7-shader-recipes-webgl2) |
| **Physics** | Things fall, pile, get thrown | ● (DOM output) | [chip-drop](motions/chip-drop/motion.js), [ascii-morph](motions/ascii-morph/motion.js) shatter, [flight-path](motions/flight-path/motion.js) throw | [§8](docs/fundamentals.md#8-physics) |
| **Hold / commit interactions** | The user builds or accelerates something by holding | ●●● | [hold-orb](motions/hold-orb/motion.js), [dither-hand](motions/dither-hand/motion.js), [type-tunnel](motions/type-tunnel/motion.js) | [§5.5](docs/fundamentals.md#55-press-and-hold) |
| **Post-processing** (bloom, aberration, tone map) | Glow, lens feel, HDR points | ●●● | [hold-orb](motions/hold-orb/motion.js), [dither-hand](motions/dither-hand/motion.js), [screen-tornado](motions/screen-tornado/motion.js) halo, [tube-fan](motions/tube-fan/motion.js) | [§7](docs/fundamentals.md#7-shader-recipes-webgl2) |
| **Video scrub + sound** | Cinematic first-person journeys | ●●● | [projects/arunika-park](projects/arunika-park/) | [§6](docs/fundamentals.md#6-picking-a-rendering-technology) |
| **Synthesized sound** | Feedback without audio files | ● | [hold-orb](motions/hold-orb/motion.js) chord, [mist-veil](motions/mist-veil/motion.js) pad, arunika `sound.js` | — |
| **Scroll-driven 3D scene** (camera path + per-layer tracks) | A built 3D object should assemble, reshape and be flown around as you scroll | ●●● | [word-blocks](motions/word-blocks/motion.js) | [§2](docs/fundamentals.md#2-timeline--pure-function-of-t), [§6](docs/fundamentals.md#6-picking-a-rendering-technology) |
| **Chance** (random target, honest physics feel) | The user wants to be told what to pick | ● | [spin-wheels](motions/spin-wheels/motion.js) | [§3](docs/fundamentals.md#3-easing), [§9](docs/fundamentals.md#9-randomness) |

## 4. Pitfalls we have already hit

1. **A stacking context kills blending.** `mix-blend-mode` only sees layers in the same stacking context. The parent must not have `transform`, `opacity<1`, `filter` or `isolation`.
2. **`scrollWidth` inflates** because of transformed children. Use `offsetWidth` or an explicit width.
3. **The source site's `rem` ≠ 16px.** Many sites use `html { font-size: 10px }` or vw-based sizing. Check `getComputedStyle(html).fontSize` before copying numbers.
4. **The default GSAP easing = `power1.out`**, and a child timeline's progress can have a different ease than the track. Measure positions at 2–3 points, don't guess.
5. **An iframe as tall as the document breaks `vh`/sticky.** Worse, a frame sized to a demo that uses `vh` grows without end (frame → 100vh → demo → frame). The viewer gives every demo a one-screen frame and lets it scroll inside.
6. **The browser pane in this session is limited to ±7 fps.** Screenshots lag one step behind. Verify with numbers (`getBoundingClientRect`, `seek(t)`), not screenshots.
7. **Inline `<a>` elements ignore `height`.** Cards need `display:block`.
8. **CSS transition + JS transform on the same element** = lagging motion. Separate them: CSS on the wrapper, JS inside it (or `transition:none`).
9. **Hand-written rigid-body physics jitters forever unless:** (a) penetration is fixed by a separate position pass, not a velocity (Baumgarte) bias, because with restitution that bias turns into real energy; (b) bounces trigger on the bodies' *linear* approach speed, otherwise a box rocking on two supports pumps energy; (c) warm starting never reuses a bounce impulse; (d) sleeping bodies act as static in the solver; (e) sleep also triggers on "no real displacement for 0.5 s", since sub-pixel solver noise keeps velocities above a speed threshold. Test the engine headless in Node with seeded `Math.random` over several seeds.
10. **WebGPU canvases come out black in the browser pane's screenshots** (three.js r18x `WebGPURenderer`). Study such sites from the bundle (`npx prettier` the minified JS, grep the visible copy, follow the uniforms) and calibrate against the owner's screenshot instead.
11. **`gl_PointSize` below 1 px is clamped up**, which silently adds energy to tiny additive sprites. Draw them at ≥ 1.5 px and scale their colour by `(size/1.5)²`.
12. **ScrollTrigger's nominal `end` lies inside sticky layouts.** Pinned/sticky parents shift where ScrollTrigger actually computes start/end, so `end: "center center"` is not the real range. Fit the tween length from the live element's matrices at several scroll offsets instead (tilt-stack: fitted 1040 px).
13. **A lerp without `dt` changes speed with the refresh rate.** `cur += (t − cur)·0.1` runs twice as fast at 120 Hz. Always `1 − (1 − k)^(dt/16.7)` or `1 − e^(−dt/τ)`; scale per-frame decays as `decay^(dt·60)` (GSAP `deltaRatio()` becomes `dt·60` or `dt·120`).
14. **Easing names in helper code can drift from GSAP's.** GSAP `powerN` has exponent N+1 (`power2.out = 1−(1−p)³`). Check the formula, not the helper's name, when copying an ease between motions (outfit-loader's `power3Out`/`power2InOut` helpers are really GSAP `power2.out`/`power1.inOut`).
15. **Raw wheel deltas differ by device.** Normalise `deltaMode` (lines ×33, pages ×height), and remember a mouse notch is ~100 px while trackpads send many small deltas: notch-based designs need a calm timer (press-wheels 260 ms) or a snap threshold (bracket-scroll 3 px).
16. **Translucent 3D without depth writes depends on draw order.** The source (three.js, `depthWrite: false` faces) only looks right because three.js sorts transparent objects back to front each frame. A rebuild that batches everything must sort too, or the dimmed words seen through faces turn bright and the field looks flat.
17. **A mipmapped texture sampled inside a branch draws a frame at the branch edge.** Implicit derivatives across the `if (inside)` boundary are garbage, so the edge pixels pick the smallest mip (the average grey). Sample unconditionally and multiply by `step()` masks (ascii-form plane edge drew a dotted rectangle until this).
18. **Capture the pointer on press, not after a drag threshold.** A fast flick can leave the button before its first `pointermove`, and the drag never starts.
19. **`visibility: visible` on a child shows it inside a hidden parent.** Use `visibility: inherit` for the "on" state of parts whose container is switched off as a whole (stair-wipe: a full-screen photo leaked over the page).
20. **Never use a negative time as "not started".** A reduced-motion path that sets `start = clock − 9` to skip ahead then looks like "not started" and the loader hangs. Keep a separate flag, and always run the loader once with reduced motion on and once opened halfway down the page (tile-bloom).
21. **`mix-blend-mode: difference` is for big type.** Small text over a photo becomes unreadable; put it on a small plate in the scene's own colour (glyph-slabs).
22. **An element that travels with scroll must be mapped to the scroll that exists.** On a phone the page can end before the target reaches 60% of the screen, and the element never lands. Clamp the end of the range to the maximum scroll (tile-bloom).
23. **`filter: blur()` and `clip-path` on one element: the clip wins.** The filter runs first and the clip then cuts the soft edge hard. Put the clip on a pseudo-element and the blur on its parent (word-halo's window light).
24. **Type on patterned cloth needs help.** Red on houndstooth and cream on tartan could not be read. A soft dark halo is enough for tartan, houndstooth needs a plain label (wind-cloth).
25. **Guard `measure()` against zero size.** An instance whose element has left the page measures 0 and fills paths with NaN. Return early when `clientWidth` is 0 (slat-flip, tape-seam).
26. **Never sample a texture inside a condition.** `inside ? texture(...) : vec4(0)` gives wrong derivatives along the border, the GPU picks a tiny mip level and a hairline appears. Sample always, then multiply by the mask (lamplighter).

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

> The full recipe index (section type → lead motion + supporting blocks + cost, by trigger, and more combinations) is in **[docs/recipes.md](docs/recipes.md)**. The short list below stays for quick reference.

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
