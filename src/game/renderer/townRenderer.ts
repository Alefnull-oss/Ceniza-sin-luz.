import type { CompanionAction, CompanionState, HouseDeco, NpcAnimState, NpcDef, StarmakerChoice } from '../types';
import { drawAct2House, drawAct2Npc } from './act2Renderer';
import { drawLunarEastHouse, drawMoonChildNpc } from './lunarEastRenderer';
import { drawJapaneseHouse, drawJapaneseNpc } from './bambooRenderer';
import { drawTowerMadmanNpc } from './towerRenderer';
import { drawSoakingExplorer, drawSwimmingExplorer } from './swimRenderer';
import type { DrawGlowFn } from './types';

/**
 * Draws the interior & structural shell of a ruined insect-city dwelling,
 * tower spire, or carved carapace archway.
 */
export function drawRuinedHouse(
  ctx: CanvasRenderingContext2D,
  house: HouseDeco,
  time: number,
  drawGlow: DrawGlowFn
): void {
  const { x, y, w, h, variant, hasWarmLight } = house;
  const topY = y - h;

  ctx.save();

  if (
    drawAct2House(ctx, house, time, drawGlow) ||
    drawLunarEastHouse(ctx, house, time, drawGlow) ||
    drawJapaneseHouse(ctx, house, time, drawGlow)
  ) {
    ctx.restore();
    return;
  }

  if (variant === 'cathedral') {
    // Monumental 2.5D Grand Cathedral Nave matching the intro centerpiece!
    const cx = x + w * 0.5;
    const sideDepth = 36;

    // 2.5D receding shaded side buttress wall
    ctx.fillStyle = '#0d101b';
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w + sideDepth, y - 16);
    ctx.lineTo(x + w + sideDepth, topY + 72);
    ctx.lineTo(x + w, topY + 90);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(182, 198, 224, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Sweeping outer flying buttresses flanking the grand nave
    for (const side of [-1, 1]) {
      const bxOuter = cx + side * (w * 0.5 + 48);
      const bxInner = cx + side * (w * 0.5 - 12);
      ctx.strokeStyle = '#141827';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(bxOuter, y);
      ctx.quadraticCurveTo(bxOuter - side * 8, topY + h * 0.38, bxInner, topY + h * 0.24);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(188, 204, 232, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Buttress pier column
      ctx.fillStyle = '#171c2d';
      ctx.fillRect(bxOuter - 12, topY + h * 0.34, 24, h * 0.66);
      // Pinnacle spire cap
      ctx.fillStyle = '#20263a';
      ctx.beginPath();
      ctx.moveTo(bxOuter - 16, topY + h * 0.34);
      ctx.lineTo(bxOuter, topY + h * 0.12);
      ctx.lineTo(bxOuter + 16, topY + h * 0.34);
      ctx.closePath();
      ctx.fill();
    }

    // Deep recessed interior nave cavity
    const naveGrad = ctx.createLinearGradient(x, topY, x, y);
    naveGrad.addColorStop(0, '#0a0c15');
    naveGrad.addColorStop(0.55, '#171926');
    naveGrad.addColorStop(1, '#10121c');
    ctx.fillStyle = naveGrad;
    ctx.beginPath();
    ctx.moveTo(x + 28, y);
    ctx.lineTo(x + 28, topY + 128);
    ctx.quadraticCurveTo(cx, topY + 2, x + w - 28, topY + 128);
    ctx.lineTo(x + w - 28, y);
    ctx.closePath();
    ctx.fill();

    // Ribbed gothic stone vaulting & fluted inner pilasters
    ctx.strokeStyle = 'rgba(176, 192, 222, 0.15)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 5; i++) {
      const px = x + (w * i) / 6;
      ctx.beginPath();
      ctx.moveTo(px, y);
      ctx.lineTo(px, topY + 115 + Math.abs(i - 3) * 18);
      ctx.stroke();
    }

    // Grand glowing amber ROSE WINDOW high in the nave wall
    const roseY = topY + 178;
    const roseR = 64;
    const pulse = 0.88 + Math.sin(time * 1.45) * 0.1;
    drawGlow(ctx, 'amber', cx, roseY, 210 * pulse, 0.56);

    // Volumetric golden light shafts pouring diagonally down onto the empty stone floor!
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const shaftGrad = ctx.createLinearGradient(cx, roseY, cx + 95, y);
    shaftGrad.addColorStop(0, `rgba(255, 214, 136, ${0.22 * pulse})`);
    shaftGrad.addColorStop(0.65, `rgba(232, 162, 82, ${0.07 * pulse})`);
    shaftGrad.addColorStop(1, 'rgba(232, 162, 82, 0)');
    ctx.fillStyle = shaftGrad;
    ctx.beginPath();
    ctx.moveTo(cx - roseR * 0.85, roseY);
    ctx.lineTo(cx + roseR * 0.85, roseY);
    ctx.lineTo(cx + roseR * 2.8, y);
    ctx.lineTo(cx - roseR * 0.15, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#f8c876';
    ctx.beginPath();
    ctx.arc(cx, roseY, roseR, 0, Math.PI * 2);
    ctx.fill();
    // Stained-glass tracery rings & spokes
    ctx.strokeStyle = '#1b161a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, roseY, roseR, 0, Math.PI * 2);
    ctx.arc(cx, roseY, roseR * 0.56, 0, Math.PI * 2);
    for (let s = 0; s < 12; s++) {
      const a = (s / 12) * Math.PI * 2;
      ctx.moveTo(cx, roseY);
      ctx.lineTo(cx + Math.cos(a) * roseR, roseY + Math.sin(a) * roseR);
    }
    ctx.stroke();
    // Brass cornice halo framing the rose window
    ctx.strokeStyle = 'rgba(216, 154, 86, 0.88)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, roseY, roseR + 3, 0, Math.PI * 2);
    ctx.stroke();

    // Brushed brass decorative cornice band spanning across the upper nave facade
    ctx.fillStyle = 'rgba(182, 140, 84, 0.45)';
    ctx.fillRect(x + 12, topY + 276, w - 24, 6);

    // Outer carved stone nave arch surround
    ctx.strokeStyle = 'rgba(196, 210, 234, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 12, topY + 114);
    ctx.quadraticCurveTo(cx, topY - 26, x + w - 12, topY + 114);
    ctx.lineTo(x + w, y);
    ctx.stroke();

    ctx.restore();
    return;
  }

  if (variant === 'viaduct') {
    // Tall 2.5D carved stone viaduct aqueduct supporting explorable upper bridge walkways
    const sideD = 18;
    const arches = Math.max(2, Math.round(w / 185));
    const spanW = w / arches;
    const archTop = topY + 34;

    ctx.fillStyle = '#0e111d';
    ctx.fillRect(x + sideD, topY + 6, w, h - 6);

    const stoneGrad = ctx.createLinearGradient(x, topY, x, y);
    stoneGrad.addColorStop(0, '#2a3148');
    stoneGrad.addColorStop(0.5, '#1b2031');
    stoneGrad.addColorStop(1, '#10131e');
    ctx.fillStyle = stoneGrad;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, topY);
    ctx.lineTo(x + w, topY);
    ctx.lineTo(x + w, y);
    for (let i = arches - 1; i >= 0; i--) {
      const ax0 = x + i * spanW + 24;
      const ax1 = x + (i + 1) * spanW - 24;
      const mid = (ax0 + ax1) * 0.5;
      ctx.lineTo(ax1, y);
      ctx.lineTo(ax1, archTop + 72);
      ctx.quadraticCurveTo(ax1, archTop, mid, archTop - 16);
      ctx.quadraticCurveTo(ax0, archTop, ax0, archTop + 72);
      ctx.lineTo(ax0, y);
    }
    ctx.closePath();
    ctx.fill();

    // Moonlit rim & carved arch voussoir moldings
    ctx.strokeStyle = 'rgba(196, 210, 232, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Brass decorative frieze strip under bridge deck
    ctx.fillStyle = 'rgba(182, 140, 86, 0.42)';
    ctx.fillRect(x, topY + 18, w, 4);

    // Swaying cocoon lanterns inside alternating viaduct arches
    for (let i = 0; i < arches; i++) {
      const mid = x + (i + 0.5) * spanW;
      const sw = Math.sin(time * 1.15 + mid * 0.02) * 4;
      ctx.strokeStyle = 'rgba(220, 212, 198, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(mid, archTop - 12);
      ctx.lineTo(mid + sw, archTop + 44);
      ctx.stroke();
      drawGlow(ctx, 'amber', mid + sw, archTop + 52, 68, i % 2 === 0 ? 0.36 : 0.14);
      ctx.fillStyle = i % 2 === 0 ? '#f2bd72' : '#3a343b';
      ctx.beginPath();
      ctx.ellipse(mid + sw, archTop + 52, 6, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  if (variant === 'shellArch') {
    // Monumental ruined bug-carapace archway framing plazas & sacred spaces (2.5D bevel!)
    ctx.fillStyle = '#0c0e17';
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w + 22, y - 10);
    ctx.lineTo(x + w + 12, topY + 112);
    ctx.lineTo(x + w - 12, topY + 120);
    ctx.closePath();
    ctx.fill();

    const grad = ctx.createLinearGradient(x, topY, x, y);
    grad.addColorStop(0, '#282d42');
    grad.addColorStop(0.55, '#191c2b');
    grad.addColorStop(1, '#0d0f18');
    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(186, 198, 222, 0.3)';
    ctx.lineWidth = 1.6;

    // Outer carapace shell arch
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 12, topY + 120);
    ctx.quadraticCurveTo(x + w * 0.5, topY - 40, x + w - 12, topY + 120);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - 48, y);
    ctx.lineTo(x + w - 50, topY + 148);
    ctx.quadraticCurveTo(x + w * 0.5, topY + 42, x + 50, topY + 148);
    ctx.lineTo(x + 48, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ribbed shell segment ridges
    ctx.strokeStyle = 'rgba(186, 198, 222, 0.16)';
    ctx.lineWidth = 1.2;
    for (let i = 1; i <= 3; i++) {
      const off = i * 24;
      ctx.beginPath();
      ctx.moveTo(x + 28, topY + 115 + off);
      ctx.quadraticCurveTo(x + w * 0.5, topY - 12 + off * 0.9, x + w - 28, topY + 115 + off);
      ctx.stroke();
    }

    // Small glowing suspended cocoon lantern centered beneath the arch crown
    const cx = x + w * 0.5;
    const sw = Math.sin(time * 1.2 + x * 0.02) * 4;
    ctx.strokeStyle = 'rgba(220,218,210,0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, topY + 76);
    ctx.lineTo(cx + sw, topY + 132);
    ctx.stroke();
    drawGlow(ctx, house.id === 'house_east_spire' ? 'silver' : 'amber', cx + sw, topY + 142, 62, 0.34);
    ctx.fillStyle = house.id === 'house_east_spire' ? '#d8e4f0' : '#f0b86c';
    ctx.beginPath();
    ctx.ellipse(cx + sw, topY + 142, 6, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return;
  }

  if (variant === 'spire') {
    // Tall hollow curved insect-tower silhouette with 2.5D side plane & arched slits
    ctx.fillStyle = '#0a0c15';
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w + 20, y - 8);
    ctx.quadraticCurveTo(x + w + 14, topY + 102, x + w * 0.72, topY + 34);
    ctx.closePath();
    ctx.fill();

    const sg = ctx.createLinearGradient(x, topY, x + w, y);
    sg.addColorStop(0, '#23283d');
    sg.addColorStop(0.6, '#151826');
    sg.addColorStop(1, '#0b0c14');
    ctx.fillStyle = sg;
    ctx.strokeStyle = 'rgba(182, 194, 218, 0.26)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 6, topY + 100, x + w * 0.32, topY + 24);
    ctx.lineTo(x + w * 0.52, topY - 12);
    ctx.lineTo(x + w * 0.72, topY + 34);
    ctx.quadraticCurveTo(x + w - 4, topY + 110, x + w, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Small arched stone windows
    for (let i = 0; i < 3; i++) {
      const wy = topY + 95 + i * 74;
      ctx.fillStyle = i === 1 ? 'rgba(232,164,84,0.48)' : '#090a10';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.5, wy, 11, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      if (i === 1) drawGlow(ctx, 'amber', x + w * 0.5, wy, 36, 0.28);
    }

    ctx.restore();
    return;
  }

  // 2.5D receding shaded side wall on every dwelling for grounded spatial volume
  const sideW = 20;
  ctx.fillStyle = '#090b13';
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w + sideW, y - 9);
  ctx.lineTo(x + w + sideW, topY + 58);
  ctx.lineTo(x + w, topY + 64);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(182, 196, 224, 0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Warm interior candle / cocoon-lamp wash for habitable ruined bug homes
  if (hasWarmLight) {
    const flick = 0.92 + Math.sin(time * 5.2 + x * 0.02) * 0.08;
    drawGlow(ctx, 'amber', x + w * 0.5, y - h * 0.36, Math.max(w, h) * 0.68 * flick, 0.34);
  }

  // Deep curved recessed INTERIOR cavity so the NPC unmistakably stands INSIDE their home
  const intGrad = ctx.createLinearGradient(x, topY + 42, x, y);
  intGrad.addColorStop(0, '#07080e');
  intGrad.addColorStop(0.45, hasWarmLight ? '#23191b' : '#121420');
  intGrad.addColorStop(1, hasWarmLight ? '#181113' : '#0a0b12');
  ctx.fillStyle = intGrad;
  ctx.beginPath();
  ctx.moveTo(x + 14, y);
  ctx.lineTo(x + 14, topY + 74);
  ctx.quadraticCurveTo(x + w * 0.5, topY + 26, x + w - 14, topY + 74);
  ctx.lineTo(x + w - 14, y);
  ctx.closePath();
  ctx.fill();

  // Warm woven floor rug inside the house threshold
  ctx.fillStyle = hasWarmLight ? '#492429' : '#262433';
  ctx.fillRect(x + 34, y - 5, w - 68, 6);
  ctx.fillStyle = hasWarmLight ? 'rgba(224,158,86,0.34)' : 'rgba(168,199,216,0.18)';
  ctx.fillRect(x + 42, y - 4, w - 84, 2);

  // Subtle ribbed wooden & chitin wall ribs inside the room
  ctx.strokeStyle = 'rgba(130, 118, 108, 0.16)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(x + 18, y - h * 0.44);
  ctx.lineTo(x + w - 18, y - h * 0.44);
  ctx.stroke();

  if (variant === 'inn' || variant === 'tower') {
    ctx.strokeStyle = 'rgba(116, 108, 102, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.28, topY + 62);
    ctx.lineTo(x + w * 0.28, y);
    ctx.moveTo(x + w * 0.72, topY + 62);
    ctx.lineTo(x + w * 0.72, y);
    ctx.stroke();
  }

  // Cozy interior props: workbench/table, jars, sewing loom or stacked shelves
  ctx.fillStyle = '#1b161c';
  ctx.fillRect(x + 38, y - 34, 56, 6);
  ctx.fillRect(x + 44, y - 28, 5, 28);
  ctx.fillRect(x + 82, y - 28, 5, 28);
  // Cracked shelf/cupboard on right interior wall
  ctx.fillRect(x + w - 86, y - 82, 40, 82);
  ctx.strokeStyle = 'rgba(239, 231, 214, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + w - 84, y - 56);
  ctx.lineTo(x + w - 48, y - 56);
  ctx.moveTo(x + w - 84, y - 30);
  ctx.lineTo(x + w - 48, y - 30);
  ctx.stroke();

  // Warm flickering hanging cocoon lamp inside the ceiling arch
  if (hasWarmLight) {
    const lx = x + w * 0.5;
    const sw = Math.sin(time * 1.5 + x * 0.04) * 3;
    ctx.strokeStyle = 'rgba(220, 210, 194, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(lx, topY + 46);
    ctx.lineTo(lx + sw, topY + 92);
    ctx.stroke();
    drawGlow(ctx, 'amber', lx + sw, topY + 98, 54, 0.44);
    ctx.fillStyle = '#f2be72';
    ctx.beginPath();
    ctx.ellipse(lx + sw, topY + 98, 6.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Small table candle
    const cf = Math.sin(time * 9 + x) * 1.4;
    ctx.fillStyle = '#e09a52';
    ctx.beginPath();
    ctx.moveTo(x + 62, y - 35);
    ctx.quadraticCurveTo(x + 65 + cf, y - 47, x + 68, y - 35);
    ctx.closePath();
    ctx.fill();
    drawGlow(ctx, 'amber', x + 65, y - 42, 26, 0.36);
  }

  // Hanging crooked wooden door beside house_door (visual gag for "we left the door open!")
  if (house.id === 'house_door') {
    const doorX = house.doorX ?? x + w * 0.5;
    ctx.save();
    ctx.translate(doorX - 58, y - 92);
    ctx.rotate(0.18 + Math.sin(time * 0.9) * 0.015);
    ctx.fillStyle = '#2d201b';
    ctx.strokeStyle = 'rgba(216,154,86,0.34)';
    ctx.lineWidth = 1.1;
    ctx.fillRect(-20, 0, 19, 86);
    ctx.strokeRect(-20, 0, 19, 86);
    ctx.restore();
  }

  // Chimney with gentle drifting ash wisps
  if (house.smokeX !== undefined) {
    const sx = house.smokeX;
    ctx.fillStyle = '#1c1f2c';
    ctx.fillRect(sx - 12, topY - 40, 24, 66);
    ctx.strokeStyle = 'rgba(182, 192, 214, 0.28)';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(sx - 12, topY - 40, 24, 66);

    for (let i = 0; i < 4; i++) {
      const p = (time * 0.32 + i * 0.25 + sx * 0.01) % 1;
      const py = topY - 46 - p * 86;
      const px = sx + Math.sin(time * 1.1 + i * 1.9 + sx * 0.02) * (6 + p * 18) + p * 14;
      const r = 7 + p * 16;
      ctx.fillStyle = `rgba(176, 184, 204, ${(1 - p) * 0.12})`;
      ctx.beginPath();
      ctx.ellipse(px, py, r * 1.3, r * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Curved organic bug-shell roof (carapace dome / broken slate tiles)
  const peakX = variant === 'tower' ? x + w * 0.45 : x + w * 0.5;
  const peakY = variant === 'tower' ? topY - 46 : variant === 'inn' ? topY - 22 : topY - 8;
  const roofGrad = ctx.createLinearGradient(x, peakY, x, topY + 62);
  roofGrad.addColorStop(0, '#2a2e40');
  roofGrad.addColorStop(0.5, '#191c28');
  roofGrad.addColorStop(1, '#0e1018');
  ctx.fillStyle = roofGrad;
  ctx.beginPath();
  ctx.moveTo(x - 18, topY + 56);
  ctx.quadraticCurveTo(x + w * 0.22, topY + 4, peakX, peakY);
  if (variant === 'shack') {
    // Open collapsed gap showing the false stars ("skylight" joke!)
    ctx.lineTo(x + w * 0.62, topY + 14);
    ctx.lineTo(x + w * 0.74, topY + 46);
    ctx.lineTo(x + w + 10, topY + 68);
    ctx.lineTo(x + w + 10, topY + 82);
  } else {
    ctx.quadraticCurveTo(x + w * 0.78, topY + 6, x + w + 18, topY + 56);
    ctx.lineTo(x + w + 8, topY + 66);
  }
  ctx.quadraticCurveTo(x + w * 0.5, topY + 34, x - 8, topY + 66);
  ctx.closePath();
  ctx.fill();

  // Shell segment line along curved roof
  ctx.strokeStyle = 'rgba(204, 214, 232, 0.34)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - 18, topY + 56);
  ctx.quadraticCurveTo(x + w * 0.22, topY + 4, peakX, peakY);
  if (variant !== 'shack') {
    ctx.quadraticCurveTo(x + w * 0.78, topY + 6, x + w + 18, topY + 56);
  }
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws outer foreground wall pilasters & broken archway trim OVER indoor NPCs
 * so they visually read as genuinely sitting INSIDE their ruined insect houses.
 */
export function drawRuinedHouseForeground(
  ctx: CanvasRenderingContext2D,
  house: HouseDeco
): void {
  if (
    house.variant === 'spire' ||
    house.variant === 'shellArch' ||
    house.variant === 'cathedral' ||
    house.variant === 'viaduct' ||
    house.variant === 'antCircular' ||
    house.variant === 'mesoPyramid' ||
    house.variant === 'aqueductArch'
  ) {
    return;
  }

  const { x, y, w, h, variant } = house;
  const topY = y - h;

  ctx.save();
  ctx.fillStyle = '#141621';
  ctx.strokeStyle = 'rgba(182, 196, 220, 0.24)';
  ctx.lineWidth = 1.4;

  // Thick left carapace frame wall (partially overlapping room interior edge)
  ctx.fillRect(x, topY + 52, 26, h - 52);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, topY + 52);
  ctx.moveTo(x + 26, y);
  ctx.lineTo(x + 26, topY + 58);
  ctx.stroke();

  // Right frame wall (lower/crumbled on shack)
  const rightTop = variant === 'shack' ? topY + 78 : topY + 52;
  ctx.fillRect(x + w - 26, rightTop, 26, y - rightTop);
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w, rightTop);
  ctx.moveTo(x + w - 26, y);
  ctx.lineTo(x + w - 26, rightTop + 6);
  ctx.stroke();

  // Subtle curved dark doorway arch eaves at the upper front rim framing the indoor inhabitant
  ctx.fillStyle = 'rgba(10, 11, 18, 0.62)';
  ctx.beginPath();
  ctx.moveTo(x + 24, topY + 52);
  ctx.quadraticCurveTo(x + w * 0.5, topY + 34, x + w - 24, rightTop);
  ctx.lineTo(x + w - 24, rightTop + 34);
  ctx.quadraticCurveTo(x + w * 0.5, topY + 62, x + 24, topY + 84);
  ctx.closePath();
  ctx.fill();

  // Delicate doorway threshold molding on left & right of open cutaway entrance
  const doorX = house.doorX ?? x + w * 0.5;
  ctx.strokeStyle = 'rgba(218, 206, 188, 0.22)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(doorX - 52, y);
  ctx.lineTo(doorX - 52, y - 96);
  ctx.quadraticCurveTo(doorX, y - 126, doorX + 52, y - 96);
  ctx.lineTo(doorX + 52, y);
  ctx.stroke();

  ctx.restore();
}

export type TownPropKind =
  | 'lanternPost'
  | 'signpost'
  | 'marketStall'
  | 'bench'
  | 'fountain'
  | 'emptyTable'
  | 'hangingCage'
  | 'noticeBoard'
  | 'broomWall';

export function drawTownProp(
  ctx: CanvasRenderingContext2D,
  kind: TownPropKind,
  time: number,
  x: number,
  drawGlow: DrawGlowFn
): void {
  if (kind === 'lanternPost') {
    ctx.strokeStyle = '#3c4257';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -124);
    ctx.quadraticCurveTo(0, -144, 24, -144);
    ctx.stroke();

    ctx.fillStyle = '#252936';
    ctx.fillRect(-10, -8, 20, 8);

    const sway = Math.sin(time * 1.3 + x * 0.02) * 3;
    ctx.strokeStyle = '#757c94';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(24, -144);
    ctx.lineTo(24 + sway, -124);
    ctx.stroke();

    drawGlow(ctx, 'amber', 24 + sway, -114, 72, 0.48);
    ctx.fillStyle = '#232632';
    ctx.fillRect(17 + sway, -124, 14, 19);
    ctx.fillStyle = '#f2be72';
    ctx.fillRect(20 + sway, -120, 8, 11);
  } else if (kind === 'marketStall') {
    // Deserted wooden market stall with tattered crimson awning & empty counter
    // 2.5D side posts
    ctx.fillStyle = '#231b1a';
    ctx.fillRect(-56, -86, 7, 86);
    ctx.fillRect(49, -86, 7, 86);
    ctx.fillStyle = '#181213';
    ctx.fillRect(-42, -96, 5, 96);
    ctx.fillRect(37, -96, 5, 96);

    // Counter table + dusty cloth runner (empty shelves — where vendors used to stand!)
    ctx.fillStyle = '#2f231e';
    ctx.fillRect(-62, -32, 124, 9);
    ctx.fillStyle = '#1d1615';
    ctx.fillRect(-52, -23, 104, 23);
    ctx.fillStyle = '#5d1c24';
    ctx.fillRect(-48, -28, 32, 18); // hanging empty cloth edge

    // Forgotten overturned clay jar & wooden crate beside stall
    ctx.fillStyle = '#332824';
    ctx.fillRect(18, -42, 18, 10);
    ctx.save();
    ctx.translate(-34, -36);
    ctx.rotate(-0.65);
    ctx.fillStyle = '#473a36';
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Tattered wind-swaying striped crimson awning canopy
    const sway = Math.sin(time * 1.45 + x * 0.03) * 2.5;
    ctx.fillStyle = '#6c1f29';
    ctx.beginPath();
    ctx.moveTo(-66, -78);
    ctx.lineTo(-48, -104);
    ctx.lineTo(48, -104);
    ctx.lineTo(66, -78);
    ctx.closePath();
    ctx.fill();
    // Faded ash stripes
    ctx.fillStyle = 'rgba(220, 206, 188, 0.24)';
    for (let sx = -42; sx <= 28; sx += 24) {
      ctx.beginPath();
      ctx.moveTo(sx - 6, -78);
      ctx.lineTo(sx - 2, -104);
      ctx.lineTo(sx + 8, -104);
      ctx.lineTo(sx + 6, -78);
      ctx.closePath();
      ctx.fill();
    }
    // Scalloped tattered valance fluttering in ash wind
    ctx.fillStyle = '#49121a';
    ctx.beginPath();
    ctx.moveTo(-66, -78);
    for (let i = 0; i <= 6; i++) {
      const px = -66 + i * 22;
      ctx.lineTo(px + sway * 0.3, i % 2 === 0 ? -68 : -75);
    }
    ctx.lineTo(66, -78);
    ctx.closePath();
    ctx.fill();

    // Extinguished hanging lantern swaying quietly from stall corner
    ctx.strokeStyle = '#696f82';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(54, -80);
    ctx.lineTo(54 + sway, -62);
    ctx.stroke();
    ctx.fillStyle = '#1e212d';
    ctx.fillRect(49 + sway, -62, 10, 13);
  } else if (kind === 'bench') {
    // Empty wrought-iron & carved stone street bench / cathedral pew
    ctx.fillStyle = '#1f2435';
    ctx.fillRect(-38, -28, 76, 6);
    ctx.fillRect(-40, -18, 80, 5);
    ctx.fillStyle = '#141722';
    ctx.fillRect(-36, -13, 6, 13);
    ctx.fillRect(30, -13, 6, 13);
    // Backrest iron scroll silhouette
    ctx.strokeStyle = 'rgba(186, 198, 224, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-38, -32, 76, 16);
    ctx.fillStyle = 'rgba(210, 214, 224, 0.14)';
    ctx.fillRect(-38, -19, 76, 1.5); // subtle ash dust settled on empty seat
  } else if (kind === 'fountain') {
    // Dry cracked stone plaza basin with carved carapace spout & drifting ash
    ctx.fillStyle = '#20263a';
    ctx.fillRect(-62, -16, 124, 16);
    ctx.fillStyle = '#131622';
    ctx.fillRect(-52, -26, 104, 12);
    ctx.fillStyle = '#2a314a';
    ctx.beginPath();
    ctx.ellipse(0, -26, 56, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Central carved spire pedestal
    ctx.fillStyle = '#252b40';
    ctx.fillRect(-10, -78, 20, 54);
    ctx.beginPath();
    ctx.ellipse(0, -78, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#191d2b';
    ctx.beginPath();
    ctx.moveTo(-7, -80);
    ctx.lineTo(0, -102);
    ctx.lineTo(7, -80);
    ctx.closePath();
    ctx.fill();
    // Cracked rim & moonlit dust highlight
    ctx.strokeStyle = 'rgba(196, 210, 232, 0.3)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, -26, 56, 8, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    // Soft dry ash wisps rising from the empty basin
    const wisp = Math.sin(time * 1.1 + x * 0.01) * 8;
    ctx.fillStyle = 'rgba(196, 202, 214, 0.09)';
    ctx.beginPath();
    ctx.ellipse(wisp, -34, 28, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'emptyTable') {
    // Outdoor wooden table with TWO EMPTY STOOLS & a lonely burning stub candle
    ctx.fillStyle = '#221a18';
    // Left & right empty stools
    ctx.fillRect(-44, -18, 16, 4);
    ctx.fillRect(-41, -14, 3, 14);
    ctx.fillRect(-33, -14, 3, 14);
    ctx.fillRect(28, -18, 16, 4);
    ctx.fillRect(31, -14, 3, 14);
    ctx.fillRect(39, -14, 3, 14);
    // Table top
    ctx.fillStyle = '#332520';
    ctx.fillRect(-24, -30, 48, 5);
    ctx.fillRect(-19, -25, 4, 25);
    ctx.fillRect(15, -25, 4, 25);
    // Forgotten clay cup
    ctx.fillStyle = '#5c4e4a';
    ctx.fillRect(-14, -37, 6, 7);
    // Lonely stub candle still burning for nobody!
    ctx.fillStyle = '#d8cfc2';
    ctx.fillRect(8, -38, 4, 8);
    const fl = Math.sin(time * 8 + x) * 1.2;
    ctx.fillStyle = '#f8c26e';
    ctx.beginPath();
    ctx.moveTo(8, -38);
    ctx.quadraticCurveTo(10 + fl, -48, 12, -38);
    ctx.closePath();
    ctx.fill();
    drawGlow(ctx, 'amber', 10, -43, 34, 0.34);
  } else if (kind === 'hangingCage') {
    // Silent empty wrought-iron hanging lantern cage swaying slowly above empty lane
    const sw = Math.sin(time * 0.85 + x * 0.02) * 5;
    ctx.strokeStyle = 'rgba(182, 188, 206, 0.32)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -190);
    ctx.lineTo(sw, -44);
    ctx.stroke();

    ctx.save();
    ctx.translate(sw, -24);
    ctx.strokeStyle = '#383e54';
    ctx.lineWidth = 2;
    ctx.strokeRect(-14, -20, 28, 36);
    for (let bx = -7; bx <= 7; bx += 7) {
      ctx.beginPath();
      ctx.moveTo(bx, -20);
      ctx.lineTo(bx, 16);
      ctx.stroke();
    }
    ctx.fillStyle = '#181c29';
    ctx.beginPath();
    ctx.moveTo(-18, -20);
    ctx.lineTo(0, -32);
    ctx.lineTo(18, -20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (kind === 'noticeBoard') {
    // Abandoned wooden plaza notice board with fluttering tattered notices
    ctx.fillStyle = '#251e1c';
    ctx.fillRect(-30, -90, 6, 90);
    ctx.fillRect(24, -90, 6, 90);
    ctx.fillStyle = '#322823';
    ctx.fillRect(-32, -84, 64, 44);
    ctx.strokeStyle = '#120f12';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-32, -84, 64, 44);

    // Pitched slate rain cap
    ctx.fillStyle = '#1c202e';
    ctx.beginPath();
    ctx.moveTo(-38, -84);
    ctx.lineTo(0, -96);
    ctx.lineTo(38, -84);
    ctx.closePath();
    ctx.fill();

    // Fluttering pale faded parchment sheets
    const fl = Math.sin(time * 2.2 + x * 0.04) * 2.2;
    const notes = [
      { nx: -22, ny: -74, nw: 14, nh: 18 },
      { nx: -4, ny: -70, nw: 16, nh: 21 },
      { nx: 15, ny: -76, nw: 11, nh: 14 },
    ];
    for (const n of notes) {
      ctx.fillStyle = '#c8beae';
      ctx.beginPath();
      ctx.moveTo(n.nx, n.ny);
      ctx.lineTo(n.nx + n.nw, n.ny);
      ctx.lineTo(n.nx + n.nw + fl, n.ny + n.nh);
      ctx.lineTo(n.nx + fl * 0.7, n.ny + n.nh);
      ctx.closePath();
      ctx.fill();
    }
  } else if (kind === 'broomWall') {
    // Forgotten broom left leaning quietly by an empty house doorway
    ctx.save();
    ctx.rotate(-0.22);
    ctx.strokeStyle = '#4e3c30';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(0, -68);
    ctx.stroke();
    ctx.fillStyle = '#6c5a44';
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(-4, -14);
    ctx.lineTo(4, -14);
    ctx.lineTo(9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = '#2b221e';
    ctx.strokeStyle = '#0a0b10';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-4, -84, 8, 84);
    ctx.strokeRect(-4, -84, 8, 84);

    ctx.save();
    ctx.translate(0, -68);
    ctx.rotate(0.06);
    ctx.fillStyle = '#3a2d26';
    ctx.beginPath();
    ctx.moveTo(-18, -10);
    ctx.lineTo(36, -10);
    ctx.lineTo(48, 0);
    ctx.lineTo(36, 10);
    ctx.lineTo(-18, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(239,231,214,0.52)';
    ctx.fillRect(-8, -3, 30, 2);
    ctx.fillRect(-4, 2, 22, 2);
    ctx.restore();
  }
}

export interface NpcLookTarget {
  x: number;
  y: number;
  active: boolean;
}

/**
 * Draws every town NPC as a distinct hand-inked insectoid citizen with live
 * idle fidgets, surprised reactions, expressive talking gestures, and eye contact.
 */
export function drawNpc(
  ctx: CanvasRenderingContext2D,
  npc: NpcDef,
  time: number,
  starmakerChoice: StarmakerChoice,
  drawGlow: DrawGlowFn,
  anim?: NpcAnimState,
  playerLook?: NpcLookTarget,
  domeWatcherKilled = false
): void {
  if (drawJapaneseNpc(ctx, npc, time, drawGlow)) {
    return;
  }
  const isDeadMadman = npc.visual === 'towerMadman' && domeWatcherKilled;
  const isHostile = starmakerChoice === 'yes';
  const kind = isDeadMadman ? 'silent' : (anim?.kind ?? (isHostile ? (npc.special ? 'silent' : 'hostile') : 'idle'));
  const animTimer = anim?.timer ?? 0;

  const dx = playerLook ? playerLook.x - npc.x : npc.facing * 80;
  const dy = playerLook ? playerLook.y - (npc.y - 60) : 0;
  const distToPlayer = Math.hypot(dx, dy);
  const lookAtPlayer =
    !isDeadMadman &&
    Boolean(playerLook?.active) &&
    kind !== 'silent' &&
    (kind === 'talking' || kind === 'surprised' || distToPlayer < 195);

  const effectiveFacing: 1 | -1 = lookAtPlayer
    ? dx >= 0
      ? 1
      : -1
    : npc.facing;

  const lookPitch = lookAtPlayer
    ? Math.max(-0.22, Math.min(0.22, dy / 170))
    : 0;
  const eyeGazeX = lookAtPlayer ? Math.min(1, Math.max(0.25, Math.abs(dx) / 95)) : 0.45;
  const eyeGazeY = lookAtPlayer ? Math.max(-1, Math.min(1, dy / 80)) : 0;

  // Dynamic squash-and-stretch + restless idle fidget + lively talking gestures
  let hopY = 0;
  let squashX = 1;
  let squashY = 1;
  let tilt = 0;
  let antennaePerp = 0;
  let jitterX = 0;
  let fidgetX = 0;

  if (kind === 'surprised') {
    const p = Math.min(1, Math.max(0, animTimer / 0.55));
    hopY = -Math.sin(p * Math.PI) * 15;
    squashX = 1 - Math.sin(p * Math.PI) * 0.11;
    squashY = 1 + Math.sin(p * Math.PI) * 0.15;
    antennaePerp = 1.1;
  } else if (kind === 'talking') {
    // Expressive, restless speech energy: lively bobs, weight shift, nodding & gesturing
    hopY = -Math.abs(Math.sin(time * 9.8 + npc.x * 0.05)) * 4.2;
    tilt = Math.sin(time * 7.6 + npc.x) * 0.055;
    fidgetX = Math.sin(time * 4.3 + npc.x * 0.03) * 2.4;
    squashX = 1 + Math.sin(time * 9.8 + npc.x) * 0.028;
    squashY = 1 - Math.sin(time * 9.8 + npc.x) * 0.028;
    antennaePerp = 0.45 + Math.sin(time * 14) * 0.3;
  } else if (kind === 'hostile') {
    tilt = -0.09;
    jitterX = animTimer > 0 ? Math.sin(time * 48) * 1.8 : 0;
  } else if (kind === 'silent') {
    tilt = 0.2;
  } else {
    // Restless idle life: curious micro-hops, weight shifts, antenna twitches
    const restlessPulse = Math.pow(Math.max(0, Math.sin(time * 1.65 + npc.x * 0.07)), 8);
    hopY = -restlessPulse * (npc.visual === 'villagerChild' ? 6.5 : 2.6);
    fidgetX = Math.sin(time * 1.35 + npc.x * 0.04) * (npc.visual === 'villagerChild' ? 2.6 : 1.3);
    tilt = Math.sin(time * 1.9 + npc.x * 0.05) * 0.028;
    antennaePerp = restlessPulse * 0.45;
  }

  if (isDeadMadman) {
    hopY = 0;
    squashX = 1;
    squashY = 1;
    tilt = 0;
    antennaePerp = 0;
    jitterX = 0;
    fidgetX = 0;
  }

  const breath = isDeadMadman ? 0 : Math.sin(time * 2.1 + npc.x * 0.02) * 1.7;

  ctx.save();
  ctx.translate(npc.x + jitterX + fidgetX, npc.y);

  // Subtle floor contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.beginPath();
  ctx.ellipse(0, 1, (isDeadMadman ? 38 : npc.special ? 28 : 20) * (1 - Math.abs(hopY) * 0.015), 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(0, hopY);
  ctx.scale(squashX, squashY);

  if (npc.visual === 'lastPilgrim') {
    drawLastPilgrim(
      ctx,
      time,
      breath,
      effectiveFacing,
      isHostile,
      kind,
      tilt,
      lookPitch,
      antennaePerp,
      drawGlow
    );
  } else if (npc.visual === 'firstPilgrim') {
    drawFirstPilgrim(
      ctx,
      time,
      breath,
      effectiveFacing,
      kind,
      tilt,
      lookPitch,
      antennaePerp,
      drawGlow
    );
  } else if (npc.visual === 'towerMadman') {
    drawTowerMadmanNpc(ctx, 0, 0, effectiveFacing, time, drawGlow, isDeadMadman);
  } else if (npc.visual === 'moonChild') {
    drawMoonChildNpc(ctx, npc, time, 0, true);
  } else if (
    drawAct2Npc(
      ctx,
      npc,
      time,
      breath,
      effectiveFacing,
      isHostile,
      kind,
      tilt,
      lookPitch,
      eyeGazeX,
      eyeGazeY,
      lookAtPlayer,
      antennaePerp,
      drawGlow
    )
  ) {
    // rendered by act2Renderer
  } else {
    drawBugVillager(
      ctx,
      npc,
      time,
      breath,
      effectiveFacing,
      isHostile,
      kind,
      tilt,
      lookPitch,
      eyeGazeX,
      eyeGazeY,
      lookAtPlayer,
      antennaePerp,
      drawGlow
    );
  }

  ctx.restore();

  // Animated hand-inked surprise burst ("!") or restless double speech arcs
  if (kind === 'surprised' && !isDeadMadman) {
    const sy = npc.special ? -122 : -92;
    ctx.save();
    ctx.translate(0, sy + hopY * 0.6);
    ctx.strokeStyle = '#f2be72';
    ctx.fillStyle = '#efe7d6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, -2);
    ctx.moveTo(-12, -10);
    ctx.lineTo(-18, -16);
    ctx.moveTo(12, -10);
    ctx.lineTo(18, -16);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 3, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (kind === 'talking') {
    const wy = npc.special ? -84 : -64;
    const wx = effectiveFacing * (npc.special ? 23 : 19);
    ctx.save();
    ctx.translate(wx, wy + hopY * 0.5);
    ctx.scale(effectiveFacing, 1);
    for (let i = 0; i < 2; i++) {
      const wave = (time * 3.4 + i * 0.45) % 1;
      ctx.strokeStyle = `rgba(242, 224, 192, ${(1 - wave) * 0.68})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 5 + wave * 13, -0.65, 0.65);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

interface SpiderRenderOpts {
  action?: CompanionAction;
  springStretch?: number;
  squashX?: number;
  squashY?: number;
  flash?: boolean;
  staminaRatio?: number;
  vx?: number;
  vy?: number;
}

function drawSpiderExplorerBody(
  ctx: CanvasRenderingContext2D,
  time: number,
  breath: number,
  facing: 1 | -1,
  legPhase: number,
  animKind: NpcAnimState['kind'] | 'combat',
  tilt: number,
  lookPitch: number,
  antennaePerp: number,
  attackProgress: number,
  drawGlow: DrawGlowFn,
  opts: SpiderRenderOpts = {}
): void {
  const action = opts.action ?? (animKind === 'talking' ? 'talk' : 'idle');
  const isTalking = animKind === 'talking' || action === 'talk';
  const isAttacking = attackProgress >= 0 && attackProgress < 1;
  const flash = Boolean(opts.flash);
  const stretch = opts.springStretch ?? 0;
  const isCoil = action === 'coil';
  const isSpring = action === 'springJump';
  const isTired = action === 'tired';
  const isKo = action === 'ko';
  const isHurt = action === 'hurt';
  const isWalking = action === 'walk';

  // Posture vertical offset & breathing modulation
  const pant = isTired ? Math.sin(time * 7.2) * 2.8 : 0;
  const bodyDropY = isKo
    ? 22
    : isCoil
      ? 11
      : isTired
        ? 8 + pant * 0.5
        : isHurt
          ? -3
          : isSpring
            ? -stretch * 6
            : 0;
  const effectiveBreath = isKo ? Math.sin(time * 3.2) * 0.7 : isTired ? pant : breath;

  // Warm lantern aura anchored near the body / polearm tip (dimmer when tired/KO)
  const glowAlpha = isKo ? 0.1 : isTired ? 0.18 : 0.34;
  drawGlow(ctx, 'amber', 0, -52 + bodyDropY, isKo ? 42 : 74, glowAlpha);

  ctx.save();
  ctx.scale(facing * (opts.squashX ?? 1), opts.squashY ?? 1);

  // Subtle spring speed lines when launching upward with stretched legs
  if (isSpring && stretch > 0.35 && (opts.vy ?? 0) < -80) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 206, 128, ${Math.min(0.65, stretch * 0.55)})`;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let s = -1; s <= 1; s++) {
      const lx = s * 16;
      ctx.beginPath();
      ctx.moveTo(lx, -8);
      ctx.lineTo(lx, 26 + stretch * 22);
      ctx.stroke();
    }
    ctx.restore();
  }

  const wind = Math.sin(time * 1.9) * 4.5 + (opts.vx ? Math.max(-8, Math.min(8, -opts.vx * 0.03 * facing)) : 0);
  const antTwitch = isKo
    ? 0.4
    : isTired
      ? -3.5 + Math.sin(time * 3.5) * 1.2
      : Math.sin(time * (isTalking ? 8.2 : 3.0)) * (isTalking ? 3.5 : 2.1) + antennaePerp * 5;

  // Sweeping flaming arc when attacking in combat
  if (isAttacking) {
    const swing = Math.sin(attackProgress * Math.PI);
    const arcAlpha = Math.max(0, 1 - Math.abs(attackProgress - 0.5) * 1.9);
    ctx.save();
    ctx.translate(10, -48 + bodyDropY);
    ctx.strokeStyle = `rgba(255, 168, 72, ${arcAlpha * 0.9})`;
    ctx.lineWidth = 14 * arcAlpha + 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 118, -0.82 + swing * 0.1, 0.56);
    ctx.stroke();

    ctx.strokeStyle = `rgba(232, 66, 52, ${arcAlpha * 0.78})`;
    ctx.lineWidth = 5.5 * arcAlpha + 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 126, -0.78, 0.52);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 240, 198, ${arcAlpha * 0.85})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 112, -0.72, 0.44);
    ctx.stroke();
    ctx.restore();
  }

  // Long spider-like abdomen peeking beneath the weathered pilgrim cloak
  ctx.save();
  const abdBob = Math.sin(time * 2.4 + legPhase * 0.5) * 1.6;
  ctx.translate(-22, -26 + effectiveBreath * 0.6 + abdBob + bodyDropY);
  ctx.rotate((isHurt ? -0.35 : isTired ? -0.04 : -0.18) + tilt * 0.5);
  const abdGrad = ctx.createRadialGradient(-4, -3, 2, 0, 0, 22);
  if (flash) {
    abdGrad.addColorStop(0, '#ffffff');
    abdGrad.addColorStop(1, '#ffffff');
  } else {
    abdGrad.addColorStop(0, '#4f3a36');
    abdGrad.addColorStop(0.65, '#251a1d');
    abdGrad.addColorStop(1, '#100c11');
  }
  ctx.fillStyle = abdGrad;
  ctx.strokeStyle = flash ? '#ffffff' : 'rgba(210, 152, 92, 0.34)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 13.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (!flash) {
    ctx.strokeStyle = 'rgba(230, 166, 86, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-4, -2, 8.5, 2.3, 4.3);
    ctx.moveTo(2, -7);
    ctx.quadraticCurveTo(9, -3, 6, 5);
    ctx.stroke();
  }
  ctx.restore();

  // 6 articulated spider chitin legs with spring-stretch, coil compression, hurt flinch, tired splay & curious idle tap
  const legDefs = [
    { hipX: -14, hipY: -22, footX: -36, kneeY: -40, phase: 0.0, back: true },
    { hipX: -6, hipY: -21, footX: -20, kneeY: -39, phase: 2.1, back: true },
    { hipX: 8, hipY: -21, footX: 22, kneeY: -37, phase: 4.2, back: true },
    { hipX: -12, hipY: -20, footX: -29, kneeY: -35, phase: 3.1, back: false },
    { hipX: -2, hipY: -19, footX: -10, kneeY: -34, phase: 5.2, back: false },
    { hipX: 11, hipY: -20, footX: 30, kneeY: -34, phase: 1.0, back: false },
  ];

  // Occasional curious front-leg tap during calm idle
  const idleTap =
    action === 'idle' && Math.sin(time * 1.4) > 0.86
      ? Math.abs(Math.sin(time * 14)) * 6
      : 0;

  for (let idx = 0; idx < legDefs.length; idx++) {
    const leg = legDefs[idx];
    const stride = Math.sin(legPhase + leg.phase);
    let lift = 0;
    let fx = leg.footX;
    let fy = 0;
    let kx = (leg.hipX + fx) * 0.52 + (leg.footX < 0 ? -4 : 4);
    let ky = leg.kneeY + effectiveBreath * 0.4 + bodyDropY * 0.55;

    if (isKo) {
      // Curled tightly inward when knocked down
      fx = leg.hipX + (leg.footX < 0 ? -9 : 9);
      fy = -2;
      kx = leg.hipX + (leg.footX < 0 ? -15 : 15);
      ky = -11;
    } else if (isSpring) {
      // Dramatic telescopic spring-stretched spider legs!
      const ext = Math.max(0.15, stretch);
      const trailX = (opts.vx ?? 0) * facing * -0.025;
      fx = leg.footX * (0.72 - ext * 0.25) + trailX;
      fy = 10 + ext * 34 + (idx % 2) * 5;
      kx = (leg.hipX + fx) * 0.5 + (leg.footX < 0 ? -6 : 6) * (1 - ext * 0.55);
      ky = (leg.hipY + bodyDropY + fy) * 0.5 - (1 - ext * 0.65) * 14;
    } else if (isCoil) {
      // Compressed Z-spring posture ready to launch upward
      fx = leg.footX * 1.24;
      fy = 0;
      kx = fx + (leg.footX < 0 ? -7 : 7);
      ky = -26 + bodyDropY * 0.4;
    } else if (isHurt) {
      fx = leg.footX * 0.92;
      fy = -10 - (idx % 2) * 5;
      kx = (leg.hipX + fx) * 0.5 + (leg.footX < 0 ? -8 : 8);
      ky = leg.kneeY - 8;
    } else if (isTired) {
      // Splayed low & wide while catching breath
      fx = leg.footX * 1.18;
      fy = 0;
      kx = (leg.hipX + fx) * 0.55 + (leg.footX < 0 ? -5 : 5);
      ky = -24 + pant * 0.5;
    } else {
      const activeWalk = isWalking || animKind === 'combat';
      lift = Math.max(0, stride) * (isWalking ? 11 : activeWalk ? 6 : 0);
      if (idx === 5) lift = Math.max(lift, idleTap);
      fx = leg.footX + stride * (isWalking ? 9 : activeWalk ? 3.5 : 1.0);
      fy = -lift;
      kx = (leg.hipX + fx) * 0.52 + (leg.footX < 0 ? -4 : 4);
      ky = leg.kneeY - lift * 0.6 + effectiveBreath * 0.4;
    }

    ctx.strokeStyle = flash ? '#ffffff' : leg.back ? '#120f16' : '#241b20';
    ctx.lineWidth = leg.back ? 2.6 : 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(leg.hipX, leg.hipY + effectiveBreath * 0.5 + bodyDropY);
    ctx.lineTo(kx, ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();

    if (!flash && (!leg.back || isSpring || isCoil)) {
      ctx.strokeStyle =
        isSpring || isCoil
          ? `rgba(245, 192, 108, ${isSpring ? 0.58 * Math.max(0.35, stretch) : 0.65})`
          : 'rgba(218, 174, 118, 0.28)';
      ctx.lineWidth = isSpring || isCoil ? 1.4 : 1.0;
      ctx.beginPath();
      ctx.moveTo(leg.hipX, leg.hipY + effectiveBreath * 0.5 + bodyDropY);
      ctx.lineTo(kx, ky);
      if (isSpring) ctx.lineTo(fx, fy);
      ctx.stroke();

      // Highlight coiled spring joint bead
      if (isSpring || isCoil) {
        ctx.fillStyle = '#ffd27a';
        ctx.beginPath();
        ctx.arc(kx, ky, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Long curved brass polearm lamp held forward (extends dramatically during sweep attack!)
  ctx.save();
  let poleAngle = isTalking ? Math.sin(time * 4.2) * 0.08 : Math.sin(time * 1.2) * 0.02;
  let poleLen = 104;
  let gripX = 12;
  let gripY = -44 + effectiveBreath * 0.5 + bodyDropY;
  if (isAttacking) {
    poleAngle = attackProgress < 0.25
      ? -1.15 - (attackProgress / 0.25) * 0.35
      : -1.5 + ((attackProgress - 0.25) / 0.55) * 2.45;
    poleAngle = Math.min(0.95, poleAngle);
    poleLen = 124;
    gripX = 14;
    gripY = -48 + bodyDropY;
  } else if (isKo) {
    poleAngle = 1.22;
    gripX = 8;
    gripY = -20;
  } else if (isTired) {
    poleAngle = 0.24 + pant * 0.02;
  } else if (isHurt) {
    poleAngle = -0.82;
  } else if (isSpring) {
    poleAngle = -0.58 + stretch * 0.18;
  } else if (isCoil) {
    poleAngle = -0.18;
  } else {
    poleAngle = -0.32 + poleAngle;
  }

  ctx.translate(gripX, gripY);
  ctx.rotate(poleAngle);

  // Shaft
  ctx.strokeStyle = flash ? '#ffffff' : '#6f5a44';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(0, -poleLen + 14);
  ctx.stroke();

  // Ornate brass crook & iron lamp cage at the tip
  const tipY = -poleLen + 14;
  ctx.strokeStyle = flash ? '#ffffff' : '#c89b5a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, tipY + 12);
  ctx.quadraticCurveTo(0, tipY - 12, 18, tipY - 6);
  ctx.stroke();

  const lampX = 18;
  const lampY = tipY + 6 + (isAttacking ? 0 : Math.sin(time * 2.2) * 2);
  const flameIntensity = isKo ? 0.25 : isTired ? 0.55 : isAttacking ? 1.25 : 1.0;
  drawGlow(
    ctx,
    'amber',
    lampX,
    lampY,
    (isAttacking ? 68 : 42) * flameIntensity,
    (isAttacking ? 0.72 : 0.48) * flameIntensity
  );
  if (!isKo) {
    drawGlow(ctx, 'crimson', lampX, lampY, isAttacking ? 38 : 20, isAttacking ? 0.45 : 0.2);
  }

  // Brass lamp cap & cage
  ctx.fillStyle = flash ? '#ffffff' : '#2d221c';
  ctx.strokeStyle = flash ? '#ffffff' : '#d4a664';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(lampX - 7, lampY - 8);
  ctx.lineTo(lampX + 7, lampY - 8);
  ctx.lineTo(lampX + 5, lampY + 9);
  ctx.lineTo(lampX - 5, lampY + 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner roaring flame core (flickers softly when tired/KO)
  const flicker = Math.sin(time * 18) * 1.4;
  ctx.fillStyle = isKo ? '#a84428' : '#ff6b35';
  ctx.beginPath();
  ctx.ellipse(lampX, lampY + 1, 4.2 * flameIntensity, (6.2 + flicker * 0.4) * flameIntensity, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!isKo) {
    ctx.fillStyle = '#fff0c4';
    ctx.beginPath();
    ctx.ellipse(lampX, lampY + 2, 2.2 * flameIntensity, (3.6 + flicker * 0.25) * flameIntensity, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Weathered ash-bronze hooded traveler cloak draped over spider thorax
  const cloakGrad = ctx.createLinearGradient(0, -76 + bodyDropY, 0, -14 + bodyDropY);
  if (flash) {
    cloakGrad.addColorStop(0, '#ffffff');
    cloakGrad.addColorStop(1, '#ffffff');
  } else {
    cloakGrad.addColorStop(0, '#726052');
    cloakGrad.addColorStop(0.55, '#473934');
    cloakGrad.addColorStop(1, '#251d1f');
  }
  ctx.fillStyle = cloakGrad;
  ctx.strokeStyle = flash ? '#ffffff' : 'rgba(224, 182, 128, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-12, -62 + effectiveBreath + bodyDropY);
  ctx.quadraticCurveTo(-28 - wind * 0.45, -36 + bodyDropY, -24 - wind * 0.65, -16 + bodyDropY * 0.85);
  ctx.lineTo(14, -18 + bodyDropY * 0.85);
  ctx.quadraticCurveTo(22, -38 + bodyDropY, 12, -62 + effectiveBreath + bodyDropY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    ctx.strokeStyle = '#2d1b18';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-9, -56 + effectiveBreath + bodyDropY);
    ctx.lineTo(12, -32 + effectiveBreath + bodyDropY);
    ctx.stroke();
  }

  // Arachnid pilgrim head + hood cowl + glowing amber eye cluster
  ctx.save();
  const headTilt = isHurt ? -0.24 : isTired ? 0.22 : isKo ? 0.34 : isSpring ? -0.18 : tilt + lookPitch * 0.4;
  ctx.translate(2, -64 + effectiveBreath + bodyDropY);
  ctx.rotate(headTilt);

  ctx.fillStyle = flash ? '#ffffff' : '#5c4b41';
  ctx.strokeStyle = flash ? '#ffffff' : 'rgba(222, 178, 120, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-15, 2);
  ctx.quadraticCurveTo(-22, -14, -16, -22);
  ctx.quadraticCurveTo(0, -31, 14, -17);
  ctx.quadraticCurveTo(18, -4, 11, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    ctx.fillStyle = '#0d090e';
    ctx.beginPath();
    ctx.ellipse(5, -7, 9.5, 9.5, 0.12, 0, Math.PI * 2);
    ctx.fill();

    // Eyes squint when hurt/tired/KO, glow bright when alert/springing!
    if (isKo) {
      ctx.strokeStyle = '#c88c4a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(1, -8);
      ctx.lineTo(5.5, -7);
      ctx.moveTo(7.5, -8);
      ctx.lineTo(11, -7);
      ctx.stroke();
    } else if (isHurt) {
      ctx.strokeStyle = '#ffd27a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(1, -10);
      ctx.lineTo(5, -8);
      ctx.lineTo(1, -6);
      ctx.moveTo(11, -10);
      ctx.lineTo(7, -8);
      ctx.lineTo(11, -6);
      ctx.stroke();
    } else {
      const eyeSquint = isTired ? 0.48 : 1;
      ctx.fillStyle = isTired ? '#d49a4e' : '#f5c77c';
      ctx.beginPath();
      ctx.ellipse(3, -8, 2.5, 2.5 * eyeSquint, 0, 0, Math.PI * 2);
      ctx.ellipse(9.2, -8, 2.2, 2.2 * eyeSquint, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e58e49';
      ctx.beginPath();
      ctx.ellipse(0.5, -12, 1.35, 1.35 * eyeSquint, 0, 0, Math.PI * 2);
      ctx.ellipse(6.2, -13, 1.5, 1.5 * eyeSquint, 0, 0, Math.PI * 2);
      ctx.ellipse(11.6, -11.5, 1.2, 1.2 * eyeSquint, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Curved tactile pedipalps / antennae
  ctx.strokeStyle = flash ? '#ffffff' : '#99826c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-4, -20);
  ctx.quadraticCurveTo(-18, -36 + antTwitch * 0.4, -27, -28 + antTwitch);
  ctx.moveTo(4, -20);
  ctx.quadraticCurveTo(14, -36 - antTwitch * 0.3, 23, -28 - antTwitch * 0.6);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

function drawFirstPilgrim(
  ctx: CanvasRenderingContext2D,
  time: number,
  breath: number,
  facing: 1 | -1,
  animKind: NpcAnimState['kind'],
  tilt: number,
  lookPitch: number,
  antennaePerp: number,
  drawGlow: DrawGlowFn
): void {
  drawSpiderExplorerBody(
    ctx,
    time,
    breath,
    facing,
    time * 1.4,
    animKind,
    tilt,
    lookPitch,
    antennaePerp,
    -1,
    drawGlow
  );
}

export function drawCompanion(
  ctx: CanvasRenderingContext2D,
  companion: CompanionState,
  time: number,
  drawGlow: DrawGlowFn
): void {
  if (!companion.active) return;
  const breath = Math.sin(time * 2.8) * 1.6;
  const attackProgress =
    companion.attackTimer > 0 && companion.attackDuration > 0
      ? 1 - companion.attackTimer / companion.attackDuration
      : -1;
  const invulnBlink = companion.invulnTimer > 0 && companion.action !== 'ko' && Math.floor(time * 18) % 2 === 0;
  const tilt =
    companion.action === 'walk'
      ? Math.max(-0.14, Math.min(0.14, companion.vx * 0.0005))
      : companion.action === 'talk'
        ? Math.sin(time * 7.2) * 0.05
        : 0.03;

  if (companion.soaking) {
    // Hot spring: draped in the steaming water beside the pilgrim
    drawSoakingExplorer(ctx, companion, time, companion.waterSurfaceY ?? companion.y - 16, drawGlow);
    return;
  }
  if (companion.swimming && companion.waterSurfaceY !== undefined && companion.action !== 'ko' && companion.action !== 'hurt') {
    // Afloat: paddling on the surface, lamp held high
    drawSwimmingExplorer(ctx, companion, time, companion.waterSurfaceY, drawGlow);
    return;
  }

  ctx.save();
  ctx.translate(companion.x, companion.y);
  if (invulnBlink) ctx.globalAlpha = 0.62;

  // Ground contact shadow (shrinks when jumping high with spring legs!)
  if (companion.grounded || companion.action === 'ko') {
    ctx.fillStyle = 'rgba(0,0,0,0.44)';
    ctx.beginPath();
    ctx.ellipse(0, 1, companion.action === 'ko' ? 32 : 28, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSpiderExplorerBody(
    ctx,
    time,
    breath,
    companion.facing,
    companion.legPhase,
    companion.action === 'talk' ? 'talking' : 'combat',
    tilt,
    0,
    companion.action === 'talk' ? 0.45 : 0,
    attackProgress,
    drawGlow,
    {
      action: companion.action,
      springStretch: companion.springStretch,
      squashX: companion.squashX,
      squashY: companion.squashY,
      flash: companion.hitFlashTimer > 0,
      staminaRatio: companion.maxStamina > 0 ? companion.stamina / companion.maxStamina : 1,
      vx: companion.vx,
      vy: companion.vy,
    }
  );

  // Speech arcs when talking directly to the companion
  if (companion.action === 'talk') {
    ctx.save();
    ctx.translate(companion.facing * 24, -76);
    ctx.scale(companion.facing, 1);
    for (let i = 0; i < 2; i++) {
      const wave = (time * 3.4 + i * 0.45) % 1;
      ctx.strokeStyle = `rgba(242, 224, 192, ${(1 - wave) * 0.68})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 5 + wave * 13, -0.65, 0.65);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Subtle diegetic in-world vitality pips + fatigue/recovery gauge only when hurt, tired, or downed
  if (companion.hp < companion.maxHp || companion.action === 'tired' || companion.action === 'ko') {
    ctx.save();
    ctx.globalAlpha = 0.9;
    const pipSpacing = 8;
    const startX = -((companion.maxHp - 1) * pipSpacing) / 2;
    const barY = companion.action === 'ko' ? -46 : -96;
    for (let i = 0; i < companion.maxHp; i++) {
      const px = startX + i * pipSpacing;
      ctx.fillStyle = i < companion.hp ? '#f2be72' : 'rgba(15, 14, 20, 0.85)';
      ctx.strokeStyle = i < companion.hp ? '#fff0d0' : 'rgba(224, 168, 102, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, barY, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (companion.action === 'tired' || companion.action === 'ko') {
      const ratio =
        companion.action === 'ko'
          ? Math.max(0, Math.min(1, 1 - companion.actionTimer / 7.5))
          : Math.max(0, Math.min(1, companion.stamina / 50));
      ctx.fillStyle = 'rgba(10, 10, 16, 0.78)';
      ctx.fillRect(-16, barY + 6, 32, 3);
      ctx.fillStyle = companion.action === 'ko' ? '#e05b62' : '#a8c7d8';
      ctx.fillRect(-16, barY + 6, 32 * ratio, 3);
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawLastPilgrim(
  ctx: CanvasRenderingContext2D,
  time: number,
  breath: number,
  facing: 1 | -1,
  isHostile: boolean,
  animKind: NpcAnimState['kind'],
  tilt: number,
  lookPitch: number,
  antennaePerp: number,
  drawGlow: DrawGlowFn
): void {
  drawGlow(ctx, isHostile ? 'crimson' : 'silver', 0, -58, isHostile ? 58 : 96, isHostile ? 0.22 : 0.45);
  if (!isHostile) {
    drawGlow(ctx, 'ivory', 0, -80, 44, 0.22 + Math.sin(time * 1.6) * 0.05);
  }

  ctx.save();
  ctx.scale(facing, 1);

  const wind = Math.sin(time * 1.8) * 5.2;
  const isTalking = animKind === 'talking';
  const antTwitch =
    Math.sin(time * (isTalking ? 8.5 : 3.2)) * (animKind === 'silent' ? 0.4 : isTalking ? 4.4 : 2.8) +
    antennaePerp * 6;
  const gesture = isTalking ? Math.sin(time * 6.5) : Math.sin(time * 1.5) * 0.25;

  // Tall weathered pilgrim staff held by dark mantis forelimb (subtle gentle lean/tap)
  ctx.save();
  const staffAngle = isTalking ? Math.sin(time * 4.2) * 0.05 : Math.sin(time * 1.2) * 0.018;
  ctx.translate(22, 0);
  ctx.rotate(staffAngle);
  ctx.strokeStyle = '#737c94';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-7, -96 + breath * 0.3);
  ctx.stroke();
  ctx.strokeStyle = isHostile ? '#7d4d52' : '#d6e0f0';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(-7, -103 + breath * 0.3, 6.8, 0, Math.PI * 2);
  ctx.stroke();
  if (!isHostile) {
    ctx.fillStyle = '#efe7d6';
    ctx.beginPath();
    ctx.arc(-7, -103 + breath * 0.3, 2.5 + (isTalking ? Math.sin(time * 9) * 0.6 : 0), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Four visible slender dark chitin insect legs emerging under torn robe hem
  const stepShift = isTalking ? Math.sin(time * 8) * 1.4 : Math.sin(time * 1.6) * 0.7;
  ctx.strokeStyle = '#181a24';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-11, -18);
  ctx.lineTo(-14 - stepShift, -7);
  ctx.lineTo(-11, 0);
  ctx.moveTo(-4, -18);
  ctx.lineTo(-6 + stepShift, -8);
  ctx.lineTo(-4, 0);
  ctx.moveTo(5, -18);
  ctx.lineTo(8 - stepShift, -8);
  ctx.lineTo(6, 0);
  ctx.moveTo(11, -18);
  ctx.lineTo(15 + stepShift, -6);
  ctx.lineTo(13, 0);
  ctx.stroke();

  // Tattered, weathered SILVER tunic / robe
  const robeGrad = ctx.createLinearGradient(-24, -80, 24, 0);
  robeGrad.addColorStop(0, '#c8d1e0');
  robeGrad.addColorStop(0.35, '#8992a8');
  robeGrad.addColorStop(0.72, '#50576b');
  robeGrad.addColorStop(1, '#262936');
  ctx.fillStyle = robeGrad;
  ctx.strokeStyle = '#0b0c13';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-12, -72 + breath);
  ctx.quadraticCurveTo(-24, -46, -24 + wind * 0.35, -11);
  ctx.lineTo(-16 + wind * 0.4, -2);
  ctx.lineTo(-9 + wind * 0.25, -12);
  ctx.lineTo(-1 + wind * 0.3, -1);
  ctx.lineTo(6 + wind * 0.2, -11);
  ctx.lineTo(14 + wind * 0.3, -3);
  ctx.lineTo(20 + wind * 0.25, -13);
  ctx.quadraticCurveTo(21, -44, 13, -72 + breath);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Torn cloth tears & ash grime streaks on the neglected silver robe
  ctx.strokeStyle = 'rgba(20, 22, 32, 0.56)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-12, -48 + breath * 0.4);
  ctx.lineTo(-2, -39 + breath * 0.4);
  ctx.moveTo(4, -54 + breath * 0.4);
  ctx.lineTo(11, -42 + breath * 0.4);
  ctx.moveTo(-7, -26);
  ctx.lineTo(-4, -15);
  ctx.stroke();

  // Frayed silver shoulder shawl
  ctx.fillStyle = '#aeb9cb';
  ctx.strokeStyle = '#0c0d14';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-19, -70 + breath);
  ctx.quadraticCurveTo(0, -78 + breath, 17, -68 + breath);
  ctx.lineTo(20 + wind * 0.2, -49 + breath);
  ctx.lineTo(10, -56 + breath);
  ctx.lineTo(2, -45 + breath);
  ctx.lineTo(-8, -54 + breath);
  ctx.lineTo(-21 + wind * 0.35, -46 + breath);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Expressive mantis forelimb gesturing while speaking or resting quietly
  ctx.strokeStyle = '#171923';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10, -58 + breath);
  if (isTalking) {
    ctx.quadraticCurveTo(23, -55 + breath + gesture * 5, 19, -46 + breath - gesture * 7);
    ctx.lineTo(24, -42 + breath - gesture * 7);
  } else {
    ctx.quadraticCurveTo(20, -49 + breath, 15, -43 + breath + gesture * 2);
  }
  ctx.stroke();

  // Head assembly tracking the player's eye level directly
  ctx.save();
  ctx.translate(0, -76 + breath);
  ctx.rotate(isHostile ? 0.24 : tilt + lookPitch * 0.65);

  // Long curved segmented insectoid antennae
  ctx.strokeStyle = '#a4aec4';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-3, -24);
  ctx.quadraticCurveTo(-15 + wind * 0.3, -44 - antTwitch, -27 + wind * 0.5, -34 - antTwitch * 0.6);
  ctx.moveTo(3, -24);
  ctx.quadraticCurveTo(13 + wind * 0.2, -46 - antTwitch, 24 + wind * 0.4, -36 - antTwitch * 0.7);
  ctx.stroke();

  // Elongated insectoid carapace head (pale silver-slate shell)
  const headGrad = ctx.createRadialGradient(-3, -12, 2, 0, -10, 19);
  headGrad.addColorStop(0, '#6c738b');
  headGrad.addColorStop(0.6, '#2d3142');
  headGrad.addColorStop(1, '#12131c');
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = '#090a0f';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -27);
  ctx.quadraticCurveTo(14, -19, 12, -5);
  ctx.quadraticCurveTo(5, 3, -4, 1);
  ctx.quadraticCurveTo(-14, -4, -12, -19);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Animated chitinous mandibles peeking below the blindfold (open/close when speaking!)
  const mandibleSpread = isTalking ? Math.abs(Math.sin(time * 16)) * 2.8 : 0;
  ctx.strokeStyle = '#cfc7b8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-3 - mandibleSpread * 0.4, 0);
  ctx.quadraticCurveTo(-5 - mandibleSpread, 5, -1 - mandibleSpread * 0.3, 6 + mandibleSpread * 0.5);
  ctx.moveTo(5 + mandibleSpread * 0.4, 0);
  ctx.quadraticCurveTo(7 + mandibleSpread, 5, 3 + mandibleSpread * 0.3, 6 + mandibleSpread * 0.5);
  ctx.stroke();

  // Hood drape from worn silver cloak over back of carapace
  ctx.fillStyle = '#9aa4b8';
  ctx.beginPath();
  ctx.moveTo(-2, -26);
  ctx.quadraticCurveTo(-16, -21, -17, -2);
  ctx.lineTo(-9, -4);
  ctx.quadraticCurveTo(-9, -18, 0, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Prominent pale linen BLINDFOLD wrapped over the eyes + fluttering frayed ribbon
  ctx.fillStyle = '#ebe2d2';
  ctx.strokeStyle = '#1b1b24';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-13, -14);
  ctx.quadraticCurveTo(1, -10, 13, -14);
  ctx.lineTo(12, -6);
  ctx.quadraticCurveTo(1, -2, -13, -7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(84, 78, 72, 0.45)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-11, -10);
  ctx.quadraticCurveTo(1, -6, 11, -10);
  ctx.stroke();

  // Trailing blindfold ribbon swaying softly
  ctx.strokeStyle = '#ddd4c3';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-12, -9);
  ctx.quadraticCurveTo(-24 + wind * 0.6, -4, -31 + wind * 1.1, 6);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

function drawBugVillager(
  ctx: CanvasRenderingContext2D,
  npc: NpcDef,
  time: number,
  breath: number,
  facing: 1 | -1,
  isHostile: boolean,
  animKind: NpcAnimState['kind'],
  tilt: number,
  lookPitch: number,
  eyeGazeX: number,
  eyeGazeY: number,
  lookAtPlayer: boolean,
  antennaePerp: number,
  drawGlow: DrawGlowFn
): void {
  const isChild = npc.visual === 'villagerChild';
  const isMoth = npc.visual === 'villagerSeamstress';
  const isStag = npc.visual === 'villagerSweeper';
  const isBeetle = npc.visual === 'villagerDoor';
  const scale = isChild ? 0.84 : isStag ? 1.06 : 1;

  const shellColor = isMoth
    ? '#4d3b54'
    : isStag
      ? '#343c4c'
      : isChild
        ? '#524436'
        : '#353e49';

  const isTalking = animKind === 'talking';
  const blinkPhase = Math.sin(time * 0.9 + npc.x * 0.03);
  const blink = blinkPhase > 0.96 && animKind === 'idle' && !isTalking;
  const twitch =
    Math.sin(time * (isTalking ? 10 : 4.2) + npc.x * 0.04) * (isTalking ? 4.0 : 2.3) +
    antennaePerp * 7;
  const armGesture = isTalking ? Math.sin(time * 8.2 + npc.x) : Math.sin(time * 2.1 + npc.x) * 0.3;

  if (!isHostile) {
    drawGlow(ctx, 'amber', 0, -34 * scale, isChild ? 44 : 34, isChild ? 0.22 : 0.14);
  }

  ctx.save();
  ctx.scale(facing * scale, scale);
  ctx.rotate(tilt);

  // Sweeper twig broom for Viejo Serafín (actively sweeps in idle, leans & gestures while talking)
  if (isStag) {
    const sw = animKind === 'hostile' ? 0 : isTalking ? -4 + armGesture * 3 : Math.sin(time * 2.3) * 6.5;
    ctx.strokeStyle = '#5c4b3c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(12 + sw * 0.3, -48);
    ctx.lineTo(22 + sw, -2);
    ctx.stroke();
    ctx.fillStyle = '#7b6b50';
    ctx.beginPath();
    ctx.moveTo(16 + sw, -7);
    ctx.lineTo(29 + sw, -7);
    ctx.lineTo(32 + sw, 2);
    ctx.lineTo(13 + sw, 2);
    ctx.closePath();
    ctx.fill();
  }

  // Firefly lantern tail-sac behind Bram the young bug (brighter & bouncy when talking!)
  if (isChild) {
    const pulse = (isTalking ? 0.95 : 0.72) + Math.sin(time * (isTalking ? 8 : 3.4)) * 0.26;
    drawGlow(ctx, 'amber', -16, -20 + breath, isTalking ? 36 : 28, isHostile ? 0.08 : 0.48 * pulse);
    ctx.fillStyle = isHostile ? '#68443e' : '#f2c16e';
    ctx.strokeStyle = '#181414';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-14, -20 + breath + Math.sin(time * 5) * 1.2, 10, 7, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 4 thin chitinous bug legs with lively subtle shuffle
  const legTap = isTalking ? Math.sin(time * 11) * 1.6 : isChild ? Math.sin(time * 4.5) * 1.1 : 0;
  ctx.strokeStyle = '#151721';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-9, -12);
  ctx.lineTo(-11 - legTap * 0.4, 0);
  ctx.moveTo(-3, -12);
  ctx.lineTo(-4 + legTap * 0.4, 0);
  ctx.moveTo(4, -12);
  ctx.lineTo(5 - legTap * 0.4, 0);
  ctx.moveTo(9, -12);
  ctx.lineTo(11 + legTap * 0.4, 0);
  ctx.stroke();

  // Back wing-shawl / carapace shell silhouette (moth wings flutter slightly!)
  if (isMoth) {
    const wingFlutter = isTalking
      ? Math.sin(time * 14) * 3.5
      : Math.pow(Math.max(0, Math.sin(time * 1.4)), 10) * 4;
    ctx.fillStyle = '#604966';
    ctx.strokeStyle = '#110f17';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -50 + breath);
    ctx.quadraticCurveTo(-24 - wingFlutter, -36 + breath - wingFlutter * 0.4, -21 - wingFlutter * 0.6, -8);
    ctx.lineTo(-8, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (isBeetle) {
    ctx.fillStyle = '#252c36';
    ctx.strokeStyle = '#0c0e14';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-6, -34 + breath, 14, 21, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(176, 194, 216, 0.25)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-8, -36 + breath, 10, 2.2, 4.1);
    ctx.stroke();
  }

  // Layered worn bug-cloak body
  ctx.fillStyle = shellColor;
  ctx.strokeStyle = '#090a10';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-10, -48 + breath);
  ctx.quadraticCurveTo(-16, -26, -14, -7);
  ctx.lineTo(14, -7);
  ctx.quadraticCurveTo(16, -26, 10, -48 + breath);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Scarf / collar
  ctx.fillStyle = isHostile ? '#69343a' : isMoth ? '#c9b8cf' : '#b7afa1';
  ctx.beginPath();
  ctx.ellipse(0, -46 + breath, 12, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Animated gesturing chitin forelimb (gives life & expressive movement while talking!)
  ctx.strokeStyle = '#151721';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -40 + breath);
  if (isTalking) {
    ctx.quadraticCurveTo(19, -40 + breath + armGesture * 4, 21, -33 + breath - armGesture * 6);
  } else if (isMoth && !isHostile) {
    const stitch = Math.sin(time * 3.8) * 4;
    ctx.quadraticCurveTo(16, -34 + breath, 18, -37 + breath + stitch);
  } else {
    ctx.quadraticCurveTo(15, -34 + breath, 12, -27 + breath + armGesture * 2);
  }
  ctx.stroke();

  // Seamstress silver needle & glowing thread prop
  if (isMoth && !isHostile) {
    const stitchY = isTalking ? -armGesture * 5 : Math.sin(time * 3.8) * 4;
    ctx.strokeStyle = '#d8e4f0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(13, -34 + breath + stitchY);
    ctx.lineTo(25, -46 + breath + stitchY);
    ctx.stroke();
  }

  // Insectoid Head / Mask (tilts directly toward the player's eye level!)
  const headY = -58 + breath;
  ctx.save();
  ctx.translate(0, headY);
  ctx.rotate(lookPitch * 0.58 + (isTalking ? Math.sin(time * 11) * 0.045 : 0));

  // Distinctive bug horns / stag antlers / feathered moth antennae
  if (isStag) {
    ctx.strokeStyle = '#202430';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -9);
    ctx.quadraticCurveTo(-16, -24 - twitch * 0.4, -10, -34 - twitch * 0.3);
    ctx.moveTo(4, -9);
    ctx.quadraticCurveTo(18, -24 - twitch * 0.4, 12, -35 - twitch * 0.3);
    ctx.moveTo(13, -24);
    ctx.lineTo(20, -29);
    ctx.stroke();
  } else if (isMoth) {
    ctx.strokeStyle = '#d6c8dc';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-3, -10);
    ctx.quadraticCurveTo(-14, -24 - twitch * 0.5, -20, -18 - twitch * 0.4);
    ctx.moveTo(3, -10);
    ctx.quadraticCurveTo(14, -25 - twitch * 0.5, 20, -19 - twitch * 0.4);
    ctx.stroke();
  } else if (isBeetle) {
    ctx.strokeStyle = '#1b2029';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(6, -6);
    ctx.quadraticCurveTo(15, -14, 12, -24 - twitch * 0.4);
    ctx.stroke();
    ctx.strokeStyle = '#8b96ab';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-2, -9);
    ctx.quadraticCurveTo(-9, -20 - twitch * 0.5, -14, -16);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#c8b496';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-3, -10);
    ctx.quadraticCurveTo(-10, -22 - twitch * 0.5, -12, -20);
    ctx.moveTo(3, -10);
    ctx.quadraticCurveTo(11, -23 - twitch * 0.5, 14, -21);
    ctx.stroke();
    ctx.fillStyle = '#f2c16e';
    ctx.beginPath();
    ctx.arc(-12, -20, 1.8, 0, Math.PI * 2);
    ctx.arc(14, -21, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pale bone/mask-like insectoid head
  ctx.fillStyle = isMoth ? '#eae0e6' : '#ded6c6';
  ctx.strokeStyle = '#0b0c12';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, isBeetle ? 10.5 : isChild ? 11.5 : 9.8, isChild ? 12 : 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Animated talking mandibles / chittering mouthparts at lower chin
  const mouthOpen = isTalking ? Math.abs(Math.sin(time * 18 + npc.x)) : 0;
  if (mouthOpen > 0.15) {
    ctx.fillStyle = '#14131c';
    ctx.beginPath();
    ctx.ellipse(4.5, 7.6, 2.2, 1.1 + mouthOpen * 1.9, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b9ae9c';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(2.4, 7.5);
    ctx.lineTo(3.4, 9.5 + mouthOpen);
    ctx.moveTo(6.6, 7.5);
    ctx.lineTo(5.6, 9.5 + mouthOpen);
    ctx.stroke();
  }

  // Expressive bug eyes with direct EYE CONTACT tracking the player!
  const gx = eyeGazeX * 1.1;
  const gy = eyeGazeY * 1.25;
  ctx.fillStyle = isHostile ? '#6d1620' : '#0f1018';
  if (blink) {
    ctx.fillRect(0.5, 1, 5, 1.4);
    ctx.fillRect(6, 1, 3.8, 1.4);
  } else if (animKind === 'surprised') {
    ctx.beginPath();
    ctx.ellipse(3, 0.5, 3.5, 4.7, 0, 0, Math.PI * 2);
    ctx.ellipse(8.1, 0.5, 2.8, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5e0';
    ctx.beginPath();
    ctx.arc(3.4 + gx * 0.9, 0.1 + gy, 1.25, 0, Math.PI * 2);
    ctx.arc(8.3 + gx * 0.7, 0.1 + gy, 1.0, 0, Math.PI * 2);
    ctx.fill();
  } else if (isHostile) {
    ctx.beginPath();
    ctx.moveTo(0.5, -1.5);
    ctx.lineTo(5.8, 1);
    ctx.lineTo(0.8, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6.5, 1);
    ctx.lineTo(10.2, -1.5);
    ctx.lineTo(9.8, 2.5);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(3, 0.5, 3.0, 4.1, 0, 0, Math.PI * 2);
    ctx.ellipse(8, 0.5, 2.4, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Attentive eye-contact glints/irises locked onto the player's eyes!
    if (lookAtPlayer || isTalking) {
      ctx.fillStyle = isTalking ? 'rgba(255, 240, 214, 0.92)' : 'rgba(239, 231, 214, 0.72)';
      ctx.beginPath();
      ctx.arc(3.1 + gx, 0.3 + gy, isTalking ? 1.15 : 0.95, 0, Math.PI * 2);
      ctx.arc(8.0 + gx * 0.8, 0.3 + gy, isTalking ? 0.95 : 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
  ctx.restore();
}
