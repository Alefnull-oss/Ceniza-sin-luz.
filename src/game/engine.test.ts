import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_ROOMS, TOTAL_RELICS, TOTAL_TABLETS } from './world';
import type { RoomId } from './types';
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

test('world graph has 13 interconnected rooms all reachable from aldea_ceniza', () => {
  const roomIds = Object.keys(WORLD_ROOMS) as RoomId[];
  assert.equal(roomIds.length, 13);

  const visited = new Set<RoomId>(['aldea_ceniza']);
  const queue: RoomId[] = ['aldea_ceniza'];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const exit of WORLD_ROOMS[cur].exits) {
      assert.ok(WORLD_ROOMS[exit.targetRoom], `Exit ${exit.id} points to missing room ${exit.targetRoom}`);
      if (!visited.has(exit.targetRoom)) {
        visited.add(exit.targetRoom);
        queue.push(exit.targetRoom);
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
  const moods = ['title', 'town', 'desert', 'depths', 'sanctuary', 'observatory', 'fungal', 'boss', 'victory'] as const;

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

  const makeParam = (initial = 0) => {
    let lastVal = initial;
    let lastTime = 0;
    return {
      value: initial,
      setValueAtTime(v: number, t: number) {
        assert.ok(Number.isFinite(v) && Number.isFinite(t) && t >= 0);
        lastVal = v;
        lastTime = t;
      },
      linearRampToValueAtTime(v: number, t: number) {
        assert.ok(Number.isFinite(v) && Number.isFinite(t) && t >= lastTime);
        lastVal = v;
        lastTime = t;
      },
      exponentialRampToValueAtTime(v: number, t: number) {
        assert.ok(v > 0 && lastVal > 0, `Invalid exp ramp ${lastVal} -> ${v}`);
        assert.ok(Number.isFinite(v) && Number.isFinite(t) && t >= lastTime);
        lastVal = v;
        lastTime = t;
      },
      setTargetAtTime(v: number, t: number, tau: number) {
        assert.ok(Number.isFinite(v) && Number.isFinite(t) && tau > 0);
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
    createGain: () => makeNode({ gain: makeParam(1) }),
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
  const moods = ['title', 'town', 'desert', 'depths', 'sanctuary', 'observatory', 'fungal', 'boss', 'victory'] as const;

  for (const mood of moods) {
    director.setMood(mood);
    if (mood === 'boss') director.setBossPhase(2);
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



