import { eventBridge } from '../game/core/EventBridge';

type SoundName =
  | 'jump'
  | 'dash'
  | 'collect'
  | 'drop'
  | 'correct'
  | 'incorrect'
  | 'portal'
  | 'interact'
  | 'footstep'
  | 'land'
  | 'victory';

class AudioManager {
  private context: AudioContext | null = null;
  private musicTimer: number | null = null;
  private master?: GainNode;
  private musicBus?: GainNode;
  private volume = 0.55;
  private muted = false;

  constructor() {
    try {
      const prefs = JSON.parse(localStorage.getItem('family-quest-audio') ?? '{}');
      if (Number.isFinite(prefs.volume)) this.volume = Math.min(1, Math.max(0, prefs.volume));
      this.muted = prefs.muted === true;
    } catch { /* Storage can be unavailable. */ }
  }

  private applyVolume(): void {
    if (!this.master || !this.context) return;
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.context.currentTime, 0.008);
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!window.AudioContext) return;
    if (!this.context) {
      try {
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.gain.value = this.muted ? 0 : this.volume;
        this.master.connect(this.context.destination);
      } catch { return; }
    }
    if (this.context.state === 'suspended') void this.context.resume().catch(() => undefined);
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

    if (name === 'footstep') {
      this.tone(115, 65, 0.045, 'triangle', 0.045);
      return;
    }
    if (name === 'land') {
      this.tone(140, 52, 0.09, 'sine', 0.11);
      return;
    }
    if (name === 'victory') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        window.setTimeout(() => this.tone(freq, freq * 1.02, 0.36, 'triangle', 0.13), idx * 120);
      });
      return;
    }

    const recipes: Record<Exclude<SoundName, 'footstep' | 'land' | 'victory'>, [number, number, number, OscillatorType, number]> = {
      jump: [260, 540, 0.13, 'sine', 0.14],
      dash: [220, 75, 0.16, 'sawtooth', 0.11],
      collect: [480, 960, 0.18, 'triangle', 0.15],
      drop: [280, 150, 0.12, 'triangle', 0.13],
      correct: [440, 880, 0.32, 'triangle', 0.15],
      incorrect: [175, 90, 0.28, 'sawtooth', 0.11],
      portal: [220, 880, 0.65, 'sine', 0.15],
      interact: [420, 580, 0.09, 'sine', 0.12],
    };
    const [start, end, duration, type, gainLevel] = recipes[name];
    this.tone(start, end, duration, type, gainLevel);

    if (name === 'collect') {
      window.setTimeout(() => this.tone(720, 1080, 0.16, 'sine', 0.1), 70);
    } else if (name === 'correct') {
      window.setTimeout(() => this.tone(659.25, 987.77, 0.28, 'sine', 0.13), 120);
    } else if (name === 'portal') {
      window.setTimeout(() => this.tone(330, 1320, 0.55, 'triangle', 0.1), 90);
    }
  }

  startMusic(customNotes?: number[]): void {
    this.unlock();
    if (customNotes) this.stopMusic();
    if (this.musicTimer !== null) return;
    if (!this.context || !this.master) return;
    this.musicBus = this.context.createGain();
    this.musicBus.connect(this.master);
    let index = 0;
    const notes = customNotes ?? [110, 138.59, 164.81, 138.59, 123.47, 164.81, 185, 146.83];
    const pulse = () => {
      if (!this.muted) {
        const root = notes[index % notes.length];
        const next = notes[(index + 1) % notes.length];
        index += 1;
        this.tone(root, next, 1.35, 'sine', 0.024, 900);
        if (index % 2 === 0) {
          this.tone(root * 0.5, root * 0.5, 1.8, 'triangle', 0.018, 420);
        }
      }
    };
    pulse();
    this.musicTimer = window.setInterval(pulse, 1350);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
    this.musicBus?.disconnect();
    this.musicBus = undefined;
  }

  private tone(start: number, end: number, duration: number, type: OscillatorType, level: number, filterHz?: number): void {
    const output = filterHz ? this.musicBus : this.master;
    if (!this.context || !output || this.muted || document.hidden) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(start, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, end), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, level), now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    if (filterHz) {
      const filter = this.context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterHz, now);
      oscillator.connect(filter).connect(gain).connect(output);
    } else {
      oscillator.connect(gain).connect(output);
    }
    oscillator.start(now);
    oscillator.stop(now + duration + 0.03);
  }

  private publish(): void {
    this.applyVolume();
    try { localStorage.setItem('family-quest-audio', JSON.stringify(this.getState())); } catch { /* Session only. */ }
    eventBridge.emit('audio:changed', this.getState());
  }
}

export const audioManager = new AudioManager();
