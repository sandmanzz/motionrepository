# Scatter Stats

Two sections from the [Möbius](https://mobius.framer.website/) Framer template, rebuilt with no library:
1. a statement whose words start scattered and **converge into the sentence** on scroll;
2. a sticky stats section where **photos show only inside giant digits** that roll like an odometer (25 → 42 → 83).

Both are generic blocks: any sentence, any numbers, any photos.

## What the original actually does
Read from the Framer bundle (component code + props), then measured in the live DOM at 1440×820.

### 1. Scattered words (`data-scatter`)
- Text is split on whitespace. Each word is an `inline-block` span with `margin-right: .25em` in a `flex-wrap` heading.
- **Seeded random**, so the layout is identical on every load: `rand(n) = frac(sin(n) · 10000)`.
  - Word i: `angle = rand(++seed) · 2π`, `radius = rand(++seed) · spread`, `offset = (cos, sin) · radius`.
- **Progress** from the heading's top edge:
  - `top ≥ viewport bottom` → p = 0.
  - `top ≤ viewport middle` → p = 1.
  - Linear in between.
- `transform = translate(offset · (1 − p))`. All words travel the same fraction, so the sentence "assembles" uniformly.
- Original values:
  - Spread 1000 px, seed 117, first-line indent 17% of the width.
  - 80px Inter Display Bold, letter-spacing −0.03em, line-height 110%.
  - On tablet and phone the spread is 0 (static).
- Smoothness comes from Lenis on the original. Here the progress itself is lerped (`k = 0.1` per 60 fps frame, frame-rate independent).

### 2. Photo inside the number (`data-counter`)
- **Layout**: the section is 3 blocks × 100vh. A sticky 100vh layer overlaps them and holds the card: 60% wide, anchored bottom-right, aspect 864/640.
- **The digit trick** (no masks, no SVG clipPath):
  - The card is white, and the digits are black.
  - The photos sit **on top** with `mix-blend-mode: lighten`. lighten keeps the lighter pixel, so white stays white and black is replaced by the photo.
  - The result is the photo visible only inside the digits.
  - Requirement: the photos and the digits must be in the same stacking context (`isolation: isolate` on the card).
- **Odometer**:
  - Each digit is a clipping window holding a vertical `0…9` strip. Window geometry is taken from the original: 53% × 83.7% of the card, left one at top 16.15%, right one at left 47% / top 1.15%.
  - Font-size = window height × 1.25 with line-height .8, so one digit cell equals the window height, and `translateY(−d · cell)` shows digit d.
  - Movement is a critically damped spring, ω = 4.4/s, settling in ≈1.6 s. That matches Framer's `spring, duration 1.6, bounce 0`.
  - Going 2 → 4 visibly rolls past 3, and 5 → 2 rolls back up.
- **State switch**:
  - Active block = `floor((scrollY + vh/2 − sectionTop) / blockHeight)`, i.e. a block becomes active once it covers the viewport middle (Framer: appear-effect targets with threshold 0.5).
  - The photos crossfade over 1.6 s.
- **Copy**: heading and paragraph reveal line by line. Each word rises from 105% inside an `overflow:hidden` mask, with delay = line index × 0.12 s. The line index is measured once from `offsetTop`, never per frame.

## Usage
```html
<link rel="stylesheet" href="motion.css">
<!-- markup between the MOTION comments in index.html -->
<script src="motion.js"></script>
<script>const ss = ScatterStats.mount(document.querySelector("[data-motion]"));</script>
```
- **Scatter only**: an `<h2 class="ss-scatter" data-scatter data-spread="1000" data-seed="117" data-indent="0.17">…</h2>` inside the mounted root.
- **Counter only**:
  - Use `.ss-counter[data-counter]` with `.ss-stick > .ss-card` (one `.ss-win` per digit plus the `.ss-photo` images), followed by `.ss-blocks > .ss-block[data-stat="NN"]`.
  - Put `data-lines` on text that should reveal line by line.
- **More digits**: add a `.ss-win` and give it a position (`.ss-win:nth-of-type(3)`). The values are left-padded with zeros.
- **Fixed stage** (used by Food and Fashion): put one `.ss-panel[data-panel]` per block inside `.ss-stick`. Picture and text then stay in place and switch with the number, and the `[data-stat]` blocks are empty scroll length.
- **More states**: add a `.ss-block`. Photos cycle if there are fewer photos than blocks.
- **API**:
  - `ss.seek(partIndex, value)`: for the scatter part `value` is progress 0..1; for the counter part it is the state index.
  - `ss.destroy()`.

| Option (`mount(root, { scatter: {…}, counter: {…} })`) | Default | Purpose |
| --- | --- | --- |
| `scatter.spread` / `data-spread` | `1000` | Max offset radius (px) |
| `scatter.seed` / `data-seed` | `117` | Changes the scatter layout |
| `scatter.indent` / `data-indent` | `0.17` | First-line indent (fraction of the width) |
| `scatter.minWidth` | `1200` | Below this width the words stay in place |
| `scatter.smooth` | `0.1` | Progress lerp per 60 fps frame |
| `counter.omega` | `4.4` | Spring speed (higher = faster roll) |
| `counter.lineStagger` | `0.12` | Seconds between text lines |

Theme: `--ss-bg`, `--ss-ink`, `--ss-muted`, `--ss-font`, `--ss-margin`.

## Reuse ideas
- **Scatter**: works for any manifesto or about statement, and also for logo walls (logos converging into a grid).
- **Photo inside a number**: works for any big glyph (a year, a percentage, a single word or a brand initial).
  - Swap the black digits for black text or SVG shapes. The lighten trick stays the same.
  - On a dark page, invert it: black card, white glyphs and `mix-blend-mode: darken`.
- **Odometer strip**: works on its own for prices, countdowns or scores, at any size.

## Notes
- The photos are reused from the library (`zoom-field`), and the copy is rewritten.
- The original's black dot cursor is a separate Framer cursor component and is not included.
- Below 1024px the card goes to the top and the copy sits at the bottom of each block. Scatter is static below 1200px, as in the original.
- `prefers-reduced-motion`: words are already assembled, digits jump without rolling, and reveals have no transitions.

## Concept variants
Switch with the floating switcher, or open `index.html?v=food` / `?v=fashion`. Each variant is a `<template data-variant>` with its own layout (`variants.css`); `variants.js` holds the theme.

Same silk, different garment: words that fly in from a seeded scatter, and a sticky odometer whose digits are windows onto a photo (lighten blend). What the words assemble into and what the number means change. Every version opens on a full-screen photo (the scattered words come out from under it) and ends on a closing screen with a way back to the top.

| | Original | Food: receipt + pickup board | Fashion: care label + size tag |
| --- | --- | --- | --- |
| First screen | the team at the table, full bleed | a double smash under "Take a number." | a clothes rail |
| The scattered words land in | a wide manifesto paragraph | a narrow **till receipt** beside the order it lists | a woven **care label** on houndstooth cloth |
| The odometer is | a big two-digit number beside the text | a **pickup board** with **three digits** | a **size tag** hanging on the left |
| What the number means | a statistic (awards, clients) | the **order** being called: double, box for four, last single | the **size** of the garment in the middle |
| Beside the number | the explanation | a photo of that order, wiped in from the top | the garment and its history |
| Inside the digits | team photos | seared crust, fries, sesame bun | houndstooth, darned denim, tartan |
| Last screen | team at work, "Number 84 could be yours." | the folded bag, "That was 207." | the three garments with size and price |

Photos inside the digits (`assets/in-*.webp`) are clamped to the card colour per channel. With `lighten` the card then stays perfectly flat outside the digits, also on cream and linen.
