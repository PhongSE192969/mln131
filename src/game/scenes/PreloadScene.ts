import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import { createGameTextures } from '../utils/createTextures';

export class PreloadScene extends Phaser.Scene {
  private fontsReady?: Promise<unknown>;

  constructor() { super('PreloadScene'); }

  preload(): void {
    const fonts = ['700 16px "Chakra Petch"', '400 16px "Be Vietnam Pro"', '700 16px "Be Vietnam Pro"'];
    this.fontsReady = Promise.race([
      Promise.allSettled(fonts.map(font => document.fonts.load(font, 'Thành phố tri thức Ữ đ ă'))),
      new Promise(resolve => setTimeout(resolve, 1200)),
    ]);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x020617);
    const frame = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 620, 180, 0x07111f, 0.94).setStrokeStyle(1.5, COLORS.cyan, 0.55);
    frame.setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, 304, 'KHỞI ĐỘNG HỆ THỐNG TRI THỨC', {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '22px', fontStyle: 'bold', color: '#a5f3fc', letterSpacing: 3,
    }).setOrigin(0.5);

    const pctText = this.add.text(GAME_WIDTH / 2, 396, '0%', {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '14px', color: '#67e8f9',
    }).setOrigin(0.5);

    const bar = this.add.graphics();
    this.load.on('progress', (value: number) => {
      bar.clear();
      bar.fillStyle(0x0f172a).fillRoundedRect(390, 348, 500, 18, 9);
      bar.lineStyle(1, COLORS.cyan, 0.5).strokeRoundedRect(390, 348, 500, 18, 9);
      bar.fillStyle(COLORS.cyan).fillRoundedRect(394, 352, Math.max(8, 492 * value), 10, 5);
      pctText.setText(`${Math.round(value * 100)}%`);
    });

    this.load.image('station-bg', '/assets/backgrounds/neon-research-station.webp');
    this.load.image('level-1-bg', '/assets/backgrounds/thanh-pho-chuyen-minh.webp');
    this.load.image('level-3-bg', '/assets/backgrounds/khu-pho-ket-noi.webp');
    this.load.image('level-4-bg', '/assets/backgrounds/thanh-pho-tuong-lai.webp');
  }

  create(): void {
    const keys = ['station-bg', 'level-1-bg', 'level-3-bg', 'level-4-bg'];
    const available = keys.find(key => this.textures.exists(key));
    if (!available) {
      this.add.text(640, 465, 'Không tải được ảnh nền. Nhấn vào đây để tải lại.', {
        fontFamily: 'Arial', fontSize: '20px', color: '#fef3c7',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true }).once('pointerup', () => location.reload());
      return;
    }
    for (const key of keys) {
      if (!this.textures.exists(key)) {
        this.textures.addImage(key, this.textures.get(available).getSourceImage() as HTMLImageElement);
        console.warn('Dùng ảnh nền dự phòng cho', key);
      }
    }
    createGameTextures(this);
    void this.fontsReady?.then(() => {
      if (!this.scene?.isActive()) return;
      this.cameras.main.fadeOut(180, 3, 7, 18);
      this.time.delayedCall(190, () => this.scene.start('MainMenuScene'));
    });
  }
}
