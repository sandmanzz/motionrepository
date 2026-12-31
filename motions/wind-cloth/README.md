# Wind Cloth

The drifting leaves of [Lettra](https://lettra.dev), each with type on it. Ours is Line Dry, a laundry at 1,900 metres, so the leaves became sheets, blankets and a good dress.

## How it works

- **No simulation.** The cloth is a fixed grid pushed about by four waves that run away from the wind. It costs almost nothing and runs backwards with the scroll.
- **Real light.** The vertex shader evaluates the same function at two neighbouring points and crosses the differences: the true direction of the surface. Sun, sky, sheen for satin and glow through the back come from it. The weave adds a small bump from the brightness of the fabric photo.
- **Printed, not pasted.** Type is mixed into the fabric before lighting and keeps some of the weave. Light type gets a soft dark halo, very busy weaves get a sewn-on label.
- **The washing line.** With `pin` at 1 the waves grow from nothing at the top edge, so the cloth hangs.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `WindCloth.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `cloths` | `[]` | `[{ text, ink, src, scale, gloss, label, title, note }]` |
| `extra` | `null` | Fabric for the small pieces far away |
| `font` | `"serif"` | Font for the printing |
| `start`, `travel`, `end` | `.55`, `1`, `1.7` | Scroll in stage heights: before the first, per cloth, the washing line |
| `dwell`, `wind` | `.42`, `1` | Share at rest, speed of the waves |
| `smooth`, `onChange` | `6`, `null` | Scroll lerp rate, `(index)` |

Returns `{ index, progress, destroy() }`.

**Reduced motion.** The cloth stands still in one shape and changes at once. Without WebGL2 flat pieces of the same fabric slide past.

**Different from the original.** The original uses leaves. Fabric, light, the gust from scrolling and the washing line are ours.

## Assets

Five fabrics and one landscape. All pictures are our own, reused from the library. Nothing was generated for this motion.
