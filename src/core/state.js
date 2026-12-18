// Pure game state and rules shared by every scene. No Phaser here: unit-tested in Node.
// Scenes keep ONE state object in the Phaser registry under the key 'game' and
// mutate it only through these functions.
//
// World shape (see src/data/world.js):
//   world = { startView, areas: { [n]: Area }, views: { [id]: View } }
//   Area  = { id, name, startView, clearingView, miniGame, skill, next }
//           miniGame: 'Fire' | 'ShelterStub' | 'TrackingStub' | 'StarSongStub'
//           skill:    'flame' | 'shelter' | 'footprint' | null (area 4)
//           next:     the area id it unlocks, or null for area 4 (the ending)
//   View  = { id, area, label, layers, exits, items, wonder?, clearing?, unlock? }
//           exits:  { forward?, left?, right?, back? } -> view id
//           unlock: { dir, to, requires } an exit that only opens once `requires` skill is learned
//           items:  [{ id, role, name, x, y, hidden? }]
//                   role: tinder | kindling | fuel | flint | cabin | hatchet | branch | curiosity
//                   (cabin: the log cabin's long straight sticks; hatchet: a tool, never used up)
//           wonder: { id, type: 'stag'|'starMark'|'fireflies'|'wispPause', ...params }

export const DIRS = ['forward', 'left', 'right', 'back'];
export const FIRE_ROLES = ['tinder', 'kindling', 'fuel', 'flint', 'cabin', 'hatchet'];

export function createGameState(world) {
  return {
    viewId: world.startView,
    started: false, // the opening wisp has been tapped
    satchel: { tinder: 0, kindling: 0, fuel: 0, flint: 0, cabin: 0, hatchet: 0, branch: 0 },
    curiosities: [], // item ids, in the order found
    taken: [], // every gathered item id
    skills: { flame: false, shelter: false, footprint: false },
    visits: { [world.startView]: 1 },
    wonders: { seen: [], traced: [] },
    // The fire in area 1's ring: the three fires are built there in turn (RULES.fireOrder). fireLit/fireOut
    // describe the latest one, fireType says which it is, and firesBuilt lists every fire lit so far, in order.
    fireLit: false,
    fireOut: false, // the lit fire has been put out (dirt and water, stir, feel)
    fireType: null, // 'teepee' | 'cabin' | 'torch' once one is lit
    firesBuilt: [],
    fireExtraFuel: 0, // 0..extrasCap: a bigger final fire (visual only)
    starSongDone: false,
    muted: false,
  };
}

export const viewOf = (state, world, id = state.viewId) => world.views[id];
export const areaOf = (state, world, id = state.viewId) => world.areas[world.views[id].area];

// The fire in area 1's clearing: 'none' before it's lit, 'burning' until it's put out, then 'out'.
export function fireStateOf(state) {
  if (!state.fireLit) return 'none';
  return state.fireOut ? 'out' : 'burning';
}

// Never leave a fire untended: while it burns, its clearing has no way out.
const fireHoldsView = (state, world, id) =>
  id === world.areas[1].clearingView && fireStateOf(state) === 'burning';

// Exits currently open from a view, including skill-locked ones once unlocked.
export function exitsOf(state, world, id = state.viewId) {
  if (fireHoldsView(state, world, id)) return {};
  const v = world.views[id];
  const out = { ...v.exits };
  if (v.unlock && state.skills[v.unlock.requires] && !leavesTheForest(world, v)) out[v.unlock.dir] = v.unlock.to;
  return out;
}

// With world.oneForest (the Campfire Pack), an unlock into another area never opens and shows no barrier either.
const leavesTheForest = (world, v) => !!world.oneForest && world.views[v.unlock.to]?.area !== v.area;

export function lockedExit(state, world, id = state.viewId) {
  const v = world.views[id];
  if (v.unlock && !state.skills[v.unlock.requires] && !leavesTheForest(world, v)) return v.unlock;
  return null;
}

export function move(state, world, dir) {
  const to = exitsOf(state, world)[dir];
  if (!to) return null;
  state.viewId = to;
  state.visits[to] = (state.visits[to] ?? 0) + 1;
  return to;
}

export function visibleItems(state, world, id = state.viewId) {
  return world.views[id].items.filter((it) => !state.taken.includes(it.id));
}

export function gather(state, world, itemId) {
  const item = visibleItems(state, world).find((it) => it.id === itemId);
  if (!item) return null;
  state.taken.push(item.id);
  if (item.role === 'curiosity') state.curiosities.push(item.id);
  else state.satchel[item.role] += 1;
  return item;
}

// Every gathered item, for the satchel "nature table".
export function satchelContents(state, world) {
  const byId = {};
  for (const v of Object.values(world.views)) for (const it of v.items) byId[it.id] = it;
  return state.taken.map((id) => byId[id]);
}

// The next fire to build in the ring (RULES.fireOrder), or null once all three are built.
export function nextFire(state, rules) {
  return rules.fireOrder.find((t) => !state.firesBuilt.includes(t)) ?? null;
}

// What a fire needs in the satchel: { role: count } (RULES.fireNeeds), the teepee's by default.
export const fireNeedsOf = (rules, type = 'teepee') =>
  rules.fireNeeds?.[type] ?? Object.fromEntries(rules.requiredFireRoles.map((r) => [r, rules.minPerRole]));

// The roles still short for a fire (the next one in the ring by default), in the order its needs list them.
export function missingFireRoles(state, rules, type = (rules.fireOrder ? nextFire(state, rules) : null) ?? 'teepee') {
  const needs = fireNeedsOf(rules, type);
  return Object.keys(needs).filter((r) => (state.satchel[r] ?? 0) < needs[r]);
}

export function extras(state, rules, role) {
  return Math.min(rules.extrasCap, Math.max(0, state.satchel[role] - rules.minPerRole));
}

export function learnSkill(state, skill) {
  if (skill) state.skills[skill] = true;
}

// A fire of `type` is lit in the ring. With rules, it uses up what it needs (leftovers stay, and the kept tools,
// rules.keptRoles, are never spent). The first fire learns the flame skill (which opens area 2 once it's out).
export function markFireLit(state, extraFuel, type = 'teepee', rules = null) {
  state.fireLit = true;
  state.fireOut = false;
  state.fireType = type;
  state.fireExtraFuel = extraFuel;
  if (!state.firesBuilt.includes(type)) state.firesBuilt.push(type);
  if (rules) {
    const kept = rules.keptRoles ?? ['flint'];
    for (const [role, n] of Object.entries(fireNeedsOf(rules, type))) {
      if (!kept.includes(role)) state.satchel[role] = Math.max(0, (state.satchel[role] ?? 0) - n);
    }
  }
  learnSkill(state, 'flame');
}

export function markFireOut(state) {
  state.fireOut = true;
}

export function finishStarSong(state) {
  state.starSongDone = true;
}

export function toggleMuted(state) {
  state.muted = !state.muted;
  return state.muted;
}

export function markWonder(state, wonderId, kind = 'seen') {
  const list = state.wonders[kind];
  if (!list.includes(wonderId)) list.push(wonderId);
}

// --- Wisp guidance -------------------------------------------------------

// Shortest path (breadth-first) over open exits. Returns the first direction, or null.
export function firstStepToward(state, world, goalIds, from = state.viewId) {
  const goals = new Set(goalIds);
  if (goals.has(from)) return null;
  const seen = new Set([from]);
  const queue = [[from, null]];
  while (queue.length) {
    const [id, firstDir] = queue.shift();
    for (const dir of DIRS) {
      const to = exitsOf(state, world, id)[dir];
      if (!to || seen.has(to)) continue;
      const fd = firstDir ?? dir;
      if (goals.has(to)) return fd;
      seen.add(to);
      queue.push([to, fd]);
    }
  }
  return null;
}

// Where the wisp should point when tapped. Returns one of:
//   { dir }                      go through this exit
//   { item }                     the thing you want is right here
//   { clearing: true }           tap the clearing to begin its mini-game
//   { putOut: true }             the fire here is burning: put it out before leaving
//   { tea: true }                the Swedish torch burns here (never put out): the tea is next
//   null                         nothing to show
export function guide(state, world, rules) {
  const area = areaOf(state, world);
  const here = state.viewId;

  // A burning fire comes first: the only way on is to put it out. The Swedish torch isn't put out: the tea is next.
  if (fireHoldsView(state, world, here)) return state.fireType === 'torch' ? { tea: true } : { putOut: true };

  // Area 1 while a fire is still to build (the three fires, in order): lead to the nearest thing the next fire is
  // missing, then to the clearing to build it.
  const next = area.id === 1 && rules.fireOrder ? nextFire(state, rules) : null;
  if (area.id === 1 && (next || !state.skills.flame)) {
    const missing = missingFireRoles(state, rules);
    if (missing.length) {
      const wanted = visibleItems(state, world).find((it) => missing.includes(it.role));
      if (wanted) return { item: wanted };
      const goals = Object.values(world.views)
        .filter((v) => v.area === area.id && visibleItems(state, world, v.id).some((it) => missing.includes(it.role)))
        .map((v) => v.id);
      const dir = firstStepToward(state, world, goals);
      if (dir) return { dir };
    }
    if (next) {
      if (here === area.clearingView) return { clearing: true };
      const dir = firstStepToward(state, world, [area.clearingView]);
      if (dir) return { dir };
    }
  }

  // Skill not yet learned: lead to this area's clearing.
  const done = area.skill ? state.skills[area.skill] : state.starSongDone;
  if (!done) {
    if (here === area.clearingView) return { clearing: true };
    const dir = firstStepToward(state, world, [area.clearingView]);
    return dir ? { dir } : null;
  }

  // Skill learned: lead on to the next area.
  if (area.next) {
    const dir = firstStepToward(state, world, [world.areas[area.next].startView]);
    return dir ? { dir } : null;
  }
  return null;
}

// The flint hint: in the flint's view, once you've passed it enough times
// without taking it, the wisp hovers near it. Returns the item or null.
export function flintHint(state, world, rules) {
  if (state.satchel.flint > 0) return null;
  const flint = visibleItems(state, world).find((it) => it.role === 'flint');
  if (!flint) return null;
  return (state.visits[state.viewId] ?? 0) > rules.flintHintPasses ? flint : null;
}
