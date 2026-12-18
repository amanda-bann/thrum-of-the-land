// The tea's pieces, drawn in code, shared by the tea scene and the stars ending (which starts from the same clearing):
//   drawTorch(scene, ring, depth, { painted }) -> { fireView, top, destroy() }   the Swedish torch, burning
//   new Crane(scene, depth)        the black wire crane: post, swinging arm, hook. crane.setAngle(deg); crane.hookPoint()
//   makeKettle(scene, depth)       the kettle (cut-out `kettle` if loaded, else drawn in enamel), plain water inside;
//                                  kettle.standAt(x, y) and kettle.besideCup() give where to put its root
//   makeCup(scene, depth)          the enamel cup with the tea bag in it (its tag swaying over the rim: cup.update(time)),
//                                  water that fills it (cup.setFill(0..1)) and steeps to tea (cup.setSteep(0..1))
//   new Steam(scene, depth, cfg?, { fixed }?)  soft puffs rising from a point: steam.update(dt, x, y, amount);
//                                  cfg defaults to TEA.steam; fixed: true keeps them on screen as the camera moves
// The held mug at the end is in src/shared/heldMug.js.
// Settings: TEA in src/config/tuning.js.
import Phaser from 'phaser';
import { TEA, FIRE, DEPTH, GLOW_TEXTURE } from '../config/tuning.js';
import { GREY, FIRE_LIGHT, MINT_TAG, MINT_LEAF, MINT_TEA, KETTLE_WATER, MUG_LOOKS } from '../config/palette.js';
import { cupSurface } from '../core/teaRules.js';
import { FireView } from './FireView.js';
import { fireLook } from '../core/fireLook.js';
import { TEX_GLOW, ensureGlowTexture } from './glowTexture.js';

const TAU = Math.PI * 2;

// The Swedish torch, burning: the same FireView the fire scene uses (type 'torch'), so the log, its cuts and the
// flames look the same here as where it was built. Returns its top (for the hook) and a destroy().
export function drawTorch(scene, ring, depth = DEPTH.items, { painted = true } = {}) {
  const fireView = new FireView(scene, ring, { depth, type: 'torch', tinderStandIn: !painted });
  fireView.setLook(fireLook({ done: true, type: 'torch' }, FIRE), { snap: true });
  return { fireView, top: { x: ring.x, y: fireView.logTop }, destroy() { fireView.destroy(); } };
}

// The black wire crane: an upright post beside the ring, an arm from its top that swings round the post, and a hook
// hanging from the arm's end. The angle is round the post: 0 points right (over the fire), 90 toward the viewer.
export class Crane {
  constructor(scene, depth) {
    this.g = scene.add.graphics().setDepth(depth);
    this.angle = TEA.hook.restDeg;
    this.draw();
  }

  armEnd() {
    const h = TEA.hook, a = Phaser.Math.DegToRad(this.angle);
    return { x: h.post.x + Math.cos(a) * h.armLen, y: h.post.topY + Math.sin(a) * h.depthDrop };
  }

  // Where the kettle's handle hangs: the bottom of the hook.
  hookPoint() { const e = this.armEnd(); return { x: e.x, y: e.y + TEA.hook.drop }; }

  setAngle(deg) { this.angle = deg; this.draw(); return this; }

  draw() {
    const h = TEA.hook, p = h.post, g = this.g;
    const e = this.armEnd(), k = this.hookPoint();
    const curl = 9;
    g.clear();
    // The wire in black, then a thin firelit glint along it so it reads against the night painting.
    for (const [w, color, alpha, off] of [[h.wire, GREY.overlay, 1, 0], [1, FIRE_LIGHT.heart, h.highlight, 1]]) {
      g.lineStyle(w, color, alpha);
      g.lineBetween(p.x + off, p.footY, p.x + off, p.topY);
      g.lineBetween(p.x, p.topY + off, e.x, e.y + off);
      g.lineBetween(e.x + off, e.y, e.x + off, k.y - curl);
      g.beginPath();
      g.arc(k.x + curl + off, k.y - curl, curl, Math.PI, Math.PI * 0.25, true); // the hook's curl, open to the right
      g.strokePath();
    }
  }

  destroy() { this.g.destroy(); }
}

// The kettle, hung from (0, 0) at the top of its handle: the user's cut-out (`kettle`) if it's loaded, else a grey
// stand-in. Plain water inside: the tea bag waits in the cup instead (it would burn over the fire: user, 2026-12-18).
// kettle.spout() gives the spout's tip in the container's space, for the steam and the pour.
export function makeKettle(scene, depth) {
  const k = TEA.kettle;
  const c = scene.add.container(0, 0).setDepth(depth);
  const bodyTop = 26, w = k.w, h = k.h;
  let spout = { x: w / 2 + 26, y: bodyTop + 14 };
  let height = bodyTop + h; // from the handle's top to the foot
  if (scene.textures.exists('kettle')) {
    const img = scene.add.image(0, 0, 'kettle').setOrigin(0.5, 0);
    img.setScale(k.artW / img.width);
    c.add(img);
    spout = { x: k.artW / 2, y: img.displayHeight * 0.3 };
    height = img.displayHeight;
  } else {
    const g = scene.add.graphics();
    drawEnamelKettle(g, w, h, bodyTop, spout);
    c.add(g);
  }
  return {
    root: c,
    spout: () => spout,
    // Where the root goes for the kettle to stand on the ground with its foot at (x, y).
    standAt: (x, y) => ({ x, y: y - height }),
    // Set down beside the cup once the tea is poured (the tea scene's end, and where the stars ending finds it).
    besideCup: () => ({ x: TEA.cup.x - TEA.kettle.w * 1.3, y: TEA.cup.y - height }),
    destroy() { c.destroy(); },
  };
}

// The kettle drawn in code, gouache-like (the user, 2026-12-18): a camp kettle in the same speckled blue enamel as the
// mug, flat shapes with a few brushy light and dark streaks, soot darkening the bottom, firelight on the side that faces
// the fire, a domed lid with a knob, a wire bail and a spout. (0, 0) is the bail's top centre; bodyTop is the shoulder.
function drawEnamelKettle(g, w, h, bodyTop, spout) {
  const E = MUG_LOOKS.blue;
  const top = bodyTop, foot = bodyTop + h;
  // The body: narrow shoulders sloping out to a wide, rounded bottom.
  const body = [];
  const prof = [[0, 0.34], [0.12, 0.4], [0.3, 0.46], [0.55, 0.5], [0.8, 0.5], [0.93, 0.47], [1, 0.42]];
  for (const [v, r] of prof) body.push({ x: r * w, y: top + v * h });
  for (const [v, r] of [...prof].reverse()) body.push({ x: -r * w, y: top + v * h });
  // The spout first (behind the body's edge): from low on the right, curving up and out.
  g.fillStyle(E.side, 1).fillPoints([{ x: w * 0.4, y: top + h * 0.42 }, { x: w * 0.47, y: top + h * 0.72 },
    { x: spout.x + 3, y: spout.y + 5 }, { x: spout.x, y: spout.y - 3 }], true);
  g.fillStyle(E.rim, 1).fillCircle(spout.x + 1, spout.y + 1, 3);
  g.fillStyle(E.side, 1).fillPoints(body, true);
  // Brush streaks along the curve: a few lighter, a few darker, soft-edged by low alpha (the gouache look).
  const streak = (x0, y0, x1, y1, x2, y2, width, color, alpha) => {
    const c = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(x0, y0), new Phaser.Math.Vector2(x1, y1), new Phaser.Math.Vector2(x2, y2));
    g.lineStyle(width, color, alpha).strokePoints(c.getPoints(12), false);
  };
  const light = 0x3d5f86, dark = 0x0d1726;
  streak(-w * 0.28, top + h * 0.1, -w * 0.36, top + h * 0.5, -w * 0.3, top + h * 0.88, 7, light, 0.35);
  streak(-w * 0.12, top + h * 0.08, -w * 0.16, top + h * 0.45, -w * 0.1, top + h * 0.86, 5, light, 0.22);
  streak(w * 0.08, top + h * 0.12, w * 0.12, top + h * 0.5, w * 0.06, top + h * 0.9, 6, dark, 0.3);
  streak(w * 0.3, top + h * 0.1, w * 0.4, top + h * 0.5, w * 0.34, top + h * 0.9, 6, dark, 0.35);
  streak(-w * 0.4, top + h * 0.62, 0, top + h * 0.7, w * 0.42, top + h * 0.6, 4, light, 0.15);
  // A few white enamel speckles (a fixed scatter).
  let seed = 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) {
    const v = 0.08 + rnd() * 0.84, r = 0.34 + (0.5 - 0.34) * Math.min(1, v * 1.8);
    g.fillStyle(E.speckle, 0.25 + rnd() * 0.3).fillCircle((rnd() * 2 - 1) * r * w * 0.92, top + v * h, 0.7 + rnd() * 1.1);
  }
  // Soot round the bottom, then firelight on the right-hand side (toward the fire).
  g.fillStyle(0x05080c, 0.55).fillPoints([{ x: -w * 0.5, y: top + h * 0.74 }, { x: w * 0.5, y: top + h * 0.74 },
    { x: w * 0.42, y: foot }, { x: -w * 0.42, y: foot }], true);
  streak(w * 0.4, top + h * 0.15, w * 0.5, top + h * 0.45, w * 0.44, top + h * 0.78, 4, FIRE_LIGHT.heart, 0.28);
  // The lid: a low dome with a darker rim and a knob; then the wire bail over the top.
  g.fillStyle(E.rim, 1).fillEllipse(0, top + 1, w * 0.7, 9);
  g.fillStyle(E.side, 1).fillEllipse(0, top - 2, w * 0.5, 10);
  streak(-w * 0.18, top - 4, 0, top - 7, w * 0.16, top - 4, 3, light, 0.35);
  g.fillStyle(E.rim, 1).fillCircle(0, top - 8, 4.5);
  g.lineStyle(2.5, GREY.overlay, 1).beginPath();
  g.arc(0, top + 4, w * 0.4, Math.PI * 1.05, Math.PI * 1.95, false);
  g.strokePath();
  g.lineStyle(1, FIRE_LIGHT.heart, 0.3).beginPath();
  g.arc(0, top + 4, w * 0.4, Math.PI * 1.55, Math.PI * 1.9, false);
  g.strokePath();
}

// A tiny mint leaf: a pointed oval with a darker centre vein, centred at (x, y), len long, turned by deg.
function drawMintLeaf(g, x, y, len, deg) {
  const a = Phaser.Math.DegToRad(deg), ca = Math.cos(a), sa = Math.sin(a);
  const at = (u, v) => ({ x: x + u * ca - v * sa, y: y + u * sa + v * ca }); // u along the leaf, v across it
  const pts = [];
  const half = len / 2, wide = len * 0.3;
  for (let i = 0; i <= 12; i++) { const u = -half + (len * i) / 12; pts.push(at(u, wide * Math.sin((Math.PI * i) / 12))); }
  for (let i = 11; i > 0; i--) { const u = -half + (len * i) / 12; pts.push(at(u, -wide * Math.sin((Math.PI * i) / 12))); }
  g.fillStyle(MINT_LEAF, 1).fillPoints(pts, true);
  const s0 = at(-half - len * 0.12, 0), s1 = at(half * 0.8, 0); // the vein, running out a little into a stalk
  g.lineStyle(1, 0x2f5f3a, 1).lineBetween(s0.x, s0.y, s1.x, s1.y);
}

// The cup at TEA.cup, with the tea bag already in it (user, 2026-12-18): the string runs from inside up over the rim
// and down the cup's outside to the small light mint green tag with a little mint leaf on it (user's pick), swaying.
// The kettle's plain water fills it (setFill) as a translucent bluish grey that steeps to the tea's green (setSteep).
export function makeCup(scene, depth) {
  const u = TEA.cup;
  const c = scene.add.container(u.x, u.y).setDepth(depth); // (0, 0) is the cup's foot
  const g = scene.add.graphics();
  // The same speckled blue enamel as the held mug and the kettle (the user, 2026-12-18).
  const E = MUG_LOOKS.blue;
  g.fillStyle(E.side, 1).fillPoints([{ x: -u.w / 2, y: -u.h }, { x: u.w / 2, y: -u.h }, { x: u.w * 0.38, y: 0 }, { x: -u.w * 0.38, y: 0 }], true);
  let seed = 9;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 14; i++) g.fillStyle(E.speckle, 0.3 + rnd() * 0.3).fillCircle((rnd() - 0.5) * u.w * 0.8, -u.h * (0.1 + rnd() * 0.8), 0.6 + rnd());
  g.lineStyle(4, E.side, 1).beginPath().arc(u.w / 2, -u.h * 0.55, u.h * 0.22, -Math.PI / 2, Math.PI / 2, false).strokePath();
  // Inside: the dark enamel, then the water that fills it, under the rim.
  const inside = scene.add.ellipse(0, -u.h, u.w * 0.9, 9, E.inside);
  const tea = scene.add.ellipse(0, -u.h, u.w * 0.9, 9, KETTLE_WATER, TEA.steep.waterAlpha).setScale(0);
  const rim = scene.add.ellipse(0, -u.h, u.w, 10).setStrokeStyle(2, E.rim, 1);
  // The tea bag's string: from the middle of the cup up over the front-left of the rim, where the tag hangs from it.
  const tg = TEA.tag, over = { x: -u.w * 0.4, y: -u.h + 3 };
  const string = scene.add.graphics();
  string.lineStyle(1, GREY.text, 0.9).beginPath().moveTo(-u.w * 0.08, -u.h).lineTo(over.x + 2, over.y - 4).lineTo(over.x, over.y).strokePath();
  const tagRoot = scene.add.container(over.x, over.y);
  const tag = scene.add.graphics();
  tag.lineStyle(1, GREY.text, 0.9).lineBetween(0, 0, -1, tg.string);
  tag.fillStyle(MINT_TAG, 1).fillRect(-1 - tg.w / 2, tg.string, tg.w, tg.h);
  drawMintLeaf(tag, -1, tg.string + tg.h * 0.55, tg.h * 0.62, -35);
  tagRoot.add(tag);
  c.add([g, inside, tea, rim, string, tagRoot]);
  const look = { water: KETTLE_WATER, tea: MINT_TEA };
  return {
    root: c,
    top: () => ({ x: c.x, y: c.y - u.h * c.scaleY }),
    setFill(f) { tea.setScale(Math.max(0, Math.min(1, f))); return this; },
    // 0: just poured, watery bluish grey and see-through; 1: steeped to the tea's light green (teaRules cupSurface).
    setSteep(share) { const s = cupSurface(share, look, TEA.steep); tea.setFillStyle(s.color, s.alpha); return this; },
    update(time) { tagRoot.setRotation(Phaser.Math.DegToRad(tg.swayDeg) * Math.sin((TAU * time) / 1000 / tg.swaySec)); },
    destroy() { c.destroy(); },
  };
}

// Soft white puffs rising from a point, like the fire's steam (FireView): each rises, grows and fades.
// amount 0..1 scales how many show and how strong.
// cfg: TEA.steam unless given (jitterX, if set, spreads where the puffs start across that width).
export class Steam {
  constructor(scene, depth, cfg = TEA.steam, { fixed = false } = {}) {
    ensureGlowTexture(scene);
    this.cfg = cfg;
    this.puffs = Array.from({ length: cfg.count }, (_, i) => ({
      img: scene.add.image(0, 0, TEX_GLOW).setTint(GREY.steam).setDepth(depth).setVisible(false).setScrollFactor(fixed ? 0 : 1),
      t: i / cfg.count, x0: 0, y0: 0, seed: Math.random() * TAU,
    }));
  }

  update(dt, x, y, amount) {
    const st = this.cfg;
    const from = () => x + (st.jitterX ? (Math.random() - 0.5) * st.jitterX : 0);
    for (const k of this.puffs) {
      k.t += dt / st.riseSec;
      if (k.t >= 1) { k.t -= 1; k.x0 = from(); k.y0 = y; k.seed = Math.random() * TAU; }
      if (k.x0 === 0 && k.y0 === 0) { k.x0 = from(); k.y0 = y; }
      const live = amount > 0.01;
      k.img.setVisible(live);
      if (!live) { k.x0 = from(); k.y0 = y; continue; }
      k.img.setPosition(k.x0 + Math.sin(k.seed + k.t * Math.PI) * st.spreadPx * st.drift + (k.t * st.spreadPx), k.y0 - k.t * st.risePx)
        .setScale(st.size * (1 + k.t * st.grow) * (64 / GLOW_TEXTURE.r))
        .setAlpha(st.alpha * amount * Math.sin(Math.PI * k.t));
    }
  }

  destroy() { for (const k of this.puffs) k.img.destroy(); }
}
