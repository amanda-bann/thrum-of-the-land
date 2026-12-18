// Creates the shared state, then starts the opening.
// Dev-only shortcuts (npm run dev), for testing any part of the journey directly:
//   ?start=Fire            start any scene by key (Area1..4, Fire, Tea, Stars, ShelterStub, TrackingStub, StarSongStub, Ending)
//   &step=pour             with start=Tea: start the tea at that step;  &settled=1 with start=Stars: the finished sky
//   &view=a2-hollow        set the current view (AreaN is picked from the view if start is omitted)
//   &skills=flame,shelter  pre-learn skills (flame: the area 1 fire is lit and burning, as &fires=teepee)
//   &fires=teepee,cabin    these fires are built, in order: every one but the last is put out; the last burns
//   &out=1                 with skills=flame or fires=: the last fire has been put out too (never the torch)
//   &mode=putOut           with start=Fire: put the fire out instead of building it
//   &fire=cabin            with start=Fire: build (or put out) this fire (default: the next one, or the one burning)
//   &kit=1                 enough of each fire item for any fire, the flint and hatchet (plus extras with kit=3)
//   &curios=1              pretend every curiosity was found (for the ending)
//   &flameMs=300           how long each painted flame frame shows
//   &order= &loop= &wobble=  flame trials (see below)
// The navigation engineer owns this file but must keep these shortcuts working.
import Phaser from 'phaser';
import { WORLD } from '../data/world.js';
import { LAYOUT, FIRE, WALK, RULES, HUD_ON, SIGNOFF } from '../config/tuning.js';
import { applyWalkParams } from '../core/walkMotion.js';
import { createGameState, FIRE_ROLES, markFireLit, markFireOut } from '../core/state.js';
import { STATE_KEY } from '../shared/gameState.js';
import { artImages, fireArtImages, itemArtImages } from '../shared/viewArt.js';

let devApplied = false;

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  // Painted art for the views that have it, the fire's cut-outs and flame frames, and the walk items' cut-outs. A file
  // that fails to load just leaves that view greybox, that piece or item a grey shape and the flame the stand-in.
  preload() {
    // Only pictures this pack uses: the log cabin's straight stick waits until the cabin is back in RULES.fireOrder,
    // and the kettle is drawn in code (no picture asked for, so no errors in the browser console).
    const skip = new Set(RULES.fireOrder.includes('cabin') ? [] : ['cabin-stick']);
    for (const { key, url } of [...artImages(WORLD), ...fireArtImages(), ...itemArtImages(WORLD)]) if (!skip.has(key)) this.load.image(key, url);
  }

  // Wait for the title font (index.html's @font-face) so the title never draws in a fallback font; give up after
  // fontWaitMs and carry on (the fallback is a plain sans-serif).
  create() {
    const t = LAYOUT.title;
    const wait = new Promise((ok) => setTimeout(ok, t.fontWaitMs));
    const fonts = Promise.all([document.fonts?.load(`${t.fontSize}px '${t.fontFamily}'`), document.fonts?.load(`32px '${SIGNOFF.fontFamily}'`)]);
    Promise.race([fonts, wait]).catch(() => {}).then(() => this.begin());
  }

  begin() {
    const state = createGameState(WORLD);
    this.registry.set(STATE_KEY, state);
    // Shortcuts apply to the first boot only, so restarting after the ending begins a fresh game.
    const useDev = import.meta.env.DEV && !devApplied;
    devApplied = true;
    const start = useDev ? applyDevParams(state, new URLSearchParams(location.search)) : null;
    if (start) {
      state.started = true;
      if (HUD_ON) this.scene.launch('Hud');
      this.scene.start(start);
    } else {
      this.scene.start('Opening');
    }
  }
}

function applyDevParams(state, p) {
  const view = p.get('view');
  if (view && WORLD.views[view]) state.viewId = view;
  for (const s of (p.get('skills') ?? '').split(',').filter(Boolean)) state.skills[s] = true;
  // The fires built so far, in order (skills=flame alone is the teepee): all but the last are out.
  const fires = (p.get('fires') ?? '').split(',').filter((t) => RULES.fireOrder.includes(t));
  if (!fires.length && state.skills.flame) fires.push('teepee');
  fires.forEach((t, i) => {
    markFireLit(state, 0, t);
    if (i < fires.length - 1 || (p.get('out') && t !== 'torch')) markFireOut(state);
  });
  // &flameMs=300: how long each painted flame frame shows (the back layer; the front one is 1.3x), to compare speeds.
  const flameMs = Number(p.get('flameMs'));
  if (flameMs > 0) {
    const [back, front] = FIRE.view.ring.layers;
    back.frameMs = flameMs;
    front.frameMs = Math.round(flameMs * 1.3);
  }
  // Flame trials (tuning.js, FIRE.view.ring), to compare by eye; any mix works:
  //   &order=similar|video|1,3,4,...   &loop=forward|pingpong   &wobble=1.5 (stronger) or 0 (off)
  const ring = FIRE.view.ring;
  const loop = p.get('loop');
  if (loop === 'forward' || loop === 'pingpong') ring.flameLoop = loop;
  const order = p.get('order');
  if (order === 'similar' || order === 'video') ring.flameOrder = order;
  else if (order) {
    const nums = order.split(',').map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 9);
    if (nums.length) ring.flameOrder = nums;
  }
  const wobble = p.get('wobble');
  if (wobble !== null && Number(wobble) >= 0) Object.assign(ring.wobble, { on: Number(wobble) > 0, strength: Number(wobble) });
  // Walking zoom trials (tuning.js WALK): &walkZoom=0.12 &walkMs=1200 &arriveZoom=0.03 &slide=0.025 (0 turns one off).
  applyWalkParams(WALK, p);
  // kit=n: what the hungriest fire needs of each role, plus n - 1 extras; the kept tools (flint, hatchet) once.
  const kit = Number(p.get('kit') ?? 0);
  for (const r of FIRE_ROLES) {
    const most = Math.max(...Object.values(RULES.fireNeeds).map((n) => n[r] ?? 0));
    const want = !kit ? 0 : RULES.keptRoles.includes(r) ? 1 : most + kit - 1;
    state.satchel[r] = Math.max(state.satchel[r], want);
  }
  if (p.get('curios')) {
    for (const v of Object.values(WORLD.views)) for (const it of v.items) {
      if (it.role === 'curiosity' && !state.taken.includes(it.id)) { state.taken.push(it.id); state.curiosities.push(it.id); }
    }
  }
  const start = p.get('start') ?? (view ? `Area${WORLD.views[state.viewId].area}` : null);
  return start;
}
