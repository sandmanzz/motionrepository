# Dither Trail

Hero hover from [Lama Lama](https://lamalama.com/) (custom WebGL2 composer on a fixed canvas), rebuilt as one WebGL2 program with no library. The hero image is the library photo `zoom-field/p05` (the original uses a looping macro video; a video URL works too).

## How it works
### 1. Velocity field (CPU)
- Size: `dpr·W/36 × dpr·H/36` cells (the original `CURSOR_SCALE_FACTOR = 36`), about 40 × 23 on a laptop.
- On every `mousemove` (window-level, like the original): `v += exp(−d²/r²) · (Δx, Δy) · 0.04`, where `r = 0.04` and `d` is measured in height units with x scaled by the aspect ratio. So fast moves leave stronger marks.
- Every frame: `v *= 1 − min(0.5, dt_ms / 250)`. At 60 fps that is ×0.933 per frame.
- The loop runs only until 1.5 s after the last move, then the field is cleared and rendering stops (for an image).
- The field is uploaded as an `RG32F` texture (LINEAR filtering when `OES_texture_float_linear` exists).

### 2. Shader (ported from the original)
- The screen is split into **16 px cells**, and each cell into **4 × 4 sub-blocks** of 4 px.
- `ll(cell, amount, full)` lights sub-blocks in a fixed order (the order that draws the "LL" logo). Block *k* turns on when `amount ≥ 1 − k/(7 + 9·full)`.
- **Cursor**: `ll(cell, |v|, 0)` uses up to 7 blocks, so a strong field gives a dense blob and a decaying field thins it into scattered pixels. Lit blocks are painted in the cursor colour (`#f9f4eb`) over the media.
- **Intro**: media opacity `1 − smoothstep(0, 1, 1 − p + 0.1·noise·(1 − p))`, run through `ll(…, 1)` with all 16 blocks, so the media dissolves in as dither. Underneath, the media is shown as a 7-level halftone (`ll(cell, luminance, 0)`) in the content colour. `p` runs 0 → 1 over 1.6 s (power1.inOut) after the image has loaded.
- The image is fitted with `cover` maths in the shader. `distort > 0` also pushes the media along the field (the original hero keeps it at 0).

## Usage
```html
<link rel="stylesheet" href="motion.css">
<section class="dt" data-motion>
  <img data-dt-media src="assets/hero.webp" alt="">   <!-- or <video data-dt-media src="…mp4" muted loop playsinline> -->
  <div class="dt-content">…headline, copy…</div>
</section>
<script src="motion.js"></script>
<script>const dt = DitherTrail.mount(document.querySelector("[data-motion]"));</script>
```

## Options
| Option | Default | Meaning |
| --- | --- | --- |
| `src` | `null` | Media URL; default is `[data-dt-media]` |
| `pixel` | `16` | Cell size (CSS px); sub-blocks are a quarter |
| `scale` | `36` | CSS px per velocity cell |
| `radius` / `strength` | `.04` / `.04` | Gaussian brush |
| `keepAlive` | `1500` | ms the loop runs after the last move |
| `bg` / `cursor` / `content` | `#1a1c1c` / `#f9f4eb` / `#f9f4eb` | Background, trail colour, halftone colour |
| `intro` / `introDelay` | `1.6` / `.2` | Dither reveal length and delay (s); `0` = none |
| `distort` | `0` | 0..1, how far the media is pushed by the field |
| `mode` | `"paint"` | `"reveal"`: the trail uncovers the media through a cover layer, with all 16 blocks per cell |
| `cover` | `null` | Reveal mode: URL of the cover image (default: the `bg` colour) |
| `persist` | `false` | `true`: the field never decays, so strokes add up (a scratch-off) |
| `touch` | `false` | `true`: also run on touch devices; `touchmove` draws the trail |

API: `poke(x, y, dx, dy)` injects a move (for demos and tests), `setIntro(p)`, `amountAt(x, y)` (|field| at a point), `coverage(threshold)` (share of cells at or above it), `clear(seconds)` (reveal mode: dissolve the rest of the cover with the intro dither), `destroy()`.

## Notes
- **Touch devices / no WebGL2**: plain image, no trail (the original also turns the cursor off on touch).
- `prefers-reduced-motion`: no intro and no trail.
- The content uses `mix-blend-mode: exclusion` like the original hero, so the text stays readable on any frame.
- What differs from the original: the field runs on the CPU (it is tiny) instead of an RG16F ping-pong framebuffer. The intro length (1.6 s) is estimated, because the original drives `u_nogrid_progress` from its page-load timeline.

## Concept variants
The demo carries the floating, draggable **variant switcher** (`switcher.js` / `switcher.css`, demo chrome only), or open `index.html?v=food` / `?v=fashion`. Each variant in `variants.js` (`{ id, label, concept, business, html, start(host) }`) brings its own markup and layout (`variants.css`) and mounts the same engine on it.

Rule: same silk, different garment. Every variant keeps the effect (a velocity field fed by the cursor, exp(−d²/r²)·Δ·.04, drawn as 16 px cells of 4 × 4 blocks that light in the fixed "LL" order; the noisy dither dissolve of the intro), but changes what the trail does, what it acts on and how it ends.

| | Original | Food — Patty Club "Rub the wax off" | Fashion — Second Seam "Peek at the mend" |
| --- | --- | --- | --- |
| The page is | a full-bleed studio hero | a **sheet of printed greaseproof paper** filling the right side of the screen, next to a headline and a progress meter | a **product page**: the jacket card on the left, details and a repair list on the right |
| The trail | paints off-white pixels over the photo | **uncovers** (`mode: "reveal"`): the wax paper (`cover`) gives way block by block to the secret burger underneath, and it **does not fade** (`persist`) | an **x-ray**: over the worn jacket (a hole, a torn pocket, a lost button, a frayed hem) it shows the same jacket after repair, and the peek **fades** like the original trail |
| Pictures | a photo | two photos of one size: `wax-paper.webp` and the Hot Honey Smash on deep red, `secret-burger.webp` | two photos in register: `jacket-before.webp` and `jacket-after.webp` (sashiko patch, pocket sewn back on, new brass button, bound hem) |
| Feedback | none | the meter reads `coverage(1)`: the share of cells fully uncovered | each repair has a hotspot; `amountAt()` > .6 there ticks it off the list |
| How it ends | it does not | at **45 %** `clear(1.2)` dissolves the rest of the paper with the intro dither and the club code CLUB-50 pops up | all **four repairs found** → the jacket stays mended and "Reserve it · £95" appears; "See it worn again" starts over |
| Touch | off | on (`touch: true`), scratch with a finger | on |

Reduced motion: the food card opens straight away with the code; the fashion page lists all four repairs. Engine options added for this (off by default, so the original is unchanged): `mode`, `cover`, `persist`, `touch`, plus `amountAt`, `coverage`, `clear`.
