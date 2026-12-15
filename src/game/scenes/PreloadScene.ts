import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import { createGameTextures } from '../utils/createTextures';

export class PreloadScene extends Phaser.Scene {
  constructor() { super('PreloadScene'); }

  preload(): void {
    const bar = this.add.graphics();
    this.add.text(GAME_WIDTH / 2, 302, 'ĐANG KHỞI ĐỘNG TRẠM NGHIÊN CỨU', {
      fontFamily: 'Arial', fontSize: '22px', color: '#a5f3fc', letterSpacing: 3,
    }).setOrigin(0.5);
    this.load.on('progress', (value: number) => {
      bar.clear();
      bar.fillStyle(0x111827).fillRoundedRect(390, 350, 500, 16, 8);
      bar.fillStyle(COLORS.cyan).fillRoundedRect(394, 354, 492 * value, 8, 4);
    });
    this.load.image('station-bg', '/assets/backgrounds/neon-research-station.png');
    this.load.image('level-1-bg', '/assets/backgrounds/thanh-pho-chuyen-minh.png');
    this.load.image('level-3-bg', '/assets/backgrounds/khu-pho-ket-noi.png');
    this.load.image('level-4-bg', '/assets/backgrounds/thanh-pho-tuong-lai.png');
  }

  create(): void {
    createGameTextures(this);
    this.cameras.main.fadeOut(180, 3, 7, 18);
    this.time.delayedCall(190, () => this.scene.start('MainMenuScene'));
  }
}
