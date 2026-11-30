// Emberfall Vale: every tuned number and the flat muted palette in one place.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2600;
export const WORLD_H = 1800;
export const STEP = 1 / 60;
export const DAY_LENGTH = 150; // seconds for one full day + night
export const PLAYER_SPEED = 215;
export const PLAYER_RADIUS = 18;
export const GATHER_RANGE = 86;
export const CAMPFIRE_LIGHT = 260;
export const TORCH_LIGHT = 200;
export const WOLF_BITE = 12;
export const WOLF_HP = 60;
export const SPEAR_DAMAGE = 34;
export const SPEAR_RANGE = 84;
export const BEST_KEY = 'emberfall-vale-best';
export const RESCUE_DAY = 6; // survive 5 nights: a rescue boat comes at dawn of day 6

// Flat muted palette: moss, bark, slate, ember, dusk, cream. Nothing glossy.
export const PALETTE = {
  grass: '#6d7a58',
  grassDark: '#5d6a4c',
  grassLight: '#7d8a66',
  dirt: '#8a7a5e',
  bark: '#6b543a',
  leaf: '#55663f',
  leafLight: '#6b7d4e',
  rock: '#7d8288',
  rockDark: '#64686d',
  berry: '#a5505e',
  fiber: '#b0a06a',
  ember: '#c97b4a',
  flame: '#e0a458',
  dusk: '#3e3e5e',
  night: '#232338',
  cream: '#e8e0cc',
  ink: '#26221c',
  hud: '#2e2a24',
  hudEdge: '#4a4238',
  hp: '#b0563f',
  hunger: '#c98f3f',
  wolf: '#5e6068',
  wolfDark: '#43454c',
};

// Crafting: gathering leads to crafting that answers a danger. Every recipe names its cost.
export const RECIPES = [
  { id: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, desc: 'Light + warmth. Wolves keep their distance.' },
  { id: 'torch', name: 'Torch', cost: { wood: 2, fiber: 1 }, desc: 'Carry light. See farther at night.' },
  { id: 'spear', name: 'Spear', cost: { wood: 3, stone: 2 }, desc: 'Click to strike. 2 hits drop a wolf.' },
  { id: 'wall', name: 'Log Wall', cost: { wood: 4 }, desc: 'Blocks wolves. Built in front of you.' },
  { id: 'shelter', name: 'Shelter', cost: { wood: 8, fiber: 4 }, desc: 'Roof + windbreak. Warm at night, slow heal.' },
  { id: 'bandage', name: 'Bandage', cost: { fiber: 2 }, desc: '+25 health. Fiber becomes first aid.' },
  { id: 'cooked', name: 'Cook Berries', cost: { berry: 1 }, desc: '+30 hunger. Cook at a lit campfire.' },
  { id: 'cookmeat', name: 'Cook Meat', cost: { meat: 1 }, desc: '+40 hunger. Cook at a lit campfire.' },
];

export const ITEM_NAMES = { wood: 'Wood', stone: 'Stone', berry: 'Berries', fiber: 'Fiber', meat: 'Meat', cooked: 'Cooked' };
export const ITEM_COLORS = { wood: '#8a6a42', stone: '#8a8d92', berry: '#a5505e', fiber: '#b0a06a', meat: '#b0563f', cooked: '#c97b4a' };
