import Phaser from 'phaser';

export function withinRadius(a: Phaser.GameObjects.Components.Transform, b: Phaser.GameObjects.Components.Transform, radius: number): boolean {
  return Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y) <= radius;
}
