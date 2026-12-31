# Slat Flip

The opening of [Siena Film Foundation](https://siena.film): hairlines that grow into bars until the page is inverted. Ours is Half Shade, a hotel with shutters, and the same move carries every scene change.

## How it works

- **One polygon.** A scene is clipped to `n` upright rectangles, `open` wide. They are joined along the bottom edge, so one `clip-path` is enough.
- **What is behind the slats moves.** The new scene comes from the side while the old one leaves, so the strips only fit together when the shutter is shut.
- **Light.** A repeating gradient gives each slat a bright edge and a dark hollow; it peaks halfway through.
- **Two clocks.** The opening runs on time, everything after it on scroll.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `SlatFlip.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `slat` | `66` | Width of a slat in px |
| `travel`, `hold` | `1.15`, `.34` | Scroll per scene in stage heights, share of it at rest |
| `shift` | `1.5` | How far the picture slides, in slats |
| `intro` | `1050` | ms for the opening |
| `smooth`, `onUpdate` | `8`, `null` | Scroll lerp rate, `({ progress, scene })` |

Returns `{ progress, measure(), destroy() }`. Also exported: `SlatFlip.slats`.

**Reduced motion.** No opening; scenes cut from one to the next.

**Different from the original.** The original uses the bars once, on load. Scene changes on scroll, photos and the light on the slats are ours.

## Assets

Four photos. All pictures are our own, reused from the library. Nothing was generated for this motion.
