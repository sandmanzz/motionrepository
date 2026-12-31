# Foil Deck

The card stack of [Playback 2026](https://playback.design/2026). Ours is Small Omens, a deck that tells you something minor about today.

## How it works

- **Two textures per card:** what is printed in ink and a mask of what is printed in foil. Only lines and letters are foil, the ground stays dark; that is what keeps it from looking cheap.
- **The foil** gets its colour from the place on the card plus the tilt, and its brightness from a band that sweeps across.
- **Lines draw themselves** from the top while the deck rises.
- **A draw.** The top card leaves sideways, turns once around its upright axis and slides in behind the others. The rest move up meanwhile.
- **With no pointer on it** the deck sways slightly, so the foil also lives on a phone.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `FoilDeck.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `cards` | `[]` | `[{ title, no, text, more, src, cut, window: "arch" \| "round", base: [light, dark] }]`; `cut` marks a cut-out |
| `font` | `"serif"` | Font for the printing |
| `tilt` | `.3` | Radians the front card turns with the pointer |
| `time` | `1.15` | Seconds for one draw |
| `onDraw` | `null` | `(index)` |

Returns `{ index, draw(), destroy() }`.

**Reduced motion.** No sway and no flight; cards change at once. Without WebGL2 the same cards are printed in flat gold.

**Different from the original.** Drawing a card, the omens and the pictures are ours.

## Assets

Three photos and four cut-outs. All pictures are our own, reused from the library. Nothing was generated for this motion.
