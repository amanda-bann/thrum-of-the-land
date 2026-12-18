import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEA } from '../src/config/tuning.js';
import { createTea, teaTap, teaTick, steamOf, TEA_STEPS } from '../src/core/teaRules.js';

const wait = (t, sec, dt = 0.05) => { for (let s = 0; s < sec - 1e-9; s += dt) teaTick(t, TEA, dt); };

test('the tea goes hang, swing, heat, swing back, pour, drink, in that order', () => {
  assert.deepEqual(TEA_STEPS, ['hang', 'swing', 'heat', 'swingBack', 'pour', 'drink']);
  const t = createTea();
  const seen = [t.step];
  assert.equal(teaTap(t), true); seen.push(t.step);
  assert.equal(teaTap(t), true); seen.push(t.step);
  wait(t, TEA.heatSec + 0.1); seen.push(t.step);
  assert.equal(teaTap(t), true); seen.push(t.step);
  assert.equal(teaTap(t), true); seen.push(t.step);
  assert.equal(teaTap(t), true);
  assert.deepEqual(seen, ['hang', 'swing', 'heat', 'swingBack', 'pour', 'drink']);
  assert.equal(t.done, true);
});

test('the hot kettle must swing back from the fire before it can be poured', () => {
  const t = createTea();
  teaTap(t); teaTap(t);
  wait(t, TEA.heatSec * 2); // hot, still over the fire
  assert.equal(t.step, 'swingBack');
  assert.notEqual(t.step, 'pour');
  teaTap(t); // swing it back
  assert.equal(t.step, 'pour');
  wait(t, TEA.heatSec); // time alone never moves it on
  assert.equal(t.step, 'pour');
  assert.equal(steamOf(t, TEA), 1); // still hot and steaming once swung back
});

test('taps while the water heats do nothing; only time moves it on', () => {
  const t = createTea();
  teaTap(t); teaTap(t);
  assert.equal(t.step, 'heat');
  for (let i = 0; i < 10; i++) assert.equal(teaTap(t), false);
  assert.equal(t.step, 'heat');
  wait(t, TEA.heatSec / 2);
  assert.equal(t.step, 'heat');
  wait(t, TEA.heatSec / 2 + 0.1);
  assert.equal(t.step, 'swingBack');
});

test('the water only heats on the hook over the fire', () => {
  const t = createTea();
  wait(t, TEA.heatSec * 3);
  assert.equal(t.step, 'hang');
  assert.equal(t.heat, 0);
});

test('steam starts part way through the wait, and never boils over', () => {
  const t = createTea();
  teaTap(t);
  assert.equal(steamOf(t, TEA), 0);
  teaTap(t);
  assert.equal(steamOf(t, TEA), 0);
  wait(t, TEA.heatSec * TEA.steamFrom * 0.9);
  assert.equal(steamOf(t, TEA), 0);
  wait(t, TEA.heatSec * 0.3);
  assert.ok(steamOf(t, TEA) > 0 && steamOf(t, TEA) < 1);
  wait(t, TEA.heatSec * 10); // left on the hook for ages
  assert.equal(t.heat, 1);
  assert.equal(steamOf(t, TEA), 1);
  assert.equal(t.step, 'swingBack');
});

test('done is the end: more taps change nothing', () => {
  const t = createTea();
  teaTap(t); teaTap(t); wait(t, TEA.heatSec + 1); teaTap(t); teaTap(t); teaTap(t);
  assert.equal(t.done, true);
  assert.equal(teaTap(t), false);
  assert.equal(t.done, true);
});

import { steepShare, mixColor, cupSurface, drinkHandoff } from '../src/core/teaRules.js';
import { KETTLE_WATER, MINT_TEA } from '../src/config/palette.js';

test('the water steeps to tea over TEA.steep.sec, softly, and stays tea', () => {
  const S = TEA.steep;
  assert.equal(steepShare(0, S), 0);
  assert.equal(steepShare(-1, S), 0);
  const mid = steepShare(S.sec / 2, S);
  assert.ok(Math.abs(mid - 0.5) < 1e-9);
  assert.ok(steepShare(S.sec * 0.1, S) < 0.1); // starts gently
  let last = 0;
  for (let i = 1; i <= 20; i++) { const v = steepShare((S.sec * i) / 20, S); assert.ok(v >= last); last = v; }
  assert.equal(steepShare(S.sec, S), 1);
  assert.equal(steepShare(S.sec * 5, S), 1);
});

test('colours mix channel by channel', () => {
  assert.equal(mixColor(0x000000, 0xffffff, 0), 0x000000);
  assert.equal(mixColor(0x000000, 0xffffff, 1), 0xffffff);
  assert.equal(mixColor(0x000000, 0xff8040, 0.5), 0x804020);
  assert.equal(mixColor(0x102030, 0x405060, 2), 0x405060); // clamped
});

test('the cup goes from watery bluish grey and see-through to the tea colour', () => {
  const look = { water: KETTLE_WATER, tea: MINT_TEA };
  const S = TEA.steep;
  const start = cupSurface(0, look, S), end = cupSurface(1, look, S), mid = cupSurface(0.5, look, S);
  assert.equal(start.color, KETTLE_WATER);
  assert.equal(start.alpha, S.waterAlpha);
  assert.equal(end.color, MINT_TEA);
  assert.equal(end.alpha, S.teaAlpha);
  assert.ok(S.waterAlpha < S.teaAlpha && S.waterAlpha < 1); // the water is clearer than the tea
  assert.ok(mid.alpha > start.alpha && mid.alpha < end.alpha);
  // The water is bluish: more blue than red.
  assert.ok((KETTLE_WATER & 0xff) > (KETTLE_WATER >> 16));
});

test('drinking: the cup is gone before the held mug starts up, so they are never seen together', () => {
  const D = TEA.drink, rise = TEA.heldMug.riseMs;
  assert.deepEqual(drinkHandoff(0, D, rise), { cup: 1, lift: 0, mug: 0 });
  for (let ms = 0; ms <= D.fadeMs + rise + 200; ms += 25) {
    const h = drinkHandoff(ms, D, rise);
    if (h.mug > 0) assert.equal(h.cup, 0, `both at ${ms} ms`);
    assert.ok(h.cup >= 0 && h.cup <= 1 && h.mug >= 0 && h.mug <= 1);
  }
  assert.ok(D.fadeMs <= 600); // a quick fade
  assert.equal(drinkHandoff(D.fadeMs, D, rise).cup, 0);
  assert.equal(drinkHandoff(D.fadeMs + rise, D, rise).mug, 1);
});
