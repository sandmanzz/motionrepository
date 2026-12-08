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

Theme: `--bc-bg`, `--bc-text`, `--bc-accent`, `--bc-display`, `--bc-body`, and `--bc-ink` per card (brush colour). API: `seek(cardIndex, t)`, `duration`, `destroy()`.

## Notes
- Keyboard focus plays the same animation as hover.
- `prefers-reduced-motion`: hover jumps straight to the revealed state, with no drawing.
- Fonts: Anton + Inter Tight stand in for the original's Mdnichrome and Neue Montreal.
