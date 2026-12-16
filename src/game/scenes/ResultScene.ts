import { detectsTouch } from '../../services/touchSettings';
import Phaser from 'phaser';
import { COLORS } from '../config/constants';
import { eventBridge } from '../core/EventBridge';
import { audioManager } from '../../services/AudioManager';
import { graphicsSettings } from '../../services/graphicsSettings';
import { addButton, addPanel, addSceneBackdrop } from './SceneUi';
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
    audioManager.play('victory');
    const touch = detectsTouch();
    const ranked = result.mode === 'ranked';
    if (ranked) rankedJourney.clearPointer();
    const offOverlay = eventBridge.on('ui:overlay', ({ open }) => { this.input.enabled = !open; });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, offOverlay);
    addSceneBackdrop(this, 'level-4-bg');

    if (graphicsSettings.isHigh() && this.textures.exists('spark')) {
      this.add.particles(0, 0, 'spark', {
        x: { min: 140, max: 1140 },
        y: { min: 40, max: 180 },
        speedY: { min: 40, max: 120 },
        speedX: { min: -40, max: 40 },
        lifespan: 2400,
        scale: { start: 0.75, end: 0 },
        frequency: 110,
        tint: [COLORS.green, COLORS.cyan, 0xfbbf24, COLORS.violet],
      }).setBlendMode(Phaser.BlendModes.ADD);
    }

    this.add.text(640, 52, 'HÀNH TRÌNH HOÀN THÀNH', {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '38px', fontStyle: 'bold', color: '#d1fae5',
      stroke: '#047857', strokeThickness: 3, letterSpacing: 4,
    }).setOrigin(0.5);
    this.add.text(640, 98, `${result.nickname}  •  ${result.rating}  •  ${ranked ? 'ĐÃ XÁC MINH' : 'LUYỆN TẬP CỤC BỘ'}`, {
      fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: '16px', color: '#a5f3fc',
    }).setOrigin(0.5);

    addPanel(this, 360, 304, 500, 340, COLORS.green, 0.94);
    this.add.text(145, 152, 'KẾT QUẢ PHIÊN CHƠI', {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: touch ? '18px' : '13px', fontStyle: 'bold', color: '#6ee7b7', letterSpacing: 2,
    });
    const stats = [
      ['TỔNG ĐIỂM', `${result.score} / 1400`],
      [ranked ? 'THỜI GIAN CHÍNH THỨC' : 'THỜI GIAN CHỦ ĐỘNG', ranked ? formatMilliseconds(result.completionTimeMs!) : formatTime(result.completionSeconds)],
      ['CÂU HỎI HOÀN THÀNH', `${result.questionsCompleted} / 14`],
      ['LẦN TRẢ LỜI SAI', String(result.incorrectAttempts)],
      ['GỢI Ý ĐÃ DÙNG', String(result.hintsUsed)],
    ];
    stats.forEach(([label, value], index) => {
      const y = 202 + index * 48;
      this.add.text(145, y, label, { fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: touch ? '18px' : '13px', color: '#94a3b8' });
      this.add.text(575, y - 5, value, {
        fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: touch ? '25px' : '20px', fontStyle: 'bold', color: index === 0 ? '#6ee7b7' : '#e0f2fe',
      }).setOrigin(1, 0);
    });

    addPanel(this, 920, 304, 500, 340, COLORS.violet, 0.94);
    this.add.text(705, 152, ranked ? 'THÀNH TÍCH XẾP HẠNG' : 'BỤC VINH DANH CỤC BỘ', {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: touch ? '18px' : '13px', fontStyle: 'bold', color: '#c4b5fd', letterSpacing: 2,
    });
    this.add.text(705, 176, ranked ? 'Xếp hạng dựa trên lượt chơi tốt nhất của bạn' : 'Top 3 thành tích tốt nhất trên thiết bị này', {
      fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: touch ? '16px' : '11px', color: '#94a3b8',
    });

    const leaderboard = ranked ? [] : gameRepository.getLeaderboard().slice(0, 5);
    if (!ranked && leaderboard.length > 0) {
      // Animated 3-step podium
      const podiumOrder = [
        { idx: 1, x: 785, h: 68, color: 0x94a3b8, medal: '#2' },
        { idx: 0, x: 920, h: 92, color: 0xfbbf24, medal: '#1' },
        { idx: 2, x: 1055, h: 52, color: 0xf97316, medal: '#3' },
      ];
      podiumOrder.forEach(({ idx, x, h, color, medal }) => {
        const entry = leaderboard[idx];
        if (!entry) return;
        const baseY = 345;
        const bar = this.add.rectangle(x, baseY, 118, h, color, 0.28).setOrigin(0.5, 1).setScale(1, 0.03).setStrokeStyle(1.5, color, 0.85);
        this.tweens.add({ targets: bar, scaleY: 1, duration: 520 + idx * 120, ease: 'Back.out' });
        this.add.text(x, baseY - h - 38, medal, { fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '16px', fontStyle: 'bold', color: '#fef08a' }).setOrigin(0.5);
        this.add.text(x, baseY - h - 18, entry.nickname.length > 11 ? entry.nickname.slice(0, 10) + '…' : entry.nickname, { fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: touch ? '18px' : '13px', fontStyle: 'bold', color: '#f8fafc' }).setOrigin(0.5);
        this.add.text(x, baseY - 22, `${entry.score}`, { fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '14px', fontStyle: 'bold', color: '#e2e8f0' }).setOrigin(0.5);
      });
      leaderboard.slice(3, 5).forEach((entry, i) => {
        const y = 372 + i * 32;
        this.add.text(705, y, `${i + 4}. ${entry.nickname}`, { fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: touch ? '18px' : '13px', color: '#cbd5e1' });
        this.add.text(1135, y, `${entry.score} • ${formatTime(entry.completionSeconds)}`, { fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: touch ? '18px' : '13px', color: '#e2e8f0' }).setOrigin(1, 0);
      });
    } else if (ranked) {
      const detail = this.add.text(920, 285, 'Đang tải hạng và kỷ lục…', {
        fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: '18px', color: '#a5f3fc', align: 'center', lineSpacing: 14,
      }).setOrigin(0.5);
      void getPersonalBest().then((best) => {
        if (!this.scene.isActive() || !detail.active) return;
        detail.setText(best ? `Hạng toàn cầu #${best.rank}\nKỷ lục của bạn  ${best.score} / 1400\n${formatMilliseconds(best.completionTimeMs)}` : 'Phiên thuộc bộ câu hỏi đã lưu trữ.');
      }, () => { if (this.scene.isActive() && detail.active) detail.setText('Chưa tải được hạng.\nMở bảng xếp hạng để thử lại.'); });
    } else {
      this.add.text(920, 285, 'Chưa có phiên hoàn thành.', { fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: '15px', color: '#94a3b8' }).setOrigin(0.5);
    }

    const actions = [
      ['CHƠI LẠI', () => {
        this.registry.set('openNewJourney', true);
        this.scene.start('MainMenuScene');
      }],
      ['BẢNG XẾP HẠNG', () => eventBridge.emit('ui:leaderboard', undefined)],
      ['ÔN TẬP KIẾN THỨC', () => this.scene.start('KnowledgeReviewScene', { result })],
      ['VỀ TRANG CHÍNH', () => this.scene.start('MainMenuScene')],
    ] as const;
    actions.forEach(([label, action], index) => {
      addButton(this, index % 2 === 0 ? 360 : 920, index < 2 ? 508 : 569, label, action, index === 0).setScale(touch ? 0.86 : 0.84);
    });

    addPanel(this, 640, 660, 1060, 96, COLORS.cyan, 0.92);
    const recap = [
      'III.1  Gia đình hạt nhân phổ biến hơn, quy mô thu nhỏ.',
      'III.2  Bốn chức năng gia đình biến đổi cùng đời sống xã hội.',
      'III.3  Chia sẻ quyết định và hài hòa quan hệ giữa các thế hệ.',
      'III.4  Phát triển kinh tế, giữ giá trị tốt đẹp và xây dựng gia đình văn hóa.',
    ];
    recap.forEach((text, index) => {
      const x = 135 + (index % 2) * 510;
      const y = 628 + Math.floor(index / 2) * 35;
      this.add.text(x, y, text, { fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: touch ? '16px' : '13.5px', color: '#cbd5e1', wordWrap: { width: 480 } });
    });
  }
}
