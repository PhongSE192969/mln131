import { CompactHud } from './components/CompactHud';
import { touchSettings, detectsTouch } from './services/touchSettings';
import { useCallback, useEffect, useState } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { Hud } from './components/Hud';
import { SettingsModal } from './components/SettingsModal';
import { NicknameModal } from './components/NicknameModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { eventBridge } from './game/core/EventBridge';
import { MissionState, type HudState } from './game/types/game';

const hiddenHud: HudState = {
  visible: false, nickname: '', mission: '', missionState: MissionState.INACTIVE, score: 0, elapsed: 0, level: '', levelIndex: 1, completedLevels: 0,
  questionProgress: '0/0', carried: null, nearbyAnswer: null, prompt: null, dashReady: 1, feedback: null, questionOpen: false, question: null,
  hintAvailable: false, hintText: null, portalUnlocked: false,
};

export default function App() {
  const [compact, setCompact] = useState(() => innerWidth < 1050 || innerHeight < 640);
  const [fullscreenError, setFullscreenError] = useState(false);
  const [hud, setHud] = useState<HudState>(hiddenHud);
  const hideHud = useCallback(() => setHud(hiddenHud), []);

  useEffect(() => {
    const resize = () => {
      setCompact(innerWidth < 1050 || innerHeight < 640);
      document.documentElement.style.setProperty('--visible-height', (window.visualViewport?.height ?? innerHeight) + 'px');
    };
    resize();
    window.addEventListener('resize', resize);
    window.visualViewport?.addEventListener('resize', resize);
    const offHud = eventBridge.on('hud:update', setHud);
    const offHide = eventBridge.on('hud:hide', hideHud);
    let timer: number | undefined;
    const offFullscreen = eventBridge.on('ui:fullscreen', async () => {
      try {
        if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
        else await document.exitFullscreen();
      } catch {
        setFullscreenError(true);
        window.clearTimeout(timer);
        timer = window.setTimeout(() => setFullscreenError(false), 3500);
      }
    });
    return () => {
      window.removeEventListener('resize', resize);
      window.visualViewport?.removeEventListener('resize', resize);
      offHud(); offHide(); offFullscreen(); window.clearTimeout(timer);
    };
  }, [hideHud]);

  const touch = touchSettings.enabled();
  return (
    <main className="relative h-[100dvh] w-screen overflow-hidden bg-[#020617]">
      <GameCanvas />
      {hud.visible && (touch || compact
        ? <CompactHud state={hud} touch={touch} />
        : <Hud state={hud} />)}
      {detectsTouch() && <div className="rotate-notice">
        <div className="settings-card p-6">
          <div className="font-display text-xs font-bold tracking-[.22em] text-cyan-300">FAMILY QUEST · MLN131</div>
          <h2 className="mt-3 text-xl font-bold">Hãy xoay ngang điện thoại</h2>
          <p className="mt-2 text-sm text-slate-300">Bật tự động xoay để nhìn trọn bản đồ và dùng hai tay điều khiển.</p>
        </div>
      </div>}
      {fullscreenError && <div role="status" className="absolute bottom-3 left-1/2 z-50 -translate-x-1/2 rounded bg-slate-950 p-3 text-white">Trình duyệt đang chặn toàn màn hình.</div>}
      <SettingsModal />
      <NicknameModal />
      <LeaderboardModal />
      <div className="pointer-events-none absolute inset-0 z-10 border border-cyan-950/50 shadow-[inset_0_0_90px_rgba(2,6,23,0.6)]" />
    </main>
  );
}
