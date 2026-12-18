import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORLD } from '../src/data/world.js';
import { validateWorld } from '../src/core/validateWorld.js';
import { LAYOUT } from '../src/config/tuning.js';
import { itemArt, fitScale, itemHitRect, itemArtImages, fireArtImages, FIRE_PIECE_KEYS } from '../src/shared/viewArt.js';

const allItems = () => Object.values(WORLD.views).flatMap((v) => v.items);
const byId = (id) => allItems().find((it) => it.id === id);

test('walk items carry the cut-out they show; the rest stay grey', () => {
  const want = { 'a1-grass': 'tinder-bed', 'a1-lichen': 'lichen', 'a1-bones': 'bones', 'a1-bark': 'bark', 'a1-twigs': 'twig', 'a1-cone': 'cone', 'a1-flint': 'flint', 'a1-stick1': ['kindling-1', 'stick'], 'a1-stick2': ['kindling-2', 'stick'], 'a1-stick3': ['kindling-3', 'stick'], 'a1-pebble': 'quartz',
    'a1-hatchet': 'hatchet', ...Object.fromEntries([1, 2, 3].map((n) => [`a1-straight${n}`, ['cabin-stick', 'stick']])) };
  for (const it of allItems()) assert.deepEqual(it.art, want[it.id], it.id);
});

test('an item shows its cut-out only once the texture has loaded', () => {
  assert.equal(itemArt({ art: 'twig' }, () => true), 'twig');
  assert.equal(itemArt({ art: 'quartz' }, () => false), null);
  assert.equal(itemArt({}, () => true), null);
});

test('a cut-out is scaled to fit inside the box, keeping its shape', () => {
  assert.equal(fitScale(192, 72, { w: 96, h: 72 }), 0.5); // wide: width decides
  assert.equal(fitScale(100, 144, { w: 96, h: 72 }), 0.5); // tall: height decides
  assert.equal(fitScale(48, 36, { w: 96, h: 72 }), 2); // small ones grow to fit
});

test('the tap area covers the whole box (never smaller than the grey box), centred on the image', () => {
  const box = LAYOUT.itemArtBox;
  assert.ok(box.w >= LAYOUT.itemSize.w && box.h >= LAYOUT.itemSize.h);
  const s = fitScale(400, 100, box);
  const r = itemHitRect(400, 100, s, box);
  assert.ok(Math.abs(r.w * s - box.w) < 1e-9 && Math.abs(r.h * s - box.h) < 1e-9);
  assert.ok(Math.abs(r.x + r.w / 2 - 200) < 1e-9 && Math.abs(r.y + r.h / 2 - 50) < 1e-9);
});

test('item cut-outs not already loaded for the fire are preloaded (the walk finds, once their files land)', () => {
  const imgs = itemArtImages(WORLD);
  assert.deepEqual(imgs.map((i) => i.key).sort(), ['bark', 'bones', 'lichen', 'quartz']);
  for (const i of imgs) assert.equal(i.url, `assets/art/${i.key}.png`);
  const all = [...fireArtImages(), ...imgs].map((i) => i.key);
  assert.equal(new Set(all).size, all.length);
  for (const it of allItems()) for (const k of [it.art ?? []].flat()) assert.ok(all.includes(k), k);
  assert.ok(FIRE_PIECE_KEYS.includes(byId('a1-twigs').art));
});

test('validateWorld: an item art value must be a non-empty string', () => {
  for (const bad of ['', 7, null]) {
    const w = structuredClone(WORLD);
    w.views['a1-path'].items[0].art = bad;
    assert.ok(validateWorld(w).some((e) => e.includes('a1-twigs') && e.includes('art')), String(bad));
  }
});
