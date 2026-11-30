// The look: canvas-drawn flat muted art, one camera, one HUD in the same art as the
// world. Everything scored has to read at contact-sheet size, so bars are wide, text is
// big, and every number has a dark outline.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PALETTE, RECIPES, ITEM_NAMES, ITEM_COLORS, CAMPFIRE_LIGHT, TORCH_LIGHT } from './config.js';
import { lightLevel, phaseName, sunAngle, isNight } from './daynight.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_VICTORY = 'victory';

const lightCanvas = document.createElement('canvas');
lightCanvas.width = VIEW_W; lightCanvas.height = VIEW_H;

function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >> 13)) | 0;
  return (((h * 1274126177) | 0) >>> 0) / 4294967296;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_W; canvas.height = VIEW_H;
  let cam = { x: 0, y: 0 };
  let timeSec = 0;

  function cameraFor(state) {
    const p = state.player;
    const leadX = p.vx * 0.22; const leadY = p.vy * 0.22;
    cam.x = Math.max(0, Math.min(WORLD_W - VIEW_W, p.x - VIEW_W / 2 + leadX));
    cam.y = Math.max(0, Math.min(WORLD_H - VIEW_H, p.y - VIEW_H / 2 + leadY));
    return cam;
  }

  function text(str, x, y, size, color, align, weight) {
    ctx.font = `${weight || 700} ${size}px system-ui, sans-serif`;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(3, size / 5);
    ctx.strokeStyle = 'rgba(24,20,16,0.9)';
    ctx.strokeText(str, x, y);
    ctx.fillStyle = color || PALETTE.cream;
    ctx.fillText(str, x, y);
  }

  function bar(x, y, w, h, frac, fill, label, valueText) {
    ctx.fillStyle = 'rgba(20,18,14,0.72)';
    roundRect(x - 2, y - 2, w + 4, h + 4, 6); ctx.fill();
    ctx.fillStyle = '#3a332a';
    roundRect(x, y, w, h, 4); ctx.fill();
    ctx.fillStyle = fill;
    if (frac > 0) { roundRect(x, y, Math.max(6, w * frac), h, 4); ctx.fill(); }
    text(label, x + 8, y + h / 2, 13, '#fff');
    text(valueText, x + w - 8, y + h / 2, 13, '#fff', 'right');
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawGround(state) {
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const tile = 64;
    const x0 = Math.floor(cam.x / tile); const y0 = Math.floor(cam.y / tile);
    for (let ty = y0; ty <= y0 + VIEW_H / tile + 1; ty += 1) {
      for (let tx = x0; tx <= x0 + VIEW_W / tile + 1; tx += 1) {
        const h = hash(tx, ty);
        if (h < 0.28) {
          ctx.fillStyle = h < 0.14 ? PALETTE.grassDark : PALETTE.grassLight;
          ctx.beginPath();
          ctx.ellipse(tx * tile + 32 - cam.x, ty * tile + 32 - cam.y, 40, 30, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        if (h > 0.86) {
          ctx.fillStyle = PALETTE.grassDark;
          ctx.beginPath();
          ctx.arc(tx * tile + 32 - cam.x, ty * tile + 32 - cam.y, 9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // World edge: the vale ends in dark pine wall.
    ctx.strokeStyle = '#3f4a33';
    ctx.lineWidth = 26;
    ctx.strokeRect(13 - cam.x, 13 - cam.y, WORLD_W - 26, WORLD_H - 26);
  }

  function drawTree(t) {
    const x = t.x - cam.x; const y = t.y - cam.y;
    const sway = Math.sin(timeSec * 1.2 + t.sway) * 3;
    ctx.fillStyle = PALETTE.bark;
    ctx.fillRect(x - 6, y - 34, 12, 40);
    ctx.fillStyle = PALETTE.leaf;
    ctx.beginPath(); ctx.arc(x + sway, y - 52, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.leafLight;
    ctx.beginPath(); ctx.arc(x + sway - 12, y - 62, 20, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + sway + 12, y - 60, 18, 0, Math.PI * 2); ctx.fill();
    if (t.hp < t.maxHp) drawProgressRing(x, y - 92, t.hp / t.maxHp);
  }

  function drawRock(r) {
    const x = r.x - cam.x; const y = r.y - cam.y;
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath();
    ctx.moveTo(x - 22, y + 8); ctx.lineTo(x - 14, y - 18); ctx.lineTo(x + 8, y - 24); ctx.lineTo(x + 22, y - 2); ctx.lineTo(x + 12, y + 10); ctx.lineTo(x - 12, y + 12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.moveTo(x - 14, y + 4); ctx.lineTo(x - 8, y - 14); ctx.lineTo(x + 8, y - 16); ctx.lineTo(x + 16, y + 2); ctx.lineTo(x + 6, y + 6); ctx.closePath(); ctx.fill();
    if (r.hp < r.maxHp) drawProgressRing(x, y - 36, r.hp / r.maxHp);
  }

  function drawBush(b) {
    const x = b.x - cam.x; const y = b.y - cam.y;
    ctx.fillStyle = '#4a5a38';
    ctx.beginPath(); ctx.arc(x - 12, y - 6, 16, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 12, y - 4, 15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - 14, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.berry;
    for (let i = 0; i < b.berries; i += 1) {
      ctx.beginPath(); ctx.arc(x - 14 + i * 13, y - 12 + (i % 2) * 8, 4, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawFiber(f) {
    const x = f.x - cam.x; const y = f.y - cam.y;
    ctx.strokeStyle = PALETTE.fiber;
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + i * 6, y + 6);
      ctx.quadraticCurveTo(x + i * 7, y - 8, x + i * 9, y - 16 - Math.abs(i));
      ctx.stroke();
    }
  }

  function drawCampfire(s) {
    const x = s.x - cam.x; const y = s.y - cam.y;
    ctx.fillStyle = PALETTE.dirt;
    ctx.beginPath(); ctx.arc(x, y + 6, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.rock;
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * 26, y + 6 + Math.sin(a) * 12, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = PALETTE.bark; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x - 16, y + 2); ctx.lineTo(x + 16, y + 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 16, y + 2); ctx.lineTo(x - 16, y + 10); ctx.stroke();
    if (s.lit) {
      const flick = Math.sin(timeSec * 9 + s.x) * 3 + Math.sin(timeSec * 13) * 2;
      ctx.fillStyle = PALETTE.ember;
      ctx.beginPath(); ctx.moveTo(x, y - 34 + flick); ctx.quadraticCurveTo(x + 14, y - 6, x, y + 8); ctx.quadraticCurveTo(x - 14, y - 6, x, y - 34 + flick); ctx.fill();
      ctx.fillStyle = PALETTE.flame;
      ctx.beginPath(); ctx.moveTo(x, y - 22 + flick); ctx.quadraticCurveTo(x + 8, y - 4, x, y + 6); ctx.quadraticCurveTo(x - 8, y - 4, x, y - 22 + flick); ctx.fill();
      ctx.fillStyle = '#f5d9a0';
      ctx.beginPath(); ctx.arc(x, y - 2, 4, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawWall(s) {
    const x = s.x - cam.x; const y = s.y - cam.y;
    ctx.fillStyle = '#7a5c38';
    for (let i = -1; i <= 1; i += 1) {
      ctx.fillRect(x + i * 18 - 7, y - 30, 14, 44);
      ctx.fillStyle = '#8a6a42';
      ctx.fillRect(x + i * 18 - 7, y - 30, 14, 6);
      ctx.fillStyle = '#7a5c38';
    }
    ctx.fillStyle = '#6b4e2e';
    ctx.fillRect(x - 30, y - 24, 60, 8);
    ctx.fillRect(x - 30, y - 6, 60, 8);
  }

  function drawShelter(s) {
    const x = s.x - cam.x; const y = s.y - cam.y;
    ctx.fillStyle = '#6b543a';
    ctx.beginPath(); ctx.moveTo(x - 44, y + 16); ctx.lineTo(x, y - 34); ctx.lineTo(x + 44, y + 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7d8a66';
    ctx.beginPath(); ctx.moveTo(x - 36, y + 12); ctx.lineTo(x, y - 26); ctx.lineTo(x + 36, y + 12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5a4630'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - 44, y + 16); ctx.lineTo(x, y - 34); ctx.lineTo(x + 44, y + 16); ctx.stroke();
    ctx.fillStyle = '#3a332a';
    ctx.beginPath(); ctx.ellipse(x, y + 14, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
  }

  function drawBoar(b) {
    const x = b.x - cam.x; const y = b.y - cam.y;
    const bob = Math.sin(timeSec * 7 + b.phase) * 2;
    ctx.fillStyle = b.flash > 0 ? '#d06048' : '#6b4a2e';
    ctx.beginPath(); ctx.ellipse(x, y + bob, 30, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b.flash > 0 ? '#d06048' : '#7a5c38';
    ctx.beginPath(); ctx.ellipse(x, y - 4 + bob, 25, 13, 0, 0, Math.PI * 2); ctx.fill();
    const dir = b.x < statePlayerX ? -1 : 1;
    ctx.beginPath(); ctx.arc(x + dir * 26, y - 8 + bob, 12, 0, Math.PI * 2); ctx.fill();
    // snout + tusks
    ctx.fillStyle = '#5a3d24';
    ctx.beginPath(); ctx.ellipse(x + dir * 37, y - 6 + bob, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8e0cc'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x + dir * 32, y - 2 + bob); ctx.lineTo(x + dir * 38, y + 6 + bob); ctx.stroke();
    // bristled back + legs
    ctx.strokeStyle = '#4a3a22'; ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath(); ctx.moveTo(x + i * 14, y - 14 + bob); ctx.lineTo(x + i * 14, y - 20 + bob); ctx.stroke();
    }
    ctx.fillStyle = '#1c1a16';
    ctx.beginPath(); ctx.arc(x + dir * 30, y - 11 + bob, 2.5, 0, Math.PI * 2); ctx.fill();
    if (b.hp < b.maxHp) {
      ctx.fillStyle = 'rgba(20,18,14,0.8)'; ctx.fillRect(x - 22, y - 38, 44, 6);
      ctx.fillStyle = '#d06048'; ctx.fillRect(x - 21, y - 37, 42 * (b.hp / b.maxHp), 4);
    }
    if (b.charging) text('!', x, y - 48, 18, '#e0a458', 'center');
  }

  function drawWolf(w) {
    const x = w.x - cam.x; const y = w.y - cam.y;
    const bob = Math.sin(timeSec * 8 + w.phase) * 2;
    ctx.fillStyle = w.flash > 0 ? '#d06048' : PALETTE.wolfDark;
    ctx.beginPath(); ctx.ellipse(x, y + bob, 30, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = w.flash > 0 ? '#d06048' : PALETTE.wolf;
    ctx.beginPath(); ctx.ellipse(x, y - 4 + bob, 26, 13, 0, 0, Math.PI * 2); ctx.fill();
    const dir = w.x < statePlayerX ? -1 : 1;
    // head, ears, snout toward the player
    ctx.beginPath(); ctx.arc(x + dir * 26, y - 10 + bob, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + dir * 18, y - 20 + bob); ctx.lineTo(x + dir * 22, y - 30 + bob); ctx.lineTo(x + dir * 28, y - 20 + bob); ctx.fill();
    ctx.fillStyle = PALETTE.wolfDark;
    ctx.beginPath(); ctx.ellipse(x + dir * 38, y - 8 + bob, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
    // tail
    ctx.strokeStyle = PALETTE.wolfDark; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x - dir * 28, y - 2 + bob); ctx.quadraticCurveTo(x - dir * 44, y - 10 + bob, x - dir * 40, y - 22 + bob); ctx.stroke();
    // eyes: red at night, amber by day
    ctx.fillStyle = isNight(currentState) ? '#ff5a3c' : '#e8b23f';
    ctx.beginPath(); ctx.arc(x + dir * 30, y - 12 + bob, 2.5, 0, Math.PI * 2); ctx.fill();
    if (w.hp < w.maxHp) {
      ctx.fillStyle = 'rgba(20,18,14,0.8)'; ctx.fillRect(x - 22, y - 38, 44, 6);
      ctx.fillStyle = '#d06048'; ctx.fillRect(x - 21, y - 37, 42 * (w.hp / w.maxHp), 4);
    }
    if (w.circling) text('!', x, y - 48, 18, '#e0a458', 'center');
  }

  let statePlayerX = 0;
  let currentState = null;

  function drawPlayer(state) {
    const p = state.player;
    const x = p.x - cam.x; const y = p.y - cam.y;
    statePlayerX = p.x;
    const bob = p.moving ? Math.sin(p.walkPhase) * 2 : 0;
    const flash = p.hurtFlash > 0 && Math.floor(timeSec * 14) % 2 === 0;
    // shadow
    ctx.fillStyle = 'rgba(20,18,14,0.35)';
    ctx.beginPath(); ctx.ellipse(x, y + 16, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
    // cloak
    ctx.fillStyle = flash ? '#e8e0cc' : '#a55a3a';
    ctx.beginPath(); ctx.moveTo(x, y - 26 + bob); ctx.quadraticCurveTo(x + 18, y - 6, x + 14, y + 14); ctx.lineTo(x - 14, y + 14); ctx.quadraticCurveTo(x - 18, y - 6, x, y - 26 + bob); ctx.fill();
    // head + straw hat
    ctx.fillStyle = '#d9b48f';
    ctx.beginPath(); ctx.arc(x, y - 28 + bob, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath(); ctx.ellipse(x, y - 34 + bob, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - 9, y - 44 + bob, 18, 10);
    // spear in hand when owned
    if (p.spear) {
      const a = p.swing > 0 ? p.swingAngle : (p.face > 0 ? 0.5 : Math.PI - 0.5);
      ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10 - 8); ctx.lineTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40 - 8); ctx.stroke();
      ctx.fillStyle = '#c9ccd2';
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 48, y + Math.sin(a) * 48 - 8); ctx.lineTo(x + Math.cos(a) * 38, y + Math.sin(a) * 38 - 14); ctx.lineTo(x + Math.cos(a) * 38, y + Math.sin(a) * 38 - 2); ctx.fill();
    }
    // torch glow held up when lit
    if (p.torch) {
      ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x - p.face * 14, y - 6); ctx.lineTo(x - p.face * 22, y - 26); ctx.stroke();
      ctx.fillStyle = PALETTE.flame;
      ctx.beginPath(); ctx.arc(x - p.face * 22, y - 30, 6 + Math.sin(timeSec * 11) * 1.5, 0, Math.PI * 2); ctx.fill();
    }
    // swing arc
    if (p.swing > 0) {
      ctx.strokeStyle = 'rgba(232,224,204,0.85)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(x, y - 8, 52, p.swingAngle - 0.9, p.swingAngle + 0.9); ctx.stroke();
    }
    // gather progress ring over the target
    if (state.gather) {
      drawProgressRing(state.gather.target.x - cam.x, state.gather.target.y - 92, state.gather.progress / state.gather.needed, true);
    }
  }

  function drawProgressRing(x, y, frac, big) {
    const r = big ? 20 : 13;
    ctx.fillStyle = 'rgba(20,18,14,0.75)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e0a458'; ctx.lineWidth = big ? 5 : 3;
    ctx.beginPath(); ctx.arc(x, y, r - 2, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); ctx.stroke();
  }

  function drawParticles(state) {
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x - cam.x, pt.y - cam.y, pt.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloaters(state) {
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      text(f.text, f.x - cam.x, f.y - cam.y - (1 - f.life) * 34, 17, f.color, 'center');
    }
    ctx.globalAlpha = 1;
  }

  function drawLighting(state) {
    const light = lightLevel(state);
    const dark = (1 - light) * 0.82;
    if (dark <= 0.02 && !isNight(state)) return;
    const lctx = lightCanvas.getContext('2d');
    lctx.clearRect(0, 0, VIEW_W, VIEW_H);
    lctx.fillStyle = `rgba(14,14,40,${Math.min(0.86, dark)})`;
    lctx.fillRect(0, 0, VIEW_W, VIEW_H);
    lctx.globalCompositeOperation = 'destination-out';
    function hole(x, y, r, strength) {
      const g = lctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(0,0,0,${strength})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath(); lctx.arc(x, y, r, 0, Math.PI * 2); lctx.fill();
    }
    const p = state.player;
    hole(p.x - cam.x, p.y - cam.y, 150, 0.55); // the forager is never fully blind
    if (p.torch) hole(p.x - cam.x, p.y - cam.y, TORCH_LIGHT + 60, 0.95);
    for (const s of state.structures) {
      if (s.kind === 'campfire' && s.lit) hole(s.x - cam.x, s.y - cam.y, CAMPFIRE_LIGHT, 0.98);
    }
    if (isNight(state)) hole(VIEW_W - 170, 90, 120, 0.5); // moon glow
    lctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightCanvas, 0, 0);
  }

  function drawWeather(state) {
    if (state.weather === 'rain' || state.weather === 'drizzle') {
      ctx.strokeStyle = state.weather === 'rain' ? 'rgba(180,190,210,0.5)' : 'rgba(180,190,210,0.3)';
      ctx.lineWidth = 1.5;
      for (const d of state.rain) {
        ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 6, d.y + 16); ctx.stroke();
      }
    }
    // clouds drift over the vale
    ctx.fillStyle = 'rgba(232,224,204,0.16)';
    for (const c of state.clouds) {
      const x = c.x - cam.x * 0.4; const y = c.y - cam.y * 0.2;
      if (x < -240 || x > VIEW_W + 240) continue;
      ctx.beginPath(); ctx.ellipse(x, y, c.s, c.s * 0.32, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + c.s * 0.5, y + 8, c.s * 0.6, c.s * 0.26, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (isNight(state)) {
      for (const f of state.fireflies) {
        const a = 0.35 + 0.35 * Math.sin(f.p);
        ctx.fillStyle = `rgba(224,220,140,${a})`;
        ctx.beginPath(); ctx.arc(f.x - cam.x, f.y - cam.y, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawDangerArrows(state) {
    const p = state.player;
    const threats = [...state.wolves, ...state.boars];
    for (const w of threats) {
      const sx = w.x - cam.x; const sy = w.y - cam.y;
      if (sx > -20 && sx < VIEW_W + 20 && sy > -20 && sy < VIEW_H + 20) continue;
      const cx = Math.max(46, Math.min(VIEW_W - 46, sx));
      const cy = Math.max(110, Math.min(VIEW_H - 46, sy));
      const a = Math.atan2(sy - (p.y - cam.y), sx - (p.x - cam.x));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = '#d0503c';
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -11); ctx.lineTo(-10, 11); ctx.closePath(); ctx.fill();
      ctx.restore();
      const d = Math.round(Math.hypot(w.x - p.x, w.y - p.y));
      text(`${d}m`, cx, cy + 24, 13, '#ff8a70', 'center');
    }
  }

  function drawHUD(state, best) {
    const p = state.player;
    // top bar: three needs, day + phase + sun/moon dial
    ctx.fillStyle = 'rgba(28,25,21,0.82)';
    roundRect(12, 12, 560, 112, 10); ctx.fill();
    ctx.strokeStyle = PALETTE.hudEdge; ctx.lineWidth = 2; ctx.stroke();
    bar(24, 22, 300, 20, p.hp / 100, PALETTE.hp, 'HEALTH', `${Math.ceil(p.hp)}`);
    bar(24, 50, 300, 20, p.hunger / 100, PALETTE.hunger, 'HUNGER', `${Math.ceil(p.hunger)}`);
    bar(24, 78, 300, 20, p.warmth / 100, '#6a9ab8', 'WARMTH', `${Math.ceil(p.warmth)}`);
    text(`DAY ${state.day}`, 348, 38, 22, '#fff');
    text(phaseName(state), 348, 66, 15, isNight(state) ? '#b0a8e0' : '#e0a458');
    text(state.weather === 'clear' ? '' : state.weather.toUpperCase(), 348, 92, 13, '#b8c4d8');
    // sun / moon dial
    const dx = 500; const dy = 62; const dr = 30;
    ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(dx, dy, dr, 0, Math.PI * 2); ctx.stroke();
    const a = sunAngle(state) - Math.PI / 2;
    const ox = dx + Math.cos(a) * dr; const oy = dy + Math.sin(a) * dr;
    ctx.fillStyle = isNight(state) ? '#d8d4f0' : '#e8c25a';
    ctx.beginPath(); ctx.arc(ox, oy, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e2a24';
    ctx.beginPath(); ctx.arc(dx, dy, 4, 0, Math.PI * 2); ctx.fill();
    // top-right: score
    ctx.fillStyle = 'rgba(28,25,21,0.82)';
    roundRect(VIEW_W - 268, 12, 256, 86, 10); ctx.fill();
    ctx.strokeStyle = PALETTE.hudEdge; ctx.lineWidth = 2; ctx.stroke();
    text(`SCORE ${state.score}`, VIEW_W - 24, 34, 20, '#fff', 'right');
    text(`Wolves down: ${state.wolvesSlain}   Best: ${best}`, VIEW_W - 24, 62, 14, PALETTE.cream, 'right');
    if (state.weather !== 'clear') text(state.weather === 'rain' ? 'RAIN — fires burn low' : 'DRIZZLE', VIEW_W - 24, 88, 13, '#b8c4d8', 'right');
    // goals checklist, right side (hidden while the craft panel is open)
    if (!state.craftingOpen) drawGoals(state);
    // objective line
    const obj = state.over ? '' : objectiveText(state);
    if (obj) {
      ctx.fillStyle = 'rgba(28,25,21,0.72)';
      roundRect(VIEW_W / 2 - 290, 130, 580, 34, 8); ctx.fill();
      text(obj, VIEW_W / 2, 148, 16, PALETTE.cream, 'center');
    }
    // danger banner: a threat close by is named out loud, like the goals panel
    let nearestThreat = null; let nearestD = 450;
    for (const w of [...state.wolves, ...state.boars]) {
      const d = Math.hypot(w.x - p.x, w.y - p.y);
      if (d < nearestD) { nearestD = d; nearestThreat = w; }
    }
    if (nearestThreat && !state.over) {
      text(`!! DANGER NEAR — ${Math.round(nearestD)}m !!`, VIEW_W / 2, 182, 16, '#ff8a70', 'center');
    }
    // inventory slots, bottom-left
    const items = ['wood', 'stone', 'berry', 'fiber', 'meat', 'cooked'];
    ctx.fillStyle = 'rgba(28,25,21,0.82)';
    roundRect(12, VIEW_H - 78, 66 * items.length + 16, 66, 10); ctx.fill();
    ctx.strokeStyle = PALETTE.hudEdge; ctx.lineWidth = 2; ctx.stroke();
    items.forEach((item, i) => {
      const x = 22 + i * 66; const y = VIEW_H - 70;
      ctx.fillStyle = '#3a332a';
      roundRect(x, y, 54, 50, 6); ctx.fill();
      ctx.fillStyle = ITEM_COLORS[item];
      ctx.beginPath(); ctx.arc(x + 27, y + 18, 11, 0, Math.PI * 2); ctx.fill();
      text(String(state.inv[item]), x + 27, y + 40, 16, '#fff', 'center');
    });
    ctx.font = '700 11px system-ui, sans-serif';
    items.forEach((item, i) => {
      ctx.fillStyle = PALETTE.cream;
      ctx.textAlign = 'center';
      ctx.fillText(ITEM_NAMES[item].toUpperCase(), 22 + i * 66 + 27, VIEW_H - 8);
    });
    // toasts, bottom-center
    state.toasts.forEach((t, i) => {
      ctx.globalAlpha = Math.max(0, Math.min(1, t.life));
      text(t.text, VIEW_W / 2, VIEW_H - 96 - i * 26, 16, '#fff', 'center');
    });
    ctx.globalAlpha = 1;
    // controls reminder, bottom-right
    text('WASD move · E gather · C craft · B wall · Q eat · click attack · P pause', VIEW_W - 16, VIEW_H - 16, 13, 'rgba(232,224,204,0.75)', 'right');
    drawDangerArrows(state);
  }

  function drawGoals(state) {
    const hasFire = state.structures.some((s) => s.kind === 'campfire');
    const hasShelter = state.structures.some((s) => s.kind === 'shelter');
    const goals = [
      [hasFire, 'Build a campfire'],
      [state.player.spear, 'Craft a spear'],
      [state.inv.cooked > 0 || state.gathered > 20, 'Cook a meal'],
      [hasShelter, 'Raise a shelter'],
      [state.day > 1, 'Survive night 1'],
      [false, state.day >= 5 ? 'Rescue at dawn!' : `Rescue in ${6 - state.day} nights`],
    ];
    const gx = VIEW_W - 268; const gy = 104;
    ctx.fillStyle = 'rgba(28,25,21,0.82)';
    roundRect(gx, gy, 256, 34 + goals.length * 24, 10); ctx.fill();
    ctx.strokeStyle = PALETTE.hudEdge; ctx.lineWidth = 2; ctx.stroke();
    text('SURVIVE — GOALS', gx + 16, gy + 20, 15, '#e0a458');
    goals.forEach(([done, label], i) => {
      text(done ? '[x]' : '[ ]', gx + 18, gy + 44 + i * 24, 15, done ? '#8fb573' : PALETTE.cream);
      text(label, gx + 42, gy + 44 + i * 24, 14, done ? '#9a9084' : '#fff');
    });
  }

  function objectiveText(state) {
    if (isNight(state) && state.player.warmth < 40) return 'FREEZING — get to your fire, torch or shelter';
    if (state.day === 1 && state.gathered < 8) return 'DAY 1 — Gather wood & stone before nightfall';
    if (isNight(state)) return 'NIGHT — Stay near fire. Wolves hunt in the dark.';
    if (!state.structures.some((s) => s.kind === 'campfire')) return 'Build a campfire (C) before the sun sets';
    if (!state.player.spear) return 'Craft a spear (C) — the wolves come at night';
    return `DAY ${state.day} — Survive. Cook berries, build walls, last the night.`;
  }

  function drawCraftPanel(state) {
    const px = VIEW_W - 360; const py = 132;
    ctx.fillStyle = 'rgba(28,25,21,0.92)';
    roundRect(px, py, 336, 66 + RECIPES.length * 62, 12); ctx.fill();
    ctx.strokeStyle = '#c97b4a'; ctx.lineWidth = 2; ctx.stroke();
    text('CRAFT  —  press 1-8 or click', px + 18, py + 30, 18, '#e0a458');
    RECIPES.forEach((r, i) => {
      const y = py + 58 + i * 62;
      const ok = canCraftLocal(state, r);
      ctx.fillStyle = ok ? '#3a332a' : '#2a2521';
      roundRect(px + 12, y, 312, 52, 8); ctx.fill();
      ctx.strokeStyle = ok ? '#c97b4a' : '#4a4238'; ctx.lineWidth = 1.5; ctx.stroke();
      text(`${i + 1}. ${r.name}`, px + 24, y + 16, 17, ok ? '#fff' : '#9a9084');
      text(r.desc, px + 24, y + 36, 12, ok ? PALETTE.cream : '#7a7268');
      const cost = Object.entries(r.cost).map(([k, n]) => `${n} ${k}`).join(' + ');
      text(cost, px + 312, y + 16, 14, ok ? '#e0a458' : '#7a7268', 'right');
    });
    text('C closes · wood: fire or walls · berries: eat or cook', px + 18, py + 66 + RECIPES.length * 62 - 12, 12, '#9a9084');
  }

  function canCraftLocal(state, recipe) {
    for (const [item, n] of Object.entries(recipe.cost)) {
      if ((state.inv[item] || 0) < n) return false;
    }
    return true;
  }

  function drawScreen(state, screen, best) {
    timeSec += 1 / 60;
    currentState = state;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    cameraFor(state);
    drawGround(state);
    const drawables = [];
    for (const t of state.trees) drawables.push({ y: t.y, fn: () => drawTree(t) });
    for (const r of state.rocks) drawables.push({ y: r.y, fn: () => drawRock(r) });
    for (const b of state.bushes) drawables.push({ y: b.y, fn: () => drawBush(b) });
    for (const f of state.fibers) drawables.push({ y: f.y, fn: () => drawFiber(f) });
    for (const s of state.structures) drawables.push({ y: s.y, fn: () => (s.kind === 'campfire' ? drawCampfire(s) : s.kind === 'shelter' ? drawShelter(s) : drawWall(s)) });
    for (const w of state.wolves) drawables.push({ y: w.y, fn: () => drawWolf(w) });
    for (const b of state.boars) drawables.push({ y: b.y, fn: () => drawBoar(b) });
    drawables.push({ y: state.player.y, fn: () => drawPlayer(state) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.fn();
    drawParticles(state);
    drawFloaters(state);
    drawWeather(state);
    drawLighting(state);
    drawHUD(state, best);
    if (state.craftingOpen) drawCraftPanel(state);
    if (state.messageTimer > 0) {
      ctx.globalAlpha = Math.min(1, state.messageTimer);
      text(state.message, VIEW_W / 2, 208, 22, '#e0a458', 'center');
      ctx.globalAlpha = 1;
    }
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(20,18,14,0.6)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      text('PAUSED', VIEW_W / 2, VIEW_H / 2 - 20, 54, '#fff', 'center');
      text('P or Space to keep going', VIEW_W / 2, VIEW_H / 2 + 34, 20, PALETTE.cream, 'center');
    }
    if (screen === SCREEN_OVER || state.over) {
      ctx.fillStyle = 'rgba(20,18,14,0.72)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      text('THE VALE CLAIMS YOU', VIEW_W / 2, VIEW_H / 2 - 70, 52, '#d06048', 'center');
      text(`You survived ${state.day} day${state.day === 1 ? '' : 's'}  ·  Score ${state.score}  ·  Best ${best}`, VIEW_W / 2, VIEW_H / 2 - 8, 22, '#fff', 'center');
      text(`Gathered ${state.gathered} · Wolves down ${state.wolvesSlain}`, VIEW_W / 2, VIEW_H / 2 + 30, 18, PALETTE.cream, 'center');
      text('Press R to try again', VIEW_W / 2, VIEW_H / 2 + 78, 20, '#e0a458', 'center');
    }
    if (screen === SCREEN_VICTORY || state.victory) {
      ctx.fillStyle = 'rgba(20,18,14,0.66)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      text('RESCUED AT DAWN', VIEW_W / 2, VIEW_H / 2 - 70, 52, '#e0a458', 'center');
      text('A boat rounds the headland — you survived 5 nights in Emberfall Vale', VIEW_W / 2, VIEW_H / 2 - 8, 22, '#fff', 'center');
      text(`Score ${state.score}  ·  Best ${best}  ·  Gathered ${state.gathered} · Wolves down ${state.wolvesSlain}`, VIEW_W / 2, VIEW_H / 2 + 30, 18, PALETTE.cream, 'center');
      text('Press R to play again', VIEW_W / 2, VIEW_H / 2 + 78, 20, '#e0a458', 'center');
    }
  }

  function drawTitle(state, best) {
    // A painted vale behind the title: the same world, mid-morning.
    cameraFor(state);
    drawGround(state);
    for (const t of state.trees) if (t.x > cam.x - 60 && t.x < cam.x + VIEW_W + 60) drawTree(t);
    for (const r of state.rocks) if (r.x > cam.x - 60 && r.x < cam.x + VIEW_W + 60) drawRock(r);
    for (const b of state.bushes) if (b.x > cam.x - 60 && b.x < cam.x + VIEW_W + 60) drawBush(b);
    drawWeather(state);
    ctx.fillStyle = 'rgba(20,18,14,0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text('EMBERFALL VALE', VIEW_W / 2, 190, 76, '#e0a458', 'center');
    text('A survival game — gather by day, survive the night', VIEW_W / 2, 252, 24, '#fff', 'center');
    text('Chop wood · Mine stone · Pick berries · Craft fire, torch, spear, walls, shelter', VIEW_W / 2, 292, 19, PALETTE.cream, 'center');
    text('Wolves hunt at night, boars charge by day. Hunger drains, and so does warmth.', VIEW_W / 2, 322, 19, PALETTE.cream, 'center');
    text('Survive 5 nights — a rescue boat comes at dawn of day 6.', VIEW_W / 2, 350, 19, '#e0a458', 'center');
    ctx.fillStyle = 'rgba(28,25,21,0.85)';
    roundRect(VIEW_W / 2 - 330, 380, 660, 150, 12); ctx.fill();
    ctx.strokeStyle = PALETTE.hudEdge; ctx.lineWidth = 2; ctx.stroke();
    text('WASD / arrows — move        E — gather        C — craft', VIEW_W / 2, 414, 19, '#fff', 'center');
    text('B — build a wall        Q — eat        Click — attack with spear', VIEW_W / 2, 448, 19, '#fff', 'center');
    text('P — pause        M — mute', VIEW_W / 2, 482, 19, '#fff', 'center');
    text('PRESS SPACE TO BEGIN', VIEW_W / 2, 580, 26, '#e0a458', 'center');
    if (best > 0) text(`Best score: ${best}`, VIEW_W / 2, 622, 18, PALETTE.cream, 'center');
  }

  return { draw: drawScreen, camera: () => cam };
}
