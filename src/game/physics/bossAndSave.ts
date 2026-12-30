import type { AccessoryId, BossState, RoomDef, SaveData } from '../types';
import { ALL_ACCESSORY_IDS } from '../world/accessories';

export function createBossState(room: RoomDef, alreadyDefeated: boolean): BossState | null {
  if (!room.bossSpawn) return null;
  const s = room.bossSpawn;
  if (room.bossKind === 'bellKnight') {
    return {
      active: false,
      defeated: alreadyDefeated,
      kind: 'bellKnight',
      name: 'Campanario de la Estrella Lejana',
      title: 'El Caballero de la Campana Agrietada',
      x: s.x,
      y: s.y - 156,
      vx: 0,
      vy: 0,
      w: 108,
      h: 156,
      facing: -1,
      hp: alreadyDefeated ? 0 : 380,
      maxHp: 380,
      displayHp: alreadyDefeated ? 0 : 380,
      phase: 1,
      move: 'idle',
      moveStage: 'windup',
      moveTimer: 0.95,
      moveTargetX: s.x,
      arenaMinX: s.arenaMinX,
      arenaMaxX: s.arenaMaxX,
      floorY: s.floorY,
      hitFlashTimer: 0,
      animTime: 0,
      legPhase: 0,
      eyeGlow: 0.65,
      mouthOpen: 0,
      crackLevel: alreadyDefeated ? 2 : 0,
      lastMove: 'idle',
      koTimer: 0,
      burnTimer: 0,
      burnTickTimer: 0,
      stunTimer: 0,
      comboStep: 0,
      bellRingCooldown: 0,
      hammerAngle: -0.45,
      tollStep: 0,
      tollAnchorX: s.x,
      pendulumTime: 0,
    };
  }
  return {
    active: false,
    defeated: alreadyDefeated,
    kind: 'spider',
    name: 'Nana del Abismo',
    title: 'La Araña Cara de Niño',
    x: s.x,
    y: s.y - 104,
    vx: 0,
    vy: 0,
    w: 126,
    h: 104,
    facing: -1,
    hp: alreadyDefeated ? 0 : 200,
    maxHp: 200,
    displayHp: alreadyDefeated ? 0 : 200,
    phase: 1,
    move: 'idle',
    moveStage: 'windup',
    moveTimer: 1.15,
    moveTargetX: s.x,
    arenaMinX: s.arenaMinX,
    arenaMaxX: s.arenaMaxX,
    floorY: s.floorY,
    hitFlashTimer: 0,
    animTime: 0,
    legPhase: 0,
    eyeGlow: 0.4,
    mouthOpen: 0,
    crackLevel: alreadyDefeated ? 2 : 0,
    lastMove: 'idle',
    koTimer: 0,
    burnTimer: 0,
    burnTickTimer: 0,
  };
}

export function damageBoss(boss: BossState, damage: number): {
  phaseChanged: boolean;
  defeatedNow: boolean;
} {
  if (boss.defeated || boss.move === 'ko') {
    return { phaseChanged: false, defeatedNow: false };
  }
  const prevHp = boss.hp;
  boss.hp = Math.max(0, boss.hp - damage);
  boss.hitFlashTimer = 0.08;

  let phaseChanged = false;
  if (boss.phase === 1 && prevHp > boss.maxHp * 0.5 && boss.hp <= boss.maxHp * 0.5 && boss.hp > 0) {
    boss.phase = 2;
    boss.crackLevel = 1;
    phaseChanged = true;
  }

  let defeatedNow = false;
  if (boss.hp <= 0) {
    boss.move = 'ko';
    boss.moveStage = 'active';
    boss.koTimer = 1.9;
    boss.crackLevel = 2;
    defeatedNow = true;
  }

  return { phaseChanged, defeatedNow };
}

export function serializeSaveData(data: SaveData): string {
  return JSON.stringify(data);
}

export function parseSaveData(raw: string | null): SaveData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) return null;
    if (typeof parsed.checkpointRoom !== 'string') return null;
    const accessories: AccessoryId[] = Array.isArray(parsed.accessories)
      ? parsed.accessories.filter((id) => ALL_ACCESSORY_IDS.includes(id))
      : [];
    const equippedAccessory =
      parsed.equippedAccessory && accessories.includes(parsed.equippedAccessory)
        ? parsed.equippedAccessory
        : null;
    return {
      version: 1,
      roomId: (parsed.roomId as SaveData['roomId']) ?? 'dunas_origen',
      checkpointRoom: parsed.checkpointRoom as SaveData['checkpointRoom'],
      checkpointX: typeof parsed.checkpointX === 'number' ? parsed.checkpointX : 330,
      checkpointY: typeof parsed.checkpointY === 'number' ? parsed.checkpointY : 645,
      maxHp: Math.max(5, Math.min(9, Number(parsed.maxHp) || 5)),
      maxLucidez: Math.max(99, Math.min(198, Number(parsed.maxLucidez) || 99)),
      nailDamage: Math.max(12, Math.min(30, Number(parsed.nailDamage) || 12)),
      hasDash: Boolean(parsed.hasDash),
      hasDoubleJump: Boolean(parsed.hasDoubleJump),
      visitedRooms: Array.isArray(parsed.visitedRooms) ? parsed.visitedRooms : ['dunas_origen'],
      brokenWalls: Array.isArray(parsed.brokenWalls) ? parsed.brokenWalls : [],
      collectedPickups: Array.isArray(parsed.collectedPickups) ? parsed.collectedPickups : [],
      openedGates: Array.isArray(parsed.openedGates) ? parsed.openedGates : [],
      readTablets: Array.isArray(parsed.readTablets) ? parsed.readTablets : [],
      litBraziers: Array.isArray(parsed.litBraziers) ? parsed.litBraziers : [],
      bossDefeated: Boolean(parsed.bossDefeated),
      elapsedSeconds: typeof parsed.elapsedSeconds === 'number' ? parsed.elapsedSeconds : 0,
      relicsFound: typeof parsed.relicsFound === 'number' ? parsed.relicsFound : 0,
      damageTaken: typeof parsed.damageTaken === 'number' ? parsed.damageTaken : 0,
      endingReached: Boolean(parsed.endingReached),
      starmakerChoice:
        parsed.starmakerChoice === 'yes' || parsed.starmakerChoice === 'no' || parsed.starmakerChoice === 'what'
          ? parsed.starmakerChoice
          : 'none',
      talkedNpcs: Array.isArray(parsed.talkedNpcs) ? parsed.talkedNpcs : [],
      explorerRecruited: Boolean(parsed.explorerRecruited),
      relicsSpent: typeof parsed.relicsSpent === 'number' ? Math.max(0, Math.floor(parsed.relicsSpent)) : 0,
      towerBossDefeated: Boolean(parsed.towerBossDefeated),
      towerBossIntroSeen: Boolean(parsed.towerBossIntroSeen),
      towerGateIntroSeen: Boolean(parsed.towerGateIntroSeen),
      towerExitIntroSeen: Boolean(parsed.towerExitIntroSeen),
      crimsonGateExploded: Boolean(parsed.crimsonGateExploded),
      domeNpcMet: Boolean(parsed.domeNpcMet),
      domeWatcherKilled: Boolean(parsed.domeWatcherKilled),
      hasHarkenbell: Boolean(parsed.hasHarkenbell),
      equippedWeapon:
        parsed.equippedWeapon === 'harkenbell' && Boolean(parsed.hasHarkenbell)
          ? 'harkenbell'
          : 'greatsword',
      naureis: typeof parsed.naureis === 'number' ? Math.max(0, Math.floor(parsed.naureis)) : 0,
      accessories,
      equippedAccessory,
    };
  } catch {
    return null;
  }
}

export function computeStarTruthLevel(
  readTablets: Set<string>,
  visitedRooms: Set<string>,
  bossDefeated: boolean
): number {
  let level = 0;
  if (readTablets.has('lore_origen_1') || readTablets.has('lore_cripta_1')) level = 1;
  if (
    readTablets.has('lore_fosa_1') ||
    readTablets.has('lore_obs_1') ||
    readTablets.has('lore_osario_micelio') ||
    bossDefeated
  ) {
    level = 2;
  }
  if (
    visitedRooms.has('nido_estelar') ||
    visitedRooms.has('atalaya_vestibulo') ||
    visitedRooms.has('atalaya_cupula') ||
    visitedRooms.has('umbral_escarlata') ||
    visitedRooms.has('ciudad_hormigas') ||
    readTablets.has('lore_nido_final') ||
    readTablets.has('lore_invernadero_1') ||
    readTablets.has('lore_atalaya_himno')
  ) {
    level = 3;
  }
  return level;
}
