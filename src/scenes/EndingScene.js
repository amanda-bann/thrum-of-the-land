// The ending (SPEC.md "Structure and goal"): wordless. Beneath the stag, the curiosities you found
// are laid out in a row. Then a glow takes over the screen, with a vibration and a gentle shake,
// and the view drifts upward into the stars. After it settles, a tap starts again from 'Boot'.
import Phaser from 'phaser';
import { ENDING, SCREEN, LAYOUT, DEPTH, FADE } from '../config/tuning.js';
import { GREY, AREA_TINT, ROLE_COLOR, STAR_COLOR } from '../config/palette.js';
import { satchelContents } from '../core/state.js';
import { WORLD } from '../data/world.js';
import { CONSTELLATIONS } from '../data/constellations.js';
import { getGame } from '../shared/gameState.js';
import { drawStag } from './StubScenes.js';

export class EndingScene extends Phaser.Scene {
  constructor() { super('Ending'); }

  create() {
    this.scene.stop('Hud');
    this.canRestart = false;
    const { width: W, height: H } = SCREEN;
    const top = -ENDING.riseDistance;

    // Sky (tall enough for the rise), ground, stars, the stag, then what you found.
    this.add.rectangle(0, top, W, H - top, AREA_TINT[4]).setOrigin(0).setDepth(DEPTH.sky);
    this.drawStars(top);
    this.add.rectangle(0, LAYOUT.horizonY, W, H - LAYOUT.horizonY, GREY.ground).setOrigin(0).setDepth(DEPTH.sky);
    const s = ENDING.stag;
    drawStag(this, s.x, s.y, { scale: s.scale, alpha: s.alpha }).root.setDepth(DEPTH.mid);
    this.drawCuriosities();

    // The glow sits above everything and doesn't scroll.
    this.glow = this.add.rectangle(0, 0, W, H, STAR_COLOR).setOrigin(0).setScrollFactor(0)
      .setDepth(DEPTH.top).setAlpha(0);

    this.input.on('pointerdown', () => this.restart());
    this.cameras.main.fadeIn(ENDING.appearMs);
    this.time.delayedCall(ENDING.appearMs + ENDING.lookMs, () => this.glowAndRise());
  }

  drawStars(top) {
    const rnd = new Phaser.Math.RandomDataGenerator([ENDING.starSeed]);
    const { starRadius: r, starAlpha: a } = ENDING;
    for (let i = 0; i < ENDING.starCount; i++) {
      const star = this.add.circle(rnd.between(0, SCREEN.width), rnd.between(top, 0), rnd.realInRange(r.min, r.max), STAR_COLOR)
        .setAlpha(rnd.realInRange(a.min, a.max)).setDepth(DEPTH.far);
      this.tweens.add({
        targets: star, alpha: a.min, duration: ENDING.twinkleMs, delay: rnd.between(0, ENDING.twinkleMs),
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });
    }
    // The three constellations from the star marks and the star song.
    const c = ENDING.constellation;
    const g = this.add.graphics().setDepth(DEPTH.far);
    for (const spot of ENDING.constellationSpots) {
      const shape = CONSTELLATIONS[spot.id];
      if (!shape) continue;
      const pts = shape.points.map(([px, py]) => [spot.x + px * c.size, spot.y + py * c.size]);
      g.lineStyle(c.lineWidth, STAR_COLOR, c.lineAlpha);
      for (const [i, j] of shape.lines) g.lineBetween(pts[i][0], pts[i][1], pts[j][0], pts[j][1]);
      g.fillStyle(STAR_COLOR, 1);
      for (const [px, py] of pts) g.fillCircle(px, py, c.dotRadius);
    }
  }

  drawCuriosities() {
    const game = getGame(this);
    const found = game ? satchelContents(game, WORLD).filter((it) => it && it.role === 'curiosity') : [];
    const { curiositySize: size, curiositySpacing: gap, maxPerRow } = ENDING;
    found.forEach((it, i) => {
      const row = Math.floor(i / maxPerRow);
      const inRow = Math.min(maxPerRow, found.length - row * maxPerRow);
      const col = i % maxPerRow;
      const x = SCREEN.width / 2 + (col - (inRow - 1) / 2) * gap;
      const y = ENDING.curiosityRowY + row * ENDING.rowGap;
      const shape = this.add.rectangle(x, y, size.w, size.h, ROLE_COLOR.curiosity).setDepth(DEPTH.items).setAlpha(0);
      const label = this.add.text(x, y + size.h / 2 + ENDING.curiosityLabelGap, it.name ?? it.id,
        { fontSize: `${ENDING.curiosityLabelFontSize}px`, color: GREY.dimText, align: 'center', wordWrap: { width: ENDING.curiosityLabelWrap } }).setOrigin(0.5, 0).setDepth(DEPTH.items).setAlpha(0);
      this.tweens.add({ targets: [shape, label], alpha: 1, duration: FADE.sceneMs, delay: ENDING.appearMs + i * ENDING.curiosityStaggerMs });
    });
  }

  glowAndRise() {
    this.tweens.add({
      targets: this.glow, alpha: ENDING.glowAlpha, duration: ENDING.glowMs, ease: 'Sine.easeIn',
      onComplete: () => this.rise(),
    });
    navigator.vibrate?.(ENDING.vibrateMs);
    this.cameras.main.shake(ENDING.shakeMs, ENDING.shakeIntensity);
  }

  rise() {
    const cam = this.cameras.main;
    this.tweens.add({ targets: this.glow, alpha: 0, delay: ENDING.glowHoldMs, duration: ENDING.glowFadeMs, ease: 'Sine.easeOut' });
    this.tweens.add({
      targets: cam, scrollY: -ENDING.riseDistance, delay: ENDING.glowHoldMs, duration: ENDING.riseMs, ease: 'Sine.easeInOut',
      onComplete: () => this.time.delayedCall(ENDING.settleMs, () => { this.canRestart = true; }),
    });
  }

  restart() {
    if (!this.canRestart) return;
    this.canRestart = false;
    for (const s of this.scene.manager.getScenes(true)) {
      if (s !== this) this.scene.stop(s.scene.key);
    }
    this.scene.start('Boot');
  }
}
