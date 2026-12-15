// Pure rules for the 5-step fire-building mini-game (SPEC.md "Area 1 in detail").
// None of the steps can fail outright: misses fizzle, overblowing dims the ember.

import { extras } from './state.js';

export const FIRE_STEPS = ['tinder', 'kindling', 'spark', 'breath', 'feed'];

export function createFire(game, rules, fire) {
  return {
    step: 'tinder',
    kindlingPlaced: 0,
    sweepPos: 0,
    sweepDir: 1,
    meter: 0,
    holding: false,
    mustRelease: false,
    fuelAdded: 0,
    fuelTotal: game.satchel.fuel,
    sparkWindow: fire.spark.windowBase + extras(game, rules, 'tinder') * fire.spark.windowPerExtraTinder,
    breathRate: fire.breath.fillPerSec,
    // Extra kindling catches sooner: a lower threshold means a longer window to let go.
    catchAt: fire.breath.catchAt - extras(game, rules, 'kindling') * fire.breath.catchWidenPerExtraKindling,
    extraFuel: extras(game, rules, 'fuel'),
    lastEvent: null, // 'placed' | 'fizzle' | 'caught' | 'dimmed' | 'short' | 'lit'
    done: false,
  };
}

// A tap on the fire ring (steps 1, 2, 3 and 5).
export function tap(f, fire) {
  if (f.done) return false;
  switch (f.step) {
    case 'tinder':
      f.step = 'kindling';
      f.lastEvent = 'placed';
      return true;
    case 'kindling':
      f.kindlingPlaced += 1;
      f.lastEvent = 'placed';
      if (f.kindlingPlaced >= fire.kindlingTaps) f.step = 'spark';
      return true;
    case 'spark': {
      const hit = Math.abs(f.sweepPos - fire.spark.target) <= f.sparkWindow / 2;
      f.lastEvent = hit ? 'caught' : 'fizzle';
      if (hit) f.step = 'breath';
      return hit;
    }
    case 'feed':
      f.fuelAdded += 1;
      f.lastEvent = 'placed';
      if (f.fuelAdded >= f.fuelTotal) {
        f.done = true;
        f.lastEvent = 'lit';
      }
      return true;
    default:
      return false;
  }
}

// Step 4: press and hold to breathe.
export function holdStart(f) {
  if (f.step !== 'breath' || f.mustRelease || f.done) return false;
  f.holding = true;
  return true;
}

export function holdEnd(f, fire) {
  if (f.step !== 'breath') return false;
  const was = f.holding;
  f.holding = false;
  f.mustRelease = false;
  if (!was) return false;
  if (f.meter >= f.catchAt) {
    f.step = 'feed';
    f.meter = 0;
    f.lastEvent = 'caught';
    return true;
  }
  f.lastEvent = 'short';
  return false;
}

export function tick(f, fire, dtSec) {
  if (f.done) return;
  if (f.step === 'spark') {
    f.sweepPos += f.sweepDir * fire.spark.sweepSpeed * dtSec;
    if (f.sweepPos >= 1) { f.sweepPos = 2 - f.sweepPos; f.sweepDir = -1; }
    if (f.sweepPos <= 0) { f.sweepPos = -f.sweepPos; f.sweepDir = 1; }
  } else if (f.step === 'breath') {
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
