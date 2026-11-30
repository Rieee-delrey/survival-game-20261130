// Day and night: the clock, the light, and the weather. Night is when the vale turns
// dangerous; dawn is when it lets you breathe again.
import { DAY_LENGTH } from './config.js';

export function isNight(state) { return state.time >= 0.5; }

export function phaseName(state) {
  const t = state.time;
  if (t < 0.06) return 'Dawn';
  if (t < 0.42) return 'Day';
  if (t < 0.56) return 'Dusk';
  if (t < 0.94) return 'Night';
  return 'Dawn';
}

// 0 = pitch dark, 1 = full daylight. Dusk and dawn sit in between.
export function lightLevel(state) {
  const t = state.time;
  if (t < 0.06) return 0.55 + (t / 0.06) * 0.45;
  if (t < 0.42) return 1;
  if (t < 0.5) return 1 - ((t - 0.42) / 0.08) * 0.75;
  if (t < 0.56) return 0.25;
  if (t < 0.94) return 0.22;
  return 0.22 + ((t - 0.94) / 0.06) * 0.33;
}

export function sunAngle(state) {
  // Sun rises at dawn (t=0), sets at dusk (t=0.5); moon takes the night half.
  return state.time < 0.5 ? Math.PI * (state.time / 0.5) : Math.PI * ((state.time - 0.5) / 0.5);
}

export function advanceClock(state, dt) {
  const before = state.time;
  state.time += dt / DAY_LENGTH;
  if (state.time >= 1) {
    state.time -= 1;
    state.day += 1;
    state.score += 100;
    return 'dawn';
  }
  // Crossing into dusk warns the player once.
  if (before < 0.42 && state.time >= 0.42) return 'dusk';
  return null;
}

export function updateWeather(state, dt) {
  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    state.weatherTimer = state.random.range(35, 70);
    const roll = state.random.next();
    state.weather = roll < 0.55 ? 'clear' : roll < 0.8 ? 'drizzle' : 'rain';
    if (state.weather !== 'clear') {
      state.rain = [];
      const n = state.weather === 'rain' ? 130 : 60;
      for (let i = 0; i < n; i += 1) {
        state.rain.push({ x: state.random.range(0, 1280), y: state.random.range(0, 720), v: state.random.range(520, 760) });
      }
    } else state.rain = [];
  }
  for (const drop of state.rain) {
    drop.y += drop.v * dt;
    drop.x += drop.v * 0.12 * dt;
    if (drop.y > 730) { drop.y = -20; drop.x = state.random.range(-40, 1320); }
  }
  for (const cloud of state.clouds) {
    cloud.x += cloud.v * dt;
    if (cloud.x > 2700) cloud.x = -220;
  }
  for (const fly of state.fireflies) fly.p += dt * fly.s;
}
