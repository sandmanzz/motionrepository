# Stair Wipe

The headline wipes of [PSP Production](https://productionportugal.com/). The timings come from the site's own code. Our content is Second Unit, a film crew for hire in Indonesia.

## How it works

- **A wiped line** is text under one bar of colour. The bar fills from the right (`scaleX` 0 → 1, .46 s, `cubic-bezier(.76, 0, .24, 1)`), the text is switched on while it is covered, and the bar leaves to the left (.4 s, `cubic-bezier(.16, 1, .3, 1)`). The next line starts .065 s later. Because the bars are as wide as their lines, they look like stairs.
- **Any clock.** `wipe(line, t)` is a pure function. The project list runs it on time when the page loads, the headline runs it on scroll.
- **Pictures** change with the same stairs: a `clip-path` polygon of five bands, each a little later. Hover, focus or tap a project to pick it; until then they change every 3.6 s.
- **On the colour page** a small picture cuts through the projects while the headline builds. Then the lines leave to the left, each at its own speed, and the picture grows in steps to the full screen.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `StairWipe.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `items` | `[]` | `[{ title, place, src }]` |
| `steps` | `5` | Stairs in a picture change |
| `rise`, `head`, `hold`, `leave`, `grow`, `end` | `1`, `1.35`, `.5`, `1`, `1`, `.9` | Scroll lengths in stage heights |
| `autoplay` | `3600` | ms per picture until someone picks one; 0 is off |
| `smooth`, `onUpdate` | `8`, `null` | Scroll lerp rate, `({ progress, picture })` |

Returns `{ progress, pick(i), measure(), destroy() }`. Also exported: `StairWipe.wipe`, `StairWipe.toLine`.

**Reduced motion.** Everything is in place at once; pictures change without stairs.

**Different from the original.** The stairs in the pictures are ours: the original only cuts between them.

## Assets

Six photos, 1760 × 990. All pictures are our own, reused from the library. Nothing was generated for this motion.
