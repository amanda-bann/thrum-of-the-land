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
  steam: 0xc8ccd0, // steam rising as the fire is put out (stand-in until art)
  dirt: 0x4a3a2c, // the scoops of dirt (stand-in until art)
  tool: 0x8a8a8a, // the pail (stand-in until the pail cut-out)
  shovel: 0xa8a8a8, // the stand-in shovel, lighter than the pail so it reads at night (until the shovel cut-out)
  water: 0x9fb4c8, // water poured from the pail (stand-in until art)
  log: 0x5a4632, // the Swedish torch's log (stand-in until the torch-log cut-out)
  logTop: 0x8a7458, // its cut end, lighter
  cut: 0x1a120c, // the hatchet's cuts in the log (stand-in look: the user decides the cut-line look)
  mug: 0x343d41, // the held mug's side (stand-in until the user's mug photo)
  mugRim: 0x7a8387, // its rim, lighter so it reads at night
  mugInside: 0x1f2629, // its inner wall, above the tea
  hatchetHead: 0xb8bcc2, // the stand-in hatchet's head (its handle is GREY.tool)
};

// Per-area tint added to the sky so you can tell areas apart in grey.
export const AREA_TINT = { 1: 0x161a17, 2: 0x14171c, 3: 0x18161a, 4: 0x10131a };

export const ROLE_COLOR = {
  tinder: 0xd8c27a,
  kindling: 0xa07040,
  fuel: 0x6b4a2b,
  flint: 0x9fb4c8,
  cabin: 0xb89060, // the log cabin's long straight sticks (greybox stand-in)
  hatchet: 0x9a9ea4, // the hatchet (greybox stand-in)
  branch: 0x7a6a55,
  curiosity: 0xb7a7d0,
};

// The twine round the Swedish torch (stand-in until the spool cut-out): the tinder's straw and the cabin sticks' tan,
// the two strands of each band, so it reads as wound twice.
// Natural jute twine, less yellow than straw (the user, 2026-12-18): a muted grey-brown and its shade.
// The held mug's enamel, night-shaded, to compare on the phone with &mug=blue|red|green|grey (dev). Camp-mug enamel:
// a coloured side with white speckles and a darker rolled rim. Speckled blue: the user's pick (2026-12-18).
export const MUG_LOOKS = {
  blue: { side: 0x1f3a5c, rim: 0x101d2e, inside: 0x1a2f47, speckle: 0xc9d6e3 },
  red: { side: 0x7a2626, rim: 0x2b1111, inside: 0x5c1d1d, speckle: 0xead9cc },
  green: { side: 0x2d4b37, rim: 0x14221a, inside: 0x22392b, speckle: 0xd9e4d3 },
  grey: { side: 0x343d41, rim: 0x7a8387, inside: 0x1f2629, speckle: null },
};

export const TWINE_COLOR = { light: 0xb3a084, shade: 0x86745c };

export const WISP_COLOR = 0x6fb8f0; // SPEC.md, palette v2 ("deeper ghost blue")
export const STAR_COLOR = 0xa5d4f1; // SPEC.md, palette v2 (Dusk blue)
export const WAY_ON_COLOR = 0x8fcb7e; // SPEC.md, "Art direction": Aspen leaf, the glow on the way on (user's pick, 2026-12-17)
export const TITLE_COLOR = '#8fcb7e'; // the game's title on arrival: the same Aspen leaf green (user's pick, 2026-12-17)
// Mint tea (user's pick 2026-12-18): the tea bag's tag is light mint green with a little mint leaf on it, and the tea
// pours light green. Soft, slightly muted values so they sit in the night scene.
export const MINT_TAG = 0xbfe0c6; // the tag: light mint green
export const MINT_LEAF = 0x4f8f5e; // the little mint leaf drawn on the tag, and its vein a shade darker
export const MINT_TEA = 0x5a7a40; // the tea, poured and in the cup: much darker than first tried (user, 2026-12-18)
export const KETTLE_WATER = 0x9aaebb; // the plain hot water from the kettle, poured and just in the cup before it steeps: a translucent, watery bluish grey (user's pick 2026-12-18)
export const MINT_TEA_DEEP = 0x2b3d22; // the tea's depth, seen through its surface in the held mug
export const FIRE_COLOR = 0xd25a2a; // SPEC.md, palette v2 (F3 deep red-orange)
// The spark bar and breath meter, calmer than first drawn (less garish: the user, 2026-12-18): a dark track, a soft
// sage catch zone, a warm pale marker and a muted ember-orange fill.
export const FIRE_UI = {
  ring: 0x444444,
  bar: 0x262b2a,
  zone: 0x5f8a6c,
  marker: 0xf0d9a6,
  meterBack: 0x262b2a,
  meterFill: 0xd2955a,
  meterCatch: 0x5f8a6c,
  alpha: 0.8, // the whole bar and meter, so they sit quietly over the painting
  roundDots: false, // the breath-round counter dots under the meter: off (the user, 2026-12-18)
};

// Night grade for painted art (art-process.md, "Night grade mock-up", approved 2026-12-16):
// a gradient map through the palette v2 tree colours, keeping 40% of the original colour.
export const NIGHT_GRADE = {
  stops: [[0, 0x070d0e], [0.35, 0x152324], [0.6, 0x223435], [1, 0x5a8582]], // Mid and Far trees at 0.35 and 0.6
  gamma: 1.1, // luminance is raised to this before mapping
  keep: 0.4, // share of the original colour kept (the user's pick)
  keepDarken: 0.32, // the kept original colour is darkened to this
  mist: { color: 0xa5d4f1, peakAlpha: 0.16, y0: 330, y1: 560 }, // a band, strongest in the middle
  vignette: { inner: 0.35, outer: 0.95, alpha: 0.55 }, // radii as fractions of the screen height, centred at (640, 396)
};

// Firelight on painted art once the fire is lit: from the fire's heart near the ring to the fire colour at the edge.
export const FIRE_LIGHT = { heart: 0xf2a93b, edge: 0xd25a2a, gain: 2.2 }; // palette v2 fire heart and fire; gain brightens the tint
