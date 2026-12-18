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
