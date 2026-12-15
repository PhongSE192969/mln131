import Phaser from 'phaser';
import { eventBridge } from '../core/EventBridge';
import { audioManager } from '../../services/AudioManager';
import { addButton, addSceneBackdrop } from './SceneUi';
import type { JourneyOptions } from '../../services/gameSessionService';

export class MainMenuScene extends Phaser.Scene {
  private unsubscribeNickname?: () => void;
  private unsubscribeOverlay?: () => void;
  constructor() { super('MainMenuScene'); }

  create(): void {
    eventBridge.emit('hud:hide', undefined);
    addSceneBackdrop(this);
    this.add.text(640, 128, 'FAMILY QUEST', { fontFamily: 'Arial', fontSize: '64px', fontStyle: 'bold', color: '#ecfeff', stroke: '#0891b2', strokeThickness: 2, letterSpacing: 8 }).setOrigin(0.5);
    this.add.text(640, 195, 'MLN131  /  HÀNH TRÌNH QUA BỐN THÀNH PHỐ', { fontFamily: 'Arial', fontSize: '18px', color: '#a5f3fc', letterSpacing: 4 }).setOrigin(0.5);
    this.add.text(640, 246, 'Khám phá • Vận chuyển • Giải mã', { fontFamily: 'Arial', fontSize: '17px', color: '#94a3b8' }).setOrigin(0.5);
    addButton(this, 640, 340, 'BẮT ĐẦU NHIỆM VỤ', () => this.startMission(), true);
    addButton(this, 640, 414, 'HƯỚNG DẪN ĐIỀU KHIỂN', () => this.scene.start('TutorialScene'));
    addButton(this, 640, 488, 'CÀI ĐẶT ÂM THANH', () => eventBridge.emit('ui:settings', undefined));
    addButton(this, 640, 562, 'TOÀN MÀN HÌNH', () => eventBridge.emit('ui:fullscreen', undefined));
    addButton(this, 640, 636, 'BẢNG XẾP HẠNG', () => eventBridge.emit('ui:leaderboard', undefined));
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
    eventBridge.emit('ui:nickname', { initialValue: localStorage.getItem('family-quest-nickname') ?? '' });
  }

  private beginWithNickname(options: JourneyOptions): void {
    localStorage.setItem('family-quest-nickname', options.nickname);
    this.scene.start(this.registry.get('tutorialSeen') ? 'JourneyStartScene' : 'TutorialScene', options);
  }
}
