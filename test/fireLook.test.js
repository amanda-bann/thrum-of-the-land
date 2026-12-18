import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RULES, FIRE } from '../src/config/tuning.js';
import { createFire, tap, holdStart, holdEnd } from '../src/core/fireRules.js';
import { fireLook, pickFlames, flameSequence, flameOrderOf, wobbleShare, dyingLook } from '../src/core/fireLook.js';
import { FIRE_PIECE_KEYS, FLAME_KEYS, fireArtImages } from '../src/shared/viewArt.js';
import { PIECES } from '../tools/art/manifest.js';
import { itemArtImages } from '../src/shared/viewArt.js';
import { WORLD } from '../src/data/world.js';

// Just enough game state for createFire: a satchel with one of each, or more fuel.
const game = (fuel = 1) => ({ satchel: { tinder: 1, kindling: 1, fuel, flint: 1, branch: 0 } });

// Play the fire's real rules forward to a step.
function fireAt(step, fuel = 1) {
  const f = createFire(game(fuel), RULES, FIRE);
  while (f.step !== step && !f.done) {
    if (f.step === 'spark') f.sweepPos = FIRE.spark.target;
    if (f.step === 'breath' || f.step === 'breathMore') { holdStart(f); f.meter = f.catchAt; holdEnd(f, FIRE); continue; }
    tap(f, FIRE);
  }
  return f;
}

test('no fire before the spark, an ember while breathing', () => {
  const fresh = fireLook(createFire(game(), RULES, FIRE), FIRE);
  assert.deepEqual(fresh, { type: 'teepee', tinder: false, kindling: 0, stack: 0, cuts: 0, twine: false, stood: true, hatchetOut: false, ember: 0, emberOn: false, flame: 0, light: 0, fuel: 0 });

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

test('the catch lights a small flame, fuel grows it, the second breath makes it full', () => {
  const L = FIRE.look;
  const f = fireAt('feed', 3);
  let look = fireLook(f, FIRE);
  assert.equal(look.flame, L.catchFlame);
  assert.equal(look.ember, 1);
  assert.equal(look.fuel, 0);
  tap(f, FIRE);
  look = fireLook(f, FIRE);
  assert.ok(Math.abs(look.flame - (L.catchFlame + (L.fedFlame - L.catchFlame) / 3)) < 1e-9);
  assert.equal(look.fuel, 1);
  tap(f, FIRE);
  tap(f, FIRE);
  assert.equal(f.step, 'breathMore');
  holdStart(f); f.meter = f.catchAt; holdEnd(f, FIRE);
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
  assert.deepEqual(done, { type: 'teepee', tinder: true, kindling: FIRE.kindlingTaps, stack: 0, cuts: 0, twine: false, stood: true, hatchetOut: false, ember: 1, emberOn: true, flame: 1, light: 1, fuel: FIRE.look.doneBaseFuel });
  assert.equal(fireLook({ done: true, extraFuel: 2 }, FIRE).fuel, FIRE.look.doneBaseFuel + 2);
});

test('pickFlames uses only the frames that loaded, or the stand-in', () => {
  assert.deepEqual(pickFlames(['flame-1', 'flame-2'], (k) => k === 'flame-2'), ['flame-2']);
  assert.equal(pickFlames(['flame-1'], () => false), null);
  assert.equal(pickFlames([], () => true), null);
});

test('flameSequence: an order by number, and pingpong plays back without repeating the ends', () => {
  assert.deepEqual(flameSequence(['flame-1', 'flame-2'], null, 'forward'), ['flame-1', 'flame-2']);
  assert.deepEqual(flameSequence([], [3, 1, 2], 'forward'), ['flame-3', 'flame-1', 'flame-2']);
  assert.deepEqual(flameSequence([], [1, 2, 3, 4], 'pingpong'), ['flame-1', 'flame-2', 'flame-3', 'flame-4', 'flame-3', 'flame-2']);
  assert.deepEqual(flameSequence(['flame-1', 'flame-2'], null, 'pingpong'), ['flame-1', 'flame-2']);
});

test('the similar flame orders use each of the nine flames once', () => {
  const R = FIRE.view.ring;
  for (const order of Object.values(R.similarOrder)) assert.deepEqual([...order].sort(), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test("the fire's flame defaults are the user's pick (2026-12-17): always blending, similar order there and back, wobble, 700 ms", () => {
  const R = FIRE.view.ring;
  assert.deepEqual(flameOrderOf(R), R.similarOrder.pingpong);
  assert.equal(R.flameLoop, 'pingpong');
  assert.equal(R.wobble.on, true);
  assert.equal(R.handover.linear, true);
  assert.deepEqual([R.handover.inEnd, R.handover.outStart], [1, 0]);
  assert.equal(R.layers[0].frameMs, 700);
  assert.equal(flameOrderOf({ ...R, flameOrder: 'video' }), null);
  assert.deepEqual(flameOrderOf({ ...R, flameOrder: [2, 1] }), [2, 1]);
  assert.deepEqual(flameOrderOf({ ...R, flameLoop: 'forward' }), R.similarOrder.forward);
});

test('dyingLook: a burning fire is unchanged', () => {
  const L = dyingLook(1, FIRE.view.ring.dying);
  assert.deepEqual({ ...L, heartSize: undefined }, { size: 1, flameAlpha: 1, speed: 1, glow: 1, glowSize: 1, heart: 0, heartSize: undefined });
});

test('dyingLook: flames slow and fade into a glowing heart, which shrinks to a small centre, then nothing at cold', () => {
  const d = FIRE.view.ring.dying;
  const at = (h) => dyingLook(h, d);
  const hs = [1, 0.875, 0.75, 0.625, 0.5, 0.375, 0.25, 0.125, 0]; // the eight put-out steps
  for (let i = 1; i < hs.length; i++) {
    const [a, b] = [at(hs[i - 1]), at(hs[i])];
    assert.ok(b.speed < a.speed && b.flameAlpha <= a.flameAlpha && b.glowSize <= a.glowSize && b.heartSize <= a.heartSize, `step ${i}`);
  }
  assert.ok(at(0.5).flameAlpha > 0 && at(0.5).flameAlpha < 1, 'flames fading by the first feel');
  assert.ok(at(0.75).flameAlpha === 1 && at(0.75).heart === 0, 'the flames burn on through the first dirt and water');
  assert.ok(at(0.625).heart < 0.1, 'the heart comes in faint');
  assert.ok(at(0.5).heart > 0 && at(0.5).flameAlpha > 0.5, 'and blends in while the flames still show');
  assert.ok(at(0.125).flameAlpha < 0.01, 'only the heart is left by the last feel');
  assert.ok(at(0.25).heart > 0.4 && at(0.125).heart > 0.4, 'the heart glows near the end');
  for (const h of hs) assert.ok(at(h).heart <= d.heartAlpha, 'never brighter than heartAlpha');
  assert.ok(at(0.375).heartSize > at(0.25).heartSize, 'it keeps shrinking through the water and stirring');
  assert.ok(at(0.125).heartSize < at(0.25).heartSize, 'and shrinks to a small centre');
  assert.equal(at(0).heart, 0);
  assert.equal(at(0).glow, 0);
  assert.ok(at(0.01).glow < 0.05 && at(0.01).heart < 0.05, 'it fades out, rather than snapping off');
});

test('wobbleShare: still at the base, bends most towards the tip, scales with strength', () => {
  const w = { ...FIRE.view.ring.wobble, strength: 1 };
  for (const sec of [0, 0.3, 1.1]) assert.equal(Math.abs(wobbleShare(0, sec, w)), 0);
  const peak = (u, s) => Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(wobbleShare(u, i / 40, { ...w, strength: s }))));
  assert.ok(peak(1, 1) > peak(0.5, 1) && peak(0.5, 1) > 0);
  assert.ok(Math.abs(peak(1, 2) - 2 * peak(1, 1)) < 1e-9);
  assert.ok(peak(1, 1) <= w.waves.reduce((s, [, a]) => s + a, 0) + 1e-9);
});

test('the fire plays the flames in video-time order, in-betweens 7-9 included; 2 and 5 sized down (user, 2026-12-17)', () => {
  // 1.5, 2.0, 2.5, 3.0, 3.5, 4.5, 5.0, 6.0, 6.5 s
  assert.deepEqual(FLAME_KEYS, ['flame-1', 'flame-2', 'flame-7', 'flame-3', 'flame-8', 'flame-9', 'flame-4', 'flame-5', 'flame-6']);
  for (const k of ['flame-2', 'flame-5']) assert.ok(PIECES[k].height < PIECES['flame-1'].height, k);
});

test("the prep page's pieces are exactly the fire's art and the walk finds' cut-outs", () => {
  const walk = itemArtImages(WORLD).map((i) => i.key);
  assert.deepEqual([...FIRE_PIECE_KEYS, ...FLAME_KEYS, ...walk].sort(), Object.keys(PIECES).sort());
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
