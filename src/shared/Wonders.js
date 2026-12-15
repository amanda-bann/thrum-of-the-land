// The four wonder moments: stag glimpse, star marks, fireflies in stillness, the wisp pausing.
// API contract: docs/greybox-architecture.md ("Wonders API"). All wordless grey shapes.
//
// createWonder(scene, data, ctx) -> { update(time, delta), destroy() }
// Each wonder tracks everything it creates (objects, tweens, listeners) and destroy() removes all of it,
// even mid-animation. destroy() is safe to call twice.
import Phaser from 'phaser';
import { DEPTH, SCREEN, WONDERS } from '../config/tuning.js';
import { GREY, STAR_COLOR } from '../config/palette.js';
import { CONSTELLATIONS } from '../data/constellations.js';

const NOOP = { update() {}, destroy() {} };
const TAU = Math.PI * 2;

export function createWonder(scene, data, ctx = {}) {
  if (!data) return NOOP;
  switch (data.type) {
    case 'stag': return createStag(scene, data, ctx);
    case 'starMark': return createStarMark(scene, data, ctx);
    case 'fireflies': return createFireflies(scene, data, ctx);
    case 'wispPause': return createWispPause(scene, data, ctx);
    default:
      console.warn(`Unknown wonder type: ${data.type}`);
      return NOOP;
  }
}

// --- stag: a far, faint silhouette that is gone when you step closer ---
function createStag(scene, data, ctx) {
  if (ctx.seen) return NOOP;
  const S = WONDERS.stag;
  const X = WONDERS.stagExtra;
  const { w, h } = S;
  const g = scene.add.graphics().setDepth(DEPTH.wonders).setAlpha(0);
  g.setPosition(data.x, data.y); // (x, y) are its feet; draw upward from 0
  const legH = h * 0.38;
  const bodyW = w * 0.75;
  const bodyH = h * 0.22;
  const bodyY = -legH - bodyH * 0.4;
  g.fillStyle(GREY.exit, 1);
  g.fillEllipse(0, bodyY, bodyW, bodyH);
  // Neck and head (facing right).
  g.fillTriangle(bodyW * 0.25, bodyY - bodyH * 0.2, bodyW * 0.45, bodyY, bodyW * 0.42, bodyY - h * 0.33);
  g.fillEllipse(bodyW * 0.48, bodyY - h * 0.34, w * 0.2, h * 0.08);
  // Legs.
  g.lineStyle(X.legW, GREY.exit, 1);
  for (const lx of [-0.36, -0.22, 0.2, 0.32]) g.lineBetween(bodyW * lx, bodyY, bodyW * lx, 0);
  // Antlers: two branching lines.
  g.lineStyle(X.antlerW, GREY.exit, 1);
  const ax = bodyW * 0.42;
  const ay = bodyY - h * 0.37;
  for (const side of [-1, 1]) {
    const tx = ax + side * w * 0.18;
    const ty = ay - h * 0.24;
    g.lineBetween(ax, ay, tx, ty);
    g.lineBetween(ax + side * w * 0.07, ay - h * 0.09, ax + side * w * 0.22, ay - h * 0.1);
    g.lineBetween(ax + side * w * 0.13, ay - h * 0.17, ax + side * w * 0.05, ay - h * 0.28);
  }

  let done = false;
  let fading = false;
  ctx.markSeen?.();
  const fadeOut = (ms) => {
    if (fading || done) return;
    fading = true;
    scene.tweens.killTweensOf(g);
    scene.tweens.add({ targets: g, alpha: 0, duration: ms, onComplete: () => g.setVisible(false) });
  };
  scene.tweens.add({ targets: g, alpha: S.alpha, duration: X.fadeInMs });
  const timer = scene.time.delayedCall(X.fadeInMs + S.showMs, () => fadeOut(S.fadeMs));
  // "Gone when you step closer": any tap on something interactive (an exit, an item, the wisp) sends it away.
  const onTapAny = () => fadeOut(X.tapFadeMs);
  scene.input.on('gameobjectdown', onTapAny);

  return {
    update() {},
    destroy() {
      if (done) return;
      done = true;
      timer.remove(false);
      scene.input?.off('gameobjectdown', onTapAny);
      scene.tweens.killTweensOf(g);
      g.destroy();
    },
  };
}

// --- starMark: faint dots on bark; a tap traces the constellation line by line ---
function createStarMark(scene, data, ctx) {
  const S = WONDERS.starMark;
  const shape = CONSTELLATIONS[data.constellation];
  if (!shape) {
    console.warn(`Unknown constellation: ${data.constellation}`);
    return NOOP;
  }
  const size = (data.size ?? WONDERS.starMark.defaultSize) * S.scale;
  const px = (i) => data.x + shape.points[i][0] * size;
  const py = (i) => data.y + shape.points[i][1] * size;

  const lines = shape.lines.map(([a, b]) =>
    scene.add.line(0, 0, px(a), py(a), px(a), py(a), STAR_COLOR, S.tracedAlpha)
      .setOrigin(0, 0).setLineWidth(S.lineWidth).setDepth(DEPTH.wonders).setVisible(false));
  const dots = shape.points.map((_, i) =>
    scene.add.circle(px(i), py(i), S.dotRadius, STAR_COLOR, S.dotAlpha).setDepth(DEPTH.wonders));

  const pad = WONDERS.starMarkExtra.hitPad;
  const zone = scene.add.zone(data.x - pad, data.y - pad, size + pad * 2, size + pad * 2)
    .setOrigin(0, 0).setDepth(DEPTH.wonders).setInteractive({ useHandCursor: true });

  let traced = !!ctx.traced;
  let tracing = false;
  let traceMs = 0;
  let done = false;

  const setLine = (i, f) => {
    const [a, b] = shape.lines[i];
    lines[i].setTo(px(a), py(a), px(a) + (px(b) - px(a)) * f, py(a) + (py(b) - py(a)) * f).setVisible(f > 0);
  };
  const showTraced = () => {
    for (let i = 0; i < lines.length; i++) setLine(i, 1);
    for (const d of dots) d.setFillStyle(STAR_COLOR, S.tracedAlpha);
  };
  if (traced) showTraced();

  zone.on('pointerdown', () => {
    if (traced || tracing) return;
    tracing = true;
    traceMs = 0;
  });

  return {
    update(time, delta) {
      if (!tracing || done) return;
      traceMs += delta;
      const n = lines.length;
      for (let i = 0; i < n; i++) {
        const f = Phaser.Math.Clamp((traceMs - i * S.traceMsPerLine) / S.traceMsPerLine, 0, 1);
        setLine(i, f);
        if (f > 0) {
          // Light each dot as the line reaches it.
          dots[shape.lines[i][0]].setFillStyle(STAR_COLOR, S.tracedAlpha);
          if (f >= 1) dots[shape.lines[i][1]].setFillStyle(STAR_COLOR, S.tracedAlpha);
        }
      }
      if (traceMs >= n * S.traceMsPerLine) {
        tracing = false;
        traced = true;
        showTraced();
        ctx.markTraced?.();
      }
    },
    destroy() {
      if (done) return;
      done = true;
      for (const l of lines) l.destroy();
      for (const d of dots) d.destroy();
      zone.destroy();
    },
  };
}

// Spread `count` points over a constellation: its stars first, then evenly along its lines.
function constellationTargets(shape, count, cx, cy, size) {
  const out = new Float32Array(count * 2);
  const pts = shape.points;
  const toX = (u) => cx + (u - 0.5) * size;
  const toY = (v) => cy + (v - 0.5) * size;
  let k = 0;
  for (; k < Math.min(count, pts.length); k++) {
    out[k * 2] = toX(pts[k][0]);
    out[k * 2 + 1] = toY(pts[k][1]);
  }
  const lens = shape.lines.map(([a, b]) => Math.hypot(pts[b][0] - pts[a][0], pts[b][1] - pts[a][1]));
  const total = lens.reduce((s, l) => s + l, 0);
  const extra = count - k;
  for (let j = 0; j < extra; j++) {
    let d = ((j + 0.5) / extra) * total;
    let li = 0;
    while (li < lens.length - 1 && d > lens[li]) d -= lens[li++];
    const [a, b] = shape.lines[li];
    const f = lens[li] > 0 ? d / lens[li] : 0;
    out[(k + j) * 2] = toX(pts[a][0] + (pts[b][0] - pts[a][0]) * f);
    out[(k + j) * 2 + 1] = toY(pts[a][1] + (pts[b][1] - pts[a][1]) * f);
  }
  return out;
}

// --- fireflies: after stillness they drift in from the edges and gather into a constellation ---
function createFireflies(scene, data, ctx) {
  const F = WONDERS.fireflies;
  const X = WONDERS.firefliesExtra;
  const shape = CONSTELLATIONS[data.constellation];
  if (!shape) {
    console.warn(`Unknown constellation: ${data.constellation}`);
    return NOOP;
  }
  const n = F.count;
  const targets = constellationTargets(shape, n, data.x, data.y, data.size ?? X.size);
  const start = new Float32Array(n * 2);
  const delay = new Float32Array(n);
  const phase = new Float32Array(n);
  const m = X.startMargin;
  for (let i = 0; i < n; i++) {
    // Start just off a random edge.
    const edge = Math.floor(Math.random() * 4);
    const r = Math.random();
    start[i * 2] = edge === 0 ? -m : edge === 1 ? SCREEN.width + m : r * SCREEN.width;
    start[i * 2 + 1] = edge === 2 ? -m : edge === 3 ? SCREEN.height + m : r * SCREEN.height;
    delay[i] = Math.random() * X.staggerMs;
    phase[i] = Math.random() * TAU;
  }
  const dots = [];
  for (let i = 0; i < n; i++) {
    dots.push(scene.add.circle(start[i * 2], start[i * 2 + 1], F.radius, STAR_COLOR, 1)
      .setDepth(DEPTH.wonders).setAlpha(0).setVisible(false)
      .setBlendMode(Phaser.BlendModes.ADD));
  }

  let elapsed = 0;
  let arrived = false;
  let done = false;

  return {
    update(time, delta) {
      if (done) return;
      elapsed += delta;
      if (elapsed < F.stillnessMs) return;
      if (!arrived) {
        arrived = true;
        for (const d of dots) d.setVisible(true);
      }
      const t = elapsed - F.stillnessMs;
      const ts = t / 1000;
      for (let i = 0; i < n; i++) {
        const p = Phaser.Math.Clamp((t - delay[i]) / F.gatherMs, 0, 1);
        const e = 0.5 - 0.5 * Math.cos(Math.PI * p);
        const sx = start[i * 2], sy = start[i * 2 + 1];
        const tx = targets[i * 2], ty = targets[i * 2 + 1];
        // Bow the path sideways (perpendicular to the straight line) so they drift rather than fly.
        const dx = tx - sx, dy = ty - sy;
        const len = Math.hypot(dx, dy) || 1;
        const bow = Math.sin(Math.PI * e) * X.curvePixels * (i % 2 ? 1 : -1);
        const wob = F.wanderPixels * e;
        const ph = phase[i];
        const x = sx + dx * e + (-dy / len) * bow + wob * Math.sin(TAU * X.wanderPerSec * ts + ph);
        const y = sy + dy * e + (dx / len) * bow + wob * Math.cos(TAU * X.wanderPerSec * 0.8 * ts + ph * 1.7);
        const tw = 0.5 + 0.5 * Math.sin(TAU * X.twinklePerSec * ts + ph);
        const a = (X.alphaMin + (X.alphaMax - X.alphaMin) * tw) * Math.min(1, p * 4);
        dots[i].setPosition(x, y).setAlpha(a);
      }
    },
    destroy() {
      if (done) return;
      done = true;
      for (const d of dots) d.destroy();
    },
  };
}

// --- wispPause: the wisp drifts out over the scene and the view holds until a tap anywhere ---
function createWispPause(scene, data, ctx) {
  if (ctx.seen || !ctx.wisp || !data.points?.length) return NOOP;
  const P = WONDERS.wispPause;
  const wisp = ctx.wisp;
  const home = { x: wisp.x, y: wisp.y };
  let done = false;
  let locked = true;
  let stopped = false;
  let releasing = false;
  let sinceStop = 0;

  ctx.lockNavigation?.(true);

  // Full-screen invisible zone just above the wisp, so a tap anywhere (even on the wisp) releases.
  // The HUD is its own scene above this one, so it still gets its taps.
  const zone = scene.add.zone(0, 0, SCREEN.width, SCREEN.height)
    .setOrigin(0, 0).setDepth(DEPTH.wisp + 1).setInteractive();

  // Even pace along the whole path, so it takes driftMs in all.
  let len = Math.hypot(data.points[0][0] - home.x, data.points[0][1] - home.y);
  for (let i = 1; i < data.points.length; i++) {
    len += Math.hypot(data.points[i][0] - data.points[i - 1][0], data.points[i][1] - data.points[i - 1][1]);
  }
  const speed = Math.max(1, len / (P.driftMs / 1000));

  (async () => {
    for (const [x, y] of data.points) {
      if (done || releasing) return;
      await wisp.driftTo(x, y, { speed });
    }
    if (!done && !releasing) stopped = true;
  })();

  const release = async () => {
    if (releasing || done) return;
    releasing = true;
    zone.disableInteractive();
    await wisp.driftTo(home.x, home.y, { speed: WONDERS.wispPauseExtra.returnSpeed });
    if (done) return;
    locked = false;
    ctx.lockNavigation?.(false);
    ctx.markSeen?.();
    zone.destroy();
  };
  zone.on('pointerdown', release);

  return {
    update(time, delta) {
      if (!stopped || releasing || done) return;
      // A wordless nudge: if nobody taps for a while, the wisp pulses softly.
      sinceStop += delta;
      if (sinceStop >= P.holdHintDelayMs) {
        sinceStop = 0;
        wisp.pulse?.();
      }
    },
    destroy() {
      if (done) return;
      done = true;
      if (zone.scene) zone.destroy();
      if (locked) {
        locked = false;
        ctx.lockNavigation?.(false);
      }
    },
  };
}
