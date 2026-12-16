import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './constants';
import { BootScene } from '../scenes/BootScene';
import { PreloadScene } from '../scenes/PreloadScene';
import { MainMenuScene } from '../scenes/MainMenuScene';
import { TutorialScene } from '../scenes/TutorialScene';
import { IntroCinematicScene } from '../scenes/IntroCinematicScene';
import { GameScene } from '../scenes/GameScene';
import { PauseScene } from '../scenes/PauseScene';
import { ResultScene } from '../scenes/ResultScene';
import { LevelSummaryScene } from '../scenes/LevelSummaryScene';
import { KnowledgeReviewScene } from '../scenes/KnowledgeReviewScene';
import { JourneyStartScene } from '../scenes/JourneyStartScene';

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  parent: 'game-root',
  backgroundColor: '#030712',
  // React owns touches outside the canvas. A HUD button can disappear mid-press.
  input: { windowEvents: false },
  render: { antialias: true, pixelArt: false, roundPixels: true },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: GAME_WIDTH, height: GAME_HEIGHT },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 0 }, debug: false, fps: 60, fixedStep: true },
  },
  scene: [BootScene, PreloadScene, MainMenuScene, IntroCinematicScene, TutorialScene, JourneyStartScene, GameScene, PauseScene, LevelSummaryScene, ResultScene, KnowledgeReviewScene],
  audio: { noAudio: true }, // AudioManager owns the sole Web Audio context.
  banner: false,
};
