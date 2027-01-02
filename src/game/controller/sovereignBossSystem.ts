import { applyDamageToPlayer, damageBoss, rectsOverlap, SOVEREIGN_BODY } from '../physics';
import type { BossState, Rect } from '../types';
import type { ControllerContext } from './types';
import { SOVEREIGN_AUDIENCE_FLAG, SOVEREIGN_CUES, buildSovereignAudience, getSovereignCharges } from '../world/sovereignLore';
import {
  NAIL_R,
  SOVEREIGN_SLAP_LOW_TOP,
  SOVEREIGN_SLAP_REACH,
  SOVEREIGN_SLAP_TOP,
  SOVEREIGN_SPHERE_R,
  SPHERE_IDLE_Y,
  SPHERE_LEAN_X,
  SPHERE_LEAN_Y,
  getSovereignBodyRect,
  getSovereignSlapRect,
  getSovereignSphere,
} from '../sovereignGeom';

export { getSovereignBodyRect, getSovereignSlapRect, getSovereignSphere, SOVEREIGN_SPHERE_R };

/**
 * El Oidor de la Cuna — the final boss of Act 2. A stick insect standing tall on two legs in
 * shingled silver, who crossed the Mar de Sal to hold the trial for the death of his god's lullaby.
 * The accused is the pilgrim, and every charge is read from the save. The fight is the sentence,
 * and every verse of it begins on a downbeat of the court's score (16 eighths per bar).
 *
 * The armour: the shingles shed a blade (a quarter bites) until the grooves between them open —
 * with his own slam, or when the crystal sphere is broken by blows during the screech.
 */
const NAIL_GRAVITY = 1500;
const WAVE_SPEED = 440;
export const SOVEREIGN_WAVE_HEIGHT = 62;
export const SOVEREIGN_TENTACLE_HEIGHT = 150;
const TENTACLE_HALF_WIDTH = 34;
const SPHERE_HITS_TO_BREAK = 3;
export const STAGGER_SECONDS = 2.4;
export const GROOVE_SECONDS = 1.9;
const MIRROR_SINK = 0.55;
const MIRROR_WAIT = 0.6;
const MIRROR_RISE = 0.4;
export const AUDIENCE_TRIGGER_X = 640;

export interface SovereignHit {
  hit: boolean;
  deflected: boolean;
  phaseChanged: boolean;
  defeatedNow: boolean;
  damageApplied: number;
}

const NO_HIT: SovereignHit = { hit: false, deflected: false, phaseChanged: false, defeatedNow: false, damageApplied: 0 };

/** Seconds per eighth note of the court's score when the music clock cannot be read. */
export function getSovereignStepDuration(phase: 1 | 2): number {
  return phase === 1 ? 60 / 96 / 2 : 60 / 108 / 2;
}

/** The verses of the trial, in turn. The second half of the life adds the mirror and the salt. */
export function getSovereignVerseSequence(phase: 1 | 2): BossState['move'][] {
  return phase === 1
    ? ['svScreech', 'svCharge', 'svScreech', 'svCharge']
    : ['svScreech', 'svMirrorWalk', 'svCharge', 'svScreech', 'svTentacles', 'svMirrorWalk'];
}

function circleRect(cx: number, cy: number, r: number, rect: Rect): boolean {
  const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  return (cx - nx) * (cx - nx) + (cy - ny) * (cy - ny) <= r * r;
}

/** Shingles knocked loose: one more per quarter of his life */
export function platesFor(b: BossState): number {
  const lost = 1 - Math.max(0, b.hp) / Math.max(1, b.maxHp);
  return Math.min(4, Math.floor(lost * 4 + 1e-6));
}

function chargeInput(ctx: ControllerContext): Parameters<typeof getSovereignCharges>[0] {
  return {
    towerBossDefeated: ctx.towerBossDefeated,
    domeWatcherKilled: ctx.domeWatcherKilled,
    hasHarkenbell: ctx.hasHarkenbell,
    starmakerChoice: ctx.starmakerChoice,
  };
}

/** A short hint over the arena, in the world's voice; each one is said once per encounter */
function cue(b: BossState, key: keyof typeof SOVEREIGN_CUES, steps = 7): void {
  b.sovereignCued ??= {};
  if (b.sovereignCued[key]) return;
  b.sovereignCued[key] = true;
  b.sovereignBanner = { text: SOVEREIGN_CUES[key], timer: steps * getSovereignStepDuration(b.phase) };
}

function clearHazards(b: BossState): void {
  b.sovereignNails = [];
  b.sovereignMarks = [];
  b.sovereignWaves = [];
  b.sovereignTentacles = [];
  b.sovereignMirror = null;
  b.sovereignAura = 0;
  b.vx = 0;
}

function ensureArrays(b: BossState): void {
  b.sovereignNails ??= [];
  b.sovereignMarks ??= [];
  b.sovereignWaves ??= [];
  b.sovereignTentacles ??= [];
}

/** The hearing's first panel, built from what the pilgrim truly did */
export function getSovereignApproachPanel(ctx: ControllerContext): ReturnType<typeof buildSovereignAudience>['approach'] {
  return buildSovereignAudience(chargeInput(ctx)).approach;
}

/** The hearing's second panel: the sentence */
export function getSovereignSentencePanel(ctx: ControllerContext): ReturnType<typeof buildSovereignAudience>['sentence'] {
  return buildSovereignAudience(chargeInput(ctx)).sentence;
}

/**
 * The pilgrim walked deep into the mirrors: the hearing begins. Once the charges have been read
 * in this journey, they are not read again: the pilgrim who fell and came back is simply sentenced.
 */
export function startSovereignAudience(ctx: ControllerContext): boolean {
  const b = ctx.boss;
  if (!b || b.kind !== 'sovereign' || b.defeated || b.active || b.move !== 'svAudience') return false;
  if (ctx.talkedNpcs.has(SOVEREIGN_AUDIENCE_FLAG)) {
    startSovereignFight(ctx);
    return true;
  }
  ctx.talkedNpcs.add(SOVEREIGN_AUDIENCE_FLAG);
  ctx.clearInputs();
  ctx.player.vx = 0;
  ctx.player.vy = 0;
  ctx.audio.setDialogueDuck(true);
  ctx.activeLore = getSovereignApproachPanel(ctx);
  ctx.persistSave();
  ctx.emitHud();
  return true;
}

/** Begins the fight once the hearing has been heard. */
export function startSovereignFight(ctx: ControllerContext): void {
  const b = ctx.boss;
  if (!b || b.kind !== 'sovereign' || b.defeated || b.active) return;
  b.active = true;
  b.move = 'svIdle';
  b.moveStage = 'windup';
  b.moveTimer = 0;
  b.sovereignCharges = getSovereignCharges(chargeInput(ctx));
  b.sovereignVerse = 0;
  b.sovereignCued = {};
  b.sovereignStepPos = undefined;
  b.sovereignBarCount = 0;
  b.sovereignBeatTimer = 0;
  b.sovereignScreechFast = false;
  b.sovereignScreechCharge = 0;
  b.sovereignSphereHits = 0;
  b.sovereignStaggerTimer = 0;
  b.sovereignStaggerCount = 0;
  b.sovereignGroovesOpen = 0;
  b.sovereignPlates = platesFor(b);
  // Each Echo the pilgrim carries is a counter-chant: the grooves stay open a little longer,
  // and with two or more the sphere gives in one blow sooner
  b.sovereignEchoBonus = (ctx.echoVoice ? 1 : 0) + (ctx.echoStep ? 1 : 0) + (ctx.echoSilence ? 1 : 0);
  clearHazards(b);
  b.invulnerable = false;
  ensureArrays(b);
  ctx.audio.setBossPhase(1);
  ctx.audio.setMood('sovereignBoss');
  ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.4);
  ctx.persistSave();
  ctx.emitHud();
}

function sphereThreshold(b: BossState): number {
  return Math.max(2, SPHERE_HITS_TO_BREAK - ((b.sovereignEchoBonus ?? 0) >= 2 ? 1 : 0));
}

function staggerSovereign(ctx: ControllerContext, b: BossState): void {
  const sp = getSovereignSphere(b);
  ensureArrays(b);
  b.sovereignStaggerTimer = STAGGER_SECONDS;
  b.sovereignStaggerCount = (b.sovereignStaggerCount ?? 0) + 1;
  b.sovereignScreechFast = true;
  b.sovereignSphereHits = 0;
  b.sovereignScreechCharge = 0;
  // The nails he was hanging fall on him, as light and nothing more
  for (const n of b.sovereignNails!) ctx.burstParticles(n.x, n.y, 4, '#f4f8ff', 120, 60, 'spark');
  b.sovereignNails = [];
  b.sovereignMarks = [];
  b.move = 'svStagger';
  b.moveStage = 'active';
  b.moveTimer = STAGGER_SECONDS;
  b.vx = 0;
  cue(b, 'stagger');
  ctx.burstParticles(sp.x, sp.y, 22, '#dff1ff', 260, 90, 'crack');
  ctx.spawnParticle(sp.x, sp.y, 0, 0, 70, 0.4, '#e8f4ff', 0, 'ring');
  ctx.audio.playFrostCrackSfx();
  ctx.audio.playHammerClang(0.8);
  ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.5);
  ctx.hitstopTimer = Math.max(ctx.hitstopTimer, 0.06);
}

/**
 * Damage to the Oidor. The shingles shed a blade: a quarter of it bites while they are whole.
 * The grooves between them open with his own slam, or when the sphere is broken; then every blow
 * lands in full (and harder still while he staggers). A blow on the sphere counts toward breaking
 * it; the stolen bell counts double. Never damage while the aura or the mirror holds him.
 */
export function damageSovereign(
  ctx: ControllerContext,
  b: BossState,
  baseDamage: number,
  options: { isBell?: boolean; onSphere?: boolean; poisoned?: boolean } = {}
): SovereignHit {
  if (b.defeated || !b.active || b.move === 'svKneel' || b.move === 'svSentence' || b.move === 'svAudience') {
    return NO_HIT;
  }
  if (b.invulnerable) {
    b.deflectFlashTimer = 0.28;
    ctx.audio.playArmorDeflect(1.08);
    ctx.burstParticles(b.x + b.w * 0.5, b.y + b.h * 0.42, 8, '#f2c272', 180, 120, 'spark');
    return { ...NO_HIT, deflected: true };
  }

  if (options.onSphere && b.move === 'svScreech') {
    b.sovereignSphereHits = (b.sovereignSphereHits ?? 0) + (options.isBell ? 2 : 1);
    const sp = getSovereignSphere(b);
    ctx.burstParticles(sp.x, sp.y, 10, '#dff1ff', 170, 40, 'spark');
    ctx.audio.playSilverChordSfx(1.42);
    if (b.sovereignSphereHits >= sphereThreshold(b)) staggerSovereign(ctx, b);
  }

  let mult: number;
  if ((b.sovereignStaggerTimer ?? 0) > 0) mult = 1.3;
  else if ((b.sovereignGroovesOpen ?? 0) > 0) mult = 1.0;
  else mult = 0.4;
  // The Harkenbell is the voice the armour once carried: it bites a little deeper
  if (options.isBell) mult *= 1.1;
  const dmg = Math.max(4, Math.round(baseDamage * mult));

  if (options.poisoned) {
    b.poisonTimer = Math.max(b.poisonTimer ?? 0, 2.2);
    b.poisonTickTimer = 0.35;
  }
  const prevPlates = b.sovereignPlates ?? 0;
  const cx = b.x + b.w * 0.5;
  const { phaseChanged, defeatedNow } = damageBoss(b, dmg);

  if (phaseChanged) {
    // The sentence: he straightens to his full height, and the second half is read faster
    b.move = 'svSentence';
    b.moveStage = 'active';
    b.koTimer = 1.9;
    clearHazards(b);
    b.invulnerable = true;
    b.sovereignScreechFast = false;
    b.sovereignGroovesOpen = 0;
    b.sovereignStaggerTimer = 0;
    ctx.audio.setBossPhase(2);
    ctx.audio.playFrostCrackSfx();
    ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.7);
  } else if (defeatedNow) {
    // ÉL answers the stolen bell: the sentence falls, and the Oidor with it
    b.koTimer = 3.2;
    clearHazards(b);
    b.invulnerable = true;
    b.sovereignGroovesOpen = 0;
    b.sovereignStaggerTimer = 0;
    ctx.audio.playFrostCrackSfx();
    ctx.audio.playSacredBell(0.82, 0.9);
    ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.9);
  } else {
    const plates = platesFor(b);
    if (plates > prevPlates) {
      b.sovereignPlates = plates;
      // A shingle comes off: the grooves show for a breath
      b.sovereignGroovesOpen = Math.max(b.sovereignGroovesOpen ?? 0, 0.9);
      ctx.burstParticles(cx, b.y + 90 + plates * 34, 16, '#dce6f3', 240, 160, 'crack');
      ctx.audio.playHammerClang(0.75);
    }
  }

  return { hit: true, deflected: false, phaseChanged, defeatedNow, damageApplied: dmg };
}

/** Threads of light behind him, each holding a luminous nail at its end */
function hangNails(ctx: ControllerContext, b: BossState): void {
  const count = b.phase === 1 ? 6 : 9;
  const cx = b.x + b.w * 0.5;
  const crestX = cx - b.facing * 22;
  const crestY = b.floorY - 272;
  const back = -b.facing;
  const nails: NonNullable<BossState['sovereignNails']> = [];
  for (let i = 0; i < count; i++) {
    const a = ((-60 + (120 * i) / Math.max(1, count - 1)) * Math.PI) / 180;
    const r = 86 + (i % 2) * 38;
    nails.push({
      id: `sv_nail_${b.sovereignVerse ?? 0}_${i}`,
      x: crestX + back * Math.cos(a) * r,
      y: crestY + Math.sin(a) * r * 0.55 - 40,
      vx: 0,
      vy: 0,
      state: 'thread',
      life: 0,
      angle: Math.PI / 2,
      targetX: 0,
      hit: false,
      delay: 0,
    });
  }
  b.sovereignNails = nails;
  b.sovereignMarks = [];
  ctx.audio.playSovereignScreech(b.phase === 2, 0.55);
}

/** The rain: every nail is thrown to come down on a seed-mark around where the pilgrim stands */
function throwNails(ctx: ControllerContext, b: BossState): void {
  const p = ctx.player;
  const nails = b.sovereignNails ?? [];
  const n = nails.length;
  const lead = Math.max(-160, Math.min(160, p.vx * 0.32));
  const pcx = p.x + p.w * 0.5;
  const marks: NonNullable<BossState['sovereignMarks']> = [];
  for (let i = 0; i < n; i++) {
    const nail = nails[i];
    const spread = (i - (n - 1) * 0.5) * 52;
    const targetX = Math.max(b.arenaMinX + 40, Math.min(b.arenaMaxX - 40, pcx + lead + spread));
    const flight = 0.82 + (i % 3) * 0.07;
    const delay = i * 0.07;
    nail.state = 'rain';
    nail.targetX = targetX;
    nail.delay = delay;
    nail.vx = (targetX - nail.x) / flight;
    nail.vy = (b.floorY - 5 - nail.y - 0.5 * NAIL_GRAVITY * flight * flight) / flight;
    nail.life = flight + delay + 0.2;
    marks.push({ x: targetX, timer: flight + delay, max: flight + delay });
  }
  b.sovereignMarks = marks;
  ctx.audio.playSovereignScreech(b.phase === 2, 1);
  ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.3);
}

/** The salt remembers where the pilgrim stood: white tentacles come up through the seed-marks */
function spawnTentacles(ctx: ControllerContext, b: BossState): void {
  const p = ctx.player;
  const pcx = p.x + p.w * 0.5;
  const cx = b.x + b.w * 0.5;
  const stepSec = getSovereignStepDuration(b.phase);
  const spots = [pcx, pcx - 210, pcx + 210, cx + (pcx < cx ? 170 : -170)];
  const seen = new Set<number>();
  const tentacles: NonNullable<BossState['sovereignTentacles']> = [];
  let k = 0;
  for (const raw of spots) {
    const x = Math.max(b.arenaMinX + 60, Math.min(b.arenaMaxX - 60, raw));
    const key = Math.round(x / 60);
    if (seen.has(key)) continue;
    seen.add(key);
    tentacles.push({ id: `sv_tentacle_${b.sovereignVerse ?? 0}_${k++}`, x, timer: 4 * stepSec, erupted: -1, hit: false });
  }
  b.sovereignTentacles = tentacles;
  cue(b, 'tentacles');
  ctx.audio.playSporeBurst(0.7);
}

/** Ends the verse: the next one begins on the next downbeat */
function endVerse(b: BossState): void {
  b.move = 'svIdle';
  b.moveStage = 'windup';
  b.moveTimer = 0;
  b.vx = 0;
  b.invulnerable = false;
  b.sovereignStepPos = undefined;
}

/** The flurry: every forearm in turn, low and high */
function startFlurry(ctx: ControllerContext, b: BossState): void {
  const p = ctx.player;
  const cx = b.x + b.w * 0.5;
  b.move = 'svSlapFlurry';
  b.moveStage = 'active';
  b.moveTimer = 0;
  b.vx = 0;
  b.invulnerable = false;
  b.sovereignMirror = null;
  b.facing = p.x + p.w * 0.5 >= cx ? 1 : -1;
  b.sovereignSlapIndex = 0;
  b.sovereignSlapCount = b.phase === 2 ? ((b.sovereignVerse ?? 0) % 2 === 0 ? 4 : 5) : 3;
  b.sovereignSlapStage = 'windup';
  b.sovereignSlapTimer = 0;
  b.sovereignSlapHit = false;
  b.sovereignSlapHigh = false;
}

function startAuraSlam(ctx: ControllerContext, b: BossState): void {
  b.move = 'svAuraSlam';
  b.moveStage = 'windup';
  b.moveTimer = 0;
  b.invulnerable = true;
  b.vx = 0;
  cue(b, 'aura', 5);
  ctx.audio.playFleaUnbreakableCueSfx();
}

/** Downbeat: the next verse of the trial begins */
function beginVerse(ctx: ControllerContext, b: BossState): void {
  const p = ctx.player;
  const cx = b.x + b.w * 0.5;
  const verse = b.sovereignVerse ?? 0;
  const seq = getSovereignVerseSequence(b.phase);
  const move = seq[verse % seq.length];
  b.sovereignVerse = verse + 1;
  b.move = move;
  b.moveStage = 'windup';
  b.moveTimer = 0;
  b.vx = 0;
  b.facing = p.x + p.w * 0.5 >= cx ? 1 : -1;
  if (move === 'svScreech') {
    cue(b, 'screech', 8);
    hangNails(ctx, b);
  } else if (move === 'svTentacles') {
    spawnTentacles(ctx, b);
  } else if (move === 'svMirrorWalk') {
    // He steps into the mirror and comes up where the pilgrim is not looking
    b.sovereignMirror = {
      x: Math.max(b.arenaMinX + 80, Math.min(b.arenaMaxX - 80, p.x + p.w * 0.5 + p.facing * 170)),
      timer: 0,
      max: MIRROR_SINK,
      phase: 'sink',
      facing: 1,
    };
    b.invulnerable = true;
    ctx.audio.playSplash(0.6);
  }
}

function strikePlayer(ctx: ControllerContext, shake = 0.42): boolean {
  const p = ctx.player;
  if (!applyDamageToPlayer(p, 1)) return false;
  ctx.damageTaken++;
  ctx.audio.playPlayerHurt();
  ctx.shakeTrauma = Math.max(ctx.shakeTrauma, shake);
  ctx.handlePlayerPostHit();
  return true;
}

function updateNails(ctx: ControllerContext, b: BossState, dt: number): void {
  const p = ctx.player;
  for (let i = b.sovereignNails!.length - 1; i >= 0; i--) {
    const n = b.sovereignNails![i];
    if (n.state === 'thread') continue;
    if (n.state === 'rain') {
      if (n.delay > 0) {
        n.delay -= dt;
        continue;
      }
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      n.vy += NAIL_GRAVITY * dt;
      n.angle = Math.atan2(n.vy, n.vx);
      n.life -= dt;
      // A nail in flight stings; a nail in the salt is only light
      if (!n.hit && circleRect(n.x, n.y, NAIL_R, p) && strikePlayer(ctx, 0.38)) n.hit = true;
      if (n.y >= b.floorY - 4) {
        n.state = 'stuck';
        n.y = b.floorY - 4;
        n.life = 2.6;
        n.hit = true;
        n.angle = Math.PI / 2;
        if (i % 2 === 0) ctx.audio.playNailStick();
        ctx.burstParticles(n.x, n.y - 6, 5, '#ffffff', 110, -40, 'spark');
      } else if (n.life <= 0) {
        b.sovereignNails!.splice(i, 1);
      }
    } else {
      n.life -= dt;
      if (n.life <= 0) b.sovereignNails!.splice(i, 1);
    }
  }
  for (let i = b.sovereignMarks!.length - 1; i >= 0; i--) {
    b.sovereignMarks![i].timer -= dt;
    if (b.sovereignMarks![i].timer <= 0) b.sovereignMarks!.splice(i, 1);
  }
}

/** The shockwave runs rasante: whoever is on the salt when it passes under them is thrown */
function updateWaves(ctx: ControllerContext, b: BossState, dt: number): void {
  const p = ctx.player;
  const pcx = p.x + p.w * 0.5;
  for (let i = b.sovereignWaves!.length - 1; i >= 0; i--) {
    const w = b.sovereignWaves![i];
    w.x += w.dir * WAVE_SPEED * dt;
    w.life -= dt;
    const grounded = p.y + p.h >= b.floorY - 14;
    if (!w.hit && grounded && Math.abs(pcx - w.x) <= 22 && strikePlayer(ctx, 0.45)) {
      w.hit = true;
      p.vy = -200;
    }
    if (w.life <= 0 || w.x < b.arenaMinX - 40 || w.x > b.arenaMaxX + 40) b.sovereignWaves!.splice(i, 1);
  }
}

function updateTentacles(ctx: ControllerContext, b: BossState, dt: number): void {
  const p = ctx.player;
  const pcx = p.x + p.w * 0.5;
  for (let i = b.sovereignTentacles!.length - 1; i >= 0; i--) {
    const t = b.sovereignTentacles![i];
    if (t.timer > 0) {
      t.timer -= dt;
      continue;
    }
    if (t.erupted < 0) {
      t.erupted = 0;
      ctx.audio.playSporeBurst(0.5);
      ctx.burstParticles(t.x, b.floorY - 8, 8, '#f4f1ea', 140, 220, 'silk');
    }
    t.erupted += dt;
    const up = t.erupted < 0.6;
    if (up && !t.hit && Math.abs(pcx - t.x) <= TENTACLE_HALF_WIDTH && p.y + p.h > b.floorY - SOVEREIGN_TENTACLE_HEIGHT && strikePlayer(ctx, 0.4)) {
      t.hit = true;
    }
    if (t.erupted > 0.9) b.sovereignTentacles!.splice(i, 1);
  }
}

/** The cape hem, five points carried by the wind and by his own running */
function updateCape(b: BossState, dt: number): void {
  const cx = b.x + b.w * 0.5;
  const f = b.facing;
  const sway = Math.max(-40, Math.min(40, -b.vx * 0.22)) + Math.sin(b.animTime * 1.3) * 10;
  const hemY = b.floorY - 72;
  const pts = b.sovereignCapePoints ?? (b.sovereignCapePoints = []);
  const k = Math.min(1, dt * 8);
  for (let i = 0; i < 5; i++) {
    const dx = cx - f * (20 + i * 26) - f * sway * (0.4 + i * 0.15);
    const dy = hemY + (i % 2) * 6 + Math.sin(b.animTime * 2.4 + i * 0.9) * 7;
    const pt = pts[i];
    if (!pt) {
      pts[i] = { x: dx, y: dy };
    } else {
      pt.x += (dx - pt.x) * k;
      pt.y += (dy - pt.y) * k;
    }
  }
}

export function updateSovereignBoss(ctx: ControllerContext, b: BossState, dt: number): void {
  const p = ctx.player;
  const pcx = p.x + p.w * 0.5;
  ensureArrays(b);
  b.animTime += dt;
  b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);
  b.displayHp += (b.hp - b.displayHp) * Math.min(1, dt * 4.5);
  b.sovereignGroovesOpen = Math.max(0, (b.sovereignGroovesOpen ?? 0) - dt);
  if (b.sovereignBanner) {
    b.sovereignBanner.timer -= dt;
    if (b.sovereignBanner.timer <= 0) b.sovereignBanner = undefined;
  }
  updateCape(b, dt);

  // Kneeling: the sentence has fallen, and he stays as the first witness of the birth
  if (b.defeated || b.move === 'svKneel') {
    b.sovereignKneel = Math.min(1, (b.sovereignKneel ?? 0) + dt * 1.6);
    b.sovereignStaggerTimer = 0;
    b.facing = pcx >= b.x + b.w * 0.5 ? 1 : -1;
    return;
  }

  // He waits on the far shore of the mirrors until the pilgrim walks deep enough in
  if (b.move === 'svAudience') {
    b.facing = pcx >= b.x + b.w * 0.5 ? 1 : -1;
    b.sovereignStaggerTimer = 0;
    if (pcx > AUDIENCE_TRIGGER_X && ctx.phase === 'playing' && !ctx.activeLore) startSovereignAudience(ctx);
    return;
  }
  if (!b.active) return;

  // ── The clock: the score's own grid, read from the audio hardware clock (16 eighths per bar).
  const beat = ctx.audio.getMusicBeat?.() ?? null;
  const live = beat !== null && beat.stepsPerBar === 16;
  const stepSec = live ? (beat as { stepSec: number }).stepSec : getSovereignStepDuration(b.phase);
  let pos: number;
  if (live) {
    pos = (beat as { stepInBarFloat: number }).stepInBarFloat;
  } else {
    b.sovereignBeatTimer = (b.sovereignBeatTimer ?? 0) + dt / stepSec;
    pos = b.sovereignBeatTimer % 16;
  }
  const last = b.sovereignStepPos ?? pos;
  const wrapped = pos < last - 8;
  if (wrapped) b.sovereignBarCount = (b.sovereignBarCount ?? 0) + 1;
  b.sovereignStepPos = pos;

  // The sentence: he straightens to his full height while the score hurries; at the end of
  // the life the sentence falls instead, and he kneels
  if (b.move === 'svSentence') {
    b.koTimer -= dt;
    b.sovereignAura = 0.3 + Math.sin(b.animTime * 16) * 0.1;
    b.sovereignStaggerTimer = 0;
    if (b.koTimer <= 0) {
      b.sovereignAura = 0;
      if (b.hp <= 0) {
        b.defeated = true;
        b.sovereignEnded = true;
        b.move = 'svKneel';
        b.invulnerable = true;
        ctx.onSovereignDefeated();
      } else {
        endVerse(b);
      }
    }
    return;
  }

  b.sovereignStaggerTimer = Math.max(0, (b.sovereignStaggerTimer ?? 0) - dt);

  // Poison Sabers DoT, in through the grooves when they are open
  if ((b.poisonTimer ?? 0) > 0 && b.move !== 'svStagger' && !b.invulnerable) {
    b.poisonTimer = Math.max(0, (b.poisonTimer ?? 0) - dt);
    b.poisonTickTimer = (b.poisonTickTimer ?? 0) - dt;
    if (b.poisonTickTimer <= 0) {
      b.poisonTickTimer = 0.65;
      const open = (b.sovereignGroovesOpen ?? 0) > 0;
      const { phaseChanged, defeatedNow } = damageBoss(b, open ? 4 : 2);
      ctx.spawnParticle(b.x + b.w * 0.5, b.y + 120, 0, -35, 5, 0.55, '#5de6a4', -10, 'silk');
      if (phaseChanged) {
        b.move = 'svSentence';
        b.moveStage = 'active';
        b.koTimer = 1.9;
        clearHazards(b);
        b.invulnerable = true;
        ctx.audio.setBossPhase(2);
      } else if (defeatedNow) {
        b.koTimer = 3.2;
        clearHazards(b);
        b.invulnerable = true;
      }
    }
  }

  // The hazards of the court run on their own clock
  updateNails(ctx, b, dt);
  updateWaves(ctx, b, dt);
  updateTentacles(ctx, b, dt);

  // Lean: the screech lowers the sphere into reach; the stagger keeps it low and shaking
  const leanTarget = b.move === 'svScreech' && b.moveStage === 'windup' ? 1 : b.move === 'svStagger' ? 0.45 : 0;
  b.sovereignLean = (b.sovereignLean ?? 0) + (leanTarget - (b.sovereignLean ?? 0)) * Math.min(1, dt * 10);

  switch (b.move) {
    case 'svIdle': {
      b.sovereignAura = 0;
      b.facing = pcx >= b.x + b.w * 0.5 ? 1 : -1;
      if (wrapped) beginVerse(ctx, b);
      break;
    }
    case 'svScreech': {
      const windupSteps = b.sovereignScreechFast ? 2 : 4;
      b.moveTimer += dt;
      if (b.moveStage === 'windup') {
        b.sovereignScreechCharge = Math.min(1, b.moveTimer / (windupSteps * stepSec));
        if (b.moveTimer >= windupSteps * stepSec) {
          throwNails(ctx, b);
          b.moveStage = 'active';
          b.moveTimer = 0;
        }
      } else {
        b.sovereignScreechCharge = 0;
        const flying = b.sovereignNails!.some((n) => n.state === 'rain' || n.state === 'thread');
        if (!flying || b.moveTimer > 10 * stepSec) endVerse(b);
      }
      break;
    }
    case 'svStagger': {
      b.moveTimer -= dt;
      if (b.moveTimer <= 0) endVerse(b);
      break;
    }
    case 'svCharge': {
      b.moveTimer += dt;
      if (b.moveStage === 'windup') {
        // A short crouch, reading where the pilgrim stands
        b.sovereignChargeDir = pcx >= b.x + b.w * 0.5 ? 1 : -1;
        b.facing = b.sovereignChargeDir;
        if (b.moveTimer >= 0.45) {
          b.moveStage = 'active';
          b.moveTimer = 0;
          b.sovereignChargeHit = false;
          ctx.audio.playSpearWhoosh();
        }
        break;
      }
      const speed = b.phase === 2 ? 480 : 420;
      b.vx += (b.sovereignChargeDir! * speed - b.vx) * Math.min(1, dt * 9);
      b.x += b.vx * dt;
      b.x = Math.max(b.arenaMinX + 10, Math.min(b.arenaMaxX - b.w - 10, b.x));
      b.legPhase += dt * 14;
      const cx = b.x + b.w * 0.5;
      if (!b.sovereignChargeHit && rectsOverlap(p, { x: b.x + 6, y: b.y + 60, w: b.w - 12, h: b.h - 60 }) && strikePlayer(ctx, 0.5)) {
        b.sovereignChargeHit = true;
        p.vx = b.sovereignChargeDir! * 420;
        p.vy = -240;
      }
      const reached = Math.abs(pcx - cx) < 150;
      const tooLong = b.moveTimer > (b.phase === 2 ? 10 : 8) * stepSec;
      if (reached || tooLong) startFlurry(ctx, b);
      break;
    }
    case 'svSlapFlurry': {
      b.moveTimer += dt;
      b.sovereignSlapTimer = (b.sovereignSlapTimer ?? 0) + dt;
      const wind = b.phase === 2 ? 0.24 : 0.28;
      const act = 0.14;
      const rec = b.phase === 2 ? 0.16 : 0.2;
      if (b.sovereignSlapStage === 'windup') {
        if (b.sovereignSlapTimer >= wind) {
          b.sovereignSlapStage = 'active';
          b.sovereignSlapTimer = 0;
          b.sovereignSlapHit = false;
          ctx.audio.playSpearWhoosh();
        }
      } else if (b.sovereignSlapStage === 'active') {
        if (!b.sovereignSlapHit && rectsOverlap(p, getSovereignSlapRect(b)) && strikePlayer(ctx, 0.4)) {
          b.sovereignSlapHit = true;
          p.vx = b.facing * 260;
        }
        if (b.sovereignSlapTimer >= act) {
          b.sovereignSlapStage = 'recover';
          b.sovereignSlapTimer = 0;
        }
      } else if (b.sovereignSlapTimer >= rec) {
        b.sovereignSlapIndex = (b.sovereignSlapIndex ?? 0) + 1;
        if (b.sovereignSlapIndex >= (b.sovereignSlapCount ?? 3)) {
          startAuraSlam(ctx, b);
        } else {
          b.sovereignSlapStage = 'windup';
          b.sovereignSlapTimer = 0;
          b.sovereignSlapHigh = !b.sovereignSlapHigh;
        }
      }
      break;
    }
    case 'svAuraSlam': {
      const auraT = b.phase === 2 ? 0.6 : 0.75;
      b.moveTimer += dt;
      const cx = b.x + b.w * 0.5;
      if (b.moveStage === 'windup') {
        b.sovereignAura = Math.min(1, b.moveTimer / auraT);
        if (b.moveTimer >= auraT) {
          // All four arms come down: the mirror cracks under him and the crack runs both ways
          b.sovereignWaves = [
            { id: `sv_wave_${b.sovereignBarCount ?? 0}_w`, x: cx, dir: -1, life: 2.2, hit: false },
            { id: `sv_wave_${b.sovereignBarCount ?? 0}_e`, x: cx, dir: 1, life: 2.2, hit: false },
          ];
          ctx.audio.playSovereignSlam();
          ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.65);
          ctx.hitstopTimer = Math.max(ctx.hitstopTimer, 0.05);
          ctx.burstParticles(cx, b.floorY - 4, 26, '#f4f8ff', 320, 220, 'crack');
          ctx.spawnParticle(cx, b.floorY - 30, 0, 0, 96, 0.4, '#ffffff', 0, 'ring');
          b.moveStage = 'active';
          b.moveTimer = 0;
          b.invulnerable = false;
        }
      } else if (b.moveStage === 'active') {
        b.sovereignAura = Math.max(0, 1 - b.moveTimer * 2);
        if (b.moveTimer >= 0.25) {
          b.moveStage = 'recover';
          b.moveTimer = 0;
          // The slam shakes his own shingles apart: the grooves open, and the blade goes in
          b.sovereignGroovesOpen = GROOVE_SECONDS + 0.25 * (b.sovereignEchoBonus ?? 0);
          cue(b, 'grooves', 6);
        }
      } else if (b.moveTimer >= 0.3) {
        endVerse(b);
      }
      break;
    }
    case 'svTentacles': {
      b.moveTimer += dt;
      b.sovereignAura = 0;
      b.facing = pcx >= b.x + b.w * 0.5 ? 1 : -1;
      // The verse holds until every tentacle has sunk back into the salt
      if (b.moveTimer > 0.5 && b.sovereignTentacles!.length === 0) endVerse(b);
      if (b.moveTimer > 3 * 16 * stepSec) endVerse(b);
      break;
    }
    case 'svMirrorWalk': {
      const m = b.sovereignMirror;
      if (!m) {
        endVerse(b);
        break;
      }
      m.timer += dt;
      if (m.phase === 'sink') {
        b.vx = 0;
        if (m.timer >= MIRROR_SINK) {
          // Under the mirror he is already where the pilgrim is not looking
          b.x = Math.max(b.arenaMinX + 10, Math.min(b.arenaMaxX - b.w - 10, m.x - b.w * 0.5));
          b.facing = pcx >= m.x ? 1 : -1;
          m.facing = b.facing;
          m.phase = 'wait';
          m.timer = 0;
          m.max = MIRROR_WAIT;
        }
      } else if (m.phase === 'wait') {
        if (m.timer >= MIRROR_WAIT) {
          m.phase = 'rise';
          m.timer = 0;
          m.max = MIRROR_RISE;
          ctx.audio.playSplash(0.9);
          ctx.burstParticles(m.x, b.floorY - 8, 14, '#ffffff', 200, 120, 'spark');
        }
      } else {
        b.invulnerable = false;
        const column = { x: b.x + b.w * 0.5 - 44, y: b.floorY - SOVEREIGN_BODY.h, w: 88, h: SOVEREIGN_BODY.h };
        if (m.timer < MIRROR_RISE * 0.6 && rectsOverlap(p, column) && strikePlayer(ctx, 0.45)) {
          p.vx = -b.facing * 240;
        }
        if (m.timer >= MIRROR_RISE) startFlurry(ctx, b);
      }
      break;
    }
    default: {
      endVerse(b);
    }
  }
}

/**
 * A slash against the Oidor: the rain can be pogoed (a nail struck from above goes out), the
 * sphere can be struck while he screeches, and the body takes what the grooves allow.
 */
export function resolveSovereignSlash(
  ctx: ControllerContext,
  box: Rect,
  slashDmg: number,
  pogoVel: number,
  isBell: boolean,
  saberPoisoned: boolean
): void {
  const b = ctx.boss;
  if (!b || b.kind !== 'sovereign') return;
  const p = ctx.player;
  ensureArrays(b);

  // 1. The rain can be pogoed: a nail struck from above goes out like a light
  if (p.slashDir === 'down') {
    for (const n of b.sovereignNails!) {
      if (n.hit || n.state !== 'rain' || n.delay > 0 || p.slashHitIds.has(n.id)) continue;
      if (!circleRect(n.x, n.y, NAIL_R + 14, box)) continue;
      p.slashHitIds.add(n.id);
      n.hit = true;
      n.state = 'stuck';
      n.life = 0;
      n.y = b.floorY - 4;
      p.vy = pogoVel;
      p.doubleJumpUsed = false;
      p.airDashesUsed = 0;
      p.lucidez = Math.min(p.maxLucidez, p.lucidez + 8);
      ctx.audio.playHit(false);
      ctx.hitstopTimer = Math.max(ctx.hitstopTimer, 0.03);
      ctx.burstParticles(n.x, n.y, 8, '#e8f2ff', 170, -30, 'spark');
    }
  }

  // Nothing bleeds before the hearing, nor while he kneels or reads the sentence
  if (b.defeated || !b.active || b.move === 'svAudience' || b.move === 'svKneel' || b.move === 'svSentence') return;

  // 2. The sphere, while he screeches: it is low, and it cracks under blows
  const sp = getSovereignSphere(b);
  const sphereRect = { x: sp.x - sp.r - 6, y: sp.y - sp.r - 6, w: (sp.r + 6) * 2, h: (sp.r + 6) * 2 };
  if (b.move === 'svScreech' && b.moveStage === 'windup' && !p.slashHitIds.has('sovereign_sphere') && rectsOverlap(box, sphereRect)) {
    p.slashHitIds.add('sovereign_sphere');
    const res = damageSovereign(ctx, b, Math.round(slashDmg * 0.6), { isBell, onSphere: true });
    if (res.deflected) return;
    p.lucidez = Math.min(p.maxLucidez, p.lucidez + 6);
    if (p.slashDir === 'down') {
      p.vy = pogoVel;
      p.doubleJumpUsed = false;
      p.airDashesUsed = 0;
    }
    ctx.hitstopTimer = Math.max(ctx.hitstopTimer, 0.05);
    ctx.audio.playHit(false);
    ctx.emitHud();
    return;
  }

  // 3. The body: what the shingles allow
  if (p.slashHitIds.has('boss') || !rectsOverlap(box, getSovereignBodyRect(b))) return;
  p.slashHitIds.add('boss');
  if (b.invulnerable) {
    ctx.hitstopTimer = Math.max(ctx.hitstopTimer, 0.045);
    ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.22);
    p.vx = p.slashDir === 'right' ? -240 : 240;
    if (p.slashDir === 'down') {
      p.vy = pogoVel;
      p.doubleJumpUsed = false;
      p.airDashesUsed = 0;
    }
    b.deflectFlashTimer = 0.28;
    ctx.audio.playArmorDeflect(1.0);
    ctx.burstParticles(b.x + b.w * 0.5, b.y + b.h * 0.42, 12, '#f2c272', 240, 160, 'spark');
    ctx.emitHud();
    return;
  }
  const res = damageSovereign(ctx, b, slashDmg, { isBell, poisoned: saberPoisoned });
  if (!res.hit) return;
  p.lucidez = Math.min(p.maxLucidez, p.lucidez + 10);
  if (p.slashDir === 'down') {
    p.vy = pogoVel;
    p.doubleJumpUsed = false;
    p.airDashesUsed = 0;
  } else {
    p.vx = p.slashDir === 'right' ? -150 : 150;
  }
  ctx.hitstopTimer = Math.max(ctx.hitstopTimer, res.defeatedNow ? 0.14 : res.phaseChanged ? 0.1 : 0.038);
  ctx.shakeTrauma = Math.max(ctx.shakeTrauma, res.defeatedNow ? 0.95 : res.phaseChanged ? 0.72 : 0.3);
  ctx.audio.playHit(res.defeatedNow || res.phaseChanged);
  const cx = b.x + b.w * 0.5;
  ctx.burstParticles(cx, b.y + b.h * 0.5, res.phaseChanged || res.defeatedNow ? 20 : 9, isBell ? '#e8f2ff' : '#dfe9f5', 200, 140, 'silk');
  ctx.emitHud();
}
