# Stock Motion

> Working on this repo (human or AI)? Read [HANDOFF.md](HANDOFF.md) first.

A personal library for storing motions/interactions found on the web. Pure front-end: no build, no dependencies.

## Running
```bash
node server.js
```
Then open `http://localhost:4173`. Use this server, not `python3 -m http.server`: scrubbed video needs HTTP Range, and WebGL motions cannot read images from `file://`.

## Structure
```
StockMotion/
├── index.html            gallery (search + category filter, live preview)
├── viewer.html           detail page: viewer.html?m=<id>
├── assets/               ONLY for the library shell (gallery & viewer css/js)
├── motions/
│   ├── registry.js       list of all motions  ← the only file you edit when adding one
│   ├── _template/        skeleton for a new motion
│   └── <id>/             one motion = one self-contained folder
│       ├── index.html    standalone demo (markup block marked by MOTION comments)
│       ├── motion.css    all selectors use a unique prefix
│       ├── motion.js     one global: Name.mount(el, options) → { destroy }
│       ├── assets/       images/video specific to this motion
│       └── README.md     how it works, options, usage
├── projects/<name>/      landing pages / full concepts (not standalone motions)
├── studies/<site>.md     deep teardowns of reference sites
├── docs/                 cross-motion knowledge: fundamentals.md, recipes.md
├── server.js             static dev server with Range support
└── _raw/<id>/            source files (original generated PNG/MP4), not used by the site
```

## Rules that keep a motion easy to lift into a project
- A motion folder **must not** import anything from `/assets` or from another motion.
- Content (text, image paths) comes in through `options` in `index.html`, not inside `motion.js`.
- All CSS classes use that motion's prefix (`.ps__…`); theming goes through custom properties.
- Always provide `destroy()` and respect `prefers-reduced-motion`.

To take a motion into a project, copy `motions/<id>/` and follow the README inside it.

## Adding a motion
1. Copy `motions/_template` → `motions/<id>`.
2. Build the motion inside that folder.
3. Add one entry to `motions/registry.js` (`id` = folder name).

## Current contents
| id | Motion | Source |
| --- | --- | --- |
| `product-swap` | Product Swap Conveyor (+ Food, Fashion variants) | switchblade-awwwards.vercel.app |
| `particle-hero` | Particle Relief Hero (+ Food, Fashion variants) | tigris.lorolabs.ai |
| `outfit-loader` | Outfit Preloader (+ Food, Fashion variants) | outfit.hellohello.is |
| `orbit-words` | Orbit Words (+ Food, Fashion variants) | switchblade-awwwards.vercel.app |
| `drift-footer` | Drift Footer (+ Food, Fashion variants) | floema.com |
| `akaru-projects` | Akaru Projects Scroll (+ Food, Fashion variants) | akaru.fr |
| `c2-lenses` | C2 Lenses (+ Food, Fashion variants) | c2mtl.koki-kiko.com |
| `zoom-field` | Zoom Field (+ Food, Fashion variants) | powerhouse-company.com |
| `ink-comic` | Ink Comic (+ Food, Fashion variants) | santionispirits.com (2D) |
| `card-helix` | Card Helix (+ Food, Fashion variants) | ebuka.marketing |
| `press-wheels` | Press Wheels (+ Food, Fashion variants) | carterogunsola.com |
| `iso-studio` | Iso Studio (+ Food, Fashion variants) | breydaqs.com |
| `scatter-stats` | Scatter Stats (+ Food, Fashion variants) | mobius.framer.website |
| `screen-tornado` | Screen Tornado (+ Food, Fashion variants) | yuusuke.work |
| `ink-logo` | Ink Logo (+ Food, Fashion variants) | neuv.fr |
| `chip-drop` | Chip Drop (+ Food, Fashion variants) | stevenatallah.com |
| `hold-orb` | Hold Orb (+ shape, Food, Fashion variants) | tesseract.postminimal.agency |
| `pixel-paint` | Pixel Paint (+ Food, Fashion variants) | aidesign.guide |
| `brush-cards` | Brush Cards (+ Food, Fashion variants) | two26.studio |
| `scribble-path` | Scribble Path (+ Food, Fashion variants) | two26.studio |
| `dither-trail` | Dither Trail (+ Food, Fashion variants) | lamalama.com |
| `chevron-lock` | Chevron Lock (+ Food, Fashion variants) | sakazuki.io |
| `flight-path` | Flight Path (+ Food, Fashion variants) | cravburgers.shop |
| `spiral-index` | Spiral Index (+ Food, Fashion variants) | depoluxe.xyz |
| `ascii-morph` | ASCII Morph (+ Food, Fashion variants) | aino.agency |
| `mist-veil` | Mist Veil (+ Food, Fashion variants) | overworldaudio.com |
| `pack-rings` | Pack Rings (+ Food, Fashion variants) | deltacafes.com |
| `dither-hand` | Dither Hand (+ Food, Fashion variants) | astrodither.robertborghesi.is |
| `bracket-scroll` | Bracket Scroll (+ Food, Fashion variants) | obys.agency |
| `tilt-stack` | Tilt Stack (+ Food, Fashion variants) | ashleybrookecs.com |
| `word-blocks` | Word Blocks (+ Food, Fashion variants) | santalarch.com |
| `ascii-form` | ASCII Form (+ Food, Fashion variants) | romainavalle.dev |
| `hop-block` | Hop Block (+ Food, Fashion variants) | grids.obys.agency |
| `o-portal` | O Portal (+ Food, Fashion variants) | monks.com |
| `split-gate` | Split Gate (+ Food, Fashion variants) | monument.tv |
| `type-tunnel` | Type Tunnel | contentarchitecture.dev |
| `sign-field` | Sign Field | booleansequence.niceunderground.xyz |
| `deck-forms` | Deck Forms | premotio.com |
| `globe-floor` | Globe Floor | labs.griflan.com |
| `glyph-slabs` | Glyph Slabs | crl-2026.webflow.io |
| `tube-fan` | Tube Fan | arcmarumo.com |
| `cell-split` | Cell Split | polpharmabiologics.com |
| `stair-wipe` | Stair Wipe | productionportugal.com |
| `spin-wheels` | Spin Wheels | fineacts.co |
| `tile-bloom` | Tile Bloom | loopsii.com |
| `disc-rail` | Disc Rail | a24.raviklaassens.com |
| `slat-flip` | Slat Flip | siena.film |
| `word-halo` | Word Halo | chawanset.com |
| `pocket-drop` | Pocket Drop | butter.video |
| `wave-wall` | Wave Wall | jesperlandberg.com |
| `pixel-seam` | Pixel Seam | niice.nl |
| `foil-deck` | Foil Deck | playback.design |
| `photo-swarm` | Photo Swarm | opportunity.waltonfamilyfoundation.org |
| `tape-seam` | Tape Seam | sweet-tape.com |
| `wind-cloth` | Wind Cloth | lettra.dev |
| `lamplighter` | Lamplighter | vertigomkt.com |
| `shears` | Shears | thelinestudio.com |

## Concept variants
Some motions ship extra concepts for other businesses, switched with a floating, draggable switcher inside the demo (or `?v=<id>`; the viewer lists them). The motion stays the same; the form changes: layout, what the effect acts on, what the user does and how it ends. Pictures of real things are photos, never drawings. Method and brands: `PATTERNS.md` §3F.

| Motion | Variants |
| --- | --- |
| `card-helix` | Food — large order tickets snap to one burger, which goes in the bag · Fashion — one trench coat, four owners, told by scrolling hang tags |
| `drift-footer` | Food — a kitchen pass: tickets on the rail, plates along the steel shelf · Fashion — garments pulled out along a clothesline |
| `ink-logo` | Food — a takeaway bag that soaks up the ketchup of its own printed name · Fashion — a linen panel standing in a tub of indigo that climbs its folds |
| `particle-hero` | Food — a night flight over a real city in particles, the route in red · Fashion — a photographed trench coat unpicked at its seams, held by terracotta thread |
| `orbit-words` | Food — an oak turntable brings sides round to your seat and onto the bill · Fashion — a denim jacket goes from torn to mended as its repair stages travel round it |
| `scatter-stats` | Food — a receipt, then a pickup board that calls each order beside its photo · Fashion — a care label, then size tags filled with the garment's own cloth |
| `chip-drop` | Food — nine burger layers fall into an open box · Fashion — folded clothes fall into a three-bay oak shelf to be sorted: keep, mend, resell |
| `pixel-paint` | Food — press a griddle: patties spread, sear and are served · Fashion — darn the moth holes of an Aran jumper |
| `hold-orb` | Shapes — Tesseract (original) · Simplex · Orthoplex; Food — a photographed burger builds up layer by layer while you hold · Fashion — needle, darned patch and button settle on a real shirt |
| `iso-studio` | Food — a kitchen display with a live order status and heat-camera prints that turn into photos · Fashion — a tailor's ledger whose verb keeps changing and whose cyanotypes develop into colour |
| `c2-lenses` | Food — 44 photo lenses slide together into a burger · Fashion — about 440 buttons gather into a shirt |
| `tilt-stack` | Food — burger layers stack upward, the order ticket lands last · Fashion — patches land on a worn jacket's tears, a repair tag pins on |
| `brush-cards` | Food — sauce zig-zag turns kraft-paper prints into full-colour dishes, a tray ends in an order · Fashion — dye strokes mend a 3×3 quilt for good, then it is cut into a coat |
| `flight-path` | Food — a scooter drives the real streets of an aerial photo to your door, ETA counts down · Fashion — a needle sews round shirt pieces cut from real linen, thread laid behind it, label stitched last |
| `word-blocks` | Food — slide up the head count, named boxes drop into a stepped tower for the office · Fashion — a stockroom lift: ask for a piece, the cubbies cycle round until yours opens |
| `dither-hand` | Food — hold to blend: a photographed blender comes out of its glyph cells, then the shake is named, priced and poured · Fashion — a photographed cast-iron sewing machine on a pedal; rush the curve and the stitches wander |
| `screen-tornado` | Food — pull the lever and whirl soft serve into a waffle bowl, then top it · Fashion — twirl a skirt of remnants until the hem shows its mend |
| `press-wheels` | Food — sides hang above, sauces ride below: hold one wheel, turn the other, dip · Fashion — two swap rails geared by value: yours turns, its match comes round |
| `ascii-form` | Food — hold a heat lamp over a cheeseburger and serve before the cheese hits the board · Fashion — knit a jumper row by row from the chart; it unravels if you stop, and once bound off it turns into the photograph it was read from |
| `bracket-scroll` | Food — scroll round 24 hours, the brackets close on a delivery slot · Fashion — run three films past the crop marks, circle three frames, get a printed spread |
| `ink-comic` | Food — a heat slider inks photographed chillies onto a gold-foil hot-sauce label, then the label is pressed onto the bottle · Fashion — old clothes print a shop credit note: hold it to the light, sign it, cut it out |
| `akaru-projects` | Food — push a tray along a cafeteria counter that opens up hatch by hatch, the till prints the bill · Fashion — scroll runs three drawers out of a chest, your picks are laid out as a priced mending kit |

## Projects
| Folder | Contents |
| --- | --- |
| `projects/arunika-park` | Amusement park landing page: scroll = riding a roller coaster |

## Studies
In-depth teardowns of reference sites (how it works, design, how it's built, reusable playbook):
| File | Site |
| --- | --- |
| `studies/santioni-spirits.md` | santionispirits.com (Active Theory + Plan8) |

## Knowledge docs
| File | What it answers |
| --- | --- |
| [PATTERNS.md](PATTERNS.md) | Library map, every reusable building block with its formula, pitfalls, extraction method |
| [docs/fundamentals.md](docs/fundamentals.md) | How the animations work underneath: frame loop, timeline of `t`, easing formulas, lerp/spring/inertia, scroll/wheel/drag/hold mapping, choosing CSS/SVG/Canvas/WebGL, shader recipes, physics, reduced motion |
| [docs/recipes.md](docs/recipes.md) | "Build me a hero / preloader / gallery / …" → which motions and blocks to combine, with cost |
