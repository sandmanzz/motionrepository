# O Portal

The "Watch" quote block on [Monks](https://www.monks.com/). A big word ("monk") slides in from the top right while the quote above it fades in word by word. Then its O opens into a coloured circle that swallows the screen, and a round video grows out of the letter. As you scroll on, the circle collapses at the centre and you are back on the page. Our version uses the word "rove" (Rove, a ride-film studio) and a coaster point-of-view clip.

## How it works (measured on monks.com at 1024 × 768)

**Pieces.**
- The section is a tall scroller with a sticky stage (100vh). Monks' section is about 1.6 screens tall; ours is 360vh, so the open, hold and close phases each get room.
- The word is an ordinary text line. The "hole" is one of its letters, so its centre and size are simply measured.
- The coloured layer is a full-stage element clipped with `clip-path: circle(r at x y)`. No scaling, so its edge stays crisp.
- The media is a round box inside that layer: `border-radius: 50%` with `overflow: hidden`, holding a video.

**Fly-in.** While the section's top travels from the bottom of the viewport to the top:
- The word goes from `translate(150%, -150%)` to `0`, eased out. Monks measured: `translate(150%, -150%) scale(.5)` to `translate(-50%, -50%)`.
- It also rotates from 0 to −3deg.
- The quote's words rise 10px and fade in, staggered 28ms.

**Open.** For each step, pinned progress runs from .00 to .42:
- The circle sits on the hole's centre. Its radius goes from 0 to the distance to the farthest stage corner (`cover`).
  - Monks: 0 to 923px at 1024 × 768, centred on the O.
- The media scales from the hole's height, `s0 = holeH · .92 / mediaH`, up to 1.
  - Monks: .3166 to 1, a 294px circle, about 29vw.
- At the same time the media travels from the hole's centre to just above the stage centre.
- Easing is `easeInOutCubic`.
- The caption fades in over the last 18%.

**Hold.** Pinned progress .42 to .70. The video plays muted on a loop; the round button pauses it.

**Close.** Pinned progress .70 to 1:
- `to: "center"` is Monks' version. The circle re-centres on the stage (no visible jump, because both circles cover the screen) and shrinks to 0. The media stays put and is clipped away.
  - Monks: `circle(1161px at 50% 50%)` down to 0.
- `to: element` makes the circle travel to that element's centre and shrink to its radius, while the media shrinks into it. This is how the portal hops from letter to letter.

**Smoothing.** Scroll progress is eased toward the target with `k = 1 − e^(−7·dt)`. Monks' scrub also trails the scroll; we did not measure its exact rate, so 7 is set by feel. It behaves the same on any refresh rate.

**Cost.**
- Layout is read only in `measure()`: on load, on resize and once fonts are ready.
- Each frame writes one `clip-path`, one or two `transform`s and one `opacity`. Portals whose state did not change are skipped.
- The video plays only while the portal is open (`o > .6`, `c < .5`).

## Using it in a project

1. Copy this folder.
2. Markup:
   ```html
   <section class="op" data-op>
     <div class="op__stage" data-op-stage>
       <p class="op__word" data-word><span>r</span><span data-hole>o</span><span>ve</span></p>
       <div class="op__layer" data-layer>
         <figure class="op__media" data-media><video muted loop playsinline src="reel.mp4"></video></figure>
         <p class="op__cap" data-cap>Name, title</p>
       </div>
     </div>
   </section>
   ```
3. Load `motion.css` and `motion.js`, then:
   ```js
   OPortal.mount(section, {
     word: "[data-word]",
     steps: [{ from: "[data-hole]", layer: "[data-layer]", media: "[data-media]", caption: "[data-cap]" }]
   });
   ```

Theme it with `--op-bg`, `--op-ink`, `--op-portal` and `--op-media` (the media diameter).

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `stage` | `[data-op-stage]` | Box the portal covers. |
| `word` | `null` | Element that flies in during the approach. |
| `steps` | `[]` | `{ from, layer, media, caption, to }` per portal, in order. `to` is `"center"` (default) or an element to shrink into. |
| `drive` | `"scroll"` | `"manual"` means no scroll. Call `open(i)` and `close(i)`; their promises resolve `true`, or `false` if interrupted. |
| `smooth` | `7` | Scroll lerp rate per second. |
| `open`, `close` | `[0,.42]`, `[.7,1]` | Phases inside each step's slice of pinned progress. |
| `wordFrom`, `wordRotate` | `[150,-150]`, `-3` | Fly-in start (% of the word's size) and resting angle. |
| `mediaY` | `-.04` | Media end centre, as a fraction of stage height from the middle. The caption follows it (`--op-my`). |
| `startScale` | auto | Media scale at the hole. |
| `openMs`, `closeMs` | `900`, `700` | Manual-drive tween lengths. |
| `onUpdate` | — | `({ approach, progress, steps: [{ o, c }] })` on every rendered frame. |

API: `{ open(i), close(i), set(i, o, c), progress, measure(), destroy() }`. A `[data-op-play]` button inside the media toggles the video.

**Reduced motion.** The word is already in place and there is no smoothing. Each portal snaps open or closed instead of scrubbing, and manual tweens are instant. The video waits for the play button.

## Variants

| Variant | Concept | What changes |
| --- | --- | --- |
| Original (`?v=original`) | Rove, ride-film studio. Quote block: the word flies in, its O opens into the reel, and the circle collapses at the centre as you leave. | Rebuild of the Monks block. |
| Food (`?v=food`) | Patty Club, "Combo hop". The opening screen shows the three things together. Then there is no flying word: "COMBO £9.00" stands still and the portal hops letter to letter. The first O opens the burger, which shrinks into the second O. That O opens the fries, which shrink into the 0 of £9.00. The 0 opens the shake, which shrinks into the round Order button, which then grows into "Add combo · £9.00" (clicking Order early skips to that point). Chips at the bottom tick off each item. | Three chained portals (`to` is the next hole). The ending lands in a button, and each item stays sitting in its letter. It ends on a red block: "On the grill. Ready in nine." and the order number. |
| Fashion (`?v=fashion`) | Second Seam, "Button up". Half the screen is the photographed front of a houndstooth coat, with four real buttons, each a different one, on its four buttonholes. Clicking one opens it, in the button's own colour, into the person who wore the coat (years, city, what they mended). "Sew it back on" (or Esc) collapses the portal into the same button, and a cross of photographed thread is pulled through its holes. When all four are sewn, "Reserve the coat · £140" appears. | Click-driven (`drive: "manual"`), with no scroll. The portal returns to where it came from, and focus moves to the close button and back while the page behind is `inert`. |

## Assets

- `reel.mp4`: 540 × 540 crop of our coaster clip (`_raw/arunika-park/clips/guntur.mp4`), 4.5 s, H.264 CRF 30, 360 KB. `reel-poster.webp` is its first frame.
- `menu-double.webp`, `menu-shake.webp`, `combo.webp`: cut-out food photos on a lit background in the colour of their portal. `menu-fries.webp` is a close-up photo of fries.
- `coat-front.webp`: a photo of a houndstooth overcoat (lapels, front edge, four buttonholes). It covers the panel with its own 4:5 ratio and the buttons are placed in % of it, so they stay on the buttonholes at every size. `button-*.webp`: cut-out photos. `thread.webp` and `thread-ecru.webp`: a piece of the thread from our needle photo, straightened; the second one is bleached for the terracotta button. `look-0*.webp`: square crops of our outfit-loader portraits.
- Drawn in code: only the play icons.
