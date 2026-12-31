# Recipe index

How to answer "build me a …" with what this library already knows. Find the request type, pick one **lead** motion (the one big idea for that screen) and at most one or two **supporting** blocks. Technique details are in [PATTERNS.md §3](../PATTERNS.md#3-building-blocks); the shared machinery (loop, easing, springs, input, render tech) is in [fundamentals.md](fundamentals.md).

## How to use it

1. Classify the request by **section type** (table below) and by **trigger** (load, scroll, wheel, cursor, hold, click).
2. Pick the lead motion whose *feel* matches the brand ([PATTERNS §1](../PATTERNS.md#1-library-map) "Feel" column). Copy its folder; do not import across motions.
3. Swap the content through `options` and the CSS custom properties. If the brand is different from the demo, change the *form*, not just colours ([PATTERNS §3F](../PATTERNS.md#f-concept-variants-one-motion-several-businesses)).
4. Add supporting blocks only if they are calmer than the lead.
5. Check the cost column against the target device; anything WebGL needs a static fallback.

Cost: **●** DOM/CSS only · **●●** Canvas 2D or many DOM layers · **●●●** WebGL / large assets.

## By section type

| Request | Lead options | Supporting blocks | Cost |
| --- | --- | --- | --- |
| **Preloader / intro** | [`outfit-loader`](../motions/outfit-loader/) (counter + tossed photos + letter mask + `clip-path` wipe) · [`chip-drop`](../motions/chip-drop/) (big tags rain down, then become the hero UI) · [`dither-trail`](../motions/dither-trail/) intro (media dissolves in as dither) · [`tile-bloom`](../motions/tile-bloom/) (guide lines become the page frame, tiles bloom) · [`glyph-slabs`](../motions/glyph-slabs/) (logo fills, tumbles, becomes walls) · [`tape-seam`](../motions/tape-seam/) (rings of colour, the page is the last ring) · [`slat-flip`](../motions/slat-flip/) (hairlines grow into an inverted page) · [`pixel-seam`](../motions/pixel-seam/) (photo out of a mosaic) · [`lamplighter`](../motions/lamplighter/) (sparks switch on a street) · [`shears`](../motions/shears/) (a line is cut into the name) | [`mist-veil`](../motions/mist-veil/) enter gate (noise dissolve) | ● / ● / ●●● |
| **Hero, product or brand** | [`particle-hero`](../motions/particle-hero/) (image → particles + cursor paint) · [`orbit-words`](../motions/orbit-words/) (values orbit a product) · [`ink-logo`](../motions/ink-logo/) (logo as liquid ink) · [`hold-orb`](../motions/hold-orb/) (press & hold to build) · [`dither-hand`](../motions/dither-hand/) (3D object as glyph dither) · [`type-tunnel`](../motions/type-tunnel/) (fall through a spiral of type) · [`cell-split`](../motions/cell-split/) (glass bubbles divide, dive to the product) · [`o-portal`](../motions/o-portal/) (a letter opens into the reel) · [`ascii-form`](../motions/ascii-form/) (3D form in glyphs) · [`word-halo`](../motions/word-halo/) (words orbit in front of and behind a product photo) | letters rising from a mask, `mix-blend: difference` wordmark | ●●● / ● / ●●● / ●●● / ●●● |
| **Hero, photo / media** | [`dither-trail`](../motions/dither-trail/) (pixel cursor trail over media) · [`mist-veil`](../motions/mist-veil/) (cursor reveals a hidden world) · [`pixel-paint`](../motions/pixel-paint/) (generative pixel field, cursor drops colour) · [`sign-field`](../motions/sign-field/) (two-sign field that opens onto a photo) · [`lamplighter`](../motions/lamplighter/) (one photo from night to lit) | ghost cursor autoplay so it reads without hover | ●●● / ●●● / ●● |
| **Scroll story / chapters** | [`akaru-projects`](../motions/akaru-projects/) (one sticky timeline, panels → column) · [`projects/arunika-park`](../projects/arunika-park/) (scroll scrubs video + sound) · [`ink-comic`](../motions/ink-comic/) (engraved comic panels) · [`split-gate`](../motions/split-gate/) (scenes tear open into each other) · [`stair-wipe`](../motions/stair-wipe/) (headlines and photos arrive as stairs) · [`hop-block`](../motions/hop-block/) (a block pushes the words around) · [`word-blocks`](../motions/word-blocks/) (3D word tower) · [`slat-flip`](../motions/slat-flip/) (shutters between full-screen scenes) · [`photo-swarm`](../motions/photo-swarm/) (photos gather round a question) · [`wind-cloth`](../motions/wind-cloth/) (messages printed on cloth in the wind) · [`pocket-drop`](../motions/pocket-drop/) (pictures fall out of a sentence) · [`shears`](../motions/shears/) (sections swing in like loose sheets) | speed sensation (shake/zoom ∝ scroll speed), typed captions | ● / ●●● / ●●● |
| **Scroll-drawn line / route** | [`scribble-path`](../motions/scribble-path/) (line draws, items pop as it passes) · [`flight-path`](../motions/flight-path/) (object rides a path, cards pop) | `back.out` pops, throwable cards | ● |
| **Services / features list** | [`tilt-stack`](../motions/tilt-stack/) (cards pile up tilted over blurred words) · [`scribble-path`](../motions/scribble-path/) · [`chevron-lock`](../motions/chevron-lock/) (sticky notched folders) · [`iso-studio`](../motions/iso-studio/) (isometric wireframe + ASCII beams) | per-scroll word reveal, ruled list (akaru) | ● / ● / ● / ●● |
| **Stats / numbers** | [`scatter-stats`](../motions/scatter-stats/) (words converge, odometer digits with photos inside) · [`photo-swarm`](../motions/photo-swarm/) (ring statistic on a full-screen photo) · [`pixel-seam`](../motions/pixel-seam/) (rolling counters) | line-staggered reveal | ●● |
| **Project gallery / work index** | [`bracket-scroll`](../motions/bracket-scroll/) (endless column snaps into brackets) · [`press-wheels`](../motions/press-wheels/) (paired notched wheels) · [`spiral-index`](../motions/spiral-index/) (halving staircase) · [`screen-tornado`](../motions/screen-tornado/) (3D rings of screens) · [`zoom-field`](../motions/zoom-field/) (zoom & pan field) · [`card-helix`](../motions/card-helix/) (cards on a helix) · [`globe-floor`](../motions/globe-floor/) (endless floor of photo sets) · [`tube-fan`](../motions/tube-fan/) (posters fanned out in a television) · [`wave-wall`](../motions/wave-wall/) (strip of screens in a standing wave) | [`brush-cards`](../motions/brush-cards/) hover reveal, grey → colour on focus | ● / ● / ●● / ●●● / ●● / ●●● |
| **Card hover** | [`brush-cards`](../motions/brush-cards/) (brush stroke reveals second image) · orbiting light ring (press-wheels) · filled button (c2-lenses) | — | ● |
| **Product showcase / catalog** | [`product-swap`](../motions/product-swap/) (wave conveyor + model crossfade) · [`pack-rings`](../motions/pack-rings/) (product tunnel rings) · [`card-helix`](../motions/card-helix/) · [`deck-forms`](../motions/deck-forms/) (one deck: ring, wall, carousel) · [`spin-wheels`](../motions/spin-wheels/) (two wheels pick a pair) · [`disc-rail`](../motions/disc-rail/) (discs on a slanted rail, circled by a pen) · [`foil-deck`](../motions/foil-deck/) (holographic cards) | state crossfade with identical framing | ● / ●● / ●●● |
| **Festival / colourful landing** | [`c2-lenses`](../motions/c2-lenses/) (fixed colour panels, `difference` circles, `lighten` masked text, 3D word ring) · [`tape-seam`](../motions/tape-seam/) (tape with running type between sections) | letters rotating upward | ●● |
| **Tag / skill cloud** | [`chip-drop`](../motions/chip-drop/) (physics pile) · [`orbit-words`](../motions/orbit-words/) · [`ascii-morph`](../motions/ascii-morph/) (text-art morph and shatter) | — | ● / ● / ●● |
| **Footer** | [`drift-footer`](../motions/drift-footer/) (illustration drifts in, lines grow) · [`ink-logo`](../motions/ink-logo/) seamless loop back to the top | growing lines, filled buttons | ● / ●●● |
| **Experimental / lab page** | [`hold-orb`](../motions/hold-orb/), [`dither-hand`](../motions/dither-hand/), [`ascii-morph`](../motions/ascii-morph/), [`mist-veil`](../motions/mist-veil/) | synthesized WebAudio (hold-orb chord, mist-veil pad, arunika effects) | ●●● |

## By trigger

| Trigger the owner asks for | Blocks that already solve it |
| --- | --- |
| "On load, then it settles" | outfit-loader timeline, chip-drop rain → pile, pack-rings intro scale, screen-tornado burst intro, dither-trail dissolve |
| "Scrubbed by scroll" (reverses when scrolling up) | sticky stage + pure `render(t)` (akaru, tilt-stack, orbit-words, c2-lenses, scribble-path, flight-path, chevron-lock, drift-footer, scatter-stats words) |
| "Scroll, but snaps to items" | bracket-scroll (snap after lerp), press-wheels (notch & dock), spiral-index (idle snap), scatter-stats (active block by 50 % rule), disc-rail (dwell curve instead of a snap) |
| "Wheel spins/zooms it, page does not scroll" | screen-tornado (velocity), pack-rings (progress), press-wheels (notches), zoom-field (z), bracket-scroll (column) |
| "Follows / reacts to the cursor" | particle-hero trail grid, dither-trail velocity field, mist-veil trail buffer, ink-logo fluid push, pixel-paint blocks, c2-lenses dodging shapes, iso-studio heat trail |
| "Hold to …" | hold-orb ratchet, dither-hand speed ramp, type-tunnel (wind up, let go, fly) |
| "Drag / throw" | chip-drop grab spring, flight-path throw spring, zoom-field pan with edge bounce, card-helix drag speed |
| "Auto-plays forever" | product-swap conveyor, pack-rings tunnel, card-helix loop, ascii-morph cycle, dither-hand rotation |
| "Let chance decide" | spin-wheels (throw, flap, never the same twice), foil-deck (draw the next card) |
| "Something nicer than a straight line between sections" | pixel-seam (cells), tape-seam (wave of tape), slat-flip (shutter), split-gate (tear) |

## Ready-made combinations

- **Premium product landing**: `particle-hero` → `orbit-words` → `drift-footer`.
- **Event / festival**: `outfit-loader` → `c2-lenses` → speaker cards in the `akaru-projects` column style.
- **Architecture studio**: `zoom-field` homepage → click a tile → `clip-path` wipe to an `akaru-projects`-style project page.
- **Agency portfolio**: half-screen hero + `akaru-projects` accordion (or `bracket-scroll` as the work index), titles with c2 rotateX letters, `drift-footer`.
- **Creative studio services**: `chip-drop` hero → `tilt-stack` services → `scatter-stats` numbers → `ink-logo` loop footer.
- **Fashion e-commerce**: `outfit-loader` → `product-swap` hero → `lighten` masked text over a lookbook photo.
- **Food / delivery brand**: `flight-path` (the order travels) → `pack-rings` products → `pixel-paint` Patty Club griddle variant.
- **Storytelling / travel**: `arunika-park` scrub video per chapter + boards that appear by video time + `clip-path` overlays between chapters.
- **Dark, atmospheric (music, games)**: `mist-veil` gate → `dither-hand` or `ink-comic` hero → `spiral-index` index.

## Rules for combining

- **One big idea per screen.** Supporting motion must be calmer than the lead.
- **One rAF loop per motion is fine**, but never two WebGL contexts visible at the same time on mobile; pause off-screen ones with `IntersectionObserver`.
- **Do not stack two scroll-hijacks** (wheel `preventDefault`) on one page unless each lives in its own full-screen section with a clear exit.
- **Match pacing across sections**: reuse the same scroll smoothing (k ≈ 0.1) and entrance ease (`power3/expo.out`) so the page feels like one system.
- Every combination must still read under `prefers-reduced-motion` ([fundamentals §10](fundamentals.md#10-reduced-motion)).
