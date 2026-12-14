// Pure game rules: no Phaser here, so they can be unit-tested in Node.
// The scene calls these, then redraws from `state`.

export const STEPS = ['tinder', 'kindling', 'spark', 'breath', 'feed'];

export function createState(cfg) {
  return {
    viewId: cfg.world.startView,
    satchel: { tinder: 0, kindling: 0, fuel: 0, flint: 0 },
    taken: [],
    mode: 'explore', // explore | fire | won | lost
    missing: [], // roles shown as outlines at the ring
    message: '',
    fire: null,
  };
}

export const currentView = (state, cfg) => cfg.world.views[state.viewId];

export function visibleItems(state, cfg) {
  return currentView(state, cfg).items.filter((it) => !state.taken.includes(it.id));
}

export function move(state, cfg, dir) {
  if (state.mode !== 'explore') return false;
  const to = currentView(state, cfg).exits[dir];
  if (!to) return false;
  state.viewId = to;
  state.missing = [];
  state.message = '';
  return true;
}

export function gather(state, cfg, itemId) {
  if (state.mode !== 'explore') return false;
  const item = visibleItems(state, cfg).find((it) => it.id === itemId);
  if (!item) return false;
  state.taken.push(item.id);
  state.satchel[item.role] += 1;
  state.message = `Picked up ${item.id} (${item.role})`;
  return true;
}

export function missingRoles(state, cfg) {
  return cfg.rules.requiredRoles.filter((r) => state.satchel[r] < cfg.rules.minPerRole);
}

export function extras(state, cfg, role) {
  return Math.min(cfg.rules.extrasCap, Math.max(0, state.satchel[role] - cfg.rules.minPerRole));
}

export const sparkWindow = (state, cfg) =>
  cfg.fire.spark.windowBase + extras(state, cfg, 'tinder') * cfg.fire.spark.windowPerExtraTinder;

export const breathRate = (state, cfg) =>
  cfg.fire.breath.fillPerSec + extras(state, cfg, 'kindling') * cfg.fire.breath.fillPerExtraKindling;

// Tap on the fire ring: starts the fire, or advances the tap-driven steps.
export function tapRing(state, cfg) {
  if (state.mode === 'explore') {
    if (state.viewId !== cfg.world.fireView) return false;
    const missing = missingRoles(state, cfg);
    if (missing.length) {
      state.missing = missing;
      state.message = `Still need: ${missing.join(', ')}`;
      return false;
    }
    state.mode = 'fire';
    state.missing = [];
    state.fire = {
      step: 'tinder',
      kindlingPlaced: 0,
      sweepPos: 0,
      sweepDir: 1,
      meter: 0,
      holding: false,
      mustRelease: false,
      overblows: 0,
      fuelAdded: 0,
    };
    state.message = 'Tap the ring to lay the tinder bed';
    return true;
  }
  if (state.mode !== 'fire') return false;
  const f = state.fire;
  switch (f.step) {
    case 'tinder':
      f.step = 'kindling';
      state.message = `Tap to lean kindling (0/${cfg.fire.kindlingTaps})`;
      return true;
    case 'kindling':
      f.kindlingPlaced += 1;
      if (f.kindlingPlaced >= cfg.fire.kindlingTaps) {
        f.step = 'spark';
        state.message = 'Tap when the spark crosses the green zone';
      } else {
        state.message = `Tap to lean kindling (${f.kindlingPlaced}/${cfg.fire.kindlingTaps})`;
      }
      return true;
    case 'spark': {
      const hit = Math.abs(f.sweepPos - cfg.fire.spark.target) <= sparkWindow(state, cfg) / 2;
      if (hit) {
        f.step = 'breath';
        state.message = 'Hold to breathe. Let go in the green band.';
      } else {
        state.message = 'The spark fizzled. Try again.';
      }
      return hit;
    }
    case 'feed':
      f.fuelAdded += 1;
      if (f.fuelAdded >= state.satchel.fuel) {
        state.mode = 'won';
        state.message = 'The fire is lit.';
      } else {
        state.message = `Feed the flame (${f.fuelAdded}/${state.satchel.fuel})`;
      }
      return true;
    default:
      return false;
  }
}

export function holdStart(state) {
  const f = state.fire;
  if (state.mode !== 'fire' || f.step !== 'breath' || f.mustRelease) return false;
  f.holding = true;
  return true;
}

export function holdEnd(state, cfg) {
  const f = state.fire;
  if (state.mode !== 'fire' || f.step !== 'breath') return false;
  const wasHolding = f.holding;
  f.holding = false;
  f.mustRelease = false;
  if (!wasHolding) return false;
  if (f.meter >= cfg.fire.breath.catchAt) {
    f.step = 'feed';
    f.meter = 0;
    state.message = `The ember caught! Tap to feed the flame (0/${state.satchel.fuel})`;
    return true;
  }
  state.message = 'Not enough breath yet. Hold a little longer.';
  return false;
}

// Advance time-driven parts: the spark sweep and the breath meter.
export function tick(state, cfg, dtSec) {
  if (state.mode !== 'fire') return;
  const f = state.fire;
  if (f.step === 'spark') {
    f.sweepPos += f.sweepDir * cfg.fire.spark.sweepSpeed * dtSec;
    if (f.sweepPos >= 1) { f.sweepPos = 2 - f.sweepPos; f.sweepDir = -1; }
    if (f.sweepPos <= 0) { f.sweepPos = -f.sweepPos; f.sweepDir = 1; }
  } else if (f.step === 'breath') {
    const b = cfg.fire.breath;
    if (f.holding) {
      f.meter += breathRate(state, cfg) * dtSec;
      if (f.meter >= 1) {
        f.overblows += 1;
        f.meter = b.dimTo;
        f.holding = false;
        f.mustRelease = true;
        if (cfg.rules.loseEnabled && f.overblows >= b.maxOverblows) {
          state.mode = 'lost';
          state.message = 'The ember went out.';
        } else {
          const left = cfg.rules.loseEnabled ? ` (${b.maxOverblows - f.overblows} left)` : '';
          state.message = `Too much! The ember dims${left}. Let go and try again.`;
        }
      }
    } else {
      f.meter = Math.max(0, f.meter - b.drainPerSec * dtSec);
    }
  }
}
