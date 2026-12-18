import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORLD } from '../src/data/world.js';
import { LAYOUT } from '../src/config/tuning.js';
import { itemArt, itemArtImages, fireArtImages } from '../src/shared/viewArt.js';
import { isUprightKey, itemTilt, turnedFit, itemLookFromSearch } from '../src/shared/itemLook.js';

const allItems = () => Object.values(WORLD.views).flatMap((v) => v.items);

test('itemArt takes a list of keys: the first one that exists wins', () => {
  const has = (set) => (k) => set.includes(k);
  assert.equal(itemArt({ art: ['kindling-1', 'stick'] }, has(['kindling-1', 'stick'])), 'kindling-1');
  assert.equal(itemArt({ art: ['kindling-1', 'stick'] }, has(['stick'])), 'stick');
  assert.equal(itemArt({ art: ['kindling-1', 'stick'] }, has([])), null);
  assert.equal(itemArt({ art: 'quartz' }, has(['quartz'])), 'quartz');
});

test('walk sticks prefer the kindling pictures, falling back to the stick', () => {
  const byId = (id) => allItems().find((it) => it.id === id);
  assert.deepEqual(byId('a1-stick1').art, ['kindling-1', 'stick']);
  assert.deepEqual(byId('a1-stick2').art, ['kindling-2', 'stick']);
  assert.deepEqual(byId('a1-stick3').art, ['kindling-3', 'stick']);
});

test('the pebble is now a quartz crystal; every art key is preloaded', () => {
  const q = allItems().find((it) => it.id === 'a1-pebble');
  assert.equal(q.name, 'quartz crystal');
  assert.equal(q.art, 'quartz');
  const loaded = [...fireArtImages(), ...itemArtImages(WORLD)].map((i) => i.key);
  assert.ok(loaded.includes('quartz'));
  for (const it of allItems()) for (const k of [it.art ?? []].flat()) assert.ok(loaded.includes(k), k);
  assert.equal(new Set(loaded).size, loaded.length);
});

test('long pieces lie on their side; the rest stay as drawn', () => {
  for (const k of ['stick', 'twig', 'kindling-1', 'kindling-3']) assert.ok(isUprightKey(k), k);
  for (const k of ['cone', 'flint', 'quartz', 'shovel']) assert.ok(!isUprightKey(k), k);
});

test('the tilt is stable per id, near 90 degrees, and not the same for every item', () => {
  const ids = ['a1-twigs', 'a1-stick1', 'a1-stick2', 'a1-stick3'];
  const tilts = ids.map((id) => itemTilt(id));
  assert.deepEqual(tilts, ids.map((id) => itemTilt(id)));
  for (const t of tilts) assert.ok(Math.abs(Math.abs(t) - 90) <= 15, String(t));
  assert.ok(new Set(tilts).size > 1);
});

test('after turning, the picture is fitted to the box by its turned size', () => {
  const box = LAYOUT.itemArtBox;
  const { scale, w, h } = turnedFit(40, 300, 90, box);
  assert.ok(Math.abs(w - 300 * scale) < 1e-6 && Math.abs(h - 40 * scale) < 1e-6);
  assert.ok(w <= box.w + 1e-6 && h <= box.h + 1e-6);
  assert.ok(Math.abs(w - box.w) < 1e-6 || Math.abs(h - box.h) < 1e-6);
  const t = turnedFit(40, 300, 80, box);
  assert.ok(t.w <= box.w + 1e-6 && t.h <= box.h + 1e-6);
});

test('itemLook comes from the URL: light or glow, glow by default', () => {
  assert.equal(itemLookFromSearch('?itemLook=light'), 'light');
  assert.equal(itemLookFromSearch('?itemLook=glow'), 'glow');
  assert.equal(itemLookFromSearch('?itemLook=bogus'), 'glow');
  assert.equal(itemLookFromSearch(''), 'glow');
});

test('the item box is bigger than before and still covers the grey box', () => {
  assert.ok(LAYOUT.itemArtBox.w >= 150 && LAYOUT.itemArtBox.h >= 100);
});
