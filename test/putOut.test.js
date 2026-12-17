import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PUT_OUT } from '../src/config/tuning.js';
import { createPutOut, putOutTap, putOutHoldStart, putOutHoldEnd, putOutTick, heatOf, emberShow } from '../src/core/putOutRules.js';

// Hold for `sec` in small ticks, then let go.
function hold(p, sec, dt = 0.05) {
  assert.equal(putOutHoldStart(p), true);
  for (let t = 0; t < sec - 1e-9; t += dt) putOutTick(p, PUT_OUT, dt);
  putOutHoldEnd(p);
}

function round(p) {
  assert.equal(putOutTap(p), true); // dirt
  assert.equal(putOutTap(p), true); // water
  hold(p, PUT_OUT.stirHoldSec);
  hold(p, PUT_OUT.feelHoldSec);
}

test('a fresh put-out starts at dirt, round 1', () => {
  assert.deepEqual(createPutOut(), { step: 'dirt', round: 1, holding: false, held: 0, warmFelt: false, done: false });
});

test('dirt and water are taps, stir and feel are holds', () => {
  const p = createPutOut();
  assert.equal(putOutHoldStart(p), false); // dirt is not a hold
  assert.equal(putOutTap(p), true); assert.equal(p.step, 'water');
  assert.equal(putOutTap(p), true); assert.equal(p.step, 'stir');
  assert.equal(putOutTap(p), false);
  hold(p, PUT_OUT.stirHoldSec);
  assert.equal(p.step, 'feel');
  assert.equal(putOutTap(p), false);
});

test('the first feel finds warmth and sends you round again', () => {
  const p = createPutOut();
  round(p);
  assert.equal(p.step, 'dirt');
  assert.equal(p.round, 2);
  assert.equal(p.warmFelt, true);
  assert.equal(p.done, false);
  assert.ok(heatOf(p, PUT_OUT) > 0);
});

test('the second round puts it out, and heat reaches 0', () => {
  const p = createPutOut();
  let last = heatOf(p, PUT_OUT);
  assert.equal(last, 1);
  const check = () => {
    const h = heatOf(p, PUT_OUT);
    assert.ok(h <= last, `heat rose from ${last} to ${h}`);
    last = h;
  };
  for (let r = 0; r < PUT_OUT.rounds; r++) {
    putOutTap(p); check();
    putOutTap(p); check();
    putOutHoldStart(p);
    while (p.step === 'stir') { putOutTick(p, PUT_OUT, 0.1); check(); }
    putOutHoldEnd(p);
    putOutHoldStart(p);
    while (p.step === 'feel' && !p.done) { putOutTick(p, PUT_OUT, 0.1); check(); }
    putOutHoldEnd(p);
  }
  assert.equal(p.done, true);
  assert.equal(heatOf(p, PUT_OUT), 0);
  // Once done, nothing moves.
  assert.equal(putOutTap(p), false);
  assert.equal(putOutHoldStart(p), false);
  putOutTick(p, PUT_OUT, 5);
  assert.equal(heatOf(p, PUT_OUT), 0);
});

test('letting go keeps the stirring done so far', () => {
  const p = createPutOut();
  putOutTap(p); putOutTap(p);
  hold(p, 0.6);
  assert.equal(p.step, 'stir');
  assert.equal(p.holding, false);
  assert.ok(Math.abs(p.held - 0.6) < 1e-6);
  putOutTick(p, PUT_OUT, 1); // not holding: nothing added
  assert.ok(Math.abs(p.held - 0.6) < 1e-6);
  hold(p, 0.6);
  assert.equal(p.step, 'feel');
  assert.equal(p.held, 0);
});

test('a finished stir ends the hold, so feeling is its own press', () => {
  const p = createPutOut();
  putOutTap(p); putOutTap(p);
  putOutHoldStart(p);
  putOutTick(p, PUT_OUT, PUT_OUT.stirHoldSec + 0.5);
  assert.equal(p.step, 'feel');
  assert.equal(p.holding, false);
  assert.equal(p.held, 0);
});

// The fire scene follows the heat directly every frame while holding (no tween), so it must only fall, and a hold
// finishing its step (or a round) must not make it jump.
test('held frame by frame, the heat only falls and never jumps when a hold finishes its step', () => {
  const p = createPutOut();
  const dt = 1 / 60;
  const maxStep = dt / Math.min(PUT_OUT.stirHoldSec, PUT_OUT.feelHoldSec) / (PUT_OUT.rounds * PUT_OUT.steps.length) + 1e-9;
  putOutTap(p); putOutTap(p); // dirt, water
  let last = heatOf(p, PUT_OUT);
  for (let i = 0; i < 1000 && p.round === 1; i++) {
    if (!p.holding) putOutHoldStart(p);
    putOutTick(p, PUT_OUT, dt);
    const h = heatOf(p, PUT_OUT);
    assert.ok(h <= last, `heat rose from ${last} to ${h}`);
    assert.ok(last - h <= maxStep, `heat jumped from ${last} to ${h}`);
    last = h;
  }
  assert.equal(p.round, 2);
  assert.equal(p.step, 'dirt');
});

test('embers: none while shovelling and pouring, warm in round 1, cold in the last round', () => {
  const cfg = { ...PUT_OUT, rounds: 2 };
  const p = createPutOut();
  assert.equal(emberShow(p, cfg), 'none'); // dirt
  putOutTap(p); assert.equal(emberShow(p, cfg), 'none'); // water
  putOutTap(p); assert.equal(emberShow(p, cfg), 'warm'); // stir, round 1
  p.step = 'feel'; assert.equal(emberShow(p, cfg), 'warm');
  p.round = 2; p.step = 'dirt'; assert.equal(emberShow(p, cfg), 'none');
  p.step = 'stir'; assert.equal(emberShow(p, cfg), 'cold');
  p.step = 'feel'; assert.equal(emberShow(p, cfg), 'cold');
  p.done = true; assert.equal(emberShow(p, cfg), 'none');
});

test('embers follow a real playthrough: warm through round 1, cold through the last', () => {
  const p = createPutOut();
  const seen = [];
  const note = () => { const e = emberShow(p, PUT_OUT); if (seen.at(-1) !== e) seen.push(e); };
  for (let r = 0; r < PUT_OUT.rounds; r++) {
    note(); putOutTap(p); note(); putOutTap(p); note();
    hold(p, PUT_OUT.stirHoldSec + 0.1); note();
    hold(p, PUT_OUT.feelHoldSec + 0.1); note();
  }
  assert.equal(p.done, true);
  assert.deepEqual(seen, ['none', 'warm', 'none', 'cold', 'none']);
});
