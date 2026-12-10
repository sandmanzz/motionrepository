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

## Theme (custom properties on `.ol`)
`--ol-bg`, `--ol-ink`, `--ol-card`, `--ol-word`, `--ol-count`, `--ol-font`, `--ol-word-font`, `--ol-word-weight`.

## Notes
- The original wordmark is one SVG per letter; here it is text per letter. For an SVG logo, replace the contents of `.ol__word` with an `<svg>` and give each `<path>` the class `ol__letter` (needs a small change in `motion.js`).
- `mix-blend-mode: difference` on the wordmark turns the letters dark when they pass over a photo. Don't put `transform`/`opacity` on `.ol__center`, or the blend breaks.
- `prefers-reduced-motion`: cards and letters appear immediately, the counter jumps to 100, and the overlay only fades.
- Easing names: the table uses the original's GSAP names. In `motion.js` the cards and letters use a cubic out `1−(1−p)³` (helper `power3Out`, which is GSAP `power2.out`), and the overlay uses `p<.5 ? 2p² : …` (helper `power2InOut`, which is GSAP `power1.inOut`). The difference is visually small; see PATTERNS.md §4 pitfall 14 before copying these helpers.
