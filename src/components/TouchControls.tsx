import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUp,
  Hand,
  Heart,
  RefreshCw,
  Sword,
  Wind,
} from 'lucide-react';
import type { HudSnapshot } from '../game/types';

export type TouchAction =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'jump'
  | 'slash'
  | 'dash'
  | 'dive'
  | 'heal'
  | 'interact';

interface TouchControlsProps {
  hud: HudSnapshot;
  visible: boolean;
  onTouch: (action: TouchAction, pressed: boolean) => void;
  onAnalogMove: (x: number) => void;
}

function hapticPulse(ms = 8): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // Ignore unsupported vibration APIs
  }
}

interface ActionButtonProps {
  label: string;
  action: TouchAction;
  className: string;
  onTouch: (action: TouchAction, pressed: boolean) => void;
  children: React.ReactNode;
  cooldownPct?: number;
}

function ActionButton({ label, action, className, onTouch, children, cooldownPct = 0 }: ActionButtonProps) {
  const [pressed, setPressed] = useState(false);
  const pointerIdRef = useRef<number | null>(null);

  const release = useCallback(
    (e?: React.PointerEvent<HTMLButtonElement>) => {
      if (e && pointerIdRef.current !== null && e.pointerId !== pointerIdRef.current) return;
      if (pointerIdRef.current === null) return;
      pointerIdRef.current = null;
      setPressed(false);
      onTouch(action, false);
    },
    [action, onTouch]
  );

  return (
    <button
      type="button"
      aria-label={label}
      data-touch-btn={action}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (pointerIdRef.current !== null) return;
        pointerIdRef.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Safe fallback if pointer capture unavailable
        }
        setPressed(true);
        hapticPulse(action === 'slash' || action === 'dive' ? 12 : 7);
        onTouch(action, true);
      }}
      onPointerUp={(e) => {
        e.preventDefault();
        e.stopPropagation();
        release(e);
      }}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onTouchEnd={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        transform: pressed ? 'scale(0.9)' : 'scale(1)',
      }}
      className={`flex flex-col items-center justify-center rounded-full touch-none select-none transition-transform duration-75 ${className}`}
    >
      {children}
      {cooldownPct > 0.02 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full bg-[#050508]/60"
          style={{
            clipPath: `inset(${(1 - cooldownPct) * 100}% 0 0 0)`,
          }}
        />
      )}
    </button>
  );
}

/**
 * Ergonomic, multi-touch safe mobile gamepad crafted for fast Metroidvania mobility.
 * Left thumb: smooth floating analog astrolabe joystick (horizontal speed + up/down aiming).
 * Right thumb: curved action arc with Jump/Wall-Jump, Serrated Slash, Roll/Dash, Dive Slam, Heal & Interact.
 */
export function TouchControls({ hud, visible, onTouch, onAnalogMove }: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const stickPointerId = useRef<number | null>(null);
  const stickCenter = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const activeDirs = useRef<{ left: boolean; right: boolean; up: boolean; down: boolean }>({
    left: false,
    right: false,
    up: false,
    down: false,
  });

  const [knob, setKnob] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const maxRadius = 46;

  const resetStick = useCallback(() => {
    stickPointerId.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onAnalogMove(0);
    (['left', 'right', 'up', 'down'] as const).forEach((d) => {
      if (activeDirs.current[d]) {
        activeDirs.current[d] = false;
        onTouch(d, false);
      }
    });
  }, [onAnalogMove, onTouch]);

  useEffect(() => {
    if (!visible) resetStick();
  }, [visible, resetStick]);

  const updateStickFromPoint = (clientX: number, clientY: number) => {
    const dxRaw = clientX - stickCenter.current.x;
    const dyRaw = clientY - stickCenter.current.y;
    const dist = Math.hypot(dxRaw, dyRaw);
    const clamped = Math.min(dist, maxRadius);
    const angle = dist > 0 ? Math.atan2(dyRaw, dxRaw) : 0;
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    setKnob({ x: kx, y: ky, active: true });

    const nx = kx / maxRadius;
    const ny = ky / maxRadius;

    // Smooth horizontal analog output with forgiving tiny dead-zone
    const analogX = Math.abs(nx) < 0.14 ? 0 : nx;
    onAnalogMove(analogX);

    const wantLeft = nx < -0.34;
    const wantRight = nx > 0.34;
    const wantUp = ny < -0.5;
    const wantDown = ny > 0.55;

    const next = { left: wantLeft, right: wantRight, up: wantUp, down: wantDown };
    (['left', 'right', 'up', 'down'] as const).forEach((d) => {
      if (activeDirs.current[d] !== next[d]) {
        activeDirs.current[d] = next[d];
        onTouch(d, next[d]);
      }
    });
  };

  if (!visible) return null;

  const canHeal = hud.hp < hud.maxHp && hud.lucidez >= 33 && hud.isGrounded;
  const airborne = !hud.isGrounded;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-3 pb-4 sm:px-7 sm:pb-6 pointer-events-none select-none touch-none"
      aria-label="Controles táctiles"
    >
      {/* LEFT THUMB ZONE: Smooth Analog Astrolabe Joystick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (stickPointerId.current !== null) return;
          stickPointerId.current = e.pointerId;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
          const rect = e.currentTarget.getBoundingClientRect();
          stickCenter.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
          hapticPulse(6);
          updateStickFromPoint(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.pointerId !== stickPointerId.current) return;
          e.preventDefault();
          updateStickFromPoint(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (e.pointerId !== stickPointerId.current) return;
          resetStick();
        }}
        onPointerCancel={(e) => {
          if (e.pointerId !== stickPointerId.current) return;
          resetStick();
        }}
        onLostPointerCapture={(e) => {
          if (e.pointerId !== stickPointerId.current) return;
          resetStick();
        }}
        onContextMenu={(e) => e.preventDefault()}
        className="pointer-events-auto relative flex h-[126px] w-[126px] sm:h-[138px] sm:w-[138px] items-center justify-center rounded-full touch-none shrink-0"
        style={{
          background:
            'radial-gradient(circle, rgba(16,16,24,0.38) 0%, rgba(10,11,16,0.62) 68%, rgba(8,9,14,0.2) 100%)',
          border: knob.active ? '1.5px solid rgba(224,91,98,0.62)' : '1.5px solid rgba(239,231,214,0.24)',
          boxShadow: knob.active ? '0 0 24px rgba(185,38,53,0.28)' : '0 4px 18px rgba(0,0,0,0.45)',
        }}
        aria-label="Joystick de movimiento"
      >
        {/* Subtle cardinal direction engraving markers */}
        <span
          className={`absolute top-2.5 text-[10px] font-display transition-opacity ${
            knob.y / maxRadius < -0.5 ? 'text-[#efe7d6] opacity-100' : 'text-[#efe7d6]/35 opacity-70'
          }`}
        >
          ▲
        </span>
        <span
          className={`absolute bottom-2.5 text-[10px] font-display transition-opacity ${
            knob.y / maxRadius > 0.55 ? 'text-[#d89a56] opacity-100' : 'text-[#efe7d6]/35 opacity-70'
          }`}
        >
          ▼
        </span>
        <span
          className={`absolute left-3 text-[11px] font-display transition-opacity ${
            knob.x / maxRadius < -0.34 ? 'text-[#efe7d6] opacity-100' : 'text-[#efe7d6]/35 opacity-70'
          }`}
        >
          ‹
        </span>
        <span
          className={`absolute right-3 text-[11px] font-display transition-opacity ${
            knob.x / maxRadius > 0.34 ? 'text-[#efe7d6] opacity-100' : 'text-[#efe7d6]/35 opacity-70'
          }`}
        >
          ›
        </span>

        {/* Inner dashed astrolabe guide circle */}
        <div
          aria-hidden="true"
          className="pointer-events-none h-[84px] w-[84px] rounded-full border border-dashed border-[#efe7d6]/18"
        />

        {/* Smoothly tracking crimson-rimmed thumb nub */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute flex h-12 w-12 items-center justify-center rounded-full border border-[#efe7d6]/70 shadow-[0_4px_14px_rgba(0,0,0,0.75)]"
          style={{
            background: knob.active
              ? 'radial-gradient(circle at 35% 30%, #d43846, #7a1420)'
              : 'radial-gradient(circle at 35% 30%, rgba(165,36,48,0.85), rgba(44,12,18,0.85))',
            transform: `translate(${knob.x}px, ${knob.y}px)`,
            transition: knob.active ? 'none' : 'transform 140ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <div className="h-3.5 w-3.5 rounded-full bg-[#efe7d6]/70" />
        </div>
      </div>

      {/* RIGHT THUMB ZONE: Ergonomic Curved Action Arc */}
      <div className="pointer-events-auto relative h-[168px] w-[202px] shrink-0">
        {/* Contextual Interact button (appears only near steles/braziers/levers) */}
        {hud.interactPrompt && (
          <ActionButton
            label="Interactuar"
            action="interact"
            onTouch={onTouch}
            className="absolute left-[6px] top-[16px] h-12 w-12 border border-[#d89a56]/80 bg-[#1a140e]/88 text-[#f2c07a] shadow-[0_0_16px_rgba(216,154,86,0.35)]"
          >
            <Hand className="h-4 w-4" />
            <span className="font-display text-[8px] tracking-wider uppercase leading-none mt-0.5">Usar</span>
          </ActionButton>
        )}

        {/* Sanar (Focus Heal) — glows when Lucidez is ready & missing HP */}
        <ActionButton
          label="Sanar"
          action="heal"
          onTouch={onTouch}
          className={`absolute left-[72px] top-[22px] h-[46px] w-[46px] border transition-colors ${
            canHeal
              ? 'border-[#efe7d6]/85 bg-[#1b2936]/90 text-[#efe7d6] shadow-[0_0_16px_rgba(168,199,216,0.45)]'
              : 'border-[#efe7d6]/25 bg-[#090a10]/70 text-[#9aa4b8]/70'
          }`}
        >
          <Heart className="h-4 w-4" />
          <span className="font-display text-[7px] tracking-wider uppercase leading-none mt-0.5">Sanar</span>
        </ActionButton>

        {/* Descenso Dentado (Plunge Slam) — brightly lit whenever airborne! */}
        <ActionButton
          label="Picado"
          action="dive"
          onTouch={onTouch}
          className={`absolute right-[6px] top-[28px] h-12 w-12 border transition-all ${
            airborne
              ? 'border-[#e09a52]/90 bg-[#3a1d14]/90 text-[#f5cfa0] shadow-[0_0_18px_rgba(224,154,82,0.42)]'
              : 'border-[#efe7d6]/20 bg-[#090a10]/60 text-[#9a968e]/55'
          }`}
        >
          <ArrowDownToLine className="h-4 w-4" />
          <span className="font-display text-[7px] tracking-wider uppercase leading-none mt-0.5">Picado</span>
        </ActionButton>

        {/* Impulso / Rodar (Dash when unlocked, Crimson Roll immediately!) */}
        <ActionButton
          label={hud.hasDash ? 'Impulso' : 'Rodar'}
          action="dash"
          onTouch={onTouch}
          cooldownPct={hud.dashCooldownPct}
          className={`absolute left-[6px] bottom-[34px] h-12 w-12 border ${
            hud.hasDash
              ? 'border-[#a8c7d8]/80 bg-[#14202c]/86 text-[#dcebf4]'
              : 'border-[#c9333f]/75 bg-[#2a0e14]/86 text-[#f2b6bc]'
          } shadow-[0_4px_14px_rgba(0,0,0,0.55)]`}
        >
          {hud.hasDash ? <Wind className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
          <span className="font-display text-[7px] tracking-wider uppercase leading-none mt-0.5">
            {hud.hasDash ? 'Impulso' : 'Rodar'}
          </span>
        </ActionButton>

        {/* Primary Atacar (Large Crimson Serrated Greatsword Button) */}
        <ActionButton
          label="Atacar"
          action="slash"
          onTouch={onTouch}
          className="absolute left-[66px] bottom-[10px] h-[58px] w-[58px] border-2 border-[#e05b62]/90 bg-[#6e1620]/90 text-[#f8f0e2] shadow-[0_6px_22px_rgba(142,28,40,0.5)]"
        >
          <Sword className="h-6 w-6" />
          <span className="font-display text-[8px] tracking-wider uppercase leading-none mt-0.5">Tajo</span>
        </ActionButton>

        {/* Primary Saltar / Wall-Jump (Largest Ivory Anchor Button) */}
        <ActionButton
          label={hud.isWallSliding ? 'Saltar de muro' : 'Saltar'}
          action="jump"
          onTouch={onTouch}
          className={`absolute right-0 bottom-0 h-[64px] w-[64px] border-2 shadow-[0_6px_22px_rgba(0,0,0,0.62)] ${
            hud.isWallSliding
              ? 'border-[#d89a56] bg-[#362618]/92 text-[#f6e3be]'
              : 'border-[#efe7d6]/85 bg-[#191b26]/90 text-[#efe7d6]'
          }`}
        >
          <ArrowUp className="h-6 w-6" />
          <span className="font-display text-[8px] tracking-wider uppercase leading-none mt-0.5">
            {hud.isWallSliding ? 'Muro' : 'Saltar'}
          </span>
        </ActionButton>
      </div>
    </div>
  );
}
