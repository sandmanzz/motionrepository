# ASCII Morph

Pictures drawn entirely in characters. When the picture changes, every glyph flies to the nearest spot in the next picture that wants the same character, and changes shape along the density ramp on the way. Click and the picture shatters into a pile on the floor; the pile then rebuilds itself into the next picture. Photo cards show their image as characters and decode into the real photo on hover.

Source: [aino.agency](https://aino.agency/) (engine read from their bundle; content, shapes and brands here are our own).

## How it works

1. **Grid.** The field is a plain `<pre>`. Columns = `round(width / ch)`, rows = `round(height / line-height)`. The cell aspect (`lineH / chW`, about 2) is read back from the font.
2. **Rasterise.** The source (image, canvas, draw function or `{ text }`) is drawn on a white canvas in "square pixel" space, then downsampled to cols × rows. Luminance picks a character from the ramp:
   `$MBNQØW@&R8GD6S9ÖOH#ÉE5UK0ÄÅA2XP34ZC%VIF17YTJL[]?}{()<>|=+\/^!";*_:~,'-.·` plus a space.
   Dark gives a dense glyph, white an empty cell. A cut-out photo as `{ photo: img, invert, gamma, floor }` uses only its opaque cells: transparent parts stay empty, and `invert` makes bright parts dense, for light glyphs on a dark screen. Photos are auto-levelled first (4th–96th percentile, γ .75); without that they become a solid wall of dense glyphs.
3. **Particles.** Every non-empty cell is a particle `{ x, y, v }`, where x and y are normalised and v is the ramp index.
4. **Morph (1700 ms).** Each particle takes the nearest free target with the same glyph, using a grid pool, otherwise the nearest of any glyph.
   - Spare targets are born as blanks next to the nearest particle and grow in.
   - Spare particles fly to a target and vanish when they land on an occupied cell.
   - Each frame: `k = dt · 10 · ease(r)`, then `x += (tx − x) · k`. The glyph is `ramp[round(lerp(v0, v1, r))]`. The pull accelerates, so the picture first drifts and then snaps.
5. **Shatter.** On click:
   - Kick: `vx = lerp(−.3, .3, relX) + noise`, `vy = −(.5 + rand · .3)`.
   - Gravity 2.4/s², floor bounce × −.4, friction .9.
   - After 1.1 s the next picture morphs from wherever the pile lies.
6. **Pointer.** Glyphs within 7 cells are pushed aside, with the push easing in and out. This is applied at render time only, so nothing has to spring back.
7. **Render.** One `textContent` write per frame from a `Uint16Array`. When nothing moves, no frames run.
8. **Decode (cards).**
   - Each cell settles at its own moment (`rand · .7 + row · .3`); unsettled cells flicker random glyphs (520 ms).
   - A soft mask edge (`--am-sweep`, −10% → 110%) then swaps the `<pre>` for the `<img>` from top to bottom (700 ms).
   - On leave, the sweep reverses.

## Use

```html
<link rel="stylesheet" href="motion.css">
<pre class="hero-field" style="height:70vh"></pre>

<div class="card" style="aspect-ratio:4/5"><img src="photo.webp" alt="…"><pre></pre></div>

<script src="motion.js"></script>
<script>
  var m = AsciiMorph.mount(document.querySelector(".hero-field"), {
    scenes: [imgElement, function (g, w, h) { /* draw dark shapes on white */ }, { text: "HELLO" }],
    duration: 1700, interval: 3800, fit: "contain", repel: 7, clickToBreak: true,
    onScene: function (i) {}
  });
  // m.show(i), m.next(), m.explode(spread, autoNext), m.setScenes([...]), m.destroy()

  AsciiMorph.decode(document.querySelector(".card"), { trigger: "hover" });   // or "view" / "manual" → .play() / .reverse()
</script>
```

Style the glyphs with CSS variables on the `<pre>` or a parent: `--am-font`, `--am-size`, `--am-line`, `--am-ink`.

## Concept variants (`?v=`)

Same engine, different garment:

| Variant | Form | What the effect means |
| --- | --- | --- |
| `original`, Kerf studio | Full-width hero field + 3 work cards | Shapes cycle on their own; click shatters; cards decode into photos |
| `food`, Patty Club | Menu on the left, a kitchen display screen on the right | You pick an item and the screen redraws it in glyphs. **Order it** drops the item into a pile, the pile rebuilds into your ticket number, then into READY, then into the served item as a real photo |
| `fashion`, Second Seam | Sticky scroll story, chapters left, a fabric panel right | Scroll walks one shirt through its life: spool → sewn → worn (faded) → torn (a frayed hole) → mended (a stitched patch). The last chapter decodes the glyphs into a real photo of it being worn |

All pictures in the demos are photos (`assets/`), loaded with `decode()` before the field mounts. Once the characters have landed, the same photo is laid over them with `mix-blend-mode: multiply`, so light characters on the dark screens take its real colours; it fades out before the next morph. That overlay is demo code (`colour()` in `variants.js`), not part of the engine.

## Notes

- Reduced motion: morphs snap, there is no shatter or pointer push, and decode jumps to the photo.
- Off-screen fields pause (IntersectionObserver), and so does the auto-advance while the tab is hidden.
- Re-rasterising happens only when the grid size changes (resize or fonts ready); scenes are cached per grid size.
