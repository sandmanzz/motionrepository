# Deck Forms

The deck on the homepage of [Premotio](https://premotio.com/): one pack of soft cards that turns from ribbon to ring to wall to carousel. Our content is Twelvefold, twelve art prints a year.

## How it works

- **A form is a function** from card number to pose: position, quaternion, height, bend, haze, opacity. There are four: `ribbon`, `ring`, `wall`, `carousel`. To add one, write one more function.
- **Changing form** blends two poses per card. Each card runs on its own slightly later clock (offset up to .55 of the change) and lifts in the middle of its flight, so the deck unrolls instead of fading.
- **Scroll** is 4.6 stage heights: the wall forms between 10% and 40%, the carousel between 60% and 86%.
- **Softness.** Cards are strips of 14 segments that bend and flutter with scroll speed. Towards the edge of the screen a haze spreads the picture with a small offset per colour channel.
- **Faces** are drawn once on a canvas: photo or cut-out on a colour, one line in Instrument Serif, month and brand below.
- **The list** turns the carousel along the short way round. It turns by itself again when the pointer leaves.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `DeckForms.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `items` | `[]` | `[{ title, by, src, bg, ink, cut }]`; `cut` is the width share of a cut-out |
| `cards` | `40` | Cards in the deck; pictures repeat |
| `length` | `4.6` | Scroll length in stage heights |
| `toWall`, `toCarousel` | `[.1, .4]`, `[.6, .86]` | Parts of the scroll where the form changes |
| `font`, `serif` | Schibsted Grotesk, Instrument Serif | Type on the cards |
| `smooth`, `onUpdate` | `7`, `null` | Scroll lerp rate, `({ progress, wall, carousel })` |

Returns `{ progress, show(i), measure(), destroy() }`.

**Reduced motion.** No intro, no drift; the deck jumps between its forms.

**Different from the original.** The original deals video templates and ends in a pricing block; ours is a print subscription with a month list.

## Assets

Twelve photos and cut-outs. All pictures are our own, reused from the library. Nothing was generated for this motion.
