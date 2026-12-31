# Tape Seam

The rings and tape of [Sweet Tape](https://sweet-tape.com/). Ours is Paste Up, a poster weekend on eleven walls.

## How it works

- **One path, three uses.** The same curve is the tape, the line the type stands on and the edge of the next section, so the joint between two sections is a wave too.
- **Paper under tape.** When the next section has a paper photo as its background, the same photo is used as an SVG pattern, laid so that both meet without a step.
- **Rings** are circles clipped from below the page. The page itself is the last one: a radial mask that opens in the stack.
- **Letters** come up from the line with a small overshoot and stay a little crooked.
- **Posters** hang from one strip of tape and swing flat as they enter (`rotateX` around the top edge).

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `TapeSeam.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `rings` | six colours | Colours of the opening, outside in |
| `load`, `logo`, `sweep` | `true`, `620`, `900` | Opening on or off, ms for the name, ms per ring |
| `tape`, `wave` | `.135`, `.085` | Width of the tape, height of the wave, in page widths |
| `run`, `drift` | `.55`, `26` | Type speed by scroll, px per second by itself |
| `tilt` | `5` | How far letters lean, in degrees |

Returns `{ measure(), destroy() }`. In the markup: `data-ts-seam` with `data-text`, `data-color`, `data-back`, `data-ink`, `data-flip`, `data-paper`, `data-paper-size`; `data-ts-pop`; `data-ts-poster`.

**Reduced motion.** No opening; the tape and its type stand still, posters and letters are in place.

**Different from the original.** The second strip behind the tape and the falling posters are ours.

## Assets

Six photos and a sheet of brown paper, mirrored so that it tiles. All pictures are our own, reused from the library. Nothing was generated for this motion.
