// The maze: 26 hand-placed views in 4 areas. Schema: src/core/state.js header and
// docs/greybox-architecture.md ("World data"). Checked by src/core/validateWorld.js.
//
// Coordinates: 1280x720. Items are centred on the ground, clear of the exit boxes and
// of each other. Trunks stay out of the forward/left/right exit boxes.

const T = (depth, x, w) => ({ depth, shape: 'trunk', x, w, h: 0 });
const B = (depth, x, w, h) => ({ depth, shape: 'bush', x, w, h });
const R = (depth, x, w, h) => ({ depth, shape: 'rock', x, w, h });
const L = (depth, x, w, h) => ({ depth, shape: 'log', x, w, h });
const item = (id, role, name, x, y, extra = {}) => ({ id, role, name, x, y, ...extra });
const view = (id, area, label, exits, layers, extra = {}) => ({ id, area, label, layers, exits, items: [], ...extra });

export const WORLD = {
  // The Campfire Pack (the jam game) stays in the first forest: the way on into the next area never opens (the user,
  // 2026-12-18: the shelter area isn't part of this pack). Set false to walk the later areas (the full game's stubs).
  oneForest: true,
  startView: 'a1-edge',
  areas: {
    1: { id: 1, name: 'Dark edge of the forest', startView: 'a1-edge', clearingView: 'a1-clearing', miniGame: 'Fire', skill: 'flame', next: 2 },
    2: { id: 2, name: 'Cold, deeper woods', startView: 'a2-start', clearingView: 'a2-clearing', miniGame: 'ShelterStub', skill: 'shelter', next: 3 },
    3: { id: 3, name: 'Old-growth heart path', startView: 'a3-start', clearingView: 'a3-clearing', miniGame: 'TrackingStub', skill: 'footprint', next: 4 },
    4: { id: 4, name: 'Heart of the forest', startView: 'a4-start', clearingView: 'a4-heart', miniGame: 'StarSongStub', skill: null, next: null },
  },
  views: {
    // ---------- Area 1: dark edge. Loop path-fir-glade. Dead ends: stream (flint, hatchet), hollow (straight sticks). ----------
    'a1-edge': view('a1-edge', 1, 'forest edge', { forward: 'a1-path' },
      [T('far', 160, 50), T('far', 880, 60), T('mid', 330, 90), T('mid', 900, 110), B('mid', 740, 140, 60), B('near', 150, 220, 90)],
      { items: [item('a1-grass', 'tinder', 'dry grass', 250, 650, { art: 'tinder-bed' })],
        // Painted art: the style-key forest edge. The way forward sits on the painted path, right of centre,
        // and the wisp waits on it, at the top of the exit (the user's call, 2026-12-17).
        art: { key: 'a1-edge', exits: { forward: { x: 860, y: 400, w: 150, h: 200 } }, wisp: { x: 935, y: 430 } } }),
    'a1-path': view('a1-path', 1, 'worn path', { back: 'a1-edge', forward: 'a1-clearing', right: 'a1-glade', left: 'a1-fir' },
      [T('far', 200, 40), T('far', 420, 40), T('far', 780, 50), T('mid', 250, 100), T('mid', 800, 90), L('near', 180, 260, 50)],
      { items: [
        item('a1-twigs', 'tinder', 'twigs', 190, 670, { art: 'twig' }),
        item('a1-stick1', 'kindling', 'fallen stick', 690, 650, { art: ['kindling-1', 'stick'] }),
        // Moved from the fir (user, 2026-12-18); which flower is still the user's pick (not the pasqueflower).
      ],
        // Painted art (2026-12-18): forward is where the path climbs into the trees between the two trunks, left is
        // the big trunk with the dead branches, back the foot of the path. Right is the bottom-right corner, down
        // past the fallen log: a different way, not a turn back (the user's call, 2026-12-18). The wisp waits on
        // the path below the way forward; the items lie in the dry grass.
        art: { key: 'a1-path', wisp: { x: 340, y: 560 },
          exits: { forward: { x: 255, y: 390, w: 160, h: 190 }, left: { x: 0, y: 200, w: 140, h: 300 }, right: { x: 1100, y: 570, w: 180, h: 150 }, back: { x: 280, y: 600, w: 240, h: 120 } } } }),
    'a1-fir': view('a1-fir', 1, 'lichen-hung fir', { right: 'a1-path', forward: 'a1-glade', left: 'a1-hollow' },
      [T('far', 200, 30), T('far', 760, 30), T('mid', 250, 50), T('mid', 460, 45), T('mid', 800, 55), T('near', 960, 70)],
      { items: [
        // Only the lichen is found here (user, 2026-12-18): the bark went to the hollow, the flower to the path.
        item('a1-lichen', 'tinder', "old man's beard", 490, 610, { art: 'lichen', size: 0.33 }),
      ],
        // Painted art (2026-12-18): looking up into the tree, so there's no ground. Forward is the gap by the pale
        // birch trunks, left the dark foliage, right the open gap. The lichen hangs in the strands below the
        // branches; the wisp waits under the gap.
        art: { key: 'a1-fir', wisp: { x: 700, y: 560 },
          exits: { forward: { x: 620, y: 330, w: 160, h: 200 }, left: { x: 0, y: 220, w: 150, h: 260 }, right: { x: 1130, y: 200, w: 150, h: 280 } } } }),
    'a1-glade': view('a1-glade', 1, 'pine glade', { left: 'a1-path', back: 'a1-fir', forward: 'a1-stream' },
      [T('far', 180, 60), T('far', 900, 55), T('mid', 330, 130), T('mid', 760, 120), B('mid', 1000, 130, 70), R('near', 160, 200, 80)],
      { items: [
        item('a1-cone', 'tinder', 'old pine cone', 1010, 590, { art: 'cone', size: 0.6 }),
        item('a1-stick2', 'kindling', 'long stick', 420, 650, { art: ['kindling-2', 'stick'] }),
        item('a1-stick3', 'fuel', 'stout branch', 95, 670, { art: ['kindling-3', 'stick'] }),
      ],
      wonder: { id: 'w-fly1', type: 'fireflies', x: 380, y: 230, constellation: 'ember' },
        // Painted art (2026-12-18): forward is the gap between the trunks where the pale ground runs on, left the
        // open ground at the left edge, back the floor at the bottom. The wisp waits on the ground below the gap;
        // the items lie on the cone-strewn floor.
        art: { key: 'a1-glade', wisp: { x: 670, y: 505 },
          exits: { forward: { x: 600, y: 300, w: 140, h: 180 }, left: { x: 0, y: 330, w: 150, h: 220 }, back: { x: 520, y: 610, w: 260, h: 110 } } } }),
    'a1-stream': view('a1-stream', 1, 'the creek', { back: 'a1-glade' },
      [T('far', 240, 50), T('far', 960, 50), T('mid', 400, 80), R('mid', 740, 200, 70), R('near', 840, 260, 100), B('far', 140, 160, 40)],
      { items: [
        // Hidden by place, not by fading (user, 2026-12-18): a solid dark stone off to the right, among the dark stones at the edge.
        item('a1-flint', 'flint', 'glinting flint', 1212, 648, { hidden: true, art: 'flint', size: 0.45 }),
        item('a1-pebble', 'curiosity', 'quartz crystal', 210, 655, { art: 'quartz', size: 0.25 }), // on the gravel bank where the axe was (the user, 2026-12-18)
        // The Swedish torch's hatchet (design 2026-12-18, section 3): a tool, kept in the satchel, never used up.
        // The axe isn't found on the walk: it lies by the fire ring with the log (the user, 2026-12-18).
        // item('a1-hatchet', 'hatchet', 'axe', 210, 655, { art: 'hatchet' }),
      ],
        // Painted art (2026-12-18): the water bends away into the bushes; a dead end, so only the way back, at the
        // bottom. The wisp waits on the pale gravel bar; the quartz and hatchet lie on the gravel bank at the left,
        // the flint off to the side on the right bank.
        art: { key: 'a1-stream', wisp: { x: 580, y: 470 },
          exits: { back: { x: 440, y: 600, w: 400, h: 120 } } } }),
    'a1-hollow': view('a1-hollow', 1, 'root hollow', { right: 'a1-fir' },
      [T('far', 760, 60), T('mid', 300, 150), T('mid', 800, 100), L('near', 400, 380, 60), B('near', 940, 190, 70)],
      { items: [
        item('a1-bones', 'curiosity', 'small bones', 420, 600, { art: 'bones' }),
        // Bark off a fallen log (moved from the fir, user 2026-12-18).
        item('a1-bark', 'tinder', 'bark', 740, 565, { art: 'bark' }),
        // The log cabin's long straight sticks (design 2026-12-18, section 2): the cabin needs all three.
        // The log cabin's long straight sticks: out of the Campfire Pack for now (no cabin fire yet: the user, 2026-12-18).
        // item('a1-straight1', 'cabin', 'long straight stick', 610, 670, { art: ['cabin-stick', 'stick'] }),
        // item('a1-straight2', 'cabin', 'long straight stick', 860, 665, { art: ['cabin-stick', 'stick'] }),
        // item('a1-straight3', 'cabin', 'long straight stick', 1080, 580, { art: ['cabin-stick', 'stick'] }),
      ],
        // The Big Dipper, real and low in the north-west (src/data/skyShapes.js), fitted into the open sky at the
        // upper left, below the HUD and clear of the branches, above the far hills. The id keeps its old name: it's the wonder's state key.
        wonder: { id: 'w-star-antler', type: 'starMark', sky: 'bigDipper', box: { x: 55, y: 135, w: 135, h: 110 } },
        // Painted art (2026-12-18): boulders and fallen logs, a dead end. The way back (right) is the open ground
        // past the right-hand boulder. The wisp waits on the dirt by it; the bones lie by the rocks, the bark on
        // the fallen log and the long straight sticks by the fallen logs.
        art: { key: 'a1-hollow', wisp: { x: 990, y: 510 },
          exits: { right: { x: 1110, y: 300, w: 170, h: 220 } } } }),
    'a1-clearing': view('a1-clearing', 1, 'first clearing', { back: 'a1-path' },
      [T('far', 160, 50), T('far', 1000, 50), T('mid', 200, 60), T('mid', 980, 70), R('near', 150, 150, 50)],
      { clearing: true, unlock: { dir: 'forward', to: 'a2-start', requires: 'flame' },
        // Painted art (the layers above stay as the fallback). The target covers the ash bed and inner stones;
        // the way forward sits at the top, above the ring and above the missing-item outlines (LAYOUT.missingOutlineY).
        art: { key: 'a1-clearing', lit: true, target: { x: 650, y: 445, w: 520, h: 230 }, exits: { forward: { x: 580, y: 20, w: 120, h: 120 } } } }),

    // ---------- Area 2: cold woods. Loop fork-pool-ledge. Dead end: thicket. ----------
    'a2-start': view('a2-start', 2, 'cold edge', { back: 'a1-clearing', forward: 'a2-fork' },
      [T('far', 150, 60), T('far', 940, 60), T('mid', 260, 120), T('mid', 830, 130), B('near', 160, 260, 70)]),
    'a2-fork': view('a2-fork', 2, 'the fork', { back: 'a2-start', left: 'a2-pool', right: 'a2-ledge', forward: 'a2-clearing' },
      [T('far', 200, 50), T('far', 470, 40), T('far', 1020, 50), T('mid', 300, 100), T('mid', 880, 100), R('near', 940, 190, 60)],
      { items: [item('a2-branch1', 'branch', 'bent branch', 330, 620)] }),
    'a2-pool': view('a2-pool', 2, 'misty hollow', { right: 'a2-fork', forward: 'a2-ledge', left: 'a2-thicket' },
      [T('far', 260, 80), T('far', 900, 80), B('mid', 320, 220, 60), B('mid', 730, 240, 70), R('near', 160, 200, 70)],
      { items: [item('a2-branch2', 'branch', 'drooping branch', 940, 600)],
        wonder: { id: 'w-pause-mist', type: 'wispPause', points: [[300, 330], [520, 250], [760, 230], [960, 300], [760, 360]] } }),
    'a2-ledge': view('a2-ledge', 2, 'rocky ledge', { left: 'a2-fork', back: 'a2-pool' },
      [T('far', 170, 45), T('mid', 330, 90), R('mid', 760, 260, 110), R('near', 880, 250, 90), T('far', 1000, 40)],
      { items: [item('a2-branch3', 'branch', 'snapped branch', 300, 590)],
        wonder: { id: 'w-stag1', type: 'stag', x: 980, y: 435 } }),
    'a2-thicket': view('a2-thicket', 2, 'dark thicket', { right: 'a2-pool' },
      [T('far', 780, 60), T('mid', 300, 140), T('mid', 820, 110), B('mid', 480, 110, 80), B('near', 160, 300, 100), B('near', 800, 280, 90)],
      { items: [item('a2-branch4', 'branch', 'tangled branch', 640, 600)],
        wonder: { id: 'w-star-ember', type: 'starMark', constellation: 'ember', x: 330, y: 150, size: 90 } }),
    'a2-clearing': view('a2-clearing', 2, 'cold clearing', { back: 'a2-fork' },
      [T('far', 170, 50), T('far', 1010, 50), T('mid', 220, 70), T('mid', 960, 70), L('near', 740, 300, 50)],
      { clearing: true, unlock: { dir: 'forward', to: 'a3-start', requires: 'shelter' } }),

    // ---------- Area 3: old growth, sparse and tall. Loop hall-grove-giant. Dead ends: burrow, overlook. ----------
    'a3-start': view('a3-start', 3, 'great trunks', { back: 'a2-clearing', forward: 'a3-hall' },
      [T('far', 240, 90), T('far', 940, 90), T('mid', 330, 200)]),
    'a3-hall': view('a3-hall', 3, 'the long hall', { back: 'a3-start', left: 'a3-grove', right: 'a3-giant', forward: 'a3-clearing' },
      [T('far', 200, 80), T('far', 880, 80), T('mid', 300, 170), T('mid', 740, 170)]),
    'a3-grove': view('a3-grove', 3, 'ferny grove', { right: 'a3-hall', forward: 'a3-giant', left: 'a3-burrow' },
      [T('far', 280, 70), T('mid', 740, 220), B('near', 140, 280, 80), R('near', 900, 200, 60)],
      { wonder: { id: 'w-fly2', type: 'fireflies', x: 430, y: 260, constellation: 'path' } }),
    'a3-giant': view('a3-giant', 3, 'the giant tree', { left: 'a3-hall', back: 'a3-grove', right: 'a3-overlook' },
      [T('far', 160, 60), T('mid', 330, 230), T('mid', 800, 70), B('near', 880, 220, 60)],
      { wonder: { id: 'w-pause-giant', type: 'wispPause', points: [[420, 380], [440, 260], [460, 140], [600, 80], [820, 140]] } }),
    'a3-burrow': view('a3-burrow', 3, 'old burrow', { right: 'a3-grove' },
      [T('far', 800, 100), T('mid', 300, 180), R('mid', 760, 200, 80), L('near', 380, 420, 60)],
      { wonder: { id: 'w-star-path', type: 'starMark', constellation: 'path', x: 330, y: 150, size: 90 } }),
    'a3-overlook': view('a3-overlook', 3, 'quiet overlook', { left: 'a3-giant' },
      [T('far', 220, 60), T('far', 1000, 60), R('mid', 840, 260, 70), R('near', 150, 260, 70)],
      { wonder: { id: 'w-stag2', type: 'stag', x: 400, y: 435 } }),
    'a3-clearing': view('a3-clearing', 3, 'tall clearing', { back: 'a3-hall' },
      [T('far', 200, 90), T('far', 940, 90), T('mid', 260, 100), T('mid', 900, 100)],
      { clearing: true, unlock: { dir: 'forward', to: 'a4-start', requires: 'footprint' } }),

    // ---------- Area 4: heart. Open ring of trunks. Loop ring-west-east. Dead end: spring. ----------
    'a4-start': view('a4-start', 4, 'heart gate', { back: 'a3-clearing', forward: 'a4-ring' },
      [T('far', 220, 70), T('far', 960, 70), T('mid', 300, 90), T('mid', 850, 90)]),
    'a4-ring': view('a4-ring', 4, 'ring of trunks', { back: 'a4-start', left: 'a4-west', right: 'a4-east', forward: 'a4-heart' },
      [T('far', 140, 60), T('far', 330, 60), T('far', 480, 60), T('far', 740, 60), T('far', 900, 60), T('far', 1060, 60)]),
    'a4-west': view('a4-west', 4, 'west of the ring', { right: 'a4-ring', forward: 'a4-east', left: 'a4-spring' },
      [T('far', 260, 70), T('far', 450, 70), T('mid', 760, 120), B('near', 150, 220, 60)]),
    'a4-east': view('a4-east', 4, 'east of the ring', { back: 'a4-west', left: 'a4-ring' },
      [T('far', 300, 60), T('mid', 250, 110), T('far', 800, 70), T('far', 980, 70), R('near', 900, 220, 60)]),
    'a4-spring': view('a4-spring', 4, 'still spring', { right: 'a4-west' },
      [T('far', 240, 60), T('far', 900, 60), R('mid', 400, 220, 70), B('near', 760, 260, 70)]),
    'a4-heart': view('a4-heart', 4, 'the heart', { back: 'a4-ring' },
      [T('far', 140, 70), T('far', 300, 70), T('far', 470, 60), T('far', 740, 60), T('far', 900, 70), T('far', 1050, 70)],
      { clearing: true }),
  },
};
