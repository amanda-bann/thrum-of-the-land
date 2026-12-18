// The sound's numbers and pure logic (Phaser-free and Web Audio-free, so node can test it). The Web Audio side
// is src/shared/audio.js.
//
//   chordAt(step)            the chord bed's chord for a step (option A, the user's pick 2026-12-18)
//   fireLevelOf(fireView)    0..1, how loud the crackle is for a FireView as it looks now (flame x heat)
//   fireMix(level)           the crackle's gain and brightness for a level
//   starsFireLevel(l, rise)  the torch's crackle fading (not to zero) as the stars ending rises

export const AUDIO = {
  masterGain: 0.9,
  chime: { gain: 0.14, stepSec: 0.32, decaySec: 2.6 }, // the fireflies' dance chime (playChime), soft under the bed
  muteMs: 300, // the M key's fade
  bed: {
    gain: 0.4, // volume 80 on /dev/chords.html (its scale is vol / 100 x 0.5)
    fadeInSec: 4, // from the opening's tap
    chordSec: 16,
    crossfade: 0.4, // share of each chord spent crossfading into the next
    cutoffHz: 1133,
    filterQ: 0.4,
    wobbleHz: 0.05, // the filter's slow breathing
    wobbleDepthHz: 120,
    reverbSec: 3.5,
    wet: 0.45,
    dry: 0.7,
    detuneCents: [-7, 0, 7], // three voices per note
  },
  fire: {
    url: 'assets/audio/fire-crackle.m4a',
    maxGain: 0.5, // the crackle at a full fire
    curve: 0.8, // gain = maxGain x level^curve: a small fire is still heard
    darkHz: 900, // a tiny fire sounds small and muffled ..
    brightHz: 9000, // .. a full one bright
    smoothSec: 0.35, // time constant of the level's smoothing (in the audio thread)
    emberLevel: 0.06, // the glowing ember before the flame: a faint tick and hiss
    starsFade: 0.55, // share of the crackle gone once the stars ending has fully risen
    // Made in code if the recording can't be decoded: pops per second at a full fire, and the roar's gain.
    synthPopsPerSec: 9,
    synthRoar: 0.25,
  },
};

// Option A on /dev/chords.html: D major, Dmaj9 -> Gmaj7#11 with a Bm7 shadow now and then. MIDI notes, low and
// spread: root and fifth in the bass, the colour notes high and quiet.
export const CHORDS = [
  { name: 'Dmaj9', notes: [38, 45, 54, 57, 64] },
  { name: 'Gmaj7#11', notes: [43, 50, 59, 66, 73] },
  { name: 'Dmaj9', notes: [38, 45, 54, 57, 64] },
  { name: 'Gmaj7#11', notes: [43, 50, 59, 66, 73] },
  { name: 'Dmaj9', notes: [38, 45, 54, 57, 64] },
  { name: 'Bm7 (shadow)', notes: [35, 42, 50, 57, 62] },
];

export const midiToHz = (m) => 440 * 2 ** ((m - 69) / 12);
const clamp01 = (v) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));

// The chord for step n (0, 1, 2 ...) and how it fades in: the first over the bed's fade-in, the rest crossfading.
export function chordAt(step, B = AUDIO.bed) {
  const chord = CHORDS[((step % CHORDS.length) + CHORDS.length) % CHORDS.length];
  return { ...chord, fadeIn: step === 0 ? B.fadeInSec : B.chordSec * B.crossfade };
}

// One voice's level, as on the listening page: the bass pair louder (triangle), colour notes quieter (sawtooth).
export function voiceLevel(i, B = AUDIO.bed) {
  const level = (i < 2 ? 0.09 : 0.06) / (1 + Math.max(0, i - 2) * 0.5);
  return (level / B.detuneCents.length) * (i < 2 ? 1 : 0.6);
}

// How loud the fire is, from a FireView (src/shared/FireView.js): its eased flame (0 before the catch, 0.25 at the
// catch, 1 burning) times its heat (1 burning .. 0 cold while putting out). Before the flame, a lit ember gives a
// faint crackle. No view, or a cold one, is 0.
export function fireLevelOf(fv, F = AUDIO.fire) {
  if (!fv || fv.destroyed) return 0;
  const flame = clamp01(fv.shown?.flame ?? 0);
  const heat = clamp01(fv.heat?.now ?? 1);
  const ember = fv.look?.emberOn ? F.emberLevel * Math.max(0.3, clamp01(fv.look.ember)) : 0;
  return clamp01(Math.max(flame, ember) * heat);
}

export const starsFireLevel = (level, rise, F = AUDIO.fire) => clamp01(level) * (1 - F.starsFade * clamp01(rise));

// The crackle's gain and lowpass for a level.
export function fireMix(level, F = AUDIO.fire) {
  const l = clamp01(level);
  return {
    gain: l <= 0 ? 0 : F.maxGain * l ** F.curve,
    cutoffHz: F.darkHz * (F.brightHz / F.darkHz) ** l, // even steps in pitch, not Hz
  };
}

// Exponential smoothing toward a target over dt seconds (the same curve as AudioParam.setTargetAtTime).
export function approach(current, target, dtSec, tauSec) {
  if (tauSec <= 0) return target;
  return target + (current - target) * Math.exp(-dtSec / tauSec);
}
