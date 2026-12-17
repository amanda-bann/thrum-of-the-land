// The soft radial disc shared by every glow (the ring hint, the fire's glow, sparks, steam): concentric
// circles whose alpha builds up toward the middle. One recipe and one key, so its radius is the same everywhere.
import { GLOW_TEXTURE } from '../config/tuning.js';

export const TEX_GLOW = 'fire-glow';

export function ensureGlowTexture(scene) {
  if (scene.textures.exists(TEX_GLOW)) return;
  const { r, steps, stepAlpha } = GLOW_TEXTURE;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  for (let i = 0; i < steps; i++) {
    g.fillStyle(0xffffff, stepAlpha);
    g.fillCircle(r, r, r * (1 - i / steps));
  }
  g.generateTexture(TEX_GLOW, r * 2, r * 2);
  g.destroy();
}
