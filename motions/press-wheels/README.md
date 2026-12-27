# Press Wheels

The [Carter Ogunsola](https://carterogunsola.com/) homepage as a **printing press**. The left wheel carries project cards ("proofs"), the right wheel carries logo plates ("dies"). They touch in the middle (the nip, where the headline sits) and turn together like gears.
The original is three.js with very detailed shaders. This is CSS 3D with no libraries, using the layout and input numbers from its code.

## How it works
1. **Space**: camera fov 30° at z 3.2, so the visible height is 1.715 units and `1 unit = screen height / 1.715` px. CSS `perspective = 3.2 × unit`.
2. **Wheels**: radius 1.14. The left wheel center is at `−(visibleWidth/2 − 0.42·R + R)`, the right wheel is mirrored. Both wheels are tilted (X −5°, Y ±14°).
3. **Items on the wheel**:
   - **Left**: cards at `(cos θ, sin θ)·R` with rotation θ (they turn with the wheel).
   - **Right**: plates at angle `π − θ`. Because `sin(π − θ) = sin θ`, the left and right vertical positions are **always equal**. That is the gear feel.
4. **Slots**: 9 per turn (40°). Relative position `n = wrap(i + B/Z)`. Items beyond ±4 slots fade out. The active item (n≈0) grows 1.6×, moves slightly toward the center (drift 0.15), and is not dimmed (the others are −22%).
5. **Input**:
   - Notched mouse wheel (|deltaY| ≥ 60, gap > 40 ms) → exactly one item.
   - Trackpad → continuous `0.0011 rad/px` (capped at half a notch at the start of a gesture).
   - Drag (vertical + horizontal) → `0.0034 rad/px`, plus a flick `Wt·90·0.0034·0.02` on release.
   - Arrow keys ↑↓←→ move one item, Enter opens, Esc closes.
6. **Settling**: after 260 ms without input, the target angle lerps to the nearest detent (0.24/frame). The rendered angle lerps again toward the target, so the stop is soft and always exact.
7. **Sense of speed**: inactive cards are skewed by rotation speed and dimmed while moving fast (a stand-in for the original "cloth" shader that bends and flutters).
8. **Active card hover**:
   - A radial sheen follows the cursor (`mix-blend: screen`).
   - The photo shifts with parallax ±5px.
   - **Light ring**: a thin edge + one orbiting glint (rotating conic-gradient) + a wide glint at the corner nearest the cursor. This is the "PS5" anatomy from the original site.
9. **Click**:
   - Active card → **opens**: the card moves to the center, upright, ±62% of screen width; video plays if `item.video` exists; other items fade out.
   - Any other item (card or plate) → the wheel rotates to that item via the shortest path.
10. **Center "drum" text**: number, title, and chips swap letter by letter. The new line rolls in (rotateX + translateY) and the old line exits in the opposite direction, following the rotation direction. There is also a live region for screen readers.

## Usage
```html
<link rel="stylesheet" href="motion.css">
<div id="wheels" style="position:fixed; inset:0"></div>
<script src="motion.js"></script>
<script>
  const w = PressWheels.mount(document.getElementById("wheels"), {
    items: [{ title: "Clay", collab: "w/clay", year: 2026, mono: "CL", img: "clay.webp", video: "clay.mp4", href: "/clay" } /* … */],
    onOpen: (item, i) => {}
  });
  w.go(3); w.open(); w.close(); w.destroy();
</script>
```

To use a food or fashion version, copy its block from `variants.js` and its rules from `variants.css`; food also needs `sides.js` and the `bite-*`, `pot-*`, `drop-*`, `tray-*`, `skewer` and `kraft` assets, fashion needs `garments.js` and the `rail-*` and `rack-*` assets. `switcher.*` is demo chrome.

## Variants
Flip between them with the floating switcher or `?v=original`, `?v=food`, `?v=fashion`.

| Variant | Concept | What changes |
| --- | --- | --- |
| Original (`?v=original`) | Studio portfolio as a printing press. Project cards left, logo plates right, headline at the nip. | Rebuild of the Carter Ogunsola homepage. |
| Food (`?v=food`) | Patty Club, "Dip school". The pair is turned by 90°: eight sides hang on steel skewers from a yellow enamel tray above, twelve pots of six sauces ride a red one below. Hold or lock a wheel and only the other one turns. Press at the nip and the side plunges into the pot and comes up coated; the drums give that exact pairing its name and verdict (48 of them). Keep three and the wheels roll apart on a dip box with a price. | Vertical nip, independent wheels, a physical action at the nip, a collection as the ending. |
| Fashion (`?v=fashion`) | Second Seam, "The swap rails". Two round steel clothes racks, garments swinging on their hangers. They are geared by value: turn either rail and the other brings round the piece worth the most nearly the same. "Swap" makes the two garments cross over and hang on each other's rail. Any difference is shown in the sum and settled on the swap slip, with drop-off details. | Horizontal rings, a gear with a changing ratio, items that change wheels, a two-way trade as the ending. |

**Keyboard.** The wheels are one slider: arrows turn, Enter presses at the nip (dip, or swap). Locks, "Keep it", the kept dips (press to take one out), and the endings are real buttons. Focus moves to the box or slip at the end and back to the main button on restart. Without a keyboard: wheel, drag, click any item to bring it round, or hold one wheel with a finger and drag the other.

**`prefers-reduced-motion`.** No roll-in, swing, plunge or crossing: the wheels step, the dip and the swap happen at once, and both endings work.

## Main options
| Option | Default | Meaning |
| --- | --- | --- |
| `slots` | `9` | Items per turn |
| `radius` / `overlap` | `1.14` / `0.42` | Wheel size and how far the wheels reach into the screen |
| `cardW` / `focusS` | `0.7` / `1.6` | Card width (units) and active card scale |
| `plateW` / `plateScale` | `0.24` / `1.45` | Plate size and active plate scale |
| `tiltX` / `tiltY` | `-5` / `14` | Wheel tilt (degrees) |
| `wheel` / `drag` | `0.0011` / `0.0034` | rad per px |
| `damp` / `calm` | `0.08` / `260` | Rotation smoothness, pause before settling (ms) |
| `drift` / `dim` / `shear` | `0.15` / `0.22` / `9` | Active card shift, dimming of other items, skew per velocity |

Options for other layouts. They are off by default and leave the original unchanged:

| Option | Default | Meaning |
| --- | --- | --- |
| `place(k, dt)` | `null` | Switches the built-in drawing off. Called per item per frame with `{ el, side, i, item, n, f, vis, th, spin }`: distance from the nip in notches, focus 0–1, visibility, angle (rad), wheel speed (rad/s). You write the transform |
| `renderA(item, i)` / `renderB(item, i)` | `null` | Return the element for the first / second wheel (required with `place`) |
| `itemsB` | `null` | Items of the second wheel, any number (at least `slots` if the whole turn is visible) |
| `gear(side, i)` | `null` | Index on the other wheel that belongs to item `i`. Between notches the other wheel travels between the two matches, so one notch can turn it by 0, 1, 2 … |
| `brake` | `false` | Press and hold a wheel (or keep a finger on it) and only the other one turns |
| `start` / `intro` | `0` / `0` | First active item, and notches to roll in from |
| `input` | `root` | Element that listens to wheel, pointer and keys |
| `sideAt(x, y)` | `null` | Which wheel is under the pointer (0 or 1); needed by `gear` and `brake` |
| `dragPx(dx, dy, side)` | `dx - dy` | Pixels of turn for a drag |
| `touch` | `0` | rad per px for fingers; 0 = one notch per 90 px |
| `wheelX` | `false` | Sideways scrolling turns too |
| `label` | `"Projects"` | Accessible name |
| `onMeasure(w, h, { stage, wheels })`, `onFrame(dt)`, `onActive(iA, iB, dirA, dirB)`, `onPick(side, i)`, `onBrake(side, refused)` | `null` | Hooks |

API: `{ go(i, side), turn(notches, side), open, close, lock(side), freeze(bool), exchange(a, b), still(), tune(options), angle(side), active(side), destroy }`. `exchange` moves item `a` of the first wheel and `b` of the second onto each other's wheel, elements included.

`PressWheels.drum(node, axis)` returns `set(text, dir)`, the rolling text on its own; give the node the class `pw__drum`. Axis `"x"` rolls sideways.

Theme: `--pw-paper`, `--pw-ink`, `--pw-muted`, `--pw-font`, `--pw-mono`.

## Notes
- The demo uses 14 library photos. The HUD, nav, and "guest" cursors in `variants.js` are decoration only (mimicking the original site's multiplayer presence) and are not part of the motion.
- Wheel events inside the container call `preventDefault`, so this motion is meant to be full-screen like the original.
- The variants fill the screen and need about 560 px of height.
- `prefers-reduced-motion`: no smoothing, text swaps instantly; input still works.

## Assets
No Higgsfield credits were used for the variants.
- `w*.webp`: the 14 library photos of the original.
- Food: `bite-*` (the sides), `pot-*` (the sauces), `kraft.webp` (the ground of the box) are photos. The near half of a pot is the same photo, cut along its sauce, so a side sinks into it. `drop-*` (the splash) are cut from the sauce in the same photos. `skewer.webp` is a steel rod with its swivel; it is longer than you ever see, so it stays behind the tray while a side is dipped.
- Both wheels are one photo of an enamel tray, `tray-ketchup.webp` and `tray-mustard.webp`, taken apart into what may turn and what may not. The tray with its light stands still. `tray-marks.webp` (chips, scratches) and `tray-letters.webp` (lettering worn like print on enamel, left out on small screens) turn. `tray-window.webp`, the window reflected in the red one, lies still on top. `tray-slot.webp` is the same tray in white, for the three places at the top right.
- The sauce on a dipped side is computed once per pairing by `sides.js` (about 7 ms) from the photo of the side: its outline, crumbs and edges become a height map that is lit from the upper left.
- Fashion: `rail-*.webp`, one photo per garment on a wooden hanger, all in the same 300 : 440 box with the hook at the top centre; trousers and skirts hang from photographed pegs. `garments.js` makes the edge-on view and the haze silhouette from the same photo, and hangs the price tag.
- The racks are one photo, cut into `rack-ring.webp` (the whole ring, behind the garments), `rack-front.webp` (its near half, over the hooks), `rack-pole.webp` and `rack-base.webp`. `RACK` in `variants.js` holds the camera of that photo (radius, tilt, perspective, thickness of the tube); the garments are placed with the same numbers, so every hook rides on the photographed tube. Measure it again if you change the photo.
- Both variants wait until their pictures are decoded, at most 3 s.
