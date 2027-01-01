import { useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { GameHud } from './components/GameHud';
import { IntroCinematic } from './components/IntroCinematic';
import { DialogueOverlay, DiscoveryOverlay, GameOverModal, LoreOverlay, PauseModal } from './components/Modals';
import { InventoryModal } from './components/InventoryModal';
import { ShopModal } from './components/ShopModal';
import { TitleScreen } from './components/TitleScreen';
import { TowerBossIntro } from './components/TowerBossIntro';
import { MistFleaIntro3D } from './components/MistFleaIntro3D';
import { MoonChoirIntro3D } from './components/MoonChoirIntro3D';
import { TowerDomeSceneOverlay } from './components/TowerDomeScene';
import { TowerGateIntro } from './components/TowerGateIntro';
import { WorldMapModal } from './components/WorldMapModal';
import { GameController } from './game/controller';
import type { HudSnapshot } from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<GameController | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctrl = new GameController(canvas, (snapshot) => {
      setHud(snapshot);
    });
    controllerRef.current = ctrl;
    return () => {
      ctrl.dispose();
      controllerRef.current = null;
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
    <main className="relative h-screen w-screen overflow-hidden bg-[#050508]">
      {/* Isolated full-viewport Canvas2D container */}
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        className="block h-full w-full cursor-crosshair"
        onContextMenu={(e) => e.preventDefault()}
      />

      {hud?.phase === 'title' && (
        <TitleScreen
          hasSave={hud.hasSave}
          muted={hud.muted}
          onStart={() => controllerRef.current?.beginIntro('start')}
          onContinue={() => controllerRef.current?.continueSavedGame()}
          onReplayIntro={() => controllerRef.current?.beginIntro('replay')}
          onToggleMute={() => controllerRef.current?.toggleMute()}
        />
      )}

      {hud?.phase === 'intro' && (
        <IntroCinematic
          muted={hud.muted}
          onToggleMute={() => controllerRef.current?.toggleMute()}
          onFootstep={() => controllerRef.current?.audio.playFootstep(0.24)}
          onWindGust={(peak) => controllerRef.current?.audio.playWindGust(3.4, peak ?? 0.28)}
          onComplete={() => controllerRef.current?.finishIntro()}
        />
      )}

      {hud?.phase === 'playing' && (
        <GameHud
          hud={hud}
          onToggleMap={() => controllerRef.current?.toggleMap()}
          onToggleInventory={() => controllerRef.current?.toggleInventory()}
          onToggleMute={() => controllerRef.current?.toggleMute()}
          onPause={() => controllerRef.current?.pauseGame()}
          onTouch={(action, pressed) => controllerRef.current?.setTouchInput(action, pressed)}
          onAnalogMove={(x) => controllerRef.current?.setAnalogMove(x)}
        />
      )}

      {hud?.mapOpen && (
        <WorldMapModal hud={hud} onClose={() => controllerRef.current?.toggleMap()} />
      )}

      {hud?.inventoryOpen && (
        <InventoryModal
          hud={hud}
          onClose={() => controllerRef.current?.closeInventory()}
          onEquipWeapon={(weapon) => controllerRef.current?.equipWeapon(weapon)}
          onEquipAccessory={(id) => controllerRef.current?.equipAccessory(id)}
        />
      )}

      {hud?.shopOpen && (
        <ShopModal
          hud={hud}
          onClose={() => controllerRef.current?.closeShop()}
          onBuyAccessory={(id) => controllerRef.current?.buyAccessory(id)}
          onBuyFood={(id) => controllerRef.current?.buyFood(id)}
          onEquipAccessory={(id) => controllerRef.current?.equipAccessory(id)}
        />
      )}

      {hud?.activeLore && (
        <LoreOverlay lore={hud.activeLore} onClose={() => controllerRef.current?.dismissOverlays()} />
      )}

      {hud?.activeDialogue && (
        <DialogueOverlay
          dialogue={hud.activeDialogue}
          onAdvance={() => controllerRef.current?.advanceDialogue()}
          onSelectOption={(id) => controllerRef.current?.selectDialogueOption(id)}
          onClose={() => controllerRef.current?.dismissOverlays()}
        />
      )}

      {hud?.activeDiscovery && (
        <DiscoveryOverlay
          discovery={hud.activeDiscovery}
          onClose={() => controllerRef.current?.dismissOverlays()}
        />
      )}

      {hud?.phase === 'paused' && (
        <PauseModal
          hud={hud}
          onResume={() => controllerRef.current?.resumeGame()}
          onRestart={() => controllerRef.current?.startNewGame()}
          onTitle={() => controllerRef.current?.returnToTitle()}
        />
      )}

      {hud?.activeGateIntro && (
        <TowerGateIntro
          mode={hud.gateSceneMode}
          onBellToll={(pitch) => controllerRef.current?.audio.playSacredBell(pitch, 0.8)}
          onFootstep={() => controllerRef.current?.audio.playFootstep(0.2)}
          onComplete={() => controllerRef.current?.finishTowerGateIntro()}
        />
      )}

      {hud?.activeBossIntro && (
        <TowerBossIntro
          mode="intro"
          onBellToll={(pitch) => controllerRef.current?.audio.playSacredBell(pitch, 0.9)}
          onHammerSlam={() => controllerRef.current?.audio.playHammerClang(1.0)}
          onFootstep={() => controllerRef.current?.audio.playFootstep(0.2)}
          onComplete={() => controllerRef.current?.finishTowerBossIntro()}
          onInfantCry={() => controllerRef.current?.audio.playInfantCry()}
        />
      )}

      {hud?.activeBossOutro && (
        <TowerBossIntro
          mode="outro"
          onBellToll={(pitch) => controllerRef.current?.audio.playSacredBell(pitch, 0.72)}
          onHammerSlam={() => controllerRef.current?.audio.playHammerClang(0.8)}
          onSlashImpact={() => controllerRef.current?.audio.playHit(true)}
          onFootstep={() => controllerRef.current?.audio.playFootstep(0.22)}
          onComplete={() => controllerRef.current?.finishTowerBossOutro()}
          onInfantCry={() => controllerRef.current?.audio.playInfantCry()}
        />
      )}

      {hud?.activeDomeScene && (
        <TowerDomeSceneOverlay
          mode={hud.domeSceneMode}
          onSpeakLine={() => controllerRef.current?.audio.playNpcVoice('towerMadman', 'normal')}
          onSilenceCut={(sec) => controllerRef.current?.audio.triggerSilenceCut(sec)}
          onEyeLock={() => controllerRef.current?.audio.playWatchfulGaze(0.95)}
          onFatalStrike={() => controllerRef.current?.onDomeFatalStrike()}
          onExecutionComplete={() => controllerRef.current?.finishDomeExecution()}
          onClose={() => controllerRef.current?.closeDomeScene()}
        />
      )}

      {hud?.activeMistFleaIntro && (
        <MistFleaIntro3D
          onMistHiss={() => controllerRef.current?.audio.playPoisonMistSfx()}
          onSaberDraw={() => controllerRef.current?.audio.playSaberSlashSfx(true, true)}
          onComplete={() => controllerRef.current?.finishMistFleaIntro()}
        />
      )}

      {hud?.activeMoonChoirIntro && (
        <MoonChoirIntro3D
          onFootstep={() => controllerRef.current?.audio.playFootstep(0.22)}
          onRingIgnite={(idx) => controllerRef.current?.audio.playSilverChordSfx(0.86 + idx * 0.14)}
          onChoirPulse={() => controllerRef.current?.audio.playLullabyMotif(3)}
          onComplete={() => controllerRef.current?.finishMoonChoirIntro()}
        />
      )}

      {hud?.phase === 'gameover' && (
        <GameOverModal
          hud={hud}
          onRetry={() => controllerRef.current?.retryFromCheckpoint()}
          onNewGame={() => controllerRef.current?.startNewGame()}
          onEnterActTwo={() => controllerRef.current?.enterActTwo()}
          onTitle={() => controllerRef.current?.returnToTitle()}
        />
      )}
    </main>
    </MotionConfig>
  );
}
