import { useEffect, useRef, useState } from 'react';
import {
  MoonChoirIntroScene,
  type MoonChoirCaption,
} from '../game/lunar/MoonChoirIntroScene';

interface MoonChoirIntro3DProps {
  onFootstep: () => void;
  onRingIgnite: (index: number) => void;
  onChoirPulse: () => void;
  onComplete: () => void;
}

export function MoonChoirIntro3D({
  onFootstep,
  onRingIgnite,
  onChoirPulse,
  onComplete,
}: MoonChoirIntro3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<MoonChoirIntroScene | null>(null);
  const [caption, setCaption] = useState<MoonChoirCaption | null>(null);
  const [fadeAlpha, setFadeAlpha] = useState(1);

  const cbRef = useRef({ onFootstep, onRingIgnite, onChoirPulse, onComplete });
  cbRef.current = { onFootstep, onRingIgnite, onChoirPulse, onComplete };

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let scene: MoonChoirIntroScene | null = null;
    try {
      scene = new MoonChoirIntroScene(el, {
        onCaptionChange: (c) => setCaption(c),
        onFadeChange: (a) => setFadeAlpha(a),
        onFootstep: () => cbRef.current.onFootstep(),
        onRingIgnite: (i) => cbRef.current.onRingIgnite(i),
        onChoirPulse: () => cbRef.current.onChoirPulse(),
        onComplete: () => cbRef.current.onComplete(),
      });
    } catch (err) {
      console.warn('[MoonChoirIntro3D] WebGL unavailable, continuing directly:', err);
      cbRef.current.onComplete();
      return;
    }
    sceneRef.current = scene;

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        scene?.skip();
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      scene?.dispose();
      sceneRef.current = null;
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-40 overflow-hidden bg-[#050811]"
      role="dialog"
      aria-label="Aparición de El Coro de Plata"
    >
      {/* Isolated empty WebGL container — zero backdrop-blur over WebGL */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Cinema letterbox bars */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-14 bg-[#03050b]" />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-20 bg-[#03050b]" />

      {/* Fade curtain */}
      {fadeAlpha > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0 bg-[#03050b]"
          style={{ opacity: fadeAlpha }}
        />
      )}

      {caption && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 flex flex-col items-center px-6 text-center">
          {caption.subtitle && (
            <p className="font-display text-xs tracking-[0.26em] uppercase text-[#8ce4ff]">
              {caption.subtitle}
            </p>
          )}
          <h2 className="font-display mt-2 text-2xl sm:text-4xl font-semibold tracking-[0.14em] text-[#f2f7ff]">
            {caption.title}
          </h2>
          {caption.line && (
            <p className="font-body mt-4 max-w-3xl text-base sm:text-lg italic leading-relaxed text-[#cfe3f5]">
              {caption.line}
            </p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => sceneRef.current?.skip()}
        className="font-display fixed top-3 right-5 z-50 border border-[#8ce4ff]/45 bg-[#081222] px-4 py-1.5 text-[11px] tracking-[0.18em] uppercase text-[#e6f5ff] hover:bg-[#102542] transition-colors"
      >
        Omitir
      </button>
    </div>
  );
}
