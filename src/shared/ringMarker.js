// The wisp-blue marker in the unlit painted ring: "the fire goes here, tap it". Shared by the walking view and
// the fire scene (until the tinder is laid), so both show the same thing in the same place.
//   addRingMarker(scene, add, ring, style) -> { setVisible(v), destroy() }
// ring is clearingRect(view); add puts a game object in the caller's container; style is 'glow' | 'outline'.
import Phaser from 'phaser';
import { FIRE, GLOW_TEXTURE } from '../config/tuning.js';
import { WISP_COLOR, STAR_COLOR } from '../config/palette.js';
import { TEX_GLOW, ensureGlowTexture } from './glowTexture.js';
import { flickerUntilDestroyed } from './flicker.js';

export function addRingMarker(scene, add, ring, style = 'glow') {
  const m = FIRE.ringMarker;
  const x = ring.x, y = ring.y + m.dy;
  const pulse = { duration: (m.pulsePeriodSec * 1000) / 2, ease: 'Sine.easeInOut' };
  ensureGlowTexture(scene);
  const glow = (r, tint, alpha) => {
    const s = r / GLOW_TEXTURE.r;
    const img = add(scene.add.image(x, y, TEX_GLOW).setTint(tint).setAlpha(alpha).setScale(s)
      .setBlendMode(Phaser.BlendModes.ADD));
    flickerUntilDestroyed(scene, img, { scale: s * (1 + m.pulseScale), alpha: alpha * (1 - m.pulseScale), ...pulse });
    return img;
  };
  const parts = [];
  if (style === 'outline') {
    const o = m.outline;
    parts.push(glow(m.radius, WISP_COLOR, m.alpha / 2));
    const ring_ = add(scene.add.ellipse(x, y, o.w, o.h).setStrokeStyle(o.stroke, WISP_COLOR, 1).setAlpha(o.alpha));
    flickerUntilDestroyed(scene, ring_, { alpha: o.alpha * (1 - m.pulseScale * 2), ...pulse });
    parts.push(ring_);
  } else {
    parts.push(glow(m.radius, WISP_COLOR, m.alpha), glow(m.coreRadius, STAR_COLOR, m.coreAlpha));
  }
  return {
    setVisible(v) { for (const p of parts) p.setVisible(v); return this; },
    destroy() { for (const p of parts) p.destroy(); },
  };
}
