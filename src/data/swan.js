// Cygnus, the swan, for the jam ending's sky (src/scenes/StarsScene.js). Data only, so the swan can be redrawn.
//
// cross: the Northern Cross's lines, as pairs of star names (NAMED_STARS in brightStars.js), drawn faintly.
// strokes: the swan's line drawing round the stars. Each point is [star, fwd, side]: an offset from that star, where
//   fwd runs along the swan's body from Sadr (its breast) toward Albireo (its head), side runs across it (+ is to the
//   right on screen, toward Delta and the wing over Kappa), and 1 unit is the Sadr-to-Albireo distance on screen.
//   So the drawing follows the stars wherever the sky puts them. Each stroke is drawn as a smooth curve through
//   its points, or with straight lines if `sharp` (feather tips); `closed` joins the last point back to the first.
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
    { // the left wing's leading edge: long and fairly straight, a slight bulge at the wrist, flowing into the outer
      // finger (shape from the user's photo of trumpeter swans from below, 2026-12-18)
      points: [['sadr', 0.08, -0.148], ['sadr', 0.084, -0.271], ['sadr', 0.089, -0.405], ['sadr', 0.075, -0.537], ['sadr', 0.051, -0.659], ['sadr', 0.027, -0.78], ['sadr', -0.004, -0.911], ['sadr', -0.038, -1.031], ['sadr', -0.1, -1.16], ['sadr', -0.13, -1.297]],
    },
    { // its five finger-like primaries fanning at the tip, drawn straight (sharp) so each ends in a point
      sharp: true,
      points: [['sadr', -0.13, -1.297], ['sadr', -0.107, -1.104], ['sadr', -0.173, -1.222], ['sadr', -0.13, -1.051], ['sadr', -0.217, -1.144], ['sadr', -0.162, -0.997], ['sadr', -0.262, -1.063], ['sadr', -0.203, -0.942], ['sadr', -0.309, -0.984], ['sadr', -0.247, -0.912]],
    },
    { // the inner trailing edge: a smooth curve back to the body
      points: [['sadr', -0.247, -0.912], ['sadr', -0.265, -0.757], ['sadr', -0.26, -0.583], ['sadr', -0.252, -0.43], ['sadr', -0.213, -0.289], ['sadr', -0.166, -0.17], ['sadr', -0.15, -0.13]],
    },
    { // the right wing's leading edge: long and fairly straight, a slight bulge at the wrist, flowing into the outer
      // finger (shape from the user's photo of trumpeter swans from below, 2026-12-18)
      points: [['sadr', 0.068, 0.16], ['sadr', 0.062, 0.293], ['sadr', 0.056, 0.438], ['sadr', 0.032, 0.58], ['sadr', -0.001, 0.711], ['sadr', -0.035, 0.842], ['sadr', -0.077, 0.984], ['sadr', -0.12, 1.114], ['sadr', -0.193, 1.253], ['sadr', -0.234, 1.4]],
    },
    { // its five finger-like primaries fanning at the tip, drawn straight (sharp) so each ends in a point
      sharp: true,
      points: [['sadr', -0.234, 1.4], ['sadr', -0.195, 1.192], ['sadr', -0.271, 1.32], ['sadr', -0.214, 1.135], ['sadr', -0.309, 1.235], ['sadr', -0.241, 1.077], ['sadr', -0.347, 1.149], ['sadr', -0.278, 1.018], ['sadr', -0.387, 1.062], ['sadr', -0.32, 0.985]],
    },
    { // the inner trailing edge: a smooth curve back to the body
      points: [['sadr', -0.32, 0.985], ['sadr', -0.326, 0.818], ['sadr', -0.306, 0.63], ['sadr', -0.286, 0.464], ['sadr', -0.237, 0.312], ['sadr', -0.179, 0.183], ['sadr', -0.16, 0.14]],
    },
  ],
};
