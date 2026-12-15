// Draws one view from data into a single container, so a view is rebuilt by
// destroying that container. Grey shapes only: final art replaces this file alone.
import { SCREEN, LAYOUT, DEPTH, FIRE } from '../config/tuning.js';
import { GREY, AREA_TINT, ROLE_COLOR, FIRE_COLOR } from '../config/palette.js';

const DEPTH_ORDER = ['far', 'mid', 'near'];

// Centre of an exit box or of the clearing target (both in LAYOUT).
export function exitCentre(dir) {
  const e = LAYOUT.exits[dir];
  return { x: e.x + e.w / 2, y: e.y + e.h / 2 };
}
export const clearingCentre = () => ({ x: LAYOUT.clearingTarget.x, y: LAYOUT.clearingTarget.y });

// spec = { view, areaId, exits: {dir: id}, locked: unlock|null, items: [...visible],
//          clearingDone: bool, skill, fireExtraFuel, onItem(item, obj), onExit(dir), onClearing() }
// Returns { root, itemNodes: { [id]: { shape, label } } }.
export function renderView(scene, spec) {
  const root = scene.add.container(0, 0).setDepth(DEPTH.sky);
  const add = (obj) => { root.add(obj); return obj; };
  const { width: W, height: H } = SCREEN;

  add(scene.add.rectangle(0, 0, W, LAYOUT.horizonY, AREA_TINT[spec.areaId] ?? GREY.sky).setOrigin(0));
  add(scene.add.rectangle(0, LAYOUT.horizonY, W, H - LAYOUT.horizonY, GREY.ground).setOrigin(0));

  for (const depth of DEPTH_ORDER) {
    for (const l of spec.view.layers ?? []) if (l.depth === depth) add(layerShape(scene, l));
  }

  // The clearing target sits below the exits so an open exit always wins an overlap.
  if (spec.view.clearing) drawClearing(scene, add, spec);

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

  for (const [dir, to] of Object.entries(spec.exits)) {
    if (!to || !LAYOUT.exits[dir]) continue;
    const e = LAYOUT.exits[dir];
    add(scene.add.rectangle(e.x, e.y, e.w, e.h, GREY.exit, LAYOUT.exitAlpha).setOrigin(0))
      .setInteractive({ useHandCursor: true }).on('pointerdown', () => spec.onExit(dir));
  }

  if (spec.locked && LAYOUT.exits[spec.locked.dir]) {
    const e = LAYOUT.exits[spec.locked.dir];
    add(scene.add.rectangle(e.x, e.y, e.w, e.h, GREY.barrier).setOrigin(0));
    const n = LAYOUT.barrierBars;
    for (let i = 0; i < n; i++) {
      const y = e.y + ((i + 0.5) * e.h) / n;
      add(scene.add.rectangle(e.x + e.w / 2, y, e.w * LAYOUT.barrierBar.overhang, LAYOUT.barrierBar.h, GREY.barrierBar).setAngle(i % 2 ? LAYOUT.barrierBar.angle : -LAYOUT.barrierBar.angle));
    }
  }

  const vl = LAYOUT.viewLabel;
  add(scene.add.text(vl.x, vl.y, spec.view.label ?? spec.view.id, {
    fontSize: `${vl.fontSize}px`, color: GREY.dimText,
  }).setOrigin(0, 1));

  return { root, itemNodes };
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

function drawClearing(scene, add, spec) {
  const t = LAYOUT.clearingTarget;
  const target = add(scene.add.ellipse(t.x, t.y, t.w, t.h, GREY.clearing));
  if (!spec.clearingDone) {
    target.setInteractive({ useHandCursor: true }).on('pointerdown', () => spec.onClearing());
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
  } else {
    // Areas 2-3 (placeholder): the target outlined in the lit HUD colour.
    target.setStrokeStyle(LAYOUT.outlineStroke * 2, GREY.hudOn, LAYOUT.doneMarkAlpha);
  }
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
