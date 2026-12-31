# Photo Swarm

The opening of [Opportunity](https://opportunity.waltonfamilyfoundation.org/) by the Walton Family Foundation. Ours is One Free Hour, a survey about a gift of sixty minutes.

## How it works

- **Everything is a function of scroll**, so it runs backwards just as well.
- **Joining the ring.** A piece follows a curve whose middle point lies further out and further back on the circle, so it arrives along the ring instead of straight at it.
- **The one that stays.** A full-size copy of the scene starts clipped to the small photo's box (`clip-path: inset`) while its picture is scaled to fit that box; both open up together.
- **On a phone** the ring is an upright oval, so sixteen photos still fit.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `PhotoSwarm.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `photos`, `chips` | `[]`, `[]` | Picture URLs, colours of the small squares |
| `keep` | `14` | Index of the photo that grows; the big image must show the same scene |
| `percent` | `67` | The number at the end |
| `drift`, `gather`, `rest`, `grow`, `stat` | `1.3`, `1.3`, `.75`, `1.1`, `1` | Scroll lengths in stage heights |
| `turn` | `.55` | Radians the ring turns while it stands |
| `smooth`, `onUpdate` | `7`, `null` | Scroll lerp rate, `(progress)` |

Returns `{ progress, measure(), destroy() }`.

**Reduced motion.** Three still pictures: the photos, the ring with the question, the answer.

**Different from the original.** The numbers and the survey are invented. The oval ring for phones is ours.

## Assets

Seventeen photos. All pictures are our own, reused from the library. Nothing was generated for this motion.
