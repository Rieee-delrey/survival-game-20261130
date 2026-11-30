// WebAudio synth sounds: every effect is a few oscillators, no audio files, no network.
let ctx = null;
let muted = false;

function audioCtx() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  const ac = audioCtx();
  if (!ac || muted) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.12, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain); gain.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + dur);
  } catch { /* sound is decoration; never break the game */ }
}

function noise(dur, vol, low) {
  const ac = audioCtx();
  if (!ac || muted) return;
  try {
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = low || 900;
    const gain = ac.createGain();
    gain.gain.value = vol || 0.15;
    src.connect(filter); filter.connect(gain); gain.connect(ac.destination);
    src.start();
  } catch { /* decoration only */ }
}

export const sfx = {
  unlock() { audioCtx(); },
  chop() { noise(0.09, 0.22, 700); tone(140, 0.08, 'triangle', 0.14, 90); },
  mine() { tone(220, 0.07, 'square', 0.08, 140); noise(0.06, 0.12, 1400); },
  pickup() { tone(660, 0.09, 'sine', 0.12, 990); },
  craft() { tone(523, 0.12, 'sine', 0.12); setTimeout(() => tone(784, 0.16, 'sine', 0.12), 90); },
  eat() { tone(440, 0.1, 'sine', 0.1, 660); },
  hurt() { tone(180, 0.25, 'sawtooth', 0.14, 70); noise(0.15, 0.12, 500); },
  hit() { noise(0.12, 0.2, 1000); tone(200, 0.1, 'triangle', 0.12, 120); },
  wolfDie() { tone(320, 0.4, 'sawtooth', 0.1, 60); },
  growl() { tone(90, 0.5, 'sawtooth', 0.07, 60); },
  fire() { noise(0.3, 0.05, 400); },
  dawn() { tone(392, 0.3, 'sine', 0.1, 523); setTimeout(() => tone(659, 0.35, 'sine', 0.1), 140); },
  toggleMute() { muted = !muted; return muted; },
  isMuted() { return muted; },
};
