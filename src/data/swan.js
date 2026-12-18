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
    { // the left wing's leading edge: a gentle arch from the shoulder, flowing into the outermost flight feather
      points: [['sadr', 0.06, -0.13], ['sadr', 0.11, -0.3], ['sadr', 0.11, -0.5], ['sadr', 0.07, -0.72], ['sadr', 0.0, -0.92], ['sadr', -0.14, -1.07], ['sadr', -0.32, -1.22]],
    },
    { // its four flight feathers, long and pointed like fingers, splayed outward; drawn straight (sharp) so they end
      // in points. Their bases sit on one smooth curve that carries on into the inner edge (the user, 2026-12-18).
      sharp: true,
      points: [['sadr', -0.32, -1.22], ['sadr', -0.19, -1.0], ['sadr', -0.46, -1.1], ['sadr', -0.27, -0.9], ['sadr', -0.55, -0.96], ['sadr', -0.33, -0.8], ['sadr', -0.5, -0.8], ['sadr', -0.36, -0.69]],
    },
    { // the inner trailing edge, a smooth, nearly straight line back to the body
      points: [['sadr', -0.36, -0.69], ['sadr', -0.355, -0.53], ['sadr', -0.31, -0.38], ['sadr', -0.23, -0.25], ['sadr', -0.12, -0.15]],
    },
    { // the right wing's leading edge: a gentle arch from the shoulder, flowing into the outermost flight feather
      points: [['sadr', 0.05, 0.14], ['sadr', 0.086, 0.324], ['sadr', 0.07, 0.54], ['sadr', 0.012, 0.778], ['sadr', -0.074, 0.994], ['sadr', -0.226, 1.156], ['sadr', -0.418, 1.318]],
    },
    { // its four flight feathers, long and pointed like fingers, splayed outward; drawn straight (sharp) so they end
      // in points. Their bases sit on one smooth curve that carries on into the inner edge (the user, 2026-12-18).
      sharp: true,
      points: [['sadr', -0.418, 1.318], ['sadr', -0.27, 1.08], ['sadr', -0.548, 1.188], ['sadr', -0.342, 0.972], ['sadr', -0.627, 1.037], ['sadr', -0.394, 0.864], ['sadr', -0.564, 0.864], ['sadr', -0.415, 0.745]],
    },
    { // the inner trailing edge, a smooth, nearly straight line back to the body
      points: [['sadr', -0.415, 0.745], ['sadr', -0.397, 0.572], ['sadr', -0.34, 0.41], ['sadr', -0.25, 0.27], ['sadr', -0.132, 0.162]],
    },
  ],
};
