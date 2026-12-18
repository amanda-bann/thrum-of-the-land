// The opening: a black screen with one small glowing wisp. The forest edge painting (where the walk starts)
// slowly rises behind it (the user's pick, 2026-12-17). Tapping the wisp begins the game.
// With the painting up, the tap hands straight over to the walk: the opening wisp fades, the painting finishes
// rising, and Area1 fades in only its wisp, exits and title over the same painting (fromOpening). Without the
// painting (it failed to load), the old camera fade through black is kept.
import Phaser from 'phaser';
import { SCREEN, WISP, FADE, HUD_ON, SIGNOFF } from '../config/tuning.js';
import { WISP_COLOR } from '../config/palette.js';
import { WORLD } from '../data/world.js';
import { Wisp } from '../shared/Wisp.js';
import { getGame, STATE_KEY } from '../shared/gameState.js';
import { startAudio, setFire, isMuted } from '../shared/audio.js';

export class OpeningScene extends Phaser.Scene {
  constructor() { super('Opening'); }

  create() {
    this.leaving = false;
    setFire(0); // back at the opening after the ending: no fire
    this.cameras.main.setBackgroundColor(0x000000).fadeIn(FADE.openingInMs);
    const key = WORLD.views[WORLD.startView].art?.key;
    this.art = key && this.textures.exists(key) ? this.add.image(0, 0, key).setOrigin(0).setAlpha(0) : null;
    if (this.art) {
      this.tweens.add({ targets: this.art, alpha: 1, delay: FADE.openingArtDelayMs, duration: FADE.openingArtMs, ease: 'Sine.easeInOut' });
    }
    this.wisp = new Wisp(this, SCREEN.width / 2, SCREEN.height / 2, { radius: WISP.openingRadius, size: WISP.openingScale });
    this.wisp.onTap(() => this.begin());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.wisp?.destroy());
    this.addSignoff();
  }

  // "Chalantify! -we care- / lofi games for the everyday" in the corner, glowing the wisp's blue.
  addSignoff() {
    const S = SIGNOFF, css = `#${WISP_COLOR.toString(16).padStart(6, '0')}`;
    let bottom = S.bottom;
    const lines = [...S.lines].reverse().map((text, i) => {
      const size = S.sizes[S.lines.length - 1 - i];
      const t = this.add.text(S.right, bottom, text, { fontFamily: `'${S.fontFamily}', cursive`, fontSize: `${size}px`, color: css, padding: { x: 8, y: 6 } })
        .setOrigin(1, 1).setShadow(0, 0, css, S.glowBlur, false, true);
      bottom -= t.height - 12 + S.gap;
      return t;
    });
    this.signoff = this.add.container(0, 0, lines).setAlpha(0);
    this.tweens.add({ targets: this.signoff, alpha: S.alpha, delay: S.delayMs, duration: S.inMs, ease: 'Sine.easeInOut' });
  }

  begin() {
    if (this.leaving) return;
    this.leaving = true;
    const state = getGame(this);
    if (state) state.started = true;
    // The first tap is the browser's audio unlock: the chord bed fades in from here. Muting (the M key) is kept in
    // the game state too.
    const game = this.game;
    startAudio({ muted: !!state?.muted, onMuteChange: (m) => { const s = game.registry.get(STATE_KEY); if (s) s.muted = m; } });
    if (state) state.muted = isMuted();
    const go = (data) => {
      if (HUD_ON && !this.scene.isActive('Hud')) this.scene.launch('Hud');
      this.scene.start('Area1', { showTitle: true, ...data });
    };
    if (this.signoff) { this.tweens.killTweensOf(this.signoff); this.tweens.add({ targets: this.signoff, alpha: 0, duration: FADE.openingHandoverMs }); }
    if (this.art) {
      const ms = FADE.openingHandoverMs, ease = 'Sine.easeInOut';
      this.tweens.killTweensOf(this.art);
      this.tweens.add({ targets: this.art, alpha: 1, duration: ms, ease });
      this.tweens.add({ targets: this.wisp, fade: 0, duration: ms, ease, onComplete: () => go({ fromOpening: true }) });
      return;
    }
    this.cameras.main.fadeOut(FADE.sceneMs);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => go({}));
  }

  update(time, delta) { this.wisp?.update(time, delta); }
}
