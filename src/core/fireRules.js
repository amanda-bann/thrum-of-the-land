// Pure rules for the fire-building mini-game (SPEC.md "Area 1 in detail"; design 2026-12-18, section 1).
// None of the steps can fail outright: misses fizzle, overblowing dims the ember.
//
// Each fire type lists its steps in order (FIRE.types[type].steps); the fire moves through them and is done after
// the last. A step's kind says how it plays (stepKind): 'tinder' and 'kindling' are taps that lay pieces, 'spark'
// is a timed tap, 'breath' is press and hold (both of the teepee's blows), 'feed' is a tap per bigger stick.
// The log cabin and the Swedish torch add their own lists (and kinds) later.

import { extras } from './state.js';

// Steps whose kind isn't their own name.
const KIND = { breathMore: 'breath' };
export const stepKind = (step) => KIND[step] ?? step;

export const stepsOf = (fire, type = 'teepee') => fire.types[type].steps;

// Each breath step's meter settings: FIRE.breath, with any per-step overrides (FIRE[step], e.g. FIRE.breathMore).
// Extra kindling lowers catchAt, so there's a longer window to let go.
function breathSettings(game, rules, fire, step) {
  const b = { ...fire.breath, ...(step === 'breath' ? {} : fire[step]) };
  return { rate: b.fillPerSec, catchAt: b.catchAt - extras(game, rules, 'kindling') * fire.breath.catchWidenPerExtraKindling };
}

export function createFire(game, rules, fire, type = 'teepee') {
  const steps = stepsOf(fire, type);
  const breaths = {};
  for (const s of steps) if (stepKind(s) === 'breath') breaths[s] = breathSettings(game, rules, fire, s);
  const first = breaths[steps.find((s) => stepKind(s) === 'breath')] ?? breathSettings(game, rules, fire, 'breath');
  return {
    type,
    steps,
    step: steps[0],
    kindlingPlaced: 0,
    sweepPos: 0,
    sweepDir: 1,
    meter: 0,
    holding: false,
    mustRelease: false,
    fuelAdded: 0,
    fuelTotal: game.satchel.fuel,
    sparkWindow: fire.spark.windowBase + extras(game, rules, 'tinder') * fire.spark.windowPerExtraTinder,
    breaths,
    // The current breath's settings (the first breath's until a later one starts).
    breathRate: first.rate,
    catchAt: first.catchAt,
    extraFuel: extras(game, rules, 'fuel'),
    lastEvent: null, // 'placed' | 'fizzle' | 'caught' | 'dimmed' | 'short' | 'lit'
    done: false,
  };
}

// On to the next step in the fire's list, or done (lit) after the last.
function advance(f) {
  const i = f.steps.indexOf(f.step);
  if (i >= f.steps.length - 1) {
    f.done = true;
    f.lastEvent = 'lit';
    return;
  }
  f.step = f.steps[i + 1];
  if (stepKind(f.step) === 'breath') {
    const b = f.breaths[f.step];
    f.breathRate = b.rate;
    f.catchAt = b.catchAt;
    f.meter = 0;
    f.holding = false;
    f.mustRelease = false;
  }
}

// A tap on the fire ring (every step but the breaths).
export function tap(f, fire) {
  if (f.done) return false;
  switch (stepKind(f.step)) {
    case 'tinder':
      f.lastEvent = 'placed';
      advance(f);
      return true;
    case 'kindling':
      f.kindlingPlaced += 1;
      f.lastEvent = 'placed';
      if (f.kindlingPlaced >= fire.kindlingTaps) advance(f);
      return true;
    case 'spark': {
      const hit = Math.abs(f.sweepPos - fire.spark.target) <= f.sparkWindow / 2;
      f.lastEvent = hit ? 'caught' : 'fizzle';
      if (hit) advance(f);
      return hit;
    }
    case 'feed':
      f.fuelAdded += 1;
      f.lastEvent = 'placed';
      if (f.fuelAdded >= f.fuelTotal) advance(f);
      return true;
    default:
      return false;
  }
}

const breathing = (f) => stepKind(f.step) === 'breath';

// The breaths: press and hold.
export function holdStart(f) {
  if (!breathing(f) || f.mustRelease || f.done) return false;
  f.holding = true;
  return true;
}

export function holdEnd(f, fire) {
  if (!breathing(f) || f.done) return false;
  const was = f.holding;
  f.holding = false;
  f.mustRelease = false;
  if (!was) return false;
  if (f.meter >= f.catchAt) {
    f.meter = 0;
    f.lastEvent = 'caught';
    advance(f); // the last breath lights the fire ('lit')
    return true;
  }
  f.lastEvent = 'short';
  return false;
}

export function tick(f, fire, dtSec) {
  if (f.done) return;
  const kind = stepKind(f.step);
  if (kind === 'spark') {
    f.sweepPos += f.sweepDir * fire.spark.sweepSpeed * dtSec;
    if (f.sweepPos >= 1) { f.sweepPos = 2 - f.sweepPos; f.sweepDir = -1; }
    if (f.sweepPos <= 0) { f.sweepPos = -f.sweepPos; f.sweepDir = 1; }
  } else if (kind === 'breath') {
    if (f.holding) {
      f.meter += f.breathRate * dtSec;
      if (f.meter >= 1) {
        f.meter = fire.breath.dimTo; // the ember dims but never goes out
        f.holding = false;
        f.mustRelease = true;
        f.lastEvent = 'dimmed';
      }
    } else {
      f.meter = Math.max(0, f.meter - fire.breath.drainPerSec * dtSec);
    }
  }
}
