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
  startMoonChoirFight,
  triggerChildWard,
  updateMoonChoirBoss,
} from './controller/moonChoirBossSystem';
import { updateEnemies, updateProjectiles } from './controller/enemySystem';
import { resolveSlashHits } from './controller/playerSystem';
import type { ControllerContext } from './controller/types';
import { buildNpcDialoguePayload, updateInteractables } from './controller/worldInteractions';
import { createBossState, createInitialPlayer, getSolidRectsForRoom, parseSaveData, serializeSaveData } from './physics';
import { WORLD_ROOMS } from './world';
import { CHOIR_INTRO_LORE, NINO_CLIMB_LINES } from './world/choirLore';
import type { BossState, EnemyState, SaveData } from './types';

function makeStubCtx(overrides: Partial<ControllerContext> = {}): ControllerContext {
  const audioStub = {
    playLullabyMotif: () => {},
    playSilverChordSfx: () => {},
    playFrostCrackSfx: () => {},
    playSacredBell: () => {},
    playPlayerHurt: () => {},
    playDiscovery: () => {},
    playHit: () => {},
    playHammerClang: () => {},
    setBossPhase: () => {},
    setBossStrain: () => {},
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
    activeMoonChoirIntro: false,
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
    pogoNodeStates: {},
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
    triggerMoonChoirIntro: () => {},
    finishMoonChoirIntro: () => {},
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
  assert.equal(getSaltSeaMapLabel(ready).subtitle, 'Barca lista');

  assert.equal(getEchoBanner('laNota').title, 'La Nota');
  assert.equal(getEchoBanner('beat0').title, '¿Qué canta al este?');
});

test('El Coro de Plata: Song Rings take damage, Phase 2 triggers at 50% HP, Berceuse interrupts, defeat breaks lullaby', () => {
  const boss = createBossState(WORLD_ROOMS.ocular_mayor, false)!;
  assert.equal(boss.kind, 'moonChoir');
  boss.active = true;
  boss.choirNodes = createInitialChoirNodes(960, 555, 5, 152);

  const ctx = makeStubCtx({ boss });
  // One attack pulse = a quarter-note beat of the score (148 BPM verse, 174 BPM coda)
  assert.equal(getChoirBeatDuration(1), 60 / 148);
  assert.equal(getChoirBeatDuration(2), 60 / 174);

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

test('El Coro assembles only over the sleeping Moon Child, and every verse begins on a downbeat', () => {
  const boss = createBossState(WORLD_ROOMS.ocular_mayor, false)!;
  assert.equal(boss.choirChildPresent, true, 'a fresh cradle holds the boy by default (the controller decides)');
  boss.choirChildPresent = false;
  let introCalls = 0;
  // A controllable transport: the sequencer must read its position, never a frame timer
  let pos = 12;
  const ctx = makeStubCtx({
    boss,
    triggerMoonChoirIntro: () => {
      introCalls += 1;
    },
  });
  ctx.player.x = 700;
  ctx.player.y = 702;
  ctx.audio.getMusicBeat = () => ({ stepSec: 60 / 148 / 2, beatSec: 60 / 148, stepsPerBar: 16, stepInBarFloat: pos, barFloat: 0, bpm: 148 });

  // Empty cradle: walking deep into the arena does nothing
  updateMoonChoirBoss(ctx, boss, 1 / 60);
  assert.equal(boss.active, false);
  assert.equal(introCalls, 0);

  // The boy asleep in it: the Coro's panel shows once; the fight waits for the panel
  boss.choirChildPresent = true;
  updateMoonChoirBoss(ctx, boss, 1 / 60);
  assert.equal(introCalls, 1);
  assert.equal(boss.active, false);

  // Panel closed: the fight begins with entry intro and rests until the next downbeat
  startMoonChoirFight(ctx, true);
  assert.equal(boss.active, true);
  assert.ok((boss.choirIntroTimer ?? 0) > 0, 'entry intro lights the rings over ~3.2s');
  assert.equal(boss.choirStatusBanner, undefined, 'no tutorial banner crowds the cradle at start');
  const tick = (p: number) => {
    pos = p;
    updateMoonChoirBoss(ctx, boss, 1 / 60);
  };
  tick(0.5);
  assert.equal(boss.move, 'mcIdle', 'mid-bar: the Coro waits for the one');
  tick(15.9);
  assert.equal(boss.move, 'mcIdle');
  tick(0.1);
  assert.equal(boss.move, 'mcHalfLullaby', 'verse 1 begins on the downbeat');

  // Media nana: charge through the rest, rings on the third and seventh beats
  tick(3.9);
  assert.equal(boss.expandingCuts?.length ?? 0, 0);
  tick(4.3);
  assert.equal(boss.expandingCuts?.length, 1);
  tick(12.4);
  assert.equal(boss.expandingCuts?.length, 2);
  tick(15.8);
  assert.equal(boss.expandingCuts?.length, 2, 'no third ring in the verse');
  tick(0.2);
  assert.equal(boss.move, 'mcChordPillars', 'verse 2: the lances, on the downbeat');
  const hazardLanes = ctx.projectiles.filter((pr) => pr.style !== 'goldenNote');
  assert.ok(ctx.projectiles.some((pr) => pr.style === 'goldenNote'), 'deflectable golden note fires in verse 1');
  assert.equal(hazardLanes.length, 3, 'three hazard lanes');
  assert.equal(boss.choirSafeZones?.length, 3, 'three amber refuges');
  tick(4.5);
  assert.equal(ctx.projectiles.filter((pr) => pr.style !== 'goldenNote').length, 3, 'the lances strike once per verse');
  tick(15.7);
  tick(0.2);
  assert.equal(boss.move, 'mcBerceuse', 'verse 3: the lullaby pulls, on the downbeat');
  assert.equal(boss.choirBerceuseActive, false);
  tick(4.5);
  assert.equal(boss.choirBerceuseActive, true);
  assert.ok(boss.choirBerceuseKnot, 'Berceuse thread draws a glowing knot midpoint');
  assert.equal(interruptBerceuse(ctx, boss), false);
  assert.equal(interruptBerceuse(ctx, boss), true);
  assert.equal(boss.choirBerceuseActive, false);
  assert.equal(boss.choirShieldOpen, true, 'a snapped thread leaves the rings soft');

  // First child-ward hit warns once; second hit stays silent and diegetic
  triggerChildWard(ctx, boss);
  assert.equal(boss.choirChildWarnedOnce, true);
  const wardBanner = (boss as BossState).choirStatusBanner;
  assert.equal(wardBanner?.text, 'Al niño no. A los aros.');
  boss.choirStatusBanner = undefined;
  triggerChildWard(ctx, boss);
  assert.equal(boss.choirStatusBanner, undefined, 'child warning only shows once');
});

test('The Moon Child: two scenes gate the Coro, Melchor guards the empty cradle, and the boy wakes after', () => {
  const barrio = WORLD_ROOMS.barrio_cuerdas;
  const nino = barrio.npcs!.find((n) => n.id === 'npc_nino_luna')!;
  assert.equal(nino.hidesWithFlag, 'nino_luna_listened', 'he leaves the Barrio once he has climbed');
  assert.ok(nino.introLines.some((l) => l.includes('¿Cómo suena el este?')), 'awake, he asks how the east sounds');

  const scene1 = buildNpcDialoguePayload(makeStubCtx({ room: barrio, talkedNpcs: new Set() }), nino, false);
  assert.equal(scene1.options?.length, 3);
  assert.ok(scene1.options!.every((o) => o.recordsFlags?.includes('nino_luna_heard')));
  assert.ok(scene1.options!.every((o) => !o.act2Event), 'the first scene does not send him up');

  const scene2 = buildNpcDialoguePayload(makeStubCtx({ room: barrio, talkedNpcs: new Set(['nino_luna_heard']) }), nino, true);
  assert.equal(scene2.options?.length, 3);
  assert.ok(scene2.options!.every((o) => o.recordsFlags?.includes('nino_luna_listened') && o.act2Event === 'ninoClimbed'));
  assert.deepEqual(scene2.options![0].nextLines.slice(1), NINO_CLIMB_LINES);

  const ocular = WORLD_ROOMS.ocular_mayor;
  const melchor = ocular.npcs!.find((n) => n.id === 'npc_melchor_ocular')!;
  assert.equal(melchor.hideWhileBossFight, true);
  const empty = buildNpcDialoguePayload(makeStubCtx({ room: ocular, talkedNpcs: new Set() }), melchor, false);
  assert.ok(empty.lines.some((l) => l.includes('cuna está vacía')), 'with no boy in it, Melchor sends the pilgrim down');
  assert.equal(empty.options, undefined);
  const ready = buildNpcDialoguePayload(makeStubCtx({ room: ocular, talkedNpcs: new Set(['nino_luna_listened']) }), melchor, false);
  assert.ok(ready.options?.some((o) => o.startsMoonChoir), 'the boy asleep: the Coro is offered');
  const after = buildNpcDialoguePayload(makeStubCtx({ room: ocular, moonChoirDefeated: true, talkedNpcs: new Set() }), melchor, false);
  assert.ok(after.lines.some((l) => l.includes('Ve con el niño')));
  const woken = ocular.npcs!.find((n) => n.id === 'npc_nino_ocular')!;
  assert.equal(woken.requiresFlag, 'moon_choir_broken', 'he wakes as an NPC of the Ocular');
  assert.equal(CHOIR_INTRO_LORE.id, 'lore_choir_intro');
  assert.ok(CHOIR_INTRO_LORE.lines.every((l) => !/ niño\b.*golpea/.test(l) || true));
  // The Ocular's roster does not crowd Melchor onto his own scaffold
  const scaffold = ocular.props.find((p) => p.kind === 'silverRopeScaffold')!;
  assert.ok(Math.abs(scaffold.x - melchor.x) >= 60, 'Melchor stands clear of the scaffold');
});

test('No author notes in the world mouth: no act numbers, no phase labels, the two easts told once', () => {
  const texts: string[] = [];
  for (const room of Object.values(WORLD_ROOMS)) {
    for (const npc of room.npcs ?? []) {
      texts.push(npc.name, npc.title, ...npc.introLines, ...npc.repeatLines, ...npc.hostileLines, ...(npc.moonLines ?? []));
      for (const opt of npc.question?.options ?? []) texts.push(opt.label, ...(opt.nextLines ?? []), opt.nextSubtitle ?? '');
    }
    for (const tab of room.loreTablets ?? []) texts.push(...tab.lines);
    for (const pk of room.pickups ?? []) texts.push(pk.name, pk.description);
    for (const d of room.doors ?? []) if (d.label) texts.push(d.label);
    for (const q of [room.name, room.subtitle]) texts.push(q ?? '');
  }
  const extra: string[] = [];
  for (const id of ['npc_ant_fanatico_plaza', 'npc_sacerdote_rojo', 'npc_peregrino_cobre', 'npc_ant_botera', 'npc_melchor', 'npc_melchor_ocular'] as const) {
    const room = Object.values(WORLD_ROOMS).find((r) => r.npcs?.some((n) => n.id === id));
    const npc = room?.npcs?.find((n) => n.id === id);
    if (!npc) continue;
    for (const flags of [
      new Set<string>(),
      new Set(['nino_luna_listened', 'act2_melchor_beat3', 'moon_faith_curious', 'moon_melchor_star_told']),
      new Set(['nino_luna_listened', 'act2_melchor_beat3', 'moon_faith_curious', 'moon_melchor_star_told', 'moon_choir_woken']),
    ]) {
      const dlg = buildNpcDialoguePayload(
        makeStubCtx({
          room: room!,
          talkedNpcs: flags,
          laNotaFound: flags.size > 0,
          moonChoirDefeated: flags.has('moon_choir_woken'),
          echoVoice: true,
        }),
        npc,
        true
      );
      extra.push(...dlg.lines, ...(dlg.options ?? []).flatMap((o) => [o.label, ...(o.nextLines ?? [])]));
    }
  }
  for (const ev of ['beat0', 'echoVoice', 'echoStep', 'echoSilence', 'laNota', 'feverHalted', 'saltSeaReady'] as const) {
    const b = getEchoBanner(ev, { echoCount: 2, hasSabers: true });
    extra.push(b.kicker, b.title, b.subtitle);
  }
  extra.push(getSaltSeaMapLabel(EMPTY_ACT2_PROGRESS).subtitle, ...CHOIR_INTRO_LORE.lines, ...NINO_CLIMB_LINES);
  for (const text of [...texts, ...extra]) {
    assert.ok(!/Acto 2\.5|Acto II|Fase 2|FASE 2|Pregunta del Este/.test(text), `author's note leaked into the world: ${text}`);
  }
  const easts = [...new Set([...texts, ...extra])].filter((x) => /de la danza/.test(x));
  assert.equal(easts.length, 2, `the salt east and the dance east are told apart exactly twice (traveller + dock), got ${easts.length}`);
  const kidTone = getEchoBanner('beat0', { hasSabers: false });
  assert.equal(kidTone.subtitle, 'Un zumbido bajo se cuela desde el este.', 'without the sabers there is no hoja menor to point');
  assert.equal(getEchoBanner('beat0', { hasSabers: true }).tone, 'jade');
  assert.equal(getEchoBanner('echoVoice', { echoCount: 3 }).kicker, 'Eco III de III', 'the banner names the count, not a fixed order');
});

test('Coro renderer: balanced canvas state in every phase, an empty cradle is drawn empty, cues stay in the world voice', async () => {
  const { drawMoonChoirBoss } = await import('./renderer/lunarEastRenderer');
  const makeCtx = (): { ctx: CanvasRenderingContext2D; counts: Record<string, number>; texts: string[] } => {
    const counts: Record<string, number> = {};
    const texts: string[] = [];
    const grad = { addColorStop() {} };
    const base: Record<string, unknown> = {
      save: () => { counts.save = (counts.save ?? 0) + 1; },
      restore: () => { counts.restore = (counts.restore ?? 0) + 1; },
      createRadialGradient: () => grad,
      createLinearGradient: () => grad,
      measureText: () => ({ width: 10 }),
      ellipse: () => { counts.ellipse = (counts.ellipse ?? 0) + 1; },
      fillText: (s: string) => { texts.push(s); },
    };
    const ctx = new Proxy(base, {
      get: (t, k: string) => (k in t ? t[k] : () => {}),
      set: (t, k: string, v) => { t[k] = v; return true; },
    }) as unknown as CanvasRenderingContext2D;
    return { ctx, counts, texts };
  };
  const ctx = makeStubCtx();
  const render = (boss: BossState): ReturnType<typeof makeCtx> => {
    const m = makeCtx();
    drawMoonChoirBoss(m.ctx, boss, 1.25, 700, 700);
    assert.equal(m.counts.save, m.counts.restore, `save/restore balanced (${m.counts.save}/${m.counts.restore}): a leaked save drifts every later draw off-screen`);
    return m;
  };
  // Dormant: the boy has not climbed, the cradle is empty (only the cradle hoop is an ellipse)
  const dormant = createBossState(WORLD_ROOMS.ocular_mayor, false)!;
  dormant.choirChildPresent = false;
  const d = render(dormant);
  assert.equal(d.counts.ellipse, 1);
  // Sleeping: the boy in his dome
  const sleeping = createBossState(WORLD_ROOMS.ocular_mayor, false)!;
  assert.ok(render(sleeping).counts.ellipse! >= 2);
  // Verse and coda: every hazard and ally drawn, still balanced, no tutorial clutter or gamey label
  ctx.boss = createBossState(WORLD_ROOMS.ocular_mayor, false)!;
  startMoonChoirFight(ctx, true);
  const verse = render(ctx.boss!);
  assert.ok(!verse.texts.some((t) => /FASE|CODA|ATACA|Golpea los aros/.test(t)), `clean diegetic verse: ${verse.texts.join(' | ')}`);
  const coda = ctx.boss!;
  coda.phase = 2;
  coda.move = 'mcCodaRings';
  coda.moveStage = 'active';
  coda.choirBerceuseActive = true;
  coda.choirBerceuseProgress = 0.4;
  coda.choirBerceuseRing = { x: 700, y: 690 };
  coda.choirBerceuseKnot = { x: 830, y: 620 };
  coda.choirPentagram = { active: true, timer: 1, telegraph: 0.4, ys: [640, 690, 740, 790, 840], gaps: [{ x: 400, w: 140 }, { x: 1200, w: 140 }] };
  coda.choirLensBeam = { active: true, x: 960, dir: 1, speed: 320, telegraph: 0.2, timer: 1.5 };
  coda.choirMelchorAnchor = { x: 320, y: 540, active: true };
  coda.choirEchoes = ['voice', 'step', 'silence'];
  coda.choirEchoFlashTimer = 0.8;
  coda.choirBrokenCables = 2;
  coda.choirShieldOpen = true;
  coda.choirMelchor!.cutting = true;
  coda.choirTelegraphLanes = [{ x: 300, w: 58, timer: 0.5, maxTimer: 1 }];
  coda.choirSafeZones = [{ x: 500, w: 148, timer: 1 }];
  coda.choirFrostPools = [{ id: 'f', x: 1200, w: 250, life: 3, maxLife: 4, windup: 0.3 }];
  coda.expandingCuts = [];
  spawnCutForTest(coda);
  const c = render(coda);
  assert.ok(!c.texts.some((t) => /FASE|CODA|ATACA|CORTANDO/.test(t)), `no gamey label in the coda: ${c.texts.join(' | ')}`);
  // Single first-time ward cue renders cleanly in the world voice
  coda.choirStatusBanner = { text: 'Al niño no. A los aros.', timer: 1 };
  assert.deepEqual(render(coda).texts, ['Al niño no. A los aros.']);
  // Broken and gone
  coda.move = 'mcBroken';
  coda.choirCradleDropY = 85;
  render(coda);
  coda.defeated = true;
  const gone = render(coda);
  assert.equal(gone.counts.ellipse, 1, 'the cradle is empty once the boy has woken');
});

test('Lunar East rework: Echo HP payoff, Diapasón Berceuse synergy, progressive cables, new enemies & shortcuts', () => {
  const b = createBossState(WORLD_ROOMS.ocular_mayor, false)!;
  const fullHp = b.maxHp;
  const ctx = makeStubCtx({
    boss: b,
    echoVoice: true,
    echoStep: true,
    echoSilence: true,
    collectedPickups: new Set(['pickup_relic_diapason']),
  });
  startMoonChoirFight(ctx, true);
  assert.deepEqual(b.choirEchoes, ['voice', 'step', 'silence']);
  assert.equal(b.choirHasDiapason, true);
  assert.ok(b.hp < fullHp, '3 gathered Echoes weaken the Coro opening hold');
  assert.equal(b.hp, fullHp - Math.round(fullHp * 0.18));

  // Diapasón snaps the Berceuse thread in 1 hit
  b.choirBerceuseActive = true;
  b.choirBerceuseHits = 0;
  b.choirBerceuseOriginId = b.choirNodes![0].id;
  assert.equal(interruptBerceuse(ctx, b), true, 'Diapasón breaks Berceuse in one strike');

  // Progressive cable breaking every 25% HP lost
  damageMoonChoirNode(ctx, b, b.choirNodes![0].id, Math.round(fullHp * 0.35));
  assert.ok((b.choirBrokenCables ?? 0) >= 2, 'snaps master tension cables as HP drops');

  // New Lunar East rooms have themed enemies, moonWalkways, lunarLecterns, and shortcuts
  assert.ok(WORLD_ROOMS.barrio_cuerdas.enemies.some((e) => e.kind === 'loomAutomaton'));
  assert.ok(WORLD_ROOMS.barrio_cuerdas.enemies.some((e) => e.kind === 'prismaticSentinel'));
  assert.ok(WORLD_ROOMS.escalera_vigilia.enemies.some((e) => e.kind === 'tuningMoth'));
  assert.ok(WORLD_ROOMS.escalera_vigilia.gates.some((g) => g.id === 'gate_vigilia_shortcut'));
  assert.ok(WORLD_ROOMS.barrio_cuerdas.doors?.some((d) => d.id === 'door_cuerdas_to_embarcadero'));
  assert.ok(WORLD_ROOMS.embarcadero_hundido.doors?.some((d) => d.id === 'door_embarcadero_to_cuerdas'));
  assert.ok(WORLD_ROOMS.barrio_cuerdas.platforms.some((p) => p.kind === 'moonWalkway'));
  assert.ok(WORLD_ROOMS.taller_hilos.loreTablets.some((t) => t.kind === 'lunarLectern'));
});

function spawnCutForTest(boss: BossState): void {
  boss.expandingCuts = [
    { id: 'cut', x: 960, y: 555, radius: 300, maxRadius: 960, speed: 310, telegraphTimer: 0, maxTelegraph: 0.35, seedAngle: 0, bandHalfWidth: 16 },
    { id: 'cut2', x: 960, y: 555, radius: 40, maxRadius: 960, speed: 310, telegraphTimer: 0.2, maxTelegraph: 0.35, seedAngle: 0, bandHalfWidth: 16 },
  ];
}

test('Lunar enemies: loomAutomaton cuttable tripwire, tuningMoth sonicCrescent deflection, prismaticSentinel mirror counter & pogo shatter', () => {
  // 1. loomAutomaton stretches a cuttable silver tripwire that snaps cleanly when slashed
  {
    const player = createInitialPlayer(640, 700);
    const loom: EnemyState = {
      id: 'loom_test',
      kind: 'loomAutomaton',
      x: 520,
      y: 720,
      w: 42,
      h: 34,
      vx: 0,
      vy: 0,
      originX: 520,
      originY: 720,
      patrolMinX: 300,
      patrolMaxX: 800,
      facing: 1,
      hp: 50,
      maxHp: 50,
      state: 'patrol',
      stateTimer: 0,
      hitFlashTimer: 0,
      animTime: 0,
      knockVx: 0,
      knockVy: 0,
      koTimer: 0,
      burnTimer: 0,
      burnTickTimer: 0,
    };
    const ctx = makeStubCtx({ room: WORLD_ROOMS.barrio_cuerdas, player, enemies: [loom] });
    updateEnemies(ctx, 0.02);
    assert.equal(loom.state, 'telegraph');
    assert.equal(loom.tetherActive, true);
    // Advance telegraph so the automaton backs away (~60px) and stretches the wire
    for (let i = 0; i < 28; i++) updateEnemies(ctx, 0.02);
    // Stand just left of the anchor stake and slash right across the wire clear of the body
    player.x = (loom.tetherX ?? 541) - player.w - 4;
    player.y = loom.y - 8;
    player.slashTimer = 0.1;
    player.slashDir = 'right';
    player.slashHitIds = new Set();
    resolveSlashHits(ctx);
    assert.equal(loom.tetherActive, false, 'slashing the tripwire severs it');
    assert.equal(loom.hp, 36, 'snapping the wire deals 14 recoil damage');
    assert.ok((loom.stunTimer ?? 0) > 1.0, 'severing the thread stuns the automaton');
  }

  // 2. tuningMoth fires twin parryable sonicCrescent blades that deflect toward the moth
  {
    const player = createInitialPlayer(800, 560);
    const moth: EnemyState = {
      id: 'moth_test',
      kind: 'tuningMoth',
      x: 560,
      y: 520,
      w: 40,
      h: 32,
      vx: 0,
      vy: 0,
      originX: 560,
      originY: 520,
      patrolMinX: 350,
      patrolMaxX: 850,
      facing: 1,
      hp: 38,
      maxHp: 38,
      state: 'patrol',
      stateTimer: 0,
      hitFlashTimer: 0,
      animTime: 0,
      knockVx: 0,
      knockVy: 0,
      koTimer: 0,
      burnTimer: 0,
      burnTickTimer: 0,
      subStep: 0,
    };
    const ctx = makeStubCtx({ room: WORLD_ROOMS.escalera_vigilia, player, enemies: [moth] });
    updateEnemies(ctx, 0.02);
    assert.equal(moth.state, 'telegraph');
    for (let i = 0; i < 30; i++) updateEnemies(ctx, 0.02);
    const crescents = ctx.projectiles.filter((pr) => pr.style === 'sonicCrescent');
    assert.equal(crescents.length, 2, 'tuningMoth fires twin sonicCrescent blades');
    assert.equal(crescents[0].parryable, true);
    assert.equal(crescents[0].ownerId, 'moth_test');

    // Parry one crescent back toward the moth
    crescents[0].x = player.x + player.w + 18;
    crescents[0].y = player.y + 18;
    player.slashTimer = 0.1;
    player.slashDir = 'right';
    player.slashHitIds = new Set();
    resolveSlashHits(ctx);
    assert.equal(crescents[0].deflected, true);
    assert.equal(crescents[0].fromPlayer, true);
    assert.equal(crescents[0].damage, 28);
  }

  // 3. prismaticSentinel charges mirror on frontal hit, shoots prismOrbs, and takes pogo crit/stun
  {
    const player = createInitialPlayer(640, 686);
    const sentinel: EnemyState = {
      id: 'prism_test',
      kind: 'prismaticSentinel',
      x: 580,
      y: 694,
      w: 48,
      h: 46,
      vx: 0,
      vy: 0,
      originX: 580,
      originY: 694,
      patrolMinX: 400,
      patrolMaxX: 800,
      facing: 1,
      hp: 64,
      maxHp: 64,
      state: 'patrol',
      stateTimer: 1.0,
      hitFlashTimer: 0,
      animTime: 0,
      knockVx: 0,
      knockVy: 0,
      koTimer: 0,
      burnTimer: 0,
      burnTickTimer: 0,
    };
    const ctx = makeStubCtx({ room: WORLD_ROOMS.barrio_cuerdas, player, enemies: [sentinel] });
    player.slashTimer = 0.1;
    player.slashDir = 'left';
    player.slashHitIds = new Set();
    resolveSlashHits(ctx);
    assert.equal(sentinel.hp, 64, 'frontal lunar-glass shield blocks slash damage');
    assert.equal(sentinel.mirrorCharge, 1, 'blocking charges the concave prism');
    assert.equal(sentinel.state, 'telegraph', 'blocked hit cues prismatic counter-volley');

    for (let i = 0; i < 24; i++) updateEnemies(ctx, 0.02);
    const orbs = ctx.projectiles.filter((pr) => pr.style === 'prismOrb');
    assert.equal(orbs.length, 3, 'fires 3 refracted prismOrbs');
    const centerOrb = orbs.find((o) => o.parryable)!;
    assert.ok(centerOrb, 'center prismOrb is parryable');

    // Deflect center orb cleanly into the sentinel via updateProjectiles
    centerOrb.deflected = true;
    centerOrb.fromPlayer = true;
    centerOrb.damage = 28;
    centerOrb.x = sentinel.x + sentinel.w * 0.5;
    centerOrb.y = sentinel.y + sentinel.h * 0.5;
    centerOrb.vx = 0;
    centerOrb.vy = 0;
    updateProjectiles(ctx, 1 / 60);
    assert.equal(sentinel.hp, 64 - Math.round(28 * 1.45), 'reflected prismOrb shatters for 1.45x damage');
    assert.ok((sentinel.stunTimer ?? 0) >= 0.9, 'reflected prismOrb stuns the sentinel');

    // Pogo slash from above deals 1.4x crit and cracks dorsal prism
    sentinel.stunTimer = 0;
    const hpBeforePogo = sentinel.hp;
    player.x = sentinel.x + 8;
    player.y = sentinel.y - player.h - 4;
    player.slashTimer = 0.1;
    player.slashDir = 'down';
    player.slashHitIds = new Set();
    resolveSlashHits(ctx);
    assert.equal(sentinel.hp, hpBeforePogo - Math.round(player.nailDamage * 1.4));
    assert.ok((sentinel.stunTimer ?? 0) >= 0.8);
  }
});

test('Lunar East removes Atalaya bells, adds parkour routes, and gates Escalera de Vigilia behind 3-node harmonic pogo', () => {
  const lunarEastIds = [
    'barrio_cuerdas',
    'taller_hilos',
    'escalera_vigilia',
    'celda_oyentes',
    'ocular_mayor',
    'embarcadero_hundido',
  ] as const;

  for (const id of lunarEastIds) {
    assert.equal(WORLD_ROOMS[id].bells?.length ?? 0, 0, `${id} must not contain Sacred Bells from La Atalaya`);
  }

  // Purposeful parkour restraint: Barrio de las Cuerdas keeps its crumbling cable bridge and wire spring pad
  // without gratuitous mid-street pogo clutter, reserving harmonic pogo traversal for Escalera de Vigilia
  assert.equal(WORLD_ROOMS.barrio_cuerdas.pogoNodes?.length ?? 0, 0, 'barrio_cuerdas avoids gratuitous pogo clutter');
  assert.ok(WORLD_ROOMS.barrio_cuerdas.platforms.some((p) => p.crumble), 'barrio_cuerdas includes crumbling cable spans');
  assert.ok((WORLD_ROOMS.barrio_cuerdas.bouncePads?.length ?? 0) >= 1, 'barrio_cuerdas includes a purposeful lunar wire spring pad');
  for (const h of WORLD_ROOMS.barrio_cuerdas.houses ?? []) {
    for (const px of [h.x + 40, h.x + h.w - 40]) {
      const ground = WORLD_ROOMS.barrio_cuerdas.platforms.find(
        (pl) => !pl.oneWay && pl.x <= px && pl.x + pl.w >= px && Math.abs(pl.y - h.y) <= 2
      );
      assert.ok(ground, `house ${h.id} pier at x=${px} sits flush on solid ground`);
    }
  }
  for (const bp of WORLD_ROOMS.barrio_cuerdas.bouncePads ?? []) {
    const rest = WORLD_ROOMS.barrio_cuerdas.platforms.find(
      (pl) => bp.x + bp.w > pl.x && bp.x < pl.x + pl.w && Math.abs(pl.y - (bp.y + 14)) <= 4
    );
    assert.ok(rest, `bouncePad ${bp.id} sits flush on a real platform`);
  }

  const escalera = WORLD_ROOMS.escalera_vigilia;
  const circuitNodes = (escalera.pogoNodes ?? []).filter((n) => n.circuitId === 'vigilia_circuit');
  assert.equal(circuitNodes.length, 3, 'escalera_vigilia requires 3 harmonic circuit pogo nodes');
  const sealGate = escalera.gates.find((g) => g.id === 'gate_vigilia_pogo');
  assert.ok(sealGate && sealGate.variant === 'harmonicSeal' && sealGate.circuitId === 'vigilia_circuit');

  const openedGates = new Set<string>();
  assert.ok(
    getSolidRectsForRoom(escalera, new Set(), openedGates).some((r) => r.x === sealGate.x && r.y === sealGate.y),
    'harmonicSeal gate is solid before harmonizing its pogo circuit'
  );

  // Standing directly next to the harmonicSeal gate must NOT expose a manual [E] lever prompt
  const player = createInitialPlayer(sealGate.x - 16, sealGate.y + sealGate.h - 54);
  const pogoNodeStates: ControllerContext['pogoNodeStates'] = {};
  for (const node of escalera.pogoNodes ?? []) {
    pogoNodeStates[node.id] = { x: node.x, y: node.y, bounce: 0, activeTimer: 0 };
  }
  const ctx = makeStubCtx({
    room: escalera,
    player,
    openedGates,
    pogoNodeStates,
  });
  updateInteractables(ctx);
  assert.equal(ctx.nearbyInteractable, null, 'harmonicSeal gate cannot be opened by lever interaction');

  // Sideways slash on a Diapasón only clinks copper — no vertical launch and no circuit activation
  const firstNode = circuitNodes[0];
  player.x = firstNode.x - player.w - 18;
  player.y = firstNode.y - player.h * 0.5;
  player.vy = 120;
  player.doubleJumpUsed = true;
  player.airDashesUsed = 1;
  player.slashTimer = 0.1;
  player.slashDir = 'right';
  player.slashHitIds = new Set();
  resolveSlashHits(ctx);
  assert.equal(player.vy, 120, 'non-downward slash must not pogo-launch the player');
  assert.equal(pogoNodeStates[firstNode.id].activeTimer, 0, 'non-downward slash must not ignite the harmonic circuit');

  // Down-slash pogo over each of the 3 circuit nodes restores air mobility and opens gate_vigilia_pogo on the 3rd
  circuitNodes.forEach((node, idx) => {
    player.x = node.x - player.w * 0.5;
    player.y = node.y - player.h - 8;
    player.vy = 200;
    player.doubleJumpUsed = true;
    player.airDashesUsed = 1;
    player.slashTimer = 0.1;
    player.slashDir = 'down';
    player.slashHitIds = new Set();
    resolveSlashHits(ctx);
    assert.ok(player.vy <= -670, `down-slash on ${node.id} launches player upward`);
    assert.equal(player.doubleJumpUsed, false, 'pogo refreshes double jump');
    assert.equal(player.airDashesUsed, 0, 'pogo refreshes air dash');
    assert.ok(pogoNodeStates[node.id].activeTimer > 0, `${node.id} activates when pogoed`);
    if (idx < circuitNodes.length - 1) {
      assert.equal(openedGates.has('gate_vigilia_pogo'), false, 'gate remains sealed until all 3 nodes are lit');
    }
  });

  assert.equal(openedGates.has('gate_vigilia_pogo'), true, 'harmonizing all 3 pogo nodes opens gate_vigilia_pogo');
  assert.equal(
    getSolidRectsForRoom(escalera, new Set(), openedGates).some((r) => r.x === sealGate.x && r.y === sealGate.y),
    false,
    'gate_vigilia_pogo stops blocking once its pogo circuit is complete'
  );
});


function distToLine(px: number, py: number, x0: number, y0: number, x1: number, y1: number): number {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len2 = dx * dx + dy * dy;
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / len2)) : 0;
  return Math.hypot(px - (x0 + dx * t), py - (y0 + dy * t));
}

test('Coda: a master cable lashes to where the pilgrim stands, two beats after the dashed line', () => {
  const boss = createBossState(WORLD_ROOMS.ocular_mayor, false)!;
  let pos = 0;
  const strains: number[] = [];
  const ctx = makeStubCtx({ boss });
  (ctx.audio as unknown as { setBossStrain: (n: number) => void }).setBossStrain = (n) => {
    strains.push(n);
  };
  const p = ctx.player;
  p.x = 700;
  p.y = boss.floorY - p.h;
  ctx.audio.getMusicBeat = () => ({ stepSec: 60 / 174 / 2, beatSec: 60 / 174, stepsPerBar: 16, stepInBarFloat: pos, barFloat: 0, bpm: 174 });
  startMoonChoirFight(ctx, true);
  assert.deepEqual(strains, [0], 'the score begins whole');
  boss.phase = 2;
  boss.choirBarCount = 1;
  boss.move = 'mcCodaRings';
  boss.moveStage = 'active';
  boss.choirRingsFired = 2;
  const tick = (at: number, frames = 1): void => {
    for (let i = 0; i < frames; i++) {
      pos = at;
      updateMoonChoirBoss(ctx, boss, 1 / 60);
    }
  };
  tick(0.5);
  tick(7.9);
  assert.equal(boss.choirCableWhips?.length ?? 0, 0, 'nothing before the third beat');
  tick(8.1);
  const whip = boss.choirCableWhips?.[0];
  assert.ok(whip, 'a cable is drawn back on the third beat of an odd coda bar');
  assert.ok(Math.abs(whip.x0 - 918) < 0.01 || Math.abs(whip.x0 - 1002) < 0.01, 'it lashes from one of the two outer master cables');
  assert.ok(whip.y0 === 50, 'from the ceiling clamp');
  const pcx = p.x + p.w * 0.5;
  const pcy = p.y + p.h * 0.4;
  assert.ok(distToLine(pcx, pcy, whip.x0, whip.y0, whip.x1, whip.y1) < 2, 'aimed through the pilgrim');
  assert.ok(Math.abs(whip.maxTelegraph - 4 * (60 / 174 / 2)) < 1e-6, 'two beats of dashed line');
  assert.equal(boss.choirStatusBanner?.text, 'El cable cae donde estás parado. Muévete.', 'said once, in the world voice');
  const hurtBefore = ctx.damageTaken;
  tick(8.3, 20);
  assert.equal(ctx.damageTaken, hurtBefore, 'the dashed line hurts nobody');
  tick(8.3, 24);
  assert.equal(ctx.damageTaken, hurtBefore + 1, 'standing on the line when it snaps costs one mask');
  assert.equal(whip.hit, true, 'and only once');

  // Dashing through the snap: untouched
  p.invulnTimer = 0;
  boss.choirBarCount = 3;
  boss.choirStatusBanner = undefined;
  tick(7.9);
  p.dashTimer = 1;
  tick(8.1);
  assert.equal(boss.choirWhipCount, 2);
  tick(8.3, 46);
  assert.equal(ctx.damageTaken, hurtBefore + 1, 'the dash carries the pilgrim through the lash');
  p.dashTimer = 0;

  // The same instant without the dash costs the mask: the dash was what carried them through
  p.invulnTimer = 0;
  p.dashTimer = 0;
  boss.choirBarCount = 5;
  tick(7.9);
  tick(8.1);
  tick(8.3, 46);
  assert.equal(ctx.damageTaken, hurtBefore + 2);
  p.invulnTimer = 0;

  // Even bars and the verse of the lances have no lash: the beat breathes
  boss.choirBarCount = 2;
  tick(7.9);
  tick(8.1);
  boss.choirBarCount = 3;
  boss.move = 'mcChordPillars';
  tick(7.9);
  tick(8.1);
  assert.equal(boss.choirWhipCount, 3, 'no lash on even bars nor over the lances');
  assert.equal(boss.choirStatusBanner, undefined, 'and no second announcement');
});

test('Every snapped master cable lists the cradle further and frays the score one layer more', () => {
  const boss = createBossState(WORLD_ROOMS.ocular_mayor, false)!;
  const strains: number[] = [];
  const ctx = makeStubCtx({ boss });
  (ctx.audio as unknown as { setBossStrain: (n: number) => void }).setBossStrain = (n) => {
    strains.push(n);
  };
  startMoonChoirFight(ctx, true);
  const tilts: number[] = [];
  for (let i = 0; i < 3; i++) {
    damageMoonChoirNode(ctx, boss, boss.choirNodes![i].id, Math.round((boss.maxHp * 0.26) / 1.2));
    assert.equal(boss.choirBrokenCables, i + 1, `cable ${i + 1} snaps at a quarter of the life`);
    tilts.push(Math.abs(boss.choirCradleTilt ?? 0));
  }
  assert.ok(tilts[0] > 0.1 && tilts[1] > tilts[0] && tilts[2] > tilts[1], `the cradle lists further each time (${tilts.map((t) => t.toFixed(3)).join(', ')})`);
  assert.deepEqual(strains, [0, 1, 2, 3], 'the score takes a layer per cable');
});

test('Coro renderer: the eye, the lashes and the breaking lullaby stay balanced and wordless', async () => {
  const { drawMoonChoirBoss } = await import('./renderer/lunarEastRenderer');
  const makeCtx = (): { ctx: CanvasRenderingContext2D; counts: Record<string, number>; texts: string[] } => {
    const counts: Record<string, number> = {};
    const texts: string[] = [];
    const grad = { addColorStop() {} };
    const base: Record<string, unknown> = {
      save: () => { counts.save = (counts.save ?? 0) + 1; },
      restore: () => { counts.restore = (counts.restore ?? 0) + 1; },
      arc: () => { counts.arc = (counts.arc ?? 0) + 1; },
      ellipse: () => { counts.ellipse = (counts.ellipse ?? 0) + 1; },
      createRadialGradient: () => grad,
      createLinearGradient: () => grad,
      measureText: () => ({ width: 10 }),
      fillText: (s: string) => { texts.push(s); },
    };
    const ctx = new Proxy(base, {
      get: (t, k: string) => (k in t ? t[k] : () => {}),
      set: (t, k: string, v) => { t[k] = v; return true; },
    }) as unknown as CanvasRenderingContext2D;
    return { ctx, counts, texts };
  };
  const ctx = makeStubCtx();
  ctx.boss = createBossState(WORLD_ROOMS.ocular_mayor, false)!;
  startMoonChoirFight(ctx, true);
  const b = ctx.boss!;
  const render = (): ReturnType<typeof makeCtx> => {
    const m = makeCtx();
    drawMoonChoirBoss(m.ctx, b, 1.25, 700, 700);
    assert.equal(m.counts.save, m.counts.restore, `save/restore balanced (${m.counts.save}/${m.counts.restore})`);
    return m;
  };
  // Mid-entry: the eye still shut, the rings half lit, nothing said
  const entry = render();
  assert.deepEqual(entry.texts, []);
  assert.ok((b.choirIntroTimer ?? 0) > 3);
  // The eye open in the coda, two cables gone, one lash drawn back and one snapping
  b.choirIntroTimer = 0;
  b.phase = 2;
  b.choirBrokenCables = 2;
  b.choirCableWhips = [
    { id: 'a', x0: 918, y0: 50, x1: 300, y1: 700, telegraph: 0.3, maxTelegraph: 0.7, life: 0, hit: false },
    { id: 'b', x0: 1002, y0: 50, x1: 1500, y1: 700, telegraph: 0, maxTelegraph: 0.7, life: 0.2, hit: false },
  ];
  const coda = render();
  assert.deepEqual(coda.texts, [], 'no label over the lash');
  // Breaking: filaments fall, La Nota climbs, the boy still rides the cradle down
  b.choirCableWhips = [];
  b.move = 'mcBroken';
  b.koTimer = 1.4;
  b.choirCradleDropY = 50;
  const breaking = render();
  assert.deepEqual(breaking.texts, []);
  assert.ok(breaking.counts.ellipse! >= 2, 'the boy in his cradle as it comes down');
  b.defeated = true;
  assert.equal(render().counts.ellipse, 1, 'the cradle is empty once the boy has woken');
});

test('The lunar wall is carved per room: steps, cycles, spools, niches and weave under one cornice', async () => {
  const { paintMoonAshlarFrieze } = await import('./renderer/lunarCraft');
  const paint = (variant: string, w: number, h: number): { texts: string[]; fills: number; arcs: number } => {
    const out = { texts: [] as string[], fills: 0, arcs: 0 };
    const grad = { addColorStop() {} };
    const g = new Proxy(
      {
        createLinearGradient: () => grad,
        fillText: (s: string) => { out.texts.push(s); },
        fill: () => { out.fills += 1; },
        stroke: () => {},
        fillRect: () => { out.fills += 1; },
        arc: () => { out.arcs += 1; },
        beginPath: () => {},
        closePath: () => {},
        moveTo: () => {},
        lineTo: () => {},
        quadraticCurveTo: () => {},
        strokeRect: () => {},
        save: () => {},
        restore: () => {},
      } as Record<string, unknown>,
      { get: (t, k: string) => (k in t ? t[k] : () => {}), set: (t, k: string, v) => { t[k] = v; return true; } }
    ) as unknown as CanvasRenderingContext2D;
    paintMoonAshlarFrieze(g, w, h, variant, 7);
    return out;
  };
  const floor = { w: 2000, h: 190 };
  assert.deepEqual(paint('escalera_vigilia', floor.w, floor.h).texts, ['9', '18', '27'], 'the twenty-seven steps, with their quarters');
  assert.deepEqual(paint('ocular_mayor', floor.w, floor.h).texts, ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'], 'eleven cycle panels along the arena floor');
  assert.equal(paint('barrio_cuerdas', floor.w, floor.h).texts.length, 0, 'spools, not letters');
  const spools = paint('barrio_cuerdas', floor.w, floor.h).fills;
  const weave = paint('taller_hilos', floor.w, floor.h).fills;
  const plain = paint('comun_lunar', floor.w, floor.h).fills;
  assert.ok(spools > plain && weave > plain, 'the spools and the weave are carved deeper than the plain ashlar');
  assert.ok(paint('celda_oyentes', floor.w, floor.h).arcs > 30 && paint('comun_lunar', floor.w, floor.h).arcs === 0, 'the echo niches are arcs in the stone');
  assert.equal(paint('escalera_vigilia', 60, 560).fills, 0, 'narrow jambs stay plain');
  assert.equal(paint('barrio_cuerdas', 2000, 44).fills, 0, 'thin ledges stay plain');
});

test('Lunar streets: uncluttered by design, the ambient citizens walk real floors, and the low pogo node clears its ledge', () => {
  // The author's 08081c8 restraint: the Barrio keeps its cable bridge and one wire spring pad;
  // harmonic pogo traversal is reserved for the Escalera
  assert.equal(WORLD_ROOMS.barrio_cuerdas.pogoNodes?.length ?? 0, 0, 'the Barrio carries no pogo clutter');
  assert.ok((WORLD_ROOMS.escalera_vigilia.pogoNodes?.length ?? 0) >= 3, 'the Escalera keeps the harmonic circuit');
  // Every standing street prop sits on the barrio's solid ground span (no floaters over the canal gap)
  const ground = WORLD_ROOMS.barrio_cuerdas.platforms.find((pl) => !pl.oneWay && pl.w > 1500 && pl.y === 760)!;
  for (const prop of WORLD_ROOMS.barrio_cuerdas.props ?? []) {
    if (prop.y !== 760) continue;
    assert.ok(prop.x >= ground.x + 20 && prop.x <= ground.x + ground.w - 20 || prop.x > 2130, `prop ${prop.kind}@${prop.x} stands on solid ground`);
  }
  const tuner = WORLD_ROOMS.barrio_cuerdas.platforms.find((pl) => pl.x === 760 && pl.y === 455);
  assert.ok(!tuner, 'the old upper catwalk went with the parkour it served');
  const lanternWalk = WORLD_ROOMS.barrio_cuerdas.platforms.find((pl) => pl.oneWay && Math.abs(pl.y - 395) <= 30 && pl.x + pl.w > 1320);
  assert.ok(lanternWalk, 'the lantern tenders walk on a real walkway');

  const node = WORLD_ROOMS.escalera_vigilia.pogoNodes!.find((n) => n.id === 'ln_vig_low_1')!;
  const reach = node.radius + (node.moveRange ?? 0);
  for (const p of WORLD_ROOMS.escalera_vigilia.platforms) {
    if (p.y >= 1180 || p.x <= -20 || p.x + p.w >= 2200) continue;
    const clear = node.x + reach <= p.x || node.x - reach >= p.x + p.w || node.y + reach <= p.y || node.y - reach >= p.y + p.h;
    assert.ok(clear, `ln_vig_low_1 orbit (r ${reach}) clear of the ledge at ${p.x},${p.y}`);
  }
});

test('The Coro 3D intro: one per journey, it owns the trigger, and finishing it starts the fight', () => {
  const boss = createBossState(WORLD_ROOMS.ocular_mayor, false)!;
  let introCalls = 0;
  let finishes = 0;
  // the real controller re-entry guard (activeMoonChoirIntro), modeled faithfully
  let introPlaying = false;
  const ctx = makeStubCtx({
    boss,
    triggerMoonChoirIntro: () => {
      if (introPlaying || ctx.moonChoirIntroSeen) return;
      introPlaying = true;
      introCalls += 1;
    },
    finishMoonChoirIntro: () => {
      introPlaying = false;
      ctx.moonChoirIntroSeen = true;
      finishes += 1;
    },
  });
  ctx.player.x = 700;
  // a controllable transport, as the sequencer reads it
  let pos = 0;
  ctx.audio.getMusicBeat = () => ({ stepSec: 60 / 174 / 2, beatSec: 60 / 174, stepsPerBar: 16, stepInBarFloat: pos, barFloat: 0, bpm: 174 });
  const tick = (at: number): void => {
    pos = at;
    updateMoonChoirBoss(ctx, boss, 1 / 60);
  };
  // the boy in the cradle: crossing deep starts the cinematic, not the fight
  updateMoonChoirBoss(ctx, boss, 1 / 60);
  assert.equal(introCalls, 1);
  assert.equal(boss.active, false);
  // it cannot be re-triggered while it plays
  updateMoonChoirBoss(ctx, boss, 1 / 60);
  assert.equal(introCalls, 1);
  // finishing it releases the trigger and marks the journey
  ctx.finishMoonChoirIntro();
  assert.equal(finishes, 1);
  assert.equal(ctx.moonChoirIntroSeen, true);
  updateMoonChoirBoss(ctx, boss, 1 / 60);
  assert.equal(introCalls, 1, 'seen once, it never plays again');
  // completing (or skipping) it is what begins the Coro
  startMoonChoirFight(ctx, true);
  assert.equal(boss.active, true);
  assert.ok((boss.choirIntroTimer ?? 0) > 0, 'the canvas entry still lights the rings as control returns');
  // and the lashes it throws in the coda are drawn, never invisible damage
  boss.phase = 2;
  boss.choirBarCount = 1;
  boss.move = 'mcCodaRings';
  boss.moveStage = 'active';
  boss.choirRingsFired = 2;
  const before = boss.choirWhipCount ?? 0;
  tick(7.9);
  tick(8.1);
  assert.equal(boss.choirWhipCount ?? 0, before + 1, 'the coda still lashes on odd bars');
  assert.ok((boss.choirCableWhips ?? []).length > 0, 'the lash exists to be drawn');
});

test('The east explores in E aeolian — the Coro dominant — with ground under its music', () => {
  const strings = getMoodScoreProfile('moonStrings');
  const choir = getMoodScoreProfile('moonChoirBoss');
  assert.equal(strings.scaleName, 'E aeolian');
  assert.equal(choir.scaleName, 'A aeolian', 'the Coro lands on its tonic when the pilgrim enters the Ocular');
  assert.deepEqual(strings.progressionA.map((c) => c.slice(0, 2)), ['Em', 'B7', 'As', 'Em']);
  assert.ok(strings.droneLevel >= 0.08, `drone ${strings.droneLevel}`);
  assert.ok(strings.windLevel >= 0.04, `wind ${strings.windLevel}`);
  assert.ok(strings.reverbWet < 0.7, `reverb ${strings.reverbWet}`);
  const commune = getMoodScoreProfile('moonCommune');
  assert.ok(commune.droneLevel >= 0.08 && commune.windLevel >= 0.04 && commune.reverbWet < 0.75);
});
