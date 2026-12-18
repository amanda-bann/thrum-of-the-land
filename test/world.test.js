import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORLD } from '../src/data/world.js';
const WORLD_PACK = WORLD;
import { validateWorld } from '../src/core/validateWorld.js';
import { RULES } from '../src/config/tuning.js';
import * as S from '../src/core/state.js';
import { existsSync } from 'node:fs';
import { artImages } from '../src/shared/viewArt.js';

test('the maze matches SPEC.md (loops, dead ends, items, wonders)', () => {
  assert.deepEqual(validateWorld(WORLD), []);
});

// After the jam the stub areas 2-4 follow the fires; with the teepee as the only fire, the wisp still walks the whole
// maze to the end. (Through all three fires, which end at the tea: test/jamFires.test.js.)
test('following the wisp alone finishes the whole journey (one fire, then the stub areas; full game, oneForest off)', () => {
  const WORLD = { ...WORLD_PACK, oneForest: false };
  const RULES1 = { ...RULES, fireOrder: ['teepee'] };
  const s = S.createGameState(WORLD);
  const skillOf = (a) => WORLD.areas[a].skill;
  let putOut = false;
  for (let steps = 0; steps < 500; steps++) {
    const g = S.guide(s, WORLD, RULES1);
    const area = S.areaOf(s, WORLD);
    if (g === null) {
      assert.equal(area.next, null, `wisp gave up in ${s.viewId}`);
      assert.ok(putOut, 'the wisp never asked to put the fire out');
      return;
    }
    if (g.item) S.gather(s, WORLD, g.item.id);
    else if (g.dir) assert.ok(S.move(s, WORLD, g.dir));
    else if (g.putOut) { S.markFireOut(s); putOut = true; }
    else if (g.clearing) {
      if (area.miniGame === 'Fire') S.markFireLit(s, 0);
      else if (area.skill) S.learnSkill(s, skillOf(area.id));
      else { s.starSongDone = true; assert.ok(putOut, 'the wisp never asked to put the fire out'); return; }
    }
  }
  assert.fail('did not finish in 500 steps');
});

test('every art file the world names exists', () => {
  for (const { url } of artImages(WORLD)) assert.ok(existsSync('public/' + url), url);
});

test('validateWorld rejects bad art', () => {
  const badDir = structuredClone(WORLD);
  badDir.views['a1-clearing'].art.exits = { up: { x: 0, y: 0, w: 10, h: 10 } };
  const badKey = structuredClone(WORLD);
  badKey.views['a1-clearing'].art.key = '../x';
  const offScreen = structuredClone(WORLD);
  offScreen.views['a1-clearing'].art.target = { x: 1200, y: 500, w: 300, h: 100 };
  const wispOff = structuredClone(WORLD);
  wispOff.views['a1-clearing'].art.wisp = { x: 1400, y: 200 };
  for (const w of [badDir, badKey, offScreen, wispOff]) {
    const errs = validateWorld(w);
    assert.ok(errs.some((e) => e.includes('a1-clearing')), errs.join('; '));
  }
});

test('the user walkthrough (2026-12-18): only the lichen at the fir, bark in the hollow, the creek', () => {
  const ids = (v) => WORLD.views[v].items.map((it) => it.id);
  assert.deepEqual(ids('a1-fir'), ['a1-lichen']);
  assert.ok(ids('a1-hollow').includes('a1-bark'));
  assert.ok(!ids('a1-path').includes('a1-flower'), 'the flower is cut for the jam (2026-12-18)');
  assert.equal(WORLD.views['a1-stream'].label, 'the creek');
  // The worn path's right exit is the bottom-right corner, clear of the way back.
  const r = WORLD.views['a1-path'].art.exits.right;
  const b = WORLD.views['a1-path'].art.exits.back;
  assert.ok(r.x + r.w === 1280 && r.y + r.h === 720 && r.w >= 150 && r.h >= 120);
  assert.ok(r.x >= b.x + b.w);
});

test('an item size must be a number in (0, 1.5]; the flint is drawn small and tucked away', async () => {
  const { validateWorld } = await import('../src/core/validateWorld.js');
  const { WORLD } = await import('../src/data/world.js');
  const flint = WORLD.views['a1-stream'].items.find((i) => i.id === 'a1-flint');
  assert.ok(flint.size > 0 && flint.size < 1, 'the flint is smaller than other items');
  const bad = structuredClone(WORLD);
  bad.views['a1-stream'].items.find((i) => i.id === 'a1-flint').size = 3;
  assert.ok(validateWorld(bad).some((e) => e.includes('size')));
});

test('the Campfire Pack stays in the first forest: the way into the next area never opens', () => {
  const s = S.createGameState(WORLD);
  S.markFireLit(s, 0, 'teepee', RULES);
  S.markFireOut(s);
  s.viewId = 'a1-clearing';
  assert.equal(S.exitsOf(s, WORLD).forward, undefined);
  assert.equal(S.lockedExit(s, WORLD), null, 'no barrier drawn either');
  assert.equal(S.exitsOf(s, { ...WORLD, oneForest: false }).forward, 'a2-start', 'the full game opens it');
});
