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
import { getSovereignBodyRect, resolveSovereignSlash, damageSovereign } from './sovereignBossSystem';
import type { BossState, EnemyState, LoreTablet, PlayerState, WaterZone } from '../types';
import { naureisDroppedFor } from '../world/accessories';
import { interruptFleaGrab } from './mistFleaBossSystem';
import { damageMoonChoirNode, interruptBerceuse, triggerChildWard } from './moonChoirBossSystem';
import type { ControllerContext } from './types';

export const POISON_RECHARGE_DURATION = 5.5;

/** Act 2 fauna and ants carry Naureis: award them on a kill (no coin modal, just a chime and sparks) */
export function awardNaureisForKill(ctx: ControllerContext, e: EnemyState): void {
  const amount = naureisDroppedFor(e.kind);
  if (amount <= 0) return;
  ctx.naureis = (ctx.naureis ?? 0) + amount;
  ctx.audio?.playCoin?.();
  ctx.burstParticles(e.x + e.w * 0.5, e.y + e.h * 0.5, 4 + amount, '#f2c272', 110, 240, 'spark');
  ctx.persistSave?.();
  ctx.emitHud?.();
}

/** Seconds the pilgrim stays kneeling at the water's edge, and the Lucidez each sip restores */
export const DRINK_DURATION = 2.6;
export const DRINK_SIPS_AT = [2.15, 1.4, 0.65];
const DRINK_LUCIDEZ_PER_SIP = 5;
const DRINK_IDLE_BEFORE = 1.1;
/** Buoyant rest in a 'cenote' pool: the hitbox top settles this far above the surface, and counts as
 * "at the waterline" while within the margin below it */
const FLOAT_REST_DEPTH = 12;
const FLOAT_REST_MARGIN = 4;
/** Vertical speed (px/s) at which a submerged, hands-off pilgrim bobs back up to the surface */
const FLOAT_RISE_SPEED = 110;

/**
 * Where the pilgrim can drink: floating still at the surface of calm water (a 'cenote' zone
 * without current, head above the surface). He lowers his face to the water and sips — the
 * cenote's banks are taller than he is, so the water itself is the only place he can reach it.
 * Returns the point where his face meets the surface.
 */
export function findDrinkSpot(
  p: PlayerState,
  zones: WaterZone[] | undefined
): { x: number; y: number; facing: 1 | -1 } | null {
  if (!p.swimming || !zones) return null;
  const wz = zones.find(
    (z) => z.kind === 'cenote' && (z.flowVx ?? 0) === 0 && rectsOverlap(p, z) && p.y <= z.y + 6
  );
  if (!wz) return null;
  return { x: p.x + p.w * 0.5 + p.facing * 22, y: wz.y, facing: p.facing };
}

const FIRST_DRINK_LORE: LoreTablet = {
  id: 'lore_first_drink',
  x: 0,
  y: 0,
  title: 'Un trago',
  subtitle: 'Por primera vez en todo el viaje',
  kind: 'echo',
  lines: [
    'El peregrino se queda quieto en el agua quieta del cenote y baja el rostro a beber. Nadie lo había visto comer ni beber hasta ahora, y nadie iba a preguntarle por qué.',
    'El agua sabe a sal, a piedra fría y a un cielo que ya no está. Le asienta el fuego que lleva por dentro.',
  ],
};

const FIRST_DRINK_EXPLORER_LINE =
  'El Explorador, chapoteando a tu lado: «Toda la travesía sin probarte un bocado. Empezaba a pensar que te alimentabas de caminar.»';

/** The drink ended: cooldown, and a one-time storybook card the first time in the whole journey. */
export function finishDrink(ctx: ControllerContext): void {
  const p = ctx.player;
  p.drinkCooldown = 6;
  p.swimIdleTimer = 0;
  const firstTime = !ctx.talkedNpcs.has('first_drink_done');
  ctx.emitHud();
  if (!firstTime) return;
  ctx.talkedNpcs.add('first_drink_done');
  ctx.persistSave();
  ctx.clearInputs();
  ctx.activeLore = {
    ...FIRST_DRINK_LORE,
    lines: ctx.explorerRecruited
      ? [...FIRST_DRINK_LORE.lines, FIRST_DRINK_EXPLORER_LINE]
      : FIRST_DRINK_LORE.lines,
  };
  ctx.emitHud();
}

export function applyHarkenbellFactionEffect(
  ctx: ControllerContext,
  target: EnemyState | BossState,
  isBoss: boolean
): void {
  const cx = target.x + target.w * 0.5;
  const cy = target.y + target.h * 0.5;
  if (isBoss) {
    const boss = target as BossState;
    if (boss.kind === 'bellKnight') {
      if ((boss.bellRingCooldown ?? 0) <= 0) {
        boss.stunTimer = Math.max(boss.stunTimer ?? 0, 0.75);
        boss.bellRingCooldown = 5.5;
        boss.move = 'stalk';
        boss.vx = 0;
        ctx.spawnParticle(cx, cy, 0, 0, 56, 0.56, '#dcebff', 0, 'seed');
        ctx.spawnParticle(cx, cy, 0, 0, 68, 0.42, '#a8c7d8', 0, 'ring');
        ctx.burstParticles(cx, cy, 16, '#e8f2ff', 195, -15, 'spark');
      }
    } else {
      // Crimson spider boss goes frenzied from the discordant chime
      boss.frenzyTimer = 3.6;
      ctx.spawnParticle(cx, cy, 0, 0, 64, 0.36, '#ff3b4e', 0, 'ring');
      ctx.burstParticles(cx, cy, 18, '#ff3b4e', 240, -55, 'spark');
    }
    return;
  }

  const enemy = target as EnemyState;
  if (enemy.kind === 'crimsonGate') {
    const nextCharges = (enemy.frenzyCharges ?? 0) + 1;
    enemy.frenzyCharges = nextCharges;
    enemy.frenzyTimer = 6.0;
    enemy.hitFlashTimer = 0.14;
    ctx.audio.playSacredBell(0.74 + nextCharges * 0.18, 0.95);
    ctx.spawnParticle(cx, cy, 0, 0, 56 + nextCharges * 16, 0.42, '#ff3b4e', 0, 'ring');
    ctx.burstParticles(cx, cy, 16 + nextCharges * 6, '#ff4d5a', 235, -35, 'spark');

    if (nextCharges >= 3) {
      ctx.crimsonGateExploded = true;
      enemy.hp = 0;
      enemy.state = 'ko';
      enemy.koTimer = 0.58;
      ctx.audio.playBossSlam();
      ctx.audio.playSporeBurst(1.2);
      ctx.shakeTrauma = 1.0;
      ctx.hitstopTimer = 0.12;
      ctx.spawnParticle(cx, cy, 0, 0, 128, 0.65, '#ff3b4e', 0, 'ring');
      ctx.burstParticles(cx, cy, 38, '#ff4d5a', 360, 120, 'spark');
      ctx.burstParticles(cx, cy, 24, '#e6b87a', 300, 260, 'crack');
      ctx.burstParticles(cx, cy, 18, '#a32436', 240, 200, 'ash');
      ctx.persistSave();
      ctx.emitHud();
    }
    return;
  }

  const isCrimson =
    enemy.kind === 'crawler' ||
    enemy.kind === 'moth' ||
    enemy.kind === 'weaver' ||
    enemy.kind === 'sentinel' ||
    enemy.kind === 'crimsonBrute' ||
    enemy.kind === 'antZealot' ||
    enemy.kind === 'shieldAnt' ||
    enemy.kind === 'crystalMite' ||
    enemy.kind === 'crystalScarab';

  if (isCrimson) {
    enemy.frenzyTimer = 3.8;
    ctx.spawnParticle(cx, cy, 0, 0, 40, 0.34, '#ff3b4e', 0, 'ring');
    ctx.burstParticles(cx, cy, 14, '#ff3b4e', 215, -45, 'spark');
  } else {
    // Distant Star acolytes / wisps are silenced and stunned
    enemy.stunTimer = Math.max(enemy.stunTimer ?? 0, 1.9);
    enemy.state = 'patrol';
    enemy.vx = 0;
    ctx.spawnParticle(cx, cy, 0, 0, 38, 0.52, '#dcebff', 0, 'seed');
    ctx.spawnParticle(cx, cy, 0, 0, 44, 0.38, '#a8c7d8', 0, 'ring');
    ctx.burstParticles(cx, cy, 12, '#dcebff', 145, -10, 'spark');
  }
}

export function getPlayerSitProgress(p: ControllerContext['player']): number {
  if (p.sitState === 'seated') return 1;
  if (p.sitState === 'sittingDown') {
    const t = Math.max(0, Math.min(1, p.sitTimer / 0.38));
    return 1 - Math.pow(1 - t, 3);
  }
  if (p.sitState === 'standingUp') {
    const t = Math.max(0, Math.min(1, p.sitTimer / 0.24));
    return Math.pow(1 - t, 2);
  }
  return 0;
}

export function updateCloak(ctx: ControllerContext, dt: number): void {
  const p = ctx.player;
  const sitDrop = getPlayerSitProgress(p) * 13;
  const anchorX = p.x + p.w / 2;
  const anchorY = p.y + 18 + sitDrop;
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
  p.dropThroughTimer = Math.max(0, (p.dropThroughTimer ?? 0) - dt);
  p.openingPoseTimer = Math.max(0, (p.openingPoseTimer ?? 0) - dt);
  if (p.bellEcho) {
    p.bellEcho.timer = Math.max(0, p.bellEcho.timer - dt);
    if (p.bellEcho.timer <= 0) p.bellEcho = undefined;
  }
  // 毒雾子母刀: regenerate green venom mist automatically after depletion cooldown
  if ((p.poisonRechargeTimer ?? 0) > 0) {
    p.poisonRechargeTimer = Math.max(0, (p.poisonRechargeTimer ?? 0) - dt);
    if (p.poisonRechargeTimer === 0) {
      p.poisonCharge = p.poisonMaxCharge ?? 6;
      if (p.equippedWeapon === 'poisonSabers') {
        ctx.audio.playPoisonMistSfx();
        ctx.spawnParticle(p.x + p.w * 0.5, p.y + p.h * 0.45, 0, 0, 38, 0.36, '#4be38f', 0, 'ring');
        ctx.burstParticles(p.x + p.w * 0.5, p.y + p.h * 0.45, 10, '#4be38f', 120, -40, 'silk');
      }
      ctx.emitHud();
    }
  }
  if (
    left ||
    right ||
    down ||
    healHeld ||
    jumpHeld ||
    Math.abs(ctx.analogX) > 0.12 ||
    p.jumpBufferTimer > 0 ||
    p.dashBufferTimer > 0 ||
    p.slashBufferTimer > 0 ||
    p.diveBufferTimer > 0 ||
    p.slashTimer > 0
  ) {
    p.openingPoseTimer = 0;
  }

  p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
  p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

  if (p.sitState === 'waiting' || p.sitState === 'sittingDown') {
    const decel = 2200 * dt;
    if (Math.abs(p.vx) <= decel) p.vx = 0;
    else p.vx -= Math.sign(p.vx) * decel;
    p.vy = Math.min(PHYSICS.maxFallSpeed, p.vy + PHYSICS.gravity * dt);
    const res = moveAndCollidePlayer(p, dt, ctx.room, ctx.brokenWalls, ctx.openedGates, false);
    if (res.landed && res.impactSpeed > 180) {
      p.squashX = 1.18;
      p.squashY = 0.84;
      ctx.audio.playLand();
    }
    if (p.sitState === 'waiting' && p.grounded) {
      p.sitState = 'sittingDown';
      p.sitTimer = 0;
      ctx.audio.playFootstep(0.14);
      ctx.burstParticles(p.x + p.w / 2, p.y + p.h, 5, '#8f8984', 60, 140, 'dust');
    } else if (p.sitState === 'sittingDown') {
      p.sitTimer += dt;
      if (p.sitTimer >= 0.38) {
        p.sitState = 'seated';
        p.sitTimer = 0;
        p.vx = 0;
        ctx.burstParticles(p.x + p.w / 2, p.y + p.h - 2, 6, '#9c968e', 55, 130, 'dust');
        ctx.inventoryOpen = true;
        ctx.clearInputs();
        ctx.emitHud();
      }
    }
    updateCloak(ctx, dt);
    return;
  }

  if (p.sitState === 'standingUp') {
    const wantsAction =
      left ||
      right ||
      up ||
      down ||
      jumpHeld ||
      healHeld ||
      Math.abs(ctx.analogX) > 0.14 ||
      p.jumpBufferTimer > 0 ||
      p.dashBufferTimer > 0 ||
      p.slashBufferTimer > 0 ||
      p.diveBufferTimer > 0;
    if (wantsAction) {
      p.sitState = 'none';
      p.sitTimer = 0;
    } else {
      const decel = 2200 * dt;
      if (Math.abs(p.vx) <= decel) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * decel;
      p.vy = Math.min(PHYSICS.maxFallSpeed, p.vy + PHYSICS.gravity * dt);
      moveAndCollidePlayer(p, dt, ctx.room, ctx.brokenWalls, ctx.openedGates, false);
      p.sitTimer += dt;
      if (p.sitTimer >= 0.24) {
        p.sitState = 'none';
        p.sitTimer = 0;
      }
      updateCloak(ctx, dt);
      return;
    }
  }

/** Drink while floating: after a moment of stillness in calm water, the pilgrim lowers his face
 * and sips without moving (he has not eaten or drunk in the whole journey). */
  if (p.drinkCooldown > 0) p.drinkCooldown = Math.max(0, p.drinkCooldown - dt);
  const drinkInterrupted =
    left ||
    right ||
    up ||
    down ||
    healHeld ||
    jumpHeld ||
    Math.abs(ctx.analogX) > 0.14 ||
    p.jumpBufferTimer > 0 ||
    p.dashBufferTimer > 0 ||
    p.slashBufferTimer > 0 ||
    p.diveBufferTimer > 0 ||
    (!p.grounded && !p.swimming) ||
    p.invulnTimer > 0 ||
    p.hitFlashTimer > 0 ||
    Boolean(ctx.inventoryOpen) ||
    Boolean(ctx.activeDialogue) ||
    Boolean(ctx.activeLore) ||
    Boolean(ctx.shopOpen);
  if (p.drinkTimer > 0) {
    if (drinkInterrupted) {
      p.drinkTimer = 0;
      p.drinkCooldown = 1.4;
    } else {
      p.vx = 0;
      // Afloat, buoyancy keeps the body at the waterline while he sips; on land, gravity applies
      p.vy = p.swimming ? 0 : Math.min(PHYSICS.maxFallSpeed, p.vy + PHYSICS.gravity * dt);
      moveAndCollidePlayer(p, dt, ctx.room, ctx.brokenWalls, ctx.openedGates, false);
      const prev = p.drinkTimer;
      p.drinkTimer = Math.max(0, p.drinkTimer - dt);
      for (const sipAt of DRINK_SIPS_AT) {
        if (prev > sipAt && p.drinkTimer <= sipAt) {
          p.drinkSips += 1;
          p.lucidez = Math.min(p.maxLucidez, p.lucidez + DRINK_LUCIDEZ_PER_SIP);
          ctx.audio?.playDrink?.();
          ctx.spawnParticle(p.drinkSpotX, p.drinkSpotY + 2, 0, 0, 9, 0.6, '#9df2f7', 0, 'ring');
          ctx.burstParticles(p.drinkSpotX, p.drinkSpotY, 4, '#9df2f7', 55, 160, 'spark');
        }
      }
      if (p.drinkTimer === 0) finishDrink(ctx);
      updateCloak(ctx, dt);
      return;
    }
  } else if (
    p.drinkCooldown <= 0 &&
    p.swimIdleTimer > DRINK_IDLE_BEFORE &&
    p.hp > 0 &&
    !p.healing &&
    p.slashTimer <= 0 &&
    p.rollTimer <= 0 &&
    p.landRollTimer <= 0 &&
    p.dashTimer <= 0 &&
    !p.diveActive &&
    !drinkInterrupted
  ) {
    const spot = findDrinkSpot(p, ctx.room.waterZones);
    if (spot) {
      p.drinkTimer = DRINK_DURATION;
      p.drinkSips = 0;
      p.drinkSpotX = spot.x;
      p.drinkSpotY = spot.y;
      p.drinkFacing = spot.facing;
      p.swimIdleTimer = 0;
      p.vx = 0;
      p.vy = 0;
      updateCloak(ctx, dt);
      return;
    }
  }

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
    if (p.equippedWeapon === 'harkenbell') {
      ctx.audio.playHarkenbellSlashSfx(false);
      ctx.spawnParticle(p.x + p.w / 2, p.y + p.h / 2, 0, 0, 32, 0.28, '#dcebff', 0, 'ring');
    } else if (p.equippedWeapon === 'poisonSabers') {
      const poisoned = (p.poisonCharge ?? 0) > 0 && (p.poisonRechargeTimer ?? 0) <= 0;
      ctx.audio.playSaberSlashSfx(true, poisoned);
      ctx.spawnParticle(p.x + p.w / 2, p.y + p.h / 2, 0, 0, 30, 0.24, poisoned ? '#4be38f' : '#a8b8c0', 0, 'ring');
    } else {
      ctx.audio.playSlash();
      ctx.spawnParticle(p.x + p.w / 2, p.y + p.h / 2, 0, 0, 30, 0.25, '#d93746', 0, 'ring');
    }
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

  // Act 2 — Aqueduct river currents & Cenote buoyant swim physics
  const activeWater = (ctx.room.waterZones ?? []).find((wz) => rectsOverlap(p, wz));
  if (activeWater) {
    p.doubleJumpUsed = false;
    p.airDashesUsed = 0;
    p.maxAirFallSpeed = 0;
    p.airPeakY = p.y;
    if (activeWater.kind === 'river') {
      const flow = activeWater.flowVx ?? 0;
      p.vx += flow * dt * 4.2;
      if (flow > 0) {
        p.vx = Math.min(460, Math.max(-165, p.vx));
      } else if (flow < 0) {
        p.vx = Math.max(-460, Math.min(165, p.vx));
      }
      if ((activeWater.flowVy ?? 0) !== 0) {
        p.vy += (activeWater.flowVy ?? 0) * dt * 2.5;
      }
      if (Math.random() < 0.35) {
        ctx.spawnParticle(
          p.x + p.w * 0.5 + (Math.random() - 0.5) * 18,
          p.y + p.h - 4,
          flow * 0.35 + (Math.random() - 0.5) * 30,
          -40 - Math.random() * 40,
          2.6,
          0.32,
          '#8be3ea',
          140,
          'spark'
        );
      }
    } else if (activeWater.kind === 'cenote') {
      // Buoyant swimming: the pilgrim floats smoothly. Falling fast into the pool yields
      // soft hydrodynamic deceleration + a gentle plunge instead of an abrupt velocity clamp,
      // then buoyancy springs the body back to the waterline.
      p.vy -= PHYSICS.gravity * dt;
      if (down) {
        p.vy = Math.min(250, p.vy + 460 * dt);
      } else if (jumpHeld) {
        p.vy = Math.max(-295, p.vy - 1080 * dt);
      } else if (p.y < activeWater.y + FLOAT_REST_MARGIN) {
        const depthErr = activeWater.y - FLOAT_REST_DEPTH - p.y;
        p.vy += depthErr * 10.5 * dt;
        // Soft exponential damping lets high falls sink gracefully then settle without snapping
        p.vy *= Math.pow(p.vy > 120 ? 0.08 : 0.035, dt);
      } else {
        // deep and hands off: buoyancy carries the body back up smoothly
        p.vy += (-FLOAT_RISE_SPEED - p.vy) * Math.min(1, 2.8 * dt);
      }
      // Gentle upper cap on entry plunge speed (decays naturally via drag above)
      if (p.vy > 360) p.vy = 360;
      if (p.jumpBufferTimer > 0 && p.y < activeWater.y + 24) {
        p.vy = -565;
        p.jumpBufferTimer = 0;
        p.grounded = false;
        ctx.audio.playJump(false);
        ctx.burstParticles(p.x + p.w * 0.5, activeWater.y + 4, 10, '#62d9e6', 140, 200, 'spark');
      } else if (p.jumpBufferTimer > 0 && p.swimStrokeCooldown <= 0) {
        // Underwater breaststroke: tap Jump below the surface for a short forward-and-up impulse
        p.swimStrokeCooldown = 0.5;
        p.vx = Math.max(-300, Math.min(300, p.vx + p.facing * 150));
        p.vy = Math.max(-260, p.vy - 110);
        ctx.burstParticles(p.x + p.w * 0.5 - p.facing * 10, p.y + p.h * 0.7, 6, '#9df2f7', 90, -40, 'spark');
      } else if (Math.random() < 0.24) {
        ctx.spawnParticle(
          p.x + p.w * 0.5 + (Math.random() - 0.5) * 16,
          p.y + 10,
          (Math.random() - 0.5) * 18,
          -55 - Math.random() * 35,
          2.4,
          0.42,
          '#9df2f7',
          -20,
          'soul'
        );
      }
    }
  }

  // Swim state: smooth entry plunge, blended pose, and continuous stroke phase
  p.swimStrokeCooldown = Math.max(0, p.swimStrokeCooldown - dt);
  const wasSwimming = p.swimming;
  if (activeWater && p.y + p.h * 0.5 > activeWater.y + 2) {
    if (!wasSwimming) {
      // Absorb harsh vertical entry smoothly rather than stopping dead on frame 1
      if (p.vy > 180) {
        p.vy *= 0.62;
        p.vx *= 0.85;
      }
      if (p.waterEnterTimer > 0.2 && p.vy > 60) {
        const impact = Math.max(0.25, Math.min(1, Math.abs(p.vy) / 560));
        ctx.audio?.playSplash?.(impact);
        ctx.burstParticles(p.x + p.w * 0.5, activeWater.y, Math.round(6 + impact * 7), '#9df2f7', 120, 210, 'spark');
        p.swimPlungeTimer = 0;
      } else {
        p.swimPlungeTimer = 10;
      }
    } else {
      p.swimPlungeTimer = (p.swimPlungeTimer ?? 10) + dt;
    }
    p.swimming = true;
    p.waterSurfaceY = activeWater.y;
    p.waterKind = activeWater.kind;
    p.waterEnterTimer = 0;

    // Smoothly blend pose, torso pitch, and continuous stroke phase (zero sudden snaps!)
    const blendRate = Math.min(1, dt * 6.5);
    p.swimBlend = (p.swimBlend ?? 0) + (1 - (p.swimBlend ?? 0)) * blendRate;
    const treading = Math.abs(p.vx) < 30 && Math.abs(p.vy) < 40;
    const targetPitch = treading
      ? 0.46
      : 0.9 - Math.max(-0.34, Math.min(0.38, p.vy * 0.0014));
    p.swimPitch = (p.swimPitch ?? 0.46) + (targetPitch - (p.swimPitch ?? 0.46)) * Math.min(1, dt * 5.2);
    const strokeRate = treading ? 3.0 : 4.8 + Math.min(1.6, Math.abs(p.vx) * 0.004);
    p.swimStrokePhase = (p.swimStrokePhase ?? 0) + dt * strokeRate;
  } else {
    p.swimming = false;
    p.waterKind = 'none';
    p.waterEnterTimer += dt;
    p.swimPlungeTimer = 10;
    p.swimBlend = (p.swimBlend ?? 0) * Math.pow(0.01, dt);
    p.swimPitch = (p.swimPitch ?? 0.46) + (0.28 - (p.swimPitch ?? 0.46)) * Math.min(1, dt * 4);
  }
  // Stillness in calm water is what invites a sip
  if (
    p.swimming &&
    p.waterKind === 'cenote' &&
    !left &&
    !right &&
    !up &&
    !down &&
    !jumpHeld &&
    !healHeld &&
    Math.abs(ctx.analogX) < 0.14 &&
    Math.abs(p.vx) < 20 &&
    Math.abs(p.vy) < 60
  ) {
    p.swimIdleTimer += dt;
  } else {
    p.swimIdleTimer = 0;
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

  if (down && p.grounded && !jumpHeld) {
    const footY = p.y + p.h;
    const onOneWay = ctx.room.platforms.some(
      (pl) =>
        pl.oneWay &&
        p.x + p.w > pl.x + 2 &&
        p.x < pl.x + pl.w - 2 &&
        Math.abs(footY - pl.y) <= 6
    );
    const onSolid = ctx.room.platforms.some(
      (pl) =>
        !pl.oneWay &&
        p.x + p.w > pl.x &&
        p.x < pl.x + pl.w &&
        pl.y >= footY - 4 &&
        pl.y <= footY + 8
    );
    if (onOneWay && !onSolid) {
      p.dropThroughTimer = 0.22;
      p.grounded = false;
      p.coyoteTimer = 0;
    }
  }
  const dropThrough = (p.dropThroughTimer ?? 0) > 0;
  const disabledPlatforms = new Set<string>();
  for (const plat of ctx.room.platforms) {
    if (!plat.crumble || !plat.id) continue;
    const st = ctx.crumbleStates[plat.id];
    if (!st) continue;
    if (st.stage === 'gone') {
      st.timer -= dt;
      disabledPlatforms.add(plat.id);
      if (st.timer <= 0) {
        st.stage = 'solid';
        st.timer = 0;
        ctx.burstParticles(plat.x + plat.w * 0.5, plat.y + 8, 8, '#76df9b', 80, -30, 'silk');
      }
    } else if (st.stage === 'shaking') {
      st.timer -= dt;
      if (Math.random() < dt * 16) {
        ctx.spawnParticle(
          plat.x + Math.random() * plat.w,
          plat.y + plat.h,
          (Math.random() - 0.5) * 40,
          40 + Math.random() * 50,
          2.6,
          0.45,
          '#5b8c6e',
          240,
          'dust'
        );
      }
      if (st.timer <= 0) {
        st.stage = 'gone';
        st.timer = 2.6;
        disabledPlatforms.add(plat.id);
        ctx.audio.playBambooClack(0.72);
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.14);
        ctx.burstParticles(plat.x + plat.w * 0.5, plat.y + 8, 12, '#6ca17d', 150, 90, 'dust');
      }
    }
  }
  const prevX = p.x;
  const prevFootY = p.y + p.h;
  const res = moveAndCollidePlayer(p, dt, ctx.room, ctx.brokenWalls, ctx.openedGates, dropThrough, disabledPlatforms);

  // Trigger crumbling ledges the player stands on
  if (p.grounded) {
    const footY = p.y + p.h;
    for (const plat of ctx.room.platforms) {
      if (!plat.crumble || !plat.id) continue;
      const st = ctx.crumbleStates[plat.id];
      if (!st || st.stage !== 'solid') continue;
      if (p.x + p.w > plat.x + 2 && p.x < plat.x + plat.w - 2 && Math.abs(footY - plat.y) <= 6) {
        st.stage = 'shaking';
        st.timer = plat.crumbleDelay ?? 0.55;
        ctx.audio.playBambooClack(0.9);
      }
    }
  }

  // Lunar counterweight platform (Escalera de Vigilia step 19–27): stepping on it releases the brass weight
  for (const plat of ctx.room.platforms) {
    if (!plat.isCounterweight || plat.counterweightRestY === undefined || plat.counterweightDropY === undefined) continue;
    const isDown = ctx.talkedNpcs.has('vigilia_counterweight_down');
    const footY = p.y + p.h;
    if (
      !isDown &&
      p.grounded &&
      p.x + p.w > plat.x + 6 &&
      p.x < plat.x + plat.w - 6 &&
      Math.abs(footY - plat.y) <= 8
    ) {
      ctx.talkedNpcs.add('vigilia_counterweight_down');
      ctx.audio.playHammerClang(0.55);
      ctx.audio.playSilverChordSfx(0.92);
      ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.25);
      ctx.burstParticles(plat.x + plat.w * 0.5, plat.y + 8, 12, '#ffd97a', 140, 40, 'spark');
      ctx.persistSave();
    }
    const targetY = ctx.talkedNpcs.has('vigilia_counterweight_down') ? plat.counterweightDropY : plat.counterweightRestY;
    plat.y += (targetY - plat.y) * Math.min(1, dt * 3.5);
  }

  // Elastic bamboo bounce pads (step-on launch + animation decay)
  for (const pad of ctx.room.bouncePads ?? []) {
    let bst = ctx.bounceStates[pad.id];
    if (!bst) {
      bst = { compress: 0 };
      ctx.bounceStates[pad.id] = bst;
    }
    if (bst.compress > 0) bst.compress = Math.max(0, bst.compress - dt * 5.0);
    const padOverlapX = p.x + p.w > pad.x + 4 && p.x < pad.x + pad.w - 4;
    if (padOverlapX && p.vy >= 0 && prevFootY <= pad.y + 18 && p.y + p.h >= pad.y - 6) {
      p.y = pad.y - p.h;
      p.vy = -pad.power;
      p.grounded = false;
      p.diveActive = false;
      p.doubleJumpUsed = false;
      p.airDashesUsed = 0;
      p.pogoBounceCount = 0;
      p.coyoteTimer = 0;
      p.airPeakY = p.y;
      p.maxAirFallSpeed = 0;
      p.squashX = 0.72;
      p.squashY = 1.28;
      bst.compress = 1;
      if (pad.kind === 'lunarWire') {
        ctx.audio.playSilverChordSfx(1.24);
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.14);
        ctx.spawnParticle(pad.x + pad.w * 0.5, pad.y, 0, 0, 38, 0.3, '#a8e4ff', 0, 'ring');
        ctx.burstParticles(pad.x + pad.w * 0.5, pad.y - 2, 10, '#c8eeff', 175, -140, 'spark');
      } else {
        ctx.audio.playBambooClack(1.25);
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.14);
        ctx.spawnParticle(pad.x + pad.w * 0.5, pad.y, 0, 0, 34, 0.28, '#95f0b6', 0, 'ring');
        ctx.burstParticles(pad.x + pad.w * 0.5, pad.y - 2, 10, '#78dfa0', 170, -140, 'silk');
      }
    }
  }

  // Act 2 — Living shield-ant door solidly blocks forward traversal until blown apart by Harkenbell
  for (const e of ctx.enemies) {
    if (e.kind !== 'crimsonGate' || e.state === 'ko') continue;
    if (p.x + p.w > e.x && p.x < e.x + e.w && p.y + p.h > e.y + 6) {
      if (prevX + p.w <= e.x + 12 || p.x + p.w * 0.5 < e.x + e.w * 0.5) {
        p.x = e.x - p.w;
        p.vx = Math.min(0, p.vx);
        p.onWall = 1;
      } else {
        p.x = e.x + e.w;
        p.vx = Math.max(0, p.vx);
        p.onWall = -1;
      }
    }
  }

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
    if (p.equippedWeapon === 'harkenbell') {
      const cx = p.x + p.w * 0.5;
      const cy = p.y + p.h * 0.48;
      const isDown = p.slashDir === 'down';
      const hasWave = p.lucidez >= 22 && !isDown;
      ctx.audio.playHarkenbellSlashSfx(hasWave);

      // Anchor lingering spectral censer echo trail (estela) after every bell swing
      p.bellEcho = {
        x: cx,
        y: cy,
        dir: p.slashDir,
        combo: p.attackCombo,
        timer: isDown ? 0.16 : 0.32,
        maxTimer: isDown ? 0.16 : 0.32,
      };

      // Swing apex resonance ring & silver chime sparks
      const ox = p.slashDir === 'left' ? -78 : p.slashDir === 'right' ? 78 : 0;
      const oy = p.slashDir === 'up' ? -66 : p.slashDir === 'down' ? 36 : 0;
      ctx.spawnParticle(cx + ox * 0.65, cy + oy * 0.65, 0, 0, isDown ? 24 : 38, 0.28, '#dcebff', 0, 'ring');
      ctx.burstParticles(cx + ox * 0.55, cy + oy * 0.55, isDown ? 4 : 9, '#eef5ff', isDown ? 90 : 165, -20, 'spark');

      if (hasWave) {
        p.lucidez = Math.max(0, p.lucidez - 8);
        // Extended curved-decay travel distance for the harmonic Seed-of-Life wave
        const spd = 700;
        const vx = p.slashDir === 'left' ? -spd : p.slashDir === 'right' ? spd : 0;
        const vy = p.slashDir === 'up' ? -spd : 0;
        ctx.projectiles.push({
          id: `swave_${++ctx.projCounter}`,
          x: cx + (p.slashDir === 'left' ? -30 : p.slashDir === 'right' ? 30 : 0),
          y: cy + (p.slashDir === 'up' ? -28 : 0),
          vx,
          vy,
          radius: 26,
          fromBoss: false,
          fromPlayer: true,
          parryable: false,
          damage: Math.max(6, Math.round(p.nailDamage * 0.85)),
          hitIds: [],
          life: 0.68,
          maxLife: 0.68,
          color: 'silver',
          style: 'seedWave',
          size: 1.12,
          trail: [],
        });
        ctx.spawnParticle(cx + ox * 0.3, cy + oy * 0.3, 0, 0, 34, 0.36, '#e8f2ff', 0, 'seed');
        ctx.spawnParticle(cx + ox * 0.3, cy + oy * 0.3, 0, 0, 46, 0.32, '#9ec2e6', 0, 'ring');
        ctx.emitHud();
      }
    } else if (p.equippedWeapon === 'poisonSabers') {
      const maxCh = p.poisonMaxCharge ?? 6;
      const curCh = p.poisonCharge ?? maxCh;
      const poisoned = curCh > 0 && (p.poisonRechargeTimer ?? 0) <= 0;
      p.lastSlashPoisoned = poisoned;
      // Ferocious faster attack cadence compared to greatsword
      p.slashCooldown = Math.max(0.18, PHYSICS.slashCooldown * 0.78);
      if (poisoned) {
        const nextCh = Math.max(0, curCh - 1);
        p.poisonCharge = nextCh;
        if (nextCh === 0) {
          p.poisonRechargeTimer = POISON_RECHARGE_DURATION;
        }
        ctx.audio.playSaberSlashSfx(true, true);
        const cx = p.x + p.w * 0.5;
        const cy = p.y + p.h * 0.45;
        const ox = p.slashDir === 'left' ? -36 : p.slashDir === 'right' ? 36 : 0;
        const oy = p.slashDir === 'up' ? -36 : p.slashDir === 'down' ? 32 : 0;
        ctx.burstParticles(cx + ox, cy + oy, 9, '#4be38f', 155, -24, 'silk');
        ctx.emitHud();
      } else {
        ctx.audio.playSaberSlashSfx(false, false);
      }
    } else {
      p.lastSlashPoisoned = false;
      ctx.audio.playSlash();
    }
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
  const isBell = p.equippedWeapon === 'harkenbell';
  p.diveActive = false;
  p.diveCooldown = PHYSICS.diveCooldown;
  p.squashX = 1.42;
  p.squashY = 0.62;
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h;
  ctx.audio.playBossSlam();
  ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.58);
  ctx.hitstopTimer = 0.055;
  ctx.spawnParticle(cx, cy - 6, 0, 0, 62, 0.34, isBell ? '#e8f2ff' : '#efe7d6', 0, 'ring');
  ctx.spawnParticle(cx, cy - 6, 0, 0, 48, 0.28, isBell ? '#a8c7d8' : '#c9333f', 0, 'ring');
  ctx.burstParticles(cx, cy - 4, 18, '#efe7d6', 250, 320, 'spark');
  ctx.burstParticles(cx, cy - 4, 12, isBell ? '#e8f2ff' : '#c9333f', 210, 290, 'spark');

  // Special Harkenbell dive: spends Lucidez to erupt two sharp white fungal tentacles (positions/height preserved!)
  if (isBell && p.lucidez >= 30) {
    p.lucidez = Math.max(0, p.lucidez - 26);
    ctx.audio.playHarkenbellDiveSfx();
    const tentacleDmg = Math.round(p.nailDamage * 2.15);
    ctx.spawnParticle(cx, cy - 8, 0, 0, 74, 0.44, '#eef4ff', 0, 'seed');
    for (const offset of [-58, 58]) {
      ctx.projectiles.push({
        id: `ftent_${++ctx.projCounter}`,
        x: cx + offset,
        y: cy - 155,
        vx: 0,
        vy: 0,
        radius: 24,
        fromBoss: false,
        fromPlayer: true,
        parryable: false,
        damage: tentacleDmg,
        hitIds: [],
        life: 0.56,
        maxLife: 0.56,
        color: 'pale',
        style: 'fungalTentacle',
        floorY: cy,
        size: 1,
      });
      ctx.spawnParticle(cx + offset, cy - 4, 0, 0, 42, 0.42, '#e8f2ff', 0, 'ring');
      ctx.burstParticles(cx + offset, cy - 6, 14, '#f4f2ec', 195, 220, 'silk');
      ctx.burstParticles(cx + offset, cy - 55, 8, '#dcebff', 120, -110, 'seed');
    }
    ctx.emitHud();
  }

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
  const diveMult = isBell ? 1.15 : 1.45;
  for (const e of ctx.enemies) {
    if (e.state === 'ko') continue;
    if (rectsOverlap(blast, e)) {
      if (e.kind === 'crimsonGate') {
        if (isBell) {
          p.lucidez = Math.min(p.maxLucidez, p.lucidez + 10);
          applyHarkenbellFactionEffect(ctx, e, false);
        } else {
          ctx.audio.playHammerClang(0.65);
          ctx.burstParticles(e.x, e.y + e.h * 0.5, 10, '#ff9c54', 185, 220, 'spark');
        }
        continue;
      }
      e.hp -= Math.round(p.nailDamage * diveMult * scarabVulnerability(e));
      e.hitFlashTimer = 0.09;
      e.knockVx = Math.sign(e.x + e.w / 2 - cx || 1) * 320;
      p.lucidez = Math.min(p.maxLucidez, p.lucidez + 12);
      const killed = e.hp <= 0;
      ctx.audio.playHit(killed);
      if (killed) {
        e.state = 'ko';
        e.koTimer = 0.35;
        spawnEnemyDeathBurst(ctx, e);
        awardNaureisForKill(ctx, e);
      } else if (isBell) {
        applyHarkenbellFactionEffect(ctx, e, false);
      }
    }
  }
  if (ctx.boss && ctx.boss.kind === 'sovereign' && rectsOverlap(blast, getSovereignBodyRect(ctx.boss))) {
    // The dive lands on the Oidor as any blade does: what the grooves allow
    const res = damageSovereign(ctx, ctx.boss, Math.round(p.nailDamage * (isBell ? 1.05 : 1.3)), { isBell });
    if (res.deflected || res.hit) {
      p.lucidez = Math.min(p.maxLucidez, p.lucidez + 12);
      ctx.hitstopTimer = Math.max(ctx.hitstopTimer, res.phaseChanged || res.defeatedNow ? 0.1 : 0.038);
      ctx.shakeTrauma = Math.max(ctx.shakeTrauma, res.defeatedNow ? 0.95 : res.phaseChanged ? 0.72 : 0.3);
      ctx.audio.playHit(res.defeatedNow || res.phaseChanged || res.deflected);
      ctx.emitHud();
    }
    return;
  }
  if (ctx.boss && !ctx.boss.defeated && ctx.boss.move !== 'ko' && rectsOverlap(blast, ctx.boss)) {
    const { phaseChanged, defeatedNow } = damageBoss(ctx.boss, Math.round(p.nailDamage * (isBell ? 1.05 : 1.3)));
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
    } else if (isBell) {
      applyHarkenbellFactionEffect(ctx, ctx.boss, true);
    }
  }
}

export function resolveSlashHits(ctx: ControllerContext): void {
  const p = ctx.player;
  const isBell = p.equippedWeapon === 'harkenbell';
  const isSabers = p.equippedWeapon === 'poisonSabers';
  const saberPoisoned = isSabers && Boolean(p.lastSlashPoisoned);
  // 毒雾子母刀 tradeoff: slightly weaker base strike (especially when poison is dry!)
  const slashDmg = isBell
    ? Math.max(5, Math.round(p.nailDamage * 0.68))
    : isSabers
      ? Math.max(6, Math.round(p.nailDamage * (saberPoisoned ? 0.95 : 0.78)))
      : p.nailDamage;
  const pogoVel = isBell
    ? PHYSICS.pogoVelocity * 0.64
    : isSabers
      ? PHYSICS.pogoVelocity * 0.88
      : PHYSICS.pogoVelocity;
  const box = getSlashHitbox(p);

  for (const wall of ctx.room.breakableWalls) {
    if (ctx.brokenWalls.has(wall.id) || p.slashHitIds.has(wall.id)) continue;
    if (rectsOverlap(box, wall)) {
      p.slashHitIds.add(wall.id);
      wall.hp -= 1;
      if (wall.requiresDownSlash && p.slashDir === 'down') {
        p.vy = pogoVel;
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
        p.vy = pogoVel;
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
        p.vy = pogoVel * 1.05;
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

  if (p.slashDir === 'down') {
    for (const pad of ctx.room.bouncePads ?? []) {
      const padRect = { x: pad.x - 4, y: pad.y - 10, w: pad.w + 8, h: 28 };
      if (!p.slashHitIds.has(`pad_${pad.id}`) && rectsOverlap(box, padRect)) {
        p.slashHitIds.add(`pad_${pad.id}`);
        let bst = ctx.bounceStates[pad.id];
        if (!bst) {
          bst = { compress: 0 };
          ctx.bounceStates[pad.id] = bst;
        }
        bst.compress = 1;
        p.vy = -Math.max(pad.power * 0.96, 820);
        p.doubleJumpUsed = false;
        p.airDashesUsed = 0;
        p.pogoBounceCount = 0;
        p.squashX = 0.74;
        p.squashY = 1.25;
        if (pad.kind === 'lunarWire') {
          ctx.audio.playSilverChordSfx(1.38);
          ctx.spawnParticle(pad.x + pad.w * 0.5, pad.y, 0, 0, 38, 0.28, '#a8e4ff', 0, 'ring');
          ctx.burstParticles(pad.x + pad.w * 0.5, pad.y, 8, '#c8eeff', 165, -120, 'spark');
        } else {
          ctx.audio.playBambooClack(1.38);
          ctx.spawnParticle(pad.x + pad.w * 0.5, pad.y, 0, 0, 34, 0.26, '#a8f8c4', 0, 'ring');
          ctx.burstParticles(pad.x + pad.w * 0.5, pad.y, 8, '#76df9b', 160, -120, 'silk');
        }
      }
    }
  }

  // Suspended Lunar Pogo Nodes (Diapasones Suspendidos): require down-slash pogo to launch & unlock harmonic seals
  for (const node of ctx.room.pogoNodes ?? []) {
    const hitKey = `pogoNode_${node.id}`;
    if (p.slashHitIds.has(hitKey)) continue;
    const states = ctx.pogoNodeStates ?? (ctx.pogoNodeStates = {});
    const st = states[node.id] ?? (states[node.id] = { x: node.x, y: node.y, bounce: 0, activeTimer: 0 });
    const nx = st.x;
    const ny = st.y;
    const r = node.radius + 12;
    const nodeRect = { x: nx - r, y: ny - r, w: r * 2, h: r * 2 };
    if (!rectsOverlap(box, nodeRect)) continue;
    p.slashHitIds.add(hitKey);

    if (p.slashDir !== 'down') {
      // Non-pogo hit gives crisp metallic feedback hinting to pogo downward onto the resonator
      st.bounce = Math.max(st.bounce, 0.35);
      ctx.audio.playHammerClang(0.24);
      ctx.burstParticles(nx, ny, 5, '#b8d4ea', 120, 40, 'spark');
      continue;
    }

    // Crisp down-slash pogo launch (consistent across weapons so parkour never locks anyone out)
    p.vy = isBell ? -670 : -735;
    p.diveActive = false;
    p.doubleJumpUsed = false;
    p.airDashesUsed = 0;
    p.pogoBounceCount = 0;
    p.maxAirFallSpeed = 0;
    p.squashX = 0.76;
    p.squashY = 1.24;
    p.lucidez = Math.min(p.maxLucidez, p.lucidez + 5);
    st.bounce = 1.0;
    st.activeTimer = 18.0;

    ctx.audio.playSilverChordSfx(node.pitch ?? 1.15);
    ctx.hitstopTimer = Math.max(ctx.hitstopTimer, 0.025);
    ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.16);
    ctx.spawnParticle(nx, ny, 0, 0, 50, 0.36, '#9fe4ff', 0, 'ring');
    ctx.burstParticles(nx, ny, 12, '#ffe59c', 190, -40, 'spark');

    if (node.circuitId) {
      const group = (ctx.room.pogoNodes ?? []).filter((n) => n.circuitId === node.circuitId);
      const allLit = group.length > 0 && group.every((n) => (states[n.id]?.activeTimer ?? 0) > 0);
      if (allLit) {
        let unlockedAny = false;
        for (const gate of ctx.room.gates) {
          if (gate.circuitId === node.circuitId && !ctx.openedGates.has(gate.id)) {
            ctx.openedGates.add(gate.id);
            unlockedAny = true;
            ctx.burstParticles(gate.x + gate.w * 0.5, gate.y + gate.h * 0.5, 28, '#ffe696', 240, 20, 'spark');
            ctx.spawnParticle(gate.x + gate.w * 0.5, gate.y + gate.h * 0.5, 0, 0, 84, 0.54, '#9fe4ff', 0, 'ring');
          }
        }
        if (unlockedAny) {
          ctx.audio.playDiscovery();
          ctx.audio.playSilverChordSfx(1.58);
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.42);
          ctx.persistSave();
          ctx.emitHud();
        }
      }
    }
  }

  // Interactive Lunar props: tuningReel sequence (I -> II -> III) & silenceBowl resonance
  for (const prop of ctx.room.props) {
    if (prop.kind !== 'tuningReel' && prop.kind !== 'silenceBowl') continue;
    const hitKey = `prop_${prop.id ?? prop.kind}_${prop.x}`;
    if (p.slashHitIds.has(hitKey)) continue;
    const propRect = { x: prop.x - 32, y: prop.y - 68, w: 64, h: 68 };
    if (!rectsOverlap(box, propRect)) continue;
    p.slashHitIds.add(hitKey);

    if (prop.kind === 'tuningReel') {
      if (ctx.talkedNpcs.has('taller_vitrine_open')) {
        ctx.audio.playSilverChordSfx(1.3 + (prop.orderIndex ?? 1) * 0.12);
        continue;
      }
      const order = prop.orderIndex ?? 1;
      const done1 = ctx.talkedNpcs.has('taller_reel_1_done');
      const done2 = ctx.talkedNpcs.has('taller_reel_2_done');
      if (order === 1 && !done1) {
        ctx.talkedNpcs.add('taller_reel_1_done');
        ctx.audio.playSilverChordSfx(0.95);
        ctx.burstParticles(prop.x, prop.y - 38, 12, '#ffe49e', 160, -30, 'spark');
        ctx.persistSave();
      } else if (order === 2 && done1 && !done2) {
        ctx.talkedNpcs.add('taller_reel_2_done');
        ctx.audio.playSilverChordSfx(1.18);
        ctx.burstParticles(prop.x, prop.y - 38, 14, '#ffe49e', 180, -30, 'spark');
        ctx.persistSave();
      } else if (order === 3 && done1 && done2) {
        ctx.talkedNpcs.add('taller_vitrine_open');
        ctx.audio.playSilverChordSfx(1.48);
        ctx.audio.playLullabyMotif(3);
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.35);
        ctx.burstParticles(prop.x, prop.y - 38, 22, '#fff0b8', 220, -20, 'spark');
        ctx.spawnParticle(prop.x, prop.y - 38, 0, 0, 68, 0.45, '#ffd97a', 0, 'ring');
        ctx.persistSave();
      } else {
        // Out of order: reset sequence with soft dull clink
        ctx.talkedNpcs.delete('taller_reel_1_done');
        ctx.talkedNpcs.delete('taller_reel_2_done');
        ctx.audio.playHammerClang(0.35);
        ctx.burstParticles(prop.x, prop.y - 38, 6, '#8ea6c8', 110, 40, 'spark');
      }
    } else if (prop.kind === 'silenceBowl') {
      if (!ctx.talkedNpcs.has('celda_bowl_revealed')) {
        ctx.talkedNpcs.add('celda_bowl_revealed');
        ctx.audio.playSacredBell(1.12, 0.9);
        ctx.audio.playLullabyMotif(2);
        ctx.spawnParticle(prop.x, prop.y - 24, 0, 0, 92, 0.72, '#a8e4ff', 0, 'ring');
        ctx.burstParticles(prop.x, prop.y - 24, 18, '#d6f2ff', 160, -60, 'spark');
        ctx.persistSave();
      } else {
        ctx.audio.playSacredBell(1.24, 0.45);
        ctx.spawnParticle(prop.x, prop.y - 24, 0, 0, 64, 0.45, '#a8e4ff', 0, 'ring');
      }
    }
  }

  for (const e of ctx.enemies) {
    if (e.state === 'ko') continue;
    // Loom Automaton: slashing its stretched silver tripwire snaps the thread & stuns the weaver!
    if (
      e.kind === 'loomAutomaton' &&
      e.tetherActive &&
      e.tetherX !== undefined &&
      e.tetherY !== undefined &&
      !p.slashHitIds.has(`tether_${e.id}`)
    ) {
      const ecx = e.x + e.w * 0.5;
      const ecy = e.y + e.h * 0.5;
      let wireHit = false;
      for (let s = 0; s <= 5; s++) {
        const u = s / 5;
        const wx = e.tetherX + (ecx - e.tetherX) * u;
        const wy = e.tetherY + (ecy - e.tetherY) * u;
        if (wx >= box.x - 8 && wx <= box.x + box.w + 8 && wy >= box.y - 8 && wy <= box.y + box.h + 8) {
          wireHit = true;
          break;
        }
      }
      if (wireHit) {
        p.slashHitIds.add(`tether_${e.id}`);
        e.tetherActive = false;
        e.snareTimer = 0;
        e.cutTetherCooldown = 1.2;
        e.stunTimer = 1.35;
        e.state = 'recover';
        e.stateTimer = 1.35;
        e.hp -= 14;
        e.hitFlashTimer = 0.08;
        p.lucidez = Math.min(p.maxLucidez, p.lucidez + 14);
        ctx.audio.playSilverChordSfx(1.62);
        ctx.hitstopTimer = 0.045;
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.28);
        const mx = (e.tetherX + ecx) * 0.5;
        const my = (e.tetherY + ecy) * 0.5;
        ctx.burstParticles(mx, my, 14, '#bdeaff', 220, 120, 'spark');
        ctx.spawnParticle(mx, my, 0, 0, 44, 0.3, '#e8f7ff', 0, 'ring');
        if (e.hp <= 0) {
          e.state = 'ko';
          e.koTimer = 0.35;
          spawnEnemyDeathBurst(ctx, e);
          awardNaureisForKill(ctx, e);
          continue;
        }
      }
    }

    if (p.slashHitIds.has(e.id)) continue;
    if (rectsOverlap(box, e)) {
      p.slashHitIds.add(e.id);
      if (e.kind === 'crimsonGate') {
        if (!isBell) {
          ctx.audio.playHammerClang(0.65);
          ctx.hitstopTimer = 0.032;
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.24);
          ctx.burstParticles(e.x + 6, p.y + p.h * 0.45, 11, '#ff9c54', 190, 220, 'spark');
          p.vx = p.x + p.w * 0.5 <= e.x + e.w * 0.5 ? -205 : 205;
        } else {
          p.lucidez = Math.min(p.maxLucidez, p.lucidez + 10);
          ctx.hitstopTimer = 0.04;
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.35);
          applyHarkenbellFactionEffect(ctx, e, false);
        }
        continue;
      }
      const hitFromFront =
        (e.facing === 1 && p.x + p.w * 0.5 > e.x + e.w * 0.5) ||
        (e.facing === -1 && p.x + p.w * 0.5 < e.x + e.w * 0.5);
      if (
        (e.kind === 'shieldAnt' || e.kind === 'prismaticSentinel') &&
        p.slashDir !== 'down' &&
        !isBell &&
        (e.frenzyTimer ?? 0) <= 0 &&
        (e.stunTimer ?? 0) <= 0 &&
        e.state !== 'recover'
      ) {
        if (hitFromFront) {
          ctx.audio.playHammerClang(e.kind === 'prismaticSentinel' ? 0.96 : 0.55);
          ctx.hitstopTimer = 0.028;
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.18);
          ctx.burstParticles(
            e.x + (e.facing === 1 ? e.w - 4 : 4),
            e.y + e.h * 0.45,
            10,
            e.kind === 'prismaticSentinel' ? '#ffe59c' : '#ffd08e',
            180,
            200,
            'spark'
          );
          p.vx = e.facing * 200;
          e.knockVx = -e.facing * 75;
          if (e.kind === 'prismaticSentinel') {
            // Blocking frontal hits charges its concave mirror & cues an immediate prismatic volley!
            e.mirrorCharge = (e.mirrorCharge ?? 0) + 1;
            e.state = 'telegraph';
            e.stateTimer = Math.min(e.stateTimer || 0.36, 0.36);
            ctx.spawnParticle(e.x + (e.facing === 1 ? e.w : 0), e.y + e.h * 0.45, 0, 0, 34, 0.25, '#ffe59c', 0, 'ring');
          }
          continue;
        }
      }
      const prismBonus =
        e.kind === 'prismaticSentinel' && (p.slashDir === 'down' || !hitFromFront) ? 1.4 : 1;
      e.hp -= Math.round(slashDmg * scarabVulnerability(e) * prismBonus);
      e.hitFlashTimer = 0.07;
      e.knockVx = (p.slashDir === 'left' ? -1 : p.slashDir === 'right' ? 1 : e.x + e.w / 2 >= p.x + p.w / 2 ? 1 : -1) * (isBell ? 200 : 260);
      p.lucidez = Math.min(p.maxLucidez, p.lucidez + 11);

      if (e.kind === 'prismaticSentinel' && p.slashDir === 'down' && e.hp > 0) {
        // Pogoing its dorsal crystal prism cracks its focus cleanly!
        e.stunTimer = Math.max(e.stunTimer ?? 0, 0.85);
        e.mirrorCharge = 0;
        ctx.spawnParticle(e.x + e.w * 0.5, e.y + 8, 0, 0, 46, 0.32, '#9fe2ff', 0, 'ring');
      }

      if (p.slashDir === 'down') {
        p.vy = e.kind === 'tuningMoth' ? pogoVel * 1.08 : pogoVel;
        p.doubleJumpUsed = false;
        p.airDashesUsed = 0;
        if (e.kind === 'tuningMoth') {
          ctx.audio.playSilverChordSfx(1.52);
        }
      }

      const killed = e.hp <= 0;
      ctx.audio.playHit(killed);
      ctx.hitstopTimer = killed ? 0.06 : 0.032;
      ctx.shakeTrauma = Math.max(ctx.shakeTrauma, killed ? 0.45 : 0.24);
      ctx.burstParticles(e.x + e.w / 2, e.y + e.h / 2, killed ? 18 : 9, isBell ? '#e8f2ff' : '#efe7d6', killed ? 250 : 180, 220, 'spark');
      ctx.burstParticles(e.x + e.w / 2, e.y + e.h / 2, killed ? 10 : 5, isBell ? '#a8c7d8' : '#c9333f', killed ? 210 : 150, 260, 'spark');

      if (killed) {
        e.state = 'ko';
        e.koTimer = 0.35;
        spawnEnemyDeathBurst(ctx, e);
        awardNaureisForKill(ctx, e);
      } else if (isBell) {
        applyHarkenbellFactionEffect(ctx, e, false);
      } else if (saberPoisoned) {
        e.poisonTimer = 2.6;
        e.poisonTickTimer = 0.25;
        ctx.burstParticles(e.x + e.w / 2, e.y + e.h / 2, 8, '#4be38f', 135, -35, 'silk');
      }
    }
  }

  for (let i = ctx.projectiles.length - 1; i >= 0; i--) {
    const pr = ctx.projectiles[i];
    if (!pr.parryable || pr.fromPlayer) continue;
    const prRect = { x: pr.x - pr.radius - 6, y: pr.y - pr.radius - 6, w: (pr.radius + 6) * 2, h: (pr.radius + 6) * 2 };
    if (rectsOverlap(box, prRect)) {
      if (pr.style === 'goldenNote' && !pr.deflected) {
        // Deflect the golden note right back at its origin Song Ring!
        pr.deflected = true;
        pr.fromPlayer = true;
        pr.fromBoss = false;
        pr.life = 2.2;
        pr.damage = 58;
        ctx.audio.playSilverChordSfx(1.56);
        ctx.hitstopTimer = 0.06;
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.28);
        p.lucidez = Math.min(p.maxLucidez, p.lucidez + 14);
        if (p.slashDir === 'down') {
          p.vy = pogoVel;
          p.doubleJumpUsed = false;
          p.airDashesUsed = 0;
        }
        ctx.burstParticles(pr.x, pr.y, 16, '#ffe696', 240, 60, 'spark');
        ctx.spawnParticle(pr.x, pr.y, 0, 0, 48, 0.3, '#fff0b8', 0, 'ring');
        continue;
      }
      if ((pr.style === 'sonicCrescent' || pr.style === 'prismOrb') && !pr.deflected) {
        // Counter-deflect lunar projectiles back toward their caster or slash direction!
        pr.deflected = true;
        pr.fromPlayer = true;
        pr.fromBoss = false;
        pr.life = 2.0;
        pr.damage = 28;
        const caster = pr.ownerId ? ctx.enemies.find((en) => en.id === pr.ownerId && en.state !== 'ko') : undefined;
        if (caster) {
          const dcx = caster.x + caster.w * 0.5 - pr.x;
          const dcy = caster.y + caster.h * 0.5 - pr.y;
          const clen = Math.max(1, Math.hypot(dcx, dcy));
          pr.vx = (dcx / clen) * 440;
          pr.vy = (dcy / clen) * 440;
        } else {
          pr.vx = -pr.vx * 1.85;
          pr.vy = -pr.vy * 1.85;
        }
        ctx.audio.playSilverChordSfx(1.48);
        ctx.hitstopTimer = 0.045;
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.24);
        p.lucidez = Math.min(p.maxLucidez, p.lucidez + 12);
        if (p.slashDir === 'down') {
          p.vy = pogoVel;
          p.doubleJumpUsed = false;
          p.airDashesUsed = 0;
        }
        ctx.burstParticles(pr.x, pr.y, 14, '#ffe696', 230, 80, 'spark');
        ctx.spawnParticle(pr.x, pr.y, 0, 0, 42, 0.26, '#bfeaff', 0, 'ring');
        continue;
      }
      ctx.audio.playHit(false);
      ctx.hitstopTimer = 0.03;
      p.lucidez = Math.min(p.maxLucidez, p.lucidez + 8);
      if (p.slashDir === 'down') p.vy = pogoVel;
      ctx.burstParticles(pr.x, pr.y, 10, '#a8c7d8', 200, 120, 'silk');
      ctx.projectiles.splice(i, 1);
    }
  }

  if (
    ctx.boss &&
    !ctx.boss.defeated &&
    ctx.boss.move !== 'ko' &&
    ctx.boss.move !== 'kbYield' &&
    ctx.boss.move !== 'mfRespect' &&
    ctx.boss.move !== 'mcBroken' &&
    ctx.boss.kind === 'moonChoir'
  ) {
    // Canon rule: the sleeping Moon Child in the center is NEVER damaged — strike the orbiting Song Rings!
    if (ctx.boss.choirBerceuseActive) {
      const knot = ctx.boss.choirBerceuseKnot;
      const hitKnot =
        knot &&
        rectsOverlap(box, { x: knot.x - 24, y: knot.y - 24, w: 48, h: 48 });
      interruptBerceuse(ctx, ctx.boss, { hitKnot: Boolean(hitKnot) });
      p.lucidez = Math.min(p.maxLucidez, p.lucidez + 6);
    }
    // Active Melchor anchor: slashing it finishes Melchor's cable cut immediately!
    if (ctx.boss.choirMelchorAnchor && ctx.boss.choirMelchorAnchor.active && ctx.boss.choirMelchor?.cutting) {
      const anc = ctx.boss.choirMelchorAnchor;
      const ancRect = { x: anc.x - 26, y: anc.y - 26, w: 52, h: 52 };
      if (!p.slashHitIds.has('choir_melchor_anchor') && rectsOverlap(box, ancRect)) {
        p.slashHitIds.add('choir_melchor_anchor');
        ctx.boss.choirMelchor.cutTimer = 0;
        anc.active = false;
        ctx.audio.playSilverChordSfx(1.62);
        ctx.hitstopTimer = 0.06;
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.36);
        ctx.burstParticles(anc.x, anc.y, 18, '#ffe696', 250, 90, 'spark');
        ctx.spawnParticle(anc.x, anc.y, 0, 0, 62, 0.34, '#ffd97a', 0, 'ring');
      }
    }
    let hitAnyRing = false;
    if (ctx.boss.choirNodes) {
      for (const node of ctx.boss.choirNodes) {
        if (node.shatteredTimer > 0 || p.slashHitIds.has(node.id)) continue;
        const nodeRect = { x: node.x - node.radius - 10, y: node.y - node.radius - 10, w: (node.radius + 10) * 2, h: (node.radius + 10) * 2 };
        if (rectsOverlap(box, nodeRect)) {
          hitAnyRing = true;
          p.slashHitIds.add(node.id);
          const res = damageMoonChoirNode(ctx, ctx.boss, node.id, slashDmg, { poisoned: saberPoisoned, isBell });
          if (res.hit) {
            const diapasonBonus = ctx.boss.choirHasDiapason && (ctx.boss.choirBeatPhase ?? 1) < 0.28 ? 6 : 0;
            p.lucidez = Math.min(p.maxLucidez, p.lucidez + 10 + diapasonBonus);
            if (p.slashDir === 'down') {
              p.vy = pogoVel;
              p.doubleJumpUsed = false;
              p.airDashesUsed = 0;
            }
            ctx.hitstopTimer = res.defeatedNow ? 0.14 : res.phaseChanged ? 0.1 : 0.036;
            ctx.shakeTrauma = Math.max(ctx.shakeTrauma, res.defeatedNow ? 0.92 : res.phaseChanged ? 0.68 : 0.28);
            ctx.emitHud();
          }
        }
      }
    }
    if (!hitAnyRing && !p.slashHitIds.has('choir_child_ward')) {
      const cx = ctx.boss.x + ctx.boss.w * 0.5;
      const cy = (ctx.boss.choirCradleY ?? ctx.boss.floorY - 195) + (ctx.boss.choirCradleDropY ?? 0);
      const cradleRect = { x: cx - 44, y: cy - 42, w: 88, h: 84 };
      if (rectsOverlap(box, cradleRect)) {
        p.slashHitIds.add('choir_child_ward');
        triggerChildWard(ctx, ctx.boss);
      }
    }
    return;
  }
  if (ctx.boss && ctx.boss.kind === 'sovereign') {
    // El Oidor: the rain can be pogoed, the sphere can be cracked, the shingles shed the blade
    resolveSovereignSlash(ctx, box, slashDmg, pogoVel, isBell, saberPoisoned);
    return;
  }
  if (
    ctx.boss &&
    ctx.boss.active &&
    !ctx.boss.defeated &&
    ctx.boss.move !== 'ko' &&
    ctx.boss.move !== 'kbYield' &&
    ctx.boss.move !== 'mfRespect' &&
    !p.slashHitIds.has('boss')
  ) {
    if (rectsOverlap(box, ctx.boss)) {
      p.slashHitIds.add('boss');
      // Interruptible Agarre Peligroso: striking the flea midair stuns her!
      if (ctx.boss.kind === 'mistFlea' && ctx.boss.move === 'mfGrabLeap' && ctx.boss.moveStage === 'active') {
        if (interruptFleaGrab(ctx, ctx.boss)) {
          if (p.slashDir === 'down') {
            p.vy = pogoVel;
            p.doubleJumpUsed = false;
            p.airDashesUsed = 0;
          }
          ctx.emitHud();
          return;
        }
      }
      if (ctx.boss.invulnerable) {
        ctx.boss.deflectFlashTimer = 0.28;
        ctx.hitstopTimer = 0.045;
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.22);
        p.vx = p.slashDir === 'right' ? -240 : 240;
        if (p.slashDir === 'down') {
          p.vy = pogoVel;
          p.doubleJumpUsed = false;
          p.airDashesUsed = 0;
        }
        if (ctx.boss.yellowPhase) {
          ctx.audio.playYellowGuardClang();
        } else {
          ctx.audio.playArmorDeflect(1.0);
        }
        ctx.burstParticles(
          ctx.boss.x + ctx.boss.w / 2,
          ctx.boss.y + ctx.boss.h * 0.42,
          14,
          '#f2c272',
          260,
          180,
          'spark'
        );
        ctx.spawnParticle(
          ctx.boss.x + ctx.boss.w / 2,
          ctx.boss.y + ctx.boss.h * 0.42,
          0,
          0,
          44,
          0.26,
          '#f2c272',
          0,
          'ring'
        );
        ctx.emitHud();
        return;
      }
      const { phaseChanged, defeatedNow } = damageBoss(ctx.boss, slashDmg);
      p.lucidez = Math.min(p.maxLucidez, p.lucidez + 10);
      if (p.slashDir === 'down') {
        p.vy = pogoVel;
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
        phaseChanged || defeatedNow
          ? ctx.boss.kind === 'bellKnight'
            ? '#eef4ff'
            : ctx.boss.kind === 'kabutoWarden'
              ? '#f2c272'
              : '#d89a56'
          : isBell
            ? '#e8f2ff'
            : '#efe7d6',
        defeatedNow ? 290 : 210,
        160,
        'silk'
      );
      ctx.burstParticles(
        ctx.boss.x + ctx.boss.w / 2,
        ctx.boss.y + ctx.boss.h / 2,
        phaseChanged || defeatedNow ? 16 : 6,
        isBell ? '#a8c7d8' : '#c9333f',
        220,
        220,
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
          ctx.audio.playBambooClack(1.22);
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
      } else if (isBell) {
        applyHarkenbellFactionEffect(ctx, ctx.boss, true);
      } else if (saberPoisoned) {
        ctx.boss.poisonTimer = 2.6;
        ctx.boss.poisonTickTimer = 0.25;
        ctx.burstParticles(ctx.boss.x + ctx.boss.w / 2, ctx.boss.y + ctx.boss.h / 2, 10, '#4be38f', 150, -30, 'silk');
      }
      ctx.emitHud();
    }
  }
}

/** Act 2: a dizzy scarab (cracked open while recovering) takes double damage. */
function scarabVulnerability(e: EnemyState): number {
  return e.kind === 'crystalScarab' && e.state === 'recover' ? 2 : 1;
}

/**
 * Act 2 signature: crystal fauna shatters when slain into a short-lived spray of parryable shards
 * (the mite bursts upward, the scarab sprays sideways). Called from both player kill sites.
 */
export function spawnEnemyDeathBurst(ctx: ControllerContext, e: EnemyState): void {
  if (e.kind !== 'crystalMite' && e.kind !== 'crystalScarab') return;
  const cx = e.x + e.w / 2;
  const cy = e.y + e.h / 2;
  const isMite = e.kind === 'crystalMite';
  const angles = isMite ? [-2.5, -1.57, -0.64] : [2.8, 3.4, 2.0, 1.14, -3.14];
  for (const a of angles) {
    const speed = isMite ? 150 : 165;
    ctx.projectiles.push({
      id: `shard_${++ctx.projCounter}`,
      x: cx,
      y: cy,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed + (isMite ? -20 : 0),
      radius: isMite ? 5 : 6,
      fromBoss: false,
      parryable: true,
      life: isMite ? 0.75 : 0.85,
      maxLife: isMite ? 0.75 : 0.85,
      color: 'scarlet',
    });
  }
  ctx.burstParticles(cx, cy, isMite ? 8 : 12, '#ff6b5c', 140, 160, 'spark');
}
