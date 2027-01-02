import type { SoundEngine } from '../audio';
import type { BellRuntimeState } from '../renderer/types';
import type {
  AccessoryId,
  ActiveDialogue,
  BossState,
  ShopKeeper,
  BouncePadRuntimeState,
  CompanionState,
  CrumbleRuntimeState,
  EndReason,
  EnemyState,
  GamePhase,
  HudSnapshot,
  LoreTablet,
  MistCloudState,
  NpcAnimState,
  Particle,
  PlayerState,
  PogoNodeRuntimeState,
  ProjectileState,
  RoomDef,
  RoomId,
  StarmakerChoice,
  WeaponId,
} from '../types';

export const PARTICLE_POOL_SIZE = 220;

export type HudListener = (snapshot: HudSnapshot) => void;

export interface ControllerContext {
  audio: SoundEngine;
  phase: GamePhase;
  endReason: EndReason;
  room: RoomDef;
  player: PlayerState;
  enemies: EnemyState[];
  boss: BossState | null;
  projectiles: ProjectileState[];
  dashGhosts: { x: number; y: number; facing: 1 | -1; alpha: number }[];
  visitedRooms: Set<RoomId>;
  brokenWalls: Set<string>;
  collectedPickups: Set<string>;
  openedGates: Set<string>;
  readTablets: Set<string>;
  litBraziers: Set<string>;
  talkedNpcs: Set<string>;
  npcAnims: Record<string, NpcAnimState>;
  starmakerChoice: StarmakerChoice;
  bossDefeated: boolean;
  towerBossDefeated: boolean;
  towerBossIntroSeen: boolean;
  domeNpcMet: boolean;
  domeWatcherKilled: boolean;
  domeSceneMode: 'dialogue' | 'execution';
  hasHarkenbell: boolean;
  equippedWeapon: WeaponId;
  /** Persisted: the Act 1.5 gate intro cinematic has already played once */
  towerGateIntroSeen: boolean;
  towerExitIntroSeen: boolean;
  crimsonGateExploded: boolean;
  bambooBossDefeated: boolean;
  fleaBossDefeated: boolean;
  fleaBossIntroSeen: boolean;
  activeMistFleaIntro: boolean;
  hasPoisonSabers: boolean;
  mistClouds: MistCloudState[];
  act2Beat0Seen: boolean;
  echoVoice: boolean;
  echoStep: boolean;
  echoSilence: boolean;
  moonChoirDefeated: boolean;
  moonChoirIntroSeen: boolean;
  activeMoonChoirIntro: boolean;
  laNotaFound: boolean;
  boatRecovered: boolean;
  tideReaderReady: boolean;
  aqueductGateOpened: boolean;
  saltSeaReady: boolean;
  /** The trial on the salt mirrors is heard: El Oidor de la Cuna lost his sentence */
  sovereignDefeated: boolean;
  activeEchoBanner: HudSnapshot['activeEchoBanner'];
  echoBannerKey: number;
  gateSceneMode: 'enter' | 'exit';
  activeBossIntro: boolean;
  activeBossOutro: boolean;
  activeDomeScene: boolean;
  activeGateIntro: boolean;
  bellStates: Record<string, BellRuntimeState>;
  crumbleStates: Record<string, CrumbleRuntimeState>;
  bounceStates: Record<string, BouncePadRuntimeState>;
  pogoNodeStates?: Record<string, PogoNodeRuntimeState>;
  endingReached: boolean;
  elapsedSeconds: number;
  relicsFound: number;
  relicsSpent: number;
  explorerRecruited: boolean;
  companion: CompanionState | null;
  damageTaken: number;
  deathMessage: string;
  zoneBannerKey: number;
  hitstopTimer: number;
  shakeTrauma: number;
  defeatBeatTimer: number;
  projCounter: number;
  analogX: number;
  jumpWasHeld: boolean;
  activeLore: LoreTablet | null;
  activeDialogue: ActiveDialogue | null;
  activeDiscovery: HudSnapshot['activeDiscovery'];
  mapOpen: boolean;
  inventoryOpen: boolean;
  /** True while a merchant's shop panel is open (the world freezes meanwhile) */
  shopOpen: boolean;
  /** Naureis coins carried */
  naureis: number;
  /** Whose stall is open (Kenji in the Ciudad del Bambú, Kan elsewhere) */
  shopKeeper: ShopKeeper;
  /** Owned cosmetic accessories */
  accessories: Set<AccessoryId>;
  equippedAccessory: AccessoryId | null;
  /** Pre-soak positions to restore when the hot-spring dialogue ends (null = not soaking) */
  hotSpringReturn: {
    springId: string;
    playerX: number;
    playerY: number;
    explorerX: number;
    explorerY: number;
  } | null;
  hasSavedGame: boolean;
  nearbyInteractable: { x: number; y: number; label: string; action: () => void } | null;
  transition: {
    active: boolean;
    stage: 'out' | 'in';
    targetRoom: RoomId;
    targetX: number;
    targetY: number;
  } | null;
  isHeld: (...codes: string[]) => boolean;
  clearInputs: () => void;
  spawnParticle: (
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    life: number,
    color: string,
    gravity?: number,
    kind?: Particle['kind']
  ) => void;
  burstParticles: (
    x: number,
    y: number,
    count: number,
    color: string,
    speed?: number,
    gravity?: number,
    kind?: Particle['kind']
  ) => void;
  persistSave: () => void;
  emitHud: () => void;
  handlePlayerPostHit: () => void;
  triggerTowerBossIntro: () => void;
  finishTowerBossIntro: () => void;
  triggerTowerBossOutro: () => void;
  finishTowerBossOutro: () => void;
  triggerTowerGateIntro: () => void;
  finishTowerGateIntro: () => void;
  openDomeScene: (mode?: 'dialogue' | 'execution') => void;
  closeDomeScene: () => void;
  onDomeFatalStrike: () => void;
  finishDomeExecution: () => void;
  equipWeapon: (weapon: WeaponId) => void;
  equipAccessory: (id: AccessoryId | null) => void;
  triggerMistFleaIntro: () => void;
  finishMistFleaIntro: () => void;
  grantPoisonSabersRelic: () => void;
  onMoonChoirDefeated: () => void;
  /** The sentence fell: ÉL answered the stolen bell (shows the closing panel once) */
  onSovereignDefeated: () => void;
  triggerAct2Event: (
    event: 'echoVoice' | 'echoStep' | 'echoSilence' | 'tideReaderReady' | 'aqueductGateOpened' | 'saltSeaReady' | 'melchorBeat3' | 'ninoClimbed'
  ) => void;
  /** Shows the Coro's 3D observatory intro once per journey; completing/skipping begins the fight */
  triggerMoonChoirIntro: () => void;
  finishMoonChoirIntro: () => void;
  triggerEchoBanner: (event: 'beat0' | 'echoVoice' | 'echoStep' | 'echoSilence' | 'laNota' | 'feverHalted' | 'saltSeaReady') => void;
  enterActTwo: () => void;
}
