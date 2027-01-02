import type { AccessoryId, ActiveDialogue, ShopKeeper, EndReason, GamePhase, LoreTablet, PickupKind, RoomId, StarmakerChoice, WeaponId } from './world';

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
  towerExitIntroSeen?: boolean;
  crimsonGateExploded?: boolean;
  domeNpcMet?: boolean;
  domeWatcherKilled?: boolean;
  hasHarkenbell?: boolean;
  equippedWeapon?: WeaponId;
  /** Currency (Naureis coins) carried */
  naureis?: number;
  /** Owned cosmetic accessories */
  accessories?: AccessoryId[];
  equippedAccessory?: AccessoryId | null;
  bambooBossDefeated?: boolean;
  fleaBossDefeated?: boolean;
  fleaBossIntroSeen?: boolean;
  hasPoisonSabers?: boolean;
  // Act 2 main quest spine ("La nana que nadie canta") + El Coro de Plata + Beat 4 toll for Act 2.5
  act2Beat0Seen?: boolean;
  echoVoice?: boolean;
  echoStep?: boolean;
  echoSilence?: boolean;
  moonChoirDefeated?: boolean;
  moonChoirIntroSeen?: boolean;
  laNotaFound?: boolean;
  boatRecovered?: boolean;
  tideReaderReady?: boolean;
  aqueductGateOpened?: boolean;
  saltSeaReady?: boolean;
  /** Act 2's trial on the salt mirrors is heard: El Oidor de la Cuna lost his sentence */
  sovereignDefeated?: boolean;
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
    invulnerable?: boolean;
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
  sittingToInventory: boolean;
  hasSave: boolean;
  deathMessage: string;
  starTruthLevel: number; // 0..3 increases as player uncovers the truth of the false stars
  secretCount: number;
  starmakerChoice: StarmakerChoice;
  towerBossDefeated: boolean;
  activeBossIntro: boolean;
  /** True while the 3D Bell Knight execution/defeat cinematic is playing */
  activeBossOutro: boolean;
  activeDomeScene: boolean;
  domeSceneMode: 'dialogue' | 'execution';
  domeWatcherKilled: boolean;
  hasHarkenbell: boolean;
  equippedWeapon: WeaponId;
  /** True while the Act 1.5 "Ascent to La Atalaya" (or descent exit) 3D gate intro is playing */
  activeGateIntro: boolean;
  gateSceneMode: 'enter' | 'exit';
  crimsonGateExploded: boolean;
  naureis: number;
  accessories: AccessoryId[];
  equippedAccessory: AccessoryId | null;
  /** True while a merchant's shop panel is open */
  shopOpen: boolean;
  /** Whose stall is open (decides the stock shown) */
  shopKeeper: ShopKeeper;
  /** True while the pilgrim and the Explorer are soaking in a hot spring */
  soaking: boolean;
  bambooBossDefeated: boolean;
  fleaBossDefeated: boolean;
  activeMistFleaIntro: boolean;
  hasPoisonSabers: boolean;
  poisonCharge: number;
  poisonMaxCharge: number;
  poisonRechargePct: number;
  bossYellowPhase?: boolean;
  // Act 2 main quest & lunar choir progression
  act2Beat0Seen: boolean;
  echoVoice: boolean;
  echoStep: boolean;
  echoSilence: boolean;
  echoCount: number;
  moonChoirDefeated: boolean;
  activeMoonChoirIntro: boolean;
  laNotaFound: boolean;
  boatRecovered: boolean;
  tideReaderReady: boolean;
  aqueductGateOpened: boolean;
  saltSeaReady: boolean;
  sovereignDefeated: boolean;
  activeEchoBanner: {
    key: number;
    kicker: string;
    title: string;
    subtitle: string;
    tone: 'silver' | 'crimson' | 'jade';
  } | null;
}
