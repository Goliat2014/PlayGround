// Tiny WebAudio synthesizer — no audio assets needed, all effects generated live.
export class SoundEngine {
  constructor() {
    this.ctx = null; this.master = null; this.ambientNodes = [];
    this.enabled = true;
  }

  init() {
    if (this.ctx) { this.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.55 : 0;
      this.master.connect(this.ctx.destination);
      this._startAmbient();
    } catch { this.ctx = null; }
  }

  resume() { try { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); } catch {} }

  setEnabled(on) {
    this.enabled = !!on;
    if (this.master + this.ctx) {
      try { this.master.gain.setTargetAtTime(on ? 0.55 : 0, this.ctx.currentTime, 0.05); } catch {}
    }
  }

  _noiseBuffer(seconds = 2) {
    const ctx = this.ctx; const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  _startAmbient() {
    const ctx = this.ctx;
    try {
      const src = ctx.createBufferSource(); src.buffer = this._noiseBuffer(4); src.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 0.4;
      const g = ctx.createGain(); g.gain.value = 0.085;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
      const lfoG = ctx.createGain(); lfoG.gain.value = 0.04;
      lfo.connect(lfoG); lfoG.connect(g.gain);
      const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.07;
      const lfo2G = ctx.createGain(); lfo2G.gain.value = 140;
      lfo2.connect(lfo2G); lfo2G.connect(lp.frequency);
      src.connect(lp); lp.connect(g); g.connect(this.master);
      src.start(); lfo.start(); lfo2.start();
      this.ambientNodes.push(src, lfo, lfo2);

      const hiss = ctx.createBufferSource(); hiss.buffer = this._noiseBuffer(3); hiss.loop = true;
      const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 1700; hp.Q.value = 0.6;
      const hg = ctx.createGain(); hg.gain.value = 0.012;
      const lfo3 = ctx.createOscillator(); lfo3.frequency.value = 0.17;
      const lfo3G = ctx.createGain(); lfo3G.gain.value = 0.01;
      lfo3.connect(lfo3G); lfo3G.connect(hg.gain);
      hiss.connect(hp); hp.connect(hg); hg.connect(this.master);
      hiss.start(); lfo3.start();
      this.ambientNodes.push(hiss, lfo3);
    } catch {}
  }

  _tone(freq, dur, type = 'sine', gain = 0.12, freqEnd = null, delay = 0) {
    const ctx = this.ctx; const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.02, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + dur + 0.02);
  }

  _noise(dur, gain = 0.14, type = 'lowpass', f0 = 1000, f1 = null, delay = 0) {
    const ctx = this.ctx; const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource(); src.buffer = this._noiseBuffer(Math.max(0.25, dur + 0.05));
    const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.setValueAtTime(f0, t0);
    if (f1) flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt); flt.connect(g); g.connect(this.master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  sfx(name) {
    if (!this.ctx || !this.enabled) return;
    try {
      switch (name) {
        case 'click': this._tone(660, 0.06, 'triangle', 0.07, 880); break;
        case 'swing': this._noise(0.16, 0.1, 'bandpass', 1200, 300); break;
        case 'hit': this._tone(150, 0.12, 'square', 0.12, 60); this._noise(0.1, 0.12, 'lowpass', 900, 200); break;
        case 'crit': this._tone(260, 0.16, 'sawtooth', 0.12, 80); this._noise(0.14, 0.14, 'bandpass', 1600, 400); break;
        case 'hurt': this._tone(240, 0.2, 'sawtooth', 0.11, 95); break;
        case 'pickup': this._tone(620, 0.08, 'triangle', 0.09, 920); this._tone(930, 0.09, 'triangle', 0.07, 1180, 0.06); break;
        case 'coin': this._tone(980, 0.08, 'square', 0.05, 1250); this._tone(1320, 0.12, 'square', 0.045, 1500, 0.07); break;
        case 'eat': this._noise(0.12, 0.08, 'lowpass', 600, 250); this._tone(320, 0.08, 'sine', 0.06, 240, 0.1); break;
        case 'open': this._tone(330, 0.1, 'triangle', 0.08, 440); break;
        case 'chest': [440, 554, 659, 880].forEach((f, i) => this._tone(f, 0.22, 'triangle', 0.09, null, i * 0.07)); break;
        case 'quest': [523, 659, 784, 1046].forEach((f, i) => this._tone(f, 0.3, 'triangle', 0.1, null, i * 0.1)); break;
        case 'levelup': [392, 523, 659, 784, 1046].forEach((f, i) => this._tone(f, 0.3, 'sine', 0.11, null, i * 0.08)); break;
        case 'cannon': this._noise(0.55, 0.24, 'lowpass', 700, 80); this._tone(80, 0.45, 'sine', 0.2, 36); break;
        case 'splash': this._noise(0.4, 0.12, 'bandpass', 1800, 500); break;
        case 'craft': this._tone(880, 0.07, 'square', 0.05); this._tone(1240, 0.12, 'triangle', 0.08, 1560, 0.08); break;
        case 'fish': this._tone(520, 0.1, 'triangle', 0.08, 760); this._tone(780, 0.14, 'triangle', 0.07, 1040, 0.1); break;
        case 'error': this._tone(170, 0.14, 'sawtooth', 0.07, 120); break;
        case 'dig': this._noise(0.18, 0.12, 'lowpass', 500, 180); break;
        case 'boss': this._tone(90, 0.7, 'sawtooth', 0.12, 48); this._noise(0.7, 0.08, 'lowpass', 300, 90); break;
        case 'board': this._noise(0.2, 0.08, 'lowpass', 500, 200); this._tone(300, 0.14, 'triangle', 0.06, 420, 0.05); break;
        default: this._tone(600, 0.06, 'sine', 0.06); break;
      }
    } catch {}
  }
}
