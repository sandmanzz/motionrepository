# Word Halo

The ring of words around the bowl on [Chawan](https://chawanset.com/). Ours is Hush, a pair of headphones, and the words are the noises they take away.

## How it works

- **Closing the ring.** Letters are measured once at 100 px; the type size that makes their sum equal to the circumference follows from that.
- **In front and behind** without cutting the photo: the ring exists twice, once below the product and once above. A letter is shown in the ring its angle belongs to.
- **Light.** The near side is bright with `cos^1.6`, the far side a ghost. A word that has been muted stays at 30%.
- **The room.** Window light and the cast shadow (the same cut-out, black, skewed and blurred) move on as you scroll. The photo cannot turn, so everything around it does.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `WordHalo.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `words` | `[]` | `[{ text, from, to, note }]`: loudness before and after |
| `open`, `enter`, `travel`, `end` | `.9`, `.8`, `.85`, `1.1` | Scroll lengths in stage heights |
| `dwell` | `.5` | Share of a word's scroll in which it stays in front |
| `tilt` | `-5` | Lean of the ring in degrees |
| `smooth`, `onChange` | `7`, `null` | Scroll lerp rate, `(index)` |

Returns `{ index, progress, measure(), destroy() }`.

**Reduced motion.** The ring stands with one word in front and changes at once.

**Different from the original.** In the original a 3D bowl turns. The decibel meter and the silence at the end are ours.

## Assets

One cut-out. All pictures are our own, reused from the library. Nothing was generated for this motion.
