import {
  PHYSICS,
  SAVE_STORAGE_KEY,
  computeStarTruthLevel,
  parseSaveData,
  serializeSaveData,
} from '../physics';
import type { HudSnapshot, SaveData } from '../types';
import { countAct2Echoes } from '../act2Progress';
import { TOTAL_RELICS, TOTAL_ROOMS, TOTAL_TABLETS, WORLD_ROOMS } from '../world';
import type { ControllerContext } from './types';

export function peekSavedGame(): SaveData | null {
  try {
    return parseSaveData(window.localStorage.getItem(SAVE_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function persistGameSave(ctx: ControllerContext): boolean {
  try {
    const data: SaveData = {
      version: 1,
      roomId: ctx.room.id,
      checkpointRoom: ctx.player.checkpointRoom,
      checkpointX: ctx.player.checkpointX,
      checkpointY: ctx.player.checkpointY,
      maxHp: ctx.player.maxHp,
      maxLucidez: ctx.player.maxLucidez,
      nailDamage: ctx.player.nailDamage,
      hasDash: ctx.player.hasDash,
      hasDoubleJump: ctx.player.hasDoubleJump,
      visitedRooms: Array.from(ctx.visitedRooms),
      brokenWalls: Array.from(ctx.brokenWalls),
      collectedPickups: Array.from(ctx.collectedPickups),
      openedGates: Array.from(ctx.openedGates),
      readTablets: Array.from(ctx.readTablets),
      litBraziers: Array.from(ctx.litBraziers),
      bossDefeated: ctx.bossDefeated,
      towerBossDefeated: ctx.towerBossDefeated,
      towerBossIntroSeen: ctx.towerBossIntroSeen,
      towerGateIntroSeen: ctx.towerGateIntroSeen,
      towerExitIntroSeen: ctx.towerExitIntroSeen,
      crimsonGateExploded: ctx.crimsonGateExploded,
      domeNpcMet: ctx.domeNpcMet,
      domeWatcherKilled: ctx.domeWatcherKilled,
      hasHarkenbell: ctx.hasHarkenbell,
      equippedWeapon: ctx.equippedWeapon,
      elapsedSeconds: Math.round(ctx.elapsedSeconds),
      relicsFound: ctx.relicsFound,
      relicsSpent: ctx.relicsSpent,
      explorerRecruited: ctx.explorerRecruited,
      damageTaken: ctx.damageTaken,
      endingReached: ctx.endingReached,
      starmakerChoice: ctx.starmakerChoice,
      talkedNpcs: Array.from(ctx.talkedNpcs),
      naureis: Math.max(0, Math.floor(ctx.naureis)),
      accessories: Array.from(ctx.accessories),
      equippedAccessory: ctx.equippedAccessory,
      bambooBossDefeated: ctx.bambooBossDefeated,
      fleaBossDefeated: ctx.fleaBossDefeated,
      fleaBossIntroSeen: ctx.fleaBossIntroSeen,
      hasPoisonSabers: ctx.hasPoisonSabers,
      act2Beat0Seen: ctx.act2Beat0Seen,
      echoVoice: ctx.echoVoice,
      echoStep: ctx.echoStep,
      echoSilence: ctx.echoSilence,
      moonChoirDefeated: ctx.moonChoirDefeated,
      moonChoirIntroSeen: ctx.moonChoirIntroSeen,
      laNotaFound: ctx.laNotaFound,
      boatRecovered: ctx.boatRecovered,
      tideReaderReady: ctx.tideReaderReady,
      aqueductGateOpened: ctx.aqueductGateOpened,
      saltSeaReady: ctx.saltSeaReady,
      sovereignDefeated: ctx.sovereignDefeated,
    };
    window.localStorage.setItem(SAVE_STORAGE_KEY, serializeSaveData(data));
    return true;
  } catch {
    return false;
  }
}

export function buildHudSnapshot(ctx: ControllerContext): HudSnapshot {
  const secretCount = Array.from(ctx.visitedRooms).filter((id) => WORLD_ROOMS[id].isSecret).length;
  return {
    phase: ctx.phase,
    endReason: ctx.endReason,
    hp: Math.round(ctx.player.hp),
    maxHp: Math.round(ctx.player.maxHp),
    lucidez: Math.round(ctx.player.lucidez),
    maxLucidez: Math.round(ctx.player.maxLucidez),
    nailDamage: ctx.player.nailDamage,
    hasDash: ctx.player.hasDash,
    hasDoubleJump: ctx.player.hasDoubleJump,
    healingProgress: ctx.player.healing ? ctx.player.healTimer / PHYSICS.healDuration : 0,
    isGrounded: ctx.player.grounded,
    isWallSliding: ctx.player.wallSlide,
    isDiving: ctx.player.diveActive,
    isRolling: ctx.player.rollTimer > 0,
    dashCooldownPct: ctx.player.hasDash
      ? Math.max(0, Math.min(1, ctx.player.dashCooldown / PHYSICS.dashCooldown))
      : Math.max(0, Math.min(1, ctx.player.rollCooldown / PHYSICS.rollCooldown)),
    roomId: ctx.room.id,
    roomName: ctx.room.name,
    roomSubtitle: ctx.room.subtitle,
    isSecretRoom: Boolean(ctx.room.isSecret),
    visitedRooms: Array.from(ctx.visitedRooms),
    totalRooms: TOTAL_ROOMS,
    litBraziers: Array.from(ctx.litBraziers),
    collectedPickups: Array.from(ctx.collectedPickups),
    readTablets: Array.from(ctx.readTablets),
    relicsFound: ctx.relicsFound,
    relicsSpent: ctx.relicsSpent,
    availableRelics: Math.max(0, ctx.relicsFound - ctx.relicsSpent),
    explorerRecruited: ctx.explorerRecruited,
    totalRelics: TOTAL_RELICS,
    tabletsReadCount: ctx.readTablets.size,
    totalTablets: TOTAL_TABLETS,
    bossDefeated: ctx.bossDefeated,
    towerBossDefeated: ctx.towerBossDefeated,
    activeBossIntro: ctx.activeBossIntro,
    activeBossOutro: ctx.activeBossOutro,
    activeDomeScene: ctx.activeDomeScene,
    domeSceneMode: ctx.domeSceneMode,
    domeWatcherKilled: ctx.domeWatcherKilled,
    hasHarkenbell: ctx.hasHarkenbell,
    equippedWeapon: ctx.equippedWeapon,
    activeGateIntro: ctx.activeGateIntro,
    gateSceneMode: ctx.gateSceneMode,
    crimsonGateExploded: ctx.crimsonGateExploded,
    bossHud: {
      visible: Boolean(
        ctx.boss &&
          ctx.boss.active &&
          !ctx.boss.defeated &&
          ctx.boss.move !== 'mcBroken' &&
          !(ctx.boss.kind === 'sovereign' && ctx.boss.hp <= 0) &&
          ctx.room.isBossRoom
      ),
      name: ctx.boss?.name ?? '',
      title: ctx.boss?.title ?? '',
      hp: Math.round(ctx.boss?.hp ?? 0),
      maxHp: Math.round(ctx.boss?.maxHp ?? 380),
      displayHp: Math.round(ctx.boss?.displayHp ?? 0),
      phase: ctx.boss?.phase ?? 1,
      invulnerable: Boolean(ctx.boss?.invulnerable && ctx.boss?.active),
    },
    bossYellowPhase: Boolean(ctx.boss?.yellowPhase && ctx.boss?.active),
    interactPrompt: ctx.nearbyInteractable?.label ?? null,
    activeLore: ctx.activeLore,
    activeDialogue: ctx.activeDialogue,
    activeDiscovery: ctx.activeDiscovery,
    zoneBannerKey: ctx.zoneBannerKey,
    elapsedSeconds: Math.round(ctx.elapsedSeconds),
    damageTaken: ctx.damageTaken,
    muted: ctx.audio.isMuted(),
    mapOpen: ctx.mapOpen,
    inventoryOpen: ctx.inventoryOpen,
    sittingToInventory: ctx.player.sitState === 'waiting' || ctx.player.sitState === 'sittingDown',
    hasSave: ctx.hasSavedGame,
    deathMessage: ctx.deathMessage,
    starTruthLevel: computeStarTruthLevel(ctx.readTablets, ctx.visitedRooms, ctx.bossDefeated),
    secretCount,
    starmakerChoice: ctx.starmakerChoice,
    naureis: Math.max(0, Math.floor(ctx.naureis)),
    accessories: Array.from(ctx.accessories),
    equippedAccessory: ctx.equippedAccessory,
    shopOpen: ctx.shopOpen,
    shopKeeper: ctx.shopKeeper,
    soaking: Boolean(ctx.player.soaking),
    bambooBossDefeated: ctx.bambooBossDefeated,
    fleaBossDefeated: ctx.fleaBossDefeated,
    activeMistFleaIntro: ctx.activeMistFleaIntro,
    hasPoisonSabers: ctx.hasPoisonSabers,
    poisonCharge: ctx.player.poisonCharge ?? 6,
    poisonMaxCharge: ctx.player.poisonMaxCharge ?? 6,
    poisonRechargePct:
      (ctx.player.poisonRechargeTimer ?? 0) > 0
        ? Math.max(0, Math.min(1, 1 - (ctx.player.poisonRechargeTimer ?? 0) / 5.5))
        : 1,
    act2Beat0Seen: ctx.act2Beat0Seen,
    echoVoice: ctx.echoVoice,
    echoStep: ctx.echoStep,
    echoSilence: ctx.echoSilence,
    echoCount: countAct2Echoes(ctx),
    moonChoirDefeated: ctx.moonChoirDefeated,
    activeMoonChoirIntro: ctx.activeMoonChoirIntro,
    laNotaFound: ctx.laNotaFound,
    boatRecovered: ctx.boatRecovered,
    tideReaderReady: ctx.tideReaderReady,
    aqueductGateOpened: ctx.aqueductGateOpened,
    saltSeaReady: ctx.saltSeaReady,
    sovereignDefeated: ctx.sovereignDefeated,
    activeEchoBanner: ctx.activeEchoBanner,
  };
}
