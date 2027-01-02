import { SoundEngine } from './audio';
import {
  syncCompanionForRoom,
  updateCompanion,
} from './controller/companionSystem';
import {
  spawnEnemiesForRoom,
  updateBoss,
  updateEnemies,
  updateProjectiles,
} from './controller/enemySystem';
import { countAct2Echoes, getEchoBanner, isSaltSeaCrossingReady, type EchoEvent } from './act2Progress';
import { CHOIR_BROKEN_FLAG, CHOIR_INTRO_LORE, CHOIR_WAKE_LORE } from './world/choirLore';
import { triggerKabutoDuel } from './controller/kabutoBossSystem';
import { startMistFleaFight } from './controller/mistFleaBossSystem';
import { startMoonChoirFight } from './controller/moonChoirBossSystem';
import { getSovereignSentencePanel, startSovereignFight } from './controller/sovereignBossSystem';
import { InputManager, type TouchAction } from './controller/inputManager';
import { ParticlePool } from './controller/particlePool';
import { updateCloak, updatePlayerState } from './controller/playerSystem';
import {
  buildHudSnapshot,
  peekSavedGame,
  persistGameSave,
} from './controller/saveManager';
import {
  type ControllerContext,
  type HudListener,
} from './controller/types';
import {
  checkExits,
  updateInteractables,
  updatePickups,
} from './controller/worldInteractions';
import {
  PHYSICS,
  computeStarTruthLevel,
  createBossState,
  createInitialPlayer,
} from './physics';
import { GameRenderer } from './renderer';
import type { BellRuntimeState } from './renderer/types';
import type {
  AccessoryId,
  ActiveDialogue,
  ShopKeeper,
  BossState,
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
  PlayerState,
  PogoNodeRuntimeState,
  ProjectileState,
  RoomDef,
  RoomId,
  StarmakerChoice,
  WeaponId,
} from './types';
import { WORLD_ROOMS, getRoom } from './world';

export type { HudListener } from './controller/types';
import { ACCESSORIES, FOOD, accessorySoldBy, foodSoldBy, type FoodDef } from './world/accessories';
import { FLEA_AVATAR_RESPECT_FLAG, FLEA_AVATAR_RESPECT_LORE } from './world/fleaLore';
import {
  SOVEREIGN_AUDIENCE_IDS,
  SOVEREIGN_CLOSING_LORE,
  SOVEREIGN_DEATH_MESSAGE,
  SOVEREIGN_DISCOVERY,
  SOVEREIGN_HEARD_FLAG,
} from './world/sovereignLore';
import { endHotSpring } from './controller/services';

export class GameController implements ControllerContext {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer = new GameRenderer();
  public audio = new SoundEngine();
  private onHudUpdate: HudListener;

  private rafId: number | null = null;
  private lastTs = 0;
  private time = 0;
  public hitstopTimer = 0;
  public shakeTrauma = 0;

  public phase: GamePhase = 'title';
  public endReason: EndReason = null;
  public room: RoomDef = getRoom('aldea_ceniza');
  public player: PlayerState = createInitialPlayer(340, 645);
  public enemies: EnemyState[] = [];
  public boss: BossState | null = null;
  public projectiles: ProjectileState[] = [];
  private particlePool = new ParticlePool();
  public dashGhosts: { x: number; y: number; facing: 1 | -1; alpha: number }[] = [];

  public visitedRooms = new Set<RoomId>(['aldea_ceniza']);
  public brokenWalls = new Set<string>();
  public collectedPickups = new Set<string>();
  public openedGates = new Set<string>();
  public readTablets = new Set<string>();
  public litBraziers = new Set<string>(['brazier_aldea']);
  public talkedNpcs = new Set<string>();
  public npcAnims: Record<string, NpcAnimState> = {};
  public starmakerChoice: StarmakerChoice = 'none';
  public bossDefeated = false;
  public towerBossDefeated = false;
  public towerBossIntroSeen = false;
  public towerGateIntroSeen = false;
  public towerExitIntroSeen = false;
  public crimsonGateExploded = false;
  public bambooBossDefeated = false;
  public fleaBossDefeated = false;
  public fleaBossIntroSeen = false;
  public activeMistFleaIntro = false;
  public hasPoisonSabers = false;
  public mistClouds: MistCloudState[] = [];
  public act2Beat0Seen = false;
  public echoVoice = false;
  public echoStep = false;
  public echoSilence = false;
  public moonChoirDefeated = false;
  public moonChoirIntroSeen = false;
  public activeMoonChoirIntro = false;
  public laNotaFound = false;
  public boatRecovered = false;
  public tideReaderReady = false;
  public aqueductGateOpened = false;
  public saltSeaReady = false;
  public sovereignDefeated = false;
  public activeEchoBanner: HudSnapshot['activeEchoBanner'] = null;
  public echoBannerKey = 0;
  private echoBannerTimer = 0;
  /** Banner waiting for the room's own title card to leave the shared slot */
  private pendingEchoBanner: HudSnapshot['activeEchoBanner'] = null;
  private echoBannerDelay = 0;
  private zoneBannerAge = 99;
  public gateSceneMode: 'enter' | 'exit' = 'enter';
  public domeNpcMet = false;
  public domeWatcherKilled = false;
  public domeSceneMode: 'dialogue' | 'execution' = 'dialogue';
  public hasHarkenbell = false;
  public equippedWeapon: WeaponId = 'greatsword';
  public activeBossIntro = false;
  public activeBossOutro = false;
  public activeDomeScene = false;
  public activeGateIntro = false;
  public bellStates: Record<string, BellRuntimeState> = {};
  public crumbleStates: Record<string, CrumbleRuntimeState> = {};
  public bounceStates: Record<string, BouncePadRuntimeState> = {};
  public pogoNodeStates: Record<string, PogoNodeRuntimeState> = {};
  public endingReached = false;

  public elapsedSeconds = 0;
  public relicsFound = 0;
  public relicsSpent = 0;
  public explorerRecruited = false;
  public companion: CompanionState | null = null;
  /** Naureis coins carried, the game's currency */
  public naureis = 0;
  public accessories = new Set<AccessoryId>();
  public equippedAccessory: AccessoryId | null = null;
  public shopOpen = false;
  public shopKeeper: ShopKeeper = 'kan';
  public hotSpringReturn: ControllerContext['hotSpringReturn'] = null;
  private hotSpringSteamTimer = 0;
  public damageTaken = 0;
  public deathMessage = 'La ceniza reclama tu manto rojo.';
  public zoneBannerKey = 1;

  public activeLore: LoreTablet | null = null;
  public activeDialogue: ActiveDialogue | null = null;
  public activeDiscovery: HudSnapshot['activeDiscovery'] = null;
  /** Card waiting for the Avatar's speech to be dismissed */
  public queuedDiscovery: HudSnapshot['activeDiscovery'] = null;
  /** Seconds left before the Oidor's closing panel opens: he kneels first, on screen */
  public sovereignClosingTimer = 0;
  public mapOpen = false;
  public inventoryOpen = false;
  public nearbyInteractable: { x: number; y: number; label: string; action: () => void } | null = null;

  private cameraX = 0;
  private cameraY = 0;
  private viewW = 1280;
  private viewH = 720;

  private fadeAlpha = 0;
  public transition: {
    active: boolean;
    stage: 'out' | 'in';
    targetRoom: RoomId;
    targetX: number;
    targetY: number;
  } | null = null;

  private inputManager: InputManager;
  public analogX = 0;
  public jumpWasHeld = false;
  public projCounter = 0;
  private hudSyncTimer = 0;
  private resizeObserver: ResizeObserver | null = null;
  public hasSavedGame = false;
  public defeatBeatTimer = 0;
  private introPurpose: 'start' | 'replay' = 'start';
  private fungalSporeTimer = 0;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: HudListener) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.ctx = context;
    this.onHudUpdate = onHudUpdate;

    this.inputManager = new InputManager(canvas, this, {
      toggleMute: () => this.toggleMute(),
      startNewGame: () => this.beginIntro('start'),
      dismissOverlays: () => this.dismissOverlays(),
      advanceDialogue: () => this.advanceDialogue(),
      closeMap: () => {
        this.mapOpen = false;
        this.emitHud();
      },
      closeInventory: () => {
        this.closeInventory();
      },
      closeShop: () => this.closeShop(),
      pauseGame: () => this.pauseGame(),
      resumeGame: () => this.resumeGame(),
      toggleMap: () => this.toggleMap(),
      toggleInventory: () => this.toggleInventory(),
      retryFromCheckpoint: () => this.retryFromCheckpoint(),
    });

    this.hasSavedGame = peekSavedGame() !== null;
    this.loadRoom('aldea_ceniza', 355, 645, true);
    this.syncBodyState();
    this.inputManager.bind();
    this.resizeObserver = new ResizeObserver(() => this.updateCanvasSize());
    if (this.canvas.parentElement) {
      this.resizeObserver.observe(this.canvas.parentElement);
    }
    this.updateCanvasSize();

    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room') as RoomId | null;
    if (params.get('autostart') === '1') {
      if (roomParam && WORLD_ROOMS[roomParam]) {
        this.startNewGame(roomParam, false);
      } else {
        this.startNewGame('aldea_ceniza', false);
      }
    } else {
      this.emitHud();
    }

    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private updateCanvasSize(): void {
    const parent = this.canvas.parentElement;
    const rect = parent ? parent.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.viewW = Math.max(320, Math.round(rect.width));
    this.viewH = Math.max(240, Math.round(rect.height));
    this.canvas.width = Math.round(this.viewW * dpr);
    this.canvas.height = Math.round(this.viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public clearInputs = (): void => {
    this.inputManager.clear();
  };

  public setAnalogMove(x: number): void {
    this.inputManager.setAnalogMove(x);
  }

  public setTouchInput(action: TouchAction, pressed: boolean): void {
    this.inputManager.setTouchInput(action, pressed);
  }

  public isHeld = (...codes: string[]): boolean => {
    return this.inputManager.isHeld(...codes);
  };

  public persistSave = (): void => {
    if (persistGameSave(this)) {
      this.hasSavedGame = true;
    }
  };

  public beginIntro(purpose: 'start' | 'replay' = 'start'): void {
    this.audio.unlock();
    this.clearInputs();
    (document.activeElement as HTMLElement | null)?.blur?.();
    this.introPurpose = purpose;
    this.phase = 'intro';
    this.syncBodyState();
    this.audio.setIntroMusicOverride(true);
    this.audio.setWindLevel(0.11, 0.9);
    this.emitHud();
  }

  public finishIntro(): void {
    if (this.phase !== 'intro') return;
    this.audio.setIntroMusicOverride(false);
    if (this.introPurpose === 'replay') {
      this.returnToTitle();
      this.audio.setWindLevel(0.06, 1.0);
    } else {
      this.startNewGame('aldea_ceniza', true);
    }
  }

  public startNewGame(startRoom: RoomId = 'aldea_ceniza', fromUserGesture = true): void {
    if (fromUserGesture) this.audio.unlock();
    this.clearInputs();
    (document.activeElement as HTMLElement | null)?.blur?.();

    this.visitedRooms = new Set<RoomId>([startRoom]);
    this.brokenWalls.clear();
    this.collectedPickups.clear();
    this.openedGates.clear();
    this.readTablets.clear();
    this.litBraziers = new Set<string>(['brazier_aldea', 'brazier_origen']);
    this.talkedNpcs.clear();
    this.starmakerChoice = 'none';
    this.bossDefeated = false;
    this.towerBossDefeated = false;
    this.towerBossIntroSeen = false;
    this.towerGateIntroSeen = false;
    this.towerExitIntroSeen = false;
    this.crimsonGateExploded = false;
    this.bambooBossDefeated = false;
    this.fleaBossDefeated = false;
    this.fleaBossIntroSeen = false;
    this.activeMistFleaIntro = false;
    this.hasPoisonSabers = false;
    this.mistClouds = [];
    this.act2Beat0Seen = false;
    this.echoVoice = false;
    this.echoStep = false;
    this.echoSilence = false;
    this.moonChoirDefeated = false;
    this.moonChoirIntroSeen = false;
    this.activeMoonChoirIntro = false;
    this.laNotaFound = false;
    this.boatRecovered = false;
    this.tideReaderReady = false;
    this.aqueductGateOpened = false;
    this.saltSeaReady = false;
    this.sovereignDefeated = false;
    this.activeEchoBanner = null;
    this.echoBannerTimer = 0;
    this.pendingEchoBanner = null;
    this.echoBannerDelay = 0;
    this.zoneBannerAge = 99;
    this.gateSceneMode = 'enter';
    this.domeNpcMet = false;
    this.domeWatcherKilled = false;
    this.domeSceneMode = 'dialogue';
    this.hasHarkenbell = false;
    this.equippedWeapon = 'greatsword';
    this.activeBossIntro = false;
    this.activeBossOutro = false;
    this.activeDomeScene = false;
    this.activeGateIntro = false;
    this.endingReached = false;
    this.elapsedSeconds = 0;
    this.relicsFound = 0;
    this.relicsSpent = 0;
    this.explorerRecruited = false;
    this.companion = null;
    this.naureis = 0;
    this.accessories = new Set<AccessoryId>();
    this.equippedAccessory = null;
    this.shopOpen = false;
    this.hotSpringReturn = null;
    this.damageTaken = 0;
    this.endReason = null;
    this.activeLore = null;
    this.activeDialogue = null;
    this.activeDiscovery = null;
    this.queuedDiscovery = null;
    this.sovereignClosingTimer = 0;
    this.audio.setDialogueDuck(false);
    this.mapOpen = false;
    this.inventoryOpen = false;
    this.transition = null;
    this.fadeAlpha = 0.7;

    const spawnX =
      startRoom === 'camara_arana'
        ? 240
        : startRoom === 'aldea_ceniza'
          ? 355
          : startRoom === 'atalaya_trono'
            ? 145
            : startRoom === 'atalaya_cupula'
              ? 790
              : startRoom === 'atalaya_ascenso'
                ? 110
                : 300;
    const spawnY = startRoom === 'atalaya_cupula' ? 625 : startRoom === 'atalaya_ascenso' ? 810 : 645;
    this.player = createInitialPlayer(spawnX, spawnY);
    if (startRoom === 'aldea_ceniza') {
      this.player.checkpointRoom = 'aldea_ceniza';
      this.player.checkpointX = 2360;
      this.player.checkpointY = 645;
    } else if (startRoom === 'camara_arana') {
      this.player.hasDash = true;
      this.player.checkpointRoom = 'puente_costillas';
      this.player.checkpointX = 1640;
      this.player.checkpointY = 605;
    } else if (startRoom.startsWith('atalaya_')) {
      this.player.hasDash = true;
      this.player.hasDoubleJump = true;
      this.bossDefeated = true;
      if (startRoom === 'atalaya_trono') {
        this.player.checkpointRoom = 'atalaya_ascenso';
        this.player.checkpointX = 2320;
        this.player.checkpointY = 680;
        this.litBraziers.add('brazier_atalaya_trono');
      } else {
        this.player.checkpointRoom = startRoom;
        this.player.checkpointX = spawnX;
        this.player.checkpointY = spawnY;
      }
    }
    this.loadRoom(startRoom, spawnX, spawnY, true);
    if (this.boss && startRoom === 'camara_arana') {
      this.boss.active = true;
      this.audio.playBossShriek(false);
    }

    this.phase = 'playing';
    this.syncBodyState();
    this.audio.setMood(this.room.music);
    this.emitHud();
  }

  public continueSavedGame(): void {
    const save = peekSavedGame();
    if (!save) {
      this.startNewGame();
      return;
    }
    this.audio.unlock();
    this.clearInputs();
    (document.activeElement as HTMLElement | null)?.blur?.();

    this.visitedRooms = new Set<RoomId>(save.visitedRooms);
    this.brokenWalls = new Set(save.brokenWalls);
    this.collectedPickups = new Set(save.collectedPickups);
    this.openedGates = new Set(save.openedGates);
    this.readTablets = new Set(save.readTablets);
    this.litBraziers = new Set(save.litBraziers);
    this.talkedNpcs = new Set(save.talkedNpcs ?? []);
    this.starmakerChoice = save.starmakerChoice ?? 'none';
    this.bossDefeated = save.bossDefeated;
    this.towerBossDefeated = Boolean(save.towerBossDefeated);
    this.towerBossIntroSeen = Boolean(save.towerBossIntroSeen);
    this.towerGateIntroSeen = Boolean(save.towerGateIntroSeen);
    this.towerExitIntroSeen = Boolean(save.towerExitIntroSeen);
    this.crimsonGateExploded = Boolean(save.crimsonGateExploded);
    this.bambooBossDefeated = Boolean(save.bambooBossDefeated);
    this.fleaBossDefeated = Boolean(save.fleaBossDefeated);
    this.fleaBossIntroSeen = Boolean(save.fleaBossIntroSeen);
    this.activeMistFleaIntro = false;
    this.hasPoisonSabers = Boolean(save.hasPoisonSabers);
    this.mistClouds = [];
    this.act2Beat0Seen = Boolean(save.act2Beat0Seen);
    this.echoVoice = Boolean(save.echoVoice);
    this.echoStep = Boolean(save.echoStep);
    this.echoSilence = Boolean(save.echoSilence);
    this.moonChoirDefeated = Boolean(save.moonChoirDefeated);
    this.moonChoirIntroSeen = Boolean(save.moonChoirIntroSeen);
    this.activeMoonChoirIntro = false;
    this.laNotaFound = Boolean(save.laNotaFound);
    this.boatRecovered = Boolean(save.boatRecovered);
    this.tideReaderReady = Boolean(save.tideReaderReady);
    this.aqueductGateOpened = Boolean(save.aqueductGateOpened);
    this.saltSeaReady = Boolean(save.saltSeaReady);
    this.sovereignDefeated = Boolean(save.sovereignDefeated);
    this.activeEchoBanner = null;
    this.echoBannerTimer = 0;
    this.pendingEchoBanner = null;
    this.echoBannerDelay = 0;
    this.zoneBannerAge = 99;
    this.gateSceneMode = 'enter';
    this.domeNpcMet = Boolean(save.domeNpcMet);
    this.domeWatcherKilled = Boolean(save.domeWatcherKilled);
    this.domeSceneMode = 'dialogue';
    this.hasHarkenbell = Boolean(save.hasHarkenbell);
    this.equippedWeapon =
      save.equippedWeapon === 'harkenbell' && this.hasHarkenbell
        ? 'harkenbell'
        : save.equippedWeapon === 'poisonSabers' && this.hasPoisonSabers
          ? 'poisonSabers'
          : 'greatsword';
    this.activeBossIntro = false;
    this.activeBossOutro = false;
    this.activeDomeScene = false;
    this.activeGateIntro = false;
    this.endingReached = save.endingReached;
    this.elapsedSeconds = save.elapsedSeconds;
    this.relicsFound = save.relicsFound;
    this.relicsSpent = save.relicsSpent ?? 0;
    this.explorerRecruited = Boolean(save.explorerRecruited);
    this.naureis = save.naureis ?? 0;
    this.accessories = new Set<AccessoryId>(save.accessories ?? []);
    this.equippedAccessory =
      save.equippedAccessory && this.accessories.has(save.equippedAccessory) ? save.equippedAccessory : null;
    this.shopOpen = false;
    this.hotSpringReturn = null;
    this.damageTaken = save.damageTaken;

    this.player = createInitialPlayer(save.checkpointX, save.checkpointY);
    this.player.equippedAccessory = this.equippedAccessory;
    this.player.maxHp = save.maxHp;
    this.player.hp = save.maxHp;
    this.player.maxLucidez = save.maxLucidez;
    this.player.nailDamage = save.nailDamage;
    this.player.hasDash = save.hasDash;
    this.player.hasDoubleJump = save.hasDoubleJump;
    this.player.hasHarkenbell = this.hasHarkenbell;
    this.player.hasPoisonSabers = this.hasPoisonSabers;
    this.player.equippedWeapon = this.equippedWeapon;
    this.player.checkpointRoom = save.checkpointRoom;
    this.player.checkpointX = save.checkpointX;
    this.player.checkpointY = save.checkpointY;

    this.endReason = null;
    this.activeLore = null;
    this.activeDialogue = null;
    this.activeDiscovery = null;
    this.queuedDiscovery = null;
    this.sovereignClosingTimer = 0;
    this.audio.setDialogueDuck(false);
    this.mapOpen = false;
    this.inventoryOpen = false;
    this.loadRoom(save.checkpointRoom, save.checkpointX, save.checkpointY, true);
    this.phase = 'playing';
    this.syncBodyState();
    this.audio.setMood(this.room.music);
    this.triggerAct2Beat0(this.player.x + 18, this.player.y + 12);
    this.emitHud();
  }

  public retryFromCheckpoint(): void {
    this.audio.unlock();
    this.clearInputs();
    (document.activeElement as HTMLElement | null)?.blur?.();
    this.endReason = null;
    this.activeLore = null;
    this.activeDialogue = null;
    this.activeDiscovery = null;
    this.queuedDiscovery = null;
    this.sovereignClosingTimer = 0;
    this.audio.setDialogueDuck(false);
    this.mapOpen = false;
    this.inventoryOpen = false;
    this.player.hp = this.player.maxHp;
    this.player.lucidez = Math.max(33, this.player.lucidez);
    this.player.invulnTimer = 1.0;
    this.player.vx = 0;
    this.player.vy = 0;
    this.loadRoom(this.player.checkpointRoom, this.player.checkpointX, this.player.checkpointY, true);
    this.phase = 'playing';
    this.syncBodyState();
    this.audio.setMood(this.room.music);
    this.triggerAct2Beat0(this.player.x + 18, this.player.y + 12);
    this.emitHud();
  }

  public pauseGame(): void {
    if (this.phase !== 'playing') return;
    if (this.shopOpen) {
      this.closeShop();
      return;
    }
    this.phase = 'paused';
    this.clearInputs();
    this.syncBodyState();
    this.emitHud();
  }

  public resumeGame(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.clearInputs();
    (document.activeElement as HTMLElement | null)?.blur?.();
    this.syncBodyState();
    this.emitHud();
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.endReason = null;
    this.activeLore = null;
    this.activeDialogue = null;
    this.activeDiscovery = null;
    this.queuedDiscovery = null;
    this.activeBossIntro = false;
    this.activeBossOutro = false;
    this.activeDomeScene = false;
    this.activeGateIntro = false;
    this.activeMistFleaIntro = false;
    this.activeMoonChoirIntro = false;
    this.mistClouds = [];
    this.gateSceneMode = 'enter';
    this.audio.setDialogueDuck(false);
    this.mapOpen = false;
    this.inventoryOpen = false;
    this.shopOpen = false;
    this.player.soaking = false;
    this.hotSpringReturn = null;
    this.companion = null;
    this.clearInputs();
    this.loadRoom('aldea_ceniza', 480, 645, true);
    this.syncBodyState();
    this.audio.setMood('title');
    this.emitHud();
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.toggleMute();
    this.emitHud();
  }

  public toggleMap(): void {
    if (this.shopOpen) return;
    this.mapOpen = !this.mapOpen;
    if (this.mapOpen) {
      this.inventoryOpen = false;
      if (this.player.sitState !== 'none') {
        this.player.sitState = 'none';
        this.player.sitTimer = 0;
      }
    }
    this.clearInputs();
    this.emitHud();
  }

  public closeInventory(): void {
    if (this.inventoryOpen) {
      this.inventoryOpen = false;
      this.player.sitState = 'standingUp';
      this.player.sitTimer = 0;
      this.player.squashX = 0.9;
      this.player.squashY = 1.1;
      this.clearInputs();
      this.emitHud();
      return;
    }
    if (this.player.sitState === 'waiting' || this.player.sitState === 'sittingDown') {
      this.player.sitState = 'standingUp';
      this.player.sitTimer = 0;
      this.clearInputs();
      this.emitHud();
    }
  }

  public toggleInventory(): void {
    if (this.phase !== 'playing' || this.shopOpen) return;
    if (this.inventoryOpen) {
      this.closeInventory();
      return;
    }
    if (this.player.sitState === 'waiting' || this.player.sitState === 'sittingDown') {
      this.closeInventory();
      return;
    }
    if (
      this.activeLore ||
      this.activeDialogue ||
      this.activeDiscovery ||
      this.transition ||
      this.defeatBeatTimer > 0
    ) {
      return;
    }

    this.mapOpen = false;
    this.clearInputs();
    this.player.healing = false;
    this.player.healTimer = 0;
    this.player.crouching = false;
    this.player.slashTimer = 0;
    this.player.dashTimer = 0;
    this.player.rollTimer = 0;
    this.player.diveActive = false;
    this.player.sitTimer = 0;

    if (this.player.grounded) {
      this.player.sitState = 'sittingDown';
      this.audio.playFootstep(0.14);
      this.burstParticles(
        this.player.x + this.player.w / 2,
        this.player.y + this.player.h,
        5,
        '#8f8984',
        60,
        140,
        'dust'
      );
    } else {
      this.player.sitState = 'waiting';
    }
    this.emitHud();
  }

  public advanceDialogue(): void {
    if (!this.activeDialogue) return;
    const curIndex = this.activeDialogue.lineIndex ?? 0;
    if (curIndex < this.activeDialogue.lines.length - 1) {
      const nextIndex = curIndex + 1;
      const mood = this.activeDialogue.isSilent
        ? 'silent'
        : this.activeDialogue.isHostile
          ? 'hostile'
          : 'normal';
      this.audio.playNpcVoice(this.activeDialogue.visual, mood);
      this.activeDialogue = {
        ...this.activeDialogue,
        lineIndex: nextIndex,
      };
      this.emitHud();
      return;
    }

    if (!this.activeDialogue.options || this.activeDialogue.options.length === 0) {
      this.dismissOverlays();
    }
  }

  public selectDialogueOption(optionId: string): void {
    if (!this.activeDialogue || !this.activeDialogue.options) return;
    const chosen = this.activeDialogue.options.find((opt) => opt.id === optionId);
    if (!chosen) return;

    if (chosen.opensShop) {
      if (chosen.recordsFlags) {
        for (const flag of chosen.recordsFlags) this.talkedNpcs.add(flag);
      }
      this.npcAnims[this.activeDialogue.npcId] = { kind: 'talking', timer: 0, triggeredSurprise: true };
      this.audio.playNpcVoice(this.activeDialogue.visual, 'normal');
      this.activeDialogue = null;
      this.audio.setDialogueDuck(false);
      this.openShop();
      return;
    }

    if (chosen.startsKabutoDuel) {
      this.npcAnims[this.activeDialogue.npcId] = { kind: 'talking', timer: 0, triggeredSurprise: true };
      this.audio.playNpcVoice(this.activeDialogue.visual, 'hostile');
      this.activeDialogue = null;
      this.audio.setDialogueDuck(false);
      triggerKabutoDuel(this);
      return;
    }

    if (chosen.startsMoonChoir) {
      this.npcAnims[this.activeDialogue.npcId] = { kind: 'talking', timer: 0, triggeredSurprise: true };
      this.audio.playNpcVoice(this.activeDialogue.visual, 'normal');
      this.activeDialogue = null;
      this.audio.setDialogueDuck(false);
      startMoonChoirFight(this);
      return;
    }

    if (chosen.setsStarmakerChoice) {
      this.starmakerChoice = chosen.setsStarmakerChoice;
    }

    if (chosen.recordsFlags) {
      for (const flag of chosen.recordsFlags) {
        this.talkedNpcs.add(flag);
      }
    }

    if (chosen.completesQuest === 'markQuest') {
      this.player.maxHp += 1;
      this.player.hp = this.player.maxHp;
      this.relicsFound += 1;
      this.audio.playDiscovery();
      this.burstParticles(this.player.x + this.player.w * 0.5, this.player.y + 12, 24, '#ff7a84', 200, -50, 'soul');
      this.triggerAct2Event('echoVoice');
    }

    if (chosen.act2Event) {
      this.triggerAct2Event(chosen.act2Event);
    }

    if (chosen.recruitsExplorer && !this.explorerRecruited && this.relicsFound - this.relicsSpent >= 1) {
      const npc = this.room.npcs?.find((n) => n.id === this.activeDialogue?.npcId);
      this.relicsSpent += 1;
      this.explorerRecruited = true;
      syncCompanionForRoom(this);
      if (this.companion && npc) {
        this.companion.x = npc.x;
        this.companion.y = npc.y;
        this.burstParticles(npc.x, npc.y - 48, 24, '#ff9c42', 190, -55, 'flame');
        this.spawnParticle(npc.x, npc.y - 48, 0, 0, 62, 0.45, '#ffd27a', 0, 'ring');
      }
      this.audio.playDiscovery();
    }

    if (chosen.marksHostile) {
      this.shakeTrauma = 0.28;
      this.audio.playNpcVoice(this.activeDialogue.visual, 'hostile');
      this.npcAnims[this.activeDialogue.npcId] = {
        kind: 'silent',
        timer: 0.6,
        triggeredSurprise: true,
      };
    } else {
      this.audio.playNpcVoice(this.activeDialogue.visual, 'normal');
      this.npcAnims[this.activeDialogue.npcId] = {
        kind: 'talking',
        timer: 0,
        triggeredSurprise: true,
      };
    }

    this.activeDialogue = {
      ...this.activeDialogue,
      title: chosen.nextSubtitle ?? this.activeDialogue.title,
      lines: chosen.nextLines,
      lineIndex: 0,
      options: undefined,
      isHostile: Boolean(chosen.marksHostile),
      isSilent: Boolean(chosen.marksHostile),
    };
    this.persistSave();
    this.emitHud();
  }

  public dismissOverlays(): void {
    const wasFinalMonument = this.activeLore?.id === 'lore_nido_final';
    const wasChoirIntro = this.activeLore?.id === CHOIR_INTRO_LORE.id;
    const sovereignPanel = this.activeLore?.id;
    if (this.activeDialogue) {
      const id = this.activeDialogue.npcId;
      const isHostile = this.starmakerChoice === 'yes';
      const npc = this.room.npcs?.find((n) => n.id === id);
      if (npc) {
        this.npcAnims[id] = {
          kind: isHostile ? (npc.special ? 'silent' : 'hostile') : 'idle',
          timer: 0,
          triggeredSurprise: true,
        };
      }
      if (id === 'companion' && this.companion && this.companion.action === 'talk') {
        this.companion.action = this.companion.hp <= 0 ? 'ko' : 'idle';
      }
      this.audio.setDialogueDuck(false);
    }
    endHotSpring(this);
    this.activeLore = null;
    this.activeDialogue = null;
    this.activeDiscovery = null;
    if (wasChoirIntro) {
      // The Coro's panel closes on the first downbeat of the fight
      this.audio.setDialogueDuck(false);
      this.finishMoonChoirIntro();
      return;
    }
    if (sovereignPanel === SOVEREIGN_AUDIENCE_IDS[0]) {
      // The hearing's second panel: the sentence, read from what the pilgrim truly did
      this.activeLore = getSovereignSentencePanel(this);
      this.emitHud();
      return;
    }
    if (sovereignPanel === SOVEREIGN_AUDIENCE_IDS[1]) {
      // The sentence is read: the trial begins on the salt
      this.audio.setDialogueDuck(false);
      startSovereignFight(this);
      return;
    }
    if (this.queuedDiscovery) {
      // A post-boss speech (the Avatar's, the Moon Child's) gives way to the card it preceded
      this.activeDiscovery = this.queuedDiscovery;
      this.queuedDiscovery = null;
      this.audio.setDialogueDuck(false);
      this.emitHud();
      return;
    }
    if (wasFinalMonument && !this.endingReached) {
      this.endingReached = true;
      this.persistSave();
      this.phase = 'gameover';
      this.endReason = 'victory';
      this.audio.setMood('victory');
      this.syncBodyState();
    }
    this.emitHud();
  }

  private syncBodyState(): void {
    document.body.dataset.state = this.phase;
  }

  private loadRoom(roomId: RoomId, spawnX: number, spawnY: number, snapCamera: boolean): void {
    this.room = getRoom(roomId);
    this.visitedRooms.add(roomId);
    this.zoneBannerKey += 1;
    this.zoneBannerAge = 0;

    this.player.x = spawnX;
    this.player.y = spawnY;
    this.player.airPeakY = spawnY;
    this.player.maxAirFallSpeed = 0;
    this.player.sitState = 'none';
    this.player.sitTimer = 0;
    this.player.cloakPoints = Array.from({ length: 6 }, (_, i) => ({
      x: spawnX + 14,
      y: spawnY + 14 + i * 7,
    }));

    this.projectiles = [];
    this.dashGhosts = [];
    this.npcAnims = {};
    this.bellStates = {};
    this.crumbleStates = {};
    this.bounceStates = {};
    this.pogoNodeStates = {};
    this.shopOpen = false;
    this.hotSpringReturn = null;
    this.player.soaking = false;
    if (this.companion) this.companion.soaking = false;
    for (const bell of this.room.bells ?? []) {
      this.bellStates[bell.id] = {
        cooldownTimer: 0,
        ringTimer: 0,
        ringMaxTime: 1.1,
        swingAngle: 0,
        swingVel: 0,
      };
    }
    for (const plat of this.room.platforms) {
      if (plat.crumble && plat.id) {
        this.crumbleStates[plat.id] = { stage: 'solid', timer: 0 };
      }
    }
    for (const pad of this.room.bouncePads ?? []) {
      this.bounceStates[pad.id] = { compress: 0 };
    }
    for (const node of this.room.pogoNodes ?? []) {
      const circuitAlreadyOpen = Boolean(
        node.circuitId &&
          this.room.gates.some((g) => g.circuitId === node.circuitId && this.openedGates.has(g.id))
      );
      this.pogoNodeStates[node.id] = {
        x: node.x,
        y: node.y,
        bounce: 0,
        activeTimer: circuitAlreadyOpen ? 1 : 0,
      };
    }
    this.enemies = spawnEnemiesForRoom(this.room, this.crimsonGateExploded);
    this.mistClouds = [];
    const bossAlreadyDefeated =
      this.room.bossKind === 'bellKnight'
        ? this.towerBossDefeated
        : this.room.bossKind === 'kabutoWarden'
          ? this.bambooBossDefeated
          : this.room.bossKind === 'mistFlea'
            ? this.fleaBossDefeated
            : this.room.bossKind === 'moonChoir'
              ? this.moonChoirDefeated
              : this.room.bossKind === 'sovereign'
                ? this.sovereignDefeated
                : this.bossDefeated;
    this.boss = createBossState(this.room, bossAlreadyDefeated);
    if (this.boss && this.boss.kind === 'moonChoir') {
      // The Coro only assembles over the sleeping boy: he climbs once the pilgrim has heard him
      this.boss.choirChildPresent = this.talkedNpcs.has('nino_luna_listened');
    }
    syncCompanionForRoom(this);
    this.audio.setBossPhase(1);
    const resolvedMood =
      this.phase === 'title'
        ? 'title'
        : this.room.id === 'atalaya_cupula' && this.domeWatcherKilled
          ? 'silence'
          : this.room.music === 'boss' && this.bossDefeated
            ? 'sanctuary'
            : this.room.music === 'towerBoss' && this.towerBossDefeated
              ? 'tower'
              : this.room.music === 'beetleBoss'
                ? 'bambooForest'
                : this.room.music === 'mistFleaBoss' && this.fleaBossDefeated
                  ? 'cenote'
                  : this.room.music === 'moonChoirBoss' && this.moonChoirDefeated
                    ? 'moonStrings'
                    : this.room.music === 'sovereignBoss' && this.sovereignDefeated
                      ? 'cenote'
                      : this.room.music;
    this.audio.setMood(resolvedMood);
    if (this.room.biome === 'fungal' && this.phase !== 'title') {
      this.audio.playWatchfulGaze(1.0);
    }
    // (walking in: the room loads while already playing. Continuing a save inside the Umbral
    // loads it before the phase flips, so continue/retry call triggerAct2Beat0 themselves)
    if (this.phase === 'playing') this.triggerAct2Beat0(spawnX + 18, spawnY + 12);

    if (snapCamera) {
      this.cameraX = this.clampCameraX(this.player.x + this.player.w / 2 - this.viewW / 2);
      this.cameraY = this.clampCameraY(this.player.y + this.player.h / 2 - this.viewH * 0.56);
    }
  }

  /** Act 2's question, asked the first time the pilgrim stands in the Umbral (walked in or resumed). */
  private triggerAct2Beat0(px: number, py: number): void {
    if (this.room.id !== 'umbral_escarlata' || this.act2Beat0Seen || this.phase !== 'playing') return;
    this.act2Beat0Seen = true;
    this.audio.playLullabyMotif(1);
    this.burstParticles(px, py, 16, '#84e5be', 120, -24, 'soul');
    this.triggerEchoBanner('beat0');
    this.persistSave();
  }

  private clampCameraX(val: number): number {
    if (this.room.width <= this.viewW) return -(this.viewW - this.room.width) / 2;
    return Math.max(0, Math.min(this.room.width - this.viewW, val));
  }

  private clampCameraY(val: number): number {
    if (this.room.height <= this.viewH) return -(this.viewH - this.room.height) / 2;
    return Math.max(0, Math.min(this.room.height - this.viewH, val));
  }

  public spawnParticle: ControllerContext['spawnParticle'] = (...args) => {
    this.particlePool.spawn(...args);
  };

  public burstParticles: ControllerContext['burstParticles'] = (...args) => {
    this.particlePool.burst(...args);
  };

  public handlePlayerPostHit = (): void => {
    this.inventoryOpen = false;
    this.player.sitState = 'none';
    this.player.sitTimer = 0;
    if (this.player.hp <= 0) {
      this.defeatBeatTimer = 0.65;
      this.deathMessage =
        this.boss && !this.boss.defeated && this.room.isBossRoom
          ? this.boss.kind === 'kabutoWarden'
            ? 'Kurokabu bajó su lanza. «Descansa e inténtalo de nuevo.»'
            : this.boss.kind === 'mistFlea'
              ? 'La niebla de 毒雾子母刀 te envolvió.'
              : this.boss.kind === 'moonChoir'
                ? 'La mitad sin cantar te durmió antes del último aro.'
                : this.boss.kind === 'sovereign'
                  ? SOVEREIGN_DEATH_MESSAGE
                  : 'Su canción de cuna apagó tu paso.'
          : 'Tu capucha roja se tiñó de sal negra.';
      this.burstParticles(this.player.x + 14, this.player.y + 24, 28, '#efe7d6', 250, 220, 'crack');
    }
    this.emitHud();
  };

  private loop = (ts: number): void => {
    const rawDt = Math.max(0, (ts - this.lastTs) / 1000);
    this.lastTs = ts;
    const dt = Math.min(rawDt, 0.05);
    this.time += dt;

    if (
      this.phase === 'intro' ||
      this.activeBossIntro ||
      this.activeBossOutro ||
      this.activeDomeScene ||
      this.activeGateIntro ||
      this.activeMistFleaIntro ||
      this.activeMoonChoirIntro
    ) {
      this.rafId = requestAnimationFrame(this.loop);
      return;
    }

    this.particlePool.update(dt);
    this.zoneBannerAge += dt;
    if (this.pendingEchoBanner) {
      // The banner and the room's title card share one slot: the card goes first
      this.echoBannerDelay -= dt;
      if (this.echoBannerDelay <= 0) {
        this.activeEchoBanner = this.pendingEchoBanner;
        this.pendingEchoBanner = null;
        this.echoBannerTimer = 4.6;
        this.emitHud();
      }
    }
    if (this.echoBannerTimer > 0) {
      this.echoBannerTimer = Math.max(0, this.echoBannerTimer - dt);
      if (this.echoBannerTimer <= 0 && this.activeEchoBanner) {
        this.activeEchoBanner = null;
        this.emitHud();
      }
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
    } else if (
      this.phase === 'playing' &&
      !this.activeLore &&
      !this.activeDialogue &&
      !this.activeDiscovery &&
      !this.mapOpen &&
      !this.inventoryOpen &&
      !this.shopOpen
    ) {
      this.updatePlaying(dt);
    } else if (this.phase === 'playing' && this.activeDialogue) {
      if (this.hotSpringReturn) {
        // Steam and lazy bubbles keep rising off the basin while the two soak
        this.hotSpringSteamTimer -= dt;
        if (this.hotSpringSteamTimer <= 0) {
          this.hotSpringSteamTimer = 0.22;
          const spring = (this.room.hotSprings ?? []).find((sp) => sp.id === this.hotSpringReturn?.springId);
          if (spring) {
            const sx = spring.x + (Math.random() - 0.5) * spring.w * 0.8;
            this.spawnParticle(sx, spring.waterY - 2, (Math.random() - 0.5) * 8, -22 - Math.random() * 16, 3 + Math.random() * 3, 1.4 + Math.random() * 0.8, '#f3e2cf', -14, 'dust');
            if (Math.random() < 0.4) {
              this.spawnParticle(spring.x + (Math.random() - 0.5) * spring.w * 0.5, spring.waterY + 6, 0, -18, 2.2, 0.5, '#9df2f7', -30, 'soul');
            }
          }
        }
      }
      // Keep cape gently swaying & smoothly frame player + NPC above the bottom dialogue bar
      updateCloak(this, dt);
      const talkingNpc = this.room.npcs?.find((n) => n.id === this.activeDialogue?.npcId);
      const talkingCompanion = this.activeDialogue?.npcId === 'companion' ? this.companion : null;
      const focusX = talkingNpc
        ? (this.player.x + this.player.w / 2 + talkingNpc.x) * 0.5
        : talkingCompanion
          ? (this.player.x + this.player.w / 2 + talkingCompanion.x) * 0.5
          : this.player.x + this.player.w / 2;
      const focusY = talkingNpc
        ? Math.min(this.player.y + this.player.h / 2, talkingNpc.y - 46)
        : talkingCompanion
          ? Math.min(this.player.y + this.player.h / 2, talkingCompanion.y - 46)
          : this.player.y + this.player.h / 2;
      const targetX = this.clampCameraX(focusX - this.viewW / 2);
      const targetY = this.clampCameraY(focusY - this.viewH * 0.42);
      const damp = 1 - Math.exp(-6.5 * dt);
      this.cameraX += (targetX - this.cameraX) * damp;
      this.cameraY += (targetY - this.cameraY) * damp;
    } else if (this.phase === 'playing' && this.inventoryOpen) {
      // Keep the seated pilgrim breathing & crimson cloak swaying gently behind the inventory
      this.player.sitTimer += dt;
      updateCloak(this, dt);
      const targetX = this.clampCameraX(this.player.x + this.player.w / 2 - this.viewW / 2);
      const targetY = this.clampCameraY(this.player.y + this.player.h / 2 - this.viewH * 0.56);
      const damp = 1 - Math.exp(-6.5 * dt);
      this.cameraX += (targetX - this.cameraX) * damp;
      this.cameraY += (targetY - this.cameraY) * damp;
    } else if (this.phase === 'title') {
      const targetX = 820 + Math.sin(this.time * 0.14) * 260;
      const targetY = 165 + Math.sin(this.time * 0.11) * 16;
      this.cameraX = this.clampCameraX(targetX);
      this.cameraY = this.clampCameraY(targetY);
      updateCloak(this, dt);
    }

    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.4);
    for (const npc of this.room.npcs ?? []) {
      const anim = this.npcAnims[npc.id];
      if (!anim) continue;
      if (anim.timer > 0) {
        anim.timer = Math.max(0, anim.timer - dt);
        if (anim.timer === 0 && (anim.kind === 'surprised' || (anim.kind === 'hostile' && !this.activeDialogue))) {
          anim.kind = this.starmakerChoice === 'yes' ? (npc.special ? 'silent' : 'hostile') : 'idle';
        }
      }
    }
    for (let i = this.dashGhosts.length - 1; i >= 0; i--) {
      this.dashGhosts[i].alpha -= dt * 4.2;
      if (this.dashGhosts[i].alpha <= 0) this.dashGhosts.splice(i, 1);
    }

    if (!this.transition && this.fadeAlpha > 0) {
      this.fadeAlpha = Math.max(0, this.fadeAlpha - dt * 2.2);
    }

    const shakeMag = this.shakeTrauma * this.shakeTrauma * 14;
    const shakeX = (Math.random() * 2 - 1) * shakeMag;
    const shakeY = (Math.random() * 2 - 1) * shakeMag;

    this.renderer.render(this.ctx, this.viewW, this.viewH, {
      room: this.room,
      player: this.player,
      enemies: this.enemies,
      boss: this.boss,
      projectiles: this.projectiles,
      particles: this.particlePool.items,
      brokenWalls: this.brokenWalls,
      collectedPickups: this.collectedPickups,
      openedGates: this.openedGates,
      litBraziers: this.litBraziers,
      readTablets: this.readTablets,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      shakeX,
      shakeY,
      time: this.time,
      fadeAlpha: this.fadeAlpha,
      starTruthLevel: computeStarTruthLevel(this.readTablets, this.visitedRooms, this.bossDefeated),
      isTitle: this.phase === 'title',
      dashGhosts: this.dashGhosts,
      bossDefeated: this.bossDefeated,
      towerBossDefeated: this.towerBossDefeated,
      domeWatcherKilled: this.domeWatcherKilled,
      crimsonGateExploded: this.crimsonGateExploded,
      bambooBossDefeated: this.bambooBossDefeated,
      moonChoirDefeated: this.moonChoirDefeated,
      sovereignDefeated: this.sovereignDefeated,
      questMarkAccepted: this.talkedNpcs.has('quest_mark_accepted'),
      bellStates: this.bellStates,
      crumbleStates: this.crumbleStates,
      bounceStates: this.bounceStates,
      pogoNodeStates: this.pogoNodeStates,
      starmakerChoice: this.starmakerChoice,
      npcAnims: this.npcAnims,
      nearbyInteractable: this.nearbyInteractable
        ? { x: this.nearbyInteractable.x, y: this.nearbyInteractable.y, label: this.nearbyInteractable.label }
        : null,
      companion: this.companion,
      explorerRecruited: this.explorerRecruited,
      npcFlags: this.talkedNpcs,
      shopOpen: this.shopOpen,
      mistClouds: this.mistClouds,
    });

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08 && this.phase === 'playing') {
      this.hudSyncTimer = 0;
      this.emitHud();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private updatePlaying(dt: number): void {
    if (this.sovereignClosingTimer > 0) {
      // The Oidor lowers himself to his knees in full view before the salt speaks
      this.sovereignClosingTimer -= dt;
      if (this.sovereignClosingTimer <= 0) {
        this.clearInputs();
        this.audio.setDialogueDuck(true);
        this.activeLore = SOVEREIGN_CLOSING_LORE;
      }
    }
    if (this.transition) {
      if (this.transition.stage === 'out') {
        this.fadeAlpha += dt * 4.5;
        if (this.fadeAlpha >= 1) {
          this.fadeAlpha = 1;
          this.loadRoom(this.transition.targetRoom, this.transition.targetX, this.transition.targetY, true);
          this.persistSave();
          this.transition.stage = 'in';
          // Act 1.5 / Act 2 — 3D entrance & exit sequences for La Atalaya
          if (
            this.transition.targetRoom === 'atalaya_portal' &&
            !this.towerGateIntroSeen &&
            this.phase === 'playing'
          ) {
            this.gateSceneMode = 'enter';
            this.triggerTowerGateIntro();
          } else if (
            this.transition.targetRoom === 'nido_estelar' &&
            this.domeWatcherKilled &&
            !this.towerExitIntroSeen &&
            this.phase === 'playing'
          ) {
            this.gateSceneMode = 'exit';
            this.triggerTowerGateIntro();
          }
        }
      } else {
        this.fadeAlpha -= dt * 3.8;
        if (this.fadeAlpha <= 0) {
          this.fadeAlpha = 0;
          this.transition = null;
        }
      }
      return;
    }

    if (this.defeatBeatTimer > 0) {
      this.defeatBeatTimer -= dt;
      if (this.defeatBeatTimer <= 0) {
        this.phase = 'gameover';
        this.endReason = 'defeat';
        this.syncBodyState();
        this.emitHud();
      }
      return;
    }

    this.elapsedSeconds += dt;
    for (const id of Object.keys(this.bellStates)) {
      const rt = this.bellStates[id];
      rt.cooldownTimer = Math.max(0, rt.cooldownTimer - dt);
      rt.ringTimer = Math.max(0, rt.ringTimer - dt);
      const accel = -22 * rt.swingAngle - 3.1 * rt.swingVel;
      rt.swingVel += accel * dt;
      rt.swingAngle += rt.swingVel * dt;
    }
    for (const node of this.room.pogoNodes ?? []) {
      const st =
        this.pogoNodeStates[node.id] ??
        (this.pogoNodeStates[node.id] = { x: node.x, y: node.y, bounce: 0, activeTimer: 0 });
      const phase = (node.phaseOffset ?? 0) + this.elapsedSeconds * (node.moveSpeed ?? 1.4);
      const offset = node.moveRange ? Math.sin(phase) * node.moveRange : 0;
      st.x = node.x + (node.moveAxis === 'x' ? offset : 0);
      st.y = node.y + (node.moveAxis === 'y' ? offset : 0);
      st.bounce = Math.max(0, st.bounce - dt * 3.8);
      const gateOpened = Boolean(
        node.circuitId && this.room.gates.some((g) => g.circuitId === node.circuitId && this.openedGates.has(g.id))
      );
      if (gateOpened) {
        st.activeTimer = Math.max(st.activeTimer, 1);
      } else if (st.activeTimer > 0) {
        st.activeTimer = Math.max(0, st.activeTimer - dt);
      }
    }
    updatePlayerState(this, dt);
    updateCompanion(this, dt);
    updateEnemies(this, dt);
    updateBoss(this, dt);
    updateProjectiles(this, dt);
    updatePickups(this);
    updateInteractables(this);
    checkExits(this);

    if (this.room.biome === 'fungal') {
      this.fungalSporeTimer -= dt;
      if (this.fungalSporeTimer <= 0) {
        this.fungalSporeTimer = 0.52 + Math.random() * 0.45;
        const px = this.player.x + this.player.w * 0.5 + (Math.random() - 0.5) * 320;
        const py = this.player.y + (Math.random() - 0.3) * 140;
        this.spawnParticle(
          px,
          py,
          (Math.random() - 0.5) * 18,
          -18 - Math.random() * 22,
          3.4 + Math.random() * 2.8,
          2.1 + Math.random() * 1.4,
          '#f3efe4',
          -6,
          'seed'
        );
      }
    }

    const targetX = this.player.x + this.player.w / 2 + this.player.facing * 52 - this.viewW / 2;
    const targetY = this.player.y + this.player.h / 2 - this.viewH * 0.56;
    const damp = 1 - Math.exp(-8.5 * dt);
    this.cameraX += (this.clampCameraX(targetX) - this.cameraX) * damp;
    this.cameraY += (this.clampCameraY(targetY) - this.cameraY) * damp;
  }

  public triggerTowerBossIntro = (): void => {
    if (this.activeBossIntro || this.towerBossIntroSeen) return;
    this.clearInputs();
    this.activeBossIntro = true;
    this.audio.setDialogueDuck(true);
    this.emitHud();
  };

  public finishTowerBossIntro = (): void => {
    if (!this.activeBossIntro) return;
    this.activeBossIntro = false;
    this.towerBossIntroSeen = true;
    this.audio.setDialogueDuck(false);
    this.player.facing = 1;
    this.player.openingPoseTimer = 1.85;
    if (this.boss && this.boss.kind === 'bellKnight' && !this.boss.defeated) {
      this.boss.active = true;
      this.audio.playHammerClang(1.0);
      this.shakeTrauma = 0.65;
    }
    this.persistSave();
    this.emitHud();
  };

  public triggerTowerBossOutro = (): void => {
    if (this.activeBossOutro) return;
    this.clearInputs();
    this.activeBossOutro = true;
    this.audio.setDialogueDuck(true);
    this.emitHud();
  };

  public finishTowerBossOutro = (): void => {
    if (!this.activeBossOutro) return;
    this.activeBossOutro = false;
    this.audio.setDialogueDuck(false);
    if (this.boss && this.boss.kind === 'bellKnight') {
      this.boss.defeated = true;
      this.boss.move = 'ko';
      this.boss.koTimer = 0;
      this.burstParticles(
        this.boss.x + this.boss.w / 2,
        this.boss.y + this.boss.h / 2,
        46,
        '#eef4ff',
        290,
        -40,
        'spark'
      );
      this.burstParticles(
        this.boss.x + this.boss.w / 2,
        this.boss.y + this.boss.h / 2,
        22,
        '#f4f8ff',
        230,
        70,
        'silk'
      );
    }
    this.towerBossDefeated = true;
    this.audio.setMood('tower');
    this.audio.playDiscovery();
    this.shakeTrauma = 0.55;
    this.persistSave();
    this.emitHud();
  };

  public openDomeScene = (mode: 'dialogue' | 'execution' = 'dialogue'): void => {
    this.clearInputs();
    this.domeSceneMode = mode;
    this.activeDomeScene = true;
    if (mode === 'dialogue') {
      this.domeNpcMet = true;
    }
    this.audio.setDialogueDuck(false);
    this.audio.setMood('dome');
    this.persistSave();
    this.emitHud();
  };

  public closeDomeScene = (): void => {
    if (!this.activeDomeScene) return;
    this.activeDomeScene = false;
    this.audio.setDialogueDuck(false);
    this.audio.setMood(this.room.id === 'atalaya_cupula' && this.domeWatcherKilled ? 'silence' : this.room.music);
    this.emitHud();
  };

  public onDomeFatalStrike = (): void => {
    this.audio.triggerImmediateDeadSilence();
    this.audio.playFatalCoupSfx();
  };

  public finishDomeExecution = (): void => {
    if (!this.activeDomeScene) return;
    this.activeDomeScene = false;
    this.domeSceneMode = 'dialogue';
    this.domeNpcMet = true;
    this.domeWatcherKilled = true;
    this.hasHarkenbell = true;
    this.equippedWeapon = 'harkenbell';
    this.player.hasHarkenbell = true;
    this.player.equippedWeapon = 'harkenbell';
    this.audio.setDialogueDuck(false);
    this.audio.setMood('silence');
    this.activeDiscovery = {
      title: 'Harkenbell Inaudita',
      subtitle: 'Arma Despertada',
      description:
        '"Para aquellos que tienen oídos para comprender."\n"Pero no se preocupan por escuchar."\n"Yo seré tu luz argenta, y tus ojos testigos."',
      kind: 'harkenbell',
    };
    this.persistSave();
    this.emitHud();
  };

  public triggerMistFleaIntro = (): void => {
    if (this.activeMistFleaIntro || this.fleaBossIntroSeen || this.fleaBossDefeated) return;
    this.clearInputs();
    this.activeMistFleaIntro = true;
    this.audio.setMood('silence');
    this.emitHud();
  };

  public finishMistFleaIntro = (): void => {
    if (!this.activeMistFleaIntro) return;
    this.activeMistFleaIntro = false;
    this.fleaBossIntroSeen = true;
    this.clearInputs();
    this.player.vx = 0;
    this.player.vy = 0;
    startMistFleaFight(this);
    this.persistSave();
    this.emitHud();
  };

  /** The Coro assembles in 3D inside El Ocular Mayor, once per journey. Completing/skipping it starts the fight. */
  public triggerMoonChoirIntro = (): void => {
    if (this.activeMoonChoirIntro || this.moonChoirIntroSeen || this.moonChoirDefeated) return;
    this.clearInputs();
    this.activeMoonChoirIntro = true;
    this.audio.setMood('moonChoirBoss');
    this.emitHud();
  };

  public finishMoonChoirIntro = (): void => {
    this.activeMoonChoirIntro = false;
    this.moonChoirIntroSeen = true;
    this.clearInputs();
    this.player.vx = 0;
    this.player.vy = 0;
    startMoonChoirFight(this, true);
    this.persistSave();
    this.emitHud();
  };

  public grantPoisonSabersRelic = (): void => {
    if (!this.collectedPickups.has('relic_duwuzimudao')) {
      this.collectedPickups.add('relic_duwuzimudao');
      this.relicsFound += 1;
    }
    this.fleaBossDefeated = true;
    this.hasPoisonSabers = true;
    this.player.hasPoisonSabers = true;
    this.player.poisonCharge = this.player.poisonMaxCharge ?? 6;
    this.player.poisonRechargeTimer = 0;
    this.equippedWeapon = 'poisonSabers';
    this.player.equippedWeapon = 'poisonSabers';
    this.audio.setMood('cenote');
    this.audio.playPoisonMistSfx();
    this.audio.playSacredBell(1.08, 0.72);
    if (!this.echoStep) {
      this.echoStep = true;
      this.triggerEchoBanner('echoStep');
    }
    const discovery: NonNullable<HudSnapshot['activeDiscovery']> = {
      title: '毒雾子母刀 (Dú wù zǐ mǔ dāo)',
      subtitle: 'Arma y Reliquia · Sables madre-hijo de niebla venenosa',
      description:
        'Tras ceder el espíritu de la pulga, los sables perforados reconocen tu temple.\n• Cortes feroces con niebla verde venenosa (daño continuo).\n• El veneno se agota tras 6 cortes y regresa automáticamente.\n• Desventaja: menor alcance, pogo más corto y daño reducido sin veneno.',
      kind: 'poisonSabers',
    };
    if (!this.talkedNpcs.has(FLEA_AVATAR_RESPECT_FLAG)) {
      // First time in the journey: the Avatar speaks before the weapon card
      this.talkedNpcs.add(FLEA_AVATAR_RESPECT_FLAG);
      this.clearInputs();
      this.audio.setDialogueDuck(true);
      this.activeLore = FLEA_AVATAR_RESPECT_LORE;
      this.queuedDiscovery = discovery;
    } else {
      this.activeDiscovery = discovery;
    }
    this.persistSave();
    this.emitHud();
  };

  /** The sentence fell: ÉL answered the stolen bell. The Oidor kneels and stays as a witness. */
  public onSovereignDefeated = (): void => {
    this.sovereignDefeated = true;
    this.audio.setMood('cenote');
    this.audio.playSacredBell(0.82, 0.9);
    this.audio.playLullabyMotif(3);
    const discovery: NonNullable<HudSnapshot['activeDiscovery']> = {
      ...SOVEREIGN_DISCOVERY,
      kind: 'relic',
    };
    if (!this.talkedNpcs.has(SOVEREIGN_HEARD_FLAG)) {
      // First time in the journey: the answer is heard on screen, once he has knelt before
      // the pilgrim's eyes; the card follows the panel
      this.talkedNpcs.add(SOVEREIGN_HEARD_FLAG);
      this.sovereignClosingTimer = 1.6;
      this.queuedDiscovery = discovery;
    } else {
      this.activeDiscovery = discovery;
    }
    this.persistSave();
    this.emitHud();
  };

  public triggerEchoBanner = (event: EchoEvent): void => {
    this.echoBannerKey += 1;
    this.pendingEchoBanner = {
      key: this.echoBannerKey,
      ...getEchoBanner(event, { echoCount: countAct2Echoes(this), hasSabers: this.hasPoisonSabers }),
    };
    // Behind a fresh room card (its animation lasts 3.4 s); immediately otherwise
    this.echoBannerDelay = Math.min(2.6, Math.max(0, 2.6 - this.zoneBannerAge));
  };

  public onMoonChoirDefeated = (): void => {
    this.moonChoirDefeated = true;
    this.moonChoirIntroSeen = true;
    this.laNotaFound = true;
    // The boy wakes as an NPC of the Ocular from now on
    this.talkedNpcs.add(CHOIR_BROKEN_FLAG);
    this.collectedPickups.add('pickup_la_nota');
    this.audio.setMood('moonStrings');
    this.audio.playFrostCrackSfx();
    this.audio.playLullabyMotif(3);
    this.triggerEchoBanner('laNota');
    const discovery: NonNullable<HudSnapshot['activeDiscovery']> = {
      title: 'La Nota',
      subtitle: 'La mitad que nadie cantó',
      description:
        'Salió del niño con el último bostezo: una nota sola, que tiembla cuando algo, muy lejos, escucha.\nLos salineros del este solo responden a quien la trae.',
      kind: 'relic',
    };
    if (!this.talkedNpcs.has('moon_choir_woken')) {
      // First time in the journey: the boy wakes on screen; the card follows the scene
      this.talkedNpcs.add('moon_choir_woken');
      this.clearInputs();
      this.audio.setDialogueDuck(true);
      this.activeLore = CHOIR_WAKE_LORE;
      this.queuedDiscovery = discovery;
    } else {
      this.activeDiscovery = discovery;
    }
    this.persistSave();
    this.emitHud();
  };

  public triggerAct2Event = (
    event:
      | 'echoVoice'
      | 'echoStep'
      | 'echoSilence'
      | 'tideReaderReady'
      | 'aqueductGateOpened'
      | 'saltSeaReady'
      | 'melchorBeat3'
      | 'ninoClimbed'
  ): void => {
    if (event === 'echoVoice' && !this.echoVoice) {
      this.echoVoice = true;
      this.audio.playLullabyMotif(1);
      this.triggerEchoBanner('echoVoice');
    } else if (event === 'echoStep' && !this.echoStep) {
      this.echoStep = true;
      this.audio.playLullabyMotif(2);
      this.triggerEchoBanner('echoStep');
    } else if (event === 'echoSilence' && !this.echoSilence) {
      this.echoSilence = true;
      this.audio.playLullabyMotif(3);
      this.triggerEchoBanner('echoSilence');
    } else if (event === 'melchorBeat3') {
      this.talkedNpcs.add('act2_melchor_beat3');
      this.audio.playLullabyMotif(2);
    } else if (event === 'ninoClimbed') {
      // The boy hums his two hanging notes and climbs, asleep, to the Ocular
      this.audio.playLullabyMotif(2);
    } else if (event === 'aqueductGateOpened' && !this.aqueductGateOpened) {
      this.aqueductGateOpened = true;
      this.audio.playSacredBell(0.84, 0.8);
      this.triggerEchoBanner('feverHalted');
    } else if (event === 'tideReaderReady' && !this.tideReaderReady) {
      this.tideReaderReady = true;
      this.audio.playSilverChordSfx(1.1);
    } else if (event === 'saltSeaReady') {
      if (isSaltSeaCrossingReady(this) && !this.saltSeaReady) {
        this.saltSeaReady = true;
        this.audio.playLullabyMotif(3);
        this.triggerEchoBanner('saltSeaReady');
      }
    }
    this.persistSave();
    this.emitHud();
  };

  public equipWeapon = (weapon: WeaponId): void => {
    if (weapon === 'harkenbell' && !this.hasHarkenbell) return;
    if (weapon === 'poisonSabers' && !this.hasPoisonSabers) return;
    if (this.equippedWeapon === weapon) return;
    this.equippedWeapon = weapon;
    this.player.equippedWeapon = weapon;
    if (weapon === 'poisonSabers') {
      this.audio.playSaberSlashSfx(true, (this.player.poisonCharge ?? 0) > 0);
    } else {
      this.audio.playSacredBell(weapon === 'harkenbell' ? 1.18 : 0.78, 0.35);
    }
    this.persistSave();
    this.emitHud();
  };

  public equipAccessory = (id: AccessoryId | null): void => {
    if (id !== null && !this.accessories.has(id)) return;
    this.equippedAccessory = id;
    this.player.equippedAccessory = id;
    this.audio.playCoin();
    this.persistSave();
    this.emitHud();
  };

  public openShop = (): void => {
    if (this.phase !== 'playing') return;
    this.clearInputs();
    this.player.vx = 0;
    this.player.drinkTimer = 0;
    // Kan keeps the Hormiguero (and its Aldea) stalls; Kenji sells in the Ciudad del Bambú
    this.shopKeeper = this.room.id === 'ciudad_bambu' ? 'kenji' : 'kan';
    this.shopOpen = true;
    this.emitHud();
  };

  public closeShop = (): void => {
    if (!this.shopOpen) return;
    this.shopOpen = false;
    this.clearInputs();
    this.emitHud();
  };

  public buyAccessory = (id: AccessoryId): void => {
    const item = ACCESSORIES.find((a) => a.id === id);
    if (!item || !accessorySoldBy(item, this.shopKeeper) || this.accessories.has(id) || this.naureis < item.price) return;
    this.naureis -= item.price;
    this.accessories.add(id);
    this.equippedAccessory = id;
    this.player.equippedAccessory = id;
    this.audio.playCoin();
    this.burstParticles(this.player.x + this.player.w * 0.5, this.player.y + 10, 14, '#f2c272', 150, -60, 'spark');
    this.persistSave();
    this.emitHud();
  };

  public buyFood = (id: FoodDef['id']): void => {
    const food = FOOD.find((f) => f.id === id);
    if (!food || !foodSoldBy(food, this.shopKeeper) || this.naureis < food.price) return;
    if (food.restores === 'hp' && this.player.hp >= this.player.maxHp) return;
    if (food.restores === 'lucidez' && this.player.lucidez >= this.player.maxLucidez) return;
    if (food.restores === 'both' && this.player.hp >= this.player.maxHp && this.player.lucidez >= this.player.maxLucidez) return;
    this.naureis -= food.price;
    if (food.restores !== 'lucidez') this.player.hp = this.player.maxHp;
    if (food.restores !== 'hp') this.player.lucidez = this.player.maxLucidez;
    this.audio.playDiscovery();
    this.burstParticles(this.player.x + this.player.w * 0.5, this.player.y + 14, 14, '#f2c272', 130, -70, 'soul');
    const firstMeal = !this.talkedNpcs.has('first_meal_done');
    if (firstMeal) {
      this.talkedNpcs.add('first_meal_done');
      this.closeShop();
      this.audio.setDialogueDuck(true);
      this.activeLore = {
        id: 'lore_first_meal',
        x: 0,
        y: 0,
        title: 'Primer bocado',
        subtitle: 'Por primera vez en todo el viaje',
        kind: 'echo',
        lines: [
          `El peregrino compra un ${food.name.toLowerCase()} y se lo come de pie, junto al mostrador. Es la primera comida de toda la travesía, y masticó con tanto gusto que el mercader le preguntó de dónde venía.`,
          '«De muy lejos», dijo. Era verdad.',
        ],
      };
    }
    this.persistSave();
    this.emitHud();
  };

  /** Act 1.5 / Act 2 — plays the 3D entrance or dark exit sequence at La Atalaya's gate */
  public triggerTowerGateIntro = (): void => {
    const alreadySeen = this.gateSceneMode === 'exit' ? this.towerExitIntroSeen : this.towerGateIntroSeen;
    if (this.activeGateIntro || alreadySeen || this.phase !== 'playing') return;
    this.clearInputs();
    this.activeGateIntro = true;
    this.fadeAlpha = 1;
    this.audio.setDialogueDuck(true);
    this.emitHud();
  };

  public finishTowerGateIntro = (): void => {
    if (!this.activeGateIntro) return;
    this.activeGateIntro = false;
    if (this.gateSceneMode === 'exit') {
      this.towerExitIntroSeen = true;
    } else {
      this.towerGateIntroSeen = true;
    }
    this.gateSceneMode = 'enter';
    this.fadeAlpha = 1;
    this.audio.setDialogueDuck(false);
    this.persistSave();
    this.emitHud();
  };

  /**
   * Act 1.5 — "Ascender a la Atalaya" no longer teleports into the vestibule:
   * the player arrives at the Atrio de la Gran Puerta through a short 3D ascent cinematic
   * and must ring the door bell to open the Seed-of-Life gate on foot.
   */
  public enterActTwo = (): void => {
    this.audio.unlock();
    this.clearInputs();
    this.endReason = null;
    this.activeLore = null;
    this.activeDialogue = null;
    this.activeDiscovery = null;
    this.queuedDiscovery = null;
    this.player.hasDash = true;
    this.player.hasDoubleJump = true;
    this.player.hp = this.player.maxHp;
    this.player.checkpointRoom = 'atalaya_portal';
    this.player.checkpointX = 150;
    this.player.checkpointY = 690;
    this.litBraziers.add('brazier_portal');
    this.loadRoom('atalaya_portal', 150, 690, true);
    this.phase = 'playing';
    this.syncBodyState();
    this.audio.setMood('tower');
    this.persistSave();
    this.triggerTowerGateIntro();
    this.emitHud();
  };

  public emitHud = (): void => {
    this.onHudUpdate(buildHudSnapshot(this));
  };

  public dispose(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.inputManager.unbind();
    this.resizeObserver?.disconnect();
    this.audio.dispose();
  }
}
