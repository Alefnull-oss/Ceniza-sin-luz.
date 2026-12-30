import { useEffect, useRef, useState } from 'react';
import { type TowerDomeMode, TowerDomeScene } from '../game/tower/TowerDomeScene';

const DOME_LINES = [
  '…¿Lo escuchaste también? Cuando cayó el caballero… lloró como un recién nacido.',
  'No te acerques a la baranda… mira hacia allá lejos, entre la niebla. ¿Ves esas raíces blancas creciendo hacia el cielo?',
  'Las estrellas me hablaron. ¡Sí! ¡Dejaron de parpadear y me susurraron al oído!',
  'La voz pide que toque la melodía. ¡La voz pide que toque la melodía!',
  'Dime… si las campanas vuelven a sonar todas a la vez… ¿nos mirará al fin?',
];

interface TowerDomeSceneOverlayProps {
  mode?: TowerDomeMode;
  onSpeakLine: () => void;
  onClose: () => void;
  onSilenceCut?: (durationSec: number) => void;
  onEyeLock?: () => void;
  onFatalStrike?: () => void;
  onExecutionComplete?: () => void;
}

export function TowerDomeSceneOverlay({
  mode = 'dialogue',
  onSpeakLine,
  onClose,
  onSilenceCut,
  onEyeLock,
  onFatalStrike,
  onExecutionComplete,
}: TowerDomeSceneOverlayProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<TowerDomeScene | null>(null);
  const [lineIdx, setLineIdx] = useState(0);
  const [execPhase, setExecPhase] = useState<'bell' | 'struck' | 'fade'>('bell');
  const isLast = lineIdx >= DOME_LINES.length - 1;
  const cbRef = useRef({
    onSpeakLine,
    onClose,
    onSilenceCut,
    onEyeLock,
    onFatalStrike,
    onExecutionComplete,
  });
  cbRef.current = {
    onSpeakLine,
    onClose,
    onSilenceCut,
    onEyeLock,
    onFatalStrike,
    onExecutionComplete,
  };

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    let fadeTimer: number | null = null;
    const scene = new TowerDomeScene(el, {
      mode,
      onFatalStrike: () => {
        setExecPhase('struck');
        cbRef.current.onFatalStrike?.();
        fadeTimer = window.setTimeout(() => {
          setExecPhase('fade');
        }, 4350);
      },
      onExecutionComplete: () => {
        cbRef.current.onExecutionComplete?.();
      },
    });
    sceneRef.current = scene;
    if (mode === 'dialogue') {
      cbRef.current.onSpeakLine();
    } else {
      cbRef.current.onEyeLock?.();
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && mode === 'dialogue') {
        e.preventDefault();
        cbRef.current.onClose();
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      if (fadeTimer !== null) window.clearTimeout(fadeTimer);
      scene.dispose();
      sceneRef.current = null;
    };
  }, [mode]);

  useEffect(() => {
    if (mode === 'dialogue') {
      sceneRef.current?.setDialogueStage(lineIdx);
    }
  }, [lineIdx, mode]);

  const handleNext = () => {
    if (isLast) {
      cbRef.current.onClose();
      return;
    }
    const nextIdx = lineIdx + 1;
    setLineIdx(nextIdx);
    if (nextIdx === 1) {
      cbRef.current.onEyeLock?.();
    } else if (nextIdx === 2) {
      // Anti-jumpscare vacuum silence right as the false-star eyes lock on him
      cbRef.current.onSilenceCut?.(1.35);
      cbRef.current.onEyeLock?.();
    } else if (nextIdx === 3) {
      // Deeper silence drop as the harsh white spotlight isolates him
      cbRef.current.onSilenceCut?.(1.8);
    }
    cbRef.current.onSpeakLine();
  };

  return (
    <div
      className="fixed inset-0 z-40 overflow-hidden bg-[#05060b]"
      role="dialog"
      aria-label="Cúpula de la Voz Lejana"
    >
      {/* Isolated empty WebGL container — NO backdrop-blur over WebGL */}
      <div ref={mountRef} className="h-full w-full" />

      {mode === 'dialogue' ? (
        <>
          <div className="pointer-events-none fixed inset-x-0 top-5 text-center px-4">
            <p className="font-display text-[11px] tracking-[0.26em] uppercase text-[#a8c7d8]">
              Cúpula de la Voz Lejana
            </p>
          </div>

          {/* Solid dark bottom dialogue bar (no backdrop-blur!) */}
          <div className="fixed inset-x-0 bottom-0 flex justify-center px-4 pb-5">
            <div className="w-full max-w-[740px] border border-[#dce8ff]/35 bg-[#090b12] px-6 py-4 shadow-[0_12px_40px_rgba(0,0,0,0.9)]">
              <div className="flex items-baseline justify-between gap-4">
                <div className="flex flex-wrap items-baseline gap-x-2.5">
                  <h2 className="font-display text-sm sm:text-base font-semibold tracking-[0.14em] text-[#f2f6ff]">
                    El Vigía de la Cúpula
                  </h2>
                  <span className="font-display text-[10px] tracking-[0.18em] uppercase text-[#a8c7d8]">
                    Cantor febril de la Estrella Lejana
                  </span>
                </div>
                <span className="font-mono-tabular text-[10px] text-[#efe7d6]/45">
                  {lineIdx + 1}/{DOME_LINES.length}
                </span>
              </div>

              <div className="my-2.5 h-px w-full bg-[#dce8ff]/16" />

              <p className="font-body text-sm sm:text-base leading-relaxed text-[#f2f6ff]/95 min-h-[3.1rem]">
                {DOME_LINES[lineIdx]}
              </p>

              <div className="mt-3 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="font-display text-[10px] tracking-[0.16em] uppercase text-[#9a968e] hover:text-[#efe7d6] transition-colors"
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="font-display border border-[#dce8ff]/50 bg-[#141a2a] px-5 py-2 text-xs tracking-[0.18em] uppercase text-[#f2f6ff] hover:bg-[#1f2942] transition-colors"
                >
                  {isLast ? 'Volver a la Cúpula' : 'Continuar ▸'}
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="pointer-events-none fixed inset-x-0 bottom-10 flex justify-center px-6">
            {execPhase === 'bell' && (
              <p className="font-body text-sm sm:text-base italic tracking-wide text-[#f4f8ff]/90 bg-[#05060b]/85 border border-[#dce8ff]/20 px-5 py-2.5">
                El Vigía alza su campanilla, intentando tañer la llamada...
              </p>
            )}
          </div>
          <div
            className={`pointer-events-none fixed inset-0 bg-[#030408] transition-opacity duration-700 ${
              execPhase === 'fade' ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </>
      )}
    </div>
  );
}
