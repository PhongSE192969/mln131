import { useCallback, useEffect, useState, type SyntheticEvent } from 'react';
import { audioManager } from '../services/AudioManager';
import { eventBridge } from '../game/core/EventBridge';
import { lockGameInput, unlockGameInput } from '../utils/gameInputLock';

export function SettingsModal() {
  const [open, setOpen] = useState(false);
  const [audio, setAudio] = useState(audioManager.getState());
  const openModal = useCallback(() => setOpen(true), []);

  useEffect(() => {
    const offOpen = eventBridge.on('ui:settings', openModal);
    const offAudio = eventBridge.on('audio:changed', setAudio);
    return () => { offOpen(); offAudio(); };
  }, [openModal]);

  useEffect(() => {
    if (!open) return;
    lockGameInput();
    eventBridge.emit('ui:overlay', { open: true });
    return () => { unlockGameInput(); eventBridge.emit('ui:overlay', { open: false }); };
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
      <div className="settings-card w-full max-w-md p-7 text-white">
        <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.28em] text-cyan-300">Hệ thống âm thanh</div>
        <h2 id="audio-title" className="text-2xl font-bold">Cài đặt tín hiệu</h2>
        <p className="mt-2 text-sm text-slate-400">Âm thanh bắt đầu sau tương tác đầu tiên để tuân thủ quy định của trình duyệt.</p>
        <label className="mt-7 block text-xs font-bold uppercase tracking-wider text-slate-300" htmlFor="volume">Âm lượng <span className="float-right text-cyan-300">{Math.round(audio.volume * 100)}%</span></label>
        <input id="volume" className="mt-3 w-full accent-cyan-400" type="range" min="0" max="1" step="0.05" value={audio.volume} onChange={(event) => audioManager.setVolume(Number(event.target.value))} />
        <button className="mt-6 w-full rounded-md border border-violet-400/50 bg-violet-950/60 px-4 py-3 text-sm font-bold transition hover:border-violet-300 hover:bg-violet-900/60" onClick={() => audioManager.setMuted(!audio.muted)}>{audio.muted ? 'BẬT ÂM THANH' : 'TẮT ÂM THANH'}</button>
        <button className="mt-3 w-full rounded-md border border-cyan-400 bg-cyan-950/70 px-4 py-3 text-sm font-bold text-cyan-50 transition hover:bg-cyan-900/80" onClick={(event) => { event.stopPropagation(); setOpen(false); }}>HOÀN TẤT</button>
      </div>
    </div>
  );
}
