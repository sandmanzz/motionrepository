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
| `labelColor` | `"#fff"` | Label colour |
| `label` | `null` | `function (item, i)` → label text (`""` = none); default `COUNTER   CLIENT` |
| `paint` | `null` | `function (ctx, item, i, x, y, w, h, e)` draws a square instead of the photo (items may then have no `src`) |
| `onActive` | `null` | `function (i, item)` when the playing item changes |
| `loop` | `true` | `false`: the reel stops at the first and last item instead of wrapping |

API: `goto(i)`, `index`, `redraw()`, `seek(c, open)` (testing), `destroy()`. Keyboard: ↑ ↓ / PageUp PageDown. Touch: drag.

## Notes
- The original draws each project's *video* into the canvas and plays the one under the cursor. Here the items are photos; `drawImage` takes a `<video>` the same way if you want motion.
- The section captures the wheel (`frame: "viewport"` in the registry), so give it the full screen.
- `prefers-reduced-motion`: the index never opens; scrolling just changes the project.

## Concept variants
The demo carries the floating, draggable **variant switcher** (`switcher.js` / `switcher.css`, demo chrome only), or open `index.html?v=food` / `?v=fashion`. Each variant in `variants.js` (`{ id, label, concept, business, html, start(host) }`) brings its own markup and layout (`variants.css`) and mounts the same engine on it.

Rule: same silk, different garment. Every variant keeps the effect (wheel ×.5 eased .08/frame, the halving staircase S·0.5^|e| sliding in on expo.out 1 s / .8 s, the visor blurring to 100px ×2, 400 ms idle → slide away and snap), but changes what a step is, what the visor shows and how the reel ends.

| | Original | Food — Patty Club "Build the Double" | Fashion — Second Seam "One coat, five lives" |
| --- | --- | --- | --- |
| A step is | a project (film still) | one **layer of a burger** (bun, sauce, patty, cheese, patty, cheese, pickles, onion, bun) | one **chapter in the life of one coat** (bought, patched, resold and taken up, re-dyed, re-made, next owner) |
| The staircase shows | photos | **ingredient close-ups**: photo cut-outs on cream, red and gold tiles (`paint`), passed layers climbing the left edge | **the coat as it was** at each chapter: five photos of one coat (elbow patches, shorter sleeves, rust dye and new buttons, contrast seams) |
| The visor (at rest) is | the current photo full-bleed | **the burger itself** on a mustard counter: built layers closed into one burger, the next ones waiting in the air above it. When the index closes the layers drop to the current one (back.out, .55 s + .09 s per layer); scrolling blurs it into a warm field | a **garment passport**: the coat on the left half, crossfading in place when the index closes, the stamped entry (year, owner, city, what was done) on a ruled page on the right |
| Scrolling means | browse | add (or take off) layers | travel through time |
| How it ends | it loops | no loop (`loop: false`): the top bun goes on, "The Double, built. Order it · $12" | no loop: the last entry is "Next · owner 4, you?" with the coat only pressed into the paper and a Reserve button |

Engine options added for this (off by default, so the original is unchanged): `paint`, `label`, `labelColor`, `onActive`, `loop`, plus `redraw()`. The visor canvas is sized from `offsetWidth/Height` because the visor is scaled ×2 while open.

Pictures: `layer-*.webp` are side-view photos made to be stacked (sizes and overlaps in `PICS` / `LAYERS`, in bun widths). `coat-*.webp` share one 560 × 720 frame and are registered by collar, buttons and hem, so any two can be crossfaded; `coat-next.webp` is the shade and light of the last coat only. The demo shows a version once its photos (`photos`) are decoded, 1.5 s at most.
