import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, PLAYER, WORLD_HEIGHT } from '../config/constants';
import { eventBridge } from '../core/EventBridge';
import { Player } from '../entities/Player';
import { levelsById, nextLevelId } from '../levels/levelCatalog';
import { withinRadius } from '../systems/proximity';
import { MissionState, type AnswerOption, type FeedbackState, type GameResult, type HudState, type LevelDefinition, type LevelId } from '../types/game';
import { audioManager } from '../../services/AudioManager';
import { sessionManager } from '../managers/SessionManager';
import { rankedJourney, type PlayMode } from '../../services/gameSessionService';
import { practiceQuestion, type VisibleQuestion } from '../../services/questionService';
import { onlineMessage, OnlineError } from '../../lib/supabase';

type CapsuleSprite = Phaser.Physics.Arcade.Sprite & { answerData: AnswerOption };
interface MovingPlatform { image: Phaser.Physics.Arcade.Image; originX: number; originY: number; axis: 'x' | 'y'; distance: number; duration: number }

export class GameScene extends Phaser.Scene {
  private level!: LevelDefinition;
  private player!: Player;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private barriers!: Phaser.Physics.Arcade.StaticGroup;
  private movingPlatforms: MovingPlatform[] = [];
  private terminal!: Phaser.GameObjects.Image;
  private checkpoint!: Phaser.GameObjects.Image;
  private portal!: Phaser.GameObjects.Image;
  private background!: Phaser.GameObjects.TileSprite;
  private capsules = new Map<string, CapsuleSprite>();
  private capsuleLabels = new Map<string, Phaser.GameObjects.Text>();
  private carriedAnswerId: string | null = null;
  private carriedVisual!: Phaser.GameObjects.Image;
  private interactKey!: Phaser.Input.Keyboard.Key;
  private dropKey!: Phaser.Input.Keyboard.Key;
  private hintKey!: Phaser.Input.Keyboard.Key;
  private escapeKey!: Phaser.Input.Keyboard.Key;
  private questionIndex = 0;
  private missionState = MissionState.INACTIVE;
  private questionOpen = false;
  private hintUsed = false;
  private hintText: string | null = null;
  private portalUnlocked = false;
  private leavingLevel = false;
  private checkpointReached = false;
  private respawnPoint = new Phaser.Math.Vector2();
  private feedback: FeedbackState | null = null;
  private feedbackTimer?: Phaser.Time.TimerEvent;
  private inputLockUntil = 0;
  private questionStartedAt = 0;
  private navigationHelpShown = false;
  private lastHudTick = 0;
  private lastPrompt: string | null = null;
  private unsubscribePause?: () => void;
  private unsubscribeResume?: () => void;
  private reactorCores: Phaser.GameObjects.Image[] = [];
  private capsuleColliders: Phaser.Physics.Arcade.Collider[] = [];
  private mode: PlayMode = 'practice';
  private question: VisibleQuestion | null = null;
  private onlineState: HudState['online'];
  private retryWhenOnline?: () => void;
  private reconnect = () => { if (this.scene.isActive()) this.retryWhenOnline?.(); };

  constructor() { super('GameScene'); }

  create(data: { levelId?: LevelId; mode?: PlayMode }): void {
    this.level = levelsById.get(data.levelId ?? 'level-1')!;
    this.registry.set('currentLevelId', this.level.id);
    this.mode = data.mode ?? 'practice';
    if (this.mode === 'practice') sessionManager.beginLevel(this.level.id);
    this.resetRuntimeState();
    this.physics.world.setBounds(0, 0, this.level.worldWidth, WORLD_HEIGHT + 240);
    this.physics.world.gravity.y = 0;
    this.createBackground();
    this.createPlatforms();
    this.createObjectives();

    this.player = new Player(this, this.level.spawn.x, this.level.spawn.y);
    (this.player.body as Phaser.Physics.Arcade.Body).setGravityY(PLAYER.gravity);
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(this.player, this.barriers);
    this.movingPlatforms.forEach((platform) => this.physics.add.collider(this.player, platform.image));

    this.carriedVisual = this.add.image(0, 0, 'capsule').setScale(0.72).setVisible(false).setDepth(30).setTint(this.level.accent);
    const keyboard = this.input.keyboard!;
    this.interactKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.dropKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Q);
    this.hintKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.H);
    this.escapeKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    this.cameras.main.setBounds(0, 0, this.level.worldWidth, WORLD_HEIGHT).setZoom(1);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.09, 0, 55).setDeadzone(220, 150).fadeIn(450, 3, 7, 18);
    audioManager.startMusic(this.level.musicNotes);
    this.unsubscribePause = eventBridge.on('ui:pause', () => this.pauseGame());
    this.unsubscribeResume = eventBridge.on('ui:resume', () => this.publishHud(true));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    if (this.mode === 'ranked') window.addEventListener('online', this.reconnect);
    this.showFeedback('info', `Cấp ${this.level.index}: ${this.level.name}. Hãy kích hoạt thiết bị đầu cuối.`, 3600);
    if (this.mode === 'ranked' && rankedJourney.progress) {
      const completed = this.level.questionIds.filter((id) => rankedJourney.progress!.completedQuestionIds.includes(id)).length;
      this.reactorCores.slice(0, completed).forEach((core) => core.setTexture('core-on'));
      this.questionIndex = Math.min(completed, this.level.questionIds.length - 1);
      if (completed === this.level.questionIds.length) this.advanceAfterCorrect();
    }
    this.publishHud(true);
  }

  update(time: number, delta: number): void {
    if (this.leavingLevel) return;
    if (this.mode === 'practice') sessionManager.tick(delta);
    this.player.update(time);
    this.player.carryingPose(this.carriedAnswerId !== null);
    this.background.tilePositionX = this.cameras.main.scrollX * 0.13;
    this.carriedVisual.setPosition(this.player.x, this.player.y - 65).setFlipX(this.player.flipX);
    this.updateMovingPlatforms(time);
    this.capsules.forEach((capsule, id) => {
      if (capsule.visible && capsule.y > WORLD_HEIGHT + 80) this.resetCapsule(id);
      this.capsuleLabels.get(id)?.setPosition(capsule.x, capsule.y - 48).setVisible(capsule.visible);
    });

    if (this.player.y > WORLD_HEIGHT + 80) this.respawn();
    this.updateCheckpoint();
    if (!this.navigationHelpShown && this.questionStartedAt > 0 && time - this.questionStartedAt > 45000 && this.missionState === MissionState.SEARCHING_ANSWER) {
      this.navigationHelpShown = true;
      this.showFeedback('info', 'Hỗ trợ định hướng: các viên đáp án phát sáng nằm dọc theo tuyến bệ phía trước.', 4200);
    }

    const prompt = this.getInteractionPrompt();
    if (Phaser.Input.Keyboard.JustDown(this.interactKey)) this.interact(time);
    if (Phaser.Input.Keyboard.JustDown(this.dropKey)) this.dropCapsule();
    if (Phaser.Input.Keyboard.JustDown(this.hintKey)) this.useHint();
    if (Phaser.Input.Keyboard.JustDown(this.escapeKey)) this.pauseGame();
    if (prompt !== this.lastPrompt || time - this.lastHudTick >= 100) {
      this.lastPrompt = prompt;
      this.lastHudTick = time;
      this.publishHud();
    }
  }

  private resetRuntimeState(): void {
    this.questionIndex = 0;
    this.missionState = MissionState.INACTIVE;
    this.questionOpen = false;
    this.hintUsed = false;
    this.hintText = null;
    this.portalUnlocked = false;
    this.leavingLevel = false;
    this.checkpointReached = false;
    this.feedback = null;
    this.feedbackTimer = undefined;
    this.carriedAnswerId = null;
    this.inputLockUntil = 0;
    this.questionStartedAt = 0;
    this.navigationHelpShown = false;
    this.lastHudTick = 0;
    this.lastPrompt = null;
    this.reactorCores = [];
    this.question = null;
    this.onlineState = this.mode === 'ranked' ? 'ready' : undefined;
    this.retryWhenOnline = undefined;
    this.respawnPoint.set(this.level.spawn.x, this.level.spawn.y);
  }

  private get currentQuestion(): VisibleQuestion {
    return this.question!;
  }

  private createBackground(): void {
    this.background = this.add.tileSprite(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, this.level.backgroundKey)
      .setScrollFactor(0).setDepth(-20).setTint(0xb7c2d8);
    this.add.tileSprite(this.level.worldWidth / 2, 735, this.level.worldWidth, 170, 'platform').setTileScale(1.3).setTint(0x07111f).setAlpha(0.5).setDepth(-4);
    this.add.particles(0, 0, 'spark', {
      x: { min: 0, max: this.level.worldWidth }, y: { min: 80, max: 600 }, lifespan: { min: 2400, max: 5000 },
      speedY: { min: -10, max: -3 }, scale: { start: 0.35, end: 0 }, alpha: { start: 0.4, end: 0 }, frequency: 250, tint: this.level.accent,
    }).setDepth(-10).setScrollFactor(0.45).setBlendMode(Phaser.BlendModes.ADD);
    for (let x = 180; x < this.level.worldWidth; x += 390) {
      this.add.rectangle(x, 748, 5, 22, this.level.accent, 0.55).setDepth(5);
      this.add.rectangle(x + 16, 748, 23, 4, COLORS.violet, 0.45).setDepth(5);
    }
  }

  private createPlatforms(): void {
    this.platforms = this.physics.add.staticGroup();
    this.level.platforms.forEach(({ x, y, width }) => {
      const platform = this.platforms.create(x + width / 2, y, 'platform') as Phaser.Physics.Arcade.Image;
      platform.setDisplaySize(width, 34).setTint(this.level.accent).refreshBody().setDepth(4);
      if (y < 780) this.enableLandingOnly(platform);
    });
    this.movingPlatforms = (this.level.movingPlatforms ?? []).map((spec) => {
      const image = this.physics.add.image(spec.x + spec.width / 2, spec.y, 'platform').setDisplaySize(spec.width, 34).setTint(this.level.accent).setImmovable(true).setDepth(5);
      (image.body as Phaser.Physics.Arcade.Body).setAllowGravity(false).setDirectControl();
      this.enableLandingOnly(image);
      return { image, originX: image.x, originY: image.y, axis: spec.axis, distance: spec.distance, duration: spec.duration };
    });
    this.barriers = this.physics.add.staticGroup();
    (this.level.barriers ?? []).forEach(({ x, y }) => {
      const barrier = this.barriers.create(x, y, 'energy-barrier') as Phaser.Physics.Arcade.Image;
      barrier.setTint(this.level.accent).refreshBody().setDepth(6);
      this.tweens.add({ targets: barrier, alpha: { from: 0.5, to: 1 }, duration: 420, yoyo: true, repeat: -1 });
    });
  }

  private enableLandingOnly(platform: Phaser.Physics.Arcade.Image): void {
    const collision = platform.body!.checkCollision;
    collision.left = false;
    collision.right = false;
    collision.down = false;
  }

  private updateMovingPlatforms(time: number): void {
    this.movingPlatforms.forEach((platform) => {
      const offset = Math.sin((time / platform.duration) * Math.PI * 2) * platform.distance;
      if (platform.axis === 'x') platform.image.x = platform.originX + offset;
      else platform.image.y = platform.originY + offset;
    });
  }

  private createObjectives(): void {
    this.terminal = this.add.image(this.level.terminal.x, this.level.terminal.y, 'terminal').setDepth(8).setTint(this.level.accent);
    this.add.text(this.level.terminal.x, this.level.terminal.y - 98, 'THIẾT BỊ TRI THỨC', { fontFamily: 'Arial', fontSize: '12px', color: this.level.accentCss, backgroundColor: '#07111fcc', padding: { x: 8, y: 4 } }).setOrigin(0.5).setDepth(9);
    this.tweens.add({ targets: this.terminal, alpha: { from: 0.78, to: 1 }, duration: 760, yoyo: true, repeat: -1 });
    this.checkpoint = this.add.image(this.level.checkpoint.x, this.level.checkpoint.y, 'checkpoint').setDepth(7).setTint(this.level.accent);
    this.add.text(this.level.checkpoint.x, this.level.checkpoint.y - 76, 'ĐIỂM AN TOÀN', { fontFamily: 'Arial', fontSize: '11px', color: '#e2e8f0' }).setOrigin(0.5).setDepth(8);
    this.portal = this.add.image(this.level.portal.x, this.level.portal.y, 'portal-locked').setDepth(7);
    this.add.text(this.level.portal.x, this.level.portal.y - 105, this.level.index === 4 ? 'CỔNG TRI THỨC' : 'CỔNG CHUYỂN CẤP', { fontFamily: 'Arial', fontSize: '12px', color: '#cbd5e1', backgroundColor: '#07111fcc', padding: { x: 8, y: 4 } }).setOrigin(0.5).setDepth(9);
    if (this.level.id === 'level-4') {
      for (let index = 0; index < 4; index += 1) this.reactorCores.push(this.add.image(1050 + index * 170, 305, 'core-off').setScrollFactor(0.55).setDepth(-1));
    }
  }

  private activateQuestion(): void {
    if (this.missionState !== MissionState.INACTIVE) return;
    if (this.mode === 'ranked') {
      this.requestOnline(async () => {
        const question = await rankedJourney.currentQuestion();
        if (question?.id !== this.level.questionIds[this.questionIndex]) throw new OnlineError('stale_question');
        this.openQuestion(question, question.usedHint);
        const pendingAnswer = rankedJourney.pendingAnswer(question.id);
        const pendingCapsule = pendingAnswer ? this.capsules.get(pendingAnswer) : undefined;
        if (pendingCapsule) this.collectCapsule(pendingCapsule);
      });
      return;
    }
    this.openQuestion(practiceQuestion(this.level.questionIds[this.questionIndex]));
  }

  private openQuestion(question: VisibleQuestion, hint: string | null = null): void {
    this.question = question;
    this.missionState = MissionState.QUESTION_ACTIVATED;
    this.questionOpen = true;
    this.hintUsed = hint !== null;
    this.hintText = hint;
    this.navigationHelpShown = false;
    this.questionStartedAt = this.time.now;
    this.spawnCapsules();
    this.missionState = MissionState.SEARCHING_ANSWER;
    audioManager.play('interact');
    this.showFeedback('info', 'Ba viên đáp án đã được triển khai. Hãy đọc kỹ và mang một viên trở lại.', 3300);
  }

  private spawnCapsules(): void {
    this.clearCapsules();
    const randomized = Phaser.Utils.Array.Shuffle([...this.currentQuestion.answers]);
    randomized.forEach((answer, index) => {
      const spawn = this.level.capsuleSpawns[index];
      const capsule = this.physics.add.sprite(spawn.x, spawn.y, 'capsule').setDepth(12).setTint(this.level.accent) as CapsuleSprite;
      capsule.answerData = answer;
      capsule.setGravityY(900).setBounce(0.12).setDragX(650).setCollideWorldBounds(true);
      (capsule.body as Phaser.Physics.Arcade.Body).setSize(32, 50).setOffset(5, 4);
      this.capsuleColliders.push(this.physics.add.collider(capsule, this.platforms));
      this.movingPlatforms.forEach((platform) => this.capsuleColliders.push(this.physics.add.collider(capsule, platform.image)));
      this.tweens.add({ targets: capsule, angle: { from: -2, to: 2 }, duration: 820 + index * 90, yoyo: true, repeat: -1 });
      const shortLabel = answer.text.length > 34 ? `${answer.text.slice(0, 33)}…` : answer.text;
      const label = this.add.text(spawn.x, spawn.y - 48, `${String.fromCharCode(65 + index)} • ${shortLabel}`, {
        fontFamily: 'Arial', fontSize: '11px', color: '#f8fafc', backgroundColor: '#020617dd', padding: { x: 7, y: 4 },
      }).setOrigin(0.5).setDepth(13);
      this.capsules.set(answer.id, capsule);
      this.capsuleLabels.set(answer.id, label);
    });
  }

  private clearCapsules(): void {
    this.capsuleColliders.forEach((collider) => collider.destroy());
    this.capsuleColliders = [];
    this.capsules.forEach((capsule) => capsule.destroy());
    this.capsuleLabels.forEach((label) => label.destroy());
    this.capsules.clear();
    this.capsuleLabels.clear();
  }

  private getInteractionPrompt(): string | null {
    if (this.onlineState === 'pending') return 'Đang chờ xác nhận từ máy chủ…';
    if (withinRadius(this.player, this.portal, 125)) return this.portalUnlocked ? '[E] Đi qua cổng chuyển cấp' : 'Cổng chưa đủ năng lượng tri thức';
    if (withinRadius(this.player, this.terminal, 130)) {
      if (this.missionState === MissionState.INACTIVE) return '[E] Kích hoạt câu hỏi';
      if (this.missionState === MissionState.CARRYING_ANSWER) return '[E] Nộp viên đáp án';
      if (this.missionState === MissionState.CORRECT_FEEDBACK || this.missionState === MissionState.MISSION_COMPLETED) return '[E] Tiếp tục sau phần giải thích';
      return '[E] Xem lại câu hỏi';
    }
    const nearby = this.findNearbyCapsule();
    if (nearby) return this.carriedAnswerId ? 'Bạn chỉ có thể mang một viên' : '[E] Thu thập viên đáp án';
    if (this.carriedAnswerId) return '[Q] Đặt viên đáp án xuống';
    if (this.questionOpen && !this.hintUsed) return '[H] Sử dụng gợi ý (-10 điểm)';
    return null;
  }

  private interact(time: number): void {
    if (time < this.inputLockUntil || this.onlineState === 'pending') return;
    audioManager.unlock();
    if (withinRadius(this.player, this.portal, 125)) {
      if (this.portalUnlocked && this.missionState === MissionState.LEVEL_COMPLETED) this.completeLevel();
      else this.showFeedback('error', 'Hãy hoàn thành tất cả nhiệm vụ tri thức trước.', 2200);
      return;
    }
    if (withinRadius(this.player, this.terminal, 130)) {
      if (this.missionState === MissionState.INACTIVE) this.activateQuestion();
      else if (this.missionState === MissionState.CARRYING_ANSWER) this.submitCapsule();
      else if (this.missionState === MissionState.CORRECT_FEEDBACK || this.missionState === MissionState.MISSION_COMPLETED) this.advanceAfterCorrect();
      else { this.questionOpen = true; audioManager.play('interact'); }
      return;
    }
    const capsule = this.findNearbyCapsule();
    if (capsule && !this.carriedAnswerId && this.missionState === MissionState.SEARCHING_ANSWER) this.collectCapsule(capsule);
  }

  private findNearbyCapsule(): CapsuleSprite | null {
    let nearest: CapsuleSprite | null = null;
    let best = Number.POSITIVE_INFINITY;
    this.capsules.forEach((capsule) => {
      if (!capsule.active || !capsule.visible) return;
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, capsule.x, capsule.y);
      if (distance < 100 && distance < best) { nearest = capsule; best = distance; }
    });
    return nearest;
  }

  private collectCapsule(capsule: CapsuleSprite): void {
    this.carriedAnswerId = capsule.answerData.id;
    capsule.disableBody(true, true);
    this.capsuleLabels.get(capsule.answerData.id)?.setVisible(false);
    this.carriedVisual.setVisible(true);
    this.missionState = MissionState.CARRYING_ANSWER;
    audioManager.play('collect');
    this.spawnBurst(this.player.x, this.player.y - 15, this.level.accent);
    this.showFeedback('info', `Đang mang: ${capsule.answerData.text}`, 1800);
  }

  private dropCapsule(): void {
    if (!this.carriedAnswerId || this.missionState !== MissionState.CARRYING_ANSWER) return;
    if (this.mode === 'ranked' && (this.onlineState === 'pending' || rankedJourney.pendingAnswer(this.currentQuestion.id))) return;
    const capsule = this.capsules.get(this.carriedAnswerId)!;
    capsule.enableBody(true, this.player.x + (this.player.flipX ? -48 : 48), this.player.y - 15, true, true);
    capsule.setVelocity(this.player.flipX ? -90 : 90, -120);
    this.capsuleLabels.get(this.carriedAnswerId)?.setVisible(true);
    this.carriedAnswerId = null;
    this.carriedVisual.setVisible(false);
    this.missionState = MissionState.SEARCHING_ANSWER;
    audioManager.play('drop');
    this.showFeedback('info', 'Đã đặt viên đáp án xuống.', 1400);
  }

  private returnCarriedCapsule(): void {
    if (!this.carriedAnswerId) return;
    this.resetCapsule(this.carriedAnswerId);
    this.carriedAnswerId = null;
    this.carriedVisual.setVisible(false);
    this.missionState = MissionState.SEARCHING_ANSWER;
  }

  private resetCapsule(id: string): void {
    const spawn = this.level.capsuleSpawns[[...this.capsules.keys()].indexOf(id)];
    this.capsules.get(id)!.enableBody(true, spawn.x, spawn.y, true, true).setVelocity(0, 0);
  }

  private submitCapsule(): void {
    if (!this.carriedAnswerId || this.missionState !== MissionState.CARRYING_ANSWER) return;
    const answerId = this.carriedAnswerId;
    if (this.mode === 'ranked') {
      this.requestOnline(async () => {
        const answer = await rankedJourney.submit(this.currentQuestion.id, answerId);
        this.resolveSubmission(answerId, answer.correct, answer.explanation ?? undefined, answer.example ?? undefined);
      });
      return;
    }
    const question = practiceQuestion(this.currentQuestion.id);
    const correct = answerId === question.correctAnswerId;
    sessionManager.recordAttempt(question.id, answerId, correct, this.hintUsed);
    this.resolveSubmission(answerId, correct, question.explanation, question.realLifeExample);
  }

  private resolveSubmission(answerId: string, correct: boolean, explanation?: string, example?: string): void {
    this.missionState = MissionState.ANSWER_SUBMITTED;
    this.carriedAnswerId = null;
    this.carriedVisual.setVisible(false);
    this.inputLockUntil = this.time.now + 850;
    if (correct) {
      this.missionState = this.questionIndex === this.level.questionIds.length - 1 ? MissionState.MISSION_COMPLETED : MissionState.CORRECT_FEEDBACK;
      this.clearCapsules();
      audioManager.play('correct');
      this.cameras.main.shake(220, 0.005);
      this.spawnBurst(this.terminal.x, this.terminal.y - 60, COLORS.green);
      if (this.level.id === 'level-4') this.activateNextCore();
      this.feedbackTimer?.remove(false);
      this.feedback = { kind: 'success', message: '+100 • Chính xác!', explanation, example };
      this.publishHud();
    } else {
      this.missionState = MissionState.INCORRECT_FEEDBACK;
      audioManager.play('incorrect');
      this.cameras.main.shake(160, 0.006);
      this.spawnBurst(this.terminal.x, this.terminal.y - 60, COLORS.rose);
      this.showFeedback('error', '-20 • Chưa chính xác. Hãy xem lại khái niệm và thử một viên khác.', 3200);
      this.time.delayedCall(700, () => {
        this.resetCapsule(answerId);
        this.missionState = MissionState.SEARCHING_ANSWER;
        this.publishHud();
      });
    }
  }

  private advanceAfterCorrect(): void {
    this.feedback = null;
    if (this.questionIndex >= this.level.questionIds.length - 1) {
      this.missionState = MissionState.LEVEL_COMPLETED;
      this.questionOpen = false;
      this.portalUnlocked = true;
      this.portal.setTexture('portal-open').setTint(this.level.accent);
      this.tweens.add({ targets: this.portal, scale: { from: 0.96, to: 1.04 }, duration: 850, yoyo: true, repeat: -1 });
      this.add.particles(this.portal.x, this.portal.y, 'spark', { speed: { min: 20, max: 70 }, lifespan: 900, scale: { start: 0.6, end: 0 }, frequency: 90, tint: this.level.accent, blendMode: 'ADD' }).setDepth(9);
      audioManager.play('portal');
      this.showFeedback('success', 'Tất cả nhiệm vụ đã hoàn thành. Cổng chuyển cấp đã mở!', 4000);
    } else {
      this.questionIndex += 1;
      this.questionOpen = false;
      this.hintUsed = false;
      this.hintText = null;
      this.missionState = MissionState.INACTIVE;
      this.showFeedback('info', `Nhiệm vụ ${this.questionIndex + 1}/${this.level.questionIds.length} đã sẵn sàng tại thiết bị đầu cuối.`, 2600);
    }
  }

  private useHint(): void {
    if (!this.questionOpen || this.hintUsed || ![MissionState.SEARCHING_ANSWER, MissionState.CARRYING_ANSWER].includes(this.missionState)) return;
    if (this.mode === 'ranked') {
      this.requestOnline(async () => this.displayHint(await rankedJourney.hint(this.currentQuestion.id)));
      return;
    }
    if (!sessionManager.useHint(this.currentQuestion.id)) return;
    this.displayHint(practiceQuestion(this.currentQuestion.id).hint);
  }

  private displayHint(hint: string): void {
    this.hintUsed = true;
    this.hintText = hint;
    audioManager.play('interact');
    this.showFeedback('info', `Gợi ý (-10): ${this.hintText}`, 5200);
  }

  private activateNextCore(): void {
    const core = this.reactorCores[this.questionIndex];
    if (!core) return;
    core.setTexture('core-on');
    this.tweens.add({ targets: core, scale: { from: 0.75, to: 1.15 }, duration: 420, yoyo: true, ease: 'Back.out' });
  }

  private updateCheckpoint(): void {
    if (!this.checkpointReached && withinRadius(this.player, this.checkpoint, 85)) {
      this.checkpointReached = true;
      this.respawnPoint.set(this.checkpoint.x, this.checkpoint.y - 80);
      this.checkpoint.setTint(COLORS.green);
      audioManager.play('collect');
      this.spawnBurst(this.checkpoint.x, this.checkpoint.y - 30, COLORS.green);
      this.showFeedback('success', 'Đã đồng bộ điểm an toàn.', 1900);
    }
  }

  private respawn(): void {
    const waitingForAnswer = this.mode === 'ranked' && this.carriedAnswerId && rankedJourney.pendingAnswer(this.currentQuestion.id);
    if (!waitingForAnswer) this.returnCarriedCapsule();
    this.player.respawn(this.respawnPoint.x, this.respawnPoint.y);
    this.cameras.main.shake(140, 0.006);
    this.showFeedback('info', 'Bộ giáp đã đưa bạn về điểm an toàn.', 2400);
  }

  private spawnBurst(x: number, y: number, tint: number): void {
    const burst = this.add.particles(x, y, 'spark', { speed: { min: 70, max: 180 }, angle: { min: 0, max: 360 }, lifespan: 550, quantity: 18, scale: { start: 0.9, end: 0 }, tint, emitting: false }).setDepth(40);
    burst.explode(18);
    this.time.delayedCall(650, () => burst.destroy());
  }

  private showFeedback(kind: FeedbackState['kind'], message: string, duration: number): void {
    if (this.feedback?.explanation) return;
    this.feedbackTimer?.remove(false);
    this.feedback = { kind, message };
    this.publishHud();
    if (duration > 0) this.feedbackTimer = this.time.delayedCall(duration, () => { this.feedback = null; this.publishHud(); });
  }

  private publishHud(force = false): void {
    if (!this.player && !force) return;
    const ranked = this.mode === 'ranked' ? rankedJourney.progress : null;
    const practice = ranked ? null : sessionManager.get();
    const carried = this.carriedAnswerId ? this.capsules.get(this.carriedAnswerId)?.answerData.text ?? null : null;
    const nearby = this.player ? this.findNearbyCapsule()?.answerData.text ?? null : null;
    eventBridge.emit('hud:update', {
      visible: true, nickname: ranked?.nickname ?? practice!.nickname,
      mission: this.portalUnlocked ? 'Đi tới cổng chuyển cấp' : this.missionState === MissionState.INACTIVE ? 'Kích hoạt câu hỏi tại thiết bị đầu cuối' : 'Tìm và vận chuyển đáp án phù hợp',
      missionState: this.missionState, score: ranked?.score ?? practice!.score,
      elapsed: ranked ? Math.max(0, Math.floor((Date.now() - Date.parse(ranked.startedAt)) / 1000)) : Math.floor(practice!.activeSeconds),
      level: this.level.name, levelIndex: this.level.index,
      completedLevels: ranked ? this.level.index - 1 + Number(this.portalUnlocked) : practice!.completedLevelIds.length,
      questionProgress: `${Math.min(this.questionIndex + 1, this.level.questionIds.length)}/${this.level.questionIds.length}`,
      carried, nearbyAnswer: nearby, prompt: this.getInteractionPrompt(), dashReady: this.player ? this.player.dashReadiness(this.time.now) : 1,
      feedback: this.feedback, questionOpen: this.questionOpen, question: this.questionOpen ? this.currentQuestion : null,
      hintAvailable: this.questionOpen && !this.hintUsed, hintText: this.hintText, portalUnlocked: this.portalUnlocked, online: this.onlineState,
    } satisfies HudState);
  }

  private pauseGame(): void {
    if (!this.scene.isActive() || this.leavingLevel || this.onlineState === 'pending') return;
    this.scene.pause();
    this.scene.launch('PauseScene', { levelId: this.level.id, mode: this.mode });
  }

  private completeLevel(): void {
    if (this.leavingLevel) return;
    const next = nextLevelId(this.level.id);
    if (this.mode === 'ranked' && !next) {
      this.requestOnline(async () => this.leaveLevel(null, await rankedJourney.complete()));
      return;
    }
    if (this.mode === 'practice') sessionManager.completeLevel(this.level.id);
    this.leaveLevel(next);
  }

  private leaveLevel(next: LevelId | null, verified?: GameResult): void {
    this.leavingLevel = true;
    this.player.setVelocity(0, 0).setAcceleration(0, 0);
    audioManager.play('portal');
    this.cameras.main.fadeOut(480, 103, 232, 249);
    this.time.delayedCall(500, () => {
      const result = next ? undefined : verified ?? sessionManager.completeGame();
      this.scene.start('LevelSummaryScene', { levelId: this.level.id, nextLevelId: next, result, mode: this.mode });
    });
  }

  private requestOnline(operation: () => Promise<void>): void {
    if (this.onlineState === 'pending') return;
    this.retryWhenOnline = undefined;
    this.onlineState = 'pending';
    this.publishHud();
    void operation().then(() => {
      this.onlineState = 'ready';
      if (!this.leavingLevel && this.scene.isActive()) this.publishHud();
    }, (error) => {
      this.onlineState = 'retry';
      if (!(error instanceof OnlineError) || error.code === 'network') this.retryWhenOnline = () => this.requestOnline(operation);
      if (this.scene.isActive()) this.showFeedback('error', onlineMessage(error), 5400);
    });
  }

  private cleanup(): void {
    // Phaser clears the scene's bodies and display objects on shutdown.
    this.capsules.clear();
    this.capsuleLabels.clear();
    this.capsuleColliders = [];
    this.unsubscribePause?.();
    this.unsubscribeResume?.();
    if (this.mode === 'ranked') window.removeEventListener('online', this.reconnect);
    eventBridge.emit('hud:hide', undefined);
    this.input.keyboard?.removeAllListeners();
  }
}
