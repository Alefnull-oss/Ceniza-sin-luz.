import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AUDIENCE_TRIGGER_X,
  GROOVE_SECONDS,
  STAGGER_SECONDS,
  damageSovereign,
  getSovereignSentencePanel,
  getSovereignSlapRect,
  getSovereignSphere,
  getSovereignStepDuration,
  getSovereignVerseSequence,
  resolveSovereignSlash,
  startSovereignFight,
  updateSovereignBoss,
} from './controller/sovereignBossSystem';
import type { ControllerContext } from './controller/types';
import { updateInteractables } from './controller/worldInteractions';
import { drawSovereignBoss } from './renderer/sovereignRenderer';
import { makeStubCtx } from './testSupport/stubContext';
import { getSaltSeaMapLabel, EMPTY_ACT2_PROGRESS } from './act2Progress';
import { createBossState, parseSaveData, serializeSaveData } from './physics';
import { WORLD_ROOMS } from './world';
import {
  SALT_BOAT_SHUT_LINES,
  SOVEREIGN_AUDIENCE_FLAG,
  SOVEREIGN_AUDIENCE_IDS,
  SOVEREIGN_CUES,
  SOVEREIGN_DEATH_MESSAGE,
  buildSovereignAudience,
  getSovereignCharges,
  getSovereignStarmakerLine,
} from './world/sovereignLore';
import type { BossState } from './types';

const ROOM = WORLD_ROOMS.espejos_de_sal;
const FLOOR = ROOM.bossSpawn!.floorY;
const DT = 1 / 60;

/** Every sound is a no-op, whatever its name: the tests never care what he sounds like */
const silentAudio = new Proxy({ getMusicBeat: () => null } as Record<string, unknown>, { get: (t, k: string) => (k in t ? t[k] : () => {}) }) as unknown as ControllerContext['audio'];

function rig(overrides: Partial<ControllerContext> = {}, playerX = 300): ControllerContext {
  const ctx = makeStubCtx({
    room: ROOM,
    boss: createBossState(ROOM, false)!,
    towerBossDefeated: true,
    domeWatcherKilled: true,
    hasHarkenbell: true,
    ...overrides,
  });
  ctx.audio = silentAudio;
  ctx.player.x = playerX;
  ctx.player.y = FLOOR - ctx.player.h;
  // What the slash resolver reads from the pilgrim
  ctx.player.slashHitIds = new Set();
  ctx.player.slashDir = 'up';
  return ctx;
}

const tick = (ctx: ControllerContext, seconds: number): void => {
  const b = ctx.boss!;
  for (let t = 0; t < seconds - 1e-9; t += DT) updateSovereignBoss(ctx, b, DT);
};

const tickUntil = (ctx: ControllerContext, cond: () => boolean, maxSeconds: number): boolean => {
  const b = ctx.boss!;
  for (let t = 0; t < maxSeconds; t += DT) {
    updateSovereignBoss(ctx, b, DT);
    if (cond()) return true;
  }
  return cond();
};

/** Forces the next update onto a downbeat (the fallback clock runs 16 eighths per bar) */
const downbeat = (b: BossState): void => {
  b.sovereignBeatTimer = 15.99;
  b.sovereignStepPos = 15.5;
};

const cx = (b: BossState): number => b.x + b.w * 0.5;

test('El Oidor de la Cuna stands on the salt: 110 by 292 on the floor, 440 of life, waiting for the hearing', () => {
  const b = createBossState(ROOM, false)!;
  assert.equal(b.kind, 'sovereign');
  assert.equal(b.name, 'El Oidor de la Cuna');
  assert.equal(b.w, 110);
  assert.equal(b.h, 292);
  assert.equal(b.y + b.h, FLOOR, 'his feet are on the salt');
  assert.equal(b.maxHp, 440);
  assert.equal(b.move, 'svAudience', 'he waits, and the hearing is read before any blow');
  assert.equal(b.sovereignPlates, 0);
  const done = createBossState(ROOM, true)!;
  assert.equal(done.defeated, true);
  assert.equal(done.move, 'svKneel', 'after the sentence falls he kneels, and stays');
  assert.equal(done.sovereignKneel, 1);
  // The crystal sphere sits high, and the screech's lean brings it down into reach
  const sp = getSovereignSphere(b);
  assert.equal(Math.round(sp.y), FLOOR - 282);
  b.sovereignLean = 1;
  const low = getSovereignSphere(b);
  assert.equal(Math.round(low.y), FLOOR - 150);
  assert.ok(Math.abs(low.x - (cx(b) + b.facing * 58)) < 1e-9);
});

test('The hearing is read from the save: one charge per true flag, never invented, never dropped', () => {
  const all = buildSovereignAudience({ towerBossDefeated: true, domeWatcherKilled: true, hasHarkenbell: true, starmakerChoice: 'yes' });
  assert.equal(all.approach.id, SOVEREIGN_AUDIENCE_IDS[0]);
  assert.equal(all.sentence.id, SOVEREIGN_AUDIENCE_IDS[1]);
  assert.deepEqual(getSovereignCharges({ towerBossDefeated: true, domeWatcherKilled: true, hasHarkenbell: true, starmakerChoice: 'none' }), ['guard', 'voice', 'answer']);
  assert.deepEqual(getSovereignCharges({ towerBossDefeated: false, domeWatcherKilled: false, hasHarkenbell: true, starmakerChoice: 'none' }), ['answer']);
  // Each charge is its own line, exactly as read
  assert.ok(all.sentence.lines.includes('«Tú mataste al que la guardaba.»'), 'the bell knight');
  assert.ok(all.sentence.lines.includes('«Vacío dejaste la cúpula: el último que cantó entero murió por tu mano.»'), 'the watcher of the dome');
  assert.ok(all.sentence.lines.includes('«Y te llevaste la respuesta de ÉL colgada del cinto, como si fuera un arma.»'), 'the Harkenbell');
  assert.ok(all.sentence.lines.at(-1)!.startsWith('«Culpable. Culpable.'), 'the sentence closes in the world\'s voice');
  // The dome was spared: that charge is not laid on the pilgrim
  const spared = buildSovereignAudience({ towerBossDefeated: true, domeWatcherKilled: false, hasHarkenbell: true, starmakerChoice: 'no' });
  assert.ok(spared.sentence.lines.some((l) => l.startsWith('«La cúpula quedó muda')), 'the empty dome is told, not blamed');
  assert.ok(!spared.sentence.lines.some((l) => l.includes('Vacío dejaste')), 'no charge the save does not carry');
  assert.ok(spared.sentence.lines.some((l) => l.includes('La Harkenbell, que siempre zumba bajito, le contesta')), 'the stolen bell answers him');
  // Whoever admitted being a Starmaker is judged as a deserter; whoever denied, as a stranger with their voice
  assert.match(getSovereignStarmakerLine('yes'), /apostasía/);
  assert.match(getSovereignStarmakerLine('no'), /Un extraño/);
  assert.match(getSovereignStarmakerLine('what'), /no responde/);
  assert.match(getSovereignStarmakerLine('none'), /no responde/);
  // Nothing of the tower on the pilgrim: the salt still brought them
  const clean = buildSovereignAudience({ towerBossDefeated: false, domeWatcherKilled: false, hasHarkenbell: false, starmakerChoice: 'none' });
  assert.ok(clean.sentence.lines.some((l) => l.startsWith('«Nada de lo hecho en la torre')));
  assert.ok(clean.sentence.lines.some((l) => l.startsWith('No llevas nada que le conteste')));
});

test('The hearing begins when the pilgrim walks deep into the mirrors; the sentence panel follows', () => {
  const ctx = rig();
  const b = ctx.boss!;
  tick(ctx, 0.5);
  assert.equal(ctx.activeLore, null, 'not from the shore');
  assert.equal(b.active, false);
  ctx.player.x = AUDIENCE_TRIGGER_X - 40;
  tick(ctx, 0.3);
  assert.equal(ctx.activeLore, null, 'not before the sixth hundredth pixel');
  ctx.player.x = AUDIENCE_TRIGGER_X + 10;
  tick(ctx, 0.1);
  const panel = ctx.activeLore as { id: string } | null;
  assert.ok(panel && panel.id === SOVEREIGN_AUDIENCE_IDS[0], 'the first panel: the arrival and the question');
  assert.equal(b.active, false, 'the fight has not begun');
  const sentence = getSovereignSentencePanel(ctx);
  assert.equal(sentence.id, SOVEREIGN_AUDIENCE_IDS[1]);
  assert.equal(sentence.lines.length, 6, 'the bell, three charges, the cry, the sentence');
  tick(ctx, 0.2);
  assert.equal((ctx.activeLore as { id: string } | null)?.id, SOVEREIGN_AUDIENCE_IDS[0], 'one hearing per approach');
  startSovereignFight(ctx);
  assert.equal(b.active, true);
  assert.deepEqual(b.sovereignCharges, ['guard', 'voice', 'answer']);
  assert.equal(b.sovereignEchoBonus, 0);
  assert.equal(b.move, 'svIdle', 'the first verse waits for the downbeat');
  startSovereignFight(ctx);
  assert.equal(b.sovereignVerse, 0, 'and the fight cannot begin twice');
  // A pilgrim who fell and came back is not read the charges twice: the flag is kept in the save
  assert.ok(ctx.talkedNpcs.has(SOVEREIGN_AUDIENCE_FLAG), 'the hearing was read');
  const again = rig();
  const b2 = again.boss!;
  again.talkedNpcs.add(SOVEREIGN_AUDIENCE_FLAG);
  again.player.x = AUDIENCE_TRIGGER_X + 10;
  tick(again, 0.1);
  assert.equal(again.activeLore, null, 'no second reading');
  assert.equal(b2.active, true, 'the sentence is simply carried out');
  assert.equal(b2.move, 'svIdle');
});

test('The shingles shed the blade: a quarter bites until the grooves open, and the bell bites deeper', () => {
  const ctx = rig();
  const b = ctx.boss!;
  startSovereignFight(ctx);
  const hp0 = b.hp;
  let r = damageSovereign(ctx, b, 20);
  assert.equal(r.damageApplied, 8, 'the whole armour sheds a third of nothing: 20 lands as 8');
  assert.equal(b.hp, hp0 - 8);
  b.sovereignGroovesOpen = 1;
  assert.equal(damageSovereign(ctx, b, 20).damageApplied, 20, 'the grooves open: every point lands');
  b.sovereignGroovesOpen = 0;
  b.sovereignStaggerTimer = 1;
  assert.equal(damageSovereign(ctx, b, 20).damageApplied, 26, 'a broken sphere: the armour gives, and more');
  b.sovereignStaggerTimer = 0;
  assert.equal(damageSovereign(ctx, b, 20, { isBell: true }).damageApplied, 9, 'the Harkenbell is the voice the armour carried');
  // The aura holds him: nothing gets through
  b.invulnerable = true;
  const hpHeld = b.hp;
  r = damageSovereign(ctx, b, 20);
  assert.equal(r.deflected, true);
  assert.equal(r.hit, false);
  assert.equal(b.hp, hpHeld);
  b.invulnerable = false;
  // A quarter of the life gone: one shingle comes off, and the grooves show for a breath
  b.hp = b.maxHp * 0.76;
  damageSovereign(ctx, b, 20);
  assert.equal(b.sovereignPlates, 1);
  assert.ok((b.sovereignGroovesOpen ?? 0) >= 0.85, `the knocked shingle opens the grooves (${b.sovereignGroovesOpen})`);
  // Half the life: the sentence is read, and he cannot be touched while it is
  b.hp = b.maxHp * 0.52;
  r = damageSovereign(ctx, b, 40);
  assert.equal(r.phaseChanged, true);
  assert.equal(b.phase, 2);
  assert.equal(b.move, 'svSentence');
  assert.equal(b.invulnerable, true);
  assert.equal(damageSovereign(ctx, b, 40).hit, false);
  tick(ctx, 2.0);
  assert.equal(b.move, 'svIdle', 'the second half is read');
  assert.equal(b.invulnerable, false);
  // The last blow: the sentence falls, he kneels, and ÉL answers (once)
  let heard = 0;
  (ctx as unknown as { onSovereignDefeated: () => void }).onSovereignDefeated = () => {
    heard++;
  };
  b.sovereignGroovesOpen = 1;
  b.hp = 10;
  r = damageSovereign(ctx, b, 30);
  assert.equal(r.defeatedNow, true);
  assert.equal(b.move, 'svSentence');
  assert.equal(heard, 0, 'not before the sentence has fallen');
  tick(ctx, 3.0);
  assert.equal(heard, 0);
  tick(ctx, 0.5);
  assert.equal(b.defeated, true);
  assert.equal(b.move, 'svKneel');
  assert.equal(heard, 1);
  tick(ctx, 2);
  assert.equal(heard, 1, 'heard once');
  assert.equal(damageSovereign(ctx, b, 30).hit, false, 'a kneeling witness is never struck');
});

test('The screech: nails hung behind him on threads of light, thrown as rain on marks around the pilgrim', () => {
  const ctx = rig({}, 620);
  const b = ctx.boss!;
  startSovereignFight(ctx);
  assert.equal(getSovereignVerseSequence(1)[0], 'svScreech');
  downbeat(b);
  tick(ctx, DT);
  assert.equal(b.move, 'svScreech');
  assert.equal(b.sovereignNails!.length, 6, 'six nails in the first half');
  assert.ok(b.sovereignNails!.every((n) => n.state === 'thread'), 'hung, not yet thrown');
  assert.ok(b.sovereignNails!.every((n) => n.x > cx(b) + 40), 'behind him: he faces the pilgrim at his left');
  assert.equal(b.sovereignBanner?.text, SOVEREIGN_CUES.screech, 'said once, in the world\'s voice');
  tick(ctx, 0.6);
  assert.ok((b.sovereignScreechCharge ?? 0) > 0.3 && (b.sovereignScreechCharge ?? 0) < 0.6, `the sphere charges through the windup (${b.sovereignScreechCharge})`);
  assert.ok((b.sovereignLean ?? 0) > 0.9, 'he leans: the sphere comes down into reach');
  assert.ok(getSovereignSphere(b).y > FLOOR - 282, 'lower than standing');
  // The rain: thrown on the windup's fourth eighth
  tickUntil(ctx, () => b.sovereignMarks!.length > 0, 1.0);
  assert.equal(b.moveStage, 'active');
  assert.equal(b.sovereignMarks!.length, 6);
  const pcx = ctx.player.x + ctx.player.w * 0.5;
  const mean = b.sovereignMarks!.reduce((s, m) => s + m.x, 0) / 6;
  assert.ok(Math.abs(mean - pcx) < 2, `the rain comes down around where the pilgrim stands (${mean.toFixed(1)} vs ${pcx})`);
  assert.ok(b.sovereignNails!.every((n) => n.state === 'rain'));
  // Walking out from under it costs nothing; standing on a mark costs one mask
  const landing = b.sovereignMarks![2].x;
  ctx.player.x = landing - 14;
  tick(ctx, 1.6);
  assert.equal(ctx.damageTaken, 1, 'one mask for the nail that found them');
  assert.ok(b.sovereignNails!.every((n) => n.state === 'stuck' && n.hit), 'stuck in the salt, and only light now');
  tick(ctx, 0.5);
  assert.equal(ctx.damageTaken, 1, 'a nail in the salt stings nobody');
  tickUntil(ctx, () => b.move === 'svIdle', 1.0);
  assert.equal(b.move, 'svIdle', 'the verse ends when the rain has fallen');
  tick(ctx, 2.6);
  assert.equal(b.sovereignNails!.length, 0, 'and the salt takes the nails back');
  // The second half hangs more (wait for the verse to end: a natural downbeat may have begun the next)
  tickUntil(ctx, () => b.move === 'svIdle', 15);
  b.phase = 2;
  b.sovereignVerse = 0;
  downbeat(b);
  tick(ctx, DT);
  assert.equal(b.sovereignNails!.length, 9);
});

test('The rain can be pogoed', () => {
  const ctx = rig({}, 620);
  const b = ctx.boss!;
  startSovereignFight(ctx);
  downbeat(b);
  tick(ctx, DT);
  tickUntil(ctx, () => b.sovereignMarks!.length > 0, 1.0);
  tick(ctx, 0.5);
  const nail = b.sovereignNails!.find((n) => n.state === 'rain' && n.delay <= 0)!;
  assert.ok(nail, 'a nail in flight');
  const p = ctx.player;
  p.slashDir = 'down';
  p.slashHitIds.clear();
  p.lucidez = 50;
  const lucidezBefore = p.lucidez;
  p.vy = 120;
  resolveSovereignSlash(ctx, { x: nail.x - 20, y: nail.y - 20, w: 40, h: 40 }, 18, -575, false, false);
  assert.ok(p.vy < 0, 'the pilgrim bounces off the nail');
  assert.ok(p.lucidez > lucidezBefore, 'and gathers Lucidez');
  assert.equal(nail.state, 'stuck', 'the nail goes out');
  const damageBefore = ctx.damageTaken;
  tick(ctx, 0.5);
  assert.equal(ctx.damageTaken, damageBefore, 'a struck nail never lands on anyone');
});

test('The sphere: three blows during the screech break it, and the armour gives', () => {
  const ctx = rig({}, 620);
  const b = ctx.boss!;
  startSovereignFight(ctx);
  downbeat(b);
  tick(ctx, DT);
  const sp = getSovereignSphere(b);
  const box = { x: sp.x - 30, y: sp.y - 30, w: 60, h: 60 };
  const p = ctx.player;
  p.slashDir = 'up';
  const hp0 = b.hp;
  p.slashHitIds.clear();
  resolveSovereignSlash(ctx, box, 18, -575, false, false);
  p.slashHitIds.clear();
  resolveSovereignSlash(ctx, box, 18, -575, false, false);
  assert.equal(b.sovereignSphereHits, 2);
  assert.equal(b.move, 'svScreech', 'two blows do not break it');
  assert.equal(b.hp, hp0 - 8, 'four points each: less than a body blow, while the shingles are whole');
  p.slashHitIds.clear();
  resolveSovereignSlash(ctx, box, 18, -575, false, false);
  assert.equal(b.move, 'svStagger', 'the third breaks it');
  assert.equal(b.sovereignNails!.length, 0, 'and the nails he was hanging fall as light');
  assert.equal(b.sovereignStaggerCount, 1);
  assert.equal(b.moveTimer, STAGGER_SECONDS);
  assert.equal(b.sovereignBanner?.text, SOVEREIGN_CUES.stagger);
  // While he staggers, every blow lands and more
  const open = damageSovereign(ctx, b, 20).damageApplied;
  assert.equal(open, 26);
  tick(ctx, STAGGER_SECONDS + 0.1);
  assert.equal(b.move, 'svIdle');
  assert.equal(b.sovereignStaggerTimer, 0);
  // A broken sphere hurries the next screech
  tickUntil(ctx, () => b.move === 'svIdle', 15);
  b.sovereignVerse = 0;
  downbeat(b);
  tick(ctx, DT);
  assert.equal(b.move, 'svScreech');
  assert.equal(b.sovereignScreechFast, true);
  tick(ctx, 0.7);
  assert.equal(b.moveStage, 'active', 'two eighths of windup only');
  // The stolen bell counts double on the sphere
  b.sovereignVerse = 0;
  tickUntil(ctx, () => b.move === 'svIdle', 6);
  downbeat(b);
  tick(ctx, DT);
  assert.equal(b.move, 'svScreech');
  assert.equal(b.sovereignSphereHits, 0);
  p.slashHitIds.clear();
  resolveSovereignSlash(ctx, box, 12, -575, true, false);
  p.slashHitIds.clear();
  resolveSovereignSlash(ctx, box, 12, -575, true, false);
  assert.equal(b.move, 'svStagger', 'two blows of the bell are three');
  // Outside the screech, the sphere is only crystal
  tickUntil(ctx, () => b.move === 'svIdle', 6);
  b.sovereignVerse = 1;
  downbeat(b);
  tick(ctx, DT);
  assert.equal(b.move, 'svCharge');
  p.slashHitIds.clear();
  const hpBefore = b.hp;
  resolveSovereignSlash(ctx, { x: cx(b) - 20, y: FLOOR - 282 - 20, w: 40, h: 40 }, 18, -575, false, false);
  assert.equal(b.hp, hpBefore, 'a sphere that is not screeching sheds the blade');
});

test('The charge and the flurry: he runs the pilgrim down, swipes low and high; low is jumped, high is ducked under', () => {
  const ctx = rig({}, 620);
  const b = ctx.boss!;
  startSovereignFight(ctx);
  assert.equal(getSovereignVerseSequence(1)[1], 'svCharge');
  b.sovereignVerse = 1;
  downbeat(b);
  tick(ctx, DT);
  assert.equal(b.move, 'svCharge');
  assert.equal(b.moveStage, 'windup');
  tick(ctx, 0.5);
  assert.equal(b.moveStage, 'active');
  assert.ok(Math.sign(b.vx) === Math.sign(cx(ctx.boss!) - 620) * -1, 'he runs toward the pilgrim');
  const startCx = cx(b);
  tick(ctx, 0.2);
  assert.ok(Math.abs(cx(b) - 620) < Math.abs(startCx - 620), 'and closes');
  // Standing in his road costs a mask, once
  ctx.player.x = cx(b) - 60;
  tickUntil(ctx, () => b.move === 'svSlapFlurry', 3);
  assert.equal(b.move, 'svSlapFlurry');
  assert.equal(b.sovereignChargeHit, true);
  assert.equal(b.sovereignSlapCount, 3);
  assert.equal(b.facing, -1, 'he turns to the pilgrim');
  // First swipe: low, over the floor. A grounded pilgrim in reach is struck; a jumping one is not.
  const inReach = (): number => cx(b) - b.w * 0.5 - 40;
  ctx.player.x = inReach();
  ctx.player.y = FLOOR - ctx.player.h;
  ctx.damageTaken = 0;
  ctx.player.invulnTimer = 0;
  assert.equal(b.sovereignSlapHigh, false);
  const low = getSovereignSlapRect(b);
  assert.equal(low.y + low.h, FLOOR, 'a low swipe covers the floor');
  assert.equal(low.h, 100);
  tickUntil(ctx, () => b.sovereignSlapStage === 'recover' && b.sovereignSlapIndex === 0, 1);
  assert.equal(ctx.damageTaken, 1, 'grounded within reach: struck');
  // Second swipe: high. Grounded, the pilgrim passes under it.
  tickUntil(ctx, () => b.sovereignSlapIndex === 1 && b.sovereignSlapStage === 'windup', 1);
  assert.equal(b.sovereignSlapHigh, true);
  const high = getSovereignSlapRect(b);
  assert.equal(high.y + high.h, FLOOR - 100, 'a high swipe starts above the floor');
  ctx.player.invulnTimer = 0;
  tickUntil(ctx, () => b.sovereignSlapStage === 'recover' && b.sovereignSlapIndex === 1, 1);
  assert.equal(ctx.damageTaken, 1, 'grounded under a high swipe: untouched');
  // The same swipe, met in the air, strikes
  ctx.player.y = FLOOR - ctx.player.h - 130;
  assert.ok(ctx.player.y + ctx.player.h < FLOOR - 100, 'the pilgrim is up in the high band');
  ctx.player.invulnTimer = 0;
  tickUntil(ctx, () => b.sovereignSlapIndex === 2 && b.sovereignSlapStage === 'active', 1);
  assert.equal(b.sovereignSlapHigh, false, 'the third swipe is low again');
  // (the low swipe passes under an airborne pilgrim)
  tickUntil(ctx, () => b.sovereignSlapStage === 'recover' && b.sovereignSlapIndex === 2, 1);
  assert.equal(ctx.damageTaken, 1, 'a low swipe passes under a jumping pilgrim');
  tickUntil(ctx, () => b.move === 'svAuraSlam', 1);
  assert.equal(b.move, 'svAuraSlam', 'every flurry ends in the slam');
});

test('The aura slam: he cannot be touched while it holds, the crack runs rasante both ways, and the grooves open after', () => {
  const ctx = rig({}, 620);
  const b = ctx.boss!;
  startSovereignFight(ctx);
  b.sovereignVerse = 1;
  downbeat(b);
  tickUntil(ctx, () => b.move === 'svAuraSlam', 12);
  ctx.damageTaken = 0;
  ctx.player.hp = 5;
  ctx.player.invulnTimer = 0;
  ctx.player.x = cx(b) + 70;
  ctx.player.y = FLOOR - ctx.player.h;
  assert.equal(b.moveStage, 'windup');
  assert.equal(b.invulnerable, true);
  assert.equal(b.sovereignBanner?.text, SOVEREIGN_CUES.aura);
  const hpHeld = b.hp;
  assert.equal(damageSovereign(ctx, b, 20).deflected, true, 'the stance is unbreakable');
  assert.equal(b.hp, hpHeld);
  tickUntil(ctx, () => b.sovereignWaves!.length > 0, 2);
  ctx.player.invulnTimer = 0;
  ctx.player.hp = 5;
  assert.equal(b.sovereignWaves!.length, 2);
  assert.deepEqual(b.sovereignWaves!.map((w) => w.dir), [-1, 1]);
  assert.ok(b.sovereignWaves!.every((w) => Math.abs(w.x - cx(b)) < 1), 'the crack starts under him');
  assert.equal(b.invulnerable, false, 'and with the slam, the aura is spent');
  tickUntil(ctx, () => ctx.damageTaken > 0, 1);
  assert.equal(ctx.damageTaken, 1, 'a pilgrim on the salt when the wave passes is thrown');
  tickUntil(ctx, () => (b.sovereignGroovesOpen ?? 0) > 0, 1);
  assert.ok((b.sovereignGroovesOpen ?? 0) > GROOVE_SECONDS - 0.05, 'the slam shakes his own shingles apart');
  assert.equal(b.sovereignBanner?.text, SOVEREIGN_CUES.grooves);
  assert.equal(damageSovereign(ctx, b, 20).damageApplied, 20, 'and the blade goes in');
  tickUntil(ctx, () => b.move === 'svIdle', 2);
  // The wave is jumped: airborne over it, nothing
  b.sovereignVerse = 1;
  downbeat(b);
  tickUntil(ctx, () => b.move === 'svAuraSlam' && b.moveStage === 'windup', 12);
  ctx.damageTaken = 0;
  ctx.player.invulnTimer = 0;
  ctx.player.x = cx(b) + 70;
  ctx.player.y = FLOOR - ctx.player.h - 70;
  assert.ok(ctx.player.y + ctx.player.h < FLOOR - 14, 'the pilgrim is off the salt');
  tickUntil(ctx, () => b.sovereignWaves!.length === 0 && b.sovereignAura === 0, 6);
  assert.equal(ctx.damageTaken, 0, 'the wave ran under their jump');
});

test('The second half: the salt remembers, and he walks through the mirror', () => {
  // Tentacles: the marks go down where the pilgrim stood, four eighths of warning, then the salt comes up
  const ctx = rig({}, 900);
  const b = ctx.boss!;
  startSovereignFight(ctx);
  b.phase = 2;
  assert.deepEqual(getSovereignVerseSequence(2), ['svScreech', 'svMirrorWalk', 'svCharge', 'svScreech', 'svTentacles', 'svMirrorWalk']);
  b.sovereignVerse = 4;
  ctx.damageTaken = 0;
  downbeat(b);
  tick(ctx, DT);
  assert.equal(b.move, 'svTentacles');
  assert.equal(b.sovereignBanner?.text, SOVEREIGN_CUES.tentacles);
  const marks = b.sovereignTentacles!;
  assert.ok(marks.length >= 3 && marks.length <= 4, `${marks.length} marks`);
  assert.ok(Math.abs(marks[0].x - 914) < 1, 'the first mark is where the pilgrim stands');
  assert.ok(marks.every((m) => m.timer > 0), 'none has erupted yet');
  tick(ctx, 0.8);
  assert.ok(marks.every((m) => m.timer > 0), 'still a warning');
  assert.equal(ctx.damageTaken, 0, 'a mark on the salt hurts nobody');
  tickUntil(ctx, () => ctx.damageTaken > 0, 1);
  assert.equal(ctx.damageTaken, 1, 'standing on the mark when the salt comes up costs a mask');
  tickUntil(ctx, () => b.sovereignTentacles!.length === 0, 2);
  tickUntil(ctx, () => b.move === 'svIdle', 1);
  assert.equal(b.move, 'svIdle', 'the verse ends when the salt has settled');
  // The mirror: he sinks out of reach and comes up behind the pilgrim's back
  b.sovereignVerse = 1;
  ctx.player.x = 900;
  ctx.player.facing = 1;
  downbeat(b);
  tick(ctx, DT);
  assert.equal(b.move, 'svMirrorWalk');
  assert.equal(b.invulnerable, true);
  const target = 914 + 170;
  assert.ok(Math.abs(b.sovereignMirror!.x - target) < 1, 'he will come up behind them');
  assert.equal(damageSovereign(ctx, b, 20).deflected, true, 'nothing reaches him under the mirror');
  tick(ctx, 0.6);
  assert.equal(b.sovereignMirror!.phase, 'wait');
  assert.ok(Math.abs(cx(b) - target) <= 1, 'and under the salt he is already there');
  tick(ctx, 0.65);
  assert.equal(b.sovereignMirror!.phase, 'rise');
  tickUntil(ctx, () => b.move === 'svSlapFlurry', 1);
  assert.equal(b.move, 'svSlapFlurry', 'an ambush out of the mirror');
  assert.equal(b.sovereignMirror, null);
  assert.equal(b.invulnerable, false);
  // The second half reads faster
  assert.equal(getSovereignStepDuration(1), 60 / 96 / 2);
  assert.equal(getSovereignStepDuration(2), 60 / 108 / 2);
});

test('The crossing: the last boat is boarded only once Zazil has readied it; the salt is reached from the sunken dock', () => {
  const room = WORLD_ROOMS.espejos_de_sal;
  assert.equal(room.bossKind, 'sovereign');
  assert.equal(room.isBossRoom, true);
  assert.equal(room.biome, 'saltFlats');
  assert.equal(room.music, 'sovereignBoss');
  assert.ok(room.platforms.some((p) => p.kind === 'saltcrust' && p.y === FLOOR && p.w > 2000), 'a floor of salt under the whole arena');
  assert.ok(!room.platforms.some((p) => !p.oneWay && p.y <= 0 && p.w >= 600), 'and no ceiling: the true sky is seen');
  assert.ok(room.props.some((p) => p.kind === 'seedInlay' && Math.abs(p.x - 1250) < 1 && (p.scale ?? 1) > 2), 'the Semilla de la Vida is inlaid under the arena');
  assert.equal(room.exits.length, 1);
  assert.equal(room.exits[0].targetRoom, 'embarcadero_hundido');
  const dock = WORLD_ROOMS.embarcadero_hundido;
  const door = dock.doors!.find((d) => d.targetRoom === 'espejos_de_sal')!;
  assert.ok(door && door.requiresSaltSeaReady, 'the crossing is gated by the boat');
  assert.deepEqual(door.shutLines, SALT_BOAT_SHUT_LINES);
  assert.equal(door.label, 'Zarpar · Mar de Sal');
  // The gate itself
  const atDoor = (ready: boolean): ControllerContext => {
    const ctx = makeStubCtx({ room: dock, saltSeaReady: ready });
    ctx.audio = silentAudio;
    ctx.player.x = door.x + 20;
    ctx.player.y = door.y + 70;
    updateInteractables(ctx);
    return ctx;
  };
  const shut = atDoor(false);
  assert.equal(shut.nearbyInteractable?.label, 'Mirar · La última barca');
  shut.nearbyInteractable!.action();
  assert.equal(shut.transition, null, 'the barca does not sail');
  assert.equal(shut.activeLore?.id, 'lore_salt_boat_shut');
  assert.deepEqual(shut.activeLore?.lines, SALT_BOAT_SHUT_LINES);
  const ready = atDoor(true);
  assert.equal(ready.nearbyInteractable?.label, 'Zarpar · Mar de Sal');
  ready.nearbyInteractable!.action();
  assert.equal(ready.transition?.targetRoom, 'espejos_de_sal');
  assert.equal(ready.transition?.targetX, 120);
});

test('The verdict is kept: the flag survives the save, and the map marks the cradle', () => {
  const save = {
    version: 1,
    roomId: 'espejos_de_sal' as const,
    checkpointRoom: 'espejos_de_sal' as const,
    checkpointX: 120,
    checkpointY: 645,
    maxHp: 9,
    maxLucidez: 198,
    nailDamage: 18,
    hasDash: true,
    hasDoubleJump: true,
    visitedRooms: [],
    brokenWalls: [],
    collectedPickups: [],
    openedGates: [],
    readTablets: [],
    litBraziers: [],
    bossDefeated: false,
    elapsedSeconds: 0,
    relicsFound: 0,
    damageTaken: 0,
    endingReached: false,
    sovereignDefeated: true,
  };
  assert.equal(parseSaveData(serializeSaveData(save))?.sovereignDefeated, true);
  assert.equal(parseSaveData(serializeSaveData({ ...save, sovereignDefeated: false }))?.sovereignDefeated, false);
  assert.equal(EMPTY_ACT2_PROGRESS.sovereignDefeated, false);
  const label = getSaltSeaMapLabel({ ...EMPTY_ACT2_PROGRESS, laNotaFound: true, boatRecovered: true, tideReaderReady: true, aqueductGateOpened: true, sovereignDefeated: true });
  assert.deepEqual({ title: label.title, subtitle: label.subtitle, ready: label.ready }, { title: 'La cuna ↓', subtitle: 'Bajo los espejos', ready: true });
});

test('Canon: ÉL is never named, the Oidor speaks of his own in the future, and no author notes reach the salt', () => {
  const texts: string[] = [
    ...Object.values(SOVEREIGN_CUES),
    SOVEREIGN_DEATH_MESSAGE,
    ...SALT_BOAT_SHUT_LINES,
    SOVEREIGN_CUES.stagger,
    ...roomTexts(),
  ];
  for (const choice of ['none', 'yes', 'no', 'what'] as const) {
    const a = buildSovereignAudience({ towerBossDefeated: true, domeWatcherKilled: true, hasHarkenbell: true, starmakerChoice: choice });
    texts.push(...a.approach.lines, ...a.sentence.lines, a.approach.title, a.approach.subtitle, a.sentence.title, a.sentence.subtitle);
    const s = buildSovereignAudience({ towerBossDefeated: false, domeWatcherKilled: false, hasHarkenbell: false, starmakerChoice: choice });
    texts.push(...s.sentence.lines);
  }
  for (const t of texts) {
    assert.ok(!/\bÉl\b/.test(t), `the pronoun of the god is always the capital one: ${t}`);
    assert.ok(!/\bDios\b|\bdios\b|deidad|divinidad/i.test(t), `ÉL has no other name: ${t}`);
    assert.ok(!/Fase|FASE|Acto \d|Acto II|boss|jefe/i.test(t), `author notes stay out of the world: ${t}`);
  }
  assert.ok(texts.some((t) => /ÉL/.test(t)), 'and ÉL is spoken of');
  assert.match(buildSovereignAudience({ towerBossDefeated: true, domeWatcherKilled: true, hasHarkenbell: true, starmakerChoice: 'none' }).approach.subtitle, /Los que Serán/);
  assert.match(getSovereignStarmakerLine('yes'), /Serás juzgado/, 'of the pilgrim, in the future');
  // The hints are the world's voice, never the Oidor's speech
  for (const cue of Object.values(SOVEREIGN_CUES)) assert.ok(!/[«»]/.test(cue), `a hint, not a line: ${cue}`);
});

function roomTexts(): string[] {
  const out: string[] = [];
  for (const room of [WORLD_ROOMS.espejos_de_sal, WORLD_ROOMS.embarcadero_hundido]) {
    out.push(room.name, room.subtitle);
    for (const tab of room.loreTablets) out.push(tab.title, tab.subtitle, ...tab.lines);
    for (const d of room.doors ?? []) if (d.label) out.push(d.label, ...(d.shutLines ?? []));
  }
  return out;
}

test('Oidor renderer: balanced canvas state in every verse, no label but the world\'s hint, and the sphere where the game says', async () => {
  const makeCtx = (): { ctx: CanvasRenderingContext2D; counts: Record<string, number>; texts: string[] } => {
    const counts: Record<string, number> = {};
    const texts: string[] = [];
    const grad = { addColorStop() {} };
    const base: Record<string, unknown> = {
      save: () => {
        counts.save = (counts.save ?? 0) + 1;
      },
      restore: () => {
        counts.restore = (counts.restore ?? 0) + 1;
      },
      createRadialGradient: () => grad,
      createLinearGradient: () => grad,
      measureText: () => ({ width: 10 }),
      arc: () => {
        counts.arc = (counts.arc ?? 0) + 1;
      },
      fillText: (s: string) => {
        texts.push(s);
      },
    };
    const ctx = new Proxy(base, {
      get: (t, k: string) => (k in t ? t[k] : () => {}),
      set: (t, k: string, v) => {
        t[k] = v;
        return true;
      },
    }) as unknown as CanvasRenderingContext2D;
    return { ctx, counts, texts };
  };
  const render = (b: BossState): ReturnType<typeof makeCtx> => {
    const m = makeCtx();
    drawSovereignBoss(m.ctx, b, 1.25);
    assert.equal(m.counts.save, m.counts.restore, `save/restore balanced (${m.counts.save}/${m.counts.restore})`);
    return m;
  };
  const ctx = rig();
  const b = ctx.boss!;
  // The hearing: he stands whole, and says nothing over the arena
  tick(ctx, 0.4);
  const waiting = render(b);
  assert.deepEqual(waiting.texts, []);
  assert.ok((waiting.counts.arc ?? 0) > 12, 'silver sun, sphere, joints: round things are drawn');
  // Every verse in turn, and the kneel
  startSovereignFight(ctx);
  downbeat(b);
  tick(ctx, DT);
  render(b); // screech, nails hung
  tick(ctx, 1.5);
  render(b); // the rain
  tickUntil(ctx, () => b.move === 'svIdle', 3);
  b.sovereignVerse = 1;
  downbeat(b);
  tickUntil(ctx, () => b.move === 'svAuraSlam', 12);
  const aura = render(b);
  assert.equal(aura.texts[0], SOVEREIGN_CUES.aura, 'the hint is the only text');
  tickUntil(ctx, () => b.sovereignWaves!.length > 0, 2);
  render(b); // the slam
  b.phase = 2;
  b.sovereignVerse = 4;
  downbeat(b);
  tick(ctx, 1.5);
  render(b); // tentacles up
  tickUntil(ctx, () => b.move === 'svIdle', 3);
  b.sovereignVerse = 1;
  downbeat(b);
  tick(ctx, 0.8);
  render(b); // under the mirror
  tickUntil(ctx, () => b.move === 'svSlapFlurry', 2);
  render(b); // the ambush
  b.defeated = true;
  b.move = 'svKneel';
  const kneel = render(b);
  assert.deepEqual(kneel.texts, [], 'a kneeling witness is silent');
  assert.equal(kneel.counts.save, kneel.counts.restore);
  // The sphere drawn is the sphere hit: the centre the renderer's geometry gives is the game's
  const sp = getSovereignSphere(b);
  assert.equal(sp.r, 24);
});
