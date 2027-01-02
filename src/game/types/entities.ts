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
  /** Smooth 0..1 blend between upright/air pose and horizontal swimming pose */
  swimBlend?: number;
  /** Smoothed torso pitch angle (rad) while swimming */
  swimPitch?: number;
  /** Continuously integrated stroke phase so idle↔swim transitions never snap */
  swimStrokePhase?: number;
  /** Seconds elapsed since entering water (drives smooth entry splash & plunge curve) */
  swimPlungeTimer?: number;
  /** Lingering spectral afterimage trail left behind after a Harkenbell censer swing */
  bellEcho?: {
    x: number;
    y: number;
    dir: Direction;
    combo: 0 | 1;
    timer: number;
    maxTimer: number;
  };
  /** Owned 毒雾子母刀 (Dú wù zǐ mǔ dāo) twin perforated poison sabers */
  hasPoisonSabers?: boolean;
  /** Remaining poison charges on the twin sabers (0 = dry steel, auto-recharges after cooldown) */
  poisonCharge?: number;
  poisonMaxCharge?: number;
  /** Seconds left until poison mist returns to the blades */
  poisonRechargeTimer?: number;
  /** True when the active slash was coated in venomous green mist */
  lastSlashPoisoned?: boolean;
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
  /** Smoothly interpolated pitch and swim blend for aquatic NPCs */
  swimPitch?: number;
  swimBlend?: number;
  /** Brief green venom mist DoT applied by 毒雾子母刀 */
  poisonTimer?: number;
  poisonTickTimer?: number;
  /** loomAutomaton: anchor point of stretched silver thread */
  tetherX?: number;
  tetherY?: number;
  tetherActive?: boolean;
  cutTetherCooldown?: number;
  /** loomAutomaton: remaining seconds of slowing snare thread on ground */
  snareTimer?: number;
  /** tuningMoth: swoop target vector & banking tilt */
  swoopVx?: number;
  swoopVy?: number;
  tiltAngle?: number;
  /** prismaticSentinel: mirror reflection charge & sub-step counter */
  mirrorCharge?: number;
  subStep?: number;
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
  // Puertas de la Ciudad del Bambú — Kabuto Warden (non-lethal honor duel, spear + bow)
  | 'kbIdle'
  | 'kbStalk'
  | 'kbSpearLunge'
  | 'kbSpearSweep'
  | 'kbBowShot'
  | 'kbIronGuard'
  | 'kbPerchArrows'
  | 'kbAerialBarrage'
  | 'kbPhaseShift'
  | 'kbYield'
  // Santuario de la Niebla Venenosa — Flea Avatar of 毒雾子母刀 (optional harder boss)
  | 'mfIdle'
  | 'mfStalk'
  | 'mfDeathSpin'
  | 'mfGrabLeap'
  | 'mfDashSweep'
  | 'mfSwordBlossom'
  | 'mfFastAttack'
  | 'mfSlowAttack'
  | 'mfUnbreakableCuts'
  | 'mfStunned'
  | 'mfPhaseShift'
  | 'mfRespect'
  // Ocular Mayor — El Coro de Plata (mandatory rhythm boss of Act 2)
  | 'mcIdle'
  | 'mcHalfLullaby'
  | 'mcChordPillars'
  | 'mcBerceuse'
  | 'mcCodaTransition'
  | 'mcCodaRings'
  | 'mcBroken'
  // Espejos de Sal — El Oidor de la Cuna (final boss of Act 2: the trial for the melody)
  | 'svIdle'
  | 'svAudience'
  | 'svScreech'
  | 'svStagger'
  | 'svCharge'
  | 'svSlapFlurry'
  | 'svAuraSlam'
  | 'svTentacles'
  | 'svMirrorWalk'
  | 'svSentence'
  | 'svKneel'
  | 'ko';

export interface BossState {
  active: boolean;
  defeated: boolean;
  kind?: 'spider' | 'bellKnight' | 'kabutoWarden' | 'mistFlea' | 'moonChoir' | 'sovereign';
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
  // Kabuto Warden (Japanese Rhinoceros Beetle) expressive animation & duel state
  /** True during dodge-only attack phases where hits deflect cleanly */
  invulnerable?: boolean;
  /** Currently wielded weapon for animated spear ↔ bow swaps */
  weapon?: 'spear' | 'bow';
  /** Smooth 0..1 bowstring pull factor */
  bowDraw?: number;
  /** World-space aim angle (rad) for spear thrusts & bow shots */
  aimAngle?: number;
  /** Perch coordinate when vaulted high above the arena */
  perchX?: number;
  perchY?: number;
  /** Physics-driven multi-segment crimson samurai scarf trail */
  scarfPoints?: { x: number; y: number }[];
  /** Afterimages left behind during blazing spear dashes & vaults */
  afterimages?: { x: number; y: number; facing: 1 | -1; alpha: number; weapon: 'spear' | 'bow'; crouch: number }[];
  /** 0..1 crouch compression for fluid anticipation/landing squash */
  crouch?: number;
  /** 0..1 respectful bow/kneel blend used in kbYield and post-duel guard state */
  kneelBlend?: number;
  /** 0..1 spear-thrust extension amount */
  spearThrust?: number;
  /** Sub-step counter for arrow volleys and sweeps */
  volleyStep?: number;
  /** Flash timer for golden armor deflect shimmer */
  deflectFlashTimer?: number;
  /** Non-lethal flag: boss yields instead of dying when HP hits 0 */
  yielded?: boolean;
  /** Optional body pitch tilt (rad) during leaps & charges */
  bodyTilt?: number;
  /** Flea Avatar (mistFlea) poison mist DoT, yellow protection, grab & cape simulation */
  poisonTimer?: number;
  poisonTickTimer?: number;
  /** Luminous yellow-phase guard aura (paused explicitly before Giro Mortal sweep) */
  yellowPhase?: boolean;
  /** 0..1 sword-raise anticipation pose */
  poseBlend?: number;
  /** Active spin speed multiplier for Giro Mortal / dash-sweep */
  spinAngle?: number;
  /** Grab state tracking when the flea pins the pilgrim for the 2-mask neck/clavicle strike */
  grabTimer?: number;
  grabHitDone?: boolean;
  /** Pause timer inside Giro Mortal where yellow protection drops before final sweep */
  yellowPauseDone?: boolean;
  /** Sub-step counter for 4-slash spin, 5-slash blossom, fast/slow chains */
  comboCount?: number;
  /** Whether a flourish chain was inserted in Ataque Lento */
  flourishPending?: boolean;
  /** Subtle cape trail points */
  capePoints?: { x: number; y: number }[];
  /** Afterimage ghost silhouettes for lightning-fast flea lunges */
  mistGhosts?: {
    x: number;
    y: number;
    facing: 1 | -1;
    alpha: number;
    spin: number;
    motherAngle?: number;
    sonAngle?: number;
    crouch?: number;
    danceLean?: number;
    bodyTilt?: number;
  }[];
  /** Floating dual saber animation factor during respect/defeat */
  respectTimer?: number;
  /** Independent Mother (mǔ dāo) & Son (zǐ dāo) arm/blade angles for fluid blade-dance */
  motherAngle?: number;
  sonAngle?: number;
  targetMotherAngle?: number;
  targetSonAngle?: number;
  /** Angular velocities for springy swing overshoot & wrist whip */
  motherVel?: number;
  sonVel?: number;
  /** Smoothly interpolated head pitch & rhythmic footwork bounce */
  headTilt?: number;
  strideBounce?: number;
  /** Continuous saber-tip ribbon histories for fluid motion streaks */
  bladeTrails?: {
    mother: { x: number; y: number; alpha: number }[];
    son: { x: number; y: number; alpha: number }[];
  };
  /** Smooth squash-and-stretch multipliers for fluid acrobatic leaps & strikes */
  squashX?: number;
  squashY?: number;
  /** True when Agarre Peligroso missed the player and chains into a spinning recovery slash */
  grabMissSpin?: boolean;
  /** Torso pitch/lean for fluid dancer choreography */
  danceLean?: number;
  /** Continuous whirlwind phase for spinning sword wheels & cape swirl */
  spinPhase?: number;
  /** Active sub-stage of Agarre Peligroso (neck slash followed by clavicle stab) */
  grabStage?: 'none' | 'neckCut' | 'clavicleStab';
  /** Sweeping crescent slash ribbons left by dancing blade arcs */
  slashRibbons?: {
    x: number;
    y: number;
    radius: number;
    startAng: number;
    endAng: number;
    color: string;
    glowColor?: string;
    life: number;
    maxLife: number;
    width: number;
    flip?: boolean;
    tilt?: number;
    scaleY?: number;
    vx?: number;
    vy?: number;
    seed?: number;
    spinRate?: number;
  }[];
  /** Expanding spatial blade-cut waves emitted during unbreakable stationary stance */
  expandingCuts?: {
    id: string;
    x: number;
    y: number;
    radius: number;
    maxRadius: number;
    speed: number;
    telegraphTimer: number;
    maxTelegraph: number;
    seedAngle: number;
    bandHalfWidth: number;
    hitPlayer?: boolean;
    dodgedByDash?: boolean;
  }[];
  // ── El Coro de Plata (moonChoir) rhythm boss state ──
  /** Beat interval counter synced to the lullaby tempo */
  choirBeatTimer?: number;
  /** 0..1 continuous beat pulse for diegetic rhythm halo */
  choirBeatPhase?: number;
  /** Total beats elapsed inside the fight */
  choirBeatCount?: number;
  /** Continuous position inside the current bar of the score, in eighth notes (0..16) */
  choirLastStepPos?: number;
  /** Bars elapsed since the fight began */
  choirBarCount?: number;
  /** Rings already released in the current verse */
  choirRingsFired?: number;
  /** Pillar waves shown so far (only the first two carry a cue) */
  choirPillarWaves?: number;
  /** False while the cradle is empty: the Coro cannot assemble over nobody */
  choirChildPresent?: boolean;
  /** Orbiting Song Rings / Aros de Canción that the player strikes instead of the sleeping boy */
  choirNodes?: {
    id: string;
    angle: number;
    orbitRadius: number;
    x: number;
    y: number;
    radius: number;
    hitFlash: number;
    wobble: number;
    kind: 'silver' | 'chord';
    shatteredTimer: number;
  }[];
  /** Frost puddles spawned in Phase 2 ("Coda") as the false stars look toward the silver */
  choirFrostPools?: {
    id: string;
    x: number;
    w: number;
    life: number;
    maxLife: number;
    windup: number;
  }[];
  /** Melchor climbing the rope scaffold to cut cables between Phase 2 waves */
  choirMelchor?: {
    x: number;
    y: number;
    targetY: number;
    cutting: boolean;
    cutTimer: number;
    cutsDone: number;
    vulnTimer: number;
  };
  /** Active Berceuse (lullaby grab) pulling the player toward sleep until they slash free */
  choirBerceuseActive?: boolean;
  choirBerceuseProgress?: number;
  choirBerceuseHits?: number;
  /** True while Melchor has cut a cable opening a vulnerability window */
  choirShieldOpen?: boolean;
  /** Wave index inside the current phase */
  choirWaveIndex?: number;
  /** Vertical cradle floating offset */
  choirCradleY?: number;
  /** Brief shatter flash when breaking the final note */
  choirBrokenFlash?: number;
  /** True when the player has completed the encounter and La Nota has dropped */
  choirEnded?: boolean;
  /** Glass-barrier ripple flash when player accidentally swings near the sleeping boy */
  choirChildGuardFlash?: number;
  /** Brief in-world diegetic hint above the cradle ("El niño duerme · Golpea los aros") */
  choirHintTimer?: number;
  /** Deterministic alternating pillar lane pattern counter (never random spam) */
  choirPillarPattern?: number;
  /** 0..1 anticipation ring charging around the projector before launching a shockwave */
  choirChargeRing?: number;
  /** Brief pulsing boss cue shown directly above the arena (e.g. Melchor cable cut) */
  choirStatusBanner?: { text: string; timer: number };
  /** Reachable golden ring anchor spawned during Berceuse lullaby snare */
  choirBerceuseRing?: { x: number; y: number } | null;
  /** Telegraph floor pillar lanes rendered clearly before firing */
  choirTelegraphLanes?: { x: number; w: number; timer: number; maxTimer: number }[];
  /** Warm safe-zone floor gap highlight during Lanzas de Frecuencia */
  choirSafeZones?: { x: number; w: number; timer: number }[];
  /** Entry cinematic timer (3.4s) lighting the 5 rings one by one */
  choirIntroTimer?: number;
  /** Progressive damage state: 0..4 master cables snapped (one every 25% HP) */
  choirBrokenCables?: number;
  /** Subtle cradle tilt angle (rad) as master cables snap */
  choirCradleTilt?: number;
  /** Phase 2 Pentagram sweep: 5 horizontal silver staff lines with 2 vertical safe gaps */
  choirPentagram?: {
    active: boolean;
    timer: number;
    telegraph: number;
    ys: number[];
    gaps: { x: number; w: number }[];
  } | null;
  /** Phase 2 sweeping lens cone from the broken moon projector */
  choirLensBeam?: {
    active: boolean;
    x: number;
    dir: 1 | -1;
    speed: number;
    telegraph: number;
    timer: number;
  } | null;
  /** Phase 2 interactive tension anchor beside Melchor's scaffold */
  choirMelchorAnchor?: {
    x: number;
    y: number;
    active: boolean;
  } | null;
  /** Origin ring ID for the tactical Berceuse thread & glowing knot midpoint */
  choirBerceuseOriginId?: string | null;
  choirBerceuseKnot?: { x: number; y: number } | null;
  /** Ensures the child-ward hint fires at most once per encounter */
  choirChildWarnedOnce?: boolean;
  /** Echoes manifested visually at fight start (crimson, jade, silver) */
  choirEchoes?: ('voice' | 'step' | 'silence')[];
  choirEchoFlashTimer?: number;
  /** True when the player carries Diapasón de Plata into the Ocular */
  choirHasDiapason?: boolean;
  /** Tracked counter for golden deflectable note verses */
  choirGoldenNoteFired?: boolean;
  /** Smoothly descends the cradle to floor during mcBroken */
  choirCradleDropY?: number;
  /** Coda: master cables lashing from the ceiling to where the pilgrim stood when aimed */
  choirCableWhips?: {
    id: string;
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    telegraph: number;
    maxTelegraph: number;
    life: number;
    hit: boolean;
  }[];
  choirWhipCount?: number;
  /** The first lash announces itself in the world's voice, strictly once per encounter */
  choirWhipCued?: boolean;
  // ── El Oidor de la Cuna (sovereign) ──
  /** Shingles of the silver armour knocked loose (0..4): one more per quarter of his life */
  sovereignPlates?: number;
  /** Seconds the grooves between the shingles stay open: the blade bites (full damage) */
  sovereignGroovesOpen?: number;
  /** Seconds left of the stagger the broken sphere earns */
  sovereignStaggerTimer?: number;
  sovereignStaggerCount?: number;
  /** 0..1 charge of the metallic screech through its windup */
  sovereignScreechCharge?: number;
  /** Blows landed on the crystal sphere during the screech's windup */
  sovereignSphereHits?: number;
  /** A sphere already broken once hurries the next screech */
  sovereignScreechFast?: boolean;
  /** Luminous nails: hung behind him on threads of light, then rained on where the pilgrim stood */
  sovereignNails?: {
    id: string;
    x: number;
    y: number;
    vx: number;
    vy: number;
    state: 'thread' | 'rain' | 'stuck';
    life: number;
    angle: number;
    targetX: number;
    hit: boolean;
    delay: number;
  }[];
  /** Seed-shaped marks on the salt where each nail will come down */
  sovereignMarks?: { x: number; timer: number; max: number }[];
  /** Ground shockwaves running out from the four-armed slam (jump them) */
  sovereignWaves?: { id: string; x: number; dir: 1 | -1; life: number; hit: boolean }[];
  /** White tentacles erupting from telegraphed seed-marks in the salt */
  sovereignTentacles?: { id: string; x: number; timer: number; erupted: number; hit: boolean }[];
  /** Salt-mirror walk: where he will come up, and how far along it is */
  sovereignMirror?: { x: number; timer: number; max: number; phase: 'sink' | 'wait' | 'rise'; facing: 1 | -1 } | null;
  /** Slap flurry: swipes dealt / owed, the stage of the current swipe, whether it connected */
  sovereignSlapIndex?: number;
  sovereignSlapCount?: number;
  sovereignSlapStage?: 'windup' | 'active' | 'recover';
  sovereignSlapTimer?: number;
  sovereignSlapHit?: boolean;
  sovereignSlapHigh?: boolean;
  /** 0..1 shimmer of the unbreakable stance before the slam */
  sovereignAura?: number;
  /** Charge bookkeeping: whether the running body has connected, and in which direction it runs */
  sovereignChargeHit?: boolean;
  sovereignChargeDir?: 1 | -1;
  sovereignChargeSteps?: number;
  /** Verses elapsed inside the current phase (the sequencer) */
  sovereignVerse?: number;
  /** Brief hint over the arena, in the world's voice */
  sovereignBanner?: { text: string; timer: number };
  /** Hints already spoken this encounter */
  sovereignCued?: Record<string, boolean>;
  /** Charges read at the hearing: what the pilgrim truly did */
  sovereignCharges?: ('guard' | 'voice' | 'answer')[];
  /** Echoes carried into the mirrors (0..3): each one is a counter-chant */
  sovereignEchoBonus?: number;
  /** Position inside the current bar of the score (eighth notes, 0..16) and bars elapsed */
  sovereignStepPos?: number;
  sovereignBarCount?: number;
  sovereignBeatTimer?: number;
  sovereignEnded?: boolean;
  /** 0..1 blend of the kneel after the sentence falls */
  sovereignKneel?: number;
  /** 0..1 forward lean of the long body (the screech lowers the sphere into reach) */
  sovereignLean?: number;
  /** Cape hem points carried by the wind between frames */
  sovereignCapePoints?: { x: number; y: number }[];
}

export interface MistCloudState {
  id: string;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  fromBoss: boolean;
  phase: number;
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
  /** Smoothly interpolated pitch angle and swim blend for fluid water entry */
  swimPitch?: number;
  swimBlend?: number;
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
  style?: 'orb' | 'wave' | 'pillar' | 'seedRing' | 'spore' | 'wail' | 'seedWave' | 'fungalTentacle' | 'arrow' | 'arrowRain' | 'spearWave' | 'goldenNote' | 'sonicCrescent' | 'prismOrb';
  tell?: number;
  size?: number;
  homing?: number;
  floorY?: number;
  /** Target line angle (rad) for telegraphing arrow trajectories */
  angle?: number;
  /** Recent world positions used to render flowing motion ribbons / comet trails */
  trail?: { x: number; y: number }[];
  /** For moonChoir goldenNote: ring that fired it, and whether the player deflected it back */
  originNodeId?: string;
  deflected?: boolean;
  /** Enemy ID that fired this projectile (allows clean counter-deflection targeting) */
  ownerId?: string;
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
