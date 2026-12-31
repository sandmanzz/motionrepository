# Pixel Seam

The crumbling section edges of [Niice](https://niice.nl/). Ours is Loose Brick, a renovation studio.

## How it works

- **A seam** is a small canvas standing on the edge of a section. Cells are filled with a chance that drops with every row up and grows as the seam rises. Each cell compares it with its own fixed random number, so they switch one at a time and never flicker.
- **Half-tone cells** are the ones that are almost on: a 6 × 6 checkerboard.
- **A photo section** crumbles into its own colours: the photo is shrunk to one pixel per cell and read back.
- **Opening.** The first photo starts as that mosaic and clears from the middle.
- **Bars** over the list leave in whole cells with a ragged end, by turns to the right and to the left.
- Nothing runs between scroll events.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `PixelSeam.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `columns`, `columnsNarrow` | `48`, `18` | Cells across the page |
| `rows` | `4` | Height of a seam in cells |
| `restless` | `.3` | Share of cells that change their mind while scrolling |
| `intro` | `1100` | ms for the opening photo |

Returns `{ measure(), destroy() }`. In the markup: `data-px-seam`, `data-px-mosaic`, `data-px-type`, `data-px-bars` with `data-color`, `data-px-count`.

**Reduced motion.** Seams keep one fixed shape; the bars are gone, text and numbers are in place.

**Different from the original.** Seams in the colours of the photo and the opening mosaic are ours.

## Assets

Three photos. All pictures are our own, reused from the library. Nothing was generated for this motion.
