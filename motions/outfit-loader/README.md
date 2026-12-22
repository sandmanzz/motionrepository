# Outfit Preloader

Preloader from [OUTFIT® by ++hellohello](https://outfit.hellohello.is/), rewritten without GSAP.

## Sequence (seconds, after the 0.4 `delay`)
| Time | What happens | Easing |
| --- | --- | --- |
| 0 – 1.6 | 6 photo cards scale 0 → 1 + random rotation ±20°, stagger 0.2 | power3.out, 0.6s |
| 0 – 1.6 | Wordmark letters rise out of the mask (110% → 0), stagger 0.2 in random order | power3.out, 0.6s |
| 0 – 3.0 | Counter `000` → `100` | circ.inOut |
| 2.7 | Counter rises out + fades | circ.inOut, 1s |
| 2.7 | Letters rise out (0 → −120%), stagger 0.08 random | expo.inOut, 1.2s |
| 2.7 | Cards shrink to 0, stagger 0.1 starting from the top card | expo.inOut, 0.6s |
| ~3.0 | Overlay `clip-path: inset(0 0 100% 0)` → wipes away upward | power2.inOut, 1.4s |
| ~3.7 | `onComplete()` (in the original: unlock scroll + `loaded` class) | |

## Usage
```html
<link rel="stylesheet" href="motion.css">
<div class="ol ol--fixed" id="preloader"></div>
<script src="motion.js"></script>
<script>
  document.documentElement.style.overflow = "hidden";
  OutfitLoader.mount(document.getElementById("preloader"), {
    word: "OUTFIT",
    mark: "®",
    images: ["a.webp", "b.webp", "c.webp", "d.webp", "e.webp", "f.webp"],
    onComplete: function () { document.documentElement.style.overflow = ""; }
  });
</script>
```

## Options
| Option | Default | Meaning |
| --- | --- | --- |
| `word` | `"OUTFIT"` | Wordmark text, split per letter |
| `mark` | `"®"` | Small mark at the end, `""` to remove it |
| `images` | `[]` | Photo paths (9:12 ratio). Empty → 6 color blocks from `colors` |
| `colors` | 6 colors | Plain card colors |
| `delay` | `0.4` | Delay before starting |
| `count` | `3` | Counter duration; the whole outro shifts with it |
| `loop` | `false` | Replay automatically (demo/gallery) |
| `loopGap` | `1.6` | Pause before the loop |
| `onComplete` | `null` | Called when the overlay is half revealed |

Returns `{ replay(), destroy() }`.

## Concept variants (`index.html?v=original|food|fashion`)

| Variant | Business | What the effect becomes | Ending |
| --- | --- | --- | --- |
| **Original** | OUTFIT®, fashion studio site | A preloader that plays by itself: six looks land on one pile, `000` → `100`. | The wipe reveals the page. |
| **Food**: deal me dinner | Patty Club, smash-burger delivery | A card game. Five face-down cards are thrown on a pile; **Deal** throws them out face up and each landing adds its price. The big word calls the hand like poker ("Full house" = main + side + drink, £3 off). Tap a card to turn it down, redeal up to twice. | Cards shrink, the counter wipes up, the order ticket slides out. |
| **Fashion**: weigh-in | Second Seam, circular resale & repair | A drop-off counter. Drag, flick or tap garments onto a hanging scale: each lands at its own angle, the pan dips on a spring, the needle swings and the counter shows grams. The big word names the cloth. | The pile shrinks into a parcel, the wipe reveals what each cloth becomes (strips as wide as their weight) and the credit. |

`variants.js` exposes `window.OutfitLoaderVariants = [{ id, label, concept, business, html, start(host) → cleanup }]`. `switcher.js` / `switcher.css` are demo chrome only.

- Everything is a real `<button>`: cards are toggles, garments can be thrown with Enter or Space, and focus moves to the new scene after each wipe. The scene you cannot see is `inert`.
- `prefers-reduced-motion`: every throw, count and wipe jumps to its end state; nothing is skipped.
- Layout is read on load, on resize and when fonts are ready. Frames write `transform`, `opacity` and `clip-path`, plus the counter's text as in the original.
- The garment drag captures the pointer on press, not after the drag threshold: a quick flick can leave the slot before its first move event.

## Building blocks
For scenes that are driven by hand instead of by a loader. `mount()` does not use them and behaves as before.

| Export | Purpose |
| --- | --- |
| `OutfitLoader.run(steps, done, instant)` | Plays `[{ s, d, e, a }]`: start and length in seconds, easing (optional), `apply(p)`. `d: 0` is a plain callback. `instant` jumps every step to its end, in start order. Returns `stop()`. |
| `OutfitLoader.letters(box, text)` | Fills a masked box with one `.ol__letter` span per letter, waiting below the edge. Returns the spans. |
| `OutfitLoader.EASE`, `.rand`, `.lerp`, `.shuffle` | The engine's own easings and helpers. |

## Assets
- `look-01` to `look-06.webp`: the original's photos. The chest logo on `look-01` was retouched out.
- `fab-*.webp`: cloth for the garments and strips. Denim, flannel and tweed are cut from `scatter-stats/assets/tex-*.webp`, wool from `zoom-field/assets/p12.webp`, cotton and satin from `look-01` and `look-06`.
- Menu cards, garment outlines, scale and parcel are inline SVG in `variants.js`.

## Theme (custom properties on `.ol`)
`--ol-bg`, `--ol-ink`, `--ol-card`, `--ol-word`, `--ol-count`, `--ol-font`, `--ol-word-font`, `--ol-word-weight`.

## Notes
- The original wordmark is one SVG per letter; here it is text per letter. For an SVG logo, replace the contents of `.ol__word` with an `<svg>` and give each `<path>` the class `ol__letter` (needs a small change in `motion.js`).
- `mix-blend-mode: difference` on the wordmark turns the letters dark when they pass over a photo. Don't put `transform`/`opacity` on `.ol__center`, or the blend breaks.
- `prefers-reduced-motion`: cards and letters appear immediately, the counter jumps to 100, and the overlay only fades.
- Easing names: the table uses the original's GSAP names. In `motion.js` the cards and letters use a cubic out `1−(1−p)³` (helper `power3Out`, which is GSAP `power2.out`), and the overlay uses `p<.5 ? 2p² : …` (helper `power2InOut`, which is GSAP `power1.inOut`). The difference is visually small; see PATTERNS.md §4 pitfall 14 before copying these helpers.
