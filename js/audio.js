const PENTATONIC = [146.83, 174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0];

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.sfxVolume = 0.45;
    this.bgmVolume = 0.22;
    this.sfxOn = true;
    this.bgmOn = true;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.master = null;
    this.captureDest = null;
    this.captureConnected = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (!this.master) {
      this.master = this.ctx.createGain();
      this.master.gain.value = 1;
      this.master.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  // 供录像使用：把主混音接入 MediaStream（不影响扬声器输出）
  captureStream() {
    const ctx = this.ensure();
    if (!ctx || !ctx.createMediaStreamDestination || !this.master) return null;
    if (!this.captureDest) this.captureDest = ctx.createMediaStreamDestination();
    if (!this.captureConnected) {
      try {
        this.master.connect(this.captureDest);
        this.captureConnected = true;
      } catch (error) {
        return null;
      }
    }
    return this.captureDest.stream;
  }

  tone(freq, duration = 0.12, type = 'sine', volume = 0.2, delay = 0) {
    if (!this.sfxOn) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume * this.sfxVolume), t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  glide(freqA, freqB, duration = 0.18, type = 'triangle', volume = 0.2) {
    if (!this.sfxOn) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), t0 + duration);
    gain.gain.setValueAtTime(volume * this.sfxVolume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  noise(duration = 0.16, volume = 0.25, filterFreq = 900) {
    if (!this.sfxOn) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = volume * this.sfxVolume;
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
  }

  click() {
    this.tone(720, 0.05, 'square', 0.08);
  }

  confirm() {
    this.tone(523.25, 0.08, 'triangle', 0.12);
    this.tone(783.99, 0.12, 'triangle', 0.1, 0.07);
  }

  hit() {
    this.noise(0.14, 0.35, 700);
    this.tone(110, 0.12, 'sawtooth', 0.12);
  }

  crit() {
    this.noise(0.22, 0.4, 1200);
    this.tone(196, 0.18, 'square', 0.14);
    this.tone(98, 0.24, 'sawtooth', 0.1, 0.03);
  }

  heal() {
    this.tone(523.25, 0.16, 'sine', 0.12);
    this.tone(659.25, 0.2, 'sine', 0.1, 0.09);
    this.tone(783.99, 0.24, 'sine', 0.08, 0.18);
  }

  pickup() {
    this.tone(880, 0.08, 'triangle', 0.1);
    this.tone(1174.66, 0.12, 'triangle', 0.08, 0.06);
  }

  levelup() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
      this.tone(freq, 0.24, 'triangle', 0.11, index * 0.11);
    });
  }

  error() {
    this.glide(220, 110, 0.22, 'sawtooth', 0.12);
  }

  page() {
    this.noise(0.08, 0.12, 1800);
  }

  whoosh() {
    this.noise(0.35, 0.2, 600);
    this.glide(300, 90, 0.35, 'sine', 0.08);
  }

  startBgm() {
    if (!this.bgmOn) return;
    this.ensure();
    if (this.bgmTimer) return;
    const tick = () => {
      if (!this.bgmOn) return;
      const ctx = this.ensure();
      if (!ctx) return;
      const step = this.bgmStep;
      this.bgmStep += 1;
      const note = PENTATONIC[(step * 3 + Math.floor(step / 4)) % PENTATONIC.length];
      this.drone(note);
      if (step % 4 === 0) this.pluck(note * 2, 0.55);
      if (step % 8 === 3) this.pluck(PENTATONIC[(step + 2) % PENTATONIC.length] * 2, 0.4);
      this.bgmTimer = setTimeout(tick, 1750);
    };
    this.bgmTimer = setTimeout(tick, 600);
  }

  drone(freq) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = 'sine';
    osc.frequency.value = freq / 2;
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.05 * this.bgmVolume, t0 + 0.8);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.2);
    osc.connect(filter).connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + 2.3);
  }

  pluck(freq, duration = 0.5) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.09 * this.bgmVolume, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  stopBgm() {
    this.bgmOn = false;
    if (this.bgmTimer) clearTimeout(this.bgmTimer);
    this.bgmTimer = null;
  }

  setBgm(on) {
    this.bgmOn = on;
    if (on) this.startBgm();
    else {
      if (this.bgmTimer) clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  setSfx(on) {
    this.sfxOn = on;
  }
}
