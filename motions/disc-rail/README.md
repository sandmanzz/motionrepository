# Disc Rail

The rail of discs from Ravi Klaassens' tribute to [A24](https://a24.raviklaassens.com/). Ours is Low Tide, a label for records made in odd places.

## How it works

- **The rail** is a straight line in space. Disc number `u` (0 is the chosen one) stands at `u · (dx, dy, dz)`, and the perspective of the parent makes it grow towards the right. All discs share one tilt; only the printed face turns.
- **Dwell.** Scroll is bent by a curve that is flat around every whole number, so each disc rests for a moment and the page scrolls freely.
- **The pen** is two SVG paths: an ellipse with a little noise in its radius. They draw with `stroke-dashoffset` only while a disc is at rest, and lift off as soon as you move.
- **The disc** is DOM: photo, title and curved small print in one SVG, a clear hub, a rim, a soft-light sheen and a thin rainbow.
- **Text** rolls inside masks, line by line, 45 ms apart.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `DiscRail.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `items` | `[]` | `[{ title, src, font, weight, size, y, ink, rows: [[label, value]], notes: [text, text] }]` |
| `travel` | `.85` | Scroll per disc in stage heights |
| `dwell` | `.4` | Share of it in which the disc stands still |
| `spin` | `95` | Degrees a disc turns from one place to the next |
| `intro`, `smooth`, `onChange` | `true`, `7`, `null` | Opening, scroll lerp rate, `(index)` |

Returns `{ index, progress, go(i), measure(), destroy() }`. Also exported: `DiscRail.scribble`.

**Reduced motion.** No intro and no spin; discs change place at once and the pen is simply there.

**Different from the original.** The order of the facts, the sheen on the discs and clicking a disc to go there are ours.

## Assets

Seven photos, 820 × 820. All pictures are our own, reused from the library. Nothing was generated for this motion.
