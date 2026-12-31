# Wave Wall

The bent strip on the homepage of [Jesper Landberg](http://jesperlandberg.com). Ours is Afterhours, a gallery that is open at night.

## How it works

- **The wave belongs to the room**, not to the pictures. Depth is a function of the place on screen, so each picture bends only while it passes.
- **One mesh, three passes.** The same strip is drawn upside down and dim for the polished floor, then for the wall, then as a thin label under each frame, which bends too.
- **One lamp.** Brightness falls off from the middle and with the slope of the surface.
- **Pictures are painted once** into a texture together with their title, cut to the shape the frames have on this screen, so titles never get cropped on a phone.
- **Picking** walks along the wall and projects it, instead of ray casting.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `WaveWall.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `items` | `[]` | `[{ title, by, src, text, font: "600 {s}px X", size, ink, at: [x, y], focus }]` |
| `gap` | `.07` | Between pictures, in picture heights |
| `depth`, `bend` | `.3`, `1.55` | Height of the wave, how tight it is |
| `drift`, `autoplay` | `.07`, `true` | Pictures per second while nobody touches it |
| `wheel` | `true` | Use the wheel; false leaves it to the page |

Returns `{ index, go(i), destroy() }`.

**Reduced motion.** No intro, no drift and no moving wave; pictures change at once. Without WebGL2 there is a plain row of photos.

**Different from the original.** The titles on the pictures, the reflection and the buttons are ours.

## Assets

Eight photos, 1280 × 800. All pictures are our own, reused from the library. Nothing was generated for this motion.
