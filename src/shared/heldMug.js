// The held mug (user, 2026-12-18): after the last tap of the tea, the mug comes up to you and stays at the bottom of
// the view, only its rim and the steaming light green tea, big, as if held in your hands just below your eyes. It's
// fixed to the screen (scroll factor 0), so it stays put while the stars ending looks up from the fire to the sky.
// Drawn in code as a stand-in: the user's mug photo can replace draw() later, keeping the same API.
//
//   addHeldMug(scene, { depth, rise })  (depth: just above the stars ending's fire glow, so it doesn't wash the tea)
//    -> { raise(ms), place(), destroy() }
//     rise: true starts it below the screen, for raise() to bring up (the tea scene); otherwise it starts in place
//     (the stars ending, which follows straight on). It runs its own steam every frame and cleans up on shutdown.
// Settings: TEA.heldMug in src/config/tuning.js.
import { TEA, DEPTH, SCREEN } from '../config/tuning.js';
import { GREY, MINT_TEA, FIRE_LIGHT } from '../config/palette.js';
import { Steam } from './teaPieces.js';

export function addHeldMug(scene, { depth = DEPTH.overlay + 1, rise = false } = {}) {
  const m = TEA.heldMug;
  const g = scene.add.graphics().setDepth(depth).setScrollFactor(0);
  draw(g, m);
  const below = SCREEN.height + m.ry + m.rim; // far enough down that nothing shows
  g.setPosition(m.x, rise ? below : m.y);
  const steam = new Steam(scene, depth + 0.5, m.steam, { fixed: true });
  const state = { amount: rise ? 0 : 1 };

  const tick = (time, delta) => {
    // The steam rises from the tea's surface, wherever the mug is now.
    steam.update(delta / 1000, g.x, g.y + m.ry * m.teaDrop, state.amount);
  };
  scene.events.on('update', tick);
  const destroy = () => { scene.events.off('update', tick); steam.destroy(); g.destroy(); };
  scene.events.once('shutdown', destroy);

  return {
    raise(ms = m.riseMs) {
      scene.tweens.add({ targets: g, y: m.y, duration: ms, ease: 'Sine.easeOut' });
      scene.tweens.add({ targets: state, amount: 1, delay: ms * 0.4, duration: ms * 0.6 });
    },
    // Straight into place, no rise (dev shortcuts).
    place() { g.y = m.y; state.amount = 1; },
    destroy,
  };
}

// The mug seen from just above, (0, 0) at the rim's centre: its side running down off the screen, a handle on the
// right, the rim, the dark inner wall at the back, and the light green tea with a soft firelit sheen.
function draw(g, m) {
  const { rx, ry, rim, bodyDrop } = m;
  // The side: a little narrower toward the bottom, and a handle curving out on the right.
  g.fillStyle(GREY.mug, 1).fillPoints([{ x: -rx, y: 0 }, { x: rx, y: 0 }, { x: rx * 0.95, y: bodyDrop }, { x: -rx * 0.95, y: bodyDrop }], true);
  g.fillEllipse(0, 0, rx * 2, ry * 2);
  g.lineStyle(rim * 1.6, GREY.mug, 1).beginPath();
  g.arc(rx * 1.02, ry * 1.5, ry * 1.1, -Math.PI * 0.45, Math.PI * 0.5, false);
  g.strokePath();
  // Firelight catching the left of the side, softly.
  g.fillStyle(FIRE_LIGHT.heart, 0.1).fillPoints([{ x: -rx, y: 0 }, { x: -rx * 0.7, y: ry * 0.9 }, { x: -rx * 0.68, y: bodyDrop }, { x: -rx * 0.95, y: bodyDrop }], true);
  // The rim, then the inside: the dark inner wall, and the tea sitting a little below the rim.
  g.fillStyle(GREY.mugRim, 1).fillEllipse(0, 0, rx * 2, ry * 2);
  const ix = rx - rim, iy = ry - rim * 0.55;
  g.fillStyle(GREY.mugInside, 1).fillEllipse(0, 0, ix * 2, iy * 2);
  const drop = ry * m.teaDrop, tx = ix * 0.97, ty = iy - drop * 1.05;
  g.fillStyle(MINT_TEA, 1).fillEllipse(0, drop, tx * 2, ty * 2);
  // A darker edge round the tea where it meets the wall, and a soft sheen of firelight on its surface.
  g.lineStyle(3, 0x6f9460, 0.6).strokeEllipse(0, drop, tx * 2, ty * 2);
  g.fillStyle(0xffffff, 0.14).fillEllipse(-tx * 0.3, drop - ty * 0.25, tx * 0.7, ty * 0.5);
  g.fillStyle(FIRE_LIGHT.heart, 0.18).fillEllipse(-tx * 0.45, drop + ty * 0.2, tx * 0.35, ty * 0.35);
  // A firelit glint along the front of the rim.
  const glint = [];
  for (let i = 0; i <= 16; i++) { const a = Math.PI * (0.55 + (0.4 * i) / 16); glint.push({ x: Math.cos(a) * (rx - 1), y: Math.sin(a) * (ry - 1) }); }
  g.lineStyle(2, FIRE_LIGHT.heart, 0.35).strokePoints(glint, false);
}
