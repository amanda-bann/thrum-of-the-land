import { test } from 'node:test';
import assert from 'node:assert/strict';
import { walkKind, walkCamera, arriveCamera, applyWalkParams } from '../src/core/walkMotion.js';
import { WALK } from '../src/config/tuning.js';

const SCREEN = { width: 1280, height: 720 };
const MID = { x: 640, y: 360 };
const REST = { zoom: 1, scrollX: 0, scrollY: 0 };
const near = (a, b, eps = 0.01) => Math.abs(a - b) <= eps;

// Where a world point is drawn (Phaser, camera origin 0.5).
const toScreen = (cam, p) => ({
  x: MID.x + cam.zoom * (p.x - cam.scrollX - MID.x),
  y: MID.y + cam.zoom * (p.y - cam.scrollY - MID.y),
});
// The world area the camera shows: the screen's corners mapped back.
const visible = (cam) => ({
  x0: (0 - MID.x) / cam.zoom + MID.x + cam.scrollX,
  x1: (SCREEN.width - MID.x) / cam.zoom + MID.x + cam.scrollX,
  y0: (0 - MID.y) / cam.zoom + MID.y + cam.scrollY,
  y1: (SCREEN.height - MID.y) / cam.zoom + MID.y + cam.scrollY,
});
const onPicture = (cam) => {
  const v = visible(cam);
  return v.x0 >= -0.01 && v.y0 >= -0.01 && v.x1 <= SCREEN.width + 0.01 && v.y1 <= SCREEN.height + 0.01;
};

test('walkKind: forward zooms, left and right slide, the rest fade', () => {
  assert.equal(walkKind('forward'), 'forward');
  assert.equal(walkKind('left'), 'side');
  assert.equal(walkKind('right'), 'side');
  assert.equal(walkKind('back'), 'back');
});

test('starts at rest', () => {
  assert.deepEqual(walkCamera('forward', 0, { x: 935, y: 430 }, SCREEN), REST);
  assert.deepEqual(walkCamera('right', 0, { x: 1220, y: 360 }, SCREEN), REST);
});

test('forward zooms 8% toward the exit and keeps it in place', () => {
  const cam = walkCamera('forward', 1, { x: 935, y: 430 }, SCREEN);
  assert.ok(near(cam.zoom, 1.08, 1e-9));
  const s = toScreen(cam, { x: 935, y: 430 });
  assert.ok(near(s.x, 935) && near(s.y, 430), JSON.stringify(s));
});

test('visible area stays on the picture', () => {
  for (const focus of [{ x: 60, y: 360 }, { x: 640, y: 80 }, { x: 1220, y: 700 }, { x: 0, y: 0 }]) {
    for (const t of [0, 0.5, 1]) assert.ok(onPicture(walkCamera('forward', t, focus, SCREEN)), JSON.stringify({ focus, t }));
  }
  for (const dir of ['left', 'right']) {
    for (const t of [0.5, 1]) assert.ok(onPicture(walkCamera(dir, t, { x: 0, y: 0 }, SCREEN)), JSON.stringify({ dir, t }));
  }
});

test('side slides 2.5% of the width', () => {
  const r = walkCamera('right', 1, { x: 1220, y: 360 }, SCREEN);
  assert.ok(near(r.scrollX, 32, 1e-9));
  assert.equal(r.scrollY, 0);
  assert.ok(near(r.zoom, 1 / 0.95, 1e-9));
  assert.ok(near(walkCamera('left', 1, { x: 60, y: 360 }, SCREEN).scrollX, -32, 1e-9));
});

test('back never moves', () => {
  assert.deepEqual(walkCamera('back', 1, { x: 640, y: 680 }, SCREEN), REST);
});

test('ends at rest', () => {
  assert.ok(near(arriveCamera(0).zoom, 1.03, 1e-9));
  assert.deepEqual(arriveCamera(1), REST);
});

test('URL settings', () => {
  const t = { ...WALK };
  applyWalkParams(t, new URLSearchParams('walkZoom=0.12&walkMs=1200&arriveZoom=0&slide=0.04'));
  assert.equal(t.zoom, 0.12);
  assert.equal(t.ms, 1200);
  assert.equal(t.arriveZoom, 0);
  assert.equal(t.slide, 0.04);

  const u = { ...WALK };
  applyWalkParams(u, new URLSearchParams('walkZoom=-1&walkMs=abc&slide='));
  assert.deepEqual(u, WALK);
  applyWalkParams(u, new URLSearchParams('walkMs=0'));
  assert.equal(u.ms, WALK.ms);
});

test('the tuning matches the design', () => {
  assert.deepEqual(WALK, { zoom: 0.08, ms: 900, fadeShare: 0.45, arriveZoom: 0.03, arriveMs: 500, slide: 0.025, sideMs: 700 });
});
