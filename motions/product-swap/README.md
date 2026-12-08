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
2. Paste the markup block between the `MOTION` comments from `index.html`.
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
