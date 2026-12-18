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
    { // its five finger-like primaries fanning at the tip, then a fine fringe of small pointed feather tips along the
      // trailing edge back to the body; drawn straight (sharp) so every tip is a point
      sharp: true,
      points: [['sadr', -0.13, -1.297], ['sadr', -0.107, -1.104], ['sadr', -0.173, -1.222], ['sadr', -0.13, -1.051], ['sadr', -0.217, -1.144], ['sadr', -0.162, -0.997], ['sadr', -0.262, -1.063], ['sadr', -0.203, -0.942], ['sadr', -0.309, -0.984], ['sadr', -0.247, -0.912], ['sadr', -0.267, -0.903], ['sadr', -0.251, -0.881], ['sadr', -0.271, -0.872], ['sadr', -0.254, -0.849], ['sadr', -0.275, -0.84], ['sadr', -0.258, -0.818], ['sadr', -0.278, -0.809], ['sadr', -0.262, -0.786], ['sadr', -0.282, -0.777], ['sadr', -0.265, -0.755], ['sadr', -0.286, -0.746], ['sadr', -0.267, -0.724], ['sadr', -0.285, -0.715], ['sadr', -0.265, -0.692], ['sadr', -0.283, -0.684], ['sadr', -0.264, -0.661], ['sadr', -0.281, -0.652], ['sadr', -0.262, -0.63], ['sadr', -0.28, -0.621], ['sadr', -0.26, -0.599], ['sadr', -0.278, -0.59], ['sadr', -0.259, -0.568], ['sadr', -0.277, -0.559], ['sadr', -0.257, -0.537], ['sadr', -0.275, -0.528], ['sadr', -0.256, -0.506], ['sadr', -0.274, -0.497], ['sadr', -0.254, -0.475], ['sadr', -0.272, -0.466], ['sadr', -0.253, -0.444], ['sadr', -0.27, -0.435], ['sadr', -0.251, -0.413], ['sadr', -0.269, -0.404], ['sadr', -0.25, -0.382], ['sadr', -0.263, -0.373], ['sadr', -0.238, -0.351], ['sadr', -0.251, -0.343], ['sadr', -0.226, -0.321], ['sadr', -0.239, -0.312], ['sadr', -0.214, -0.291], ['sadr', -0.227, -0.282], ['sadr', -0.202, -0.26], ['sadr', -0.214, -0.252], ['sadr', -0.19, -0.23], ['sadr', -0.202, -0.222], ['sadr', -0.178, -0.2], ['sadr', -0.19, -0.191], ['sadr', -0.166, -0.17], ['sadr', -0.15, -0.13]],
    },
    { // the right wing's leading edge: long and fairly straight, a slight bulge at the wrist, flowing into the outer
      // finger (shape from the user's photo of trumpeter swans from below, 2026-12-18)
      points: [['sadr', 0.068, 0.16], ['sadr', 0.062, 0.293], ['sadr', 0.056, 0.438], ['sadr', 0.032, 0.58], ['sadr', -0.001, 0.711], ['sadr', -0.035, 0.842], ['sadr', -0.077, 0.984], ['sadr', -0.12, 1.114], ['sadr', -0.193, 1.253], ['sadr', -0.234, 1.4]],
    },
    { // its five finger-like primaries fanning at the tip, then a fine fringe of small pointed feather tips along the
      // trailing edge back to the body; drawn straight (sharp) so every tip is a point
      sharp: true,
      points: [['sadr', -0.234, 1.4], ['sadr', -0.195, 1.192], ['sadr', -0.271, 1.32], ['sadr', -0.214, 1.135], ['sadr', -0.309, 1.235], ['sadr', -0.241, 1.077], ['sadr', -0.347, 1.149], ['sadr', -0.278, 1.018], ['sadr', -0.387, 1.062], ['sadr', -0.32, 0.985], ['sadr', -0.34, 0.975], ['sadr', -0.321, 0.951], ['sadr', -0.341, 0.941], ['sadr', -0.322, 0.917], ['sadr', -0.342, 0.907], ['sadr', -0.323, 0.883], ['sadr', -0.343, 0.873], ['sadr', -0.325, 0.849], ['sadr', -0.344, 0.839], ['sadr', -0.326, 0.815], ['sadr', -0.345, 0.805], ['sadr', -0.325, 0.781], ['sadr', -0.342, 0.772], ['sadr', -0.321, 0.748], ['sadr', -0.338, 0.738], ['sadr', -0.317, 0.714], ['sadr', -0.334, 0.705], ['sadr', -0.312, 0.681], ['sadr', -0.33, 0.671], ['sadr', -0.308, 0.647], ['sadr', -0.325, 0.637], ['sadr', -0.304, 0.614], ['sadr', -0.321, 0.604], ['sadr', -0.3, 0.58], ['sadr', -0.317, 0.57], ['sadr', -0.296, 0.546], ['sadr', -0.313, 0.537], ['sadr', -0.292, 0.513], ['sadr', -0.309, 0.503], ['sadr', -0.288, 0.479], ['sadr', -0.305, 0.47], ['sadr', -0.284, 0.446], ['sadr', -0.301, 0.436], ['sadr', -0.28, 0.412], ['sadr', -0.293, 0.403], ['sadr', -0.266, 0.379], ['sadr', -0.278, 0.37], ['sadr', -0.252, 0.347], ['sadr', -0.264, 0.337], ['sadr', -0.237, 0.314], ['sadr', -0.249, 0.305], ['sadr', -0.223, 0.281], ['sadr', -0.235, 0.272], ['sadr', -0.208, 0.249], ['sadr', -0.22, 0.239], ['sadr', -0.194, 0.216], ['sadr', -0.206, 0.207], ['sadr', -0.179, 0.183], ['sadr', -0.16, 0.14]],
    },
  ],
};
