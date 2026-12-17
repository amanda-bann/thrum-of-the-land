import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gradePixel, gradeImageData } from '../src/art/nightGrade.js';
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
