# Hop Block

The hero of [Grids by Obys](https://grids.obys.agency/): a black square beside the giant "GRIDS" wordmark. The original is a Readymag page, so every motion is a load or scroll animation stored as widget data. We read that data from the site's widget API, checked it against the live DOM at 1440 × 820, and rebuilt it without libraries. Our wordmark is "FIELD" and the row reads "Every block needs room".

## How it works

**Design units.** Readymag lays out a 1024-wide page and scales it to the window. We do the same: `--hb-u = stage width / 1024` (640 under 700px wide, so the row stays big on phones), and every size is `calc(var(--hb-u) * N)`. Scroll is measured in the same units, `d = (scrollY − sectionTop) / u`, so every number below is the original's.

**Layout** (units): block 191 × 191 at left 32, bottom edge on a baseline 20 above the stage bottom. The wordmark starts 22.5 after the block. Its font size is set so that cap height = block height (cap ratio measured with canvas `actualBoundingBoxAscent` of "H"). If the word is wider than the room left (1024 − 32 − 245.5), it is scaled down to fit. Baselines are aligned with a 0-height inline-block marker, measured once.

**Load** (seconds; Readymag `ease-out` = CSS `ease-out`):
- The block starts at 95 × 95 (scale .497) in the screen centre, 162 higher than its rest position:
  - 0 → 180° (0–1.2 s)
  - → 360° (1.6–2.8 s)
  - flies to its place (−384.5, +162), scale → 1, → 540° (3.2–4.4 s)
- The letters rise 224 with −7° → 0°, at 3.8 + 0.1·i s, 0.6 s ease-out.
- A counter shows 00 / 20 (0.7 s) / 70 (2.5 s) / 100 (3.4 s), then fades at 3.8 s.
- The header rule draws in three pulses in step with it: 25.3 % (0–1.2 s), 63.9 % (1.6–2.8 s), 100 % (3.2–4.4 s).
- Header text and the lede rise out of masks at 4.0 s (1.2 s). A cover lifts off the upper frame at 4.2 s (2.6 s).

**Scroll** (units of d):
- **Letters fall**, last letter first: letter k from the end starts at `10 + 80k`, moves (−40, +300), rotates −7°, ease-in, over the path length 302.6.
- **Word row**: every word moves 1:1 with scroll (`x = X − d`).
- **Hop 1** at d = 1174, path segments whose scroll length is their path length:
  - up to (70, −241) with +90°, ease-out (251)
  - glide to (202, −241), linear (132)
  - down to (302, 0) with +90°, ease-in (261)
- **Shove**: the next word is placed so its front edge touches the block exactly when the block lands. From then on the block's x is pure contact, `302 − (d − landEnd)`, until it is home (302). The word stops there.
- **Fling**: the stopped word's letters fly by `(812 + 101·i, −380)` with a 360° turn, ease-out, each over `length / speed` (speeds .4, .5, .4, .26), so they scatter at different rates.
- **Sweep**: a black bar 961 wide slides out from behind the block 56 before the first push ends, over 992, then slides back.
- **Hop 2**, 1730 after the push ends: rise 50, glide 332, land 502, the same 241 lift and quarter turns.
- If a hop word is too wide to clear the block, the glide gets longer (the block stays up longer), not higher. Our "EVERY" (716) extends it from 132 to 357.

**Header toggles** (as in the original, instant):
- **Grid: On** overlays 8 columns of `rgba(86, 86, 86, .1)` with gutter 10.3.
- **Crazy mode: On** turns the page `#faff00`.

**Performance:**
- `measure()` (load, resize, `document.fonts.ready`) reads the widths and builds the timeline.
- The rAF loop only writes transforms and opacity, and skips frames when nothing changed.
- Scroll is followed with a light lerp: `1 − (1 − .2)^(dt/16.7)`. The original has none; ours removes wheel stepping.

Checked against the live site at 1440 × 820 (design units, block centre offset from rest). The original's numbers lag a little because the browser pane renders slowly:

| d | Original dx / dy / rot | Ours |
| --- | --- | --- |
| 1209 | 18 / −63 / 23° | 15 / −53 / 20° |
| 1280 | 47 / −161 / 60° | 42 / −144 / 54° |
| 1422 | 70 / −241 / 90° | 70 / −241 / 90° |

## Usage
```html
<link rel="stylesheet" href="motion.css">
<section class="hb" data-hb>
  <div class="hb-stage" data-hb-stage>
    <header class="hb-head">… <button data-hb-toggle="grid" role="switch" aria-checked="false"><span>On</span><span>Off</span></button> …
      <i class="hb-rule" data-hb-progress></i></header>
    <div class="hb-upper"><div class="hb-rules" data-hb-drift="1">…</div><p class="hb-lede" data-hb-drift="1">…</p><div class="hb-cover" data-hb-cover></div></div>
    <div class="hb-row">
      <div class="hb-sweep" data-hb-sweep></div>
      <div class="hb-mark" data-hb-mark>Field</div>
      <div class="hb-item" data-hb-item="hop">Every</div>
      <div class="hb-item" data-hb-item="push">Block</div>
      <div class="hb-item" data-hb-item="hop">Needs</div>
      <div class="hb-item" data-hb-item="push" data-hb-stay>Room</div>
      <div class="hb-block" data-hb-block></div>
    </div>
    <div class="hb-loader" data-hb-loader>Loading… <b data-hb-count>00</b></div>
    <div class="hb-cols"><i></i>…×8</div>
  </div>
</section>
<script src="motion.js"></script>
<script>const hb = HopBlock.mount(document.querySelector("[data-hb]"));</script>
```

Markup contract:
- Items pair up in order: each `hop` with the next `push`.
- A `push` without `data-hb-stay` is split into letters that get flung. For an object item, mark the parts yourself with `data-hb-part`.
- `data-hb-box` marks an object item: it sits on the line with its bottom edge instead of a baseline.
- `data-hb-drift="rate"` moves anything left at `rate`·d (after `data-hb-delay`, default 10).
- `data-hb-in` elements rise out of their mask at 4.0 s.

## Options
| Option | Default | Meaning |
| --- | --- | --- |
| `unit` / `unitNarrow` / `narrow` | `1024` / `640` / `700` | Design width, and the one used under `narrow` px |
| `size` / `margin` / `base` / `gap` | `191` / `32` / `20` / `22.5` | Block size, left margin, baseline height, block → wordmark |
| `anchor` | `"bottom"` | `"top"`: the row hangs from a line (no baseline alignment; set `top` in CSS) |
| `lift` / `lead` | `241` / `45` | Hop height; how close the word is when the hop starts |
| `hops` | see above | `[{ at \| gap, rise, glide, land, rotUp, rotDown }]`, the last one repeats |
| `fall` | `{dx −40, dy 300, rot −7, start 10, stagger 80}` | Wordmark letters on scroll |
| `fling` | `{dx 812, step 101, dy −380, rot 360, speeds [.4,.5,.4,.26], fade false}` | Parts of a stopped pusher |
| `sweep` | `{after −56, len 992, hold 10}` | Bar out of the block and back |
| `intro` | `{rot [180,360,540], scale0 .497, from null, letterRise 224, …}` | Load timeline (seconds) |
| `smooth` | `.2` | Scroll lerp per 60 Hz frame (1 = none) |
| `capRatio` | `0` (measure) | Cap height / font size |
| `onFrame` | `null` | `function (d, timeline, blockState)` after each render |

Theme: `--hb-bg`, `--hb-ink`, `--hb-crazy`, `--hb-cols`, `--hb-font`, `--hb-ui`. API: `seek(d)`, `d`, `timeline` (`cycles[]` with `start`, `landEnd`, `pushEnd`), `setGrid(on)`, `setCrazy(on)`, `destroy()`.

## Notes
- `prefers-reduced-motion`: no intro (everything starts in its end state), no scroll smoothing. The scroll timeline still follows the scrollbar, because the user drives it.
- The original's "JUST" letters bunch up while they push and then fly to one shared spot. Ours keep their spacing and fan out. The "tools… powerful" words after hop 2 and the horizontal sections further down the page are not included.
- The original hides this hero on phones. Ours keeps it with a 640-unit design width under 700px.
- Font: Inter Tight 400 (−0.038em) stands in for Obys' custom "Grids" face. "FIELD" was chosen because it fits the room beside the block, as "GRIDS" does.

## Concept variants
The demo carries the floating, draggable **variant switcher** (`switcher.js` / `switcher.css`, demo chrome only). You can also open `index.html?v=food` or `?v=fashion`. Each variant in `variants.js` (`{ id, label, concept, business, html, start(host) }`) brings its own markup and layout (`variants.css`) and mounts the same engine.

Rule: same silk, different garment. Every variant keeps the effect: the block hops what passes and is shoved home by what comes next, with the same path segments and ease-in/out, words at 1:1 with scroll, and pusher parts flung on stop. What changes is what the block is, what the row carries, what a hop and a push mean, and how it ends.

| | Original | Food — Patty Club "Hold the pickles" | Fashion — Second Seam "Rail day" |
| --- | --- | --- | --- |
| The stage | Swiss type specimen: header with Grid / Crazy toggles, thin column rules drifting | the **steel pass**: a photographed counter that moves with the row, a steel rail across the top with the customer's paper **order ticket** hanging from it | a **clothes rail** across the top: everything **hangs** (`anchor: "top"`), the wordmark letters hang on threads |
| The block | a black square | a **kraft burger box** (photo) that **backflips** (rotUp/rotDown 180°) | our **boxy tee on its hanger**, lifted just over the next hook (lift 46) with a small swing (∓9°) |
| A hop means | the word slides under | **"No pickles", "No onion"**: the box jumps the stack of what you said no to | a piece that is fine (**camel coat, striped dress**, tagged "Checked") slides past |
| A push means | the next word shoves it home and its letters fly up-right | **"+ Extra cheese"** shoves the box back, then the slices (and the tag) **drop into the box** (fling toward the box with `fade`) | a **denim jacket that needs mending** shoves the tee along the rail; its **repair tags fly off**, the worn photo fades to the mended one, and the jacket is **lifted off the rail** |
| The ticket | — | each line gets a ✓ as its hop lands or push ends (`onFrame` + `timeline`) | a **repair ledger** ticks the same way |
| How it ends | "■ ROOM" lockup | the **fries carton stays** beside the box; the ticket reads **Ready 18:24**; then a photo of the pass with the bags waiting | the **cardigan stays**: tee and cardigan hang as a pair, then a photo of the tailor at work |

Engine options added for the variants (defaults keep the original unchanged): `anchor`, `fling.fade`, `intro.from` / `intro.rot`, `onFrame`, and the wordmark fit rule. Every object is a photo cut-out in `assets/`; only type, rules, the rail tube and the paper of the tickets are CSS. A cut-out is not square, so its box keeps the photo's ratio (`capRatio` .96 for the burger box). The demo waits for its pictures to decode (2.5 s at most) before it mounts.
