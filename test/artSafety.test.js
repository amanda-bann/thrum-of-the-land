import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeArtName, artTarget, isLoopback, isTrustedArtRequest, isRawArtPath } from '../tools/art/safety.js';
import { ART } from '../tools/art/manifest.js';
import { firelight } from '../src/art/nightGrade.js';

test('safeArtName accepts plain art names only', () => {
  assert.equal(safeArtName('a1-clearing.jpg'), true);
  assert.equal(safeArtName('a1-clearing-front.png'), true);
  for (const bad of ['../x.png', 'a/b.png', 'x.js', 'X.png', '.png', 'a1.jpg/..', '', undefined]) {
    assert.equal(safeArtName(bad), false, String(bad));
  }
});

test('isLoopback only trusts this machine', () => {
  for (const ok of ['127.0.0.1', '::1', '::ffff:127.0.0.1']) assert.equal(isLoopback(ok), true, ok);
  for (const no of ['192.168.1.20', '::ffff:192.168.1.20', '10.0.0.5', '', undefined]) assert.equal(isLoopback(no), false, String(no));
});

test('firelight warms near the fire and fades to nothing at the radius', () => {
  const lit = { centre: [0, 0], radius: 100, strength: 0.55 };
  const near = firelight(120, 120, 120, 0, lit);
  assert.ok(near[0] > 120 && near[0] > near[2]); // warmer: more red than blue
  assert.deepEqual(firelight(120, 120, 120, 100, lit), [120, 120, 120]);
  assert.deepEqual(firelight(120, 120, 120, 250, lit), [120, 120, 120]);
  const pale = firelight(200, 200, 200, 20, lit)[0] - 200;
  const dark = firelight(30, 30, 30, 20, lit)[0] - 30;
  assert.ok(pale > dark); // pale stones catch more light than dark ground
  assert.ok(firelight(250, 250, 250, 0, lit).every((v) => v <= 255));
});

test('every manifest crop is 16:9 and inside its source size', () => {
  const { crop, sourceSize } = ART['a1-clearing'];
  assert.ok(Math.abs(crop.w / crop.h - 16 / 9) / (16 / 9) < 0.005);
  assert.ok(crop.x >= 0 && crop.y >= 0);
  assert.ok(crop.x + crop.w <= sourceSize.w && crop.y + crop.h <= sourceSize.h);
});

test('only the prep page itself may save: same origin plus the art header', () => {
  assert.equal(isTrustedArtRequest({ 'sec-fetch-site': 'same-origin', 'x-art-save': '1' }), true);
  for (const h of [
    { 'sec-fetch-site': 'cross-site', 'x-art-save': '1' }, // another web page open in the browser
    { 'sec-fetch-site': 'same-site', 'x-art-save': '1' },
    { 'sec-fetch-site': 'same-origin' }, // a plain no-cors POST carries no custom header
    { 'x-art-save': '1' },
    {},
  ]) assert.equal(isTrustedArtRequest(h), false, JSON.stringify(h));
});

test('artTarget maps only the two folders, with plain names', () => {
  assert.ok(artTarget('art', 'a.png').endsWith('public/assets/art/a.png'));
  assert.ok(artTarget('frames', 'f-1.png').endsWith('raw-art/flame-frames/f-1.png'));
  for (const [d, n] of [['../x', 'a.png'], ['src', 'a.png'], ['art', '../a.png'], ['frames', 'a/b.png'], [undefined, 'a.png'], ['art', undefined]]) {
    assert.equal(artTarget(d, n), null, `${d} ${n}`);
  }
});

test('isRawArtPath catches every way to name raw-art', () => {
  for (const bad of ['/raw-art/a.jpg', '/raw-art/', '/raw-art', '/raw-art/x.MOV?t=1', '/raw-art/../raw-art/a.jpg', '/%2Fraw-art%2Fa.jpg',
    '/%72aw-art/a.jpg', '/public/../raw-art/a.jpg', '//raw-art/a.jpg', '/RAW-ART/a.jpg', '/@fs/Users/x/thrum/raw-art/a.jpg', '/%252Fraw-art/a.jpg', '/%E0%A4%A',
    'http://localhost/raw-art/a.jpg', 'HTTP://1.2.3.4:5173/raw-art/a.jpg', 'https://x/raw-art/a', 'http://x/%72aw-art/a',
    'http://x/@fs/Users/u/proj/raw-art/a', 'http://192.168.50.22:5193/raw-art/Sunlit-Trees.jpg', 'http:/raw-art/a', 'http:raw-art/a']) {
    assert.equal(isRawArtPath(bad), true, bad);
  }
  for (const ok of ['/', '/assets/art/a1-clearing.jpg', '/dev/art.html', '/src/main.js', '/@fs/Users/x/node_modules/phaser/a.js', 'http://x/assets/art/a.png', 'http://x', 'http://x/']) {
    assert.equal(isRawArtPath(ok), false, ok);
  }
});
