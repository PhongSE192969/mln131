import Phaser from 'phaser';
import { COLORS } from '../config/constants';
import { eventBridge } from '../core/EventBridge';
import { audioManager } from '../../services/AudioManager';
import { addButton, addPanel, addSceneBackdrop } from './SceneUi';
import type { JourneyOptions } from '../../services/gameSessionService';

export class MainMenuScene extends Phaser.Scene {
  private unsubscribeNickname?: () => void;
  private unsubscribeOverlay?: () => void;
  constructor() { super('MainMenuScene'); }

  create(): void {
    eventBridge.emit('hud:hide', undefined);
    addSceneBackdrop(this);

    // Subtle hero emblem + animated explorer preview
    addPanel(this, 640, 165, 760, 188, COLORS.cyan, 0.72);
    this.add.text(640, 118, 'FAMILY QUEST', {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '60px', fontStyle: 'bold', color: '#ecfeff',
      stroke: '#0891b2', strokeThickness: 3, letterSpacing: 7,
    }).setOrigin(0.5);
    this.add.text(640, 178, 'MLN131  •  HÀNH TRÌNH QUA BỐN THÀNH PHỐ', {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '17px', fontStyle: 'bold', color: '#67e8f9', letterSpacing: 4,
    }).setOrigin(0.5);
    this.add.text(640, 224, 'Khám phá  •  Vận chuyển  •  Giải mã tri thức Chương 7', {
      fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: '15px', color: '#cbd5e1',
    }).setOrigin(0.5);

    if (this.textures.exists('explorer')) {
      const preview = this.add.sprite(245, 480, 'explorer', 0).setScale(2.1).setAlpha(0.95);
      if (this.anims.exists('explorer-idle')) preview.play('explorer-idle');
      this.tweens.add({ targets: preview, y: 472, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }

    addButton(this, 640, 336, 'BẮT ĐẦU NHIỆM VỤ', () => this.startMission(), true);
    addButton(this, 640, 410, 'HƯỚNG DẪN ĐIỀU KHIỂN', () => this.scene.start('TutorialScene'));
    addButton(this, 640, 484, 'CÀI ĐẶT', () => eventBridge.emit('ui:settings', undefined));
    if (document.fullscreenEnabled) addButton(this, 640, 558, 'TOÀN MÀN HÌNH', () => eventBridge.emit('ui:fullscreen', undefined));
    addButton(this, 640, document.fullscreenEnabled ? 632 : 558, 'BẢNG XẾP HẠNG', () => eventBridge.emit('ui:leaderboard', undefined));

    this.unsubscribeNickname = eventBridge.on('game:nickname', (options) => this.beginWithNickname(options));
    this.unsubscribeOverlay = eventBridge.on('ui:overlay', ({ open }) => { this.input.enabled = !open; });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.unsubscribeNickname?.(); this.unsubscribeOverlay?.(); });
    if (this.registry.get('openNewJourney')) {
      this.registry.remove('openNewJourney');
      this.time.delayedCall(0, () => this.startMission());
    }
  }

  private startMission(): void {
    audioManager.unlock();
    audioManager.play('interact');
    this.input.enabled = false;
    let initialValue = '';
    try { initialValue = localStorage.getItem('family-quest-nickname') ?? ''; } catch { /* Optional preference. */ }
    eventBridge.emit('ui:nickname', { initialValue });
  }

  private beginWithNickname(options: JourneyOptions): void {
    try { localStorage.setItem('family-quest-nickname', options.nickname); } catch { /* Optional preference. */ }
    if (!this.registry.get('introSeen')) {
      this.scene.start('IntroCinematicScene', options);
      return;
    }
    this.scene.start(this.registry.get('tutorialSeen') ? 'JourneyStartScene' : 'TutorialScene', options);
  }
}
