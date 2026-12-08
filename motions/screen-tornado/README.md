# Screen Tornado

The home scene of [Yuusuke](https://www.yuusuke.work/): project screens orbit a figure, and **scrolling spins them into a tornado**.
The original is three.js inside an iframe (`yuusuke-theta.vercel.app`, with a rigged GLB character, Blender camera and post FX). This is the same layout and motion in raw WebGL2 with no library.

## What the original actually does
These values were read from its `updatePanels()` / `buildPanels()` and the `panelSettings` defaults.

1. **Three rings, funnel-shaped**:
   - The 13 panels are dealt round-robin into 3 rings (5/4/4).
   - Ring l has radius `4 + 2l` and height `1 + 2l`. The outer rings are both wider and higher, which is what makes it read as a tornado funnel.
   - Per panel, seeded noise (`frac(sin(n·127.1+311.7)·43758.5453)`) varies:
     - angle ±0.075 rad
     - radius ±0.25
     - height ±0.2
     - roll ±0.075 rad
     - size ±10%
2. **Idle drift**: each ring has its own speed `±(0.6 … 1.4) · 0.1 rad/s`. The sign alternates per ring, and each ring adds a slow sine sway (amplitude 0.35–0.85 rad, frequency 0.4–0.9).
3. **Scroll = tornado**:
   - Wheel: `spinVelocity += deltaY · 0.0008`.
   - Each frame: `spinOffset += v`, then `v *= 0.8`.
   - Each panel gets `+spinOffset` on even rings and `−spinOffset` on odd rings, so neighbouring rings whip past each other in opposite directions.
   - One mouse notch (100px) adds about 0.4 rad in total. A fast trackpad flick adds several full turns, which then ease out.
   - Touch: 0.0006 rad/px.
4. **Panels face the center and are curved along their ring**.
   - Textures read correctly from outside the ring (the camera side) and appear mirrored on the far side. The original does the same ("LA POSTAL" appears mirrored).
5. **Intro burst (3.5 s)**:
   - Panels fly out from the center: radius × (easeOutCubic(g) + 1.5·sin(πg)), which overshoots and is then blended back to 1 with smootherstep(.6, 1).
   - At the same time the rings spin 3 turns and the panels rise from the floor.
   - The panels scale in over the first 20%.

## How it is built here
- **One strip mesh** (32×1 segments) is shared by all panels. The vertex shader bends it: `angle = θ + localX / R`, so every panel sits exactly on its ring cylinder. No per-panel geometry and no matrices per panel.
- **Depth sorting**: panels are sorted far → near each frame. Each one is drawn twice:
  - a **halo pass**: 16% larger, additive, alpha = `exp(−16 · distance outside the rectangle)`. This is a cheap stand-in for the original's bloom.
  - the **textured panel**.
- **Textures**:
  - Each image is cover-cropped onto a 1024×576 canvas, with a thin website-like top bar and label. Mipmaps are on.
  - A dark placeholder shows until the image loads.
- **Scene**:
  - A red radial floor disc with the figure's shadow.
  - 900 point stars.
  - A billboard figure: a transparent cut-out (`figure` option); falls back to a drawn silhouette.
- **Camera**: `pos [0, 7.4, 8.6] → target [0, 2.4, 0]`, fov 60, matched to the original framing. In portrait it pulls back so the widest ring fits.

## Usage
```html
<link rel="stylesheet" href="motion.css">
<div class="st" data-motion style="position:fixed; inset:0"></div>
<script src="motion.js"></script>
<script>
  const t = ScreenTornado.mount(document.querySelector("[data-motion]"), {
    images: ["work-1.webp", "work-2.webp" /* … */],
    labels: ["Project one", "Project two"],
    figure: "person.png"            // optional transparent PNG
  });
  t.spin(0.5);   // kick the tornado from code (rad/frame)
  t.replay();    // replay the intro burst
  t.destroy();
</script>
```

| Option | Default | Purpose |
| --- | --- | --- |
| `count` / `rings` | `13` / `3` | Panels and rings |
| `radius` / `radiusGrowth` | `4` / `2` | Ring radius and growth per ring (funnel width) |
| `baseHeight` / `heightStep` | `1` / `2` | Ring height and rise per ring (funnel height) |
| `panelWidth` | `2.4` | Panel width in world units (16:9) |
| `rotateSpeed` | `0.1` | Idle drift speed |
| `wheelSensitivity` / `touchSensitivity` | `0.0008` / `0.0006` | rad per px |
| `damping` | `0.8` | Spin velocity kept per 60 fps frame (higher = longer tornado) |
| `burst`, `burstDuration`, `burstTurns`, `overshoot` | `true`, `3.5`, `3`, `1.5` | Intro |
| `camera` | `{ pos, target, fov }` | Framing |
| `floorColor` | `[.86, .31, .27]` | Floor glow (linear RGB 0–1) |
| `figure` / `figureHeight` | `null` / `1.9` | Center cut-out |
| `gain` | `1.1` | Panel brightness |

## Reuse ideas
- **Portfolio or case hub**: one screen per project. Add a click test (raycast to the angle) to open a case.
- **Product in the center** instead of a person, with screens showing features: a "product universe".
- **Funnel shape**:
  - `radiusGrowth 0` and `heightStep 0` give one flat carousel.
  - A negative `radiusGrowth` gives an inverted funnel (vortex down).
- Drive `t.spin()` from page scroll velocity (Lenis) instead of the wheel, so it works in a normal scrolling page.

## Notes
- The wheel is captured inside the element (`preventDefault`), so this is meant as a full-screen hero, like the original.
- Photos reused from the library (`zoom-field`). The figure (`assets/figure.webp`) is a Higgsfield GPT Image 2.6 transparent render (high, 2K, 2 credits); source PNG in `_raw/screen-tornado/`. Without `figure`, a drawn silhouette is used.
- Not included: the original's rigged character animation, shockwave and particle burst, chromatic glitch and bloom post-processing, and the "cases" route where the panels gather into a small tilted ring.
- `prefers-reduced-motion`: no intro and no idle drift. Scroll still spins the rings.
