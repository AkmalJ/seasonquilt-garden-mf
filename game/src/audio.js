// SEASONQUILT audio: tiny WebAudio synth blips, no audio files.
// M toggles mute. Everything is guarded so a blocked context never breaks play.

let ctx = null;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function ensureCtx() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch { ctx = null; }
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol || 0.08, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain); gain.connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export function sfxPlant()   { tone(300, 0.12, 'triangle', 0.09, 520); }
export function sfxWater()   { tone(700, 0.22, 'sine', 0.07, 240); tone(520, 0.18, 'sine', 0.05, 200); }
export function sfxHarvest() { tone(520, 0.1, 'square', 0.06); setTimeout(() => tone(780, 0.14, 'square', 0.06), 70); }
export function sfxCoin()    { tone(950, 0.09, 'square', 0.06); setTimeout(() => tone(1320, 0.16, 'square', 0.06), 60); }
export function sfxDay()     { tone(392, 0.14, 'triangle', 0.08); setTimeout(() => tone(587, 0.2, 'triangle', 0.08), 110); }
export function sfxError()   { tone(160, 0.16, 'sawtooth', 0.05, 110); }
export function sfxShoo()    { tone(880, 0.08, 'square', 0.05, 1400); }
export function sfxFanfare() {
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.24, 'triangle', 0.09), i * 130));
}
