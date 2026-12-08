# Chevron Lock

Benefits section from [SAKAZUKI](https://sakazuki.io/) (Next.js + Lenis, hand-written scroll code), rebuilt without libraries. Copy and photos are our own (library photos from `zoom-field`).

## How it works
### 1. The logo flight
- The header holds a chevron logo marked `data-cl-header-logo`. The script clones it into a fixed `.cl-fly` element and hides the original while the clone is away.
- **Start**: the scroll at which 90 % of the trigger strip (`[data-cl-trigger]`, 4vh tall, right under the title) is visible (`IntersectionObserver` threshold .9 in the original). `X = triggerTop + 0.9·triggerHeight − vh`.
- **Length**: `K = clamp(0.24·vh, 150, 480)` px of scroll.
- `p = clamp((scrollY − X) / K)`, eased **p³**. The logo leaves the header slowly, then rushes into place.
- Position = lerp(header logo centre, **live** centre of `[data-cl-comp]`, p³). The target moves with the page, so the logo always lands exactly in the gap.
- While flying, the two halves of the title drift apart by `p³ · clamp(.5rem, 3.5vw, 1.35rem)`.
- **At p = 1 (attach)**:
  - The clone moves *inside* the title (`.cl-dock`), so it scrolls with it without any lag.
  - It scales ×1.9 (.45 s `cubic-bezier(.23,1,.32,1)`).
  - The halves open to the full gap `clamp(1rem, 10vw, 6rem)`, and the placeholder middle letter "E" drops 1.1em out of its clipped box.
  - A .5 s shake plays: −6°, 4.5°, −2°, 1°, 0.
- Scrolling back runs the same maths backwards, so the logo flies home. Once the title has left the top of the screen, the logo docks back in the header.

### 2. Folder cards
- `position: sticky; top: 1.25rem; min-height: 110vh`, so the cards stack on top of each other.
- Shape: `clip-path` with cut corners and a V notch in the middle of the top edge (`--cut 2.5rem`, `--notch-w 4.375rem`, `--notch-d 3.125rem`), which reads like a folder tab.
- Card i > 0 enters translated `4·i·r` rem and rotated `4·i·r` deg, alternating sides (i = 1 right, others left), where `r = 1 − min(1, visibleRatio/.5)`. It is straight once half visible or stuck at the top. A .5 s quint transition smooths the steps.
- While the first (red) card sits under the header, the header logo turns black (`html.cl-logo-dark`).

## Usage
```html
<link rel="stylesheet" href="motion.css">
<span class="cl-logo" data-cl-header-logo><svg viewBox="0 0 200 80"><polygon points="0,0 88,0 100,10 112,0 200,0 100,80" fill="currentColor"/></svg></span>  <!-- in your fixed header -->

<section class="cl" data-motion>
  <h2 class="cl-title" data-cl-title>
    <span class="cl-left">BEN</span>
    <span class="cl-comp" data-cl-comp><span class="cl-mid">E</span></span>
    <span class="cl-right">FITS</span>
  </h2>
  <div class="cl-trigger" data-cl-trigger></div>
  <div class="cl-cards">
    <article class="cl-card" data-cl-card>…</article>
    …
    <div class="cl-buffer"></div>
  </div>
</section>
<script src="motion.js"></script>
<script>const cl = ChevronLock.mount(document.querySelector("[data-motion]"));</script>
```

## Options
| Option | Default | Meaning |
| --- | --- | --- |
| `header` | `"[data-cl-header-logo]"` | The header logo to fly |
| `expandScale` | `1.9` | Scale once attached (set as `--cl-expand` in CSS) |
| `attachShake` | `500` | ms of the lock-in shake |

Theme: `--cl-red`, `--cl-black`, `--cl-cream`, `--cl-quint`. API: `progress`, `state` (`"home" | "flying" | "attached"`), `destroy()`.

## Notes
- Under 768px the cards are no longer sticky or tilted, the same as the original's mobile layout.
- `prefers-reduced-motion`: the logo jumps straight to its docked state at the start point, with no shake and no transitions.
- The original also swaps the header logo image red ↔ black. Here this is done with `color: currentColor` on an inline SVG.
