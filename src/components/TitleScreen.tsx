import { motion } from 'framer-motion';
import { Volume2, VolumeX } from 'lucide-react';

interface TitleScreenProps {
  hasSave: boolean;
  muted: boolean;
  onStart: () => void;
  onContinue: () => void;
  onReplayIntro: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  hasSave,
  muted,
  onStart,
  onContinue,
  onReplayIntro,
  onToggleMute,
}: TitleScreenProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-8 sm:p-12 pointer-events-none">
      {/* Subtle top-right audio toggle */}
      <div className="flex justify-end pointer-events-auto">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
          className="flex h-10 w-10 items-center justify-center rounded border border-[#efe7d6]/25 bg-[#07080d]/70 text-[#efe7d6]/85 transition-colors duration-150 hover:border-[#b92635]/70 hover:text-[#efe7d6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#efe7d6]"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      {/* Centered bespoke SVG title emblem: serrated greatsword + false-star eye + crimson silk accent */}
      <div className="flex flex-col items-center text-center my-auto pb-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[580px]"
        >
          <svg
            viewBox="0 0 580 198"
            className="w-full h-auto drop-shadow-[0_10px_36px_rgba(0,0,0,0.96)]"
            aria-label="Ceniza Sin Cielo"
            role="img"
          >
            {/* Hanging gossamer silk filaments */}
            <line x1="290" y1="0" x2="290" y2="30" stroke="#efe7d6" strokeWidth="1" strokeOpacity="0.48" />
            <line x1="214" y1="6" x2="214" y2="42" stroke="#a8c7d8" strokeWidth="0.7" strokeOpacity="0.3" />
            <line x1="366" y1="6" x2="366" y2="42" stroke="#a8c7d8" strokeWidth="0.7" strokeOpacity="0.3" />

            {/* Subtle celestial astrolabe ring framing the emblem */}
            <circle cx="290" cy="48" r="28" fill="none" stroke="#efe7d6" strokeOpacity="0.16" strokeWidth="0.9" />
            <circle cx="290" cy="48" r="36" fill="none" stroke="#b92635" strokeOpacity="0.28" strokeWidth="0.8" strokeDasharray="3 5" />

            {/* Crossed miniature serrated greatsword blade motif behind eye */}
            <path
              d="M236 74 L245 69 L247 72 L254 66 L256 69 L263 63 L265 66 L272 60 L290 48 L308 36 L318 32 L322 28 L314 38 L296 52 L274 68 L244 82 Z"
              fill="#6a7388"
              fillOpacity="0.5"
              stroke="#efe7d6"
              strokeOpacity="0.26"
              strokeWidth="0.7"
            />
            <path
              d="M344 74 L335 69 L333 72 L326 66 L324 69 L317 63 L315 66 L308 60 L290 48 L272 36 L262 32 L258 28 L266 38 L284 52 L306 68 L336 82 Z"
              fill="#6a7388"
              fillOpacity="0.5"
              stroke="#efe7d6"
              strokeOpacity="0.26"
              strokeWidth="0.7"
            />

            {/* Hanging False-Star Eye Emblem with Crimson Hood Iris Accent */}
            <path
              d="M258 48 Q290 26 322 48 Q290 70 258 48 Z"
              fill="#090a10"
              stroke="#efe7d6"
              strokeWidth="1.5"
            />
            <circle cx="290" cy="48" r="9.5" fill="#781822" fillOpacity="0.85" />
            <ellipse cx="290" cy="48" rx="4" ry="7.6" fill="#efe7d6" />
            <circle cx="290" cy="48" r="1.9" fill="#07080d" />

            {/* Main Engraved Display Title */}
            <text
              x="290"
              y="128"
              textAnchor="middle"
              fill="#efe7d6"
              style={{
                fontFamily: '"Cinzel", Georgia, serif',
                fontSize: '52px',
                fontWeight: 600,
                letterSpacing: '0.18em',
              }}
            >
              CENIZA
            </text>

            {/* Crimson & Gold Hairline Divider Rule */}
            <line x1="126" y1="145" x2="262" y2="145" stroke="#efe7d6" strokeWidth="0.9" strokeOpacity="0.38" />
            <line x1="318" y1="145" x2="454" y2="145" stroke="#efe7d6" strokeWidth="0.9" strokeOpacity="0.38" />
            <polygon points="290,139 296,145 290,151 284,145" fill="#b92635" stroke="#d89a56" strokeWidth="0.9" />
            <circle cx="122" cy="145" r="2.2" fill="#d89a56" />
            <circle cx="458" cy="145" r="2.2" fill="#d89a56" />

            <text
              x="290"
              y="174"
              textAnchor="middle"
              fill="#a8c7d8"
              style={{
                fontFamily: '"Cinzel", Georgia, serif',
                fontSize: '19px',
                fontWeight: 400,
                letterSpacing: '0.42em',
              }}
            >
              SIN CIELO
            </text>
          </svg>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="mt-9 flex flex-col sm:flex-row items-center gap-4 pointer-events-auto"
        >
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="font-display min-w-[210px] px-8 py-3.5 text-sm font-semibold tracking-[0.22em] uppercase text-[#f6efe2] bg-[#8e1c28] border border-[#e05b62]/75 shadow-[0_6px_24px_rgba(142,28,40,0.42)] transition-all duration-150 hover:scale-[1.03] hover:bg-[#a92230] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#efe7d6]"
          >
            Comenzar
          </button>

          {hasSave && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onContinue();
              }}
              className="font-display min-w-[210px] px-8 py-3.5 text-sm font-semibold tracking-[0.22em] uppercase text-[#efe7d6] bg-[#0a0b12]/80 border border-[#efe7d6]/40 transition-colors duration-150 hover:border-[#efe7d6] hover:bg-[#141722]/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#efe7d6]"
            >
              Continuar
            </button>
          )}
        </motion.div>

        <motion.button
          type="button"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.34 }}
          onClick={(e) => {
            e.currentTarget.blur();
            onReplayIntro();
          }}
          className="mt-5 pointer-events-auto font-display text-xs tracking-[0.24em] uppercase text-[#efe7d6]/62 underline-offset-4 transition-colors duration-150 hover:text-[#efe7d6] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#efe7d6]"
        >
          Ver intro
        </motion.button>
      </div>

      {/* Single flat borderless control-hint line in bottom safe margin */}
      <div className="flex justify-center text-center">
        <p className="font-body text-xs sm:text-sm tracking-[0.06em] text-[#efe7d6]/70 hud-text-shadow">
          A/D Mover · Espacio Saltar / Muro · J / Clic Tajo · Shift Rodar / Impulso · V (o S+Shift aire) Picado · Q Sanar · Tab Mapa
        </p>
      </div>
    </div>
  );
}
