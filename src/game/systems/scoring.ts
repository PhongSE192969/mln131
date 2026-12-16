import type { GameResult } from '../types/game';

export const SCORE_RULES = { correct: 100, incorrect: -20, hint: -10, minimum: 0, maximumBase: 1400 } as const;

export function applyScore(current: number, event: 'correct' | 'incorrect' | 'hint'): number {
  return Math.min(SCORE_RULES.maximumBase, Math.max(SCORE_RULES.minimum, current + SCORE_RULES[event]));
}

export function performanceRating(score: number): string {
  if (score === 1400) return 'S — Master';
  if (score >= 1300) return 'A — Expert';
  if (score >= 1100) return 'B — Advanced';
  if (score >= 900) return 'C — Explorer';
  return 'D — Beginner';
}

export function sortLeaderboard(results: GameResult[]): GameResult[] {
  return [...results].sort((a, b) => b.score - a.score || a.completionSeconds - b.completionSeconds || a.completedAt.localeCompare(b.completedAt));
}
