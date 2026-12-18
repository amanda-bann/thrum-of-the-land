// The shared fire drawing: everything in the ring (tinder, kindling, added sticks, ember, flames, glow,
// sparks, and the steam of putting it out), for both the fire scene and the walking scene,
// so the two always match. Driven by fireLook() (src/core/fireLook.js) and, when putting out, a heat.
//
//   const view = new FireView(scene, clearingRect(view), { depth, ghost })
//   view.setLook(fireLook(f, FIRE))  pieces and ember follow at once; the flame and light ease over growMs
//   view.setLook(look, { snap: true }) the flame and light jump straight there (a fire shown already built)
//   view.settle(ms)                  once cold, the steam fades away, leaving the painting
//   view.setHeat(h, { snap })        1 = burning as built .. 0 = cold: flames shrink to nothing, steam rises,
//                                    the pieces burn away. Eases over heatMs; snap: at once (no tween)
//   view.update(time, delta)         the flicker, sparks and steam (call from the scene's update)
//   view.caught() / view.dimmed()    the ember's catch flash and its dimming when overblown
//   view.swellSmoke()                the kindling ember's wisp of smoke swells for a moment (a breath that caught but
//                                    didn't take yet: the log cabin's puffs)
//   view.standLog(ms)                the torch's log fades in standing in the ring (the stand step)
//   view.light                       the firelight share now (eased light x heat), for the firelit painting
//   view.at(dx, dy)                  a point in today's 280-wide ring units, scaled to this ring (to place the flint,
//                                    dirt and pail beside it); view.s and view.artS are the grey and cut-out scales
//                                    (artS = pieceScale: cut-outs are prepared at PIECE_RES times their drawn size)
//   view.destroy()
// Options: depth (default DEPTH.items); parent: a container to draw inside instead of at depth; ghost: true
// shows the tinder bed faintly before it's laid and a pulsing outline where the next twig goes (today's fire-scene prompt, kept until the prompts' look is decided).
// ghostTinder: false leaves out the faint tinder bed (the painted clearing shows the ring marker there instead).
// tinderStandIn: false draws no grey tinder shape when there's no cut-out (painted views: the user's call,
// 2026-12-17, nothing until the photo).
// type: 'teepee' (default) | 'cabin' | 'torch' (design 2026-12-18, sections 2-3), the fire whose pieces it draws:
//   cabin  a real log cabin seen corner-on (the user's playtest, 2026-12-18): a small tinder-and-kindling core inside
//          a diamond of logs, two per layer, crossing layer on layer (FIRE.view.cabin, laid out by cabinLogs); one
//          cut-out (cabin-stick, else stick, else a grey log) turned to each diagonal. The back logs are drawn behind
//          the core and the front ones in front; each log's end at the side corners is drawn last, in layer order,
//          so the corners cross the right way round.
//   torch  a log standing on end once the stand step is done (look.stood; torch-log, else a grey log), the hatchet's two cuts crossing on its top (four
//          pieces), the twine bound round it, the tinder tuft in the middle of the cross; the ember and flames sit on
//          its top (FIRE.view.torch)
//
// Pieces use the cut-outs when their textures exist (viewArt.js FIRE_PIECE_KEYS), otherwise today's grey
// shapes scaled to the ring. Flames use the painted frames when any loaded (pickFlames), otherwise a stand-in
// teardrop drawn in code. Flames are never night-graded. Motion is driven from update() (smooth sums of slow
// sines, crossfaded frames), so the flame flickers without jitter and nothing per frame allocates.
import Phaser from 'phaser';
import { FIRE, DEPTH, GLOW_TEXTURE } from '../config/tuning.js';
import { GREY, ROLE_COLOR, FIRE_COLOR, FIRE_LIGHT, TWINE_COLOR } from '../config/palette.js';
import { pickFlames, flameSequence, flameOrderOf, wobbleShare, dyingLook } from '../core/fireLook.js';
import { cabinLogs } from '../core/cabinLayout.js';
import { FLAME_KEYS, FIRE_PIECE, pieceScale } from './viewArt.js';
import { flickerUntilDestroyed } from './flicker.js';
import { TEX_GLOW, ensureGlowTexture } from './glowTexture.js';

const V = FIRE.view;
const R = V.ring;
const TAU = Math.PI * 2;
const TEX_FLAME = 'fire-flame-standin';

// Which cut-out each piece uses (viewArt.js FIRE_PIECE).
// The tinder is a pile: the grass-and-leaves bed filling the middle of the ash bed, with the pine cone and the twigs
// packed close in it, all laid at the tinder step. The kindling is the bigger sticks, each leaning into the cone
// (the user's calls, 2026-12-18). A kindling stick without its cut-out yet uses the plain stick.
const ART = {
  tinder: FIRE_PIECE.tinderBed, cone: FIRE_PIECE.cone, twig: FIRE_PIECE.twig,
  kindling: [FIRE_PIECE.kindling1, FIRE_PIECE.kindling2, FIRE_PIECE.kindling3], kindlingFallback: FIRE_PIECE.stick,
  fuel: FIRE_PIECE.stick,
  // The cabin's logs: only their own cut-out (the plain stick is a thin twig, too thin stretched into a log: the
  // drawn log reads better until the user's cabin-stick arrives).
  cabin: [FIRE_PIECE.cabinStick], torchLog: FIRE_PIECE.torchLog, twine: FIRE_PIECE.twine,
};
const CAB = V.cabin;
const TOR = V.torch;

// A soft white teardrop, tip up, like the wisp's but taller: stacked layers so the edge is soft.
function ensureFlameTexture(scene) {
  if (scene.textures.exists(TEX_FLAME)) return;
  const { texW: w, texH: h } = R.standIn;
  const td = R.teardrop;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const cx = w / 2, cy = h / 2, rx = w * td.halfW, ry = h * td.halfH;
  const n = td.points;
  for (let l = 0; l < td.layers; l++) {
    const s = 1 - l * td.layerShrink;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU;
      pts.push(new Phaser.Math.Vector2(cx + rx * s * Math.sin(t) * Math.sin(t / 2), cy - ry * s * Math.cos(t) + ry * (1 - s) * td.layerLift));
    }
    g.fillStyle(0xffffff, td.layerAlpha);
    g.fillPoints(pts, true);
  }
  g.generateTexture(TEX_FLAME, w, h);
  g.destroy();
}

// The Swedish torch's log made round (the user, 2026-12-18): their cut-out is one quarter of a split log, with flat
// faces. Drawn four times across (alternately mirrored, the outer two narrower), the seams are the splits; shading darkens both
// sides like a round trunk, and the top and bottom are cut to ellipses. Built once per texture; returns its key and
// the end grain's colours, sampled from the cut-out's top.
export function roundLogTexture(scene, srcKey, topH) {
  const key = `${srcKey}-round`;
  if (scene.textures.exists(key)) return scene.textures.get(key).customData;
  const orig = scene.textures.get(srcKey).getSourceImage();
  const half = orig.width, ch = orig.height, cw = half * 2;
  // The photo stood the other way up (the user, 2026-12-18): flip it top to bottom first.
  const src = document.createElement('canvas');
  src.width = half; src.height = ch;
  const sc = src.getContext('2d');
  // Leave out the photo's angled cut end (its top ~8%): at the bottom it would notch the seam (the round top replaces it).
  const cut = Math.round(ch * 0.08);
  sc.translate(0, ch); sc.scale(1, -1); sc.drawImage(orig, 0, cut, half, ch - cut, 0, 0, half, ch);
  const ry = (cw * topH) / 2;
  const tex = scene.textures.createCanvas(key, cw, ch + ry);
  const c = tex.getContext();
  // The round shape: a top ellipse, the body, a bottom ellipse.
  c.save();
  c.beginPath();
  c.ellipse(cw / 2, ry, cw / 2, ry, 0, Math.PI, 0);
  c.lineTo(cw, ch);
  c.ellipse(cw / 2, ch, cw / 2, ry, 0, 0, Math.PI);
  c.closePath();
  c.clip();
  // Four pieces across the front (the user, 2026-12-18): the quarter laid four times, alternately mirrored; the
  // outer two narrower, turning away round the log; a dark seam between each.
  // The end grain's colour: the average of the cut-out's top rows (its own cut end), a little lighter inside.
  const probe = document.createElement('canvas');
  probe.width = half; probe.height = Math.max(1, Math.round(ch * 0.06));
  const pc = probe.getContext('2d');
  pc.drawImage(orig, 0, 0, half, probe.height, 0, 0, half, probe.height); // the photo's own cut end
  const d = pc.getImageData(0, 0, half, probe.height).data;
  let r = 0, gg = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
  const avg = n ? [r / n, gg / n, b / n] : [120, 95, 70];
  const hexOf = (k) => (Math.round(Math.min(255, avg[0] * k)) << 16) | (Math.round(Math.min(255, avg[1] * k)) << 8) | Math.round(Math.min(255, avg[2] * k));
  // A bark-brown base under the pieces, so any gaps along the picture's edges show wood, not ground (the user, 2026-12-18).
  c.fillStyle = `#${hexOf(0.45).toString(16).padStart(6, '0')}`;
  c.fillRect(0, 0, cw, ch + ry);
  const strips = [0.2, 0.3, 0.3, 0.2];
  let x = 0;
  strips.forEach((share, i) => {
    const sw = share * cw;
    c.save();
    // stretched a little so the grain reaches right down into the bottom curve (no grey gaps: the user, 2026-12-18)
    if (i % 2) { c.translate(x + sw, 0); c.scale(-1, 1); c.drawImage(src, 0, 0, half, ch, 0, ry * 0.5, sw, ch + ry * 0.5); }
    else c.drawImage(src, 0, 0, half, ch, x, ry * 0.5, sw, ch + ry * 0.5);
    c.restore();
    x += sw;
  });
  c.fillStyle = 'rgba(12,8,5,0.85)';
  x = 0;
  for (const share of strips.slice(0, -1)) { x += share * cw; c.fillRect(x - cw * 0.008, 0, cw * 0.016, ch - ry * 1.6); }
  // Round shading: darker at both sides, a soft light down the left of centre.
  const g = c.createLinearGradient(0, 0, cw, 0);
  g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(0.22, 'rgba(0,0,0,0.12)'); g.addColorStop(0.38, 'rgba(255,240,210,0.08)');
  g.addColorStop(0.6, 'rgba(0,0,0,0.05)'); g.addColorStop(0.85, 'rgba(0,0,0,0.3)'); g.addColorStop(1, 'rgba(0,0,0,0.6)');
  c.fillStyle = g;
  c.fillRect(0, 0, cw, ch + ry);
  c.restore();
  tex.refresh();
  // The round top: the photo's own yellowish cut end (its top rows, middle part), stretched into an ellipse, with a few
  // faint growth rings and a darker rim (the user, 2026-12-18).
  const topKey = `${key}-top`, tw = cw, th = Math.max(8, Math.round(ry * 2));
  const top = scene.textures.createCanvas(topKey, tw, th);
  const t = top.getContext();
  t.save();
  t.beginPath(); t.ellipse(tw / 2, th / 2, tw / 2, th / 2, 0, 0, Math.PI * 2); t.clip();
  // Just the end-grain colour and its rings: that's how a log's end looks (the user, 2026-12-18).
  t.fillStyle = `#${hexOf(0.9).toString(16).padStart(6, '0')}`; t.fillRect(0, 0, tw, th);
  t.lineWidth = Math.max(1, tw * 0.012);
  for (const k of [0.22, 0.42, 0.62, 0.82]) {
    t.strokeStyle = 'rgba(70,45,20,0.28)';
    t.beginPath(); t.ellipse(tw / 2, th / 2, (tw / 2) * k, (th / 2) * k, 0, 0, Math.PI * 2); t.stroke();
  }
  t.lineWidth = Math.max(2, tw * 0.04); t.strokeStyle = 'rgba(40,25,12,0.7)';
  t.beginPath(); t.ellipse(tw / 2, th / 2, tw / 2, th / 2, 0, 0, Math.PI * 2); t.stroke();
  t.restore();
  top.refresh();
  tex.customData = { key, topKey, endGrain: hexOf(0.85), endGrainInner: hexOf(1.05) };
  return tex.customData;
}

export class FireView {
  constructor(scene, ring, opts = {}) {
    this.scene = scene;
    this.ring = ring;
    this.type = opts.type ?? 'teepee';
    this.s = ring.w / FIRE.layout.ring.w; // grey shapes and offsets: today's 280-wide ring to this one
    this.artS = pieceScale(ring.w); // cut-outs are sized for a 520-wide ring, prepared at PIECE_RES times that
    this.ghost = !!opts.ghost;
    this.tinderStandIn = opts.tinderStandIn !== false;
    this.ghostTinder = this.ghost && opts.ghostTinder !== false; // the faint tinder bed before it's laid (off where a ring marker shows instead)
    this.look = { tinder: false, kindling: 0, stack: 0, cuts: 0, twine: false, stood: true, ember: 0, emberOn: false, flame: 0, light: 0, fuel: 0 };
    this.shown = { flame: 0, light: 0 }; // eased toward the look
    this.heat = { now: 1, target: 1 };
    this.flameClock = 0; // ms of flame motion: runs slower as the fire dies down (dyingLook speed)
    this.settled = 1; // 1, then eases to 0 once the fire is cold: the steam fades, leaving the painting
    this.smokeSwell = 0; // 0..1: the kindling ember's smoke swelling after a puff (swellSmoke)
    this.destroyed = false;
    this.root = scene.add.container(0, 0).setDepth(opts.depth ?? DEPTH.items);
    opts.parent?.add(this.root); // drawn in the parent's order instead (the walking scene's view container)
    ensureGlowTexture(scene);

    // Geometry, as in today's fire scene, around the ring's centre.
    const tb = V.tinderBed, tp = V.teepee, K = V.kindling;
    this.bedY = ring.y + tb.dy * this.s;
    this.stickBaseY = this.bedY - tp.baseDy * this.s; // the bigger sticks' feet
    // The log cabin's core is a smaller teepee inside the logs: its tinder pile (coreK) and kindling (kindK) smaller.
    const cabin = this.type === 'cabin';
    this.coreK = cabin ? CAB.core.tinder : 1;
    this.kindK = cabin ? CAB.core.kindling : 1;
    this.kindSpreadK = cabin ? CAB.core.spread : 1;
    // The kindling: small sticks with their feet in the grass pile, meeting just above it (the user's playtest).
    this.kindBaseY = this.bedY - K.baseDy * this.s;
    this.apex = { x: ring.x, y: this.kindBaseY - K.h * this.kindK * this.s };
    // The bigger sticks lean to the full teepee's apex.
    this.fuelApex = { x: ring.x, y: this.stickBaseY - tp.h * this.s };
    this.emberY = this.bedY + V.ember.dy * this.s;
    this.flameY = this.bedY + R.flame.dy * this.s;
    if (this.type === 'torch') {
      // The torch's log stands on end; the ember and flames sit in the crack at its top.
      this.logFoot = ring.y + TOR.dy * this.s;
      this.logTop = this.logFoot - TOR.h * this.s;
      this.emberY = this.logTop + TOR.flameDy * this.s;
      this.flameY = this.emberY;
    }

    this.buildPieces();
    this.buildFlames();
    this.buildGlowSparksSteam();
    this.refresh();
  }

  // --- building ----------------------------------------------------------

  has(key) { return this.scene.textures.exists(key); }
  add(obj) { this.root.add(obj); return obj; }
  at(dx, dy) { return { x: this.ring.x + dx * this.s, y: this.ring.y + dy * this.s }; }

  // A leaning stick from (bx, by) to (ax, ay): the cut-out if it exists, else a grey line. A cut-out (standing
  // upright) is turned to lean and sized to reach a little past the apex, so every stick meets in the cone
  // whatever its shape.
  stickPiece(key, bx, by, ax, ay, width, color) {
    if (key && this.has(key)) {
      const img = this.scene.add.image(bx, by, key).setOrigin(0.5, 1);
      img.setScale((Math.hypot(ax - bx, ay - by) * R.stickReach) / img.height);
      if (key === FIRE_PIECE.stick) img.scaleX *= R.bigStickSlim; // the user's thick stick, slimmed to read as a stick
      img.setRotation(Math.atan2(ay - by, ax - bx) + Math.PI / 2);
      return this.add(img);
    }
    return this.add(this.scene.add.graphics().lineStyle(width, color, 1).lineBetween(bx, by, ax, ay));
  }

  kindlingBase(i) {
    const n = FIRE.kindlingTaps;
    const t = n === 1 ? 0.5 : i / (n - 1);
    const K = V.kindling;
    return this.ring.x + (-K.spread + t * K.spread * 2) * this.kindSpreadK * this.s;
  }

  // The log cabin's log i on screen: its two ends (a at the side corner, b at the back or front corner) and thickness.
  cabinLog(i) {
    const l = this.cabinLayout[i];
    const P = (p) => ({ x: this.ring.x + p.x * this.s, y: this.ring.y + p.y * this.s });
    return { a: P(l.a), b: P(l.b), w: l.w * this.s, back: l.back, layer: l.layer };
  }

  // The four corners of log i's stretch from t0 to t1 of the way from its a end to its b end.
  cabinQuad(i, t0, t1) {
    const { a, b, w } = this.cabinLog(i);
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const nx = (-(b.y - a.y) / len) * (w / 2), ny = ((b.x - a.x) / len) * (w / 2);
    const at = (t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    const p = at(t0), q = at(t1);
    return [{ x: p.x + nx, y: p.y + ny }, { x: q.x + nx, y: q.y + ny }, { x: q.x - nx, y: q.y - ny }, { x: p.x - nx, y: p.y - ny }];
  }

  // Part of log i, from t0 to t1 of its length (from the side-corner end): the cut-out (prepared upright) turned to the
  // log's diagonal, as thick as the layer's logs and cropped to the stretch; or a grey log with lighter cut ends.
  cabinPiece(i, t0, t1) {
    const { a, b, w } = this.cabinLog(i);
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const key = ART.cabin.find((k) => this.has(k));
    if (key) {
      const img = this.scene.add.image((a.x + b.x) / 2, (a.y + b.y) / 2, key);
      const fw = img.frame.width, fh = img.frame.height;
      // The texture's top goes to the a end, so the crop runs from a toward b.
      img.setScale(w / fw, len / fh).setRotation(Math.atan2(a.y - b.y, a.x - b.x) + Math.PI / 2);
      return img.setCrop(0, t0 * fh, fw, (t1 - t0) * fh);
    }
    // The drawn log: bark in the torch log's brown, a lit band along its top, dark edges, and pale cut ends.
    const g = this.scene.add.graphics();
    const [p0, p1, p2, p3] = this.cabinQuad(i, t0, t1);
    const top = p0.y + p1.y < p2.y + p3.y ? [p0, p1] : [p3, p2]; // the side facing up the screen
    const bot = top[0] === p0 ? [p3, p2] : [p0, p1];
    g.fillStyle(GREY.log, 1).fillPoints([p0, p1, p2, p3], true);
    const mix = (p, q, k) => ({ x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k });
    g.fillStyle(GREY.logTop, 0.55).fillPoints([top[0], top[1], mix(top[1], bot[1], 0.3), mix(top[0], bot[0], 0.3)], true);
    g.lineStyle(Math.max(1, w * 0.1), GREY.cut, 0.8);
    g.lineBetween(top[0].x, top[0].y, top[1].x, top[1].y).lineBetween(bot[0].x, bot[0].y, bot[1].x, bot[1].y);
    // A log's cut ends, where this stretch reaches them: a pale oval across its end, ringed dark.
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    for (const t of [t0, t1]) {
      if (t !== 0 && t !== 1) continue;
      const e = t === 0 ? a : b;
      const pts = Array.from({ length: 16 }, (_, k) => {
        const u = (k / 16) * TAU;
        const ex = Math.cos(u) * w * 0.22, ey = Math.sin(u) * w * 0.5; // narrow along the log, its full thickness across
        return { x: e.x + ex * Math.cos(ang) - ey * Math.sin(ang), y: e.y + ex * Math.sin(ang) + ey * Math.cos(ang) };
      });
      g.fillStyle(GREY.logTop, 1).fillPoints(pts, true);
      g.lineStyle(Math.max(1, w * 0.08), GREY.cut, 0.8).strokePoints(pts, true, true);
    }
    return g;
  }

  buildPieces() {
    const { scene, ring, s } = this;
    const tb = V.tinderBed;
    const pileY = this.bedY + tb.pileDy * s;
    // The log cabin's back logs lie behind its core; the torch's log is drawn first, with its cuts and tuft.
    // Each log is two parts: its main length, and its end at the side corner (CAB.cornerEnd of it), drawn later.
    this.cabinSticks = [];
    if (this.type === 'cabin') {
      this.cabinLayout = cabinLogs(CAB);
      this.cabinLayout.forEach((l, i) => { this.cabinSticks[i] = []; });
      this.cabinLayout.forEach((l, i) => { if (l.back) this.cabinSticks[i].push(this.add(this.cabinPiece(i, CAB.cornerEnd, 1))); });
    }
    if (this.type === 'torch') this.buildLog();
    const core = this.coreK;
    // The tinder: the pile in the ring (smaller in the cabin's core), or the torch's tuft in its crack.
    const tinderAt = this.type === 'torch'
      ? { x: ring.x, y: this.logTop + TOR.tinder.dy * s, k: TOR.tinder.scale, w: TOR.tinder.w * s, h: TOR.tinder.h * s }
      : { x: ring.x, y: pileY, k: core, w: tb.w * s * core, h: tb.h * s * core };
    this.tinder = this.has(ART.tinder)
      ? this.add(scene.add.image(tinderAt.x, tinderAt.y, ART.tinder).setScale(this.artS * tinderAt.k))
      : this.tinderStandIn || this.type === 'torch'
        ? this.add(scene.add.ellipse(tinderAt.x, this.type === 'torch' ? tinderAt.y : this.bedY, tinderAt.w, tinderAt.h, ROLE_COLOR.tinder))
        : null;
    // The twigs and the pine cone lie packed in the tinder bed, laid with it. Twig cut-outs stand upright, so each
    // is turned to its angle (deg from upright). (Not in the torch's crack: that tinder is a small tuft.)
    const packed = this.type !== 'torch';
    this.tinderTwigs = packed && this.has(ART.twig)
      ? tb.twigs.map((t) => this.add(scene.add.image(ring.x + t.dx * s * core, pileY + t.dy * s * core, ART.twig)
        .setScale(this.artS * core).setAngle(t.deg)))
      : [];
    this.tinderCone = packed && this.has(ART.cone)
      ? this.add(scene.add.image(ring.x + tb.cone.dx * s * core, pileY + tb.cone.dy * s * core, ART.cone).setScale(this.artS * core))
      : null;

    // The ember glows in the tinder, under the flames.
    const em = V.ember;
    this.emberGlow = this.add(scene.add.circle(ring.x, this.emberY, em.glowRadius * s, FIRE_COLOR, em.glowAlpha));
    this.ember = this.add(scene.add.circle(ring.x, this.emberY, em.radius * s).setStrokeStyle(em.ringW * s, FIRE_COLOR, 1));
    this.emberGlowScale = 1; // the catch flash multiplies this
    this.emberDim = 1; // the overblown dim multiplies the ember's alpha

    // The back flame layer sits among the pieces: drawn after the tinder, before the sticks.
    this.flameBack = this.add(scene.add.container(0, 0));

    this.sticks = [];
    const leans = this.type === 'torch' ? 0 : FIRE.kindlingTaps; // the torch has no kindling
    for (let i = 0; i < leans; i++) {
      const want = ART.kindling[i % ART.kindling.length];
      const key = this.has(want) ? want : ART.kindlingFallback;
      this.sticks.push(this.stickPiece(key, this.kindlingBase(i), this.kindBaseY, this.apex.x, this.apex.y, V.kindling.stickW * s, ROLE_COLOR.kindling));
    }
    if (this.type === 'cabin') {
      // The front logs, then every log's side-corner end in layer order, over whatever it rests on.
      this.cabinLayout.forEach((l, i) => { if (!l.back) this.cabinSticks[i].push(this.add(this.cabinPiece(i, CAB.cornerEnd, 1))); });
      this.cabinLayout.forEach((l, i) => { this.cabinSticks[i].push(this.add(this.cabinPiece(i, 0, CAB.cornerEnd + 0.02))); });
    }
    const fu = R.fuel;
    this.fuelSticks = (this.type === 'teepee' ? fu.slots : []).map((dx, j) => {
      const ax = this.fuelApex.x + (j % 2 ? 1 : -1) * fu.apexSpread * s;
      return this.stickPiece(ART.fuel, this.ring.x + dx * s, this.stickBaseY, ax, this.fuelApex.y + fu.apexDy * s, fu.stickW * s, ROLE_COLOR.fuel);
    });

    this.ghostStick = this.add(scene.add.graphics().setAlpha(V.ghostAlpha));
    if (this.ghost) {
      flickerUntilDestroyed(scene, this.ghostStick, {
        alpha: { from: V.ghostAlpha, to: V.ghostAlpha / 2 }, duration: V.ghostPulseMs, ease: 'Sine.easeInOut',
      });
    }

  }

  // The Swedish torch's log, standing on end in the ring: its cut-out (prepared upright) or a grey log with a lighter
  // cut end; then a graphics layer for the hatchet's cuts (drawn in refresh).
  buildLog() {
    const { scene, ring, s } = this;
    const w = TOR.w * s, h = TOR.h * s;
    this.logParts = [];
    if (this.has(ART.torchLog)) {
      // A round log built from the user's quarter-split piece (roundLogTexture): fitted to the torch's size so the
      // drawn cuts, cross and twine line up, with a round top of end grain in the log's own colour.
      const round = roundLogTexture(scene, ART.torchLog, TOR.topH);
      this.logArt = true;
      const img = scene.add.image(ring.x, this.logFoot, round.key).setOrigin(0.5, 1).setDisplaySize(w, h + (w * TOR.topH) / 2);
      this.logParts.push(this.add(img));
      const top = w * TOR.topH;
      this.logParts.push(this.add(scene.add.image(ring.x, this.logTop, round.topKey).setDisplaySize(w, top)));
    } else {
      const top = w * TOR.topH;
      this.logParts.push(this.add(scene.add.ellipse(ring.x, this.logFoot, w, top, GREY.log)));
      this.logParts.push(this.add(scene.add.rectangle(ring.x, this.logFoot - h / 2, w, h, GREY.log)));
      this.logParts.push(this.add(scene.add.ellipse(ring.x, this.logTop, w, top, GREY.logTop)));
    }
    this.logCuts = this.add(scene.add.graphics());
    // The twine round the four pieces: each band is twineBand() (a strip of the spool's cut-out once it exists, else
    // drawn), and the knot with its loose ends is drawn on top. Shown from the twine step on (refresh).
    const T = TOR.twine;
    this.twineParts = T.bands.map((share) => this.add(this.twineBand(this.logTop + share * h)));
    this.twineKnot = this.add(scene.add.graphics());
    this.drawKnot(this.twineKnot, this.logTop + T.bands[T.bands.length - 1] * h);
    this.twineParts.push(this.twineKnot);
  }

  // A point on the log's outline seen at the ring's slant: deg round from its right side (90: the front, facing
  // you), on the ellipse at height y.
  logRim(deg, y) {
    const r = Phaser.Math.DegToRad(deg);
    const a = (TOR.w * this.s) / 2, b = (TOR.w * TOR.topH * this.s) / 2;
    return { x: this.ring.x + a * Math.cos(r), y: y + b * Math.sin(r) };
  }

  // One band of twine round the log at height y: its front half (the back is hidden). With the twine cut-out loaded
  // (and WebGL), a strip of it bent along the band (a rope); otherwise two thin strands drawn in TWINE_COLOR.
  twineBand(y) {
    const { scene, s } = this;
    const T = TOR.twine;
    const n = 16;
    const pts = Array.from({ length: n + 1 }, (_, i) => this.logRim(180 - (180 * i) / n, y));
    // The user's twine photo is a loose coil (it lies by the ring as the bundle), so the band stays drawn unless a strip
    // picture is wanted (TOR.twine.bandFromArt).
    if (T.bandFromArt && this.has(ART.twine) && scene.renderer.type === Phaser.WEBGL) {
      // The strip's thickness is the texture's height: scale the rope down to the band's width, and its points up.
      const k = (T.w * 2 * s) / scene.textures.getFrame(ART.twine).height;
      const rope = scene.add.rope(this.ring.x, y, ART.twine, null, pts.map((p) => ({ x: (p.x - this.ring.x) / k, y: (p.y - y) / k })), true);
      return rope.setScale(k);
    }
    const g = scene.add.graphics();
    const strand = (dy, color, w) => {
      g.lineStyle(w * s, color, 1).beginPath().moveTo(pts[0].x, pts[0].y + dy);
      for (const p of pts.slice(1)) g.lineTo(p.x, p.y + dy);
      g.strokePath();
    };
    // `wraps` thin turns side by side, centred on y: a wide bundle of fine twine (the user, 2026-12-18). Dark edges
    // first so the bundle reads on the log, then the turns, alternating light and shade.
    const offs = Array.from({ length: T.wraps }, (_, i) => (i - (T.wraps - 1) / 2) * T.strand * s);
    for (const dy of offs) strand(dy, GREY.cut, T.w + 1.2);
    offs.forEach((dy, i) => strand(dy, i % 2 ? TWINE_COLOR.shade : TWINE_COLOR.light, T.w));
    return g;
  }

  // The knot on the lower band, a little right of the middle, with two loose ends hanging from it.
  drawKnot(g, y) {
    const s = this.s, T = TOR.twine;
    const a = (TOR.w * s) / 2;
    const deg = Phaser.Math.RadToDeg(Math.acos(T.knotDx)); // the rim point knotDx of the half-width right of centre
    const k = this.logRim(deg, y);
    const ky = k.y + (T.strand * s) / 2;
    const tail = T.tail * s;
    for (const [dx, len, color] of [[-0.5, 1, TWINE_COLOR.shade], [0.9, 0.75, TWINE_COLOR.light]]) {
      g.lineStyle((T.w + 1.2) * s, GREY.cut, 1).lineBetween(k.x, ky, k.x + dx * a * 0.25, ky + len * tail);
      g.lineStyle(T.w * 0.8 * s, color, 1).lineBetween(k.x, ky, k.x + dx * a * 0.25, ky + len * tail);
    }
    g.fillStyle(GREY.cut, 1).fillCircle(k.x, ky, (T.knotR + 0.9) * s);
    g.fillStyle(TWINE_COLOR.light, 1).fillCircle(k.x, ky, T.knotR * s);
  }

  // The cuts so far: each straight across the top through its centre (turned cut.deg as seen from above), and down
  // the log's side for `depth` of its height wherever its ends show: on the front, or at the very edge.
  drawCuts(n) {
    const g = this.logCuts;
    if (!g) return;
    g.clear();
    const s = this.s;
    const a = (TOR.w * s) / 2, y0 = this.logTop;
    const inset = TOR.cutW * s * 0.6; // an edge cut stays just inside the outline
    const down = TOR.depth * TOR.h * s;
    g.lineStyle(TOR.cutW * s, GREY.cut, 1);
    for (const cut of TOR.cuts.slice(0, n)) {
      const p = this.logRim(cut.deg, y0), q = this.logRim(cut.deg + 180, y0);
      g.lineBetween(p.x, p.y, q.x, q.y); // across the top
      if (this.logArt) continue; // the user's round log shows its own split down the front (roundLogTexture)
      for (const e of [p, q]) {
        const side = (e.x - this.ring.x) / a; // -1 left edge .. 1 right edge
        if (e.y < y0 - 0.3 * (TOR.w * TOR.topH * s) / 2 && Math.abs(side) < 0.95) continue; // round the back: hidden
        const x = Phaser.Math.Clamp(e.x, this.ring.x - a + inset, this.ring.x + a - inset);
        g.lineBetween(x, Math.max(e.y, y0), x, e.y + down);
      }
    }
  }

  buildFlames() {
    const { scene } = this;
    this.frames = pickFlames(flameSequence(FLAME_KEYS, flameOrderOf(R), R.flameLoop), (k) => this.has(k));
    // With the wobble on (a dev trial, R.wobble), painted frames are drawn as ropes: a strip whose points bend.
    this.wobble = !!this.frames && R.wobble.on && scene.renderer.type === Phaser.WEBGL;
    this.flameFront = this.add(scene.add.container(0, 0));
    // Each layer is a pair of images so painted frames can crossfade; the stand-in uses one of each pair.
    this.layers = R.layers.map((cfg, li) => {
      const parent = li === 0 ? this.flameBack : this.flameFront;
      const mk = () => {
        // A vertical rope runs its picture top to bottom along its points; drawFrame places them every frame.
        const ropePoints = () => Array.from({ length: R.wobble.segments + 1 }, (_, i) => ({ x: 0, y: i }));
        const img = this.wobble
          ? scene.add.rope(this.ring.x, this.flameY, this.frames[0], null, ropePoints(), false)
          : this.frames
            ? scene.add.image(this.ring.x, this.flameY, this.frames[0]).setOrigin(0.5, 1)
            : scene.add.image(this.ring.x, this.flameY, TEX_FLAME).setOrigin(0.5, R.teardrop.baseY);
        parent.add(img);
        return img.setVisible(false);
      };
      if (!this.frames) ensureFlameTexture(scene);
      const a = mk(), b = mk();
      if (this.frames) {
        a.setFlipX(li === 1); b.setFlipX(li === 1); // the second painted layer mirrored, so repeats don't line up
      } else {
        // Stand-in: the back layer in the fire's edge colour, the front one its heart, smaller, both additive.
        a.setTint(li === 0 ? FIRE_COLOR : FIRE_LIGHT.heart).setBlendMode(Phaser.BlendModes.ADD);
      }
      return { cfg, a, b, parent, phase: li * R.layerPhase };
    });
  }

  buildGlowSparksSteam() {
    const { scene, ring, s } = this;
    const tr = GLOW_TEXTURE.r;
    this.glow = this.add(scene.add.image(ring.x, this.flameY, TEX_GLOW)
      .setTint(FIRE_COLOR).setBlendMode(Phaser.BlendModes.ADD).setVisible(false));
    const sp = R.sparks;
    this.sparks = [];
    for (let i = 0; i < sp.count; i++) {
      const img = this.add(scene.add.image(ring.x, this.flameY, TEX_GLOW)
        .setTint(FIRE_LIGHT.heart).setBlendMode(Phaser.BlendModes.ADD).setScale(sp.size * s).setVisible(false));
      this.sparks.push({ img, t: i / sp.count, x0: 0, seed: Math.random() * TAU });
    }
    const st = R.steam;
    this.steam = [];
    for (let i = 0; i < st.count; i++) {
      const img = this.add(scene.add.image(ring.x, this.flameY, TEX_GLOW).setTint(GREY.steam).setVisible(false));
      this.steam.push({ img, t: i / st.count, x0: 0, seed: Math.random() * TAU });
    }
    this.glowR = (R.glow.radius * s) / tr;
    // The glowing heart the flames die down into (dyingLook heart): the stand-in teardrop's two additive layers.
    ensureFlameTexture(scene);
    this.heart = [FIRE_COLOR, FIRE_LIGHT.heart].map((tint) => this.add(scene.add.image(ring.x, this.flameY, TEX_FLAME)
      .setOrigin(0.5, R.teardrop.baseY).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setVisible(false)));
    // The kindling ember (V.kindle): the same two layers, tiny, in the tinder from the catch; and its wisp of smoke.
    this.kindle = [FIRE_COLOR, FIRE_LIGHT.heart].map((tint) => this.add(scene.add.image(ring.x, this.emberY, TEX_FLAME)
      .setOrigin(0.5, R.teardrop.baseY).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setVisible(false)));
    const ks = V.kindle.smoke;
    this.kindleSmoke = Array.from({ length: ks.count }, (_, i) => ({
      img: this.add(scene.add.image(ring.x, this.emberY, TEX_GLOW).setTint(GREY.steam).setVisible(false)),
      t: i / ks.count, seed: Math.random() * TAU,
    }));
  }

  // --- state ---------------------------------------------------------------

  setLook(look, { snap = false } = {}) {
    if (this.destroyed) return;
    const prev = this.look;
    this.look = { ...look };
    this.refresh();
    if (snap) {
      this.scene.tweens.killTweensOf(this.shown);
      this.shown.flame = look.flame;
      this.shown.light = look.light;
    } else if (look.flame !== prev.flame || look.light !== prev.light) {
      this.scene.tweens.killTweensOf(this.shown);
      this.scene.tweens.add({ targets: this.shown, flame: look.flame, light: look.light, duration: V.fire.growMs, ease: 'Sine.easeOut' });
    }
  }

  // A step change (a tap of dirt or water) eases over heatMs; snap sets it at once, with no tween, so a hold
  // can follow its progress every frame without making and killing a tween each frame.
  setHeat(h, { snap = false } = {}) {
    if (this.destroyed) return;
    const target = Math.max(0, Math.min(1, h));
    if (target === this.heat.target && (!snap || target === this.heat.now)) return;
    this.heat.target = target;
    if (this.heatTween) { this.heatTween.stop(); this.heatTween = null; }
    if (snap) { this.heat.now = target; return; }
    this.heatTween = this.scene.tweens.add({
      targets: this.heat, now: target, duration: R.heatMs, ease: 'Sine.easeOut',
      onComplete: () => { this.heatTween = null; },
    });
  }

  // Once cold: the steam fades over ms, back to the painting's own grey ash (playtest 2026-12-17).
  settle(ms) {
    if (this.destroyed) return;
    this.scene.tweens.add({ targets: this, settled: 0, duration: ms, ease: 'Sine.easeInOut' });
  }

  get light() { return this.shown.light * this.heat.now; }

  // The ember's glow pops when the spark catches, and the ember dims when overblown (as in today's fire scene).
  caught() {
    if (this.destroyed) return;
    this.scene.tweens.add({ targets: this, emberGlowScale: { from: V.caughtFlashScale, to: 1 }, duration: V.caughtFlashMs, ease: 'Quad.easeOut' });
  }

  // A breath that caught but didn't take yet: the kindling ember's wisp of smoke swells, then settles.
  swellSmoke() {
    if (this.destroyed) return;
    const sw = V.kindle.smoke.swell;
    this.smokeTween?.stop();
    this.smokeTween = this.scene.tweens.chain({
      targets: this,
      tweens: [
        { smokeSwell: 1, duration: Math.max(1, sw.inMs * (1 - this.smokeSwell)), ease: 'Sine.easeOut' },
        { smokeSwell: 0, duration: sw.outMs, ease: 'Sine.easeInOut' },
      ],
    });
  }

  // The torch's log, just stood on end in the ring: it fades in over ms (the scene moves the lying one across).
  standLog(ms) {
    if (this.destroyed || !this.logParts) return;
    for (const p of this.logParts) {
      this.scene.tweens.killTweensOf(p);
      p.setAlpha(0);
      this.scene.tweens.add({ targets: p, alpha: 1, duration: ms, ease: 'Sine.easeIn' });
    }
  }

  dimmed() {
    if (this.destroyed) return;
    const em = V.ember;
    this.scene.tweens.add({ targets: this, emberDim: { from: em.dimAlpha, to: 1 }, duration: em.dimMs });
  }

  // Show or hide the pieces for the current look.
  refresh() {
    const L = this.look;
    this.tinder?.setVisible(L.tinder || this.ghostTinder).setAlpha(L.tinder ? 1 : V.ghostAlpha);
    this.tinderCone?.setVisible(L.tinder);
    for (const t of this.tinderTwigs) t.setVisible(L.tinder);
    this.piecesLeft = null; // update() re-applies the burn-down
    // The log cabin's quick core: its one kindling tap leans all of them in at once.
    this.sticks.forEach((p, i) => p.setVisible(this.type === 'cabin' ? L.kindling > 0 : i < L.kindling));
    this.fuelSticks.forEach((p, i) => p.setVisible(i < L.fuel));
    this.cabinSticks.forEach((parts, i) => { for (const p of parts) p.setVisible(i < (L.stack ?? 0)); });
    for (const p of this.logParts ?? []) p.setVisible(L.stood !== false);
    this.logCuts?.setVisible(L.stood !== false);
    this.drawCuts(L.cuts ?? 0);
    for (const p of this.twineParts ?? []) p.setVisible(!!L.twine);

    this.ghostStick.clear();
    if (!this.ghost) return;
    if (this.type === 'teepee' && L.tinder && L.kindling < FIRE.kindlingTaps) {
      this.ghostStick.lineStyle(V.kindling.stickW * this.s, GREY.outline, 1)
        .lineBetween(this.kindlingBase(L.kindling), this.kindBaseY, this.apex.x, this.apex.y);
    }
    // The log cabin: an outline where the next log goes, once the core is in.
    const next = L.stack ?? 0;
    if (this.type === 'cabin' && L.kindling > 0 && next < CAB.slots.length) {
      this.ghostStick.lineStyle(2, GREY.outline, 1).strokePoints(this.cabinQuad(next, 0, 1), true, true);
    }
  }

  // --- every frame ------------------------------------------------------------

  update(time, delta) {
    if (this.destroyed) return;
    const s = this.s;
    const sec = time / 1000;
    const heat = this.heat.now;
    // Dying down as the heat falls: slower, fading flames, the glow taking over, then embers (all 1s while burning).
    const dying = dyingLook(heat, R.dying);
    const flame = this.shown.flame * dying.size;
    this.flameClock += delta * dying.speed;
    const fsec = this.flameClock / 1000; // the flames' own slowed time, for their changes, waves and sway
    const em = V.ember;

    // The ember: shown from the catch on (at its faintest with no breath), brighter as you breathe, glowing
    // under the flames once caught; it cools with the heat.
    const ember = this.look.ember * heat;
    const emberOn = (this.look.emberOn || this.look.ember > 0) && heat > 0;
    // The ember and its hard-edged glow hand over to the flame and its soft glow as the flame grows from the catch.
    const handover = 1 - Math.min(1, this.shown.flame / FIRE.look.catchFlame);
    this.ember.setVisible(em.show && emberOn && handover > 0).setAlpha((em.minAlpha + (1 - em.minAlpha) * ember) * this.emberDim * handover);
    this.emberGlow.setVisible(em.show && emberOn && handover > 0).setAlpha(em.glowAlpha * handover)
      .setScale((1 + ember * em.glowGrow) * this.emberGlowScale);

    // The kindling ember: tiny, growing and brightening with the breath, flickering a little, handing over to the flame.
    const K = V.kindle, kOn = emberOn && handover > 0;
    const lerp = ([a, b], t) => a + (b - a) * t;
    const kf = 1 + Math.sin((TAU * time) / 1000 / K.flickerSec) * K.flicker;
    const kh = lerp(K.h, ember) * s * kf, kw = lerp(K.w, ember) * s;
    const ka = lerp(K.alpha, ember) * this.emberDim * handover;
    const kst = R.standIn;
    this.kindle.forEach((img, i) => {
      const [mw, mh, a] = i ? [kst.heartW, kst.heartH, kst.heartAlpha] : [1, 1, kst.edgeAlpha];
      img.setVisible(kOn).setAlpha(a * ka).setScale((kw * mw) / kst.texW, (kh * mh) / (kst.texH * R.teardrop.bodyH));
    });
    // Its wisp of smoke: soft grey puffs rising slowly and swaying, fading as they go.
    const kSmoke = K.smoke, kdt = delta / 1000;
    const sw = kSmoke.swell, sv = this.smokeSwell; // after a puff: thicker, bigger and quicker for a moment
    const swA = 1 + sv * (sw.alpha - 1), swS = 1 + sv * (sw.size - 1), swV = 1 + sv * (sw.speed - 1);
    for (const p of this.kindleSmoke) {
      p.t += (kdt / kSmoke.riseSec) * swV;
      if (p.t >= 1) { p.t -= 1; p.seed = Math.random() * TAU; }
      p.img.setVisible(kOn);
      if (!kOn) continue;
      const y = this.emberY - kh * 0.6 - p.t * kSmoke.risePx * s;
      const x = this.ring.x + Math.sin(p.seed + p.t * TAU * 0.8) * kSmoke.swayPx * s * p.t;
      p.img.setPosition(x, y).setScale(kSmoke.size * s * (1 + p.t * kSmoke.grow) * swS)
        .setAlpha(Math.min(1, kSmoke.alpha * swA) * Math.sin(Math.PI * p.t) * handover);
    }

    // The pieces burn down as the heat falls (only once putting out has begun), gone by the time it's cold.
    // No wet-ash shape over the ring: the painting's own ash shows (the user's call, 2026-12-17).
    const left = Math.min(1, heat / R.piecesGoneBelow);
    if (left !== this.piecesLeft) {
      this.piecesLeft = left;
      this.tinder?.setAlpha((this.look.tinder ? 1 : V.ghostAlpha) * left);
      this.tinderCone?.setAlpha(left);
      for (const p of this.tinderTwigs) p.setAlpha(left);
      for (const p of this.sticks) p.setAlpha(left);
      for (const p of this.fuelSticks) p.setAlpha(left);
      for (const parts of this.cabinSticks) for (const p of parts) p.setAlpha(left);
    }

    // Flames: two layers, each with its own slow waves and sway.
    const on = flame > 0.001 && dying.flameAlpha > 0.001;
    const fl = R.flame;
    let swell = 1;
    for (const [period, amp] of R.swell) swell += Math.sin(TAU * fsec / period) * amp;
    const hPx = fl.fullH * s * flame * swell;
    const wPx = fl.w * s * Math.pow(Math.max(flame, 0), fl.widthPow) * swell;
    for (const L of this.layers) {
      const c = L.cfg;
      let wave = 0;
      for (const [period, amp] of c.waves) wave += Math.sin(TAU * (fsec / period + L.phase)) * amp;
      const sway = Phaser.Math.DegToRad(c.swayDeg) * Math.sin(TAU * (fsec / c.swaySec + L.phase));
      const alpha = c.alpha * dying.flameAlpha;
      const h = hPx * c.scale * (1 + wave);
      const w = wPx * c.scale * (1 - wave * R.flameNarrow); // a little narrower as it stretches, so it breathes
      if (!on) { L.a.setVisible(false); L.b.setVisible(false); continue; }
      if (this.frames) {
        const n = this.frames.length;
        const p = this.flameClock / c.frameMs + L.phase * n;
        const i = Math.floor(p);
        const t = p - i;
        // Soft handover (R.handover): the next frame eases in underneath while this one is still solid, then this
        // one eases out on top, so the fire never goes half see-through. The outgoing frame stretches up as it
        // fades and the incoming one grows into place, so one shape seems to flow into the next. a and b take turns.
        const ho = R.handover;
        const wsec = fsec + L.phase * R.wobble.waves[0][0]; // each layer's wobble a little behind the last
        const [cur, next] = i % 2 ? [L.b, L.a] : [L.a, L.b];
        L.parent.sendToBack(next);
        // smoothstep, or even (linear) when always blending, so no frame is ever held
        const ease = (x) => { const k = Math.min(1, Math.max(0, x)); return ho.linear ? k : k * k * (3 - 2 * k); };
        const e = ease(t);
        this.drawFrame(cur, this.frames[i % n], w, h * (1 + ho.stretch * e), sway,
          alpha * (1 - ease((t - ho.outStart) / (1 - ho.outStart))), wsec);
        this.drawFrame(next, this.frames[(i + 1) % n], w, h * (1 - ho.stretch * (1 - e)), sway, alpha * ease(t / ho.inEnd), wsec);
      } else {
        const st = R.standIn;
        const front = L === this.layers[1];
        L.a.setVisible(true).setRotation(sway)
          .setScale((w * (front ? st.heartW : 1)) / st.texW, (h * (front ? st.heartH : 1)) / (st.texH * R.teardrop.bodyH))
          .setAlpha((front ? st.heartAlpha : st.edgeAlpha) * dying.flameAlpha);
      }
    }

    // The warm glow follows the fire, with its own soft flicker, shrinking and going out as it dies down.
    const g = R.glow;
    const gw = Math.sin(TAU * fsec / g.flickerSec) * g.flickerScale;
    const lit = Math.max(this.shown.flame, 0);
    this.glow.setVisible(lit > 0.001 && dying.glow > 0.001).setScale(this.glowR * lit * dying.glowSize * (1 + gw))
      .setAlpha(Math.min(1, g.alpha * (1 - gw) * dying.glow));

    // The glowing heart: as the painted flames fade it grows in under them, then shrinks to a small glowing
    // centre, flickering slowly, and goes out at cold.
    const H = R.heart, si = R.standIn;
    const ha = dying.heart * Math.min(1, lit);
    let hw = 0;
    for (const [period, amp] of H.waves) hw += Math.sin(TAU * fsec / period) * amp;
    const hh = fl.fullH * s * lit * dying.heartSize * R.dying.heartFlat * (1 + hw);
    const hwid = fl.w * s * Math.pow(lit * dying.heartSize, fl.widthPow) * (1 - hw * R.flameNarrow);
    const hsway = Phaser.Math.DegToRad(H.swayDeg) * Math.sin(TAU * fsec / H.swaySec);
    this.heart.forEach((img, i) => {
      const [kw, kh, a] = i ? [si.heartW, si.heartH, si.heartAlpha] : [1, 1, si.edgeAlpha];
      img.setVisible(ha > 0.001).setRotation(hsway).setAlpha(a * ha)
        .setScale((hwid * kw) / si.texW, (hh * kh) / (si.texH * R.teardrop.bodyH));
    });

    // A few sparks rise from the flame, fading as they go; fewer and lower as it dies down.
    const sp = R.sparks;
    const dt = delta / 1000;
    for (const k of this.sparks) {
      k.t += dt / sp.riseSec;
      if (k.t >= 1) { k.t -= 1; k.x0 = (Math.random() - 0.5) * wPx * sp.spread; k.seed = Math.random() * TAU; }
      const live = on && k.t < Math.min(1, flame);
      k.img.setVisible(live);
      if (!live) continue;
      k.img.setPosition(this.ring.x + k.x0 + Math.sin(k.seed + k.t * TAU) * sp.driftPx * s,
        this.flameY - hPx * sp.startH - k.t * sp.risePx * s * Math.min(1, flame))
        .setAlpha(sp.alpha * (1 - k.t) * dying.flameAlpha);
    }

    // Steam while it's being put out: strongest halfway, gone when cold.
    const st = R.steam;
    const steam = 4 * heat * (1 - heat);
    for (const k of this.steam) {
      k.t += dt / st.riseSec;
      if (k.t >= 1) { k.t -= 1; k.x0 = (Math.random() - 0.5) * st.spreadPx * 2; k.seed = Math.random() * TAU; }
      const live = steam > 0.01;
      k.img.setVisible(live);
      if (!live) continue;
      k.img.setPosition(this.ring.x + (k.x0 + Math.sin(k.seed + k.t * Math.PI) * st.spreadPx * st.drift) * s, this.bedY - k.t * st.risePx * s)
        .setScale(st.size * s * (1 + k.t * st.grow))
        .setAlpha(st.alpha * steam * this.settled * Math.sin(Math.PI * k.t));
    }
  }

  drawFrame(img, key, w, h, rot, alpha, sec) {
    if (img.texture.key !== key) {
      img.setTexture(key);
      if (this.wobble) img.updateUVs();
    }
    // Painted frames are sized by the prep page for a full flame in a 520-wide ring: at flame 1 they show
    // at that size, and their width and height follow the stand-in's (w, h) from there.
    const sx = (w / (R.flame.w * this.s)) * this.artS;
    const sy = (h / (R.flame.fullH * this.s)) * this.artS;
    img.setVisible(alpha > 0.001).setAlpha(alpha).setRotation(rot).setScale(sx, sy);
    if (this.wobble && alpha > 0.001) {
      // The rope's points, top to bottom in the frame's own pixels, base at the ring: each bends sideways by the
      // wobble at its height, so waves travel up the flame (each layer's `sec` is offset, so they bend apart).
      const fh = img.frame.height, pts = img.points, last = pts.length - 1;
      for (let i = 0; i <= last; i++) {
        const u = 1 - i / last;
        pts[i].y = -fh * u;
        pts[i].x = wobbleShare(u, sec, R.wobble) * fh;
      }
      img.setDirty();
    }
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    const tw = this.scene.tweens;
    tw.killTweensOf(this.shown);
    this.heatTween?.stop();
    this.heatTween = null;
    tw.killTweensOf(this.heat);
    this.smokeTween?.stop();
    tw.killTweensOf(this);
    this.root.destroy(); // the ghost pulse goes with its graphics (flickerUntilDestroyed)
  }
}
