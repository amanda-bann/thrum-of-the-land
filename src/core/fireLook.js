// What the fire looks like for its state (pure, tested): FireView draws from this.
// `f` is a fireRules fire (src/core/fireRules.js) or, for a finished fire remembered by the game state,
// the snapshot { done: true, extraFuel, fuel? }. `cfg` is FIRE from tuning.js.
//   tinder   the tinder bed is laid              kindling  twigs placed (0..kindlingTaps)
//   ember    0..1: before the spark 0, while breathing the meter's share of catchAt, after the catch 1
//   emberOn  the spark has caught: the ember shows (at least faintly) from then on, even at ember 0
//   flame    0..1+: 0 before the catch, catchFlame at the catch, rising evenly to 1 with fuel;
//            a finished fire is 1 + extraFuel * perExtraFuel
//   light    0..1: min(1, flame), for blending in the firelit painting
//   fuel     sticks added to the fire
import { FIRE_STEPS } from './fireRules.js';

export function fireLook(f, cfg) {
  const L = cfg.look;
  if (f.done) {
    const flame = 1 + (f.extraFuel ?? 0) * L.perExtraFuel;
    // A snapshot doesn't know how many sticks went in: base plus one per extra.
    const fuel = f.fuelAdded ?? f.fuel ?? L.doneBaseFuel + (f.extraFuel ?? 0);
    return { tinder: true, kindling: cfg.kindlingTaps, ember: 1, emberOn: true, flame, light: 1, fuel };
  }
  const idx = FIRE_STEPS.indexOf(f.step);
  const past = (step) => idx > FIRE_STEPS.indexOf(step);
  const kindling = past('kindling') ? cfg.kindlingTaps : f.kindlingPlaced;
  let ember = 0;
  let flame = 0;
  if (f.step === 'breath') ember = Math.min(1, Math.max(0, f.meter / f.catchAt));
  if (past('breath')) {
    ember = 1;
    const share = f.fuelTotal > 0 ? Math.min(1, f.fuelAdded / f.fuelTotal) : 1;
    flame = L.catchFlame + (1 - L.catchFlame) * share;
  }
  return { tinder: past('tinder'), kindling, ember, emberOn: past('spark'), flame, light: Math.min(1, flame), fuel: f.fuelAdded };
}

// The flame frames whose textures loaded, in order, or null to use the stand-in flame.
export function pickFlames(keys, hasTexture) {
  const ok = keys.filter((k) => hasTexture(k));
  return ok.length ? ok : null;
}
