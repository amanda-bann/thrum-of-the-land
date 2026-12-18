// Dev-only listening page for the chord bed (the sound designer's shortlist, 2026-12-18): two options, made live
// with Web Audio, so the user can hear them before choosing. Not part of the game yet.
const OPTIONS = {
  d: {
    // MIDI notes, low and spread: root and fifth in the bass, the colour notes high and quiet.
    chords: [
      { name: 'Dmaj9', notes: [38, 45, 54, 57, 64] },
      { name: 'Gmaj7#11', notes: [43, 50, 59, 66, 73] },
      { name: 'Dmaj9', notes: [38, 45, 54, 57, 64] },
      { name: 'Gmaj7#11', notes: [43, 50, 59, 66, 73] },
      { name: 'Dmaj9', notes: [38, 45, 54, 57, 64] },
      { name: 'Bm7 (shadow)', notes: [35, 42, 50, 57, 62] },
    ],
  },
  c: {
    chords: [
      { name: 'C', notes: [36, 43, 52, 55, 60] },
      { name: 'F', notes: [41, 48, 57, 60, 65] },
    ],
  },
};
const DETUNE = [-7, 0, 7]; // cents: three voices per note, for a soft, wide pad
const FADE = 0.4; // share of each chord spent crossfading into the next

const $ = (id) => document.getElementById(id);
const freq = (m) => 440 * 2 ** ((m - 69) / 12);
let ctx, master, filter, reverbIn, playing = null, timer = null, step = 0, current = null;

// A soft room: a convolver fed by a generated, decaying noise burst.
function reverb(c) {
  const len = c.sampleRate * 3.5, buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.5;
  }
  const conv = c.createConvolver();
  conv.buffer = buf;
  return conv;
}

function setup() {
  if (ctx) return;
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = $('vol').value / 100 * 0.5;
  master.connect(ctx.destination);
  filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = Number($('cut').value);
  filter.Q.value = 0.4;
  // A very slow wobble on the filter, so the pad breathes.
  const lfo = ctx.createOscillator(), lfoGain = ctx.createGain();
  lfo.frequency.value = 0.05;
  lfoGain.gain.value = 120;
  lfo.connect(lfoGain).connect(filter.frequency);
  lfo.start();
  const rev = reverb(ctx), wet = ctx.createGain(), dry = ctx.createGain();
  wet.gain.value = 0.45; dry.gain.value = 0.7;
  filter.connect(dry).connect(master);
  filter.connect(rev).connect(wet).connect(master);
  reverbIn = filter;
}

// One chord: its own gain, faded in over `fadeIn` seconds; returns a stop(fadeOut) function.
function chord(notes, fadeIn) {
  const g = ctx.createGain(), now = ctx.currentTime;
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(1, now + fadeIn);
  g.connect(reverbIn);
  const oscs = [];
  notes.forEach((m, i) => {
    const level = (i < 2 ? 0.09 : 0.06) / (1 + Math.max(0, i - 2) * 0.5); // colour notes high and quiet
    for (const cents of DETUNE) {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = i < 2 ? 'triangle' : 'sawtooth';
      o.frequency.value = freq(m);
      o.detune.value = cents + (Math.random() - 0.5) * 3;
      og.gain.value = level / DETUNE.length * (o.type === 'sawtooth' ? 0.6 : 1);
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
  };
}

function next() {
  const opt = OPTIONS[playing];
  const sec = Number($('sec').value), fade = sec * FADE;
  const c = opt.chords[step % opt.chords.length];
  const stopPrev = current;
  current = chord(c.notes, step === 0 ? 4 : fade);
  if (stopPrev) stopPrev(fade);
  document.querySelector(`#opt-${playing} .now`).textContent = `now: ${c.name}`;
  step++;
  timer = setTimeout(next, sec * 1000);
}

function stop(fadeOut = 3) {
  clearTimeout(timer);
  if (current) current(fadeOut);
  current = null;
  for (const el of document.querySelectorAll('.opt')) { el.classList.remove('playing'); el.querySelector('.now').textContent = ''; }
  playing = null;
}

function play(key) {
  setup();
  ctx.resume();
  stop(2);
  playing = key;
  step = 0;
  $(`opt-${key}`).classList.add('playing');
  next();
}

$('opt-d').querySelector('.play').onclick = () => play('d');
$('opt-c').querySelector('.play').onclick = () => play('c');
$('stop').onclick = () => stop();
const show = () => { $('secV').textContent = $('sec').value; $('cutV').textContent = `${$('cut').value} Hz`; };
$('sec').oninput = show;
$('cut').oninput = () => { show(); if (filter) filter.frequency.setTargetAtTime(Number($('cut').value), ctx.currentTime, 0.5); };
$('vol').oninput = () => { if (master) master.gain.setTargetAtTime($('vol').value / 100 * 0.5, ctx.currentTime, 0.2); };
show();
