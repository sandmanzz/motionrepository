# Chip Drop

The preloader and hero tags from [Steven Atallah](https://stevenatallah.com/), rebuilt without libraries. The original uses GSAP for the preloader and Matter.js for the pile. Content, icons and photos are our own.

## How it works

### 1. Preloader: tags raining through the screen
- An opaque overlay (`z 300`) covers the page. Above it is a fixed layer (`z 301`) with **clones of the hero chips** at about 2.5× size (`clamp(3rem, 5vw, 5rem)`).
- Chip *i* starts at `left: x%`, `top: −150 − 80·i px`, `rotate(r0)`. During the fall:
  - `y = p · (innerHeight − top + 400)`
  - `rotation = r0 + p · r1`
  - `p = power1.in(seg(t, 0.08·i, 1.4))`, where power1.in is `p²`. The chip accelerates like a dropped object and leaves the screen fast.
- Values copied from the original:

  | i | x % | r0 | r1 |
  | --- | --- | --- | --- |
  | 0 | 15 | −5° | +45° |
  | 1 | 72 | 3° | −60° |
  | 2 | 35 | −7° | +80° |
  | 3 | 85 | 4° | −45° |
  | 4 | 25 | 6° | −70° |
  | 5 | 58 | −4° | +55° |
  | 6 | 45 | 7° | −85° |
  | 7 | 78 | −6° | +65° |

- The fall is done after `7·0.08 + 1.4 = 1.96 s`. Then the overlay and layer are removed and the intro starts:
  - header/footer: opacity 0→1, 0.35 s power2.out
  - headline words: `translateY(100%)→0` + opacity, 1 s power3.out, stagger 0.1
  - subline: y 20 px → 0, 0.8 s, delay 0.4
  - cards: y 60 px → 0, 0.8 s, stagger 0.12
- The trick: the overlay hides the hero while the same tags fall, so the loader "becomes" the page.

### 2. Physics pile
- 2.35 s after mount (original: `2200 + 150 ms`), the small chips inside `[data-cd-pile]` are spawned above the box:
  - `x = rand·W/2 + w/1.75`
  - `y = −50 − rand·100 − 55·i`
  - `angle = (rand − 0.5)·0.75 rad`
- World: a floor and two walls, each 50 px thick. Gravity is `(−15, 2000) px/s²`, which equals Matter's `{x:−0.015, y:2}` × 0.001 scale. The slight leftward pull makes the pile lean against the left wall.
- Bodies: restitution 0.65, friction 0.1, air friction 0.03 per 60 Hz frame (`v *= 0.97^(dt·60)`).
- Engine (≈250 lines, inside `motion.js`):
  - Oriented boxes. Narrow phase is SAT on 4 axes; the incident edge is clipped against the reference face, giving at most 2 contact points.
  - Sequential impulses: 10 iterations, accumulated normal impulse ≥ 0, Coulomb friction clamp, **warm starting** (contacts matched within 3 px from the previous step).
  - Penetration is fixed by a **position pass** (20 % of depth − 0.5 px slop, mass-weighted), not by a velocity bias.
  - Bounce only when the *linear* approach speed is > 120 px/s.
  - **Sleeping**: a body sleeps after 0.5 s of low speed or < 1.5 px / 0.02 rad displacement. Sleepers act as static. Dragging wakes everyone.
  - Fixed 120 Hz step with an accumulator; frame dt is capped at 32 ms.
- Render: per chip `translate3d(x − w/2, y − h/2) rotate(a rad)`. No layout reads in the loop.
- Drag: pointerdown hit-tests the oriented boxes (top-most first) and keeps the local grab point. A spring drives the grab point's velocity to `gap · 0.2 · 60` (= Matter `MouseConstraint` stiffness 0.2), with half of the impulse applied per step for a bit of give.

## Usage
```html
<link rel="stylesheet" href="motion.css">

<section class="cd" data-motion>
  <header class="cd-header" data-cd-chrome>…</header>
  <h1 class="cd-title" data-cd-words>
    <span class="cd-line"><span class="cd-word">Quiet</span></span> …
  </h1>
  <p class="cd-sub" data-cd-sub>…</p>
  <div class="cd-pile" data-cd-pile>
    <span class="cd-chip" style="--cd-chip-bg:#fff0f0"><img src="assets/icon-motion.webp" alt="">Motion</span>
    …
  </div>
  <figure class="cd-card" data-cd-card>…</figure>
  <footer class="cd-footer" data-cd-chrome>…</footer>
</section>

<script src="motion.js"></script>
<script>
  const cd = ChipDrop.mount(document.querySelector("[data-motion]"), { preloader: true });
  // cd.replay(); cd.destroy();
</script>
```

Hooks: `[data-cd-pile]` (required), `.cd-chip` (the bodies; their order = preloader order), `[data-cd-words] .cd-word`, `[data-cd-sub]`, `[data-cd-card]`, `[data-cd-chrome]` (all optional).

## Options
| Option | Default | Meaning |
| --- | --- | --- |
| `preloader` | `true` | Play the falling-chip preloader (otherwise only the intro + pile) |
| `fall` | 8 entries (table above) | Per-chip `{ x, r0, r1 }` for the preloader |
| `fallDuration` | `1.4` | Seconds per chip fall |
| `fallStagger` | `0.08` | Seconds between chips |
| `pileDelay` | `2350` | ms after mount before the pile drops |
| `gravity` | `{ x: -15, y: 2000 }` | px/s² |
| `restitution` | `0.65` | Bounciness |
| `friction` | `0.1` | Chip friction (the floor uses 0.6) |
| `spawnAngle` | `0.75` | Full width of the random start angle (rad) |
| `spawnSpread` | `null` | A number = centred random drop, ±spread·W/2 (null = the original drop) |
| `spawnX` | `null` | `[0..1]` of the pile width per chip, for an ordered drop; wins over `spawnSpread` |
| `upright` | `0` | rad/s² that turns awake chips back to level, for things with a right way up |
| `dividers` | `[]` | Static walls inside the pile: `[{ x: 0..1, h: 0..1, w: px }]` (`w` defaults to 8) |
| `airFriction` | `0.03` | Velocity loss per 60 Hz frame |
| `dragStiffness` | `0.2` | Fraction of the grab gap closed per 60 Hz frame |
| `mobileBreakpoint` | `768` | At or below this width: no preloader, chips laid out as a static wrap |

Theme: `--cd-bg`, `--cd-text`, `--cd-line`, `--cd-line-soft`, `--cd-font`, and `--cd-chip-bg` per chip.

## Notes
- **Reduced motion and ≤ 768 px** (as in the original): no preloader and no physics. Chips wrap as normal inline tags (`.cd--static`).
- The original's chip icons are Lucide line icons. Here each chip carries a small product photo from one orange studio set (clapper, marker, headphones, box, camera, laptop, pencil, loupe) on warm paper tones.
- Matter.js was replaced by our own engine so the folder stays dependency-free. The tuning needed to make a pile settle without jitter is in PATTERNS.md §4, pitfall 9.
- Assets: `icon-*.webp` are cut-outs from `_raw/cutouts` (the headphones come from `product-swap`, recoloured); `still.webp` was generated for this motion (`_raw/chip-drop/`). `field.webp` is copied from `zoom-field`.

## Concept variants
Switch with the floating switcher in the demo, or open `index.html?v=food` / `?v=fashion`. Each variant has its own markup (`<template data-variant>`), its own layout (`variants.css`), engine options and a small `setup` that reads the bodies (`variants.js`).

Same silk, different garment: the falling preloader and the rigid-body pile stay; what falls, where it lands and what the pile means all change.

| | Original | Food — "Build your smash" | Fashion — "Sort the pile" |
| --- | --- | --- | --- |
| What falls | studio service tags | nine **burger layers** in build order (bottom bun → patties → cheese → pickles → tomato → lettuce → top bun), each a **photo of the real layer** | eight **photos of folded garments** with a paper size tag: cable knit, denim, linen shirt, cords, cardigan, tee, tartan shirt, wool throw |
| Where it lands | a box beside the headline | an open **takeaway box** at the right (`spawnSpread .05`, no sideways gravity): the photographed lid stands behind the pile, the front of the tray covers its foot | a full-width **oak shelf with three bays** and brass label holders (`dividers` at ⅓ and ⅔, 62 % high; `spawnX` gives every piece its bay) |
| Physics temperament | bouncy (restitution .65, friction .1) | a slap, not a bounce (restitution .15, friction .7), so the layers stay stacked | soft (restitution .12, friction .7) |
| What dragging means | play | straighten the burger | **sort**: KEEP / MEND / RESELL |
| How it ends | — | the ticket reads the **stack height** (cm) and judges it: top bun on top and no layer tilted > ~10° = "Order up" | live **counts per cubby** and a status line ("3 pieces go to the repair bench on Tuesday") |

Bodies are thinner than their photos: `.cd-chip` is only as high as the layer or the fold is thick, and the `<img>` stands on its bottom edge and rises above it. So the layers overlap like a real burger and collars sit in front of the piece above. Sizes hang on one variable (`--w` = bun width, `--f` = fold width).

The shelf is one photo of an oak cubby drawn out to three bays (`shelf-inside.webp`: back panel tiled, corners, floor and the sides of the two low dividers put in the same perspective), with its frame as `oak-top`, `oak-post` and `oak-base.webp`. `label.webp` is a photographed brass holder with a paper card. Without physics each bay is the cubby photo itself (`cubby.webp`) as a `border-image`.

Without physics (phones, reduced motion) CSS stacks the same photos: the burger is finished in its box, the clothes are sorted into three bays. The demo mounts a version once its fonts and photos are ready, 2.5 s at most.

Engine options added for this (defaults keep the original): `spawnSpread`, `spawnX`, `spawnAngle`, `upright` and `dividers`. The demo reads `api.bodies` four times a second for the readouts.
