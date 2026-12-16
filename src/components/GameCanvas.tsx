import { memo, useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { gameConfig } from '../game/config/gameConfig';

export const GameCanvas = memo(function GameCanvas() {
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!gameRef.current) gameRef.current = new Phaser.Game(gameConfig);
    const parent = document.getElementById('game-root')!;
    const observer = new ResizeObserver(() => {
      const game = gameRef.current;
      if (game?.isBooted) game.scale.refresh();
    });
    observer.observe(parent);
    return () => {
      observer.disconnect();
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return <div id="game-root" className="absolute inset-0 overflow-hidden" aria-label="Family Quest game canvas" />;
});
