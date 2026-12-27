# Chevron Lock

Benefits section from [SAKAZUKI](https://sakazuki.io/) (Next.js + Lenis, hand-written scroll code), rebuilt without libraries. Copy and photos are our own. All pictures live in `assets/`; only the chevron logo, the small card icons and the thread of the Fashion button are drawn.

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

## Concept variants
The demo carries the floating, draggable **variant switcher** (`switcher.js` / `switcher.css`, demo chrome only), or open `index.html?v=food` / `?v=fashion`. Each variant in `variants.js` (`{ id, label, concept, business, html, start(host) }`) brings its own markup and layout (`variants.css`) and mounts the same engine on it. The engine is unchanged.

Rule: same silk, different garment. Every variant keeps the effect (the header logo falls with the scroll on p³ over K = clamp(.24·vh, 150, 480) px, docks into a gap in the title with a .45 s quint grow and a .5 s settle; sticky cards enter shifted 4·i rem and tilted 4·i deg and straighten), but changes what falls, what it lands in and what the cards are.

| | Original | Food — Patty Club "Drop the patty" | Fashion — Second Seam "Sew on the button" |
| --- | --- | --- | --- |
| The logo is | a red chevron | a **smashed patty** with melted cheese (photo cut-out) | a **four-hole terracotta button** (photo) |
| It lands in | the gap of BEN▼FITS | a **photographed burger, open in the middle**: sauce and top bun above the gap, tomato, lettuce and bottom bun below it, "Patty" and "Club" beside the halves | the **seam** of "Second ◉ Seam": a dashed running stitch across the page |
| During the flight | the halves drift apart | the **bun opens its mouth** vertically (2.6rem per unit of p³) | the words drift apart; a dashed buttonhole mark waits in the gap |
| On landing | ×1.9, the letter E drops, a .5 s rotate shake | the patty grows to the bun's width (`--cl-expand` = bun / header patty, set on resize), the "patty goes here" mark drops, the **bun clamps shut** (scaleY .94/.9) and the patty **squishes** (.5 s scale keyframes) | ×1.9, a .5 s wobble, and the **thread is cross-stitched** through the holes (two strokes, `pathLength 1`, dash offset 1 → 0, .35 s each) |
| The cards are | notched folders, full width | wide **kitchen tickets** (torn bottom edge) sliding onto a sticky steel **ticket rail** under the header, one burger photo per ticket; the last ticket is your order in its paper bag | full-width **pieces of fabric** (photographed denim, houndstooth wool and linen) with **pinked edges** (a 48-tooth clip-path), each with a care label and the tool for the job (spool and needle, shears, tape measure): mend, alter, resell |
| First screen | a maker among her pots | a cheese-topped patty on the griddle | hands sewing a sashiko patch |
| How it ends | the third perk, then "Three perks, one club." with a join button | "Join the club, $9 / week: Put me on the rail", then a full-screen doorstep photo, "From the rail to your door." | a full-screen atelier photo, "Bring the piece you stopped wearing." and "Book a fitting" |

The demo waits for its pictures to decode (2.5 s at most) before it mounts, so nothing pops in during the flight.
