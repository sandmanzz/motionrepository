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

Returns `{ destroy() }` (it also releases the WebGL context). Rendering is WebGL1 with `OES_standard_derivatives`; the panel intro uses `expo.out` (`1 − 2^(−10p)`).

## Notes
- Best source: an illustration or photo with clear contrast on a **transparent** background. The face and hands need to be large enough for the close-up panels to look good.
- The demo character (`assets/wanderer.webp`) is a cloaked wanderer generated with Higgsfield (GPT Image 2.6, medium 2K, `background: transparent`, 1 credit). The source is in `_raw/ink-comic/`. Core prompt: "full-body three-quarter side view, hooded ochre wool cloak, hard side lighting, strong contrast, transparent background".
- Dark photos need `levels` so the tones split evenly into ink, tan, and white. Without it, almost everything becomes solid ink.
- Without WebGL: class `ic--nogl`, paper background only.
- `prefers-reduced-motion`: time is frozen (no boil), the intro jumps to its end state, and the text is not typed.
