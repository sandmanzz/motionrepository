# Flight Path

"Quality that travels with you" section from [CRAV Burgers](https://www.cravburgers.shop/) (Next.js + GSAP ScrollTrigger + MotionPathPlugin + InertiaPlugin), rebuilt without libraries. The theme is now a coffee roaster, the plane is our own SVG sticker, and the photos are library images.

## How it works
- **Route**: one SVG path (the original, viewBox 1728 × 2176) drawn dashed (`42 42`, width 10, `#f4a804` at 50 %). It uses `preserveAspectRatio="xMidYMid meet"` inside a box 163vw tall, so at 1440px it is 1440 × 1813 px, centred with ≈ 267px above and below.
- **Scroll mapping** (measured on the live site at 1440 × 820):
  - `p = (scrollY − (T − 0.10·H)) / (0.85·H)`, where T and H are the top and height of the track. This is ScrollTrigger `start: "-10% top"`, `end: "75% top"`.
  - `p` is followed with an exponential lerp, τ 0.33 s, which matches the feel of `scrub: 1`.
- **Plane**:
  - centre = `path.getPointAtLength(p·L)`, mapped with the SVG's meet scale and offset
  - rotation = tangent angle (from the points 1 unit before and after) + 90°, because the sticker's nose points up. The original PNG points down, so it uses `autoRotate: −90`.
  - ease `none`, so the speed follows the scroll exactly, which is why it feels so calm.
  - Checked: at p = 1 the plane centre is at (1607, 1963) relative to the track, the same as the original.
- **Postcards**: five cards at the original positions (right 5vw / top 50vw, left 35vw / 64vw, right 20vw / 80vw, left 15vw / 105vw, right 14vw / 130vw) with thresholds `.14 .28 .5 .68 .91`.
  - Forward past a threshold: opacity 0 → 1, scale .8 → 1.08, rotate random ±15° → random ±5°, .45 s `back.out(2.2)`.
  - Back past it: .28 s `back.in(1.2)` to opacity 0, scale .8.
- **Throw**: the last `mousemove` delta on a card becomes a velocity on `mouseleave` (30·Δ px/s, plus rotation). A damped spring (k 70, c 11) brings it back. This replaces GSAP's InertiaPlugin (`resistance 140`, `end 0`).

## Usage
```html
<link rel="stylesheet" href="motion.css">
<section class="fp" data-motion>
  <div class="fp-plane" data-fp-plane><svg>…nose up…</svg></div>
  <div class="fp-track" data-fp-track>
    <svg class="fp-route" data-fp-route viewBox="0 0 1728 2176" preserveAspectRatio="xMidYMid meet"><path d="…"/></svg>
    <div class="fp-copy">…</div>
    <div class="fp-card fp-card--r" data-fp-card style="right:5vw;top:50vw"><p class="fp-label">Oslo”</p><div class="fp-photo"><img src="…"></div></div>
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

Theme: `--fp-bg`, `--fp-route`, `--fp-dark`, `--fp-red`, `--fp-display`, `--fp-label`. API: `seek(p)`, `progress`, `destroy()`.

## Notes
- `prefers-reduced-motion`: no smoothing, no pops (cards appear in place), no throw.
- Under 767px the track becomes taller (260vw) and the sizes grow. The original shows a different, vertical layout on mobile.
- Fonts: Mouse Memoirs and Modak are the same Google fonts the original uses for body text and labels; the big heading uses Mouse Memoirs instead of their custom font.

## Concept variants
The demo carries the floating, draggable **variant switcher** (`switcher.js` / `switcher.css`, demo chrome only), or open `index.html?v=food` / `?v=fashion`. Each variant in `variants.js` (`{ id, label, concept, business, html, start(host) }`) brings its own markup and layout (`variants.css`) and mounts the same engine on it.

Rule: same silk, different garment. Every variant keeps the effect (an object rides an SVG path by scroll with its nose on the tangent, items pop with back.out(2.2) as it passes and can be flicked), but changes the map, the rider, the meaning of the stops and the ending.

| | Original | Food — Patty Club "Your order is moving" | Fashion — Second Seam "Follow the seam" |
| --- | --- | --- | --- |
| The page is | a big headline with a looping dashed route | a **top-down neighbourhood map** (blocks, park, kitchen, house) in SVG, 1200 × 2000, max 1100px wide | a **shirt sewing pattern** on dotted pattern paper: front, sleeve and collar pieces, grain lines, notches |
| The rider | a sticker plane | a **scooter** seen from above (`autoRotate 90`) on right-angled streets (polyline with rounded corners) | a **needle** drawn tip-down (`autoRotate −90`) along the seam lines |
| Behind the rider | nothing | the road **turns solid red** (`onProgress` → `strokeDashoffset = L·(1 − p)`) | a **running stitch is laid**: a dashed thread masked by a growing white stroke (`onProgress`) |
| The stops | city postcards with photos | **order-status bubbles** with times (smashed, boxed, picked up, the park) | **tailor's notes** pinned on (shoulder, side seam, hem, sleeve, cuff) |
| How it ends | the last postcard | "At your door. Ding dong!" by the house; a **fixed ETA chip** counts 17 → 0 min and leaves | the **woven label** is stitched on: "Second Seam, re-made 12.2026, owner no. 2" |

Stops are placed from path points: each card sits at a point (in % of the viewBox, the track has the viewBox's aspect) and its threshold is the nearest path fraction − .015, so it pops just before the rider arrives. Both concepts use `start −.25`, `end .8`. Engine option added for this (off by default, so the original is unchanged): `onProgress`.
