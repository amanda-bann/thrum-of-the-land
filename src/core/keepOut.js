// Keeping the wisp out of the fire (playtest 2026-12-17: it must never be drawn in the flames). Phaser-free.
// Boxes are top-left { x, y, w, h }.

// The flames' box above the ring's centre (flameW wide, flameH tall, its bottom at the ring's centre),
// widened on every side by cfg.margin (the wisp's glow plus its bob).
export function fireKeepOut(ring, cfg) {
  const { flameW, flameH, margin } = cfg;
  return { x: ring.x - flameW / 2 - margin, y: ring.y - flameH - margin, w: flameW + margin * 2, h: flameH + margin * 2 };
}

// p unchanged if it's outside box, else moved to the box's nearest edge (the shortest way out).
export function keepOutside(p, box) {
  const left = p.x - box.x, right = box.x + box.w - p.x, top = p.y - box.y, bottom = box.y + box.h - p.y;
  if (left <= 0 || right <= 0 || top <= 0 || bottom <= 0) return { x: p.x, y: p.y };
  const m = Math.min(left, right, top, bottom);
  if (m === left) return { x: box.x, y: p.y };
  if (m === right) return { x: box.x + box.w, y: p.y };
  if (m === top) return { x: p.x, y: box.y };
  return { x: p.x, y: box.y + box.h };
}
