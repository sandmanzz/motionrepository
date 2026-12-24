# Ink Comic

A lightweight 2D version of the comic scene from [Santioni Spirits](https://santionispirits.com/). The original is a rigged 3D model with a hatching shader; here **a single ordinary photo** is engraved by one full-screen WebGL fragment shader. No libraries.

## Layers (all in one shader, back to front)
1. **Paper**: cream `#f2f1ee` with grain that changes 24× per second.
2. **Main panel**: a tilted quad with a 2px pen edge. Its corners are shaken by noise every 1/8 second. During the intro, the panel shrinks from full screen to the frame (expo-out).
3. **Sky**: dark gray `#2c2c2e` with white cloud stains (`fbm × fbm`, raised to a power, plus a halo behind the head). The result is sharply thresholded with `aastep`, so the edges look like spilled ink. Clouds appear as progress advances, and the cursor "pushes" nearby stains.
4. **Ground**: 6 wavy wind lines chopped by noise into broken strokes.
5. **Character (photo → engraving)**:
   - **Tone**: luminance is thresholded into 2 flat colors (tan for shadows, paper for highlights). Very dark areas become solid ink.
   - **Hatching**: diagonal lines (−30°) with thickness following darkness. Cross-hatching (+42°) appears only in dark areas.
   - **Outline**: luminance and alpha gradients (small Sobel) become pen lines.
   - **Boil**: line direction and offset are randomly shifted every 1/8 second.
6. **Close-up panels**: crops of the face (left) and hand (right) from the same photo, on a dark background with a 3px edge. Each panel grows from its center point, then shifts with parallax on scroll and cursor.
7. **Caption box** (DOM): appears, then is typed at 18 ms per letter.

## Why it feels "smooth but hand-drawn"
- Rendering, scroll, and cursor run at a full 60 fps (scroll is lerped at 0.1, independent of frame rate).
- Only the **ink texture** is deliberately choppy: `floor(time·8)/8` for lines, edges, and hatching, and `floor(time·24)/24` for clouds. This is the same trick the original site uses.

## Variants
Flip between them with the floating switcher or `?v=original`, `?v=food`, `?v=fashion`.

| Variant | Concept | What changes |
| --- | --- | --- |
| Original (`?v=original`) | Wanderer, a spirits story. A comic page: the figure stands in the mist, two close-up panels and the typed caption arrive on scroll. | Rebuild of the Santioni scene. |
| Food (`?v=food`) | Patty Club, "Name your poison". The engraving is the label of a hot sauce, with a chilli drawn in code, beside its bottle. One heat slider drives the ink: at mild the lines are fine, slow and orderly and the chilli is half asleep; towards lava the hatching thickens and buckles, the boil goes from 4 to 16 fps, the colours print out of register, the clouds turn to smoke and flame, and the panel tilts and rattles. Sauce name, price and typed warning change with it, and you can put a name on the label. "Press the label" slams it onto the bottle, where it wraps round the glass, gets its number and price, and can be ordered. | The panel is an object that ends up on another object. The shader's settings are the interaction. No scroll. |
| Fashion (`?v=fashion`) | Second Seam, "Paid in cloth". The page is an uncut sheet of credit notes. Tap or drag old garments onto it and the note is engraved for their value: the sum climbs, guilloche, border and serial are laid down, the last garment is stamped in the small panel, and the portrait goes from a crude woodcut to fine line. Tilt it with the cursor, or hold it to the light, for the watermark and the security thread. Sign it, cut it off the sheet with scissors, then spend it on repairs. | A flat document seen in perspective, with a printed layer under the panels. Value drives line quality, the opposite direction to the food variant. It ends as something you own. |

Both openings play a short demonstration (the heat rises by itself, the first garment goes down by itself) and give way as soon as you move the slider or a garment yourself.

Keyboard: the heat control is a range input (arrows, Page Up/Down, Home, End) and Enter in the name field presses the label. Garments and repairs are toggle buttons. "Hold it to the light" is a toggle and "Sign for me" writes the signature, so nothing needs a pointer. Focus moves to the result and back on restart.

`prefers-reduced-motion`: the ink is frozen and the opening shows its end state. The slider, the garments, the light, the signature, the cut and the pressing all work, but jump straight to their result.

## Usage
```js
InkComic.mount(document.querySelector(".ic"), {
  image: "figure.webp",                          // PNG/WebP with a transparent background
  levels: [0.03, 0.48],                         // photo luminance black/white points → 0/1 (dark photo: lower the second number)
  caption: ["FIRST LINE.", "SECOND LINE."],
  faceCrop: [x, y, w, h],                       // 0..1; w/h (in px) ≈ 1.82 = panel ratio
  handCrop: [x, y, w, h],
  colors: { ink: "#141414", tan: "#a8915f", paper: "#f2f1ee", sky: "#2c2c2e" }
});
```
## Options
| Option | Default | Meaning |
| --- | --- | --- |
| `image` | `"assets/wanderer.webp"` | Character image, transparent background |
| `caption` | two lines | Lines typed into the caption box (18 ms per letter) |
| `faceCrop` / `handCrop` | `[.62,.1,.26,.095]` / `[.40,.435,.36,.131]` | Close-up crops in 0..1 image space (x, y, w, h); keep w/h in px ≈ the panel ratio |
| `colors` | `ink #141414`, `tan #a8915f`, `paper #f2f1ee`, `sky #2c2c2e` | The 3–4 flat ink colours |
| `levels` | `[0.03, 0.48]` | Luminance black/white points before engraving |
| `maxDpr` | `1.5` | Pixel-ratio cap |
| `smooth` | `0.1` | Scroll lerp per 60 fps frame (frame-rate independent) |
| `scene(view)` | `null` | Replaces the scroll-driven comic page. Called every frame with `{ w, h, dt, time, x, y, mobile }` (px, seconds, smoothed cursor), returns the scene state below |
| `plate` | `null` | Colour plate: canvas or URL aligned with `image`. `image` then only carries light and dark, the colours come from here |
| `page` | `null` | Canvas or URL stretched over the stage and printed under the panels; it boils with the ink |

`image` may also be a canvas. `colors` also takes `cloud`, `ground` (default `paper`), `flameA`, `flameB` and `thread`.

Scene state, all optional (the defaults are the comic page's values):

| Key | Default | Meaning |
| --- | --- | --- |
| `panel` | whole stage | Main panel corners `[TL, TR, BR, BL]` |
| `figure` / `figureCrop` | none / whole image | Where the figure stands (x, y, w, h in px) and which part of the image it is |
| `label` | none | Small panel that turns with its picture: `{ x, y, w, h, rot, curve, sag, t, crop, sky }` (centre and size in px, `curve` 0..1 wraps it round a cylinder, `sky` puts clouds behind it) |
| `horizon` / `clouds` | `.52` / `1` | Horizon in the panel (above 1 = only sky), amount of cloud |
| `hatch` | `[1, 1, 0, 1]` | Line spacing ×, wobble ×, added weight, boil shift × |
| `boil` | `8` | Ink frames per second |
| `flame` / `flow` | `0` / `[0, 0]` | Fire height; how far smoke and fire have risen. Add to `flow` every frame, so a change of speed never jumps |
| `offset` | `[0, 0]` | Colour plate out of register, in image px |
| `light`, `mark`, `markCrop`, `thread` | off | Paper against a lamp (0..1), place and crop of the watermark, thread `[x, half width]` |
| `caption` | `1` | `0` hides the caption box |
| `colors` | none | Any of the colours, as hex or `[r, g, b]` in 0..1 |

These options were added for the variants. Without `scene`, `plate` and `page` the comic page renders as before.

Returns `{ destroy(), refresh(which), type(lines), measure() }`. `refresh("image" | "plate" | "page")` uploads a canvas again after you redraw it, `type(lines)` replaces the caption and types it again, `measure()` re-reads the stage size. `destroy()` also releases the WebGL context. Rendering is WebGL1 with `OES_standard_derivatives`; the panel intro uses `expo.out` (`1 − 2^(−10p)`).

## Notes
- Best source: an illustration or photo with clear contrast on a **transparent** background. The face and hands need to be large enough for the close-up panels to look good.
- The demo character (`assets/wanderer.webp`) is a cloaked wanderer generated with Higgsfield (GPT Image 2.6, medium 2K, `background: transparent`, 1 credit). The source is in `_raw/ink-comic/`. Core prompt: "full-body three-quarter side view, hooded ochre wool cloak, hard side lighting, strong contrast, transparent background".
- Dark photos need `levels` so the tones split evenly into ink, tan, and white. Without it, almost everything becomes solid ink.
- Without WebGL: class `ic--nogl`, paper background only. The variants show one plain sentence instead.
- `prefers-reduced-motion`: time is frozen (no boil), the intro jumps to its end state, and the text is not typed.

## Files and assets of the variants
- `sauce.js`: chilli, bottle and label, drawn in code on two canvases (a tone plate and a colour plate). Redrawn at the boil rate, so the character moves "on twos" while the panel moves at 60 fps.
- `note.js`: the credit note (guilloche rosettes, braided border, lettering, signature), the uncut sheet and the garments. The garment drawings follow `pack-rings/garments.js`.
- `assets/tex-denim|tartan|houndstooth|knit.webp`: our own fabric photos, copied from `pack-rings/assets`.
- The portrait and the watermark are both a crop of `wanderer.webp`. No new images were generated.
- The note is a shop credit: no currency portrait, emblem or bank wording.
