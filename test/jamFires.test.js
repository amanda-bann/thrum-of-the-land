// The jam's three fires (design 2026-12-18, sections 2 and 3): the teepee, the log cabin and the Swedish torch, built
// in that order in the same ring. Materials are used up per fire, leftovers and tools carry over, and following the
// wisp alone leads through all three.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RULES, FIRE } from '../src/config/tuning.js';
import * as S from '../src/core/state.js';
import { createFire, tap, holdStart, holdEnd, tick, stepKind, stepsOf } from '../src/core/fireRules.js';
import { fireLook } from '../src/core/fireLook.js';
import { WORLD } from '../src/data/world.js';
import { validateWorld } from '../src/core/validateWorld.js';
import { FIRE_PIECE, FIRE_PIECE_KEYS } from '../src/shared/viewArt.js';
import { PIECES } from '../tools/art/manifest.js';
import { isUprightKey } from '../src/shared/itemLook.js';

// These tests cover the full game's three fires (the log cabin is built but out of the Campfire Pack for now, the
// user, 2026-12-18): the cabin goes back between the teepee and the torch, with its straight sticks in the hollow.
const RULES3 = { ...RULES, fireOrder: ['teepee', 'cabin', 'torch'] };
const WORLD3 = structuredClone(WORLD);
WORLD3.views['a1-hollow'].items.push(
  ...[[610, 670], [860, 665], [1080, 580]].map(([x, y], i) => ({ id: `a1-straight${i + 1}`, role: 'cabin', name: 'long straight stick', x, y, art: ['cabin-stick', 'stick'] })));

const satchel = (more = {}) => ({ tinder: 1, kindling: 1, fuel: 1, flint: 1, branch: 0, cabin: 3, hatchet: 1, ...more });
const game = (more) => ({ satchel: satchel(more) });
const items = () => Object.values(WORLD3.views).flatMap((v) => v.items.map((it) => ({ ...it, view: v.id })));

// One breath that catches: hold until just past the catch line, then let go.
function breatheToCatch(f) {
  holdStart(f);
  tick(f, FIRE, (f.catchAt + 0.01 - f.meter) / f.breathRate);
  return holdEnd(f, FIRE);
}
const strike = (f) => { f.sweepPos = FIRE.spark.target; return tap(f, FIRE); };

// --- the step lists ----------------------------------------------------------

test('the three fires, in order, each with its own steps', () => {
  assert.deepEqual(RULES3.fireOrder, ['teepee', 'cabin', 'torch']);
  assert.deepEqual(stepsOf(FIRE, 'cabin'), ['tinder', 'kindling', 'stack', 'spark', 'breath']);
  assert.deepEqual(stepsOf(FIRE, 'torch'), ['stand', 'split', 'twine', 'tinder', 'spark', 'breath']);
  assert.equal(stepKind('stand'), 'stand');
  assert.equal(stepKind('stack'), 'stack');
  assert.equal(stepKind('split'), 'split');
  assert.equal(stepKind('twine'), 'twine');
  for (const t of RULES3.fireOrder) assert.ok(FIRE.types[t], t);
});

test('the cabin stacks one stick per slot, in crossing layers (one diagonal, the other, the first again)', () => {
  const slots = FIRE.view.cabin.slots;
  assert.equal(slots.length, 6);
  const layers = [...new Set(slots.map((s) => s.layer))];
  assert.deepEqual(layers, [0, 1, 2]);
  const dirOf = (l) => [...new Set(slots.filter((s) => s.layer === l).map((s) => s.dir))];
  assert.deepEqual(dirOf(0), ['rising']);
  assert.deepEqual(dirOf(1), ['falling']);
  assert.deepEqual(dirOf(2), ['rising']);
});

// --- the log cabin -------------------------------------------------------------

test('cabin: a one-tap tinder and kindling core, then a tap per straight stick', () => {
  const f = createFire(game(), RULES3, FIRE, 'cabin');
  assert.equal(f.type, 'cabin');
  tap(f, FIRE);
  assert.equal(f.step, 'kindling');
  tap(f, FIRE);
  assert.equal(f.step, 'stack', 'one tap of kindling is the whole core');
  for (let i = 0; i < FIRE.view.cabin.slots.length - 1; i++) {
    assert.equal(tap(f, FIRE), true);
    assert.equal(f.lastEvent, 'placed');
  }
  assert.equal(f.step, 'stack');
  assert.equal(fireLook(f, FIRE).stack, FIRE.view.cabin.slots.length - 1);
  tap(f, FIRE);
  assert.equal(f.step, 'spark');
  assert.equal(fireLook(f, FIRE).stack, FIRE.view.cabin.slots.length);
});

test('cabin: a shorter spark window than the teepee, still widened a little by extra tinder', () => {
  const teepee = createFire(game(), RULES3, FIRE, 'teepee');
  const cabin = createFire(game(), RULES3, FIRE, 'cabin');
  assert.ok(cabin.sparkWindow < teepee.sparkWindow);
  const rich = createFire(game({ tinder: 9 }), RULES3, FIRE, 'cabin');
  assert.ok(rich.sparkWindow > cabin.sparkWindow);
});

test('cabin: several catches are needed before it takes, and none of them can fail', () => {
  const rounds = FIRE.types.cabin.breath.rounds;
  assert.ok(rounds >= 2);
  const f = createFire(game(), RULES3, FIRE, 'cabin');
  while (f.step !== 'breath') { if (f.step === 'spark') strike(f); else tap(f, FIRE); }
  // An overblow and a short breath along the way: neither fails, neither counts.
  holdStart(f); tick(f, FIRE, 10); assert.equal(f.lastEvent, 'dimmed'); holdEnd(f, FIRE);
  holdStart(f); tick(f, FIRE, 0.05); assert.equal(holdEnd(f, FIRE), false); assert.equal(f.lastEvent, 'short');
  assert.equal(f.roundsDone, 0);
  let lastEmber = 0;
  for (let r = 1; r < rounds; r++) {
    assert.equal(breatheToCatch(f), true);
    assert.equal(f.lastEvent, 'puff', 'a catch that is not yet enough: the ember brightens, smoke, try again');
    assert.equal(f.roundsDone, r);
    assert.equal(f.meter, 0);
    assert.equal(f.done, false);
    const look = fireLook(f, FIRE);
    assert.ok(look.ember > lastEmber, 'the ember brightens with every catch');
    assert.ok(look.flame < FIRE.look.catchFlame, 'only a struggling flicker until it takes');
    lastEmber = look.ember;
  }
  assert.equal(breatheToCatch(f), true);
  assert.equal(f.done, true);
  assert.equal(f.lastEvent, 'lit');
  assert.equal(fireLook(f, FIRE).flame, 1, 'no feed: the stacked sticks are its fuel');
});

test('cabin: its breath has its own fill and catch line, still widened by extra kindling', () => {
  const B = { ...FIRE.breath, ...FIRE.types.cabin.breath };
  const f = createFire(game(), RULES3, FIRE, 'cabin');
  assert.equal(f.breaths.breath.rate, B.fillPerSec);
  assert.equal(f.breaths.breath.catchAt, B.catchAt);
  assert.equal(f.breaths.breath.rounds, B.rounds);
  const rich = createFire(game({ kindling: 9 }), RULES3, FIRE, 'cabin');
  assert.ok(rich.breaths.breath.catchAt < f.breaths.breath.catchAt);
});

test("the teepee's breaths still take a single catch", () => {
  const f = createFire(game(), RULES3, FIRE, 'teepee');
  assert.equal(f.breaths.breath.rounds, 1);
  assert.equal(f.breaths.breathMore.rounds, 1);
});

// --- the Swedish torch ---------------------------------------------------------

test('torch: the hatchet first, then a tap on the log per cut', () => {
  const f = createFire(game(), RULES3, FIRE, 'torch');
  const cuts = FIRE.types.torch.cuts;
  assert.equal(cuts, 2, 'two cuts crossing on the top: four even-ish pieces');
  tap(f, FIRE, 'log'); // stood on end in the ring
  assert.equal(f.step, 'split');
  assert.equal(tap(f, FIRE), false, 'a tap anywhere else does nothing');
  assert.equal(tap(f, FIRE, 'log'), false, 'the log before the hatchet does nothing');
  assert.equal(f.lastEvent, 'nudge');
  assert.equal(tap(f, FIRE, 'hatchet'), true);
  assert.equal(f.hatchetOut, true);
  assert.equal(f.lastEvent, 'hatchet');
  assert.equal(fireLook(f, FIRE).hatchetOut, true);
  for (let i = 1; i < cuts; i++) {
    assert.equal(tap(f, FIRE, 'log'), true);
    assert.equal(f.lastEvent, 'cut');
    assert.equal(fireLook(f, FIRE).cuts, i);
  }
  assert.equal(f.step, 'split');
  tap(f, FIRE, 'log');
  assert.equal(f.step, 'twine', 'the pieces are bound before the tinder');
  assert.equal(f.hatchetOut, false, 'the hatchet is put away after the last cut');
  assert.equal(fireLook(f, FIRE).cuts, cuts);
});

test('torch: the four cuts cross on the top through its centre, each a different way (even-ish, not exact)', () => {
  const cross = FIRE.view.torch.cuts;
  assert.equal(cross.length, FIRE.types.torch.cuts);
  const gap = Math.abs(cross[0].deg - cross[1].deg);
  assert.ok(gap > 75 && gap < 105, 'about a right angle apart');
  assert.notEqual(gap, 90, 'a tiny, fixed irregularity');
});

test('torch: one tap binds the split pieces with twine, then the tinder goes into the cross', () => {
  const f = createFire(game(), RULES3, FIRE, 'torch');
  tap(f, FIRE, 'log');
  tap(f, FIRE, 'hatchet');
  assert.equal(fireLook(f, FIRE).twine, false);
  for (let i = 0; i < FIRE.types.torch.cuts; i++) tap(f, FIRE, 'log');
  assert.equal(f.step, 'twine');
  assert.equal(fireLook(f, FIRE).twine, false);
  assert.equal(tap(f, FIRE), true, 'a tap anywhere ties it');
  assert.equal(f.lastEvent, 'placed');
  assert.equal(f.step, 'tinder');
  const look = fireLook(f, FIRE);
  assert.equal(look.twine, true);
  assert.equal(look.tinder, false);
  assert.equal(look.cuts, FIRE.types.torch.cuts);
});

test('torch: tinder in the crack, a very short spark, a few blows, and it burns by itself', () => {
  const f = createFire(game({ tinder: 9 }), RULES3, FIRE, 'torch');
  const cabin = createFire(game({ tinder: 9 }), RULES3, FIRE, 'cabin');
  assert.ok(f.sparkWindow < cabin.sparkWindow, 'the shortest window of the three, even with extra tinder');
  assert.equal(f.fuelTotal, 0, 'no feed step');
  assert.equal(f.extraFuel, 0);
  tap(f, FIRE, 'log');
  tap(f, FIRE, 'hatchet');
  for (let i = 0; i < FIRE.types.torch.cuts; i++) tap(f, FIRE, 'log');
  tap(f, FIRE); // the twine
  assert.equal(fireLook(f, FIRE).tinder, false);
  tap(f, FIRE);
  assert.equal(f.step, 'spark');
  assert.equal(fireLook(f, FIRE).tinder, true);
  f.sweepPos = 0;
  assert.equal(tap(f, FIRE), false);
  assert.equal(f.lastEvent, 'fizzle');
  strike(f);
  assert.equal(f.step, 'breath');
  for (let r = 1; r < f.rounds; r++) { assert.equal(breatheToCatch(f), true); assert.equal(f.lastEvent, 'puff'); }
  assert.equal(breatheToCatch(f), true);
  assert.equal(f.done, true);
  assert.equal(f.lastEvent, 'lit');
  const look = fireLook(f, FIRE);
  assert.equal(look.flame, 1);
  assert.equal(look.type, 'torch');
});

test("a finished fire remembered by the game state looks like its own type's", () => {
  const cabin = fireLook({ done: true, extraFuel: 0, type: 'cabin' }, FIRE);
  assert.equal(cabin.type, 'cabin');
  assert.equal(cabin.stack, FIRE.view.cabin.slots.length);
  assert.equal(cabin.kindling, FIRE.types.cabin.kindlingTaps);
  const torch = fireLook({ done: true, extraFuel: 0, type: 'torch' }, FIRE);
  assert.equal(torch.cuts, FIRE.types.torch.cuts);
  assert.equal(torch.twine, true, 'the done torch is bound with twine (the walk, the tea and the stars draw it so)');
  assert.equal(torch.kindling, 0);
  assert.equal(cabin.twine, false);
  assert.equal(fireLook({ done: true, extraFuel: 0 }, FIRE).type, 'teepee');
});

// --- order, materials, carry-over ------------------------------------------------

test('the next fire follows the order; each is offered once the one before is built', () => {
  const s = S.createGameState(WORLD3);
  assert.equal(S.nextFire(s, RULES3), 'teepee');
  S.markFireLit(s, 0, 'teepee', RULES3);
  assert.equal(S.nextFire(s, RULES3), 'cabin');
  assert.equal(s.fireType, 'teepee');
  S.markFireOut(s);
  S.markFireLit(s, 0, 'cabin', RULES3);
  assert.equal(S.nextFire(s, RULES3), 'torch');
  S.markFireOut(s);
  S.markFireLit(s, 0, 'torch', RULES3);
  assert.equal(S.nextFire(s, RULES3), null);
  assert.deepEqual(s.firesBuilt, ['teepee', 'cabin', 'torch']);
  assert.equal(S.fireStateOf(s), 'burning');
});

test("the missing roles follow the next fire's needs", () => {
  const s = S.createGameState(WORLD3);
  assert.deepEqual(S.missingFireRoles(s, RULES3), ['tinder', 'kindling', 'fuel', 'flint']);
  Object.assign(s.satchel, { tinder: 1, kindling: 1, fuel: 1, flint: 1 });
  assert.deepEqual(S.missingFireRoles(s, RULES3), []);
  S.markFireLit(s, 0, 'teepee', RULES3);
  S.markFireOut(s);
  assert.deepEqual(S.missingFireRoles(s, RULES3), ['tinder', 'kindling', 'cabin']);
  s.satchel.cabin = 2;
  assert.ok(S.missingFireRoles(s, RULES3).includes('cabin'), 'the cabin needs all its straight sticks');
  assert.deepEqual(S.missingFireRoles(s, RULES3, 'torch'), ['tinder'], 'the axe lies by the ring: nothing to gather for it');
});

test('building a fire uses up what it needs; extras carry over and the flint and hatchet are kept', () => {
  const s = S.createGameState(WORLD3);
  Object.assign(s.satchel, { tinder: 3, kindling: 2, fuel: 1, flint: 1, cabin: 3, hatchet: 1 });
  S.markFireLit(s, 0, 'teepee', RULES3);
  assert.deepEqual([s.satchel.tinder, s.satchel.kindling, s.satchel.fuel, s.satchel.flint, s.satchel.cabin], [2, 1, 0, 1, 3]);
  S.markFireOut(s);
  S.markFireLit(s, 0, 'cabin', RULES3);
  assert.equal(s.satchel.tinder, 1);
  assert.equal(s.satchel.kindling, 0);
  assert.equal(s.satchel.cabin, 0);
  assert.equal(s.satchel.flint, 1);
  S.markFireOut(s);
  S.markFireLit(s, 0, 'torch', RULES3);
  assert.equal(s.satchel.tinder, 0);
  assert.equal(s.satchel.hatchet, 1, 'the hatchet is a tool: never used up');
  assert.equal(s.satchel.flint, 1);
});

test("leftover extras still give their bonus to the next fire (each bonus capped)", () => {
  const s = S.createGameState(WORLD3);
  Object.assign(s.satchel, { tinder: 3, kindling: 1, fuel: 1, flint: 1 });
  S.markFireLit(s, 0, 'teepee', RULES3);
  S.markFireOut(s);
  Object.assign(s.satchel, { kindling: 1, cabin: 3 });
  const plain = createFire(game(), RULES3, FIRE, 'cabin');
  const left = createFire(s, RULES3, FIRE, 'cabin');
  assert.ok(left.sparkWindow > plain.sparkWindow, 'the extra tinder carried over');
});

test('lighting the teepee learns the flame skill (area unlocking unchanged)', () => {
  const s = S.createGameState(WORLD3);
  S.markFireLit(s, 0, 'teepee', RULES3);
  assert.equal(s.skills.flame, true);
  S.markFireOut(s);
  s.viewId = 'a1-clearing';
  assert.equal(S.exitsOf({ ...s }, { ...WORLD3, oneForest: false }).forward, 'a2-start', 'in the full game the way to area 2 opens once the teepee is out');
});

test('a burning torch holds the clearing and the wisp points to the tea; it is never put out', () => {
  const s = S.createGameState(WORLD3);
  s.viewId = 'a1-clearing';
  for (const t of ['teepee', 'cabin']) { S.markFireLit(s, 0, t, RULES3); S.markFireOut(s); }
  S.markFireLit(s, 0, 'torch', RULES3);
  assert.deepEqual(S.exitsOf(s, WORLD3), {});
  assert.deepEqual(S.guide(s, WORLD3, RULES3), { tea: true });
});

// --- the world ---------------------------------------------------------------------

test('the long straight sticks lie in the root hollow (a dead end); the axe is not on the walk', () => {
  const sticks = items().filter((it) => it.role === 'cabin');
  assert.ok(sticks.length >= RULES3.fireNeeds.cabin.cabin && sticks.length <= 3);
  for (const it of sticks) {
    assert.equal(it.view, 'a1-hollow');
    assert.deepEqual([it.art].flat(), ['cabin-stick', 'stick']);
  }
  // The axe isn't on the walk any more: it lies by the fire ring with the log (the user, 2026-12-18).
  assert.equal(items().filter((it) => it.role === 'hatchet').length, 0);
  assert.ok(!('hatchet' in RULES3.fireNeeds.torch));
  assert.ok(isUprightKey('cabin-stick'), 'straight sticks lie on their side on the walk');
});

test('the world holds enough of every role for all three fires', () => {
  assert.deepEqual(validateWorld(WORLD3, { rules: RULES3 }), []);
  const bad = structuredClone(WORLD3);
  bad.views['a1-hollow'].items = bad.views['a1-hollow'].items.filter((it) => it.role !== 'cabin');
  assert.ok(validateWorld(bad, { rules: RULES3 }).some((e) => e.includes('cabin')));
});

test('following the wisp alone builds all three fires, putting out the first two, and ends at the tea', () => {
  const s = S.createGameState(WORLD3);
  const out = [];
  for (let steps = 0; steps < 600; steps++) {
    const g = S.guide(s, WORLD3, RULES3);
    assert.ok(g, `the wisp gave up in ${s.viewId}`);
    if (g.tea) {
      assert.deepEqual(s.firesBuilt, ['teepee', 'cabin', 'torch']);
      assert.deepEqual(out, ['teepee', 'cabin']);
      return;
    }
    if (g.item) assert.ok(S.gather(s, WORLD3, g.item.id));
    else if (g.dir) assert.ok(S.move(s, WORLD3, g.dir), `${s.viewId} ${g.dir}`);
    else if (g.putOut) { out.push(s.fireType); S.markFireOut(s); }
    else if (g.clearing) {
      const type = S.nextFire(s, RULES3);
      assert.deepEqual(S.missingFireRoles(s, RULES3), [], `the wisp sent you to build the ${type} without its materials`);
      S.markFireLit(s, 0, type, RULES3);
    } else assert.fail(JSON.stringify(g));
  }
  assert.fail('did not finish in 600 steps');
});

// --- art ----------------------------------------------------------------------------

test("the new pieces are registered for the user's cut-outs (cabin stick, torch log, hatchet, twine)", () => {
  assert.equal(FIRE_PIECE.cabinStick, 'cabin-stick');
  assert.equal(FIRE_PIECE.torchLog, 'torch-log');
  assert.equal(FIRE_PIECE.hatchet, 'hatchet');
  assert.equal(FIRE_PIECE.twine, 'twine');
  for (const k of ['cabin-stick', 'torch-log', 'hatchet', 'twine']) {
    assert.ok(FIRE_PIECE_KEYS.includes(k), k);
    assert.ok(PIECES[k]?.height > 0, k);
  }
  assert.equal(PIECES['cabin-stick'].upright, true);
  assert.equal(PIECES['torch-log'].upright, true);
});

test('the Campfire Pack: two fires (teepee, then the Swedish torch); the wisp alone leads through both to the tea', () => {
  assert.deepEqual(RULES.fireOrder, ['teepee', 'torch']);
  assert.deepEqual(validateWorld(WORLD, { rules: RULES }), []);
  assert.ok(!Object.values(WORLD.views).some((v) => v.items.some((it) => it.role === 'cabin')), 'no straight sticks on the walk');
  const s = S.createGameState(WORLD);
  S.markFireLit(s, 0, 'teepee', RULES);
  S.markFireOut(s);
  assert.equal(S.nextFire(s, RULES), 'torch');
});
