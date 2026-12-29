import {
  PHYSICS,
  applyDamageToPlayer,
  applyHealTick,
  applyJump,
  applyVariableJumpCut,
  canJump,
  damageBoss,
  determineSlashDirection,
  getSlashHitbox,
  moveAndCollidePlayer,
  rectsOverlap,
} from '../physics';
import type { ControllerContext } from './types';

export function updateCloak(ctx: ControllerContext, dt: number): void {
  const p = ctx.player;
  const anchorX = p.x + p.w / 2;
  const anchorY = p.y + 18;
  p.cloakPhase += dt * 5.2;
  p.cloakPoints[0].x = anchorX;
  p.cloakPoints[0].y = anchorY;
  for (let i = 1; i < p.cloakPoints.length; i++) {
    const prev = p.cloakPoints[i - 1];
    const pt = p.cloakPoints[i];
    const wind = -26 - Math.sin(p.cloakPhase + i * 0.65) * 16;
    const targetX = prev.x - p.facing * 5 + wind * 0.15;
    const targetY = prev.y + 6;
    const k = Math.min(1, dt * 16);
    pt.x += (targetX - pt.x) * k;
    pt.y += (targetY - pt.y) * k;
  }
}

export function updatePlayerState(ctx: ControllerContext, dt: number): void {
  const p = ctx.player;
  const left = ctx.isHeld('KeyA', 'ArrowLeft', 'left');
  const right = ctx.isHeld('KeyD', 'ArrowRight', 'right');
  const up = ctx.isHeld('KeyW', 'ArrowUp', 'up');
  const down = ctx.isHeld('KeyS', 'ArrowDown', 'down');
  const jumpHeld = ctx.isHeld('Space', 'KeyZ', 'jump');
  const healHeld = ctx.isHeld('KeyQ', 'KeyH', 'heal');

  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.hitFlashTimer = Math.max(0, p.hitFlashTimer - dt);
  p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
  p.dashBufferTimer = Math.max(0, p.dashBufferTimer - dt);
  p.slashBufferTimer = Math.max(0, p.slashBufferTimer - dt);
  p.diveBufferTimer = Math.max(0, p.diveBufferTimer - dt);
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.rollCooldown = Math.max(0, p.rollCooldown - dt);
  p.diveCooldown = Math.max(0, p.diveCooldown - dt);
  p.wallJumpLockTimer = Math.max(0, p.wallJumpLockTimer - dt);
  p.slashCooldown = Math.max(0, p.slashCooldown - dt);
  p.landRollTimer = Math.max(0, p.landRollTimer - dt);
  p.doubleJumpSpinTimer = Math.max(0, p.doubleJumpSpinTimer - dt);
  p.skidTimer = Math.max(0, p.skidTimer - dt);

  p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
  p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

  if (!p.grounded) {
    if (p.wallSlide || p.dashTimer > 0) {
      p.airPeakY = p.y;
      p.maxAirFallSpeed = 0;
    } else {
      if (p.y < p.airPeakY) p.airPeakY = p.y;
      if (p.vy > p.maxAirFallSpeed) p.maxAirFallSpeed = p.vy;
    }
  } else {
    p.airPeakY = p.y;
  }

  // Crouch state when holding down while grounded and stationary
  p.crouching =
    p.grounded &&
    down &&
    !left &&
    !right &&
    Math.abs(ctx.analogX) < 0.15 &&
    p.dashTimer <= 0 &&
    p.rollTimer <= 0 &&
    p.landRollTimer <= 0 &&
    p.slashTimer <= 0 &&
    !p.healing;

  // Idle gaze / head look-around animation when standing still
  if (p.grounded && Math.abs(p.vx) < 12 && !p.healing && p.slashTimer <= 0 && !p.crouching) {
    p.idleTime += dt;
    if (p.idleTime > 2.2) {
      const cycle = Math.floor((p.idleTime - 2.2) / 2.6) % 4;
      p.idleLookDir = cycle === 0 ? 1 : cycle === 1 ? 0 : cycle === 2 ? -1 : 0;
    } else {
      p.idleLookDir = 0;
    }
  } else {
    p.idleTime = 0;
    p.idleLookDir = 0;
  }

  if (
    healHeld &&
    !left &&
    !right &&
    Math.abs(ctx.analogX) < 0.15 &&
    p.grounded &&
    p.dashTimer <= 0 &&
    p.rollTimer <= 0 &&
    p.slashTimer <= 0
  ) {
    const healed = applyHealTick(p, dt);
    if (p.healing && Math.random() < 0.45) {
      ctx.spawnParticle(
        p.x + Math.random() * p.w,
        p.y + p.h,
        (Math.random() - 0.5) * 40,
        -120 - Math.random() * 60,
        3,
        0.4,
        '#a8c7d8',
        -60,
        'soul'
      );
    }
    if (healed) {
      ctx.audio.playHeal();
      ctx.spawnParticle(p.x + p.w / 2, p.y + p.h / 2, 0, 0, 36, 0.38, '#efe7d6', 0, 'ring');
      ctx.burstParticles(p.x + p.w / 2, p.y + p.h / 2, 14, '#efe7d6', 140, -40, 'soul');
      ctx.emitHud();
    }
  } else {
    p.healing = false;
    p.healTimer = 0;
  }

  if (p.diveBufferTimer > 0 && !p.grounded && !p.diveActive && p.diveCooldown <= 0) {
    p.diveBufferTimer = 0;
    p.diveActive = true;
    p.dashTimer = 0;
    p.rollTimer = 0;
    p.vx *= 0.2;
    p.vy = PHYSICS.diveSpeed;
    p.squashX = 0.72;
    p.squashY = 1.32;
    ctx.audio.playSlash();
    ctx.spawnParticle(p.x + p.w / 2, p.y + p.h / 2, 0, 0, 30, 0.25, '#d93746', 0, 'ring');
  }

  if (p.dashBufferTimer > 0 && !p.diveActive) {
    if (p.hasDash && p.dashCooldown <= 0 && (p.grounded || p.airDashesUsed < 1)) {
      p.dashBufferTimer = 0;
      p.dashTimer = PHYSICS.dashDuration;
      p.dashCooldown = PHYSICS.dashCooldown;
      p.dashDir = left || ctx.analogX < -0.25 ? -1 : right || ctx.analogX > 0.25 ? 1 : p.facing;
      p.facing = p.dashDir;
      p.vy = 0;
      if (!p.grounded) p.airDashesUsed++;
      p.squashX = 1.28;
      p.squashY = 0.78;
      ctx.audio.playDash();
      ctx.burstParticles(p.x + p.w / 2, p.y + p.h / 2, 10, '#c9333f', 135, 0, 'ash');
    } else if (!p.hasDash && p.rollCooldown <= 0 && p.grounded) {
      p.dashBufferTimer = 0;
      p.rollTimer = PHYSICS.rollDuration;
      p.rollCooldown = PHYSICS.rollCooldown;
      p.rollDir = left || ctx.analogX < -0.25 ? -1 : right || ctx.analogX > 0.25 ? 1 : p.facing;
      p.facing = p.rollDir;
      p.squashX = 1.22;
      p.squashY = 0.76;
      ctx.audio.playDash();
      ctx.burstParticles(p.x + p.w / 2, p.y + p.h - 4, 8, '#c9333f', 110, 120, 'dust');
    }
  }

  const digitalX = (right ? 1 : 0) - (left ? 1 : 0);
  const inputX = Math.abs(ctx.analogX) > 0.14 ? ctx.analogX : digitalX;
  p.moveInputX = inputX;

  if (p.diveActive) {
    p.vy = PHYSICS.diveSpeed;
    p.vx = inputX * 140;
    if (Math.random() < 0.7) {
      ctx.spawnParticle(
        p.x + Math.random() * p.w,
        p.y + p.h,
        (Math.random() - 0.5) * 45,
        -180,
        2.6,
        0.22,
        Math.random() > 0.5 ? '#c9333f' : '#efe7d6',
        0,
        'spark'
      );
    }
  } else if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    p.vx = p.dashDir * PHYSICS.dashSpeed;
    p.vy = 0;
    ctx.dashGhosts.push({ x: p.x, y: p.y, facing: p.facing, alpha: 0.75 });
  } else if (p.rollTimer > 0) {
    p.rollTimer -= dt;
    p.vx = p.rollDir * PHYSICS.rollSpeed;
    p.vy = Math.min(PHYSICS.maxFallSpeed, p.vy + PHYSICS.gravity * dt);
    if (Math.random() < 0.55) {
      ctx.dashGhosts.push({ x: p.x, y: p.y, facing: p.facing, alpha: 0.45 });
    }
  } else if (p.landRollTimer > 0) {
    // High-fall tuck roll absorbs impact momentum smoothly
    p.vx = p.landRollDir * Math.max(195, Math.abs(p.vx) * 0.92);
    p.vy = Math.min(PHYSICS.maxFallSpeed, p.vy + PHYSICS.gravity * dt);
    if (Math.random() < 0.55) {
      ctx.spawnParticle(
        p.x + p.w / 2 - p.landRollDir * 8,
        p.y + p.h - 2,
        -p.landRollDir * (45 + Math.random() * 65),
        -25 - Math.random() * 45,
        2.6,
        0.28,
        '#9c968e',
        180,
        'dust'
      );
    }
  } else {
    if (Math.abs(inputX) > 0.08 && !p.healing && p.wallJumpLockTimer <= 0) {
      const nextFacing = (inputX > 0 ? 1 : -1) as 1 | -1;
      // Trigger sharp turn-around skid when reversing direction at running speed on ground
      if (p.grounded && nextFacing !== p.facing && Math.abs(p.vx) > 210) {
        p.skidTimer = 0.16;
        p.squashX = 0.88;
        p.squashY = 1.08;
        ctx.burstParticles(p.x + p.w / 2, p.y + p.h, 5, '#9d9790', 95, 160, 'dust');
      }
      p.lastFacing = p.facing;
      p.facing = nextFacing;
      const accel = p.grounded ? PHYSICS.runAccel : PHYSICS.airAccel;
      const targetSpeed = inputX * PHYSICS.runSpeed;
      if (Math.abs(p.vx - targetSpeed) <= accel * dt) {
        p.vx = targetSpeed;
      } else {
        p.vx += Math.sign(targetSpeed - p.vx) * accel * dt;
      }
    } else if (p.wallJumpLockTimer <= 0) {
      const decel = p.grounded ? PHYSICS.runDecel : PHYSICS.airDecel;
      if (Math.abs(p.vx) <= decel * dt) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * decel * dt;
    }

    const maxFall = p.wallSlide ? PHYSICS.wallSlideMaxSpeed : PHYSICS.maxFallSpeed;
    p.vy = Math.min(maxFall, p.vy + PHYSICS.gravity * dt);
  }

  if (p.wallSlide && !p.grounded && Math.random() < 0.35) {
    const wallX = p.onWall === 1 ? p.x + p.w : p.x;
    ctx.spawnParticle(
      wallX,
      p.y + 12 + Math.random() * 24,
      -p.onWall * (20 + Math.random() * 45),
      -40 - Math.random() * 60,
      2.1,
      0.26,
      '#c2bcc8',
      120,
      'dust'
    );
  }

  if (p.jumpBufferTimer > 0 && p.dashTimer <= 0) {
    const mode = canJump(p);
    if (mode) {
      p.rollTimer = 0;
      applyJump(p, mode);
      ctx.audio.playJump(mode === 'double' || mode === 'wall');
      if (mode === 'double') {
        p.doubleJumpSpinTimer = 0.28;
        ctx.spawnParticle(p.x + p.w / 2, p.y + p.h, 0, 0, 26, 0.3, '#efe7d6', 0, 'ring');
        ctx.burstParticles(p.x + p.w / 2, p.y + p.h, 10, '#a8c7d8', 130, 80, 'silk');
      } else if (mode === 'wall') {
        const wallX = p.lastWallDir === 1 ? p.x + p.w : p.x;
        ctx.spawnParticle(wallX, p.y + p.h * 0.5, 0, 0, 22, 0.25, '#efe7d6', 0, 'ring');
        ctx.burstParticles(wallX, p.y + p.h * 0.5, 8, '#c9333f', 120, 140, 'ash');
      } else {
        ctx.burstParticles(p.x + p.w / 2, p.y + p.h, 5, '#8e93a8', 95, 160, 'dust');
      }
    }
  }

  if (!jumpHeld && ctx.jumpWasHeld) {
    applyVariableJumpCut(p);
  }
  ctx.jumpWasHeld = jumpHeld;

  const dropThrough = down && p.grounded && !jumpHeld;
  const prevX = p.x;
  const res = moveAndCollidePlayer(p, dt, ctx.room, ctx.brokenWalls, ctx.openedGates, dropThrough);
  if (p.grounded) {
    p.walkDistance += Math.abs(p.x - prevX);
  }
  if (res.landed) {
    const fallPeak = Math.max(res.impactSpeed, p.maxAirFallSpeed);
    const fallDistance = p.y - p.airPeakY;
    p.maxAirFallSpeed = 0;
    p.airPeakY = p.y;
    if (p.diveActive) {
      executeDiveImpact(ctx);
    } else if (fallDistance >= 285 && fallPeak >= 780) {
      // High-fall acrobatic safety roll only triggers after a genuine high drop!
      p.landRollTimer = 0.28;
      p.landRollDir = Math.abs(p.vx) > 20 ? (Math.sign(p.vx) as 1 | -1) : p.facing;
      p.squashX = 1.18;
      p.squashY = 0.82;
      ctx.audio.playDash();
      ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.16);
      ctx.spawnParticle(p.x + p.w / 2, p.y + p.h - 4, 0, 0, 28, 0.24, '#efe7d6', 0, 'ring');
      ctx.burstParticles(p.x + p.w / 2, p.y + p.h, 12, '#8f8984', 155, 160, 'dust');
      ctx.burstParticles(p.x + p.w / 2, p.y + p.h - 6, 6, '#c9333f', 110, 110, 'ash');
    } else if (res.impactSpeed > 180) {
      p.squashX = 1.24;
      p.squashY = 0.78;
      ctx.audio.playLand();
      ctx.burstParticles(p.x + p.w / 2, p.y + p.h, 5, '#6a6f82', 90, 120, 'dust');
    }
  }

  if (p.slashBufferTimer > 0 && p.slashCooldown <= 0 && !p.healing) {
    p.slashBufferTimer = 0;
    p.slashTimer = PHYSICS.slashDuration;
    p.slashCooldown = PHYSICS.slashCooldown;
    p.slashDir = determineSlashDirection(p.facing, up, down, p.grounded);
    p.attackCombo = p.attackCombo === 0 ? 1 : 0;
    p.slashHitIds.clear();
    ctx.audio.playSlash();
  }

  if (p.slashTimer > 0) {
    p.slashTimer -= dt;
    resolveSlashHits(ctx);
  }

  for (const sp of ctx.room.spikes) {
    if (rectsOverlap(p, sp)) {
      if (p.diveActive && sp.pogoable) {
        p.diveActive = false;
        p.diveCooldown = 0.15;
        p.vy = PHYSICS.pogoVelocity * 1.1;
        p.doubleJumpUsed = false;
        p.airDashesUsed = 0;
        ctx.audio.playHit(false);
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.3);
        ctx.spawnParticle(p.x + p.w / 2, sp.y, 0, 0, 32, 0.25, '#a8c7d8', 0, 'ring');
        ctx.burstParticles(p.x + p.w / 2, sp.y, 12, '#efe7d6', 190, 220, 'spark');
        continue;
      }
      if (applyDamageToPlayer(p, 1)) {
        ctx.damageTaken++;
        ctx.audio.playPlayerHurt();
        ctx.shakeTrauma = 0.6;
        ctx.hitstopTimer = 0.055;
        p.vy = -460;
        ctx.burstParticles(p.x + p.w / 2, p.y + p.h, 14, '#efe7d6', 210, 320, 'crack');
        ctx.handlePlayerPostHit();
      }
    }
  }

  if (p.y > ctx.room.height + 120) {
    ctx.damageTaken++;
    applyDamageToPlayer(p, 1);
    if (p.hp <= 0) {
      ctx.handlePlayerPostHit();
    } else {
      p.x = ctx.player.checkpointX;
      p.y = ctx.player.checkpointY;
      p.vx = 0;
      p.vy = 0;
    }
  }

  updateCloak(ctx, dt);
}

export function executeDiveImpact(ctx: ControllerContext): void {
  const p = ctx.player;
  p.diveActive = false;
  p.diveCooldown = PHYSICS.diveCooldown;
  p.squashX = 1.42;
  p.squashY = 0.62;
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h;
  ctx.audio.playBossSlam();
  ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.58);
  ctx.hitstopTimer = 0.055;
  ctx.spawnParticle(cx, cy - 6, 0, 0, 62, 0.34, '#efe7d6', 0, 'ring');
  ctx.spawnParticle(cx, cy - 6, 0, 0, 48, 0.28, '#c9333f', 0, 'ring');
  ctx.burstParticles(cx, cy - 4, 18, '#efe7d6', 250, 320, 'spark');
  ctx.burstParticles(cx, cy - 4, 12, '#c9333f', 210, 290, 'spark');

  const blast = { x: cx - 78, y: cy - 56, w: 156, h: 72 };
  for (const wall of ctx.room.breakableWalls) {
    if (ctx.brokenWalls.has(wall.id)) continue;
    if (rectsOverlap(blast, wall)) {
      wall.hp -= 2;
      const broken = wall.hp <= 0;
      ctx.audio.playWallCrack(broken);
      if (broken) {
        ctx.brokenWalls.add(wall.id);
        ctx.persistSave();
      }
    }
  }
  for (const e of ctx.enemies) {
    if (e.state === 'ko') continue;
    if (rectsOverlap(blast, e)) {
      e.hp -= Math.round(p.nailDamage * 1.45);
      e.hitFlashTimer = 0.09;
      e.knockVx = Math.sign(e.x + e.w / 2 - cx || 1) * 320;
      p.lucidez = Math.min(p.maxLucidez, p.lucidez + 12);
      const killed = e.hp <= 0;
      ctx.audio.playHit(killed);
      if (killed) {
        e.state = 'ko';
        e.koTimer = 0.35;
      }
    }
  }
  if (ctx.boss && !ctx.boss.defeated && ctx.boss.move !== 'ko' && rectsOverlap(blast, ctx.boss)) {
    const { phaseChanged, defeatedNow } = damageBoss(ctx.boss, Math.round(p.nailDamage * 1.3));
    p.lucidez = Math.min(p.maxLucidez, p.lucidez + 12);
    if (phaseChanged) {
      ctx.boss.move = 'phaseShift';
      ctx.boss.moveStage = 'windup';
      ctx.boss.moveTimer = 1.05;
      ctx.audio.setBossPhase(2);
      ctx.audio.playBossShriek(true);
    } else if (defeatedNow) {
      if (ctx.boss.kind === 'bellKnight') {
        ctx.boss.koTimer = 3.0;
        ctx.audio.playInfantCry();
        ctx.audio.setMood('tower');
      } else {
        ctx.audio.playBossShriek(true);
        ctx.audio.setMood('sanctuary');
      }
    }
  }
}

export function resolveSlashHits(ctx: ControllerContext): void {
  const p = ctx.player;
  const box = getSlashHitbox(p);

  for (const wall of ctx.room.breakableWalls) {
    if (ctx.brokenWalls.has(wall.id) || p.slashHitIds.has(wall.id)) continue;
    if (rectsOverlap(box, wall)) {
      p.slashHitIds.add(wall.id);
      wall.hp -= 1;
      if (wall.requiresDownSlash && p.slashDir === 'down') {
        p.vy = PHYSICS.pogoVelocity;
      }
      const broken = wall.hp <= 0;
      ctx.audio.playWallCrack(broken);
      ctx.shakeTrauma = Math.max(ctx.shakeTrauma, broken ? 0.65 : 0.25);
      ctx.burstParticles(wall.x + wall.w / 2, wall.y + wall.h / 2, broken ? 24 : 8, '#d89a56', broken ? 260 : 140, 400, 'crack');
      if (broken) {
        ctx.brokenWalls.add(wall.id);
        ctx.hitstopTimer = 0.06;
        ctx.persistSave();
      }
    }
  }

  if (p.slashDir === 'down') {
    for (const sp of ctx.room.spikes) {
      if (sp.pogoable && rectsOverlap(box, sp) && !p.slashHitIds.has(`sp_${sp.x}_${sp.y}`)) {
        p.slashHitIds.add(`sp_${sp.x}_${sp.y}`);
        p.vy = PHYSICS.pogoVelocity;
        p.doubleJumpUsed = false;
        p.airDashesUsed = 0;
        ctx.audio.playHit(false);
        ctx.burstParticles(p.x + p.w / 2, sp.y, 7, '#a8c7d8', 150, 220, 'spark');
      }
    }
  }

  // Interactive Sacred Bells: slashing tolls a Seed-of-Life shockwave that freezes enemies!
  for (const bell of ctx.room.bells ?? []) {
    const bellHitId = `bell_${bell.id}`;
    if (p.slashHitIds.has(bellHitId)) continue;
    const bellRect = {
      x: bell.x - bell.radius - 6,
      y: bell.y - bell.radius - 6,
      w: (bell.radius + 6) * 2,
      h: (bell.radius + 6) * 2,
    };
    if (rectsOverlap(box, bellRect)) {
      p.slashHitIds.add(bellHitId);
      if (p.slashDir === 'down') {
        p.vy = PHYSICS.pogoVelocity * 1.05;
        p.doubleJumpUsed = false;
        p.airDashesUsed = 0;
      }
      const rt = ctx.bellStates[bell.id];
      if (rt && rt.cooldownTimer <= 0) {
        rt.cooldownTimer = bell.cooldown;
        rt.ringTimer = 1.1;
        rt.ringMaxTime = 1.1;
        rt.swingVel = (p.slashDir === 'left' ? -1 : 1) * 9.5;
        ctx.audio.playSacredBell(bell.pitch ?? 1.0, 1.0);
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.36);
        ctx.burstParticles(bell.x, bell.y, 18, '#e8f2ff', 220, -20, 'spark');
        ctx.spawnParticle(bell.x, bell.y, 0, 0, 56, 0.55, '#d8ecff', 0, 'seed');

        for (const e of ctx.enemies) {
          if (e.state === 'ko') continue;
          const d = Math.hypot(e.x + e.w * 0.5 - bell.x, e.y + e.h * 0.5 - bell.y);
          if (d <= bell.stunRadius) {
            e.stunTimer = Math.max(e.stunTimer ?? 0, bell.stunDuration);
            e.state = 'patrol';
            ctx.burstParticles(e.x + e.w * 0.5, e.y + e.h * 0.5, 8, '#dcebff', 110, 0, 'spark');
          }
        }
        if (
          ctx.boss &&
          !ctx.boss.defeated &&
          ctx.boss.kind === 'bellKnight' &&
          ctx.boss.move !== 'ko' &&
          (ctx.boss.bellRingCooldown ?? 0) <= 0
        ) {
          const bd = Math.hypot(ctx.boss.x + ctx.boss.w * 0.5 - bell.x, ctx.boss.y + ctx.boss.h * 0.5 - bell.y);
          if (bd <= bell.stunRadius) {
            ctx.boss.stunTimer = bell.stunDuration;
            ctx.boss.bellRingCooldown = 7.5;
            ctx.boss.move = 'stalk';
            ctx.boss.vx = 0;
            ctx.burstParticles(ctx.boss.x + ctx.boss.w * 0.5, ctx.boss.y + ctx.boss.h * 0.5, 16, '#dcebff', 170, 0, 'spark');
          }
        }
      } else {
        ctx.audio.playSacredBell((bell.pitch ?? 1.0) * 1.15, 0.25);
      }
    }
  }

  for (const e of ctx.enemies) {
    if (e.state === 'ko' || p.slashHitIds.has(e.id)) continue;
    if (rectsOverlap(box, e)) {
      p.slashHitIds.add(e.id);
      e.hp -= p.nailDamage;
      e.hitFlashTimer = 0.07;
      e.knockVx = (p.slashDir === 'left' ? -1 : p.slashDir === 'right' ? 1 : e.x + e.w / 2 >= p.x + p.w / 2 ? 1 : -1) * 260;
      p.lucidez = Math.min(p.maxLucidez, p.lucidez + 11);

      if (p.slashDir === 'down') {
        p.vy = PHYSICS.pogoVelocity;
        p.doubleJumpUsed = false;
        p.airDashesUsed = 0;
      }

      const killed = e.hp <= 0;
      ctx.audio.playHit(killed);
      ctx.hitstopTimer = killed ? 0.06 : 0.032;
      ctx.shakeTrauma = Math.max(ctx.shakeTrauma, killed ? 0.45 : 0.24);
      ctx.burstParticles(e.x + e.w / 2, e.y + e.h / 2, killed ? 18 : 9, '#efe7d6', killed ? 250 : 180, 220, 'spark');
      ctx.burstParticles(e.x + e.w / 2, e.y + e.h / 2, killed ? 10 : 5, '#c9333f', killed ? 210 : 150, 260, 'spark');

      if (killed) {
        e.state = 'ko';
        e.koTimer = 0.35;
      }
    }
  }

  for (let i = ctx.projectiles.length - 1; i >= 0; i--) {
    const pr = ctx.projectiles[i];
    if (!pr.parryable) continue;
    const prRect = { x: pr.x - pr.radius, y: pr.y - pr.radius, w: pr.radius * 2, h: pr.radius * 2 };
    if (rectsOverlap(box, prRect)) {
      ctx.audio.playHit(false);
      ctx.hitstopTimer = 0.03;
      p.lucidez = Math.min(p.maxLucidez, p.lucidez + 8);
      if (p.slashDir === 'down') p.vy = PHYSICS.pogoVelocity;
      ctx.burstParticles(pr.x, pr.y, 10, '#a8c7d8', 200, 120, 'silk');
      ctx.projectiles.splice(i, 1);
    }
  }

  if (ctx.boss && !ctx.boss.defeated && ctx.boss.move !== 'ko' && !p.slashHitIds.has('boss')) {
    if (rectsOverlap(box, ctx.boss)) {
      p.slashHitIds.add('boss');
      const { phaseChanged, defeatedNow } = damageBoss(ctx.boss, p.nailDamage);
      p.lucidez = Math.min(p.maxLucidez, p.lucidez + 10);
      if (p.slashDir === 'down') {
        p.vy = PHYSICS.pogoVelocity;
        p.doubleJumpUsed = false;
        p.airDashesUsed = 0;
      } else {
        p.vx = p.slashDir === 'right' ? -150 : 150;
      }
      ctx.hitstopTimer = defeatedNow ? 0.14 : phaseChanged ? 0.1 : 0.038;
      ctx.shakeTrauma = Math.max(ctx.shakeTrauma, defeatedNow ? 0.95 : phaseChanged ? 0.72 : 0.3);
      ctx.audio.playHit(defeatedNow || phaseChanged);
      ctx.burstParticles(
        ctx.boss.x + ctx.boss.w / 2,
        ctx.boss.y + ctx.boss.h / 2,
        defeatedNow ? 36 : phaseChanged ? 24 : 11,
        phaseChanged || defeatedNow ? '#d89a56' : '#efe7d6',
        defeatedNow ? 290 : 210,
        160,
        'silk'
      );
      ctx.burstParticles(
        ctx.boss.x + ctx.boss.w / 2,
        ctx.boss.y + ctx.boss.h / 2,
        phaseChanged || defeatedNow ? 16 : 6,
        '#c9333f',
        220,
        220,
        'spark'
      );

      if (phaseChanged) {
        ctx.boss.move = 'phaseShift';
        ctx.boss.moveStage = 'windup';
        ctx.boss.moveTimer = 1.05;
        ctx.audio.setBossPhase(2);
        if (ctx.boss.kind === 'bellKnight') {
          ctx.audio.playSacredBell(0.72, 1.0);
        } else {
          ctx.audio.playBossShriek(true);
        }
      } else if (defeatedNow) {
        if (ctx.boss.kind === 'bellKnight') {
          ctx.boss.koTimer = 3.0;
          ctx.audio.playInfantCry();
          ctx.audio.setMood('tower');
        } else {
          ctx.audio.playBossShriek(true);
          ctx.audio.setMood('sanctuary');
        }
      }
      ctx.emitHud();
    }
  }
}
