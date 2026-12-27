# Akaru Projects Scroll

The opening of [Akaru](https://www.akaru.fr/) up to the projects section. One long sticky section with a single timeline scrubbed by scroll. The original uses GSAP; this is vanilla JS.

## Timeline (1 unit = 0.79 screens of scroll, units 0–14 are used)
On the original site the timeline is 16.5 units in a section 14 screens tall, so 1 unit ≈ 0.79 screens. That pacing is matched through `--ak-unit` / the `unit` option.
All `rem` offsets use the original site's rem: **1rem = 1/144 of the screen width** (html 10px at 1440 width), not 16px.
| Unit | What happens | Easing |
| --- | --- | --- |
| 0 – 5 | The track (hero + 3 panels) shifts left until the last panel sits exactly at x = 0 | power1.out |
| 0 – 5 | Accordion: panel 2 starts at −31vw, panel 3 at −87vw, then they catch up to their original positions | linear inside, progress power3.out (faster than the track — measured from the original site) |
| 0 – 5 | Photos of panels 1/2/3 start at scale 0.6/0.4/0.2 and drop 5/25/35rem, photo content zooms 1.4/1.6/1.8 → 1 | linear |
| 0 – 5 | Panel 3: background `scaleX` 0.2 → 1, details & button slide in from −70rem | linear |
| 3.5 – 9.5 | The skill list lines on the right draw in from the right, stagger 0.15 | power1.inOut |
| 5 – 6 | The first 2 list cards rise (card content & photo move in opposite directions) | power1.inOut |
| 5 – 8 | Panel + list scale to 0.5 from the top-left corner → become the left column | power1.inOut |
| 5 – 13.5 | The left column scrolls up to the end of the list; card photo parallax ±9rem | power1.inOut / linear |
| 7.5 | "Projects" title, number & skill text, paragraph appear (quick reverse when scrolling up) | power3.out |

On load: panels slide in from the right (power4.out, 1.2s) and the hero wordmark rises from a mask.

## Usage
Copy `motion.css`, `motion.js` and the `<section class="ak">` block (`original.html` in `variants.js`), then:
```js
AkaruProjects.mount(document.querySelector(".ak"), { units: 14, smooth: 0.12, mobile: 900 });
```
| Option | Default | Meaning |
| --- | --- | --- |
| `units` | `14` | Timeline length used |
| `unit` | `0.79` | 1 unit = this many × screen heights of scroll. Section height = units × unit + 100vh |
| `smooth` | `0.1` | Progress lerp per frame @60fps (mimics Lenis), frame-rate independent. `1` = no smoothing |
| `mobile` | `900` | Below this width: static stacked layout |

Returns `{ seek(t), destroy() }`. `seek(t)` renders immediately at unit `t` without smoothing (debugging / external control).

Performance: all measurements are read once (load, resize, font ready). Each frame only reads `scrollY` and then writes `transform`, so there is no layout thrash. When idle, the loop writes nothing.

Markup rules:
- Exactly **3** `.ak__feat` with `--i: 0/1/2` and `--c` (panel color).
- `.ak__list` can contain any number of `.ak__card`; the list height determines how far the column scrolls.
- The reveal delay of the right-hand text is set via `--d` (seconds) on each element.

### The accordion without the markup
The maths is exported too, so another layout can run the same effect on either axis, with any number of panels and from any input. Both variants are built this way. The original runs on the same functions with its old numbers.

| Export | Purpose |
| --- | --- |
| `catchUp(from, ft, by)` | Offset of a panel that starts `from` away and is in place once `ft` panels have arrived = `by`. `0` when `by` is 0 |
| `arrive(ft, i)` | `{ p, scale, drop, zoom }` of panel `i`'s picture. `drop` is in rem (1/144 of the screen width). Panels after the third reuse its numbers |
| `corner(t, from, length, to)` | Scale of the whole scene while it shrinks into its `transform-origin` corner |
| `follow({ target, render, tick, skip, start, smooth })` | The smoothed loop. Renders only when the value changed; `tick(dt)` runs every frame. Returns `{ value, jump, invalidate, stop }` |
| `ease`, `clamp01`, `seg`, `lerp`, `px` | Small helpers |

## Variants
Flip between them with the floating switcher or `?v=original`, `?v=food`, `?v=fashion`.

| Variant | Concept | What changes |
| --- | --- | --- |
| Original (`?v=original`) | Stock Motion, studio portfolio. Three project panels slide in and shrink into the first column of the list. | Rebuild of the Akaru opening, scrubbed by page scroll. |
| Food (`?v=food`) | Patty Club, "Slide your tray". A cafeteria counter in glazed tile with a steel top: push the walnut tray along its rail and the grill, fryer, sauces, shakes and till open as overlapping hatches. What you take drops on the tray and slides about as it moves. Past the till the counter shrinks into the corner, the tray tips up as a laid table and the bill prints line by line. | Five panels driven by hand (drag, wheel, arrow keys), with no page scroll. The list is the bill, made of what you took. You can go back to the counter until you pay. |
| Fashion (`?v=fashion`) | Second Seam, "Three drawers". Scroll runs three felt-lined drawers out of an antique walnut chest, a folded pile waiting on its shelf, one under the other: threads, buttons, patches. Contents lag and slide on to the front when a drawer stops. The chest then closes and shrinks into the corner, and what you took is laid on cloth as a mending kit: numbered, priced, with what each thing fixes. | The accordion on its side, with one run and one stop per drawer. The list grows from the visitor's picks, and cloth and list share the numbers. |

Keyboard: every control is a real button and the tray is a slider (arrows, Page Up/Down, Home, End). Hidden stations and closed drawers are `inert`. Focus moves to the kit's title at the end, and back to the tray or the first drawer on restart.

`prefers-reduced-motion`: no smoothing, no loose contents, no flights. The counter goes straight from stop to stop, the drawers follow the scroll exactly, and the bill appears complete. Both endings work.

Things that slide (`loose()` in `variants.js`): each item is a spring pushed by the *change* in its carrier's speed, so it lags at the start, runs on at the stop and settles by itself.

## Theme
`--ak-bg`, `--ak-ink`, `--ak-accent`, `--ak-w` (panel width, default 66.667vw), `--ak-font`, `--ak-display`.

## Notes
- The original fonts (Alliance Neue + a custom display face) are replaced with Inter Tight + Anton from Google Fonts.
- The original's photos are generated with Higgsfield (GPT Image 2.6); source files are in `_raw/akaru-projects/`.
- `prefers-reduced-motion`: no smoothing and no CSS transitions; the timeline still follows scroll.

## Assets of the variants
No Higgsfield credits were used. The page waits for its pictures (at most 3 s) before it fades in.
- `cut-*`, `at-*`: photos. Burgers, fries, onion rings, sauce pots and shakes are cut-outs; the hatches are crops of our own food photos.
- `tiles`: sixteen photographed zellige tiles, laid again in a shuffled 8 × 6 field that repeats without a seam. The file holds only their light and shade (black and white with alpha), so it lies over a flat colour and turns it into glaze. One file makes all five station colours, and the headline and station names are painted under the same glaze. `--tile` sets the size of one tile.
- `rail`: one length of the photographed tray rail, post to post, its ends crossfaded. It is fixed to the counter and moves with it. `steel`: the counter top and front edge of our kitchen-pass photo, mirrored once. `hatch-frame`: the same edge, mitred into a nine-slice.
- `tray`: the walnut tray photo. The darker copy under it is its side. `table`: the red enamel photo in mustard. `paper`: crumpled paper for the bill and every price card.
- `chest-top`, `chest-body`, `front-*`: one front-view photo of the chest cut into its top, its carcass and three drawer fronts, all placed in pixels of that photo (`--u`), so the closed chest lines up again. `chest-top` is a nine-slice and its panel gives with the window. The shelf under the pile is a strip of the tray's walnut with the chest's own base moulding in front.
- `well-*`: the photo of the open drawer; its green felt is kept for the buttons and retoned to sand and slate for the other two. Every chest file has an `-m` twin, a narrow cut for phones.
- `kit-*` (480 × 384, shadows included): spools (one photo, its thread retoned four times), buttons (four photos, laid out in sets), patches (our fabric photos cut with a pinked edge), and two needles on felt.
- `pile`: four folded-clothes photos, stacked. `cloth`: a linen photo with its frayed end. `linen`: the wall behind the chest.
- Drawn in CSS: type, rules, buttons, contact shadows, the arrow to the tables.
