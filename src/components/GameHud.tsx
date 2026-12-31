import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Backpack, Gamepad2, Map, Pause, Volume2, VolumeX } from 'lucide-react';
import { TouchControls, type TouchAction } from './TouchControls';
import type { HudSnapshot } from '../game/types';
import { NaureiCoin } from './ShopModal';

interface GameHudProps {
  hud: HudSnapshot;
  onToggleMap: () => void;
  onToggleInventory: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onTouch: (action: TouchAction, pressed: boolean) => void;
  onAnalogMove: (x: number) => void;
}

/** Crimson-lined hood vitality wax seal / porcelain vessel mask socket */
function MaskSocket({ state, className = 'h-7 w-6' }: { state: 'full' | 'empty'; className?: string }) {
  return (
    <svg viewBox="0 0 28 32" className={`${className} drop-shadow-[0_2px_6px_rgba(0,0,0,0.92)]`} aria-hidden="true">
      {state === 'full' ? (
        <>
          <path
            d="M14 2 C21 3 25 9 25 17 C25 24 20 30 14 30 C8 30 3 24 3 17 C3 9 7 3 14 2 Z"
            fill="#a5202e"
            stroke="#08090e"
            strokeWidth="1.8"
          />
          <path
            d="M14 6 C18.5 7 20.5 11.5 20.5 17 C20.5 22 17.8 25.5 14 25.5 C10.2 25.5 7.5 22 7.5 17 C7.5 11.5 9.5 7 14 6 Z"
            fill="#0d090e"
          />
          <ellipse cx="10.8" cy="16.2" rx="1.9" ry="1.4" fill="#f7efdd" />
          <ellipse cx="17.2" cy="16.2" rx="1.9" ry="1.4" fill="#f7efdd" />
          <path d="M8 6 Q14 2.5 20 6" fill="none" stroke="#ee8a8e" strokeWidth="1" opacity="0.7" />
        </>
      ) : (
        <path
          d="M14 2 C21 3 25 9 25 17 C25 24 20 30 14 30 C8 30 3 24 3 17 C3 9 7 3 14 2 Z"
          fill="#0a0b10"
          fillOpacity="0.68"
          stroke="#645862"
          strokeWidth="1.5"
        />
      )}
    </svg>
  );
}

export function GameHud({
  hud,
  onToggleMap,
  onToggleInventory,
  onToggleMute,
  onPause,
  onTouch,
  onAnalogMove,
}: GameHudProps) {
  const lucidezPct = Math.max(0, Math.min(100, (hud.lucidez / hud.maxLucidez) * 100));
  // Long vitality rows compact themselves instead of pushing the utility buttons off-screen
  const maskClass = hud.maxHp > 8 ? 'h-5 w-[17px]' : 'h-7 w-6';
  const bossPct = hud.bossHud.maxHp > 0 ? Math.max(0, Math.min(100, (hud.bossHud.hp / hud.bossHud.maxHp) * 100)) : 0;
  const bossGhostPct = hud.bossHud.maxHp > 0 ? Math.max(0, Math.min(100, (hud.bossHud.displayHp / hud.bossHud.maxHp) * 100)) : 0;

  const [showTouch, setShowTouch] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      window.innerWidth < 1024
    );
  });

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const onResize = () => {
      if (mq.matches || window.innerWidth < 1024) setShowTouch(true);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 sm:p-6">
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left Cluster: Lucidez Vessel + Crimson Hood Vitality Seals */}
        <div className="flex items-center gap-3.5">
          <div className="relative h-14 w-14 shrink-0" aria-label={`Lucidez ${hud.lucidez} de ${hud.maxLucidez}`}>
            <svg viewBox="0 0 60 60" className="h-full w-full drop-shadow-[0_2px_10px_rgba(0,0,0,0.94)]">
              <defs>
                <clipPath id="lucidez-clip">
                  <circle cx="30" cy="30" r="22" />
                </clipPath>
              </defs>
              <circle cx="30" cy="30" r="24.5" fill="#08090e" stroke="#b09d88" strokeWidth="1.8" />
              <g clipPath="url(#lucidez-clip)">
                <rect
                  x="6"
                  y={52 - (lucidezPct / 100) * 44}
                  width="48"
                  height="48"
                  fill={hud.healingProgress > 0 ? '#efe7d6' : '#a8c7d8'}
                />
                <rect
                  x="6"
                  y={52 - (lucidezPct / 100) * 44}
                  width="48"
                  height="3"
                  fill="#efe7d6"
                  opacity="0.88"
                />
              </g>
              <circle cx="30" cy="30" r="24.5" fill="none" stroke="#b92635" strokeOpacity="0.45" strokeWidth="1" />
              <path d="M20 20 Q25 14 34 15" fill="none" stroke="#efe7d6" strokeWidth="1.8" strokeOpacity="0.58" />
            </svg>
            <span
              className="font-mono-tabular absolute inset-0 flex items-center justify-center text-xs font-semibold hud-text-shadow"
              style={{ color: lucidezPct > 45 ? '#07080d' : '#efe7d6' }}
            >
              {hud.lucidez}
            </span>
          </div>

          <div className="flex min-w-0 max-w-[42vw] flex-col gap-1.5 sm:max-w-[46vw]">
            <div
              className="flex flex-wrap items-center gap-x-1 gap-y-0.5"
              aria-label={`Vida ${hud.hp} de ${hud.maxHp}`}
            >
              {Array.from({ length: hud.maxHp }, (_, idx) => (
                <MaskSocket key={idx} state={idx < hud.hp ? 'full' : 'empty'} className={maskClass} />
              ))}
            </div>
            {/* Naureis purse: pulses whenever the balance changes */}
            <motion.div
              key={`naureis-${hud.naureis}`}
              initial={{ scale: 1.3 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="flex w-fit items-center gap-1.5 border border-[#e0a960]/40 bg-[#08090e]/70 px-2 py-0.5"
              aria-label={`Naureis: ${hud.naureis}`}
              data-testid="hud-naureis"
            >
              <NaureiCoin className="h-4 w-4" />
              <span className="font-mono-tabular text-xs font-semibold text-[#f2c272] hud-text-shadow">
                {hud.naureis}
              </span>
              <span className="hidden sm:inline text-[9px] font-display uppercase tracking-[0.18em] text-[#f2c272]/65 sm:inline">
                Naureis
              </span>
            </motion.div>
            {hud.equippedWeapon === 'poisonSabers' && (
              <div
                className="flex w-fit items-center gap-1.5 border border-[#4be38f]/45 bg-[#06120c]/80 px-2 py-0.5"
                aria-label={`Veneno ${hud.poisonCharge} de ${hud.poisonMaxCharge}`}
                data-testid="hud-poison-charge"
              >
                <span className="text-[10px] font-display tracking-[0.12em] text-[#7dffb5] hud-text-shadow">
                  毒雾
                </span>
                {hud.poisonCharge > 0 ? (
                  <div className="flex items-center gap-1">
                    {Array.from({ length: hud.poisonMaxCharge }, (_, i) => (
                      <span
                        key={i}
                        className={`h-2 w-2 rounded-full border ${
                          i < hud.poisonCharge
                            ? 'border-[#9effc8] bg-[#3ef08e]'
                            : 'border-[#2f6948] bg-[#0b1f15]'
                        }`}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="h-1.5 w-16 overflow-hidden bg-[#0c2116] border border-[#2f6948]">
                    <div
                      className="h-full bg-[#3ef08e] transition-all duration-100"
                      style={{ width: `${Math.round(hud.poisonRechargePct * 100)}%` }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Top-Right Compact Utility Controls */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setShowTouch((v) => !v);
            }}
            aria-label={showTouch ? 'Ocultar controles táctiles' : 'Mostrar controles táctiles'}
            className={`flex h-10 w-10 items-center justify-center border transition-colors duration-150 ${
              showTouch
                ? 'border-[#e05b62]/80 bg-[#5e141e]/80 text-[#efe7d6]'
                : 'border-[#efe7d6]/25 bg-[#08090e]/75 text-[#efe7d6]/85 hover:border-[#b92635]/70 hover:text-[#efe7d6]'
            }`}
          >
            <Gamepad2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleInventory();
            }}
            aria-label="Abrir inventario (I)"
            className={`flex h-10 w-10 sm:w-auto sm:px-3 items-center justify-center gap-1.5 border text-xs font-display tracking-[0.12em] transition-colors duration-150 whitespace-nowrap shrink-0 ${
              hud.inventoryOpen || hud.sittingToInventory
                ? 'border-[#e0a960]/85 bg-[#2a1f14]/85 text-[#efe7d6]'
                : 'border-[#efe7d6]/25 bg-[#08090e]/75 text-[#efe7d6]/85 hover:border-[#b9935a]/80 hover:text-[#efe7d6]'
            }`}
          >
            <Backpack className="h-4 w-4 text-[#e0a960]" />
            <span className="hidden sm:inline">Inventario</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMap();
            }}
            aria-label="Abrir mapa (Tab)"
            className="flex h-10 items-center gap-1.5 px-3 border border-[#efe7d6]/25 bg-[#08090e]/75 text-[#efe7d6]/85 text-xs font-display tracking-[0.12em] hover:border-[#b92635]/70 hover:text-[#efe7d6] transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            <Map className="h-4 w-4" />
            <span className="hidden sm:inline">Mapa</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={hud.muted ? 'Activar sonido (M)' : 'Silenciar (M)'}
            className="flex h-10 w-10 items-center justify-center border border-[#efe7d6]/25 bg-[#08090e]/75 text-[#efe7d6]/85 hover:border-[#b92635]/70 hover:text-[#efe7d6] transition-colors duration-150"
          >
            {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pausa (Esc)"
            className="flex h-10 w-10 items-center justify-center border border-[#efe7d6]/25 bg-[#08090e]/75 text-[#efe7d6]/85 hover:border-[#b92635]/70 hover:text-[#efe7d6] transition-colors duration-150"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Transient Zone Arrival Title Card / Act 2 Echo Milestone Banner */}
      {hud.activeEchoBanner ? (
        <div
          key={`echo-${hud.activeEchoBanner.key}`}
          className="animate-zone-banner pointer-events-none flex flex-col items-center text-center self-center -mt-20"
          data-testid="echo-banner"
        >
          <p
            className={`font-display text-[11px] tracking-[0.22em] uppercase hud-text-shadow ${
              hud.activeEchoBanner.tone === 'crimson'
                ? 'text-[#ff9aa2]'
                : hud.activeEchoBanner.tone === 'jade'
                  ? 'text-[#89ecc2]'
                  : 'text-[#d8e8ff]'
            }`}
          >
            {hud.activeEchoBanner.kicker}
          </p>
          <p className="font-display text-xl sm:text-3xl font-semibold text-[#f3f6fc] hud-text-shadow uppercase mt-0.5">
            {hud.activeEchoBanner.title}
          </p>
          <div
            className={`my-1 h-px w-32 ${
              hud.activeEchoBanner.tone === 'crimson'
                ? 'bg-[#d94655]/80'
                : hud.activeEchoBanner.tone === 'jade'
                  ? 'bg-[#56d69f]/80'
                  : 'bg-[#b9d4f7]/80'
            }`}
          />
          <p className="font-body italic text-xs sm:text-sm text-[#e4ecf8]/90 hud-text-shadow max-w-md">
            {hud.activeEchoBanner.subtitle}
          </p>
        </div>
      ) : (
        <div
          key={hud.zoneBannerKey}
          className="animate-zone-banner pointer-events-none flex flex-col items-center text-center self-center -mt-20"
        >
          <p className="font-display text-lg sm:text-2xl font-semibold text-[#efe7d6] hud-text-shadow uppercase">
            {hud.roomName}
          </p>
          <div className="my-1 h-px w-24 bg-[#b92635]/65" />
          <p className="font-body italic text-xs sm:text-sm text-[#a8c7d8]/88 hud-text-shadow">
            {hud.roomSubtitle}
          </p>
        </div>
      )}

      {/* Bottom Area: Boss HP Bar + Mobile Touch Controls */}
      <div className="flex flex-col gap-3 items-center w-full">
        {hud.bossHud.visible && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[660px] flex flex-col items-center pb-2"
            data-testid="boss-hud"
          >
            <div className="flex items-baseline justify-between w-full mb-1.5 px-1 gap-2">
              <div className="flex items-baseline gap-2.5 min-w-0">
                <span className="font-display text-base sm:text-lg font-semibold tracking-[0.14em] text-[#efe7d6] hud-text-shadow truncate">
                  {hud.bossHud.name}
                </span>
                <span className="font-body italic text-xs text-[#d89a56] hud-text-shadow hidden sm:inline">
                  {hud.bossHud.title}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {hud.bossHud.invulnerable && (
                  <span className="font-display text-[10px] sm:text-xs tracking-[0.16em] uppercase px-2 py-0.5 border border-[#f2c272]/85 bg-[#3d2b0c]/85 text-[#ffe1a1] hud-text-shadow">
                    Invulnerable · Esquiva
                  </span>
                )}
                <span className="font-mono-tabular text-xs text-[#efe7d6]/75 hud-text-shadow">
                  {hud.bossHud.hp}/{hud.bossHud.maxHp}
                </span>
              </div>
            </div>
            <div
              className={`relative h-2.5 w-full bg-[#090a10]/90 overflow-hidden border ${
                hud.bossHud.invulnerable ? 'border-[#f2c272]' : 'border-[#efe7d6]/45'
              }`}
            >
              <div
                className="absolute inset-0 bg-[#d89a56]/60 origin-left transition-transform duration-300"
                style={{ transform: `scaleX(${bossGhostPct / 100})` }}
              />
              <div
                className={`absolute inset-0 origin-left ${
                  hud.bossHud.invulnerable
                    ? 'bg-gradient-to-r from-[#8f651d] via-[#f2c272] to-[#fff0c4]'
                    : 'bg-gradient-to-r from-[#8e1c28] via-[#cf3342] to-[#efe7d6]'
                }`}
                style={{ transform: `scaleX(${bossPct / 100})` }}
              />
            </div>
          </motion.div>
        )}

        {/* Tactile Mobile Controls (hidden during dialogue/overlays so only dialogue actions show) */}
        <TouchControls
          hud={hud}
          visible={
            showTouch &&
            !hud.activeDialogue &&
            !hud.activeLore &&
            !hud.activeDiscovery &&
            !hud.mapOpen &&
            !hud.inventoryOpen &&
            !hud.shopOpen &&
            !hud.sittingToInventory
          }
          onTouch={onTouch}
          onAnalogMove={onAnalogMove}
        />
      </div>
    </div>
  );
}
