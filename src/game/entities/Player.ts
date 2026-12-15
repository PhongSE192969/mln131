import Phaser from 'phaser';
import { COLORS, PLAYER } from '../config/constants';
import { audioManager } from '../../services/AudioManager';
import { graphicsSettings } from '../../services/graphicsSettings';

export class Player extends Phaser.Physics.Arcade.Sprite {
  private readonly keys: Record<'left' | 'right' | 'leftAlt' | 'rightAlt' | 'jump' | 'jumpAlt' | 'dash', Phaser.Input.Keyboard.Key>;
  private lastGroundedAt = -1000;
  private jumpPressedAt = -1000;
  private dashEndsAt = 0;
  private lastDashAt = -PLAYER.dashCooldownMs;
  private facing = 1;
  private previousJumpDown = false;
  private wasGrounded = false;
  private landAnimUntil = 0;
  private interactAnimUntil = 0;
  private victoryMode = false;
  private nextAfterimageAt = 0;
  private nextFootstepAt = 0;
  private currentAnim = '';

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'explorer', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(true).setDepth(20);
    this.setSize(30, 62).setOffset(25, 26);
    this.setMaxVelocity(PLAYER.dashSpeed, 900);
    this.playAnim('explorer-idle');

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

  private playAnim(key: string, ignoreIfPlaying = true): void {
    if (ignoreIfPlaying && this.currentAnim === key) return;
    if (!this.scene.anims.exists(key)) return;
    this.currentAnim = key;
    this.play(key, true);
  }

  update(time: number): void {
    if (this.victoryMode) {
      this.playAnim('explorer-victory');
      return;
    }

    const body = this.body as Phaser.Physics.Arcade.Body;
    const grounded = body.blocked.down || body.touching.down;

    // Landing impact feedback
    if (grounded && !this.wasGrounded && body.velocity.y >= 0) {
      this.landAnimUntil = time + 110;
      this.spawnLandingDust();
      audioManager.play('land');
    }
    this.wasGrounded = grounded;

    if (grounded && body.velocity.y >= 0) this.lastGroundedAt = time;

    const jumpDown = this.keys.jump.isDown || this.keys.jumpAlt.isDown;
    if (jumpDown && !this.previousJumpDown) this.jumpPressedAt = time;
    this.previousJumpDown = jumpDown;

    if (time < this.dashEndsAt) {
      this.setAccelerationX(0).setVelocityX(this.facing * PLAYER.dashSpeed).setVelocityY(0);
      body.setAllowGravity(false);
      this.playAnim('explorer-dash');
      if (graphicsSettings.isHigh() && time >= this.nextAfterimageAt) {
        this.nextAfterimageAt = time + 32;
        this.spawnAfterimage();
      }
      return;
    }
    body.setAllowGravity(true);

    const canDash = time - this.lastDashAt >= PLAYER.dashCooldownMs;
    if (Phaser.Input.Keyboard.JustDown(this.keys.dash) && canDash) {
      this.lastDashAt = time;
      this.dashEndsAt = time + PLAYER.dashMs;
      this.nextAfterimageAt = 0;
      audioManager.play('dash');
      this.scene.cameras.main.shake(95, 0.0038);
      this.spawnDashBurst();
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
      this.landAnimUntil = 0;
      audioManager.play('jump');
      this.spawnJumpSparks();
    }
    if (!jumpDown && body.velocity.y < -220) this.setVelocityY(body.velocity.y * 0.74);

    if (time < this.interactAnimUntil) {
      this.playAnim('explorer-interact');
    } else if (!grounded) {
      this.playAnim(body.velocity.y < 0 ? 'explorer-jump' : 'explorer-fall');
    } else if (time < this.landAnimUntil) {
      this.playAnim('explorer-land');
    } else if (Math.abs(body.velocity.x) > 45) {
      this.playAnim('explorer-run');
      if (time >= this.nextFootstepAt) {
        this.nextFootstepAt = time + 230;
        audioManager.play('footstep');
        if (graphicsSettings.isHigh()) this.spawnFootstepDust();
      }
    } else {
      this.playAnim('explorer-idle');
    }
  }

  dashReadiness(time: number): number {
    return Phaser.Math.Clamp((time - this.lastDashAt) / PLAYER.dashCooldownMs, 0, 1);
  }

  respawn(x: number, y: number): void {
    this.dashEndsAt = 0;
    this.jumpPressedAt = -1000;
    this.lastGroundedAt = -1000;
    this.victoryMode = false;
    (this.body as Phaser.Physics.Arcade.Body).reset(x, y);
    this.setAlpha(0.35);
    this.scene.tweens.add({ targets: this, alpha: 1, duration: 350 });
  }

  carryingPose(active: boolean): void {
    if (!active || this.victoryMode) return;
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body.blocked.down || body.touching.down) {
      this.playAnim(Math.abs(body.velocity.x) > 45 ? 'explorer-carry-run' : 'explorer-carry-idle');
    }
  }

  playInteractPose(time: number): void {
    this.interactAnimUntil = time + 260;
    this.playAnim('explorer-interact', false);
  }

  playVictoryPose(): void {
    this.victoryMode = true;
    this.setVelocity(0, 0).setAcceleration(0, 0);
    this.playAnim('explorer-victory', false);
  }

  private spawnAfterimage(): void {
    const ghost = this.scene.add.image(this.x, this.y, 'explorer', 15)
      .setFlipX(this.flipX)
      .setDepth(18)
      .setTint(COLORS.cyan)
      .setAlpha(0.55)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      scaleX: 0.9,
      duration: 210,
      onComplete: () => ghost.destroy(),
    });
  }

  private spawnDashBurst(): void {
    if (!graphicsSettings.isHigh()) return;
    const p = this.scene.add.particles(this.x - this.facing * 12, this.y + 6, 'spark', {
      speed: { min: 40, max: 140 },
      angle: { min: this.facing > 0 ? 140 : -40, max: this.facing > 0 ? 220 : 40 },
      lifespan: 280,
      scale: { start: 0.75, end: 0 },
      tint: [COLORS.cyan, COLORS.violet],
      emitting: false,
    }).setDepth(19).setBlendMode(Phaser.BlendModes.ADD);
    p.explode(10);
    this.scene.time.delayedCall(340, () => p.destroy());
  }

  private spawnJumpSparks(): void {
    if (!graphicsSettings.isHigh()) return;
    const p = this.scene.add.particles(this.x, this.y + 34, 'spark', {
      speed: { min: 25, max: 85 },
      angle: { min: 55, max: 125 },
      lifespan: 260,
      scale: { start: 0.65, end: 0 },
      tint: COLORS.cyan,
      emitting: false,
    }).setDepth(19).setBlendMode(Phaser.BlendModes.ADD);
    p.explode(7);
    this.scene.time.delayedCall(300, () => p.destroy());
  }

  private spawnLandingDust(): void {
    if (!graphicsSettings.isHigh()) return;
    const p = this.scene.add.particles(this.x, this.y + 38, 'dust', {
      speedX: { min: -70, max: 70 },
      speedY: { min: -24, max: -4 },
      lifespan: 300,
      scale: { start: 0.65, end: 0.1 },
      alpha: { start: 0.55, end: 0 },
      emitting: false,
    }).setDepth(19);
    p.explode(6);
    this.scene.time.delayedCall(340, () => p.destroy());
  }

  private spawnFootstepDust(): void {
    const p = this.scene.add.particles(this.x - this.facing * 8, this.y + 39, 'dust', {
      speedX: { min: -25, max: 25 },
      speedY: { min: -16, max: -4 },
      lifespan: 220,
      scale: { start: 0.35, end: 0 },
      alpha: { start: 0.4, end: 0 },
      emitting: false,
    }).setDepth(19);
    p.explode(2);
    this.scene.time.delayedCall(260, () => p.destroy());
  }
}
