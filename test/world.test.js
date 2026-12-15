import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORLD } from '../src/data/world.js';
import { validateWorld } from '../src/core/validateWorld.js';
import { RULES } from '../src/config/tuning.js';
import * as S from '../src/core/state.js';

test('the maze matches SPEC.md (loops, dead ends, items, wonders)', () => {
  assert.deepEqual(validateWorld(WORLD), []);
});

test('following the wisp alone finishes the whole journey', () => {
  const s = S.createGameState(WORLD);
  const skillOf = (a) => WORLD.areas[a].skill;
  for (let steps = 0; steps < 500; steps++) {
    const g = S.guide(s, WORLD, RULES);
    const area = S.areaOf(s, WORLD);
    if (g === null) {
      assert.equal(area.next, null, `wisp gave up in ${s.viewId}`);
      return;
    }
    if (g.item) S.gather(s, WORLD, g.item.id);
    else if (g.dir) assert.ok(S.move(s, WORLD, g.dir));
    else if (g.clearing) {
      if (area.skill) S.learnSkill(s, skillOf(area.id));
      else { s.starSongDone = true; return; }
    }
  }
  assert.fail('did not finish in 500 steps');
});
