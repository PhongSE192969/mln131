import { detectsTouch } from '../../services/touchSettings';
import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import { graphicsSettings } from '../../services/graphicsSettings';

export function addButton(scene: Phaser.Scene, x: number, y: number, label: string, action: () => void, primary = false): Phaser.GameObjects.Container {
  const accent = primary ? COLORS.cyan : 0x64748b;
  const glow = scene.add.rectangle(0, 3, 336, 58, primary ? COLORS.cyan : COLORS.violet, primary ? 0.18 : 0.08)
    .setStrokeStyle(1, primary ? COLORS.cyan : 0x475569, 0.55);
  const body = scene.add.rectangle(0, 0, 326, 52, primary ? 0x083344 : 0x0b1324, 0.96)
    .setStrokeStyle(2, accent, 0.95);
  const leftAccent = scene.add.rectangle(-155, 0, 4, 34, primary ? COLORS.cyan : COLORS.violet, 0.9);
  const text = scene.add.text(0, 0, label, {
    fontFamily: 'Chakra Petch, Arial, sans-serif',
    fontSize: detectsTouch() ? '23px' : '17px',
    fontStyle: 'bold',
    color: primary ? '#ecfeff' : '#cbd5e1',
    letterSpacing: 1.5,
  }).setOrigin(0.5);

  if (text.width > 286) text.setScale(286 / text.width);
  const button = scene.add.container(x, y, [glow, body, leftAccent, text]).setSize(336, detectsTouch() ? 72 : 58).setInteractive({ useHandCursor: true });
  const scale = (factor: number) => {
    scene.tweens.killTweensOf(button);
    scene.tweens.add({ targets: button, scale: factor * (button.getData('baseScale') ?? 1), duration: 110, ease: 'Quad.out' });
  };
  button.on('pointerover', () => {
    button.setData('baseScale', button.getData('baseScale') ?? button.scaleX);
    scale(1.035);
    body.setFillStyle(primary ? 0x155e75 : 0x172542);
    body.setStrokeStyle(2, primary ? 0x67e8f9 : COLORS.cyan, 1);
  });
  button.on('pointerout', () => {
    scale(1);
    body.setFillStyle(primary ? 0x083344 : 0x0b1324);
    body.setStrokeStyle(2, accent, 0.95);
  });
  let pressed: number | undefined;
  button.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
    pressed = pointer.id;
    scale(0.98);
  });
  button.on('pointerout', () => { pressed = undefined; });
  button.on('pointerup', (pointer: Phaser.Input.Pointer) => {
    if (pressed !== pointer.id) return;
    pressed = undefined;
    scale(1.035);
    action();
  });
  return button;
}

export function addPanel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  accent: number = COLORS.cyan,
  alpha = 0.93,
): Phaser.GameObjects.Rectangle {
  const panel = scene.add.rectangle(x, y, width, height, 0x07111f, alpha).setStrokeStyle(1.5, accent, 0.68);
  // Subtle top highlight bar
  scene.add.rectangle(x, y - height / 2 + 2, width - 24, 2, accent, 0.75);
  return panel;
}

export function addSceneBackdrop(scene: Phaser.Scene, bgKey = 'station-bg'): void {
  scene.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, bgKey).setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setTint(0x64748b);
  scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x020617, 0.48);
  const top = scene.add.graphics();
  top.fillGradientStyle(0x020617, 0x020617, 0x020617, 0x020617, 0.22, 0.22, 0.88, 0.88).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  if (graphicsSettings.isHigh() && scene.textures.exists('spark')) {
    scene.add.particles(0, 0, 'spark', {
      x: { min: 0, max: GAME_WIDTH },
      y: { min: 0, max: GAME_HEIGHT },
      lifespan: { min: 2800, max: 5200 },
      speedY: { min: -16, max: -5 },
      scale: { start: 0.42, end: 0 },
      alpha: { start: 0.5, end: 0 },
      frequency: 210,
      tint: [COLORS.cyan, COLORS.violet],
    }).setBlendMode(Phaser.BlendModes.ADD);
  }
}
