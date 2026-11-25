class SoundFX {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      this.muted = localStorage.getItem('cerdasgerak_muted') === 'true';
    } catch {
      this.muted = false;
    }
  }

  private getCtx(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem('cerdasgerak_muted', String(this.muted));
    } catch {
      // ignore storage errors
    }
    return this.muted;
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.14, delay = 0) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCorrect() {
    this.tone(523.25, 0.14, 'triangle', 0.16, 0);
    this.tone(659.25, 0.14, 'triangle', 0.16, 0.08);
    this.tone(783.99, 0.24, 'triangle', 0.18, 0.16);
  }

  playWrong() {
    this.tone(240, 0.18, 'sawtooth', 0.09, 0);
    this.tone(185, 0.26, 'sawtooth', 0.09, 0.14);
  }

  playTick() {
    this.tone(880, 0.05, 'sine', 0.06, 0);
  }

  playLock() {
    this.tone(620, 0.09, 'sine', 0.11, 0);
  }

  playFlip() {
    this.tone(420, 0.07, 'sine', 0.09, 0);
  }

  playDice() {
    for (let i = 0; i < 5; i++) {
      this.tone(280 + i * 55, 0.05, 'square', 0.05, i * 0.055);
    }
  }

  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => this.tone(n, 0.22, 'triangle', 0.16, idx * 0.1));
  }
}

export const soundFX = new SoundFX();
