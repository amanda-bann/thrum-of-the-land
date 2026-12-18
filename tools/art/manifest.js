import { PIECE_RES } from '../../src/config/tuning.js';

// Which raw paintings become game images, and how (the dev prep page /dev/art.html reads this).
// Sources live in raw-art/ (git-ignored). Outputs go to public/assets/art/:
//   <key>.jpg       the night-graded background, 1280x720
//   <key>-lit.jpg   the same with firelight, when `lit` is set
// PIECES are transparent cut-outs of the user's photos (raw-art/cutouts/<key>.png), trimmed, scaled to `height`
// px times PIECE_RES (prepHeight: prepared at twice the size they're drawn, so they stay crisp on phones) and saved as public/assets/art/<key>.png. `grade` night-grades them; flames are never graded. `upright` first
// turns a long piece (the photos lie on their side) so it stands, as FireView expects: `height` is then its length.
// `lift` (0..1) brings a graded piece part way back toward its own colour, so it stands out.
// The page quietly skips any piece whose file is missing. Heights are the drawn size in a 520-px-wide ring at 1280x720.
export const ART = {
  'a1-edge': {
    // The forest edge, where the walk starts: the style key, restyled with Firefly + Gemini 3.1 from the user's
    // photo Sunlit-Trees.jpg (art-process.md, "Style recipe"). Its first use in the game.
    source: 'raw-art/Firefly_Transform this photo into a gouache painting with opaque matte layers visible flat br 365781.png',
    sourceSize: { w: 5504, h: 3072 },
    crop: { x: 21, y: 0, w: 5461, h: 3072 }, // the whole painting, trimmed 21 px each side to 16:9
  },
  'a1-clearing': {
    // The empty fire ring, restyled with Firefly + Gemini 3.1 from the user's photo Campfire2.jpg, fire removed.
    source: 'raw-art/Firefly_Gemini Flash_Remove the fire and the sticks, leave an empty ring of stones with grey ash and a few 659255.png',
    sourceSize: { w: 3584, h: 4800 },
    crop: { x: 0, y: 2400, w: 3584, h: 2016 }, // a 16:9 band around the ring, in source pixels
    lit: { centre: [650, 465], radius: 420, strength: 0.8 }, // firelight, in 1280x720 space; centre is the ash bed. Strength 0.8 picked by the user 2026-12-17
  },
};

const piece = (key, height, grade = true, more = {}) => [key, { source: `raw-art/cutouts/${key}.png`, height, grade, ...more }];
// The pixel height the prep page makes a piece: PIECE_RES times the height it's drawn at.
export const prepHeight = (entry) => entry.height * PIECE_RES;

// The tinder pile fills the middle of the ring's ash bed, with the cone and twigs packed in it (2026-12-18). The
// dark pieces (bed, twig, cone, flint) are lifted part way back toward their own colour so they read against the ash.
export const PIECES = Object.fromEntries([
  piece('tinder-bed', 160, true, { lift: 0.45 }),
  piece('twig', 110, true, { upright: true, lift: 0.7 }),
  piece('cone', 48, true, { lift: 0.45 }),
  piece('stick', 110, true, { upright: true, lift: 0.45 }),
  // The kindling: the bigger sticks (IMG_5756, IMG_5742 laid fork down, IMG_5755). The game sizes each to its lean,
  // so height here only sets the detail kept. The stirring stick: the long one in IMG_5763, beads painted out.
  ...[1, 2, 3].map((n) => piece(`kindling-${n}`, 300, true, { upright: true })),
  piece('stir-stick', 220, true, { upright: true }),
  piece('flint', 40, true, { lift: 0.45 }),
  // The shovel was too small and dark to see (user, 2026-12-18): bigger, and lifted halfway back toward its own colour.
  piece('shovel', 240, true, { lift: 0.5 }),
  piece('pail', 110),
  // The later fires (design 2026-12-18, sections 2-3), first guesses at size: the log cabin's long straight stick
  // (drawn about 190 long across the ring), the Swedish torch's log standing on end, and the hatchet beside the ring.
  piece('cabin-stick', 360, true, { upright: true, lift: 0.45 }),
  piece('torch-log', 240, true, { upright: true, lift: 0.3 }),
  piece('hatchet', 140, true, { lift: 0.3 }),
  // The spool of twine (the user's photo to come): beside the ring, and a strip of it for the bands round the log.
  piece('twine', 70),
  // 2 and 5 are paler and wider than the rest: the user brought them back a little smaller (2026-12-17).
  // 7, 8 and 9 are in-betweens (2.5, 3.5 and 4.5 s) for smoother changes.
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => piece(`flame-${n}`, n === 2 || n === 5 ? 220 : 260, false)),
]);

// The user's fire video. Only the first `maxSec` seconds show the fire alone; later frames show a person and a
// campsite, so nothing past maxSec is ever exported (frameTimes caps it, and the page refuses any seek past it).
export const FRAME_SOURCE = { file: 'raw-art/IMG_8156.MOV', maxSec: 10, minStep: 0.1 };

// Times from `from`, every `step` (at least FRAME_SOURCE.minStep, so rounding never repeats a time and the loop stays short),
// never past min(to, maxSec), rounded to 0.1 s. Bad input gives [].
export function frameTimes(from, to, step, maxSec) {
  if (![from, to, step, maxSec].every(Number.isFinite) || step <= 0) return [];
  step = Math.max(step, FRAME_SOURCE.minStep);
  const last = Math.min(to, maxSec), tenth = (t) => Math.round(t * 10) / 10;
  const times = [];
  for (let i = 0; ; i++) {
    const t = tenth(Math.max(0, from) + i * step);
    if (t > last) break;
    times.push(t);
  }
  return times;
}
