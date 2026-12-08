# Spiral Index

Home reel from [Depo Luxe](https://depoluxe.xyz/) (custom virtual scroller + canvas 2D over a blurred video "visor"), rebuilt without libraries. Projects and photos are our own (library images).

## How it works
**At rest** the section shows one project full-bleed, with its counter, client, italic title and director centred.

**The first wheel tick** opens the index ("focus on"):
- the text fades out (.2 s)
- the background (`.si-bg`, the current photo) blurs to 100px and scales ×2, which turns it into a soft colour field
- the canvas staircase slides in from the bottom-left: x −W → 0 over 1 s and y H → 0 over .8 s, expo.out

**The staircase** (ported from the original `_drawSquare`):
- `c` = scroll position in items (one item = one viewport height), `e = c − i` for item i.
- `S = max(.3·W, .35·H)` is the largest square; `r = S · 0.5^|e|`, so every step is half the size of the previous one.
- `e ≤ 0` (upcoming): `x = 2(S − r)`, `y = H − r`. They line up along the bottom edge, shrinking to the right.
- `e > 0` (passed): `x = 0`, `y = H − 2S + r`. They stack up the left edge, shrinking upwards.
- The playing item (`−1 ≤ e < 0`) stretches its width back to the left edge. The one just passed (`0 ≤ e ≤ 1`) stretches its height down to meet the next step. Together they fill the corner without gaps.
- Each square gets a label `COUNTER   CLIENT` to its right, in EB Garamond.
- Only `e` in `[−4, 5]` is drawn.

**Scrolling**: wheel × .5 (the original uses .5 on Mac and 1 on Windows) moves a target, and the position follows at .08 per 60 Hz frame. The reel loops.

**400 ms without input** closes the index ("focus off"): after .2 s the staircase leaves (x → −W in .5 s, y → H in .4 s, ease-in), the background sharpens, the text returns, and the reel snaps to the nearest project.

## Usage
```html
<link rel="stylesheet" href="motion.css">
<section class="si" data-motion tabindex="0">
  <div class="si-bg" data-si-bg></div>
  <canvas class="si-canvas" data-si-canvas></canvas>
  <div class="si-text" data-si-text><div>
    <p><small data-si-counter></small><span data-si-client></span></p>
    <h2 data-si-title></h2>
    <p data-si-director></p>
  </div></div>
</section>
<script src="motion.js"></script>
<script>
  SpiralIndex.mount(document.querySelector("[data-motion]"), {
    items: [{ src: "a.webp", counter: "I", client: "Client", title: "Film title", director: "Name" }, …]
  });
</script>
```

## Options
| Option | Default | Meaning |
| --- | --- | --- |
| `items` | `[]` | `{ src, counter, client, title, director }` |
| `wheel` | `.5` | Wheel multiplier |
| `easing` | `.08` | Follow factor per 60 Hz frame |
| `idle` | `400` | ms without input before the index closes |
| `range` | `[-4, 5]` | Which `e` values are drawn |
| `font` / `fontSize` / `labelGap` | `"EB Garamond"` / `16` / `24` | Labels |

API: `goto(i)`, `index`, `seek(c, open)` (testing), `destroy()`. Keyboard: ↑ ↓ / PageUp PageDown. Touch: drag.

## Notes
- The original draws each project's *video* into the canvas and plays the one under the cursor. Here the items are photos; `drawImage` takes a `<video>` the same way if you want motion.
- The section captures the wheel (`frame: "viewport"` in the registry), so give it the full screen.
- `prefers-reduced-motion`: the index never opens; scrolling just changes the project.
