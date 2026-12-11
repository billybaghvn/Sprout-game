import {App as CapacitorApp} from '@capacitor/app';
import {Capacitor} from '@capacitor/core';
import {BgmTrackId} from '../types/game';

export const BGM_TRACK_ORDER: BgmTrackId[] = [
  'music_box_nap',
  'sunbeam_loft',
  'rainy_window',
  'acorn_waltz',
  'starlight_lullaby',
];

interface BgmStep {
  melody?: number[];
  bass?: number;
  chord?: number[];
}

// Track 1: Music Box Nap (Gentle lullaby music box, 72 BPM, 48 steps = 12 bars × 2 loops = 24 bars / ~40s)
const MUSIC_BOX_NAP_PATTERN: BgmStep[] = [
  // A section (bars 1-4)
  {melody: [523.25], bass: 130.81, chord: [261.63, 329.63]},
  {melody: [392.0]},
  {melody: [440.0]},
  {melody: [523.25]},
  {melody: [493.88], bass: 123.47, chord: [246.94, 293.66]},
  {},
  {melody: [392.0]},
  {},
  {melody: [440.0], bass: 110.0, chord: [220.0, 261.63]},
  {melody: [523.25]},
  {melody: [587.33]},
  {melody: [523.25]},
  {melody: [392.0], bass: 98.0, chord: [196.0, 246.94]},
  {},
  {melody: [329.63]},
  {},
  // B section (bars 5-8)
  {melody: [349.23], bass: 174.61, chord: [261.63, 349.23]},
  {melody: [440.0]},
  {melody: [523.25]},
  {melody: [440.0]},
  {melody: [392.0], bass: 130.81, chord: [261.63, 329.63]},
  {},
  {melody: [329.63]},
  {},
  {melody: [293.66], bass: 146.83, chord: [220.0, 293.66]},
  {melody: [349.23]},
  {melody: [440.0]},
  {melody: [392.0]},
  {melody: [329.63], bass: 98.0, chord: [196.0, 293.66]},
  {},
  {melody: [293.66]},
  {},
  // C turnaround (bars 9-12)
  {melody: [523.25], bass: 130.81, chord: [261.63, 329.63]},
  {melody: [587.33]},
  {melody: [659.25]},
  {melody: [587.33]},
  {melody: [523.25], bass: 110.0, chord: [220.0, 329.63]},
  {},
  {melody: [440.0]},
  {},
  {melody: [392.0], bass: 146.83, chord: [220.0, 293.66]},
  {melody: [440.0]},
  {melody: [392.0]},
  {melody: [329.63]},
  {melody: [261.63], bass: 130.81, chord: [261.63, 329.63]},
  {},
  {},
  {},
];

// Track 2: Sunbeam Loft (Warm marimba arpeggios, 88 BPM, 48 steps × 2 loops = 24 bars / ~32.7s)
const SUNBEAM_LOFT_PATTERN: BgmStep[] = [
  // A section
  {melody: [392.0], bass: 130.81, chord: [261.63, 329.63, 392.0]},
  {melody: [493.88]},
  {melody: [523.25]},
  {melody: [493.88]},
  {melody: [440.0], bass: 146.83},
  {melody: [523.25]},
  {melody: [587.33]},
  {melody: [523.25]},
  {melody: [349.23], bass: 110.0, chord: [220.0, 261.63, 329.63]},
  {melody: [440.0]},
  {melody: [523.25]},
  {melody: [440.0]},
  {melody: [329.63], bass: 98.0, chord: [196.0, 246.94, 293.66]},
  {melody: [392.0]},
  {melody: [493.88]},
  {melody: [523.25]},
  // B section
  {melody: [440.0], bass: 174.61, chord: [261.63, 349.23, 440.0]},
  {melody: [523.25]},
  {melody: [587.33]},
  {melody: [523.25]},
  {melody: [392.0], bass: 164.81, chord: [246.94, 329.63, 392.0]},
  {melody: [493.88]},
  {melody: [523.25]},
  {melody: [392.0]},
  {melody: [349.23], bass: 146.83, chord: [220.0, 293.66, 349.23]},
  {melody: [440.0]},
  {melody: [493.88]},
  {melody: [440.0]},
  {melody: [392.0], bass: 98.0, chord: [196.0, 293.66, 392.0]},
  {},
  {melody: [329.63]},
  {melody: [293.66]},
  // C resolution
  {melody: [392.0], bass: 130.81, chord: [261.63, 329.63, 392.0]},
  {melody: [440.0]},
  {melody: [523.25]},
  {melody: [587.33]},
  {melody: [523.25], bass: 110.0, chord: [220.0, 329.63, 392.0]},
  {melody: [493.88]},
  {melody: [440.0]},
  {melody: [392.0]},
  {melody: [349.23], bass: 174.61, chord: [261.63, 349.23]},
  {melody: [392.0]},
  {melody: [440.0]},
  {melody: [392.0]},
  {melody: [329.63], bass: 130.81, chord: [261.63, 329.63]},
  {},
  {melody: [261.63]},
  {},
];

// Track 3: Rainy Window (Gentle bossa chords + soft rain ambience, 80 BPM, 48 steps × 2 loops = 24 bars / ~36s)
const RAINY_WINDOW_PATTERN: BgmStep[] = [
  // A section
  {bass: 146.83, chord: [293.66, 349.23, 440.0], melody: [440.0]},
  {},
  {melody: [392.0]},
  {chord: [293.66, 349.23, 440.0], bass: 220.0},
  {bass: 196.0, melody: [349.23]},
  {},
  {chord: [246.94, 293.66, 349.23], melody: [392.0]},
  {melody: [440.0]},
  {bass: 130.81, chord: [261.63, 329.63, 392.0], melody: [392.0]},
  {},
  {melody: [349.23]},
  {chord: [261.63, 329.63, 392.0], bass: 196.0},
  {bass: 110.0, melody: [329.63]},
  {melody: [293.66]},
  {chord: [220.0, 261.63, 329.63], melody: [329.63]},
  {},
  // B section
  {bass: 174.61, chord: [261.63, 349.23, 440.0], melody: [493.88]},
  {},
  {melody: [440.0]},
  {chord: [261.63, 349.23, 440.0], bass: 130.81},
  {bass: 164.81, melody: [392.0]},
  {},
  {chord: [246.94, 329.63, 392.0], melody: [349.23]},
  {melody: [392.0]},
  {bass: 146.83, chord: [220.0, 293.66, 349.23], melody: [349.23]},
  {},
  {melody: [329.63]},
  {chord: [220.0, 293.66, 349.23], bass: 110.0},
  {bass: 98.0, melody: [293.66]},
  {melody: [329.63]},
  {chord: [196.0, 246.94, 329.63], melody: [392.0]},
  {},
  // C turnaround
  {bass: 130.81, chord: [261.63, 329.63, 392.0], melody: [523.25]},
  {},
  {melody: [440.0]},
  {chord: [261.63, 329.63, 392.0], bass: 196.0},
  {bass: 146.83, melody: [392.0]},
  {melody: [349.23]},
  {chord: [220.0, 293.66, 349.23]},
  {melody: [329.63]},
  {bass: 98.0, chord: [196.0, 246.94, 293.66], melody: [293.66]},
  {},
  {melody: [349.23]},
  {chord: [196.0, 246.94, 293.66], melody: [329.63]},
  {bass: 130.81, chord: [261.63, 329.63], melody: [261.63]},
  {},
  {},
  {},
];

// Track 4: Acorn Waltz (3/4 cozy waltz, 104 BPM, 36 steps = 12 bars × 2 loops = 24 bars / ~41.5s)
const ACORN_WALTZ_PATTERN: BgmStep[] = [
  // Bars 1-4
  {bass: 130.81, melody: [392.0]},
  {chord: [261.63, 329.63], melody: [440.0]},
  {chord: [261.63, 329.63], melody: [523.25]},
  {bass: 110.0, melody: [440.0]},
  {chord: [220.0, 261.63], melody: [392.0]},
  {chord: [220.0, 261.63], melody: [329.63]},
  {bass: 146.83, melody: [349.23]},
  {chord: [293.66, 349.23], melody: [440.0]},
  {chord: [293.66, 349.23], melody: [493.88]},
  {bass: 98.0, melody: [392.0]},
  {chord: [196.0, 246.94]},
  {chord: [196.0, 246.94], melody: [329.63]},
  // Bars 5-8
  {bass: 174.61, melody: [440.0]},
  {chord: [261.63, 349.23], melody: [523.25]},
  {chord: [261.63, 349.23], melody: [440.0]},
  {bass: 164.81, melody: [392.0]},
  {chord: [246.94, 329.63], melody: [493.88]},
  {chord: [246.94, 329.63], melody: [392.0]},
  {bass: 146.83, melody: [349.23]},
  {chord: [220.0, 293.66], melody: [392.0]},
  {chord: [220.0, 293.66], melody: [440.0]},
  {bass: 98.0, melody: [392.0]},
  {chord: [196.0, 293.66], melody: [349.23]},
  {chord: [196.0, 293.66], melody: [293.66]},
  // Bars 9-12
  {bass: 130.81, melody: [329.63]},
  {chord: [261.63, 329.63], melody: [392.0]},
  {chord: [261.63, 329.63], melody: [523.25]},
  {bass: 110.0, melody: [493.88]},
  {chord: [220.0, 293.66], melody: [440.0]},
  {chord: [220.0, 293.66], melody: [392.0]},
  {bass: 174.61, melody: [349.23]},
  {chord: [261.63, 349.23], melody: [329.63]},
  {chord: [196.0, 293.66], melody: [293.66]},
  {bass: 130.81, melody: [261.63]},
  {chord: [261.63, 329.63]},
  {},
];

// Track 5: Starlight Lullaby (Chill 7th chords & dreamy sine melody, 74 BPM, 48 steps × 2 loops = 24 bars / ~38.9s)
const STARLIGHT_LULLABY_PATTERN: BgmStep[] = [
  // A section
  {bass: 174.61, chord: [261.63, 349.23, 440.0], melody: [523.25]},
  {},
  {melody: [493.88]},
  {melody: [440.0]},
  {bass: 164.81, chord: [246.94, 329.63, 392.0]},
  {melody: [392.0]},
  {melody: [440.0]},
  {},
  {bass: 146.83, chord: [220.0, 293.66, 349.23], melody: [440.0]},
  {},
  {melody: [392.0]},
  {melody: [349.23]},
  {bass: 130.81, chord: [196.0, 261.63, 329.63], melody: [392.0]},
  {melody: [440.0]},
  {melody: [523.25]},
  {},
  // B section
  {bass: 110.0, chord: [220.0, 261.63, 329.63], melody: [440.0]},
  {melody: [493.88]},
  {melody: [523.25]},
  {},
  {bass: 146.83, chord: [220.0, 293.66, 349.23], melody: [392.0]},
  {melody: [349.23]},
  {melody: [329.63]},
  {},
  {bass: 98.0, chord: [196.0, 246.94, 293.66], melody: [293.66]},
  {melody: [349.23]},
  {melody: [392.0]},
  {melody: [440.0]},
  {bass: 130.81, chord: [261.63, 329.63, 392.0], melody: [392.0]},
  {},
  {melody: [329.63]},
  {},
  // C bridge
  {bass: 174.61, chord: [261.63, 349.23, 440.0], melody: [523.25]},
  {},
  {melody: [587.33]},
  {melody: [523.25]},
  {bass: 164.81, chord: [246.94, 329.63, 392.0], melody: [493.88]},
  {},
  {melody: [392.0]},
  {},
  {bass: 146.83, chord: [220.0, 293.66, 349.23], melody: [349.23]},
  {melody: [392.0]},
  {melody: [440.0]},
  {melody: [392.0]},
  {bass: 130.81, chord: [196.0, 261.63, 329.63], melody: [329.63]},
  {},
  {melody: [261.63]},
  {},
];

const LOOPS_PER_TRACK = 2;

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
  public bgmTrack: BgmTrackId = 'sunbeam_loft';
  public autoNextBgm = true;
  public bgmShuffle = false;
  public bgmRepeatOne = false;
  public hapticsEnabled = true;

  private onTrackAutoChangeCb: ((nextTrack: BgmTrackId) => void) | null = null;
  private bgmTimer: number | null = null;
  private nextStepTime = 0;
  private stepIndex = 0;
  private loopCount = 0;
  private isBgmRunning = false;
  private isAppActive = true;
  private wasBgmRunningBeforePause = false;
  private lifecycleBound = false;
  private sproutTapIdx = 0;

  constructor() {
    this.bindLifecycleListeners();
  }

  public setOnTrackAutoChange(cb: ((nextTrack: BgmTrackId) => void) | null) {
    this.onTrackAutoChangeCb = cb;
  }

  private bindLifecycleListeners() {
    if (this.lifecycleBound || typeof window === 'undefined') return;
    this.lifecycleBound = true;

    try {
      if (Capacitor.isNativePlatform()) {
        Promise.resolve(
          CapacitorApp.addListener('appStateChange', ({isActive}) => {
            if (isActive) {
              this.handleAppForeground();
            } else {
              this.handleAppBackground();
            }
          })
        ).catch(() => {});
      }
    } catch {
      // Ignore when native Capacitor App plugin is unavailable
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.handleAppBackground();
        } else {
          this.handleAppForeground();
        }
      });
      document.addEventListener('pause', () => this.handleAppBackground());
      document.addEventListener('resume', () => this.handleAppForeground());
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
    // Cancel scheduler timer/interval first so no extra notes queue during transition
    this.stopBgm();

    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.sfxGain) {
        this.sfxGain.gain.cancelScheduledValues(now);
        this.sfxGain.gain.setValueAtTime(this.sfxGain.gain.value, now);
        this.sfxGain.gain.linearRampToValueAtTime(0, now + 0.02);
      }
      if (this.bgmGain) {
        this.bgmGain.gain.cancelScheduledValues(now);
        this.bgmGain.gain.setValueAtTime(this.bgmGain.gain.value, now);
        this.bgmGain.gain.linearRampToValueAtTime(0, now + 0.02);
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

    const resumeBgmAndGains = () => {
      if (!this.ctx || !this.isAppActive) return;
      if (typeof document !== 'undefined' && document.hidden) return;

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

      if (this.musicEnabled && this.wasBgmRunningBeforePause && !this.isBgmRunning) {
        this.wasBgmRunningBeforePause = false;
        this.startBgm();
      }
    };

    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          resumeBgmAndGains();
        })
        .catch(() => {});
    } else {
      resumeBgmAndGains();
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

      // SFX bus: warm wooden lowpass (~1350Hz)
      this.sfxFilter = this.ctx.createBiquadFilter();
      this.sfxFilter.type = 'lowpass';
      this.sfxFilter.frequency.setValueAtTime(1350, this.ctx.currentTime);
      this.sfxFilter.Q.setValueAtTime(0.5, this.ctx.currentTime);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(this.soundEnabled ? this.sfxVolume : 0, this.ctx.currentTime);
      this.sfxFilter.connect(this.sfxGain);
      this.sfxGain.connect(this.ctx.destination);

      // BGM bus: warm lowpass (~1750Hz)
      this.bgmFilter = this.ctx.createBiquadFilter();
      this.bgmFilter.type = 'lowpass';
      this.bgmFilter.frequency.setValueAtTime(1750, this.ctx.currentTime);
      this.bgmFilter.Q.setValueAtTime(0.45, this.ctx.currentTime);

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
    autoNextBgm: boolean;
    bgmShuffle?: boolean;
    bgmRepeatOne?: boolean;
    hapticsEnabled: boolean;
  }) {
    const trackChanged = this.bgmTrack !== opts.bgmTrack;
    const musicWasEnabled = this.musicEnabled;

    this.soundEnabled = opts.soundEnabled;
    this.musicEnabled = opts.musicEnabled;
    this.sfxVolume = opts.sfxVolume;
    this.musicVolume = opts.musicVolume;
    this.bgmTrack = opts.bgmTrack;
    this.autoNextBgm = opts.autoNextBgm;
    if (typeof opts.bgmShuffle === 'boolean') this.bgmShuffle = opts.bgmShuffle;
    if (typeof opts.bgmRepeatOne === 'boolean') this.bgmRepeatOne = opts.bgmRepeatOne;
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
      if (this.bgmGain && !trackChanged) {
        this.bgmGain.gain.setTargetAtTime(
          this.musicEnabled ? this.musicVolume * 0.45 : 0,
          now,
          0.08
        );
      }
      if (this.rainGain) {
        const wantRain = this.musicEnabled && this.bgmTrack === 'rainy_window' && this.isBgmRunning;
        this.rainGain.gain.setTargetAtTime(wantRain ? 0.042 : 0, now, 0.2);
      }
    }

    if (!this.musicEnabled && this.isBgmRunning) {
      this.stopBgm();
    } else if (this.musicEnabled && !musicWasEnabled && this.ctx) {
      this.startBgm();
    } else if (trackChanged && this.isBgmRunning) {
      this.crossfadeToActiveTrack();
    }
  }

  private crossfadeToActiveTrack() {
    this.stepIndex = 0;
    this.loopCount = 0;
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const targetVol = this.musicEnabled ? this.musicVolume * 0.45 : 0;
    if (this.bgmGain) {
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setValueAtTime(this.bgmGain.gain.value, now);
      this.bgmGain.gain.linearRampToValueAtTime(0.001, now + 0.22);
      this.bgmGain.gain.linearRampToValueAtTime(targetVol, now + 0.52);
    }
    this.nextStepTime = now + 0.24;
    this.updateRainAmbience();
  }

  public unlockAndStartMusic() {
    const ctx = this.initContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    if (this.musicEnabled && !this.isBgmRunning) {
      this.startBgm();
    }
  }

  public async tryAutoStartMusic(): Promise<boolean> {
    const ctx = this.initContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Browser autoplay policy blocked resume until user gesture
      }
    }
    if (this.musicEnabled && !this.isBgmRunning) {
      this.startBgm();
    }
    return ctx.state === 'running';
  }

  private updateRainAmbience() {
    if (!this.ctx || !this.bgmFilter) return;
    const wantRain = this.musicEnabled && this.bgmTrack === 'rainy_window' && this.isBgmRunning;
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
      rainFilter.frequency.setValueAtTime(980, this.ctx.currentTime);
      rainFilter.Q.setValueAtTime(0.7, this.ctx.currentTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.042, this.ctx.currentTime);

      src.connect(rainFilter);
      rainFilter.connect(gain);
      gain.connect(this.bgmFilter);
      src.start();

      this.rainSource = src;
      this.rainGain = gain;
    } else if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(wantRain ? 0.042 : 0, this.ctx.currentTime, 0.2);
    }
  }

  public startBgm() {
    if (!this.musicEnabled || this.isBgmRunning) return;
    const ctx = this.initContext();
    if (!ctx) return;

    this.isBgmRunning = true;
    this.stepIndex = 0;
    this.loopCount = 0;
    this.nextStepTime = ctx.currentTime + 0.06;
    this.updateRainAmbience();

    this.bgmTimer = window.setInterval(() => {
      if (!this.ctx || !this.isBgmRunning || !this.musicEnabled) return;
      if (this.ctx.state === 'suspended') return;
      // Prevent rapid catch-up note bursts after background pause or JS timer throttling
      if (this.nextStepTime < this.ctx.currentTime - 0.15) {
        this.nextStepTime = this.ctx.currentTime + 0.05;
      }
      const lookahead = 0.32;
      while (this.nextStepTime < this.ctx.currentTime + lookahead) {
        const pattern = this.getActivePattern();
        this.scheduleBgmStep(this.stepIndex, this.nextStepTime, pattern);
        const stepDur = this.getStepDuration();
        this.nextStepTime += stepDur;
        this.stepIndex += 1;

        if (this.stepIndex >= pattern.length) {
          this.stepIndex = 0;
          this.loopCount += 1;

          if (this.autoNextBgm && !this.bgmRepeatOne && this.loopCount >= LOOPS_PER_TRACK) {
            this.loopCount = 0;
            const nextTrack = this.pickNextTrack(1);
            this.bgmTrack = nextTrack;
            this.crossfadeToActiveTrack();
            this.onTrackAutoChangeCb?.(nextTrack);
            break;
          }
          if (this.loopCount >= LOOPS_PER_TRACK) {
            this.loopCount = 0;
          }
        }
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

  private getPatternForTrack(trackId: BgmTrackId): BgmStep[] {
    switch (trackId) {
      case 'music_box_nap':
        return MUSIC_BOX_NAP_PATTERN;
      case 'rainy_window':
        return RAINY_WINDOW_PATTERN;
      case 'acorn_waltz':
        return ACORN_WALTZ_PATTERN;
      case 'starlight_lullaby':
        return STARLIGHT_LULLABY_PATTERN;
      case 'sunbeam_loft':
      default:
        return SUNBEAM_LOFT_PATTERN;
    }
  }

  private getStepDurationForTrack(trackId: BgmTrackId): number {
    switch (trackId) {
      case 'music_box_nap':
        return 60 / 72 / 2;
      case 'rainy_window':
        return 60 / 80 / 2;
      case 'acorn_waltz':
        return 60 / 104;
      case 'starlight_lullaby':
        return 60 / 74 / 2;
      case 'sunbeam_loft':
      default:
        return 60 / 88 / 2;
    }
  }

  private getActivePattern(): BgmStep[] {
    return this.getPatternForTrack(this.bgmTrack);
  }

  private getStepDuration(): number {
    return this.getStepDurationForTrack(this.bgmTrack);
  }

  public getTrackDurationSeconds(trackId: BgmTrackId): number {
    const pattern = this.getPatternForTrack(trackId);
    const stepDur = this.getStepDurationForTrack(trackId);
    return Math.round(pattern.length * LOOPS_PER_TRACK * stepDur);
  }

  public getPlaybackStatus(): {
    trackId: BgmTrackId;
    isPlaying: boolean;
    currentSeconds: number;
    totalSeconds: number;
    progress: number;
  } {
    const pattern = this.getActivePattern();
    const stepDur = this.getStepDuration();
    const totalSteps = pattern.length * LOOPS_PER_TRACK;
    const totalSeconds = Math.max(1, Math.round(totalSteps * stepDur));
    const clampedLoop = this.loopCount % LOOPS_PER_TRACK;
    const rawStep = clampedLoop * pattern.length + this.stepIndex;
    const currentSteps = Math.min(totalSteps, Math.max(0, rawStep));
    const currentSeconds = Math.min(totalSeconds, Math.floor(currentSteps * stepDur));
    const progress = totalSteps > 0 ? Math.min(1, Math.max(0, currentSteps / totalSteps)) : 0;

    return {
      trackId: this.bgmTrack,
      isPlaying: this.isBgmRunning && this.musicEnabled,
      currentSeconds,
      totalSeconds,
      progress,
    };
  }

  public seekBgm(fraction: number) {
    const clamped = Math.min(0.999, Math.max(0, fraction));
    const pattern = this.getActivePattern();
    const totalSteps = pattern.length * LOOPS_PER_TRACK;
    const targetTotalStep = Math.floor(clamped * totalSteps);
    this.loopCount = Math.floor(targetTotalStep / pattern.length);
    this.stepIndex = targetTotalStep % pattern.length;
    if (this.ctx) {
      this.nextStepTime = this.ctx.currentTime + 0.04;
    }
  }

  public pickNextTrack(delta: 1 | -1): BgmTrackId {
    if (this.bgmShuffle) {
      const candidates = BGM_TRACK_ORDER.filter((t) => t !== this.bgmTrack);
      if (candidates.length > 0) {
        return candidates[Math.floor(Math.random() * candidates.length)];
      }
    }
    const curIdx = BGM_TRACK_ORDER.indexOf(this.bgmTrack);
    const safeIdx = curIdx >= 0 ? curIdx : 0;
    return BGM_TRACK_ORDER[(safeIdx + delta + BGM_TRACK_ORDER.length) % BGM_TRACK_ORDER.length];
  }

  private scheduleBgmStep(step: number, time: number, pattern: BgmStep[]) {
    if (!this.ctx || !this.bgmFilter) return;
    const event = pattern[step % pattern.length];
    if (!event) return;

    if (event.bass) {
      this.playBgmNote(event.bass, time, 0.42, 'sine', 0.19);
    }
    if (event.chord) {
      event.chord.forEach((f, idx) => {
        this.playBgmNote(f, time + idx * 0.014, 0.5, 'triangle', 0.055);
      });
    }
    if (event.melody) {
      event.melody.forEach((f) => {
        const wave =
          this.bgmTrack === 'sunbeam_loft' || this.bgmTrack === 'acorn_waltz'
            ? 'triangle'
            : 'sine';
        this.playBgmNote(f, time, 0.3, wave, 0.11);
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
    try {
      const capHaptics = (
        window as unknown as {
          Capacitor?: {
            Plugins?: {
              Haptics?: {
                impact?: (opts: {style: 'LIGHT' | 'MEDIUM' | 'HEAVY'}) => Promise<void>;
                vibrate?: (opts: {duration: number}) => Promise<void>;
              };
            };
          };
        }
      )?.Capacitor?.Plugins?.Haptics;
      if (capHaptics?.impact) {
        const ms = Array.isArray(pattern) ? pattern[0] ?? 15 : pattern;
        const style = ms >= 25 ? 'MEDIUM' : 'LIGHT';
        void capHaptics.impact({style}).catch(() => {});
        return;
      }
    } catch {
      // Fall back to Web Vibration API
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on unsupported devices
      }
    }
  }

  private playMarimbaNote(freq: number, duration = 0.095, volume = 0.09, delay = 0) {
    const audio = this.ensureSfxBus();
    if (!audio) return;
    const {ctx, destination} = audio;

    const now = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + duration);

    osc.connect(gain);
    gain.connect(destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);

    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(freq * 0.5, now);

    subGain.gain.setValueAtTime(0.0006, now);
    subGain.gain.linearRampToValueAtTime(volume * 0.45, now + 0.005);
    subGain.gain.exponentialRampToValueAtTime(0.0005, now + duration * 0.75);

    subOsc.connect(subGain);
    subGain.connect(destination);
    subOsc.start(now);
    subOsc.stop(now + duration + 0.02);
  }

  private playTone(
    freq: number,
    duration: number,
    type: 'sine' | 'triangle' = 'sine',
    volume = 0.1,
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
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + duration);

    osc.connect(gain);
    gain.connect(destination);

    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  public playTap() {
    this.playMarimbaNote(349.23, 0.065, 0.085, 0);
    this.vibrate(8);
  }

  public playEggKnock(step = 0) {
    // Warm hollow shell knock with slightly rising pitch on each crack
    const baseFreqs = [235, 275, 325];
    const base = baseFreqs[Math.min(baseFreqs.length - 1, Math.max(0, step))];
    this.playTone(base, 0.085, 'triangle', 0.14, 0, base * 0.62);
    this.playMarimbaNote(base * 1.45, 0.075, 0.095, 0.014);
    this.vibrate(18);
  }

  public playSwap() {
    this.playMarimbaNote(293.66, 0.075, 0.075, 0);
    this.playMarimbaNote(392.0, 0.08, 0.07, 0.028);
    this.vibrate(10);
  }

  public playInvalidSwap() {
    this.playMarimbaNote(196.0, 0.09, 0.085, 0);
    this.playMarimbaNote(164.81, 0.1, 0.08, 0.06);
    this.vibrate([15, 30, 15]);
  }

  public playGemFall() {
    this.playMarimbaNote(220.0, 0.05, 0.045, 0);
  }

  public playMatch(comboStep: number) {
    // +7% pitch escalation per cascade step, capped at step 11 (~1.97x) for pleasant listening
    const step = Math.min(10, Math.max(0, comboStep - 1));
    const pitchMult = Math.pow(1.07, step);
    const base = 261.63 * pitchMult;
    this.playMarimbaNote(base, 0.15, 0.1, 0);
    this.playMarimbaNote(base * 1.5, 0.11, 0.05, 0.025);
    this.vibrate(comboStep >= 2 ? 25 : 12);
  }

  private playWarmThump(
    startFreq = 135,
    endFreq = 46,
    duration = 0.14,
    volume = 0.16,
    type: 'sine' | 'triangle' = 'triangle',
    delay = 0
  ) {
    const audio = this.ensureSfxBus();
    if (!audio) return;
    const {ctx, destination} = audio;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(32, endFreq), now + duration);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(320, now);
    lp.Q.setValueAtTime(0.8, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(destination);

    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  public playSpecialCreate(comboStep = 1) {
    const pitchMult = Math.pow(1.06, Math.min(6, Math.max(0, comboStep - 1)));
    this.playWarmThump(150 * pitchMult, 58, 0.13, 0.12, 'sine');
    this.playMarimbaNote(392.0 * pitchMult, 0.12, 0.095, 0);
    this.playMarimbaNote(493.88 * pitchMult, 0.14, 0.095, 0.05);
    this.playMarimbaNote(587.33 * pitchMult, 0.18, 0.09, 0.1);
    this.vibrate(25);
  }

  public playBombBlast(comboStep = 1) {
    const pitchMult = Math.pow(1.06, Math.min(6, Math.max(0, comboStep - 1)));
    // Warm low-pass sub/pop layer (~140ms) for distinct Special/Bomb/Skill punch
    this.playWarmThump(140 * pitchMult, 44, 0.145, 0.2, 'triangle');
    this.playTone(145 * pitchMult, 0.22, 'triangle', 0.14, 0, 58 * pitchMult);
    this.playTone(200 * pitchMult, 0.14, 'sine', 0.1, 0.015, 86 * pitchMult);
    this.vibrate(25);
  }

  public playRainbowBurst() {
    this.playWarmThump(130, 48, 0.15, 0.18, 'sine');
    const notes = [329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    notes.forEach((n, i) => {
      this.playMarimbaNote(n, 0.18, 0.085, i * 0.042);
    });
    this.vibrate([20, 20, 35]);
  }

  public playStarChime(starLevel: 1 | 2 | 3) {
    if (starLevel === 1) {
      this.playMarimbaNote(523.25, 0.11, 0.085, 0);
      this.playMarimbaNote(659.25, 0.16, 0.09, 0.055);
    } else if (starLevel === 2) {
      this.playMarimbaNote(587.33, 0.11, 0.085, 0);
      this.playMarimbaNote(783.99, 0.17, 0.095, 0.055);
    } else {
      this.playMarimbaNote(659.25, 0.1, 0.085, 0);
      this.playMarimbaNote(783.99, 0.11, 0.09, 0.05);
      this.playMarimbaNote(1046.5, 0.2, 0.095, 0.1);
    }
    this.vibrate(14);
  }

  public playCoinGain() {
    this.playMarimbaNote(440.0, 0.11, 0.085, 0);
    this.playMarimbaNote(587.33, 0.15, 0.09, 0.06);
    this.vibrate(12);
  }

  public playBonusPop(bonusStep = 0) {
    // +7% rising pitch per Bonus Time pop, capped at 12 steps (~2.25x)
    const step = Math.min(12, Math.max(0, bonusStep));
    const pitchMult = Math.pow(1.07, step);
    const note = 293.66 * pitchMult;
    this.playMarimbaNote(note, 0.1, 0.09, 0);
    if (step >= 3) {
      this.playMarimbaNote(note * 1.5, 0.08, 0.045, 0.018);
    }
    this.playTone(140 * Math.pow(1.04, Math.min(10, step)), 0.13, 'sine', 0.09, 0, 72);
    this.vibrate(14);
  }

  public playSproutTap() {
    const variant = this.sproutTapIdx % 4;
    this.sproutTapIdx = (this.sproutTapIdx + 1) % 4;

    if (variant === 0) {
      this.playMarimbaNote(392.0, 0.085, 0.09, 0);
      this.playMarimbaNote(523.25, 0.11, 0.085, 0.065);
    } else if (variant === 1) {
      this.playMarimbaNote(329.63, 0.08, 0.09, 0);
      this.playMarimbaNote(440.0, 0.11, 0.09, 0.07);
    } else if (variant === 2) {
      this.playMarimbaNote(349.23, 0.075, 0.08, 0);
      this.playMarimbaNote(440.0, 0.075, 0.08, 0.055);
      this.playMarimbaNote(523.25, 0.12, 0.085, 0.11);
    } else {
      this.playMarimbaNote(293.66, 0.085, 0.09, 0);
      this.playMarimbaNote(392.0, 0.12, 0.085, 0.06);
    }
    this.vibrate(12);
  }

  public playCritterChirp(variant: 'happy' | 'giggle' | 'eat' | 'sneeze' | 'levelUp') {
    if (variant === 'happy') {
      this.playMarimbaNote(392.0, 0.09, 0.09, 0);
      this.playMarimbaNote(523.25, 0.12, 0.09, 0.07);
      this.vibrate(12);
    } else if (variant === 'giggle') {
      this.playMarimbaNote(392.0, 0.07, 0.085, 0);
      this.playMarimbaNote(440.0, 0.07, 0.085, 0.07);
      this.playMarimbaNote(523.25, 0.1, 0.09, 0.14);
      this.vibrate([10, 25, 10]);
    } else if (variant === 'eat') {
      this.playMarimbaNote(261.63, 0.08, 0.09, 0);
      this.playMarimbaNote(329.63, 0.08, 0.09, 0.095);
      this.playMarimbaNote(392.0, 0.13, 0.09, 0.19);
      this.vibrate(16);
    } else if (variant === 'sneeze') {
      this.playMarimbaNote(349.23, 0.08, 0.08, 0);
      this.playTone(320, 0.14, 'triangle', 0.085, 0.12, 180);
      this.vibrate([12, 40, 25]);
    } else if (variant === 'levelUp') {
      const notes = [392.0, 440.0, 523.25, 659.25];
      notes.forEach((n, i) => this.playMarimbaNote(n, 0.19, 0.095, i * 0.07));
      this.vibrate([20, 30, 30]);
    }
  }

  public playVictory() {
    const melody = [392.0, 493.88, 587.33, 659.25, 587.33, 659.25];
    const times = [0, 0.085, 0.17, 0.26, 0.39, 0.5];
    melody.forEach((n, i) => this.playMarimbaNote(n, 0.24, 0.1, times[i]));
    this.vibrate([25, 40, 25, 40, 50]);
  }

  public playDefeat() {
    this.playMarimbaNote(329.63, 0.18, 0.085, 0);
    this.playMarimbaNote(261.63, 0.24, 0.085, 0.18);
    this.vibrate([40, 40, 40]);
  }
}

export const soundEngine = new SoundEngine();
