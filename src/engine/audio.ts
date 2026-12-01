/**
 * Zero-dependency Web Audio API procedural sound & ambient music engine + Haptics.
 */
class NeonAudioEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private musicEnabled = false;
  private vibrationEnabled = true;
  private musicInterval: number | null = null;
  private musicStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public syncSettings(sound: boolean, music: boolean, vibration: boolean) {
    this.soundEnabled = sound;
    this.vibrationEnabled = vibration;
    if (music !== this.musicEnabled) {
      this.musicEnabled = music;
      if (music) {
        this.startMusicLoop();
      } else {
        this.stopMusicLoop();
      }
    }
  }

  public vibrate(pattern: number | number[]) {
    if (!this.vibrationEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore unsupported environments
      }
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume: number = 0.08,
    endFreq?: number,
    delay: number = 0
  ) {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick() {
    this.playTone(620, 0.06, 'triangle', 0.06, 780);
  }

  public playTraceStep(stepIndex: number) {
    // Ascending pentatonic pitch progression as path grows
    const scale = [330, 392, 440, 493.88, 587.33, 659.25, 783.99, 880];
    const freq = scale[stepIndex % scale.length];
    this.playTone(freq, 0.09, 'sine', 0.065, freq * 1.04);
    this.vibrate(10);
  }

  public playBacktrack() {
    this.playTone(420, 0.06, 'sine', 0.045, 310);
  }

  public playWaypoint() {
    this.playTone(587.33, 0.12, 'triangle', 0.08, 880);
    this.playTone(880, 0.16, 'sine', 0.08, 1174.66, 0.07);
    this.vibrate([15, 25, 20]);
  }

  public playWrongMove() {
    this.playTone(170, 0.16, 'sawtooth', 0.075, 110);
    this.playTone(135, 0.18, 'square', 0.04, 95, 0.05);
    this.vibrate([30, 25, 45]);
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.24, 'triangle', 0.085, n * 1.01, idx * 0.08);
    });
    this.vibrate([20, 30, 20, 40, 60]);
  }

  public playLevelUnlock() {
    this.playTone(440, 0.12, 'sine', 0.07, 660);
    this.playTone(660, 0.2, 'triangle', 0.075, 990, 0.08);
  }

  public playBooster() {
    this.playTone(480, 0.1, 'sine', 0.07, 960);
    this.playTone(720, 0.14, 'triangle', 0.06, 1240, 0.06);
  }

  public startMusicLoop() {
    if (this.musicInterval !== null || !this.musicEnabled) return;
    const progression = [146.83, 174.61, 220.0, 261.63, 220.0, 174.61, 196.0, 246.94];
    this.musicInterval = window.setInterval(() => {
      if (!this.musicEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      const note = progression[this.musicStep % progression.length];
      this.musicStep++;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.024, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.68);
    }, 550);
  }

  public stopMusicLoop() {
    if (this.musicInterval !== null) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}

export const audioEngine = new NeonAudioEngine();
