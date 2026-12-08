# Drift Footer

A line-art footer from [Floema](https://floema.com/en): line illustrations shift horizontally with scroll until they land in place, divider lines grow from the left, and text appears in sequence. The original uses GSAP ScrollTrigger; this version is vanilla JS + CSS transitions.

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
  <img class="fd__art" src="lamp.svg" data-fd-drift="2vw,0vw" data-fd-range="1,0.55">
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
| `data-fd-reveal` | Its children appear in sequence when the group is at 80% of the screen |

`DriftFooter.mount(root, { lineAt, revealAt, stagger })` → `{ destroy }`.

## Theme
`--fd-bg`, `--fd-ink`, `--fd-font`, `--fd-pad`, `--fd-line-dur` on `.fd`.

## Notes
- The illustrations (table, lamp post, chair, trash bin) are redrawn from scratch as line SVGs, not Floema assets. The large logo is replaced with an "S" glyph + ®.
- Without JS, everything shows in its final position (the `fd--js` class is only added on mount).
- `prefers-reduced-motion`: illustrations sit at their final position immediately, with no transition.

## Concept variants
Switch with the floating switcher, or open `index.html?v=food` / `?v=fashion`. Each variant is a `<template data-variant>` with its own layout (`variants.css`); the art is inline SVG. The engine needs no change, because everything is driven by `data-fd-drift`, `data-fd-range`, `data-fd-line` and `data-fd-reveal`.

Same silk, different garment: horizontal scroll-scrubbed drift that lands things in place, lines that grow, staggered reveals. What drifts, along what, and what landing means change.

| | Original | Food — "Kitchen pass" | Fashion — "Clothesline" |
| --- | --- | --- | --- |
| Layout | big glyph left, rows of links right | full-width **pass**: a ticket rail on top, a steel shelf below, then the info as order tickets | a **washing line** strung between two posts across the page, grass strip below |
| The line that grows | row dividers | the **ticket rail** and the **steel pass shelf** | the **rope** of the washing line |
| What drifts in | furniture sliding a little into place | **order tickets** slide along the rail from the left (−40 / −55 / −70vw, staggered ends); **plates** arrive from the kitchen side on the right (100 / 90 / 80vw) and stop on the shelf | **garments** are pulled out along the line: all start bunched on the left (−14 … −68vw) and spread to their pegs; a laundry basket slides in under them |
| Reveals | link columns | info **cards as torn order tickets** (Kitchen, Hours, Burger Club, Order) | info as **hang tags** with a punched hole (Atelier, Repairs, Sell with us) |
| Extra life | — | heat lamp over the pass | each garment sways on its pegs (CSS) |

Tip: in a footer the page ends before a late row can reach a small `data-fd-range` end; pick ends so that every row has landed by the bottom of the page (here .54–.95).
