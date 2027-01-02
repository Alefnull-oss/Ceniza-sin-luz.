import { applyDamageToPlayer, damageBoss, rectsOverlap } from '../physics';
import type { BossMove, EnemyState, RoomDef } from '../types';
import { damageCompanion } from './companionSystem';
import { updateKabutoBoss } from './kabutoBossSystem';
import { updateMistClouds, updateMistFleaBoss } from './mistFleaBossSystem';
import { damageMoonChoirNode, updateMoonChoirBoss } from './moonChoirBossSystem';
import { damageSovereign, getSovereignBodyRect, getSovereignSphere, updateSovereignBoss } from './sovereignBossSystem';
import { applyHarkenbellFactionEffect, awardNaureisForKill, spawnEnemyDeathBurst } from './playerSystem';
import type { ControllerContext } from './types';

/** How deep (px) a cenoteSkimmer's body sits below the water surface while swimming */
const SKIMMER_SUBMERGED = 10;

export function spawnEnemiesForRoom(room: RoomDef, crimsonGateExploded = false): EnemyState[] {
  return room.enemies
    .filter((sp) => !(sp.kind === 'crimsonGate' && crimsonGateExploded))
    .map((sp) => {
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
                  : sp.kind === 'crimsonGate'
                    ? { w: 68, h: 158, hp: 999 }
                    : sp.kind === 'crimsonBrute'
                      ? { w: 54, h: 72, hp: 66 }
                      : sp.kind === 'antZealot'
                        ? { w: 40, h: 58, hp: 46 }
                        : sp.kind === 'shieldAnt'
                          ? { w: 50, h: 66, hp: 58 }
                          : sp.kind === 'crystalMite'
                            ? { w: 30, h: 24, hp: 22 }
                            : sp.kind === 'cenoteSkimmer'
                              ? { w: 44, h: 30, hp: 32 }
                              : sp.kind === 'crystalScarab'
                                ? { w: 46, h: 44, hp: 60 }
                                : sp.kind === 'moonAcolyte'
                                  ? { w: 40, h: 58, hp: 48 }
                                  : sp.kind === 'loomAutomaton'
                                    ? { w: 42, h: 34, hp: 50 }
                                    : sp.kind === 'tuningMoth'
                                      ? { w: 40, h: 32, hp: 38 }
                                      : sp.kind === 'prismaticSentinel'
                                        ? { w: 48, h: 46, hp: 64 }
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
        frenzyCharges: 0,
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
    e.frenzyTimer = Math.max(0, (e.frenzyTimer ?? 0) - dt);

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
    if ((e.poisonTimer ?? 0) > 0) {
      e.poisonTimer = Math.max(0, (e.poisonTimer ?? 0) - dt);
      e.poisonTickTimer = (e.poisonTickTimer ?? 0) + dt;
      if (e.poisonTickTimer >= 0.55) {
        e.poisonTickTimer = 0;
        e.hp -= 4;
        e.hitFlashTimer = 0.05;
        ctx.burstParticles(e.x + e.w * 0.5, e.y + e.h * 0.45, 5, '#4be38f', 95, -40, 'silk');
        if (e.hp <= 0) {
          e.state = 'ko';
          e.koTimer = 0.35;
          spawnEnemyDeathBurst(ctx, e);
          awardNaureisForKill(ctx, e);
          continue;
        }
      }
    }
    if ((e.stunTimer ?? 0) > 0) {
      e.stunTimer = Math.max(0, (e.stunTimer ?? 0) - dt);
      e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + e.knockVx * dt));
      if (e.kind === 'tuningMoth') {
        // Stunned tuning moths drop heavily onto the lower walkway so the player can punish them!
        e.y = Math.min(e.originY + 125, e.y + 165 * dt);
      }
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

    const isCrimson =
      e.kind === 'crawler' ||
      e.kind === 'moth' ||
      e.kind === 'weaver' ||
      e.kind === 'sentinel' ||
      e.kind === 'crimsonGate' ||
      e.kind === 'crimsonBrute' ||
      e.kind === 'antZealot' ||
      e.kind === 'shieldAnt' ||
      e.kind === 'crystalMite' ||
      e.kind === 'crystalScarab';
    const frenzied = isCrimson && (e.frenzyTimer ?? 0) > 0;
    const aiDt = frenzied ? dt * 1.65 : dt;
    if (frenzied && Math.random() < 0.25) {
      ctx.spawnParticle(
        e.x + Math.random() * e.w,
        e.y + Math.random() * e.h,
        (Math.random() - 0.5) * 90,
        -60 - Math.random() * 50,
        2.6,
        0.24,
        '#ff3b4e',
        0,
        'spark'
      );
    }

    const ecx = e.x + e.w / 2;
    const ecy = e.y + e.h / 2;
    const dx = pcx - ecx;
    const dy = pcy - ecy;
    const dist = Math.hypot(dx, dy);

    if (e.kind === 'crawler') {
      if (e.state === 'patrol') {
        e.vx = e.facing * (frenzied ? 155 : 86);
        e.x += (e.vx + e.knockVx) * dt;
        if (e.x <= e.patrolMinX) e.facing = 1;
        if (e.x >= e.patrolMaxX) e.facing = -1;
        if (Math.abs(dx) < (frenzied ? 380 : 280) && Math.abs(dy) < 68 && (frenzied || Math.sign(dx) === e.facing)) {
          if (frenzied) e.facing = dx >= 0 ? 1 : -1;
          e.state = 'telegraph';
          e.stateTimer = frenzied ? 0.24 : 0.45;
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) {
          e.state = 'attack';
          e.stateTimer = frenzied ? 0.72 : 0.62;
        }
      } else if (e.state === 'attack') {
        e.vx = e.facing * (frenzied ? 395 : 285);
        e.x += (e.vx + e.knockVx) * dt;
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x));
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = frenzied ? 0.28 : 0.55;
        }
      } else {
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) e.state = 'patrol';
      }
    } else if (e.kind === 'moth') {
      if (e.state === 'patrol') {
        e.x = e.originX + Math.sin(e.animTime * (frenzied ? 1.85 : 1.1)) * 90 + e.knockVx * 0.2;
        e.y = e.originY + Math.cos(e.animTime * (frenzied ? 3.2 : 2.1)) * 28;
        if (dist < (frenzied ? 420 : 320)) {
          e.state = 'telegraph';
          e.stateTimer = frenzied ? 0.26 : 0.5;
        }
      } else if (e.state === 'telegraph') {
        e.y -= 18 * dt;
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) {
          const len = Math.max(1, Math.hypot(dx, dy));
          e.vx = (dx / len) * (frenzied ? 360 : 270);
          e.vy = (dy / len) * (frenzied ? 290 : 220);
          e.state = 'attack';
          e.stateTimer = 0.72;
        }
      } else if (e.state === 'attack') {
        e.x += (e.vx + e.knockVx) * dt;
        e.y += e.vy * dt;
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = frenzied ? 0.35 : 0.7;
        }
      } else {
        e.x += (e.originX - e.x) * aiDt * 2;
        e.y += (e.originY - e.y) * aiDt * 2;
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) e.state = 'patrol';
      }
    } else if (e.kind === 'weaver') {
      e.facing = dx >= 0 ? 1 : -1;
      if (e.state === 'patrol') {
        e.x += (Math.sin(e.animTime * (frenzied ? 3.4 : 2.2)) * (frenzied ? 140 : 95) + e.knockVx) * dt;
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x));
        e.stateTimer -= aiDt;
        if (dist < (frenzied ? 410 : 310) && e.stateTimer <= 0) {
          e.state = 'telegraph';
          e.stateTimer = frenzied ? 0.22 : 0.42;
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) {
          e.vx = e.facing * (frenzied ? 320 : 240);
          e.vy = frenzied ? -470 : -420;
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
          e.stateTimer = frenzied ? 0.3 : 0.65;
        }
      } else {
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) {
          e.state = 'patrol';
          e.stateTimer = frenzied ? 0.45 : 0.9;
        }
      }
    } else if (e.kind === 'sentinel') {
      e.y = e.originY + Math.sin(e.animTime * (frenzied ? 3.1 : 1.6)) * 14;
      if (e.state === 'patrol') {
        e.stateTimer -= aiDt;
        if (dist < (frenzied ? 560 : 480) && e.stateTimer <= 0) {
          e.state = 'telegraph';
          e.stateTimer = frenzied ? 0.36 : 0.68;
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) {
          const len = Math.max(1, Math.hypot(dx, dy));
          ctx.projectiles.push({
            id: `proj_${++ctx.projCounter}`,
            x: ecx,
            y: ecy,
            vx: (dx / len) * (frenzied ? 305 : 235),
            vy: (dy / len) * (frenzied ? 305 : 235),
            radius: 9,
            fromBoss: false,
            parryable: true,
            life: 3.2,
            maxLife: 3.2,
            color: frenzied ? 'scarlet' : 'silver',
          });
          e.state = 'patrol';
          e.stateTimer = frenzied ? 1.15 : 2.4;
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
    } else if (e.kind === 'crimsonGate') {
      // Plugs the doorway solidly, pulsing faster and leaking crimson vapor as charges mount
      const charges = e.frenzyCharges ?? 0;
      e.facing = -1;
      e.x = e.originX;
      e.y = e.originY;
      if (charges > 0 && Math.random() < 0.14 * charges) {
        ctx.spawnParticle(
          ecx + (Math.random() - 0.5) * e.w * 0.7,
          ecy + (Math.random() - 0.5) * e.h * 0.7,
          (Math.random() - 0.5) * 85,
          -60 - Math.random() * 70,
          3.2,
          0.32,
          charges >= 2 ? '#ff3b4e' : '#c9333f',
          -20,
          'spark'
        );
      }
    } else if (e.kind === 'crimsonBrute') {
      if (e.state === 'patrol') {
        e.vx = e.facing * (frenzied ? 132 : 76);
        e.x += (e.vx + e.knockVx * 0.45) * dt;
        if (e.x <= e.patrolMinX) e.facing = 1;
        if (e.x >= e.patrolMaxX) e.facing = -1;
        if (Math.abs(dx) < (frenzied ? 390 : 300) && Math.abs(dy) < 95) {
          e.facing = dx >= 0 ? 1 : -1;
          e.state = 'telegraph';
          e.stateTimer = frenzied ? 0.34 : 0.62;
        }
      } else if (e.state === 'telegraph') {
        e.facing = dx >= 0 ? 1 : -1;
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) {
          ctx.audio.playBossSlam();
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.25);
          e.state = 'attack';
          e.stateTimer = frenzied ? 0.58 : 0.5;
        }
      } else if (e.state === 'attack') {
        e.vx = e.facing * (frenzied ? 375 : 275);
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + (e.vx + e.knockVx * 0.35) * dt));
        if (Math.random() < 0.42) {
          ctx.spawnParticle(ecx, e.y + e.h - 4, -e.facing * 80, -35, 3.2, 0.26, '#ff4d5a', 140, 'spark');
        }
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          // Signature: the charge ends in a slam that sends two low crystal waves racing along the floor
          e.state = 'recover';
          e.stateTimer = frenzied ? 0.36 : 0.72;
          for (const dir of [-1, 1] as const) {
            ctx.projectiles.push({
              id: `brute_${dir}_${++ctx.projCounter}`,
              x: ecx + dir * 20,
              y: e.y + e.h - 20,
              vx: dir * (frenzied ? 250 : 190),
              vy: 0,
              radius: 12,
              fromBoss: true,
              parryable: true,
              life: 1.05,
              maxLife: 1.05,
              color: 'scarlet',
              style: 'wave',
              size: 0.62,
              floorY: e.y + e.h,
            });
          }
          ctx.audio.playBossSlam();
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.22);
          ctx.burstParticles(ecx, e.y + e.h - 4, 12, '#ff4d5a', 160, 110, 'dust');
        }
      } else {
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) e.state = 'patrol';
      }
    } else if (e.kind === 'antZealot') {
      e.facing = dx >= 0 ? 1 : -1;
      if (e.state === 'patrol') {
        e.vx = (Math.sin(e.animTime * (frenzied ? 2.6 : 1.5)) * 75);
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + (e.vx + e.knockVx) * dt));
        e.stateTimer -= aiDt;
        if (dist < (frenzied ? 460 : 370) && e.stateTimer <= 0) {
          e.state = 'telegraph';
          e.stateTimer = frenzied ? 0.28 : 0.54;
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) {
          // Signature: the staff clicks and sheds a 3-shard fan of veta glass (narrow spread, all parryable)
          const len = Math.max(1, Math.hypot(dx, dy));
          const speed = frenzied ? 290 : 225;
          const base = Math.atan2(dy, dx);
          for (const off of [-0.21, 0, 0.21]) {
            ctx.projectiles.push({
              id: `az_${++ctx.projCounter}`,
              x: ecx,
              y: ecy - 8,
              vx: Math.cos(base + off) * speed,
              vy: Math.sin(base + off) * speed,
              radius: frenzied ? 8 : 7,
              fromBoss: false,
              parryable: true,
              life: 2.4,
              maxLife: 2.4,
              color: 'scarlet',
            });
          }
          ctx.audio.playHammerClang(0.28);
          e.state = 'recover';
          e.stateTimer = frenzied ? 0.55 : 1.25;
        }
      } else {
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) e.state = 'patrol';
      }
    } else if (e.kind === 'shieldAnt') {
      // Heavy phalanx ant: turns slowly and keeps its carapace shield facing the player
      if (e.state === 'patrol') {
        e.vx = e.facing * (frenzied ? 98 : 54);
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + (e.vx + e.knockVx * 0.35) * dt));
        if (e.x <= e.patrolMinX) e.facing = 1;
        if (e.x >= e.patrolMaxX) e.facing = -1;
        if (Math.abs(dx) < (frenzied ? 340 : 250) && Math.abs(dy) < 90) {
          e.facing = dx >= 0 ? 1 : -1;
          e.state = 'telegraph';
          e.stateTimer = frenzied ? 0.38 : 0.72;
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) {
          e.state = 'attack';
          e.stateTimer = 0.42;
        }
      } else if (e.state === 'attack') {
        e.vx = e.facing * (frenzied ? 245 : 185);
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + (e.vx + e.knockVx * 0.25) * dt));
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = frenzied ? 0.42 : 0.85;
        }
      } else {
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) {
          e.facing = dx >= 0 ? 1 : -1;
          e.state = 'patrol';
        }
      }
    } else if (e.kind === 'crystalMite') {
      // Fast erratic leaping beetle that darts in short bursts across rock ledges
      if (e.state === 'patrol') {
        e.vx = e.facing * (frenzied ? 185 : 118);
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + (e.vx + e.knockVx) * dt));
        if (e.x <= e.patrolMinX) e.facing = 1;
        if (e.x >= e.patrolMaxX) e.facing = -1;
        if (Math.abs(dx) < (frenzied ? 310 : 230) && Math.abs(dy) < 90) {
          e.facing = dx >= 0 ? 1 : -1;
          e.state = 'telegraph';
          e.stateTimer = frenzied ? 0.2 : 0.36;
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) {
          e.state = 'attack';
          e.stateTimer = 0.42;
          e.vy = -245;
        }
      } else if (e.state === 'attack') {
        e.vx = e.facing * (frenzied ? 320 : 240);
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + e.vx * dt));
        e.vy += 680 * dt;
        e.y += e.vy * dt;
        if (e.y >= e.originY) {
          e.y = e.originY;
          e.vy = 0;
          e.state = 'recover';
          e.stateTimer = frenzied ? 0.26 : 0.52;
        }
        e.stateTimer -= dt;
      } else {
        e.y = Math.min(e.originY, e.y + Math.max(0, e.vy) * dt);
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) e.state = 'patrol';
      }
    } else if (e.kind === 'cenoteSkimmer') {
      // Aquatic iridescent skimmer: swims on the water surface (body half-submerged, wake ripples)
      // and spits slow arcing spores. Over dry ground it falls back to a graceful hover.
      const hoverX = Math.sin(e.animTime * 1.15 + e.originX * 0.01) * 140;
      const targetX = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.originX + hoverX));
      const skimmerCx = e.x + e.w * 0.5;
      const surface = (ctx.room.waterZones ?? []).find(
        (wz) =>
          skimmerCx >= wz.x &&
          skimmerCx <= wz.x + wz.w &&
          Math.abs(wz.y - (e.originY + e.h - SKIMMER_SUBMERGED)) < 90
      );
      if (surface) {
        e.swimSurfaceY = surface.y;
      } else {
        e.swimSurfaceY = undefined;
      }
      const targetBlend = surface ? 1 : 0;
      e.swimBlend = (e.swimBlend ?? targetBlend) + (targetBlend - (e.swimBlend ?? targetBlend)) * Math.min(1, dt * 4.5);
      const targetPitch = surface
        ? e.state === 'telegraph'
          ? -0.24
          : Math.sin(e.animTime * 2.0) * 0.05 - 0.03
        : Math.sin(e.animTime * 1.8) * 0.04;
      e.swimPitch = (e.swimPitch ?? targetPitch) + (targetPitch - (e.swimPitch ?? targetPitch)) * Math.min(1, dt * 5.0);
      const targetY = surface
        ? surface.y - e.h + SKIMMER_SUBMERGED + Math.sin(e.animTime * 2.1) * 2.6
        : e.originY + Math.sin(e.animTime * 2.2) * 20;
      e.x += (targetX - e.x) * Math.min(1, dt * 1.9) + e.knockVx * dt;
      e.y += (targetY - e.y) * Math.min(1, dt * 2.2);
      e.facing = dx >= 0 ? 1 : -1;
      e.stateTimer -= dt;
      if (e.state === 'patrol' && dist < 410 && e.stateTimer <= 0) {
        e.state = 'telegraph';
        e.stateTimer = 0.52;
      } else if (e.state === 'telegraph' && e.stateTimer <= 0) {
        const len = Math.max(1, Math.hypot(dx, dy));
        ctx.projectiles.push({
          id: `sk_${++ctx.projCounter}`,
          x: ecx,
          y: ecy + 8,
          vx: (dx / len) * 205,
          vy: (dy / len) * 205 - 70,
          radius: 7.5,
          fromBoss: false,
          parryable: true,
          life: 2.9,
          maxLife: 2.9,
          color: 'silver',
        });
        e.state = 'patrol';
        e.stateTimer = 2.1;
      }
    } else if (e.kind === 'crystalScarab') {
      // Rolling crystal scarab: a faceted boulder that charges in a straight line, rebounds off its patrol
      // bounds twice and then cracks open, dizzy — soft underside exposed (double damage while recovering).
      const spdMult = frenzied ? 1.5 : 1;
      if (e.state === 'patrol') {
        e.vx = e.facing * 42 * spdMult;
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + (e.vx + e.knockVx * 0.4) * dt));
        if (e.x <= e.patrolMinX) e.facing = 1;
        if (e.x >= e.patrolMaxX) e.facing = -1;
        e.stateTimer -= aiDt;
        if (Math.abs(dx) < 300 && Math.abs(dy) < 70 && e.stateTimer <= 0) {
          e.facing = dx >= 0 ? 1 : -1;
          e.state = 'telegraph';
          e.stateTimer = frenzied ? 0.3 : 0.5;
        }
      } else if (e.state === 'telegraph') {
        e.vx = 0;
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) {
          e.state = 'attack';
          e.stateTimer = frenzied ? 1.8 : 2.4;
          e.bounceCount = 0;
          ctx.audio.playHammerClang(0.3);
        }
      } else if (e.state === 'attack') {
        e.vx = e.facing * 250 * spdMult;
        e.x += (e.vx + e.knockVx * 0.2) * dt;
        if (Math.random() < 0.5) {
          ctx.spawnParticle(ecx - e.facing * 14, e.y + e.h - 4, -e.facing * 60, -40 - Math.random() * 40, 2.6, 0.28, '#ff6b5c', 90, 'spark');
        }
        if (e.x <= e.patrolMinX || e.x >= e.patrolMaxX) {
          e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x));
          e.bounceCount = (e.bounceCount ?? 0) + 1;
          if (e.bounceCount >= 2) {
            e.state = 'recover';
            e.stateTimer = frenzied ? 0.8 : 1.5;
            ctx.audio.playWallCrack(true);
            ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.2);
            ctx.burstParticles(ecx, e.y + e.h - 6, 10, '#ff4b5e', 150, 120, 'spark');
          } else {
            e.facing = e.facing === 1 ? -1 : 1;
          }
        }
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = 1.2;
        }
      } else {
        e.vx = 0;
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) {
          e.state = 'patrol';
          e.stateTimer = 1.4;
        }
      }
    } else if (e.kind === 'moonAcolyte') {
      // Lunar convert guarding the threshold: marks the floor under the player, then a column of
      // projected moonlight falls there (telegraphed, unparryable — step out of the disc).
      e.facing = dx >= 0 ? 1 : -1;
      if (e.state === 'patrol') {
        e.vx = Math.sin(e.animTime * 1.6) * 38;
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + (e.vx + e.knockVx) * dt));
        e.stateTimer -= aiDt;
        if (dist < 430 && e.stateTimer <= 0) {
          e.state = 'telegraph';
          e.stateTimer = frenzied ? 0.32 : 0.58;
        }
      } else if (e.state === 'telegraph') {
        e.vx = 0;
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) {
          ctx.projectiles.push({
            id: `moon_${++ctx.projCounter}`,
            x: p.x + p.w / 2,
            y: e.y + e.h - 115,
            vx: 0,
            vy: 0,
            radius: 14,
            fromBoss: true,
            parryable: false,
            life: 1.15,
            maxLife: 1.15,
            color: 'pale',
            style: 'pillar',
            tell: 0.45,
            size: 1,
            floorY: e.y + e.h,
          });
          ctx.audio.playSacredBell(1.35, 0.5);
          e.state = 'recover';
          e.stateTimer = frenzied ? 1.0 : 1.9;
        }
      } else {
        e.stateTimer -= aiDt;
        if (e.stateTimer <= 0) {
          e.state = 'patrol';
          e.stateTimer = 1.2;
        }
      }
    } else if (e.kind === 'loomAutomaton') {
      // Mechanical weaver spider: plants an anchor stake, vaults backward stretching a taut cuttable
      // silver tripwire across the floor, slingshots across, and leaves a live ankle-snare unless slashed!
      e.cutTetherCooldown = Math.max(0, (e.cutTetherCooldown ?? 0) - dt);
      if ((e.snareTimer ?? 0) > 0) {
        e.snareTimer = Math.max(0, (e.snareTimer ?? 0) - dt);
        if (e.tetherActive && e.tetherX !== undefined && e.tetherY !== undefined) {
          // Check ankle proximity along the stretched wire segment between anchor stake & automaton
          const ax = e.tetherX;
          const ay = e.tetherY;
          const bx = ecx;
          const by = ecy;
          const abx = bx - ax;
          const aby = by - ay;
          const abLenSq = Math.max(1, abx * abx + aby * aby);
          const u = Math.max(0, Math.min(1, ((pcx - ax) * abx + (p.y + p.h - 6 - ay) * aby) / abLenSq));
          const cx = ax + abx * u;
          const cy = ay + aby * u;
          if (Math.hypot(pcx - cx, p.y + p.h - 6 - cy) < 20) {
            p.vx *= 0.72;
          }
        }
      }
      if (e.state === 'patrol') {
        e.tetherActive = false;
        e.vx = e.facing * 64;
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + (e.vx + e.knockVx) * dt));
        if (e.x <= e.patrolMinX) e.facing = 1;
        if (e.x >= e.patrolMaxX) e.facing = -1;
        e.stateTimer -= dt;
        if (Math.abs(dx) < 310 && Math.abs(dy) < 82 && e.stateTimer <= 0 && (e.cutTetherCooldown ?? 0) <= 0) {
          e.facing = dx >= 0 ? 1 : -1;
          e.tetherX = ecx;
          e.tetherY = e.y + e.h - 7;
          e.tetherActive = true;
          e.state = 'telegraph';
          e.stateTimer = 0.64;
          ctx.audio.playSilverChordSfx(0.95);
        }
      } else if (e.state === 'telegraph') {
        // Spring backward while paying out glowing silver tripwire
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x - e.facing * 115 * dt));
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'attack';
          e.stateTimer = 0.32;
          e.snareTimer = 1.65;
          ctx.audio.playSilverChordSfx(1.28);
          ctx.burstParticles(ecx, ecy, 6, '#b8e8ff', 140, -30, 'spark');
        }
      } else if (e.state === 'attack') {
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + e.facing * 355 * dt));
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = 1.05;
        }
      } else {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.tetherActive = false;
          e.state = 'patrol';
          e.stateTimer = 1.15;
        }
      }
    } else if (e.kind === 'tuningMoth') {
      // Agile acoustic resonance moth: weaves in Lissajous figure-eights with natural banking tilt,
      // firing twin converging sonic crescent blades or executing a curved aerial swoop.
      e.facing = dx >= 0 ? 1 : -1;
      const prevX = e.x;
      if (e.state === 'patrol') {
        const hoverX = Math.sin(e.animTime * 1.45 + e.originX * 0.015) * 115;
        const hoverY = Math.sin(e.animTime * 2.9 + e.originX * 0.02) * 28;
        const tx = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.originX + hoverX));
        const ty = e.originY + hoverY;
        e.x += (tx - e.x) * Math.min(1, dt * 2.6) + e.knockVx * dt;
        e.y += (ty - e.y) * Math.min(1, dt * 3.0);
        const velX = (e.x - prevX) / Math.max(0.001, dt);
        const targetTilt = Math.max(-0.34, Math.min(0.34, velX * 0.0018));
        e.tiltAngle = (e.tiltAngle ?? 0) + (targetTilt - (e.tiltAngle ?? 0)) * Math.min(1, dt * 6);
        e.stateTimer -= dt;
        if (dist < 420 && e.stateTimer <= 0) {
          e.state = 'telegraph';
          e.stateTimer = 0.54;
        }
      } else if (e.state === 'telegraph') {
        e.y -= 16 * dt;
        e.tiltAngle = (e.tiltAngle ?? 0) * (1 - Math.min(1, dt * 8));
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          const step = e.subStep ?? 0;
          e.subStep = (step + 1) % 2;
          if (step === 1 && Math.abs(dx) < 210 && dy > 22) {
            // Curved dive swoop
            const len = Math.max(1, Math.hypot(dx, dy));
            e.swoopVx = (dx / len) * 295;
            e.swoopVy = (dy / len) * 255;
            e.state = 'attack';
            e.stateTimer = 0.56;
            ctx.audio.playSilverChordSfx(1.48);
          } else {
            // Twin curving parryable sonic crescent blades fanning symmetrically inward!
            const base = Math.atan2(dy, dx);
            for (const spread of [-0.42, 0.42]) {
              ctx.projectiles.push({
                id: `tm_${++ctx.projCounter}`,
                x: ecx,
                y: ecy,
                vx: Math.cos(base + spread) * 235,
                vy: Math.sin(base + spread) * 235,
                radius: 8,
                fromBoss: false,
                parryable: true,
                life: 2.3,
                maxLife: 2.3,
                color: 'silver',
                style: 'sonicCrescent',
                homing: 175,
                ownerId: e.id,
              });
            }
            ctx.audio.playSilverChordSfx(1.32);
            ctx.burstParticles(ecx, ecy, 8, '#c6ecff', 150, 0, 'spark');
            e.state = 'recover';
            e.stateTimer = 1.35;
          }
        }
      } else if (e.state === 'attack') {
        const progress = Math.max(0, 1 - e.stateTimer / 0.56);
        const pullUp = progress > 0.6 ? -180 * (progress - 0.6) * 2.5 : 0;
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + (e.swoopVx ?? 0) * dt));
        e.y = Math.min(e.originY + 115, Math.max(40, e.y + ((e.swoopVy ?? 0) + pullUp) * dt));
        e.tiltAngle = Math.atan2((e.swoopVy ?? 0) + pullUp, Math.abs(e.swoopVx ?? 1)) * 0.45 * e.facing;
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = 0.95;
        }
      } else {
        e.y += (e.originY - e.y) * Math.min(1, dt * 2.2);
        e.tiltAngle = (e.tiltAngle ?? 0) * (1 - Math.min(1, dt * 5));
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'patrol';
          e.stateTimer = 1.45;
        }
      }
    } else if (e.kind === 'prismaticSentinel') {
      // Lunar-glass counter-mirror sentinel: blocking frontal hits charges its concave prism!
      // Telegraphs and unleashes a refracted 3-orb prismatic volley (center parryable) + shield bash,
      // then lowers its mirror in recovery. Pogoing dorsal crystal or flaking behind deals crits!
      if (e.state === 'patrol') {
        e.facing = Math.abs(dx) < 360 ? (dx >= 0 ? 1 : -1) : e.facing;
        e.vx = e.facing * 46;
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + (e.vx + e.knockVx * 0.45) * dt));
        if (e.x <= e.patrolMinX) e.facing = 1;
        if (e.x >= e.patrolMaxX) e.facing = -1;
        e.stateTimer -= dt;
        if (((e.mirrorCharge ?? 0) > 0 || (Math.abs(dx) < 280 && Math.abs(dy) < 76)) && e.stateTimer <= 0) {
          e.facing = dx >= 0 ? 1 : -1;
          e.state = 'telegraph';
          e.stateTimer = (e.mirrorCharge ?? 0) > 0 ? 0.38 : 0.58;
        }
      } else if (e.state === 'telegraph') {
        e.vx = 0;
        e.facing = dx >= 0 ? 1 : -1;
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          const charged = (e.mirrorCharge ?? 0) > 0;
          const base = e.facing === 1 ? 0 : Math.PI;
          const spd = charged ? 275 : 230;
          for (const off of [-0.26, 0, 0.26]) {
            ctx.projectiles.push({
              id: `ps_${++ctx.projCounter}`,
              x: ecx + e.facing * 20,
              y: ecy - 2,
              vx: Math.cos(base + off) * spd,
              vy: Math.sin(base + off) * spd,
              radius: off === 0 ? 8.5 : 6.5,
              fromBoss: false,
              parryable: off === 0,
              life: 2.1,
              maxLife: 2.1,
              color: off === 0 ? 'amber' : 'silver',
              style: 'prismOrb',
              ownerId: e.id,
            });
          }
          e.mirrorCharge = 0;
          ctx.audio.playSilverChordSfx(charged ? 1.44 : 1.05);
          ctx.burstParticles(ecx + e.facing * 22, ecy, 10, '#ffe49e', 180, 0, 'spark');
          e.state = 'attack';
          e.stateTimer = 0.36;
        }
      } else if (e.state === 'attack') {
        e.vx = e.facing * 235;
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + e.vx * dt));
        if (Math.random() < 0.42) {
          ctx.spawnParticle(ecx + e.facing * 20, ecy, -e.facing * 40, -30 + Math.random() * 60, 2.4, 0.25, '#c8eeff', 0, 'spark');
        }
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = 1.25;
        }
      } else {
        e.vx = 0;
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'patrol';
          e.stateTimer = 1.2;
        }
      }
    }

    if (e.kind !== 'crimsonGate' && rectsOverlap(p, e) && applyDamageToPlayer(p, 1)) {
      ctx.damageTaken++;
      ctx.audio.playPlayerHurt();
      ctx.shakeTrauma = 0.55;
      ctx.hitstopTimer = 0.05;
      p.vx = Math.sign(pcx - ecx || 1) * 280;
      p.vy = -300;
      ctx.handlePlayerPostHit();
    }

    if (e.kind !== 'crimsonGate' && ctx.companion && ctx.companion.active) {
      const compRect = { x: ctx.companion.x - 16, y: ctx.companion.y - 54, w: 32, h: 54 };
      if (rectsOverlap(compRect, e)) {
        damageCompanion(ctx, 1, ecx);
      }
    }
  }
}

export function updateBoss(ctx: ControllerContext, dt: number): void {
  if (ctx.mistClouds.length > 0) {
    updateMistClouds(ctx, dt);
  }
  const b = ctx.boss;
  if (!b) return;
  if (b.kind === 'kabutoWarden') {
    updateKabutoBoss(ctx, b, dt);
    return;
  }
  if (b.kind === 'mistFlea') {
    updateMistFleaBoss(ctx, b, dt);
    return;
  }
  if (b.kind === 'moonChoir') {
    updateMoonChoirBoss(ctx, b, dt);
    return;
  }
  if (b.kind === 'sovereign') {
    updateSovereignBoss(ctx, b, dt);
    return;
  }
  if (b.defeated) return;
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
  b.frenzyTimer = Math.max(0, (b.frenzyTimer ?? 0) - dt);
  const frenziedSpider = (b.frenzyTimer ?? 0) > 0;
  const bcx = b.x + b.w / 2;
  const speedMult = (b.phase === 2 ? 1.14 : 1.0) * (frenziedSpider ? 1.32 : 1.0);
  if (frenziedSpider && Math.random() < 0.35) {
    ctx.spawnParticle(
      b.x + Math.random() * b.w,
      b.y + Math.random() * b.h,
      (Math.random() - 0.5) * 110,
      -70 - Math.random() * 60,
      3.0,
      0.28,
      '#ff3b4e',
      0,
      'spark'
    );
  }
  const fdt = frenziedSpider ? dt * 1.45 : dt;

  if (b.move === 'idle' || b.move === 'stalk') {
    b.facing = pcx >= bcx ? 1 : -1;
    b.vx = b.facing * 72 * speedMult;
    b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x + b.vx * dt));
    b.moveTimer -= fdt;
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

function spawnTollWave(
  ctx: ControllerContext,
  x: number,
  floorY: number,
  dir: -1 | 1,
  speed: number,
  id: string,
  size = 1
): void {
  ctx.projectiles.push({
    id: `${id}_${++ctx.projCounter}`,
    x,
    y: floorY - 30 * size,
    vx: dir * speed,
    vy: 0,
    radius: 16,
    fromBoss: true,
    parryable: true,
    life: 3.6,
    maxLife: 3.6,
    color: 'silver',
    style: 'wave',
    size,
    floorY,
  });
}

/** A sound pillar: a Seed-of-Life telegraph on the floor, then a resonant column erupts. */
function spawnHymnPillar(ctx: ControllerContext, x: number, floorY: number, tell: number): void {
  ctx.projectiles.push({
    id: `pillar_${++ctx.projCounter}`,
    x,
    y: floorY - 110,
    vx: 0,
    vy: 0,
    radius: 14,
    fromBoss: true,
    parryable: false,
    life: tell + 0.7,
    maxLife: tell + 0.7,
    color: 'amber',
    style: 'pillar',
    tell,
    size: 1,
    floorY,
  });
}

/** A pale cord drops from the ceiling; once it reaches the floor it sheds a falling spore. */
function spawnSporeCord(ctx: ControllerContext, x: number, floorY: number): void {
  ctx.projectiles.push({
    id: `spore_${++ctx.projCounter}`,
    x,
    y: 70,
    vx: 0,
    vy: 0,
    radius: 11,
    fromBoss: true,
    parryable: true,
    life: 2.6,
    maxLife: 2.6,
    color: 'pale',
    style: 'spore',
    tell: 0.5,
    size: 1,
    floorY,
  });
}

/** Rotating Seed-of-Life ring that drifts slowly — the hammer's "pendulum" echo. */
function spawnSeedRing(
  ctx: ControllerContext,
  x: number,
  y: number,
  vx: number,
  vy: number,
  color: 'silver' | 'ivory' | 'amber' = 'silver',
  life = 2.4
): void {
  ctx.projectiles.push({
    id: `ring_${++ctx.projCounter}`,
    x,
    y,
    vx,
    vy,
    radius: 13,
    fromBoss: true,
    parryable: true,
    life,
    maxLife: life,
    color,
    style: 'seedRing',
    size: 1,
  });
}

function spawnSeedRingBurst(ctx: ControllerContext, cx: number, cy: number, count: number, speed = 240): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count - Math.PI * 0.5 + 0.2;
    spawnSeedRing(
      ctx,
      cx,
      cy,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed,
      i % 2 === 0 ? 'silver' : 'ivory',
      2.2
    );
  }
}

/** Phase 2: slow homing echo of a crying child. */
function spawnWail(ctx: ControllerContext, x: number, y: number, angle: number): void {
  const spd = 120;
  ctx.projectiles.push({
    id: `wail_${++ctx.projCounter}`,
    x,
    y,
    vx: Math.cos(angle) * spd,
    vy: Math.sin(angle) * spd,
    radius: 11,
    fromBoss: true,
    parryable: true,
    life: 2.7,
    maxLife: 2.7,
    color: 'pale',
    style: 'wail',
    size: 1,
    homing: 150,
  });
}

export function updateProjectiles(ctx: ControllerContext, dt: number): void {
  const p = ctx.player;
  const roomFloor = ctx.room.height;
  for (let i = ctx.projectiles.length - 1; i >= 0; i--) {
    const pr = ctx.projectiles[i];
    pr.life -= dt;

    // Telegraph phase: harmless cue drawn on the floor / hanging from the ceiling
    if (pr.tell !== undefined && pr.tell > 0) {
      pr.tell = Math.max(0, pr.tell - dt);
      if (pr.tell <= 0 && pr.style === 'spore') {
        // The cord touches the floor: the spore detaches and falls toward the player
        pr.vy = 330;
        pr.vx = Math.sign(p.x + p.w / 2 - pr.x || 1) * 48;
        pr.y = 90;
        ctx.burstParticles(pr.x, 60, 6, '#f4f2ec', 70, 60, 'silk');
      } else if (pr.tell <= 0 && (pr.style === 'arrow' || pr.style === 'arrowRain')) {
        ctx.audio.playArrowRelease();
        ctx.burstParticles(pr.x, pr.y, 4, '#f2c272', 80, 30, 'spark');
      }
      if (pr.life <= 0) ctx.projectiles.splice(i, 1);
      continue;
    }

    // Homing wail: steer gently toward the player, capped speed
    if (pr.style === 'wail' && pr.homing && pr.life > 0.8) {
      const dx = p.x + p.w / 2 - pr.x;
      const dy = p.y + p.h / 2 - pr.y;
      const len = Math.hypot(dx, dy) || 1;
      pr.vx += (dx / len) * pr.homing * dt;
      pr.vy += (dy / len) * pr.homing * dt;
      const spd = Math.hypot(pr.vx, pr.vy);
      const cap = 175;
      if (spd > cap) {
        pr.vx = (pr.vx / spd) * cap;
        pr.vy = (pr.vy / spd) * cap;
      }
    }

    if (pr.style === 'seedWave') {
      const trail = pr.trail ?? (pr.trail = []);
      trail.push({ x: pr.x, y: pr.y });
      if (trail.length > 11) trail.shift();
      const drag = Math.exp(-1.15 * dt);
      pr.vx *= drag;
      pr.vy *= drag;
      const ageFrac = Math.max(0, Math.min(1, 1 - pr.life / Math.max(0.01, pr.maxLife)));
      pr.radius = 26 + ageFrac * 10;
      if (Math.random() < 0.58) {
        const isSeed = Math.random() < 0.34;
        ctx.spawnParticle(
          pr.x + (Math.random() - 0.5) * 20,
          pr.y + (Math.random() - 0.5) * 24,
          -pr.vx * 0.14 + (Math.random() - 0.5) * 34,
          (Math.random() - 0.5) * 42,
          isSeed ? 4.2 + Math.random() * 2.4 : 2 + Math.random() * 1.6,
          isSeed ? 0.34 : 0.24,
          isSeed ? '#f2f7ff' : '#a8c7d8',
          -18,
          isSeed ? 'seed' : 'spark'
        );
      }
    }

    // Curving sonicCrescent blades: steer inward during early flight when un-deflected
    if (pr.style === 'sonicCrescent' && pr.homing && !pr.fromPlayer && pr.life > 1.35) {
      const dx = p.x + p.w / 2 - pr.x;
      const dy = p.y + p.h / 2 - pr.y;
      const len = Math.hypot(dx, dy) || 1;
      pr.vx += (dx / len) * pr.homing * dt;
      pr.vy += (dy / len) * pr.homing * dt;
      const spd = Math.hypot(pr.vx, pr.vy);
      const cap = 250;
      if (spd > cap) {
        pr.vx = (pr.vx / spd) * cap;
        pr.vy = (pr.vy / spd) * cap;
      }
    }

    if (
      pr.style === 'arrow' ||
      pr.style === 'arrowRain' ||
      pr.style === 'spearWave' ||
      pr.style === 'goldenNote' ||
      pr.style === 'sonicCrescent' ||
      pr.style === 'prismOrb'
    ) {
      const trail = pr.trail ?? (pr.trail = []);
      trail.push({ x: pr.x, y: pr.y });
      if (trail.length > 9) trail.shift();
    }

    // Deflected goldenNote homes swiftly back to its origin Song Ring
    if (pr.style === 'goldenNote' && pr.deflected && ctx.boss?.kind === 'moonChoir' && ctx.boss.choirNodes) {
      const target = ctx.boss.choirNodes.find((n) => n.id === pr.originNodeId && n.shatteredTimer <= 0)
        ?? ctx.boss.choirNodes.find((n) => n.shatteredTimer <= 0);
      if (target) {
        const dxn = target.x - pr.x;
        const dyn = target.y - pr.y;
        const len = Math.max(1, Math.hypot(dxn, dyn));
        pr.vx = (dxn / len) * 620;
        pr.vy = (dyn / len) * 620;
      }
    }

    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;

    if (pr.style === 'fungalTentacle' && pr.floorY !== undefined && Math.random() < 0.38) {
      const isSeed = Math.random() < 0.28;
      ctx.spawnParticle(
        pr.x + (Math.random() - 0.5) * 28,
        pr.floorY - Math.random() * 128,
        (Math.random() - 0.5) * 28,
        -72 - Math.random() * 58,
        isSeed ? 3.8 : 2.2 + Math.random() * 1.4,
        0.38 + Math.random() * 0.16,
        '#f4f2ec',
        -45,
        isSeed ? 'seed' : 'silk'
      );
    }

    // Spores burst when they reach the floor
    if (pr.style === 'spore' && pr.floorY !== undefined && pr.y >= pr.floorY - 8) {
      ctx.burstParticles(pr.x, pr.floorY - 6, 10, '#f4f2ec', 120, 200, 'silk');
      ctx.audio.playSporeBurst(0.8);
      ctx.projectiles.splice(i, 1);
      continue;
    }

    if (pr.life <= 0 || pr.x < -60 || pr.x > ctx.room.width + 60 || pr.y > roomFloor + 40) {
      ctx.projectiles.splice(i, 1);
      continue;
    }

    // Style-specific hit boxes (waves, pillars, and fungal tentacles are tall)
    let prRect: { x: number; y: number; w: number; h: number };
    if (pr.style === 'wave' && pr.floorY !== undefined) {
      const hgt = 66 * (pr.size ?? 1);
      prRect = { x: pr.x - 12, y: pr.floorY - hgt, w: 24, h: hgt };
    } else if (pr.style === 'pillar' && pr.floorY !== undefined) {
      prRect = { x: pr.x - 20, y: pr.floorY - 230, w: 40, h: 230 };
    } else if (pr.style === 'spearWave' && pr.floorY !== undefined) {
      const hgt = 56 * (pr.size ?? 1);
      prRect = { x: pr.x - 16, y: pr.floorY - hgt, w: 32, h: hgt };
    } else if (pr.style === 'fungalTentacle' && pr.floorY !== undefined) {
      prRect = { x: pr.x - 24, y: pr.floorY - 155, w: 48, h: 155 };
    } else {
      prRect = { x: pr.x - pr.radius, y: pr.y - pr.radius, w: pr.radius * 2, h: pr.radius * 2 };
    }

    if (pr.fromPlayer) {
      const hits = pr.hitIds ?? (pr.hitIds = []);
      const dmg = pr.damage ?? p.nailDamage;
      for (const wall of ctx.room.breakableWalls) {
        if (ctx.brokenWalls.has(wall.id) || hits.includes(wall.id)) continue;
        if (rectsOverlap(prRect, wall)) {
          hits.push(wall.id);
          wall.hp -= 1;
          const broken = wall.hp <= 0;
          ctx.audio.playWallCrack(broken);
          if (broken) {
            ctx.brokenWalls.add(wall.id);
            ctx.persistSave();
          }
        }
      }
      for (const e of ctx.enemies) {
        if (e.state === 'ko' || hits.includes(e.id)) continue;
        if (rectsOverlap(prRect, e)) {
          hits.push(e.id);
          if (e.kind === 'crimsonGate') {
            applyHarkenbellFactionEffect(ctx, e, false);
            continue;
          }
          const prismCrit = pr.style === 'prismOrb' && e.kind === 'prismaticSentinel' ? 1.45 : 1;
          e.hp -= Math.round(dmg * prismCrit);
          e.hitFlashTimer = 0.08;
          e.knockVx = Math.sign(e.x + e.w * 0.5 - pr.x || 1) * 180;
          if (pr.style === 'prismOrb' && e.kind === 'prismaticSentinel') {
            e.stunTimer = Math.max(e.stunTimer ?? 0, 1.0);
            e.mirrorCharge = 0;
            ctx.spawnParticle(e.x + e.w / 2, e.y + e.h / 2, 0, 0, 52, 0.34, '#a8e6ff', 0, 'ring');
          }
          const killed = e.hp <= 0;
          ctx.audio.playHit(killed);
          ctx.burstParticles(e.x + e.w / 2, e.y + e.h / 2, killed ? 16 : 8, '#eef4ff', killed ? 220 : 150, 180, 'spark');
          if (killed) {
            e.state = 'ko';
            e.koTimer = 0.35;
          } else {
            applyHarkenbellFactionEffect(ctx, e, false);
          }
        }
      }
      if (
        ctx.boss &&
        ctx.boss.kind === 'moonChoir' &&
        ctx.boss.active &&
        !ctx.boss.defeated &&
        ctx.boss.move !== 'mcBroken' &&
        ctx.boss.choirNodes
      ) {
        let hitRing = false;
        for (const node of ctx.boss.choirNodes) {
          if (node.shatteredTimer > 0 || hits.includes(node.id)) continue;
          const nodeRect = { x: node.x - node.radius - 8, y: node.y - node.radius - 8, w: (node.radius + 8) * 2, h: (node.radius + 8) * 2 };
          if (rectsOverlap(prRect, nodeRect)) {
            hits.push(node.id);
            hitRing = true;
            const ringDmg = pr.style === 'goldenNote' && pr.deflected ? 58 : dmg;
            const res = damageMoonChoirNode(ctx, ctx.boss, node.id, ringDmg, { isBell: true });
            if (pr.style === 'goldenNote' && pr.deflected) {
              ctx.boss.choirShieldOpen = true;
              if (ctx.boss.choirMelchor) {
                ctx.boss.choirMelchor.vulnTimer = Math.max(ctx.boss.choirMelchor.vulnTimer, 2.8);
              }
              ctx.burstParticles(node.x, node.y, 20, '#ffe49e', 260, 120, 'spark');
              ctx.spawnParticle(node.x, node.y, 0, 0, 74, 0.4, '#ffd97a', 0, 'ring');
              ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.48);
              ctx.hitstopTimer = 0.08;
            }
            if (res.hit) {
              ctx.audio.playHit(res.defeatedNow || res.phaseChanged);
              ctx.emitHud();
            }
          }
        }
        if (hitRing && pr.style === 'goldenNote' && pr.deflected) {
          ctx.projectiles.splice(i, 1);
        }
        continue;
      }
      if (ctx.boss && ctx.boss.kind === 'sovereign') {
        // El Oidor: the bell's own wave reaches the sphere (and counts double there); the body takes
        // what the grooves allow. Never fall through to the generic armour.
        const b = ctx.boss;
        const sp = getSovereignSphere(b);
        const sphereRect = { x: sp.x - sp.r - 6, y: sp.y - sp.r - 6, w: (sp.r + 6) * 2, h: (sp.r + 6) * 2 };
        const isBell = pr.style === 'seedWave';
        if (!hits.includes('sovereign_sphere') && b.move === 'svScreech' && b.moveStage === 'windup' && rectsOverlap(prRect, sphereRect)) {
          hits.push('sovereign_sphere');
          damageSovereign(ctx, b, Math.round(dmg * 0.6), { isBell, onSphere: true });
          continue;
        }
        if (
          !b.defeated &&
          b.active &&
          b.move !== 'svKneel' &&
          b.move !== 'svSentence' &&
          !hits.includes('boss') &&
          rectsOverlap(prRect, getSovereignBodyRect(b))
        ) {
          hits.push('boss');
          const res = damageSovereign(ctx, b, dmg, { isBell });
          if (res.hit) {
            ctx.audio.playHit(res.defeatedNow || res.phaseChanged);
          } else if (res.deflected) {
            ctx.burstParticles(b.x + b.w * 0.5, b.y + b.h * 0.42, 10, '#f2c272', 200, 140, 'spark');
          }
          ctx.emitHud();
        }
        continue;
      }
      if (ctx.boss && !ctx.boss.defeated && ctx.boss.move !== 'ko' && ctx.boss.move !== 'kbYield' && !hits.includes('boss')) {
        if (rectsOverlap(prRect, ctx.boss)) {
          hits.push('boss');
          if (ctx.boss.invulnerable) {
            ctx.boss.deflectFlashTimer = 0.28;
            ctx.audio.playArmorDeflect(1.08);
            ctx.burstParticles(ctx.boss.x + ctx.boss.w / 2, ctx.boss.y + ctx.boss.h / 2, 10, '#f2c272', 200, 140, 'spark');
            continue;
          }
          const { phaseChanged, defeatedNow } = damageBoss(ctx.boss, dmg);
          ctx.audio.playHit(defeatedNow || phaseChanged);
          ctx.burstParticles(
            ctx.boss.x + ctx.boss.w / 2,
            ctx.boss.y + ctx.boss.h / 2,
            12,
            '#eef4ff',
            190,
            160,
            'spark'
          );
          if (phaseChanged) {
            ctx.boss.move =
              ctx.boss.kind === 'kabutoWarden'
                ? 'kbPhaseShift'
                : ctx.boss.kind === 'mistFlea'
                  ? 'mfPhaseShift'
                  : 'phaseShift';
            ctx.boss.moveStage = 'windup';
            ctx.boss.moveTimer = 1.05;
            ctx.audio.setBossPhase(2);
            if (ctx.boss.kind === 'bellKnight') {
              ctx.audio.playSacredBell(0.72, 1.0);
            } else if (ctx.boss.kind === 'kabutoWarden') {
              ctx.audio.playBambooClack(1.2);
              ctx.audio.playSpearWhoosh();
            } else if (ctx.boss.kind === 'mistFlea') {
              ctx.audio.playPoisonMistSfx();
              ctx.audio.playSaberSlashSfx(true, true);
            } else {
              ctx.audio.playBossShriek(true);
            }
          } else if (defeatedNow) {
            if (ctx.boss.kind === 'bellKnight') {
              ctx.boss.koTimer = 3.0;
              ctx.audio.playInfantCry();
              ctx.audio.setMood('tower');
            } else if (ctx.boss.kind === 'kabutoWarden') {
              ctx.audio.playBambooClack(0.85);
            } else if (ctx.boss.kind === 'mistFlea') {
              ctx.audio.playPoisonMistSfx();
            } else {
              ctx.audio.playBossShriek(true);
              ctx.audio.setMood('sanctuary');
            }
          } else {
            applyHarkenbellFactionEffect(ctx, ctx.boss, true);
          }
          ctx.emitHud();
        }
      }
      continue;
    }

    if (rectsOverlap(p, prRect) && applyDamageToPlayer(p, 1)) {
      ctx.damageTaken++;
      ctx.audio.playPlayerHurt();
      ctx.shakeTrauma = 0.52;
      ctx.hitstopTimer = 0.045;
      if (pr.style === 'orb' || pr.style === 'sonicCrescent' || pr.style === 'prismOrb' || pr.style === undefined) {
        ctx.projectiles.splice(i, 1);
      }
      ctx.handlePlayerPostHit();
    } else if (ctx.companion && ctx.companion.active) {
      const compRect = { x: ctx.companion.x - 16, y: ctx.companion.y - 54, w: 32, h: 54 };
      if (rectsOverlap(compRect, prRect) && damageCompanion(ctx, 1, pr.x)) {
        if (pr.style === 'orb' || pr.style === 'sonicCrescent' || pr.style === 'prismOrb' || pr.style === undefined) {
          ctx.projectiles.splice(i, 1);
        }
      }
    }
  }
}

/**
 * CAMPANARIO DE LA ESTRELLA LEJANA — Act 1.5 boss.
 *
 * Every attack is a carillon gesture with its own counterplay:
 *  - Doble Tañido (twinToll): two resonant floor waves close in from both arena
 *    edges and burst where they meet — jump them, then get away from the middle.
 *  - Himno Ascendente (hymnPillars): pillars erupt in sequence sweeping toward the
 *    player, each tolling a higher note — keep moving ahead of the hymn.
 *  - Llamada de la Estrella (sporeCall): pale cords drop from the ceiling where you
 *    stood and shed falling spores — don't stand under the lines.
 *  - Péndulo de Bronce (pendulumToll): a lunging hammer sweep that flings rotating
 *    Seed-of-Life rings — slash the rings or dash through.
 *  Phase 2 adds:
 *  - Eco de Niño (childWail): the helm splits and slow homing echoes of a crying
 *    child drift toward you — cut them down.
 *  - Gran Carrillón (grandCarillon): the great bell tolls and two tall waves sweep
 *    the whole floor — climb to the choir ledges, then dodge the ring burst.
 */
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
        Math.random() > 0.35 ? '#eef4ff' : '#dceaff',
        40,
        'seed'
      );
    }
    if (b.koTimer <= 2.52 && !ctx.activeBossOutro && !b.defeated) {
      ctx.triggerTowerBossOutro();
      return;
    }
    if (b.koTimer <= 0 && !ctx.activeBossOutro) {
      b.defeated = true;
      ctx.towerBossDefeated = true;
      ctx.audio.setMood('tower');
      ctx.audio.playDiscovery();
      ctx.burstParticles(b.x + b.w / 2, b.y + b.h / 2, 42, '#eef4ff', 280, -40, 'spark');
      ctx.burstParticles(b.x + b.w / 2, b.y + b.h / 2, 18, '#f4f2ec', 220, 80, 'silk');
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
    // Waves and pillars already in flight keep moving, but the toll sequence stops
    if (b.move !== 'phaseShift') {
      b.move = 'stalk';
      b.moveTimer = Math.max(b.moveTimer, 0.5);
    }
    return;
  }

  b.legPhase += dt * (Math.abs(b.vx) > 25 ? 8.8 : 2.2);
  const bcx = b.x + b.w / 2;
  const speedMult = b.phase === 2 ? 1.22 : 1.0;
  const towardPlayer: 1 | -1 = pcx >= bcx ? 1 : -1;

  if (b.move === 'idle' || b.move === 'stalk') {
    b.facing = towardPlayer;
    b.vx = b.facing * 118 * speedMult;
    b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x + b.vx * dt));
    b.hammerAngle = -0.45 + Math.sin(b.animTime * 4) * 0.08;
    b.moveTimer -= dt;
    if (b.moveTimer <= 0) {
      const pool: BossMove[] =
        b.phase === 2
          ? ['twinToll', 'hymnPillars', 'sporeCall', 'pendulumToll', 'childWail', 'grandCarillon']
          : ['twinToll', 'hymnPillars', 'sporeCall', 'pendulumToll'];
      const options = pool.filter((m) => m !== b.lastMove);
      const next = options[Math.floor(Math.random() * options.length)];
      b.move = next;
      b.lastMove = next;
      b.moveStage = 'windup';
      b.comboStep = 0;
      b.tollStep = 0;
      b.tollAnchorX = pcx;
      b.vx = 0;

      if (next === 'twinToll') {
        b.moveTimer = 0.6 / speedMult;
        b.hammerAngle = -0.05;
        ctx.audio.playSacredBell(0.8, 0.6);
      } else if (next === 'hymnPillars') {
        b.moveTimer = 0.55 / speedMult;
        b.hammerAngle = -1.3;
        ctx.audio.playHammerClang(0.5);
      } else if (next === 'sporeCall') {
        b.moveTimer = 0.7 / speedMult;
        b.hammerAngle = -2.2;
        ctx.audio.playSacredBell(1.35, 0.55);
      } else if (next === 'pendulumToll') {
        b.moveTimer = 0.5 / speedMult;
        b.hammerAngle = -1.5;
      } else if (next === 'childWail') {
        b.moveTimer = 0.85 / speedMult;
        b.hammerAngle = 0.2;
        ctx.audio.playInfantCry();
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.35);
      } else {
        b.moveTimer = 0.9 / speedMult;
        b.hammerAngle = -1.8;
        ctx.audio.playSacredBell(0.6, 1.0);
      }
    }
  } else if (b.move === 'phaseShift') {
    b.vx = 0;
    b.hammerAngle = -0.1 + Math.sin(b.animTime * 24) * 0.14;
    b.moveTimer -= dt;
    if (b.moveTimer <= 0) {
      // The helm splits: the bloom bursts out and the first tolls of Phase 2 ring
      ctx.audio.playHammerClang(1.0);
      ctx.audio.playInfantCry();
      ctx.shakeTrauma = 0.85;
      spawnSeedRingBurst(ctx, bcx, b.y + 44, 8, 250);
      spawnSporeCord(ctx, Math.max(b.arenaMinX + 40, Math.min(b.arenaMaxX - 40, pcx)), b.floorY);
      b.move = 'stalk';
      b.moveTimer = 0.65;
    }
  } else if (b.move === 'twinToll') {
    b.vx = 0;
    if (b.moveStage === 'windup') {
      b.facing = towardPlayer;
      b.hammerAngle = -0.05 - Math.sin(b.animTime * 18) * 0.03;
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.moveStage = 'active';
        b.moveTimer = 0.36;
        b.tollStep = 1;
        b.hammerAngle = 0.9;
        ctx.audio.playHammerClang(0.9);
        spawnTollWave(ctx, b.arenaMinX + 24, b.floorY, 1, 300 * speedMult, 'twin_l');
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.4);
      }
    } else if (b.moveStage === 'active') {
      b.moveTimer -= dt;
      if (b.tollStep === 1 && b.moveTimer <= 0) {
        b.tollStep = 2;
        b.moveTimer = 1.05;
        b.hammerAngle = -0.05;
        ctx.audio.playHammerClang(0.9);
        spawnTollWave(ctx, b.arenaMaxX - 24, b.floorY, -1, 300 * speedMult, 'twin_r');
      } else if (b.tollStep === 2 && b.moveTimer <= 0) {
        // Where the two tolls meet they burst into a ring of seeds
        let sum = 0;
        let count = 0;
        for (const pr of ctx.projectiles) {
          if (pr.style === 'wave' && pr.id.startsWith('twin_')) {
            sum += pr.x;
            count++;
          }
        }
        if (count > 0) {
          const mid = sum / count;
          ctx.burstParticles(mid, b.floorY - 36, 16, '#e8f2ff', 200, 40, 'spark');
          spawnSeedRingBurst(ctx, mid, b.floorY - 44, b.phase === 2 ? 10 : 8, 240 * speedMult);
          ctx.audio.playSacredBell(1.05, 0.9);
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.5);
        }
        for (let i = ctx.projectiles.length - 1; i >= 0; i--) {
          if (ctx.projectiles[i].id.startsWith('twin_')) ctx.projectiles.splice(i, 1);
        }
        b.moveStage = 'recover';
        b.moveTimer = 0.75 / speedMult;
      }
    } else {
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.move = 'stalk';
        b.moveTimer = 0.8 / speedMult;
      }
    }
  } else if (b.move === 'hymnPillars') {
    b.vx = 0;
    const hymnCount = b.phase === 2 ? 6 : 5;
    if (b.moveStage === 'windup') {
      b.facing = towardPlayer;
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.moveStage = 'active';
        b.moveTimer = 0.22;
        b.tollStep = 0;
        // The hymn remembers where the player stood and marches there from the far side
        b.tollDir = towardPlayer;
        b.tollAnchorX = pcx;
        b.hammerAngle = 1.0;
      }
    } else if (b.moveStage === 'active') {
      // Strike the floor; each beat raises a pillar one step closer to the player's anchor
      b.moveTimer -= dt;
      b.hammerAngle = 0.6 + Math.sin(b.animTime * 30) * 0.15;
      if (b.moveTimer <= 0 && (b.tollStep ?? 0) < hymnCount) {
        const step = b.tollStep ?? 0;
        const dir: 1 | -1 = b.tollDir ?? towardPlayer;
        const anchor = b.tollAnchorX ?? pcx;
        const farEdge = dir < 0 ? b.arenaMaxX - 80 : b.arenaMinX + 80;
        const spacing = Math.min(150, Math.max(90, Math.abs(farEdge - anchor) / (hymnCount - 1)));
        const px = Math.max(
          b.arenaMinX + 60,
          Math.min(b.arenaMaxX - 60, anchor - dir * (hymnCount - 1 - step) * spacing)
        );
        spawnHymnPillar(ctx, px, b.floorY, b.phase === 2 ? 0.4 : 0.5);
        // Himno Ascendente: every pillar tolls a higher note
        ctx.audio.playSacredBell(0.85 + step * 0.09, 0.55);
        ctx.burstParticles(px, b.floorY - 4, 6, '#ffe2ab', 90, 100, 'spark');
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.22);
        b.tollStep = step + 1;
        b.moveTimer = 0.18 / speedMult;
      } else if (b.moveTimer <= 0) {
        b.moveStage = 'recover';
        b.moveTimer = 0.85 / speedMult;
      }
    } else {
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.move = 'stalk';
        b.moveTimer = 0.75 / speedMult;
      }
    }
  } else if (b.move === 'sporeCall') {
    b.vx = 0;
    if (b.moveStage === 'windup') {
      // Hammer raised to the ceiling, calling the Star
      b.hammerAngle = -2.2 - Math.sin(b.animTime * 6) * 0.05;
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.moveStage = 'active';
        b.moveTimer = 0.3;
        const clampX = (v: number) => Math.max(b.arenaMinX + 50, Math.min(b.arenaMaxX - 50, v));
        spawnSporeCord(ctx, clampX(pcx), b.floorY);
        spawnSporeCord(ctx, clampX(pcx - 230), b.floorY);
        spawnSporeCord(ctx, clampX(pcx + 230), b.floorY);
        if (b.phase === 2) {
          spawnSporeCord(ctx, clampX(pcx - 460), b.floorY);
          spawnSporeCord(ctx, clampX(pcx + 460), b.floorY);
        }
        ctx.audio.playSacredBell(1.45, 0.7);
      }
    } else if (b.moveStage === 'active') {
      b.hammerAngle = -2.5;
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.moveStage = 'recover';
        b.moveTimer = 0.8 / speedMult;
      }
    } else {
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.move = 'stalk';
        b.moveTimer = 0.7 / speedMult;
      }
    }
  } else if (b.move === 'pendulumToll') {
    if (b.moveStage === 'windup') {
      b.facing = towardPlayer;
      b.vx = 0;
      b.hammerAngle = -1.5;
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.moveStage = 'active';
        b.moveTimer = 0.42;
        b.vx = b.facing * 540 * speedMult;
        b.hammerAngle = 1.12;
        ctx.audio.playHammerClang(0.95);
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.45);
        for (let k = -1; k <= 1; k++) {
          spawnSeedRing(ctx, bcx + b.facing * 50, b.y + 60 + k * 14, b.facing * (190 + Math.abs(k) * 40), k * 70, 'silver', 2.2);
        }
      }
    } else if (b.moveStage === 'active') {
      b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x + b.vx * dt));
      b.pendulumTime = (b.pendulumTime ?? 0) + dt;
      b.hammerAngle = 1.12 + Math.sin(b.pendulumTime * 26) * 0.35;
      b.moveTimer -= dt;
      if (b.moveTimer <= 0 || b.x <= b.arenaMinX + 4 || b.x >= b.arenaMaxX - b.w - 4) {
        b.moveStage = 'recover';
        b.moveTimer = 0.68 / speedMult;
        b.vx = 0;
      }
    } else {
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.move = 'stalk';
        b.moveTimer = 0.78 / speedMult;
      }
    }
  } else if (b.move === 'childWail') {
    b.vx = 0;
    if (b.moveStage === 'windup') {
      // The helm splits; something inside starts to cry
      b.hammerAngle = 0.2;
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.moveStage = 'active';
        b.moveTimer = 1.25;
        b.tollStep = 0;
        ctx.audio.playInfantCry();
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.4);
      }
    } else if (b.moveStage === 'active') {
      b.moveTimer -= dt;
      b.hammerAngle = 0.2 + Math.sin(b.animTime * 20) * 0.04;
      // Three sobs, each a homing echo from the helm
      if ((b.tollStep ?? 0) < 3 && b.moveTimer < 1.25 - (b.tollStep ?? 0) * 0.4 - 0.4) {
        const helmX = b.x + b.w / 2 + b.facing * 6;
        const helmY = b.y + 22;
        const base = Math.atan2(p.y + p.h / 2 - helmY, pcx - helmX);
        spawnWail(ctx, helmX, helmY, base + ((b.tollStep ?? 0) - 1) * 0.35);
        ctx.audio.playSacredBell(1.6 + (b.tollStep ?? 0) * 0.1, 0.3);
        ctx.burstParticles(helmX, helmY, 8, '#f6f3ec', 90, 0, 'silk');
        b.tollStep = (b.tollStep ?? 0) + 1;
      }
      if (b.moveTimer <= 0) {
        b.moveStage = 'recover';
        b.moveTimer = 0.9 / speedMult;
      }
    } else {
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.move = 'stalk';
        b.moveTimer = 0.8 / speedMult;
      }
    }
  } else if (b.move === 'grandCarillon') {
    b.vx = 0;
    if (b.moveStage === 'windup') {
      b.hammerAngle = -1.8 - Math.sin(b.animTime * 5) * 0.05;
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) {
        b.moveStage = 'active';
        b.moveTimer = 0.7;
        b.tollStep = 0;
        b.hammerAngle = 1.25;
        ctx.audio.playHammerClang(1.0);
        ctx.audio.playBossSlam();
        ctx.shakeTrauma = 0.8;
        ctx.burstParticles(bcx, b.floorY - 6, 24, '#dce8ff', 300, 240, 'spark');
        // Two tall tolls sweep the entire floor: get to the choir ledges!
        spawnTollWave(ctx, b.arenaMinX + 24, b.floorY, 1, 320, 'car_l', 1.7);
        spawnTollWave(ctx, b.arenaMaxX - 24, b.floorY, -1, 320, 'car_r', 1.7);
      }
    } else if (b.moveStage === 'active') {
      b.moveTimer -= dt;
      b.hammerAngle = 1.25;
      if (b.tollStep === 0 && b.moveTimer <= 0.15) {
        b.tollStep = 1;
        // The knight answers its own bell with a burst of seeds from its breastplate
        spawnSeedRingBurst(ctx, bcx, b.y + 50, 10, 230);
        ctx.audio.playSacredBell(0.95, 0.9);
      }
      if (b.moveTimer <= -0.45) {
        b.moveStage = 'recover';
        b.moveTimer = 0.95 / speedMult;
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
