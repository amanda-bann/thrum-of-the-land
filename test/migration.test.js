import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKY } from '../src/config/tuning.js';
import { makeProjection } from '../src/core/sky.js';
import { migrationPath, flockAt, makeFlock, beatSec, wingPhase, wingPose } from '../src/core/migration.js';
import { BRIGHT_STARS, NAMED_STARS } from '../src/data/brightStars.js';

const M = SKY.migration;
const starAt = (name) => { const s = BRIGHT_STARS.find((r) => r[0] === NAMED_STARS[name]); return { ra: s[1], dec: s[2] }; };
const sadr = starAt('sadr');
const project = makeProjection(SKY.observer, SKY.centre, SKY.screen);
const sadrPx = project(sadr.ra, sadr.dec);
const path = migrationPath(SKY, sadr);

test('the projection also places compass directions, consistent with stars', () => {
  const q = project.horizon(sadrPx.alt, path.at(0).az);
  assert.ok(Math.hypot(q.x - sadrPx.x, q.y - sadrPx.y) < 0.5, JSON.stringify(q));
});

test('the swans fly the way the star swan does: in from the north-north-west, out to the south-south-west', () => {
  const a = path.at(M.fromDeg), b = path.at(M.toDeg);
  assert.ok(a.az > 315 && a.az < 360, `start az ${a.az}`);
  assert.ok(b.az > 170 && b.az < 215, `end az ${b.az}`);
  assert.ok(a.alt > 0 && b.alt > 0, 'above the horizon');
});
test('the path passes right over Cygnus (Sadr)', () => {
  const p = path.at(0);
  assert.ok(Math.hypot(p.x - sadrPx.x, p.y - sadrPx.y) < 2, 'through Sadr on screen');
  close(p.alt, sadrPx.alt, 0.01, 'alt');
});

test('on screen it comes in over the right-hand wing and runs down-left at about 45 degrees, off screen at both ends', () => {
  const a = path.at(M.fromDeg), b = path.at(M.toDeg);
  const off = (p, m) => p.x < -m || p.x > 1280 + m || p.y < -m || p.y > 720 + m;
  assert.ok(off(a, M.wingspanPx / 2) && off(b, M.wingspanPx / 2), `ends off screen: ${a.x},${a.y} -> ${b.x},${b.y}`);
  assert.ok(a.x > b.x && b.y > a.y, 'right to left, top to bottom');
  const slope = (b.y - a.y) / (a.x - b.x);
  assert.ok(slope > 0.7 && slope < 1.6, `about 45 degrees: ${slope}`);
  for (let d = M.fromDeg; d < M.toDeg; d += 5) assert.ok(path.at(d + 5).x < path.at(d).x, 'always leftward');
  // Over the star swan's right-hand wing (Kappa's end) on the way in.
  const s = BRIGHT_STARS.find((r) => r[0] === NAMED_STARS.kappa), k = project(s[1], s[2]);
  let best = Infinity;
  for (let d = M.fromDeg; d <= 0; d += 1) { const p = path.at(d); best = Math.min(best, Math.hypot(p.x - k.x, p.y - k.y)); }
  assert.ok(best < 100, `passes over the right wing: ${best}px from Kappa`);
});
test('the leftToRight flag mirrors the track about the over star', () => {
  const flipped = migrationPath({ ...SKY, migration: { ...M, direction: 'leftToRight' } }, sadr);
  const a = path.at(-20), f = flipped.at(-20);
  close(f.x, 2 * sadrPx.x - a.x, 1e-6, 'mirrored x');
  close(f.y, a.y, 1e-6, 'same y');
  assert.ok(flipped.at(M.toDeg).x > flipped.at(M.fromDeg).x, 'left to right');
});

test('the flock: a loose staggered line behind the leader, all facing the way they fly', () => {
  const flock = makeFlock(M.count);
  flockAt(path, M, 0.4, flock);
  assert.equal(flock.length, M.count);
  for (let i = 1; i < flock.length; i++) {
    assert.ok(flock[i].x > flock[i - 1].x && flock[i].y < flock[i - 1].y + M.wingspanPx, `swan ${i} is behind (up and right of) the one ahead`);
    const gap = Math.hypot(flock[i].x - flock[i - 1].x, flock[i].y - flock[i - 1].y);
    assert.ok(gap > M.wingspanPx * 0.6 && gap < M.wingspanPx * 2.5, `gap ${gap}`);
  }
  for (const s of flock) assert.ok(Math.cos(s.heading) < -0.4 && Math.sin(s.heading) > 0.3, `heading down-left: ${s.heading}`);
  // Not a perfect line: some swans are off to the side.
  const offs = flock.map((s) => s.y - path.at(0).y);
  assert.ok(new Set(offs.map((o) => Math.round(o))).size > 2);
});

test('the flight starts with every swan off screen and ends with all off screen', () => {
  const off = (q) => q.x < -M.wingspanPx / 2 || q.x > 1280 + M.wingspanPx / 2 || q.y < -M.wingspanPx / 2 || q.y > 720 + M.wingspanPx / 2;
  const flock = makeFlock(M.count);
  flockAt(path, M, 0, flock);
  for (const s of flock) assert.ok(off(s), `start ${s.x},${s.y}`);
  flockAt(path, M, 1, flock);
  for (const s of flock) assert.ok(off(s), `end ${s.x},${s.y}`);
});
test('a slow, deep wingbeat, each swan a little out of phase', () => {
  for (let i = 0; i < M.count; i++) { const b = beatSec(i, M); assert.ok(b >= 1.2 && b <= 1.6, `beat ${b}`); }
  const phases = [];
  for (let i = 0; i < M.count; i++) {
    const p = wingPhase(3.7, i, M);
    assert.ok(p >= 0 && p < 1);
    phases.push(p);
  }
  assert.equal(new Set(phases.map((p) => p.toFixed(3))).size, M.count, 'all different');
  close(wingPhase(beatSec(0, M) * 2, 0, M), wingPhase(0, 0, M), 1e-9, 'periodic');
  const up = wingPose(0, M), down = wingPose(0.5, M), level = wingPose(0.25, M);
  close(up.angleDeg, M.wingDeg[1], 1e-9, 'top of the beat');
  close(down.angleDeg, M.wingDeg[0], 1e-9, 'bottom of the beat');
  assert.ok(level.span > up.span && level.span > down.span, 'the span is widest near level');
  assert.ok(up.span > 0.4, 'never folds away');
});

function close(a, b, tol, msg) { assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`); }
