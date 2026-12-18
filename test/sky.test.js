import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKY } from '../src/config/tuning.js';
import {
  parseRA, parseDec, gmstDeg, toHorizontal, observerLst, makeProjection, angularDistance, filterStars,
  galacticToEquatorial, starLook, swanPoints,
} from '../src/core/sky.js';
import { BRIGHT_STARS, NAMED_STARS } from '../src/data/brightStars.js';

const byHr = new Map(BRIGHT_STARS.map((s) => [s[0], s]));
const star = (name) => byHr.get(NAMED_STARS[name]);
const project = makeProjection(SKY.observer, SKY.centre, SKY.screen);
const at = (name) => { const [, ra, dec] = star(name); return project(ra, dec); };
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

test('RA and Dec strings parse to degrees', () => {
  close(parseRA('20h 41m 25.9s'), 310.358, 0.001, 'Deneb RA');
  close(parseDec('+45° 16′ 49″'), 45.2803, 0.001, 'Deneb Dec');
  close(parseDec('-05° 42′ 27″'), -5.7075, 0.001, 'south');
});

test('sidereal time matches the J2000 epoch and a known date', () => {
  close(gmstDeg(new Date('2000-01-01T12:00:00Z')), 280.4606, 0.001, 'J2000');
  // Meeus, Astronomical Algorithms, example 12.a: 1987 April 10, 0h UT is 13h 10m 46.3668s.
  close(gmstDeg(new Date('1987-04-10T00:00:00Z')) / 15, 13 + 10 / 60 + 46.3668 / 3600, 0.0001, 'GMST hours');
});

test('a star on the meridian sits at 90 - |lat - dec| altitude, due south', () => {
  const h = toHorizontal(100, 20, 48.5, 100);
  close(h.alt, 61.5, 1e-6, 'alt');
  close(h.az, 180, 1e-6, 'az');
});

test('on the chosen evening Deneb is nearly overhead and Cygnus is high', () => {
  const lst = observerLst(SKY.observer);
  for (const name of ['deneb', 'sadr', 'gienah', 'delta', 'albireo']) {
    const [, ra, dec] = star(name);
    assert.ok(toHorizontal(ra, dec, SKY.observer.latDeg, lst).alt > 60, `${name} is high`);
  }
  const [, ra, dec] = star('deneb');
  assert.ok(toHorizontal(ra, dec, SKY.observer.latDeg, lst).alt > 80);
});

test('the Summer Triangle is arranged as seen: Vega west (right) of Deneb, Altair south (below)', () => {
  const deneb = at('deneb'), vega = at('vega'), altair = at('altair');
  assert.ok(vega.x > deneb.x, 'Vega is to the right of Deneb');
  assert.ok(altair.y > deneb.y, 'Altair is below Deneb');
  assert.ok(altair.y > vega.y, 'Altair is the lowest');
});

test('every star of the cross, Vega and Altair are on screen', () => {
  for (const name of Object.keys(NAMED_STARS)) {
    const p = at(name);
    assert.ok(p && p.x > 20 && p.x < 1260 && p.y > 20 && p.y < 700, `${name} on screen: ${JSON.stringify(p)}`);
  }
});

test('distances on screen follow the real angles (stereographic, within 8%)', () => {
  const pairs = [['deneb', 'vega'], ['deneb', 'altair'], ['vega', 'altair'], ['sadr', 'albireo'], ['delta', 'gienah'], ['deneb', 'sadr']];
  const ratios = pairs.map(([a, b]) => {
    const [, ra1, d1] = star(a), [, ra2, d2] = star(b);
    const pa = at(a), pb = at(b);
    return Math.hypot(pa.x - pb.x, pa.y - pb.y) / angularDistance(ra1, d1, ra2, d2);
  });
  const mean = ratios.reduce((s, r) => s + r, 0) / ratios.length;
  for (const r of ratios) close(r / mean, 1, 0.08, 'px per degree');
  close(mean, SKY.screen.pxPerDeg, SKY.screen.pxPerDeg * 0.12, 'scale');
});

test('the catalogue keeps only bright stars near the field', () => {
  const stars = [[1, 300, 32, 1], [2, 300, 32, 6], [3, 120, -30, 1], [4, 310, 45, 5.5]];
  const kept = filterStars(stars, { magLimit: 5.5, centre: SKY.centre, radiusDeg: 40 }).map((s) => s[0]);
  assert.deepEqual(kept, [1, 4]);
  assert.ok(BRIGHT_STARS.length > 300);
  for (const [, ra, dec, mag] of BRIGHT_STARS) {
    assert.ok(mag <= 5.5);
    assert.ok(angularDistance(ra, dec, SKY.centre.ra, SKY.centre.dec) <= 65);
  }
  for (const hr of Object.values(NAMED_STARS)) assert.ok(byHr.has(hr), `HR ${hr} is in the file`);
});

test('the Milky Way plane runs through Cygnus', () => {
  const p = galacticToEquatorial(80, 0); // near Sadr
  assert.ok(angularDistance(p.ra, p.dec, 305.56, 40.26) < 8);
  const ngp = galacticToEquatorial(0, 90);
  close(ngp.ra, 192.86, 0.01, 'north galactic pole RA');
  close(ngp.dec, 27.13, 0.01, 'north galactic pole Dec');
});

test('brighter stars are bigger and brighter', () => {
  const bright = starLook(0, 5.5, SKY.star), faint = starLook(5.5, 5.5, SKY.star);
  assert.ok(bright.radius > faint.radius && bright.alpha > faint.alpha);
  assert.deepEqual(starLook(-1, 5.5, SKY.star), bright);
});

test('swan points follow their stars in the body frame', () => {
  const pts = { a: { x: 0, y: 0 }, b: { x: 10, y: 0 } };
  const out = swanPoints([['a', 0, 0], ['b', 0.5, 0], ['a', 0, 1]], pts, { from: 'a', to: 'b' });
  assert.deepEqual(out, [{ x: 0, y: 0 }, { x: 15, y: 0 }, { x: 0, y: -10 }]);
  assert.throws(() => swanPoints([['nope', 0, 0]], pts, { from: 'a', to: 'b' }));
});
