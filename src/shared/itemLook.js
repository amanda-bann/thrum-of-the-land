// How things you pick up on the walk are drawn (Phaser-free, so it's tested): long pieces lie on their side, and
// the look that makes a cut-out stand out without text. See docs/superpowers/specs/2026-12-18-jam-fires-tea-design.md, section 6.

// Pieces prepared upright (tools/art/manifest.js `upright`); on the ground they lie on their side.
const UPRIGHT = /^(stick|twig|kindling-\d+|stir-stick|cabin-stick)$/;
export const isUprightKey = (key) => UPRIGHT.test(key);

// A fixed, slightly different lean for each item, from its id: about 90 degrees, +-12, either way round.
export function itemTilt(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
  const lean = ((h % 25) - 12); // -12..12
  return (h & 0x100 ? 90 : -90) + lean;
}

// The scale that fits a w x h picture turned by `deg` inside box, by its turned (bounding) size; returns that
// scale and the turned size on screen.
export function turnedFit(w, h, deg, box) {
  const r = (deg * Math.PI) / 180;
  const c = Math.abs(Math.cos(r));
  const s = Math.abs(Math.sin(r));
  const tw = w * c + h * s;
  const th = w * s + h * c;
  const scale = Math.min(box.w / tw, box.h / th);
  return { scale, w: tw * scale, h: th * scale };
}

// &itemLook=light|glow (dev, to compare on the phone); glow until the user picks.
export function itemLookFromSearch(search) {
  const v = new URLSearchParams(search).get('itemLook');
  return v === 'light' || v === 'glow' ? v : 'glow';
}
