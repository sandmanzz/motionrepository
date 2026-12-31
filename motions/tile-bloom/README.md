# Tile Bloom

The loader and mosaic of [Loopsii](https://loopsii.com/). There the tiles are flat colours; ours are photographed cloth. Our content is Offcut, a shop for leftover fabric.

## How it works

- **One rectangle.** The guide lines, corner dots, labels and the clip of the mosaic all hang on the same `x, y, w, h`. It starts as a small square round the logo, stretches into the frame of the mosaic in .95 s and widens to the whole page as you scroll. The loader never hands over to another element.
- **Order.** Count (1.5 s, or as long as the pictures take), stretch, the panel lifts in .85 s, then the tiles scale up with a small overshoot. Each one waits 52 ms per tile of distance from the middle, plus a little chance.
- **Tiles** are made from a seed: another number gives another pattern. Eight in eighteen are squares, the rest circles, arches, leaves, quarters, diamonds, triangles and scoops, cut with `border-radius`, `clip-path` and `mask`.
- **Scroll.** The rows drift sideways, each at its own speed. The button drops out of its cell, rolls down the page at 60% of the screen height and takes the place of the o in the last line. On short pages it speeds up so that it always arrives.
- **The headline** changes its second line every 2.6 s.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `TileBloom.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `tiles` | `[]` | Square picture URLs; list one twice to see it more |
| `words`, `wordMs` | `[]`, `2600` | Endings of the headline, ms each |
| `columns`, `rows` | `11`, `3` | Tiles in the frame; narrow screens use 5 × 4 |
| `seed` | `23` | Another number, another pattern |
| `drift` | `[-.34, .26, -.18, .3]` | Sideways px per scrolled px, per row |
| `lock` | `true` | No scrolling while the loader runs |

Returns `{ replay(), measure(), destroy() }`.

**Reduced motion.** The loader is short, tiles are simply there, nothing drifts and the headline stays.

**Different from the original.** The button landing in the last line is ours; in the original the round logo stays beside the text.

## Assets

Twelve cloth details (320 px) and `button.webp`, cropped from library photos. All pictures are our own, reused from the library. Nothing was generated for this motion.
