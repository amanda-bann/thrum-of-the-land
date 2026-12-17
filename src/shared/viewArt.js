// Painted art for a view (Phaser-free, so it's tested). A view may carry
//   art: { key, lit?, front?, target?: {x, y, w, h}, exits?: { [dir]: {x, y, w, h} } }
// key names the images in public/assets/art/ (<key>.jpg, <key>-lit.jpg once the fire is lit,
// <key>-front.png / <key>-lit-front.png for an optional overlay). target is centred on (x, y),
// like LAYOUT.clearingTarget; exit boxes are top-left, like LAYOUT.exits.
import { LAYOUT } from '../config/tuning.js';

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
// FIRE_PIECE names each key for code that draws one piece; FIRE_PIECE_KEYS lists them all.
export const FIRE_PIECE = {
  tinderBed: 'tinder-bed', twig: 'twig', cone: 'cone', stick: 'stick', flint: 'flint', dirtPile: 'dirt-pile', pail: 'pail',
};
export const FIRE_PIECE_KEYS = Object.values(FIRE_PIECE);
export const FLAME_KEYS = ['flame-1', 'flame-2', 'flame-3', 'flame-4', 'flame-5', 'flame-6'];

// Every fire image, for Boot to preload (a file that fails to load is simply skipped).
export const fireArtImages = () =>
  [...FIRE_PIECE_KEYS, ...FLAME_KEYS].map((key) => ({ key, url: `assets/art/${key}.png` }));

// The ring marker's look: 'glow' unless the dev URL asks for '&marker=outline' (both are offered to the user,
// who picks one). params is a URLSearchParams, or null in production.
export const markerStyleFrom = (params) => (params?.get('marker') === 'outline' ? 'outline' : 'glow');

// The exit that leads on (the view's unlock direction), once it's open; null otherwise. On painted views it glows
// Aspen leaf green so it can't be mistaken for the way back (the user's pick, 2026-12-17).
export function onwardDir(view, exits) {
  const dir = view.unlock?.dir;
  return dir && exits[dir] ? dir : null;
}
