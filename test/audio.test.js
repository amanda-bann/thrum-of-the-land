import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AUDIO, CHORDS, chordAt, voiceLevel, fireLevelOf, fireMix, starsFireLevel, approach, midiToHz } from '../src/core/audioRules.js';

test('the chord bed is option A: D major, Dmaj9 and Gmaj7#11 with a Bm7 shadow, 16 s a chord at 1133 Hz', () => {
  assert.deepEqual(CHORDS.map((c) => c.name), ['Dmaj9', 'Gmaj7#11', 'Dmaj9', 'Gmaj7#11', 'Dmaj9', 'Bm7 (shadow)']);
  assert.equal(AUDIO.bed.chordSec, 16);
  assert.equal(AUDIO.bed.cutoffHz, 1133);
  assert.equal(AUDIO.bed.gain, 0.4); // volume 80 on the listening page
  assert.equal(Math.round(midiToHz(38) * 100) / 100, 73.42); // D2
});

test('chords cycle, the first fades in with the bed and the rest crossfade', () => {
  assert.equal(chordAt(0).name, 'Dmaj9');
  assert.equal(chordAt(0).fadeIn, AUDIO.bed.fadeInSec);
  assert.equal(chordAt(1).name, 'Gmaj7#11');
  assert.equal(chordAt(1).fadeIn, 16 * 0.4);
  assert.equal(chordAt(5).name, 'Bm7 (shadow)');
  assert.equal(chordAt(6).name, 'Dmaj9');
  assert.equal(chordAt(6).notes, CHORDS[0].notes);
});

test('the bass voices are louder than the colour notes, which get quieter going up', () => {
  assert.ok(voiceLevel(0) > voiceLevel(2));
  assert.ok(voiceLevel(2) > voiceLevel(3));
  assert.ok(voiceLevel(3) > voiceLevel(4));
});

const fv = (flame, heat = 1, look = {}) => ({ shown: { flame }, heat: { now: heat }, look });

test('the fire level: silent with no fire, faint at the ember, rising from the catch, full while burning', () => {
  assert.equal(fireLevelOf(null), 0);
  assert.equal(fireLevelOf(fv(0)), 0);
  const ember = fireLevelOf(fv(0, 1, { emberOn: true, ember: 1 }));
  assert.ok(ember > 0 && ember < 0.1);
  assert.equal(fireLevelOf(fv(0.25)), 0.25);
  assert.equal(fireLevelOf(fv(1)), 1);
  assert.equal(fireLevelOf(fv(1.4)), 1); // extra fuel doesn't go past full
  assert.equal(fireLevelOf({ ...fv(1), destroyed: true }), 0);
});

test('putting it out: the level falls with the heat, to 0 when cold', () => {
  assert.equal(fireLevelOf(fv(1, 0.5)), 0.5);
  assert.equal(fireLevelOf(fv(1, 0)), 0);
  assert.equal(fireLevelOf(fv(1, 0, { emberOn: true, ember: 1 })), 0);
});

test('the stars ending fades the crackle gently, never to zero', () => {
  assert.equal(starsFireLevel(1, 0), 1);
  const top = starsFireLevel(1, 1);
  assert.ok(top > 0.3 && top < 0.6);
  assert.ok(starsFireLevel(1, 0.5) > top);
});

test('the crackle mix: 0 is silent, louder and brighter as the level rises', () => {
  assert.equal(fireMix(0).gain, 0);
  assert.equal(fireMix(1).gain, AUDIO.fire.maxGain);
  assert.ok(fireMix(0.25).gain > 0.25 * AUDIO.fire.maxGain); // a small fire is still heard
  assert.ok(fireMix(0.25).cutoffHz < fireMix(1).cutoffHz);
  assert.equal(Math.round(fireMix(0).cutoffHz), AUDIO.fire.darkHz);
  assert.equal(Math.round(fireMix(1).cutoffHz), AUDIO.fire.brightHz);
});

test('smoothing approaches the target without overshooting', () => {
  let v = 0;
  for (let i = 0; i < 10; i++) {
    const next = approach(v, 1, 0.05, 0.35);
    assert.ok(next > v && next < 1);
    v = next;
  }
  assert.ok(approach(0, 1, 5, 0.35) > 0.999);
  assert.equal(approach(0.3, 1, 0.1, 0), 1);
});
