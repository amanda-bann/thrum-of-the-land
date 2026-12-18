// The tea over the Swedish torch, as rules (no Phaser, so it's tested). Calm and can't fail: every step is one tap,
// except the wait for the water, which just takes time. The water never boils over: once hot it stays hot.
//   hang  - tap: the kettle (plain water; the tea bag waits in the cup, user 2026-12-18) goes on the black wire hook
//   swing - tap: the hook swings over the torch
//   heat  - wait TEA.heatSec; steam starts rising part way through (taps do nothing)
//   swingBack - tap: the hook swings back round its post, away from the fire, with the hot kettle on it (the user's
//           rule, 2026-12-18: the kettle is hot, so it's swung away from the fire before it's taken off the hook)
//   pour  - tap: the kettle comes off the hook only now, and pours the water into the cup, where it steeps to tea
//   drink - tap: drink; then it's done and the view rises to the stars
export const TEA_STEPS = ['hang', 'swing', 'heat', 'swingBack', 'pour', 'drink'];

export const createTea = () => ({ step: 'hang', heat: 0, done: false });

// A tap: moves on one step, or does nothing (while heating, or once done). Returns whether it moved on.
export function teaTap(t) {
  if (t.done || t.step === 'heat') return false;
  const i = TEA_STEPS.indexOf(t.step);
  if (i === TEA_STEPS.length - 1) { t.done = true; return true; }
  t.step = TEA_STEPS[i + 1];
  return true;
}

// Time passing: only the water heats. cfg: TEA (heatSec).
export function teaTick(t, cfg, dt) {
  if (t.step !== 'heat') return;
  t.heat = Math.min(1, t.heat + dt / cfg.heatSec);
  if (t.heat >= 1) t.step = 'swingBack';
}

// How much steam rises from the kettle, 0..1: none until steamFrom of the wait, full when hot, and it stays full
// (no boiling over). cfg: TEA (steamFrom).
export function steamOf(t, cfg) {
  if (t.step === 'hang' || t.step === 'swing') return 0;
  if (t.step !== 'heat') return 1;
  return Math.max(0, Math.min(1, (t.heat - cfg.steamFrom) / (1 - cfg.steamFrom)));
}

// Steeping (user, 2026-12-18): the kettle heats plain water, the tea bag waits in the cup, and once the water is in
// the cup it steeps to tea over TEA.steep.sec. steepShare: 0 (just poured, watery) .. 1 (tea), eased so it starts and
// settles softly. cfg: TEA.steep (sec).
export function steepShare(sec, cfg) {
  const f = Math.max(0, Math.min(1, sec / cfg.sec));
  return f * f * (3 - 2 * f);
}

// Mixes two 0xRRGGBB colours, share 0 (a) .. 1 (b), channel by channel.
export function mixColor(a, b, share) {
  const f = Math.max(0, Math.min(1, share));
  let out = 0;
  for (const s of [16, 8, 0]) {
    const ca = (a >> s) & 0xff, cb = (b >> s) & 0xff;
    out |= Math.round(ca + (cb - ca) * f) << s;
  }
  return out;
}

// The cup's surface as it steeps: the watery colour and see-through-ness at 0, the tea's at 1.
// look: { water, tea } colours; cfg: TEA.steep (waterAlpha, teaAlpha).
export function cupSurface(share, look, cfg) {
  const f = Math.max(0, Math.min(1, share));
  return { color: mixColor(look.water, look.tea, f), alpha: cfg.waterAlpha + (cfg.teaAlpha - cfg.waterAlpha) * f };
}

// Drinking, as a hand-off (user, 2026-12-18): the cup on the rock fades as it lifts, and only once it's gone does the
// held mug start up from below, so the two are never seen together. ms since the tap -> { cup: alpha 1..0, lift: 0..1
// of the cup's small lift, mug: 0..1 of the held mug's rise }. cfg: TEA.drink (fadeMs), riseMs: TEA.heldMug.riseMs.
export function drinkHandoff(ms, cfg, riseMs) {
  const c = Math.max(0, Math.min(1, ms / cfg.fadeMs));
  const m = Math.max(0, Math.min(1, (ms - cfg.fadeMs) / riseMs));
  return { cup: 1 - c, lift: c, mug: m };
}
