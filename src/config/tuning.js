// Every tunable number in the game lives here (pixels are in the 1280x720 design space).

export const SCREEN = { width: 1280, height: 720 };

// Draw order, low to high.
export const DEPTH = {
  sky: 0,
  far: 10,
  mid: 20,
  near: 30,
  items: 40,
  exits: 45,
  wonders: 50,
  wisp: 60,
  hud: 80,
  overlay: 90,
  top: 100,
};

export const FADE = {
  viewOutMs: 250, // fade between views
  viewInMs: 250,
  sceneMs: 600, // fade into/out of mini-games and areas
  openingTitleHoldMs: 2500, // title glows at the bottom of the opening view...
  openingTitleFadeMs: 1500, // ...then fades as you move forward
  openingInMs: 1500, // the black opening screen's wisp fades up
  openingArtDelayMs: 1500, // then the forest edge painting starts to rise behind it (user's pick, 2026-12-17)...
  openingArtMs: 5000, // ...slowly, to full
  openingHandoverMs: 700, // on the tap: the opening wisp fades and the painting finishes rising, then the walk begins
};

// Walking between views (src/core/walkMotion.js; design docs/superpowers/specs/2026-12-18-walk-zoom-design.md).
// Forward: the camera eases in by `zoom` toward the exit over `ms`, fading to dark over the last `fadeShare` of it,
// then the next view arrives `arriveZoom` zoomed in and settles over `arriveMs`. Left/right: a slide of `slide` of
// the screen width over `sideMs`. Back: the plain fade (FADE). Dev URL: &walkZoom= &walkMs= &arriveZoom= &slide=
export const WALK = { zoom: 0.08, ms: 900, fadeShare: 0.45, arriveZoom: 0.03, arriveMs: 500, slide: 0.025, sideMs: 700 };

// The top bar (skill marks, satchel, mute): off for the jam build, a fire-building game with no other skills and no
// sound yet; it only confused players (the user, 2026-12-18). Turn on again once those exist.
export const HUD_ON = false;

// The studio sign-off on the opening, as in Boopity Booper (Allura script), in the wisp's blue with a soft glow,
// bottom-left, with "lofi games for the everyday" small beneath (the user, 2026-12-18). It fades in with the opening and out on the first tap.
export const SIGNOFF = { lines: ['Chalantify! -we care-', 'lofi games for the everyday'], fontFamily: 'Allura',
  sizes: [22, 22], left: 40, // both small: a side note (the user, 2026-12-18)
  bottom: 690, gap: 4, alpha: 0.85, glowBlur: 14, inMs: 2500, delayMs: 800,
  holdMs: 3500, outMs: 2000, endDelayMs: 2500,
  heart: { size: 13, gap: 6, line: 1.6 } }; // the little heart after "everyday" // the opening: fades out after holdMs; the ending: in endDelayMs after the swans

// The closing words, bottom right at the very end (src/shared/signoff.js addClosing; the user's pick, 2026-12-18).
export const CLOSING = { lines: ['Thank you for sitting by the fire.', 'Shelter Pack · coming soon'], sizes: [24, 16],
  spacing: [2, 3], right: 1240, bottom: 690, gap: 4, glowBlur: 14, smallAlpha: 0.85 };

// The game's name and this pack's (the jam game is the first pack: the user, 2026-12-18).
export const GAME_TITLE = 'Thrum of the Land';
export const PACK_TITLE = 'Campfire Pack';

export const LAYOUT = {
  horizonY: 430, // where the ground starts
  // Baselines for grey silhouette layers (bushes and rocks sit on these; trunks rise from them).
  groundLine: { far: 440, mid: 520, near: 720 },
  layerAlpha: { far: 1, mid: 1, near: 1 },
  itemSize: { w: 64, h: 44 },
  itemArtBox: { w: 150, h: 100 }, // a walk item's cut-out is fitted inside this box (its tap area), keeping its shape
  // How a walk item stands out without text (dev URL &itemLook=light|glow until the user picks one).
  itemLook: {
    light: { color: 0xd6e0cf, alpha: 0.28, pulse: 0.3, periodMs: 3200 }, // a pale moonlit tone laid over the cut-out's own shape
    glow: { color: 0x6fb8f0, outer: 1.6, quality: 0.1, distance: 22, pulse: 0.35, periodMs: 3200, haloRadius: 90, haloAlpha: 0.3 }, // wisp blue (palette.js WISP_COLOR)
  },
  // Hidden things (the flint) are hidden by where they lie, not by fading (user, 2026-12-18): a cut-out is drawn
  // solid with its glow scaled by hiddenItemGlow; only a grey stand-in box is still drawn at hiddenItemAlpha.
  itemMote: { radius: 26, alpha: 0.55, pulseMs: 1600 }, // a find with no cut-out yet, on a painted view
  itemMinTap: { w: 110, h: 90 }, // the smallest tap area for a walk item drawn small (`size` on the item)
  hiddenItemAlpha: 0.5,
  hiddenItemGlow: 0.5,
  labelFontSize: 14,
  exits: {
    forward: { x: 580, y: 280, w: 120, h: 220 },
    left: { x: 0, y: 200, w: 120, h: 320 },
    right: { x: 1160, y: 200, w: 120, h: 320 },
    back: { x: 440, y: 655, w: 400, h: 55 },
  },
  exitAlpha: 0.35,
  // The way on, on painted views: a breathing Aspen leaf glow at the exit's centre in place of its grey box, sized
  // like the user's preview (notes/way-on-greens.html, option 2). Ovals, `aspect` times wider than tall (radius is
  // the half-height), and a little darker than the first round ones (0.6 / 0.25) (user, 2026-12-18).
  wayOn: { radius: 88, aspect: 1.6, alpha: 0.5, // smaller and softer: the bigger ones were too much (user, 2026-12-18)
    pulseScale: 0.1, pulsePeriodSec: 3.2 },
  exitGlow: { radius: 66, aspect: 1.6, alpha: 0.33, pulseScale: 0.1, pulsePeriodSec: 3.2 }, // every other exit on a painted view: faint (user, 2026-12-17)
  clearingTarget: { x: 640, y: 500, w: 260, h: 110 }, // the tappable centre of a clearing
  hud: { x: 20, y: 20, size: 40, gap: 12, hitPad: 8, labelGap: 3 }, // hitPad makes 56px finger targets
  satchel: { cols: 6, cell: 110, gap: 16, top: 160 },
  outlineGap: 20,
  outlineStroke: 2,
  barrierBar: { h: 6, angle: 8, overhang: 1.15 }, // the slanted bars across a locked exit
  missingOutlineY: 200, // centre line of the missing-item outlines at the area 1 clearing
  outlineLabelGap: 4,
  // Navigation layer (views, opening title, HUD details).
  viewLabel: { x: 12, y: 708, fontSize: 12 }, // bottom-left internal view name (y is the baseline area)
  // The opening title: Josefin Sans, letter-spaced, full brightness with a soft glow, "like glow in the dark"
  // (the user's picks, 2026-12-17). letterSpacing is in px; glowBlur is the glow's blur in px.
  title: { y: 625, fontSize: 40, alpha: 1, inMs: 1200, fontFamily: 'Josefin Sans', letterSpacing: 5, glowBlur: 18, fontWaitMs: 2000,
    subtitle: { dy: 42, fontSize: 20, letterSpacing: 6, alpha: 0.85 } }, // "Campfire Pack", smaller, under the title
  barrierBars: 4, // the locked exit: a dark block with this many branch bars across it
  itemFlyMs: 450, // a gathered item flies to the satchel icon (or, with HUD_ON false, lifts and fades where it lay)
  itemLiftPx: 40,
  itemFlyScale: 0.3,
  hudLabelFontSize: 11,
  hudSlotPitch: 72, // centre-to-centre spacing of HUD squares, wide enough for their labels
  satchelLabelFontSize: 13,
  satchelSwatch: { w: 70, h: 48, dy: 10, labelGap: 6 }, // one item on the nature table
  satchelArtBox: { w: 90, h: 58 }, // an item's cut-out on the nature table, its bottom level with the swatch's
  doneMarkAlpha: 0.8, // areas 2-3 clearing "done" outline
};

export const RULES = {
  requiredFireRoles: ['tinder', 'kindling', 'fuel', 'flint'], // the first fire's (the teepee's) needs, as roles
  minPerRole: 1,
  // The three fires, always built in this order in the same ring (design 2026-12-18): each needs its own materials
  // (how many of each role must be in the satchel), and building it uses them up, except the kept tools
  // (keptRoles: the flint is struck, the hatchet swung; neither is spent). Extras carry over to the next fire.
  // The Swedish torch's log lies ready beside the ring (it's no satchel item), so it needs only tinder and the tools.
  // The Campfire Pack ships with two fires: the teepee, then the Swedish torch (the user, 2026-12-18: no time for the
  // log cabin; it's built and waits for an update: put 'cabin' back between them, and the straight sticks in world.js).
  fireOrder: ['teepee', 'torch'],
  fireNeeds: {
    teepee: { tinder: 1, kindling: 1, fuel: 1, flint: 1 },
    cabin: { tinder: 1, kindling: 1, cabin: 3, flint: 1 }, // cabin: the long straight sticks from the root hollow
    torch: { tinder: 1, flint: 1 }, // the axe lies by the ring with the log, not gathered (the user, 2026-12-18)
  },
  keptRoles: ['flint', 'hatchet'],
  extrasCap: 2, // each bonus counts at most 2 extras (SPEC.md)
  flintHintPasses: 2, // pass the flint this many times and the wisp hovers near it
};

// The soft glow disc every glow image is drawn from (src/shared/glowTexture.js): its radius in px, and the
// stacked circles that build its alpha toward the middle. Glow images scale by (wanted radius / r).
export const GLOW_TEXTURE = { r: 64, steps: 16, stepAlpha: 0.07 };

// Cut-outs are prepared at this many times the size they're drawn (the prep page multiplies each piece's height by
// it, and FireView's artS divides by it), so on-screen sizes stay the same but pieces stay crisp on dense phone
// screens (design 2026-12-18, section 1).
export const PIECE_RES = 2;

export const FIRE = {
  // Each fire's steps, in order (src/core/fireRules.js; a step's kind is stepKind(id)). The teepee is the user's
  // order (2026-12-18): tinder, kindling, spark, blow, bigger sticks, blow more. The log cabin and Swedish torch
  // will list their own.
  // Each type may override kindlingTaps, spark (windowBase, windowPerExtraTinder) and breath (fillPerSec, catchAt,
  // rounds: how many catches its first breath needs before it takes). For the user to try on the phone.
  types: {
    teepee: { steps: ['tinder', 'kindling', 'spark', 'breath', 'feed', 'breathMore'] },
    // The log cabin (design section 2): a quick tinder and kindling core (one tap each), the straight sticks stacked
    // in crossing layers (stack: one tap per slot in FIRE.view.cabin), a shorter spark, then breaths that struggle
    // to get air in: several catches before it takes. No feed: the stacked sticks are its fuel.
    cabin: {
      steps: ['tinder', 'kindling', 'stack', 'spark', 'breath'],
      kindlingTaps: 1,
      spark: { windowBase: 0.16, windowPerExtraTinder: 0.04 }, // wider: the narrow one was too hard (playtest, 2026-12-18)
      breath: { rounds: 3, fillPerSec: 0.4, catchAt: 0.72 },
    },
    // The Swedish torch (design section 3, changed by the user 2026-12-18): the log lies beside the ring and a tap on
    // it stands it on end in the ring (stand: the user's playtest), then the hatchet, two cuts that cross on the log's
    // top, so it stands in four even-ish pieces (split: a tap on the hatchet, then one tap on the log per cut), a tap
    // to bind the pieces with twine, tinder into the middle of the cross, a very short spark, then a few blows: after
    // the first catch it holds a small flame, each blow kicks it up (roundFlames: the flame held after each catch short
    // of the last), and the last makes it roar (playtest). It burns by itself: no feed. Never put out.
    torch: {
      steps: ['stand', 'split', 'twine', 'tinder', 'spark', 'breath'],
      cuts: 2,
      spark: { windowBase: 0.13, windowPerExtraTinder: 0.03 }, // still the trickiest, but catchable (playtest, 2026-12-18)
      breath: { rounds: 3, fillPerSec: 0.4, catchAt: 0.75, roundFlames: [0.25, 0.45] },
    },
  },
  kindlingTaps: 3,
  minFeedSticks: 3, // the feed step always lays on at least this many bigger sticks (the user, 2026-12-18)
  spark: {
    sweepSpeed: 0.9, // bar widths per second
    target: 0.5,
    windowBase: 0.18, // matched to a first-time player (Curves lab, 2026-12-15)
    windowPerExtraTinder: 0.05,
  },
  breath: {
    fillPerSec: 0.45,
    catchWidenPerExtraKindling: 0.1, // extra kindling lowers catchAt, so the release window grows (Breakpoints lab, option A)
    drainPerSec: 0.35,
    catchAt: 0.7, // let go at or above this, and below 1.0, to catch
    dimTo: 0.2, // the meter drops here when you hold too long (the ember never goes out)
  },
  // The second breath, after the bigger sticks go on ('breathMore'): the same meter, with these in place of
  // FIRE.breath's (anything left out is the same). Extra kindling widens its catch band too. For the user to try.
  breathMore: { fillPerSec: 0.45, catchAt: 0.7 },
  // On painted art, before the fire: a soft wisp-blue marker in the ring that says "tap here" (user's idea, 2026-12-16).
  // Two versions for the user to pick (2026-12-17): 'glow' (two pulsing glows) or 'outline' (a thin ellipse over the
  // ash bed, with a fainter glow). dy moves it off the target's centre (0: the target was moved up 20 px onto the ash bed on 2-17, so the fire lands where the marker shows).
  ringMarker: {
    dy: 0, radius: 110, alpha: 0.35, coreRadius: 45, coreAlpha: 0.3, pulseScale: 0.12, pulsePeriodSec: 2.4,
    outline: { w: 260, h: 78, stroke: 3, alpha: 0.45 }, // fits the painted ash bed, clear of the stones
  },
  layout: {
    ring: { x: 640, y: 500, w: 280, h: 120 }, // the greybox ring; on painted art the ring is the clearing's art target
    // The step UI stays clear of the ring (the painted ring spans x 390-910, y 350-580): the spark bar above it,
    // the breath meter at the right edge.
    sparkBar: { x: 340, y: 160, w: 600, h: 10, markerW: 5 }, // thinner (the user, 2026-12-18)
    meter: { x: 1214, y: 230, w: 14, h: 300 }, // thinner (the user, 2026-12-18)
  },
  // Putting the fire out: the shovel in the painted dirt up and left of the ring, and the pail right of it, in today's
  // 280-wide ring units from the ring's centre (FireView.at), so they sit beside the painted ring too.
  // hit is each one's tap area (ring units), a little bigger than its drawing so it's easy to tap on a phone.
  putOutLayout: {
    shovel: { dx: -194, dy: -62, hit: { w: 90, h: 130 } }, // where its blade meets the painting's bare dirt (about 290, 330), up and left of the ring: a placement for the user to check on the phone
    pail: { dx: 235, dy: 30, w: 52, h: 58, hit: { w: 120, h: 120 } },
  },
  // Fire scene visuals (mini-games engineer). Positions are relative to the ring's centre unless named x/y.
  view: {
    ringStroke: 4,
    // The tinder pile (ring units from the bed's centre, dy below the ring's): pileDy lifts the pile's pictures back
    // onto the painted ash, clear of the front stones; cone is where the pine cone lies in it; twigs are where the
    // twig cut-outs lie, packed close, each turned deg from upright. w and h size the greybox stand-in.
    tinderBed: { w: 190, h: 36, dy: 18, pileDy: -8, cone: { dx: 24, dy: -4 }, twigs: [{ dx: -26, dy: -6, deg: 64 }, { dx: 4, dy: -2, deg: -72 }] },
    // The bigger sticks (the feed step) lean from the bed to the full teepee's apex, h above their feet (baseDy above
    // the bed). The kindling is small (the user's playtest, 2026-12-18): h tall, its feet spread across the grass pile
    // (baseDy above the bed), the tips meeting just above it. The ash bed is the inside of the ring of stones (an
    // ellipse in ring units from the ring's centre): every piece stays inside it.
    teepee: { h: 120, baseDy: 14 },
    kindling: { h: 48, spread: 30, baseDy: 4, stickW: 5 },
    ashBed: { dx: -4, dy: 8, rx: 84, ry: 29 },
    ghostAlpha: 0.35, // the faint "next thing goes here" outline
    ghostPulseMs: 900,
    // The flint in the middle of the tinder, just left of the pine cone, where you strike it (the user, 2026-12-18), in
    // ring units (FireView.at); on the Swedish torch, resting on the log top by the tuft. A soft wisp-blue outline
    // (glow: outer strength, distance) makes it stand out. Each strike throws sparks off its top (strike).
    flint: { dx: 4, dy: 12, w: 70, h: 44, torch: { dx: 15, dy: -73 }, glow: { outer: 3, distance: 14, pulse: 0.35, pulseMs: 1400 } },
    // sparks as streaks (the user, 2026-12-18): thin bright lines flying fast and gone quickly; len and w in ring units
    strike: { count: 12, len: 9, w: 1.2, riseMs: 260, upPx: 55, sidePx: 40, catchCount: 4 }, // sparks off the flint's top; on a catch, catchCount land in the tinder
    sparkGlow: { radius: 11, alpha: 0.3 },
    fizzle: { count: 7, radius: 4, spreadPx: 60, riseMs: 550 },
    // The ember while you blow: hidden (show: false). The filled disc, then a thin ring, were too much, and the second
    // breath never had one (the user, 2026-12-18); the breath meter and the flame carry it. ringW: the ring's line width.
    // The kindling ember instead (the user, 2026-12-18): from the catch, a tiny glowing ember in the grass, like the last
    // ember of putting out but the other way round, with a thin wisp of smoke; it grows and brightens as you blow and
    // hands over to the flames. Sizes in ring units at no breath (0) and full breath (1).
    kindle: { h: [10, 20], w: [7, 12], alpha: [0.55, 0.95], flickerSec: 0.7, flicker: 0.12,
      smoke: { count: 7, riseSec: 2.6, risePx: 85, size: 0.22, grow: 2.6, alpha: 0.42, swayPx: 8, // more visible (user, 2026-12-18)
        // A breath that catches but doesn't take yet (the log cabin's struggle for air): the same wisp swells for a
        // moment, thicker, bigger and quicker, then settles (in place of the round puffs: the user's playtest, 2026-12-18).
        swell: { inMs: 250, outMs: 1600, alpha: 1.9, size: 1.7, speed: 1.6 } } },
    ember: { show: false, dy: -6, radius: 12, ringW: 2, minAlpha: 0.25, glowRadius: 40, glowAlpha: 0.1, glowGrow: 0.5, dimAlpha: 0.15, dimMs: 700 },
    caughtFlashMs: 350,
    caughtFlashScale: 1.3, // the ember glow pops to this size when the spark catches
    // The waiting bigger sticks beside the ring, stacked upward, in ring units; a cut-out is drawn len long (its
    // own size was a hairline on the phone), w and h size the grey stand-in.
    feedSticks: { dx: 240, dy: 110, w: 100, h: 14, gap: 24, len: 110 },
    fire: { growMs: 450 }, // the flame and firelight ease to a new look over this
    holdLitMs: 2600, // how long the lit fire holds before going back to the clearing
    // Putting it out (stand-in drawings until the shovel and pail cut-outs exist), in ring units unless named.
    putOut: {
      shovel: { len: 91, w: 8, bladeW: 29, bladeH: 34, angle: 12 }, // the stand-in, standing in the dirt: its handle leans angle degrees right
      pailHandle: { r: 0.55, w: 3 }, // r: the handle's radius as a share of the pail's width
      // A shovelful of dirt (user, 2026-12-18: real dirt, not a round blob): `chunks` crumbs cut from the painting's own
      // bare dirt (patch: a rect of the firelit clearing, 1280x720 px) leave the blade together, spread a little in
      // the air (each arc arcPx +- arcJitter, delayed up to staggerMs) and land across spreadPx of the ash, slide a
      // few px (bouncePx) and fade (fadeMs). size: each crumb's width range; lift: brightens the sample so it reads at night.
      scoop: { ms: 650, arcPx: 120, arcJitter: 0.22, staggerMs: 45, landDy: 4, chunks: 18, size: [6, 15], spreadPx: 46, spreadY: 10, // bladeDy: where on the blade they start
        bouncePx: 7, fadeMs: 520, spinDeg: 240, lift: 0.17, bladeDy: -14,
        patch: { x: 440, y: 228, w: 120, h: 66 }, crumb: { sides: 7, jag: 0.45, squash: 0.75, texPx: 40, kinds: 8 } },
      // The pail is carried over the fire (hover, from the ring's centre, eased over moveMs), tips (tiltDeg over
      // tiltMs) and pours a thin stream (user, 2026-12-18: a stream, not round blobs) for pourMs, then goes back.
      // stream: its width at the lip (w) thinning by taper, wobble px sideways in `waves` ripples moving at waveHz,
      // span timings as shares of pourMs (putOutLook.streamSpan); alpha its body; glint: firelight down its fire side.
      // drops: elongated droplets slipping off the stream's edges (perSec, len x w, lifeMs); splash: droplets
      // kicked up where it lands. The steam is the fire's own (FireView).
      pour: { tiltDeg: -62, moveMs: 380, tiltMs: 260, pourMs: 1100, hover: { dx: 70, dy: -118 }, land: { dx: 14, dy: 0 }, lip: { inX: 0.1, inY: 0.05 }, // lip: in from the pail's top corner, as shares of its size
        stream: { w: 6, taper: 0.45, wobble: 3, waves: 1.6, waveHz: 2.2, startAt: 0.05, stopAt: 0.78, fall: 0.17, alpha: 0.42, coreAlpha: 0.3, glint: 0.4 },
        drops: { perSec: 40, len: 9, w: 3, lifeMs: 300, alpha: 0.75 },
        splash: { perSec: 50, len: 6, w: 2.4, upPx: 30, sidePx: 26, lifeMs: 340, alpha: 0.7 } },
      // The stirring stick (user, 2026-12-18: much bigger): len x w (ring units) as drawn, the cut-out stretched to
      // it; its tip circles (rx, ry) in the ash; lean: its top's sideways share of len.
      stir: { len: 165, periodSec: 1.1, rx: 34, ry: 10, lean: 0.35, w: 11, restAlpha: 0.75 },
      nudge: { scale: 1.12, ms: 160 }, // a tap away from the dirt or pail nudges the one to tap
      holdOutMs: 2200, // how long the cold ring holds before going back to the clearing
      settleMs: 1600, // once it's cold, the steam fades away, leaving the painting's own grey ash (shorter than holdOutMs)
    },
    hint: { y: 685, fontSize: 18 },
    safetyHint: { y: 655, fontSize: 16 }, // the hatchet's one-line safety hint, just above the step hint
    // The log cabin (rebuilt after the user's playtest, 2026-12-18): a real log cabin seen corner-on, so from the front
    // it's a diamond in the ring (src/core/cabinLayout.js cabinLogs). One slot per stack tap, in order: each layer is
    // two parallel logs on opposite sides of the square ('rising' or 'falling' diagonal; back: behind the core, else
    // in front), the next layer the other two sides, resting across the ends of the one below. In ring units from the
    // ring's centre: dy the square's middle, half its half-width on screen (taper: a share smaller per layer up),
    // slant its depth as a share of that, over how far the logs reach past each corner, rest how much of the lower
    // layer's thickness each layer rises. layers[i].w is the logs' thickness: biggest at the bottom. Logs use the
    // cabin-stick cut-out (else stick, else a grey log). The waiting sticks lie beside the ring like the feed sticks.
    cabin: {
      dy: 9, half: 56, slant: 0.44, taper: 0.06, over: 0.1, rest: 0.9,
      layers: [{ w: 14 }, { w: 12.5 }, { w: 11 }],
      slots: [
        { layer: 0, dir: 'rising', back: true }, { layer: 0, dir: 'rising' },
        { layer: 1, dir: 'falling', back: true }, { layer: 1, dir: 'falling' },
        { layer: 2, dir: 'rising', back: true }, { layer: 2, dir: 'rising' },
      ],
      cornerEnd: 0.3, // each log's end at the side corners is drawn with its layer, over the others (corners cross right)
      waiting: { dx: 240, dy: 110, gap: 22, len: 140, w: 13 }, // a little longer than the waiting bigger sticks
      // The small teepee core inside: the tinder pile at this share of its size, the kindling's height and spread at these shares of the teepee's.
      core: { tinder: 0.3, kindling: 0.7, spread: 0.45 },
    },
    // The Swedish torch: the log standing on end in the middle of the ring (w, h in ring units; its foot sits dy
    // below the ring's centre), the grey stand-in's top ellipse (topH share of w), and the cuts: one per hatchet
    // tap, each straight across the top through its centre, turned deg as seen from above (0: left to right, 90:
    // toward you), so the two make a cross and four even-ish pieces (a few degrees off square on purpose). Each
    // shows down the log's front for `depth` of its height where it meets the front or the sides.
    // twine binds the pieces (the twine step): bands at these shares of the way down, w thick, each wound twice
    // (a second strand offset `strand`), with a knot on the last band at knotDx (share of the half-width) and two
    // loose ends hanging `tail` long. The spool lies right of the ring (in ring units) while you tie it.
    // tinder is the tuft tucked into the middle of the cross (scale of the tinder pile's cut-out, or grey w x h).
    // flameDy places the flame and ember on the log's top.
    // The hatchet waits right of the ring; while cutting it moves up beside the log top (swing: a quick chop).
    // lying: before the stand step the log lies on its side left of the ring (dx, dy in ring units; deg its tilt), and
    // a tap stands it up in the ring, moving there over standMs (the user's playtest, 2026-12-18). hit: its tap area.
    torch: {
      lying: { dx: -225, dy: 48, deg: -6, standMs: 450, hit: { w: 130, h: 80 } },
      w: 46, h: 96, dy: 24, topH: 0.32, flameDy: 2,
      cuts: [{ deg: 58 }, { deg: -29 }], depth: 1, cutW: 3, // split all the way down: four separate pieces (the user, 2026-12-18)
      twine: {
        bands: [0.5], w: 2.2, wraps: 6, // one wide bundle of fine twine round the middle: 6 thin turns (the user, 2026-12-18)
        strand: 2.3, // the spacing between turns knotDx: 0.34, knotR: 2.6, tail: 9,
        spool: { dx: 200, dy: 40, w: 30, h: 34, hit: { w: 120, h: 110 } },
      },
      tinder: { scale: 0.22, w: 34, h: 10, dy: -2 },
      hatchet: { dx: 215, dy: 20, w: 74, h: 20, headW: 22, headH: 30, hit: { w: 130, h: 110 } },
      chop: { dx: 56, dy: -34, ms: 180, deg: -35 }, // beside and above the top, so the cross shows as you cut
    },
    // The shared fire drawing (src/shared/FireView.js), in today's 280-wide ring units (scaled by ring.w / layout.ring.w)
    // unless named px. Cut-outs are sized by the prep page for a 520-wide ring, so they scale by ring.w / artRingW.
    ring: {
      artRingW: 520,
      stickReach: 1.08,
      bigStickSlim: 0.55, // the bigger sticks' width, as a share of the user's thick stick picture (2026-12-18) // a leaning cut-out stick reaches this share of the way from its base to the apex (a little past it)
      // Closer in and about 20% shorter (their apex lower), still meeting over the fire (the user, 2026-12-18).
      fuel: { slots: [-55, 55, -34, 36, 12], apexDy: 18, stickW: 10, apexSpread: 5 }, // base x of each added stick, in order (inside the stones: playtest)
      flame: { fullH: 156, w: 108, dy: -4, widthPow: 0.6 }, // 20% bigger (user, 2026-12-17); // fullH at flame 1; width grows as flame^widthPow
      // Two flame layers, each with two slow waves in height and a sway; slow, smooth waves flicker without jitter.
      flameNarrow: 0.5, // a flame gets this share of its height wave narrower, so it breathes
      layerPhase: 0.37, // each flame layer's waves start this far (in cycles) after the one before
      // The whole flame swells and shrinks: two slow, uneven waves in size, height and width together, so it
      // never repeats exactly (the user asked for it, 2026-12-17). [period in s, share of the size].
      swell: [[2.3, 0.12], [1.1, 0.06], [0.45, 0.03]], // the quick small one keeps it lively while frames change slowly
      // From one painted frame to the next: the next eases in until inEnd of the frame's time, the current eases
      // out from outStart, overlapping in between; the outgoing one stretches up by `stretch` as it goes and the
      // incoming one grows into place, so the shapes seem to flow (the user asked for a softer handover).
      // Always blending (the user's pick, 2026-12-17, with the order, loop, wobble and 700 ms below): the next frame
      // eases in evenly over the whole frame time while this one eases out, so no frame is ever held.
      handover: { inEnd: 1, outStart: 0, stretch: 0.12, linear: true },
      // The play order, by flame number (null plays FLAME_KEYS, the video-time order). The `similar` orders are the
      // shapes that overlap most from one to the next (measured 2026-12-17: the video order overlaps 31% on average,
      // 16% at worst). Dev switches: &order=video|similar|1,3,4,... and &loop=forward|pingpong.
      flameOrder: 'similar', // 'similar' (for flameLoop), 'video' (FLAME_KEYS), or flame numbers
      similarOrder: {
        forward: [1, 3, 4, 6, 8, 5, 2, 9, 7], // 43% average, 30% at worst, round the loop
        pingpong: [4, 6, 8, 3, 1, 7, 5, 2, 9], // 46% average, 40% at worst, played there and back
      },
      flameLoop: 'pingpong', // forward, then back, so the loop never jumps
      // The wobble: each painted frame bends with slow waves that travel up it, more towards the tip, so the flame
      // licks upward between frame changes. WebGL only (canvas keeps it still). &wobble=1.5 is stronger, 0 off.
      // waves: [period in s, sideways share of the frame's height at the tip, waves along the flame].
      wobble: { on: true, strength: 1, segments: 16, tipPow: 1.6, waves: [[1.3, 0.05, 0.8], [0.7, 0.025, 1.6]] },
      // Dying down while it's put out (fireLook.js dyingLook; the user's description, 2026-12-17): as the heat falls
      // the flames slow and fade into a small glowing heart, a flame drawn in code like the old stand-in, which
      // shrinks to a little glowing centre and goes out at cold. Heat falls in eight equal steps (two rounds of
      // four), so 0.5 is the first feel.
      dying: {
        minSpeed: 0.25, // the flames' motion at the very end, as a share of burning
        minSize: 0.45, // the flames shrink only this far while they fade
        flamesFullAt: 0.75, flamesGoneAt: 0.12, // the flames start fading below the first, gone at the second (later: user, 2026-12-17)
        minGlowSize: 0.35, // the soft glow round the fire shrinks with the heart to this share of its burning size
        glowOutBelow: 0.15, // the heart and glow go out over the last stretch of heat
        heartPow: 1.5, // the heart comes in faint and brightens as the flames go (its opacity is (1 - flames)^heartPow)
        heartAlpha: 0.65, // and never gets brighter than this (user: dimmer, 2026-12-17)
        heartMax: 0.25, heartMin: 0.05, // the heart's size (share of the burning flame) at heartShrinkFrom, and at cold
        heartShrinkFrom: 0.5, // it shrinks steadily from the second round on, through the water and stirring
        heartFlat: 0.65, // and is this much lower than its width would suggest: a low glow, not a tall flame
      },
      // The glowing heart: the stand-in teardrop's two layers (edge in the fire colour, heart in the heart colour,
      // both additive), flickering slowly. waves: [period in s, share of its height]; sway in degrees.
      heart: { waves: [[1.9, 0.08], [1.1, 0.04]], swayDeg: 2, swaySec: 2.4 },
      layers: [
        { waves: [[0.9, 0.05], [0.55, 0.025]], swayDeg: 2.5, swaySec: 1.7, frameMs: 700, alpha: 0.95, scale: 1 },
        { waves: [[0.75, 0.055], [0.45, 0.025]], swayDeg: 3.5, swaySec: 1.3, frameMs: 910, alpha: 0.8, scale: 0.72 },
      ],
      standIn: { texW: 64, texH: 128, edgeAlpha: 0.85, heartAlpha: 0.95, heartW: 0.55, heartH: 0.66 }, // heart layer size vs the edge layer
      // The stand-in's teardrop texture, made like the wisp's: `layers` stacked outlines of `points` points, each
      // `layerShrink` smaller and lifted by `layerLift` of the shrink, at `layerAlpha`. Half-width and half-height are
      // shares of the texture; the round bottom sits at baseY and the body fills bodyH of the texture's height.
      teardrop: { halfW: 0.5, halfH: 0.46, points: 48, layers: 6, layerShrink: 0.1, layerLift: 0.6, layerAlpha: 0.22, baseY: 0.96, bodyH: 0.92 },
      glow: { radius: 110, alpha: 0.22, flickerSec: 0.9, flickerScale: 0.05 }, // radius at flame 1 (220 px at 520 wide)
      sparks: { count: 6, riseSec: 1.6, risePx: 150, driftPx: 14, size: 0.035, alpha: 0.9, spread: 0.6, startH: 0.5 }, // rise in ring units; size = glow-texture scale; start across spread of the flame's width, at startH of its height
      steam: { count: 7, riseSec: 2.4, risePx: 120, spreadPx: 60, size: 0.5, grow: 1.8, alpha: 0.4, drift: 0.3 }, // drift: sideways wander as a share of spreadPx
      piecesGoneBelow: 0.5, // the pieces burn away as the heat falls, gone below this heat (no wet-ash shape: the user's call, 2026-12-17)
      heatMs: 300, // a jump in heat (a tap of dirt or water) eases over this
    },
  },
  // What the fire looks like for its state (src/core/fireLook.js): the flame's size from the catch to the finished fire.
  look: {
    catchFlame: 0.25, // the flame's size when the ember catches
    puffFlame: 0.6, // a breath of several rounds (the log cabin): the flicker after the last catch before it takes, as a share of catchFlame
    fedFlame: 0.55, // with every bigger stick on, before the second breath (a fire with no second breath goes to 1)
    breathLift: 0.35, // while you blow the second time, the flame rises this share of the way to full (back down if you stop short)
    perExtraFuel: 0.15, // a finished fire is this much bigger per extra fuel (visual only)
    doneBaseFuel: 3, // (3 since the feed step lays at least three: the user, 2026-12-18) // a finished fire remembered only by its extra fuel shows this many sticks plus one per extra
  },
};

// Putting the fire out before leaving (first fire design, "Decided by the user after the builder check").
// Dirt and water are taps; stir and feel are press-and-holds that keep their progress when let go.
// Two rounds, so the first feel always finds warmth and teaches "repeat until cold".
export const PUT_OUT = {
  steps: ['dirt', 'water', 'stir', 'feel'],
  rounds: 2,
  stirHoldSec: 1.2,
  feelHoldSec: 1.0,
};

export const WISP = {
  radius: 14, // was 12; bigger for phones (playtest 2026-12-16)
  glowRadius: 34,
  glowAlpha: 0.25,
  flickerPeriodSec: 0.75, // fast, lively flicker (SPEC.md)
  flickerScale: 0.15,
  trailCopies: 12, // the comet streak (SPEC.md)
  trailSpacingSec: 0.1,
  trailMinScale: 0.2,
  trailMaxAlpha: 0.5,
  idleBobPixels: 8,
  idleBobPerSec: 0.6,
  driftPixelsPerSec: 260, // speed when it moves somewhere
  restX: 640, // where it waits in a view, above the forward path
  restY: 220, // its tap area stays clear of the forward exit
  guidePulseMs: 1800, // how long its "this way" glow lasts after a tap
  guideOffset: 70, // how far it drifts toward the exit when guiding
  hoverNearPixels: 90, // flint hint: hover this far above the item (clear of its tap area)
  // While the fire burns, the wisp keeps out of the flames (playtest 2026-12-17): the flames' box above the ring's
  // centre (flameW x flameH) plus margin (its glow 34 + bob 8, rounded up), and a resting spot left of it.
  fire: { flameW: 260, flameH: 340, margin: 50, restX: 430, restY: 300 }, // flameH covers the bigger, swelling flame
  openingRadius: 40, // the big glowing wisp on the black screen (was 6: too small and dim on a phone; user chose 40 in playtest 2026-12-16)
  openingScale: 40 / 12, // its halo, bob and tap area vs the standard wisp, fixed as approved (the standard radius was 12 then)
  // Added by the wisp engineer.
  flameScalePerRadius: 0.042, // flame texture scale per pixel of radius (texture body is ~60px wide)
  flameAlpha: 0.9,
  coreScale: 0.42, // white core size relative to the flame
  coreAlpha: 1,
  flickerFastRatio: 2.7, // second, faster flicker wave (times the base rate) for a lively, uneven flame
  flickerFastScale: 0.06,
  glowFlickerAlpha: 0.06,
  trailFadeInPixels: 18, // a trail copy fades in as it separates from the head, so a still wisp has no streak
  trailSampleSec: 0.008, // position history sample interval (ring buffer)
  trailHistorySize: 256, // samples kept (must cover trailCopies * trailSpacingSec)
  leanPerSpeed: 0.0016, // radians of flame lean per pixel/sec of sideways speed
  leanMax: 0.45,
  velocitySmoothing: 8, // per second
  hitRadius: 44, // generous tap target for fingers
  boostRisePerSec: 5, // how fast the "this way" brightening comes on and goes off
  boostGlowScale: 0.6, // extra glow size at full brightness
  boostGlowAlpha: 0.25,
  boostPulsePerSec: 1.6,
  boostPulseScale: 0.18,
  pulseMs: 900, // the gentle pulse in place when there's nowhere to point
  hoverBobPixels: 4, // smaller, tighter bob while hovering over the flint
  textureSize: { flameW: 64, flameH: 96, glow: 128 },
};

export const WONDERS = {
  stag: { w: 70, h: 110, alpha: 0.35, showMs: 3500, fadeMs: 1200 },
  starMark: { dotRadius: 4, dotAlpha: 0.45, scale: 1, lineWidth: 2, traceMsPerLine: 250, tracedAlpha: 0.9, defaultSize: 60 },
  fireflies: {
    stillnessMs: 4000, // stay on the view this long and they arrive
    count: 14,
    radius: 3,
    gatherMs: 2500,
    scatterMs: 500,
    wanderPixels: 6,
  },
  wispPause: { driftMs: 2200, holdHintDelayMs: 2500 },
  // Added by the wonders engineer.
  stagExtra: { fadeInMs: 900, tapFadeMs: 300, legW: 3, antlerW: 2 },
  starMarkExtra: { hitPad: 28 },
  firefliesExtra: {
    size: 220, // box the constellation shape is fitted into, centred on (x, y)
    staggerMs: 900, // arrivals spread over this long
    startMargin: 30, // they start just off-screen
    curvePixels: 60, // their paths bow sideways a little
    wanderPerSec: 0.35,
    twinklePerSec: 0.9,
    alphaMin: 0.45,
    alphaMax: 0.95,
    // After gathering (the user, 2026-12-18): they hold the shape, dance round each other, then flit off the screen
    // and don't come back that visit (src/core/fireflies.js).
    holdMs: 1800, // the shape held before the dance
    danceMs: 6000, // the dance: slow rings round the shape's middle with little loops on them
    danceBlendMs: 1500, // easing out of the shape into the dance
    danceRadius: 95, // the widest ring (px); each firefly's is 35-100% of it
    danceFlatten: 0.6, // rings squashed to ovals, as if seen a little from the side
    orbitSec: 5.5, // one slow ring
    loopPixels: 14, // the little loops on the rings...
    loopSec: 1.7, // ...one every this long
    leaveStaggerMs: 1600, // they leave one after another over this long
    leaveMs: 2400, // each one's flit off the screen
    leaveDeg: -35, // which way they go (screen angle: 0 right, -90 up): up and to the right, into the trees
    leaveSpreadDeg: 22, // give or take this
    leaveBowPixels: 40, // their paths weave sideways a little
    leaveMargin: 40, // they end this far past the edge
  },
  // The star wonder drawn as a real bit of sky (a starMark with `sky`; src/data/skyShapes.js, src/core/skyMark.js):
  // stars sized by magnitude like the ending's (SKY.star), lines in the wisp's blue with the swan's soft glow.
  skyMark: {
    magLimit: 5.5,
    star: { radius: [3.4, 1.2], alpha: [1, 0.5] }, // by magnitude: [at mag 0, at magLimit]
    glowBelowMag: 2.5, glowScale: 0.1, glowAlpha: 0.4, // the brightest get a soft glow
    twinkle: { amount: 0.3, minSec: 1.8, maxSec: 4.5 },
    pulse: { sec: 4, amount: 0.35 }, // the brightest star's glow breathes slowly
    line: { width: 1.5, alpha: 0.7, glow: [[7, 0.05], [3.5, 0.1]] }, // as SKY.swan
    gapPixels: 5, // lines stop short of the stars
    traceMsPerLine: 420, // a tap traces the lines in order, each fading in as it grows
    hitPad: 24,
  },
  wispPauseExtra: { returnSpeed: 200 },
};

export const ENDING = {
  curiosityRowY: 600,
  curiositySpacing: 90,
  glowMs: 2500,
  shakeMs: 600,
  shakeIntensity: 0.006,
  vibrateMs: 200,
  riseMs: 4000, // the view drifts upward into the stars
  riseDistance: 720,
  starCount: 80,
  // Ending visuals (mini-games engineer).
  stag: { x: 640, y: 470, scale: 1.6, alpha: 0.85 }, // (x, y) is the stag's feet
  // The grey stag silhouette at scale 1, feet at (0, 0). Shared by the ending and the star-song stub.
  stagShape: {
    body: { x: 0, y: -80, w: 110, h: 46 },
    legW: 8, legH: 62, legXs: [-40, -26, 28, 42],
    neck: { x: 44, y: -112, w: 18, h: 50, angle: 25 },
    head: { x: 58, y: -140, w: 34, h: 18 }, // pivot for the head tilt; the head points right
    antlerWidth: 3,
    antlers: [[[0, -6], [-6, -40]], [[-4, -22], [-20, -32]], [[-6, -40], [-18, -56]], [[0, -6], [10, -38]], [[6, -24], [22, -30]], [[10, -38], [4, -56]]],
  },
  appearMs: 1500, // the clearing and stag fade in
  lookMs: 4500, // time to look at what you found before the glow
  curiositySize: { w: 54, h: 38 },
  curiosityStaggerMs: 250,
  curiosityLabelGap: 8,
  curiosityLabelFontSize: 13,
  curiosityLabelWrap: 82, // labels wrap to stay inside curiositySpacing
  maxPerRow: 12, // more than this wraps to a second row
  rowGap: 70,
  glowAlpha: 0.95,
  glowHoldMs: 600,
  glowFadeMs: 3000,
  starRadius: { min: 1, max: 2.6 },
  starAlpha: { min: 0.35, max: 1 },
  twinkleMs: 1800,
  starSeed: 'deeping',
  constellation: { size: 150, dotRadius: 3.5, lineWidth: 1.5, lineAlpha: 0.6 },
  // Where the three constellations sit in the sky (y is above the forest, so negative).
  constellationSpots: [
    { id: 'antler', x: 260, y: -560 },
    { id: 'ember', x: 570, y: -650 },
    { id: 'path', x: 860, y: -520 },
  ],
  settleMs: 1200, // after the rise, a tap restarts
};

export const STUB = {
  // Areas 2-3 and the star song are one-tap stubs in the greybox.
  targetSize: { w: 300, h: 120 },
  // Stub visuals (mini-games engineer).
  target: { x: 640, y: 560, stroke: 2, alpha: 0.6, pulseMs: 1100, pulseScale: 1.04 },
  labelFontSize: 20,
  shelter: { x: 640, y: 400, w: 260, h: 150 }, // a lean-to triangle
  tracks: { count: 7, startX: 190, startY: 462, stepX: 150, stepY: 0, w: 18, h: 26, sway: 10 }, // a walk across the ground, above the target
  starSong: { stagX: 640, stagY: 470, stagScale: 1.3, headTiltDeg: -35, starCount: 24, starTop: 40, starBottom: 260, starRadius: 2.2 },
  doneHoldMs: 500, // a short pause after the tap before fading out
};

// The tea over the Swedish torch (src/scenes/TeaScene.js, rules in src/core/teaRules.js; design
// docs/superpowers/specs/2026-12-18-jam-fires-tea-design.md, "4. The tea"). Calm, can't fail, never boils over.
// Positions are px on the 1280x720 screen unless named; the torch sits in the clearing's painted ring.
export const TEA = {
  heatSec: 6, // the calm wait on the hook before the water is hot
  steamFrom: 0.35, // steam starts rising this far into the wait, and is full when it's hot
  // The black wire crane: an upright post left of the ring, an arm from its top that swings round it, a hook at the end.
  hook: {
    post: { x: 360, footY: 560, topY: 150 }, wire: 6, // thicker (user, 2026-12-18)
    highlight: 0.35, // highlight: a firelit glint along the wire
    armLen: 290, // the arm reaches from the post to over the torch
    restDeg: 145, overDeg: 0, // the arm's angle round the post: 0 points right (over the fire), 90 toward the viewer
    depthDrop: 40, // how far the arm's end drops on screen as it swings toward the viewer
    drop: 46, // the hook hangs this far below the arm's end
    swingMs: 1600,
    backDeg: 145, // where it swings back to once the water is hot, away from the fire (user, 2026-12-18); the kettle comes off the hook only there
  },
  kettle: { x: 205, y: 600, w: 92, h: 70, hangMs: 1100, artW: 120 }, // (x, y): its foot on the ground before it's hung
  // The tea bag waits in the cup (not the kettle, which goes over the fire: user, 2026-12-18): its string over the
  // cup's rim and the tag hanging down the cup's outside, swaying gently.
  tag: { string: 16, w: 13, h: 16, swayDeg: 6, swaySec: 2.6 },
  cup: { x: 1010, y: 600, w: 54, h: 46 }, // on the flat rock right of the ring
  pour: { ms: 1400, tiltDeg: -40, streamMs: 1600, liftAboveCup: 120 },
  // The kettle pours plain hot water (KETTLE_WATER), which steeps to tea in the cup over sec, from the water's
  // see-through-ness to the tea's (user, 2026-12-18).
  steep: { sec: 2.5, waterAlpha: 0.5, teaAlpha: 0.9 },
  // Drinking: the cup lifts a little and fades in fadeMs; only then does the held mug come up (never both at once).
  drink: { fadeMs: 450, lift: 28 },
  steam: { count: 8, riseSec: 2.6, risePx: 110, spreadPx: 14, drift: 0.8, size: 0.26, grow: 1.6, alpha: 0.35 },
  // The held mug (src/shared/heldMug.js): on drink it comes up to you and stays at the bottom of the view, only its
  // rim and the steaming tea, as if held just below your eyes; it stays there through the stars ending (user, 2026-12-18).
  heldMug: {
    x: 640, y: 668, // the rim's centre on screen
    rx: 195, ry: 66, rim: 14, // the rim's half-width and half-height (seen from just above), its thickness
    bodyDrop: 120, // the mug's side below the rim (runs off the bottom of the screen)
    teaDrop: 0.28, // the tea's surface sits this far below the rim (share of ry), so the inner wall shows at the back
    riseMs: 2200, // up from below the screen on drink
    steam: { count: 12, riseSec: 3.6, risePx: 160, spreadPx: 22, drift: 0.9, size: 0.42, grow: 1.7, alpha: 0.15, jitterX: 240 },
  },
  endHoldMs: 1800, // after the last sip, the view begins to rise into the stars
};

// The jam ending under the stars (src/scenes/StarsScene.js, sky in src/core/sky.js). The sky as it really looks from
// near the Canadian border in the Rockies on an autumn evening, looking up and to the south-west with Cygnus high.
export const SKY = {
  observer: { latDeg: 48.5, lonDeg: -114, date: '2026-10-15T21:00:00-06:00' }, // Mountain daylight time
  centre: { ra: 300, dec: 32 }, // where the player looks (between Cygnus and Altair); the zenith is toward the top
  screen: { x: 640, y: 330, pxPerDeg: 13.5 }, // the centre's place on screen, and the scale there
  magLimit: 5.5, // the catalogue file holds down to 5.5 (src/data/brightStars.js)
  star: { radius: [3.4, 0.8], alpha: [1, 0.45] }, // by magnitude: [at mag 0, at magLimit]
  glowBelowMag: 2.5, glowScale: 0.11, glowAlpha: 0.45, // the brightest stars get a soft glow
  twinkle: { amount: 0.3, minSec: 1.8, maxSec: 4.5 },
  milkyWay: { blobs: 260, lFrom: 20, lTo: 130, width: 12, scale: [0.6, 2.2], alpha: 0.025 }, // soft glows scattered along the galactic plane (l in degrees, width: its spread)
  // Cygnus: the Northern Cross faintly, and the swan drawn round it (src/data/swan.js).
  cross: { width: 1.2, alpha: 0.22 },
  swan: { width: 1.6, alpha: 0.7, glow: [[7, 0.05], [3.5, 0.1]] }, // wisp blue; glow: [width multiple, alpha] passes under the line
  holdMs: 1500, // the firelit clearing before the rise
  riseMs: 7000,
  riseDistance: 720,
  swanDelayMs: 1500, // after the rise, the swan fades in
  swanFadeMs: 3500,
  fireGlow: { h: 220, alpha: 0.4, flickerSec: 0.9, flicker: 0.12 }, // the fire's warm glow along the bottom edge
  settleMs: 1000, // after the swan, a tap restarts
  // A few trumpeter swans fly over once, after the swan has faded in (src/core/migration.js, src/shared/migrant.js).
  // True to the sky: in autumn they migrate north-west to south-east. The path is the great circle from `from`
  // (a compass point: az from north through east, alt above the horizon) through the `over` star, measured in degrees
  // along it from that star (negative: the NW side). Facing south-west, NW is on the right, so they cross right to left
  // with a slight descent. direction: 'rightToLeft' (the real sky) or 'leftToRight' (the screen read as a map: the
  // same track mirrored about the over star, so it still crosses the swan).
  migration: {
    // They fly the way the star swan flies (the user, 2026-12-18): in at the top right over its right-hand wing (as you
    // look), down across its breast at about 45 degrees, heading south-south-west toward the fire.
    from: { az: 340, alt: 60 }, over: 'sadr', fromDeg: -27, toDeg: 58, direction: 'rightToLeft',
    delayMs: 4000, // after the swan has faded in
    crossMs: 16000, // the whole flight: from the leader coming on at the right to the last swan leaving at the left
    count: 4,
    gapDeg: 6.5, // each swan this far behind the one ahead, along the path...
    gapJitter: [0, 0.8, -0.6, 1, -0.3], // ...give or take this (degrees), so it isn't a perfect line
    side: [0, 26, -14, 40, 10], // px to the side of the path (+: to the leader's right)
    wingspanPx: 72,
    beatSec: 1.4, beatJitter: [0, 0.09, -0.07, 0.13, -0.04], phase: [0, 0.31, 0.62, 0.17, 0.83], // the wingbeat, out of phase
    wingDeg: [-25, 45], // the wing's angle from level at the bottom and top of the beat (seen from below, so the span shortens)
    color: 'far', alpha: 0.92, // a GREY key: dark silhouettes against the Milky Way, hiding the stars they pass
  },
};
