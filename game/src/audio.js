// Tiny synthesized garden sounds — no audio files, everything is an
// oscillator shaped by an envelope, created lazily on first user gesture.

let context = null;
let enabled = true;

export function setSoundEnabled(on) {
  enabled = on;
}

export function soundEnabled() {
  return enabled;
}

function ensureContext() {
  if (!context) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

function tone(freq, startOffset, duration, type, volume) {
  const ctx = ensureContext();
  if (!ctx || !enabled) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const at = ctx.currentTime + startOffset;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + duration + 0.05);
}

export function playStep() {
  tone(190 + Math.random() * 40, 0, 0.07, "triangle", 0.035);
}

export function playBump() {
  tone(95, 0, 0.1, "sine", 0.06);
}

export function playGem() {
  tone(1174.66, 0, 0.22, "sine", 0.09);
  tone(1760, 0.09, 0.3, "sine", 0.07);
}

export function playHint() {
  tone(880, 0, 0.18, "sine", 0.06);
  tone(1318.5, 0.12, 0.24, "sine", 0.05);
}

export function playFanfare() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => tone(freq, i * 0.14, 0.42, "triangle", 0.1));
  tone(1318.5, 0.58, 0.7, "sine", 0.09);
}
