import Phaser from 'phaser';
import { CONFIG as C } from './config.js';
import * as R from './rules.js';

const L = C.layout;
const K = C.colors;

class CoreLoopScene extends Phaser.Scene {
  constructor() { super('core-loop'); }

  create() {
    this.state = R.createState(C);
    this.layer = this.add.container(0, 0);
    this.time0 = 0;

    // One pointer handler for mouse and touch. A tap acts on the top object
    // under the pointer that carries an action.
    this.input.on('pointerdown', (_p, over) => this.onDown(over));
    this.input.on('pointerup', () => { R.holdEnd(this.state, C); this.render(); });
    this.input.keyboard.on(`keydown-${C.restartKey}`, () => this.scene.restart());

    this.render();
  }

  onDown(over) {
    const s = this.state;
    if (s.mode === 'won' || s.mode === 'lost') { this.scene.restart(); return; }
    if (s.mode === 'fire' && s.fire.step === 'breath') { R.holdStart(s); this.render(); return; }
    const target = over.find((o) => o.getData('action'));
    if (!target) return;
    const action = target.getData('action');
    if (action === 'move') R.move(s, C, target.getData('dir'));
    else if (action === 'gather') R.gather(s, C, target.getData('id'));
    else if (action === 'ring') R.tapRing(s, C);
    this.render();
  }

  update(_t, dtMs) {
    const s = this.state;
    const before = `${s.mode}|${s.message}|${s.fire?.step}`;
    R.tick(s, C, dtMs / 1000);
    if (`${s.mode}|${s.message}|${s.fire?.step}` !== before) this.render();

    this.time0 += dtMs / 1000;
    if (this.wisp) {
      this.wisp.y = this.wispBaseY + Math.sin(this.time0 * Math.PI * 2 * L.wisp.bobPerSec) * L.wisp.bobPixels;
    }
    if (this.sparkMarker && s.fire) {
      this.sparkMarker.x = L.sparkBar.x + s.fire.sweepPos * L.sparkBar.w - L.sparkMarker.w / 2;
    }
    if (this.meterFill && s.fire) {
      const h = Math.min(1, s.fire.meter) * L.meter.h;
      this.meterFill.setSize(L.meter.w, h).setPosition(L.meter.x, L.meter.y + L.meter.h - h);
    }
  }

  // --- drawing helpers ---
  rect(x, y, w, h, color, alpha = 1) {
    const r = this.add.rectangle(x, y, w, h, color, alpha).setOrigin(0);
    this.layer.add(r);
    return r;
  }
  text(x, y, str, size = L.labelFontSize, color = K.text, origin = 0.5) {
    const t = this.add.text(x, y, str, { fontSize: `${size}px`, color }).setOrigin(origin);
    this.layer.add(t);
    return t;
  }
  button(x, y, w, h, color, data, alpha = 1) {
    const r = this.rect(x, y, w, h, color, alpha).setInteractive({ useHandCursor: true });
    for (const [k, v] of Object.entries(data)) r.setData(k, v);
    return r;
  }

  render() {
    this.layer.removeAll(true);
    this.wisp = this.sparkMarker = this.meterFill = null;
    const s = this.state;
    const view = R.currentView(s, C);
    const { width: W, height: H } = C.screen;

    // Scenery
    this.rect(0, 0, W, H, K.background);
    this.rect(0, K.groundTop, W, H - K.groundTop, K.ground);
    for (const x of K.trees) this.rect(x, 0, K.treeW, K.groundTop, K.tree);
    this.text(L.title.x, L.title.y, view.label, L.title.fontSize, K.text, 0);

    // Exits
    if (s.mode === 'explore') {
      for (const [dir, to] of Object.entries(view.exits)) {
        const e = L.exits[dir];
        this.button(e.x, e.y, e.w, e.h, K.exit, { action: 'move', dir }, K.exitAlpha);
        this.text(e.x + e.w / 2, e.y + e.h / 2, `${dir}\n→ ${to}`);
      }
    }

    // Items
    for (const it of R.visibleItems(s, C)) {
      const { w, h } = L.itemSize;
      this.button(it.x - w / 2, it.y - h / 2, w, h, K.roles[it.role],
        { action: 'gather', id: it.id }, it.hidden ? L.hiddenItemAlpha : 1);
      if (!it.hidden) this.text(it.x, it.y + h / 2 + L.labelGap, it.id);
    }

    // Fire ring and steps
    if (s.viewId === C.world.fireView) this.renderFire();

    // Wisp
    if (view.wisp && s.mode === 'explore') {
      const e = L.exits[view.wisp];
      this.wispBaseY = e.y + L.wisp.offsetY;
      this.wisp = this.add.circle(e.x + e.w / 2, this.wispBaseY, L.wisp.radius, K.wisp);
      this.layer.add(this.wisp);
    }

    // HUD: satchel counts
    C.rules.requiredRoles.forEach((role, i) => {
      const x = L.hud.x + i * (L.hud.slot * 2 + L.hud.gap);
      this.rect(x, L.hud.y, L.hud.slot, L.hud.slot, K.roles[role]);
      this.text(x + L.hud.slot + L.hud.gap, L.hud.y + L.hud.slot / 2, `${s.satchel[role]}`, L.labelFontSize, K.text, 0);
    });

    this.text(L.message.x, L.message.y, s.message, L.message.fontSize);

    // End screen
    if (s.mode === 'won' || s.mode === 'lost') {
      this.rect(0, 0, W, H, K.overlay, K.overlayAlpha);
      const won = s.mode === 'won';
      this.text(W / 2, H / 2, won ? 'YOU WIN: the fire is lit' : 'YOU LOSE: the ember went out',
        L.endText.fontSize, won ? K.win : K.lose);
      this.text(W / 2, H / 2 + L.endText.hintGap, `Press ${C.restartKey} (or tap) to restart`, L.endText.hintFontSize);
    }
  }

  renderFire() {
    const s = this.state;
    const ring = L.ring;
    const step = s.fire?.step;
    this.button(ring.x - ring.w / 2, ring.y - ring.h / 2, ring.w, ring.h, K.ring, { action: 'ring' });
    this.text(ring.x, ring.y, s.mode === 'explore' ? 'fire ring\n(tap)' : step ?? '');

    // Missing-item outlines above the ring
    const n = s.missing.length;
    const { w, h } = L.itemSize;
    s.missing.forEach((role, i) => {
      const x = ring.x - (n * w + (n - 1) * L.outlineGap) / 2 + i * (w + L.outlineGap);
      const y = ring.y - ring.h / 2 - L.outlineGap - h;
      const r = this.add.rectangle(x, y, w, h).setOrigin(0).setStrokeStyle(L.outlineStroke, K.outline);
      this.layer.add(r);
      this.text(x + w / 2, y + h / 2, role);
    });

    if (s.mode === 'explore' || !s.fire) return;
    const f = s.fire;

    // Visible progress for placed materials
    if (STEP_INDEX[step] >= 1) this.rect(ring.x - ring.w / 2, ring.y + ring.h * L.tinderBand.top, ring.w, ring.h * L.tinderBand.h, K.roles.tinder);
    if (step !== 'tinder') {
      const placed = step === 'kindling' ? f.kindlingPlaced : C.fire.kindlingTaps;
      const kw = ring.w / C.fire.kindlingTaps;
      for (let i = 0; i < placed; i++) this.rect(ring.x - ring.w / 2 + i * kw, ring.y + ring.h * L.kindlingBand.top, kw - L.kindlingGap, ring.h * L.kindlingBand.h, K.roles.kindling);
    }

    if (step === 'spark') {
      const b = L.sparkBar;
      const win = R.sparkWindow(s, C);
      this.rect(b.x, b.y, b.w, b.h, K.sparkBar);
      this.rect(b.x + (C.fire.spark.target - win / 2) * b.w, b.y, win * b.w, b.h, K.sparkZone);
      this.sparkMarker = this.rect(b.x, b.y, L.sparkMarker.w, b.h, K.sparkMarker);
      this.text(b.x + b.w / 2, b.y + b.h + L.hintGap, 'tap anywhere on the ring when the spark is in the green');
    }
    if (step === 'breath') {
      const m = L.meter;
      this.rect(m.x, m.y, m.w, m.h, K.meterBack);
      const catchH = (1 - C.fire.breath.catchAt) * m.h;
      this.rect(m.x, m.y, m.w, catchH, K.meterCatch, 0.5);
      this.meterFill = this.rect(m.x, m.y + m.h, m.w, 0, K.meterFill);
      this.text(m.x + m.w / 2, m.y + m.h + L.hintGap, `overblows ${f.overblows}/${C.fire.breath.maxOverblows}`);
    }
    if (step === 'feed' || s.mode === 'won') {
      const g = L.fireGlow;
      const gh = g.h + f.fuelAdded * g.growPerFuel;
      this.rect(ring.x - g.w / 2, ring.y - ring.h / 2 - gh, g.w, gh, K.fire);
    }
  }
}

const STEP_INDEX = Object.fromEntries(R.STEPS.map((st, i) => [st, i]));

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: C.screen.width,
  height: C.screen.height,
  backgroundColor: '#000000',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: CoreLoopScene,
});
