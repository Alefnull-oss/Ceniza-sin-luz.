import { AnimatePresence, motion } from 'framer-motion';
import { Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { IntroScoreEngine } from '../game/intro/introMusic';
import { IntroScene, type IntroCaptionState } from '../game/intro/IntroScene';

interface IntroCinematicProps {
  muted: boolean;
  onToggleMute: () => void;
  onFootstep: () => void;
  onWindGust: (peak?: number) => void;
  onComplete: () => void;
}

export function IntroCinematic({
  muted,
  onToggleMute,
  onFootstep,
  onWindGust,
  onComplete,
}: IntroCinematicProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<IntroScene | null>(null);
  const scoreRef = useRef<IntroScoreEngine | null>(null);
  const fadeRef = useRef<HTMLDivElement | null>(null);
  const canSkipAtRef = useRef<number>(0);

  const callbacksRef = useRef({ onFootstep, onWindGust, onComplete });
  callbacksRef.current = { onFootstep, onWindGust, onComplete };

  const [caption, setCaption] = useState<IntroCaptionState | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    scoreRef.current?.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    // Brief guard so pressing Enter/Space to start doesn't instantly skip the opening shot
    canSkipAtRef.current = performance.now() + 650;

    // Launch exclusive intro-only cinematic music score
    const score = new IntroScoreEngine(muted);
    scoreRef.current = score;
    score.start();

    try {
      const scene = new IntroScene(mount, {
        onCaptionChange: (next) => setCaption(next),
        onFadeChange: (alpha) => {
          if (fadeRef.current) {
            fadeRef.current.style.opacity = String(Math.max(0, Math.min(1, alpha)));
          }
        },
        onFootstep: () => callbacksRef.current.onFootstep(),
        onWindGust: (peak) => callbacksRef.current.onWindGust(peak),
        onComplete: () => {
          scoreRef.current?.stop(1.1);
          callbacksRef.current.onComplete();
        },
      });
      sceneRef.current = scene;
    } catch (err) {
      console.warn('[IntroCinematic] WebGL unavailable, proceeding to game:', err);
      setWebglFailed(true);
      const t = window.setTimeout(() => {
        scoreRef.current?.stop(0.6);
        callbacksRef.current.onComplete();
      }, 1600);
      return () => {
        window.clearTimeout(t);
        scoreRef.current?.stop(0.35);
      };
    }

    const handleKey = (e: KeyboardEvent) => {
      if (performance.now() < canSkipAtRef.current) return;
      if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        scoreRef.current?.stop(0.35);
        sceneRef.current?.skip();
      }
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      window.removeEventListener('keydown', handleKey);
      scoreRef.current?.stop(0.35);
      scoreRef.current = null;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  const handleSkip = () => {
    scoreRef.current?.stop(0.35);
    if (sceneRef.current) {
      sceneRef.current.skip();
    } else {
      callbacksRef.current.onComplete();
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 overflow-hidden bg-[#050508]"
      data-testid="intro-cinematic"
    >
      {/* Dedicated empty mount node for the Three.js WebGL canvas */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Fallback atmospheric text if WebGL fails */}
      {webglFailed && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center px-8 text-center">
          <p className="font-display text-2xl tracking-[0.22em] text-[#efe7d6]">
            Aldea de la Ceniza
          </p>
        </div>
      )}

      {/* Subtle cinematic vignette for contrast (zero backdrop-filter over WebGL) */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(0,0,0,0) 48%, rgba(4,4,8,0.68) 100%)',
        }}
      />

      {/* Widescreen cinematic letterbox bars */}
      <motion.div
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: 'top' }}
        className="pointer-events-none fixed inset-x-0 top-0 h-[10vh] max-h-[86px] bg-[#040407]"
      />
      <motion.div
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: 'bottom' }}
        className="pointer-events-none fixed inset-x-0 bottom-0 h-[11vh] max-h-[96px] bg-[#040407]"
      />

      {/* Top-right mute button aligned inside upper letterbox band */}
      <div className="fixed right-6 top-0 z-50 flex h-[10vh] max-h-[86px] items-center">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
          className="flex h-9 w-9 items-center justify-center rounded border border-[#efe7d6]/25 bg-[#08090f]/85 text-[#efe7d6]/85 transition-colors duration-150 hover:border-[#b92635]/80 hover:text-[#efe7d6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#efe7d6]"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      {/* Poetic subtitles & Aldea de la Ceniza reveal inside lower band */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[13vh] z-40 flex flex-col items-center px-6 text-center">
        <AnimatePresence mode="wait">
          {caption && (
            <motion.div
              key={caption.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-2xl"
            >
              {caption.isTitle ? (
                <>
                  <h2
                    className="font-display text-2xl sm:text-4xl font-semibold tracking-[0.22em] text-[#f4ede0] hud-text-shadow"
                    style={{ textWrap: 'balance' }}
                  >
                    {caption.text}
                  </h2>
                  <div className="mx-auto my-2.5 flex items-center justify-center gap-3">
                    <span className="h-px w-14 bg-[#efe7d6]/40" />
                    <span className="h-2 w-2 rotate-45 bg-[#b92635]" />
                    <span className="h-px w-14 bg-[#efe7d6]/40" />
                  </div>
                  {caption.subtitle && (
                    <p className="font-body text-sm sm:text-base italic tracking-[0.06em] text-[#d8c4b0]/90 hud-text-shadow">
                      {caption.subtitle}
                    </p>
                  )}
                </>
              ) : (
                <p className="font-body text-base sm:text-lg italic tracking-[0.04em] text-[#efe7d6]/92 hud-text-shadow">
                  {caption.text}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Smooth black fade overlay controlled directly by GSAP timeline */}
      <div
        ref={fadeRef}
        className="pointer-events-none fixed inset-0 z-40 bg-[#050508]"
        style={{ opacity: 1 }}
      />

      {/* Quiet bottom-right Skip control sitting inside lower letterbox */}
      <div className="fixed bottom-0 right-6 z-50 flex h-[11vh] max-h-[96px] items-center">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            handleSkip();
          }}
          className="font-display whitespace-nowrap shrink-0 px-4 py-2 text-xs tracking-[0.22em] uppercase text-[#efe7d6]/78 transition-colors duration-150 hover:text-[#efe7d6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#efe7d6]"
        >
          Omitir
        </button>
      </div>
    </div>
  );
}
