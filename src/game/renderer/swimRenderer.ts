import { fbm, type ArtTextureLibrary } from '../artTextures';
import type { CompanionState, HotSpringDef, PlayerState } from '../types';
import type { DrawGlowFn } from './types';
import {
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

/**
 * Water poses: the pilgrim swimming / soaking and the Explorer paddling on the surface.
 * Everything here is drawn in world space right above `drawWaterZones`.
 */

/** Vertical offset of a zone's painted surface wave, so clips line up with the painted line. */
export function waterSurfaceOffset(
  worldX: number,
  time: number,
  kind: 'river' | 'cenote',
  flowDir = 1
): number {
  return kind === 'river'
    ? Math.sin(worldX * 0.045 - time * 7.5 * flowDir) * 3
    : Math.sin(worldX * 0.03 + time * 2.8) * 3.5;
}

/** Two thin expanding rings at the water surface (read as a wake / ripple). */
export function drawSurfaceRipples(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  radius: number,
  alpha = 0.55,
  color = '#bff6f9',
  period = 1.4
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 2; i++) {
    const phase = ((time + i * period * 0.5) % period) / period;
    ctx.globalAlpha = alpha * (1 - phase);
    ctx.beginPath();
    ctx.ellipse(x, y + 1, 6 + radius * phase, 1.6 + radius * 0.16 * phase, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Droplets flying up when a body plunges into water (driven by `swimPlungeTimer`). */
export function drawWaterEntrySplash(ctx: CanvasRenderingContext2D, p: PlayerState, time: number): void {
  const t = p.swimPlungeTimer ?? 10;
  if (t > 0.48) return;
  const u = t / 0.48;
  ctx.save();
  ctx.globalAlpha = (1 - u) * 0.78;
  // Soft expanding entry ring on the surface
  ctx.strokeStyle = '#dffefe';
  ctx.lineWidth = 1.6 * (1 - u * 0.6);
  ctx.beginPath();
  ctx.ellipse(p.x + p.w * 0.5, p.waterSurfaceY + 1, 10 + u * 34, 2.2 + u * 5.2, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#d9fbfd';
  for (let i = 0; i < 8; i++) {
    const ang = -Math.PI * 0.82 + (i / 7) * Math.PI * 0.64 + Math.sin(i * 3.1 + time * 0.1) * 0.12;
    const speed = 82 + (i % 3) * 34;
    const dx = Math.cos(ang) * speed * t;
    const dy = Math.sin(ang) * speed * t + 260 * t * t;
    ctx.beginPath();
    ctx.ellipse(p.x + p.w * 0.5 + dx, p.waterSurfaceY - 2 + dy, Math.max(0.5, 2.1 - u * 1.1), Math.max(0.7, 2.9 - u * 1.5), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ───────────────────────────── Pilgrim ─────────────────────────────

function hoodPath(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(-11, 8);
  ctx.quadraticCurveTo(-18, 0, -22, -7);
  ctx.quadraticCurveTo(-10, -16, 4, -14);
  ctx.quadraticCurveTo(15, -10, 14, 2);
  ctx.quadraticCurveTo(12, 9, 2, 10);
  ctx.closePath();
}

function hoodGradient(ctx: CanvasRenderingContext2D, flash: boolean, accessory: string | null | undefined): CanvasGradient {
  const g = ctx.createRadialGradient(-3, -9, 2, 0, -2, 20);
  if (flash) {
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#ffffff');
    return g;
  }
  if (accessory === 'ashCloak') {
    g.addColorStop(0, '#cfc3b5');
    g.addColorStop(0.55, '#9b8e84');
    g.addColorStop(1, '#5a4f4b');
  } else {
    g.addColorStop(0, '#db3745');
    g.addColorStop(0.55, '#9d1d2a');
    g.addColorStop(1, '#480a12');
  }
  return g;
}

/**
 * The pilgrim afloat: body pitched forward at the surface, hood and eyes above the water,
 * arms stroking, legs kicking under it, crimson cloak drifting behind on the surface.
 * The part below the surface is drawn at reduced alpha so the water tints it.
 */
export function drawSwimmingPilgrim(
  ctx: CanvasRenderingContext2D,
  p: PlayerState,
  time: number,
  flash: boolean,
  drawGlow: DrawGlowFn,
  art: ArtTextureLibrary
): void {
  const cx = p.x + p.w * 0.5;
  const waterY = p.waterSurfaceY;
  const isRiver = p.waterKind === 'river';
  const treading = Math.abs(p.vx) < 30 && Math.abs(p.vy) < 40;
  // Drinking while floating: the stroke calms down and the face lowers to the surface
  const drinking = p.drinkTimer > 0;
  const drinkProgress = drinking ? Math.max(0, Math.min(1, (2.6 - p.drinkTimer) / 0.4, p.drinkTimer / 0.3)) : 0;
  const sip = drinking ? Math.max(0, Math.sin(time * 11)) : 0;
  const calm = 1 - drinkProgress;
  const stroke = p.swimStrokePhase ?? time * (treading ? 3.0 : 4.8);
  const swimBlend = p.swimBlend ?? 1;
  const smoothPitch = p.swimPitch ?? (treading ? 0.46 : 0.9);
  const accessory = p.equippedAccessory ?? null;
  const ash = accessory === 'ashCloak';

  ctx.save();
  if (p.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0) ctx.globalAlpha = 0.58;
  drawGlow(ctx, 'crimson', cx, waterY - 12, 46, 0.2);

  ctx.save();
  // Smooth plunge vertical easing: glides downward softly instead of snapping onto the waterline
  const targetAnchorY = Math.max(waterY + 3, p.y + p.h * 0.3);
  const plungeT = Math.min(1, (p.swimPlungeTimer ?? 10) / 0.38);
  const plungeDip = plungeT < 1 ? Math.sin(plungeT * Math.PI) * 7 : 0;
  const anchorY = targetAnchorY + plungeDip;
  ctx.translate(cx, anchorY);
  ctx.scale(p.facing, 1);

  // Smoothly interpolated pitch: blends from upright air entry into horizontal swimming
  const pitch = smoothPitch * swimBlend + Math.sin(stroke * 0.5) * 0.035 * calm;
  const kick = Math.sin(stroke) * (treading ? 3.6 : 6.2) * calm;
  const armStroke = Math.sin(stroke) * calm;
  const wind = Math.sin(time * 4.5) * 3 + fbm(art.noise, cx * 0.01, time * 1.2, 2) * 3;

  const body = (): void => {
    // Legs kicking under the water
    ctx.strokeStyle = flash ? '#ffffff' : '#121017';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.save();
    ctx.translate(0, 9);
    ctx.rotate(pitch);
    ctx.beginPath();
    ctx.moveTo(-4, 10);
    ctx.lineTo(-6 - kick * 0.5, 23 - kick);
    ctx.moveTo(4, 10);
    ctx.lineTo(5 + kick * 0.5, 23 + kick);
    ctx.stroke();

    // Tunic body (from hips to shoulders)
    const grad = ctx.createLinearGradient(-12, -20, 12, 14);
    if (flash) {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(1, '#ffffff');
    } else if (ash) {
      grad.addColorStop(0, '#d8cdbf');
      grad.addColorStop(0.55, '#a89b90');
      grad.addColorStop(1, '#5c514d');
    } else {
      grad.addColorStop(0, '#c42c3b');
      grad.addColorStop(0.55, '#8c1a25');
      grad.addColorStop(1, '#4c0c14');
    }
    ctx.fillStyle = grad;
    ctx.strokeStyle = flash ? '#ffffff' : '#24070b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-9, 13);
    ctx.quadraticCurveTo(-12, 0, -9, -20);
    ctx.quadraticCurveTo(0, -25, 10, -21);
    ctx.quadraticCurveTo(13, -6, 9, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // belt
    ctx.strokeStyle = flash ? '#ffffff' : '#d89a56';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, 2);
    ctx.quadraticCurveTo(0, 4, 8, 2);
    ctx.stroke();
    if (!flash) {
      ctx.fillStyle = '#efe0b8';
      ctx.fillRect(1, 0, 3.5, 4);
    }
    if (accessory === 'koiSash') {
      ctx.save();
      ctx.translate(0, 12);
      drawKoiSashAccessory(ctx, 0, time, 0, flash);
      ctx.restore();
    }
    if (accessory === 'omamoriCharm') {
      drawOmamoriAccessory(ctx, time, -7, 4, Math.sin(stroke * 0.5) * 1.4, 0.9, flash);
    }

    // Sword strapped along the back, hilt poking out behind the shoulders
    ctx.save();
    ctx.translate(-9, -14);
    ctx.rotate(0.62);
    ctx.strokeStyle = flash ? '#ffffff' : '#e9e3d8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 30);
    ctx.stroke();
    ctx.strokeStyle = flash ? '#ffffff' : '#b5794a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-5, 28);
    ctx.lineTo(5, 28);
    ctx.stroke();
    ctx.restore();

    // Arms: the far arm under water, the near arm stroking (hand breaks the surface each cycle)
    ctx.strokeStyle = flash ? '#ffffff' : '#1e1218';
    ctx.lineWidth = 4.2;
    const nearHandX = 14 + armStroke * 10;
    const nearHandY = -14 + Math.abs(armStroke) * 6;
    ctx.beginPath();
    ctx.moveTo(5, -17);
    ctx.quadraticCurveTo(12, -20, nearHandX, nearHandY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, -17);
    ctx.quadraticCurveTo(-12, -6, -9 + armStroke * 4, 6);
    ctx.stroke();
    if (!flash) {
      ctx.fillStyle = '#18131a';
      ctx.beginPath();
      ctx.arc(nearHandX, nearHandY, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head
    ctx.save();
    ctx.translate(3 + drinkProgress * 5, -27 + drinkProgress * 3 + sip * 0.8);
    ctx.rotate(-0.18 + Math.sin(stroke * 0.5) * 0.03 + drinkProgress * (0.98 + sip * 0.22));
    ctx.fillStyle = flash ? '#ffffff' : '#1e1218';
    ctx.beginPath();
    ctx.ellipse(2, 8, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = '#07050a';
      ctx.beginPath();
      ctx.ellipse(8, 0, 8, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    hoodPath(ctx);
    ctx.fillStyle = hoodGradient(ctx, flash, accessory);
    ctx.strokeStyle = flash ? '#ffffff' : '#1b060a';
    ctx.lineWidth = 1.4;
    ctx.fill();
    ctx.stroke();
    if (!flash) {
      ctx.strokeStyle = ash ? 'rgba(186, 48, 60, 0.85)' : 'rgba(248, 134, 128, 0.72)';
      ctx.lineWidth = ash ? 1.7 : 1.4;
      ctx.beginPath();
      ctx.moveTo(-19, -7);
      ctx.quadraticCurveTo(-8, -15, 5, -13);
      ctx.quadraticCurveTo(13, -9, 13, 0);
      ctx.stroke();
      drawGlow(ctx, 'ivory', 8, 0, 10, 0.5);
      const blink = Math.sin(time * 1.2) > 0.96 ? 0.2 : 1;
      ctx.fillStyle = '#f8f0dc';
      ctx.beginPath();
      ctx.ellipse(5, -1, 2.2, 1.4 * blink, -0.15, 0, Math.PI * 2);
      ctx.ellipse(10, -1, 1.8, 1.25 * blink, -0.22, 0, Math.PI * 2);
      ctx.fill();
      if (accessory === 'jadeMask') {
        ctx.save();
        ctx.translate(1.5, 37.5);
        drawJadeMaskAccessory(ctx, 0, time);
        ctx.restore();
      }
      // Accessories worn on the head (shared sculpted versions aligned to swimming hood origin)
      if (accessory === 'saltHat') {
        ctx.save();
        ctx.translate(4.5, 35.5);
        drawSaltHatAccessory(ctx, 0, time, p.vx * p.facing);
        ctx.restore();
      }
      if (accessory === 'antennaCopper') {
        drawCopperAntennaAccessory(ctx, drawGlow, 0, time, p.vx * p.facing, flash, -2, -13);
      }
      if (accessory === 'bambooKasa') {
        ctx.save();
        ctx.translate(4.5, 35.5);
        drawBambooKasaAccessory(ctx, 0, time, p.vx * p.facing, flash);
        ctx.restore();
      }
      if (accessory === 'kitsuneMask') {
        ctx.save();
        ctx.translate(1.5, 37.5);
        drawKitsuneMaskAccessory(ctx, 0, time, flash);
        ctx.restore();
      }
    }
    ctx.restore();
    ctx.restore();
  };

  // Above the water at full strength, below it translucent (the water shows through)
  const waveAt = (lx: number): number =>
    waterY - anchorY + waterSurfaceOffset(cx + lx * p.facing, time, isRiver ? 'river' : 'cenote');
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-70, -90);
  for (let lx = -70; lx <= 70; lx += 10) ctx.lineTo(lx, waveAt(lx));
  ctx.lineTo(70, -90);
  ctx.closePath();
  ctx.clip();
  const baseAlpha = ctx.globalAlpha;
  body();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-70, 90);
  for (let lx = -70; lx <= 70; lx += 10) ctx.lineTo(lx, waveAt(lx));
  ctx.lineTo(70, 90);
  ctx.closePath();
  ctx.clip();
  ctx.globalAlpha = baseAlpha * (isRiver ? 0.6 : 0.66);
  body();
  ctx.restore();

  // Crimson cloak floating on the surface behind him
  ctx.save();
  ctx.strokeStyle = flash ? '#ffffff' : ash ? '#c83440' : '#e0585e';
  ctx.lineWidth = 1.2;
  const cloakGrad = ctx.createLinearGradient(0, -4, -46, 6);
  if (flash) {
    cloakGrad.addColorStop(0, '#ffffff');
    cloakGrad.addColorStop(1, '#ffffff');
  } else if (ash) {
    cloakGrad.addColorStop(0, '#dfd4c6');
    cloakGrad.addColorStop(0.6, '#a89a8e');
    cloakGrad.addColorStop(1, '#584c48');
  } else {
    cloakGrad.addColorStop(0, '#b92635');
    cloakGrad.addColorStop(0.6, '#871622');
    cloakGrad.addColorStop(1, '#4c0a12');
  }
  ctx.fillStyle = cloakGrad;
  ctx.beginPath();
  ctx.moveTo(-2, -2);
  ctx.quadraticCurveTo(-18, -5 + wind * 0.3, -30, -1 + wind * 0.6);
  ctx.quadraticCurveTo(-40, 2 + wind, -48, 4 + wind);
  ctx.lineTo(-46, 9 + wind);
  ctx.quadraticCurveTo(-32, 9, -22, 7);
  ctx.quadraticCurveTo(-10, 8, 0, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (accessory === 'fireflyLantern' && !flash) {
    drawFireflyLanternAccessory(ctx, drawGlow, time, -10, -10, Math.sin(time * 2.6) * 1.8, 0.9);
  }
  if (accessory === 'chochinLantern' && !flash) {
    drawChochinLanternAccessory(ctx, drawGlow, time, -10, -10, Math.sin(time * 2.6) * 1.8, 0.9);
  }
  ctx.restore();

  ctx.restore();

  drawSurfaceRipples(ctx, cx - p.facing * 4, waterY + 1, time, 30, 0.5, isRiver ? '#ffd0c4' : '#bff6f9');
  if (drinking) {
    drawSurfaceRipples(ctx, p.drinkSpotX, p.drinkSpotY, time, 14, 0.7 * drinkProgress, '#e6fdff', 0.6);
  }
  drawWaterEntrySplash(ctx, p, time);
  ctx.restore();
}

/** Soaking in a hot spring: only the hood and the shoulders show above the steaming water. */
export function drawSoakingPilgrim(
  ctx: CanvasRenderingContext2D,
  p: PlayerState,
  time: number,
  waterY: number,
  drawGlow: DrawGlowFn
): void {
  const cx = p.x + p.w * 0.5;
  const bob = Math.sin(time * 1.6) * 1.4;
  const accessory = p.equippedAccessory ?? null;
  ctx.save();
  drawGlow(ctx, 'crimson', cx, waterY - 8, 40, 0.2);
  ctx.translate(cx, waterY - 9 + bob);
  ctx.scale(p.facing, 1);

  // Shoulders just under the surface
  ctx.fillStyle = accessory === 'ashCloak' ? '#a89b90' : '#8c1a25';
  ctx.beginPath();
  ctx.ellipse(0, 11, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  hoodPath(ctx);
  ctx.fillStyle = hoodGradient(ctx, false, accessory);
  ctx.strokeStyle = '#1b060a';
  ctx.lineWidth = 1.4;
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = accessory === 'ashCloak' ? 'rgba(186, 48, 60, 0.85)' : 'rgba(248, 134, 128, 0.72)';
  ctx.lineWidth = accessory === 'ashCloak' ? 1.7 : 1.4;
  ctx.beginPath();
  ctx.moveTo(-19, -7);
  ctx.quadraticCurveTo(-8, -15, 5, -13);
  ctx.quadraticCurveTo(13, -9, 13, 0);
  ctx.stroke();
  ctx.fillStyle = '#07050a';
  ctx.beginPath();
  ctx.ellipse(8, 0, 8, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Relaxed: eyes shut in two happy arcs, a small content smile
  ctx.strokeStyle = '#f8f0dc';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(5, 0.4, 2, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(10, 0.4, 1.6, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(8, 4.2, 2, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  if (accessory === 'jadeMask') {
    ctx.save();
    ctx.translate(1.5, 37.5);
    drawJadeMaskAccessory(ctx, 0, time);
    ctx.restore();
  }
  if (accessory === 'fireflyLantern') {
    drawFireflyLanternAccessory(ctx, drawGlow, time, -13, -2, Math.sin(time * 2.1) * 1.4, 0.86);
  }
  if (accessory === 'saltHat') {
    ctx.save();
    ctx.translate(4.5, 35.5);
    drawSaltHatAccessory(ctx, 0, time, 0);
    ctx.restore();
  }
  if (accessory === 'antennaCopper') {
    drawCopperAntennaAccessory(ctx, drawGlow, 0, time, 0, false, -2, -13);
  }
  // Bamboo-city wares float along with the pilgrim
  if (accessory === 'bambooKasa') {
    ctx.save();
    ctx.translate(4.5, 35.5);
    drawBambooKasaAccessory(ctx, 0, time, 0);
    ctx.restore();
  }
  if (accessory === 'kitsuneMask') {
    ctx.save();
    ctx.translate(1.5, 37.5);
    drawKitsuneMaskAccessory(ctx, 0, time);
    ctx.restore();
  }
  if (accessory === 'chochinLantern') {
    drawChochinLanternAccessory(ctx, drawGlow, time, -13, -2, Math.sin(time * 2.1) * 1.4, 0.86);
  }
  ctx.restore();
  drawSurfaceRipples(ctx, cx, waterY + 1, time, 24, 0.4, '#ffe6cf', 1.9);
}

// ───────────────────────────── Explorer ─────────────────────────────

function explorerLamp(ctx: CanvasRenderingContext2D, time: number, drawGlow: DrawGlowFn, flash: boolean, lift: number): void {
  // Shaft held up out of the water so the flame never touches it
  ctx.save();
  ctx.translate(9, -18);
  ctx.rotate(-0.48 - lift * 0.2);
  ctx.strokeStyle = flash ? '#ffffff' : '#6f5a44';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.lineTo(0, -62);
  ctx.stroke();
  const tipY = -62;
  ctx.strokeStyle = flash ? '#ffffff' : '#c89b5a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, tipY + 10);
  ctx.quadraticCurveTo(0, tipY - 10, 15, tipY - 5);
  ctx.stroke();
  const lampX = 15;
  const lampY = tipY + 5 + Math.sin(time * 2.2) * 2;
  drawGlow(ctx, 'amber', lampX, lampY, 46, 0.5);
  drawGlow(ctx, 'crimson', lampX, lampY, 20, 0.2);
  ctx.fillStyle = flash ? '#ffffff' : '#2d221c';
  ctx.strokeStyle = flash ? '#ffffff' : '#d4a664';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(lampX - 6, lampY - 7);
  ctx.lineTo(lampX + 6, lampY - 7);
  ctx.lineTo(lampX + 4, lampY + 8);
  ctx.lineTo(lampX - 4, lampY + 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  const flicker = Math.sin(time * 18) * 1.2;
  ctx.fillStyle = '#ff6b35';
  ctx.beginPath();
  ctx.ellipse(lampX, lampY + 1, 3.8, 5.6 + flicker * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff0c4';
  ctx.beginPath();
  ctx.ellipse(lampX, lampY + 2, 2, 3.2 + flicker * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Paddling legs: six chitin legs sweeping under the surface. */
function explorerLegs(ctx: CanvasRenderingContext2D, flash: boolean, phase: number, relaxed: boolean): void {
  const legDefs = [
    { hipX: -14, footX: -34, phase: 0.0, back: true },
    { hipX: -6, footX: -18, phase: 2.1, back: true },
    { hipX: 8, footX: 22, phase: 4.2, back: true },
    { hipX: -12, footX: -28, phase: 3.1, back: false },
    { hipX: -2, footX: -10, phase: 5.2, back: false },
    { hipX: 11, footX: 30, phase: 1.0, back: false },
  ];
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const leg of legDefs) {
    const sweep = relaxed ? Math.sin(phase * 0.25 + leg.phase) * 2 : Math.sin(phase + leg.phase);
    const fx = leg.footX - sweep * 8;
    const fy = 10 + (relaxed ? 0 : Math.max(0, sweep) * 7);
    const kx = (leg.hipX + fx) * 0.5;
    const ky = -2 - (relaxed ? 2 : Math.max(0, sweep) * 4);
    ctx.strokeStyle = flash ? '#ffffff' : leg.back ? '#120f16' : '#241b20';
    ctx.lineWidth = leg.back ? 2.6 : 3.2;
    ctx.beginPath();
    ctx.moveTo(leg.hipX, -8);
    ctx.lineTo(kx, ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();
    if (!flash && !leg.back) {
      ctx.strokeStyle = 'rgba(218, 174, 118, 0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(leg.hipX, -8);
      ctx.lineTo(kx, ky);
      ctx.stroke();
    }
  }
}

function explorerHead(
  ctx: CanvasRenderingContext2D,
  time: number,
  drawGlow: DrawGlowFn,
  flash: boolean,
  tilt: number,
  blink: boolean
): void {
  ctx.save();
  ctx.translate(3, -24);
  ctx.rotate(tilt + Math.sin(time * 1.3) * 0.03);
  ctx.fillStyle = flash ? '#ffffff' : '#5c4b41';
  ctx.strokeStyle = flash ? '#ffffff' : 'rgba(222, 178, 120, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-14, 2);
  ctx.quadraticCurveTo(-20, -13, -15, -20);
  ctx.quadraticCurveTo(0, -28, 13, -15);
  ctx.quadraticCurveTo(16, -4, 10, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (!flash) {
    ctx.fillStyle = '#0d090e';
    ctx.beginPath();
    ctx.ellipse(4, -6, 8.5, 8.5, 0.12, 0, Math.PI * 2);
    ctx.fill();
    if (blink) {
      ctx.strokeStyle = '#f5c77c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(2, -7, 2.2, Math.PI * 1.15, Math.PI * 1.85);
      ctx.arc(8, -7, 1.9, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#f5c77c';
      ctx.beginPath();
      ctx.ellipse(2, -7, 2.4, 2.4, 0, 0, Math.PI * 2);
      ctx.ellipse(8, -7, 2.1, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e58e49';
      ctx.beginPath();
      ctx.ellipse(0, -11, 1.3, 1.3, 0, 0, Math.PI * 2);
      ctx.ellipse(5.4, -12, 1.4, 1.4, 0, 0, Math.PI * 2);
      ctx.ellipse(10.6, -10.5, 1.1, 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = flash ? '#ffffff' : '#99826c';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-4, -18);
  ctx.quadraticCurveTo(-16, -32, -24, -26 + Math.sin(time * 3) * 2);
  ctx.moveTo(4, -18);
  ctx.quadraticCurveTo(12, -32, 20, -26 - Math.sin(time * 3) * 2);
  ctx.stroke();
  ctx.restore();
}

/** The Explorer afloat: body at the surface, six legs paddling under it, lamp held high. */
export function drawSwimmingExplorer(
  ctx: CanvasRenderingContext2D,
  comp: CompanionState,
  time: number,
  waterY: number,
  drawGlow: DrawGlowFn
): void {
  const flash = comp.hitFlashTimer > 0;
  const bob = Math.sin(time * 2.2) * 1.6;
  const sinkOffset = Math.max(-12, Math.min(22, comp.y - (waterY + 16)));
  ctx.save();
  if (comp.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0) ctx.globalAlpha = 0.62;
  drawGlow(ctx, 'amber', comp.x, waterY - 26 + sinkOffset * 0.5, 70, 0.3);
  ctx.translate(comp.x, waterY + 2 + bob + sinkOffset * 0.65);
  ctx.scale(comp.facing, 1);
  ctx.rotate((comp.swimPitch ?? 0) * (comp.swimBlend ?? 1));

  const body = (alpha: number): void => {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Legs under the water
    explorerLegs(ctx, flash, comp.legPhase, false);
    // Abdomen floating behind, half under
    ctx.save();
    ctx.translate(-19, 2);
    ctx.rotate(-0.2);
    const abd = ctx.createRadialGradient(-4, -3, 2, 0, 0, 22);
    if (flash) {
      abd.addColorStop(0, '#ffffff');
      abd.addColorStop(1, '#ffffff');
    } else {
      abd.addColorStop(0, '#4f3a36');
      abd.addColorStop(0.65, '#251a1d');
      abd.addColorStop(1, '#100c11');
    }
    ctx.fillStyle = abd;
    ctx.strokeStyle = flash ? '#ffffff' : 'rgba(210, 152, 92, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 19, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    // Cloak hump over the thorax, riding the surface
    const cloak = ctx.createLinearGradient(0, -26, 0, 4);
    if (flash) {
      cloak.addColorStop(0, '#ffffff');
      cloak.addColorStop(1, '#ffffff');
    } else {
      cloak.addColorStop(0, '#726052');
      cloak.addColorStop(0.55, '#473934');
      cloak.addColorStop(1, '#251d1f');
    }
    ctx.fillStyle = cloak;
    ctx.strokeStyle = flash ? '#ffffff' : 'rgba(224, 182, 128, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12, -18);
    ctx.quadraticCurveTo(-16, -26, -4, -27);
    ctx.quadraticCurveTo(12, -26, 14, -12);
    ctx.lineTo(10, 2);
    ctx.lineTo(-14, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    explorerHead(ctx, time, drawGlow, flash, 0.06, Math.sin(time * 0.9) > 0.95);
    ctx.restore();
  };

  const waveAt = (lx: number): number => waterSurfaceOffset(comp.x + lx * comp.facing, time, 'river') - 3 - bob;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-60, -80);
  for (let lx = -60; lx <= 60; lx += 10) ctx.lineTo(lx, waveAt(lx));
  ctx.lineTo(60, -80);
  ctx.closePath();
  ctx.clip();
  body(1);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-60, 60);
  for (let lx = -60; lx <= 60; lx += 10) ctx.lineTo(lx, waveAt(lx));
  ctx.lineTo(60, 60);
  ctx.closePath();
  ctx.clip();
  body(0.62);
  ctx.restore();

  explorerLamp(ctx, time, drawGlow, flash, 0.2);
  ctx.restore();
  drawSurfaceRipples(ctx, comp.x, waterY + 1, time, 34, 0.45, '#ffe6b8');
}

/** Soaking beside the pilgrim: legs draped in the water, lamp up, eyes shut. */
export function drawSoakingExplorer(
  ctx: CanvasRenderingContext2D,
  comp: CompanionState,
  time: number,
  waterY: number,
  drawGlow: DrawGlowFn
): void {
  const flash = comp.hitFlashTimer > 0;
  const bob = Math.sin(time * 1.5 + 1) * 1.2;
  ctx.save();
  drawGlow(ctx, 'amber', comp.x, waterY - 26, 70, 0.3);
  ctx.translate(comp.x, waterY + 3 + bob);
  ctx.scale(comp.facing, 1);
  ctx.save();
  ctx.globalAlpha = 0.6;
  explorerLegs(ctx, flash, comp.legPhase, true);
  ctx.restore();
  const cloak = ctx.createLinearGradient(0, -22, 0, 6);
  cloak.addColorStop(0, flash ? '#ffffff' : '#726052');
  cloak.addColorStop(0.55, flash ? '#ffffff' : '#473934');
  cloak.addColorStop(1, flash ? '#ffffff' : '#251d1f');
  ctx.fillStyle = cloak;
  ctx.strokeStyle = flash ? '#ffffff' : 'rgba(224, 182, 128, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-13, -4);
  ctx.quadraticCurveTo(-14, -18, -2, -19);
  ctx.quadraticCurveTo(12, -18, 13, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  explorerHead(ctx, time, drawGlow, flash, 0.14, true);
  explorerLamp(ctx, time, drawGlow, flash, 0.1);
  ctx.restore();
  drawSurfaceRipples(ctx, comp.x, waterY + 1, time, 26, 0.4, '#ffe6cf', 2.1);
}

// ───────────────────────────── Hot spring ─────────────────────────────

/** Stone basin of steaming crimson-jade water with a copper sign at its edge. */
export function drawHotSpringBasin(
  ctx: CanvasRenderingContext2D,
  spring: HotSpringDef,
  time: number,
  drawGlow: DrawGlowFn
): void {
  const left = spring.x - spring.w * 0.5;
  const right = spring.x + spring.w * 0.5;
  const top = spring.waterY - 8;
  ctx.save();

  if (spring.indoor) {
    // Grand recessed indoor cedar-and-jade thermal pool: water comes from drawWaterZones below,
    // so we add crisp wooden coping rims, gentle steam plumes, and the copper "TERMAS PARA DOS" sign
    drawGlow(ctx, 'amber', spring.x, spring.waterY - 12, spring.w * 0.42, 0.24);

    // Cedar edge coping blocks flanking the pool
    ctx.fillStyle = '#5c3926';
    ctx.strokeStyle = '#d49a62';
    ctx.lineWidth = 1.4;
    ctx.fillRect(left - 18, top - 2, 22, 16);
    ctx.strokeRect(left - 18, top - 2, 22, 16);
    ctx.fillRect(right - 4, top - 2, 22, 16);
    ctx.strokeRect(right - 4, top - 2, 22, 16);

    // Lazy warm steam wisps drifting gently across the whole mineral pool
    ctx.strokeStyle = 'rgba(244, 240, 228, 0.24)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const u = ((time * 0.18 + i * 0.19) % 1 + 1) % 1;
      const sx = left + 60 + ((i * 97) % (spring.w - 120)) + Math.sin(u * 5 + i) * 12;
      ctx.globalAlpha = Math.sin(u * Math.PI) * 0.48;
      ctx.beginPath();
      ctx.moveTo(sx, spring.waterY - u * 84);
      ctx.lineTo(sx + Math.sin(u * 8 + i) * 11, spring.waterY - u * 84 - 24);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Copper sign mounted on the west cedar deck edge so entering players see it immediately
    const signX = left - 18;
    const deckY = spring.waterY - 6;
    ctx.strokeStyle = '#5c4034';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(signX, deckY);
    ctx.lineTo(signX, deckY - 46);
    ctx.stroke();
    drawGlow(ctx, 'amber', signX, deckY - 46, 36, 0.36);
    ctx.fillStyle = '#3a2519';
    ctx.strokeStyle = '#d49e62';
    ctx.lineWidth = 1.6;
    ctx.fillRect(signX - 24, deckY - 64, 48, 24);
    ctx.strokeRect(signX - 24, deckY - 64, 48, 24);
    ctx.fillStyle = '#f0bc7e';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(signX - 18 + i * 9, deckY - 58, 6, 2);
      ctx.fillRect(signX - 18 + ((i + 1) % 4) * 9, deckY - 51, 6, 2);
    }
    ctx.restore();
    return;
  }

  drawGlow(ctx, 'amber', spring.x, spring.waterY, spring.w * 0.8, 0.32);

  // Basin walls
  ctx.fillStyle = '#2a1c1e';
  ctx.strokeStyle = '#6c4f42';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(left - 8, spring.y);
  ctx.lineTo(left - 8, top - 4);
  ctx.lineTo(right + 8, top - 4);
  ctx.lineTo(right + 8, spring.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Steaming water
  const water = ctx.createLinearGradient(0, spring.waterY, 0, spring.y);
  water.addColorStop(0, 'rgba(214, 122, 92, 0.9)');
  water.addColorStop(0.5, 'rgba(142, 54, 58, 0.94)');
  water.addColorStop(1, 'rgba(58, 20, 30, 0.98)');
  ctx.fillStyle = water;
  ctx.fillRect(left, spring.waterY, spring.w, spring.y - spring.waterY);

  // Rim highlight & carved lip
  ctx.strokeStyle = '#a88a72';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left - 10, top - 4);
  ctx.lineTo(right + 10, top - 4);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(248, 208, 188, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let sx = left; sx <= right; sx += 8) {
    const y = spring.waterY + Math.sin(sx * 0.09 + time * 2.6) * 1.6;
    if (sx === left) ctx.moveTo(sx, y);
    else ctx.lineTo(sx, y);
  }
  ctx.stroke();

  // Lazy steam wisps
  ctx.strokeStyle = 'rgba(246, 232, 214, 0.3)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const u = ((time * 0.22 + i * 0.27) % 1 + 1) % 1;
    const sx = left + 20 + ((i * 37) % (spring.w - 40)) + Math.sin(u * 6 + i) * 7;
    ctx.globalAlpha = Math.sin(u * Math.PI) * 0.5;
    ctx.beginPath();
    ctx.moveTo(sx, spring.waterY - u * 70);
    ctx.lineTo(sx + Math.sin(u * 9 + i) * 9, spring.waterY - u * 70 - 22);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Copper sign: "TERMAS PARA DOS"
  ctx.strokeStyle = '#5c4034';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(right + 8, spring.y);
  ctx.lineTo(right + 8, top - 30);
  ctx.stroke();
  drawGlow(ctx, 'amber', right + 8, top - 36, 28, 0.35);
  ctx.fillStyle = '#3a2519';
  ctx.strokeStyle = '#c88c52';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.rect(right - 14, top - 48, 44, 22);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e0a56a';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(right - 8 + i * 9, top - 42, 6, 2);
    ctx.fillRect(right - 8 + ((i + 1) % 4) * 9, top - 36, 6, 2);
  }
  ctx.restore();
}
