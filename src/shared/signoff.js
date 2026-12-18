// The studio sign-off, "Chalantify! -we care-" with "lofi games for the everyday" small beneath, in Allura, glowing
// the wisp's blue, in the bottom-left corner (the user, 2026-12-18). Shown on the opening (it fades in, stays a little,
// then fades out by itself) and again at the very end, after the swans have flown over (it stays). Settings: SIGNOFF.
//   addSignoff(scene, { stay, delayMs, depth }) -> the container (fixed to the screen)
import { SIGNOFF, CLOSING, LAYOUT } from '../config/tuning.js';
import { WISP_COLOR, TITLE_COLOR } from '../config/palette.js';

// A heart outline about `size` px across, centred on (cx, cy) (the classic heart curve, as in Boopity Booper).
export function heartPoints(cx, cy, size, steps = 40) {
  const k = size / 34;
  return Array.from({ length: steps }, (_, i) => {
    const t = (i / steps) * Math.PI * 2;
    return { x: cx + k * 16 * Math.sin(t) ** 3, y: cy - k * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) };
  });
}

export function addSignoff(scene, { stay = false, delayMs = SIGNOFF.delayMs, depth = 0 } = {}) {
  const S = SIGNOFF, css = `#${WISP_COLOR.toString(16).padStart(6, '0')}`;
  let bottom = S.bottom;
  const lines = [...S.lines].reverse().map((text, i) => {
    const size = S.sizes[S.lines.length - 1 - i];
    const t = scene.add.text(S.left, bottom, text, { fontFamily: `'${S.fontFamily}', cursive`, fontSize: `${size}px`, color: css, padding: { x: 8, y: 6 } })
      .setOrigin(0, 1).setShadow(0, 0, css, S.glowBlur, false, true);
    bottom -= t.height - 12 + S.gap;
    return t;
  });
  // The little heart after "everyday", as in Boopity Booper: filled, in the same glowing blue (the user, 2026-12-18).
  const last = lines[0]; // the bottom line
  const hx = last.x + last.width - 8 + S.heart.gap + S.heart.size / 2, hy = last.y - last.height / 2;
  const heart = scene.add.graphics();
  const pts = heartPoints(hx, hy, S.heart.size);
  heart.lineStyle(S.heart.line * 4, WISP_COLOR, 0.18).strokePoints(pts, true); // a soft glow round it
  heart.fillStyle(WISP_COLOR, 0.95).fillPoints(pts, true);
  lines.push(heart);
  const c = scene.add.container(0, 0, lines).setAlpha(0).setScrollFactor(0).setDepth(depth);
  lines.forEach((l) => l.setScrollFactor(0));
  scene.tweens.add({
    targets: c, alpha: S.alpha, delay: delayMs, duration: S.inMs, ease: 'Sine.easeInOut',
    onComplete: () => { if (!stay) scene.tweens.add({ targets: c, alpha: 0, delay: S.holdMs, duration: S.outMs, ease: 'Sine.easeInOut' }); },
  });
  return c;
}

// The closing words at the very end, bottom right, in the title's font and glowing green (the user, 2026-12-18):
// "Thank you for sitting by the fire." with "Shelter Pack · coming soon" smaller beneath. They fade in with the
// closing sign-off (same delay and fade) and stay.
export function addClosing(scene, { delayMs = SIGNOFF.endDelayMs, depth = 0 } = {}) {
  const C = CLOSING, t = LAYOUT.title;
  const style = (size, spacing) => ({ fontFamily: `'${t.fontFamily}', sans-serif`, fontSize: `${size}px`, color: TITLE_COLOR });
  const small = scene.add.text(C.right, C.bottom, C.lines[1], style(C.sizes[1])).setOrigin(1, 1).setLetterSpacing(C.spacing[1])
    .setShadow(0, 0, TITLE_COLOR, C.glowBlur, false, true).setAlpha(C.smallAlpha);
  const big = scene.add.text(C.right, C.bottom - small.height - C.gap, C.lines[0], style(C.sizes[0])).setOrigin(1, 1).setLetterSpacing(C.spacing[0])
    .setShadow(0, 0, TITLE_COLOR, C.glowBlur, false, true);
  for (const o of [small, big]) o.setScrollFactor(0);
  const c = scene.add.container(0, 0, [big, small]).setAlpha(0).setScrollFactor(0).setDepth(depth);
  scene.tweens.add({ targets: c, alpha: 1, delay: delayMs, duration: SIGNOFF.inMs, ease: 'Sine.easeInOut' });
  return c;
}
