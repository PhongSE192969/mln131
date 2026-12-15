import Phaser from 'phaser';
import { eventBridge } from '../core/EventBridge';
import { levelsById } from '../levels/levelCatalog';
import type { GameResult, LevelId } from '../types/game';
import type { PlayMode } from '../../services/gameSessionService';
import { addButton } from './SceneUi';

export class LevelSummaryScene extends Phaser.Scene {
  constructor() { super('LevelSummaryScene'); }

  create(data: { levelId: LevelId; nextLevelId: LevelId | null; result?: GameResult; mode?: PlayMode }): void {
    eventBridge.emit('hud:hide', undefined);
    const level = levelsById.get(data.levelId)!;
    const next = data.nextLevelId ? levelsById.get(data.nextLevelId) : undefined;
    this.add.image(640, 360, level.backgroundKey).setDisplaySize(1280, 720).setTint(0x728099);
    this.add.rectangle(640, 360, 1280, 720, 0x020617, 0.72);
    this.add.text(640, 95, `CẤP ${level.index} HOÀN THÀNH`, { fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold', color: level.accentCss, letterSpacing: 4 }).setOrigin(0.5);
    this.add.text(640, 145, level.name.toUpperCase(), { fontFamily: 'Arial', fontSize: '38px', fontStyle: 'bold', color: '#f8fafc' }).setOrigin(0.5);
    this.add.rectangle(640, 320, 820, 250, 0x07111f, 0.94).setStrokeStyle(2, level.accent, 0.7);
    this.add.text(270, 225, 'TÓM TẮT TRI THỨC', { fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: level.accentCss, letterSpacing: 2 });
    this.add.text(270, 265, level.summary, { fontFamily: 'Arial', fontSize: '20px', color: '#e2e8f0', wordWrap: { width: 740 }, lineSpacing: 9 });
    const progressionText = next ? `Cấp ${next.index} — ${next.name}` : 'Đã khôi phục đủ bốn lõi tri thức';
    this.add.text(640, 465, progressionText, { fontFamily: 'Arial', fontSize: '16px', color: '#a5f3fc' }).setOrigin(0.5);
    addButton(this, 640, 550, next ? 'TIẾP TỤC HÀNH TRÌNH' : 'XEM KẾT QUẢ', () => {
      if (next) this.scene.start('GameScene', { levelId: next.id, mode: data.mode });
      else this.scene.start('ResultScene', { result: data.result });
    }, true);
    addButton(this, 640, 625, 'VỀ TRANG CHÍNH', () => this.scene.start('MainMenuScene'));
  }
}
