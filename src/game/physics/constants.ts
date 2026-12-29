import type { Rect, RoomDef } from '../types';

export const PHYSICS = {
  gravity: 1680,
  maxFallSpeed: 880,
  runSpeed: 315,
  runAccel: 2600,
  runDecel: 2800,
  airAccel: 1950,
  airDecel: 1050,
  jumpVelocity: -660,
  doubleJumpVelocity: -620,
  jumpCutMultiplier: 0.46,
  coyoteDuration: 0.11,
  jumpBufferDuration: 0.12,
  dashBufferDuration: 0.11,
  slashBufferDuration: 0.11,
  dashSpeed: 760,
  dashDuration: 0.21,
  dashCooldown: 0.48,
  rollSpeed: 540,
  rollDuration: 0.24,
  rollCooldown: 0.42,
  diveSpeed: 980,
  diveCooldown: 0.35,
  wallSlideMaxSpeed: 165,
  wallCoyoteDuration: 0.14,
  wallJumpVx: 390,
  wallJumpVy: -625,
  wallJumpLockDuration: 0.13,
  slashDuration: 0.14,
  slashCooldown: 0.25,
  pogoVelocity: -575,
  healDuration: 0.95,
  healCost: 33,
  invulnDuration: 1.05,
  playerWidth: 28,
  playerHeight: 48,
} as const;

export const SAVE_STORAGE_KEY = 'ceniza_sin_cielo_save_v1';

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function getSolidRectsForRoom(
  room: RoomDef,
  brokenWalls: Set<string>,
  openedGates: Set<string>
): Rect[] {
  const solids: Rect[] = [];
  for (const p of room.platforms) {
    if (!p.oneWay) solids.push(p);
  }
  for (const wall of room.breakableWalls) {
    if (!brokenWalls.has(wall.id)) solids.push(wall);
  }
  for (const gate of room.gates) {
    if (!openedGates.has(gate.id)) solids.push(gate);
  }
  return solids;
}
