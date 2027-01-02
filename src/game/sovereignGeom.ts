/**
 * El Oidor de la Cuna — shared geometry: where the crystal sphere is, where a blade bites, what
 * a swipe covers. The controller (hits) and the renderer (drawing) both read it, so what the
 * pilgrim sees is exactly what the game judges.
 */
import type { BossState, Rect } from './types';

export const SOVEREIGN_SPHERE_R = 24;
/** Height of the sphere's centre over the salt: standing, and lowered by the screech's lean */
export const SPHERE_IDLE_Y = 282;
export const SPHERE_LEAN_Y = 150;
export const SPHERE_LEAN_X = 58;
/** The body's own measures (the boss rect is SOVEREIGN_BODY from physics/bossAndSave) */
export const SOVEREIGN_HIP_Y = 152;
export const SOVEREIGN_THORAX_Y = 238;
export const NAIL_R = 9;
export const SOVEREIGN_WAVE_HEIGHT = 62;
export const SOVEREIGN_TENTACLE_HEIGHT = 150;
export const SOVEREIGN_SLAP_REACH = 172;
/** Low swipes cover the floor up to here (jump them); high swipes cover from here up (stay under) */
export const SOVEREIGN_SLAP_LOW_TOP = 100;
export const SOVEREIGN_SLAP_TOP = 230;

/** The crystal sphere on his head: lowered into the pilgrim's reach while he screeches. */
export function getSovereignSphere(b: BossState): { x: number; y: number; r: number } {
  const lean = b.sovereignLean ?? 0;
  return {
    x: b.x + b.w * 0.5 + b.facing * lean * SPHERE_LEAN_X,
    y: b.floorY - (SPHERE_IDLE_Y - lean * (SPHERE_IDLE_Y - SPHERE_LEAN_Y)),
    r: SOVEREIGN_SPHERE_R,
  };
}

/** Where a blade bites: the long body under the sphere, down to the feet */
export function getSovereignBodyRect(b: BossState): Rect {
  return { x: b.x + 18, y: b.y + 40, w: b.w - 36, h: b.h - 40 };
}

/** The arc one swipe of the flurry covers: low (the floor: jump it) or high (the air: stay under) */
export function getSovereignSlapRect(b: BossState): Rect {
  const cx = b.x + b.w * 0.5;
  const f = b.facing;
  const inner = cx + f * 22;
  const top = b.sovereignSlapHigh ? SOVEREIGN_SLAP_TOP : SOVEREIGN_SLAP_LOW_TOP;
  const bottom = b.sovereignSlapHigh ? SOVEREIGN_SLAP_LOW_TOP : 0;
  return { x: Math.min(inner, inner + f * SOVEREIGN_SLAP_REACH), y: b.floorY - top, w: SOVEREIGN_SLAP_REACH, h: top - bottom };
}
