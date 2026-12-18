// The HUD: three skill marks, the satchel ("nature table") and the mute toggle.
// Launched once by Opening (or Boot's dev shortcuts) and runs above every scene.
import Phaser from 'phaser';
import { LAYOUT, SCREEN, DEPTH } from '../config/tuning.js';
import { GREY, ROLE_COLOR } from '../config/palette.js';
import { WORLD } from '../data/world.js';
import { satchelContents, toggleMuted } from '../core/state.js';
import { getGame, changed, STATE_CHANGED } from '../shared/gameState.js';
import { itemArt, fitScale } from '../shared/viewArt.js';

const SKILLS = ['flame', 'shelter', 'footprint'];
const SLOT = { satchel: 3, mute: 4 };

// Centre of HUD slot i (0-2 skills, 3 satchel, 4 mute).
export function hudSlotCentre(i) {
  const { x, y, size } = LAYOUT.hud;
  return { x: x + i * LAYOUT.hudSlotPitch + size / 2, y: y + size / 2 };
}
export const satchelIconCentre = () => hudSlotCentre(SLOT.satchel);

export class HudScene extends Phaser.Scene {
  constructor() { super('Hud'); }

  create() {
    this.bar = null;
    this.table = null;
    const redraw = () => this.redraw();
    this.game.events.on(STATE_CHANGED, redraw);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off(STATE_CHANGED, redraw));
    this.sound.mute = !!getGame(this)?.muted;
    this.redraw();
  }

  redraw() {
    const state = getGame(this);
    if (!state) return;
    this.bar?.destroy();
    this.bar = this.add.container(0, 0).setDepth(DEPTH.hud);
    SKILLS.forEach((s, i) => this.slot(i, s, state.skills[s] ? GREY.hudOn : GREY.hudOff));
    this.tappable(this.slot(SLOT.satchel, 'satchel', GREY.hudOff))
      .on('pointerdown', () => this.openTable());
    this.tappable(this.slot(SLOT.mute, state.muted ? 'muted' : 'sound', GREY.hudOff))
     .on('pointerdown', () => this.toggleMute());
    if (this.table) this.openTable(); // keep the open table in step with the state
  }

  // A finger-sized hit area around a small square (LAYOUT.hud.hitPad on every side).
  tappable(sq) {
    const { size, hitPad: p } = LAYOUT.hud;
    return sq.setInteractive({
      hitArea: new Phaser.Geom.Rectangle(-p, -p, size + 2 * p, size + 2 * p),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      useHandCursor: true,
    });
  }

  // One square with a small label under it (labels are greybox placeholders).
  slot(i, label, color) {
    const { size } = LAYOUT.hud;
    const c = hudSlotCentre(i);
    const sq = this.add.rectangle(c.x, c.y, size, size, color).setStrokeStyle(1, GREY.exit);
    const txt = this.add.text(c.x, c.y + size / 2 + LAYOUT.hud.labelGap, label, {
      fontSize: `${LAYOUT.hudLabelFontSize}px`, color: GREY.dimText,
    }).setOrigin(0.5, 0);
    this.bar.add([sq, txt]);
    return sq;
  }

  toggleMute() {
    const state = getGame(this);
    this.sound.mute = toggleMuted(state);
    changed(this);
  }

  // The nature table: everything gathered, view-only. A tap anywhere closes it.
  openTable() {
    this.table?.destroy();
    const { width: W, height: H } = SCREEN;
    const t = this.add.container(0, 0).setDepth(DEPTH.overlay);
    this.table = t;
    // Full-screen and interactive: with globalTopOnly it blocks taps to the scenes below.
    t.add(this.add.rectangle(0, 0, W, H, GREY.overlay, GREY.overlayAlpha).setOrigin(0)
      .setInteractive().on('pointerdown', () => this.closeTable()));

    const s = LAYOUT.satchel;
    const sw = LAYOUT.satchelSwatch;
    const items = satchelContents(getGame(this), WORLD).filter(Boolean);
    const cols = Math.min(s.cols, Math.max(1, items.length));
    const left = (W - (cols * s.cell + (cols - 1) * s.gap)) / 2;
    items.forEach((it, i) => {
      const x = left + (i % s.cols) * (s.cell + s.gap) + s.cell / 2;
      const y = s.top + Math.floor(i / s.cols) * (s.cell + s.gap) + s.cell / 2;
      // The item's cut-out, fitted to LAYOUT.satchelArtBox with its bottom level with the swatch's, or the swatch.
      const key = itemArt(it, (k) => this.textures.exists(k));
      if (key) {
        const ab = LAYOUT.satchelArtBox;
        const img = this.add.image(x, y - sw.dy + sw.h / 2, key).setOrigin(0.5, 1);
        t.add(img.setScale(fitScale(img.width, img.height, ab)));
      } else {
        t.add(this.add.rectangle(x, y - sw.dy, sw.w, sw.h, ROLE_COLOR[it.role] ?? GREY.mid));
      }
      t.add(this.add.text(x, y - sw.dy + sw.h / 2 + sw.labelGap, it.name, {
        fontSize: `${LAYOUT.satchelLabelFontSize}px`, color: GREY.text,
        align: 'center', wordWrap: { width: s.cell },
      }).setOrigin(0.5, 0));
    });
  }

  closeTable() {
    this.table?.destroy();
    this.table = null;
  }
}
