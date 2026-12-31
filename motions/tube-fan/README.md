# Tube Fan

The poster fan of [Arc Marumo](https://www.arcmarumo.com/), shown inside a curved television tube. Our content is Late Reel, a night film club with eight invented films.

## How it works

- **The fan.** All cards turn round one pivot far below the screen (1.86 stage heights), .238 rad apart. The middle one is upright, its neighbours lean and drop by themselves. Only the middle one is fully lit, the others get 40%.
- **The sleeve** is part of the card's shader: a seam, a header fold with a punched hole, and creases, which are light streaks bent by noise. They shift with the card's angle, so the plastic glints as it moves.
- **The tube** is a second pass over the finished picture: barrel distortion, rounded edge, slight colour fringe towards the corners, glow from the mip levels, scan lines every 3 px, shadow mask, noise, a slow rolling band and the reflection of a window. The corner text is in that picture too, so it bends with it.
- **Changing.** A new card shakes the scan lines sideways for .4 s. The caption below is real text.
- **Switching on** opens a bright line into the picture in 1.25 s while the fan spreads.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `TubeFan.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `items` | `[]` | `[{ title, note, src, top, bottom, font, ink, tint }]`; `top` and `bottom` are lists of lines fitted to the poster's width |
| `hud` | four empty strings | Corner texts: left, middle, right, right below |
| `wheel` | `true` | The wheel turns the fan instead of the page |
| `autoplay` | `5200` | ms per poster until someone touches it; 0 is off |
| `dim` | `.4` | Light on the other posters |

Returns `{ index, go(i), destroy() }`.

**Reduced motion.** Already switched on, no noise movement and no autoplay; posters change at once.

**Different from the original.** The posters, sleeves and tube are drawn live; there is no menu or second page.

## Assets

Eight photos, 520 × 740. The poster type is set by `motion.js`. All pictures are our own, reused from the library. Nothing was generated for this motion.
