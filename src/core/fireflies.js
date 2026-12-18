// The fireflies wonder's flight, as pure maths (no Phaser, so it's tested); drawn by src/shared/Wonders.js.
// Once you've stood still long enough they drift in from the edges and gather into a constellation, hold it a moment,
// dance round each other in slow loops, then flit off the screen one after another and are gone for that visit.
// Times are ms since entering the view. F: WONDERS.fireflies merged with WONDERS.firefliesExtra (tuning.js).
const TAU = Math.PI * 2;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (p) => 0.5 - 0.5 * Math.cos(Math.PI * p);

// When each phase starts. arrive: they appear; dance: the dance begins; leave: the first one leaves; end: all gone.
export function fireflyTimes(F) {
  const arrive = F.stillnessMs;
  const gathered = arrive + F.staggerMs + F.gatherMs;
  const dance = gathered + F.holdMs;
  const leave = dance + F.danceMs;
  return { arrive, gathered, dance, leave, end: leave + F.leaveStaggerMs + F.leaveMs };
}

// Where a ray from (cx, cy) at angle a leaves the screen grown by margin on every side.
export function exitPoint(cx, cy, a, screen, margin) {
  const dx = Math.cos(a), dy = Math.sin(a);
  const ts = [];
  if (dx > 1e-9) ts.push((screen.width + margin - cx) / dx);
  if (dx < -1e-9) ts.push((-margin - cx) / dx);
  if (dy > 1e-9) ts.push((screen.height + margin - cy) / dy);
  if (dy < -1e-9) ts.push((-margin - cy) / dy);
  const t = Math.min(...ts);
  return { x: cx + dx * t, y: cy + dy * t };
}

// A swarm of n fireflies. targets: Float32Array of n (x, y) pairs (their places in the shape); centre: {x, y} the
// shape's middle, which they dance round; rnd: () => [0, 1).
export function makeSwarm(n, targets, centre, F, screen, rnd = Math.random) {
  const s = {
    n, targets, centre,
    start: new Float32Array(n * 2), delay: new Float32Array(n), phase: new Float32Array(n),
    orbitR: new Float32Array(n), orbitPh: new Float32Array(n), loopPh: new Float32Array(n),
    leaveDelay: new Float32Array(n), exit: new Float32Array(n * 2),
    times: fireflyTimes(F),
  };
  const m = F.startMargin;
  for (let i = 0; i < n; i++) {
    // Start just off a random edge.
    const edge = Math.floor(rnd() * 4);
    const r = rnd();
    s.start[i * 2] = edge === 0 ? -m : edge === 1 ? screen.width + m : r * screen.width;
    s.start[i * 2 + 1] = edge === 2 ? -m : edge === 3 ? screen.height + m : r * screen.height;
    s.delay[i] = rnd() * F.staggerMs;
    s.phase[i] = rnd() * TAU;
    // The dance: each on its own ring round the centre, starting from where it sits in the shape.
    s.orbitR[i] = F.danceRadius * (0.35 + 0.65 * rnd());
    s.orbitPh[i] = Math.atan2(targets[i * 2 + 1] - centre.y, targets[i * 2] - centre.x);
    s.loopPh[i] = rnd() * TAU;
    // The leaving: one after another, off the screen in roughly the same direction.
    s.leaveDelay[i] = rnd() * F.leaveStaggerMs;
    const a = (F.leaveDeg + (rnd() * 2 - 1) * F.leaveSpreadDeg) * (Math.PI / 180);
    const e = exitPoint(centre.x, centre.y, a, screen, F.leaveMargin);
    s.exit[i * 2] = e.x;
    s.exit[i * 2 + 1] = e.y;
  }
  return s;
}

// Drifting in and holding the shape, with a slight wander.
function gatherAt(s, i, t, F, out) {
  const p = clamp01((t - s.times.arrive - s.delay[i]) / F.gatherMs);
  const e = smooth(p);
  const ts = (t - s.times.arrive) / 1000;
  const sx = s.start[i * 2], sy = s.start[i * 2 + 1];
  const tx = s.targets[i * 2], ty = s.targets[i * 2 + 1];
  // Bow the path sideways (perpendicular to the straight line) so they drift rather than fly.
  const dx = tx - sx, dy = ty - sy;
  const len = Math.hypot(dx, dy) || 1;
  const bow = Math.sin(Math.PI * e) * F.curvePixels * (i % 2 ? 1 : -1);
  const wob = F.wanderPixels * e;
  const ph = s.phase[i];
  out.x = sx + dx * e + (-dy / len) * bow + wob * Math.sin(TAU * F.wanderPerSec * ts + ph);
  out.y = sy + dy * e + (dx / len) * bow + wob * Math.cos(TAU * F.wanderPerSec * 0.8 * ts + ph * 1.7);
  out.p = p;
  return out;
}

// The dance eases in from the held shape: slow rings round the centre with small loops on them.
function danceAt(s, i, t, F, out) {
  gatherAt(s, i, t, F, out);
  if (t <= s.times.dance) return out;
  const tau = (t - s.times.dance) / 1000;
  const w = smooth(clamp01((t - s.times.dance) / F.danceBlendMs));
  const th = s.orbitPh[i] + (TAU * tau) / F.orbitSec;
  const lp = s.loopPh[i] + (TAU * tau) / F.loopSec;
  const r = s.orbitR[i] * (1 + 0.2 * Math.sin(TAU * tau / (F.orbitSec * 1.3) + s.phase[i])); // rings breathe a little
  const x = s.centre.x + r * Math.cos(th) + F.loopPixels * Math.cos(lp);
  const y = s.centre.y + r * Math.sin(th) * F.danceFlatten + F.loopPixels * Math.sin(lp);
  out.x += (x - out.x) * w;
  out.y += (y - out.y) * w;
  return out;
}

// Where firefly i is at time t: { x, y, alpha (0..1 before twinkle), gone }.
export function fireflyAt(s, i, t, F, out = {}) {
  out.gone = false;
  if (t < s.times.arrive) { out.x = s.start[i * 2]; out.y = s.start[i * 2 + 1]; out.alpha = 0; return out; }
  const leaveStart = s.times.leave + s.leaveDelay[i];
  if (t <= leaveStart) {
    danceAt(s, i, t, F, out);
    out.alpha = Math.min(1, out.p * 4);
    return out;
  }
  const l = clamp01((t - leaveStart) / F.leaveMs);
  if (l >= 1) { out.x = s.exit[i * 2]; out.y = s.exit[i * 2 + 1]; out.alpha = 0; out.gone = true; return out; }
  danceAt(s, i, leaveStart, F, out); // where it was when it set off
  const x0 = out.x, y0 = out.y;
  const ex = s.exit[i * 2], ey = s.exit[i * 2 + 1];
  const e = l * l; // a flit: slow to start, quick away
  const dx = ex - x0, dy = ey - y0;
  const len = Math.hypot(dx, dy) || 1;
  // A sideways weave that dies away by the time it's off screen.
  const weave = Math.sin(Math.PI * e) * (F.leaveBowPixels * (i % 2 ? 1 : -1) + F.loopPixels * Math.sin(TAU * l * 2 + s.loopPh[i]));
  out.x = x0 + dx * e + (-dy / len) * weave;
  out.y = y0 + dy * e + (dx / len) * weave;
  out.alpha = 1;
  return out;
}

// True once every firefly has gone.
export const swarmGone = (s, t) => t >= s.times.end;
