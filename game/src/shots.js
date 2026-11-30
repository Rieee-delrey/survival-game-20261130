// The screenshot scenes behind ?shot=cover|night|craft|build. Each one sets the real
// game state directly — a real world, real HUD, real rules — then the renderer paints it,
// so the frame is exactly what a player sees at that moment.
import { SCREEN_PLAY } from './render.js';
import { addFloater, addToast } from './world.js';

function placeCamp(state, cx, cy) {
  state.structures.push({ kind: 'campfire', x: cx, y: cy, lit: true, hp: 999 });
  state.structures.push({ kind: 'wall', x: cx - 90, y: cy + 60, lit: false, hp: 3 });
  state.structures.push({ kind: 'wall', x: cx - 90, y: cy + 110, lit: false, hp: 3 });
  state.structures.push({ kind: 'wall', x: cx + 90, y: cy + 60, lit: false, hp: 3 });
}

function stageBase(state, day, time, hp, hunger, warmth, inv) {
  state.day = day;
  state.time = time;
  state.player.hp = hp;
  state.player.hunger = hunger;
  state.player.warmth = warmth;
  state.inv = { wood: 0, stone: 0, berry: 0, fiber: 0, meat: 0, cooked: 0, ...inv };
  state.weather = 'clear';
  state.rain = [];
  state.wolves = [];
  state.boars = [];
  state.structures = [];
  state.particles = [];
  state.floaters = [];
  state.toasts = [];
  state.craftingOpen = false;
  state.over = false;
}

// The player stands by the camp the camera centres on.
function centreOn(state, x, y) {
  state.player.x = x;
  state.player.y = y;
}

function nearTree(state, x, y) {
  let best = null; let bestD = 1e9;
  for (const t of state.trees) {
    const d = Math.hypot(t.x - x, t.y - y);
    if (d < bestD) { bestD = d; best = t; }
  }
  return best;
}

function nearBush(state, x, y) {
  let best = null; let bestD = 1e9;
  for (const b of state.bushes) {
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < bestD) { bestD = d; best = b; }
  }
  return best;
}

export function stageShot(name, state) {
  if (name === 'night') {
    // Midnight, day 2: torch lit, campfire burning, shelter up, three wolves closing
    // in, warmth nearly gone.
    stageBase(state, 2, 0.72, 64, 32, 24, { wood: 2, stone: 1, berry: 1, fiber: 0, cooked: 1 });
    centreOn(state, 1300, 900);
    placeCamp(state, 1180, 960);
    state.structures.push({ kind: 'shelter', x: 1460, y: 1060, lit: false, hp: 999 });
    state.player.torch = true;
    state.player.spear = true;
    state.player.face = 1;
    state.wolves.push(
      { x: 1560, y: 820, hp: 60, maxHp: 60, speed: 90, biteTimer: 0, growlTimer: 4, phase: 1, flash: 0, circling: false },
      { x: 1620, y: 1010, hp: 60, maxHp: 60, speed: 88, biteTimer: 0, growlTimer: 6, phase: 3, flash: 0, circling: false },
      { x: 1050, y: 700, hp: 34, maxHp: 60, speed: 92, biteTimer: 0, growlTimer: 2, phase: 5, flash: 0.2, circling: true },
    );
    state.score = 245;
    state.gathered = 31;
    state.wolvesSlain = 1;
    addFloater(state, 1620, 980, '-34', '#e8e0cc');
    addToast(state, 'Wolf down! +50');
    addToast(state, 'Hunger low — eat soon (Q)');
    return { screen: SCREEN_PLAY };
  }
  if (name === 'craft') {
    // Midday, day 1: a full pack and the crafting panel open over the camp.
    stageBase(state, 1, 0.3, 96, 84, 90, { wood: 12, stone: 8, berry: 6, fiber: 5, meat: 2, cooked: 1 });
    centreOn(state, 1300, 900);
    placeCamp(state, 1180, 960);
    state.player.spear = false;
    state.craftingOpen = true;
    state.score = 120;
    state.gathered = 18;
    addToast(state, '+3 WOOD — pack is full, craft something');
    return { screen: SCREEN_PLAY };
  }
  if (name === 'build') {
    // Afternoon, day 1: a wall going up beside a berry bush being picked, shelter behind.
    stageBase(state, 1, 0.44, 88, 71, 76, { wood: 8, stone: 5, berry: 4, fiber: 3, cooked: 0 });
    centreOn(state, 1300, 900);
    placeCamp(state, 1160, 980);
    state.structures.push({ kind: 'shelter', x: 1030, y: 1070, lit: false, hp: 999 });
    const bush = nearBush(state, 1300, 900);
    if (bush) { bush.x = 1390; bush.y = 860; }
    state.player.face = 1;
    state.structures.push({ kind: 'wall', x: 1360, y: 940, lit: false, hp: 3 });
    state.gather = { target: bush || state.trees[0], kind: 'bush', progress: 0.3, needed: 0.45 };
    state.score = 96;
    state.gathered = 14;
    addFloater(state, 1390, 820, '+2 BERRIES', '#d07080');
    addToast(state, 'Wall built — the camp holds');
    return { screen: SCREEN_PLAY };
  }
  // cover: morning, day 1. The forager chops a tree beside a lit campfire and log walls,
  // a wolf watches from the treeline, a boar grazes close by, the HUD is full, the
  // vale is awake.
  stageBase(state, 1, 0.18, 92, 78, 82, { wood: 6, stone: 4, berry: 3, fiber: 2, cooked: 0 });
  centreOn(state, 1300, 900);
  placeCamp(state, 1160, 980);
  state.structures.push({ kind: 'shelter', x: 1020, y: 1080, lit: false, hp: 999 });
  const tree = nearTree(state, 1300, 900);
  if (tree) { tree.x = 1380; tree.y = 830; tree.hp = 2; }
  state.player.face = 1;
  state.gather = { target: tree || state.trees[0], kind: 'tree', progress: 0.55, needed: 0.9 };
  state.player.swing = 0.2;
  state.player.swingAngle = -0.7;
  state.wolves.push(
    { x: 1690, y: 1010, hp: 60, maxHp: 60, speed: 90, biteTimer: 0, growlTimer: 5, phase: 2, flash: 0, circling: false },
    { x: 1760, y: 880, hp: 60, maxHp: 60, speed: 92, biteTimer: 0, growlTimer: 3, phase: 4, flash: 0, circling: false },
  );
  state.boars.push(
    { x: 1560, y: 1120, hp: 40, maxHp: 40, speed: 60, chargeTimer: 0, biteTimer: 0, wander: 1, wanderTimer: 3, phase: 1, flash: 0, charging: false },
  );
  state.score = 88;
  state.gathered = 11;
  addFloater(state, 1380, 780, '+1 WOOD', '#c9a86a');
  addFloater(state, 1690, 950, 'WOLF!', '#ff8a70');
  addToast(state, '+3 WOOD — chop the pine');
  addToast(state, 'Campfire built — wolves keep their distance');
  return { screen: SCREEN_PLAY };
}
