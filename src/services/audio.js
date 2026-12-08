/**
 * Studio-Grade Warm Organic Web Audio Engine
 * - Soft lowpass-warmed acoustics (marimba/kalimba taps, silky pink-noise water pour, hollow cork pop, harp chimes)
 * - Gentle spa-like breathing ambient kalimba/Rhodes BGM (zero harsh high-pitch synths, zero ear fatigue!)
 */
class AudioService {
  constructor() {
    this.ctx = null;
    this.masterComp = null;
    this.bgmGain = null;
    this.bgmFilter = null;
    this.sfxGain = null;
    this.sfxFilter = null;
    this.pinkNoiseBuffer = null;

    this.bgmEnabled = true;
    this.bgmVolume = 0.35;
    this.sfxEnabled = true;
    this.sfxVolume = 0.8;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.unlocked = false;
  }

  applySettings(settings) {
    this.bgmEnabled = !!settings.bgmEnabled;
    this.bgmVolume = typeof settings.bgmVolume === 'number' ? settings.bgmVolume : 0.35;
    this.sfxEnabled = !!settings.sfxEnabled;
    this.sfxVolume = typeof settings.sfxVolume === 'number' ? settings.sfxVolume : 0.8;

    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(
        this.bgmEnabled ? this.bgmVolume * 0.17 : 0,
        this.ctx.currentTime,
        0.12
      );
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(
        this.sfxEnabled ? this.sfxVolume * 0.85 : 0,
        this.ctx.currentTime,
        0.05
      );
    }

    if (this.bgmEnabled && this.unlocked && !this.bgmTimer) {
      this.startBgmLoop();
    } else if (!this.bgmEnabled && this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    this.ctx = new AudioCtx();

    // Gentle master dynamics compressor prevents harsh peaks during parallel pours
    this.masterComp = this.ctx.createDynamicsCompressor();
    this.masterComp.threshold.value = -16;
    this.masterComp.knee.value = 18;
    this.masterComp.ratio.value = 4;
    this.masterComp.attack.value = 0.008;
    this.masterComp.release.value = 0.16;
    this.masterComp.connect(this.ctx.destination);

    // Warm low-pass filtered BGM bus
    this.bgmFilter = this.ctx.createBiquadFilter();
    this.bgmFilter.type = 'lowpass';
    this.bgmFilter.frequency.value = 620;
    this.bgmFilter.Q.value = 0.7;

    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.value = this.bgmEnabled ? this.bgmVolume * 0.17 : 0;
    this.bgmFilter.connect(this.bgmGain);
    this.bgmGain.connect(this.masterComp);

    // Smooth, warm SFX bus (rolls off harsh metallic highs above 2.6kHz)
    this.sfxFilter = this.ctx.createBiquadFilter();
    this.sfxFilter.type = 'lowpass';
    this.sfxFilter.frequency.value = 2600;
    this.sfxFilter.Q.value = 0.5;

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.sfxEnabled ? this.sfxVolume * 0.85 : 0;
    this.sfxFilter.connect(this.sfxGain);
    this.sfxGain.connect(this.masterComp);

    this.buildPinkNoiseBuffer();
    return this.ctx;
  }

  buildPinkNoiseBuffer() {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * 1.5);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const out = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }
    this.pinkNoiseBuffer = buf;
  }

  unlockAndStart() {
    this.unlocked = true;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.bgmEnabled && !this.bgmTimer) {
      this.startBgmLoop();
    }
  }

  /**
   * Soft, soothing spa-like ambient kalimba & warm electric-piano loop (Fmaj9 -> Dm9 -> Bbmaj7 -> C6)
   * Gentle breathing space between notes so it feels relaxing and NEVER causes fatigue!
   */
  startBgmLoop() {
    if (this.bgmTimer) clearInterval(this.bgmTimer);

    const bars = [
      { pad: [174.61, 220.0, 261.63, 329.63], arp: [349.23, 440.0, 523.25, 440.0] }, // Fmaj7
      { pad: [146.83, 220.0, 261.63, 329.63], arp: [329.63, 392.0, 440.0, 329.63] }, // Dm9
      { pad: [116.54, 174.61, 220.0, 293.66], arp: [293.66, 349.23, 440.0, 392.0] }, // Bbmaj7
      { pad: [130.81, 196.0, 246.94, 329.63], arp: [329.63, 392.0, 493.88, 392.0] }, // Cmaj7
    ];

    const playBar = () => {
      if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const bar = bars[this.bgmStep % bars.length];
      this.bgmStep++;

      // Warm hushed pad swell
      bar.pad.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime((idx % 2 === 0 ? 1 : -1) * 3, now);

        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.075 / bar.pad.length, now + 1.4);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 5.2);

        osc.connect(g);
        g.connect(this.bgmFilter);
        osc.start(now);
        osc.stop(now + 5.3);
      });

      // Delicate acoustic kalimba plucks spaced organically across the 4.8s bar
      bar.arp.forEach((freq, idx) => {
        if (idx === 3 && this.bgmStep % 2 === 0) return; // natural breathing rest
        const t = now + 0.35 + idx * 1.05;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);

        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.038, t + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);

        osc.connect(g);
        g.connect(this.bgmFilter);
        osc.start(t);
        osc.stop(t + 1.2);
      });
    };

    playBar();
    this.bgmTimer = setInterval(playBar, 4800);
  }

  /**
   * Warm woody-glass marimba tap (pleasant, crisp, zero piercing sine!)
   */
  playSelect() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(460, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.045);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    osc.connect(g);
    g.connect(this.sfxFilter);
    osc.start(now);
    osc.stop(now + 0.085);

    // Subtle soft harmonic click
    const h = ctx.createOscillator();
    const hg = ctx.createGain();
    h.type = 'triangle';
    h.frequency.setValueAtTime(880, now);
    hg.gain.setValueAtTime(0.035, now);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
    h.connect(hg);
    hg.connect(this.sfxFilter);
    h.start(now);
    h.stop(now + 0.045);
  }

  /**
   * Gentle soft glass set-down thud
   */
  playDeselect() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.065);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.10, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(g);
    g.connect(this.sfxFilter);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  /**
   * Realistic silky water pour (warm pink-noise liquid stream + rising pentatonic water droplets)
   */
  playPour(durationMs = 390) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = Math.max(0.22, durationMs / 1000);

    // Smooth pink-noise stream
    if (this.pinkNoiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.pinkNoiseBuffer;
      const offset = Math.random() * 0.6;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.9;
      bp.frequency.setValueAtTime(420, now);
      bp.frequency.exponentialRampToValueAtTime(920, now + dur * 0.88);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.26, now + 0.06);
      g.gain.setValueAtTime(0.24, now + dur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);

      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxFilter);
      src.start(now, offset, dur + 0.02);
    }

    // Soft musical water glug bubbles ascending gently
    const bubbleScale = [330, 370, 415, 466, 523, 587];
    const drops = Math.max(3, Math.min(6, Math.round(dur * 10)));
    for (let d = 0; d < drops; d++) {
      const t = now + 0.03 + (d / drops) * (dur * 0.78);
      const osc = ctx.createOscillator();
      const dg = ctx.createGain();
      osc.type = 'sine';
      const f = bubbleScale[d % bubbleScale.length] + (Math.random() - 0.5) * 18;
      osc.frequency.setValueAtTime(f * 0.84, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.24, t + 0.05);
      dg.gain.setValueAtTime(0.001, t);
      dg.gain.linearRampToValueAtTime(0.065, t + 0.01);
      dg.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(dg);
      dg.connect(this.sfxFilter);
      osc.start(t);
      osc.stop(t + 0.068);
    }
  }

  /**
   * Authentic hollow wood-cork "bloop-pop" sealing the bottle mouth
   */
  playCorkPop() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(490, now + 0.055);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(g);
    g.connect(this.sfxFilter);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  /**
   * Velvety Harp / Celesta chord arpeggio on Bottle Complete
   */
  playTubeComplete(comboLevel = 1) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playCorkPop();

    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5];
    const shift = comboLevel >= 3 ? 1.122 : comboLevel === 2 ? 1.059 : 1;
    const now = ctx.currentTime + 0.045;

    chord.forEach((freq, idx) => {
      const t = now + idx * 0.048;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * shift, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.10, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g);
      g.connect(this.sfxFilter);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  /**
   * Magical Crystal Wind-Chime Unlock Sound (plays when a locked bottle seal shatters!)
   */
  playUnlock() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const shimmer = [587.33, 739.99, 880.0, 1174.66];
    shimmer.forEach((freq, idx) => {
      const t = now + idx * 0.05;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.095, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(g);
      g.connect(this.sfxFilter);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  /**
   * Polite soft double wooden bump (never jarring!)
   */
  playInvalid() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [0, 0.075].forEach((offset, i) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i === 0 ? 210 : 170, t);
      osc.frequency.exponentialRampToValueAtTime(125, t + 0.065);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      osc.connect(g);
      g.connect(this.sfxFilter);
      osc.start(t);
      osc.stop(t + 0.08);
    });
  }

  /**
   * Warm uplifting harp & marimba victory fanfare
   */
  playWin() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
      osc.connect(g);
      g.connect(this.sfxFilter);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  }

  /**
   * Crisp pleasant coin chime
   */
  playCoin() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [783.99, 1046.5].forEach((freq, idx) => {
      const t = now + idx * 0.06;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.10, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(this.sfxFilter);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }
}

export const audio = new AudioService();
