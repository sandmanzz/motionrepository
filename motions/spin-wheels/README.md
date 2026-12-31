# Spin Wheels

The idea picker of [Fine Acts](https://fineacts.co/): two discs of words and a round button between them. Ours carries food: Toss Up, a burger bar for people who cannot decide.

## How it works

- **A wheel is one number**, its angle. Item `i` is chosen when `angle = −i · 360 / n`.
- **A throw** adds three to five full turns plus the way to a random other item, in 2 to 2.5 s with `power4.out`. The two wheels turn against each other and start 90 ms apart. The same item never comes twice in a row.
- **The chosen item** grows to 1.22 and stands upright where the wheels meet; the others are .8. The hub shows the name that is passing.
- **The flap** is knocked 24° by every peg and springs back, so you can see the speed.
- **By hand.** Drag a wheel and let go: it runs on and settles on an item. Click or tab to any item to bring it round.
- **The order** disappears while something turns and comes back with the new price when both wheels stop.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `SpinWheels.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `main`, `side` | `[]` | `[{ name, src, … }]` |
| `result` | name + name | `(a, b) → { text, link, href }` |
| `turns`, `seconds` | `[3, 5]`, `[2, 2.5]` | Random between these |
| `pegs` | `4` | Pegs per item |
| `onResult` | `null` | `(a, b)` after both stop |

Returns `{ spin(), pick("main" | "side", i), value, destroy() }`.

**Reduced motion.** The wheels jump to the new pair.

**Different from the original.** The original has words at 3 o'clock on both discs, a tick and a View button. Ours has photos that meet in the middle, pegs with a flap, dragging and a price.

## Assets

Ten cut-outs from `_raw/cutouts/lib/`. All pictures are our own, reused from the library. Nothing was generated for this motion.
