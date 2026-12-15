// Fire-building: the 5 calm steps from SPEC.md "Area 1 in detail", driven by src/core/fireRules.js.
// Nothing here can fail: a missed spark fizzles, overblowing dims the ember, and you simply try again.
// Input is one pointer (mouse or touch). Steps 1, 2, 3 and 5 are taps anywhere; step 4 is press and hold.
//
// Dev only (npm run dev): &step=kindling|spark|breath|feed|done fast-forwards to that step,
// and &hold=1 starts holding on the breath step, so headless screenshots can show every step.
import Phaser from 'phaser';
import { FIRE, RULES, FADE, SCREEN, LAYOUT, DEPTH } from '../config/tuning.js';
import { GREY, AREA_TINT, ROLE_COLOR, FIRE_COLOR, FIRE_UI } from '../config/palette.js';
import { createFire, tap, holdStart, holdEnd, tick, FIRE_STEPS } from '../core/fireRules.js';
import { markFireLit } from '../core/state.js';
import { getGame, changed } from '../shared/gameState.js';

const V = FIRE.view;
const RING = FIRE.layout.ring;

const HINTS = {
  tinder: 'tap to lay the tinder bed',
  kindling: 'tap to lean the kindling in',
  spark: 'tap as the glow passes the green',
  breath: 'press and hold to breathe; let go in the green',
  feed: 'tap to feed the fire',
  done: '',
};

export class FireScene extends Phaser.Scene {
  constructor() { super('Fire'); }

  create(data) {
    this.areaId = data?.areaId ?? 1;
    this.game_ = getGame(this);
    this.f = createFire(this.game_, RULES, FIRE);
    this.finished = false;
    this.wasMustRelease = false;
    this.elapsed = 0;

    this.drawBackdrop();
    this.drawStatic();
    this.drawStepUi();

    // One full-screen zone below the HUD: taps anywhere count. Releases are caught everywhere.
    const zone = this.add.zone(0, 0, SCREEN.width, SCREEN.height).setOrigin(0).setInteractive();
    zone.on('pointerdown', (p) => this.onDown(p));
    const release = (p) => this.onRelease(p);
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);
    this.game.events.on(Phaser.Core.Events.BLUR, release);
    this.game.events.on(Phaser.Core.Events.HIDDEN, release);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(Phaser.Core.Events.BLUR, release);
      this.game.events.off(Phaser.Core.Events.HIDDEN, release);
    });

    if (import.meta.env.DEV) this.applyDevStep(new URLSearchParams(location.search));
    this.refresh();
    this.cameras.main.fadeIn(FADE.sceneMs);
  }

  // --- drawing -------------------------------------------------------------

  drawBackdrop() {
    const { width: W, height: H } = SCREEN;
    this.add.rectangle(0, 0, W, H, AREA_TINT[this.areaId] ?? GREY.sky).setOrigin(0).setDepth(DEPTH.sky);
    this.add.rectangle(0, LAYOUT.horizonY, W, H - LAYOUT.horizonY, GREY.ground).setOrigin(0).setDepth(DEPTH.sky);
    // The warm light of the lit fire, hidden until it grows.
    this.litGlow = this.add.circle(RING.x, RING.y, V.litGlow.radius, FIRE_COLOR, V.litGlow.alpha)
      .setDepth(DEPTH.far).setScale(0);
  }

  drawStatic() {
    const d = DEPTH.items;
    this.add.ellipse(RING.x, RING.y, RING.w, RING.h).setStrokeStyle(V.ringStroke, FIRE_UI.ring).setDepth(d);

    // Step 1: the tinder bed.
    const tb = V.tinderBed;
    this.tinder = this.add.ellipse(RING.x, RING.y + tb.dy, tb.w, tb.h, ROLE_COLOR.tinder).setDepth(d);

    // Step 2: the kindling teepee, one stick per tap, plus a ghost for the next one.
    const tp = V.teepee;
    const baseY = RING.y + tb.dy - V.teepee.baseDy;
    this.apex = { x: RING.x, y: baseY - tp.h };
    this.sticks = [];
    for (let i = 0; i < FIRE.kindlingTaps; i++) {
      const t = FIRE.kindlingTaps === 1 ? 0.5 : i / (FIRE.kindlingTaps - 1);
      const bx = RING.x - tp.spread + t * tp.spread * 2;
      const g = this.add.graphics().setDepth(d + 1);
      g.lineStyle(tp.stickW, ROLE_COLOR.kindling, 1).lineBetween(bx, baseY, this.apex.x, this.apex.y);
      this.sticks.push(g);
    }
    this.ghostStick = this.add.graphics().setDepth(d + 1);

    // Step 3: the flint, the spark bar, the catch zone and the sweeping glow.
    const fl = V.flint;
    this.flint = this.add.ellipse(fl.x, fl.y, fl.w, fl.h, ROLE_COLOR.flint).setDepth(d);
    const b = FIRE.layout.sparkBar;
    this.sparkUi = this.add.container(0, 0).setDepth(DEPTH.overlay);
    this.sparkUi.add(this.add.rectangle(b.x, b.y, b.w, b.h, FIRE_UI.bar).setOrigin(0));
    const win = this.f.sparkWindow;
    this.sparkUi.add(this.add.rectangle(b.x + (FIRE.spark.target - win / 2) * b.w, b.y, win * b.w, b.h, FIRE_UI.zone).setOrigin(0));
    this.sparkGlow = this.add.circle(b.x, b.y + b.h / 2, V.sparkGlow.radius, FIRE_UI.marker, V.sparkGlow.alpha);
    this.sparkMarker = this.add.rectangle(b.x, b.y, b.markerW, b.h, FIRE_UI.marker).setOrigin(0.5, 0);
    this.sparkUi.add([this.sparkGlow, this.sparkMarker]);

    // Step 4: the ember, and the breath meter with its catch band.
    const em = V.ember;
    const ey = RING.y + tb.dy + em.dy;
    this.emberGlow = this.add.circle(RING.x, ey, em.glowRadius, FIRE_COLOR, em.glowAlpha).setDepth(d + 2);
    this.ember = this.add.circle(RING.x, ey, em.radius, FIRE_COLOR).setDepth(d + 2);
    const m = FIRE.layout.meter;
    this.meterUi = this.add.container(0, 0).setDepth(DEPTH.overlay);
    this.meterUi.add(this.add.rectangle(m.x, m.y, m.w, m.h, FIRE_UI.meterBack).setOrigin(0));
    this.meterUi.add(this.add.rectangle(m.x, m.y, m.w, (1 - FIRE.breath.catchAt) * m.h, FIRE_UI.meterCatch).setOrigin(0));
    this.meterFill = this.add.rectangle(m.x, m.y + m.h, m.w, 0, FIRE_UI.meterFill).setOrigin(0);
    this.meterUi.add(this.meterFill);

    // Step 5: the sticks waiting to be fed, and the growing fire.
    const fs = V.feedSticks;
    this.feedSticks = [];
    for (let i = 0; i < this.f.fuelTotal; i++) {
      this.feedSticks.push(this.add.rectangle(fs.x, fs.y - i * fs.gap, fs.w, fs.h, ROLE_COLOR.fuel).setDepth(d));
    }
    const fi = V.fire;
    this.fireBaseY = RING.y + tb.dy + fi.dy;
    this.fire = this.add.triangle(RING.x, this.fireBaseY, 0, 1, fi.w / 2, 0, fi.w, 1, FIRE_COLOR)
      .setOrigin(0.5, 1).setDepth(d + 3);
    this.fireH = 0;

    this.hint = this.add.text(SCREEN.width / 2, V.hint.y, '', { fontSize: `${V.hint.fontSize}px`, color: GREY.dimText })
      .setOrigin(0.5).setDepth(DEPTH.overlay);
  }

  drawStepUi() {
    // Ghost outlines pulse gently to show where the next tap goes.
    this.ghostTween = this.tweens.add({
      targets: [this.ghostStick], alpha: { from: V.ghostAlpha, to: V.ghostAlpha / 2 },
      duration: V.ghostPulseMs, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });
  }

  // Show or hide each piece to match the current step.
  refresh() {
    const f = this.f;
    const idx = f.done ? FIRE_STEPS.length : FIRE_STEPS.indexOf(f.step);
    const past = (step) => idx > FIRE_STEPS.indexOf(step);

    this.tinder.setAlpha(past('tinder') ? 1 : V.ghostAlpha);
    const placed = past('kindling') ? FIRE.kindlingTaps : f.kindlingPlaced;
    this.sticks.forEach((g, i) => g.setVisible(i < placed));

    this.ghostStick.clear();
    if (f.step === 'kindling' && placed < FIRE.kindlingTaps) {
      const tp = V.teepee;
      const baseY = RING.y + V.tinderBed.dy - tp.baseDy;
      const t = FIRE.kindlingTaps === 1 ? 0.5 : placed / (FIRE.kindlingTaps - 1);
      this.ghostStick.lineStyle(tp.stickW, GREY.outline, 1).lineBetween(RING.x - tp.spread + t * tp.spread * 2, baseY, this.apex.x, this.apex.y);
    }

    this.flint.setVisible(f.step === 'spark');
    this.sparkUi.setVisible(f.step === 'spark');
    const emberOn = past('spark');
    this.ember.setVisible(emberOn);
    this.emberGlow.setVisible(emberOn);
    this.meterUi.setVisible(f.step === 'breath');
    this.feedSticks.forEach((s, i) => s.setVisible(f.step === 'feed' && i < f.fuelTotal - f.fuelAdded));
    this.hint.setText(HINTS[f.done ? 'done' : f.step]);

    if (past('breath')) this.growFire();
  }

  fireTargetH() {
    const f = this.f;
    const fi = V.fire;
    const full = FIRE.finalFire.baseH;
    if (f.done) return full + f.extraFuel * FIRE.finalFire.perExtraFuel;
    const share = f.fuelTotal ? f.fuelAdded / f.fuelTotal : 1;
    return fi.startH + (full - fi.startH) * share;
  }

  growFire() {
    const target = this.fireTargetH();
    this.tweens.killTweensOf(this);
    this.tweens.killTweensOf(this.litGlow);
    this.tweens.add({ targets: this, fireH: target, duration: V.fire.growMs, ease: 'Sine.easeOut' });
    const glowScale = this.f.done
      ? 1 + (this.f.extraFuel * V.litGlow.perExtraFuel) / V.litGlow.radius
      : target / FIRE.finalFire.baseH;
    this.tweens.add({ targets: this.litGlow, scale: glowScale, duration: V.fire.growMs, ease: 'Sine.easeOut' });
  }

  // --- input ---------------------------------------------------------------

  onDown(p) {
    const f = this.f;
    if (this.finished || f.done) return;
    if (f.step === 'breath') {
      // Remember which finger is breathing: only its release ends the hold.
      if (holdStart(f)) this.holdPointer = p ?? null;
      return;
    }
    const step = f.step;
    const ok = tap(f, FIRE);
    if (step === 'spark') {
      if (ok) this.caught(); else this.fizzle();
    }
    this.refresh();
    if (f.done) this.finish();
  }

  onRelease(p) {
    const f = this.f;
    if (f.step !== 'breath') return;
    // Ignore other fingers lifting (blur/hidden pass no pointer and always release).
    if (p?.id !== undefined && this.holdPointer && p.id !== this.holdPointer.id) return;
    this.holdPointer = null;
    const ok = holdEnd(f, FIRE);
    if (ok) {
      this.caught();
      this.refresh();
    }
  }

  // --- feedback ------------------------------------------------------------

  fizzle() {
    const fz = V.fizzle;
    const x = RING.x;
    const y = RING.y + V.tinderBed.dy;
    for (let i = 0; i < fz.count; i++) {
      const dot = this.add.circle(x, y, fz.radius, FIRE_UI.marker).setDepth(DEPTH.wonders);
      const a = Phaser.Math.FloatBetween(Math.PI, Math.PI * 2);
      this.tweens.add({
        targets: dot, x: x + Math.cos(a) * fz.spreadPx, y: y + Math.sin(a) * fz.spreadPx,
        alpha: 0, scale: 0, duration: fz.riseMs, ease: 'Quad.easeOut', onComplete: () => dot.destroy(),
      });
    }
  }

  caught() {
    this.tweens.add({ targets: this.emberGlow, scale: { from: V.caughtFlashScale, to: 1 }, duration: V.caughtFlashMs, ease: 'Quad.easeOut' });
  }

  dimmed() {
    const em = V.ember;
    this.tweens.add({ targets: this.ember, alpha: { from: em.dimAlpha, to: em.minAlpha }, duration: em.dimMs });
  }

  // --- done ----------------------------------------------------------------

  finish() {
    if (this.finished) return;
    this.finished = true;
    const game = this.game_;
    markFireLit(game, this.f.extraFuel);
    changed(this);
    this.time.delayedCall(V.holdLitMs, () => {
      this.cameras.main.fadeOut(FADE.sceneMs);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Area1'));
    });
  }

  update(time, delta) {
    const f = this.f;
    // A release over the HUD scene never reaches this scene (globalTopOnly), so also
    // end the hold as soon as the breathing pointer is no longer down.
    if (f.holding && this.holdPointer && !this.holdPointer.isDown) this.onRelease(this.holdPointer);
    tick(f, FIRE, delta / 1000);
    this.elapsed += delta;

    if (f.step === 'spark') {
      const b = FIRE.layout.sparkBar;
      const x = b.x + f.sweepPos * b.w;
      this.sparkMarker.x = x;
      this.sparkGlow.x = x;
    }

    if (f.step === 'breath') {
      const m = FIRE.layout.meter;
      const h = Math.min(1, f.meter) * m.h;
      this.meterFill.setSize(m.w, h).setPosition(m.x, m.y + m.h - h);
      if (f.mustRelease && !this.wasMustRelease) this.dimmed();
      else if (!f.mustRelease) this.ember.setAlpha(V.ember.minAlpha + (1 - V.ember.minAlpha) * Math.min(1, f.meter / FIRE.breath.catchAt));
      this.emberGlow.setScale(1 + (f.mustRelease ? 0 : f.meter * V.ember.glowGrow));
      this.wasMustRelease = f.mustRelease;
    }

    // The fire's height with a soft flicker.
    if (this.fireH > 0) {
      const fi = V.fire;
      const flick = 1 + Math.sin((this.elapsed / fi.flickerMs) * Math.PI) * fi.flickerScale;
      this.fire.setScale(1, this.fireH * flick);
    } else {
      this.fire.setScale(1, 0);
    }
  }

  // --- dev ------------------------------------------------------------------

  applyDevStep(p) {
    const want = p.get('step');
    if (!want) return;
    const f = this.f;
    const stopAt = want === 'done' ? FIRE_STEPS.length : FIRE_STEPS.indexOf(want);
    const at = () => (f.done ? FIRE_STEPS.length : FIRE_STEPS.indexOf(f.step));
    while (at() < stopAt) {
      if (f.step === 'spark') f.sweepPos = FIRE.spark.target;
      if (f.step === 'breath') { holdStart(f); f.meter = FIRE.breath.catchAt; holdEnd(f, FIRE); continue; }
      tap(f, FIRE);
    }
    if (want === 'breath' && p.get('hold')) holdStart(f);
    if (f.done) this.finish();
  }
}
