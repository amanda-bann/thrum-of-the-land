// The opening: a black screen with one small glowing wisp. Tapping it begins the game.
import Phaser from 'phaser';
import { SCREEN, WISP, FADE } from '../config/tuning.js';
import { Wisp } from '../shared/Wisp.js';
import { getGame } from '../shared/gameState.js';

export class OpeningScene extends Phaser.Scene {
  constructor() { super('Opening'); }

  create() {
    this.leaving = false;
    this.cameras.main.setBackgroundColor(0x000000).fadeIn(FADE.openingInMs);
    this.wisp = new Wisp(this, SCREEN.width / 2, SCREEN.height / 2, { radius: WISP.openingRadius, size: WISP.openingScale });
    this.wisp.onTap(() => this.begin());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.wisp?.destroy());
  }

  begin() {
    if (this.leaving) return;
    this.leaving = true;
    const state = getGame(this);
    if (state) state.started = true;
    this.cameras.main.fadeOut(FADE.sceneMs);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (!this.scene.isActive('Hud')) this.scene.launch('Hud');
      this.scene.start('Area1', { showTitle: true });
    });
  }

  update(time, delta) { this.wisp?.update(time, delta); }
}
