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

Theme: `--pw-paper`, `--pw-ink`, `--pw-muted`, `--pw-font`, `--pw-mono`.

## Notes
- The demo uses 14 library photos. The HUD, nav, and "guest" cursors in `index.html` are decoration only (mimicking the original site's multiplayer presence) and are not part of the motion.
- Wheel events inside the container call `preventDefault`, so this motion is meant to be full-screen like the original.
- `prefers-reduced-motion`: no smoothing, text swaps instantly; input still works.
