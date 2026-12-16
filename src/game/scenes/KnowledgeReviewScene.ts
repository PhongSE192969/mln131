import { detectsTouch } from '../../services/touchSettings';
import Phaser from 'phaser';
import { COLORS } from '../config/constants';
import { eventBridge } from '../core/EventBridge';
import { levels } from '../levels/levelCatalog';
import { addButton, addPanel, addSceneBackdrop } from './SceneUi';
import type { GameResult } from '../types/game';

export class KnowledgeReviewScene extends Phaser.Scene {
  constructor() { super('KnowledgeReviewScene'); }

  create({ result }: { result?: GameResult } = {}): void {
    eventBridge.emit('hud:hide', undefined);
    addSceneBackdrop(this);
    addPanel(this, 640, 350, 1120, 610, COLORS.cyan, 0.92);
    this.add.text(640, 66, 'ÔN TẬP CHƯƠNG 7', {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '32px', fontStyle: 'bold', color: '#e0f2fe', letterSpacing: 4,
    }).setOrigin(0.5);
    levels.forEach((level, index) => {
      const x = index % 2 === 0 ? 120 : 655;
      const y = 125 + Math.floor(index / 2) * 235;
      this.add.text(x, y, `${level.index}. ${level.name}`, {
        fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '18px', fontStyle: 'bold', color: level.accentCss,
      });
      this.add.text(x, y + 36, level.summary, {
        fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: detectsTouch() ? '21px' : '14px', color: '#cbd5e1', wordWrap: { width: 490 }, lineSpacing: 6,
      });
    });
    addButton(this, 640, 650, 'QUAY LẠI KẾT QUẢ', () => this.scene.start('ResultScene', { result }), true);
  }
}
