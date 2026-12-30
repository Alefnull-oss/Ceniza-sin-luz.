import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { ActiveDialogue, HudSnapshot, LoreTablet } from '../game/types';
import { NaureiCoin } from './ShopModal';

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = Math.floor(totalSeconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function LoreOverlay({ lore, onClose }: { lore: LoreTablet; onClose: () => void }) {
  const isScroll = lore.kind === 'bambooScroll';
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-30 flex items-center justify-center p-6 bg-[#030306]/82"
      role="dialog"
      aria-modal="true"
      aria-label={lore.title}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className={`w-full max-w-[580px] p-8 sm:p-10 text-center shadow-2xl border ${
          isScroll
            ? 'border-[#d4b686]/45 bg-[#121614]'
            : 'border-[#efe7d6]/30 bg-[#0b0c12]'
        }`}
      >
        <p
          className={`font-display text-xs tracking-[0.22em] uppercase ${
            isScroll ? 'text-[#9ec6a8]' : 'text-[#a8c7d8]'
          }`}
        >
          {lore.subtitle}
        </p>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-[0.12em] text-[#efe7d6] mt-2">
          {lore.title}
        </h2>
        <div
          className={`mx-auto my-5 h-px w-24 ${
            isScroll ? 'bg-[#d4a25e]/70' : 'bg-[#b92635]/65'
          }`}
        />
        <div
          className={`space-y-3 font-body text-base sm:text-lg leading-relaxed italic ${
            isScroll ? 'text-[#efe6d0]/95 whitespace-pre-line' : 'text-[#efe7d6]/90'
          }`}
        >
          {lore.lines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
        {isScroll && (
          <div className="mx-auto mt-5 h-5 w-5 border border-[#e05b62]/75 bg-[#b92635]/80" aria-hidden="true" />
        )}
        <button
          type="button"
          onClick={onClose}
          className="font-display mt-8 px-8 py-2.5 text-xs tracking-[0.2em] uppercase border border-[#efe7d6]/45 text-[#efe7d6] hover:bg-[#8e1c28] hover:border-[#e05b62] transition-colors duration-150"
        >
          Continuar
        </button>
      </motion.div>
    </motion.div>
  );
}

export function DialogueOverlay({
  dialogue,
  onAdvance,
  onSelectOption,
  onClose,
}: {
  dialogue: ActiveDialogue;
  onAdvance: () => void;
  onSelectOption: (optionId: string) => void;
  onClose: () => void;
}) {
  const lineIndex = Math.min(dialogue.lineIndex ?? 0, Math.max(0, dialogue.lines.length - 1));
  const isLastLine = lineIndex >= dialogue.lines.length - 1;
  const hasOptions = isLastLine && Boolean(dialogue.options && dialogue.options.length > 0);
  const currentLine = dialogue.lines[lineIndex] ?? '';

  const [ready, setReady] = useState(false);
  const openedAtRef = useRef<number>(0);

  // Brief guard against touch bleed-through; longer guard when Starmaker choices appear
  useEffect(() => {
    setReady(false);
    openedAtRef.current = performance.now();
    const delay = hasOptions ? 560 : 320;
    const timer = window.setTimeout(() => {
      setReady(true);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [dialogue.npcId, dialogue.lines, lineIndex, hasOptions]);

  const handleAdvance = () => {
    if (!ready || performance.now() - openedAtRef.current < 280) return;
    onAdvance();
  };

  const handleSelect = (optionId: string) => {
    if (!ready || performance.now() - openedAtRef.current < 520) return;
    onSelectOption(optionId);
  };

  const handleClose = () => {
    if (!ready || performance.now() - openedAtRef.current < 280) return;
    onClose();
  };

  const isPilgrim = dialogue.visual === 'lastPilgrim' || dialogue.visual === 'firstPilgrim';
  const borderClass = dialogue.isHostile
    ? 'border-[#b92635]/65'
    : isPilgrim
      ? 'border-[#a8c7d8]/55'
      : 'border-[#efe7d6]/32';
  const subtitleClass = dialogue.isHostile
    ? 'text-[#e05b62]'
    : isPilgrim
      ? 'text-[#a8c7d8]'
      : 'text-[#d89a56]';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-3 sm:px-6 sm:pb-5"
      role="dialog"
      aria-modal="false"
      aria-label={dialogue.name}
    >
      <div
        onPointerDown={(e) => {
          e.stopPropagation();
        }}
        onClick={(e) => {
          e.stopPropagation();
        }}
        className={`pointer-events-auto w-full max-w-[740px] border ${borderClass} bg-[#090a10]/92 backdrop-blur-sm px-4 py-3.5 sm:px-6 sm:py-4 shadow-[0_10px_36px_rgba(0,0,0,0.85)]`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2 className="font-display text-sm sm:text-base font-semibold tracking-[0.12em] text-[#efe7d6]">
              {dialogue.name}
            </h2>
            <span className={`font-display text-[10px] tracking-[0.18em] uppercase ${subtitleClass}`}>
              {dialogue.title}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {dialogue.lines.length > 1 && (
              <span className="font-mono-tabular text-[10px] text-[#efe7d6]/45">
                {lineIndex + 1}/{dialogue.lines.length}
              </span>
            )}
            {isPilgrim && (
              <span className="font-display text-[9px] tracking-[0.18em] uppercase text-[#a8c7d8]/80 border border-[#a8c7d8]/30 px-2 py-0.5">
                {dialogue.isHostile ? 'Hereje' : dialogue.visual === 'firstPilgrim' ? 'Guía' : 'Vigía'}
              </span>
            )}
          </div>
        </div>

        <div className={`my-2 h-px w-full ${dialogue.isHostile ? 'bg-[#b92635]/40' : 'bg-[#efe7d6]/14'}`} />

        <p
          key={`${dialogue.npcId}-${lineIndex}-${currentLine.slice(0, 12)}`}
          className={`font-body text-sm sm:text-[15px] leading-snug sm:leading-relaxed min-h-[2.6rem] ${
            dialogue.isSilent ? 'italic text-[#c2b8aa]' : 'text-[#efe7d6]/94'
          }`}
        >
          {currentLine}
        </p>

        {hasOptions ? (
          <div
            className={`mt-3 grid grid-cols-1 ${
              dialogue.options!.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
            } gap-2 transition-opacity duration-200 ${
              ready ? 'opacity-100 pointer-events-auto' : 'opacity-45 pointer-events-none'
            }`}
          >
            {dialogue.options!.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={!ready}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleSelect(opt.id);
                }}
                className={`font-display px-3.5 py-2.5 text-xs tracking-[0.14em] uppercase border transition-colors duration-150 touch-manipulation ${
                  opt.tone === 'warning'
                    ? 'border-[#e05b62]/65 text-[#f6d9da] hover:bg-[#8e1c28] hover:border-[#e05b62]'
                    : opt.tone === 'curious'
                      ? 'border-[#a8c7d8]/55 text-[#d7e8f1] hover:bg-[#233344] hover:border-[#a8c7d8]'
                      : 'border-[#efe7d6]/45 text-[#efe7d6] hover:bg-[#202433] hover:border-[#efe7d6]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-2.5 flex items-center justify-between gap-3">
            <span className="font-display text-[10px] tracking-[0.14em] uppercase text-[#efe7d6]/38 hidden sm:inline">
              {isLastLine ? 'Esc / E para cerrar' : 'E / Espacio para seguir'}
            </span>
            <button
              type="button"
              disabled={!ready}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (isLastLine) handleClose();
                else handleAdvance();
              }}
              className={`ml-auto font-display px-5 py-2 text-xs tracking-[0.18em] uppercase border transition-all duration-150 touch-manipulation ${
                isLastLine
                  ? 'border-[#efe7d6]/45 text-[#efe7d6] hover:bg-[#8e1c28] hover:border-[#e05b62]'
                  : 'border-[#d89a56]/60 text-[#f5d5a6] bg-[#1e1710]/70 hover:bg-[#2c2116]'
              } ${ready ? 'opacity-100 pointer-events-auto' : 'opacity-45 pointer-events-none'}`}
            >
              {isLastLine ? 'Cerrar' : 'Continuar ▸'}
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export function DiscoveryOverlay({
  discovery,
  onClose,
}: {
  discovery: NonNullable<HudSnapshot['activeDiscovery']>;
  onClose: () => void;
}) {
  const isHarkenbell = discovery.kind === 'harkenbell';
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-30 flex items-center justify-center p-6 bg-[#030306]/82"
      role="dialog"
      aria-modal="true"
      aria-label={discovery.title}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className={`w-full max-w-[500px] border ${
          isHarkenbell ? 'border-[#dce8ff]/55' : 'border-[#d89a56]/48'
        } bg-[#0c0d14] p-8 sm:p-10 text-center shadow-2xl`}
      >
        <p
          className={`font-display text-xs tracking-[0.22em] uppercase ${
            isHarkenbell ? 'text-[#a8c7d8]' : 'text-[#d89a56]'
          }`}
        >
          {discovery.subtitle}
        </p>
        <h2 className="font-display text-2xl font-semibold tracking-[0.1em] text-[#efe7d6] mt-2">
          {discovery.title}
        </h2>
        <div
          className={`mx-auto my-4 h-px w-20 ${
            isHarkenbell ? 'bg-[#dce8ff]/50' : 'bg-[#b92635]/65'
          }`}
        />
        <p
          className={`font-body text-sm sm:text-base leading-relaxed whitespace-pre-line ${
            isHarkenbell ? 'italic text-[#f2f6ff]/92' : 'text-[#efe7d6]/85'
          }`}
        >
          {discovery.description}
        </p>
        <button
          type="button"
          onClick={onClose}
          className={`font-display mt-7 px-8 py-2.5 text-xs tracking-[0.2em] uppercase font-semibold transition-colors duration-150 ${
            isHarkenbell
              ? 'bg-[#1a2438] text-[#f2f6ff] border border-[#dce8ff]/60 hover:bg-[#263654]'
              : 'bg-[#8e1c28] text-[#f6efe2] border border-[#e05b62]/65 hover:bg-[#a92230]'
          }`}
        >
          Aceptar
        </button>
      </motion.div>
    </motion.div>
  );
}

export function PauseModal({
  hud,
  onResume,
  onRestart,
  onTitle,
}: {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-30 flex items-center justify-center p-6 bg-[#030306]/82"
      role="dialog"
      aria-modal="true"
      aria-label="Pausa"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[440px] border border-[#efe7d6]/30 bg-[#0b0c12] p-8 text-center shadow-2xl"
      >
        <h2 className="font-display text-2xl font-semibold tracking-[0.2em] uppercase text-[#efe7d6]">
          Pausa
        </h2>
        <p className="font-body text-xs text-[#9a968e] mt-1">{hud.roomName}</p>

        <div className="my-6 grid grid-cols-4 gap-3 border-y border-[#efe7d6]/15 py-4">
          <div>
            <div className="font-mono-tabular text-lg text-[#efe7d6]">{formatTime(hud.elapsedSeconds)}</div>
            <div className="font-display text-[10px] tracking-[0.14em] uppercase text-[#9a968e]">Tiempo</div>
          </div>
          <div>
            <div className="font-mono-tabular text-lg text-[#efe7d6]">{hud.relicsFound}/{hud.totalRelics}</div>
            <div className="font-display text-[10px] tracking-[0.14em] uppercase text-[#9a968e]">Reliquias</div>
          </div>
          <div>
            <div className="font-mono-tabular text-lg text-[#efe7d6]">{hud.visitedRooms.length}/{hud.totalRooms}</div>
            <div className="font-display text-[10px] tracking-[0.14em] uppercase text-[#9a968e]">Cámaras</div>
          </div>
          <div>
            <div className="flex items-center gap-1.5 font-mono-tabular text-lg text-[#f2c272]">
              <NaureiCoin className="h-4 w-4" />
              {hud.naureis}
            </div>
            <div className="font-display text-[10px] tracking-[0.14em] uppercase text-[#9a968e]">Naureis</div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={onResume}
            className="font-display w-full py-3 text-xs font-semibold tracking-[0.2em] uppercase bg-[#8e1c28] text-[#f6efe2] border border-[#e05b62]/65 hover:bg-[#a92230]"
          >
            Reanudar
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="font-display w-full py-3 text-xs tracking-[0.2em] uppercase border border-[#efe7d6]/35 text-[#efe7d6] hover:bg-[#efe7d6]/10"
          >
            Reiniciar
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="font-display w-full py-2.5 text-xs tracking-[0.18em] uppercase text-[#9a968e] hover:text-[#efe7d6]"
          >
            Pantalla de título
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function GameOverModal({
  hud,
  onRetry,
  onNewGame,
  onEnterActTwo,
  onTitle,
}: {
  hud: HudSnapshot;
  onRetry: () => void;
  onNewGame: () => void;
  onEnterActTwo?: () => void;
  onTitle: () => void;
}) {
  const isVictory = hud.endReason === 'victory';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22 }}
      className="fixed inset-0 z-30 flex items-center justify-center p-6 bg-[#030306]/86"
      role="dialog"
      aria-modal="true"
      aria-label={isVictory ? 'Fin del primer acto' : 'Capucha caída'}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[490px] border border-[#efe7d6]/35 bg-[#0b0c12] p-8 sm:p-10 text-center shadow-2xl"
      >
        <p className="font-display text-xs tracking-[0.24em] uppercase text-[#a8c7d8]">
          {isVictory ? 'Acto I Completado' : 'Derrota'}
        </p>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-[0.14em] text-[#efe7d6] mt-2">
          {isVictory ? 'El Velo Se Rasga' : 'Ceniza Sobre El Manto'}
        </h2>
        <p className="font-body italic text-sm text-[#efe7d6]/75 mt-3">
          {isVictory
            ? 'Las falsas estrellas parpadean en silencio. Por primera vez, la sal negra recuerda la luz.'
            : hud.deathMessage}
        </p>

        <div className="my-6 grid grid-cols-3 gap-3 border-y border-[#efe7d6]/15 py-4">
          <div>
            <div className="font-mono-tabular text-lg text-[#efe7d6]">{formatTime(hud.elapsedSeconds)}</div>
            <div className="font-display text-[10px] tracking-[0.14em] uppercase text-[#9a968e]">Tiempo</div>
          </div>
          <div>
            <div className="font-mono-tabular text-lg text-[#efe7d6]">{hud.relicsFound}/{hud.totalRelics}</div>
            <div className="font-display text-[10px] tracking-[0.14em] uppercase text-[#9a968e]">Reliquias</div>
          </div>
          <div>
            <div className="font-mono-tabular text-lg text-[#efe7d6]">
              {isVictory ? hud.damageTaken : `${hud.visitedRooms.length}/${hud.totalRooms}`}
            </div>
            <div className="font-display text-[10px] tracking-[0.14em] uppercase text-[#9a968e]">
              {isVictory ? 'Daño' : 'Cámaras'}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {isVictory && onEnterActTwo && (
            <button
              type="button"
              onClick={onEnterActTwo}
              className="font-display w-full py-3.5 text-xs font-semibold tracking-[0.2em] uppercase bg-[#1a2234] text-[#f2f6ff] border border-[#b8cff0]/65 hover:bg-[#25324d] transition-colors"
            >
              Ascender a la Atalaya (Acto 1.5)
            </button>
          )}
          <button
            type="button"
            data-start="true"
            onClick={isVictory ? onNewGame : onRetry}
            className="font-display w-full py-3.5 text-xs font-semibold tracking-[0.2em] uppercase bg-[#8e1c28] text-[#f6efe2] border border-[#e05b62]/65 hover:bg-[#a92230]"
          >
            {isVictory ? 'Jugar de nuevo' : 'Reintentar'}
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="font-display w-full py-2.5 text-xs tracking-[0.18em] uppercase text-[#9a968e] hover:text-[#efe7d6]"
          >
            Pantalla de título
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
