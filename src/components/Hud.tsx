import { useEffect, useState } from 'react';
import type { HudState } from '../game/types/game';
import { eventBridge } from '../game/core/EventBridge';

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function Hud({ state }: { state: HudState }) {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => setCollapsed(false), [state.question?.id]);
  if (!state.visible) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none text-white" aria-live="polite">
      <div className="hud-panel absolute left-5 top-5 w-[390px] px-5 py-3">
        <div className="flex items-center justify-between">
          <div><div className="text-[9px] font-bold uppercase tracking-[0.18em] text-cyan-300">{state.nickname} · {state.online ? 'Xếp hạng online' : 'Luyện tập cục bộ'}</div><div className="mt-1 text-sm font-semibold">{state.mission}</div></div>
          <div className="rounded border border-slate-700 bg-slate-950/70 px-2 py-1 text-[10px] text-violet-200">CÂU {state.questionProgress}</div>
        </div>
        <div className="mt-3 flex gap-1.5">{[1, 2, 3, 4].map((index) => <span key={index} className={`h-1.5 flex-1 rounded-full ${index < state.levelIndex || index <= state.completedLevels ? 'bg-emerald-400' : index === state.levelIndex ? 'bg-cyan-400' : 'bg-slate-700'}`} />)}</div>
      </div>

      {state.online === 'retry' && <div role="status" className="absolute right-5 top-24 max-w-64 rounded border border-amber-500/40 bg-amber-950/90 px-4 py-2 text-xs text-amber-100">Chưa đồng bộ. Thử lại thao tác hoặc mở menu tạm dừng.</div>}

      <div className="hud-panel absolute right-5 top-5 flex items-center gap-4 px-4 py-3">
        <Stat label="ĐIỂM" value={String(state.score).padStart(4, '0')} accent="text-emerald-300" />
        <div className="h-9 w-px bg-slate-700" /><Stat label="THỜI GIAN" value={formatTime(state.elapsed)} accent="text-cyan-200" />
        <div className="h-9 w-px bg-slate-700" /><Stat label={`CẤP ${state.levelIndex}/4`} value={state.questionProgress} accent="text-violet-200" />
        <div className="h-9 w-px bg-slate-700" />
        <button className="pointer-events-auto rounded-md border border-slate-600 bg-slate-900/80 px-3 py-2 text-xs font-bold hover:border-cyan-400" onClick={() => eventBridge.emit('ui:pause', undefined)} aria-label="Tạm dừng">Ⅱ</button>
      </div>

      {state.questionOpen && state.question && (
        <div className={`hud-panel absolute left-5 top-32 border-cyan-500/35 transition-all ${collapsed ? 'w-[235px] px-4 py-3' : 'w-[470px] px-5 py-4'}`}>
          <button className="pointer-events-auto absolute right-3 top-3 rounded border border-slate-600 px-2 py-1 text-[10px] text-slate-300 hover:border-cyan-400" onClick={() => setCollapsed((value) => !value)}>{collapsed ? 'MỞ CÂU HỎI' : 'THU GỌN'}</button>
          <div className="pr-24 text-[10px] font-bold tracking-[0.22em] text-violet-300">NHIỆM VỤ {state.questionProgress}</div>
          {!collapsed && <>
            <div className="mt-3 text-sm font-semibold leading-relaxed text-slate-100">{state.question.content}</div>
            <div className="mt-3 text-[10px] text-slate-500">{state.question.textbookReference}</div>
            <div className={`mt-3 rounded border px-3 py-2 text-xs ${state.hintText ? 'border-amber-500/40 bg-amber-950/30 text-amber-100' : 'border-slate-700 text-slate-400'}`}>{state.hintText ?? (state.hintAvailable ? 'Nhấn H để dùng gợi ý (-10 điểm)' : 'Gợi ý đã được sử dụng')}</div>
          </>}
        </div>
      )}

      <div className="absolute bottom-5 left-5 flex gap-3">
        <div className="hud-panel min-w-[250px] px-4 py-3"><div className="text-[9px] uppercase tracking-[0.2em] text-slate-400">Viên đáp án đang mang</div><div className={`mt-1 max-w-[300px] text-xs font-semibold ${state.carried ? 'text-cyan-200' : 'text-slate-500'}`}>{state.carried ?? 'Không có'}</div></div>
        <div className="hud-panel w-[150px] px-4 py-3"><div className="flex justify-between text-[9px] uppercase text-slate-400"><span>Lướt</span><span>{state.dashReady >= 1 ? 'Sẵn sàng' : 'Đang hồi'}</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800"><div className="h-full bg-gradient-to-r from-violet-500 to-cyan-300" style={{ width: `${state.dashReady * 100}%` }} /></div></div>
      </div>

      <div className="hud-panel absolute bottom-5 right-5 px-4 py-3 text-right"><div className="text-[9px] uppercase tracking-[0.18em] text-slate-500">Cấp {state.levelIndex}/4</div><div className="mt-1 text-xs font-bold text-violet-200">{state.level}</div></div>
      {state.nearbyAnswer && !state.carried && <div className="absolute bottom-36 left-1/2 w-[520px] -translate-x-1/2 rounded-lg border border-violet-400/50 bg-slate-950/95 px-5 py-3 text-center text-sm font-semibold text-violet-100 shadow-2xl"><span className="mr-2 text-[10px] tracking-widest text-slate-500">NỘI DUNG VIÊN</span>{state.nearbyAnswer}</div>}
      {state.prompt && <div className="absolute bottom-24 left-1/2 -translate-x-1/2 rounded-lg border border-cyan-400/40 bg-slate-950/90 px-6 py-3 text-sm font-semibold text-cyan-50 shadow-[0_0_30px_rgba(34,211,238,0.16)]">{state.prompt}</div>}

      {state.feedback && <div className={`feedback-${state.feedback.kind} absolute left-1/2 top-28 max-w-2xl -translate-x-1/2 rounded-md border px-6 py-3 text-center text-sm font-semibold shadow-2xl`}>
        <div>{state.feedback.message}</div>
        {state.feedback.explanation && <div className="mt-3 border-t border-white/15 pt-3 text-left font-normal leading-relaxed">{state.feedback.explanation}</div>}
        {state.feedback.example && <div className="mt-2 text-left text-xs font-normal italic opacity-80">Ví dụ: {state.feedback.example}</div>}
      </div>}
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent: string }) {
  return <div><div className="text-[9px] font-bold tracking-[0.18em] text-slate-500">{label}</div><div className={`mt-0.5 font-mono text-lg font-bold ${accent}`}>{value}</div></div>;
}
