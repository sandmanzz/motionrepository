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

Theme: `--fp-bg`, `--fp-route`, `--fp-dark`, `--fp-red`, `--fp-display`, `--fp-label`. API: `seek(p)`, `progress`, `destroy()`.

## Notes
- `prefers-reduced-motion`: no smoothing, no pops (cards appear in place), no throw.
- Under 767px the track becomes taller (260vw) and the sizes grow. The original shows a different, vertical layout on mobile.
- Fonts: Mouse Memoirs and Modak are the same Google fonts the original uses for body text and labels; the big heading uses Mouse Memoirs instead of their custom font.
