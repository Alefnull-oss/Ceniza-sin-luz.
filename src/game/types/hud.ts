import type { ActiveDialogue, EndReason, GamePhase, LoreTablet, PickupKind, RoomId, StarmakerChoice } from './world';

export interface SaveData {
  version: number;
  roomId: RoomId;
  checkpointRoom: RoomId;
  checkpointX: number;
  checkpointY: number;
  maxHp: number;
  maxLucidez: number;
  nailDamage: number;
  hasDash: boolean;
  hasDoubleJump: boolean;
  visitedRooms: RoomId[];
  brokenWalls: string[];
  collectedPickups: string[];
  openedGates: string[];
  readTablets: string[];
  litBraziers: string[];
  bossDefeated: boolean;
  elapsedSeconds: number;
  relicsFound: number;
  damageTaken: number;
  endingReached: boolean;
  starmakerChoice?: StarmakerChoice;
  talkedNpcs?: string[];
  explorerRecruited?: boolean;
  relicsSpent?: number;
  towerBossDefeated?: boolean;
  towerBossIntroSeen?: boolean;
  towerGateIntroSeen?: boolean;
  domeNpcMet?: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  endReason: EndReason;
  hp: number;
  maxHp: number;
  lucidez: number;
  maxLucidez: number;
  nailDamage: number;
  hasDash: boolean;
  hasDoubleJump: boolean;
  healingProgress: number;
  isGrounded: boolean;
  isWallSliding: boolean;
  isDiving: boolean;
  isRolling: boolean;
  dashCooldownPct: number;
  roomId: RoomId;
  roomName: string;
  roomSubtitle: string;
  isSecretRoom: boolean;
  visitedRooms: RoomId[];
  totalRooms: number;
  litBraziers: string[];
  collectedPickups: string[];
  readTablets: string[];
  relicsFound: number;
  relicsSpent: number;
  availableRelics: number;
  totalRelics: number;
  explorerRecruited: boolean;
  tabletsReadCount: number;
  totalTablets: number;
  bossDefeated: boolean;
  bossHud: {
    visible: boolean;
    name: string;
    title: string;
    hp: number;
    maxHp: number;
    displayHp: number;
    phase: 1 | 2;
  };
  interactPrompt: string | null;
  activeLore: LoreTablet | null;
  activeDialogue: ActiveDialogue | null;
  activeDiscovery: {
    title: string;
    subtitle: string;
    description: string;
    kind: PickupKind;
  } | null;
  zoneBannerKey: number;
  elapsedSeconds: number;
  damageTaken: number;
  muted: boolean;
  mapOpen: boolean;
  inventoryOpen: boolean;
  hasSave: boolean;
  deathMessage: string;
  starTruthLevel: number; // 0..3 increases as player uncovers the truth of the false stars
  secretCount: number;
  starmakerChoice: StarmakerChoice;
  towerBossDefeated: boolean;
  activeBossIntro: boolean;
  activeDomeScene: boolean;
  /** True while the Act 1.5 "Ascent to La Atalaya" 3D gate intro is playing */
  activeGateIntro: boolean;
}
