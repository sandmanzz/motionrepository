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

API: `poke(x, y, dx, dy)` injects a move (for demos and tests), `setIntro(p)`, `destroy()`.

## Notes
- **Touch devices / no WebGL2**: plain image, no trail (the original also turns the cursor off on touch).
- `prefers-reduced-motion`: no intro and no trail.
- The content uses `mix-blend-mode: exclusion` like the original hero, so the text stays readable on any frame.
- What differs from the original: the field runs on the CPU (it is tiny) instead of an RG16F ping-pong framebuffer. The intro length (1.6 s) is estimated, because the original drives `u_nogrid_progress` from its page-load timeline.
