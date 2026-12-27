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
| Food (`?v=food`) | Patty Club, "Name your poison". The engraving is the label of a hot sauce, printed on cotton paper with gold foil, waiting beside a photo of its bottle. One heat slider decides the recipe: one green chilli at mild, five red ones at lava, each drawn from stalk to tip as you slide. Every new recipe is inked again: the pen work comes first, then the photograph soaks in over it in patches until only the photo is left. The room burns down from yellow to embers. Sauce name, price and typed warning change with it, and you can put a name on the label. "Press the label" slams it onto the bottle, where it wraps round the glass, gets its number and price, and can be ordered. | The panel is an object that ends up on another object. The ink is a moment, the photo is the result. No scroll. |
| Fashion (`?v=fashion`) | Second Seam, "Paid in cloth". The page is an uncut sheet of credit notes on cotton paper, above a walnut counter. Tap or drag old garments (photos) onto it and the note is printed for their value: the sum climbs, guilloche, border and serial are laid down, the last garment appears as a small duotone, and the portrait, a photograph of a camel coat, goes from a coarse line screen to bank-grade line. Tilt it with the cursor, or hold it to the light, for the watermark and the security thread. Sign it, cut it off the sheet with a pair of shears, then spend it on repairs. | A flat document seen in perspective, with a printed layer under the panels. Value drives line quality. It ends as something you own. |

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
| `label` | none | Small panel that turns with its picture: `{ x, y, w, h, rot, curve, sag, t, crop, sky, line, shadow }` (centre and size in px, `curve` 0..1 wraps it round a cylinder, `sky` puts clouds behind it, `line` is the outline in px with `0` for a clean paper edge, `shadow` 0..1 lets it float above the page, `soak` as below, `bare` leaves the ground of the panel out so only the picture prints) |
| `soak` | `0` | How far the photo has soaked in over the pen work: `0` is the engraving, `1` the print. It spreads in patches with a darker wet edge. The print comes straight from `plate`; without one it is a duotone in ink, tan and paper |
| `screen` | `[3, .45]` | That duotone: line spacing in px, and how much of the tone the lines carry (the rest is smooth) |
| `photo` | `0` | `1` prints the figure as the photo on `plate`, not engraved |
| `bare` | `0` | `1` leaves out sky and ground, so the paper and `page` show behind the figure |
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
- `sauce.js`: lays the label and the bottle out on two canvases, a tone plate for the pen and a colour plate for the finished print. The five chillies are one photo, each bent a little differently. The heat shifts only the hue of the photos, so light and gloss stay real. Redrawn only when something changes.
- `note.js`: the credit note (guilloche rosettes, braided border, lettering, signature), the uncut sheet, plus the garments: the plain photo for the counter, and a grey one, evened out in tone, for the printer.
- `assets/chilli|hot-sauce|g-*|shears.webp`: our own cut-out photos. The shears are one photo used twice, once for each arm, so they can open and close.
- `assets/paper.webp`: the blank paper on the bottle, evened out into a seamless tile. Label, note and sheet are all on it.
- `assets/foil.webp`: light on a brushed steel counter, regraded to gold. `assets/walnut.webp`: the floor of a walnut tray.
- `assets/portrait.webp`: collar and buttons of a camel coat. It is the portrait on the note and, seen from behind, the watermark. No new images were generated.
- The note is a shop credit: no currency portrait, emblem or bank wording.
