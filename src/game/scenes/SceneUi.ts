import Phaser from 'phaser';
import { COLORS } from '../config/constants';

export function addButton(scene: Phaser.Scene, x: number, y: number, label: string, action: () => void, primary = false): Phaser.GameObjects.Container {
  const glow = scene.add.rectangle(0, 3, 330, 58, primary ? COLORS.cyan : COLORS.violet, primary ? 0.18 : 0.1).setStrokeStyle(1, primary ? COLORS.cyan : 0x475569, 0.7);
  const body = scene.add.rectangle(0, 0, 322, 52, primary ? 0x083344 : 0x0f172a, 0.96).setStrokeStyle(2, primary ? COLORS.cyan : 0x475569, 0.95);
  const text = scene.add.text(0, 0, label, { fontFamily: 'Arial', fontSize: '18px', fontStyle: 'bold', color: primary ? '#ecfeff' : '#cbd5e1', letterSpacing: 1 }).setOrigin(0.5);
  const button = scene.add.container(x, y, [glow, body, text]).setSize(330, 58).setInteractive({ useHandCursor: true });
  button.on('pointerover', () => { button.setScale(1.035); body.setFillStyle(primary ? 0x155e75 : 0x1e293b); });
  button.on('pointerout', () => { button.setScale(1); body.setFillStyle(primary ? 0x083344 : 0x0f172a); });
  button.on('pointerdown', () => button.setScale(0.98));
  button.on('pointerup', () => { button.setScale(1.035); action(); });
  return button;
}

export function addSceneBackdrop(scene: Phaser.Scene): void {
  scene.add.image(640, 360, 'station-bg').setDisplaySize(1280, 720).setTint(0x52617c);
  scene.add.rectangle(640, 360, 1280, 720, 0x020617, 0.48);
  const top = scene.add.graphics();
  top.fillGradientStyle(0x020617, 0x020617, 0x020617, 0x020617, 0.2, 0.2, 0.88, 0.88).fillRect(0, 0, 1280, 720);
}
