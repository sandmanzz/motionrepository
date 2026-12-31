# Lamplighter

The opening of [Vértigo Marketing](https://vertigomkt.com/), where light pours out of the moon and switches on Murcia. Ours is Lamplighter Row, a street with five open houses.

## How it works

- **One photo, two times of day.** The picture was taken with the lamps on. Its blue channel hardly contains lamp light, so that channel, tinted, is the dark street. Full colour returns only near a window that is on. No second image and no mask is needed.
- **Windows are rectangles** in picture coordinates. The shader sums their light for every pixel: sharp inside the glass, soft on the bricks, stretched on the wet road.
- **The path is a function.** The vertex shader works out where a spark is now and where it was a moment ago, and stretches a quad between the two. Nothing is stored from frame to frame.
- **Behind the houses.** The loop has a depth. Sparks on the far half are thrown away wherever the photo is opaque, so they pass behind chimneys.
- **Order.** Windows come on as the spiral reaches them, each with a short stutter, and the counter follows.
- **At rest nothing runs**, unless a house is chosen: then its two beams sway.

## Using it in a project

1. Copy this folder.
2. Paste the markup block between the `MOTION` comments from `index.html`.
3. Load `motion.css` and `motion.js`, then call `Lamplighter.mount(section, options)`. The demo's options are at the bottom of `index.html`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `street`, `sky` | `""` | Photo of the houses with a transparent sky, any soft sky |
| `size`, `roof` | `[2000, 857]`, `118` | The coordinate system for the windows, height of the roof line in it |
| `houses` | `[]` | `[{ name, title, text, x: [from, to], windows: [[x0, y0, x1, y1], …] }]`, 28 windows at most, 8 per house |
| `sparks` | `3400` | Half of it on phones |
| `stream`, `fly`, `hop` | `2.6`, `3.1`, `1.15` | Seconds of pouring, of one flight, of a hop to a house |
| `night` | `"Good night."` | Title while the lights are out |
| `autoplay`, `onLit`, `onChoose` | `true`, `null`, `null` | Start by itself, callbacks |

Returns `{ choose(i), off(), on(), destroy() }`; `choose(-1)` lets go.

**Reduced motion.** The street is lit from the start and houses change at once, without sparks. Without WebGL2 the photo fades from dark to light and the signs still work.

**Different from the original.** The original is a 3D model of a city lit from the moon. The single photo, the window as the source, the signs per house and the light switch are ours.

## Assets

A cut-out terrace, 2400 × 1029, and a strip of evening sky. All pictures are our own, reused from the library. Nothing was generated for this motion.
