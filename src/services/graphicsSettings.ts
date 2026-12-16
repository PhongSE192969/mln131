import { eventBridge } from '../game/core/EventBridge';

export type GraphicsQuality = 'high' | 'medium' | 'low';

const STORAGE_KEY = 'family-quest-graphics';

class GraphicsSettings {
  private quality: GraphicsQuality = this.load();

  private load(): GraphicsQuality {
    try {
      const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      return saved === 'low' || saved === 'medium' ? saved : 'high';
    } catch {
      return 'high';
    }
  }

  getQuality(): GraphicsQuality {
    return this.quality;
  }

  isHigh(): boolean {
    return this.quality === 'high';
  }

  setQuality(quality: GraphicsQuality): void {
    if (quality === this.quality) return;
    this.quality = quality;
    try {
      localStorage.setItem(STORAGE_KEY, quality);
    } catch {
      // Ignore storage errors in restricted environments
    }
    eventBridge.emit('graphics:changed', { quality });
  }
}

export const graphicsSettings = new GraphicsSettings();
