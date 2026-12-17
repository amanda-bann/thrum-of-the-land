// Draws one view from data into a single container, so a view is rebuilt by
// destroying that container. A view with painted art (src/shared/viewArt.js) draws its image in
// place of the grey sky, ground and layers; every other view is grey shapes.
import Phaser from 'phaser';
import { SCREEN, LAYOUT, DEPTH, FIRE, GLOW_TEXTURE } from '../config/tuning.js';
import { GREY, AREA_TINT, ROLE_COLOR, FIRE_COLOR, WISP_COLOR, STAR_COLOR } from '../config/palette.js';
import { resolveViewArt, exitRect, clearingRect } from './viewArt.js';
import { flickerUntilDestroyed } from './flicker.js';
import { TEX_GLOW as TEX_FIRE_GLOW, ensureGlowTexture } from './glowTexture.js';

const DEPTH_ORDER = ['far', 'mid', 'near'];

// Centre of an exit box or of the clearing target (a view's art may move them; see viewArt.js).
export function exitCentre(view, dir) {
  const e = exitRect(view, dir);
  return { x: e.x + e.w / 2, y: e.y + e.h / 2 };
}
export const clearingCentre = (view) => { const t = clearingRect(view); return { x: t.x, y: t.y }; };

// spec = { view, areaId, exits: {dir: id}, locked: unlock|null, items: [...visible],
//          clearingDone: bool, skill, fireExtraFuel, onItem(item, obj), onExit(dir), onClearing() }
// Returns { root, itemNodes: { [id]: { shape, label } }, art, chrome }: art is the drawn painting (or null for
// greybox), and chrome the containers holding the ring hint, exits and view label, which the walking scene
// fades out on its own when it hands the painted clearing over to the fire scene.
export function renderView(scene, spec) {
  const root = scene.add.container(0, 0).setDepth(DEPTH.sky);
  const add = (obj) => { root.add(obj); return obj; };
  const chrome = [];
  const { width: W, height: H } = SCREEN;

  const art = resolveViewArt(spec.view, (key) => scene.textures.exists(key), spec.clearingDone);
  if (art) {
    add(scene.add.image(0, 0, art.bg).setOrigin(0));
  } else {
    add(scene.add.rectangle(0, 0, W, LAYOUT.horizonY, AREA_TINT[spec.areaId] ?? GREY.sky).setOrigin(0));
    add(scene.add.rectangle(0, LAYOUT.horizonY, W, H - LAYOUT.horizonY, GREY.ground).setOrigin(0));
    for (const depth of DEPTH_ORDER) {
      for (const l of spec.view.layers ?? []) if (l.depth === depth) add(layerShape(scene, l));
    }
  }

  // The clearing target sits below the exits so an open exit always wins an overlap.
  if (spec.view.clearing) drawClearing(scene, add, spec, art, chrome);

  const itemNodes = {};
  for (const it of spec.items) {
    const { w, h } = LAYOUT.itemSize;
    const shape = add(scene.add.rectangle(it.x, it.y, w, h, ROLE_COLOR[it.role] ?? GREY.mid));
    if (it.hidden) shape.setAlpha(LAYOUT.hiddenItemAlpha);
    const label = it.hidden ? null : add(scene.add.text(it.x, it.y + h / 2 + LAYOUT.itemLabelGap, it.name, {
      fontSize: `${LAYOUT.labelFontSize}px`, color: GREY.text,
    }).setOrigin(0.5, 0));
    shape.setInteractive({ useHandCursor: true }).on('pointerdown', () => spec.onItem(it, { shape, label }));
    itemNodes[it.id] = { shape, label };
  }

  const exitLayer = add(scene.add.container(0, 0));
  chrome.push(exitLayer);
  const addExit = (obj) => { exitLayer.add(obj); return obj; };
  for (const [dir, to] of Object.entries(spec.exits)) {
    const e = exitRect(spec.view, dir);
    if (!to || !e) continue;
    addExit(scene.add.rectangle(e.x, e.y, e.w, e.h, GREY.exit, LAYOUT.exitAlpha).setOrigin(0))
      .setInteractive({ useHandCursor: true }).on('pointerdown', () => spec.onExit(dir));
  }

  const lockedBox = spec.locked && exitRect(spec.view, spec.locked.dir);
  if (lockedBox) {
    const e = lockedBox;
    addExit(scene.add.rectangle(e.x, e.y, e.w, e.h, GREY.barrier).setOrigin(0));
    const n = LAYOUT.barrierBars;
    for (let i = 0; i < n; i++) {
      const y = e.y + ((i + 0.5) * e.h) / n;
      addExit(scene.add.rectangle(e.x + e.w / 2, y, e.w * LAYOUT.barrierBar.overhang, LAYOUT.barrierBar.h, GREY.barrierBar).setAngle(i % 2 ? LAYOUT.barrierBar.angle : -LAYOUT.barrierBar.angle));
    }
  }

  const vl = LAYOUT.viewLabel;
  addExit(scene.add.text(vl.x, vl.y, spec.view.label ?? spec.view.id, {
    fontSize: `${vl.fontSize}px`, color: GREY.dimText,
  }).setOrigin(0, 1));

  return { root, itemNodes, art, chrome };
}

function layerShape(scene, l) {
  const base = LAYOUT.groundLine[l.depth] ?? LAYOUT.horizonY;
  const color = GREY[l.depth] ?? GREY.mid;
  const alpha = LAYOUT.layerAlpha[l.depth] ?? 1;
  switch (l.shape) {
    case 'trunk': return scene.add.rectangle(l.x, 0, l.w, base, color, alpha).setOrigin(0);
    case 'log': return scene.add.rectangle(l.x, base - l.h, l.w, l.h, color, alpha).setOrigin(0);
    default: // bush, rock
      return scene.add.ellipse(l.x + l.w / 2, base - l.h / 2, l.w, l.h, color, alpha);
  }
}

function drawClearing(scene, add, spec, art, chrome) {
  const t = clearingRect(spec.view);
  // On painted art the ring itself is the target: an invisible tap area over it.
  const target = art
    ? add(scene.add.zone(t.x, t.y, t.w, t.h))
    : add(scene.add.ellipse(t.x, t.y, t.w, t.h, GREY.clearing));
  if (!spec.clearingDone) {
    target.setInteractive({ useHandCursor: true }).on('pointerdown', () => spec.onClearing());
    if (art && spec.areaId === 1) {
      const hint = add(scene.add.container(0, 0));
      chrome.push(hint);
      addRingHint(scene, (obj) => { hint.add(obj); return obj; }, t);
    }
    return;
  }
  if (spec.areaId === 1) {
    // The finished fire: logs and a flame, taller with extra fuel (visual only).
    const f = FIRE.finalFire;
    const h = f.baseH + f.perExtraFuel * (spec.fireExtraFuel ?? 0);
    const lg = LAYOUT.fireLogs;
    add(scene.add.rectangle(t.x, t.y, f.w * lg.lengthScale, lg.h, GREY.fireLog).setAngle(lg.angle));
    add(scene.add.rectangle(t.x, t.y, f.w * lg.lengthScale, lg.h, GREY.fireLog).setAngle(-lg.angle));
    add(scene.add.triangle(t.x, t.y - h / 2, 0, h, f.w / 2, 0, f.w, h, FIRE_COLOR).setOrigin(0.5));
    if (art?.front) add(scene.add.image(0, 0, art.front).setOrigin(0));
    if (art) addFireGlow(scene, add, t, spec.fireExtraFuel ?? 0);
  } else if (!art) {
    // Areas 2-3 (placeholder): the target outlined in the lit HUD colour. (No art there yet.)
    target.setStrokeStyle(LAYOUT.outlineStroke * 2, GREY.hudOn, LAYOUT.doneMarkAlpha);
  }
}

// A slow-pulsing wisp-blue glow in the unlit ring on painted art, with a paler teal heart: "tap here".
function addRingHint(scene, add, t) {
  const h = FIRE.ringHint;
  ensureGlowTexture(scene);
  const glows = [[h.radius, WISP_COLOR, h.alpha], [h.coreRadius, STAR_COLOR, h.coreAlpha]].map(([r, tint, alpha]) => {
    const img = add(scene.add.image(t.x, t.y, TEX_FIRE_GLOW)
      .setTint(tint).setAlpha(alpha).setScale(r / GLOW_TEXTURE.r).setBlendMode(Phaser.BlendModes.ADD));
    flickerUntilDestroyed(scene, img, {
      scale: (r / GLOW_TEXTURE.r) * (1 + h.pulseScale), alpha: alpha * (1 - h.pulseScale),
      duration: (h.pulsePeriodSec * 1000) / 2, ease: 'Sine.easeInOut',
    });
    return img;
  });
  return glows;
}

// A soft additive glow over the lit fire on painted art, flickering slightly; bigger with extra fuel.
function addFireGlow(scene, add, t, extraFuel) {
  const g = FIRE.finalFire.glow;
  ensureGlowTexture(scene);
  const scale = (g.radius + g.perExtraFuel * extraFuel) / GLOW_TEXTURE.r;
  const glow = add(scene.add.image(t.x, t.y, TEX_FIRE_GLOW)
    .setTint(FIRE_COLOR).setAlpha(g.alpha).setScale(scale).setBlendMode(Phaser.BlendModes.ADD));
  flickerUntilDestroyed(scene, glow, {
    scale: scale * (1 + g.flickerScale), alpha: g.alpha * (1 - g.flickerScale),
    duration: (g.flickerPeriodSec * 1000) / 2, ease: 'Sine.easeInOut',
  });
}

// Outlines of the fire roles still missing, in a row above the clearing target.
export function drawMissingOutlines(scene, roles) {
  const root = scene.add.container(0, 0).setDepth(DEPTH.items);
  const { w, h } = LAYOUT.itemSize;
  const t = LAYOUT.clearingTarget;
  const gap = LAYOUT.outlineGap;
  const total = roles.length * w + (roles.length - 1) * gap;
  // In the open sky above the locked exit, so they never sit on the barrier or the ring.
  const y = LAYOUT.missingOutlineY;
  roles.forEach((role, i) => {
    const x = t.x - total / 2 + w / 2 + i * (w + gap);
    root.add(scene.add.rectangle(x, y, w, h).setStrokeStyle(LAYOUT.outlineStroke, GREY.outline));
    root.add(scene.add.text(x, y - h / 2 - LAYOUT.outlineLabelGap, role, {
      fontSize: `${LAYOUT.labelFontSize}px`, color: GREY.dimText,
    }).setOrigin(0.5, 1));
  });
  return root;
}
