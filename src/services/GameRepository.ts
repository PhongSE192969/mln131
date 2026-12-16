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
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch { /* Keep the active game in memory. */ }
  }

  saveResult(result: GameResult): void {
    if (result.mode === 'ranked') return;
    const results = this.getLeaderboard().filter((entry) => entry.sessionId !== result.sessionId);
    results.push(result);
    this.memory = sortLeaderboard(results).slice(0, 20);
    try { localStorage.setItem(RESULTS_KEY, JSON.stringify(this.memory)); } catch { /* Retain this tab's scores. */ }
  }

  private memory?: GameResult[];

  getLeaderboard(): GameResult[] {
    if (this.memory) return [...this.memory];
    try {
      const value = JSON.parse(localStorage.getItem(RESULTS_KEY) ?? '[]') as GameResult[];
      return Array.isArray(value) ? sortLeaderboard(value) : [];
    } catch { return []; }
  }
}

export const gameRepository: GameRepository = new LocalGameRepository();
