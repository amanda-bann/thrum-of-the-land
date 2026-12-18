// One migrating trumpeter swan for the jam ending's sky (StarsScene, settings SKY.migration; path and wingbeat in
// src/core/migration.js). A stand-in: a dark silhouette drawn in code, seen from below as it flies overhead (the long
// neck stretched forward, a small head and bill, a heavy body, long broad wings with fingered tips, a short tail; legs
// tucked), with a slow wingbeat: seen from below, the span shortens as the wings rise and fall, and the tips sweep.
//
// To swap in the user's own frames (cut from their trumpeter swan video) later, replace drawMigrant only: it must
// return { root, update(sec, x, y, heading), destroy() }. sec is the scene time in seconds, (x, y) the swan's place,
// heading the screen angle it flies along (radians; flip a side-view sprite when Math.cos(heading) < 0). The beat's
// phase for frame picking is wingPhase(sec, i, m) from src/core/migration.js (0: wings up, 0.5: wings down).
import { GREY } from '../config/palette.js';
import { wingPhase, wingPose } from '../core/migration.js';

const TAU = Math.PI * 2;

// In units of half the wingspan, forward +x, the right wing toward +y. [forward, out]; out is 0 at the body, 1 at the tip.
const WING = [
  [0.1, 0.07], [0.17, 0.24], [0.2, 0.44], // the leading edge, out to the wrist
  [0.14, 0.62], [0.05, 0.8], [-0.04, 0.93], [-0.1, 1.0], // the long hand, to the tip
  [-0.15, 0.97], [-0.13, 0.92], [-0.19, 0.9], [-0.17, 0.85], [-0.23, 0.82], [-0.2, 0.77], [-0.25, 0.72], // fingered primaries
  [-0.21, 0.6], [-0.18, 0.45], [-0.17, 0.28], [-0.15, 0.07], // the trailing edge of the secondaries
];
const ellipse = (cx, cy, rx, ry, n) => Array.from({ length: n }, (_, k) => [cx + rx * Math.cos((k / n) * TAU), cy + ry * Math.sin((k / n) * TAU)]);
const BODY = ellipse(-0.1, 0, 0.31, 0.15, 24);
const TAIL = [[-0.34, 0.07], [-0.45, 0.05], [-0.49, 0], [-0.45, -0.05], [-0.34, -0.07]];
const NECK = [[0.15, 0.07], [0.3, 0.042], [0.5, 0.034], [0.72, 0.03], [0.72, -0.03], [0.5, -0.034], [0.3, -0.042], [0.15, -0.07]];
const HEAD = ellipse(0.77, 0, 0.07, 0.042, 14);
const BILL = [[0.81, 0.03], [0.92, 0.018], [0.94, 0], [0.92, -0.018], [0.81, -0.03]];

// The wings are drawn raked back; this brings the hands forward so they reach nearly straight out, as a swan's do.
const WING_RAKE = 0.1;

const toPoints = (pts, L) => pts.map(([x, y]) => ({ x: x * L, y: y * L }));

export function drawMigrant(scene, i, m, depth) {
  const L = m.wingspanPx / 2;
  const g = scene.add.graphics().setDepth(depth);
  const fixed = [BODY, TAIL, NECK, HEAD, BILL].map((p) => toPoints(p, L));
  const right = WING.map(() => ({ x: 0, y: 0 }));
  const left = WING.map(() => ({ x: 0, y: 0 }));
  const color = GREY[m.color];
  return {
    root: g,
    update(sec, x, y, heading) {
      const phase = wingPhase(sec, i, m);
      const { span } = wingPose(phase, m);
      // The tips reach forward on the downstroke and trail back as the wings come up.
      const sweep = 0.06 * Math.sin(phase * TAU);
      for (let k = 0; k < WING.length; k++) {
        const [f, o] = WING[k];
        const fx = (f + (WING_RAKE + sweep) * o * o) * L, oy = o * span * L;
        right[k].x = fx; right[k].y = oy;
        left[k].x = fx; left[k].y = -oy;
      }
      g.clear().fillStyle(color, m.alpha);
      for (const p of fixed) g.fillPoints(p, true);
      g.fillPoints(right, true).fillPoints(left, true);
      g.setPosition(x, y).setRotation(heading);
    },
    destroy() { g.destroy(); },
  };
}
