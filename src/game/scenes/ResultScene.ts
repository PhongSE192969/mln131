import Phaser from 'phaser';
import { eventBridge } from '../core/EventBridge';
import { audioManager } from '../../services/AudioManager';
import { addButton, addSceneBackdrop } from './SceneUi';
import type { GameResult } from '../types/game';
import { gameRepository } from '../../services/GameRepository';
import { rankedJourney } from '../../services/gameSessionService';
import { formatMilliseconds, getPersonalBest } from '../../services/leaderboardService';

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export class ResultScene extends Phaser.Scene {
  constructor() { super('ResultScene'); }

  create({ result }: { result?: GameResult } = {}): void {
    eventBridge.emit('hud:hide', undefined);
    audioManager.stopMusic();
    if (!result) { this.scene.start('MainMenuScene'); return; }
    const ranked = result.mode === 'ranked';
    const offOverlay = eventBridge.on('ui:overlay', ({ open }) => { this.input.enabled = !open; });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, offOverlay);
    addSceneBackdrop(this);
    this.add.text(640, 55, 'HÀNH TRÌNH HOÀN THÀNH', { fontFamily: 'Arial', fontSize: '38px', fontStyle: 'bold', color: '#d1fae5', stroke: '#047857', strokeThickness: 2, letterSpacing: 4 }).setOrigin(0.5);
    this.add.text(640, 102, `${result.nickname} • ${result.rating} • ${ranked ? 'ĐÃ XÁC MINH' : 'LUYỆN TẬP CỤC BỘ'}`, { fontFamily: 'Arial', fontSize: '17px', color: '#a5f3fc' }).setOrigin(0.5);

    this.add.rectangle(360, 305, 500, 340, 0x07111f, 0.94).setStrokeStyle(1, 0x34d399, 0.75);
    this.add.text(145, 155, 'KẾT QUẢ PHIÊN CHƠI', { fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: '#6ee7b7', letterSpacing: 2 });
    const stats = [
      ['TỔNG ĐIỂM', `${result.score} / 1400`], [ranked ? 'THỜI GIAN CHÍNH THỨC' : 'THỜI GIAN CHỦ ĐỘNG', ranked ? formatMilliseconds(result.completionTimeMs!) : formatTime(result.completionSeconds)],
      ['CÂU HỎI HOÀN THÀNH', `${result.questionsCompleted} / 14`], ['LẦN TRẢ LỜI SAI', String(result.incorrectAttempts)], ['GỢI Ý ĐÃ DÙNG', String(result.hintsUsed)],
    ];
    stats.forEach(([label, value], index) => {
      const y = 205 + index * 48;
      this.add.text(145, y, label, { fontFamily: 'Arial', fontSize: '12px', color: '#94a3b8' });
      this.add.text(575, y - 5, value, { fontFamily: 'Arial', fontSize: '20px', fontStyle: 'bold', color: index === 0 ? '#6ee7b7' : '#e0f2fe' }).setOrigin(1, 0);
    });

    this.add.rectangle(920, 305, 500, 340, 0x07111f, 0.94).setStrokeStyle(1, 0x8b5cf6, 0.75);
    this.add.text(705, 155, ranked ? 'THÀNH TÍCH XẾP HẠNG' : 'BẢNG LUYỆN TẬP CỤC BỘ', { fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: '#c4b5fd', letterSpacing: 2 });
    this.add.text(705, 180, ranked ? 'Xếp hạng dựa trên lượt chơi tốt nhất của bạn' : 'Các phiên luyện tập trên thiết bị này', { fontFamily: 'Arial', fontSize: '11px', color: '#94a3b8' });
    const leaderboard = ranked ? [] : gameRepository.getLeaderboard().slice(0, 5);
    leaderboard.forEach((entry, index) => {
      const y = 220 + index * 48;
      const current = entry.sessionId === result.sessionId;
      this.add.text(705, y, `${index + 1}. ${entry.nickname}${current ? '  ◀' : ''}`, { fontFamily: 'Arial', fontSize: '14px', fontStyle: current ? 'bold' : 'normal', color: current ? '#67e8f9' : '#cbd5e1' });
      this.add.text(1135, y, `${entry.score}  •  ${formatTime(entry.completionSeconds)}`, { fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0' }).setOrigin(1, 0);
    });
    if (ranked) {
      const detail = this.add.text(920, 285, 'Đang tải hạng và kỷ lục…', { fontFamily: 'Arial', fontSize: '18px', color: '#a5f3fc', align: 'center', lineSpacing: 14 }).setOrigin(0.5);
      void getPersonalBest().then((best) => {
        if (!this.scene.isActive() || !detail.active) return;
        detail.setText(best ? `Hạng toàn cầu #${best.rank}\nKỷ lục của bạn  ${best.score} / 1400\n${formatMilliseconds(best.completionTimeMs)}` : 'Phiên thuộc bộ câu hỏi đã lưu trữ.');
      }, () => { if (this.scene.isActive() && detail.active) detail.setText('Chưa tải được hạng.\nMở bảng xếp hạng để thử lại.'); });
    } else if (leaderboard.length === 0) {
      this.add.text(920, 285, 'Chưa có phiên hoàn thành.', { fontFamily: 'Arial', fontSize: '15px', color: '#94a3b8' }).setOrigin(0.5);
    }

    const actions = [
      ['CHƠI LẠI', () => {
      if (ranked) rankedJourney.clearPointer();
      this.registry.set('openNewJourney', true);
      this.scene.start('MainMenuScene');
      }],
      ['BẢNG XẾP HẠNG', () => eventBridge.emit('ui:leaderboard', undefined)],
      ['ÔN TẬP KIẾN THỨC', () => this.scene.start('KnowledgeReviewScene', { result })],
      ['VỀ TRANG CHÍNH', () => this.scene.start('MainMenuScene')],
    ] as const;
    actions.forEach(([label, action], index) => {
      addButton(this, index % 2 === 0 ? 360 : 920, index < 2 ? 508 : 569, label, action, index === 0).setScale(0.84);
    });
    this.add.rectangle(640, 660, 1060, 99, 0x07111f, 0.94).setStrokeStyle(1, 0x22d3ee, 0.4);
    const recap = [
      'III.1  Gia đình hạt nhân phổ biến hơn, quy mô thu nhỏ.',
      'III.2  Bốn chức năng gia đình biến đổi cùng đời sống xã hội.',
      'III.3  Chia sẻ quyết định và hài hòa quan hệ giữa các thế hệ.',
      'III.4  Phát triển kinh tế, giữ giá trị tốt đẹp và xây dựng gia đình văn hóa.',
    ];
    recap.forEach((text, index) => {
      const x = 135 + (index % 2) * 510;
      const y = 628 + Math.floor(index / 2) * 35;
      this.add.text(x, y, text, { fontFamily: 'Arial', fontSize: '14px', color: '#cbd5e1', wordWrap: { width: 480 } });
    });
  }
}
