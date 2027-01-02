import type { ItemTier, RadioPingType, ZombieType } from '../shared/types';

export class SoundManager {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambienceNoiseBuffer: AudioBuffer | null = null;
  private rainSrc: AudioBufferSourceNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private trainSrc: AudioBufferSourceNode | null = null;
  private trainLowFilter: BiquadFilterNode | null = null;
  private trainGain: GainNode | null = null;
  private trainLfo: OscillatorNode | null = null;
  private trainLfoGain: GainNode | null = null;
  private muted = false;

  unlock(): void {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.buildNoiseBuffer();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Ignore audio errors in restricted headless environments
    }
  }

  private buildNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 0.6;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private get ready(): AudioContext | null {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  setMuted(m: boolean): void {
    this.muted = m;
  }

  isMuted(): boolean {
    return this.muted;
  }

  playUiClick(): void {
    const ctx = this.ready;
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.exponentialRampToValueAtTime(280, t + 0.045);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.055);
  }

  playGunshot(twin = false): void {
    const ctx = this.ready;
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(twin ? 1400 : 1200, t);
    filter.Q.setValueAtTime(1.0, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(twin ? 0.14 : 0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.085);

    const punch = ctx.createOscillator();
    const pGain = ctx.createGain();
    punch.type = 'sawtooth';
    punch.frequency.setValueAtTime(180, t);
    punch.frequency.exponentialRampToValueAtTime(48, t + 0.055);
    pGain.gain.setValueAtTime(0.09, t);
    pGain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    punch.connect(pGain).connect(ctx.destination);
    punch.start(t);
    punch.stop(t + 0.065);
  }

  playReload(): void {
    const ctx = this.ready;
    if (!ctx) return;
    const t = ctx.currentTime;
    [0, 0.22].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(i === 0 ? 320 : 540, t + offset);
      osc.frequency.exponentialRampToValueAtTime(i === 0 ? 180 : 420, t + offset + 0.05);
      gain.gain.setValueAtTime(0.05, t + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.06);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + offset);
      osc.stop(t + offset + 0.065);
    });
  }

  playGrenadeLaunch(): void {
    const ctx = this.ready;
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  playExplosion(): void {
    const ctx = this.ready;
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, t);
    filter.frequency.exponentialRampToValueAtTime(85, t + 0.45);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.5);
  }

  playCrateBreak(): void {
    const ctx = this.ready;
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(650, t);
    filter.Q.setValueAtTime(0.8, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.13, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.15);
  }

  playPickup(tier: ItemTier): void {
    const ctx = this.ready;
    if (!ctx) return;
    const t = ctx.currentTime;
    const baseFreq =
      tier === 'gold'
        ? 880
        : tier === 'purple'
          ? 740
          : tier === 'blue'
            ? 620
            : tier === 'green'
              ? 540
              : 460;
    [baseFreq, baseFreq * 1.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tier === 'gold' || tier === 'purple' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.05);
      gain.gain.setValueAtTime(0.09, t + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.05 + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + i * 0.05);
      osc.stop(t + i * 0.05 + 0.19);
    });
  }

  playHeal(): void {
    const ctx = this.ready;
    if (!ctx) return;
    const t = ctx.currentTime;
    [523, 659, 784].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + i * 0.055);
      gain.gain.setValueAtTime(0.08, t + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.055 + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + i * 0.055);
      osc.stop(t + i * 0.055 + 0.22);
    });
  }

  playSyringe(): void {
    const ctx = this.ready;
    if (!ctx) return;
    const t = ctx.currentTime;
    [440, 660, 880, 1175].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.04);
      gain.gain.setValueAtTime(0.075, t + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.04 + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + i * 0.04);
      osc.stop(t + i * 0.04 + 0.19);
    });
  }

  playRiotRicochet(): void {
    const ctx = this.ready;
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1450, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.09);
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  playShriekerScream(): void {
    const ctx = this.ready;
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(720, t);
    osc.frequency.linearRampToValueAtTime(1180, t + 0.16);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.55);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.6);
  }

  playLungeWindup(type: ZombieType): void {
    const ctx = this.ready;
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (type === 'runner') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, t);
      osc.frequency.exponentialRampToValueAtTime(640, t + 0.16);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    } else if (type === 'riot' || type === 'elite') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(115, t);
      osc.frequency.exponentialRampToValueAtTime(68, t + 0.22);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    } else if (type === 'shrieker') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.linearRampToValueAtTime(760, t + 0.28);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.31);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(175, t);
      osc.frequency.exponentialRampToValueAtTime(250, t + 0.14);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    }
  }

  playLungeSwipe(): void {
    const ctx = this.ready;
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1850, t);
    filter.frequency.exponentialRampToValueAtTime(420, t + 0.12);
    filter.Q.setValueAtTime(1.4, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.095, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.14);
  }

  playPlayerHitSlash(): void {
    const ctx = this.ready;
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(950, t);
    filter.frequency.exponentialRampToValueAtTime(240, t + 0.16);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.18);

    const thud = ctx.createOscillator();
    const tGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(135, t);
    thud.frequency.exponentialRampToValueAtTime(38, t + 0.11);
    tGain.gain.setValueAtTime(0.22, t);
    tGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    thud.connect(tGain).connect(ctx.destination);
    thud.start(t);
    thud.stop(t + 0.13);
  }

  playRadioPing(type: RadioPingType): void {
    const ctx = this.ready;
    if (!ctx) return;
    const t = ctx.currentTime;
    const freqs =
      type === 'rally' ? [880, 1175] : type === 'help' ? [980, 740, 980] : [660, 440];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + i * 0.08);
      gain.gain.setValueAtTime(0.085, t + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.09);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + i * 0.08);
      osc.stop(t + i * 0.08 + 0.095);
    });
  }

  playExtractionAlert(): void {
    const ctx = this.ready;
    if (!ctx) return;
    const t = ctx.currentTime;
    [520, 780, 520, 780].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.14);
      gain.gain.setValueAtTime(0.1, t + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.14 + 0.12);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + i * 0.14);
      osc.stop(t + i * 0.14 + 0.13);
    });
  }

  playFultonLaunch(): void {
    const ctx = this.ready;
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(300, t);
    filter.frequency.exponentialRampToValueAtTime(2200, t + 0.55);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.62);

    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.55);
    oGain.gain.setValueAtTime(0.07, t);
    oGain.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
    osc.connect(oGain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.6);
  }

  playAppraisalReveal(tier: ItemTier): void {
    this.playPickup(tier);
  }

  private ensureRainLoop(ctx: AudioContext): boolean {
    if (this.rainSrc && this.rainFilter && this.rainGain) return true;
    if (!this.ambienceNoiseBuffer) return false;
    try {
      const src = ctx.createBufferSource();
      src.buffer = this.ambienceNoiseBuffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2400;
      filter.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
      this.rainSrc = src;
      this.rainFilter = filter;
      this.rainGain = gain;
      return true;
    } catch {
      return false;
    }
  }

  private ensureTrainLoop(ctx: AudioContext): boolean {
    if (this.trainSrc && this.trainLowFilter && this.trainGain) return true;
    if (!this.ambienceNoiseBuffer) return false;
    try {
      const src = ctx.createBufferSource();
      src.buffer = this.ambienceNoiseBuffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 240;
      filter.Q.value = 1.6;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      // Subtle rhythmic wheel-joint "gatan-goton" modulation
      const lfo = ctx.createOscillator();
      lfo.type = 'triangle';
      lfo.frequency.value = 3.8;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0;
      lfo.connect(lfoGain).connect(gain.gain);

      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
      lfo.start();

      this.trainSrc = src;
      this.trainLowFilter = filter;
      this.trainGain = gain;
      this.trainLfo = lfo;
      this.trainLfoGain = lfoGain;
      return true;
    } catch {
      return false;
    }
  }

  updateRainAmbience(sheltered: boolean, paused: boolean): void {
    const ctx = this.ready;
    if (!ctx) {
      if (this.rainGain && this.ctx) {
        this.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      return;
    }
    if (!this.ensureRainLoop(ctx) || !this.rainFilter || !this.rainGain) return;
    const t = ctx.currentTime;
    const outdoorGain = 0.042;
    const targetGain = paused ? 0.008 : sheltered ? outdoorGain * 0.45 : outdoorGain;
    const targetFreq = sheltered ? 620 : 2400;
    this.rainGain.gain.setTargetAtTime(targetGain, t, 0.14);
    this.rainFilter.frequency.setTargetAtTime(targetFreq, t, 0.14);
  }

  updateTrainAmbience(intensity: number, paused: boolean): void {
    const clamped = paused ? 0 : Math.max(0, Math.min(1, intensity));
    const ctx = this.ready;
    if (!ctx) {
      if (this.trainGain && this.ctx) {
        this.trainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      if (this.trainLfoGain && this.ctx) {
        this.trainLfoGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      return;
    }
    if (clamped <= 0.005) {
      if (this.trainGain) {
        this.trainGain.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
      }
      if (this.trainLfoGain) {
        this.trainLfoGain.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
      }
      return;
    }
    if (!this.ensureTrainLoop(ctx) || !this.trainLowFilter || !this.trainGain || !this.trainLfoGain) {
      return;
    }
    const t = ctx.currentTime;
    const baseGain = clamped * 0.21;
    this.trainGain.gain.setTargetAtTime(baseGain, t, 0.08);
    this.trainLfoGain.gain.setTargetAtTime(baseGain * 0.28, t, 0.08);
    this.trainLowFilter.frequency.setTargetAtTime(160 + clamped * 260, t, 0.08);
  }

  stopAmbience(): void {
    const stopNode = (node: AudioScheduledSourceNode | null) => {
      if (!node) return;
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    };
    stopNode(this.rainSrc);
    stopNode(this.trainSrc);
    stopNode(this.trainLfo);
    this.rainFilter?.disconnect();
    this.rainGain?.disconnect();
    this.trainLowFilter?.disconnect();
    this.trainGain?.disconnect();
    this.trainLfoGain?.disconnect();
    this.rainSrc = null;
    this.rainFilter = null;
    this.rainGain = null;
    this.trainSrc = null;
    this.trainLowFilter = null;
    this.trainGain = null;
    this.trainLfo = null;
    this.trainLfoGain = null;
  }
}

export const soundManager = new SoundManager();
