import type { DrawGlowFn } from './types';

/**
 * Shared high-craft accessory painters used across ground/air, swimming, and soaking poses
 * so every worn accessory looks sculpted, layered, and cohesive in all states.
 */

export function drawAshCloakDetails(
  ctx: CanvasRenderingContext2D,
  yOffset: number,
  hemSpread: number
): void {
  ctx.save();
  // Deep crimson inner-lining peeking beneath the ash mantle
  ctx.fillStyle = '#781420';
  ctx.beginPath();
  ctx.moveTo(-14 - hemSpread * 0.35, -19 + yOffset);
  ctx.lineTo(-9, -11.5 + yOffset);
  ctx.lineTo(-1, -16 + yOffset);
  ctx.lineTo(6, -10.5 + yOffset);
  ctx.lineTo(14.5 + hemSpread * 0.35, -14.5 + yOffset);
  ctx.lineTo(12.5 + hemSpread * 0.3, -17.5 + yOffset);
  ctx.lineTo(6, -13.5 + yOffset);
  ctx.lineTo(-1, -19 + yOffset);
  ctx.lineTo(-9.5, -14.5 + yOffset);
  ctx.closePath();
  ctx.fill();

  // Embroidered crimson & tarnished-gold hem trim
  ctx.strokeStyle = '#c83440';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-15 - hemSpread * 0.4, -20 + yOffset);
  ctx.lineTo(-10, -13 + yOffset);
  ctx.lineTo(-1, -18 + yOffset);
  ctx.lineTo(6, -12 + yOffset);
  ctx.lineTo(15 + hemSpread * 0.4, -16 + yOffset);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(232, 190, 128, 0.72)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-13.5 - hemSpread * 0.36, -22 + yOffset);
  ctx.lineTo(-9.5, -15.6 + yOffset);
  ctx.lineTo(-1, -20.2 + yOffset);
  ctx.lineTo(6, -14.8 + yOffset);
  ctx.lineTo(13.5 + hemSpread * 0.36, -18.2 + yOffset);
  ctx.stroke();

  // Tarnished copper shoulder clasp (fibula) holding the ash cloak closed
  ctx.fillStyle = '#3b241c';
  ctx.strokeStyle = '#e0ae6e';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(3.2, -26.2 + yOffset, 3.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#b92635';
  ctx.beginPath();
  ctx.arc(3.2, -26.2 + yOffset, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawFireflyLanternAccessory(
  ctx: CanvasRenderingContext2D,
  drawGlow: DrawGlowFn,
  time: number,
  attachX: number,
  attachY: number,
  swing: number,
  scale = 1
): void {
  ctx.save();
  ctx.translate(attachX, attachY);
  ctx.scale(scale, scale);

  // Brass strap hook & articulated chain link
  ctx.strokeStyle = '#4e3524';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(2, -1);
  ctx.quadraticCurveTo(-2 + swing * 0.25, -4.5, -5.5 + swing * 0.45, -1);
  ctx.stroke();
  ctx.strokeStyle = '#d4a664';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-5.5 + swing * 0.45, -1);
  ctx.lineTo(-5.5 + swing, 2.2);
  ctx.stroke();

  ctx.translate(-5.5 + swing, 2.2);
  ctx.rotate(-swing * 0.055);

  const pulse = 0.85 + Math.sin(time * 7.2) * 0.15;
  drawGlow(ctx, 'amber', 0, 7.5, 34, 0.56 * pulse);

  // Top dome cap & finial ring
  ctx.fillStyle = '#473022';
  ctx.strokeStyle = '#d8aa66';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-5.2, 2.4);
  ctx.quadraticCurveTo(0, -1.8, 5.2, 2.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm glowing glass body
  const glass = ctx.createRadialGradient(0, 7.2, 0.6, 0, 7.2, 6.2);
  glass.addColorStop(0, 'rgba(255, 246, 198, 0.96)');
  glass.addColorStop(0.55, 'rgba(242, 178, 86, 0.62)');
  glass.addColorStop(1, 'rgba(58, 38, 22, 0.88)');
  ctx.fillStyle = glass;
  ctx.strokeStyle = '#c89652';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(-4.4, 2.5);
  ctx.lineTo(4.4, 2.5);
  ctx.lineTo(3.6, 12);
  ctx.lineTo(-3.6, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Vertical hex-cage brass ribs
  ctx.strokeStyle = '#735032';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-1.5, 2.5);
  ctx.lineTo(-1.2, 12);
  ctx.moveTo(1.5, 2.5);
  ctx.lineTo(1.2, 12);
  ctx.stroke();

  // Base plate & tiny brass finial drop
  ctx.fillStyle = '#3b271c';
  ctx.beginPath();
  ctx.moveTo(-4.2, 12);
  ctx.lineTo(4.2, 12);
  ctx.lineTo(0, 14.8);
  ctx.closePath();
  ctx.fill();

  // Animated firefly hovering gently inside the glass with fluttering wings
  const fx = Math.sin(time * 4.3) * 1.1;
  const fy = 7.2 + Math.cos(time * 5.7) * 1.2;
  const wing = Math.sin(time * 24) * 0.9;
  ctx.fillStyle = 'rgba(255, 252, 232, 0.7)';
  ctx.beginPath();
  ctx.ellipse(fx - 1.5, fy - 0.8 + wing * 0.35, 1.5, 0.7, -0.45, 0, Math.PI * 2);
  ctx.ellipse(fx + 1.5, fy - 0.8 - wing * 0.35, 1.5, 0.7, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff9d6';
  ctx.beginPath();
  ctx.arc(fx, fy, 1.55, 0, Math.PI * 2);
  ctx.fill();

  // Subtle specular glass glint
  ctx.strokeStyle = 'rgba(255, 250, 230, 0.55)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-2.7, 4.2);
  ctx.lineTo(-2.3, 9.6);
  ctx.stroke();

  ctx.restore();
}

export function drawJadeMaskAccessory(
  ctx: CanvasRenderingContext2D,
  hoodBob: number,
  time: number
): void {
  ctx.save();
  // Dark side leather cord tucking into the hood
  ctx.strokeStyle = '#33241e';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-2.5, -36.5 + hoodBob);
  ctx.lineTo(-7, -38 + hoodBob);
  ctx.stroke();

  // Sculpted Mesoamerican jade half-mask with beveled gradient
  const jade = ctx.createLinearGradient(-2, -37 + hoodBob, 12, -28 + hoodBob);
  jade.addColorStop(0, '#1e5449');
  jade.addColorStop(0.45, '#52b49c');
  jade.addColorStop(0.82, '#8ce0cb');
  jade.addColorStop(1, '#266858');
  ctx.fillStyle = jade;
  ctx.strokeStyle = '#153830';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-2.8, -36.6 + hoodBob);
  ctx.quadraticCurveTo(2.4, -34.6 + hoodBob, 6.8, -35.6 + hoodBob); // nose bridge dip
  ctx.quadraticCurveTo(9.8, -34.8 + hoodBob, 12.8, -36 + hoodBob);
  ctx.lineTo(11.6, -29.8 + hoodBob);
  ctx.quadraticCurveTo(6.4, -27.2 + hoodBob, 0.2, -30.5 + hoodBob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold/copper rim inlay along the upper cheek ridge
  ctx.strokeStyle = 'rgba(232, 192, 118, 0.8)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-2.1, -35.8 + hoodBob);
  ctx.quadraticCurveTo(2.6, -33.9 + hoodBob, 6.8, -34.8 + hoodBob);
  ctx.quadraticCurveTo(9.6, -34.1 + hoodBob, 12.1, -35.2 + hoodBob);
  ctx.stroke();

  // Carved cheek greca droplets & nose-crest highlight
  ctx.strokeStyle = 'rgba(225, 255, 245, 0.72)';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(1.2, -33.2 + hoodBob);
  ctx.lineTo(4.6, -32.6 + hoodBob);
  ctx.moveTo(8.2, -32.6 + hoodBob);
  ctx.lineTo(10.6, -33 + hoodBob);
  ctx.stroke();
  ctx.fillStyle = '#d4a65e';
  ctx.beginPath();
  ctx.arc(6.8, -33.1 + hoodBob, 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Tiny hanging jade bead tassels along the lower jaw rim
  const sway = Math.sin(time * 3.1) * 0.6;
  ctx.fillStyle = '#7cdbc3';
  ctx.strokeStyle = '#19453b';
  ctx.lineWidth = 0.6;
  for (const [bx, by] of [
    [1.8, -29.4],
    [5.8, -28],
    [9.4, -29.1],
  ] as const) {
    ctx.beginPath();
    ctx.arc(bx + sway, by + hoodBob, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSaltHatAccessory(
  ctx: CanvasRenderingContext2D,
  hoodBob: number,
  time: number,
  windSpeed = 0
): void {
  ctx.save();
  // Soft shadow cast by wide brim onto the hood
  ctx.fillStyle = 'rgba(18, 10, 12, 0.34)';
  ctx.beginPath();
  ctx.ellipse(-3, -45.2 + hoodBob, 18.5, 3.6, -0.07, 0, Math.PI * 2);
  ctx.fill();

  // Fluttering crimson-and-gold headband ribbon tails behind the hat
  const flutter = Math.sin(time * 5.2) * 2.1 + Math.min(8, Math.max(-8, -windSpeed * 0.018));
  ctx.strokeStyle = '#b92635';
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -48.5 + hoodBob);
  ctx.quadraticCurveTo(-22 + flutter * 0.4, -45 + hoodBob + Math.sin(time * 6) * 1.4, -27 + flutter, -38.5 + hoodBob);
  ctx.stroke();
  ctx.strokeStyle = '#e6bd7a';
  ctx.lineWidth = 0.7;
  ctx.stroke();

  // Woven underside brim
  ctx.fillStyle = '#8b7341';
  ctx.beginPath();
  ctx.ellipse(-3.5, -46.8 + hoodBob, 23.5, 4.6, -0.07, 0, Math.PI * 2);
  ctx.fill();

  // Wide conical kasa straw hat crown + layered golden straw gradient
  const brimGrad = ctx.createLinearGradient(-22, -52 + hoodBob, 18, -46 + hoodBob);
  brimGrad.addColorStop(0, '#c4ae6e');
  brimGrad.addColorStop(0.45, '#ecd9a2');
  brimGrad.addColorStop(0.85, '#d6be7e');
  brimGrad.addColorStop(1, '#8c7440');
  ctx.fillStyle = brimGrad;
  ctx.strokeStyle = '#5a4926';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-26.5, -44.8 + hoodBob);
  ctx.quadraticCurveTo(-13, -53 + hoodBob, -3.5, -62.5 + hoodBob);
  ctx.quadraticCurveTo(6.5, -53 + hoodBob, 19.5, -47.8 + hoodBob);
  ctx.quadraticCurveTo(-3, -43.5 + hoodBob, -26.5, -44.8 + hoodBob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Radial woven straw-braid ribs
  ctx.strokeStyle = 'rgba(110, 88, 42, 0.36)';
  ctx.lineWidth = 0.7;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-3.5, -61.5 + hoodBob);
    ctx.lineTo(-3.5 + i * 6.2, -46.6 + hoodBob + Math.abs(i) * 0.25);
    ctx.stroke();
  }

  // Crimson & gold woven band wrapping the crown
  ctx.strokeStyle = '#a81f2e';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-14.5, -50.2 + hoodBob);
  ctx.quadraticCurveTo(-3.5, -48.6 + hoodBob, 7.6, -50.8 + hoodBob);
  ctx.stroke();
  ctx.strokeStyle = '#f0cb84';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-14, -50.2 + hoodBob);
  ctx.quadraticCurveTo(-3.5, -48.6 + hoodBob, 7.2, -50.8 + hoodBob);
  ctx.stroke();

  // Tiny copper finial cap on the peak
  ctx.fillStyle = '#c89252';
  ctx.strokeStyle = '#4e3318';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.arc(-3.5, -62.6 + hoodBob, 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function drawCopperAntennaAccessory(
  ctx: CanvasRenderingContext2D,
  drawGlow: DrawGlowFn,
  hoodBob: number,
  time: number,
  vx: number,
  flash: boolean,
  offsetX = -6,
  offsetY = -50
): void {
  const sway = Math.sin(time * 2.6) * 0.14 - Math.max(-0.35, Math.min(0.35, vx * 0.0005));
  ctx.save();
  ctx.translate(offsetX, offsetY + hoodBob);

  // Brass mount collar socket anchored on the hood
  ctx.fillStyle = flash ? '#ffffff' : '#6c4224';
  ctx.strokeStyle = flash ? '#ffffff' : '#e0a968';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(0, 0.5, 3.8, 1.9, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.rotate(-0.42 + sway);

  // Tiny spring coil base
  ctx.strokeStyle = flash ? '#ffffff' : '#d89b5c';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-1.8, -1.2);
  ctx.lineTo(1.8, -2.5);
  ctx.lineTo(-1.6, -3.8);
  ctx.lineTo(1.2, -5.1);
  ctx.stroke();

  // Curved flexible copper whip stem with specular highlight
  const whip = Math.sin(time * 3.4) * 1.6 - Math.max(-3.5, Math.min(3.5, vx * 0.004));
  ctx.strokeStyle = flash ? '#ffffff' : '#a86538';
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -4.5);
  ctx.quadraticCurveTo(whip * 0.55, -11.5, whip * 0.85, -18.5);
  ctx.stroke();
  if (!flash) {
    ctx.strokeStyle = '#f2c48c';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-0.4, -4.8);
    ctx.quadraticCurveTo(whip * 0.55 - 0.3, -11.5, whip * 0.85 - 0.2, -18.2);
    ctx.stroke();
  }

  // Sculpted pale-silver crescent astrolabe finial & ring
  const tipX = whip * 0.85;
  const tipY = -20.5;
  drawGlow(ctx, 'silver', tipX, tipY, 12, 0.58);
  if (!flash) {
    ctx.strokeStyle = 'rgba(220, 232, 248, 0.65)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 4.9, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = flash ? '#ffffff' : '#eef3fc';
  ctx.beginPath();
  ctx.arc(tipX, tipY, 3.1, 0, Math.PI * 2);
  ctx.fill();
  if (!flash) {
    ctx.fillStyle = '#5c6b8c';
    ctx.beginPath();
    ctx.arc(tipX + 1.1, tipY - 0.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    // Little bright star bead at the open crescent horn
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(tipX - 2.2, tipY - 1.2, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
