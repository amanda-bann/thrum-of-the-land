// What the fire looks like for its state (pure, tested): FireView draws from this.
// `f` is a fireRules fire (src/core/fireRules.js) or, for a finished fire remembered by the game state,
// the snapshot { done: true, extraFuel, fuel?, type? }. `cfg` is FIRE from tuning.js. Steps follow the fire's own list (f.steps).
//   type     'teepee' | 'cabin' | 'torch': which pieces FireView draws
//   tinder   the tinder is laid (the pile; the torch's tuft in its crack)   kindling  sticks leaned in (0..kindlingTaps)
//   stack    the log cabin's straight sticks laid (0..slots)               cuts      the torch log's cuts so far
//   twine    the torch's split pieces are bound with twine
//   stood    the torch's log stands in the ring (false only before its stand step; true for every other fire)
//   hatchetOut  the hatchet is in hand (the torch's split, between its tap and the last cut)
//   ember    0..1: before the spark 0, while breathing the first time the meter's share of catchAt, after the catch 1;
//            a breath of several rounds (the log cabin) brightens a share per catch: (rounds caught + meter) / rounds
//            (a breath of several rounds with roundFlames, the torch: after catch n it holds flame roundFlames[n-1],
//            rising toward the next by breathLift of the way while you blow; the last catch gives the full flame)
//   emberOn  the spark has caught: the ember shows (at least faintly) from then on, even at ember 0
//   flame    0..1+: 0 before the catch, catchFlame at the catch, rising evenly with the bigger sticks to fedFlame
//            (to 1 if no breath follows them); a later breath lifts it up to breathLift of the rest of the way while
//            you blow; a finished fire is 1 + extraFuel * perExtraFuel
//   light    0..1: min(1, flame), for blending in the firelit painting
//   fuel     sticks added to the fire
import { stepKind, stepsOf, kindlingTapsOf, stackTapsOf, cutsOf } from './fireRules.js';

export function fireLook(f, cfg) {
  const L = cfg.look;
  const type = f.type ?? 'teepee';
  const steps = f.steps ?? stepsOf(cfg, type);
  const has = (step) => steps.includes(step);
  const allKindling = has('kindling') ? kindlingTapsOf(cfg, type) : 0;
  const allStack = has('stack') ? stackTapsOf(cfg) : 0;
  const allCuts = has('split') ? cutsOf(cfg, type) : 0;
  if (f.done) {
    const flame = 1 + (f.extraFuel ?? 0) * L.perExtraFuel;
    // A snapshot doesn't know how many sticks went in: base plus one per extra (only a fed fire has any).
    const fuel = has('feed') ? f.fuelAdded ?? f.fuel ?? L.doneBaseFuel + (f.extraFuel ?? 0) : 0;
    return { type, tinder: true, kindling: allKindling, stack: allStack, cuts: allCuts, twine: has('twine'), stood: true, hatchetOut: false, ember: 1, emberOn: true, flame, light: 1, fuel };
  }
  const idx = steps.indexOf(f.step);
  const past = (step) => has(step) && idx > steps.indexOf(step);
  const firstBreath = steps.find((s) => stepKind(s) === 'breath');
  const kindling = past('kindling') ? allKindling : f.kindlingPlaced ?? 0;
  const stack = past('stack') ? allStack : f.stacked ?? 0;
  const cuts = past('split') ? allCuts : f.cutsMade ?? 0;
  let ember = 0;
  let flame = 0;
  if (f.step === firstBreath) {
    const rounds = f.rounds ?? 1;
    const done = f.roundsDone ?? 0;
    ember = Math.min(1, Math.max(0, (done + Math.min(1, f.meter / f.catchAt)) / rounds));
    const held = cfg.types[type]?.breath?.roundFlames;
    if (rounds > 1 && held) {
      // The torch: a small flame held from the first catch, each blow kicking it up toward the next.
      if (done > 0) {
        const now = held[done - 1], next = held[done] ?? 1;
        flame = now + (next - now) * L.breathLift * Math.min(1, Math.max(0, f.meter / f.catchAt));
      }
    } else if (rounds > 1) {
      // The log cabin: each catch short of the last shows a small, struggling flicker.
      flame = L.catchFlame * L.puffFlame * (done / (rounds - 1));
    }
  }
  if (past(firstBreath)) {
    ember = 1;
    // The bigger sticks grow the flame toward fedFlame, or all the way if no breath comes after them.
    const feedAt = steps.indexOf('feed');
    const breathAfterFeed = feedAt >= 0 && steps.slice(feedAt + 1).some((s) => stepKind(s) === 'breath');
    const top = breathAfterFeed ? L.fedFlame : 1;
    const share = f.fuelTotal > 0 ? Math.min(1, f.fuelAdded / f.fuelTotal) : 1;
    flame = L.catchFlame + (top - L.catchFlame) * (feedAt >= 0 ? share : 0);
    // A later breath: the flame rises with the meter.
    if (stepKind(f.step) === 'breath') flame += (1 - flame) * L.breathLift * Math.min(1, Math.max(0, f.meter / f.catchAt));
  }
  return { type, tinder: past('tinder'), kindling, stack, cuts, twine: past('twine'), stood: !has('stand') || past('stand'), hatchetOut: !!f.hatchetOut, ember, emberOn: past('spark'), flame, light: Math.min(1, flame), fuel: f.fuelAdded ?? 0 };
}

// The flame numbers to play for the ring's settings: flameOrder 'similar' picks the similar order for the loop,
// 'video' gives null (play FLAME_KEYS), and a list of numbers is used as it is.
export function flameOrderOf(R) {
  if (R.flameOrder === 'similar') return R.similarOrder[R.flameLoop] ?? R.similarOrder.forward;
  return Array.isArray(R.flameOrder) ? R.flameOrder : null;
}

// The flame keys to play: `order` (flame numbers) or `keys`, then for 'pingpong' the same run back again without
// repeating either end, so the loop never jumps from the last frame to the first.
export function flameSequence(keys, order, loop) {
  const seq = order ? order.map((n) => `flame-${n}`) : [...keys];
  return loop === 'pingpong' && seq.length > 2 ? [...seq, ...seq.slice(1, -1).reverse()] : seq;
}

// How far (as a share of the frame's height) the wobble bends a painted flame sideways at height u (0 at the base,
// 1 at the tip) at `sec` seconds: waves travelling up the flame, growing towards the tip, none at the base.
export function wobbleShare(u, sec, w) {
  let x = 0;
  for (const [period, amp, along] of w.waves) x += amp * Math.sin(2 * Math.PI * (sec / period - u * along));
  return x * w.strength * Math.pow(Math.max(0, u), w.tipPow);
}

// How a fire being put out looks at heat h (1 burning, 0 cold; the user's description, 2026-12-17): the flames slow
// and fade into a small glowing heart, which shrinks to a little glowing centre and goes out at cold.
//   size        the painted flames' size, as a share of the burning fire's
//   flameAlpha  the painted flames' opacity, 1 while burning, 0 once only the heart is left
//   speed       how fast everything flickers and changes (1 burning)
//   glow        the soft glow round the fire, as a share of its burning brightness (0 at cold)
//   glowSize    the soft glow's size, as a share of its burning size
//   heart       the glowing heart's opacity, 0..1 (0 while burning and at cold)
//   heartSize   the heart's size, as a share of the burning flame's
export function dyingLook(h, d) {
  const k = (x) => Math.min(1, Math.max(0, x));
  const smooth = (x) => { const t = k(x); return t * t * (3 - 2 * t); };
  if (h <= 0) return { size: 0, flameAlpha: 0, speed: d.minSpeed, glow: 0, glowSize: 0, heart: 0, heartSize: d.heartMin };
  const flameAlpha = smooth((h - d.flamesGoneAt) / (d.flamesFullAt - d.flamesGoneAt));
  const out = smooth(h / d.glowOutBelow); // the glow and embers going out at the very end
  return {
    size: d.minSize + (1 - d.minSize) * h,
    flameAlpha,
    speed: d.minSpeed + (1 - d.minSpeed) * h,
    glow: out,
    glowSize: d.minGlowSize + (1 - d.minGlowSize) * h,
    heart: Math.pow(1 - flameAlpha, d.heartPow) * d.heartAlpha * out,
    heartSize: d.heartMin + (d.heartMax - d.heartMin) * k(h / d.heartShrinkFrom),
  };
}

// The flame frames whose textures loaded, in order, or null to use the stand-in flame.
export function pickFlames(keys, hasTexture) {
  const ok = keys.filter((k) => hasTexture(k));
  return ok.length ? ok : null;
}
