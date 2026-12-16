import { useEffect, useState } from 'react';
import type { HudState } from '../game/types/game';
import { eventBridge } from '../game/core/EventBridge';

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function Hud({ state }: { state: HudState }) {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => setCollapsed(false), [state.question?.id, state.hintText]);
  if (!state.visible) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none text-white" aria-label="Trạng thái nhiệm vụ">
      {/* Top-Left Mission & Progress */}
      <div className="hud-panel absolute left-5 top-5 w-[min(410px,40vw)] px-5 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
              {state.nickname} · {state.online ? 'Xếp hạng online' : 'Luyện tập cục bộ'}
            </div>
            <div className="mt-1 text-sm font-semibold text-slate-50">{state.mission}</div>
          </div>
          <div className="font-display shrink-0 rounded border border-violet-400/40 bg-violet-950/60 px-2.5 py-1 text-[11px] font-bold text-violet-200">
            CÂU {state.questionProgress}
          </div>
        </div>
        <div className="mt-3 flex gap-1.5">
          {[1, 2, 3, 4].map((index) => (
            <span
              key={index}
              className={`h-1.5 flex-1 rounded-full transition-all ${
                index < state.levelIndex || index <= state.completedLevels
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]'
                  : index === state.levelIndex
                    ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.7)]'
                    : 'bg-slate-700/80'
              }`}
            />
          ))}
        </div>
      </div>

      {state.online === 'retry' && !state.feedback && (
        <div role="status" className="absolute right-5 top-28 max-w-64 rounded-lg border border-amber-500/50 bg-amber-950/92 px-4 py-2 text-xs text-amber-100 shadow-lg">
          Chưa đồng bộ. Thử lại thao tác hoặc mở menu tạm dừng.
        </div>
      )}

      {/* Top-Right Telemetry */}
      <div className="hud-panel absolute right-5 top-5 flex items-center gap-4 px-5 py-3.5">
        <Stat label="ĐIỂM" value={String(state.score).padStart(4, '0')} accent="text-emerald-300" />
        <div className="h-9 w-px bg-slate-700/80" />
        <Stat label="THỜI GIAN" value={formatTime(state.elapsed)} accent="text-cyan-200" />
        <div className="h-9 w-px bg-slate-700/80" />
        <Stat label={`CẤP ${state.levelIndex}/4`} value={state.questionProgress} accent="text-violet-200" />
        <div className="h-9 w-px bg-slate-700/80" />
        <button
          className="pointer-events-auto font-display rounded-md border border-cyan-500/40 bg-slate-900/90 px-3 py-2 text-xs font-bold text-cyan-100 transition hover:border-cyan-300 hover:bg-cyan-950"
          onClick={() => eventBridge.emit('ui:pause', undefined)}
          aria-label="Tạm dừng"
        >
          Ⅱ
        </button>
      </div>

      {/* Active Question Panel (projector-friendly contrast) */}
      {state.questionOpen && state.question && !state.feedback?.explanation && (
        <div className={`hud-panel absolute left-5 top-[clamp(114px,15vh,140px)] border-cyan-400/50 transition-all ${collapsed ? 'w-[245px] px-4 py-3' : 'w-[min(450px,34vw)] px-4 py-3'}`}>
          <button
            className="pointer-events-auto font-display absolute right-3 top-3 rounded border border-cyan-500/40 bg-slate-900/80 px-2.5 py-1 text-[10px] font-bold text-cyan-200 transition hover:border-cyan-300"
            onClick={() => setCollapsed((value) => !value)}
          >
            {collapsed ? 'MỞ CÂU HỎI' : 'THU GỌN'}
          </button>
          <div className="font-display pr-24 text-[11px] font-bold tracking-[0.2em] text-violet-300">NHIỆM VỤ {state.questionProgress}</div>
          {!collapsed && (
            <>
              <div className="mt-2.5 text-[clamp(14px,1.1vw,18px)] font-semibold leading-snug text-white">{state.question.content}</div>
              <div className="mt-1.5 text-[11px] text-cyan-300/75">{state.question.textbookReference}</div>
              <div className={`mt-2 rounded-md border px-3 py-1.5 text-xs leading-snug ${state.hintText ? 'border-amber-400/50 bg-amber-950/45 text-amber-100' : 'border-slate-700/80 bg-slate-950/50 text-slate-300'}`}>
                {state.hintText ?? (state.hintAvailable ? 'Nhấn [H] để dùng gợi ý (trừ tối đa 10 điểm)' : 'Gợi ý đã được sử dụng')}
              </div>
            </>
          )}
        </div>
      )}

      {/* Bottom-Left Carried Capsule & Dash */}
      <div className="absolute bottom-5 left-5 flex gap-3">
        <div className="hud-panel min-w-[260px] px-4 py-3">
          <div className="font-display text-[10px] uppercase tracking-[0.2em] text-slate-400">Viên đáp án đang mang</div>
          <div className={`mt-1 max-w-[320px] text-xs font-semibold ${state.carried ? 'text-cyan-200' : 'text-slate-500'}`}>
            {state.carried ?? 'Chưa mang viên nào'}
          </div>
        </div>
        <div className="hud-panel w-[160px] px-4 py-3">
          <div className="font-display flex justify-between text-[10px] uppercase text-slate-400">
            <span>Lướt [Shift]</span>
            <span className={state.dashReady >= 1 ? 'text-cyan-300' : 'text-slate-400'}>{state.dashReady >= 1 ? 'Sẵn sàng' : 'Đang hồi'}</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800/90">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 via-cyan-400 to-emerald-300 transition-all duration-75"
              style={{ width: `${state.dashReady * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Bottom-Right Zone */}
      <div className="hud-panel absolute bottom-5 right-5 px-5 py-3 text-right">
        <div className="font-display text-[10px] uppercase tracking-[0.2em] text-slate-400">Khu vực {state.levelIndex}/4</div>
        <div className="font-display mt-0.5 text-sm font-bold text-violet-200">{state.level}</div>
      </div>

      {state.nearbyAnswer && !state.carried && state.online !== 'retry' && (
        <div className="absolute top-[16%] right-5 w-[min(490px,37vw)] rounded-lg border border-violet-400/60 bg-slate-950/95 px-5 py-3 text-center text-sm font-semibold text-violet-50 shadow-[0_0_32px_rgba(139,92,246,0.28)]">
          <span className="font-display mr-2 text-[10px] tracking-widest text-violet-300">NỘI DUNG VIÊN</span>
          {state.nearbyAnswer}
        </div>
      )}

      {state.prompt && (
        <div className="font-display absolute bottom-[3%] left-1/2 max-w-[30vw] text-center -translate-x-1/2 rounded-lg border border-cyan-400/55 bg-slate-950/92 px-3 py-2.5 text-sm font-bold tracking-wide text-cyan-50 shadow-[0_0_30px_rgba(34,211,238,0.22)]">
          {state.prompt}
        </div>
      )}

      {state.feedback && (!state.nearbyAnswer || state.carried || state.online === 'retry' || state.feedback.explanation) && (
        <div role="status" className={`feedback-${state.feedback.kind} absolute ${state.feedback.explanation ? 'left-1/2 top-[16%] w-[min(660px,65vw)] -translate-x-1/2' : 'right-5 top-[16%] w-[min(480px,37vw)]'} rounded-lg border px-6 py-3.5 text-center text-sm font-semibold`}>
          <div>{state.feedback.message}</div>
          {state.feedback.explanation && <div className="mt-2 text-xs text-emerald-100">{state.question?.content}</div>}
          {state.feedback.explanation && <div className="mt-3 border-t border-white/15 pt-3 text-left font-normal leading-relaxed">{state.feedback.explanation}</div>}
          {state.feedback.example && <div className="mt-2 text-left text-xs font-normal italic opacity-85">Ví dụ: {state.feedback.example}</div>}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div>
      <div className="font-display text-[10px] font-bold tracking-[0.18em] text-slate-400">{label}</div>
      <div className={`font-display mt-0.5 text-lg font-bold ${accent}`}>{value}</div>
    </div>
  );
}
