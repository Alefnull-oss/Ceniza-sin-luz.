import { rectsOverlap } from '../physics';
import type { BossMove, BossState } from '../types';
import type { ControllerContext } from './types';

const GRAVITY = 1520;
const MIST_CLOUD_MAX_LIFE = 4.4;
const MAX_ACTIVE_BOSS_CLOUDS = 4;

function spawnMistCloud(ctx: ControllerContext, x: number, y: number, radius = 66): void {
  const bossClouds = ctx.mistClouds.filter((c) => c.fromBoss);
  if (bossClouds.length >= MAX_ACTIVE_BOSS_CLOUDS) {
    const oldest = bossClouds[0];
    if (oldest) oldest.life = Math.min(oldest.life, 0.35);
  }
  ctx.mistClouds.push({
    id: `mist_${++ctx.projCounter}`,
    x,
    y,
    radius,
    life: MIST_CLOUD_MAX_LIFE,
    maxLife: MIST_CLOUD_MAX_LIFE,
    fromBoss: true,
    phase: Math.random() * Math.PI * 2,
  });
  ctx.audio.playPoisonMistSfx();
  ctx.burstParticles(x, y - 14, 18, '#4be38f', 165, -38, 'silk');
  ctx.spawnParticle(x, y - 12, 0, 0, radius * 0.92, 0.48, '#29b368', 0, 'ring');
}

function emitBossArc(
  b: BossState,
  opts: {
    dx?: number;
    dy?: number;
    radius: number;
    startAng: number;
    endAng: number;
    color: string;
    glowColor?: string;
    duration?: number;
    width?: number;
    flip?: boolean;
  }
): void {
  if (!b.slashRibbons) b.slashRibbons = [];
  if (b.slashRibbons.length >= 12) b.slashRibbons.shift();
  const cx = b.x + b.w * 0.5 + (opts.dx ?? 0) * b.facing;
  const cy = b.y + b.h * 0.46 + (opts.dy ?? 0);
  const maxLife = opts.duration ?? 0.32;
  b.slashRibbons.push({
    x: cx,
    y: cy,
    radius: opts.radius,
    startAng: opts.startAng,
    endAng: opts.endAng,
    color: opts.color,
    glowColor: opts.glowColor,
    life: maxLife,
    maxLife,
    width: opts.width ?? 9,
    flip: opts.flip ?? b.facing === -1,
  });
}

function updateSlashRibbons(b: BossState, dt: number): void {
  if (!b.slashRibbons) b.slashRibbons = [];
  for (let i = b.slashRibbons.length - 1; i >= 0; i--) {
    b.slashRibbons[i].life -= dt;
    if (b.slashRibbons[i].life <= 0) b.slashRibbons.splice(i, 1);
  }
}

function updateCapeAndGhosts(b: BossState, dt: number): void {
  const cx = b.x + b.w * 0.5;
  const shoulderY = b.y + 30 + (b.crouch ?? 0) * 16 + (b.kneelBlend ?? 0) * 20;
  if (!b.capePoints || b.capePoints.length === 0) {
    b.capePoints = Array.from({ length: 8 }, (_, i) => ({
      x: cx - b.facing * i * 9,
      y: shoulderY + i * 4,
    }));
  }
  const pts = b.capePoints;
  pts[0].x = cx - b.facing * 6;
  pts[0].y = shoulderY;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const p = pts[i];
    const swirl = Math.abs(b.spinAngle ?? 0) > 0.2 ? Math.sin(b.animTime * 22 + i * 0.85) * 12 : 0;
    const flutter = Math.sin(b.animTime * 9.5 - i * 0.9) * (3.8 + Math.abs(b.vx) * 0.015) + swirl;
    const targetX = prev.x - b.facing * 9.2 - b.vx * 0.02;
    const targetY = prev.y + 6.5 + flutter * 0.48 - Math.max(-22, Math.min(22, b.vy * 0.02));
    const lerp = Math.min(1, dt * 20);
    p.x += (targetX - p.x) * lerp;
    p.y += (targetY - p.y) * lerp;
    const dx = p.x - prev.x;
    const dy = p.y - prev.y;
    const d = Math.hypot(dx, dy);
    if (d > 14 && d > 0.001) {
      p.x = prev.x + (dx / d) * 14;
      p.y = prev.y + (dy / d) * 14;
    }
  }
  if (!b.mistGhosts) b.mistGhosts = [];
  for (let i = b.mistGhosts.length - 1; i >= 0; i--) {
    b.mistGhosts[i].alpha -= dt * 4.2;
    if (b.mistGhosts[i].alpha <= 0) b.mistGhosts.splice(i, 1);
  }
  updateSlashRibbons(b, dt);
}

function addMistGhost(b: BossState): void {
  if (!b.mistGhosts) b.mistGhosts = [];
  if (b.mistGhosts.length > 8) b.mistGhosts.shift();
  b.mistGhosts.push({
    x: b.x,
    y: b.y,
    facing: b.facing,
    alpha: 0.62,
    spin: b.spinAngle ?? 0,
  });
}

function hitPlayerFromFlea(
  ctx: ControllerContext,
  b: BossState,
  dmg: number,
  knockSpeed = 340,
  extraShake = 0.42,
  callPostHit = true
): boolean {
  const p = ctx.player;
  if (p.invulnTimer > 0 || p.dashTimer > 0) return false;
  const dir = p.x + p.w * 0.5 >= b.x + b.w * 0.5 ? 1 : -1;
  p.hp = Math.max(0, p.hp - dmg);
  p.invulnTimer = dmg >= 2 ? 1.25 : 0.92;
  p.hitFlashTimer = 0.16;
  p.vx = dir * knockSpeed;
  p.vy = -265;
  ctx.damageTaken += dmg;
  ctx.shakeTrauma = Math.max(ctx.shakeTrauma, extraShake);
  ctx.hitstopTimer = dmg >= 2 ? 0.09 : 0.05;
  ctx.audio.playHit(true);
  ctx.burstParticles(p.x + p.w * 0.5, p.y + p.h * 0.5, dmg >= 2 ? 22 : 12, '#4be38f', 230, 180, 'spark');
  ctx.burstParticles(p.x + p.w * 0.5, p.y + p.h * 0.5, 8, '#c9333f', 190, 220, 'spark');
  if (callPostHit) ctx.handlePlayerPostHit();
  return true;
}

function pickNextFleaMove(b: BossState, dist: number): BossMove {
  const pool: BossMove[] = [];
  if (dist < 250) {
    // Close range: Agarre Peligroso, agile DashSweep, or dancing SwordBlossom / FastAttack
    pool.push('mfGrabLeap', 'mfGrabLeap', 'mfDashSweep', 'mfSwordBlossom', 'mfFastAttack', 'mfSlowAttack');
  } else if (dist < 480) {
    // Mid range: signature dancing pressure
    pool.push('mfDeathSpin', 'mfDashSweep', 'mfSwordBlossom', 'mfSlowAttack', 'mfFastAttack', 'mfSwordBlossom');
  } else {
    // Far range: gap-closing Giro Mortal, Embestida, or Fast dart
    pool.push('mfDeathSpin', 'mfDeathSpin', 'mfDashSweep', 'mfFastAttack', 'mfSlowAttack');
  }
  const filtered = pool.filter((m) => m !== b.lastMove);
  const choiceList = filtered.length > 0 ? filtered : pool;
  return choiceList[Math.floor(Math.random() * choiceList.length)];
}

function enterFleaMove(b: BossState, move: BossMove, playerCenterX: number, p2: boolean): void {
  const cx = b.x + b.w * 0.5;
  b.lastMove = b.move;
  b.move = move;
  b.moveStage = 'windup';
  b.comboCount = 0;
  b.flourishPending = false;
  b.yellowPauseDone = false;
  b.grabHitDone = false;
  b.grabStage = 'none';
  b.grabTimer = 0;
  b.invulnerable = false;
  b.yellowPhase = false;
  b.poseBlend = 0;
  b.spinAngle = 0;
  b.danceLean = 0;
  b.facing = playerCenterX >= cx ? 1 : -1;
  const spd = p2 ? 0.84 : 1.0;

  switch (move) {
    case 'mfDeathSpin':
      // 1) Raises both sabers high in an iconic guard pose
      b.moveTimer = 0.54 * spd;
      b.poseBlend = 1;
      b.motherAngle = -2.05;
      b.sonAngle = -1.15;
      b.danceLean = -0.18;
      b.vx = 0;
      break;
    case 'mfGrabLeap':
      // 2) Coils flea hind legs deep before explosive spring leap
      b.moveTimer = 0.36 * spd;
      b.crouch = 1.0;
      b.motherAngle = -2.15;
      b.sonAngle = 1.85;
      b.danceLean = 0.22;
      b.vx = 0;
      break;
    case 'mfDashSweep':
      // 3) Graceful evasive backward spin away from danger!
      b.moveTimer = 0.34 * spd;
      b.vx = -b.facing * 435;
      b.vy = -230;
      b.danceLean = -0.26;
      b.motherAngle = -1.2;
      b.sonAngle = 0.85;
      emitBossArc(b, {
        dx: 6,
        dy: -4,
        radius: 56,
        startAng: -2.4,
        endAng: 0.9,
        color: '#6effb0',
        glowColor: '#1f8a4d',
        duration: 0.32,
        width: 7,
      });
      break;
    case 'mfSwordBlossom':
      // 4) Poised blade-blossom opening stance
      b.moveTimer = 0.36 * spd;
      b.poseBlend = 0.75;
      b.motherAngle = -1.45;
      b.sonAngle = 0.85;
      b.danceLean = -0.2;
      b.vx = 0;
      break;
    case 'mfFastAttack':
      // 5) Tight spring lean for a lightning forward spin-cut
      b.moveTimer = 0.18 * spd;
      b.crouch = 0.62;
      b.motherAngle = -1.9;
      b.sonAngle = 1.1;
      b.danceLean = 0.18;
      b.vx = 0;
      break;
    case 'mfSlowAttack':
      // 6) Yellow protection raised — poised sweeping guard
      b.moveTimer = 0.44 * spd;
      b.yellowPhase = true;
      b.invulnerable = true;
      b.poseBlend = 0.9;
      b.motherAngle = -2.35;
      b.sonAngle = -1.65;
      b.danceLean = -0.15;
      b.vx = 0;
      break;
    default:
      b.moveTimer = 0.35;
      break;
  }
}

export function startMistFleaFight(ctx: ControllerContext): void {
  const b = ctx.boss;
  if (!b || b.kind !== 'mistFlea' || b.defeated || b.active) return;
  b.active = true;
  b.move = 'mfStalk';
  b.moveStage = 'active';
  b.moveTimer = 0.38;
  ctx.audio.setMood('mistFleaBoss');
  ctx.audio.playPoisonMistSfx();
  ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.35);
  ctx.emitHud();
}

export function interruptFleaGrab(ctx: ControllerContext, b: BossState): boolean {
  if (b.kind !== 'mistFlea' || b.move !== 'mfGrabLeap' || b.moveStage !== 'active') return false;
  if (b.grabHitDone) return false;
  // Player noticed the leaping grab and struck the flea in midair → stun!
  b.move = 'mfStunned';
  b.moveStage = 'active';
  b.moveTimer = 2.05;
  b.invulnerable = false;
  b.yellowPhase = false;
  b.grabTimer = 0;
  b.grabStage = 'none';
  b.vx = -b.facing * 210;
  b.vy = -220;
  b.bodyTilt = -b.facing * 0.25;
  b.danceLean = -0.3;
  b.motherAngle = -2.1;
  b.sonAngle = 1.9;
  b.hitFlashTimer = 0.16;
  ctx.hitstopTimer = 0.11;
  ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.58);
  ctx.audio.playFleaInterruptStunSfx();
  ctx.spawnParticle(b.x + b.w * 0.5, b.y + b.h * 0.45, 0, 0, 76, 0.42, '#a8f8c4', 0, 'ring');
  ctx.burstParticles(b.x + b.w * 0.5, b.y + b.h * 0.45, 24, '#4be38f', 260, 160, 'spark');
  ctx.burstParticles(b.x + b.w * 0.5, b.y + b.h * 0.45, 10, '#f2f6ff', 220, 140, 'spark');
  return true;
}

export function updateMistClouds(ctx: ControllerContext, dt: number): void {
  const p = ctx.player;
  const px = p.x + p.w * 0.5;
  const py = p.y + p.h * 0.5;
  for (let i = ctx.mistClouds.length - 1; i >= 0; i--) {
    const mc = ctx.mistClouds[i];
    mc.life -= dt;
    mc.phase += dt * 3.1;
    if (mc.life <= 0) {
      ctx.mistClouds.splice(i, 1);
      continue;
    }
    if (mc.fromBoss && mc.life > 0.35 && mc.life < mc.maxLife - 0.12) {
      const dist = Math.hypot(px - mc.x, py - mc.y);
      if (dist <= mc.radius * 0.85 && p.invulnTimer <= 0 && p.dashTimer <= 0) {
        p.hp = Math.max(0, p.hp - 1);
        p.invulnTimer = 0.95;
        p.hitFlashTimer = 0.14;
        p.vx = (px >= mc.x ? 1 : -1) * 195;
        p.vy = -170;
        ctx.damageTaken += 1;
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.28);
        ctx.audio.playHit(true);
        ctx.burstParticles(px, py, 12, '#4be38f', 150, -40, 'silk');
        ctx.handlePlayerPostHit();
      }
    }
  }
}

export function updateMistFleaBoss(ctx: ControllerContext, b: BossState, dt: number): void {
  const p = ctx.player;
  const pcx = p.x + p.w * 0.5;
  const bcx = b.x + b.w * 0.5;
  const dist = Math.abs(pcx - bcx);
  const p2 = b.phase === 2;
  const spd = p2 ? 1.22 : 1.0;

  b.animTime += dt;
  b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);
  b.deflectFlashTimer = Math.max(0, (b.deflectFlashTimer ?? 0) - dt);
  b.displayHp += (b.hp - b.displayHp) * Math.min(1, dt * 5.2);
  b.crouch = Math.max(0, (b.crouch ?? 0) - dt * 2.6);
  b.poseBlend = Math.max(0, (b.poseBlend ?? 0) - dt * 2.0);
  b.danceLean = (b.danceLean ?? 0) * Math.pow(0.08, dt);

  // Brief emerald venom DoT if player strikes the spirit with her own poisoned blades!
  if ((b.poisonTimer ?? 0) > 0 && !b.defeated && b.move !== 'mfRespect') {
    b.poisonTimer = Math.max(0, (b.poisonTimer ?? 0) - dt);
    b.poisonTickTimer = (b.poisonTickTimer ?? 0) + dt;
    if (b.poisonTickTimer >= 0.55) {
      b.poisonTickTimer = 0;
      if (!b.invulnerable) {
        b.hp = Math.max(1, b.hp - 4);
        ctx.burstParticles(bcx, b.y + 42, 6, '#4be38f', 110, -40, 'silk');
      }
    }
  }

  // Trigger 3D entrance cinematic when entering the chamber for the first time
  if (!b.active && !b.defeated) {
    const insideArena = pcx > b.arenaMinX + 120;
    if (insideArena) {
      if (!ctx.fleaBossIntroSeen && !ctx.activeMistFleaIntro) {
        ctx.triggerMistFleaIntro();
        return;
      }
      if (!ctx.activeMistFleaIntro) {
        startMistFleaFight(ctx);
      }
    }
    updateCapeAndGhosts(b, dt);
    return;
  }

  // Respect / yield sequence after defeat: weapon earns respect & transfers to pilgrim!
  if (b.move === 'mfRespect') {
    b.invulnerable = true;
    b.yellowPhase = false;
    b.grabStage = 'none';
    b.kneelBlend = Math.min(1, (b.kneelBlend ?? 0) + dt * 2.2);
    b.respectTimer = (b.respectTimer ?? 0) + dt;
    b.vx *= 0.85;
    b.vy = Math.min(600, b.vy + GRAVITY * dt);
    b.y = Math.min(b.floorY - b.h, b.y + b.vy * dt);
    if (!b.defeated) {
      b.koTimer -= dt;
      if (Math.random() < dt * 20) {
        ctx.spawnParticle(
          bcx + (Math.random() - 0.5) * 60,
          b.y + 20 + Math.random() * 64,
          (Math.random() - 0.5) * 28,
          -45 - Math.random() * 45,
          4 + Math.random() * 4,
          0.95,
          '#4be38f',
          -20,
          'silk'
        );
      }
      if (b.koTimer <= 0) {
        b.defeated = true;
        ctx.grantPoisonSabersRelic();
      }
    }
    updateCapeAndGhosts(b, dt);
    return;
  }

  b.moveTimer -= dt;

  // Ambient venom wisps leaking off her perforated sabers
  if (Math.random() < dt * 13) {
    ctx.spawnParticle(
      bcx + b.facing * 26 + (Math.random() - 0.5) * 22,
      b.y + 38 + (Math.random() - 0.5) * 24,
      -b.facing * 20 + (Math.random() - 0.5) * 24,
      -26 - Math.random() * 20,
      3 + Math.random() * 3,
      0.52,
      '#4be38f',
      -12,
      'silk'
    );
  }

  switch (b.move) {
    // Nimble dancer footwork between choreographed attacks (weaves in/out rather than idling!)
    case 'mfStalk': {
      b.facing = pcx >= bcx ? 1 : -1;
      const sway = Math.sin(b.animTime * 6.5);
      let desiredVx = b.facing * 175 * spd;
      if (dist < 130) {
        // Too close: graceful side-step / back-glide
        desiredVx = -b.facing * 220 * spd;
      } else if (dist > 340) {
        desiredVx = b.facing * 295 * spd;
      } else {
        desiredVx = b.facing * (95 + sway * 110) * spd;
      }
      b.vx += (desiredVx - b.vx) * Math.min(1, dt * 10);
      b.legPhase += dt * (Math.abs(b.vx) * 0.055 + 2.5);
      b.motherAngle = 0.2 + sway * 0.24;
      b.sonAngle = -0.68 - sway * 0.22;
      b.danceLean = (b.vx / 280) * b.facing * 0.16;
      b.spinAngle = 0;
      if (b.moveTimer <= 0) {
        enterFleaMove(b, pickNextFleaMove(b, dist), pcx, p2);
      }
      break;
    }

    case 'mfPhaseShift': {
      b.yellowPhase = false;
      b.invulnerable = true;
      b.vx *= 0.84;
      b.poseBlend = 1;
      b.spinPhase = (b.spinPhase ?? 0) + dt * 24;
      b.motherAngle = -1.7 + Math.sin(b.animTime * 18) * 0.35;
      b.sonAngle = 0.6 - Math.sin(b.animTime * 18) * 0.35;
      if (b.moveTimer <= 0) {
        spawnMistCloud(ctx, bcx - 75, b.floorY - 22, 74);
        spawnMistCloud(ctx, bcx + 75, b.floorY - 22, 74);
        b.invulnerable = false;
        enterFleaMove(b, 'mfDeathSpin', pcx, p2);
      }
      break;
    }

    case 'mfStunned': {
      b.yellowPhase = false;
      b.invulnerable = false;
      b.crouch = 0.72;
      b.spinAngle = 0;
      b.motherAngle = 1.1;
      b.sonAngle = 1.4;
      b.vx *= Math.pow(0.08, dt);
      if (b.moveTimer <= 0) {
        b.bodyTilt = 0;
        b.move = 'mfStalk';
        b.moveStage = 'active';
        b.moveTimer = p2 ? 0.24 : 0.38;
      }
      break;
    }

    // 1) GIRO MORTAL:
    //    Raises both sabers in a poised guard → flashes YELLOW aura & whirls like lightning
    //    performing 4 rapid slashes → stops mid-way if player is far → PAUSES yellow phase
    //    for ~1.1s before unleashing a wide Barrido Peligroso leaving a poison mist cloud!
    case 'mfDeathSpin': {
      if (b.moveStage === 'windup') {
        b.poseBlend = 1;
        b.vx = 0;
        b.facing = pcx >= bcx ? 1 : -1;
        b.motherAngle = -2.1 + Math.sin(b.animTime * 14) * 0.08;
        b.sonAngle = -1.15 - Math.sin(b.animTime * 14) * 0.08;
        b.danceLean = -0.18;
        if (b.moveTimer <= 0) {
          b.moveStage = 'active';
          b.comboCount = 0;
          b.yellowPauseDone = false;
          b.yellowPhase = true;
          b.invulnerable = true;
          b.moveTimer = 0.16;
          b.spinPhase = 0;
          ctx.audio.playSaberSlashSfx(true, true);
          ctx.spawnParticle(bcx, b.y + 44, 0, 0, 62, 0.3, '#f2d36b', 0, 'ring');
        }
      } else if (b.moveStage === 'active') {
        if (!b.yellowPauseDone) {
          // Lightning whirlwind spin rushing toward the protagonist!
          b.spinAngle = 1;
          b.spinPhase = (b.spinPhase ?? 0) + dt * 34;
          b.danceLean = 0.28;
          const rushSpeed = 650 * spd;
          b.vx = b.facing * rushSpeed;
          b.legPhase += dt * 26;
          if (Math.random() < dt * 28) addMistGhost(b);

          // Twin spinning saber angles
          b.motherAngle = Math.sin(b.spinPhase) * 2.2;
          b.sonAngle = -Math.sin(b.spinPhase) * 2.2;

          const slashRect = { x: bcx - 68, y: b.y + 4, w: 136, h: b.h };
          if (rectsOverlap(slashRect, p)) {
            hitPlayerFromFlea(ctx, b, 1, 310, 0.36);
          }

          if (b.moveTimer <= 0) {
            const step = (b.comboCount ?? 0) + 1;
            b.comboCount = step;
            ctx.audio.playSaberSlashSfx(true, false);
            const flipArc = step % 2 === 0;
            emitBossArc(b, {
              dx: 14,
              dy: flipArc ? 6 : -10,
              radius: 72,
              startAng: flipArc ? 0.95 : -1.55,
              endAng: flipArc ? -1.45 : 1.15,
              color: step % 2 === 0 ? '#7dffba' : '#f4d86c',
              glowColor: '#e8b938',
              duration: 0.28,
              width: 10,
            });
            ctx.burstParticles(bcx + b.facing * 28, b.y + 44, 9, '#f2d36b', 200, 90, 'spark');

            // Stop mid-way if player is far away, OR after 4 rapid slashes → enter yellow-DROP pause!
            const tooFarMidway = step >= 2 && dist > 345;
            if (step >= 4 || tooFarMidway) {
              b.yellowPauseDone = true;
              b.yellowPhase = false;
              b.invulnerable = false;
              b.vx = 0;
              b.spinAngle = 0;
              b.crouch = 0.85;
              b.danceLean = -0.14;
              b.motherAngle = -2.35;
              b.sonAngle = 0.95;
              b.moveTimer = p2 ? 0.95 : 1.12; // unmistakable yellow-drop pause before Barrido Peligroso!
              ctx.spawnParticle(bcx, b.y + 46, 0, 0, 66, 0.42, '#f2d36b', 0, 'ring');
              ctx.burstParticles(bcx, b.y + 46, 14, '#f2d36b', 180, 120, 'spark');
            } else {
              b.facing = pcx >= bcx ? 1 : -1;
              b.moveTimer = 0.15 / spd;
            }
          }
        } else {
          // Waiting through the yellow-pause telegraph before Barrido Peligroso!
          b.vx *= Math.pow(0.04, dt);
          b.facing = pcx >= bcx ? 1 : -1;
          b.crouch = 0.82 + Math.sin(b.animTime * 18) * 0.06;
          b.motherAngle = -2.35;
          b.sonAngle = 0.95;
          if (b.moveTimer <= 0) {
            // Execute wide Barrido Peligroso leaving a poison mist cloud!
            b.moveStage = 'recover';
            b.moveTimer = 0.56;
            b.vx = b.facing * 560 * spd;
            b.danceLean = 0.34;
            b.motherAngle = 0.55;
            b.sonAngle = 1.15;
            addMistGhost(b);
            emitBossArc(b, {
              dx: 28,
              dy: 2,
              radius: 96,
              startAng: -1.65,
              endAng: 1.05,
              color: '#b8ffd6',
              glowColor: '#2bd476',
              duration: 0.42,
              width: 14,
            });
            ctx.audio.playSaberSlashSfx(true, true);
            ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.46);
            const sweepRect = { x: bcx + (b.facing === 1 ? -14 : -132), y: b.y, w: 146, h: b.h + 8 };
            if (rectsOverlap(sweepRect, p)) {
              hitPlayerFromFlea(ctx, b, 1, 410, 0.55);
            }
            spawnMistCloud(ctx, bcx + b.facing * 78, b.floorY - 22, 76);
          }
        }
      } else {
        b.vx *= Math.pow(0.06, dt);
        b.spinAngle = 0;
        b.motherAngle = 0.45;
        b.sonAngle = -0.5;
        if (b.moveTimer <= 0) {
          b.move = 'mfStalk';
          b.moveStage = 'active';
          b.moveTimer = p2 ? 0.28 : 0.44;
        }
      }
      break;
    }

    // 2) AGARRE PELIGROSO:
    //    Close-range spring crouch → flea-leg leap → descends above pilgrim (interruptible midair!).
    //    If catches player: pins them for a clear 2-part animation (neck cut + downward clavicle stab) = 2 masks!
    case 'mfGrabLeap': {
      if (b.moveStage === 'windup') {
        b.crouch = 1.0;
        b.vx = 0;
        b.facing = pcx >= bcx ? 1 : -1;
        b.motherAngle = -2.15;
        b.sonAngle = 1.85;
        b.danceLean = 0.24;
        if (b.moveTimer <= 0) {
          b.moveStage = 'active';
          b.moveTimer = 1.35;
          const airVx = Math.max(-500, Math.min(500, (pcx - bcx) * 2.25));
          b.vx = airVx;
          b.vy = -820;
          b.bodyTilt = b.facing * 0.24;
          b.motherAngle = 1.25;
          b.sonAngle = 1.55;
          ctx.audio.playFleaGrabSfx();
          ctx.burstParticles(bcx, b.floorY - 6, 14, '#4be38f', 210, 220, 'dust');
          ctx.spawnParticle(bcx, b.floorY - 8, 0, 0, 48, 0.3, '#c9333f', 0, 'ring');
        }
      } else if (b.moveStage === 'active') {
        if (b.grabHitDone) {
          b.grabTimer = (b.grabTimer ?? 0) + dt;
          b.vx = 0;
          b.vy = 0;
          // Lock pilgrim neatly at chest/blade height
          p.vx = 0;
          p.vy = 0;
          b.x = p.x + p.w * 0.5 - b.w * 0.5 - b.facing * 12;
          b.y = p.y - 14;

          if (b.grabStage === 'neckCut') {
            b.sonAngle = -0.3 + Math.min(1, b.grabTimer / 0.22) * 1.9;
            b.motherAngle = -1.75; // poised high for clavicle plunge
            b.danceLean = 0.2;
            if (b.grabTimer >= 0.24) {
              // 2nd beat: downward clavicle stab!
              b.grabStage = 'clavicleStab';
              b.motherAngle = 1.48;
              b.danceLean = 0.38;
              emitBossArc(b, {
                dx: 16,
                dy: 10,
                radius: 62,
                startAng: -1.35,
                endAng: 1.55,
                color: '#ff4d64',
                glowColor: '#4be38f',
                duration: 0.36,
                width: 11,
              });
              ctx.audio.playSaberSlashSfx(true, true);
              ctx.burstParticles(p.x + p.w * 0.5, p.y + 16, 18, '#ff4d64', 240, 160, 'spark');
              ctx.burstParticles(p.x + p.w * 0.5, p.y + 16, 10, '#4be38f', 200, 120, 'spark');
              hitPlayerFromFlea(ctx, b, 1, 360, 0.78, true);
            }
          } else {
            b.motherAngle = 1.48;
            b.danceLean = 0.38;
            if (b.grabTimer >= 0.48) {
              b.moveStage = 'recover';
              b.moveTimer = 0.46;
              b.grabHitDone = false;
              b.grabStage = 'none';
              b.bodyTilt = 0;
              b.vy = -280;
              b.vx = -b.facing * 260;
            }
          }
          break;
        }

        // Predator air arc — track lightly as she descends!
        if (b.vy > -80) {
          b.motherAngle = 1.32;
          b.sonAngle = 1.62;
          b.danceLean = 0.3;
        }
        // Catch pilgrim while diving downward
        if (
          b.vy > 0 &&
          rectsOverlap({ x: b.x - 10, y: b.y - 4, w: b.w + 20, h: b.h + 14 }, p) &&
          p.invulnTimer <= 0 &&
          p.dashTimer <= 0
        ) {
          b.grabHitDone = true;
          b.grabStage = 'neckCut';
          b.grabTimer = 0;
          b.x = p.x + p.w * 0.5 - b.w * 0.5 - b.facing * 12;
          b.y = p.y - 14;
          p.vx = 0;
          p.vy = 0;
          // 1st mask immediately on neck slash! (postHit called on clavicle stab finish)
          p.hp = Math.max(0, p.hp - 1);
          p.hitFlashTimer = 0.16;
          ctx.damageTaken += 1;
          ctx.hitstopTimer = 0.06;
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.48);
          emitBossArc(b, {
            dx: 14,
            dy: 4,
            radius: 58,
            startAng: -0.65,
            endAng: 0.75,
            color: '#ff5268',
            glowColor: '#c9333f',
            duration: 0.3,
            width: 10,
          });
          ctx.audio.playSaberSlashSfx(true, false);
          ctx.burstParticles(p.x + p.w * 0.5, p.y + 8, 16, '#c9333f', 220, 140, 'spark');
          break;
        }

        if (b.y + b.h >= b.floorY - 2 && b.vy > 0) {
          b.moveStage = 'recover';
          b.moveTimer = 0.46;
          b.vx *= 0.32;
          b.crouch = 0.82;
          b.bodyTilt = 0;
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.34);
          ctx.burstParticles(bcx, b.floorY - 4, 14, '#8db49c', 190, 260, 'dust');
        }
      } else {
        b.vx *= Math.pow(0.08, dt);
        b.bodyTilt = 0;
        b.motherAngle = 0.25;
        b.sonAngle = -0.55;
        if (b.moveTimer <= 0) {
          b.move = 'mfStalk';
          b.moveStage = 'active';
          b.moveTimer = p2 ? 0.24 : 0.4;
        }
      }
      break;
    }

    // 3) BARRIDO DE EMBESTIDA PELIGROSO:
    //    Spins backward to evade → lunges forward with a fierce slash → chains Barrido Peligroso with mist cloud!
    case 'mfDashSweep': {
      if (b.moveStage === 'windup') {
        b.spinAngle = 1;
        b.spinPhase = (b.spinPhase ?? 0) - b.facing * dt * 28;
        b.motherAngle = -1.2 + Math.sin(b.spinPhase) * 1.4;
        b.sonAngle = 0.8 - Math.sin(b.spinPhase) * 1.4;
        b.danceLean = -0.26;
        if (Math.random() < dt * 18) addMistGhost(b);
        if (b.moveTimer <= 0) {
          b.moveStage = 'active';
          b.comboCount = 0;
          b.facing = pcx >= bcx ? 1 : -1;
          b.vx = b.facing * 700 * spd;
          b.spinAngle = 0;
          b.danceLean = 0.34;
          b.motherAngle = 0.08;
          b.sonAngle = -1.85;
          b.moveTimer = 0.3 / spd;
          addMistGhost(b);
          emitBossArc(b, {
            dx: 24,
            dy: 0,
            radius: 78,
            startAng: -1.15,
            endAng: 0.9,
            color: '#9fffca',
            glowColor: '#3ef08e',
            duration: 0.32,
            width: 11,
          });
          ctx.audio.playSaberSlashSfx(true, false);
        }
      } else if (b.moveStage === 'active') {
        if (Math.random() < dt * 24) addMistGhost(b);
        const reach = { x: bcx + (b.facing === 1 ? -14 : -114), y: b.y + 4, w: 128, h: b.h + 2 };
        if (rectsOverlap(reach, p)) {
          hitPlayerFromFlea(ctx, b, 1, 350, 0.44);
        }
        if (b.moveTimer <= 0) {
          if ((b.comboCount ?? 0) === 0) {
            // Chains immediately into Barrido Peligroso leaving poison mist!
            b.comboCount = 1;
            b.facing = pcx >= bcx ? 1 : -1;
            b.vx = b.facing * 520 * spd;
            b.danceLean = 0.38;
            b.motherAngle = 0.85;
            b.sonAngle = 0.35;
            b.moveTimer = 0.32 / spd;
            addMistGhost(b);
            emitBossArc(b, {
              dx: 28,
              dy: 4,
              radius: 92,
              startAng: -1.65,
              endAng: 1.15,
              color: '#c4ffe0',
              glowColor: '#2bd476',
              duration: 0.4,
              width: 14,
            });
            ctx.audio.playSaberSlashSfx(true, true);
            ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.42);
            spawnMistCloud(ctx, bcx + b.facing * 76, b.floorY - 22, 74);
          } else {
            b.moveStage = 'recover';
            b.moveTimer = 0.46;
          }
        }
      } else {
        b.vx *= Math.pow(0.06, dt);
        b.motherAngle = 0.35;
        b.sonAngle = -0.6;
        if (b.moveTimer <= 0) {
          b.move = 'mfStalk';
          b.moveStage = 'active';
          b.moveTimer = p2 ? 0.24 : 0.38;
        }
      }
      break;
    }

    // 4) FLORECIMIENTO DE LA ESPADA:
    //    Graceful delayed 5-slash combo → clear poised pause → heavy finishing cleave (NO mist!)
    case 'mfSwordBlossom': {
      if (b.moveStage === 'windup') {
        b.poseBlend = 0.85;
        b.facing = pcx >= bcx ? 1 : -1;
        b.vx = 0;
        b.motherAngle = -1.45;
        b.sonAngle = 0.85;
        b.danceLean = -0.2;
        if (b.moveTimer <= 0) {
          b.moveStage = 'active';
          b.comboCount = 0;
          b.moveTimer = 0.02;
        }
      } else if (b.moveStage === 'active') {
        const step = b.comboCount ?? 0;
        if (step < 5) {
          b.vx *= Math.pow(0.06, dt);
          if (b.moveTimer <= 0) {
            const nextStep = step + 1;
            b.comboCount = nextStep;
            b.facing = pcx >= bcx ? 1 : -1;
            b.vx = b.facing * (285 + step * 24) * spd;
            b.danceLean = step % 2 === 0 ? 0.28 : -0.18;
            b.spinAngle = step === 3 ? 1 : 0;
            b.spinPhase = (b.spinPhase ?? 0) + 1.8;
            // Choreograph 5 alternating dual-saber petal swings!
            const angles: [number, number][] = [
              [0.65, -1.75],
              [-1.65, 0.72],
              [-0.45, -1.25],
              [1.05, -0.85],
              [-1.85, 0.55],
            ];
            const [mAng, sAng] = angles[step] ?? [0.4, -0.8];
            b.motherAngle = mAng;
            b.sonAngle = sAng;
            addMistGhost(b);
            emitBossArc(b, {
              dx: 22,
              dy: step % 2 === 0 ? -6 : 6,
              radius: 74 + step * 3,
              startAng: step % 2 === 0 ? -1.45 : 1.35,
              endAng: step % 2 === 0 ? 0.95 : -1.15,
              color: step % 2 === 0 ? '#a9ffd0' : '#f2fff8',
              glowColor: '#3ef08e',
              duration: 0.3,
              width: 9,
            });
            ctx.audio.playSaberSlashSfx(false, false);
            const r = { x: bcx + (b.facing === 1 ? -14 : -106), y: b.y + 4, w: 120, h: b.h + 2 };
            if (rectsOverlap(r, p)) {
              hitPlayerFromFlea(ctx, b, 1, 290, 0.35);
            }
            // Brief dramatic pause after the 5th slash before the heavy finisher!
            if (nextStep === 5) {
              b.moveTimer = p2 ? 0.4 : 0.48;
            } else {
              b.moveTimer = (step % 2 === 0 ? 0.25 : 0.21) / spd;
            }
          } else if (step === 5) {
            // Poised still breath during the pre-finisher pause
            b.spinAngle = 0;
            b.motherAngle = -2.25;
            b.sonAngle = 1.95;
            b.danceLean = -0.22;
          }
        } else {
          // Heavy crossed finishing cleave — NO mist cloud!
          b.vx = b.facing * 500 * spd;
          b.spinAngle = 0;
          b.danceLean = 0.36;
          b.motherAngle = 0.78;
          b.sonAngle = 0.28;
          addMistGhost(b);
          emitBossArc(b, {
            dx: 28,
            dy: -4,
            radius: 96,
            startAng: -1.75,
            endAng: 1.15,
            color: '#f2fff8',
            glowColor: '#72ffc0',
            duration: 0.42,
            width: 13,
          });
          emitBossArc(b, {
            dx: 26,
            dy: 6,
            radius: 86,
            startAng: 1.45,
            endAng: -1.35,
            color: '#9fffd0',
            glowColor: '#3ef08e',
            duration: 0.38,
            width: 10,
          });
          ctx.audio.playSaberSlashSfx(true, false);
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.48);
          ctx.burstParticles(bcx + b.facing * 58, b.y + 44, 16, '#e6f5ed', 235, 130, 'spark');
          const r = { x: bcx + (b.facing === 1 ? -16 : -124), y: b.y, w: 140, h: b.h + 8 };
          if (rectsOverlap(r, p)) {
            hitPlayerFromFlea(ctx, b, 1, 400, 0.52);
          }
          b.moveStage = 'recover';
          b.moveTimer = 0.54;
        }
      } else {
        b.vx *= Math.pow(0.06, dt);
        b.spinAngle = 0;
        b.motherAngle = 0.3;
        b.sonAngle = -0.6;
        if (b.moveTimer <= 0) {
          b.move = 'mfStalk';
          b.moveStage = 'active';
          b.moveTimer = p2 ? 0.24 : 0.4;
        }
      }
      break;
    }

    // 5) ATAQUE RÁPIDO: quickly spins forward executing 1 or 2 crisp slashes
    case 'mfFastAttack': {
      if (b.moveStage === 'windup') {
        b.facing = pcx >= bcx ? 1 : -1;
        b.crouch = 0.62;
        b.motherAngle = -1.9;
        b.sonAngle = 1.1;
        if (b.moveTimer <= 0) {
          b.moveStage = 'active';
          b.comboCount = Math.random() < 0.62 ? 2 : 1;
          b.vx = b.facing * 580 * spd;
          b.spinAngle = 1;
          b.spinPhase = 0;
          b.danceLean = 0.32;
          b.motherAngle = 0.45;
          b.sonAngle = -0.9;
          b.moveTimer = 0.2 / spd;
          addMistGhost(b);
          emitBossArc(b, {
            dx: 22,
            dy: -4,
            radius: 72,
            startAng: -1.35,
            endAng: 1.0,
            color: '#a8ffd0',
            glowColor: '#3ef08e',
            duration: 0.26,
            width: 10,
          });
          ctx.audio.playSaberSlashSfx(true, false);
        }
      } else if (b.moveStage === 'active') {
        b.spinPhase = (b.spinPhase ?? 0) + dt * 26;
        const r = { x: bcx + (b.facing === 1 ? -14 : -96), y: b.y + 6, w: 110, h: b.h - 2 };
        if (rectsOverlap(r, p)) {
          hitPlayerFromFlea(ctx, b, 1, 310, 0.34);
        }
        if (b.moveTimer <= 0) {
          b.comboCount = (b.comboCount ?? 1) - 1;
          if ((b.comboCount ?? 0) > 0) {
            b.facing = pcx >= bcx ? 1 : -1;
            b.vx = b.facing * 540 * spd;
            b.motherAngle = -0.55;
            b.sonAngle = 0.72;
            b.moveTimer = 0.19 / spd;
            addMistGhost(b);
            emitBossArc(b, {
              dx: 22,
              dy: 4,
              radius: 74,
              startAng: 1.15,
              endAng: -1.25,
              color: '#e8fff2',
              glowColor: '#3ef08e',
              duration: 0.26,
              width: 10,
            });
            ctx.audio.playSaberSlashSfx(true, false);
          } else {
            b.moveStage = 'recover';
            b.moveTimer = 0.34;
            b.spinAngle = 0;
          }
        }
      } else {
        b.vx *= Math.pow(0.06, dt);
        b.spinAngle = 0;
        b.motherAngle = 0.25;
        b.sonAngle = -0.55;
        if (b.moveTimer <= 0) {
          b.move = 'mfStalk';
          b.moveStage = 'active';
          b.moveTimer = p2 ? 0.2 : 0.34;
        }
      }
      break;
    }

    // 6) ATAQUE LENTO:
    //    YELLOW PROTECTION active! 2 deliberate wide slashes with optional spinning sword flourish in between.
    case 'mfSlowAttack': {
      b.yellowPhase = true;
      b.invulnerable = true;
      if (b.moveStage === 'windup') {
        b.poseBlend = 0.9;
        b.facing = pcx >= bcx ? 1 : -1;
        b.vx = 0;
        b.motherAngle = -2.35;
        b.sonAngle = -1.65;
        b.danceLean = -0.18;
        if (b.moveTimer <= 0) {
          b.moveStage = 'active';
          b.comboCount = 0;
          b.flourishPending = Math.random() < (p2 ? 0.85 : 0.72);
          b.moveTimer = 0.04;
        }
      } else if (b.moveStage === 'active') {
        b.vx *= Math.pow(0.08, dt);
        if ((b.comboCount ?? 0) === 1 && !b.flourishPending && b.spinAngle) {
          b.spinPhase = (b.spinPhase ?? 0) + dt * 32;
          b.motherAngle = Math.sin(b.spinPhase) * 2.4;
          b.sonAngle = -Math.sin(b.spinPhase) * 2.4;
        }
        if (b.moveTimer <= 0) {
          const step = b.comboCount ?? 0;
          b.facing = pcx >= bcx ? 1 : -1;
          if (step === 0) {
            // 1st heavy slow cleave
            b.comboCount = 1;
            b.vx = b.facing * 350 * spd;
            b.danceLean = 0.28;
            b.motherAngle = 0.75;
            b.sonAngle = -0.45;
            emitBossArc(b, {
              dx: 24,
              dy: -4,
              radius: 86,
              startAng: -1.65,
              endAng: 1.15,
              color: '#f4d86c',
              glowColor: '#4be38f',
              duration: 0.38,
              width: 12,
            });
            ctx.audio.playSaberSlashSfx(false, false);
            const r = { x: bcx + (b.facing === 1 ? -14 : -112), y: b.y + 2, w: 126, h: b.h + 4 };
            if (rectsOverlap(r, p)) hitPlayerFromFlea(ctx, b, 1, 330, 0.42);
            b.moveTimer = b.flourishPending ? 0.3 / spd : 0.42 / spd;
          } else if (step === 1 && b.flourishPending) {
            // Optional chained swirling 360° sword flourish (floreo) between the 2 slow slashes!
            b.flourishPending = false;
            b.spinAngle = 1;
            b.spinPhase = 0;
            b.vx = b.facing * 270 * spd;
            b.danceLean = 0.14;
            addMistGhost(b);
            emitBossArc(b, {
              dx: 4,
              dy: 0,
              radius: 76,
              startAng: 0,
              endAng: Math.PI * 1.85,
              color: '#f7e182',
              glowColor: '#3ef08e',
              duration: 0.4,
              width: 10,
            });
            emitBossArc(b, {
              dx: 4,
              dy: 0,
              radius: 58,
              startAng: Math.PI,
              endAng: Math.PI * 2.85,
              color: '#9fffca',
              glowColor: '#f2d36b',
              duration: 0.36,
              width: 7,
            });
            ctx.audio.playSaberSlashSfx(true, false);
            ctx.burstParticles(bcx + b.facing * 24, b.y + 42, 12, '#f2d36b', 200, 95, 'spark');
            const r = { x: bcx - 66, y: b.y + 6, w: 132, h: b.h };
            if (rectsOverlap(r, p)) hitPlayerFromFlea(ctx, b, 1, 295, 0.38);
            b.moveTimer = 0.38 / spd;
          } else {
            // 2nd heavy yellow-protected cleave
            b.vx = b.facing * 390 * spd;
            b.spinAngle = 0;
            b.danceLean = 0.34;
            b.motherAngle = -0.35;
            b.sonAngle = 0.85;
            emitBossArc(b, {
              dx: 26,
              dy: 2,
              radius: 92,
              startAng: 1.55,
              endAng: -1.35,
              color: '#f4d86c',
              glowColor: '#3ef08e',
              duration: 0.42,
              width: 13,
            });
            ctx.audio.playSaberSlashSfx(false, false);
            const r = { x: bcx + (b.facing === 1 ? -16 : -118), y: b.y, w: 134, h: b.h + 6 };
            if (rectsOverlap(r, p)) hitPlayerFromFlea(ctx, b, 1, 370, 0.48);
            b.moveStage = 'recover';
            b.moveTimer = 0.5;
          }
        }
      } else {
        b.yellowPhase = false;
        b.invulnerable = false;
        b.vx *= Math.pow(0.06, dt);
        b.spinAngle = 0;
        b.motherAngle = 0.28;
        b.sonAngle = -0.58;
        if (b.moveTimer <= 0) {
          b.move = 'mfStalk';
          b.moveStage = 'active';
          b.moveTimer = p2 ? 0.26 : 0.42;
        }
      }
      break;
    }

    default:
      b.move = 'mfStalk';
      b.moveTimer = 0.35;
      break;
  }

  // Gravity & arena bounds (skip while pinned in midair grab)
  if (!b.grabHitDone) {
    b.vy = Math.min(920, b.vy + GRAVITY * dt);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y + b.h > b.floorY) {
      b.y = b.floorY - b.h;
      b.vy = 0;
    }
    if (b.x < b.arenaMinX) {
      b.x = b.arenaMinX;
      b.vx = Math.abs(b.vx) * 0.45;
    } else if (b.x + b.w > b.arenaMaxX) {
      b.x = b.arenaMaxX - b.w;
      b.vx = -Math.abs(b.vx) * 0.45;
    }
  }

  updateCapeAndGhosts(b, dt);
}
