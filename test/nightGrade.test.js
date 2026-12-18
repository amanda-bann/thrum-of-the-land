import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gradePixel, gradeImageData } from '../src/art/nightGrade.js';
import { PIECES } from '../tools/art/manifest.js';
import { NIGHT_GRADE } from '../src/config/palette.js';

const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

test('black maps to the darkest stop, dimmed by keep', () => {
  assert.deepEqual(gradePixel(0, 0, 0), [4, 8, 8]);
});

test('white maps to the light stop plus the kept colour', () => {
  assert.deepEqual(gradePixel(255, 255, 255), [87, 112, 111]);
});

test('keep 0 is a pure gradient map', () => {
  assert.deepEqual(gradePixel(255, 255, 255, { ...NIGHT_GRADE, keep: 0 }), [0x5a, 0x85, 0x82]);
});

test('brighter input never gives darker output', () => {
  let prev = -1;
  for (let v = 0; v <= 255; v += 5) {
    const l = lum(gradePixel(v, v, v));
    assert.ok(l >= prev, `grey ${v} came out darker than grey ${v - 5}`);
    prev = l;
  }
});

test('gold keeps a little warmth at keep 0.4', () => {
  const [r, , b] = gradePixel(226, 194, 70); // Aspen gold
  assert.ok(r > b);
});

test('gradeImageData leaves alpha alone', () => {
  const d = new Uint8ClampedArray([255, 255, 255, 7]);
  gradeImageData(d);
  assert.deepEqual([...d], [87, 112, 111, 7]);
});

test('lift brings a graded piece part way back toward its own colour, alpha untouched', () => {
  const orig = new Uint8ClampedArray([200, 180, 160, 128]);
  const full = Uint8ClampedArray.from(orig); gradeImageData(full);
  const half = Uint8ClampedArray.from(orig); gradeImageData(half, NIGHT_GRADE, 0.5);
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(half[i] - (full[i] + orig[i]) / 2) <= 1, `channel ${i}`);
  assert.equal(half[3], 128);
  const none = Uint8ClampedArray.from(orig); gradeImageData(none, NIGHT_GRADE, 0);
  assert.deepEqual(none, full);
});

test('only the dark pieces are lifted (shovel, cone, twig, flint, tinder bed, sticks, torch log, hatchet, quartz, stirring stick), and by a share between 0 and 1', () => {
  const lifted = ['shovel', 'cone', 'twig', 'flint', 'tinder-bed', 'stick', 'cabin-stick', 'torch-log', 'hatchet', 'quartz', 'stir-stick'];
  for (const [k, p] of Object.entries(PIECES)) {
    if (lifted.includes(k)) assert.ok(p.lift > 0 && p.lift < 1, k);
    else assert.equal(p.lift, undefined, k);
  }
});
