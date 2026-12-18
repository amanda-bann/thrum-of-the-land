// Pure shapes for putting the fire out (FireScene draws them): the dirt's crumbs and the pail's stream of water.
// No Phaser here, so they can be tested.

const clamp01 = (v) => Math.max(0, Math.min(1, v));

// An irregular crumb of dirt: `sides` points round a unit circle, each pulled in by up to `jag` (0..1), squashed
// to `squash` of its height. rand() returns 0..1 (Math.random, or a seeded one in tests).
export function crumbOutline(rand, { sides = 7, jag = 0.4, squash = 0.8 } = {}) {
  const turn = rand() * Math.PI * 2;
  const pts = [];
  for (let i = 0; i < sides; i++) {
    const a = turn + (i / sides) * Math.PI * 2 + (rand() - 0.5) * (Math.PI / sides);
    const r = 1 - jag * rand();
    pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * squash });
  }
  return pts;
}

// A point on the pour, u = 0 at the pail's lip .. 1 where it lands. The water leaves the lip moving sideways and
// falls: x moves evenly, y with u squared (a thrown arc). It wavers a little sideways (wobble px, `waves` ripples
// along its length, shifting with `phase`), not at the lip, more lower down.
export function streamPoint(from, to, u, { wobble = 0, waves = 1.5, phase = 0 } = {}) {
  const sway = wobble * Math.sin(waves * Math.PI * 2 * u - phase) * u;
  return { x: from.x + (to.x - from.x) * u + sway, y: from.y + (to.y - from.y) * u * u };
}

// The direction the water is moving at u (radians, screen angle).
export function streamAngle(from, to, u) {
  return Math.atan2(2 * (to.y - from.y) * u, to.x - from.x);
}

// Which part of the stream is in the air at t (0..1 of the pour): it starts at the lip at startAt and its front
// falls for `fall` of the pour; it stops at the lip at stopAt and its end falls the same way. head and tail are
// positions along the stream (0 lip .. 1 landed); the water is between tail and head.
export function streamSpan(t, { startAt = 0.2, stopAt = 0.75, fall = 0.15 } = {}) {
  return { head: clamp01((t - startAt) / fall), tail: clamp01((t - stopAt) / fall) };
}

// The stream as a ribbon from u = tail to u = head: a closed outline (down one side, back up the other), `n`
// steps long, width w0 at the lip thinning by `taper` (0..1) toward the ground. Empty when nothing is in the air.
export function streamRibbon(from, to, { head, tail }, { n = 16, w0 = 8, taper = 0.4, ...wave } = {}) {
  if (head - tail < 1e-3) return [];
  const left = [], right = [];
  for (let i = 0; i <= n; i++) {
    const u = tail + ((head - tail) * i) / n;
    const p = streamPoint(from, to, u, wave);
    const a = streamAngle(from, to, u);
    const hw = (w0 * (1 - taper * u)) / 2;
    const nx = -Math.sin(a) * hw, ny = Math.cos(a) * hw;
    left.push({ x: p.x + nx, y: p.y + ny });
    right.push({ x: p.x - nx, y: p.y - ny });
  }
  return [...left, ...right.reverse()];
}

// An elongated droplet at (x, y) pointing along angle a: a rounded front and a thin tail, `len` long and `w` wide.
export function dropOutline(x, y, a, len, w) {
  const pts = [];
  const c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < 10; i++) {
    const t = (i / 10) * Math.PI * 2;
    // along: +len/2 at the front, -len/2 at the tail; the tail half is narrower
    const along = (Math.cos(t) * len) / 2;
    const across = (Math.sin(t) * w) / 2 * (Math.cos(t) < 0 ? 0.45 : 1);
    pts.push({ x: x + along * c - across * s, y: y + along * s + across * c });
  }
  return pts;
}
