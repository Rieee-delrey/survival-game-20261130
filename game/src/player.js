// The forager: movement, hunger and health. Hunger drains all the time and faster at
// night; at zero hunger, health drains instead. Eating is the trade that keeps you alive.
import { PLAYER_SPEED, PLAYER_RADIUS, WORLD_W, WORLD_H } from './config.js';
import { isNight } from './daynight.js';
import { addFloater, addToast } from './world.js';
import { sfx } from './audio.js';

export function movePlayer(state, dir, dt) {
  const p = state.player;
  const speed = PLAYER_SPEED * (p.swing > 0 ? 0.55 : 1);
  p.vx = dir.x * speed;
  p.vy = dir.y * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(PLAYER_RADIUS + 8, Math.min(WORLD_W - PLAYER_RADIUS - 8, p.x));
  p.y = Math.max(PLAYER_RADIUS + 8, Math.min(WORLD_H - PLAYER_RADIUS - 8, p.y));
  p.moving = dir.x !== 0 || dir.y !== 0;
  if (dir.x !== 0) p.face = dir.x > 0 ? 1 : -1;
  if (p.moving) p.walkPhase += dt * 11;
  if (p.swing > 0) p.swing -= dt;
  if (p.hurtFlash > 0) p.hurtFlash -= dt;
  // Walls are solid: push the player out of them.
  for (const s of state.structures) {
    if (s.kind !== 'wall') continue;
    const dx = p.x - s.x; const dy = p.y - s.y;
    const d = Math.hypot(dx, dy);
    const min = PLAYER_RADIUS + 26;
    if (d > 0 && d < min) { p.x = s.x + (dx / d) * min; p.y = s.y + (dy / d) * min; }
  }
}

export function drainNeeds(state, dt) {
  const p = state.player;
  // Hunger: 100 points over about 4 minutes of day, 1.5x faster at night.
  const rate = (100 / 240) * (isNight(state) ? 1.5 : 1);
  p.hunger = Math.max(0, p.hunger - rate * dt);
  if (p.hunger <= 0) {
    p.hp = Math.max(0, p.hp - 2 * dt);
  } else if (p.hunger > 70 && p.hp > 0 && p.hp < 100) {
    p.hp = Math.min(100, p.hp + 1 * dt); // a full belly slowly mends you
  }
  if (p.hp <= 0) state.over = true;
}

// Warmth: the night cold is the second clock. Fire, torch or shelter hold it off;
// at zero warmth your health drains, so warmth is the resource you spend wood on.
export function drainWarmth(state, dt) {
  const p = state.player;
  const night = isNight(state);
  let nearFire = false;
  let nearShelter = false;
  for (const s of state.structures) {
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (s.kind === 'campfire' && s.lit && d < 280) nearFire = true;
    if (s.kind === 'shelter' && d < 130) nearShelter = true;
  }
  if (!night) {
    p.warmth = Math.min(100, p.warmth + 5 * dt);
    return;
  }
  if (nearFire) p.warmth = Math.min(100, p.warmth + 8 * dt);
  else if (nearShelter) p.warmth = Math.min(100, p.warmth + 6 * dt);
  else p.warmth = Math.max(0, p.warmth - (100 / 150) * (p.torch ? 0.5 : 1) * dt);
  if (p.warmth <= 0) {
    p.hp = Math.max(0, p.hp - 1.5 * dt);
    if (p.hp <= 0) state.over = true;
  }
}

export function eatBerry(state) {
  const p = state.player;
  if (state.inv.berry > 0) {
    state.inv.berry -= 1;
    p.hunger = Math.min(100, p.hunger + 15);
    addFloater(state, p.x, p.y - 30, '+15 HUNGER', '#c98f3f');
    sfx.eat();
    return true;
  }
  if (state.inv.cooked > 0) {
    state.inv.cooked -= 1;
    p.hunger = Math.min(100, p.hunger + 30);
    addFloater(state, p.x, p.y - 30, '+30 HUNGER', '#e0a458');
    sfx.eat();
    return true;
  }
  addToast(state, 'Nothing to eat — pick berries first');
  return false;
}

export function hurtPlayer(state, amount, fromX, fromY) {
  const p = state.player;
  if (p.hurtFlash > 0.4) return; // brief mercy window after a hit
  p.hp = Math.max(0, p.hp - amount);
  p.hurtFlash = 0.7;
  addFloater(state, p.x, p.y - 34, `-${amount} HP`, '#d06048');
  sfx.hurt();
  if (p.hp <= 0) state.over = true;
}
