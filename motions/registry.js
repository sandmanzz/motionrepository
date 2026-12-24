/*
 * Stock Motion — registry
 * One entry = one folder in /motions/<id>/.
 * This is the only file you need to edit when adding a new motion.
 * Deliberately a .js file (not .json) so the site still works when opened directly from file://
 */
window.STOCK_MOTIONS = [
  {
    id: "split-gate",
    frame: "viewport",
    title: "Split Gate",
    summary: "Full-screen scenes that tear open into each other. A landscape rises over the headline along a ragged edge while its sky, mountains, hills and foreground climb at different speeds; then it splits at its horizontal rule, the halves slide apart and the next chapter opens from that line, its words arriving from the middle outwards.",
    category: "Scroll",
    tags: ["clip-path", "polygon", "section transition", "parallax", "layers", "split", "reveal", "sticky", "snap", "typography", "landscape"],
    trigger: "Scroll",
    stack: ["Vanilla JS", "CSS clip-path"],
    source: { name: "Monument", url: "https://monument.tv/" },
    added: "2026-12-21",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*"],
    notes: [
      "Rise: 6-point polygon, corners rise 100% → 0 at delay/duration .9/1.1, .65/1.35 (quart), 0/2, .25/1.75 (quad); inner corners also slide 27.7 → 10% and 92.7 → 75%.",
      "Parallax: full photo + 3 cut-outs, layer i of n starts 10 + 2.5^(n−i) % low (49, 25.6, 16.3, 12.5), quart in-out over 2.7.",
      "Split: scene cloned, clipped above/below the rule, text ±30%, layers +23/15/11/9% and −9/11/15/23%; the next scene opens from the rule with its own 6-point polygon.",
      "Scroll 3.1 + 1.6 stage heights; stopping past 30% of a transition finishes it in 1.75 s, any input cancels."
    ],
    variants: [
      { id: "original", label: "Original", concept: "Scroll: the valley rises over the title, then splits at its rule and the next chapter opens from the middle", business: "Longwave — documentary studio" },
      { id: "food", label: "Food", concept: "Between the buns: each filling you pick tears open its own band and pushes the bun halves apart", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Unzip it: pull the zip down and the coat tears open in a V on its second-hand lining", business: "Second Seam — circular resale & repair" }
    ]
  },
  {
    id: "o-portal",
    frame: "viewport",
    title: "O Portal",
    summary: "A big word slides in from the top right while the quote above fades in word by word. Then one letter, the O, opens into a coloured circle that swallows the screen while a round video grows out of it. Scrolling on, the circle collapses at the centre and the page comes back.",
    category: "Scroll",
    tags: ["typography", "portal", "clip-path", "circle", "reveal", "video", "letter", "quote", "sticky", "agency"],
    trigger: "Scroll",
    stack: ["Vanilla JS", "CSS clip-path"],
    source: { name: "Monks", url: "https://www.monks.com/" },
    added: "2026-12-20",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*"],
    notes: [
      "Layer = full-stage element with clip-path: circle(r at x y) centred on the hole letter; r 0 → distance to the farthest corner (Monks: 0 → 923px at 1024×768).",
      "Media scales from holeH·.92/mediaH to 1 (Monks .3166 → 1, a 294px ≈ 29vw circle) while travelling from the hole to just above the centre; easeInOutCubic.",
      "Fly-in during approach: translate(150%,-150%) → 0, rotate 0 → −3deg; quote words rise 10px, 28ms stagger. Close: circle re-centres (both cover, no jump) and shrinks to 0, or shrinks into another element to hop.",
      "Scroll smoothing k = 1 − e^(−7·dt); layout read only on measure(); per frame one clip-path + transforms."
    ],
    variants: [
      { id: "original", label: "Original", concept: "Quote block: the word flies in, its O opens into the reel, the circle collapses as you leave", business: "Rove — ride-film studio" },
      { id: "food", label: "Food", concept: "Combo hop: the portal jumps letter to letter (O, O, 0) and the last one shrinks into the Order button", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Button up: each coat button opens into the owner who wore it and closes back into the button, sewn", business: "Second Seam — circular resale & repair" }
    ]
  },
  {
    id: "hop-block",
    frame: "viewport",
    title: "Hop Block",
    summary: "A big black block sits next to a giant wordmark. On load it spins in the middle of the screen, then flies to the bottom-left and doubles in size while the letters jump up beside it. Scrolling drops the letters one by one, slides a row of giant words in from the right, and the block hops over one word, gets shoved home by the next, whose letters are flung into the air.",
    category: "Scroll",
    tags: ["typography", "wordmark", "block", "hop", "push", "horizontal", "load", "intro", "swiss", "grid", "readymag"],
    trigger: "Load + scroll",
    stack: ["Vanilla JS", "CSS"],
    source: { name: "Grids — Obys", url: "https://grids.obys.agency/" },
    added: "2026-12-20",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css"],
    notes: [
      "Design units of the original 1024-wide Readymag page (1 unit = stage width / 1024; 640 under 700px). Block 191 at left 32, baseline 20; wordmark cap height = block.",
      "Hop 1 at d 1174: up (70, -241) +90° ease-out, glide to 202, down to (302, 0) +90° ease-in, then shoved home 1:1 by the next word. Hop 2 starts 1730 later: rise 50, glide 332, land 502. Letters fall from the last one: start 10 + 80k, (-40, 300), -7°, ease-in.",
      "Pusher letters fling by (812 + 101i, -380) with 360°, ease-out over length / speed (.4 .5 .4 .26); a black bar sweeps out of the block 56 before the first push ends and back.",
      "Load: block 95 → 191, 0 → 180° (0-1.2 s), → 360° (1.6-2.8 s), flies (-384.5, +162) to → 540° (3.2-4.4 s); letters rise 224 at 3.8 + .1i s (.6 s ease-out). Grid toggle = 8 translucent columns; Crazy mode = yellow page."
    ],
    variants: [
      { id: "original", label: "Original", concept: "Type specimen: a black block hops the words that slide in and is shoved home by the next one, whose letters fly", business: "Field — grid & type studio" },
      { id: "food", label: "Food", concept: "Hold the pickles: a takeaway box backflips over what you said no to, extras shove it back and drop in, the ticket ticks, the fries stay", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Rail day: our tee on its hanger is lifted over fine pieces, a piece to mend shoves it along the rail and its repair tags fly off, the last one hangs beside it", business: "Second Seam — circular resale & repair" }
    ]
  },
  {
    id: "ascii-form",
    frame: "viewport",
    title: "ASCII Form",
    summary: "A huge monogram made of typewriter characters: a loader dissolves in squares, the letters zoom from 10x down to size while a flare fades into a raking side light, so character noise resolves into solid form. The cursor bulges the glyphs like a lens and leaves a wake, clicks send shockwaves, an idle page melts. Scrolling on pops a character bust out of the fog that turns toward the cursor, next to a bio whose letters fall off when hovered.",
    category: "Interaction",
    tags: ["webgl2", "ascii", "glyph", "monogram", "sdf", "bust", "lens", "cursor", "ripple", "melt", "loader", "portfolio", "text"],
    trigger: "Load + scroll + cursor + click",
    stack: ["WebGL2", "GLSL", "Vanilla JS", "CSS"],
    source: { name: "Romain Avalle", url: "https://romainavalle.dev/" },
    added: "2026-12-10",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "scenes.js", "switcher.js", "switcher.css"],
    notes: [
      "Scene rendered at 0.2x (288x164 at 1440x820); every other row becomes a row of 288 glyphs at 5.2 x 10 px from the ramp ' .,:;i1tL0@▒▓▓▓███' (index = floor((1 - luma) * 17)).",
      "Monogram = alpha-mapped plane at z -3 lit like MeshStandardMaterial (metalness .8, roughness .5) by a point light (200, decay 10) + ambient; intro scale 10 -> 1 over 6 s power3.out with the light flaring (x(1 + 2.5·sqrt(u))).",
      "Lens radius 160 + 40·speed, push 40; 24-point wake (650 ms); click ripples 900 px/s for 1.6 s; melt after 4 s idle (8 s power2.in).",
      "Our own content: a canvas-drawn 'Ms' monogram and an SDF bust replace the source's image and GLB portrait."
    ],
    variants: [
      { id: "original", label: "Original", concept: "Portfolio hero: a monogram condenses out of character noise, and an idle page melts", business: "Mika Strand — interactive developer" },
      { id: "food", label: "Food", concept: "Melt it: hold a heat lamp over the cheese and serve before it hits the board", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Knit from the chart: every character is a stitch, and it unravels if you stop", business: "Second Seam — buy, mend, resell" }
    ]
  },
  {
    id: "word-blocks",
    frame: "viewport",
    title: "Word Blocks",
    summary: "One big word sits in a dark field; scrolling grows see-through wireframe cubes around it with words lying on their faces, cycles the cube layers down so the field keeps changing shape, then flattens it into a stepped pyramid while the camera swings over the top. Light comets run along the cube edges.",
    category: "Scroll",
    tags: ["webgl2", "3d", "cubes", "wireframe", "typography", "words", "pyramid", "camera", "scroll", "comet", "architecture"],
    trigger: "Scroll + cursor",
    stack: ["WebGL2", "GLSL", "Vanilla JS", "CSS"],
    source: { name: "Santalarch — Philosophy", url: "https://santalarch.com/#philosophy" },
    added: "2026-12-10",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "garments.js", "switcher.js", "switcher.css", "assets/*"],
    notes: [
      "11 layers (C = -4…6) of unit cubes with different shapes; 3 conveyor cycles move layer a to slot (a - k) mod 11, then the filler layers fade and the column stagger eases out into a 9-7-5-3-1 stepped pyramid. 1 timeline unit = 100vh; this part is 5.25 units.",
      "Camera arcs on a semicircle from (0,0,8) to (0,25,-4.5) over units 0.25-5.25 while zoom goes 1 → 0.6; fov = 2·atan(1/(zoom·dist)). Everything is one sorted instanced draw.",
      "The source's third part (camera dives into a cube that plays a video sequence) is not included."
    ],
    variants: [
      { id: "original", label: "Original", concept: "Scroll story: wireframe cubes grow around one word, slide down like a conveyor and close into a pyramid", business: "+ Studio — design studio" },
      { id: "food", label: "Food", concept: "Feed the office: slide up the mouths, named boxes drop into a stepped tower and the camera climbs over it", business: "Patty Club — smash-burger catering" },
      { id: "fashion", label: "Fashion", concept: "The stockroom lift: ask for a piece and the cubbies cycle round like a paternoster until yours opens at the front", business: "Second Seam — circular resale & repair" }
    ]
  },
  {
    id: "dither-hand",
    frame: "viewport",
    title: "Dither Hand",
    summary: "A big hand made of dither glyphs (squares, circles, plus signs) turns in the centre of a black warp field, with a grey wireframe on top, shards flying at the camera and spectral rainbow streaks at the edges. Hold the pointer or Space to speed time up to 20x.",
    category: "Interaction",
    tags: ["webgl2", "dither", "hand", "sdf", "raymarch", "warp", "chromatic", "hud", "hold", "futuristic"],
    trigger: "Auto + hold",
    stack: ["WebGL2", "GLSL", "Vanilla JS", "CSS"],
    source: { name: "AstroDither — Robert Borghesi LAB", url: "https://astrodither.robertborghesi.is/" },
    added: "2026-12-10",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*"],
    notes: [
      "Hand rebuilt procedurally (12 capsules + rounded box, smooth union) and ray-marched at one texel per 12px cell; luminance floor(lum·5) picks the glyph (plus, pink square, circle, outlined square, purple square).",
      "Camera fov 45 at z 10; rotation.y = t·0.65; hold eases time scale up to 20x, HUD shows scaled clock and speed."
    ],
    variants: [
      { id: "original", label: "Original", concept: "A dithered hand turns in a warp field; hold anywhere to speed time up, let go and it eases back", business: "Signal Lab — experiment page" },
      { id: "food", label: "Food", concept: "Hold to blend. The glyphs get finer, and when you stop names the shake", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Foot on the pedal. Every stitch is real; rush the curve and they wander", business: "Second Seam — buy, mend, resell" }
    ]
  },
  {
    id: "bracket-scroll",
    frame: "viewport",
    title: "Bracket Scroll",
    summary: "An endless vertical column of project images. The wheel scrolls it, then the nearest image glides into a fixed pair of big black brackets in the centre and turns from grey to colour, while a looping title list and a meta row follow the active project.",
    category: "Scroll",
    tags: ["scroll", "wheel", "snap", "brackets", "portfolio", "list", "grayscale", "loop", "endless"],
    trigger: "Wheel + drag",
    stack: ["Vanilla JS", "CSS"],
    source: { name: "Obys Agency", url: "https://obys.agency/" },
    added: "2026-12-10",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*"],
    notes: [
      "1rem = 1/144 vw; image sizes cycle the source pattern; wheel lerp 0.09, snap to the nearest image at 0.07 once idle.",
      "Endless loop: d = mod(c − scroll + L/2, L) − L/2, list repeated until L ≥ H + 2·tallest + 100. DOM + CSS filters instead of the original WebGL planes."
    ],
    variants: [
      { id: "original", label: "Original", concept: "Work index: a column of project photos glides the nearest one into the brackets", business: "Stock — design studio" },
      { id: "food", label: "Food", concept: "Round the clock: fling through the day and the street follows; the brackets close on your delivery slot", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Contact sheet: run film past the crop marks, circle three frames, get them back as a printed spread", business: "Second Seam — buy, mend, resell" }
    ]
  },
  {
    id: "tilt-stack",
    frame: "viewport",
    title: "Tilt Stack",
    summary: "Huge sticky blurred words sit behind a section where service cards rise from below oversized and tilted, then settle flat with a small spring on top of the previous card, building a pile as you scroll.",
    category: "Scroll",
    tags: ["scroll", "sticky", "cards", "stack", "tilt", "blur", "back-out", "services", "variants", "food", "fashion"],
    trigger: "Scroll",
    stack: ["Vanilla JS", "CSS"],
    source: { name: "Ashley Brooke Creative Studio", url: "https://ashleybrookecs.com/" },
    added: "2026-12-10",
    status: "ready",
    variants: [
      { id: "original", label: "Original", concept: "Studio services: four cards land dead centre on one pile", business: "Studio — brand, film, space, growth" },
      { id: "food", label: "Food", concept: "Build-a-burger: layers land one above the other, the menu board blurs, the order ticket lands last", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Patch the jacket: a worn jacket lands, patches settle on its tears, a repair tag pins to the hem", business: "Second Seam — circular resale & repair" }
    ],
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css"],
    notes: [
      "Section (cards+1)·100vh; each card in its own sticky layer so later cards cover earlier ones.",
      "Entry: from yPercent 15, scale 1.25, rotation random(−25..25 step 5), back.out, scrub; words blur to 16px and fade to 50% as the first card arrives.",
      "Variants: new options offsets (rest position per card, array or function(i, vw, vh)) and restTilt as an array; Food stacks burger layers upward, Fashion scatters patches on a jacket."
    ]
  },
  {
    id: "pack-rings",
    frame: "viewport",
    title: "Pack Rings",
    summary: "Three rings of product pouches zoom out from the centre like an endless tunnel and turn as they go — small rings fast, big rings slow. The mouse wheel drives the tunnel forward or back, hovering the CTA spins it up, clicking gives one big breath.",
    category: "Interaction",
    tags: ["rings", "tunnel", "zoom", "orbit", "wheel", "packaging", "product", "loop", "parallax", "quiz"],
    trigger: "Auto + wheel + hover",
    stack: ["Vanilla JS", "CSS", "Canvas 2D"],
    source: { name: "Delta Cafés", url: "https://deltacafes.com/en" },
    added: "2026-12-08",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "packs.js", "garments.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*.webp"],
    notes: [
      "3 rings × 18 packs, slot i at i·20°, radius 36.75vw; each ring scale .85→2.05 linear over 12 s, repeating, phases 0/.33/.66; packs rise 2.5vw→−7.5vw and un-blur over the first 2 s.",
      "Spin −360°/120 s × timeScale 1 + time·(1−p)²: small rings ~3× faster than big ones. Packs counter-rotate to stay upright and rock ±10° over 60 s.",
      "Wheel: v += deltaY/innerHeight·.0075; progress += clamp(v·dt·120, ±.0225); v ×= .93 per 1/120 s; scrolling up reverses the tunnel.",
      "Pouches drawn in code (packs.js); no GSAP; the loop pauses off-screen; touch drag added.",
      "Variant options (defaults keep the original): exit / exitScale end the rings on screen, turn() and push() let a drag spin them by hand, where(r, i) gives an item's position without reading layout, speed({ zoom, spin }) runs programmes."
    ],
    variants: [
      { id: "original", label: "Original", concept: "Quiz block: pouches zoom out past the headline, the wheel and the button push the tunnel", business: "Stock Roast — coffee roaster" },
      { id: "food", label: "Food", concept: "The big table: drag the turntable, grab plates as they pass; order and the rest winds back into the kitchen", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Wash cycle: turn the timer dial and a drum of worn clothes washes, rinses and spins clean; the door opens on one mended piece", business: "Second Seam — circular resale & repair" }
    ]
  },
  {
    id: "mist-veil",
    frame: "viewport",
    title: "Mist Veil",
    summary: "A dark, grainy veil over a lit, foggy world. Moving the cursor leaves a smoky trail that eats holes in the veil and the thin line logo, so the fog shows through as drifting wisps of mist. Enter dissolves the veil with a noise edge.",
    category: "Interaction",
    tags: ["webgl2", "mist", "fog", "smoke", "trail", "cursor", "reveal", "veil", "intro", "gate", "grain", "webaudio", "variants", "food", "fashion"],
    trigger: "Cursor + click",
    stack: ["WebGL2", "GLSL", "Vanilla JS", "WebAudio", "CSS"],
    source: { name: "Overworld Audio", url: "https://overworldaudio.com/" },
    added: "2026-12-08",
    status: "ready",
    variants: [
      { id: "original", label: "Original", concept: "Sound-studio gate: a smoky cursor trail eats holes in a dark grainy veil and a line logo; Enter dissolves the veil", business: "Sound studio" },
      { id: "food", label: "Food", concept: "The pick-up window: wipe the steamed-up shop window (it fogs back) to find your bag on the pass; finding it opens the window and marks the order ready", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "The steam press: the trail irons a creased shirt and stays pressed; chalk marks steam away, at 45 % the rest dissolves and it can be reserved", business: "Second Seam — circular resale & repair" }
    ],
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css"],
    notes: [
      "Trail = their mouse simulation, not a fluid: 1/10-res ping-pong buffer advected along 3-octave noise, two directional 5-tap blurs (diffusion .756, size .354·darkness), ×0.92^(dt·10).",
      "Stamp: noise-eroded soft circle r = .0342 + speed·.3 at the previous pointer, weight .05·speedFactor; speedFactor = min(|v|/.3, 1), 12/s in, 3/s out; pointer lerp dt·7.5.",
      "Veil (#13151f) and line logo alpha × (1 − clamp(trail·4)) reveal a procedural fog field (fog #3d415d, moss #38556d, light #d7d9ff); grain .079, vignette .108/.799.",
      "Differs: the original's world is a lit 3D terrain with bloom; here a 2D fog field, no assets. Enter = noise dissolve over 2.5 s; WebAudio pad only after a click.",
      "Variants: new options world / veilArt (canvas painters for what is behind the veil and the veil itself), logoY, vignette, hold (the trail keeps hold^(dt·10) of itself), plus the read-back API coverage / amountAt / redraw."
    ]
  },
  {
    id: "ascii-morph",
    frame: "viewport",              // the Fashion variant is scroll-driven
    title: "ASCII Morph",
    summary:
      "Pictures drawn entirely in characters. When the picture changes, every glyph flies to the nearest spot in the next one that wants the same character, changing shape along the density ramp as it goes. Click and the picture shatters into a pile on the floor, which then rebuilds itself into the next picture; photo cards decode from glyphs into the real image on hover.",
    category: "Interaction",
    tags: ["ascii", "text", "particles", "morph", "pre", "monospace", "decode", "glitch", "physics", "techy"],
    trigger: "Auto + click + hover",
    stack: ["Canvas 2D (sampling)", "Vanilla JS", "CSS"],
    source: { name: "Aino", url: "https://aino.agency/" },
    added: "2026-11-29",
    status: "ready",
    variants: [
      { id: "original", label: "Original", concept: "Studio hero: shapes cycle, click shatters, work cards decode into photos", business: "Kerf — design & code studio" },
      { id: "food", label: "Food", concept: "Order counter: pick from the menu and the ticket screen redraws the item; Order drops it into a pile that rebuilds as your ticket number", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Life of a shirt, scroll-driven: spun, sewn, worn, torn, mended; the last chapter decodes into a real photo", business: "Second Seam — circular resale & repair" }
    ],
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*.webp"],
    notes: [
      "Ramp (dark → light): $MBNQØW@&R8GD6S9ÖOH#ÉE5UK0ÄÅA2XP34ZC%VIF17YTJL[]?}{()<>|=+\\/^!\";*_:~,'-.·` and a space; char = ramp[ceil((len−1)·lum/255)].",
      "Morph 1700 ms: nearest same-glyph target first, then any; per-frame pull k = dt·10·ease(r), glyph index lerps by r.",
      "Explode: vx = lerp(−.3, .3, relX) + noise, vy = −(.5 + rand·.3), gravity 2.4, floor bounce −.4, friction .9; next picture after 1.1 s.",
      "Grid = round(width / ch) × round(height / line-height); one textContent write per frame, nothing else touches the DOM."
    ]
  },
  {
    id: "spiral-index",
    frame: "viewport",
    title: "Spiral Index",
    summary:
      "A full-screen project reel. The moment you scroll, the current photo melts into a blurred colour field and every project appears as a square on a halving staircase: past ones stack up the left edge, upcoming ones shrink along the bottom. Stop and it slides away, settling on the new project.",
    category: "Scroll",
    tags: ["canvas", "reel", "portfolio", "staircase", "wheel", "blur", "fashion", "film", "variants", "food"],
    trigger: "Wheel + touch + keys",
    stack: ["Canvas 2D", "Vanilla JS", "CSS"],
    source: { name: "Depo Luxe", url: "https://depoluxe.xyz/" },
    added: "2026-11-28",
    status: "ready",
    variants: [
      { id: "original", label: "Original", concept: "Project reel: film stills full-bleed, a looping halving staircase of eight projects", business: "Film & fashion studio" },
      { id: "food", label: "Food", concept: "Build the Double: the staircase is the assembly line of ingredient tiles, the visor is the burger stacking up layer by layer, ending top bun on with an order button", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "One coat, five lives: the staircase is time, the coat as it was at every owner; at rest a garment passport page, ending on the empty line for owner no. 4", business: "Second Seam — circular resale & repair" }
    ],
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*.webp"],
    notes: [
      "S = max(.3W, .35H), r = S·0.5^|e|; e ≤ 0: (2(S − r), H − r); e > 0: (0, H − 2S + r); the playing item (−1 ≤ e < 0) stretches back to x = 0, the one before stretches down.",
      "Wheel ×.5, position eased .08/frame, one item = one viewport height; 400 ms idle → hide and snap.",
      "Focus on: text fades .2 s, background blur 100px ×2; staircase slides in x −W → 0 (1 s) and y H → 0 (.8 s), expo.out. Off: .5 s / .4 s ease-in after .2 s.",
      "Original draws videos into the canvas; here photos (a <video> works the same with drawImage).",
      "Variants: new options paint/label/labelColor/onActive/loop; Food stacks a canvas burger in the visor (no loop, 9 layers), Fashion draws one coat per chapter and a passport page."
    ]
  },
  {
    id: "flight-path",
    frame: "viewport",              // scroll-driven: vh and sticky need a real viewport in the viewer
    title: "Flight Path",
    summary:
      "A sticker plane flies along a looping dashed route as you scroll, turning with every curve; city postcards pop up as it passes them and can be flicked with the mouse, swinging back into place.",
    category: "Scroll",
    tags: ["motion-path", "svg", "scrub", "plane", "route", "postcards", "back-ease", "inertia", "playful", "variants", "food", "fashion"],
    trigger: "Scroll + hover",
    stack: ["SVG", "Vanilla JS", "CSS"],
    source: { name: "CRAV Burgers", url: "https://www.cravburgers.shop/" },
    added: "2026-11-28",
    status: "ready",
    variants: [
      { id: "original", label: "Original", concept: "Travel postcards: a sticker plane loops the page, city cards pop as it passes", business: "Coffee roaster — ships worldwide" },
      { id: "food", label: "Food", concept: "Track your order: a scooter drives the street map, status bubbles pop at corners, the ETA counts to your door", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Follow the seam: a needle sews round a shirt pattern, the thread lays behind it, notes pin on, the label is stitched last", business: "Second Seam — circular resale & repair" }
    ],
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*.webp"],
    notes: [
      "p = (scrollY − (T − .10·H)) / (.85·H) (start '-10% top', end '75% top', measured live), lerped τ .33 s ≈ scrub 1.",
      "Plane centre = getPointAtLength(p·L), rotation = tangent + 90° (nose up). Route viewBox 1728 × 2176, 'meet', centred in a 163vw box.",
      "Postcards pop at p = .14/.28/.5/.68/.91: scale .8 → 1.08, random tilt, .45 s back.out(2.2); hide .28 s back.in(1.2).",
      "Original: GSAP MotionPathPlugin + InertiaPlugin and a plane PNG. Here: own path sampling, a damped spring for the throw, an SVG sticker plane.",
      "Variants: new option onProgress(p, x, y, angle); Food reveals the travelled road with a dash offset, Fashion masks a running-stitch thread with a growing dash."
    ]
  },
  {
    id: "chevron-lock",
    frame: "viewport",              // scroll-driven: vh and sticky need a real viewport in the viewer
    title: "Chevron Lock",
    summary:
      "The chevron logo leaves the header, flies down with the scroll and locks into the section title (BEN▼FITS), pushing the letters apart with a little shake; below, benefit cards stack like notched folders, each sliding in tilted and straightening.",
    category: "Scroll",
    tags: ["logo", "flight", "lock", "sticky", "stack", "folders", "clip-path", "header", "variants", "food", "fashion"],
    trigger: "Scroll",
    stack: ["Vanilla JS", "CSS"],
    source: { name: "SAKAZUKI", url: "https://sakazuki.io/" },
    added: "2026-11-28",
    status: "ready",
    variants: [
      { id: "original", label: "Original", concept: "Members club: the chevron locks into BEN▼FITS, notched folder cards stack", business: "Members club for craft collectors" },
      { id: "food", label: "Food", concept: "Drop the patty: the logo falls into an upright bun that opens, then clamps shut; the week's kitchen tickets slide onto a rail, your order last", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Sew on the button: the logo falls into the seam of SECOND SEAM and is cross-stitched on; pinked fabric pieces with care labels are laid out, one per service", business: "Second Seam — circular resale & repair" }
    ],
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*.webp"],
    notes: [
      "Flight starts when 90 % of a 4vh trigger under the title is visible, lasts clamp(.24·vh, 150, 480) px of scroll, eased p³, aimed at the live centre of the title gap.",
      "Attach: logo docks inside the title, scales ×1.9 (.45 s quint-out), halves open to the full gap, middle letter drops 1.1em, .5 s shake (−6°, 4.5°, −2°, 1°).",
      "Folders: sticky top 1.25rem, notched clip-path; card i enters 4·i rem / 4·i° (alternating) → 0 as it becomes half visible.",
      "Original: React + Lenis with hand-written scroll code; the header logo turns black over the red card.",
      "Variants: engine unchanged; the title axis, the landing (clamp + squish / cross-stitch) and the cards (tickets on a rail / pinked fabric) are markup and CSS. Food sets --cl-expand from the bun width."
    ]
  },
  {
    id: "dither-trail",
    frame: "viewport",
    title: "Dither Trail",
    summary:
      "Full-bleed hero media where the cursor leaves a trail of tiny pixel blocks that thins out and fades; the media itself appears through the same 4×4 dither on load.",
    category: "Hover",
    tags: ["webgl2", "shader", "dither", "pixel", "cursor-trail", "hero", "velocity-field", "intro", "variants", "food", "fashion"],
    trigger: "Load + cursor",
    stack: ["WebGL2", "GLSL", "Vanilla JS", "CSS"],
    source: { name: "Lama Lama", url: "https://lamalama.com/" },
    added: "2026-11-28",
    status: "ready",
    variants: [
      { id: "original", label: "Original", concept: "Studio hero: the cursor leaves a trail of off-white dither pixels over a full-bleed photo, fading in 1.5 s", business: "Digital studio" },
      { id: "food", label: "Food", concept: "Scratch the wax: a scratch card in wax paper; the trail persists and uncovers the secret burger block by block, at 45 % the rest dissolves and the code is yours", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Peek at the mend: an x-ray trail over a worn jacket shows it after repair, fading like the original; the four repairs tick off as you find them", business: "Second Seam — circular resale & repair" }
    ],
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/hero.webp"],
    notes: [
      "Velocity field W/36 × H/36: each mousemove adds exp(−d²/0.04²)·Δpx·0.04; each frame ×(1 − min(.5, dt/250)); loop stops 1.5 s after the last move.",
      "16 px cells split 4×4; |v| lights the first 7 sub-blocks in the fixed 'LL' logo order → dithered blob painted in the cursor colour.",
      "Intro: media opacity 1 − smoothstep(0,1, 1 − p + .1·noise·(1 − p)) dithered with all 16 blocks, over a 7-level halftone.",
      "Original: custom WebGL2 composer with an RG16F ping-pong field. Here the field is tiny, so it runs on the CPU and is uploaded as an RG32F texture.",
      "Variants: new options mode (reveal), cover, persist, touch and the API amountAt / coverage / clear; both concepts draw their pictures on canvas (toDataURL)."
    ]
  },
  {
    id: "scribble-path",
    frame: "viewport",              // scroll-driven: vh and sticky need a real viewport in the viewer
    title: "Scribble Path",
    summary:
      "A hand-drawn line loops down the services section as you scroll; each service pops in when the line reaches it: an icon grows between two words, pushing them apart, and a tilted pill caption bounces in.",
    category: "Scroll",
    tags: ["svg", "draw-path", "scrub", "timeline", "services", "back-ease", "illustration", "variants", "food", "fashion"],
    trigger: "Scroll",
    stack: ["SVG", "Vanilla JS", "CSS"],
    source: { name: "Two26 Studio", url: "https://two26.studio/" },
    added: "2026-11-28",
    status: "ready",
    variants: [
      { id: "original", label: "Original", concept: "Services list: an orange scribble loops down the page, each service switches on as it passes", business: "Branding & illustration studio" },
      { id: "food", label: "Food", concept: "Squeeze the tray: a ketchup bottle rides the line across a tray liner, every food it touches drops on with a price sticker, it ends on the receipt", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "The fitting: a tape measure winds round a dress form, each measurement pops out with what gets altered, it ends on the fit card", business: "Second Seam — circular resale & repair" }
    ],
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css"],
    notes: [
      "P = (0.7·vh − top) / height (ScrollTrigger top 70% → bottom 70%), followed with τ 0.3 s (≈ scrub 1.2); timeline time T = P·1.12.",
      "Line: dashoffset L·(1 − T) over a faint copy (opacity .25). Service i: start = i/(n−1) − .04, .14 long, back.out(3.5): icon width 0 → natural + scale; pill scale + rotate −5°.",
      "Original: GSAP ScrollTrigger + DrawSVG + Lottie icons. Here: pure SVG dash + small CSS-animated SVG icons.",
      "Variants: new options points (line fraction per item) and onRender(T, line, L); Food rides a bottle on the tip, Fashion masks a tape-measure band with the engine's line."
    ]
  },
  {
    id: "brush-cards",
    frame: "viewport",              // the Food/Fashion variants use 100vh and a sticky tray
    title: "Brush Cards",
    summary:
      "Project cards where hovering paints a giant coloured brush stroke across the photo, then a second stroke inside an SVG mask paints the hover image in; the arrow kicks and springs back.",
    category: "Hover",
    tags: ["svg-mask", "brush", "draw-path", "hover", "cards", "portfolio", "elastic", "variants", "food", "fashion"],
    trigger: "Hover",
    stack: ["SVG", "Vanilla JS", "CSS"],
    source: { name: "Two26 Studio", url: "https://two26.studio/" },
    added: "2026-11-28",
    status: "ready",
    variants: [
      { id: "original", label: "Original", concept: "Work grid: hover paints the second photo in, leave wipes it away", business: "Agency — selected work" },
      { id: "food", label: "Food", concept: "Sauce the menu: a sauce zig-zag turns each sketched row into the cooked item; click fills a tray that ends in an order", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Mend the quilt: each dye stroke mends a worn swatch for good; nine mends cut the quilt into a coat", business: "Second Seam — circular resale & repair" }
    ],
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*.webp"],
    notes: [
      "Timeline 1.40 s: colour stroke 0 → .95 s and mask stroke .35 → 1.40 s, both power1.inOut, stroke-width 0 → 1200, drawn from the path end toward its start.",
      "Arrow: −45° in .28 s (power2.out), back with elastic.out(1.15, .35) in .65 s. Leave = same timeline reversed at 1.3×.",
      "Original: GSAP DrawSVGPlugin. Here: dasharray p·L with dashoffset −(1 − p)·L.",
      "Variants: new options latch (a finished reveal stays) and onComplete(i, el); Food uses horizontal sauce zig-zag paths (viewBox 1200 × 560, stroke 300), pictures drawn on canvas."
    ]
  },
  {
    id: "pixel-paint",
    frame: "viewport",              // 100vh hero needs a real viewport in the viewer
    title: "Pixel Paint",
    summary:
      "A quiet grayscale pixel landscape with a clear zone for the headline. Moving the cursor drops small blocks of saturated colour that live a few seconds and fade, so colour exists only where you have been. On load a virtual cursor draws a figure-8; on phones blocks appear calmly at random and avoid the text.",
    category: "Hover",
    tags: ["pixel", "grid", "canvas", "cursor", "trail", "value-noise", "hero", "colour", "generative", "sprites", "cross-stitch", "variants", "food", "fashion"],
    trigger: "Load + cursor",
    stack: ["Canvas 2D", "Vanilla JS", "CSS"],
    source: { name: "The AI Design Guide", url: "https://www.aidesign.guide/" },
    added: "2026-11-25",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.js", "switcher.js", "switcher.css"],
    variants: [
      { id: "original", label: "Original", concept: "Gray landscape, colour blocks", business: "Design-education platform — weekly guides" },
      { id: "food", label: "Food", concept: "Kraft paper, the cursor drops pixel burgers, fries and soda", business: "Patty Club — smash-burger delivery + weekly club" },
      { id: "fashion", label: "Fashion", concept: "Woven linen, the cursor cross-stitches motifs", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Concept variants (switcher or ?v=): options.sprites swaps the rectangles for pixel-art sprites (burger, fries, soda… / heart, button, needle…), blockShape \"cross\" draws them as cross-stitches; field ramp re-tinted to kraft / linen.",
      "Field: 8px cells, density .5·n(16)+.3·n(6)+.2·n(2.5)+(1−y)·.22 minus an elliptic hole at (.5, 1.1); on when d + .045·sin(1.1t+φ) > .52. Tones from a 4th noise: light/mid/deep/ink.",
      "Blocks: every .1 s at the cursor, 2–5 × 2–5 cells, ±3 cells jitter, 9-colour palette, life 3–8 s with a 1.5 s fade, alpha .9. Autoplay figure-8 for 5 s: sin(.7t)·.35w, sin(1.4t)·.32h.",
      "Phones: a block every .45 s at a random spot that clears the text rects, 1 s fade-in, life 5–8 s; threshold .58 thins the field.",
      "Differs from the original: real dt instead of +0.016 per frame; static cells pre-rendered once, only shimmering edge cells redrawn; pauses off-screen; optional touch painting and fixed seed."
    ]
  },
  {
    id: "hold-orb",
    frame: "viewport",              // full-screen 100vh stage, custom cursor
    title: "Hold Orb",
    summary:
      "A single glowing point on a dark screen. Press and hold (or hold the space bar) and it brightens, then unfolds one dimension at a time: a line, a square, a cube, then a tesseract that spins through the fourth dimension. Let go early and it slips back to the last shape it reached. Two more shape families: simplex (triangle → tetrahedron → 5-cell) and orthoplex (diamond → octahedron → 16-cell).",
    category: "Interaction",
    tags: ["food", "fashion", "webgl2", "particles", "hold", "press-and-hold", "tesseract", "simplex", "orthoplex", "4d", "polytope", "ratchet", "bloom", "cursor", "webaudio", "intro", "variants"],
    trigger: "Press & hold / space bar",
    stack: ["WebGL2", "GLSL", "Vanilla JS", "WebAudio", "CSS"],
    source: { name: "Tesseract (Postminimal)", url: "https://tesseract.postminimal.agency/" },
    added: "2026-11-25",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "switcher.js", "switcher.css", "variants.js"],
    variants: [
      { id: "tesseract", label: "Tesseract", concept: "Hypercube", business: "point → line → square → cube → tesseract" },
      { id: "simplex", label: "Simplex", concept: "5-cell", business: "point → line → triangle → tetrahedron → 5-cell" },
      { id: "orthoplex", label: "Orthoplex", concept: "16-cell", business: "point → line → diamond → octahedron → 16-cell" },
      { id: "food", label: "Food", concept: "Sesame seed → grill line → cheese slice → bun & patty → smash burger", business: "Patty Club — smash-burger delivery + weekly club" },
      { id: "fashion", label: "Fashion", concept: "Needle point → thread → stitched patch → button → shirt", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Food/Fashion variants: new options shapes (custom objects of ≤64 segments tagged by stage), tint, room, chord/bloomChord/drone/wave; setShape(id, copy+look).",
      "Shape variants (draggable switcher, or ?v=simplex / ?v=orthoplex; options.shape / setShape()): the three regular polytope families that exist in every dimension, all built from gl_VertexID. Switching while unfolded folds back to a point first.",
      "Driven by hold time only (drag does nothing in this phase): pull += dt/1.1 while held, 4 dimensions = 4.4 s; on release pull −= 0.3·dt but never below the last latched dimension (a ratchet).",
      "Shown level = latched + smoothstep(pull − latched) through a spring (k 220, c 16) that snaps while holding; fold-back uses k 26, c 9.",
      "65k GPU points placed from gl_VertexID on the 32 tesseract edges; axis e extends by clamp(level − e, 0, 1); 4D → 3D by 1.8/(1.8 − w); brightness ×0.3 → ×1.9 over level 0 → 1.4, which is why the dot seems to grow.",
      "HDR additive sprites exp(−7r²) + mip-chain bloom (0.55) + AgX tone map + vignette + grain. The original then inflates into a Hopf-fibration universe; here it ends on a tesseract spinning through w."
    ]
  },
  {
    id: "ink-logo",
    frame: "viewport",              // sticky hero + looping page need a real viewport
    title: "Ink Logo",
    summary:
      "A logo made of real ink: move the cursor through it and a GPU fluid pushes the ink into swirls, then it pulls itself back into shape. Scrolling floods the screen with ink; at the bottom of the page the logo returns in the opposite colours and the page loops back to the top.",
    category: "Interaction",
    tags: ["webgl2", "fluid", "ink", "logo", "cursor", "sdf", "flood", "loop", "theme-swap", "stable-fluids", "variants", "food", "fashion"],
    trigger: "Cursor + scroll",
    stack: ["WebGL2", "GLSL", "Vanilla JS", "CSS"],
    source: { name: "NEUV", url: "https://neuv.fr/" },
    added: "2026-11-25",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.js", "switcher.js", "switcher.css"],
    variants: [
      { id: "original", label: "Original", concept: "Wordmark in black ink", business: "Creative studio — radical art direction" },
      { id: "food", label: "Food", concept: "A burger made of ketchup; scroll floods the page red", business: "Patty Club — smash-burger delivery + weekly club" },
      { id: "fashion", label: "Fashion", concept: "\"Ss\" monogram in indigo dye on linen", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Concept variants (switcher or ?v=): new logo.colors option { paper, ink, wash, washInverse } (defaults = original) + logo as an SVG path (burger) or serif text (Ss); the flood phrase and loop theme follow the brand.",
      "Ink = logo mask (1024², blurred 16 px) advected by a 128² stable-fluids grid and pulled back to the logo by 1−e^(−2.2·dt); thresholded at .5 with bicubic sampling = crisp liquid edges.",
      "Brush: stretched noisy gaussian, radius 0.04→0.08 of the logo box with speed; force normalised per frame; sim sleeps 4 s after the last push.",
      "Scroll flood from the logo SDF (front 1.3·H·e^1.7 + lobes) — the original's lighter path; its full-screen second fluid sim is not included.",
      "Loop: the bottom 200vh screen shows the opposite theme; at its end themes swap and the page jumps to the identical hero offset."
    ]
  },
  {
    id: "screen-tornado",
    frame: "viewport",              // full-screen WebGL, wheel is captured
    title: "Screen Tornado",
    summary:
      "Curved project screens orbit a figure standing on a glowing red floor in three counter-rotating rings that widen and rise outward. Scrolling or dragging spins the rings against each other into a tornado that eases out; on load the screens burst out from the center.",
    category: "Interaction",
    tags: ["webgl2", "3d", "orbit", "rings", "tornado", "portfolio", "wheel", "drag", "curved-plane", "intro"],
    trigger: "Load + wheel + drag",
    stack: ["WebGL2", "GLSL", "Vanilla JS"],
    source: { name: "Yuusuke", url: "https://www.yuusuke.work/" },
    added: "2026-11-25",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*"],
    notes: [
      "Constants from the original three.js code: 13 panels, 3 rings, radius 4+2l, height 1+2l, ring speed ±(0.6..1.4)·0.1 rad/s + sine sway, panel width 2.4 units 16:9.",
      "Wheel: spinVelocity += deltaY·0.0008; offset += v; v ×= 0.8 per frame; adjacent rings get ±offset = counter-rotation (the tornado).",
      "Panels are bent along their ring (angle = θ + x/R) in the vertex shader; one shared strip mesh, depth-sorted, with an additive halo instead of bloom.",
      "The figure is a transparent Higgsfield cut-out drawn as a y-axis billboard (falls back to a drawn silhouette). The original uses a rigged GLB character + post FX."
    ],
    variants: [
      { id: "original", label: "Original", concept: "Portfolio hero: project screens orbit a figure in counter-turning rings; scrolling spins them into a tornado", business: "Stock Motion — creative developer" },
      { id: "food", label: "Food", concept: "The swirl: pull the lever, whirl soft serve onto a cone, top it and take it", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Give it a twirl: spin a skirt of remnants until the hem shows its mend", business: "Second Seam — circular resale & repair" }
    ]
  },
  {
    id: "scatter-stats",
    frame: "viewport",              // sticky section needs a real viewport in the viewer
    title: "Scatter Stats",
    summary:
      "A big statement whose words start scattered across the screen and converge into the sentence as you scroll; then a sticky stats section where photos show only inside giant digits that roll like an odometer (25 → 42 → 83) while the copy on the left changes line by line.",
    category: "Scroll",
    tags: ["variants", "food", "fashion", "scatter", "words", "seeded-random", "odometer", "counter", "mix-blend", "lighten", "sticky", "line-reveal", "stats"],
    trigger: "Scroll",
    stack: ["Vanilla JS", "CSS"],
    source: { name: "Möbius (Framer template)", url: "https://mobius.framer.website/" },
    added: "2026-11-25",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/team-*.webp", "variants.js", "switcher.js", "switcher.css"],
    variants: [
      { id: "original", label: "Original", concept: "Team photos inside the digits", business: "Studio manifesto + stats" },
      { id: "food", label: "Food", concept: "Gingham, sesame bun and tiny-burger prints inside the digits", business: "Patty Club — smash-burger delivery + weekly club" },
      { id: "fashion", label: "Fashion", concept: "Houndstooth, darned denim and tartan inside the digits", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Concept variants (switcher or ?v=): textures painted on canvas, every pixel clamped to the card colour so lighten keeps the card flat; new --ss-card/--ss-digit* hooks.",
      "Scatter: seed 117, spread 1000 px, rand = frac(sin(n)·1e4); offset·(1−p), p = 0 at top = viewport bottom → 1 at viewport middle. Spread 0 below 1200 px wide (as the original).",
      "Number: white card, black 0–9 strips in clipping windows, photos with mix-blend lighten on top → photo only inside the digits.",
      "Digits roll with a critically damped spring (ω 4.4, ~1.6 s) = Framer spring duration 1.6 bounce 0; photos crossfade 1.6 s.",
      "Original: Framer components (Anton Drukarov's scatter text + variant cycling with appear-effect targets). Here: no library."
    ]
  },
  {
    id: "chip-drop",
    frame: "viewport",              // fixed preloader + 100vh hero need a real viewport in the viewer
    title: "Chip Drop",
    summary:
      "Preloader where big pastel skill chips rain down through the screen while spinning, then the hero reveals and the small chips drop into a box and pile up with real physics. Chips can be grabbed and thrown; they bounce, tumble and settle.",
    category: "Loader",
    tags: ["variants", "food", "fashion", "preloader", "physics", "rigid-body", "drag", "chips", "tags", "gravity", "stagger", "hero"],
    trigger: "Load + drag",
    stack: ["Vanilla JS", "CSS"],
    source: { name: "Steven Atallah", url: "https://stevenatallah.com/" },
    added: "2026-11-25",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*.webp", "variants.js", "variants.css", "switcher.js", "switcher.css"],
    variants: [
      { id: "original", label: "Original", concept: "Studio service chips with clay icons", business: "Personal studio portfolio" },
      { id: "food", label: "Food", concept: "Menu chips (Smash, Fries, Shake…) with SVG icons", business: "Patty Club — smash-burger delivery + weekly club" },
      { id: "fashion", label: "Fashion", concept: "Woven garment labels (Trench, Denim, Mend…)", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Concept variants (switcher or ?v=): chips carry inline SVG icons, --cd-chip-fg per chip; physics untouched; the preloader replays on switch.",
      "Preloader: clone i starts at top −150−80i px, falls innerHeight−top+400 px with rotation r0 → r0+r1, power1.in 1.4 s, stagger 0.08 s (≈1.96 s total). Then words rise 100%→0 (1 s power3.out, stagger 0.1).",
      "Pile starts at 2.35 s: gravity (−15, 2000) px/s², restitution 0.65, air friction 0.03/frame, spawn x = rand·W/2 + w/1.75, y = −50 − rand·100 − 55i, angle ±0.375 rad.",
      "Own ~250-line box engine (SAT + edge clipping, sequential impulses with warm starting, position-pass penetration fix, sleeping) at a fixed 120 Hz step.",
      "The original uses GSAP + Matter.js. Bounces trigger on linear approach speed only so chips rocking on two supports cannot pump energy."
    ]
  },
  {
    id: "iso-studio",
    frame: "viewport",              // sticky section needs a real viewport in the viewer
    title: "Iso Studio",
    summary:
      "Studio hero with melting word swaps, rotating ASCII rays (following scroll speed) and an ASCII trail under the cursor; then a dark sticky section: a paragraph that lights up word by word, numbers that switch one at a time, and isometric wireframe illustrations (boxes, plate stack, panels) that build up when active.",
    category: "Scroll",
    tags: ["variants", "food", "fashion", "ascii", "morph-text", "svg-filter", "isometric", "wireframe", "canvas", "sticky", "word-reveal", "stats"],
    trigger: "Load + scroll + cursor",
    stack: ["Canvas 2D", "SVG filter", "Vanilla JS", "CSS"],
    source: { name: "BREYDAQS", url: "https://www.breydaqs.com/" },
    added: "2026-11-21",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*.webp", "variants.js", "variants.css", "switcher.js", "switcher.css"],
    variants: [
      { id: "original", label: "Original", concept: "Studio boxes, panels and plates", business: "Design studio" },
      { id: "food", label: "Food", concept: "Isometric burger stack, griddle and ticket rail; sesame ASCII", business: "Patty Club — smash-burger delivery + weekly club" },
      { id: "fashion", label: "Fashion", concept: "Garment stack, clothes rail and sewing table; stitch ASCII", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Concept variants (switcher or ?v=): new options ramp, scenes, extras \"line\", b.order; new primitives IsoStudio.cyl / IsoStudio.dome with hidden lines.",
      "Melting word: two crossfading layers with blur(8/t−8 px) & opacity t^0.4 inside an feColorMatrix filter alpha×255−140. Holds 2.4 s, morph 1.1 s, width follows (smoothstep).",
      "Wireframe: isometric projection (x−z)/√2, (−x+2y−z)/√6; hidden lines removed with the painter's algorithm (3 visible faces filled with the background color, back to front).",
      "Pose 0..1 is lerped with damp λ=4; the illustration is rendered only when it changes. The stat number advances one step per ≥1.4 s so the transition can finish.",
      "The original uses three.js (EdgesGeometry 30° + depth-only mesh). Here it is Canvas 2D with no library."
    ]
  },
  {
    id: "press-wheels",
    frame: "viewport",              // full-screen demo (wheel is captured) in the viewer
    title: "Press Wheels",
    summary:
      "A portfolio homepage as a printing press: a project card wheel on the left and a logo plate wheel on the right turn together like gears meeting in the middle. Scroll, drag, or arrow keys turn one notch; hover adds a sheen & light ring; clicking the active card opens it, clicking another item rotates to it.",
    category: "Interaction",
    tags: ["carousel", "wheel", "gear", "snap", "drag", "hover", "click", "portfolio", "css-3d", "text-roll"],
    trigger: "Wheel + drag + hover + click",
    stack: ["CSS 3D", "Vanilla JS"],
    source: { name: "Carter Ogunsola", url: "https://carterogunsola.com/" },
    added: "2026-11-20",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "sides.js", "garments.js", "switcher.js", "switcher.css", "assets/*"],
    notes: [
      "Left: items at (cos θ, sin θ)·R rotated by θ. Right: angle π − θ → same y position → both wheels move up and down together.",
      "9 slots per turn, items beyond ±4 slots fade out; the notched wheel always settles on a detent after 260 ms of calm.",
      "Notched mouse wheel (≥60 px, gap >40 ms) = exactly one item; trackpad = continuous 0.0011 rad/px; drag 0.0034 rad/px + flick.",
      "The original uses WebGL (cloth bent by velocity, embossed chrome plates, depth map). Here it is CSS 3D: skew from velocity, radial sheen, conic-gradient ring, background-clip chrome monogram."
    ],
    variants: [
      { id: "original", label: "Original", concept: "Portfolio as a printing press: project cards and logo plates turn together and meet at the headline", business: "Studio portfolio" },
      { id: "food", label: "Food", concept: "Dip school: sides hang above, sauces ride below. Hold one wheel, turn the other, dip", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "The swap rails: turn yours, the other brings round its match in value, swap the two", business: "Second Seam — circular resale & repair" }
    ]
  },
  {
    id: "card-helix",
    frame: "viewport",              // scroll-driven: vh and sticky need a real viewport in the viewer
    title: "Card Helix",
    summary:
      "Playing cards curved around a cylinder, arranged along a helix and rotating continuously. Cards at the back are tilted, blurred, and dimmed; the helix ends fade out. Can be dragged to rotate.",
    category: "Layout",
    tags: ["webgl2", "3d", "helix", "cards", "carousel", "logos", "blur", "loop", "variants", "food", "fashion"],
    trigger: "Auto + drag",
    stack: ["WebGL2", "GLSL", "Vanilla JS", "CSS"],
    source: { name: "Ebuka Marketing", url: "https://ebuka.marketing/" },
    added: "2026-11-20",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.js", "switcher.js", "switcher.css"],
    variants: [
      { id: "original", label: "Original", concept: "Playing cards", business: "Agency — client logos dealt as a deck" },
      { id: "food", label: "Food", concept: "Kitchen order tickets on a spinning rail", business: "Patty Club — smash-burger delivery + weekly subscription" },
      { id: "fashion", label: "Fashion", concept: "Hang tags that carry each garment's life", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Concept variants (draggable switcher, or ?v=food / ?v=fashion): same helix maths, new card language drawn through options.face / options.backFace — receipts with burgers, hang tags with garments.",
      "Position: angle = −n·2π/9, y = n·80, x = sin·R, z = cos·R, rotY = angle. a = (1−cos)/2 drives the shear (tan 25°), blur, and dimming.",
      "Free blur: mipmap bias in texture() — the card texture has a 64px transparent margin so the blur isn't clipped.",
      "A 64-segment plane is bent onto a cylinder of radius R; the back side uses the back texture (mirrored).",
      "Card faces & backs are drawn on a 2D canvas (no assets); items[].src can hold a logo/image."
    ]
  },
  {
    id: "ink-comic",
    frame: "viewport",              // demo needs a real viewport (sticky) in the viewer
    title: "Ink Comic",
    summary:
      "Engraved-ink comic panels from a single ordinary photo: line hatching, 3-tone shading, pen contours, a dark sky with ink-cloud stains, wind lines, and a close-up panel that jitters like a hand drawing (8 fps) while scroll & cursor stay at 60 fps.",
    category: "Scroll",
    tags: ["webgl", "shader", "ink", "comic", "engraving", "boil", "illustration", "scroll"],
    trigger: "Load + scroll + cursor",
    stack: ["WebGL1", "GLSL", "Vanilla JS", "CSS"],
    source: { name: "Santioni Spirits (lightweight 2D version)", url: "https://santionispirits.com/" },
    added: "2026-11-19",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "sauce.js", "note.js", "switcher.js", "switcher.css", "assets/*"],
    notes: [
      "The original is real-time 3D (rigged model + hatching shader). Here it is 2D: a single full-screen fragment shader engraves a transparent PNG/WebP photo.",
      "The hand-drawn feel = time quantized to floor(t*8)/8 for lines/edges, floor(t*24)/24 for clouds.",
      "The close-up panel = a crop of the same photo; the crop ratio must equal the panel ratio (default 0.55).",
      "The cloaked wanderer figure is generated with Higgsfield (GPT Image 2.6, transparent, 1 credit). Dark photos are normalized first via the levels option."
    ],
    variants: [
      { id: "original", label: "Original", concept: "Comic page: a wanderer engraved from one photo, panels and a typed caption arrive on scroll", business: "Wanderer — spirits story" },
      { id: "food", label: "Food", concept: "Hot sauce: a heat slider sets the engraving on fire, then its label is pressed on", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Old clothes on the counter engrave a credit note; light it, sign it, cut it out", business: "Second Seam — buy, mend, resell" }
    ]
  },
  {
    id: "zoom-field",
    frame: "viewport",              // demo needs a real viewport (full screen) in the viewer
    title: "Zoom Field",
    summary:
      "A 3D project field with no page scroll: tiles arranged in a spiral from the center in a masonry column layout. Scroll/pinch to zoom in and out, drag to pan with a bounce at the edges, hover shows the project label. Tiles chase their positions with a soft lerp so it feels fluid.",
    category: "Interaction",
    tags: ["zoom", "pan", "drag", "3d", "perspective", "gallery", "portfolio", "intro", "variants", "food", "fashion"],
    trigger: "Wheel + drag + hover",
    stack: ["CSS 3D", "Vanilla JS"],
    source: { name: "Powerhouse Company", url: "https://www.powerhouse-company.com/" },
    added: "2026-11-19",
    status: "ready",
    variants: [
      { id: "original", label: "Original", concept: "Architecture portfolio: 40 project photos spiral out from the centre in 3D; zoom, pan, click a project", business: "Architecture studio" },
      { id: "food", label: "Food", concept: "Order from the wall: the plane is the whole menu drawn in code; click a card and it lands in your bag, a bag bar counts up to checkout", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "The archive by colour: 40 garments sorted by hue spiral out like a colour wheel; zoom is a loupe from palette to garment to hang tag", business: "Second Seam — circular resale & repair" }
    ],
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/p*.webp"],
    notes: [
      "The original uses three.js (PerspectiveCamera fov 35, z 13). Here it is CSS 3D: perspective = (H/2)/tan(17.5°), 1 unit = perspective/13 px.",
      "Zoom = the plane moves toward the camera (z −10…+5, 0.02 per deltaY). Drag = 1/64 unit per px. Tile lerp 0.05 (z 0.085), some lag by 1 frame.",
      "Intro: tiles fly in from z −32 with a random delay, gray while opacity < 0.3; camera moves back→forward 20→13 over 9.5 s.",
      "Placeholder photos reuse library photos (akaru, c2, outfit, arunika).",
      "Variants: new options render(item, el, i) and onZoom(z); Food draws menu cards and adds to a bag on click, Fashion switches swatch / garment / hang tag by zoom level."
    ]
  },
  {
    id: "c2-lenses",
    frame: "viewport",              // demo needs a real viewport (sticky / 100vh) in the viewer
    title: "C2 Lenses",
    summary:
      "Fixed gradient background + 26 circles forming a \"C2\" logo blended with difference, zooming out across the hero and dodging the cursor. Hero letters roll upward, a 3D word carousel, then a big masked headline: dark text with mix-blend lighten becomes a window onto the background.",
    category: "Scroll",
    tags: ["variants", "food", "fashion", "scroll", "mix-blend", "canvas", "cursor", "3d", "text-mask", "parallax", "intro"],
    trigger: "Load + scroll + cursor",
    stack: ["Canvas 2D", "Vanilla JS", "CSS"],
    source: { name: "C2 Montréal (Koki-Kiko)", url: "https://c2mtl.koki-kiko.com/" },
    added: "2026-11-19",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*.webp", "variants.js", "variants.css", "switcher.js", "switcher.css"],
    variants: [
      { id: "original", label: "Original", concept: "Gradient lenses forming C2", business: "Festival / conference" },
      { id: "food", label: "Food", concept: "Sesame buns and patties forming PC on ketchup & mustard", business: "Patty Club — smash-burger delivery + weekly club" },
      { id: "fashion", label: "Fashion", concept: "Buttons and thread spools forming SS on indigo & terracotta", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Concept variants (switcher or ?v=): new options logo (positions), drawShape, composite; shape colours kept ≤ the card colour per channel so lighten never leaks.",
      "The masked headline effect is CSS only: a light section with dark text + mix-blend-mode: lighten over a fixed background.",
      "The original uses three.js (instanced cylinders + gradient shader). Here it is Canvas 2D: gradient circles, 'lighter' composite, a difference canvas over the background.",
      "The 26 circle positions, colors, camera zoom 2→1 and carousel timeline (15/25/34.5 in, 23.5/32/40 out) are copied from the original code.",
      ".c2 must not have transform/opacity/isolation so the blend can see the fixed background.",
      "2 photos (CTA & video slot) are generated with Higgsfield (GPT Image 2.6)."
    ]
  },
  {
    id: "akaru-projects",
    frame: "viewport",              // demo needs a real viewport (sticky / 100vh) in the viewer
    title: "Akaru Projects Scroll",
    summary:
      "Half-screen hero + 3 colored project panels peeking in from the right. Scroll shifts everything left like an accordion, photos grow up the panel, then the last panel shrinks into the left column of the project list and the \"Projects\" title appears on the right.",
    category: "Scroll",
    tags: ["scroll", "horizontal", "sticky", "accordion", "parallax", "portfolio", "hero"],
    trigger: "Scroll",
    stack: ["Vanilla JS", "CSS"],
    source: { name: "Akaru", url: "https://www.akaru.fr/" },
    added: "2026-11-19",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "haberdashery.js", "switcher.js", "switcher.css", "assets/*"],
    notes: [
      "A single 14-unit timeline (1 unit = 1 screen height of scroll), copied from the original GSAP and run manually.",
      "Panels 2 & 3 start offset by -31vw / -87vw and then catch up; each panel's photo starts small (0.6 / 0.4 / 0.2) and drops.",
      "Phase 2: the last panel + list are scaled 0.5 from the top-left corner → become the left column that scrolls with photo parallax.",
      "Below 900px it becomes a static stacked layout.",
      "Photos are generated with Higgsfield (GPT Image 2.6)."
    ],
    variants: [
      { id: "original", label: "Original", concept: "Three project panels slide in like an accordion and shrink into the list", business: "Stock Motion — studio portfolio" },
      { id: "food", label: "Food", concept: "The counter opens up as you push your tray along it; the till prints what you took", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Scroll runs three drawers out of a chest; what you take is laid out as a mending kit", business: "Second Seam — buy, mend, resell" }
    ]
  },
  {
    id: "orbit-words",
    frame: "viewport",              // demo needs a real viewport (sticky / 100vh) in the viewer
    title: "Orbit Words",
    summary:
      "Sticky section: words appear one by one over a central object, then rotate clockwise around it following scroll, pausing briefly at each point.",
    category: "Scroll",
    tags: ["variants", "food", "fashion", "scroll", "sticky", "orbit", "text", "polar", "smoothing"],
    trigger: "Scroll",
    stack: ["Vanilla JS", "CSS"],
    source: { name: "Switchblade", url: "https://switchblade-awwwards.vercel.app/" },
    added: "2026-11-19",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/star.webp", "variants.js", "variants.css", "switcher.js", "switcher.css"],
    variants: [
      { id: "original", label: "Original", concept: "Chrome star, brand values orbiting", business: "Premium brand values" },
      { id: "food", label: "Food", concept: "Glossy SVG burger, menu words orbiting", business: "Patty Club — smash-burger delivery + weekly club" },
      { id: "fashion", label: "Fashion", concept: "Thread spool & needle, repair words orbiting", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Concept variants (switcher or ?v=): the centrepiece slot takes inline SVG; words come from options; dot style via --ow-dot.",
      "Positions are computed in polar coordinates (radius + angle) between 4 anchors, so the path is curved, not a straight line.",
      "Scroll progress is lerped at 0.045/frame then stepped with smoothstep: words rest briefly at each anchor.",
      "The original object is 3D WebGL; here it is a transparent chrome star render (Higgsfield, GPT Image 2.6). The contents of .ow__object can be freely replaced."
    ]
  },
  {
    id: "drift-footer",
    frame: "viewport",              // demo needs a real viewport (sticky / 100vh) in the viewer
    title: "Drift Footer",
    summary:
      "A line-art footer: the line illustration drifts horizontally following scroll until it lands in place, the divider line grows from the left, text appears in sequence.",
    category: "Scroll",
    tags: ["scroll", "scrub", "parallax", "footer", "line-art", "reveal", "variants", "food", "fashion"],
    trigger: "Scroll",
    stack: ["Vanilla JS", "CSS"],
    source: { name: "Floema", url: "https://floema.com/en" },
    added: "2026-11-19",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.css", "switcher.js", "switcher.css", "assets/*.svg", "assets/food/*.svg", "assets/fashion/*.svg"],
    variants: [
      { id: "original", label: "Original", concept: "Outdoor furniture line art", business: "Furniture brand — studio, workshop, showroom" },
      { id: "food", label: "Food", concept: "Diner counter, OPEN sign, giant burger, fries", business: "Patty Club — smash-burger bar + weekly delivery club" },
      { id: "fashion", label: "Fashion", concept: "Cutting table, dress form, valet stand, tote", business: "Second Seam — circular fashion: resale, repair, sell-back" }
    ],
    notes: [
      "Concept variants (draggable switcher, or ?v=food / ?v=fashion): every illustration is swapped one-for-one by role (table → counter / cutting table, lamp → OPEN sign / dress form, chair → burger / valet, bin → fries / tote) with the same drift ranges.",
      "Generic via attributes: data-fd-drift=\"from,to\", data-fd-range, data-fd-line, data-fd-reveal.",
      "The % unit in drift = the element's own width (like x: \"100%\" in GSAP).",
      "The illustration was redrawn from scratch (not a Floema asset)."
    ]
  },
  {
    id: "outfit-loader",
    frame: "viewport",              // demo needs a real viewport (sticky / 100vh) in the viewer
    title: "Outfit Preloader",
    summary:
      "Full-screen preloader: photos are thrown onto a stack with random rotation, wordmark letters rise from a mask, a counter runs 000 → 100. At the end everything exits and the overlay is revealed upward via clip-path.",
    category: "Loader",
    tags: ["preloader", "counter", "stagger", "clip-path", "intro", "fashion"],
    trigger: "Load",
    stack: ["Vanilla JS", "CSS"],
    source: { name: "OUTFIT® by ++hellohello", url: "https://outfit.hellohello.is/" },
    added: "2026-11-19",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*.webp"],
    notes: [
      "The timeline is copied from the original GSAP (durations, stagger, power3/circ/expo easing) and run with a small tween engine without GSAP.",
      "The original wordmark is a per-letter SVG; here it is replaced with per-letter text (word & mark options) with mix-blend-mode: difference.",
      "6 editorial 3:4 lookbook photos are generated with Higgsfield (GPT Image 2.6). Without the images option, the cards become plain color blocks.",
      "Use the .ol--fixed class + onComplete to unlock page scroll when the overlay starts to be revealed.",
      "The step runner is exported for the variants: OutfitLoader.run(steps, done, instant), letters(box, text), EASE, rand, lerp, shuffle."
    ],
    variants: [
      { id: "original", label: "Original", concept: "Preloader: looks thrown on one pile, 000 → 100, then a wipe up", business: "OUTFIT® — fashion studio site" },
      { id: "food", label: "Food", concept: "Deal me dinner: five menu cards, one big word that calls the hand", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Weigh-in: throw old clothes on a scale that dips and counts grams", business: "Second Seam — circular resale & repair" }
    ]
  },
  {
    id: "particle-hero",
    title: "Particle Relief Hero",
    summary:
      "A single relief image is sampled into ~90 thousand WebGL particles that form out of a random storm behind the wordmark. Hover sweeps a brush trail that polishes the gold particles into a bright shine, then fades on its own.",
    category: "Hover",
    tags: ["variants", "food", "fashion", "webgl", "particles", "hero", "hover", "cursor-trail", "intro"],
    trigger: "Load + hover",
    stack: ["WebGL1", "GLSL", "Vanilla JS", "CSS"],
    source: { name: "Tigris (Loro Labs)", url: "https://tigris.lorolabs.ai/" },
    added: "2026-11-17",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/relief.webp", "variants.js", "switcher.js", "switcher.css"],
    variants: [
      { id: "original", label: "Original", concept: "Gold relief turned into particles", business: "Premium brand hero" },
      { id: "food", label: "Food", concept: "A smash burger in particles, ketchup as the red accent", business: "Patty Club — smash-burger delivery + weekly club" },
      { id: "fashion", label: "Fashion", concept: "A trench coat in particles, mending thread as the accent", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Concept variants (switcher or ?v=): new `source` option takes a code-drawn canvas instead of an image (bright relief on black, pure #ff0000 = accent).",
      "Needs only 1 image: a bright subject on pure black. Pure red areas automatically become the accent color.",
      "Hover doesn't move the particles; it changes color + shine through a decaying 192×128 trail texture.",
      "Must be served over http (not file://) because the image is read with getImageData. If that fails, a static image is shown as a fallback.",
      "Assets are generated with Higgsfield (GPT Image 2.6)."
    ]
  },
  {
    id: "product-swap",                 // must match the folder name
    title: "Product Swap Conveyor",
    summary:
      "Product cards flow along a wave path behind the model. A card passing the focus point (or one that is clicked) swaps what the model is wearing via crossfade.",
    category: "Interaction",            // Interaction | Scroll | Hover | Loader | Text | Transition | Layout
    tags: ["marquee", "crossfade", "click", "e-commerce", "hero", "variants", "food", "fashion"],
    trigger: "Auto + click",
    stack: ["Vanilla JS", "CSS"],
    source: { name: "Switchblade", url: "https://switchblade-awwwards.vercel.app/" },
    added: "2026-11-17",
    status: "ready",                    // ready | wip
    variants: [
      { id: "original", label: "Original", concept: "Pick a piece, see it worn: accessories ride a wave behind the model, the one at the focus point is what she wears", business: "Accessories shop" },
      { id: "food", label: "Food", concept: "Combo belt: three belts (main, side, sip) run through one tray in alternating directions; keep one from each and the combo is priced and ordered", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Dye line: swatches pegged on a sagging clothesline soak your faded shirt in each colour as they pass; peg one to book the over-dye", business: "Second Seam — circular resale & repair" }
    ],
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/model/*.webp", "assets/products/*.webp"],
    notes: [
      "Each product needs 2 images: a product cutout (card) and a photo of the model wearing that product, with identical framing.",
      "All model photos must share the same ratio & position so the crossfade doesn't appear to shift.",
      "Assets are generated with Higgsfield (GPT Image 2.6, transparent background).",
      "Variants: new options autoLabel and onLock (fires on every lock/release); a negative speed runs a belt the other way. Variant pictures are drawn on canvas (toDataURL), no new assets."
    ]
  }
];
