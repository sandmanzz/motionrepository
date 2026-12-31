# Sign Field

The field of [booleanSequence](https://booleansequence.niceunderground.xyz/): a screen filled with two signs that flows, flips under the pointer and changes its mood. Our content is Either Or, a festival about hard choices.

## How it works

- **The field.** 3D noise decides each cell: above .5 it shows the first sign on a filled tile, below it the second one on an empty tile. Each mode has its own noise scale (.0065, .016, .0024), so one drifts in islands and another flickers.
- **Flips.** On top of the noise a cell is turned over when the pointer is within 3.6 cells, when a click wave (.9 px/ms, 2200 ms, six at most) passes, and once while a new mode sweeps across in 1150 ms.
- **Cost.** The canvas keeps its picture; only cells whose state changed are drawn again.
- **Intro.** The counter runs to 72 in 1.1 s, then to 100 in .7 s. The field starts 150 times too large and settles in 1.8 s with an expo ease-out. The title scrambles through the two signs into its letters.
- **Scroll.** The cells grow to 4.2 times their size, then open one after another onto a photo.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `SignField.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `modes` | one `+ -` mode | `[{ signs, ink, ground, scale }]` |
| `cell` | `0` | Cell size in px; 0 picks 22, 28 or 32 |
| `length`, `zoom` | `1.7`, `3.2` | Scroll length in stage heights, growth of the cells |
| `speed` | `.6` | Noise time per second |
| `lens` | `3.6` | Cells flipped around the pointer |
| `sweep` | `1150` | ms for a mode change |
| `autoplay` | `9000` | ms between modes until someone picks one; 0 is off |
| `intro`, `font` | `true`, JetBrains Mono | Opening sequence, sign font |

Returns `{ mode, setMode(i), ripple(x, y), measure(), destroy() }`.

**Reduced motion.** The field stands still, no intro and no autoplay. Modes still switch.

**Different from the original.** The photo behind the cells, the programme below and the Pause button are ours.

## Assets

`crowd.webp`: festival crowd from `_raw/c2-lenses/installation.png`. All pictures are our own, reused from the library. Nothing was generated for this motion.
