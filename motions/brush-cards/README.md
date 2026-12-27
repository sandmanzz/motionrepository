# Brush Cards

Project-card hover from [Two26 Studio](https://two26.studio/) (Webflow + GSAP DrawSVG), rebuilt without libraries. Photos are library images from `zoom-field`.

## How it works
Each card has a base photo, a hidden hover photo, and two SVGs that the script adds on top:

1. **Colour brush** (`.bc-brush`, viewBox 728 × 1020, `xMidYMid slice`): one scribble path in the card's `--bc-ink` colour.
2. **Reveal** (`.bc-reveal`, viewBox 709 × 1012): an `<image>` of the hover photo, masked by a second scribble drawn in white inside a `<mask>`.

Hover plays one timeline (t in seconds):

| t | What |
| --- | --- |
| 0 → .95 | colour stroke draws, `stroke-width` 0 → 1200, power1.inOut |
| .35 → 1.40 | mask stroke draws the same way, so the hover photo is painted in over the colour |
| 0 → .28 | arrow rotates to −45° (power2.out) |
| .28 → .93 | arrow springs back with `elastic.out(1.15, .35)` |

- Both strokes start at the **end** of their path and grow toward the start (DrawSVG `"100% 100%"` → `"0% 100%"`). Without the plugin, this is `stroke-dasharray: p·L, L` and `stroke-dashoffset: −(1 − p)·L`.
- At width 1200 the stroke covers the whole card, so the reveal ends on a clean full photo.
- Leaving plays the timeline backwards at 1.3× from wherever it is, so a quick in/out never jumps.
- `render(t)` is a pure function of `t`. Each card runs its own short rAF only while it is animating.

## Usage
```html
<link rel="stylesheet" href="motion.css">
<section class="bc" data-motion>
  <div class="bc-grid">
    <a class="bc-card" href="#" style="--bc-ink:#fde1fd">
      <div class="bc-media">
        <img class="bc-base" src="base.webp" alt="…">
        <img class="bc-hover" src="hover.webp" alt="">
      </div>
      <div class="bc-detail">
        <span class="bc-logo">N</span>
        <span class="bc-name"><b>Name</b><small>Category</small></span>
        <span class="bc-arrow"><svg>…</svg></span>
      </div>
    </a>
  </div>
</section>
<script src="motion.js"></script>
<script>const bc = BrushCards.mount(document.querySelector("[data-motion]"));</script>
```

## Options
| Option | Default | Meaning |
| --- | --- | --- |
| `card` | `".bc-card"` | Card selector |
| `fgPath` / `fgViewBox` | original scribble, `[728, 1020]` | Colour brush path |
| `maskPath` / `maskViewBox` | original scribble, `[709, 1012]` | Reveal path |
| `strokeWidth` | `1200` | Final stroke width (viewBox units) |
| `fgDuration` | `.95` | s |
| `maskStart` / `maskDuration` | `.35` / `1.05` | s |
| `reverseSpeed` | `1.3` | Speed of the leave animation |
| `latch` | `false` | Once a card's timeline completes it stays revealed; leave no longer reverses it |
| `onComplete` | `null` | `function (index, cardEl)`, called when a card's timeline reaches its end going forward |

Theme: `--bc-bg`, `--bc-text`, `--bc-accent`, `--bc-display`, `--bc-body`, and `--bc-ink` per card (brush colour). API: `seek(cardIndex, t)`, `duration`, `destroy()`.

## Notes
- Keyboard focus plays the same animation as hover.
- `prefers-reduced-motion`: hover jumps straight to the revealed state, with no drawing.
- Fonts: Anton + Inter Tight stand in for the original's Mdnichrome and Neue Montreal.

## Concept variants
The demo carries the floating, draggable **variant switcher** (`switcher.js` / `switcher.css`, demo chrome only), or open `index.html?v=food` / `?v=fashion`. Each variant in `variants.js` (`{ id, label, concept, business, html, start(host) }`) brings its own markup and layout (`variants.css`) and mounts the same engine on it. All pictures are photos: `assets/print-*` → `assets/menu-*` for Food, `assets/worn-*` → `assets/mended-*` and `assets/coat.webp` for Fashion. The cards appear once they are decoded, or after 2.5 s.

Rule: same silk, different garment. Every variant keeps the effect (a giant stroke draws across a picture, a second stroke inside an SVG mask paints the next picture in), but changes the layout, what the stroke is and whether the reveal is temporary.

| | Original | Food — Patty Club "Sauce your order" | Fashion — Second Seam "Mend the quilt" |
| --- | --- | --- | --- |
| Layout | 3 tall photo cards in a grid | a **menu list**: wide rows (picture + name, note, price, + button) beside a sticky headline, with a sticky **tray** bar | a **3 × 3 patchwork quilt** of square fabric swatches with seams instead of gaps |
| The stroke is | a scribble of brand colour | a **sauce-bottle zig-zag** (own horizontal paths, viewBox 1200 × 560, `strokeWidth 300`) in ketchup / mustard / shake pink | an **indigo or terracotta dye pass** (original scribbles, `strokeWidth 1000`) |
| Before → after | photo → second photo | **one-ink print on kraft paper → the same photo in full colour** on a studio ground | **worn swatch** (sun-faded, stain, frayed hole) → **mended swatch** (rich colour, sashiko patch) |
| Interaction means | preview, wiped on leave | preview on hover; **click puts the item on the tray** | **repair**: `latch: true`, a mend stays mended; `onComplete` counts mends |
| How it ends | — | "Send to the grill · $X" → "Order #015 is on the grill, ready in 7 min" | at 9 / 9 the quilt is **cut into a chore coat**: a 72-point `clip-path` polygon tweens from square to coat (1.2 s), then the photo of the finished coat fades in; "Start another coat" begins again |

Engine options added for this (off by default, so the original is unchanged): `latch`, `onComplete`. The registry entry now uses `frame: "viewport"` because the Food tray is sticky and both concepts use `100vh`.
