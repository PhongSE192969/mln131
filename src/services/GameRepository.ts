import type { GameResult, GameSession } from '../game/types/game';
import { sortLeaderboard } from '../game/systems/scoring';

export interface GameRepository {
  saveSession(session: GameSession): void;
  saveResult(result: GameResult): void;
  getLeaderboard(): GameResult[];
}

const RESULTS_KEY = 'family-quest-results-v2';
const SESSION_KEY = 'family-quest-active-session-v2';

class LocalGameRepository implements GameRepository {
  saveSession(session: GameSession): void {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  saveResult(result: GameResult): void {
    if (result.mode === 'ranked') return;
    const results = this.getLeaderboard().filter((entry) => entry.sessionId !== result.sessionId);
    results.push(result);
    localStorage.setItem(RESULTS_KEY, JSON.stringify(sortLeaderboard(results).slice(0, 20)));
  }

  getLeaderboard(): GameResult[] {
    try {
      const value = JSON.parse(localStorage.getItem(RESULTS_KEY) ?? '[]') as GameResult[];
      return Array.isArray(value) ? sortLeaderboard(value) : [];
    } catch { return []; }
  }
}

export const gameRepository: GameRepository = new LocalGameRepository();
