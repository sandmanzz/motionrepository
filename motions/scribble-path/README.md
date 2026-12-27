# Scribble Path

Services section from [Two26 Studio](https://two26.studio/) (Webflow + GSAP ScrollTrigger + DrawSVG + Lottie), rebuilt without libraries. Copy and pictures are our own; everything that stands for a real thing is a photo.

## How it works
- The section has the line's aspect ratio (`1616 / 2187` on desktop, `407 / 1556` under 768px), so the SVG spans it exactly. There are two copies of the path: a faint one (opacity .25) and one that gets drawn.
- Seven `.sp-layer` rows sit at the original measured heights (5.5 %, 19.7 %, 33.8 %, 47.9 %, 62 %, 76.1 %, 90.2 %). Each row is shifted sideways (`--x`: 27 %, −17 %, 5 %, 30 %, −10 %, 20 %, −21 %) so it lands on a loop of the line.
- **Scroll progress**: `P = (0.7·vh − sectionTop) / sectionHeight`, the same as ScrollTrigger `start: "top 70%"`, `end: "bottom 70%"`. It is followed with an exponential lerp (τ 0.3 s), which matches the feel of `scrub: 1.2`.
- **One timeline**, total length 1.12 (the last pill ends after the line). Time `T = P · 1.12`:
  - line: `stroke-dashoffset = L·(1 − T)`, linear over 0 → 1
  - service i of n: `start = max(0, i/(n−1) − .04)`, so each one pops just before the line reaches it
    - icon: `width` 0 → natural, `scale` 0 → 1, opacity, .14 long, `back.out(3.5)`. Because the *width* grows, the two words get pushed apart.
    - pill: `scale` 0 → 1, `rotate` 0 → −5° (`tilt`), opacity, from `start + .02`, .14 long, `back.out(3.5)`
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
      <span class="sp-icon" style="--w:3.7em;--h:3.5em"><img src="assets/balloon.webp" alt=""></span>
      <span class="sp-word">Naming<span class="sp-pill">…</span></span>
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
| `tilt` | `5` | Degrees the pill leans to the left at rest |
| `points` | `null` | Line fraction per service; default evenly spaced `i/(n−1)` (the timeline length follows the last point) |
| `onRender` | `null` | `function (T, line, L)` after every render; `T` = timeline time, the line is drawn to `clamp(T)` |

Theme: `--sp-bg`, `--sp-accent`, `--sp-ink`, `--sp-pill-bg`, `--sp-display`, `--sp-body`. API: `seek(P)`, `total`, `destroy()`.

## Notes
- The original icons are Lottie files. Here they are photos of orange studio objects (balloon, swatches, laptop with a page scrolling in its screen, pencil, clapper, box, camera), about twice as tall as their word. `--w`/`--h` are the size of the object in em; each picture carries a 14 % margin for its own soft shadow. The row keeps its old height, so the layout does not change with the size of the object.
- `.sp-rider` is a photo that sits on the tip of the line (`rider()` in `variants.js`): the marker leans up to 55° so its felt tip points where it is going, and its shadow is a second picture turned 13° further, so the two meet only at the tip.
- Under 768px the mobile path is used and all rows are centred.
- `prefers-reduced-motion`: everything is shown at its end state and the icon loops stop.

## Concept variants
The demo carries the floating, draggable **variant switcher** (`switcher.js` / `switcher.css`, demo chrome only), or open `index.html?v=food` / `?v=fashion`. Each variant in `variants.js` (`{ id, label, concept, business, html, start(host) }`) brings its own markup and layout (`variants.css`) and mounts the same engine on it.

Rule: same silk, different garment. Every variant keeps the effect (a line drawn by the scroll with scrub τ .3 s; each item pops with back.out(3.5) as the line reaches it, the object growing from width 0 and pushing its word aside, the note .02 later), but changes what the line is, the page it runs over, what pops and how it ends.

| | Original | Food — Patty Club "Squeeze your tray" | Fashion — Second Seam "The fitting" |
| --- | --- | --- | --- |
| The page is | a services list on a blank page | a sheet of **crumpled kraft paper**, the tray liner seen from above, 1200 × 2420 | a photo of a **linen dress form** on its stand, 1200 × 2400; the title stands behind its neck |
| The line is | an orange scribble from a **marker** | a glossy **ketchup line** squeezed by a **bottle that rides the tip** and leans against its direction | a **tape measure** with real centimetres, shaded and foreshortened by the body |
| The route | loops left and right | snakes down the paper; every food lies on a bend, its name in the clear between two runs | its loose end hangs over the shoulder, six times round the form (front visible, back hidden), then out to the card |
| What pops | an object between two words + a caption | the **food lands on the paper** (photos) and pushes its name aside; then the price | the **number** grows on a hairline that runs to the tape and pushes its unit aside; then **what will be altered** |
| How it ends | the last service, then the whole kit in a row | the **receipt**: Total $20.00, then a full-screen photo of the booth, "That's your tray, table 7." and "Pay $20.00" | the **fit card** with all six numbers, then a full-screen photo of the hem being pinned and "Book the alteration · from £24" |

**Pictures made from the line.** The ketchup and the tape are not strokes: they are pictures with the same coordinates as the path, uncovered by it. Ketchup: `stroke: url(#pattern)` where the pattern is the picture, so one dashed stroke per frame uncovers it. Tape: an `<image>` under a `<mask>`; every piece that lies on the front has its own mask line, so a turn behind the form uncovers nothing. If you change `KETCHUP` or `TAPE`, bake again:

| Script (`tools/`, needs Python with Pillow) | Writes |
| --- | --- |
| `objects.py` | the cut-outs from `_raw/cutouts/lib` with a soft shadow, the marker and the bottle with a separate cast shadow |
| `food.mjs` | `ketchup.webp` (height map of the line, lit from the upper left), `liner.webp`, `receipt.webp` (quilted from the crumpled paper in our food photos) |
| `tape.mjs` | `tape.webp`, `tape-end.webp`, and prints `TAPE`. It reads the outline of `form.webp` and treats the body as a stack of ellipses |

**Start.** `whenReady()` waits for pictures and fonts (at most 2.5 s), then the line draws itself up to the scroll position. `range()` picks `start` and `end` so the first screen always shows the same part of the story and the last item always arrives before the page ends.

Items pop at the line fraction nearest to their `hit` point, searched forward from the previous one so loops do not confuse the order. Engine options added for the variants (off by default): `points`, `onRender`, `tilt`.
