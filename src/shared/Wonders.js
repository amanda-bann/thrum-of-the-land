// The four wonder moments: stag glimpse, star marks, fireflies in stillness, the wisp pausing.
// API contract: docs/greybox-architecture.md ("Wonders API"). All wordless grey shapes.
//
// createWonder(scene, data, ctx) -> { update(time, delta), destroy() }
// Each wonder tracks everything it creates (objects, tweens, listeners) and destroy() removes all of it,
// even mid-animation. destroy() is safe to call twice.
import Phaser from 'phaser';
import { DEPTH, SCREEN, SKY, WONDERS, GLOW_TEXTURE } from '../config/tuning.js';
import { GREY, STAR_COLOR, WISP_COLOR } from '../config/palette.js';
import { CONSTELLATIONS } from '../data/constellations.js';
import { SKY_SHAPES } from '../data/skyShapes.js';
import { fitSkyShape } from '../core/skyMark.js';
import { starLook } from '../core/sky.js';
import { makeSwarm, fireflyAt, swarmGone } from '../core/fireflies.js';
import { TEX_GLOW, ensureGlowTexture } from './glowTexture.js';
import { playChime } from './audio.js';

const NOOP = { update() {}, destroy() {} };
const TAU = Math.PI * 2;

// Dev only (npm run dev): &wonderAt=<ms> freezes the view's wonder at that moment, for headless screenshots (where
// time crawls): the fireflies at that many ms since entering the view, a sky mark that many ms into its trace.
const DEV_AT = (() => {
  if (!import.meta.env?.DEV || typeof location === 'undefined') return null;
  const v = new URLSearchParams(location.search).get('wonderAt');
  return v === null ? null : Number(v);
})();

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
  if (data.sky) return createSkyMark(scene, data, ctx);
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

// --- fireflies: after stillness they drift in from the edges and gather into a constellation, hold it, dance
// round each other, then flit off the screen, once a visit (the flight itself: src/core/fireflies.js) ---
function createFireflies(scene, data, ctx) {
  const F = { ...WONDERS.fireflies, ...WONDERS.firefliesExtra };
  const shape = CONSTELLATIONS[data.constellation];
  if (!shape) {
    console.warn(`Unknown constellation: ${data.constellation}`);
    return NOOP;
  }
  const n = F.count;
  const targets = constellationTargets(shape, n, data.x, data.y, data.size ?? F.size);
  const swarm = makeSwarm(n, targets, { x: data.x, y: data.y }, F, SCREEN);
  const dots = [];
  for (let i = 0; i < n; i++) {
    dots.push(scene.add.circle(swarm.start[i * 2], swarm.start[i * 2 + 1], F.radius, STAR_COLOR, 1)
      .setDepth(DEPTH.wonders).setAlpha(0).setVisible(false)
      .setBlendMode(Phaser.BlendModes.ADD));
  }

  let elapsed = 0;
  let arrived = false;
  let chimed = false; // a soft chime once, as the dance begins
  let done = false;
  const at = {};
  const destroy = () => {
    if (done) return;
    done = true;
    for (const d of dots) d.destroy();
  };

  return {
    update(time, delta) {
      if (done) return;
      elapsed = DEV_AT ?? elapsed + delta;
      if (elapsed < swarm.times.arrive) return;
      if (swarmGone(swarm, elapsed)) { destroy(); return; } // flown off: not back this visit
      if (!arrived) {
        arrived = true;
        for (const d of dots) d.setVisible(true);
      }
      if (!chimed && elapsed >= swarm.times.dance) { chimed = true; playChime(); }
      const ts = (elapsed - swarm.times.arrive) / 1000;
      for (let i = 0; i < n; i++) {
        fireflyAt(swarm, i, elapsed, F, at);
        const tw = 0.5 + 0.5 * Math.sin(TAU * F.twinklePerSec * ts + swarm.phase[i]);
        dots[i].setPosition(at.x, at.y).setAlpha((F.alphaMin + (F.alphaMax - F.alphaMin) * tw) * at.alpha);
      }
    },
    destroy,
  };
}

// --- a starMark with `sky`: a real bit of the night sky (src/data/skyShapes.js) in the painting's open sky ---
// Real star positions for the ending's observer, sized by magnitude, twinkling; a tap traces the lines in the wisp's
// blue with a soft glow, each fading in as it grows, then calls markTraced(). Already traced: drawn at once.
function createSkyMark(scene, data, ctx) {
  const K = WONDERS.skyMark;
  const shape = SKY_SHAPES[data.sky];
  if (!shape || !data.box) {
    console.warn(`Unknown sky shape: ${data.sky}`);
    return NOOP;
  }
  ensureGlowTexture(scene);
  const fit = fitSkyShape(shape, SKY.observer, data.box);
  const brightest = fit.stars.reduce((b, s, i) => (s.mag < fit.stars[b].mag ? i : b), 0);
  const stars = fit.stars.map((s, i) => {
    const look = starLook(s.mag, K.magLimit, K.star);
    const dot = scene.add.circle(s.x, s.y, look.radius, STAR_COLOR, 1).setDepth(DEPTH.wonders).setAlpha(look.alpha);
    let glow = null, glowScale = 0;
    if (s.mag < K.glowBelowMag) {
      glowScale = K.glowScale * (K.glowBelowMag - s.mag + 1) * (64 / GLOW_TEXTURE.r);
      glow = scene.add.image(s.x, s.y, TEX_GLOW).setTint(STAR_COLOR).setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH.wonders).setScale(glowScale).setAlpha(K.glowAlpha);
    }
    return {
      dot, glow, glowScale, alpha: look.alpha, pulse: i === brightest,
      period: Phaser.Math.FloatBetween(K.twinkle.minSec, K.twinkle.maxSec), phase: Math.random() * TAU,
    };
  });
  const lines = scene.add.graphics().setDepth(DEPTH.wonders).setBlendMode(Phaser.BlendModes.ADD);

  const b = data.box, pad = K.hitPad;
  const zone = scene.add.zone(b.x - pad, b.y - pad, b.w + pad * 2, b.h + pad * 2)
    .setOrigin(0, 0).setDepth(DEPTH.wonders).setInteractive({ useHandCursor: true });

  // Line i drawn f of the way (0..1), fading in as it grows, stopping short of its stars.
  const passes = [...K.line.glow, [1, K.line.alpha]];
  const draw = (fracs) => {
    lines.clear();
    for (const [k, a] of passes) {
      for (let i = 0; i < fit.lines.length; i++) {
        const f = fracs(i);
        if (f <= 0) continue;
        const p = fit.stars[fit.lines[i][0]], q = fit.stars[fit.lines[i][1]];
        const len = Math.hypot(q.x - p.x, q.y - p.y);
        if (len <= K.gapPixels * 2) continue;
        const ux = (q.x - p.x) / len, uy = (q.y - p.y) / len;
        const x0 = p.x + ux * K.gapPixels, y0 = p.y + uy * K.gapPixels;
        const run = (len - K.gapPixels * 2) * f;
        lines.lineStyle(K.line.width * k, WISP_COLOR, a * Math.min(1, f * 1.5));
        lines.lineBetween(x0, y0, x0 + ux * run, y0 + uy * run);
      }
    }
  };
  const lineFrac = (ms) => (i) => Phaser.Math.Clamp((ms - i * K.traceMsPerLine) / K.traceMsPerLine, 0, 1);
  const traceEnd = fit.lines.length * K.traceMsPerLine;

  let traced = !!ctx.traced;
  let tracing = DEV_AT !== null && !traced;
  let traceMs = 0;
  let done = false;
  if (traced) draw(() => 1);
  zone.on('pointerdown', () => {
    if (traced || tracing) return;
    tracing = true;
    traceMs = 0;
  });

  return {
    update(time, delta) {
      if (done) return;
      const sec = time / 1000;
      for (const s of stars) {
        s.dot.setAlpha(s.alpha * (1 - K.twinkle.amount * (0.5 + 0.5 * Math.sin(TAU * sec / s.period + s.phase))));
        if (s.pulse && s.glow) {
          const p = 0.5 + 0.5 * Math.sin(TAU * sec / K.pulse.sec);
          s.glow.setScale(s.glowScale * (1 + K.pulse.amount * p)).setAlpha(K.glowAlpha * (1 + K.pulse.amount * p));
        }
      }
      if (!tracing) return;
      traceMs = DEV_AT ?? traceMs + delta;
      draw(lineFrac(traceMs));
      if (traceMs >= traceEnd && DEV_AT === null) {
        tracing = false;
        traced = true;
        draw(() => 1);
        ctx.markTraced?.();
      }
    },
    destroy() {
      if (done) return;
      done = true;
      for (const s of stars) { s.dot.destroy(); s.glow?.destroy(); }
      lines.destroy();
      zone.destroy();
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
