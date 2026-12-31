/*
 * Stock Motion — registry
 * One entry = one folder in /motions/<id>/.
 * This is the only file you need to edit when adding a new motion.
 * Deliberately a .js file (not .json) so the site still works when opened directly from file://
 */
window.STOCK_MOTIONS = [
  {
    id: "shears",
    title: "Shears",
    summary: "A line runs across the page, swells into a strip of cloth and is cut into a name while a counter counts the cuts. Sections swing in crooked, like pattern sheets put on a table, and at the end the name is sewn up again.",
    category: "Scroll",
    tags: ["loader", "logo", "typography", "letters", "cut", "counter", "tilt", "sections", "pattern", "tailor"],
    trigger: "Load + scroll",
    stack: ["Vanilla JS", "SVG"],
    source: { name: "The Line", url: "https://www.thelinestudio.com/" },
    added: "2026-12-30",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "Line .95 s (expo.out), cloth .38 s, 26 cuts in .9 s from left to right with 16% disorder.",
      "Sheets: 11° in, over .88 of a screen (cubic.out); 7° out during the last .9; hinge and direction alternate.",
      "Letter block 74 × 100, stem 26, uncut middle 42 to 58; letters stretch 1.2 × on wide and 2.5 × on narrow screens."
    ]
  },
  {
    id: "lamplighter",
    title: "Lamplighter",
    summary: "One window in a dark street is lit. Sparks pour out of it, circle the houses, behind the roofs and back in front, and switch the windows on one by one. Point at a house and its sign goes up in two beams.",
    category: "Loader",
    tags: ["loader", "sparks", "particles", "night", "city", "windows", "light", "webgl", "photo", "beams"],
    trigger: "Load + hover + click",
    stack: ["WebGL2", "Vanilla JS"],
    source: { name: "Vértigo Marketing", url: "https://vertigomkt.com/" },
    added: "2026-12-30",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "3,400 sparks (1,700 on phones), 2.6 s of pouring, 3.1 s each in the air; one spiral of 8.2 rad, tilted to .27.",
      "Unlit street = blue channel · .8 + min(r, g) · .25, tinted (.06, .105, .26); lamp light hardly shows in blue.",
      "Window glow falls off as exp(−d / .62 size) + a wide .13 tail; shop windows also light the wet road below them.",
      "Hop to a chosen house 1.15 s; other houses drop to 13%."
    ]
  },
  {
    id: "wind-cloth",
    title: "Wind Cloth",
    summary: "Pieces of real cloth blow across a mountain valley as you scroll, each with a line of type printed on it, and end up side by side on the washing line. Scrolling is the wind.",
    category: "Scroll",
    tags: ["cloth", "wind", "fabric", "webgl", "typography", "simulation", "landscape", "waves", "laundry", "3d"],
    trigger: "Scroll",
    stack: ["WebGL2", "Vanilla JS"],
    source: { name: "Lettra", url: "https://lettra.dev/" },
    added: "2026-12-29",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "73 × 57 points, four waves; surface direction from two neighbouring points in the vertex shader.",
      "Waves .15 high at rest, + .13 in flight, + .1 · gust; scroll speed feeds the gust (rises 5 /s, falls 1.4 /s).",
      "One stage height per cloth, 42% of it at rest, 1.7 for the washing line."
    ]
  },
  {
    id: "tape-seam",
    title: "Tape Seam",
    summary: "Two sections held together by a wavy strip of tape with running type on it. The page opens with rings of colour that grow out of the floor, and posters drop flat against a paper wall.",
    category: "Scroll",
    tags: ["tape", "wave", "marquee", "text path", "divider", "loader", "rings", "poster", "paper", "letters"],
    trigger: "Load + scroll",
    stack: ["Vanilla JS", "SVG"],
    source: { name: "Sweet Tape", url: "https://sweet-tape.com/" },
    added: "2026-12-29",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "Seam: y = A · sin(kx + φ) as 24 cubic pieces; tape 13.5% of the page width, wave 8.5%.",
      "Type runs .55 page widths per screen of scroll + 26 px/s; the wave moves at its own speed.",
      "Opening: name .62 s, six rings .9 s each, 75 ms apart; the page is the last ring."
    ]
  },
  {
    id: "photo-swarm",
    title: "Photo Swarm",
    summary: "Loose photos drift past, swing in one after another to form a ring around a question, and scatter again. One stays, fills the screen and answers with a number.",
    category: "Scroll",
    tags: ["photos", "ring", "scatter", "question", "survey", "statistics", "parallax", "fullscreen", "story", "circle"],
    trigger: "Scroll",
    stack: ["Vanilla JS", "CSS transforms", "SVG"],
    source: { name: "Opportunity, Walton Family Foundation", url: "https://opportunity.waltonfamilyfoundation.org/" },
    added: "2026-12-29",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "Three places per piece: drift (seed, speed by depth), ring (angle), gone (ring × 2.5).",
      "Curve: quadratic, control point 1.15 rad behind on a 1.75× ring; pieces start .62 of the gather length apart in all.",
      "Scroll 1.3 drift + 1.3 gather + .75 rest + 1.1 grow + 1 number, in stage heights."
    ]
  },
  {
    id: "foil-deck",
    title: "Foil Deck",
    summary: "A small deck of dark cards whose lines are printed in holographic foil. Tilt them and the colours run; draw one and the top card swings round to the back.",
    category: "Interaction",
    tags: ["cards", "foil", "holographic", "webgl", "tilt", "deck", "tarot", "shader", "flip", "random"],
    trigger: "Load + cursor + click",
    stack: ["WebGL2", "Vanilla JS"],
    source: { name: "Playback 2026", url: "https://playback.design/2026" },
    added: "2026-12-29",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "Foil mask: red = foil here, green / red = phase, so every line catches the light at its own moment.",
      "Hue = place · 1.15 + tilt · (1.9, 1.5) + phase; rainbow mixed 62% into warm white; band brightness ^2.2.",
      "Rise .085 s apart, flip after 1.05 s, one draw 1.15 s; pointer tilt up to .3 rad."
    ]
  },
  {
    id: "pixel-seam",
    title: "Pixel Seam",
    summary: "Sections do not end in a line, they fall apart into square cells that keep changing while the seam crosses the screen. The same cells build the first photo and eat the coloured bars off the list.",
    category: "Scroll",
    tags: ["pixels", "section", "transition", "mosaic", "halftone", "typography", "counter", "bars", "grid", "divider"],
    trigger: "Load + scroll",
    stack: ["Vanilla JS", "Canvas 2D"],
    source: { name: "Niice", url: "https://niice.nl/" },
    added: "2026-12-29",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "One grid for all: 48 cells across, 18 on phones; seams 4 rows high.",
      "A cell is on when its fixed random number < 1.12 − 1.2 · row/rows + .75 · (progress − .5); 30% of cells redraw their number.",
      "Type: block grows in 9 steps, words appear, block leaves in 9 steps, .78 s, 95 ms per line."
    ]
  },
  {
    id: "wave-wall",
    title: "Wave Wall",
    summary: "Pictures on one endless strip run past in a dark room and bend in a slow wave, lit by a single lamp. Wheel, drag, arrow keys or click to bring one into the light.",
    category: "Interaction",
    tags: ["gallery", "wave", "webgl", "3d", "carousel", "dark", "spotlight", "reflection", "grid", "loop"],
    trigger: "Load + wheel + drag",
    stack: ["WebGL2", "Vanilla JS"],
    source: { name: "Jesper Landberg", url: "https://jesperlandberg.com/" },
    added: "2026-12-29",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "z = .3 · cos(1.55 x + φ) + .1 · sin(.78 x): the wave stands in the room, pictures travel through it; speed adds up to .16.",
      "Lamp: exp(−|1.02 x|^2.6), less where the surface turns away.",
      "Follow rate 6 /s, snap .22 s after the last wheel event, drift .07 pictures per second until touched."
    ]
  },
  {
    id: "pocket-drop",
    title: "Pocket Drop",
    summary: "Small pictures sit inside a sentence. Scroll and they fall out of it, tumble down the page and land in a tray, where they are counted and weighed.",
    category: "Scroll",
    tags: ["sentence", "icons", "tiles", "fall", "tumble", "tray", "typography", "packing", "counter", "inline"],
    trigger: "Load + scroll",
    stack: ["Vanilla JS", "CSS transforms"],
    source: { name: "Butter", url: "https://www.butter.video/" },
    added: "2026-12-29",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "Tile path: line from seat to slot + sideways swing sin(πt) · .1 W, up to 26° + 15° of tumble, last 16% is a squash bounce.",
      "Fall .62 stage heights, .05 later per tile; the last one lands when the tray is in the middle of the screen."
    ]
  },
  {
    id: "word-halo",
    title: "Word Halo",
    summary: "Words travel round a product like a ring round a planet, pale and mirrored behind it, sharp in front. Ours are noises, and each one is turned down while you watch.",
    category: "Scroll",
    tags: ["typography", "orbit", "ring", "3d", "product", "headphones", "shadow", "counter", "light", "letters"],
    trigger: "Scroll",
    stack: ["Vanilla JS", "CSS 3D"],
    source: { name: "Chawan", url: "https://chawanset.com/" },
    added: "2026-12-29",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "Each letter: rotateY(angle) translateZ(R); type size is solved so that all words close the circle.",
      "R = min(.36 W, .78 H); ring leans 5°. Scroll .85 stage heights per word, half of it at rest.",
      "Two copies of the ring, split at cos(angle) = 0: one under the photo, one over it."
    ]
  },
  {
    id: "slat-flip",
    title: "Slat Flip",
    summary: "The page turns over like a shutter: thin lines, then slats that widen until the next scene has closed over the last. Pictures and type break into strips on the way.",
    category: "Scroll",
    tags: ["shutter", "slats", "blinds", "transition", "loader", "typography", "hotel", "clip-path", "strips", "fullscreen"],
    trigger: "Load + scroll",
    stack: ["Vanilla JS", "CSS clip-path"],
    source: { name: "Siena Film Foundation", url: "https://siena.film/" },
    added: "2026-12-29",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "Slats 66 px wide (8 to 34 of them), one clip-path polygon per scene.",
      "Opening 1.05 s, easeInOutCubic; then 1.15 stage heights per scene, 34% of it at rest.",
      "The picture slides 1.5 slats behind the slats; slats hang left, right or in the middle by turns."
    ]
  },
  {
    id: "disc-rail",
    title: "Disc Rail",
    summary: "Printed discs travel past on a slanted rail, turning as they go. Stop at one and its facts roll in, and a pen draws two quick loops around it.",
    category: "Scroll",
    tags: ["disc", "music", "carousel", "3d", "rail", "scribble", "pen", "counter", "loader", "label"],
    trigger: "Load + scroll",
    stack: ["Vanilla JS", "CSS 3D", "SVG"],
    source: { name: "A24 — Films, by Ravi Klaassens", url: "https://a24.raviklaassens.com/" },
    added: "2026-12-29",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "Disc u sits at u · (dx, dy, dz); one tilt for all, 46° about the diagonal; 95° of spin per place.",
      "Dwell: 40% of each disc's scroll stands still, smoothstep between, so nothing has to snap.",
      "Pen: 1.72 + .62 laps of a noisy ellipse, drawn in 1.15 s, taken back in .28 s.",
      "Intro: edge-on to tilted in 1.1 s (expo.out), counter to 100 in 1.65 s."
    ]
  },
  {
    id: "tile-bloom",
    title: "Tile Bloom",
    summary: "A loader whose guide lines become the page: the square stretches into a wide frame, the panel lifts, and tiles of real cloth bloom from the middle outwards. The round one, a button, later drops out, rolls down the page and lands as the letter o.",
    category: "Loader",
    tags: ["loader", "mosaic", "tiles", "grid", "counter", "shapes", "textile", "button", "letter", "reveal"],
    trigger: "Load + scroll",
    stack: ["Vanilla JS", "CSS masks"],
    source: { name: "Loopsii", url: "https://loopsii.com/" },
    added: "2026-12-28",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "Count 1.5 s, square stretches in .95 s, panel lifts in .85 s, tiles .75 s each, delay = distance from the centre × 52 ms.",
      "One rectangle drives lines, corner dots, labels and the mosaic's clip, all the way to the full page width on scroll.",
      "Rows drift −.34, .26, −.18 px per scrolled px.",
      "Opened halfway down the page: the loader is skipped."
    ]
  },
  {
    id: "spin-wheels",
    title: "Spin Wheels",
    summary: "Two wheels and one button. Each wheel throws three to five turns past a clicking flap and stops on something new, and where they meet is your lunch, with its price. Every wheel can also be turned by hand.",
    category: "Interaction",
    tags: ["wheel", "spin", "random", "picker", "food", "drag", "inertia", "game", "button", "order"],
    trigger: "Click + drag",
    stack: ["Vanilla JS", "CSS transforms"],
    source: { name: "Fine Acts", url: "https://fineacts.co/" },
    added: "2026-12-28",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "Spin: 3–5 full turns + a random other item, 2–2.5 s, power4.out, never the same item twice in a row.",
      "Item i is chosen when angle = −i · 360/n; the link is updated after both wheels stop.",
      "Flap: every passing peg adds 24°, decays with e^(−13·dt).",
      "Phone: the wheels stack and meet at 6 and 12 o'clock."
    ]
  },
  {
    id: "stair-wipe",
    title: "Stair Wipe",
    summary: "Bars of colour as wide as each line of type climb in like stairs and turn into a giant headline. The same stairs change the pictures behind the project list and blow one of them up to the full screen.",
    category: "Scroll",
    tags: ["typography", "wipe", "stairs", "reveal", "slideshow", "clip-path", "headline", "film", "list", "sticky"],
    trigger: "Load + hover + scroll",
    stack: ["Vanilla JS", "CSS clip-path"],
    source: { name: "PSP Production", url: "https://productionportugal.com/" },
    added: "2026-12-28",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "Fill scaleX 0 → 1 from the right, .46 s, cubic-bezier(.76,0,.24,1); reveal 1 → 0 to the left, .4 s, cubic-bezier(.16,1,.3,1); next line .065 s later.",
      "wipe(line, t) takes any clock: the list runs on time, the headline on scroll.",
      "Picture change: polygon of five bands, each .065 s later, .62 s.",
      "Leaving: every line has its own speed, 1.5 minus .13 per line."
    ]
  },
  {
    id: "cell-split",
    title: "Cell Split",
    summary: "A rounded diamond rises and opens into a warm liquid. One glass bubble divides into two, light and dark, smaller ones drift in, and the camera falls through one of them to the product, framed in glass.",
    category: "Scroll",
    tags: ["glass", "bubbles", "cells", "shader", "diamond", "transition", "product", "coffee", "liquid", "sticky"],
    trigger: "Scroll",
    stack: ["WebGL2", "Vanilla JS"],
    source: { name: "Polpharma Biologics", url: "https://www.polpharmabiologics.com/" },
    added: "2026-12-28",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "score(t) returns the whole choreography: gate, bubbles [x, y, radius, tint], camera, product, frame.",
      "Glass = the background sampled upside down towards the rim, tinted, plus two rim lights.",
      "5.2 stage heights: diamond 6–24%, split 25–64%, bubbles from 50%, dive 68–84%, product by 93%.",
      "The original is a rendered film; this is one shader that follows every pixel of scroll."
    ]
  },
  {
    id: "tube-fan",
    title: "Tube Fan",
    summary: "Film posters in plastic sleeves, held like a hand of cards inside an old television. The middle one is lit, its neighbours lean away in the dark. Drag, wheel or arrows deal the next one, and the picture tears for a moment as the channel changes.",
    category: "Interaction",
    tags: ["crt", "television", "posters", "fan", "carousel", "shader", "scanlines", "film", "drag", "retro"],
    trigger: "Auto + drag + wheel + keys",
    stack: ["WebGL2", "Canvas 2D", "Vanilla JS"],
    source: { name: "Arc Marumo", url: "https://www.arcmarumo.com/" },
    added: "2026-12-28",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "Cards turn round one pivot 1.86 stage heights below: angle = offset × .238 rad.",
      "Pass 1 draws the fan to a texture; pass 2 bends it over curved glass, adds scan lines, shadow mask, glow, noise and a window reflection.",
      "Corner text is in the first texture, so it bends too. Switch-on: a bright line opens into the picture in 1.25 s.",
      "Plastic = noise-bent light streaks that move with the card's angle."
    ]
  },
  {
    id: "glyph-slabs",
    title: "Glyph Slabs",
    summary: "A small stencil wordmark fills up like a loading bar, tumbles towards you, and its letters become walls as wide as the screen. You scroll past them one by one, and a photo of a house shows through every opening.",
    category: "Scroll",
    tags: ["typography", "logo", "stencil", "loader", "architecture", "mask", "letters", "photo", "sticky"],
    trigger: "Load + scroll",
    stack: ["Canvas 2D", "Vanilla JS"],
    source: { name: "CRL, Creative Reference Library", url: "https://crl-2026.webflow.io/" },
    added: "2026-12-28",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "Each letter has two places: in the row (.12 stage heights) and in the stack (quarter turn, stretched to the stage).",
      "Fill 1500 ms, gather 1 s, stack 1.5 s, both expo.inOut, letters 50 ms apart.",
      "1.25 stage heights of scroll per letter; photos are drawn behind the letter path on the same canvas."
    ]
  },
  {
    id: "globe-floor",
    title: "Globe Floor",
    summary: "A small wire globe turns in the dark, then grows until its top is the floor of the page, with sets of photos lying on it. Drag, wheel or arrow keys roll it in any direction, without an end.",
    category: "Interaction",
    tags: ["globe", "sphere", "grid", "gallery", "infinite", "drag", "inertia", "shader", "wireframe", "images"],
    trigger: "Load + drag + wheel",
    stack: ["WebGL2", "Vanilla JS"],
    source: { name: "Griflan Labs", url: "https://labs.griflan.com/" },
    added: "2026-12-28",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "Orthographic ball in one fragment shader: z = √(1−x²−y²), tipped back .24 → .63 rad, cell .108 × .088 rad.",
      "Radius .115 → about 1.02 stage widths: hold 900 ms, grow 2300 ms.",
      "Pictures sit in 3 × 2 sets inside 4 × 4 cells; lines, pictures and picking read the same cell address.",
      "Dragging keeps the grabbed cell under the pointer, then inertia."
    ]
  },
  {
    id: "deck-forms",
    title: "Deck Forms",
    summary: "Forty soft cards that keep changing shape: a ribbon rolls up into a standing ring, scrolling deals it out into a leaning wall, then twelve cards peel off into a small carousel that a list of months turns.",
    category: "Scroll",
    tags: ["cards", "3d", "ring", "wall", "carousel", "webgl", "bend", "morph", "gallery", "prints"],
    trigger: "Load + scroll + click",
    stack: ["WebGL2", "Vanilla JS"],
    source: { name: "Premotio", url: "https://premotio.com/" },
    added: "2026-12-28",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "A form is a function card → pose; changing form blends two poses (lerp + slerp) on staggered clocks with a lift mid-flight.",
      "Wall between 10% and 40% of the scroll, carousel between 60% and 86%; 4.6 stage heights in all.",
      "Soft haze towards the edges with a small offset per colour channel; faces are composed on a canvas from photo + type.",
      "No WebGL2: the same poses drawn flat on a 2D canvas through each card's turned axes."
    ]
  },
  {
    id: "sign-field",
    title: "Sign Field",
    summary: "A full screen of two signs that keeps changing its mind. The pointer flips the cells around it, a click sends a wave through them, three moods sweep across, and scrolling zooms in until every cell opens onto a photo.",
    category: "Interaction",
    tags: ["grid", "noise", "typography", "glyphs", "ripple", "cursor", "binary", "festival", "zoom", "canvas", "loader"],
    trigger: "Load + cursor + click + scroll",
    stack: ["Canvas 2D", "Vanilla JS"],
    source: { name: "booleanSequence", url: "https://booleansequence.niceunderground.xyz/" },
    added: "2026-12-28",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*"],
    notes: [
      "3D noise per cell, above .5 = first sign on a filled tile; scale .0065 / .016 / .0024 per mode; cell 22, 28 or 32 px.",
      "Flips add up: lens 3.6 cells, click wave .9 px/ms for 2200 ms (six at most), mode sweep 1150 ms.",
      "Intro: 150× zoom to 1× in 1.8 s (expo.out) after a counter that runs to 72 in 1.1 s and to 100 in .7 s.",
      "Only cells whose state changed are drawn. The photo at the end is our addition."
    ]
  },
  {
    id: "type-tunnel",
    title: "Type Tunnel",
    summary: "A spiral of type like the inside of a tunnel. Scroll, or hold and let go, and you fall through it: a hole opens at the far end and becomes the next section, where a timesheet prints row by row while a counter climbs.",
    category: "Scroll",
    tags: ["typography", "tunnel", "spiral", "shader", "zoom", "portal", "hold", "counter", "receipt", "saas"],
    trigger: "Scroll, press and hold",
    stack: ["WebGL2", "Vanilla JS"],
    source: { name: "Content Architecture", url: "https://www.contentarchitecture.dev/" },
    added: "2026-12-28",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js"],
    notes: [
      "Log-polar spiral: q = log(r)/.158 − zoom − angle, ring = floor(q); 102 characters a turn, glyph atlas 44×72 px sampled with textureLod.",
      "Hole radius = far · open^1.45, opened over the last 58% of the dive; rings travel with its rim.",
      "Scroll 1.55 (dive) + 2.1 (print) stage heights. Hold 1100 ms and let go: dives by itself in 2100 ms.",
      "No WebGL2: the same spiral drawn once on a 2D canvas, the panel wipes away."
    ]
  },
  {
    id: "split-gate",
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
    title: "Hop Block",
    summary: "A big black block sits next to a giant wordmark. On load it spins in the middle of the screen, then flies to the bottom-left and doubles in size while the letters jump up beside it. Scrolling drops the letters one by one, slides a row of giant words in from the right, and the block hops over one word, gets shoved home by the next, whose letters are flung into the air.",
    category: "Scroll",
    tags: ["typography", "wordmark", "block", "hop", "push", "horizontal", "load", "intro", "swiss", "grid", "readymag"],
    trigger: "Load + scroll",
    stack: ["Vanilla JS", "CSS"],
    source: { name: "Grids — Obys", url: "https://grids.obys.agency/" },
    added: "2026-12-20",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*.webp"],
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
    title: "ASCII Form",
    summary: "A huge monogram made of typewriter characters: a loader dissolves in squares, the letters zoom from 10x down to size while a flare fades into a raking side light, so character noise resolves into solid form. The cursor bulges the glyphs like a lens and leaves a wake, clicks send shockwaves, an idle page melts. Scrolling on pops a character bust out of the fog that turns toward the cursor, next to a bio whose letters fall off when hovered.",
    category: "Interaction",
    tags: ["webgl2", "ascii", "glyph", "monogram", "sdf", "bust", "lens", "cursor", "ripple", "melt", "loader", "portfolio", "text"],
    trigger: "Load + scroll + cursor + click",
    stack: ["WebGL2", "GLSL", "Vanilla JS", "CSS"],
    source: { name: "Romain Avalle", url: "https://romainavalle.dev/" },
    added: "2026-12-10",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "scenes.js", "switcher.js", "switcher.css", "assets/*.webp"],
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
    title: "Word Blocks",
    summary: "One big word sits in a dark field; scrolling grows see-through wireframe cubes around it with words lying on their faces, cycles the cube layers down so the field keeps changing shape, then flattens it into a stepped pyramid while the camera swings over the top. Light comets run along the cube edges.",
    category: "Scroll",
    tags: ["webgl2", "3d", "cubes", "wireframe", "typography", "words", "pyramid", "camera", "scroll", "comet", "architecture"],
    trigger: "Scroll + cursor",
    stack: ["WebGL2", "GLSL", "Vanilla JS", "CSS"],
    source: { name: "Santalarch — Philosophy", url: "https://santalarch.com/#philosophy" },
    added: "2026-12-10",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*"],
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
      { id: "food", label: "Food", concept: "Hold to blend. A photo comes out of the glyphs, and when you stop names the shake", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Foot on the pedal. Every stitch is real; rush the curve and they wander", business: "Second Seam — buy, mend, resell" }
    ]
  },
  {
    id: "bracket-scroll",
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
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*.webp"],
    notes: [
      "Section (cards+1)·100vh; each card in its own sticky layer so later cards cover earlier ones.",
      "Entry: from yPercent 15, scale 1.25, rotation random(−25..25 step 5), back.out, scrub; words blur to 16px and fade to 50% as the first card arrives.",
      "Variants: new options offsets (rest position per card, array or function(i, vw, vh)) and restTilt as an array; Food stacks burger layers upward, Fashion scatters patches on a jacket."
    ]
  },
  {
    id: "pack-rings",
    title: "Pack Rings",
    summary: "Three rings of product pouches zoom out from the centre like an endless tunnel and turn as they go — small rings fast, big rings slow. The mouse wheel drives the tunnel forward or back, hovering the CTA spins it up, clicking gives one big breath.",
    category: "Interaction",
    tags: ["rings", "tunnel", "zoom", "orbit", "wheel", "packaging", "product", "loop", "parallax", "quiz"],
    trigger: "Auto + wheel + hover",
    stack: ["Vanilla JS", "CSS", "Canvas 2D"],
    source: { name: "Delta Cafés", url: "https://deltacafes.com/en" },
    added: "2026-12-08",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "garments.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*.webp"],
    notes: [
      "3 rings × 18 packs, slot i at i·20°, radius 36.75vw; each ring scale .85→2.05 linear over 12 s, repeating, phases 0/.33/.66; packs rise 2.5vw→−7.5vw and un-blur over the first 2 s.",
      "Spin −360°/120 s × timeScale 1 + time·(1−p)²: small rings ~3× faster than big ones. Packs counter-rotate to stay upright and rock ±10° over 60 s.",
      "Wheel: v += deltaY/innerHeight·.0075; progress += clamp(v·dt·120, ±.0225); v ×= .93 per 1/120 s; scrolling up reverses the tunnel.",
      "No GSAP; the loop pauses off-screen; touch drag added.",
      "Variant options (defaults keep the original): exit / exitScale end the rings on screen, turn() and push() let a drag spin them by hand, where(r, i) gives an item's position without reading layout, introFade: false and birth: 0 keep new rings solid, exitFade: false with exitScale: 0 lets them shrink away solid, speed({ zoom, spin }) runs programmes."
    ],
    variants: [
      { id: "original", label: "Original", concept: "Quiz block: pouches zoom out past the headline, the wheel and the button push the tunnel", business: "Stock Roast — coffee roaster" },
      { id: "food", label: "Food", concept: "The big table: drag the tray, grab plates as they pass; order and the rest winds back into the kitchen", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Wash cycle: turn the timer dial and a drum of worn clothes washes, rinses and spins clean; the door opens on one mended piece", business: "Second Seam — circular resale & repair" }
    ]
  },
  {
    id: "mist-veil",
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
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*.webp"],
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
      "Variants: new options paint/label/labelColor/onActive/loop; Food stacks photographed layers in the visor (no loop, 9 layers), Fashion shows one coat photo per chapter and a passport page."
    ]
  },
  {
    id: "flight-path",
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
      { id: "original", label: "Original", concept: "Travel postcards: a plane loops the page over coffee paper, city cards pop as it passes", business: "Coffee roaster — ships worldwide" },
      { id: "food", label: "Food", concept: "Track your order: a scooter drives the real streets of an aerial photo at dusk, status cards pop at corners, the ETA counts to your door", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Follow the seam: a needle sews round shirt pieces cut from real linen, the thread lays behind it, notes pin on, the label is stitched last", business: "Second Seam — circular resale & repair" }
    ],
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*.webp", "tools/*"],
    notes: [
      "p = (scrollY − (T − .10·H)) / (.85·H) (start '-10% top', end '75% top', measured live), lerped τ .33 s ≈ scrub 1.",
      "Plane centre = getPointAtLength(p·L), rotation = tangent + 90° (nose up). Route viewBox 1728 × 2176, 'meet', centred in a 163vw box.",
      "Postcards pop at p = .14/.28/.5/.68/.91: scale .8 → 1.08, random tilt, .45 s back.out(2.2); hide .28 s back.in(1.2).",
      "Original: GSAP MotionPathPlugin + InertiaPlugin and a plane PNG. Here: own path sampling, a damped spring for the throw, a photographed plane with its own shadow.",
      "Variants: new option onProgress(p, x, y, angle); Food reveals the travelled road with a dash offset, Fashion masks a running-stitch thread with a growing dash."
    ]
  },
  {
    id: "chevron-lock",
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
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*.webp"],
    notes: [
      "Velocity field W/36 × H/36: each mousemove adds exp(−d²/0.04²)·Δpx·0.04; each frame ×(1 − min(.5, dt/250)); loop stops 1.5 s after the last move.",
      "16 px cells split 4×4; |v| lights the first 7 sub-blocks in the fixed 'LL' logo order → dithered blob painted in the cursor colour.",
      "Intro: media opacity 1 − smoothstep(0,1, 1 − p + .1·noise·(1 − p)) dithered with all 16 blocks, over a 7-level halftone.",
      "Original: custom WebGL2 composer with an RG16F ping-pong field. Here the field is tiny, so it runs on the CPU and is uploaded as an RG32F texture.",
      "Variants: new options mode (reveal), cover, persist, touch and the API amountAt / coverage / clear; both concepts reveal one photo under another."
    ]
  },
  {
    id: "scribble-path",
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
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*.webp"],
    notes: [
      "P = (0.7·vh − top) / height (ScrollTrigger top 70% → bottom 70%), followed with τ 0.3 s (≈ scrub 1.2); timeline time T = P·1.12.",
      "Line: dashoffset L·(1 − T) over a faint copy (opacity .25). Service i: start = i/(n−1) − .04, .14 long, back.out(3.5): icon width 0 → natural + scale; pill scale + rotate −5°.",
      "Original: GSAP ScrollTrigger + DrawSVG + Lottie icons. Here: pure SVG dash + photo cut-outs; a photographed marker rides the tip (option tilt).",
      "Variants: new options points (line fraction per item) and onRender(T, line, L); Food rides a bottle on the tip, Fashion masks a tape-measure band with the engine's line."
    ]
  },
  {
    id: "brush-cards",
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
      { id: "food", label: "Food", concept: "Sauce the menu: a sauce zig-zag turns each kraft-paper print into the full-colour dish; click fills a tray that ends in an order", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Mend the quilt: each dye stroke mends a worn swatch for good; nine mends cut the quilt into a coat", business: "Second Seam — circular resale & repair" }
    ],
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*.webp"],
    notes: [
      "Timeline 1.40 s: colour stroke 0 → .95 s and mask stroke .35 → 1.40 s, both power1.inOut, stroke-width 0 → 1200, drawn from the path end toward its start.",
      "Arrow: −45° in .28 s (power2.out), back with elastic.out(1.15, .35) in .65 s. Leave = same timeline reversed at 1.3×.",
      "Original: GSAP DrawSVGPlugin. Here: dasharray p·L with dashoffset −(1 − p)·L.",
      "Variants: new options latch (a finished reveal stays) and onComplete(i, el); Food uses horizontal sauce zig-zag paths (viewBox 1200 × 560, stroke 300); all pictures are photos."
    ]
  },
  {
    id: "pixel-paint",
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
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*.webp"],
    variants: [
      { id: "original", label: "Original", concept: "Gray landscape, colour blocks", business: "Design-education platform — weekly guides" },
      { id: "food", label: "Food", concept: "The griddle: press the steel, patties spread, sear and are served onto the ticket", business: "Patty Club — smash-burger delivery + weekly club" },
      { id: "fashion", label: "Fashion", concept: "The darn: hover the moth holes of an Aran jumper to fill them with yarn", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Concept variants (switcher or ?v=): the cells take their colours from a photo (griddle steel, Aran knit); blocks become round patties that cook (blockForm, blockPhoto) or darns that fill only the holes (onlyOnHoles).",
      "Field: 8px cells, density .5·n(16)+.3·n(6)+.2·n(2.5)+(1−y)·.22 minus an elliptic hole at (.5, 1.1); on when d + .045·sin(1.1t+φ) > .52. Tones from a 4th noise: light/mid/deep/ink.",
      "Blocks: every .1 s at the cursor, 2–5 × 2–5 cells, ±3 cells jitter, 9-colour palette, life 3–8 s with a 1.5 s fade, alpha .9. Autoplay figure-8 for 5 s: sin(.7t)·.35w, sin(1.4t)·.32h.",
      "Phones: a block every .45 s at a random spot that clears the text rects, 1 s fade-in, life 5–8 s; threshold .58 thins the field.",
      "Differs from the original: real dt instead of +0.016 per frame; static cells pre-rendered once, only shimmering edge cells redrawn; pauses off-screen; optional touch painting and fixed seed."
    ]
  },
  {
    id: "hold-orb",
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
    files: ["index.html", "motion.css", "motion.js", "switcher.js", "switcher.css", "variants.js", "variants.css", "assets/*.webp"],
    variants: [
      { id: "tesseract", label: "Tesseract", concept: "Hypercube", business: "point → line → square → cube → tesseract" },
      { id: "simplex", label: "Simplex", concept: "5-cell", business: "point → line → triangle → tetrahedron → 5-cell" },
      { id: "orthoplex", label: "Orthoplex", concept: "16-cell", business: "point → line → diamond → octahedron → 16-cell" },
      { id: "food", label: "Food", concept: "Patty → cheese → bun, lettuce and a second patty → the top bun lands: a photographed burger builds itself while you hold", business: "Patty Club — smash-burger delivery + weekly club" },
      { id: "fashion", label: "Fashion", concept: "Needle → darned patch → pearl button → they settle on a photographed linen shirt", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Food/Fashion: when the last stage latches, the drawing of light develops into a photo (.ho-photo).",
      "Food/Fashion variants: photos develop out of the light and follow the hold (new option onFrame); also shapes (custom objects of ≤64 segments tagged by stage), tint, room, chord/bloomChord/drone/wave; setShape(id, copy+look).",
      "Shape variants (draggable switcher, or ?v=simplex / ?v=orthoplex; options.shape / setShape()): the three regular polytope families that exist in every dimension, all built from gl_VertexID. Switching while unfolded folds back to a point first.",
      "Driven by hold time only (drag does nothing in this phase): pull += dt/1.1 while held, 4 dimensions = 4.4 s; on release pull −= 0.3·dt but never below the last latched dimension (a ratchet).",
      "Shown level = latched + smoothstep(pull − latched) through a spring (k 220, c 16) that snaps while holding; fold-back uses k 26, c 9.",
      "65k GPU points placed from gl_VertexID on the 32 tesseract edges; axis e extends by clamp(level − e, 0, 1); 4D → 3D by 1.8/(1.8 − w); brightness ×0.3 → ×1.9 over level 0 → 1.4, which is why the dot seems to grow.",
      "HDR additive sprites exp(−7r²) + mip-chain bloom (0.55) + AgX tone map + vignette + grain. The original then inflates into a Hopf-fibration universe; here it ends on a tesseract spinning through w."
    ]
  },
  {
    id: "ink-logo",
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
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*"],
    variants: [
      { id: "original", label: "Original", concept: "Wordmark in black ink", business: "Creative studio — radical art direction" },
      { id: "food", label: "Food", concept: "The takeaway bag: the name printed in ketchup on kraft paper; scrolling soaks the whole bag", business: "Patty Club — smash-burger delivery + weekly club" },
      { id: "fashion", label: "Fashion", concept: "The dye tub: a resist-dyed Ss on a linen panel standing in indigo; scrolling lets the dye climb the folds until it is all blue", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Concept variants (switcher or ?v=): new logo.colors option { paper, ink, wash, washInverse } (defaults = original) + logo as stacked brand lettering (Patty Club) or serif text (Ss); logo.relief, a small map of the photo below, bends the mark over the folds and lets the flood run along them; the flood phrase and loop theme follow the brand.",
      "Ink = logo mask (1024², blurred 16 px) advected by a 128² stable-fluids grid and pulled back to the logo by 1−e^(−2.2·dt); thresholded at .5 with bicubic sampling = crisp liquid edges.",
      "Brush: stretched noisy gaussian, radius 0.04→0.08 of the logo box with speed; force normalised per frame; sim sleeps 4 s after the last push.",
      "Scroll flood from the logo SDF (front 1.3·H·e^1.7 + lobes) — the original's lighter path; its full-screen second fluid sim is not included.",
      "Loop: the bottom 200vh screen shows the opposite theme; at its end themes swap and the page jumps to the identical hero offset."
    ]
  },
  {
    id: "screen-tornado",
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
      { id: "food", label: "Food", concept: "The swirl: pull the lever, whirl soft serve into a waffle bowl, top it and take it", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Give it a twirl: spin a skirt of remnants until the hem shows its mend", business: "Second Seam — circular resale & repair" }
    ]
  },
  {
    id: "scatter-stats",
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
    files: ["index.html", "motion.css", "motion.js", "assets/*.webp", "variants.js", "variants.css", "switcher.js", "switcher.css"],
    variants: [
      { id: "original", label: "Original", concept: "Team photos inside the digits", business: "Studio manifesto + stats" },
      { id: "food", label: "Food", concept: "Take a number: a till receipt, then a pickup board calls each order beside its photo", business: "Patty Club — smash-burger delivery + weekly club" },
      { id: "fashion", label: "Fashion", concept: "Read the label: a care label, then size tags filled with the cloth of the garment beside them", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Concept variants (switcher or ?v=): photo textures, every pixel clamped to the card colour so lighten keeps the card flat; new --ss-card/--ss-digit* hooks.",
      "Scatter: seed 117, spread 1000 px, rand = frac(sin(n)·1e4); offset·(1−p), p = 0 at top = viewport bottom → 1 at viewport middle. Spread 0 below 1200 px wide (as the original).",
      "Number: white card, black 0–9 strips in clipping windows, photos with mix-blend lighten on top → photo only inside the digits.",
      "Digits roll with a critically damped spring (ω 4.4, ~1.6 s) = Framer spring duration 1.6 bounce 0; photos crossfade 1.6 s.",
      "Original: Framer components (Anton Drukarov's scatter text + variant cycling with appear-effect targets). Here: no library."
    ]
  },
  {
    id: "chip-drop",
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
      { id: "food", label: "Food", concept: "Build your smash: nine photographed burger layers fall into an open takeaway box", business: "Patty Club — smash-burger delivery + weekly club" },
      { id: "fashion", label: "Fashion", concept: "Sort the pile: folded garments fall into a three-bay oak shelf; drag them to keep, mend or resell", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Concept variants (switcher or ?v=): what falls is a photo with its own body size; options for spawn, dividers, restitution and friction; the preloader replays on switch.",
      "Preloader: clone i starts at top −150−80i px, falls innerHeight−top+400 px with rotation r0 → r0+r1, power1.in 1.4 s, stagger 0.08 s (≈1.96 s total). Then words rise 100%→0 (1 s power3.out, stagger 0.1).",
      "Pile starts at 2.35 s: gravity (−15, 2000) px/s², restitution 0.65, air friction 0.03/frame, spawn x = rand·W/2 + w/1.75, y = −50 − rand·100 − 55i, angle ±0.375 rad.",
      "Own ~250-line box engine (SAT + edge clipping, sequential impulses with warm starting, position-pass penetration fix, sleeping) at a fixed 120 Hz step.",
      "The original uses GSAP + Matter.js. Bounces trigger on linear approach speed only so chips rocking on two supports cannot pump energy."
    ]
  },
  {
    id: "iso-studio",
    title: "Iso Studio",
    summary:
      "Studio hero with melting word swaps, rotating ASCII rays (following scroll speed) and an ASCII trail under the cursor; then a dark sticky section: a paragraph that lights up word by word, numbers that switch one at a time, and isometric wireframes (boxes, plate stack, panels) that draw themselves and give way to a photo.",
    category: "Scroll",
    tags: ["variants", "food", "fashion", "ascii", "morph-text", "svg-filter", "isometric", "wireframe", "canvas", "sticky", "word-reveal", "stats"],
    trigger: "Load + scroll + cursor",
    stack: ["Canvas 2D", "SVG filter", "Vanilla JS", "CSS"],
    source: { name: "BREYDAQS", url: "https://www.breydaqs.com/" },
    added: "2026-11-21",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "assets/*.webp", "variants.js", "variants.css", "switcher.js", "switcher.css"],
    variants: [
      { id: "original", label: "Original", concept: "Studio homepage: each figure draws itself as a wireframe, then a photo climbs up through it", business: "Design studio" },
      { id: "food", label: "Food", concept: "Kitchen display: the headline is the live order status; heat-camera prints turn into the real photos; ends on the cook who made it", business: "Patty Club — smash-burger delivery + weekly club" },
      { id: "fashion", label: "Fashion", concept: "Tailor's ledger: a repair entry whose verb keeps changing; cyanotype prints develop into colour; ends on the finished trench", business: "Second Seam — circular fashion: buy, mend, resell" }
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
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css"],
    variants: [
      { id: "original", label: "Original", concept: "Playing cards", business: "Agency — client logos dealt as a deck" },
      { id: "food", label: "Food", concept: "Pick your smash: large tickets snap to one burger, which goes in the bag", business: "Patty Club — smash-burger delivery + weekly subscription" },
      { id: "fashion", label: "Fashion", concept: "One coat, four owners: scrolling turns the tags from 1987 to today", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Concept variants (draggable switcher, or ?v=food / ?v=fashion): same helix maths, new cards through options.face / options.backFace: printed type around product photos (item.image).",
      "Position: angle = −n·2π/9, y = n·80, x = sin·R, z = cos·R, rotY = angle. a = (1−cos)/2 drives the shear (tan 25°), blur, and dimming.",
      "Free blur: mipmap bias in texture() — the card texture has a 64px transparent margin so the blur isn't clipped.",
      "A 64-segment plane is bent onto a cylinder of radius R; the back side uses the back texture (mirrored).",
      "Card faces and backs are composed on a 2D canvas; items[].src holds the photo or logo."
    ]
  },
  {
    id: "ink-comic",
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
      { id: "food", label: "Food", concept: "Hot sauce: a heat slider inks photographed chillies onto a label, then you press it on", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Old clothes on the counter print a credit note; light it, sign it, cut it out", business: "Second Seam — buy, mend, resell" }
    ]
  },
  {
    id: "zoom-field",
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
      { id: "food", label: "Food", concept: "Order from the wall: the plane is the whole menu, 40 photographed cards; click a card and it lands in your bag, a bag bar counts up to checkout", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "The archive by colour: 40 garments sorted by hue spiral out like a colour wheel; zoom is a loupe from palette to garment to hang tag", business: "Second Seam — circular resale & repair" }
    ],
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*.webp"],
    notes: [
      "The original uses three.js (PerspectiveCamera fov 35, z 13). Here it is CSS 3D: perspective = (H/2)/tan(17.5°), 1 unit = perspective/13 px.",
      "Zoom = the plane moves toward the camera (z −10…+5, 0.02 per deltaY). Drag = 1/64 unit per px. Tile lerp 0.05 (z 0.085), some lag by 1 frame.",
      "Intro: tiles fly in from z −32 with a random delay, gray while opacity < 0.3; camera moves back→forward 20→13 over 9.5 s.",
      "Placeholder photos reuse library photos (akaru, c2, outfit, arunika).",
      "Variants: new options render(item, el, i) and onZoom(z); Food prints menu cards around photos and adds to a bag on click, Fashion switches swatch / garment / hang tag by zoom level."
    ]
  },
  {
    id: "c2-lenses",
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
      { id: "food", label: "Food", concept: "The Friday drop: 44 photo lenses slide together into one tall burger", business: "Patty Club — smash-burger delivery + weekly club" },
      { id: "fashion", label: "Fashion", concept: "Button shirt: some 440 photographed buttons gather into one shirt", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Concept variants (switcher or ?v=): new options logo (positions), drawShape, composite and stagger; the shapes are cut from photos.",
      "The masked headline effect is CSS only: a light section with dark text + mix-blend-mode: lighten over a fixed background.",
      "The original uses three.js (instanced cylinders + gradient shader). Here it is Canvas 2D: gradient circles, 'lighter' composite, a difference canvas over the background.",
      "The 26 circle positions, colors, camera zoom 2→1 and carousel timeline (15/25/34.5 in, 23.5/32/40 out) are copied from the original code.",
      ".c2 must not have transform/opacity/isolation so the blend can see the fixed background.",
      "2 photos (CTA & video slot) are generated with Higgsfield (GPT Image 2.6)."
    ]
  },
  {
    id: "akaru-projects",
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
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/*"],
    notes: [
      "A single 14-unit timeline (1 unit = 1 screen height of scroll), copied from the original GSAP and run manually.",
      "Panels 2 & 3 start offset by -31vw / -87vw and then catch up; each panel's photo starts small (0.6 / 0.4 / 0.2) and drops.",
      "Phase 2: the last panel + list are scaled 0.5 from the top-left corner → become the left column that scrolls with photo parallax.",
      "Below 900px it becomes a static stacked layout.",
      "Photos are generated with Higgsfield (GPT Image 2.6)."
    ],
    variants: [
      { id: "original", label: "Original", concept: "Three project panels slide in like an accordion and shrink into the list", business: "Stock Motion — studio portfolio" },
      { id: "food", label: "Food", concept: "A tiled burger counter opens up as you push your walnut tray along its rail; the till prints what you took", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Scroll runs three felt-lined drawers out of an antique walnut chest; what you take is laid out as a mending kit", business: "Second Seam — buy, mend, resell" }
    ]
  },
  {
    id: "orbit-words",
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
      { id: "food", label: "Food", concept: "Table for four: scrolling turns an oak turntable, a plate of sides lands at each quarter and joins the bill", business: "Patty Club — smash-burger delivery + weekly club" },
      { id: "fashion", label: "Fashion", concept: "Track the repair: four stages travel round a denim jacket that goes from torn to mended", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Concept variants (switcher or ?v=): the centrepiece is a photo; words, start angle and fade come from options (steps, from, fadeStart).",
      "Positions are computed in polar coordinates (radius + angle) between 4 anchors, so the path is curved, not a straight line.",
      "Scroll progress is lerped at 0.045/frame then stepped with smoothstep: words rest briefly at each anchor.",
      "The original object is 3D WebGL; here it is a transparent chrome star render (Higgsfield, GPT Image 2.6). The contents of .ow__object can be freely replaced."
    ]
  },
  {
    id: "drift-footer",
    title: "Drift Footer",
    summary:
      "A furniture footer: photographed pieces stand on the divider lines and drift horizontally following scroll until it lands in place, the divider line grows from the left, text appears in sequence.",
    category: "Scroll",
    tags: ["scroll", "scrub", "parallax", "footer", "product", "reveal", "variants", "food", "fashion"],
    trigger: "Scroll",
    stack: ["Vanilla JS", "CSS"],
    source: { name: "Floema", url: "https://floema.com/en" },
    added: "2026-11-19",
    status: "ready",
    files: ["index.html", "motion.css", "motion.js", "variants.css", "switcher.js", "switcher.css", "assets/*.webp"],
    variants: [
      { id: "original", label: "Original", concept: "Outdoor furniture, photographed, standing on the divider lines", business: "Furniture brand — studio, workshop, showroom" },
      { id: "food", label: "Food", concept: "Kitchen pass: tickets slide along the rail and plates come along the steel shelf under a heat lamp", business: "Patty Club — smash-burger bar + weekly delivery club" },
      { id: "fashion", label: "Fashion", concept: "Clothesline: garments are pulled out along the rope to their pegs, over a folded pile", business: "Second Seam — circular fashion: resale, repair, sell-back" }
    ],
    notes: [
      "Concept variants (draggable switcher, or ?v=food / ?v=fashion): each has its own layout and photos; the engine is the same, only the data-fd-* values differ.",
      "Generic via attributes: data-fd-drift=\"from,to\", data-fd-range, data-fd-line, data-fd-reveal.",
      "The % unit in drift = the element's own width (like x: \"100%\" in GSAP).",
      "The furniture is photographed (generated), not a Floema asset; the reveal groups also fire at the end of the page."
    ]
  },
  {
    id: "outfit-loader",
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
    files: ["index.html", "motion.css", "motion.js", "assets/*.webp", "variants.js", "variants.css", "switcher.js", "switcher.css", "tools/*"],
    variants: [
      { id: "original", label: "Original", concept: "Gold relief turned into particles", business: "Premium brand hero" },
      { id: "food", label: "Food", concept: "A flight over the city by night in particles: the route and both addresses are the accent", business: "Patty Club — smash-burger delivery + weekly club" },
      { id: "fashion", label: "Fashion", concept: "A trench coat hangs unpicked at its seams: the thread that holds it is the accent", business: "Second Seam — circular fashion: buy, mend, resell" }
    ],
    notes: [
      "Photo reliefs: tone lets opacity follow the pixel, drift below 1 keeps detail sharp; sampleWidth 1240-1400, 300k+ particles at size about 1.5.",
      "Concept variants (switcher or ?v=): new `source` option takes a prepared canvas or relief picture instead of an image (bright relief on black, pure #ff0000 = accent).",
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
      { id: "food", label: "Food", concept: "Combo belt: three belts (main, side, sip) run through one oak rack in alternating directions; keep one from each and the combo is priced and ordered", business: "Patty Club — smash-burger delivery" },
      { id: "fashion", label: "Fashion", concept: "Dye line: swatches pegged on a sagging clothesline soak your faded shirt in each colour as they pass; peg one to book the over-dye", business: "Second Seam — circular resale & repair" }
    ],
    files: ["index.html", "motion.css", "motion.js", "variants.js", "variants.css", "switcher.js", "switcher.css", "assets/model/*.webp", "assets/products/*.webp"],
    notes: [
      "Each product needs 2 images: a product cutout (card) and a photo of the model wearing that product, with identical framing.",
      "All model photos must share the same ratio & position so the crossfade doesn't appear to shift.",
      "Assets are generated with Higgsfield (GPT Image 2.6, transparent background).",
      "Variants: new options autoLabel and onLock (fires on every lock/release); a negative speed runs a belt the other way. Variant pictures are photos."
    ]
  }
];
