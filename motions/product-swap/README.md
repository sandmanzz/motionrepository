# Product Swap Conveyor

Inspiration: https://switchblade-awwwards.vercel.app/ (section "One Standard. Every Part Of Life.")
Code rewritten from scratch (vanilla JS), assets generated in-house — no files from the original site.

## How it works
- The product list is repeated until it fills the stage width, then each card is positioned every frame:
  `x` moves linearly to the left and wraps around, `y = top + depth * (0.5 - 0.5 * cos(x / wavelength * 2π))`.
- Card `z-index` follows `x`, so cards on the right stack above cards on their left.
- The model sits in the center with a `z-index` above all cards, so cards "pass behind" the model.
- **Auto:** the card closest to the focus point (slightly right of the model) becomes active.
- **Lock:** clicking a card or chip locks that product. Click again, use the `Auto` chip, or press `Esc` to release.
- Model swap = 250 ms crossfade between stacked full photos (all preloaded).
- The loop pauses when the stage is outside the viewport or the tab is hidden. `prefers-reduced-motion` disables the flow; clicking still works.

## Usage in a project
1. Copy the `product-swap/` folder (without `README.md` if not needed).
2. Paste the original markup (the `original` string in `variants.js`: `.ps` section with a title, `[data-ps-stage]` holding track and model, and `[data-ps-controls]`).
3. Load `motion.css` and `motion.js`, then:

```js
const swap = ProductSwap.mount(document.querySelector("[data-product-swap]"), {
  base: "assets/model/base.webp",
  products: [
    { key: "cap", label: "Cap", image: "assets/products/cap.webp", worn: "assets/model/cap.webp" },
    // ...
  ],
  onChange: (key, mode) => {}
});
swap.select("cap");  // lock a product
swap.auto();         // back to auto
swap.destroy();      // required on unmount (React/Vue/SPA)
```

## Options
| Option | Default | Description |
| --- | --- | --- |
| `speed` | `1/2.9` | Flow speed, in card widths per second |
| `focusOffset` | `0.9` | Focus point = stage center + n × card width |
| `waveTop` | `0.03` | Wave peak position (fraction of stage height) |
| `waveDepth` | `0.55` | Wave depth (fraction of stage height) |
| `waveLength` | `1.2` | Wave length (fraction of stage width) |
| `fade` | `250` | Crossfade duration (ms), keep in sync with `--ps-fade` |
| `onChange` | `null` | `(key, mode)`: the model changed |
| `autoLabel` | `"Auto"` | Text of the chip that releases the lock |
| `modelLabel` | `"Model wearing: "` | Screen-reader text before the name of the product on the model |
| `onLock` | `null` | `(key \| null)`: called on every lock and release, also when the locked card was already the active one (no `onChange` then) |

A product may carry `chip`, a shorter text for its chip (default: `label`). `chip`, `autoLabel`, `modelLabel` and `onLock` were added for the concept variants; the defaults keep the original exactly. A negative `speed` runs the belt left to right (use a negative `focusOffset` with it).

## Concept variants
The demo carries the floating, draggable **variant switcher** (`switcher.js` / `switcher.css`, demo chrome only), or open `index.html?v=food` / `?v=fashion`. Each variant in `variants.js` (`{ id, label, concept, business, html, start(host) }`) brings its own markup and layout (`variants.css`) and mounts the same engine on it.

Rule: same silk, different garment. Every variant keeps the effect (cards ride `y = top + depth·(½ − ½·cos(2πx/λ))`, z-index from x so they pass behind the centre figure, the card at the focus point crossfades the figure, click or chip locks), but changes what rides the belt, what the figure is and how it ends.

| | Original | Food — Patty Club "Combo belt" | Fashion — Second Seam "Dye line" |
| --- | --- | --- | --- |
| Layout | one wave behind a model, chips below | **three belts** stacked flush (main, side, sip), each its own engine; the belt roots are `display: contents`, so the three model boxes form **one tall oak rack with red enamel backs under a lamp, the pass**, and the chips gather underneath. The conveyor under the dishes is a photo (rubber belt, riveted steel side) bent along the same cosine slice by slice; every dish carries a paper price tag | the wave is a **clothesline** across the whole page (λ = stage width, so it sags in the middle; the rope is the same cosine laid through the jaws of the pegs) and the shirt hangs from its lowest point; headline on the left, dye details on the right |
| What rides | accessory cutouts | photographed dishes: 5 mains, 4 sides, 4 sips | **linen swatches** with a frayed hem, each hung from one wooden peg and dyed like the shirt |
| The figure | a model wearing the product | a shelf of the pass, filled by whatever goes by | your **sun-faded shirt**; each swatch soaks it in that colour (700 ms, slower than the original 250 ms) |
| Motion | 1/2.9 card widths/s, right → left | 1/2.9, −1/2.4, 1/3.4: the middle belt runs the other way | 1/4.2: slow, calm |
| Lock means | "show me this one" | **keep it** (a "kept" tag on the shelf); chip "Let it run" releases | **peg it down**; chip "Keep looking" releases |
| How it ends | it does not | one kept on each belt → the combo is priced (−10 %) → "Order combo" → ticket "Order #57 · On the grill" with the three dishes; "Start over" lets all three belts run again | a pegged dye → "Book the indigo dye · £24" → booked dye lot, back in 9 days |

Reduced motion: the belts stand still (engine behaviour); chips and cards still lock, so both endings work. The pictures are decoded before the belts start (at most 2.5 s).

Variant pictures are photos:
- `assets/food/*.webp`: the dishes and the lamp. `belt.webp` is one photographed conveyor, cut between two rivets and closed with a crossfade so it tiles. `rack-main|side|sip.webp` are the three shelves of one rack: a photographed oak cubby (frame, inner walls, floor, its own shade) with photographed red enamel as back panel. `fries.webp` is composed: a photo of three fries, repeated, in the boat of the tots photo.
- `assets/dye/shirt.webp` (the shirt in light grey) and `hanger.webp` (hanger and buttons) are two registered layers of one photo. `soak()` multiplies a dye into the first on canvas, `hang()` lays the second on top untouched, `swatch()` hangs a dyed length of `linen.webp` (a photo of undyed linen, its folds and frayed hem) from the peg, column by column, so the corners drop away. A new colour is one line in `DYES`.
- `assets/dye/rope.webp` (one strand of a photographed ball of wool yarn, laid straight; it tiles) and `peg.webp` (a wooden clothes peg).

Theme via custom properties on `.ps`: `--ps-bg`, `--ps-ink`, `--ps-accent`, `--ps-card`, `--ps-gap`, `--ps-model-ratio`.

## Assets
- `assets/products/*.webp` — transparent product cutouts (cards).
- `assets/model/base.webp` + one file per product — same model, identical framing (688×1024), transparent background.
- Original PNG files from Higgsfield are in `/_raw/product-swap/`.

### Replacing with your own products/model (Higgsfield, GPT Image 2.6, `background: transparent`)
1. Generate a 2:3 base model with no accessories; the subject should fill only about half the image width.
2. Generate each product 1:1 as a transparent packshot.
3. For each product: edit using references `[base model, product]` and the prompt
   "the same woman now wears the exact … from the second image. Keep everything else exactly identical …".
4. All model photos must be the same size; if the ratio changes, set `--ps-model-ratio`.
