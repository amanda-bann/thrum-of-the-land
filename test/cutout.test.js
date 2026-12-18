import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alphaBounds, fitHeight, longAxisAngle } from '../src/art/cutout.js';
import { PIECES } from '../tools/art/manifest.js';

test('alphaBounds finds the visible part of a cut-out', () => {
  const w = 4, h = 3, data = new Uint8ClampedArray(w * h * 4);
  data[(1 * w + 2) * 4 + 3] = 255;
  assert.deepEqual(alphaBounds(data, w, h), { x: 2, y: 1, w: 1, h: 1 });
});

test('alphaBounds ignores faint alpha at or below the threshold', () => {
  const w = 3, h = 3, data = new Uint8ClampedArray(w * h * 4);
  data[3] = 8; // (0,0) alpha 8: not above threshold
  data[(2 * w + 2) * 4 + 3] = 9;
  assert.deepEqual(alphaBounds(data, w, h), { x: 2, y: 2, w: 1, h: 1 });
});

test('alphaBounds of a fully transparent image is null', () => {
  assert.equal(alphaBounds(new Uint8ClampedArray(4 * 3 * 4), 4, 3), null);
});

test('fitHeight keeps the aspect', () => {
  assert.deepEqual(fitHeight(400, 200, 100), { w: 200, h: 100 });
  assert.deepEqual(fitHeight(100, 30, 10), { w: 33, h: 10 });
});

test('every piece has a cut-out source, a height and a grade flag', () => {
  const keys = ['tinder-bed', 'twig', 'cone', 'stick', 'kindling-1', 'kindling-2', 'kindling-3', 'stir-stick', 'flint', 'shovel', 'pail', ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `flame-${n}`)];
  for (const k of keys) {
    const p = PIECES[k];
    assert.ok(p, k);
    assert.equal(p.source, `raw-art/cutouts/${k}.png`);
    assert.ok(p.height > 0);
    assert.equal(typeof p.grade, 'boolean');
    assert.equal(p.grade, !k.startsWith('flame-'));
  }
});

// A line of opaque pixels from (x0, y0) along (dx, dy), in a w x h image.
function line(w, h, x0, y0, dx, dy, n) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < n; i++) data[(Math.round(y0 + dy * i) * w + Math.round(x0 + dx * i)) * 4 + 3] = 255;
  return data;
}
const near = (a, b) => Math.abs(a - b) < 0.05;

test('longAxisAngle finds which way a long piece lies (y down, radians)', () => {
  assert.ok(near(longAxisAngle(line(40, 10, 2, 5, 1, 0, 30), 40, 10, 1), 0)); // lying flat
  assert.ok(near(Math.abs(longAxisAngle(line(10, 40, 5, 2, 0, 1, 30), 10, 40, 1)), Math.PI / 2)); // standing
  assert.ok(near(longAxisAngle(line(40, 40, 2, 2, 1, 1, 30), 40, 40, 1), Math.PI / 4)); // down to the right
});

test('longAxisAngle of a fully transparent image is null', () => {
  assert.equal(longAxisAngle(new Uint8ClampedArray(4 * 3 * 4), 4, 3), null);
});

test('the long pieces are turned upright; nothing else is', () => {
  const long = ['twig', 'stick', 'kindling-1', 'kindling-2', 'kindling-3', 'stir-stick', 'cabin-stick', 'torch-log'];
  for (const [k, p] of Object.entries(PIECES)) assert.equal(!!p.upright, long.includes(k), k);
});
