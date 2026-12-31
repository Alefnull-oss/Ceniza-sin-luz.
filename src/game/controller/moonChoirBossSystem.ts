import { applyDamageToPlayer, damageBoss } from '../physics';
import type { BossState } from '../types';
import type { ControllerContext } from './types';

export function getChoirBeatDuration(phase: 1 | 2): number {
  // Synced with harmonyTheory.ts moonChoirBoss ("Viajar"-inspired A-minor pulse):
  // 2 beats per attack pulse at 148 BPM (Phase 1) and 168 BPM (Phase 2) so choreography breathes musically.
  return phase === 1 ? 120 / 148 : 120 / 168;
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

function setStatusBanner(boss: BossState, text: string, duration = 2.1): void {
  boss.choirStatusBanner = { text, timer: duration };
}

/**
 * Called when the player accidentally swings at the sleeping Moon Child inside the glass dome.
 * Ripples the protective barrier and reminds the player to strike the orbiting Song Rings — ZERO damage to the child.
 */
export function triggerChildWard(ctx: ControllerContext, boss: BossState): void {
  if (boss.defeated || boss.move === 'mcBroken') return;
  boss.choirChildGuardFlash = 1.0;
  boss.choirHintTimer = Math.max(boss.choirHintTimer ?? 0, 3.2);
  ctx.audio.playSilverChordSfx(1.48);
  const cx = boss.x + boss.w * 0.5;
  const cy = boss.choirCradleY ?? boss.floorY - 195;
  ctx.burstParticles(cx, cy, 8, '#9fdcff', 150, -10, 'spark');
  ctx.spawnParticle(cx, cy, 0, 0, 62, 0.34, '#b8e6ff', 0, 'ring');
}

export function startMoonChoirFight(ctx: ControllerContext): void {
  const b = ctx.boss;
  if (!b || b.kind !== 'moonChoir' || b.defeated || b.active) return;
  b.active = true;
  b.move = 'mcIdle';
  b.moveStage = 'windup';
  b.moveTimer = 1.15;
  b.choirBeatTimer = 0;
  b.choirBeatPhase = 0;
  b.choirBeatCount = 0;
  b.choirWaveIndex = 0;
  b.choirPillarPattern = 0;
  b.choirChargeRing = 0;
  b.choirChildGuardFlash = 0;
  b.choirHintTimer = 5.0;
  b.choirStatusBanner = { text: 'GOLPEA LOS AROS DE PLATA', timer: 3.4 };
  b.choirBerceuseActive = false;
  b.choirBerceuseProgress = 0;
  b.choirBerceuseHits = 0;
  b.choirBerceuseRing = null;
  b.choirShieldOpen = false;
  b.choirFrostPools = [];
  b.choirTelegraphLanes = [];
  b.choirSafeZones = [];
  b.expandingCuts = [];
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
  ctx.audio.setMood('moonChoirBoss');
  ctx.audio.setBossPhase(1);
  ctx.audio.playLullabyMotif(3);
  ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.35);
  ctx.emitHud();
}

/**
 * Applies damage strictly to an orbiting Song Ring (Aro del Coro) — NEVER to the sleeping boy.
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

  // Reward timing hits near the beat pulse and during vulnerability windows
  const beatBonus = (boss.choirBeatPhase ?? 0) < 0.28 || (boss.choirBeatPhase ?? 0) > 0.74 ? 1.2 : 1.0;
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
  if (phaseChanged) {
    boss.move = 'mcCodaTransition';
    boss.moveStage = 'windup';
    boss.moveTimer = 1.65;
    boss.choirWaveIndex = 0;
    boss.choirChargeRing = 0;
    boss.choirTelegraphLanes = [];
    boss.choirSafeZones = [];
    boss.choirBerceuseActive = false;
    boss.choirBerceuseProgress = 0;
    boss.choirBerceuseHits = 0;
    boss.choirBerceuseRing = null;
    setStatusBanner(boss, 'FASE 2 · CODA · MELCHOR CORTA LOS CABLES', 2.8);
    ctx.audio.setBossPhase(2);
    ctx.audio.playFrostCrackSfx();
    ctx.audio.playLullabyMotif(3);
    ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.68);
  } else if (defeatedNow) {
    boss.move = 'mcBroken';
    boss.moveStage = 'active';
    boss.koTimer = 2.6;
    boss.choirBrokenFlash = 1.0;
    boss.choirBerceuseActive = false;
    boss.choirBerceuseRing = null;
    boss.choirFrostPools = [];
    boss.choirTelegraphLanes = [];
    boss.choirSafeZones = [];
    boss.expandingCuts = [];
    boss.choirChargeRing = 0;
    boss.choirStatusBanner = undefined;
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

/** Break out of the Berceuse lullaby snare by slashing or striking a ring. Triggers a bonus vulnerability stun. */
export function interruptBerceuse(ctx: ControllerContext, boss: BossState): boolean {
  if (!boss.choirBerceuseActive) return false;
  boss.choirBerceuseHits = (boss.choirBerceuseHits ?? 0) + 1;
  ctx.audio.playSilverChordSfx(1.32);
  ctx.burstParticles(ctx.player.x + ctx.player.w * 0.5, ctx.player.y + ctx.player.h * 0.5, 10, '#dcebff', 190, 40, 'spark');
  if (boss.choirBerceuseHits >= 2) {
    boss.choirBerceuseActive = false;
    boss.choirBerceuseProgress = 0;
    boss.choirBerceuseHits = 0;
    boss.choirBerceuseRing = null;
    // Grant a crisp 2.2s vulnerability window so breaking the lullaby feels rewarding and readable
    boss.choirShieldOpen = true;
    if (boss.choirMelchor) {
      boss.choirMelchor.vulnTimer = Math.max(boss.choirMelchor.vulnTimer, 2.2);
    } else {
      boss.choirMelchor = {
        x: boss.arenaMinX + 190,
        y: boss.floorY,
        targetY: boss.floorY,
        cutting: false,
        cutTimer: 0,
        cutsDone: 0,
        vulnTimer: 2.2,
      };
    }
    setStatusBanner(boss, '¡VÍNCULO ROTO · GOLPEA LOS AROS!', 2.2);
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
  return false;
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

function spawnChordPillarPattern(ctx: ControllerContext, boss: BossState): void {
  const pattern = (boss.choirPillarPattern ?? 0) % 3;
  boss.choirPillarPattern = pattern + 1;

  const leftEdge = boss.arenaMinX + 120;
  const rightEdge = boss.arenaMaxX - 120;
  const span = rightEdge - leftEdge;
  const laneCount = 6;
  const laneWidth = span / laneCount;
  const pillarW = 58;
  const tell = boss.phase === 2 ? 0.78 : 0.95;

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
  setStatusBanner(boss, pattern === 2 ? '¡CENTRO SEGURO!' : 'BUSCA LA LUZ ÁMBAR', tell + 0.25);
}

function spawnFrostPool(boss: BossState, x: number, width = 220, life = 4.0, windup = 1.0): void {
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

export function updateMoonChoirBoss(ctx: ControllerContext, b: BossState, dt: number): void {
  const cx = b.x + b.w * 0.5;
  const baseCradleY = b.floorY - 195;
  b.animTime += dt;
  b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);
  b.choirBrokenFlash = Math.max(0, (b.choirBrokenFlash ?? 0) - dt * 1.4);
  b.choirChildGuardFlash = Math.max(0, (b.choirChildGuardFlash ?? 0) - dt * 2.2);
  b.choirHintTimer = Math.max(0, (b.choirHintTimer ?? 0) - dt);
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

  // Update orbiting Song Rings even before fight starts (soft lullaby preview)
  if (!b.choirNodes || b.choirNodes.length === 0) {
    b.choirNodes = createInitialChoirNodes(cx, b.choirCradleY, 5, 152);
  }
  const orbitSpeed = b.defeated ? 0 : b.choirShieldOpen ? 0.36 : b.phase === 2 ? 0.92 : 0.56;
  for (let i = 0; i < b.choirNodes.length; i++) {
    const node = b.choirNodes[i];
    node.angle += orbitSpeed * dt;
    node.hitFlash = Math.max(0, node.hitFlash - dt);
    if (node.shatteredTimer > 0 && !b.defeated) {
      node.shatteredTimer = Math.max(0, node.shatteredTimer - dt);
    }
    const radiusPulse = b.active ? Math.sin(b.animTime * 2.1 + node.wobble) * 12 : 0;
    const r = node.orbitRadius + radiusPulse + (b.choirShieldOpen ? 26 : 0);
    node.x = cx + Math.cos(node.angle) * r;
    node.y = b.choirCradleY + Math.sin(node.angle) * r * 0.72;
  }

  // Handle defeated / broken lullaby state
  if (b.move === 'mcBroken') {
    b.koTimer = Math.max(0, b.koTimer - dt);
    if (b.koTimer <= 0 && !b.choirEnded) {
      b.choirEnded = true;
      b.defeated = true;
      ctx.onMoonChoirDefeated();
    }
    return;
  }

  if (b.defeated) return;

  // Auto-activate if the player walks deep into the arena even without speaking to Melchor first
  if (!b.active) {
    const pcx = ctx.player.x + ctx.player.w * 0.5;
    if (pcx > 640) {
      startMoonChoirFight(ctx);
    }
    return;
  }

  // Beat clock synced to current phase BPM (148 / 168 BPM, 2 beats per pulse)
  const beatDur = getChoirBeatDuration(b.phase);
  b.choirBeatTimer = (b.choirBeatTimer ?? 0) + dt;
  let beatTriggered = false;
  if (b.choirBeatTimer >= beatDur) {
    b.choirBeatTimer -= beatDur;
    b.choirBeatCount = (b.choirBeatCount ?? 0) + 1;
    beatTriggered = true;
    ctx.audio.playSilverChordSfx(b.phase === 2 ? 0.78 : 0.65);
  }
  b.choirBeatPhase = Math.max(0, Math.min(1, b.choirBeatTimer / beatDur));

  // Optional Poison Sabers DoT on the choir cables (helpful, never required)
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
        setStatusBanner(b, 'FASE 2 · CODA · MELCHOR CORTA LOS CABLES', 2.8);
        ctx.audio.setBossPhase(2);
        ctx.audio.playFrostCrackSfx();
      } else if (defeatedNow) {
        b.move = 'mcBroken';
        b.moveStage = 'active';
        b.koTimer = 2.6;
        b.choirBrokenFlash = 1.0;
        ctx.audio.playFrostCrackSfx();
        ctx.audio.playLullabyMotif(2);
      }
    }
  }

  // Update expanding silver sound rings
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
      if (
        !cut.hitPlayer &&
        !p.dashTimer &&
        Math.abs(dist - cut.radius) <= cut.bandHalfWidth + 8
      ) {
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

  // Update Phase 2 Frost Pools ("charcos de escarcha") — one side at a time so the opposite side stays safe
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

  // Update Melchor climbing hydraulic tower to cut cables & open dramatic 4.5s vulnerability windows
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
        m.vulnTimer = 4.5;
        b.choirShieldOpen = true;
        setStatusBanner(b, '¡CABLE CORTADO · GOLPEA LOS AROS!', 3.0);
        ctx.audio.playFrostCrackSfx();
        ctx.burstParticles(m.x, m.y - 28, 22, '#ffe5a0', 240, 110, 'spark');
        ctx.emitHud();
      }
    }
  }

  // Update active Berceuse lullaby pull (escaped by slashing twice — gives bonus vulnerability stun!)
  if (b.choirBerceuseActive) {
    b.choirBerceuseProgress = (b.choirBerceuseProgress ?? 0) + dt * 0.36;
    b.choirBerceuseRing = { x: pcx, y: pcy - 6 };
    const pullDir = Math.sign(cx - pcx);
    p.vx += pullDir * 195 * dt;
    if ((b.choirBerceuseProgress ?? 0) >= 1) {
      b.choirBerceuseActive = false;
      b.choirBerceuseProgress = 0;
      b.choirBerceuseHits = 0;
      b.choirBerceuseRing = null;
      if (applyDamageToPlayer(p, 1)) {
        ctx.damageTaken++;
        ctx.audio.playPlayerHurt();
        ctx.audio.playLullabyMotif(2);
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.55);
        ctx.handlePlayerPostHit();
      }
    }
  } else {
    b.choirBerceuseRing = null;
  }

  // Boss move sequencer with clear Telegraph → Active → Recovery rhythm
  b.moveTimer -= dt;
  switch (b.move) {
    case 'mcIdle': {
      b.choirChargeRing = 0;
      if (b.moveTimer <= 0) {
        const wave = b.choirWaveIndex ?? 0;
        b.choirWaveIndex = wave + 1;
        const cycle = wave % 3;
        if (b.phase === 1) {
          if (cycle === 0) {
            b.move = 'mcHalfLullaby';
            b.moveStage = 'windup';
            b.moveTimer = 0.9; // 0.9s anticipation ring charge before launching
          } else if (cycle === 1) {
            b.move = 'mcChordPillars';
            b.moveStage = 'active';
            b.moveTimer = 2.0;
            spawnChordPillarPattern(ctx, b);
          } else {
            b.move = 'mcBerceuse';
            b.moveStage = 'windup';
            b.moveTimer = 2.9;
            setStatusBanner(b, '¡CORTA EL HILO! (ATACA ×2)', 2.4);
          }
        } else {
          if (cycle === 0) {
            b.move = 'mcCodaRings';
            b.moveStage = 'windup';
            b.moveTimer = 0.85;
            // Frost only one side so opposite floor & elevated bridges remain clear
            const side = (b.choirWaveIndex ?? 0) % 2 === 0 ? cx - 410 : cx + 410;
            spawnFrostPool(b, side, 250, 4.0, 1.0);
          } else if (cycle === 1) {
            b.move = 'mcChordPillars';
            b.moveStage = 'active';
            b.moveTimer = 1.9;
            spawnChordPillarPattern(ctx, b);
          } else {
            b.move = 'mcBerceuse';
            b.moveStage = 'windup';
            b.moveTimer = 2.8;
            setStatusBanner(b, '¡CORTA EL HILO! (ATACA ×2)', 2.4);
            if (b.choirMelchor && !b.choirMelchor.cutting && !b.choirShieldOpen) {
              b.choirMelchor.targetY = b.floorY - 255;
              b.choirMelchor.cutting = true;
              b.choirMelchor.cutTimer = 1.3;
              setStatusBanner(b, 'MELCHOR CORTA EL CABLE…', 1.6);
            }
          }
        }
      }
      break;
    }
    case 'mcHalfLullaby': {
      if (b.moveStage === 'windup') {
        b.choirChargeRing = Math.max(0, Math.min(1, 1 - b.moveTimer / 0.9));
        if (b.moveTimer <= 0) {
          b.choirChargeRing = 0;
          b.moveStage = 'active';
          b.moveTimer = 1.65;
          spawnSoundRing(b, cx, b.choirCradleY, 310, 0.35);
          ctx.audio.playSilverChordSfx(0.84);
        }
      } else if (b.moveTimer <= 0) {
        b.move = 'mcIdle';
        b.moveTimer = 1.15;
      }
      break;
    }
    case 'mcChordPillars': {
      b.choirChargeRing = 0;
      if (b.moveTimer <= 0) {
        b.move = 'mcIdle';
        b.moveTimer = b.phase === 2 ? 0.95 : 1.15;
      }
      break;
    }
    case 'mcBerceuse': {
      if (!b.choirBerceuseActive && b.moveStage === 'windup') {
        b.choirBerceuseActive = true;
        b.choirBerceuseProgress = 0;
        b.choirBerceuseHits = 0;
        b.choirBerceuseRing = { x: pcx, y: pcy - 6 };
        ctx.audio.playLullabyMotif(2);
        b.moveStage = 'recover';
      }
      if (b.moveTimer <= 0 || !b.choirBerceuseActive) {
        b.choirBerceuseRing = null;
        b.move = 'mcIdle';
        b.moveTimer = b.choirShieldOpen ? 1.85 : b.phase === 2 ? 0.9 : 1.15;
      }
      break;
    }
    case 'mcCodaTransition': {
      b.choirChargeRing = Math.max(0, Math.min(1, 1 - b.moveTimer / 1.65));
      if (b.choirMelchor) {
        b.choirMelchor.targetY = b.floorY - 255;
      }
      if (b.moveTimer <= 0) {
        b.choirChargeRing = 0;
        spawnSoundRing(b, cx, b.choirCradleY, 340, 0.45);
        spawnFrostPool(b, cx + 410, 250, 4.0, 1.0);
        b.move = 'mcIdle';
        b.moveTimer = 1.25;
        b.moveStage = 'windup';
      }
      break;
    }
    case 'mcCodaRings': {
      if (b.moveStage === 'windup') {
        b.choirChargeRing = Math.max(0, Math.min(1, 1 - b.moveTimer / 0.85));
        if (b.moveTimer <= 0) {
          b.choirChargeRing = 0;
          b.moveStage = 'active';
          b.moveTimer = 2.05;
          spawnSoundRing(b, cx, b.choirCradleY, 335, 0.35);
          ctx.audio.playSilverChordSfx(0.92);
        }
      } else {
        // Launch one staggered second ring with a generous dash/jump gap
        if (beatTriggered && (b.choirBeatCount ?? 0) % 2 === 0 && b.moveTimer > 0.9) {
          spawnSoundRing(b, cx, b.choirCradleY, 325, 0.42);
        }
        if (b.moveTimer <= 0) {
          b.move = 'mcIdle';
          b.moveTimer = 1.05;
        }
      }
      break;
    }
    default: {
      b.move = 'mcIdle';
      b.moveTimer = 1.0;
    }
  }
}
