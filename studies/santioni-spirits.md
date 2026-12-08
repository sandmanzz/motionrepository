# Study: Santioni Spirits

> Site: https://santionispirits.com/ · Made by **Active Theory** (visual & engineering) and **Plan8** (sound).
> Studied 2026-11-19 from production code (`app.js` 2 MB, `compiled.vs` 150+ shaders, `uil.json`), the DOM, and the network.
> The light version already built in this library: [`motions/ink-comic`](../motions/ink-comic/).

---

## 1. One-paragraph summary

Santioni is a **single-page interactive comic** for a drinks brand. The page scrolls vertically. Behind the scenes, one WebGL camera descends through **18 vertically stacked 3D scenes**. Each scene is rendered in real time with shaders that imitate **ink engraving** in three colors. The ink texture deliberately "jitters" at 8 fps, while scroll and cursor stay smooth at 60 fps. Voice narration plays only when the user **stops scrolling**, and its words light up red one by one like karaoke. At the end of the story, the comic turns into a regular product page (DOM) with the same visual language.

---

## 2. How it's designed

### 2.1 Concept & narrative
- **Tagline**: "Indulge now, atone later." A robed wanderer (pilgrim/monk) walks through an "empty land", finds a cathedral, chooses a drink, pours it, then floats, and the story ends at the "Notturno" collection.
- **Chapter structure** follows the order of the scenes:

| # | Scene | Height (screens) | Narrative role | Interaction |
| --- | --- | --- | --- | --- |
| 0 | Wander | 2.5 | Opening: the figure walks in fog | Scroll, cursor stirs the clouds |
| 1 | Profile | 1.25 | Close-up of the face | Scroll |
| 2 | Approach | 2 (mobile 1.25) | Approaching the portal | Scroll (portal sound) |
| 3 | Near | 3 | Getting closer | Scroll |
| 4 | Hand | 1.5 | Hand and water | Disc button "hold" |
| 5 | Target | auto | Destination point | Scroll |
| 6 | Transition | 2 (margin −0.1) | Ink curtain / crack | Scroll |
| 7 | Cathedral | 4 (margin −0.5) | Cathedral, new chapter | Scroll |
| 8 | DrinkSelection | 2.5 | Choosing a bottle | Carousel, bottle hover |
| 9 | DrinkPour | 4 | Pouring the drink | Hold to pour |
| 10 | AntiGravity | 2 | Leaves/objects floating | Hold, pull, release |
| 11 | PillarCrumble | 1.25 | Pillar collapses | Scroll |
| 12 | Colosseum | 3.25 | Floating stones, title | Scroll |
| 13 | Taste | auto | Transition to DOM content | — |
| 14–17 | Collection, Products, Retail, Footer | auto | Regular brand content | Link, carousel |

- **Rhythm**: long scenes (3–4 screens) are used for "wow" moments, short scenes (1.25) for close-ups. Negative margins make scenes overlap, so transitions feel seamless.

### 2.2 Visual language
- **Palette** (taken from the code):

| Role | Color |
| --- | --- |
| Ink | `#111111` / `#121212` / `#181818` |
| Dark sky | `#2c2c2e` (`44,44,46`) |
| Robe / cream-brown | `#ae9c74` |
| Paper | white + blue-noise |
| Accent / karaoke | `#c82924` |
| Loader screen | `#1d1d1d` |

- **Typography**:
  - **Charles Rosie**: handwriting, for the logo and headers.
  - **PP Nikkei Maru Ultrabold/Regular**: rounded, ALL CAPS, for comic text boxes, buttons, and the cursor.
  - **GT Era Text Light**: long-form text.
  - Text inside WebGL uses **MSDF** (`*.png` atlas + `*.json`), so it stays sharp at any zoom.
- **Comic language**:
  - Panels with a 3px pen edge and a trembling border.
  - Small tilted panels that pop out from their center point.
  - White narration boxes with a black border.
  - Wind lines and ground lines drawn as scribbles.
- **"Hand-drawn" principles**:
  1. Ink texture is always at a **low frame rate** (`floor(time·8)/8`), while camera motion and scroll run at 60 fps.
  2. All sharp edges use an anti-aliased threshold (`aastep` + `fwidth`), not gradients.
  3. Only 2–3 colors per object. Shapes are born from noise *thresholds*, not from images.
  4. Lines are never perfectly straight: the header frame is an SVG path with jittered points (`M0 0 L0 0.75 L10 −0.70 …`) plus `vector-effect: non-scaling-stroke`.

### 2.3 Interaction design
- **Custom cursor** (`GLUICursor`): a white disc with a label (e.g. "GRAB"/"HOLD") drawn in WebGL. The cursor follows the mouse with lerp 0.1, and its shape is stretched by mouse speed (`uVelocity`).
- **Disc button** (`GLUIDiscButton`): a 120px circle with a 1.3× hitbox. Interactive moments are generally "hold" (hold to pour, hold to levitate), not just a click.
- **Cursor as liquid**: on desktop there is a fluid simulation (`MouseFluid`: advection, divergence, pressure, vorticity, splat). The fluid mask is used by the sky shader, the border, and the composite, so the cursor appears to rub the ink.
- **DOM tilt**: `[data-tilt]` elements tilt with the camera position (±20° / ±5°), so the DOM feels like one space with the 3D.
- **Age gate**: the product is alcohol, so content is `inert` until the user agrees. The gate is also used to unlock Web Audio, since audio needs a user gesture.

### 2.4 Sound design (Plan8)
- **Layered drones**: 5 drone layers are crossfaded based on the `scrollProgress` of key scenes (Approach, Cathedral, AntiGravity, Taste). The music "changes chapters" following the story position.
- **Ambient**: wind volume follows scroll position (loud at the start, fading around units 22–30), and jazz rises in Taste.
- **One-shots**:
  - Footsteps (7 variations indoors and 6 outdoors).
  - Text box typing (6 variations).
  - Carousel, bottle hover, pour (start/hold/stop), portal, anti-gravity, transition crack, and UI click.
- **Scene transitions**: in/out sounds play when a new scene becomes visible, depending on scroll direction.
- **Voice-over**: 16 MP3 clips, each with **per-word timestamps** (ElevenLabs format: `words[{text,start,end,type}]`).

### 2.5 Accessibility & resilience
- Text drawn in WebGL also exists in the DOM as `.sr-only` (`clip-path: inset(50%)`), so screen readers can still read it.
- There is a `RotatePrompt` (asks the user to rotate the screen), a cookie banner, and an audio toggle.
- Mobile gets a lighter version: scroll lerp 0.9 (almost native), no fluid, no "gaze" motion, and scene height interpolated from 1600px to 393px.

---

## 3. How it works (runtime)

### 3.1 Page architecture
```
<canvas>  ← one WebGL, full screen, DPR capped
Story (Frag3D)
 ├─ perspective camera, follows scroll
 ├─ 18 Scene (BaseView) ── each has a DOM counterpart: <Name>UI
 │    3D group positioned in "world units" equivalent to its DOM position
 ├─ NukePass "CompositeShader"  ← full-screen post-process
 ├─ GL Scrollbar, AudioToggleGl, HeaderMenu (DOM), CookieBanner, RotatePrompt
 └─ storyRoot (DOM) ← column of sequential divs; its height = total scroll length
```
- **Key point:** the DOM determines height and order, WebGL determines appearance. Each `*UI` is a div with `--height: height × Stage.height`, and a flex `order` matching the scene order. The final content (Taste onward) is real DOM content with `auto` height. The 3D reads that height.
- **3D layout** (`setLayout`): `heightWorld = height × screenHeightWorld`. The scene group is placed at `y = 0.5·screen − totalBefore − 0.5·heightWorld`. The `totalHeight` accumulation includes margins (which can be negative). On resize, everything is recomputed from scratch.
- **Virtual scroll** (`Scroll`): the scroll target receives wheel, drag (mobile), and keyboard. The actual value chases the target by a factor of 0.5 per frame, then `Story` lerps again (`lerpDelta` 0.08 desktop / 0.9 mobile). The final value multiplied by `unitsPerPixelY` becomes the camera Y position.
- **Camera tilt from scroll speed**: `rotation.x = clamp(lerp(0.002 × deltaScroll), ±0.2)`. Fast scrolling makes the camera tip slightly down/up, so it feels like it has mass.
- **Per-scene culling** (`toggleVisibility`): a scene is rendered only if its world range intersects the screen (plus 0.1 padding). Each scene gets a `scrollProgress` 0..1 (from entering at the bottom of the screen to leaving at the top) that drives all its animation.
- **Per-scene clipping**: shaders use `uDiscardTop` / `uDiscardBottom` (in NDC) to discard pixels outside the scene's "band". Overlapping scenes do not leak into each other.

### 3.2 Render pipeline
1. **Render the scene** to a render target.
2. **Small panels (FloatingFrame)**: the same object is re-rendered with another camera or parameters, then clipped per pixel to a 4-point quadrilateral (`isLeft` function per side → SDF). Edge line width = `3px × DPR × fwidth`. The corners move from `uCenter` to the end points (`uTransition`), and the edge gets low-frame-rate noise.
3. **Composite** (`CompositeShader`): blue-noise that **shifts along with scroll** (`uScrollY × 1.5`) is multiplied at 10% as paper grain. When the age gate is active, the fluid mask from the cursor brightens the swept area.
4. **Narration box text** is rendered separately after post-process (`BEFORE_POST_RENDER`, `autoClear=false`) so it stays sharp.

### 3.3 Key shaders (recipes)

**Character engraving** (`FloatingFrameBaseShader`, `SkinShader`, `StaticCharacterBaseShader`):
```glsl
lighting   = dot(normal, lightDir);
lines      = texture(tLines, rotatedPos.xy * tile + vec2(-steppedTime*3., 0.)).r * 2. - 1.;
mid        = aastep(0.0, lighting + lines*0.1);      // light/dark boundary jagged by the lines
masked     = lines + max(lighting,0.)*0.7;           // lines thin out in bright areas
masked    += noise * pow(max(lighting,0.),2.) * 3.;  // breaks into dots in the brightest areas
masked     = aastep(0.01, masked);
color      = mix(black, tan, mid) * masked;          // + skin/eye/background masks from the colorid vertex attribute
```
- Line coordinates come from the **rotated object position** (not UV), so the hatching stays consistently slanted like an engraving.
- `colorid` per vertex marks skin, eyes, iris, and background. Each area gets its own flat color.
- "Idle" motion is made in the vertex shader: a small rotation with rounded time (`floor(t·8)`), like stop-motion animation.

**Sky & clouds** (`WanderBackgroundShader`, `WanderSkyShader`):
```glsl
uv     = vUv*3 - stepped(time)*drift;
noise  = tex(clouds, uv*.75) * tex(clouds, uv + t*.5);  noise = pow(clamp(noise,0,1), 2);
value  = halo*1.75 + horizon*1.95; value = value*.5 + .325;
value -= (1-noise²)*.6 + roughNoise*.35;  value += fluidMask*.03;
scan   = pow(smoothstep(0,.8,vUv.y) - scrollProgress, 2);   // clouds are "swept" in by scroll
alpha  = aastep(scan, value);                                // sharp-edged ink blot
```

**Wind lines** (`WindLinesSketchShader`): 3D curves from JSON (Blender → `wind-curves.json`). In the vertex shader each point is projected, given a screen normal, and extruded into a ribbon `0.01 × w` thick. In the fragment shader the ribbon is cut by per-line noise (`vRandom`) with rounded time, so it looks like flowing dashed scribbles.

**Large panel frame** (`WanderBorderShader`): a border mesh with `inner/outer/dist` attributes. Frame padding = `max(uProgress, expoIn(expoOut(scroll)))`, so the frame shrinks from full screen to its position on scroll or intro. Its width is capped by `uMaxWidth` 2100px.

**Transition curtain** (`TransitionLineShader`): a black-to-white gradient plus noise and a line texture, then thresholded with `step(0.4)`. The result is a jagged ink edge that sweeps across the screen on scroll.

**Text box** (`BorderBGShader`): a 3px edge whose thickness is jittered by 8 fps noise.

**Karaoke** (`TextBoxTextShader`): each glyph carries a `vKaraoke = (start, end)` attribute from the timestamps. A glyph lights up red when `uKaraokeTime` is between the two, with a soft 0.4 second transition.

### 3.4 Narration system (VOManager)
1. A text box entering the screen calls `addToQueue(id)`.
2. Every frame: if |scroll delta| > 0.6, mark as "active". Narration plays only if the user has been still for ≥ 100 ms and no other narration is playing.
3. When playing: one-shot `vo-<id>`, then `startVoAnimation(timestamps)` → karaoke runs.
4. When finished: state is reset. Scrolling to the top (`scrollToTop`) clears the queue.

> **The UX core:** sound never competes with motion. The story "speaks" when the user stops to look.

---

## 4. How it's built (build & production)

### 4.1 Stack
- **Hydra** (Active Theory's internal framework):
  - Components `Class(function X(){ Inherit(this, …) })`.
  - Most components are generated by a fragment *compiler* (`fragName`, `initClass`, `createFragment`).
  - Global state `AppState`, events `fire/listen/bind`, `startRender(fn, RenderManager.BEFORE_RENDER/AFTER_LOOPS)`.
  - Render pipeline `World.NUKE` (post-process).
- **UIL**: Active Theory's visual editor. Almost every number (colors, positions, thresholds, tween curves) can be tuned in the UIL panel during development, then frozen into `uil.json` (270 KB) for production. Every shader uniform automatically appears in the panel unless marked `ignoreUIL`.
- **Shaders** are written per `.glsl` file with `#!ATTRIBUTES / #!UNIFORMS / #!VARYINGS / #!SHADER: Vertex/Fragment` blocks and `#require(lib.glsl)`. Everything is bundled into a single `compiled.vs` file.
- **Lottie** only for the loader animation.

### 4.2 Asset pipeline
| Type | Format | Notes |
| --- | --- | --- |
| Models & rigs | glTF + **Draco** (wasm decoder) | Skinned characters (`skinning.glsl`), animation played on the GPU |
| Textures | **KTX2 / Basis** (wasm transcoder) and PNG/JPG | Small *tiled* textures: `lines.jpg`, `perlin.png`, `clouds_noise.png`, `cell_noise.png`, `bluenoise0.png` |
| HDR / IBL | WebP + **gain-map** (`_sdr.webp`, `_gainmap.webp`, `_metadata.json`) | For PBR glass bottles (refraction) |
| Curves | JSON (`*-curves.json`) | Wind and ground lines exported from the 3D tool |
| GL text | MSDF (`Font.png` + `Font.json`) | Sharp text in WebGL |
| Sound | OGG (effects), MP3 (narration) | Narration timestamps as JSON per clip |

- **Worker threads** (`hydra-thread.js` ×8): asset decoding and loading happen off the main thread, so scroll doesn't stutter as assets arrive.
- **Per-scene preload**: `Initializer3D.uploadAll(group)` uploads geometry and textures to the GPU before the scene becomes visible (avoids *jank* on first display).

### 4.3 Production process (reconstructed)
1. **Script and comic storyboard**: chapters, narration sentences, and interaction moments (pour, hold, pull).
2. **Narration recorded/synthesized**, then transcribed with per-word timestamps.
3. **3D**: characters modeled and rigged, plus props (bottle, pillar, stone, leaf). Wind and ground curves drawn in Blender and exported to JSON.
4. **Shader look-dev** per scene in UIL, plus a playground (`isPlayground`) to test a single scene in isolation.
5. **Scroll layout**: each scene's height in screen units, plus negative margins for overlap.
6. **Sound design** (Plan8): drone per chapter, one-shots, transitions, and a scroll-progress-based mix.
7. **Optimization**: Draco, KTX2, workers, per-scene culling, capped DPR, separate mobile path.

### 4.4 Why it feels smooth
- One canvas and one camera, no DOM reflow every frame. The DOM is only `translate3d`'d.
- Only visible scenes are rendered (culling + band discard).
- Two-stage scroll: the target is chased at 0.5, then the camera is lerped at 0.08 (desktop).
- Assets are decoded in workers and uploaded to the GPU before they are needed.
- The deliberate "roughness" (8 fps) exists only in the **texture**, not in the **motion**.

---

## 5. Playbook: using these techniques on any website

This section is designed to be usable for any brand or theme, not just comics.

### 5.1 Patterns you can take anywhere
| Pattern | Core | When to use | Cheap version (no 3D) |
| --- | --- | --- | --- |
| **Story = stack of scenes** | Scene height in screen units; scenes get `progress` 0..1; culling | Storytelling landing pages, product launches, annual reports | `position: sticky` sections + per-section scroll progress (like `akaru-projects`) |
| **DOM determines height, canvas determines appearance** | `*UI` div = scroll length; visual group follows `offsetTop` | WebGL sites that stay SEO-friendly and readable | Fixed canvas + transparent DOM sections |
| **Motion at 60 fps, texture at 8 fps** | `floor(time·8)/8` for noise/lines | Illustration styles, hand-drawn, zine, cartoon, watercolor, chalk | SVG `feTurbulence` with a seed that changes 8×/second, or a 3-frame alternating sprite |
| **Shapes from a noise threshold** | `aastep(threshold, noise × gradient)` | Clouds, smoke, spilled paint, organic transitions, reveals | Canvas 2D + `ImageData` threshold, or a noise PNG `mask-image` |
| **Engraving / hatching from light** | lines × light → threshold | Print style, vintage, editorial, heritage brands | `ink-comic`: photo luminance as "light" |
| **Panel growing from the center** | 4 corners lerped from the center, SDF edge + noise | Galleries, product highlights, quotes | `clip-path: polygon()` with animated corners |
| **Narration while idle** | Queue and play on idle ≥ 100 ms, per-word karaoke | Storytelling, education, museums, accessibility | `<audio>` + ElevenLabs timestamps + a `<span>` per word |
| **Cursor as a tool** | Cursor label ("HOLD", "PULL") + hold interaction | Interactive moments that need teaching without long text | Custom cursor div + `pointerdown`/`pointerup` with a timer |
| **Camera with mass** | Camera tilt ∝ scroll speed, clamped | Any scroll-heavy site | `rotateX(clamp(v·k))` on a wrapper |
| **Sound follows the story** | Crossfade layers by scene progress | Immersive sites, games, exhibitions | Web Audio `GainNode` + section progress |
| **Grain follows scroll** | Blue-noise × 10% shifting with scroll | Paper/film feel over anything | Pseudo-element with a noise background + `background-position` from scroll |
| **GL text stays readable** | Duplicate `.sr-only` in the DOM | Mandatory whenever text is drawn on a canvas | — |

### 5.2 Recipe for building our version
1. **Define the chapters**: list the scenes with height (screens), role, and at most one interaction per scene.
2. **Skeleton**:
   ```js
   const scenes = [{ id: "intro", h: 2.5 }, { id: "close", h: 1.25, marginTop: -0.1 }, …];
   // DOM height = h × innerHeight; progress = clamp((scrollY + vh − top) / (heightPx + vh))
   ```
   One loop: read `scrollY` → lerp → for each visible scene compute `progress` → call `scene.render(progress, time)`.
3. **Visuals**:
   - **Light 2D/WebGL canvas**: one full-screen shader per style (see `ink-comic`). Input is a photo or transparent illustration, plus procedural noise.
   - **Full 3D** if needed: three.js or OGL + glTF Draco + KTX2, per-scene culling, and toon/hatching shaders like §3.3.
4. **"Drawn" style**: rounded time, `aastep`, 2–3 colors, trembling edges.
5. **Text**: plain DOM (easiest) or MSDF if it must live inside the 3D. Always provide a `.sr-only` version.
6. **Sound (optional)**: unlock on the first gesture. Prepare one ambient or drone per chapter plus a few one-shots. Narration plays on idle.
7. **Mobile**: lerp close to native (0.9), turn off fluid and cursor effects, shorten scene heights, and cap DPR at 1.5.
8. **Verification**: measure positions at several progress points. Judge smoothness on a real device.

### 5.3 Pitfalls to avoid
- Don't make **motion** low-frame-rate. Only the **texture**. Otherwise the site feels laggy, not "drawn".
- Negative margins between scenes need **per-scene clipping** (discard / `clip-path`). Without it, scenes leak into each other.
- Web Audio must not sound before a user gesture. Provide a gate or a sound button.
- Text on a canvas is unreadable to search engines and screen readers, so a DOM duplicate is mandatory.
- 3D assets without compression (Draco/KTX2) and without per-scene preload cause *jank* when the first scene appears.

---

## 6. Quick reference (numbers from the code)

| Item | Value |
| --- | --- |
| Scroll lerp | desktop 0.08, mobile 0.9; inner scroll 0.5/frame |
| Camera tilt | 0.002 × scroll delta, lerp 0.05, limit ±0.2 rad |
| Scene visibility padding | 0.1 screen |
| Texture boil | 8 fps (lines, edges, noise), 24 fps (clouds, background) |
| Hatching lines | tile 4.5, light (−0.75, 0.75, 2), threshold (0.4, 0.7) |
| Panel edge | 3px × DPR, noise 0.0002 |
| Max frame width | 2100 px |
| Cursor | lerp 0.1, 120 px disc, 1.3× hitbox |
| Narration | idle ≥ 100 ms, scroll delta threshold 0.6, karaoke padding 0.4 s |
| Composite grain | blue-noise × 5, shifts `scrollY × 1.5`, multiply 10% |
| Mobile scene height | interpolated from 1600px width to 393px |
