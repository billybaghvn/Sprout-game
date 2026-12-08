import {App} from '@capacitor/app';
import {BgmTrackId} from '../types/game';

interface BgmStep {
  melody?: number[];
  bass?: number;
  chord?: number[];
}

// Track 1: Morning Acorn (Warm Marimba / Kalimba arpeggios, 92 BPM)
const MORNING_ACORN_PATTERN: BgmStep[] = [
  {melody: [523.25], bass: 130.81, chord: [261.63, 329.63, 392.0]},
  {melody: [659.25]},
  {melody: [783.99]},
  {melody: [659.25]},
  {melody: [587.33], bass: 146.83},
  {melody: [659.25]},
  {melody: [880.0]},
  {melody: [783.99]},
  {melody: [440.0], bass: 110.0, chord: [220.0, 261.63, 329.63]},
  {melody: [523.25]},
  {melody: [659.25]},
  {melody: [523.25]},
  {melody: [392.0], bass: 98.0, chord: [196.0, 246.94, 293.66]},
  {melody: [493.88]},
  {melody: [587.33]},
  {melody: [659.25]},
];

// Track 2: Cozy Desk (Lo-fi warm 7th chords & gentle melody, 78 BPM)
const COZY_DESK_PATTERN: BgmStep[] = [
  {bass: 174.61, chord: [349.23, 440.0, 523.25, 659.25], melody: [659.25]},
  {},
  {melody: [587.33]},
  {melody: [523.25]},
  {bass: 164.81, chord: [329.63, 392.0, 493.88, 587.33]},
  {melody: [493.88]},
  {melody: [587.33]},
  {},
  {bass: 146.83, chord: [293.66, 349.23, 440.0, 523.25], melody: [523.25]},
  {},
  {melody: [440.0]},
  {melody: [392.0]},
  {bass: 130.81, chord: [261.63, 329.63, 392.0, 493.88], melody: [493.88]},
  {melody: [523.25]},
  {melody: [659.25]},
  {},
];

// Track 3: Rainy Grove (Gentle Bossa Nova Rhodes, 84 BPM)
const RAINY_GROVE_PATTERN: BgmStep[] = [
  {bass: 146.83, chord: [293.66, 349.23, 440.0, 523.25], melody: [587.33]},
  {},
  {melody: [523.25]},
  {chord: [293.66, 349.23, 440.0], bass: 220.0},
  {bass: 196.0, melody: [493.88]},
  {},
  {chord: [246.94, 293.66, 349.23], melody: [587.33]},
  {melody: [659.25]},
  {bass: 130.81, chord: [261.63, 329.63, 392.0, 493.88], melody: [523.25]},
  {},
  {melody: [493.88]},
  {chord: [261.63, 329.63, 392.0], bass: 196.0},
  {bass: 110.0, melody: [440.0]},
  {melody: [392.0]},
  {chord: [220.0, 261.63, 329.63], melody: [440.0]},
  {},
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxFilter: BiquadFilterNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmFilter: BiquadFilterNode | null = null;
  private bgmGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;

  public soundEnabled = true;
  public musicEnabled = true;
  public sfxVolume = 0.8;
  public musicVolume = 0.55;
  public bgmTrack: BgmTrackId = 'morning_acorn';
  public hapticsEnabled = true;

  private bgmTimer: number | null = null;
  private nextStepTime = 0;
  private stepIndex = 0;
  private isBgmRunning = false;
  private isAppActive = true;
  private wasBgmRunningBeforePause = false;
  private lifecycleBound = false;
  private sproutTapIdx = 0;

  constructor() {
    this.bindLifecycleListeners();
  }

  private bindLifecycleListeners() {
    if (this.lifecycleBound || typeof window === 'undefined') return;
    this.lifecycleBound = true;

    try {
      Promise.resolve(
        App.addListener('appStateChange', ({isActive}) => {
          if (isActive) {
            this.handleAppForeground();
          } else {
            this.handleAppBackground();
          }
        })
      ).catch(() => {});
    } catch {
      // Ignore when native App plugin is unavailable
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.handleAppBackground();
        } else {
          this.handleAppForeground();
        }
      });
    }

    window.addEventListener('pagehide', () => this.handleAppBackground());
    window.addEventListener('blur', () => this.handleAppBackground());
    window.addEventListener('focus', () => this.handleAppForeground());
    window.addEventListener('pageshow', () => this.handleAppForeground());
  }

  private handleAppBackground() {
    this.isAppActive = false;
    if (this.isBgmRunning) {
      this.wasBgmRunningBeforePause = true;
    }
    this.stopBgm();

    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.sfxGain) {
        this.sfxGain.gain.cancelScheduledValues(now);
        this.sfxGain.gain.setValueAtTime(this.sfxGain.gain.value, now);
        this.sfxGain.gain.linearRampToValueAtTime(0, now + 0.035);
      }
      if (this.bgmGain) {
        this.bgmGain.gain.cancelScheduledValues(now);
        this.bgmGain.gain.setValueAtTime(this.bgmGain.gain.value, now);
        this.bgmGain.gain.linearRampToValueAtTime(0, now + 0.035);
      }
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    }
  }

  private handleAppForeground() {
    if (typeof document !== 'undefined' && document.hidden) return;
    this.isAppActive = true;

    if (!this.ctx) return;
    const isAllMuted = !this.soundEnabled && !this.musicEnabled;
    if (isAllMuted) return;

    const now = this.ctx.currentTime;
    if (this.sfxGain) {
      this.sfxGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.setTargetAtTime(this.soundEnabled ? this.sfxVolume : 0, now, 0.03);
    }
    if (this.bgmGain) {
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setTargetAtTime(
        this.musicEnabled ? this.musicVolume * 0.45 : 0,
        now,
        0.06
      );
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (this.musicEnabled && this.wasBgmRunningBeforePause && !this.isBgmRunning) {
      this.wasBgmRunningBeforePause = false;
      this.startBgm();
    }
  }

  private initContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.isAppActive || (typeof document !== 'undefined' && document.hidden)) {
      return null;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // SFX bus: warm lowpass ~2400Hz
      this.sfxFilter = this.ctx.createBiquadFilter();
      this.sfxFilter.type = 'lowpass';
      this.sfxFilter.frequency.setValueAtTime(2400, this.ctx.currentTime);
      this.sfxFilter.Q.setValueAtTime(0.6, this.ctx.currentTime);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(this.soundEnabled ? this.sfxVolume : 0, this.ctx.currentTime);
      this.sfxFilter.connect(this.sfxGain);
      this.sfxGain.connect(this.ctx.destination);

      // BGM bus: warm lowpass ~2500Hz
      this.bgmFilter = this.ctx.createBiquadFilter();
      this.bgmFilter.type = 'lowpass';
      this.bgmFilter.frequency.setValueAtTime(2500, this.ctx.currentTime);
      this.bgmFilter.Q.setValueAtTime(0.5, this.ctx.currentTime);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.setValueAtTime(
        this.musicEnabled ? this.musicVolume * 0.45 : 0,
        this.ctx.currentTime
      );
      this.bgmFilter.connect(this.bgmGain);
      this.bgmGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureSfxBus(): {ctx: AudioContext; destination: AudioNode} | null {
    if (!this.soundEnabled) return null;
    const ctx = this.initContext();
    if (!ctx || !this.sfxFilter) return null;
    return {ctx, destination: this.sfxFilter};
  }

  public syncAudioSettings(opts: {
    soundEnabled: boolean;
    musicEnabled: boolean;
    sfxVolume: number;
    musicVolume: number;
    bgmTrack: BgmTrackId;
    hapticsEnabled: boolean;
  }) {
    const trackChanged = this.bgmTrack !== opts.bgmTrack;
    const musicWasEnabled = this.musicEnabled;

    this.soundEnabled = opts.soundEnabled;
    this.musicEnabled = opts.musicEnabled;
    this.sfxVolume = opts.sfxVolume;
    this.musicVolume = opts.musicVolume;
    this.bgmTrack = opts.bgmTrack;
    this.hapticsEnabled = opts.hapticsEnabled;

    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.sfxGain) {
        this.sfxGain.gain.setTargetAtTime(
          this.soundEnabled ? this.sfxVolume : 0,
          now,
          0.03
        );
      }
      if (this.bgmGain) {
        this.bgmGain.gain.setTargetAtTime(
          this.musicEnabled ? this.musicVolume * 0.45 : 0,
          now,
          0.08
        );
      }
      if (this.rainGain) {
        const wantRain = this.musicEnabled && this.bgmTrack === 'rainy_grove' && this.isBgmRunning;
        this.rainGain.gain.setTargetAtTime(wantRain ? 0.045 : 0, now, 0.2);
      }
    }

    if (!this.musicEnabled && this.isBgmRunning) {
      this.stopBgm();
    } else if (this.musicEnabled && !musicWasEnabled && this.ctx) {
      this.startBgm();
    } else if (trackChanged && this.isBgmRunning) {
      this.stepIndex = 0;
      if (this.ctx) {
        this.nextStepTime = this.ctx.currentTime + 0.05;
        this.updateRainAmbience();
      }
    }
  }

  public unlockAndStartMusic() {
    const ctx = this.initContext();
    if (!ctx) return;
    if (this.musicEnabled && !this.isBgmRunning) {
      this.startBgm();
    }
  }

  private updateRainAmbience() {
    if (!this.ctx || !this.bgmFilter) return;
    const wantRain = this.musicEnabled && this.bgmTrack === 'rainy_grove' && this.isBgmRunning;
    if (wantRain && !this.rainSource) {
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.05;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.setValueAtTime(1100, this.ctx.currentTime);
      rainFilter.Q.setValueAtTime(0.7, this.ctx.currentTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.045, this.ctx.currentTime);

      src.connect(rainFilter);
      rainFilter.connect(gain);
      gain.connect(this.bgmFilter);
      src.start();

      this.rainSource = src;
      this.rainGain = gain;
    } else if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(wantRain ? 0.045 : 0, this.ctx.currentTime, 0.2);
    }
  }

  public startBgm() {
    if (!this.musicEnabled || this.isBgmRunning) return;
    const ctx = this.initContext();
    if (!ctx) return;

    this.isBgmRunning = true;
    this.stepIndex = 0;
    this.nextStepTime = ctx.currentTime + 0.06;
    this.updateRainAmbience();

    this.bgmTimer = window.setInterval(() => {
      if (!this.ctx || !this.isBgmRunning || !this.musicEnabled) return;
      if (this.ctx.state === 'suspended') return;
      const lookahead = 0.32;
      while (this.nextStepTime < this.ctx.currentTime + lookahead) {
        this.scheduleBgmStep(this.stepIndex, this.nextStepTime);
        const stepDur = this.getStepDuration();
        this.nextStepTime += stepDur;
        this.stepIndex = (this.stepIndex + 1) % 16;
      }
    }, 100);
  }

  public stopBgm() {
    this.isBgmRunning = false;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.rainSource) {
      try {
        this.rainSource.stop();
        this.rainSource.disconnect();
      } catch {
        // Ignore already stopped
      }
      this.rainSource = null;
      this.rainGain = null;
    }
  }

  private getStepDuration(): number {
    if (this.bgmTrack === 'morning_acorn') return 60 / 92 / 2; // 8th notes at 92 BPM
    if (this.bgmTrack === 'cozy_desk') return 60 / 78 / 2; // 8th notes at 78 BPM
    return 60 / 84 / 2; // 8th notes at 84 BPM
  }

  private scheduleBgmStep(step: number, time: number) {
    if (!this.ctx || !this.bgmFilter) return;
    const pattern =
      this.bgmTrack === 'morning_acorn'
        ? MORNING_ACORN_PATTERN
        : this.bgmTrack === 'cozy_desk'
          ? COZY_DESK_PATTERN
          : RAINY_GROVE_PATTERN;
    const event = pattern[step % pattern.length];
    if (!event) return;

    if (event.bass) {
      this.playBgmNote(event.bass, time, 0.42, 'sine', 0.2);
    }
    if (event.chord) {
      event.chord.forEach((f, idx) => {
        this.playBgmNote(f, time + idx * 0.014, 0.52, 'triangle', 0.065);
      });
    }
    if (event.melody) {
      event.melody.forEach((f) => {
        const wave = this.bgmTrack === 'morning_acorn' ? 'triangle' : 'sine';
        this.playBgmNote(f, time, 0.28, wave, 0.12);
      });
    }
  }

  private playBgmNote(
    freq: number,
    startTime: number,
    duration: number,
    type: 'sine' | 'triangle',
    volume: number
  ) {
    if (!this.ctx || !this.bgmFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0005, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0005, startTime + duration);

    osc.connect(gain);
    gain.connect(this.bgmFilter);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
  }

  public vibrate(pattern: number | number[]) {
    if (!this.hapticsEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on unsupported devices
      }
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: 'sine' | 'triangle' = 'sine',
    volume = 0.12,
    delay = 0,
    slideToFreq?: number
  ) {
    const audio = this.ensureSfxBus();
    if (!audio) return;
    const {ctx, destination} = audio;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(48, slideToFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.016);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + duration);

    osc.connect(gain);
    gain.connect(destination);

    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  public playTap() {
    this.playTone(440, 0.06, 'sine', 0.08, 0, 520);
    this.vibrate(8);
  }

  public playSwap() {
    this.playTone(340, 0.08, 'sine', 0.085, 0, 430);
    this.vibrate(10);
  }

  public playInvalidSwap() {
    this.playTone(210, 0.1, 'triangle', 0.08, 0, 155);
    this.playTone(165, 0.11, 'sine', 0.07, 0.06, 130);
    this.vibrate([15, 30, 15]);
  }

  public playGemFall() {
    this.playTone(270, 0.045, 'sine', 0.045, 0, 195);
  }

  public playMatch(comboStep: number) {
    // Pentatonic marimba/kalimba climb: C5 -> D5 -> E5 -> G5 -> A5 -> C6
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const idx = Math.min(scale.length - 1, Math.max(0, comboStep - 1));
    const base = scale[idx];
    this.playTone(base, 0.18, 'triangle', 0.12);
    this.playTone(base * 2, 0.11, 'sine', 0.045, 0.015);
    this.vibrate(14);
  }

  public playSpecialCreate() {
    this.playTone(523.25, 0.13, 'triangle', 0.11, 0);
    this.playTone(659.25, 0.15, 'triangle', 0.11, 0.055);
    this.playTone(783.99, 0.22, 'sine', 0.1, 0.11);
    this.vibrate(25);
  }

  public playBombBlast() {
    this.playTone(155, 0.24, 'triangle', 0.15, 0, 56);
    this.playTone(230, 0.16, 'sine', 0.11, 0.02, 92);
    this.vibrate([30, 20, 40]);
  }

  public playRainbowBurst() {
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.2, 'sine', 0.095, i * 0.04);
    });
    this.vibrate([20, 20, 35]);
  }

  public playCoinGain() {
    this.playTone(987.77, 0.08, 'sine', 0.09, 0);
    this.playTone(1318.51, 0.16, 'triangle', 0.1, 0.065);
    this.vibrate(12);
  }

  public playSproutTap() {
    // 4 playful randomized variants when tapping Sprout on HomeScreen
    const variant = this.sproutTapIdx % 4;
    this.sproutTapIdx = (this.sproutTapIdx + 1) % 4;

    if (variant === 0) {
      // Cute upward chirp
      this.playTone(523.25, 0.08, 'sine', 0.1, 0, 720);
      this.playTone(783.99, 0.12, 'triangle', 0.09, 0.065, 920);
    } else if (variant === 1) {
      // Bouncy double boop
      this.playTone(440, 0.065, 'triangle', 0.1, 0, 580);
      this.playTone(587.33, 0.09, 'sine', 0.1, 0.075, 740);
    } else if (variant === 2) {
      // Sparkling 3-note trill
      this.playTone(587.33, 0.06, 'sine', 0.085, 0);
      this.playTone(659.25, 0.06, 'sine', 0.085, 0.055);
      this.playTone(880.0, 0.11, 'triangle', 0.095, 0.11);
    } else {
      // Cozy acorn pop
      this.playTone(392.0, 0.07, 'triangle', 0.1, 0, 620);
      this.playTone(659.25, 0.11, 'sine', 0.09, 0.06, 540);
    }
    this.vibrate(12);
  }

  public playCritterChirp(variant: 'happy' | 'giggle' | 'eat' | 'sneeze' | 'levelUp') {
    if (variant === 'happy') {
      this.playTone(460, 0.09, 'sine', 0.1, 0, 620);
      this.playTone(620, 0.12, 'triangle', 0.09, 0.075, 760);
      this.vibrate(12);
    } else if (variant === 'giggle') {
      this.playTone(520, 0.07, 'sine', 0.09, 0, 640);
      this.playTone(580, 0.07, 'sine', 0.09, 0.075, 700);
      this.playTone(640, 0.1, 'sine', 0.095, 0.15, 790);
      this.vibrate([10, 25, 10]);
    } else if (variant === 'eat') {
      this.playTone(300, 0.07, 'triangle', 0.1, 0, 390);
      this.playTone(350, 0.07, 'triangle', 0.1, 0.1, 450);
      this.playTone(480, 0.14, 'sine', 0.1, 0.2, 640);
      this.vibrate(16);
    } else if (variant === 'sneeze') {
      this.playTone(380, 0.11, 'sine', 0.085, 0, 520);
      this.playTone(680, 0.15, 'triangle', 0.1, 0.14, 260);
      this.vibrate([12, 40, 25]);
    } else if (variant === 'levelUp') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => this.playTone(n, 0.22, 'triangle', 0.11, i * 0.07));
      this.vibrate([20, 30, 30]);
    }
  }

  public playVictory() {
    const melody = [523.25, 659.25, 783.99, 1046.5, 880.0, 1046.5];
    const times = [0, 0.085, 0.17, 0.26, 0.39, 0.5];
    melody.forEach((n, i) => this.playTone(n, 0.28, 'triangle', 0.115, times[i]));
    this.vibrate([25, 40, 25, 40, 50]);
  }

  public playDefeat() {
    this.playTone(349.23, 0.2, 'sine', 0.1, 0, 311.13);
    this.playTone(293.66, 0.25, 'sine', 0.1, 0.18, 220.0);
    this.vibrate([40, 40, 40]);
  }
}

export const soundEngine = new SoundEngine();
