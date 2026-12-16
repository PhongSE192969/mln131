export type Action = 'left' | 'right' | 'jump' | 'dash' | 'interact' | 'drop' | 'hint' | 'pause';

// A pointer and a keyboard key may hold the same action independently.
// Keep taps between two Phaser updates, even if the finger is already up.
class GameControls {
  private held = new Map<string, Action>();
  private queued = new Set<Action>();

  press(source: string, action: Action) {
    if (this.held.has(source)) return;
    if (!this.down(action) && action !== 'left' && action !== 'right') this.queued.add(action);
    this.held.set(source, action);
  }

  release(source: string) {
    this.held.delete(source);
  }

  releaseTouch(action: Action) {
    for (const [source, held] of this.held) {
      if (source.startsWith('touch-') && held === action) this.release(source);
    }
  }

  down(action: Action) {
    for (const value of this.held.values()) if (value === action) return true;
    return false;
  }

  consume(action: Action) {
    return this.queued.delete(action);
  }

  clear() {
    this.held.clear();
    this.queued.clear();
  }
}

export const controls = new GameControls();
