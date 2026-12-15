import { eventBridge } from '../game/core/EventBridge';

type SoundName = 'jump' | 'dash' | 'collect' | 'drop' | 'correct' | 'incorrect' | 'portal' | 'interact';

class AudioManager {
  private context: AudioContext | null = null;
  private musicTimer: number | null = null;
  private volume = 0.55;
  private muted = false;

  unlock(): void {
    if (!this.context) this.context = new AudioContext();
    if (this.context.state === 'suspended') void this.context.resume();
  }

  setVolume(value: number): void {
    this.volume = Math.min(1, Math.max(0, value));
    this.publish();
  }

  setMuted(value: boolean): void {
    this.muted = value;
    this.publish();
  }

  getState(): { volume: number; muted: boolean } {
    return { volume: this.volume, muted: this.muted };
  }

  play(name: SoundName): void {
    this.unlock();
    if (!this.context || this.muted) return;
    const recipes: Record<SoundName, [number, number, number, OscillatorType]> = {
      jump: [260, 520, 0.12, 'sine'],
      dash: [160, 70, 0.16, 'sawtooth'],
      collect: [460, 920, 0.18, 'sine'],
      drop: [260, 150, 0.12, 'triangle'],
      correct: [440, 880, 0.4, 'sine'],
      incorrect: [180, 95, 0.28, 'square'],
      portal: [220, 1100, 0.7, 'sine'],
      interact: [380, 520, 0.09, 'sine'],
    };
    const [start, end, duration, type] = recipes[name];
    this.tone(start, end, duration, type, 0.16);
    if (name === 'correct') window.setTimeout(() => this.tone(660, 990, 0.25, 'sine', 0.12), 130);
  }

  startMusic(customNotes?: number[]): void {
    this.unlock();
    if (customNotes) this.stopMusic();
    if (this.musicTimer !== null) return;
    let index = 0;
    const notes = customNotes ?? [110, 138.59, 164.81, 138.59, 123.47, 164.81, 185, 146.83];
    const pulse = () => {
      if (!this.muted) this.tone(notes[index++ % notes.length], notes[(index + 1) % notes.length], 1.25, 'sine', 0.025);
    };
    pulse();
    this.musicTimer = window.setInterval(pulse, 1350);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  private tone(start: number, end: number, duration: number, type: OscillatorType, level: number): void {
    if (!this.context) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(start, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, end), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, level * this.volume), now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.03);
  }

  private publish(): void {
    eventBridge.emit('audio:changed', this.getState());
  }
}

export const audioManager = new AudioManager();
