// Dev-only sandbox for the wisp and the four wonders. Not part of the production build.
// Open http://localhost:5173/dev/wisp.html?demo=NAME (with `npm run dev`).
//
// demo = tour (default, cycles every demo) | idle | drift | point | pulse | hover | opening
//      | stag | starMark | starMarkTraced | fireflies | wispPause
// Extra params (for headless capture):
//   at=MS    simulate MS of game time in fixed 60fps steps, then freeze on that frame
//            (headless Chrome's virtual time doesn't drive requestAnimationFrame, so capture needs this)
//   auto=MS  starMark: auto-trace after MS; wispPause: auto-release after MS
//
// Taps: tap empty space and the wisp drifts there; tap the wisp and it points toward the right-hand exit.
import Phaser from 'phaser';
import { SCREEN, DEPTH, LAYOUT, WISP } from '../src/config/tuning.js';
import { GREY } from '../src/config/palette.js';
import { Wisp } from '../src/shared/Wisp.js';
import { createWonder } from '../src/shared/Wonders.js';

const params = new URLSearchParams(location.search);
const DEMOS = ['idle', 'drift', 'point', 'pulse', 'hover', 'opening', 'stag', 'starMark', 'starMarkTraced', 'fireflies', 'wispPause'];
const TOUR_MS = 7000;

const WONDER_DATA = {
  stag: { id: 'w-stag', type: 'stag', x: 900, y: 440 },
  starMark: { id: 'w-star', type: 'starMark', constellation: 'antler', x: 300, y: 260, size: 90 },
  starMarkTraced: { id: 'w-star2', type: 'starMark', constellation: 'ember', x: 300, y: 260, size: 90 },
  fireflies: { id: 'w-ff', type: 'fireflies', constellation: 'antler', x: 800, y: 300 },
  wispPause: { id: 'w-pause', type: 'wispPause', points: [[820, 330], [1000, 230], [900, 160]] },
};

class SandboxScene extends Phaser.Scene {
  constructor() { super('Sandbox'); }

  create() {
    this.input.topOnly = true;
    const demo = params.get('demo') || 'tour';
    this.drawBackdrop();
    this.info = this.add.text(12, 692, '', { fontSize: '14px', color: GREY.dimText }).setDepth(DEPTH.top);
    this.stats = this.add.text(12, 10, '', { fontSize: '14px', color: GREY.dimText }).setDepth(DEPTH.top);
    this.log = [];

    // Tap empty space: drift there.
    this.input.on('pointerdown', (p, over) => {
      if (over.length === 0 && this.wisp && !this.locked) this.wisp.driftTo(p.x, p.y);
    });

    if (demo === 'tour') {
      let i = 0;
      const next = () => { this.startDemo(DEMOS[i % DEMOS.length]); i++; };
      next();
      this.time.addEvent({ delay: TOUR_MS, loop: true, callback: next });
    } else {
      this.startDemo(demo);
    }
    if (params.has('at')) setTimeout(() => warp(this.game, Number(params.get('at'))), 0);
  }

  drawBackdrop() {
    this.backdrop = this.add.container(0, 0);
    const sky = this.add.rectangle(0, 0, SCREEN.width, SCREEN.height, GREY.sky).setOrigin(0);
    const ground = this.add.rectangle(0, LAYOUT.horizonY, SCREEN.width, SCREEN.height - LAYOUT.horizonY, GREY.ground).setOrigin(0);
    this.backdrop.add([sky, ground]);
    for (const [x, w, c, base] of [[120, 40, GREY.far, 440], [1040, 50, GREY.far, 440], [270, 140, GREY.mid, 520], [1120, 120, GREY.near, 720]]) {
      this.backdrop.add(this.add.rectangle(x, 0, w, base, c).setOrigin(0));
    }
    const ex = LAYOUT.exits.right;
    this.exitBox = this.add.rectangle(ex.x, ex.y, ex.w, ex.h, GREY.exit, LAYOUT.exitAlpha).setOrigin(0).setDepth(DEPTH.exits);
    this.item = this.add.rectangle(480, 600, LAYOUT.itemSize.w, LAYOUT.itemSize.h, 0x9fb4c8, LAYOUT.hiddenItemAlpha).setDepth(DEPTH.items);
    this.backdrop.setDepth(DEPTH.sky);
  }

  startDemo(demo) {
    this.clearDemo();
    this.demo = demo;
    this.locked = false;
    const opening = demo === 'opening';
    this.backdrop.setVisible(!opening);
    this.exitBox.setVisible(!opening);
    this.item.setVisible(!opening);
    this.wisp = new Wisp(this, WISP.restX, WISP.restY, opening ? { radius: WISP.openingRadius, size: WISP.openingScale } : {});
    const ex = LAYOUT.exits.right;
    this.wisp.onTap(() => this.wisp.pointToward(ex.x + ex.w / 2, ex.y + ex.h / 2));
    const auto = Number(params.get('auto') ?? 800);

    if (demo === 'drift') {
      const pts = [[300, 200], [1000, 300], [640, 560], [200, 450]];
      let i = 0;
      const loop = async () => {
        while (this.demo === 'drift' && this.wisp) {
          const w = this.wisp;
          await w.driftTo(pts[i % pts.length][0], pts[i % pts.length][1]);
          if (w !== this.wisp) return;
          i++;
        }
      };
      loop();
    } else if (demo === 'point') {
      this.wisp.pointToward(ex.x + ex.w / 2, ex.y + ex.h / 2);
      this.timers.push(this.time.addEvent({ delay: 4000, loop: true, callback: () => this.wisp.pointToward(ex.x + ex.w / 2, ex.y + ex.h / 2) }));
    } else if (demo === 'pulse') {
      this.wisp.pulse();
      this.timers.push(this.time.addEvent({ delay: 1500, loop: true, callback: () => this.wisp.pulse() }));
    } else if (demo === 'hover') {
      this.wisp.hoverNear(this.item.x, this.item.y);
      this.timers.push(this.time.delayedCall(4500, () => this.wisp.clearHover()));
    } else if (WONDER_DATA[demo]) {
      const data = WONDER_DATA[demo];
      const ctx = {
        wisp: this.wisp,
        seen: false,
        traced: demo === 'starMarkTraced',
        markSeen: () => this.note(`markSeen(${data.id})`),
        markTraced: () => this.note(`markTraced(${data.id})`),
        lockNavigation: (v) => { this.locked = v; this.note(`lockNavigation(${v})`); },
      };
      this.wonder = createWonder(this, data, ctx);
      if (demo === 'starMark' && params.has('auto')) {
        // Simulate a tap on the dots for headless capture.
        this.timers.push(this.time.delayedCall(auto, () => {
          const zone = this.children.list.find((o) => o.type === 'Zone' && o.depth === DEPTH.wonders);
          zone?.emit('pointerdown');
        }));
      }
      if (demo === 'wispPause' && params.has('auto')) {
        this.timers.push(this.time.delayedCall(auto, () => {
          const zone = this.children.list.find((o) => o.type === 'Zone' && o.depth === DEPTH.wisp + 1);
          zone?.emit('pointerdown');
        }));
      }
    }
  }

  clearDemo() {
    for (const t of this.timers ?? []) t.remove(false);
    this.timers = [];
    this.wonder?.destroy();
    this.wonder = null;
    this.wisp?.destroy();
    this.wisp = null;
    this.log = [];
  }

  note(msg) {
    this.log.push(msg);
    console.log('[sandbox]', msg);
  }

  update(time, delta) {
    this.wisp?.update(time, delta);
    this.wonder?.update(time, delta);
    this.info.setText(`demo: ${this.demo}   ${this.locked ? '[navigation locked]   ' : ''}${this.log.join('  ')}`);
    this.stats.setText(`objects in scene: ${this.children.list.length}   fps: ${Math.round(this.game.loop.actualFps)}   t: ${(time / 1000).toFixed(1)}s   wisp: ${this.wisp ? `${Math.round(this.wisp.x)},${Math.round(this.wisp.y)}` : "-"}`);
  }
}

// Run the game for `ms` of simulated time, synchronously, then stop the loop (frozen frame for screenshots).
// Date.now is faked during the run because Phaser's tweens read it. Microtasks are flushed between frames.
async function warp(game, ms) {
  game.loop.sleep();
  const realNow = Date.now;
  let fake = realNow();
  Date.now = () => fake;
  const dt = 1000 / 60;
  let t = game.loop.now;
  for (let e = 0; e < ms; e += dt) {
    t += dt;
    fake += dt;
    game.step(t, dt);
    for (let k = 0; k < 8; k++) await null; // let promise chains (driftTo etc.) run between frames
  }
  Date.now = realNow;
  console.log('[sandbox] warped', ms);
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: SCREEN.width,
  height: SCREEN.height,
  backgroundColor: '#000000',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 2 },
  scene: [SandboxScene],
});
