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
- The packs are photos of ten pouches of a fictional roaster, "Stock Roast", taller than the original's packs (`packSize`).
- The loop pauses off-screen.
- Touch drag on the section also pushes the tunnel; the original only listens to `wheel`.
- `prefers-reduced-motion`: the rings are drawn once at rest, with no loop, wheel or intro.

## Using it in a project
1. Copy this folder.
2. Add a section. Any positioned box works, and its children sit above the rings.
3. Load `motion.css` and `motion.js`, then:
```html
<section data-motion>
  <h2>What is your coffee profile?</h2>
  <button class="demo-cta" type="button">Start the quiz</button>
</section>
<script>
  const rings = PackRings.mount(document.querySelector("[data-motion]"), {
    packs: [{ src: "pack-1.webp" }, { src: "pack-2.webp" } /* … */],
    cta: document.querySelector(".demo-cta")
  });
</script>
```
Section background: `--pr-bg` (default `#f5ebdd`). To use a food or fashion version instead, copy its block from `variants.js` and its rules from `variants.css`; food also needs the `plate-*` and `tray*` assets, fashion `garments.js` and the `g-*`, `tex-darn`, `door`, `frame`, `drum*`, `glass`, `knob*`, `water-*` and `foam` assets. `switcher.*` is demo chrome.

## Variants
Flip between them with the floating switcher or `?v=original`, `?v=food`, `?v=fashion`.

| Variant | Concept | What changes |
| --- | --- | --- |
| Original (`?v=original`) | Stock Roast, coffee roaster. Quiz block: pouches zoom out past the headline, and the wheel and the button push the tunnel. | Rebuild of the Delta Cafés section. |
| Food (`?v=food`) | Patty Club, "The big table". A red enamel tray runs out of the kitchen wall, with its centre on the wall line, so you see the half you are sitting at. Plates come out of the hatch, ride outward and are lifted off at the rim. Drag the table clockwise and they come faster; wind it back and they return. Click a plate, or use the "Grab …" button for the one in front of you, and it flies to a walnut tray with room for four. Ordering winds the rest back into the kitchen and prints the ticket. | The rings are contained by an object and turn by hand. Items are picked and taken off the ring; the kitchen refills the gap on the next lap. The tunnel running backwards is the ending. |
| Fashion (`?v=fashion`) | Second Seam, "Wash cycle". The tunnel is the drum behind a washing machine door. A timer dial runs a 15 s programme: wash tumbles both ways, rinse pulls everything inwards, spin throws it out. The mud fades as the dial moves. Turning the dial by hand skips ahead and pushes the drum. At "Open" the door swings away on one mended pair of jeans, £62, to reserve. | One value (the dial) drives speed, direction, water and dirt. Each stage is a different way of running the same tunnel. |

Keyboard: every control is a real button, and the dial is a slider (arrows, Page Up/Down, Home, End, and Enter to run or pause). Focus moves to the ticket or the jeans at the end, and back to the controls on restart.

`prefers-reduced-motion`: the rings stand still. The food table turns one place per click, and the wash programme steps through its stages by itself with no movement. Both endings work.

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
| `introFade` | `true` | `false` = the intro only scales, the items are solid from the first frame |
| `birth` | `1/6` | Share of the zoom pass in which a new ring fades in; `0` = solid at once, for rings that come out from under something |
| `render(pack, r, i)` | `null` | Returns the element to show instead of the `<img>` |
| `restScale` | `.92` | Field scale at rest |
| `blur` | `4` | Blur in px that a new ring starts with (`0` = none) |
| `exit` / `exitScale` / `exitFade` | `0` / `1` / `true` | Last share of the zoom pass over which items leave, their scale at the end of it, and whether they fade meanwhile (`false` with `exitScale: 0` = solid items that shrink away). For rings that end on screen |
| `stack` | `false` | Keeps bigger rings on top, for items that overlap |
| `touch` | `true` | Touch drag pushes the tunnel; turn it off when dragging means something else |
| `onLap(r, dir)` | `null` | A ring wrapped round: `1` = reborn in the middle, `−1` = came back in from the edge |
| `onFrame(dt)` | `null` | Runs after every rendered frame |

`introFade`, `birth` and the options from `render` down were added for the variants. Their defaults leave the original unchanged.

API: `{ destroy(), boost(), breathe(), push(deltaY), turn(turns), speed(rates, s), where(r, i), seek(t), state() }`.
- `seek(t)` renders as if *t* s passed with no input, and `state()` returns each ring's progress, scale and angle.
- `push(deltaY)` acts like a wheel event. `turn(turns)` turns all rings rigidly (+ = clockwise), also without the loop.
- `speed({ zoom, spin }, s)` eases the running speeds: `1` normal, `0` stopped, negative backwards.
- `where(r, i)` returns an item's `{ x, y, scale, p }` from the field's centre, computed without reading layout.

## Assets
- `pouch-*.webp` (original): generated product photos, soft shadow baked in (light from the upper left).
- `tray.webp`, `tray-marks.webp` (food): a photo of a red enamel tray, brought to a true circle. The tray with its light stands still, only its chips and scratches turn.
- `plate-*.webp` (food): food photos set on the same tray in white enamel. `tray-walnut.webp` is the photo of the tray you fill, stretched as a nine-slice border.
- `door.webp`, `frame.webp`, `drum.webp` (fashion): one photo of a steel porthole door, mirrored so the hinge is on the right. It is the door; without hinge and handle it is the frame behind it; and its brushed steel, drawn in to the middle and darkened, is the back of the drum. `drum-bolts.webp` (screws from a photo) is the layer that turns, `glass.webp` a window reflected in the glass.
- `water-dirty.webp`, `water-clear.webp`, `foam.webp` (fashion): a photo of water with foam, straightened out and graded twice. The two waters share one level and cross-fade.
- `knob.webp`, `knob-ring.webp` (fashion): the programme knob. The bezel keeps its reflections while the knob turns. The ticks and words round it are print.
- `g-*.webp` (fashion): garment photos. `garments.js` adds a dirt layer cut to each photo and sews `tex-darn.webp`, a photo of real darning, on the jeans.
- Sources and the cutting script: `_raw/cutouts/`.
