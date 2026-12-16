import { controls, type Action } from '../core/controls';
import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, PLAYER, WORLD_HEIGHT } from '../config/constants';
import { eventBridge } from '../core/EventBridge';
import { Player } from '../entities/Player';
import { levelsById, nextLevelId } from '../levels/levelCatalog';
import { withinRadius } from '../systems/proximity';
import { MissionState, type AnswerOption, type FeedbackState, type GameResult, type HudState, type LevelDefinition, type LevelId } from '../types/game';
import { audioManager } from '../../services/AudioManager';
import { graphicsSettings } from '../../services/graphicsSettings';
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
  private terminalGlow?: Phaser.GameObjects.Image;
  private checkpoint!: Phaser.GameObjects.Image;
  private checkpointGlow?: Phaser.GameObjects.Image;
  private portal!: Phaser.GameObjects.Image;
  private portalGlow?: Phaser.GameObjects.Image;
  private portalRing?: Phaser.GameObjects.Image;
  private levelBanner?: Phaser.GameObjects.Container;
  private background!: Phaser.GameObjects.Image;
  private midground?: Phaser.GameObjects.TileSprite;
  private capsules = new Map<string, CapsuleSprite>();
  private capsuleLabels = new Map<string, Phaser.GameObjects.Text>();
  private capsuleAuras = new Map<string, Phaser.GameObjects.Image>();
  private carriedAnswerId: string | null = null;
  private carriedVisual!: Phaser.GameObjects.Image;
  private carriedGlow?: Phaser.GameObjects.Image;
  private orientation?: MediaQueryList;
  private readonly interrupt = () => {
    this.input.keyboard?.resetKeys();
    this.player.clearQueuedActions();
    this.pauseGame();
  };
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
  private unsubscribeGraphics?: () => void;
  private readonly shafts: Phaser.GameObjects.Polygon[] = [];
  private ambient?: Phaser.GameObjects.Particles.ParticleEmitter;
  private portalParticles?: Phaser.GameObjects.Particles.ParticleEmitter;
  private movementTime = 0;
  private lastOnlineRequest = 0;
  private lastHudSignature = '';
  private unsubscribePause?: () => void;
  private unsubscribeResume?: () => void;
  private reactorCores: Phaser.GameObjects.Image[] = [];
  private reactorBeams: Phaser.GameObjects.Rectangle[] = [];
  private capsuleColliders: Phaser.Physics.Arcade.Collider[] = [];
  private wayfinder?: Phaser.GameObjects.Text;
  private mode: PlayMode = 'practice';
  private question: VisibleQuestion | null = null;
  private onlineState: HudState['online'];
  private retryWhenOnline?: () => void;
  private reconnect = () => {
    if (!this.scene.isActive() || this.leavingLevel) return;
    this.retryWhenOnline?.();
  };

  constructor() { super('GameScene'); }

  create(data: { levelId?: LevelId; mode?: PlayMode }): void {
    this.physics.resume();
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

    {
      this.carriedGlow = this.add.image(0, 0, 'glow-pool').setScale(0.52).setVisible(false).setDepth(29).setTint(this.level.accent).setBlendMode(Phaser.BlendModes.ADD);
    }
    this.carriedVisual = this.add.image(0, 0, 'capsule').setScale(0.76).setVisible(false).setDepth(30).setTint(this.level.accent);

    this.wayfinder = this.add.text(0, 0, '', {
      fontFamily: 'Chakra Petch, Arial, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#ecfeff',
      backgroundColor: '#020617cc',
      padding: { x: 8, y: 4 },
    }).setScrollFactor(0).setDepth(45).setVisible(false);

    const keyboard = this.input.keyboard!;
    const codes = Phaser.Input.Keyboard.KeyCodes;
    const bindings: [number, Action][] = [
      [codes.LEFT, 'left'], [codes.A, 'left'], [codes.RIGHT, 'right'], [codes.D, 'right'],
      [codes.W, 'jump'], [codes.SPACE, 'jump'], [codes.SHIFT, 'dash'],
      [codes.E, 'interact'], [codes.Q, 'drop'], [codes.H, 'hint'], [codes.ESC, 'pause'],
    ];
    controls.clear();
    for (const [code, action] of bindings) {
      const source = 'key-' + code;
      keyboard.addKey(code).on('down', () => {
        if (this.onlineState !== 'pending' && !this.leavingLevel) controls.press(source, action);
      }).on('up', () => controls.release(source));
    }
    window.addEventListener('blur', this.interrupt);
    window.addEventListener('pagehide', this.interrupt);
    document.addEventListener('freeze', this.interrupt);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.orientation = window.matchMedia('(orientation: portrait)');
    this.orientation.addEventListener('change', this.interrupt);

    this.cameras.main.setBounds(0, 0, this.level.worldWidth, WORLD_HEIGHT).setZoom(1);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.09, 0, 55).setDeadzone(200, 140).fadeIn(450, 3, 7, 18);
    audioManager.startMusic(this.level.musicNotes);
    this.events.on(Phaser.Scenes.Events.RESUME, this.resetInput, this);
    this.unsubscribePause = eventBridge.on('ui:pause', () => this.pauseGame());
    this.unsubscribeResume = eventBridge.on('ui:resume', () => this.publishHud(true));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    if (this.mode === 'ranked') window.addEventListener('online', this.reconnect);

    this.unsubscribeGraphics = eventBridge.on('graphics:changed', () => this.applyQuality());
    this.applyQuality();
    this.showLevelBanner();
    if (this.mode === 'ranked' && rankedJourney.progress) {
      const completed = this.level.questionIds.filter((id) => rankedJourney.progress!.completedQuestionIds.includes(id)).length;
      this.reactorCores.slice(0, completed).forEach((core, idx) => {
        core.setTexture('core-on');
        this.reactorBeams[idx]?.setFillStyle(COLORS.green, 0.55);
      });
      this.questionIndex = Math.min(completed, this.level.questionIds.length - 1);
      if (completed === this.level.questionIds.length) this.advanceAfterCorrect();
    }
    this.publishHud(true);
  }

  update(time: number, delta: number): void {
    if (this.leavingLevel || this.onlineState === 'pending') return;
    if (this.mode === 'practice') sessionManager.tick(delta);
    this.movementTime += delta;
    this.player.update(this.movementTime, this.carriedAnswerId !== null);

    // Subtle parallax & camera look-ahead
    const cam = this.cameras.main;
    const targetOffsetX = this.player.flipX ? 85 : -85;
    cam.followOffset.x = Phaser.Math.Linear(cam.followOffset.x, targetOffsetX, 1 - Math.pow(0.955, delta / (1000 / 60)));
    const scrollNorm = Phaser.Math.Clamp(cam.scrollX / Math.max(1, this.level.worldWidth - GAME_WIDTH), 0, 1);
    this.background.x = GAME_WIDTH / 2 + (0.5 - scrollNorm) * 140;
    if (this.midground) this.midground.tilePositionX = cam.scrollX * 0.25;

    if (this.carriedAnswerId) this.carriedVisual.setPosition(this.player.x, this.player.y - 68).setFlipX(this.player.flipX);
    if (this.carriedAnswerId) this.carriedGlow?.setPosition(this.player.x, this.player.y - 68);
    this.updateMovingPlatforms(this.movementTime);

    const nearby = this.findNearbyCapsule();
    this.capsules.forEach((capsule, id) => {
      if (capsule.visible && capsule.y > WORLD_HEIGHT + 80) this.resetCapsule(id);
      const inView = capsule.visible && capsule.x > cam.scrollX - 145 && capsule.x < cam.scrollX + GAME_WIDTH + 145;
      const label = this.capsuleLabels.get(id);
      label?.setVisible(inView && nearby !== capsule && Math.abs(this.player.x - capsule.x) > 48);
      if (label?.visible) {
        const margin = label.width / 2 + 12;
        const x = capsule.x - cam.scrollX;
        label.setVisible(x > 12 && x < GAME_WIDTH - 12);
        label.setPosition(cam.scrollX + Phaser.Math.Clamp(x, margin, GAME_WIDTH - margin), capsule.y - 62);
      }
      const aura = this.capsuleAuras.get(id);
      if (aura) {
        aura.setVisible(inView && graphicsSettings.getQuality() !== 'low');
        if (!aura.visible) return;
        aura.setPosition(capsule.x, capsule.y);
        aura.setScale(nearby === capsule ? 0.65 : 0.45);
      }
    });

    if (this.portalRing && this.portalUnlocked) {
      this.portalRing.rotation += delta * 0.0009;
    }

    if (this.player.y > WORLD_HEIGHT + 80) this.respawn();
    this.updateCheckpoint();
    this.updateWayfinder();

    if (!this.navigationHelpShown && this.questionStartedAt > 0 && time - this.questionStartedAt > 45000 && this.missionState === MissionState.SEARCHING_ANSWER) {
      this.navigationHelpShown = true;
      this.showFeedback('info', 'Hỗ trợ định hướng: các viên đáp án phát sáng nằm dọc theo tuyến bệ phía trước.', 4200);
    }

    const prompt = this.getInteractionPrompt();
    if (controls.consume('interact')) this.interact(time);
    if (controls.consume('drop')) this.dropCapsule();
    if (controls.consume('hint')) this.useHint();
    if (controls.consume('pause')) this.pauseGame();
    if (prompt !== this.lastPrompt || time - this.lastHudTick >= 100) {
      this.lastPrompt = prompt;
      this.lastHudTick = time;
      this.publishHud();
    }
  }

  private resetRuntimeState(): void {
    this.movementTime = 0;
    this.lastHudSignature = '';
    this.shafts.length = 0;
    this.portalParticles = undefined;
    this.midground = undefined;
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
    this.reactorBeams = [];
    this.question = null;
    this.onlineState = this.mode === 'ranked' ? 'ready' : undefined;
    this.retryWhenOnline = undefined;
    this.respawnPoint.set(this.level.spawn.x, this.level.spawn.y);
  }

  private get currentQuestion(): VisibleQuestion {
    return this.question!;
  }

  private showLevelBanner(): void {
    const container = this.add.container(GAME_WIDTH / 2, 138).setScrollFactor(0).setDepth(50).setAlpha(0);
    this.levelBanner = container;
    const bg = this.add.rectangle(0, 0, 560, 74, 0x020617, 0.86).setStrokeStyle(1.5, this.level.accent, 0.85);
    const title = this.add.text(0, -13, `CẤP ${this.level.index}  •  ${this.level.name.toUpperCase()}`, {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '20px', fontStyle: 'bold', color: this.level.accentCss, letterSpacing: 3,
    }).setOrigin(0.5);
    const sub = this.add.text(0, 15, this.level.subtitle, {
      fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: '13px', color: '#e2e8f0',
    }).setOrigin(0.5);
    container.add([bg, title, sub]);
    this.tweens.add({
      targets: container,
      alpha: 1,
      y: 152,
      duration: 420,
      ease: 'Cubic.out',
      onComplete: () => {
        this.time.delayedCall(2100, () => {
          if (!this.scene.isActive()) return;
          this.tweens.add({ targets: container, alpha: 0, y: 136, duration: 450, onComplete: () => container.destroy() });
        });
      },
    });
  }

  private createBackground(): void {
    // Rich full-bleed sky & cityscape without tiling seam
    this.background = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, this.level.backgroundKey)
      .setDisplaySize(GAME_WIDTH + 220, GAME_HEIGHT + 90)
      .setScrollFactor(0)
      .setDepth(-20);

    // Subtle atmospheric contrast veil so gameplay foreground remains crisp
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x020617, 0.24)
      .setScrollFactor(0)
      .setDepth(-18);

    // Midground architectural silhouettes per level
    const midKey = `midground-${this.level.id}`;
    if (this.textures.exists(midKey)) {
      this.midground = this.add.tileSprite(GAME_WIDTH / 2, GAME_HEIGHT - 160, GAME_WIDTH, 320, midKey)
        .setScrollFactor(0)
        .setDepth(-12)
        .setAlpha(0.82);
    }

    // Do not draw a false floor over a hazard.
    // Ground structural deck along bottom
    const platKey = this.textures.exists(`platform-${this.level.id}`) ? `platform-${this.level.id}` : 'platform';
    for (const { x, width, y } of this.level.platforms) {
      if (y !== 780) continue;
      this.add.tileSprite(x + width / 2, 834, width, 108, platKey)
        .setTileScale(1.2).setTint(0x09111e).setAlpha(0.7).setDepth(-4);
    }

    {
      // Diagonal atmospheric light shafts
      for (let x = 280; x < this.level.worldWidth; x += 680) {
        const beam = this.add.polygon(x, 380, [0, 0, 140, 0, 260, 760, 80, 760], this.level.accent, 0.045)
          .setScrollFactor(0.6)
          .setDepth(-8)
          .setBlendMode(Phaser.BlendModes.ADD);
        this.shafts.push(beam);
        this.tweens.add({ targets: beam, alpha: { from: 0.025, to: 0.065 }, duration: 2400 + (x % 500), yoyo: true, repeat: -1 });
      }

      // Ambient level particles
      this.ambient = this.add.particles(0, 0, 'spark', {
        x: { min: 0, max: this.level.worldWidth },
        y: { min: 90, max: 660 },
        lifespan: { min: 2600, max: 5200 },
        speedY: { min: -14, max: -4 },
        speedX: { min: -6, max: 6 },
        scale: { start: 0.42, end: 0 },
        alpha: { start: 0.55, end: 0 },
        frequency: 190,
        tint: this.level.accent,
      }).setDepth(-9).setScrollFactor(0.55).setBlendMode(Phaser.BlendModes.ADD);
    }

    // Level-specific environmental storytelling props
    if (this.level.id === 'level-1') {
      for (let x = 240; x < this.level.worldWidth; x += 420) {
        const lantern = this.add.image(x, 210 + (x % 3) * 28, 'prop-lantern').setScrollFactor(0.75).setDepth(-5);
        this.tweens.add({ targets: lantern, angle: { from: -4, to: 4 }, duration: 1800 + (x % 400), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
    } else if (this.level.id === 'level-2') {
      for (let x = 350; x < this.level.worldWidth; x += 520) {
        const dna = this.add.image(x, 320, 'prop-holo-dna').setScrollFactor(0.7).setDepth(-6).setAlpha(0.75);
        this.tweens.add({ targets: dna, y: 300, alpha: { from: 0.5, to: 0.85 }, duration: 1900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
    } else if (this.level.id === 'level-3') {
      for (let x = 260; x < this.level.worldWidth; x += 480) {
        const sign = this.add.rectangle(x, 420, 12, 110, 0xc084fc, 0.28).setScrollFactor(0.72).setDepth(-6).setStrokeStyle(1, 0xf472b6, 0.55);
        this.tweens.add({ targets: sign, alpha: { from: 0.25, to: 0.65 }, duration: 1400, yoyo: true, repeat: -1 });
      }
    } else if (this.level.id === 'level-4') {
      // Knowledge Reactor architectural frame behind the 4 cores
      this.add.rectangle(1305, 305, 680, 118, 0x052e2b, 0.55)
        .setScrollFactor(0.55)
        .setDepth(-3)
        .setStrokeStyle(2, 0x34d399, 0.5);
    }
  }

  private applyQuality(): void {
    const quality = graphicsSettings.getQuality();
    const lit = quality !== 'low';
    for (const beam of this.shafts) beam.setVisible(quality === 'high');
    for (const glow of [this.terminalGlow, this.portalGlow, this.checkpointGlow]) {
      glow?.setVisible(lit).setAlpha(quality === 'high' ? 1 : 0.7);
    }
    this.carriedGlow?.setVisible(lit && !!this.carriedAnswerId);
    for (const emitter of [this.ambient, this.portalParticles]) {
      if (!emitter) continue;
      emitter.setVisible(lit);
      emitter.frequency = (emitter === this.ambient ? 190 : 80) * (quality === 'medium' ? 3 : 1);
      if (lit) emitter.start(); else emitter.stop(true);
    }
  }

  private createPlatforms(): void {
    const platKey = this.textures.exists(`platform-${this.level.id}`) ? `platform-${this.level.id}` : 'platform';
    this.platforms = this.physics.add.staticGroup();
    this.level.platforms.forEach(({ x, y, width }) => {
      const platform = this.platforms.create(x + width / 2, y, platKey) as Phaser.Physics.Arcade.Image;
      platform.setDisplaySize(width, 36).refreshBody().setDepth(4);
      if (width > 500) {
        platform.setVisible(false);
        this.add.tileSprite(x + width / 2, y, width, 36, platKey).setTileScale(1, 0.9).setDepth(4);
      }
      if (y < 780) this.enableLandingOnly(platform);
    });
    this.movingPlatforms = (this.level.movingPlatforms ?? []).map((spec) => {
      const image = this.physics.add.image(spec.x + spec.width / 2, spec.y, platKey)
        .setDisplaySize(spec.width, 36)
        .setImmovable(true)
        .setDepth(5);
      (image.body as Phaser.Physics.Arcade.Body).setAllowGravity(false).setDirectControl();
      this.enableLandingOnly(image);
      return { image, originX: image.x, originY: image.y, axis: spec.axis, distance: spec.distance, duration: spec.duration };
    });
    this.barriers = this.physics.add.staticGroup();
    (this.level.barriers ?? []).forEach(({ x, y }) => {
      const barrier = this.barriers.create(x, y, 'energy-barrier') as Phaser.Physics.Arcade.Image;
      barrier.setTint(this.level.accent).refreshBody().setDepth(6);
      this.tweens.add({ targets: barrier, alpha: { from: 0.6, to: 1 }, duration: 380, yoyo: true, repeat: -1 });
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
    {
      this.terminalGlow = this.add.image(this.level.terminal.x, this.level.terminal.y - 10, 'glow-pool')
        .setScale(1.35).setDepth(6).setTint(this.level.accent).setBlendMode(Phaser.BlendModes.ADD);
      this.checkpointGlow = this.add.image(this.level.checkpoint.x, this.level.checkpoint.y - 20, 'glow-pool')
        .setScale(0.9).setDepth(6).setTint(COLORS.blue).setBlendMode(Phaser.BlendModes.ADD);
      this.portalGlow = this.add.image(this.level.portal.x, this.level.portal.y, 'glow-pool')
        .setScale(1.2).setDepth(6).setTint(0x475569).setBlendMode(Phaser.BlendModes.ADD);
    }

    this.terminal = this.add.image(this.level.terminal.x, this.level.terminal.y, 'terminal').setDepth(8);
    this.add.text(this.level.terminal.x, this.level.terminal.y - 106, 'THIẾT BỊ TRI THỨC', {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '12px', fontStyle: 'bold', color: this.level.accentCss,
      backgroundColor: '#020617dd', padding: { x: 10, y: 4 },
    }).setOrigin(0.5).setDepth(9);
    this.tweens.add({ targets: this.terminal, y: this.level.terminal.y - 3, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.checkpoint = this.add.image(this.level.checkpoint.x, this.level.checkpoint.y, 'checkpoint').setDepth(7);
    this.add.text(this.level.checkpoint.x, this.level.checkpoint.y - 80, 'ĐIỂM AN TOÀN', {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '11px', fontStyle: 'bold', color: '#e2e8f0',
      backgroundColor: '#020617bb', padding: { x: 7, y: 3 },
    }).setOrigin(0.5).setDepth(8);

    this.portal = this.add.image(this.level.portal.x, this.level.portal.y, 'portal-locked').setDepth(7);
    this.portalRing = this.add.image(this.level.portal.x, this.level.portal.y, 'ring').setDepth(8).setScale(1.8).setAlpha(0).setTint(this.level.accent).setBlendMode(Phaser.BlendModes.ADD);
    this.add.text(this.level.portal.x, this.level.portal.y - 112, this.level.index === 4 ? 'CỔNG TRI THỨC' : 'CỔNG CHUYỂN CẤP', {
      fontFamily: 'Chakra Petch, Arial, sans-serif', fontSize: '12px', fontStyle: 'bold', color: '#cbd5e1',
      backgroundColor: '#020617dd', padding: { x: 10, y: 4 },
    }).setOrigin(0.5).setDepth(9);

    if (this.level.id === 'level-4') {
      for (let index = 0; index < 4; index += 1) {
        const cx = 1050 + index * 170;
        if (index < 3) {
          this.reactorBeams.push(this.add.rectangle(cx + 85, 305, 92, 4, 0x334155, 0.5).setScrollFactor(0.55).setDepth(-2));
        }
        this.reactorCores.push(this.add.image(cx, 305, 'core-off').setScrollFactor(0.55).setDepth(-1));
      }
    }
  }

  private updateWayfinder(): void {
    if (!this.wayfinder || !this.player) return;
    let targetX: number | null = null;
    let label = '';

    if (this.portalUnlocked) {
      targetX = this.portal.x;
      label = 'CỔNG CHUYỂN CẤP';
    } else if (this.missionState === MissionState.INACTIVE || this.missionState === MissionState.CARRYING_ANSWER || this.missionState === MissionState.CORRECT_FEEDBACK || this.missionState === MissionState.MISSION_COMPLETED) {
      targetX = this.terminal.x;
      label = 'THIẾT BỊ TRI THỨC';
    } else if (this.missionState === MissionState.SEARCHING_ANSWER) {
      let bestDist = Infinity;
      this.capsules.forEach((capsule) => {
        if (!capsule.visible) return;
        const dist = Math.abs(capsule.x - this.player.x);
        if (dist < bestDist) { bestDist = dist; targetX = capsule.x; }
      });
      label = 'VIÊN ĐÁP ÁN';
    }

    if (targetX === null) { this.wayfinder.setVisible(false); return; }
    const screenX = targetX - this.cameras.main.scrollX;
    if (screenX >= 40 && screenX <= GAME_WIDTH - 40) {
      this.wayfinder.setVisible(false);
    } else {
      const goRight = screenX > GAME_WIDTH - 40;
      this.wayfinder.setText(goRight ? `${label}  ▶` : `◀  ${label}`)
        .setPosition(goRight ? GAME_WIDTH - 24 : 24, 340)
        .setOrigin(goRight ? 1 : 0, 0.5)
        .setVisible(true);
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
    if (this.levelBanner?.active) this.levelBanner.setVisible(false);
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
    this.spawnShockwave(this.terminal.x, this.terminal.y - 30, this.level.accent);
    this.showFeedback('info', 'Tìm ba viên phát sáng. Đến gần để đọc và nhặt đáp án.', 2700);
  }

  private spawnCapsules(): void {
    this.clearCapsules();
    const randomized = Phaser.Utils.Array.Shuffle([...this.currentQuestion.answers]);
    randomized.forEach((answer, index) => {
      const spawn = this.level.capsuleSpawns[index];
      {
        const aura = this.add.image(spawn.x, spawn.y, 'glow-pool')
          .setScale(0.45).setDepth(11).setTint(this.level.accent).setBlendMode(Phaser.BlendModes.ADD);
        this.capsuleAuras.set(answer.id, aura);
      }
      const capsule = this.physics.add.sprite(spawn.x, spawn.y, 'capsule').setDepth(12).setTint(this.level.accent) as CapsuleSprite;
      capsule.answerData = answer;
      capsule.setGravityY(900).setBounce(0.12).setDragX(650).setCollideWorldBounds(true);
      (capsule.body as Phaser.Physics.Arcade.Body).setSize(32, 52).setOffset(8, 6);
      this.capsuleColliders.push(this.physics.add.collider(capsule, this.platforms));
      this.movingPlatforms.forEach((platform) => this.capsuleColliders.push(this.physics.add.collider(capsule, platform.image)));
      this.tweens.add({ targets: capsule, angle: { from: -3, to: 3 }, duration: 820 + index * 90, yoyo: true, repeat: -1 });
      const shortLabel = answer.text.length > 34 ? `${answer.text.slice(0, 33)}…` : answer.text;
      const label = this.add.text(spawn.x, spawn.y - 52, `${String.fromCharCode(65 + index)} • ${shortLabel}`, {
        fontFamily: 'Be Vietnam Pro, Arial, sans-serif', fontSize: '12px', fontStyle: 'bold', color: '#f8fafc',
        backgroundColor: '#020617ee', padding: { x: 8, y: 4 },
      }).setOrigin(0.5).setDepth(13);
      this.capsules.set(answer.id, capsule);
      this.capsuleLabels.set(answer.id, label);
    });
  }

  private clearCapsules(): void {
    this.capsuleColliders.forEach((collider) => collider.destroy());
    this.capsuleColliders = [];
    this.capsules.forEach((capsule) => {
      this.tweens.killTweensOf?.(capsule);
      capsule.destroy();
    });
    this.capsuleLabels.forEach((label) => label.destroy());
    this.capsuleAuras.forEach((aura) => aura.destroy());
    this.capsules.clear();
    this.capsuleLabels.clear();
    this.capsuleAuras.clear();
  }

  private interactionLabel(): string | undefined {
    if (this.onlineState === 'pending') return;
    if (this.missionState === MissionState.SEARCHING_ANSWER && this.findNearbyCapsule()) return 'Nhặt';
    if (withinRadius(this.player, this.portal, 125)) return this.portalUnlocked ? 'Qua cổng' : undefined;
    if (this.portalUnlocked || !withinRadius(this.player, this.terminal, 130)) return;
    switch (this.missionState) {
      case MissionState.INACTIVE: return 'Mở câu';
      case MissionState.CARRYING_ANSWER: return this.onlineState === 'retry' ? 'Thử lại' : 'Nộp';
      case MissionState.MISSION_COMPLETED:
      case MissionState.CORRECT_FEEDBACK: return 'Tiếp';
      default: return 'Xem lại';
    }
  }

  private getInteractionPrompt(): string | null {
    if (this.onlineState === 'pending') return 'Đang chờ xác nhận từ máy chủ…';
    if (this.missionState === MissionState.SEARCHING_ANSWER && this.findNearbyCapsule()) return '[E] Thu thập viên đáp án';
    if (withinRadius(this.player, this.portal, 125)) return this.portalUnlocked ? '[E] Đi qua cổng chuyển cấp' : 'Cổng chưa đủ năng lượng tri thức';
    if (withinRadius(this.player, this.terminal, 130)) {
      if (this.portalUnlocked) return 'Cổng đã mở • Đi về bên phải';
      if (this.missionState === MissionState.INACTIVE) return '[E] Kích hoạt câu hỏi';
      if (this.missionState === MissionState.CARRYING_ANSWER) return this.onlineState === 'retry' ? '[E] Thử nộp lại' : '[E] Nộp viên đáp án';
      if (this.missionState === MissionState.CORRECT_FEEDBACK || this.missionState === MissionState.MISSION_COMPLETED) return '[E] Tiếp tục sau phần giải thích';
      return '[E] Xem lại câu hỏi';
    }
    const nearby = this.findNearbyCapsule();
    if (nearby && this.questionOpen) return this.carriedAnswerId ? 'Bạn chỉ có thể mang một viên' : '[E] Thu thập viên đáp án';
    if (this.carriedAnswerId) return '[Q] Đặt viên đáp án xuống';
    if (this.questionOpen && !this.hintUsed) return '[H] Sử dụng gợi ý (-10 điểm)';
    return null;
  }

  private interact(time: number): void {
    if (time < this.inputLockUntil || this.onlineState === 'pending') return;
    audioManager.unlock();
    // A dropped capsule beside a terminal or portal must still be collectible.
    if (!this.carriedAnswerId && this.missionState === MissionState.SEARCHING_ANSWER) {
      const nearby = this.findNearbyCapsule();
      if (nearby) { this.collectCapsule(nearby); return; }
    }
    if (withinRadius(this.player, this.portal, 125)) {
      if (this.portalUnlocked && this.missionState === MissionState.LEVEL_COMPLETED) this.completeLevel();
      else this.showFeedback('error', 'Hãy hoàn thành tất cả nhiệm vụ tri thức trước.', 2200);
      return;
    }
    if (withinRadius(this.player, this.terminal, 130)) {
      this.player.playInteractPose?.(this.movementTime);
      if (this.missionState === MissionState.INACTIVE) this.activateQuestion();
      else if (this.missionState === MissionState.CARRYING_ANSWER) this.submitCapsule();
      else if (this.missionState === MissionState.CORRECT_FEEDBACK || this.missionState === MissionState.MISSION_COMPLETED) this.advanceAfterCorrect();
      else if (!this.portalUnlocked) { this.questionOpen = true; audioManager.play('interact'); }
      return;
    }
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
    if (this.carriedAnswerId || !capsule.active || this.missionState !== MissionState.SEARCHING_ANSWER) return;
    this.retryWhenOnline = undefined;
    this.carriedAnswerId = capsule.answerData.id;
    capsule.disableBody(true, true);
    this.capsuleLabels.get(capsule.answerData.id)?.setVisible(false);
    this.capsuleAuras.get(capsule.answerData.id)?.setVisible(false);
    this.carriedVisual.setVisible(true);
    this.carriedGlow?.setVisible(graphicsSettings.getQuality() !== 'low');
    this.missionState = MissionState.CARRYING_ANSWER;
    audioManager.play('collect');
    this.spawnBurst(this.player.x, this.player.y - 15, this.level.accent);
    this.spawnShockwave(capsule.x, capsule.y, this.level.accent);
    this.showFeedback('info', 'Đã nhặt viên. Quay về thiết bị để nộp.', 1600);
  }

  private dropCapsule(): void {
    if (!this.carriedAnswerId || this.missionState !== MissionState.CARRYING_ANSWER) return;
    if (this.mode === 'ranked' && (this.onlineState === 'pending' || rankedJourney.pendingAnswer(this.currentQuestion.id))) return;
    this.retryWhenOnline = undefined;
    const capsule = this.capsules.get(this.carriedAnswerId)!;
    capsule.enableBody(true, this.player.x + (this.player.flipX ? -48 : 48), this.player.y - 15, true, true);
    capsule.setVelocity(this.player.flipX ? -90 : 90, -120);
    this.capsuleLabels.get(this.carriedAnswerId)?.setVisible(true);
    this.capsuleAuras.get(this.carriedAnswerId)?.setVisible(true);
    this.carriedAnswerId = null;
    this.carriedVisual.setVisible(false);
    this.carriedGlow?.setVisible(false);
    this.missionState = MissionState.SEARCHING_ANSWER;
    audioManager.play('drop');
    this.showFeedback('info', 'Đã đặt viên đáp án xuống.', 1400);
  }

  private returnCarriedCapsule(): void {
    if (!this.carriedAnswerId) return;
    this.resetCapsule(this.carriedAnswerId);
    this.carriedAnswerId = null;
    this.carriedVisual.setVisible(false);
    this.carriedGlow?.setVisible(false);
    this.missionState = MissionState.SEARCHING_ANSWER;
  }

  private resetCapsule(id: string): void {
    const spawn = this.level.capsuleSpawns[[...this.capsules.keys()].indexOf(id)];
    this.capsules.get(id)!.enableBody(true, spawn.x, spawn.y, true, true).setVelocity(0, 0);
  }

  private submitCapsule(): void {
    if (!this.carriedAnswerId || this.missionState !== MissionState.CARRYING_ANSWER) return;
    if (!withinRadius(this.player, this.terminal, 130)) return;
    const answerId = this.carriedAnswerId;
    if (this.mode === 'ranked') {
      this.requestOnline(async () => {
        const answer = await rankedJourney.submit(this.currentQuestion.id, answerId);
        this.resolveSubmission(answerId, answer.correct, answer.scoreChange, answer.explanation ?? undefined, answer.example ?? undefined);
      });
      return;
    }
    const question = practiceQuestion(this.currentQuestion.id);
    const correct = answerId === question.correctAnswerId;
    const previous = sessionManager.get().score;
    if (!sessionManager.recordAttempt(question.id, answerId, correct, this.hintUsed)) return;
    this.resolveSubmission(answerId, correct, sessionManager.get().score - previous, question.explanation, question.realLifeExample);
  }

  private resolveSubmission(answerId: string, correct: boolean, scoreChange: number, explanation?: string, example?: string): void {
    this.missionState = MissionState.ANSWER_SUBMITTED;
    this.carriedAnswerId = null;
    this.carriedVisual.setVisible(false);
    this.carriedGlow?.setVisible(false);
    this.inputLockUntil = this.time.now + 850;
    if (correct) {
      this.missionState = this.questionIndex === this.level.questionIds.length - 1 ? MissionState.MISSION_COMPLETED : MissionState.CORRECT_FEEDBACK;
      this.clearCapsules();
      audioManager.play('correct');
      this.cameras.main.shake(220, 0.005);
      this.spawnBurst(this.terminal.x, this.terminal.y - 60, COLORS.green);
      this.spawnShockwave(this.terminal.x, this.terminal.y - 30, COLORS.green);
      if (this.level.id === 'level-4') this.activateNextCore();
      this.feedbackTimer?.remove(false);
      this.feedback = { kind: 'success', message: '+100 • Chính xác!', explanation, example };
      this.publishHud();
    } else {
      this.missionState = MissionState.INCORRECT_FEEDBACK;
      audioManager.play('incorrect');
      this.cameras.main.shake(180, 0.0065);
      this.spawnBurst(this.terminal.x, this.terminal.y - 60, COLORS.rose);
      this.spawnShockwave(this.terminal.x, this.terminal.y - 30, COLORS.rose);
      const penalty = scoreChange < 0 ? `${scoreChange} điểm` : 'Điểm đã ở mức 0';
      this.showFeedback('error', `Chưa chính xác. ${penalty}. Hãy thử một viên khác.`, 3200);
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
      this.portalGlow?.setTint(this.level.accent).setScale(1.8);
      this.portalRing?.setAlpha(0.75);
      this.tweens.add({ targets: this.portal, scale: { from: 0.96, to: 1.05 }, duration: 850, yoyo: true, repeat: -1 });
      this.portalParticles = this.add.particles(this.portal.x, this.portal.y, 'spark', { speed: { min: 25, max: 85 }, lifespan: 950, scale: { start: 0.65, end: 0 }, frequency: 80, tint: this.level.accent, blendMode: 'ADD' }).setDepth(9);
      this.applyQuality();
      this.spawnShockwave(this.portal.x, this.portal.y, this.level.accent);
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
    if (this.onlineState === 'pending' || (this.mode === 'ranked' && this.question && rankedJourney.pendingAnswer(this.question.id))) return;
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
    this.showFeedback('info', 'Đã mở gợi ý trong bảng câu hỏi.', 1800);
  }

  private activateNextCore(): void {
    const core = this.reactorCores[this.questionIndex];
    if (!core) return;
    core.setTexture('core-on');
    this.reactorBeams[this.questionIndex]?.setFillStyle(COLORS.green, 0.7);
    this.tweens.add({ targets: core, scale: { from: 0.75, to: 1.2 }, duration: 420, yoyo: true, ease: 'Back.out' });
  }

  private updateCheckpoint(): void {
    if (!this.checkpointReached && withinRadius(this.player, this.checkpoint, 85)) {
      this.checkpointReached = true;
      this.respawnPoint.set(this.checkpoint.x, this.checkpoint.y - 80);
      this.checkpoint.setTint(COLORS.green);
      this.checkpointGlow?.setTint(COLORS.green).setScale(1.3);
      audioManager.play('collect');
      this.spawnBurst(this.checkpoint.x, this.checkpoint.y - 30, COLORS.green);
      this.spawnShockwave(this.checkpoint.x, this.checkpoint.y - 30, COLORS.green);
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
    if (graphicsSettings.getQuality() === 'low') return;
    const burst = this.add.particles(x, y, 'spark', {
      speed: { min: 70, max: 190 }, angle: { min: 0, max: 360 }, lifespan: 560, quantity: 20, scale: { start: 0.95, end: 0 }, tint, emitting: false,
    }).setDepth(40).setBlendMode(Phaser.BlendModes.ADD);
    burst.explode(graphicsSettings.isHigh() ? 20 : 8);
    this.time.delayedCall(650, () => burst.destroy());
  }

  private spawnShockwave(x: number, y: number, tint: number): void {
    if (!graphicsSettings.isHigh() || !this.textures?.exists('ring')) return;
    const ring = this.add.image(x, y, 'ring').setDepth(39).setScale(0.35).setTint(tint).setAlpha(0.9).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: ring, scale: 2.4, alpha: 0, duration: 480, ease: 'Cubic.out', onComplete: () => ring.destroy() });
  }

  private showFeedback(kind: FeedbackState['kind'], message: string, duration: number): void {
    if (this.feedback?.explanation) return;
    if (this.levelBanner?.active) this.levelBanner.setVisible(false);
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
    const elapsed = ranked ? Math.max(0, Math.floor((Date.now() - Date.parse(ranked.startedAt)) / 1000)) : Math.floor(practice!.activeSeconds);
    const dashReady = this.player ? this.player.dashReadiness(this.movementTime) : 1;
    const prompt = this.getInteractionPrompt();
    const signature = [elapsed, dashReady, prompt, this.questionIndex, this.missionState, this.onlineState, carried,
      nearby, this.hintText, this.feedback?.message, this.questionOpen, ranked?.score ?? practice!.score].join('|');
    if (!force && signature === this.lastHudSignature) return;
    this.lastHudSignature = signature;
    eventBridge.emit('hud:update', {
      visible: true, nickname: ranked?.nickname ?? practice!.nickname,
      mission: this.portalUnlocked ? 'Đi tới cổng chuyển cấp' : this.missionState === MissionState.INACTIVE ? 'Kích hoạt câu hỏi tại thiết bị đầu cuối' : this.feedback?.explanation ? 'Đọc giải thích rồi tiếp tục tại thiết bị' : this.carriedAnswerId ? 'Mang viên về thiết bị để nộp' : 'Tìm và vận chuyển đáp án phù hợp',
      missionState: this.missionState, score: ranked?.score ?? practice!.score,
      elapsed,
      level: this.level.name, levelIndex: this.level.index,
      completedLevels: ranked ? this.level.index - 1 + Number(this.portalUnlocked) : practice!.completedLevelIds.length,
      questionProgress: `${Math.min(this.questionIndex + 1, this.level.questionIds.length)}/${this.level.questionIds.length}`,
      carried, nearbyAnswer: nearby, prompt, interaction: this.interactionLabel(), dashReady,
      feedback: this.feedback, questionOpen: this.questionOpen, question: this.questionOpen ? this.currentQuestion : null,
      hintAvailable: this.questionOpen && !this.hintUsed, hintText: this.hintText, portalUnlocked: this.portalUnlocked, online: this.onlineState,
    } satisfies HudState);
  }

  private pauseGame(): void {
    if (!this.scene.isActive() || this.leavingLevel || this.onlineState === 'pending') return;
    this.player.clearQueuedActions();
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
    this.player.playVictoryPose?.();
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
    const request = ++this.lastOnlineRequest;
    this.onlineState = 'pending';
    this.physics.pause();
    this.player.setVelocity(0, 0).setAcceleration(0, 0);
    this.input.keyboard?.resetKeys();
    this.player.clearQueuedActions();
    this.publishHud();
    void operation().then(() => {
      if (request !== this.lastOnlineRequest) return;
      this.physics.resume();
      this.input.keyboard?.resetKeys();
      this.player.clearQueuedActions();
      this.onlineState = 'ready';
      if (!this.leavingLevel && this.scene.isActive()) this.publishHud();
    }, (error) => {
      if (request !== this.lastOnlineRequest) return;
      this.physics.resume();
      this.input.keyboard?.resetKeys();
      this.player.clearQueuedActions();
      this.onlineState = 'retry';
      if (!(error instanceof OnlineError) || error.code === 'network') this.retryWhenOnline = () => {
        // Replay only in the same interaction zone. Never pick up or submit from afar.
        if (this.portalUnlocked ? withinRadius(this.player, this.portal, 125) : withinRadius(this.player, this.terminal, 130)) {
          this.requestOnline(operation);
        }
      };
      if (this.scene.isActive()) this.showFeedback('error', onlineMessage(error), 5400);
    });
  }

  private resetInput(): void {
    controls.clear();
    this.input.keyboard?.resetKeys();
    this.player.clearQueuedActions();
    this.publishHud(true);
  }

  private readonly onVisibility = () => {
    if (document.hidden) this.interrupt();
  };

  private cleanup(): void {
    window.removeEventListener('blur', this.interrupt);
    window.removeEventListener('pagehide', this.interrupt);
    document.removeEventListener('freeze', this.interrupt);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.orientation?.removeEventListener('change', this.interrupt);
    controls.clear();
    this.events.off(Phaser.Scenes.Events.RESUME, this.resetInput, this);
    this.capsules.clear();
    this.capsuleLabels.clear();
    this.capsuleAuras.clear();
    this.capsuleColliders = [];
    this.lastOnlineRequest++;
    this.unsubscribeGraphics?.();
    audioManager.stopMusic();
    this.retryWhenOnline = undefined;
    this.unsubscribePause?.();
    this.unsubscribeResume?.();
    if (this.mode === 'ranked') window.removeEventListener('online', this.reconnect);
    eventBridge.emit('hud:hide', undefined);
    this.input.keyboard?.resetKeys();
  }
}
