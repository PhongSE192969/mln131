import Phaser from 'phaser';
import { COLORS } from '../config/constants';

export class BootScene extends Phaser.Scene {
  constructor() { super('BootScene'); }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.background);
    this.registry.set('score', 0);
    this.registry.set('tutorialSeen', false);
    this.scene.start('PreloadScene');
  }
}
