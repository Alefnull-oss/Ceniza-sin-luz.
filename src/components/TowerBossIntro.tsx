import { useEffect, useRef, useState } from 'react';
import {
  TowerBossIntroScene,
  type TowerBossCaption,
} from '../game/tower/TowerBossIntroScene';

interface TowerBossIntroProps {
  onBellToll: (pitch: number) => void;
  onHammerSlam: () => void;
  onComplete: () => void;
  onInfantCry?: () => void;
}

export function TowerBossIntro({
  onBellToll,
  onHammerSlam,
  onComplete,
  onInfantCry,
}: TowerBossIntroProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<TowerBossIntroScene | null>(null);
  const [caption, setCaption] = useState<TowerBossCaption | null>(null);
  const [fadeAlpha, setFadeAlpha] = useState(1);

  const cbRef = useRef({ onBellToll, onHammerSlam, onComplete, onInfantCry });
  cbRef.current = { onBellToll, onHammerSlam, onComplete, onInfantCry };

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let scene: TowerBossIntroScene | null = null;
    try {
      scene = new TowerBossIntroScene(el, {
        onCaptionChange: (c) => setCaption(c),
        onFadeChange: (a) => setFadeAlpha(a),
        onBellToll: (pitch) => cbRef.current.onBellToll(pitch),
        onHammerSlam: () => cbRef.current.onHammerSlam(),
        onComplete: () => cbRef.current.onComplete(),
        onInfantCry: () => cbRef.current.onInfantCry?.(),
      });
    } catch (err) {
      // WebGL unavailable: never trap the player before the boss
      console.warn('[TowerBossIntro] WebGL unavailable, starting the fight directly:', err);
      cbRef.current.onComplete();
      return;
    }
    sceneRef.current = scene;

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        scene.skip();
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-40 overflow-hidden bg-[#05060a]"
      role="dialog"
      aria-label="Presentación del Campanario de la Estrella Lejana"
    >
      {/* Isolated empty WebGL container — zero backdrop-blur over WebGL */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Letterbox cinema bars */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-14 bg-[#030306]" />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-20 bg-[#030306]" />

      {/* Fade curtain */}
      {fadeAlpha > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0 bg-[#030306]"
          style={{ opacity: fadeAlpha }}
        />
      )}

      {/* Boss Title Caption */}
      {caption && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 flex flex-col items-center px-6 text-center">
          {caption.subtitle && (
            <p className="font-display text-xs tracking-[0.26em] uppercase text-[#a8c7d8]">
              {caption.subtitle}
            </p>
          )}
          <h2 className="font-display mt-2 text-2xl sm:text-4xl font-semibold tracking-[0.14em] text-[#f2f6ff]">
            {caption.title}
          </h2>
        </div>
      )}

      <button
        type="button"
        onClick={() => sceneRef.current?.skip()}
        className="font-display fixed top-3 right-5 z-50 border border-[#efe7d6]/40 bg-[#090a10] px-4 py-1.5 text-[11px] tracking-[0.18em] uppercase text-[#efe7d6] hover:bg-[#1b2234] transition-colors"
      >
        Omitir
      </button>
    </div>
  );
}
