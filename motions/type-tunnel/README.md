# Type Tunnel

The opening of [Content Architecture](https://www.contentarchitecture.dev/): one sentence repeated along a spiral, seen as the inside of a tunnel. You fall through it into the next section. Our content is Halfday, a back office for small studios.

## How it works

- **One shader, one spiral.** Every pixel becomes an angle and a log radius: `q = log(r) / .158 − zoom − angle`, `ring = floor(q)`. The place along the text is `angle + ring`, 102 characters per turn. Zooming is a plain shift of `q`, so the type is sharp at any depth.
- **Letters** come from a small atlas (44 × 72 px each) with mipmaps, read with `textureLod` because the derivatives break at the seam of the angle. One in ten letters is missing, and whole stretches drop out where a 1D noise is low; now and then a word turns orange.
- **Dive** (1.55 stage heights): the side panel slides away, the camera flies in, and from 42% on a hole opens with radius `far · open^1.45`. The canvas is transparent there; the next section simply lies underneath. The rings move with the rim, so the hole reads as the end of the tunnel.
- **Print** (2.1 stage heights): timesheet rows come out one at a time, a quick push and a short rest, and the counter adds the hours.
- **Hold.** Press and hold for 1100 ms: the tunnel winds up and lights up. Let go when the ring is full and it dives on its own in 2100 ms. Any wheel, touch or key stops the flight.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `TypeTunnel.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `phrase` | `"TYPE TUNNEL   "` | The sentence; end it with spaces so it repeats well |
| `list` | `[]` | `[{ title, rows: [[label, hours]] }]` |
| `dive`, `print` | `1.55`, `2.1` | Scroll lengths in stage heights |
| `spin` | `.012` | Turns per second at rest |
| `smooth` | `9` | Scroll lerp rate per second |
| `holdMs`, `diveMs` | `1100`, `2100` | Hold time, flight time |
| `format` | `~07` | Turns the total into the counter text |
| `onUpdate` | `null` | `({ progress, dive, print })` |

Returns `{ progress, dive(), measure(), destroy() }`.

**Reduced motion.** No spin and no smoothing; the button jumps straight to the timesheet.

**Different from the original.** The hold gesture has a visible ring and a label. The second section and its content are ours.

## Assets

None. Everything is type.
