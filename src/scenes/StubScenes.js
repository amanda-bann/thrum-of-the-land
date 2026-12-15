// One-tap stand-ins for the area 2 and 3 mini-games and the star song (SPEC.md "Greybox scope").
// Each shows a grey stand-in and one labelled target; a tap completes it.
import Phaser from 'phaser';
import { FADE, SCREEN, LAYOUT, STUB, ENDING, DEPTH } from '../config/tuning.js';
import { GREY, AREA_TINT, ROLE_COLOR, STAR_COLOR } from '../config/palette.js';
import { learnSkill, finishStarSong } from '../core/state.js';
import { getGame, changed } from '../shared/gameState.js';

// A grey stag silhouette with its feet at (x, y). Shared with the ending.
// Returns { root, head } so callers can tilt the head (head.setAngle).
export function drawStag(scene, x, y, { scale = 1, color = GREY.near, alpha = 1, headTiltDeg = 0 } = {}) {
  const S = ENDING.stagShape;
  const root = scene.add.container(x, y).setScale(scale).setAlpha(alpha);
  for (const lx of S.legXs) root.add(scene.add.rectangle(lx, -S.legH / 2, S.legW, S.legH, color));
  root.add(scene.add.ellipse(S.body.x, S.body.y, S.body.w, S.body.h, color));
  root.add(scene.add.rectangle(S.neck.x, S.neck.y, S.neck.w, S.neck.h, color).setAngle(S.neck.angle));
  const head = scene.add.container(S.head.x, S.head.y);
  head.add(scene.add.ellipse(S.head.w / 2 - S.head.h / 2, 0, S.head.w, S.head.h, color));
  const g = scene.add.graphics().lineStyle(S.antlerWidth, color, 1);
  for (const [[x1, y1], [x2, y2]] of S.antlers) g.lineBetween(x1, y1, x2, y2);
  head.add(g);
  head.setAngle(headTiltDeg);
  root.add(head);
  return { root, head };
}

class StubScene extends Phaser.Scene {
  // opts: { key, area, label, onDone(game), next }
  constructor(opts) {
    super(opts.key);
    this.opts = opts;
  }

  create() {
    const { width: W, height: H } = SCREEN;
    this.busy = false;
    this.add.rectangle(0, 0, W, H, AREA_TINT[this.opts.area]).setOrigin(0).setDepth(DEPTH.sky);
    this.add.rectangle(0, LAYOUT.horizonY, W, H - LAYOUT.horizonY, GREY.ground).setOrigin(0).setDepth(DEPTH.sky);
    this.drawStandIn();

    const T = STUB.target;
    const { w, h } = STUB.targetSize;
    const target = this.add.rectangle(T.x, T.y, w, h, GREY.clearing, T.alpha)
      .setStrokeStyle(T.stroke, GREY.outline).setDepth(DEPTH.items)
      .setInteractive({ useHandCursor: true });
    this.add.text(T.x, T.y, this.opts.label, { fontSize: `${STUB.labelFontSize}px`, color: GREY.text })
      .setOrigin(0.5).setDepth(DEPTH.items);
    this.tweens.add({ targets: target, scale: T.pulseScale, duration: T.pulseMs, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    target.on('pointerdown', () => this.complete());

    this.cameras.main.fadeIn(FADE.sceneMs);
  }

  drawStandIn() {}

  complete() {
    if (this.busy) return;
    this.busy = true;
    this.opts.onDone(getGame(this));
    changed(this);
    this.time.delayedCall(STUB.doneHoldMs, () => {
      this.cameras.main.fadeOut(FADE.sceneMs);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(this.opts.next));
    });
  }
}

export class ShelterStubScene extends StubScene {
  constructor() {
    super({ key: 'ShelterStub', area: 2, label: 'build the shelter (tap)', next: 'Area2', onDone: (g) => learnSkill(g, 'shelter') });
  }

  drawStandIn() {
    const s = STUB.shelter;
    // A lean-to: a triangle of branch colour, open at the front.
    this.add.triangle(s.x, s.y, 0, s.h, s.w / 2, 0, s.w, s.h, ROLE_COLOR.branch).setDepth(DEPTH.mid);
    this.add.triangle(s.x, s.y + s.h / 4, 0, s.h / 2, s.w / 4, 0, s.w / 2, s.h / 2, GREY.sky).setDepth(DEPTH.mid);
  }
}

export class TrackingStubScene extends StubScene {
  constructor() {
    super({ key: 'TrackingStub', area: 3, label: 'follow the tracks (tap)', next: 'Area3', onDone: (g) => learnSkill(g, 'footprint') });
  }

  drawStandIn() {
    const t = STUB.tracks;
    for (let i = 0; i < t.count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      this.add.ellipse(t.startX + i * t.stepX, t.startY + i * t.stepY + side * t.sway, t.w, t.h, GREY.mid).setDepth(DEPTH.mid);
    }
  }
}

export class StarSongStubScene extends StubScene {
  constructor() {
    super({ key: 'StarSongStub', area: 4, label: 'the stars (tap)', next: 'Ending', onDone: (g) => finishStarSong(g) });
  }

  drawStandIn() {
    const s = STUB.starSong;
    const rnd = new Phaser.Math.RandomDataGenerator([ENDING.starSeed]);
    for (let i = 0; i < s.starCount; i++) {
      this.add.circle(rnd.between(0, SCREEN.width), rnd.between(s.starTop, s.starBottom), s.starRadius, STAR_COLOR).setDepth(DEPTH.far);
    }
    drawStag(this, s.stagX, s.stagY, { scale: s.stagScale, headTiltDeg: s.headTiltDeg }).root.setDepth(DEPTH.mid);
  }
}
