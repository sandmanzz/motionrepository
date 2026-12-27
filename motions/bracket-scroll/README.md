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
2. Add `<section class="bs" data-motion aria-label="Selected work"></section>` (it fills the viewport).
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

To use the food or fashion version instead, copy its block from `variants.js` (with the helpers at the top) and its rules from `variants.css`. `switcher.*` is demo chrome.

## Variants
Flip between them with the floating switcher or `?v=original`, `?v=food`, `?v=fashion`.

| Variant | Concept | What changes |
| --- | --- | --- |
| Original (`?v=original`) | Stock, design studio. A work index: a column of project photos, the nearest one glides into the brackets. | Rebuild of the Obys work page. |
| Food (`?v=food`) | Patty Club, "Round the clock". The loop is the 24 hours of a day in half-hour slots, in huge numerals across the page. The hour in the brackets drives a photographed street in front of them: the sky, the light on the brick, which windows are lit, the headlight of the waiting rider, and the dish on the card. Full slots are outlines and are passed over in the direction of travel. Booking closes the brackets on the time as a sealed ticket, and the rider leaves. | The strip runs sideways and its endlessness means something: midnight has no seam. The scroll position is a clock for a whole scene. The wrapping list is the order card's timetable. The numerals stand in the sky, behind the chimneys. |
| Fashion (`?v=fashion`) | Second Seam, "Contact sheet". Three rolls of half-frame 35 mm film lie slightly crooked on a light table. The brackets are red crop marks; the film in hand has a loupe between them that enlarges the frame. Circle three frames in red pencil and print: the film is pulled off the table and the three grow into a lookbook spread with captions and prices. "Back to the light table" starts again. | Three engines on one page. Drag moves one film, the wheel runs all three, neighbours in opposite directions. Selecting and the printed spread are new. |

Keyboard: ← / → step the strip in both variants. Food: Enter on the strip books the slot. Fashion: ↑ / ↓ change film, Enter on a film circles its frame, Esc leaves the spread. Each strip is a `slider` that reads out the slot or frame; the wrapping lists repeat the same information for the mouse and stay out of the tab order. Focus moves to the confirmation or the spread, and back to the main button on restart.

`prefers-reduced-motion`: no opening run and no glide, steps jump straight into the brackets, the scooter stays parked and the spread appears in place. Both endings work.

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
| `axis` | `"y"` | `"x"` runs the strip sideways (← / → work too) |
| `anchor` | `0.5` | Where the brackets sit along the axis, as a fraction of the view. It moves the snap point; place the drawn brackets with CSS |
| `size(item, i, { W, H, unit })` | `null` | Returns `[w, h]` in px instead of the built-in shape pattern |
| `render(item, i, el)` | `null` | Draws the item into `el` instead of the `<img>`. Return the part that should go grey (default: all of it). Drawn items are not links: a press without a drag selects them, and the drag captures the pointer |
| `skip(item, i)` | `null` | `true` = the item may pass through the brackets but never stops in them; the strip carries on to the next free one in the direction of travel |
| `fling` | `0` | ms of release speed that a drag throws on with |
| `list` | `true` | `false` = no title list, an element = put it there |
| `chrome` | `true` | Meta row and view toggle |
| `wheel` | `true` | An element = listen there instead of on the root, `false` = off |
| `keys` | `true` | Arrow and page keys anywhere on the page |
| `onActive(i, item, el)` | `null` | Another item is nearest to the brackets (also while passing) |
| `onFrame(dt, { cur, loop, nodes })` | `null` | After every render. `nodes[k]` has `idx`, `d` (px from the brackets) and `bw` (greyness) |

The options from `axis` down were added for the variants. Their defaults leave the original unchanged.

API: `go(i)`, `next()`, `prev()`, `seek(px)`, `push(px)`, `grab(pointerdownEvent)`, `lock(bool)`, `refresh()`, `state()`, `destroy()`.
- `push(px)` acts like a wheel event. `grab(e)` starts a drag from an element outside the root (the loupe). `lock(true)` ignores all input. `refresh()` measures again.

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
No Higgsfield credits were used for the variants.
- `hour-*.webp` (food): crops of our own photos, `brush-cards/assets/menu-*.webp`, `iso-studio/assets/food-hero.webp` and `_raw/cutouts/lib/tex-fries.webp`. The sky is a gradient drawn in code.
- `street.webp`, `scooter-side.webp` (food): photo cut-outs. `Street()` in `variants.js` grades the one street photo on load with canvas blend modes (a noon and a midnight copy) and lifts its lamplight off as a third layer, so each house can switch its lamps on and off at its own hour. The shop's name is set in type on the blank sign board.
- `film-*.webp` (fashion): `outfit-loader/assets/look-01|02|03|04|06.webp`, `ascii-morph/assets/mended-shirt.webp`, `brush-cards/assets/northwool-knit.webp`, crops of `iso-studio/assets/fashion-hero.webp` and `c2-lenses/assets/fashion-*.webp`, and `product-swap/assets/model/bag|scarf.webp` on a plain backdrop. Film, perforations, loupe and pencil are drawn in code.
- `p01–p08, p15–p20.webp`: copied from `zoom-field` (Higgsfield-generated library photos), used by the original.
