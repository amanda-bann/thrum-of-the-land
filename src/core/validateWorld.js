// Checks the hand-placed maze against SPEC.md ("The maze"). Returns a list of
// problems (empty = valid). Used by the tests; the level designer runs it too.

import { DIRS, FIRE_ROLES } from './state.js';
import { CONSTELLATION_IDS } from '../data/constellations.js';

const WONDER_TYPES = ['stag', 'starMark', 'fireflies', 'wispPause'];
const ROLES = [...FIRE_ROLES, 'branch', 'curiosity'];

export function validateWorld(world, { viewsPerArea = [5, 7], deadEnds = [1, 2], totalViews = [22, 28] } = {}) {
  const errs = [];
  const views = world.views;
  const ids = Object.keys(views);

  if (ids.length < totalViews[0] || ids.length > totalViews[1]) errs.push(`total views ${ids.length} not in ${totalViews}`);
  if (!views[world.startView]) errs.push('startView missing');

  // Neighbours, including locked exits (they are real paths once unlocked).
  const nb = {};
  for (const id of ids) {
    const v = views[id];
    if (v.id !== id) errs.push(`${id}: id field mismatch`);
    nb[id] = new Set();
    for (const [dir, to] of Object.entries(v.exits)) {
      if (!DIRS.includes(dir)) errs.push(`${id}: bad dir ${dir}`);
      if (!views[to]) errs.push(`${id}: exit ${dir} -> unknown ${to}`);
      else nb[id].add(to);
    }
    if (v.unlock) {
      if (!views[v.unlock.to]) errs.push(`${id}: unlock -> unknown ${v.unlock.to}`);
      else nb[id].add(v.unlock.to);
      if (v.exits[v.unlock.dir]) errs.push(`${id}: unlock dir ${v.unlock.dir} clashes with an exit`);
    }
  }

  // Every connection is two-way (you can always turn back).
  for (const id of ids) for (const to of nb[id]) if (nb[to] && !nb[to].has(id)) errs.push(`${id} -> ${to} has no way back`);

  // Everything is reachable from the start.
  const seen = new Set([world.startView]);
  const q = [world.startView];
  while (q.length) for (const to of nb[q.shift()] ?? []) if (!seen.has(to)) { seen.add(to); q.push(to); }
  for (const id of ids) if (!seen.has(id)) errs.push(`${id} unreachable`);

  // Per-area shape: size, one loop, dead ends.
  const itemIds = new Set();
  const wonderTypes = new Set();
  for (const [aid, area] of Object.entries(world.areas)) {
    const av = ids.filter((id) => views[id].area === Number(aid));
    if (av.length < viewsPerArea[0] || av.length > viewsPerArea[1]) errs.push(`area ${aid}: ${av.length} views`);
    if (!av.includes(area.startView)) errs.push(`area ${aid}: startView not in area`);
    if (!av.includes(area.clearingView)) errs.push(`area ${aid}: clearingView not in area`);
    if (!views[area.clearingView]?.clearing) errs.push(`area ${aid}: clearing view lacks clearing: true`);
    // Undirected edges inside the area; a loop exists when edges >= nodes (connected graph).
    let edges = 0;
    for (const id of av) for (const to of nb[id]) if (views[to].area === Number(aid) && id < to) edges += 1;
    if (edges < av.length) errs.push(`area ${aid}: no loop (${edges} edges, ${av.length} views)`);
    const ends = av.filter((id) => nb[id].size === 1 && id !== area.startView);
    if (ends.length < deadEnds[0] || ends.length > deadEnds[1]) errs.push(`area ${aid}: ${ends.length} dead ends`);
    // The way on is locked behind this area's skill.
    if (area.next) {
      const gate = av.find((id) => views[id].unlock?.to === world.areas[area.next].startView);
      if (!gate) errs.push(`area ${aid}: no locked exit into area ${area.next}`);
      else if (views[gate].unlock.requires !== area.skill) errs.push(`area ${aid}: gate requires wrong skill`);
    }
  }

  // Items and wonders.
  const roleCount = {};
  for (const id of ids) {
    for (const it of views[id].items) {
      if (itemIds.has(it.id)) errs.push(`duplicate item id ${it.id}`);
      itemIds.add(it.id);
      if (!ROLES.includes(it.role)) errs.push(`${it.id}: bad role ${it.role}`);
      if (FIRE_ROLES.includes(it.role) && views[id].area !== 1) errs.push(`${it.id}: fire item outside area 1`);
      roleCount[it.role] = (roleCount[it.role] ?? 0) + 1;
    }
    const w = views[id].wonder;
    if (w) {
      if (!WONDER_TYPES.includes(w.type)) errs.push(`${id}: bad wonder ${w.type}`);
      if (w.type === 'starMark' && !CONSTELLATION_IDS.includes(w.constellation)) errs.push(`${id}: unknown constellation`);
      wonderTypes.add(w.type);
    }
  }
  for (const r of FIRE_ROLES) if (!roleCount[r]) errs.push(`no ${r} in the world`);
  if (!roleCount.curiosity) errs.push('no curiosities');
  const flints = ids.flatMap((id) => views[id].items).filter((it) => it.role === 'flint');
  if (flints.some((f) => !f.hidden)) errs.push('flint must be hidden');
  for (const t of WONDER_TYPES) if (!wonderTypes.has(t)) errs.push(`no ${t} wonder`);
  return errs;
}
