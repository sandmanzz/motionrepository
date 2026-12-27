# Iso Studio

Hero and stats section from [BREYDAQS](https://www.breydaqs.com/), rewritten without libraries (the original uses Next.js + GSAP + three.js).

## Hero
1. **Melting word swap** (`data-morph="A|B|C"`):
   - Two text layers are stacked. The outgoing layer gets `blur(8/t − 8 px)` and `opacity t^0.4`, the incoming layer the inverse.
   - Both are wrapped in an SVG `feColorMatrix` filter with the alpha row `0 0 0 255 −140`. The blurred alpha is multiplied by 255 and then reduced by 140, so blurry edges turn into sharp edges that "merge". The letters look like they melt from one word into the next.
   - Each word holds for 2.4 s, the morph takes 1.1 s. With `data-fit`, the container width follows along (smoothstep).
   - Two morphs can be paired (leading word + verb) using the same sequence.
2. **ASCII rays** (`.iso-rays`):
   - A grid of `.:-=+*#` characters inside a circle.
   - Cell intensity = proximity to 4 rotating lines (with a slight wave), fading toward the edge.
   - Base rotation 0.12 rad/s, plus scroll speed (lerped). Rendering is capped at 30 fps.
3. **ASCII cursor trail** (`.iso-trail`):
   - A "heat" grid the size of the hero. Cursor movement is interpolated and adds heat with a (1 − d)² falloff.
   - Heat decays at 1.2/s, and the character is chosen from the heat level.
   - The canvas uses `mix-blend-difference`. The trail does not appear over links/buttons, and only on devices with hover.
4. **Intro**: headline words rise from a mask (`translateY(175%)`, 1.2 s expo, stagger 0.04), the side text fades up, case cards slide in from the left.
5. **Media** parallax −15% along its path. Case cards shift on hover and their thumbnails go from gray to color.

## Stats section
1. **Paragraph lights up word by word**: every word is wrapped in a span. Opacity rises from 0.2 to 1 with stagger 0.1, while the column top moves from 85% to 15% of the screen.
2. **Active stat**: the section progress (sticky, 250svh tall) is split evenly across the number of stats. The visible stat advances only **one step** at a time, at most once every 1.4 s (except jumps to the ends), so the illustration animation has time to finish.
3. **Isometric wireframe illustrations** (Canvas 2D):
   - Orthographic camera projection from (20, 20, 20): `x′ = (x − z)/√2`, `y′ = (−x + 2y − z)/√6`, depth `(x + y + z)/√3`.
   - **Hidden lines**: each box draws the 3 faces facing the camera (top, +x, +z). Faces are filled with the background color and then stroked, from farthest to nearest. This is equivalent to the original trick (depth-only mesh with `polygonOffset` under `EdgesGeometry`).
   - Pose 0..1 is lerped with `damp(λ = 4)`. When active the figure "builds up" (pose → 1), when inactive it collapses to 0. The canvas is redrawn only when the pose changes.
   - Figure size is computed from the union of the pose 0 and pose 1 bounds (×1.08), so the figure is never clipped.

4. **From drawing to photo** (`scrub: true`, used by all three versions):
   - The active stat follows the scroll instead of a timer: each stat owns an equal part of the sticky track.
   - First 26% of its part: the wireframe builds up (pose 0 → 1). From 20% to 56%: a thin line climbs through the panel and leaves the photo (`[data-stat-photo]`, `clip-path`), while the drawing is clipped away above it.
   - With `<div class="iso-photo iso-plate" data-stat-plate><img></div>` instead of the canvas there is no drawing at all: a toned print of the same photo comes together out of 4 × 3 squares (pose 0 → 1), then the line climbs and leaves the real colours. Food and Fashion use this.
   - Without a photo element, faces of `box()` can carry pictures (`faces: { top, front, right }`): they are printed on the isometric faces with an affine transform and fade in on the same scroll distance. The Original uses this.

| Scene | Content | Pose |
| --- | --- | --- |
| `0` | 4 boxes 4.6×h×4.6 (h 5 / 3.2 / 3.8 / 2.4), 3-line label on top | Height 0.06 → 1, in turn |
| `1` | 6 panels 6 × (1 + n·0.93) × 0.22 | Spread backward, height 0.3 → 1 in turn |
| `2` | 7 plates 6.2×0.45×6.2, the top one with 3 circles | Spacing 0.12 → 0.62, top plate lifted by 1.2 |

## Usage
```html
<link rel="stylesheet" href="motion.css">
<svg style="position:absolute;width:0;height:0"><filter id="iso-threshold"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 255 -140"/></filter></svg>
<!-- hero & stats markup: see index.html -->
<script src="motion.js"></script>
<script>IsoStudio.mount(document.querySelector("[data-motion]"));</script>
```
- `data-iso-hero` and `data-iso-stats` can be used separately.
- `IsoStudio.isoFigure(canvas, sceneIndex)` can be used on its own: `.size()`, `.play(true/false)`.
- Line color = the canvas `color`, face fill color = `--iso-fill`.
- Options: `scrub` (default `false`, see "From drawing to photo"), `ramp` (ASCII characters light → dense, default `".:-=+*#"`) and `scenes` (array of scene builders replacing the three built-in ones; `data-scene` indexes it).
- Photo reveal markup: `.iso-fig > canvas + .iso-photo[data-stat-photo] + .iso-scan[data-stat-scan]` inside each `.iso-stat`.
- Scene primitives: `IsoStudio.box(cx, by, cz, w, h, d, extras)`, `IsoStudio.cyl(cx, by, cz, r, h, extras)`, `IsoStudio.dome(cx, by, cz, r, h, extras)`. Cylinders and domes are drawn as a filled convex hull plus the visible top ellipse, so hidden lines still disappear. `extras: [{ type: "line", pts: [[x, y, z], …] }]` draws local polylines on top. Set `b.order = 10` on a part resting on another so it is painted after it (default 0).

## Notes
- The hero and card photos reuse photos from the library. The demo copy is in English.
- Without hover (touch), the ASCII trail is disabled.
- `prefers-reduced-motion`: morph and rays stay still, illustrations go straight to the final pose, no transitions.

## Concept variants
Switch with the floating switcher, or open `index.html?v=food` / `?v=fashion`. Each variant is a `<template data-variant>` (its own copy and order of words), a body class in `variants.css` that re-lays the hero and the stats, and data in `variants.js` (ASCII ramps); the photos and their toned prints are in the template. The engine maths is unchanged.

Same silk, different garment: melting word swaps, ASCII rays and trail, stats whose picture comes together and then resolves. What the page *is* changes.

| | Original | Food: kitchen display | Fashion: tailor's ledger |
| --- | --- | --- | --- |
| The hero is | a studio homepage | a dark **kitchen display** with the burger in the heat | a **ruled ledger page** with a margin line |
| The melting words mean | brand claims ("Brands that don't look...") | the **live order status**: "0412 is *grilling, smashing, cheesing, bagging, ready*" | a **repair entry**: "Nº 214: *trench, denim, knit...*, *darned, patched, let out...* by hand" |
| The ASCII rays become | a decoration left of the text | the heat behind the burger | the pins around a real pincushion |
| Side column | intro + CTA | the KDS header, the order, "Bump order", griddle temperature | margin note, "Add an entry", page number |
| Media | photo + two case cards | the burger; the cards are the next tickets | the mending photo with the cards on it |
| Stats | text left, figure right; project photos on the faces of boxes, plates and panels | **mirrored**, no line drawings: the burger, griddle and pass as a **heat camera** sees them, put together from squares, then a hot line leaves the real colours | **mirrored**, no line drawings: the folded stack, rail and workroom as **cyanotype prints**, put together from squares, then developed into full colour |
| Last screen | the desk photo, "Book a call" | the cook handing over the burger | the finished trench on the ledger page |

Notes:
- The toned prints (`assets/heat-*`, `assets/blue-*`) are baked from the photos by `_raw/cutouts/build/iso-prints.py`, so print and photo match pixel for pixel.
- Instrument Serif has hairlines that the melting filter (`alpha × 255 − 140`) would cut, so the Fashion theme uses a softer threshold filter, `#iso-threshold-soft` (`alpha × 60 − 22`).
- The demo waits for the variant's fonts before mounting, because the morph widths and the ray grid measure the font.
