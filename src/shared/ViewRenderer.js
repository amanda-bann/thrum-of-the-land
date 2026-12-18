// Draws one view from data into a single container, so a view is rebuilt by
// destroying that container. A view with painted art (src/shared/viewArt.js) draws its image in
// place of the grey sky, ground and layers; every other view is grey shapes.
import Phaser from 'phaser';
import { SCREEN, LAYOUT, DEPTH, FIRE, GLOW_TEXTURE } from '../config/tuning.js';
import { GREY, AREA_TINT, ROLE_COLOR, WAY_ON_COLOR, STAR_COLOR } from '../config/palette.js';
import { resolveViewArt, exitRect, clearingRect, onwardDir, exitLook, exitGlowScale, itemArt, fitScale, itemHitRect } from './viewArt.js';
import { flickerUntilDestroyed } from './flicker.js';
import { TEX_GLOW, ensureGlowTexture } from './glowTexture.js';
import { addRingMarker } from './ringMarker.js';
import { FireView } from './FireView.js';
import { fireLook } from '../core/fireLook.js';
import { isUprightKey, itemTilt, turnedFit, itemLookFromSearch } from './itemLook.js';

const DEPTH_ORDER = ['far', 'mid', 'near'];

// Centre of an exit box or of the clearing target (a view's art may move them; see viewArt.js).
export function exitCentre(view, dir) {
  const e = exitRect(view, dir);
  return { x: e.x + e.w / 2, y: e.y + e.h / 2 };
}
export const clearingCentre = (view) => { const t = clearingRect(view); return { x: t.x, y: t.y }; };

// spec = { view, areaId, exits: {dir: id}, locked: unlock|null, items: [...visible],
//          clearingDone: bool, fire: 'none'|'burning'|'out' (area 1), fireType: which fire burns ('teepee'|'cabin'|'torch'),
//          fireExtraFuel, onItem(item, obj), onExit(dir), onClearing() }
// Returns { root, itemNodes: { [id]: { shape, extras } }, art, chrome, fireView }: art is the drawn painting (or null for
// greybox), chrome the containers holding the ring hint, exits and view label, which the walking scene
// fades out on its own when it hands the painted clearing over to the fire scene, and fireView the clearing's
// FireView once the fire is lit (or null): the scene calls its update() every frame and destroy() before root's.
export function renderView(scene, spec) {
  const root = scene.add.container(0, 0).setDepth(DEPTH.sky);
  const add = (obj) => { root.add(obj); return obj; };
  const chrome = [];
  const { width: W, height: H } = SCREEN;

  // The firelit painting shows once the clearing's skill is learned; in area 1 only while the fire burns.
  const lit = spec.areaId === 1 ? fireStateOfSpec(spec) === 'burning' : spec.clearingDone;
  const art = resolveViewArt(spec.view, (key) => scene.textures.exists(key), lit);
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
  const fireView = spec.view.clearing ? drawClearing(scene, root, add, spec, art, chrome) : null;

  const itemNodes = {};
  const look = import.meta.env?.DEV ? itemLookFromSearch(globalThis.location?.search ?? '') : 'glow';
  for (const it of spec.items) {
    // The item's cut-out, fitted inside LAYOUT.itemArtBox (turned onto its side if it's a long piece) and tappable
    // over the whole box, or its grey box. No text label on the walk: the look (light or glow) makes it stand out.
    const key = itemArt(it, (k) => scene.textures.exists(k));
    const extras = []; // things that go with the item and vanish when it's picked up
    let shape;
    if (key) {
      // `size` draws an item smaller (the tucked-away flint: the user, 2026-12-18); its tap area stays finger-sized.
      const full = LAYOUT.itemArtBox, k = it.size ?? 1;
      const box = { w: full.w * k, h: full.h * k };
      shape = add(scene.add.image(it.x, it.y, key));
      const deg = isUprightKey(key) ? itemTilt(it.id) : 0;
      const fit = turnedFit(shape.width, shape.height, deg, box);
      shape.setScale(fit.scale).setAngle(deg);
      const tap = LAYOUT.itemMinTap;
      const zone = add(scene.add.zone(it.x, it.y, Math.max(box.w, tap.w), Math.max(box.h, tap.h)));
      zone.setInteractive({ useHandCursor: true });
      extras.push(zone);
      shape.once('destroy', () => { if (zone.scene) zone.destroy(); });
      const hidden = !!it.hidden;
      if (look === 'light') addLighter(scene, add, shape, extras, hidden);
      else addGlow(scene, add, shape, extras, hidden);
      zone.on('pointerdown', () => spec.onItem(it, { shape, extras }));
    } else if (spec.view.art) {
      // No cut-out yet on a painted view: a soft, slowly breathing glow marks the find instead of a grey box, so
      // the painting reads cleanly (shipping without every cut-out: the user, 2026-12-18).
      ensureGlowTexture(scene);
      const m = LAYOUT.itemMote;
      shape = add(scene.add.image(it.x, it.y, TEX_GLOW).setTint(STAR_COLOR).setBlendMode(Phaser.BlendModes.ADD)
        .setScale((m.radius * (it.size ?? 1)) / GLOW_TEXTURE.r).setAlpha(m.alpha));
      flickerUntilDestroyed(scene, shape, { alpha: { from: m.alpha, to: m.alpha * 0.55 }, duration: m.pulseMs, ease: 'Sine.easeInOut' });
      const zone = add(scene.add.zone(it.x, it.y, LAYOUT.itemMinTap.w, LAYOUT.itemMinTap.h)).setInteractive({ useHandCursor: true });
      extras.push(zone);
      shape.once('destroy', () => { if (zone.scene) zone.destroy(); });
      zone.on('pointerdown', () => spec.onItem(it, { shape, extras }));
    } else {
      shape = add(scene.add.rectangle(it.x, it.y, LAYOUT.itemSize.w, LAYOUT.itemSize.h, ROLE_COLOR[it.role] ?? GREY.mid));
      shape.setInteractive({ useHandCursor: true });
      shape.on('pointerdown', () => spec.onItem(it, { shape, extras }));
    }
    // A hidden cut-out is drawn solid (its glow is softer instead); only the grey stand-in box fades.
    if (it.hidden && !key && !spec.view.art) shape.setAlpha(LAYOUT.hiddenItemAlpha);
    itemNodes[it.id] = { shape, extras };
  }

  const exitLayer = add(scene.add.container(0, 0));
  chrome.push(exitLayer);
  const addExit = (obj) => { exitLayer.add(obj); return obj; };
  // On painted views no grey boxes: the way on glows green and the other exits glow faintly (exitLook).
  // The tap areas are the same as on greybox views.
  const onward = art ? onwardDir(spec.view, spec.exits) : null;
  for (const [dir, to] of Object.entries(spec.exits)) {
    const e = exitRect(spec.view, dir);
    if (!to || !e) continue;
    const look = exitLook(!!art, dir, onward);
    const box = look === 'box'
      ? addExit(scene.add.rectangle(e.x, e.y, e.w, e.h, GREY.exit, LAYOUT.exitAlpha).setOrigin(0))
      : addExit(scene.add.zone(e.x, e.y, e.w, e.h).setOrigin(0));
    box.setInteractive({ useHandCursor: true }).on('pointerdown', () => spec.onExit(dir));
    if (look !== 'box') addExitGlow(scene, addExit, e, look === 'glow' ? LAYOUT.wayOn : LAYOUT.exitGlow);
  }

  // A locked exit: the black barrier on greybox views; nothing on painted ones (it doesn't belong on the painting).
  const lockedBox = !art && spec.locked && exitRect(spec.view, spec.locked.dir);
  if (lockedBox) {
    const e = lockedBox;
    addExit(scene.add.rectangle(e.x, e.y, e.w, e.h, GREY.barrier).setOrigin(0));
    const n = LAYOUT.barrierBars;
    for (let i = 0; i < n; i++) {
      const y = e.y + ((i + 0.5) * e.h) / n;
      addExit(scene.add.rectangle(e.x + e.w / 2, y, e.w * LAYOUT.barrierBar.overhang, LAYOUT.barrierBar.h, GREY.barrierBar).setAngle(i % 2 ? LAYOUT.barrierBar.angle : -LAYOUT.barrierBar.angle));
    }
  }

  // The view's name in the corner: a greybox aid, off unless asked for in dev with &labels=1 (the user, 2026-12-18).
  if (import.meta.env?.DEV && new URLSearchParams(location.search).get('labels') === '1') {
    const vl = LAYOUT.viewLabel;
    addExit(scene.add.text(vl.x, vl.y, spec.view.label ?? spec.view.id, {
      fontSize: `${vl.fontSize}px`, color: GREY.dimText,
    }).setOrigin(0, 1));
  }

  return { root, itemNodes, art, chrome, fireView };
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

function drawClearing(scene, root, add, spec, art, chrome) {
  const t = clearingRect(spec.view);
  // On painted art the ring itself is the target: an invisible tap area over it.
  const target = art
    ? add(scene.add.zone(t.x, t.y, t.w, t.h))
    : add(scene.add.ellipse(t.x, t.y, t.w, t.h, GREY.clearing));
  const tappable = () => target.setInteractive({ useHandCursor: true }).on('pointerdown', () => spec.onClearing());

  // Area 1 once the fire is lit: the shared fire drawing, as built (no regrowing), and tappable to put it out
  // while it burns. Once out: just the painting's own grey ash, as on arrival, with no marker and nothing to tap
  // (playtest 2026-12-17).
  const fire = spec.areaId === 1 ? fireStateOfSpec(spec) : 'none';
  if (fire === 'out') return null;
  if (fire !== 'none') {
    const type = spec.fireType ?? 'teepee';
    const fv = new FireView(scene, t, { parent: root, tinderStandIn: !art, type });
    fv.setLook(fireLook({ done: true, extraFuel: spec.fireExtraFuel ?? 0, type }, FIRE), { snap: true });
    if (art?.front) add(scene.add.image(0, 0, art.front).setOrigin(0));
    tappable();
    return fv;
  }

  if (!spec.clearingDone) {
    tappable();
    if (art && spec.areaId === 1) {
      const hint = add(scene.add.container(0, 0));
      chrome.push(hint);
      addRingMarker(scene, (obj) => { hint.add(obj); return obj; }, t);
    }
  } else if (!art) {
    // Areas 2-3 (placeholder): the target outlined in the lit HUD colour. (No art there yet.)
    target.setStrokeStyle(LAYOUT.outlineStroke * 2, GREY.hudOn, LAYOUT.doneMarkAlpha);
  }
  return null;
}

// Area 1's fire: spec.fire ('none' | 'burning' | 'out', from state.js fireStateOf), or from clearingDone if not given.
const fireStateOfSpec = (spec) => spec.fire ?? (spec.clearingDone ? 'burning' : 'none');

// "light": a pale copy of the cut-out's own shape laid over it at low alpha, so it reads lighter than the ground
// around it (Phaser tints only darken, so a tint-fill copy does it). Breathes very gently.
function addLighter(scene, add, shape, extras, hidden) {
  const L = LAYOUT.itemLook.light;
  const copy = add(scene.add.image(shape.x, shape.y, shape.texture.key).setScale(shape.scale).setAngle(shape.angle)
    .setTintFill(L.color));
  const a = hidden ? L.alpha * LAYOUT.hiddenItemGlow : L.alpha;
  copy.setAlpha(a);
  extras.push(copy);
  flickerUntilDestroyed(scene, copy, { alpha: a * (1 - L.pulse), duration: L.periodMs / 2, ease: 'Sine.easeInOut' });
}

// "glow": a soft glow in the wisp blue around the cut-out. WebGL: Phaser's glow effect, which follows the
// picture's own shape; canvas fallback: a soft additive halo from the shared glow texture behind it.
function addGlow(scene, add, shape, extras, hidden) {
  const G = LAYOUT.itemLook.glow;
  const k = hidden ? LAYOUT.hiddenItemGlow : 1;
  if (shape.preFX) {
    const fx = shape.preFX.addGlow(G.color, G.outer * k, 0, false, G.quality, G.distance);
    const tw = scene.tweens.add({ targets: fx, outerStrength: G.outer * k * (1 - G.pulse), duration: G.periodMs / 2, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    shape.once('destroy', () => tw.remove());
    return;
  }
  ensureGlowTexture(scene);
  const s = (G.haloRadius * 2) / (GLOW_TEXTURE.r * 2);
  const halo = add(scene.add.image(shape.x, shape.y, TEX_GLOW).setTint(G.color).setScale(s).setAlpha(G.haloAlpha * k)
    .setBlendMode(Phaser.BlendModes.ADD));
  shape.parentContainer?.moveTo?.(halo, Math.max(0, shape.parentContainer.getIndex(shape)));
  extras.push(halo);
  flickerUntilDestroyed(scene, halo, { alpha: G.haloAlpha * k * (1 - G.pulse), duration: G.periodMs / 2, ease: 'Sine.easeInOut' });
}

// An exit glow: a slow-breathing Aspen leaf oval at the exit's centre (exitGlowScale).
function addExitGlow(scene, add, e, w) {
  ensureGlowTexture(scene);
  const s = exitGlowScale(w, GLOW_TEXTURE.r);
  const p = exitGlowScale(w, GLOW_TEXTURE.r, 1 + w.pulseScale);
  const img = add(scene.add.image(e.x + e.w / 2, e.y + e.h / 2, TEX_GLOW).setTint(WAY_ON_COLOR).setAlpha(w.alpha)
    .setScale(s.x, s.y).setBlendMode(Phaser.BlendModes.ADD));
  flickerUntilDestroyed(scene, img, {
    scaleX: p.x, scaleY: p.y, alpha: w.alpha * (1 - w.pulseScale),
    duration: (w.pulsePeriodSec * 1000) / 2, ease: 'Sine.easeInOut',
  });
  return img;
}

// The outline label for a role, where its name isn't what you'd call the thing.
const ROLE_LABEL = { cabin: 'straight sticks', hatchet: 'axe' }; // players see axe (the user, 2026-12-18)

// Outlines of the fire roles still missing, in a row above the clearing target.
export function drawMissingOutlines(scene, roles) {
  const root = scene.add.container(0, 0).setDepth(DEPTH.items);
  const { w, h } = LAYOUT.itemSize;
  const t = LAYOUT.clearingTarget;
  const gap = LAYOUT.outlineGap;
  // Each slot is as wide as its box or its label, whichever is wider, so long labels ("straight sticks") never run
  // into their neighbours (QA, 2026-12-18).
  const labels = roles.map((role) => scene.add.text(0, 0, ROLE_LABEL[role] ?? role, {
    fontSize: `${LAYOUT.labelFontSize}px`, color: GREY.dimText,
  }).setOrigin(0.5, 1));
  const slots = labels.map((l) => Math.max(w, l.width));
  const total = slots.reduce((a, b) => a + b, 0) + (roles.length - 1) * gap;
  // In the open sky above the locked exit, so they never sit on the barrier or the ring.
  const y = LAYOUT.missingOutlineY;
  let left = t.x - total / 2;
  roles.forEach((role, i) => {
    const x = left + slots[i] / 2;
    left += slots[i] + gap;
    root.add(scene.add.rectangle(x, y, w, h).setStrokeStyle(LAYOUT.outlineStroke, GREY.outline));
    root.add(labels[i].setPosition(x, y - h / 2 - LAYOUT.outlineLabelGap));
  });
  return root;
}
