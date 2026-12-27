# Card Helix

Cards rotating along a helix path, from [ebuka.marketing](https://ebuka.marketing/) (the "Trusted by incredible companies" section). The original uses three.js; this version uses raw WebGL2 with no libraries, with the same formulas and numbers.

## How it works
1. **Curved plane.** A single geometry (64 segments) is bent onto a cylinder of radius R: `x → sin(x/R)·R`, `z → cos(x/R)·R − R`. All cards share the same geometry.
2. **Helix.** The i-th card has a position relative to the center: `n = wrap(i − offset + N/2, N) − N/2`.
   - `angle = −n · 2π / cardsPerTurn` (9 → 40° per card)
   - `x = sin(angle)·R`, `z = cos(angle)·R`, `y = n · 80`, `rotY = angle`
3. **Depth** `a = (1 − cos angle)/2` (0 = front, 1 = back) drives three effects:
   - **Tilt**: vertex `y += −tan(25°)·a · x`. Back cards lean over, forming a "ribbon".
   - **Blur**: `texture(tex, uv, bias)` with `bias = log2(1 + 10·smooth(0.3,1,a)·1.6)`. Blur comes free from mipmaps, with no extra pass. Textures get a 64px transparent margin so the blur is not clipped at the edges.
   - **Dim**: `rgb × (1 − 0.5·smooth(0.2,1,a))`.
4. **Edge fade**: opacity `1 − smooth(1 − edgeFade, 1, |n|/(N/2))`, plus a top-to-bottom gradient `mask-image` in CSS.
5. **Two sides**: `gl_FrontFacing` picks the front or back texture (the back is mirrored horizontally).
6. **Motion**:
   - Speed is lerped to the target (exp 7), then position is lerped again (exp 11). Rotation stays smooth and stops gently under `prefers-reduced-motion`.
   - Camera at z = 4000 with fov derived from `viewHeight`, so 1 unit ≈ 1px and the perspective is gentle.
7. **Draw order**: cards are sorted back to front every frame (transparent, no depth buffer).
8. **Efficient**: the loop pauses when the container is not visible (IntersectionObserver).

## Usage
```html
<link rel="stylesheet" href="motion.css">
<div id="helix" style="height:100vh"></div>
<script src="motion.js"></script>
<script>
  CardHelix.mount(document.getElementById("helix"), {
    items: [{ label: "Brand A", suit: "♠" }, { label: "Brand B", suit: "♦", src: "logo-b.svg" }],
    back: null,                 // or a card-back image url
    viewHeight: 900, radius: 300, cardWidth: 200, cardHeight: 280
  });
</script>
```

## Options (defaults = original site)
| Option | Default | Meaning |
| --- | --- | --- |
| `items` | `[]` | `{ label, suit, src?, alt? }`. `src` is drawn in the center of the card face |
| `back` | `null` | Back image; `null` = gold lattice ornament |
| `repeat` | `4` | List repeated so the helix is full |
| `speed` / `direction` | `0.5` / `"down"` | Cards per second |
| `radius` | `300` | Cylinder radius (px) |
| `cardWidth` / `cardHeight` | `200` / `280` | Card size (px) |
| `verticalSpacing` | `80` | Vertical drop per card |
| `cardsPerTurn` | `9` | Cards per full turn |
| `cardTilt` | `25` | Maximum tilt (degrees) |
| `centerScale` | `0.9` | Scale of the center card |
| `edgeFade` / `edgeBlur` / `depthDim` | `0.5` / `10` / `0.5` | Edge fade, blur, dim |
| `grayscale` | `0` | 0..1 |
| `viewHeight` | container height | Determines the fov (1 unit ≈ 1px) |
| `drag` | `true` | Drag vertically to rotate, released with inertia (extra, not in the original) |
| `colors` / `font` | black-gold / DM Serif Display | Style of the drawn card faces |
| `fonts` | `null` | Extra font strings to wait for before drawing faces, e.g. `["40px 'Archivo Black'"]` |
| `face` | `null` | Custom face drawer `function (ctx, w, h, item, options)`; `w×h` is the card in texture px (400 wide), a 64px margin around it may be drawn into (strings, shadows) |
| `backFace` | `null` | Custom back drawer `function (ctx, w, h, options)` |
| `texScale` | `1` | Texture pixels per face unit. `2` keeps photos and small type sharp on large cards; face code still works in 400 units |

## Notes
- Requires WebGL2 (mipmaps for non-power-of-two textures). Without WebGL2 the container gets the class `ch--nogl`.
- The hidden `.ch__sr` list holds item names for screen readers.

## Concept variants
Switch with the floating switcher, or open `index.html?v=food` / `?v=fashion`. Each variant in `variants.js` brings its own markup (`extra`), its own layout (`variants.css`), the printed faces (`face` / `backFace`: type on canvas around real product photos from `assets/`, given per item as `src` and handed to `face` as `item.image`) and an `after(api, items)` hook that wires the page to the helix.

Same silk, different garment: curved cards on a helix with depth blur, dimming and shear. How it moves and what the card at the front means change.

| | Original | Food — "Pick your smash" | Fashion — "One coat, four owners" |
| --- | --- | --- | --- |
| Layout | copy left, helix centre, stats right | **full-bleed red stage**: large tickets in the middle, the front burger's name huge in the free corner bottom left, a bag counter, one "Add to bag" button with the price | **sticky scroll story**: chapter text on the left, helix on the right, 420vh tall |
| How it moves | spins on its own, drag to nudge | **still until you drag**, then it **snaps** to one card (`speed 0`, `snap`) | **driven by scroll**: `setPosition(progress · 3)`, no autoplay, no drag |
| What a card is | a playing card (client logo) | a printed ticket with a tear-off stub for one burger: the photo as wide as the paper | one **owner** of the same trench coat (1987, 1999, 2012, 2026): one photographed coat, framed on what changed (new with black buttons, horn buttons, the let-down hem sewn by hand, the darned elbow) and paler each time |
| The card at the front means | nothing | the **selected burger**: name + price update; "Add to bag" counts and turns to the next burger | the **current chapter**: title, story and a four-step progress bar update |

The photos in `assets/` are cut-outs with their contact shadow baked in. Faces are drawn when every photo has loaded (5 s limit), all at once; the root then gets the class `ch--ready`, which the demo uses to fade the helix in. On screens up to 1100 px the fashion text sits on top and the helix scrolls under it with a closer camera (`viewHeight` 640, read at mount).

Engine additions (defaults keep the original): `texScale`, the `ch--ready` class, `snap`, `onFront(itemIndex)`, and the API `goto(n)`, `setPosition(x)`, `position`.
