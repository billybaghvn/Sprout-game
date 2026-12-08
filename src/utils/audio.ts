class SoundEngine {
  private ctx: AudioContext | null = null;
  private filter: BiquadFilterNode | null = null;
  public soundEnabled = true;
  public hapticsEnabled = true;

  private ensureContext(): {ctx: AudioContext; destination: AudioNode} | null {
    if (!this.soundEnabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      // Warm lowpass filter to round off any harsh upper harmonics
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.setValueAtTime(1450, this.ctx.currentTime);
      this.filter.Q.setValueAtTime(0.6, this.ctx.currentTime);
      this.filter.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return {ctx: this.ctx, destination: this.filter ?? this.ctx.destination};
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
    const audio = this.ensureContext();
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
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + duration);

    osc.connect(gain);
    gain.connect(destination);

    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  public playTap() {
    this.playTone(420, 0.065, 'sine', 0.08, 0, 500);
    this.vibrate(8);
  }

  public playSwap() {
    this.playTone(340, 0.085, 'sine', 0.085, 0, 420);
    this.vibrate(10);
  }

  public playInvalidSwap() {
    // Soft low wooden thud instead of harsh sawtooth buzz
    this.playTone(210, 0.1, 'triangle', 0.08, 0, 155);
    this.playTone(165, 0.11, 'sine', 0.07, 0.06, 130);
    this.vibrate([15, 30, 15]);
  }

  public playMatch(comboStep: number) {
    // Warm pentatonic marimba climb: C4/C5 register
    const scale = [392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0, 987.77];
    const idx = Math.min(scale.length - 1, Math.max(0, comboStep - 1));
    const base = scale[idx];
    this.playTone(base, 0.17, 'triangle', 0.11);
    this.playTone(base * 1.5, 0.13, 'sine', 0.055, 0.025);
    this.vibrate(14);
  }

  public playSpecialCreate() {
    this.playTone(523.25, 0.13, 'triangle', 0.11, 0);
    this.playTone(659.25, 0.15, 'triangle', 0.11, 0.055);
    this.playTone(783.99, 0.22, 'sine', 0.1, 0.11);
    this.vibrate(25);
  }

  public playBombBlast() {
    // Deep cozy thump using triangle + sine sub-drop
    this.playTone(150, 0.24, 'triangle', 0.15, 0, 56);
    this.playTone(220, 0.16, 'sine', 0.11, 0.02, 92);
    this.vibrate([30, 20, 40]);
  }

  public playRainbowBurst() {
    const notes = [440.0, 523.25, 659.25, 783.99, 880.0, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.2, 'sine', 0.095, i * 0.045);
    });
    this.vibrate([20, 20, 35]);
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
      const notes = [440.0, 523.25, 659.25, 880.0];
      notes.forEach((n, i) => this.playTone(n, 0.22, 'triangle', 0.11, i * 0.07));
      this.vibrate([20, 30, 30]);
    }
  }

  public playVictory() {
    const melody = [440.0, 523.25, 659.25, 880.0, 783.99, 880.0];
    const times = [0, 0.09, 0.18, 0.28, 0.42, 0.54];
    melody.forEach((n, i) => this.playTone(n, 0.28, 'triangle', 0.11, times[i]));
    this.vibrate([25, 40, 25, 40, 50]);
  }

  public playDefeat() {
    this.playTone(349.23, 0.2, 'sine', 0.1, 0, 311.13);
    this.playTone(293.66, 0.25, 'sine', 0.1, 0.18, 220.0);
    this.vibrate([40, 40, 40]);
  }
}

export const soundEngine = new SoundEngine();
