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
