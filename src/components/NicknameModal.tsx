import { type ComponentProps, lazy, Suspense, useEffect, useState, type SyntheticEvent } from 'react';
import { eventBridge } from '../game/core/EventBridge';
import { lockGameInput, unlockGameInput } from '../utils/gameInputLock';
import { captchaSiteKey, onlineAvailable, onlineMessage } from '../lib/supabase';
import { hasPlayerSession, signInPlayer } from '../services/authService';
import type { PlayMode } from '../services/gameSessionService';

const Turnstile = lazy(() => import('@marsidev/react-turnstile')
  .then(({ Turnstile: Widget }) => ({ default: (props: ComponentProps<typeof Widget>) => <Widget {...props} /> }))
  .catch(() => ({ default: () => <p role="alert">Không tải được xác minh. Hãy tải lại trang hoặc chọn luyện tập.</p> })));

export function NicknameModal() {
  const [open, setOpen] = useState(false);
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [needsCaptcha, setNeedsCaptcha] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaAttempt, setCaptchaAttempt] = useState(0);

  useEffect(() => eventBridge.on('ui:nickname', ({ initialValue }) => {
    setNickname(initialValue);
    setError('');
    setCaptchaToken('');
    setNeedsCaptcha(false);
    setOpen(true);
  }), []);

  useEffect(() => {
    if (!open) return;
    let active = true;
    if (onlineAvailable && captchaSiteKey) void hasPlayerSession().then((exists) => { if (active) setNeedsCaptcha(!exists); }, () => { if (active) setNeedsCaptcha(true); });
    lockGameInput();
    eventBridge.emit('ui:overlay', { open: true });
    return () => { active = false; unlockGameInput(); eventBridge.emit('ui:overlay', { open: false }); };
  }, [open]);

  if (!open) return null;
  const stop = (event: SyntheticEvent) => event.stopPropagation();
  const submit = async (mode: PlayMode) => {
    if (busy) return;
    const value = nickname.normalize('NFC').trim().replace(/\s+/g, ' ');
    if (value.length < 2 || value.length > 16) return setError('Biệt danh cần từ 2 đến 16 ký tự.');
    if (!/^[\p{L}\p{N}_ -]+$/u.test(value)) return setError('Chỉ dùng chữ, số, khoảng trắng, “-” hoặc “_”.');
    setError('');
    if (mode === 'ranked') {
      setBusy(true);
      try { await signInPlayer(captchaToken || undefined); }
      catch (failure) {
        setError(onlineMessage(failure));
        setCaptchaToken('');
        setCaptchaAttempt((attempt) => attempt + 1);
        return;
      } finally { setBusy(false); }
    }
    setOpen(false);
    eventBridge.emit('game:nickname', { nickname: value, mode });
  };

  return (
    <div className="absolute inset-0 z-[60] grid place-items-center bg-slate-950/80 px-5 backdrop-blur-md" onPointerDown={stop} onPointerUp={stop} onClick={stop} role="dialog" aria-modal="true" aria-labelledby="nickname-title">
      <div className="settings-card max-h-[94dvh] overflow-auto w-full max-w-md p-7 text-white">
        <div className="font-display text-[10px] font-bold uppercase tracking-[0.26em] text-cyan-300">Hồ sơ đặc vụ</div>
        <h2 id="nickname-title" className="font-display mt-1 text-2xl font-bold">Chọn biệt danh</h2>
        <p className="mt-2 text-sm text-slate-400">{onlineAvailable ? 'Chơi xếp hạng bằng danh tính ẩn danh của trình duyệt hoặc luyện tập cục bộ.' : 'Chế độ xếp hạng đang chờ cấu hình Supabase.'}</p>
        <input autoFocus maxLength={16} disabled={busy} value={nickname} onChange={(event) => { setNickname(event.target.value); setError(''); }} onKeyDown={(event) => { if (event.key === 'Enter' && (!needsCaptcha || captchaToken)) void submit(onlineAvailable ? 'ranked' : 'practice'); }} className="mt-6 w-full rounded-md border border-cyan-700 bg-slate-950 px-4 py-3 text-base font-semibold text-cyan-50 outline-none transition focus:border-cyan-300" placeholder="Ví dụ: Minh Anh" aria-describedby="nickname-error" />
        <div id="nickname-error" aria-live="polite" className="mt-2 min-h-5 text-xs text-rose-300">{error}</div>
        {needsCaptcha && <Suspense fallback={<p>Đang tải xác minh…</p>}><Turnstile key={captchaAttempt} siteKey={captchaSiteKey} onSuccess={setCaptchaToken} onExpire={() => setCaptchaToken('')} options={{ theme: 'dark', size: 'flexible' }} /></Suspense>}
        {onlineAvailable && <button disabled={busy || (needsCaptcha && !captchaToken)} className="mt-3 w-full rounded-md border border-cyan-400 bg-cyan-950/80 px-4 py-3 text-sm font-bold hover:bg-cyan-900 disabled:opacity-50" onClick={() => void submit('ranked')}>{busy ? 'ĐANG KẾT NỐI…' : 'CHƠI XẾP HẠNG / TIẾP TỤC'}</button>}
        <button disabled={busy} className="mt-3 w-full rounded-md border border-cyan-700 px-4 py-3 text-sm font-bold hover:bg-cyan-950" onClick={() => void submit('practice')}>LUYỆN TẬP CỤC BỘ</button>
        <button disabled={busy} className="mt-3 w-full rounded-md border border-slate-700 px-4 py-3 text-sm text-slate-300 hover:border-slate-500" onClick={() => setOpen(false)}>HỦY</button>
      </div>
    </div>
  );
}
