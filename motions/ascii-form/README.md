# ASCII Form

Source: [Romain Avalle — Interactive Developer](https://romainavalle.dev/) (Nuxt + three.js, custom ASCII effect), home hero and the bio section below it.

A huge monogram made of typewriter characters fills a white page: dense `▓` blocks for the body of the letters, `▒` and `@ 0 L t i : .` bands where a point light rakes across them, ragged character edges, two black label pills and a fixed black bar. On load a block loader decodes the labels, a field of white squares dissolves from the centre, and the letters zoom from 10x down to size while a flare fades into the side light: character noise resolves into form. The cursor bulges the glyphs like a lens and leaves a fading wake, a click sends a shockwave ring, scrolling makes the rows wobble, and after 4 s of idling the page starts to melt. Scrolling into the bio pops a **bust made of characters** out of the fog; it turns slowly and leans toward the cursor while the bio lines rise in, the award list scrambles in, and any hovered letter drops off the bottom of the screen and comes back.

## Variants
Flip between them with the floating switcher or `?v=original`, `?v=food`, `?v=fashion`.

| Variant | Concept | What changes |
| --- | --- | --- |
| Original (`?v=original`) | Mika Strand, interactive developer. A monogram condenses out of character noise, a bust follows the cursor, an idle page melts. | Rebuild of the reference. |
| Food (`?v=food`) | Patty Club, "Melt it". The point light is a heat lamp on a cord. Pull it over a photographed cheeseburger made of characters (four photographs wrapped round a solid give each character its weight and colour): where it lingers, the cheese sags, glows and runs down in columns. A dashed ring round the bottom bun shows how far it should go. Serve too early, unevenly, on time or too late; the burger is folded into greaseproof paper with the verdict and a price. | The melt is caused by heat and touches only the cheese. The user decides when it ends. |
| Fashion (`?v=fashion`) | Second Seam, "Knit from the chart". Every character is a stitch symbol on a square of wool, chosen, coloured and weighted by a photograph of an Aran jumper, so its cables stay readable. A jumper was left at row 31 of 72 against a linen cloth, two bamboo needles in it and its yarn running back to the ball; the rows still to come show faintly. Hold to knit the rest: the ball gets smaller. Leave it alone for 4 s and it unravels from the needle, any input catches it. Bound off, it turns to face you and the characters give way, row by row, to the photograph they were read from. Turn it and it is characters again. | The photographed fabric picks the symbol, its light picks weight and colour. The idle melt becomes unravelling, and the reward is the real thing. |

Keyboard: the lamp is a slider (left/right move it, up/down change its height). In the knitting variant hold Space or Enter on the button, or use the arrow keys anywhere (up/right knit a row, down/left undo one; once finished they turn the jumper). The wheel knits too. Focus moves to the verdict or the label at the end, and back to the controls on restart.

`prefers-reduced-motion`: nothing moves by itself. The lamp heats in doses, one per key press or stretch of drag; the knit button adds five rows per press; nothing unravels and the finished jumper turns only when you turn it. Every ending is reachable.

Files: `scenes.js` holds the two scenes (GLSL and atlas), `variants.js` the markup and stories, `variants.css` the pages. `index.html` loads its fonts from Google Fonts.

Pictures in `assets/`, all from photographs:
- `burger-layers.webp`: top bun, cheese, patty, bottom bun, one 640 x 160 strip each, edges bled outwards. The scene samples it for tone, the glyph pass for colour.
- `jumper-map.webp` (lossless, 240 x 272): red = thickness, green = stitch (`knit`, `purl`, `right`, `left` as 0, 60, 120, 180, read from the lie of the yarn), blue = the photograph's light with the cables lifted out of their ground.
- `jumper.webp` (the photograph the finished piece turns into, laid exactly over the characters) and `jumper-shadow.webp` (its blurred outline, the shadow on the cloth).
- `yarn-ball.webp`, `needle.webp`, `yarn.webp`: one photograph of a yarn ball with bamboo needles, taken apart: the ball, a needle, and a strand as a repeating tile that is laid along the working yarn on a small canvas.
- `backdrop.webp`: a photographed linen hanging, dyed clay.
- `lamp.webp`, `paper.webp`: the lamp and the greaseproof paper.

The scene waits for its picture to decode; if the picture or WebGL2 is missing the page says so. The original uses no pictures.

## How it works
All numbers come from the source bundle (`_nuxt/CqmcaeVK.js`: the ASCII effect and the scene class; `_nuxt/BC66KIH3.js`: loader, falling letters, scramble; `_nuxt/B3W-aES6.js`: hero and intro sections) and were checked on the live page at 1440×820 (root font-size 10.29 px = 100vw/140).

**Two passes, one fixed WebGL2 canvas**
1. **Scene pass** at `0.2×` the viewport (288 × 164 at 1440×820) into an RGBA8 texture. One fragment shader ray-casts the scene: camera fov 35° at the origin, white background.
   - *Noise plane* (z −15, 30 × 30 units): classic Perlin, `n = cnoise(uv·.1 + t·.5)·100`, alpha `cnoise(uv·.2 − t·.2)·n·5·.0025`, colour `clamp(n)`; `t += .005` per 60 fps tick. Only the dark lobes show, so they become the dotted `. , :` half-tone blobs at the page edges.
   - *Monogram plane* (z −3, `maskPx / 450` units, `/650` and scale .4 under 1024px): alpha-mapped, lit like `MeshStandardMaterial` white, metalness .8, roughness .5 (GGX, Smith-correlated visibility, Schlick), one point light (intensity 200, distance 100, **decay 10**) + ambient 1, output in sRGB. Ambient alone gives luma ≈ .28 → `▓`; the light's steep falloff paints the `▒`/`@0Lt` bands.
   - *Bust* (our SDF, ~0.95 units tall) at x −0.75, ray-marched (72 steps) inside a bounding sphere, same material with base .55 and a one-tap AO, then fog `smoothstep(3.5, 4, depth)` toward white.
2. **Glyph pass**: `cols × rows` instanced quads with no vertex buffers (cell from `gl_InstanceID`, corner from `gl_VertexID`). `cols = ceil(W·.2)`, `rows = ceil(ceil(H·.2)/2)` (288 × 82). The vertex shader `texelFetch`es scene row `2·row`, `idx = floor((1 − luma)·17)` into the ramp `" .,:;i1tL0@▒▓▓▓███"`, places the cell at `(−W/50 + 5.2·col, 10·row)` and draws a 12 × 16 quad with the pen at (1, 12) from a 10 px Andale Mono atlas. `idx 0` cells are pushed out of clip space.

**Cursor, click, scroll, idle** (all in the vertex shader, constants from the source)
- Eased mouse `+= (x − ex)/3.3` per tick; `amount = min(2.2, moved/10)` while the pointer is inside, followed at .35/tick.
- **Lens**: `R = 160 + 40·amount`; inside, `offset += d·(1 − |d|/R)²·40·(6.75/R)·amount` — zero under the cursor, peak near R/3.
- **Wake**: a point every 10 px of eased movement (up to 4 interpolated per tick, 23 kept + the head), life 650 ms with smoothstep fade, strength `min(1, amount)·.9`; per cell only the strongest blob counts: `R = mix(40, 90, s)`, push `48·(d/R)(1 − |d|/R)·f`; blank cells under it fade in a `;`.
- **Shockwave** (pointerdown; the loader fires one with power 2 at the centre): up to 4, radius `age·900` px, band ±60 px, weight `(1 − age/1.6)²·power`, push 14 px, and the glyph steps `round(5·w)` places up the ramp.
- **Scroll wobble**: `v = clamp(dy·.3, ±6)` followed at .15/tick, `x += sin(y·.02 + t·5)·v`.
- **Melt**: 4 s without input → `melt 0 → 1` over 8 s power2.in; each column drips `(.25 + .75h²)(.3 + y/H)·260·melt` px and sways 3 px; any input → back to 0 in .9 s back.out(2.5). After 2 s idle the canvas renders every other frame.

**Light**
- In the hero the light follows the cursor: target `(−1.2 + a·.5, −1.2 − s·.5, −1.5)` (`a, s` = cursor −.5….5), lerp `.03 + .2d`/tick; intensity target `200·(1 + min(1, amount)·.4 + 2.5d)`, lerp .08 up / .02 down.
- `d = √((scale − base)/(10 − base))` couples it to the intro zoom: while the plane is magnified the light sits at (.4, .4) and burns 3.5× brighter.

**Timeline**
- Loader: name / role / hint decode through `░▒▓█` (char window `[i/len·.6 + rand·.1, +.3]`, 1 / 1.1 / 1.1 s at .2 / .35 / .5 s); a 27-cell `█░` bar jumps in random 4–19 % steps (`steps(3)`, .04–.16 s, pauses 0–.18 s) from .3 s; when it is full, fonts are ready and the mask is drawn: wait .6 s, decode hint + bar out (.35 s, delay .25).
- Reveal: white squares on an 18 px grid (drawn at 6 px per cell, so they shrink in 3 px steps), `s = clamp((e − dist − rand·160)/220 + 1)`, front `e` at 900 px/s from the centre (1.34 s at 1440×820); loader labels vanish as the front passes them. At its start: zoom `10 → 1` over **6 s power3.out** + a power-2 shockwave.
- The title plane fades in (1 s power3.out) 1 s after mount, behind the loader.
- Scroll: the pills fade `1 − power1.out(scrollY/100vh)`; the plane fades out (1 s power3.out) past `scrollY > .7·vh` and back in above it. The bust shows while the bio top is above 50 % of the viewport and its bottom below 75 %: `z −4.4 → −3`, .9 s back.out(2) (it condenses out of the fog), hides with `→ −4.4` .4 s power1.out. It spins .005 rad/tick and leans `ry → a·.9`, `rx → s·.5` (lerp .08).
- Bio: lines (split by `offsetTop`) rise `translateY(100%) → 0`, opacity 0 → 1, .4 s power2.out, stagger .08 s at "top 80%". Awards scramble in over 1 s power2.in from `.,:;i1tL0@▒▓▓▓██`.
- Falling letters (pills, bio, awards): `pointerover` a letter → it falls `innerHeight − top + 80` px in `.7 + n/1600` s power2.in, x ±80, rotate ±260°; hidden 1.2–2.2 s; back from −24 px, .5 s back.out(2.5).

Measured here against the source at 1440×820: grid 288 × 82 (same), name pill right edge 363.1 px (363.1), role pill x 1076.9 (1076.9), both at y 396 (396), bar y 757.9 h 31.3 (757.9 / 31.3), bio column x 612 at page y 1435 (612 / 1435), awards x 966.9 (966.8), triggers: plane hides at 574 px, bust shows from 1025 px (source 574 / 1025).

## Using it in a project
1. Copy this folder.
2. Paste the original's markup from `variants.js` (`original.html`: canvas stage, loader, bar, hero, intro).
3. Load `motion.css` + `motion.js`, then mount:

```js
const af = AsciiForm.mount(document.querySelector(".af"), {
  monogram: "Ms",          // or mask: "assets/mark.png" (white shape on black)
});
af.ripple(x, y, 2);        // shockwave at a point
af.skipIntro();            // jump to the settled hero
af.state();                // scale, light, bust z, triggers… for verification
af.cells();                // { hist, grid }: the glyph grid as text, straight from the scene texture
af.destroy();
```

Markup hooks: `[data-af-canvas]`, `[data-af-loader]` (+ `-name`, `-role`, `-bar`, `-hint`, `-label`, `[data-af-reveal]`, `[data-af-decode]`), `[data-af-hero]`, `[data-af-title]` (fades on scroll), `[data-af-fall]` (letters fall on hover), `[data-af-intro]` (bust trigger), `[data-af-lines]` (paragraphs rise line by line, then fall on hover), `[data-af-scramble]`.

## Options
| Option | Default | Purpose |
| --- | --- | --- |
| `ramp` | `" .,:;i1tL0@▒▓▓▓███"` | Density ramp, light → dark (source charset 0) |
| `glyphFont` | `10px 'Andale Mono', …` | Atlas font |
| `sceneScale` | `0.2` | Scene texture scale = character columns per px |
| `charSpace` / `lineHeight` | `5.2` / `10` | Cell pitch in px |
| `cell` / `cellOrigin` | `[12,16]` / `[1,12]` | Glyph quad and pen position |
| `fov` | `35` | Camera vertical fov |
| `monogram` / `monogramFont` | `"Ms"` / Bodoni 72 → Didot → Georgia | Text drawn into the mask (first letter big, second tucked in) |
| `mask` / `maskSize` | `null` / `[1400,1213]` | Optional image mask (white on black) and the mask canvas size |
| `planeDiv` / `planeZ` | `450` / `-3` | Plane units per mask px and depth |
| `introScale` / `introDuration` | `10` / `6` | Zoom-in start scale and duration |
| `light` / `lightIntensity` | `[-1.2,-1.2,-1.5]` / `200` | Rest position and intensity of the point light |
| `figure` / `figureX` / `figureAlbedo` | `true` / `-0.75` / `0.55` | The bust, its x and base colour |
| `figureOnMobile` | `false` | The source drops the figure under 1024px |
| `intro` | `true` | Loader + reveal + zoom |
| `ink` | `null` | Glyph colour `[r,g,b]` (0–255); `null` follows `--af-ink` |
| `maxDpr` | `2` | Pixel-ratio cap |
| `rowStep` | `2` | Scene rows per character row (1 = square cells, one ray per cell) |
| `originX` | `null` | x of column 0 in px; `null` keeps the source's `-W * sceneScale / 10` |
| `lightDecay` | `10` | Falloff exponent of the point light |
| `rampSteps` | `null` | Density steps when the atlas holds more glyphs than the ramp uses |
| `drawGlyph` | `null` | `fn(ctx, i, w, h)` draws atlas cell `i` instead of `ramp[i]` |
| `scene` | `null` | Custom scene, see below |
| `onFrame` | `null` | `fn(dt, t, { melt, idle, x, y, amount })` before each frame; return `true` to force a render |

### Custom scenes
`scene: { glsl, glyph, uniforms, textures }` replaces the monogram, bust, noise and page-wide melt, and keeps the camera, material, ramp, lens, wake, shockwaves and wobble.

- `glsl` defines `vec4 scene(vec3 rd, vec2 px)`: the ray and the cell's position in CSS px. It returns `(paper, a, b, c)`, with `paper` 1 = empty cell and 0 = densest glyph, and three free channels (8 bits each). `shade(P, N, base)`, `cnoise`, `sdE`, `sdC`, `smin`, `smax` are available.
- `glyph` defines `void glyph(vec2 cell, vec2 pos, vec4 s, inout vec2 offset, inout float idx, inout float alpha, inout vec3 color)`. It runs per character in the vertex shader after the lens and shockwaves, and can move, swap, fade or tint it.
- `textures` (optional) is `{ uniformName: image }` with images that are already loaded. Declare `uniform sampler2D uniformName;` in either part; row 0 is the top of the picture.
- `uniforms()` returns `{ name: value }` each frame (float, vec2 to vec4, mat3, arrays); each value goes to whichever shader declares it. Do not reuse the engine's own uniform names (`uCell`, `uTime`, `uLight`…).

The handle then also has `setLight(x, y, z, i)`, `update(options)` (re-measures), `invalidate()`, `wake()` (counts as input), and `toWorld(px, py, z)` / `toScreen([x, y, z])` to keep DOM parts on the figure. `AsciiForm.pose(rx, ry, spin, face)` returns the rotation matrices `{ m, inv }`.

Theme: `--af-bg`, `--af-ink`, `--af-font`, `--af-mono`, `--af-u` (1 source rem).

## Notes / differences from the original
- **Own content only.** The "Ra" monogram image is replaced by a canvas-drawn `Ms` (system serif; set `mask` for a custom mark), the GLB portrait by an SDF bust (head, jaw, nose, ears, eye sockets, neck, shoulders on a cut plinth), and the name, bio and awards by neutral demo copy. The Remus typeface is replaced by Helvetica Neue / Arial.
- The bust's material is a guess (the GLB's own material is unknown): base colour .55 keeps it mostly `▓` with lit `▒ @ 0 L` patches like the reference.
- The source's three.js renderer is replaced by one ray-cast fragment shader, so the shading formulas are three.js's (GGX, decay attenuation, sRGB out) rewritten by hand; there may be small luminance differences on the `▒`/`▓` boundary.
- The initial cursor position is the viewport centre (the source picks a random point in 1200 × 800).
- Left out: the keyboard instrument (letters typed on the page spawn glyph sprites, static patterns and sounds), the charset switch per section, the magnet in the contact section, the 404 brick-breaker, device-tilt input on touch and all audio.
- Reduced motion: no loader, no zoom, no lens/wake/ripples/wobble/melt, no falling letters; the plane, bust and text jump to their states and the canvas only redraws when something changes.
