# Zoom Field

Homepage of [Powerhouse Company](https://www.powerhouse-company.com/): all projects float on a single 3D plane. **Scroll / pinch = zoom**, **drag = pan**, **hover = project label**, click without dragging = open project.
The original uses three.js; this version uses CSS 3D with no dependencies, with numbers copied from its code.

## How it works
1. **Space.** Perspective camera, fov 35°, at a distance of 13 units. In CSS: `perspective = (H/2) / tan(17.5°)`, and `1 unit = perspective / 13` px. Elements at `translateZ(z·unit)` scale exactly as in three.js.
2. **Spiral layout.** `columns = √(n·aspect)` (rounded to odd/even like the original). Index 0 is at the center, then it spirals outward ring by ring. Each column is a vertically centered masonry. Tile height: square 1, portrait 1.5, landscape 0.8 × width.
3. **Size.** Tile width = 23.26% of screen width at rest (42% on mobile), gap = ¼ tile.
4. **Zoom.** `diff.z += 0.02 × deltaY`, clamped to −10…+5. The plane moves, not the camera: z +5 means distance 8 (×1.63), −10 means distance 23 (×0.57).
5. **Pan.** `diff.x += dx/64`, `diff.y −= dy/64` (touch /32).
   - **Limit** = plane width − visible width at the current depth.
   - Past half the limit → pulled back with lerp 0.06 after release. Hard limit at ±(b/2 + 2).
6. **Fluid feel.** Each tile chases its target with lerp 0.05 (z: 0.085). Half of the tiles read the value 1 frame later (queue of 1 or 2), so the plane moves in layers instead of rigidly.
7. **Alive.**
   - The whole plane drifts ±2 units (0.0015/frame, random direction) and stops on hover/drag.
   - The camera follows the cursor ±1/3.5 unit (lerp 0.08).
8. **Hover.** Tile `scale 1.02`, the photo inside zooms 1/0.98, and a black label follows the cursor.
9. **Intro.**
   - The camera moves from z 20 to 13 over 9.5 s.
   - Each tile flies in from z −32 (outQuart) with a random delay of 0.75–2 s, and opacity follows over 1–2 s.
   - While opacity < 0.3, tiles are black-and-white.
   - The wordmark enters from z −50 and its letters appear one by one (+0.1 s).

## Usage
```html
<link rel="stylesheet" href="motion.css">
<div id="field"></div>
<script src="motion.js"></script>
<script>
  const field = ZoomField.mount(document.getElementById("field"), {
    items: [{ src: "a.webp", title: "Project A", orientation: "landscape", href: "/a" } /* … */],
    word: "STUDIO",
    onOpen: (item) => location.href = item.href
  });
  field.zoomTo(3);   // programmatic zoom (field.z reads the target)
  field.destroy();
</script>
```

## Options
| Option | Default | Meaning |
| --- | --- | --- |
| `items` | `[]` | `{ src, title, orientation: square/portrait/landscape, href }` |
| `tile` / `tileMobile` | `0.2326` / `0.42` | Tile width relative to screen width |
| `gapRatio` | `0.25` | Gap relative to tile width |
| `minZ` / `maxZ` | `-10` / `5` | Zoom limits |
| `wheel` | `0.02` | Zoom units per deltaY |
| `drag` | `1/64` | Pan units per px |
| `follow` / `followZ` | `0.05` / `0.085` | Tile inertia |
| `intro` | `true` | Opening animation |
| `wander` | `true` | Slow drift |
| `word` | `"STOCKMOTION"` | Giant wordmark in the center (±2.26× screen width) |
| `wordZ` | `0` | Depth of the wordmark against the tiles in units; below 0 it lies behind them |
| `crisp` | `false` | The root gets the class `is-deep` while tiles change depth, so CSS can drop `will-change` at rest and the browser redraws type and photos sharp at the new size |
| `onOpen` | `null` | Click on a tile without dragging |
| `render` | `null` | `function (item, el, i)` fills the tile yourself instead of an `<img>`; its first child gets the hover zoom |
| `onZoom` | `null` | `function (z)` when the zoom target changes (`minZ … maxZ`, 0 = rest) |

Tema: `--zf-bg`, `--zf-ink`, `--zf-font`, `--zf-logo-font`.

## Notes
- Needs about 40 items so the plane is larger than the screen at maximum zoom-out. The demo uses 20 library photos, repeated.
- Wheel events inside the plane call `preventDefault`, so this motion is meant to be full screen (a page without scrolling).
- `prefers-reduced-motion`: no intro and no drift. Zoom and pan still work.

## Concept variants
The demo carries the floating, draggable **variant switcher** (`switcher.js` / `switcher.css`, demo chrome only), or open `index.html?v=food` / `?v=fashion`. Each variant in `variants.js` (`{ id, label, concept, business, html, start(host) }`) brings its own markup and layout (`variants.css`) and mounts the same engine on it.

Rule: same silk, different garment. Every variant keeps the effect (a spiral from the centre in masonry columns floating in CSS 3D, wheel/pinch zoom, drag pan, tiles chasing their target with lerp .05 and a 1–2 frame lag, the intro fly-in from z −32, a giant wordmark on z = 0, a label that follows the cursor), but changes what a tile is, what zooming and clicking mean, and how it ends.

| | Original | Food — Patty Club "Order from the wall" | Fashion — Second Seam "The archive by colour" |
| --- | --- | --- | --- |
| A tile is | a project photo | a **printed menu card** (`render`) with a product photo: square burgers, tall shakes, wide sides, little dips, each with its name and price, 40 different pictures; the kinds and the card stocks are interleaved so neighbours differ | a **rescued garment**, photographed (coats, dresses, trousers, shirts, knits, folded pieces, a bag) |
| Order of the spiral | the project list | the menu | **sorted by hue**, so the spiral from the centre runs through the colour wheel |
| Zoom means | get closer | get closer | a **loupe** with three levels (`onZoom`): far out each garment is only a **swatch of its own cloth** (a palette), at rest the **garment**, close in its **hang tag** (fibre, year, owners, the repair, the price) |
| Click means | open the project | **add to bag**: a ×n mark pops onto the card and the bag in the masthead counts items and total | nothing; hover tells the garment's history |
| Wordmark | STOCKMOTION | PATTY CLUB, tone on tone behind the cards | SECOND SEAM, italic serif, tone on tone behind the garments |
| How it ends | it does not | "Checkout · $total" in the masthead | a scale in the masthead shows where the loupe is: palette, garment, tag |

Assets: `p*` the 20 library photos of the original (p07 is the lens pavilion); `f-*` the 40 menu photos; `g-*` the 40 garments and `w-*` a square of cloth from each. 24 garments are shown in their own colour, 16 are neutral pieces dyed in the picture (the shading of the cloth is kept, the colour multiplied over it). Shadows are baked into the cut-outs, so nothing on the plane uses a CSS filter. The concepts mount when the photos are decoded (5 s limit).

Engine options added for this (off by default, so the original is unchanged): `render`, `onZoom`, `wordZ`, `crisp`, plus the `z` getter. With `onOpen`, a tap on a touch screen opens the tile under the finger.
