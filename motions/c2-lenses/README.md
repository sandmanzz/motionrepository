# C2 Lenses

The opening of [C2 Montréal](https://c2mtl.koki-kiko.com/) (by Koki-Kiko), through to the large masked headline "Combined lenses bring the world into sharper focus".

## Layers (back to front)
1. **Fixed background**: a full-screen blue gradient panel plus a peach panel on the left half. On load the peach slides in from the bottom and the blue from the top (1.6s). The peach moves up and out (−100%) while the date block scrolls.
2. **Circle canvas** (fixed, `mix-blend-mode: difference`): 26 circles forming the "C2" logo.
   - Vertical gradient from purple `#7022E2` to pink `#EC53C9` to orange `#FA6104`, alpha 0.91, `lighter` (additive) compositing so overlaps get brighter.
   - The camera starts at 2× zoom on the left curve of the C, then zooms out to 1× across the hero (lerp 0.1).
   - Circles are pushed away from the cursor (strength 50 → 150 following hero progress) and slowly ease back.
   - On load they appear one by one (stagger 0.1). When the word carousel begins, each circle "pulses" flat and then recovers.
3. **Content**:
   - Hero: letters rotate up (`rotateX(-90deg)` → 0, 1.2s). The black box behind the title moves up −90% across the hero.
   - Date block: the CTA rises (50% → 0), the highlight and video slot shift from −50 to 100px.
   - A 3D word carousel 400vh tall: three words on a `rotateX` ring (45° per word) that rotates 180°. Characters enter and exit on the original schedule (15/25/34.5 and 23.5/32/40 out of 44.5).
4. **Masked headline**: a `#f2f2f2` section with `#141414` text and `mix-blend-mode: lighten`. Light areas stay light, while the dark letters reveal the gradient background and circles behind them. No JS.

## Usage
Copy the `.c2` block from `index.html` (the fixed background and canvas are inside it), then:
```js
C2Lenses.mount(document.querySelector(".c2"), { radius: 125, zoomFrom: 2, camFrom: [-400, 200] });
```
| Option | Default | Meaning |
| --- | --- | --- |
| `radius` | `125` | Circle radius (world units at 1440 width) |
| `zoomFrom` | `2` | Camera zoom at the start of the hero |
| `camFrom` | `[-400, 200]` | Camera focus point at the start |
| `lerp` | `0.1` | Camera inertia |
| `repelMin` / `repelMax` | `50` / `150` | Cursor push strength |
| `alpha` | `0.91` | Circle opacity |
| `colors` | 3 colors | Circle gradient, bottom → top |
| `logo` | `null` | `[[x, y], …]` world positions of the shapes (y up, same scale as the C2 logo); `null` = the 26-circle C2 logo |
| `drawShape` | `null` | Custom shape `function (ctx, R, index, gradient, options)`, drawn centred at 0,0 inside the camera/pulse transform |
| `composite` | `"lighter"` | Canvas compositing between shapes (`"source-over"` for solid objects) |

CSS hooks on `.c2` (defaults = original): `--c2-logo-blend` (`difference`), `--c2-fig` (CTA figure gradient), `--c2-hl-ink` (highlight text).

Text with `data-split` is split into letters automatically. The value is the base delay in seconds.

## Notes
- `.c2` and its ancestors **must not** create a stacking context (`transform`, `opacity < 1`, `isolation`, `filter`). If they do, `difference` and `lighten` can't see the fixed background.
- The original uses three.js (instanced cylinders plus a shader). This version uses Canvas 2D with no dependencies. The result is identical for flat circles.
- The original Neue Montreal font is replaced with Inter 500.
- Both photos (the CTA and the video slot) were generated with Higgsfield; the sources are in `_raw/c2-lenses/`.
- `prefers-reduced-motion`: no intro or pulse, and the camera follows scroll directly.

## Concept variants
Switch with the floating switcher, or open `index.html?v=food` / `?v=fashion`. Each variant is a `<template data-variant>` (copy, its own photos in `assets/`) plus a theme class in `variants.css` and canvas options in `variants.js`. Camera zoom, cursor push, reveal stagger, pulse, 3D word ring and the lighten mask are unchanged.

Same silk, different garment: in the original the shapes form a **monogram**. In the variants they build an **object**, and the camera's opening close-up is one of its parts.

| | Original | Food | Fashion |
| --- | --- | --- | --- |
| The shapes build | the "C2" logo (26 gradient lenses) | a **giant burger cross-section**, layer by layer (44 pieces): sesame-bun dome, cheese, patties, lettuce, bottom bun | a **shirt** (36 pieces): buttons and spools along the collar, shoulders, sleeves and hem, plus a row of buttons down the placket |
| The opening close-up | the curve of the C (2×) | **one sesame seed** (3.2×, aimed at the top of the bun) | **one button** at the collar (3×) |
| The cursor | pushes lenses apart | scatters the ingredients, which fall back into the stack | spills the buttons, which sew themselves back |
| Word ring | Share. Connect. Learn. | the build order: **Bun. Patty. Cheese.** | the garment parts: **Collar. Cuff. Hem.** |
| Masked headline | "Combined lenses bring the world into sharper focus" | "Forty-four pieces become one burger, built in front of you" | "Thirty-six buttons become one shirt, sewn back to life" |

Notes:
- **Lighten rule**: with `mix-blend-mode: lighten`, any shape colour lighter than the masked card (`--c2-light`) would show on the card itself. Every variant colour is kept at or below the card colour per channel (sesame seeds = the cream card colour; bone buttons `#e4dccd` under a `#f3eee4` card).
- The buns and buttons are drawn as objects (`composite: "source-over"`, `--c2-logo-blend: normal`); additive light and `difference` made them read as glows instead of things.
- The switcher clones a fresh `.c2` block, scrolls to the top, waits for the variant's fonts (letters are split and measured on mount), then mounts.
