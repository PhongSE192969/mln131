import Phaser from 'phaser';
import { addButton, addSceneBackdrop } from './SceneUi';
import { rankedJourney, type JourneyOptions } from '../../services/gameSessionService';
import { loadPracticeQuestions } from '../../services/questionService';
import { onlineMessage } from '../../lib/supabase';
import { sessionManager } from '../managers/SessionManager';

export class JourneyStartScene extends Phaser.Scene {
  constructor() { super('JourneyStartScene'); }

  create(options: JourneyOptions): void {
    addSceneBackdrop(this);
    const label = this.add.text(640, 270, 'ĐANG MỞ HÀNH TRÌNH…', {
      fontFamily: 'Arial', fontSize: '25px', color: '#e0f2fe', align: 'center', wordWrap: { width: 730 },
    }).setOrigin(0.5);
    let active = true;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { active = false; });
    void this.open(options, () => active).catch((error) => {
      if (!active) return;
      label.setText(options.mode === 'ranked' ? onlineMessage(error) : 'Không tải được câu hỏi luyện tập. Hãy tải lại trang và thử lại.');
      addButton(this, 640, 375, 'THỬ LẠI', () => this.scene.restart(options), true);
      if (options.mode === 'ranked') addButton(this, 640, 455, 'LUYỆN TẬP CỤC BỘ', () => this.scene.restart({ ...options, mode: 'practice' }));
      addButton(this, 640, 535, 'VỀ TRANG CHÍNH', () => this.scene.start('MainMenuScene'));
    });
  }

  private async open(options: JourneyOptions, isActive: () => boolean): Promise<void> {
    if (options.mode === 'practice') {
      await loadPracticeQuestions();
      if (!isActive()) return;
      sessionManager.start(options.nickname);
      this.scene.start('GameScene', { levelId: 'level-1' });
      return;
    }
    const progress = await rankedJourney.open(options.nickname);
    if (!isActive()) return;
    if (progress.status === 'completed') {
      const result = await rankedJourney.complete();
      if (isActive()) this.scene.start('ResultScene', { result });
    } else {
      this.scene.start('GameScene', { levelId: progress.levelId, mode: 'ranked' });
    }
  }
}
