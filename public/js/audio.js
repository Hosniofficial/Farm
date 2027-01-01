// محرك أصوات مولّد برمجياً (WebAudio) لكل أداة وحيوان دون ملفات خارجية
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = localStorage.getItem('farm_sound') !== '0';
    this.noiseBuffer = null;
    this.beeOsc = null;
    this.beeGain = null;
    this.rainNode = null;
  }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.enabled ? 0.35 : 0;
    this.master.connect(this.ctx.destination);
    // مخزن ضوضاء للسقي والمطر وأصوات الأكل
    const len = this.ctx.sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  toggle() {
    this.enabled = !this.enabled;
    localStorage.setItem('farm_sound', this.enabled ? '1' : '0');
    if (this.master) this.master.gain.setTargetAtTime(this.enabled ? 0.35 : 0, this.ctx.currentTime, 0.05);
    if (!this.enabled) this.stopAmbient('bee'), this.stopAmbient('rain');
    return this.enabled;
  }

  tone(freq, dur, { type = 'sine', gain = 0.25, slide = 0, delay = 0, vibrato = 0, attack = 0.01 } = {}) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    if (vibrato) {
      const lfo = this.ctx.createOscillator();
      const lg = this.ctx.createGain();
      lfo.frequency.value = 14;
      lg.gain.value = vibrato;
      lfo.connect(lg).connect(osc.frequency);
      lfo.start(t); lfo.stop(t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  noise(dur, { gain = 0.18, freq = 1200, q = 1, type = 'bandpass', delay = 0 } = {}) {
    if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t); src.stop(t + dur + 0.02);
  }

  play(name, mood = 'happy') {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const sad = mood === 'hungry';
    switch (name) {
      case 'click': this.tone(620, 0.06, { type: 'triangle', gain: 0.1 }); break;
      case 'till':
        this.noise(0.16, { freq: 320, gain: 0.28, type: 'lowpass' });
        this.tone(140, 0.14, { type: 'triangle', gain: 0.2, slide: -60 });
        break;
      case 'plant':
        this.tone(420, 0.09, { type: 'sine', gain: 0.2, slide: 180 });
        this.noise(0.09, { freq: 700, gain: 0.1 });
        break;
      case 'water':
        for (let i = 0; i < 5; i++) this.noise(0.1, { freq: 1600 + i * 220, gain: 0.08, delay: i * 0.06 });
        this.tone(900, 0.2, { type: 'sine', gain: 0.06, slide: -350, delay: 0.05 });
        break;
      case 'fertilize':
      case 'cure':
        [660, 830, 990, 1320].forEach((f, i) => this.tone(f, 0.18, { type: 'sine', gain: 0.14, delay: i * 0.055 }));
        break;
      case 'harvest':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.22, { type: 'triangle', gain: 0.2, delay: i * 0.07 }));
        this.noise(0.1, { freq: 900, gain: 0.08 });
        break;
      case 'steal':
        [784, 622, 880].forEach((f, i) => this.tone(f, 0.14, { type: 'square', gain: 0.1, delay: i * 0.08 }));
        break;
      case 'collect':
        [587, 784, 1174].forEach((f, i) => this.tone(f, 0.2, { type: 'sine', gain: 0.18, delay: i * 0.07 }));
        break;
      case 'milk':
        for (let i = 0; i < 4; i++) this.tone(520 + i * 60, 0.07, { type: 'sine', gain: 0.12, slide: -140, delay: i * 0.09 });
        this.tone(880, 0.2, { type: 'triangle', gain: 0.14, delay: 0.35 });
        break;
      case 'shear':
        this.noise(0.25, { freq: 2600, gain: 0.15, q: 2 });
        this.tone(740, 0.18, { type: 'triangle', gain: 0.12, delay: 0.15 });
        break;
      case 'eat':
        for (let i = 0; i < 4; i++) {
          this.noise(0.06, { freq: 800 + i * 110, gain: 0.14, delay: i * 0.13 });
          this.tone(190 + i * 15, 0.06, { type: 'triangle', gain: 0.1, delay: i * 0.13 });
        }
        break;
      case 'build':
        this.tone(220, 0.1, { type: 'square', gain: 0.13, slide: -60 });
        this.noise(0.1, { freq: 500, gain: 0.18, delay: 0.12 });
        this.tone(330, 0.1, { type: 'square', gain: 0.13, delay: 0.24 });
        break;
      case 'coin':
        this.tone(988, 0.09, { type: 'sine', gain: 0.18 });
        this.tone(1319, 0.18, { type: 'sine', gain: 0.16, delay: 0.07 });
        break;
      case 'levelup':
        [523, 659, 784, 1046, 1319, 1568].forEach((f, i) =>
          this.tone(f, 0.3, { type: 'triangle', gain: 0.18, delay: i * 0.09 }));
        break;
      case 'error':
        this.tone(190, 0.16, { type: 'sawtooth', gain: 0.12, slide: -50 });
        break;
      // ===== أصوات الحيوانات =====
      case 'cluck': {
        const base = sad ? 340 : 540;
        for (let i = 0; i < (sad ? 2 : 3); i++)
          this.tone(base + i * 50, 0.08, { type: 'triangle', gain: 0.17, slide: -140, delay: i * 0.12, vibrato: 30 });
        break;
      }
      case 'quack': {
        const base = sad ? 210 : 290;
        for (let i = 0; i < 2; i++) {
          this.tone(base, 0.14, { type: 'sawtooth', gain: 0.12, slide: -80, delay: i * 0.18 });
          this.noise(0.12, { freq: 950, gain: 0.1, q: 3, delay: i * 0.18 });
        }
        break;
      }
      case 'squeak':
        this.tone(sad ? 720 : 1100, 0.15, { type: 'sine', gain: 0.16, slide: sad ? -200 : 350 });
        this.tone(sad ? 650 : 1250, 0.1, { type: 'sine', gain: 0.12, slide: -250, delay: 0.16 });
        break;
      case 'moo':
        this.tone(sad ? 110 : 145, 0.72, { type: 'sawtooth', gain: 0.13, slide: sad ? -25 : 18, vibrato: 6 });
        this.tone(sad ? 220 : 290, 0.65, { type: 'triangle', gain: 0.07, slide: -20, delay: 0.03 });
        break;
      case 'baa':
        this.tone(sad ? 180 : 230, 0.48, { type: 'sawtooth', gain: 0.12, vibrato: 22, slide: -35 });
        this.tone(sad ? 380 : 460, 0.4, { type: 'triangle', gain: 0.05, vibrato: 18, delay: 0.02 });
        break;
      case 'oink':
        for (let i = 0; i < 3; i++)
          this.tone(sad ? 125 : 165, 0.09, { type: 'sawtooth', gain: 0.14, slide: 55, delay: i * 0.11 });
        break;
      case 'bark':
        this.tone(320, 0.09, { type: 'sawtooth', gain: 0.16, slide: -130 });
        this.noise(0.08, { freq: 800, gain: 0.12, delay: 0.02 });
        break;
      case 'bee':
        this.tone(220, 0.35, { type: 'sawtooth', gain: 0.06, vibrato: 45, slide: 30 });
        this.tone(440, 0.35, { type: 'sine', gain: 0.03, delay: 0.05 });
        break;
      case 'bird':
        this.tone(1800, 0.09, { type: 'sine', gain: 0.05, slide: 500 });
        this.tone(2100, 0.08, { type: 'sine', gain: 0.045, slide: -400, delay: 0.11 });
        break;
      case 'cook':
        this.noise(0.5, { freq: 2600, gain: 0.1, q: 0.8 });
        this.tone(440, 0.1, { type: 'triangle', gain: 0.12 });
        this.tone(554, 0.12, { type: 'triangle', gain: 0.12, delay: 0.1 });
        break;
      case 'gift':
        [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.2, { type: 'sine', gain: 0.15, delay: i * 0.06 }));
        break;
      case 'mail':
        this.tone(660, 0.1, { type: 'triangle', gain: 0.13 });
        this.tone(880, 0.16, { type: 'triangle', gain: 0.12, delay: 0.12 });
        break;
      case 'thunder':
        this.noise(1.4, { freq: 180, gain: 0.24, type: 'lowpass' });
        this.tone(65, 1.1, { type: 'sawtooth', gain: 0.09, slide: -25 });
        break;
    }
  }

  ambient(kind, active) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    if (kind === 'bee') {
      if (active && !this.beeOsc) {
        const osc = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lg = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth'; osc.frequency.value = 205;
        lfo.frequency.value = 18; lg.gain.value = 28;
        lfo.connect(lg).connect(osc.frequency);
        filter.type = 'lowpass'; filter.frequency.value = 520;
        g.gain.value = 0.0001;
        g.gain.setTargetAtTime(0.035, this.ctx.currentTime, 0.5);
        osc.connect(filter).connect(g).connect(this.master);
        osc.start(); lfo.start();
        this.beeOsc = [osc, lfo]; this.beeGain = g;
      } else if (!active && this.beeOsc) this.stopAmbient('bee');
    }
    if (kind === 'rain') {
      if (active && !this.rainNode) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer; src.loop = true;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass'; filter.frequency.value = 1800;
        const g = this.ctx.createGain();
        g.gain.value = 0.0001;
        g.gain.setTargetAtTime(0.055, this.ctx.currentTime, 0.8);
        src.connect(filter).connect(g).connect(this.master);
        src.start();
        this.rainNode = [src, g];
      } else if (!active && this.rainNode) this.stopAmbient('rain');
    }
  }

  stopAmbient(kind) {
    if (kind === 'bee' && this.beeOsc) {
      const g = this.beeGain;
      const nodes = this.beeOsc;
      if (g) g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.2);
      setTimeout(() => nodes.forEach(n => { try { n.stop(); } catch {} }), 700);
      this.beeOsc = null; this.beeGain = null;
    }
    if (kind === 'rain' && this.rainNode) {
      const [src, g] = this.rainNode;
      g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.2);
      setTimeout(() => { try { src.stop(); } catch {} }, 700);
      this.rainNode = null;
    }
  }
}
