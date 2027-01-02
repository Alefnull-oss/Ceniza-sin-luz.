import type { AccessoryId, BossState, RoomDef, SaveData } from '../types';
import { ALL_ACCESSORY_IDS } from '../world/accessories';
import { SOVEREIGN_NAME, SOVEREIGN_TITLE } from '../world/sovereignLore';

/** El Oidor de la Cuna: a stick insect standing tall on two legs, in silver */
export const SOVEREIGN_BODY = { w: 110, h: 292 } as const;
export const SOVEREIGN_MAX_HP = 440;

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
  if (room.bossKind === 'kabutoWarden') {
    const startX = s.x;
    const startY = s.y - 124;
    return {
      active: false,
      defeated: alreadyDefeated,
      kind: 'kabutoWarden',
      name: 'Kurokabu, Custodio de las Puertas',
      title: 'Escarabajo Rinoceronte · Lanza y Arco',
      x: startX,
      y: startY,
      vx: 0,
      vy: 0,
      w: 84,
      h: 124,
      facing: -1,
      hp: alreadyDefeated ? 0 : 320,
      maxHp: 320,
      displayHp: alreadyDefeated ? 0 : 320,
      phase: 1,
      move: alreadyDefeated ? 'kbYield' : 'kbIdle',
      moveStage: 'windup',
      moveTimer: 0.75,
      moveTargetX: startX,
      arenaMinX: s.arenaMinX,
      arenaMaxX: s.arenaMaxX,
      floorY: s.floorY,
      hitFlashTimer: 0,
      animTime: 0,
      legPhase: 0,
      eyeGlow: 0.6,
      mouthOpen: 0,
      crackLevel: 0,
      lastMove: 'kbIdle',
      koTimer: 0,
      burnTimer: 0,
      burnTickTimer: 0,
      invulnerable: false,
      weapon: 'spear',
      bowDraw: 0,
      aimAngle: Math.PI,
      perchX: s.x,
      perchY: s.floorY - 260,
      scarfPoints: Array.from({ length: 8 }, (_, i) => ({
        x: startX + 42 + i * 11,
        y: startY + 42 + i * 3,
      })),
      afterimages: [],
      crouch: 0,
      kneelBlend: alreadyDefeated ? 1 : 0,
      spearThrust: 0,
      volleyStep: 0,
      deflectFlashTimer: 0,
      yielded: alreadyDefeated,
      bodyTilt: 0,
    };
  }
  if (room.bossKind === 'mistFlea') {
    const startX = s.x;
    const startY = s.floorY - 94;
    return {
      active: false,
      defeated: alreadyDefeated,
      kind: 'mistFlea',
      name: 'Espíritu de la Pulga',
      title: 'Avatar de 毒雾子母刀 · Sables de Niebla Venenosa',
      x: startX,
      y: startY,
      vx: 0,
      vy: 0,
      w: 62,
      h: 94,
      facing: -1,
      hp: alreadyDefeated ? 0 : 640,
      maxHp: 640,
      displayHp: alreadyDefeated ? 0 : 640,
      phase: 1,
      move: alreadyDefeated ? 'mfRespect' : 'mfIdle',
      moveStage: 'windup',
      moveTimer: 0.7,
      moveTargetX: startX,
      arenaMinX: s.arenaMinX,
      arenaMaxX: s.arenaMaxX,
      floorY: s.floorY,
      hitFlashTimer: 0,
      animTime: 0,
      legPhase: 0,
      eyeGlow: 0.85,
      mouthOpen: 0,
      crackLevel: 0,
      lastMove: 'mfIdle',
      koTimer: 0,
      burnTimer: 0,
      burnTickTimer: 0,
      poisonTimer: 0,
      poisonTickTimer: 0,
      invulnerable: false,
      yellowPhase: false,
      yellowPauseDone: false,
      poseBlend: 0,
      spinAngle: 0,
      crouch: 0,
      kneelBlend: alreadyDefeated ? 1 : 0,
      bodyTilt: 0,
      grabTimer: 0,
      grabHitDone: false,
      grabStage: 'none',
      grabMissSpin: false,
      comboCount: 0,
      flourishPending: false,
      deflectFlashTimer: 0,
      yielded: alreadyDefeated,
      respectTimer: alreadyDefeated ? 1 : 0,
      motherAngle: 0.25,
      sonAngle: -0.55,
      targetMotherAngle: 0.25,
      targetSonAngle: -0.55,
      motherVel: 0,
      sonVel: 0,
      headTilt: 0,
      strideBounce: 0,
      bladeTrails: { mother: [], son: [] },
      squashX: 1,
      squashY: 1,
      danceLean: 0,
      spinPhase: 0,
      slashRibbons: [],
      expandingCuts: [],
      capePoints: Array.from({ length: 10 }, (_, i) => ({
        x: startX + 31 + i * 7.5,
        y: startY + 34 + i * 3.2,
      })),
      mistGhosts: [],
    };
  }
  if (room.bossKind === 'moonChoir') {
    const cx = s.x;
    const cy = s.floorY - 195;
    const nodes = Array.from({ length: 5 }, (_, i) => {
      const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
      return {
        id: `choir_ring_${i}`,
        angle,
        orbitRadius: 152,
        x: cx + Math.cos(angle) * 152,
        y: cy + Math.sin(angle) * 152 * 0.72,
        radius: 26,
        hitFlash: 0,
        wobble: i * 1.1,
        kind: (i % 2 === 0 ? 'silver' : 'chord') as 'silver' | 'chord',
        shatteredTimer: alreadyDefeated ? 10 : 0,
      };
    });
    return {
      active: false,
      defeated: alreadyDefeated,
      kind: 'moonChoir',
      name: 'El Coro de Plata',
      title: 'La Mitad sin Cantar · Ocular Mayor',
      x: s.x - 42,
      y: s.floorY - 245,
      vx: 0,
      vy: 0,
      w: 84,
      h: 96,
      facing: -1,
      hp: alreadyDefeated ? 0 : 420,
      maxHp: 420,
      displayHp: alreadyDefeated ? 0 : 420,
      phase: 1,
      move: alreadyDefeated ? 'mcBroken' : 'mcIdle',
      moveStage: 'windup',
      moveTimer: 0.85,
      moveTargetX: s.x,
      arenaMinX: s.arenaMinX,
      arenaMaxX: s.arenaMaxX,
      floorY: s.floorY,
      hitFlashTimer: 0,
      animTime: 0,
      legPhase: 0,
      eyeGlow: 0.7,
      mouthOpen: 0,
      crackLevel: alreadyDefeated ? 2 : 0,
      lastMove: 'mcIdle',
      koTimer: 0,
      burnTimer: 0,
      burnTickTimer: 0,
      poisonTimer: 0,
      poisonTickTimer: 0,
      invulnerable: false,
      choirBeatTimer: 0,
      choirBeatPhase: 0,
      choirBeatCount: 0,
      choirNodes: nodes,
      choirFrostPools: [],
      choirMelchor: {
        x: s.arenaMinX + 190,
        y: s.floorY,
        targetY: s.floorY,
        cutting: false,
        cutTimer: 0,
        cutsDone: 0,
        vulnTimer: 0,
      },
      choirBerceuseActive: false,
      choirBerceuseProgress: 0,
      choirBerceuseHits: 0,
      choirShieldOpen: false,
      choirWaveIndex: 0,
      choirCradleY: cy,
      choirBrokenFlash: 0,
      choirChildPresent: true,
      choirEnded: alreadyDefeated,
      expandingCuts: [],
    };
  }
  if (room.bossKind === 'sovereign') {
    return {
      active: false,
      defeated: alreadyDefeated,
      kind: 'sovereign',
      name: SOVEREIGN_NAME,
      title: SOVEREIGN_TITLE,
      x: s.x - SOVEREIGN_BODY.w * 0.5,
      y: s.floorY - SOVEREIGN_BODY.h,
      vx: 0,
      vy: 0,
      w: SOVEREIGN_BODY.w,
      h: SOVEREIGN_BODY.h,
      facing: -1,
      hp: alreadyDefeated ? 0 : SOVEREIGN_MAX_HP,
      maxHp: SOVEREIGN_MAX_HP,
      displayHp: alreadyDefeated ? 0 : SOVEREIGN_MAX_HP,
      phase: 1,
      move: alreadyDefeated ? 'svKneel' : 'svAudience',
      moveStage: 'windup',
      moveTimer: 0.9,
      moveTargetX: s.x,
      arenaMinX: s.arenaMinX,
      arenaMaxX: s.arenaMaxX,
      floorY: s.floorY,
      hitFlashTimer: 0,
      animTime: 0,
      legPhase: 0,
      eyeGlow: 0.75,
      mouthOpen: 0,
      crackLevel: alreadyDefeated ? 2 : 0,
      lastMove: 'svAudience',
      koTimer: 0,
      burnTimer: 0,
      burnTickTimer: 0,
      poisonTimer: 0,
      poisonTickTimer: 0,
      invulnerable: false,
      sovereignPlates: 0,
      sovereignGroovesOpen: 0,
      sovereignStaggerTimer: 0,
      sovereignStaggerCount: 0,
      sovereignScreechCharge: 0,
      sovereignSphereHits: 0,
      sovereignScreechFast: false,
      sovereignNails: [],
      sovereignMarks: [],
      sovereignWaves: [],
      sovereignTentacles: [],
      sovereignMirror: null,
      sovereignSlapIndex: 0,
      sovereignSlapCount: 0,
      sovereignSlapStage: 'windup',
      sovereignSlapTimer: 0,
      sovereignSlapHit: false,
      sovereignSlapHigh: false,
      sovereignAura: 0,
      sovereignChargeHit: false,
      sovereignChargeDir: -1,
      sovereignChargeSteps: 0,
      sovereignVerse: 0,
      sovereignCued: {},
      sovereignCharges: [],
      sovereignEchoBonus: 0,
      sovereignStepPos: 0,
      sovereignBarCount: 0,
      sovereignBeatTimer: 0,
      sovereignEnded: alreadyDefeated,
      sovereignKneel: alreadyDefeated ? 1 : 0,
      sovereignLean: 0,
      sovereignCapePoints: [],
      expandingCuts: [],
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
  if (boss.defeated || boss.move === 'ko' || boss.move === 'kbYield' || boss.move === 'mcBroken' || boss.move === 'svKneel' || boss.move === 'svSentence') {
    return { phaseChanged: false, defeatedNow: false };
  }
  if (boss.invulnerable) {
    boss.deflectFlashTimer = 0.28;
    return { phaseChanged: false, defeatedNow: false };
  }
  const prevHp = boss.hp;
  boss.hp = Math.max(0, boss.hp - damage);
  boss.hitFlashTimer = 0.08;

  let phaseChanged = false;
  if (boss.phase === 1 && prevHp > boss.maxHp * 0.5 && boss.hp <= boss.maxHp * 0.5 && boss.hp > 0) {
    boss.phase = 2;
    boss.crackLevel = boss.kind === 'kabutoWarden' ? 0 : 1;
    phaseChanged = true;
  }

  let defeatedNow = false;
  if (boss.hp <= 0) {
    if (boss.kind === 'kabutoWarden') {
      // Non-lethal honor duel: Kurokabu kneels and yields instead of dying!
      boss.move = 'kbYield';
      boss.moveStage = 'active';
      boss.koTimer = 2.1;
      boss.yielded = true;
      boss.invulnerable = true;
      boss.vx = 0;
      boss.vy = 0;
    } else if (boss.kind === 'mistFlea') {
      // Spirit yields in respect and grants 毒雾子母刀 (Dú wù zǐ mǔ dāo)
      boss.move = 'mfRespect';
      boss.moveStage = 'active';
      boss.koTimer = 2.6;
      boss.yielded = true;
      boss.invulnerable = true;
      boss.yellowPhase = false;
      boss.vx = 0;
      boss.vy = 0;
      boss.respectTimer = 0;
    } else if (boss.kind === 'sovereign') {
      // The sentence falls: the Oidor kneels as ÉL answers the stolen bell
      boss.move = 'svSentence';
      boss.moveStage = 'active';
      boss.koTimer = 3.2;
      boss.crackLevel = 2;
      boss.invulnerable = true;
    } else if (boss.kind === 'moonChoir') {
      boss.move = 'mcBroken';
      boss.moveStage = 'active';
      boss.koTimer = 2.6;
      boss.choirBrokenFlash = 1.0;
      boss.crackLevel = 2;
      boss.invulnerable = true;
    } else {
      boss.move = 'ko';
      boss.moveStage = 'active';
      boss.koTimer = 1.9;
      boss.crackLevel = 2;
    }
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
      hasPoisonSabers: Boolean(parsed.hasPoisonSabers),
      equippedWeapon:
        parsed.equippedWeapon === 'harkenbell' && Boolean(parsed.hasHarkenbell)
          ? 'harkenbell'
          : parsed.equippedWeapon === 'poisonSabers' && Boolean(parsed.hasPoisonSabers)
            ? 'poisonSabers'
            : 'greatsword',
      naureis: typeof parsed.naureis === 'number' ? Math.max(0, Math.floor(parsed.naureis)) : 0,
      accessories,
      equippedAccessory,
      bambooBossDefeated: Boolean(parsed.bambooBossDefeated),
      fleaBossDefeated: Boolean(parsed.fleaBossDefeated),
      fleaBossIntroSeen: Boolean(parsed.fleaBossIntroSeen),
      act2Beat0Seen: Boolean(parsed.act2Beat0Seen),
      echoVoice: Boolean(parsed.echoVoice),
      echoStep: Boolean(parsed.echoStep),
      echoSilence: Boolean(parsed.echoSilence),
      moonChoirDefeated: Boolean(parsed.moonChoirDefeated),
      moonChoirIntroSeen: Boolean(parsed.moonChoirIntroSeen),
      sovereignDefeated: Boolean(parsed.sovereignDefeated),
      laNotaFound: Boolean(parsed.laNotaFound),
      boatRecovered: Boolean(parsed.boatRecovered),
      tideReaderReady: Boolean(parsed.tideReaderReady),
      aqueductGateOpened: Boolean(parsed.aqueductGateOpened),
      saltSeaReady: Boolean(parsed.saltSeaReady),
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
    visitedRooms.has('bosque_bambu') ||
    visitedRooms.has('ciudad_bambu') ||
    readTablets.has('lore_nido_final') ||
    readTablets.has('lore_invernadero_1') ||
    readTablets.has('lore_atalaya_himno')
  ) {
    level = 3;
  }
  return level;
}
