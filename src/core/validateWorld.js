// Checks the hand-placed maze against SPEC.md ("The maze"). Returns a list of
// problems (empty = valid). Used by the tests; the level designer runs it too.

import { DIRS, FIRE_ROLES } from './state.js';
import { CONSTELLATION_IDS } from '../data/constellations.js';
import { SKY_SHAPE_IDS } from '../data/skyShapes.js';
import { SCREEN, RULES } from '../config/tuning.js';

const WONDER_TYPES = ['stag', 'starMark', 'fireflies', 'wispPause'];
const ROLES = [...FIRE_ROLES, 'branch', 'curiosity'];

export function validateWorld(world, { viewsPerArea = [5, 7], deadEnds = [1, 2], totalViews = [22, 28], rules = RULES } = {}) {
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

  for (const id of ids) errs.push(...artErrors(id, views[id].art));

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
      if (it.art !== undefined && (![it.art].flat().every((k) => typeof k === 'string' && k) || (Array.isArray(it.art) && !it.art.length))) errs.push(`${it.id}: art must be a texture name`);
      if (FIRE_ROLES.includes(it.role) && views[id].area !== 1) errs.push(`${it.id}: fire item outside area 1`);
      roleCount[it.role] = (roleCount[it.role] ?? 0) + 1;
    }
    const w = views[id].wonder;
    if (w) {
      if (!WONDER_TYPES.includes(w.type)) errs.push(`${id}: bad wonder ${w.type}`);
      if (w.type === 'starMark' && !(w.sky ? SKY_SHAPE_IDS.includes(w.sky) && w.box : CONSTELLATION_IDS.includes(w.constellation))) errs.push(`${id}: unknown constellation`);
      wonderTypes.add(w.type);
    }
  }
  // Every role the fires in play need (all fire roles when no order is given).
  const needed = rules.fireOrder ? [...new Set(rules.fireOrder.flatMap((t) => Object.keys(rules.fireNeeds[t])))] : FIRE_ROLES;
  for (const r of needed) if (!roleCount[r]) errs.push(`no ${r} in the world`);
  // Enough of each role for all three fires: what each uses up, plus the most any one needs of a kept tool.
  const want = {};
  for (const type of rules.fireOrder ?? []) {
    for (const [role, n] of Object.entries(rules.fireNeeds[type])) {
      want[role] = (rules.keptRoles ?? []).includes(role) ? Math.max(want[role] ?? 0, n) : (want[role] ?? 0) + n;
    }
  }
  for (const [role, n] of Object.entries(want)) {
    if ((roleCount[role] ?? 0) < n) errs.push(`only ${roleCount[role] ?? 0} ${role} in the world: the fires need ${n}`);
  }
  if (!roleCount.curiosity) errs.push('no curiosities');
  const flints = ids.flatMap((id) => views[id].items).filter((it) => it.role === 'flint');
  if (flints.some((f) => !f.hidden)) errs.push('flint must be hidden');
  for (const v of Object.values(world.views)) for (const it of v.items) {
    if (it.size !== undefined && !(typeof it.size === 'number' && it.size > 0 && it.size <= 1.5)) errs.push(`${it.id}: size must be a number in (0, 1.5]`);
  }
  for (const t of WONDER_TYPES) if (!wonderTypes.has(t)) errs.push(`no ${t} wonder`);
  return errs;
}

// Checks a view's optional painted-art settings (src/shared/viewArt.js).
function artErrors(id, art) {
  if (!art) return [];
  const errs = [];
  if (typeof art.key !== 'string' || !/^[a-z0-9-]+$/.test(art.key)) errs.push(`${id}: art.key must be lowercase letters, digits and dashes`);
  const isRect = (r) => r && ['x', 'y', 'w', 'h'].every((k) => Number.isFinite(r[k])) && r.w > 0 && r.h > 0;
  if (art.target) {
    const t = art.target; // centred on (x, y)
    if (!isRect(t) || t.x - t.w / 2 < 0 || t.y - t.h / 2 < 0 || t.x + t.w / 2 > SCREEN.width || t.y + t.h / 2 > SCREEN.height) {
      errs.push(`${id}: art.target must be a box inside the screen`);
    }
  }
  if (art.wisp) {
    const p = art.wisp;
    if (![p.x, p.y].every(Number.isFinite) || p.x < 0 || p.y < 0 || p.x > SCREEN.width || p.y > SCREEN.height) {
      errs.push(`${id}: art.wisp must be a point on the screen`);
    }
  }
  for (const [dir, r] of Object.entries(art.exits ?? {})) {
    if (!DIRS.includes(dir)) errs.push(`${id}: art.exits has a bad dir ${dir}`);
    if (!isRect(r) || r.x < 0 || r.y < 0 || r.x + r.w > SCREEN.width || r.y + r.h > SCREEN.height) {
      errs.push(`${id}: art.exits.${dir} must be a box inside the screen`);
    }
  }
  return errs;
}
