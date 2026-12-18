// Real bits of the night sky for the walk's star wonders (the `sky` field of a starMark wonder in world.js;
// drawn by src/shared/Wonders.js, placed by src/core/skyMark.js). Data only.
//
// Stars are from the same source as the jam ending's sky: the Yale Bright Star Catalogue, 5th revised edition
// (Hoffleit & Warren 1991, public domain), via https://github.com/brettonw/YaleBrightStarCatalog (bsc5-short.json);
// see CREDITS.md. Each star: [HR number, name, RA (deg, J2000), Dec (deg, J2000), V magnitude].
// lines: pairs of star names, traced in this order when the wonder is found.
export const SKY_SHAPES = {
  // The Big Dipper (the seven bright stars of Ursa Major). From 48.5 N on a mid-October evening, while Cygnus is
  // high overhead, it lies low in the north-west, 18-27 degrees up, its bowl to the right and the handle rising
  // to the left. Alcor (HR 5062) is left out: 0.2 degrees from Mizar, it would sit on top of it at this size.
  bigDipper: {
    stars: [
      [4301, 'dubhe', 165.932, 61.751, 1.79],
      [4295, 'merak', 165.46, 56.383, 2.37],
      [4554, 'phecda', 178.457, 53.695, 2.44],
      [4660, 'megrez', 183.857, 57.032, 3.31],
      [4905, 'alioth', 193.507, 55.96, 1.77],
      [5054, 'mizar', 200.981, 54.925, 2.27],
      [5191, 'alkaid', 206.885, 49.313, 1.86],
    ],
    // From the handle's tip to the bowl, then the bowl closed: one continuous trace.
    lines: [
      ['alkaid', 'mizar'], ['mizar', 'alioth'], ['alioth', 'megrez'], ['megrez', 'phecda'],
      ['phecda', 'merak'], ['merak', 'dubhe'], ['dubhe', 'megrez'],
    ],
  },
};

export const SKY_SHAPE_IDS = Object.keys(SKY_SHAPES);
