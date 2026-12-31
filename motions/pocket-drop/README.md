# Pocket Drop

The falling tiles of [Butter](https://www.butter.video/). Ours is Two Nights, a packing list for a weekend.

## How it works

- **Two places per tile.** The gap in the sentence and the slot in the tray are both measured in page coordinates. Scroll moves a tile from one to the other.
- **The fall** mixes a smooth and an accelerating curve, adds a sideways swing and a tumble that returns to zero, and ends with a squash.
- **The start is worked backwards** from the tray, so the last tile always lands in view, whatever the screen height.
- **The sentence reads without the pictures**, for screen readers and for the moment after they have left.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `PocketDrop.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `items` | `[]` | `[{ name, src, tile: [light, dark], fit, kg }]` |
| `start`, `span`, `gap` | `.1`, `.62`, `.05` | Earliest start, length of a fall, delay per tile, in stage heights |
| `swing` | `.16` | Sideways swing |
| `turns` | `[-1, 1, …]` | Which way each one tumbles |
| `smooth`, `onLand` | `9`, `null` | Scroll lerp rate, `(count)` |

Returns `{ landed, measure(), destroy() }`.

**Reduced motion.** Tiles jump from the sentence to the tray; no colouring-in of the text.

**Different from the original.** The original tray is a video timeline. Counting and weighing are ours.

## Assets

Six cut-outs, 460 px. All pictures are our own, reused from the library. Nothing was generated for this motion.
