import Phaser from 'phaser';
import { SCREEN } from './config/tuning.js';
import { BootScene } from './scenes/BootScene.js';
import { OpeningScene } from './scenes/OpeningScene.js';
import { Area1Scene, Area2Scene, Area3Scene, Area4Scene } from './scenes/AreaScene.js';
import { HudScene } from './scenes/HudScene.js';
import { FireScene } from './scenes/FireScene.js';
import { ShelterStubScene, TrackingStubScene, StarSongStubScene } from './scenes/StubScenes.js';
import { EndingScene } from './scenes/EndingScene.js';
import { TeaScene } from './scenes/TeaScene.js';
import { StarsScene } from './scenes/StarsScene.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: SCREEN.width,
  height: SCREEN.height,
  backgroundColor: '#000000',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 2 },
  scene: [
    BootScene, OpeningScene,
    Area1Scene, Area2Scene, Area3Scene, Area4Scene,
    FireScene, ShelterStubScene, TrackingStubScene, StarSongStubScene,
    TeaScene, StarsScene, EndingScene, HudScene,
  ],
});

// Exposed for manual testing in the browser console only.
window.__game = game;
