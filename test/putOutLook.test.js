import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crumbOutline, streamPoint, streamAngle, streamSpan, streamRibbon, dropOutline } from '../src/core/putOutLook.js';

// A small seeded random, so the shapes are the same each run.
function seeded(seed = 1) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

const from = { x: 800, y: 300 }, to = { x: 700, y: 460 };

test('a crumb is an irregular outline inside the unit circle', () => {
  const pts = crumbOutline(seeded(3), { sides: 7, jag: 0.4, squash: 0.8 });
  assert.equal(pts.length, 7);
  const radii = pts.map((p) => Math.hypot(p.x, p.y / 0.8));
  for (const r of radii) assert.ok(r >= 0.6 - 1e-9 && r <= 1 + 1e-9, `radius ${r}`);
  assert.ok(Math.max(...radii) - Math.min(...radii) > 0.01, 'not a perfect circle');
});

test('the stream starts at the lip and lands at the target', () => {
  assert.deepEqual(streamPoint(from, to, 0, { wobble: 6, phase: 1 }), from);
  const end = streamPoint(from, to, 1, { wobble: 0 });
  assert.deepEqual(end, to);
});

test('the stream falls like poured water: slow at the lip, faster lower down', () => {
  const a = streamPoint(from, to, 0.25), b = streamPoint(from, to, 0.5), c = streamPoint(from, to, 0.75);
  assert.ok(b.y - a.y < c.y - b.y);
  assert.equal(streamAngle(from, to, 0), Math.PI); // leaving the lip sideways, toward the fire on the left
  assert.ok(streamAngle(from, to, 1) < Math.PI && streamAngle(from, to, 1) > Math.PI / 2); // falling down-left
});

test('the wobble never moves the lip and stays within its size', () => {
  for (let u = 0; u <= 1; u += 0.1) {
    const still = streamPoint(from, to, u), wavy = streamPoint(from, to, u, { wobble: 5, phase: 2.3 });
    assert.ok(Math.abs(wavy.x - still.x) <= 5 * u + 1e-9);
    assert.equal(wavy.y, still.y);
  }
});

test('the stream pours in, holds, then runs out', () => {
  const cfg = { startAt: 0.2, stopAt: 0.75, fall: 0.15 };
  assert.deepEqual(streamSpan(0.1, cfg), { head: 0, tail: 0 });
  const mid = streamSpan(0.275, cfg);
  assert.ok(mid.head > 0.4 && mid.head < 0.6 && mid.tail === 0);
  assert.deepEqual(streamSpan(0.5, cfg), { head: 1, tail: 0 });
  assert.deepEqual(streamSpan(1, cfg), { head: 1, tail: 1 });
});

test('the ribbon is empty with no water in the air, and thins toward the ground', () => {
  assert.deepEqual(streamRibbon(from, to, { head: 0, tail: 0 }), []);
  const pts = streamRibbon(from, to, { head: 1, tail: 0 }, { n: 10, w0: 10, taper: 0.5 });
  assert.equal(pts.length, 22);
  const top = Math.hypot(pts[0].x - pts[21].x, pts[0].y - pts[21].y);
  const bottom = Math.hypot(pts[10].x - pts[11].x, pts[10].y - pts[11].y);
  assert.ok(Math.abs(top - 10) < 1e-9);
  assert.ok(Math.abs(bottom - 5) < 1e-9);
});

test('a droplet is longer than it is wide, along its direction', () => {
  const pts = dropOutline(0, 0, 0, 12, 4);
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  assert.ok(Math.max(...xs) - Math.min(...xs) > 2 * (Math.max(...ys) - Math.min(...ys)));
});
