import { ArtTextureLibrary, fbm } from '../artTextures';
import { getSlashHitbox } from '../physics';
import type { PlayerState } from '../types';
import type { DrawGlowFn } from './types';

export function drawDashGhost(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  alpha: number
): void {
  ctx.save();
  ctx.translate(x + 14, y + 48);
  ctx.scale(facing, 1);
  ctx.globalAlpha = alpha * 0.42;

  ctx.fillStyle = '#9c1f2b';
  ctx.beginPath();
  ctx.moveTo(-10, -46);
  ctx.quadraticCurveTo(0, -56, 12, -38);
  ctx.lineTo(16, -8);
  ctx.lineTo(-16, -6);
  ctx.lineTo(-22, -26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawSerratedGreatsword(
  ctx: CanvasRenderingContext2D,
  length: number,
  flash: boolean,
  isSwinging: boolean
): void {
  ctx.save();

  ctx.fillStyle = flash ? '#ffffff' : '#2a1618';
  ctx.fillRect(-17, -2.5, 16, 5);
  ctx.strokeStyle = flash ? '#ffffff' : '#8a6d4b';
  ctx.lineWidth = 0.9;
  for (let hx = -14; hx <= -4; hx += 3.5) {
    ctx.beginPath();
    ctx.moveTo(hx, -2.5);
    ctx.lineTo(hx + 1.5, 2.5);
    ctx.stroke();
  }

  ctx.fillStyle = flash ? '#ffffff' : '#8f98ad';
  ctx.strokeStyle = '#090a10';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(-19, 0, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = flash ? '#ffffff' : '#4a5063';
  ctx.strokeStyle = '#090a10';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-2, -10.5);
  ctx.lineTo(3, -8);
  ctx.lineTo(3, 8);
  ctx.lineTo(-2, 10.5);
  ctx.lineTo(-4, 6);
  ctx.lineTo(-1, 2.5);
  ctx.lineTo(-1, -2.5);
  ctx.lineTo(-4, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const tipX = length;
  const baseW = 7.4;
  const grad = ctx.createLinearGradient(0, -baseW, length, baseW);
  if (flash) {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#ffffff');
  } else if (isSwinging) {
    grad.addColorStop(0, '#eef3fb');
    grad.addColorStop(0.55, '#b8c3d6');
    grad.addColorStop(1, '#d88c86');
  } else {
    grad.addColorStop(0, '#8d98b0');
    grad.addColorStop(0.45, '#464d61');
    grad.addColorStop(0.85, '#6b3b40');
    grad.addColorStop(1, '#d4dce9');
  }

  ctx.fillStyle = grad;
  ctx.strokeStyle = '#090a0f';
  ctx.lineWidth = 1.45;
  ctx.lineJoin = 'miter';
  ctx.beginPath();
  ctx.moveTo(2, -baseW * 0.72);

  const teeth = 6;
  const startTooth = 8;
  const toothSpan = (length - 20) / teeth;
  for (let i = 0; i < teeth; i++) {
    const x0 = startTooth + i * toothSpan;
    const peakX = x0 + toothSpan * 0.56;
    const dipX = x0 + toothSpan;
    const taper = 1 - i * 0.045;
    ctx.lineTo(x0, -baseW * 0.65 * taper);
    ctx.lineTo(peakX, -baseW * 1.42 * taper);
    ctx.lineTo(dipX, -baseW * 0.45 * taper);
  }

  ctx.lineTo(tipX - 8, -baseW * 0.9);
  ctx.lineTo(tipX, 0);
  ctx.lineTo(tipX - 10, baseW * 0.65);

  ctx.lineTo(length * 0.72, baseW * 0.88);
  ctx.lineTo(length * 0.68, baseW * 0.58);
  ctx.lineTo(length * 0.36, baseW * 0.92);
  ctx.lineTo(length * 0.32, baseW * 0.62);
  ctx.lineTo(2, baseW * 0.86);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    ctx.strokeStyle = isSwinging ? '#ffffff' : 'rgba(235,241,250,0.78)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(4, baseW * 0.78);
    ctx.lineTo(length * 0.32, baseW * 0.55);
    ctx.lineTo(length * 0.36, baseW * 0.82);
    ctx.lineTo(length * 0.68, baseW * 0.52);
    ctx.lineTo(length * 0.72, baseW * 0.8);
    ctx.lineTo(tipX - 2, 0);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(138, 28, 38, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(7, 1.2);
    ctx.lineTo(length * 0.78, 0.4);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  p: PlayerState,
  time: number,
  art: ArtTextureLibrary,
  drawGlow: DrawGlowFn
): void {
  const cx = p.x + p.w / 2;
  const bottomY = p.y + p.h;
  const invulnBlink = p.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0;
  const flash = p.hitFlashTimer > 0;
  const running = p.grounded && Math.abs(p.vx) > 25;

  ctx.save();
  if (invulnBlink) ctx.globalAlpha = 0.58;

  if (p.grounded) {
    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    ctx.beginPath();
    ctx.ellipse(cx, bottomY + 1, 18, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawGlow(ctx, 'crimson', cx, p.y + 22, 42, 0.2);

  if (p.cloakPoints.length >= 2) {
    const windWave = Math.sin(time * 6.5) * 3.5 + fbm(art.noise, cx * 0.01, time * 1.6, 2) * 5;
    ctx.fillStyle = flash ? '#ffffff' : '#430b13';
    ctx.beginPath();
    ctx.moveTo(cx - p.facing * 5, p.y + 18);
    for (let i = 1; i < p.cloakPoints.length; i++) {
      ctx.lineTo(
        p.cloakPoints[i].x - p.facing * (i * 3.4) + windWave * (i * 0.2),
        p.cloakPoints[i].y + 2
      );
    }
    for (let i = p.cloakPoints.length - 1; i >= 1; i--) {
      ctx.lineTo(
        p.cloakPoints[i].x + p.facing * (9 - i * 1.3),
        p.cloakPoints[i].y + 9
      );
    }
    ctx.closePath();
    ctx.fill();

    const cloakGrad = ctx.createLinearGradient(
      cx,
      p.y + 14,
      p.cloakPoints[p.cloakPoints.length - 1].x,
      p.cloakPoints[p.cloakPoints.length - 1].y + 12
    );
    if (flash) {
      cloakGrad.addColorStop(0, '#ffffff');
      cloakGrad.addColorStop(1, '#ffffff');
    } else {
      cloakGrad.addColorStop(0, '#b92635');
      cloakGrad.addColorStop(0.6, '#871622');
      cloakGrad.addColorStop(1, '#4c0a12');
    }
    ctx.fillStyle = cloakGrad;
    ctx.strokeStyle = flash ? '#ffffff' : '#e0585e';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - p.facing * 8, p.y + 15);
    for (let i = 1; i < p.cloakPoints.length; i++) {
      ctx.lineTo(
        p.cloakPoints[i].x - p.facing * (i * 2.5) + windWave * (i * 0.14),
        p.cloakPoints[i].y
      );
    }
    const tail = p.cloakPoints[p.cloakPoints.length - 1];
    ctx.lineTo(tail.x - p.facing * 12 + windWave * 0.6, tail.y + 9);
    ctx.lineTo(tail.x + p.facing * 2, tail.y + 3);
    for (let i = p.cloakPoints.length - 2; i >= 1; i--) {
      ctx.lineTo(p.cloakPoints[i].x + p.facing * (8 - i * 1.1), p.cloakPoints[i].y + 5);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (p.healing) {
    drawGlow(ctx, 'silver', cx, p.y + 24, 56, 0.78);
  }

  if (p.rollTimer > 0 || p.landRollTimer > 0) {
    const isLandRoll = p.landRollTimer > 0 && p.rollTimer <= 0;
    const duration = isLandRoll ? 0.28 : 0.24;
    const rem = isLandRoll ? p.landRollTimer : p.rollTimer;
    const dir = isLandRoll ? p.landRollDir : p.rollDir;
    const prog = Math.max(0, Math.min(1, 1 - rem / duration));

    ctx.save();
    ctx.translate(cx, bottomY - (isLandRoll ? 17 : 22) + Math.sin(prog * Math.PI) * (isLandRoll ? -4 : 0));
    const spin = prog * Math.PI * 2 * dir;
    ctx.rotate(spin);

    // Trailing crimson scarf ribbon around the rolling silhouette
    ctx.strokeStyle = flash ? '#ffffff' : 'rgba(224, 96, 102, 0.78)';
    ctx.lineWidth = isLandRoll ? 3.2 : 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, isLandRoll ? 21 : 20, -1.0, 1.45);
    ctx.stroke();

    // Tucked armored pilgrim body
    ctx.fillStyle = flash ? '#ffffff' : '#8e1c28';
    ctx.strokeStyle = flash ? '#ffffff' : '#f0767e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, isLandRoll ? 16 : 17, isLandRoll ? 13 : 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tucked dark hood peek & bone eye glint
    ctx.fillStyle = '#14090d';
    ctx.beginPath();
    ctx.arc(6 * dir, -3, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8f0dc';
    ctx.beginPath();
    ctx.arc(8 * dir, -4, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Speed dust arc for safety landing roll
    if (isLandRoll) {
      ctx.strokeStyle = 'rgba(239,231,214,0.82)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 23, Math.PI * 0.4, Math.PI * 1.15);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  // Midair double-jump tucked flip spin
  if (p.doubleJumpSpinTimer > 0 && !p.grounded && !p.diveActive && p.slashTimer <= 0) {
    const prog = Math.max(0, Math.min(1, 1 - p.doubleJumpSpinTimer / 0.28));
    ctx.save();
    ctx.translate(cx, bottomY - 24);
    ctx.rotate(prog * Math.PI * 2 * p.facing);
    drawGlow(ctx, 'silver', 0, 0, 32, 0.36);
    ctx.strokeStyle = 'rgba(168, 199, 216, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 22, -0.5, 1.8);
    ctx.stroke();
    ctx.fillStyle = flash ? '#ffffff' : '#b92635';
    ctx.strokeStyle = '#f2828a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (p.diveActive) {
    ctx.save();
    ctx.translate(cx, bottomY - 22);
    drawGlow(ctx, 'crimson', 0, 16, 48, 0.55);
    ctx.strokeStyle = 'rgba(239,231,214,0.6)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-16, -24);
    ctx.lineTo(-16, -54);
    ctx.moveTo(16, -18);
    ctx.lineTo(16, -48);
    ctx.moveTo(0, -34);
    ctx.lineTo(0, -68);
    ctx.stroke();

    ctx.save();
    ctx.translate(0, 6);
    ctx.rotate(Math.PI / 2);
    drawSerratedGreatsword(ctx, 64, flash, true);
    ctx.restore();

    ctx.fillStyle = flash ? '#ffffff' : '#b92635';
    ctx.strokeStyle = '#f2828a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.quadraticCurveTo(-16, -12, -12, -26);
    ctx.lineTo(0, -34);
    ctx.lineTo(12, -26);
    ctx.quadraticCurveTo(16, -12, 0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();
    return;
  }

  ctx.translate(cx, bottomY);
  const crouchSquashY = p.crouching ? 0.78 : 1;
  const crouchSquashX = p.crouching ? 1.12 : 1;
  const gaitBob = running
    ? Math.sin(p.walkDistance * 0.13) * 2.8
    : p.crouching
      ? Math.sin(time * 2.2) * 0.65
      : Math.sin(time * 2.8) * 1.1;
  const airTilt = !p.grounded && !p.wallSlide ? Math.max(-0.22, Math.min(0.24, p.vy / 2600)) : 0;
  const skidLean = p.skidTimer > 0 ? -p.facing * 0.22 : 0;
  const lean = p.wallSlide
    ? -p.onWall * 0.18
    : p.crouching
      ? p.facing * 0.12
      : skidLean !== 0
        ? skidLean
        : Math.max(-0.18, Math.min(0.18, p.vx / 1900)) + airTilt * p.facing;
  const renderFacing = p.wallSlide && p.onWall !== 0 ? (-p.onWall as 1 | -1) : p.facing;
  ctx.rotate(lean);
  ctx.scale(p.squashX * crouchSquashX * renderFacing, p.squashY * crouchSquashY);

  if (p.slashTimer <= 0) {
    ctx.save();
    ctx.translate(-3, -24 + gaitBob);
    const swordAngle = p.wallSlide
      ? -0.92
      : p.crouching
        ? -0.18
        : !p.grounded && p.vy < 0
          ? -0.78
          : !p.grounded && p.vy > 120
            ? -0.22
            : running
              ? -0.58 + Math.sin(p.walkDistance * 0.13) * 0.06
              : -0.44 + Math.sin(time * 2.2) * 0.03;
    ctx.rotate(swordAngle);
    drawSerratedGreatsword(ctx, 56, flash, false);
    ctx.restore();
  }

  // Healing aura halo ring rising around the pilgrim
  if (p.healing && !flash) {
    ctx.save();
    const hp = (time * 3.2) % 1;
    ctx.strokeStyle = `rgba(168,199,216,${(1 - hp) * 0.72})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -10 - hp * 36, 16 + hp * 10, 5 + hp * 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const stride = running ? Math.sin(p.walkDistance * 0.13) * 6.5 : !p.grounded ? (p.vy < 0 ? 4.5 : -3.5) : 0;
  ctx.strokeStyle = flash ? '#ffffff' : '#121017';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -14 + gaitBob * 0.4);
  ctx.lineTo(-4 - stride, 0);
  ctx.moveTo(4, -14 + gaitBob * 0.4);
  ctx.lineTo(4 + stride, 0);
  ctx.stroke();

  if (!flash) {
    ctx.strokeStyle = '#6c645e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-5 - stride * 0.6, -5);
    ctx.lineTo(-2 - stride * 0.6, -4);
    ctx.moveTo(2 + stride * 0.6, -5);
    ctx.lineTo(6 + stride * 0.6, -4);
    ctx.stroke();
  }

  ctx.fillStyle = flash ? '#ffffff' : '#1e1218';
  ctx.beginPath();
  ctx.moveTo(-10, -29 + gaitBob);
  ctx.lineTo(10, -29 + gaitBob);
  ctx.lineTo(16, -4 + gaitBob * 0.6);
  ctx.lineTo(7, -8 + gaitBob * 0.6);
  ctx.lineTo(1, -3 + gaitBob * 0.6);
  ctx.lineTo(-7, -9 + gaitBob * 0.6);
  ctx.lineTo(-15, -5 + gaitBob * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = flash ? '#fff' : '#582028';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const mantleGrad = ctx.createLinearGradient(-12, -31, 14, -12);
  if (flash) {
    mantleGrad.addColorStop(0, '#ffffff');
    mantleGrad.addColorStop(1, '#ffffff');
  } else {
    mantleGrad.addColorStop(0, '#c42c3b');
    mantleGrad.addColorStop(0.55, '#8c1a25');
    mantleGrad.addColorStop(1, '#4c0c14');
  }
  ctx.fillStyle = mantleGrad;
  ctx.strokeStyle = flash ? '#fff' : '#24070b';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-13, -30 + gaitBob);
  ctx.quadraticCurveTo(0, -34 + gaitBob, 13, -29 + gaitBob);
  ctx.lineTo(15, -16 + gaitBob);
  ctx.lineTo(6, -12 + gaitBob);
  ctx.lineTo(-1, -18 + gaitBob);
  ctx.lineTo(-10, -13 + gaitBob);
  ctx.lineTo(-16, -20 + gaitBob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    ctx.strokeStyle = '#d89a56';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -19 + gaitBob);
    ctx.quadraticCurveTo(0, -17 + gaitBob, 10, -19 + gaitBob);
    ctx.stroke();
    ctx.fillStyle = '#efe0b8';
    ctx.fillRect(1, -21 + gaitBob, 3.5, 4);

    ctx.strokeStyle = 'rgba(224,162,92,0.52)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-15, -20 + gaitBob);
    ctx.lineTo(-10, -13 + gaitBob);
    ctx.lineTo(-1, -18 + gaitBob);
    ctx.lineTo(6, -12 + gaitBob);
    ctx.lineTo(15, -16 + gaitBob);
    ctx.stroke();
  }

  const hoodBob = gaitBob;
  const hoodGrad = ctx.createRadialGradient(-3, -44 + hoodBob, 2, 0, -37 + hoodBob, 20);
  if (flash) {
    hoodGrad.addColorStop(0, '#ffffff');
    hoodGrad.addColorStop(1, '#ffffff');
  } else {
    hoodGrad.addColorStop(0, '#db3745');
    hoodGrad.addColorStop(0.55, '#9d1d2a');
    hoodGrad.addColorStop(1, '#480a12');
  }

  ctx.fillStyle = hoodGrad;
  ctx.strokeStyle = flash ? '#ffffff' : '#1b060a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-11, -30 + hoodBob);
  ctx.quadraticCurveTo(-18, -38 + hoodBob, -22, -45 + hoodBob);
  ctx.quadraticCurveTo(-10, -54 + hoodBob, 4, -52 + hoodBob);
  ctx.quadraticCurveTo(15, -48 + hoodBob, 14, -36 + hoodBob);
  ctx.quadraticCurveTo(12, -29 + hoodBob, 2, -28 + hoodBob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    ctx.strokeStyle = 'rgba(248, 134, 128, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-19, -45 + hoodBob);
    ctx.quadraticCurveTo(-8, -53 + hoodBob, 5, -51 + hoodBob);
    ctx.quadraticCurveTo(13, -47 + hoodBob, 13, -38 + hoodBob);
    ctx.stroke();

    ctx.fillStyle = '#07050a';
    ctx.beginPath();
    ctx.moveTo(1, -45 + hoodBob);
    ctx.quadraticCurveTo(13, -45 + hoodBob, 12, -36 + hoodBob);
    ctx.quadraticCurveTo(10, -30 + hoodBob, 1, -30 + hoodBob);
    ctx.quadraticCurveTo(-4, -36 + hoodBob, 1, -45 + hoodBob);
    ctx.closePath();
    ctx.fill();

    drawGlow(ctx, 'ivory', 7, -38 + hoodBob, 10, 0.52);
    const eyeShiftX = p.idleLookDir * 1.5;
    const eyeBlink = p.idleTime > 1 && Math.sin(time * 1.35) > 0.96 ? 0.25 : 1;
    ctx.fillStyle = '#f8f0dc';
    ctx.beginPath();
    ctx.ellipse(4.5 + eyeShiftX, -38 + hoodBob, 2.2, 1.4 * eyeBlink, -0.15, 0, Math.PI * 2);
    ctx.ellipse(9.6 + eyeShiftX, -38 + hoodBob, 1.8, 1.25 * eyeBlink, -0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  if (p.slashTimer <= 0 && !flash) {
    ctx.fillStyle = '#18131a';
    ctx.beginPath();
    ctx.arc(3, -22 + gaitBob, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  if (p.slashTimer > 0) {
    const box = getSlashHitbox(p);
    const t = Math.max(0, Math.min(1, p.slashTimer / 0.14));
    const progress = 1 - t;

    ctx.save();
    const scx = box.x + box.w / 2;
    const scy = box.y + box.h / 2;
    ctx.translate(scx, scy);
    if (p.slashDir === 'left') ctx.scale(-1, 1);
    else if (p.slashDir === 'up') ctx.rotate(-Math.PI / 2);
    else if (p.slashDir === 'down') ctx.rotate(Math.PI / 2);

    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 1.45);
    ctx.strokeStyle = '#9e1c28';
    ctx.lineWidth = 22 * t + 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-22, 0, 50, -1.08, 1.08);
    ctx.stroke();

    ctx.strokeStyle = '#f4eee0';
    ctx.lineWidth = 11 * t + 3;
    ctx.beginPath();
    ctx.arc(-18, 0, 48, -0.96, 0.96);
    ctx.stroke();

    ctx.fillStyle = '#e6eef8';
    for (let i = 0; i < 6; i++) {
      const ang = -0.82 + i * 0.33;
      const rIn = 46;
      const rOut = 58 + (i % 2 === 0 ? 7 : 3) * t;
      ctx.beginPath();
      ctx.moveTo(-18 + Math.cos(ang - 0.08) * rIn, Math.sin(ang - 0.08) * rIn);
      ctx.lineTo(-18 + Math.cos(ang) * rOut, Math.sin(ang) * rOut);
      ctx.lineTo(-18 + Math.cos(ang + 0.08) * rIn, Math.sin(ang + 0.08) * rIn);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = '#a8c7d8';
    ctx.lineWidth = 3.5 * t + 1;
    ctx.beginPath();
    ctx.arc(-14, 0, 52, -0.85, 0.85);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(-26, 0);
    // Alternate swing arc between combo 0 (high-to-low) and combo 1 (low-to-high)
    const swingAngle =
      p.attackCombo === 0 ? -1.18 + progress * 2.36 : 1.18 - progress * 2.36;
    ctx.rotate(swingAngle);
    drawSerratedGreatsword(ctx, 64, false, true);
    ctx.restore();

    ctx.restore();
  }
}
