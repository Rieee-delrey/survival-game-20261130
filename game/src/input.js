// Keyboard + mouse: WASD/arrows move, E gathers, C crafts, B builds a wall, Q eats,
// Space confirms, P pauses, click attacks (or gathers what it lands on).

export const ACTION_CONFIRM_BIT = 1;
export const ACTION_PAUSE_BIT = 2;
export const ACTION_CRAFT_BIT = 4;
export const ACTION_EAT_BIT = 8;
export const ACTION_WALL_BIT = 16;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouse = { x: 0, y: 0, down: false, clicked: false };
  let attackQueued = false;
  let numbers = [];
  let restartQueued = false;

  function keyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.key.toLowerCase());
    if (event.key === ' ' || event.key === 'Enter') actions |= ACTION_CONFIRM_BIT;
    if (event.key.toLowerCase() === 'p' || event.key === 'Escape') actions |= ACTION_PAUSE_BIT;
    if (event.key.toLowerCase() === 'c') actions |= ACTION_CRAFT_BIT;
    if (event.key.toLowerCase() === 'q') actions |= ACTION_EAT_BIT;
    if (event.key.toLowerCase() === 'b') actions |= ACTION_WALL_BIT;
    if (event.key.toLowerCase() === 'r') restartQueued = true;
    if (['1', '2', '3', '4', '5', '6', '7', '8'].includes(event.key)) numbers.push(Number(event.key));
  }
  function keyUp(event) { keys.delete(event.key.toLowerCase()); }
  function mouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  }
  function mouseDown(event) {
    mouseMove(event);
    mouse.down = true;
    mouse.clicked = true;
    attackQueued = true;
  }
  function mouseUp() { mouse.down = false; }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('mousemove', mouseMove);
  canvas.addEventListener('mousedown', mouseDown);
  window.addEventListener('mouseup', mouseUp);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    direction() {
      let x = 0; let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
      return { x, y };
    },
    gathering() { return keys.has('e'); },
    takeActions() { const taken = actions; actions = 0; return taken; },
    takeNumbers() { const taken = numbers; numbers = []; return taken; },
    takeRestart() { const taken = restartQueued; restartQueued = false; return taken; },
    takeAttack() { const queued = attackQueued; attackQueued = false; return queued; },
    takeClick() { const clicked = mouse.clicked; mouse.clicked = false; return clicked ? { x: mouse.x, y: mouse.y } : null; },
    mouse() { return mouse; },
    isDown(key) { return keys.has(key); },
  };
}
