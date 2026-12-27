# Pixel Paint

Source: [The AI Design Guide](https://www.aidesign.guide/) — dark homepage hero (`#wild-hero-field`, one inline Canvas 2D script, no library).

A grayscale pixel landscape surrounds the headline. Colour is not part of the landscape: it only arrives as small blocks dropped by the cursor, which live a few seconds and fade. The result reads as "you are painting the page".

## How it works (numbers from the original script)
1. **Grid**: 8px cells drawn as 7px squares (1px gap). The canvas covers the whole section; `cols = ceil(w/8)`, `rows = ceil(h/8)`.
2. **Density per cell** (value noise with smoothstep interpolation, coordinates in cells):
   `d = 0.5·n(16) + 0.3·n(6) + 0.2·n(2.5) + (1 − y)·0.22` — big continents, medium bays, fine crumbs, denser toward the top.
3. **Clear zone** for the content: `hole = 1 − min(1, ((x − .5)/.55)² + (y − 1.1)²)` (x, y in 0..1 of the section; `rx` .72 on phones), `d −= hole·1.4`. The centre is below the section, so the hole is an arch that opens toward the bottom.
4. **On/off**: a cell is drawn when `d + 0.045·sin(1.1t + φ) > 0.52` (`0.58` on phones, which thins the field). Only cells within ±0.045 of the threshold can flip, so the coastline shimmers while the cores hold still. Hard binary cells, no alpha ramp.
5. **Tone**: a separate `n(12)` picks the gray: `< .3` light, `< .58` mid, `< .82` deep, else ink. Dark ramp `#1D1D1B #2D2C2A #4A4945 #7E7C76` ("embers, not snow"); light ramp `#E4E3DF #B7B6B1 #54555A #16181D`.
6. **Colour blocks**: while the cursor is over the section, every 0.1 s a block of `floor(rand(2,6))` × `floor(rand(2,6))` cells is placed around it (±3 cells jitter), colour from `#FC5B05 #FFC10B #1F6B73 #1D98EA ×2 #F27FEB #9ECFFE #FFC2FD #DCC2EC`, life 3–8 s, alpha 0.9, fading over the last 1.5 s. Blocks keep coming while the cursor rests; they stop when it leaves.
7. **Autoplay**: for the first 5 s a virtual cursor traces a figure-8, `x = w/2 + sin(.7t)·.35w`, `y = h/2 + sin(1.4t)·.32h`, so the colour shows before anyone hovers. Any real mouse movement takes over.
8. **Phones** (≤ 767px): no cursor, so a block appears every 0.45 s at a random spot. Up to 8 tries to find a spot that does not touch the text rects (pill, h1, subtitle, CTA, measured after fonts load). Blocks are 2–3 cells, live 5–8 s and fade in over 1 s.

### Differences from the original
- Time uses the real frame delta. The original adds 0.016 per frame, so on a 120 Hz screen everything (autoplay, lifetimes) ran twice as fast.
- Cells that can never cross the threshold are drawn once to an offscreen canvas; each frame draws that image, then only the shimmering edge cells and the blocks. The original fills every cell every frame (~13k `fillRect`s at 1440×585).
- The loop pauses when the section is off-screen (IntersectionObserver).
- Extras: `touchPaint` (a finger dragging across the field paints too), `seed` for a fixed landscape, `paint(x, y)` and `regenerate()` in the API, theme ramps as options.
- `prefers-reduced-motion`: the field is drawn once, without shimmer, autoplay or blocks.

## Using it in a project
1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html` (any section works; its children are lifted above the canvas).
3. Load `motion.css` + `motion.js`, then:
```html
<script>
  const pixel = PixelPaint.mount(document.querySelector("[data-motion]"), {
    theme: "dark",                                  // or "light"
    keepOut: ".demo-pill, h1, p, .demo-cta"         // text the phone blocks should avoid
  });
</script>
```
Set the section background with `--pp-bg` (default `#0e0e0d`).

## Options
| Option | Default | Purpose |
| --- | --- | --- |
| `cell` / `gap` | `8` / `1` | Cell size and gap (px) |
| `theme` | `"dark"` | Picks the gray ramp |
| `field` | `null` | Custom ramp `{ light, mid, deep, ink }` |
| `colors` | aidesign palette (9) | Block colours; repeat one to weight it |
| `threshold` / `mobileThreshold` | `.52` / `.58` | Field density cut |
| `breathe` | `.045` | Shimmer amplitude at the edges |
| `hole` | `{ x:.5, y:1.1, rx:.55, mobileRx:.72, ry:1, strength:1.4 }` | Clear zone for the content |
| `topBias` | `.22` | Extra density toward the top |
| `spawnEvery` | `.1` | s between blocks at the cursor |
| `block` / `mobileBlock` | `[2,6]` / `[2,4]` | Block size range in cells (floor of random) |
| `jitter` | `3` | ± cells around the cursor |
| `life` / `mobileLife` | `[3,8]` / `[5,8]` | Block lifetime (s) |
| `fade` / `alpha` | `1.5` / `.9` | Fade-out length (s), block opacity |
| `autoplay` / `autoSpeed` / `autoAmp` | `5` / `.7` / `[.35,.32]` | Figure-8 intro (0 = off) |
| `mobile` / `mobileEvery` | `767` / `.45` | Phone breakpoint, random spawn interval |
| `keepOut` | `null` | Selector (inside root) of text the phone blocks avoid |
| `touchPaint` | `true` | Finger drag paints too |
| `seed` | `null` | Number = same landscape on every load |
| `sprites` | `null` | `[{ rows: ["..##..", …], colors: { "#": "#d7261e" } }]`: the cursor drops these pixel sprites instead of rectangles ("." = empty cell, flipped at random) |
| `blockShape` / `fieldShape` | `"square"` | How a cell is drawn: `"square"`, `"cross"` (cross-stitch ×), `"dot"` or `"knit"` (V stitch) |
| `noiseScales` | `[16, 6, 2.5]` | Lattice steps of the three density noise layers (smaller = smaller patches) |
| `shimmerSpeed` | `1.1` | Edge shimmer speed (rad/s) |
| `blockForm` / `grow` | `"rect"` / `0` | `"disc"` = round blocks; `grow` s = spreads from 40 % to full size (power2.out) |
| `colorOverLife` | `null` | Colour stops a block moves through over its life (e.g. raw → crust) |
| `mask` | `null` | `{ path, viewBox: [w, h] }`: the field only exists inside this shape (fit: contain) |
| `onlyOnHoles` / `holeSearch` | `false` / `6` | Blocks snap to the nearest empty cell within N cells and fill only empty cells |
| `photo` | `null` | `{ image, fit, mask, contrast, gain, under }`: field cells take their colour from a loaded image (one sample per cell, one per leg of a knit stitch). `mask: true` uses its alpha as the shape, `under` keeps the same photo, darkened, below the cells |
| `blockPhoto` | `null` | `{ image, raw: [dark, light] }`: a disc block shows this picture in cells, tinted raw first, then fading to the real photo |
| `spacing` | `0` | Disc blocks keep this share of their radii apart (`1` = never overlap) |
| `onSpawn` / `onExpire` | `null` | Callbacks with the block, for counters and story beats |

API: `{ destroy(), paint(x, y), regenerate(seed?) }`.

## Assets
The original needs none: everything is drawn in code. Food and Fashion sample photos in `assets/` (griddle steel, seared crust, the Aran jumper) and show a real hanger, spools and burger; pass images that are already loaded. The font is Geist from Google Fonts (the original uses Geist Sans).

## Concept variants
The demo carries the floating, draggable **variant switcher** (`switcher.js` / `switcher.css`, demo chrome only), or open `index.html?v=food` / `?v=fashion`. Variants live in `variants.js` (`{ id, label, concept, business, template, options, setup }`); each variant has **its own markup** in a `<template>` and its own layout in `variants.css`.

Rule: same silk, different garment. Every variant keeps the core effect (noise-thresholded cell field with shimmering edges + timed cell blocks left by the pointer), but changes what the field *is*, what the blocks *do*, and the page around it.

| | Original | Food — Patty Club "The Griddle" | Fashion — Second Seam "The Darn" |
| --- | --- | --- | --- |
| The field is | a background landscape behind a centred hero | the seasoned steel of a **griddle**, sampled from a photo, filling two thirds of the page | an **Aran jumper on a hanger**: each V stitch takes its colours from the photo, on a product page |
| Edge shimmer means | breathing coastline | **heat haze** (`breathe .05`, `shimmerSpeed 3.2`) | **fraying** around moth holes (`.02`, `.6`) |
| Clear areas are | a hole for the text | none: the plate is the stage | **moth holes**: small noise lows (`noiseScales [11, 4.5, 1.8]`, `threshold .27`) |
| The pointer leaves | colour rectangles that fade | **round patties** that spread when pressed (`blockForm "disc"`, `grow .35`) and cook raw → crust (`blockPhoto`) | **yarn darns** that snap to the nearest hole and fill only the gaps (`onlyOnHoles`), in knit stitches lit like the wool around them |
| End of a block's life | fades | the patty is **served**: `onExpire` ticks a line on the order ticket; 6 served = the burger is ready, "Order up." | the darn **wears thin** over 4 s (life 14–22 s); `onSpawn` counts darns today |

Form options added to the engine for this (all off by default, so the original is unchanged): `noiseScales`, `shimmerSpeed`, `blockForm`, `grow`, `colorOverLife`, `mask`, `onlyOnHoles`, `holeSearch`, `photo`, `blockPhoto`, `spacing`, `onSpawn`, `onExpire`, and the `"knit"` cell shape.
