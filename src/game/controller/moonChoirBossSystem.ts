import { applyDamageToPlayer, damageBoss } from '../physics';
import type { BossState } from '../types';
import type { ControllerContext } from './types';

/** Seconds per eighth note of the Coro's score when the music clock cannot be read. */
export function getChoirStepDuration(phase: 1 | 2): number {
  return phase === 1 ? 60 / 148 / 2 : 60 / 174 / 2;
}

/** One attack pulse of the Coro lasts a quarter-note beat (two steps). Kept for callers and tests. */
export function getChoirBeatDuration(phase: 1 | 2): number {
  return getChoirStepDuration(phase) * 2;
}

export function createInitialChoirNodes(
  cx: number,
  cy: number,
  count = 5,
  orbitRadius = 152
): NonNullable<BossState['choirNodes']> {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    return {
      id: `choir_ring_${i}`,
      angle,
      orbitRadius,
      x: cx + Math.cos(angle) * orbitRadius,
      y: cy + Math.sin(angle) * orbitRadius * 0.72,
      radius: 26,
      hitFlash: 0,
      wobble: i * 1.1,
      kind: i % 2 === 0 ? 'silver' : 'chord',
      shatteredTimer: 0,
    };
  });
}

/** Short in-world cue above the cradle (measured in eighth notes of the score). */
function cue(boss: BossState, text: string, steps = 6): void {
  boss.choirStatusBanner = { text, timer: steps * getChoirStepDuration(boss.phase) };
}

function clearWave(b: BossState): void {
  b.choirChargeRing = 0;
  b.choirTelegraphLanes = [];
  b.choirSafeZones = [];
  b.choirBerceuseActive = false;
  b.choirBerceuseProgress = 0;
  b.choirBerceuseHits = 0;
  b.choirBerceuseRing = null;
  b.choirBerceuseOriginId = undefined;
  b.choirBerceuseKnot = undefined;
  b.choirPentagram = undefined;
  b.choirLensBeam = undefined;
  b.choirCableWhips = [];
  if (b.choirMelchorAnchor) b.choirMelchorAnchor.active = false;
}

/**
 * The pilgrim swung at the sleeping Moon Child: the ward ripples, nothing bleeds. The song is in
 * the rings, never in the boy — the cue says so strictly once per encounter.
 */
export function triggerChildWard(ctx: ControllerContext, boss: BossState): void {
  if (boss.defeated || boss.move === 'mcBroken') return;
  boss.choirChildGuardFlash = 1.0;
  boss.choirHintTimer = Math.max(boss.choirHintTimer ?? 0, 1.6);
  if (!boss.choirChildWarnedOnce && !boss.choirBerceuseActive) {
    boss.choirChildWarnedOnce = true;
    cue(boss, 'Al niño no. A los aros.', 5);
  }
  ctx.audio.playSilverChordSfx(1.48);
  const cx = boss.x + boss.w * 0.5;
  const cy = (boss.choirCradleY ?? boss.floorY - 195) + (boss.choirCradleDropY ?? 0);
  ctx.burstParticles(cx, cy, 8, '#9fdcff', 150, -10, 'spark');
  ctx.spawnParticle(cx, cy, 0, 0, 62, 0.34, '#b8e6ff', 0, 'ring');
}

/**
 * Begins the fight. Unless skipped (or already seen this journey), it first shows the Coro's
 * assembly through the lore panel; dismissing that panel calls this again with `skipIntro`.
 */
export function startMoonChoirFight(ctx: ControllerContext, skipIntro = false): void {
  const b = ctx.boss;
  if (!b || b.kind !== 'moonChoir' || b.defeated || b.active) return;
  if (!skipIntro && !ctx.moonChoirIntroSeen) {
    ctx.triggerMoonChoirIntro();
    return;
  }
  b.active = true;
  b.move = 'mcIdle';
  b.moveStage = 'windup';
  b.moveTimer = 0;
  b.choirIntroTimer = 3.2;
  b.choirBrokenCables = 0;
  b.choirCradleTilt = 0;
  b.choirCradleDropY = 0;
  b.choirChildWarnedOnce = false;
  b.choirHasDiapason = Boolean(ctx.collectedPickups?.has('pickup_relic_diapason'));
  b.choirGoldenNoteFired = false;
  b.choirCableWhips = [];
  b.choirWhipCount = 0;
  b.choirWhipCued = false;
  const echoes: ('voice' | 'step' | 'silence')[] = [];
  if (ctx.echoVoice) echoes.push('voice');
  if (ctx.echoStep) echoes.push('step');
  if (ctx.echoSilence) echoes.push('silence');
  b.choirEchoes = echoes;
  b.choirEchoFlashTimer = echoes.length > 0 ? 1.4 : 0;
  if (echoes.length > 0 && b.hp === b.maxHp) {
    // Each gathered Echo slightly weakens the Coro's opening hold (6% per echo)
    const reduction = Math.round(b.maxHp * 0.06 * echoes.length);
    b.hp = Math.max(1, b.hp - reduction);
    b.displayHp = b.hp;
  }
  b.choirBeatTimer = 0;
  b.choirBeatPhase = 0;
  b.choirBeatCount = 0;
  b.choirLastStepPos = undefined;
  b.choirBarCount = 0;
  b.choirWaveIndex = 0;
  b.choirPillarPattern = 0;
  b.choirPillarWaves = 0;
  b.choirRingsFired = 0;
  b.choirChargeRing = 0;
  b.choirChildGuardFlash = 0;
  b.choirHintTimer = 0;
  b.choirShieldOpen = false;
  b.choirFrostPools = [];
  b.choirTelegraphLanes = [];
  b.choirSafeZones = [];
  b.expandingCuts = [];
  b.choirStatusBanner = undefined;
  b.choirMelchorAnchor = { x: b.arenaMinX + 250, y: b.floorY - 220, active: false };
  clearWave(b);
  const cx = b.x + b.w * 0.5;
  const cy = b.floorY - 195;
  b.choirCradleY = cy;
  b.choirNodes = createInitialChoirNodes(cx, cy, 5, 152);
  b.choirMelchor = {
    x: b.arenaMinX + 190,
    y: b.floorY,
    targetY: b.floorY,
    cutting: false,
    cutTimer: 0,
    cutsDone: 0,
    vulnTimer: 0,
  };
  ctx.audio.setBossStrain(0);
  ctx.audio.setMood('moonChoirBoss');
  ctx.audio.setBossPhase(1);
  ctx.audio.playLullabyMotif(3);
  ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.35);
  ctx.emitHud();
}

/**
 * Applies damage strictly to an orbiting Song Ring (Aro del Coro) — NEVER to the sleeping boy.
 * Rings reward a hit placed on the beat of the score (×1.2) and Melchor's open windows (×1.55).
 */
export function damageMoonChoirNode(
  ctx: ControllerContext,
  boss: BossState,
  nodeId: string,
  baseDamage: number,
  options?: { poisoned?: boolean; isBell?: boolean }
): { hit: boolean; phaseChanged: boolean; defeatedNow: boolean; damageApplied: number } {
  if (boss.defeated || !boss.active || boss.move === 'mcBroken' || !boss.choirNodes) {
    return { hit: false, phaseChanged: false, defeatedNow: false, damageApplied: 0 };
  }
  const node = boss.choirNodes.find((n) => n.id === nodeId);
  if (!node || node.shatteredTimer > 0) {
    return { hit: false, phaseChanged: false, defeatedNow: false, damageApplied: 0 };
  }

  const beatBonus = (boss.choirBeatPhase ?? 0) < 0.3 ? 1.2 : 1.0;
  const vulnBonus = boss.choirShieldOpen ? 1.55 : 1.0;
  const bellBonus = options?.isBell ? 1.15 : 1.0;
  const dmg = Math.max(6, Math.round(baseDamage * beatBonus * vulnBonus * bellBonus));

  node.hitFlash = 0.26;
  node.wobble += 0.9;

  if (boss.choirShieldOpen) {
    ctx.burstParticles(node.x, node.y, 14, '#ffe199', 240, 60, 'spark');
  } else {
    ctx.burstParticles(node.x, node.y, 9, '#b8d8f4', 180, 90, 'spark');
  }
  if (options?.poisoned) {
    boss.poisonTimer = Math.max(boss.poisonTimer ?? 0, 2.2);
    boss.poisonTickTimer = 0.35;
    ctx.burstParticles(node.x, node.y, 7, '#58e2a0', 140, -25, 'silk');
  }

  const pitch = 0.9 + (boss.choirNodes.indexOf(node) % 5) * 0.1;
  ctx.audio.playSilverChordSfx(pitch);
  ctx.spawnParticle(node.x, node.y, 0, 0, node.radius * 1.5, 0.26, boss.choirShieldOpen ? '#ffe7aa' : '#e8f4ff', 0, 'ring');

  const { phaseChanged, defeatedNow } = damageBoss(boss, dmg);
  // Progressive physical wear: every 25% HP lost snaps a master tension cable and tilts the cradle
  const hpLostFrac = 1 - Math.max(0, boss.hp) / Math.max(1, boss.maxHp);
  const targetBroken = Math.min(4, Math.floor(hpLostFrac * 4));
  if (targetBroken > (boss.choirBrokenCables ?? 0)) {
    boss.choirBrokenCables = targetBroken;
    // The cradle lists a little further with each cable: the arena dies with the Coro
    boss.choirCradleTilt = (targetBroken % 2 === 0 ? -1 : 1) * (0.07 + targetBroken * 0.045);
    const cxW = boss.x + boss.w * 0.5;
    const cyW = boss.choirCradleY ?? boss.floorY - 195;
    ctx.burstParticles(cxW, cyW - 34, 26, '#ffd97a', 300, 220, 'spark');
    ctx.audio.playHammerClang(0.75);
    ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.3 + targetBroken * 0.08);
    // and the score takes one more layer
    ctx.audio.setBossStrain(targetBroken);
  }
  if (phaseChanged) {
    boss.move = 'mcCodaTransition';
    boss.moveStage = 'windup';
    boss.moveTimer = 1.65;
    boss.choirWaveIndex = 0;
    clearWave(boss);
    boss.choirChargeRing = 0;
    ctx.audio.setBossPhase(2);
    ctx.audio.playFrostCrackSfx();
    ctx.audio.playLullabyMotif(3);
    ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.68);
  } else if (defeatedNow) {
    boss.move = 'mcBroken';
    boss.moveStage = 'active';
    boss.koTimer = 2.8;
    boss.choirBrokenFlash = 1.0;
    boss.choirBrokenCables = 4;
    clearWave(boss);
    boss.choirFrostPools = [];
    boss.expandingCuts = [];
    boss.choirChargeRing = 0;
    boss.choirStatusBanner = undefined;
    boss.choirShieldOpen = false;
    for (const n of boss.choirNodes) {
      n.shatteredTimer = 10;
      ctx.burstParticles(n.x, n.y, 16, '#dcebff', 260, 120, 'crack');
    }
    ctx.audio.playFrostCrackSfx();
    ctx.audio.playLullabyMotif(2);
    ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.92);
  } else if (boss.hp <= boss.maxHp * 0.2 && boss.phase === 2 && node.shatteredTimer <= 0) {
    node.shatteredTimer = 1.45;
  }

  return { hit: true, phaseChanged, defeatedNow, damageApplied: dmg };
}

/**
 * Break out of the Berceuse lullaby snare by slashing twice (or once when hitting the glowing
 * midpoint knot, dashing through it, or carrying the Diapasón de Plata).
 * Snapping it opens the Song Rings and damages the origin ring slightly.
 */
export function interruptBerceuse(
  ctx: ControllerContext,
  boss: BossState,
  options?: { hitKnot?: boolean }
): boolean {
  if (!boss.choirBerceuseActive) return false;
  const instantSnap = Boolean(options?.hitKnot || boss.choirHasDiapason);
  boss.choirBerceuseHits = (boss.choirBerceuseHits ?? 0) + (instantSnap ? 2 : 1);
  ctx.audio.playSilverChordSfx(instantSnap ? 1.54 : 1.32);
  ctx.burstParticles(ctx.player.x + ctx.player.w * 0.5, ctx.player.y + ctx.player.h * 0.5, 10, '#dcebff', 190, 40, 'spark');
  if (boss.choirBerceuseHits < 2) return false;

  const originId = boss.choirBerceuseOriginId;
  boss.choirBerceuseActive = false;
  boss.choirBerceuseProgress = 0;
  boss.choirBerceuseHits = 0;
  boss.choirBerceuseRing = null;
  boss.choirBerceuseOriginId = undefined;
  boss.choirBerceuseKnot = undefined;
  boss.choirShieldOpen = true;
  const open = instantSnap ? 2.8 : 2.2;
  if (boss.choirMelchor) {
    boss.choirMelchor.vulnTimer = Math.max(boss.choirMelchor.vulnTimer, open);
  } else {
    boss.choirMelchor = {
      x: boss.arenaMinX + 190,
      y: boss.floorY,
      targetY: boss.floorY,
      cutting: false,
      cutTimer: 0,
      cutsDone: 0,
      vulnTimer: open,
    };
  }
  if (originId && instantSnap) {
    damageMoonChoirNode(ctx, boss, originId, 24, { isBell: true });
  }
  ctx.spawnParticle(
    ctx.player.x + ctx.player.w * 0.5,
    ctx.player.y + ctx.player.h * 0.5,
    0,
    0,
    68,
    0.34,
    '#ffe5a0',
    0,
    'ring'
  );
  ctx.emitHud();
  return true;
}

function spawnSoundRing(boss: BossState, cx: number, cy: number, speed: number, telegraph = 0.5): void {
  if (!boss.expandingCuts) boss.expandingCuts = [];
  boss.expandingCuts.push({
    id: `choir_cut_${Math.round(boss.animTime * 1000)}_${boss.expandingCuts.length}`,
    x: cx,
    y: cy,
    radius: 42,
    maxRadius: 960,
    speed,
    telegraphTimer: telegraph,
    maxTelegraph: telegraph,
    seedAngle: boss.animTime * 0.9,
    bandHalfWidth: 16,
  });
}

/** Lanzas de acorde: six lanes, the amber ones are refuge. The strike lands on the third beat. */
function spawnChordPillarPattern(ctx: ControllerContext, boss: BossState, stepSec: number): void {
  const pattern = (boss.choirPillarPattern ?? 0) % 3;
  boss.choirPillarPattern = pattern + 1;

  const leftEdge = boss.arenaMinX + 120;
  const rightEdge = boss.arenaMaxX - 120;
  const span = rightEdge - leftEdge;
  const laneCount = 6;
  const laneWidth = span / laneCount;
  const pillarW = 58;
  const tell = 4 * stepSec;

  const hazardIndices: number[] =
    pattern === 0 ? [0, 2, 4] : pattern === 1 ? [1, 3, 5] : [0, 1, 4, 5];

  const telegraphLanes: { x: number; w: number; timer: number; maxTimer: number }[] = [];
  const safeZones: { x: number; w: number; timer: number }[] = [];

  for (let i = 0; i < laneCount; i++) {
    const laneCenterX = leftEdge + laneWidth * (i + 0.5);
    if (hazardIndices.includes(i)) {
      telegraphLanes.push({ x: laneCenterX, w: pillarW, timer: tell, maxTimer: tell });
      ctx.projectiles.push({
        id: `choir_pil_${ctx.projCounter++}`,
        x: laneCenterX,
        y: boss.floorY - 340,
        vx: 0,
        vy: 0,
        radius: 24,
        fromBoss: true,
        parryable: false,
        life: tell + 0.52,
        maxLife: tell + 0.52,
        color: 'silver',
        style: 'pillar',
        tell,
        floorY: boss.floorY,
      });
    } else {
      safeZones.push({ x: laneCenterX, w: Math.min(laneWidth - 36, 148), timer: tell + 0.3 });
    }
  }

  boss.choirTelegraphLanes = telegraphLanes;
  boss.choirSafeZones = safeZones;
  boss.choirPillarWaves = (boss.choirPillarWaves ?? 0) + 1;
}

/** Fires a golden deflectable acoustic note from an active Song Ring toward the player. */
function spawnGoldenNote(ctx: ControllerContext, boss: BossState): void {
  const liveNodes = (boss.choirNodes ?? []).filter((n) => n.shatteredTimer <= 0);
  if (liveNodes.length === 0) return;
  const origin = liveNodes[(boss.choirWaveIndex ?? 0) % liveNodes.length];
  const px = ctx.player.x + ctx.player.w * 0.5;
  const py = ctx.player.y + ctx.player.h * 0.5;
  const dx = px - origin.x;
  const dy = py - origin.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const spd = boss.phase === 2 ? 275 : 235;
  ctx.projectiles.push({
    id: `choir_gn_${++ctx.projCounter}`,
    x: origin.x,
    y: origin.y,
    vx: (dx / len) * spd,
    vy: (dy / len) * spd,
    radius: 13,
    fromBoss: true,
    parryable: true,
    life: 4.5,
    maxLife: 4.5,
    color: 'amber',
    style: 'goldenNote',
    originNodeId: origin.id,
    deflected: false,
  });
  ctx.audio.playSilverChordSfx(1.38);
  ctx.burstParticles(origin.x, origin.y, 10, '#ffe49e', 140, 0, 'spark');
}

/** Phase 2 Pentagrama Cortante: 5 horizontal staff lines with 2 safe vertical corridors. */
function spawnPentagramAttack(boss: BossState, stepSec: number): void {
  const span = boss.arenaMaxX - boss.arenaMinX;
  const gapW = 148;
  const g1 = boss.arenaMinX + span * 0.24;
  const g2 = boss.arenaMinX + span * 0.68;
  const ys = [
    boss.floorY - 38,
    boss.floorY - 88,
    boss.floorY - 138,
    boss.floorY - 188,
    boss.floorY - 238,
  ];
  boss.choirPentagram = {
    active: true,
    timer: 5.5 * stepSec,
    telegraph: 4.5 * stepSec,
    ys,
    gaps: [
      { x: g1, w: gapW },
      { x: g2, w: gapW },
    ],
  };
}

/** Phase 2 Lens Beam: narrow sweeping cold beam from the central projector mirror. */
function spawnLensBeam(boss: BossState, stepSec: number): void {
  const dir: 1 | -1 = (boss.choirWaveIndex ?? 0) % 2 === 0 ? 1 : -1;
  boss.choirLensBeam = {
    active: true,
    x: dir === 1 ? boss.arenaMinX + 180 : boss.arenaMaxX - 180,
    dir,
    speed: 360,
    telegraph: 3.2 * stepSec,
    timer: 8.5 * stepSec,
  };
}

function spawnFrostPool(boss: BossState, x: number, width: number, life: number, windup: number): void {
  if (!boss.choirFrostPools) boss.choirFrostPools = [];
  if (boss.choirFrostPools.length >= 2) boss.choirFrostPools.shift();
  const clampedX = Math.max(boss.arenaMinX + 90, Math.min(boss.arenaMaxX - 90 - width, x - width * 0.5));
  boss.choirFrostPools.push({
    id: `frost_${Math.round(boss.animTime * 1000)}_${boss.choirFrostPools.length}`,
    x: clampedX,
    w: width,
    life,
    maxLife: life,
    windup,
  });
}

function distToSegment(px: number, py: number, wp: { x0: number; y0: number; x1: number; y1: number }): number {
  const dx = wp.x1 - wp.x0;
  const dy = wp.y1 - wp.y0;
  const len2 = dx * dx + dy * dy;
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((px - wp.x0) * dx + (py - wp.y0) * dy) / len2)) : 0;
  return Math.hypot(px - (wp.x0 + dx * t), py - (wp.y0 + dy * t));
}

/** Coda: a master cable lashes from the ceiling to where the pilgrim stands, and past them. */
function spawnCableWhip(ctx: ControllerContext, boss: BossState, cx: number): void {
  if (!boss.choirCableWhips) boss.choirCableWhips = [];
  const side: 1 | -1 = (boss.choirWhipCount ?? 0) % 2 === 0 ? -1 : 1;
  boss.choirWhipCount = (boss.choirWhipCount ?? 0) + 1;
  const x0 = cx + side * 42;
  const y0 = 50;
  const px = ctx.player.x + ctx.player.w * 0.5;
  const py = ctx.player.y + ctx.player.h * 0.4;
  const dx = px - x0;
  const dy = py - y0;
  const len = Math.max(1, Math.hypot(dx, dy));
  // it runs past the pilgrim, stopping short of the floor without bending off its aim
  const reach = Math.min(900, len + 220, dy > 0 ? (boss.floorY - 4 - y0) / (dy / len) : Infinity);
  const stepSec = getChoirStepDuration(2);
  boss.choirCableWhips.push({
    id: `choir_whip_${boss.choirWhipCount}`,
    x0,
    y0,
    x1: x0 + (dx / len) * reach,
    y1: y0 + (dy / len) * reach,
    telegraph: 4 * stepSec,
    maxTelegraph: 4 * stepSec,
    life: 0.3,
    hit: false,
  });
  if (!boss.choirWhipCued) {
    boss.choirWhipCued = true;
    cue(boss, 'El cable cae donde estás parado. Muévete.', 8);
  }
  ctx.audio.playSilverChordSfx(0.7);
}

/** Downbeat: the next verse of the fight begins on the one. Three verses per phase, in turn. */
function beginNextAttack(ctx: ControllerContext, b: BossState, cx: number, stepSec: number): void {
  const wave = b.choirWaveIndex ?? 0;
  b.choirWaveIndex = wave + 1;
  b.moveTimer = 0;
  b.choirRingsFired = 0;
  b.choirGoldenNoteFired = false;
  if (b.phase === 1) {
    const cycle = wave % 3;
    if (cycle === 0) {
      b.move = 'mcHalfLullaby';
      b.moveStage = 'windup';
    } else if (cycle === 1) {
      b.move = 'mcChordPillars';
      b.moveStage = 'active';
      spawnChordPillarPattern(ctx, b, stepSec);
    } else {
      b.move = 'mcBerceuse';
      b.moveStage = 'windup';
    }
    return;
  }
  const cycle = wave % 4;
  if (cycle === 0) {
    // Frost one side + sound rings
    b.move = 'mcCodaRings';
    b.moveStage = 'windup';
    const side = wave % 2 === 0 ? cx - 410 : cx + 410;
    spawnFrostPool(b, side, 250, 12 * stepSec, 4 * stepSec);
  } else if (cycle === 1) {
    b.move = 'mcChordPillars';
    b.moveStage = 'active';
    spawnChordPillarPattern(ctx, b, stepSec);
    spawnLensBeam(b, stepSec);
  } else if (cycle === 2) {
    b.move = 'mcCodaRings';
    b.moveStage = 'windup';
    spawnPentagramAttack(b, stepSec);
  } else {
    b.move = 'mcBerceuse';
    b.moveStage = 'windup';
    const m = b.choirMelchor;
    if (m && !m.cutting && !b.choirShieldOpen) {
      m.targetY = b.floorY - 255;
      m.cutting = true;
      m.cutTimer = 7.5 * stepSec;
      const sideX = m.cutsDone % 2 === 0 ? b.arenaMinX + 265 : b.arenaMaxX - 265;
      b.choirMelchorAnchor = { x: sideX, y: b.floorY - 220, active: true };
    }
  }
}

export function updateMoonChoirBoss(ctx: ControllerContext, b: BossState, dt: number): void {
  const cx = b.x + b.w * 0.5;
  const baseCradleY = b.floorY - 195;
  b.animTime += dt;
  b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);
  b.choirBrokenFlash = Math.max(0, (b.choirBrokenFlash ?? 0) - dt * 1.4);
  b.choirChildGuardFlash = Math.max(0, (b.choirChildGuardFlash ?? 0) - dt * 2.2);
  b.choirHintTimer = Math.max(0, (b.choirHintTimer ?? 0) - dt);
  b.choirEchoFlashTimer = Math.max(0, (b.choirEchoFlashTimer ?? 0) - dt);
  if ((b.choirIntroTimer ?? 0) > 0) {
    b.choirIntroTimer = Math.max(0, (b.choirIntroTimer ?? 0) - dt);
  }
  if (b.choirStatusBanner) {
    b.choirStatusBanner.timer -= dt;
    if (b.choirStatusBanner.timer <= 0) b.choirStatusBanner = undefined;
  }
  if (b.choirTelegraphLanes && b.choirTelegraphLanes.length > 0) {
    for (let i = b.choirTelegraphLanes.length - 1; i >= 0; i--) {
      b.choirTelegraphLanes[i].timer -= dt;
      if (b.choirTelegraphLanes[i].timer <= 0) b.choirTelegraphLanes.splice(i, 1);
    }
  }
  if (b.choirSafeZones && b.choirSafeZones.length > 0) {
    for (let i = b.choirSafeZones.length - 1; i >= 0; i--) {
      b.choirSafeZones[i].timer -= dt;
      if (b.choirSafeZones[i].timer <= 0) b.choirSafeZones.splice(i, 1);
    }
  }
  b.displayHp += (b.hp - b.displayHp) * Math.min(1, dt * 4.5);

  const bob = Math.sin(b.animTime * (b.phase === 2 ? 2.4 : 1.6)) * 11;
  b.choirCradleY = baseCradleY + bob;

  // Song Rings orbit even before the fight (a soft preview of the lullaby), dormant while the
  // cradle is empty; differentiated orbits for 'silver' (low dipping arcs) vs 'chord' (flanking / bridge)
  if (!b.choirNodes || b.choirNodes.length === 0) {
    b.choirNodes = createInitialChoirNodes(cx, b.choirCradleY, 5, 152);
  }
  const childPresent = b.choirChildPresent !== false;
  const orbitSpeed = b.defeated || !childPresent ? 0 : b.choirShieldOpen ? 0.36 : b.phase === 2 ? 0.92 : 0.56;
  const lowBridgeWave = (b.choirWaveIndex ?? 0) % 2 === 1;
  for (let i = 0; i < b.choirNodes.length; i++) {
    const node = b.choirNodes[i];
    node.angle += orbitSpeed * dt;
    node.hitFlash = Math.max(0, node.hitFlash - dt);
    if (node.shatteredTimer > 0 && !b.defeated) {
      node.shatteredTimer = Math.max(0, node.shatteredTimer - dt);
    }
    const radiusPulse = b.active ? Math.sin(b.animTime * 2.1 + node.wobble) * 12 : 0;
    const r = node.orbitRadius + radiusPulse + (b.choirShieldOpen ? 26 : 0);
    if (node.kind === 'silver' && b.active && !b.defeated) {
      // Silver rings periodically dip lower into slash/pogo reach
      const dip = Math.max(0, Math.sin(b.animTime * 1.45 + node.wobble)) * 54;
      node.x = cx + Math.cos(node.angle) * r;
      node.y = b.choirCradleY + Math.sin(node.angle) * r * 0.72 + dip;
    } else if (node.kind === 'chord' && b.active && !b.defeated && lowBridgeWave) {
      // Chord rings form flanking lower pogo bridges on alternating verses
      const side = i % 4 === 1 ? -1 : 1;
      const targetX = cx + side * 190 + Math.sin(b.animTime * 1.8 + i) * 32;
      const targetY = b.floorY - 120 + Math.cos(b.animTime * 2.1 + i) * 20;
      node.x += (targetX - node.x) * Math.min(1, dt * 3.0);
      node.y += (targetY - node.y) * Math.min(1, dt * 3.0);
    } else {
      node.x = cx + Math.cos(node.angle) * r;
      node.y = b.choirCradleY + Math.sin(node.angle) * r * 0.72;
    }
  }

  // Broken lullaby: the cradle gently descends toward the floor before the Nota is left behind
  if (b.move === 'mcBroken') {
    b.koTimer = Math.max(0, b.koTimer - dt);
    const maxDrop = Math.max(0, b.floorY - 36 - baseCradleY);
    const frac = 1 - b.koTimer / 2.8;
    b.choirCradleDropY = Math.min(maxDrop, maxDrop * Math.max(0, Math.min(1, frac * 1.15)));
    // The cables come down as falling filaments
    if (Math.random() < dt * 16) {
      ctx.spawnParticle(
        cx + (Math.random() - 0.5) * 96,
        b.choirCradleY + (Math.random() - 0.5) * 40,
        (Math.random() - 0.5) * 30,
        40 + Math.random() * 50,
        3,
        0.9,
        '#dcebff',
        12,
        'silk'
      );
    }
    if (b.koTimer <= 0 && !b.choirEnded) {
      b.choirEnded = true;
      b.defeated = true;
      ctx.onMoonChoirDefeated();
    }
    return;
  }

  if (b.defeated) return;

  // The Coro only assembles over a sleeping child; crossing deep into the arena starts it
  if (!b.active) {
    const pcx = ctx.player.x + ctx.player.w * 0.5;
    if (childPresent && pcx > 640) {
      startMoonChoirFight(ctx);
    }
    return;
  }

  // ── The clock: the score's own grid, read from the audio hardware clock (16 eighths per bar).
  // Every attack begins on a downbeat and lands on the beat where the lullaby's rest ends.
  const beat = ctx.audio.getMusicBeat?.() ?? null;
  const live = beat !== null && beat.stepsPerBar === 16;
  const stepSec = live ? (beat as { stepSec: number }).stepSec : getChoirStepDuration(b.phase);
  let pos: number;
  if (live) {
    pos = (beat as { stepInBarFloat: number }).stepInBarFloat;
  } else {
    b.choirBeatTimer = (b.choirBeatTimer ?? 0) + dt / stepSec;
    pos = (b.choirBeatTimer ?? 0) % 16;
  }
  const last = b.choirLastStepPos ?? pos;
  b.choirLastStepPos = pos;
  const wrapped = pos < last - 8;
  const crossed = (n: number): boolean => (wrapped ? last < n || pos >= n : last < n && pos >= n);
  if (wrapped) b.choirBarCount = (b.choirBarCount ?? 0) + 1;
  b.choirBeatCount = (b.choirBarCount ?? 0) * 8 + Math.floor(pos / 2);
  b.choirBeatPhase = (pos % 2) / 2;

  // Poison Sabers DoT on the choir cables (a help for whoever carries them, never a requirement)
  if ((b.poisonTimer ?? 0) > 0) {
    b.poisonTimer = Math.max(0, (b.poisonTimer ?? 0) - dt);
    b.poisonTickTimer = (b.poisonTickTimer ?? 0) - dt;
    if (b.poisonTickTimer <= 0) {
      b.poisonTickTimer = 0.65;
      const { phaseChanged, defeatedNow } = damageBoss(b, 4);
      if (Math.random() < 0.65) {
        ctx.spawnParticle(cx + (Math.random() - 0.5) * 180, b.choirCradleY + (Math.random() - 0.5) * 120, 0, -35, 5, 0.55, '#5de6a4', -10, 'silk');
      }
      if (phaseChanged) {
        b.move = 'mcCodaTransition';
        b.moveStage = 'windup';
        b.moveTimer = 1.65;
        clearWave(b);
        ctx.audio.setBossPhase(2);
        ctx.audio.playFrostCrackSfx();
      } else if (defeatedNow) {
        b.move = 'mcBroken';
        b.moveStage = 'active';
        b.koTimer = 2.6;
        b.choirBrokenFlash = 1.0;
        clearWave(b);
        ctx.audio.playFrostCrackSfx();
        ctx.audio.playLullabyMotif(2);
      }
    }
  }

  // Expanding silver sound rings: dash through them, or be somewhere else
  const p = ctx.player;
  const pcx = p.x + p.w * 0.5;
  const pcy = p.y + p.h * 0.5;
  if (b.expandingCuts && b.expandingCuts.length > 0) {
    for (let i = b.expandingCuts.length - 1; i >= 0; i--) {
      const cut = b.expandingCuts[i];
      if (cut.telegraphTimer > 0) {
        cut.telegraphTimer = Math.max(0, cut.telegraphTimer - dt);
        continue;
      }
      cut.radius += cut.speed * dt;
      const dist = Math.hypot(pcx - cut.x, pcy - cut.y);
      if (!cut.hitPlayer && !p.dashTimer && Math.abs(dist - cut.radius) <= cut.bandHalfWidth + 8) {
        if (applyDamageToPlayer(p, 1)) {
          cut.hitPlayer = true;
          ctx.damageTaken++;
          ctx.audio.playPlayerHurt();
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.45);
          ctx.handlePlayerPostHit();
        }
      }
      if (cut.radius >= cut.maxRadius) {
        b.expandingCuts.splice(i, 1);
      }
    }
  }

  // Charcos de escarcha (coda): one side at a time, so the opposite side stays safe
  if (b.choirFrostPools && b.choirFrostPools.length > 0) {
    for (let i = b.choirFrostPools.length - 1; i >= 0; i--) {
      const pool = b.choirFrostPools[i];
      if (pool.windup > 0) {
        pool.windup = Math.max(0, pool.windup - dt);
      } else {
        pool.life -= dt;
        const feetOnFloor = p.y + p.h >= b.floorY - 12;
        if (feetOnFloor && pcx >= pool.x && pcx <= pool.x + pool.w) {
          p.vx *= 0.78;
          if (p.invulnTimer <= 0 && applyDamageToPlayer(p, 1)) {
            ctx.damageTaken++;
            ctx.audio.playFrostCrackSfx();
            ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.4);
            ctx.handlePlayerPostHit();
          }
        }
      }
      if (pool.life <= 0) b.choirFrostPools.splice(i, 1);
    }
  }

  // Pentagrama Cortante hazard update (Phase 2)
  if (b.choirPentagram && b.choirPentagram.active) {
    const pg = b.choirPentagram;
    if (pg.telegraph > 0) {
      pg.telegraph = Math.max(0, pg.telegraph - dt);
    } else {
      pg.timer -= dt;
      const inGap = pg.gaps.some((g) => pcx >= g.x && pcx <= g.x + g.w);
      if (!inGap && !p.dashTimer) {
        for (const ly of pg.ys) {
          if (Math.abs(pcy - ly) <= 14 && applyDamageToPlayer(p, 1)) {
            ctx.damageTaken++;
            ctx.audio.playPlayerHurt();
            ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.4);
            ctx.handlePlayerPostHit();
            break;
          }
        }
      }
      if (pg.timer <= 0) b.choirPentagram = undefined;
    }
  }

  // Sweeping Lens Beam update (Phase 2)
  if (b.choirLensBeam && b.choirLensBeam.active) {
    const lb = b.choirLensBeam;
    if (lb.telegraph > 0) {
      lb.telegraph = Math.max(0, lb.telegraph - dt);
    } else {
      lb.x += lb.dir * lb.speed * dt;
      lb.timer -= dt;
      if (p.y + p.h >= b.floorY - 70 && !p.dashTimer && Math.abs(pcx - lb.x) <= 28) {
        if (applyDamageToPlayer(p, 1)) {
          ctx.damageTaken++;
          ctx.audio.playPlayerHurt();
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.38);
          ctx.handlePlayerPostHit();
        }
      }
      if (lb.timer <= 0 || lb.x < b.arenaMinX + 60 || lb.x > b.arenaMaxX - 60) {
        b.choirLensBeam = undefined;
      }
    }
  }

  // Coda, every other bar: a master cable lashes to where the pilgrim stands — aimed two beats
  // ahead (a dashed line), snapped on the fourth. Step out of the line, or dash through the instant.
  if (b.phase === 2 && b.move !== 'mcCodaTransition' && b.move !== 'mcBroken') {
    if (b.choirCableWhips && b.choirCableWhips.length > 0) {
      for (let i = b.choirCableWhips.length - 1; i >= 0; i--) {
        const wp = b.choirCableWhips[i];
        if (wp.telegraph > 0) {
          wp.telegraph = Math.max(0, wp.telegraph - dt);
        } else {
          wp.life -= dt;
          if (!wp.hit && !p.dashTimer && distToSegment(pcx, pcy, wp) <= 40) {
            if (applyDamageToPlayer(p, 1)) {
              wp.hit = true;
              ctx.damageTaken++;
              ctx.audio.playPlayerHurt();
              ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.42);
              ctx.handlePlayerPostHit();
            }
          }
          if (wp.life <= 0) b.choirCableWhips.splice(i, 1);
        }
      }
    }
    if (crossed(8) && b.move !== 'mcChordPillars' && (b.choirBarCount ?? 0) % 2 === 1) {
      spawnCableWhip(ctx, b, cx);
    }
  }

  // Melchor on the rope scaffold: between coda waves he cuts a cable and the rings go soft
  if (b.choirMelchor) {
    const m = b.choirMelchor;
    if (m.vulnTimer > 0) {
      m.vulnTimer = Math.max(0, m.vulnTimer - dt);
      b.choirShieldOpen = m.vulnTimer > 0;
    } else {
      b.choirShieldOpen = false;
    }
    const targetSideX = m.cutsDone % 2 === 0 ? b.arenaMinX + 190 : b.arenaMaxX - 190;
    m.x += (targetSideX - m.x) * Math.min(1, dt * 1.6);
    m.y += (m.targetY - m.y) * Math.min(1, dt * 2.5);
    if (m.cutting) {
      m.cutTimer -= dt;
      if (m.cutTimer <= 0) {
        m.cutting = false;
        m.cutsDone += 1;
        m.vulnTimer = 5.2;
        b.choirShieldOpen = true;
        if (b.choirMelchorAnchor) b.choirMelchorAnchor.active = false;
        ctx.audio.playFrostCrackSfx();
        ctx.burstParticles(m.x, m.y - 28, 22, '#ffe5a0', 240, 110, 'spark');
        ctx.emitHud();
      }
    }
  }

  // Tactical Berceuse: anchored to origin Song Ring with glowing midpoint knot (slash or dash through knot to snap!)
  if (b.choirBerceuseActive) {
    b.choirBerceuseProgress = (b.choirBerceuseProgress ?? 0) + dt * (b.phase === 2 ? 0.46 : 0.36);
    b.choirBerceuseRing = { x: pcx, y: pcy - 6 };
    const originNode = b.choirBerceuseOriginId
      ? b.choirNodes?.find((n) => n.id === b.choirBerceuseOriginId && n.shatteredTimer <= 0)
      : undefined;
    const ax = originNode ? originNode.x : cx;
    const ay = originNode ? originNode.y : b.choirCradleY;
    const knotX = (ax + pcx) * 0.5;
    const knotY = (ay + pcy) * 0.5;
    b.choirBerceuseKnot = { x: knotX, y: knotY };
    // Dashing straight through the midpoint knot snaps the thread immediately!
    if (p.dashTimer && Math.hypot(pcx - knotX, pcy - knotY) < 42) {
      interruptBerceuse(ctx, b, { hitKnot: true });
    } else {
      const pullDir = Math.sign(ax - pcx);
      p.vx += pullDir * 195 * dt;
      if ((b.choirBerceuseProgress ?? 0) >= 1) {
        b.choirBerceuseActive = false;
        b.choirBerceuseProgress = 0;
        b.choirBerceuseHits = 0;
        b.choirBerceuseRing = null;
        b.choirBerceuseOriginId = undefined;
        b.choirBerceuseKnot = undefined;
        if (applyDamageToPlayer(p, 1)) {
          ctx.damageTaken++;
          ctx.audio.playPlayerHurt();
          ctx.audio.playLullabyMotif(2);
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.55);
          ctx.handlePlayerPostHit();
        }
      }
    }
  } else {
    b.choirBerceuseRing = null;
    b.choirBerceuseKnot = undefined;
  }

  // ── The sequencer: one verse per bar
  switch (b.move) {
    case 'mcIdle': {
      b.choirChargeRing = 0;
      if (wrapped) beginNextAttack(ctx, b, cx, stepSec);
      break;
    }
    case 'mcHalfLullaby': {
      // Charge through the rest (steps 0–3); the rings go out on the 3rd and 7th beats
      if (b.choirRingsFired === 0) {
        b.choirChargeRing = Math.min(1, pos / 4);
        if (crossed(4)) {
          b.choirRingsFired = 1;
          b.choirChargeRing = 0;
          spawnSoundRing(b, cx, b.choirCradleY, 310, 0.35);
          ctx.audio.playSilverChordSfx(0.84);
        }
      } else if (b.choirRingsFired === 1 && crossed(12)) {
        b.choirRingsFired = 2;
        spawnSoundRing(b, cx, b.choirCradleY, 295, 0.35);
        ctx.audio.playSilverChordSfx(0.92);
        if (!b.choirGoldenNoteFired) {
          b.choirGoldenNoteFired = true;
          spawnGoldenNote(ctx, b);
        }
      }
      if (wrapped) beginNextAttack(ctx, b, cx, stepSec);
      break;
    }
    case 'mcChordPillars': {
      b.choirChargeRing = 0;
      if (!b.choirGoldenNoteFired && crossed(8)) {
        b.choirGoldenNoteFired = true;
        spawnGoldenNote(ctx, b);
      }
      if (wrapped) beginNextAttack(ctx, b, cx, stepSec);
      break;
    }
    case 'mcBerceuse': {
      if (b.moveStage === 'windup') {
        if (crossed(4)) {
          b.choirBerceuseActive = true;
          b.choirBerceuseProgress = 0;
          b.choirBerceuseHits = 0;
          const liveNodes = (b.choirNodes ?? []).filter((n) => n.shatteredTimer <= 0);
          const originNode = liveNodes.length > 0 ? liveNodes[(b.choirWaveIndex ?? 0) % liveNodes.length] : undefined;
          b.choirBerceuseOriginId = originNode?.id;
          b.choirBerceuseRing = { x: pcx, y: pcy - 6 };
          if (originNode) {
            b.choirBerceuseKnot = { x: (originNode.x + pcx) * 0.5, y: (originNode.y + pcy) * 0.5 };
          }
          ctx.audio.playLullabyMotif(2);
          b.moveStage = 'recover';
        } else if (wrapped) {
          beginNextAttack(ctx, b, cx, stepSec);
        }
      } else if (!b.choirBerceuseActive) {
        // Snapped: the rest of the bar is the pilgrim's
        if (wrapped) beginNextAttack(ctx, b, cx, stepSec);
      } else if (wrapped) {
        b.choirBerceuseActive = false;
        b.choirBerceuseProgress = 0;
        b.choirBerceuseHits = 0;
        b.choirBerceuseRing = null;
        b.choirBerceuseOriginId = undefined;
        b.choirBerceuseKnot = undefined;
        beginNextAttack(ctx, b, cx, stepSec);
      }
      break;
    }
    case 'mcCodaTransition': {
      b.choirChargeRing = Math.max(0, Math.min(1, 1 - b.moveTimer / 1.65));
      if (b.choirMelchor) {
        b.choirMelchor.targetY = b.floorY - 255;
      }
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.choirChargeRing = 0;
        spawnSoundRing(b, cx, b.choirCradleY, 340, 0.45);
        spawnFrostPool(b, cx + 410, 250, 12 * stepSec, 4 * stepSec);
        b.move = 'mcIdle';
        b.moveTimer = 0;
        b.moveStage = 'windup';
      }
      break;
    }
    case 'mcCodaRings': {
      if (b.moveStage === 'windup') {
        b.choirChargeRing = Math.min(1, pos / 4);
        if (crossed(4)) {
          b.choirChargeRing = 0;
          b.moveStage = 'active';
          b.choirRingsFired = 1;
          spawnSoundRing(b, cx, b.choirCradleY, 335, 0.35);
          ctx.audio.playSilverChordSfx(0.92);
        }
      } else if (b.choirRingsFired === 1 && crossed(9)) {
        // A staggered second ring, with a gap wide enough to dash through
        b.choirRingsFired = 2;
        spawnSoundRing(b, cx, b.choirCradleY, 325, 0.42);
      }
      if (wrapped) beginNextAttack(ctx, b, cx, stepSec);
      break;
    }
    default: {
      b.move = 'mcIdle';
      b.moveTimer = 0;
    }
  }
}
