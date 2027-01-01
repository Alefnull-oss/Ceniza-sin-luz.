import type { CompanionState, Platform, RoomId } from '../types';
import type { ControllerContext } from './types';
import { awardNaureisForKill } from './playerSystem';

export const COMPANION_ROOMS = new Set<RoomId>([
  'dunas_origen',
  'ruina_vigia',
  'puente_costillas',
  'camara_arana',
  'fosa_sal',
  'pasaje_seda',
  'cripta_olvidada',
  'observatorio_roto',
  'santuario_ojos',
  'nido_estelar',
  'osario_cordyceps',
  'invernadero_micelio',
  'umbral_escarlata',
  'cuevas_carmesies',
  'galerias_vetas',
  'cenote_escarlata',
  'acueducto_sangre',
  'ciudad_hormigas',
  'barrio_canales',
  'santuario_hormiguero',
  'casa_termas',
  'cenote_canales_altos',
  'cenote_gruta_verde',
  'bosque_bambu',
  'puertas_bambu',
  'ciudad_bambu',
  'comun_lunar',
  'barrio_cuerdas',
  'taller_hilos',
  'escalera_vigilia',
  'celda_oyentes',
  'ocular_mayor',
  'embarcadero_hundido',
]);

const COMPANION_GRAVITY = 1520;
/** How deep (px) below the water surface the explorer's feet hang while he floats */
const COMPANION_FLOAT_DEPTH = 16;

export function createCompanionState(x: number, y: number): CompanionState {
  return {
    active: true,
    x,
    y,
    vx: 0,
    vy: 0,
    facing: 1,
    legPhase: 0,
    attackTimer: 0,
    attackDuration: 0.42,
    attackCooldown: 0.45,
    attackHitIds: new Set<string>(),
    animTime: 0,
    grounded: true,
    hp: 5,
    maxHp: 5,
    stamina: 100,
    maxStamina: 100,
    action: 'idle',
    actionTimer: 0,
    invulnTimer: 0,
    hitFlashTimer: 0,
    springStretch: 0,
    jumpTargetX: x,
    jumpTargetY: y,
    squashX: 1,
    squashY: 1,
    idleFidgetTimer: 1.8,
    breathPuffTimer: 0.4,
  };
}

export function syncCompanionForRoom(ctx: ControllerContext): void {
  if (!ctx.explorerRecruited || !COMPANION_ROOMS.has(ctx.room.id)) {
    ctx.companion = null;
    return;
  }
  const spawnX = Math.max(56, Math.min(ctx.room.width - 56, ctx.player.x + ctx.player.w / 2 - ctx.player.facing * 72));
  const spawnY = findSupportY(ctx, spawnX, ctx.player.y + ctx.player.h);
  ctx.companion = createCompanionState(spawnX, spawnY);
}

export function restoreCompanion(ctx: ControllerContext): void {
  const comp = ctx.companion;
  if (!comp || !comp.active) return;
  comp.hp = comp.maxHp;
  comp.stamina = comp.maxStamina;
  if (comp.action === 'tired' || comp.action === 'ko' || comp.action === 'hurt') {
    comp.action = 'idle';
    comp.actionTimer = 0;
  }
  ctx.burstParticles(comp.x, comp.y - 36, 12, '#ffd27a', 120, -40, 'soul');
}

export function damageCompanion(ctx: ControllerContext, amount: number, sourceX: number): boolean {
  const comp = ctx.companion;
  if (!comp || !comp.active) return false;
  if (comp.invulnTimer > 0 || comp.action === 'ko') return false;

  comp.hp = Math.max(0, comp.hp - amount);
  comp.invulnTimer = 1.2;
  comp.hitFlashTimer = 0.16;
  comp.attackTimer = 0;
  comp.springStretch = 0;
  comp.squashX = 1.24;
  comp.squashY = 0.78;

  const pushDir = comp.x >= sourceX ? 1 : -1;
  comp.vx = pushDir * 215;
  comp.vy = -240;
  comp.grounded = false;

  ctx.burstParticles(comp.x, comp.y - 34, 9, '#ffd27a', 150, 180, 'spark');
  ctx.burstParticles(comp.x, comp.y - 34, 6, '#efe7d6', 120, 220, 'crack');
  ctx.audio.playHit(false);

  if (comp.hp <= 0) {
    comp.action = 'ko';
    comp.actionTimer = 7.5;
    comp.stamina = 0;
    ctx.audio.playNpcVoice('firstPilgrim', 'surprised');
  } else {
    comp.action = 'hurt';
    comp.actionTimer = 0.36;
  }
  return true;
}

function findSupportY(ctx: ControllerContext, x: number, fallbackY: number): number {
  let bestY = fallbackY;
  let bestDist = 260;
  for (const plat of ctx.room.platforms) {
    if (plat.y <= 60) continue; // skip ceiling
    if (x >= plat.x - 16 && x <= plat.x + plat.w + 16) {
      const dist = Math.abs(plat.y - fallbackY);
      if (plat.y >= fallbackY - 120 && dist < bestDist) {
        bestDist = dist;
        bestY = plat.y;
      }
    }
  }
  return bestY;
}

function findFloorUnder(ctx: ControllerContext, x: number, footY: number): Platform | null {
  let best: Platform | null = null;
  let bestY = Infinity;
  for (const plat of ctx.room.platforms) {
    if (plat.y <= 60) continue;
    if (x >= plat.x - 12 && x <= plat.x + plat.w + 12) {
      if (plat.y >= footY - 14 && plat.y <= footY + 20 && plat.y < bestY) {
        bestY = plat.y;
        best = plat;
      }
    }
  }
  return best;
}

function findSpringTarget(
  ctx: ControllerContext,
  compX: number,
  compY: number,
  goalX: number,
  goalY: number
): { x: number; y: number } {
  // Prefer an intermediate or target platform above compY within reach
  let bestPlat: Platform | null = null;
  let bestScore = Infinity;

  for (const plat of ctx.room.platforms) {
    if (plat.y <= 60) continue;
    if (plat.y >= compY - 26) continue;
    if (plat.y < goalY - 35) continue;
    const heightDiff = compY - plat.y;
    if (heightDiff > 340) continue;

    const clampedX = Math.max(plat.x + 24, Math.min(plat.x + plat.w - 24, goalX));
    const horizDist = Math.abs(clampedX - compX);
    if (horizDist > 420) continue;

    const score = Math.abs(plat.y - goalY) * 1.1 + horizDist * 0.45;
    if (score < bestScore) {
      bestScore = score;
      bestPlat = plat;
    }
  }

  if (bestPlat) {
    return {
      x: Math.max(bestPlat.x + 26, Math.min(bestPlat.x + bestPlat.w - 26, goalX)),
      y: bestPlat.y,
    };
  }
  return {
    x: Math.max(48, Math.min(ctx.room.width - 48, goalX)),
    y: Math.max(90, goalY),
  };
}

export function updateCompanion(ctx: ControllerContext, dt: number): void {
  const comp = ctx.companion;
  if (!comp || !comp.active) return;

  comp.animTime += dt;
  comp.invulnTimer = Math.max(0, comp.invulnTimer - dt);
  comp.hitFlashTimer = Math.max(0, comp.hitFlashTimer - dt);
  comp.attackCooldown = Math.max(0, comp.attackCooldown - dt);
  comp.actionTimer = Math.max(0, comp.actionTimer - dt);
  comp.squashX += (1 - comp.squashX) * Math.min(1, dt * 12);
  comp.squashY += (1 - comp.squashY) * Math.min(1, dt * 12);

  const playerCenterX = ctx.player.x + ctx.player.w / 2;
  const playerFootY = ctx.player.y + ctx.player.h;

  // A body inside a pool below its float line is never "grounded", whatever it was a frame ago
  if (
    !comp.swimming &&
    (ctx.room.waterZones ?? []).some(
      (wz) =>
        comp.x >= wz.x - 10 && comp.x <= wz.x + wz.w + 10 && comp.y > wz.y + COMPANION_FLOAT_DEPTH - 4
    )
  ) {
    comp.grounded = false;
  }

  // Handle downed / KO recovery state
  if (comp.action === 'ko') {
    comp.swimming = false;
    comp.vx *= Math.pow(0.02, dt);
    if (!comp.grounded) {
      comp.vy = Math.min(820, comp.vy + COMPANION_GRAVITY * dt);
      const prevY = comp.y;
      comp.y += comp.vy * dt;
      applyCompanionVerticalLanding(ctx, comp, prevY, false);
    }
    comp.breathPuffTimer -= dt;
    if (comp.breathPuffTimer <= 0) {
      comp.breathPuffTimer = 0.65;
      ctx.spawnParticle(
        comp.x + comp.facing * 8,
        comp.y - 16,
        comp.facing * 12,
        -24,
        2.4,
        0.55,
        '#9c968e',
        -10,
        'dust'
      );
    }
    if (comp.actionTimer <= 0) {
      comp.hp = Math.max(2, Math.ceil(comp.maxHp * 0.6));
      comp.stamina = 65;
      comp.invulnTimer = 1.6;
      comp.action = 'land';
      comp.actionTimer = 0.25;
      comp.squashX = 0.86;
      comp.squashY = 1.16;
      ctx.burstParticles(comp.x, comp.y - 28, 10, '#ffd27a', 130, -35, 'flame');
    }
    return;
  }

  // Handle hurt recoil state
  if (comp.action === 'hurt') {
    comp.swimming = false;
    if (!comp.grounded) {
      comp.vy = Math.min(820, comp.vy + COMPANION_GRAVITY * dt);
    }
    comp.vx *= Math.pow(0.08, dt);
    comp.x = Math.max(48, Math.min(ctx.room.width - 48, comp.x + comp.vx * dt));
    if (!comp.grounded) {
      const prevY = comp.y;
      comp.y += comp.vy * dt;
      applyCompanionVerticalLanding(ctx, comp, prevY, false);
    }
    if (comp.actionTimer <= 0) {
      comp.action = comp.grounded ? 'idle' : 'springJump';
    }
    return;
  }

  // Handle tired / exhausted panting state
  if (comp.action === 'tired') {
    comp.vx *= Math.pow(0.015, dt);
    comp.x = Math.max(48, Math.min(ctx.room.width - 48, comp.x + comp.vx * dt));
    if (!comp.grounded) {
      comp.vy = Math.min(820, comp.vy + COMPANION_GRAVITY * dt);
      const prevY = comp.y;
      comp.y += comp.vy * dt;
      applyCompanionVerticalLanding(ctx, comp, prevY, false);
    }
    comp.stamina = Math.min(comp.maxStamina, comp.stamina + 24 * dt);
    comp.breathPuffTimer -= dt;
    if (comp.breathPuffTimer <= 0) {
      comp.breathPuffTimer = 0.42;
      ctx.spawnParticle(
        comp.x + comp.facing * 14,
        comp.y - 42,
        comp.facing * (18 + Math.random() * 14),
        -22 - Math.random() * 16,
        2.6,
        0.52,
        '#d6d0c8',
        -12,
        'dust'
      );
    }
    if (comp.actionTimer <= 0 && comp.stamina >= 50) {
      comp.action = 'idle';
    }
    return;
  }

  // Choose target: active boss first, else nearest alive enemy within 420px
  let targetX: number | null = null;
  let targetY: number | null = null;
  let targetId: string | null = null;
  let bestDist = 420;

  if (ctx.boss && ctx.boss.active && !ctx.boss.defeated && ctx.boss.move !== 'ko') {
    const bx = ctx.boss.x + ctx.boss.w / 2;
    const by = ctx.boss.y + ctx.boss.h / 2;
    targetX = bx;
    targetY = by;
    targetId = 'boss';
    bestDist = Math.hypot(bx - comp.x, by - (comp.y - 36));
  } else {
    for (const e of ctx.enemies) {
      if (e.state === 'ko' || e.hp <= 0 || e.kind === 'crimsonGate') continue;
      const ex = e.x + e.w / 2;
      const ey = e.y + e.h / 2;
      const d = Math.hypot(ex - comp.x, ey - (comp.y - 32));
      if (d < bestDist) {
        bestDist = d;
        targetX = ex;
        targetY = ey;
        targetId = e.id;
      }
    }
  }

  // Act 2 water: if the pilgrim is swimming the explorer waits for him on the surface, paddling
  const playerWater =
    ctx.room.waterZones?.find(
      (wz) =>
        ctx.player.y + ctx.player.h * 0.5 > wz.y &&
        ctx.player.y < wz.y + wz.h &&
        playerCenterX >= wz.x &&
        playerCenterX <= wz.x + wz.w
    ) ?? null;

  // Decide desired X & Y goal
  let desiredX = playerCenterX - ctx.player.facing * 74;
  let desiredY = playerWater ? playerWater.y + COMPANION_FLOAT_DEPTH : playerFootY;
  if (targetX !== null && targetY !== null && targetId !== null) {
    const side = comp.x <= targetX ? -1 : 1;
    const standOff = targetId === 'boss' ? 112 : 96;
    desiredX = targetX + side * standOff;
    desiredY = targetY + 24;
    comp.facing = targetX >= comp.x ? 1 : -1;
  } else {
    if (Math.abs(playerCenterX - comp.x) > 36) {
      comp.facing = playerCenterX >= comp.x ? 1 : -1;
    } else {
      comp.facing = ctx.player.facing;
    }
  }
  desiredX = Math.max(48, Math.min(ctx.room.width - 48, desiredX));

  // If stuck very far from player (>780px), perform a long spring leap to catch up
  const distToPlayer = Math.hypot(playerCenterX - comp.x, playerFootY - comp.y);
  if (distToPlayer > 780 && playerWater && comp.attackTimer <= 0 && comp.action !== 'coil') {
    // Far behind a swimming pilgrim: paddle up to his side of the surface instead of leaping
    comp.x = Math.max(48, Math.min(ctx.room.width - 48, playerCenterX - ctx.player.facing * 84));
    comp.y = playerWater.y + COMPANION_FLOAT_DEPTH;
    comp.jumpTargetX = comp.x;
    comp.jumpTargetY = comp.y;
    comp.vx = 0;
    comp.vy = 0;
    comp.grounded = false;
  }
  if (distToPlayer > 780 && !playerWater && comp.grounded && comp.attackTimer <= 0 && comp.action !== 'coil') {
    const catchSpot = findSupportY(ctx, playerCenterX - ctx.player.facing * 80, playerFootY);
    comp.x = Math.max(48, Math.min(ctx.room.width - 48, playerCenterX - ctx.player.facing * 180));
    comp.y = catchSpot;
    comp.jumpTargetX = playerCenterX - ctx.player.facing * 64;
    comp.jumpTargetY = catchSpot;
    comp.action = 'coil';
    comp.actionTimer = 0.16;
  }

  // Handle spring-jump coil windup -> launch
  if (comp.action === 'coil') {
    comp.vx *= Math.pow(0.01, dt);
    comp.squashX = 1.2;
    comp.squashY = 0.74;
    comp.springStretch = -0.35;
    if (comp.actionTimer <= 0) {
      const heightGain = Math.max(54, comp.y - comp.jumpTargetY + 46);
      const jumpVy = -Math.min(910, Math.sqrt(2 * COMPANION_GRAVITY * heightGain));
      const estFlight = Math.max(0.38, (-jumpVy * 1.45) / COMPANION_GRAVITY);
      comp.vy = jumpVy;
      comp.vx = Math.max(-360, Math.min(360, (comp.jumpTargetX - comp.x) / (estFlight * 0.75)));
      comp.grounded = false;
      comp.action = 'springJump';
      comp.springStretch = 1.0;
      comp.squashX = 0.74;
      comp.squashY = 1.32;
      comp.stamina = Math.max(0, comp.stamina - 16);
      comp.facing = comp.jumpTargetX >= comp.x ? 1 : -1;
      ctx.audio.playJump(true);
      ctx.burstParticles(comp.x, comp.y - 4, 10, '#ffd27a', 135, 160, 'spark');
      ctx.burstParticles(comp.x, comp.y - 2, 7, '#9c968e', 110, 140, 'dust');
    }
    return;
  }

  // Check if we need a spring jump to reach an elevated player/platform or cross a gap
  const needClimbUp = comp.grounded && comp.attackTimer <= 0 && desiredY < comp.y - 54 && Math.abs(desiredX - comp.x) < 420;
  const stepAheadX = Math.max(48, Math.min(ctx.room.width - 48, comp.x + Math.sign(desiredX - comp.x) * 34));
  const gapAhead =
    comp.grounded &&
    comp.attackTimer <= 0 &&
    Math.abs(desiredX - comp.x) > 48 &&
    findFloorUnder(ctx, stepAheadX, comp.y) === null &&
    desiredY <= comp.y + 30;

  if ((needClimbUp || gapAhead) && comp.stamina >= 12) {
    const target = needClimbUp
      ? findSpringTarget(ctx, comp.x, comp.y, desiredX, desiredY)
      : { x: desiredX, y: findSupportY(ctx, desiredX, comp.y) };
    comp.jumpTargetX = target.x;
    comp.jumpTargetY = target.y;
    comp.action = 'coil';
    comp.actionTimer = 0.18;
    return;
  }

  // Horizontal movement
  const dx = desiredX - comp.x;
  const speed = targetId !== null ? 245 : 225;
  if (comp.grounded) {
    if (Math.abs(dx) > 14 && comp.attackTimer <= 0) {
      comp.vx = Math.sign(dx) * Math.min(speed, Math.abs(dx) * 4.5);
    } else if (comp.attackTimer > 0) {
      comp.vx *= Math.pow(0.04, dt);
    } else {
      comp.vx *= Math.pow(0.015, dt);
    }
  } else {
    // Gentle air control toward jump target or player
    const airGoalX = comp.action === 'springJump' ? comp.jumpTargetX : desiredX;
    const airDx = airGoalX - comp.x;
    const desiredAirVx = Math.max(-320, Math.min(320, airDx * 2.4));
    comp.vx += (desiredAirVx - comp.vx) * Math.min(1, dt * 4.2);
  }

  comp.x += comp.vx * dt;
  comp.x = Math.max(48, Math.min(ctx.room.width - 48, comp.x));

  // Act 2 water: the explorer eases softly into the water and floats with smooth spring-damper buoyancy
  const compWater = ctx.room.waterZones?.find((wz) => comp.x >= wz.x - 10 && comp.x <= wz.x + wz.w + 10) ?? null;
  const compFloatY = compWater ? compWater.y + COMPANION_FLOAT_DEPTH : null;
  if (compWater && compFloatY !== null && comp.y > compFloatY - 4) {
    if (!comp.swimming) {
      // Preserve gentle plunge momentum instead of freezing vy to 0
      comp.vy = Math.max(-60, Math.min(240, comp.vy * 0.45));
      comp.vx *= 0.8;
      if (comp.vy > 45) {
        ctx.audio?.playSplash?.(Math.min(0.75, Math.max(0.28, comp.vy / 260)));
        ctx.burstParticles(comp.x, compWater.y, 7, '#9df2f7', 105, 180, 'spark');
      }
    }
    comp.swimming = true;
    comp.waterSurfaceY = compWater.y;
    comp.grounded = false;
    comp.springStretch = 0;
    const bobbedY = compFloatY + Math.sin(comp.animTime * 2.2) * 1.8;
    // Overdamped buoyancy: smooth sink on entry, calm rise back to rest depth without cork-bouncing out
    const diff = bobbedY - comp.y;
    comp.vy += diff * 14 * dt;
    comp.vy *= Math.pow(0.008, dt);
    if (diff < -18) {
      comp.vy = Math.max(-160, comp.vy);
    } else if (diff < 0 && comp.y <= bobbedY + 4) {
      comp.vy = Math.max(-35, comp.vy);
    }
    comp.y += comp.vy * dt;
    comp.swimBlend = (comp.swimBlend ?? 0) + (1 - (comp.swimBlend ?? 0)) * Math.min(1, dt * 6);
    const targetPitch = Math.max(-0.22, Math.min(0.24, comp.vy * 0.0012 - (comp.vx * comp.facing) * 0.0004));
    comp.swimPitch = (comp.swimPitch ?? 0) + (targetPitch - (comp.swimPitch ?? 0)) * Math.min(1, dt * 5.5);
    comp.legPhase += dt * (2.2 + Math.min(3.5, Math.abs(comp.vx) * 0.025));
    comp.stamina = Math.min(comp.maxStamina, comp.stamina + 10 * dt);
    // (water flow carries the explorer along, gently)
    comp.x += (compWater.flowVx ?? 0) * dt * 0.35;
    comp.x = Math.max(48, Math.min(ctx.room.width - 48, comp.x));
  } else {
    comp.swimming = false;
    comp.swimBlend = (comp.swimBlend ?? 0) * Math.pow(0.02, dt);
    comp.swimPitch = (comp.swimPitch ?? 0) * Math.pow(0.02, dt);
  }

  // Vertical physics & platform grounding
  if (!comp.swimming && comp.grounded) {
    const floorPlat = findFloorUnder(ctx, comp.x, comp.y);
    const shouldDropDown =
      floorPlat?.oneWay && desiredY > comp.y + 72 && Math.abs(desiredX - comp.x) < 160;
    if (!floorPlat || shouldDropDown) {
      comp.grounded = false;
      comp.vy = shouldDropDown ? 80 : 0;
      if (shouldDropDown) comp.y += 14;
    } else {
      comp.y = floorPlat.y;
      comp.vy = 0;
    }
  } else if (!comp.swimming) {
    const prevY = comp.y;
    comp.vy = Math.min(860, comp.vy + COMPANION_GRAVITY * dt);
    comp.y += comp.vy * dt;

    // Smoothly adjust springStretch based on vertical leap velocity
    if (comp.action === 'springJump') {
      const targetStretch = comp.vy < -120 ? 1.0 : comp.vy < 180 ? 0.55 : 0.2;
      comp.springStretch += (targetStretch - comp.springStretch) * Math.min(1, dt * 9);
    } else {
      comp.springStretch = Math.max(0, comp.springStretch - dt * 6);
    }

    const dropPastOneWay = desiredY > comp.y + 65 && comp.vy > 0;
    applyCompanionVerticalLanding(ctx, comp, prevY, dropPastOneWay);
  }

  // Check if stamina depleted -> trigger tired / exhausted state before grounded recovery
  if (comp.stamina <= 0 && comp.grounded && comp.attackTimer <= 0) {
    comp.action = 'tired';
    comp.actionTimer = 2.9;
    return;
  }

  // Stamina drain / recovery
  if (comp.grounded && comp.attackTimer <= 0) {
    if (Math.abs(comp.vx) > 165) {
      comp.stamina = Math.max(0, comp.stamina - 6.5 * dt);
    } else if (Math.abs(comp.vx) > 14) {
      comp.stamina = Math.min(comp.maxStamina, comp.stamina + 9 * dt);
    } else {
      comp.stamina = Math.min(comp.maxStamina, comp.stamina + 22 * dt);
    }
  }

  if (comp.stamina <= 0 && comp.grounded && comp.attackTimer <= 0) {
    comp.action = 'tired';
    comp.actionTimer = 2.9;
    return;
  }

  // Animate 6 spider legs proportional to horizontal travel & idle fidgets
  if (comp.grounded) {
    if (Math.abs(comp.vx) > 14) {
      comp.legPhase += Math.abs(comp.vx) * dt * 0.068;
    } else {
      comp.legPhase += dt * 0.9;
    }
  }

  // Initiate long-reach flaming lamp sweep attack
  if (
    targetX !== null &&
    targetY !== null &&
    comp.attackTimer <= 0 &&
    comp.attackCooldown <= 0 &&
    comp.stamina >= 18 &&
    bestDist < (targetId === 'boss' ? 185 : 148)
  ) {
    comp.attackTimer = comp.attackDuration;
    comp.attackCooldown = targetId === 'boss' ? 1.55 : 1.35;
    comp.attackHitIds.clear();
    comp.facing = targetX >= comp.x ? 1 : -1;
    comp.stamina = Math.max(0, comp.stamina - 24);
    comp.action = 'attack';
    comp.squashX = 1.15;
    comp.squashY = 0.88;
  }

  // Resolve flaming lamp sweep hits mid-swing
  if (comp.attackTimer > 0) {
    comp.attackTimer = Math.max(0, comp.attackTimer - dt);
    comp.action = 'attack';
    const progress = 1 - comp.attackTimer / comp.attackDuration;

    if (progress >= 0.25 && progress <= 0.72) {
      const reachX = comp.x + comp.facing * 76;
      const reachY = comp.y - 44;
      const hitRadius = 86;

      if (Math.random() < 0.7) {
        const ang = (Math.random() - 0.5) * 1.1;
        const px = comp.x + comp.facing * (70 + Math.random() * 52);
        const py = comp.y - 48 + Math.sin(ang) * 44;
        ctx.spawnParticle(
          px,
          py,
          comp.facing * (40 + Math.random() * 90),
          -35 - Math.random() * 50,
          4.5,
          0.32,
          Math.random() < 0.5 ? '#ff7c38' : '#ffd27a',
          -20,
          'flame'
        );
      }

      for (const e of ctx.enemies) {
        if (e.state === 'ko' || e.hp <= 0 || e.kind === 'crimsonGate' || comp.attackHitIds.has(e.id)) continue;
        const ex = e.x + e.w / 2;
        const ey = e.y + e.h / 2;
        if (Math.hypot(ex - reachX, ey - reachY) < hitRadius + Math.max(e.w, e.h) * 0.35) {
          comp.attackHitIds.add(e.id);
          e.hp -= 10;
          e.hitFlashTimer = 0.14;
          e.burnTimer = 3.2;
          e.burnTickTimer = 0.45;
          e.knockVx = comp.facing * 125;
          ctx.burstParticles(ex, ey, 9, '#ff8838', 150, -40, 'flame');
          ctx.spawnParticle(ex, ey, 0, 0, 32, 0.25, '#ffc86a', 0, 'ring');
          if (e.hp <= 0) {
            e.state = 'ko';
            e.koTimer = 0.4;
            ctx.burstParticles(ex, ey, 14, '#efe7d6', 180, 120, 'crack');
            awardNaureisForKill(ctx, e);
          }
        }
      }

      if (
        ctx.boss &&
        ctx.boss.active &&
        !ctx.boss.defeated &&
        ctx.boss.move !== 'ko' &&
        !comp.attackHitIds.has('boss')
      ) {
        const bx = ctx.boss.x + ctx.boss.w / 2;
        const by = ctx.boss.y + ctx.boss.h / 2;
        if (Math.hypot(bx - reachX, by - reachY) < hitRadius + 78) {
          comp.attackHitIds.add('boss');
          ctx.boss.hp = Math.max(0, ctx.boss.hp - 10);
          ctx.boss.hitFlashTimer = 0.12;
          ctx.boss.burnTimer = 3.6;
          ctx.boss.burnTickTimer = 0.5;
          ctx.burstParticles(bx, by, 11, '#ff7d36', 180, -30, 'flame');
          ctx.spawnParticle(bx, by, 0, 0, 46, 0.28, '#ffd27a', 0, 'ring');
          if (ctx.boss.phase === 1 && ctx.boss.hp <= ctx.boss.maxHp * 0.5 && ctx.boss.hp > 0) {
            ctx.boss.phase = 2;
            ctx.boss.crackLevel = 1;
            ctx.boss.move = 'phaseShift';
            ctx.boss.moveStage = 'windup';
            ctx.boss.moveTimer = 1.05;
            ctx.audio.setBossPhase(2);
            ctx.audio.playBossShriek(true);
            ctx.shakeTrauma = 0.65;
          } else if (ctx.boss.hp <= 0) {
            ctx.boss.move = 'ko';
            ctx.boss.koTimer = 2.0;
            ctx.boss.crackLevel = 2;
            ctx.shakeTrauma = 0.9;
            ctx.audio.playBossShriek(true);
          }
        }
      }
    }
  } else if (comp.grounded) {
    if (comp.action === 'land' && comp.actionTimer > 0) {
      // keep landing squash briefly
    } else {
      comp.action = Math.abs(comp.vx) > 16 ? 'walk' : 'idle';
    }
  } else if (comp.swimming) {
    comp.action = 'swim';
  } else if (comp.action !== 'springJump') {
    comp.action = 'springJump';
    comp.springStretch = 0.3;
  }

  // Subtle idle fidget timer when standing still
  if (comp.action === 'idle') {
    comp.idleFidgetTimer -= dt;
    if (comp.idleFidgetTimer <= 0) {
      comp.idleFidgetTimer = 2.2 + Math.random() * 2.5;
      comp.squashY = 1.06;
      comp.squashX = 0.96;
    }
  }
}

function applyCompanionVerticalLanding(
  ctx: ControllerContext,
  comp: CompanionState,
  prevY: number,
  allowDropThroughOneWay: boolean
): void {
  if (comp.vy < 0) return;

  for (const plat of ctx.room.platforms) {
    if (plat.y <= 60) continue;
    if (plat.oneWay && allowDropThroughOneWay) continue;
    if (comp.x >= plat.x - 10 && comp.x <= plat.x + plat.w + 10) {
      if (prevY <= plat.y + 12 && comp.y >= plat.y) {
        comp.y = plat.y;
        comp.vy = 0;
        comp.grounded = true;
        comp.springStretch = 0;
        if (comp.action !== 'ko' && comp.action !== 'hurt' && comp.action !== 'tired') {
          comp.squashX = 1.24;
          comp.squashY = 0.76;
          comp.action = 'land';
          comp.actionTimer = 0.16;
          ctx.burstParticles(comp.x, comp.y, 5, '#8f8984', 90, 140, 'dust');
        }
        return;
      }
    }
  }

  // Safety floor clamp so companion never falls out of the room
  if (comp.y > ctx.room.height - 40) {
    const safeY = findSupportY(ctx, comp.x, ctx.player.y + ctx.player.h);
    comp.y = safeY;
    comp.vy = 0;
    comp.grounded = true;
    comp.springStretch = 0;
    if (comp.action === 'springJump') {
      comp.action = 'land';
      comp.actionTimer = 0.16;
    }
  }
}
