import Phaser from 'phaser';

export const EXPLORER_FRAME_WIDTH = 80;
export const EXPLORER_FRAME_HEIGHT = 96;

interface Pose {
  bobY: number;
  lean: number;
  stride: number;
  armSwing: number;
  squashX: number;
  squashY: number;
  scarfLift: number;
  thruster: number;
  visorPulse: number;
  carry?: boolean;
  interact?: boolean;
  victory?: boolean;
}

const POSES: Pose[] = [
  // 0-3: Idle (breathing + visor pulse)
  { bobY: 0, lean: 0, stride: 0, armSwing: 0, squashX: 1, squashY: 1, scarfLift: 0, thruster: 0.2, visorPulse: 0.8 },
  { bobY: 1.2, lean: 0.02, stride: 0, armSwing: 0.05, squashX: 1.01, squashY: 0.99, scarfLift: 1.5, thruster: 0.28, visorPulse: 1.0 },
  { bobY: 2.0, lean: 0.03, stride: 0, armSwing: 0.08, squashX: 1.02, squashY: 0.98, scarfLift: 2.5, thruster: 0.35, visorPulse: 0.92 },
  { bobY: 1.0, lean: 0.01, stride: 0, armSwing: 0.03, squashX: 1.01, squashY: 0.99, scarfLift: 1.0, thruster: 0.24, visorPulse: 0.84 },
  // 4-9: Run (6-frame cycle)
  { bobY: -2, lean: 0.16, stride: 1.0, armSwing: 1.0, squashX: 0.98, squashY: 1.03, scarfLift: 4, thruster: 0.55, visorPulse: 0.95 },
  { bobY: 1.5, lean: 0.18, stride: 0.45, armSwing: 0.45, squashX: 1.03, squashY: 0.97, scarfLift: 6, thruster: 0.65, visorPulse: 1.0 },
  { bobY: 0, lean: 0.14, stride: -0.2, armSwing: -0.2, squashX: 1.0, squashY: 1.0, scarfLift: 5, thruster: 0.5, visorPulse: 0.9 },
  { bobY: -2, lean: 0.16, stride: -1.0, armSwing: -1.0, squashX: 0.98, squashY: 1.03, scarfLift: 4, thruster: 0.55, visorPulse: 0.95 },
  { bobY: 1.5, lean: 0.18, stride: -0.45, armSwing: -0.45, squashX: 1.03, squashY: 0.97, scarfLift: 6, thruster: 0.65, visorPulse: 1.0 },
  { bobY: 0, lean: 0.14, stride: 0.2, armSwing: 0.2, squashX: 1.0, squashY: 1.0, scarfLift: 5, thruster: 0.5, visorPulse: 0.9 },
  // 10-11: Jump
  { bobY: -3, lean: 0.1, stride: 0.6, armSwing: -0.8, squashX: 0.9, squashY: 1.1, scarfLift: -2, thruster: 1.0, visorPulse: 1.0 },
  { bobY: -4, lean: 0.08, stride: 0.4, armSwing: -0.6, squashX: 0.94, squashY: 1.06, scarfLift: -4, thruster: 0.85, visorPulse: 0.95 },
  // 12-13: Fall
  { bobY: 0, lean: -0.05, stride: -0.4, armSwing: 0.9, squashX: 0.97, squashY: 1.03, scarfLift: -9, thruster: 0.25, visorPulse: 0.85 },
  { bobY: 1, lean: -0.08, stride: -0.6, armSwing: 1.0, squashX: 0.96, squashY: 1.04, scarfLift: -11, thruster: 0.2, visorPulse: 0.8 },
  // 14: Land
  { bobY: 5, lean: 0.12, stride: 0.25, armSwing: 0.4, squashX: 1.12, squashY: 0.88, scarfLift: 3, thruster: 0.15, visorPulse: 0.9 },
  // 15: Dash
  { bobY: 2, lean: 0.34, stride: 1.1, armSwing: -1.1, squashX: 1.14, squashY: 0.88, scarfLift: 11, thruster: 1.35, visorPulse: 1.0 },
  // 16-19: Carry (16 idle, 17-19 run)
  { bobY: 1, lean: 0.03, stride: 0, armSwing: 0, squashX: 1.01, squashY: 0.99, scarfLift: 1.5, thruster: 0.3, visorPulse: 0.95, carry: true },
  { bobY: -1, lean: 0.12, stride: 0.85, armSwing: 0, squashX: 0.99, squashY: 1.02, scarfLift: 5, thruster: 0.55, visorPulse: 1.0, carry: true },
  { bobY: 1.5, lean: 0.14, stride: 0, armSwing: 0, squashX: 1.02, squashY: 0.98, scarfLift: 6, thruster: 0.5, visorPulse: 0.95, carry: true },
  { bobY: -1, lean: 0.12, stride: -0.85, armSwing: 0, squashX: 0.99, squashY: 1.02, scarfLift: 5, thruster: 0.55, visorPulse: 1.0, carry: true },
  // 20: Interact
  { bobY: 1, lean: 0.14, stride: 0.2, armSwing: 0.8, squashX: 1, squashY: 1, scarfLift: 2, thruster: 0.35, visorPulse: 1.0, interact: true },
  // 21-22: Victory
  { bobY: -2, lean: -0.04, stride: 0.2, armSwing: -1.2, squashX: 0.96, squashY: 1.05, scarfLift: 4, thruster: 0.7, visorPulse: 1.0, victory: true },
  { bobY: -4, lean: -0.02, stride: 0.2, armSwing: -1.3, squashX: 0.98, squashY: 1.03, scarfLift: 6, thruster: 0.9, visorPulse: 1.0, victory: true },
];

function drawLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  color: string,
  highlight: string,
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.lineWidth = Math.max(2, width * 0.32);
  ctx.strokeStyle = highlight;
  ctx.beginPath();
  ctx.moveTo(x1 - 1, y1);
  ctx.lineTo(x2 - 1, y2);
  ctx.stroke();
  ctx.restore();
}

function drawPose(ctx: CanvasRenderingContext2D, ox: number, oy: number, pose: Pose): void {
  ctx.save();
  const footY = oy + 88;
  const centerX = ox + 40;
  ctx.translate(centerX, footY);
  ctx.scale(pose.squashX, pose.squashY);
  ctx.rotate(pose.lean);
  ctx.translate(-centerX, -footY);
  ctx.translate(ox, oy + pose.bobY);

  // Subtle ground shadow / aura behind character
  const aura = ctx.createRadialGradient(40, 48, 4, 40, 48, 34);
  aura.addColorStop(0, 'rgba(34, 211, 238, 0.16)');
  aura.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(4, 12, 72, 76);

  // Flowing cyber-scarf behind body
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(31, 41);
  ctx.quadraticCurveTo(16, 44 + pose.scarfLift * 0.4, 9 - pose.scarfLift * 0.5, 53 + pose.scarfLift * 0.6);
  ctx.quadraticCurveTo(18, 56 + pose.scarfLift * 0.3, 33, 47);
  ctx.closePath();
  const scarfGrad = ctx.createLinearGradient(8, 42, 34, 54);
  scarfGrad.addColorStop(0, '#f59e0b');
  scarfGrad.addColorStop(0.55, '#fbbf24');
  scarfGrad.addColorStop(1, '#0891b2');
  ctx.fillStyle = scarfGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // Thruster backpack
  ctx.save();
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(22, 42, 11, 20, 4);
  ctx.fill();
  ctx.stroke();

  if (pose.thruster > 0.25) {
    const flameLen = 7 + pose.thruster * 13;
    const flameGrad = ctx.createLinearGradient(25, 62, 25, 62 + flameLen);
    flameGrad.addColorStop(0, '#e0f2fe');
    flameGrad.addColorStop(0.4, '#22d3ee');
    flameGrad.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = flameGrad;
    ctx.beginPath();
    ctx.moveTo(23, 62);
    ctx.lineTo(31, 62);
    ctx.lineTo(25 - pose.lean * 8, 62 + flameLen);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Back leg
  const backHipX = 35;
  const frontHipX = 45;
  const hipY = 63;
  const backFootX = 33 - pose.stride * 11;
  const backFootY = 85 - Math.max(0, -pose.stride) * 4;
  drawLimb(ctx, backHipX, hipY, backFootX, backFootY, 7.5, '#0f172a', '#1e3a5f');
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(backFootX - 4, backFootY - 2, 11, 6, 3);
  ctx.fill();

  // Back arm
  if (!pose.carry) {
    const backShoulderX = 33;
    const shoulderY = 46;
    const backHandX = 27 - pose.armSwing * 9;
    const backHandY = pose.victory ? 24 : 58 + Math.abs(pose.armSwing) * 2;
    drawLimb(ctx, backShoulderX, shoulderY, backHandX, backHandY, 6, '#172554', '#334155');
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(backHandX, backHandY, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Torso armor
  const torsoGrad = ctx.createLinearGradient(28, 40, 52, 66);
  torsoGrad.addColorStop(0, '#1e293b');
  torsoGrad.addColorStop(0.5, '#0f172a');
  torsoGrad.addColorStop(1, '#09111e');
  ctx.fillStyle = torsoGrad;
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(29, 41, 22, 24, 7);
  ctx.fill();
  ctx.stroke();

  // Chest energy core
  ctx.fillStyle = `rgba(34, 211, 238, ${0.7 + pose.visorPulse * 0.3})`;
  ctx.beginPath();
  ctx.arc(42, 51, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ecfeff';
  ctx.beginPath();
  ctx.arc(42, 51, 2.0, 0, Math.PI * 2);
  ctx.fill();

  // Gold belt trim
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(31, 60, 18, 2.5);

  // Front leg
  const frontFootX = 46 + pose.stride * 11;
  const frontFootY = 85 - Math.max(0, pose.stride) * 4;
  drawLimb(ctx, frontHipX, hipY, frontFootX, frontFootY, 8, '#1e293b', '#38bdf8');
  // Boot with cyan sole
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(frontFootX - 4, frontFootY - 2, 12, 6.5, 3);
  ctx.fill();
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(frontFootX - 3, frontFootY + 3, 10, 1.8);

  // Helmet / Head
  const headX = 25;
  const headY = 12;
  const helmGrad = ctx.createLinearGradient(headX, headY, headX + 30, headY + 30);
  helmGrad.addColorStop(0, '#1e3a5f');
  helmGrad.addColorStop(0.55, '#0f172a');
  helmGrad.addColorStop(1, '#07111f');
  ctx.fillStyle = helmGrad;
  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(headX, headY, 30, 29, 11);
  ctx.fill();
  ctx.stroke();

  // Helmet crest / antenna fin
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(31, headY);
  ctx.lineTo(39, headY - 5);
  ctx.lineTo(44, headY);
  ctx.closePath();
  ctx.fill();

  // Glowing Visor
  const visorGrad = ctx.createLinearGradient(headX + 10, headY + 8, headX + 28, headY + 21);
  visorGrad.addColorStop(0, '#0284c7');
  visorGrad.addColorStop(0.5, '#22d3ee');
  visorGrad.addColorStop(1, '#a5f3fc');
  ctx.fillStyle = visorGrad;
  ctx.beginPath();
  ctx.roundRect(headX + 9, headY + 8, 19, 13, 5);
  ctx.fill();

  // Visor reflection streak
  ctx.fillStyle = `rgba(236, 254, 255, ${0.75 * pose.visorPulse})`;
  ctx.beginPath();
  ctx.roundRect(headX + 12, headY + 10.5, 13, 3.5, 2);
  ctx.fill();

  // Front arm
  const frontShoulderX = 43;
  const shoulderY = 46;
  let handX = 49 + pose.armSwing * 10;
  let handY = 58 - Math.abs(pose.armSwing) * 2;
  if (pose.carry) {
    handX = 46;
    handY = 28;
  } else if (pose.interact) {
    handX = 62;
    handY = 44;
  } else if (pose.victory) {
    handX = 56;
    handY = 20;
  }
  drawLimb(ctx, frontShoulderX, shoulderY, handX, handY, 6.5, '#1e293b', '#67e8f9');
  ctx.fillStyle = pose.victory ? '#fbbf24' : '#22d3ee';
  ctx.beginPath();
  ctx.arc(handX, handY, 3.6, 0, Math.PI * 2);
  ctx.fill();

  if (pose.interact) {
    // Holo-scan ring from glove
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(handX + 5, handY, 6, -0.8, 0.8);
    ctx.stroke();
  }

  ctx.restore();
}

export function createExplorerSpriteSheet(scene: Phaser.Scene): void {
  if (scene.textures.exists('explorer')) return;
  const totalFrames = POSES.length;
  const canvasTex = scene.textures.createCanvas('explorer', EXPLORER_FRAME_WIDTH * totalFrames, EXPLORER_FRAME_HEIGHT);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.clearRect(0, 0, EXPLORER_FRAME_WIDTH * totalFrames, EXPLORER_FRAME_HEIGHT);
  POSES.forEach((pose, index) => {
    drawPose(ctx, index * EXPLORER_FRAME_WIDTH, 0, pose);
  });
  canvasTex.refresh();

  // Slice into sprite-sheet frames
  for (let i = 0; i < totalFrames; i += 1) {
    canvasTex.add(i, 0, i * EXPLORER_FRAME_WIDTH, 0, EXPLORER_FRAME_WIDTH, EXPLORER_FRAME_HEIGHT);
  }

  const anims = scene.anims;
  const defineAnim = (key: string, start: number, end: number, frameRate: number, repeat = -1) => {
    if (anims.exists(key)) return;
    anims.create({
      key,
      frames: anims.generateFrameNumbers('explorer', { start, end }),
      frameRate,
      repeat,
    });
  };

  defineAnim('explorer-idle', 0, 3, 6, -1);
  defineAnim('explorer-run', 4, 9, 13, -1);
  defineAnim('explorer-jump', 10, 11, 10, 0);
  defineAnim('explorer-fall', 12, 13, 8, -1);
  defineAnim('explorer-land', 14, 14, 12, 0);
  defineAnim('explorer-dash', 15, 15, 12, 0);
  defineAnim('explorer-carry-idle', 16, 16, 6, -1);
  defineAnim('explorer-carry-run', 17, 19, 11, -1);
  defineAnim('explorer-interact', 20, 20, 10, 0);
  defineAnim('explorer-victory', 21, 22, 6, -1);
}
