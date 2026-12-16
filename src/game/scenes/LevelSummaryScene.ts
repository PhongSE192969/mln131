import { detectsTouch } from '../../services/touchSettings';
import Phaser from 'phaser';
import { eventBridge } from '../core/EventBridge';
import { levelsById } from '../levels/levelCatalog';
import type { GameResult, LevelId } from '../types/game';
import type { PlayMode } from '../../services/gameSessionService';
import { addButton, addPanel } from './SceneUi';

export class LevelSummaryScene extends Phaser.Scene {
  constructor() { super('LevelSummaryScene'); }

  create(data: { levelId: LevelId; nextLevelId: LevelId | null; result?: GameResult; mode?: PlayMode }): void {
    eventBridge.emit('hud:hide', undefined);
    const level = levelsById.get(data.levelId)!;
    const next = data.nextLevelId ? levelsById.get(data.nextLevelId) : undefined;
    this.add.image(640, 360, level.backgroundKey).setDisplaySize(1280, 720).setTint(0x728099);
    this.add.rectangle(640, 360, 1280, 720, 0x020617, 0.7);

    this.add.text(640, 92, `CẤP ${level.index} HOÀN THÀNH`, {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '16px', fontStyle: 'bold', color: level.accentCss, letterSpacing: 4,
    }).setOrigin(0.5);
    this.add.text(640, 142, level.name.toUpperCase(), {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '38px', fontStyle: 'bold', color: '#f8fafc',
    }).setOrigin(0.5);

    addPanel(this, 640, 322, 840, 250, level.accent, 0.94);
    this.add.text(260, 224, 'TÓM TẮT TRI THỨC', {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '13px', fontStyle: 'bold', color: level.accentCss, letterSpacing: 2,
    });
    this.add.text(260, 262, level.summary, {
      fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: detectsTouch() ? '24px' : '19px', color: '#e2e8f0', wordWrap: { width: 760 }, lineSpacing: 9,
    });

    const progressionText = next ? `Khu vực kế tiếp: Cấp ${next.index} — ${next.name}` : 'Đã khôi phục đủ bốn lõi Lò phản ứng Tri thức';
    this.add.text(640, 478, progressionText, {
      fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: detectsTouch() ? '20px' : '16px', fontStyle: 'bold', color: '#a5f3fc',
    }).setOrigin(0.5);

    addButton(this, 640, 552, next ? 'TIẾP TỤC HÀNH TRÌNH' : 'XEM KẾT QUẢ', () => {
      if (next) this.scene.start('GameScene', { levelId: next.id, mode: data.mode });
      else this.scene.start('ResultScene', { result: data.result });
    }, true);
    addButton(this, 640, 628, 'VỀ TRANG CHÍNH', () => this.scene.start('MainMenuScene'));
  }
}
