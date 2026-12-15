import Phaser from 'phaser';
import { PLAYER } from '../config/constants';
import { audioManager } from '../../services/AudioManager';

export class Player extends Phaser.Physics.Arcade.Sprite {
  private readonly keys: Record<'left' | 'right' | 'leftAlt' | 'rightAlt' | 'jump' | 'jumpAlt' | 'dash', Phaser.Input.Keyboard.Key>;
  private lastGroundedAt = -1000;
  private jumpPressedAt = -1000;
  private dashEndsAt = 0;
  private lastDashAt = -PLAYER.dashCooldownMs;
  private facing = 1;
  private previousJumpDown = false;
  private runFrame = false;
  private nextRunFrameAt = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'player-idle');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(true).setDepth(20);
    this.setSize(30, 62).setOffset(13, 8);
    this.setMaxVelocity(PLAYER.dashSpeed, 900);
    const keyboard = scene.input.keyboard!;
    this.keys = {
      left: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      leftAlt: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      rightAlt: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      jump: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      jumpAlt: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      dash: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
    };
  }

  update(time: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const grounded = body.blocked.down || body.touching.down;
    if (grounded && body.velocity.y >= 0) this.lastGroundedAt = time;

    const jumpDown = this.keys.jump.isDown || this.keys.jumpAlt.isDown;
    if (jumpDown && !this.previousJumpDown) this.jumpPressedAt = time;
    this.previousJumpDown = jumpDown;

    if (time < this.dashEndsAt) {
      this.setAccelerationX(0).setVelocityX(this.facing * PLAYER.dashSpeed).setVelocityY(0);
      body.setAllowGravity(false);
      this.setTexture('player-dash');
      return;
    }
    body.setAllowGravity(true);

    const canDash = time - this.lastDashAt >= PLAYER.dashCooldownMs;
    if (Phaser.Input.Keyboard.JustDown(this.keys.dash) && canDash) {
      this.lastDashAt = time;
      this.dashEndsAt = time + PLAYER.dashMs;
      audioManager.play('dash');
      this.scene.cameras.main.shake(90, 0.0035);
      return;
    }

    const direction = Number(this.keys.right.isDown || this.keys.rightAlt.isDown) - Number(this.keys.left.isDown || this.keys.leftAlt.isDown);
    if (direction !== 0) {
      this.facing = direction;
      this.setFlipX(direction < 0);
      this.setAccelerationX(direction * PLAYER.acceleration).setDragX(0);
    } else {
      this.setAccelerationX(0).setDragX(PLAYER.drag);
    }
    this.setMaxVelocity(PLAYER.speed, 900);

    const canCoyoteJump = time - this.lastGroundedAt <= PLAYER.coyoteMs;
    const bufferedJump = time - this.jumpPressedAt <= PLAYER.jumpBufferMs;
    if (bufferedJump && canCoyoteJump) {
      this.setVelocityY(PLAYER.jumpVelocity);
      this.jumpPressedAt = -1000;
      this.lastGroundedAt = -1000;
      audioManager.play('jump');
    }
    if (!jumpDown && body.velocity.y < -220) this.setVelocityY(body.velocity.y * 0.74);

    if (!grounded) this.setTexture(body.velocity.y < 0 ? 'player-jump' : 'player-fall');
    else if (Math.abs(body.velocity.x) > 45) {
      if (time >= this.nextRunFrameAt) {
        this.runFrame = !this.runFrame;
        this.nextRunFrameAt = time + 105;
      }
      this.setTexture(this.runFrame ? 'player-run-a' : 'player-run-b');
    } else this.setTexture('player-idle');
  }

  dashReadiness(time: number): number {
    return Phaser.Math.Clamp((time - this.lastDashAt) / PLAYER.dashCooldownMs, 0, 1);
  }

  respawn(x: number, y: number): void {
    this.dashEndsAt = 0;
    this.jumpPressedAt = -1000;
    this.lastGroundedAt = -1000;
    (this.body as Phaser.Physics.Arcade.Body).reset(x, y);
  }

  carryingPose(active: boolean): void {
    if (active && (this.body as Phaser.Physics.Arcade.Body).blocked.down) this.setTexture('player-carry');
  }
}
