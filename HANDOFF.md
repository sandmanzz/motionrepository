# HANDOFF — read this first

You are taking over **StockMotion**, a personal library of web motions/interactions rebuilt from reference sites. This file is the complete set of working rules. Follow it and you will not need to ask the owner to re-explain anything.

Read order before your first task: **this file → [README.md](README.md) → [PATTERNS.md](PATTERNS.md) → [docs/fundamentals.md](docs/fundamentals.md) (how the machinery works) → [docs/recipes.md](docs/recipes.md) (request → blocks) → the `motions/<id>/README.md` closest to the request.**

---

## 1. What the owner wants

- They send a **reference site URL (often with screenshots)** and say which part they like. Your job is to **rebuild that motion faithfully and smoothly** as a new self-contained motion in this library.
  - "Faithful" means the same timings, easings, distances and pacing as the original. Measure them; never eyeball.
  - "Smooth" means 60 fps with no layout thrash and no jumps.
- Everything here is also an **inspiration source**. When they ask for a new design, start from [docs/recipes.md](docs/recipes.md) (pick a lead motion by section type and trigger), then [PATTERNS.md](PATTERNS.md) §3 for the building blocks and [docs/fundamentals.md](docs/fundamentals.md) for the shared loop, easing, smoothing, input and shader recipes. Combine what exists before inventing new ones.
- They may ask for a **deep site study** ("how does it work / how is it designed / how is it built"). Studies go in `studies/<site>.md` (see [studies/santioni-spirits.md](studies/santioni-spirits.md)). Each study must be a **reusable playbook for any website**, not just a description of one site.
- **Language:**
  - All repo content is **English only**: docs, code comments, demo copy, registry, alt text, `<html lang="en">`. No Indonesian in files.
  - The owner writes in **Indonesian**, so reply to them in Indonesian.
- **Concept variants** (Food / Fashion / …): same silk, different garment. Keep the effect, change the *form* (layout, what the effect acts on, what the interaction means, how it ends). A recolour/re-font/re-icon of the same layout is rejected. See PATTERNS.md §3F. The first 35 motions ship an Original, a Food and a Fashion version. The twenty-two added from 2026-12-28 to 2026-12-30 are Original only, because the owner asked for that; for a new motion, follow what the request says (§3b).
- **No vector pictures.** Anything that is a real thing (food, clothes, furniture, tools, places) is a photo at luxury production level, in Originals too. Drawing is allowed only where it *is* the effect (glyphs, dither, particles, ink, lines) or is interface (icons, rules, paper). Judge every version by eye as a creative director before showing it.
- Replace the original brand, logos, photos and copy with our own: neutral demo copy, library photos, or Higgsfield images (see §6).

---

## 2. Project facts

| Thing | Value |
| --- | --- |
| Path | `/Users/chandra/StockMotion` |
| Stack | Pure front-end. No build, no npm dependencies, no frameworks. Vanilla JS, CSS, Canvas 2D, WebGL2, SVG. |
| Dev server | `node server.js` → http://localhost:4173 (also `.claude/launch.json` → `stock-motion`). Never use `python -m http.server`: scrubbed video needs HTTP Range, and WebGL can't read from `file://`. |
| Gallery | `index.html` reads `motions/registry.js` and shows a live preview per motion. |
| Viewer | `viewer.html?m=<id>&v=<original\|food\|fashion>` loads the demo in an iframe. The demo alone: `motions/<id>/index.html?v=food`. |
| Git remote | `origin` = https://github.com/sandmanzz/motionrepository.git, branch `main` |
| Raw sources | `_raw/<id>/`: original generated PNG/MP4. Not used by the site. |

Folder layout and the current motion list are in [README.md](README.md).

---

## 3. Hard rules for every motion

1. **One folder = one self-contained motion**: `motions/<id>/` with `index.html`, `motion.css`, `motion.js`, `assets/`, `README.md`. Start by copying `motions/_template/`.
2. **No imports** from `/assets` (library shell only) or from another motion. Copying the folder alone must be enough to reuse it.
3. **`motion.js` exposes exactly one global:** `Name.mount(root, options) → { destroy, … }`. It is wrapped in an IIFE with `"use strict"`. Extra API such as `seek(t)`, `go(i)` or `open()` is welcome.
4. **Content arrives through `options` or markup** in `index.html` (text, image paths, items). Do not hardcode it inside `motion.js`.
5. **All CSS classes use a unique prefix** for that motion (`.iso-…`, `.pw-…`). Theming goes through CSS custom properties (`--iso-bg`, …).
6. In `index.html`, the reusable markup sits between `<!-- ====== MOTION: start copying here ====== -->` and `<!-- ====== MOTION: end of copy ====== -->`. Demo-only chrome (nav, end spacer) stays outside.
7. **`destroy()`** removes every listener, observer and rAF loop.
8. **`prefers-reduced-motion`** gets a calm path: no smoothing and no intro, or a jump straight to the end state.
9. **Performance architecture** (details in PATTERNS.md §2):
   - `measure()` reads layout only on load, resize and `document.fonts.ready`.
   - The rAF `frame()` reads scrollY/input, computes targets and lerps, then **only writes** transforms and opacity. Never call `getBoundingClientRect` after writing in a frame.
   - Lerp is frame-rate independent: `cur += (target-cur) * (1 - Math.pow(1-k, dt/16.7))`.
   - Skip rendering when idle. A timeline is a pure function of `t`, so scrolling backwards just works.
10. **Responsive:** check at 1440×820 (the reference size) and give it a sensible layout under 1024px, down to 375×812.
11. **WebGL2 can be missing.** `mount` then returns early with a smaller API, so a variant that calls anything beyond `destroy()` must check first and show one plain sentence instead (see `without()` in the `variants.js` of `screen-tornado`, `ascii-form` or `ink-comic`).

---

## 3b. Concept variants: how they are built

- Before building, write one line per variant: *the effect acts on ___, laid out as ___, the user does ___, and it ends with ___.* If it could be described as "the same page in other colours", start again. Every variant has a beginning, something to do, an ending (an order, a price, a kit, a booking) and a way to start over.
- Brands, the same everywhere: **Patty Club** (food) and **Second Seam** (fashion). Colours and fonts are at the end of PATTERNS.md §3F.
- Files in the motion folder: `variants.js` (`window.<Name>Variants`, a list with the original first), `variants.css`, `switcher.js` + `switcher.css` (byte-identical copies in every folder; never edit just one), and helpers such as `sides.js` or `sauce.js` where needed.
- Engine changes for a variant are **additive options** in `motion.js`. With the defaults the original must look and move exactly as before.
- Register: `variants` and `files` in `motions/registry.js`, "(+ Food, Fashion variants)" in README.md and PATTERNS.md §1, a row in the README variants table, new techniques in PATTERNS.md §3F, and a variants section in the motion's own README.

---

## 4. Workflow for a new motion (the method that works)

1. **Study the original** (PATTERNS.md §5):
   - `curl` the page and its JS/CSS chunks into a scratch folder, then grep for the class names you see in the DOM.
   - Read the actual timeline/component code and note durations, easings, ScrollTrigger start/end, and constants.
   - Measure the live DOM at 1440×820: positions, sizes, root `font-size` (often not 16px), transforms at several scroll points.
   - Note the stack (three.js, GSAP, video, SVG…) and decide the dependency-free equivalent.
2. **Build** in `motions/<id>/` following §3.
3. **Verify** (§5).
4. **Register and document.** All four are required:
   - `motions/registry.js`: add one entry **at the top** of the array (schema below).
   - `motions/<id>/README.md`:
     - source link
     - "How it works" with the real numbers and formulas
     - usage snippet
     - options table
     - notes, including what differs from the original and why
   - [README.md](README.md): add a row to the "Current contents" table. Add a row to "Projects" or "Studies" if relevant.
   - [PATTERNS.md](PATTERNS.md):
     - a row in §1 (library map)
     - new technique rows in §3 (building blocks)
     - a row in §3G if it introduces a new technique family
     - any new pitfall in §4
   - [docs/fundamentals.md](docs/fundamentals.md) if it adds a new easing, smoothing constant, input mapping or shader recipe; [docs/recipes.md](docs/recipes.md) if it answers a new kind of request.
5. **Report to the owner** in Indonesian: what was built, what was verified, what they must check themselves (real-mouse feel, 60 fps). Then ask before committing/pushing.

### Registry entry schema
```js
{
  id: "folder-name",
  title: "Title Case Name",
  summary: "One or two sentences describing what the viewer sees and does.",
  category: "Scroll",         // Scroll | Interaction | Layout | Loader | Hover
  tags: ["lowercase", "keywords"],
  trigger: "Load + scroll + cursor",
  stack: ["Canvas 2D", "Vanilla JS", "CSS"],
  source: { name: "Site Name", url: "https://…" },
  added: "YYYY-MM-DD",
  status: "ready",
  files: ["index.html", "motion.css", "motion.js", "assets/*.webp"],
  notes: ["Key formula / constant …", "How it differs from the original …"],
  variants: [                 // OPTIONAL: concept variants switched with ?v=<id> (see PATTERNS.md §3F)
    { id: "original", label: "Original", concept: "…", business: "…" }
  ]
}
```

---

## 5. Verification rules

- **The in-app browser pane is fps-throttled (≈7 fps) and sometimes hidden.** Screenshots lag or freeze transitions, and rAF may stop.
  - Verify **numerically**: computed styles, `getBoundingClientRect`, the motion's `seek(t)`, and comparing positions with the original at the same scroll points (target < 30px difference).
  - For a stopped rAF, test with a polyfill: `requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 16)`.
- **Better for anything that moves:** drive a headless Chromium over the DevTools protocol from a small Node script kept outside the repo. It runs at full frame rate and takes real mouse, wheel, key and touch events, so a story can be played to its ending. Run one browser at a time, give it a kill timer of about a minute, and stop only browsers you started.
- Play every variant **to its ending and through its restart**, and also: click as fast as you can during transitions, run it with WebGL disabled, and look at 375×812. Those four checks found most of the bugs in the last round (a tap swallowed by an invisible layer, controls frozen by a fast click, crashes without WebGL2).
- Always check the **console for errors**, both on the demo page and in the gallery (`index.html` must show `N / N MOTIONS`).
- Run `node --check motions/<id>/motion.js`.
- Check the viewer (`viewer.html?m=<id>`). The frame is one screen high and the demo scrolls inside it, so `vh` and sticky work. Scroll to the end of every variant there: the page must stop growing.
- Be honest in the report. Say what you verified and what only the owner can judge: smoothness in a real browser, cursor trails, touch.

---

## 6. Assets & Higgsfield

- Reuse library photos first, and copy what you need into the motion's own `assets/`:
  - `_raw/cutouts/lib/`: 166 pictures, nearly all transparent cut-outs (food, garments, fabrics, props, coffee pouches, and since the last round: soft serve and its machine, blender, sewing machine, zip, chest and drawer, turntable, enamel tray, washer door, scale, round rack, dye tub, belts, boxes, an aerial city, a coat front). `_raw/cutouts/cut.py` cuts them out of the source sheets beside it.
  - `_raw/cutouts/build/` holds the one-off scripts that made each motion's pictures. They contain absolute paths. **Do not rerun** `../plates.py`, `../trench-relief.py`, `wheels.py`, `rail.py` or `ow-assets.py`: they make older pictures and would overwrite the current ones. The newer ones are `wheels-washer-scale/`, `shelf-belt-board.py`, `pg-*.mjs`, `iso-prints.py` and `rods.py`.
  - `motions/zoom-field/assets/p01…p19.webp`: scenes and places.
- A cut-out needs a contact shadow and the same light direction as the page, or it looks pasted on.
- **Higgsfield credits cost real money.**
  - Generate only when the owner has granted a **budget for this request**.
  - Order of work, every time: **plan, roast the plan, then generate**. Write what each picture is for and where the text sits on it, criticise that list hard (is it needed, does the library already have it, will it look like stock?), fix it, and only then spend credits.
  - Estimate first and stay under the budget.
  - Report the credits used.
  - Prices paid for GPT Image 2.6 in December 2026: medium 2K = 1.75; high 2K = 2 (transparent or not); high 1K transparent = 1.25; high 4K transparent = 3.25. A sheet of many objects in one 2K picture is the cheapest way to get a set.
  - Batch at most about 12 requests. A 429 error is not billed, so just resend.
- Convert to webp: `cwebp -q 80 -resize 1600 0 in.png -o out.webp` (add `-alpha_q 100` for transparent). Keep the source PNG/MP4 in `_raw/<id>/`.
- Recipes: PATTERNS.md §6.

---

## 7. Git

- Commit and push **only when the owner says so**. Ask after each finished motion.
- Commit with the repo's configured git user and end the message with the co-author line your tooling requires.
- Push with `GIT_TERMINAL_PROMPT=0 git push origin main`.
- If auth fails, report it. Do not try other credentials or SSH keys.
- `.gitignore` only excludes `.DS_Store` and `node_modules/`, so keep scratch files outside the repo.

---

## 8. Browser etiquette on reference sites

- On cookie banners, choose the most private option (decline non-essential).
- Do not click age gates ("I am 18+") or enter personal data. Ask the owner, or study the site through its source files with `curl` instead.
- Never include the owner's name, email or project details in requests to external services.

---

## 9. Lessons already learned (don't repeat them)

PATTERNS.md §4 has the full list. The ones that cost the most time:
- An iframe as tall as the document breaks vh/sticky. The viewer therefore gives every demo a one-screen frame.
- Measure the source's `rem`, scroll pacing (scroll units per viewport) and easing. GSAP's default ease is `power1.out`, and child timelines may differ.
- `scrollWidth` lies with transformed children; use `offsetWidth`.
- A stacking context (`transform`, `opacity<1`, `filter`) on a parent kills `mix-blend-mode`.
- Measure text width **after** `document.fonts.ready`.
- Scope selectors tightly (`.x > img`, not `.x img`) so they don't hit nested thumbnails.
- In WebGL, check triangle winding (back-facing cards) and pass texel size as a uniform, never hardcoded.
- A CSS transition and a JS transform on the same element lag. Put them on separate elements.

---

## 10. Current state (2026-12-30)

- 57 motions in `motions/` (+ `_template`), 1 project (`projects/arunika-park`), 1 study (`studies/santioni-spirits.md`). The authoritative list is the README "Current contents" table and PATTERNS.md §1; both must list every folder.
- **35 motions have variants**: Original, Food and Fashion (`hold-orb` also has two extra shapes). In December 2026 every vector picture in them was replaced by a photo, Originals included; a second pass then removed the last rendered or wireframe objects from the 70 Food and Fashion versions. What is still drawn there on purpose: type, icons and arrows, dial ticks, printed paper, shadows, and lines that are the effect itself (route, thread, stitches, sauce, chalk, glyphs, dots).
- **Ten new motions from Awwwards sites, 2026-12-28, Original only at the owner's request:** `type-tunnel`, `sign-field`, `deck-forms`, `globe-floor`, `glyph-slabs`, `tube-fan`, `cell-split`, `stair-wipe`, `spin-wheels`, `tile-bloom`. They have no switcher and no `variants` in the registry. They reuse library photos; no credits were spent.
- **Ten more, 2026-12-29, on the same terms:** `disc-rail`, `slat-flip`, `word-halo`, `pocket-drop`, `wave-wall`, `pixel-seam`, `foil-deck`, `photo-swarm`, `tape-seam`, `wind-cloth`. Original only, library photos, no credits spent. Good candidates that were filmed but not built: konrad.design, laboiteaslides.fr, erachocolate.com, monolith.odama.io, jjettas.com, agrumeafarm.it, quynh.moe, santalarch.com.
- **Two more, 2026-12-30, on the same terms:** `lamplighter` (vertigomkt.com) and `shears` (thelinestudio.com).
- `.claude/launch.json`: `stock-motion-alt` now uses port 4175, because 4173 and 4174 were taken by servers of other projects on this machine.
- `docs/` holds the cross-motion knowledge: `fundamentals.md` (machinery) and `recipes.md` (request → blocks). Per-motion numbers stay in each motion's README.
- The 70 Food and Fashion versions share one interface system since the last round: brand fonts for interface text, monospace only on printed things, one button shape per brand (PATTERNS.md §3F, last lines). Six new closing photos are in `_raw/closings/`.
- Higgsfield: 12 of the 20 credits granted for that interface round are spent. The other 8 belonged to that request, so ask before using them.
- The switcher is one 42 px row, byte-identical in every folder. Leave about 84 px free at the bottom centre of every scene for it.
- Run `git status` and `git log origin/main..main` to see what is committed and pushed.

### Tested in the last round
The twenty-two new motions were played from start to end in headless Chromium at 1440×820 and 375×812, compared with film strips of the original sites, at 2000 and 800 px wide, and run with reduced motion, with WebGL switched off where they use it, and through `destroy()`. No console errors, no sideways scrolling, about 60 fps in the test browser.

The round before that: all 70 Food and Fashion versions were opened in Chromium at 1280×720 and at 375×812, looked at, checked for sideways scrolling (0 px at 2000×1000 for all) and loaded in the viewer (70 of 70). All 35 Originals were opened again after the font links changed: no errors, same fonts. **Not tested by anyone, for all 57 motions:** Safari, Firefox, real phones, screen readers. Only the owner can judge how smooth it feels.

### Known issues, none of them blocking
- `ascii-form`, Fashion: the back of the finished jumper is the front photo mirrored, and edge-on it looks like a pillow, because there is one photo of it.
- `screen-tornado`, Food: where ribbons cross in the air, slightly jagged edges show up close.
- `particle-hero`, Food and Fashion: more than 300,000 particles on desktop. About 62 fps in the test browser; not tried on a weak machine.
- `zoom-field`, Food: "Checkout" is a dead link.
- `bracket-scroll`, original: inactive photos now show at their intended 0.7 opacity (they stayed almost invisible after the intro before). The small header text is harder to read while a photo passes behind it.
- `ink-comic`, original: compared with the engine before the variants, about 1,100 of 4.7 million colour values differ once the small panels are in. Not visible side by side; the cause was not traced.
- The floating switcher can cover the bottom of a scene at some sizes. It is demo chrome and can be dragged away.

### Sensible next steps
1. The owner looks through the new variants in a real browser and on a phone, and says which feel wrong.
2. If the owner wants it: a photo of the back of the Aran jumper, for `ascii-form` Fashion.
3. Decide whether some of the twenty-two new motions should get Food and Fashion versions.
4. A new reference site: follow §4, then add its two variants if the owner wants them (§3b).
