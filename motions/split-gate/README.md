# Split Gate

The section changes on the homepage of [Monument](https://monument.tv/): a landscape tears up over the big headline along a ragged edge while its layers climb at different speeds, then the landscape splits at its horizontal rule and the next chapter opens from that line. Timings and polygons come from the site's own script and stylesheet (GSAP ScrollTrigger); this version has no libraries. Our content is Longwave, a documentary studio.

## How it works

Everything runs on one sticky stage. Scroll progress is mapped to timeline units (`t`), and each part reads its own delay and duration from it. The numbers are the original's; only `enter` and `exit` below are scroll lengths, in stage heights.

**1 → 2, the rise** (`enter` 3.1, `t` 0 to 3.8)
- Scene 2 is clipped by a six-point polygon whose four upper corners each rise from 100% to 0% on their own clock:

  | Corner | x | Delay | Duration | Ease |
  | --- | --- | --- | --- | --- |
  | 1 | 0 | .9 | 1.1 | quart in-out |
  | 2 | 27.7% → 10% | .65 | 1.35 | quart in-out |
  | 3 | 92.7% → 75% | 0 | 2 | quad in-out |
  | 4 | 100% | .25 | 1.75 | quad in-out |

  The right side leads, the left follows, so the edge is never straight.
- **Parallax.** The photo is stacked four times: the full picture, then cut-outs of the far, middle and near ground. Layer `i` of `n` starts `10 + 2.5^(n − i)` % too low (49, 25.6, 16.3, 12.5) and settles over 2.7 units. The sky travels furthest, so the mountains rise from behind the hills. Because the full picture is at the back, there are never holes.
- A dark veil fades to .75 over scene 1. The whole photo drifts up another 6.5%.
- From 1.75 on, the rules draw themselves and the text flies in from beyond the nearest stage edge, tilted 3° and settling straight.

**2 → 3, the split** (`exit` 1.6, `t` 0 to 2.5)
- Scene 2 is cloned once. One copy keeps everything below the rule, the other everything above it (`inset()` clips). Their text moves 30% apart. The photo layers move apart too: 23, 15, 11, 9% down in the lower half (sky first), 9, 11, 15, 23% up in the upper half (foreground first).
- Scene 3 opens from the rule with a second polygon: three points climb to the top, three fall to the bottom, again each with its own delay.
- The title scales .85 → 1, and its words slide in from the middle outwards. We spread the word delays over 1.5 units so any number of words fits; the original adds half a unit per word.

**Snap.** Stop scrolling inside a transition and it finishes itself in 1.75 s, or goes back if you were less than 30% in. Any wheel, touch, pointer or key input cancels it.

**Cost.** Layout is read only in `measure()`. A frame writes clip-path, transform and opacity, and only for the transition that moved.

## Using it in a project

1. Copy this folder.
2. Use the markup of the original variant in `variants.js`. The `data-sg-*` attributes are listed at the top of `motion.js`.
3. Load `motion.css` and `motion.js`, then call `SplitGate.mount(section)`.

For your own photo, export the full picture plus cut-outs (transparent WebP, same size) of each distance, and list them back to front. Give `.sg__layers` the colour of the photo's top row; it shows above the picture for a moment while the layers climb.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `enter`, `hold`, `exit`, `rest` | `3.1`, `.7`, `1.6`, `.8` | Scroll length of each part, in stage heights |
| `snap` | `.3` | Share of a transition after which it finishes itself; `0` turns snapping off |
| `snapMs` | `1750` | Length of the snap |
| `smooth` | `8` | Scroll lerp rate per second |
| `onUpdate` | `null` | `({ progress, enter, exit })` on every rendered frame |

Returns `{ progress, measure(), destroy() }`. Also exported for click and drag versions: `gate(kind, p, origin)` with kind `"rise"` or `"middle"` (clip-path string), `layerOffset(i, n)`, `span(t, at, dur, ease)`, `tween(ms, onStep, onDone, ease)`, `EASE`.

**Reduced motion.** No smoothing and no snapping: scenes switch halfway through each transition. The click and drag variants jump to their end states.

## Variants

| Variant | Concept | What changes |
| --- | --- | --- |
| Original (`?v=original`) | Longwave, documentary studio. The valley rises over "Quiet places, out loud", then splits at its rule and "Small crews go further than big trucks" opens from the middle. | Rebuild of the Monument sequence. |
| Food (`?v=food`) | Patty Club, "Between the buns". The screen is a shut burger, photographed close up. Each filling you pick tears open its own ragged band in the middle, with its layers climbing, and pushes the bun halves (and the words OPEN / WIDE) apart. "Close it up" slams it shut into an order. | Click-driven, no scroll. The words fade once two fillings need their place. Up to five tears stack up and can be closed one by one; the ending is a total and an order. |
| Fashion (`?v=fashion`) | Second Seam, "Unzip it". Pull the brass zip down a houndstooth coat, photographed close up, and the front opens in a V on a tartan lining, a sewn-in label and a price tag at three depths. The cloth moves aside with its folds, and the tapes with their teeth follow the edge. Past 80% the coat falls open by itself. "Zip it back up" closes it. | Drag-driven (or arrow keys: the zip is a slider). The tear runs top to bottom instead of across. |

## Assets

- `valley-full/far/mid/near.webp`: our own generated photo (`_raw/akaru-projects/5-valley.png`), cut into layers with hand-placed ridge lines refined to the nearest edge.
- Food: `band-*.webp` are the fillings, cut out and set side by side from our own generated photos. The `-back` files are the further row that climbs behind the front one. `tex-crumb.webp` is the toasted face of the lower bun.
- Fashion: everything is a photograph.
  - `coat-left/right.webp`: the two fronts, cut from one photo of a houndstooth overcoat (`_raw/cutouts/lib/coat-front.webp`). The buttonholes were covered with pieces of the same cloth; the left front got the mirrored stitched edge of the right one.
  - `zip-shut.webp` (the closed chain) and `zip-left/right.webp` (the open tapes): tiles of exactly ten teeth, so they repeat without a seam. `zip-pull.webp` is the slider with its leather tab.
  - `label.webp` is linen, dyed charcoal. `tex-tartan.webp` and `folds.webp` make the lining, `coat.webp` is on the tag.

**The bent coat (Fashion).** One canvas over the lining draws both fronts. Every 2 px row of cloth is moved aside by the distance the edge has moved. Next to the zip it follows the edge exactly; further out it follows an ever smoother version of it (`FAR`), so the V fades into soft drape. The tapes are laid along the edge in 3 px slices, counted from the slider up, and below the slider the shut chain is laid whole. About 1,500 to 3,000 `drawImage` calls per frame, only while the zip moves.
- Food and Fashion wait for their pictures (at most 2.5 s) before they fade in.
