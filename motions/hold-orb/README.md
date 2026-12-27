# Hold Orb

Source: [tesseract.postminimal.agency](https://tesseract.postminimal.agency/), the "threshold" intro (Postminimal, three.js r186 WebGPU + TSL).

A single point of light on a dark screen. Press and hold the pointer, or hold the space bar, and the point brightens, then unfolds one dimension at a time: **point → line → square → cube → tesseract**. Each step latches with a click. Let go early and it slips back down, but never below the last shape it reached. Once fully unfolded, the shape slowly turns through the fourth dimension.

## Shape variants
The three regular polytope families that exist in every dimension. Pick one with the floating switcher in the demo, `?v=<id>`, `options.shape` or `orb.setShape(id, copy)`:

| id | Unfolds as | Edges | Built how |
| --- | --- | --- | --- |
| `tesseract` (default, the original) | point → line → square → cube → **tesseract** | 32 | every vertex pulled along a new axis (8 edges per axis) |
| `simplex` | point → line → triangle → tetrahedron → **5-cell** | 10 | each new vertex rises out of the centroid of the previous ones (regular, edge 1.5) |
| `orthoplex` | point → line → diamond → octahedron → **16-cell** | 24 | two vertices ±0.78 on each new axis, joined to every vertex that is not their opposite |

- **Switching:** if something is unfolded, `setShape` folds it back to a point first (the replay spring), then the new shape takes over and the prompt returns.
- **Future edges:** for the simplex and orthoplex, the edges of a dimension that has not unfolded yet sit as spokes to the centre. From the 2D stage on, they are dimmed to 6 % and brighten as their axis unfolds, so a triangle reads as a triangle and not yet as a tetrahedron.
- **Brightness:**
  - Those two shapes light fewer edges per stage, so their lit edges are boosted: simplex ×1.67 / ×1.25 at levels 2 / 3, orthoplex ×4 / ×1.6.
  - Their final shapes are dimmed (×0.5 / ×0.85), so every stage averages the same brightness as the tesseract. Measured on the canvas: mean lit value 81–96 for all 12 stages.
- **Tilt:** both get a stronger base tilt (`[yz, xz]` = `[1.12, −0.38]` and `[0.72, −0.5]`), so the third axis rises up the screen instead of straight at the camera.

## Concept variants (Food, Fashion)
Two brand objects sit in the same switcher (`?v=food`, `?v=fashion`). The ratchet, timings (1.1 s per stage), glow pipeline and sound engine are unchanged; each stage pulls a **brand object** out of the point. The light only throws sparks (short segments tagged by stage); the object itself is made of photos that develop out of the glow (`onFrame`, see below).

Same silk, different garment: what holding *produces* on the page changes. The centred stanza is removed and a variant panel reacts to `onLatch` / `onComplete` (`variants.css`):

| | Original | Food — "Ticket printer" | Fashion — "Repair card" |
| --- | --- | --- | --- |
| Object built by holding | tesseract (point → line → square → cube → 4D) | a double smash burger, one photo per layer: patty → cheese → bun, lettuce, second patty and pickles → top bun lands and the stack closes | a mended linen shirt: needle → darned patch → pearl button → the shirt appears and the three settle on it |
| What each latched stage does | adds a line of the stanza in the centre | **prints a line** on a receipt hanging from a printer slot at the top | **ticks a step** on a repair card beside the object |
| What completion does | finale line | **ORDER UP** stamp + "Add to bag" | **Mended** stamp |
| Room / sound | near-black, neutral chord | warm grill brown, brighter major chord | indigo, soft sines |

"Fold it back" resets the panel.

How the photos follow the hold (`BURGER`, `SHIRT` and `follow()` in `variants.js`):
- Each piece has a `stage`; its own progress is `clamp(level − stage + 1, 0, 1)`. Because it reads the shown level, letting go too early pulls the piece back into the dark.
- Every piece is two copies of one photo: a bright, blurred one that shows first (0 → 0.4, gone by 1) and the sharp one over it (0.22 → 0.86). Only `transform` and `opacity` change per frame.
- Until the last stage the layers stay apart (`open`); from level 3 to 4 they close up (burger) or travel to their place on the shirt (`to`).
- Behind it sits a blurred photo of the place (`.ho-room`, `assets/room-*.webp`, blend mode screen). Its opacity is `0.5 + 0.45 × ease(level / 4)`, so the room lights up as you hold.
- The cursor parallax of the camera moves nearer pieces further. `prefers-reduced-motion` switches off the idle sway.

## How it works

### 1. The ratchet (`Unfolding`, ported number for number)
| | Value |
| --- | --- |
| Hold speed | `pull += dt / 1.1`: 1.1 s per dimension, 4.4 s for all four |
| Latch | `while (pull ≥ latched + 1) latched++` → `onLatch(n)`, tick sound, next stanza line |
| Release | `pull = max(latched, pull − 0.3·dt)`. Progress inside the current step drains; finished steps stay |
| Slip | If `peak > latched + 0.1` when the pull reaches the latch again → falling-pitch sound |
| Shown level | `target = latched + smoothstep(pull − latched)`; spring k 220 / c 16 (sub-stepped at 240 Hz). While holding the spring **snaps** to the target; after release it springs. It is never shown below `latched` (a floor bounce keeps 25 % of the velocity) |
| Fold back (replay) | Same spring retuned to k 26 / c 9, target 0 |

**Only hold duration matters.** Dragging does not change anything in this phase (the original only uses drag later, to turn the finished universe).

### 2. The shape (vertex shader, no buffers)
Every particle is derived from `gl_VertexID` with an integer hash, as in the original's compute shader:
- `edge = id / pointsPerEdge` (32 edges = the 32 edges of a tesseract), `axis d = (edge % 32) / 8`, `corner bits f = edge % 8`.
- Per axis `e`: `n = clamp(level − e, 0, 1)`. The coordinate is `l·n` along the particle's own axis (`l ∈ [−1, 1]`) and `±n` (the corner sign) on the other axes. Position = that × 0.5.
- While an axis has not unfolded yet, its particles also sit in a soft 4D ball of radius `0.042 · (0.9 + 0.4·breath)`, with `breath = 0.5 + 0.5·sin(1.35·t)` only while `level < 1`. That ball is the "dot".
- 4D orientation: the original intro pose, `xz −0.62` then `yz +0.46`. After completion, an added `xw` + `zw` spin makes the inner cube turn inside out.
- 4D → 3D: `p = xyz · 1.8 / max(1.8 − w, 0.035) · 0.95`.
- Camera: fov 38°, distance `max(5.7, 1.35 / (tan 19° · aspect))`, ±0.09 rad / ±0.06 rad parallax from the cursor (critically damped, ω 4).
  - Wide screens (aspect ≥ 1.15): NDC x shifted by −0.26, so the point sits at **37 % of the width**, the same as the original's film offset.
  - Narrow screens: the look-at drops by `0.36 · smoothstep(0.4, 2.4, level)`, so the shape rises above the text.

### 3. Why the dot "grows"
- Brightness factor `0.3 → 1.9` over `smoothstep(0, 1.4, level)`, about 6×.
- Visible fraction `0.08 → 1` over `smoothstep(0.35, 2, level)`. The per-particle brightness is divided by that fraction, so the total energy stays constant while particles appear.
- Thousands of additive sprites (`exp(−7r²)`) overlap in a few pixels, so the HDR sum saturates. The bloom and the AgX roll-off turn the extra energy into a wider white core and halo. Then the line starts to stretch out of it.

### 4. Post (composite pass)
- HDR (RGBA16F) scene
- 6-level bloom: 13-tap downsample, then tent upsample; strength 0.55
- Radial chromatic aberration 0.03
- AgX tone map
- Vignette `mix(1, smoothstep(1.05, 0.2, r), 0.55)`
- Dark "room" gradient (centre ≈ #0d0d0e → edge ≈ #020202)
- Animated grain

### 5. Cursor (SVG, fine pointers only)
- **Begin** mode: a 13 px ring plus 4 tick marks, label "hold".
- **Unfolding** mode: the ring turns into **4 arc segments** (radius 20, 14° gaps). Each fills with `clamp(level − i, 0, 1)` through `stroke-dashoffset`; the active one is warm `#ffe5cf` with a 4 px halo at 28 %.
- Motion: the ring lags the dot (critically damped, ω 55), with the offset clamped to 6 px by `tanh`. Pressing scales it to 0.86 (ω 28).
- After release, the label names the next shape (`line`, `square`, …).

### 6. Text
- The prompt block sits beside the point: the first line is centred on its y, at 53.75 % of the width. On narrow screens it is centred at 68 % of the height.
- The prompt fades out once `level > 0.08`. Stanza lines then appear one per latch; older lines dim to 74 % alpha.
- If nothing has latched and the shape has settled for 1.2 s, the prompt returns.
- "Pull" transition: 0.7 s in / 0.35 s out, 8 px blur, 6 px rise.
- "Skip intro" appears after 3.5 s on screen and 0.6 s without holding.

### 7. Sound (WebAudio, no files, starts muted)
- **Chord** (MIDI 50 / 57 / 62 / 64, triangle + octave sine at 0.3): voice `e` fades in with `clamp(level − e)^1.5 · 0.055`. Its detune slides from −300 cents to 0 while you hold, so the chord "tunes up" as it unfolds.
- **Drone:** MIDI 38 at `0.03 · min(level, 1)`.
- **Latch:** a 3 ms high-passed noise click plus a sine two octaves above that voice.
- **Slip:** a sine that drops 500 cents in 0.4 s.
- **Unfold:** the chord bends to MIDI 55 / 59 / 66 / 69 and fades over about 4 s, with sub sines 38 + 50 and a 200 → 3000 Hz band-pass noise sweep over 2.5 s.

## Usage
```html
<link rel="stylesheet" href="motion.css">
<!-- markup between the MOTION comments in index.html -->
<script src="motion.js"></script>
<script>
  const orb = HoldOrb.mount(document.querySelector("[data-motion]"), {
    stanza: ["A point, pulled, becomes a line.", "…", "…", "…"],
    finale: "becomes a tesseract.",
    onComplete: () => { /* open the site */ }
  });
  // orb.seek(2.5); orb.complete(); orb.replay(); orb.setShape("simplex", { stanza, finale, labels });
  // setShape's second argument can also carry tint, room, chord, bloomChord, drone, wave, bloom, exposure
  // orb.setSound(true); orb.level; orb.shape; orb.destroy();
</script>
```
The section needs a real viewport (it is `100svh`). Markup hooks:
- `.ho-canvas`, `.ho-threshold`, `.ho-stanza`
- optional buttons `[data-ho-skip]`, `[data-ho-sound]`, `[data-ho-replay]`
- `[data-ho-ui]` on any overlay (like the demo's switcher) hides the custom cursor over it

`switcher.js/.css` are demo chrome only (the shared variant switcher); the motion itself does not need them.

## Options
| Option | Default | Meaning |
| --- | --- | --- |
| `secondsPerDimension` | `1.1` | Hold time per dimension |
| `drain` | `0.3` | Dimensions per second lost after release (down to the last latch) |
| `pointsPerEdge` | `2048` | Particle count = 32 × this, shared by all shapes. Original high tier = 4096 per edge |
| `shape` | `"tesseract"` | `tesseract` · `simplex` · `orthoplex` |
| `bloom` | `0.55` | Bloom strength |
| `exposure` | `0.7` | Tone-map exposure, tuned so the glow profile matches the original screenshot |
| `grain` | `0.018` | Grain amplitude (display space) |
| `stanza` | `[]` | One line per latched dimension, shown while unfolding |
| `finale` | `""` | Line added when the last dimension latches |
| `labels` | `line, square, cube, tesseract` | Cursor label after release (the next shape) |
| `cursorHint` | `"hold"` | Cursor label before the first press |
| `sound` | `false` | Start with sound on (browsers still need a user gesture) |
| `onFrame(level, time, azimuth, elevation)` | `null` | Called on every frame with the shown level (0 to 4, continuous) and the camera parallax in radians, so page elements can follow the hold |
| `onLatch(n)` / `onComplete()` | `null` | Callbacks. `root.dataset.dimension` also mirrors the latch |
| `shapes` | `null` | Custom objects `{ id: { segments, pose: [yz, xz], spin3d: true, scale: 1 } }`, max 64 segments each (see Concept variants) |
| `tint` | `[.905, .905, .905]` | Particle colour of the polytopes (and of segments without a colour) |
| `room` | `[[.052 ×3], [.008 ×3]]` | Room gradient colour, centre → edges (display space) |
| `chord` / `bloomChord` / `drone` / `wave` | `50 57 62 64` / `55 59 66 69` / `38` / `"triangle"` | Sound: MIDI notes per dimension, their unfolded voicing, the drone note, the oscillator type |

## Notes & differences from the original
- The original renders 131k points in a WebGPU compute shader; this version draws 65k points straight from a WebGL2 vertex shader (no compute, no buffers). Its cursor-push particle physics is only active after the intro and is not included.
- The original's next phase inflates the tesseract onto a 3-sphere (Hopf fibration, signals, music track). Here the motion ends on the tesseract spinning through w, with `onComplete` to hand over to your page, plus "fold it back" (the original's replay spring).
- The original's "Welcome back. It has been {time}" line uses a stored visit timestamp. Here the welcome line is plain markup.
- Glow calibrated against a screenshot of the original: core radius ≈ 1 % of the viewport height, halo gone by about 9 %. The point sits at x 37 % / y 50 %.
- `prefers-reduced-motion`:
  - The hold still works (it is the interaction).
  - Turned off: breathing, intro fade, cursor lag, the post-completion spin, and the text blur.
- No WebGL2: a CSS glowing dot is shown instead. The text and buttons still work, but the shape cannot unfold.
