// Gathering: chop trees, mine rocks, pick berries, pull fiber. Hold E (or click) near a
// resource; each hit reads at once with a shake, a sound and a number.
import { GATHER_RANGE } from './config.js';
import { addFloater, addParticles, addToast } from './world.js';
import { sfx } from './audio.js';

const YIELDS = {
  tree: { item: 'wood', amount: 3, label: 'WOOD', color: '#c9a86a', sound: 'chop' },
  rock: { item: 'stone', amount: 2, label: 'STONE', color: '#c9ccd2', sound: 'mine' },
  bush: { item: 'berry', amount: 2, label: 'BERRIES', color: '#d07080', sound: 'pickup' },
  fiber: { item: 'fiber', amount: 2, label: 'FIBER', color: '#d0c08a', sound: 'pickup' },
};

function allResources(state) {
  return [...state.trees, ...state.rocks, ...state.bushes, ...state.fibers];
}

export function nearestResource(state, x, y) {
  let best = null; let bestD = GATHER_RANGE;
  for (const r of allResources(state)) {
    const d = Math.hypot(r.x - x, r.y - y);
    if (d < bestD) { bestD = d; best = r; }
  }
  return best;
}

export function resourceAt(state, wx, wy) {
  let best = null; let bestD = 46;
  for (const r of allResources(state)) {
    const d = Math.hypot(r.x - wx, r.y - wy);
    if (d < bestD) { bestD = d; best = r; }
  }
  return best;
}

function removeResource(state, target) {
  const list = target.kind === 'tree' ? state.trees : target.kind === 'rock' ? state.rocks : target.kind === 'bush' ? state.bushes : state.fibers;
  const i = list.indexOf(target);
  if (i >= 0) list.splice(i, 1);
}

// One gather hit. Returns true when the resource is spent and its yield lands.
export function gatherHit(state, target) {
  const spec = YIELDS[target.kind];
  if (!spec) return false;
  target.hp -= 1;
  if (spec.sound === 'chop') { sfx.chop(); addParticles(state, target.x, target.y - 10, '#8a6a42', 6, 90); }
  else if (spec.sound === 'mine') { sfx.mine(); addParticles(state, target.x, target.y, '#9a9da2', 6, 90); }
  else { sfx.pickup(); addParticles(state, target.x, target.y - 8, spec.color, 5, 70); }
  if (target.hp > 0) {
    addFloater(state, target.x, target.y - 34, `${target.hp}/${target.maxHp}`, '#e8e0cc');
    return false;
  }
  state.inv[spec.item] += spec.amount;
  state.gathered += spec.amount;
  state.score += spec.amount;
  addFloater(state, target.x, target.y - 40, `+${spec.amount} ${spec.label}`, spec.color);
  addToast(state, `+${spec.amount} ${spec.label} — ${state.inv.wood} wood, ${state.inv.stone} stone`);
  removeResource(state, target);
  return true;
}

// Hold-to-gather: progress builds while the key is held near a resource.
export function updateGather(state, dt, holding) {
  const p = state.player;
  const target = nearestResource(state, p.x, p.y);
  if (!holding || !target) { state.gather = null; return; }
  if (!state.gather || state.gather.target !== target) {
    state.gather = { target, kind: target.kind, progress: 0, needed: target.kind === 'bush' || target.kind === 'fiber' ? 0.45 : 0.9 };
  }
  const g = state.gather;
  g.progress += dt;
  p.swing = 0.22;
  p.swingAngle = Math.atan2(target.y - p.y, target.x - p.x);
  if (g.progress >= g.needed) {
    g.progress = 0;
    gatherHit(state, g.target);
    if (g.target.hp <= 0) state.gather = null;
  }
}
