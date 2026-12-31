import { ArtTextureLibrary, fbm } from '../artTextures';
import { getSlashHitbox } from '../physics';
import type { PlayerState } from '../types';
import type { DrawGlowFn } from './types';
import { drawSoakingPilgrim, drawSwimmingPilgrim } from './swimRenderer';
import {
  drawAshCloakDetails,
  drawCopperAntennaAccessory,
  drawFireflyLanternAccessory,
  drawJadeMaskAccessory,
  drawSaltHatAccessory,
} from './accessoryRenderer';
import {
  drawBambooKasaAccessory,
  drawChochinLanternAccessory,
  drawKitsuneMaskAccessory,
  drawKoiSashAccessory,
  drawOmamoriAccessory,
} from './bambooAccessoryRenderer';
import { drawPerforatedDaoSaber } from './mistFleaRenderer';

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

export function drawHarkenbellWeapon(
  ctx: CanvasRenderingContext2D,
  length: number,
  flash: boolean,
  isSwinging: boolean,
  time: number,
  chainExtend = 0
): void {
  ctx.save();
  // Ash-silver censer staff handle
  const handleLen = length * 0.48 + 14;
  ctx.fillStyle = flash ? '#ffffff' : '#262b38';
  ctx.strokeStyle = flash ? '#ffffff' : '#c8d6eb';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.roundRect(-14, -2.5, handleLen, 5, 2.2);
  ctx.fill();
  ctx.stroke();

  // Handle cross-wraps & pommel ring
  if (!flash) {
    ctx.strokeStyle = '#92a8c8';
    ctx.lineWidth = 1;
    for (let hx = -10; hx <= 6; hx += 6) {
      ctx.beginPath();
      ctx.moveTo(hx, -2.3);
      ctx.lineTo(hx + 2.4, 2.3);
      ctx.stroke();
    }
    ctx.strokeStyle = '#d8e6f8';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(-16.5, 0, 2.8, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Articulated silver censer chain links spanning from handle tip to bell fork
  const chainStart = -14 + handleLen;
  const bellX = Math.max(chainStart + 4, length * (0.68 + chainExtend * 0.14));
  const chainSpan = bellX - chainStart;
  const linkCount = Math.max(2, Math.round(chainSpan / 6.2));
  const waveAmp = isSwinging ? 0.8 + chainExtend * 1.4 : Math.sin(time * 4.4) * 1.1;

  for (let i = 0; i < linkCount; i++) {
    const u = (i + 0.5) / linkCount;
    const lx = chainStart + chainSpan * u;
    const ly = Math.sin(u * Math.PI) * waveAmp * (i % 2 === 0 ? 1 : 0.45);
    ctx.strokeStyle = flash ? '#ffffff' : i % 2 === 0 ? '#e4eefc' : '#8fa5c4';
    ctx.lineWidth = i % 2 === 0 ? 1.7 : 1.35;
    ctx.beginPath();
    if (i % 2 === 0) {
      ctx.ellipse(lx, ly, 3.3, 1.9, 0, 0, Math.PI * 2);
    } else {
      ctx.ellipse(lx, ly, 2.4, 1.2, 0, 0, Math.PI * 2);
    }
    ctx.stroke();
  }

  // Ornate silver cradle fork gripping the liturgical bell
  ctx.strokeStyle = flash ? '#ffffff' : '#eef5ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(bellX, 0, 7.6, -Math.PI * 0.66, Math.PI * 0.66);
  ctx.stroke();

  // Liturgical bell dome hanging/extending forward
  const sway = isSwinging ? Math.sin(time * 28) * 0.06 : Math.sin(time * 5.2) * 0.14;
  ctx.save();
  ctx.translate(bellX + 3, 0);
  ctx.rotate(sway);

  if (!flash && isSwinging) {
    // Harmonic resonance ring radiating from the ringing bell lip
    ctx.strokeStyle = 'rgba(218, 236, 255, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(17.5, 0, 5.5, 14.5 + Math.sin(time * 36) * 2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const bg = ctx.createLinearGradient(0, -12, 24, 12);
  if (flash) {
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(1, '#ffffff');
  } else {
    bg.addColorStop(0, '#f7fbff');
    bg.addColorStop(0.45, '#b8cae3');
    bg.addColorStop(0.8, '#6c7e9b');
    bg.addColorStop(1, '#394358');
  }
  ctx.fillStyle = bg;
  ctx.strokeStyle = flash ? '#ffffff' : '#0b0e18';
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(-1, -6.2);
  ctx.quadraticCurveTo(9, -7.8, 18.5, -12.2);
  ctx.quadraticCurveTo(22.8, 0, 18.5, 12.2);
  ctx.quadraticCurveTo(9, 7.8, -1, 6.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    // Rim engraving bands & pale specular ridge
    ctx.strokeStyle = 'rgba(248, 252, 255, 0.78)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(4.5, -6.5);
    ctx.quadraticCurveTo(7.5, 0, 4.5, 6.5);
    ctx.moveTo(12.2, -9.2);
    ctx.quadraticCurveTo(15.2, 0, 12.2, 9.2);
    ctx.stroke();

    // Swinging inner Seed-of-Life clapper pendulum
    const clapperY = isSwinging ? Math.sin(time * 42) * 3.8 : Math.sin(time * 5.2 + 0.8) * 1.9;
    ctx.strokeStyle = '#dce8f8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(18.5, clapperY);
    ctx.stroke();
    ctx.fillStyle = isSwinging ? '#ffffff' : '#d8ebff';
    ctx.beginPath();
    ctx.arc(19.2, clapperY, isSwinging ? 4.2 : 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

function drawHarkenbellSwingTrail(
  ctx: CanvasRenderingContext2D,
  scx: number,
  scy: number,
  dir: PlayerState['slashDir'],
  combo: 0 | 1,
  alpha: number,
  progress: number,
  time: number,
  showActiveBell: boolean
): void {
  const isDown = dir === 'down';
  const isUp = dir === 'up';
  const arcR = isDown ? 27 : isUp ? 58 : 74;
  const cxArc = isDown ? -12 : isUp ? -22 : -28;
  const swingDir = combo === 0 ? 1 : -1;
  const weaponLen = isDown ? 44 : isUp ? 78 : 96;
  const sweepSpan = isDown ? 0.92 : isUp ? 1.04 : 1.08;

  ctx.save();
  ctx.translate(scx, scy);
  if (dir === 'left') ctx.scale(-1, 1);
  else if (isUp) ctx.rotate(-Math.PI / 2);
  else if (isDown) ctx.rotate(Math.PI / 2);

  // Ghost bell afterimages trailing along the swept arc
  const ghostOffsets = showActiveBell ? [0.14, 0.27, 0.4] : [0.06, 0.2, 0.34];
  for (let g = 0; g < ghostOffsets.length; g++) {
    const gp = progress - ghostOffsets[g];
    if (gp < 0 || gp > 1) continue;
    const gAlpha = alpha * (showActiveBell ? 0.34 - g * 0.09 : 0.24 - g * 0.07);
    if (gAlpha <= 0.01) continue;
    ctx.save();
    ctx.globalAlpha = gAlpha;
    ctx.translate(isDown ? -20 : -34, 0);
    const gAngle = swingDir * (-sweepSpan + gp * sweepSpan * 2);
    ctx.rotate(gAngle);
    const gx = weaponLen * 0.8;
    ctx.fillStyle = g === 0 ? '#e6f3ff' : '#9dc2e6';
    ctx.beginPath();
    ctx.moveTo(gx - 2, -6);
    ctx.quadraticCurveTo(gx + 10, -8, gx + 18, -11);
    ctx.quadraticCurveTo(gx + 21, 0, gx + 18, 11);
    ctx.quadraticCurveTo(gx + 10, 8, gx - 2, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Multi-layered translucent harmonic smear arcs (estelas)
  ctx.save();
  ctx.lineCap = 'round';
  const startAng = swingDir > 0 ? -sweepSpan : -sweepSpan + (1 - Math.min(1, progress + 0.15)) * sweepSpan * 1.1;
  const endAng = swingDir > 0 ? sweepSpan - (1 - Math.min(1, progress + 0.15)) * sweepSpan * 1.1 : sweepSpan;

  // Outer silver-azure wake
  ctx.globalAlpha = alpha * 0.52;
  ctx.strokeStyle = '#5f8fc4';
  ctx.lineWidth = (isDown ? 11 : 22) * alpha + 4;
  ctx.beginPath();
  ctx.arc(cxArc, 0, arcR + 4 * progress, -sweepSpan, sweepSpan);
  ctx.stroke();

  // Mid pale-blue resonant ribbon
  ctx.globalAlpha = alpha * 0.82;
  ctx.strokeStyle = '#b9d6f2';
  ctx.lineWidth = (isDown ? 7 : 13) * alpha + 2.4;
  ctx.beginPath();
  ctx.arc(cxArc + 4, 0, arcR, startAng, endAng);
  ctx.stroke();

  // Crisp ivory inner edge
  ctx.globalAlpha = Math.min(1, alpha * 1.12);
  ctx.strokeStyle = '#f7fbff';
  ctx.lineWidth = (isDown ? 3.4 : 6.2) * alpha + 1.4;
  ctx.beginPath();
  ctx.arc(cxArc + 8, 0, arcR - 2, -sweepSpan * 0.86, sweepSpan * 0.86);
  ctx.stroke();

  // Expanding thin acoustic echo wave beyond the tip
  if (!isDown) {
    ctx.globalAlpha = alpha * 0.65;
    ctx.strokeStyle = '#e8f3ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cxArc + 12, 0, arcR + 10 + 16 * progress, -0.78, 0.78);
    ctx.stroke();
  }

  // Harmonic Seed-of-Life petal sparks gliding along the outer rim
  const sparkCount = isDown ? 3 : 6;
  ctx.fillStyle = '#f4f9ff';
  for (let i = 0; i < sparkCount; i++) {
    const u = i / Math.max(1, sparkCount - 1);
    const ang = (-0.86 + u * 1.72) * swingDir;
    const sr = arcR + 6 + (i % 2 === 0 ? 11 : 4) * progress;
    const sx = cxArc + 6 + Math.cos(ang) * sr;
    const sy = Math.sin(ang) * sr;
    const pLen = (isDown ? 3.8 : 7.2) * alpha;
    ctx.globalAlpha = alpha * (0.55 + (i % 2) * 0.35);
    ctx.beginPath();
    ctx.moveTo(sx - Math.cos(ang) * pLen, sy - Math.sin(ang) * pLen);
    ctx.lineTo(sx - Math.sin(ang) * (pLen * 0.36), sy + Math.cos(ang) * (pLen * 0.36));
    ctx.lineTo(sx + Math.cos(ang) * pLen, sy + Math.sin(ang) * pLen);
    ctx.lineTo(sx + Math.sin(ang) * (pLen * 0.36), sy - Math.cos(ang) * (pLen * 0.36));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  if (showActiveBell) {
    ctx.save();
    ctx.translate(isDown ? -20 : -34, 0);
    const elasticExtend = Math.sin(Math.min(1, progress) * Math.PI);
    const swingAngle = swingDir * (-sweepSpan + progress * sweepSpan * 2);
    ctx.rotate(swingAngle);
    drawHarkenbellWeapon(ctx, weaponLen, false, true, time, elasticExtend * (isDown ? 0.15 : 0.72));
    ctx.restore();
  }

  ctx.restore();
}

export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  p: PlayerState,
  time: number,
  art: ArtTextureLibrary,
  drawGlow: DrawGlowFn,
  soakWaterY?: number
): void {
  const cx = p.x + p.w / 2;
  const bottomY = p.y + p.h;
  const invulnBlink = p.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0;
  const flash = p.hitFlashTimer > 0;
  const running = p.grounded && Math.abs(p.vx) > 25;

  let sitProgress = 0;
  if (p.sitState === 'seated') {
    sitProgress = 1;
  } else if (p.sitState === 'sittingDown') {
    const t = Math.max(0, Math.min(1, p.sitTimer / 0.38));
    sitProgress = 1 - Math.pow(1 - t, 3);
  } else if (p.sitState === 'standingUp') {
    const t = Math.max(0, Math.min(1, p.sitTimer / 0.24));
    sitProgress = Math.pow(1 - t, 2);
  }
  const isSitting = sitProgress > 0.02;
  const sitDrop = 13 * sitProgress;
  // Worn accessories (bought from the merchants) tint or decorate the pilgrim
  const accessory = p.equippedAccessory ?? null;
  const ashCloak = accessory === 'ashCloak';
  const cloakTint = ashCloak
    ? ['#cfc3b5', '#9b8e84', '#5a4f4b'] as const
    : (['#b92635', '#871622', '#4c0a12'] as const);
  const mantleTint = ashCloak
    ? ['#d8cdbf', '#a89b90', '#5c514d'] as const
    : (['#c42c3b', '#8c1a25', '#4c0c14'] as const);

  ctx.save();
  if (invulnBlink) ctx.globalAlpha = 0.58;

  if (p.grounded) {
    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    ctx.beginPath();
    ctx.ellipse(cx, bottomY + 1, 18 + 3 * sitProgress, 4.2 + 0.6 * sitProgress, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawGlow(ctx, 'crimson', cx, p.y + 22 + sitDrop * 0.6, 42, 0.2);

  // Hot spring: only the hood shows above the steaming water
  if (p.soaking && soakWaterY !== undefined) {
    drawSoakingPilgrim(ctx, p, time, soakWaterY, drawGlow);
    ctx.restore();
    return;
  }

  // Swimming: dedicated afloat pose (unless mid-slash, which keeps the regular swing)
  if (p.swimming && p.slashTimer <= 0 && p.rollTimer <= 0 && p.landRollTimer <= 0 && !p.diveActive && p.sitState === 'none') {
    drawSwimmingPilgrim(ctx, p, time, flash, drawGlow, art);
    ctx.restore();
    return;
  }

  if (p.cloakPoints.length >= 2) {
    const windWave = Math.sin(time * 6.5) * 3.5 + fbm(art.noise, cx * 0.01, time * 1.6, 2) * 5;
    ctx.fillStyle = flash ? '#ffffff' : '#430b13';
    ctx.beginPath();
    ctx.moveTo(cx - p.facing * 5, p.y + 18 + sitDrop);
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
      cloakGrad.addColorStop(0, cloakTint[0]);
      cloakGrad.addColorStop(0.6, cloakTint[1]);
      cloakGrad.addColorStop(1, cloakTint[2]);
    }
    ctx.fillStyle = cloakGrad;
    ctx.strokeStyle = flash ? '#ffffff' : ashCloak ? '#b92635' : '#e0585e';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - p.facing * 8, p.y + 15 + sitDrop);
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
    const isBell = p.equippedWeapon === 'harkenbell';
    ctx.save();
    ctx.translate(cx, bottomY - 22);
    drawGlow(ctx, isBell ? 'silver' : 'crimson', 0, 16, isBell ? 60 : 48, isBell ? 0.68 : 0.55);
    ctx.strokeStyle = isBell ? 'rgba(220,236,255,0.82)' : 'rgba(239,231,214,0.6)';
    ctx.lineWidth = isBell ? 2.4 : 1.6;
    ctx.beginPath();
    ctx.moveTo(-16, -24);
    ctx.lineTo(-16, -54);
    ctx.moveTo(16, -18);
    ctx.lineTo(16, -48);
    ctx.moveTo(0, -34);
    ctx.lineTo(0, -68);
    ctx.stroke();

    if (isBell) {
      // Swirling silver wind ribbons & ascending pale spore streaks for Harkenbell dive
      ctx.save();
      ctx.strokeStyle = 'rgba(185, 214, 242, 0.72)';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const ry = 8 - u * 84;
        const rx = Math.sin(u * Math.PI * 2.8 - time * 18) * (10 + u * 16);
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(245, 249, 255, 0.62)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const ry = 4 - u * 78;
        const rx = Math.sin(u * Math.PI * 2.8 - time * 18 + Math.PI) * (9 + u * 15);
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(0, 6);
    ctx.rotate(Math.PI / 2);
    if (isBell) {
      drawHarkenbellWeapon(ctx, 64, flash, true, time, 0.35);
    } else if (p.equippedWeapon === 'poisonSabers') {
      const poisoned = (p.poisonCharge ?? 0) > 0 && (p.poisonRechargeTimer ?? 0) <= 0;
      drawPerforatedDaoSaber(ctx, 48, poisoned, flash, time, false);
      ctx.save();
      ctx.translate(4, 12);
      ctx.rotate(-0.18);
      drawPerforatedDaoSaber(ctx, 42, poisoned, flash, time, true);
      ctx.restore();
    } else {
      drawSerratedGreatsword(ctx, 64, flash, true);
    }
    ctx.restore();

    ctx.fillStyle = flash ? '#ffffff' : '#b92635';
    ctx.strokeStyle = isBell ? '#dcebff' : '#f2828a';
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
  const crouchSquashY = !isSitting && p.crouching ? 0.78 : 1;
  const crouchSquashX = !isSitting && p.crouching ? 1.12 : 1;
  const gaitBob = isSitting
    ? Math.sin(time * 2.1) * 0.65 * sitProgress
    : running
      ? Math.sin(p.walkDistance * 0.13) * 2.8
      : p.crouching
        ? Math.sin(time * 2.2) * 0.65
        : Math.sin(time * 2.8) * 1.1;
  const airTilt = !p.grounded && !p.wallSlide ? Math.max(-0.22, Math.min(0.24, p.vy / 2600)) : 0;
  const skidLean = p.skidTimer > 0 ? -p.facing * 0.22 : 0;
  const lean = isSitting
    ? p.facing * 0.05 * sitProgress
    : p.wallSlide
      ? -p.onWall * 0.18
      : p.crouching
        ? p.facing * 0.12
        : skidLean !== 0
          ? skidLean
          : Math.max(-0.18, Math.min(0.18, p.vx / 1900)) + airTilt * p.facing;
  const renderFacing = p.wallSlide && p.onWall !== 0 ? (-p.onWall as 1 | -1) : p.facing;
  ctx.rotate(lean);
  ctx.scale(p.squashX * crouchSquashX * renderFacing, p.squashY * crouchSquashY);

  const openingPose =
    !isSitting &&
    (p.openingPoseTimer ?? 0) > 0 &&
    p.grounded &&
    p.slashTimer <= 0 &&
    !p.healing &&
    !p.crouching &&
    !p.wallSlide;
  const poseBlend = openingPose ? Math.min(1, (p.openingPoseTimer ?? 0) * 3.5) : 0;

  if (p.slashTimer <= 0) {
    const isBell = p.equippedWeapon === 'harkenbell';
    ctx.save();
    if (isSitting) {
      const swordX = -3 + 7 * sitProgress;
      const swordY = -24 + 10 * sitProgress + gaitBob * 0.5;
      const swordAngle = -0.44 + 0.67 * sitProgress;
      ctx.translate(swordX, swordY);
      ctx.rotate(swordAngle);
      if (isBell) drawHarkenbellWeapon(ctx, 56, flash, false, time);
      else drawSerratedGreatsword(ctx, 56, flash, false);
    } else if (openingPose) {
      ctx.translate(6 * poseBlend - 3 * (1 - poseBlend), -30 * poseBlend - 24 * (1 - poseBlend) + gaitBob);
      ctx.rotate(-0.14 * poseBlend);
      if (isBell) drawHarkenbellWeapon(ctx, 58, flash, false, time);
      else drawSerratedGreatsword(ctx, 58, flash, false);
    } else {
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
      if (isBell) {
        drawHarkenbellWeapon(ctx, openingPose ? 58 : 56, flash, false, time);
        if (!flash && p.lucidez >= 22) {
          const readyMycelium = p.lucidez >= 30;
          const bellAnchorX = (openingPose ? 58 : 56) * 0.68 + 14;
          if (readyMycelium) {
            ctx.strokeStyle = `rgba(244, 242, 236, ${0.32 + Math.sin(time * 6) * 0.16})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(bellAnchorX, 0, 14 + Math.sin(time * 4.5) * 1.6, 0, Math.PI * 2);
            ctx.stroke();
          }
          const moteCount = readyMycelium ? 3 : 2;
          for (let m = 0; m < moteCount; m++) {
            const ang = time * 3.8 + (m * Math.PI * 2) / moteCount;
            const mx = bellAnchorX + Math.cos(ang) * 16;
            const my = Math.sin(ang) * 11;
            ctx.fillStyle = readyMycelium && m === 0 ? '#f6f3ec' : '#c8e0fa';
            ctx.beginPath();
            ctx.arc(mx, my, 1.9, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (p.equippedWeapon === 'poisonSabers') {
        const poisoned = (p.poisonCharge ?? 0) > 0 && (p.poisonRechargeTimer ?? 0) <= 0;
        drawPerforatedDaoSaber(ctx, 44, poisoned, flash, time, false);
        ctx.save();
        ctx.translate(6, 10);
        ctx.rotate(0.42);
        drawPerforatedDaoSaber(ctx, 38, poisoned, flash, time, true);
        ctx.restore();
      } else {
        drawSerratedGreatsword(ctx, openingPose ? 58 : 56, flash, false);
      }
    }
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

  const stride = running && !isSitting ? Math.sin(p.walkDistance * 0.13) * 6.5 : !p.grounded ? (p.vy < 0 ? 4.5 : -3.5) : 0;
  ctx.strokeStyle = flash ? '#ffffff' : '#121017';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  if (sitProgress > 0.15) {
    // Tucked seated legs resting forward on the ash/stone
    ctx.beginPath();
    ctx.moveTo(-4, -14 + sitDrop + gaitBob * 0.3);
    ctx.quadraticCurveTo(3 * sitProgress, -5 + sitDrop * 0.2, 8 * sitProgress, -1.5);
    ctx.moveTo(4, -14 + sitDrop + gaitBob * 0.3);
    ctx.quadraticCurveTo(9 * sitProgress, -5 + sitDrop * 0.2, 13 * sitProgress, -1.5);
    ctx.stroke();
  } else {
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
  }

  const hemSpread = 2.5 * sitProgress;
  const hemY = Math.min(-1.5, -4 + gaitBob * 0.6 + sitDrop * 0.85);
  ctx.fillStyle = flash ? '#ffffff' : '#1e1218';
  ctx.beginPath();
  ctx.moveTo(-10, -29 + gaitBob + sitDrop);
  ctx.lineTo(10, -29 + gaitBob + sitDrop);
  ctx.lineTo(16 + hemSpread, hemY);
  ctx.lineTo(7 + hemSpread * 0.5, hemY - 3 * (1 - sitProgress * 0.6));
  ctx.lineTo(1, hemY + 1);
  ctx.lineTo(-7 - hemSpread * 0.5, hemY - 4 * (1 - sitProgress * 0.6));
  ctx.lineTo(-15 - hemSpread, hemY - 1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = flash ? '#fff' : '#582028';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const mantleGrad = ctx.createLinearGradient(-12, -31 + sitDrop, 14, -12 + sitDrop);
  if (flash) {
    mantleGrad.addColorStop(0, '#ffffff');
    mantleGrad.addColorStop(1, '#ffffff');
  } else {
    mantleGrad.addColorStop(0, mantleTint[0]);
    mantleGrad.addColorStop(0.55, mantleTint[1]);
    mantleGrad.addColorStop(1, mantleTint[2]);
  }
  ctx.fillStyle = mantleGrad;
  ctx.strokeStyle = flash ? '#fff' : '#24070b';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-13, -30 + gaitBob + sitDrop);
  ctx.quadraticCurveTo(0, -34 + gaitBob + sitDrop, 13, -29 + gaitBob + sitDrop);
  ctx.lineTo(15 + hemSpread * 0.4, -16 + gaitBob + sitDrop);
  ctx.lineTo(6, -12 + gaitBob + sitDrop);
  ctx.lineTo(-1, -18 + gaitBob + sitDrop);
  ctx.lineTo(-10, -13 + gaitBob + sitDrop);
  ctx.lineTo(-16 - hemSpread * 0.4, -20 + gaitBob + sitDrop);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    if (ashCloak) {
      drawAshCloakDetails(ctx, gaitBob + sitDrop, hemSpread);
    } else {
      ctx.strokeStyle = '#d89a56';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-10, -19 + gaitBob + sitDrop);
      ctx.quadraticCurveTo(0, -17 + gaitBob + sitDrop, 10, -19 + gaitBob + sitDrop);
      ctx.stroke();
      ctx.fillStyle = '#efe0b8';
      ctx.fillRect(1, -21 + gaitBob + sitDrop, 3.5, 4);

      ctx.strokeStyle = 'rgba(224,162,92,0.52)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-15 - hemSpread * 0.4, -20 + gaitBob + sitDrop);
      ctx.lineTo(-10, -13 + gaitBob + sitDrop);
      ctx.lineTo(-1, -18 + gaitBob + sitDrop);
      ctx.lineTo(6, -12 + gaitBob + sitDrop);
      ctx.lineTo(15 + hemSpread * 0.4, -16 + gaitBob + sitDrop);
      ctx.stroke();
    }

    if (accessory === 'fireflyLantern') {
      const swing = Math.sin(time * 3.2 + p.walkDistance * 0.03) * 2.4;
      drawFireflyLanternAccessory(ctx, drawGlow, time, -11, -27 + gaitBob + sitDrop, swing, 1);
    }
    // Wares of the Ciudad del Bambú (Mercader Kenji)
    if (accessory === 'chochinLantern') {
      const swing = Math.sin(time * 2.7 + p.walkDistance * 0.03) * 2.2;
      drawChochinLanternAccessory(ctx, drawGlow, time, -11, -27 + gaitBob + sitDrop, swing, 1, flash);
    }
    if (accessory === 'koiSash') {
      drawKoiSashAccessory(ctx, gaitBob + sitDrop, time, p.vx * p.facing, flash);
    }
    if (accessory === 'omamoriCharm') {
      drawOmamoriAccessory(ctx, time, -8, -16 + gaitBob + sitDrop, Math.sin(time * 3.4 + p.walkDistance * 0.04) * 1.6, 1, flash);
    }
  }

  const hoodBob = gaitBob + sitDrop;
  ctx.save();
  if (openingPose) {
    ctx.translate(1, -34 + hoodBob);
    ctx.rotate(-0.18 * poseBlend);
    ctx.translate(-1, 34 - hoodBob);
  } else if (isSitting) {
    ctx.translate(1, -34 + hoodBob);
    ctx.rotate(0.11 * sitProgress);
    ctx.translate(-1, 34 - hoodBob);
  }
  const hoodGrad = ctx.createRadialGradient(-3, -44 + hoodBob, 2, 0, -37 + hoodBob, 20);
  if (flash) {
    hoodGrad.addColorStop(0, '#ffffff');
    hoodGrad.addColorStop(1, '#ffffff');
  } else if (ashCloak) {
    hoodGrad.addColorStop(0, '#dfd4c6');
    hoodGrad.addColorStop(0.55, '#a89a8e');
    hoodGrad.addColorStop(1, '#584c48');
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
    ctx.strokeStyle = ashCloak ? 'rgba(186, 48, 60, 0.85)' : 'rgba(248, 134, 128, 0.72)';
    ctx.lineWidth = ashCloak ? 1.7 : 1.4;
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
    const eyeShiftX = openingPose ? 2.2 : isSitting ? 0.5 : p.idleLookDir * 1.5;
    const eyeBlink =
      !openingPose && (isSitting || p.idleTime > 1) && Math.sin(time * (isSitting ? 1.15 : 1.35)) > 0.95
        ? 0.25
        : 1;
    ctx.fillStyle = '#f8f0dc';
    ctx.beginPath();
    ctx.ellipse(4.5 + eyeShiftX, -38 + hoodBob, 2.2, 1.4 * eyeBlink, -0.15, 0, Math.PI * 2);
    ctx.ellipse(9.6 + eyeShiftX, -38 + hoodBob, 1.8, 1.25 * eyeBlink, -0.22, 0, Math.PI * 2);
    ctx.fill();
    if (accessory === 'jadeMask') {
      drawJadeMaskAccessory(ctx, hoodBob, time);
    }
  }
  // Head accessories sit on the hood's crown
  if (accessory === 'saltHat' && !flash) {
    drawSaltHatAccessory(ctx, hoodBob, time, p.vx * p.facing);
  }
  if (accessory === 'antennaCopper') {
    drawCopperAntennaAccessory(ctx, drawGlow, hoodBob, time, p.vx * p.facing, flash, -6, -50);
  }
  if (accessory === 'bambooKasa' && !flash) {
    drawBambooKasaAccessory(ctx, hoodBob, time, p.vx * p.facing);
  }
  if (accessory === 'kitsuneMask') {
    drawKitsuneMaskAccessory(ctx, hoodBob, time, flash);
  }
  ctx.restore();

  if (p.slashTimer <= 0 && !flash) {
    ctx.fillStyle = '#18131a';
    ctx.beginPath();
    const handX = isSitting ? 3 + 1.5 * sitProgress : openingPose ? 6 : 3;
    const handY = isSitting ? -22 + 7 * sitProgress + gaitBob * 0.5 : openingPose ? -29 + gaitBob : -22 + gaitBob;
    ctx.arc(handX, handY, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Lingering spectral trail (estela) after Harkenbell swing completes
  if (p.bellEcho && p.bellEcho.timer > 0) {
    const echo = p.bellEcho;
    const echoAlpha = Math.max(0, Math.min(1, echo.timer / Math.max(0.01, echo.maxTimer)));
    drawHarkenbellSwingTrail(
      ctx,
      echo.x,
      echo.y,
      echo.dir,
      echo.combo,
      echoAlpha * 0.68,
      1.0 - echoAlpha * 0.12,
      time,
      false
    );
  }

  if (p.slashTimer > 0) {
    const isBell = p.equippedWeapon === 'harkenbell';
    const box = getSlashHitbox(p);
    const t = Math.max(0, Math.min(1, p.slashTimer / 0.14));
    const progress = 1 - t;
    const scx = box.x + box.w / 2;
    const scy = box.y + box.h / 2;

    if (isBell) {
      drawHarkenbellSwingTrail(
        ctx,
        scx,
        scy,
        p.slashDir,
        p.attackCombo,
        Math.min(1, t * 1.45),
        progress,
        time,
        true
      );
      return;
    }

    if (p.equippedWeapon === 'poisonSabers') {
      const poisoned = Boolean(p.lastSlashPoisoned);
      ctx.save();
      ctx.translate(scx, scy);
      if (p.slashDir === 'left') ctx.scale(-1, 1);
      else if (p.slashDir === 'up') ctx.rotate(-Math.PI / 2);
      else if (p.slashDir === 'down') ctx.rotate(Math.PI / 2);

      // Ferocious twin criss-cross Chinese dao slash arcs (mother + son blades!)
      const alpha = Math.min(1, t * 1.55);
      const primaryOuter = poisoned ? '#1da35a' : '#4a5a60';
      const primaryInner = poisoned ? '#8dffbe' : '#dce6ea';
      const secondaryRibbon = poisoned ? '#3ef08e' : '#8fa2aa';

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineCap = 'round';
      // Wide outer sweeping arc (mother saber)
      ctx.strokeStyle = primaryOuter;
      ctx.lineWidth = 17 * t + 4;
      ctx.beginPath();
      ctx.arc(-14, p.attackCombo === 0 ? -4 : 4, 42, -1.22, 1.15);
      ctx.stroke();

      ctx.strokeStyle = primaryInner;
      ctx.lineWidth = 6.5 * t + 2;
      ctx.beginPath();
      ctx.arc(-12, p.attackCombo === 0 ? -4 : 4, 41, -1.08, 1.02);
      ctx.stroke();

      // Secondary ferocious counter-slash crescent (son saber!)
      ctx.strokeStyle = secondaryRibbon;
      ctx.lineWidth = 10 * t + 2;
      ctx.beginPath();
      ctx.arc(-18, p.attackCombo === 0 ? 7 : -7, 36, -0.95, 1.18);
      ctx.stroke();

      // Poison mist trail flecks bursting through blade holes
      if (poisoned) {
        ctx.fillStyle = 'rgba(130, 255, 186, 0.85)';
        for (let i = 0; i < 6; i++) {
          const ang = -0.95 + i * 0.38;
          const r = 34 + ((i * 7 + time * 40) % 14);
          ctx.beginPath();
          ctx.arc(-12 + Math.cos(ang) * r, Math.sin(ang) * r, 2.8 * t + 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Dual saber swing motion blur silhouettes
      ctx.save();
      ctx.translate(-18, -4);
      const a1 = p.attackCombo === 0 ? -1.35 + progress * 2.7 : 1.35 - progress * 2.7;
      ctx.rotate(a1);
      drawPerforatedDaoSaber(ctx, 48, poisoned, false, time, false);
      ctx.restore();

      ctx.save();
      ctx.translate(-22, 6);
      const a2 = p.attackCombo === 0 ? 1.15 - progress * 2.3 : -1.15 + progress * 2.3;
      ctx.rotate(a2);
      drawPerforatedDaoSaber(ctx, 42, poisoned, false, time, true);
      ctx.restore();

      ctx.restore();
      return;
    }

    ctx.save();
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
