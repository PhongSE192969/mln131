export type TouchMode = 'auto' | 'on' | 'off';
const key = 'family-quest-touch';

export function readTouchMode(): TouchMode {
  try {
    const mode = localStorage.getItem(key);
    if (mode === 'on' || mode === 'off') return mode;
  } catch { /* Private browsing may restrict storage. */ }
  return 'auto';
}

export function detectsTouch() {
  return typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches);
}

let current = readTouchMode();
export const touchSettings = {
  mode: () => current,
  enabled: () => current === 'on' || (current === 'auto' && detectsTouch()),
  set(mode: TouchMode) {
    current = mode;
    try { localStorage.setItem(key, mode); } catch { /* Keep in memory. */ }
  },
};
