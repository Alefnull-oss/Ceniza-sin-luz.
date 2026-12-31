import { useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { AccessoryId, HudSnapshot } from '../game/types';
import type { FoodDef } from '../game/world/accessories';
import { ACCESSORIES, FOOD, SHOP_INFO, accessorySoldBy, foodSoldBy } from '../game/world/accessories';

interface ShopModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onBuyAccessory: (id: AccessoryId) => void;
  onBuyFood: (id: FoodDef['id']) => void;
  onEquipAccessory: (id: AccessoryId | null) => void;
}

export function NaureiCoin({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="#b5794a" stroke="#3a2519" strokeWidth="1.4" />
      <circle cx="12" cy="12" r="7.4" fill="#f2c272" />
      <ellipse cx="9.6" cy="13" rx="1.7" ry="2.3" fill="#6b4a2e" />
      <ellipse cx="13" cy="10.6" rx="1.5" ry="1.9" fill="#6b4a2e" />
      <ellipse cx="15.4" cy="8.4" rx="1" ry="1.3" fill="#6b4a2e" />
      <path d="M15.6 7.2 L17.2 5 M16.2 7.4 L18.4 6.2" stroke="#6b4a2e" strokeWidth="0.9" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function AccessoryEmblem({ id }: { id: AccessoryId }) {
  const stroke = '#e0a56a';
  switch (id) {
    case 'saltHat':
      return (
        <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden="true">
          <ellipse cx="20" cy="24" rx="16" ry="3.5" fill="#d9c58a" stroke="#6b5a33" strokeWidth="1.1" />
          <path d="M11 24 Q12 13 20 13 Q28 13 29 24 Z" fill="#d9c58a" stroke="#6b5a33" strokeWidth="1.1" />
          <path d="M11.5 22.5 L28.5 22.5" stroke="#b92635" strokeWidth="2" />
        </svg>
      );
    case 'antennaCopper':
      return (
        <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden="true">
          <path d="M15 34 Q17 18 22 9" stroke="#b5794a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <circle cx="22.5" cy="7.5" r="3.4" fill="#e6ecf6" />
          <circle cx="23.4" cy="7" r="2.8" fill="#7c88a6" />
        </svg>
      );
    case 'fireflyLantern':
      return (
        <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden="true">
          <rect x="13" y="12" width="14" height="20" fill="#2d221c" stroke="#d4a664" strokeWidth="1.4" />
          <path d="M15 12 Q20 4 25 12" stroke="#d4a664" strokeWidth="1.4" fill="none" />
          <circle cx="20" cy="24" r="4" fill="#ffe89c" />
        </svg>
      );
    case 'bambooKasa':
      return (
        <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden="true">
          <ellipse cx="20" cy="25" rx="15" ry="3" fill="#4d7237" stroke="#2b3d1e" strokeWidth="1" />
          <path d="M6 25 Q10 12 20 8 Q30 12 34 25 Z" fill="#8fb563" stroke="#2b3d1e" strokeWidth="1.1" />
          <path d="M11 22.5 L29 22.5" stroke="#3d5a28" strokeWidth="2" />
          <path d="M20 8.5 L20 24 M14 11 L12.5 23 M26 11 L27.5 23" stroke="rgba(43,61,30,0.45)" strokeWidth="0.8" />
        </svg>
      );
    case 'omamoriCharm':
      return (
        <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden="true">
          <path d="M20 6 L20 13" stroke="#b92635" strokeWidth="1.6" />
          <path d="M14 13 L26 13 L27.5 30 L12.5 30 Z" fill="#b08a3e" stroke="#4a3512" strokeWidth="1.1" />
          <rect x="14.5" y="18" width="11" height="4" fill="#4f7a3c" />
          <path d="M19 30 L18.5 35 M21 30 L21.5 34.5" stroke="#b92635" strokeWidth="0.9" />
        </svg>
      );
    case 'koiSash':
      return (
        <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden="true">
          <path d="M8 12 L32 27" stroke="#f2ece0" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M13 14 a2.2 2.2 0 0 1 0 4 M18 17 a2.2 2.2 0 0 1 0 4 M23 20 a2.2 2.2 0 0 1 0 4 M28 23 a2.2 2.2 0 0 1 0 4" stroke="#b92635" strokeWidth="1.3" fill="none" />
          <circle cx="32" cy="27" r="3" fill="#b92635" />
          <path d="M31 29 Q25 33 20 31 M33 30 Q29 35 25 35" stroke="#f2ece0" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'chochinLantern':
      return (
        <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden="true">
          <path d="M32 8 L18 18" stroke="#5f8a3e" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M18 18 L18 21" stroke="#3a2a1c" strokeWidth="1" />
          <rect x="14" y="20" width="8" height="2" fill="#221914" />
          <path d="M15 22 Q11.5 27 15 32 L25 32 Q28.5 27 25 22 Z" fill="#f39a5c" stroke="#3a1c14" strokeWidth="1" />
          <path d="M12.5 24.5 Q20 25.5 27.5 24.5 M12 27.3 Q20 28.3 28 27.3 M12.5 30 Q20 31 27.5 30" stroke="rgba(60,28,20,0.6)" strokeWidth="0.7" fill="none" />
          <rect x="16" y="32" width="8" height="2" fill="#221914" />
          <path d="M20 34 L20 37" stroke="#b92635" strokeWidth="1" />
        </svg>
      );
    case 'kitsuneMask':
      return (
        <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden="true">
          <path d="M10 17 L8.5 6 L16 12.5 Z M24 12.5 L31.5 6 L30 17 Z" fill="#f2ece0" stroke="#2a2622" strokeWidth="1" />
          <ellipse cx="19.5" cy="21" rx="10" ry="12" fill="#f7f3ea" stroke="#2a2622" strokeWidth="1.1" />
          <path d="M9.5 24 Q14 27 19.5 31.5 Q24 26.5 29.5 24" stroke="#e9e1d2" strokeWidth="1" fill="none" />
          <path d="M12 18 L16.5 19.5 M23 19.5 L27.5 18" stroke="#b92635" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="14.5" cy="18.6" r="1.2" fill="#1c1a1a" />
          <circle cx="24.5" cy="18.6" r="1.2" fill="#1c1a1a" />
          <path d="M17.5 27 L19.5 29 L21.5 27" stroke="#b92635" strokeWidth="1.3" fill="none" />
          <circle cx="19.5" cy="30" r="1.4" fill="#1c1a1a" />
        </svg>
      );
    case 'ashCloak':
      return (
        <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden="true">
          <path d="M14 8 Q20 4 26 8 L30 34 Q20 30 10 34 Z" fill="#cfc3b5" stroke="#5a4f4b" strokeWidth="1.2" />
          <path d="M13 30 Q20 27 27 30" stroke="#b92635" strokeWidth="1.6" fill="none" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden="true">
          <path d="M8 18 Q20 24 32 16 L30 30 Q20 36 12 28 Z" fill="#5fb59f" stroke="#1d4a40" strokeWidth="1.2" />
          <path d="M11 21 Q20 26 29 20" stroke="rgba(233,255,247,0.6)" strokeWidth="0.9" fill="none" />
        </svg>
      );
  }
}

export function ShopModal({ hud, onClose, onBuyAccessory, onBuyFood, onEquipAccessory }: ShopModalProps) {
  const keeper = hud.shopKeeper ?? 'kan';
  const stall = SHOP_INFO[keeper];
  const [quote] = useState(() => stall.quotes[Math.floor(Math.random() * stall.quotes.length)]);
  const naureis = hud.naureis;
  const foods = FOOD.filter((food) => foodSoldBy(food, keeper));
  const wares = ACCESSORIES.filter((item) => accessorySoldBy(item, keeper));
  const fullHp = hud.hp >= hud.maxHp;
  const fullLucidez = hud.lucidez >= hud.maxLucidez;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/68 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Tienda del mercader"
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[860px] max-h-[92vh] overflow-y-auto border border-[#b9935a]/45 bg-[#090a10]/96 p-5 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.92)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#efe7d6]/14 pb-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-[0.14em] text-[#efe7d6] uppercase">
              {stall.title}
            </h2>
            <p className="mt-1 font-body italic text-sm text-[#c8bca6]/80">{quote}</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <div
              className="flex items-center gap-1.5 border border-[#e0a960]/50 bg-[#1c1610] px-3 py-2"
              aria-label={`Naureis: ${naureis}`}
              data-testid="shop-balance"
            >
              <NaureiCoin />
              <span className="font-mono-tabular text-sm font-semibold text-[#f2c272]">{naureis}</span>
              <span className="text-[10px] font-display uppercase tracking-[0.16em] text-[#f2c272]/70">Naureis</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar tienda (Esc)"
              className="flex h-10 w-10 items-center justify-center border border-[#efe7d6]/25 text-[#efe7d6]/80 hover:border-[#b92635]/80 hover:text-[#efe7d6] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-[1fr_1.3fr]">
          {/* Food: eaten on the spot */}
          <section aria-labelledby="shop-food">
            <p id="shop-food" className="font-display text-[11px] tracking-[0.18em] uppercase text-[#a8c7d8] mb-2.5">
              {stall.foodLabel}
            </p>
            <div className="grid grid-cols-1 gap-3">
              {foods.map((food) => {
                const blocked =
                  (food.restores === 'hp' && fullHp) ||
                  (food.restores === 'lucidez' && fullLucidez) ||
                  (food.restores === 'both' && fullHp && fullLucidez);
                const afford = naureis >= food.price;
                const restores =
                  food.restores === 'hp'
                    ? 'Vitalidad'
                    : food.restores === 'lucidez'
                      ? 'Lucidez'
                      : 'Vitalidad y Lucidez';
                return (
                  <div
                    key={food.id}
                    className="border border-[#efe7d6]/14 bg-[#0c0e15]/80 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-display text-sm tracking-[0.08em] text-[#efe7d6]">{food.name}</h3>
                        <p className="text-[11px] font-display tracking-[0.08em] text-[#a8c7d8]/80">
                          Restaura {restores} al máximo
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={blocked || !afford}
                        onClick={() => onBuyFood(food.id)}
                        className={`px-3 py-1.5 text-[11px] font-display tracking-[0.14em] uppercase border whitespace-nowrap shrink-0 transition-colors ${
                          blocked
                            ? 'border-[#efe7d6]/14 text-[#efe7d6]/38 cursor-default'
                            : afford
                              ? 'border-[#e0a960]/60 bg-[#1c1610] text-[#efe7d6] hover:bg-[#2a1f14]'
                              : 'border-[#efe7d6]/18 text-[#efe7d6]/40 cursor-default'
                        }`}
                      >
                        {blocked ? 'Completo' : `${food.price} N`}
                      </button>
                    </div>
                    <p className="mt-1.5 font-body text-xs leading-relaxed text-[#efe7d6]/68">{food.description}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Accessories: cosmetic, drawn on the pilgrim */}
          <section aria-labelledby="shop-accessories">
            <p id="shop-accessories" className="font-display text-[11px] tracking-[0.18em] uppercase text-[#a8c7d8] mb-2.5">
              {stall.accessoryLabel}
            </p>
            <div className="grid grid-cols-1 gap-3">
              {wares.map((item) => {
                const owned = hud.accessories.includes(item.id);
                const equipped = hud.equippedAccessory === item.id;
                const afford = naureis >= item.price;
                return (
                  <div
                    key={item.id}
                    className={`flex items-start gap-3.5 border p-3.5 transition-colors ${
                      equipped
                        ? 'border-[#e0a960]/70 bg-[#1c1610]/90'
                        : 'border-[#efe7d6]/14 bg-[#0c0e15]/80'
                    }`}
                  >
                    <AccessoryEmblem id={item.id} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-display text-sm tracking-[0.08em] text-[#efe7d6]">{item.name}</h3>
                          <p className="text-[11px] font-display tracking-[0.08em] text-[#a8c7d8]/80">{item.kind}</p>
                        </div>
                        {owned ? (
                          <button
                            type="button"
                            disabled={equipped}
                            onClick={() => onEquipAccessory(equipped ? null : item.id)}
                            className={`px-3 py-1.5 text-[11px] font-display tracking-[0.14em] uppercase border whitespace-nowrap shrink-0 ${
                              equipped
                                ? 'border-[#d89a56]/55 bg-[#241b12] text-[#f5d5a6] cursor-default'
                                : 'border-[#efe7d6]/35 bg-[#14141c] text-[#efe7d6] hover:border-[#d89a56]'
                            }`}
                          >
                            {equipped ? 'Equipado' : 'Equipar'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!afford}
                            onClick={() => onBuyAccessory(item.id)}
                            className={`px-3 py-1.5 text-[11px] font-display tracking-[0.14em] uppercase border whitespace-nowrap shrink-0 transition-colors ${
                              afford
                                ? 'border-[#e0a960]/60 bg-[#1c1610] text-[#efe7d6] hover:bg-[#2a1f14]'
                                : 'border-[#efe7d6]/18 text-[#efe7d6]/40 cursor-default'
                            }`}
                          >
                            {afford ? `${item.price} N` : `Faltan ${item.price - naureis} N`}
                          </button>
                        )}
                      </div>
                      <p className="mt-1.5 font-body text-xs leading-relaxed text-[#efe7d6]/68">{item.description}</p>
                      <p className="mt-1 font-body italic text-[11px] leading-snug text-[#c8bca6]/62">“{item.lore}”</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <div className="mt-5 pt-3 border-t border-[#efe7d6]/10 flex flex-wrap items-center justify-between gap-3 text-[11px] font-display tracking-[0.1em] text-[#efe7d6]/55">
          <span>
            Vitalidad {hud.hp}/{hud.maxHp} · Lucidez {hud.lucidez}/{hud.maxLucidez}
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
