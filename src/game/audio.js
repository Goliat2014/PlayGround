// Procedural Web Audio: ocean ambience, generative sea-shanty score and synthesized SFX.
// Everything is generated at runtime, so there are no audio assets to load or fail.

const NOTE = (semi) => 220 * Math.pow(2, semi / 12);

export class SoundSystem {
  constructor(settings = {}) {
    this.settings = { music: 0.45, sfx: 0.6, muted: false, ...settings };
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.ambGain = null;
    this.rainGain = null;
    this.started = false;
    this.musicTimer = null;
    this.nextBar = 0;
    this.barIndex = 0;
    this.rainTarget = 0;
    this._lastPlay = {};
  }

  ensure() {
    if (this.ctx) return this.ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.connect(this.master);
      this.ambGain = this.ctx.createGain();
      this.ambGain.connect(this.master);
      this._buildAmbience();
      this._applyGains();
      this.started = true;
      this._startMusicLoop();
    } catch (e) { console.warn('Audio unavailable', e); this.ctx = null; }
    return this.ctx;
  }

  resume() {
    this.ensure();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  _applyGains() {
    if (!this.ctx) return;
    const s = this.settings;
    const m = s.muted ? 0 : 1;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(m, t, 0.08);
    this.musicGain.gain.setTargetAtTime((s.music ?? 0.45) * 0.42, t, 0.1);
    this.sfxGain.gain.setTargetAtTime((s.sfx ?? 0.6) * 0.85, t, 0.06);
    this.ambGain.gain.setTargetAtTime((s.sfx ?? 0.6) * 0.55, t, 0.1);
  }

  setSettings(settings) { this.settings = { ...this.settings, ...settings }; this._applyGains(); }

  _noiseBuffer(seconds = 3, brown = false) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * white) / 1.02; data[i] = last * 3.2; }
      else data[i] = white;
    }
    return buf;
  }

  _buildAmbience() {
    const ctx = this.ctx;
    // Ocean surf: looping brown noise through a slowly breathing low-pass filter.
    const surf = ctx.createBufferSource();
    surf.buffer = this._noiseBuffer(4, true); surf.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 620; lp.Q.value = 0.4;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 280;
    lfo.connect(lfoGain); lfoGain.connect(lp.frequency);
    const surfGain = ctx.createGain(); surfGain.gain.value = 0.55;
    surf.connect(lp); lp.connect(surfGain); surfGain.connect(this.ambGain);
    surf.start(); lfo.start();
    // Deeper swell layer
    const swell = ctx.createBufferSource(); swell.buffer = this._noiseBuffer(6, true); swell.loop = true;
    const lp2 = ctx.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 190;
    const sg2 = ctx.createGain(); sg2.gain.value = 0.8;
    swell.connect(lp2); lp2.connect(sg2); sg2.connect(this.ambGain); swell.start();
    // Rain layer (gain driven by weather)
    const rain = ctx.createBufferSource(); rain.buffer = this._noiseBuffer(3, false); rain.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.35;
    this.rainGain = ctx.createGain(); this.rainGain.gain.value = 0;
    rain.connect(bp); bp.connect(this.rainGain); this.rainGain.connect(this.ambGain);
    rain.start();
  }

  setWeather({ rain = 0, storm = 0 } = {}) {
    this.rainTarget = Math.min(1, rain + storm * 0.2);
  }

  setMood({ night = 0 } = {}) {
    // Slightly quieter score at night is handled by music scheduling (fewer notes).
    this._night = night;
  }

  _tone(freq, start, dur, type = 'sine', gain = 0.12, dest = null, attack = 0.01, glideTo = null) {
    const ctx = this.ctx; if (!ctx) return;
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, start);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, glideTo), start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gain, start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(dest || this.musicGain);
    o.start(start); o.stop(start + dur + 0.05);
  }

  _noiseBurst(start, dur, freq = 1200, gain = 0.2, q = 0.8, dest = null, type = 'bandpass') {
    const ctx = this.ctx; if (!ctx) return;
    const src = ctx.createBufferSource(); src.buffer = this._noiseBuffer(Math.max(0.2, dur + 0.05), false);
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, start); f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, start); g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(f); f.connect(g); g.connect(dest || this.sfxGain);
    src.start(start); src.stop(start + dur + 0.05);
  }

  // -------------------------------------------------------------------------
  // Generative music: slow D-minor / dorian sea motif, bass drone, plucked lead.
  // -------------------------------------------------------------------------
  _startMusicLoop() {
    if (this.musicTimer) return;
    this.nextBar = this.ctx.currentTime + 1.2;
    this.musicTimer = setInterval(() => this._scheduleMusic(), 260);
  }

  _scheduleMusic() {
    const ctx = this.ctx; if (!ctx || ctx.state !== 'running') return;
    const barLen = 4.4;
    const chords = [
      [-12, 0, 3, 7], [-17, -5, 0, 3], [-19, -7, -4, 0], [-14, -2, 2, 5],
      [-12, 0, 3, 8], [-22, -10, -7, -3], [-17, -5, 0, 4], [-12, 0, 3, 7]
    ];
    const melody = [
      [0, 7, null, 3, 5, null, 3, 0], [0, 3, 5, 7, 10, 7, 5, 3], [-4, 0, 3, 5, 3, null, 0, -2],
      [-5, 0, 2, 5, 7, 5, 3, 0], [0, 3, 7, 10, 12, 10, 7, 5], [-7, -3, 0, 2, 3, 2, 0, -3], [-5, -1, 3, 5, 7, 5, 3, -1], [0, 3, 7, 3, 5, 7, 8, 3]
    ];
    let guard = 0;
    while (this.nextBar < ctx.currentTime + 0.9 && guard++ < 4) {
      const t0 = this.nextBar;
      const chord = chords[this.barIndex % chords.length];
      const mel = melody[this.barIndex % melody.length];
      // Warm pad
      for (const semi of chord) {
        this._tone(NOTE(semi), t0, barLen * 0.98, 'triangle', 0.045, this.musicGain, 0.5);
        this._tone(NOTE(semi) * 1.004, t0 + 0.12, barLen * 0.9, 'sine', 0.032, this.musicGain, 0.6);
      }
      // Bass pulse
      this._tone(NOTE(chord[0] - 12), t0, 1.6, 'sine', 0.11, this.musicGain, 0.03);
      this._tone(NOTE(chord[0] - 12), t0 + 2.2, 1.5, 'sine', 0.075, this.musicGain, 0.04);
      // Plucked melody (fewer notes deep at night)
      const night = this._night || 0;
      for (let i = 0; i < mel.length; i++) {
        const semi = mel[i]; if (semi === null || semi === undefined) continue;
        if (night > 0.6 && i % 2 === 1) continue;
        const tn = t0 + i * (barLen / mel.length);
        this._tone(NOTE(semi + 12), tn, 0.85, 'triangle', 0.055, this.musicGain, 0.012);
        this._tone(NOTE(semi + 12) * 2, tn, 0.35, 'sine', 0.018, this.musicGain, 0.008);
      }
      // Distant drum on the first beat
      if (this.barIndex % 2 === 0) {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.frequency.setValueAtTime(92, t0); o.frequency.exponentialRampToValueAtTime(42, t0 + 0.32);
        g.gain.setValueAtTime(0.16, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.36);
        o.connect(g); g.connect(this.musicGain); o.start(t0); o.stop(t0 + 0.4);
      }
      this.nextBar += barLen;
      this.barIndex++;
    }
  }

  // -------------------------------------------------------------------------
  // SFX
  // -------------------------------------------------------------------------
  play(name) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    // throttle identical sounds a little
    if (this._lastPlay[name] && now - this._lastPlay[name] < 0.04) return;
    this._lastPlay[name] = now;
    const S = this.sfxGain;
    switch (name) {
      case 'click': this._tone(720, now, 0.07, 'triangle', 0.09, S); this._tone(1080, now + 0.03, 0.06, 'sine', 0.05, S); break;
      case 'hover': this._tone(520, now, 0.04, 'sine', 0.035, S); break;
      case 'open': this._tone(440, now, 0.12, 'triangle', 0.08, S, 0.01, 660); break;
      case 'close': this._tone(520, now, 0.1, 'triangle', 0.07, S, 0.01, 330); break;
      case 'error': this._tone(190, now, 0.16, 'square', 0.06, S, 0.01, 140); this._tone(150, now + 0.1, 0.18, 'square', 0.05, S, 0.01); break;
      case 'attack': this._noiseBurst(now, 0.16, 900, 0.16, 1.2, S); this._tone(240, now, 0.12, 'sawtooth', 0.035, S, 0.005, 130); break;
      case 'hit': this._noiseBurst(now, 0.1, 480, 0.28, 0.8, S); this._tone(120, now, 0.14, 'sine', 0.16, S, 0.004, 55); break;
      case 'hurt': this._tone(220, now, 0.2, 'sawtooth', 0.09, S, 0.005, 90); this._noiseBurst(now, 0.15, 500, 0.18, 0.7, S); break;
      case 'chop': this._noiseBurst(now, 0.1, 700, 0.3, 1.5, S); this._tone(180, now, 0.09, 'triangle', 0.12, S, 0.004, 90); break;
      case 'mine': this._noiseBurst(now, 0.07, 2400, 0.22, 2.0, S); this._tone(1400, now, 0.05, 'square', 0.03, S, 0.002, 800); break;
      case 'pickup': this._tone(660, now, 0.09, 'triangle', 0.1, S); this._tone(990, now + 0.06, 0.12, 'triangle', 0.08, S); break;
      case 'coin': this._tone(1320, now, 0.08, 'square', 0.045, S); this._tone(1760, now + 0.055, 0.14, 'square', 0.04, S); break;
      case 'eat': this._noiseBurst(now, 0.1, 600, 0.14, 0.6, S); this._tone(330, now + 0.05, 0.14, 'sine', 0.07, S, 0.01, 440); break;
      case 'drink': this._tone(420, now, 0.16, 'sine', 0.08, S, 0.02, 760); this._noiseBurst(now + 0.04, 0.12, 900, 0.07, 0.5, S); break;
      case 'craft': for (let i = 0; i < 3; i++) { this._noiseBurst(now + i * 0.14, 0.08, 1800, 0.2, 2.0, S); this._tone(960 + i * 120, now + i * 0.14 + 0.03, 0.2, 'triangle', 0.07, S); } break;
      case 'quest': [0, 4, 7, 12].forEach((s, i) => this._tone(NOTE(12 + s), now + i * 0.11, 0.5, 'triangle', 0.12, S, 0.01)); break;
      case 'levelup': [0, 4, 7, 12, 16, 19].forEach((s, i) => { this._tone(NOTE(12 + s), now + i * 0.09, 0.65, 'triangle', 0.11, S, 0.01); this._tone(NOTE(24 + s), now + i * 0.09, 0.4, 'sine', 0.04, S, 0.01); }); break;
      case 'cannon': this._noiseBurst(now, 0.45, 160, 0.55, 0.5, S, 'lowpass'); this._tone(90, now, 0.5, 'sine', 0.32, S, 0.004, 36); break;
      case 'splash': this._noiseBurst(now, 0.32, 900, 0.2, 0.5, S, 'lowpass'); break;
      case 'sail': this._noiseBurst(now, 0.5, 420, 0.12, 0.4, S, 'lowpass'); break;
      case 'chest': this._tone(160, now, 0.28, 'sawtooth', 0.07, S, 0.02, 220); this._noiseBurst(now + 0.1, 0.2, 800, 0.12, 0.8, S); setTimeout(() => this.play('coin'), 180); break;
      case 'fish': this._tone(520, now, 0.12, 'sine', 0.08, S, 0.02, 900); this._noiseBurst(now + 0.08, 0.22, 1000, 0.14, 0.5, S); break;
      case 'jump': this._tone(300, now, 0.14, 'sine', 0.07, S, 0.01, 560); break;
      case 'duel': this._tone(180, now, 0.4, 'sawtooth', 0.09, S, 0.01, 320); this._tone(320, now + 0.25, 0.4, 'sawtooth', 0.08, S, 0.01, 180); break;
      default: this._tone(600, now, 0.06, 'sine', 0.05, S);
    }
  }

  update(dt) {
    if (!this.ctx || !this.rainGain) return;
    const t = this.ctx.currentTime;
    const cur = this.rainGain.gain.value;
    this.rainGain.gain.setTargetAtTime(this.rainTarget, t, 0.8);
  }

  suspend() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }
  resumeCtx() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); }
}
