# Bracket Scroll

Source: [Obys Agency](https://obys.agency/), home/work page, "Vertical" view.

An endless vertical column of project images on a white page. The wheel scrolls the column, and when it comes to rest it **glides the nearest image into a fixed pair of big black brackets "( )"** in the centre of the screen. The centred image fades from grey to colour. A looping title list on the left puts the active project in the middle, and a meta row (category / service / index) switches with it.

The original renders the images in WebGL (planes + grayscale shader) with a DOM ghost layer for layout. This version is plain DOM + CSS filters, with the constants copied from its JS bundle (`class Dh` in `/js/d.js`).

## How it works
1. **Units.** The source sets `html { font-size: .694444vw }`, so 1 rem = 1/144 of the viewport width (10px at 1440). Here that is `--bs-u` (`unit` in JS). Grid: `--g = 1u`, `--c = (100vw − 13g) / 12`.
2. **Column.** Image widths and aspect ratios cycle through the source pattern `[13.2u, 1] [17.5u, .8] [18.4u, 1] [13.2u, .67] [19.6u, 1.5]`, centred horizontally, gap `0.5u` (5px).
3. **Endless loop.** Every image has a centre `c` along the strip. Its distance from the viewport centre is `d = mod(c − scroll + L/2, L) − L/2`, with `L` = height of one loop. The list is repeated until `L ≥ H + 2·tallest + 100` (the source rule), so an image wraps only when it is off-screen.
4. **Scroll → snap** (the part that makes it feel good):
   - Wheel: `target += deltaY` (raw pixels, no multiplier, like the source).
   - The column chases the target with `cur += (target − cur) · (1 − e^(−0.09·dt/16.67))`.
   - When `|cur − target| < 3px`, the target is replaced by the centre of the **closest image** and the lerp switches to **0.07**. So a fast flick runs freely, settles, then gently slides the nearest image into the brackets. A small nudge (less than half an image) slides back to the same image.
5. **Brackets.** Two fixed halves, 5.8u × 13u each, white with `mix-blend-mode: difference` (black on white, inverted over a photo). They never resize. On load they spread from the centre to ±17.8u with `transform 1s cubic-bezier(.16,1,.3,1)`, ending at 477 / 535 px and 905 / 963 px at 1440, as measured on the original.
6. **Active image.** The image closest to the centre gets `grayscale 0` + `opacity 1`; all others `grayscale 1` + `opacity .7`, each lerped at 0.09.
7. **Parallax inside each image.** The photo is `scale(1.1)` and shifted by `py = −0.05 · clamp(d / (H/2 + h/2), −1, 1) · h`, which uses exactly the 5% overscan on each side.
8. **Title list.** A box 25.25u tall, vertically centred, `overflow: hidden`. Line `i` is placed at `mod((i − active)·lineH + LL/2, LL) − LL/2` from the middle, so the active line is always centred and the list wraps. Active line opacity 1, others 0.21, switched instantly (no transition, like the source).
9. **Meta row.** At `left: 2c + 3g`, columns `7c+7g | 2c+2g | c` (category, service, right-aligned index). The row for the active project is shown instantly.

## Using it in a project
1. Copy this folder.
2. Paste the `<section class="bs" data-motion>` block from `index.html` (it fills the viewport).
3. Load `motion.css` + `motion.js`, then:

```js
var bs = BracketScroll.mount(document.querySelector("[data-motion]"), {
  items: [
    { src: "assets/p01.webp", title: "Altavilla", category: "Architecture", service: "Web Design/Dev", href: "/work/altavilla" },
    // …
  ],
  onSelect: function (item, index) { /* clicked the image inside the brackets */ }
});
bs.go(3);      // glide project 3 into the brackets
bs.next();     // or ↓ / PageDown
bs.destroy();
```

## Options
| Option | Default | Purpose |
| --- | --- | --- |
| `items` | `[]` | `{ src, title, category, service, href, alt }` per project |
| `gapUnits` | `0.5` | Gap between images, in units (1/144 vw) |
| `scrollLerp` | `0.09` | Chase speed while scrolling |
| `snapLerp` | `0.07` | Chase speed while gliding into the brackets |
| `snapAt` | `3` | px from the target before the snap kicks in |
| `dimOpacity` | `0.7` | Opacity of inactive images |
| `parallax` | `0.05` | Inner image shift as a fraction of its height |
| `wheelFactor` | `1` | Multiplier on wheel delta |
| `startIndex` | middle | Project centred on load (source starts at the middle of the list) |
| `intro` | `true` | Fade images in and spread the brackets on load |
| `onSelect` | `null` | Called when the centred image is clicked; clicking any other image glides it in |

API: `go(i)`, `next()`, `prev()`, `seek(px)`, `state()`, `destroy()`.

## Input
- Wheel / trackpad (source behaviour).
- Pointer drag and touch (added; the source's desktop build uses the wheel only).
- ↑ / ↓ / PageUp / PageDown step one image. Clicking a title glides that project in.

## Differences from the original
- DOM + CSS `filter: grayscale()` instead of WebGL planes. Same numbers, no shader.
- The brackets are our own crescent shapes, not the Obys logo halves (whose globe/logo morph is part of their preloader).
- The "Vertical, Horizontal, Grid" toggle is shown, but only Vertical is built. Horizontal and Grid are disabled.
- Below 1024px: the unit becomes 1/64 vw, the title list is hidden, and the active title + meta sit stacked at the bottom.
- `prefers-reduced-motion`: no lerp, no intro. Scrolling jumps straight to the snapped image.

## Verification (1440×820)
- Image sizes 132/175/184/132/196 px wide, gap 5 px, active centre at y = 410: identical to the original.
- Brackets 477–535 and 905–963 px, top 345, height 130: identical.
- Title box 10/284, 228×253; active line top 404 (original 403). Meta row 248/403, width 1182: identical.
- Wheel +100 on a 184 px image → slides to +96, snaps back to the same image. Wheel −3000 → runs, snaps to the nearest image, centre within 1–2 px of 410 after settling.
- Real-mouse smoothness and trackpad feel must be checked in a normal browser (the in-app pane is fps-throttled).

## Assets
`assets/p01–p08, p15–p20.webp`: copied from `zoom-field` (Higgsfield-generated library photos).
