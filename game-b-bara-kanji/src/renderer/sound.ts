import { GridState } from '../engine/types';

export class WafuSound {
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
    // ペンタトニック（ヨナ抜き音階）ベースで和風レトロ感！
    switch (sound) {
      case 'MOVE':
        this.tone(293, 0.05, 'triangle', 0.055, 0, 330);
        break;
      case 'PUSH':
        this.tone(196, 0.08, 'square', 0.045, 0, 146);
        break;
      case 'MERGE':
        this.tone(392, 0.09, 'triangle', 0.09, 0);
        this.tone(523, 0.09, 'triangle', 0.09, 0.06);
        this.tone(659, 0.16, 'sine', 0.1, 0.12);
        break;
      case 'SPLIT':
        this.tone(659, 0.06, 'triangle', 0.08, 0, 392);
        this.tone(440, 0.09, 'triangle', 0.07, 0.05);
        break;
      case 'EFFECT':
        this.tone(587, 0.12, 'sine', 0.08, 0);
        this.tone(784, 0.16, 'sine', 0.09, 0.08);
        break;
      case 'UNDO':
        this.tone(330, 0.07, 'triangle', 0.06, 0, 220);
        break;
      case 'BLOCKED':
        this.tone(130, 0.06, 'square', 0.04, 0, 100);
        break;
      case 'WIN':
        this.tone(523, 0.1, 'triangle', 0.1, 0);
        this.tone(587, 0.1, 'triangle', 0.1, 0.08);
        this.tone(784, 0.12, 'triangle', 0.1, 0.16);
        this.tone(1046, 0.3, 'sine', 0.12, 0.26);
        break;
      default:
        break;
    }
  }
}
