// Synthesised sound: engine, skid, beeps, fanfare. No audio files.
export class SoundBank {
  constructor() { this.ctx = null; this.muted = false; this.engine = null; }
  ensure() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* no audio */ } } if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }
  startEngine() { this.ensure(); if (!this.ctx || this.engine) return; const o = this.ctx.createOscillator(); const f = this.ctx.createBiquadFilter(); const g = this.ctx.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0.0; o.connect(f); f.connect(g); g.connect(this.ctx.destination); o.start(); this.engine = { osc: o, filter: f, gain: g }; }
  setEngine(ratio, racing) { if (!this.engine || this.muted) return; const e = this.engine; e.osc.frequency.value = 70 + ratio * 220; e.filter.frequency.value = 500 + ratio * 1600; e.gain.gain.value = racing ? 0.05 + ratio * 0.05 : 0.0; }
  beep(freq, dur = 0.12, vol = 0.12) { this.ensure(); if (!this.ctx || this.muted) return; const o = this.ctx.createOscillator(); const g = this.ctx.createGain(); o.frequency.value = freq; o.type = 'square'; g.gain.value = vol; o.connect(g); g.connect(this.ctx.destination); o.start(); o.stop(this.ctx.currentTime + dur); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.beep(f, 0.22, 0.14), i * 130)); }
  toggle() { this.muted = !this.muted; if (this.engine) this.engine.gain.gain.value = 0; return this.muted; }
}
