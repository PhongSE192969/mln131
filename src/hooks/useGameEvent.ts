import { useEffect } from 'react';
import { eventBridge } from '../game/core/EventBridge';

export function useGameEvent<T>(event: Parameters<typeof eventBridge.on>[0], handler: (payload: T) => void): void {
  useEffect(() => eventBridge.on(event, handler as never), [event, handler]);
}
