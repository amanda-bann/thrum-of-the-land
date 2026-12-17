// Fire-building: the 5 calm steps from SPEC.md "Area 1 in detail", driven by src/core/fireRules.js.
// Nothing here can fail: a missed spark fizzles, overblowing dims the ember, and you simply try again.
// Input is one pointer (mouse or touch). Steps 1, 2, 3 and 5 are taps anywhere; step 4 is press and hold.
//
// On a painted clearing it draws the same painting at the same place as the walking scene, and the two switch
// without a camera fade, so building the fire reads as staying in the clearing. The firelit painting fades in
// over the unlit one as the fire grows. The ring's contents are the shared FireView, fed fireLook().
// data: { areaId, mode: 'build' | 'putOut' } (putting out arrives with the walking scene's fire states).
//
// Dev only (npm run dev): &step=kindling|spark|breath|feed|done fast-forwards to that step,
// and &hold=1 starts holding on the breath step, so headless screenshots can show every step.
import Phaser from 'phaser';
import { FIRE, RULES, FADE, SCREEN, LAYOUT, DEPTH } from '../config/tuning.js';
import { GREY, AREA_TINT, ROLE_COLOR, FIRE_UI } from '../config/palette.js';
import { createFire, tap, holdStart, holdEnd, tick, FIRE_STEPS } from '../core/fireRules.js';
import { fireLook } from '../core/fireLook.js';
import { markFireLit } from '../core/state.js';
import { WORLD } from '../data/world.js';
import { getGame, changed } from '../shared/gameState.js';
import { FireView } from '../shared/FireView.js';
import { resolveViewArt, clearingRect } from '../shared/viewArt.js';

const V = FIRE.view;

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
    this.mode = data?.mode ?? 'build';
    this.game_ = getGame(this);
    this.f = createFire(this.game_, RULES, FIRE);
    this.finished = false;
    this.wasMustRelease = false;

    this.drawBackdrop();
    this.drawStatic();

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
    this.refresh({ snap: true }); // a dev shortcut may start mid-build: show it built, without regrowing
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.fireView?.destroy(); this.fireView = null; });
    // On the painted clearing the painting is already on screen: no fade.
    if (!this.art) this.cameras.main.fadeIn(FADE.sceneMs);
  }

  // --- drawing -------------------------------------------------------------

  // The clearing's painting (unlit, with the firelit one over it, its alpha following the fire's light),
  // or today's grey backdrop when there's no art. The ring is the painting's ring, or the greybox one.
  drawBackdrop() {
    const view = WORLD.views[WORLD.areas[this.areaId]?.clearingView];
    const has = (key) => this.textures.exists(key);
    const unlit = view ? resolveViewArt(view, has, false) : null;
    const lit = view && unlit ? resolveViewArt(view, has, true) : null;
    this.art = unlit;
    this.ring = unlit ? clearingRect(view) : FIRE.layout.ring;
    this.lit = [];
    this.fronts = [];
    if (unlit) {
      this.add.image(0, 0, unlit.bg).setOrigin(0).setDepth(DEPTH.sky);
      if (lit && lit.bg !== unlit.bg) this.lit.push(this.add.image(0, 0, lit.bg).setOrigin(0).setDepth(DEPTH.sky).setAlpha(0));
      // An optional overlay drawn over the fire (FireView sits at DEPTH.items + 1), crossfading the same way.
      const over = DEPTH.items + 2;
      const litFront = lit?.front && lit.bg !== unlit.bg ? lit.front : null;
      if (unlit.front) {
        const img = this.add.image(0, 0, unlit.front).setOrigin(0).setDepth(over);
        if (litFront) this.fronts.push(img); // only fades out if a lit one takes its place
      }
      if (litFront) this.lit.push(this.add.image(0, 0, litFront).setOrigin(0).setDepth(over).setAlpha(0));
      return;
    }
    const { width: W, height: H } = SCREEN;
    this.add.rectangle(0, 0, W, H, AREA_TINT[this.areaId] ?? GREY.sky).setOrigin(0).setDepth(DEPTH.sky);
    this.add.rectangle(0, LAYOUT.horizonY, W, H - LAYOUT.horizonY, GREY.ground).setOrigin(0).setDepth(DEPTH.sky);
    const R = this.ring;
    this.add.ellipse(R.x, R.y, R.w, R.h).setStrokeStyle(V.ringStroke, FIRE_UI.ring).setDepth(DEPTH.items);
  }

  drawStatic() {
    const d = DEPTH.items;
    // The pieces, ember and flames: the shared fire drawing, with today's ghost prompts for the next piece.
    const fv = this.fireView = new FireView(this, this.ring, { depth: d + 1, ghost: true });

    // Step 3: the flint beside the ring, the spark bar, the catch zone and the sweeping glow.
    const fl = V.flint;
    const fp = fv.at(fl.dx, fl.dy);
    this.flint = this.textures.exists('flint')
      ? this.add.image(fp.x, fp.y, 'flint').setScale(fv.artS).setDepth(d)
      : this.add.ellipse(fp.x, fp.y, fl.w * fv.s, fl.h * fv.s, ROLE_COLOR.flint).setDepth(d);
    const b = FIRE.layout.sparkBar;
    this.sparkUi = this.add.container(0, 0).setDepth(DEPTH.overlay);
    this.sparkUi.add(this.add.rectangle(b.x, b.y, b.w, b.h, FIRE_UI.bar).setOrigin(0));
    const win = this.f.sparkWindow;
    this.sparkUi.add(this.add.rectangle(b.x + (FIRE.spark.target - win / 2) * b.w, b.y, win * b.w, b.h, FIRE_UI.zone).setOrigin(0));
    this.sparkGlow = this.add.circle(b.x, b.y + b.h / 2, V.sparkGlow.radius, FIRE_UI.marker, V.sparkGlow.alpha);
    this.sparkMarker = this.add.rectangle(b.x, b.y, b.markerW, b.h, FIRE_UI.marker).setOrigin(0.5, 0);
    this.sparkUi.add([this.sparkGlow, this.sparkMarker]);

    // Step 4: the breath meter with its catch band (the ember itself is in the fire drawing).
    const m = FIRE.layout.meter;
    this.meterUi = this.add.container(0, 0).setDepth(DEPTH.overlay);
    this.meterUi.add(this.add.rectangle(m.x, m.y, m.w, m.h, FIRE_UI.meterBack).setOrigin(0));
    this.meterUi.add(this.add.rectangle(m.x, m.y, m.w, (1 - this.f.catchAt) * m.h, FIRE_UI.meterCatch).setOrigin(0));
    this.meterFill = this.add.rectangle(m.x, m.y + m.h, m.w, 0, FIRE_UI.meterFill).setOrigin(0);
    this.meterUi.add(this.meterFill);

    // Step 5: the sticks waiting to be fed, beside the ring.
    const fs = V.feedSticks;
    this.feedSticks = [];
    for (let i = 0; i < this.f.fuelTotal; i++) {
      const p = fv.at(fs.dx, fs.dy - i * fs.gap);
      this.feedSticks.push(this.textures.exists('stick')
        ? this.add.image(p.x, p.y, 'stick').setScale(fv.artS).setRotation(Math.PI / 2).setDepth(d) // cut-outs stand upright
        : this.add.rectangle(p.x, p.y, fs.w * fv.s, fs.h * fv.s, ROLE_COLOR.fuel).setDepth(d));
    }

    this.hint = this.add.text(SCREEN.width / 2, V.hint.y, '', { fontSize: `${V.hint.fontSize}px`, color: GREY.dimText })
      .setOrigin(0.5).setDepth(DEPTH.overlay);
  }

  // Show or hide each piece to match the current step; the fire drawing follows fireLook().
  // snap: show the look at once, without the flame growing into it.
  refresh({ snap = false } = {}) {
    const f = this.f;
    this.fireView.setLook(fireLook(f, FIRE), { snap });
    this.flint.setVisible(f.step === 'spark');
    this.sparkUi.setVisible(f.step === 'spark');
    this.meterUi.setVisible(f.step === 'breath');
    this.feedSticks.forEach((s, i) => s.setVisible(f.step === 'feed' && i < f.fuelTotal - f.fuelAdded));
    this.hint.setText(HINTS[f.done ? 'done' : f.step]);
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
    const s = this.fireView.s;
    const { x, y } = this.fireView.at(0, V.tinderBed.dy);
    for (let i = 0; i < fz.count; i++) {
      const dot = this.add.circle(x, y, fz.radius * s, FIRE_UI.marker).setDepth(DEPTH.wonders);
      const a = Phaser.Math.FloatBetween(Math.PI, Math.PI * 2);
      this.tweens.add({
        targets: dot, x: x + Math.cos(a) * fz.spreadPx * s, y: y + Math.sin(a) * fz.spreadPx * s,
        alpha: 0, scale: 0, duration: fz.riseMs, ease: 'Quad.easeOut', onComplete: () => dot.destroy(),
      });
    }
  }

  caught() { this.fireView.caught(); }

  dimmed() { this.fireView.dimmed(); }

  // --- done ----------------------------------------------------------------

  finish() {
    if (this.finished) return;
    this.finished = true;
    const game = this.game_;
    markFireLit(game, this.f.extraFuel);
    changed(this);
    this.time.delayedCall(V.holdLitMs, () => {
      // On the painted clearing the walking scene draws the same lit painting: straight back, no fade.
      if (this.art) { this.scene.start('Area1', { fromFire: true }); return; }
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
      this.wasMustRelease = f.mustRelease;
      this.fireView.setLook(fireLook(f, FIRE)); // the ember brightens with the breath
    }

    this.fireView.update(time, delta);
    // The firelit painting comes in with the fire's light.
    const light = this.fireView.light;
    for (const img of this.lit) img.setAlpha(light);
    for (const img of this.fronts) img.setAlpha(1 - light);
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
      if (f.step === 'breath') { holdStart(f); f.meter = f.catchAt; holdEnd(f, FIRE); continue; }
      tap(f, FIRE);
    }
    if (want === 'breath' && p.get('hold')) holdStart(f);
    if (f.done) this.finish();
  }
}
