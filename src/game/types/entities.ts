import type { AccessoryId, Direction, EnemyKind, RoomId, WeaponId } from './world';

export interface PlayerState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  onWall: -1 | 0 | 1;
  coyoteTimer: number;
  wallCoyoteTimer: number;
  lastWallDir: -1 | 0 | 1;
  wallSlide: boolean;
  wallJumpLockTimer: number;
  jumpBufferTimer: number;
  dashBufferTimer: number;
  slashBufferTimer: number;
  diveBufferTimer: number;
  dashTimer: number;
  dashCooldown: number;
  dashDir: 1 | -1;
  rollTimer: number;
  rollCooldown: number;
  rollDir: 1 | -1;
  diveActive: boolean;
  diveCooldown: number;
  moveInputX: number;
  airDashesUsed: number;
  doubleJumpUsed: boolean;
  invulnTimer: number;
  hitFlashTimer: number;
  slashTimer: number;
  slashCooldown: number;
  slashDir: Direction;
  slashHitIds: Set<string>;
  healTimer: number;
  healing: boolean;
  hp: number;
  maxHp: number;
  lucidez: number;
  maxLucidez: number;
  nailDamage: number;
  hasDash: boolean;
  hasDoubleJump: boolean;
  squashX: number;
  squashY: number;
  walkDistance: number;
  stepTimer: number;
  cloakPhase: number;
  cloakPoints: { x: number; y: number }[];
  checkpointRoom: RoomId;
  checkpointX: number;
  checkpointY: number;
  pogoBounceCount: number;
  // Enhanced expressive animation fields
  landRollTimer: number;
  landRollDir: 1 | -1;
  doubleJumpSpinTimer: number;
  skidTimer: number;
  attackCombo: 0 | 1;
  idleTime: number;
  idleLookDir: -1 | 0 | 1;
  crouching: boolean;
  maxAirFallSpeed: number;
  airPeakY: number;
  lastFacing: 1 | -1;
  /** Seconds remaining in the dramatic head-tilt greatsword-pointing pose after the boss intro */
  openingPoseTimer?: number;
  /** Seated idle transition state triggered when opening/closing the inventory */
  sitState: 'none' | 'waiting' | 'sittingDown' | 'seated' | 'standingUp';
  sitTimer: number;
  hasHarkenbell: boolean;
  equippedWeapon: WeaponId;
  /** Brief timer keeping one-way platforms permeable while dropping through */
  dropThroughTimer?: number;
  /** True while the body is immersed in a water zone; the pilgrim is drawn swimming */
  swimming: boolean;
  /** World y of the water surface the pilgrim is in (valid while `swimming`) */
  waterSurfaceY: number;
  waterKind: 'none' | 'river' | 'cenote';
  /** Seconds since the pilgrim last left the water (drives the entry splash) */
  waterEnterTimer: number;
  /** Cooldown of the underwater breaststroke impulse (tap Jump below the surface) */
  swimStrokeCooldown: number;
  /** Seconds remaining of the kneel-and-drink at a water's edge (0 = not drinking) */
  drinkTimer: number;
  drinkCooldown: number;
  /** Seconds spent floating still in calm water (reaches the threshold → the pilgrim drinks) */
  swimIdleTimer: number;
  /** World point where the pilgrim's face meets the surface while drinking, and his facing */
  drinkSpotX: number;
  drinkSpotY: number;
  drinkFacing: 1 | -1;
  drinkSips: number;
  /** Cosmetic accessory currently worn (see ACCESSORIES) */
  equippedAccessory?: AccessoryId | null;
  /** True while soaking in a hot spring with the Explorer (head above the water) */
  soaking?: boolean;
  /** Lingering spectral afterimage trail left behind after a Harkenbell censer swing */
  bellEcho?: {
    x: number;
    y: number;
    dir: Direction;
    combo: 0 | 1;
    timer: number;
    maxTimer: number;
  };
}

export interface EnemyState {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  originX: number;
  originY: number;
  patrolMinX: number;
  patrolMaxX: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  state: 'idle' | 'patrol' | 'telegraph' | 'attack' | 'recover' | 'ko';
  stateTimer: number;
  hitFlashTimer: number;
  animTime: number;
  knockVx: number;
  knockVy: number;
  koTimer: number;
  burnTimer: number;
  burnTickTimer: number;
  stunTimer?: number;
  frenzyTimer?: number;
  frenzyCharges?: number;
  /** Act 2 crystalScarab: wall rebounds performed during the current roll */
  bounceCount?: number;
  /** Aquatic enemies: world y of the water surface they are swimming on (undefined = hovering) */
  swimSurfaceY?: number;
}

export type BossMove =
  | 'idle'
  | 'stalk'
  | 'lunge'
  | 'vaultSlam'
  | 'silkBarrage'
  | 'ceilingDrop'
  | 'phaseShift'
  // Campanario de la Estrella Lejana — signature carillon attacks (Act 1.5)
  | 'twinToll'
  | 'hymnPillars'
  | 'sporeCall'
  | 'pendulumToll'
  | 'childWail'
  | 'grandCarillon'
  | 'ko';

export interface BossState {
  active: boolean;
  defeated: boolean;
  kind?: 'spider' | 'bellKnight';
  name: string;
  title: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  displayHp: number; // Trailing ghost bar
  phase: 1 | 2;
  move: BossMove;
  moveStage: 'windup' | 'active' | 'recover';
  moveTimer: number;
  moveTargetX: number;
  arenaMinX: number;
  arenaMaxX: number;
  floorY: number;
  hitFlashTimer: number;
  animTime: number;
  legPhase: number;
  eyeGlow: number;
  mouthOpen: number;
  crackLevel: 0 | 1 | 2;
  lastMove: BossMove;
  koTimer: number;
  burnTimer: number;
  burnTickTimer: number;
  stunTimer?: number;
  comboStep?: number;
  bellRingCooldown?: number;
  hammerAngle?: number;
  /** Carillon attack bookkeeping: index of the current sub-strike / pillar / wail */
  tollStep?: number;
  /** Anchor x captured at the start of a toll sequence (player position or arena center) */
  tollAnchorX?: number;
  /** Sweep direction (toward the player) for sequenced tolls like Himno Ascendente */
  tollDir?: 1 | -1;
  /** Seconds the hammer chain has been swinging during pendulumToll */
  pendulumTime?: number;
  frenzyTimer?: number;
}

export type CompanionAction =
  | 'idle'
  | 'walk'
  | 'swim'
  | 'coil'
  | 'springJump'
  | 'land'
  | 'attack'
  | 'hurt'
  | 'tired'
  | 'ko'
  | 'talk';

export interface CompanionState {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  legPhase: number;
  attackTimer: number;
  attackDuration: number;
  attackCooldown: number;
  attackHitIds: Set<string>;
  animTime: number;
  grounded: boolean;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  action: CompanionAction;
  actionTimer: number;
  invulnTimer: number;
  hitFlashTimer: number;
  springStretch: number;
  jumpTargetX: number;
  jumpTargetY: number;
  squashX: number;
  squashY: number;
  idleFidgetTimer: number;
  breathPuffTimer: number;
  /** True while the explorer floats in a water zone (drawn paddling at the surface) */
  swimming?: boolean;
  waterSurfaceY?: number;
  /** True while soaking in a hot spring next to the pilgrim */
  soaking?: boolean;
}

/**
 * style: visual/behaviour class of the projectile.
 *  - 'orb'      plain glowing orb (silk, scarlet, generic boss shots)
 *  - 'wave'     low resonant floor wave (jump over it)
 *  - 'pillar'   stationary sound pillar; harmless while tell > 0
 *  - 'seedRing' slow rotating Seed-of-Life ring
 *  - 'spore'   falling pale cordyceps spore (drifts toward the player)
 *  - 'wail'    slow homing echo of a crying child (phase 2)
 * tell: seconds of harmless telegraph remaining (pillar / spore landing cue)
 * size: style-specific scale multiplier
 * homing: max steering acceleration (px/s^2) toward the player; 0 = ballistic
 */
export interface ProjectileState {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  fromBoss: boolean;
  fromPlayer?: boolean;
  damage?: number;
  pierceCount?: number;
  hitIds?: string[];
  parryable: boolean;
  life: number;
  maxLife: number;
  color: 'ivory' | 'amber' | 'silver' | 'scarlet' | 'pale';
  style?: 'orb' | 'wave' | 'pillar' | 'seedRing' | 'spore' | 'wail' | 'seedWave' | 'fungalTentacle';
  tell?: number;
  size?: number;
  homing?: number;
  floorY?: number;
  /** Recent world positions used to render flowing motion ribbons / comet trails */
  trail?: { x: number; y: number }[];
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
  kind: 'dust' | 'spark' | 'ash' | 'silk' | 'soul' | 'crack' | 'ring' | 'flame' | 'seed';
}
