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
Copy the `<section class="ak">` block from `index.html`, then:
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

## Theme
`--ak-bg`, `--ak-ink`, `--ak-accent`, `--ak-w` (panel width, default 66.667vw), `--ak-font`, `--ak-display`.

## Notes
- The original fonts (Alliance Neue + a custom display face) are replaced with Inter Tight + Anton from Google Fonts.
- All photos are generated with Higgsfield (GPT Image 2.6); source files are in `_raw/akaru-projects/`.
- `prefers-reduced-motion`: no smoothing and no CSS transitions; the timeline still follows scroll.
