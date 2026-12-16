import { useEffect, useState, type PointerEvent, type ReactNode } from 'react';
import { controls, type Action } from '../game/core/controls';
import { eventBridge } from '../game/core/EventBridge';
import type { HudState } from '../game/types/game';

const icons = {
  left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7',
  jump: 'M5 11l7-7 7 7M12 5v14M6 21h12',
  dash: 'M4 6l6 6-6 6M13 6l6 6-6 6',
  drop: 'M6 11l6 6 6-6M12 4v12M5 21h14',
  pause: 'M9 5v14M15 5v14', fullscreen: 'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
};

function Icon({ name }: { name: keyof typeof icons }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"
    strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]} /></svg>;
}

function release(event: PointerEvent<HTMLButtonElement>) {
  controls.release('touch-' + event.pointerId);
  delete event.currentTarget.dataset.held;
}

function Pad({ action, label, children, lit = false }: {
  action: Action; label: string; children: ReactNode; lit?: boolean;
}) {
  useEffect(() => () => controls.releaseTouch(action), [action]);
  return <button className={'pad' + (lit ? ' lit' : '')} aria-label={label} data-action={action}
    onPointerDown={event => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.held = 'true';
      controls.press('touch-' + event.pointerId, action);
    }}
    onLostPointerCapture={release} onPointerUp={release} onPointerCancel={release}
    onClick={event => {
      if (event.detail !== 0 || (event.nativeEvent as globalThis.PointerEvent).pointerType) return;
      controls.press('accessible', action);
      controls.release('accessible');
    }}>{children}</button>;
}

export function CompactHud({ state: s, touch }: { state: HudState; touch: boolean }) {
  const [folded, fold] = useState(false);
  useEffect(() => fold(false), [s.question?.id, s.hintText, s.feedback?.explanation]);
  useEffect(() => {
    const end = (event: globalThis.PointerEvent) => controls.release('touch-' + event.pointerId);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    return () => {
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      controls.clear();
    };
  }, []);
  const pending = s.online === 'pending';
  const feedback = s.feedback;
  const explanation = feedback?.explanation;
  const option = s.carried ?? s.nearbyAnswer;
  const context = s.interaction;
  const time = Math.floor(s.elapsed / 60) + ':' + String(s.elapsed % 60).padStart(2, '0');
  return <section className="compact" aria-label="Trạng thái nhiệm vụ" onContextMenu={e => e.preventDefault()}>
    <div className="compact-bar">
      <button className="readout" aria-expanded={!folded} onClick={() => fold(!folded)}>
        <span>Màn {s.levelIndex} · Câu {s.questionProgress} {folded ? '▾' : '▴'}</span>
        <b>{s.score} đ <span>{time}</span></b>
      </button>
      <div className="compact-info">
        {folded ? s.mission : <>
          <div>{s.question?.content ?? s.mission}</div>
          {s.question && s.hintText && !explanation && <div className="text-amber-200">Gợi ý · {s.hintText}</div>}
        </>}
      </div>
      {touch && s.hintAvailable && !explanation && <Pad action="hint" label="Gợi ý, trừ 10 điểm">Gợi ý<small>−10 đ</small></Pad>}
      {document.fullscreenEnabled && <button className="pad" aria-label="Toàn màn hình"
        onClick={() => eventBridge.emit('ui:fullscreen', undefined)}><Icon name="fullscreen" /></button>}
      <Pad action="pause" label="Tạm dừng"><Icon name="pause" /></Pad>
    </div>
    <div className="compact-detail" key={s.question?.id + '-' + option + '-' + feedback?.message}>
      {s.online === 'retry' && !feedback && <div className="feedback-error">Chưa đồng bộ. Thử lại hoặc tạm dừng để đồng bộ tiến độ.</div>}
      {pending && <div>Đang chờ máy chủ…</div>}
      {feedback && (explanation || feedback.kind !== 'info' || !option) &&
        <div className={'feedback-' + feedback.kind}>
          <strong>{feedback.message}</strong>
          {explanation && <p>{explanation}</p>}
          {feedback.example && <p>Ví dụ · {feedback.example}</p>}
        </div>}
      {option && <div className="answer"><b>{s.carried ? 'Đang mang' : 'Gần bạn'} · </b>{option}</div>}
      {!touch && s.prompt && <div>{s.prompt}</div>}
    </div>
    {touch && <>
      <div className="movement">
        <Pad action="left" label="Sang trái"><Icon name="left" /></Pad>
        <Pad action="right" label="Sang phải"><Icon name="right" /></Pad>
      </div>
      <div className="abilities">
        {s.carried && <Pad action="drop" label="Thả đáp án"><Icon name="drop" />Thả</Pad>}
        <Pad action="interact" label={context ?? 'Tương tác'} lit={!!context}>{pending ? 'Chờ…' : context ?? 'Dùng'}</Pad>
        <Pad action="dash" label="Lướt"><Icon name="dash" />Lướt<i style={{ transform: 'scaleX(' + s.dashReady + ')' }} /></Pad>
        <Pad action="jump" label="Nhảy"><Icon name="jump" />Nhảy</Pad>
      </div>
    </>}
  </section>;
}
