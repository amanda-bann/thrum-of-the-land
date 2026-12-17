# First Fire Playtest Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix what the user's phone test of the first fire (2026-12-17) turned up: a blue marker in the ring, the wisp kept out of the flames, a cold ring that looks like the painting again, embers that show the heat, a green glow on the way on, and a shovel that can take the user's photo.

**Architecture:** Each fix is a small change to the shared drawing code (`ViewRenderer`, `FireView`, `Wisp`) or the fire scene, with any rule that can be pure pulled into a Phaser-free helper with a Node test. Every number goes in `src/config/tuning.js`, every colour in `src/config/palette.js`.

**Tech Stack:** Phaser 3, Vite, Node's built-in test runner (`npm test`).

**Spec:** `docs/superpowers/specs/2026-12-16-first-fire-design.md` (decisions of 2026-12-17), SPEC.md "Art direction" (the way-on colour), and the user's playtest notes below.

**User's playtest notes (2026-12-17), the source of every task:**
- The spot where the fire goes should be a faint blue, like the wisp's glow: a glow or a faint blue circle showing where the fire lies, nudged up so it sits inside the stone ring.
- The wisp should never be drawn in the flames.
- Once the fire is out, the ring goes back to the grey ash it had on arrival, with no glow.
- Heat check: option B, embers under the ash (orange the first time, grey the second).
- The way on: a soft green glow, Aspen leaf `#8FCB7E`, so it can't be mistaken for the way back.
- A shovel in the dirt.
- Firelight 0.8 (already the value in use; nothing to build).

## Global Constraints

- Every number lives in `src/config/tuning.js`; every colour in `src/config/palette.js` (docs/greybox-architecture.md).
- Pure rules stay Phaser-free and are covered by `npm test`.
- Game state changes only through `src/core/state.js` (and the fire/put-out rules inside the fire scene).
- One pointer input (mouse and touch). Nothing can fail.
- No new look-and-feel choices: the marker's two versions go to the user to pick; anything else that looks like a choice is noted for the user, not decided.
- Greybox views (no art) keep today's look, including the black barrier on a locked exit.
- Commits are local only. The user pushes. Any new asset, font or tool goes in `CREDITS.md` in the same commit (none expected here).
- Token budget: about 150k–250k as first estimated, so 375k–625k at the 2.5 times rule (SPEC.md, "Build budget"). Re-estimate if it runs more than 25% over.

## Review Focus

1. **The wisp's bob and glow:** the wisp bobs 8 px and its glow reaches 34 px, so "outside the flames" must count both, or its glow still touches the flame tips. Pinned by the margin test in Task 2.
2. **A repeat tap on the wisp while it's pointing** keeps its original home (today's behaviour); the clamped point must use the same home, so a second tap can't walk it into the fire. Pinned in Task 2.
3. **Leaving mid-fade:** the cold ash fade (Task 3) and the ember tweens (Task 4) must stop when the scene shuts down (FireView.destroy kills its tweens). Checked in each task's destroy step.
4. **The way-on glow shows only when that exit is open,** never while the fire burns (no exits then) and never on a greybox view. Pinned by the `onwardDir` tests in Task 5.
5. **The marker shows only before the fire,** never while it burns or once it's out, and in the fire scene only until the tinder is laid. Checked in Task 1's screenshot step at each dev URL.

---

### Task 1: The blue marker in the ring (two versions to pick from)

Replaces today's walking-view ring hint and the fire scene's faint yellow tinder oval with one shared marker, moved up into the stone ring.

**Files:**
- Create: `src/shared/ringMarker.js`
- Modify: `src/shared/ViewRenderer.js` (replace `addRingHint`), `src/scenes/FireScene.js` (show the marker until the tinder is laid), `src/shared/FireView.js` (stop drawing the ghost tinder when the scene passes `ghostTinder: false`), `src/config/tuning.js` (`FIRE.ringHint` → `FIRE.ringMarker`), `docs/greybox-architecture.md`

**Interfaces:**
- Produces: `addRingMarker(scene, add, ring, style) -> { setVisible(v), destroy() }`, where `ring` is `clearingRect(view)`, `add` adds a game object to the caller's container, and `style` is `'glow' | 'outline'`.
- Produces: `markerStyle() -> 'glow' | 'outline'`, read from the dev URL `&marker=outline` (dev only; `'glow'` otherwise and in production).

- [ ] **Step 1: Tuning.** In `tuning.js`, rename `FIRE.ringHint` to `FIRE.ringMarker` and add `dy: -20` (the nudge up, in screen pixels; the painted ash bed's centre is about 20 px above the target's) and `outline: { w: 300, h: 90, stroke: 3, alpha: 0.45 }` (a thin ellipse over the ash bed). Keep the glow values as they are.
- [ ] **Step 2: Write `ringMarker.js`.** `'glow'` is today's two pulsing wisp-blue/teal glows (move `addRingHint`'s body here). `'outline'` is a thin `WISP_COLOR` ellipse at `outline` size with a soft `WISP_COLOR` glow under it at half the glow alpha, pulsing the same way. Both centre on `(ring.x, ring.y + dy)` and use `flickerUntilDestroyed`.
- [ ] **Step 3: Walking view.** In `ViewRenderer.drawClearing`, call `addRingMarker(scene, add, t, markerStyle())` where `addRingHint` was (still in `chrome`, so it fades with the exits).
- [ ] **Step 4: Fire scene.** In `FireScene.drawStatic` (art only), add the marker and hide it once `f.step !== 'tinder'`. Pass `ghostTinder: false` to the FireView so the yellow oval isn't drawn; keep the pulsing twig outline.
- [ ] **Step 5: Run the tests.** Run: `npm test`. Expected: all pass (no pure code changed; the world and art tests still find every file).
- [ ] **Step 6: Look at it.** With `npm run dev`, take headless screenshots of `/?view=a1-clearing&kit=1`, the same with `&marker=outline`, `/?start=Fire` (marker shows, no yellow oval), `&skills=flame` (no marker) and `&out=1` (no marker). The marker should sit inside the stones. Adjust `dy` if not.
- [ ] **Step 7: Docs and commit.** Note the marker and `&marker=outline` in `docs/greybox-architecture.md` (dev shortcuts and "Art views"), then commit: `git commit -m "Blue ring marker in two versions, moved into the stones"`.

### Task 2: The wisp stays out of the flames

**Files:**
- Create: `src/core/keepOut.js`, `test/keepOut.test.js`
- Modify: `src/shared/Wisp.js` (`pointToward` takes an `avoid` box), `src/scenes/AreaScene.js` (rest spot and avoid box while the fire burns), `src/config/tuning.js` (`WISP.fire`)

**Interfaces:**
- Produces: `fireKeepOut(ring, cfg) -> { x, y, w, h }` (top-left box): `ring` is `clearingRect(view)`, `cfg` is `WISP.fire`. The box spans the flames at full size, widened on every side by `cfg.margin`.
- Produces: `keepOutside(p, box) -> { x, y }`: `p` unchanged if outside `box`, else moved to the nearest edge of `box` along the shortest way out.
- Produces: `wisp.pointToward(x, y, { avoid })`: as today, but the point it drifts to is passed through `keepOutside(point, avoid)` when `avoid` is given.

- [ ] **Step 1: Tuning.** Add `WISP.fire = { flameW: 260, flameH: 300, margin: 50, restX: 430, restY: 300 }`: the flames' box above the ring's centre (`flameW` wide, `flameH` tall, its bottom at `ring.y`), a margin of the wisp's glow plus its bob (34 + 8, rounded up), and where the wisp waits while the fire burns (left of the flames, above the dirt pile's spot).
- [ ] **Step 2: Write the failing tests** in `test/keepOut.test.js`:

```js
test('a point outside the box is unchanged', () => {
  assert.deepEqual(keepOutside({ x: 0, y: 0 }, { x: 10, y: 10, w: 20, h: 20 }), { x: 0, y: 0 });
});
test('a point inside goes to the nearest edge', () => {
  assert.deepEqual(keepOutside({ x: 12, y: 20 }, { x: 10, y: 10, w: 20, h: 20 }), { x: 10, y: 20 }); // left is nearest
  assert.deepEqual(keepOutside({ x: 20, y: 11 }, { x: 10, y: 10, w: 20, h: 20 }), { x: 20, y: 10 }); // top is nearest
});
test('the keep-out box covers the flames plus the wisp margin', () => {
  const ring = { x: 650, y: 465, w: 520, h: 230 };
  const cfg = { flameW: 260, flameH: 300, margin: 50 };
  assert.deepEqual(fireKeepOut(ring, cfg), { x: 470, y: 115, w: 360, h: 400 });
});
test('the resting spot while the fire burns is outside the keep-out box', () => {
  const box = fireKeepOut({ x: 650, y: 465, w: 520, h: 230 }, WISP.fire);
  const p = { x: WISP.fire.restX, y: WISP.fire.restY };
  assert.deepEqual(keepOutside(p, box), p);
});
test("the wisp's usual rest spot is inside the box, so the burning rest spot is needed", () => {
  const box = fireKeepOut({ x: 650, y: 465, w: 520, h: 230 }, WISP.fire);
  assert.notDeepEqual(keepOutside({ x: WISP.restX, y: WISP.restY }, box), { x: WISP.restX, y: WISP.restY });
});
```

- [ ] **Step 3: Run them.** Run: `npm test`. Expected: FAIL, `keepOut.js` doesn't exist.
- [ ] **Step 4: Write `src/core/keepOut.js`** (Phaser-free) with `fireKeepOut` and `keepOutside`.
- [ ] **Step 5: Run them.** Run: `npm test`. Expected: all pass.
- [ ] **Step 6: Wisp and scene.** `Wisp.pointToward(x, y, { avoid } = {})` clamps the drift point with `keepOutside` (the home stays the first tap's home, as now). In `AreaScene`, when the clearing's fire is burning (`fireStateOf(state) === 'burning'` on an art clearing), place the wisp at `WISP.fire.restX/restY` instead of `WISP.restX/restY`, and pass `avoid: fireKeepOut(clearingRect(view), WISP.fire)` in `pointWisp`.
- [ ] **Step 7: Look at it.** Screenshot `/?view=a1-clearing&kit=1&skills=flame`, then tap the wisp (or call `pointWisp` from the console): the wisp and its glow stay clear of the flames, and it still leans toward the fire.
- [ ] **Step 8: Commit.** `git commit -m "Keep the wisp out of the flames"`

### Task 3: The cold ring looks like the painting again

**Files:**
- Modify: `src/shared/FireView.js` (`settle(ms)`), `src/scenes/FireScene.js` (call it when the fire is out), `src/shared/ViewRenderer.js` (draw nothing in the ring once it's out), `src/config/tuning.js` (`FIRE.view.putOut.settleMs`), `docs/greybox-architecture.md`

**Interfaces:**
- Produces: `fireView.settle(ms)`: fades the wet ash and any steam to nothing over `ms`, leaving only the painting. Stopped by `destroy()`.

- [ ] **Step 1: Tuning.** Add `settleMs: 1600` to `FIRE.view.putOut`; it must be shorter than `holdOutMs` (2200) so the ring has settled before the clearing returns.
- [ ] **Step 2: `FireView.settle(ms)`.** Tween a new `this.settled` (1 → 0) that multiplies the ash alpha in `update()`. `destroy()` kills it with the other tweens.
- [ ] **Step 3: Fire scene.** In `putOutDone`, call `this.fireView.settle(PV.settleMs)`.
- [ ] **Step 4: Walking view.** In `ViewRenderer.drawClearing`, when `fire === 'out'`, draw no FireView and return null: the painting's own grey ash shows, with no glow and no marker. Update the comment that says "a cold, dark, wet ash bed".
- [ ] **Step 5: Run the tests.** Run: `npm test`. Expected: all pass.
- [ ] **Step 6: Look at it.** Screenshot `/?view=a1-clearing&kit=1&out=1`: it should match the arrival painting with no marker. Play `?start=Fire&mode=putOut` to the end: the dark ash fades away before the clearing returns.
- [ ] **Step 7: Docs and commit.** Update "The fire in the ring" ("out:") in `docs/greybox-architecture.md`, then `git commit -m "Put-out fire settles back to the painted ash"`.

### Task 4: Embers under the ash show the heat (the user's option B)

**Files:**
- Modify: `src/core/putOutRules.js` (`emberShow`), `test/putOut.test.js`, `src/shared/FireView.js` (`setEmbers`), `src/scenes/FireScene.js` (drive it; retire `warmPulse`), `src/config/tuning.js` (`FIRE.view.ring.embers`), `src/config/palette.js` (`GREY.coldEmber`)

**Interfaces:**
- Produces: `emberShow(p, cfg) -> 'none' | 'warm' | 'cold'` (`cfg` is `PUT_OUT`, for `rounds`): `'none'` on the dirt and water steps and once done; on the stir and feel steps, `'warm'` in every round before the last and `'cold'` in the last round.
- Produces: `fireView.setEmbers(kind)`: shows a few ember dots in the ash bed: `'warm'` glowing `FIRE_COLOR` with a soft pulse, `'cold'` dull `GREY.coldEmber` with no glow, `'none'` hidden. Eases between them over `embers.fadeMs`.

- [ ] **Step 1: Write the failing tests** in `test/putOut.test.js`:

```js
test('embers: none while shovelling and pouring, warm in round 1, cold in the last round', () => {
  const cfg = { ...PUT_OUT, rounds: 2 };
  const p = createPutOut();
  assert.equal(emberShow(p, cfg), 'none'); // dirt
  putOutTap(p); assert.equal(emberShow(p, cfg), 'none'); // water
  putOutTap(p); assert.equal(emberShow(p, cfg), 'warm'); // stir, round 1
  p.step = 'feel'; assert.equal(emberShow(p, cfg), 'warm');
  p.round = 2; p.step = 'stir'; assert.equal(emberShow(p, cfg), 'cold');
  p.step = 'feel'; assert.equal(emberShow(p, cfg), 'cold');
  p.done = true; assert.equal(emberShow(p, cfg), 'none');
});
```

- [ ] **Step 2: Run it.** Run: `npm test`. Expected: FAIL, `emberShow` is not exported.
- [ ] **Step 3: Write `emberShow(p, cfg)`** in `putOutRules.js`.
- [ ] **Step 4: Run it.** Run: `npm test`. Expected: all pass.
- [ ] **Step 5: Draw them.** Tuning `FIRE.view.ring.embers = { count: 7, spreadX: 70, spreadY: 14, radius: 5, glowRadius: 16, pulseSec: 1.3, fadeMs: 500 }` (ring units, around the bed). Palette `GREY.coldEmber: 0x4a4744` (a stand-in grey, like the other put-out stand-ins). Fixed positions from a seeded spread so they don't jump between frames.
- [ ] **Step 6: Fire scene.** In `refreshPutOut` and `putOutStepChanged`, call `this.fireView.setEmbers(emberShow(this.p, PUT_OUT))`. Remove `warmPulse` and its tuning (the warm embers now say "still warm"). Remove the hand outline too (`drawHandOutline`, `this.hand`, `PV.hand`): the user's call, 2026-12-17; the embers alone answer the feel.
- [ ] **Step 7: Look at it.** Play `?start=Fire&mode=putOut`: orange embers on stir and feel in round 1, grey ones in round 2, none at the end.
- [ ] **Step 8: Commit.** `git commit -m "Embers under the ash show the heat when putting the fire out"`

### Task 5: The way on glows Aspen leaf green

**Files:**
- Modify: `src/shared/viewArt.js` (`onwardDir`), `test/viewArt.test.js`, `src/shared/ViewRenderer.js` (draw the glow; no barrier on art views), `src/config/palette.js` (`WAY_ON_COLOR`), `src/config/tuning.js` (`LAYOUT.wayOn`), `docs/greybox-architecture.md`

**Interfaces:**
- Produces: `onwardDir(view, exits) -> dir | null`: the view's `unlock.dir` when `exits[unlock.dir]` is open, else null.
- Produces: `WAY_ON_COLOR = 0x8fcb7e` in `palette.js` (SPEC.md, "Art direction", chosen 2026-12-17).

- [ ] **Step 1: Write the failing tests** in `test/viewArt.test.js`:

```js
test('the onward exit is the unlock direction, only once it is open', () => {
  const v = { unlock: { dir: 'forward', to: 'x', requires: 'flame' } };
  assert.equal(onwardDir(v, { back: 'p', forward: 'x' }), 'forward');
  assert.equal(onwardDir(v, { back: 'p' }), null); // still locked
  assert.equal(onwardDir(v, {}), null); // the fire is burning: no exits
  assert.equal(onwardDir({}, { back: 'p' }), null); // no unlock on this view
});
```

- [ ] **Step 2: Run it.** Run: `npm test`. Expected: FAIL, `onwardDir` is not exported.
- [ ] **Step 3: Write `onwardDir`** in `viewArt.js`.
- [ ] **Step 4: Run it.** Run: `npm test`. Expected: all pass.
- [ ] **Step 5: Draw it.** In `ViewRenderer`, on an art view only: the onward exit's grey box is replaced by an invisible tap rectangle of the same size plus a breathing `WAY_ON_COLOR` glow at its centre (`TEX_GLOW`, additive), matching the user's preview: `LAYOUT.wayOn = { radius: 120, alpha: 0.55, pulseScale: 0.1, pulsePeriodSec: 3.2 }`. A locked exit on an art view draws nothing (the black barrier stays on greybox views). The way back keeps its grey box.
- [ ] **Step 6: Look at it.** Screenshots: `&out=1` (green glow at the top, grey box at the bottom), `/?view=a1-clearing&kit=1` (no barrier, no glow), `&skills=flame` (no exits). Compare with `notes/way-on-greens.html`, option 2.
- [ ] **Step 7: Docs and commit.** Note the glow in `docs/greybox-architecture.md`, "Art views". `git commit -m "Aspen leaf glow on the way on; no barrier on painted views"`

### Task 6: The shovel stands in the painting's own dirt

**User's answer (2026-12-17): option (b).** The brown dirt mound goes. The shovel stands in a patch of bare dirt that's part of the painting, and you tap the shovel to shovel dirt on. The shovel is its own piece, so the user's photo can replace the stand-in.

**Files:**
- Modify: `src/shared/viewArt.js` (`FIRE_PIECE`: add `shovel`, drop `dirtPile`), `tools/art/manifest.js` (`piece('shovel', 120)`, drop `dirt-pile`), `src/scenes/FireScene.js` (draw the shovel alone; the scoop starts from it), `src/config/tuning.js` (`FIRE.putOutLayout.shovel` replaces `dirt`), `src/config/palette.js` (drop `GREY.dirt` only if nothing else uses it), `docs/art-direction/shot-list.md` (drop the dirt pile), `docs/greybox-architecture.md`

**Interfaces:**
- Consumes: the existing test that keeps `FIRE_PIECE_KEYS` and the manifest's `PIECES` in step.

- [ ] **Step 1: Swap the key.** `FIRE_PIECE.shovel = 'shovel'` in place of `dirtPile`, and the same in the manifest.
- [ ] **Step 2: Run the tests.** Run: `npm test`. Expected: all pass (the keys still match).
- [ ] **Step 3: Find the dirt.** Look at `public/assets/art/a1-clearing.jpg` for bare dirt beside the ring, clear of the way back (bottom) and the way on (top centre), and set `FIRE.putOutLayout.shovel` to it, with a tap area like today's (`hit`). Note the spot for the user to check on the phone: it's a placement, not a look choice.
- [ ] **Step 4: Draw it.** The `shovel` cut-out if it exists, else today's grey stand-in shovel without the mound, about 30% larger and in a lighter grey so it reads at night (a stand-in, noted). Tapping it on the dirt step scoops: the clump arcs from the shovel's blade. The nudge swells the shovel.
- [ ] **Step 5: Look at it, then commit.** `?start=Fire&mode=putOut`: the shovel is clear, standing in the painted dirt. Update the shot list (no dirt pile) and the architecture doc. `git commit -m "Shovel stands in the painted dirt, ready for the user's photo"`

### Task 7: Wrap up

- [ ] **Step 1:** Commit the decision docs from this session (SPEC.md, the design doc, `art-process.md`, `shot-list.md`, CLAUDE.md, `tools/art/manifest.js`) if not already in a task's commit.
- [ ] **Step 2:** Run `npm test` and `npm run build`. Expected: all pass, the build is clean.
- [ ] **Step 3:** Update CLAUDE.md, "Where we are", and give the user a phone-test checklist covering all six fixes, plus the marker pick (glow or outline).
- [ ] **Step 4:** Compare actual token use with the 375k–625k budget and report it.
