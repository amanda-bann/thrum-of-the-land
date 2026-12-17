import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flickerUntilDestroyed } from '../src/shared/flicker.js';

// A stand-in for a Phaser image: just enough to fire its 'destroy' event.
function fakeImage() {
  const handlers = {};
  return { once: (ev, fn) => { handlers[ev] = fn; }, destroy: () => handlers.destroy?.() };
}

test('the endless flicker tween is removed when its image is destroyed', () => {
  let removed = false;
  const tween = { remove: () => { removed = true; } };
  const scene = { tweens: { add: () => tween } };
  const img = fakeImage();
  flickerUntilDestroyed(scene, img, { duration: 450 });
  assert.equal(removed, false);
  img.destroy();
  assert.equal(removed, true);
});
