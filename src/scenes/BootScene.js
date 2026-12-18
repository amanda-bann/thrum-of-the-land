// Creates the shared state, then starts the opening.
// Dev-only shortcuts (npm run dev), for testing any part of the journey directly:
//   ?start=Fire            start any scene by key (Area1..4, Fire, ShelterStub, TrackingStub, StarSongStub, Ending)
//   &view=a2-hollow        set the current view (AreaN is picked from the view if start is omitted)
//   &skills=flame,shelter  pre-learn skills (flame: the area 1 fire is lit and burning)
//   &out=1                 with skills=flame: the fire has been put out
//   &mode=putOut           with start=Fire: put the fire out instead of building it
//   &kit=1                 one of each fire item (plus extras with kit=3)
//   &curios=1              pretend every curiosity was found (for the ending)
// The navigation engineer owns this file but must keep these shortcuts working.
import Phaser from 'phaser';
import { WORLD } from '../data/world.js';
import { LAYOUT } from '../config/tuning.js';
import { createGameState, FIRE_ROLES, markFireLit, markFireOut } from '../core/state.js';
import { STATE_KEY } from '../shared/gameState.js';
import { artImages, fireArtImages } from '../shared/viewArt.js';

let devApplied = false;

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  // Painted art for the views that have it, and the fire's cut-outs and flame frames. A file that fails to
  // load just leaves that view greybox, or that piece a grey shape and the flame the stand-in.
  preload() {
    for (const { key, url } of [...artImages(WORLD), ...fireArtImages()]) this.load.image(key, url);
  }

  // Wait for the title font (index.html's @font-face) so the title never draws in a fallback font; give up after
  // fontWaitMs and carry on (the fallback is a plain sans-serif).
  create() {
    const t = LAYOUT.title;
    const wait = new Promise((ok) => setTimeout(ok, t.fontWaitMs));
    Promise.race([document.fonts?.load(`${t.fontSize}px '${t.fontFamily}'`), wait]).catch(() => {}).then(() => this.begin());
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
      this.scene.launch('Hud');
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
  if (state.skills.flame) markFireLit(state, 0);
  if (state.skills.flame && p.get('out')) markFireOut(state);
  const kit = Number(p.get('kit') ?? 0);
  for (const r of FIRE_ROLES) state.satchel[r] = Math.max(state.satchel[r], r === 'flint' ? Math.min(kit, 1) : kit);
  if (p.get('curios')) {
    for (const v of Object.values(WORLD.views)) for (const it of v.items) {
      if (it.role === 'curiosity' && !state.taken.includes(it.id)) { state.taken.push(it.id); state.curiosities.push(it.id); }
    }
  }
  const start = p.get('start') ?? (view ? `Area${WORLD.views[state.viewId].area}` : null);
  return start;
}
