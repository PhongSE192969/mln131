import Phaser from 'phaser';
import { audioManager } from '../../services/AudioManager';
import { eventBridge } from '../core/EventBridge';
import { addButton, addSceneBackdrop } from './SceneUi';
import type { JourneyOptions } from '../../services/gameSessionService';

export class TutorialScene extends Phaser.Scene {
  constructor() { super('TutorialScene'); }

  create({ nickname, mode = 'practice' }: Partial<JourneyOptions> = {}): void {
    eventBridge.emit('hud:hide', undefined);
    addSceneBackdrop(this);
    this.add.text(640, 80, 'HUẤN LUYỆN ĐẶC VỤ', { fontFamily: 'Arial', fontSize: '34px', fontStyle: 'bold', color: '#e0f2fe', letterSpacing: 4 }).setOrigin(0.5);
    this.add.text(640, 122, 'Làm chủ bộ giáp trước khi vào trạm', { fontFamily: 'Arial', fontSize: '16px', color: '#94a3b8' }).setOrigin(0.5);
    const cards = [
      ['A / D  •  ← / →', 'Di chuyển'],
      ['W  •  SPACE', 'Nhảy • giữ để nhảy cao hơn'],
      ['SHIFT', 'Lướt nhanh • cần thời gian hồi'],
      ['E', 'Tương tác • nhặt • nộp đáp án'],
      ['Q', 'Đặt viên năng lượng xuống'],
      ['H  •  ESC', 'Dùng gợi ý • tạm dừng nhiệm vụ'],
    ];
    cards.forEach(([key, detail], index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const x = 420 + col * 440;
      const y = 205 + row * 102;
      this.add.rectangle(x, y, 390, 78, 0x07111f, 0.9).setStrokeStyle(1, index < 4 ? 0x0e7490 : 0x4c1d95, 0.9);
      this.add.text(x - 170, y - 18, key, { fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold', color: '#67e8f9' });
      this.add.text(x - 170, y + 9, detail, { fontFamily: 'Arial', fontSize: '14px', color: '#cbd5e1' });
    });
    this.add.text(640, 520, 'MỤC TIÊU: Kích hoạt thiết bị đầu cuối, tìm đáp án và mang nó trở lại.', { fontFamily: 'Arial', fontSize: '15px', color: '#c4b5fd' }).setOrigin(0.5);
    addButton(this, 640, 600, nickname ? 'VÀO THÀNH PHỐ' : 'VỀ TRANG CHÍNH', () => {
      this.registry.set('tutorialSeen', true);
      if (!nickname) {
        this.scene.start('MainMenuScene');
        return;
      }
      audioManager.unlock();
      audioManager.play('interact');
      this.scene.start('JourneyStartScene', { nickname, mode });
    }, true);
    this.input.keyboard?.once('keydown-ESC', () => this.scene.start('MainMenuScene'));
  }
}
