import { build } from 'esbuild';

const result = await build({
  stdin: {
    contents: `
      export { controls } from './src/game/core/controls.ts';
      import { questionBank } from './src/game/data/questions.ts';
      import { levels } from './src/game/levels/levelCatalog.ts';
      import { SCORE_RULES, applyScore, sortLeaderboard } from './src/game/systems/scoring.ts';
      import { GameScene } from './src/game/scenes/GameScene.ts';
      import { sessionManager } from './src/game/managers/SessionManager.ts';
      import { gameRepository } from './src/services/GameRepository.ts';
      import { MissionState } from './src/game/types/game.ts';
      import { loadPracticeQuestions } from './src/services/questionService.ts';
      export { questionBank, levels, SCORE_RULES, applyScore, sortLeaderboard, GameScene, sessionManager, gameRepository, MissionState, loadPracticeQuestions };
    `,
    resolveDir: process.cwd(),
    sourcefile: 'phase2-validation-entry.ts',
    loader: 'ts',
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  define: { 'import.meta.env': JSON.stringify({ BASE_URL: '/' }) },
  plugins: [{
    name: 'phaser-scene-fixture',
    setup(build) {
      build.onResolve({ filter: /^phaser$/ }, () => ({ path: 'phaser', namespace: 'test' }));
      build.onResolve({ filter: /\/services\/AudioManager$/ }, () => ({ path: 'audio', namespace: 'test' }));
      build.onLoad({ filter: /^audio$/, namespace: 'test' }, () => ({
        contents: 'export const audioManager = { unlock() {}, play() {} };',
      }));
      build.onLoad({ filter: /^phaser$/, namespace: 'test' }, () => ({
        contents: `export default {
          Scene: class {}, Physics: { Arcade: { Sprite: class {} } },
          Math: {
            Vector2: class { set(x, y) { Object.assign(this, { x, y }); return this; } },
            Distance: { Between: (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1) },
          },
        };`,
      }));
    },
  }],
});

const code = result.outputFiles[0].text;
const module = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
const { controls } = module;
controls.press('key-68', 'right');
controls.press('touch-1', 'right');
controls.press('touch-2', 'jump');
controls.press('touch-3', 'dash');
controls.release('touch-2');
if (!controls.consume('jump') || controls.consume('jump') || controls.down('jump')) throw Error('Lost or doubled tap');
controls.releaseTouch('right');
if (!controls.down('right') || !controls.consume('dash')) throw Error('Independent control sources failed');
controls.release('key-68');
if (controls.down('right')) throw Error('Stuck movement');
controls.press('touch-4', 'interact');
controls.press('key-69', 'interact');
if (!controls.consume('interact') || controls.consume('interact')) throw Error('Duplicated command');
controls.press('touch-5', 'drop');
controls.clear();
if (controls.down('dash') || controls.consume('drop')) throw Error('Actions survived pause');
console.log('Controls passed: multiple fingers, mixed keyboard, single tap, release and pause.');
const { questionBank, levels, SCORE_RULES, applyScore, sortLeaderboard, GameScene, sessionManager, gameRepository, MissionState } = module;
const nativeFetch = globalThis.fetch;
globalThis.fetch = async (url) => {
  if (url !== '/practice/questions.json') throw new Error(`Unexpected fetch ${url}`);
  return Response.json(questionBank);
};
try { await module.loadPracticeQuestions(); } finally { globalThis.fetch = nativeFetch; }

const assert = (condition, message) => { if (!condition) throw new Error(message); };
assert(questionBank.length === 14, `Expected 14 questions, got ${questionBank.length}`);
assert(new Set(questionBank.map((q) => q.id)).size === 14, 'Question IDs must be unique');
for (const question of questionBank) {
  assert(question.answers.length === 3, `${question.id}: expected 3 answers`);
  assert(new Set(question.answers.map((a) => a.id)).size === 3, `${question.id}: answer IDs must be unique`);
  assert(question.answers.some((a) => a.id === question.correctAnswerId), `${question.id}: correct answer missing`);
  assert(question.content && question.explanation && question.hint && question.textbookReference, `${question.id}: educational field missing`);
}
assert(levels.length === 4, `Expected 4 levels, got ${levels.length}`);
assert(levels.map((level) => level.questionIds.length).join(',') === '3,4,3,4', 'Question distribution must be 3,4,3,4');
assert(levels.every((level) => level.questionIds.every((id) => questionBank.some((q) => q.id === id && q.levelId === level.id))), 'Level/question mapping is invalid');
let score = 0;
for (let index = 0; index < 14; index += 1) score = applyScore(score, 'correct');
assert(applyScore(1390, 'correct') === 1400, 'Score cap must be 1400');
assert(score === SCORE_RULES.maximumBase, 'Maximum base score must be 1400');
assert(applyScore(10, 'incorrect') === 0 && applyScore(5, 'hint') === 0, 'Score floor must be zero');
const mock = (sessionId, points, time) => ({ sessionId, nickname: sessionId, score: points, completionSeconds: time, questionsCompleted: 14, incorrectAttempts: 0, hintsUsed: 0, rating: '', completedAt: '' });
const sorted = sortLeaderboard([mock('slow', 1000, 500), mock('low', 900, 100), mock('fast', 1000, 400)]);
assert(sorted.map((entry) => entry.sessionId).join(',') === 'fast,slow,low', 'Leaderboard sorting is invalid');

const storage = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  value: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
});
const session = sessionManager.start('Kiểm thử');
assert(gameRepository.getLeaderboard().length === 0, 'Unfinished session appeared in leaderboard');

function actor(point = {}) {
  return {
    ...point, active: true, visible: true,
    setVisible(visible) { this.visible = visible; return this; },
    enableBody(_reset, x, y, active, visible) { Object.assign(this, { x, y, active, visible }); return this; },
    disableBody() { this.visible = this.active = false; },
    setVelocity() { return this; },
    setAcceleration() { return this; },
    setDepth() { return this; },
    setTexture() { return this; },
    setTint() { return this; },
    respawn(x, y) { Object.assign(this, { x, y }); },
    start() {}, stop() {}, destroy() { this.disableBody(); },
  };
}

for (const level of levels) {
  const scene = new GameScene();
  const pending = [];
  const transitions = [];
  Object.assign(scene, {
    level,
    terminal: { ...level.terminal }, portal: actor(level.portal), player: actor(level.spawn), carriedVisual: actor(),
    time: {
      now: 1000,
      delayedCall(delay, callback) {
        const event = { at: this.now + delay, callback, canceled: false, remove() { this.canceled = true; } };
        pending.push(event);
        return event;
      },
    },
    cameras: { main: { shake() {}, fadeOut() {} } },
    tweens: { add() {} }, add: { particles: () => actor() }, scene: { start: (...args) => transitions.push(args) },
    spawnBurst() {}, publishHud() {},
    spawnCapsules() {
      const answers = [...this.currentQuestion.answers].reverse();
      this.capsules = new Map(answers.map((answerData, index) => [answerData.id, { ...actor(level.capsuleSpawns[index]), answerData }]));
    },
  });
  const advance = (ms) => {
    scene.time.now += ms;
    for (const event of pending) {
      if (event.canceled || event.at > scene.time.now) continue;
      event.canceled = true;
      event.callback();
    }
  };
  const interactAt = (point) => {
    Object.assign(scene.player, { x: point.x, y: point.y });
    scene.interact(scene.time.now);
  };
  sessionManager.beginLevel(level.id);
  scene.respawnPoint.set(level.spawn.x, level.spawn.y);
  interactAt(level.portal);
  assert(!scene.leavingLevel, `${level.id}: portal unlocked without answering`);

  for (const [index, id] of level.questionIds.entries()) {
    const question = questionBank.find((entry) => entry.id === id);
    interactAt(level.terminal);
    assert(scene.missionState === MissionState.SEARCHING_ANSWER && scene.capsules.size === 3, `${id}: question activation failed`);
    if (level.index === 1 && index === 0) {
      scene.useHint();
      scene.useHint();
      assert(session.hintsUsed === 1 && session.score === 0, 'Hint allowed twice or score below zero');
      const wrong = [...scene.capsules.values()].find((capsule) => capsule.answerData.id !== question.correctAnswerId);
      interactAt(wrong);
      assert(scene.carriedAnswerId === wrong.answerData.id && !wrong.visible, 'Collect failed');
      scene.submitCapsule();
      assert(scene.carriedAnswerId === wrong.answerData.id && !session.incorrectAttempts, 'Cannot submit outside terminal');
      scene.dropCapsule();
      assert(scene.carriedAnswerId === null && wrong.visible, 'Drop did not restore the capsule');
      interactAt(wrong);
      scene.respawn();
      assert(scene.carriedAnswerId === null && wrong.visible && scene.player.x === level.spawn.x, 'Respawn did not restore the player and capsule');
      interactAt(wrong);
      interactAt(level.terminal);
      interactAt(level.terminal);
      assert(scene.feedback?.message.includes('mức 0'), 'Wrong penalty message at score floor');
      assert(session.incorrectAttempts === 1, 'Wrong submission counted more than once');
      advance(1000);
      assert(wrong.visible && scene.missionState === MissionState.SEARCHING_ANSWER, 'Wrong capsule did not return for retry');
    }
    const correct = scene.capsules.get(question.correctAnswerId);
    interactAt(correct);
    interactAt(level.terminal);
    interactAt(level.terminal);
    assert(session.completedQuestionIds.includes(id) && session.score === session.correctAnswers * 100, `${id}: correct submission or repeat guard failed`);
    assert(!scene.portalUnlocked, `${id}: portal unlocked before confirming feedback`);
    advance(1000);
    interactAt(level.terminal);
  }
  assert(scene.portalUnlocked, `${level.id}: portal still locked after all questions`);
  interactAt(level.portal);
  interactAt(level.portal);
  advance(500);
  assert(transitions.length === 1 && transitions[0][0] === 'LevelSummaryScene', `${level.id}: missing or duplicate level transition`);
  assert(session.completedLevelIds.length === level.index, `${level.id}: progress not saved`);
}

const [completed] = gameRepository.getLeaderboard();
assert(completed?.score === 1400 && completed.questionsCompleted === 14 && completed.incorrectAttempts === 1 && completed.hintsUsed === 1, 'Final result was calculated incorrectly');
assert(sessionManager.completeGame().completedAt === completed.completedAt && gameRepository.getLeaderboard().length === 1, 'Completing a session twice changed the result');
const replay = sessionManager.start('Chơi lại');
sessionManager.beginLevel(levels[0].id);
sessionManager.recordAttempt(questionBank[0].id, questionBank[0].correctAnswerId, true, false);
sessionManager.tick(3000);
sessionManager.addPausedTime(7500);
sessionManager.restartLevel(levels[0].id);
assert(replay.score === 0 && replay.completedQuestionIds.length === 0 && replay.activeSeconds === 3 && replay.pausedSeconds === 7.5, 'Restart did not restore progress or preserve separate clocks');
console.log('Phase 2 passed: all 14 submissions, drop, respawn, hint, retry, restart, four transitions and the local result verified with Phaser fixtures.');
