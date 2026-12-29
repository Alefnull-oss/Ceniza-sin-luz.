import { motion } from 'framer-motion';
import { Flame, X } from 'lucide-react';
import type { HudSnapshot, PickupItem } from '../game/types';
import { WORLD_ROOMS } from '../game/world';

interface RelicsModalProps {
  hud: HudSnapshot;
  onClose: () => void;
}

interface RelicEntry {
  item: PickupItem;
  roomName: string;
}

const ALL_RELICS: RelicEntry[] = Object.values(WORLD_ROOMS).flatMap((room) =>
  room.pickups
    .filter((p) => p.kind === 'relic')
    .map((item) => ({ item, roomName: room.name }))
);

function RelicEmblem({ found, index }: { found: boolean; index: number }) {
  if (!found) {
    return (
      <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0 opacity-40" aria-hidden="true">
        <polygon
          points="20,4 34,20 20,36 6,20"
          fill="#0d0e15"
          stroke="#5c5652"
          strokeWidth="1.5"
          strokeDasharray="3 3"
        />
        <circle cx="20" cy="20" r="3" fill="#46423f" />
      </svg>
    );
  }

  // Distinct hand-crafted geometric brass/crimson emblem per relic slot
  const palettes = [
    { rim: '#e0a960', core: '#cf3848', accent: '#f6e7c8' },
    { rim: '#c7a474', core: '#9e2636', accent: '#a8c7d8' },
    { rim: '#d98f58', core: '#b63138', accent: '#f5dec0' },
    { rim: '#e0b878', core: '#c2293a', accent: '#efe7d6' },
  ];
  const pal = palettes[index % palettes.length];

  return (
    <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0 drop-shadow-[0_2px_8px_rgba(204,72,72,0.28)]" aria-hidden="true">
      <polygon
        points="20,3 35,20 20,37 5,20"
        fill="#141016"
        stroke={pal.rim}
        strokeWidth="1.8"
      />
      <polygon
        points="20,9 29,20 20,31 11,20"
        fill={pal.core}
        stroke="#09070a"
        strokeWidth="1.2"
      />
      <circle cx="20" cy="20" r="3.4" fill={pal.accent} />
      <path d="M20 3 L20 9 M20 31 L20 37 M5 20 L11 20 M29 20 L35 20" stroke={pal.rim} strokeWidth="1.2" opacity="0.7" />
    </svg>
  );
}

export function RelicsModal({ hud, onClose }: RelicsModalProps) {
  const collectedSet = new Set(hud.collectedPickups);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4 backdrop-blur-[3px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Inventario de Reliquias"
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[680px] border border-[#b9935a]/45 bg-[#090a10]/96 p-6 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.92)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#efe7d6]/14 pb-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-[0.14em] text-[#efe7d6] uppercase">
              Reliquias de Sal
            </h2>
            <p className="mt-1 font-body italic text-sm text-[#c8bca6]/80">
              Restos hallados entre las dunas y las ruinas exteriores.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar inventario (I / Esc)"
            className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#efe7d6]/25 text-[#efe7d6]/80 hover:border-[#b92635]/80 hover:text-[#efe7d6] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Clean unboxed summary metadata */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs font-display tracking-[0.12em] text-[#efe7d6]/78 border-b border-[#efe7d6]/10">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-mono-tabular">
              Disponibles: <strong className="text-[#e0a960] font-semibold">{hud.availableRelics}</strong>
            </span>
            <span className="font-mono-tabular text-[#efe7d6]/55">
              Encontradas: {hud.relicsFound}/{hud.totalRelics}
            </span>
            {hud.relicsSpent > 0 && (
              <span className="font-mono-tabular text-[#d97c62]">
                Entregadas: {hud.relicsSpent}
              </span>
            )}
          </div>
          {hud.explorerRecruited && (
            <div className="flex items-center gap-1.5 text-[#f2b368]">
              <Flame className="h-3.5 w-3.5" />
              <span>El Explorador te acompaña</span>
            </div>
          )}
        </div>

        {/* Relic Grid */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {ALL_RELICS.map((entry, idx) => {
            const found = collectedSet.has(entry.item.id);
            return (
              <div
                key={entry.item.id}
                className={`flex items-start gap-3.5 p-3.5 border transition-colors ${
                  found
                    ? 'border-[#b9935a]/40 bg-[#121018]/90'
                    : 'border-[#efe7d6]/10 bg-[#0b0c12]/60'
                }`}
              >
                <RelicEmblem found={found} index={idx} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className={`font-display text-sm tracking-[0.08em] truncate ${found ? 'text-[#efe7d6]' : 'text-[#efe7d6]/40'}`}>
                      {found ? entry.item.name : 'Reliquia no hallada'}
                    </h3>
                  </div>
                  <p className="mt-0.5 text-[11px] font-display tracking-[0.08em] text-[#a8c7d8]/75">
                    {found ? entry.roomName : 'Zona exterior'}
                  </p>
                  <p className="mt-1.5 font-body text-xs leading-relaxed text-[#efe7d6]/68">
                    {found
                      ? entry.item.description
                      : 'Explora los salientes altos y ruinas de las afueras.'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 pt-3 border-t border-[#efe7d6]/10 flex items-center justify-between text-[11px] font-display tracking-[0.1em] text-[#efe7d6]/55">
          <span>
            {hud.explorerRecruited
              ? 'Su lámpara quema a la plaga en combate.'
              : 'Puedes ofrecer 1 reliquia al Explorador en el Puente de Costillas.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="whitespace-nowrap shrink-0 px-3.5 py-1.5 border border-[#efe7d6]/25 text-[#efe7d6]/85 hover:border-[#b9935a]/75 hover:text-[#efe7d6] transition-colors"
          >
            Cerrar
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
