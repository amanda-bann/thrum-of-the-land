// The log cabin's logs, laid out (pure, tested; the user's playtest, 2026-12-18): a real log cabin seen corner-on, so
// from the front it's a diamond in the ring. Each layer is two parallel logs on opposite sides of the square; the next
// layer takes the other two sides, resting across the ends of the one below, so the corners cross like a cabin's.
//
// cabinLogs(cfg) -> one entry per slot (cfg = FIRE.view.cabin), in ring units from the ring's centre (y down):
//   { slot, layer, back, a, b, w, lift }
//   a      the log's end at the left or right corner (the side corners: as near you as the cabin's middle)
//   b      its end at the back or front corner
//   back   true for the back sides (drawn behind the core), false for the front sides (in front of it)
//   w      its thickness: the bottom layer's logs are the biggest, each layer up a little smaller
//   lift   how far the layer is raised on screen (both ends already include it), resting on the logs below
// The square's half-width on screen is `half` (shrinking by `taper` per layer); seen at the ring's slant its depth is
// `slant` of that. The logs reach `over` of their length past each corner, as a cabin's do.
//
// The sides by the slot's diagonal and whether it's at the back:
//   'rising'  (left to right, going up the screen): back = left-to-back side, front = front-to-right side
//   'falling' (going down the screen):              back = back-to-right side, front = left-to-front side

export function cabinLogs(cfg) {
  const out = [];
  let lift = 0;
  let prevW = 0;
  cfg.slots.forEach((sl, slot) => {
    const L = cfg.layers[sl.layer];
    // Each layer rests on the one below: raised by `rest` of the lower layer's thickness.
    if (sl.layer > 0 && out.length && out[out.length - 1].layer !== sl.layer) lift += prevW * cfg.rest;
    const half = cfg.half * (1 - cfg.taper * sl.layer);
    const depth = half * cfg.slant;
    const cy = (cfg.dy ?? 0) - lift;
    const left = { x: -half, y: cy }, right = { x: half, y: cy };
    const backC = { x: 0, y: cy - depth }, front = { x: 0, y: cy + depth };
    const rising = sl.dir === 'rising';
    const [a, b] = rising
      ? (sl.back ? [left, backC] : [right, front])
      : (sl.back ? [right, backC] : [left, front]);
    const ext = (p, q) => ({ x: p.x + (p.x - q.x) * cfg.over, y: p.y + (p.y - q.y) * cfg.over });
    out.push({ slot, layer: sl.layer, back: !!sl.back, a: ext(a, b), b: ext(b, a), w: L.w, lift });
    prevW = L.w;
  });
  return out;
}
