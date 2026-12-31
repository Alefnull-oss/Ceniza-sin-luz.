import assert from 'node:assert/strict';
import test from 'node:test';
import {
  EMPTY_ACT2_PROGRESS,
  countAct2Echoes,
  countSaltSeaToll,
  getEchoBanner,
  getSaltSeaMapLabel,
  isMelchorBeat3Ready,
  isSaltSeaCrossingReady,
} from './act2Progress';
import { getMoodScoreProfile } from './audio/harmonyTheory';
import {
  createInitialChoirNodes,
  damageMoonChoirNode,
  getChoirBeatDuration,
  interruptBerceuse,
  triggerChildWard,
} from './controller/moonChoirBossSystem';
import type { ControllerContext } from './controller/types';
import { buildNpcDialoguePayload } from './controller/worldInteractions';
import { createBossState, parseSaveData, serializeSaveData } from './physics/bossAndSave';
import { WORLD_ROOMS } from './world';
import type { SaveData } from './types';

function makeStubCtx(overrides: Partial<ControllerContext> = {}): ControllerContext {
  const audioStub = {
    playLullabyMotif: () => {},
    playSilverChordSfx: () => {},
    playFrostCrackSfx: () => {},
    playSacredBell: () => {},
    playPlayerHurt: () => {},
    playDiscovery: () => {},
    playHit: () => {},
    setBossPhase: () => {},
    setMood: () => {},
    setDialogueDuck: () => {},
    isMuted: () => false,
  } as unknown as ControllerContext['audio'];

  return {
    audio: audioStub,
    phase: 'playing',
    endReason: null,
    room: WORLD_ROOMS.ocular_mayor,
    player: {
      x: 500,
      y: 690,
      w: 28,
      h: 54,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: 5,
      maxHp: 5,
      lucidez: 99,
      maxLucidez: 99,
      nailDamage: 18,
      invulnTimer: 0,
    } as unknown as ControllerContext['player'],
    enemies: [],
    boss: null,
    projectiles: [],
    dashGhosts: [],
    visitedRooms: new Set(['dunas_origen']),
    brokenWalls: new Set(),
    collectedPickups: new Set(),
    openedGates: new Set(),
    readTablets: new Set(),
    litBraziers: new Set(),
    talkedNpcs: new Set(),
    npcAnims: {},
    starmakerChoice: 'none',
    bossDefeated: false,
    towerBossDefeated: false,
    towerBossIntroSeen: false,
    domeNpcMet: false,
    domeWatcherKilled: false,
    domeSceneMode: 'dialogue',
    hasHarkenbell: false,
    equippedWeapon: 'greatsword',
    towerGateIntroSeen: false,
    towerExitIntroSeen: false,
    crimsonGateExploded: false,
    bambooBossDefeated: false,
    fleaBossDefeated: false,
    fleaBossIntroSeen: false,
    activeMistFleaIntro: false,
    hasPoisonSabers: false,
    mistClouds: [],
    act2Beat0Seen: false,
    echoVoice: false,
    echoStep: false,
    echoSilence: false,
    moonChoirDefeated: false,
    moonChoirIntroSeen: false,
    laNotaFound: false,
    boatRecovered: false,
    tideReaderReady: false,
    aqueductGateOpened: false,
    saltSeaReady: false,
    activeEchoBanner: null,
    echoBannerKey: 0,
    gateSceneMode: 'enter',
    activeBossIntro: false,
    activeBossOutro: false,
    activeDomeScene: false,
    activeGateIntro: false,
    bellStates: {},
    crumbleStates: {},
    bounceStates: {},
    endingReached: false,
    elapsedSeconds: 0,
    relicsFound: 0,
    relicsSpent: 0,
    explorerRecruited: false,
    companion: null,
    damageTaken: 0,
    deathMessage: '',
    zoneBannerKey: 0,
    hitstopTimer: 0,
    shakeTrauma: 0,
    defeatBeatTimer: 0,
    projCounter: 0,
    analogX: 0,
    jumpWasHeld: false,
    activeLore: null,
    activeDialogue: null,
    activeDiscovery: null,
    mapOpen: false,
    inventoryOpen: false,
    shopOpen: false,
    naureis: 0,
    shopKeeper: 'kan',
    accessories: new Set(),
    equippedAccessory: null,
    hotSpringReturn: null,
    hasSavedGame: false,
    nearbyInteractable: null,
    transition: null,
    isHeld: () => false,
    clearInputs: () => {},
    spawnParticle: () => {},
    burstParticles: () => {},
    persistSave: () => {},
    emitHud: () => {},
    handlePlayerPostHit: () => {},
    triggerTowerBossIntro: () => {},
    finishTowerBossIntro: () => {},
    triggerTowerBossOutro: () => {},
    finishTowerBossOutro: () => {},
    triggerTowerGateIntro: () => {},
    finishTowerGateIntro: () => {},
    openDomeScene: () => {},
    closeDomeScene: () => {},
    onDomeFatalStrike: () => {},
    finishDomeExecution: () => {},
    equipWeapon: () => {},
    equipAccessory: () => {},
    triggerMistFleaIntro: () => {},
    finishMistFleaIntro: () => {},
    grantPoisonSabersRelic: () => {},
    onMoonChoirDefeated: () => {},
    triggerAct2Event: () => {},
    triggerEchoBanner: () => {},
    enterActTwo: () => {},
    ...overrides,
  };
}

test('all 6 new Lunar East and sunken dock rooms exist and connect bidirectionally', () => {
  const newRooms = [
    'barrio_cuerdas',
    'taller_hilos',
    'escalera_vigilia',
    'celda_oyentes',
    'ocular_mayor',
    'embarcadero_hundido',
  ] as const;

  for (const id of newRooms) {
    const room = WORLD_ROOMS[id];
    assert.ok(room, `room ${id} must exist`);
    const links = [...room.exits, ...(room.doors ?? [])];
    assert.ok(links.length > 0, `room ${id} must have at least one exit or door`);
    for (const link of links) {
      const target = WORLD_ROOMS[link.targetRoom];
      assert.ok(target, `target ${link.targetRoom} from ${id} must exist`);
      const backLinks = [...target.exits, ...(target.doors ?? [])];
      assert.ok(
        backLinks.some((b) => b.targetRoom === id),
        `${link.targetRoom} must link back to ${id}`
      );
    }
  }
  assert.ok(WORLD_ROOMS.comun_lunar.exits.some((e) => e.targetRoom === 'barrio_cuerdas'));
  assert.ok((WORLD_ROOMS.barrio_canales.doors ?? []).some((d) => d.targetRoom === 'embarcadero_hundido'));
  assert.equal(WORLD_ROOMS.ocular_mayor.bossKind, 'moonChoir');
  assert.ok(WORLD_ROOMS.embarcadero_hundido.pickups.some((p) => p.kind === 'boatKey'));
});

test('Act 2 echo progression, Beat 3 trigger, and Salt Sea map labels work accurately', () => {
  assert.equal(countAct2Echoes(EMPTY_ACT2_PROGRESS), 0);
  assert.equal(isMelchorBeat3Ready(EMPTY_ACT2_PROGRESS, false), false);
  assert.equal(isMelchorBeat3Ready(EMPTY_ACT2_PROGRESS, true), true);

  const twoEchoes = { ...EMPTY_ACT2_PROGRESS, echoVoice: true, echoStep: true };
  assert.equal(countAct2Echoes(twoEchoes), 2);
  assert.equal(isMelchorBeat3Ready(twoEchoes, false), true);
  assert.equal(getSaltSeaMapLabel(twoEchoes).subtitle, 'Sin barca · Ve al Ocular');

  const withNote = { ...twoEchoes, echoSilence: true, laNotaFound: true, boatRecovered: true };
  assert.equal(countSaltSeaToll(withNote), 1);
  assert.equal(isSaltSeaCrossingReady(withNote), false);
  assert.equal(getSaltSeaMapLabel(withNote).subtitle, 'Peaje 1/3 · Con La Nota');

  const ready = { ...withNote, tideReaderReady: true, aqueductGateOpened: true };
  assert.equal(isSaltSeaCrossingReady(ready), true);
  assert.equal(getSaltSeaMapLabel(ready).ready, true);
  assert.match(getSaltSeaMapLabel(ready).subtitle, /Acto 2\.5/);

  assert.equal(getEchoBanner('laNota').title, 'La Nota');
  assert.equal(getEchoBanner('beat0').title, '¿Qué canta al este?');
});

test('El Coro de Plata: Song Rings take damage, Phase 2 triggers at 50% HP, Berceuse interrupts, defeat breaks lullaby', () => {
  const boss = createBossState(WORLD_ROOMS.ocular_mayor, false)!;
  assert.equal(boss.kind, 'moonChoir');
  boss.active = true;
  boss.choirNodes = createInitialChoirNodes(960, 555, 5, 152);

  const ctx = makeStubCtx({ boss });
  assert.equal(getChoirBeatDuration(1), 120 / 148);
  assert.equal(getChoirBeatDuration(2), 120 / 168);

  // Swinging at the sleeping child ripples the stasis barrier without dealing any damage
  const hpBeforeWard = boss.hp;
  triggerChildWard(ctx, boss);
  assert.equal(boss.hp, hpBeforeWard);
  assert.equal(boss.choirChildGuardFlash, 1.0);
  assert.ok((boss.choirHintTimer ?? 0) > 0);

  // Hitting a valid Song Ring damages the boss
  const normalHit = damageMoonChoirNode(ctx, boss, 'choir_ring_0', 30);
  assert.equal(normalHit.hit, true);
  assert.ok(normalHit.damageApplied >= 30);

  // Melchor cable-cut window amplifies Song Ring damage
  boss.choirShieldOpen = true;
  const vulnHit = damageMoonChoirNode(ctx, boss, 'choir_ring_1', 30);
  assert.ok(vulnHit.damageApplied > normalHit.damageApplied);

  // Push past 50% HP -> Phase 2 ("Coda")
  boss.hp = Math.floor(boss.maxHp * 0.5) + 5;
  const p2 = damageMoonChoirNode(ctx, boss, 'choir_ring_2', 40);
  assert.equal(p2.phaseChanged, true);
  assert.equal(boss.phase, 2);
  assert.equal(boss.move, 'mcCodaTransition');

  // Berceuse snare breaks on second slash
  boss.choirBerceuseActive = true;
  boss.choirBerceuseHits = 0;
  assert.equal(interruptBerceuse(ctx, boss), false);
  assert.equal(interruptBerceuse(ctx, boss), true);
  assert.equal(boss.choirBerceuseActive, false);

  // Final hit triggers mcBroken
  boss.hp = 10;
  const ko = damageMoonChoirNode(ctx, boss, 'choir_ring_3', 40);
  assert.equal(ko.defeatedNow, true);
  assert.equal(boss.move, 'mcBroken');
});

test('moonStrings and moonChoirBoss music profiles exist and moonChoirBoss preserves silence gaps', () => {
  const strings = getMoodScoreProfile('moonStrings');
  const choir = getMoodScoreProfile('moonChoirBoss');
  assert.ok(strings, 'moonStrings mood must exist');
  assert.ok(choir, 'moonChoirBoss mood must exist');
  assert.equal(strings.stepsPerBar, 16);
  assert.equal(choir.stepsPerBar, 16);
  assert.ok(choir.melodyA.some((s) => s === null), 'moonChoirBoss melodyA must have deliberate silence gaps');
  assert.ok(choir.melodyB.some((s) => s === null), 'moonChoirBoss melodyB must have deliberate silence gaps');
});

test('Act 2 flags round-trip through parseSaveData cleanly', () => {
  const save: SaveData = {
    version: 1,
    roomId: 'ocular_mayor',
    checkpointRoom: 'escalera_vigilia',
    checkpointX: 1460,
    checkpointY: 405,
    maxHp: 6,
    maxLucidez: 132,
    nailDamage: 18,
    hasDash: true,
    hasDoubleJump: true,
    visitedRooms: ['aldea_ceniza', 'comun_lunar', 'barrio_cuerdas', 'ocular_mayor'],
    brokenWalls: [],
    collectedPickups: ['pickup_boat_key'],
    openedGates: [],
    readTablets: ['lore_cenote_agua'],
    litBraziers: ['brazier_escalera_top'],
    bossDefeated: true,
    elapsedSeconds: 420,
    relicsFound: 3,
    damageTaken: 2,
    endingReached: false,
    starmakerChoice: 'no',
    talkedNpcs: ['moon_melchor_met'],
    explorerRecruited: true,
    relicsSpent: 1,
    towerBossDefeated: true,
    towerBossIntroSeen: true,
    towerGateIntroSeen: true,
    towerExitIntroSeen: true,
    crimsonGateExploded: true,
    domeNpcMet: true,
    domeWatcherKilled: false,
    hasHarkenbell: true,
    hasPoisonSabers: true,
    equippedWeapon: 'greatsword',
    naureis: 80,
    accessories: [],
    equippedAccessory: null,
    bambooBossDefeated: true,
    fleaBossDefeated: true,
    fleaBossIntroSeen: true,
    act2Beat0Seen: true,
    echoVoice: true,
    echoStep: true,
    echoSilence: true,
    moonChoirDefeated: true,
    moonChoirIntroSeen: true,
    laNotaFound: true,
    boatRecovered: true,
    tideReaderReady: true,
    aqueductGateOpened: true,
    saltSeaReady: true,
  };
  const parsed = parseSaveData(serializeSaveData(save));
  assert.ok(parsed);
  assert.equal(parsed.act2Beat0Seen, true);
  assert.equal(parsed.echoVoice, true);
  assert.equal(parsed.echoStep, true);
  assert.equal(parsed.echoSilence, true);
  assert.equal(parsed.moonChoirDefeated, true);
  assert.equal(parsed.laNotaFound, true);
  assert.equal(parsed.boatRecovered, true);
  assert.equal(parsed.tideReaderReady, true);
  assert.equal(parsed.aqueductGateOpened, true);
  assert.equal(parsed.saltSeaReady, true);
});

test('Canon dialogues: Ahau opens gate by debt not faith; Orador Rojo gives Echo 1 fallback', () => {
  const orador = WORLD_ROOMS.ciudad_hormigas.npcs!.find((n) => n.id === 'npc_ant_fanatico_plaza')!;
  const oradorDlg = buildNpcDialoguePayload(makeStubCtx({ room: WORLD_ROOMS.ciudad_hormigas }), orador, false);
  assert.ok(oradorDlg.options?.some((o) => o.act2Event === 'echoVoice'));

  const ahau = WORLD_ROOMS.santuario_hormiguero.npcs!.find((n) => n.id === 'npc_sacerdote_rojo')!;
  const ahauDlg = buildNpcDialoguePayload(
    makeStubCtx({ room: WORLD_ROOMS.santuario_hormiguero, laNotaFound: true, aqueductGateOpened: false }),
    ahau,
    false
  );
  assert.ok(ahauDlg.lines.some((l) => l.includes('La fiebre se detuvo')));
  assert.ok(ahauDlg.lines.some((l) => l.includes('Ni una plegaria')));
  assert.ok(ahauDlg.options?.some((o) => o.act2Event === 'aqueductGateOpened'));
});
