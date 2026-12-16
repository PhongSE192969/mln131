import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import { audioManager } from '../../services/AudioManager';
import type { JourneyOptions } from '../../services/gameSessionService';
import { addButton } from './SceneUi';

interface StorySlide {
  bgKey: string;
  tag: string;
  title: string;
  body: string;
  accent: number;
  accentCss: string;
}

const SLIDES: StorySlide[] = [
  {
    bgKey: 'level-1-bg',
    tag: 'TÍN HIỆU KHẨN CẤP  •  CHƯƠNG 7 MLN131',
    title: 'MẠNG LƯỚI TRI THỨC BỊ GIÁN ĐOẠN',
    body: 'Từ mái nhà truyền thống đến đô thị tương lai, bốn thành phố đang cần khôi phục dữ liệu về gia đình Việt Nam trong thời kỳ quá độ.',
    accent: 0xfbbf24,
    accentCss: '#fde68a',
  },
  {
    bgKey: 'level-3-bg',
    tag: 'NHIỆM VỤ ĐẶC VỤ',
    title: 'KHÁM PHÁ  •  VẬN CHUYỂN  •  GIẢI MÃ',
    body: 'Kích hoạt thiết bị đầu cuối, thu thập đúng viên đáp án trên địa hình và mang trở lại để mở khóa Cổng Chuyển Cấp.',
    accent: 0xc084fc,
    accentCss: '#e9d5ff',
  },
  {
    bgKey: 'level-4-bg',
    tag: 'MỤC TIÊU CUỐI CÙNG',
    title: 'KHÔI PHỤC LÒ PHẢN ỨNG TRI THỨC',
    body: 'Vượt qua 14 thử thách qua 4 thành phố để kích hoạt toàn bộ 4 lõi năng lượng tại Thành phố Tương lai.',
    accent: 0x34d399,
    accentCss: '#a7f3d0',
  },
];

export class IntroCinematicScene extends Phaser.Scene {
  private slideIndex = 0;
  private options!: JourneyOptions;
  private timer?: Phaser.Time.TimerEvent;
  private bgImage!: Phaser.GameObjects.Image;
  private tagText!: Phaser.GameObjects.Text;
  private titleText!: Phaser.GameObjects.Text;
  private bodyText!: Phaser.GameObjects.Text;
  private progressDots: Phaser.GameObjects.Rectangle[] = [];
  private finished = false;

  constructor() { super('IntroCinematicScene'); }

  create(options: JourneyOptions): void {
    this.options = options;
    this.slideIndex = 0;
    this.finished = false;
    this.progressDots = [];

    this.bgImage = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, SLIDES[0].bgKey).setDisplaySize(GAME_WIDTH + 80, GAME_HEIGHT + 45);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x020617, 0.62);

    // Letterbox bars for cinematic feel
    this.add.rectangle(GAME_WIDTH / 2, 34, GAME_WIDTH, 68, 0x020617, 0.94);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 34, GAME_WIDTH, 68, 0x020617, 0.94);

    // Story card
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 10, 860, 240, 0x07111f, 0.88).setStrokeStyle(1.5, COLORS.cyan, 0.55);
    this.tagText = this.add.text(GAME_WIDTH / 2, 275, '', {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '13px', fontStyle: 'bold', color: '#67e8f9', letterSpacing: 3,
    }).setOrigin(0.5);
    this.titleText = this.add.text(GAME_WIDTH / 2, 326, '', {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '30px', fontStyle: 'bold', color: '#f8fafc', align: 'center',
    }).setOrigin(0.5);
    this.bodyText = this.add.text(GAME_WIDTH / 2, 400, '', {
      fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: '18px', color: '#cbd5e1', align: 'center', wordWrap: { width: 760 }, lineSpacing: 8,
    }).setOrigin(0.5);

    SLIDES.forEach((_, idx) => {
      this.progressDots.push(this.add.rectangle(GAME_WIDTH / 2 + (idx - 1) * 44, 515, 30, 5, 0x334155));
    });

    addButton(this, GAME_WIDTH / 2, 608, 'BỎ QUA  [SPACE]', () => this.finish(), false);
    this.input.keyboard?.once('keydown-SPACE', () => this.finish());
    this.input.keyboard?.once('keydown-ENTER', () => this.finish());
    this.input.keyboard?.once('keydown-ESC', () => this.finish());

    this.showSlide(0);
  }

  private showSlide(index: number): void {
    if (this.finished) return;
    if (index >= SLIDES.length) {
      this.finish();
      return;
    }
    this.slideIndex = index;
    const slide = SLIDES[index];
    this.bgImage.setTexture(slide.bgKey);
    const fit = Math.max(GAME_WIDTH / this.bgImage.width, GAME_HEIGHT / this.bgImage.height);
    this.bgImage.setScale(fit * 1.06);
    this.tweens.add({ targets: this.bgImage, scale: fit, duration: 3100, ease: 'Sine.out' });

    this.tagText.setText(slide.tag).setColor(slide.accentCss);
    this.titleText.setText(slide.title);
    this.bodyText.setText(slide.body);

    this.progressDots.forEach((dot, idx) => {
      dot.setFillStyle(idx === index ? slide.accent : idx < index ? COLORS.cyan : 0x334155);
    });

    this.timer?.remove(false);
    this.timer = this.time.delayedCall(3200, () => this.showSlide(this.slideIndex + 1));
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    this.timer?.remove(false);
    audioManager.unlock();
    audioManager.play('interact');
    this.registry.set('introSeen', true);
    this.cameras.main.fadeOut(220, 2, 6, 23);
    this.time.delayedCall(230, () => {
      this.scene.start(this.registry.get('tutorialSeen') ? 'JourneyStartScene' : 'TutorialScene', this.options);
    });
  }
}
