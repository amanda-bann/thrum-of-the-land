// The jam game's ending (design docs/superpowers/specs/2026-12-18-jam-fires-tea-design.md, "5. The ending"):
// after the tea, the view drifts up from the firelit clearing into the night sky as it really looks from near the
// Canadian border in the Rockies on an autumn evening (SKY in tuning.js; src/core/sky.js; stars from the Yale Bright
// Star Catalogue, src/data/brightStars.js). Cygnus is high, its Northern Cross drawn faintly, and once the stars have
// settled a soft swan drawing fades in round it (src/data/swan.js), so it reads as a swan, not a cross.
// The fire's warm glow stays at the bottom edge. No words. After it settles, a tap starts again from Boot.
// EndingScene (the stag) is the post-jam ending and is left as it is.
// A few trumpeter swans fly over once, a little after the swan appears (SKY.migration; src/core/migration.js for the
// path, src/shared/migrant.js for the stand-in silhouette).
// Dev only (npm run dev): ?start=Stars, and &settled=1 jumps to the finished sky (headless screenshots); with it,
// &flyNow=1 starts the swans' flight at once, and &flyAt=<0..1> holds them at that point along it.
import Phaser from 'phaser';
import { SKY, SCREEN, DEPTH, GLOW_TEXTURE, TEA, SIGNOFF } from '../config/tuning.js';
import { STAR_COLOR, FIRE_COLOR, NIGHT_GRADE, GREY, WISP_COLOR } from '../config/palette.js';
import { makeProjection, filterStars, starLook, galacticToEquatorial, swanPoints } from '../core/sky.js';
import { migrationPath, makeFlock, flockAt } from '../core/migration.js';
import { drawMigrant } from '../shared/migrant.js';
import { BRIGHT_STARS, NAMED_STARS } from '../data/brightStars.js';
import { SWAN } from '../data/swan.js';
import { TEX_GLOW, ensureGlowTexture } from '../shared/glowTexture.js';
import { drawTorch, Crane, makeKettle } from '../shared/teaPieces.js';
import { drawClearing } from './TeaScene.js';
import { addSignoff, addClosing } from '../shared/signoff.js';
import { addHeldMug } from '../shared/heldMug.js';
import { setFire } from '../shared/audio.js';
import { fireLevelOf, starsFireLevel } from '../core/audioRules.js';

const TAU = Math.PI * 2;
const TEX_DOT = 'sky-star-dot';
const TEX_FIRE_GLOW = 'sky-fire-glow';
// A closing line, if the user wants one ("ready for the next adventure" is the idea; the wording is theirs). null: none.
export const STARS_LINE = null;

export class StarsScene extends Phaser.Scene {
  constructor() { super('Stars'); }

  create() {
    this.scene.stop('Hud');
    this.canRestart = false;
    this.rise = 0; // 0 at the clearing .. 1 in the sky
    const { width: W, height: H } = SCREEN;
    const top = -SKY.riseDistance;
    ensureGlowTexture(this);
    this.makeTextures();

    // Below: the clearing as the tea left it (the torch burning, the hook swung back, the kettle set down by the cup).
    const { ring, painted } = drawClearing(this);
    this.torch = drawTorch(this, ring, DEPTH.items, { painted });
    new Crane(this, DEPTH.items + 3).setAngle(TEA.hook.backDeg);
    const kettle = makeKettle(this, DEPTH.items + 4);
    const k = kettle.besideCup();
    kettle.root.setPosition(k.x, k.y);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.torch.destroy());

    // Above: the night sky, fading down into the top of the painting.
    const night = NIGHT_GRADE.stops[0][1];
    this.add.rectangle(0, top - H, W, H * 2, night).setOrigin(0).setDepth(DEPTH.sky);
    const fade = this.add.graphics().setDepth(DEPTH.sky + 0.5); // over the painting, under the Milky Way and stars
    fade.fillGradientStyle(night, night, night, night, 1, 1, 0, 0).fillRect(0, 0, W, H * 0.4);

    this.drawMilkyWay(top);
    this.drawStars(top);
    this.drawSwan();

    // The fire's glow along the bottom edge, staying with the view as it rises.
    this.fireGlow = this.add.image(0, H, TEX_FIRE_GLOW).setOrigin(0, 1).setScrollFactor(0).setDepth(DEPTH.overlay)
      .setTint(FIRE_COLOR).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);

    // The mug still held at the bottom of the view, steaming (src/shared/heldMug.js), just above the fire's glow.
    addHeldMug(this, { depth: DEPTH.overlay + 1 });

    if (STARS_LINE) {
      this.line = this.add.text(W / 2, H - 40, STARS_LINE, { fontSize: '18px', color: GREY.dimText })
        .setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.top).setAlpha(0);
    }

    this.input.on('pointerdown', () => this.restart());
    this.top = top;
    this.flight = null; // the swans' flight, once started (it only ever happens once)
    const params = import.meta.env.DEV ? new URLSearchParams(location.search) : new URLSearchParams();
    this.flyNow = params.has('flyNow');
    this.flyAt = params.has('flyAt') ? Phaser.Math.Clamp(Number(params.get('flyAt')), 0, 1) : null;
    if (params.get('settled')) this.settleNow();
    else this.time.delayedCall(SKY.holdMs, () => this.startRise());
  }

  makeTextures() {
    if (!this.textures.exists(TEX_DOT)) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xffffff, 0.35).fillCircle(8, 8, 8);
      g.fillStyle(0xffffff, 1).fillCircle(8, 8, 5.5);
      g.generateTexture(TEX_DOT, 16, 16);
      g.destroy();
    }
    if (!this.textures.exists(TEX_FIRE_GLOW)) {
      const { width: W } = SCREEN, h = SKY.fireGlow.h;
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      // A row at a time (generateTexture draws with canvas, which has no gradient fills): clear at the top, easing
      // in to solid at the foot, so there's no visible top edge.
      for (let y = 0; y < h; y++) g.fillStyle(0xffffff, Math.pow(y / h, 2.2)).fillRect(0, y, W, 1);
      g.generateTexture(TEX_FIRE_GLOW, W, h);
      g.destroy();
    }
  }

  // --- the sky ----------------------------------------------------------------

  projector(top) {
    const p = makeProjection(SKY.observer, SKY.centre, SKY.screen);
    return (ra, dec) => { const q = p(ra, dec); return q && { x: q.x, y: q.y + top }; };
  }

  onSky(q, top) { return q && q.x > -20 && q.x < SCREEN.width + 20 && q.y > top - 20 && q.y < top + SCREEN.height + 20; }

  drawMilkyWay(top) {
    const mw = SKY.milkyWay, project = this.projector(top);
    const rnd = new Phaser.Math.RandomDataGenerator(['milky-way']);
    for (let i = 0; i < mw.blobs; i++) {
      const l = rnd.realInRange(mw.lFrom, mw.lTo);
      const b = rnd.normal() * mw.width * 0.5;
      const { ra, dec } = galacticToEquatorial(l, b);
      const q = project(ra, dec);
      if (!this.onSky(q, top)) continue;
      this.add.image(q.x, q.y, TEX_GLOW).setTint(STAR_COLOR).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.sky + 1)
        .setScale(rnd.realInRange(mw.scale[0], mw.scale[1])).setAlpha(mw.alpha * rnd.realInRange(0.4, 1));
    }
  }

  drawStars(top) {
    const project = this.projector(top);
    const stars = filterStars(BRIGHT_STARS, { magLimit: SKY.magLimit, centre: SKY.centre, radiusDeg: 90 });
    const rnd = new Phaser.Math.RandomDataGenerator(['twinkle']);
    const tw = SKY.twinkle;
    this.stars = [];
    this.at = {};
    const named = new Map(Object.entries(NAMED_STARS).map(([n, hr]) => [hr, n]));
    for (const [hr, ra, dec, mag] of stars) {
      const q = project(ra, dec);
      if (named.has(hr) && q) this.at[named.get(hr)] = q;
      if (!this.onSky(q, top)) continue;
      const look = starLook(mag, SKY.magLimit, SKY.star);
      const img = this.add.image(q.x, q.y, TEX_DOT).setTint(STAR_COLOR).setDepth(DEPTH.far)
        .setScale(look.radius / 5.5).setAlpha(look.alpha);
      if (mag < SKY.glowBelowMag) {
        this.add.image(q.x, q.y, TEX_GLOW).setTint(STAR_COLOR).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.far)
          .setScale(SKY.glowScale * (SKY.glowBelowMag - mag + 1) * (64 / GLOW_TEXTURE.r)).setAlpha(SKY.glowAlpha);
      }
      this.stars.push({ img, alpha: look.alpha, period: rnd.realInRange(tw.minSec, tw.maxSec), phase: rnd.realInRange(0, TAU) });
    }
  }

  // The Northern Cross faintly, and the swan drawn round it, both hidden until the stars settle.
  drawSwan() {
    const smooth = (pts) => new Phaser.Curves.Spline(pts.map((p) => new Phaser.Math.Vector2(p.x, p.y))).getPoints(pts.length * 12);
    this.crossLines = this.add.graphics().setDepth(DEPTH.far - 1).setAlpha(0);
    const c = SKY.cross;
    this.crossLines.lineStyle(c.width, STAR_COLOR, c.alpha);
    for (const [a, b] of SWAN.cross) {
      const p = this.at[a], q = this.at[b];
      if (p && q) this.crossLines.lineBetween(p.x, p.y, q.x, q.y);
    }
    // The swan glows a little, in the wisp's blue (the user's pick, 2026-12-18): wide faint passes under a fine line.
    this.swan = this.add.graphics().setDepth(DEPTH.far - 1).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
    const s = SKY.swan;
    const curves = SWAN.strokes.map((stroke) => {
      const pts = swanPoints(stroke.points, this.at, SWAN.frame);
      if (stroke.closed) pts.push(pts[0]);
      return stroke.sharp ? pts : smooth(pts);
    });
    for (const [k, a] of [...s.glow, [1, s.alpha]]) {
      this.swan.lineStyle(s.width * k, WISP_COLOR, a);
      for (const c of curves) this.swan.strokePoints(c, false);
    }
  }

  // --- the rise -----------------------------------------------------------------

  startRise() {
    this.tweens.add({
      targets: this, rise: 1, duration: SKY.riseMs, ease: 'Sine.easeInOut',
      onComplete: () => this.time.delayedCall(SKY.swanDelayMs, () => this.showSwan()),
    });
  }

  showSwan() {
    this.tweens.add({ targets: this.crossLines, alpha: 1, duration: SKY.swanFadeMs, ease: 'Sine.easeInOut' });
    this.tweens.add({
      targets: [this.swan, this.line].filter(Boolean), alpha: 1, delay: SKY.swanFadeMs / 2, duration: SKY.swanFadeMs, ease: 'Sine.easeInOut',
      onComplete: () => {
        this.time.delayedCall(SKY.settleMs, () => { this.canRestart = true; });
        this.time.delayedCall(SKY.migration.delayMs, () => this.startFlight());
      },
    });
  }

  settleNow() {
    this.rise = 1;
    this.crossLines.setAlpha(1);
    this.swan.setAlpha(1);
    this.line?.setAlpha(1);
    this.canRestart = true;
    if (this.flyNow || this.flyAt !== null) this.startFlight();
    else this.time.delayedCall(SKY.migration.delayMs, () => this.startFlight());
  }

  // --- the swans flying over -------------------------------------------------------

  startFlight() {
    if (this.flight) return;
    const m = SKY.migration;
    const [, ra, dec] = BRIGHT_STARS.find((s) => s[0] === NAMED_STARS[m.over]);
    this.flight = {
      path: migrationPath(SKY, { ra, dec }),
      flock: makeFlock(m.count),
      swans: Array.from({ length: m.count }, (_, i) => drawMigrant(this, i, m, DEPTH.far + 1)),
      start: null, // set on the first frame
    };
  }

  updateFlight(time) {
    const f = this.flight;
    if (!f?.swans) return;
    const m = SKY.migration;
    f.start ??= time;
    const progress = this.flyAt ?? (time - f.start) / m.crossMs;
    if (progress > 1) {
      for (const s of f.swans) s.destroy();
      f.swans = null; // flown: never again
      if (!this.signoff) {
        this.signoff = addSignoff(this, { stay: true, delayMs: SIGNOFF.endDelayMs, depth: DEPTH.overlay + 2 }); // the sign-off, to close
        this.closing = addClosing(this, { delayMs: SIGNOFF.endDelayMs, depth: DEPTH.overlay + 2 }); // and the thank-you, with it
      }
      return;
    }
    flockAt(f.path, m, progress, f.flock);
    for (let i = 0; i < f.swans.length; i++) {
      const p = f.flock[i];
      f.swans[i].update(time / 1000, p.x, p.y + this.top, p.heading);
    }
  }

  update(time, delta) {
    this.torch.fireView.update(time, delta);
    setFire(starsFireLevel(fireLevelOf(this.torch.fireView), this.rise)); // quieter as the view rises, never silent
    this.cameras.main.scrollY = -SKY.riseDistance * this.rise;
    const sec = time / 1000, tw = SKY.twinkle;
    for (const s of this.stars) s.img.setAlpha(s.alpha * (1 - tw.amount * (0.5 + 0.5 * Math.sin(TAU * sec / s.period + s.phase))));
    const fg = SKY.fireGlow;
    const flicker = 1 + fg.flicker * Math.sin(TAU * sec / fg.flickerSec) * Math.sin(TAU * sec / (fg.flickerSec * 2.7));
    this.fireGlow.setAlpha(fg.alpha * this.rise * flicker);
    this.updateFlight(time);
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
