// The threat: wolves. They spawn at night, circle firelight, and close in on a lone,
// unlit forager. A spear answers them; a wall stops them; a campfire holds them off.
import { WOLF_BITE, WOLF_HP, SPEAR_DAMAGE, SPEAR_RANGE, CAMPFIRE_LIGHT } from './config.js';
import { addFloater, addParticles } from './world.js';
import { hurtPlayer } from './player.js';
import { isNight } from './daynight.js';
import { sfx } from './audio.js';

export function spawnWolf(state, x, y) {
  state.wolves.push({
    x, y, hp: WOLF_HP, maxHp: WOLF_HP, speed: 88 + state.random.range(0, 26),
    biteTimer: 0, growlTimer: state.random.range(2, 6), phase: state.random.range(0, 6.28),
    flash: 0, circling: false,
  });
}

export function updateWolves(state, dt) {
  const p = state.player;
  // Night spawns: one wolf at a time, at the edge of the world, up to five.
  if (isNight(state)) {
    state.wolfTimer -= dt;
    if (state.wolfTimer <= 0 && state.wolves.length < 5) {
      state.wolfTimer = 20;
      const edge = state.random.int(0, 3);
      const x = edge === 0 ? 60 : edge === 1 ? 2540 : state.random.range(100, 2500);
      const y = edge === 2 ? 60 : edge === 3 ? 1740 : state.random.range(100, 1700);
      spawnWolf(state, x, y);
      sfx.growl();
    }
  } else if (state.wolves.length > 0 && state.time > 0.1) {
    // Dawn sends the pack back into the trees.
    state.wolves = [];
  }

  for (const wolf of state.wolves) {
    wolf.growlTimer -= dt;
    if (wolf.growlTimer <= 0) { wolf.growlTimer = state.random.range(5, 9); sfx.growl(); }
    if (wolf.flash > 0) wolf.flash -= dt;
    const dx = p.x - wolf.x; const dy = p.y - wolf.y;
    const dist = Math.hypot(dx, dy) || 1;
    // Firelight holds them: they circle the campfire's edge instead of closing in.
    let keepAway = 0;
    for (const s of state.structures) {
      if (s.kind !== 'campfire' || !s.lit) continue;
      const fd = Math.hypot(wolf.x - s.x, wolf.y - s.y);
      if (fd < CAMPFIRE_LIGHT) keepAway = Math.max(keepAway, CAMPFIRE_LIGHT - fd);
    }
    if (p.torch && dist < 150) keepAway = Math.max(keepAway, 150 - dist);
    wolf.circling = keepAway > 0;
    let mx; let my;
    if (keepAway > 0) {
      // Circle the fire at its edge, never entering the light.
      const tang = Math.atan2(dy, dx) + Math.PI / 2;
      mx = Math.cos(tang) * wolf.speed * 0.6 + (dx / dist) * -20;
      my = Math.sin(tang) * wolf.speed * 0.6 + (dy / dist) * -20;
    } else {
      mx = (dx / dist) * wolf.speed;
      my = (dy / dist) * wolf.speed;
    }
    wolf.x += mx * dt;
    wolf.y += my * dt;
    // Walls stop them: slide along, never through.
    for (const s of state.structures) {
      if (s.kind !== 'wall') continue;
      const wdx = wolf.x - s.x; const wdy = wolf.y - s.y;
      const wd = Math.hypot(wdx, wdy);
      if (wd > 0 && wd < 44) { wolf.x = s.x + (wdx / wd) * 44; wolf.y = s.y + (wdy / wd) * 44; }
    }
    wolf.biteTimer -= dt;
    if (dist < 44 && wolf.biteTimer <= 0 && !wolf.circling) {
      wolf.biteTimer = 1.2;
      hurtPlayer(state, WOLF_BITE, wolf.x, wolf.y);
    }
  }
}

// A spear swing: an arc in front of the player. Hits read at once: number, flash, knockback.
export function spearSwing(state, angle) {
  const p = state.player;
  if (!p.spear) return false;
  p.swing = 0.28;
  p.swingAngle = angle;
  sfx.hit();
  let hitAny = false;
  for (const wolf of [...state.wolves]) {
    const dx = wolf.x - p.x; const dy = wolf.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > SPEAR_RANGE + 20) continue;
    const a = Math.atan2(dy, dx);
    let diff = Math.abs(a - angle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > 1.1) continue;
    wolf.hp -= SPEAR_DAMAGE;
    wolf.flash = 0.25;
    wolf.x += (dx / (dist || 1)) * 46;
    wolf.y += (dy / (dist || 1)) * 46;
    addFloater(state, wolf.x, wolf.y - 30, `-${SPEAR_DAMAGE}`, '#e8e0cc');
    addParticles(state, wolf.x, wolf.y, '#d06048', 8, 110);
    hitAny = true;
    if (wolf.hp <= 0) {
      state.wolves.splice(state.wolves.indexOf(wolf), 1);
      state.wolvesSlain += 1;
      state.score += 50;
      addFloater(state, wolf.x, wolf.y - 46, 'WOLF DOWN +50', '#e0a458');
      addParticles(state, wolf.x, wolf.y, '#5e6068', 16, 140);
      sfx.wolfDie();
    }
  }
  return hitAny;
}
