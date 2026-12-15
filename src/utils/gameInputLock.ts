let lockCount = 0;

function gameRoot(): HTMLElement | null {
  return document.getElementById('game-root');
}

export function lockGameInput(): void {
  lockCount += 1;
  const root = gameRoot();
  if (root) root.style.pointerEvents = 'none';
}

export function unlockGameInput(): void {
  lockCount = Math.max(0, lockCount - 1);
  window.setTimeout(() => {
    if (lockCount === 0) {
      const root = gameRoot();
      if (root) root.style.pointerEvents = 'auto';
    }
  }, 120);
}
