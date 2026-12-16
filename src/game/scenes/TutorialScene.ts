import { touchSettings } from '../../services/touchSettings';
import Phaser from 'phaser';
import { COLORS } from '../config/constants';
import { audioManager } from '../../services/AudioManager';
import { eventBridge } from '../core/EventBridge';
import { addButton, addPanel, addSceneBackdrop } from './SceneUi';
import type { JourneyOptions } from '../../services/gameSessionService';

export class TutorialScene extends Phaser.Scene {
  constructor() { super('TutorialScene'); }

  create({ nickname, mode = 'practice' }: Partial<JourneyOptions> = {}): void {
    eventBridge.emit('hud:hide', undefined);
    addSceneBackdrop(this);
    this.add.text(640, 72, 'HUẤN LUYỆN ĐẶC VỤ', {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '34px', fontStyle: 'bold', color: '#e0f2fe', letterSpacing: 4,
    }).setOrigin(0.5);
    this.add.text(640, 114, 'Làm chủ bộ giáp trước khi bước vào mạng lưới thành phố', {
      fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: '15px', color: '#94a3b8',
    }).setOrigin(0.5);

    const touch = touchSettings.enabled();
    const cards = touch ? [
      ['TRÁI / PHẢI', 'Giữ mũi tên để di chuyển'],
      ['NHẢY', 'Giữ khi chạy để nhảy cao'],
      ['LƯỚT', 'Giữ hướng, chạm để lướt'],
      ['MỞ CÂU · NHẶT · NỘP', 'Nút đổi theo vị trí của bạn'],
      ['THẢ', 'Đặt viên đang mang xuống'],
      ['GỢI Ý / II', 'Trừ 10 điểm / tạm dừng'],
    ] : [
      ['A / D  •  ← / →', 'Di chuyển trái / phải'],
      ['W  •  SPACE', 'Nhảy • giữ lâu để lên cao hơn'],
      ['SHIFT', 'Lướt nhanh vượt khoảng trống'],
      ['E', 'Kích hoạt • nhặt • nộp viên đáp án'],
      ['Q', 'Đặt viên năng lượng xuống'],
      ['H  •  ESC', 'Dùng gợi ý • tạm dừng nhiệm vụ'],
    ];
    cards.forEach(([key, detail], index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const x = 415 + col * 450;
      const y = 198 + row * 98;
      addPanel(this, x, y, 408, 78, index < 4 ? COLORS.cyan : COLORS.violet, 0.9);
      this.add.text(x - 180, y - 16, key, { fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: touch ? '24px' : '16px', fontStyle: 'bold', color: '#67e8f9' });
      this.add.text(x - 180, y + 10, detail, { fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: touch ? '22px' : '14px', color: '#cbd5e1' });
    });

    addPanel(this, 640, 506, 858, 66, COLORS.green, 0.85);
    this.add.text(640, 506, touch ? 'Mở câu  →  Nhặt đáp án  →  Quay về nộp  →  Mở cổng' : 'QUY TRÌNH:  [1] Kích hoạt Đầu cuối  →  [2] Tìm & Nhặt Viên Đáp án  →  [3] Mang về Nộp  →  [4] Mở Cổng', {
      fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: touch ? '23px' : '14px', fontStyle: 'bold', color: '#a7f3d0',
    }).setOrigin(0.5);

    addButton(this, 640, 608, nickname ? 'VÀO THÀNH PHỐ' : 'VỀ TRANG CHÍNH', () => {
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
