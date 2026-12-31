import { rectsOverlap } from '../physics';
import type { BossMove, BossState } from '../types';
import type { ControllerContext } from './types';

const GRAVITY = 1520;
const MIST_CLOUD_MAX_LIFE = 4.6;
const MAX_ACTIVE_BOSS_CLOUDS = 4;

function setTargetBlades(b: BossState, mother: number, son: number): void {
  b.targetMotherAngle = mother;
  b.targetSonAngle = son;
}

function whipBlades(
  b: BossState,
  startMother: number,
  startSon: number,
  endMother: number,
  endSon: number,
  whipImpulse = 16
): void {
  b.motherAngle = startMother;
  b.sonAngle = startSon;
  b.targetMotherAngle = endMother;
  b.targetSonAngle = endSon;
  b.motherVel = Math.sign(endMother - startMother || 1) * whipImpulse;
  b.sonVel = Math.sign(endSon - startSon || -1) * whipImpulse;
}

function snapBlades(b: BossState, mother: number, son: number): void {
  // Whip smoothly from current blade position with crisp martial follow-through
  const curM = b.motherAngle ?? mother;
  const curS = b.sonAngle ?? son;
  b.targetMotherAngle = mother;
  b.targetSonAngle = son;
  b.motherVel = (mother - curM) * 14;
  b.sonVel = (son - curS) * 14;
}

function setSquash(b: BossState, sx: number, sy: number): void {
  b.squashX = sx;
  b.squashY = sy;
}

function spawnMistCloud(ctx: ControllerContext, x: number, y: number, radius = 68): void {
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
    tilt?: number;
    scaleY?: number;
    vx?: number;
    vy?: number;
    spinRate?: number;
  }
): void {
  if (!b.slashRibbons) b.slashRibbons = [];
  if (b.slashRibbons.length >= 16) b.slashRibbons.shift();
  const cx = b.x + b.w * 0.5 + (opts.dx ?? 0) * b.facing;
  const cy = b.y + b.h * 0.46 + (opts.dy ?? 0);
  const maxLife = opts.duration ?? 0.36;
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
    width: opts.width ?? 10,
    flip: opts.flip ?? b.facing === -1,
    tilt: opts.tilt ?? 0,
    scaleY: opts.scaleY ?? 0.86,
    vx: (opts.vx ?? 42) * b.facing,
    vy: opts.vy ?? 0,
    seed: Math.random() * 100,
    spinRate: opts.spinRate ?? 0,
  });
}

function spawnExpandingCutWave(
  ctx: ControllerContext,
  b: BossState,
  p2: boolean
): void {
  if (!b.expandingCuts) b.expandingCuts = [];
  const cx = b.x + b.w * 0.5;
  const cy = b.y + b.h * 0.46;
  const maxTelegraph = p2 ? 0.22 : 0.27;
  b.expandingCuts.push({
    id: `cut_${++ctx.projCounter}`,
    x: cx,
    y: cy,
    radius: 42,
    maxRadius: 1280,
    speed: p2 ? 600 : 510,
    telegraphTimer: maxTelegraph,
    maxTelegraph,
    seedAngle: Math.random() * Math.PI * 2,
    bandHalfWidth: 26,
    hitPlayer: false,
    dodgedByDash: false,
  });
  ctx.audio.playFleaUnbreakableCueSfx();
  ctx.spawnParticle(cx, cy, 0, 0, 62, 0.3, '#f7df82', 0, 'ring');
  ctx.burstParticles(cx, cy, 14, '#5effa8', 210, 120, 'spark');
}

function updateExpandingCuts(ctx: ControllerContext, b: BossState, dt: number): void {
  if (!b.expandingCuts || b.expandingCuts.length === 0) return;
  const p = ctx.player;
  const pcx = p.x + p.w * 0.5;
  const pcy = p.y + p.h * 0.5;

  for (let i = b.expandingCuts.length - 1; i >= 0; i--) {
    const cut = b.expandingCuts[i];
    if (cut.telegraphTimer > 0) {
      cut.telegraphTimer -= dt;
      const prog = 1 - Math.max(0, cut.telegraphTimer) / Math.max(0.01, cut.maxTelegraph);
      cut.radius = 40 + prog * 26;
      if (cut.telegraphTimer <= 0) {
        cut.telegraphTimer = 0;
        cut.radius = 66;
        ctx.audio.playExpandingCutSnapSfx();
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.42);
        ctx.burstParticles(cut.x, cut.y, 18, '#7affb8', 280, 140, 'spark');
      }
      continue;
    }

    cut.radius += cut.speed * dt;
    const distToCut = Math.hypot(pcx - cut.x, pcy - cut.y);
    const delta = Math.abs(distToCut - cut.radius);
    const dashing = p.dashTimer > 0 || p.rollTimer > 0;

    // Rewarding counterplay: dashing as the expanding cut closes within ~56px phases cleanly through it!
    if (!cut.hitPlayer && !cut.dodgedByDash) {
      if (dashing && delta <= 56) {
        cut.dodgedByDash = true;
        ctx.audio.playDashThroughCutSfx();
        ctx.burstParticles(pcx, pcy, 12, '#a8ffe0', 220, 110, 'spark');
        ctx.spawnParticle(pcx, pcy, 0, 0, 40, 0.24, '#ecfff7', 0, 'ring');
      } else if (!dashing && delta <= cut.bandHalfWidth && p.invulnTimer <= 0) {
        cut.hitPlayer = true;
        const dir = pcx >= cut.x ? 1 : -1;
        p.hp = Math.max(0, p.hp - 1);
        p.invulnTimer = 0.95;
        p.hitFlashTimer = 0.16;
        p.vx = dir * 340;
        p.vy = -255;
        ctx.damageTaken += 1;
        ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.48);
        ctx.hitstopTimer = 0.055;
        ctx.audio.playHit(true);
        ctx.burstParticles(pcx, pcy, 18, '#5effa8', 250, 160, 'spark');
        ctx.burstParticles(pcx, pcy, 8, '#ff5468', 200, 180, 'spark');
        ctx.handlePlayerPostHit();
      }
    }

    if (cut.radius >= cut.maxRadius) {
      b.expandingCuts.splice(i, 1);
    }
  }
}

function updateSlashRibbons(b: BossState, dt: number): void {
  if (!b.slashRibbons) b.slashRibbons = [];
  for (let i = b.slashRibbons.length - 1; i >= 0; i--) {
    const sr = b.slashRibbons[i];
    sr.life -= dt;
    if (sr.vx) sr.x += sr.vx * dt * 0.55;
    if (sr.vy) sr.y += sr.vy * dt * 0.55;
    if (sr.spinRate) {
      sr.startAng += sr.spinRate * dt;
      sr.endAng += sr.spinRate * dt;
    }
    if (sr.life <= 0) b.slashRibbons.splice(i, 1);
  }
}

function updateBladeTrails(b: BossState, dt: number): void {
  if (!b.bladeTrails) b.bladeTrails = { mother: [], son: [] };
  const decay = dt * 6.8;
  for (const list of [b.bladeTrails.mother, b.bladeTrails.son]) {
    for (let i = list.length - 1; i >= 0; i--) {
      list[i].alpha -= decay;
      if (list[i].alpha <= 0.02) list.splice(i, 1);
    }
  }

  const movingFast =
    Math.abs(b.motherVel ?? 0) > 2.4 ||
    Math.abs(b.sonVel ?? 0) > 2.4 ||
    (b.spinAngle ?? 0) > 0.25 ||
    Math.abs(b.vx) > 260 ||
    Math.abs(b.vy) > 240;

  if (!movingFast || b.move === 'mfRespect' || b.defeated) return;

  const cx = b.x + b.w * 0.5;
  const floorY = b.y + b.h;
  const crouch = b.crouch ?? 0;
  const kneel = b.kneelBlend ?? 0;
  const bounce = b.strideBounce ?? 0;
  const bodyY = floorY - 46 + crouch * 14 + kneel * 18 + bounce;
  const lean = (b.danceLean ?? 0) * 0.72 + (b.bodyTilt ?? 0);
  const spinForeshorten = (b.spinAngle ?? 0) > 0.5 ? 0.78 + 0.22 * Math.cos((b.spinPhase ?? 0) * 1.15) : 1;

  const computeTip = (sx: number, sy: number, ang: number, len: number, isSon: boolean): { x: number; y: number } => {
    const upperLen = isSon ? 11 : 13;
    const foreLen = isSon ? 12 : 14;
    const bend = Math.sin(ang * 0.9) * 0.42 + (isSon ? -0.22 : 0.18);
    const ex = sx + Math.cos(ang - bend * 0.65) * upperLen;
    const ey = sy + Math.sin(ang - bend * 0.65) * upperLen;
    const wAng = ang + bend * 0.25;
    const wx = ex + Math.cos(wAng) * foreLen;
    const wy = ey + Math.sin(wAng) * foreLen;
    const bladeAng = wAng + bend * 0.16;
    const tipLocalX = wx + Math.cos(bladeAng) * len * 0.95;
    const tipLocalY = wy + Math.sin(bladeAng) * len * 0.95 - Math.cos(bladeAng) * 10;
    const lx = tipLocalX * b.facing * spinForeshorten;
    const ly = tipLocalY;
    const cosL = Math.cos(lean);
    const sinL = Math.sin(lean);
    return {
      x: cx + lx * cosL - ly * sinL,
      y: bodyY + lx * sinL + ly * cosL,
    };
  };

  const mTip = computeTip(10, -8, b.motherAngle ?? 0.25, 54, false);
  const sTip = computeTip(-5, -8, b.sonAngle ?? -0.55, 48, true);

  b.bladeTrails.mother.push({ x: mTip.x, y: mTip.y, alpha: 1 });
  b.bladeTrails.son.push({ x: sTip.x, y: sTip.y, alpha: 1 });
  if (b.bladeTrails.mother.length > 12) b.bladeTrails.mother.shift();
  if (b.bladeTrails.son.length > 12) b.bladeTrails.son.shift();
}

function updateCapeAndGhosts(b: BossState, dt: number): void {
  const cx = b.x + b.w * 0.5;
  const shoulderY = b.y + 30 + (b.crouch ?? 0) * 16 + (b.kneelBlend ?? 0) * 20 + (b.strideBounce ?? 0);
  if (!b.capePoints || b.capePoints.length < 10) {
    b.capePoints = Array.from({ length: 10 }, (_, i) => ({
      x: cx - b.facing * i * 7.5,
      y: shoulderY + i * 3.2,
    }));
  }
  const pts = b.capePoints;
  pts[0].x = cx - b.facing * 7;
  pts[0].y = shoulderY;
  const spinning = Math.abs(b.spinAngle ?? 0) > 0.2;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const p = pts[i];
    const ratio = i / (pts.length - 1);
    const swirl = spinning ? Math.sin(b.animTime * 28 + i * 0.72) * (10 + ratio * 18) : 0;
    const flutter =
      Math.sin(b.animTime * 9.5 - i * 0.75) * (2.6 + ratio * 4.5 + Math.abs(b.vx) * 0.015) + swirl;
    const windX = spinning ? Math.cos(b.animTime * 22 + i * 0.6) * 8 * ratio : 0;
    const targetX = prev.x - b.facing * (7.2 + ratio * 2.5) - b.vx * (0.018 + ratio * 0.014) + windX;
    const targetY =
      prev.y +
      5.2 -
      Math.max(-28, Math.min(28, b.vy * (0.016 + ratio * 0.012))) +
      flutter * 0.42;
    const lerp = Math.min(1, dt * (24 - ratio * 6));
    p.x += (targetX - p.x) * lerp;
    p.y += (targetY - p.y) * lerp;
    const dx = p.x - prev.x;
    const dy = p.y - prev.y;
    const d = Math.hypot(dx, dy);
    const maxSeg = 9.8;
    if (d > maxSeg && d > 0.001) {
      p.x = prev.x + (dx / d) * maxSeg;
      p.y = prev.y + (dy / d) * maxSeg;
    }
  }
  if (!b.mistGhosts) b.mistGhosts = [];
  for (let i = b.mistGhosts.length - 1; i >= 0; i--) {
    b.mistGhosts[i].alpha -= dt * 4.2;
    if (b.mistGhosts[i].alpha <= 0) b.mistGhosts.splice(i, 1);
  }
  updateBladeTrails(b, dt);
  updateSlashRibbons(b, dt);
}

function addMistGhost(b: BossState): void {
  if (!b.mistGhosts) b.mistGhosts = [];
  if (b.mistGhosts.length > 10) b.mistGhosts.shift();
  b.mistGhosts.push({
    x: b.x,
    y: b.y,
    facing: b.facing,
    alpha: 0.72,
    spin: b.spinAngle ?? 0,
    motherAngle: b.motherAngle,
    sonAngle: b.sonAngle,
    crouch: b.crouch,
    danceLean: b.danceLean,
    bodyTilt: b.bodyTilt,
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
  if (p.invulnTimer > 0 || p.dashTimer > 0 || p.rollTimer > 0) return false;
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
  const p2 = b.phase === 2;
  const pool: BossMove[] = [];
  if (dist < 245) {
    // Close range: Agarre Peligroso, agile DashSweep, SwordBlossom, Fast/Slow, or UnbreakableCuts pressure
    pool.push('mfGrabLeap', 'mfGrabLeap', 'mfDashSweep', 'mfSwordBlossom', 'mfFastAttack', 'mfSlowAttack');
    if (p2) pool.push('mfUnbreakableCuts');
  } else if (dist < 480) {
    // Mid range: signature dancing pressure + Unbreakable expanding cuts
    pool.push(
      'mfDeathSpin',
      'mfDashSweep',
      'mfSwordBlossom',
      'mfSlowAttack',
      'mfFastAttack',
      'mfUnbreakableCuts',
      'mfUnbreakableCuts'
    );
  } else {
    // Far range: gap-closing Giro Mortal, Embestida, Unbreakable Cuts, or Fast dart
    pool.push('mfDeathSpin', 'mfDeathSpin', 'mfDashSweep', 'mfUnbreakableCuts', 'mfUnbreakableCuts', 'mfFastAttack');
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
  b.grabMissSpin = false;
  b.grabStage = 'none';
  b.grabTimer = 0;
  b.invulnerable = false;
  b.yellowPhase = false;
  b.poseBlend = 0;
  b.spinAngle = 0;
  b.danceLean = 0;
  b.facing = playerCenterX >= cx ? 1 : -1;
  const spd = p2 ? 0.8 : 1.0;

  switch (move) {
    case 'mfDeathSpin':
      // 1) Raises both sabers high in an iconic poised guard pose
      b.moveTimer = 0.46 * spd;
      b.poseBlend = 1;
      setSquash(b, 0.88, 1.14);
      setTargetBlades(b, -2.08, -1.18);
      b.danceLean = -0.2;
      b.vx = 0;
      break;
    case 'mfGrabLeap':
      // 2) Coils flea hind legs deep before explosive spring leap
      b.moveTimer = 0.32 * spd;
      b.crouch = 1.0;
      setSquash(b, 1.24, 0.78);
      setTargetBlades(b, -2.18, 1.85);
      b.danceLean = 0.24;
      b.vx = 0;
      break;
    case 'mfDashSweep':
      // 3) Graceful evasive backward aerial spin away from danger!
      b.moveTimer = 0.31 * spd;
      b.vx = -b.facing * 470;
      b.vy = -270;
      setSquash(b, 0.84, 1.18);
      b.danceLean = -0.28;
      setTargetBlades(b, -1.35, 0.95);
      emitBossArc(b, {
        dx: 6,
        dy: -4,
        radius: 58,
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
      b.moveTimer = 0.32 * spd;
      b.poseBlend = 0.82;
      setSquash(b, 0.9, 1.1);
      setTargetBlades(b, -1.5, 0.88);
      b.danceLean = -0.22;
      b.vx = 0;
      break;
    case 'mfFastAttack':
      // 5) Tight spring lean for a lightning forward spin-cut
      b.moveTimer = 0.15 * spd;
      b.crouch = 0.65;
      setSquash(b, 1.16, 0.85);
      setTargetBlades(b, -1.95, 1.15);
      b.danceLean = 0.2;
      b.vx = 0;
      break;
    case 'mfSlowAttack':
      // 6) Yellow protection raised — poised sweeping guard
      b.moveTimer = 0.4 * spd;
      b.yellowPhase = true;
      b.invulnerable = true;
      b.poseBlend = 0.92;
      setSquash(b, 0.92, 1.09);
      setTargetBlades(b, -2.35, -1.65);
      b.danceLean = -0.16;
      b.vx = 0;
      break;
    case 'mfUnbreakableCuts':
      // 7) Anchors completely still with irrompibilidad — manifests expanding spatial cuts!
      b.moveTimer = 0.52 * spd;
      b.invulnerable = true;
      b.yellowPhase = true;
      b.poseBlend = 1.0;
      b.crouch = 0.38;
      setSquash(b, 1.12, 0.88);
      setTargetBlades(b, -2.18, -0.92);
      b.danceLean = -0.08;
      b.vx = 0;
      b.vy = 0;
      break;
    default:
      b.moveTimer = 0.3;
      break;
  }
}

export function startMistFleaFight(ctx: ControllerContext): void {
  const b = ctx.boss;
  if (!b || b.kind !== 'mistFlea' || b.defeated || b.active) return;
  b.active = true;
  b.move = 'mfStalk';
  b.moveStage = 'active';
  b.moveTimer = 0.32;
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
  b.moveTimer = 1.9;
  b.invulnerable = false;
  b.yellowPhase = false;
  b.grabTimer = 0;
  b.grabStage = 'none';
  b.grabMissSpin = false;
  b.spinAngle = 0;
  b.vx = -b.facing * 220;
  b.vy = -220;
  b.bodyTilt = -b.facing * 0.25;
  b.danceLean = -0.32;
  setSquash(b, 1.24, 0.78);
  setTargetBlades(b, -2.1, 1.9);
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
      if (dist <= mc.radius * 0.85 && p.invulnTimer <= 0 && p.dashTimer <= 0 && p.rollTimer <= 0) {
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
  const spd = p2 ? 1.26 : 1.0;

  b.animTime += dt;
  b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);
  b.deflectFlashTimer = Math.max(0, (b.deflectFlashTimer ?? 0) - dt);
  b.displayHp += (b.hp - b.displayHp) * Math.min(1, dt * 5.2);
  b.crouch = Math.max(0, (b.crouch ?? 0) - dt * 2.8);
  b.poseBlend = Math.max(0, (b.poseBlend ?? 0) - dt * 2.1);
  b.danceLean = (b.danceLean ?? 0) * Math.pow(0.08, dt);
  b.squashX = 1 + ((b.squashX ?? 1) - 1) * Math.pow(0.0018, dt);
  b.squashY = 1 + ((b.squashY ?? 1) - 1) * Math.pow(0.0018, dt);
  b.strideBounce = (b.strideBounce ?? 0) * Math.pow(0.02, dt);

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
    const idleBreath = Math.sin(b.animTime * 2.7);
    setTargetBlades(b, 0.25 + idleBreath * 0.1, -0.55 - idleBreath * 0.08);
    b.headTilt = idleBreath * 0.05;
    b.motherAngle = (b.motherAngle ?? 0.25) + ((b.targetMotherAngle ?? 0.25) - (b.motherAngle ?? 0.25)) * Math.min(1, dt * 8);
    b.sonAngle = (b.sonAngle ?? -0.55) + ((b.targetSonAngle ?? -0.55) - (b.sonAngle ?? -0.55)) * Math.min(1, dt * 8);
    updateCapeAndGhosts(b, dt);
    return;
  }

  // Respect / yield sequence after defeat: weapon earns respect & transfers to pilgrim!
  if (b.move === 'mfRespect') {
    b.invulnerable = true;
    b.yellowPhase = false;
    b.grabStage = 'none';
    b.expandingCuts = [];
    b.spinAngle = 0;
    b.kneelBlend = Math.min(1, (b.kneelBlend ?? 0) + dt * 2.2);
    b.headTilt = (b.kneelBlend ?? 0) * 0.36;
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

  updateExpandingCuts(ctx, b, dt);
  b.moveTimer -= dt;

  // Ambient venom wisps leaking off her perforated sabers
  if (Math.random() < dt * 14) {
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
    // Nimble dancer footwork between choreographed attacks (springy flea cadence & blade weaving!)
    case 'mfStalk': {
      b.facing = pcx >= bcx ? 1 : -1;
      const sway = Math.sin(b.animTime * 6.8);
      const figure8 = Math.cos(b.animTime * 3.4);
      let desiredVx = b.facing * 195 * spd;
      if (dist < 135) {
        desiredVx = -b.facing * 255 * spd;
      } else if (dist > 340) {
        desiredVx = b.facing * 330 * spd;
      } else {
        desiredVx = b.facing * (115 + sway * 135) * spd;
      }
      b.vx += (desiredVx - b.vx) * Math.min(1, dt * 12);
      b.legPhase += dt * (Math.abs(b.vx) * 0.056 + 3.2);
      const speedRatio = Math.min(1, Math.abs(b.vx) / 180);
      b.strideBounce = -Math.abs(Math.sin(b.legPhase)) * 5.2 * speedRatio;
      b.crouch = Math.max(b.crouch ?? 0, (1 - Math.abs(Math.sin(b.legPhase))) * 0.14 * speedRatio);
      setTargetBlades(b, 0.22 + sway * 0.28 + figure8 * 0.14, -0.68 - sway * 0.26 + figure8 * 0.12);
      b.danceLean = (b.vx / 280) * b.facing * 0.22 + sway * 0.05;
      b.headTilt = -0.06 + sway * 0.07;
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
      b.spinAngle = 1;
      b.spinPhase = (b.spinPhase ?? 0) + dt * 26;
      setTargetBlades(b, -1.7 + Math.sin(b.animTime * 18) * 0.35, 0.6 - Math.sin(b.animTime * 18) * 0.35);
      if (b.moveTimer <= 0) {
        b.spinAngle = 0;
        spawnMistCloud(ctx, bcx - 75, b.floorY - 22, 74);
        spawnMistCloud(ctx, bcx + 75, b.floorY - 22, 74);
        b.invulnerable = false;
        enterFleaMove(b, 'mfUnbreakableCuts', pcx, p2);
      }
      break;
    }

    case 'mfStunned': {
      b.yellowPhase = false;
      b.invulnerable = false;
      b.crouch = 0.72;
      b.spinAngle = 0;
      setTargetBlades(b, 1.1, 1.4);
      b.vx *= Math.pow(0.08, dt);
      if (b.moveTimer <= 0) {
        b.bodyTilt = 0;
        b.move = 'mfStalk';
        b.moveStage = 'active';
        b.moveTimer = p2 ? 0.2 : 0.32;
      }
      break;
    }

    // 1) GIRO MORTAL:
    //    Raises both sabers in a poised guard → flashes YELLOW aura & whirls like lightning
    //    performing 4 rapid slashes → stops mid-way if player is far → PAUSES yellow phase
    //    before unleashing a wide Barrido Peligroso leaving a poison mist cloud!
    case 'mfDeathSpin': {
      if (b.moveStage === 'windup') {
        b.poseBlend = 1;
        b.vx = 0;
        b.facing = pcx >= bcx ? 1 : -1;
        setTargetBlades(b, -2.1 + Math.sin(b.animTime * 14) * 0.12, -1.15 - Math.sin(b.animTime * 14) * 0.12);
        b.danceLean = -0.22;
        b.headTilt = -0.18;
        if (b.moveTimer <= 0) {
          b.moveStage = 'active';
          b.comboCount = 0;
          b.yellowPauseDone = false;
          b.yellowPhase = true;
          b.invulnerable = true;
          b.moveTimer = 0.14;
          b.spinPhase = 0;
          setSquash(b, 1.2, 0.82);
          ctx.audio.playSaberSlashSfx(true, true);
          ctx.spawnParticle(bcx, b.y + 44, 0, 0, 62, 0.3, '#f2d36b', 0, 'ring');
        }
      } else if (b.moveStage === 'active') {
        if (!b.yellowPauseDone) {
          b.spinAngle = 1;
          b.spinPhase = (b.spinPhase ?? 0) + dt * 36;
          b.danceLean = 0.34;
          b.headTilt = 0.14;
          const rushSpeed = 700 * spd;
          b.vx = b.facing * rushSpeed;
          b.legPhase += dt * 28;
          if (Math.random() < dt * 28) addMistGhost(b);

          setTargetBlades(b, Math.sin(b.spinPhase) * 2.25, -Math.sin(b.spinPhase) * 2.25);

          const slashRect = { x: bcx - 70, y: b.y + 4, w: 140, h: b.h };
          if (rectsOverlap(slashRect, p)) {
            hitPlayerFromFlea(ctx, b, 1, 320, 0.38);
          }

          if (b.moveTimer <= 0) {
            const step = (b.comboCount ?? 0) + 1;
            b.comboCount = step;
            ctx.audio.playSaberSlashSfx(true, false);
            const flipArc = step % 2 === 0;
            emitBossArc(b, {
              dx: 16,
              dy: flipArc ? 6 : -10,
              radius: 82,
              startAng: flipArc ? 1.15 : -1.75,
              endAng: flipArc ? -1.65 : 1.35,
              color: step % 2 === 0 ? '#7dffba' : '#f4d86c',
              glowColor: '#e8b938',
              duration: 0.34,
              width: 12,
              tilt: flipArc ? 0.38 : -0.36,
              scaleY: 0.68,
              vx: 110,
              spinRate: flipArc ? -1.2 : 1.2,
            });
            ctx.burstParticles(bcx + b.facing * 28, b.y + 44, 9, '#f2d36b', 200, 90, 'spark');

            const tooFarMidway = step >= 2 && dist > 335;
            if (step >= 4 || tooFarMidway) {
              b.yellowPauseDone = true;
              b.yellowPhase = false;
              b.invulnerable = false;
              b.vx = 0;
              b.spinAngle = 0;
              b.crouch = 0.85;
              setSquash(b, 1.22, 0.8);
              b.danceLean = -0.18;
              b.headTilt = -0.14;
              setTargetBlades(b, -2.35, 0.95);
              b.moveTimer = p2 ? 0.76 : 0.92;
              ctx.spawnParticle(bcx, b.y + 46, 0, 0, 66, 0.42, '#f2d36b', 0, 'ring');
              ctx.burstParticles(bcx, b.y + 46, 14, '#f2d36b', 180, 120, 'spark');
            } else {
              b.facing = pcx >= bcx ? 1 : -1;
              b.moveTimer = 0.14 / spd;
            }
          }
        } else {
          b.vx *= Math.pow(0.04, dt);
          b.facing = pcx >= bcx ? 1 : -1;
          b.crouch = 0.82 + Math.sin(b.animTime * 18) * 0.06;
          b.headTilt = -0.12 + Math.sin(b.animTime * 22) * 0.04;
          setTargetBlades(b, -2.35, 0.95);
          if (b.moveTimer <= 0) {
            b.moveStage = 'recover';
            b.moveTimer = p2 ? 0.44 : 0.52;
            b.vx = b.facing * 600 * spd;
            setSquash(b, 1.3, 0.74);
            b.danceLean = 0.38;
            b.headTilt = 0.22;
            whipBlades(b, -2.15, -1.35, 0.85, 1.25, 22);
            addMistGhost(b);
            emitBossArc(b, {
              dx: 32,
              dy: 2,
              radius: 108,
              startAng: -1.85,
              endAng: 1.25,
              color: '#b8ffd6',
              glowColor: '#2bd476',
              duration: 0.48,
              width: 17,
              tilt: -0.18,
              scaleY: 0.76,
              vx: 130,
            });
            emitBossArc(b, {
              dx: 28,
              dy: 8,
              radius: 86,
              startAng: 1.3,
              endAng: -1.4,
              color: '#72ffc0',
              glowColor: '#1f8a4d',
              duration: 0.38,
              width: 10,
              tilt: 0.24,
              scaleY: 0.68,
              vx: 95,
            });
            ctx.audio.playSaberSlashSfx(true, true);
            ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.48);
            const sweepRect = { x: bcx + (b.facing === 1 ? -16 : -140), y: b.y, w: 156, h: b.h + 8 };
            if (rectsOverlap(sweepRect, p)) {
              hitPlayerFromFlea(ctx, b, 1, 420, 0.56);
            }
            spawnMistCloud(ctx, bcx + b.facing * 82, b.floorY - 22, 80);
          }
        }
      } else {
        b.vx *= Math.pow(0.06, dt);
        b.spinAngle = 0;
        b.headTilt = 0;
        setTargetBlades(b, 0.42, -0.52);
        if (b.moveTimer <= 0) {
          b.move = 'mfStalk';
          b.moveStage = 'active';
          b.moveTimer = p2 ? 0.2 : 0.34;
        }
      }
      break;
    }

    // 2) AGARRE PELIGROSO:
    //    Close-range spring crouch → flea-leg leap → descends above pilgrim (interruptible midair!).
    //    If catches player: pins them for neck cut + clavicle stab = 2 masks.
    //    If misses & hits ground: NEVER gets stuck — bursts into a spinning recovery whirl!
    case 'mfGrabLeap': {
      if (b.moveStage === 'windup') {
        b.crouch = 1.0;
        b.vx = 0;
        b.facing = pcx >= bcx ? 1 : -1;
        setTargetBlades(b, -2.18, 1.85);
        b.danceLean = 0.26;
        b.headTilt = 0.22;
        if (b.moveTimer <= 0) {
          b.moveStage = 'active';
          b.moveTimer = 1.38;
          b.comboCount = 1; // indicates leap launched
          b.grabMissSpin = false;
          const airVx = Math.max(-520, Math.min(520, (pcx - bcx) * 2.35));
          b.vx = airVx;
          b.vy = -840;
          setSquash(b, 0.74, 1.32);
          b.bodyTilt = b.facing * 0.26;
          b.headTilt = -0.24;
          setTargetBlades(b, 1.25, 1.55);
          ctx.audio.playFleaGrabSfx();
          ctx.burstParticles(bcx, b.floorY - 6, 14, '#4be38f', 210, 220, 'dust');
          ctx.spawnParticle(bcx, b.floorY - 8, 0, 0, 48, 0.3, '#c9333f', 0, 'ring');
        }
      } else if (b.moveStage === 'active') {
        if (b.grabHitDone) {
          b.grabTimer = (b.grabTimer ?? 0) + dt;
          b.vx = 0;
          b.vy = 0;
          p.vx = 0;
          p.vy = 0;
          b.x = p.x + p.w * 0.5 - b.w * 0.5 - b.facing * 12;
          b.y = p.y - 14;

          if (b.grabStage === 'neckCut') {
            setTargetBlades(b, -1.78, -0.3 + Math.min(1, b.grabTimer / 0.2) * 1.9);
            b.danceLean = 0.2;
            b.headTilt = 0.18;
            if (b.grabTimer >= 0.23) {
              b.grabStage = 'clavicleStab';
              whipBlades(b, -1.8, -0.8, 1.55, 1.22, 20);
              setSquash(b, 1.2, 0.82);
              b.danceLean = 0.4;
              emitBossArc(b, {
                dx: 16,
                dy: 10,
                radius: 66,
                startAng: -1.45,
                endAng: 1.65,
                color: '#ff4d64',
                glowColor: '#4be38f',
                duration: 0.38,
                width: 12,
                tilt: 0.32,
                scaleY: 0.78,
              });
              ctx.audio.playSaberSlashSfx(true, true);
              ctx.burstParticles(p.x + p.w * 0.5, p.y + 16, 18, '#ff4d64', 240, 160, 'spark');
              ctx.burstParticles(p.x + p.w * 0.5, p.y + 16, 10, '#4be38f', 200, 120, 'spark');
              hitPlayerFromFlea(ctx, b, 1, 360, 0.78, true);
            }
          } else {
            setTargetBlades(b, 1.48, 1.2);
            b.danceLean = 0.38;
            if (b.grabTimer >= 0.46) {
              b.moveStage = 'recover';
              b.grabMissSpin = false;
              b.moveTimer = 0.44;
              b.grabHitDone = false;
              b.grabStage = 'none';
              b.bodyTilt = 0;
              b.headTilt = -0.15;
              b.vy = -310;
              b.vx = -b.facing * 290;
              setSquash(b, 0.84, 1.2);
            }
          }
          break;
        }

        // Subtle midair pursuit & predatory posture while descending
        b.vx = Math.max(-520, Math.min(520, b.vx + Math.sign(pcx - bcx) * 230 * dt));
        if (b.vy > -60) {
          setTargetBlades(b, 1.32, 1.62);
          b.danceLean = 0.34;
          b.headTilt = 0.28;
          if (Math.random() < dt * 16) addMistGhost(b);
        }

        // Catch pilgrim while diving downward
        if (
          b.vy > 0 &&
          rectsOverlap({ x: b.x - 10, y: b.y - 4, w: b.w + 20, h: b.h + 14 }, p) &&
          p.invulnTimer <= 0 &&
          p.dashTimer <= 0 &&
          p.rollTimer <= 0
        ) {
          b.grabHitDone = true;
          b.grabStage = 'neckCut';
          b.grabTimer = 0;
          b.x = p.x + p.w * 0.5 - b.w * 0.5 - b.facing * 12;
          b.y = p.y - 14;
          p.vx = 0;
          p.vy = 0;
          p.hp = Math.max(0, p.hp - 1);
          p.hitFlashTimer = 0.16;
          ctx.damageTaken += 1;
          ctx.hitstopTimer = 0.06;
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.48);
          emitBossArc(b, {
            dx: 14,
            dy: 4,
            radius: 60,
            startAng: -0.75,
            endAng: 0.85,
            color: '#ff5268',
            glowColor: '#c9333f',
            duration: 0.34,
            width: 11,
            tilt: -0.25,
            scaleY: 0.8,
          });
          ctx.audio.playSaberSlashSfx(true, false);
          ctx.burstParticles(p.x + p.w * 0.5, p.y + 8, 16, '#c9333f', 220, 140, 'spark');
          break;
        }

        // Missed grab landing check (also catches b.vy === 0 after floor clamp + timer safety fallback!)
        const landedOnFloor = b.y + b.h >= b.floorY - 3 && b.vy >= 0 && b.moveTimer < 1.28;
        if (landedOnFloor || b.moveTimer <= 0) {
          b.y = b.floorY - b.h;
          b.vy = 0;
          b.moveStage = 'recover';
          b.grabMissSpin = true;
          b.moveTimer = p2 ? 0.44 : 0.52;
          b.facing = pcx >= bcx ? 1 : -1;
          b.vx = b.facing * (p2 ? 480 : 410);
          b.spinAngle = 1;
          b.spinPhase = 0;
          b.crouch = 0.48;
          b.bodyTilt = 0;
          b.headTilt = 0.12;
          setSquash(b, 1.3, 0.74);
          addMistGhost(b);
          emitBossArc(b, {
            dx: 12,
            dy: 2,
            radius: 72,
            startAng: -2.2,
            endAng: 1.45,
            color: '#8effc1',
            glowColor: '#2bd476',
            duration: 0.36,
            width: 11,
            tilt: -0.22,
            scaleY: 0.72,
            vx: 75,
          });
          emitBossArc(b, {
            dx: 8,
            dy: 4,
            radius: 56,
            startAng: 1.6,
            endAng: -1.8,
            color: '#ebfff4',
            glowColor: '#3ef08e',
            duration: 0.32,
            width: 8,
            tilt: 0.28,
            scaleY: 0.68,
            vx: 60,
          });
          ctx.audio.playSaberSlashSfx(true, false);
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.34);
          ctx.burstParticles(bcx, b.floorY - 4, 16, '#8db49c', 210, 250, 'dust');
        }
      } else {
        // Recover: if missed grab, perform fluid recovery spin slash before settling!
        if (b.grabMissSpin) {
          const activeSpin = b.moveTimer > (p2 ? 0.18 : 0.24);
          if (activeSpin) {
            b.spinAngle = 1;
            b.spinPhase = (b.spinPhase ?? 0) + dt * 32;
            b.danceLean = 0.24;
            setTargetBlades(b, Math.sin(b.spinPhase) * 2.1, -Math.sin(b.spinPhase) * 2.1);
            if (Math.random() < dt * 20) addMistGhost(b);
            const spinRect = { x: bcx - 62, y: b.y + 8, w: 124, h: b.h - 4 };
            if (rectsOverlap(spinRect, p)) {
              hitPlayerFromFlea(ctx, b, 1, 310, 0.36);
            }
          } else {
            b.spinAngle = 0;
            b.vx *= Math.pow(0.04, dt);
            b.headTilt = 0;
            setTargetBlades(b, 0.28, -0.58);
          }
        } else {
          b.vx *= Math.pow(0.08, dt);
          b.spinAngle = 0;
          b.bodyTilt = 0;
          b.headTilt = 0;
          setTargetBlades(b, 0.25, -0.55);
        }
        if (b.moveTimer <= 0) {
          b.grabMissSpin = false;
          b.spinAngle = 0;
          b.bodyTilt = 0;
          b.headTilt = 0;
          b.move = 'mfStalk';
          b.moveStage = 'active';
          b.moveTimer = p2 ? 0.2 : 0.34;
        }
      }
      break;
    }

    // 3) BARRIDO DE EMBESTIDA PELIGROSO:
    //    Spins backward to evade → lunges forward with a fierce slash → chains Barrido Peligroso with mist cloud!
    case 'mfDashSweep': {
      if (b.moveStage === 'windup') {
        b.spinAngle = 1;
        b.spinPhase = (b.spinPhase ?? 0) - b.facing * dt * 30;
        setTargetBlades(b, -1.2 + Math.sin(b.spinPhase) * 1.4, 0.8 - Math.sin(b.spinPhase) * 1.4);
        b.danceLean = -0.3;
        b.headTilt = -0.16;
        if (Math.random() < dt * 18) addMistGhost(b);
        if (b.moveTimer <= 0) {
          b.moveStage = 'active';
          b.comboCount = 0;
          b.facing = pcx >= bcx ? 1 : -1;
          b.vx = b.facing * 760 * spd;
          b.spinAngle = 0;
          setSquash(b, 1.26, 0.78);
          b.danceLean = 0.38;
          b.headTilt = 0.22;
          whipBlades(b, -1.85, -1.35, 0.24, -1.9, 20);
          b.moveTimer = 0.28 / spd;
          addMistGhost(b);
          emitBossArc(b, {
            dx: 24,
            dy: -2,
            radius: 86,
            startAng: -1.35,
            endAng: 1.05,
            color: '#9fffca',
            glowColor: '#3ef08e',
            duration: 0.36,
            width: 12,
            tilt: -0.28,
            scaleY: 0.76,
            vx: 115,
          });
          ctx.audio.playSaberSlashSfx(true, false);
        }
      } else if (b.moveStage === 'active') {
        if (Math.random() < dt * 26) addMistGhost(b);
        const reach = { x: bcx + (b.facing === 1 ? -14 : -118), y: b.y + 4, w: 132, h: b.h + 2 };
        if (rectsOverlap(reach, p)) {
          hitPlayerFromFlea(ctx, b, 1, 360, 0.44);
        }
        if (b.moveTimer <= 0) {
          if ((b.comboCount ?? 0) === 0) {
            b.comboCount = 1;
            b.facing = pcx >= bcx ? 1 : -1;
            b.vx = b.facing * 560 * spd;
            setSquash(b, 1.28, 0.76);
            b.danceLean = 0.42;
            b.headTilt = 0.16;
            whipBlades(b, -1.7, 1.5, 0.96, 0.42, 22);
            b.moveTimer = 0.3 / spd;
            addMistGhost(b);
            emitBossArc(b, {
              dx: 28,
              dy: 4,
              radius: 102,
              startAng: -1.75,
              endAng: 1.25,
              color: '#c4ffe0',
              glowColor: '#2bd476',
              duration: 0.46,
              width: 15,
              tilt: 0.16,
              scaleY: 0.82,
              vx: 125,
            });
            ctx.audio.playSaberSlashSfx(true, true);
            ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.44);
            spawnMistCloud(ctx, bcx + b.facing * 78, b.floorY - 22, 78);
          } else {
            b.moveStage = 'recover';
            b.moveTimer = p2 ? 0.36 : 0.44;
          }
        }
      } else {
        b.vx *= Math.pow(0.06, dt);
        b.headTilt = 0;
        setTargetBlades(b, 0.35, -0.6);
        if (b.moveTimer <= 0) {
          b.move = 'mfStalk';
          b.moveStage = 'active';
          b.moveTimer = p2 ? 0.18 : 0.32;
        }
      }
      break;
    }

    // 4) FLORECIMIENTO DE LA ESPADA:
    //    Graceful delayed 5-slash combo → poised pause → heavy double X-cleave (NO mist!)
    case 'mfSwordBlossom': {
      if (b.moveStage === 'windup') {
        b.poseBlend = 0.88;
        b.facing = pcx >= bcx ? 1 : -1;
        b.vx = 0;
        setTargetBlades(b, -1.5, 0.88);
        b.danceLean = -0.22;
        b.headTilt = -0.14;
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
            b.vx = b.facing * (320 + step * 28) * spd;
            setSquash(b, 1.18, 0.84);
            b.danceLean = step % 2 === 0 ? 0.32 : -0.18;
            b.headTilt = step % 2 === 0 ? 0.15 : -0.1;
            b.spinAngle = step === 2 || step === 4 ? 1 : 0;
            b.spinPhase = (b.spinPhase ?? 0) + 2.1;
            const angles: [number, number][] = [
              [0.78, -1.85],
              [-1.78, 0.82],
              [-0.45, -1.32],
              [1.18, -0.92],
              [-1.95, 0.68],
            ];
            const [mAng, sAng] = angles[step] ?? [0.4, -0.8];
            snapBlades(b, mAng, sAng);
            addMistGhost(b);
            const tilts = [-0.42, 0.44, -0.14, 0.32, -0.48];
            emitBossArc(b, {
              dx: 24,
              dy: step % 2 === 0 ? -6 : 6,
              radius: 80 + step * 3.5,
              startAng: step % 2 === 0 ? -1.55 : 1.45,
              endAng: step % 2 === 0 ? 1.05 : -1.25,
              color: step % 2 === 0 ? '#a9ffd0' : '#f2fff8',
              glowColor: '#3ef08e',
              duration: 0.34,
              width: 11,
              tilt: tilts[step] ?? 0,
              scaleY: 0.74,
              vx: 95,
            });
            ctx.audio.playSaberSlashSfx(false, false);
            const r = { x: bcx + (b.facing === 1 ? -14 : -112), y: b.y + 4, w: 126, h: b.h + 2 };
            if (rectsOverlap(r, p)) {
              hitPlayerFromFlea(ctx, b, 1, 300, 0.36);
            }
            if (nextStep === 5) {
              b.moveTimer = p2 ? 0.34 : 0.42;
            } else {
              b.moveTimer = (step % 2 === 0 ? 0.22 : 0.18) / spd;
            }
          } else if (step === 5) {
            b.spinAngle = 0;
            setTargetBlades(b, -2.28, 1.95);
            b.danceLean = -0.26;
            b.headTilt = -0.18;
          }
        } else {
          b.vx = b.facing * 540 * spd;
          b.spinAngle = 0;
          setSquash(b, 1.3, 0.74);
          b.danceLean = 0.4;
          b.headTilt = 0.22;
          whipBlades(b, -2.15, 1.85, 0.92, 0.35, 22);
          addMistGhost(b);
          emitBossArc(b, {
            dx: 30,
            dy: -4,
            radius: 104,
            startAng: -1.85,
            endAng: 1.25,
            color: '#f2fff8',
            glowColor: '#72ffc0',
            duration: 0.46,
            width: 15,
            tilt: -0.46,
            scaleY: 0.78,
            vx: 115,
          });
          emitBossArc(b, {
            dx: 28,
            dy: 6,
            radius: 94,
            startAng: 1.55,
            endAng: -1.45,
            color: '#9fffd0',
            glowColor: '#3ef08e',
            duration: 0.42,
            width: 12,
            tilt: 0.46,
            scaleY: 0.78,
            vx: 105,
          });
          ctx.audio.playSaberSlashSfx(true, false);
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.5);
          ctx.burstParticles(bcx + b.facing * 58, b.y + 44, 16, '#e6f5ed', 235, 130, 'spark');
          const r = { x: bcx + (b.facing === 1 ? -16 : -130), y: b.y, w: 146, h: b.h + 8 };
          if (rectsOverlap(r, p)) {
            hitPlayerFromFlea(ctx, b, 1, 410, 0.54);
          }
          b.moveStage = 'recover';
          b.moveTimer = p2 ? 0.42 : 0.5;
        }
      } else {
        b.vx *= Math.pow(0.06, dt);
        b.spinAngle = 0;
        b.headTilt = 0;
        setTargetBlades(b, 0.3, -0.6);
        if (b.moveTimer <= 0) {
          b.move = 'mfStalk';
          b.moveStage = 'active';
          b.moveTimer = p2 ? 0.2 : 0.34;
        }
      }
      break;
    }

    // 5) ATAQUE RÁPIDO: quickly spins forward executing 1 or 2 crisp slashes (up to 3 in Phase 2)
    case 'mfFastAttack': {
      if (b.moveStage === 'windup') {
        b.facing = pcx >= bcx ? 1 : -1;
        b.crouch = 0.65;
        b.headTilt = 0.14;
        setTargetBlades(b, -1.95, 1.15);
        if (b.moveTimer <= 0) {
          b.moveStage = 'active';
          b.comboCount = p2 ? (Math.random() < 0.5 ? 3 : 2) : Math.random() < 0.72 ? 2 : 1;
          b.vx = b.facing * 640 * spd;
          b.spinAngle = 1;
          b.spinPhase = 0;
          setSquash(b, 1.26, 0.78);
          b.danceLean = 0.36;
          b.headTilt = 0.2;
          whipBlades(b, -1.8, 1.1, 0.55, -0.95, 22);
          b.moveTimer = 0.18 / spd;
          addMistGhost(b);
          emitBossArc(b, {
            dx: 24,
            dy: -4,
            radius: 80,
            startAng: -1.45,
            endAng: 1.1,
            color: '#a8ffd0',
            glowColor: '#3ef08e',
            duration: 0.3,
            width: 11,
            tilt: -0.32,
            scaleY: 0.74,
            vx: 120,
          });
          ctx.audio.playSaberSlashSfx(true, false);
        }
      } else if (b.moveStage === 'active') {
        b.spinPhase = (b.spinPhase ?? 0) + dt * 28;
        const r = { x: bcx + (b.facing === 1 ? -14 : -102), y: b.y + 6, w: 116, h: b.h - 2 };
        if (rectsOverlap(r, p)) {
          hitPlayerFromFlea(ctx, b, 1, 320, 0.36);
        }
        if (b.moveTimer <= 0) {
          b.comboCount = (b.comboCount ?? 1) - 1;
          if ((b.comboCount ?? 0) > 0) {
            b.facing = pcx >= bcx ? 1 : -1;
            b.vx = b.facing * 590 * spd;
            setSquash(b, 1.24, 0.8);
            const flip = (b.comboCount ?? 0) % 2 === 1;
            snapBlades(b, flip ? -0.65 : 0.72, flip ? 0.84 : -0.88);
            b.moveTimer = 0.17 / spd;
            addMistGhost(b);
            emitBossArc(b, {
              dx: 24,
              dy: flip ? 4 : -4,
              radius: 82,
              startAng: flip ? 1.25 : -1.35,
              endAng: flip ? -1.35 : 1.25,
              color: '#e8fff2',
              glowColor: '#3ef08e',
              duration: 0.3,
              width: 11,
              tilt: flip ? 0.36 : -0.34,
              scaleY: 0.74,
              vx: 110,
            });
            ctx.audio.playSaberSlashSfx(true, false);
          } else {
            b.moveStage = 'recover';
            b.moveTimer = p2 ? 0.26 : 0.32;
            b.spinAngle = 0;
          }
        }
      } else {
        b.vx *= Math.pow(0.06, dt);
        b.spinAngle = 0;
        b.headTilt = 0;
        setTargetBlades(b, 0.25, -0.55);
        if (b.moveTimer <= 0) {
          b.move = 'mfStalk';
          b.moveStage = 'active';
          b.moveTimer = p2 ? 0.16 : 0.28;
        }
      }
      break;
    }

    // 6) ATAQUE LENTO:
    //    YELLOW PROTECTION active! 2 deliberate wide slashes with spinning sword flourish in between.
    case 'mfSlowAttack': {
      b.yellowPhase = true;
      b.invulnerable = true;
      if (b.moveStage === 'windup') {
        b.poseBlend = 0.92;
        b.facing = pcx >= bcx ? 1 : -1;
        b.vx = 0;
        setTargetBlades(b, -2.35, -1.65);
        b.danceLean = -0.2;
        b.headTilt = -0.15;
        if (b.moveTimer <= 0) {
          b.moveStage = 'active';
          b.comboCount = 0;
          b.flourishPending = Math.random() < (p2 ? 0.9 : 0.78);
          b.moveTimer = 0.04;
        }
      } else if (b.moveStage === 'active') {
        b.vx *= Math.pow(0.08, dt);
        if ((b.comboCount ?? 0) === 1 && !b.flourishPending && b.spinAngle) {
          b.spinPhase = (b.spinPhase ?? 0) + dt * 34;
          setTargetBlades(b, Math.sin(b.spinPhase) * 2.4, -Math.sin(b.spinPhase) * 2.4);
        }
        if (b.moveTimer <= 0) {
          const step = b.comboCount ?? 0;
          b.facing = pcx >= bcx ? 1 : -1;
          if (step === 0) {
            b.comboCount = 1;
            b.vx = b.facing * 390 * spd;
            setSquash(b, 1.22, 0.82);
            b.danceLean = 0.32;
            b.headTilt = 0.16;
            whipBlades(b, -2.2, -1.5, 0.82, -0.52, 18);
            emitBossArc(b, {
              dx: 26,
              dy: -4,
              radius: 94,
              startAng: -1.75,
              endAng: 1.25,
              color: '#f4d86c',
              glowColor: '#4be38f',
              duration: 0.42,
              width: 14,
              tilt: -0.26,
              scaleY: 0.8,
              vx: 85,
            });
            ctx.audio.playSaberSlashSfx(false, false);
            const r = { x: bcx + (b.facing === 1 ? -14 : -116), y: b.y + 2, w: 130, h: b.h + 4 };
            if (rectsOverlap(r, p)) hitPlayerFromFlea(ctx, b, 1, 340, 0.44);
            b.moveTimer = b.flourishPending ? 0.28 / spd : 0.38 / spd;
          } else if (step === 1 && b.flourishPending) {
            b.flourishPending = false;
            b.spinAngle = 1;
            b.spinPhase = 0;
            b.vx = b.facing * 300 * spd;
            b.danceLean = 0.16;
            b.headTilt = -0.08;
            addMistGhost(b);
            emitBossArc(b, {
              dx: 4,
              dy: 0,
              radius: 82,
              startAng: 0,
              endAng: Math.PI * 1.85,
              color: '#f7e182',
              glowColor: '#3ef08e',
              duration: 0.44,
              width: 11,
              tilt: 0.18,
              scaleY: 0.56,
              spinRate: 4.5,
            });
            emitBossArc(b, {
              dx: 4,
              dy: 0,
              radius: 64,
              startAng: Math.PI,
              endAng: Math.PI * 2.85,
              color: '#9fffca',
              glowColor: '#f2d36b',
              duration: 0.4,
              width: 8,
              tilt: -0.22,
              scaleY: 0.56,
              spinRate: -4.2,
            });
            ctx.audio.playSaberSlashSfx(true, false);
            ctx.burstParticles(bcx + b.facing * 24, b.y + 42, 12, '#f2d36b', 200, 95, 'spark');
            const r = { x: bcx - 68, y: b.y + 6, w: 136, h: b.h };
            if (rectsOverlap(r, p)) hitPlayerFromFlea(ctx, b, 1, 310, 0.4);
            b.moveTimer = 0.36 / spd;
          } else {
            b.vx = b.facing * 430 * spd;
            b.spinAngle = 0;
            setSquash(b, 1.26, 0.78);
            b.danceLean = 0.38;
            b.headTilt = 0.2;
            whipBlades(b, 1.35, -1.65, -0.35, 0.92, 20);
            emitBossArc(b, {
              dx: 28,
              dy: 2,
              radius: 100,
              startAng: 1.65,
              endAng: -1.45,
              color: '#f4d86c',
              glowColor: '#3ef08e',
              duration: 0.46,
              width: 15,
              tilt: 0.24,
              scaleY: 0.82,
              vx: 95,
            });
            ctx.audio.playSaberSlashSfx(false, false);
            const r = { x: bcx + (b.facing === 1 ? -16 : -124), y: b.y, w: 140, h: b.h + 6 };
            if (rectsOverlap(r, p)) hitPlayerFromFlea(ctx, b, 1, 380, 0.5);
            b.moveStage = 'recover';
            b.moveTimer = p2 ? 0.4 : 0.48;
          }
        }
      } else {
        b.yellowPhase = false;
        b.invulnerable = false;
        b.vx *= Math.pow(0.06, dt);
        b.spinAngle = 0;
        b.headTilt = 0;
        setTargetBlades(b, 0.28, -0.58);
        if (b.moveTimer <= 0) {
          b.move = 'mfStalk';
          b.moveStage = 'active';
          b.moveTimer = p2 ? 0.2 : 0.34;
        }
      }
      break;
    }

    // 7) CORTES IRROMPIBLES (NEW!):
    //    Stands completely motionless with Irrompibilidad (invulnerable) → manifests spatial blade cuts
    //    that expand rapidly across the arena — player must time Dash right as each cut approaches!
    case 'mfUnbreakableCuts': {
      if (b.moveStage === 'windup') {
        b.invulnerable = true;
        b.yellowPhase = true;
        b.poseBlend = 1.0;
        b.vx = 0;
        b.facing = pcx >= bcx ? 1 : -1;
        b.crouch = 0.34 + Math.sin(b.animTime * 12) * 0.04;
        setTargetBlades(b, -2.18, -0.92);
        b.danceLean = -0.06;
        if (b.moveTimer <= 0) {
          b.moveStage = 'active';
          b.comboCount = 0;
          b.moveTimer = 0.02;
        }
      } else if (b.moveStage === 'active') {
        b.invulnerable = true;
        b.yellowPhase = true;
        b.vx = 0;
        b.poseBlend = 0.9;
        b.crouch = 0.3 + Math.sin(b.animTime * 15) * 0.05;
        b.danceLean = Math.sin(b.animTime * 9) * 0.05;
        setTargetBlades(b, -2.12 + Math.sin(b.animTime * 11) * 0.14, -0.95 - Math.sin(b.animTime * 11) * 0.14);

        const maxWaves = p2 ? 3 : 2;
        if (b.moveTimer <= 0) {
          const fired = b.comboCount ?? 0;
          if (fired < maxWaves) {
            b.comboCount = fired + 1;
            setSquash(b, 0.9, 1.12);
            spawnExpandingCutWave(ctx, b, p2);
            // Spaced > dashCooldown (0.48s) so player can always dash cleanly through every wave!
            b.moveTimer = fired + 1 < maxWaves ? (p2 ? 0.72 : 0.82) : 0.56;
          } else {
            b.moveStage = 'recover';
            b.moveTimer = p2 ? 0.34 : 0.42;
            setSquash(b, 1.14, 0.88);
          }
        }
      } else {
        b.invulnerable = false;
        b.yellowPhase = false;
        b.vx *= Math.pow(0.08, dt);
        setTargetBlades(b, 0.48, -0.78);
        if (b.moveTimer <= 0) {
          b.move = 'mfStalk';
          b.moveStage = 'active';
          b.moveTimer = p2 ? 0.2 : 0.34;
        }
      }
      break;
    }

    default:
      b.move = 'mfStalk';
      b.moveTimer = 0.3;
      break;
  }

  // Smooth blade & pose spring-damper solver for whip-like martial overshoot & follow-through
  const tMother = b.targetMotherAngle ?? b.motherAngle ?? 0.25;
  const tSon = b.targetSonAngle ?? b.sonAngle ?? -0.55;
  const stiffness = b.spinAngle ? 520 : 350;
  const damping = b.spinAngle ? 24 : 20;
  const subDt = Math.min(0.02, dt);
  const steps = dt > 0.02 ? 2 : 1;
  let mAng = b.motherAngle ?? tMother;
  let sAng = b.sonAngle ?? tSon;
  let mVel = b.motherVel ?? 0;
  let sVel = b.sonVel ?? 0;
  for (let s = 0; s < steps; s++) {
    const h = dt / steps;
    mVel += ((tMother - mAng) * stiffness - mVel * damping) * Math.min(0.03, h);
    sVel += ((tSon - sAng) * stiffness - sVel * damping) * Math.min(0.03, h);
    mAng += mVel * h;
    sAng += sVel * h;
  }
  b.motherAngle = mAng;
  b.sonAngle = sAng;
  b.motherVel = mVel;
  b.sonVel = sVel;
  void subDt;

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
