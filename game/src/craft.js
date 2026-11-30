// Crafting: spend one resource to save another. A campfire buys light and safety, a
// torch buys sight, a spear buys a fighting chance, a wall buys ground, cooking buys time.
import { RECIPES } from './config.js';
import { addFloater, addParticles, addToast, nearestCampfire } from './world.js';
import { sfx } from './audio.js';

export function canCraft(state, recipe) {
  for (const [item, n] of Object.entries(recipe.cost)) {
    if ((state.inv[item] || 0) < n) return false;
  }
  if ((recipe.id === 'cooked' || recipe.id === 'cookmeat') && !nearestCampfire(state, state.player.x, state.player.y, 320)) return false;
  return true;
}

export function craft(state, recipeId) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  if (!canCraft(state, recipe)) {
    const missing = Object.entries(recipe.cost).filter(([item, n]) => (state.inv[item] || 0) < n).map(([item]) => item).join(', ');
    addToast(state, (recipe.id === 'cooked' || recipe.id === 'cookmeat') && missing === '' ? 'Cooking needs a lit campfire nearby' : `Need more ${missing || 'resources'}`);
    return false;
  }
  for (const [item, n] of Object.entries(recipe.cost)) state.inv[item] -= n;
  const p = state.player;
  if (recipe.id === 'campfire') {
    state.structures.push({ kind: 'campfire', x: p.x + p.face * 64, y: p.y + 30, lit: true, hp: 999 });
    addParticles(state, p.x + p.face * 64, p.y + 30, '#e0a458', 18, 130);
    addToast(state, 'Campfire built — wolves keep their distance');
    sfx.fire();
  } else if (recipe.id === 'torch') {
    p.torch = true;
    addToast(state, 'Torch lit — the dark shrinks back');
  } else if (recipe.id === 'spear') {
    p.spear = true;
    addToast(state, 'Spear ready — click to strike');
  } else if (recipe.id === 'wall') {
    buildWall(state);
  } else if (recipe.id === 'shelter') {
    state.structures.push({ kind: 'shelter', x: p.x + p.face * 70, y: p.y + 24, lit: false, hp: 999 });
    addParticles(state, p.x + p.face * 70, p.y + 24, '#8a6a42', 14, 120);
    addToast(state, 'Shelter built — warm at night, slow heal inside');
  } else if (recipe.id === 'bandage') {
    p.hp = Math.min(100, p.hp + 25);
    addFloater(state, p.x, p.y - 30, '+25 HP', '#7fa8c9');
    addToast(state, 'Bandaged up +25 health');
  } else if (recipe.id === 'cooked') {
    state.inv.cooked += 1;
    addToast(state, 'Berries cooked — +30 hunger when eaten (Q)');
  } else if (recipe.id === 'cookmeat') {
    state.inv.cooked += 1;
    addToast(state, 'Meat cooked — +40 hunger when eaten (Q)');
  }
  sfx.craft();
  state.score += 10;
  return true;
}

export function buildWall(state) {
  const p = state.player;
  const x = p.x + p.face * 58;
  const y = p.y;
  state.structures.push({ kind: 'wall', x, y, lit: false, hp: 3 });
  addParticles(state, x, y, '#8a6a42', 10, 100);
  addFloater(state, x, y - 34, 'WALL BUILT', '#c9a86a');
}
