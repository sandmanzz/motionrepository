# Pack Rings

Source: [Delta Cafés](https://deltacafes.com/en), home page, "Delta Quiz" section (`QuizWrapper` Vue component, GSAP).

Three concentric rings of coffee pouches surround the quiz headline. They are not scroll-scrubbed. They zoom outward from the centre like an endless tunnel and turn as they go: small rings turn fast, big rings slow down. The mouse wheel pushes the zoom forward or back, hovering the CTA spins everything up, and clicking it gives one big "breath". What reads as "the radius working when I scroll" is the wheel driving the rings outward.

## How it works (numbers from the original code)
1. **Rings.** There are 3 rings with 18 slots each. Slot *i* is turned `i·20°` and pushed out `translateY(−36.75vw)` (529 px at 1440). Below 1290 px it is `−39vw`, below 1024 it is `min(−47.5svh, −45vw)`, and below 744 it is `min(−44.5svh, −64vw)`. The pack inside is turned back by `−i·20°`, so every pouch stands upright.
2. **Zoom (the tunnel).** Each ring has its own timeline: `scale .85 → 2.05`, linear, 12 s, repeating. The three rings start at progress 0, .33 and .66, so a new ring is always being born in the middle.
   - Packs rise `y 2.5vw → −7.5vw` (power1.in) over the same 12 s.
   - They also arrive from `blur(4px) opacity 0` to sharp over the first 2 s (power1.in).
3. **Spin.** Each ring turns −360° per 120 s. The pack wrapper turns +360° on the same timeline, so the radial angle stays fixed.
   - Each pouch rocks 0 → ±10° → 0 → ∓10° → 0, in four 15 s linear legs, with a per-index phase.
   - Rings 0 and 2 rock + first; ring 1 rocks − first.
4. **Speed.** Spin `timeScale = 1 + time·(1 − p)²`, where `p` is the ring's zoom progress and `time = hover + wheel`.
   - Base `time` is about 2, so a fresh ring (scale .85) turns about 3× faster than one about to leave (scale 2.05). Measured: about −7.5°/s at scale .94, −4.8°/s at 1.33 and −3.3°/s at 1.73.
   - The zoom itself is not time-scaled.
5. **Wheel** (window `wheel`):
   - Each event adds `v += deltaY / innerHeight · .0075`.
   - Every tick, `progress += clamp(v·dr, ±.0225)` with `dr = dt·120`, and `wheel time = 1 + that clamp·1000`.
   - `v` then decays `×.93` per 1/120 s.
   - Scrolling up runs the tunnel backwards.
   - Quirk kept on purpose: `v` never reaches 0. It rests at ±0.0001, so the idle zoom is about 14 % slower after an upward wheel (0.071/s) than after a downward one (0.095/s). The original's measured idle rate (0.0713 progress/s) matches this exactly.
6. **Intro and CTA.**
   - The whole field scales `.1 → .92` (power2.out, 3 s) and fades in (power3.inOut, 3.5 s).
   - CTA hover: `hover time → 24` over .5 s (power1.inOut), back to 0 after .66 s over 1 s, and the field settles to scale 1 over 1.94 s.
   - CTA click: a wheel-like curve `−35 → +50 → 0` over .375 s, .625 s and 2.5 s.
7. **Sizes.** A pack is `clamp(80px, 67.2px + 3.28vw, 123px)` wide (114 px at 1440) and `34px + 7.41vw` tall (141 px). The field sits `clamp(45px, …, 75px)` below centre.

### Differences from the original
- No GSAP. One rAF loop steps the same timelines with real `dt`; GSAP's `deltaRatio(120)` becomes `dt·120`.
- The pouches are drawn in code (`packs.js`, 9 fictional "Stock Roast" origins) instead of product photos.
- The loop pauses off-screen.
- Touch drag on the section also pushes the tunnel; the original only listens to `wheel`.
- `prefers-reduced-motion`: the rings are drawn once at rest, with no loop, wheel or intro.

## Using it in a project
1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html` (any section works; its children sit above the rings).
3. Load `motion.css` and `motion.js` (plus `packs.js` only for the demo pouches), then:
```html
<script>
  const rings = PackRings.mount(document.querySelector("[data-motion]"), {
    packs: [{ src: "pack-1.webp" }, { src: "pack-2.webp" } /* … */],   // or PackRingsPacks()
    cta: document.querySelector(".demo-cta")
  });
</script>
```
Section background: `--pr-bg` (default `#f5ebdd`).

## Options
| Option | Default | Purpose |
| --- | --- | --- |
| `packs` | `[]` | `{ src }` or `{ canvas }`, cycled to fill every slot (ring *r* starts 3 packs later) |
| `perRing` / `rings` | `18` / `3` | Slots per ring, number of rings |
| `phases` | `[0, .33, .66]` | Starting zoom progress per ring |
| `scaleFrom` / `scaleTo` | `.85` / `2.05` | Zoom range |
| `zoomDuration` / `spinDuration` | `12` / `120` | Seconds per zoom pass and per full turn |
| `tilt` | `10` | ± degrees each pouch rocks |
| `radius(w, h)` / `packSize(w)` | original breakpoints | Ring radius and pack box in px |
| `yFrom` / `yTo` | `.025` / `−.075` | Rise per pass, × viewport width |
| `wheel` / `wheelClamp` / `damping` | `.0075` / `.0225` / `.93` | Wheel gain, max step per tick, decay per 1/120 s |
| `hoverBoost` | `24` | Spin time while the CTA is hovered |
| `cta` | `null` | Element: hover = spin-up, click = breath |
| `intro` | `true` | Scale/fade the field in on mount |

API: `{ destroy(), boost(), breathe(), seek(t), state() }`. `seek(t)` renders as if *t* s passed with no input, and `state()` returns each ring's progress, scale and angle.

## Assets
None. The pouches are canvas drawings in `packs.js`. No Higgsfield credits were used: the account's free plan refused the image model.
