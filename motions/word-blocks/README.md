# Word Blocks

Source: [Santalarch](https://santalarch.com/#philosophy), home page "Philosophy" section (Nuxt + three.js + GSAP ScrollTrigger + Lenis; scene class `CubesScene` in the `tSDBQG7q.js` chunk, constants in `C6dM6Xbh.js`).

One big word sits in a dark field. As you scroll, see-through wireframe cubes appear around it with words lying on their front faces (and smaller words on their left faces). The cube layers then slide down one slot at a time like a conveyor, so the field keeps changing shape, and finally the filler layers fade while the rest close up into a stepped pyramid as the camera swings over the top. Light comets run along cube edges now and then, and along the face under the pointer.

## How it works (from the source bundle, checked at 1440×820)

**Scroll mapping.** The section is `(5.25 + 0.95 + tail) × 100lvh` tall with a sticky 100lvh stage. The timeline starts when the section top reaches 5% of the viewport (ScrollTrigger `start: "top 5%"`, `end: "bottom bottom"`), so **1 timeline unit = 100vh of scroll**. The source's full timeline is 19.75 units (`--height: 2070lvh` measured on the live page = 19.75 + 0.95); this motion is its first 5.25 units.

**Scene (world units, cube = 1).**
- Group offset `(0, −2, 0.25)`. 11 layers `C = −4…6` at `y = C`, `z = −(.25·min(E,1) + .5·min(max(E−1,0),1) + max(E−2,0))` with `E = |C|`.
- Layer shapes (columns × cubes per column): C −4: 5×5, −3: 3×3, −2: 1×1, −1…4: 11×3 ("filler"), 5: 9×9, 6: 7×7. 363 cubes.
- Column `w` sits at `x = w`, `z = −Σ_{d=1..|w|} .25·min(⌈d/2⌉, 4)` (a staircase), cube `D` at `z = −D`.
- Layer opacity A: 1 for C ≥ 0, `.2 / .12 / .1` for C = −1/−2/−3, 0 for −4.
- Per cube: a box drawn as 1px edges (opacity `.2·A`, plus a top-face diagonal `x + z = 0`), four `#111` face fills at `.7 / .4 / .2 / .6 · A` (front, left, right, top; no top on layer 0), a front word (em = .175, tracking −0.05em) at `z = .501` and a side word on the left face rotated +90° about Y.
- Word order: counter `R = (4 + layerIndex)·5 + column·2`, +1 per cube; front word `words[R mod n]`, side word `sideWords[(R mod n + 2w) mod 3]`.

**Timeline** (eases: source CustomEases `Out = cubic-bezier(.25,1,.5,1)`, `In = cubic-bezier(.5,0,.75,0)`; positions linear):
| Units | What |
| --- | --- |
| 0 → .25 | Intro words 2 and 3 fade in (Out). |
| .2 → .7 / .25 → .75 | The three intro words slide from a stacked "headline" layout (each scaled so it shows at `introSize` px: `S = px · 2·dist/8 / (.175·H)`, line offsets `(.154·(1−i) + .02)·S`, x offsets `0, .29S, −.088S`) onto their faces / shrink to scale 1 (linear). |
| .25 → .75 | Every layer's words fade to A (In), edges and faces fade to their base opacity (Out). |
| .75 → 2.25 | 3 conveyor cycles of .5: layer `a` moves to slot `(a − k) mod 11` and takes that slot's opacity (In); the layer that wraps to the top slot jumps there instantly. |
| 2.25 → 5.25 | Filler layers fade out completely (Out, 3 units). The other five layers (now 9×9, 7×7, 5×5, 3×3, 1 at y 2…6) lose their top diagonals (Out) and their column staircase (z → 0, In) → a centred stepped pyramid. |
| .25 → 5.25 | Camera, linear phase v: `x = 6.25·sin(πv)`, `y = 25v`, `z = 1.75 + 6.25·cos(πv)` (a semicircle from (0,0,8) to (0,25,−4.5)), target `(0, 4v, −4.5v)`, up lerps (0,1,0) → (0,0,1); zoom 1 → .6 with `fov = 2·atan(1/(zoom·dist))`. |

**Pointer.** Tilt (≥ 1024px): yaw `−x·6°` about world Y and pitch `−y·3°` about the camera's X, around the target; follows the pointer with `1 − e^(−4·dt)`; fades out (.7 s power2.out) once the camera arc is done.

**Comets.** A quad on the face (offset .502). Perimeter coordinate 0–4; head = `time · 2.4` edges/s, tail `exp(−behind · 3.2)` + spark; core 0.5–1.6 px, glow `exp(−px/3.5)`. Ambient: one every 350–1100 ms (max 4), life 1.4–2.4 s, envelope smoothstep over the first 30% / last 40%, random start edge and direction, on a +z / +y / ±x face that faces the camera. Hover (≥ 1024px): ray–box test against visible cubes, looping comet on the hit face, fades in .9 s / out 1.1 s (power2.inOut), the old face fades out as a ghost.

**Snap.** After scrolling stops for 500 ms inside the section, the page eases (1.8 s, Lenis expo-out) to a timeline label within half a viewport: units .1 ("first-part") and 5.25 ("second-part").

**Rendering.** WebGL2, no libraries. Each frame builds ~4k instanced quads (center, u, v, mode, rgba, extra) for edge boxes, face fills, words and comets, sorts them back to front (box faces share one key, like one mesh in three.js), and draws them in one `drawArraysInstanced` with alpha blending and no depth test. Words come from a canvas atlas (200px glyphs, mipmapped, anisotropic). Measured JS cost per frame at 1440×820: median 0.7 ms, p95 3.7 ms.

**Verification** (1440×820, pointer centred, same timeline unit on both pages). Word centres in px, original / rebuild, at t = .75: top row 774,144 / 776,139 and 1163,157 / 1163,148; lower row 319,547 / 322,542 and 1094,625 / 1093,614. Final pyramid grid (t = 5.25) line positions differ by ≤ 9px. Section height 2070lvh in the source = 19.75 timeline units, matching the bundle's tween durations.

## Variants

`index.html` flips between three concepts with the floating switcher (`?v=<id>`). They share the blocks, the words on their faces, the edge comets and the sorted renderer; the object, the layout, the interaction and the ending differ.

| Variant | Form | What changes |
| --- | --- | --- |
| Original | + Studio, scroll story | As described above, driven by `WordBlocks.mount`. |
| Food (`?v=food`) | Patty Club, "Feed the office". The cubes are kraft takeaway boxes on a round walnut board, with a printed name label on the front, the name and a round dish sticker on the lid and the dish on the sides. A "How many mouths?" slider (4 to 120) drops them in, bottom layer first, while the camera climbs from the front to nearly overhead. Dish counts, price and the ride (scooter, cargo bike, three cargo bikes) follow. Point at a box to see whose it is, drag to turn the table. Ordering closes the gaps, runs comets round the steps and prints a delivery slip. | A configurator on one screen, no scroll. The pyramid is the order itself and the slider is the timeline. Solid boxes with a depth buffer. |
| Fashion (`?v=fashion`) | Second Seam, "The stockroom lift". The cubes are oak cubbies on a paternoster loop, each with a photographed garment on a hanger and its card in a brass holder on the shelf edge: 18 shelves (6 kinds × 3 decades) × 5 sizes. A call panel asks for a piece; the loop runs the short way round, the cubby lights up on its way, stops in front, its neighbours go dark, the camera moves in and the glass door swings open on the piece, its story and its price. Reserve it, or send it back up. | The conveyor is the interaction. Layers travel a closed loop and one block opens. Reserved cubbies keep their tag. |

How the food tower grows without moving a box: every full pyramid (4, 20, 56, 120 boxes) is the previous one plus a skin, one wider ring on the floor and each old ring repeated one step higher. Seat order is skin by skin, bottom up, fronts first (`SEATS` in `variants.js`). `tier(n)` turns the count into 0–3 and drives pitch, yaw and distance.

How the lift runs: shelf *r* sits `wrap(r − pos)` shelves along a loop of two straight runs and two half turns (`rail(shelves)`). Distance on the loop is counted in cubbies (`max(|dy| / height, |dz| / depth)`), not in metres, so neighbours spread out where they pass each other diagonally and never cut into one another. `wrap` picks the short way. Speed is `min(6, √(2·5·distance))` shelves/s, reached at 9 shelves/s².

Keyboard: the food slider takes arrows, Page Up/Down, Home and End, plus − / + buttons; previous / next buttons walk through the boxes that can be seen. The lift uses native radio buttons and a submit button. Focus moves to the slip or the piece, and back to the controls afterwards. Dragging the lift and clicking a cubby are pointer shortcuts for the same form.

`prefers-reduced-motion`: boxes appear in place, the camera cuts, the lift jumps straight to the shelf and does not drift, no comets. Both endings work. Without WebGL2 the forms, the slip and the piece still work, only the 3D is missing.

## Usage

```html
<link rel="stylesheet" href="motion.css">
<section class="wb" data-motion>
  <div class="wb-stage">
    <canvas class="wb-canvas" aria-hidden="true"></canvas>
    <p class="wb-sr">Your sentence for screen readers.</p>
  </div>
</section>
<script src="motion.js"></script>
<script>
  const blocks = WordBlocks.mount(document.querySelector("[data-motion]"), {
    words: ["Motion", "Guides", "Attention", "Frames", "Space", "Shapes"],
    sideWords: ["Look", "Walk", "Pause"]
  });
  // blocks.seek(2.25); blocks.progress(); blocks.refresh(); blocks.destroy();
</script>
```

## Options

| Option | Default | Meaning |
| --- | --- | --- |
| `words` | 6 demo words | Front-face words, read as a loop; the first three are the intro headline |
| `sideWords` | `["Look", "Walk", "Pause"]` | Left-face words (3 in the source) |
| `font` | Helvetica Neue stack | Font family for the word atlas (the source uses Helvetica) |
| `introSize` | `null` | Start size of the first word in px; `null` = 6.8vw (98px at 1440, the source h2) or 10vw under 1024px |
| `startOffset` | `0.05` | Timeline starts when the section top is at this fraction of the viewport |
| `tail` | `0.6` | Extra viewport heights that hold the finished pyramid |
| `smooth` | `0.1` | Scroll lerp per 16.7 ms (Lenis stand-in); 1 = none |
| `tilt` / `hover` / `comets` / `snap` | `true` | Pointer tilt, hover comet, ambient comets, label snapping |

API: `seek(t)` jumps to timeline unit t (0–5.25) without snapping, `progress()` returns 0–1, `duration` = 5.25, `refresh()` re-measures, `destroy()` removes listeners, the observer, the rAF loop and the GL objects.

CSS tokens: `--wb-bg`, `--wb-ink` (words), `--wb-line` (edges, comets), `--wb-face` (face fill).

### `WordBlocks.scene(root, options)`

Added for the variants: the same renderer without the scroll story. You own the block positions and the camera; it draws, picks, tilts and runs the comets. `root` needs a `.wb-canvas`. Returns `null` without WebGL2.

```js
const blocks = [{ c: [0, 0, 0], alpha: 1, swing: 0,
  fill: [[.9, .7, .4, 1], null, null, null, null, null],               // front, left, right, top, back, bottom
  marks: [{ face: 0, id: "name", size: .25, fit: .8, color: [0, 0, 0] }] }];
const scene = WordBlocks.scene(root, {
  blocks, solid: true, atlas: { name: { text: "Maya" } },
  onFrame(dt) { scene.look([0, 1, 6], [0, 0, 0], .22); return false; } // true = keep running
});
```

| Option | Default | Meaning |
| --- | --- | --- |
| `blocks` / `decals` | `[]` | Live arrays. Their length is fixed at mount; hide a block with `alpha: 0`. Decals are pictures drawn under the blocks (table, shadows) |
| `atlas` | `{}` | id → `{ text, px, weight, font, tracking, base }` or `{ draw(ctx, w, h), w, h }` |
| `size` | `[1, 1, 1]` | Block width, height, depth |
| `solid` | `false` | Opaque blocks with a depth buffer instead of see-through ones |
| `open` | `false` | With `solid`: you can look into the blocks. Faces turned away show their `inner` marks |
| `near` / `far` | `.5` / `200` | Clip planes. Keep `near` large for `solid` |
| `step` | `.002` | How far each mark lies above the one before it, in world units. Use less (`.0004`) when a block carries many marks; a mark with `flush: true` ignores it and lies exactly on its face |
| `edge` / `edgeWidth` / `edgeColor` | `.2` / `.5` / black | Edge opacity, device px on each side of the edge, colour |
| `comets` / `cometColor` / `cometHot` | `false` / white / white | Ambient comets, their colour and head colour |
| `hover` / `tilt` | `true` / `[6, 3]` | Comet on the face under the mouse; pointer tilt in degrees |
| `onFrame(dt, now)` / `onResize(w, h)` / `onHover(i)` | `null` | Move blocks here and return `true` while something moves; measure here; hovered block or −1 |

Block extras: `swing` turns the front face on its left edge (marks with `door: true` go with it), `tint` (0–1) darkens the whole block, and a mark's negative `lift` puts it inside the block. With `open`, a mark's `inner` colour shows it on the inside of its face and `outer: false` hides it from outside. API: `look(pos, target, tanHalfFov, shift, up)`, `project(point)`, `pick(event)`, `comet(i, normal, delay, life)`, `hold(i, normal)`, `refresh()`, `touch()`, `destroy()`. `destroy()` also gives the WebGL context back, so use a new canvas to mount again. `WordBlocks.rgb("#hex")` returns a colour array.

## Notes / differences from the original

- Brand copy replaced: the source words ("Perception", "Defines", "Experience", "Refines", "Architecture", "Shapes" / "Feel", "Touch", "Hear") became neutral demo words.
- Only the first two parts of the source timeline are rebuilt (cubes forming, conveyor, pyramid). The third part, where the camera drops into one cube that plays a WebCodecs video sequence and an editorial grid with photos, is left out: it needs the brand's video and photos and is a different motion.
- The source hands the first word over from the hero tagline (a clip-plane reveal letter by letter with hand-tuned letter positions). Here the three intro words start as a stacked headline at `introSize` and use whole-word quads.
- Words are a canvas atlas instead of troika SDF text: slightly softer when the intro word is very large. Text anchoring uses Helvetica's metrics (middle = baseline + .27em); measured word centres sit 5–11px higher than the source.
- Lenis (`duration 1.8`, `wheelMultiplier .65`) is replaced by a scroll lerp; native wheel distance is not reduced, so the scene runs about 1.5× faster per wheel notch than on the source.
- No depth buffer: the source lets text write depth; here everything is painter-sorted, which matches the look but can differ where two words intersect.
- Under 1024px: no tilt or hover (as in the source), intro offsets switch to the source's mobile values; the camera keeps the same vertical framing, so narrow screens see less width.
- `prefers-reduced-motion`: no scroll smoothing, no tilt, no comets, no snapping; the scroll timeline itself stays (it is the content).
- No WebGL2: `.wb--nogl` shows the screen-reader sentence as a plain headline.

## Assets

All in `assets/`; the original uses none. `prepare()` loads them before the variant starts.

- `kraft-front|side|lid.webp`: the faces of a photographed kraft burger box, straightened with a perspective transform: its folds, its cut edges, the tuck tab and the shadow under the lid are in the photo.
- `board.webp`, `board-rim.webp`: one photo of a round walnut board. The top ellipse is laid back to a circle; the rim is unrolled into a strip that stands round it in 72 slices (half of them mirrored, so it closes). That is why it fits at every camera angle and turns with the table.
- `cubby-*.webp`: one photo of an oak cubby taken apart into back, left, right, top, floor and front frame, each straightened, so the depth, the shade and the light inside are the photo's own. `cubby-side.webp` is its back panel without the shade, used outside. `cubby-label.webp` is a brass label holder cut from a photographed chest, made wider in the middle.
- `cargo-bike.webp`, `scooter-side.webp`, `hanger.webp`, `g-*.webp` (18 garments): cut-out photos. Names, stories and repairs in `SHELVES` describe what the photo shows.
- Made in code: the print on the labels and stickers (with the fibres of the kraft photo over it), contact shadows, the shadow a higher box throws on the lid beside it, and each garment's shadow on the back panel (its own outline, blurred).
