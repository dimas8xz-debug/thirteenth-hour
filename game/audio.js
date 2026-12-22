// THIRTEENTH HOUR — all sound is synthesized WebAudio. No audio files.
// Each theme has a root note; the ambience literally rewinds (pitch falls,
// filter closes) as the clock winds back from 13 to 10.
let ctx = null, master = null, amb = null, muted = false;
try { muted = localStorage.getItem('th13-muted') === '1'; } catch (e) {}

export function isMuted() { return muted; }
export function setMuted(m) { muted = m; try { localStorage.setItem('th13-muted', m ? '1' : '0'); } catch (e) {} if (master) master.gain.value = m ? 0 : 0.9; }

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ctx.destination);
    return true;
  } catch (e) { return false; }
}
function tone(freq, dur, type = 'sine', vol = 0.16, when = 0, slideTo = null) {
  if (!ensure()) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol = 0.1, freq = 900, when = 0) {
  if (!ensure()) return;
  const t = ctx.currentTime + when;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}

export const sfx = {
  click() { tone(660, 0.07, 'triangle', 0.08); },
  examine() { noise(0.16, 0.05, 1400); tone(440, 0.12, 'sine', 0.05); },
  pickup() { tone(880, 0.14, 'triangle', 0.14); tone(1320, 0.2, 'triangle', 0.12, 0.07); },
  denied() { tone(180, 0.18, 'square', 0.06); tone(150, 0.22, 'square', 0.06, 0.1); },
  keypad(d) { tone(700 + d * 45, 0.09, 'sine', 0.12); },
  dial(i) { tone(392 * Math.pow(1.122, i), 0.35, 'triangle', 0.15); noise(0.08, 0.04, 2400); },
  unlock() { noise(0.1, 0.12, 2000); tone(523, 0.2, 'triangle', 0.14, 0.05); tone(784, 0.32, 'triangle', 0.14, 0.16); },
  // The signature sound: time itself winding backwards.
  rewind() {
    if (!ensure()) return;
    for (let i = 0; i < 12; i++) tone(1560 - i * 95, 0.16, 'triangle', 0.07, i * 0.055);
    tone(880, 1.1, 'sine', 0.1, 0, 220);
    noise(0.9, 0.05, 600);
    tone(196, 1.4, 'sine', 0.16, 0.65); // the great clock strikes the earlier hour
    tone(196, 1.4, 'sine', 0.1, 0.72);
  },
  escape() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.5, 'triangle', 0.15, i * 0.13)); noise(0.6, 0.04, 3000, 0.2); },
  hint() { tone(1046, 0.25, 'sine', 0.1); tone(1568, 0.35, 'sine', 0.08, 0.12); },
};

export function startAmbience(rootNote, hour) {
  if (!ensure()) return;
  stopAmbience();
  const g = ctx.createGain(); g.gain.value = 0.035;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500 + (hour - 10) * 220;
  const o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = rootNote * Math.pow(0.943, 13 - hour);
  const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = o1.frequency.value * 1.5;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoG = ctx.createGain(); lfoG.gain.value = 0.015;
  lfo.connect(lfoG); lfoG.connect(g.gain);
  o1.connect(f); o2.connect(f); f.connect(g); g.connect(master);
  o1.start(); o2.start(); lfo.start();
  amb = { o1, o2, lfo, g };
}
export function stopAmbience() {
  if (!amb) return;
  try { amb.g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4); const a = amb; setTimeout(() => { try { a.o1.stop(); a.o2.stop(); a.lfo.stop(); } catch (e) {} }, 500); } catch (e) {}
  amb = null;
}
