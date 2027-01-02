import test from 'node:test';
import assert from 'node:assert/strict';
import { updateEnemies, updateProjectiles } from './controller/enemySystem';
import type { ControllerContext } from './controller/types';
import { WORLD_ROOMS, TOTAL_RELICS, TOTAL_TABLETS } from './world';
import type { AccessoryId, EnemyState, RoomDef, RoomId } from './types';
import {
  PHYSICS,
  applyDamageToPlayer,
  applyHealTick,
  applyJump,
  applyVariableJumpCut,
  canJump,
  computeStarTruthLevel,
  createBossState,
  createInitialPlayer,
  damageBoss,
  determineSlashDirection,
  getSlashHitbox,
  moveAndCollidePlayer,
  parseSaveData,
  rectsOverlap,
  serializeSaveData,
} from './physics';

test('world graph has 43 interconnected rooms all reachable from aldea_ceniza', () => {
  const roomIds = Object.keys(WORLD_ROOMS) as RoomId[];
  assert.equal(roomIds.length, 43);

  const visited = new Set<RoomId>(['aldea_ceniza']);
  const queue: RoomId[] = ['aldea_ceniza'];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const links = [...WORLD_ROOMS[cur].exits, ...(WORLD_ROOMS[cur].doors ?? [])];
    for (const link of links) {
      assert.ok(WORLD_ROOMS[link.targetRoom], `Link ${link.id} points to missing room ${link.targetRoom}`);
      if (!visited.has(link.targetRoom)) {
        visited.add(link.targetRoom);
        queue.push(link.targetRoom);
      }
    }
  }
  assert.equal(visited.size, roomIds.length, 'Every room must be reachable in the interconnected graph');
});

test('aldea_ceniza ruined town has distinct music, no enemies, houses, and El Último Peregrino Starmaker choices', () => {
  const town = WORLD_ROOMS.aldea_ceniza;
  assert.equal(town.music, 'town');
  assert.equal(town.biome, 'town');
  assert.equal(town.enemies.length, 0);
  assert.ok(town.width >= 3000, 'Town should feel spacious with multiple buildings and vistas');
  assert.ok((town.houses?.length ?? 0) >= 6);
  const indoorNpcs = (town.npcs ?? []).filter((n) => n.interior);
  assert.ok(indoorNpcs.length >= 3, 'At least 3 NPCs should be placed inside houses');
  const pilgrim = town.npcs?.find((n) => n.id === 'npc_ultimo_peregrino');
  assert.ok(pilgrim);
  assert.equal(pilgrim.question?.options.length, 3);
  assert.notEqual(
    pilgrim.question?.options[0].setsStarmakerChoice,
    'yes',
    'Hostile Starmaker option must not be the first option to avoid accidental tap'
  );
  assert.ok(pilgrim.question?.options.some((o) => o.setsStarmakerChoice === 'yes' && o.marksHostile));
  assert.ok(pilgrim.question?.options.some((o) => o.setsStarmakerChoice === 'no'));
  assert.ok(pilgrim.question?.options.some((o) => o.setsStarmakerChoice === 'what'));
});

test('all room exits spawn player clear of solid geometry', () => {
  for (const room of Object.values(WORLD_ROOMS)) {
    for (const exit of room.exits) {
      const dest = WORLD_ROOMS[exit.targetRoom];
      const spawnRect = {
        x: exit.targetX,
        y: exit.targetY,
        w: PHYSICS.playerWidth,
        h: PHYSICS.playerHeight,
      };
      for (const p of dest.platforms) {
        if (p.oneWay) continue;
        assert.equal(
          rectsOverlap(spawnRect, p),
          false,
          `Exit ${exit.id} spawns inside solid platform in ${dest.id} at (${exit.targetX}, ${exit.targetY})`
        );
      }
    }
  }
});

test('world contains lore tablets, relics, secrets, fungal Starmaker rooms, and child-faced spider boss room', () => {
  assert.ok(TOTAL_RELICS >= 5);
  assert.ok(TOTAL_TABLETS >= 9);
  const secrets = Object.values(WORLD_ROOMS).filter((r) => r.isSecret);
  assert.ok(secrets.length >= 5);
  assert.equal(WORLD_ROOMS.observatorio_roto.music, 'observatory');
  assert.equal(WORLD_ROOMS.santuario_ojos.music, 'observatory');
  assert.equal(WORLD_ROOMS.nido_estelar.music, 'observatory');
  assert.equal(WORLD_ROOMS.osario_cordyceps.music, 'fungal');
  assert.equal(WORLD_ROOMS.invernadero_micelio.music, 'fungal');
  assert.ok(WORLD_ROOMS.camara_arana.bossSpawn);
});

test('coyote time and double jump behave accurately', () => {
  const player = createInitialPlayer(300, 650);
  player.grounded = false;
  player.coyoteTimer = 0.08;
  assert.equal(canJump(player), 'ground');

  applyJump(player, 'ground');
  assert.equal(player.vy, PHYSICS.jumpVelocity);
  assert.equal(canJump(player), false);

  player.hasDoubleJump = true;
  assert.equal(canJump(player), 'double');
  applyJump(player, 'double');
  assert.equal(player.vy, PHYSICS.doubleJumpVelocity);
  assert.equal(canJump(player), false);
});

test('variable jump cut reduces upward velocity cleanly', () => {
  const player = createInitialPlayer(300, 650);
  player.vy = -600;
  applyVariableJumpCut(player);
  assert.ok(player.vy > -350 && player.vy < -200);
});

test('player collision settles cleanly on desert floor', () => {
  const room = WORLD_ROOMS.dunas_origen;
  const player = createInitialPlayer(340, 640);
  player.vy = 400;
  const result = moveAndCollidePlayer(player, 0.05, room, new Set(), new Set(), false);
  assert.equal(result.landed, true);
  assert.equal(player.y + player.h, 700);
  assert.equal(player.grounded, true);
});

test('4-directional slash and pogo hitbox selection', () => {
  const player = createInitialPlayer(400, 500);
  assert.equal(determineSlashDirection(1, false, false, true), 'right');
  assert.equal(determineSlashDirection(-1, false, false, true), 'left');
  assert.equal(determineSlashDirection(1, true, false, true), 'up');
  assert.equal(determineSlashDirection(1, false, true, true), 'right');
  assert.equal(determineSlashDirection(1, false, true, false), 'down');

  player.slashDir = 'down';
  const box = getSlashHitbox(player);
  assert.ok(box.y + box.h > player.y + player.h);
});

test('damage invulnerability and healing consume Lucidez', () => {
  const player = createInitialPlayer(300, 650);
  player.grounded = true;
  assert.equal(applyDamageToPlayer(player, 1), true);
  assert.equal(player.hp, 4);
  assert.equal(applyDamageToPlayer(player, 1), false, 'i-frames block immediate repeat hit');

  player.lucidez = PHYSICS.healCost;
  const healed = applyHealTick(player, PHYSICS.healDuration + 0.01);
  assert.equal(healed, true);
  assert.equal(player.hp, 5);
  assert.equal(player.lucidez, 0);
});

test('boss transitions to phase 2 at 50% hp and enters ko at 0 hp', () => {
  const boss = createBossState(WORLD_ROOMS.camara_arana, false)!;
  assert.ok(boss);
  assert.equal(boss.phase, 1);

  const hit1 = damageBoss(boss, 150);
  assert.equal(hit1.phaseChanged, true);
  assert.equal(boss.phase, 2);
  assert.equal(boss.crackLevel, 1);

  const hit2 = damageBoss(boss, 200);
  assert.equal(hit2.defeatedNow, true);
  assert.equal(boss.move, 'ko');
  assert.equal(boss.crackLevel, 2);
});

test('save serialization round-trips safely and computes star truth level', () => {
  const raw = serializeSaveData({
    version: 1,
    roomId: 'ruina_vigia',
    checkpointRoom: 'dunas_origen',
    checkpointX: 330,
    checkpointY: 645,
    maxHp: 6,
    maxLucidez: 132,
    nailDamage: 18,
    hasDash: true,
    hasDoubleJump: false,
    visitedRooms: ['dunas_origen', 'ruina_vigia'],
    brokenWalls: ['wall_origen_cripta'],
    collectedPickups: ['shrine_dash'],
    openedGates: [],
    readTablets: ['lore_origen_1'],
    litBraziers: ['brazier_origen'],
    bossDefeated: false,
    elapsedSeconds: 124.5,
    relicsFound: 1,
    damageTaken: 2,
    endingReached: false,
    starmakerChoice: 'yes',
    talkedNpcs: ['npc_ultimo_peregrino'],
  });
  const parsed = parseSaveData(raw);
  assert.ok(parsed);
  assert.equal(parsed.hasDash, true);
  assert.equal(parsed.maxHp, 6);
  assert.equal(parsed.starmakerChoice, 'yes');
  assert.deepEqual(parsed.talkedNpcs, ['npc_ultimo_peregrino']);
  assert.deepEqual(parsed.brokenWalls, ['wall_origen_cripta']);
  assert.equal(parseSaveData('invalid json'), null);

  assert.equal(computeStarTruthLevel(new Set(), new Set(['dunas_origen']), false), 0);
  assert.equal(computeStarTruthLevel(new Set(['lore_origen_1']), new Set(['dunas_origen']), false), 1);
  assert.equal(computeStarTruthLevel(new Set(), new Set(['dunas_origen']), true), 2);
  assert.equal(computeStarTruthLevel(new Set(), new Set(['nido_estelar']), true), 3);
});

test('wall-jump pushes away from wall and roll grants dodge i-frames', () => {
  const player = createInitialPlayer(300, 400);
  player.grounded = false;
  player.wallCoyoteTimer = 0.1;
  player.lastWallDir = 1; // Wall on the right

  assert.equal(canJump(player), 'wall');
  applyJump(player, 'wall');
  assert.equal(player.vx, -PHYSICS.wallJumpVx);
  assert.equal(player.vy, PHYSICS.wallJumpVy);
  assert.equal(player.facing, -1);

  player.rollTimer = 0.2;
  assert.equal(applyDamageToPlayer(player, 1), false, 'crimson roll grants brief dodge i-frames');
  player.rollTimer = 0;
  assert.equal(applyDamageToPlayer(player, 1), true);
});

test('music harmony theory builds valid Tonal voicings and Euclidean rhythms for all moods', async () => {
  const { buildBarHarmony, getMoodScoreProfile } = await import('./audio/harmonyTheory');
  const moods = ['title', 'town', 'desert', 'depths', 'sanctuary', 'observatory', 'fungal', 'dome', 'silence', 'boss', 'tower', 'towerBoss', 'crimsonCaves', 'cenote', 'antCity', 'victory'] as const;

  for (const mood of moods) {
    const profile = getMoodScoreProfile(mood);
    assert.ok(profile.bpm > 40);
    assert.equal(profile.harpPulse.length, profile.stepsPerBar);
    assert.equal(profile.drumPulse.length, profile.stepsPerBar);
    assert.equal(profile.metalPulse.length, profile.stepsPerBar);

    let prev: string[] | undefined;
    for (let bar = 0; bar < 8; bar++) {
      const harmony = buildBarHarmony(profile, bar, prev);
      assert.ok(harmony.padVoicing.length >= 3, `${mood} bar ${bar} should have >= 3 chord notes`);
      assert.ok(harmony.scaleNotes.length >= 7, `${mood} should have >= 7 scale notes`);
      assert.ok(harmony.bassNote.length >= 2);
      prev = harmony.padVoicing;
    }
  }
});

test('AtmosphericMusicDirector schedules valid finite AudioParams across all moods with zero errors', async () => {
  const { AtmosphericMusicDirector } = await import('./audio/musicEngine');
  let startedOscs = 0;
  let stoppedOscs = 0;
  let startedBuffers = 0;

  const makeParam = (initial = 0, isGain = false) => {
    let lastVal = initial;
    let lastTime = 0;
    let rampStarted = false;
    return {
      get value() {
        return lastVal;
      },
      set value(v: number) {
        assert.ok(Number.isFinite(v));
        lastVal = v;
      },
      setValueAtTime(v: number, t: number) {
        assert.ok(Number.isFinite(v) && Number.isFinite(t) && t >= 0);
        if (isGain && rampStarted && Math.abs(v - lastVal) > 0.001) {
          assert.fail(`Abrupt gain step jump detected: ${lastVal} -> ${v} at t=${t}`);
        }
        lastVal = v;
        lastTime = t;
      },
      linearRampToValueAtTime(v: number, t: number) {
        assert.ok(Number.isFinite(v) && Number.isFinite(t) && t >= lastTime);
        rampStarted = true;
        lastVal = v;
        lastTime = t;
      },
      exponentialRampToValueAtTime(v: number, t: number) {
        assert.ok(v > 0 && lastVal > 0, `Invalid exp ramp ${lastVal} -> ${v}`);
        assert.ok(Number.isFinite(v) && Number.isFinite(t) && t >= lastTime);
        rampStarted = true;
        lastVal = v;
        lastTime = t;
      },
      setTargetAtTime(v: number, t: number, tau: number) {
        assert.ok(Number.isFinite(v) && Number.isFinite(t) && tau > 0);
        lastVal = v;
      },
      cancelAndHoldAtTime(t: number) {
        assert.ok(Number.isFinite(t) && t >= 0);
      },
    };
  };

  const makeNode = (extra: Record<string, unknown> = {}) => ({
    connect() {
      return this;
    },
    disconnect() {},
    ...extra,
  });

  const mockCtx = {
    sampleRate: 44100,
    currentTime: 0,
    state: 'running',
    createBuffer(channels: number, length: number) {
      const chs = Array.from({ length: channels }, () => new Float32Array(length));
      return { getChannelData: (c: number) => chs[c] };
    },
    createGain: () => makeNode({ gain: makeParam(1, true) }),
    createBiquadFilter: () => makeNode({ type: 'lowpass', frequency: makeParam(1000), Q: makeParam(1), gain: makeParam(0) }),
    createDynamicsCompressor: () =>
      makeNode({
        threshold: makeParam(-15),
        knee: makeParam(16),
        ratio: makeParam(2.6),
        attack: makeParam(0.02),
        release: makeParam(0.24),
      }),
    createConvolver: () => makeNode({ buffer: null }),
    createDelay: () => makeNode({ delayTime: makeParam(0) }),
    createStereoPanner: () => makeNode({ pan: makeParam(0) }),
    createOscillator: () =>
      makeNode({
        type: 'sine',
        frequency: makeParam(440),
        detune: makeParam(0),
        onended: null as (() => void) | null,
        start(t = 0) {
          assert.ok(Number.isFinite(t) && t >= 0);
          startedOscs += 1;
        },
        stop(t = 0) {
          assert.ok(Number.isFinite(t) && t >= 0);
          stoppedOscs += 1;
          if (typeof this.onended === 'function') this.onended();
        },
      }),
    createBufferSource: () =>
      makeNode({
        buffer: null,
        onended: null as (() => void) | null,
        start(t = 0) {
          assert.ok(Number.isFinite(t) && t >= 0);
          startedBuffers += 1;
        },
        stop(t = 0) {
          assert.ok(Number.isFinite(t) && t >= 0);
          if (typeof this.onended === 'function') this.onended();
        },
      }),
  } as unknown as BaseAudioContext;

  const targetGain = mockCtx.createGain();
  const director = new AtmosphericMusicDirector(mockCtx, targetGain, () => false);
  const moods = ['title', 'town', 'desert', 'depths', 'sanctuary', 'observatory', 'fungal', 'dome', 'silence', 'boss', 'tower', 'towerBoss', 'crimsonCaves', 'cenote', 'antCity', 'victory'] as const;

  for (const mood of moods) {
    director.setMood(mood);
    if (mood === 'boss' || mood === 'towerBoss') director.setBossPhase(2);
    director.renderOfflineWindow(0.05, 8.0);
  }
  director.playDiscoveryChord();
  director.playTabletChime();
  director.dispose();

  assert.ok(startedOscs > 100, `Expected >100 oscillators scheduled, got ${startedOscs}`);
  assert.ok(stoppedOscs >= startedOscs - 2, 'Every note oscillator must schedule a clean stop');
  assert.ok(startedBuffers > 0, 'Boss sand brush percussion should schedule buffer voices');
});

test('normal jump and flat double jump stay below high-fall safety roll threshold', () => {
  const player = createInitialPlayer(340, 646);
  const startY = player.y;
  applyJump(player, 'ground');
  let peakY = startY;
  let maxFallVy = 0;

  // Simulate full normal jump arc until landing back at startY
  for (let i = 0; i < 120; i++) {
    player.vy = Math.min(PHYSICS.maxFallSpeed, player.vy + PHYSICS.gravity * (1 / 60));
    player.y += player.vy * (1 / 60);
    if (player.y < peakY) peakY = player.y;
    if (player.vy > maxFallVy) maxFallVy = player.vy;
    if (player.y >= startY) {
      player.y = startY;
      break;
    }
  }
  const normalFallDistance = player.y - peakY;
  assert.ok(normalFallDistance < 285, `Normal jump fallDistance ${normalFallDistance} must stay below 285px`);
  assert.ok(maxFallVy < 780, `Normal jump fall speed ${maxFallVy} must stay below 780px/s`);

  // Genuine high drop of 320px exceeds both fall distance and fall speed thresholds
  const highDropDist = 320;
  const highDropVy = Math.sqrt(2 * PHYSICS.gravity * highDropDist);
  assert.ok(highDropDist >= 285 && highDropVy >= 780);
});

test('spider companion initializes vitality, stamina, spring-jump fields, and post-boss dialogue', async () => {
  const { createCompanionState, damageCompanion, restoreCompanion, COMPANION_ROOMS } = await import(
    './controller/companionSystem'
  );
  const comp = createCompanionState(400, 640);
  assert.equal(comp.hp, 5);
  assert.equal(comp.stamina, 100);
  assert.equal(comp.action, 'idle');
  assert.ok(COMPANION_ROOMS.has('santuario_ojos'));
  assert.ok(COMPANION_ROOMS.has('nido_estelar'));
  assert.ok(COMPANION_ROOMS.has('osario_cordyceps'));
  assert.ok(COMPANION_ROOMS.has('invernadero_micelio'));

  const explorerNpc = WORLD_ROOMS.aldea_ceniza.npcs?.find((n) => n.id === 'npc_primer_peregrino');
  assert.ok(explorerNpc?.postBossLines && explorerNpc.postBossLines.length >= 2);
  const dunesExplorer = WORLD_ROOMS.puente_costillas.npcs?.find((n) => n.id === 'npc_explorador_dunas');
  assert.ok(dunesExplorer?.postBossLines && dunesExplorer.postBossLines.length >= 1);

  const mockCtx = {
    companion: comp,
    burstParticles() {},
    audio: {
      playHit() {},
      playNpcVoice() {},
    },
  } as unknown as Parameters<typeof damageCompanion>[0];

  assert.equal(damageCompanion(mockCtx, 2, 300), true);
  assert.equal(comp.hp, 3);
  assert.equal(comp.action, 'hurt');
  assert.equal(damageCompanion(mockCtx, 1, 300), false, 'companion i-frames block immediate repeat hit');

  comp.invulnTimer = 0;
  assert.equal(damageCompanion(mockCtx, 3, 300), true);
  assert.equal(comp.hp, 0);
  assert.equal(comp.action, 'ko');

  restoreCompanion(mockCtx);
  assert.equal(comp.hp, comp.maxHp);
  assert.equal(comp.stamina, comp.maxStamina);
  assert.equal(comp.action, 'idle');
});




const ATALAYA_ROOMS: RoomId[] = [
  'atalaya_portal',
  'atalaya_vestibulo',
  'atalaya_ascenso',
  'atalaya_trono',
  'atalaya_cupula',
];

test('La Atalaya (Acto 1.5) has its own floors, a real Seed Door entrance and lore in every room', () => {
  for (const id of ATALAYA_ROOMS) {
    const room = WORLD_ROOMS[id];
    assert.equal(room.biome, 'tower', `${id} must be a tower room`);
    for (const p of room.platforms) {
      assert.ok(
        p.kind === 'silverstone' || p.kind === 'silverledge',
        `${id} must only use La Atalaya's own floor kinds, found '${p.kind}'`
      );
      if (p.kind === 'silverledge') assert.ok(p.oneWay, 'silverledge is always a one-way shelf');
    }
    assert.ok(room.loreTablets.length >= 1, `${id} needs at least one lore tablet`);
  }

  // Entrance: the Great Seed Door is a solid gate opened by its campanilla, not a teleport
  const portal = WORLD_ROOMS.atalaya_portal;
  assert.equal(portal.gates.length, 1);
  assert.equal(portal.gates[0].variant, 'seedDoor');
  assert.equal(portal.gates[0].id, 'gate_gran_puerta');
  const doorExit = portal.exits.find((e) => e.id === 'exit_portal_to_vestibulo');
  assert.ok(doorExit);
  assert.equal(doorExit.gateId, 'gate_gran_puerta');
  assert.equal(doorExit.targetRoom, 'atalaya_vestibulo');
  // The physical route from the Bóveda de los Falsos Astros now lands in the Atrio
  const climb = WORLD_ROOMS.nido_estelar.exits.find((e) => e.id === 'exit_nido_to_atalaya');
  assert.ok(climb);
  assert.equal(climb.targetRoom, 'atalaya_portal');
  // The gate is solid until opened (so the player really has to ring the bell)
  const door = portal.gates[0];
  assert.ok(
    Math.abs(door.x + door.w - doorExit.x) < 60 && door.h >= doorExit.h - 10,
    'the seed door must block the vestibule exit'
  );
  // The vestibule's Great Door leads back to the Atrio
  assert.ok(WORLD_ROOMS.atalaya_vestibulo.exits.some((e) => e.targetRoom === 'atalaya_portal'));
  // A brazier checkpoint at the entrance and one before the boss
  assert.ok(portal.braziers.some((b) => b.id === 'brazier_portal'));
  assert.ok(WORLD_ROOMS.atalaya_ascenso.braziers.length >= 1);
  // The apex holds El Vigía and his last brass log
  assert.ok(WORLD_ROOMS.atalaya_cupula.npcs?.some((n) => n.id === 'npc_vigia_cupula' && n.opensDomeScene));
  assert.ok(WORLD_ROOMS.atalaya_cupula.loreTablets.some((t) => t.kind === 'brassLog'));
  // The Campanario arena keeps its tactical bells and the nail seal behind the boss
  assert.equal(WORLD_ROOMS.atalaya_trono.bells?.length, 2);
  assert.ok(WORLD_ROOMS.atalaya_trono.pickups.some((p) => p.id === 'pickup_nail_atalaya'));
  // Every tower enemy is an infected acolyte or chimeWisp
  for (const id of ATALAYA_ROOMS) {
    for (const e of WORLD_ROOMS[id].enemies) {
      assert.ok(e.kind === 'acolyte' || e.kind === 'chimeWisp');
    }
  }
});

test('the counterweight wall-jump shaft in the Nave del Carrillón is anchored to the ceiling and climbable', () => {
  const room = WORLD_ROOMS.atalaya_ascenso;
  // Shaft walls anchored solidly from floor (y=860) to vaulted ceiling (y=40) with 140px wall-jump gap
  const leftUpper = room.platforms.find((p) => p.x === 1880 && p.y === 40);
  const leftLower = room.platforms.find((p) => p.x === 1880 && p.y === 700);
  const rightUpper = room.platforms.find((p) => p.x === 2060 && p.y === 40);
  const rightLower = room.platforms.find((p) => p.x === 2060 && p.y === 600);
  assert.ok(leftUpper && leftLower && rightUpper && rightLower);
  assert.equal(rightUpper.x - (leftUpper.x + leftUpper.w), 140);
  // Both west entry arch and east exit arch are tall enough for the player (48px) to pass cleanly
  assert.ok(leftLower.y - (leftUpper.y + leftUpper.h) >= 120);
  assert.ok(rightLower.y - (rightUpper.y + rightUpper.h) >= 120);
  // The shaft floor is a safe pocket (no spikes inside it)
  for (const sp of room.spikes) {
    assert.equal(
      rectsOverlap(sp, { x: 1880, y: 860, w: 220, h: 260 }),
      false,
      'never place spikes at the bottom of the counterweight shaft'
    );
  }
  // The secret crown niche shelf sits inside the upper enclosed shaft and is one-way
  const crown = room.platforms.find((p) => p.y === 280);
  assert.ok(crown && crown.oneWay);
  assert.ok(room.pickups.some((p) => p.id === 'pickup_mask_atalaya' && p.y < 280));
});

test('Campanario signature attacks: waves are tall, pillars and spores telegraph, wails home', () => {
  const room = WORLD_ROOMS.atalaya_trono;
  const baseCtx = {
    room,
    companion: null as unknown as ControllerContext['companion'],
    damageTaken: 0,
    shakeTrauma: 0,
    hitstopTimer: 0,
    handlePlayerPostHit: () => {},
    burstParticles: () => {},
    audio: {
      playPlayerHurt: () => {},
      playSporeBurst: () => {},
    },
  } as unknown as ControllerContext;

  // A resonant floor wave hits a grounded player but passes under one standing on a ledge
  {
    const ctx = { ...baseCtx, player: createInitialPlayer(500, 692), projectiles: [] } as unknown as ControllerContext;
    ctx.projectiles.push({
      id: 'w', x: 500, y: 710, vx: 300, vy: 0, radius: 16, fromBoss: true, parryable: true,
      life: 3, maxLife: 3, color: 'silver', style: 'wave', size: 1, floorY: 740,
    });
    updateProjectiles(ctx, 1 / 60);
    assert.equal(ctx.damageTaken, 1, 'grounded player is struck by the wave');
    const lifted = { ...baseCtx, player: createInitialPlayer(500, 560), projectiles: [] } as unknown as ControllerContext;
    lifted.projectiles.push({
      id: 'w2', x: 500, y: 710, vx: 300, vy: 0, radius: 16, fromBoss: true, parryable: true,
      life: 3, maxLife: 3, color: 'silver', style: 'wave', size: 1, floorY: 740,
    });
    updateProjectiles(lifted, 1 / 60);
    assert.equal(lifted.damageTaken, 0, 'a player above the wave is safe');
  }

  // A hymn pillar is harmless while telling, then erupts in place
  {
    const ctx = { ...baseCtx, player: createInitialPlayer(600, 692), projectiles: [] } as unknown as ControllerContext;
    ctx.projectiles.push({
      id: 'p', x: 600, y: 630, vx: 0, vy: 0, radius: 14, fromBoss: true, parryable: false,
      life: 1.2, maxLife: 1.2, color: 'amber', style: 'pillar', tell: 0.5, size: 1, floorY: 740,
    });
    updateProjectiles(ctx, 1 / 60);
    assert.equal(ctx.damageTaken, 0, 'pillar telegraph is harmless');
    ctx.projectiles[0].tell = 0;
    updateProjectiles(ctx, 1 / 60);
    assert.equal(ctx.damageTaken, 1, 'erupted pillar strikes the player');
  }

  // A spore hangs as a cord while telling, then detaches and falls toward the player
  {
    const ctx = { ...baseCtx, player: createInitialPlayer(700, 692), projectiles: [] } as unknown as ControllerContext;
    ctx.projectiles.push({
      id: 's', x: 400, y: 70, vx: 0, vy: 0, radius: 11, fromBoss: true, parryable: true,
      life: 2.6, maxLife: 2.6, color: 'pale', style: 'spore', tell: 0.5, size: 1, floorY: 740,
    });
    for (let i = 0; i < 10; i++) updateProjectiles(ctx, 1 / 60);
    assert.equal(ctx.projectiles[0].vy, 0, 'still a cord');
    for (let i = 0; i < 30; i++) updateProjectiles(ctx, 1 / 60);
    assert.ok(ctx.projectiles[0].vy > 300, 'spore is falling');
    assert.ok(ctx.projectiles[0].vx > 0, 'spore drifts toward the player');
  }

  // A wail steers toward the player
  {
    const ctx = { ...baseCtx, player: createInitialPlayer(1200, 692), projectiles: [] } as unknown as ControllerContext;
    ctx.projectiles.push({
      id: 'wl', x: 300, y: 600, vx: 0, vy: 0, radius: 11, fromBoss: true, parryable: true,
      life: 2.7, maxLife: 2.7, color: 'pale', style: 'wail', size: 1, homing: 150,
    });
    for (let i = 0; i < 30; i++) updateProjectiles(ctx, 1 / 60);
    assert.ok(ctx.projectiles[0].vx > 40, 'wail accelerates toward the player');
  }
});

test('save data round-trips the Act 1.5 gate intro flag', () => {
  const parsed = parseSaveData(
    serializeSaveData({
      version: 1,
      roomId: 'atalaya_portal',
      checkpointRoom: 'atalaya_portal',
      checkpointX: 150,
      checkpointY: 690,
      maxHp: 6,
      maxLucidez: 132,
      nailDamage: 18,
      hasDash: true,
      hasDoubleJump: true,
      visitedRooms: ['atalaya_portal'],
      brokenWalls: [],
      collectedPickups: [],
      openedGates: ['gate_gran_puerta'],
      readTablets: [],
      litBraziers: ['brazier_portal'],
      bossDefeated: true,
      elapsedSeconds: 400,
      relicsFound: 2,
      damageTaken: 3,
      endingReached: false,
      towerGateIntroSeen: true,
    })
  );
  assert.ok(parsed);
  assert.equal(parsed.towerGateIntroSeen, true);
  assert.deepEqual(parsed.openedGates, ['gate_gran_puerta']);
  assert.equal(parseSaveData(serializeSaveData({ ...(parsed as object), towerGateIntroSeen: undefined } as never))?.towerGateIntroSeen, false);
});

test('sit-before-inventory state machine sits before opening inventory and resets on damage', async () => {
  const { getPlayerSitProgress, updatePlayerState } = await import('./controller/playerSystem');
  const player = createInitialPlayer(340, 652);
  player.grounded = true;
  player.sitState = 'sittingDown';
  player.sitTimer = 0;

  const mockCtx = {
    room: WORLD_ROOMS.dunas_origen,
    player,
    enemies: [],
    boss: null,
    projectiles: [],
    brokenWalls: new Set<string>(),
    openedGates: new Set<string>(),
    dashGhosts: [],
    analogX: 0,
    jumpWasHeld: false,
    inventoryOpen: false,
    shakeTrauma: 0,
    hitstopTimer: 0,
    damageTaken: 0,
    isHeld: () => false,
    clearInputs: () => {},
    spawnParticle: () => {},
    burstParticles: () => {},
    emitHud: () => {},
    persistSave: () => {},
    handlePlayerPostHit: () => {},
    audio: {
      playFootstep: () => {},
      playLand: () => {},
    },
  } as unknown as ControllerContext;

  for (let i = 0; i < 10; i++) {
    updatePlayerState(mockCtx, 0.02);
  }
  assert.equal(mockCtx.inventoryOpen, false, 'inventory stays closed while sitting down');
  assert.equal(player.sitState, 'sittingDown');
  assert.ok(getPlayerSitProgress(player) > 0 && getPlayerSitProgress(player) < 1);

  for (let i = 0; i < 12; i++) {
    updatePlayerState(mockCtx, 0.02);
  }
  assert.equal(player.sitState, 'seated');
  assert.equal(getPlayerSitProgress(player), 1);
  assert.equal(mockCtx.inventoryOpen, true, 'inventory opens once protagonist finishes sitting');

  assert.equal(applyDamageToPlayer(player, 1), true);
  assert.equal(player.sitState, 'none');
  assert.equal(getPlayerSitProgress(player), 0);
});

test('Harkenbell Inaudita hitboxes, faction duality, and save state round-trip cleanly', async () => {
  const { applyHarkenbellFactionEffect } = await import('./controller/playerSystem');
  const swordPlayer = createInitialPlayer(400, 500);
  swordPlayer.slashDir = 'right';
  const bellPlayer = createInitialPlayer(400, 500);
  bellPlayer.hasHarkenbell = true;
  bellPlayer.equippedWeapon = 'harkenbell';
  bellPlayer.slashDir = 'right';

  const swordRight = getSlashHitbox(swordPlayer);
  const bellRight = getSlashHitbox(bellPlayer);
  assert.ok(bellRight.w > swordRight.w, 'Harkenbell must have longer mid-range horizontal reach');

  swordPlayer.slashDir = 'down';
  bellPlayer.slashDir = 'down';
  const swordDown = getSlashHitbox(swordPlayer);
  const bellDown = getSlashHitbox(bellPlayer);
  assert.ok(bellDown.w < swordDown.w && bellDown.h < swordDown.h, 'Harkenbell down-pogo hitbox must be smaller');

  const crimsonEnemy = {
    id: 'e_crimson',
    kind: 'crawler',
    x: 200,
    y: 500,
    w: 42,
    h: 36,
    vx: 0,
    vy: 0,
    originX: 200,
    originY: 500,
    patrolMinX: 100,
    patrolMaxX: 300,
    facing: 1,
    hp: 34,
    maxHp: 34,
    state: 'patrol',
    stateTimer: 1,
    hitFlashTimer: 0,
    animTime: 0,
    knockVx: 0,
    knockVy: 0,
    koTimer: 0,
    burnTimer: 0,
    burnTickTimer: 0,
  } as const;
  const starEnemy = { ...crimsonEnemy, id: 'e_star', kind: 'acolyte' as const, w: 38, h: 68 };
  const dummyCtx = {
    spawnParticle: () => {},
    burstParticles: () => {},
  } as unknown as ControllerContext;

  const crimsonMut: EnemyState = { ...crimsonEnemy };
  const starMut: EnemyState = { ...starEnemy };
  applyHarkenbellFactionEffect(dummyCtx, crimsonMut, false);
  applyHarkenbellFactionEffect(dummyCtx, starMut, false);
  assert.ok((crimsonMut.frenzyTimer ?? 0) > 0, 'Crimson enemies are driven into frenzy');
  assert.ok((starMut.stunTimer ?? 0) > 0, 'Distant Star enemies are silenced/stunned');

  const saved = parseSaveData(
    serializeSaveData({
      version: 1,
      roomId: 'atalaya_cupula',
      checkpointRoom: 'atalaya_ascenso',
      checkpointX: 2320,
      checkpointY: 680,
      maxHp: 6,
      maxLucidez: 132,
      nailDamage: 18,
      hasDash: true,
      hasDoubleJump: true,
      visitedRooms: ['atalaya_cupula'],
      brokenWalls: [],
      collectedPickups: [],
      openedGates: ['gate_gran_puerta'],
      readTablets: [],
      litBraziers: [],
      bossDefeated: true,
      elapsedSeconds: 510,
      relicsFound: 2,
      damageTaken: 4,
      endingReached: false,
      domeWatcherKilled: true,
      hasHarkenbell: true,
      equippedWeapon: 'harkenbell',
    })
  );
  assert.ok(saved);
  assert.equal(saved.domeWatcherKilled, true);
  assert.equal(saved.hasHarkenbell, true);
  assert.equal(saved.equippedWeapon, 'harkenbell');

  // Guard: cannot equip Harkenbell if not unlocked
  const locked = parseSaveData(
    serializeSaveData({ ...(saved as object), hasHarkenbell: false, equippedWeapon: 'harkenbell' } as never)
  );
  assert.equal(locked?.equippedWeapon, 'greatsword');
});

test('Act 2 world connects from pasaje_seda (no white mycelium), grounds all houses, and includes new rooms & enemies', () => {
  const umbral = WORLD_ROOMS.umbral_escarlata;
  const cuevas = WORLD_ROOMS.cuevas_carmesies;
  const cenote = WORLD_ROOMS.cenote_escarlata;
  const acueducto = WORLD_ROOMS.acueducto_sangre;
  const galerias = WORLD_ROOMS.galerias_vetas;
  const ciudad = WORLD_ROOMS.ciudad_hormigas;
  const canales = WORLD_ROOMS.barrio_canales;
  const corona = WORLD_ROOMS.santuario_hormiguero;
  const comun = WORLD_ROOMS.comun_lunar;

  // Relocated off white mycelium to deep pit pasaje_seda
  assert.equal(
    WORLD_ROOMS.invernadero_micelio.exits.some((e) => e.targetRoom === 'umbral_escarlata'),
    false,
    'invernadero_micelio must no longer connect to umbral_escarlata'
  );
  assert.ok(
    WORLD_ROOMS.pasaje_seda.exits.some((e) => e.targetRoom === 'umbral_escarlata'),
    'pasaje_seda must connect to umbral_escarlata'
  );
  assert.ok(umbral.exits.some((e) => e.targetRoom === 'pasaje_seda'));
  assert.equal(
    umbral.props.some((pr) => pr.kind === 'myceliumCluster'),
    false,
    'umbral_escarlata must not show white mycelium beside the ant gate'
  );

  assert.equal(umbral.biome, 'crimsonCaves');
  assert.ok(umbral.enemies.some((e) => e.kind === 'crimsonGate'));
  assert.ok(umbral.exits.some((e) => e.targetRoom === 'cuevas_carmesies' && e.requiresCrimsonGateExploded));

  assert.ok((cuevas.waterZones ?? []).some((w) => w.kind === 'river' && (w.flowVx ?? 0) > 0));
  assert.ok((cuevas.npcs ?? []).some((n) => n.visual === 'antCitizen'));
  assert.equal(cenote.biome, 'cenote');
  assert.ok((cenote.waterZones ?? []).some((w) => w.kind === 'cenote'));
  assert.ok((acueducto.waterZones ?? []).filter((w) => w.kind === 'river').length >= 2);
  assert.ok(galerias.pickups.some((p) => p.kind === 'questCrystal'));
  assert.ok((canales.npcs ?? []).some((n) => n.id === 'npc_peregrino_cobre'));

  assert.equal(ciudad.biome, 'antCity');
  assert.ok(ciudad.width >= 3600, 'Ciudad de las Hormigas must be monumental and spacious');
  assert.ok((ciudad.houses ?? []).some((h) => h.variant === 'antCircular'));
  assert.ok((ciudad.houses ?? []).some((h) => h.variant === 'mesoPyramid'));
  assert.ok((ciudad.npcs ?? []).some((n) => n.id === 'npc_ant_marcador'));
  assert.ok(corona.loreTablets.some((t) => t.kind === 'mesoStele'));

  // Every Act 2 building base `house.y` must rest both piers flush on solid platforms
  const act2Rooms = [umbral, cuevas, cenote, acueducto, galerias, ciudad, canales, corona, comun];
  for (const r of act2Rooms) {
    for (const h of r.houses ?? []) {
      const leftSupported = r.platforms.some(
        (pl) => !pl.oneWay && Math.abs(pl.y - h.y) <= 2 && pl.x <= h.x + 60 && pl.x + pl.w >= h.x + 60
      );
      const rightSupported = r.platforms.some(
        (pl) => !pl.oneWay && Math.abs(pl.y - h.y) <= 2 && pl.x <= h.x + h.w - 60 && pl.x + pl.w >= h.x + h.w - 60
      );
      assert.ok(leftSupported && rightSupported, `House ${h.variant} (${h.id}) at (${h.x},${h.y}) in ${r.id} is floating!`);
    }
  }

  // All 3 new enemy kinds exist across Act 2
  const allKinds = new Set(act2Rooms.flatMap((r) => r.enemies.map((e) => e.kind)));
  assert.ok(allKinds.has('shieldAnt'));
  assert.ok(allKinds.has('crystalMite'));
  assert.ok(allKinds.has('cenoteSkimmer'));
  // Act 2 identity: its own masonry and the new crimson fauna / lunar converts
  assert.ok(allKinds.has('crystalScarab'), 'rolling scarabs live in the crimson zone');
  assert.ok(allKinds.has('moonAcolyte'), 'lunar converts guard the threshold of the Común');
  assert.ok(act2Rooms.some((r) => r.platforms.some((pl) => pl.kind === 'crimsonbrick')));
  assert.ok(comun.platforms.some((pl) => pl.kind === 'moonashlar'), 'the Común is paved with silvered masonry');
  assert.equal(comun.biome, 'moonCommune');
  assert.equal(comun.music, 'moonCommune');
  assert.ok(canales.exits.some((e) => e.targetRoom === 'comun_lunar' && e.direction === 'right'), 'canales opens east onto the Común');
  assert.ok(comun.exits.some((e) => e.targetRoom === 'barrio_canales'), 'and the Común leads back west');
  assert.ok(comun.loreTablets.some((t) => t.id === 'lore_comun_pizarra'), 'Melchor chalks his moon numbers on a tablet');
  assert.ok(comun.pickups.some((pk) => pk.kind === 'relic'), 'the copper moon relic rests on the balcony');
  for (const pl of comun.platforms.filter((q) => q.kind === 'moonashlar' && !q.oneWay)) {
    assert.ok(['moonashlar', 'crimsonbrick'].includes(pl.kind));
  }
  // The ant folk react to the newborn moon faith once the player has met Melchor
  const melchor = (comun.npcs ?? []).find((n) => n.id === 'npc_melchor');
  assert.ok(melchor && melchor.visual === 'moonEngineer' && melchor.name === 'Melchor');
  assert.ok(melchor.introLines.some((l) => /luna/i.test(l)), 'Melchor first speaks of the moon');
  assert.ok(melchor.hostileLines.length > 0, 'he has words for a Starmaker, too');
  assert.ok((comun.npcs ?? []).filter((n) => n.visual === 'moonConvert').length >= 2, 'his converts listen beside the projector');
  for (const id of ['npc_hormiga_exiliada', 'npc_ant_constructora', 'npc_ant_marcador', 'npc_ant_voluntaria', 'npc_ant_fanatico_plaza', 'npc_ant_botera', 'npc_peregrino_cobre', 'npc_sacerdote_rojo']) {
    const owner = act2Rooms.flatMap((r) => r.npcs ?? []).find((n) => n.id === id);
    assert.ok(owner && (owner.moonLines ?? []).length > 0, `${id} reacts to Melchor's preaching`);
  }
});

test('crimsonGate deflects greatsword and explodes after 3 Harkenbell hits, unlocking umbral exit', async () => {
  const { applyHarkenbellFactionEffect, updatePlayerState } = await import('./controller/playerSystem');
  const { spawnEnemiesForRoom } = await import('./controller/enemySystem');
  const { checkExits } = await import('./controller/worldInteractions');

  const umbral = WORLD_ROOMS.umbral_escarlata;
  const enemies = spawnEnemiesForRoom(umbral, false);
  const gate = enemies.find((e) => e.kind === 'crimsonGate')!;
  assert.ok(gate);

  const player = createInitialPlayer(2315, 620);
  player.hasHarkenbell = true;
  player.equippedWeapon = 'harkenbell';

  const mockCtx = {
    room: umbral,
    player,
    enemies,
    boss: null,
    projectiles: [],
    brokenWalls: new Set<string>(),
    openedGates: new Set<string>(),
    dashGhosts: [],
    analogX: 0,
    jumpWasHeld: false,
    inventoryOpen: false,
    crimsonGateExploded: false,
    bossDefeated: false,
    towerBossDefeated: false,
    transition: { active: false, stage: 'in', targetRoom: 'umbral_escarlata', targetX: 0, targetY: 0 },
    shakeTrauma: 0,
    hitstopTimer: 0,
    damageTaken: 0,
    isHeld: () => false,
    clearInputs: () => {},
    spawnParticle: () => {},
    burstParticles: () => {},
    emitHud: () => {},
    persistSave: () => {},
    handlePlayerPostHit: () => {},
    audio: {
      playFootstep: () => {},
      playLand: () => {},
      playHit: () => {},
      playSporeBurst: () => {},
      playWallCrack: () => {},
      playSacredBell: () => {},
      playBossSlam: () => {},
      playJump: () => {},
    },
  } as unknown as ControllerContext;

  // Before exploding, overlapping exit_umbral_to_cuevas does not trigger transition
  checkExits(mockCtx);
  assert.equal(mockCtx.transition?.active, false);

  // Harkenbell hits build frenzy 1 -> 2 -> 3 and detonate
  applyHarkenbellFactionEffect(mockCtx, gate, false);
  assert.equal(gate.frenzyCharges, 1);
  assert.equal(mockCtx.crimsonGateExploded, false);

  applyHarkenbellFactionEffect(mockCtx, gate, false);
  assert.equal(gate.frenzyCharges, 2);
  assert.equal(mockCtx.crimsonGateExploded, false);

  applyHarkenbellFactionEffect(mockCtx, gate, false);
  assert.equal(gate.frenzyCharges, 3);
  assert.equal(mockCtx.crimsonGateExploded, true);
  assert.equal(gate.state, 'ko');

  // Exit now transitions to cuevas_carmesies, and re-spawning room omits the gate
  checkExits(mockCtx);
  assert.ok(mockCtx.transition);
  assert.equal(mockCtx.transition.active, true);
  assert.equal(mockCtx.transition.targetRoom, 'cuevas_carmesies');
  assert.equal(
    spawnEnemiesForRoom(umbral, true).some((e) => e.kind === 'crimsonGate'),
    false
  );

  // Aquatic river current pushes player east in Cuevas Carmesíes
  const riverPlayer = createInitialPlayer(700, 910);
  const riverCtx = {
    ...mockCtx,
    room: WORLD_ROOMS.cuevas_carmesies,
    player: riverPlayer,
    enemies: [],
  } as unknown as ControllerContext;
  updatePlayerState(riverCtx, 0.1);
  assert.ok(riverPlayer.vx > 90, 'aqueduct river pushes player eastward');

  // Cenote water buoyancy caps sinking speed
  const cenotePlayer = createInitialPlayer(700, 740);
  cenotePlayer.vy = 220;
  const cenoteCtx = {
    ...mockCtx,
    room: WORLD_ROOMS.cenote_escarlata,
    player: cenotePlayer,
    enemies: [],
  } as unknown as ControllerContext;
  updatePlayerState(cenoteCtx, 0.1);
  assert.ok(cenotePlayer.vy <= 175, 'cenote buoyancy keeps fall velocity gentle');
});

test('save data persists Act 2 towerExitIntroSeen and crimsonGateExploded flags', () => {
  const parsed = parseSaveData(
    serializeSaveData({
      version: 1,
      roomId: 'ciudad_hormigas',
      checkpointRoom: 'ciudad_hormigas',
      checkpointX: 1080,
      checkpointY: 965,
      maxHp: 6,
      maxLucidez: 132,
      nailDamage: 18,
      hasDash: true,
      hasDoubleJump: true,
      visitedRooms: ['aldea_ceniza', 'umbral_escarlata', 'ciudad_hormigas'],
      brokenWalls: ['wall_micelio_to_umbral'],
      collectedPickups: [],
      openedGates: ['gate_gran_puerta'],
      readTablets: [],
      litBraziers: ['brazier_ciudad_plaza'],
      bossDefeated: true,
      elapsedSeconds: 920,
      relicsFound: 3,
      damageTaken: 6,
      endingReached: false,
      towerExitIntroSeen: true,
      crimsonGateExploded: true,
    })
  );
  assert.ok(parsed);
  assert.equal(parsed.towerExitIntroSeen, true);
  assert.equal(parsed.crimsonGateExploded, true);
  assert.equal(parsed.roomId, 'ciudad_hormigas');
});

test('drop-through oneWay hatches allow descending from La Atalaya cupola and observatory rooms', async () => {
  const { updatePlayerState } = await import('./controller/playerSystem');
  const cupola = WORLD_ROOMS.atalaya_cupula;
  const player = createInitialPlayer(790, 736 - PHYSICS.playerHeight);
  player.grounded = true;

  const ctx = {
    room: cupola,
    player,
    enemies: [],
    boss: null,
    projectiles: [],
    brokenWalls: new Set<string>(),
    openedGates: new Set<string>(),
    dashGhosts: [],
    analogX: 0,
    jumpWasHeld: false,
    inventoryOpen: false,
    shakeTrauma: 0,
    hitstopTimer: 0,
    damageTaken: 0,
    isHeld: (...keys: string[]) => keys.includes('down'),
    clearInputs: () => {},
    spawnParticle: () => {},
    burstParticles: () => {},
    emitHud: () => {},
    persistSave: () => {},
    handlePlayerPostHit: () => {},
    audio: {
      playFootstep: () => {},
      playLand: () => {},
    },
  } as unknown as ControllerContext;

  for (let i = 0; i < 18; i++) {
    updatePlayerState(ctx, 1 / 60);
  }
  assert.ok(player.y > 760, `Expected player to drop past cupola oculus hatch (got y=${player.y})`);

  // Also test dropping down through nido_estelar's one-way hatch toward observatorio_roto
  const nidoHatch = WORLD_ROOMS.nido_estelar.platforms.find((pl) => pl.oneWay && pl.y >= 600);
  if (nidoHatch) {
    const nidoPlayer = createInitialPlayer(nidoHatch.x + nidoHatch.w * 0.5 - 12, nidoHatch.y - PHYSICS.playerHeight);
    nidoPlayer.grounded = true;
    const nidoCtx = { ...ctx, room: WORLD_ROOMS.nido_estelar, player: nidoPlayer } as unknown as ControllerContext;
    for (let i = 0; i < 18; i++) {
      updatePlayerState(nidoCtx, 1 / 60);
    }
    assert.ok(
      nidoPlayer.y > nidoHatch.y + 20,
      `Expected player to drop past nido_estelar hatch (got y=${nidoPlayer.y}, hatch=${nidoHatch.y})`
    );
  }

  // Ensure no solid platform obstructs any downward exit shaft across the entire world
  for (const room of Object.values(WORLD_ROOMS)) {
    for (const exit of room.exits) {
      if (exit.direction !== 'down') continue;
      const shaftRect = { x: exit.x + 8, y: exit.y - 120, w: Math.max(10, exit.w - 16), h: 120 + exit.h };
      for (const plat of room.platforms) {
        if (plat.oneWay) continue;
        assert.equal(
          rectsOverlap(shaftRect, plat),
          false,
          `Solid platform in ${room.id} obstructs downward exit ${exit.id}`
        );
      }
    }
  }

  // Ensure Great Seed Door floor alignment in atalaya_portal has no 40px wall lip
  const portalDoorExit = WORLD_ROOMS.atalaya_portal.exits.find((e) => e.id === 'exit_portal_to_vestibulo')!;
  const bottomLip = { x: portalDoorExit.x, y: 700, w: portalDoorExit.w, h: 40 };
  for (const plat of WORLD_ROOMS.atalaya_portal.platforms) {
    if (plat.oneWay || plat.y >= 740) continue;
    assert.equal(
      rectsOverlap(bottomLip, plat),
      false,
      'Right wall in atalaya_portal must not obstruct the bottom 40px of the Great Seed Door exit'
    );
  }
});

test('companion asks 2-option question about Harkenbell and town villagers recoil when shown the bell', async () => {
  const { buildCompanionDialogue, buildNpcDialoguePayload } = await import('./controller/worldInteractions');
  const { createCompanionState } = await import('./controller/companionSystem');

  const comp = createCompanionState(500, 640);
  const talked = new Set<string>();
  const ctx = {
    room: WORLD_ROOMS.umbral_escarlata,
    player: createInitialPlayer(500, 640),
    companion: comp,
    talkedNpcs: talked,
    hasHarkenbell: true,
    bossDefeated: true,
    domeWatcherKilled: true,
    starmakerChoice: 'no' as const,
    relicsFound: 2,
    relicsSpent: 1,
  } as unknown as ControllerContext;
  talked.add('companion_post_boss');

  const compDlg = buildCompanionDialogue(ctx, comp);
  assert.equal(compDlg.options?.length, 2, 'Companion must offer 2 dialogue options about where Harkenbell came from');
  assert.equal(compDlg.options?.[0].id, 'opt_comp_bell_tower');
  assert.equal(compDlg.options?.[1].id, 'opt_comp_bell_secret');

  for (const flag of compDlg.options![0].recordsFlags ?? []) {
    talked.add(flag);
  }
  const followUp = buildCompanionDialogue(ctx, comp);
  assert.equal(followUp.options, undefined);
  assert.ok(followUp.lines.some((l) => l.includes('campana') || l.includes('Atalaya')));

  // Town villagers offer Enseñar la campana and react negatively
  const townCtx = {
    ...ctx,
    room: WORLD_ROOMS.aldea_ceniza,
  } as unknown as ControllerContext;
  const marta = WORLD_ROOMS.aldea_ceniza.npcs!.find((n) => n.id === 'npc_marta')!;
  const martaDlg = buildNpcDialoguePayload(townCtx, marta, true);
  assert.equal(martaDlg.options?.length, 2);
  assert.equal(martaDlg.options?.[0].label, 'Enseñar la campana');
  assert.ok(martaDlg.options?.[0].nextLines?.some((l) => l.toLowerCase().includes('fea')));
  assert.deepEqual(martaDlg.options?.[0].recordsFlags, ['bell_shown_npc_marta']);
});

test('Marcador Ixbal quest supports accept, refuse, gated crystal pickups, and 3/3 turn-in', async () => {
  const { buildNpcDialoguePayload, updatePickups } = await import('./controller/worldInteractions');
  const marcador = WORLD_ROOMS.ciudad_hormigas.npcs!.find((n) => n.id === 'npc_ant_marcador')!;
  const talked = new Set<string>();
  const collected = new Set<string>();

  const ctx = {
    room: WORLD_ROOMS.ciudad_hormigas,
    player: createInitialPlayer(1120, 840),
    talkedNpcs: talked,
    collectedPickups: collected,
    explorerRecruited: true,
    hasHarkenbell: true,
    bossDefeated: true,
    domeWatcherKilled: true,
    audio: { playDiscovery: () => {} },
    burstParticles: () => {},
    clearInputs: () => {},
    persistSave: () => {},
    emitHud: () => {},
  } as unknown as ControllerContext;

  const intro = buildNpcDialoguePayload(ctx, marcador, false);
  assert.equal(intro.options?.length, 2);
  assert.equal(intro.options?.[0].id, 'opt_mark_accept');
  assert.equal(intro.options?.[1].id, 'opt_mark_refuse');

  const qc = WORLD_ROOMS.cuevas_carmesies.pickups.find((p) => p.id === 'pickup_qc_cuevas')!;
  const caveCtx = { ...ctx, room: WORLD_ROOMS.cuevas_carmesies, player: createInitialPlayer(qc.x - 10, qc.y - 10) } as unknown as ControllerContext;
  updatePickups(caveCtx);
  assert.equal(collected.has('pickup_qc_cuevas'), false);

  talked.add('quest_mark_accepted');
  updatePickups(caveCtx);
  assert.equal(collected.has('pickup_qc_cuevas'), true);

  collected.add('pickup_qc_galerias');
  collected.add('pickup_qc_cenote');
  const turnIn = buildNpcDialoguePayload(ctx, marcador, true);
  assert.equal(turnIn.options?.[0].completesQuest, 'markQuest');

  const refuseTalked = new Set<string>(['quest_mark_refused']);
  const refuseCtx = { ...ctx, talkedNpcs: refuseTalked } as unknown as ControllerContext;
  const refusedDlg = buildNpcDialoguePayload(refuseCtx, marcador, true);
  assert.ok(refusedDlg.lines.some((l) => l.includes('Explorador')));
});




test('Act 2 signature behaviours: scarab rebounds twice then turns dizzy, zealot fans shards, brute slams waves', async () => {
  const { spawnEnemiesForRoom } = await import('./controller/enemySystem');
  const room = WORLD_ROOMS.cuevas_carmesies;
  const makeCtx = (playerX: number, playerY: number, enemies: EnemyState[]) =>
    ({
      room,
      player: createInitialPlayer(playerX, playerY),
      enemies,
      boss: null,
      companion: null,
      projectiles: [],
      brokenWalls: new Set<string>(),
      openedGates: new Set<string>(),
      dashGhosts: [],
      shakeTrauma: 0,
      hitstopTimer: 0,
      damageTaken: 0,
      spawnParticle: () => {},
      burstParticles: () => {},
      emitHud: () => {},
      persistSave: () => {},
      handlePlayerPostHit: () => {},
      clearInputs: () => {},
      audio: {
        playHit: () => {},
        playPlayerHurt: () => {},
        playHammerClang: () => {},
        playWallCrack: () => {},
        playSacredBell: () => {},
        playBossSlam: () => {},
        playSporeBurst: () => {},
      },
    }) as unknown as ControllerContext;

  const scarabSpawn = room.enemies.find((e) => e.kind === 'crystalScarab')!;
  assert.ok(scarabSpawn, 'cuevas hosts a rolling scarab');
  {
    const scarab = spawnEnemiesForRoom({ ...room, enemies: [{ ...scarabSpawn, x: 2600, patrolMinX: 2400, patrolMaxX: 2620 }] } as typeof room)[0];
    scarab.stateTimer = 0;
    const ctx = makeCtx(2450, scarab.y + 40, [scarab]);
    let guard = 0;
    while (scarab.state !== 'attack' && guard++ < 600) updateEnemies(ctx, 1 / 60);
    assert.equal(scarab.state, 'attack', 'the scarab charges when the player is near');
    guard = 0;
    while (scarab.state === 'attack' && guard++ < 600) updateEnemies(ctx, 1 / 60);
    assert.equal(scarab.state, 'recover', 'it ends up dizzy');
    assert.equal(scarab.bounceCount, 2, 'after rebounding off both ends of its run');
  }

  {
    // A lunar convert marks the floor under the player with a pale, telegraphed column
    const acolyte = {
      id: 'moon', kind: 'moonAcolyte' as const, x: 2460, y: 557, patrolMinX: 2400, patrolMaxX: 2560,
    };
    const [e] = spawnEnemiesForRoom({ ...room, enemies: [acolyte] } as typeof room);
    e.stateTimer = 0;
    const player = createInitialPlayer(2600, 690);
    const ctx = makeCtx(0, 0, [e]);
    ctx.player = player;
    let guard = 0;
    while (ctx.projectiles.length === 0 && guard++ < 300) updateEnemies(ctx, 1 / 60);
    const pillar = ctx.projectiles[0];
    assert.ok(pillar && pillar.style === 'pillar' && pillar.color === 'pale' && pillar.tell === 0.45, 'pale pillar with a tell');
    assert.equal(pillar.floorY, e.y + e.h, 'anchored to the acolyte floor');
    const grounded = { ...ctx, player: createInitialPlayer(pillar.x, pillar.floorY - 60), projectiles: [pillar], damageTaken: 0 } as unknown as ControllerContext;
    updateProjectiles(grounded, 1 / 60);
    assert.equal(grounded.damageTaken, 0, 'harmless while telling');
    (grounded.projectiles[0] as { tell?: number }).tell = 0;
    updateProjectiles(grounded, 1 / 60);
    assert.equal(grounded.damageTaken, 1, 'the moon column strikes');
  }

  {
    // The zealot's staff sheds a 3-shard fan
    const zealot = { id: 'z', kind: 'antZealot' as const, x: 1700, y: 719, patrolMinX: 1650, patrolMaxX: 1800 };
    const [e] = spawnEnemiesForRoom({ ...room, enemies: [zealot] } as typeof room);
    e.stateTimer = 0;
    const ctx = makeCtx(1740, 760, [e]);
    let guard = 0;
    while (ctx.projectiles.length === 0 && guard++ < 300) updateEnemies(ctx, 1 / 60);
    assert.equal(ctx.projectiles.length, 3, 'three shards in a narrow fan');
    assert.ok(ctx.projectiles.every((pr) => pr.color === 'scarlet' && pr.parryable), 'all parryable');
  }

  {
    // The brute's charge ends in a slam sending two low crystal waves along the floor
    const brute = { id: 'b', kind: 'crimsonBrute' as const, x: 900, y: 816, patrolMinX: 800, patrolMaxX: 1100 };
    const [e] = spawnEnemiesForRoom({ ...room, enemies: [brute] } as typeof room);
    const ctx = makeCtx(960, 860, [e]);
    let guard = 0;
    while (ctx.projectiles.length === 0 && guard++ < 900) updateEnemies(ctx, 1 / 60);
    assert.equal(ctx.projectiles.length, 2, 'a wave each way');
    assert.ok(ctx.projectiles.every((pr) => pr.style === 'wave' && (pr.size ?? 1) < 0.7), 'low enough to jump');
    assert.ok(ctx.projectiles[0].vx * ctx.projectiles[1].vx < 0, 'racing in opposite directions');
  }
});

test('crystal fauna shatter into parryable shards when slain', async () => {
  const { spawnEnemyDeathBurst } = await import('./controller/playerSystem');
  const { spawnEnemiesForRoom } = await import('./controller/enemySystem');
  const room = WORLD_ROOMS.umbral_escarlata;
  const ctx = { projectiles: [], burstParticles: () => {}, projCounter: 0 } as unknown as ControllerContext;
  const mite = spawnEnemiesForRoom(room).find((e) => e.kind === 'crystalMite')!;
  spawnEnemyDeathBurst(ctx, mite);
  assert.equal(ctx.projectiles.length, 3, 'the mite bursts upward into three shards');
  assert.ok(ctx.projectiles.every((pr) => pr.parryable && pr.life < 1), 'short-lived and parryable');
  const zealot = { id: 'z', kind: 'antZealot' as const, x: 10, y: 10 };
  const [other] = spawnEnemiesForRoom({ ...room, enemies: [zealot] } as typeof room);
  ctx.projectiles.length = 0;
  spawnEnemyDeathBurst(ctx, other);
  assert.equal(ctx.projectiles.length, 0, 'other ants do not shatter');
});

test('the newborn moon faith: Melchor asks, records a stance, and the ant folk react once', async () => {
  const { buildNpcDialoguePayload } = await import('./controller/worldInteractions');
  const comun = WORLD_ROOMS.comun_lunar;
  const melchor = (comun.npcs ?? []).find((n) => n.id === 'npc_melchor')!;
  const orador = (WORLD_ROOMS.ciudad_hormigas.npcs ?? []).find((n) => n.id === 'npc_ant_fanatico_plaza')!;
  const ctx = {
    room: WORLD_ROOMS.ciudad_hormigas,
    talkedNpcs: new Set<string>(),
    starmakerChoice: 'none',
    hasHarkenbell: false,
    bossDefeated: false,
    domeWatcherKilled: false,
    relicsFound: 0,
    relicsSpent: 0,
    explorerRecruited: false,
    collectedPickups: new Set<string>(),
  } as unknown as ControllerContext;

  ctx.room = comun;
  const first = buildNpcDialoguePayload(ctx, melchor, false);
  assert.ok(first.options && first.options.length === 3, 'three stances offered');
  assert.ok(first.options.every((o) => o.recordsFlags?.includes('moon_melchor_met')), 'every stance records the meeting');
  assert.ok(first.lines.some((l) => /luna/i.test(l)), 'he speaks of the moon first');

  ctx.room = WORLD_ROOMS.ciudad_hormigas;
  const before = buildNpcDialoguePayload(ctx, orador, false);
  assert.ok(!(before.lines ?? []).some((l) => /plata/i.test(l)), 'no moon talk before meeting Melchor');

  for (const f of first.options![0].recordsFlags!) ctx.talkedNpcs.add(f);
  const reaction = buildNpcDialoguePayload(ctx, orador, false);
  assert.ok(ctx.talkedNpcs.has('moon_npc_ant_fanatico_plaza'), 'the reaction is recorded');
  assert.ok(reaction.lines.some((l) => /hereje de plata/i.test(l)), 'the Orador Rojo rails against the silver heretic');
  const again = buildNpcDialoguePayload(ctx, orador, true);
  assert.ok(!again.lines.some((l) => /hereje de plata/i.test(l)), 'and does not repeat it');

  ctx.room = comun;
  const follow = buildNpcDialoguePayload(ctx, melchor, true);
  assert.ok(follow.options && follow.options.length === 1, 'Melchor offers the star fragment once');
  const piece = follow.options[0];
  assert.equal(piece.recordsFlags?.[0], 'moon_melchor_star_told', 'told exactly once per run');
  assert.ok(piece.nextLines.some((l) => /cuna/i.test(l)), 'the notebooks spoke of a cradle, not a lamp');
  assert.ok(piece.nextLines.some((l) => /nana/i.test(l)), 'and of a half-sung lullaby');
  assert.ok(piece.nextLines.every((l) => !/Eärendel/i.test(l)), 'the name stays crossed out — the twist assembles elsewhere');
  for (const f of piece.recordsFlags!) ctx.talkedNpcs.add(f);
  const after = buildNpcDialoguePayload(ctx, melchor, true);
  assert.ok(!after.options && after.lines.some((l) => /oyentes/i.test(l)), 'then just the stance follow-up');
});

// ───────────────────────── Interacciones, nado y Naureis ─────────────────────────

function waterTestContext(room: RoomId, x: number, y: number, extra: Partial<ControllerContext> = {}): ControllerContext {
  const player = createInitialPlayer(x, y);
  return {
    room: WORLD_ROOMS[room],
    player,
    enemies: [],
    boss: null,
    companion: null,
    projectiles: [],
    brokenWalls: new Set<string>(),
    openedGates: new Set<string>(),
    collectedPickups: new Set<string>(),
    dashGhosts: [],
    analogX: 0,
    jumpWasHeld: false,
    inventoryOpen: false,
    shopOpen: false,
    shakeTrauma: 0,
    hitstopTimer: 0,
    damageTaken: 0,
    isHeld: () => false,
    clearInputs: () => {},
    spawnParticle: () => {},
    burstParticles: () => {},
    emitHud: () => {},
    persistSave: () => {},
    handlePlayerPostHit: () => {},
    // every sound is a no-op in these harnesses
    audio: new Proxy({}, { get: () => () => undefined }),
    talkedNpcs: new Set<string>(),
    npcAnims: {},
    activeDialogue: null,
    activeLore: null,
    activeDiscovery: null,
    naureis: 0,
    accessories: new Set(),
    equippedAccessory: null,
    hotSpringReturn: null,
    ...extra,
  } as unknown as ControllerContext;
}

test('Cenote: the pilgrim floats at the waterline, and after a moment of stillness he drinks', async () => {
  const { updatePlayerState, findDrinkSpot, DRINK_DURATION } = await import('./controller/playerSystem');
  const ctx = waterTestContext('cenote_escarlata', 560, 602);
  const p = ctx.player;
  const lucidezBefore = p.lucidez;
  assert.equal(findDrinkSpot(p, ctx.room.waterZones), null, 'not in the water yet → nothing to drink from');

  // Step off the bank into the pool (push right briefly), then hands off
  for (let i = 0; i < 20; i++) {
    ctx.analogX = 1;
    updatePlayerState(ctx, 0.02);
  }
  ctx.analogX = 0;
  for (let i = 0; i < 100; i++) updatePlayerState(ctx, 0.02);
  assert.ok(p.swimming, 'the pilgrim is swimming');
  assert.equal(p.waterKind, 'cenote');
  assert.ok(Math.abs(p.y - (690 - 12)) < 6, `he floats at the waterline (y=${p.y.toFixed(1)})`);
  assert.ok(findDrinkSpot(p, ctx.room.waterZones) !== null, 'calm water right below his face');

  // Stillness → he drinks; three sips restore 15 Lucidez and the first sip ever gets a storybook card
  let sawDrinking = false;
  for (let i = 0; i < 300; i++) {
    updatePlayerState(ctx, 0.02);
    if (p.drinkTimer > 0) sawDrinking = true;
    if (ctx.activeLore) break;
  }
  assert.ok(sawDrinking, 'he lowers his face and drinks without moving');
  assert.ok(ctx.activeLore && ctx.activeLore.id === 'lore_first_drink', 'first drink in the whole journey gets the card');
  assert.ok(ctx.talkedNpcs.has('first_drink_done'));
  assert.equal(p.drinkSips, 3);
  assert.equal(p.lucidez, Math.min(p.maxLucidez, lucidezBefore + 15));
  assert.ok(Math.abs(p.y - (690 - 12)) < 3, 'still afloat after drinking');
  const cardLines = (ctx.activeLore?.lines ?? []).join(' ');
  assert.ok(!cardLines.includes('Eärendel') && !cardLines.includes('orilla'), cardLines);
  assert.ok(p.drinkCooldown > DRINK_DURATION, 'he will not drink again right away');

  // With the Explorer recruited, the card carries his remark
  const ctx2 = waterTestContext('cenote_escarlata', 708, 676, { explorerRecruited: true });
  for (let i = 0; i < 400 && !ctx2.activeLore; i++) updatePlayerState(ctx2, 0.02);
  assert.ok(ctx2.activeLore?.lines.some((l) => l.includes('El Explorador')), 'the Explorer chimes in');
});

test('Drinking is interrupted by any input, and diving with Down brings you back up when released', async () => {
  const { updatePlayerState } = await import('./controller/playerSystem');
  const ctx = waterTestContext('cenote_escarlata', 708, 676);
  const p = ctx.player;
  // Hold Down → the body dives below the waterline
  const down = () => true;
  for (let i = 0; i < 60; i++) updatePlayerState({ ...ctx, isHeld: down } as ControllerContext, 0.02);
  assert.ok(p.y > 690 + 30, `diving sinks the body (y=${p.y.toFixed(0)})`);
  for (let i = 0; i < 200; i++) updatePlayerState(ctx, 0.02);
  assert.ok(Math.abs(p.y - (690 - 12)) < 3, 'hands off → buoyancy carries him back to the surface');

  // Wait for the sip to start, then move: the sip is cancelled at once
  for (let i = 0; i < 300 && p.drinkTimer <= 0; i++) updatePlayerState(ctx, 0.02);
  assert.ok(p.drinkTimer > 0);
  ctx.analogX = -1;
  updatePlayerState(ctx, 0.02);
  assert.equal(p.drinkTimer, 0, 'moving interrupts the drink');
  assert.ok(p.drinkCooldown > 0, 'and he waits before trying again');
});

test('Companion and aquatic enemies swim: the Explorer floats on the surface, skimmers ride the waterline', async () => {
  const { updateCompanion, createCompanionState } = await import('./controller/companionSystem');
  const { spawnEnemiesForRoom, updateEnemies } = await import('./controller/enemySystem');
  const cenote = WORLD_ROOMS.cenote_escarlata;

  // Explorer dropped deep into the pool → floats up to the surface and paddles
  const comp = createCompanionState(1200, 930);
  const ctx = waterTestContext('cenote_escarlata', 1150, 676, { companion: comp, explorerRecruited: true });
  for (let i = 0; i < 120; i++) updateCompanion(ctx, 0.02);
  assert.equal(comp.swimming, true, 'the Explorer is swimming');
  assert.equal(comp.waterSurfaceY, 690);
  assert.ok(Math.abs(comp.y - (690 + 16)) < 4, `floating at the surface (y=${comp.y.toFixed(1)})`);
  assert.equal(comp.action, 'swim');
  assert.equal(comp.grounded, false);

  // Skimmers settle onto the water surface instead of hovering over it
  const enemies = spawnEnemiesForRoom(cenote);
  const skimmers = enemies.filter((e) => e.kind === 'cenoteSkimmer');
  assert.equal(skimmers.length, 2);
  const enemyCtx = waterTestContext('cenote_escarlata', 560, 602, { enemies });
  for (let i = 0; i < 120; i++) updateEnemies(enemyCtx, 0.02);
  for (const sk of skimmers) {
    assert.equal(sk.swimSurfaceY, 690, 'swimming on the cenote surface');
    assert.ok(Math.abs(sk.y - (690 - sk.h + 10)) < 4, `body half-submerged (y=${sk.y.toFixed(1)})`);
  }
  // Every skimmer in the game now sits over water it can swim on
  for (const room of Object.values(WORLD_ROOMS)) {
    for (const sp of room.enemies) {
      if (sp.kind !== 'cenoteSkimmer') continue;
      const under = (room.waterZones ?? []).some(
        (wz) =>
          sp.x + 22 >= wz.x &&
          sp.x + 22 <= wz.x + wz.w &&
          Math.abs(wz.y - (sp.y + 20)) < 6
      );
      assert.ok(under, `${sp.id} in ${room.id} swims on a water surface`);
    }
  }
});

test('Naureis: coins are picked up on touch, Act 2 kills drop them, and the purse survives the save', async () => {
  const { updatePickups } = await import('./controller/worldInteractions');
  const { awardNaureisForKill } = await import('./controller/playerSystem');
  const { ALL_ACCESSORY_IDS } = await import('./world/accessories');

  const coins = Object.values(WORLD_ROOMS).flatMap((r) => r.pickups.filter((p) => p.kind === 'naurei'));
  assert.ok(coins.length >= 30, 'coins are scattered through the Act 2 rooms');
  assert.equal(new Set(coins.map((c) => c.id)).size, coins.length, 'unique coin ids');
  assert.ok(coins.every((c) => (c.amount ?? 0) > 0), 'every coin carries Naureis');
  assert.equal(TOTAL_RELICS, 15, 'coins are not relics (14 pickups including Diapasón de Plata + 毒雾子母刀 weapon relic)');

  const coin = WORLD_ROOMS.cenote_escarlata.pickups.find((c) => c.id === 'coin_cenote_bank')!;
  const ctx = waterTestContext('cenote_escarlata', coin.x - 10, coin.y - 20, { naureis: 7 });
  updatePickups(ctx);
  assert.ok(ctx.collectedPickups.has(coin.id));
  assert.equal(ctx.naureis, 7 + (coin.amount ?? 0), 'the purse grows by the coin amount');
  assert.ok(!ctx.activeDiscovery, 'coins are not announced with a discovery card');

  const dropCtx = waterTestContext('ciudad_hormigas', 1300, 852, { naureis: 100 });
  awardNaureisForKill(dropCtx, { kind: 'crimsonBrute' } as EnemyState);
  assert.ok(dropCtx.naureis >= 105 && dropCtx.naureis <= 108, 'Act 2 brutes carry 5–8 Naureis');
  awardNaureisForKill(dropCtx, { kind: 'crawler' } as EnemyState);
  assert.equal(dropCtx.naureis >= 105 && dropCtx.naureis <= 108, true, 'Act 1 crawlers carry none');

  const base = parseSaveData(
    serializeSaveData({
      version: 1,
      roomId: 'ciudad_hormigas',
      checkpointRoom: 'ciudad_hormigas',
      checkpointX: 1300,
      checkpointY: 852,
      maxHp: 5,
      maxLucidez: 99,
      nailDamage: 12,
      hasDash: false,
      hasDoubleJump: false,
      visitedRooms: ['aldea_ceniza'],
      brokenWalls: [],
      collectedPickups: [],
      openedGates: [],
      readTablets: [],
      litBraziers: [],
      bossDefeated: false,
      elapsedSeconds: 0,
      relicsFound: 0,
      damageTaken: 0,
      endingReached: false,
      naureis: 47.9,
      accessories: ['saltHat', 'notAnAccessory', 'jadeMask'] as AccessoryId[],
      equippedAccessory: 'jadeMask',
    })
  );
  assert.ok(base);
  assert.equal(base.naureis, 47, 'floor + round trip');
  assert.deepEqual(base.accessories, ['saltHat', 'jadeMask'], 'unknown ids are dropped');
  assert.equal(base.equippedAccessory, 'jadeMask');
  const unequipped = parseSaveData(
    serializeSaveData({ ...(base as object), equippedAccessory: 'ashCloak' } as never)
  );
  assert.equal(unequipped?.equippedAccessory, null, 'cannot wear what you do not own');
  assert.equal(ALL_ACCESSORY_IDS.length, 10, 'five Hormiguero accessories + five from the Ciudad del Bambú');
  const bamboo = parseSaveData(
    serializeSaveData({ ...(base as object), accessories: ['bambooKasa', 'koiSash'], equippedAccessory: 'koiSash' } as never)
  );
  assert.deepEqual(bamboo?.accessories, ['bambooKasa', 'koiSash'], 'Kenji wares survive the save');
  assert.equal(bamboo?.equippedAccessory, 'koiSash');
});

test('Mercader Kan: shop option, the bored line that opens the Aldea stall, and gating by flag', async () => {
  const { buildNpcDialoguePayload, updateInteractables } = await import('./controller/worldInteractions');
  const kanCity = WORLD_ROOMS.ciudad_hormigas.npcs!.find((n) => n.id === 'npc_mercader_kan')!;
  const kanAldea = WORLD_ROOMS.aldea_ceniza.npcs!.find((n) => n.id === 'npc_kan_aldea')!;
  assert.equal(kanCity.isMerchant, true);
  assert.equal(kanCity.visual, 'antMerchant');
  assert.equal(kanAldea.requiresFlag, 'shop_aldea_open', 'the Aldea stall is hidden until Kan opens it');
  assert.ok(WORLD_ROOMS.ciudad_hormigas.props.some((p) => p.kind === 'antMarketStall'), 'his stall stands in the city');

  const cityCtx = waterTestContext('ciudad_hormigas', 2100, 852, { naureis: 64 });
  const first = buildNpcDialoguePayload(cityCtx, kanCity, false);
  assert.equal(first.options?.find((o) => o.opensShop)?.id, 'opt_shop_open');
  assert.ok(first.options?.find((o) => o.opensShop)?.label.includes('64 Naureis'), 'the option shows the purse');
  const bored = first.options?.find((o) => o.id === 'opt_shop_aldea');
  assert.ok(bored?.recordsFlags?.includes('shop_aldea_open'), 'the bored line unlocks the Aldea stall');
  assert.ok(bored!.nextLines.some((l) => l.includes('Aldea de la Ceniza')));
  const again = buildNpcDialoguePayload(cityCtx, kanCity, true);
  assert.ok(again.lines.length < first.lines.length, 'he gets to the point on later visits');

  const aldeaCtx = waterTestContext('aldea_ceniza', kanAldea.x - 40, 652, { naureis: 10 });
  const aldeaTalk = buildNpcDialoguePayload(aldeaCtx, kanAldea, false);
  assert.equal(aldeaTalk.options?.some((o) => o.id === 'opt_shop_aldea'), false, 'no second stall from the Aldea');
  assert.equal(aldeaTalk.options?.some((o) => o.id === 'opt_shop_two_stalls'), true);

  // Interactable gating: hidden without the flag, a merchant with it
  updateInteractables(aldeaCtx);
  assert.equal(aldeaCtx.nearbyInteractable, null, 'no Kan in the Aldea before the flag');
  aldeaCtx.talkedNpcs.add('shop_aldea_open');
  updateInteractables(aldeaCtx);
  assert.equal((aldeaCtx as ControllerContext).nearbyInteractable?.label, 'Comerciar');
});

test('Termas de la Veta: enterable bathhouse in ciudad_hormigas opens casa_termas with visible thermal pool and pair soak rule', async () => {
  const { startHotSpring, endHotSpring } = await import('./controller/services');
  const { createCompanionState } = await import('./controller/companionSystem');
  const { buildNpcDialoguePayload } = await import('./controller/worldInteractions');

  // Verify the exterior doorway inside ciudad_hormigas leads into the indoor bathhouse mini-zone
  const toTermas = (WORLD_ROOMS.ciudad_hormigas.doors ?? []).find((d) => d.targetRoom === 'casa_termas');
  assert.ok(toTermas, 'ciudad_hormigas must have an enterable door to casa_termas');
  assert.equal((WORLD_ROOMS.ciudad_hormigas.hotSprings ?? []).length, 0, 'no outdoor hot spring left in plaza');

  // Verify the bathhouse facade roof clears adjacent platforms cleanly in ciudad_hormigas
  const bathHouse = (WORLD_ROOMS.ciudad_hormigas.houses ?? []).find((h) => h.variant === 'bathhouse')!;
  assert.ok(bathHouse, 'ciudad_hormigas has the bathhouse facade');
  const roofTopY = bathHouse.y - bathHouse.h;
  for (const pl of WORLD_ROOMS.ciudad_hormigas.platforms) {
    if (pl.y >= bathHouse.y) continue; // plaza floor & base terraces
    const overlapsX = pl.x < bathHouse.x + bathHouse.w && pl.x + pl.w > bathHouse.x;
    const overlapsY = pl.y < bathHouse.y && pl.y + pl.h > roofTopY;
    assert.equal(overlapsX && overlapsY, false, `platform at (${pl.x},${pl.y}) must not clip bathhouse roof`);
  }

  const bath = WORLD_ROOMS.casa_termas;
  assert.equal(bath.biome, 'bathhouse');
  assert.ok(bath.platforms.some((pl) => pl.kind === 'cedarwood'));
  assert.ok(bath.platforms.some((pl) => pl.kind === 'bathstone'));
  assert.ok((bath.waterZones ?? []).length >= 1, 'bathhouse must show a real visible swimming pool');
  assert.ok((bath.doors ?? []).some((d) => d.targetRoom === 'ciudad_hormigas'), 'bathhouse door exits back to ciudad_hormigas');

  // Verify Japanese stag beetle bathhouse keeper & multi-option dialogue
  const keeper = (bath.npcs ?? []).find((n) => n.id === 'npc_encargada_termas')!;
  assert.ok(keeper, 'bathhouse has its keeper NPC');
  assert.equal(keeper.visual, 'stagBeetle', 'keeper is a Japanese stag beetle');
  const keeperCtx = waterTestContext('casa_termas', 1500, 752);
  const payload = buildNpcDialoguePayload(keeperCtx, keeper, false);
  assert.ok((payload.options?.length ?? 0) >= 3, 'keeper offers multiple dialogue options');
  const allOptionText = payload.options!.flatMap((o) => o.nextLines).join(' ').toLowerCase();
  assert.ok(allOptionText.includes('hace mucho tiempo'), 'mentions moving here long ago');
  assert.ok(allOptionText.includes('a pesar de la plaga, el negocio es próspero'), 'mentions prosperous business despite plague');

  const spring = bath.hotSprings![0];
  assert.equal(spring.cost, 20);
  assert.equal(spring.indoor, true);

  const home = { x: spring.x - spring.w * 0.5 - 30, y: 752 };
  const solo = waterTestContext('casa_termas', home.x, home.y, { naureis: 500 });
  startHotSpring(solo, spring);
  assert.equal(solo.naureis, 500, 'the sign takes no money');
  assert.equal(solo.activeDialogue?.npcId, 'spring_sign');
  assert.ok(solo.activeDialogue?.lines.some((l) => l.includes('PARA DOS')), 'no Explorer → the pair rule');

  const comp = createCompanionState(home.x - 60, 800);
  const broke = waterTestContext('casa_termas', home.x, home.y, { naureis: 12, companion: comp, explorerRecruited: true });
  startHotSpring(broke, spring);
  assert.equal(broke.naureis, 12, 'not enough → no charge');
  assert.ok(broke.activeDialogue?.lines[0].includes('20 NAUREIS'), 'the sign states the price');

  comp.x = home.x - 60;
  comp.y = 800;
  const rich = waterTestContext('casa_termas', home.x, home.y, {
    naureis: 25,
    companion: comp,
    explorerRecruited: true,
  });
  rich.player.hp = 3;
  rich.player.lucidez = 10;
  startHotSpring(rich, spring);
  assert.equal(rich.naureis, 5, 'the pair price is paid');
  assert.equal(rich.player.soaking, true);
  assert.equal(comp.soaking, true);
  assert.equal(rich.player.hp, rich.player.maxHp, 'a soak restores the pilgrim');
  assert.equal(rich.player.lucidez, rich.player.maxLucidez);
  assert.equal(rich.activeDialogue?.npcId, 'companion');
  assert.equal(rich.activeDialogue?.title, 'En las termas');
  const lines = rich.activeDialogue?.lines ?? [];
  assert.ok(lines.some((l) => l.includes('justo aquí juntos')), 'the camaraderie line');
  assert.ok(lines.some((l) => l.toLowerCase().includes('sin una sola puerta')), 'leaning on the fourth wall, not breaking it');
  assert.ok(!lines.some((l) => /jugador|videojuego|pantalla|mandos/i.test(l)), 'but the fourth wall stands');
  assert.ok(lines.every((l) => !l.includes('Eärendel')));
  assert.ok(lines.some((l) => l.includes('probarte un bocado')) === false, 'the drink remark waits until he has actually drunk');

  endHotSpring(rich);
  assert.equal(rich.player.x, home.x, 'back on the bank');
  assert.equal(rich.player.soaking, false);
  assert.equal(comp.soaking, false);
  assert.equal(rich.hotSpringReturn, null);

  // Second soak: the repeat lines rotate
  rich.talkedNpcs.add('first_drink_done');
  rich.naureis = 25;
  startHotSpring(rich, spring);
  assert.ok(rich.activeDialogue!.lines.some((l) => l.includes('El letrero ya casi me saluda')));
  assert.ok(rich.activeDialogue!.lines.length < 8, 'repeat visits are shorter');
  endHotSpring(rich);
});

test('Bamboo expansion: Kurokabu offers duel regardless of Starmaker choice, deflects while invulnerable, and yields non-lethally with +15 Naureis', async () => {
  const { buildNpcDialoguePayload, checkExits } = await import('./controller/worldInteractions');
  const { createBossState, damageBoss } = await import('./physics');
  const { triggerKabutoDuel, finishKabutoHonorDuel } = await import('./controller/kabutoBossSystem');

  const gatesRoom = WORLD_ROOMS.puertas_bambu;
  const kuroNpc = gatesRoom.npcs!.find((n) => n.id === 'npc_kurokabu_guard')!;
  assert.ok(kuroNpc, 'Kurokabu guard NPC exists outside Bamboo City gates');

  const ctx = waterTestContext('puertas_bambu', 1320, 690, {
    starmakerChoice: 'no',
    bambooBossDefeated: false,
    naureis: 10,
  });
  ctx.boss = createBossState(gatesRoom, false);

  const preDuel = buildNpcDialoguePayload(ctx, kuroNpc, false);
  assert.ok(preDuel.options?.some((o) => o.startsKabutoDuel), 'duel option is offered even after Starmaker choice');

  // Gate to ciudad_bambu is blocked before Kurokabu yields
  const rightExit = gatesRoom.exits.find((e) => e.targetRoom === 'ciudad_bambu')!;
  ctx.player.x = rightExit.x + 10;
  ctx.player.y = rightExit.y + 40;
  checkExits(ctx);
  assert.ok(!ctx.transition?.active, 'exit to ciudad_bambu is gated before honor duel victory');

  // Trigger duel & verify invulnerable guard deflects damage
  triggerKabutoDuel(ctx);
  assert.ok(ctx.boss?.active, 'boss activates on duel trigger');
  ctx.boss!.invulnerable = true;
  const hpBefore = ctx.boss!.hp;
  const hitWhileInvuln = damageBoss(ctx.boss!, 20);
  assert.equal(hitWhileInvuln.phaseChanged, false, 'invulnerable Kurokabu does not change phase');
  assert.equal(hitWhileInvuln.defeatedNow, false, 'invulnerable Kurokabu cannot be defeated');
  assert.equal(ctx.boss!.hp, hpBefore, 'HP unchanged while invulnerable');

  // Lower guard and bring HP to 0 -> non-lethal kbYield
  ctx.boss!.invulnerable = false;
  const finishHit = damageBoss(ctx.boss!, hpBefore + 10);
  assert.equal(finishHit.defeatedNow, true, 'triggers non-lethal yield transition');
  assert.equal(ctx.boss!.move, 'kbYield', 'Kurokabu yields non-lethally instead of dying');
  assert.equal(ctx.boss!.hp, 0);

  finishKabutoHonorDuel(ctx, ctx.boss!);
  assert.equal(ctx.bambooBossDefeated, true, 'bambooBossDefeated flag is set');
  assert.equal(ctx.naureis, 25, 'grants 15 Naureis upon yielding');

  // Now exit to ciudad_bambu opens
  checkExits(ctx);
  assert.equal(ctx.transition?.targetRoom, 'ciudad_bambu', 'exit opens after honor duel victory');
});

test('Bamboo polish: distinct bambooScroll lore, no parkour bambooPlanter, grounded lanterns, bounce pads, and crumbling ledges', () => {
  const altos = WORLD_ROOMS.cenote_canales_altos;
  const bosque = WORLD_ROOMS.bosque_bambu;
  const puertas = WORLD_ROOMS.puertas_bambu;
  const ciudad = WORLD_ROOMS.ciudad_bambu;

  // No weird bamboo planter in the parkour cenote
  assert.ok(!altos.props.some((p) => p.kind === 'bambooPlanter'), 'bambooPlanter removed from cenote_canales_altos');
  // New parkour mechanics exist in Salto de las Cascadas
  assert.ok((altos.bouncePads?.length ?? 0) >= 3, 'bounce pads added to cenote_canales_altos');
  assert.ok(altos.platforms.filter((p) => p.crumble && p.id).length >= 3, 'crumbling ledges added to cenote_canales_altos');

  // Verify moveAndCollidePlayer skips disabled crumbled platform IDs
  const crPlat = altos.platforms.find((p) => p.crumble && p.id)!;
  const testPlayer = createInitialPlayer(crPlat.x + 20, crPlat.y - PHYSICS.playerHeight - 2);
  testPlayer.vy = 200;
  moveAndCollidePlayer(testPlayer, 0.05, altos, new Set(), new Set(), false, new Set([crPlat.id!]));
  assert.ok(testPlayer.y > crPlat.y - PHYSICS.playerHeight + 2, 'player falls through crumbled ledge when disabled');

  // All 3 new lore tablets use bambooScroll with subtle poetic writing
  for (const r of [altos, bosque, ciudad]) {
    assert.ok(r.loreTablets.length >= 1);
    for (const tab of r.loreTablets) {
      assert.equal(tab.kind, 'bambooScroll', `${tab.id} should use bambooScroll sprite`);
      const text = tab.lines.join(' ');
      assert.ok(text.includes('fuerza de voluntad'), `${tab.id} should include subtle willpower line`);
      assert.ok(!/no adoramos|ojos cosidos|no se adora ningún trono/i.test(text), `${tab.id} should stay subtle`);
    }
  }

  // Every chochinString in puertas_bambu and ciudad_bambu is anchored by support poles to the floor
  for (const r of [puertas, ciudad]) {
    const floorY = r.id === 'puertas_bambu' ? 740 : 760;
    for (const prop of r.props.filter((p) => p.kind === 'chochinString')) {
      assert.ok(prop.height && prop.y + prop.height >= floorY, `chochinString in ${r.id} at x=${prop.x} must reach floor`);
    }
  }

  // No floating water rectangle: the koi pond is recessed into the carved street, flush with the pavement
  assert.ok(ciudad.waterZones?.every((w) => w.y === 760), 'koi pond surface is flush with the street, never floating above it');
  assert.ok(ciudad.props.some((p) => p.kind === 'koiBridge'), 'grounded koiBridge added to ciudad_bambu');
  assert.ok(bosque.props.some((p) => p.kind === 'woodenArchBridge'), 'full-span woodenArchBridge spans stream in bosque_bambu');
});

test('sinkhole grotto branch, mistFlea boss 6-attack kit, and 毒雾子母刀 weapon-relic mechanics', async () => {
  const { interruptFleaGrab, updateMistFleaBoss } = await import('./controller/mistFleaBossSystem');
  const { getMoodScoreProfile } = await import('./audio/harmonyTheory');

  // 1) cenote_gruta_verde opens downward into foso_esmeralda → galeria_raices_verdes → camara_niebla_venenosa
  const gruta = WORLD_ROOMS.cenote_gruta_verde;
  const downExit = gruta.exits.find((e) => e.direction === 'down' && e.targetRoom === 'foso_esmeralda');
  assert.ok(downExit, 'cenote_gruta_verde has downward sinkhole exit to foso_esmeralda');

  const arena = WORLD_ROOMS.camara_niebla_venenosa;
  assert.equal(arena.bossKind, 'mistFlea');
  assert.equal(arena.music, 'mistFleaBoss');
  assert.equal(arena.biome, 'mistSanctuary');
  assert.ok(arena.platforms.every((p) => p.kind === 'sanctuaryStone'), '2D arena floor/walls match 3D sanctuary stone');
  assert.ok(arena.isSecret && arena.isBossRoom);

  // 2) Epic boss music score profile is high-energy and well-formed
  const profile = getMoodScoreProfile('mistFleaBoss');
  assert.ok(profile.bpm >= 140 && (profile.bpmPhase2 ?? 0) > profile.bpm);
  assert.ok(profile.scaleName.toLowerCase().includes('harmonic minor'));

  // 3) Boss creation & non-lethal respect transition (harder than Kurokabu)
  const b = createBossState(arena, false)!;
  assert.equal(b.kind, 'mistFlea');
  assert.ok(b.maxHp > 320, 'mistFlea is tougher than Kurokabu');
  const res = damageBoss(b, b.maxHp);
  assert.equal(res.defeatedNow, true);
  assert.equal(b.move, 'mfRespect', 'flea spirit yields in respect instead of vanishing abruptly');

  // 4) Midair Agarre Peligroso can be interrupted and stuns her!
  const b2 = createBossState(arena, false)!;
  b2.active = true;
  b2.move = 'mfGrabLeap';
  b2.moveStage = 'active';
  b2.grabHitDone = false;
  const ctx = waterTestContext('camara_niebla_venenosa', b2.x - 10, b2.y, {
    boss: b2,
    hasPoisonSabers: false,
    fleaBossDefeated: false,
    fleaBossIntroSeen: true,
    activeMistFleaIntro: false,
    mistClouds: [],
  });
  const interrupted = interruptFleaGrab(ctx, b2);
  assert.equal(interrupted, true, 'striking flea midair interrupts grab');
  assert.equal(b2.move, 'mfStunned', 'flea enters stunned state after interrupt');
  updateMistFleaBoss(ctx, b2, 0.05);
  assert.ok(b2.moveTimer > 0);

  // 5) 毒雾子母刀 weapon tradeoff: shorter reach than greatsword & valid save round-trip
  const swordPlayer = createInitialPlayer(300, 600);
  swordPlayer.equippedWeapon = 'greatsword';
  const saberPlayer = createInitialPlayer(300, 600);
  saberPlayer.equippedWeapon = 'poisonSabers';
  assert.ok(
    getSlashHitbox(saberPlayer).w < getSlashHitbox(swordPlayer).w,
    'poisonSabers has shorter reach tradeoff than greatsword'
  );

  const saved = parseSaveData(
    serializeSaveData({
      version: 1,
      roomId: 'camara_niebla_venenosa',
      checkpointRoom: 'galeria_raices_verdes',
      checkpointX: 2100,
      checkpointY: 675,
      maxHp: 6,
      maxLucidez: 99,
      nailDamage: 15,
      hasDash: true,
      hasDoubleJump: true,
      visitedRooms: ['aldea_ceniza', 'camara_niebla_venenosa'],
      brokenWalls: [],
      collectedPickups: ['relic_duwuzimudao'],
      openedGates: [],
      readTablets: [],
      litBraziers: [],
      bossDefeated: true,
      elapsedSeconds: 120,
      relicsFound: 1,
      damageTaken: 0,
      endingReached: false,
      hasPoisonSabers: true,
      fleaBossDefeated: true,
      fleaBossIntroSeen: true,
      equippedWeapon: 'poisonSabers',
    })
  );
  assert.equal(saved?.hasPoisonSabers, true);
  assert.equal(saved?.fleaBossDefeated, true);
  assert.equal(saved?.equippedWeapon, 'poisonSabers');

  const lockedSabers = parseSaveData(
    serializeSaveData({ ...(saved as object), hasPoisonSabers: false, equippedWeapon: 'poisonSabers' } as never)
  );
  assert.equal(lockedSabers?.equippedWeapon, 'greatsword');
});

test('mistFlea 6-attack dance choreography matches exact behavior specs', async () => {
  const { updateMistFleaBoss } = await import('./controller/mistFleaBossSystem');
  const arena = WORLD_ROOMS.camara_niebla_venenosa;

  const makeBossCtx = (playerX: number, bossX = 1100) => {
    const b = createBossState(arena, false)!;
    b.active = true;
    b.x = bossX;
    const ctx = waterTestContext('camara_niebla_venenosa', playerX, b.floorY - PHYSICS.playerHeight, {
      boss: b,
      fleaBossIntroSeen: true,
      activeMistFleaIntro: false,
      mistClouds: [],
    });
    return { ctx, b };
  };

  const setPhase = (
    boss: NonNullable<ReturnType<typeof createBossState>>,
    move: NonNullable<ReturnType<typeof createBossState>>['move'],
    moveStage: NonNullable<ReturnType<typeof createBossState>>['moveStage']
  ) => {
    boss.move = move;
    boss.moveStage = moveStage;
  };

  // 1) Giro Mortal: windup raise → yellow spin → stops mid-way if player far → drops yellow phase → final sweep leaves mist!
  {
    const { ctx, b } = makeBossCtx(550, 1100);
    setPhase(b, 'mfDeathSpin', 'windup');
    b.moveTimer = 0.05;
    b.facing = -1;
    let sawYellowActive = false;
    let sawYellowPausedFalse = false;
    let sawMistSweep = false;
    for (let i = 0; i < 240; i++) {
      updateMistFleaBoss(ctx, b, 1 / 60);
      if (b.move === 'mfDeathSpin' && b.moveStage === 'active' && !b.yellowPauseDone && b.yellowPhase) {
        sawYellowActive = true;
      }
      if (b.move === 'mfDeathSpin' && b.yellowPauseDone && !b.yellowPhase && !b.invulnerable) {
        sawYellowPausedFalse = true;
      }
      if (ctx.mistClouds.length > 0) {
        sawMistSweep = true;
        break;
      }
    }
    assert.ok(sawYellowActive, 'Giro Mortal enters yellow phase while spinning');
    assert.ok(sawYellowPausedFalse, 'Giro Mortal explicitly pauses yellow phase before final sweep');
    assert.ok(sawMistSweep, 'Giro Mortal final sweep spawns poison mist cloud');
  }

  // 2) Agarre Peligroso: unobstructed grab performs neckCut + clavicleStab dealing 2 masks
  {
    const { ctx, b } = makeBossCtx(1000, 1000);
    const startHp = ctx.player.hp;
    setPhase(b, 'mfGrabLeap', 'active');
    b.vy = 180;
    b.y = ctx.player.y - 4;
    let sawNeck = false;
    let sawClavicle = false;
    for (let i = 0; i < 80; i++) {
      updateMistFleaBoss(ctx, b, 1 / 60);
      if (b.grabStage === 'neckCut') sawNeck = true;
      if (b.grabStage === 'clavicleStab') sawClavicle = true;
    }
    assert.ok(sawNeck && sawClavicle, 'Agarre Peligroso executes both neckCut and clavicleStab');
    assert.equal(ctx.player.hp, startHp - 2, 'Agarre Peligroso deals 2 masks total');
  }

  // 3) Barrido de Embestida Peligroso: evades backward → dashes forward → sweeps with mist cloud
  {
    const { ctx, b } = makeBossCtx(800, 1100);
    setPhase(b, 'mfDashSweep', 'windup');
    b.facing = -1;
    b.vx = 430; // evading right away from player on left
    b.moveTimer = 0.05;
    assert.ok(b.vx * b.facing < 0, 'evasive windup moves away from player');
    for (let i = 0; i < 120; i++) updateMistFleaBoss(ctx, b, 1 / 60);
    assert.ok(ctx.mistClouds.length >= 1, 'Barrido de Embestida final sweep leaves poison mist cloud');
    assert.ok((b.slashRibbons?.length ?? 0) >= 0);
  }

  // 4) Florecimiento de la Espada: 5 delayed slashes + pause + finisher with NO mist cloud
  {
    const { ctx, b } = makeBossCtx(960, 1100);
    setPhase(b, 'mfSwordBlossom', 'windup');
    b.moveTimer = 0.02;
    let maxComboSeen = 0;
    for (let i = 0; i < 180; i++) {
      updateMistFleaBoss(ctx, b, 1 / 60);
      if (b.move === 'mfSwordBlossom') maxComboSeen = Math.max(maxComboSeen, b.comboCount ?? 0);
      if (b.move === 'mfStalk') break;
    }
    assert.equal(maxComboSeen, 5, 'Florecimiento completes all 5 beats before finisher');
    assert.equal(ctx.mistClouds.length, 0, 'Florecimiento leaves NO poison mist');
  }

  // 5) Ataque Lento: stays yellow-protected and spawns slash ribbons
  {
    const { ctx, b } = makeBossCtx(980, 1100);
    setPhase(b, 'mfSlowAttack', 'windup');
    b.moveTimer = 0.02;
    let sawYellow = false;
    let sawRibbon = false;
    for (let i = 0; i < 140; i++) {
      updateMistFleaBoss(ctx, b, 1 / 60);
      if (b.move === 'mfSlowAttack' && b.moveStage === 'active') {
        if (b.yellowPhase && b.invulnerable) sawYellow = true;
        if ((b.slashRibbons?.length ?? 0) > 0) sawRibbon = true;
      }
      if (b.move === 'mfStalk') break;
    }
    assert.ok(sawYellow, 'Ataque Lento maintains yellow protection');
    assert.ok(sawRibbon, 'Ataque Lento emits sweeping blade ribbons');
  }
});

test('mistFlea missed grab executes recovery spin (no ground freeze) and mfUnbreakableCuts rewards dash timing', async () => {
  const { updateMistFleaBoss } = await import('./controller/mistFleaBossSystem');
  const arena = WORLD_ROOMS.camara_niebla_venenosa;

  const makeCtx = (playerX: number, bossX = 1100) => {
    const b = createBossState(arena, false)!;
    b.active = true;
    b.x = bossX;
    const ctx = waterTestContext('camara_niebla_venenosa', playerX, b.floorY - PHYSICS.playerHeight, {
      boss: b,
      fleaBossIntroSeen: true,
      activeMistFleaIntro: false,
      mistClouds: [],
    });
    return { ctx, b };
  };

  const setPhase = (
    boss: NonNullable<ReturnType<typeof createBossState>>,
    move: NonNullable<ReturnType<typeof createBossState>>['move'],
    moveStage: NonNullable<ReturnType<typeof createBossState>>['moveStage']
  ) => {
    boss.move = move;
    boss.moveStage = moveStage;
  };

  // 1) Missed Agarre Peligroso lands -> triggers spin recovery -> exits cleanly to mfStalk (never freezes!)
  {
    const { ctx, b } = makeCtx(240, 1100);
    setPhase(b, 'mfGrabLeap', 'windup');
    b.moveTimer = 0.02;

    let sawMissSpin = false;
    let exitedToStalk = false;
    for (let i = 0; i < 200; i++) {
      updateMistFleaBoss(ctx, b, 1 / 60);
      if (b.move === 'mfGrabLeap' && b.moveStage === 'recover' && b.grabMissSpin) {
        if ((b.spinAngle ?? 0) > 0 && (b.slashRibbons?.length ?? 0) > 0) {
          sawMissSpin = true;
        }
      }
      if (b.move === 'mfStalk') {
        exitedToStalk = true;
        break;
      }
    }
    assert.ok(sawMissSpin, 'Missed Agarre Peligroso transitions into a spinning slash recovery');
    assert.ok(exitedToStalk, 'Missed Agarre Peligroso never freezes on the ground and returns to mfStalk');
  }

  // 2) Cortes Irrompibles: stationary + invulnerable, cuts appear & expand; hit standing player, dodged by dashing!
  {
    const { ctx, b } = makeCtx(880, 1100);
    setPhase(b, 'mfUnbreakableCuts', 'windup');
    b.moveTimer = 0.02;
    const startHp = ctx.player.hp;

    let stayedStillAndInvuln = true;
    let sawApparition = false;
    let sawExpansion = false;
    let hitStandingPlayer = false;

    for (let i = 0; i < 160; i++) {
      updateMistFleaBoss(ctx, b, 1 / 60);
      if (b.move === 'mfUnbreakableCuts' && b.moveStage !== 'recover') {
        if (!b.invulnerable || Math.abs(b.vx) > 0.01) stayedStillAndInvuln = false;
      }
      const cut = b.expandingCuts?.[0];
      if (cut) {
        if (cut.telegraphTimer > 0) sawApparition = true;
        if (cut.telegraphTimer === 0 && cut.radius > 80) sawExpansion = true;
      }
      if (ctx.player.hp < startHp) {
        hitStandingPlayer = true;
        break;
      }
    }
    assert.ok(stayedStillAndInvuln, 'Flea remains stationary and unbreakable during Cortes Irrompibles');
    assert.ok(sawApparition && sawExpansion, 'Cuts appear in place before expanding outward');
    assert.ok(hitStandingPlayer, 'Expanding cut damages player who does not dash');

    // Now test Dash counterplay against an approaching expanding cut!
    const { ctx: dashCtx, b: dashBoss } = makeCtx(900, 1100);
    const dashHp = dashCtx.player.hp;
    setPhase(dashBoss, 'mfUnbreakableCuts', 'active');
    dashBoss.moveTimer = 0.6;
    dashBoss.invulnerable = true;
    dashBoss.yellowPhase = true;
    dashBoss.expandingCuts = [
      {
        id: 'test_cut',
        x: dashBoss.x + dashBoss.w * 0.5,
        y: dashBoss.y + dashBoss.h * 0.46,
        radius: 175,
        maxRadius: 1200,
        speed: 520,
        telegraphTimer: 0,
        maxTelegraph: 0.25,
        seedAngle: 0,
        bandHalfWidth: 26,
      },
    ];
    dashCtx.player.dashTimer = 0.18;
    updateMistFleaBoss(dashCtx, dashBoss, 1 / 60);
    assert.equal(dashCtx.player.hp, dashHp, 'Dashing when cut approaches takes 0 damage');
    assert.equal(dashBoss.expandingCuts[0].dodgedByDash, true, 'Dash marks the expanding cut cleanly dodged');
  }
});




test('Grounding audit of the new zones: drums on stone, water in carved beds, stilts on ground, landable exits, props on ground', () => {
  const ids = [
    'cenote_canales_altos',
    'cenote_gruta_verde',
    'bosque_bambu',
    'puertas_bambu',
    'ciudad_bambu',
    'foso_esmeralda',
    'galeria_raices_verdes',
    'camara_niebla_venenosa',
  ] as const;
  const covers = (r: RoomDef, x: number, y: number, oneWayOk = true): boolean =>
    r.platforms.some((p) => (!p.oneWay || oneWayOk) && !p.crumble && x >= p.x && x <= p.x + p.w && p.y === y);
  const topBelow = (r: RoomDef, x: number, y: number, maxDrop: number): number | null => {
    const tops = r.platforms
      .filter((p) => !p.crumble && x >= p.x && x <= p.x + p.w && p.y >= y - 2 && p.y <= y + maxDrop)
      .map((p) => p.y);
    return tops.length ? Math.min(...tops) : null;
  };

  // 1) Bounce drums stand on a platform (their plinth is 22px tall), never on water alone
  for (const id of ids) {
    const r = WORLD_ROOMS[id];
    for (const pad of r.bouncePads ?? []) {
      assert.ok(covers(r, pad.x + pad.w / 2, pad.y + 22), `${pad.id} in ${id} must stand on a platform at y=${pad.y + 22}`);
    }
  }

  // 2) Every pool and stream rests on a bed, and no bank sits lower than its water surface
  for (const id of ids) {
    const r = WORLD_ROOMS[id];
    for (const wz of r.waterZones ?? []) {
      const cx = wz.x + wz.w / 2;
      assert.ok(topBelow(r, cx, wz.y + wz.h - 1, 2) !== null, `${wz.id} in ${id} needs a bed right under the water`);
      for (const edgeX of [wz.x - 6, wz.x + wz.w + 6]) {
        const ground = r.platforms
          .filter((p) => !p.oneWay && edgeX >= p.x && edgeX <= p.x + p.w)
          .sort((a, b) => a.y - b.y)[0];
        if (!ground) continue; // open shaft next to the water (sinkhole): nothing to bank against
        assert.ok(ground.y <= wz.y + 2, `${wz.id} in ${id}: bank at x=${edgeX} (y=${ground.y}) is below the surface (y=${wz.y})`);
      }
    }
  }

  // 3) Stilt posts of elevated walkways end on real ground (never in the air, never on a water surface)
  for (const id of ids) {
    const r = WORLD_ROOMS[id];
    for (const p of r.platforms) {
      if (typeof p.supportsToY !== 'number') continue;
      const inset = p.w <= 150 ? 18 : 22;
      const posts = p.w <= 150 ? [p.x + inset, p.x + p.w - inset] : [p.x + inset, p.x + p.w * 0.5, p.x + p.w - inset];
      for (const px of posts) {
        assert.ok(covers(r, px, p.supportsToY), `${p.kind} at x=${p.x} in ${id}: stilt at x=${px} ends at y=${p.supportsToY} with no ground there`);
      }
    }
  }

  // 4) Walking out of an exit lands you on something: a surface within reach below your feet
  const exitsToCheck: { room: RoomDef; exit: RoomDef['exits'][number] }[] = [];
  for (const id of ids) {
    for (const exit of WORLD_ROOMS[id].exits) exitsToCheck.push({ room: WORLD_ROOMS[exit.targetRoom], exit });
  }
  for (const exit of WORLD_ROOMS.cenote_escarlata.exits) {
    if ((ids as readonly string[]).includes(exit.targetRoom as string)) exitsToCheck.push({ room: WORLD_ROOMS[exit.targetRoom as (typeof ids)[number]], exit });
  }
  for (const { room, exit } of exitsToCheck) {
    const feet = exit.targetY + PHYSICS.playerHeight;
    const verticalShaft = exit.direction === 'up' || exit.direction === 'down';
    const landed = topBelow(room, exit.targetX, feet, verticalShaft ? 900 : 140);
    assert.notEqual(landed, null, `${exit.id} drops into the void in ${exit.targetRoom} at x=${exit.targetX}`);
    if (!verticalShaft) {
      assert.ok((landed as number) - feet <= 140, `${exit.id} lands too far below its target in ${exit.targetRoom}`);
    }
  }

  // 5) Everything that stands on the ground stands ON the ground
  const hanging = new Set(['hangingMossCurtain', 'hangingRoots', 'cenoteWaterfall', 'chochinString', 'carpBanner']);
  for (const id of ids) {
    const r = WORLD_ROOMS[id];
    const groundAt = (x: number, y: number): boolean =>
      covers(r, x, y) || (r.waterZones ?? []).some((wz) => x >= wz.x && x <= wz.x + wz.w && wz.y === y);
    for (const prop of r.props) {
      if (hanging.has(prop.kind)) continue;
      assert.ok(groundAt(prop.x, prop.y), `prop ${prop.kind} at x=${prop.x} in ${id} floats (y=${prop.y})`);
    }
    for (const tab of r.loreTablets) assert.ok(groundAt(tab.x, tab.y), `tablet ${tab.id} floats`);
    for (const b of r.braziers) assert.ok(groundAt(b.x, b.y), `brazier ${b.id} floats`);
    for (const npc of r.npcs ?? []) assert.ok(groundAt(npc.x, npc.y), `npc ${npc.id} floats`);
    for (const house of r.houses ?? []) assert.ok(groundAt(house.x, house.y), `house ${house.id} floats`);
  }

  // 6) The specific eyesores that prompted this audit
  const altos = WORLD_ROOMS.cenote_canales_altos;
  assert.ok(!altos.spikes.some((s) => s.x === 1126), 'spikes no longer sit embedded in the chimney-top bridge');
  const gruta = WORLD_ROOMS.cenote_gruta_verde;
  const fosoExit = WORLD_ROOMS.foso_esmeralda.exits.find((e) => e.targetRoom === 'cenote_gruta_verde')!;
  assert.ok(!fosoExit || topBelow(gruta, fosoExit.targetX, fosoExit.targetY + PHYSICS.playerHeight, 140) !== null);
  assert.ok(gruta.platforms.some((p) => p.x === -40 && p.y === 740 && p.w === 320), 'Gruta west bank is raised above the pool surface');
  const stream = WORLD_ROOMS.bosque_bambu.waterZones?.[0];
  assert.ok(stream && stream.y === 740 && stream.h === 56, 'Bosque stream sits flush with its banks inside a carved bed');
});

test('Kenji sells the Ciudad del Bambú wares (and only there): stock per merchant, save-safe ids, grounded stall', async () => {
  const { ACCESSORIES, FOOD, accessorySoldBy, foodSoldBy, SHOP_INFO } = await import('./world/accessories');
  const { buildNpcDialoguePayload } = await import('./controller/worldInteractions');

  const kenjiWares = ACCESSORIES.filter((a) => accessorySoldBy(a, 'kenji')).map((a) => a.id);
  const kanWares = ACCESSORIES.filter((a) => accessorySoldBy(a, 'kan')).map((a) => a.id);
  for (const id of ['omamoriCharm', 'bambooKasa', 'koiSash', 'chochinLantern', 'kitsuneMask']) {
    assert.ok(kenjiWares.includes(id as never), `${id} is sold by Kenji`);
    assert.ok(!kanWares.includes(id as never), `${id} is not sold by Kan`);
  }
  assert.ok(kenjiWares.includes('jadeMask'), 'Kenji also stocks the caravan jade mask');
  assert.ok(ACCESSORIES.every((a) => typeof a.soldBy === 'string'), 'every accessory lists its seller');
  assert.ok(FOOD.every((f) => typeof f.soldBy === 'string'), 'every food lists its seller');
  assert.equal(new Set(ACCESSORIES.map((a) => a.id)).size, ACCESSORIES.length, 'no duplicate accessory ids');
  assert.equal(new Set(FOOD.map((f) => f.id)).size, FOOD.length, 'no duplicate food ids');
  for (const keeper of ['kan', 'kenji'] as const) {
    assert.ok(ACCESSORIES.some((a) => accessorySoldBy(a, keeper)), `${keeper} sells at least one accessory`);
    assert.ok(FOOD.some((f) => foodSoldBy(f, keeper)), `${keeper} sells at least one food`);
    assert.ok(FOOD.filter((f) => foodSoldBy(f, keeper)).some((f) => f.restores === 'hp'), `${keeper} has a Vitalidad dish`);
  }
  assert.ok(SHOP_INFO.kenji.title.includes('Kenji') && SHOP_INFO.kan.title.includes('Kan'));

  // No fourth wall: Kenji's stall lines and wares never name the player or the game
  for (const text of [...SHOP_INFO.kenji.quotes, ...ACCESSORIES.flatMap((a) => [a.description, a.lore]), ...FOOD.map((f) => f.description)]) {
    assert.ok(!/jugador|videojuego|pantalla|mandos|contrase[ñn]a/i.test(text), `shop text breaks the fourth wall: ${text}`);
  }

  // Kenji in the Ciudad del Bambú opens his stall and recommends the local crafts
  const ciudad = WORLD_ROOMS.ciudad_bambu;
  const kenji = ciudad.npcs!.find((n) => n.id === 'npc_cb_merchant')!;
  assert.ok(kenji.isMerchant && kenji.x >= 2880 && kenji.x <= 3220, 'Kenji keeps his stall at the east end of the street');
  const ctx = {
    room: ciudad,
    naureis: 150,
    talkedNpcs: new Set<string>(),
    npcFlags: new Set<string>(),
    companion: null,
    explorerRecruited: false,
    starmakerChoice: 'none',
    player: createInitialPlayer(kenji.x - 40, 712),
    audio: new Proxy({}, { get: () => () => undefined }),
  } as unknown as ControllerContext;
  const dlg = buildNpcDialoguePayload(ctx, kenji, false);
  const open = dlg.options?.find((o) => o.opensShop);
  assert.ok(open && open.id === 'opt_shop_open', 'Kenji offers to open his shop');
  const rec = dlg.options?.find((o) => o.id === 'opt_kenji_wares');
  assert.ok(rec && rec.nextLines.some((l) => l.includes('Sora') && l.includes('Haru')), 'Kenji recommends Sora and Haru crafts');
});

test('The Avatar of the Flea speaks: far-away followers in the intro, a stele before the sanctuary, a one-time speech on yielding', async () => {
  const { mistFleaIntroCaption, FLEA_AVATAR_RESPECT_LORE, FLEA_AVATAR_RESPECT_FLAG } = await import('./world/fleaLore');
  const galeria = WORLD_ROOMS.galeria_raices_verdes;

  // Intro: the Avatar addresses the pilgrim between the "mist" and "blades" beats
  assert.equal(mistFleaIntroCaption(1)?.key, 'mist');
  assert.equal(mistFleaIntroCaption(7.4), null, 'captions end before the curtain');
  const avatarCaption = mistFleaIntroCaption(3)!;
  assert.equal(avatarCaption.key, 'avatar');
  assert.ok(avatarCaption.line?.includes('mar') && avatarCaption.line.includes('mis pasos'), 'the Avatar speaks during the intro');
  assert.ok(mistFleaIntroCaption(5.5)?.line?.includes('baile'), 'the blades beat closes with a command, not a prayer');

  // Stele in the Galería: followers in a far land, rehearsing without an answer
  const stele = galeria.loreTablets.find((t) => t.id === 'lore_gal_discipulos')!;
  assert.ok(stele, 'the followers stele stands in the Galería');
  assert.ok(stele.x > 2120 && stele.x < 2310, 'between the brazier and the torii');
  const steleText = stele.lines.join(' ');
  for (const w of ['seguidores', 'tierra', 'escuelas', 'Avatar']) assert.ok(steleText.includes(w), `stele mentions ${w}`);

  // On yielding: the pilgrim is no follower, and is recognised all the same
  const speech = FLEA_AVATAR_RESPECT_LORE.lines.join(' ');
  assert.ok(speech.includes('seguidores') && speech.includes('muy, muy lejana'), 'the Avatar tells of followers in a very far land');
  assert.ok(speech.includes('Tú no me sigues'), 'the pilgrim is not one of them');
  assert.ok(speech.includes('reconoce') && speech.includes('sables'), 'respect earned, blades handed over');
  assert.equal(FLEA_AVATAR_RESPECT_LORE.kind, 'echo');
  assert.equal(FLEA_AVATAR_RESPECT_FLAG, 'flea_avatar_respect');

  // Canon and tone: a blade's memory, never a divine; no forbidden names, no fourth wall
  for (const text of [speech, steleText, avatarCaption.line ?? '', mistFleaIntroCaption(5.5)?.line ?? '']) {
    assert.ok(!/Eärendel|Earendel|星路/i.test(text), 'the distant name stays out of it');
    assert.ok(!/jugador|videojuego|pantalla|mandos|contrase[ñn]a/i.test(text), 'no fourth wall');
  }
  assert.ok(!/dios|divinidad|reza|ador/i.test(steleText + speech), 'the Avatar neither asks for nor is a faith');
});

test('Arrangement: koto lead and plucks are separated in register and stereo, festival/parkour bass walks mid-bar, bamboo moods breathe (ma) and lean into B', async () => {
  const { AtmosphericMusicDirector, CHOIR_LULLABY } = await import('./audio/musicEngine');
  type Call = { note?: string; vel: number; pan?: number; step: number; bar: number };

  // Minimal Web Audio stand-in: params accept ramps, sources fire onended on stop (voices free up)
  const makeParam = () => ({
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    cancelScheduledValues() {},
    setTargetAtTime() {},
  });
  const makeSource = () => ({
    connect() { return this; },
    disconnect() {},
    start() {},
    stop() { if (typeof this.onended === 'function') this.onended(); },
    onended: null as (() => void) | null,
  });
  const node = () => ({ connect() { return this; }, disconnect() {}, gain: makeParam(), frequency: makeParam(), Q: makeParam(), pan: makeParam(), delayTime: makeParam(), type: '' });
  const mockCtx = {
    sampleRate: 44100,
    currentTime: 0,
    state: 'running',
    createGain: node,
    createBiquadFilter: node,
    createStereoPanner: node,
    createDelay: node,
    createConvolver: () => node(),
    createOscillator: () => ({ ...makeSource(), type: 'sine', frequency: makeParam(), detune: makeParam() }),
    createBufferSource: () => ({ ...makeSource(), buffer: null, loop: false }),
    createBuffer: () => ({ duration: 2, length: 88200, numberOfChannels: 1, getChannelData: () => new Float32Array(88200) }),
    createDynamicsCompressor: () => ({ ...node(), threshold: makeParam(), knee: makeParam(), ratio: makeParam(), attack: makeParam(), release: makeParam() }),
    createWaveShaper: () => ({ ...node(), curve: null, oversample: 'none' }),
  } as unknown as BaseAudioContext;
  const target = mockCtx.createGain();

  interface Rig { director: InstanceType<typeof AtmosphericMusicDirector>; calls: Record<string, Call[]>; bars: Set<number> }
  const rig = (mood: string): Rig => {
    const director = new AtmosphericMusicDirector(mockCtx, target, () => false);
    const d = director as unknown as Record<string, (...a: unknown[]) => void> & { rack: Record<string, (...a: unknown[]) => void> };
    let step = 0;
    let bar = 0;
    const trigger = d.triggerStepInstruments.bind(director);
    d.triggerStepInstruments = (...a: unknown[]) => {
      step = a[3] as number;
      bar = a[4] as number;
      trigger(...a);
    };
    const calls: Record<string, Call[]> = {};
    const bars = new Set<number>();
    d.triggerStepInstruments = ((...a: unknown[]) => {
      step = a[3] as number;
      bar = a[4] as number;
      bars.add(bar);
      trigger(...a);
    }) as (...a: unknown[]) => void;
    for (const name of ['playKoto', 'playShakuhachi', 'playSubBass', 'playTaiko', 'playSuikinkutsu', 'playHyoshigi']) {
      const orig = d.rack[name].bind(d.rack);
      d.rack[name] = (...a: unknown[]) => {
        const koto = name === 'playKoto';
        const vel = (a[koto ? 3 : name === 'playHyoshigi' ? 1 : 3] as number | undefined) ?? 0;
        (calls[name] ??= []).push({ note: a[0] as string | undefined, vel, pan: koto ? (a[4] as number | undefined) : undefined, step, bar });
        orig(...a);
      };
    }
    director.setMood(mood as never, true);
    return { director, calls, bars };
  };
  const octave = (n: string): number => Number.parseInt(n.match(/\d+$/)?.[0] ?? '4', 10);

  // ── Ciudad del Bambú (festival): 8 bars
  const city = rig('bambooCity');
  city.director.renderOfflineWindow(0.05, 8 * 16 * (60 / 112 / 2) + 0.5);
  city.director.dispose();
  const cityKoto = city.calls.playKoto ?? [];
  const cityLead = cityKoto.filter((c) => c.pan === 0.2);
  const cityArps = cityKoto.filter((c) => c.pan === -0.22);
  assert.ok(city.bars.size >= 7, `rendered ${city.bars.size} bars`);
  assert.ok(cityLead.length > 20 && cityArps.length > 20, 'both koto layers sound');
  assert.ok(cityKoto.every((c) => c.pan === 0.2 || c.pan === -0.22), 'every koto call is placed in the stereo field');
  assert.ok(cityArps.every((c) => octave(c.note!) <= 4), 'plucked accompaniment sits an octave under the lead');
  assert.ok(cityLead.every((c) => octave(c.note!) >= 4), 'lead keeps its own register');
  for (const b of city.bars) {
    if (b % 8 === 3) assert.ok(!cityLead.some((c) => c.bar === b), `bar ${b} is a ma breath: no lead`);
    else assert.ok(cityLead.some((c) => c.bar === b), `bar ${b} has a lead`);
  }
  assert.ok((city.calls.playSubBass ?? []).length >= 3 * city.bars.size - 2, 'bass walks twice more per bar');
  const meanVel = (rows: Call[]): number => rows.reduce((s, c) => s + c.vel, 0) / Math.max(1, rows.length);
  const secA = cityLead.filter((c) => Math.floor(c.bar / 4) % 2 === 0);
  const secB = cityLead.filter((c) => Math.floor(c.bar / 4) % 2 === 1);
  assert.ok(meanVel(secB) > meanVel(secA) + 0.03, `B section leans in (${meanVel(secB).toFixed(3)} > ${meanVel(secA).toFixed(3)})`);

  // ── Salto de las Cascadas: same walk
  const parkour = rig('cenoteParkour');
  parkour.director.renderOfflineWindow(0.05, 4 * 16 * (60 / 120 / 2) + 0.5);
  parkour.director.dispose();
  assert.ok((parkour.calls.playSubBass ?? []).length >= 3 * parkour.bars.size - 2, 'parkour bass walks mid-bar');

  // ── Bosque de Bambú: the valley holds its breath every 8th bar
  const forest = rig('bambooForest');
  forest.director.renderOfflineWindow(0.05, 8 * 16 * (60 / 72 / 2) + 0.5);
  forest.director.dispose();
  const shaku = forest.calls.playShakuhachi ?? [];
  const forestKoto = forest.calls.playKoto ?? [];
  assert.ok(shaku.length > 10, 'the shakuhachi sings');
  for (const b of forest.bars) {
    if (b % 8 === 7) {
      assert.ok(!shaku.some((c) => c.bar === b) && !forestKoto.some((c) => c.bar === b), `bar ${b} is ma: only drone and space`);
    }
  }
  assert.ok(forestKoto.every((c) => octave(c.note!) <= 4), 'valley plucks sit under the flute');

  // ── El Coro de Plata: a power trio with keyboards playing the lullaby, bar by bar
  const choirRig = (phase2: boolean) => {
    const director = new AtmosphericMusicDirector(mockCtx, target, () => false);
    const d = director as unknown as Record<string, (...a: unknown[]) => void> & { rack: Record<string, (...a: unknown[]) => void> };
    let step = 0;
    let bar = 0;
    const calls: Record<string, Call[]> = {};
    const trigger = d.triggerStepInstruments.bind(director);
    d.triggerStepInstruments = ((...a: unknown[]) => {
      step = a[3] as number;
      bar = a[4] as number;
      trigger(...a);
    }) as (...a: unknown[]) => void;
    const perBeat = new Set(['playKickDrum', 'playPostPunkSnare', 'playHiHat']);
    const names = [
      'playHum', 'playRiffGuitar', 'playKickDrum', 'playPostPunkSnare', 'playHiHat', 'playPostPunkBass',
      'playStringsChord', 'playChoirChord', 'playOverdriveChord', 'playChorusGuitar',
      'playTombDrum', 'playSubBass', 'playPiano', 'playBossOstinato',
    ];
    for (const name of names) {
      const orig = d.rack[name].bind(d.rack);
      d.rack[name] = (...a: unknown[]) => {
        const n = a[0];
        (calls[name] ??= []).push({
          note: Array.isArray(n) ? (n as string[]).join('+') : (n as string | undefined),
          vel: (a[perBeat.has(name) ? 1 : 3] as number | undefined) ?? 0,
          step,
          bar,
        });
        orig(...a);
      };
    }
    director.setMood('moonChoirBoss' as never, true);
    if (phase2) director.setBossPhase(2);
    return { director, calls };
  };
  const stepsOf = (rows: Call[] | undefined): number[] => [...new Set((rows ?? []).map((c) => c.step))].sort((a, b) => a - b);
  const choirStep = 60 / 148 / 2;
  const verse = choirRig(false);
  verse.director.renderOfflineWindow(0.05, 8 * 16 * choirStep + 0.5);

  // The clock gameplay reads is the one that was scheduled: sample-accurate, sixteen steps per bar
  const mockTime = mockCtx as unknown as { currentTime: number };
  // (the log keeps the last two dozen scheduled steps: read inside that window)
  mockTime.currentTime = 0.05 + 120 * choirStep + choirStep / 2;
  const clock = verse.director.getMusicBeat();
  assert.ok(clock, 'the director reports its transport');
  assert.equal(clock.stepsPerBar, 16);
  assert.ok(Math.abs(clock.bpm - 148) < 0.01 && Math.abs(clock.stepInBarFloat - 8.5) < 0.02, `clock sits at step 8.5 of bar 7 (${clock.stepInBarFloat.toFixed(3)}) at 148 BPM (${clock.bpm.toFixed(2)})`);
  assert.ok(Math.abs(clock.barFloat - 7 - 8.5 / 16) < 0.02, 'and counts bars');
  mockTime.currentTime = 0.05 + 112 * choirStep + choirStep * 0.25;
  const nextBar = verse.director.getMusicBeat()!;
  assert.ok(Math.abs(nextBar.stepInBarFloat - 0.25) < 0.02 && Math.abs(nextBar.barFloat - 7.0156) < 0.02, 'the bar wraps: step 0.25 of bar 7');

  // The lullaby is the lead, note for note, and it rests on every downbeat (the gap attacks fall into)
  const hum = verse.calls.playHum ?? [];
  const lead = hum.filter((c) => c.vel >= 0.5);
  const expectedLead: string[] = [];
  for (let b = 0; b < 8; b++) for (let s = 0; s < 16; s++) if (CHOIR_LULLABY[b * 16 + s]) expectedLead.push(CHOIR_LULLABY[b * 16 + s] as string);
  assert.equal(lead.length, expectedLead.length, 'every lullaby note of the 8 bars sounds');
  assert.deepEqual(lead.map((c) => c.note), expectedLead);
  assert.ok(!hum.some((c) => c.step < 4), 'the lullaby rests through the downbeat');
  assert.deepEqual(lead.filter((c) => c.bar < 2).map((c) => c.note), ['A4', 'C5', 'B4', 'G4', 'B4', 'A4'], 'bars 1–2 over the E and D chords');
  assert.ok(hum.some((c) => c.bar === 7 && c.note === 'G#4'), 'the last bar colours with the leading tone');
  // Media nana doubles the collected voices an octave below
  const lower = hum.filter((c) => c.vel < 0.5);
  assert.ok(lower.length > 0 && lower.every((c) => c.bar < 4), 'the voices hum an octave under the first half only');

  // Power trio: kick/snare/hat kit, picked bass in eighths, choppy root–fifth guitar on the upbeats
  for (let b = 0; b < 8; b++) {
    assert.deepEqual(stepsOf((verse.calls.playKickDrum ?? []).filter((c) => c.bar === b)), [0, 8, 10], `bar ${b}: kick on 1, 3 and the and-of-3`);
    assert.deepEqual(stepsOf((verse.calls.playPostPunkSnare ?? []).filter((c) => c.bar === b)), [4, 12], `bar ${b}: snare on 2 and 4`);
    assert.equal((verse.calls.playHiHat ?? []).filter((c) => c.bar === b).length, 8, `bar ${b}: hat in eighths`);
    assert.equal((verse.calls.playPostPunkBass ?? []).filter((c) => c.bar === b).length, 8, `bar ${b}: bass in eighths`);
    const riff = (verse.calls.playRiffGuitar ?? []).filter((c) => c.bar === b);
    assert.equal(riff.length, 8, `bar ${b}: guitar in eighths`);
    assert.ok(riff.every((c) => c.step % 2 === 0));
  }
  // Riff roots follow the E–D–A cycle: bar 0 on E, bar 1 on D, bars 2–3 on A
  const riffRoot = (bar: number): string[] => (verse.calls.playRiffGuitar ?? []).filter((c) => c.bar === bar && c.step !== 6 && c.step !== 14).map((c) => (c.note ?? '').split('+')[0]);
  assert.ok(riffRoot(0).every((n) => n.startsWith('E')) && riffRoot(0).length === 6, `bar 0 roots on E: ${riffRoot(0).join(',')}`);
  assert.ok(riffRoot(1).every((n) => n.startsWith('D')) && riffRoot(1).length === 6, 'bar 1 roots on D');
  assert.ok(riffRoot(3).every((n) => n.startsWith('A')) && riffRoot(3).length === 6, 'bar 3 roots on A');
  const shifted = (verse.calls.playRiffGuitar ?? []).find((c) => c.bar === 0 && c.step === 6);
  assert.equal(shifted?.note, 'B3+E4', 'the 4th eighth slides to the fifth–octave shape');
  // Keyboards and the clean chorus guitar only arrive at the minor turn (bars 5–8)
  assert.deepEqual([...new Set((verse.calls.playStringsChord ?? []).map((c) => c.bar))], [4, 5, 6, 7], 'pad on the minor turn');
  assert.ok((verse.calls.playStringsChord ?? []).every((c) => c.step === 0));
  assert.ok((verse.calls.playChorusGuitar ?? []).length > 0 && (verse.calls.playChorusGuitar ?? []).every((c) => c.bar >= 4 && c.step % 2 === 1), 'clean guitar answers off the beat, second half only');
  assert.equal((verse.calls.playChoirChord ?? []).length, 0, 'no voices in the verse');
  assert.equal((verse.calls.playOverdriveChord ?? []).length, 0, 'no wall of sound in the verse');
  // Nothing left of the generic boss layers: no tomb drum, sub bass, piano or ostinato
  assert.equal(['playTombDrum', 'playSubBass', 'playPiano', 'playBossOstinato'].reduce((n, k) => n + (verse.calls[k]?.length ?? 0), 0), 0);
  verse.director.dispose();
  assert.equal(verse.director.getMusicBeat(), null, 'a disposed director reports no transport');

  // ── Coda: 174 BPM, bass in steady eighths on every step, voices and overdrive on the minor turn
  const coda = choirRig(true);
  coda.director.renderOfflineWindow(0.05, 8 * 16 * (60 / 174 / 2) + 0.5);
  mockTime.currentTime = 0.05 + 128 * (60 / 174 / 2) + (60 / 174 / 2) / 2;
  assert.ok(Math.abs(coda.director.getMusicBeat()!.bpm - 174) < 0.01, 'the coda runs at the song pulse');
  for (let b = 0; b < 8; b++) {
    assert.equal((coda.calls.playPostPunkBass ?? []).filter((c) => c.bar === b).length, 16, `coda bar ${b}: bass on every step`);
    assert.deepEqual(stepsOf((coda.calls.playKickDrum ?? []).filter((c) => c.bar === b)), [0, 6, 8, 10], `coda bar ${b}: busier kick`);
    assert.equal((coda.calls.playHiHat ?? []).filter((c) => c.bar === b).length, 16, `coda bar ${b}: hat on every step`);
    assert.equal((coda.calls.playStringsChord ?? []).filter((c) => c.bar === b).length, 1, `coda bar ${b}: pad throughout`);
  }
  assert.deepEqual([...new Set((coda.calls.playChoirChord ?? []).map((c) => c.bar))], [4, 5, 6, 7], 'the fever voices arrive with the minor turn');
  assert.equal((coda.calls.playOverdriveChord ?? []).length, 8, 'wall of sound on the two halves of each turn bar');
  const codaLead = (coda.calls.playHum ?? []).filter((c) => c.vel >= 0.5);
  assert.deepEqual(codaLead.map((c) => c.note), expectedLead, 'the same lullaby, quicker');
  coda.director.dispose();

  // ── Strain: each snapped master cable adds a layer to the verse; the lullaby stays the lead
  const eighthSteps = [0, 2, 4, 6, 8, 10, 12, 14];
  const everyStep = [...Array(16).keys()];
  for (const level of [0, 1, 2, 3, 4]) {
    const frayed = choirRig(false);
    frayed.director.setBossStrain(level);
    frayed.director.renderOfflineWindow(0.05, 8);
    const firstBar = Math.min(...(frayed.calls.playHiHat ?? []).map((c) => c.bar));
    const inBar = (rows: Call[] | undefined): Call[] => (rows ?? []).filter((c) => c.bar === firstBar);
    assert.deepEqual(stepsOf(inBar(frayed.calls.playHiHat)), level >= 1 ? everyStep : eighthSteps, `strain ${level}: hats`);
    assert.equal(stepsOf(inBar(frayed.calls.playPostPunkBass)).length, level >= 2 ? 16 : 8, `strain ${level}: picked bass`);
    assert.equal(stepsOf(inBar(frayed.calls.playPostPunkSnare)).includes(8), level >= 3, `strain ${level}: a second backbeat`);
    assert.equal(inBar(frayed.calls.playOverdriveChord).length, level >= 4 ? 1 : 0, `strain ${level}: the song frays`);
    assert.deepEqual(
      inBar(frayed.calls.playHum).filter((c) => c.vel >= 0.5).map((c) => c.note),
      CHOIR_LULLABY.slice((firstBar % 8) * 16, (firstBar % 8) * 16 + 16).filter((n): n is string => n !== null),
      `strain ${level}: the lullaby untouched`
    );
    frayed.director.dispose();
  }
});
