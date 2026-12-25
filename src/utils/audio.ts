import {App as CapacitorApp} from '@capacitor/app';
import {Capacitor} from '@capacitor/core';
import {BgmTrackId, GemType} from '../types/game';

export const BGM_TRACK_ORDER: BgmTrackId[] = [
  'music_box_nap',
  'sunbeam_loft',
  'rainy_window',
  'acorn_waltz',
  'starlight_lullaby',
  'honey_tea_time',
  'firefly_meadow',
  'maple_breeze',
  'berry_picnic',
  'moonlit_pond',
];

const BGM_TRACK_SLUGS: Record<BgmTrackId, string> = {
  music_box_nap: 'music-box-nap',
  sunbeam_loft: 'sunbeam-loft',
  rainy_window: 'rainy-window',
  acorn_waltz: 'acorn-waltz',
  starlight_lullaby: 'starlight-lullaby',
  honey_tea_time: 'honey-tea-time',
  firefly_meadow: 'firefly-meadow',
  maple_breeze: 'maple-breeze',
  berry_picnic: 'berry-picnic',
  moonlit_pond: 'moonlit-pond',
};

const DEFAULT_TRACK_DURATION_SEC = 42;

type SfxKey =
  | 'ui_tap'
  | 'sheet_open'
  | 'tile_swap'
  | 'tile_invalid'
  | 'match_pop'
  | 'special_trigger'
  | 'level_win'
  | 'level_fail';

const SFX_FILENAMES: Record<SfxKey, string> = {
  ui_tap: 'sfx-ui-tap.mp3',
  sheet_open: 'sfx-sheet-open.mp3',
  tile_swap: 'sfx-tile-swap.mp3',
  tile_invalid: 'sfx-tile-invalid.mp3',
  match_pop: 'sfx-match-pop.mp3',
  special_trigger: 'sfx-special-trigger.mp3',
  level_win: 'sfx-level-win.mp3',
  level_fail: 'sfx-level-fail.mp3',
};

// Warm G-Major / C-Major Pentatonic ascending scale frequencies (G4 to A5)
const PENTATONIC_FREQS = [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99, 880.0];
const PENTATONIC_COMBO_RATES = [0.92, 1.0, 1.08, 1.16, 1.24, 1.32, 1.4, 1.48];

// Warm Pentatonic bassline pattern frequencies (C2, G2, A2, F2, E2, G2, C2, D2 ~65Hz - 110Hz)
const BASSLINE_NOTE_FREQS = [65.41, 98.0, 110.0, 87.31, 82.41, 98.0, 65.41, 73.42];

function resolveAudioAssetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL ?? '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${relativePath}`;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxFilter: BiquadFilterNode | null = null;
  private sfxBufferFilter: BiquadFilterNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmDuckGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private bassGain: GainNode | null = null;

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
  private isBgmRunning = false;
  private isGameplayDucked = false;
  private isAppActive = true;
  private wasBgmRunningBeforePause = false;
  private lifecycleBound = false;
  private sproutTapIdx = 0;
  private lastTargetHitTime = 0;

  // Warm Bassline Scheduler state
  private bassTimerId: number | null = null;
  private nextBassNoteTime = 0;
  private bassNoteIdx = 0;

  // Autoplay-policy gate: on the Web, `AudioContext` must not be created or
  // resumed before the first real user gesture, otherwise Chrome logs
  // "The AudioContext was not allowed to start" warnings on page load.
  // Native Capacitor WebViews are exempt (media gesture is disabled there).
  private userGestured = false;
  private gestureBound = false;

  // Decoded AudioBuffer caches
  private bgmBuffers = new Map<BgmTrackId, AudioBuffer>();
  private bgmLoadingPromises = new Map<BgmTrackId, Promise<AudioBuffer | null>>();
  private sfxBuffers = new Map<SfxKey, AudioBuffer>();
  private sfxPreloadStarted = false;

  // Active BGM playback state
  private currentBgmSource: AudioBufferSourceNode | null = null;
  private currentBgmGainNode: GainNode | null = null;
  private activePlaybackTrack: BgmTrackId = 'sunbeam_loft';
  private trackStartCtxTime = 0;
  private trackOffsetSec = 0;
  private pausedOffsetSec = 0;
  private bgmLoadSeq = 0;

  constructor() {
    this.bindLifecycleListeners();
    this.bindGestureGate();
  }

  /**
   * Arms the one-time user-gesture gate. Until the first `pointerdown` /
   * `touchstart` / `keydown` / `click`, the Web `AudioContext` is never
   * created or resumed, so page load stays free of autoplay warnings.
   * On the first gesture the context is created + resumed and any pending
   * BGM start / SFX preload requested while locked is flushed.
   */
  private bindGestureGate() {
    if (this.gestureBound || typeof window === 'undefined') return;
    this.gestureBound = true;

    // Native Capacitor WebViews allow autoplay (gesture disabled in
    // MainActivity), so the gate is considered already open there.
    let isNative = false;
    try {
      isNative = Capacitor.isNativePlatform();
    } catch {
      isNative = false;
    }
    if (isNative) {
      this.userGestured = true;
      return;
    }

    const unlock = () => {
      if (this.userGestured) return;
      this.userGestured = true;
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('touchstart', unlock, true);
      window.removeEventListener('keydown', unlock, true);
      window.removeEventListener('click', unlock, true);

      const ctx = this.initContext();
      if (!ctx) return;
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
        void ctx.resume().catch(() => {});
      }
      // Flush a BGM start that was requested while locked (e.g. the
      // auto-start attempt on app mount) so music begins right away.
      if (this.musicEnabled && this.isBgmRunning && !this.currentBgmSource) {
        this.startTrackPlayback(this.bgmTrack, this.pausedOffsetSec);
      }
    };

    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('touchstart', unlock, true);
    window.addEventListener('keydown', unlock, true);
    window.addEventListener('click', unlock, true);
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
      this.pausedOffsetSec = this.getCurrentTrackElapsedSeconds();
    }
    this.stopBgmSourceOnly();
    this.stopBasslineScheduler();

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
      if (this.bassGain) {
        this.bassGain.gain.cancelScheduledValues(now);
        this.bassGain.gain.setValueAtTime(this.bassGain.gain.value, now);
        this.bassGain.gain.linearRampToValueAtTime(0, now + 0.02);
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
          this.musicEnabled ? this.musicVolume * 0.65 : 0,
          now,
          0.06
        );
      }
      if (this.bassGain) {
        this.bassGain.gain.cancelScheduledValues(now);
        this.bassGain.gain.setTargetAtTime(
          this.musicEnabled ? this.musicVolume * 0.18 : 0,
          now,
          0.06
        );
      }

      if (this.musicEnabled && this.wasBgmRunningBeforePause && !this.isBgmRunning) {
        this.wasBgmRunningBeforePause = false;
        this.startBgm(this.pausedOffsetSec);
      }
    };

    if (!this.userGestured) return;
    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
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
    // Autoplay-policy gate: never create/resume the Web AudioContext before
    // the first user gesture. Callers (BGM start, SFX preload, synth
    // fallbacks) safely no-op while locked and flush on unlock.
    if (!this.userGestured) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // SFX bus: warm wooden lowpass for synth & MP3 buffer SFX -> master sfxGain
      this.sfxFilter = this.ctx.createBiquadFilter();
      this.sfxFilter.type = 'lowpass';
      this.sfxFilter.frequency.setValueAtTime(4200, this.ctx.currentTime);
      this.sfxFilter.Q.setValueAtTime(0.5, this.ctx.currentTime);

      this.sfxBufferFilter = this.ctx.createBiquadFilter();
      this.sfxBufferFilter.type = 'lowpass';
      this.sfxBufferFilter.frequency.setValueAtTime(8000, this.ctx.currentTime);
      this.sfxBufferFilter.Q.setValueAtTime(0.55, this.ctx.currentTime);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(this.soundEnabled ? this.sfxVolume : 0, this.ctx.currentTime);
      this.sfxFilter.connect(this.sfxGain);
      this.sfxBufferFilter.connect(this.sfxGain);
      this.sfxGain.connect(this.ctx.destination);

      // BGM bus: soft gameplay ducking node -> master bgmGain -> destination
      this.bgmDuckGain = this.ctx.createGain();
      this.bgmDuckGain.gain.setValueAtTime(
        this.isGameplayDucked ? 0.8 : 1.0,
        this.ctx.currentTime
      );

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.setValueAtTime(
        this.musicEnabled ? this.musicVolume * 0.65 : 0,
        this.ctx.currentTime
      );
      this.bgmDuckGain.connect(this.bgmGain);
      this.bgmGain.connect(this.ctx.destination);

      // Bassline sub-bus: warm lowpass triangle/sine bassline under BGM
      this.bassGain = this.ctx.createGain();
      this.bassGain.gain.setValueAtTime(
        this.musicEnabled ? this.musicVolume * 0.18 : 0,
        this.ctx.currentTime
      );
      this.bassGain.connect(this.bgmDuckGain);

      this.preloadSfxBuffers();
    }

    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private preloadSfxBuffers() {
    if (this.sfxPreloadStarted || !this.ctx) return;
    this.sfxPreloadStarted = true;
    const ctx = this.ctx;

    (Object.keys(SFX_FILENAMES) as SfxKey[]).forEach((key) => {
      const url = resolveAudioAssetUrl(`audio/sfx/${SFX_FILENAMES[key]}`);
      void fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((arr) => (arr ? ctx.decodeAudioData(arr) : null))
        .then((decoded) => {
          if (decoded) {
            this.sfxBuffers.set(key, decoded);
          }
        })
        .catch(() => {
          // Safe fallback: procedural synth remains active if decode fails
        });
    });
  }

  private async loadBgmBuffer(trackId: BgmTrackId): Promise<AudioBuffer | null> {
    const cached = this.bgmBuffers.get(trackId);
    if (cached) return cached;

    const inflight = this.bgmLoadingPromises.get(trackId);
    if (inflight) return inflight;

    const ctx = this.initContext();
    if (!ctx) return null;

    const slug = BGM_TRACK_SLUGS[trackId] ?? BGM_TRACK_SLUGS.sunbeam_loft;
    const url = resolveAudioAssetUrl(`audio/bgm/${slug}.mp3`);

    const promise = fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((arr) => (arr ? ctx.decodeAudioData(arr) : null))
      .then((decoded) => {
        this.bgmLoadingPromises.delete(trackId);
        if (decoded) {
          this.bgmBuffers.set(trackId, decoded);
          return decoded;
        }
        return null;
      })
      .catch(() => {
        this.bgmLoadingPromises.delete(trackId);
        return null;
      });

    this.bgmLoadingPromises.set(trackId, promise);
    return promise;
  }

  private ensureSfxBus(): {ctx: AudioContext; destination: AudioNode} | null {
    if (!this.soundEnabled) return null;
    const ctx = this.initContext();
    if (!ctx || !this.sfxFilter) return null;
    return {ctx, destination: this.sfxFilter};
  }

  private playSfxBuffer(
    key: SfxKey,
    opts?: {playbackRate?: number; volume?: number}
  ): boolean {
    if (!this.soundEnabled) return false;
    const ctx = this.initContext();
    if (!ctx || !this.sfxGain) return false;
    const buffer = this.sfxBuffers.get(key);
    if (!buffer) return false;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    if (opts?.playbackRate !== undefined) {
      src.playbackRate.setValueAtTime(opts.playbackRate, ctx.currentTime);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(opts?.volume ?? 1.0, ctx.currentTime);
    src.connect(gain);
    gain.connect(this.sfxBufferFilter ?? this.sfxGain);
    src.onended = () => {
      try {
        src.disconnect();
      } catch {
        // Ignore already disconnected
      }
      try {
        gain.disconnect();
      } catch {
        // Ignore already disconnected
      }
    };
    src.start(ctx.currentTime);
    return true;
  }

  public setGameplayDuck(active: boolean) {
    if (this.isGameplayDucked === active) return;
    this.isGameplayDucked = active;
    if (!this.ctx || !this.bgmDuckGain) return;

    const now = this.ctx.currentTime;
    this.bgmDuckGain.gain.cancelScheduledValues(now);
    this.bgmDuckGain.gain.setValueAtTime(this.bgmDuckGain.gain.value, now);
    this.bgmDuckGain.gain.linearRampToValueAtTime(active ? 0.8 : 1.0, now + 0.35);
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
    const loopModeChanged =
      (typeof opts.bgmRepeatOne === 'boolean' && this.bgmRepeatOne !== opts.bgmRepeatOne) ||
      this.autoNextBgm !== opts.autoNextBgm;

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
          this.musicEnabled ? this.musicVolume * 0.65 : 0,
          now,
          0.08
        );
      }
      if (this.bassGain) {
        this.bassGain.gain.setTargetAtTime(
          this.musicEnabled ? this.musicVolume * 0.18 : 0,
          now,
          0.08
        );
      }
    }

    if (!this.musicEnabled && this.isBgmRunning) {
      this.pausedOffsetSec = this.getCurrentTrackElapsedSeconds();
      this.stopBgm();
    } else if (this.musicEnabled && !musicWasEnabled && this.ctx) {
      this.startBgm(trackChanged ? 0 : this.pausedOffsetSec);
    } else if (trackChanged && this.isBgmRunning) {
      this.crossfadeToActiveTrack();
    } else if (loopModeChanged && this.currentBgmSource) {
      this.currentBgmSource.loop = this.shouldLoopCurrentTrack();
    }
  }

  private shouldLoopCurrentTrack(): boolean {
    return this.bgmRepeatOne || !this.autoNextBgm;
  }

  private crossfadeToActiveTrack() {
    this.pausedOffsetSec = 0;
    this.trackOffsetSec = 0;
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const targetVol = this.musicEnabled ? this.musicVolume * 0.65 : 0;
    if (this.bgmGain) {
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setValueAtTime(this.bgmGain.gain.value, now);
      this.bgmGain.gain.linearRampToValueAtTime(0.001, now + 0.18);
      this.bgmGain.gain.linearRampToValueAtTime(targetVol, now + 0.45);
    }
    this.startTrackPlayback(this.bgmTrack, 0);
  }

  public unlockAndStartMusic() {
    const ctx = this.initContext();
    if (!ctx) return;
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      void ctx.resume().catch(() => {});
    }
    if (this.musicEnabled && !this.isBgmRunning) {
      this.startBgm(this.pausedOffsetSec);
    }
  }

  public async tryAutoStartMusic(): Promise<boolean> {
    // No user gesture yet: keep the AudioContext uncreated/unresumed so the
    // page load stays warning-free. The gesture gate flushes the pending
    // BGM start on the first pointer/touch/key interaction.
    if (!this.userGestured) {
      if (this.musicEnabled && !this.isBgmRunning && this.isAppActive) {
        this.isBgmRunning = true;
      }
      return false;
    }
    const ctx = this.initContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      try {
        await ctx.resume();
      } catch {
        // Browser autoplay policy blocked resume until user gesture
      }
    }
    if (this.musicEnabled && !this.isBgmRunning) {
      this.startBgm(this.pausedOffsetSec);
    }
    return ctx.state === 'running';
  }

  public startBgm(offsetSec = 0) {
    if (!this.musicEnabled) return;
    const ctx = this.initContext();
    if (!ctx) return;

    this.isBgmRunning = true;
    this.startTrackPlayback(this.bgmTrack, offsetSec);
  }

  private startTrackPlayback(trackId: BgmTrackId, offsetSec = 0) {
    const seq = ++this.bgmLoadSeq;
    this.activePlaybackTrack = trackId;
    this.trackOffsetSec = Math.max(0, offsetSec);

    void this.loadBgmBuffer(trackId).then((buffer) => {
      if (seq !== this.bgmLoadSeq) return;
      if (!this.isBgmRunning || !this.musicEnabled || this.bgmTrack !== trackId) return;
      if (!this.ctx || !this.bgmDuckGain) return;

      if (!buffer) {
        // Fallback only when real MP3 BGM decoding fails
        this.stopActiveSourceNode();
        this.startBasslineScheduler();
        return;
      }

      // Real MP3 BGM buffer is ready: ensure synth bassline is stopped so it never clashes
      this.stopBasslineScheduler();
      this.stopActiveSourceNode();

      const ctx = this.ctx;
      const safeOffset = buffer.duration > 0 ? this.trackOffsetSec % buffer.duration : 0;
      this.trackOffsetSec = safeOffset;
      this.trackStartCtxTime = ctx.currentTime;

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = this.shouldLoopCurrentTrack();

      const trackGain = ctx.createGain();
      trackGain.gain.setValueAtTime(0.001, ctx.currentTime);
      trackGain.gain.linearRampToValueAtTime(1.0, ctx.currentTime + 0.16);

      src.connect(trackGain);
      trackGain.connect(this.bgmDuckGain);

      src.onended = () => {
        try {
          src.disconnect();
        } catch {
          // Ignore already disconnected
        }
        try {
          trackGain.disconnect();
        } catch {
          // Ignore already disconnected
        }
        if (this.currentBgmSource !== src) return;
        this.currentBgmSource = null;
        this.currentBgmGainNode = null;
        if (!this.isBgmRunning || !this.musicEnabled || !this.isAppActive) return;

        if (this.autoNextBgm && !this.bgmRepeatOne) {
          const nextTrack = this.pickNextTrack(1);
          this.bgmTrack = nextTrack;
          this.crossfadeToActiveTrack();
          this.onTrackAutoChangeCb?.(nextTrack);
        }
      };

      src.start(ctx.currentTime, safeOffset);
      this.currentBgmSource = src;
      this.currentBgmGainNode = trackGain;
    });
  }

  /**
   * Warm Pentatonic Bassline Scheduler:
   * Adds a subtle warm bassline (low-passed triangle oscillator at ~65Hz - 110Hz)
   * running in sync with Web Audio time. Automatically cancels and stops on app background/mute.
   */
  private startBasslineScheduler() {
    this.stopBasslineScheduler();
    if (!this.ctx || !this.musicEnabled || !this.isBgmRunning) return;

    // Reset scheduled nextBassNoteTime with anti-catchup guard
    const now = this.ctx.currentTime;
    this.nextBassNoteTime = now + 0.08;
    this.bassNoteIdx = 0;

    this.bassTimerId = window.setInterval(() => {
      if (!this.ctx || !this.musicEnabled || !this.isBgmRunning || !this.bassGain) {
        this.stopBasslineScheduler();
        return;
      }

      const curTime = this.ctx.currentTime;
      // Anti-catchup burst guard: if backgrounding caused timing drift > 0.15s, reset
      if (this.nextBassNoteTime < curTime - 0.15) {
        this.nextBassNoteTime = curTime + 0.05;
      }

      // Schedule notes 0.2s into the future
      while (this.nextBassNoteTime < curTime + 0.2) {
        this.scheduleSingleBassNote(this.nextBassNoteTime);
        // Each bass step is a warm 0.75s quarter note (BPM ~80)
        this.nextBassNoteTime += 0.75;
      }
    }, 100);
  }

  private scheduleSingleBassNote(noteTime: number) {
    if (!this.ctx || !this.bassGain || !this.musicEnabled) return;

    const freq = BASSLINE_NOTE_FREQS[this.bassNoteIdx % BASSLINE_NOTE_FREQS.length];
    this.bassNoteIdx += 1;

    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, noteTime);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(160, noteTime);
    lp.Q.setValueAtTime(0.7, noteTime);

    // Warm, soft envelope under main BGM melody
    gain.gain.setValueAtTime(0.0001, noteTime);
    gain.gain.linearRampToValueAtTime(0.045, noteTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0003, noteTime + 0.68);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.bassGain);

    osc.onended = () => {
      try {
        osc.disconnect();
      } catch {}
      try {
        lp.disconnect();
      } catch {}
      try {
        gain.disconnect();
      } catch {}
    };

    osc.start(noteTime);
    osc.stop(noteTime + 0.72);
  }

  private stopBasslineScheduler() {
    if (this.bassTimerId !== null) {
      window.clearInterval(this.bassTimerId);
      this.bassTimerId = null;
    }
  }

  private stopActiveSourceNode() {
    const oldSrc = this.currentBgmSource;
    const oldGain = this.currentBgmGainNode;
    this.currentBgmSource = null;
    this.currentBgmGainNode = null;

    if (oldSrc) {
      oldSrc.onended = null;
      try {
        oldSrc.stop();
        oldSrc.disconnect();
      } catch {
        // Ignore already stopped
      }
    }
    if (oldGain) {
      try {
        oldGain.disconnect();
      } catch {
        // Ignore
      }
    }
  }

  private stopBgmSourceOnly() {
    this.isBgmRunning = false;
    this.bgmLoadSeq += 1;
    this.stopActiveSourceNode();
    this.stopBasslineScheduler();
  }

  public stopBgm() {
    this.stopBgmSourceOnly();
  }

  private getCurrentTrackElapsedSeconds(): number {
    const duration = this.getTrackDurationSecondsExact(this.activePlaybackTrack);
    if (!this.isBgmRunning || !this.ctx || !this.currentBgmSource) {
      return Math.min(duration, Math.max(0, this.pausedOffsetSec));
    }
    const raw = this.trackOffsetSec + Math.max(0, this.ctx.currentTime - this.trackStartCtxTime);
    if (duration <= 0) return 0;
    return this.shouldLoopCurrentTrack() ? raw % duration : Math.min(duration, raw);
  }

  private getTrackDurationSecondsExact(trackId: BgmTrackId): number {
    const buf = this.bgmBuffers.get(trackId);
    return buf && buf.duration > 0 ? buf.duration : DEFAULT_TRACK_DURATION_SEC;
  }

  public getTrackDurationSeconds(trackId: BgmTrackId): number {
    return Math.round(this.getTrackDurationSecondsExact(trackId));
  }

  public getPlaybackStatus(): {
    trackId: BgmTrackId;
    isPlaying: boolean;
    currentSeconds: number;
    totalSeconds: number;
    progress: number;
  } {
    const totalExact = this.getTrackDurationSecondsExact(this.bgmTrack);
    const totalSeconds = Math.max(1, Math.round(totalExact));
    const elapsed =
      this.activePlaybackTrack === this.bgmTrack ? this.getCurrentTrackElapsedSeconds() : 0;
    const currentSeconds = Math.min(totalSeconds, Math.floor(elapsed));
    const progress = totalExact > 0 ? Math.min(1, Math.max(0, elapsed / totalExact)) : 0;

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
    const totalExact = this.getTrackDurationSecondsExact(this.bgmTrack);
    const targetSec = clamped * totalExact;
    this.pausedOffsetSec = targetSec;
    this.trackOffsetSec = targetSec;
    if (this.isBgmRunning && this.musicEnabled) {
      this.startTrackPlayback(this.bgmTrack, targetSec);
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
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + duration);

    osc.connect(gain);
    gain.connect(destination);
    osc.onended = () => {
      try {
        osc.disconnect();
      } catch {}
      try {
        gain.disconnect();
      } catch {}
    };
    osc.start(now);
    osc.stop(now + duration + 0.02);

    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(freq * 0.5, now);

    subGain.gain.setValueAtTime(0.0006, now);
    subGain.gain.linearRampToValueAtTime(volume * 0.38, now + 0.006);
    subGain.gain.exponentialRampToValueAtTime(0.0005, now + duration * 0.75);

    subOsc.connect(subGain);
    subGain.connect(destination);
    subOsc.onended = () => {
      try {
        subOsc.disconnect();
      } catch {}
      try {
        subGain.disconnect();
      } catch {}
    };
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
    osc.onended = () => {
      try {
        osc.disconnect();
      } catch {}
      try {
        gain.disconnect();
      } catch {}
    };

    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  public playTap() {
    if (!this.playSfxBuffer('ui_tap', {volume: 0.58})) {
      this.playMarimbaNote(349.23, 0.065, 0.085, 0);
    }
    this.vibrate(8);
  }

  public playSheetOpen() {
    if (!this.playSfxBuffer('sheet_open', {volume: 0.58})) {
      this.playTone(310, 0.09, 'triangle', 0.065, 0, 440);
    }
  }

  public playEggKnock(step = 0) {
    const baseFreqs = [235, 275, 325];
    const base = baseFreqs[Math.min(baseFreqs.length - 1, Math.max(0, step))];
    this.playTone(base, 0.085, 'triangle', 0.14, 0, base * 0.62);
    this.playMarimbaNote(base * 1.45, 0.075, 0.095, 0.014);
    this.vibrate(18);
  }

  public playSwap() {
    if (!this.playSfxBuffer('tile_swap', {volume: 0.6})) {
      this.playMarimbaNote(293.66, 0.075, 0.075, 0);
      this.playMarimbaNote(392.0, 0.08, 0.07, 0.028);
    }
    this.vibrate(10);
  }

  public playInvalidSwap() {
    if (!this.playSfxBuffer('tile_invalid', {volume: 0.65})) {
      this.playMarimbaNote(196.0, 0.09, 0.085, 0);
      this.playMarimbaNote(164.81, 0.1, 0.08, 0.06);
    }
    this.vibrate([15, 30, 15]);
  }

  public playGemFall() {
    this.playMarimbaNote(220.0, 0.05, 0.045, 0);
  }

  /**
   * Gem Foley Synth Layer (~60-110ms):
   * Synthesizes warm tactile sound characteristics per gem material group.
   */
  private playGemMaterialFoley(gemType?: GemType) {
    const audio = this.ensureSfxBus();
    if (!audio) return;
    const {ctx, destination} = audio;
    const now = ctx.currentTime;

    if (gemType === 'acorn') {
      // Acorn / Wood: Warm wooden pitch-drop knock (triangle pitch drop 380Hz -> 180Hz)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.07);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.07, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.07);

      osc.connect(gain);
      gain.connect(destination);
      osc.onended = () => {
        try {
          osc.disconnect();
        } catch {}
        try {
          gain.disconnect();
        } catch {}
      };
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (gemType === 'amber') {
      // Honey / Water / Dew: Glassy water drop (sine pitch-bend up 400Hz -> 620Hz)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.09);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.09);

      osc.connect(gain);
      gain.connect(destination);
      osc.onended = () => {
        try {
          osc.disconnect();
        } catch {}
        try {
          gain.disconnect();
        } catch {}
      };
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (gemType === 'leaf') {
      // Leaf / Sprout / Moss: Soft leaf rustle (~50ms bandpass white noise burst)
      const bufferSize = Math.floor(ctx.sampleRate * 0.05);
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1250, now);
      bp.Q.setValueAtTime(1.4, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.048, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.05);

      whiteNoise.connect(bp);
      bp.connect(gain);
      gain.connect(destination);
      whiteNoise.onended = () => {
        try {
          whiteNoise.disconnect();
        } catch {}
        try {
          bp.disconnect();
        } catch {}
        try {
          gain.disconnect();
        } catch {}
      };

      whiteNoise.start(now);
      whiteNoise.stop(now + 0.055);
    } else {
      // Berry / Flower / Default: Round soft pop
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.08);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.08);

      osc.connect(gain);
      gain.connect(destination);
      osc.onended = () => {
        try {
          osc.disconnect();
        } catch {}
        try {
          gain.disconnect();
        } catch {}
      };
      osc.start(now);
      osc.stop(now + 0.09);
    }
  }

  public playMatch(comboStep: number, gemType?: GemType) {
    const idx = Math.min(PENTATONIC_FREQS.length - 1, Math.max(0, comboStep - 1));
    const rate = PENTATONIC_COMBO_RATES[Math.min(PENTATONIC_COMBO_RATES.length - 1, idx)];
    const freq = PENTATONIC_FREQS[idx];

    // 1. Play base match buffer with pentatonic playbackRate
    this.playSfxBuffer('match_pop', {playbackRate: rate, volume: 0.62});

    // 2. Ascending Pentatonic melody note
    this.playMarimbaNote(freq, 0.15, 0.075, 0);
    if (comboStep >= 2) {
      this.playMarimbaNote(freq * 1.25, 0.11, 0.032, 0.025);
    }

    // 3. Gem material foley layer (~60-110ms soft synth)
    this.playGemMaterialFoley(gemType);

    this.vibrate(comboStep >= 2 ? 25 : 12);
  }

  /**
   * Objective flyer token hit SFX:
   * Light, pleasant chime (~50ms) when a flying goal token lands on the HUD chip.
   * Debounced/throttled at ~60ms to avoid audio clutter when 8 tokens fly in together.
   */
  public playObjectiveTargetHit() {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastTargetHitTime < 60) return;
    this.lastTargetHitTime = now;

    this.playMarimbaNote(587.33, 0.055, 0.035, 0);
  }

  /**
   * Sequential star slam SFX on victory screen:
   * Combines a compact warm thump with the ascending star chime (`playStarChime`).
   */
  public playStarImpact(starIndex: number) {
    const level = Math.min(3, Math.max(1, Math.round(starIndex))) as 1 | 2 | 3;
    const pitchMult = level === 1 ? 1.0 : level === 2 ? 1.15 : 1.32;
    this.playWarmThump(220 * pitchMult, 90, 0.08, 0.09, 'triangle', 0);
    this.playStarChime(level);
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
    osc.onended = () => {
      try {
        osc.disconnect();
      } catch {}
      try {
        lp.disconnect();
      } catch {}
      try {
        gain.disconnect();
      } catch {}
    };

    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  public playSpecialCreate(comboStep = 1) {
    const pitchMult = Math.pow(1.06, Math.min(4, Math.max(0, comboStep - 1)));
    if (!this.playSfxBuffer('special_trigger', {playbackRate: pitchMult, volume: 0.66})) {
      this.playWarmThump(150 * pitchMult, 58, 0.13, 0.12, 'sine');
      this.playMarimbaNote(392.0 * pitchMult, 0.12, 0.095, 0);
      this.playMarimbaNote(493.88 * pitchMult, 0.14, 0.095, 0.05);
      this.playMarimbaNote(587.33 * pitchMult, 0.18, 0.09, 0.1);
    }
    this.vibrate(25);
  }

  public playBombBlast(comboStep = 1) {
    const pitchMult = Math.pow(1.06, Math.min(4, Math.max(0, comboStep - 1)));
    if (!this.playSfxBuffer('special_trigger', {playbackRate: pitchMult * 0.94, volume: 0.72})) {
      this.playWarmThump(140 * pitchMult, 44, 0.145, 0.2, 'triangle');
      this.playTone(145 * pitchMult, 0.22, 'triangle', 0.14, 0, 58 * pitchMult);
      this.playTone(200 * pitchMult, 0.14, 'sine', 0.1, 0.015, 86 * pitchMult);
    }
    this.vibrate(25);
  }

  public playRainbowBurst() {
    if (!this.playSfxBuffer('special_trigger', {playbackRate: 1.04, volume: 0.7})) {
      this.playWarmThump(130, 48, 0.15, 0.18, 'sine');
      const notes = [329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
      notes.forEach((n, i) => {
        this.playMarimbaNote(n, 0.18, 0.085, i * 0.042);
      });
    }
    this.vibrate([20, 20, 35]);
  }

  /**
   * In-game star-threshold progress chime (also used by `playStarImpact` on victory).
   */
  public playStarChime(starLevel: 1 | 2 | 3) {
    if (starLevel === 1) {
      this.playMarimbaNote(523.25, 0.11, 0.085, 0);
      this.playMarimbaNote(659.25, 0.16, 0.09, 0.055);
    } else if (starLevel === 2) {
      this.playMarimbaNote(587.33, 0.11, 0.085, 0);
      this.playMarimbaNote(783.99, 0.17, 0.095, 0.055);
    } else {
      this.playMarimbaNote(523.25, 0.1, 0.075, 0);
      this.playMarimbaNote(659.25, 0.11, 0.075, 0.05);
      this.playMarimbaNote(783.99, 0.2, 0.075, 0.1);
    }
    this.vibrate(14);
  }

  public playCoinGain() {
    this.playMarimbaNote(440.0, 0.11, 0.085, 0);
    this.playMarimbaNote(587.33, 0.15, 0.09, 0.06);
    this.vibrate(12);
  }

  public playBonusPop(bonusStep = 0) {
    const step = Math.min(12, Math.max(0, bonusStep));
    const pitchMult = Math.pow(1.07, step);
    const note = 293.66 * pitchMult;
    this.playMarimbaNote(note, 0.1, 0.072, 0);
    if (step >= 3) {
      this.playMarimbaNote(note * 1.25, 0.08, 0.032, 0.018);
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
    if (!this.playSfxBuffer('level_win', {volume: 0.72})) {
      const melody = [392.0, 493.88, 587.33, 659.25, 587.33, 659.25];
      const times = [0, 0.085, 0.17, 0.26, 0.39, 0.5];
      melody.forEach((n, i) => this.playMarimbaNote(n, 0.24, 0.1, times[i]));
    }
    this.vibrate([25, 40, 25, 40, 50]);
  }

  public playDefeat() {
    if (!this.playSfxBuffer('level_fail', {volume: 0.7})) {
      this.playMarimbaNote(329.63, 0.18, 0.085, 0);
      this.playMarimbaNote(261.63, 0.24, 0.085, 0.18);
    }
    this.vibrate([40, 40, 40]);
  }
}

export const soundEngine = new SoundEngine();
