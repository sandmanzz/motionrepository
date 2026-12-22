# Scribble Path

Services section from [Two26 Studio](https://two26.studio/) (Webflow + GSAP ScrollTrigger + DrawSVG + Lottie), rebuilt without libraries. Copy and icons are our own.

## How it works
- The section has the line's aspect ratio (`1616 / 2187` on desktop, `407 / 1556` under 768px), so the SVG spans it exactly. There are two copies of the path: a faint one (opacity .25) and one that gets drawn.
- Seven `.sp-layer` rows sit at the original measured heights (5.5 %, 19.7 %, 33.8 %, 47.9 %, 62 %, 76.1 %, 90.2 %). Each row is shifted sideways (`--x`: 27 %, −17 %, 5 %, 30 %, −10 %, 20 %, −21 %) so it lands on a loop of the line.
- **Scroll progress**: `P = (0.7·vh − sectionTop) / sectionHeight`, the same as ScrollTrigger `start: "top 70%"`, `end: "bottom 70%"`. It is followed with an exponential lerp (τ 0.3 s), which matches the feel of `scrub: 1.2`.
- **One timeline**, total length 1.12 (the last pill ends after the line). Time `T = P · 1.12`:
  - line: `stroke-dashoffset = L·(1 − T)`, linear over 0 → 1
  - service i of n: `start = max(0, i/(n−1) − .04)`, so each one pops just before the line reaches it
    - icon: `width` 0 → natural, `scale` 0 → 1, opacity, .14 long, `back.out(3.5)`. Because the *width* grows, the two words get pushed apart.
    - pill: `scale` 0 → 1, `rotate` 0 → −5°, opacity, from `start + .02`, .14 long, `back.out(3.5)`
- Rendering only writes when a value changes. The icon's natural width is measured on load, resize and `fonts.ready`.

## Usage
```html
<link rel="stylesheet" href="motion.css">
<section class="sp" data-motion>
  <svg class="sp-line sp-line--desktop sp-line--ghost" viewBox="0 0 1616 2187" preserveAspectRatio="none"><path d="…"/></svg>
  <svg class="sp-line sp-line--desktop" viewBox="0 0 1616 2187" preserveAspectRatio="none"><path data-sp-line d="…"/></svg>
  <!-- same pair with .sp-line--mobile -->
  <div class="sp-layer" style="--y:5.5%;--x:27%">
    <div class="sp-block">
      <span class="sp-word">Brand</span>
      <span class="sp-icon"><svg>…</svg></span>
      <span class="sp-word">Naming</span>
      <div class="sp-pill"><p>…</p></div>
    </div>
  </div>
  …
</section>
<script src="motion.js"></script>
<script>const sp = ScribblePath.mount(document.querySelector("[data-motion]"));</script>
```

## Options
| Option | Default | Meaning |
| --- | --- | --- |
| `start` / `end` | `.7` / `.7` | Viewport fraction where the section top starts and the section bottom ends the timeline |
| `scrub` | `.3` | Smoothing time constant (s) |
| `step` | `.14` | Length of one pop (timeline units) |
| `lead` | `.04` | How early a service pops before the line reaches it |
| `backOut` | `3.5` | Overshoot of the pops |
| `points` | `null` | Line fraction per service; default evenly spaced `i/(n−1)` (the timeline length follows the last point) |
| `onRender` | `null` | `function (T, line, L)` after every render; `T` = timeline time, the line is drawn to `clamp(T)` |

Theme: `--sp-bg`, `--sp-accent`, `--sp-ink`, `--sp-pill-bg`, `--sp-display`, `--sp-body`. API: `seek(P)`, `total`, `destroy()`.

## Notes
- The original icons are Lottie files. Here they are small inline SVGs with CSS loops (spin, bob, wag, pulse, scroll, blink); swap in anything.
- Under 768px the mobile path is used and all rows are centred.
- `prefers-reduced-motion`: everything is shown at its end state and the icon loops stop.

## Concept variants
The demo carries the floating, draggable **variant switcher** (`switcher.js` / `switcher.css`, demo chrome only), or open `index.html?v=food` / `?v=fashion`. Each variant in `variants.js` (`{ id, label, concept, business, html, start(host) }`) brings its own markup and layout (`variants.css`) and mounts the same engine on it.

Rule: same silk, different garment. Every variant keeps the effect (a line drawn by the scroll with scrub τ .3 s; each item pops with back.out(3.5) as the line reaches it, the icon growing from width 0 and pushing its word aside, the pill .02 later at −5°), but changes what the line is, the page it runs over, what pops and how it ends.

| | Original | Food — Patty Club "Squeeze your tray" | Fashion — Second Seam "The fitting" |
| --- | --- | --- | --- |
| The page is | a services list on a blank page | a **paper tray liner seen from above** (red tray, checked wax paper), 1200 × 1700, max 1100px wide | a **dress form** on a stand, 1200 × 2000, with a dashed centre-front line |
| The line is | an orange scribble | a **ketchup zigzag** with a gloss stroke, squeezed by a **bottle that rides the tip** and leans against its direction (`onRender`) | a **tape measure** (yellow band, cm ticks, red every 10): the visible tape is masked by the engine's line, a growing white stroke in a `<mask>` |
| The route | loops left and right | runs through every food on the tray | loops the neck, crosses the shoulders, loops chest, waist and hip (front arc, then back arc), drops to the hem |
| What pops | an icon between two words + a caption pill | the **food lands on the tray** (burger, fries, pickles, dip, shake drawn from above) and pushes its name aside; the pill is a round **price sticker** | the **number on a tape tag** grows between the measurement and its unit; the pill is **what will be altered** |
| How it ends | the last service | the **receipt**: Total $20.00, then a Pay button | the **fit card** is saved, then "Book the alteration" |

Items are placed from viewBox points: each has `at` (where it sits, in % of the section, which has the viewBox's aspect) and `hit` (the point on the line that pops it). Its `points` entry is the nearest line fraction to `hit`, searched forward from the previous one so loops do not confuse the order. Engine options added for this (off by default, so the original is unchanged): `points`, `onRender`.
