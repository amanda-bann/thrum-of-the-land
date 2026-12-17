// Pure rules for putting the fire out before leaving (first fire design, "Decided by
// the user after the builder check"). Dirt and water are taps; stir and feel are
// press-and-holds. Nothing can fail and nothing is timed against the player: letting
// go of a hold keeps its progress. The first feel finds warmth and sends you round
// again; the last round's feel finds it cold, and the fire is out.

const HOLD_STEPS = ['stir', 'feel'];

export function createPutOut() {
  return { step: 'dirt', round: 1, holding: false, held: 0, warmFelt: false, done: false };
}

// A tap: dirt, then water. False on the hold steps or once done.
export function putOutTap(p) {
  if (p.done) return false;
  if (p.step === 'dirt') { p.step = 'water'; return true; }
  if (p.step === 'water') { p.step = 'stir'; return true; }
  return false;
}

export function putOutHoldStart(p) {
  if (p.done || !HOLD_STEPS.includes(p.step)) return false;
  p.holding = true;
  return true;
}

// Letting go (finger lifted anywhere, app switched, window blurred): `held` is kept.
export function putOutHoldEnd(p) {
  p.holding = false;
}

export function putOutTick(p, cfg, dtSec) {
  if (p.done || !p.holding || !HOLD_STEPS.includes(p.step)) return;
  p.held += dtSec;
  if (p.step === 'stir') {
    if (p.held >= cfg.stirHoldSec) {
      p.step = 'feel';
      p.held = 0;
      p.holding = false; // feeling is its own press
    }
  } else if (p.held >= cfg.feelHoldSec) {
    p.held = 0;
    p.holding = false;
    if (p.round < cfg.rounds) {
      p.warmFelt = true;
      p.round += 1;
      p.step = 'dirt';
    } else {
      p.done = true;
    }
  }
}

// How hot the ring still is, from 1 (just started) down to 0 (exactly when done).
// It only ever falls: each round's four steps take an equal share, and the holds
// count partway as they're held.
export function heatOf(p, cfg) {
  if (p.done) return 0;
  const perRound = cfg.steps.length;
  const idx = cfg.steps.indexOf(p.step);
  const holdSec = p.step === 'stir' ? cfg.stirHoldSec : p.step === 'feel' ? cfg.feelHoldSec : 0;
  const partial = holdSec ? Math.min(p.held / holdSec, 1) : 0;
  const progress = (p.round - 1) * perRound + idx + partial;
  return Math.max(0, 1 - progress / (cfg.rounds * perRound));
}

// What the embers under the ash show (the user's heat check, option B, 2026-12-17): nothing while you shovel
// and pour; on the stir and feel steps, glowing embers in every round before the last ("still warm"), and grey
// ones in the last round (cold); nothing once it's out.
export function emberShow(p, cfg) {
  if (p.done || !HOLD_STEPS.includes(p.step)) return 'none';
  return p.round < cfg.rounds ? 'warm' : 'cold';
}
