// Constellations shared by the star marks on trees, the star song and the ending.
// Points are 0..1 in a unit box; `lines` are index pairs traced in order.
// Greybox placeholders: the real shapes are a design choice for later.

export const CONSTELLATIONS = {
  antler: {
    points: [[0.5, 1], [0.5, 0.6], [0.3, 0.35], [0.15, 0.1], [0.7, 0.35], [0.85, 0.1]],
    lines: [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5]],
  },
  ember: {
    points: [[0.5, 0], [0.8, 0.45], [0.65, 1], [0.35, 1], [0.2, 0.45]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]],
  },
  path: {
    points: [[0, 0.8], [0.25, 0.55], [0.5, 0.65], [0.75, 0.3], [1, 0.2]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
};

export const CONSTELLATION_IDS = Object.keys(CONSTELLATIONS);
