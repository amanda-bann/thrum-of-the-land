// The tea's pieces, drawn in code, shared by the tea scene and the stars ending (which starts from the same clearing):
//   drawTorchStandIn(scene, ring, depth) -> { fireView, top, destroy() }   the TEMPORARY Swedish torch
//   new Crane(scene, depth)        the black wire crane: post, swinging arm, hook. crane.setAngle(deg); crane.hookPoint()
//   makeKettle(scene, depth)       the kettle (cut-out `kettle` if loaded, else a grey stand-in) with the tea bag's tag;
//                                  kettle.standAt(x, y) and kettle.besideCup() give where to put its root
//   makeCup(scene, depth)          the cup (grey stand-in), with tea that fills it: cup.setFill(0..1)
//   new Steam(scene, depth)        soft puffs rising from a point: steam.update(dt, x, y, amount)
// Settings: TEA in src/config/tuning.js.
import Phaser from 'phaser';
import { TEA, FIRE, DEPTH, GLOW_TEXTURE } from '../config/tuning.js';
import { GREY, ROLE_COLOR, FIRE_LIGHT } from '../config/palette.js';
import { FireView } from './FireView.js';
import { TEX_GLOW, ensureGlowTexture } from './glowTexture.js';

const TAU = Math.PI * 2;

// TEMPORARY: the Swedish torch doesn't exist yet. A grey log standing on end in the ring, with the shared fire's
// flames burning on its top. The fire engineer replaces this one function with the real torch.
export function drawTorchStandIn(scene, ring, depth = DEPTH.items) {
  const t = TEA.torch;
  const x = ring.x + t.dx, foot = ring.y + t.dy, topY = foot - t.h;
  const log = scene.add.graphics().setDepth(depth);
  log.fillStyle(GREY.mid, 1).fillRect(x - t.w / 2, topY, t.w, t.h);
  log.fillStyle(GREY.near, 1).fillEllipse(x, topY, t.w, t.w * 0.3); // the cut top
  log.fillStyle(GREY.mid, 1).fillEllipse(x, foot, t.w, t.w * 0.3); // the round foot
  // The fire on top: FireView with a small ring whose flame base (bed + flame.dy) lands on the log's top.
  const s = t.flameRingW / FIRE.layout.ring.w;
  const V = FIRE.view;
  const fireRing = { x, y: topY - (V.tinderBed.dy + V.ring.flame.dy) * s, w: t.flameRingW, h: t.flameRingW * 0.4 };
  const fireView = new FireView(scene, fireRing, { depth: depth + 1, tinderStandIn: false });
  fireView.setLook({ tinder: false, kindling: 0, ember: 0, emberOn: false, flame: 1, light: 1, fuel: 0 }, { snap: true });
  return { fireView, top: { x, y: topY }, destroy() { fireView.destroy(); log.destroy(); } };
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
  // The tea bag's tag: a thin string out from under the lid, over the rim, and the small paper tag at its end.
  const tg = TEA.tag;
  const tag = scene.add.graphics();
  const tagRoot = scene.add.container(-w * 0.3, bodyTop + 2);
  tag.lineStyle(1, GREY.text, 0.9).lineBetween(0, 0, -3, tg.string);
  tag.fillStyle(ROLE_COLOR.tinder, 1).fillRect(-3 - tg.w / 2, tg.string, tg.w, tg.h);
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

// The cup (a grey stand-in until there's a cut-out), at TEA.cup, with tea that fills it as it's poured.
export function makeCup(scene, depth) {
  const u = TEA.cup;
  const c = scene.add.container(u.x, u.y).setDepth(depth); // (0, 0) is the cup's foot
  const g = scene.add.graphics();
  g.fillStyle(GREY.shovel, 1).fillPoints([{ x: -u.w / 2, y: -u.h }, { x: u.w / 2, y: -u.h }, { x: u.w * 0.38, y: 0 }, { x: -u.w * 0.38, y: 0 }], true);
  g.lineStyle(4, GREY.shovel, 1).beginPath().arc(u.w / 2, -u.h * 0.55, u.h * 0.22, -Math.PI / 2, Math.PI / 2, false).strokePath();
  const tea = scene.add.ellipse(0, -u.h, u.w * 0.9, 9, ROLE_COLOR.kindling).setScale(0);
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
export class Steam {
  constructor(scene, depth) {
    ensureGlowTexture(scene);
    const st = TEA.steam;
    this.puffs = Array.from({ length: st.count }, (_, i) => ({
      img: scene.add.image(0, 0, TEX_GLOW).setTint(GREY.steam).setDepth(depth).setVisible(false),
      t: i / st.count, x0: 0, y0: 0, seed: Math.random() * TAU,
    }));
  }

  update(dt, x, y, amount) {
    const st = TEA.steam;
    for (const k of this.puffs) {
      k.t += dt / st.riseSec;
      if (k.t >= 1) { k.t -= 1; k.x0 = x; k.y0 = y; k.seed = Math.random() * TAU; }
      if (k.x0 === 0 && k.y0 === 0) { k.x0 = x; k.y0 = y; }
      const live = amount > 0.01;
      k.img.setVisible(live);
      if (!live) { k.x0 = x; k.y0 = y; continue; }
      k.img.setPosition(k.x0 + Math.sin(k.seed + k.t * Math.PI) * st.spreadPx * st.drift + (k.t * st.spreadPx), k.y0 - k.t * st.risePx)
        .setScale(st.size * (1 + k.t * st.grow) * (64 / GLOW_TEXTURE.r))
        .setAlpha(st.alpha * amount * Math.sin(Math.PI * k.t));
    }
  }

  destroy() { for (const k of this.puffs) k.img.destroy(); }
}
