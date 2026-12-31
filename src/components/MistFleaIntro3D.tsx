import { useEffect, useRef, useState } from 'react';
import {
  MistFleaIntroScene,
  type MistFleaCaption,
} from '../game/mist/MistFleaIntroScene';

interface MistFleaIntro3DProps {
  onMistHiss: () => void;
  onSaberDraw: () => void;
  onComplete: () => void;
}

export function MistFleaIntro3D({
  onMistHiss,
  onSaberDraw,
  onComplete,
}: MistFleaIntro3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<MistFleaIntroScene | null>(null);
  const [caption, setCaption] = useState<MistFleaCaption | null>(null);
  const [fadeAlpha, setFadeAlpha] = useState(1);

  const cbRef = useRef({ onMistHiss, onSaberDraw, onComplete });
  cbRef.current = { onMistHiss, onSaberDraw, onComplete };

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let scene: MistFleaIntroScene | null = null;
    try {
      scene = new MistFleaIntroScene(el, {
        onCaptionChange: (c) => setCaption(c),
        onFadeChange: (a) => setFadeAlpha(a),
        onMistHiss: () => cbRef.current.onMistHiss(),
        onSaberDraw: () => cbRef.current.onSaberDraw(),
        onComplete: () => cbRef.current.onComplete(),
      });
    } catch (err) {
      console.warn('[MistFleaIntro3D] WebGL unavailable, continuing directly:', err);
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
      className="fixed inset-0 z-40 overflow-hidden bg-[#040b08]"
      role="dialog"
      aria-label="Aparición del Espíritu de 毒雾子母刀"
    >
      {/* Isolated empty WebGL container — zero backdrop-blur over WebGL */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Cinema letterbox bars */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-14 bg-[#020604]" />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-20 bg-[#020604]" />

      {/* Fade curtain */}
      {fadeAlpha > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0 bg-[#020604]"
          style={{ opacity: fadeAlpha }}
        />
      )}

      {caption && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 flex flex-col items-center px-6 text-center">
          {caption.subtitle && (
            <p className="font-display text-xs tracking-[0.26em] uppercase text-[#76e8aa]">
              {caption.subtitle}
            </p>
          )}
          <h2 className="font-display mt-2 text-2xl sm:text-4xl font-semibold tracking-[0.14em] text-[#effff6]">
            {caption.title}
          </h2>
          {caption.line && (
            <p className="font-body mt-4 max-w-3xl text-base sm:text-lg italic leading-relaxed text-[#cfe9d8]">
              {caption.line}
            </p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => sceneRef.current?.skip()}
        className="font-display fixed top-3 right-5 z-50 border border-[#76e8aa]/45 bg-[#07140e] px-4 py-1.5 text-[11px] tracking-[0.18em] uppercase text-[#d8ffea] hover:bg-[#102e20] transition-colors"
      >
        Omitir
      </button>
    </div>
  );
}
