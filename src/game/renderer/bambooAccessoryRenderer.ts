/**
 * Accessories woven, glued and bargained for in the Ciudad del Bambú (Mercader Kenji's stall).
 * All painters use the pilgrim's feet as origin unless noted, and render a plain white
 * silhouette while the pilgrim flashes after taking damage.
 */
import type { DrawGlowFn } from './types';

const BAMBOO_DARK = '#2b3d1e';
const BAMBOO_MID = '#6f9a4e';
const BAMBOO_LIGHT = '#a9c77a';
const CRIMSON = '#b92635';
const PAPER = '#f2ece0';

/** Wide conical hat woven from green bamboo strips (taller and narrower than the salt straw hat). */
export function drawBambooKasaAccessory(
  ctx: CanvasRenderingContext2D,
  hoodBob: number,
  time: number,
  windSpeed = 0,
  flash = false
): void {
  ctx.save();
  const y = hoodBob;
  const lean = Math.sin(time * 2.1) * 0.7 - Math.max(-3, Math.min(3, windSpeed * 0.008));

  // Soft shadow the brim casts on the hood
  if (!flash) {
    ctx.fillStyle = 'rgba(14, 20, 10, 0.36)';
    ctx.beginPath();
    ctx.ellipse(-3, -45 + y, 19, 3.4, -0.06, 0, Math.PI * 2);
    ctx.fill();
  }

  // Underside of the brim
  ctx.fillStyle = flash ? '#ffffff' : '#4d7237';
  ctx.beginPath();
  ctx.ellipse(-3.5, -46.6 + y, 21.5, 4.2, -0.06, 0, Math.PI * 2);
  ctx.fill();

  // Conical crown: apex sways with the walk
  const grad = ctx.createLinearGradient(-20, -52 + y, 16, -45 + y);
  grad.addColorStop(0, BAMBOO_LIGHT);
  grad.addColorStop(0.5, BAMBOO_MID);
  grad.addColorStop(1, '#507a38');
  ctx.fillStyle = flash ? '#ffffff' : grad;
  ctx.strokeStyle = flash ? '#ffffff' : BAMBOO_DARK;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-24.5, -45.4 + y);
  ctx.quadraticCurveTo(-16, -54 + y, -3.5 + lean, -64.5 + y);
  ctx.quadraticCurveTo(8, -55 + y, 17.5, -47.4 + y);
  ctx.quadraticCurveTo(-3, -43.4 + y, -24.5, -45.4 + y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    // Radial woven-strip ribs, alternating light / dark strips
    for (let i = -4; i <= 4; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(43, 61, 30, 0.42)' : 'rgba(233, 244, 200, 0.3)';
      ctx.lineWidth = i % 2 === 0 ? 1 : 0.8;
      ctx.beginPath();
      ctx.moveTo(-3.5 + lean, -63 + y);
      ctx.lineTo(-3.5 + i * 4.6, -45.4 + y + Math.abs(i) * 0.35);
      ctx.stroke();
    }
    // Bamboo node binding around the base with two internode ticks
    ctx.strokeStyle = '#3d5a28';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-17, -49.6 + y);
    ctx.quadraticCurveTo(-3.5, -46.8 + y, 11, -50.4 + y);
    ctx.stroke();
    ctx.strokeStyle = BAMBOO_LIGHT;
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.strokeStyle = '#e9d9a8';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-10, -50.6 + y);
    ctx.lineTo(-9.2, -47.6 + y);
    ctx.moveTo(4, -49.4 + y);
    ctx.lineTo(4.8, -46.8 + y);
    ctx.stroke();
    // Chin cord hanging loose beneath the brim
    ctx.strokeStyle = 'rgba(74, 54, 34, 0.7)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-15, -44.6 + y);
    ctx.quadraticCurveTo(-9, -39 + y, -4, -37.4 + y);
    ctx.stroke();
  }
  ctx.restore();
}

/** White paper fox mask with red painted markings, hung off the side of the hood. */
export function drawKitsuneMaskAccessory(ctx: CanvasRenderingContext2D, hoodBob: number, time: number, flash = false): void {
  ctx.save();
  ctx.translate(-8.5, -38.5 + hoodBob);
  ctx.rotate(-0.3 + Math.sin(time * 2.4) * 0.04);

  if (!flash) {
    // Cord tying the mask to the hood
    ctx.strokeStyle = 'rgba(74, 54, 34, 0.75)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(4, -8);
    ctx.quadraticCurveTo(9, -11, 13.5, -6);
    ctx.stroke();
  }

  // Ears
  ctx.fillStyle = flash ? '#ffffff' : PAPER;
  ctx.strokeStyle = flash ? '#ffffff' : '#2a2622';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-6.5, -6.5);
  ctx.lineTo(-7.6, -14.5);
  ctx.lineTo(-1.5, -8.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2.4, -8.6);
  ctx.lineTo(6.4, -14.8);
  ctx.lineTo(6.9, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Snout
  ctx.beginPath();
  ctx.moveTo(-5.2, 4);
  ctx.lineTo(-1, 9.5);
  ctx.lineTo(1.2, 3.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Face
  const grad = ctx.createLinearGradient(-6, -7, 6, 7);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(1, '#e9e1d2');
  ctx.fillStyle = flash ? '#ffffff' : grad;
  ctx.beginPath();
  ctx.ellipse(0, -0.5, 6.4, 7.8, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    // Red painted eye stripes and cheek swashes
    ctx.strokeStyle = CRIMSON;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4.6, -2.2);
    ctx.lineTo(-1.6, -1);
    ctx.moveTo(1.6, -1.2);
    ctx.lineTo(4.6, -2.6);
    ctx.stroke();
    ctx.fillStyle = 'rgba(185, 38, 53, 0.85)';
    ctx.beginPath();
    ctx.moveTo(0.6, 3.6);
    ctx.lineTo(2.8, 1.2);
    ctx.lineTo(3.4, 4.6);
    ctx.closePath();
    ctx.fill();
    // Eyes and nose
    ctx.fillStyle = '#1c1a1a';
    ctx.beginPath();
    ctx.arc(-3, -1.6, 1, 0, Math.PI * 2);
    ctx.arc(3, -1.8, 1, 0, Math.PI * 2);
    ctx.arc(-2.6, 7.4, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Brocade charm pouch knotted at the belt; swings a touch while walking. */
export function drawOmamoriAccessory(
  ctx: CanvasRenderingContext2D,
  time: number,
  attachX: number,
  attachY: number,
  swing: number,
  scale = 1,
  flash = false
): void {
  ctx.save();
  ctx.translate(attachX, attachY);
  ctx.scale(scale, scale);
  ctx.rotate(swing * 0.08);

  // Red knot cord and loop
  ctx.strokeStyle = flash ? '#ffffff' : CRIMSON;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(2, -5);
  ctx.quadraticCurveTo(0.5, -2, 0, 0);
  ctx.stroke();

  // Pouch body
  ctx.fillStyle = flash ? '#ffffff' : '#b08a3e';
  ctx.strokeStyle = flash ? '#ffffff' : '#4a3512';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-3.4, 0);
  ctx.lineTo(3.6, 0);
  ctx.lineTo(4.4, 9.5);
  ctx.lineTo(-2.6, 9.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (!flash) {
    // Green bamboo leaf brocade band
    ctx.fillStyle = '#4f7a3c';
    ctx.fillRect(-3.1, 2.2, 6.4, 2.4);
    ctx.fillStyle = '#8fc0a0';
    ctx.fillRect(-2.4, 2.9, 2, 0.9);
    ctx.fillRect(0.4, 2.9, 1.4, 0.9);
    // Little crimson tassel at the bottom
    ctx.strokeStyle = CRIMSON;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0.9, 9.5);
    ctx.lineTo(0.6, 13 + Math.sin(time * 3.6) * 0.6);
    ctx.moveTo(1.9, 9.5);
    ctx.lineTo(2.2, 12.6 + Math.sin(time * 3.6 + 1) * 0.6);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Red-and-white carp-woven sash across the tunic with two tails streaming behind the hem.
 * `gaitBob` is the body bob; `wind` is the signed running speed for tail flutter.
 */
export function drawKoiSashAccessory(
  ctx: CanvasRenderingContext2D,
  gaitBob: number,
  time: number,
  wind = 0,
  flash = false
): void {
  ctx.save();
  const flutter = Math.min(6, Math.max(-6, wind * 0.012));
  const wave = Math.sin(time * 7.4) * 1.6;

  // Tails hanging from the hip knot
  ctx.strokeStyle = flash ? '#ffffff' : PAPER;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, -16 + gaitBob);
  ctx.quadraticCurveTo(-17 - flutter * 0.3, -12 + gaitBob + wave * 0.5, -20 + flutter, -5 + gaitBob + wave);
  ctx.moveTo(-9, -16 + gaitBob);
  ctx.quadraticCurveTo(-15 - flutter * 0.2, -11 + gaitBob - wave * 0.4, -16 + flutter * 0.7, -3 + gaitBob - wave * 0.6);
  ctx.stroke();
  if (!flash) {
    ctx.strokeStyle = CRIMSON;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-12.5, -14 + gaitBob);
    ctx.lineTo(-14.5 - flutter * 0.4, -9.5 + gaitBob + wave * 0.7);
    ctx.moveTo(-15.5, -11 + gaitBob);
    ctx.lineTo(-17.8 - flutter * 0.2, -6.5 + gaitBob + wave * 0.85);
    ctx.moveTo(-11.5, -13.5 + gaitBob);
    ctx.lineTo(-12.6 - flutter * 0.3, -9 + gaitBob - wave * 0.5);
    ctx.stroke();
  }

  // Diagonal band over the tunic: shoulder (back) to hip (front)
  ctx.strokeStyle = flash ? '#ffffff' : PAPER;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-9.5, -30 + gaitBob);
  ctx.lineTo(10, -16 + gaitBob);
  ctx.stroke();
  if (!flash) {
    // Weave edge lines
    ctx.strokeStyle = 'rgba(120, 104, 84, 0.55)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-9.8, -32.4 + gaitBob);
    ctx.lineTo(9.7, -18.4 + gaitBob);
    ctx.moveTo(-9.2, -27.6 + gaitBob);
    ctx.lineTo(10.3, -13.6 + gaitBob);
    ctx.stroke();
    // Carp-scale scallops in crimson
    ctx.strokeStyle = CRIMSON;
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 4; i++) {
      const t = (i + 0.5) / 4;
      const x = -9.5 + t * 19.5;
      const y = -30 + t * 14 + gaitBob;
      ctx.beginPath();
      ctx.arc(x + 1.2, y - 1.4, 2.1, 0.25, Math.PI - 0.25);
      ctx.stroke();
    }
    // Hip knot
    ctx.fillStyle = CRIMSON;
    ctx.strokeStyle = '#5a1019';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.ellipse(10, -16 + gaitBob, 3.1, 2.6, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** Warm paper lantern glued by Haru, carried on a short bamboo pole over the shoulder. */
export function drawChochinLanternAccessory(
  ctx: CanvasRenderingContext2D,
  drawGlow: DrawGlowFn,
  time: number,
  attachX: number,
  attachY: number,
  swing: number,
  scale = 1,
  flash = false
): void {
  ctx.save();
  ctx.translate(attachX, attachY);
  ctx.scale(scale, scale);

  // Bamboo pole over the shoulder and the hanging cord
  ctx.strokeStyle = flash ? '#ffffff' : '#5f8a3e';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, 2);
  ctx.lineTo(-8, -9);
  ctx.stroke();
  if (!flash) {
    ctx.strokeStyle = '#8db86a';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(3.2, 1);
    ctx.lineTo(-7.4, -8.6);
    ctx.stroke();
    ctx.strokeStyle = '#3a2a1c';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-8, -9);
    ctx.lineTo(-8 + swing, -1);
    ctx.stroke();
  }
  ctx.translate(-8 + swing, -1);
  ctx.rotate(-swing * 0.05);

  const pulse = 0.9 + Math.sin(time * 5.1) * 0.1;
  drawGlow(ctx, 'amber', 0, 7, 36, 0.5 * pulse);

  // Caps
  ctx.fillStyle = flash ? '#ffffff' : '#221914';
  ctx.fillRect(-3.6, -1.4, 7.2, 2.6);
  ctx.fillRect(-3.2, 12, 6.4, 2.4);

  // Paper body
  const paper = ctx.createRadialGradient(0, 6.6, 0.5, 0, 6.6, 6.6);
  paper.addColorStop(0, '#fff3c8');
  paper.addColorStop(0.55, '#f39a5c');
  paper.addColorStop(1, '#b8402c');
  ctx.fillStyle = flash ? '#ffffff' : paper;
  ctx.strokeStyle = flash ? '#ffffff' : '#3a1c14';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-3.6, 1);
  ctx.quadraticCurveTo(-7.4, 7, -3.4, 12.2);
  ctx.lineTo(3.4, 12.2);
  ctx.quadraticCurveTo(7.4, 7, 3.6, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Horizontal paper ribs
  ctx.strokeStyle = flash ? '#ffffff' : 'rgba(60, 28, 20, 0.6)';
  ctx.lineWidth = 0.7;
  for (const ry of [3.6, 6.6, 9.6]) {
    const half = ry < 5 ? 5.6 : ry < 8 ? 6.6 : 5.6;
    ctx.beginPath();
    ctx.moveTo(-half, ry);
    ctx.quadraticCurveTo(0, ry + 0.8, half, ry);
    ctx.stroke();
  }
  if (!flash) {
    // Painted carp on the paper and a tiny tassel
    ctx.fillStyle = '#fff8ea';
    ctx.beginPath();
    ctx.ellipse(-1.2, 6.8, 2.4, 1.1, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = CRIMSON;
    ctx.beginPath();
    ctx.moveTo(1, 6.2);
    ctx.lineTo(2.8, 5.2);
    ctx.lineTo(2.8, 7.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = CRIMSON;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 14.4);
    ctx.lineTo(0, 17.4);
    ctx.stroke();
  }
  ctx.restore();
}
