// The wisp: a flickering teardrop flame with a white core, a soft glow and a 12-copy comet streak.
// API contract: docs/greybox-architecture.md ("Wisp API"). Look: SPEC.md ("Wisp").
//
// Cost: 12 trail images + glow + flame + core (3 + 12 = 15 images) and one input Zone = 16 game objects.
// All images share two textures generated once per game. Nothing is allocated per frame: positions live
// in a Float32Array ring buffer, and motion is driven from update() rather than tweens.
//
// Promises from driftTo/pointToward resolve on arrival, or when a newer command supersedes them
// (so awaiting code never hangs). After destroy() pending promises are left unresolved on purpose,
// so nothing runs against a scene that is shutting down.
import Phaser from 'phaser';
import { WISP, DEPTH } from '../config/tuning.js';
import { keepOutside } from '../core/keepOut.js';
import { WISP_COLOR } from '../config/palette.js';

const TEX_FLAME = 'wisp-flame';
const TEX_GLOW = 'wisp-glow';
const TAU = Math.PI * 2;

function ensureTextures(scene) {
  const { flameW, flameH, glow } = WISP.textureSize;
  if (!scene.textures.exists(TEX_FLAME)) {
    // A soft white teardrop, tip up: several stacked layers so the edge is soft and the middle dense.
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    const cx = flameW / 2;
    const cy = flameH * 0.5;
    const rx = flameW * 0.62;
    const ry = flameH * 0.46;
    const n = 48;
    const layers = 6;
    for (let l = 0; l < layers; l++) {
      const s = 1 - l * 0.09;
      const pts = [];
      for (let i = 0; i < n; i++) {
        const t = (i / n) * TAU;
        // Classic teardrop curve: pointed at t = 0 (the top), round at the bottom.
        pts.push(new Phaser.Math.Vector2(cx + rx * s * Math.sin(t) * Math.sin(t / 2), cy - ry * s * Math.cos(t) + ry * (1 - s) * 0.4));
      }
      g.fillStyle(0xffffff, 0.22);
      g.fillPoints(pts, true);
    }
    g.generateTexture(TEX_FLAME, flameW, flameH);
    g.destroy();
  }
  if (!scene.textures.exists(TEX_GLOW)) {
    // A soft radial disc: concentric circles whose alpha builds up toward the middle.
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    const r = glow / 2;
    const steps = 16;
    for (let i = 0; i < steps; i++) {
      g.fillStyle(0xffffff, 0.07);
      g.fillCircle(r, r, r * (1 - i / steps));
    }
    g.generateTexture(TEX_GLOW, glow, glow);
    g.destroy();
  }
}

export class Wisp {
  constructor(scene, x = WISP.restX, y = WISP.restY, opts = {}) {
    this.scene = scene;
    this.radius = opts.radius ?? WISP.radius;
    this.size = opts.size ?? this.radius / WISP.radius; // overall scale vs the standard wisp (halo, bob, tap area)
    ensureTextures(scene);

    // Logical position (what x/y report); the drawn head adds the bob.
    this._x = x;
    this._y = y;
    this._t = 0;
    this._visible = true;
    this._fade = 1; // 0..1, multiplies every part's alpha (setFade)
    this._destroyed = false;

    // Motion (driven in update; no tweens, so destroy has nothing to chase).
    this._moving = false;
    this._fromX = 0; this._fromY = 0; this._toX = 0; this._toY = 0;
    this._moveT = 0; this._moveDur = 0;
    this._moveResolve = null;
    this._cmd = 0; // bumps on every new command so older sequences stop

    this._waitLeft = 0;
    this._waitResolve = null;

    this._boost = 0; // 0..1 "this way" brightness
    this._boostTarget = 0;
    this._pulseLeft = 0; // ms of in-place pulse left
    this._home = null; // where pointToward returns to
    this._hoverHome = null;
    this._hovering = false;

    this._vx = 0; this._vy = 0;
    this._headX = x; this._headY = y;

    // Ring buffer of head positions: [x, y, t] per sample.
    this._cap = WISP.trailHistorySize;
    this._hist = new Float32Array(this._cap * 3);
    this._histHead = -1;
    this._histCount = 0;
    this._lastSample = -Infinity;

    const flameScale = this.radius * WISP.flameScalePerRadius;
    this._flameScale = flameScale;
    this._glowScale = (WISP.glowRadius * this.size) / (WISP.textureSize.glow / 2);

    // Tail first so the head draws on top.
    this.trail = [];
    for (let i = WISP.trailCopies - 1; i >= 0; i--) {
      const img = scene.add.image(x, y, TEX_FLAME)
        .setOrigin(0.5, 0.62).setTint(WISP_COLOR).setAlpha(0)
        .setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.wisp);
      this.trail[i] = img;
    }
    this.glow = scene.add.image(x, y, TEX_GLOW)
      .setTint(WISP_COLOR).setAlpha(WISP.glowAlpha).setScale(this._glowScale)
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.wisp);
    this.flame = scene.add.image(x, y, TEX_FLAME)
      .setOrigin(0.5, 0.62).setTint(WISP_COLOR).setAlpha(WISP.flameAlpha).setScale(flameScale)
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.wisp);
    this.core = scene.add.image(x, y, TEX_FLAME)
      .setOrigin(0.5, 0.62).setAlpha(WISP.coreAlpha).setScale(flameScale * WISP.coreScale)
      .setDepth(DEPTH.wisp);

    const hr = WISP.hitRadius * Math.max(1, this.size); // a bigger wisp (the opening one) gets a bigger tap area
    this.hit = scene.add.zone(x, y, hr * 2, hr * 2).setDepth(DEPTH.wisp);
    this.hit.setInteractive({
      hitArea: new Phaser.Geom.Circle(hr, hr, hr),
      hitAreaCallback: Phaser.Geom.Circle.Contains,
      useHandCursor: true,
    });

    this._clearTrail();
    this._render(0);
  }

  get x() { return this._x; }
  get y() { return this._y; }

  setPosition(x, y) {
    this._cancel();
    this._x = x; this._y = y;
    this._vx = 0; this._vy = 0;
    this._clearTrail();
    this._render(0);
    return this;
  }

  driftTo(x, y, { speed = WISP.driftPixelsPerSec } = {}) {
    this._cancel();
    return this._move(x, y, speed);
  }

  // "This way": drift toward (x, y) by guideOffset, brighten and pulse, then drift back.
  // avoid: a box ({ x, y, w, h }, top-left) the drift point is kept out of (the burning fire's flames).
  pointToward(x, y, { avoid } = {}) {
    const home = this._home ?? { x: this._x, y: this._y }; // a repeat tap keeps the original spot
    this._cancel();
    this._home = home;
    const cmd = this._cmd;
    const dx = x - home.x;
    const dy = y - home.y;
    const d = Math.hypot(dx, dy);
    if (d < 1) return this.pulse();
    const k = Math.min(WISP.guideOffset, d) / d;
    let to = { x: home.x + dx * k, y: home.y + dy * k };
    if (avoid) to = keepOutside(to, avoid);
    return this._move(to.x, to.y, WISP.driftPixelsPerSec)
      .then(() => {
        if (cmd !== this._cmd) return;
        this._boostTarget = 1;
        return this._wait(WISP.guidePulseMs);
      })
      .then(() => {
        if (cmd !== this._cmd) return;
        this._boostTarget = 0;
        return this._move(home.x, home.y, WISP.driftPixelsPerSec);
      })
      .then(() => {
        if (cmd === this._cmd) this._home = null;
      });
  }

  // A gentle pulse in place (guide() returned null). Extra to the documented API.
  pulse() {
    this._pulseLeft = WISP.pulseMs;
    return Promise.resolve();
  }

  hoverNear(x, y) {
    if (!this._hovering) this._hoverHome = { x: this._x, y: this._y };
    this._hovering = true;
    this._cancel();
    return this._move(x, y - WISP.hoverNearPixels, WISP.driftPixelsPerSec);
  }

  clearHover() {
    if (!this._hovering) return Promise.resolve();
    this._hovering = false;
    const home = this._hoverHome;
    this._hoverHome = null;
    this._cancel();
    return home ? this._move(home.x, home.y, WISP.driftPixelsPerSec) : Promise.resolve();
  }

  onTap(fn) {
    this.hit.on('pointerdown', fn);
    return this;
  }

  setVisible(v) {
    this._visible = !!v;
    for (let i = 0; i < this.trail.length; i++) this.trail[i].setVisible(this._visible);
    this.glow.setVisible(this._visible);
    this.flame.setVisible(this._visible);
    this.core.setVisible(this._visible);
    if (this.hit.input) this.hit.input.enabled = this._visible;
    if (this._visible) this._clearTrail();
    return this;
  }

  // Fade the whole wisp (0 = gone, 1 = as normal); tween `fade` for a soft fade. Taps still reach it.
  setFade(a) {
    this._fade = Phaser.Math.Clamp(a, 0, 1);
    return this;
  }

  get fade() { return this._fade; }
  set fade(a) { this.setFade(a); }

  update(time, delta) {
    if (this._destroyed) return;
    const dt = Math.min(delta, 100) / 1000; // clamp so a tab switch doesn't teleport
    this._t += dt;

    if (this._moving) {
      this._moveT += dt;
      const p = this._moveDur > 0 ? Math.min(1, this._moveT / this._moveDur) : 1;
      const e = 0.5 - 0.5 * Math.cos(Math.PI * p); // sine in-out
      this._x = this._fromX + (this._toX - this._fromX) * e;
      this._y = this._fromY + (this._toY - this._fromY) * e;
      if (p >= 1) {
        this._moving = false;
        const r = this._moveResolve;
        this._moveResolve = null;
        if (r) r();
      }
    }

    if (this._waitResolve) {
      this._waitLeft -= delta;
      if (this._waitLeft <= 0) {
        const r = this._waitResolve;
        this._waitResolve = null;
        r();
      }
    }

    if (this._pulseLeft > 0) this._pulseLeft -= delta;

    const step = 1 - Math.exp(-WISP.boostRisePerSec * dt);
    this._boost += (this._boostTarget - this._boost) * step;

    this._render(dt);
  }

  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;
    this._moveResolve = null;
    this._waitResolve = null;
    for (let i = 0; i < this.trail.length; i++) this.trail[i].destroy();
    this.trail.length = 0;
    this.glow.destroy();
    this.flame.destroy();
    this.core.destroy();
    this.hit.destroy();
    this.scene = null;
  }

  // --- internals ---

  _move(x, y, speed) {
    this._fromX = this._x; this._fromY = this._y;
    this._toX = x; this._toY = y;
    this._moveT = 0;
    const d = Math.hypot(x - this._x, y - this._y);
    this._moveDur = d / Math.max(1, speed);
    this._moving = true;
    return new Promise((resolve) => { this._moveResolve = resolve; });
  }

  _wait(ms) {
    this._waitLeft = ms;
    return new Promise((resolve) => { this._waitResolve = resolve; });
  }

  // Stop whatever is running and let its awaiters continue.
  _cancel() {
    this._cmd++;
    this._moving = false;
    this._boostTarget = 0;
    this._home = null;
    const m = this._moveResolve;
    const w = this._waitResolve;
    this._moveResolve = null;
    this._waitResolve = null;
    if (m) m();
    if (w) w();
  }

  _clearTrail() {
    this._histHead = -1;
    this._histCount = 0;
    this._lastSample = -Infinity;
    this._sample(this._x, this._y + this._bob());
  }

  _bob() {
    const px = this._hovering ? WISP.hoverBobPixels : WISP.idleBobPixels;
    return px * this.size * Math.sin(TAU * WISP.idleBobPerSec * this._t);
  }

  _sample(x, y) {
    this._histHead = (this._histHead + 1) % this._cap;
    const o = this._histHead * 3;
    this._hist[o] = x;
    this._hist[o + 1] = y;
    this._hist[o + 2] = this._t;
    if (this._histCount < this._cap) this._histCount++;
    this._lastSample = this._t;
  }

  _render(dt) {
    const hx = this._x;
    const hy = this._y + this._bob();

    // Smoothed velocity for the lean.
    if (dt > 0) {
      const a = 1 - Math.exp(-WISP.velocitySmoothing * dt);
      this._vx += ((hx - this._headX) / dt - this._vx) * a;
      this._vy += ((hy - this._headY) / dt - this._vy) * a;
    }
    this._headX = hx; this._headY = hy;

    if (this._t - this._lastSample >= WISP.trailSampleSec) this._sample(hx, hy);

    // Flicker: a base wave at ~0.75s plus a faster, smaller one, so it never looks mechanical.
    const w1 = Math.sin((TAU * this._t) / WISP.flickerPeriodSec);
    const w2 = Math.sin((TAU * this._t * WISP.flickerFastRatio) / WISP.flickerPeriodSec + 1.3);
    const fy = 1 + WISP.flickerScale * w1 + WISP.flickerFastScale * w2;
    const fx = 1 - WISP.flickerScale * 0.5 * w1 + WISP.flickerFastScale * 0.5 * w2;

    let pulse = 0;
    if (this._boost > 0.01) pulse += this._boost * (0.5 + 0.5 * Math.sin(TAU * WISP.boostPulsePerSec * this._t));
    if (this._pulseLeft > 0) pulse += Math.sin((Math.PI * this._pulseLeft) / WISP.pulseMs);
    const bright = Math.max(this._boost, pulse);

    const lean = Phaser.Math.Clamp(-this._vx * WISP.leanPerSpeed, -WISP.leanMax, WISP.leanMax);
    const s = this._flameScale * (1 + WISP.boostPulseScale * pulse);

    const fade = this._fade;
    this.flame.setPosition(hx, hy).setScale(s * fx, s * fy).setRotation(lean).setAlpha(WISP.flameAlpha * fade);
    this.core.setPosition(hx, hy).setScale(s * WISP.coreScale * fx, s * WISP.coreScale * fy).setRotation(lean)
      .setAlpha(WISP.coreAlpha * fade);
    this.glow.setPosition(hx, hy)
      .setScale(this._glowScale * (1 + WISP.boostGlowScale * bright + 0.05 * w2))
      .setAlpha((WISP.glowAlpha + WISP.boostGlowAlpha * bright + WISP.glowFlickerAlpha * w1) * fade);
    this.hit.setPosition(hx, hy);

    this._renderTrail(hx, hy);
  }

  _renderTrail(hx, hy) {
    const n = this.trail.length;
    const hist = this._hist;
    const cap = this._cap;
    const fadeDist = WISP.trailFadeInPixels * this.size;
    let idx = this._histHead; // walk back through history once for all copies
    let walked = 0;
    for (let i = 0; i < n; i++) {
      const target = this._t - (i + 1) * WISP.trailSpacingSec;
      // Find the first sample at or before target.
      while (walked < this._histCount - 1 && hist[idx * 3 + 2] > target) {
        idx = (idx - 1 + cap) % cap;
        walked++;
      }
      let x = hist[idx * 3];
      let y = hist[idx * 3 + 1];
      const t0 = hist[idx * 3 + 2];
      if (idx !== this._histHead && t0 <= target) {
        // Interpolate toward the next newer sample.
        const nIdx = (idx + 1) % cap;
        const t1 = hist[nIdx * 3 + 2];
        if (t1 > t0) {
          const f = (target - t0) / (t1 - t0);
          x += (hist[nIdx * 3] - x) * f;
          y += (hist[nIdx * 3 + 1] - y) * f;
        }
      }
      const k = (i + 1) / n; // 0 near the head, 1 at the tail
      const scale = this._flameScale * (1 + (WISP.trailMinScale - 1) * k);
      const sep = Math.hypot(x - hx, y - hy);
      const sepFade = Math.min(1, sep / fadeDist);
      const img = this.trail[i];
      img.setPosition(x, y).setScale(scale * 1.15).setAlpha(WISP.trailMaxAlpha * (1 - k * 0.92) * sepFade * this._fade);
    }
  }
}
