import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { gameConfig } from '../game/config/gameConfig';

export function GameCanvas() {
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!gameRef.current) gameRef.current = new Phaser.Game(gameConfig);
    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return <div id="game-root" className="absolute inset-0 overflow-hidden" aria-label="Family Quest game canvas" />;
}
