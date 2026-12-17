import { test } from 'node:test';
import assert from 'node:assert/strict';
import { frameTimes, FRAME_SOURCE } from '../tools/art/manifest.js';

test('frameTimes never goes past the fire part of the video', () => {
  assert.deepEqual(frameTimes(0, 60, 2.5, 10), [0, 2.5, 5, 7.5, 10]);
  assert.deepEqual(frameTimes(8, 9, 0.5, 10), [8, 8.5, 9]);
  assert.deepEqual(frameTimes(12, 20, 1, 10), []);
});

test('frameTimes copes with odd input and rounds to 0.1 s', () => {
  assert.deepEqual(frameTimes(0, 1, 0.3, 10), [0, 0.3, 0.6, 0.9]);
  assert.deepEqual(frameTimes(0, 1, 0, 10), []);
  assert.deepEqual(frameTimes(NaN, 5, 1, 10), []);
  assert.deepEqual(frameTimes(-3, 1, 1, 10), [0, 1]);
});

test('the video source is capped at 10 seconds', () => {
  assert.equal(FRAME_SOURCE.maxSec, 10);
  assert.equal(FRAME_SOURCE.file, 'raw-art/IMG_8156.MOV');
});

test('frameTimes clamps tiny steps so there are no duplicates and no endless loop', () => {
  const base = frameTimes(0, 1, 0.1, 10);
  assert.deepEqual(frameTimes(0, 1, 0.01, 10), base);
  const t0 = Date.now();
  assert.deepEqual(frameTimes(0, 1, 1e-9, 10), base);
  assert.ok(Date.now() - t0 < 1000);
  assert.equal(new Set(frameTimes(0, 1, 0.01, 10)).size, base.length);
});
