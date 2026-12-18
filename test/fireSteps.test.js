// The first fire reworked (design 2026-12-18, section 1): the steps come from each fire's own list, the teepee's
// ends with a second breath, and the walk's tinder, kindling and fuel roles match the new order.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RULES, FIRE, PIECE_RES } from '../src/config/tuning.js';
import { createFire, tap, holdStart, holdEnd, tick, stepKind, stepsOf } from '../src/core/fireRules.js';
import { fireLook } from '../src/core/fireLook.js';
import { WORLD } from '../src/data/world.js';
import { PIECES, prepHeight } from '../tools/art/manifest.js';
import { pieceScale } from '../src/shared/viewArt.js';

const game = (fuel = 1) => ({ satchel: { tinder: 1, kindling: 1, fuel, flint: 1, branch: 0 } });

// One breath that catches: hold until just past the catch line, then let go.
function breatheToCatch(f) {
  holdStart(f);
  tick(f, FIRE, (f.catchAt + 0.01 - f.meter) / f.breathRate);
  return holdEnd(f, FIRE);
}

test("the teepee's steps, in the user's order: tinder, kindling, spark, blow, bigger sticks, blow more", () => {
  assert.deepEqual(stepsOf(FIRE, 'teepee'), ['tinder', 'kindling', 'spark', 'breath', 'feed', 'breathMore']);
  assert.deepEqual(createFire(game(), RULES, FIRE).steps, stepsOf(FIRE, 'teepee'));
  assert.equal(createFire(game(), RULES, FIRE).type, 'teepee'); // the default fire
});

test('both blows are breaths; every other step is its own kind', () => {
  assert.equal(stepKind('breath'), 'breath');
  assert.equal(stepKind('breathMore'), 'breath');
  for (const s of ['tinder', 'kindling', 'spark', 'feed']) assert.equal(stepKind(s), s);
});

test('feeding the last stick leads to the second breath, and that breath lights the fire', () => {
  const f = createFire(game(2), RULES, FIRE);
  tap(f, FIRE);
  for (let i = 0; i < FIRE.kindlingTaps; i++) tap(f, FIRE);
  f.sweepPos = FIRE.spark.target;
  tap(f, FIRE);
  assert.ok(breatheToCatch(f));
  assert.equal(f.step, 'feed');
  assert.equal(f.meter, 0);
  for (let i = 0; i < f.fuelTotal; i++) tap(f, FIRE);
  assert.equal(f.step, 'breathMore');
  assert.equal(f.done, false);
  assert.equal(tap(f, FIRE), false, 'a tap does nothing while breathing');
  // Too short a breath, then too long: neither fails, nor finishes.
  holdStart(f); tick(f, FIRE, 0.1); assert.equal(holdEnd(f, FIRE), false); assert.equal(f.lastEvent, 'short');
  holdStart(f); tick(f, FIRE, 10); assert.equal(f.lastEvent, 'dimmed'); holdEnd(f, FIRE);
  assert.equal(f.step, 'breathMore');
  assert.ok(breatheToCatch(f));
  assert.equal(f.done, true);
  assert.equal(f.lastEvent, 'lit');
});

test('the second breath has its own catch line and rate, widened by extra kindling like the first', () => {
  const base = createFire(game(), RULES, FIRE);
  const rich = createFire({ satchel: { tinder: 9, kindling: 9, fuel: 9, flint: 1, branch: 0 } }, RULES, FIRE);
  const B = { ...FIRE.breath, ...FIRE.breathMore };
  assert.equal(base.breaths.breathMore.catchAt, B.catchAt);
  assert.equal(base.breaths.breathMore.rate, B.fillPerSec);
  assert.ok(Math.abs(rich.breaths.breathMore.catchAt - (B.catchAt - RULES.extrasCap * FIRE.breath.catchWidenPerExtraKindling)) < 1e-9);
  // Moving on to it switches the meter's settings.
  const f = createFire(game(), RULES, FIRE);
  f.step = 'feed';
  f.fuelAdded = f.fuelTotal - 1;
  tap(f, FIRE);
  assert.equal(f.catchAt, f.breaths.breathMore.catchAt);
  assert.equal(f.breathRate, f.breaths.breathMore.rate);
});

test('a fire type can list its own steps (ready for the log cabin and the Swedish torch)', () => {
  const cfg = { ...FIRE, types: { ...FIRE.types, tiny: { steps: ['tinder', 'spark', 'breath'] } } };
  const f = createFire(game(), RULES, cfg, 'tiny');
  assert.deepEqual(f.steps, ['tinder', 'spark', 'breath']);
  tap(f, cfg);
  assert.equal(f.step, 'spark');
  f.sweepPos = cfg.spark.target;
  tap(f, cfg);
  assert.equal(f.step, 'breath');
  assert.ok(breatheToCatch(f));
  assert.equal(f.done, true);
  assert.equal(f.lastEvent, 'lit');
  // fireLook follows the type's own list: its last breath lights the full fire.
  assert.equal(fireLook(f, cfg).flame, 1);
});

test('the look: the catch is small, the bigger sticks grow it, the second breath lifts it, then the big flame', () => {
  const L = FIRE.look;
  const f = createFire(game(2), RULES, FIRE);
  tap(f, FIRE);
  for (let i = 0; i < FIRE.kindlingTaps; i++) tap(f, FIRE);
  f.sweepPos = FIRE.spark.target;
  tap(f, FIRE);
  breatheToCatch(f);
  assert.equal(fireLook(f, FIRE).flame, L.catchFlame);
  tap(f, FIRE);
  const share = 1 / f.fuelTotal; // each bigger stick grows it a share of the way to fedFlame
  assert.ok(Math.abs(fireLook(f, FIRE).flame - (L.catchFlame + (L.fedFlame - L.catchFlame) * share)) < 1e-9);
  for (let i = 1; i < f.fuelTotal; i++) tap(f, FIRE);
  let look = fireLook(f, FIRE);
  assert.equal(f.step, 'breathMore');
  assert.ok(Math.abs(look.flame - L.fedFlame) < 1e-9);
  assert.equal(look.ember, 1);
  assert.equal(look.fuel, f.fuelTotal);
  f.meter = f.catchAt; // breathing: the flame lifts toward the big one
  look = fireLook(f, FIRE);
  assert.ok(Math.abs(look.flame - (L.fedFlame + (1 - L.fedFlame) * L.breathLift)) < 1e-9);
  assert.ok(look.flame < 1);
  breatheToCatch(f);
  look = fireLook(f, FIRE);
  assert.equal(look.flame, 1 + f.extraFuel * L.perExtraFuel);
  assert.equal(look.light, 1);
});

test('gathering roles: the pine cone and twigs are tinder, the fallen and long sticks kindling, the stout branch fuel', () => {
  const role = (id) => Object.values(WORLD.views).flatMap((v) => v.items).find((it) => it.id === id).role;
  assert.equal(role('a1-cone'), 'tinder');
  assert.equal(role('a1-twigs'), 'tinder');
  assert.equal(role('a1-stick1'), 'kindling');
  assert.equal(role('a1-stick2'), 'kindling');
  assert.equal(role('a1-stick3'), 'fuel');
});

test('cut-outs are prepared at PIECE_RES times the size they are drawn, so on-screen sizes stay the same', () => {
  assert.equal(PIECE_RES, 2);
  assert.equal(prepHeight(PIECES.cone), PIECES.cone.height * PIECE_RES);
  // A piece prepared for a 520-wide ring at PIECE_RES is drawn at 1 / PIECE_RES there.
  assert.equal(pieceScale(FIRE.view.ring.artRingW), 1 / PIECE_RES);
  assert.equal(prepHeight(PIECES.cone) * pieceScale(FIRE.view.ring.artRingW), PIECES.cone.height);
});

test('the dark pieces are lifted so they read against the ash', () => {
  for (const k of ['cone', 'twig', 'flint', 'tinder-bed', 'shovel']) assert.ok(PIECES[k].lift > 0 && PIECES[k].lift < 1, k);
});
