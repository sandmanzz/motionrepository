# Flight Path

"Quality that travels with you" section from [CRAV Burgers](https://www.cravburgers.shop/) (Next.js + GSAP ScrollTrigger + MotionPathPlugin + InertiaPlugin), rebuilt without libraries. The theme is now a coffee roaster, the plane and the pouches are product photos, and the postcards are library images. Nothing that stands for a real thing is drawn in code.

## How it works
- **Route**: one SVG path (the original, viewBox 1728 × 2176) drawn as a fine cream dashed line that fades in below the headline. It is 100vw wide and centred in a track 163vw tall, so on desktop it has the original's geometry. It uses `preserveAspectRatio="none"`, so phones can stretch it to 300vw tall; the engine scales x and y separately and turns the plane along the stretched line. Any other `preserveAspectRatio` is read as "meet".
- **Scroll mapping** (measured on the live site at 1440 × 820):
  - `p = (scrollY − (T − 0.10·H)) / (0.85·H)`, where T and H are the top and height of the track. This is ScrollTrigger `start: "-10% top"`, `end: "75% top"`.
  - `p` is followed with an exponential lerp, τ 0.33 s, which matches the feel of `scrub: 1`.
- **Plane**:
  - centre = `path.getPointAtLength(p·L)`, mapped with the SVG's scale and offset
  - rotation = tangent angle (from the points 1 unit before and after) + 90°, because the plane's nose points up in its photo. The original PNG points down, so it uses `autoRotate: −90`.
  - ease `none`, so the speed follows the scroll exactly, which is why it feels so calm.
  - `plane-top-shadow.webp` is a second picture under the plane: it turns with it, but `onProgress` keeps it falling to the lower right.
  - Checked: at p = 1 the plane centre is at (1607, 1963) relative to the track, the same as the original.
- **Postcards**: five cream-bordered prints near the original positions (right 5vw / top 52vw, left 35vw / 64vw, right 20vw / 84vw, left 13vw / 104vw, right 14vw / 127vw; phones have their own) with thresholds `.14 .28 .5 .68 .91`.
  - Forward past a threshold: opacity 0 → 1, scale .8 → 1.08, rotate random ±15° → random ±5°, .45 s `back.out(2.2)`.
  - Back past it: .28 s `back.in(1.2)` to opacity 0, scale .8.
- **Throw**: the last `mousemove` delta on a card becomes a velocity on `mouseleave` (30·Δ px/s, plus rotation). A damped spring (k 70, c 11) brings it back. This replaces GSAP's InertiaPlugin (`resistance 140`, `end 0`).

## Usage
```html
<link rel="stylesheet" href="motion.css">
<section class="fp" data-motion>
  <div class="fp-plane" data-fp-plane><img class="fp-shadow" src="…"><img class="fp-rider" src="…nose up…"></div>
  <div class="fp-track" data-fp-track>
    <svg class="fp-route" data-fp-route viewBox="0 0 1728 2176" preserveAspectRatio="none"><path d="…"/></svg>
    <div class="fp-copy">…</div>
    <div class="fp-card fp-postcard fp-postcard--oslo" data-fp-card><div class="fp-photo"><img src="…"></div><p class="fp-label">Oslo<small>59.9° N</small></p></div>
    …
  </div>
</section>
<script src="motion.js"></script>
<script>const fp = FlightPath.mount(document.querySelector("[data-motion]"));</script>
```

## Options
| Option | Default | Meaning |
| --- | --- | --- |
| `start` / `end` | `-.10` / `.75` | Fractions of the track height that meet the top of the viewport |
| `smooth` | `.33` | s, scroll smoothing |
| `autoRotate` | `90` | deg added to the tangent (use −90 for a plane image pointing down) |
| `thresholds` | `[.14,.28,.5,.68,.91]` | Progress at which each card pops |
| `throwX` / `throwRot` | `30` / `2` | Throw strength |
| `onProgress` | `null` | `function (p, x, y, angle)`, called every time the rider is placed; `x`/`y` in route (viewBox) units |

Theme: `--fp-bg`, `--fp-ink`, `--fp-paper`, `--fp-display`, `--fp-label`. API: `seek(p)`, `progress`, `destroy()`.

## Notes
- `prefers-reduced-motion`: no smoothing, no pops (cards appear in place), no throw.
- Under 767px the Original's track is 362vw tall with a stretched route. The two concepts keep the aspect of their route and give the cards their own places (`phone: [x, y]` in route units).
- Fonts (Google): Fraunces and IBM Plex Mono for the coffee page, Archivo Black and Space Mono for Patty Club, Instrument Serif and IBM Plex Mono for Second Seam.
- The demo starts when pictures and fonts are in (2.5 s limit). The first screen is part of the ride: `range()` picks `start` so the rider already stands a little way along the route at scroll 0, and an `end` the page can reach in any window.

## Concept variants
The demo carries the floating, draggable **variant switcher** (`switcher.js` / `switcher.css`, demo chrome only), or open `index.html?v=food` / `?v=fashion`. Each variant in `variants.js` (`{ id, label, concept, business, html, start(host) }`) brings its own markup and layout (`variants.css`) and mounts the same engine on it.

Rule: same silk, different garment. Every variant keeps the effect (an object rides an SVG path by scroll with its nose on the tangent, items pop with back.out(2.2) as it passes and can be flicked), but changes the map, the rider, the meaning of the stops and the ending.

| | Original | Food — Patty Club "Your order is moving" | Fashion — Second Seam "Follow the seam" |
| --- | --- | --- | --- |
| The page is | a sheet of crumpled **brown coffee paper** with a big headline and two pouches | an **aerial photo of a neighbourhood at dusk**, route 1200 × 2000, max 1100px wide | a **charcoal wool table** with the pieces of a shirt cut from a photo of raw linen, a tartan collar, shears, spool, tape and buttons |
| The rider | a plane (photo, `autoRotate 90`) | a **scooter** photographed from above, about four cars long so it stays readable; it follows the lane lines of the photo and the **footpath through its park**, with a soft headlight | a **needle** (photo, tip down, `autoRotate −90`); its tip is the centre of the element, so the tip rides the seam |
| Behind the rider | nothing | the road **lights up red**: seven stacked strokes (shade, four washes of light, line, hot centre) share one `strokeDashoffset = L·(1 − p)`; no filter, so it stays cheap | a **running stitch is laid**: a dashed thread masked by a growing white stroke (`onProgress`) |
| The stops | city postcards | **order-status cards**: a photo, a time and a line (grill, box, pass, park, door) | **tailor's notes** held by a button (shoulder, side seam, hem, sleeve, cuff) |
| How it ends | three pouches and "In your cup by the weekend" | from the red roof of the kitchen to "At your door. Ding dong!" by the yellow roof; a **fixed ETA chip** takes over from the headline, counts 17 → 0 min and leaves | the **linen label** is stitched on, then the finished shirt on its hanger with "Reserve it · £38" |

Stops are placed from path points: each card sits at a point (in % of the viewBox, the track has the viewBox's aspect) and its threshold is the nearest path fraction − .015, so it pops just before the rider arrives.

**Phones (Food):** the track is 172vw wide, so the streets stay readable. A camera follows the scooter: `pan(x)` in `startFood` slides the whole section sideways and slides the two text blocks back. The ETA chip sits outside the section because a transformed parent would catch its `position: fixed`.

What stays drawn: the dashed route, the road line, the pencil line and the thread (they are lines and they are the motion), the cards and the ETA chip.

## Pictures
`tools/` builds everything in `assets/` except the five city photos:

| Tool | Makes |
| --- | --- |
| `objects.py` | cut-outs with a contact shadow (light from the upper left), the riders and their cast shadows, the five stop photos |
| `coffee.mjs` | `ground.webp`: crumpled paper quilted from the kraft paper in our food photos |
| `city.py` | `city.webp`: the aerial photo `_raw/cutouts/lib/city.webp`, stretched to the route's units (x −600…1800, y −620…2280), graded to a low evening sun, with its fades to the page colour baked in. `FOOD_D` in `variants.js` was read off this photo |
| `city.mjs` | the computed paper model the photo was generated from (kept as the source of its street grid; writes `_raw/flight-path/city-model.webp`, nothing on the page uses it) |
| `cloth.mjs` | `wool.webp`, `cloth-*.webp` and `label.webp`: the front, the sleeve and the label are cut from one photo of raw linen (`linen-panel.webp`, folds softened), the collar from tartan, 22 units outside the seam in `SEAM_PIECES` with worn edges and a soft shadow |

`objects.py` and `coffee.mjs` read some older pictures from git commit 4a10acc. `raster.mjs` holds the shared pixel helpers.
