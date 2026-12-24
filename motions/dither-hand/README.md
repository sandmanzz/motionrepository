# Dither Hand

Source: [AstroDither — Robert Borghesi LAB](https://astrodither.robertborghesi.is/) (Three.js WebGPU + TSL experiment)

A big hand made of dither glyphs (purple squares, outlined squares, circles, pink squares, plus signs) rotates in the centre of a black warp field. A grey wireframe of the same model sits on top, 450 wireframe shards fly towards the camera, and a spectral barrel blur smears everything near the edges into rainbow streaks (the bottom of the wrist becomes a pink/rainbow scanline). **Hold the pointer (or Space with the section focused) for speed**: time accelerates up to 20x; release and it eases back to 1x. The HUD shows the scaled clock (`MM:SS:mmm`) and the speed (`1:00x`).

## How it works
Numbers come from the source bundle (`Layout.astro…js`, `Bottom.astro…js`).

- **Camera**: perspective, fov 45°, at z = 10, near 1 / far 100; clear colour `#080808`.
- **Hand** (source: `hand.glb`, rebuilt procedurally): 12 capsules + one rounded box, smooth-union (k 0.045). Scale = `visibleHeight × 0.9 / modelHeight` (0.7 on mobile), base at y = -5.3 (-4.3 mobile), `rotation.y = elapsed × 0.65`.
- **Dither** (source `Hand-q` pass): the hand is ray-marched into a texture of **one texel per 12 px cell** (≈120×69 rays at 1440×820). Luminance is quantised `floor(lum × 5)` → glyph 0 plus, 1 pink square, 2 circle, 3 outlined square, 4 purple square (same order as the source's `icons.png`, drawn procedurally here). The outer 1/12 of every cell is the border colour `#4A1349`; cells with alpha < 0.025 are skipped.
- **Lighting**: the source's three point lights (3,16,-1), (-12,2,-2), (0,-4,1) act as side/rim lights: `lum = (0.66 + .55·d1 + .5·d2 + .28·d3) × mix(.45, 1, ao)`. Front faces land on level 3 (outlined squares), lit sides on level 4 (purple), creases on 2 (circles). Measured at t = 1.2 s: `[0, 1, 48, 493, 210]` cells per level.
- **Wireframe**: capsule rings (7 segments) + a subdivided palm box, same transform, drawn last without depth test (source: `hand-low` wireframe, `renderOrder 1000`), colour `#F0F0F0 × 1.8`, alpha 0.22.
- **Dust** (source `amount: 450`): per shard random `r` (vec3), `x ∈ [-8, 8]`, `y ∈ [-6, 6]`, scale `0.015–0.033`.
  `c = max(.1, r.y·.35)·2`, `g = (time + r.x)·c`, `h = fract(g + r.x)`, `z = mix(-12, 12, h)`, size `smoothstep(0, .2, h)·(c·.3 + 1)·opening`, spin around z by `g·920`. Colour = `r`, and 2 % of shards get `×(1 + (speed − 1))` so they bloom at speed. `opening` tweens 0 → 1 in 3 s, power1.inOut.
- **Post**: quarter-res bright pass + 9-tap blur (bloom), then the source's 10-sample **spectral barrel blur**: sample `i` uses `uv + (uv−.5)·|uv−.5|²·(−0.044 · i/10 · amt)` weighted by a spectrum colour (`spectrum_offset`), `amt = 1.1 + (speed − 1)·.45`.
- **Speed** (source `_a.update`): while held `target += lerp(.02, .6, smoothstep(4, 8, speed))` per 60 fps frame (we scale it by `dt·60`), clamped 0–20; released → target 1. `speed` follows with a critically damped spring (smoothTime 1, maxSpeed 5) — measured: 1.0 → 4.6x after 4 s of holding, back from 3.9x to 1.01x in 3.5 s. Every animated value reads the scaled clock `elapsed += dt · speed`.
- The HUD clock is written every 4 frames, the speed label as `M:CC` (`1:00`).

## Using it in a project
1. Copy this folder.
2. Paste the original's markup (the `html` of the first entry in `variants.js`).
3. Load `motion.css` + `motion.js`, then call `DitherHand.mount(el, options)`.

To use the food or fashion version instead, copy its block from `variants.js` and its rules from `variants.css` (fashion also needs `assets/`). `switcher.*` is demo chrome.

```js
const dh = DitherHand.mount(document.querySelector("[data-motion]"), { cell: 12, dust: 450 });
dh.seek(3.5);         // jump the scaled clock
dh.setSpeed(4);       // base speed when not holding
dh.hold(true);        // programmatic hold
dh.levels();          // { hist: [5 glyph counts], bbox } for verification
dh.setCell(6);        // dither cell in CSS px, any time (not below cellMin)
dh.project([0, 1, 0]); // model point -> [x, y] in CSS px, to hang DOM on the model
dh.render();          // draw one frame now (for pages that stand still)
dh.destroy();
```

## Variants
Flip between them with the floating switcher or `?v=original`, `?v=food`, `?v=fashion`.

| Variant | Concept | What changes |
| --- | --- | --- |
| Original (`?v=original`) | The lab hand. Hold anywhere for speed. | Rebuild of AstroDither. |
| Food (`?v=food`) | Patty Club, "Hold to blend". The object is a glass blender with strawberries, ice and ice cream in it, on a tiled kitchen wall. The yellow button on its base is the real one. Holding runs the motor: the scaled clock is the blend timer, the speed is the rpm, the pieces ride the vortex and shrink, and the glyph cells go from 15 px to 5 px. Let go and it coasts, so you stop a little early. Under 1.5 s is Cold Fruit Salad, under 8 s The Rubble, under 14 s Strawberry Thick, then Pink Soup (a pound off). Hold again to go further, or pour it: the jug lifts, tilts and fills a cup with the name, time and price on it. | One clock value decides the texture, the picture and the product. The dither resolution carries meaning. Light page, solid shards. |
| Fashion (`?v=fashion`) | Second Seam, "Foot on the pedal". The object is a sewing machine; a strip of cloth runs the full width under its needle. Holding is the pedal and speed is stitches a minute. The handwheel, the needle bar and the feed run on the same clock, and every whole turn places one real stitch. Three jobs: a hem (any speed), a torn pocket (under 450), an elbow patch (under 240). Over the limit the cloth slips and the stitches wander. Then you cut the strip off, and the label counts what you sewed, crooked ones included; its own seam is a sample of yours. | Horizontal layout along the cloth. The skill is feathering the hold instead of holding on. The trace you leave is the ending. |

Keyboard: the blender button and the pedal take Space or Enter, held down. Losing focus lets go. A click from assistive tech counts as a one-second press. Focus moves to the result at the end, and back to the button on restart. Mouse and touch can also hold anywhere on the picture.

`prefers-reduced-motion` (and browsers without WebGL2): nothing moves by itself. Each press blends 2.5 s more, or sews one whole job at the right speed. Pouring and cutting jump to their end picture.

Assets: `fab-tweed.webp` is copied from `outfit-loader`; `fab-wool.webp` (from `outfit-loader`) and `fab-denim.webp` (from `pack-rings`) were cropped, evened out and mirrored into seamless tiles. The striped shirting, tiles, cutting mat and both machines are drawn in code.

## Options
| Option | Default | Purpose |
| --- | --- | --- |
| `cell` | `12` | Dither cell size in CSS px |
| `shades` | `5` | Luminance steps (= glyph count) |
| `rotationSpeed` | `0.65` | Hand rotation, rad per scaled second |
| `dust` | `450` | Shard count |
| `dustRange` | `[-12, 12]` | Shard z travel |
| `handFill` / `handY` | `0.9` / `-5.3` | Hand height share and base y (mobile: ×0.78 / +1, plus a width fit in portrait) |
| `speeds` | `[1,2,4,10,20]` | Speed-button cycle |
| `maxSpeed` | `20` | Hold ceiling |
| `wireAlpha` | `0.22` | Wireframe opacity |
| `bloom` | `0.9` | Bloom strength |
| `aberration` / `streak` | `1.1` / `4.5` | Barrel base amount / our multiplier |
| `shardSize` | `2.4` | Shard geometry radius |
| `maxDpr` | `1.5` | Pixel-ratio cap |
| `colors` | see `motion.js` | `border`, `grey`, `pink`, `purple`, `bg` as `[r,g,b]` 0–255 |
| `scene` | the hand | Another model, see below |
| `palette` | from `colors` | One entry per material: `{ border, paper, line, mid, fill }` as `[r,g,b]`; `null` leaves that part of the cell see-through |
| `layers` | `[]` | `{ canvas, rect: [x, y, w, h], dirty }` in CSS px, drawn behind the model and smeared with it. Set `dirty = true` after repainting the canvas |
| `fit` | hand framing | `({ w, h, unit }) → { scale, x, y, streak }` in world units (`unit` = world units per CSS px), read every frame, so it can also move the camera. `streak` 0–1 calms the barrel blur |
| `yaw` / `pitch` | steady turn / `0` | `yaw(elapsed) → radians`; camera tilt in radians |
| `cellMin` | `cell` | Smallest cell `setCell()` may ask for |
| `baseSpeed` | `1` | Clock speed when nobody holds |
| `holdRate` | `[.02, .6]` | Climb of the target per 60 fps frame while held: below 4x, above 8x |
| `holdTime` / `releaseTime` | `1` / `1` | Smooth time of the clock while held and while easing back (s) |
| `input` | `true` | `false`: the page decides what counts as holding and calls `hold()` |
| `onFrame` | – | `(dt, state)` after the clock moved, before drawing |
| `shard` | octahedron wire | `{ verts: [x, y, z, shade, …], cull }`, solid triangles |
| `dustColors` / `dustBox` | random / `[8, 6]` | Shard colours; half width and height they spread over |
| `streakGain` | `.45` | Extra barrel strength per 1x of speed |
| `wireColor` | over-bright grey | `[r,g,b]` |

`bloom: 0` skips the bloom passes. Use it on light pages, where the whole background would pass as bright.

### Swapping the model
```js
DitherHand.mount(el, {
  scene: {
    declare: "uniform float uOpen;\n",               // uniforms, shared with `place`
    glsl: "float map(vec3 p){ return rbox(p, vec3(.4), .05); }\n" +   // signed distance; smin, cap, rbox are there
          "float material(vec3 p){ return 0.; }\n",  // index into `palette`
    uniforms: () => ({ uOpen: open }),               // read every frame
    wire: new Float32Array(DitherHand.wire.box([0, 0, 0], [.4, .4, .4], 0)),   // [x, y, z, part] line vertices
    place: "vec3 place(vec3 p, float part){ return p; }\n",                   // optional: move wire parts
    bounds: [[-.5, -.5, -.5], [.5, .5, .5]],         // rays only march in here
    steps: 72, ambient: .66,                         // optional
    glass: null                                      // optional: material index; needs `float glass(vec3 p)`
  },
  palette: [{ border: [..], paper: [..], line: [..], mid: [..], fill: [..] }]
});
```
`DitherHand.wire` builds lines for `capsule`, `box`, `lathe` (surface of revolution) and `lines`. With `glass`, a ray that hits nothing solid tests a second shape and shows only its rim, so contents stay visible inside it.


Markup hooks: `[data-dh-canvas]`, `[data-dh-timer]`, `[data-dh-speed]` (button cycling the base speed), `[data-dh-speed-value]`.

## Notes / differences from the original
- **No copied assets.** The hand (`hand.glb`), the shard model (`dust.glb`) and the glyph atlas (`icons.png`) are replaced by an SDF hand, an octahedron and procedural glyphs. The hand pose (index up, thumb out, three fingers curled) matches the screenshot, not the exact mesh.
- **Streaks**: with the source formula alone the barrel offset is ~1 % at the corners; the reference screenshot reads much longer, so the offset is multiplied by `streak: 4.5`. Set `streak: 1` for the literal formula.
- **Lighting** is tuned so the glyph mix matches the screenshot (mostly purple + outlined squares); the source's physical point-light values give a much darker result on our material.
- Left out: the mouse fluid simulation (it only adds a dither ripple trail — see `dither-trail` for that), the audio kick reactivity, and the "slow" hint ribbon at high speed.
- Speed button: in the source it only matters on touch devices; here it sets the base speed everywhere.
- Reduced motion: the original renders one still frame at 0.35x scale, no loop and no hold.
- Cell borders are never thinner than one device pixel, so small cells keep their grid.
