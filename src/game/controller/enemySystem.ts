import { applyDamageToPlayer, rectsOverlap } from '../physics';
import type { BossMove, EnemyState, RoomDef } from '../types';
import { damageCompanion } from './companionSystem';
import type { ControllerContext } from './types';

export function spawnEnemiesForRoom(room: RoomDef): EnemyState[] {
  return room.enemies.map((sp) => {
    const dims =
      sp.kind === 'crawler'
        ? { w: 42, h: 36, hp: 34 }
        : sp.kind === 'moth'
          ? { w: 36, h: 30, hp: 24 }
          : sp.kind === 'weaver'
            ? { w: 36, h: 32, hp: 28 }
            : sp.kind === 'acolyte'
              ? { w: 38, h: 68, hp: 52 }
              : sp.kind === 'chimeWisp'
                ? { w: 34, h: 36, hp: 38 }
                : { w: 32, h: 32, hp: 26 };
    return {
      id: sp.id,
      kind: sp.kind,
      x: sp.x,
      y: sp.y,
      w: dims.w,
      h: dims.h,
      vx: 0,
      vy: 0,
      originX: sp.x,
      originY: sp.y,
      patrolMinX: sp.patrolMinX ?? Math.max(40, sp.x - 180),
      patrolMaxX: sp.patrolMaxX ?? Math.min(room.width - 60, sp.x + 180),
      facing: -1,
      hp: dims.hp,
      maxHp: dims.hp,
      state: 'patrol',
      stateTimer: 1.0,
      hitFlashTimer: 0,
      animTime: Math.random() * 10,
      knockVx: 0,
      knockVy: 0,
      koTimer: 0,
      burnTimer: 0,
      burnTickTimer: 0,
      stunTimer: 0,
    };
  });
}

export function updateEnemies(ctx: ControllerContext, dt: number): void {
  const p = ctx.player;
  const pcx = p.x + p.w / 2;
  const pcy = p.y + p.h / 2;

  for (let i = ctx.enemies.length - 1; i >= 0; i--) {
    const e = ctx.enemies[i];
    e.animTime += dt;
    e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);

    if (e.state === 'ko') {
      e.koTimer -= dt;
      if (e.koTimer <= 0) ctx.enemies.splice(i, 1);
      continue;
    }

    // Burn damage-over-time from El Explorador's lamp flames
    if (e.burnTimer > 0) {
      e.burnTimer = Math.max(0, e.burnTimer - dt);
      e.burnTickTimer -= dt;
      if (Math.random() < 0.38) {
        ctx.spawnParticle(
          e.x + Math.random() * e.w,
          e.y + Math.random() * (e.h * 0.65),
          (Math.random() - 0.5) * 32,
          -65 - Math.random() * 55,
          3.2,
          0.35,
          Math.random() > 0.4 ? '#ff8b38' : '#e0362f',
          -60,
          'flame'
        );
      }
      if (e.burnTickTimer <= 0) {
        e.burnTickTimer = 0.48;
        e.hp -= 4;
        e.hitFlashTimer = 0.05;
        if (e.hp <= 0) {
          ctx.audio.playHit(true);
          ctx.burstParticles(e.x + e.w / 2, e.y + e.h / 2, 14, '#ff8b38', 180, -40, 'flame');
          e.state = 'ko';
          e.koTimer = 0.35;
          continue;
        }
      }
    }

    e.knockVx *= Math.exp(-10 * dt);
    if ((e.stunTimer ?? 0) > 0) {
      e.stunTimer = Math.max(0, (e.stunTimer ?? 0) - dt);
      e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + e.knockVx * dt));
      if (Math.random() < 0.16) {
        ctx.spawnParticle(
          e.x + e.w * 0.5 + (Math.random() - 0.5) * e.w,
          e.y + Math.random() * e.h,
          (Math.random() - 0.5) * 18,
          -36 - Math.random() * 24,
          2.6,
          0.32,
          '#dcebff',
          0,
          'spark'
        );
      }
      continue;
    }

    const ecx = e.x + e.w / 2;
    const ecy = e.y + e.h / 2;
    const dx = pcx - ecx;
    const dy = pcy - ecy;
    const dist = Math.hypot(dx, dy);

    if (e.kind === 'crawler') {
      if (e.state === 'patrol') {
        e.vx = e.facing * 86;
        e.x += (e.vx + e.knockVx) * dt;
        if (e.x <= e.patrolMinX) e.facing = 1;
        if (e.x >= e.patrolMaxX) e.facing = -1;
        if (Math.abs(dx) < 280 && Math.abs(dy) < 60 && Math.sign(dx) === e.facing) {
          e.state = 'telegraph';
          e.stateTimer = 0.45;
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'attack';
          e.stateTimer = 0.62;
        }
      } else if (e.state === 'attack') {
        e.vx = e.facing * 285;
        e.x += (e.vx + e.knockVx) * dt;
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x));
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = 0.55;
        }
      } else {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) e.state = 'patrol';
      }
    } else if (e.kind === 'moth') {
      if (e.state === 'patrol') {
        e.x = e.originX + Math.sin(e.animTime * 1.1) * 90 + e.knockVx * 0.2;
        e.y = e.originY + Math.cos(e.animTime * 2.1) * 28;
        if (dist < 320) {
          e.state = 'telegraph';
          e.stateTimer = 0.5;
        }
      } else if (e.state === 'telegraph') {
        e.y -= 18 * dt;
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          const len = Math.max(1, Math.hypot(dx, dy));
          e.vx = (dx / len) * 270;
          e.vy = (dy / len) * 220;
          e.state = 'attack';
          e.stateTimer = 0.72;
        }
      } else if (e.state === 'attack') {
        e.x += (e.vx + e.knockVx) * dt;
        e.y += e.vy * dt;
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = 0.7;
        }
      } else {
        e.x += (e.originX - e.x) * dt * 2;
        e.y += (e.originY - e.y) * dt * 2;
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) e.state = 'patrol';
      }
    } else if (e.kind === 'weaver') {
      e.facing = dx >= 0 ? 1 : -1;
      if (e.state === 'patrol') {
        e.x += (Math.sin(e.animTime * 2.2) * 95 + e.knockVx) * dt;
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x));
        e.stateTimer -= dt;
        if (dist < 310 && e.stateTimer <= 0) {
          e.state = 'telegraph';
          e.stateTimer = 0.42;
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.vx = e.facing * 240;
          e.vy = -420;
          e.state = 'attack';
        }
      } else if (e.state === 'attack') {
        e.vy += 1200 * dt;
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + e.vx * dt));
        e.y += e.vy * dt;
        if (e.y >= e.originY) {
          e.y = e.originY;
          e.vy = 0;
          e.state = 'recover';
          e.stateTimer = 0.65;
        }
      } else {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'patrol';
          e.stateTimer = 0.9;
        }
      }
    } else if (e.kind === 'sentinel') {
      e.y = e.originY + Math.sin(e.animTime * 1.6) * 14;
      if (e.state === 'patrol') {
        e.stateTimer -= dt;
        if (dist < 480 && e.stateTimer <= 0) {
          e.state = 'telegraph';
          e.stateTimer = 0.68;
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          const len = Math.max(1, Math.hypot(dx, dy));
          ctx.projectiles.push({
            id: `proj_${++ctx.projCounter}`,
            x: ecx,
            y: ecy,
            vx: (dx / len) * 235,
            vy: (dy / len) * 235,
            radius: 9,
            fromBoss: false,
            parryable: true,
            life: 3.2,
            maxLife: 3.2,
            color: 'silver',
          });
          e.state = 'patrol';
          e.stateTimer = 2.4;
        }
      }
    } else if (e.kind === 'acolyte') {
      if (e.state === 'patrol') {
        e.vx = e.facing * 102;
        e.x += (e.vx + e.knockVx) * dt;
        if (e.x <= e.patrolMinX) e.facing = 1;
        if (e.x >= e.patrolMaxX) e.facing = -1;
        if (Math.abs(dx) < 330 && Math.abs(dy) < 110) {
          e.facing = dx >= 0 ? 1 : -1;
          e.state = 'telegraph';
          e.stateTimer = 0.56;
        }
      } else if (e.state === 'telegraph') {
        e.facing = dx >= 0 ? 1 : -1;
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + e.knockVx * dt));
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          ctx.audio.playHammerClang(0.42);
          e.state = 'attack';
          e.stateTimer = 0.42;
        }
      } else if (e.state === 'attack') {
        e.vx = e.facing * 350;
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + (e.vx + e.knockVx) * dt));
        if (Math.random() < 0.45) {
          ctx.spawnParticle(ecx, e.y + e.h - 6, -e.facing * 75, -35, 3, 0.25, '#dce6f8', 120, 'spark');
        }
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = 0.68;
        }
      } else {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) e.state = 'patrol';
      }
    } else if (e.kind === 'chimeWisp') {
      e.x = e.originX + Math.sin(e.animTime * 1.45) * 68 + e.knockVx * 0.16;
      e.y = e.originY + Math.cos(e.animTime * 2.2) * 22;
      if (e.state === 'patrol') {
        e.stateTimer -= dt;
        if (dist < 460 && e.stateTimer <= 0) {
          e.state = 'telegraph';
          e.stateTimer = 0.68;
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          const len = Math.max(1, Math.hypot(dx, dy));
          ctx.audio.playSacredBell(1.55, 0.34);
          ctx.projectiles.push({
            id: `cw_${++ctx.projCounter}`,
            x: ecx,
            y: ecy,
            vx: (dx / len) * 255,
            vy: (dy / len) * 255,
            radius: 10,
            fromBoss: false,
            parryable: true,
            life: 3.1,
            maxLife: 3.1,
            color: 'silver',
          });
          e.state = 'patrol';
          e.stateTimer = 2.55;
        }
      }
    }

    if (rectsOverlap(p, e) && applyDamageToPlayer(p, 1)) {
      ctx.damageTaken++;
      ctx.audio.playPlayerHurt();
      ctx.shakeTrauma = 0.55;
      ctx.hitstopTimer = 0.05;
      p.vx = Math.sign(pcx - ecx || 1) * 280;
      p.vy = -300;
      ctx.handlePlayerPostHit();
    }

    if (ctx.companion && ctx.companion.active) {
      const compRect = { x: ctx.companion.x - 16, y: ctx.companion.y - 54, w: 32, h: 54 };
      if (rectsOverlap(compRect, e)) {
        damageCompanion(ctx, 1, ecx);
      }
    }
  }
}

export function updateBoss(ctx: ControllerContext, dt: number): void {
  const b = ctx.boss;
  if (!b || b.defeated) return;
  if (b.kind === 'bellKnight') {
    updateBellKnightBoss(ctx, b, dt);
    return;
  }
  b.animTime += dt;
  b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);
  b.displayHp += (b.hp - b.displayHp) * Math.min(1, dt * 4.2);

  const p = ctx.player;
  const pcx = p.x + p.w / 2;

  if (!b.active) {
    if (pcx > 340) {
      b.active = true;
      ctx.audio.playBossShriek(false);
      ctx.shakeTrauma = 0.45;
      ctx.emitHud();
    }
    return;
  }

  if (b.move === 'ko') {
    b.koTimer -= dt;
    if (Math.random() < 0.75) {
      ctx.spawnParticle(
        b.x + Math.random() * b.w,
        b.y + Math.random() * b.h,
        (Math.random() - 0.5) * 60,
        -110 - Math.random() * 90,
        3.5,
        0.9,
        '#efe7d6',
        -20,
        'silk'
      );
    }
    if (b.koTimer <= 0) {
      b.defeated = true;
      ctx.bossDefeated = true;
      ctx.audio.playDiscovery();
      ctx.burstParticles(b.x + b.w / 2, b.y + b.h / 2, 34, '#efe7d6', 240, -60, 'soul');
      ctx.persistSave();
      ctx.emitHud();
    }
    return;
  }

  // Burn damage-over-time from El Explorador's lamp flames
  if (b.burnTimer > 0) {
    b.burnTimer = Math.max(0, b.burnTimer - dt);
    b.burnTickTimer -= dt;
    if (Math.random() < 0.55) {
      ctx.spawnParticle(
        b.x + 16 + Math.random() * (b.w - 32),
        b.y + 16 + Math.random() * (b.h * 0.55),
        (Math.random() - 0.5) * 42,
        -85 - Math.random() * 65,
        4.2,
        0.4,
        Math.random() > 0.35 ? '#ff9442' : '#d62839',
        -75,
        'flame'
      );
    }
    if (b.burnTickTimer <= 0) {
      b.burnTickTimer = 0.52;
      b.hp = Math.max(0, b.hp - 5);
      b.hitFlashTimer = 0.04;
      if (b.phase === 1 && b.hp <= b.maxHp * 0.5 && b.hp > 0) {
        b.phase = 2;
        b.crackLevel = 1;
        b.move = 'phaseShift';
        b.moveStage = 'windup';
        b.moveTimer = 1.2;
        ctx.audio.setBossPhase(2);
        ctx.audio.playBossShriek(true);
      } else if (b.hp <= 0) {
        b.move = 'ko';
        b.moveStage = 'active';
        b.koTimer = 1.9;
        b.crackLevel = 2;
        ctx.audio.playBossShriek(true);
        ctx.audio.setMood('sanctuary');
      }
      ctx.emitHud();
    }
  }

  b.legPhase += dt * (Math.abs(b.vx) > 20 ? 10.2 : 3.0);
  b.mouthOpen = Math.max(0, b.mouthOpen - dt * 2.2);
  const bcx = b.x + b.w / 2;
  const speedMult = b.phase === 2 ? 1.14 : 1.0;

  if (b.move === 'idle' || b.move === 'stalk') {
    b.facing = pcx >= bcx ? 1 : -1;
    b.vx = b.facing * 72 * speedMult;
    b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x + b.vx * dt));
    b.moveTimer -= dt;
    if (b.moveTimer <= 0) {
      const pool: BossMove[] =
        b.phase === 2 ? ['lunge', 'vaultSlam', 'silkBarrage', 'ceilingDrop'] : ['lunge', 'vaultSlam', 'silkBarrage'];
      const options = pool.filter((m) => m !== b.lastMove);
      const next = options[Math.floor(Math.random() * options.length)];
      b.move = next;
      b.lastMove = next;
      b.moveStage = 'windup';
      if (next === 'lunge') {
        b.moveTimer = 0.78;
        ctx.audio.playBossShriek(false);
      } else if (next === 'vaultSlam') {
        b.moveTimer = 0.68;
        b.moveTargetX = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, p.x - 44));
      } else if (next === 'silkBarrage') {
        b.moveTimer = 0.82;
        b.mouthOpen = 1;
        ctx.audio.playBossShriek(b.phase === 2);
      } else {
        b.moveTimer = 0.76;
        b.moveTargetX = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, p.x - 48));
      }
    }
  } else if (b.move === 'phaseShift') {
    b.vx = 0;
    b.mouthOpen = 1;
    b.moveTimer -= dt;
    if (b.moveTimer <= 0) {
      b.move = 'silkBarrage';
      b.moveStage = 'active';
      b.moveTimer = 1.05;
      spawnBossSilkBarrage(ctx, 4);
    }
  } else if (b.move === 'lunge') {
    if (b.moveStage === 'windup') {
      b.facing = pcx >= bcx ? 1 : -1;
      b.vx = 0;
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.moveStage = 'active';
        b.moveTimer = 0.54;
        b.vx = b.facing * 395 * speedMult;
      }
    } else if (b.moveStage === 'active') {
      b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x + b.vx * dt));
      if (Math.random() < 0.6) {
        ctx.spawnParticle(bcx, b.floorY - 4, -b.facing * 80, -50, 4, 0.35, '#8f222e', 180, 'dust');
      }
      b.moveTimer -= dt;
      if (b.moveTimer <= 0 || b.x <= b.arenaMinX + 4 || b.x >= b.arenaMaxX - b.w - 4) {
        b.moveStage = 'recover';
        b.moveTimer = 0.96;
        b.vx = 0;
      }
    } else {
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.move = 'stalk';
        b.moveTimer = 1.35 / speedMult;
      }
    }
  } else if (b.move === 'vaultSlam' || b.move === 'ceilingDrop') {
    if (b.moveStage === 'windup') {
      b.vx = 0;
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.moveStage = 'active';
        b.vy = b.move === 'ceilingDrop' ? -760 : -680;
        b.moveTimer = 1.15;
      }
    } else if (b.moveStage === 'active') {
      b.moveTargetX = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.moveTargetX + (p.x - 44 - b.moveTargetX) * dt * 1.7));
      b.x += (b.moveTargetX - b.x) * Math.min(1, dt * 3.8);
      b.vy += 1720 * dt;
      b.y += b.vy * dt;
      if (b.y + b.h >= b.floorY) {
        b.y = b.floorY - b.h;
        b.vy = 0;
        ctx.audio.playBossSlam();
        ctx.shakeTrauma = 0.56;
        ctx.burstParticles(bcx, b.floorY - 6, 16, '#a32436', 220, 260, 'dust');
        spawnShockwavePair(ctx, bcx, b.floorY - 18);
        b.moveStage = 'recover';
        b.moveTimer = 1.05;
      }
    } else {
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.move = 'stalk';
        b.moveTimer = 1.4 / speedMult;
      }
    }
  } else if (b.move === 'silkBarrage') {
    b.vx = 0;
    b.mouthOpen = 1;
    if (b.moveStage === 'windup') {
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.moveStage = 'active';
        b.moveTimer = 1.05;
        spawnBossSilkBarrage(ctx, b.phase === 2 ? 4 : 2);
      }
    } else {
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.move = 'stalk';
        b.moveTimer = 1.45 / speedMult;
      }
    }
  }

  const bossHitRect = { x: b.x + 18, y: b.y + 20, w: b.w - 36, h: b.h - 28 };
  if (rectsOverlap(p, bossHitRect) && applyDamageToPlayer(p, 1)) {
    ctx.damageTaken++;
    ctx.audio.playPlayerHurt();
    ctx.shakeTrauma = 0.52;
    ctx.hitstopTimer = 0.05;
    p.vx = Math.sign(pcx - bcx || 1) * 300;
    p.vy = -300;
    ctx.handlePlayerPostHit();
  }

  if (ctx.companion && ctx.companion.active && b.moveStage === 'active') {
    const compRect = { x: ctx.companion.x - 16, y: ctx.companion.y - 54, w: 32, h: 54 };
    if (rectsOverlap(compRect, bossHitRect)) {
      damageCompanion(ctx, 1, bcx);
    }
  }
}

export function spawnBossSilkBarrage(ctx: ControllerContext, count: number): void {
  if (!ctx.boss) return;
  const cx = ctx.boss.x + ctx.boss.w / 2;
  const cy = ctx.boss.y + 42;
  const p = ctx.player;
  const baseAngle = Math.atan2(p.y - cy, p.x - cx);
  const spread = 0.34;
  for (let i = 0; i < count; i++) {
    const offset = (i - (count - 1) / 2) * spread;
    const spd = 205 + (i % 2) * 28;
    ctx.projectiles.push({
      id: `bproj_${++ctx.projCounter}`,
      x: cx,
      y: cy,
      vx: Math.cos(baseAngle + offset) * spd,
      vy: Math.sin(baseAngle + offset) * spd,
      radius: 9.5,
      fromBoss: true,
      parryable: true,
      life: 3.4,
      maxLife: 3.4,
      color: 'scarlet',
    });
  }
}

export function spawnShockwavePair(ctx: ControllerContext, cx: number, y: number): void {
  [-1, 1].forEach((dir) => {
    ctx.projectiles.push({
      id: `sw_${++ctx.projCounter}`,
      x: cx + dir * 48,
      y,
      vx: dir * 245,
      vy: 0,
      radius: 10.5,
      fromBoss: true,
      parryable: true,
      life: 2.4,
      maxLife: 2.4,
      color: 'scarlet',
    });
  });
}

export function updateProjectiles(ctx: ControllerContext, dt: number): void {
  const p = ctx.player;
  for (let i = ctx.projectiles.length - 1; i >= 0; i--) {
    const pr = ctx.projectiles[i];
    pr.life -= dt;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;

    if (pr.life <= 0 || pr.x < -40 || pr.x > ctx.room.width + 40 || pr.y > ctx.room.height + 40) {
      ctx.projectiles.splice(i, 1);
      continue;
    }

    const prRect = { x: pr.x - pr.radius, y: pr.y - pr.radius, w: pr.radius * 2, h: pr.radius * 2 };
    if (rectsOverlap(p, prRect) && applyDamageToPlayer(p, 1)) {
      ctx.damageTaken++;
      ctx.audio.playPlayerHurt();
      ctx.shakeTrauma = 0.52;
      ctx.hitstopTimer = 0.045;
      ctx.projectiles.splice(i, 1);
      ctx.handlePlayerPostHit();
    } else if (ctx.companion && ctx.companion.active) {
      const compRect = { x: ctx.companion.x - 16, y: ctx.companion.y - 54, w: 32, h: 54 };
      if (rectsOverlap(compRect, prRect) && damageCompanion(ctx, 1, pr.x)) {
        ctx.projectiles.splice(i, 1);
      }
    }
  }
}

function spawnBellShockwaves(ctx: ControllerContext, cx: number, y: number, speed = 320, color: 'silver' | 'amber' = 'silver'): void {
  [-1, 1].forEach((dir) => {
    ctx.projectiles.push({
      id: `bsw_${++ctx.projCounter}`,
      x: cx + dir * 48,
      y,
      vx: dir * speed,
      vy: 0,
      radius: 12.5,
      fromBoss: true,
      parryable: true,
      life: 2.8,
      maxLife: 2.8,
      color,
    });
  });
}

function spawnResonantRing(ctx: ControllerContext, cx: number, cy: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count - Math.PI * 0.5;
    const spd = 250;
    ctx.projectiles.push({
      id: `ring_${++ctx.projCounter}`,
      x: cx,
      y: cy,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      radius: 10.5,
      fromBoss: true,
      parryable: true,
      life: 3.1,
      maxLife: 3.1,
      color: i % 2 === 0 ? 'silver' : 'ivory',
    });
  }
}

function spawnBellquake(ctx: ControllerContext, minX: number, maxX: number, count: number): void {
  const span = maxX - minX - 120;
  for (let i = 0; i < count; i++) {
    const x = minX + 60 + (span / Math.max(1, count - 1)) * i + (Math.random() - 0.5) * 44;
    ctx.projectiles.push({
      id: `quake_${++ctx.projCounter}`,
      x,
      y: 70 + (i % 2) * 32,
      vx: 0,
      vy: 310 + Math.random() * 55,
      radius: 11,
      fromBoss: true,
      parryable: true,
      life: 3.0,
      maxLife: 3.0,
      color: 'amber',
    });
  }
}

function updateBellKnightBoss(ctx: ControllerContext, b: ControllerContext['boss'], dt: number): void {
  if (!b) return;
  b.animTime += dt;
  b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);
  b.displayHp += (b.hp - b.displayHp) * Math.min(1, dt * 4.5);
  b.bellRingCooldown = Math.max(0, (b.bellRingCooldown ?? 0) - dt);

  const p = ctx.player;
  const pcx = p.x + p.w / 2;

  if (!b.active) {
    if (pcx > 300) {
      if (!ctx.towerBossIntroSeen) {
        ctx.triggerTowerBossIntro();
        return;
      }
      b.active = true;
      ctx.audio.playHammerClang(1.0);
      ctx.shakeTrauma = 0.6;
      ctx.emitHud();
    }
    return;
  }

  if (b.move === 'ko') {
    b.koTimer -= dt;
    b.hammerAngle = 1.3;
    if (Math.random() < 0.72) {
      ctx.spawnParticle(
        b.x + Math.random() * b.w,
        b.y + Math.random() * b.h,
        (Math.random() - 0.5) * 140,
        -110 - Math.random() * 140,
        4.2,
        0.95,
        Math.random() > 0.35 ? '#eef4ff' : '#ffe2ab',
        40,
        'seed'
      );
    }
    if (b.koTimer <= 0) {
      b.defeated = true;
      ctx.towerBossDefeated = true;
      ctx.audio.setMood('tower');
      ctx.audio.playDiscovery();
      ctx.burstParticles(b.x + b.w / 2, b.y + b.h / 2, 42, '#eef4ff', 280, -40, 'spark');
      ctx.persistSave();
      ctx.emitHud();
    }
    return;
  }

  // Burn DOT from El Explorador's lamp
  if (b.burnTimer > 0) {
    b.burnTimer = Math.max(0, b.burnTimer - dt);
    b.burnTickTimer -= dt;
    if (b.burnTickTimer <= 0) {
      b.burnTickTimer = 0.52;
      b.hp = Math.max(0, b.hp - 5);
      b.hitFlashTimer = 0.04;
      if (b.phase === 1 && b.hp <= b.maxHp * 0.5 && b.hp > 0) {
        b.phase = 2;
        b.crackLevel = 1;
        b.move = 'phaseShift';
        b.moveStage = 'windup';
        b.moveTimer = 1.15;
        ctx.audio.setBossPhase(2);
        ctx.audio.playSacredBell(0.72, 1.0);
      } else if (b.hp <= 0) {
        b.move = 'ko';
        b.moveStage = 'active';
        b.koTimer = 3.0;
        b.crackLevel = 2;
        ctx.audio.playInfantCry();
        ctx.audio.setMood('tower');
      }
      ctx.emitHud();
    }
  }

  // Sacred Bell stun freeze window (gives tactical counterplay!)
  if ((b.stunTimer ?? 0) > 0) {
    b.stunTimer = Math.max(0, (b.stunTimer ?? 0) - dt);
    b.vx = 0;
    b.hammerAngle = 0.35;
    if (Math.random() < 0.25) {
      ctx.spawnParticle(
        b.x + b.w * 0.5 + (Math.random() - 0.5) * b.w,
        b.y + Math.random() * b.h,
        (Math.random() - 0.5) * 40,
        -60,
        3.2,
        0.35,
        '#d8ecff',
        0,
        'spark'
      );
    }
    return;
  }

  b.legPhase += dt * (Math.abs(b.vx) > 25 ? 8.8 : 2.2);
  const bcx = b.x + b.w / 2;
  const speedMult = b.phase === 2 ? 1.24 : 1.0;

  if (b.move === 'idle' || b.move === 'stalk') {
    b.facing = pcx >= bcx ? 1 : -1;
    b.vx = b.facing * 124 * speedMult;
    b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x + b.vx * dt));
    b.hammerAngle = -0.45 + Math.sin(b.animTime * 4) * 0.08;
    b.moveTimer -= dt;
    if (b.moveTimer <= 0) {
      const pool: BossMove[] =
        b.phase === 2
          ? ['bellCleave', 'leapToll', 'resonantRing', 'chainCombo', 'doubleToll', 'bellquake']
          : ['bellCleave', 'leapToll', 'resonantRing', 'chainCombo'];
      const options = pool.filter((m) => m !== b.lastMove);
      const next = options[Math.floor(Math.random() * options.length)];
      b.move = next;
      b.lastMove = next;
      b.moveStage = 'windup';
      b.comboStep = 0;

      if (next === 'bellCleave') {
        b.moveTimer = 0.58 / speedMult;
        b.hammerAngle = -1.65;
        ctx.audio.playSacredBell(0.88, 0.55);
      } else if (next === 'leapToll' || next === 'doubleToll') {
        b.moveTimer = 0.52 / speedMult;
        b.hammerAngle = -1.45;
        b.moveTargetX = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, p.x - 36));
      } else if (next === 'resonantRing') {
        b.moveTimer = 0.72 / speedMult;
        b.hammerAngle = -0.05;
      } else if (next === 'chainCombo') {
        b.moveTimer = 0.48 / speedMult;
        b.hammerAngle = -1.7;
      } else {
        b.moveTimer = 0.75 / speedMult;
        b.hammerAngle = 0.0;
        ctx.audio.playSacredBell(0.66, 0.9);
      }
    }
  } else if (b.move === 'phaseShift') {
    b.vx = 0;
    b.hammerAngle = -0.1 + Math.sin(b.animTime * 24) * 0.14;
    b.moveTimer -= dt;
    if (b.moveTimer <= 0) {
      ctx.audio.playHammerClang(1.0);
      ctx.shakeTrauma = 0.85;
      spawnResonantRing(ctx, bcx, b.y + 44, 8);
      spawnBellShockwaves(ctx, bcx, b.floorY - 22, 360, 'amber');
      b.move = 'stalk';
      b.moveTimer = 0.65;
    }
  } else if (b.move === 'bellCleave') {
    if (b.moveStage === 'windup') {
      b.facing = pcx >= bcx ? 1 : -1;
      b.vx = 0;
      b.hammerAngle = -1.65;
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.moveStage = 'active';
        b.moveTimer = 0.44;
        b.vx = b.facing * 510 * speedMult;
        b.hammerAngle = 1.12;
        ctx.audio.playHammerClang(0.95);
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.55);
        spawnBellShockwaves(ctx, bcx + b.facing * 42, b.floorY - 22, 330 * speedMult, b.phase === 2 ? 'amber' : 'silver');
      }
    } else if (b.moveStage === 'active') {
      b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x + b.vx * dt));
      b.moveTimer -= dt;
      if (b.moveTimer <= 0 || b.x <= b.arenaMinX + 4 || b.x >= b.arenaMaxX - b.w - 4) {
        b.moveStage = 'recover';
        b.moveTimer = 0.62 / speedMult;
        b.vx = 0;
      }
    } else {
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.move = 'stalk';
        b.moveTimer = 0.82 / speedMult;
      }
    }
  } else if (b.move === 'chainCombo') {
    if (b.moveStage === 'windup') {
      b.facing = pcx >= bcx ? 1 : -1;
      b.vx = 0;
      b.hammerAngle = -1.7;
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.moveStage = 'active';
        b.moveTimer = 0.36;
        b.vx = b.facing * 540 * speedMult;
        b.hammerAngle = 1.18;
        ctx.audio.playHammerClang(0.9);
      }
    } else if (b.moveStage === 'active') {
      b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x + b.vx * dt));
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        if ((b.comboStep ?? 0) === 0) {
          b.comboStep = 1;
          b.facing = pcx >= bcx ? 1 : -1;
          b.moveStage = 'windup';
          b.moveTimer = 0.34 / speedMult;
          b.hammerAngle = -1.65;
        } else {
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.58);
          spawnBellShockwaves(ctx, bcx, b.floorY - 22, 340 * speedMult, 'silver');
          b.moveStage = 'recover';
          b.moveTimer = 0.72 / speedMult;
          b.vx = 0;
        }
      }
    } else {
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.move = 'stalk';
        b.moveTimer = 0.8 / speedMult;
      }
    }
  } else if (b.move === 'leapToll' || b.move === 'doubleToll') {
    if (b.moveStage === 'windup') {
      b.vx = 0;
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.moveStage = 'active';
        b.vy = -820;
        b.hammerAngle = -0.35;
      }
    } else if (b.moveStage === 'active') {
      b.moveTargetX = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.moveTargetX + (p.x - 36 - b.moveTargetX) * dt * 2.4));
      b.x += (b.moveTargetX - b.x) * Math.min(1, dt * 4.5);
      b.vy += 1960 * dt;
      b.y += b.vy * dt;
      if (b.y + b.h >= b.floorY) {
        b.y = b.floorY - b.h;
        b.vy = 0;
        b.hammerAngle = 1.25;
        ctx.audio.playHammerClang(1.0);
        ctx.audio.playBossSlam();
        ctx.shakeTrauma = 0.72;
        ctx.burstParticles(bcx, b.floorY - 6, 22, '#dce8ff', 280, 240, 'spark');
        spawnBellShockwaves(ctx, bcx, b.floorY - 22, 345 * speedMult, b.phase === 2 ? 'amber' : 'silver');
        if (b.move === 'doubleToll' && (b.comboStep ?? 0) === 0) {
          b.comboStep = 1;
          b.moveStage = 'windup';
          b.moveTimer = 0.28;
          b.moveTargetX = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, p.x - 36));
        } else {
          b.moveStage = 'recover';
          b.moveTimer = 0.7 / speedMult;
        }
      }
    } else {
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.move = 'stalk';
        b.moveTimer = 0.8 / speedMult;
      }
    }
  } else if (b.move === 'resonantRing') {
    b.vx = 0;
    if (b.moveStage === 'windup') {
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.moveStage = 'active';
        b.moveTimer = 0.65;
        ctx.audio.playSacredBell(0.75, 0.9);
        ctx.shakeTrauma = 0.5;
        spawnResonantRing(ctx, bcx, b.y + 42, b.phase === 2 ? 8 : 5);
      }
    } else {
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.move = 'stalk';
        b.moveTimer = 0.82 / speedMult;
      }
    }
  } else if (b.move === 'bellquake') {
    b.vx = 0;
    if (b.moveStage === 'windup') {
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.moveStage = 'active';
        b.moveTimer = 0.95;
        ctx.audio.playHammerClang(1.0);
        ctx.shakeTrauma = 0.78;
        spawnBellquake(ctx, b.arenaMinX, b.arenaMaxX, 7);
      }
    } else {
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.move = 'stalk';
        b.moveTimer = 0.9 / speedMult;
      }
    }
  }

  const bossHitRect = { x: b.x + 16, y: b.y + 18, w: b.w - 32, h: b.h - 24 };
  if (rectsOverlap(p, bossHitRect) && applyDamageToPlayer(p, 1)) {
    ctx.damageTaken++;
    ctx.audio.playPlayerHurt();
    ctx.shakeTrauma = 0.6;
    ctx.hitstopTimer = 0.055;
    p.vx = Math.sign(pcx - bcx || 1) * 320;
    p.vy = -310;
    ctx.handlePlayerPostHit();
  }

  if (ctx.companion && ctx.companion.active && b.moveStage === 'active') {
    const compRect = { x: ctx.companion.x - 16, y: ctx.companion.y - 54, w: 32, h: 54 };
    if (rectsOverlap(compRect, bossHitRect)) {
      damageCompanion(ctx, 1, bcx);
    }
  }
}
