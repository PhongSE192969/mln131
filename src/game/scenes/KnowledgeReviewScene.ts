import Phaser from 'phaser';
import { eventBridge } from '../core/EventBridge';
import { levels } from '../levels/levelCatalog';
import { addButton, addSceneBackdrop } from './SceneUi';
import type { GameResult } from '../types/game';

export class KnowledgeReviewScene extends Phaser.Scene {
  constructor() { super('KnowledgeReviewScene'); }

  create({ result }: { result?: GameResult } = {}): void {
    eventBridge.emit('hud:hide', undefined);
    addSceneBackdrop(this);
    this.add.rectangle(640, 350, 1110, 610, 0x020617, 0.88).setStrokeStyle(1, 0x22d3ee, 0.45);
    this.add.text(640, 66, 'ÔN TẬP CHƯƠNG 7', { fontFamily: 'Arial', fontSize: '32px', fontStyle: 'bold', color: '#e0f2fe', letterSpacing: 4 }).setOrigin(0.5);
    levels.forEach((level, index) => {
      const x = index % 2 === 0 ? 120 : 655;
      const y = 125 + Math.floor(index / 2) * 235;
      this.add.text(x, y, `${level.index}. ${level.name}`, { fontFamily: 'Arial', fontSize: '17px', fontStyle: 'bold', color: level.accentCss });
      this.add.text(x, y + 36, level.summary, { fontFamily: 'Arial', fontSize: '14px', color: '#cbd5e1', wordWrap: { width: 490 }, lineSpacing: 5 });
    });
    addButton(this, 640, 650, 'QUAY LẠI KẾT QUẢ', () => this.scene.start('ResultScene', { result }), true);
  }
}
