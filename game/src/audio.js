// Tiny WebAudio synth: every sound is generated, no audio files are loaded.

let context = null;
let muted = false;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) context = new AudioCtor();
  }
  if (context && context.state === "suspended") context.resume();
  return context;
}

function tone(freq, start, length, type = "sine", gain = 0.12, slideTo = null) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const t = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + length);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(gain, t + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export const sfx = {
  deal() { tone(520, 0, 0.09, "triangle", 0.05, 760); },
  select() { tone(660, 0, 0.08, "triangle", 0.07); tone(990, 0.05, 0.1, "triangle", 0.05); },
  unselect() { tone(540, 0, 0.08, "triangle", 0.05, 420); },
  play() { tone(392, 0, 0.12, "triangle", 0.09); tone(587, 0.06, 0.14, "triangle", 0.08); },
  guard() { tone(262, 0, 0.2, "sine", 0.1); tone(392, 0.04, 0.22, "sine", 0.07); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, i * 0.07, 0.22, "sine", 0.07)); },
  hit(big = false) {
    tone(big ? 140 : 190, 0, 0.22, "sawtooth", big ? 0.16 : 0.1, 60);
    tone(880, 0, 0.08, "square", 0.03, 440);
  },
  hurt() { tone(220, 0, 0.25, "sawtooth", 0.1, 110); },
  denied() { tone(196, 0, 0.14, "square", 0.05); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.11, 0.4, "triangle", 0.1)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.42, "triangle", 0.09)); },
};
