// Painted art for a view (Phaser-free, so it's tested). A view may carry
//   art: { key, lit?, front?, target?: {x, y, w, h}, exits?: { [dir]: {x, y, w, h} }, wisp?: {x, y} }
// key names the images in public/assets/art/ (<key>.jpg, <key>-lit.jpg once the fire is lit,
// <key>-front.png / <key>-lit-front.png for an optional overlay). target is centred on (x, y),
// like LAYOUT.clearingTarget; exit boxes are top-left, like LAYOUT.exits. wisp is where the wisp waits in this
// painting (default WISP.restX/restY).
import { LAYOUT, WISP, FIRE, PIECE_RES } from '../config/tuning.js';

// Which loaded images to draw, or null for greybox (no art, or its background didn't load).
export function resolveViewArt(view, hasTexture, lit = false) {
  const art = view.art;
  if (!art) return null;
  const pick = (base) => {
    if (!hasTexture(base)) return null;
    const front = art.front && hasTexture(`${base}-front`) ? `${base}-front` : null;
    return { bg: base, front };
  };
  if (lit && art.lit) {
    const litArt = pick(`${art.key}-lit`);
    if (litArt) return litArt;
  }
  return pick(art.key);
}

// Where the wisp waits in a view: the painting's own spot, else the usual rest above the forward path.
export const wispRest = (view) => view.art?.wisp ?? { x: WISP.restX, y: WISP.restY };

// How an open exit is drawn: on painted views, the way on glows green and every other exit glows faintly in
// the same green (the user's call, 2026-12-17); greybox views keep their grey boxes.
export const exitLook = (painted, dir, onward) => (!painted ? 'box' : dir === onward ? 'glow' : 'faint');

// The scale for an exit glow (LAYOUT.wayOn / exitGlow) drawn from a round glow texture of radius texR: an oval
// `aspect` times wider than tall, `radius` its half-height; `pulse` grows both together as it breathes.
export const exitGlowScale = (w, texR, pulse = 1) => {
  const y = (w.radius / texR) * pulse;
  return { x: y * (w.aspect ?? 1), y };
};

export const exitRect = (view, dir) => view.art?.exits?.[dir] ?? LAYOUT.exits[dir];
export const clearingRect = (view) => view.art?.target ?? LAYOUT.clearingTarget;

// Every image the world's art needs, for Boot to preload.
export function artImages(world) {
  const list = [];
  const add = (key, ext) => list.push({ key, url: `assets/art/${key}.${ext}` });
  for (const v of Object.values(world.views)) {
    const a = v.art;
    if (!a) continue;
    add(a.key, 'jpg');
    if (a.front) add(`${a.key}-front`, 'png');
    if (a.lit) {
      add(`${a.key}-lit`, 'jpg');
      if (a.front) add(`${a.key}-lit-front`, 'png');
    }
  }
  return list;
}

// The fire's cut-outs and painted flame frames (public/assets/art/<key>.png, made by the prep page from
// tools/art/manifest.js PIECES; a test keeps the two lists in step). Any that are missing fall back to
// grey shapes and the stand-in flame (src/shared/FireView.js).
// The scale to draw a fire cut-out at in a ring ringW wide: pieces are prepared for a FIRE.view.ring.artRingW-wide
// ring at PIECE_RES times their drawn size.
export const pieceScale = (ringW) => ringW / FIRE.view.ring.artRingW / PIECE_RES;

// FIRE_PIECE names each key for code that draws one piece; FIRE_PIECE_KEYS lists them all.
export const FIRE_PIECE = {
  tinderBed: 'tinder-bed', twig: 'twig', cone: 'cone', stick: 'stick', flint: 'flint', shovel: 'shovel', pail: 'pail',
  // The bigger sticks are the kindling (the user's call, 2026-12-18); the long one with the beads is the stirring stick.
  kindling1: 'kindling-1', kindling2: 'kindling-2', kindling3: 'kindling-3', stirStick: 'stir-stick',
  // The log cabin's straight stick (one cut-out, turned for the crossways layers), the Swedish torch's log standing
  // on end, and the hatchet (also its walk item). Until they exist: the plain stick, then grey shapes.
  cabinStick: 'cabin-stick', torchLog: 'torch-log', hatchet: 'hatchet',
  // The spool of twine that binds the torch's four pieces: it lies by the ring while you tie it, and a strip of it
  // draws the bands round the log (until the photo: drawn in code).
  twine: 'twine',
};
export const FIRE_PIECE_KEYS = Object.values(FIRE_PIECE);
// The painted flames in play order, which is their time in the video: 1.5, 2.0, 2.5, 3.0, 3.5, 4.5, 5.0, 6.0, 6.5 s.
// 7-9 are in-betweens the user added for smoothness (2026-12-17); any not yet prepared are skipped (pickFlames).
export const FLAME_KEYS = ['flame-1', 'flame-2', 'flame-7', 'flame-3', 'flame-8', 'flame-9', 'flame-4', 'flame-5', 'flame-6'];

// Every fire image, for Boot to preload (a file that fails to load is simply skipped).
export const fireArtImages = () =>
  [...FIRE_PIECE_KEYS, ...FLAME_KEYS].map((key) => ({ key, url: `assets/art/${key}.png` }));

// Things gathered on the walk may name a cut-out: item(..., { art: 'twig' }) shows public/assets/art/twig.png in
// place of its grey box (and on the nature table), once that texture has loaded; otherwise the grey box stays.
// item.art may be a list of keys: the first whose texture has loaded wins (e.g. the kindling picture, else the stick).
export const itemArt = (item, hasTexture) => [item.art ?? []].flat().find((k) => hasTexture(k)) ?? null;

// The scale that fits a w x h image inside box ({w, h}), keeping its shape.
export const fitScale = (w, h, box) => Math.min(box.w / w, box.h / h);

// The tap area for a cut-out drawn at `scale`, in the image's own (unscaled) pixels: the whole box, centred on the
// image, so a thin twig is as easy to tap as the grey box was.
export function itemHitRect(w, h, scale, box) {
  const hw = box.w / scale;
  const hh = box.h / scale;
  return { x: (w - hw) / 2, y: (h - hh) / 2, w: hw, h: hh };
}

// Item cut-outs that the fire's list doesn't already load (e.g. the pebble), for Boot to preload.
export function itemArtImages(world) {
  const keys = new Set();
  for (const v of Object.values(world.views)) for (const it of v.items) for (const k of [it.art ?? []].flat()) keys.add(k);
  return [...keys].filter((k) => !FIRE_PIECE_KEYS.includes(k) && !FLAME_KEYS.includes(k))
    .map((key) => ({ key, url: `assets/art/${key}.png` }));
}


// The exit that leads on (the view's unlock direction), once it's open; null otherwise. On painted views it glows
// Aspen leaf green so it can't be mistaken for the way back (the user's pick, 2026-12-17).
export function onwardDir(view, exits) {
  const dir = view.unlock?.dir;
  return dir && exits[dir] ? dir : null;
}
