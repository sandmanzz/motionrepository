# Shears

The opening and the leaning sections of [The Line](https://www.thelinestudio.com/), an animation studio. Ours is Shears, a tailor on the second floor.

## How it works

- **Letters are leftovers.** Each letter is a full block minus two to four shapes. All shapes sit in one `evenodd` path, and each grows from its own edge, so the block really is being cut.
- **The middle bar is never cut**, so the name stays in one piece. That is why it works best with letters that have a middle bar anyway: S H E A R F P B G.
- **Sheets** keep their place in the page. Only a transform leans them, around the corner that comes first. Coming in and going out never overlap.
- **Pattern lines** round each photo draw themselves as the sheet settles.
- **The ending** plays the same drawing backwards on scroll: cuts close, cloth shrinks, a line is left.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `Shears.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `word` | `"SHEARS"` | Letters S H E A R F P B G U |
| `stretch`, `tall` | `1.2`, `2.5` | Height of the letters on wide and on narrow screens |
| `line`, `cloth`, `cut` | `950`, `380`, `900` | ms for the line, for the line growing into cloth, for the cutting |
| `enter`, `leave` | `11`, `7` | Degrees a sheet leans when it comes and goes |
| `shift` | `.08` | How far it stands off to the side, in page widths |
| `smooth`, `onCut` | `9`, `null` | Scroll lerp rate, callback after the opening |

Returns `{ cut(p), measure(), destroy() }`. In the markup: `data-sh-sheet`, `data-sh-word="cut"` or `"mend"`, `data-sh-cut`, `data-sh-late`, `data-sh-prop`.

**Reduced motion.** No opening; sheets lie straight, pattern lines are there and the name stays whole at the end.

**Different from the original.** The original counts frames per second and frames its films with camera safe areas. The cuts, the pattern lines and the mending are ours.

## Assets

Three photos, 1840 × 1040, and one cut-out. All pictures are our own, reused from the library. Nothing was generated for this motion.
