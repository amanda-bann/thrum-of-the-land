import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveViewArt, exitRect, clearingRect, artImages, FIRE_PIECE, FIRE_PIECE_KEYS, fireArtImages, onwardDir, wispRest, exitLook, exitGlowScale } from '../src/shared/viewArt.js';
import { LAYOUT, WISP } from '../src/config/tuning.js';
import { WORLD } from '../src/data/world.js';

test('no art, or a missing background, means greybox', () => {
  assert.equal(resolveViewArt({ id: 'v' }, () => true), null);
  assert.equal(resolveViewArt({ id: 'v', art: { key: 'k' } }, () => false), null);
});

test('the front cut-out is used only if it loaded', () => {
  const v = { art: { key: 'k', front: true } };
  assert.deepEqual(resolveViewArt(v, () => true), { bg: 'k', front: 'k-front' });
  assert.deepEqual(resolveViewArt(v, (k) => k === 'k'), { bg: 'k', front: null });
});

test('a lit clearing uses the firelit images, falling back to unlit', () => {
  const v = { art: { key: 'k', front: true, lit: true } };
  assert.deepEqual(resolveViewArt(v, () => true, true), { bg: 'k-lit', front: 'k-lit-front' });
  assert.deepEqual(resolveViewArt(v, (k) => !k.includes('lit'), true), { bg: 'k', front: 'k-front' });
  assert.deepEqual(resolveViewArt({ art: { key: 'k' } }, () => true, true), { bg: 'k', front: null });
});

test('art exits and target override the layout', () => {
  const v = { art: { key: 'k', target: { x: 1, y: 2, w: 3, h: 4 }, exits: { forward: { x: 5, y: 6, w: 7, h: 8 } } } };
  assert.deepEqual(exitRect(v, 'forward'), { x: 5, y: 6, w: 7, h: 8 });
  assert.deepEqual(exitRect(v, 'back'), LAYOUT.exits.back);
  assert.deepEqual(clearingRect(v), { x: 1, y: 2, w: 3, h: 4 });
  assert.deepEqual(clearingRect({}), LAYOUT.clearingTarget);
});

test('artImages lists each background once', () => {
  assert.deepEqual(artImages(WORLD), [
    { key: 'a1-edge', url: 'assets/art/a1-edge.jpg' },
    ...['a1-path', 'a1-fir', 'a1-glade', 'a1-stream', 'a1-hollow'].map((key) => ({ key, url: `assets/art/${key}.jpg` })),
    { key: 'a1-clearing', url: 'assets/art/a1-clearing.jpg' },
    { key: 'a1-clearing-lit', url: 'assets/art/a1-clearing-lit.jpg' },
  ]);
});

test('the named fire pieces are the piece keys, and Boot preloads each fire image once as a png', () => {
  assert.deepEqual(Object.values(FIRE_PIECE), FIRE_PIECE_KEYS);
  const imgs = fireArtImages();
  assert.equal(new Set(imgs.map((i) => i.key)).size, imgs.length);
  for (const k of FIRE_PIECE_KEYS) assert.ok(imgs.some((i) => i.key === k && i.url === `assets/art/${k}.png`), k);
});

test('the onward exit is the unlock direction, only once it is open', () => {
  const v = { unlock: { dir: 'forward', to: 'x', requires: 'flame' } };
  assert.equal(onwardDir(v, { back: 'p', forward: 'x' }), 'forward');
  assert.equal(onwardDir(v, { back: 'p' }), null); // still locked
  assert.equal(onwardDir(v, {}), null); // the fire is burning: no exits
  assert.equal(onwardDir({}, { back: 'p' }), null); // no unlock on this view
});

test("the first clearing's onward exit is forward, not the way back", () => {
  assert.equal(onwardDir(WORLD.views['a1-clearing'], { back: 'a1-path', forward: 'a2-start' }), 'forward');
});

test('the wisp waits at the painting\'s own spot, else the usual rest', () => {
  assert.deepEqual(wispRest({ art: { key: 'k', wisp: { x: 900, y: 420 } } }), { x: 900, y: 420 });
  assert.deepEqual(wispRest({ art: { key: 'k' } }), { x: WISP.restX, y: WISP.restY });
  assert.deepEqual(wispRest({}), { x: WISP.restX, y: WISP.restY });
});

test('exits on painted views glow faintly, the way on strongly; greybox views keep their boxes', () => {
  assert.equal(exitLook(true, 'forward', 'forward'), 'glow');
  assert.equal(exitLook(true, 'back', 'forward'), 'faint');
  assert.equal(exitLook(true, 'left', null), 'faint');
  assert.equal(exitLook(false, 'left', null), 'box');
});

test('exit glows are ovals, wider than tall, and breathe in both directions together', () => {
  for (const w of [LAYOUT.wayOn, LAYOUT.exitGlow]) {
    const s = exitGlowScale(w, 100);
    assert.ok(w.aspect >= 1.5 && w.aspect <= 2, 'about 1.6-1.8 : 1');
    assert.ok(Math.abs(s.x / s.y - w.aspect) < 1e-9);
    assert.equal(s.y, w.radius / 100); // the height keeps the radius; the width stretches
    const p = exitGlowScale(w, 100, 1 + w.pulseScale);
    assert.ok(Math.abs(p.x / s.x - (1 + w.pulseScale)) < 1e-9 && Math.abs(p.y / s.y - (1 + w.pulseScale)) < 1e-9);
  }
  // Without an aspect, round as before.
  assert.deepEqual(exitGlowScale({ radius: 50 }, 100), { x: 0.5, y: 0.5 });
});

test('exit glows are clearly visible on a phone (the dimmer try was invisible: user, 2026-12-18), the way on the stronger', () => {
  assert.ok(LAYOUT.exitGlow.alpha >= 0.3, `faint exits ${LAYOUT.exitGlow.alpha}`);
  assert.ok(LAYOUT.wayOn.alpha > LAYOUT.exitGlow.alpha);
});
