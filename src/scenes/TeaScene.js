// The tea over the Swedish torch (design docs/superpowers/specs/2026-12-18-jam-fires-tea-design.md, "4. The tea"),
// driven by src/core/teaRules.js. Calm and can't fail: tap to hang the kettle on the black wire hook, tap to swing
// the hook over the torch, wait while the water heats and the steam rises, tap to swing the hot kettle back away from
// the fire, tap to pour (the kettle comes off the hook only then), tap to drink: the mug comes up to you and stays at
// the bottom of the view (src/shared/heldMug.js). Then the view rises to the stars (StarsScene), the mug still held. Taps count anywhere, as in the fire scene; a tap while something is
// still moving waits for it.
//
// It's drawn in the painted first clearing, firelit, at the same place as the fire scene. The Swedish torch is a
// Not yet in the game's flow (the lead connects it once the torch exists): start it with ?start=Tea.
// Dev only (npm run dev): &step=swing|heat|swingBack|pour|drink|done starts there (heat starts hot enough to steam).
import Phaser from 'phaser';
import { TEA, FIRE, SCREEN, LAYOUT, DEPTH, FADE } from '../config/tuning.js';
import { GREY, AREA_TINT, FIRE_UI, MINT_TEA } from '../config/palette.js';
import { createTea, teaTap, teaTick, steamOf, TEA_STEPS } from '../core/teaRules.js';
import { WORLD } from '../data/world.js';
import { resolveViewArt, clearingRect } from '../shared/viewArt.js';
import { drawTorch, Crane, makeKettle, makeCup, Steam } from '../shared/teaPieces.js';
import { addHeldMug } from '../shared/heldMug.js';
import { setFire } from '../shared/audio.js';
import { fireLevelOf } from '../core/audioRules.js';

// Hint lines in the fire scene's style (plain, short). Wording for the user to check.
const HINTS = {
  hang: 'tap the kettle to hang it on the hook',
  swing: 'tap to swing the hook over the fire',
  heat: 'wait for the water to heat',
  swingBack: 'tap to swing the hot kettle away from the fire',
  pour: 'tap to pour the tea',
  drink: 'tap to drink',
  done: '',
};

// Draws the painted clearing (firelit, as the torch burns) or the grey backdrop, and returns its ring.
// Shared with StarsScene, which starts from the same view.
export function drawClearing(scene) {
  const view = WORLD.views[WORLD.areas[1].clearingView];
  const has = (key) => scene.textures.exists(key);
  const art = resolveViewArt(view, has, true);
  if (art) {
    scene.add.image(0, 0, art.bg).setOrigin(0).setDepth(DEPTH.sky);
    if (art.front) scene.add.image(0, 0, art.front).setOrigin(0).setDepth(DEPTH.items + 2);
    return { ring: clearingRect(view), painted: true };
  }
  const { width: W, height: H } = SCREEN;
  scene.add.rectangle(0, 0, W, H, AREA_TINT[1] ?? GREY.sky).setOrigin(0).setDepth(DEPTH.sky);
  scene.add.rectangle(0, LAYOUT.horizonY, W, H - LAYOUT.horizonY, GREY.ground).setOrigin(0).setDepth(DEPTH.sky);
  const ring = FIRE.layout.ring;
  scene.add.ellipse(ring.x, ring.y, ring.w, ring.h).setStrokeStyle(FIRE.view.ringStroke, FIRE_UI.ring).setDepth(DEPTH.items);
  return { ring, painted: false };
}

export class TeaScene extends Phaser.Scene {
  constructor() { super('Tea'); }

  create() {
    const d = DEPTH.items;
    this.t = createTea();
    this.busy = false;
    this.finished = false;
    const { ring, painted } = drawClearing(this);
    this.torch = drawTorch(this, ring, d, { painted });
    this.crane = new Crane(this, d + 3);
    this.kettle = makeKettle(this, d + 4);
    this.cup = makeCup(this, d + 3);
    this.steam = new Steam(this, d + 5);
    this.cupSteam = new Steam(this, d + 5);
    this.stream = this.add.graphics().setDepth(d + 4);
    this.heldMug = addHeldMug(this, { depth: DEPTH.overlay + 1, rise: true });
    const foot = this.kettle.standAt(TEA.kettle.x, TEA.kettle.y);
    this.kettle.root.setPosition(foot.x, foot.y);
    this.cupSteamAmount = 0;
    this.pourShare = 0; // 0..1 of the stream drawn

    this.hint = this.add.text(SCREEN.width / 2, FIRE.view.hint.y, '', { fontSize: `${FIRE.view.hint.fontSize}px`, color: GREY.dimText })
      .setOrigin(0.5).setDepth(DEPTH.overlay);
    const zone = this.add.zone(0, 0, SCREEN.width, SCREEN.height).setOrigin(0).setInteractive();
    zone.on('pointerdown', () => this.onTap());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.torch.destroy());

    if (import.meta.env.DEV) this.applyDevStep(new URLSearchParams(location.search).get('step'));
    this.refreshHint();
    if (!painted) this.cameras.main.fadeIn(FADE.sceneMs);
  }

  // The hint for the step now; none while something is still moving (the next one shows once it settles).
  refreshHint() { this.hint.setText(this.t.done || this.busy ? HINTS.done : HINTS[this.t.step]); }

  onTap() {
    if (this.busy || this.finished) return;
    const from = this.t.step;
    if (!teaTap(this.t)) return;
    this.busy = true;
    this.refreshHint();
    const done = () => { this.busy = false; this.refreshHint(); };
    if (from === 'hang') this.hang(done);
    else if (from === 'swing') this.swing(done);
    else if (from === 'swingBack') this.swingBack(done);
    else if (from === 'pour') this.pour(done);
    else if (from === 'drink') this.drink();
  }

  // --- the steps, animated ------------------------------------------------------

  hang(done) {
    const k = this.crane.hookPoint();
    this.tweens.add({ targets: this.kettle.root, x: k.x, y: k.y, duration: TEA.kettle.hangMs, ease: 'Sine.easeInOut', onComplete: done });
  }

  // The arm swings round the post until the kettle hangs over the torch; the kettle follows the hook.
  swing(done) { this.swingArm(TEA.hook.restDeg, TEA.hook.overDeg, done); }

  // Once the water is hot, the arm swings back round the post, away from the fire, the hot kettle still on the hook.
  swingBack(done) { this.swingArm(TEA.hook.overDeg, TEA.hook.backDeg, done); }

  swingArm(fromDeg, toDeg, done) {
    const arm = { a: fromDeg };
    this.tweens.add({
      targets: arm, a: toDeg, duration: TEA.hook.swingMs, ease: 'Sine.easeInOut',
      onUpdate: () => { this.crane.setAngle(arm.a); this.hangOnHook(); },
      onComplete: done,
    });
  }

  hangOnHook() { const k = this.crane.hookPoint(); this.kettle.root.setPosition(k.x, k.y); }

  // Take the kettle off the hook (now it's swung away from the fire), lift it to above the cup, tip it, pour, and set it down beside the cup.
  pour(done) {
    const P = TEA.pour, u = TEA.cup, kr = this.kettle.root;
    const above = { x: u.x - this.kettle.spout().x - 6, y: u.y - u.h - P.liftAboveCup };
    this.tweens.chain({
      targets: kr,
      tweens: [
        { x: above.x, y: above.y, duration: P.ms, ease: 'Sine.easeInOut' },
        { rotation: Phaser.Math.DegToRad(-P.tiltDeg), duration: P.ms / 2, ease: 'Sine.easeOut' },
        {
          targets: this, pourShare: 1, duration: P.streamMs, ease: 'Linear',
          onUpdate: () => this.cup.setFill(this.pourShare),
        },
        { targets: this, pourShare: 0, cupSteamAmount: 1, duration: 300 },
        { targets: kr, rotation: 0, duration: P.ms / 2, ease: 'Sine.easeInOut' },
        { targets: kr, ...this.kettle.besideCup(), duration: P.ms, ease: 'Sine.easeInOut' },
      ],
      onComplete: done,
    });
  }

  // Pick the cup up: it lifts and fades from the rock as the held mug comes up from below into your view, where it
  // stays, steaming; then the view rises to the stars (which draws the same held mug in the same place).
  drink() {
    const D = TEA.drink, c = this.cup.root;
    this.tweens.add({
      targets: c, y: c.y - D.rise, scale: D.scale, alpha: 0, duration: D.ms, ease: 'Sine.easeInOut',
    });
    this.tweens.add({ targets: this, cupSteamAmount: 0, duration: D.ms });
    this.heldMug.raise(TEA.heldMug.riseMs);
    this.finish(Math.max(D.ms, TEA.heldMug.riseMs));
  }

  finish(afterMs) {
    if (this.finished) return;
    this.finished = true;
    this.time.delayedCall(afterMs + TEA.endHoldMs, () => this.scene.start('Stars', { fromTea: true }));
  }

  // --- every frame ----------------------------------------------------------------

  update(time, delta) {
    const dt = delta / 1000;
    const wasHeat = this.t.step === 'heat';
    teaTick(this.t, TEA, dt);
    if (wasHeat && this.t.step !== 'heat') this.refreshHint();
    this.torch.fireView.update(time, delta);
    setFire(fireLevelOf(this.torch.fireView)); // the Swedish torch burning
    this.kettle.update(time);

    // Steam from the kettle's spout, wherever the kettle is.
    const kr = this.kettle.root, sp = this.kettle.spout();
    const cos = Math.cos(kr.rotation), sin = Math.sin(kr.rotation);
    const sx = kr.x + sp.x * cos - sp.y * sin, sy = kr.y + sp.x * sin + sp.y * cos;
    this.steam.update(dt, sx, sy, steamOf(this.t, TEA) * (this.t.done ? 0.5 : 1));
    const top = this.cup.top();
    this.cupSteam.update(dt, top.x, top.y, this.cupSteamAmount * this.cup.root.alpha);

    // The stream of tea from the spout down into the cup, while pouring.
    this.stream.clear();
    if (this.pourShare > 0 && this.pourShare < 1) {
      const endY = sy + (top.y - sy) * Math.min(1, this.pourShare * 4);
      this.stream.lineStyle(4, MINT_TEA, 0.9).beginPath();
      this.stream.moveTo(sx, sy);
      this.stream.lineTo(sx + (top.x - sx) * 0.6, (sy + endY) / 2);
      this.stream.lineTo(top.x, endY);
      this.stream.strokePath();
    }
  }

  // --- dev ------------------------------------------------------------------------

  // &step=swing|heat|swingBack|pour|drink|done: start there, everything already in place.
  applyDevStep(want) {
    if (!want || (!TEA_STEPS.includes(want) && want !== 'done')) return;
    const t = this.t, h = TEA.hook;
    const stopAt = want === 'done' ? TEA_STEPS.length : TEA_STEPS.indexOf(want);
    const at = () => (t.done ? TEA_STEPS.length : TEA_STEPS.indexOf(t.step));
    while (at() < stopAt) {
      if (t.step === 'heat') { teaTick(t, TEA, TEA.heatSec); continue; }
      teaTap(t);
    }
    if (want === 'heat') t.heat = 0.6;
    if (at() >= 1) this.hangOnHook();
    if (at() >= 2) { this.crane.setAngle(h.overDeg); this.hangOnHook(); }
    if (at() >= 4) { this.crane.setAngle(h.backDeg); this.hangOnHook(); }
    if (at() >= 5) {
      const k = this.kettle.besideCup();
      this.kettle.root.setPosition(k.x, k.y);
      this.cup.setFill(1);
      this.cupSteamAmount = 1;
    }
    if (t.done) { this.cup.root.setAlpha(0); this.cupSteamAmount = 0; this.heldMug.place(); this.finish(0); }
  }
}
