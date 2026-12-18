// The trumpeter swans that fly over the jam ending once (src/scenes/StarsScene.js, settings SKY.migration).
// Pure: no Phaser, so it's tested (test/migration.test.js).
//
// The path is real sky geometry: the great circle from a compass point low in the north-west (m.from) through the
// `over` star (Sadr, the swan's breast), measured in degrees along the circle from that star (negative on the NW side).
// It goes through the same projection as the stars, so from this observer, facing south-west, it comes out nearly
// level across the screen, right to left with a slight descent.
import { makeProjection, horizonVector, toHorizontal, dot, cross, norm } from './sky.js';

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const frac = (x) => x - Math.floor(x);

// sky: SKY from tuning.js; over: { ra, dec } of the over star.
// Returns { at(deg) -> { x, y, alt, az } } in screen px (before the scene's sky offset).
export function migrationPath(sky, over) {
  const m = sky.migration;
  const project = makeProjection(sky.observer, sky.centre, sky.screen);
  const h = toHorizontal(over.ra, over.dec, sky.observer.latDeg, project.lst);
  const S = horizonVector(h.alt, h.az);
  const A = horizonVector(m.from.alt, m.from.az);
  // w: the unit direction at S along the circle, pointing away from A (the way they fly).
  let w = norm(cross(norm(cross(A, S)), S));
  if (dot(w, A) > 0) w = w.map((c) => -c);
  const mirrorX = m.direction === 'leftToRight' ? project(over.ra, over.dec).x : null;
  return {
    at(deg) {
      const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD);
      const v = [c * S[0] + s * w[0], c * S[1] + s * w[1], c * S[2] + s * w[2]];
      const q = project.vector(v);
      const az = ((Math.atan2(v[0], v[1]) * DEG) % 360 + 360) % 360;
      return { x: mirrorX === null ? q.x : 2 * mirrorX - q.x, y: q.y, alt: q.alt, az };
    },
  };
}

// The leader's place along the path (degrees) at progress 0..1: off screen at both ends, with room for the last swan.
export function leaderDeg(m, progress) {
  const tail = (m.count - 1) * m.gapDeg + Math.max(0, ...m.gapJitter.slice(0, m.count).map(Math.abs));
  return m.fromDeg + (m.toDeg + tail - m.fromDeg) * progress;
}

export const makeFlock = (count) => Array.from({ length: count }, () => ({ x: 0, y: 0, heading: 0 }));

// Fills flock[i] = { x, y, heading } (heading: radians on screen, the way that swan flies) at progress 0..1.
// Swan i is i * gapDeg (give or take gapJitter[i]) behind the leader, and side[i] px to the side of the path.
export function flockAt(path, m, progress, flock) {
  const lead = leaderDeg(m, progress);
  for (let i = 0; i < flock.length; i++) {
    const d = lead - i * m.gapDeg - (i ? m.gapJitter[i] ?? 0 : 0);
    const p = path.at(d), q = path.at(d + 0.5);
    const heading = Math.atan2(q.y - p.y, q.x - p.x);
    const side = m.side[i] ?? 0; // to the right of the way it flies: (-sin, cos) of the heading, screen y down
    const s = flock[i];
    s.x = p.x - Math.sin(heading) * side;
    s.y = p.y + Math.cos(heading) * side;
    s.heading = heading;
  }
  return flock;
}

// Each swan's wingbeat: its period in seconds, and where it is in the beat (0 wings at the top, 0.5 at the bottom).
export const beatSec = (i, m) => m.beatSec + (m.beatJitter[i] ?? 0);
export const wingPhase = (sec, i, m) => frac(sec / beatSec(i, m) + (m.phase[i] ?? 0));

// The wing's angle from level at a phase, and the span seen from below (it shortens as the wing tilts up or down).
export function wingPose(phase, m) {
  const [lo, hi] = m.wingDeg;
  const angleDeg = (lo + hi) / 2 + ((hi - lo) / 2) * Math.cos(phase * 2 * Math.PI);
  return { angleDeg, span: Math.cos(angleDeg * RAD) };
}
