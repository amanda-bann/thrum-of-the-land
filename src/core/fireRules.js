// Pure rules for the fire-building mini-game (SPEC.md "Area 1 in detail"; design 2026-12-18, section 1).
// None of the steps can fail outright: misses fizzle, overblowing dims the ember.
//
// Each fire type lists its steps in order (FIRE.types[type].steps); the fire moves through them and is done after
// the last. A step's kind says how it plays (stepKind): 'tinder' and 'kindling' are taps that lay pieces, 'spark'
// is a timed tap, 'breath' is press and hold (both of the teepee's blows), 'feed' is a tap per bigger stick.
// The log cabin adds 'stack' (a tap per straight stick, FIRE.view.cabin.slots) and the Swedish torch 'split' (a tap
// on the hatchet, then a tap on the log per cut; tap(f, fire, on) says what was tapped) and 'twine' (one tap binds
// the split pieces together). The torch starts with 'stand': its log lies beside the ring and a tap on it ('log')
// stands it on end in the ring (the user's playtest, 2026-12-18). A type may override
// kindlingTaps, spark and breath (FIRE.types[type]); its breath's `rounds` is how many catches it needs before it
// takes (the log cabin struggles for air: each catch short of the last is a 'puff' that brightens the ember; the torch
// holds a small flame after its first catch and each puff kicks it up, fireLook).

import { extras } from './state.js';

// Steps whose kind isn't their own name.
const KIND = { breathMore: 'breath' };
export const stepKind = (step) => KIND[step] ?? step;

export const stepsOf = (fire, type = 'teepee') => fire.types[type].steps;

// Each breath step's meter settings: FIRE.breath, with any per-step overrides (FIRE[step], e.g. FIRE.breathMore).
// Extra kindling lowers catchAt, so there's a longer window to let go.
// The type's own breath settings (FIRE.types[type].breath) apply to its 'breath' step.
function breathSettings(game, rules, fire, step, type) {
  const own = step === 'breath' ? fire.types[type]?.breath : fire[step];
  const b = { ...fire.breath, ...own };
  return {
    rate: b.fillPerSec,
    catchAt: b.catchAt - extras(game, rules, 'kindling') * fire.breath.catchWidenPerExtraKindling,
    rounds: b.rounds ?? 1,
  };
}

// How many kindling taps a type's kindling step takes (the log cabin's quick core is one).
export const kindlingTapsOf = (fire, type = 'teepee') => fire.types[type]?.kindlingTaps ?? fire.kindlingTaps;
// How many straight sticks the log cabin stacks: one per slot.
export const stackTapsOf = (fire) => fire.view.cabin.slots.length;
// How many cuts split the Swedish torch's log.
export const cutsOf = (fire, type = 'torch') => fire.types[type]?.cuts ?? 0;

export function createFire(game, rules, fire, type = 'teepee') {
  const steps = stepsOf(fire, type);
  const breaths = {};
  for (const s of steps) if (stepKind(s) === 'breath') breaths[s] = breathSettings(game, rules, fire, s, type);
  const first = breaths[steps.find((s) => stepKind(s) === 'breath')] ?? breathSettings(game, rules, fire, 'breath', type);
  const spark = { ...fire.spark, ...fire.types[type]?.spark };
  const feeds = steps.includes('feed');
  return {
    type,
    steps,
    step: steps[0],
    kindlingTaps: kindlingTapsOf(fire, type),
    stackTaps: steps.includes('stack') ? stackTapsOf(fire) : 0,
    cuts: cutsOf(fire, type),
    kindlingPlaced: 0,
    stacked: 0, // the log cabin's straight sticks laid
    cutsMade: 0, // the Swedish torch's cuts
    hatchetOut: false, // the hatchet is in hand (between its tap and the last cut)
    roundsDone: 0, // catches so far in this breath (the log cabin needs several)
    sweepPos: 0,
    sweepDir: 1,
    meter: 0,
    holding: false,
    mustRelease: false,
    fuelAdded: 0,
    fuelTotal: feeds ? Math.max(fire.minFeedSticks ?? 1, game.satchel.fuel) : 0, // at least three bigger sticks (the user, 2026-12-18)
    sparkWindow: spark.windowBase + extras(game, rules, 'tinder') * spark.windowPerExtraTinder,
    breaths,
    // The current breath's settings (the first breath's until a later one starts).
    breathRate: first.rate,
    catchAt: first.catchAt,
    rounds: first.rounds,
    extraFuel: feeds ? extras(game, rules, 'fuel') : 0, // only a fed fire grows with extra fuel
    lastEvent: null, // 'placed' | 'fizzle' | 'caught' | 'puff' | 'dimmed' | 'short' | 'hatchet' | 'cut' | 'nudge' | 'lit'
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
    f.rounds = b.rounds;
    f.roundsDone = 0;
    f.meter = 0;
    f.holding = false;
    f.mustRelease = false;
  }
}

// A tap (every step but the breaths). `on` is what was tapped, where it matters: the Swedish torch's stand takes a
// tap on the lying 'log', and its split a tap on the 'hatchet' first, then one on the 'log' per cut; anything else
// there is a 'nudge' (nothing happens).
export function tap(f, fire, on) {
  if (f.done) return false;
  switch (stepKind(f.step)) {
    case 'tinder':
      f.lastEvent = 'placed';
      advance(f);
      return true;
    case 'stand': // the Swedish torch's log, set on end in the ring
      if (on !== 'log') {
        f.lastEvent = 'nudge';
        return false;
      }
      f.lastEvent = 'placed';
      advance(f);
      return true;
    case 'twine': // the Swedish torch's four pieces, bound together
      f.lastEvent = 'placed';
      advance(f);
      return true;
    case 'kindling':
      f.kindlingPlaced += 1;
      f.lastEvent = 'placed';
      if (f.kindlingPlaced >= f.kindlingTaps) advance(f);
      return true;
    case 'stack':
      f.stacked += 1;
      f.lastEvent = 'placed';
      if (f.stacked >= f.stackTaps) advance(f);
      return true;
    case 'split':
      if (on !== (f.hatchetOut ? 'log' : 'hatchet')) {
        f.lastEvent = 'nudge';
        return false;
      }
      if (!f.hatchetOut) {
        f.hatchetOut = true;
        f.lastEvent = 'hatchet';
        return true;
      }
      f.cutsMade += 1;
      f.lastEvent = 'cut';
      if (f.cutsMade >= f.cuts) {
        f.hatchetOut = false; // put away
        advance(f);
      }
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
    f.roundsDone += 1;
    if (f.roundsDone < f.rounds) {
      f.lastEvent = 'puff'; // it caught, but not enough air yet: breathe again
      return true;
    }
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
