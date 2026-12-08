# Ink Logo

The home of [NEUV](https://neuv.fr/): the logo is **real ink**. Move the cursor through it and the ink swirls like ink in water, then pulls itself back into the logo. Scrolling floods the screen with ink. At the **bottom** of the page the same live logo appears in the opposite colours, and the page loops back to the top.
Rebuilt in raw WebGL2 with no library. The demo uses our own "sm" mark; any text or SVG path works.

## What the original actually does
Read from its `animations.js`, which is commented in French.

### 1. The liquid logo
- **Ink mask**:
  - The logo is drawn white on black into a 1024² canvas and blurred 16 px. The blur is what makes the edges liquid.
  - The logo fills 62.5% of the texture, which leaves room for the ink to spread.
- **Fluid**: a 128² stable-fluids grid (Navier-Stokes on the GPU). Each frame runs:
  1. **push**: velocity splat at the cursor (see brush below)
  2. **vorticity confinement** (force 2.2): keeps curls alive
  3. **divergence**, then **pressure** (previous pressure ×0.8, then 20 Jacobi iterations), then **subtract gradient**. The fluid stays incompressible.
  4. **advect velocity**, which loses 3.2/s and fades near the borders.
  5. **advect the ink** and pull it back to the logo: `ink = mix(advected, logoMask, 1 − e^(−2.2·dt))`. The logo always reforms within about half a second.
- **Brush**: an organic shape, not a disc:
  - a gaussian stretched ×2.4 along the movement
  - its outline warped by two octaves of gradient noise
  - its strength and direction varied by noise
  - Radius = 4% of the logo box, up to 8% when moving fast. The force is normalised so the solver grid never shows under the cursor.
- **Pointer**: smoothed with τ = 9 ms (30 ms for touch). Pushes happen only inside the logo box (plus a margin). The simulation keeps running for 4 s after the last push and then sleeps.
- **Render**:
  - The ink texture is read with a **bicubic B-spline** in 4 taps. Bilinear sampling leaves facets once thresholded.
  - It is thresholded at 0.5 with `fwidth` anti-aliasing, which keeps the edge crisp at any resolution, 4K included.
  - Colours: paper `#f6f5f2`, ink `#050505`, and diluted ink is a blue-black wash, never a neutral grey.
- **Logo box**: `min(46% of width (62% portrait), 95% of height)`, 20% smaller on large desktops, centered at 46% of the height.

### 2. Scroll = the ink floods the screen
- The hero is `(TOTAL + 1 + lock) × 100vh` tall with a sticky screen.
- The first 0.35 screen is a **lock** where the logo stays still. Then `e = smoothstep(0, 1.5 screens, scroll)`, followed with τ = 84 ms of inertia.
- **Flood**:
  - An exact **signed distance field** of the logo is computed once (Felzenszwalb distance transform).
  - The ink front sits at distance `1.3·H·e^1.7`, displaced by low-frequency noise lobes.
  - It has a smoky edge and a pale grey wash ahead of it.
  - Everything is solid ink from e = .82 to .97. At .985 the canvas stops drawing, because the screen is a flat colour.
- The phrase "Radical art direction." then arrives out of the ink (here as scale 3.2 → 1 and blur 24 → 0), and the site continues in the ink colour.
- The original runs a **second full-screen fluid** for the flood, with jets along the ink front and MacCormack advection. This version uses the original's own fallback path, the SDF flood, which is much lighter.

### 3. The bottom: an endless page
- Below the footer is a 200vh section whose sticky screen shows the **same live logo in the opposite theme**. In screenshot 2 that is black ink on cream.
- When you reach its end, the themes swap and the page `scrollTo`s the identical hero position. It is the same picture, so the jump is invisible and the page never ends.
- Each pass alternates **cream ink on black** and **black ink on cream**, and the whole site colour follows (`--ink-site-bg / --ink-site-fg`).

## Usage
```html
<link rel="stylesheet" href="motion.css">
<!-- markup between the MOTION comments in index.html: [data-ink-hero] … content … [data-ink-loop] -->
<script src="motion.js"></script>
<script>
  const ink = InkLogo.mount(document.querySelector("[data-motion]"), {
    logo: { text: "sm", font: "900 400px Inter" }          // or { path: "M…Z", viewBox: [x, y, w, h] }
  });
</script>
```
- **Just the liquid logo**, without scroll and loop:
  - `const logo = InkLogo.create(canvas, { text: "ab" })`.
  - Then call `logo.draw(now, dt, 0, 0)` each frame. It returns `true` while the fluid is still moving.
  - `logo.theme(true)` gives cream ink on black.
- **No loop**: `mount(root, { loop: false })`, or leave out `[data-ink-loop]`.
- `ink.setProgress(e)` forces the flood amount (for debugging); `ink.destroy()`.

| Option | Default | Purpose |
| --- | --- | --- |
| `logo.text` / `logo.font` | `"sm"` / `900 400px Inter` | Text logo |
| `logo.path` / `logo.viewBox` | `null` | SVG path logo (wins over text) |
| `logo.blur` | `16` | Mask blur in px of 1024: rounder, more liquid edges |
| `logo.pull` | `2.2` | Reform speed (1/s): lower = ink stays deformed longer |
| `logo.curl` | `2.2` | Vorticity confinement (more = curlier) |
| `logo.radius` | `0.04` | Brush radius, as a fraction of the logo box |
| `logo.centerY` | `0.46` | Vertical position of the logo |
| `startInverse` | `true` | First pass: cream ink on black |
| `heroScreens` / `lock` | `1.5` / `0.35` | Flood length and the still moment before it (screens) |
| `phrase` | `[1.25, 1.65]` | Scroll range (screens) where the phrase arrives |
| `loop` | `true` | Endless page |
| `logo.colors` | `null` | `{ paper, ink, wash, washInverse }` hex. `paper`/`ink` swap for the inverse theme; `wash` is the diluted ink at the edges of a stroke and ahead of the flood, `washInverse` the same in the inverse theme. Default = cream `#f6f5f2`, black `#050505`, blue-black `#292b33`, `#b3b3ad` |

## Reuse ideas
- Any brand mark as a tactile hero. Big type works well too (one word in a heavy rounded font).
- `pull` close to 0 makes **paint you can smear** that stays. A higher `blur` makes a softer gel.
- The flood is a transition between two sections or two colour themes.
- The loop pattern (bottom = opposite theme of the top, then jump) works for any one-page site, story or lookbook.

## Notes
- Needs WebGL2 with float render targets (`EXT_color_buffer_float`). Without it, the screen shows the logo as plain text (`data-fallback`).
- Touch: dragging a finger over the logo pushes the ink.
- `prefers-reduced-motion`: the logo is static, there is no flood, and the loop is off.
- The NEUV logo is not used. Swap in your own mark through `logo.path` or `logo.text`.

## Concept variants
Switch with the floating switcher, or open `index.html?v=food` / `?v=fashion`. Variants live in `variants.js` (mark, colours, copy) and `variants.css` (the form). The fluid, the flood, the phrase timing and the loop are unchanged.

Same silk, different garment: in the original the ink *is the screen*. In the variants the ink lives **on an object inside the screen**, so the flood soaks that object instead of the page.

| | Original | Food — "The takeaway bag" | Fashion — "The dye vat" |
| --- | --- | --- | --- |
| Where the ink lives | full screen | the printed face of a **kraft takeaway bag** standing on a counter (`mix-blend-mode: multiply`, so the sauce sits in the paper) | a **linen panel** hanging from a rail over an indigo **dye vat**, with a pinked hem |
| The mark | "sm" wordmark | a burger silhouette in ketchup red | "Ss" monogram, resist-dyed |
| Cursor | swirls the ink in water | smears the sauce, which pulls back into the print | stirs the dye, which bleeds and settles |
| Scrolling | floods the screen black | **soaks the whole bag** in sauce, then the phrase stamps through | **dips the cloth** until it is fully indigo |
| After the flood | the site continues in ink colour | the bag stays visible, soaked, on the counter | the cloth stays, fully dyed, over the vat |

Notes:
- A text mark needs its font loaded before the mask is drawn; the demo waits for `document.fonts.load(font)` before mounting.
- Food and fashion start with coloured ink on paper (`startInverse: false`) so the flood fills the page with the brand colour; the original starts inverse, as on NEUV.
