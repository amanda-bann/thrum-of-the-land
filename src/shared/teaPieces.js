// The tea's pieces, drawn in code, shared by the tea scene and the stars ending (which starts from the same clearing):
//   drawTorch(scene, ring, depth, { painted }) -> { fireView, top, destroy() }   the Swedish torch, burning
//   new Crane(scene, depth)        the black wire crane: post, swinging arm, hook. crane.setAngle(deg); crane.hookPoint()
//   makeKettle(scene, depth)       the kettle (cut-out `kettle` if loaded, else a grey stand-in) with the tea bag's tag;
//                                  kettle.standAt(x, y) and kettle.besideCup() give where to put its root
//   makeCup(scene, depth)          the cup (grey stand-in), with tea that fills it: cup.setFill(0..1)
//   new Steam(scene, depth, cfg?, { fixed }?)  soft puffs rising from a point: steam.update(dt, x, y, amount);
//                                  cfg defaults to TEA.steam; fixed: true keeps them on screen as the camera moves
// The held mug at the end is in src/shared/heldMug.js.
// Settings: TEA in src/config/tuning.js.
import Phaser from 'phaser';
import { TEA, FIRE, DEPTH, GLOW_TEXTURE } from '../config/tuning.js';
import { GREY, FIRE_LIGHT, MINT_TAG, MINT_LEAF, MINT_TEA } from '../config/palette.js';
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
// stand-in. The tea bag's tag hangs out under the lid on a thin string, swaying (kettle.update(time)).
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
    // The handle (bail), the body, the lid and its knob, the spout.
    g.lineStyle(3, GREY.overlay, 1).beginPath();
    g.arc(0, bodyTop + 4, w * 0.42, Math.PI * 1.05, Math.PI * 1.95, false);
    g.strokePath();
    g.fillStyle(GREY.tool, 1);
    g.fillPoints([{ x: -w * 0.36, y: bodyTop }, { x: w * 0.36, y: bodyTop }, { x: w / 2, y: bodyTop + h * 0.75 },
      { x: w * 0.42, y: bodyTop + h }, { x: -w * 0.42, y: bodyTop + h }, { x: -w / 2, y: bodyTop + h * 0.75 }], true);
    g.fillStyle(GREY.shovel, 1).fillEllipse(0, bodyTop, w * 0.72, 10).fillCircle(0, bodyTop - 6, 5);
    g.fillStyle(GREY.tool, 1).fillPoints([{ x: w * 0.42, y: bodyTop + h * 0.45 }, { x: w * 0.48, y: bodyTop + h * 0.7 },
      { x: spout.x, y: spout.y - 2 }, { x: spout.x + 2, y: spout.y + 4 }], true);
    c.add(g);
  }
  // The tea bag's tag: a thin string out from under the lid, over the rim, and the small light mint green paper tag at
  // its end with a little mint leaf on it (user's pick, 2026-12-18).
  const tg = TEA.tag;
  const tag = scene.add.graphics();
  const tagRoot = scene.add.container(-w * 0.3, bodyTop + 2);
  tag.lineStyle(1, GREY.text, 0.9).lineBetween(0, 0, -3, tg.string);
  tag.fillStyle(MINT_TAG, 1).fillRect(-3 - tg.w / 2, tg.string, tg.w, tg.h);
  drawMintLeaf(tag, -3, tg.string + tg.h * 0.55, tg.h * 0.62, -35);
  tagRoot.add(tag);
  c.add(tagRoot);
  return {
    root: c,
    spout: () => spout,
    // Where the root goes for the kettle to stand on the ground with its foot at (x, y).
    standAt: (x, y) => ({ x, y: y - height }),
    // Set down beside the cup once the tea is poured (the tea scene's end, and where the stars ending finds it).
    besideCup: () => ({ x: TEA.cup.x - TEA.kettle.w * 1.3, y: TEA.cup.y - height }),
    update(time) { tagRoot.setRotation(Phaser.Math.DegToRad(tg.swayDeg) * Math.sin((TAU * time) / 1000 / tg.swaySec)); },
    destroy() { c.destroy(); },
  };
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

// The cup (a grey stand-in until there's a cut-out), at TEA.cup, with tea that fills it as it's poured.
export function makeCup(scene, depth) {
  const u = TEA.cup;
  const c = scene.add.container(u.x, u.y).setDepth(depth); // (0, 0) is the cup's foot
  const g = scene.add.graphics();
  g.fillStyle(GREY.shovel, 1).fillPoints([{ x: -u.w / 2, y: -u.h }, { x: u.w / 2, y: -u.h }, { x: u.w * 0.38, y: 0 }, { x: -u.w * 0.38, y: 0 }], true);
  g.lineStyle(4, GREY.shovel, 1).beginPath().arc(u.w / 2, -u.h * 0.55, u.h * 0.22, -Math.PI / 2, Math.PI / 2, false).strokePath();
  const tea = scene.add.ellipse(0, -u.h, u.w * 0.9, 9, MINT_TEA).setScale(0);
  const rim = scene.add.ellipse(0, -u.h, u.w, 10).setStrokeStyle(2, GREY.tool, 1);
  c.add([g, tea, rim]);
  return {
    root: c,
    top: () => ({ x: c.x, y: c.y - u.h * c.scaleY }),
    setFill(f) { tea.setScale(Math.max(0, Math.min(1, f))); return this; },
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
