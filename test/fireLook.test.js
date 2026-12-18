import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RULES, FIRE } from '../src/config/tuning.js';
import { createFire, tap, holdStart, holdEnd } from '../src/core/fireRules.js';
import { fireLook, pickFlames } from '../src/core/fireLook.js';
import { FIRE_PIECE_KEYS, FLAME_KEYS, fireArtImages } from '../src/shared/viewArt.js';
import { PIECES } from '../tools/art/manifest.js';

// Just enough game state for createFire: a satchel with one of each, or more fuel.
const game = (fuel = 1) => ({ satchel: { tinder: 1, kindling: 1, fuel, flint: 1, branch: 0 } });

// Play the fire's real rules forward to a step.
function fireAt(step, fuel = 1) {
  const f = createFire(game(fuel), RULES, FIRE);
  while (f.step !== step && !f.done) {
    if (f.step === 'spark') f.sweepPos = FIRE.spark.target;
    if (f.step === 'breath') { holdStart(f); f.meter = f.catchAt; holdEnd(f, FIRE); continue; }
    tap(f, FIRE);
  }
  return f;
}

test('no fire before the spark, an ember while breathing', () => {
  const fresh = fireLook(createFire(game(), RULES, FIRE), FIRE);
  assert.deepEqual(fresh, { tinder: false, kindling: 0, ember: 0, emberOn: false, flame: 0, light: 0, fuel: 0 });

  const f = fireAt('breath');
  f.meter = f.catchAt / 2;
  const look = fireLook(f, FIRE);
  assert.equal(look.tinder, true);
  assert.equal(look.kindling, FIRE.kindlingTaps);
  assert.ok(Math.abs(look.ember - 0.5) < 1e-9);
  assert.equal(look.flame, 0);
  assert.equal(look.light, 0);
});

test('kindling counts each twig as it is placed', () => {
  const f = fireAt('kindling');
  tap(f, FIRE);
  assert.equal(fireLook(f, FIRE).kindling, 1);
  assert.equal(fireLook(f, FIRE).ember, 0);
});

test('the catch lights a small flame, fuel grows it to full', () => {
  const f = fireAt('feed', 3);
  let look = fireLook(f, FIRE);
  assert.equal(look.flame, 0.25);
  assert.equal(look.ember, 1);
  assert.equal(look.fuel, 0);
  tap(f, FIRE);
  look = fireLook(f, FIRE);
  assert.ok(Math.abs(look.flame - 0.5) < 1e-9);
  assert.equal(look.fuel, 1);
  tap(f, FIRE);
  tap(f, FIRE);
  assert.equal(f.done, true);
  look = fireLook(f, FIRE);
  assert.ok(Math.abs(look.flame - (1 + f.extraFuel * FIRE.look.perExtraFuel)) < 1e-9);
  assert.equal(look.light, 1);
  assert.equal(look.fuel, 3);
});

test('a finished fire is bigger with extra fuel, but light stays at 1', () => {
  assert.ok(Math.abs(fireLook({ done: true, extraFuel: 2 }, FIRE).flame - 1.3) < 1e-9);
  assert.equal(fireLook({ done: true, extraFuel: 2 }, FIRE).light, 1);
  const done = fireLook({ done: true, extraFuel: 0 }, FIRE);
  assert.deepEqual(done, { tinder: true, kindling: FIRE.kindlingTaps, ember: 1, emberOn: true, flame: 1, light: 1, fuel: FIRE.look.doneBaseFuel });
  assert.equal(fireLook({ done: true, extraFuel: 2 }, FIRE).fuel, FIRE.look.doneBaseFuel + 2);
});

test('pickFlames uses only the frames that loaded, or the stand-in', () => {
  assert.deepEqual(pickFlames(['flame-1', 'flame-2'], (k) => k === 'flame-2'), ['flame-2']);
  assert.equal(pickFlames(['flame-1'], () => false), null);
  assert.equal(pickFlames([], () => true), null);
});

test('the fire plays the flames in video-time order, in-betweens 7-9 included; 2 and 5 sized down (user, 2026-12-17)', () => {
  // 1.5, 2.0, 2.5, 3.0, 3.5, 4.5, 5.0, 6.0, 6.5 s
  assert.deepEqual(FLAME_KEYS, ['flame-1', 'flame-2', 'flame-7', 'flame-3', 'flame-8', 'flame-9', 'flame-4', 'flame-5', 'flame-6']);
  for (const k of ['flame-2', 'flame-5']) assert.ok(PIECES[k].height < PIECES['flame-1'].height, k);
});

test("the game's fire art keys match the prep page's pieces", () => {
  assert.deepEqual([...FIRE_PIECE_KEYS, ...FLAME_KEYS].sort(), Object.keys(PIECES).sort());
  for (const k of FLAME_KEYS) assert.equal(PIECES[k].grade, false);
  const imgs = fireArtImages();
  assert.equal(imgs.length, FIRE_PIECE_KEYS.length + FLAME_KEYS.length);
  assert.deepEqual(imgs[0], { key: FIRE_PIECE_KEYS[0], url: `assets/art/${FIRE_PIECE_KEYS[0]}.png` });
});

test('the ember shows once the spark has caught, even with the breath meter at 0', () => {
  assert.equal(fireLook(fireAt('spark'), FIRE).emberOn, false);
  const f = fireAt('breath');
  f.meter = 0;
  const look = fireLook(f, FIRE);
  assert.equal(look.emberOn, true);
  assert.equal(look.ember, 0);
  assert.equal(fireLook(fireAt('feed'), FIRE).emberOn, true);
  assert.equal(fireLook({ done: true, extraFuel: 0 }, FIRE).emberOn, true);
});
