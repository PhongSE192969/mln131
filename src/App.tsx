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
  const [hud, setHud] = useState<HudState>(hiddenHud);
  const hideHud = useCallback(() => setHud(hiddenHud), []);

  useEffect(() => {
    const offHud = eventBridge.on('hud:update', setHud);
    const offHide = eventBridge.on('hud:hide', hideHud);
    const offFullscreen = eventBridge.on('ui:fullscreen', () => {
      if (!document.fullscreenElement) void document.documentElement.requestFullscreen();
      else void document.exitFullscreen();
    });
    return () => { offHud(); offHide(); offFullscreen(); };
  }, [hideHud]);

  return (
    <main className="relative h-[100dvh] w-screen overflow-hidden bg-[#020617]">
      <GameCanvas />
      <Hud state={hud} />
      <SettingsModal />
      <NicknameModal />
      <LeaderboardModal />
      <div className="pointer-events-none absolute inset-0 z-10 border border-cyan-950/50 shadow-[inset_0_0_90px_rgba(2,6,23,0.6)]" />
    </main>
  );
}
