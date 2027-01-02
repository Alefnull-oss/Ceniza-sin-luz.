import type {
  BossState,
  BouncePadRuntimeState,
  CompanionState,
  CrumbleRuntimeState,
  EnemyState,
  MistCloudState,
  NpcAnimState,
  Particle,
  PlayerState,
  PogoNodeRuntimeState,
  ProjectileState,
  RoomDef,
  StarmakerChoice,
} from '../types';

export interface FalseStar {
  x: number; // normalized 0..1
  y: number; // normalized 0..0.72
  size: number;
  depth: number; // 0.1..0.8 parallax
  phase: number;
  blinkCooldown: number;
  blinkTimer: number;
  hasThread: boolean;
  tint: string;
}

export interface GodRay {
  x: number;
  width: number;
  angle: number;
  alpha: number;
  speed: number;
  phase: number;
}

export interface AshMote {
  x: number;
  y: number;
  s: number;
  speedX: number;
  speedY: number;
  phase: number;
  warm: boolean;
}

export interface SkyAssets {
  stars: FalseStar[];
  godRays: GodRay[];
  ashMotes: AshMote[];
}

export type GlowKey = 'ivory' | 'amber' | 'silver' | 'crimson' | 'jade';

export type DrawGlowFn = (
  ctx: CanvasRenderingContext2D,
  key: GlowKey,
  x: number,
  y: number,
  radius: number,
  alpha?: number
) => void;

export interface RenderState {
  room: RoomDef;
  player: PlayerState;
  enemies: EnemyState[];
  boss: BossState | null;
  projectiles: ProjectileState[];
  particles: Particle[];
  brokenWalls: Set<string>;
  collectedPickups: Set<string>;
  openedGates: Set<string>;
  litBraziers: Set<string>;
  readTablets: Set<string>;
  cameraX: number;
  cameraY: number;
  shakeX: number;
  shakeY: number;
  time: number;
  fadeAlpha: number;
  starTruthLevel: number;
  isTitle: boolean;
  dashGhosts: { x: number; y: number; facing: 1 | -1; alpha: number }[];
  bossDefeated: boolean;
  starmakerChoice: StarmakerChoice;
  npcAnims?: Record<string, NpcAnimState>;
  nearbyInteractable: { x: number; y: number; label: string } | null;
  companion: CompanionState | null;
  explorerRecruited: boolean;
  towerBossDefeated?: boolean;
  domeWatcherKilled?: boolean;
  crimsonGateExploded?: boolean;
  bambooBossDefeated?: boolean;
  moonChoirDefeated?: boolean;
  /** The trial on the salt mirrors is heard */
  sovereignDefeated?: boolean;
  questMarkAccepted?: boolean;
  bellStates?: Record<string, BellRuntimeState>;
  crumbleStates?: Record<string, CrumbleRuntimeState>;
  bounceStates?: Record<string, BouncePadRuntimeState>;
  pogoNodeStates?: Record<string, PogoNodeRuntimeState>;
  /** Persisted flags (talkedNpcs); gates NPCs with `requiresFlag` */
  npcFlags?: Set<string>;
  /** True while the merchant's shop panel is open */
  shopOpen?: boolean;
  /** Active poisonous green mist clouds in the arena */
  mistClouds?: MistCloudState[];
}

export interface BellRuntimeState {
  cooldownTimer: number;
  ringTimer: number; // expanding Seed-of-Life shockwave elapsed time
  ringMaxTime: number;
  swingAngle: number;
  swingVel: number;
}
