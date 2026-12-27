# Particle Relief Hero

Inspiration: https://tigris.lorolabs.ai/ (hero section + hover)
Rewritten from scratch in plain WebGL1 (the original uses three.js). The subject, wordmark, palette, and source image are all original.

## How it works
1. **Sampling.** `assets/relief.webp` is downscaled to 460px wide and its pixels are read. Pixels with luminance > `threshold` enter a pool; particles are picked by rejection sampling (`lum^gamma`) so bright areas are denser. Pure red pixels are flagged as `kind = 1` (the accent color).
2. **Birth.** Each particle starts in a random cloud and spirals into place, each with a random delay (`uBirth` 0→1 over `birth` seconds). At about 72% the `is-formed` class is added and the text enters in stages.
3. **Life.** Breathing (a subtle scale from the center), drift (two wave layers), per-particle twinkle, and random sparkle.
4. **Hover.** The cursor position is smoothed, then paints an ellipse into a decaying 192×128 grid (`trailDecay`). The ellipse stretches along the direction of motion when the cursor moves fast. The vertex shader reads that grid at each particle's original position: base particles blend toward the highlight color and their sparkle chance rises; accent particles stay as they are. **Positions are not displaced.** The edge of the sweep is made organic with noise.
5. **Title zone.** Particles behind `[data-ph-title]` are dimmed (`titleDim`) so the wordmark stays readable without a scrim.
6. Nav: a gold line sweeps in from the left on hover and out to the right.

The loop stops when the hero is outside the viewport or the tab is hidden. `prefers-reduced-motion`: the shape forms instantly, with no drift; hover still works.

## Using it in a project
1. Copy the `particle-hero/` folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` + `motion.js`, then:

```js
const hero = ParticleHero.mount(document.querySelector("[data-particle-hero]"), {
  image: "assets/relief.webp",
  colors: { base: "#d2a23c", highlight: "#f6d27e", accent: "#d3222f" }
});
hero.replay();   // replay the formation animation
hero.destroy();  // required on unmount
```

Must be served over http(s). Images from another domain need CORS headers.

## Options
| Option | Default | Purpose |
| --- | --- | --- |
| `count` / `countMobile` | `90000` / `42000` | Particle count (mobile = width < 768px) |
| `threshold` | `0.085` | Minimum pixel luminance |
| `gamma` | `0.55` | Density distribution; lower = more even |
| `fitWidth` / `fitHeight` | `0.86` / `0.74` | Maximum subject size relative to the hero |
| `offsetY` | `0.02` | Vertical offset |
| `size` | `2.6` | Dot size |
| `colors` | gold / light gold / red | `base`, `highlight` (color on hover), `accent` |
| `birth` | `2.8` | Formation duration (seconds) |
| `brush` | `0.14` | Hover brush radius (fraction of image height) |
| `trailDecay` | `0.7` | How long the trail lasts (seconds) |
| `titleDim` | `0.5` | Dimming behind the title |
| `offsetX` | `0` | Horizontal offset, fraction of the hero width |
| `tone` | `0` | 0 to 1: how far a base particle's opacity follows its pixel |
| `drift` | `1` | Wander distance; lower = sharper |
| `source` | `null` | Instead of `image`: a canvas, or a function returning one, drawn by the same rules (bright relief on black, pure `#ff0000` = accent). Lets the subject be drawn in code |

CSS theme on `.ph`: `--ph-bg`, `--ph-bg-glow`, `--ph-ink`, `--ph-gold`, `--ph-serif`, `--ph-sans`.
The demo fonts (Bodoni Moda, Space Grotesk) are loaded from Google Fonts in `index.html`; they are optional.

## Assets
- `assets/relief.webp` (920×515) — used for sampling and as the fallback when WebGL is unavailable.
- Original PNG: `/_raw/particle-hero/relief.png`.
- `assets/city-relief.webp` (1400×1000), made by `tools/city_relief.py` from `_raw/cutouts/lib/city.webp`: local contrast for the roofs, a green mask for the parks, light along the photo's own streets, then a camera projection. The route is the same as in `flight-path` Food.
- `assets/coat-relief.webp` (1240×1000) and `coat-relief-phone.webp`, made by `tools/coat_relief.py` from `_raw/cutouts/lib/g-trench.webp` and `needle.webp`. Only the thread and the light on the cut edges are added.

### Making your own source image (Higgsfield, GPT Image 2.6, 16:9, `background: opaque`)
Core prompt: a side-profile subject, "rendered as a luminous bas-relief sculpture in bright polished gold with strong tonal modelling", the accent part "painted in pure saturated red (#ff0000), flat", "background perfectly flat pure black, no glow, no shadow", with a black margin on all sides.

## Concept variants
Switch with the floating switcher, or open `index.html?v=food` / `?v=fashion`. Variants live in `variants.js` (sources, theme, copy, options) and `variants.css` (layout). Sampling, birth, drift and hover are unchanged. Both sample a photo that was turned into a relief once (see Assets); `small` holds the options under 768px.

Same silk, different garment: an image becomes ~90k particles, a pure-red accent, a hover brush that leaves a trail. What the particles *depict* and what the page is for change.

| | Original | Food — "Delivery check" | Fashion — "Unpicked" |
| --- | --- | --- | --- |
| The particles form | a gold bird relief, centred behind a huge title | a **city at night, seen from a low plane** (an aerial photo): streets are rivers of light with beads of traffic, roofs keep their texture, parks stay dark | a **trench coat** (photo), hanging almost as tall as the page, unpicked at both armholes and the waist: folds, lapels, belt, buckles and buttons are readable |
| The red accent is | the crest and wing tips | the **delivery route** along real streets and the park's footpath, with a column of light over the kitchen and over your door | the **thread**: tacks across the open seams, one loose end running to a needle (photo) |
| Layout | centred title over the subject | the city runs off the right side (`offsetX .17`), the answer on the left: "25 MIN", "you are inside the zone", rider ETA | the coat right of centre (`offsetX .19`), the name and the list of pieces on the left; phones use `coat-relief-phone.webp` (no needle) |
| The hover brush means | polishing the gold | lighting up the streets | feeling the cloth |

Engine additions (the defaults keep the original):
- `offsetX`: a horizontal offset as a fraction of the hero width (the pointer mapping follows it).
- `tone`: how far a particle's opacity follows its pixel. Density alone carries a bold shape, but not the greys of a photo.
- `drift`: how far particles wander. At `1` a dot moves about 5 px, which hides roofs and buttons; the photo reliefs use `.16`.

**Recipe for a photo relief:** `sampleWidth` = the picture's width (1240 to 1400), `count` 300k or more at `size` ≈ 1.5, `gamma` just above 1, `tone` .85 to 1, `drift` ≤ .2.
