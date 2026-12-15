import type { AnswerAttempt, GameResult, GameSession, LevelId } from '../types/game';
import { gameRepository } from '../../services/GameRepository';
import { applyScore, performanceRating } from '../systems/scoring';
import { levels } from '../levels/levelCatalog';

interface LevelSnapshot {
  levelId: LevelId;
  score: number;
  correctAnswers: number;
  incorrectAttempts: number;
  hintsUsed: number;
  completedQuestionIds: string[];
  attempts: AnswerAttempt[];
}

class SessionManager {
  private session: GameSession | null = null;
  private snapshot: LevelSnapshot | null = null;
  private result: GameResult | null = null;

  start(nickname: string): GameSession {
    this.snapshot = null;
    this.result = null;
    this.session = {
      id: crypto.randomUUID(), nickname, startedAt: new Date().toISOString(), activeSeconds: 0, pausedSeconds: 0, score: 0,
      correctAnswers: 0, incorrectAttempts: 0, hintsUsed: 0, completedQuestionIds: [], completedLevelIds: [], attempts: [], completed: false,
    };
    gameRepository.saveSession(this.session);
    return this.session;
  }

  get(): GameSession {
    if (!this.session) return this.start(localStorage.getItem('family-quest-nickname') ?? 'Đặc vụ');
    return this.session;
  }

  beginLevel(levelId: LevelId): void {
    const s = this.get();
    this.snapshot = { levelId, score: s.score, correctAnswers: s.correctAnswers, incorrectAttempts: s.incorrectAttempts, hintsUsed: s.hintsUsed, completedQuestionIds: [...s.completedQuestionIds], attempts: [...s.attempts] };
  }

  restartLevel(levelId: LevelId): void {
    const s = this.get();
    if (!this.snapshot || this.snapshot.levelId !== levelId) return;
    Object.assign(s, {
      score: this.snapshot.score, correctAnswers: this.snapshot.correctAnswers, incorrectAttempts: this.snapshot.incorrectAttempts,
      hintsUsed: this.snapshot.hintsUsed, completedQuestionIds: [...this.snapshot.completedQuestionIds], attempts: [...this.snapshot.attempts],
    });
    gameRepository.saveSession(s);
  }

  tick(deltaMs: number): void {
    const s = this.get();
    s.activeSeconds += Math.max(0, deltaMs) / 1000;
  }

  addPausedTime(deltaMs: number): void {
    const s = this.get();
    s.pausedSeconds += Math.max(0, deltaMs) / 1000;
    gameRepository.saveSession(s);
  }

  useHint(questionId: string): boolean {
    const s = this.get();
    if (s.attempts.some((attempt) => attempt.questionId === questionId && attempt.usedHint)) return false;
    s.score = applyScore(s.score, 'hint');
    s.hintsUsed += 1;
    s.attempts.push({ questionId, answerId: '__hint__', correct: false, usedHint: true, attemptedAtActiveSeconds: s.activeSeconds });
    gameRepository.saveSession(s);
    return true;
  }

  recordAttempt(questionId: string, answerId: string, correct: boolean, hintUsed: boolean): boolean {
    const s = this.get();
    if (correct && s.completedQuestionIds.includes(questionId)) return false;
    s.attempts.push({ questionId, answerId, correct, usedHint: hintUsed, attemptedAtActiveSeconds: s.activeSeconds });
    if (correct) {
      s.score = applyScore(s.score, 'correct');
      s.correctAnswers += 1;
      s.completedQuestionIds.push(questionId);
    } else {
      s.score = applyScore(s.score, 'incorrect');
      s.incorrectAttempts += 1;
    }
    gameRepository.saveSession(s);
    return true;
  }

  completeLevel(levelId: LevelId): void {
    const s = this.get();
    const next = levels[s.completedLevelIds.length];
    if (next?.id !== levelId || !next.questionIds.every((id) => s.completedQuestionIds.includes(id))) return;
    s.completedLevelIds.push(levelId);
    gameRepository.saveSession(s);
  }

  completeGame(): GameResult {
    if (this.result) return this.result;
    const s = this.get();
    if (s.completedLevelIds.length !== levels.length) throw new Error('Chưa hoàn thành tất cả cấp.');
    s.completed = true;
    const score = s.score;
    const rating = performanceRating(score);
    const result: GameResult = {
      sessionId: s.id, nickname: s.nickname, score, completionSeconds: Math.round(s.activeSeconds), questionsCompleted: s.completedQuestionIds.length,
      incorrectAttempts: s.incorrectAttempts, hintsUsed: s.hintsUsed, rating, completedAt: new Date().toISOString(),
    };
    gameRepository.saveSession(s);
    gameRepository.saveResult(result);
    this.result = result;
    return this.result;
  }
}

export const sessionManager = new SessionManager();
