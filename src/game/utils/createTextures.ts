import Phaser from 'phaser';
import { COLORS } from '../config/constants';

const texture = (scene: Phaser.Scene, key: string, width: number, height: number, draw: (g: Phaser.GameObjects.Graphics) => void) => {
  const g = scene.add.graphics();
  draw(g);
  g.generateTexture(key, width, height);
  g.destroy();
};

export function createGameTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('player-idle')) return;

  const playerFrame = (key: string, stride = 0, lean = 0) => texture(scene, key, 56, 74, (g) => {
    g.fillStyle(0x071525).fillRoundedRect(12 + lean, 7, 32, 34, 10);
    g.lineStyle(3, COLORS.cyan, 0.85).strokeRoundedRect(12 + lean, 7, 32, 34, 10);
    g.fillStyle(0x0ea5e9, 0.28).fillRoundedRect(17 + lean, 13, 23, 14, 6);
    g.fillStyle(0xcffafe, 0.9).fillRoundedRect(19 + lean, 15, 19, 5, 3);
    g.fillStyle(0x111c36).fillRoundedRect(15 + lean, 39, 27, 22, 7);
    g.lineStyle(2, COLORS.violet, 0.7).strokeRoundedRect(15 + lean, 39, 27, 22, 7);
    g.fillStyle(COLORS.cyan, 0.85).fillCircle(29 + lean, 49, 4);
    g.lineStyle(6, 0x16243e, 1);
    g.beginPath().moveTo(19 + lean, 59).lineTo(17 - stride, 71).moveTo(38 + lean, 59).lineTo(40 + stride, 71).strokePath();
    g.lineStyle(5, 0x25355c, 1);
    g.beginPath().moveTo(16 + lean, 43).lineTo(8 - stride * 0.4, 56).moveTo(41 + lean, 43).lineTo(49 + stride * 0.4, 55).strokePath();
    g.fillStyle(COLORS.violet, 0.9).fillCircle(8 - stride * 0.4, 57, 4).fillCircle(49 + stride * 0.4, 56, 4);
  });
  playerFrame('player-idle');
  playerFrame('player-run-a', 5, 1);
  playerFrame('player-run-b', -5, -1);
  playerFrame('player-jump', 3, 2);
  playerFrame('player-fall', -2, -1);
  playerFrame('player-dash', 7, 5);
  playerFrame('player-carry', 1, 0);

  texture(scene, 'platform', 160, 34, (g) => {
    g.fillStyle(0x07111f).fillRoundedRect(0, 2, 160, 31, 5);
    g.fillStyle(0x172554).fillRect(6, 9, 148, 18);
    g.lineStyle(3, 0x334b78).strokeRoundedRect(1, 3, 158, 29, 5);
    g.lineStyle(3, COLORS.cyan, 0.75).lineBetween(7, 5, 153, 5);
    for (let x = 16; x < 150; x += 30) {
      g.fillStyle(x % 60 === 16 ? COLORS.violet : 0x1e3a5f, 0.9).fillRoundedRect(x, 14, 18, 6, 2);
    }
  });

  texture(scene, 'capsule', 42, 58, (g) => {
    g.fillStyle(COLORS.cyan, 0.08).fillCircle(21, 29, 21);
    g.fillStyle(0x091629).fillRoundedRect(9, 5, 24, 48, 11);
    g.lineStyle(3, COLORS.cyan, 0.9).strokeRoundedRect(9, 5, 24, 48, 11);
    g.fillStyle(COLORS.cyan, 0.45).fillRoundedRect(13, 12, 16, 32, 7);
    g.fillStyle(0xe0f2fe, 0.9).fillCircle(21, 26, 5);
    g.fillStyle(COLORS.violet, 0.8).fillRect(14, 47, 14, 4);
  });

  texture(scene, 'terminal', 112, 152, (g) => {
    g.fillStyle(0x050b18).fillRoundedRect(18, 34, 76, 110, 9);
    g.lineStyle(3, 0x30466f).strokeRoundedRect(18, 34, 76, 110, 9);
    g.fillStyle(COLORS.cyan, 0.12).fillRoundedRect(8, 5, 96, 67, 8);
    g.lineStyle(2, COLORS.cyan, 0.8).strokeRoundedRect(8, 5, 96, 67, 8);
    g.fillStyle(0x042f45, 0.9).fillRoundedRect(15, 12, 82, 52, 5);
    g.lineStyle(2, 0x67e8f9, 0.7).lineBetween(25, 27, 83, 27).lineBetween(25, 37, 72, 37).lineBetween(25, 47, 89, 47);
    g.fillStyle(COLORS.violet, 0.9).fillCircle(56, 96, 8);
    g.fillStyle(0x182746).fillRect(38, 139, 36, 10);
  });

  texture(scene, 'checkpoint', 68, 112, (g) => {
    g.fillStyle(0x0a1325).fillRoundedRect(26, 17, 16, 88, 6);
    g.fillStyle(COLORS.blue, 0.3).fillCircle(34, 25, 24);
    g.lineStyle(4, COLORS.blue, 0.8).strokeCircle(34, 25, 17);
    g.fillStyle(0xdbeafe).fillCircle(34, 25, 5);
    g.fillStyle(0x172554).fillRoundedRect(11, 99, 46, 10, 4);
  });

  texture(scene, 'portal-locked', 118, 174, (g) => {
    g.fillStyle(0x080d1c).fillEllipse(59, 91, 104, 162);
    g.lineStyle(8, 0x334155).strokeEllipse(59, 91, 96, 154);
    g.lineStyle(2, 0x64748b).strokeEllipse(59, 91, 76, 134);
    g.fillStyle(0x111827, 0.95).fillEllipse(59, 91, 63, 119);
  });

  texture(scene, 'portal-open', 118, 174, (g) => {
    g.fillStyle(COLORS.violet, 0.16).fillEllipse(59, 91, 114, 170);
    g.lineStyle(8, COLORS.violet, 0.95).strokeEllipse(59, 91, 96, 154);
    g.lineStyle(3, COLORS.cyan, 0.9).strokeEllipse(59, 91, 76, 134);
    g.fillStyle(0x312e81, 0.74).fillEllipse(59, 91, 63, 119);
    g.fillStyle(0x67e8f9, 0.28).fillEllipse(59, 91, 40, 92);
  });

  texture(scene, 'spark', 12, 12, (g) => {
    g.fillStyle(COLORS.cyan, 0.14).fillCircle(6, 6, 6);
    g.fillStyle(0xe0f2fe).fillCircle(6, 6, 2);
  });

  texture(scene, 'energy-barrier', 42, 116, (g) => {
    g.fillStyle(0x07111f).fillRoundedRect(5, 0, 32, 14, 4).fillRoundedRect(5, 102, 32, 14, 4);
    g.lineStyle(2, COLORS.cyan, 0.9).strokeRoundedRect(5, 0, 32, 14, 4).strokeRoundedRect(5, 102, 32, 14, 4);
    for (let y = 17; y < 100; y += 11) g.fillStyle(COLORS.cyan, 0.38).fillRect(12, y, 18, 4);
    g.lineStyle(3, 0xe0f2fe, 0.6).lineBetween(21, 14, 21, 102);
  });

  const core = (key: string, color: number, glow: number) => texture(scene, key, 64, 64, (g) => {
    g.fillStyle(glow, 0.2).fillCircle(32, 32, 31);
    g.lineStyle(5, color, 0.9).strokeCircle(32, 32, 22);
    g.lineStyle(2, 0xe2e8f0, 0.7).strokeCircle(32, 32, 13);
    g.fillStyle(color, 0.9).fillCircle(32, 32, 7);
  });
  core('core-off', 0x475569, 0x0f172a);
  core('core-on', COLORS.green, COLORS.green);
}
