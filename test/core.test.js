import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RULES, FIRE } from '../src/config/tuning.js';
import * as S from '../src/core/state.js';
import * as F from '../src/core/fireRules.js';

// This fixture has only the first fire's materials: with the teepee as its only fire, the wisp leads on once it's out.
const ONE_FIRE = { ...RULES, fireOrder: ['teepee'] };

// Tiny fixture: area 1 is a loop a -> b -> c -> a with a dead end d off b,
// and a clearing e off c whose locked exit leads into area 2 (x).
const W = {
  startView: 'a',
  areas: {
    1: { id: 1, startView: 'a', clearingView: 'e', miniGame: 'Fire', skill: 'flame', next: 2 },
    2: { id: 2, startView: 'x', clearingView: 'x', miniGame: 'ShelterStub', skill: 'shelter', next: null },
  },
  views: {
    a: { id: 'a', area: 1, exits: { forward: 'b', right: 'c' }, items: [{ id: 'grass', role: 'tinder', x: 0, y: 0 }] },
    b: { id: 'b', area: 1, exits: { back: 'a', forward: 'c', left: 'd' }, items: [{ id: 'twig', role: 'kindling', x: 0, y: 0 }, { id: 'stick', role: 'fuel', x: 0, y: 0 }] },
    c: { id: 'c', area: 1, exits: { back: 'b', left: 'a', forward: 'e' }, items: [] },
    d: { id: 'd', area: 1, exits: { back: 'b' }, items: [{ id: 'flint', role: 'flint', x: 5, y: 5, hidden: true }, { id: 'bone', role: 'curiosity', x: 0, y: 0 }] },
    e: { id: 'e', area: 1, clearing: true, exits: { back: 'c' }, unlock: { dir: 'forward', to: 'x', requires: 'flame' }, items: [] },
    x: { id: 'x', area: 2, clearing: true, exits: { back: 'e' }, items: [] },
  },
};

test('moving follows exits and counts visits', () => {
  const s = S.createGameState(W);
  assert.equal(S.move(s, W, 'left'), null);
  assert.equal(S.move(s, W, 'forward'), 'b');
  S.move(s, W, 'back');
  assert.equal(s.visits.a, 2);
});

test('locked exit opens only after the skill', () => {
  const s = S.createGameState(W);
  s.viewId = 'e';
  assert.equal(S.move(s, W, 'forward'), null);
  assert.deepEqual(S.lockedExit(s, W), W.views.e.unlock);
  S.learnSkill(s, 'flame');
  assert.equal(S.move(s, W, 'forward'), 'x');
});

test('gathering fills the satchel; curiosities are kept separately', () => {
  const s = S.createGameState(W);
  s.viewId = 'd';
  S.gather(s, W, 'flint');
  S.gather(s, W, 'bone');
  assert.equal(S.gather(s, W, 'bone'), null);
  assert.equal(s.satchel.flint, 1);
  assert.deepEqual(s.curiosities, ['bone']);
  assert.deepEqual(S.satchelContents(s, W).map((i) => i.id), ['flint', 'bone']);
});

test('the wisp guides to missing fire items, then the clearing, then onward', () => {
  const s = S.createGameState(W);
  assert.deepEqual(S.guide(s, W, RULES), { item: W.views.a.items[0] });
  S.gather(s, W, 'grass');
  assert.deepEqual(S.guide(s, W, RULES), { dir: 'forward' }); // to b (kindling, fuel)
  S.move(s, W, 'forward');
  S.gather(s, W, 'twig');
  S.gather(s, W, 'stick');
  assert.deepEqual(S.guide(s, W, RULES), { dir: 'left' }); // to d (flint)
  S.move(s, W, 'left');
  S.gather(s, W, 'flint');
  assert.deepEqual(S.guide(s, W, RULES), { dir: 'back' });
  s.viewId = 'e';
  assert.deepEqual(S.guide(s, W, RULES), { clearing: true });
  S.markFireLit(s, 0, 'teepee', ONE_FIRE);
  S.markFireOut(s);
  assert.deepEqual(S.guide(s, W, ONE_FIRE), { dir: 'forward' });
  // With the three fires, the wisp leads back to the clearing for the next one instead (its materials aren't here).
  assert.deepEqual(S.guide(s, W, RULES), { clearing: true });
});

test('the flint hint appears after passing it twice', () => {
  const s = S.createGameState(W);
  for (let i = 0; i < RULES.flintHintPasses; i++) { S.move(s, W, 'forward'); S.move(s, W, 'left'); assert.equal(S.flintHint(s, W, RULES), null, `visit ${i + 1}`); S.move(s, W, 'back'); S.move(s, W, 'back'); }
  S.move(s, W, 'forward');
  S.move(s, W, 'left');
  assert.equal(S.flintHint(s, W, RULES)?.id, 'flint');
  S.gather(s, W, 'flint');
  assert.equal(S.flintHint(s, W, RULES), null);
});

function fireWith(satchel) {
  const s = S.createGameState(W);
  Object.assign(s.satchel, satchel);
  return F.createFire(s, RULES, FIRE);
}

test('fire: full run lights the fire; misses and overblows never fail', () => {
  const f = fireWith({ tinder: 1, kindling: 1, fuel: 2, flint: 1 });
  F.tap(f, FIRE);
  for (let i = 0; i < FIRE.kindlingTaps; i++) F.tap(f, FIRE);
  assert.equal(f.step, 'spark');
  f.sweepPos = 0;
  assert.equal(F.tap(f, FIRE), false);
  assert.equal(f.lastEvent, 'fizzle');
  f.sweepPos = FIRE.spark.target;
  assert.equal(F.tap(f, FIRE), true);
  for (let i = 0; i < 5; i++) { F.holdStart(f); F.tick(f, FIRE, 10); assert.equal(f.lastEvent, 'dimmed'); F.holdEnd(f, FIRE); }
  assert.equal(f.step, 'breath');
  F.holdStart(f);
  F.tick(f, FIRE, (f.catchAt + 0.01 - f.meter) / f.breathRate);
  assert.equal(F.holdEnd(f, FIRE), true);
  assert.ok(f.fuelTotal >= FIRE.minFeedSticks, 'at least three bigger sticks');
  for (let i = 0; i < f.fuelTotal - 1; i++) F.tap(f, FIRE);
  assert.equal(f.done, false);
  F.tap(f, FIRE);
  assert.equal(f.step, 'breathMore'); // the bigger sticks are on: blow more
  assert.equal(f.done, false);
  F.holdStart(f);
  F.tick(f, FIRE, (f.catchAt + 0.01 - f.meter) / f.breathRate);
  assert.equal(F.holdEnd(f, FIRE), true);
  assert.equal(f.done, true);
});

test('fire: extras widen the spark window and speed the meter, capped', () => {
  const base = fireWith({ tinder: 1, kindling: 1, fuel: 1, flint: 1 });
  const rich = fireWith({ tinder: 9, kindling: 9, fuel: 9, flint: 1 });
  assert.ok(Math.abs(rich.sparkWindow - (base.sparkWindow + RULES.extrasCap * FIRE.spark.windowPerExtraTinder)) < 1e-9);
  // Option A: extra kindling widens the catch band rather than speeding the fill,
  // so the time window to let go grows instead of shrinking.
  assert.equal(rich.breathRate, base.breathRate);
  assert.ok(Math.abs(rich.catchAt - (base.catchAt - RULES.extrasCap * FIRE.breath.catchWidenPerExtraKindling)) < 1e-9);
  assert.ok((1 - rich.catchAt) / rich.breathRate > (1 - base.catchAt) / base.breathRate);
  assert.equal(rich.extraFuel, RULES.extrasCap);
});

test('state helpers: fire lit, star song, mute', () => {
  const s = S.createGameState(W);
  S.markFireLit(s, 2);
  assert.equal(s.fireLit, true);
  assert.equal(s.fireExtraFuel, 2);
  assert.equal(s.skills.flame, true);
  S.finishStarSong(s);
  assert.equal(s.starSongDone, true);
  assert.equal(S.toggleMuted(s), true);
  assert.equal(S.toggleMuted(s), false);
});

test('a burning fire closes the clearing and the wisp asks you to put it out', () => {
  const s = S.createGameState(W);
  assert.equal(s.fireOut, false);
  assert.equal(S.fireStateOf(s), 'none');
  s.viewId = 'e';
  S.markFireLit(s, 0);
  assert.equal(S.fireStateOf(s), 'burning');
  assert.deepEqual(S.exitsOf(s, W), {});
  assert.equal(S.move(s, W, 'back'), null);
  assert.equal(S.move(s, W, 'forward'), null);
  assert.equal(S.firstStepToward(s, W, ['c']), null);
  assert.deepEqual(S.guide(s, W, RULES), { putOut: true });
  S.markFireOut(s);
  assert.equal(S.fireStateOf(s), 'out');
  assert.equal(S.exitsOf(s, W).back, 'c');
  assert.equal(S.exitsOf(s, W).forward, 'x');
  assert.deepEqual(S.guide(s, W, ONE_FIRE), { dir: 'forward' });
});

test('the fire only closes its own clearing', () => {
  const s = S.createGameState(W);
  S.markFireLit(s, 0);
  s.viewId = 'c';
  assert.equal(S.exitsOf(s, W).forward, 'e');
  assert.equal(S.exitsOf(s, W, 'e').back, undefined);
});
