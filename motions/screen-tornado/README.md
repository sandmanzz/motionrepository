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
| `input` | `true` | Wheel, touch and drag on the root spin the rings. Turn it off when something else does (a lever) |
| `maxSpin` | `Infinity` | Cap on the spin velocity, rad per 60 fps frame |
| `onTap(event)` | `null` | A press that did not become a drag |
| `onFrame(dt, state)` | `null` | Runs before every render |
| `layout(panel)` | `null` | Edits a panel's `ring`, `angle`, `radius`, `y` once, on mount |
| `scene` | `"screens"` | `"solid"` = lit ribbons or cloth on a transparent page, no stars, floor, figure or glow |

The options from `input` down were added for the variants. Their defaults leave the original unchanged.

### Solid scene
Only used with `scene: "solid"`. The rings, sway, spin and burst are the same code; only the drawing differs.

| Option | Purpose |
| --- | --- |
| `place(panel, pose, state)` | Called for every panel on every frame. `pose` arrives with the engine's `th` (angle), `radius` and `y`; the callback fills in the shape. `state` has `dt, spinVel, spinOffset, clock, burst, reduced` and the burst factors `grow, rise, appear` |
| `solids` | Turned props that wear a picture (a waistband): `{ points: [[radius, y], …], texture, round, squash, rough, ghost, unseen, yaw, y, scale, alpha }`. `rough` 0 is glossy, 1 is matt; `ghost` casts no shadow, `unseen` casts one and is not drawn (the shadow of a cut-out). The last four can be changed at any time through `api.solids` |
| `cards` | Photographed cut-outs that always face the camera, at any depth: `{ image, at, w, h, pivot, turn, sx, sy, push, alpha, tint }`. `pivot` is the share of width and height from the lower left that stands on `at`; `push` moves only the place in the depth order, so the back and the front of one bowl can stand behind and before what is in it. Every field is live |
| `floor` | `{ y, size, alpha, tint, contact: [radius, strength] }`: an invisible floor that takes the shadows and hides what is below it; `contact` darkens it round the axis. Live as `api.floor` |
| `photo` | `{ image, box: [left, bottom, width, height] }`: a photographed cut-out standing on the axis. `api.photo(image)` swaps the picture |
| `shadow` | `{ at, reach, blur, strength }`: what the shadow map covers and how soft it is |
| `light` | `{ dir, sun, sky, ground }` in linear light; `sun` may go over 1 |
| `thread` | Colour of the drawn seams on cloth |
| `camera` | Also takes `shift: [x, y]` (moves the picture, in units of half the screen) and `up` (tilts it). The portrait pull-back is off |

A pose is a segment between three points (start, middle, end), as `R` (radius), `Y` (height) and, for ribbons, `T` (thickness), over an `arc` around `th`:
- `kind: "tube"`: wears the photograph given to `api.skin(image)`, one rope unrolled so that a row is an angle round it; `rope [start, end]` is the stretch of the picture in tiles. `cap [start, end, length]` rounds the ends off, `flute [depth, count, phase start, phase end]` raises ridges that should fall on those in the picture, two grades `colA`/`colB` recolour it with `mix [share at start, share at end, twist start, twist end]`, `ao`, `ghost`.
- `kind: "cloth"`: `R` and `Y` run from the top edge to the hem. `fold [depth, count, phase, offset]`, `twist` (the hem lags behind, rad), `local` (the panel's own angle, so folds run on over the seams), `tex`, `crop [scale u, scale v, offset u, offset v]`, `lining` (seen from below), `hi` (marks the chosen panel).
- Both: `bend [x, z, stretch, from height]` with `bendDir` (1 above, −1 below that height), and `hide`.

API next to `spin`, `replay` and `destroy`: `turn(rad)` (rigid, no inertia), `idle(rate)` (0 eases the drift and sway to a stop), `panels`, `add(panel)`, `remove(panel)`, `solids`, `skin(image)`, `card(options)` / `uncard(card)`, `texture(source, repeat, cutout)` (`cutout` for a card made later), `camera(cam)`, `project([x, y, z])` → px, `pick(clientX, clientY)` → the cloth panel under a point.

## Variants
Flip between them with the floating switcher or `?v=original`, `?v=food`, `?v=fashion`.

| Variant | Concept | What changes |
| --- | --- | --- |
| Original (`?v=original`) | Portfolio hero: project screens orbit a figure, scrolling spins them into a tornado. | Rebuild of the Yuusuke home scene. |
| Food (`?v=food`) | Patty Club, "The swirl". The funnel stands on its head under a soft-serve nozzle. Hold the red lever and its ribbons whirl down, ring by ring, and join into one rope in a waffle bowl. The spin comes from the pull and eases out; every ribbon that lands nudges the pile and the last one makes it wobble. Swap flavour on the way and both run side by side for two turns. A strawberry, two fries or a chilli drops on top. Then the machine lifts out of the picture and the bowl is handed over with a name made from what is in it, and a price. | The panels are used up: they leave the funnel and become the product. Each landing is the intro burst for one panel. |
| Fashion (`?v=fashion`) | Second Seam, "Give it a twirl". The rings are the three tiers of a skirt cut from remnants, on a dress form. Drag, scroll, use the arrow keys or press "Twirl it": the tiers turn against each other, lift one after another and fall back with a sway, and a tape shows the hem's height. At full twirl you look up under the hem and find the darned hole. Click a panel to sew in the remnant you hold. "Make it up" lets the skirt come to rest beside a maker's card with exactly the remnants used, to reserve. | Spin speed drives the shape: ring radius and height are the result, not a setting. |

Keyboard:
- Food: hold Space, Enter or ↓ on the lever; 1–4 swap flavour without letting go. A plain click (as assistive tech sends) pours about a turn. Focus moves to the toppings, then to the name, and back to the lever on restart.
- Fashion: on the skirt, ← → spin, ↑ ↓ choose a tier, Enter sews into the panel in front (marked while you do this). Focus moves to the card and back.

`prefers-reduced-motion`: nothing moves by itself. Ribbons appear in place while the lever is held. The skirt turns with the hand and stops with it, and "Twirl it" becomes "Lift the hem", which shows the flared skirt as a still. Both endings work.

Without WebGL2 both variants show one plain sentence instead of controls that turn nothing.

How the shapes work:
- **Rope**: `ropeRadius(s)`, `ropeWidth(s)` and `ropeHeight(s)` describe the finished swirl; the height is the running sum of the width, so turns always touch. Ribbon *i* covers `s = i … i + 1`. In the air the same ribbon sits in the funnel at `(i − poured) / 5` turns above the pile.
- **Skin**: every ribbon wears one photograph of piped soft serve. The ridges of the mesh run at the slope and phase of the ridges in the picture (6 per turn), so relief, light and shadow agree. Strawberry, chocolate and honeycomb are colour grades of that vanilla.
- **Flare**: `F = v² / (v² + .0021)`, and each tier is a spring (stiffness 70, 40, 24) towards a mix of `F` and the tier above. A tier's angle goes from 34°, 23°, 16° to 64°, 84°, 101°, and its end is the next tier's start.
- **Camera**: it drops as the hem rises, so that you look under it. The intro is seen from above and keeps the secret.

## Reuse ideas
- **Portfolio or case hub**: one screen per project. Add a click test (raycast to the angle) to open a case.
- **Product in the center** instead of a person, with screens showing features: a "product universe".
- **Funnel shape**:
  - `radiusGrowth 0` and `heightStep 0` give one flat carousel.
  - A negative `radiusGrowth` gives an inverted funnel (vortex down).
- Drive `t.spin()` from page scroll velocity (Lenis) instead of the wheel, so it works in a normal scrolling page.

## Notes
- The wheel is captured inside the element (`preventDefault`), so this is meant as a full-screen hero, like the original.
- Variant assets, all from photographs:
  - Food: `head`, `lever-rod`, `lever-ball` (one photographed soft-serve head; the lever is cut out as its own piece so it tilts, and the steel behind it is filled from the plate beside it), `bowl-back` and `bowl-front` (one photographed waffle bowl, split at its rim so the ice cream stands in it), `rope` (piped soft serve, 8 ridges per 1024 × 160 tile), `top-strawberry`, `top-fries`, `top-chilli` (toppings), `pick-*` (crops of a photographed swirl in the four grades).
  - Fashion: `form` (dress form, a stretch of its shaft taken out), `waistband` (corduroy waistband), `fab-*` (cotton and satin cropped from the `outfit-loader` looks), `tex-darn` (from `pack-rings`), `tape` (photographed tape cloth and brass end, printed scale).
- Food and Fashion wait until their pictures are decoded, 2.5 or 3 seconds at most, before the intro plays.
- To use a food or fashion version, copy its block from `variants.js` with the helpers above it, its rules from `variants.css`, and `motion.js`/`motion.css`. `switcher.*` is demo chrome.
- Photos reused from the library (`zoom-field`). The figure (`assets/figure.webp`) is a Higgsfield GPT Image 2.6 transparent render (high, 2K, 2 credits); source PNG in `_raw/screen-tornado/`. Without `figure`, a drawn silhouette is used.
- Not included: the original's rigged character animation, shockwave and particle burst, chromatic glitch and bloom post-processing, and the "cases" route where the panels gather into a small tilted ring.
- `prefers-reduced-motion` (original): no intro and no idle drift. Scroll still spins the rings.
