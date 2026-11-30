// The vale itself: one state object, the resources scattered in it, and the things the
// player builds. Everything the other files touch lives on this state.
import { WORLD_W, WORLD_H } from './config.js';

export function createWorld(random) {
  const state = {
    random,
    time: 0.12, // fraction of the day: 0 dawn, 0.25 noon, 0.5 dusk, 0.75 midnight
    day: 1,
    score: 0,
    gathered: 0,
    wolvesSlain: 0,
    over: false,
    victory: false,
    paused: false,
    craftingOpen: false,
    weather: 'clear', // clear | rain | drizzle
    weatherTimer: 40,
    rain: [],
    clouds: [],
    fireflies: [],
    player: {
      x: WORLD_W / 2, y: WORLD_H / 2, vx: 0, vy: 0, face: 1,
      hp: 100, hunger: 100, warmth: 100, torch: false, spear: false,
      swing: 0, swingAngle: 0, hurtFlash: 0, walkPhase: 0, moving: false,
    },
    inv: { wood: 0, stone: 0, berry: 0, fiber: 0, meat: 0, cooked: 0 },
    trees: [], rocks: [], bushes: [], fibers: [],
    wolves: [],
    boars: [],
    structures: [], // { kind: 'campfire' | 'wall', x, y, lit, hp }
    particles: [],
    floaters: [], // damage / pickup numbers that rise and fade
    toasts: [], // short pickup messages at the bottom of the screen
    gather: null, // { target, kind, progress, needed }
    wolfTimer: 18,
    message: '',
    messageTimer: 0,
  };
  scatter(state);
  for (let i = 0; i < 6; i += 1) {
    state.clouds.push({ x: random.range(0, WORLD_W), y: random.range(60, 500), s: random.range(90, 190), v: random.range(6, 14) });
  }
  for (let i = 0; i < 40; i += 1) {
    state.fireflies.push({ x: random.range(0, WORLD_W), y: random.range(0, WORLD_H), p: random.range(0, 6.28), s: random.range(0.5, 1.4) });
  }
  return state;
}

function farFromSpawn(x, y) {
  const dx = x - WORLD_W / 2; const dy = y - WORLD_H / 2;
  return Math.hypot(dx, dy) > 260;
}

function scatter(state) {
  const r = state.random;
  for (let i = 0; i < 90; i += 1) {
    const x = r.range(90, WORLD_W - 90); const y = r.range(90, WORLD_H - 90);
    if (farFromSpawn(x, y)) state.trees.push({ x, y, hp: 3, maxHp: 3, sway: r.range(0, 6.28), kind: 'tree' });
  }
  for (let i = 0; i < 55; i += 1) {
    const x = r.range(90, WORLD_W - 90); const y = r.range(90, WORLD_H - 90);
    if (farFromSpawn(x, y)) state.rocks.push({ x, y, hp: 3, maxHp: 3, kind: 'rock' });
  }
  for (let i = 0; i < 42; i += 1) {
    const x = r.range(90, WORLD_W - 90); const y = r.range(90, WORLD_H - 90);
    if (farFromSpawn(x, y)) state.bushes.push({ x, y, hp: 1, maxHp: 1, berries: 3, kind: 'bush' });
  }
  for (let i = 0; i < 60; i += 1) {
    const x = r.range(90, WORLD_W - 90); const y = r.range(90, WORLD_H - 90);
    if (farFromSpawn(x, y)) state.fibers.push({ x, y, hp: 1, maxHp: 1, kind: 'fiber' });
  }
}

export function resetWorld(state) {
  const fresh = createWorld(state.random);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

export function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color: color || '#e8e0cc', life: 1 });
  if (state.floaters.length > 24) state.floaters.shift();
}

export function addToast(state, text) {
  state.toasts.push({ text, life: 3 });
  if (state.toasts.length > 4) state.toasts.shift();
}

export function addParticles(state, x, y, color, n, spread) {
  for (let i = 0; i < n; i += 1) {
    const a = state.random.range(0, Math.PI * 2);
    const v = state.random.range(30, spread || 120);
    state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: state.random.range(0.4, 0.9), max: 0.9, color, size: state.random.range(2, 5) });
  }
  if (state.particles.length > 220) state.particles.splice(0, state.particles.length - 220);
}

export function nearestCampfire(state, x, y, range) {
  let best = null; let bestD = range;
  for (const s of state.structures) {
    if (s.kind !== 'campfire' || !s.lit) continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}
