// Layered procedural audio with WebAudio: a filtered-noise crowd bed that swells on attacks
// and goals, kick thumps, net ripple, whistle blasts — no audio files needed.
export function createAudio() { return { ctx: null, enabled: false, crowdGain: null, crowdFilter: null, crowdLevel: 0.22 }; }
export function unlockAudio(audio) {
  if (audio.ctx) { audio.ctx.resume(); return; }
  try {
    audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    audio.enabled = true;
    startCrowdBed(audio);
  } catch { audio.enabled = false; }
}
function noiseBuffer(ctx, seconds = 2) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.04 * white) / 1.04; data[i] = last * 3.2; }
  return buf;
}
export function startCrowdBed(audio) {
  if (!audio.enabled || audio.crowdGain) return;
  const ctx = audio.ctx;
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx, 3); src.loop = true;
  audio.crowdFilter = ctx.createBiquadFilter(); audio.crowdFilter.type = 'bandpass';
  audio.crowdFilter.frequency.value = 480; audio.crowdFilter.Q.value = 0.55;
  const hiss = ctx.createBiquadFilter(); hiss.type = 'highpass'; hiss.frequency.value = 2400;
  audio.crowdGain = ctx.createGain(); audio.crowdGain.gain.value = 0.045;
  const hissGain = ctx.createGain(); hissGain.gain.value = 0.006;
  src.connect(audio.crowdFilter).connect(audio.crowdGain).connect(ctx.destination);
  src.connect(hiss).connect(hissGain).connect(ctx.destination);
  src.start();
}
// level 0..1: quiet murmur at rest, rising roar as an attack builds, full surge on a goal.
export function setCrowdLevel(audio, level) {
  if (!audio.enabled || !audio.crowdGain) return;
  const t = audio.ctx.currentTime, lv = Math.max(0, Math.min(1, level));
  audio.crowdLevel = lv;
  audio.crowdGain.gain.setTargetAtTime(0.035 + lv * 0.19, t, 0.35);
  audio.crowdFilter.frequency.setTargetAtTime(420 + lv * 560, t, 0.4);
}
function thump(audio, baseFreq, dur, gain) {
  if (!audio.enabled) return;
  const ctx = audio.ctx, t = ctx.currentTime;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(baseFreq, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(38, baseFreq * 0.38), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ctx.destination); osc.start(t); osc.stop(t + dur);
  const click = ctx.createBufferSource(); click.buffer = noiseBuffer(ctx, 0.08);
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
  const cg = ctx.createGain(); cg.gain.setValueAtTime(gain * 0.5, t); cg.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
  click.connect(hp).connect(cg).connect(ctx.destination); click.start(t); click.stop(t + 0.08);
}
export function playKick(audio, power = 0.5) { thump(audio, 150 + power * 90, 0.16, 0.22); setCrowdLevel(audio, Math.min(1, audio.crowdLevel + 0.25)); }
export function playPass(audio) { thump(audio, 120, 0.09, 0.1); }
export function playNet(audio) {
  if (!audio.enabled) return;
  const ctx = audio.ctx, t = ctx.currentTime;
  // Net ripple: three decaying band-passed noise flutters, like mesh snapping taut then settling.
  for (let i = 0; i < 3; i++) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx, 0.3);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700 - i * 250; bp.Q.value = 2.2;
    const g = ctx.createGain(); const at = t + i * 0.09;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.16 / (i + 1), at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.24);
    src.connect(bp).connect(g).connect(ctx.destination); src.start(at); src.stop(at + 0.3);
  }
}
export function playWhistle(audio) {
  if (!audio.enabled) return;
  const ctx = audio.ctx;
  for (const [at, dur] of [[0, 0.16], [0.22, 0.24]]) {
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator(); osc.type = 'square'; osc.frequency.value = 2320;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 31;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 130;
    lfo.connect(lfoGain).connect(osc.frequency);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2300; bp.Q.value = 4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.02);
    g.gain.setValueAtTime(0.05, t + dur - 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(bp).connect(g).connect(ctx.destination);
    osc.start(t); lfo.start(t); osc.stop(t + dur); lfo.stop(t + dur);
  }
}
export function playGoalCrowd(audio) {
  setCrowdLevel(audio, 1);
  playNet(audio);
  if (!audio.enabled) return;
  const ctx = audio.ctx, t = ctx.currentTime;
  // Roar crest: a broad noise swell over the bed, peaking then settling back to a happy murmur.
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx, 2.4);
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8;
  bp.frequency.setValueAtTime(600, t); bp.frequency.exponentialRampToValueAtTime(1100, t + 0.5);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.35);
  g.gain.exponentialRampToValueAtTime(0.001, t + 2.3);
  src.connect(bp).connect(g).connect(ctx.destination); src.start(t); src.stop(t + 2.4);
  setTimeout(() => setCrowdLevel(audio, 0.45), 2600);
}
