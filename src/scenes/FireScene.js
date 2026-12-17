// Fire-building: the 5 calm steps from SPEC.md "Area 1 in detail", driven by src/core/fireRules.js.
// Nothing here can fail: a missed spark fizzles, overblowing dims the ember, and you simply try again.
// Input is one pointer (mouse or touch). Steps 1, 2, 3 and 5 are taps anywhere; step 4 is press and hold.
//
// On a painted clearing it draws the same painting at the same place as the walking scene, and the two switch
// without a camera fade, so building the fire reads as staying in the clearing. The firelit painting fades in
// over the unlit one as the fire grows. The ring's contents are the shared FireView, fed fireLook().
// data: { areaId, mode: 'build' | 'putOut' }.
//
// Putting out (mode 'putOut', src/core/putOutRules.js): the built fire burns in the ring, with the dirt pile and its
// shovel to the left and the pail to the right. Tap the dirt (a scoop arcs onto the fire), tap the pail (water pours
// and steam rises), press and hold to stir, press and hold to feel for heat. The first feel finds it still warm and
// sends you round again; the second finds it cold: the fire is out, and it's back to the clearing. The fire dies
// down through the steps (FireView.setHeat(heatOf(...))) and the firelit painting fades with it. Holds end like the
// breath does: a finger lifted anywhere, the window blurred or the page hidden, and their progress is kept.
//
// Dev only (npm run dev): &step=kindling|spark|breath|feed|done fast-forwards to that step,
// and &hold=1 starts holding on the breath step, so headless screenshots can show every step.
// &mode=putOut (with ?start=Fire) puts the fire out instead of building it.
import Phaser from 'phaser';
import { FIRE, RULES, FADE, SCREEN, LAYOUT, DEPTH, PUT_OUT, GLOW_TEXTURE } from '../config/tuning.js';
import { GREY, AREA_TINT, ROLE_COLOR, FIRE_UI, FIRE_COLOR } from '../config/palette.js';
import { createFire, tap, holdStart, holdEnd, tick, FIRE_STEPS } from '../core/fireRules.js';
import { createPutOut, putOutTap, putOutHoldStart, putOutHoldEnd, putOutTick, heatOf } from '../core/putOutRules.js';
import { fireLook } from '../core/fireLook.js';
import { markFireLit, markFireOut } from '../core/state.js';
import { WORLD } from '../data/world.js';
import { getGame, changed } from '../shared/gameState.js';
import { FireView } from '../shared/FireView.js';
import { TEX_GLOW } from '../shared/glowTexture.js';
import { resolveViewArt, clearingRect, FIRE_PIECE } from '../shared/viewArt.js';
import { addRingMarker } from '../shared/ringMarker.js';
import { markerStyle } from '../shared/ViewRenderer.js';

const V = FIRE.view;
const PV = V.putOut;
const TAU = Math.PI * 2;

const HINTS = {
  tinder: 'tap to lay the tinder bed',
  kindling: 'tap to lean the kindling in',
  spark: 'tap as the glow passes the green',
  breath: 'press and hold to breathe; let go in the green',
  feed: 'tap to feed the fire',
  done: '',
};

const PUT_OUT_HINTS = {
  dirt: 'tap the dirt to shovel it on',
  water: 'tap the pail to pour water',
  stir: 'press and hold to stir',
  feel: 'press and hold to feel for heat',
  warm: 'still warm: more dirt and water', // round 2's dirt step, after the first feel
  cold: "cold: it's out",
};

export class FireScene extends Phaser.Scene {
  constructor() { super('Fire'); }

  create(data) {
    this.areaId = data?.areaId ?? 1;
    const devMode = import.meta.env.DEV ? new URLSearchParams(location.search).get('mode') : null;
    this.mode = data?.mode ?? devMode ?? 'build';
    this.putOut = this.mode === 'putOut';
    this.game_ = getGame(this);
    this.finished = false;
    this.holdPointer = null;

    this.drawBackdrop();
    if (this.putOut) {
      this.p = createPutOut();
      this.drawPutOut();
    } else {
      this.f = createFire(this.game_, RULES, FIRE);
      this.wasMustRelease = false;
      this.drawStatic();
    }
    this.hint = this.add.text(SCREEN.width / 2, V.hint.y, '', { fontSize: `${V.hint.fontSize}px`, color: GREY.dimText })
      .setOrigin(0.5).setDepth(DEPTH.overlay);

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

    if (this.putOut) {
      this.refreshPutOut();
    } else {
      if (import.meta.env.DEV) this.applyDevStep(new URLSearchParams(location.search));
      this.refresh({ snap: true }); // a dev shortcut may start mid-build: show it built, without regrowing
    }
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
    // On the painted clearing, the blue ring marker stands in for the faint tinder bed until the tinder is laid.
    const fv = this.fireView = new FireView(this, this.ring, { depth: d + 1, ghost: true, ghostTinder: !this.art });
    if (this.art) {
      const markerLayer = this.add.container(0, 0).setDepth(d);
      this.marker = addRingMarker(this, (obj) => { markerLayer.add(obj); return obj; }, this.ring, markerStyle());
    }

    // Step 3: the flint beside the ring, the spark bar, the catch zone and the sweeping glow.
    const fl = V.flint;
    const fp = fv.at(fl.dx, fl.dy);
    this.flint = this.textures.exists(FIRE_PIECE.flint)
      ? this.add.image(fp.x, fp.y, FIRE_PIECE.flint).setScale(fv.artS).setDepth(d)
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
      this.feedSticks.push(this.textures.exists(FIRE_PIECE.stick)
        ? this.add.image(p.x, p.y, FIRE_PIECE.stick).setScale(fv.artS).setRotation(Math.PI / 2).setDepth(d) // cut-outs stand upright
        : this.add.rectangle(p.x, p.y, fs.w * fv.s, fs.h * fv.s, ROLE_COLOR.fuel).setDepth(d));
    }
  }

  // Putting out: the built fire (as the walking scene shows it), the dirt pile with its shovel, the pail, the
  // stirring stick and the hand. The dirt and pail use their cut-outs when they exist, grey shapes otherwise.
  drawPutOut() {
    const d = DEPTH.items;
    const fv = this.fireView = new FireView(this, this.ring, { depth: d + 1 });
    fv.setLook(fireLook({ done: true, extraFuel: this.game_.fireExtraFuel ?? 0 }, FIRE), { snap: true });
    const s = fv.s;
    const L = FIRE.putOutLayout;

    // The dirt pile, with its shovel stuck in it (one cut-out, or a grey mound and shovel).
    const dp = fv.at(L.dirt.dx, L.dirt.dy);
    if (this.textures.exists(FIRE_PIECE.dirtPile)) {
      this.dirt = this.add.image(dp.x, dp.y, FIRE_PIECE.dirtPile).setScale(fv.artS).setDepth(d);
    } else {
      const sh = PV.shovel;
      const g = this.add.graphics();
      const a = Phaser.Math.DegToRad(sh.angle);
      const bx = sh.dx * s, by = sh.dy * s; // where the shovel goes into the pile
      const tx = bx + Math.sin(a) * sh.len * s, ty = by - Math.cos(a) * sh.len * s;
      g.lineStyle(sh.w * s, GREY.tool, 1).lineBetween(bx, by, tx, ty);
      g.fillStyle(GREY.tool, 1).fillRect(bx - (sh.bladeW * s) / 2, by - (sh.bladeH * s) / 4, sh.bladeW * s, sh.bladeH * s);
      const mound = this.add.ellipse(0, 0, L.dirt.w * s, L.dirt.h * s, GREY.dirt);
      this.dirt = this.add.container(dp.x, dp.y, [g, mound]).setDepth(d); // the mound over the blade: it's dug in
    }
    this.dirtScale = this.dirt.scale;

    // The pail: a cut-out, or a grey bucket with its handle. It tips toward the fire to pour.
    const pp = fv.at(L.pail.dx, L.pail.dy);
    if (this.textures.exists(FIRE_PIECE.pail)) {
      this.pail = this.add.image(pp.x, pp.y, FIRE_PIECE.pail).setScale(fv.artS).setDepth(d);
    } else {
      const w = L.pail.w * s, h = L.pail.h * s;
      const ph = PV.pailHandle;
      const body = this.add.rectangle(0, 0, w, h, GREY.tool);
      const handle = this.add.graphics().lineStyle(ph.w * s, GREY.tool, 1);
      handle.beginPath().arc(0, -h / 2, w * ph.r, Math.PI, 0).strokePath();
      this.pail = this.add.container(pp.x, pp.y, [handle, body]).setDepth(d);
    }
    this.pailScale = this.pail.scale;
    this.pailLip = { x: pp.x - (L.pail.w * s) / 2, y: pp.y - (L.pail.h * s) / 2 }; // the side facing the fire

    // Tap areas, a little bigger than the drawings, above the full-screen zone (so a press on them during a
    // hold step still starts the hold: see putOutDown).
    const hit = (at, cfg, tool) => this.add.zone(at.x, at.y, cfg.hit.w * s, cfg.hit.h * s).setDepth(d + 3)
      .setInteractive({ useHandCursor: true }).on('pointerdown', (ptr) => this.putOutDown(ptr, tool));
    hit(dp, L.dirt, 'dirt');
    hit(pp, L.pail, 'pail');

    // The stirring stick: its tip circles in the ash while you hold (a cut-out stick or a grey one).
    const st = PV.stir;
    this.stirStick = this.textures.exists(FIRE_PIECE.stick)
      ? this.add.image(0, 0, FIRE_PIECE.stick).setScale(fv.artS)
      : this.add.rectangle(0, 0, st.w * s, st.len * s, ROLE_COLOR.fuel);
    this.stirStick.setOrigin(0.5, 1).setDepth(d + 2).setVisible(false);
    this.stirPhase = 0;

    // The hand: an outline that hovers over the ashes, lowering while you hold to feel for heat.
    this.hand = this.add.graphics().setDepth(d + 2).setVisible(false);
    drawHandOutline(this.hand, PV.hand, s);
    this.handDown = 0;
  }

  // Show or hide each piece to match the current step; the fire drawing follows fireLook().
  // snap: show the look at once, without the flame growing into it.
  refresh({ snap = false } = {}) {
    const f = this.f;
    this.fireView.setLook(fireLook(f, FIRE), { snap });
    this.marker?.setVisible(!f.done && f.step === 'tinder');
    this.flint.setVisible(f.step === 'spark');
    this.sparkUi.setVisible(f.step === 'spark');
    this.meterUi.setVisible(f.step === 'breath');
    this.feedSticks.forEach((s, i) => s.setVisible(f.step === 'feed' && i < f.fuelTotal - f.fuelAdded));
    this.hint.setText(HINTS[f.done ? 'done' : f.step]);
  }

  // Putting out: the hint, the stick and the hand for the current step.
  refreshPutOut() {
    const P = this.p;
    let hint = PUT_OUT_HINTS[P.step];
    if (P.done) hint = PUT_OUT_HINTS.cold;
    else if (P.step === 'dirt' && P.warmFelt && P.round > 1) hint = PUT_OUT_HINTS.warm;
    this.hint.setText(hint);
    this.stirStick.setVisible(!P.done && P.step === 'stir');
    this.hand.setVisible(!P.done && P.step === 'feel');
  }

  // --- input ---------------------------------------------------------------

  onDown(p) {
    if (this.putOut) { this.putOutDown(p, null); return; }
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
    if (this.putOut) { this.putOutRelease(p); return; }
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

  // Putting out. tool: 'dirt' or 'pail' when the press was on one of them, else null.
  putOutDown(ptr, tool) {
    const P = this.p;
    if (this.finished || P.done) return;
    if (P.step === 'dirt' || P.step === 'water') {
      const want = P.step === 'dirt' ? 'dirt' : 'pail';
      if (tool !== want) { this.nudge(want); return; }
      putOutTap(P);
      if (want === 'dirt') this.scoop(); else this.pour();
      this.refreshPutOut();
      return;
    }
    // Stir or feel: a press anywhere. Remember which finger: only its release ends the hold.
    if (putOutHoldStart(P)) this.holdPointer = ptr ?? null;
  }

  putOutRelease(ptr) {
    const P = this.p;
    if (!P.holding) return;
    // Ignore other fingers lifting (blur/hidden pass no pointer and always release).
    if (ptr?.id !== undefined && this.holdPointer && ptr.id !== this.holdPointer.id) return;
    this.holdPointer = null;
    putOutHoldEnd(P); // progress is kept
  }

  // The heat for the rules' progress: eased after a tap lands, followed directly while holding.
  applyHeat() {
    if (this.fireView) this.fireView.setHeat(heatOf(this.p, PUT_OUT), { snap: this.p.holding });
  }

  // A tap away from the dirt or the pail: the one to tap swells briefly.
  nudge(tool) {
    const obj = tool === 'dirt' ? this.dirt : this.pail;
    const base = tool === 'dirt' ? this.dirtScale : this.pailScale;
    if (this.tweens.isTweening(obj)) return;
    this.tweens.add({ targets: obj, scale: base * PV.nudge.scale, duration: PV.nudge.ms, yoyo: true, ease: 'Sine.easeInOut',
      onComplete: () => obj.setScale(base) });
  }

  // Something arcs from (from) to (to), rising arcPx above the straight line; then done().
  arc(obj, from, to, arcPx, ms, done) {
    this.tweens.addCounter({
      from: 0, to: 1, duration: ms, ease: 'Sine.easeIn',
      onUpdate: (tw) => {
        const t = tw.getValue();
        obj.setPosition(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - arcPx * 4 * t * (1 - t));
      },
      onComplete: () => { obj.destroy(); done?.(); },
    });
  }

  // A clump of dirt from the pile onto the fire; the fire dies down as it lands.
  scoop() {
    const sc = PV.scoop;
    const s = this.fireView.s;
    const clump = this.add.circle(this.dirt.x, this.dirt.y, sc.radius * s, GREY.dirt).setDepth(DEPTH.items + 2);
    const to = { x: this.ring.x, y: this.fireView.bedY + sc.landDy * s };
    this.arc(clump, { x: this.dirt.x, y: this.dirt.y }, to, sc.arcPx * s, sc.ms, () => this.applyHeat());
  }

  // The pail tips toward the fire and drops of water arc onto it; the fire dies down as the last lands.
  pour() {
    const po = PV.pour;
    const s = this.fireView.s;
    this.tweens.add({ targets: this.pail, angle: po.tiltDeg, duration: po.ms / 2, yoyo: true, ease: 'Sine.easeInOut' });
    for (let i = 0; i < po.drops; i++) {
      this.time.delayedCall((i * po.ms) / 2 / po.drops, () => {
        const drop = this.add.circle(this.pailLip.x, this.pailLip.y, po.dropRadius * s, GREY.water).setDepth(DEPTH.items + 2);
        const to = { x: this.ring.x + Phaser.Math.FloatBetween(-po.spreadPx, po.spreadPx) * s, y: this.fireView.bedY };
        this.arc(drop, this.pailLip, to, po.arcPx * s, po.dropMs, i === po.drops - 1 ? () => this.applyHeat() : null);
      });
    }
  }

  // Round 1's feel: a soft warm glow swells over the ashes and fades ("still warm").
  warmPulse() {
    const w = PV.warmPulse;
    const r = (w.radius * this.fireView.s) / GLOW_TEXTURE.r;
    const glow = this.add.image(this.ring.x, this.fireView.bedY, TEX_GLOW).setTint(FIRE_COLOR)
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.items + 2).setAlpha(0).setScale(r / 2);
    this.tweens.add({ targets: glow, alpha: w.alpha, duration: w.ms / 2, yoyo: true, ease: 'Sine.easeInOut', onComplete: () => glow.destroy() });
    this.tweens.add({ targets: glow, scale: r, duration: w.ms, ease: 'Sine.easeOut' });
  }

  // The rules moved on by themselves (a hold finished its step): the hold is over, so a fresh press is needed.
  putOutStepChanged(prevStep) {
    const P = this.p;
    this.holdPointer = null;
    this.applyHeat();
    if (P.done) { this.putOutDone(); return; }
    if (prevStep === 'feel') this.warmPulse();
    this.refreshPutOut();
  }

  putOutDone() {
    if (this.finished) return;
    this.finished = true;
    this.refreshPutOut();
    this.fireView.settle(PV.settleMs); // back to the painting's grey ash before the clearing returns
    markFireOut(this.game_);
    changed(this);
    this.backToClearing(PV.holdOutMs);
  }

  updatePutOut(time, delta) {
    const P = this.p;
    const dt = delta / 1000;
    // A release over the HUD scene never reaches this scene (globalTopOnly), so also
    // end the hold as soon as the holding pointer is no longer down.
    if (P.holding && this.holdPointer && !this.holdPointer.isDown) this.putOutRelease(this.holdPointer);
    const step = P.step, round = P.round, done = P.done;
    putOutTick(P, PUT_OUT, dt);
    if (P.step !== step || P.round !== round || P.done !== done) this.putOutStepChanged(step);
    else if (P.holding) this.applyHeat(); // the fire dies down as you hold: set directly, no tween per frame

    const s = this.fireView.s;
    if (this.stirStick.visible) {
      const st = PV.stir;
      if (P.holding) this.stirPhase += (dt * TAU) / st.periodSec;
      const tx = this.ring.x + Math.cos(this.stirPhase) * st.rx * s;
      const ty = this.fireView.bedY + Math.sin(this.stirPhase) * st.ry * s;
      this.stirStick.setPosition(tx, ty).setRotation(Math.atan2(-st.len, st.lean * st.len) + Math.PI / 2)
        .setAlpha(P.holding ? 1 : st.restAlpha);
    }
    if (this.hand.visible) {
      const h = PV.hand;
      const want = P.holding ? 1 : 0;
      this.handDown += (want - this.handDown) * Math.min(1, dt * h.follow);
      const bob = Math.sin((TAU * time) / 1000 / h.bobSec) * h.bobPx;
      this.hand.setPosition(this.ring.x, this.fireView.bedY + (h.dy + this.handDown * h.lowerPx + bob) * s)
        .setAlpha(h.restAlpha + (h.holdAlpha - h.restAlpha) * this.handDown);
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
    this.backToClearing(V.holdLitMs);
  }

  // After holdMs, back to the area's walking scene (only area 1 has a fire). On the painted clearing it draws
  // the same painting with the same fire: straight back, no fade.
  backToClearing(holdMs) {
    const area = `Area${this.areaId}`;
    this.time.delayedCall(holdMs, () => {
      if (this.art) { this.scene.start(area, { fromFire: true }); return; }
      this.cameras.main.fadeOut(FADE.sceneMs);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(area));
    });
  }

  update(time, delta) {
    if (this.putOut) this.updatePutOut(time, delta);
    else this.updateBuild(time, delta);
    this.fireView.update(time, delta);
    // The firelit painting follows the fire's light: in with the building fire, out as it's put out.
    const light = this.fireView.light;
    for (const img of this.lit) img.setAlpha(light);
    for (const img of this.fronts) img.setAlpha(1 - light);
  }

  updateBuild(time, delta) {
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

// A stand-in hand outline (back of the hand, fingers toward the fire's far side), centred on (0, 0), until art.
// The proportions inside describe the placeholder drawing only.
function drawHandOutline(g, cfg, s) {
  const w = cfg.w * s, h = cfg.h * s;
  g.lineStyle(cfg.stroke * s, GREY.outline, 1);
  const palmH = h * 0.5, palmW = w * 0.78;
  g.strokeRoundedRect(-palmW / 2, 0, palmW, palmH, palmW * 0.22);
  const fingers = [0.42, 0.5, 0.48, 0.36]; // finger lengths as shares of h
  const fw = palmW / 4;
  fingers.forEach((len, i) => {
    const x = -palmW / 2 + i * fw + fw * 0.1;
    g.strokeRoundedRect(x, -len * h + fw * 0.4, fw * 0.8, len * h, fw * 0.4);
  });
  g.lineBetween(palmW / 2, palmH * 0.35, w / 2 + w * 0.12, palmH * 0.05); // the thumb
  g.lineBetween(palmW / 2, palmH * 0.75, w / 2 + w * 0.12, palmH * 0.05);
}
