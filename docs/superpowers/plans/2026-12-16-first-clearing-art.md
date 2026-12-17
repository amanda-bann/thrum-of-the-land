# First Clearing Art Test Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show the user's night-graded gouache fire ring in the area 1 clearing (`a1-clearing`), so the user can check on their phone whether the ring reads as tappable and how the wisp and the lit fire look on real art.

**Architecture:** A dev-only browser page (`dev/art.html`) turns the raw Firefly painting into game images: it crops it, applies the night grade (a pure, tested function), and saves the background JPEG into `public/assets/art/` through a small dev-server endpoint. The painting is never altered: every stone stays in the background. No new dependencies. A view can now carry an `art` field. `ViewRenderer` draws that background in place of the grey sky, ground and layers, draws the fire on it, and falls back to grey shapes if an image is missing. An optional "front stones" overlay (a *copy* of the near stones laid over the fire's base) is supported but only used if the user picks it after a with/without comparison, and the user makes that cut-out with a remove-background tool. Every other view stays greybox.

The clearing switches to firelit versions of the images once the fire is lit, so the ring and ground pick up the fire's warm tones.

**Tech Stack:** Phaser 3.90, Vite 6 (dev server plugin), browser Canvas 2D for image prep, `node --test`.

**Spec:** `SPEC.md` ("Art direction", "Area 1 in detail", the playtest note that the ring doesn't read as tappable) and `docs/art-direction/art-process.md` ("How it works" step 5, "Style recipe").

## Global Constraints

- Screen is 1280×720 (`SCREEN` in `src/config/tuning.js`); all positions are in that space.
- Night grade values are the ones the user approved (art-process.md, "Night grade mock-up"): **keep 40% of the original colour**, **no extra darkening of the aspens**. Gradient stops, from dark to light: `#070D0E` at 0, `#152324` (Mid trees) at 0.35, `#223435` (Far trees) at 0.6, `#5A8582` at 1; luminance raised to the power 1.1 before mapping; the kept original colour is darkened to 0.32. Mist band `#A5D4F1` at 16% peak, and a vignette to 55% black at the corners.
- Every number lives in `src/config/tuning.js` or `src/config/palette.js` (greybox-architecture.md, "Rules for everyone").
- Game state changes only through `src/core/state.js`; pure rules stay Phaser-free and tested.
- No new npm dependencies. Ask the user before installing anything.
- The wisp stays at radius 14. The user decided to wait and recheck it on the phone with real art (art-process.md).
- `raw-art/` stays git-ignored. Only the prepared images in `public/assets/art/` are committed, and no private links go in any file.
- Commits are local only. The user pushes. Add credits to `CREDITS.md` in the same commit as the art.
- No new look-and-feel choices: anything that needs one (a highlight on the ring, new exit markers) is noted for the user, not built.

## Review Focus

1. **Running the dev server with `--host` (phone testing) exposes the save endpoint to the local network.** It must refuse anything not from this machine. Pinned by `isLoopback` tests in Task 2.
2. **A save name like `../../src/main.js` must never write outside `public/assets/art/`.** Pinned by `safeArtName` tests in Task 2.
3. **The raw photo's location data (GPS EXIF) must not end up in the repo.** Canvas re-encoding drops it. This is checked by a verification step in Task 2.
4. **A view whose image is missing or failed to load must still work** (grey shapes, all exits and the clearing tappable). Pinned by `resolveViewArt` tests in Task 3.
5. **The forward exit and its locked barrier must not sit on top of the ring** (the grey barrier in `LAYOUT.exits.forward` lands right on the ring's back stones). Pinned by the `exitRect` override test in Task 3 and the phone checklist in Task 5.

---

### Task 1: Night grade as a pure function

**Files:**
- Create: `src/art/nightGrade.js`
- Modify: `src/config/palette.js` (add `NIGHT_GRADE`)
- Test: `test/nightGrade.test.js`

**Interfaces:**
- Produces: `NIGHT_GRADE` in palette.js:
  ```js
  { stops: [[0, 0x070d0e], [0.35, 0x152324], [0.6, 0x223435], [1, 0x5a8582]],
    gamma: 1.1, keep: 0.4, keepDarken: 0.32,
    mist: { color: 0xa5d4f1, peakAlpha: 0.16, y0: 330, y1: 560 },
    vignette: { inner: 0.35, outer: 0.95, alpha: 0.55 } } // radii as fractions of the screen height, centred at (640, 396)
  ```
- Produces: `gradePixel(r, g, b, grade = NIGHT_GRADE) -> [r, g, b]` (integers 0–255). Luminance is `(0.2126r + 0.7152g + 0.0722b)/255`, `t = lum ** gamma`, mapped linearly between the stops; output is `map * (1 - keep) + original * keepDarken * keep`, rounded.
- Produces: `gradeImageData(data: Uint8ClampedArray, grade = NIGHT_GRADE) -> void` (in place; alpha untouched).

- [ ] **Step 1: Write the failing tests**

```js
test('black maps to the darkest stop, dimmed by keep', () => {
  assert.deepEqual(gradePixel(0, 0, 0), [4, 8, 8]);
});
test('white maps to the light stop plus the kept colour', () => {
  assert.deepEqual(gradePixel(255, 255, 255), [87, 112, 111]);
});
test('keep 0 is a pure gradient map', () => {
  assert.deepEqual(gradePixel(255, 255, 255, { ...NIGHT_GRADE, keep: 0 }), [0x5a, 0x85, 0x82]);
});
test('brighter input never gives darker output', () => {
  // for v from 0 to 255 step 5, the luminance of gradePixel(v, v, v) is non-decreasing
});
test('gold keeps a little warmth at keep 0.4', () => {
  const [r, , b] = gradePixel(226, 194, 70); // Aspen gold
  assert.ok(r > b);
});
test('gradeImageData leaves alpha alone', () => {
  const d = new Uint8ClampedArray([255, 255, 255, 7]);
  gradeImageData(d);
  assert.deepEqual([...d], [87, 112, 111, 7]);
});
```

- [ ] **Step 2: Run `npm test`.** Expected: the new tests FAIL (module not found); the 10 existing tests pass.
- [ ] **Step 3: Add `NIGHT_GRADE` and implement `gradePixel` and `gradeImageData`.**
- [ ] **Step 4: Run `npm test`.** Expected: all pass.
- [ ] **Step 5: Commit:** `Add the night grade as a pure, tested function`.

---

### Task 2: Art prep page and safe save endpoint

**Files:**
- Create: `tools/art/manifest.js`, `tools/art/safety.js`, `dev/art.html`, `dev/artPrep.js`
- Modify: `vite.config.js` (dev-only plugin), `src/art/nightGrade.js` (add `firelight`), `src/config/palette.js` (add `FIRE_LIGHT`)
- Create (output): `public/assets/art/a1-clearing.jpg`, `a1-clearing-lit.jpg`
- Modify: `CREDITS.md`
- Test: `test/artSafety.test.js`

**Interfaces:**
- Consumes: `gradeImageData`, `NIGHT_GRADE` (Task 1).
- Produces: `tools/art/manifest.js` exports `ART`:
  ```js
  export const ART = {
    'a1-clearing': {
      source: 'raw-art/Firefly_Gemini Flash_Remove the fire and the sticks, leave an empty ring of stones with grey ash and a few 659255.png',
      crop: { x: 0, y: 2400, w: 3584, h: 2016 }, // a 16:9 band around the ring, in source pixels (source is 3584x4800)
      // front: { source: 'raw-art/<user cut-out>.png' }  // added only if the user picks the overlay (Task 3, Step 8b)
      lit: { centre: [634, 500], radius: 420, strength: 0.55 }, // firelight; centre is the ring centre, checked in Step 6
    },
  };
  ```
  Outputs are always `<key>.jpg` (background, quality 0.88, 1280×720) and, when `front` is set, `<key>-front.png`: the user's cut-out (a PNG the same size as the source painting, transparent except for the front stones), put through the same crop and grade so it matches the background exactly. When `lit` is set, the page also saves `<key>-lit.jpg` (and `<key>-lit-front.png` if `front` is set): the same images with firelight added after the grade.
- Produces: in `src/art/nightGrade.js` (added in this task, tested): `firelight(r, g, b, dist, lit, fire = FIRE_LIGHT) -> [r, g, b]`. The light falls off as `(1 - dist / lit.radius)^2` (0 beyond the radius), times `lit.strength`. The warm colour blends from the fire heart `#F2A93B` near the centre to the fire `#D25A2A` at the edge, and it is scaled by the pixel's own brightness, so pale stones catch more light than dark ground. `FIRE_LIGHT = { heart: 0xf2a93b, edge: 0xd25a2a }` goes in palette.js (both are palette v2 colours).
- Produces: `tools/art/safety.js`: `safeArtName(name: string) -> boolean` (true only for `/^[a-z0-9-]+\.(jpg|png)$/`) and `isLoopback(address: string) -> boolean` (true for `127.0.0.1`, `::1`, `::ffff:127.0.0.1`).
- Produces: dev endpoint `POST /__art/save?name=<file>`. The body is the image bytes. It writes to `public/assets/art/<file>` and answers 403 if `!isLoopback(req.socket.remoteAddress)`, 400 if `!safeArtName(name)`, and 413 above 20 MB. The plugin uses `apply: 'serve'`, so it is never in a build.

- [ ] **Step 1: Write the failing tests**

```js
test('safeArtName accepts plain art names only', () => {
  assert.equal(safeArtName('a1-clearing.jpg'), true);
  assert.equal(safeArtName('a1-clearing-front.png'), true);
  for (const bad of ['../x.png', 'a/b.png', 'x.js', 'X.png', '.png', 'a1.jpg/..', '']) assert.equal(safeArtName(bad), false, bad);
});
test('isLoopback only trusts this machine', () => {
  for (const ok of ['127.0.0.1', '::1', '::ffff:127.0.0.1']) assert.equal(isLoopback(ok), true, ok);
  for (const no of ['192.168.1.20', '::ffff:192.168.1.20', '10.0.0.5', '', undefined]) assert.equal(isLoopback(no), false, String(no));
});
test('firelight warms near the fire and fades to nothing at the radius', () => {
  const lit = { centre: [0, 0], radius: 100, strength: 0.55 };
  const near = firelight(120, 120, 120, 0, lit);
  assert.ok(near[0] > 120 && near[0] > near[2]); // warmer: more red than blue
  assert.deepEqual(firelight(120, 120, 120, 100, lit), [120, 120, 120]);
  assert.deepEqual(firelight(120, 120, 120, 250, lit), [120, 120, 120]);
  const pale = firelight(200, 200, 200, 20, lit)[0] - 200, dark = firelight(30, 30, 30, 20, lit)[0] - 30;
  assert.ok(pale > dark); // pale stones catch more light than dark ground
});
test('every manifest crop is 16:9 and inside its source size', () => {
  // ART['a1-clearing'].crop: w / h equals 16 / 9 within 0.5%, and y + h <= 4800
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL (module not found).
- [ ] **Step 3: Implement `safety.js`, `firelight` and `FIRE_LIGHT`, the manifest (no `front` entry), and the Vite plugin.**
- [ ] **Step 4: Run `npm test`.** Expected: all pass.
- [ ] **Step 5: Build the prep page.** `dev/art.html` loads `dev/artPrep.js`, which, for each `ART` entry, loads `/<source>`, draws the crop scaled to 1280×720, calls `gradeImageData`, then draws the mist band and vignette from `NIGHT_GRADE` (the same as `/private/tmp/claude-501/s/022881742092/scratchpad/style/night3.html`, which produced the approved mock-up). It shows each result and has a "Save" button that POSTs every output file for that entry. Run `npm run dev`, open `/dev/art.html`, save, and compare `a1-clearing.jpg` with the approved mock-up `night-ring.png` (same look, no wisp).
- [ ] **Step 5b: Firelit versions.** With `lit` set, the page also saves `a1-clearing-lit.jpg` (firelight applied per pixel after the grade, by distance from `lit.centre`). Show them to the user next to the unlit images. The firelight strength and radius are a look choice: offer two or three strengths and let the user pick before Task 3.
- [ ] **Step 6: Check the ring centre.** Look at `a1-clearing.jpg` and correct `lit.centre` if the ring's centre isn't near (634, 500). Re-save.
- [ ] **Step 7: Check that no location data was saved.** Run `mdls -name kMDItemLatitude -name kMDItemLongitude public/assets/art/*`. Expected: `(null)` for every file.
- [ ] **Step 8: Add credits.** In `CREDITS.md`, "Art": `a1-clearing` is the user's own photo (`Campfire2.jpg`), restyled with Adobe Firefly using Google Gemini 3.1 (Nano Banana 2), fire removed with the same model, night grade made in code. Fill in only what's known; leave the name placeholder alone.
- [ ] **Step 9: Run `npm test`, then commit:** `Add the art prep page and the first clearing images`.

---

### Task 3: Views with art in the renderer

**Files:**
- Create: `src/shared/viewArt.js`
- Modify: `src/shared/ViewRenderer.js`, `src/scenes/AreaScene.js` (the 3 call sites of `exitCentre` and `clearingCentre`), `src/scenes/BootScene.js` (preload), `src/core/validateWorld.js`, `src/data/world.js` (`a1-clearing`), `src/config/tuning.js`
- Test: `test/viewArt.test.js`, `test/world.test.js`

**Interfaces:**
- Consumes: the files from Task 2 (keys `a1-clearing`, `a1-clearing-lit`).
- Produces: the view field `art`:
  ```js
  art: { key: 'a1-clearing', lit: true, front: false,   // front only after Step 8b
         target: { x, y, w, h },          // the ring's tap area and fire position; measured on a1-clearing.jpg
         exits: { forward: { x, y, w, h } } } // optional per-view exit boxes, overriding LAYOUT.exits
  ```
- Produces: in `src/shared/viewArt.js` (Phaser-free):
  - `resolveViewArt(view, hasTexture: (key) => boolean) -> { bg: string, front: string|null } | null`. It returns null when the view has no `art` or its background texture is missing. `front` is `key + '-front'` when `art.front` is set and that texture exists.
  - `exitRect(view, dir) -> {x, y, w, h} | undefined`: `view.art?.exits?.[dir] ?? LAYOUT.exits[dir]`.
  - `clearingRect(view) -> {x, y, w, h}`: `view.art?.target ?? LAYOUT.clearingTarget`.
- Changes: `exitCentre(dir)` becomes `exitCentre(view, dir)` and `clearingCentre()` becomes `clearingCentre(view)`, both built on the helpers above. `renderView` uses `exitRect` and `clearingRect` everywhere it read `LAYOUT.exits` and `LAYOUT.clearingTarget`.
- Changes: `resolveViewArt(view, hasTexture, lit = false)`. When `lit` is true and `art.lit` is set, it uses `key + '-lit'` and `key + '-lit-front'`, falling back to the unlit images if those textures are missing.
- Produces: `artImages(world) -> [{ key, url }]` in `viewArt.js` (one per background and front, plus the lit pair when `art.lit` is set; `url` = `assets/art/<key>.jpg|png`), used by Boot's `preload()`.

- [ ] **Step 1: Write the failing tests**

```js
test('no art, or a missing background, means greybox', () => {
  assert.equal(resolveViewArt({ id: 'v' }, () => true), null);
  assert.equal(resolveViewArt({ id: 'v', art: { key: 'k' } }, () => false), null);
});
test('the front cut-out is used only if it loaded', () => {
  const v = { art: { key: 'k', front: true } };
  assert.deepEqual(resolveViewArt(v, () => true), { bg: 'k', front: 'k-front' });
  assert.deepEqual(resolveViewArt(v, (k) => k === 'k'), { bg: 'k', front: null });
});
test('a lit clearing uses the firelit images, falling back to unlit', () => {
  const v = { art: { key: 'k', front: true, lit: true } };
  assert.deepEqual(resolveViewArt(v, () => true, true), { bg: 'k-lit', front: 'k-lit-front' });
  assert.deepEqual(resolveViewArt(v, (k) => !k.includes('lit'), true), { bg: 'k', front: 'k-front' });
  assert.deepEqual(resolveViewArt({ art: { key: 'k' } }, () => true, true), { bg: 'k', front: null });
});
test('art exits and target override the layout', () => {
  const v = { art: { key: 'k', target: { x: 1, y: 2, w: 3, h: 4 }, exits: { forward: { x: 5, y: 6, w: 7, h: 8 } } } };
  assert.deepEqual(exitRect(v, 'forward'), { x: 5, y: 6, w: 7, h: 8 });
  assert.deepEqual(exitRect(v, 'back'), LAYOUT.exits.back);
  assert.deepEqual(clearingRect(v), { x: 1, y: 2, w: 3, h: 4 });
  assert.deepEqual(clearingRect({}), LAYOUT.clearingTarget);
});
test('artImages lists each background and front once', () => {
  // for WORLD (no front overlay yet): exactly a1-clearing.jpg and a1-clearing-lit.jpg
});
// In world.test.js:
test('every art file the world names exists', () => {
  // for each artImages(WORLD) entry, fs.existsSync('public/' + url)
});
test('validateWorld rejects bad art', () => {
  // a copy of WORLD whose a1-clearing.art.exits has an 'up' key, and one whose art.key is '../x',
  // each give at least one error mentioning 'a1-clearing'
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement `viewArt.js` and the `validateWorld` checks** (`art.key` matches `/^[a-z0-9-]+$/`; `art.exits` keys are in `DIRS`; `target` and exit boxes have numeric `x, y, w, h` inside the screen).
- [ ] **Step 4: Set `a1-clearing.art`.** Use `key: 'a1-clearing', lit: true` (no `front` yet). Measure `target` on `a1-clearing.jpg` so it covers the ring's ash bed and inner stones; the ring centre is near (634, 500). Choose `exits.forward` in the trees above the ring, clear of the ring's back stones (about y 120–300). Leave `layers` as they are: they're the fallback.
- [ ] **Step 5: Run `npm test`.** Expected: all pass.
- [ ] **Step 6: Render art views.** In `renderView`, call `resolveViewArt(view, key => scene.textures.exists(key), spec.clearingDone)`, so the clearing switches to the firelit images once the fire is lit. When it returns art, draw the background image at (0, 0) instead of the sky, ground and layers. In `drawClearing`, use `clearingRect(view)`. When the view has art, the target is an invisible interactive zone, not a grey ellipse. Draw the lit fire (and a glow, Step 7) at the target centre. If `resolveViewArt` returns a `front`, add it over the fire. Exits, the locked barrier, items and the view label stay as they are. Boot loads `artImages(WORLD)` in `preload()`. A failed load just leaves the texture missing, which `resolveViewArt` treats as greybox.
- [ ] **Step 7: A living glow on top.** The firelit images carry the warm tones. Add `FIRE.finalFire.glow = { radius: 220, perExtraFuel: 40, alpha: 0.2, flickerScale: 0.06, flickerPeriodSec: 0.9 }` in tuning.js, and in art views draw a soft additive glow in `FIRE_COLOR` at the target centre, above everything else in the view's art, that flickers slightly. Extra fuel makes it larger (visual only, as in SPEC.md).
- [ ] **Step 8: Check it in the browser.** Run `npm run dev` and open `/?view=a1-clearing&kit=1`, then `/?view=a1-clearing&skills=flame`. Expected: the painted clearing at night. Tapping the ring starts the fire scene. With the skill, the clearing switches to the firelit image, the fire sits in the ring, and the forward exit is above the ring. Then open `/?view=a1-path`: still greybox. Take headless screenshots of both clearing states for the user.
- [ ] **Step 8b: With or without the front stones (the user decides).** Make two screenshots of the lit clearing: the fire as drawn, and a quick mock with a rough copy of the front stones over the fire's base. Show both to the user. Only if they pick "with": they make the cut-out from the empty-ring painting with a remove-background tool and put it in `raw-art/`; add `front: { source }` to the manifest and `front: true` to the view, re-save on the prep page, and update the `artImages` test to list the front files.
- [ ] **Step 9: Run `npm test`, then commit:** `Draw the first clearing from the painted art`.

---

### Task 4: Docs

**Files:**
- Modify: `docs/greybox-architecture.md`, `docs/art-direction/art-process.md`, `CLAUDE.md`

- [ ] **Step 1: greybox-architecture.md.** Change "Grey shapes only" to allow images in views with an `art` field. Add an "Art views" section: the `art` field, `viewArt.js`, the prep page `/dev/art.html`, the manifest, and the rule that `layers` stay as the fallback. Update the `exitCentre` and `clearingCentre` signatures.
- [ ] **Step 2: art-process.md.** Record the prep pipeline (crop, grade and firelight in `/dev/art.html`, plus the optional front-stones overlay and the user's with/without decision), and replace "Next step" with the phone test. Add a **"Fire reference"** section for the future painted fire, comparing the user's real fire photos (`Campfire.jpg`, `Campfire2.jpg`) with their painted versions: flame shapes (tall licking tongues versus flat painted strokes), the colours from the heart to the tips, how the light falls on stones and ground, the embers and the ash. Look at all four images and write down what's true of them, not what's assumed. This is notes only: no fire art is built in this plan.
- [ ] **Step 3: CLAUDE.md.** Update "Where we are": the first clearing has art; waiting on the user's phone test.
- [ ] **Step 4: Commit:** `Document art views and the prep page`.

---

### Task 5: The user's phone test

No code. Run `npm run dev -- --host`, give the user the phone URL, and give them this checklist. Wait for the results before calling the work done.

1. **Open** `<phone URL>/?view=a1-path&kit=1` and walk forward into the clearing. **Expected:** the painted ring at night. **Report:** does the ring look like something to tap, without any hint?
2. **Look at the wisp in the clearing.** **Report:** too big, too small, or right? (It's radius 14. The mock-up the user liked was 9.)
3. **Tap the ring.** **Expected:** the fire mini-game (still grey). Finish it. **Expected:** back in the clearing, the ring and the ground around it turn warm with firelight, the fire burns in the ring (with the front stones over its base only if you picked that), and the glow flickers gently. **Report:** does the fire read as the brightest, warmest thing, and does the firelight on the stones look right?
4. **Check the way on.** **Expected:** the forward exit and the barrier (before the fire) sit in the trees, not on the ring. **Report:** anything overlapping or hard to tap?
5. **Phone at low brightness and outdoors.** **Report:** can you still find the ring and the wisp?
6. **Walk back to `a1-path`.** **Expected:** greybox as before, nothing broken.

Write the results and any decisions into art-process.md and SPEC.md, then commit.

## Out of scope (for this plan)

- The fire mini-game scene (`FireScene`) stays grey. Painting it comes after this test.
- Painted or animated flames. The lit fire is still the greybox flame shape, now inside the firelit ring. The "Fire reference" notes (Task 4) prepare for painting it.
- The forest edge (`a1-edge`) and every other view stay greybox. The forest edge needs a sky cut-out and drawn stars, which is a later plan.
- Drifting mist, swaying plants and parallax drift. The mist is baked into the image for now.
- Restyling the exit boxes, the locked barrier, item markers or the view label on art. Any new look for these goes to the user as a shortlist.

## Estimate

About 150k–250k tokens in total: Task 2 (prep page and tracing) and Task 3 (renderer) take most of it.
