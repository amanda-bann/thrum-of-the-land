import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import * as R from '../src/rules.js';

const cfg = structuredClone(CONFIG);

function gatherAll(s) {
  // edge -> path -> fork -> stream -> fork -> clearing, taking everything
  R.gather(s, cfg, 'grass');
  R.move(s, cfg, 'forward');
  R.gather(s, cfg, 'twigs');
  R.gather(s, cfg, 'bark');
  R.move(s, cfg, 'forward');
  R.gather(s, cfg, 'sticks');
  R.gather(s, cfg, 'cone');
  R.move(s, cfg, 'left');
  R.gather(s, cfg, 'flint');
  R.gather(s, cfg, 'branch');
  R.move(s, cfg, 'back');
  R.move(s, cfg, 'right');
}

function toBreath(s) {
  R.tapRing(s, cfg); // start
  R.tapRing(s, cfg); // tinder
  for (let i = 0; i < cfg.fire.kindlingTaps; i++) R.tapRing(s, cfg);
  s.fire.sweepPos = cfg.fire.spark.target;
  assert.equal(R.tapRing(s, cfg), true);
  assert.equal(s.fire.step, 'breath');
}

test('cannot start the fire with items missing; outlines list them', () => {
  const s = R.createState(cfg);
  R.move(s, cfg, 'forward');
  R.move(s, cfg, 'forward');
  R.move(s, cfg, 'right');
  assert.equal(s.viewId, 'clearing');
  assert.equal(R.tapRing(s, cfg), false);
  assert.deepEqual(s.missing, ['tinder', 'kindling', 'fuel', 'flint']);
});

test('items can only be taken once and moving needs a real exit', () => {
  const s = R.createState(cfg);
  assert.equal(R.gather(s, cfg, 'grass'), true);
  assert.equal(R.gather(s, cfg, 'grass'), false);
  assert.equal(R.move(s, cfg, 'left'), false);
  assert.equal(s.satchel.tinder, 1);
});

test('extras are capped and widen the spark window', () => {
  const s = R.createState(cfg);
  s.satchel.tinder = 10;
  assert.equal(R.extras(s, cfg, 'tinder'), cfg.rules.extrasCap);
  assert.ok(R.sparkWindow(s, cfg) > cfg.fire.spark.windowBase);
});

test('a spark miss fizzles but never loses', () => {
  const s = R.createState(cfg);
  gatherAll(s);
  R.tapRing(s, cfg);
  R.tapRing(s, cfg);
  for (let i = 0; i < cfg.fire.kindlingTaps; i++) R.tapRing(s, cfg);
  s.fire.sweepPos = 0;
  assert.equal(R.tapRing(s, cfg), false);
  assert.equal(s.fire.step, 'spark');
  assert.equal(s.mode, 'fire');
});

test('full happy path wins', () => {
  const s = R.createState(cfg);
  gatherAll(s);
  toBreath(s);
  R.holdStart(s);
  R.tick(s, cfg, (cfg.fire.breath.catchAt + 0.01) / R.breathRate(s, cfg));
  assert.equal(R.holdEnd(s, cfg), true);
  for (let i = 0; i < s.satchel.fuel; i++) R.tapRing(s, cfg);
  assert.equal(s.mode, 'won');
});

test('overblowing maxOverblows times loses', () => {
  const s = R.createState(cfg);
  gatherAll(s);
  toBreath(s);
  for (let i = 0; i < cfg.fire.breath.maxOverblows; i++) {
    R.holdStart(s);
    R.tick(s, cfg, 10);
    R.holdEnd(s, cfg);
  }
  assert.equal(s.mode, 'lost');
});

test('with loseEnabled false, overblowing never loses', () => {
  const c = structuredClone(CONFIG);
  c.rules.loseEnabled = false;
  const s = R.createState(c);
  s.viewId = 'clearing';
  s.satchel = { tinder: 1, kindling: 1, fuel: 1, flint: 1 };
  R.tapRing(s, c); R.tapRing(s, c);
  for (let i = 0; i < c.fire.kindlingTaps; i++) R.tapRing(s, c);
  s.fire.sweepPos = c.fire.spark.target;
  R.tapRing(s, c);
  for (let i = 0; i < 10; i++) { R.holdStart(s); R.tick(s, c, 10); R.holdEnd(s, c); }
  assert.equal(s.mode, 'fire');
});

test('holding after an overblow does nothing until released', () => {
  const s = R.createState(cfg);
  gatherAll(s);
  toBreath(s);
  R.holdStart(s);
  R.tick(s, cfg, 10);
  assert.equal(s.fire.mustRelease, true);
  assert.equal(R.holdStart(s), false);
});
