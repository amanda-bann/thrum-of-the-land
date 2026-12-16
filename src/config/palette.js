// Greybox colours only. Final art replaces these; none are look-and-feel decisions,
// except the wisp and star colours, which come from SPEC.md's chosen palette.

export const GREY = {
  sky: 0x161616,
  ground: 0x262626,
  far: 0x2e2e2e,
  mid: 0x3a3a3a,
  near: 0x4a4a4a,
  exit: 0x6a6a6a,
  text: '#d0d0d0',
  dimText: '#8a8a8a',
  outline: 0xffffff,
  overlay: 0x000000,
  overlayAlpha: 0.7,
  hudOff: 0x3a3a3a,
  hudOn: 0xe2c246, // SPEC.md, palette v2 (Aspen gold): skill marks and the done outline
  clearing: 0x505050,
  barrier: 0x0b0b0b, // a locked exit
  barrierBar: 0x1e1e1e,
  fireLog: 0x3a2a1c, // logs under the finished fire
};

// Per-area tint added to the sky so you can tell areas apart in grey.
export const AREA_TINT = { 1: 0x161a17, 2: 0x14171c, 3: 0x18161a, 4: 0x10131a };

export const ROLE_COLOR = {
  tinder: 0xd8c27a,
  kindling: 0xa07040,
  fuel: 0x6b4a2b,
  flint: 0x9fb4c8,
  branch: 0x7a6a55,
  curiosity: 0xb7a7d0,
};

export const WISP_COLOR = 0x6fb8f0; // SPEC.md, palette v2 ("deeper ghost blue")
export const STAR_COLOR = 0xa5d4f1; // SPEC.md, palette v2 (Dusk blue)
export const FIRE_COLOR = 0xd25a2a; // SPEC.md, palette v2 (F3 deep red-orange)
export const FIRE_UI = {
  ring: 0x444444,
  bar: 0x333333,
  zone: 0x3f7f5f,
  marker: 0xffe28a,
  meterBack: 0x333333,
  meterFill: 0xff9a3c,
  meterCatch: 0x3f7f5f,
};
