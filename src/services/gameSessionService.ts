import type { GameResult, LevelId } from '../game/types/game';
import { performanceRating } from '../game/systems/scoring';
import { onlineRpc, OnlineError } from '../lib/supabase';
import type { RankedQuestion } from './questionService';

export type PlayMode = 'practice' | 'ranked';
export interface JourneyOptions { nickname: string; mode: PlayMode }

export interface RankedProgress {
  sessionId: string;
  nickname: string;
  status: 'active' | 'completed' | 'abandoned';
  startedAt: string;
  levelId: LevelId;
  questionOrder: number;
  bankVersion: string;
  score: number;
  correctAnswers: number;
  incorrectAttempts: number;
  hintsUsed: number;
  completedQuestionIds: string[];
}

export interface VerifiedResult extends Omit<GameResult, 'rating' | 'completionSeconds'> {
  completionTimeMs: number;
  bankVersion: string;
}

interface Submission {
  correct: boolean;
  scoreChange: number;
  progress: RankedProgress;
  explanation: string | null;
  example: string | null;
}

const SESSION_POINTER = 'family-quest-ranked-session-v1';
const START_REQUEST = 'family-quest-ranked-start-v1';
const ANSWER_REQUEST = 'family-quest-ranked-answer-v1';

export function displayVerifiedResult(result: VerifiedResult): GameResult {
  return { ...result, completionSeconds: Math.floor(result.completionTimeMs / 1000), rating: performanceRating(result.score), mode: 'ranked' };
}

class RankedJourney {
  progress: RankedProgress | null = null;

  async open(nickname: string): Promise<RankedProgress> {
    const savedSession = localStorage.getItem(SESSION_POINTER);
    if (savedSession) {
      try {
        const saved = await onlineRpc<RankedProgress>('get_game_progress', { p_session_id: savedSession });
        if (saved.status !== 'abandoned') return this.setProgress(saved);
      } catch (error) {
        if (!(error instanceof OnlineError) || error.code !== '42501') throw error;
      }
      this.clearPointer();
    }
    const startKey = localStorage.getItem(START_REQUEST) ?? crypto.randomUUID();
    localStorage.setItem(START_REQUEST, startKey);
    const started = await onlineRpc<RankedProgress>('create_game_session', { p_nickname: nickname, p_start_key: startKey });
    localStorage.setItem(SESSION_POINTER, started.sessionId);
    localStorage.removeItem(START_REQUEST);
    return this.setProgress(started);
  }

  async refresh(): Promise<RankedProgress> {
    return this.setProgress(await onlineRpc('get_game_progress', this.sessionParam()));
  }

  currentQuestion(): Promise<RankedQuestion | null> {
    return onlineRpc('get_current_question', this.sessionParam());
  }

  async submit(questionId: string, answerId: string): Promise<Submission> {
    const { p_session_id } = this.sessionParam();
    const old = this.readPending();
    if (old?.sessionId === p_session_id && old.questionId === questionId && old.answerId !== answerId) throw new OnlineError('stale_question');
    const key = old?.sessionId === p_session_id && old.questionId === questionId ? old.key : crypto.randomUUID();
    sessionStorage.setItem(ANSWER_REQUEST, JSON.stringify({ sessionId: p_session_id, questionId, answerId, key }));
    try {
      const response = await onlineRpc<Submission>('submit_answer', {
        p_session_id, p_question_id: questionId, p_answer_id: answerId, p_idempotency_key: key,
      });
      sessionStorage.removeItem(ANSWER_REQUEST);
      this.setProgress(response.progress);
      return response;
    } catch (error) {
      if (error instanceof OnlineError && ['22023', '42501', 'stale_question', 'idempotency_key_conflict'].includes(error.code)) {
        sessionStorage.removeItem(ANSWER_REQUEST);
      }
      throw error;
    }
  }

  private readPending(): { sessionId: string; questionId: string; answerId: string; key: string } | null {
    try {
      const entry = JSON.parse(sessionStorage.getItem(ANSWER_REQUEST) || 'null');
      return entry && ['sessionId', 'questionId', 'answerId', 'key'].every(field => typeof entry[field] === 'string') ? entry : null;
    } catch { return null; }
  }

  pendingAnswer(questionId: string): string | null {
    const old = this.readPending();
    return old?.sessionId === this.progress?.sessionId && old?.questionId === questionId ? old.answerId : null;
  }

  async hint(questionId: string): Promise<string> {
    const response = await onlineRpc<{ hint: string; progress: RankedProgress }>('request_hint', {
      ...this.sessionParam(), p_question_id: questionId,
    });
    this.setProgress(response.progress);
    return response.hint;
  }

  async complete(): Promise<GameResult> {
    return displayVerifiedResult(await onlineRpc('complete_game_session', this.sessionParam()));
  }

  async abandon(): Promise<void> {
    await onlineRpc('abandon_game_session', this.sessionParam());
    this.clearPointer();
  }

  clearPointer(): void {
    localStorage.removeItem(SESSION_POINTER);
    localStorage.removeItem(START_REQUEST);
    sessionStorage.removeItem(ANSWER_REQUEST);
    this.progress = null;
  }

  private sessionParam(): { p_session_id: string } {
    if (!this.progress) throw new OnlineError('stale_question');
    return { p_session_id: this.progress.sessionId };
  }

  private setProgress(progress: RankedProgress): RankedProgress {
    const pending = this.readPending();
    if (pending && (progress.sessionId !== pending.sessionId || progress.completedQuestionIds.includes(pending.questionId))) {
      sessionStorage.removeItem(ANSWER_REQUEST);
    }
    this.progress = progress;
    return progress;
  }
}

export const rankedJourney = new RankedJourney();
