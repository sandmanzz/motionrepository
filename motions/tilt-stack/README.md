# Tilt Stack

Source: [Ashley Brooke Creative Studio](https://ashleybrookecs.com/), home page "What we do" services section (GSAP + ScrollTrigger + Lenis, Webflow).

Huge sticky background words ("WHAT / WE / DO") sit behind the section. Each service card rises from below, oversized and tilted, and settles flat with a small spring (back.out) exactly where the previous card stopped, so the cards pile on top of each other. While the first card arrives, the words blur to 16px and fade to 50%.

## How it works (measured at 1440×820, root font-size 16px)

- **Layout (pure CSS sticky):** section height = `(cards + 1) × 100vh` (4 cards → 4100px). The words block is `position: sticky; top: 0`. Each card lives in its own full-height absolute layer with `padding-top: (i+1) × 100vh` and a `sticky; top: 0; height: 100vh` pin that centres the card. Every layer ends at the section bottom, so all cards stay pinned until the section leaves. Later layers have higher z-index → they cover earlier cards.
- **Card:** 598 × 590px, `#d9e3e7`, radius 8px, padding 29.5px; title 61.5px extended grotesk uppercase, keywords 30.7px bold, number 93.5px bold.
- **Card entry tween** (source: `gsap.from(card, { yPercent: 15, scale: 1.25, rotation: random(-25, 25, 5), ease: "back.out" })`, scrub 0.5):
  - progress `p = clamp((y − (i + 115/820)·vh) / (1040/820·vh))`, where `y` = px scrolled past the section top. Start = card top meets the viewport bottom.
  - `e = backOut(p)` with `c1 = 1.70158` (GSAP default) → `k = 1 − e`
  - `translateY = 0.15 · cardHeight · k`, `rotate = rot_i · k`, `scale = 1 + 0.25 · k`
  - The tween length (1040px) was fitted from the live site's matrices, not taken from its `end: "center center"`, because the sticky layout makes ScrollTrigger's computed end later than the nominal one.
- **Background words:** linear `q = clamp((y − 0.325vh) / (1.195vh))`, `filter: blur(16q px)`, `opacity: 1 − 0.5q` (source: `filter: "blur(16px)", opacity: 0.5`, scrub: true).
- **Scrub feel:** one frame-rate-independent lerp on the scroll value, `k = 0.095` per 16.7ms (≈ GSAP `scrub: 0.5`). rAF stops when settled.

Verification (same scroll offsets, original vs rebuild, card 1 top in px): 115 → 794/804, 300 → 619/630, 470 → 456/465, 640 → 286/291, 820 → 105/112, rest 105/115. Blur at 470/1000: 3.33/11.99 vs 3.32/11.98px.

## Usage

```html
<link rel="stylesheet" href="motion.css">
<section class="ts" data-motion>
  <div class="ts-head">…rows of .ts-word / .ts-lede…</div>
  <article class="ts-card">…</article>
  <article class="ts-card">…</article>
</section>
<script src="motion.js"></script>
<script>
  const stack = TiltStack.mount(document.querySelector("[data-motion]"), { rotations: [-5, 5, 0, -20] });
  // stack.seek(0.4); stack.refresh(); stack.destroy();
</script>
```

Cards must be direct children of `.ts`; `mount` wraps each in its layer/pin and `destroy` unwraps them.

## Options

| Option | Default | Meaning |
| --- | --- | --- |
| `rotations` | `"random"` | Entry tilt per card in degrees (array, cycles), or `"random"` = −25…25 step 5 like the source |
| `fromScale` | `1.25` | Entry scale |
| `fromY` | `0.15` | Entry offset as a fraction of card height |
| `restTilt` | `0` | Final tilt in degrees, alternating sign per card (0 = flat like the source) |
| `restTilt` (array) | — | An array gives each card its own final tilt (cycles, no sign flip) |
| `offsets` | `null` | Rest offset of each card from the viewport centre: array of `[x, y]` px, or `function (i, vw, vh) → [x, y]` (re-read on resize). `null` = all centred like the source |
| `tweenStart` / `tweenLength` | `115/820` / `1040/820` | Tween start offset and length, in viewport heights |
| `blurMax` / `fadeTo` | `16` / `0.5` | Background words end blur (px) and opacity |
| `blurStart` / `blurEnd` | `0.325` / `1.52` | Blur range in viewport heights after the section top |
| `smooth` | `0.095` | Scroll lerp per frame (1 = no smoothing) |

CSS tokens: `--ts-bg`, `--ts-ink`, `--ts-card`, `--ts-radius`, `--ts-card-w`, `--ts-card-h`, `--ts-gutter`, `--ts-display`, `--ts-body`.

## Notes / differences from the original

- No GSAP, ScrollTrigger or Lenis: sticky layers + one rAF loop. Lenis smoothing is replaced by the single scroll lerp.
- The demo uses fixed rotations `[-5, 5, 0, -20]` (the set seen on one live load) so it looks the same every visit; pass `"random"` for the source behaviour.
- Fonts: Archivo 125% width / 800 stands in for Universo, Manrope for Mosvita (Google Fonts).
- The source rotates words inside the earlier "We speak…" heading; that block is not part of this motion.
- Under 1024px the source switches to a Swiper carousel; here the stack keeps working with a 440 × 470px card and a stacked words layout.
- `prefers-reduced-motion`: cards and blur jump straight to the end state per scroll position, no lerp.

## Concept variants
The demo carries the floating, draggable **variant switcher** (`switcher.js` / `switcher.css`, demo chrome only), or open `index.html?v=food` / `?v=fashion`. Each variant in `variants.js` (`{ id, label, concept, business, html, start(host) }`) brings its own markup and layout (`variants.css`) and mounts the same engine on it.

Rule: same silk, different garment. Every variant keeps the effect (things rise from below oversized and tilted, settle with back.out onto a sticky pile, the sticky background blurs), but changes what lands, where it lands and what the pile means.

| | Original | Food — Patty Club "Build the Club Stack" | Fashion — Second Seam "Patch the jacket" |
| --- | --- | --- | --- |
| First screen | a still life of the four studio objects | the burger taken apart, six photographed layers | the damaged jacket, close up |
| What lands | four equal service cards, each with its object (photo) | five photographed **burger layers** (bun, patty, cheddar, pickles and onion, bun), then an **order ticket** | a photo of a worn **denim jacket**, then four **fabric patches** (tartan, houndstooth tweed, cream wool with sashiko, ochre corduroy) and the missing **button**, then a **repair tag** |
| Where it lands | dead centre, each on top of the last | each layer **higher** than the last (`up` = bottom of the picture above the burger's bottom, in bun widths), with overlaps tuned so the photos close into one burger; the ticket lands beside it (below it under 1024px) | the jacket in the centre, each patch **on the real hole in the photo** (jacket pixels × scale) at its own resting tilt (`restTilt` array); the tag hangs on the sleeve (from the hem under 1024px) |
| The blurring background | three giant words | the **menu board**: one line per layer | the **repair table** with shears, needle, thread and buttons (photos), "Worn, not done." and the job ticket |
| How it ends | the fourth card | the ticket: "The Club Stack, $11, ready in 6 min", then a full-screen photo of the kitchen pass, "Stacked. Six minutes from now it's yours." | the tag: "Owner no. 2, 4 offcuts, 2 h 40 min", then the mended jacket among other garments |

Tuning per concept: Food `fromScale 1.3`, `blurMax 14`, `fadeTo .16`; Fashion `fromScale 1.18`, `fromY .25`, `blurMax 8`, `fadeTo .55`. Engine options added for this (off by default, so the original is unchanged; verified at scroll 300/470/640 → card top 630/465/291 px, same as before): `offsets`, `restTilt` as an array.

Pictures (`assets/`): everything that lands is a photo cut-out. `patch-*.webp` are cut from fabric photos (pinked or frayed edge, hand stitching) and already carry the light of the jacket folds under them, so keep each patch at its own place. `jacket-repaired.webp` is the finished jacket for the last screen. The demo shows a version once its photos are decoded (1.5 s at most).
