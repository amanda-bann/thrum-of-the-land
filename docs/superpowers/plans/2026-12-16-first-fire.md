# The First Fire Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the teepee fire in the painted clearing's ring, from the first tinder to a flickering fire that warms the stones, and put it out before leaving (dirt and water, stir, feel), with stand-ins wherever the user's photos and painted flames don't exist yet.

**Architecture:** The fire-building stays its own scene (`FireScene`), but it draws the painted clearing at exactly the same place, so moving between walking and building reads as staying put. One shared drawing module (`FireView`) draws the ring's contents (pieces, ember, flames, glow, firelight) for both the fire scene and the walking scene, driven by a pure, tested `fireLook()` that turns the fire's state into what to show. A new pure rule set (`putOutRules`) drives putting the fire out, as a second mode of `FireScene`. Art comes from the prep page, which gains transparent cut-out support, plus a dev page that exports flame frames from the user's video.

**Tech Stack:** Phaser 3.90, Vite 6 (dev-only save endpoint), Canvas 2D on dev pages, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-16-first-fire-design.md` (approved), plus `SPEC.md` ("Jam priority", "Area 1 in detail").

## Global Constraints

- 1280×720; one pointer input (mouse and touch); landscape phones.
- **The five build steps and their rules and timing stay exactly as they are** (`src/core/fireRules.js`, `FIRE` in tuning.js). Only how they're drawn changes.
- Nothing can fail and nothing is timed against the player. That includes putting the fire out.
- **Never leave a fire untended:** while the teepee burns, the clearing's exits are closed; the only way on is to put it out. The Swedish torch rule (never put out) belongs to a later plan.
- Palette v2: fire `#D25A2A` (`FIRE_COLOR`), heart `#F2A93B` (`FIRE_LIGHT.heart`), wisp blue for the ring hint. Flames are never night-graded; pieces (tinder, sticks, flint, shovel, pail) are.
- Every number goes in `src/config/tuning.js` or `src/config/palette.js`. Pure rules stay Phaser-free and tested.
- No new npm dependencies. The user's photos and video stay in `raw-art/` (git-ignored). **Only frames from the first 10 seconds of `raw-art/IMG_8156.MOV` are ever exported**, because later frames show the campsite and a person.
- Credits go in `CREDITS.md` in the same commit as any asset. Commits are local, on branch `first-clearing-art`. The user pushes.
- Look-and-feel choices still open (the way on, the firelight strength, the flame frames, the prompts' look) are left as they are now and listed for the user, not decided here.

## Review Focus

1. **Leaving the clearing while the fire burns must be impossible by any route** (exits, the wisp's guidance, a dev shortcut into another view does not count). Pinned by the `exitsOf` and `guide` tests in Task 1.
2. **Putting the fire out must never get stuck:** a hold released by lifting the finger anywhere, switching apps or blurring the window ends the hold, and progress from a released hold is kept. Pinned by the put-out rule tests in Task 1 and the blur/hidden wiring in Task 6.
3. **The frame exporter must never write a frame past 10 seconds** of the video, whatever the URL asks. Pinned by the `frameTimes` test in Task 3.
4. **Missing art never breaks a scene:** no cut-out, no flame frames, or no clearing image means stand-ins and grey shapes, not a crash. Pinned by the `pickFlames` and `resolveViewArt` tests (Tasks 4 and 5).
5. **The save endpoint only writes to its two known folders,** with plain names, from the prep pages on this computer. Pinned by the `artTarget` tests in Task 2.

---

### Task 1: The fire's states, and the put-out rules

**Files:**
- Create: `src/core/putOutRules.js`
- Modify: `src/core/state.js`, `src/config/tuning.js` (add `PUT_OUT`)
- Test: `test/putOut.test.js`, `test/core.test.js`, `test/world.test.js`

**Interfaces:**
- Produces: `PUT_OUT = { steps: ['dirt', 'water', 'stir', 'feel'], rounds: 2, stirHoldSec: 1.2, feelHoldSec: 1.0 }` in tuning.js. Two rounds, so the first feel always finds warmth and teaches "repeat until cold".
- Produces (`putOutRules.js`):
  - `createPutOut() -> { step: 'dirt', round: 1, holding: false, held: 0, warmFelt: false, done: false }`
  - `putOutTap(p) -> boolean`: advances `dirt → water → stir` (taps); false on the hold steps or when done.
  - `putOutHoldStart(p) -> boolean`, `putOutHoldEnd(p) -> void` (stir and feel are holds; releasing keeps `held`).
  - `putOutTick(p, cfg, dtSec) -> void`: while holding, adds to `held`. Stir completes at `cfg.stirHoldSec` (to `feel`, `held` reset). Feel completes at `cfg.feelHoldSec`: if `round < cfg.rounds`, then `warmFelt = true`, `round++`, `step = 'dirt'`; otherwise `done = true`.
  - `heatOf(p, cfg) -> number` from 1 down to 0 (0 exactly when done), for drawing the steam and the dying glow.
- Produces (`state.js`): a new field `fireOut: false`; `markFireOut(state)`; `fireStateOf(state) -> 'none' | 'burning' | 'out'` (`burning` = `fireLit && !fireOut`). `exitsOf` returns `{}` for the area 1 clearing while burning. `guide` returns `{ putOut: true }` in the area 1 clearing while burning, before anything else.

- [ ] **Step 1: Write the failing tests**

```js
// test/putOut.test.js
test('dirt and water are taps, stir and feel are holds', () => {
  const p = createPutOut();
  assert.equal(putOutTap(p), true); assert.equal(p.step, 'water');
  assert.equal(putOutTap(p), true); assert.equal(p.step, 'stir');
  assert.equal(putOutTap(p), false);
});
test('the first feel finds warmth and sends you round again', () => {
  // dirt, water, hold stir for 1.2 s, hold feel for 1.0 s:
  // step is 'dirt', round 2, warmFelt true, done false
});
test('the second round puts it out, and heat reaches 0', () => {
  // two full rounds: done true, heatOf(p, PUT_OUT) === 0; heatOf only ever falls
});
test('letting go keeps the stirring done so far', () => {
  // hold stir 0.6 s, release, hold 0.6 s more: step becomes 'feel'
});
// test/core.test.js (with the existing fixture W, clearing 'e')
test('a burning fire closes the clearing and the wisp asks you to put it out', () => {
  // s at 'e', fireLit true: fireStateOf(s) === 'burning', exitsOf(s, W) deep-equals {},
  // guide(s, W, RULES) deep-equals { putOut: true }; after markFireOut: fireStateOf === 'out' and exitsOf has back: 'c'
});
// test/world.test.js: the "following the wisp alone" journey handles g.putOut by calling S.markFireOut(s)
```

- [ ] **Step 2: Run `npm test`.** Expected: the new tests FAIL; the journey test FAILS once `guide` returns `putOut` (until the test handles it).
- [ ] **Step 3: Implement `putOutRules.js`, `PUT_OUT` and the state changes.**
- [ ] **Step 4: Run `npm test`.** Expected: all pass.
- [ ] **Step 5: Commit:** `Add the fire's states and the rules for putting it out`.

---

### Task 2: Cut-outs on the prep page, and a safe second save folder

**Files:**
- Create: `src/art/cutout.js`
- Modify: `tools/art/safety.js`, `tools/art/manifest.js`, `vite.config.js`, `dev/artPrep.js`, `dev/art.html`
- Test: `test/cutout.test.js`, `test/artSafety.test.js`

**Interfaces:**
- Produces (`cutout.js`, pure):
  - `alphaBounds(data, w, h, threshold = 8) -> { x, y, w, h } | null`: the box around pixels with alpha above the threshold.
  - `fitHeight(w, h, targetH) -> { w, h }`: rounded, keeping the aspect.
- Produces (`safety.js`): `artTarget(dir, name) -> string | null`. `dir` is `'art'` (to `public/assets/art/`) or `'frames'` (to `raw-art/flame-frames/`), and `name` must pass `safeArtName`. Anything else gives null. The endpoint takes `?dir=` (default `art`) and uses `artTarget`.
- Produces (`manifest.js`): `PIECES`, each `{ source: 'raw-art/cutouts/<file>.png', height, grade }`. Keys: `tinder-bed`, `twig`, `cone`, `stick`, `flint`, `dirt-pile`, `pail`. Flames: `flame-1` … `flame-6` with `grade: false`. Entries are added as the user's files arrive; the page skips any whose source is missing.
- The page, for each piece: load, trim to `alphaBounds`, scale with `fitHeight`, night-grade only if `grade` (`gradeImageData` already leaves alpha alone), save `<key>.png` to `art`.

- [ ] **Step 1: Write the failing tests**

```js
test('alphaBounds finds the visible part of a cut-out', () => {
  // 4x3 transparent image with one opaque pixel at (2, 1): { x: 2, y: 1, w: 1, h: 1 }
});
test('alphaBounds of a fully transparent image is null', () => {});
test('fitHeight keeps the aspect', () => {
  assert.deepEqual(fitHeight(400, 200, 100), { w: 200, h: 100 });
});
test('artTarget maps only the two folders, with plain names', () => {
  // artTarget('art', 'a.png') ends with 'public/assets/art/a.png'
  // artTarget('frames', 'f-1.png') ends with 'raw-art/flame-frames/f-1.png'
  // null for ('../x', 'a.png'), ('src', 'a.png'), ('art', '../a.png'), (undefined, 'a.png')
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL (module missing).
- [ ] **Step 3: Implement `cutout.js`, `artTarget`, the endpoint's `dir`, and the page's piece handling.**
- [ ] **Step 4: Run `npm test`, then probe the endpoint on a dev server on a spare port:** `?dir=../src` gives 400, `?dir=frames&name=x.png` from curl gives 403 (no same-origin header). Stop the server. Expected: as stated.
- [ ] **Step 5: Commit:** `Teach the prep page to make cut-outs`.

---

### Task 3: Flame frames from the user's video

**Files:**
- Create: `dev/frames.html`, `dev/framesExport.js`
- Modify: `tools/art/manifest.js` (add `FRAME_SOURCE`)
- Test: `test/frames.test.js`

**Interfaces:**
- Produces: `FRAME_SOURCE = { file: 'raw-art/IMG_8156.MOV', maxSec: 10 }`.
- Produces (pure, in `tools/art/manifest.js` or a small `tools/art/frames.js`): `frameTimes(from, to, step, maxSec) -> number[]`. The times from `from`, every `step`, never past `min(to, maxSec)`, rounded to 0.1 s.
- The page loads the video, seeks to each time, draws the full-size frame, shows a contact sheet with the times, and offers "Save" for each frame (to `frames`, named `flame-src-<tenths>.png`, e.g. `flame-src-034.png` for 3.4 s). HEVC seeking is slow headless: the page waits on `seeked` for each frame.

- [ ] **Step 1: Write the failing test**

```js
test('frameTimes never goes past the fire part of the video', () => {
  assert.deepEqual(frameTimes(0, 60, 2.5, 10), [0, 2.5, 5, 7.5, 10]);
  assert.deepEqual(frameTimes(8, 9, 0.5, 10), [8, 8.5, 9]);
  assert.deepEqual(frameTimes(12, 20, 1, 10), []);
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement `frameTimes`, the page and the export.**
- [ ] **Step 4: Run `npm test`. Then export frames every 0.5 s from 0 to 10 s and make a contact sheet of them** for the user, in the scratchpad (not the repo). Expected: about 20 frames in `raw-art/flame-frames/`, all from the fire part, none showing the campsite.
- [ ] **Step 5: Commit:** `Add a dev page that exports flame frames from the fire video`.

---

### Task 4: What the fire looks like, and the shared fire drawing

**Files:**
- Create: `src/core/fireLook.js`, `src/shared/FireView.js`
- Modify: `src/config/tuning.js` (`FIRE.look`), `src/config/palette.js` (a stand-in flame colour pair if needed: use `FIRE_LIGHT` first)
- Test: `test/fireLook.test.js`

**Interfaces:**
- Produces (`fireLook.js`, pure): `fireLook(f, cfg) -> { tinder: boolean, kindling: number, ember: number, flame: number, light: number, fuel: number }` where `f` is a `fireRules` fire, or the snapshot `{ done: true, extraFuel }` for a finished fire.
  - `tinder`: past the tinder step. `kindling`: twigs placed (0..`FIRE.kindlingTaps`). `fuel`: sticks added.
  - `ember` (0..1): 0 before the spark, the breath meter's share of `catchAt` during breathing, 1 after the catch.
  - `flame` (0..1+): 0 before the catch; `cfg.look.catchFlame` (0.25) at the catch; rising evenly to 1 with fuel; done = 1 + `extraFuel * cfg.look.perExtraFuel` (0.15).
  - `light` (0..1): `min(1, flame)`, for blending in the firelit painting.
- Produces: `pickFlames(keys, hasTexture) -> string[] | null`: the flame keys whose textures exist, or null (use the stand-in).
- Produces (`FireView.js`, Phaser): `new FireView(scene, ring, { depth })` with `ring = clearingRect(view)`; `.setLook(look)` (pieces, ember, flames and glow follow it; size changes tween over `FIRE.view.fire.growMs`), `.setHeat(h)` for putting out (flames shrink to nothing, steam rises, the ash darkens as `h` falls), `.update(time, delta)` (the flicker), `.destroy()` (stops every tween it started, using `flickerUntilDestroyed` or `killTweensOf`).
  - **Pieces:** a cut-out image when its texture exists (keys from `PIECES`), otherwise today's grey shape, scaled to the painted ring (the painted ring's target is 520 wide; today's shapes assume a 280-wide ring, so scale by `ring.w / FIRE.layout.ring.w`).
  - **Flames:** with `pickFlames` keys, two layers cycling through the frames at different speeds, blending, with a gentle sway and flicker in scale. Without them, a **stand-in**: a soft teardrop flame drawn in code (like the wisp's texture) in `FIRE_LIGHT.heart` with `FIRE_COLOR` edges, two layers flickering. Both get the additive glow and a few rising sparks.

- [ ] **Step 1: Write the failing tests**

```js
test('no fire before the spark, an ember while breathing', () => {
  // a fresh createFire(...): every field 0/false. In the breath step with meter = catchAt / 2: ember 0.5, flame 0
});
test('the catch lights a small flame, fuel grows it to full', () => {
  // in the feed step with 0 fuel added: flame 0.25; with all fuel added: flame 1, light 1
});
test('a finished fire is bigger with extra fuel, but light stays at 1', () => {
  assert.ok(Math.abs(fireLook({ done: true, extraFuel: 2 }, FIRE).flame - 1.3) < 1e-9);
  assert.equal(fireLook({ done: true, extraFuel: 2 }, FIRE).light, 1);
});
test('pickFlames uses only the frames that loaded, or the stand-in', () => {
  assert.deepEqual(pickFlames(['flame-1', 'flame-2'], (k) => k === 'flame-2'), ['flame-2']);
  assert.equal(pickFlames(['flame-1'], () => false), null);
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement `fireLook`, `pickFlames` and `FireView`.**
- [ ] **Step 4: Run `npm test`.** Expected: all pass.
- [ ] **Step 5: Commit:** `Add the shared fire drawing, with a stand-in flame`.

---

### Task 5: Building the fire in the painted clearing

**Files:**
- Modify: `src/scenes/FireScene.js`, `src/scenes/AreaScene.js`, `src/config/tuning.js`
- Test: `test/viewArt.test.js` (if `resolveViewArt` changes), manual checks with screenshots

**Interfaces:**
- Consumes: `FireView`, `fireLook` (Task 4); `fireStateOf` (Task 1); `resolveViewArt`, `clearingRect` (existing).
- `FireScene.create(data)` takes `{ areaId, mode: 'build' | 'putOut' }` (default `'build'`).
- **Backdrop:** when the clearing has art, draw the unlit painting, then the firelit painting on top with alpha = `fireLook(...).light` (tweened as the look changes). Otherwise today's grey backdrop. The ring is `clearingRect(clearing view)`, replacing `FIRE.layout.ring` for positions when there's art.
- **The pieces, ember and flames** come from one `FireView`, fed `fireLook(this.f, FIRE)` in `refresh()` and each frame during breathing. The old triangle, the tinder ellipse, the stick lines, the ember circles and `litGlow` are removed; the ghost "next stick" outline stays (as a FireView option) until the prompts' look is decided.
- **The spark bar, the breath meter and the text hints stay** as they are, moved so they don't cover the ring: the spark bar above the ring, the meter at the right edge. Positions in `FIRE.layout`.
- **Switching between walking and building:** the walking scene fades out only its wisp, exits and ring hint (`FADE.viewOutMs`), then starts `Fire` **with no camera fade**. `FireScene` likewise starts without a fade, and when it's done, it starts `Area1` without a fade. Both scenes draw the same painting at the same place, so it reads as staying in the clearing. Greybox clearings keep today's fades.
- On `finish()`: `markFireLit`, hold `V.holdLitMs`, then back to `Area1`.

- [ ] **Step 1: Run the dev server on a spare port and screenshot, using the headless fade workaround** (set `cam.fadeIn(1)` temporarily in both scenes, then revert): `/?start=Fire&kit=1&view=a1-clearing&step=` for `tinder`, `kindling`, `spark`, `breath` (with `&hold=1`), `feed` and `done`. Expected before the change: the grey screen.
- [ ] **Step 2: Implement the backdrop, `FireView`, the moved bars and the no-fade switching.**
- [ ] **Step 3: Repeat the screenshots.** Expected: every step on the painted clearing at the same place, the stand-in flame growing from `feed` to `done`, the firelit stones fading in with it, and nothing covering the ring. Revert the fade workaround (`git diff` shows no `fadeIn(1)`).
- [ ] **Step 4: Run `npm test`** (all pass) **and commit:** `Build the fire in the painted clearing`.

---

### Task 6: Putting the fire out

**Files:**
- Modify: `src/scenes/FireScene.js`, `src/scenes/AreaScene.js`, `src/shared/ViewRenderer.js`, `src/shared/FireView.js`, `src/config/tuning.js`

**Interfaces:**
- Consumes: `putOutRules`, `PUT_OUT`, `markFireOut`, `fireStateOf` (Task 1); `FireView.setHeat` (Task 4).
- **In the walking scene while burning:** the clearing shows the fire (a `FireView` fed `fireLook({ done: true, extraFuel })`) on the firelit painting, there are no exits, and tapping the fire, or following the wisp (`guide` gives `putOut`, so the wisp points at the ring), starts `Fire` with `mode: 'putOut'` (same no-fade switch). After it's out: the unlit painting with a cold, dark, wet ash bed in the ring (`FireView` at heat 0), the exits back, and the ring not tappable.
- **`FireScene` in `putOut` mode:** the dirt pile with its shovel and the pail sit beside the ring (cut-outs `dirt-pile` and `pail` when they exist, grey shapes otherwise; positions in `FIRE.putOutLayout`, left and right of the ring). The steps:
  1. **dirt:** tap the dirt pile: a scoop arcs onto the fire.
  2. **water:** tap the pail: water pours on, and steam rises.
  3. **stir:** press and hold anywhere: the stick stirs the slurry. Progress keeps when you let go.
  4. **feel:** press and hold: a hand outline hovers over the ashes. Round 1 ends with a soft warm pulse ("still warm") and goes back to dirt. Round 2 ends cold: the steam stops, `markFireOut`, `changed()`, hold briefly, back to `Area1`.
  - The fire visibly dies through the steps (`FireView.setHeat(heatOf(...))`), and the firelit painting fades out with the heat.
  - Holds end on pointer up anywhere, `pointerupoutside`, window blur and the page being hidden (the same wiring the breath step uses).
  - Text hints, like the build steps: "tap the dirt to shovel it on", "tap the pail to pour water", "press and hold to stir", "press and hold to feel for heat", "still warm: more dirt and water", "cold: it's out".

- [ ] **Step 1: Screenshot `/?view=a1-clearing&skills=flame` (fade workaround).** Expected before the change: the old lit clearing with an exit.
- [ ] **Step 2: Implement the walking scene's fire states and the put-out mode.** Add a dev shortcut, `&out=1` (fire out), in Boot's dev parameters, with `&skills=flame` meaning lit and burning.
- [ ] **Step 3: Screenshot** `/?view=a1-clearing&skills=flame` (burning, no exits), `/?start=Fire&mode=putOut&skills=flame&view=a1-clearing` (put-out mode at the dirt step), and `/?view=a1-clearing&skills=flame&out=1` (cold ash, exits back). Expected: as stated. Revert the fade workaround.
- [ ] **Step 4: Run `npm test`** (all pass, including the journey) **and commit:** `Put the fire out before leaving: dirt and water, stir, feel`.

---

### Task 7: Docs and the user's phone test

**Files:**
- Modify: `docs/greybox-architecture.md`, `docs/art-direction/art-process.md`, `SPEC.md` (the five steps now play in the ring; putting out), `CLAUDE.md`, `CREDITS.md` (only if art went in)

- [ ] **Step 1: Docs.** greybox-architecture.md: the scene flow (`Fire` modes, the no-fade switch on art), `FireView` and `fireLook`, the put-out rules, the new dev parameters, the frame exporter and its 10-second limit, and cut-outs on the prep page. art-process.md: how the user's cut-outs and flame frames flow in (put PNGs in `raw-art/cutouts/`; flame frames come from `raw-art/flame-frames/`). CLAUDE.md "Where we are".
- [ ] **Step 2: Run `npm test` and `npx vite build`.** Expected: all pass; the build has no dev pages or `raw-art` files.
- [ ] **Step 3: Commit:** `Document the fire in the ring and putting it out`.
- [ ] **Step 4: The user's phone test.** Start `npm run dev -- --host`, give the user the URL and this checklist, and wait for the results:
  1. `/?view=a1-path&kit=1`, walk into the clearing, tap the glowing ring. **Expected:** you stay in the painted clearing; the steps happen in the ring. **Report:** does it feel like the same place?
  2. Build the fire. **Expected:** tinder, twigs, spark, breath, then the flames grow with each stick while the stones warm. **Report:** does the stand-in flame sit in the ring? Do the bars or hints cover anything?
  3. After the fire, try to walk away. **Expected:** no exits; the wisp points at the fire. **Report:** is it clear you need to put it out?
  4. Put it out. **Expected:** dirt, water, stir, feel; "still warm" the first time; then cold. **Report:** does it teach drown-stir-feel the way you'd want? Anything to change in the wording?
  5. Walk out and back. **Expected:** a cold, dark ash bed; exits back.
  6. Pick: the firelight strength (0.6 / 0.8 / 1), and look at the flame-frame contact sheet to choose 4–6 frames to paint.

## Out of scope

- Painted flames themselves (the user paints the chosen frames; dropping them in is a manifest entry and a prep-page save, no code).
- The log cabin, the Swedish torch, the hatchet, re-gathering, and the tea ending: the next plans.
- Sound, and the look of the prompts and of the way on: shortlists for the user.

## Estimate

About 400k–600k tokens: Tasks 4–6 (drawing, the scene changes and putting out) carry most of it.
