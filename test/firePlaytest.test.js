// The fires after the user's playtest (2026-12-18): smaller, packed-in teepee kindling, the log cabin rebuilt as a
// real log cabin seen corner-on (a diamond of logs inside the stones), the Swedish torch's log lying beside the ring
// until a tap stands it up, and the torch's breath taking a few blows that each kick its flame up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RULES, FIRE } from '../src/config/tuning.js';
import { createFire, tap, holdStart, holdEnd, tick, stepsOf } from '../src/core/fireRules.js';
import { fireLook } from '../src/core/fireLook.js';
import { cabinLogs } from '../src/core/cabinLayout.js';

const game = (more = {}) => ({ satchel: { tinder: 1, kindling: 1, fuel: 1, flint: 1, branch: 0, cabin: 3, hatchet: 1, ...more } });
const V = FIRE.view;
// Inside the ring of stones: the ash bed's ellipse (ring units from the ring's centre).
const inAsh = (p) => {
  const a = V.ashBed;
  return ((p.x - a.dx) / a.rx) ** 2 + ((p.y - a.dy) / a.ry) ** 2 <= 1 + 1e-9;
};
function breatheToCatch(f) {
  holdStart(f);
  tick(f, FIRE, (f.catchAt + 0.01 - f.meter) / f.breathRate);
  return holdEnd(f, FIRE);
}

// --- the teepee ----------------------------------------------------------------

test('teepee: the kindling is small (a third to a half of the bigger sticks), packed into the pile', () => {
  const k = V.kindling, tp = V.teepee;
  assert.ok(k.h >= tp.h / 3 && k.h <= tp.h / 2, `kindling ${k.h} vs bigger sticks ${tp.h}`);
  assert.ok(k.spread < V.tinderBed.w / 2, 'the bases sit inside the grass pile');
});

test('teepee: the bigger sticks stand at full height, their feet inside the stones', () => {
  assert.equal(V.teepee.h, 120);
  const baseY = V.tinderBed.dy - V.teepee.baseDy;
  for (const dx of V.ring.fuel.slots) assert.ok(inAsh({ x: dx, y: baseY }), `bigger stick at ${dx}`);
});

// --- the log cabin -------------------------------------------------------------

test('cabin: three layers of two parallel logs, each layer crossing the one below (a diamond, corner-on)', () => {
  const logs = cabinLogs(V.cabin);
  assert.equal(logs.length, 6);
  for (const layer of [0, 1, 2]) {
    const pair = logs.filter((l) => l.layer === layer);
    assert.equal(pair.length, 2, `layer ${layer}`);
    assert.deepEqual(pair.map((l) => l.back).sort(), [false, true], 'one log behind the core, one in front');
    const dir = (l) => Math.atan2(l.b.y - l.a.y, l.b.x - l.a.x);
    const slope = (l) => Math.tan(dir(l));
    assert.ok(Math.abs(slope(pair[0]) - slope(pair[1])) < 1e-9, 'the pair is parallel');
    assert.ok(Math.abs(slope(pair[0])) > 0.1, 'diagonal, not straight across');
    if (layer > 0) {
      const below = logs.find((l) => l.layer === layer - 1);
      assert.ok(Math.sign(slope(below)) !== Math.sign(slope(pair[0])), 'it crosses the layer below');
    }
  }
});

test('cabin: biggest logs at the bottom, each layer resting higher on the one below', () => {
  const logs = cabinLogs(V.cabin);
  const by = (layer) => logs.find((l) => l.layer === layer);
  assert.ok(by(0).w > by(1).w && by(1).w > by(2).w, 'thinner going up');
  assert.ok(by(0).lift < by(1).lift && by(1).lift < by(2).lift, 'each layer sits higher');
});

test('cabin: every log lies within the stones (ends included), tight round the core', () => {
  for (const l of cabinLogs(V.cabin)) {
    const ground = (p) => ({ x: p.x, y: p.y + l.lift }); // where it rests, before the stacking lift
    assert.ok(inAsh(ground(l.a)) && inAsh(ground(l.b)), `log ${l.slot} reaches past the ash bed`);
  }
  assert.ok(V.cabin.core.tinder <= 0.35, 'the core tinder is half its old size');
});

// --- the Swedish torch ---------------------------------------------------------

test('torch: the log lies beside the ring; a tap on it stands it on end, then the hatchet', () => {
  assert.deepEqual(stepsOf(FIRE, 'torch'), ['stand', 'split', 'twine', 'tinder', 'spark', 'breath']);
  const f = createFire(game(), RULES, FIRE, 'torch');
  assert.equal(f.step, 'stand');
  assert.equal(fireLook(f, FIRE).stood, false);
  assert.equal(tap(f, FIRE), false, 'a tap elsewhere does nothing');
  assert.equal(f.lastEvent, 'nudge');
  assert.equal(tap(f, FIRE, 'hatchet'), false, 'not the hatchet yet');
  assert.equal(tap(f, FIRE, 'log'), true);
  assert.equal(f.lastEvent, 'placed');
  assert.equal(f.step, 'split');
  assert.equal(fireLook(f, FIRE).stood, true);
  assert.equal(fireLook({ done: true, type: 'torch' }, FIRE).stood, true, 'the tea and the stars draw it standing');
  assert.equal(fireLook(createFire(game(), RULES, FIRE, 'teepee'), FIRE).stood, true, 'no log to stand: nothing hidden');
});

test('torch: a few blows; each catch holds a bigger flame, and only the last makes it roar', () => {
  const B = FIRE.types.torch.breath;
  assert.ok(B.rounds >= 3);
  const f = createFire(game(), RULES, FIRE, 'torch');
  tap(f, FIRE, 'log');
  tap(f, FIRE, 'hatchet');
  for (let i = 0; i < FIRE.types.torch.cuts; i++) tap(f, FIRE, 'log');
  tap(f, FIRE); // twine
  tap(f, FIRE); // tinder
  f.sweepPos = FIRE.spark.target;
  tap(f, FIRE);
  assert.equal(f.step, 'breath');
  assert.equal(fireLook(f, FIRE).flame, 0, 'only the ember before the first catch');
  let last = 0;
  for (let r = 1; r < B.rounds; r++) {
    assert.equal(breatheToCatch(f), true);
    assert.equal(f.lastEvent, 'puff');
    const flame = fireLook(f, FIRE).flame;
    assert.ok(flame > last, `blow ${r} kicks it up`);
    assert.ok(flame >= FIRE.look.catchFlame && flame < 1, 'a small flame, held');
    // While you blow again it rises a little, and falls back if you stop short.
    holdStart(f); tick(f, FIRE, 0.5 * f.catchAt / f.breathRate);
    assert.ok(fireLook(f, FIRE).flame > flame, 'it rises as you blow');
    holdEnd(f, FIRE);
    f.meter = 0;
    last = flame;
  }
  assert.equal(breatheToCatch(f), true);
  assert.equal(f.done, true);
  assert.equal(fireLook(f, FIRE).flame, 1);
  const cabin = createFire(game(), RULES, FIRE, 'cabin');
  assert.ok(f.sparkWindow < cabin.sparkWindow, 'the torch keeps its very short spark window');
});
