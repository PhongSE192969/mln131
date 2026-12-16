import { detectsTouch } from './touchSettings';
import { eventBridge } from '../game/core/EventBridge';

export type GraphicsQuality = 'high' | 'medium' | 'low';

const STORAGE_KEY = 'family-quest-graphics';

class GraphicsSettings {
  private quality: GraphicsQuality = this.load();

  private load(): GraphicsQuality {
    try {
      const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      if (saved === 'low' || saved === 'medium' || saved === 'high') return saved;
    } catch { /* Use the capability preset. */ }
    if (!detectsTouch()) return 'high';
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    return (memory && memory <= 4) || navigator.hardwareConcurrency <= 4 ? 'low' : 'medium';
  }

  getQuality(): GraphicsQuality {
    return this.quality;
  }

  isHigh(): boolean {
    return this.quality === 'high';
  }

  setQuality(quality: GraphicsQuality): void {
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
