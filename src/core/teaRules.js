// The tea over the Swedish torch, as rules (no Phaser, so it's tested). Calm and can't fail: every step is one tap,
// except the wait for the water, which just takes time. The water never boils over: once hot it stays hot.
//   hang  - tap: the kettle (a tea bag already in it, its tag hanging out) goes on the black wire hook
//   swing - tap: the hook swings over the torch
//   heat  - wait TEA.heatSec; steam starts rising part way through (taps do nothing)
//   swingBack - tap: the hook swings back round its post, away from the fire, with the hot kettle on it (the user's
//           rule, 2026-12-18: the kettle is hot, so it's swung away from the fire before it's taken off the hook)
//   pour  - tap: the kettle comes off the hook only now, and pours into the cup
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
