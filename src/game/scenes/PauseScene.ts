import Phaser from 'phaser';
import { COLORS } from '../config/constants';
import { eventBridge } from '../core/EventBridge';
import { audioManager } from '../../services/AudioManager';
import { addButton, addPanel } from './SceneUi';
import { sessionManager } from '../managers/SessionManager';
import type { LevelId } from '../types/game';
import { rankedJourney, type PlayMode } from '../../services/gameSessionService';
import { onlineMessage } from '../../lib/supabase';

export class PauseScene extends Phaser.Scene {
  private levelId: LevelId = 'level-1';
  private unsubscribeOverlay?: () => void;
  constructor() { super('PauseScene'); }

  create(data: { levelId?: LevelId; mode?: PlayMode }): void {
    this.levelId = data.levelId ?? (this.registry.get('currentLevelId') as LevelId) ?? 'level-1';
    const ranked = data.mode === 'ranked';
    const pauseStartedAt = performance.now();
    this.unsubscribeOverlay = eventBridge.on('ui:overlay', ({ open }) => { this.input.enabled = !open; });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribeOverlay?.();
      if (!ranked) sessionManager.addPausedTime(performance.now() - pauseStartedAt);
    });
    eventBridge.emit('hud:hide', undefined);
    this.add.rectangle(640, 360, 1280, 720, 0x020617, 0.78);
    addPanel(this, 640, 360, 620, ranked ? 580 : 480, COLORS.cyan, 0.96);

    this.add.text(640, 168, 'NHIỆM VỤ TẠM DỪNG', {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '30px', fontStyle: 'bold', color: '#e0f2fe', letterSpacing: 3,
    }).setOrigin(0.5);
    const note = this.add.text(640, 210, ranked ? 'Phiên xếp hạng vẫn tính thời gian khi tạm dừng' : 'Đồng hồ luyện tập đã tạm dừng', {
      fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: '14px', color: '#94a3b8', align: 'center', wordWrap: { width: 510 },
    }).setOrigin(0.5);

    addButton(this, 640, 285, 'TIẾP TỤC', () => this.resume(), true);
    addButton(this, 640, 360, ranked ? 'ĐỒNG BỘ TIẾN ĐỘ' : 'KHỞI ĐỘNG LẠI', () => {
      if (!ranked) sessionManager.restartLevel(this.levelId);
      this.scene.stop('GameScene');
      if (ranked) this.scene.start('JourneyStartScene', { nickname: rankedJourney.progress?.nickname, mode: 'ranked' });
      else this.scene.start('GameScene', { levelId: this.levelId });
    });
    addButton(this, 640, 435, 'CÀI ĐẶT ÂM THANH & ĐỒ HỌA', () => eventBridge.emit('ui:settings', undefined));
    addButton(this, 640, 510, 'VỀ TRANG CHÍNH', () => {
      audioManager.stopMusic();
      this.scene.stop('GameScene');
      this.scene.start('MainMenuScene');
    });
    if (ranked) {
      let confirmAbandon = false;
      addButton(this, 640, 585, 'BỎ PHIÊN XẾP HẠNG', () => {
        if (!confirmAbandon) {
          confirmAbandon = true;
          note.setText('Chọn lại “Bỏ phiên xếp hạng” để xác nhận kết thúc phiên hiện tại.');
          return;
        }
        this.input.enabled = false;
        void rankedJourney.abandon().then(() => {
          this.scene.stop('GameScene');
          audioManager.stopMusic();
          this.scene.start('MainMenuScene');
        }, (error) => {
          confirmAbandon = false;
          this.input.enabled = true;
          note.setText(onlineMessage(error));
        });
      });
    }
    const resume = () => this.resume();
    this.input.keyboard?.on('keydown-ESC', resume);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard?.off('keydown-ESC', resume));
  }

  private resume(): void {
    if (!this.input.enabled) return;
    this.scene.stop();
    this.scene.resume('GameScene');
    eventBridge.emit('ui:resume', undefined);
  }
}
