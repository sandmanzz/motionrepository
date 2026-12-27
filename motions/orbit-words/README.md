# Orbit Words

A scroll section from [Switchblade](https://switchblade-awwwards.vercel.app/): an object in the center, then words appear one by one at the top and rotate clockwise around it (top → right → bottom → left), pausing briefly at each point.

## How it works (same as the original)
1. 4 anchors are positioned with CSS (top, right, bottom, left). The center of each anchor is measured, then converted to polar coordinates (radius + angle) relative to the centroid of the four.
2. The section scroll progress (`0 → orbitEnd`) is smoothed: `V += (G − V) × 0.045` per frame, so the words feel "heavy" and trail behind.
3. `n = 3.5 × V / 0.9`, then turned into a **staircase**: the integer part is the anchor, the fractional part goes through a smoothstep over the 0.2–0.8 window. This is what makes each word rest briefly at every point.
4. The i-th word appears when `n` passes its turn (`order`, default `[0,3,2,1]`), fading in with a 3px blur → 0 over 0.16 units.
5. A word's position is the orbit point at `s − turn`. The angle always advances clockwise and the radius is lerped between anchors, so the path is curved, not a straight line.
6. At the end of the section, the ring fades + blurs out.

## Usage
```html
<link rel="stylesheet" href="motion.css">
<section class="ow">
  <div class="ow__stage">
    <div class="ow__eyebrow"><span>A Mark</span><span class="ow__pill">That Radiates</span></div>
    <div class="ow__object"><img src="assets/star.webp" alt=""></div>
    <div class="ow__ring"></div>
  </div>
</section>
<script src="motion.js"></script>
<script>OrbitWords.mount(document.querySelector(".ow"), { words: ["Clarity", "Conviction", "Collaboration", "Care"] });</script>
```

## Options
| Option | Default | Meaning |
| --- | --- | --- |
| `words` | 4 words | Anchor order: top, right, bottom, left (exactly 4) |
| `order` | `[0,3,2,1]` | Turn in which each word appears |
| `steps` | `3` | Stops the orbit makes |
| `from` | `0` | Orbit value shown before any scroll; `.2` = eyebrow and first word are there from the start |
| `orbitEnd` | `0.72` | Portion of section progress used for the orbit |
| `fadeStart` | `0.86` | Where the fade-out starts; `1` = never |
| `smooth` | `0.045` | Lerp factor per frame |
| `spin` | `24` | rotateY sway of the center object (degrees), `0` = still |

## Theme & positions
`--ow-bg`, `--ow-ink`, `--ow-muted`, `--ow-dot` (dot colour, defaults to `--ow-ink`), `--ow-height` (scroll length), `--ow-object`, `--ow-font`, `--ow-word-size`, plus the anchor positions `--ow-top-y`, `--ow-bottom-y`, `--ow-side-y`, `--ow-right-x`, `--ow-left-x` (per-breakpoint values copied from the original).

## Notes
- The original star is a 3D WebGL object + scrubbed video. Here it is replaced by a transparent chrome star render (`assets/star.webp`, Higgsfield). The contents of `.ow__object` can be anything: an image, a video, a canvas.
- `prefers-reduced-motion`: no smoothing, the words follow the scroll directly.

## Concept variants
Switch with the floating switcher, or open `index.html?v=food` / `?v=fashion`. Variants live in `variants.js` (`{ …, object, words, extra, options, setup }`) and `variants.css`. Each one adds its own panel markup (`extra`) and reads the orbit through `onUpdate`.

Same silk, different garment: the stepped clockwise orbit (polar interpolation between four anchors, a pause at each, scroll-driven) stays; what orbits, around what, and what reaching a point means change.

| | Original | Food — "Lazy Susan" | Fashion — "Repair tracker" |
| --- | --- | --- | --- |
| Point of view | front, a floating mark | **top-down table**, walnut in low light | editorial page, the orbit pushed to the **right** |
| Centre | chrome star swaying (rotateY) | an oak turntable with a double smash on a plate that **turns with the orbit** (`objectRotate: 90` per step) | a torn denim jacket that is **sewn up** as the orbit advances |
| What orbits | four words | four **plates** with a price (fries, chicken strips, onion rings, pickles), standing on the board and turning with it | four **repair stages** as pills (Collected → Assessed → Mended → Back on the rail) |
| What a position means | nothing | the bottom anchor is **your seat**: a plate that reaches it is served onto the receipt, with a running total | the newest stage becomes the big headline on the left, with its description, ETA and a progress bar |
| How it ends | the words fade, the star stays | "Everything is on the table", total $29 | "Back on the rail · Ready" |

All three open on their full composition (`from: .2`), there is no spacer before or after the section.

**The mend.** `jacket-worn.webp` and `jacket-mended.webp` are the same photo before and after the repair. A canvas wipes the mended one over the worn one, box by box (elbow, button, pocket, hem: `FIXES` in `variants.js`), while a terracotta running stitch follows the seam behind a needle. The thread is the only thing drawn in code.

Engine options added (defaults keep the original): `html` (words as trusted HTML), `objectRotate` (deg of in-plane turn of the centre per step), `steps` (stops of the orbit, default 3; more than 3 keeps every word travelling), `from` (orbit value before any scroll), `fadeStart: 1` (never fade), `land` (a word is set down from above, this much larger, instead of fading in), `onUpdate({ p, n, s })`.

## Assets
- `star.webp`: chrome star render.
- `turntable.webp`: a photo of an oak lazy Susan, brought to a true circle, with its light taken off. `turntable-light.webp` is that light, on a layer that does not turn. `table.webp`: walnut and mahogany boards from photos, in low light.
- `club.webp`, `food-*.webp`: food photos that turn on `plate.webp`, a white enamel plate that does not, so its shine stays towards the lamp. `jacket-*.webp`, `needle.webp`: cut-out photos; `jacket-shadow.webp` is the jacket's own outline, blurred.
