export type GamePhase = 'title' | 'intro' | 'playing' | 'paused' | 'gameover';

export type EndReason = 'victory' | 'defeat' | null;

export type MusicMood =
  | 'title'
  | 'town'
  | 'desert'
  | 'depths'
  | 'boss'
  | 'sanctuary'
  | 'observatory'
  | 'fungal'
  | 'tower'
  | 'towerBoss'
  | 'dome'
  | 'silence'
  | 'victory'
  | 'crimsonCaves'
  | 'cenote'
  | 'antCity'
  | 'moonCommune';

export type Biome =
  | 'town'
  | 'desert'
  | 'ruins'
  | 'ribs'
  | 'nest'
  | 'depths'
  | 'sanctuary'
  | 'sky'
  | 'fungal'
  | 'tower'
  | 'crimsonCaves'
  | 'cenote'
  | 'antCity'
  | 'moonCommune';

export type RoomId =
  | 'aldea_ceniza'
  | 'dunas_origen'
  | 'ruina_vigia'
  | 'puente_costillas'
  | 'camara_arana'
  | 'santuario_ojos'
  | 'cripta_olvidada'
  | 'fosa_sal'
  | 'pasaje_seda'
  | 'observatorio_roto'
  | 'nido_estelar'
  | 'osario_cordyceps'
  | 'invernadero_micelio'
  | 'atalaya_portal'
  | 'atalaya_vestibulo'
  | 'atalaya_ascenso'
  | 'atalaya_trono'
  | 'atalaya_cupula'
  | 'umbral_escarlata'
  | 'cuevas_carmesies'
  | 'galerias_vetas'
  | 'cenote_escarlata'
  | 'acueducto_sangre'
  | 'ciudad_hormigas'
  | 'barrio_canales'
  | 'santuario_hormiguero'
  | 'comun_lunar';

export type Direction = 'left' | 'right' | 'up' | 'down';

export type AbilityId = 'dash' | 'doubleJump' | 'wallCling';

export type EnemyKind =
  | 'crawler'
  | 'moth'
  | 'weaver'
  | 'sentinel'
  | 'acolyte'
  | 'chimeWisp'
  | 'crimsonGate'
  | 'crimsonBrute'
  | 'antZealot'
  | 'shieldAnt'
  | 'crystalMite'
  | 'cenoteSkimmer'
  | 'crystalScarab'
  | 'moonAcolyte';

export type WeaponId = 'greatsword' | 'harkenbell';

export type PickupKind =
  | 'maskShard'
  | 'vesselShard'
  | 'nailSeal'
  | 'relic'
  | 'dashShrine'
  | 'doubleJumpShrine'
  | 'harkenbell'
  | 'questCrystal';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Platform extends Rect {
  /**
   * 'silverstone' / 'silverledge' are La Atalaya's own floors;
   * 'crimsonstone' / 'mesostone' / 'antbridge' / 'crimsonbrick' serve Act 2 caves and the Mesoamerican ant city;
   * 'moonashlar' is the silvered masonry of Melchor's Común de la Luna.
   */
  kind:
    | 'obsidian'
    | 'basalt'
    | 'bone'
    | 'bridge'
    | 'silk'
    | 'silverstone'
    | 'silverledge'
    | 'crimsonstone'
    | 'mesostone'
    | 'antbridge'
    | 'crimsonbrick'
    | 'moonashlar';
  oneWay?: boolean;
  /** Optional cracked appearance hinting at hidden paths */
  hintGlow?: boolean;
}

export interface WaterZone extends Rect {
  id: string;
  kind: 'river' | 'cenote';
  /** Horizontal stream push speed in px/s for 'river' currents */
  flowVx?: number;
  flowVy?: number;
}

export interface BreakableWall extends Rect {
  id: string;
  hp: number;
  maxHp: number;
  orientation: 'vertical' | 'horizontal';
  requiresDownSlash?: boolean;
}

export interface SpikeHazard extends Rect {
  orientation: 'up' | 'down';
  pogoable: boolean;
}

export interface RoomExit extends Rect {
  id: string;
  targetRoom: RoomId;
  targetX: number;
  targetY: number;
  direction: Direction;
  requiresBossDefeated?: boolean;
  requiresTowerBossDefeated?: boolean;
  requiresCrimsonGateExploded?: boolean;
  gateId?: string;
}

export interface LoreTablet {
  id: string;
  x: number;
  y: number;
  title: string;
  subtitle: string;
  lines: string[];
  kind: 'stele' | 'echo' | 'monument' | 'reliquary' | 'brassLog' | 'starLoom' | 'bellAltar' | 'mesoStele';
}

export interface BellNode {
  id: string;
  x: number;
  y: number;
  radius: number;
  stunRadius: number;
  stunDuration: number;
  cooldown: number;
  /** Relative pitch multiplier (0.75..1.45) for harmonic carillon tones */
  pitch?: number;
  /** True if suspended from a chain above instead of resting on a stand */
  hanging?: boolean;
  chainTopY?: number;
}

export interface Brazier {
  id: string;
  x: number;
  y: number;
  name: string;
}

export interface PickupItem {
  id: string;
  x: number;
  y: number;
  kind: PickupKind;
  name: string;
  description: string;
  ability?: AbilityId;
  lore?: string[];
}

export interface ShortcutGate extends Rect {
  id: string;
  leverX: number;
  leverY: number;
  label: string;
  /** 'seedDoor' renders La Atalaya's great silver Seed-of-Life door instead of a portcullis */
  variant?: 'portcullis' | 'seedDoor';
}

export interface EnemySpawn {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  patrolMinX?: number;
  patrolMaxX?: number;
}

export type StarmakerChoice = 'none' | 'yes' | 'no' | 'what';

export type NpcVisualKind =
  | 'lastPilgrim'
  | 'firstPilgrim'
  | 'villagerDoor'
  | 'villagerSeamstress'
  | 'villagerSweeper'
  | 'villagerChild'
  | 'towerMadman'
  | 'antCitizen'
  | 'antZealot'
  | 'moonEngineer'
  | 'moonConvert';

export interface DialogueOption {
  id: string;
  label: string;
  tone?: 'normal' | 'warning' | 'curious';
  setsStarmakerChoice?: StarmakerChoice;
  nextLines: string[];
  nextSubtitle?: string;
  marksHostile?: boolean;
  recruitsExplorer?: boolean;
  recordsFlags?: string[];
  /** Grants side-quest completion reward when selected */
  completesQuest?: 'markQuest';
}

export type NpcAnimKind = 'idle' | 'surprised' | 'talking' | 'hostile' | 'silent';

export interface NpcAnimState {
  kind: NpcAnimKind;
  timer: number;
  triggeredSurprise?: boolean;
}

export interface NpcDef {
  id: string;
  name: string;
  title: string;
  x: number;
  y: number;
  facing: 1 | -1;
  visual: NpcVisualKind;
  special?: boolean;
  /** True when the NPC lives visibly inside an open house interior */
  interior?: boolean;
  /** True when this NPC can be recruited as a combat companion for 1 relic */
  isRecruitableExplorer?: boolean;
  /** True when interacting opens the full 3D Grand Dome dialogue scene */
  opensDomeScene?: boolean;
  /** First-time normal dialogue lines */
  introLines: string[];
  /** Repeat dialogue lines when not hostile */
  repeatLines: string[];
  /** Special gratitude dialogue spoken after defeating the spider boss */
  postBossLines?: string[];
  /** Cold/hostile lines if player admitted being a Starmaker */
  hostileLines: string[];
  /** Act 2: one-time lines reacting to Melchor's newborn moon faith, once the player has met him */
  moonLines?: string[];
  /** Optional branching choice shown at the end of introLines */
  question?: {
    options: DialogueOption[];
  };
  /** Custom interact prompt when hostile or silent */
  hostilePrompt?: string;
}

export interface ActiveDialogue {
  npcId: string;
  name: string;
  title: string;
  visual: NpcVisualKind;
  lines: string[];
  lineIndex?: number;
  options?: DialogueOption[];
  isHostile?: boolean;
  isSilent?: boolean;
}

export interface HouseDeco {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  variant:
    | 'inn'
    | 'cottage'
    | 'shack'
    | 'tower'
    | 'spire'
    | 'shellArch'
    | 'cathedral'
    | 'viaduct'
    | 'antCircular'
    | 'mesoPyramid'
    | 'aqueductArch';
  hasWarmLight?: boolean;
  /** True when the dwelling stands deserted with no inhabitant inside */
  empty?: boolean;
  doorX?: number;
  smokeX?: number;
}

export interface PropDeco {
  x: number;
  y: number;
  kind:
    | 'ribArch'
    | 'pillar'
    | 'brokenPillar'
    | 'banner'
    | 'hangingEye'
    | 'bonePile'
    | 'statue'
    | 'cocoon'
    | 'webStrand'
    | 'cairn'
    | 'lanternPost'
    | 'signpost'
    | 'marketStall'
    | 'bench'
    | 'fountain'
    | 'emptyTable'
    | 'hangingCage'
    | 'noticeBoard'
    | 'broomWall'
    | 'cordycepsHusk'
    | 'hangingCordyceps'
    | 'myceliumCluster'
    | 'brokenIncubator'
    | 'celestialOrrery'
    | 'observatoryDesk'
    | 'silverPillar'
    | 'seedRoseWindow'
    | 'silverCenser'
    | 'kneelingReliquary'
    | 'silverBellArch'
    | 'seedBanner'
    | 'distantFungalRoots'
    | 'domeTendril'
    | 'seedInlay'
    | 'wallHyphae'
    | 'hangingChain'
    | 'bellRack'
    | 'infectedHusk'
    | 'greatChain'
    | 'crimsonCrystal'
    | 'crimsonVein'
    | 'mesoSteleProp'
    | 'antBrazier'
    | 'aqueductSpout'
    | 'cenoteReed'
    | 'explodedAntHusk'
    | 'circularArch'
    | 'hangingLantern'
    | 'clayPots'
    | 'redBannerPole'
    | 'mesoColumn'
    | 'crystalClusterBig'
    | 'hangingRoots'
    | 'crimsonShrine'
    | 'moonProjector'
    | 'moonBanner'
    | 'moonChalk';
  scale?: number;
  flip?: boolean;
}

export interface RoomDef {
  id: RoomId;
  name: string;
  subtitle: string;
  biome: Biome;
  width: number;
  height: number;
  /** Grid coordinates for the hand-inked interconnected world map */
  mapX: number;
  mapY: number;
  mapW: number;
  mapH: number;
  isSecret?: boolean;
  isBossRoom?: boolean;
  isTown?: boolean;
  ambientLight: number; // 0..1 brightness bias
  starDensity: number;
  music: MusicMood;
  platforms: Platform[];
  breakableWalls: BreakableWall[];
  spikes: SpikeHazard[];
  exits: RoomExit[];
  loreTablets: LoreTablet[];
  braziers: Brazier[];
  pickups: PickupItem[];
  gates: ShortcutGate[];
  enemies: EnemySpawn[];
  props: PropDeco[];
  houses?: HouseDeco[];
  npcs?: NpcDef[];
  bells?: BellNode[];
  waterZones?: WaterZone[];
  bossKind?: 'spider' | 'bellKnight';
  bossSpawn?: { x: number; y: number; arenaMinX: number; arenaMaxX: number; floorY: number };
}
