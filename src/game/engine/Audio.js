// Zero-dependency Web Audio Cosmic Synthesizer & Spatial Game SFX:
// Generates warm sci-fi ambient space drone, Jetpack plasma thruster hum, magnetic footsteps,
// hologram console bleeps, Hard-Light Bridge ignition chords, Codex chime, and Mission Victory fanfare.

export class CosmicAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.jetGain = null;
    this.ambGain = null;
    this.stepTimer = 0;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx && typeof AudioContext !== 'undefined') {
      this.ctx = new AudioContext();
      this.startAmbient();
      this.startJetLoop();
    }
    if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.ctx) {
      const t = this.ctx.currentTime;
      if (this.ambGain) this.ambGain.gain.setTargetAtTime(this.muted ? 0 : 0.045, t, 0.15);
      if (this.jetGain && this.muted) this.jetGain.gain.setTargetAtTime(0, t, 0.05);
    }
  }

  startAmbient() {
    const ctx = this.ctx;
    if (!ctx) return;
    this.ambGain = ctx.createGain();
    this.ambGain.gain.value = this.muted ? 0 : 0.042;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    this.ambGain.connect(ctx.destination);
    filter.connect(this.ambGain);

    for (const freq of [55, 82.41, 110.5]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.connect(filter);
      osc.start();
    }
  }

  startJetLoop() {
    const ctx = this.ctx;
    if (!ctx) return;
    // Filtered pink-ish noise buffer for Jetpack plasma thruster
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.06 * white) / 1.06;
      data[i] = last * 2.4;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 260;
    filter.Q.value = 1.2;

    this.jetGain = ctx.createGain();
    this.jetGain.gain.value = 0;
    src.connect(filter);
    filter.connect(this.jetGain);
    this.jetGain.connect(ctx.destination);
    src.start();
  }

  updateFrame(dt, player) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const jetWant = player.jetpacking ? 0.14 : 0;
    if (this.jetGain) this.jetGain.gain.setTargetAtTime(jetWant, t, 0.06);

    const speed = Math.hypot(player.vx, player.vz);
    if (player.grounded && speed > 1.8) {
      this.stepTimer -= dt * (1 + speed * 0.24);
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.85;
        this.tone(150 + Math.random() * 28, 0.045, 'triangle', 0.035);
      }
    }
    if (player.justLanded > 0.75) {
      this.tone(95, 0.11, 'sine', 0.09);
    }
  }

  tone(freq, dur = 0.12, type = 'sine', vol = 0.08, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  playClick() { this.tone(520, 0.06, 'sine', 0.06); }
  playJump() { this.tone(240, 0.12, 'sine', 0.07); this.tone(360, 0.14, 'triangle', 0.05, 0.04); }
  playError() { this.tone(190, 0.14, 'sawtooth', 0.06); this.tone(145, 0.18, 'sawtooth', 0.06, 0.1); }
  playArtifact() {
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => this.tone(f, 0.24, 'sine', 0.075, i * 0.065));
  }
  playBridgeIgnite() {
    [261.63, 329.63, 392.0, 523.25, 659.25].forEach((f, i) => this.tone(f, 0.38, 'triangle', 0.085, i * 0.075));
  }
  playVictory() {
    [392.0, 493.88, 587.33, 783.99, 987.77].forEach((f, i) => this.tone(f, 0.52, 'triangle', 0.095, i * 0.10));
  }
}
