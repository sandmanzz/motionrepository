# Mist Veil

Source: [Overworld Audio](https://overworldaudio.com/) — the intro screen (three.js + Theatre.js, Nuxt).

A dark, grainy veil covers a lit, foggy world. Moving the cursor leaves a smoky trail that eats holes in the veil and in the thin line logo on top, so the fog behind shows through as drifting wisps of mist. "Enter" dissolves the veil with a noise edge and the world takes over.

## How the original works
Read from their bundle (`Lbve4c5C.js`).

- **It is not a fluid sim.** A fluid solver and a curl-noise solver are in the code but switched off (`fluid.enabled: false`). The mist is their **mouse simulation** (class `YZ` + shader `$Z`):
  - A ping-pong render target at **1/10 of the screen** (`width·min(dpr, 1.5)/10`).
  - Each frame the previous buffer is **advected along a 3-octave noise field**: `offset = (noise.gb − .5)·noise.r·20·noiseIntensity·0.001`. Octaves at ×4, ×8, ×16 scroll at ±0.1/s and are domain-warped by the previous octave.
  - The advected value is mixed with **two directional 5-tap gaussian blurs** along `(dx, dy)` and `(dy, dx)`: `col = old·(1−diffusion) + blur₁·diffusion/2 + blur₂·diffusion/2`. The blur radius is `diffusionSize·(1 − brightness)`, so thin mist spreads more than dense mist.
  - It is multiplied by `persistance^(dt·10)`.
  - A **soft circle** of radius `thickness + speed·0.3` is stamped at the previous pointer position, eroded by `noise.r·2` so its edge is grungy. It is mixed toward white with weight `0.05·speedFactor`.
  - **`speedFactor`** = `min(|Δpos|/dt / 0.3, 1)`, followed with rate 12/s going up and 3/s going down. The trail only grows while you move, and fades in ~⅓ s after you stop.
  - The pointer is lerped toward the mouse with `dt·7.5`.
- **Live values** come from Theatre.js `PostProcessing.mouseSim`, not the code defaults:

  | Parameter | Value |
  | --- | --- |
  | `persistance` | .92 |
  | `thickness` | .0342 |
  | `diffusion` | .756 |
  | `diffusionSize` | .354 |
  | `noiseIntensity` | 4 |

- **What the trail does:**
  - A black cover plane (`gte`, 12×8 world units) multiplies its alpha by `1 − clamp(trail·4)`, so the trail **punches through** to the 3D scene behind.
  - The logo (an MSDF outline, width .05, eroded by perlin ×.5, with grain ×15) is eaten the same way, at strength 4.
- **Behind the veil** is a foggy terrain: fog colour `#3d415d`, moss `#38556d`, a cool point light `#d7d9ff`, fog noise speed .0378. The intro colour is the post-process reveal colour `#13151f`, with grain .079 and a vignette (inner .108, outer .799).
- **Enter**: the veil and logo dissolve through a perlin threshold (`revealSoftness` .15). "Enter with sound" starts the score. "Enter without sound" does the same silently.

## What this version does
- Same trail simulation, line for line: advection, two blurs, persistance, grungy stamp, speed factor with 12/3 fades, `dt·7.5` follow, 1/10 resolution, all five live values. Half-float targets when `EXT_color_buffer_float` is available, RGBA8 otherwise.
- **The world** is a procedural fog field, not a 3D terrain: domain-warped value noise, heavier low in the frame, lit from the top right, in the original's colours. No assets.
- **Veil and logo** behave like the original: `1 − clamp(trail·4)`. Our own line logo is two rings, a peak and two sound waves, drawn as outlines with grain. The copy says "HOLLOW PEAK / SOUND STUDIO".
- **Enter** dissolves the veil through a noise threshold over 2.5 s (softness .15). The title and buttons fade, and a second line plus "Back to the mist" appears.
- **Sound** is optional: "Enter with sound" fades in a soft WebAudio pad (A2 chord, low-pass 900 Hz) over 3 s. Nothing plays before a click.
- **Extra**: until the first real mouse move, a ghost cursor slowly circles so the mist shows without hover (`idleSwirl`).
- `prefers-reduced-motion`: no stamping and no drifting; the veil stays still.

### Differences from the original
- The world is a 2D fog field, not a lit 3D terrain with birds and markers.
- The original applies bloom (strength 1.25) and an RGB shift on top. This version has no bloom pass: the light is baked into the fog field.
- The logo is canvas-drawn line art rather than an MSDF texture.
- The original's noise texture is a baked perlin image. Here it is a tileable value-noise canvas generated at mount.
- On a fast real mouse the trail reads as a thin, smoky wisp, exactly as the original's numbers make it. Raise `strength` or `thickness` for a denser mist.

## Using it in a project
1. Copy this folder.
2. Paste the original markup (the `original` string in `variants.js`, also shown below: a `<section>` with a `.mv-canvas` and your gate UI).
3. Load `motion.css` + `motion.js`, then:
```html
<script>
  const mist = MistVeil.mount(document.querySelector("[data-motion]"), {
    logo: { viewBox: [0, 0, 400, 400], paths: ["M200 40 A160 160 0 1 1 199.9 40", "M130 290 L200 150 L270 290"] }
  });
  // wire your own buttons:
  enterButton.onclick = () => mist.enter(true);     // true = with sound
</script>
```

API: `{ enter(withSound), reset(), splat(x, y), coverage(th, rect), amountAt(x, y), redraw(), state, destroy() }`. `splat`, `amountAt` and `rect` take 0..1 coordinates of the root (y down). `coverage` reads the trail buffer back (0.2 ms at 1/10 res) and returns the share of it where the veil is eaten by at least `th`.

## Options
| Option | Default | Purpose |
| --- | --- | --- |
| `veil` / `fog` / `moss` / `light` / `ink` | `#13151f` / `#3d415d` / `#38556d` / `#d7d9ff` / `#8e9bab` | Colours |
| `grain` | `.079` | Grain intensity |
| `persistance` | `.92` | Trail persistence, applied as `p^(dt·10)` |
| `thickness` | `.0342` | Stamp radius (width-normalised), plus `speed·.3` |
| `diffusion` / `diffusionSize` | `.756` / `.354` | Blur mix and radius |
| `noiseIntensity` | `4` | Advection strength and stamp grunge |
| `speedScale` / `speedFadeIn` / `speedFadeOut` | `.3` / `12` / `3` | Speed factor |
| `follow` | `7.5` | Pointer lerp per second |
| `strength` | `4` | How strongly the trail eats the veil and the logo |
| `simScale` | `.1` | Sim buffer size relative to the screen |
| `logo` | rings + peak + waves | `{ viewBox, paths }` line art |
| `logoSize` / `logoWidth` | `.42` / `1.2` | Logo height (fraction of screen height), line width in px |
| `enterDuration` / `softness` | `2.5` / `.15` | Veil dissolve |
| `idleSwirl` | `true` | Ghost cursor until the first move |
| `sound` | `true` | Allow the pad on `enter(true)` |
| `world` | `null` | Painter `(ctx, w, h)` for what is behind the veil, instead of the fog field (redrawn on resize) |
| `veilArt` | `null` | Painter `(ctx, w, h)` for the veil itself, instead of the flat `veil` colour |
| `logoY` | `.47` | Logo centre, as a fraction of the height |
| `vignette` | `.38` | How much the vignette darkens the corners |
| `hold` | `0` | Each frame the trail keeps at least `hold^(dt·10)` of what it had: `.999` makes a stroke bloom a little and then stay |

The last five are for the concept variants; their defaults keep the original exactly.

## Concept variants
The demo carries the floating, draggable **variant switcher** (`switcher.js` / `switcher.css`, demo chrome only), or open `index.html?v=food` / `?v=fashion`. Each variant in `variants.js` (`{ id, label, concept, business, html, start(host) }`) brings its own markup and layout (`variants.css`) and mounts the same engine on it.

Rule: same silk, different garment. Every variant keeps the effect (their mouse simulation: a 1/10-res buffer advected along noise, two directional blurs, a grungy stamp gated by the 12/3 speed factor; the veil and line logo lose alpha by `1 − clamp(trail·strength)`; `enter()` dissolves the veil through a noise edge), but changes what the veil is, what the trail means and how it ends.

| | Original | Food — Patty Club "The pick-up window" | Fashion — Second Seam "The steam press" |
| --- | --- | --- | --- |
| The page is | a full-screen dark gate | a **shop window at night**: the steamed-up window fills the left, the receipt hangs in the light of a heat lamp on the wall beside it | a **product page**: the shirt on a rail fills the left half, details and a meter on the right |
| The veil is | grainy dark `#13151f` over a fog field | **steam on the glass** (`veilArt`: a soft copy of the photo under a warm haze, fine beads, drips that let the clear photo through; only inside the glass, the frame stays sharp); behind it the kitchen pass (`world`: `pass.webp` with a paper ticket painted on each of the four bags) | **the creased shirt** (`veilArt`, `shirt-creased.webp`); behind it the same shirt pressed (`world`, `shirt-pressed.webp`, the same size and position) |
| The logo is | rings, a peak and sound waves | empty; the finger writing "♡ #42?" is part of the steam and shows the clear glass | tailor's chalk marks: fold lines, an arrow, a cross |
| The trail | a thin smoky wisp that fades | a **wipe** (`thickness .07`, `strength 8`) that fogs back like the original | the **iron**: `hold .999`, so each pass blooms a little and stays pressed; a photo of an iron follows the cursor |
| Feedback | none | `coverage()` over bag #42 (only after your own first move, so the idle ghost cannot find it) | `coverage()` over the shirt fills a "Creases out" meter |
| How it ends | "Enter" dissolves the veil | your bag is uncovered → the window opens (`enter`), the receipt is stamped **Ready**, "Hand it over", then "Start over" | at 45 % the last creases dissolve (`enter`) → "£68 · Reserve it"; "Crumple it again" remounts |
| Without wiping | — | "Can't see it? Ask the counter" | "Press it for me" |

Reduced motion: the engine stamps nothing, so the buttons above are the way through; both open with a near-instant `enter`. The kitchen, the lamp, the shirts and the iron are photos in `assets/`; still drawn on canvas are the steam, the tickets, the rail and the chalk lines. `ready()` waits for the photos and fonts (max 2.5 s) before it mounts, and repaints if one comes late.

## Assets
The Original uses none. Variants: `pass`, `prop-lamp`, `shirt-creased` + `shirt-pressed` (a registered pair, tinted terracotta), `iron` (all `.webp`). Font: Jost from Google Fonts (the original uses PP Frama and a geometric sans for the wordmark).
