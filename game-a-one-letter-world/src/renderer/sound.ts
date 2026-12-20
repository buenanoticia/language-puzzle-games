import { GridState } from '../engine/types';

export class RetroSound {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private beep(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.08,
    delay = 0,
    endFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  public play(sound: GridState['lastSound']): void {
    switch (sound) {
      case 'MOVE':
        this.beep(260, 0.055, 'triangle', 0.06, 0, 320);
        break;
      case 'PUSH':
        this.beep(170, 0.08, 'square', 0.05, 0, 120);
        break;
      case 'PICK':
        this.beep(520, 0.07, 'sine', 0.08, 0, 680);
        this.beep(780, 0.09, 'sine', 0.07, 0.06);
        break;
      case 'TRANSFORM':
        this.beep(440, 0.08, 'triangle', 0.09, 0);
        this.beep(554, 0.08, 'triangle', 0.09, 0.06);
        this.beep(659, 0.14, 'triangle', 0.09, 0.12);
        break;
      case 'SWAP':
        this.beep(380, 0.07, 'square', 0.06, 0, 580);
        this.beep(580, 0.09, 'square', 0.06, 0.07, 740);
        break;
      case 'CUT':
        this.beep(700, 0.06, 'sawtooth', 0.05, 0, 240);
        this.beep(520, 0.1, 'triangle', 0.08, 0.06);
        break;
      case 'BREAK':
        this.beep(140, 0.14, 'sawtooth', 0.09, 0, 55);
        break;
      case 'UNDO':
        this.beep(360, 0.07, 'triangle', 0.06, 0, 220);
        break;
      case 'BLOCKED':
        this.beep(120, 0.06, 'square', 0.04, 0, 95);
        break;
      case 'WIN':
        this.beep(523, 0.1, 'triangle', 0.1, 0);
        this.beep(659, 0.1, 'triangle', 0.1, 0.09);
        this.beep(784, 0.1, 'triangle', 0.1, 0.18);
        this.beep(1046, 0.28, 'triangle', 0.11, 0.27);
        break;
      default:
        break;
    }
  }
}
