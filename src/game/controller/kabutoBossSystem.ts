import { rectsOverlap } from '../physics';
import type { BossMove, BossState } from '../types';
import type { ControllerContext } from './types';

function spawnKabutoArrow(
  ctx: ControllerContext,
  x: number,
  y: number,
  angle: number,
  speed: number,
  tell: number,
  style: 'arrow' | 'arrowRain' = 'arrow',
  floorY = 740
): void {
  ctx.projectiles.push({
    id: `kb_arr_${ctx.projCounter++}`,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: 10,
    fromBoss: true,
    damage: 1,
    parryable: style === 'arrow',
    life: 4.5,
    maxLife: 4.5,
    color: 'amber',
    style,
    tell,
    angle,
    floorY,
    trail: [],
  });
}

function spawnSpearWave(
  ctx: ControllerContext,
  x: number,
  dir: 1 | -1,
  floorY: number,
  speed = 460
): void {
  ctx.projectiles.push({
    id: `kb_sw_${ctx.projCounter++}`,
    x,
    y: floorY - 34,
    vx: dir * speed,
    vy: 0,
    radius: 22,
    fromBoss: true,
    damage: 1,
    parryable: false,
    life: 2.8,
    maxLife: 2.8,
    color: 'scarlet',
    style: 'spearWave',
    floorY,
    size: 1.0,
    trail: [],
  });
}

function pushAfterimage(b: BossState, alpha = 0.52): void {
  const list = b.afterimages ?? (b.afterimages = []);
  list.push({
    x: b.x,
    y: b.y,
    facing: b.facing,
    alpha,
    weapon: b.weapon ?? 'spear',
    crouch: b.crouch ?? 0,
  });
  if (list.length > 7) list.shift();
}

function updateScarfAndTrails(b: BossState, dt: number): void {
  const pts = b.scarfPoints ?? (b.scarfPoints = Array.from({ length: 8 }, () => ({ x: b.x + b.w * 0.5, y: b.y + 42 })));
  const anchorX = b.x + b.w * 0.5 - b.facing * 12;
  const anchorY = b.y + 44 + (b.crouch ?? 0) * 18 + (b.kneelBlend ?? 0) * 26;
  pts[0].x = anchorX;
  pts[0].y = anchorY;

  const breezeX = -b.facing * 42 + Math.sin(b.animTime * 3.1) * 22;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const cur = pts[i];
    const wave = Math.sin(b.animTime * 8.4 - i * 0.72) * (10 + i * 2.2);
    cur.x += (breezeX - b.vx * 0.16) * dt;
    cur.y += (56 + wave - b.vy * 0.08) * dt;
    const dx = cur.x - prev.x;
    const dy = cur.y - prev.y;
    const dist = Math.hypot(dx, dy) || 1;
    const segLen = 12.5;
    if (dist > segLen) {
      cur.x = prev.x + (dx / dist) * segLen;
      cur.y = prev.y + (dy / dist) * segLen;
    }
  }

  if (b.afterimages && b.afterimages.length > 0) {
    for (let i = b.afterimages.length - 1; i >= 0; i--) {
      b.afterimages[i].alpha -= dt * 2.1;
      if (b.afterimages[i].alpha <= 0) b.afterimages.splice(i, 1);
    }
  }
}

function chooseNextMove(b: BossState, dist: number): BossMove {
  const p2 = b.phase === 2;
  const pool: BossMove[] =
    dist < 220
      ? p2
        ? ['kbSpearSweep', 'kbIronGuard', 'kbPerchArrows', 'kbSpearLunge']
        : ['kbSpearSweep', 'kbSpearLunge', 'kbIronGuard', 'kbBowShot']
      : dist < 440
        ? p2
          ? ['kbSpearLunge', 'kbAerialBarrage', 'kbIronGuard', 'kbPerchArrows']
          : ['kbSpearLunge', 'kbBowShot', 'kbPerchArrows', 'kbIronGuard']
        : p2
          ? ['kbPerchArrows', 'kbAerialBarrage', 'kbSpearLunge', 'kbBowShot']
          : ['kbBowShot', 'kbSpearLunge', 'kbPerchArrows', 'kbIronGuard'];

  const filtered = pool.filter((m) => m !== b.lastMove);
  return filtered[Math.floor(Math.random() * filtered.length)] ?? 'kbSpearLunge';
}

export function triggerKabutoDuel(ctx: ControllerContext): void {
  const b = ctx.boss;
  if (!b || b.kind !== 'kabutoWarden' || b.defeated) return;
  b.active = true;
  b.move = 'kbStalk';
  b.moveStage = 'active';
  b.moveTimer = 0.85;
  b.weapon = 'spear';
  b.invulnerable = false;
  ctx.audio.setMood('beetleBoss');
  ctx.audio.playBambooClack(1.0);
  ctx.audio.playSpearWhoosh();
  ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.35);
  ctx.burstParticles(b.x + b.w * 0.5, b.y + b.h * 0.5, 16, '#f2c272', 180, 120, 'spark');
  ctx.emitHud();
}

export function finishKabutoHonorDuel(ctx: ControllerContext, b: BossState): void {
  b.defeated = true;
  b.yielded = true;
  b.invulnerable = true;
  b.move = 'kbYield';
  b.kneelBlend = 1;
  ctx.bambooBossDefeated = true;
  ctx.naureis += 15;
  ctx.talkedNpcs.add('kurokabu_passed');
  ctx.audio.setMood('bambooForest');
  ctx.audio.playBambooClack(0.92);
  ctx.audio.playCoin();
  ctx.burstParticles(b.x + b.w * 0.5, b.y + 42, 24, '#f2c272', 160, 140, 'spark');
  ctx.activeDialogue = {
    npcId: 'kurokabu_yield',
    name: 'Kurokabu',
    title: 'Custodio de las Puertas del Bambú',
    visual: 'kabutoGuard',
    lines: [
      '¡Basta! Bajo mi lanza, viajero… tienes temple de sobra.',
      'Perdona la dureza. Aquí solo cumplo mi trabajo: si dejo pasar a cualquier infectado furioso, los vecinos pagan el precio.',
      'Veo en tus ojos que no eres ningún loco ni vienes a molestar. Puedes entrar a la Ciudad del Bambú un buen rato.',
      'Toma estos 15 Naureis como muestra de respeto. Que disfrutes el té, la música y el viento entre las cañas.',
    ],
    lineIndex: 0,
  };
  ctx.persistSave();
  ctx.emitHud();
}

export function updateKabutoBoss(ctx: ControllerContext, b: BossState, dt: number): void {
  b.animTime += dt;
  b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);
  b.deflectFlashTimer = Math.max(0, (b.deflectFlashTimer ?? 0) - dt);
  b.displayHp += (b.hp - b.displayHp) * Math.min(1, dt * 4.6);

  // Smooth secondary animation damping
  b.crouch = (b.crouch ?? 0) * Math.exp(-9 * dt);
  b.spearThrust = (b.spearThrust ?? 0) * Math.exp(-11 * dt);
  b.bodyTilt = (b.bodyTilt ?? 0) * Math.exp(-8 * dt);

  updateScarfAndTrails(b, dt);

  if (!b.active) {
    // Wait calmly at the gate for dialogue challenge
    b.weapon = 'spear';
    b.invulnerable = true;
    b.bowDraw = 0;
    return;
  }

  const p = ctx.player;
  const pcx = p.x + p.w * 0.5;
  const pcy = p.y + p.h * 0.5;
  const bcx = b.x + b.w * 0.5;
  const bcy = b.y + b.h * 0.5;
  const dx = pcx - bcx;
  const dist = Math.abs(dx);
  const p2 = b.phase === 2;

  // Non-lethal honor victory sequence
  if (b.move === 'kbYield') {
    b.invulnerable = true;
    b.vx = 0;
    if (b.y + b.h < b.floorY) {
      b.vy += 1500 * dt;
      b.y = Math.min(b.floorY - b.h, b.y + b.vy * dt);
    } else {
      b.vy = 0;
    }
    b.kneelBlend = Math.min(1, (b.kneelBlend ?? 0) + dt * 2.2);
    b.koTimer -= dt;
    if (b.koTimer <= 0 && !b.defeated) {
      finishKabutoHonorDuel(ctx, b);
    }
    return;
  }

  // Contact damage only during active close-range aggressive strikes
  const hurtsOnContact =
    b.move === 'kbSpearLunge' && b.moveStage === 'active' ||
    b.move === 'kbSpearSweep' && b.moveStage === 'active' ||
    b.move === 'kbAerialBarrage' && b.moveStage === 'recover' && Math.abs(b.vy) > 120;

  if (hurtsOnContact && p.invulnTimer <= 0 && p.dashTimer <= 0 && rectsOverlap(p, b)) {
    p.hp = Math.max(0, p.hp - 1);
    p.invulnTimer = 1.05;
    p.hitFlashTimer = 0.2;
    p.vx = Math.sign(dx || b.facing) * 340;
    p.vy = -310;
    ctx.damageTaken += 1;
    ctx.audio.playPlayerHurt();
    ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.55);
    ctx.burstParticles(pcx, pcy, 12, '#efe7d6', 210, 180, 'spark');
    ctx.handlePlayerPostHit();
  }

  // Phase shift flourish (50% HP) — dramatic stance change, invulnerable!
  if (b.move === 'kbPhaseShift' || b.move === 'phaseShift') {
    b.move = 'kbPhaseShift';
    b.invulnerable = true;
    b.vx = 0;
    b.crouch = 0.35 + Math.sin(b.animTime * 16) * 0.1;
    b.moveTimer -= dt;
    if (Math.random() < 0.45) {
      ctx.spawnParticle(
        bcx + (Math.random() - 0.5) * 90,
        b.floorY - 6,
        (Math.random() - 0.5) * 90,
        -120 - Math.random() * 140,
        4.5,
        0.55,
        '#e8a45c',
        -60,
        'spark'
      );
    }
    if (b.moveTimer <= 0) {
      b.move = 'kbAerialBarrage';
      b.lastMove = 'kbAerialBarrage';
      b.moveStage = 'windup';
      b.moveTimer = 0.55;
      b.volleyStep = 0;
      ctx.audio.playBambooClack(1.25);
    }
    return;
  }

  b.moveTimer -= dt;

  switch (b.move) {
    case 'kbIdle':
    case 'kbStalk': {
      b.invulnerable = false;
      b.weapon = 'spear';
      b.bowDraw = 0;
      b.facing = dx >= 0 ? 1 : -1;
      const targetSpd = dist > 260 ? 165 : dist < 130 ? -125 : 75;
      b.vx += (b.facing * targetSpd - b.vx) * Math.min(1, dt * 7);
      b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX, b.x + b.vx * dt));
      b.y = b.floorY - b.h;
      b.legPhase += Math.abs(b.vx) * dt * 0.055 + dt * 2.1;

      if (b.moveTimer <= 0) {
        const next = chooseNextMove(b, dist);
        b.lastMove = next;
        b.move = next;
        b.moveStage = 'windup';
        b.volleyStep = 0;
        b.vx = 0;
        if (next === 'kbSpearLunge') {
          b.moveTimer = p2 ? 0.44 : 0.58;
          b.weapon = 'spear';
          ctx.audio.playBambooClack(1.05);
        } else if (next === 'kbSpearSweep') {
          b.moveTimer = p2 ? 0.36 : 0.48;
          b.weapon = 'spear';
        } else if (next === 'kbBowShot') {
          b.moveTimer = 0.62;
          b.weapon = 'bow';
          ctx.audio.playBowDraw();
        } else if (next === 'kbIronGuard') {
          b.moveTimer = 0.52;
          b.weapon = 'spear';
          b.invulnerable = true;
          ctx.audio.playArmorDeflect(1.0);
        } else if (next === 'kbPerchArrows') {
          b.moveTimer = 0.42;
          b.weapon = 'bow';
          b.invulnerable = true;
          const chooseLeft = pcx > (b.arenaMinX + b.arenaMaxX) * 0.5;
          b.perchX = chooseLeft ? 320 : 1410;
          b.perchY = 500 - b.h;
        } else if (next === 'kbAerialBarrage') {
          b.moveTimer = 0.38;
          b.weapon = 'bow';
          b.invulnerable = true;
        }
      }
      break;
    }

    case 'kbSpearLunge': {
      b.invulnerable = false;
      b.weapon = 'spear';
      if (b.moveStage === 'windup') {
        b.facing = dx >= 0 ? 1 : -1;
        b.crouch = 0.72;
        b.bodyTilt = b.facing * 0.14;
        b.spearThrust = -0.35;
        if (b.moveTimer <= 0) {
          b.moveStage = 'active';
          b.moveTimer = 0.32;
          b.vx = b.facing * (p2 ? 780 : 660);
          ctx.audio.playSpearWhoosh();
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.25);
          ctx.burstParticles(bcx - b.facing * 20, b.floorY - 8, 10, '#d8c9a8', 160, 80, 'dust');
        }
      } else if (b.moveStage === 'active') {
        b.crouch = 0.45;
        b.bodyTilt = b.facing * 0.28;
        b.spearThrust = 1.0;
        b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX, b.x + b.vx * dt));
        if (Math.random() < 0.75) pushAfterimage(b, 0.48);

        // Long spear hitbox ahead of Kurokabu
        const tipBox = {
          x: b.facing > 0 ? b.x + b.w * 0.5 : b.x - 92,
          y: b.y + 38,
          w: b.w * 0.5 + 92,
          h: 42,
        };
        if (p.invulnTimer <= 0 && p.dashTimer <= 0 && rectsOverlap(p, tipBox)) {
          p.hp = Math.max(0, p.hp - 1);
          p.invulnTimer = 1.05;
          p.hitFlashTimer = 0.2;
          p.vx = b.facing * 380;
          p.vy = -260;
          ctx.damageTaken += 1;
          ctx.audio.playPlayerHurt();
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.5);
          ctx.handlePlayerPostHit();
        }
        if (b.moveTimer <= 0) {
          b.moveStage = 'recover';
          b.moveTimer = p2 ? 0.52 : 0.72;
          b.vx = 0;
        }
      } else {
        b.crouch = 0.25;
        if (b.moveTimer <= 0) {
          b.move = 'kbStalk';
          b.moveTimer = p2 ? 0.42 : 0.65;
        }
      }
      break;
    }

    case 'kbSpearSweep': {
      b.invulnerable = false;
      b.weapon = 'spear';
      if (b.moveStage === 'windup') {
        b.facing = dx >= 0 ? 1 : -1;
        b.crouch = 0.58;
        b.bodyTilt = -b.facing * 0.16;
        if (b.moveTimer <= 0) {
          b.moveStage = 'active';
          b.moveTimer = 0.26;
          b.vx = b.facing * 260;
          b.spearThrust = 0.85;
          ctx.audio.playSpearWhoosh();
          spawnSpearWave(ctx, bcx + b.facing * 54, b.facing, b.floorY, p2 ? 490 : 410);
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.32);
        }
      } else if (b.moveStage === 'active') {
        b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX, b.x + b.vx * dt));
        b.bodyTilt = b.facing * 0.24;
        if (Math.random() < 0.5) pushAfterimage(b, 0.4);
        if (b.moveTimer <= 0) {
          b.moveStage = 'recover';
          b.moveTimer = p2 ? 0.48 : 0.68;
          b.vx = 0;
        }
      } else {
        if (b.moveTimer <= 0) {
          b.move = 'kbStalk';
          b.moveTimer = p2 ? 0.38 : 0.6;
        }
      }
      break;
    }

    case 'kbBowShot': {
      // Vulnerable grounded bow shot (nimble backstep, then draw & fire)
      b.invulnerable = false;
      b.weapon = 'bow';
      b.facing = dx >= 0 ? 1 : -1;
      const aimAngle = Math.atan2(pcy - (b.y + 48), pcx - bcx);
      b.aimAngle = aimAngle;
      if (b.moveStage === 'windup') {
        b.bowDraw = Math.min(1, (b.bowDraw ?? 0) + dt * 2.1);
        b.vx = -b.facing * 120;
        b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX, b.x + b.vx * dt));
        b.legPhase += Math.abs(b.vx) * dt * 0.05;
        if (b.moveTimer <= 0) {
          b.moveStage = 'active';
          b.moveTimer = 0.28;
          b.bowDraw = 0;
          ctx.audio.playArrowRelease();
          const spread = p2 ? [-0.14, 0, 0.14] : [0];
          for (const off of spread) {
            spawnKabutoArrow(ctx, bcx + b.facing * 26, b.y + 48, aimAngle + off, p2 ? 640 : 560, 0.28, 'arrow', b.floorY);
          }
          ctx.burstParticles(bcx + b.facing * 26, b.y + 48, 8, '#f2c272', 140, 40, 'spark');
        }
      } else if (b.moveStage === 'active') {
        b.vx = 0;
        if (b.moveTimer <= 0) {
          b.moveStage = 'recover';
          b.moveTimer = p2 ? 0.45 : 0.68;
        }
      } else {
        if (b.moveTimer <= 0) {
          b.move = 'kbStalk';
          b.moveTimer = p2 ? 0.4 : 0.65;
        }
      }
      break;
    }

    case 'kbIronGuard': {
      // DODGE-ONLY INVULNERABLE PHASE: Crossed spear gold guard + sweeping crescent waves!
      b.invulnerable = true;
      b.weapon = 'spear';
      b.facing = dx >= 0 ? 1 : -1;
      b.vx = 0;
      if (b.moveStage === 'windup') {
        b.crouch = 0.45;
        if (b.moveTimer <= 0) {
          b.moveStage = 'active';
          b.moveTimer = p2 ? 1.5 : 1.15;
          b.volleyStep = 0;
        }
      } else if (b.moveStage === 'active') {
        const interval = p2 ? 0.44 : 0.56;
        const expected = Math.floor(((p2 ? 1.5 : 1.15) - b.moveTimer) / interval);
        if (expected >= (b.volleyStep ?? 0)) {
          b.volleyStep = expected + 1;
          ctx.audio.playSpearWhoosh();
          spawnSpearWave(ctx, bcx + 30, 1, b.floorY, p2 ? 470 : 390);
          spawnSpearWave(ctx, bcx - 30, -1, b.floorY, p2 ? 470 : 390);
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.22);
          ctx.burstParticles(bcx, b.floorY - 12, 10, '#f2c272', 180, 90, 'spark');
        }
        if (b.moveTimer <= 0) {
          b.moveStage = 'recover';
          b.moveTimer = 0.62;
          b.invulnerable = false; // Brief punish window right after the guard drops!
        }
      } else {
        b.invulnerable = false;
        if (b.moveTimer <= 0) {
          b.move = 'kbStalk';
          b.moveTimer = 0.55;
        }
      }
      break;
    }

    case 'kbPerchArrows': {
      // DODGE-ONLY INVULNERABLE PHASE: Vaults high to bamboo perch & rains telegraphed arrows!
      b.invulnerable = true;
      b.weapon = 'bow';
      const targetX = b.perchX ?? 320;
      const targetY = b.perchY ?? 500 - b.h;
      if (b.moveStage === 'windup') {
        b.crouch = 0.85;
        if (b.moveTimer <= 0) {
          b.moveStage = 'active';
          b.moveTimer = p2 ? 2.45 : 2.1;
          b.volleyStep = 0;
          ctx.audio.playSpearWhoosh();
          ctx.burstParticles(bcx, b.floorY - 8, 12, '#d8c9a8', 180, 100, 'dust');
        }
      } else if (b.moveStage === 'active') {
        // Smooth vault to high perch
        b.x += (targetX - b.x) * Math.min(1, dt * 8.5);
        b.y += (targetY - b.y) * Math.min(1, dt * 8.5);
        b.facing = dx >= 0 ? 1 : -1;
        b.bowDraw = 0.55 + Math.sin(b.animTime * 9) * 0.35;
        if (Math.hypot(targetX - b.x, targetY - b.y) > 40) pushAfterimage(b, 0.44);

        const elapsed = (p2 ? 2.45 : 2.1) - b.moveTimer;
        const shotInterval = p2 ? 0.58 : 0.72;
        const idx = Math.floor(elapsed / shotInterval);
        if (idx > (b.volleyStep ?? 0) && elapsed > 0.32) {
          b.volleyStep = idx;
          ctx.audio.playArrowRelease();
          const aim = Math.atan2(pcy - (b.y + 44), pcx - (b.x + b.w * 0.5));
          b.aimAngle = aim;
          spawnKabutoArrow(ctx, b.x + b.w * 0.5, b.y + 44, aim, 610, 0.36, 'arrow', b.floorY);
          // Simultaneous sky rain arrow near player!
          const rainX = Math.max(b.arenaMinX + 40, Math.min(b.arenaMaxX - 40, pcx + (Math.random() - 0.5) * 180));
          spawnKabutoArrow(ctx, rainX, 110, Math.PI * 0.5, 580, 0.62, 'arrowRain', b.floorY);
        }

        if (b.moveTimer <= 0) {
          b.moveStage = 'recover';
          b.moveTimer = 0.75;
          b.bowDraw = 0;
          b.weapon = 'spear';
        }
      } else {
        // Plunge gracefully back to ground — opens punish window on landing!
        b.y += (b.floorY - b.h - b.y) * Math.min(1, dt * 9.5);
        b.invulnerable = b.y + b.h < b.floorY - 12;
        if (b.y + b.h >= b.floorY - 12) {
          b.y = b.floorY - b.h;
          b.crouch = 0.55;
        }
        if (b.moveTimer <= 0) {
          b.y = b.floorY - b.h;
          b.invulnerable = false;
          b.move = 'kbStalk';
          b.moveTimer = 0.65;
        }
      }
      break;
    }

    case 'kbAerialBarrage': {
      // DODGE-ONLY INVULNERABLE PHASE: Leaps high across the arena releasing diagonal arrow fans, then plunges!
      b.weapon = 'bow';
      if (b.moveStage === 'windup') {
        b.invulnerable = true;
        b.crouch = 0.9;
        if (b.moveTimer <= 0) {
          b.moveStage = 'active';
          b.moveTimer = 1.65;
          b.volleyStep = 0;
          b.vy = -720;
          b.vx = (pcx > (b.arenaMinX + b.arenaMaxX) * 0.5 ? -1 : 1) * 280;
          ctx.audio.playSpearWhoosh();
        }
      } else if (b.moveStage === 'active') {
        b.invulnerable = true;
        b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX, b.x + b.vx * dt));
        b.y = Math.max(120, b.y + b.vy * dt);
        b.vy += 420 * dt;
        b.facing = dx >= 0 ? 1 : -1;
        b.bowDraw = 0.85;
        pushAfterimage(b, 0.36);

        const elapsed = 1.65 - b.moveTimer;
        const volleyCount = p2 ? 4 : 3;
        const idx = Math.floor(elapsed / 0.36);
        if (idx > (b.volleyStep ?? 0) && idx <= volleyCount) {
          b.volleyStep = idx;
          ctx.audio.playArrowRelease();
          const baseX = b.arenaMinX + 80 + ((idx - 1) / Math.max(1, volleyCount - 1)) * (b.arenaMaxX - b.arenaMinX - 160);
          spawnKabutoArrow(ctx, baseX, 110, Math.PI * 0.5, 620, 0.58, 'arrowRain', b.floorY);
          spawnKabutoArrow(
            ctx,
            b.x + b.w * 0.5,
            b.y + 44,
            Math.atan2(pcy - (b.y + 44), pcx - (b.x + b.w * 0.5)),
            600,
            0.34,
            'arrow',
            b.floorY
          );
        }

        if (b.moveTimer <= 0) {
          b.moveStage = 'recover';
          b.moveTimer = 0.85;
          b.weapon = 'spear';
          b.vx = 0;
          b.vy = 980;
          b.bowDraw = 0;
        }
      } else {
        // Meteor plunge down -> vulnerable recovery!
        if (b.y + b.h < b.floorY) {
          b.y = Math.min(b.floorY - b.h, b.y + b.vy * dt);
          b.bodyTilt = b.facing * 0.35;
          if (b.y + b.h >= b.floorY) {
            b.vy = 0;
            b.crouch = 0.85;
            b.invulnerable = false;
            ctx.audio.playBossSlam();
            ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.55);
            spawnSpearWave(ctx, bcx + 28, 1, b.floorY, 440);
            spawnSpearWave(ctx, bcx - 28, -1, b.floorY, 440);
            ctx.burstParticles(bcx, b.floorY - 8, 18, '#d8c9a8', 220, 120, 'dust');
          }
        } else {
          b.invulnerable = false;
        }
        if (b.moveTimer <= 0) {
          b.move = 'kbStalk';
          b.moveTimer = 0.62;
        }
      }
      break;
    }

    default: {
      b.move = 'kbStalk';
      b.moveTimer = 0.5;
    }
  }
}
