import type { HudState } from '../types/game';
import type { JourneyOptions } from '../../services/gameSessionService';
import type { GraphicsQuality } from '../../services/graphicsSettings';

type GameEvents = {
  'hud:update': HudState;
  'hud:hide': undefined;
  'ui:pause': undefined;
  'ui:resume': undefined;
  'ui:settings': undefined;
  'ui:fullscreen': undefined;
  'ui:nickname': { initialValue: string };
  'ui:overlay': { open: boolean };
  'game:nickname': JourneyOptions;
  'ui:leaderboard': undefined;
  'audio:changed': { volume: number; muted: boolean };
  'graphics:changed': { quality: GraphicsQuality };
};

type Handler<T> = (payload: T) => void;

class EventBridge {
  private readonly target = new EventTarget();

  emit<K extends keyof GameEvents>(event: K, payload: GameEvents[K]): void {
    this.target.dispatchEvent(new CustomEvent(String(event), { detail: payload }));
  }

  on<K extends keyof GameEvents>(event: K, handler: Handler<GameEvents[K]>): () => void {
    const listener = (value: Event) => handler((value as CustomEvent<GameEvents[K]>).detail);
    this.target.addEventListener(String(event), listener);
    return () => this.target.removeEventListener(String(event), listener);
  }
}

export const eventBridge = new EventBridge();
