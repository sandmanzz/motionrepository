# Drift Footer

A footer after [Floema](https://floema.com/en): objects shift horizontally with scroll until they land in place, divider lines grow from the left, and text appears in sequence. The original uses GSAP ScrollTrigger; this version is vanilla JS + CSS transitions, and its objects are photo cut-outs of outdoor furniture standing on the lines.

## Original behavior (Floema)
| Element | Motion | Trigger |
| --- | --- | --- |
| Table (top row) | `x: -3vw → 0` scrub | row top below the screen → row bottom above the screen |
| Pole (address row) | `x: 2vw → 0` scrub | same |
| Chair (links row, left) | `x: -10% → 10%` scrub | row top at 100% → row bottom at 100% |
| Fountain (links row, right) | `x: 100% → 0%` scrub (its own width) | same as the table |
| Line | `width: 0 → 100%`, 1s power2.out, once | line top at 98% of the screen |
| Text | fade + rise 14–20px, stagger 0.04–0.08s | group top at 80% of the screen |

Because the footer sits at the end of the page, the "bottom exits at top" range is never fully reached. In the demo, each illustration's range is shortened via `data-fd-range` so it actually lands when the page runs out.

## Markup
```html
<div class="fd__row" data-fd-trigger>
  <img class="fd__art" src="lamp.webp" data-fd-drift="2vw,0vw" data-fd-range="1,0.55">
  <div data-fd-reveal> <h5>…</h5> <p>…</p> </div>
  <span class="fd__line" data-fd-line></span>
</div>
```
| Attribute | Meaning |
| --- | --- |
| `data-fd-drift="from,to"` | X shift. Unit is `vw`, `vh`, `px`, or `%` (the element's own width). Both values must use the same unit |
| `data-fd-range="start,end"` | Default `1,0`. Starts when the trigger's **top** is at `start × screen height`, ends when the trigger's **bottom** is at `end × screen height` |
| `data-fd-trigger` | The trigger element (default: the direct parent) |
| `data-fd-line` | Line that grows when its top passes 98% of the screen |
| `data-fd-reveal` | Its children appear in sequence when the group is at 80% of the screen, or when the page ends (a last row may never climb that high) |

`DriftFooter.mount(root, { lineAt, revealAt, stagger })` → `{ destroy }`.

## Theme
`--fd-bg`, `--fd-ink`, `--fd-font`, `--fd-pad`, `--fd-line-dur` on `.fd`.

## Notes
- The objects (bar table, path light, oak bench, oak bin) are our own photos, not Floema assets, each in a `.fd__stand` with a soft contact shadow. The large logo is replaced with an "S" glyph + ®.
- From 901px up the footer is exactly one screen tall: every size inside comes from `--fd-u: min(.078125vw, .138889svh)`. Below that it is one column.
- Objects have their own space in the layout and drift only inside it, so they never cross text. When you change a drift distance, check it at the narrowest width.
- The section above the footer (`.pg`) is demo page only. The demo waits for its pictures to decode (2.5 s at most) before it mounts.
- Without JS, everything shows in its final position (the `fd--js` class is only added on mount).
- `prefers-reduced-motion`: illustrations sit at their final position immediately, with no transition.

## Concept variants
Switch with the floating switcher, or open `index.html?v=food` / `?v=fashion`. Each variant is a `<template data-variant>` with its own layout (`variants.css`); the pictures are photos in `assets/`. The engine needs no change, because everything is driven by `data-fd-drift`, `data-fd-range`, `data-fd-line` and `data-fd-reveal`.

Same silk, different garment: horizontal scroll-scrubbed drift that lands things in place, lines that grow, staggered reveals. What drifts, along what, and what landing means change.

| | Original | Food — "Kitchen pass" | Fashion — "Clothesline" |
| --- | --- | --- | --- |
| Page above | a stone house at dusk | a street window at night | a lookbook portrait |
| Layout | glyph and table on the first line, bench and bin on the last | full-width **pass**: a ticket rail on top, a heat lamp, a steel shelf below | a **washing line** across the page, info notes and a folded pile under it |
| The line that grows | row dividers | the **ticket rail** and the **steel shelf** | the **rope** of the washing line, a photo that tiles |
| What drifts in | furniture sliding a little into place | **paper order tickets** slide along the rail; **plates** (burgers, fries, cola) come along the shelf | **garments** are pulled out along the line, from a bunch to their pegs |
| Reveals | link columns | the info is **printed on the tickets** (Kitchen, Hours, Burger Club, Order) | info notes (Atelier, Repairs, Sell with us) |
| Extra life | — | warm lamp light over the pass | each garment sways on its pegs (CSS) |

The rail is the riveted steel side of a photographed conveyor (`rail.webp`), the rope one strand of a photographed ball of wool yarn (`rope.webp`), the pegs a photographed clothes peg (`peg.webp`): its jaws close on the rope, three quarters of the way down.

Tip: in a footer the page ends before a late row can reach a small `data-fd-range` end; pick ends so that every row has landed by the bottom of the page (here .62–.98).
