// One scene class for all four areas: draws the current view from data and
// handles walking between views, gathering, the wisp, wonders and the clearing.
import Phaser from 'phaser';
import { SCREEN, LAYOUT, FADE, RULES, WISP, DEPTH, WALK, HUD_ON, GAME_TITLE, PACK_TITLE } from '../config/tuning.js';
import { setFire } from '../shared/audio.js';
import { fireLevelOf } from '../core/audioRules.js';
import { walkKind, walkCamera, arriveCamera } from '../core/walkMotion.js';
import { TITLE_COLOR } from '../config/palette.js';
import { WORLD } from '../data/world.js';
import {
  viewOf, areaOf, exitsOf, lockedExit, move, visibleItems, gather,
  missingFireRoles, markWonder, guide, flintHint, fireStateOf, nextFire,
} from '../core/state.js';
import { getGame, changed } from '../shared/gameState.js';
import { Wisp } from '../shared/Wisp.js';
import { createWonder } from '../shared/Wonders.js';
import { renderView, drawMissingOutlines, exitCentre, clearingCentre } from '../shared/ViewRenderer.js';
import { satchelIconCentre } from './HudScene.js';
import { fireKeepOut } from '../core/keepOut.js';
import { clearingRect, wispRest } from '../shared/viewArt.js';

const FADE_OUT = Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE;
const FADE_IN = Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE;
// The device asks for less motion: walking uses the plain fade.
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

class AreaScene extends Phaser.Scene {
  constructor(n) {
    super(`Area${n}`);
    this.areaId = n;
  }

  create(data = {}) {
    this.state = getGame(this);
    this.view = null; // { root, itemNodes }
    this.outlines = null;
    this.wonder = null;
    this.title = null;
    this.fading = false;
    this.navLocked = false;

    // A dev shortcut can start an area scene on a view of another area: use this area's start.
    if (viewOf(this.state, WORLD).area !== this.areaId) this.state.viewId = WORLD.areas[this.areaId].startView;

    this.wisp = new Wisp(this, WISP.restX, WISP.restY);
    this.wisp.onTap(() => this.onWispTap());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());

    this.drawView();
    // Phaser reuses the last start data when a scene is restarted without any,
    // so consume the flag: the title shows once, not on every return from a mini-game.
    if (data.showTitle) { data.showTitle = false; this.showTitle(); }
    // Back from building the fire on the painted clearing: the painting never left, so only the wisp
    // and the clearing's chrome fade back in (no camera fade). Consumed like showTitle.
    // The same from the opening, when the forest edge painting has already risen there (fromOpening).
    // Walked forward into this area: arrive a little zoomed in and settle (consumed the same way).
    const fromFire = data.fromFire, fromOpening = data.fromOpening, arrive = data.arrive;
    data.fromFire = false;
    data.fromOpening = false;
    data.arrive = null;
    if ((fromFire || fromOpening) && this.view.art) this.fadeChrome(1, FADE.viewInMs);
    else if (arrive === 'forward') this.arriveIn(true, FADE.sceneMs);
    else this.fadeIn(FADE.sceneMs);
  }

  update(time, delta) {
    this.wisp?.update(time, delta);
    this.wonder?.update(time, delta);
    this.view?.fireView?.update(time, delta);
    setFire(fireLevelOf(this.view?.fireView)); // the clearing's burning fire crackles; elsewhere silent
  }

  // --- Drawing -------------------------------------------------------------

  drawView() {
    this.clearView();
    const s = this.state;
    const view = viewOf(s, WORLD);
    const area = areaOf(s, WORLD);
    this.view = renderView(this, {
      view,
      areaId: this.areaId,
      exits: exitsOf(s, WORLD),
      locked: lockedExit(s, WORLD),
      items: visibleItems(s, WORLD),
      clearingDone: this.clearingDone(area),
      fire: this.areaId === 1 ? this.ringFire() : 'none',
      fireType: s.fireType,
      fireExtraFuel: s.fireExtraFuel,
      onItem: (it, nodes) => this.onItemTap(it, nodes),
      onExit: (dir) => this.onExitTap(dir),
      onClearing: () => this.onClearingTap(),
    });

    this.wisp.clearHover();
    // While the fire burns, the wisp waits beside it, out of the flames (playtest 2026-12-17).
    // Otherwise it waits at the painting's own spot, if it has one (wispRest).
    const rest = this.fireAvoid() ? { x: WISP.fire.restX, y: WISP.fire.restY } : wispRest(view);
    this.wisp.setPosition(rest.x, rest.y);
    const flint = flintHint(s, WORLD, RULES);
    if (flint) this.wisp.hoverNear(flint.x, flint.y);

    if (view.wonder) this.startWonder(view.wonder);
  }

  clearView() {
    this.wonder?.destroy();
    this.wonder = null;
    this.navLocked = false;
    this.outlines?.destroy();
    this.outlines = null;
    this.view?.fireView?.destroy();
    this.view?.root.destroy();
    this.view = null;
  }

  startWonder(w) {
    const s = this.state;
    this.wonder = createWonder(this, w, {
      wisp: this.wisp,
      seen: s.wonders.seen.includes(w.id),
      traced: s.wonders.traced.includes(w.id),
      markSeen: () => { markWonder(s, w.id, 'seen'); changed(this); },
      markTraced: () => { markWonder(s, w.id, 'traced'); changed(this); },
      lockNavigation: (on) => { this.navLocked = !!on; },
    });
  }

  showTitle() {
    const t = LAYOUT.title;
    // The title, and beneath it the pack's name (the jam game is the Campfire Pack: the user, 2026-12-18).
    const line = (text, y, size, spacing) => this.add.text(SCREEN.width / 2, y, text, {
      fontSize: `${size}px`, fontFamily: `'${t.fontFamily}', sans-serif`, color: TITLE_COLOR,
    }).setLetterSpacing(spacing).setShadow(0, 0, TITLE_COLOR, t.glowBlur, false, true).setOrigin(0.5);
    const s = t.subtitle;
    this.title = this.add.container(0, 0, [
      line(GAME_TITLE, t.y, t.fontSize, t.letterSpacing),
      line(PACK_TITLE, t.y + s.dy, s.fontSize, s.letterSpacing).setAlpha(s.alpha),
    ]).setAlpha(0).setDepth(DEPTH.wonders);
    this.tweens.add({ targets: this.title, alpha: t.alpha, duration: t.inMs });
    this.time.delayedCall(FADE.openingTitleHoldMs, () => this.fadeTitle());
  }

  fadeTitle() {
    const title = this.title;
    if (!title) return;
    this.title = null;
    this.tweens.killTweensOf(title);
    this.tweens.add({
      targets: title, alpha: 0, duration: FADE.openingTitleFadeMs,
      onComplete: () => title.destroy(),
    });
  }

  skillDone(area) {
    return area.skill ? !!this.state.skills[area.skill] : !!this.state.starSongDone;
  }

  // Area 1's clearing is done once all three fires are built (RULES.fireOrder); the other clearings once their
  // skill is learned.
  clearingDone(area) {
    return area.id === 1 ? !nextFire(this.state, RULES) : this.skillDone(area);
  }

  // The ring as the walking scene draws it: a put-out fire with another still to build is a cold ring, ready.
  ringFire() {
    const fire = fireStateOf(this.state);
    return fire === 'out' && nextFire(this.state, RULES) ? 'none' : fire;
  }

  // --- Input ---------------------------------------------------------------

  onItemTap(item, { shape, extras = [] }) {
    if (this.fading) return;
    if (!gather(this.state, WORLD, item.id)) return;
    shape.disableInteractive();
    for (const e of extras) { if (e.scene) this.tweens.add({ targets: e, alpha: 0, duration: 200, onComplete: () => e.destroy() }); }
    if (item.role === 'flint') this.wisp.clearHover();
    // To the satchel icon, or (no top bar) a soft lift where it lay as it fades.
    const to = HUD_ON ? satchelIconCentre() : { x: shape.x, y: shape.y - LAYOUT.itemLiftPx };
    this.tweens.add({
      targets: shape, x: to.x, y: to.y, scale: shape.scale * (HUD_ON ? LAYOUT.itemFlyScale : 1.15), alpha: 0, // a cut-out is already scaled
      duration: LAYOUT.itemFlyMs, ease: 'Sine.easeIn',
      onComplete: () => { if (shape.scene) shape.destroy(); },
    });
    changed(this);
  }

  onExitTap(dir) {
    if (this.fading || this.navLocked) return;
    const to = exitsOf(this.state, WORLD)[dir];
    if (!to) return;
    this.fading = true;
    this.fadeTitle();
    this.wisp.clearHover();
    const c = exitCentre(WORLD.views[this.state.viewId], dir);
    this.wisp.driftTo(c.x, c.y);
    const nextArea = WORLD.views[to].area;
    const otherArea = nextArea !== this.areaId;
    const kind = walkKind(dir);
    const walks = !reducedMotion() && ((kind === 'forward' && WALK.zoom > 0) || (kind === 'side' && WALK.slide > 0));
    const arrive = () => {
      move(this.state, WORLD, dir);
      changed(this);
      const forward = walks && kind === 'forward';
      this.walkTween?.remove(); // the walk and its fade end together: never let a last step land after the reset
      this.walkTween = null;
      if (otherArea) { this.scene.start(`Area${nextArea}`, forward ? { arrive: 'forward' } : {}); return; }
      this.cameras.main.setZoom(1).setScroll(0, 0);
      this.drawView();
      this.arriveIn(forward);
    };
    if (walks) this.walkOut(dir, c, arrive);
    else this.fadeOut(otherArea ? FADE.sceneMs : FADE.viewOutMs, arrive);
  }

  // Walk toward an exit (walkMotion.js): forward eases the camera in toward its spot, left/right slide a little,
  // and the screen fades to dark over the last part. Input stays locked until the next view has arrived.
  walkOut(dir, focus, then) {
    this.fading = true;
    this.input.enabled = false;
    const cam = this.cameras.main;
    const ms = walkKind(dir) === 'forward' ? WALK.ms : WALK.sideMs;
    const fadeMs = ms * WALK.fadeShare;
    const p = { t: 0 };
    this.walkTween = this.tweens.add({
      targets: p, t: 1, duration: ms, ease: 'Sine.easeIn',
      onUpdate: () => {
        const v = walkCamera(dir, p.t, focus, SCREEN);
        cam.setZoom(v.zoom).setScroll(v.scrollX, v.scrollY);
      },
    });
    this.time.delayedCall(ms - fadeMs, () => this.fadeOut(fadeMs, then));
  }

  // The next view fades up. After a forward walk it starts a little zoomed in and settles to rest as it does.
  arriveIn(forward, ms = WALK.arriveMs) {
    if (!forward || WALK.arriveZoom <= 0 || reducedMotion()) {
      this.fadeIn(forward ? ms : FADE.viewInMs);
      return;
    }
    const cam = this.cameras.main;
    const p = { t: 0 };
    const apply = () => { const v = arriveCamera(p.t); cam.setZoom(v.zoom).setScroll(v.scrollX, v.scrollY); };
    apply();
    this.tweens.add({ targets: p, t: 1, duration: ms, ease: 'Sine.easeOut', onUpdate: apply, onComplete: () => cam.setZoom(1).setScroll(0, 0) });
    this.fadeIn(ms);
  }

  onWispTap() {
    if (this.fading) return;
    const g = guide(this.state, WORLD, RULES);
    this.pointWisp(g);
  }

  pointWisp(g) {
    let p = null;
    if (g?.dir) p = exitCentre(WORLD.views[this.state.viewId], g.dir);
    else if (g?.item) p = { x: g.item.x, y: g.item.y };
    else if (g?.clearing || g?.putOut || g?.tea) p = clearingCentre(WORLD.views[this.state.viewId]); // the ring: build, put out, or the tea
    if (p) this.wisp.pointToward(p.x, p.y, { avoid: this.fireAvoid() });
    else this.wisp.pulse?.(); // "gentle pulse in place" (optional on the Wisp)
  }

  // The burning fire's flames, plus a margin, for the wisp to keep out of; null when no fire burns here.
  fireAvoid() {
    const view = viewOf(this.state, WORLD);
    if (this.areaId !== 1 || !view.clearing || fireStateOf(this.state) !== 'burning') return null;
    return fireKeepOut(clearingRect(view), WISP.fire);
  }

  onClearingTap() {
    if (this.fading) return;
    const s = this.state;
    const area = areaOf(s, WORLD);
    // Area 1's burning fire: tap it to put it out (the only way on). The Swedish torch isn't put out: tap it for
    // the tea, if the game has that scene. A put-out ring offers the next fire; once all three are built it isn't
    // tappable.
    const burning = area.id === 1 && fireStateOf(s) === 'burning';
    if (burning && s.fireType === 'torch') { this.toTea(); return; }
    const putOut = burning;
    if (this.clearingDone(area) && !putOut) return;
    if (area.id === 1 && !putOut) {
      const missing = missingFireRoles(s, RULES);
      if (missing.length) {
        this.outlines?.destroy();
        this.outlines = drawMissingOutlines(this, missing);
        this.pointWisp(guide(s, WORLD, RULES));
        return;
      }
    }
    this.fading = true;
    const type = area.id === 1 ? (putOut ? s.fireType : nextFire(s, RULES)) : undefined;
    const start = () => this.scene.start(area.miniGame, { areaId: area.id, mode: putOut ? 'putOut' : 'build', type });
    // The fire scene draws the same painting at the same place, so on painted art only the wisp, exits
    // and ring hint fade out, and the fire starts with no camera fade: it reads as staying in the clearing.
    if (this.view.art && area.miniGame === 'Fire') this.fadeChrome(0, FADE.viewOutMs, start);
    else this.fadeOut(FADE.sceneMs, start);
  }

  // The tea by the Swedish torch (TeaScene, built separately): nothing to do here until the game has it.
  toTea() {
    if (!this.scene.get('Tea')) { this.wisp.pulse?.(); return; }
    this.fading = true;
    const start = () => this.scene.start('Tea', { areaId: this.areaId });
    if (this.view.art) this.fadeChrome(0, FADE.viewOutMs, start);
    else this.fadeOut(FADE.sceneMs, start);
  }

  // --- Fades (input is locked while one runs) ------------------------------

  fadeOut(ms, then) {
    this.fading = true;
    this.input.enabled = false;
    const cam = this.cameras.main;
    cam.once(FADE_OUT, () => then());
    cam.fadeOut(ms);
  }

  fadeIn(ms) {
    this.fading = true;
    this.input.enabled = false;
    const cam = this.cameras.main;
    cam.once(FADE_IN, () => { this.fading = false; this.input.enabled = true; });
    cam.fadeIn(ms);
  }

  // Fade the wisp, the exits, the ring hint and any missing-item outlines to `to` (0 or 1), leaving the
  // painting as it is. Input is locked while it runs, as with the camera fades.
  fadeChrome(to, ms, then) {
    this.fading = true;
    this.input.enabled = false;
    const layers = [...(this.view?.chrome ?? []), ...(this.outlines ? [this.outlines] : [])];
    for (const l of layers) l.setAlpha(1 - to);
    this.wisp.setFade(1 - to);
    const ease = 'Sine.easeInOut';
    if (layers.length) this.tweens.add({ targets: layers, alpha: to, duration: ms, ease });
    this.tweens.add({
      targets: this.wisp, fade: to, duration: ms, ease,
      onComplete: () => {
        if (then) { then(); return; }
        this.fading = false;
        this.input.enabled = true;
      },
    });
  }

  cleanup() {
    this.clearView();
    this.wisp?.destroy();
    this.wisp = null;
  }
}

export class Area1Scene extends AreaScene { constructor() { super(1); } }
export class Area2Scene extends AreaScene { constructor() { super(2); } }
export class Area3Scene extends AreaScene { constructor() { super(3); } }
export class Area4Scene extends AreaScene { constructor() { super(4); } }
