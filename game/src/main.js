// Boot and the one loop: input every frame, the world in fixed 1/60 s steps, the
// renderer paints what is there. Screens: title, play, paused, game over.
//
// ?seed=N fixes the world. ?shot=cover|night|craft|build (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP, RESCUE_DAY } from './config.js';
import { createRandom } from './random.js';
import { createWorld, resetWorld } from './world.js';
import { createInput, ACTION_CONFIRM_BIT, ACTION_PAUSE_BIT, ACTION_CRAFT_BIT, ACTION_EAT_BIT, ACTION_WALL_BIT } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_VICTORY } from './render.js';
import { stageShot } from './shots.js';
import { advanceClock, updateWeather } from './daynight.js';
import { movePlayer, drainNeeds, drainWarmth, eatBerry } from './player.js';
import { updateGather, gatherHit, resourceAt } from './gather.js';
import { craft } from './craft.js';
import { updateWolves, updateBoars, spearSwing } from './threat.js';
import { sfx } from './audio.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createWorld(createRandom(seed));
window.__emberfall = state; // play-test hook: read-only inspection of the live game
const renderer = createRenderer(canvas);

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* storage off: best lasts the visit */ }
}

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) { status.textContent = message; }

  function startGame() {
    resetWorld(state);
    state.time = 0.12;
    accumulator = 0;
    screen = SCREEN_PLAY;
    sfx.unlock();
    announce('Playing. Gather wood and stone before nightfall.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (state.score > best) { best = state.score; saveBest(best); }
    announce(`Game over. Survived ${state.day} days. Score ${state.score}. Best ${best}.`);
  }

  function winGame() {
    screen = SCREEN_VICTORY;
    if (state.score > best) { best = state.score; saveBest(best); }
    announce(`Rescued at dawn. You survived 5 nights. Score ${state.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM_BIT) {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
    }
    if (actions & ACTION_PAUSE_BIT) {
      if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
    }
    if (screen === SCREEN_PLAY && (actions & ACTION_CRAFT_BIT)) {
      state.craftingOpen = !state.craftingOpen;
      sfx.unlock();
    }
    if (screen === SCREEN_PLAY && (actions & ACTION_EAT_BIT)) eatBerry(state);
    if (screen === SCREEN_PLAY && (actions & ACTION_WALL_BIT)) craft(state, 'wall');
    if (screen === SCREEN_OVER && input.takeRestart()) startGame();
    if (screen === SCREEN_VICTORY && input.takeRestart()) startGame();
    if (input.isDown('m') && !handleActions.muted) { handleActions.muted = true; sfx.toggleMute(); }
    if (!input.isDown('m')) handleActions.muted = false;
    // Number keys craft while the panel is open (event queue: a quick tap still lands).
    if (screen === SCREEN_PLAY && state.craftingOpen) {
      for (const n of input.takeNumbers()) {
        craft(state, ['campfire', 'torch', 'spear', 'wall', 'shelter', 'bandage', 'cooked', 'cookmeat'][n - 1]);
      }
    } else input.takeNumbers();
    // Mouse click: gather what it lands on, or strike with the spear.
    const click = input.takeClick();
    if (click && screen === SCREEN_PLAY) {
      const rect = canvas.getBoundingClientRect();
      const cam = renderer.camera();
      const wx = cam.x + (click.x / canvas.width) * 1280;
      const wy = cam.y + (click.y / canvas.height) * 720;
      const target = resourceAt(state, wx, wy);
      const near = Math.hypot(wx - state.player.x, wy - state.player.y) < 200;
      if (target && near) gatherHit(state, target);
      else if (state.player.spear) spearSwing(state, Math.atan2(wy - state.player.y, wx - state.player.x));
    }
    if (input.takeAttack() && screen === SCREEN_PLAY && state.player.spear) {
      const m = input.mouse();
      const cam = renderer.camera();
      const wx = cam.x + (m.x / canvas.width) * 1280;
      const wy = cam.y + (m.y / canvas.height) * 720;
      spearSwing(state, Math.atan2(wy - state.player.y, wx - state.player.x));
    }
  }

  function decayFx(dt) {
    for (const pt of state.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 60 * dt; pt.life -= dt; }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    for (const f of state.floaters) f.life -= dt * 0.9;
    state.floaters = state.floaters.filter((f) => f.life > 0);
    for (const t of state.toasts) t.life -= dt;
    state.toasts = state.toasts.filter((t) => t.life > 0);
    if (state.messageTimer > 0) state.messageTimer -= dt;
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      updateWeather(state, STEP);
      return;
    }
    movePlayer(state, input.direction(), STEP);
    updateGather(state, STEP, input.gathering());
    const event = advanceClock(state, STEP);
    if (event === 'dawn') {
      if (state.day >= RESCUE_DAY) {
        state.victory = true;
        winGame();
        return;
      }
      state.message = `DAY ${state.day} — you survived the night (+100)`;
      state.messageTimer = 4;
      sfx.dawn();
    } else if (event === 'dusk') {
      state.message = 'DUSK — night is coming. Get to your fire.';
      state.messageTimer = 4;
    }
    updateWeather(state, STEP);
    drainNeeds(state, STEP);
    drainWarmth(state, STEP);
    updateWolves(state, STEP);
    updateBoars(state, STEP);
    decayFx(STEP);
    if (state.over) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
  });

  announce('Emberfall Vale. Press Space to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
