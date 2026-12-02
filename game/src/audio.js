// All sound is synthesised with WebAudio — no audio files, no network.
// The context is created on the first user gesture (start / click), which
// is the only moment a browser allows audio to begin.
export const audio = {
  ctx: null,
  muted: false,

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  },

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  },

  // A short oscillator blip with a pitch slide and a fast decay.
  blip(from, to, seconds, kind, gain) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = kind;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + seconds);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  },

  // Filtered noise for explosions: a buffer of static through a low-pass.
  noise(seconds, gain, cutoff) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    src.connect(filter).connect(amp).connect(this.ctx.destination);
    src.start(t);
  },

  shoot() {
    this.blip(880, 320, 0.07, 'square', 0.045);
  },
  boom(big) {
    this.noise(big ? 0.35 : 0.18, big ? 0.22 : 0.13, big ? 900 : 1600);
    this.blip(160, 40, 0.22, 'sawtooth', 0.1);
  },
  star() {
    this.blip(660, 1320, 0.12, 'sine', 0.09);
  },
  graze() {
    this.blip(1400, 1900, 0.05, 'sine', 0.05);
  },
  dash() {
    this.noise(0.12, 0.08, 3200);
  },
  over() {
    this.blip(392, 392, 0.18, 'triangle', 0.12);
    setTimeout(() => this.blip(311, 311, 0.18, 'triangle', 0.12), 170);
    setTimeout(() => this.blip(233, 110, 0.5, 'triangle', 0.12), 340);
  },
};
