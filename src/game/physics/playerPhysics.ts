import type { Direction, PlayerState, Rect, RoomDef } from '../types';
import { PHYSICS, getSolidRectsForRoom, rectsOverlap } from './constants';

export function getSlashHitbox(player: PlayerState): Rect {
  const isBell = player.equippedWeapon === 'harkenbell';
  const isSabers = player.equippedWeapon === 'poisonSabers';
  // 毒雾子母刀 tradeoff: noticeably shorter reach than greatsword for aggressive spacing
  const reachX = isBell ? 148 : isSabers ? 60 : 76;
  const reachY = isBell ? 114 : isSabers ? 58 : 66;
  const cx = player.x + player.w / 2;
  const cy = player.y + player.h / 2;
  if (player.slashDir === 'up') {
    const upW = isBell ? 96 : isSabers ? 64 : 76;
    return { x: cx - upW / 2, y: player.y - reachY + 8, w: upW, h: reachY };
  }
  if (player.slashDir === 'down') {
    // Harkenbell keeps a smaller arc; poison sabers also trade a tighter pogo arc
    const downW = isBell ? 44 : isSabers ? 54 : 76;
    const downH = isBell ? 46 : isSabers ? 52 : reachY;
    return { x: cx - downW / 2, y: player.y + player.h - 8, w: downW, h: downH };
  }
  const sideH = isBell ? 76 : isSabers ? 64 : 60;
  if (player.slashDir === 'left') {
    return { x: player.x - reachX + 10, y: cy - sideH / 2, w: reachX, h: sideH };
  }
  return { x: player.x + player.w - 10, y: cy - sideH / 2, w: reachX, h: sideH };
}

export function determineSlashDirection(
  facing: 1 | -1,
  upHeld: boolean,
  downHeld: boolean,
  grounded: boolean
): Direction {
  if (upHeld) return 'up';
  if (downHeld && !grounded) return 'down';
  return facing === 1 ? 'right' : 'left';
}

export function createInitialPlayer(x = 300, y = 650): PlayerState {
  const cloakPoints = Array.from({ length: 6 }, (_, i) => ({ x: x + 14, y: y + 14 + i * 7 }));
  return {
    x,
    y,
    w: PHYSICS.playerWidth,
    h: PHYSICS.playerHeight,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    onWall: 0,
    coyoteTimer: 0,
    wallCoyoteTimer: 0,
    lastWallDir: 0,
    wallSlide: false,
    wallJumpLockTimer: 0,
    jumpBufferTimer: 0,
    dashBufferTimer: 0,
    slashBufferTimer: 0,
    diveBufferTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDir: 1,
    rollTimer: 0,
    rollCooldown: 0,
    rollDir: 1,
    diveActive: false,
    diveCooldown: 0,
    moveInputX: 0,
    airDashesUsed: 0,
    doubleJumpUsed: false,
    invulnTimer: 0,
    hitFlashTimer: 0,
    slashTimer: 0,
    slashCooldown: 0,
    slashDir: 'right',
    slashHitIds: new Set<string>(),
    healTimer: 0,
    healing: false,
    hp: 5,
    maxHp: 5,
    lucidez: 33,
    maxLucidez: 99,
    nailDamage: 12,
    hasDash: false,
    hasDoubleJump: false,
    squashX: 1,
    squashY: 1,
    walkDistance: 0,
    stepTimer: 0,
    cloakPhase: 0,
    cloakPoints,
    checkpointRoom: 'aldea_ceniza',
    checkpointX: 1490,
    checkpointY: 645,
    pogoBounceCount: 0,
    landRollTimer: 0,
    landRollDir: 1,
    doubleJumpSpinTimer: 0,
    skidTimer: 0,
    attackCombo: 0,
    idleTime: 0,
    idleLookDir: 0,
    crouching: false,
    maxAirFallSpeed: 0,
    airPeakY: y,
    lastFacing: 1,
    sitState: 'none',
    sitTimer: 0,
    hasHarkenbell: false,
    hasPoisonSabers: false,
    poisonCharge: 6,
    poisonMaxCharge: 6,
    poisonRechargeTimer: 0,
    lastSlashPoisoned: false,
    equippedWeapon: 'greatsword',
    dropThroughTimer: 0,
    swimming: false,
    waterSurfaceY: 0,
    waterKind: 'none',
    waterEnterTimer: 10,
    swimStrokeCooldown: 0,
    drinkTimer: 0,
    drinkCooldown: 0,
    swimIdleTimer: 0,
    drinkSpotX: 0,
    drinkSpotY: 0,
    drinkFacing: 1,
    drinkSips: 0,
    equippedAccessory: null,
    soaking: false,
    swimBlend: 0,
    swimPitch: 0.5,
    swimStrokePhase: 0,
    swimPlungeTimer: 10,
  };
}

export function moveAndCollidePlayer(
  player: PlayerState,
  dt: number,
  room: RoomDef,
  brokenWalls: Set<string>,
  openedGates: Set<string>,
  dropThroughOneWay: boolean,
  disabledPlatformIds?: Set<string>
): { landed: boolean; impactSpeed: number } {
  const wasGrounded = player.grounded;
  const activeRoom =
    disabledPlatformIds && disabledPlatformIds.size > 0
      ? {
          ...room,
          platforms: room.platforms.filter((p) => !(p.id && disabledPlatformIds.has(p.id))),
        }
      : room;
  const solids = getSolidRectsForRoom(activeRoom, brokenWalls, openedGates);
  const oneWays = activeRoom.platforms.filter((p) => p.oneWay);

  // Horizontal move & collide with gentle ledge step-up forgiveness (<= 10px)
  player.x += player.vx * dt;
  player.onWall = 0;
  for (const s of solids) {
    if (rectsOverlap(player, s)) {
      const overlapTop = player.y + player.h - s.y;
      // Smoothly glide onto ledge lip if player barely clipped the top corner while falling/rising
      if (overlapTop > 0 && overlapTop <= 10 && player.vy >= -120) {
        player.y = s.y - player.h;
        player.vy = 0;
        player.grounded = true;
        continue;
      }
      if (player.vx > 0) {
        player.x = s.x - player.w;
        player.onWall = 1;
      } else if (player.vx < 0) {
        player.x = s.x + s.w;
        player.onWall = -1;
      }
      player.vx = 0;
    }
  }

  // Vertical move & collide
  const prevBottom = player.y + player.h;
  player.y += player.vy * dt;
  player.grounded = false;
  let impactSpeed = 0;

  for (const s of solids) {
    if (rectsOverlap(player, s)) {
      if (player.vy >= 0) {
        impactSpeed = Math.max(impactSpeed, player.vy);
        player.y = s.y - player.h;
        player.vy = 0;
        player.grounded = true;
      } else {
        player.y = s.y + s.h;
        player.vy = 0;
      }
    }
  }

  // One-way platforms (only when falling from above)
  if (player.vy >= 0 && !dropThroughOneWay) {
    for (const p of oneWays) {
      const horizOverlap = player.x + player.w > p.x + 2 && player.x < p.x + p.w - 2;
      if (horizOverlap && prevBottom <= p.y + 8 && player.y + player.h >= p.y) {
        impactSpeed = Math.max(impactSpeed, player.vy);
        player.y = p.y - player.h;
        player.vy = 0;
        player.grounded = true;
      }
    }
  }

  // Proximity wall detection when airborne so Wall-Slide feels effortless even without pushing hard
  if (!player.grounded && player.onWall === 0) {
    const leftProbe = { x: player.x - 3, y: player.y + 6, w: 3, h: player.h - 12 };
    const rightProbe = { x: player.x + player.w, y: player.y + 6, w: 3, h: player.h - 12 };
    for (const s of solids) {
      if (rectsOverlap(leftProbe, s)) {
        player.onWall = -1;
        break;
      }
      if (rectsOverlap(rightProbe, s)) {
        player.onWall = 1;
        break;
      }
    }
  }

  if (player.grounded) {
    player.coyoteTimer = PHYSICS.coyoteDuration;
    player.wallCoyoteTimer = 0;
    player.wallSlide = false;
    player.doubleJumpUsed = false;
    player.airDashesUsed = 0;
    player.pogoBounceCount = 0;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    if (player.onWall !== 0) {
      player.wallCoyoteTimer = PHYSICS.wallCoyoteDuration;
      player.lastWallDir = player.onWall;
      player.wallSlide = player.vy > -10 && !player.diveActive;
    } else {
      player.wallCoyoteTimer = Math.max(0, player.wallCoyoteTimer - dt);
      player.wallSlide = false;
    }
  }

  return { landed: !wasGrounded && player.grounded, impactSpeed };
}

export function canJump(player: PlayerState): 'ground' | 'wall' | 'double' | false {
  if (player.coyoteTimer > 0) return 'ground';
  if (player.wallCoyoteTimer > 0 && player.lastWallDir !== 0) return 'wall';
  if (player.hasDoubleJump && !player.doubleJumpUsed) return 'double';
  return false;
}

export function applyJump(player: PlayerState, mode: 'ground' | 'wall' | 'double'): void {
  player.diveActive = false;
  if (mode === 'wall') {
    const pushDir = (-player.lastWallDir) as 1 | -1;
    player.vx = pushDir * PHYSICS.wallJumpVx;
    player.vy = PHYSICS.wallJumpVy;
    player.facing = pushDir;
    player.wallCoyoteTimer = 0;
    player.wallSlide = false;
    player.wallJumpLockTimer = PHYSICS.wallJumpLockDuration;
    player.jumpBufferTimer = 0;
    player.squashX = 0.78;
    player.squashY = 1.24;
    return;
  }
  player.vy = mode === 'ground' ? PHYSICS.jumpVelocity : PHYSICS.doubleJumpVelocity;
  player.grounded = false;
  player.coyoteTimer = 0;
  player.jumpBufferTimer = 0;
  if (mode === 'double') {
    player.doubleJumpUsed = true;
  }
  player.squashX = 0.84;
  player.squashY = 1.18;
}

export function applyVariableJumpCut(player: PlayerState): void {
  if (player.vy < -120) {
    player.vy *= PHYSICS.jumpCutMultiplier;
  }
}

export function applyDamageToPlayer(player: PlayerState, amount = 1): boolean {
  if (player.invulnTimer > 0 || player.dashTimer > 0 || player.rollTimer > 0) return false;
  player.hp = Math.max(0, player.hp - amount);
  player.invulnTimer = PHYSICS.invulnDuration;
  player.hitFlashTimer = 0.12;
  player.healing = false;
  player.healTimer = 0;
  player.diveActive = false;
  player.sitState = 'none';
  player.sitTimer = 0;
  return true;
}

export function applyHealTick(player: PlayerState, dt: number): boolean {
  if (player.hp >= player.maxHp || player.lucidez < PHYSICS.healCost || !player.grounded) {
    player.healing = false;
    player.healTimer = 0;
    return false;
  }
  player.healing = true;
  player.healTimer += dt;
  if (player.healTimer >= PHYSICS.healDuration) {
    player.healTimer = 0;
    player.lucidez = Math.max(0, player.lucidez - PHYSICS.healCost);
    player.hp = Math.min(player.maxHp, player.hp + 1);
    player.healing = false;
    return true;
  }
  return false;
}
