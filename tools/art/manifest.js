// Which raw paintings become game images, and how (the dev prep page /dev/art.html reads this).
// Sources live in raw-art/ (git-ignored). Outputs go to public/assets/art/:
//   <key>.jpg       the night-graded background, 1280x720
//   <key>-lit.jpg   the same with firelight, when `lit` is set
export const ART = {
  'a1-clearing': {
    // The empty fire ring, restyled with Firefly + Gemini 3.1 from the user's photo Campfire2.jpg, fire removed.
    source: 'raw-art/Firefly_Gemini Flash_Remove the fire and the sticks, leave an empty ring of stones with grey ash and a few 659255.png',
    sourceSize: { w: 3584, h: 4800 },
    crop: { x: 0, y: 2400, w: 3584, h: 2016 }, // a 16:9 band around the ring, in source pixels
    lit: { centre: [650, 465], radius: 420, strength: 0.8 }, // firelight, in 1280x720 space; centre is the ash bed. Strength is provisional until the user picks (0.6 / 0.8 / 1)
  },
};
