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
  | 'moonCommune'
  | 'moonStrings'
  | 'moonChoirBoss'
  | 'cenoteParkour'
  | 'bambooForest'
  | 'bambooCity'
  | 'beetleBoss'
  | 'mistFleaBoss'
  /** El Oidor de la Cuna — the court's score, Reborn-voiced, with the choir */
  | 'sovereignBoss';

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
  | 'moonCommune'
  | 'moonObservatory'
  | 'bathhouse'
  | 'bambooForest'
  | 'bambooCity'
  | 'mistSanctuary'
  /** The Mar de Sal: white salt mirrors under the true sky */
  | 'saltFlats';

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
  | 'comun_lunar'
  | 'barrio_cuerdas'
  | 'taller_hilos'
  | 'escalera_vigilia'
  | 'celda_oyentes'
  | 'ocular_mayor'
  | 'embarcadero_hundido'
  | 'casa_termas'
  | 'cenote_canales_altos'
  | 'cenote_gruta_verde'
  | 'bosque_bambu'
  | 'puertas_bambu'
  | 'ciudad_bambu'
  | 'foso_esmeralda'
  | 'galeria_raices_verdes'
  | 'camara_niebla_venenosa'
  | 'espejos_de_sal';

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
  | 'moonAcolyte'
  | 'loomAutomaton'
  | 'tuningMoth'
  | 'prismaticSentinel';

export type WeaponId = 'greatsword' | 'harkenbell' | 'poisonSabers';

export type PickupKind =
  | 'maskShard'
  | 'vesselShard'
  | 'nailSeal'
  | 'relic'
  | 'dashShrine'
  | 'doubleJumpShrine'
  | 'harkenbell'
  | 'poisonSabers'
  | 'questCrystal'
  /** Act 2 key item — the unsung half of the lullaby, left in the Moon Child */
  | 'laNota'
  /** Act 2 Beat 4 key item — boat recovered from Embarcadero Hundido */
  | 'boatKey'
  /** Ant-minted copper coin — the game's currency (amount is carried in `amount`) */
  | 'naurei';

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
    | 'moonashlar'
    | 'cedarwood'
    | 'bathstone'
    | 'mossystone'
    | 'bamboobridge'
    | 'japanesewood'
    | 'tatamistone'
    | 'sanctuaryStone'
    | 'moonWalkway'
    /** Crusted white salt of the Mar de Sal: a mirror when it is whole */
    | 'saltcrust';
  oneWay?: boolean;
  /** Optional cracked appearance hinting at hidden paths */
  hintGlow?: boolean;
  /** Optional unique ID for dynamic crumbling ledges */
  id?: string;
  /** If true, ledge shakes when stood on, crumbles, and regrows */
  crumble?: boolean;
  /** Seconds standing before crumble (default 0.55) */
  crumbleDelay?: number;
  /** Ground Y coordinate to draw vertical cedar/bamboo support stilts down to */
  supportsToY?: number;
  /** Optional vigil step label etched in chalk/brass (e.g. 1..27 on Escalera de Vigilia) */
  stepMark?: number;
  /** Optional counterweight moving platform metadata (Escalera de Vigilia) */
  isCounterweight?: boolean;
  counterweightRestY?: number;
  counterweightDropY?: number;
}

export interface BouncePad {
  id: string;
  x: number;
  y: number;
  w: number;
  /** Upward launch velocity (positive magnitude, e.g. 880) */
  power: number;
  /** Visual & audio style ('bamboo' default or 'lunarWire' elastic silver cable) */
  kind?: 'bamboo' | 'lunarWire';
}

export interface CrumbleRuntimeState {
  stage: 'solid' | 'shaking' | 'gone';
  timer: number;
}

export interface BouncePadRuntimeState {
  compress: number; // 0..1 spring compression flash
}

export interface LunarPogoNode {
  id: string;
  x: number;
  y: number;
  radius: number;
  /** Optional smooth sinusoidal travel */
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  phaseOffset?: number;
  /** Shared circuit ID: down-slashing all linked nodes opens matching 'harmonicSeal' gate */
  circuitId?: string;
  /** Musical pitch multiplier for ascending silver chord scale */
  pitch?: number;
}

export interface PogoNodeRuntimeState {
  x: number;
  y: number;
  bounce: number; // 0..1 pogo strike ripple flash
  activeTimer: number; // >0 while harmonized in circuit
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
  requiresBambooBossDefeated?: boolean;
  /** The Mar de Sal is crossed only once Zazil has readied the boat */
  requiresSaltSeaReady?: boolean;
  gateId?: string;
}

/** Interactable doorway that transitions between exterior and interior rooms when pressed */
export interface RoomDoor extends Rect {
  id: string;
  label: string;
  targetRoom: RoomId;
  targetX: number;
  targetY: number;
  /** Door that only opens once the boat is readied (the crossing to the Mar de Sal) */
  requiresSaltSeaReady?: boolean;
  /** Shown instead of travelling while the door is shut */
  shutLines?: string[];
}

export interface LoreTablet {
  id: string;
  x: number;
  y: number;
  title: string;
  subtitle: string;
  lines: string[];
  kind: 'stele' | 'echo' | 'monument' | 'reliquary' | 'brassLog' | 'starLoom' | 'bellAltar' | 'mesoStele' | 'bambooScroll' | 'lunarLectern';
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
  /** Currency units granted by a 'naurei' pickup */
  amount?: number;
}

export interface ShortcutGate extends Rect {
  id: string;
  leverX: number;
  leverY: number;
  label: string;
  /** 'seedDoor' for La Atalaya's Seed Door, 'harmonicSeal' for Lunar East pogo-circuit locks */
  variant?: 'portcullis' | 'seedDoor' | 'harmonicSeal';
  /** Circuit ID matching LunarPogoNodes that unseal a 'harmonicSeal' gate */
  circuitId?: string;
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
  | 'moonConvert'
  | 'moonChild'
  | 'antMerchant'
  | 'stagBeetle'
  | 'kabutoGuard'
  | 'beetleCitizen'
  | 'beetleTeaMaster'
  | 'beetleArtisan'
  | 'beetleChild'
  | 'beetleMerchant';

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
  /** Closes the dialogue and opens the merchant's shop */
  opensShop?: boolean;
  /** Starts the non-lethal honor duel against Kurokabu outside the Bamboo City gate */
  startsKabutoDuel?: boolean;
  /** Starts the mandatory El Coro de Plata boss fight in Ocular Mayor */
  startsMoonChoir?: boolean;
  /** Begins the trial against El Oidor de la Cuna on the salt mirrors */
  startsSovereign?: boolean;
  /** Grants an Act 2 Echo (voice | step | silence) or toll step; `ninoClimbed` = the Moon Child leaves for the Ocular */
  act2Event?:
    | 'echoVoice'
    | 'echoStep'
    | 'echoSilence'
    | 'tideReaderReady'
    | 'aqueductGateOpened'
    | 'saltSeaReady'
    | 'melchorBeat3'
    | 'ninoClimbed';
}

/** Cosmetic accessory sold by the merchants; drawn on the pilgrim, equipped from the inventory */
export type AccessoryId =
  | 'antennaCopper'
  | 'saltHat'
  | 'fireflyLantern'
  | 'ashCloak'
  | 'jadeMask'
  // Ciudad del Bambú (Mercader Kenji)
  | 'omamoriCharm'
  | 'bambooKasa'
  | 'koiSash'
  | 'chochinLantern'
  | 'kitsuneMask';

/** Merchants that keep a shop; each ware lists who sells it */
export type ShopKeeper = 'kan' | 'kenji';

export type AccessoryKind = 'Accesorio · Cabeza' | 'Accesorio · Espalda' | 'Accesorio · Manto' | 'Accesorio · Rostro' | 'Accesorio · Cintura';

export type FoodId = 'saltBread' | 'vetHoneyRoll' | 'ashBroth' | 'bambooDango' | 'bambooTea' | 'takenokoBowl';

export interface AccessoryDef {
  id: AccessoryId;
  name: string;
  kind: AccessoryKind;
  price: number;
  /** Whose stall carries it (`both` = caravan goods stocked by Kan and Kenji alike) */
  soldBy: ShopKeeper | 'both';
  description: string;
  lore: string;
}

/** A paid hot spring: the pilgrim and the Explorer soak together */
export interface HotSpringDef {
  id: string;
  name: string;
  /** Horizontal centre and ground line of the stone basin */
  x: number;
  y: number;
  w: number;
  /** World y of the steaming water surface inside the basin */
  waterY: number;
  cost: number;
  /** Sitting spots (player left edge / explorer centre) for the soak scene */
  seatPlayerX: number;
  seatExplorerX: number;
  /** True when recessed inside the indoor bathhouse mini-zone */
  indoor?: boolean;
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
  /** NPC is hidden and cannot be talked to until this flag lives in `talkedNpcs` */
  requiresFlag?: string;
  /** NPC leaves (hidden, not talkable) once this flag lives in `talkedNpcs` */
  hidesWithFlag?: string;
  /** NPC steps aside while the room's boss fight is running (its ally sprite takes over) */
  hideWhileBossFight?: boolean;
  /** Merchant: talking offers the shop (food + accessories paid in Naureis) */
  isMerchant?: boolean;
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
    | 'aqueductArch'
    | 'bathhouse'
    | 'moonWorkshop'
    | 'moonCell'
    | 'moonWindingTower'
    | 'dockShack'
    | 'jpGatehouse'
    | 'jpTeahouse'
    | 'jpMachiya'
    | 'jpPagoda'
    | 'jpWorkshop';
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
    | 'antMarketStall'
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
    | 'moonChalk'
    | 'bambooPlanter'
    | 'bambooSpout'
    | 'toriiGate'
    | 'stoneLantern'
    | 'bambooGrove'
    | 'shishiOdoshi'
    | 'norenArch'
    | 'chochinString'
    | 'teaCart'
    | 'sakuraTree'
    | 'bambooFence'
    | 'carpBanner'
    | 'weaponRack'
    | 'woodBridgeRail'
    | 'cenoteWaterfall'
    | 'cenoteLily'
    | 'bambooScrollBoard'
    | 'indigoClothRack'
    | 'dangoStall'
    | 'lanternPole'
    | 'sakeBarrels'
    | 'teaBench'
    | 'crimsonCaveCrystal'
    | 'koiBridge'
    | 'hangingMossCurtain'
    | 'bonsaiStand'
    | 'woodenArchBridge'
    | 'silverWireReel'
    | 'silverSpool'
    | 'watchStepChime'
    | 'sunkenBoat'
    | 'silenceBowl'
    | 'brokenMoonProjector'
    | 'silverRopeScaffold'
    | 'condenserColumn'
    | 'draftingTable'
    | 'brassAstrolabe'
    | 'relayDish'
    | 'tubeLamp'
    | 'controlConsole'
    | 'tuningReel'
    | 'lunarCableDrain'
    | 'lunarChalkMark'
    | 'vitrineCase'
    | 'copperLantern'
    | 'lunarMast';
  id?: string;
  orderIndex?: number;
  /** lunarMast: roof points (relative to the mast's foot) its silver threads are strung to */
  threadAnchors?: [number, number][];
  scale?: number;
  flip?: boolean;
  /** Optional extra height for lanternPole / hangingMossCurtain / woodenArchBridge span width */
  height?: number;
  width?: number;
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
  /** Optional interactable building doorways */
  doors?: RoomDoor[];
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
  /** Paid hot springs where the pilgrim and the Explorer soak together */
  hotSprings?: HotSpringDef[];
  /** Elastic bamboo drum / silver cable bounce pads for Act 2 parkour */
  bouncePads?: BouncePad[];
  /** Suspended Lunar tuning-fork resonators activated strictly by down-slash pogo */
  pogoNodes?: LunarPogoNode[];
  bossKind?: 'spider' | 'bellKnight' | 'kabutoWarden' | 'mistFlea' | 'moonChoir' | 'sovereign';
  bossSpawn?: { x: number; y: number; arenaMinX: number; arenaMaxX: number; floorY: number };
}
