import { GridState } from '../engine/types';

export class NotebookSound {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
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
        this.tone(240, 0.05, 'triangle', 0.05, 0, 280);
        break;
      case 'PUSH':
        this.tone(180, 0.08, 'triangle', 0.06, 0, 140);
        break;
      case 'RULE':
        this.tone(440, 0.1, 'sine', 0.08, 0);
        this.tone(660, 0.16, 'sine', 0.09, 0.06);
        break;
      case 'SINK':
        this.tone(300, 0.18, 'sine', 0.08, 0, 95);
        break;
      case 'CONFIRM':
        this.tone(523, 0.09, 'sine', 0.09, 0);
        this.tone(659, 0.09, 'sine', 0.09, 0.07);
        this.tone(784, 0.1, 'sine', 0.1, 0.14);
        this.tone(1046, 0.25, 'sine', 0.11, 0.22);
        break;
      case 'UNDO':
        this.tone(320, 0.07, 'triangle', 0.05, 0, 210);
        break;
      case 'BLOCKED':
        this.tone(115, 0.06, 'square', 0.035, 0, 95);
        break;
      case 'WIN':
        this.tone(494, 0.1, 'triangle', 0.09, 0);
        this.tone(659, 0.1, 'triangle', 0.09, 0.09);
        this.tone(784, 0.12, 'triangle', 0.1, 0.18);
        this.tone(988, 0.28, 'sine', 0.11, 0.27);
        break;
      default:
        break;
    }
  }
}
