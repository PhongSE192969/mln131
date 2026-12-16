import { touchSettings } from '../services/touchSettings';
import { useCallback, useEffect, useState, type SyntheticEvent } from 'react';
import { audioManager } from '../services/AudioManager';
import { graphicsSettings, type GraphicsQuality } from '../services/graphicsSettings';
import { eventBridge } from '../game/core/EventBridge';
import { lockGameInput, unlockGameInput } from '../utils/gameInputLock';

export function SettingsModal() {
  const [open, setOpen] = useState(false);
  const [touch, setTouch] = useState(touchSettings.mode);
  const [audio, setAudio] = useState(audioManager.getState());
  const [quality, setQuality] = useState<GraphicsQuality>(graphicsSettings.getQuality());
  const openModal = useCallback(() => setOpen(true), []);

  useEffect(() => {
    const offOpen = eventBridge.on('ui:settings', openModal);
    const offAudio = eventBridge.on('audio:changed', setAudio);
    const offGraphics = eventBridge.on('graphics:changed', ({ quality: next }) => setQuality(next));
    return () => { offOpen(); offAudio(); offGraphics(); };
  }, [openModal]);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', close);
    lockGameInput();
    eventBridge.emit('ui:overlay', { open: true });
    return () => { window.removeEventListener('keydown', close); unlockGameInput(); eventBridge.emit('ui:overlay', { open: false }); };
  }, [open]);

  if (!open) return null;
  const isolatePointer = (event: SyntheticEvent) => event.stopPropagation();
  return (
    <div
      className="absolute inset-0 z-50 grid place-items-center bg-slate-950/75 px-5 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audio-title"
      onPointerDown={isolatePointer}
      onPointerUp={isolatePointer}
      onClick={isolatePointer}
    >
      <div className="settings-card max-h-[94dvh] overflow-auto w-full max-w-md p-7 text-white">
        <div className="font-display mb-1 text-[10px] font-bold uppercase tracking-[0.28em] text-cyan-300">Hệ thống tín hiệu & hình ảnh</div>
        <h2 id="audio-title" className="font-display text-2xl font-bold">Cài đặt hệ thống</h2>
        <p className="mt-2 text-sm text-slate-400">Âm thanh bắt đầu sau tương tác đầu tiên để tuân thủ quy định của trình duyệt.</p>

        <label className="font-display mt-6 block text-xs font-bold uppercase tracking-wider text-slate-300" htmlFor="volume">
          Âm lượng <span className="float-right text-cyan-300">{Math.round(audio.volume * 100)}%</span>
        </label>
        <input
          id="volume"
          className="mt-2.5 w-full accent-cyan-400"
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={audio.volume}
          onChange={(event) => audioManager.setVolume(Number(event.target.value))}
        />
        <button
          className="font-display mt-4 w-full rounded-md border border-violet-400/50 bg-violet-950/60 px-4 py-2.5 text-sm font-bold transition hover:border-violet-300 hover:bg-violet-900/60"
          onClick={() => audioManager.setMuted(!audio.muted)}
        >
          {audio.muted ? 'BẬT ÂM THANH' : 'TẮT ÂM THANH'}
        </button>

        <div className="mt-5 border-t border-slate-700/70 pt-4">
          <div className="font-display text-xs font-bold uppercase tracking-wider text-slate-300">Chất lượng hiệu ứng</div>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {(['high', 'medium', 'low'] as const).map((preset, i) => (
              <button key={preset} aria-pressed={quality === preset}
                className="font-display rounded-md border border-slate-700 bg-slate-900/60 px-1 py-2 text-xs font-bold text-slate-300 hover:border-cyan-300 aria-pressed:border-cyan-400 aria-pressed:bg-cyan-950 aria-pressed:text-cyan-100"
                onClick={() => graphicsSettings.setQuality(preset)}>
                {['Cao', 'Trung bình', 'Thấp'][i]}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            {quality === 'high' ? 'Đầy đủ ánh sáng, hạt và vệt lướt.' : quality === 'medium' ? 'Giữ quầng sáng, giảm hạt và tắt vệt lướt.' : 'Giảm ánh sáng và tắt các hiệu ứng hạt.'}
          </p>
        </div>

        <div className="mt-4 border-t border-slate-700/70 pt-3">
          <div className="font-display text-xs font-bold uppercase tracking-wider text-slate-300">Điều khiển cảm ứng</div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(['auto', 'on', 'off'] as const).map((mode, i) => (
              <button key={mode} aria-pressed={touch === mode}
                className="rounded-md border border-slate-700 bg-slate-900/60 py-3 text-xs font-bold text-slate-300 aria-pressed:border-cyan-400 aria-pressed:bg-cyan-950 aria-pressed:text-cyan-100"
                onClick={() => { touchSettings.set(mode); setTouch(mode); }}>
                {['Tự động', 'Bật', 'Tắt'][i]}
              </button>
            ))}
          </div>
        </div>

        <button
          className="font-display mt-5 w-full rounded-md border border-cyan-400 bg-cyan-950/75 px-4 py-3 text-sm font-bold text-cyan-50 transition hover:bg-cyan-900/80"
          onClick={(event) => { event.stopPropagation(); setOpen(false); }}
        >
          HOÀN TẤT
        </button>
      </div>
    </div>
  );
}
