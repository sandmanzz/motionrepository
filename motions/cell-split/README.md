# Cell Split

The cell division on the homepage of [Polpharma Biologics](https://www.polpharmabiologics.com/). There it is a rendered film; here it is one shader that answers to every pixel of scroll. Our content is Halves, a coffee bar that pulls every bean light and dark.

## How it works

- **One function holds the choreography.** `score(t)` turns the scroll position into the size of the diamond, a list of bubbles `[x, y, radius, tint]`, a camera, the product and its frame. Everything runs backwards cleanly.
- **The diamond** is a rounded square turned 45°. It rises from the bottom edge and grows until it covers the screen (6 to 24% of the scroll).
- **The split** (25 to 64%): two circles lie on top of each other, slide apart, turn round each other until one is above the other, then drift into a diagonal. One darkens as it leaves.
- **Glass** without ray tracing: inside a circle the background is read again, bent and upside down towards the rim, then tinted. Two rim lights and two soft highlights finish it.
- **The dive** (68 to 84%): the camera zooms ninefold into the light bubble. The product turns in and a glass frame, a rounded square and a circle, closes round it.
- The bright bottom of the liquid dims before the text lands on it, so the type stays readable.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `CellSplit.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `length` | `5.2` | Scroll length in stage heights |
| `bubbles` | ten | `[x, y, radius, tint, delay]` of the ones that drift in; units are half the stage height |
| `smooth` | `7` | Scroll lerp rate per second |
| `onUpdate` | `null` | `({ progress })` |

Returns `{ progress, measure(), destroy() }`. Colours are the custom properties `--cs-top`, `--cs-mid`, `--cs-low` (hex).

**Reduced motion.** Five still scenes instead of a continuous move.

**Different from the original.** Coffee tones instead of the clinic's, and the product is a pouch.

## Assets

`pouch.webp`: cut-out from `_raw/cutouts/lib/pouch-crema.webp`. All pictures are our own, reused from the library. Nothing was generated for this motion.
