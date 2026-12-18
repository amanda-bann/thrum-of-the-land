import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKY, SCREEN, WONDERS } from '../src/config/tuning.js';
import { SKY_SHAPES } from '../src/data/skyShapes.js';
import { fitSkyShape, meanDirection } from '../src/core/skyMark.js';
import { fireflyTimes, makeSwarm, fireflyAt, swarmGone, exitPoint } from '../src/core/fireflies.js';
import { toHorizontal, observerLst, angularDistance } from '../src/core/sky.js';
import { WORLD } from '../src/data/world.js';

const hollow = WORLD.views['a1-hollow'].wonder;

test('the root hollow shows the Big Dipper, in its sky patch', () => {
  assert.equal(hollow.id, 'w-star-antler', 'state key kept');
  assert.equal(hollow.type, 'starMark');
  assert.equal(hollow.sky, 'bigDipper');
  // The open sky is at the upper left of a1-hollow.jpg.
  const b = hollow.box;
  assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= 320 && b.y + b.h <= 260, 'box in the upper-left sky');
});

test('the Big Dipper is above the horizon in the ending sky (with Cygnus high)', () => {
  const lst = observerLst(SKY.observer);
  for (const [, name, ra, dec] of SKY_SHAPES.bigDipper.stars) {
    const h = toHorizontal(ra, dec, SKY.observer.latDeg, lst);
    assert.ok(h.alt > 10, `${name} at ${h.alt.toFixed(1)} degrees`);
    assert.ok(h.az > 300 || h.az < 30, `${name} in the north (${h.az.toFixed(0)})`);
  }
  const deneb = toHorizontal(310.358, 45.28, SKY.observer.latDeg, lst);
  assert.ok(deneb.alt > 60, 'Cygnus high');
});

test('the Big Dipper fits the box, keeps its shape and stands the right way round', () => {
  const b = hollow.box;
  const fit = fitSkyShape(SKY_SHAPES.bigDipper, SKY.observer, b);
  assert.equal(fit.stars.length, 7);
  for (const s of fit.stars) {
    assert.ok(s.x >= b.x - 0.01 && s.x <= b.x + b.w + 0.01 && s.y >= b.y - 0.01 && s.y <= b.y + b.h + 0.01, `${s.name} in the box`);
  }
  const at = Object.fromEntries(fit.stars.map((s) => [s.name, s]));
  // Low in the north-west: bowl on the right, handle rising to the left.
  assert.ok(at.alkaid.x < at.mizar.x && at.mizar.x < at.dubhe.x, 'handle on the left');
  assert.ok(at.alkaid.y < at.dubhe.y, 'handle tip higher than the bowl');
  // Proportions: the pointers (Merak-Dubhe, 5.4 degrees) against Dubhe-Alkaid (25.7 degrees).
  const d = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const S = Object.fromEntries(SKY_SHAPES.bigDipper.stars.map(([, n, ra, dec]) => [n, [ra, dec]]));
  const ang = (a, c) => angularDistance(...S[a], ...S[c]);
  const ratio = (d(at.merak, at.dubhe) / d(at.dubhe, at.alkaid)) / (ang('merak', 'dubhe') / ang('dubhe', 'alkaid'));
  assert.ok(Math.abs(ratio - 1) < 0.05, `shape kept (${ratio.toFixed(3)})`);
  assert.equal(fit.lines.length, 7);
  const c = meanDirection(SKY_SHAPES.bigDipper.stars);
  assert.ok(c.dec > 50 && c.dec < 60 && c.ra > 170 && c.ra < 195, 'centred on the Dipper');
});

const F = { ...WONDERS.fireflies, ...WONDERS.firefliesExtra };
const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const swarm = (seed = 7) => {
  const n = F.count;
  const targets = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { targets[i * 2] = 380 + Math.cos(i) * 80; targets[i * 2 + 1] = 230 + Math.sin(i) * 80; }
  return makeSwarm(n, targets, { x: 380, y: 230 }, F, SCREEN, seeded(seed));
};
const offScreen = (p) => p.x < 0 || p.x > SCREEN.width || p.y < 0 || p.y > SCREEN.height;

test('fireflies: phases come in order', () => {
  const T = fireflyTimes(F);
  assert.ok(T.arrive < T.gathered && T.gathered < T.dance && T.dance < T.leave && T.leave < T.end);
  assert.ok(T.leave - T.dance >= 3000 && T.leave - T.dance <= 10000, 'a few seconds of dance');
});

test('fireflies: they hold the shape, dance on screen, then all end off screen and gone', () => {
  for (const seed of [1, 7, 42, 99]) {
    const s = swarm(seed);
    const T = s.times;
    for (let i = 0; i < s.n; i++) {
      const held = fireflyAt(s, i, T.dance, F);
      assert.ok(Math.hypot(held.x - s.targets[i * 2], held.y - s.targets[i * 2 + 1]) <= F.wanderPixels * Math.SQRT2 + 0.01, "in the shape");
      for (let t = T.dance; t <= T.leave; t += 100) assert.ok(!offScreen(fireflyAt(s, i, t, F)), `dancing on screen at ${t}`);
      const end = fireflyAt(s, i, T.end, F);
      assert.ok(end.gone && end.alpha === 0, 'gone');
      assert.ok(offScreen(end), 'off screen');
      // Just before it's gone it's already past the edge.
      const last = fireflyAt(s, i, T.leave + s.leaveDelay[i] + F.leaveMs * 0.995, F);
      assert.ok(offScreen(last), `off screen as it goes (${last.x.toFixed(0)}, ${last.y.toFixed(0)})`);
    }
    assert.ok(swarmGone(s, T.end));
    assert.ok(!swarmGone(s, T.end - 1));
  }
});

test('fireflies: no jumps between phases', () => {
  const s = swarm(3);
  const T = s.times;
  for (let i = 0; i < s.n; i++) {
    for (const t of [T.dance, T.leave + s.leaveDelay[i]]) {
      const a = { ...fireflyAt(s, i, t - 1, F) };
      const b = fireflyAt(s, i, t + 1, F);
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 3, `smooth at ${t}`);
    }
  }
});

test('exitPoint is past the screen edge by the margin', () => {
  const e = exitPoint(380, 230, -Math.PI / 4, SCREEN, 40);
  assert.ok(Math.abs(e.y + 40) < 1e-6 || Math.abs(e.x - SCREEN.width - 40) < 1e-6);
});
