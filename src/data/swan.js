// Cygnus, the swan, for the jam ending's sky (src/scenes/StarsScene.js). Data only, so the swan can be redrawn.
//
// cross: the Northern Cross's lines, as pairs of star names (NAMED_STARS in brightStars.js), drawn faintly.
// strokes: the swan's line drawing round the stars. Each point is [star, fwd, side]: an offset from that star, where
//   fwd runs along the swan's body from Sadr (its breast) toward Albireo (its head), side runs across it (+ is to the
//   right on screen, toward Delta and the wing over Kappa), and 1 unit is the Sadr-to-Albireo distance on screen.
//   So the drawing follows the stars wherever the sky puts them. Each stroke is drawn as a smooth curve through
//   its points; `closed` joins the last point back to the first.
// Stand-in drawing (code-drawn, 2026-12-18): neck stretched to Albireo, wings along the cross-bar out past Gienah
// and Delta to Zeta and Kappa, tail at Deneb. The user may draw or supply a better one.
export const SWAN = {
  frame: { from: 'sadr', to: 'albireo' },
  cross: [
    ['deneb', 'sadr'], ['sadr', 'eta'], ['eta', 'albireo'],
    ['delta', 'sadr'], ['sadr', 'gienah'], ['gienah', 'zeta'], ['delta', 'iota'], ['iota', 'kappa'],
  ],
  strokes: [
    { // the head and neck: up one side of the neck, round the head and its beak, back down the other
      points: [
        ['sadr', 0.17, -0.07], ['eta', 0.0, -0.03], ['albireo', -0.1, -0.03], ['albireo', -0.05, -0.065],
        ['albireo', 0.04, -0.055], ['albireo', 0.075, -0.02], ['albireo', 0.13, 0.005], ['albireo', 0.07, 0.03],
        ['albireo', -0.01, 0.055], ['albireo', -0.08, 0.035], ['eta', 0.0, 0.03], ['sadr', 0.17, 0.07],
      ],
    },
    { // the body, narrowing to the tail fanned round Deneb
      points: [
        ['sadr', 0.17, -0.07], ['sadr', 0.06, -0.14], ['sadr', -0.15, -0.12], ['deneb', 0.07, -0.07],
        ['deneb', -0.04, -0.06], ['deneb', -0.06, 0.0], ['deneb', -0.04, 0.06], ['deneb', 0.07, 0.07],
        ['sadr', -0.15, 0.14], ['sadr', 0.06, 0.15], ['sadr', 0.17, 0.07],
      ],
    },
    { // the left wing, over Gienah and Zeta: the leading edge arches forward, the trailing edge is feathered
      points: [
        ['sadr', 0.06, -0.13], ['sadr', 0.16, -0.3], ['sadr', 0.17, -0.5], ['sadr', 0.1, -0.72], ['zeta', 0.06, -0.03],
        ['zeta', -0.06, -0.16], ['zeta', -0.14, -0.06], ['zeta', -0.11, -0.01], ['sadr', -0.24, -0.8],
        ['sadr', -0.21, -0.74], ['sadr', -0.26, -0.64], ['sadr', -0.22, -0.58], ['sadr', -0.26, -0.48],
        ['sadr', -0.21, -0.42], ['sadr', -0.22, -0.32], ['sadr', -0.12, -0.15],
      ],
    },
    { // the right wing, over Delta, Iota and Kappa
      points: [
        ['sadr', 0.06, 0.13], ['sadr', 0.17, 0.3], ['sadr', 0.18, 0.52], ['sadr', 0.08, 0.78], ['kappa', 0.13, -0.08],
        ['kappa', -0.03, 0.08], ['kappa', -0.09, -0.06], ['kappa', -0.06, -0.11], ['sadr', -0.3, 0.84],
        ['sadr', -0.26, 0.77], ['sadr', -0.3, 0.66], ['sadr', -0.25, 0.59], ['sadr', -0.27, 0.48],
        ['sadr', -0.22, 0.42], ['sadr', -0.22, 0.3], ['sadr', -0.12, 0.16],
      ],
    },
  ],
};
