import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keepOutside, fireKeepOut } from '../src/core/keepOut.js';
import { WISP } from '../src/config/tuning.js';
import { WORLD } from '../src/data/world.js';
import { clearingRect } from '../src/shared/viewArt.js';

const ring = clearingRect(WORLD.views['a1-clearing']);

test('a point outside the box is unchanged', () => {
  assert.deepEqual(keepOutside({ x: 0, y: 0 }, { x: 10, y: 10, w: 20, h: 20 }), { x: 0, y: 0 });
});

test('a point inside goes to the nearest edge', () => {
  assert.deepEqual(keepOutside({ x: 12, y: 20 }, { x: 10, y: 10, w: 20, h: 20 }), { x: 10, y: 20 }); // left is nearest
  assert.deepEqual(keepOutside({ x: 20, y: 11 }, { x: 10, y: 10, w: 20, h: 20 }), { x: 20, y: 10 }); // top is nearest
  assert.deepEqual(keepOutside({ x: 29, y: 20 }, { x: 10, y: 10, w: 20, h: 20 }), { x: 30, y: 20 }); // right
  assert.deepEqual(keepOutside({ x: 20, y: 28 }, { x: 10, y: 10, w: 20, h: 20 }), { x: 20, y: 30 }); // bottom
});

test('the keep-out box covers the flames plus the wisp margin', () => {
  const r = { x: 650, y: 445, w: 520, h: 230 };
  assert.deepEqual(fireKeepOut(r, { flameW: 260, flameH: 300, margin: 50 }), { x: 470, y: 95, w: 360, h: 400 });
});

test("the margin covers the wisp's glow plus its bob", () => {
  assert.ok(WISP.fire.margin >= WISP.glowRadius + WISP.idleBobPixels);
});

test('the resting spot while the fire burns is outside the keep-out box', () => {
  const box = fireKeepOut(ring, WISP.fire);
  const p = { x: WISP.fire.restX, y: WISP.fire.restY };
  assert.deepEqual(keepOutside(p, box), p);
});

test("the wisp's usual rest spot is inside the box, so the burning rest spot is needed", () => {
  const box = fireKeepOut(ring, WISP.fire);
  const p = { x: WISP.restX, y: WISP.restY };
  assert.notDeepEqual(keepOutside(p, box), p);
});

test('pointing at the fire from the burning rest spot stops outside the flames', () => {
  // As Wisp.pointToward does: guideOffset toward the ring's centre, then kept outside.
  const box = fireKeepOut(ring, WISP.fire);
  const home = { x: WISP.fire.restX, y: WISP.fire.restY };
  const dx = ring.x - home.x, dy = ring.y - home.y, d = Math.hypot(dx, dy);
  const k = Math.min(WISP.guideOffset, d) / d;
  const p = keepOutside({ x: home.x + dx * k, y: home.y + dy * k }, box);
  assert.ok(p.x <= box.x || p.x >= box.x + box.w || p.y <= box.y || p.y >= box.y + box.h);
});
