import { useEffect, useState } from 'react';
import { eventBridge } from '../game/core/EventBridge';
import { performanceRating } from '../game/systems/scoring';
import { onlineAvailable, onlineMessage } from '../lib/supabase';
import { hasPlayerSession } from '../services/authService';
import type { VerifiedResult } from '../services/gameSessionService';
import { formatMilliseconds, getLeaderboard, getPersonalBest, getPersonalHistory, type LeaderboardEntry, type PersonalBest } from '../services/leaderboardService';
import { lockGameInput, unlockGameInput } from '../utils/gameInputLock';

const PAGE_SIZE = 10;
const medalColors = ['text-amber-300', 'text-slate-200', 'text-orange-400'];
const dateFormat = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short' });

export function LeaderboardModal() {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'global' | 'history'>('global');
  const [page, setPage] = useState(0);
  const [requested, setRequested] = useState(0);
  const [rows, setRows] = useState<LeaderboardEntry[]>([]);
  const [history, setHistory] = useState<VerifiedResult[]>([]);
  const [best, setBest] = useState<PersonalBest | null>(null);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => eventBridge.on('ui:leaderboard', () => {
    setView('global');
    setPage(0);
    setRows([]);
    setHistory([]);
    setError('');
    setBest(null);
    setOpen(true);
  }), []);

  useEffect(() => {
    if (!open) return;
    lockGameInput();
    eventBridge.emit('ui:overlay', { open: true });
    const closeWithEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', closeWithEscape);
    return () => {
      window.removeEventListener('keydown', closeWithEscape);
      unlockGameInput();
      eventBridge.emit('ui:overlay', { open: false });
    };
  }, [open]);

  useEffect(() => {
    if (!open || !onlineAvailable) return;
    let active = true;
    let busy = false;
    const load = async () => {
      if (busy) return;
      busy = true;
      try {
        const signedIn = await hasPlayerSession();
        const offset = page * PAGE_SIZE;
        if (view === 'global') {
          const [leaders, personal] = await Promise.all([getLeaderboard(PAGE_SIZE + 1, offset), signedIn ? getPersonalBest() : null]);
          if (active) { setHasNext(leaders.length > PAGE_SIZE); setRows(leaders.slice(0, PAGE_SIZE)); setBest(personal); }
        } else {
          const games = signedIn ? await getPersonalHistory(offset) : [];
          if (active) { setHasNext(games.length > PAGE_SIZE); setHistory(games.slice(0, PAGE_SIZE)); }
        }
        if (active) { setError(''); setSignedIn(signedIn); }
      } catch (failure) {
        if (active) setError(onlineMessage(failure));
      } finally {
        busy = false;
        if (active) setLoading(false);
      }
    };
    setLoading(true);
    setHasNext(false);
    if (view === 'global') setRows([]); else setHistory([]);
    void load();
    const poll = () => { if (!document.hidden) void load(); };
    const timer = view === 'global' ? window.setInterval(poll, 20000) : undefined;
    document.addEventListener('visibilitychange', poll);
    window.addEventListener('online', poll);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('online', poll); document.removeEventListener('visibilitychange', poll); };
  }, [open, page, view, requested]);

  if (!open) return null;
  const count = view === 'global' ? rows.length : history.length;
  const switchView = (next: typeof view) => { setPage(0); setView(next); };

  return <div className="absolute inset-0 z-[70] grid place-items-center bg-slate-950/80 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="leaderboard-title">
    <section className="settings-card max-h-[94dvh] w-full max-w-4xl overflow-auto p-5 text-slate-100 sm:p-8">
      <header className="flex items-start justify-between gap-3">
        <div><h2 id="leaderboard-title" className="font-display text-2xl font-bold tracking-wide text-cyan-100">Bảng xếp hạng online</h2><p className="mt-1 text-sm text-slate-400">Kết quả tốt nhất của mỗi người chơi trong bộ câu hỏi hiện hành.</p></div>
        <button autoFocus className="font-display rounded border border-slate-600 px-3 py-2 text-sm hover:border-cyan-400" onClick={() => setOpen(false)}>Đóng</button>
      </header>
      <nav className="my-4 flex gap-2" aria-label="Chế độ xem bảng xếp hạng">
        <button aria-pressed={view === 'global'} className="rounded border border-cyan-700 px-3 py-2 text-sm aria-pressed:bg-cyan-900/60" onClick={() => switchView('global')}>Toàn cầu</button>
        <button aria-pressed={view === 'history'} className="rounded border border-cyan-700 px-3 py-2 text-sm aria-pressed:bg-cyan-900/60" onClick={() => switchView('history')}>Lịch sử của bạn</button>
      </nav>
      {!loading && view === 'global' && page === 0 && rows.length > 0 && (
        <ol aria-label="Bục vinh danh" className="mb-4 flex items-end justify-center gap-2 text-center">
          {[1, 0, 2].map(index => {
            const entry = rows[index];
            return entry && <li key={entry.rank} className={`w-[30%] rounded-t-lg border-t-2 bg-slate-800/75 px-2 pb-2 ${['border-amber-300 pt-5','border-slate-200 pt-3','border-orange-400 pt-1'][index]} ${medalColors[index]}`}>
              <strong className="font-display block truncate">#{entry.rank} · {entry.nickname}</strong>
              <span className="font-mono text-sm">{entry.score} đ</span>
            </li>;
          })}
        </ol>
      )}
      {view === 'global' && best && <p className="mb-4 rounded border border-cyan-600/40 bg-cyan-950/50 px-4 py-3 text-sm text-cyan-200">Kỷ lục của bạn · Hạng #{best.rank} · {best.score} điểm · {formatMilliseconds(best.completionTimeMs)}</p>}
      {!onlineAvailable ? <p className="py-7 text-slate-300">Bảng xếp hạng sẽ mở sau khi thêm cấu hình Supabase.</p> : <>
        {error && <div role="status" className="mb-3 flex flex-wrap items-center gap-3 text-sm text-amber-200">{error}<button className="rounded border border-amber-600 px-2 py-1" onClick={() => setRequested((id) => id + 1)}>Thử lại</button></div>}
        {loading ? <p role="status" className="py-7 text-cyan-200">Đang tải dữ liệu…</p> : count === 0 && !error ? (
          <p className="py-7 text-slate-300">{view === 'history' && !signedIn ? 'Hãy vào chế độ xếp hạng để mở lịch sử cá nhân.' : 'Trang này chưa có kết quả đã xác minh.'}</p>
        ) : count > 0 && <div className="overflow-x-auto">
          <table className="w-full min-w-[630px] border-collapse text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-slate-400"><tr>{(view === 'global' ? ['Hạng', 'Biệt danh', 'Điểm', 'Thời gian', 'Xếp loại', 'Ngày'] : ['Biệt danh', 'Điểm', 'Thời gian', 'Xếp loại', 'Ngày']).map((label) => <th key={label} scope="col" className="p-2">{label}</th>)}</tr></thead>
            <tbody>{view === 'global' ? rows.map((row) => <tr key={row.rank} className={`border-t border-slate-700/70 ${row.isMe ? 'bg-cyan-950/60' : ''}`}>
              <th scope="row" className={`p-2 font-mono ${medalColors[row.rank - 1] ?? 'text-slate-300'}`}>#{row.rank}</th>
              <td className="p-2">{row.nickname}{row.isMe && <span className="ml-2 text-xs text-cyan-300">Bạn</span>}</td>
              <ResultCells result={row} />
            </tr>) : history.map((item) => <tr key={item.sessionId} className="border-t border-slate-700/70"><td className="p-2">{item.nickname}</td><ResultCells result={item} /></tr>)}</tbody>
          </table>
        </div>}
        <footer className="mt-4 flex items-center justify-between gap-2 border-t border-slate-700 pt-3 text-sm">
          <button className="rounded border border-slate-600 px-3 py-1 disabled:opacity-40" disabled={page === 0 || loading} onClick={() => setPage((value) => value - 1)}>Trang trước</button>
          <span className="text-slate-400">Trang {page + 1}</span>
          <button className="rounded border border-slate-600 px-3 py-1 disabled:opacity-40" disabled={!hasNext || loading} onClick={() => setPage((value) => value + 1)}>Trang sau</button>
        </footer>
      </>}
    </section>
  </div>;
}

function ResultCells({ result }: { result: Pick<LeaderboardEntry, 'score' | 'completionTimeMs' | 'completedAt'> }) {
  return <><td className="p-2 font-mono text-emerald-300">{result.score}</td><td className="p-2 font-mono">{formatMilliseconds(result.completionTimeMs)}</td><td className="p-2">{performanceRating(result.score)}</td><td className="p-2 text-slate-300">{dateFormat.format(new Date(result.completedAt))}</td></>;
}
