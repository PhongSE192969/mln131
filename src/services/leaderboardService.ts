import { onlineRpc } from '../lib/supabase';
import type { VerifiedResult } from './gameSessionService';

export interface LeaderboardEntry {
  rank: number;
  nickname: string;
  score: number;
  completionTimeMs: number;
  completedAt: string;
  isMe: boolean;
}

export type PersonalBest = VerifiedResult & { rank: number };

export const getLeaderboard = (limit: number, offset: number) =>
  onlineRpc<LeaderboardEntry[]>('get_leaderboard', { p_limit: limit, p_offset: offset });
export const getPersonalBest = () => onlineRpc<PersonalBest | null>('get_personal_best');
export const getPersonalHistory = (offset: number) =>
  onlineRpc<VerifiedResult[]>('get_personal_history', { p_limit: 10, p_offset: offset });

export function formatMilliseconds(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
}
