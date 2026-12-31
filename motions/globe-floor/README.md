# Globe Floor

The floor of [Griflan Labs](https://labs.griflan.com/): a wire globe that grows until you stand on it. Our content is Commonplace, an image library.

## How it works

- **One shader.** Each pixel is a point on a ball seen from far away: `x, y = (pixel − centre) / radius`, `z = √(1 − x² − y²)`. The ball is tipped back, and longitude and latitude give a cell address (.108 × .088 rad).
- **Everything reads that address**: the thin coloured lines, the pictures and the hit test. Moving the floor adds an offset, so it never ends.
- **Growing.** The small globe turns for 900 ms. In 2300 ms its radius goes from .115 to about 1.02 stage widths, its centre sinks far below the screen and the tip goes from .24 to .63 rad.
- **Pictures** lie in sets of 3 × 2 with two empty rows and one empty column between them. They come from one atlas, unpacked into a texture array so mipmaps do not bleed.
- **Hands.** A drag keeps the grabbed cell under the pointer and lets go with inertia. The wheel and arrow keys roll the floor, a click brings a set to the middle.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `GlobeFloor.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `atlas`, `cols`, `rows` | `""`, `6`, `4` | One image with all pictures; every row of six is one set |
| `sets` | `[]` | Name of each row, shown on hover |
| `drift` | `.22` | Cells per second at rest |
| `hold`, `growMs` | `900`, `2300` | ms of the small globe, ms of growing |
| `wheel` | `true` | The wheel moves the floor instead of the page |
| `onPick` | `null` | `({ index, name })` |

Returns `{ grow, moveTo(x, y), destroy() }`.

**Reduced motion.** Starts fully grown and does not drift.

**Different from the original.** Ours adds keyboard control, set names and a flat photo grid when WebGL2 is missing.

## Assets

`atlas.webp`: 24 photos of 384 × 288. All pictures are our own, reused from the library. Nothing was generated for this motion.
