// Every tunable number in the core-loop prototype lives here.
// Greybox colours only: none of these are look-and-feel decisions.

export const CONFIG = {
  // --- Screen (16:9, scaled to fit with letterbox bars) ---
  screen: { width: 1280, height: 720 },

  // --- Rules ---
  rules: {
    // SPEC.md says "you don't lose". This prototype adds one lose condition
    // (the ember goes out) for testing. Set to false to match the spec.
    loseEnabled: true,
    requiredRoles: ['tinder', 'kindling', 'fuel', 'flint'],
    minPerRole: 1,
    extrasCap: 2, // each role's bonus counts at most 2 extras (SPEC.md)
  },

  fire: {
    kindlingTaps: 3, // taps to lean the kindling into a teepee
    spark: {
      sweepSpeed: 0.9, // bar widths per second
      target: 0.5, // centre of the catch zone, 0..1 along the bar
      windowBase: 0.12, // catch-zone width, as a fraction of the bar
      windowPerExtraTinder: 0.05,
    },
    breath: {
      fillPerSec: 0.45, // meter fraction per second while holding
      fillPerExtraKindling: 0.12,
      drainPerSec: 0.35, // meter fraction per second when released early
      catchAt: 0.7, // let go at or above this (and below 1.0) to catch
      dimTo: 0.2, // the meter drops to this when you overblow
      maxOverblows: 3, // overblow this many times and the ember goes out (lose)
    },
  },

  // --- World: views as data ---
  world: {
    startView: 'edge',
    fireView: 'clearing',
    views: {
      edge: {
        label: 'Forest edge',
        exits: { forward: 'path' },
        wisp: 'forward',
        items: [{ id: 'grass', role: 'tinder', x: 380, y: 560 }],
      },
      path: {
        label: 'Dark path',
        exits: { forward: 'fork', back: 'edge' },
        wisp: 'forward',
        items: [
          { id: 'twigs', role: 'kindling', x: 300, y: 520 },
          { id: 'bark', role: 'tinder', x: 960, y: 470 },
        ],
      },
      fork: {
        label: 'Fork in the path',
        exits: { left: 'stream', right: 'clearing', back: 'path' },
        wisp: 'left',
        items: [
          { id: 'sticks', role: 'fuel', x: 640, y: 540 },
          { id: 'cone', role: 'kindling', x: 900, y: 600 },
        ],
      },
      stream: {
        label: 'Stream bed',
        exits: { back: 'fork' },
        wisp: 'back',
        items: [
          { id: 'flint', role: 'flint', x: 700, y: 600, hidden: true },
          { id: 'branch', role: 'fuel', x: 400, y: 450 },
        ],
      },
      clearing: {
        label: 'Clearing',
        exits: { back: 'fork' },
        wisp: null,
        items: [],
      },
    },
  },

  // --- Layout (pixels in the 1280x720 space) ---
  layout: {
    itemSize: { w: 70, h: 50 },
    hiddenItemAlpha: 0.35, // the flint is half-buried
    exits: {
      forward: { x: 590, y: 300, w: 100, h: 200 },
      left: { x: 0, y: 220, w: 110, h: 300 },
      right: { x: 1170, y: 220, w: 110, h: 300 },
      back: { x: 440, y: 650, w: 400, h: 60 },
    },
    wisp: { radius: 14, bobPixels: 8, bobPerSec: 1.3, offsetY: -30 },
    ring: { x: 640, y: 470, w: 260, h: 120 },
    outlineGap: 20, // space between missing-item outlines above the ring
    hud: { x: 20, y: 20, slot: 34, gap: 8 },
    sparkBar: { x: 340, y: 230, w: 600, h: 30 },
    sparkMarker: { w: 10 },
    meter: { x: 1000, y: 260, w: 50, h: 300 },
    message: { x: 640, y: 120, fontSize: 26 },
    title: { x: 20, y: 680, fontSize: 18 },
    labelFontSize: 14,
    labelGap: 10, // item label distance below its box
    hintGap: 20, // hint text distance below the spark bar / meter
    outlineStroke: 2,
    // Ring fill bands, as fractions of ring height measured from its centre
    tinderBand: { top: 0.25, h: 0.25 },
    kindlingBand: { top: -0.25, h: 0.5 },
    kindlingGap: 4,
    endText: { fontSize: 48, hintFontSize: 22, hintGap: 60 },
    fireGlow: { w: 120, h: 140, growPerFuel: 30 },
  },

  colors: {
    background: 0x1e1e1e,
    ground: 0x2b2b2b,
    groundTop: 430,
    tree: 0x3a3a3a,
    trees: [80, 240, 1040, 1180], // x positions of grey trunk boxes
    treeW: 60,
    exit: 0x555555,
    exitAlpha: 0.6,
    wisp: 0xc4f2f4,
    roles: {
      tinder: 0xd8c27a,
      kindling: 0xa07040,
      fuel: 0x6b4a2b,
      flint: 0x9fb4c8,
    },
    ring: 0x444444,
    outline: 0xffffff,
    sparkBar: 0x333333,
    sparkZone: 0x3f7f5f,
    sparkMarker: 0xffe28a,
    meterBack: 0x333333,
    meterFill: 0xff9a3c,
    meterCatch: 0x3f7f5f,
    fire: 0xff7a1a,
    text: '#dddddd',
    win: '#ffd27a',
    lose: '#9aa0a6',
    overlay: 0x000000,
    overlayAlpha: 0.6,
  },

  // Restart key (the only keyboard input)
  restartKey: 'R',
};
