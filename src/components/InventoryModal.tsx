import { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, X } from 'lucide-react';
import type { AccessoryId, HudSnapshot, PickupItem, PickupKind, WeaponId } from '../game/types';
import { WORLD_ROOMS } from '../game/world';
import { ACCESSORIES } from '../game/world/accessories';
import { NaureiCoin } from './ShopModal';

interface InventoryModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onEquipWeapon: (weapon: WeaponId) => void;
  onEquipAccessory: (id: AccessoryId | null) => void;
}

type InventorySection = 'pasivas' | 'reliquias' | 'accesorios';

interface RelicEntry {
  item: PickupItem;
  roomName: string;
}

interface PassiveEntry {
  id: string;
  name: string;
  category: string;
  roomName: string;
  description: string;
  lore?: string;
  emblemKind: PickupKind | 'explorer';
}

const ALL_RELICS: RelicEntry[] = Object.values(WORLD_ROOMS).flatMap((room) =>
  room.pickups
    .filter((p) => p.kind === 'relic')
    .map((item) => ({ item, roomName: room.name }))
);

const ALL_WORLD_PASSIVES: { item: PickupItem; roomName: string }[] = Object.values(WORLD_ROOMS).flatMap((room) =>
  room.pickups
    .filter((p) => p.kind !== 'relic' && p.kind !== 'naurei')
    .map((item) => ({ item, roomName: room.name }))
);

function getPassiveCategoryLabel(kind: PickupKind): string {
  switch (kind) {
    case 'dashShrine':
      return 'Habilidad · Movilidad';
    case 'doubleJumpShrine':
      return 'Habilidad · Ascenso';
    case 'maskShard':
      return 'Bendición · +1 Vitalidad';
    case 'vesselShard':
      return 'Bendición · +33 Lucidez';
    case 'nailSeal':
      return 'Forja · +6 Daño';
    default:
      return 'Pasiva';
  }
}

function PassiveEmblem({ kind }: { kind: PickupKind | 'explorer' }) {
  if (kind === 'dashShrine') {
    return (
      <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0 drop-shadow-[0_2px_8px_rgba(168,199,216,0.28)]" aria-hidden="true">
        <rect x="4" y="4" width="32" height="32" fill="#0d131a" stroke="#a8c7d8" strokeWidth="1.6" />
        <path d="M9 20 L29 20 M21 12 L30 20 L21 28" fill="none" stroke="#efe7d6" strokeWidth="2.2" strokeLinecap="square" />
        <path d="M10 14 L18 14 M10 26 L18 26" stroke="#a8c7d8" strokeWidth="1.4" opacity="0.75" />
      </svg>
    );
  }
  if (kind === 'doubleJumpShrine') {
    return (
      <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0 drop-shadow-[0_2px_8px_rgba(216,154,86,0.28)]" aria-hidden="true">
        <rect x="4" y="4" width="32" height="32" fill="#141118" stroke="#d89a56" strokeWidth="1.6" />
        <path d="M12 24 L20 15 L28 24" fill="none" stroke="#efe7d6" strokeWidth="2" />
        <path d="M14 30 L20 23 L26 30" fill="none" stroke="#d89a56" strokeWidth="1.8" />
        <circle cx="20" cy="10" r="2.2" fill="#efe7d6" />
      </svg>
    );
  }
  if (kind === 'explorer') {
    return (
      <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0 drop-shadow-[0_2px_8px_rgba(242,179,104,0.34)]" aria-hidden="true">
        <rect x="4" y="4" width="32" height="32" fill="#18120c" stroke="#f2b368" strokeWidth="1.6" />
        <path d="M20 9 C25 15 26 21 24 26 C22.5 29 17.5 29 16 26 C14 21 15 15 20 9 Z" fill="#d88238" stroke="#f6e0b8" strokeWidth="1.2" />
        <path d="M20 15 C22.5 18.5 22.5 22.5 20 25.5 C17.5 22.5 17.5 18.5 20 15 Z" fill="#fff0c8" />
      </svg>
    );
  }
  if (kind === 'maskShard') {
    return (
      <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0 drop-shadow-[0_2px_8px_rgba(185,38,53,0.3)]" aria-hidden="true">
        <rect x="4" y="4" width="32" height="32" fill="#160c10" stroke="#cf3848" strokeWidth="1.6" />
        <path d="M20 8 C26 9 29 14 29 21 C29 27 25 32 20 32 C15 32 11 27 11 21 C11 14 14 9 20 8 Z" fill="#a5202e" stroke="#efe7d6" strokeWidth="1.2" />
        <ellipse cx="16.8" cy="20" rx="1.8" ry="1.4" fill="#efe7d6" />
        <ellipse cx="23.2" cy="20" rx="1.8" ry="1.4" fill="#efe7d6" />
      </svg>
    );
  }
  if (kind === 'vesselShard') {
    return (
      <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0 drop-shadow-[0_2px_8px_rgba(168,199,216,0.28)]" aria-hidden="true">
        <rect x="4" y="4" width="32" height="32" fill="#0d1118" stroke="#a8c7d8" strokeWidth="1.6" />
        <circle cx="20" cy="21" r="9.5" fill="#111824" stroke="#efe7d6" strokeWidth="1.4" />
        <path d="M12 22 Q20 20 28 22 A9 9 0 0 1 12 22 Z" fill="#a8c7d8" />
        <path d="M16 10 L24 10" stroke="#efe7d6" strokeWidth="1.8" />
      </svg>
    );
  }
  // nailSeal
  return (
    <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0 drop-shadow-[0_2px_8px_rgba(224,169,96,0.28)]" aria-hidden="true">
      <rect x="4" y="4" width="32" height="32" fill="#141114" stroke="#e0a960" strokeWidth="1.6" />
      <path d="M11 29 L29 11 M23 11 L29 11 L29 17" fill="none" stroke="#efe7d6" strokeWidth="2.2" />
      <path d="M13 21 L19 27" stroke="#d89a56" strokeWidth="2" />
    </svg>
  );
}

function WeaponEmblem({ weapon }: { weapon: WeaponId }) {
  if (weapon === 'harkenbell') {
    return (
      <svg viewBox="0 0 40 40" className="h-11 w-11 shrink-0 drop-shadow-[0_2px_10px_rgba(220,232,255,0.34)]" aria-hidden="true">
        <rect x="4" y="4" width="32" height="32" fill="#0d111a" stroke="#dce8ff" strokeWidth="1.6" />
        <path d="M20 7 L20 12" stroke="#a8c7d8" strokeWidth="1.6" />
        <path d="M14 25 C14 17 16 12 20 12 C24 12 26 17 26 25 L29 28 L11 28 Z" fill="#dce8ff" stroke="#182032" strokeWidth="1.1" />
        <circle cx="20" cy="29.5" r="2.2" fill="#a8c7d8" />
        <circle cx="20" cy="20" r="11" fill="none" stroke="#a8c7d8" strokeWidth="0.8" strokeDasharray="2 2.5" opacity="0.7" />
      </svg>
    );
  }
  if (weapon === 'poisonSabers') {
    return (
      <svg viewBox="0 0 40 40" className="h-11 w-11 shrink-0 drop-shadow-[0_2px_10px_rgba(75,227,143,0.38)]" aria-hidden="true">
        <rect x="4" y="4" width="32" height="32" fill="#07150e" stroke="#4be38f" strokeWidth="1.6" />
        {/* Mother curved saber with punched holes */}
        <path d="M9 28 Q18 22 30 10 Q32 14 26 22 Q18 27 11 30 Z" fill="#cce6da" stroke="#227d4a" strokeWidth="1" />
        <circle cx="17" cy="24" r="1.2" fill="#3ef08e" />
        <circle cx="22" cy="19" r="1.3" fill="#3ef08e" />
        <circle cx="26" cy="15" r="1.1" fill="#3ef08e" />
        {/* Son saber crossing */}
        <path d="M12 11 Q21 17 29 29 Q24 27 18 21 Q13 16 10 13 Z" fill="#9fcbb8" stroke="#1d6a3e" strokeWidth="1" />
        <circle cx="18" cy="19" r="1.1" fill="#3ef08e" />
        <circle cx="23" cy="24" r="1.1" fill="#3ef08e" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" className="h-11 w-11 shrink-0 drop-shadow-[0_2px_8px_rgba(185,38,53,0.3)]" aria-hidden="true">
      <rect x="4" y="4" width="32" height="32" fill="#141016" stroke="#b92635" strokeWidth="1.6" />
      <path d="M10 30 L28 12 L31 9 L28 12" fill="none" stroke="#efe7d6" strokeWidth="2.4" strokeLinecap="square" />
      <path d="M12 22 L18 28" stroke="#d89a56" strokeWidth="2.2" />
    </svg>
  );
}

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

export function InventoryModal({ hud, onClose, onEquipWeapon, onEquipAccessory }: InventoryModalProps) {
  const [section, setSection] = useState<InventorySection>('pasivas');
  const collectedSet = new Set(hud.collectedPickups);

  const collectedPassives: PassiveEntry[] = [];

  for (const entry of ALL_WORLD_PASSIVES) {
    const isCollected =
      collectedSet.has(entry.item.id) ||
      (entry.item.kind === 'dashShrine' && hud.hasDash) ||
      (entry.item.kind === 'doubleJumpShrine' && hud.hasDoubleJump);

    if (isCollected) {
      collectedPassives.push({
        id: entry.item.id,
        name: entry.item.name,
        category: getPassiveCategoryLabel(entry.item.kind),
        roomName: entry.roomName,
        description: entry.item.description,
        lore: entry.item.lore?.[0],
        emblemKind: entry.item.kind,
      });
    }
  }

  if (hud.explorerRecruited) {
    collectedPassives.push({
      id: 'companion_explorer',
      name: 'El Explorador',
      category: 'Vínculo · Compañero',
      roomName: 'Puente de Costillas',
      description: 'Lucha a tu lado con su lámpara de bronce, quemando lentamente a la plaga en combate.',
      lore: 'Su llama resiste el viento de sal negra mientras quede aceite en el farol.',
      emblemKind: 'explorer',
    });
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/68 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Inventario"
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[700px] border border-[#b9935a]/45 bg-[#090a10]/96 p-5 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.92)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#efe7d6]/14 pb-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-[0.14em] text-[#efe7d6] uppercase">
              Inventario
            </h2>
            <p className="mt-1 font-body italic text-sm text-[#c8bca6]/80">
              Pasivas despertadas, objetos, reliquias y accesorios de la travesía.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar inventario (I / Esc)"
            className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#efe7d6]/25 text-[#efe7d6]/80 hover:border-[#b92635]/80 hover:text-[#efe7d6] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Interactive Section Selector */}
        <div className="mt-4 flex items-center gap-2 border-b border-[#efe7d6]/12 pb-4" role="tablist" aria-label="Secciones del inventario">
          <button
            type="button"
            role="tab"
            aria-selected={section === 'pasivas'}
            onClick={() => setSection('pasivas')}
            className={`px-4 py-2 text-xs font-display tracking-[0.14em] uppercase border transition-colors whitespace-nowrap shrink-0 ${
              section === 'pasivas'
                ? 'border-[#e0a960]/80 bg-[#1c1610] text-[#efe7d6]'
                : 'border-[#efe7d6]/18 bg-[#0b0c12] text-[#efe7d6]/62 hover:border-[#efe7d6]/40 hover:text-[#efe7d6]'
            }`}
          >
            Pasivas <span className="font-mono-tabular ml-1 text-[#e0a960]">({collectedPassives.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'reliquias'}
            onClick={() => setSection('reliquias')}
            className={`px-4 py-2 text-xs font-display tracking-[0.14em] uppercase border transition-colors whitespace-nowrap shrink-0 ${
              section === 'reliquias'
                ? 'border-[#e0a960]/80 bg-[#1c1610] text-[#efe7d6]'
                : 'border-[#efe7d6]/18 bg-[#0b0c12] text-[#efe7d6]/62 hover:border-[#efe7d6]/40 hover:text-[#efe7d6]'
            }`}
          >
            Reliquias <span className="font-mono-tabular ml-1 text-[#e0a960]">({hud.relicsFound}/{hud.totalRelics})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'accesorios'}
            onClick={() => setSection('accesorios')}
            className={`px-4 py-2 text-xs font-display tracking-[0.14em] uppercase border transition-colors whitespace-nowrap shrink-0 ${
              section === 'accesorios'
                ? 'border-[#e0a960]/80 bg-[#1c1610] text-[#efe7d6]'
                : 'border-[#efe7d6]/18 bg-[#0b0c12] text-[#efe7d6]/62 hover:border-[#efe7d6]/40 hover:text-[#efe7d6]'
            }`}
          >
            Accesorios <span className="font-mono-tabular ml-1 text-[#e0a960]">({hud.accessories.length}/{ACCESSORIES.length})</span>
          </button>
        </div>

        {section === 'pasivas' ? (
          <div>
            {/* Unboxed attribute summary */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 py-3 text-xs font-display tracking-[0.12em] text-[#efe7d6]/78 border-b border-[#efe7d6]/10">
              <span className="font-mono-tabular">
                Vitalidad máx.: <strong className="text-[#efe7d6] font-semibold">{hud.maxHp}</strong>
              </span>
              <span aria-hidden="true" className="text-[#efe7d6]/30">·</span>
              <span className="font-mono-tabular">
                Lucidez máx.: <strong className="text-[#a8c7d8] font-semibold">{hud.maxLucidez}</strong>
              </span>
              <span aria-hidden="true" className="text-[#efe7d6]/30">·</span>
              <span className="font-mono-tabular">
                Filo del mandoble: <strong className="text-[#e0a960] font-semibold">{hud.nailDamage}</strong>
              </span>
              {hud.equippedWeapon === 'harkenbell' && (
                <>
                  <span aria-hidden="true" className="text-[#efe7d6]/30">·</span>
                  <span className="font-mono-tabular text-[#dce8ff]">
                    Harkenbell: <strong>{Math.max(5, Math.round(hud.nailDamage * 0.68))}</strong>
                  </span>
                </>
              )}
              {hud.equippedWeapon === 'poisonSabers' && (
                <>
                  <span aria-hidden="true" className="text-[#efe7d6]/30">·</span>
                  <span className="font-mono-tabular text-[#7dffb5]">
                    毒雾子母刀: <strong>{Math.max(6, Math.round(hud.nailDamage * (hud.poisonCharge > 0 ? 0.95 : 0.78)))}</strong>
                  </span>
                </>
              )}
            </div>

            {(hud.hasHarkenbell || hud.hasPoisonSabers) && (
              <div className="mt-4 border-b border-[#efe7d6]/12 pb-4">
                <p className="font-display text-[11px] tracking-[0.18em] uppercase text-[#a8c7d8] mb-2.5">
                  Armamento del Peregrino
                </p>
                <div className="grid grid-cols-1 gap-3">
                  {hud.hasPoisonSabers && (
                    <div
                      className={`flex items-start gap-3.5 p-3.5 border transition-colors ${
                        hud.equippedWeapon === 'poisonSabers'
                          ? 'border-[#4be38f]/75 bg-[#081911]/95'
                          : 'border-[#efe7d6]/18 bg-[#0c0e15]/80'
                      }`}
                    >
                      <WeaponEmblem weapon="poisonSabers" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h3 className="font-display text-sm tracking-[0.08em] text-[#e6fff1]">
                              毒雾子母刀 <span className="text-[#76e8aa] text-xs font-normal">(Dú wù zǐ mǔ dāo)</span>
                            </h3>
                            <p className="text-[11px] font-display tracking-[0.08em] text-[#66cf95]">
                              Sables madre-hijo de niebla venenosa · Arma y Reliquia
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onEquipWeapon(hud.equippedWeapon === 'poisonSabers' ? 'greatsword' : 'poisonSabers')
                            }
                            className={`px-3 py-1.5 text-[11px] font-display tracking-[0.14em] uppercase border transition-colors whitespace-nowrap shrink-0 ${
                              hud.equippedWeapon === 'poisonSabers'
                                ? 'border-[#e05b62]/65 bg-[#36131a] text-[#f6d9da] hover:bg-[#5b1b26]'
                                : 'border-[#4be38f]/65 bg-[#102b1d] text-[#e6fff1] hover:bg-[#19422c]'
                            }`}
                          >
                            {hud.equippedWeapon === 'poisonSabers' ? 'Desequipar' : 'Equipar'}
                          </button>
                        </div>
                        <p className="mt-2 font-body text-[11px] leading-relaxed text-[#d7f5e4]/85">
                          Hojas curvas perforadas que sueltan niebla verde venenosa con cortes feroces y cadencia rápida (6 cargas; aplica veneno continuo). Cuando el veneno se agota, desaparece del acero y se recarga automáticamente tras unos segundos.
                        </p>
                        <p className="mt-1.5 font-body text-[11px] leading-relaxed text-[#f2b5a2]/90">
                          Desventaja: menor alcance, pogo más corto y daño reducido cuando el veneno se ha agotado.
                        </p>
                      </div>
                    </div>
                  )}

                  {hud.hasHarkenbell && (
                  <div
                    className={`flex items-start gap-3.5 p-3.5 border transition-colors ${
                      hud.equippedWeapon === 'harkenbell'
                        ? 'border-[#dce8ff]/70 bg-[#101522]/95'
                        : 'border-[#efe7d6]/18 bg-[#0c0e15]/80'
                    }`}
                  >
                    <WeaponEmblem weapon="harkenbell" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="font-display text-sm tracking-[0.08em] text-[#f2f6ff]">
                            Harkenbell Inaudita
                          </h3>
                          <p className="text-[11px] font-display tracking-[0.08em] text-[#a8c7d8]">
                            Campana incensario · Medio alcance · Resonancia fúngica
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onEquipWeapon(hud.equippedWeapon === 'harkenbell' ? 'greatsword' : 'harkenbell')
                          }
                          className={`px-3 py-1.5 text-[11px] font-display tracking-[0.14em] uppercase border transition-colors whitespace-nowrap shrink-0 ${
                            hud.equippedWeapon === 'harkenbell'
                              ? 'border-[#e05b62]/65 bg-[#36131a] text-[#f6d9da] hover:bg-[#5b1b26]'
                              : 'border-[#dce8ff]/60 bg-[#172136] text-[#f2f6ff] hover:bg-[#233252]'
                          }`}
                        >
                          {hud.equippedWeapon === 'harkenbell' ? 'Desequipar' : 'Equipar'}
                        </button>
                      </div>
                      <p className="mt-2 font-body italic text-xs leading-relaxed text-[#dce8ff]/88 whitespace-pre-line">
                        {'"Para aquellos que tienen oídos para comprender."\n"Pero no se preocupan por escuchar."\n"Yo seré tu luz argenta, y tus ojos testigos."'}
                      </p>
                      <p className="mt-2 font-body text-[11px] leading-relaxed text-[#efe7d6]/68">
                        Menor daño directo y pogo corto. Con Lucidez lanza ondas de sonido en forma de semilla (≥22) y en picada (≥30) alza dos tentáculos de hongo blanco. Enloquece a la plaga Escarlata y silencia a la Estrella Lejana.
                      </p>
                    </div>
                  </div>
                  )}

                  <div
                    className={`flex items-center justify-between gap-3.5 px-3.5 py-2.5 border transition-colors ${
                      hud.equippedWeapon === 'greatsword'
                        ? 'border-[#d89a56]/70 bg-[#171214]/90'
                        : 'border-[#efe7d6]/14 bg-[#0b0c12]/70'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <WeaponEmblem weapon="greatsword" />
                      <div className="min-w-0">
                        <h3 className="font-display text-sm tracking-[0.08em] text-[#efe7d6]">
                          Mandoble de Ceniza
                        </h3>
                        <p className="text-[11px] font-body text-[#efe7d6]/65 truncate">
                          Filo clásico de alto daño directo y pogo firme sobre púas y enemigos.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={hud.equippedWeapon === 'greatsword'}
                      onClick={() => onEquipWeapon('greatsword')}
                      className={`px-3 py-1.5 text-[11px] font-display tracking-[0.14em] uppercase border transition-colors whitespace-nowrap shrink-0 ${
                        hud.equippedWeapon === 'greatsword'
                          ? 'border-[#d89a56]/55 bg-[#241b12] text-[#f5d5a6] cursor-default'
                          : 'border-[#efe7d6]/35 bg-[#14141c] text-[#efe7d6] hover:border-[#d89a56]'
                      }`}
                    >
                      {hud.equippedWeapon === 'greatsword' ? 'Equipada' : 'Equipar'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {collectedPassives.length === 0 && !hud.hasHarkenbell && !hud.hasPoisonSabers ? (
              <div className="my-8 border border-[#efe7d6]/12 bg-[#0b0c12]/70 px-6 py-8 text-center">
                <p className="font-display text-sm tracking-[0.12em] uppercase text-[#efe7d6]/78">
                  Sin pasivas recolectadas todavía
                </p>
                <p className="mt-2 font-body italic text-sm text-[#c8bca6]/70">
                  Explora las dunas, los santuarios y las ruinas exteriores para despertar habilidades, sellos y bendiciones de sal.
                </p>
              </div>
            ) : collectedPassives.length === 0 ? null : (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-h-[50vh] overflow-y-auto pr-1">
                {collectedPassives.map((passive) => (
                  <div
                    key={passive.id}
                    className="flex items-start gap-3.5 p-3.5 border border-[#b9935a]/40 bg-[#121018]/90"
                  >
                    <PassiveEmblem kind={passive.emblemKind} />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-sm tracking-[0.08em] text-[#efe7d6] truncate">
                        {passive.name}
                      </h3>
                      <p className="mt-0.5 text-[11px] font-display tracking-[0.08em] text-[#a8c7d8]/80">
                        {passive.category} · {passive.roomName}
                      </p>
                      <p className="mt-1.5 font-body text-xs leading-relaxed text-[#efe7d6]/74">
                        {passive.description}
                      </p>
                      {passive.lore && (
                        <p className="mt-1.5 font-body italic text-[11px] leading-snug text-[#c8bca6]/62">
                          “{passive.lore}”
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : section === 'reliquias' ? (
          <div>
            {/* Clean unboxed summary metadata */}
            <div className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs font-display tracking-[0.12em] text-[#efe7d6]/78 border-b border-[#efe7d6]/10">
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
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-h-[50vh] overflow-y-auto pr-1">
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
                      <h3 className={`font-display text-sm tracking-[0.08em] truncate ${found ? 'text-[#efe7d6]' : 'text-[#efe7d6]/40'}`}>
                        {found ? entry.item.name : 'Reliquia no hallada'}
                      </h3>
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
          </div>
        ) : (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs font-display tracking-[0.12em] text-[#efe7d6]/78 border-b border-[#efe7d6]/10">
              <span className="flex items-center gap-2">
                <NaureiCoin />
                <span className="font-mono-tabular">
                  Naureis: <strong className="text-[#f2c272] font-semibold">{hud.naureis}</strong>
                </span>
              </span>
              <span className="text-[#efe7d6]/55">Se compran en la tienda del Mercader Kan</span>
            </div>
            {hud.accessories.length === 0 ? (
              <div className="my-8 border border-[#efe7d6]/12 bg-[#0b0c12]/70 px-6 py-8 text-center">
                <p className="font-display text-sm tracking-[0.12em] uppercase text-[#efe7d6]/78">
                  Sin accesorios todavía
                </p>
                <p className="mt-2 font-body italic text-sm text-[#c8bca6]/70">
                  El Mercader Kan vende sombreros, antenas, faroles y mantos en la Ciudad de las Hormigas, y en su puesto de la Aldea de la Ceniza.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-h-[50vh] overflow-y-auto pr-1">
                {ACCESSORIES.filter((item) => hud.accessories.includes(item.id)).map((item) => {
                  const equipped = hud.equippedAccessory === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-start gap-3.5 p-3.5 border transition-colors ${
                        equipped ? 'border-[#e0a960]/70 bg-[#1c1610]/90' : 'border-[#b9935a]/40 bg-[#121018]/90'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display text-sm tracking-[0.08em] text-[#efe7d6]">{item.name}</h3>
                            <p className="mt-0.5 text-[11px] font-display tracking-[0.08em] text-[#a8c7d8]/80">{item.kind}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onEquipAccessory(equipped ? null : item.id)}
                            className={`px-3 py-1.5 text-[11px] font-display tracking-[0.14em] uppercase border whitespace-nowrap shrink-0 ${
                              equipped
                                ? 'border-[#e05b62]/65 bg-[#36131a] text-[#f6d9da] hover:bg-[#5b1b26]'
                                : 'border-[#efe7d6]/35 bg-[#14141c] text-[#efe7d6] hover:border-[#d89a56]'
                            }`}
                          >
                            {equipped ? 'Quitarse' : 'Equipar'}
                          </button>
                        </div>
                        <p className="mt-1.5 font-body text-xs leading-relaxed text-[#efe7d6]/74">{item.description}</p>
                        <p className="mt-1.5 font-body italic text-[11px] leading-snug text-[#c8bca6]/62">“{item.lore}”</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="mt-5 pt-3 border-t border-[#efe7d6]/10 flex items-center justify-between gap-3 text-[11px] font-display tracking-[0.1em] text-[#efe7d6]/55">
          <span>
            {section === 'reliquias'
              ? hud.explorerRecruited
                ? 'La lámpara del Explorador quema a la plaga en combate.'
                : 'Puedes ofrecer 1 reliquia al Explorador en el Puente de Costillas.'
              : section === 'accesorios'
                ? hud.equippedAccessory
                  ? 'El accesorio equipado se ve sobre el peregrino.'
                  : 'El peregrino camina sin accesorios, con su manto rojo de siempre.'
                : 'El peregrino reposa en la ceniza mientras revisas tus hallazgos.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="whitespace-nowrap shrink-0 px-4 py-2 border border-[#efe7d6]/25 text-[#efe7d6]/85 hover:border-[#b9935a]/75 hover:text-[#efe7d6] transition-colors"
          >
            Cerrar
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
