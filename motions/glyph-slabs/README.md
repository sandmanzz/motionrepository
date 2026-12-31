# Glyph Slabs

The opening of [CRL](https://crl-2026.webflow.io/): a small mark that loads, tumbles and turns into walls. Our content is HUT, an architecture studio that builds under trees.

## How it works

- **Two places per letter.** In the row it is upright and .12 stage heights tall. In the stack it is turned a quarter and stretched to the stage. The intro moves between them.
- **Timing.** The letters fill from left to right in 1500 ms, move together in 1 s, then fly to the stack in 1.5 s, 50 ms apart. Both moves use an expo ease in and out.
- **Walls.** Scroll moves the stack, 1.25 stage heights per letter. The photo is drawn first and the letter path over it, so the house shows wherever the letter is open.
- **Text.** Each letter has a room with a name, two facts and two notes. Their lines roll in when the letter takes over.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `GlyphSlabs.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `rooms` | `[]` | `[{ path, photo }]`; the path is drawn in a 100 × 100 box |
| `row`, `spread` | `.12`, `5.5` | Letter height in the row, gap in letter widths |
| `travel`, `gap` | `1.25`, `.02` | Scroll per letter, space between walls, in stage heights |
| `fill` | `1500` | ms for the letters to fill |
| `smooth`, `onUpdate` | `8`, `null` | Scroll lerp rate, progress callback |

Returns `{ progress, measure(), destroy() }`.

**Reduced motion.** Starts at the walls, without the tumble and without smoothing.

**Different from the original.** The original shows flat walls and white text in difference mode. Ours opens onto photos, so every line of text sits on its own small slab to stay readable.

## Assets

`house`, `workshop`, `plot` (.webp). All pictures are our own, reused from the library. Nothing was generated for this motion.
