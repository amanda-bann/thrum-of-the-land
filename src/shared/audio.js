// The game's sound: ONE Web Audio graph for the whole game (a module singleton, living across scenes).
//
//   startAudio({ muted, onMuteChange })  from the opening's tap (the browser's audio unlock): makes or resumes the
//                                        AudioContext and fades the chord bed in over ~4 s. Safe to call again.
//   setFire(level)                       0..1, the crackle follows it smoothly (0 = silent). Scenes call it from
//                                        update() with fireLevelOf(fireView) (src/core/audioRules.js).
//   setMuted(m) / toggleMute()           the M key does this too; muting fades the master out.
//
// The graph: chord bed (pads -> lowpass with a slow wobble -> dry + generated reverb) -> bed gain -> master;
// fire crackle (a CC0 recording looped, or made in code if it can't be decoded) -> lowpass -> fire gain -> master.
// The tab hidden suspends the context; shown again resumes it. The numbers live in AUDIO (src/core/audioRules.js).
import { AUDIO, chordAt, voiceLevel, fireMix, approach, midiToHz } from '../core/audioRules.js';

const B = AUDIO.bed, F = AUDIO.fire;
let ctx = null, master = null, bedGain = null, bedIn = null;
let fireGain = null, fireFilter = null, fireIn = null;
let muted = false, onMuteChange = null;
let step = 0, chordTimer = null, stopChord = null;
let synth = null; // the made-in-code crackle, only if the recording failed
const fire = { target: 0, level: 0, at: 0, sent: -1 };

// --- the chord bed (ported from /dev/chords.js, option A) -----------------------

function reverb() {
  const len = Math.floor(ctx.sampleRate * B.reverbSec), buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.5;
  }
  const conv = ctx.createConvolver();
  conv.buffer = buf;
  return conv;
}

function buildBed() {
  bedGain = ctx.createGain();
  bedGain.gain.value = 0;
  bedGain.connect(master);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = B.cutoffHz;
  filter.Q.value = B.filterQ;
  const lfo = ctx.createOscillator(), lfoGain = ctx.createGain();
  lfo.frequency.value = B.wobbleHz;
  lfoGain.gain.value = B.wobbleDepthHz;
  lfo.connect(lfoGain).connect(filter.frequency);
  lfo.start();
  const wet = ctx.createGain(), dry = ctx.createGain();
  wet.gain.value = B.wet;
  dry.gain.value = B.dry;
  filter.connect(dry).connect(bedGain);
  filter.connect(reverb()).connect(wet).connect(bedGain);
  bedIn = filter;
}

// One chord: its own gain fading in; returns stop(fadeOut).
function chord(notes, fadeIn) {
  const g = ctx.createGain(), now = ctx.currentTime;
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(1, now + fadeIn);
  g.connect(bedIn);
  const oscs = [];
  notes.forEach((m, i) => {
    for (const cents of B.detuneCents) {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = i < 2 ? 'triangle' : 'sawtooth';
      o.frequency.value = midiToHz(m);
      o.detune.value = cents + (Math.random() - 0.5) * 3;
      og.gain.value = voiceLevel(i);
      o.connect(og).connect(g);
      o.start(now);
      oscs.push(o);
    }
  });
  return (fadeOut) => {
    const t = ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(0, t + fadeOut);
    oscs.forEach((o) => o.stop(t + fadeOut + 0.1));
    oscs[0].onended = () => g.disconnect();
  };
}

function nextChord() {
  chordTimer = setTimeout(nextChord, B.chordSec * 1000);
  if (ctx.state !== 'running') return; // hidden or not yet unlocked: don't pile up chords
  const c = chordAt(step);
  const prev = stopChord;
  stopChord = chord(c.notes, c.fadeIn);
  if (prev) prev(B.chordSec * B.crossfade);
  step++;
}

// --- the fire crackle ---------------------------------------------------------------

function buildFire() {
  fireGain = ctx.createGain();
  fireGain.gain.value = 0;
  fireFilter = ctx.createBiquadFilter();
  fireFilter.type = 'lowpass';
  fireFilter.frequency.value = F.darkHz;
  fireFilter.connect(fireGain).connect(master);
  fireIn = fireFilter;
  fetch(F.url)
    .then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); })
    .then((data) => ctx.decodeAudioData(data))
    .then((buf) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true; // the file's ends are crossfaded into each other
      src.connect(fireIn);
      src.start(0, Math.random() * buf.duration);
    })
    .catch((err) => { console.warn('fire crackle recording unavailable, making it in code:', err?.message ?? err); startSynthCrackle(); });
}

// Made in code: a soft roar of brown noise, plus short band-passed noise pops of varied pitch and loudness.
function startSynthCrackle() {
  const sr = ctx.sampleRate;
  const brown = ctx.createBuffer(1, sr * 4, sr), d = brown.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
  const pop = ctx.createBuffer(1, Math.floor(sr * 0.03), sr), p = pop.getChannelData(0);
  for (let i = 0; i < p.length; i++) p[i] = (Math.random() * 2 - 1) * (1 - i / p.length) ** 3;
  const roar = ctx.createBufferSource(), roarGain = ctx.createGain();
  roar.buffer = brown;
  roar.loop = true;
  roarGain.gain.value = F.synthRoar;
  roar.connect(roarGain).connect(fireIn);
  roar.start();
  synth = { pop, timer: setInterval(() => {
    if (ctx.state !== 'running' || fire.level < 0.01) return;
    const n = F.synthPopsPerSec * fire.level * 0.1; // pops expected in this 100 ms
    for (let k = 0; k < 3; k++) {
      if (Math.random() >= n / 3) continue;
      const t = ctx.currentTime + Math.random() * 0.1;
      const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = pop;
      s.playbackRate.value = 0.5 + Math.random() * 1.5;
      bp.type = 'bandpass';
      bp.frequency.value = 800 + Math.random() * 4000;
      bp.Q.value = 1 + Math.random() * 3;
      g.gain.value = 0.3 + Math.random() * 1.2;
      s.connect(bp).connect(g).connect(fireIn);
      s.onended = () => g.disconnect();
      s.start(t);
    }
  }, 100) };
}

// --- public ------------------------------------------------------------------------

export function startAudio(opts = {}) {
  if (opts.onMuteChange) onMuteChange = opts.onMuteChange;
  if (opts.muted) muted = true;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return;
  if (ctx) { if (!document.hidden) ctx.resume(); return; }
  try {
    ctx = new AC();
  } catch (err) {
    console.warn('no Web Audio:', err);
    return;
  }
  master = ctx.createGain();
  master.gain.value = muted ? 0 : AUDIO.masterGain;
  master.connect(ctx.destination);
  buildBed();
  buildFire();
  ctx.resume();
  const t = ctx.currentTime;
  bedGain.gain.setValueAtTime(0, t);
  bedGain.gain.linearRampToValueAtTime(B.gain, t + B.fadeInSec);
  // The first chord starts once the context runs (at once after a tap; a moment later on some browsers).
  const begin = () => { if (!chordTimer) nextChord(); };
  if (ctx.state === 'running') begin();
  else ctx.addEventListener('statechange', function go() { if (ctx.state === 'running') { ctx.removeEventListener('statechange', go); begin(); } });
  if (fire.target > 0) applyFire(true);
}

function applyFire(force = false) {
  if (!ctx) return;
  const now = ctx.currentTime;
  fire.level = approach(fire.level, fire.target, Math.max(0, now - fire.at), F.smoothSec);
  fire.at = now;
  if (!force && Math.abs(fire.target - fire.sent) < 0.004) return; // no change: don't touch the params
  fire.sent = fire.target;
  const mix = fireMix(fire.target);
  fireGain.gain.setTargetAtTime(mix.gain, now, F.smoothSec);
  fireFilter.frequency.setTargetAtTime(mix.cutoffHz, now, F.smoothSec);
}

export function setFire(level) {
  fire.target = Math.max(0, Math.min(1, Number.isFinite(level) ? level : 0));
  applyFire();
}

export function setMuted(m) {
  muted = !!m;
  if (ctx) master.gain.setTargetAtTime(muted ? 0 : AUDIO.masterGain, ctx.currentTime, AUDIO.muteMs / 3000);
  onMuteChange?.(muted);
  return muted;
}

// A soft chime for the fireflies' dance (the user, 2026-12-18): a few bell-like notes rising through the chords' key
// (D major pentatonic), each a pure tone with a quiet octave overtone, a quick swell and a long fade. Made in code.
export function playChime() {
  if (!ctx || ctx.state !== 'running') return;
  const notes = [74, 78, 81, 83, 86]; // D5 F#5 A5 B5 D6 (MIDI)
  const t0 = ctx.currentTime + 0.05;
  const out = ctx.createGain();
  out.gain.value = AUDIO.chime.gain;
  out.connect(master);
  notes.forEach((m, i) => {
    const t = t0 + i * AUDIO.chime.stepSec + (Math.random() - 0.5) * 0.04;
    for (const [mult, level] of [[1, 1], [2, 0.18]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = 440 * 2 ** ((m - 69) / 12) * mult;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(level, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + AUDIO.chime.decaySec);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + AUDIO.chime.decaySec + 0.1);
    }
  });
  setTimeout(() => out.disconnect(), (notes.length * AUDIO.chime.stepSec + AUDIO.chime.decaySec + 0.5) * 1000);
}

export const toggleMute = () => setMuted(!muted);
export const isMuted = () => muted;

// For checking in the browser console (and the headless check): window.__audio.debug().
function debug() {
  return {
    state: ctx?.state ?? 'none', muted, master: master?.gain.value ?? 0, bed: bedGain?.gain.value ?? 0,
    fireTarget: fire.target, fireLevel: fire.level, fireGain: fireGain?.gain.value ?? 0, chordStep: step,
    crackle: synth ? 'made in code' : 'recording',
  };
}

if (typeof window !== 'undefined') {
  // The M key mutes and unmutes (there's no top bar in the jam build).
  window.addEventListener('keydown', (e) => {
    if ((e.key === 'm' || e.key === 'M') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) toggleMute();
  });
  // Any later tap or key also resumes the context, for browsers that want the gesture itself.
  const nudge = () => { if (ctx && ctx.state === 'suspended' && !document.hidden) ctx.resume(); };
  window.addEventListener('pointerdown', nudge);
  window.addEventListener('keydown', nudge);
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else ctx.resume();
  });
  window.__audio = { debug, start: startAudio, setFire, toggleMute };
}
