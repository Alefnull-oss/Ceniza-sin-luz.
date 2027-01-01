import type { BossState, EnemyState, Particle, ProjectileState } from '../types';
import { drawSeedOfLife } from './fungalRenderer';
import { drawAct2Enemy } from './act2Renderer';
import { drawKabutoProjectile } from './kabutoRenderer';
import { drawTowerEnemy } from './towerRenderer';
import type { DrawGlowFn } from './types';

export function drawEnemy(
  ctx: CanvasRenderingContext2D,
  e: EnemyState,
  time: number,
  drawGlow: DrawGlowFn
): void {
  const cx = e.x + e.w / 2;
  const cy = e.y + e.h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  if (e.state === 'ko') {
    ctx.globalAlpha = Math.max(0, e.koTimer / 0.35);
    ctx.scale(1.18, 0.72);
  }

  const flash = e.hitFlashTimer > 0;
  const telegraph = e.state === 'telegraph';
  const attacking = e.state === 'attack';

  if (drawTowerEnemy(ctx, e, time, drawGlow)) {
    ctx.restore();
    return;
  }

  if (drawAct2Enemy(ctx, e, time, drawGlow)) {
    ctx.restore();
    return;
  }

  if (e.kind === 'crawler') {
    const breath = Math.sin(e.animTime * 4.5) * 1.1;
    const recoil = telegraph ? -4 : attacking ? 3 : 0;
    ctx.scale(e.facing, 1);

    // Grounded contact shadow
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 20, 24, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Articulated chitin legs with lively scurrying cycle
    const legSpeed = attacking ? 26 : 14;
    ctx.strokeStyle = flash ? '#fff' : '#857774';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      const ph = Math.sin(e.animTime * legSpeed + i * 2.1);
      const footLift = Math.max(0, ph) * 5;
      const hipX = i * 11 + recoil;
      const kneeX = i * 14 + recoil - ph * 3;
      const footX = i * 16 + recoil + ph * 6;
      ctx.beginPath();
      ctx.moveTo(hipX, 11);
      ctx.lineTo(kneeX, 17 - footLift * 0.6);
      ctx.lineTo(footX, 22 - footLift);
      ctx.stroke();
    }

    // Segmented armored dorsal plates with diseased scarlet seams
    ctx.translate(recoil, breath * 0.6);
    const sg = ctx.createRadialGradient(-5, -8, 2, 0, 4, 26);
    sg.addColorStop(0, flash ? '#ffffff' : telegraph ? '#a1252e' : '#4a2e38');
    sg.addColorStop(0.65, flash ? '#ffffff' : '#251a22');
    sg.addColorStop(1, flash ? '#ffffff' : '#0f0d13');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(0, 4, 24, 17 + breath * 0.35, 0, Math.PI, 0, false);
    ctx.lineTo(25, 14);
    ctx.lineTo(-24, 15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = flash ? '#fff' : telegraph ? '#ff4f5a' : '#9c868a';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    if (!flash) {
      // Segmented plate ridges + small curved dorsal spine horns
      ctx.strokeStyle = 'rgba(202, 48, 62, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-9, -11);
      ctx.quadraticCurveTo(-13, 2, -10, 14);
      ctx.moveTo(2, -12);
      ctx.quadraticCurveTo(-2, 2, 1, 14);
      ctx.stroke();

      // Rear jagged dorsal shell ridge
      ctx.fillStyle = '#332028';
      ctx.beginPath();
      ctx.moveTo(-16, -6);
      ctx.lineTo(-22, -16);
      ctx.lineTo(-8, -11);
      ctx.closePath();
      ctx.fill();

      // Twitching mandibles snapping during telegraph/attack
      const snap = telegraph ? Math.abs(Math.sin(time * 24)) * 4 : attacking ? 4.5 : Math.sin(e.animTime * 5) * 1.2;
      ctx.strokeStyle = '#d4c3b6';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(21, 9);
      ctx.quadraticCurveTo(28, 7 - snap, 31, 13 - snap * 0.4);
      ctx.moveTo(20, 13);
      ctx.quadraticCurveTo(26, 15 + snap * 0.6, 29, 17);
      ctx.stroke();
    }

    // Glowing wet scarlet plague pustule eye
    drawGlow(ctx, 'crimson', 14, 1, telegraph ? 19 : 11, telegraph ? 0.85 : 0.6);
    ctx.fillStyle = telegraph ? '#ff737a' : '#e02d3c';
    ctx.beginPath();
    ctx.ellipse(14, 1, telegraph ? 4.8 : 3.6, telegraph ? 3.8 : 3, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd6cf';
    ctx.beginPath();
    ctx.arc(15, 0, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'moth') {
    const flapSpeed = attacking ? 26 : telegraph ? 22 : 14;
    const flap = Math.sin(time * flapSpeed + e.originX * 0.05) * 14;
    const hoverTilt = Math.max(-0.25, Math.min(0.25, e.vx * 0.001));
    ctx.rotate(hoverTilt);
    drawGlow(ctx, telegraph ? 'crimson' : 'silver', 0, 0, 32, telegraph ? 0.5 : 0.28);

    // Swept translucent ash-moth wings (hind + fore pairs)
    const wingFill = flash ? '#ffffff' : telegraph ? '#4d1b24' : '#2a2a3b';
    const wingStroke = flash ? '#ffffff' : telegraph ? '#ff646d' : '#a8a2b2';
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      // Lower hindwing
      ctx.fillStyle = flash ? '#fff' : '#1b1a26';
      ctx.strokeStyle = wingStroke;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(2, 3);
      ctx.quadraticCurveTo(18, 12 + flap * 0.35, 16, 18 + flap * 0.2);
      ctx.quadraticCurveTo(7, 16, 2, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Main scalloped forewing
      ctx.fillStyle = wingFill;
      ctx.strokeStyle = wingStroke;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(2, -4);
      ctx.quadraticCurveTo(22, -18 + flap * 0.55, 29, -2 + flap * 0.48);
      ctx.quadraticCurveTo(24, 9 + flap * 0.28, 12, 6 + flap * 0.2);
      ctx.lineTo(2, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // False-eye wing ocellus tinted with scarlet plague
      ctx.fillStyle = telegraph ? '#ff4a57' : '#d63e4a';
      ctx.beginPath();
      ctx.ellipse(16, -2 + flap * 0.36, 4.4, 3.2, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5ead8';
      ctx.beginPath();
      ctx.arc(16.8, -2.5 + flap * 0.36, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Feathered antennae
    const antW = Math.sin(time * 8 + e.originX) * 2.5;
    ctx.strokeStyle = '#c8bfb5';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-2, -11);
    ctx.quadraticCurveTo(-8, -20, -12 + antW, -22);
    ctx.moveTo(2, -11);
    ctx.quadraticCurveTo(8, -20, 12 - antW, -22);
    ctx.stroke();

    // Fuzzy moth thorax & abdomen
    ctx.fillStyle = flash ? '#fff' : '#dfd4c2';
    ctx.beginPath();
    ctx.ellipse(0, 1, 6.8, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#25151d';
    ctx.fillRect(-5, 2, 10, 2);
    ctx.fillRect(-4, 7, 8, 1.8);
  } else if (e.kind === 'weaver') {
    const crouch = telegraph ? 5 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.44)';
    ctx.beginPath();
    ctx.ellipse(0, 17, 20, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 6 multi-jointed dark arachnid legs with diseased red joints
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let s = -1; s <= 1; s += 2) {
      for (let i = 0; i < 3; i++) {
        const swing = Math.sin(e.animTime * 16 + i * 1.6 + (s === -1 ? 0 : Math.PI)) * 5;
        const kneeX = s * (16 + i * 5);
        const kneeY = -9 + crouch * 0.6 + swing * 0.45 - i * 2;
        const footX = s * (23 + i * 5);
        const footY = 17;
        ctx.strokeStyle = flash ? '#fff' : '#1b141b';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(s * 7, 2 + crouch);
        ctx.lineTo(kneeX, kneeY);
        ctx.lineTo(footX, footY);
        ctx.stroke();

        ctx.strokeStyle = flash ? '#fff' : '#9c5259';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(s * 7, 1 + crouch);
        ctx.lineTo(kneeX, kneeY);
        ctx.stroke();
      }
    }

    // Swollen dark scarlet-streaked abdomen
    ctx.translate(0, crouch);
    ctx.fillStyle = flash ? '#fff' : '#2a1219';
    ctx.strokeStyle = flash ? '#fff' : '#852834';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(-e.facing * 7, -3, 12, 10, -e.facing * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!flash) {
      ctx.fillStyle = '#cf2939';
      ctx.beginPath();
      ctx.arc(-e.facing * 10, -5, 2.4, 0, Math.PI * 2);
      ctx.arc(-e.facing * 5, -1, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pale scarred mask face
    ctx.fillStyle = flash ? '#fff' : telegraph ? '#ffc2ba' : '#dfd4c6';
    ctx.strokeStyle = '#181014';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(e.facing * 7, 1, 7.8, 9.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!flash) {
      ctx.fillStyle = telegraph ? '#e62939' : '#09090f';
      ctx.beginPath();
      ctx.ellipse(e.facing * 5.2, -1, 1.8, 2.4, 0, 0, Math.PI * 2);
      ctx.ellipse(e.facing * 9.5, -1, 1.8, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tiny weeping crimson tear line
      ctx.strokeStyle = 'rgba(196, 36, 48, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(e.facing * 5.2, 1);
      ctx.lineTo(e.facing * 5.2, 7);
      ctx.stroke();
    }
  } else if (e.kind === 'sentinel') {
    const sway = Math.sin(time * 2.1 + e.originX * 0.02) * 3;
    ctx.strokeStyle = 'rgba(239,231,214,0.34)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sway * 0.3, -170);
    ctx.lineTo(0, -16);
    ctx.stroke();

    // Rotating bronze/bone astral ring around the hanging eye sentinel
    ctx.save();
    ctx.rotate(time * (telegraph ? 2.4 : 0.7));
    ctx.strokeStyle = telegraph ? 'rgba(255,82,92,0.75)' : 'rgba(186,162,138,0.48)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawGlow(ctx, telegraph ? 'crimson' : 'silver', 0, 0, telegraph ? 56 : 38, telegraph ? 0.85 : 0.48);
    ctx.fillStyle = flash ? '#fff' : '#efe7d6';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Red veined sclera during telegraph
    if (!flash && telegraph) {
      ctx.strokeStyle = 'rgba(208,36,48,0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(-7, 2);
      ctx.moveTo(14, -1);
      ctx.lineTo(7, 1);
      ctx.stroke();
    }
    ctx.fillStyle = telegraph ? '#d62839' : '#090a10';
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.2, 9.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Burning flame aura if ignited by El Explorador's lamp!
  if (e.burnTimer > 0 && e.state !== 'ko') {
    const flick = Math.sin(time * 22 + e.originX) * 3;
    drawGlow(ctx, 'amber', 0, -4, 30, 0.5);
    ctx.fillStyle = 'rgba(255, 118, 42, 0.82)';
    ctx.beginPath();
    ctx.moveTo(-9, 6);
    ctx.quadraticCurveTo(-6 + flick, -14, 0, -18 - Math.abs(flick));
    ctx.quadraticCurveTo(6 - flick, -12, 9, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 224, 132, 0.88)';
    ctx.beginPath();
    ctx.moveTo(-4, 5);
    ctx.quadraticCurveTo(flick * 0.5, -9, 4, 5);
    ctx.closePath();
    ctx.fill();
  }

  if ((e.frenzyTimer ?? 0) > 0 && e.state !== 'ko') {
    drawGlow(ctx, 'crimson', 0, 0, Math.max(e.w, e.h) * 0.9, 0.48 + Math.sin(time * 24) * 0.14);
    ctx.strokeStyle = 'rgba(255, 64, 86, 0.85)';
    ctx.lineWidth = 1.6;
    for (let k = 0; k < 3; k++) {
      const a = time * 14 + k * 2.1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (e.w * 0.35), Math.sin(a) * (e.h * 0.35));
      ctx.lineTo(Math.cos(a + 0.3) * (e.w * 0.72), Math.sin(a - 0.2) * (e.h * 0.72));
      ctx.stroke();
    }
  }

  if ((e.stunTimer ?? 0) > 0 && e.state !== 'ko') {
    drawSeedOfLife(ctx, 0, -e.h * 0.55 - 12, 11, '#dcebff', 1.3, time * 2.5, 0.9);
  }

  ctx.restore();
}

export function drawChildFacedSpiderBoss(
  ctx: CanvasRenderingContext2D,
  boss: BossState,
  time: number,
  drawGlow: DrawGlowFn
): void {
  const cx = boss.x + boss.w / 2;
  const cy = boss.y + boss.h / 2;
  const floorY = boss.floorY;
  const flash = boss.hitFlashTimer > 0;
  const isWindup = boss.moveStage === 'windup';
  const isPhase2 = boss.phase === 2;

  ctx.save();
  if (boss.move === 'ko') {
    ctx.globalAlpha = Math.max(0.05, boss.koTimer / 1.9);
  }

  const shadowScale = Math.max(0.35, 1 - Math.max(0, floorY - (boss.y + boss.h)) / 520);
  ctx.fillStyle = `rgba(12,2,4,${0.6 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(cx, floorY - 2, 84 * shadowScale, 13.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Diseased Scarlet Plague target ring on floor during vault/ceiling drop
  if ((isWindup || boss.move === 'ceilingDrop') && boss.y + boss.h < floorY - 30) {
    ctx.strokeStyle = 'rgba(218, 36, 54, 0.78)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(boss.moveTargetX + boss.w / 2, floorY - 2, 74, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Scarlet-stained silk threads from ceiling
  ctx.strokeStyle = isPhase2 ? 'rgba(196, 52, 66, 0.42)' : 'rgba(176, 132, 136, 0.25)';
  ctx.lineWidth = 1.4;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 26, 0);
    ctx.lineTo(cx + i * 16, cy - 18);
    ctx.stroke();
  }

  // Ugly crimson plague miasma aura instead of orange!
  drawGlow(
    ctx,
    'crimson',
    cx,
    cy,
    isPhase2 ? 195 : 152,
    isWindup ? 0.56 : isPhase2 ? 0.45 : 0.3
  );

  const crouchY = isWindup && boss.move !== 'silkBarrage' ? 14 : 0;
  const bodyX = cx;
  const bodyY = cy + crouchY;

  // 8 gnarled, infected dark-crimson spider legs with bloated scarlet joint cysts
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 4; i++) {
      const stride = Math.sin(boss.legPhase + i * 1.45 + (side === -1 ? 0 : Math.PI)) * (boss.vx !== 0 ? 18 : 5);
      const reach = 58 + i * 18;
      const hipX = bodyX + side * (22 + i * 5);
      const hipY = bodyY + 6 + (i - 1.5) * 6;
      const raise = isWindup && i === 0 && boss.move === 'lunge' ? -46 : 0;
      const footX = Math.max(boss.arenaMinX - 20, Math.min(boss.arenaMaxX + 20, bodyX + side * (reach + stride)));
      const footY =
        boss.y + boss.h >= floorY - 12
          ? floorY - 2 + Math.min(0, stride * 0.4) + raise
          : bodyY + 62 + i * 10;

      const kneeX = (hipX + footX) * 0.5 + side * (24 + i * 8);
      const kneeY = Math.min(hipY, footY) - (48 + i * 10) + (isWindup ? -10 : 0);

      ctx.strokeStyle = flash ? '#ffffff' : '#160609';
      ctx.lineWidth = 9.5 - i * 0.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      // Bruised necrotic scarlet ridge along each leg
      ctx.strokeStyle = flash ? '#ffffff' : isPhase2 ? '#d42c3c' : '#8f1d28';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY - 2);
      ctx.lineTo(kneeX, kneeY - 2);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      // Swollen scarlet plague cyst at alternating knees
      if (!flash && i % 2 === 0) {
        ctx.fillStyle = '#cf2132';
        ctx.beginPath();
        ctx.arc(kneeX, kneeY + 1, 3.8 + Math.sin(time * 4 + i) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Bloated, ugly scarlet-plague abdomen dripping infected veins
  const abX = bodyX - boss.facing * 42;
  const abY = bodyY - 22 + Math.sin(time * 2.5) * 4.2;
  const ag = ctx.createRadialGradient(abX - 10, abY - 12, 8, abX, abY, 66);
  ag.addColorStop(0, flash ? '#ffffff' : '#631320');
  ag.addColorStop(0.55, flash ? '#ffffff' : '#2e0911');
  ag.addColorStop(1, flash ? '#ffffff' : '#110408');
  ctx.fillStyle = ag;
  ctx.beginPath();
  ctx.ellipse(abX, abY, 62, 47, boss.facing * -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = flash ? '#fff' : '#8f2432';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Twisted thorax bridge
  ctx.fillStyle = flash ? '#ffffff' : '#24080e';
  ctx.beginPath();
  ctx.moveTo(abX + boss.facing * 18, abY - 22);
  ctx.quadraticCurveTo(bodyX, bodyY - 28, bodyX + boss.facing * 18, bodyY - 12);
  ctx.lineTo(bodyX + boss.facing * 12, bodyY + 24);
  ctx.quadraticCurveTo(bodyX - boss.facing * 12, bodyY + 22, abX + boss.facing * 12, abY + 26);
  ctx.closePath();
  ctx.fill();

  // Throbbing grotesque scarlet plague pustules & staring blister-eyes on the abdomen
  const pores = [
    { dx: -24, dy: -14, r: 6.2 },
    { dx: -2, dy: -22, r: 4.8 },
    { dx: 18, dy: -9, r: 5.8 },
    { dx: -10, dy: 11, r: 5.0 },
    { dx: 14, dy: 15, r: 4.2 },
    { dx: -30, dy: 5, r: 3.6 },
  ];
  for (const p of pores) {
    const pulse = 0.55 + Math.sin(time * 4.2 + p.dx) * 0.4;
    const blink = Math.sin(time * 0.9 + p.dx * 0.2) > 0.92 ? 0.2 : 1;
    ctx.save();
    ctx.translate(abX + p.dx, abY + p.dy);
    ctx.scale(1, blink);
    // Dark bruised ring around each pustule
    ctx.fillStyle = 'rgba(30, 4, 8, 0.78)';
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 1.55, p.r * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
    // Swollen bright scarlet blister
    ctx.fillStyle = isPhase2
      ? `rgba(255, 58, 70, ${0.84 + pulse * 0.16})`
      : `rgba(218, 34, 48, ${0.72 + pulse * 0.28})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 1.25, p.r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    // Slit pupil / weeping core
    ctx.fillStyle = '#0d0306';
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 0.34, p.r * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Rotten blood-stained carapace collar framing the face
  ctx.fillStyle = flash ? '#ffffff' : '#3a1019';
  ctx.strokeStyle = flash ? '#fff' : '#8a2b36';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(bodyX - 28, bodyY - 22);
  ctx.lineTo(bodyX + 36, bodyY - 24);
  ctx.lineTo(bodyX + 44, bodyY + 14);
  ctx.lineTo(bodyX + 24, bodyY + 28);
  ctx.lineTo(bodyX + 8, bodyY + 19);
  ctx.lineTo(bodyX - 8, bodyY + 30);
  ctx.lineTo(bodyX - 28, bodyY + 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Grotesque warped pale child-face mask corrupted by La Plaga Escarlata
  const faceX = bodyX + boss.facing * 22;
  const faceY = bodyY + 1;
  ctx.save();
  ctx.translate(faceX, faceY);
  ctx.rotate(isWindup ? boss.facing * 0.14 : Math.sin(time * 1.9) * 0.045);

  ctx.fillStyle = '#0b0305';
  ctx.beginPath();
  ctx.ellipse(0, 0, 36, 40, 0, 0, Math.PI * 2);
  ctx.fill();

  const faceGrad = ctx.createRadialGradient(-6, -12, 4, 0, 2, 39);
  if (flash) {
    faceGrad.addColorStop(0, '#ffffff');
    faceGrad.addColorStop(1, '#ffffff');
  } else {
    // Sickly ash-stained bone grey instead of warm cream
    faceGrad.addColorStop(0, '#dfd4cc');
    faceGrad.addColorStop(0.55, '#b69c98');
    faceGrad.addColorStop(1, '#5e282e');
  }
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.bezierCurveTo(27, -32, 34, -8, 29, 14);
  ctx.bezierCurveTo(25, 31, 11, 36, 0, 37);
  ctx.bezierCurveTo(-12, 36, -24, 30, -29, 13);
  ctx.bezierCurveTo(-34, -9, -26, -32, 0, -34);
  ctx.closePath();
  ctx.fill();

  // Matted greasy dark-maroon hair fringe
  ctx.fillStyle = '#18070a';
  ctx.beginPath();
  ctx.moveTo(-29, 4);
  ctx.quadraticCurveTo(-24, -34, 0, -36);
  ctx.quadraticCurveTo(24, -34, 29, 4);
  ctx.quadraticCurveTo(24, -14, 18, -10);
  ctx.quadraticCurveTo(12, -22, 4, -15);
  ctx.quadraticCurveTo(-2, -26, -10, -15);
  ctx.quadraticCurveTo(-18, -22, -22, -10);
  ctx.quadraticCurveTo(-25, -14, -29, 4);
  ctx.closePath();
  ctx.fill();

  if (!flash) {
    // Bruised infected cheek blotches
    ctx.fillStyle = 'rgba(176, 26, 40, 0.36)';
    ctx.beginPath();
    ctx.ellipse(-14, 11, 8, 5, 0.1, 0, Math.PI * 2);
    ctx.ellipse(14, 12, 8.2, 4.8, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Weeping scarlet ichor tears running down from both eye sockets
    ctx.strokeStyle = isPhase2 ? 'rgba(255, 42, 58, 0.94)' : 'rgba(196, 24, 40, 0.85)';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, 6);
    ctx.quadraticCurveTo(-13, 20, -9, 34);
    ctx.moveTo(11, 6);
    ctx.quadraticCurveTo(13, 20, 9, 34);
    ctx.moveTo(-14, 8);
    ctx.lineTo(-16, 18);
    ctx.stroke();

    // Hollow sunken asymmetrical eye sockets
    const eyeOpen = isWindup ? 10.5 : 8.5;
    ctx.fillStyle = '#090305';
    ctx.beginPath();
    ctx.ellipse(-11, -1, 7.2, eyeOpen, 0.14, 0, Math.PI * 2);
    ctx.ellipse(11, -2, 6.4, eyeOpen * 0.92, -0.12, 0, Math.PI * 2);
    ctx.fill();

    // Glowing wet crimson pupils
    const pupilColor = isWindup || isPhase2 ? '#ff4757' : '#d62839';
    ctx.fillStyle = pupilColor;
    ctx.beginPath();
    ctx.arc(-10.5 + boss.facing * 1.4, -1.5, isWindup ? 3.2 : 2.4, 0, Math.PI * 2);
    ctx.arc(11.5 + boss.facing * 1.4, -1.8, isWindup ? 3.0 : 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Jagged infected mouth weeping scarlet mist
    ctx.fillStyle = '#120306';
    if (boss.mouthOpen > 0.25 || boss.move === 'silkBarrage') {
      const mh = 6 + boss.mouthOpen * 8.5;
      ctx.beginPath();
      ctx.ellipse(0, 20, 7.6, mh, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c92132';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#3b0e16';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-8, 22);
      ctx.quadraticCurveTo(0, 17, 8, 23);
      ctx.stroke();
    }

    // Spreading crimson plague fissures across porcelain face
    if (boss.crackLevel >= 1) {
      ctx.strokeStyle = boss.crackLevel === 2 ? '#ff3848' : '#7a1622';
      ctx.lineWidth = boss.crackLevel === 2 ? 2.6 : 1.9;
      ctx.beginPath();
      ctx.moveTo(-17, -24);
      ctx.lineTo(-10, -8);
      ctx.lineTo(-14, 2);
      ctx.lineTo(-4, 10);
      if (boss.crackLevel === 2) {
        ctx.moveTo(16, -18);
        ctx.lineTo(10, -4);
        ctx.lineTo(19, 12);
      }
      ctx.stroke();
    }
  }

  ctx.restore();

  // Burning flames clinging to the boss if ignited by El Explorador!
  if (boss.burnTimer > 0 && boss.move !== 'ko') {
    drawGlow(ctx, 'amber', bodyX, bodyY - 12, 90, 0.34);
    for (let k = -1; k <= 1; k++) {
      const fx = bodyX + k * 28;
      const fy = bodyY - 18 + Math.sin(time * 18 + k * 2) * 5;
      ctx.fillStyle = 'rgba(255, 118, 40, 0.8)';
      ctx.beginPath();
      ctx.moveTo(fx - 10, fy + 16);
      ctx.quadraticCurveTo(fx, fy - 18, fx + 10, fy + 16);
      ctx.closePath();
      ctx.fill();
    }
  }

  if ((boss.frenzyTimer ?? 0) > 0 && boss.move !== 'ko') {
    drawGlow(ctx, 'crimson', bodyX, bodyY, 175, 0.58 + Math.sin(time * 20) * 0.15);
  }

  ctx.restore();
}

export function drawProjectiles(
  ctx: CanvasRenderingContext2D,
  list: ProjectileState[],
  time: number,
  drawGlow: DrawGlowFn
): void {
  for (const pr of list) {
    if (drawKabutoProjectile(ctx, pr, time, drawGlow)) continue;
    // ---- Act 2 crimson-fauna projectile styles --------------------------------
    if (pr.style === 'wave' && pr.floorY !== undefined && pr.color === 'scarlet') {
      // Racing crest of veta glass shards sent by the brute's slam
      const size = pr.size ?? 1;
      const hgt = 66 * size;
      const fade = Math.min(1, pr.life * 3);
      ctx.save();
      ctx.translate(pr.x, pr.floorY);
      ctx.globalAlpha = fade;
      drawGlow(ctx, 'crimson', 0, -hgt * 0.4, hgt * 0.8, 0.55);
      ctx.fillStyle = '#8c1b2c';
      ctx.strokeStyle = '#ff8d93';
      ctx.lineWidth = 1.2;
      for (let k = 0; k < 4; k++) {
        const u = k / 3;
        const x = (u - 0.5) * 22;
        const hh = hgt * (0.55 + 0.45 * Math.sin(u * Math.PI));
        ctx.beginPath();
        ctx.moveTo(x - 4, 0);
        ctx.lineTo(x + Math.sign(pr.vx) * 2, -hh);
        ctx.lineTo(x + 4, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(255,140,130,${0.4 * fade})`;
      ctx.fillRect(-14, -3, 28, 3);
      ctx.restore();
      continue;
    }

    if (pr.style === 'pillar' && pr.floorY !== undefined && pr.color === 'pale') {
      // Lunar convert's moonlight: a pale disc marks the floor, then a column falls
      ctx.save();
      if ((pr.tell ?? 0) > 0) {
        const prog = 1 - (pr.tell ?? 0) / ((pr.maxLife - 0.7) || 0.5);
        ctx.translate(pr.x, pr.floorY);
        ctx.scale(1, 0.3);
        ctx.strokeStyle = `rgba(226,236,248,${0.35 + prog * 0.5})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 46 - prog * 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(226,236,248,${0.12 + prog * 0.3})`;
        ctx.beginPath();
        ctx.arc(0, 0, 40 - prog * 10, 0, Math.PI * 2);
        ctx.arc(12 - prog * 3, -2, 34 - prog * 9, 0, Math.PI * 2, true);
        ctx.fill('evenodd');
      } else {
        const active = Math.min(1, pr.life / 0.7);
        const hgt = 230 * Math.min(1, (0.7 - pr.life) * 8 + 0.2);
        ctx.translate(pr.x, pr.floorY);
        ctx.globalAlpha = active * 0.85;
        drawGlow(ctx, 'silver', 0, -hgt * 0.5, hgt * 0.7, 0.6);
        const pg = ctx.createLinearGradient(-22, 0, 22, 0);
        pg.addColorStop(0, 'rgba(226,236,248,0)');
        pg.addColorStop(0.5, 'rgba(244,247,252,0.92)');
        pg.addColorStop(1, 'rgba(226,236,248,0)');
        ctx.fillStyle = pg;
        ctx.fillRect(-22, -hgt, 44, hgt);
        for (let k = 0; k < 4; k++) {
          const u = (time * 2 + k / 4) % 1;
          ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - u)})`;
          ctx.beginPath();
          ctx.arc(0, -hgt + u * hgt, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      continue;
    }

    // ---- Act 1.5 carillon projectile styles ----------------------------------
    if (pr.style === 'wave' && pr.floorY !== undefined) {
      const size = pr.size ?? 1;
      const hgt = 66 * size;
      const fade = Math.min(1, pr.life * 2.5);
      ctx.save();
      ctx.translate(pr.x, pr.floorY);
      ctx.globalAlpha = fade;
      drawGlow(ctx, 'silver', 0, -hgt * 0.5, hgt * 0.9, 0.7);
      // Tall resonant crescent sweeping along the floor
      ctx.strokeStyle = 'rgba(226, 236, 252, 0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(14, -hgt * 0.5, 0, -hgt);
      ctx.quadraticCurveTo(-14, -hgt * 0.5, 0, 0);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(168, 199, 216, 0.55)';
      ctx.lineWidth = 9;
      ctx.globalAlpha = fade * 0.45;
      ctx.stroke();
      ctx.globalAlpha = fade;
      // Inner harmonic overtones
      ctx.strokeStyle = 'rgba(246, 249, 255, 0.6)';
      ctx.lineWidth = 1.3;
      for (let k = 1; k <= 3; k++) {
        const u = k / 4;
        ctx.beginPath();
        ctx.moveTo(0, -hgt * u);
        ctx.lineTo(pr.vx > 0 ? 10 * u : -10 * u, -hgt * (u + 0.12));
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(0, -hgt * 0.5);
      ctx.scale(0.6, 1);
      drawSeedOfLife(ctx, 0, 0, hgt * 0.3, '#f2f6ff', 1.5, time * 2.4 * (pr.vx > 0 ? 1 : -1), 0.9);
      ctx.restore();
      ctx.restore();
      continue;
    }

    if (pr.style === 'pillar' && pr.floorY !== undefined) {
      ctx.save();
      if ((pr.tell ?? 0) > 0) {
        // Telegraph: a Seed of Life carved on the floor lights up and tightens
        const prog = 1 - (pr.tell ?? 0) / ((pr.maxLife - 0.7) || 0.5);
        ctx.translate(pr.x, pr.floorY);
        ctx.scale(1, 0.3);
        const r = 44 - prog * 14;
        drawSeedOfLife(ctx, 0, 0, r, `rgba(255, 214, 150, ${0.35 + prog * 0.5})`, 2.2, 0, 1);
        ctx.strokeStyle = `rgba(255, 226, 171, ${0.3 + prog * 0.4})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Eruption: a resonant column of sound climbing to the vault
        const active = Math.min(1, pr.life / 0.7);
        const hgt = 230 * Math.min(1, (0.7 - pr.life) * 8 + 0.2);
        ctx.translate(pr.x, pr.floorY);
        ctx.globalAlpha = active * 0.9;
        drawGlow(ctx, 'amber', 0, -hgt * 0.5, hgt * 0.7, 0.6);
        const pg = ctx.createLinearGradient(-22, 0, 22, 0);
        pg.addColorStop(0, 'rgba(255, 226, 171, 0)');
        pg.addColorStop(0.5, 'rgba(255, 238, 204, 0.9)');
        pg.addColorStop(1, 'rgba(255, 226, 171, 0)');
        ctx.fillStyle = pg;
        ctx.fillRect(-22, -hgt, 44, hgt);
        for (let k = 0; k < 3; k++) {
          const u = ((time * 1.6 + k / 3) % 1);
          ctx.save();
          ctx.translate(0, -u * hgt);
          ctx.scale(1, 0.5);
          drawSeedOfLife(ctx, 0, 0, 16, `rgba(255, 244, 220, ${0.7 * (1 - u)})`, 1.3, time * 3, 1);
          ctx.restore();
        }
      }
      ctx.restore();
      continue;
    }

    if (pr.style === 'seedRing') {
      const fade = Math.min(1, pr.life * 3);
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.globalAlpha = fade;
      drawGlow(ctx, pr.color === 'amber' ? 'amber' : 'silver', 0, 0, 30, 0.6);
      const spin = Math.atan2(pr.vy, pr.vx) * 1.4 + time * 4;
      drawSeedOfLife(ctx, 0, 0, 14, pr.color === 'ivory' ? '#f6f9ff' : '#e2ecfa', 1.6, spin, 0.95);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      continue;
    }

    if (pr.style === 'spore' && pr.floorY !== undefined) {
      ctx.save();
      if ((pr.tell ?? 0) > 0) {
        // Cord dropping from the ceiling where the spore will fall
        const drop = 1 - (pr.tell ?? 0) / 0.5;
        const endY = 60 + drop * (pr.floorY - 80);
        ctx.strokeStyle = `rgba(240, 236, 228, ${0.35 + drop * 0.35})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pr.x, 40);
        ctx.lineTo(pr.x + Math.sin(time * 9) * 2, endY);
        ctx.stroke();
        drawGlow(ctx, 'ivory', pr.x, 60, 24, 0.35);
        drawSeedOfLife(ctx, pr.x, 60, 9, '#f6f3ec', 1.2, time * 2, 0.8);
      } else {
        // Falling club-shaped spore, wobbling, trailing pale dust
        const wobble = Math.sin(time * 11 + pr.x) * 0.25;
        ctx.translate(pr.x, pr.y);
        ctx.rotate(wobble);
        drawGlow(ctx, 'ivory', 0, 0, 28, 0.55);
        ctx.fillStyle = '#f6f3ec';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, 0, 7, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(244, 240, 232, 0.6)';
        ctx.beginPath();
        ctx.moveTo(-4, 8);
        ctx.quadraticCurveTo(-10, 14, -12, 22);
        ctx.moveTo(4, 8);
        ctx.quadraticCurveTo(9, 15, 10, 23);
        ctx.stroke();
        ctx.fillStyle = `rgba(246, 243, 236, ${0.2 + Math.sin(time * 9) * 0.1})`;
        ctx.beginPath();
        ctx.arc(0, -16, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      continue;
    }

    if (pr.style === 'wail') {
      // Echo of a crying child: a pale orb with a faint, sorrowful little face
      const fade = Math.min(1, pr.life * 1.6) * 0.85;
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.globalAlpha = fade;
      drawGlow(ctx, 'ivory', 0, 0, 34, 0.5);
      ctx.fillStyle = '#f8f6f2';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(70, 72, 84, 0.75)';
      ctx.beginPath();
      ctx.arc(-3.6, -2.4, 1.5, 0, Math.PI * 2);
      ctx.arc(3.6, -2.4, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(70, 72, 84, 0.7)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 4.2 + Math.sin(time * 14) * 0.6, 2.4, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Tear tracks
      ctx.strokeStyle = 'rgba(168, 199, 216, 0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-3.6, -1);
      ctx.lineTo(-4.4, 5 + (time * 20) % 6);
      ctx.moveTo(3.6, -1);
      ctx.lineTo(4.2, 4 + (time * 17) % 6);
      ctx.stroke();
      drawSeedOfLife(ctx, 0, 0, 15, 'rgba(240, 246, 255, 0.5)', 1, time * 1.5, 1);
      ctx.restore();
      continue;
    }

    if (pr.style === 'seedWave') {
      const fade = Math.min(1, pr.life / Math.max(0.01, pr.maxLife * 0.45));
      const ageFrac = Math.max(0, Math.min(1, 1 - pr.life / Math.max(0.01, pr.maxLife)));
      const ang = Math.atan2(pr.vy, pr.vx);

      // Flowing tapered comet ribbon trail in world space
      if (pr.trail && pr.trail.length >= 2) {
        const pts = pr.trail;
        ctx.save();
        ctx.lineCap = 'round';
        for (let k = 1; k < pts.length; k++) {
          const u = k / pts.length;
          const prev = pts[k - 1];
          const curr = pts[k];
          ctx.globalAlpha = fade * u * 0.34;
          ctx.strokeStyle = '#7eaed8';
          ctx.lineWidth = (4 + u * 26) * (0.85 + ageFrac * 0.25);
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();

          ctx.globalAlpha = fade * u * 0.62;
          ctx.strokeStyle = '#eaf4ff';
          ctx.lineWidth = 2 + u * 9;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
        }
        // Drifting secondary echo ring glyph near mid-tail
        const echoPt = pts[Math.floor(pts.length * 0.45)];
        ctx.globalAlpha = fade * 0.38;
        ctx.strokeStyle = '#d4e8fa';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(echoPt.x, echoPt.y, 12 + ageFrac * 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      ctx.globalAlpha = fade;
      const scaleWave = 1 + ageFrac * 0.34;
      drawGlow(ctx, 'silver', 0, 0, 52 * scaleWave, 0.78);
      // Triple concentric harmonic silver sound-wave crescents
      ctx.strokeStyle = 'rgba(244, 249, 255, 0.96)';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(-8, 0, 26 * scaleWave, -0.98, 0.98);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(176, 208, 232, 0.72)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(-18, 0, 23 * scaleWave, -0.84, 0.84);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(128, 174, 214, 0.48)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(-28, 0, 19 * scaleWave, -0.68, 0.68);
      ctx.stroke();
      // Luminous Seed of Life core carried inside the sound-wave
      drawSeedOfLife(ctx, 0, 0, 14.5 * (1 + ageFrac * 0.16), '#f5faff', 1.6, time * 5.8, 0.98);
      ctx.restore();
      continue;
    }

    if (pr.style === 'fungalTentacle' && pr.floorY !== undefined) {
      const age = pr.maxLife - pr.life;
      const grow = Math.min(1, age / 0.11);
      const fade = Math.min(1, pr.life / 0.16);
      const hgt = 155 * grow;
      const bend = Math.sin(pr.x * 0.1 + time * 14) * 5.5;
      ctx.save();
      ctx.translate(pr.x, pr.floorY);
      ctx.globalAlpha = fade;
      drawGlow(ctx, 'ivory', 0, -hgt * 0.48, 76, 0.66);

      // Floor shockwave ring & mycelium crack burst
      const shockProg = Math.min(1, age / 0.24);
      ctx.strokeStyle = `rgba(244, 246, 252, ${(1 - shockProg) * 0.75})`;
      ctx.lineWidth = 2.4 * (1 - shockProg) + 0.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 18 + shockProg * 36, 4 + shockProg * 7, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(238, 242, 250, 0.9)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 26 * fade, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Twin miniature flanking white cordyceps shoots erupting from base
      for (const side of [-1, 1] as const) {
        const subH = 44 * grow;
        ctx.fillStyle = '#e7e4dc';
        ctx.strokeStyle = '#332f38';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(side * 10, 0);
        ctx.quadraticCurveTo(side * 22, -subH * 0.55, side * 26, -subH);
        ctx.quadraticCurveTo(side * 14, -subH * 0.45, side * 18, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Main sharp tapering white cordyceps spire with dark chitin contrast rim
      ctx.fillStyle = '#f5f2eb';
      ctx.strokeStyle = '#2a262e';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-15, 0);
      ctx.quadraticCurveTo(-8.5 + bend * 0.5, -hgt * 0.55, bend, -hgt);
      ctx.quadraticCurveTo(8.5 + bend * 0.5, -hgt * 0.55, 15, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crisp inner ivory rim glow
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-10, -2);
      ctx.quadraticCurveTo(-4 + bend * 0.5, -hgt * 0.55, bend, -hgt + 3);
      ctx.quadraticCurveTo(4 + bend * 0.5, -hgt * 0.55, 10, -2);
      ctx.stroke();

      // Pulsing luminous central mycelial vein from base to tip
      ctx.strokeStyle = `rgba(220, 236, 255, ${0.65 + Math.sin(time * 22 + pr.x) * 0.25})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.quadraticCurveTo(bend * 0.55, -hgt * 0.52, bend, -hgt + 8);
      ctx.stroke();

      // Dark chitinous rings & staggered razor side thorns along the white tentacle
      for (let k = 1; k <= 5; k++) {
        const u = k / 6;
        const ry = -hgt * u;
        const rw = 14.5 * (1 - u * 0.72);
        const rx = bend * u * u;
        ctx.strokeStyle = 'rgba(92, 86, 94, 0.68)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(rx - rw, ry);
        ctx.lineTo(rx + rw, ry);
        ctx.stroke();
        if (k === 1 || k === 2 || k === 3 || k === 4) {
          const dir = k % 2 === 0 ? 1 : -1;
          const thornLen = k === 4 ? 14 : 22;
          ctx.fillStyle = '#fbfaf6';
          ctx.strokeStyle = '#312c36';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(rx, ry + 5);
          ctx.lineTo(rx + dir * thornLen, ry - 18);
          ctx.lineTo(rx, ry - 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
      continue;
    }

    if (pr.style === 'sonicCrescent') {
      const ang = Math.atan2(pr.vy, pr.vx);
      const deflected = Boolean(pr.deflected);
      if (pr.trail && pr.trail.length > 1) {
        ctx.save();
        ctx.lineCap = 'round';
        for (let k = 1; k < pr.trail.length; k++) {
          const u = k / pr.trail.length;
          ctx.globalAlpha = u * 0.55;
          ctx.strokeStyle = deflected ? '#ffd97a' : '#8ad6ff';
          ctx.lineWidth = 1.6 + u * 5;
          ctx.beginPath();
          ctx.moveTo(pr.trail[k - 1].x, pr.trail[k - 1].y);
          ctx.lineTo(pr.trail[k].x, pr.trail[k].y);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      drawGlow(ctx, deflected ? 'amber' : 'silver', 0, 0, pr.radius * 3.4, 0.85);
      ctx.fillStyle = deflected ? '#ffe9a8' : '#e8f7ff';
      ctx.strokeStyle = deflected ? '#f59e0b' : '#7ac8f8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius + 4, -1.05, 1.05);
      ctx.quadraticCurveTo(3, 0, Math.cos(-1.05) * (pr.radius + 4), Math.sin(-1.05) * (pr.radius + 4));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      continue;
    }

    if (pr.style === 'prismOrb') {
      const deflected = Boolean(pr.deflected);
      if (pr.trail && pr.trail.length > 1) {
        ctx.save();
        ctx.lineCap = 'round';
        for (let k = 1; k < pr.trail.length; k++) {
          const u = k / pr.trail.length;
          ctx.globalAlpha = u * 0.52;
          ctx.strokeStyle = pr.parryable ? '#ffe28a' : '#7cd8ff';
          ctx.lineWidth = 1.4 + u * 4.5;
          ctx.beginPath();
          ctx.moveTo(pr.trail[k - 1].x, pr.trail[k - 1].y);
          ctx.lineTo(pr.trail[k].x, pr.trail[k].y);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(time * 7 + pr.x * 0.02);
      drawGlow(ctx, pr.parryable || deflected ? 'amber' : 'silver', 0, 0, pr.radius * 3.5, 0.88);
      const r = pr.radius + 1.5;
      ctx.fillStyle = deflected ? '#fff0b8' : pr.parryable ? '#ffe696' : '#d6f0ff';
      ctx.strokeStyle = pr.parryable ? '#ff9f40' : '#4faee8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.85, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.85, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      continue;
    }

    if (pr.style === 'goldenNote') {
      const deflected = Boolean(pr.deflected);
      if (pr.trail && pr.trail.length > 1) {
        ctx.save();
        ctx.strokeStyle = deflected ? 'rgba(155, 232, 255, 0.72)' : 'rgba(255, 214, 110, 0.65)';
        ctx.lineWidth = deflected ? 6 : 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let k = 0; k < pr.trail.length; k++) {
          const pt = pr.trail[k];
          if (k === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.translate(pr.x, pr.y);
      drawGlow(ctx, deflected ? 'silver' : 'amber', 0, 0, pr.radius * 3.8, 0.92);
      ctx.fillStyle = deflected ? '#e8f7ff' : '#ffe696';
      ctx.strokeStyle = deflected ? '#66caff' : '#ffae3d';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius + Math.sin(time * 18) * 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Small engraved eighth-note diamond inside
      ctx.fillStyle = deflected ? '#21486b' : '#4a2b06';
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(5, 0);
      ctx.lineTo(0, 5);
      ctx.lineTo(-5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      continue;
    }

    ctx.save();
    ctx.translate(pr.x, pr.y);
    const color =
      pr.color === 'scarlet'
        ? '#e0283c'
        : pr.color === 'amber'
          ? '#e2964e'
          : pr.color === 'silver'
            ? '#a8c7d8'
            : pr.color === 'pale'
              ? '#f6f3ec'
              : '#efe7d6';
    const glowKey = pr.color === 'scarlet' ? 'crimson' : pr.color === 'pale' ? 'ivory' : pr.color;
    drawGlow(ctx, glowKey, 0, 0, pr.radius * 3.1, 0.85);

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, pr.radius + Math.sin(time * 12) * 1.2, 0, Math.PI * 2);
    ctx.fill();

    if (pr.fromBoss) {
      ctx.fillStyle = '#090305';
      ctx.beginPath();
      ctx.ellipse(0, 0, pr.radius * 0.28, pr.radius * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D, pool: Particle[]): void {
  for (let i = 0; i < pool.length; i++) {
    const pt = pool[i];
    if (!pt.active) continue;
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    if (pt.kind === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2.6 * a;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (1.85 - a), 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.kind === 'spark') {
      const spd = Math.hypot(pt.vx, pt.vy);
      if (spd > 15) {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1.2, pt.size * 0.75 * a);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x - (pt.vx / spd) * (8 + pt.size * 2), pt.y - (pt.vy / spd) * (8 + pt.size * 2));
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(0.8, pt.size * a), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (pt.kind === 'flame') {
      const h = pt.size * (1.2 + a * 1.4);
      const w = pt.size * (0.45 + a * 0.45);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(pt.x - w, pt.y + h * 0.3);
      ctx.quadraticCurveTo(pt.x, pt.y - h, pt.x + w, pt.y + h * 0.3);
      ctx.closePath();
      ctx.fill();
    } else if (pt.kind === 'seed') {
      drawSeedOfLife(
        ctx,
        pt.x,
        pt.y,
        Math.max(1.8, pt.size * (0.65 + (1 - a) * 0.65)),
        pt.color,
        1.05,
        (pt.maxLife - pt.life) * 0.9,
        a
      );
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(0.8, pt.size * (pt.kind === 'ash' ? 1 : a)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
