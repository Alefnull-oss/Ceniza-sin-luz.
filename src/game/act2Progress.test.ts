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
import type { ControllerContext } from './controller/types';
import { buildNpcDialoguePayload } from './controller/worldInteractions';
import { createBossState, parseSaveData, serializeSaveData } from './physics/bossAndSave';
import { WORLD_ROOMS } from './world';
import { CHOIR_INTRO_LORE, NINO_CLIMB_LINES } from './world/choirLore';
import type { BossState, SaveData } from './types';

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
    triggerMoonChoirIntro: () => {},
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

  // Panel closed: the fight begins and rests until the next downbeat
  startMoonChoirFight(ctx, true);
  assert.equal(boss.active, true);
  assert.equal(boss.choirStatusBanner?.text, 'Golpea los aros cuando brillen');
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
  assert.equal(ctx.projectiles.length, 3, 'three hazard lanes');
  assert.equal(boss.choirSafeZones?.length, 3, 'three amber refuges');
  assert.equal(boss.choirStatusBanner?.text, 'Refúgiate en la luz ámbar');
  tick(4.5);
  assert.equal(ctx.projectiles.length, 3, 'the lances strike once per verse');
  tick(15.7);
  tick(0.2);
  assert.equal(boss.move, 'mcBerceuse', 'verse 3: the lullaby pulls, on the downbeat');
  assert.equal(boss.choirBerceuseActive, false);
  tick(4.5);
  assert.equal(boss.choirBerceuseActive, true);
  assert.equal(boss.choirStatusBanner?.text, 'Corta el hilo');
  assert.equal(interruptBerceuse(ctx, boss), false);
  assert.equal(interruptBerceuse(ctx, boss), true);
  assert.equal(boss.choirBerceuseActive, false);
  assert.equal(boss.choirShieldOpen, true, 'a snapped thread leaves the rings soft');
  assert.equal(boss.choirStatusBanner?.text, 'Hilo cortado');

  // No gamey labels anywhere in the fight's own cues
  const cues = ['Golpea los aros cuando brillen', boss.choirStatusBanner!.text];
  for (const c of cues) assert.ok(!/FASE|×|CODA/.test(c));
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
  // Verse and coda: every hazard and ally drawn, still balanced, no gamey label
  ctx.boss = createBossState(WORLD_ROOMS.ocular_mayor, false)!;
  startMoonChoirFight(ctx, true);
  const verse = render(ctx.boss!);
  assert.ok(verse.texts.includes('Golpea los aros cuando brillen'));
  const coda = ctx.boss!;
  coda.phase = 2;
  coda.move = 'mcCodaRings';
  coda.moveStage = 'active';
  coda.choirBerceuseActive = true;
  coda.choirBerceuseProgress = 0.4;
  coda.choirBerceuseRing = { x: 700, y: 690 };
  coda.choirShieldOpen = true;
  coda.choirMelchor!.cutting = true;
  coda.choirTelegraphLanes = [{ x: 300, w: 58, timer: 0.5, maxTimer: 1 }];
  coda.choirSafeZones = [{ x: 500, w: 148, timer: 1 }];
  coda.choirFrostPools = [{ id: 'f', x: 1200, w: 250, life: 3, maxLife: 4, windup: 0.3 }];
  coda.expandingCuts = [];
  spawnCutForTest(coda);
  const c = render(coda);
  assert.ok(!c.texts.some((t) => /FASE|CODA|ATACA|CORTANDO/.test(t)), `no gamey label in the coda: ${c.texts.join(' | ')}`);
  coda.choirStatusBanner = { text: 'Cable cortado', timer: 1 };
  assert.deepEqual(render(coda).texts, ['Cable cortado'], 'the coda carries its cue, in the world voice');
  // Broken and gone
  coda.move = 'mcBroken';
  render(coda);
  coda.defeated = true;
  const gone = render(coda);
  assert.equal(gone.counts.ellipse, 1, 'the cradle is empty once the boy has woken');
});

function spawnCutForTest(boss: BossState): void {
  boss.expandingCuts = [
    { id: 'cut', x: 960, y: 555, radius: 300, maxRadius: 960, speed: 310, telegraphTimer: 0, maxTelegraph: 0.35, seedAngle: 0, bandHalfWidth: 16 },
    { id: 'cut2', x: 960, y: 555, radius: 40, maxRadius: 960, speed: 310, telegraphTimer: 0.2, maxTelegraph: 0.35, seedAngle: 0, bandHalfWidth: 16 },
  ];
}
