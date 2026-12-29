import type { BossState, EnemyState, PropDeco } from '../types';
import { drawSeedOfLife } from './fungalRenderer';
import type { BellRuntimeState, DrawGlowFn, RenderState } from './types';

/**
 * Renders the soaring Gothic silver-and-obsidian spire interior backdrop
 * for Act II's La Atalaya de la Estrella Lejana dungeon.
 */
export function drawTowerBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderState
): void {
  const isApex = state.room.id === 'atalaya_cupula';
  const pxFar = -state.cameraX * 0.14;
  const pxMid = -state.cameraX * 0.28;

  // Deep liturgical silver-slate atmosphere gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  if (isApex) {
    grad.addColorStop(0, 'rgba(18, 22, 34, 0.88)');
    grad.addColorStop(0.5, 'rgba(14, 17, 26, 0.72)');
    grad.addColorStop(1, 'rgba(6, 7, 12, 0.94)');
  } else {
    grad.addColorStop(0, 'rgba(12, 14, 22, 0.82)');
    grad.addColorStop(0.45, 'rgba(16, 19, 30, 0.65)');
    grad.addColorStop(1, 'rgba(6, 6, 10, 0.92)');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Far cathedral lancet silver arch colonnade
  const bayW = 260;
  const startFar = Math.floor(-pxFar / bayW) * bayW - bayW;
  ctx.save();
  ctx.strokeStyle = 'rgba(204, 214, 232, 0.14)';
  ctx.fillStyle = 'rgba(140, 158, 192, 0.04)';
  for (let wx = startFar; wx < -pxFar + width + bayW; wx += bayW) {
    const sx = wx + pxFar;
    // Tall pointed Gothic lancet window silhouette
    ctx.beginPath();
    ctx.moveTo(sx + 48, height);
    ctx.lineTo(sx + 48, height * 0.34);
    ctx.quadraticCurveTo(sx + bayW * 0.5, height * 0.08, sx + bayW - 48, height * 0.34);
    ctx.lineTo(sx + bayW - 48, height);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();

    // Fine vertical silver mullion & faint Seed of Life medallion inside lancet
    ctx.beginPath();
    ctx.moveTo(sx + bayW * 0.5, height * 0.22);
    ctx.lineTo(sx + bayW * 0.5, height);
    ctx.lineWidth = 1;
    ctx.stroke();

    drawSeedOfLife(ctx, sx + bayW * 0.5, height * 0.36, 19, 'rgba(218, 226, 240, 0.13)', 1.0, state.time * 0.04);
  }
  ctx.restore();

  // Mid-plane massive silver buttress ribs & diagonal moonlight shafts
  const ribSpacing = 380;
  const startMid = Math.floor(-pxMid / ribSpacing) * ribSpacing - ribSpacing;
  ctx.save();
  for (let wx = startMid; wx < -pxMid + width + ribSpacing; wx += ribSpacing) {
    const sx = wx + pxMid;
    const rg = ctx.createLinearGradient(sx, 0, sx + 95, height);
    rg.addColorStop(0, 'rgba(220, 228, 244, 0.08)');
    rg.addColorStop(0.6, 'rgba(180, 194, 218, 0.025)');
    rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + 68, 0);
    ctx.lineTo(sx + 210, height);
    ctx.lineTo(sx + 92, height);
    ctx.closePath();
    ctx.fill();

    // Dark carved spire buttress behind gameplay plane
    ctx.fillStyle = 'rgba(10, 12, 18, 0.52)';
    ctx.fillRect(sx - 18, 0, 36, height);
    ctx.strokeStyle = 'rgba(196, 208, 228, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx - 18, 0);
    ctx.lineTo(sx - 18, height);
    ctx.moveTo(sx + 18, 0);
    ctx.lineTo(sx + 18, height);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Renders bespoke religious silver & Seed of Life props for the tower dungeon.
 */
export function drawTowerProp(
  ctx: CanvasRenderingContext2D,
  prop: PropDeco,
  time: number,
  drawGlow: DrawGlowFn
): boolean {
  switch (prop.kind) {
    case 'seedRoseWindow': {
      const r = 92;
      drawGlow(ctx, 'silver', 0, 0, r * 1.9, 0.32 + Math.sin(time * 0.9) * 0.05);
      // Recessed gothic silver stone surround
      const rg = ctx.createRadialGradient(0, -10, 8, 0, 0, r);
      rg.addColorStop(0, 'rgba(232, 238, 250, 0.32)');
      rg.addColorStop(0.45, 'rgba(130, 148, 178, 0.16)');
      rg.addColorStop(1, 'rgba(16, 19, 28, 0.9)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Double filigreed silver bezel rings
      ctx.strokeStyle = '#d3dae8';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(168, 184, 212, 0.65)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r - 9, 0, Math.PI * 2);
      ctx.stroke();

      // Twelve radial liturgical lead spokes
      ctx.strokeStyle = 'rgba(218, 224, 236, 0.35)';
      ctx.lineWidth = 1.25;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r * 0.62), Math.sin(a) * (r * 0.62));
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
      }

      // Central Seed of Life sacred geometry motif
      drawSeedOfLife(ctx, 0, 0, r * 0.31, '#e8eef8', 1.65, time * 0.06, 0.92);
      drawSeedOfLife(ctx, 0, 0, r * 0.31, '#b8cae8', 0.95, -time * 0.03 + Math.PI / 6, 0.45);
      return true;
    }

    case 'silverPillar': {
      // Fluted cracked silver marble column with Seed of Life capital
      const pg = ctx.createLinearGradient(-22, 0, 22, 0);
      pg.addColorStop(0, '#444b5e');
      pg.addColorStop(0.32, '#cfd6e4');
      pg.addColorStop(0.58, '#8d96ad');
      pg.addColorStop(1, '#262b38');
      ctx.fillStyle = pg;
      ctx.fillRect(-20, -320, 40, 320);

      // Ornate pedestal base & capital
      ctx.fillStyle = '#aeb6c8';
      ctx.fillRect(-30, -24, 60, 24);
      ctx.fillRect(-32, -338, 64, 18);
      ctx.strokeStyle = '#e7edf7';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-28, -22, 56, 20);
      ctx.strokeRect(-30, -336, 60, 14);

      // Cracks & Seed of Life medallion on shaft
      ctx.strokeStyle = 'rgba(20, 22, 32, 0.7)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-10, -240);
      ctx.lineTo(-2, -214);
      ctx.lineTo(8, -196);
      ctx.moveTo(-2, -214);
      ctx.lineTo(-14, -192);
      ctx.stroke();

      drawSeedOfLife(ctx, 0, -140, 11, '#eef3fb', 1.15, 0, 0.78);
      drawSeedOfLife(ctx, 0, -278, 9, '#d6dfee', 1.0, 0, 0.6);
      return true;
    }

    case 'silverBellArch': {
      // Tall pointed silver cathedral arch framing a carved crest bell
      ctx.strokeStyle = '#bfc8dc';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(-78, 0);
      ctx.lineTo(-78, -205);
      ctx.quadraticCurveTo(-78, -320, 0, -372);
      ctx.quadraticCurveTo(78, -320, 78, -205);
      ctx.lineTo(78, 0);
      ctx.stroke();

      ctx.strokeStyle = '#edf2fa';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-72, 0);
      ctx.lineTo(-72, -202);
      ctx.quadraticCurveTo(-72, -310, 0, -360);
      ctx.quadraticCurveTo(72, -310, 72, -202);
      ctx.lineTo(72, 0);
      ctx.stroke();

      // Small decorative keystone bell with Seed of Life ring
      drawSeedOfLife(ctx, 0, -305, 12, 'rgba(232, 238, 250, 0.75)', 1.1, time * 0.05);
      ctx.fillStyle = '#9aa6be';
      ctx.beginPath();
      ctx.moveTo(-12, -284);
      ctx.quadraticCurveTo(-11, -300, 0, -304);
      ctx.quadraticCurveTo(11, -300, 12, -284);
      ctx.lineTo(17, -268);
      ctx.lineTo(-17, -268);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#eef2fa';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      return true;
    }

    case 'silverCenser': {
      const sway = Math.sin(time * 0.9 + prop.x * 0.02) * 8;
      ctx.strokeStyle = 'rgba(205, 214, 232, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -140);
      ctx.quadraticCurveTo(sway * 0.4, -70, sway, -12);
      ctx.stroke();

      ctx.translate(sway, 0);
      drawGlow(ctx, 'silver', 0, 8, 42, 0.34 + Math.sin(time * 3 + prop.x) * 0.08);
      // Ornate silver censer lantern body
      ctx.fillStyle = '#bcc6db';
      ctx.strokeStyle = '#eff4fb';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(12, -2);
      ctx.lineTo(9, 14);
      ctx.lineTo(0, 24);
      ctx.lineTo(-9, 14);
      ctx.lineTo(-12, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing pale star core
      ctx.fillStyle = '#f8fbff';
      ctx.beginPath();
      ctx.arc(0, 4, 4.2, 0, Math.PI * 2);
      ctx.fill();
      return true;
    }

    case 'kneelingReliquary': {
      // Shrouded kneeling silver-stone pilgrim statue with candle & miniature bell
      ctx.fillStyle = '#1f2330';
      ctx.strokeStyle = '#b9c4da';
      ctx.lineWidth = 1.6;
      // Plinth
      ctx.fillRect(-30, -18, 60, 18);
      ctx.strokeRect(-30, -18, 60, 18);
      // Bowed cloak figure
      ctx.beginPath();
      ctx.moveTo(-22, -18);
      ctx.quadraticCurveTo(-24, -68, -2, -96);
      ctx.quadraticCurveTo(18, -86, 20, -48);
      ctx.lineTo(24, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Hooded head bowed in prayer
      ctx.beginPath();
      ctx.arc(2, -98, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tiny glowing halo seed behind bowed statue
      drawSeedOfLife(ctx, -2, -98, 9.5, 'rgba(224, 234, 250, 0.55)', 0.9, 0);
      // Small lit vigil flame in front hands
      drawGlow(ctx, 'amber', 22, -52, 26, 0.55 + Math.sin(time * 7 + prop.x) * 0.12);
      ctx.fillStyle = '#ffd59e';
      ctx.beginPath();
      ctx.ellipse(22, -54, 2.8, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      return true;
    }

    case 'seedBanner': {
      const sway = Math.sin(time * 1.4 + prop.x * 0.015) * 9;
      ctx.strokeStyle = '#ced6e6';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -190);
      ctx.moveTo(-28, -172);
      ctx.lineTo(28, -172);
      ctx.stroke();

      const bg = ctx.createLinearGradient(0, -172, 0, -45);
      bg.addColorStop(0, '#cfd6e5');
      bg.addColorStop(0.55, '#5b657d');
      bg.addColorStop(1, '#1e2230');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(-22, -170);
      ctx.lineTo(22, -170);
      ctx.lineTo(24 + sway * 0.65, -72);
      ctx.lineTo(0 + sway, -38);
      ctx.lineTo(-22 + sway * 0.55, -72);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#eef3fc';
      ctx.lineWidth = 1.25;
      ctx.stroke();
      drawSeedOfLife(ctx, sway * 0.3, -120, 9.5, '#f6f9ff', 1.15, 0, 0.9);
      return true;
    }

    case 'distantFungalRoots': {
      // Towering white fungal roots looming in the misty horizon beyond the dome
      ctx.save();
      drawGlow(ctx, 'silver', 0, -90, 260, 0.35 + Math.sin(time * 0.6) * 0.08);
      ctx.lineCap = 'round';
      const rootCount = 9;
      for (let i = 0; i < rootCount; i++) {
        const spread = (i - (rootCount - 1) / 2) * 58;
        const sway = Math.sin(time * 0.55 + i * 1.1) * 14;
        ctx.strokeStyle = `rgba(232, 236, 246, ${0.22 + (i % 3) * 0.08})`;
        ctx.lineWidth = 12 - Math.abs(i - 4) * 1.4;
        ctx.beginPath();
        ctx.moveTo(spread * 1.1, 220);
        ctx.bezierCurveTo(
          spread * 0.8 + sway,
          60,
          spread * 1.35 - sway,
          -95,
          spread * 0.55 + sway * 0.6,
          -240
        );
        ctx.stroke();

        // Delicate pale spore tendrils branching out
        ctx.strokeStyle = 'rgba(246, 249, 255, 0.25)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(spread * 0.85 + sway * 0.5, -35);
        ctx.quadraticCurveTo(spread * 1.25, -90, spread * 1.4 + sway, -145);
        ctx.stroke();
      }
      ctx.restore();
      return true;
    }

    default:
      return false;
  }
}

/**
 * Renders interactive resonant Sacred Bells embossed with the Seed of Life.
 * Slashing a bell tolls a silver harmonic wave that freezes nearby enemies!
 */
export function drawSacredBells(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  drawGlow: DrawGlowFn
): void {
  const bells = state.room.bells;
  if (!bells || bells.length === 0) return;

  for (const bell of bells) {
    const rt: BellRuntimeState = state.bellStates?.[bell.id] ?? {
      cooldownTimer: 0,
      ringTimer: 0,
      ringMaxTime: 1.1,
      swingAngle: 0,
      swingVel: 0,
    };
    const ready = rt.cooldownTimer <= 0;

    // Expanding Seed of Life shockwave ring when struck!
    if (rt.ringTimer > 0) {
      const progress = 1 - rt.ringTimer / rt.ringMaxTime;
      const alpha = (1 - progress) * 0.82;
      const waveR = bell.radius + progress * Math.min(bell.stunRadius, 360);
      ctx.save();
      ctx.translate(bell.x, bell.y);
      ctx.strokeStyle = `rgba(220, 234, 255, ${alpha})`;
      ctx.lineWidth = 4.5 * (1 - progress * 0.7);
      ctx.beginPath();
      ctx.arc(0, 0, waveR, 0, Math.PI * 2);
      ctx.stroke();
      drawSeedOfLife(ctx, 0, 0, waveR * 0.36, '#eef4ff', 1.6, progress * 0.65, alpha * 0.75);
      ctx.restore();
    }

    // Chain suspension from ceiling
    if (bell.hanging) {
      ctx.strokeStyle = ready ? '#c9d4e8' : '#586075';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.moveTo(bell.x, bell.chainTopY ?? 40);
      ctx.lineTo(bell.x + Math.sin(rt.swingAngle) * 18, bell.y - bell.radius + 6);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.save();
    ctx.translate(bell.x, bell.y);
    ctx.rotate(rt.swingAngle);

    if (ready) {
      const pulse = 0.36 + Math.sin(state.time * 3.4 + bell.x * 0.01) * 0.12;
      drawGlow(ctx, 'silver', 0, 2, bell.radius * 2.1, pulse);
    }

    // Ornate flared silver cathedral bell body
    const bg = ctx.createLinearGradient(-bell.radius, 0, bell.radius, 0);
    bg.addColorStop(0, ready ? '#5a6680' : '#2a2e3a');
    bg.addColorStop(0.32, ready ? '#edf2fa' : '#656c7e');
    bg.addColorStop(0.62, ready ? '#9aa8c4' : '#3d4354');
    bg.addColorStop(1, ready ? '#3b4358' : '#1b1e27');
    ctx.fillStyle = bg;

    ctx.beginPath();
    ctx.moveTo(-bell.radius * 0.42, -bell.radius * 0.78);
    ctx.quadraticCurveTo(0, -bell.radius * 1.05, bell.radius * 0.42, -bell.radius * 0.78);
    ctx.quadraticCurveTo(bell.radius * 0.62, 0, bell.radius * 0.94, bell.radius * 0.56);
    ctx.quadraticCurveTo(0, bell.radius * 0.84, -bell.radius * 0.94, bell.radius * 0.56);
    ctx.quadraticCurveTo(-bell.radius * 0.62, 0, -bell.radius * 0.42, -bell.radius * 0.78);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = ready ? '#f6f9ff' : '#586075';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Bell rim clapper sphere hanging below
    ctx.fillStyle = ready ? '#ffe3b2' : '#4d5261';
    ctx.beginPath();
    ctx.arc(0, bell.radius * 0.76, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ready ? '#ffffff' : '#333845';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Glowing Seed of Life emblem embossed right across the bell waist!
    drawSeedOfLife(
      ctx,
      0,
      -bell.radius * 0.06,
      bell.radius * 0.25,
      ready ? '#ffffff' : '#70788c',
      ready ? 1.4 : 1.0,
      0,
      ready ? 0.95 : 0.45
    );

    ctx.restore();

    // Subtle diegetic cooldown arc ring around recharging bells
    if (!ready) {
      const pct = 1 - Math.max(0, Math.min(1, rt.cooldownTimer / bell.cooldown));
      ctx.strokeStyle = 'rgba(176, 198, 232, 0.5)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(bell.x, bell.y, bell.radius + 10, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      ctx.stroke();
    }
  }
}

/**
 * Draws the two new Act II tower enemies:
 * - 'acolyte' (Silver-masked pilgrim carrying a bell-halberd)
 * - 'chimeWisp' (Hovering porcelain Seed-of-Life bell construct)
 */
export function drawTowerEnemy(
  ctx: CanvasRenderingContext2D,
  e: EnemyState,
  time: number,
  drawGlow: DrawGlowFn
): boolean {
  const flash = e.hitFlashTimer > 0;
  const telegraph = e.state === 'telegraph';
  const attacking = e.state === 'attack';
  const stunned = (e.stunTimer ?? 0) > 0;

  if (e.kind === 'acolyte') {
    ctx.save();
    ctx.scale(e.facing, 1);
    // Ground contact shadow
    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    ctx.beginPath();
    ctx.ellipse(0, e.h * 0.5, 22, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Swinging liturgical silver-slate robe
    const bob = stunned ? 0 : Math.sin(e.animTime * 9) * 2.5;
    const rg = ctx.createLinearGradient(-16, -e.h * 0.4, 16, e.h * 0.5);
    rg.addColorStop(0, flash ? '#ffffff' : stunned ? '#a8bdd8' : '#d5dce8');
    rg.addColorStop(0.45, flash ? '#ffffff' : '#3a4256');
    rg.addColorStop(1, flash ? '#ffffff' : '#141722');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(-12, -e.h * 0.25 + bob);
    ctx.lineTo(12, -e.h * 0.25 + bob);
    ctx.lineTo(18, e.h * 0.48);
    ctx.lineTo(-19, e.h * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = flash ? '#fff' : telegraph ? '#ff8b78' : '#cad4e8';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Ornate cracked silver bell-hood mask
    ctx.fillStyle = flash ? '#fff' : '#dce3f0';
    ctx.beginPath();
    ctx.moveTo(-11, -e.h * 0.25 + bob);
    ctx.lineTo(-8, -e.h * 0.48 + bob);
    ctx.lineTo(0, -e.h * 0.62 + bob);
    ctx.lineTo(10, -e.h * 0.46 + bob);
    ctx.lineTo(11, -e.h * 0.25 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing eye slit
    drawGlow(ctx, stunned ? 'silver' : telegraph ? 'amber' : 'silver', 5, -e.h * 0.37 + bob, 14, 0.72);
    ctx.fillStyle = stunned ? '#cde4ff' : telegraph ? '#ffd28a' : '#f4f8ff';
    ctx.fillRect(2, -e.h * 0.4 + bob, 7, 3.2);

    // Long silver bell-halberd raised on telegraph, swept forward on attack
    ctx.save();
    ctx.translate(6, -6 + bob);
    const wAngle = stunned ? 0.55 : telegraph ? -1.35 : attacking ? 0.85 : -0.45 + Math.sin(e.animTime * 4) * 0.1;
    ctx.rotate(wAngle);
    ctx.strokeStyle = '#d4dceb';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-10, 22);
    ctx.lineTo(26, -34);
    ctx.stroke();
    // Bell-head mace at tip
    ctx.fillStyle = flash ? '#fff' : '#e6edf7';
    ctx.beginPath();
    ctx.arc(27, -36, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    if (stunned) {
      drawSeedOfLife(ctx, 0, -e.h * 0.66, 11, '#e8f2ff', 1.25, time * 2.4, 0.9);
    }
    return true;
  }

  if (e.kind === 'chimeWisp') {
    const hover = stunned ? 0 : Math.sin(time * 3.1 + e.originX * 0.04) * 5;
    ctx.save();
    ctx.translate(0, hover);
    drawGlow(ctx, stunned ? 'silver' : telegraph ? 'amber' : 'silver', 0, 0, stunned ? 42 : 34, 0.46);

    // Rotating outer Seed of Life ring halo
    drawSeedOfLife(ctx, 0, 0, 12, flash ? '#fff' : stunned ? '#a8d2ff' : '#dce6f8', 1.15, stunned ? 0 : time * 0.9, 0.85);

    // Central floating porcelain-silver bell core
    const bg = ctx.createRadialGradient(-3, -5, 2, 0, 0, 16);
    bg.addColorStop(0, flash ? '#ffffff' : '#f4f8ff');
    bg.addColorStop(0.6, flash ? '#ffffff' : '#96a6c4');
    bg.addColorStop(1, flash ? '#ffffff' : '#2a3142');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-8, -12);
    ctx.quadraticCurveTo(0, -20, 8, -12);
    ctx.lineTo(14, 9);
    ctx.quadraticCurveTo(0, 16, -14, 9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = telegraph ? '#ffd28a' : '#f2f6ff';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Glowing clapper pupil
    ctx.fillStyle = telegraph ? '#ffe29c' : '#e6f0ff';
    ctx.beginPath();
    ctx.arc(0, 10, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (stunned) {
      ctx.strokeStyle = 'rgba(208, 232, 255, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
    return true;
  }

  return false;
}

/**
 * Renders the Act II climax boss: "Campanario de la Estrella Lejana"
 * Towering silver knight with cracked armor, cathedral halo helm,
 * and a colossal Bell-Hammer embossed with Seed of Life geometry.
 */
export function drawBellKnightBoss(
  ctx: CanvasRenderingContext2D,
  boss: BossState,
  time: number,
  drawGlow: DrawGlowFn
): void {
  const cx = boss.x + boss.w / 2;
  const cy = boss.y + boss.h / 2;
  const flash = boss.hitFlashTimer > 0;
  const p2 = boss.phase === 2;
  const stunned = (boss.stunTimer ?? 0) > 0;
  const windup = boss.moveStage === 'windup' && boss.move !== 'idle' && boss.move !== 'stalk';

  ctx.save();
  // Grounded arena shadow
  ctx.fillStyle = 'rgba(0,0,0,0.62)';
  const groundDist = Math.max(0, boss.floorY - (boss.y + boss.h));
  const shScale = Math.max(0.45, 1 - groundDist / 380);
  ctx.beginPath();
  ctx.ellipse(cx, boss.floorY + 2, 68 * shScale, 12 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(cx, cy);
  if (boss.move === 'ko') {
    const t = Math.max(0, boss.koTimer / 2.2);
    ctx.globalAlpha = t;
    ctx.translate((Math.random() - 0.5) * 6, (1 - t) * 18);
  }
  ctx.scale(boss.facing, 1);

  const bob = stunned ? Math.sin(time * 22) * 1.5 : Math.sin(boss.animTime * (p2 ? 5.2 : 3.2)) * 3.5;

  // Dramatic starlight aura radiating behind cracked silver armor in Phase 2
  drawGlow(ctx, p2 ? 'amber' : 'silver', 0, -18 + bob, p2 ? 148 : 118, p2 ? 0.56 : 0.34);

  // Tattered liturgical silver-ivory cape billowing behind knight
  const capeSway = Math.sin(time * 4.5 + boss.legPhase) * 12;
  ctx.fillStyle = flash ? '#fff' : '#262c3d';
  ctx.beginPath();
  ctx.moveTo(-22, -46 + bob);
  ctx.quadraticCurveTo(-68 - capeSway * 0.4, 8 + bob, -62 - capeSway, 70);
  ctx.lineTo(-24 - capeSway * 0.4, 58);
  ctx.lineTo(-8, 72);
  ctx.lineTo(14, 18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = p2 ? '#ffd28c' : '#9aa9c4';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Giant articulated silver greaves
  const stride = Math.sin(boss.legPhase) * 14 * (Math.abs(boss.vx) > 20 ? 1 : 0.15);
  for (const side of [-1, 1]) {
    const lx = side * 16 + side * stride;
    ctx.fillStyle = flash ? '#fff' : '#77839d';
    ctx.strokeStyle = '#e8eef8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(lx - 11, 22 + bob);
    ctx.lineTo(lx + 11, 22 + bob);
    ctx.lineTo(lx + 14, 76);
    ctx.lineTo(lx - 13, 76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Broad sculpted cracked silver cuirass torso
  const cg = ctx.createLinearGradient(-38, -50, 40, 28);
  cg.addColorStop(0, flash ? '#ffffff' : '#f2f6ff');
  cg.addColorStop(0.42, flash ? '#ffffff' : '#97a4bf');
  cg.addColorStop(0.85, flash ? '#ffffff' : '#3d4558');
  cg.addColorStop(1, flash ? '#ffffff' : '#1b202e');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(-34, -46 + bob);
  ctx.lineTo(34, -46 + bob);
  ctx.lineTo(26, 26 + bob);
  ctx.lineTo(0, 36 + bob);
  ctx.lineTo(-26, 26 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = flash ? '#fff' : p2 ? '#ffdfa8' : '#eef3fc';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Embossed Seed of Life breastplate seal
  drawSeedOfLife(ctx, 0, -12 + bob, 14, p2 ? '#ffe3b2' : '#eef4ff', 1.45, 0, 0.92);

  // Armor fissure cracks glowing pale-white / warm gold as damage mounts
  if (boss.crackLevel >= 1 || p2) {
    ctx.strokeStyle = p2 ? '#fff4d6' : '#d8e8ff';
    ctx.lineWidth = p2 ? 2.4 : 1.5;
    ctx.beginPath();
    ctx.moveTo(-22, -32 + bob);
    ctx.lineTo(-6, -10 + bob);
    ctx.lineTo(14, 14 + bob);
    ctx.moveTo(22, -30 + bob);
    ctx.lineTo(6, -16 + bob);
    ctx.lineTo(-16, 18 + bob);
    ctx.stroke();
  }

  // Towering flared gothic silver pauldrons
  for (const side of [-1, 1]) {
    ctx.fillStyle = flash ? '#fff' : '#cfd8e8';
    ctx.strokeStyle = '#eef4ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(side * 24, -46 + bob);
    ctx.quadraticCurveTo(side * 56, -54 + bob, side * 52, -16 + bob);
    ctx.lineTo(side * 24, -18 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Cathedral Crown-Helm with sacred silver halo behind it
  drawSeedOfLife(ctx, 0, -68 + bob, 18, p2 ? '#ffe2ab' : '#dce8ff', 1.3, time * (p2 ? 0.8 : 0.25), 0.72);
  ctx.fillStyle = flash ? '#fff' : '#dfe7f5';
  ctx.strokeStyle = '#f8fbff';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-18, -44 + bob);
  ctx.lineTo(-19, -76 + bob);
  ctx.lineTo(-7, -96 + bob);
  ctx.lineTo(0, -106 + bob);
  ctx.lineTo(7, -96 + bob);
  ctx.lineTo(19, -76 + bob);
  ctx.lineTo(18, -44 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing vertical visor eye slit + fracture crack
  drawGlow(ctx, p2 ? 'amber' : 'silver', 6, -68 + bob, p2 ? 28 : 20, 0.9);
  ctx.fillStyle = p2 ? '#fff4d4' : '#e6f2ff';
  ctx.fillRect(3, -80 + bob, 5, 22);
  ctx.fillRect(-1, -71 + bob, 13, 4);

  // Colossal Bell-Hammer with Seed of Life emblem!
  const targetHammer = boss.hammerAngle ?? (windup ? -1.4 : -0.4);
  ctx.save();
  ctx.translate(18, -14 + bob);
  ctx.rotate(targetHammer);

  // Long engraved silver haft
  ctx.fillStyle = '#4e5669';
  ctx.strokeStyle = '#dce4f2';
  ctx.lineWidth = 1.8;
  ctx.fillRect(-6, -124, 12, 166);
  ctx.strokeRect(-6, -124, 12, 166);

  // Massive Cathedral Bell Hammerhead
  ctx.translate(0, -118);
  const hGrad = ctx.createLinearGradient(-34, -22, 34, 22);
  hGrad.addColorStop(0, flash ? '#fff' : '#535e78');
  hGrad.addColorStop(0.35, flash ? '#fff' : '#f2f6ff');
  hGrad.addColorStop(0.7, flash ? '#fff' : '#8d9cb8');
  hGrad.addColorStop(1, flash ? '#fff' : '#2d3447');
  ctx.fillStyle = hGrad;
  ctx.beginPath();
  ctx.moveTo(-22, -26);
  ctx.quadraticCurveTo(0, -34, 22, -26);
  ctx.lineTo(38, 18);
  ctx.quadraticCurveTo(0, 32, -38, 18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = p2 ? '#ffdfa8' : '#ffffff';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Seed of Life relief stamped right onto the Bell Hammerhead!
  drawSeedOfLife(ctx, 0, -2, 13.5, p2 ? '#fff4d4' : '#ffffff', 1.5, 0, 0.96);

  ctx.restore(); // end hammer
  ctx.restore(); // end boss

  if (stunned) {
    drawSeedOfLife(ctx, cx, boss.y - 26, 20, '#d8ecff', 1.8, time * 3.0, 0.95);
  }
}

/**
 * Draws the 2D silhouette of El Vigía de la Cúpula (madman bell-keeper NPC).
 */
export function drawTowerMadmanNpc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  time: number,
  drawGlow: DrawGlowFn
): void {
  const pulse = 0.65 + Math.sin(time * 5.2) * 0.35;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);

  drawGlow(ctx, 'silver', 0, -64, 58, 0.38 + pulse * 0.28);

  // Shrouded kneeling silver-white cloak trembling subtly
  const shiver = Math.sin(time * 18) * 0.9;
  ctx.translate(shiver, 0);
  const g = ctx.createLinearGradient(-22, -88, 22, 0);
  g.addColorStop(0, '#eef3fb');
  g.addColorStop(0.55, '#6a748c');
  g.addColorStop(1, '#1d2230');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.quadraticCurveTo(-28, -58, -4, -92);
  ctx.quadraticCurveTo(18, -80, 22, -32);
  ctx.lineTo(24, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#edf2fc';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Hood tilted upward toward the Distant Star
  ctx.beginPath();
  ctx.arc(4, -92, 16, 0, Math.PI * 2);
  ctx.fillStyle = '#dfe6f5';
  ctx.fill();
  ctx.stroke();

  // Eerily blazing pale face illuminated from inside!
  drawGlow(ctx, 'silver', 11, -93, 30, 0.6 + pulse * 0.35);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(10, -93, 7, 10, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Tiny Seed of Life halo faintly orbiting behind his trembling head
  drawSeedOfLife(ctx, -2, -94, 14, '#e8f2ff', 1.1, time * 0.85, 0.55 + pulse * 0.3);

  ctx.restore();
}
