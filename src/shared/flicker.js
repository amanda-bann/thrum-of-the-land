// An endless flicker tween that stops when its image is destroyed (Phaser keeps tweens of
// destroyed objects running until the scene shuts down, so a view redraw would leak them).
export function flickerUntilDestroyed(scene, image, tweenConfig) {
  const tween = scene.tweens.add({ targets: image, yoyo: true, repeat: -1, ...tweenConfig });
  image.once('destroy', () => tween.remove());
  return tween;
}
