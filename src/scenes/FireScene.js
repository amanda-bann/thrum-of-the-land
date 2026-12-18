// Fire-building: calm steps driven by src/core/fireRules.js, in the fire's own step list (FIRE.types). The teepee's,
// in the user's order (design 2026-12-18, section 1): lay the tinder pile (grass and leaves with the pine cone and
// twigs packed in), lean the kindling in, strike the spark, blow until it catches, feed the bigger sticks, then blow
// more for the big flame. Nothing here can fail: a missed spark fizzles, overblowing dims the ember, and you simply
// try again. Input is one pointer (mouse or touch): the breaths are press and hold anywhere, every other step is a tap
// anywhere. Both breaths use the same meter, each with its own catch band (FIRE.breath, FIRE.breathMore).
//
// On a painted clearing it draws the same painting at the same place as the walking scene, and the two switch
// without a camera fade, so building the fire reads as staying in the clearing. The firelit painting fades in
// over the unlit one as the fire grows. The ring's contents are the shared FireView, fed fireLook().
// data: { areaId, mode: 'build' | 'putOut', type? }. type is the fire to build (the next in RULES.fireOrder by default)
// or, putting out, the one burning (the game state's fireType).
//
// The three fires (design 2026-12-18, sections 2-3) share all of this; their steps differ (FIRE.types):
//   teepee  as above
//   cabin   a one-tap tinder and kindling core, a tap per straight stick stacked in crossing layers (the waiting sticks
//           lie beside the ring), a shorter spark, then several catches of breath before it takes (dots by the meter
//           count them; each catch short of the last swells the ember's wisp of smoke). Put out like the teepee.
//   torch   tap the log lying left of the ring to stand it on end in the ring; tap the hatchet (it comes up beside the log, with a one-line safety hint), then tap the log per cut (two
//           cuts crossing on its top: four pieces); tap to bind the pieces with twine (the spool lies by the ring);
//           tuck the tinder into the middle of the cross, a very short spark, a few blows (a small flame from the
//           first catch, kicked up by each blow, roaring at the last), and it burns by itself. Never put out: once lit it goes on to the 'Tea' scene if the game has one, otherwise back to the
//           clearing.
//
// Putting out (mode 'putOut', src/core/putOutRules.js): the built fire burns in the ring, with a shovel standing in
// the painted dirt up and to the left and the pail to the right. Tap the shovel (a scoop arcs onto the fire), tap the pail (water pours
// and steam rises), press and hold to stir, press and hold to feel for heat. The first feel finds it still warm, so
// round again (the hint says so); the last finds it cold, the fire is out, and it's back to the clearing. The fire dies
// down through the steps (FireView.setHeat(heatOf(...))) and the firelit painting fades with it. Holds end like the
// breath does: a finger lifted anywhere, the window blurred or the page hidden, and their progress is kept.
//
// Dev only (npm run dev): &fire=teepee|cabin|torch picks the fire. &step=<any step in its list>|done fast-forwards to
// that step (e.g. kindling, stack, split, spark, breath, feed, breathMore), &hold=1 starts holding on a breath step,
// &round=N starts a breath of several rounds with N caught, and &cuts=N (with step=split) has the hatchet out and N
// cuts made, and &stacked=N (with step=stack) has N of the log cabin's logs laid, so headless screenshots can show
// every step.
// &mode=putOut (with ?start=Fire) puts the fire out instead of building it; with it, &step=stir|feel|... and &round=2
// start partway through.
import Phaser from 'phaser';
import { FIRE, RULES, FADE, SCREEN, LAYOUT, DEPTH, PUT_OUT } from '../config/tuning.js';
import { GREY, AREA_TINT, ROLE_COLOR, FIRE_UI, TWINE_COLOR, WISP_COLOR, FIRE_LIGHT } from '../config/palette.js';
import { createFire, tap, holdStart, holdEnd, tick, stepKind } from '../core/fireRules.js';
import { createPutOut, putOutTap, putOutHoldStart, putOutHoldEnd, putOutTick, heatOf } from '../core/putOutRules.js';
import { crumbOutline, streamPoint, streamAngle, streamSpan, streamRibbon, dropOutline } from '../core/putOutLook.js';
import { fireLook } from '../core/fireLook.js';
import { markFireLit, markFireOut, nextFire } from '../core/state.js';
import { WORLD } from '../data/world.js';
import { getGame, changed } from '../shared/gameState.js';
import { FireView, roundLogTexture } from '../shared/FireView.js';
import { resolveViewArt, clearingRect, FIRE_PIECE } from '../shared/viewArt.js';
import { addRingMarker } from '../shared/ringMarker.js';
import { setFire } from '../shared/audio.js';
import { fireLevelOf } from '../core/audioRules.js';

const V = FIRE.view;
const PV = V.putOut;
const TV = V.torch;
const TAU = Math.PI * 2;
const TYPES = Object.keys(FIRE.types);

const HINTS = {
  tinder: 'tap to lay the tinder',
  kindling: 'tap to lean the kindling in',
  spark: 'tap as the glow passes the green',
  breath: 'press and hold to breathe; let go in the green',
  feed: 'tap to lay on the bigger sticks',
  breathMore: 'press and hold to breathe again; let go in the green',
  stack: 'tap to stack the straight sticks, each layer crossing the last',
  done: '',
};

// Where a fire's own wording differs (the step's id, or the moment: puff, cut).
const TYPE_HINTS = {
  cabin: {
    kindling: 'tap to lean a little kindling in',
    breath: 'press and hold to breathe; let go in the green',
    puff: 'smoke, but not yet: breathe again',
  },
  torch: {
    stand: 'tap the log to stand it on end in the ring',
    split: 'tap the axe', // the player-facing word is axe (the user, 2026-12-18); the code keeps 'hatchet'
    cut: 'tap the log to split it',
    twine: 'tap to bind the pieces with twine',
    tinder: 'tap to tuck the tinder into the middle of the cross',
    spark: 'tap as the glow passes the green: a tiny target',
    breath: 'press and hold to breathe; let go in the green',
    puff: 'a small flame: breathe again to build it up',
  },
};
// The hatchet's safety line while it's out (wording for the user to approve).
const SAFETY_HINT = 'keep your free hand and your feet clear of the blade';

const PUT_OUT_HINTS = {
  dirt: 'tap the shovel to put dirt on',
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
    const devFire = import.meta.env.DEV ? new URLSearchParams(location.search).get('fire') : null;
    const want = data?.type ?? (TYPES.includes(devFire) ? devFire : null);
    this.type = want ?? (this.putOut ? this.game_.fireType : nextFire(this.game_, RULES)) ?? 'teepee';
    this.finished = false;
    this.holdPointer = null;

    this.drawBackdrop();
    if (this.putOut) {
      this.p = createPutOut();
      this.drawPutOut();
    } else {
      this.f = createFire(this.game_, RULES, FIRE, this.type);
      this.wasMustRelease = false;
      this.drawStatic();
    }
    this.hint = this.add.text(SCREEN.width / 2, V.hint.y, '', { fontSize: `${V.hint.fontSize}px`, color: GREY.dimText })
      .setOrigin(0.5).setDepth(DEPTH.overlay);
    this.safety = this.add.text(SCREEN.width / 2, V.safetyHint.y, SAFETY_HINT, { fontSize: `${V.safetyHint.fontSize}px`, color: GREY.dimText })
      .setOrigin(0.5).setDepth(DEPTH.overlay).setVisible(false);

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
      if (import.meta.env.DEV) this.applyDevPutOutStep(new URLSearchParams(location.search));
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
    const fv = this.fireView = new FireView(this, this.ring, { depth: d + 1, ghost: true, ghostTinder: !this.art && this.type !== 'torch', tinderStandIn: !this.art, type: this.type });
    if (this.art) {
      const markerLayer = this.add.container(0, 0).setDepth(d);
      this.marker = addRingMarker(this, (obj) => { markerLayer.add(obj); return obj; }, this.ring);
    }

    // Step 3: the flint right by the tinder (in front of the fire's pieces), the spark bar, the catch zone and the
    // sweeping glow.
    const fl = V.flint;
    const at = this.type === 'torch' ? fl.torch : fl;
    const fp = fv.at(at.dx, at.dy);
    this.flint = this.textures.exists(FIRE_PIECE.flint)
      ? this.add.image(fp.x, fp.y, FIRE_PIECE.flint).setScale(fv.artS).setDepth(d + 2)
      : this.add.ellipse(fp.x, fp.y, fl.w * fv.s, fl.h * fv.s, ROLE_COLOR.flint).setDepth(d + 2);
    // A soft wisp-blue outline, breathing slowly, so the flint stands out in the tinder (WebGL; plain on canvas).
    if (this.flint.preFX) {
      const g = this.flint.preFX.addGlow(WISP_COLOR, fl.glow.outer, 0, false, 0.1, fl.glow.distance);
      this.tweens.add({ targets: g, outerStrength: fl.glow.outer * (1 - fl.glow.pulse), duration: fl.glow.pulseMs, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    const b = FIRE.layout.sparkBar;
    this.sparkUi = this.add.container(0, 0).setDepth(DEPTH.overlay).setAlpha(FIRE_UI.alpha);
    this.sparkUi.add(this.add.rectangle(b.x, b.y, b.w, b.h, FIRE_UI.bar).setOrigin(0));
    const win = this.f.sparkWindow;
    this.sparkUi.add(this.add.rectangle(b.x + (FIRE.spark.target - win / 2) * b.w, b.y, win * b.w, b.h, FIRE_UI.zone).setOrigin(0));
    this.sparkGlow = this.add.circle(b.x, b.y + b.h / 2, V.sparkGlow.radius, FIRE_UI.marker, V.sparkGlow.alpha);
    this.sparkMarker = this.add.rectangle(b.x, b.y, b.markerW, b.h, FIRE_UI.marker).setOrigin(0.5, 0);
    this.sparkUi.add([this.sparkGlow, this.sparkMarker]);

    // Step 4: the breath meter with its catch band (the ember itself is in the fire drawing).
    const m = FIRE.layout.meter;
    this.meterUi = this.add.container(0, 0).setDepth(DEPTH.overlay).setAlpha(FIRE_UI.alpha);
    this.meterUi.add(this.add.rectangle(m.x, m.y, m.w, m.h, FIRE_UI.meterBack).setOrigin(0));
    this.meterCatch = this.add.rectangle(m.x, m.y, m.w, (1 - this.f.catchAt) * m.h, FIRE_UI.meterCatch).setOrigin(0);
    this.meterUi.add(this.meterCatch); // each breath has its own catch band (refresh sizes it)
    this.meterFill = this.add.rectangle(m.x, m.y + m.h, m.w, 0, FIRE_UI.meterFill).setOrigin(0);
    this.meterUi.add(this.meterFill);
    // A breath of several rounds: no counter dots any more (round dots read as stray circles: the user, 2026-12-18);
    // the flame building up shows the progress.
    this.roundDots = [];
    const rounds = this.f.breaths.breath?.rounds ?? 1;
    if (rounds > 1 && FIRE_UI.roundDots) {
      const r = m.w / 5, gap = r * 3;
      for (let i = 0; i < rounds; i++) {
        const dot = this.add.circle(m.x + m.w / 2, m.y + m.h + gap * (i + 1), r, FIRE_UI.meterBack).setStrokeStyle(1, FIRE_UI.meterFill);
        this.roundDots.push(dot);
        this.meterUi.add(dot);
      }
    }

    // Step 5: the sticks waiting to be fed, beside the ring.
    const fs = V.feedSticks;
    this.feedSticks = [];
    for (let i = 0; i < this.f.fuelTotal; i++) {
      const p = fv.at(fs.dx, fs.dy - i * fs.gap);
      const img = this.textures.exists(FIRE_PIECE.stick) ? this.add.image(p.x, p.y, FIRE_PIECE.stick) : null;
      this.feedSticks.push(img
        ? img.setScale((fs.len * fv.s) / img.height).setRotation(Math.PI / 2).setDepth(d) // cut-outs stand upright: laid down
        : this.add.rectangle(p.x, p.y, fs.w * fv.s, fs.h * fv.s, ROLE_COLOR.fuel).setDepth(d));
    }

    // The log cabin: the straight sticks waiting beside the ring, stacked upward, one fewer per tap.
    const cw = V.cabin.waiting;
    const cabinKey = [FIRE_PIECE.cabinStick, FIRE_PIECE.stick].find((k) => this.textures.exists(k));
    this.waitingCabin = [];
    for (let i = 0; i < this.f.stackTaps; i++) {
      const p = fv.at(cw.dx, cw.dy - i * cw.gap);
      const img = cabinKey ? this.add.image(p.x, p.y, cabinKey) : null;
      const len = cw.len * fv.s;
      this.waitingCabin.push(img
        ? img.setScale((cw.w * fv.s) / img.width, len / img.height).setRotation(Math.PI / 2).setDepth(d)
        : this.add.rectangle(p.x, p.y, len, cw.w * fv.s, ROLE_COLOR.cabin).setDepth(d));
    }

    // The Swedish torch: the hatchet waiting right of the ring (its cut-out, or a grey handle and head), tappable,
    // and a tap area over the log for the cuts.
    if (this.type === 'torch') {
      this.drawLyingLog(fv, d);
      this.drawHatchet(fv, d);
      this.drawSpool(fv, d);
    }
  }

  // The Swedish torch's log lying on its side left of the ring until the stand step (its cut-out turned to lie down,
  // or a grey log with its lighter cut end toward the ring), tappable.
  drawLyingLog(fv, d) {
    const Ly = TV.lying, s = fv.s;
    const p = fv.at(Ly.dx, Ly.dy);
    const len = TV.h * s, w = TV.w * s;
    if (this.textures.exists(FIRE_PIECE.torchLog)) {
      // The same round, four-piece log as it stands in the ring, on its side, its end grain toward the ring.
      const round = roundLogTexture(this, FIRE_PIECE.torchLog, TV.topH);
      const top = w * TV.topH;
      const body = this.add.image(0, 0, round.key).setDisplaySize(w, len + top / 2).setRotation(Math.PI / 2);
      const end = this.add.image(len / 2, 0, round.topKey).setDisplaySize(w, top).setRotation(Math.PI / 2);
      this.lyingLog = this.add.container(p.x, p.y, [body, end]).setDepth(d);
    } else {
      const g = this.add.graphics();
      g.fillStyle(GREY.log, 1).fillRect(-len / 2, -w * 0.35, len, w * 0.7).fillEllipse(-len / 2, 0, w * 0.32, w * 0.7);
      g.fillStyle(GREY.logTop, 1).fillEllipse(len / 2, 0, w * 0.32, w * 0.7); // its cut end, facing the ring
      this.lyingLog = this.add.container(p.x, p.y, [g]).setDepth(d);
    }
    this.lyingLog.setAngle(this.lyingLog.angle + Ly.deg);
    this.lyingRest = { x: p.x, y: p.y, scale: this.lyingLog.scale, angle: this.lyingLog.angle };
    this.add.zone(p.x, p.y, Ly.hit.w * s, Ly.hit.h * s).setDepth(d + 3)
      .setInteractive({ useHandCursor: true }).on('pointerdown', (ptr) => this.onDown(ptr, this.f.step === 'stand' ? 'log' : null));
  }

  // The stand step: a tap on the lying log moves it into the ring and up on end, where FireView's standing log fades
  // in; a tap anywhere else swells it to show where to tap.
  standFeedback() {
    const f = this.f, g = this.lyingLog;
    if (!g) return;
    if (f.lastEvent === 'nudge') {
      const base = this.lyingRest.scale;
      if (!this.tweens.isTweening(g)) {
        this.tweens.add({ targets: g, scale: base * PV.nudge.scale, duration: PV.nudge.ms, yoyo: true, ease: 'Sine.easeInOut', onComplete: () => g.setScale(base) });
      }
      return;
    }
    const ms = TV.lying.standMs, fv = this.fireView;
    this.tweens.killTweensOf(g);
    g.setScale(this.lyingRest.scale);
    this.tweens.add({
      targets: g, x: this.ring.x, y: (fv.logFoot + fv.logTop) / 2, angle: this.lyingRest.angle - TV.lying.deg - 90, alpha: 0,
      duration: ms, ease: 'Sine.easeInOut', onComplete: () => g.setVisible(false),
    });
    fv.standLog(ms);
  }

  // The spool of twine lying right of the ring while you tie it: its cut-out, or a drawn stand-in (a reel side on,
  // wound with twine). The step is a tap anywhere, like laying the tinder.
  drawSpool(fv, d) {
    const S = TV.twine.spool;
    const p = fv.at(S.dx, S.dy);
    if (this.textures.exists(FIRE_PIECE.twine)) {
      this.spool = this.add.image(p.x, p.y, FIRE_PIECE.twine).setScale(fv.artS).setDepth(d);
      return;
    }
    const s = fv.s, w = S.w * s, h = S.h * s;
    const g = this.add.graphics();
    g.fillStyle(TWINE_COLOR.shade, 1).fillRect(-w / 2, -h / 2, w, h);
    g.lineStyle(1.5 * s, TWINE_COLOR.light, 1);
    for (let y = -h / 2 + 3 * s; y < h / 2 - s; y += 3.5 * s) g.lineBetween(-w / 2, y, w / 2, y - 2 * s); // the wound turns
    g.fillStyle(GREY.log, 1).fillEllipse(0, -h / 2, w * 1.25, h * 0.32).fillEllipse(0, h / 2, w * 1.25, h * 0.32); // its ends
    g.fillStyle(GREY.logTop, 1).fillEllipse(0, -h / 2, w * 1.05, h * 0.24);
    this.spool = this.add.container(p.x, p.y, [g]).setDepth(d);
  }

  drawHatchet(fv, d) {
    const H = TV.hatchet;
    const s = fv.s;
    const p = fv.at(H.dx, H.dy);
    if (this.textures.exists(FIRE_PIECE.hatchet)) {
      this.hatchet = this.add.image(p.x, p.y, FIRE_PIECE.hatchet).setScale(fv.artS).setDepth(d + 2);
    } else {
      const handle = this.add.rectangle(0, 0, H.w * s, (H.h * s) / 3, GREY.tool);
      const head = this.add.rectangle((-H.w * s) / 2, 0, H.headW * s, H.headH * s, GREY.hatchetHead);
      this.hatchet = this.add.container(p.x, p.y, [handle, head]).setDepth(d + 2);
    }
    this.hatchetRest = { x: p.x, y: p.y, scale: this.hatchet.scale, angle: 0 };
    // While cutting it waits up beside the log's top, ready to chop.
    const c = TV.chop;
    this.hatchetReady = { x: this.ring.x + c.dx * s, y: fv.logTop + c.dy * s };
    this.add.zone(p.x, p.y, H.hit.w * s, H.hit.h * s).setDepth(d + 3)
      .setInteractive({ useHandCursor: true }).on('pointerdown', (ptr) => this.onDown(ptr, 'hatchet'));
    const logH = TV.h * s;
    this.add.zone(this.ring.x, fv.logFoot - logH / 2, Math.max(TV.w * s * 2, 120), logH * 1.3).setDepth(d + 3)
      .setInteractive({ useHandCursor: true }).on('pointerdown', (ptr) => this.onDown(ptr, this.f.step === 'stand' ? null : 'log')); // not before it stands there
  }

  // Putting out: the built fire (as the walking scene shows it), the shovel in the painted dirt, the pail, the
  // stirring stick. The shovel and pail use their cut-outs when they exist, grey shapes otherwise.
  drawPutOut() {
    const d = DEPTH.items;
    const fv = this.fireView = new FireView(this, this.ring, { depth: d + 1, tinderStandIn: !this.art, type: this.type });
    fv.setLook(fireLook({ done: true, extraFuel: this.game_.fireExtraFuel ?? 0, type: this.type }, FIRE), { snap: true });
    const s = fv.s;
    const L = FIRE.putOutLayout;

    // The shovel, standing in the painting's own dirt (the user's call, 2026-12-17): its cut-out if it exists,
    // else a grey stand-in. dp is where the blade goes into the ground; the scoop starts there.
    const dp = fv.at(L.shovel.dx, L.shovel.dy);
    const sh = PV.shovel;
    const a = Phaser.Math.DegToRad(sh.angle);
    if (this.textures.exists(FIRE_PIECE.shovel)) {
      this.shovel = this.add.image(dp.x, dp.y, FIRE_PIECE.shovel).setOrigin(0.5, 1).setScale(fv.artS).setDepth(d);
    } else {
      const g = this.add.graphics();
      const tx = Math.sin(a) * sh.len * s, ty = -Math.cos(a) * sh.len * s;
      g.lineStyle(sh.w * s, GREY.shovel, 1).lineBetween(0, 0, tx, ty);
      g.fillStyle(GREY.shovel, 1).fillRect(-(sh.bladeW * s) / 2, -(sh.bladeH * s) / 2, sh.bladeW * s, sh.bladeH * s);
      this.shovel = this.add.container(dp.x, dp.y, [g]).setDepth(d);
    }
    this.shovelScale = this.shovel.scale;
    this.blade = dp;
    // The tap area sits over the shovel's middle, not its foot. A cut-out's area covers its whole height (it was
    // made bigger on 2026-12-18), at least as wide as the hit setting.
    const cut = this.shovel instanceof Phaser.GameObjects.Image;
    const shovelMid = cut
      ? { x: dp.x, y: dp.y - this.shovel.displayHeight / 2 }
      : { x: dp.x + (Math.sin(a) * sh.len * s) / 2, y: dp.y - (Math.cos(a) * sh.len * s) / 2 };
    const shovelHit = cut
      ? { hit: { w: L.shovel.hit.w, h: Math.max(L.shovel.hit.h, this.shovel.displayHeight / s) } }
      : L.shovel;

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

    // Tap areas, a little bigger than the drawings, above the full-screen zone (so a press on them during a
    // hold step still starts the hold: see putOutDown).
    const hit = (at, cfg, tool) => this.add.zone(at.x, at.y, cfg.hit.w * s, cfg.hit.h * s).setDepth(d + 3)
      .setInteractive({ useHandCursor: true }).on('pointerdown', (ptr) => this.putOutDown(ptr, tool));
    hit(shovelMid, shovelHit, 'dirt');
    hit(pp, L.pail, 'pail');

    // The stirring stick: its tip circles in the ash while you hold (a cut-out stick or a grey one).
    const st = PV.stir;
    // The user's own stirring stick first (2026-12-18), else the kindling stick made longer and thicker.
    const stirKey = [FIRE_PIECE.stirStick, FIRE_PIECE.kindling1, FIRE_PIECE.stick].find((k) => this.textures.exists(k));
    // Much bigger (user, 2026-12-18): about the ring's half-width long, the cut-out stretched to len x w.
    this.stirStick = stirKey
      ? (stirKey === FIRE_PIECE.stirStick
        ? this.add.image(0, 0, stirKey).setScale((st.len * s) / this.textures.getFrame(stirKey).height) // its own shape, sized by length
        : this.add.image(0, 0, stirKey).setDisplaySize(st.w * s, st.len * s))
      : this.add.rectangle(0, 0, st.w * s, st.len * s, ROLE_COLOR.fuel);
    this.stirStick.setOrigin(0.5, 1).setDepth(d + 2).setVisible(false);
    this.stirPhase = 0;

    this.pailHome = { x: pp.x, y: pp.y };
    this.pouring = false;
    this.makeCrumbs();
  }

  // The dirt's crumbs, made once: irregular pieces cut from the painting's own bare dirt (the firelit painting,
  // else the unlit one), or shades of the grey dirt on the greybox. Textures `putout-crumb-<i>`.
  makeCrumbs() {
    const sc = PV.scoop, cr = sc.crumb;
    this.crumbKeys = [];
    const bgKey = this.lit[0]?.texture.key ?? this.art?.bg;
    const src = bgKey && this.textures.exists(bgKey) ? this.textures.get(bgKey).getSourceImage() : null;
    for (let i = 0; i < cr.kinds; i++) {
      const key = `putout-crumb-${src ? bgKey : 'grey'}-${i}`;
      this.crumbKeys.push(key);
      if (this.textures.exists(key)) continue;
      const px = cr.texPx;
      const tex = this.textures.createCanvas(key, px, px);
      const ctx = tex.getContext();
      const outline = crumbOutline(Math.random, cr).map((p) => ({ x: px / 2 + (p.x * px) / 2 * 0.92, y: px / 2 + (p.y * px) / 2 * 0.92 }));
      const path = () => { ctx.beginPath(); outline.forEach((p, j) => (j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); };
      ctx.save();
      path();
      ctx.clip();
      if (src) {
        // A piece of the dirt patch, drawn about 1:1 with the painting (texPx is twice the crumb's drawn size).
        const P = sc.patch, side = px / 2;
        const sx = P.x + Math.random() * Math.max(0, P.w - side), sy = P.y + Math.random() * Math.max(0, P.h - side);
        ctx.drawImage(src, sx, sy, side, side, 0, 0, px, px);
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = `rgba(255,214,170,${sc.lift})`; // a little warm firelight
        ctx.fillRect(0, 0, px, px);
        ctx.globalCompositeOperation = 'source-over';
      } else {
        const c = Phaser.Display.Color.IntegerToColor(GREY.dirt).lighten(Math.random() * 12);
        ctx.fillStyle = c.rgba;
        ctx.fillRect(0, 0, px, px);
      }
      // Shaded toward the lower right, with a darker rim, so each crumb reads as a lump, not a flat chip.
      const shade = ctx.createLinearGradient(0, 0, px, px);
      shade.addColorStop(0.35, 'rgba(10,6,4,0)');
      shade.addColorStop(1, 'rgba(10,6,4,0.5)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, px, px);
      ctx.lineWidth = px * 0.12;
      ctx.strokeStyle = 'rgba(18,12,8,0.55)';
      path();
      ctx.stroke();
      ctx.restore();
      tex.refresh();
    }
  }

  // Show or hide each piece to match the current step; the fire drawing follows fireLook().
  // snap: show the look at once, without the flame growing into it.
  refresh({ snap = false } = {}) {
    const f = this.f;
    this.fireView.setLook(fireLook(f, FIRE), { snap });
    // (Not for the torch: its tinder goes in the log's crack, not on the ash.)
    this.marker?.setVisible(!f.done && stepKind(f.step) === 'tinder' && this.type !== 'torch');
    this.flint.setVisible(stepKind(f.step) === 'spark');
    this.sparkUi.setVisible(stepKind(f.step) === 'spark');
    const breathing = !f.done && stepKind(f.step) === 'breath';
    this.meterUi.setVisible(breathing);
    if (breathing) {
      const m = FIRE.layout.meter;
      this.meterCatch.setSize(m.w, (1 - f.catchAt) * m.h);
    }
    this.feedSticks.forEach((s, i) => s.setVisible(stepKind(f.step) === 'feed' && i < f.fuelTotal - f.fuelAdded));
    this.waitingCabin.forEach((s, i) => s.setVisible(stepKind(f.step) === 'stack' && i < f.stackTaps - f.stacked));
    this.roundDots.forEach((dot, i) => dot.setFillStyle(i < f.roundsDone ? FIRE_UI.meterFill : FIRE_UI.meterBack));
    const standing = !f.done && f.step === 'stand';
    if (this.lyingLog && standing) this.lyingLog.setVisible(true).setAlpha(1);
    else if (this.lyingLog && !this.tweens.isTweening(this.lyingLog)) this.lyingLog.setVisible(false);
    const splitting = !f.done && f.step === 'split';
    // The axe lies by the ring with the log from the start (the user, 2026-12-18), until the split is done.
    this.hatchet?.setVisible(!f.done && (standing || splitting));
    this.spool?.setVisible(!f.done && f.step === 'twine');
    this.safety.setVisible(splitting && f.hatchetOut);
    const own = TYPE_HINTS[this.type] ?? {};
    let key = f.done ? 'done' : f.step;
    if (splitting && f.hatchetOut) key = 'cut';
    else if (breathing && f.roundsDone > 0 && f.roundsDone < f.rounds) key = 'puff';
    this.hint.setText(own[key] ?? HINTS[key] ?? '');
  }

  // Putting out: the hint and the stick for the current step.
  refreshPutOut() {
    const P = this.p;
    let hint = PUT_OUT_HINTS[P.step];
    if (P.done) hint = PUT_OUT_HINTS.cold;
    else if (P.step === 'dirt' && P.warmFelt && P.round > 1) hint = PUT_OUT_HINTS.warm;
    this.hint.setText(hint);
    this.stirStick.setVisible(!P.done && P.step === 'stir' && !this.pouring); // once the pail is back
  }

  // --- input ---------------------------------------------------------------

  // on: 'hatchet' or 'log' when the press was on one of them (the torch's split), else nothing.
  onDown(p, on) {
    if (this.putOut) { this.putOutDown(p, null); return; }
    const f = this.f;
    if (this.finished || f.done) return;
    if (stepKind(f.step) === 'breath') {
      // Remember which finger is breathing: only its release ends the hold.
      if (holdStart(f)) this.holdPointer = p ?? null;
      return;
    }
    const step = f.step;
    const ok = tap(f, FIRE, on);
    if (step === 'spark') {
      this.strikeSparks(ok);
      if (ok) this.caught(); // a miss: the streak sparks just wink out (no round fizzle dots: the user, 2026-12-18)
    }
    if (step === 'stand') this.standFeedback();
    if (step === 'split') this.splitFeedback();
    this.refresh();
    if (f.done) this.finish();
  }

  // The torch's split: the hatchet comes up beside the log, chops with each cut, and goes back after the last;
  // a tap anywhere else swells whichever one to tap.
  splitFeedback() {
    const f = this.f, h = this.hatchet;
    if (!h) return;
    const c = TV.chop;
    if (f.lastEvent === 'nudge') {
      if (f.hatchetOut) return; // the log has no picture of its own to swell: the hint says where to tap
      const base = this.hatchetRest.scale;
      if (!this.tweens.isTweening(h)) {
        this.tweens.add({ targets: h, scale: base * PV.nudge.scale, duration: PV.nudge.ms, yoyo: true, ease: 'Sine.easeInOut', onComplete: () => h.setScale(base) });
      }
    } else if (f.lastEvent === 'hatchet') {
      this.tweens.killTweensOf(h);
      h.setScale(this.hatchetRest.scale);
      this.tweens.add({ targets: h, x: this.hatchetReady.x, y: this.hatchetReady.y, duration: FADE.viewInMs, ease: 'Sine.easeOut' });
    } else if (f.lastEvent === 'cut') {
      // A quick chop down onto the log (the last one shows before the hatchet is put away).
      this.tweens.killTweensOf(h);
      h.setPosition(this.hatchetReady.x, this.hatchetReady.y).setAngle(0);
      this.tweens.add({ targets: h, angle: c.deg, duration: c.ms, yoyo: true, ease: 'Quad.easeIn' });
    }
  }

  onRelease(p) {
    if (this.putOut) { this.putOutRelease(p); return; }
    const f = this.f;
    if (f.done || stepKind(f.step) !== 'breath') return;
    // Ignore other fingers lifting (blur/hidden pass no pointer and always release).
    if (p?.id !== undefined && this.holdPointer && p.id !== this.holdPointer.id) return;
    this.holdPointer = null;
    const ok = holdEnd(f, FIRE);
    if (ok) {
      this.caught(); // a catch, or a puff that isn't enough yet (the log cabin's struggle for air)
      if (f.lastEvent === 'puff') this.fireView.swellSmoke(); // the ember's wisp of smoke swells (no round puffs: playtest)
      this.refresh();
      if (f.done) this.finish(); // the last breath lights the fire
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
    const obj = tool === 'dirt' ? this.shovel : this.pail;
    const base = tool === 'dirt' ? this.shovelScale : this.pailScale;
    if (this.tweens.isTweening(obj)) return;
    this.tweens.add({ targets: obj, scale: base * PV.nudge.scale, duration: PV.nudge.ms, yoyo: true, ease: 'Sine.easeInOut',
      onComplete: () => obj.setScale(base) });
  }

  // A shovelful of dirt from the shovel's blade onto the fire: crumbs of the painting's dirt leave together, spread
  // a little in the air, land across the ash, slide a touch and fade. The fire dies down as the first ones land.
  scoop() {
    const sc = PV.scoop;
    const s = this.fireView.s;
    const R = Phaser.Math.FloatBetween;
    const land = { x: this.ring.x, y: this.fireView.bedY + sc.landDy * s };
    for (let i = 0; i < sc.chunks; i++) {
      const key = this.crumbKeys[i % this.crumbKeys.length];
      const size = R(sc.size[0], sc.size[1]) * s;
      const crumb = this.add.image(this.blade.x + R(-6, 6) * s, this.blade.y + (sc.bladeDy + R(-5, 4)) * s, key)
        .setDisplaySize(size, size).setRotation(R(0, TAU)).setDepth(DEPTH.items + 2);
      // Bigger crumbs land nearer the middle; the small ones scatter wider.
      const share = 1 - ((size / s - sc.size[0]) / (sc.size[1] - sc.size[0])) * 0.5;
      const to = { x: land.x + R(-1, 1) * sc.spreadPx * share * s, y: land.y + R(-1, 1) * sc.spreadY * s };
      const from = { x: crumb.x, y: crumb.y };
      const arcPx = sc.arcPx * (1 + R(-sc.arcJitter, sc.arcJitter)) * s;
      const spin = Phaser.Math.DegToRad(R(-sc.spinDeg, sc.spinDeg));
      const rot0 = crumb.rotation;
      this.tweens.addCounter({
        from: 0, to: 1, duration: sc.ms, delay: R(0, sc.staggerMs), ease: 'Sine.easeIn',
        onUpdate: (tw) => {
          const t = tw.getValue();
          crumb.setPosition(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - arcPx * 4 * t * (1 - t));
          crumb.setRotation(rot0 + spin * t);
        },
        onComplete: () => {
          // A little slide outward where it lands, then gone: nothing is left on the ash.
          const out = Math.sign(to.x - land.x || 1);
          this.tweens.add({ targets: crumb, x: to.x + out * R(0.3, 1) * sc.bouncePx * s, y: to.y + R(-0.5, 0.5) * sc.bouncePx * s,
            alpha: 0, duration: sc.fadeMs, ease: 'Quad.easeOut', onComplete: () => crumb.destroy() });
        },
      });
    }
    this.time.delayedCall(sc.ms * 0.9, () => this.applyHeat());
  }

  // Where the pail's lip is now: its top corner on the fire side, turned with the pail.
  pailLipNow() {
    const L = FIRE.putOutLayout.pail, s = this.fireView.s;
    const cut = this.pail instanceof Phaser.GameObjects.Image;
    const w = cut ? this.pail.displayWidth : L.w * s, h = cut ? this.pail.displayHeight : L.h * s;
    const a = this.pail.rotation, lip = PV.pour.lip, lx = -w / 2 + w * lip.inX, ly = -h / 2 + h * lip.inY;
    return { x: this.pail.x + lx * Math.cos(a) - ly * Math.sin(a), y: this.pail.y + lx * Math.sin(a) + ly * Math.cos(a) };
  }

  // The pail is carried over the fire, tips, and pours a thin wavering stream onto it (droplets slipping off its
  // edges, a splash where it lands, the fire's own steam rising); then it goes back beside the ring.
  pour() {
    const po = PV.pour, st = po.stream;
    const s = this.fireView.s;
    const R = Phaser.Math.FloatBetween;
    const home = this.pailHome;
    const hover = { x: this.ring.x + po.hover.dx * s, y: this.fireView.bedY + po.hover.dy * s };
    const land = { x: this.ring.x + po.land.dx * s, y: this.fireView.bedY + po.land.dy * s };
    this.pouring = true;
    this.tweens.killTweensOf(this.pail);
    this.pail.setScale(this.pailScale);
    const g = this.add.graphics().setDepth(DEPTH.items + 2);
    const drops = []; // { x, y, vx, vy, g, age, life, len, w, alpha }
    let landed = false;
    const spawn = (perSec, dt, make) => {
      const n = Math.floor(perSec * dt) + (Math.random() < (perSec * dt) % 1 ? 1 : 0);
      for (let i = 0; i < n; i++) drops.push(make());
    };

    const pourTween = () => this.tweens.addCounter({
      from: 0, to: 1, duration: po.pourMs,
      onUpdate: (tw) => {
        const t = tw.getValue(), dt = Math.min(0.05, this.game.loop.delta / 1000);
        const from = this.pailLipNow();
        const span = streamSpan(t, st);
        const wave = { wobble: st.wobble * s, waves: st.waves, phase: (this.time.now / 1000) * st.waveHz * TAU };
        g.clear();
        // The body, translucent bluish grey; a lighter core; a thin firelit glint down the side facing the fire.
        const body = streamRibbon(from, land, span, { n: 18, w0: st.w * s, taper: st.taper, ...wave });
        if (body.length) {
          g.fillStyle(GREY.water, st.alpha).fillPoints(body, true);
          const core = streamRibbon(from, land, span, { n: 18, w0: st.w * s * 0.4, taper: st.taper, ...wave });
          g.fillStyle(GREY.water, st.coreAlpha).fillPoints(core, true);
          g.lineStyle(Math.max(1, s * 0.6), FIRE_LIGHT.heart, st.glint).beginPath();
          for (let i = 0; i <= 12; i++) {
            const u = span.tail + ((span.head - span.tail) * i) / 12;
            const p = streamPoint(from, land, u, wave);
            const hw = (st.w * s * (1 - st.taper * u)) / 2;
            const a = streamAngle(from, land, u) + Math.PI / 2;
            const x = p.x + Math.cos(a) * hw * 0.7, y = p.y + Math.sin(a) * hw * 0.7;
            if (i) g.lineTo(x, y); else g.moveTo(x, y);
          }
          g.strokePath();
        }
        // Droplets slip off the stream's edges and fall alongside it.
        if (span.head - span.tail > 0.05) {
          spawn(po.drops.perSec, dt, () => {
            const u = R(span.tail, span.head);
            const p = streamPoint(from, land, u, wave);
            const a = streamAngle(from, land, u);
            const side = Math.random() < 0.5 ? -1 : 1, off = st.w * s * R(0.7, 1.3) * side;
            const speed = Math.hypot(land.x - from.x, land.y - from.y) / ((po.pourMs * st.fall) / 1000);
            return { x: p.x - Math.sin(a) * off, y: p.y + Math.cos(a) * off, vx: Math.cos(a) * speed * 0.5 - Math.sin(a) * side * 12 * s,
              vy: Math.sin(a) * speed * 0.5, g: 900 * s, age: 0, life: po.drops.lifeMs, len: po.drops.len * s, w: po.drops.w * s, alpha: po.drops.alpha };
          });
        }
        // A splash where it lands: droplets kicked up and out (each rises upPx and falls back in its life).
        if (span.head >= 1 && span.tail < 1) {
          if (!landed) { landed = true; this.applyHeat(); }
          spawn(po.splash.perSec, dt, () => {
            const sec = po.splash.lifeMs / 1000, up = po.splash.upPx * s * R(0.5, 1.2);
            return { x: land.x + R(-3, 3) * s, y: land.y, vx: (po.splash.sidePx * s * R(-1, 1)) / sec, vy: (-4 * up) / sec,
              g: (8 * up) / (sec * sec), age: 0, life: po.splash.lifeMs, len: po.splash.len * s, w: po.splash.w * s, alpha: po.splash.alpha };
          });
        }
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.age += dt * 1000;
          if (d.age >= d.life) { drops.splice(i, 1); continue; }
          d.vy += d.g * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          g.fillStyle(GREY.water, d.alpha * (1 - d.age / d.life)).fillPoints(dropOutline(d.x, d.y, Math.atan2(d.vy, d.vx), d.len, d.w), true);
        }
      },
      onComplete: () => {
        g.destroy();
        if (!landed) this.applyHeat();
        // Upright again, then back beside the ring.
        this.tweens.add({ targets: this.pail, angle: 0, duration: po.tiltMs, ease: 'Sine.easeInOut' });
        this.tweens.add({ targets: this.pail, x: home.x, y: home.y, delay: po.tiltMs * 0.5, duration: po.moveMs, ease: 'Sine.easeInOut',
          onComplete: () => { this.pouring = false; if (!this.finished) this.refreshPutOut(); } });
      },
    });

    // Carried over, then tipped: the stream starts as it tips.
    this.tweens.add({ targets: this.pail, x: hover.x, y: hover.y, duration: po.moveMs, ease: 'Sine.easeInOut',
      onComplete: () => {
        this.tweens.add({ targets: this.pail, angle: po.tiltDeg, duration: po.tiltMs, ease: 'Sine.easeInOut' });
        this.time.delayedCall(po.tiltMs * 0.6, pourTween);
      } });
  }

  // The rules moved on by themselves (a hold finished its step): the hold is over, so a fresh press is needed.
  putOutStepChanged(prevStep) {
    const P = this.p;
    this.holdPointer = null;
    this.applyHeat();
    if (P.done) { this.putOutDone(); return; }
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

  // The strike: bright streaks fly off the flint's top, fast, and are gone in a moment (the user, 2026-12-18). On a
  // catch, a few shoot down into the tinder where the ember starts.
  strikeSparks(ok) {
    const k = V.strike, s = this.fireView.s;
    const top = { x: this.flint.x, y: this.flint.y - this.flint.displayHeight * 0.4 };
    const ember = { x: this.ring.x, y: this.fireView.emberY };
    for (let i = 0; i < k.count; i++) {
      const lands = ok && i < k.catchCount;
      const tx = lands ? ember.x + Phaser.Math.FloatBetween(-8, 8) * s : top.x + Phaser.Math.FloatBetween(-1, 1) * k.sidePx * s;
      const ty = lands ? ember.y : top.y - Phaser.Math.FloatBetween(0.3, 1) * k.upPx * s;
      const ang = Math.atan2(ty - top.y, tx - top.x);
      // A thin streak pointing the way it flies, its tail at the flint, shooting out and fading fast.
      const streak = this.add.rectangle(top.x, top.y, k.len * s * Phaser.Math.FloatBetween(0.7, 1.3), k.w * s, i % 3 ? FIRE_LIGHT.heart : 0xfff1c9)
        .setOrigin(0, 0.5).setRotation(ang).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.wonders);
      this.tweens.add({
        targets: streak, x: tx, y: ty, alpha: 0, scaleX: lands ? 0.6 : 1.4,
        duration: k.riseMs * Phaser.Math.FloatBetween(0.7, 1.2), ease: 'Quad.easeOut',
        onComplete: () => streak.destroy(),
      });
    }
  }

  dimmed() { this.fireView.dimmed(); }

  // --- done ----------------------------------------------------------------

  finish() {
    if (this.finished) return;
    this.finished = true;
    const game = this.game_;
    markFireLit(game, this.f.extraFuel, this.type, RULES);
    changed(this);
    if (this.type === 'torch') this.toTea(V.holdLitMs);
    else this.backToClearing(V.holdLitMs);
  }

  // The Swedish torch isn't put out: the tea comes next, if the game has its scene (built separately); otherwise
  // back to the clearing, where the torch burns on.
  toTea(holdMs) {
    if (!this.scene.get('Tea')) { this.backToClearing(holdMs); return; }
    this.time.delayedCall(holdMs, () => {
      const go = () => this.scene.start('Tea', { areaId: this.areaId, fromFire: true });
      if (this.art) { go(); return; }
      this.cameras.main.fadeOut(FADE.sceneMs);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, go);
    });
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
    setFire(fireLevelOf(this.fireView)); // the crackle rises from the catch with the flame, and falls with the heat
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

    if (stepKind(f.step) === 'spark') {
      const b = FIRE.layout.sparkBar;
      const x = b.x + f.sweepPos * b.w;
      this.sparkMarker.x = x;
      this.sparkGlow.x = x;
    }

    if (!f.done && stepKind(f.step) === 'breath') {
      const m = FIRE.layout.meter;
      const h = Math.min(1, f.meter) * m.h;
      this.meterFill.setSize(m.w, h).setPosition(m.x, m.y + m.h - h);
      if (f.mustRelease && !this.wasMustRelease) this.dimmed();
      this.wasMustRelease = f.mustRelease;
      this.fireView.setLook(fireLook(f, FIRE)); // the ember brightens (and later the flame rises) with the breath
    }
  }

  // --- dev ------------------------------------------------------------------

  // Putting out: &step=dirt|water|stir|feel and &round=1|2 start there (the fire already died down that far).
  applyDevPutOutStep(params) {
    const P = this.p;
    const step = params.get('step');
    const round = Number(params.get('round') ?? 1);
    if (PUT_OUT.steps.includes(step)) P.step = step;
    if (round > 1 && round <= PUT_OUT.rounds) { P.round = round; P.warmFelt = true; }
    this.fireView.setHeat(heatOf(P, PUT_OUT), { snap: true });
  }

  applyDevStep(p) {
    const want = p.get('step');
    if (!want) return;
    const f = this.f;
    const stopAt = want === 'done' ? f.steps.length : f.steps.indexOf(want);
    const at = () => (f.done ? f.steps.length : f.steps.indexOf(f.step));
    while (at() < stopAt) {
      if (stepKind(f.step) === 'spark') f.sweepPos = FIRE.spark.target;
      if (stepKind(f.step) === 'breath') { holdStart(f); f.meter = f.catchAt; holdEnd(f, FIRE); continue; }
      const on = { split: f.hatchetOut ? 'log' : 'hatchet', stand: 'log' }[f.step];
      tap(f, FIRE, on);
    }
    // Partway through the split: the hatchet out and some cuts made.
    const cuts = Number(p.get('cuts'));
    if (f.step === 'split' && p.has('cuts')) {
      tap(f, FIRE, 'hatchet');
      for (let i = 0; i < Math.min(cuts, f.cuts - 1); i++) tap(f, FIRE, 'log');
      this.hatchet?.setPosition(this.hatchetReady.x, this.hatchetReady.y);
    }
    // Partway through the log cabin's stacking: &stacked=N logs laid.
    if (f.step === 'stack' && p.has('stacked')) {
      for (let i = 0; i < Math.min(Number(p.get('stacked')), f.stackTaps - 1); i++) tap(f, FIRE);
    }
        // Partway through a breath of several rounds.
    const round = Number(p.get('round'));
    if (stepKind(f.step) === 'breath' && round > 0) f.roundsDone = Math.min(round, f.rounds - 1);
    if (stepKind(want) === 'breath' && p.get('hold')) holdStart(f);
    if (f.done) this.finish();
  }
}
