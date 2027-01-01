import type { BossState, HouseDeco, NpcDef, PropDeco } from '../types';
import { drawMelchor } from './act2Renderer';
import type { DrawGlowFn, RenderState } from './types';
import { drawLunarCraftProp, groundContactShadow } from './lunarCraft';
import { drawChoirCableLashes, drawChoirLensEye, drawChoirOutro } from './lunarChoirStage';

const noopGlow: DrawGlowFn = () => {};

/**
 * Draws the sleeping Moon Child larva wrapped in pale linen with a soft silver crescent halo.
 * Canon rule: he is just a larva with a strange ear who dreams of the unsung half of the lullaby.
 */
export function drawMoonChildNpc(
  ctx: CanvasRenderingContext2D,
  npc: NpcDef,
  time: number,
  bobOffset = 0,
  localOrigin = false
): void {
  const breathe = Math.sin(time * 2.1 + npc.x * 0.01) * 1.6;
  ctx.save();
  if (!localOrigin) {
    ctx.translate(npc.x, npc.y + bobOffset);
    ctx.scale(npc.facing, 1);
  } else {
    ctx.translate(0, bobOffset);
  }

  // Faint crescent lunar halo behind head
  const haloGlow = ctx.createRadialGradient(0, -34, 4, 0, -34, 38);
  haloGlow.addColorStop(0, 'rgba(218, 238, 255, 0.34)');
  haloGlow.addColorStop(1, 'rgba(155, 200, 245, 0)');
  ctx.fillStyle = haloGlow;
  ctx.beginPath();
  ctx.arc(0, -34, 38, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(224, 240, 255, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -38, 12.5, Math.PI * 0.18, Math.PI * 1.25);
  ctx.stroke();

  // Linen swaddle body
  ctx.fillStyle = '#dde5f0';
  ctx.strokeStyle = '#1b2030';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, -18 + breathe * 0.5, 13, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft silver linen bands
  ctx.strokeStyle = '#9aa8c4';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-11, -18);
  ctx.quadraticCurveTo(0, -13, 11, -19);
  ctx.moveTo(-10, -10);
  ctx.quadraticCurveTo(0, -5, 10, -11);
  ctx.stroke();

  // A blanket woven in the east over the swaddle: ivory wool, a silver-thread hem and the
  // Común's crescent stitched where the heart beats
  ctx.fillStyle = '#c9d2e0';
  ctx.strokeStyle = '#8d9bb4';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-12.6, -14 + breathe * 0.5);
  ctx.quadraticCurveTo(0, -9 + breathe * 0.5, 12.6, -14 + breathe * 0.5);
  ctx.quadraticCurveTo(13, -2, 0, -0.4 + breathe * 0.5);
  ctx.quadraticCurveTo(-13, -2, -12.6, -14 + breathe * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(238, 244, 255, 0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-11.4, -12.6 + breathe * 0.5);
  ctx.quadraticCurveTo(0, -8 + breathe * 0.5, 11.4, -12.6 + breathe * 0.5);
  ctx.stroke();
  ctx.fillStyle = '#8fa2c0';
  ctx.beginPath();
  ctx.arc(0, -6.5 + breathe * 0.5, 3.2, 0, Math.PI * 2);
  ctx.arc(1.4, -7 + breathe * 0.5, 2.7, 0, Math.PI * 2, true);
  ctx.fill('evenodd');

  // Head & closed serene eyes
  ctx.fillStyle = '#edf3fa';
  ctx.beginPath();
  ctx.arc(0, -34 + breathe * 0.8, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tiny antennae twitching gently
  ctx.strokeStyle = '#6f7e9e';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-3, -43 + breathe);
  ctx.quadraticCurveTo(-7, -50 + breathe, -10, -49 + breathe);
  ctx.moveTo(3, -43 + breathe);
  ctx.quadraticCurveTo(7, -50 + breathe, 10, -49 + breathe);
  ctx.stroke();

  // Closed eyes
  ctx.strokeStyle = '#2d354a';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(-3.5, -34 + breathe * 0.8, 2.2, 0.2, Math.PI - 0.2);
  ctx.arc(3.5, -34 + breathe * 0.8, 2.2, 0.2, Math.PI - 0.2);
  ctx.stroke();

  ctx.restore();
}

/**
 * Renders Melchor's eastern lunar technological props using his signature armor palette:
 * ceramic ivory (#e9e4da), dark graphite (#1c1f2a), brushed copper/brass (#b5794a / #df9e5a),
 * dual crimson/silver vials (#ff4b5e / #f4f7fc), and cyan optical glass (#8fd4fa).
 */
export function drawLunarEastProp(
  ctx: CanvasRenderingContext2D,
  prop: PropDeco,
  time: number,
  options?: {
    moonChoirDefeated?: boolean;
    npcFlags?: Set<string>;
    collectedPickups?: Set<string>;
    player?: { x: number; y: number; active: boolean };
  },
  drawGlow: DrawGlowFn = noopGlow
): boolean {
  if (
    prop.kind === 'copperLantern' ||
    prop.kind === 'lunarMast' ||
    prop.kind === 'relayDish' ||
    prop.kind === 'controlConsole' ||
    prop.kind === 'condenserColumn'
  ) {
    return drawLunarCraftProp(ctx, prop, time, drawGlow, options?.player);
  }
  if (
    prop.kind !== 'silverWireReel' &&
    prop.kind !== 'silverSpool' &&
    prop.kind !== 'watchStepChime' &&
    prop.kind !== 'sunkenBoat' &&
    prop.kind !== 'silenceBowl' &&
    prop.kind !== 'brokenMoonProjector' &&
    prop.kind !== 'silverRopeScaffold' &&
    prop.kind !== 'draftingTable' &&
    prop.kind !== 'brassAstrolabe' &&
    prop.kind !== 'tubeLamp' &&
    prop.kind !== 'tuningReel' &&
    prop.kind !== 'vitrineCase' &&
    prop.kind !== 'lunarCableDrain' &&
    prop.kind !== 'lunarChalkMark'
  ) {
    return false;
  }

  // Note: worldRenderer.drawProp already applies translate(prop.x, prop.y) and scale(flip * s, s)
  ctx.save();

  if (prop.kind === 'silverWireReel') {
    // Armored graphite & brass winch frame holding a gleaming fiber-silver coil + geared flywheel
    // Ground shadow & anchor base bolts
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 30, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Recessed rotating copper spur gear behind drum
    const spin = time * 0.8 + prop.x * 0.01;
    ctx.save();
    ctx.translate(4, -36);
    ctx.rotate(spin);
    ctx.fillStyle = '#382a24';
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a0 = (i / 12) * Math.PI * 2;
      const a1 = ((i + 0.45) / 12) * Math.PI * 2;
      const a2 = ((i + 0.55) / 12) * Math.PI * 2;
      const rOut = 26;
      const rIn = 21;
      if (i === 0) ctx.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
      else ctx.lineTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
      ctx.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
      ctx.lineTo(Math.cos(a2) * rOut, Math.sin(a2) * rOut);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Stepped riveted stone & iron plinth
    const baseG = ctx.createLinearGradient(0, -11, 0, 0);
    baseG.addColorStop(0, '#2a3244');
    baseG.addColorStop(1, '#141925');
    ctx.fillStyle = baseG;
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2;
    ctx.fillRect(-28, -10, 56, 10);
    ctx.strokeRect(-28, -10, 56, 10);
    ctx.fillStyle = '#df9e5a';
    for (const bx of [-21, -7, 7, 21]) {
      ctx.beginPath();
      ctx.arc(bx, -5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Beveled brass A-frame struts with cross-tie
    ctx.strokeStyle = '#b5794a';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, -8);
    ctx.lineTo(-4, -62);
    ctx.lineTo(4, -62);
    ctx.lineTo(22, -8);
    ctx.stroke();
    ctx.strokeStyle = '#f2c07a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-20, -10);
    ctx.lineTo(-4, -60);
    ctx.stroke();

    // Shaded drum housing + wound fiber filaments
    const drumG = ctx.createRadialGradient(-6, -42, 4, 0, -36, 22);
    drumG.addColorStop(0, '#303b52');
    drumG.addColorStop(1, '#141a28');
    ctx.fillStyle = drumG;
    ctx.strokeStyle = '#e9e4da';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -36, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const pulse = 0.55 + Math.sin(time * 2.5 + prop.x * 0.02) * 0.25;
    for (let r = 6; r <= 18; r += 3.8) {
      ctx.strokeStyle = r >= 17 ? '#eef7ff' : `rgba(138, 212, 250, ${pulse + 0.18})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -36, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Small brass gauge hub with needle
    ctx.fillStyle = '#df9e5a';
    ctx.strokeStyle = '#141925';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -36, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Taut fiber cable trailing overhead with copper insulator bead
    ctx.strokeStyle = `rgba(165, 222, 255, ${0.46 + pulse * 0.22})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(14, -50);
    ctx.quadraticCurveTo(36, -104, 66, -150);
    ctx.stroke();
    ctx.fillStyle = '#df9e5a';
    ctx.beginPath();
    ctx.arc(27, -76, 2.8, 0, Math.PI * 2);
    ctx.fill();
    drawGlow(ctx, 'silver', 0, -36, 62, 0.22 + pulse * 0.16);
  } else if (prop.kind === 'silverSpool') {
    groundContactShadow(ctx, 22);
    ctx.fillStyle = '#252b3b';
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 1.8;
    ctx.fillRect(-18, -7, 36, 7);
    ctx.strokeRect(-18, -7, 36, 7);
    ctx.fillRect(-18, -38, 36, 7);
    ctx.strokeRect(-18, -38, 36, 7);
    ctx.fillStyle = '#d4e2f4';
    ctx.fillRect(-12, -31, 24, 24);
    ctx.strokeStyle = '#5c7292';
    ctx.lineWidth = 1.3;
    for (let y = -27; y <= -11; y += 4.5) {
      ctx.beginPath();
      ctx.moveTo(-12, y);
      ctx.lineTo(12, y);
      ctx.stroke();
    }
    // Glowing cyan end indicator
    ctx.fillStyle = '#8ad6ff';
    ctx.fillRect(-4, -36, 8, 3);
  } else if (prop.kind === 'watchStepChime') {
    groundContactShadow(ctx, 20);
    // Copper-and-steel acoustic tuning frame counting the 27 vigil steps
    const sway = Math.sin(time * 2.1 + prop.x * 0.02) * 0.08;
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(-18, -72);
    ctx.lineTo(18, -72);
    ctx.lineTo(18, 0);
    ctx.stroke();

    ctx.fillStyle = '#e9e4da';
    ctx.fillRect(-21, -76, 42, 6);
    ctx.fillStyle = '#1c1f2a';
    ctx.fillRect(-22, -6, 44, 6);

    ctx.save();
    ctx.translate(0, -70);
    ctx.rotate(sway);
    const heights = [28, 38, 24];
    const xs = [-9, 0, 9];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i === 1 ? '#e8f4ff' : '#a8c6e8';
      ctx.fillRect(xs[i] - 2.4, 4, 4.8, heights[i]);
      ctx.fillStyle = '#df9e5a';
      ctx.fillRect(xs[i] - 3, 2, 6, 3);
    }
    ctx.restore();
  } else if (prop.kind === 'draftingTable') {
    groundContactShadow(ctx, 44);
    // Cozy warm-lit brass engineering desk with glowing blueprint sheet & lens lamp
    ctx.strokeStyle = '#b5794a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-42, 0);
    ctx.lineTo(-34, -42);
    ctx.moveTo(42, 0);
    ctx.lineTo(34, -42);
    ctx.moveTo(-36, -14);
    ctx.lineTo(36, -14);
    ctx.stroke();

    // Angled dark slate tabletop with cyan blueprint sheet
    ctx.fillStyle = '#252936';
    ctx.strokeStyle = '#e9e4da';
    ctx.lineWidth = 2;
    ctx.fillRect(-48, -50, 96, 12);
    ctx.strokeRect(-48, -50, 96, 12);

    ctx.fillStyle = '#12324d';
    ctx.fillRect(-32, -56, 56, 8);
    ctx.strokeStyle = '#8ad6ff';
    ctx.lineWidth = 1;
    ctx.strokeRect(-32, -56, 56, 8);

    // Articulated brass tungsten desk lamp giving warm workshop contrast
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(32, -50);
    ctx.lineTo(40, -76);
    ctx.lineTo(18, -86);
    ctx.stroke();
    const glow = ctx.createRadialGradient(14, -76, 3, 14, -68, 52);
    glow.addColorStop(0, 'rgba(255, 208, 128, 0.72)');
    glow.addColorStop(1, 'rgba(255, 175, 85, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(14, -68, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd694';
    ctx.beginPath();
    ctx.arc(18, -84, 5, 0, Math.PI * 2);
    ctx.fill();
    drawGlow(ctx, 'amber', 16, -72, 118, 0.42);
    drawGlow(ctx, 'silver', -4, -54, 48, 0.18);
  } else if (prop.kind === 'brassAstrolabe') {
    groundContactShadow(ctx, 24);
    // Rotating interlocking ivory/brass telemetry instrument on stone pedestal
    ctx.fillStyle = '#1f2433';
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 2;
    ctx.fillRect(-20, -28, 40, 28);
    ctx.strokeRect(-20, -28, 40, 28);
    ctx.fillStyle = '#e9e4da';
    ctx.fillRect(-24, -34, 48, 6);

    ctx.save();
    ctx.translate(0, -68);
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.rotate(time * 0.7 + prop.x * 0.01);
    ctx.strokeStyle = '#dbe8fa';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 23, 9, 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(-time * 0.55);
    ctx.strokeStyle = '#8ad6ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 7, -0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawGlow(ctx, 'silver', 0, -68, 76, 0.26);
    drawGlow(ctx, 'amber', 0, -68, 42, 0.14);
  } else if (prop.kind === 'tubeLamp') {
    groundContactShadow(ctx, 12);
    // Tall dark-iron & glowing cyan/ivory glass vacuum-tube streetlamp
    ctx.fillStyle = '#1a1f2c';
    ctx.fillRect(-10, -8, 20, 8);
    ctx.strokeStyle = '#4c556a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(0, -138);
    ctx.lineTo(18, -138);
    ctx.stroke();
    // Brass cap
    ctx.fillStyle = '#df9e5a';
    ctx.fillRect(10, -138, 16, 6);
    // Glowing cyan/ivory glass filament cylinder
    const flick = 0.82 + Math.sin(time * 5.2 + prop.x * 0.03) * 0.12;
    ctx.fillStyle = `rgba(218, 242, 255, ${flick})`;
    ctx.fillRect(12, -132, 12, 28);
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(12, -132, 12, 28);
    ctx.fillStyle = `rgba(138, 218, 255, ${flick * 0.24})`;
    ctx.beginPath();
    ctx.arc(18, -118, 34, 0, Math.PI * 2);
    ctx.fill();
    drawGlow(ctx, 'silver', 18, -118, 128, 0.34 * flick);
    drawGlow(ctx, 'ivory', 18, -118, 48, 0.28 * flick);
  } else if (prop.kind === 'sunkenBoat') {
    const tilt = Math.sin(time * 1.4) * 0.025;
    ctx.rotate(tilt);
    ctx.fillStyle = '#2d2420';
    ctx.strokeStyle = '#9c7852';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-78, -22);
    ctx.quadraticCurveTo(-56, 8, 0, 10);
    ctx.quadraticCurveTo(56, 8, 82, -26);
    ctx.lineTo(66, -32);
    ctx.quadraticCurveTo(0, -14, -64, -30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4e3c30';
    ctx.fillRect(-32, -22, 64, 5);
    ctx.strokeStyle = '#c4a47c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-18, -16);
    ctx.lineTo(28, -58);
    ctx.stroke();

    // Brass pitch-lantern at prow
    const g = ctx.createRadialGradient(68, -36, 2, 68, -36, 32);
    g.addColorStop(0, 'rgba(195, 238, 244, 0.78)');
    g.addColorStop(1, 'rgba(195, 238, 244, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(68, -36, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#df9e5a';
    ctx.fillRect(64, -42, 8, 3);
    drawGlow(ctx, 'silver', 68, -36, 72, 0.34);
  } else if (prop.kind === 'silenceBowl') {
    // Ornate tripod stone-and-copper acoustic basin with relief filigree & suspended wooden striker mallet
    const revealed = Boolean(options?.npcFlags?.has('celda_bowl_revealed'));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 36, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Carved slate step plinth + clawed copper tripod feet
    ctx.fillStyle = '#1b222e';
    ctx.strokeStyle = '#7e8fa8';
    ctx.lineWidth = 1.8;
    ctx.fillRect(-32, -8, 64, 8);
    ctx.strokeRect(-32, -8, 64, 8);
    for (const fx of [-22, 0, 22]) {
      ctx.fillStyle = '#b5794a';
      ctx.beginPath();
      ctx.arc(fx, -9, 5, Math.PI, 0);
      ctx.fill();
    }

    // Fluted acoustic basin with gradient shading & crescent engraving
    const bowlG = ctx.createLinearGradient(-34, -28, 34, -8);
    bowlG.addColorStop(0, '#364454');
    bowlG.addColorStop(0.45, '#1d2532');
    bowlG.addColorStop(1, '#121822');
    ctx.fillStyle = bowlG;
    ctx.strokeStyle = revealed ? '#ffe49e' : '#df9e5a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-36, -28);
    ctx.quadraticCurveTo(-30, -8, -16, -8);
    ctx.lineTo(16, -8);
    ctx.quadraticCurveTo(30, -8, 36, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Decorative crescent band along the basin belly
    ctx.strokeStyle = 'rgba(223, 158, 90, 0.55)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-26, -18);
    ctx.quadraticCurveTo(0, -12, 26, -18);
    ctx.stroke();

    // Luminous cyan harmonic liquid + concentric shimmering ripples
    const liqG = ctx.createRadialGradient(0, -28, 2, 0, -28, 30);
    liqG.addColorStop(0, revealed ? 'rgba(232, 252, 255, 0.94)' : 'rgba(176, 240, 250, 0.82)');
    liqG.addColorStop(1, 'rgba(72, 162, 188, 0.68)');
    ctx.fillStyle = liqG;
    ctx.beginPath();
    ctx.ellipse(0, -28, 31, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e9f6ff';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    for (let k = 0; k < 3; k++) {
      const rip = 5 + ((time * (revealed ? 15 : 10) + k * 8) % 24);
      ctx.strokeStyle = `rgba(228, 252, 255, ${Math.max(0, 1 - rip / 29) * 0.78})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, -28, rip, rip * 0.23, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Miniature curved bronze striker stand & resting felt mallet beside the bowl
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-36, -8);
    ctx.lineTo(-42, -40);
    ctx.quadraticCurveTo(-36, -46, -28, -40);
    ctx.stroke();
    const malletSway = Math.sin(time * (revealed ? 4.2 : 1.5)) * 0.08;
    ctx.save();
    ctx.translate(-30, -40);
    ctx.rotate(malletSway);
    ctx.strokeStyle = '#8b5e3c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 18);
    ctx.stroke();
    ctx.fillStyle = '#e9e4da';
    ctx.beginPath();
    ctx.arc(0, 19, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawGlow(ctx, revealed ? 'ivory' : 'silver', 0, -28, revealed ? 132 : 76, revealed ? 0.46 : 0.26);
  } else if (prop.kind === 'brokenMoonProjector') {
    groundContactShadow(ctx, 64);
    const broken = Boolean(options?.moonChoirDefeated);
    // Heavy ivory-and-copper armored observatory projector pedestal matching Melchor's tech
    ctx.fillStyle = '#1f2636';
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2.6;
    ctx.fillRect(-62, -28, 124, 28);
    ctx.strokeRect(-62, -28, 124, 28);

    // Ceramic ivory buttress legs + copper collar
    ctx.fillStyle = '#e9e4da';
    ctx.strokeStyle = '#252a38';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-42, -28);
    ctx.lineTo(-22, -104);
    ctx.lineTo(22, -104);
    ctx.lineTo(42, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dual crimson & silver fuel vials mounted straight onto the central pedestal
    ctx.fillStyle = broken ? '#4a232b' : '#ff4b5e';
    ctx.fillRect(-26, -78, 8, 34);
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-26, -78, 8, 34);
    ctx.fillStyle = broken ? '#3a4254' : '#f4f7fc';
    ctx.fillRect(18, -78, 8, 34);
    ctx.strokeRect(18, -78, 8, 34);

    // Main concave silver mirror gimbal ring
    ctx.save();
    ctx.translate(0, -138);
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.fillStyle = broken ? '#101624' : '#d8ecff';
    ctx.fill();
    ctx.strokeStyle = broken ? '#5b6884' : '#f4faff';
    ctx.lineWidth = 3;
    ctx.stroke();

    if (broken) {
      // Cracked glass lines — Melchor will NOT repair it in Act 2
      ctx.strokeStyle = '#9bb6d9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-26, -18);
      ctx.lineTo(4, -2);
      ctx.lineTo(30, 18);
      ctx.moveTo(4, -2);
      ctx.lineTo(-12, 30);
      ctx.moveTo(4, -2);
      ctx.lineTo(22, -26);
      ctx.stroke();
    } else {
      const beam = ctx.createRadialGradient(0, -120, 14, 0, -140, 260);
      beam.addColorStop(0, 'rgba(220, 240, 255, 0.28)');
      beam.addColorStop(1, 'rgba(150, 198, 248, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.arc(0, -120, 260, 0, Math.PI * 2);
      ctx.fill();
      drawGlow(ctx, 'silver', 0, 0, 180, 0.36);
      drawGlow(ctx, 'ivory', 0, 0, 96, 0.28);
    }
    ctx.restore();
    if (!broken) {
      drawGlow(ctx, 'crimson', -22, -62, 34, 0.24);
      drawGlow(ctx, 'silver', 22, -62, 34, 0.24);
    }
  } else if (prop.kind === 'silverRopeScaffold') {
    groundContactShadow(ctx, 26);
    // Tall armored hydraulic cable tower where Melchor climbs during Phase 2 ("Coda")
    ctx.fillStyle = '#1e2432';
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 2.4;
    ctx.fillRect(-24, -18, 48, 18);
    ctx.strokeRect(-24, -18, 48, 18);

    ctx.strokeStyle = '#8b96ad';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-18, -14);
    ctx.lineTo(-12, -278);
    ctx.moveTo(18, -14);
    ctx.lineTo(12, -278);
    ctx.stroke();

    // Copper rung crossbars + glowing beacon tip
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2.4;
    for (let y = -40; y >= -260; y -= 36) {
      ctx.beginPath();
      ctx.moveTo(-16, y);
      ctx.lineTo(16, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#92d8ff';
    ctx.beginPath();
    ctx.arc(0, -284, 5, 0, Math.PI * 2);
    ctx.fill();
    drawGlow(ctx, 'silver', 0, -284, 48, 0.3);
  } else if (prop.kind === 'tuningReel') {
    const order = prop.orderIndex ?? 1;
    const tuned =
      (order === 1 && Boolean(options?.npcFlags?.has('taller_reel_1_done'))) ||
      (order === 2 && Boolean(options?.npcFlags?.has('taller_reel_2_done'))) ||
      Boolean(options?.npcFlags?.has('taller_vitrine_open'));
    const pulse = 0.6 + Math.sin(time * (tuned ? 6.2 : 2.1) + order) * 0.22;
    const forkVib = tuned ? Math.sin(time * 48 + order) * 2.2 : 0;

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 32, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Copper floor conduit snake leading rightward toward vitrine
    ctx.strokeStyle = tuned ? 'rgba(255, 224, 138, 0.72)' : 'rgba(130, 188, 228, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(22, -4);
    ctx.quadraticCurveTo(36, -3, 44, 0);
    ctx.stroke();

    // Geared copper flywheel rotating gently behind the reel drum
    ctx.save();
    ctx.translate(4, -40);
    ctx.rotate(tuned ? time * 2.4 : Math.sin(time * 0.7 + order) * 0.15);
    ctx.fillStyle = '#2d2522';
    ctx.strokeStyle = tuned ? '#ffd97a' : '#a87042';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a0 = (i / 10) * Math.PI * 2;
      const a1 = ((i + 0.45) / 10) * Math.PI * 2;
      const a2 = ((i + 0.55) / 10) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a0) * 19, Math.sin(a0) * 19);
      else ctx.lineTo(Math.cos(a0) * 19, Math.sin(a0) * 19);
      ctx.lineTo(Math.cos(a1) * 24, Math.sin(a1) * 24);
      ctx.lineTo(Math.cos(a2) * 24, Math.sin(a2) * 24);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Stepped stone & brass pedestal housing with recessed integrated Roman nameplate
    const pedG = ctx.createLinearGradient(0, -18, 0, 0);
    pedG.addColorStop(0, '#273044');
    pedG.addColorStop(1, '#121722');
    ctx.fillStyle = pedG;
    ctx.strokeStyle = tuned ? '#ffd97a' : '#c98c52';
    ctx.lineWidth = 2.2;
    ctx.fillRect(-28, -16, 56, 16);
    ctx.strokeRect(-28, -16, 56, 16);

    // Beveled brass A-frame struts + center crossbeam
    ctx.strokeStyle = tuned ? '#f6d483' : '#9c6a42';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(-21, -16);
    ctx.lineTo(-6, -62);
    ctx.lineTo(6, -62);
    ctx.lineTo(21, -16);
    ctx.stroke();

    // Vibrating silver tuning fork caliper mounted on the left upright
    ctx.strokeStyle = tuned ? '#e8f7ff' : '#98b4d0';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-22, -16);
    ctx.lineTo(-22, -40);
    ctx.moveTo(-25 + forkVib, -40);
    ctx.lineTo(-25 + forkVib * 1.4, -60);
    ctx.moveTo(-19 - forkVib, -40);
    ctx.lineTo(-19 - forkVib * 1.4, -60);
    ctx.stroke();
    if (tuned) {
      ctx.strokeStyle = 'rgba(224, 248, 255, 0.52)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(-22, -52, 8 + ((time * 18) % 10), -Math.PI * 0.8, Math.PI * 0.8);
      ctx.stroke();
    }

    // Resonant tuning cylinder drum with 3D shaded rim
    const drumG = ctx.createRadialGradient(-5, -45, 3, 0, -40, 20);
    drumG.addColorStop(0, tuned ? '#385270' : '#252d3e');
    drumG.addColorStop(1, '#131824');
    ctx.fillStyle = drumG;
    ctx.strokeStyle = tuned ? '#fff0b8' : '#e9e4da';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -40, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Concentric wound silver filaments & spinning phase indicator
    ctx.strokeStyle = tuned ? `rgba(255, 224, 138, ${pulse + 0.25})` : `rgba(142, 208, 248, ${pulse * 0.8})`;
    ctx.lineWidth = 1.6;
    for (const r of [6, 10.5, 14.8]) {
      ctx.beginPath();
      ctx.arc(0, -40, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = tuned ? '#ffd97a' : '#8fd4fa';
    ctx.beginPath();
    ctx.arc(0, -40, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Integrated brass nameplate cleanly mounted onto front pedestal (never floating bare text!)
    ctx.fillStyle = tuned ? '#42331b' : '#161b26';
    ctx.strokeStyle = tuned ? '#ffd97a' : '#b5794a';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-15, -14, 30, 12);
    ctx.strokeRect(-15, -14, 30, 12);
    const numeral = order === 1 ? 'I' : order === 2 ? 'II' : 'III';
    ctx.fillStyle = tuned ? '#ffe9a8' : 'rgba(232, 240, 252, 0.86)';
    ctx.font = '700 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(numeral, 0, -7.5);

    if (tuned) {
      drawGlow(ctx, 'amber', 0, -40, 78, 0.38);
      drawGlow(ctx, 'silver', 0, -40, 44, 0.32);
    } else {
      drawGlow(ctx, 'silver', 0, -40, 48, 0.16);
    }
  } else if (prop.kind === 'vitrineCase') {
    const open =
      Boolean(options?.npcFlags?.has('taller_vitrine_open')) ||
      Boolean(options?.collectedPickups?.has('pickup_vessel_taller'));
    const lit1 = Boolean(options?.npcFlags?.has('taller_reel_1_done'));
    const lit2 = Boolean(options?.npcFlags?.has('taller_reel_2_done'));
    const lit3 = open;

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 44, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ornate claw-footed dark bronze & basalt cabinet pedestal
    const pedG = ctx.createLinearGradient(0, -28, 0, 0);
    pedG.addColorStop(0, '#273044');
    pedG.addColorStop(1, '#121622');
    ctx.fillStyle = pedG;
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2.2;
    ctx.fillRect(-36, -26, 72, 24);
    ctx.strokeRect(-36, -26, 72, 24);
    // Bronze claw feet
    ctx.fillStyle = '#c98c52';
    for (const fx of [-36, 26]) {
      ctx.fillRect(fx, -6, 10, 6);
    }
    // Moulded ivory stone plinth ledge & velvet cushion
    ctx.fillStyle = '#e4dfd4';
    ctx.strokeStyle = '#252c3f';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-40, -32, 80, 6);
    ctx.strokeRect(-40, -32, 80, 6);
    ctx.fillStyle = '#3a1a28';
    ctx.beginPath();
    ctx.ellipse(0, -32, 24, 5, 0, Math.PI, 0);
    ctx.fill();

    // Visible curled relic vessel silhouette glowing inside when still sealed
    if (!Boolean(options?.collectedPickups?.has('pickup_vessel_taller'))) {
      const floatY = -58 + Math.sin(time * 2.6) * 2.4;
      ctx.strokeStyle = open ? 'rgba(255, 224, 148, 0.85)' : 'rgba(182, 228, 255, 0.65)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, floatY, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = open ? '#ffe6a0' : '#a8dcff';
      ctx.beginPath();
      ctx.arc(0, floatY, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!open) {
      // Riveted vertical brass frame pillars flanking the frosted dome
      ctx.fillStyle = '#9c6a42';
      ctx.fillRect(-30, -84, 5, 52);
      ctx.fillRect(25, -84, 5, 52);

      // Luminous curved glass dome with vertical specular reflection streaks
      const glassG = ctx.createLinearGradient(-28, -104, 28, -32);
      glassG.addColorStop(0, 'rgba(182, 228, 255, 0.28)');
      glassG.addColorStop(0.45, 'rgba(235, 248, 255, 0.09)');
      glassG.addColorStop(1, 'rgba(116, 186, 234, 0.26)');
      ctx.fillStyle = glassG;
      ctx.strokeStyle = 'rgba(222, 244, 255, 0.84)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-28, -32);
      ctx.lineTo(-28, -82);
      ctx.quadraticCurveTo(0, -118, 28, -82);
      ctx.lineTo(28, -32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glint streaks + top brass finial knob
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-18, -78);
      ctx.lineTo(-9, -42);
      ctx.moveTo(14, -76);
      ctx.lineTo(18, -50);
      ctx.stroke();
      ctx.fillStyle = '#df9e5a';
      ctx.beginPath();
      ctx.arc(0, -103, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Three physical sliding brass lock tumblers across the front collar
      for (let i = 0; i < 3; i++) {
        const lit = i === 0 ? lit1 : i === 1 ? lit2 : lit3;
        const tx = -18 + i * 18;
        ctx.fillStyle = '#141925';
        ctx.strokeStyle = '#9c6a42';
        ctx.lineWidth = 1.2;
        ctx.fillRect(tx - 5, -22, 10, 14);
        ctx.strokeRect(tx - 5, -22, 10, 14);
        // Tumbler bolt slides downward when tuned!
        ctx.fillStyle = lit ? '#ffd97a' : '#4a556e';
        ctx.fillRect(tx - 3, lit ? -14 : -24, 6, 8);
        if (lit) {
          drawGlow(ctx, 'amber', tx, -12, 18, 0.35);
        }
      }
      drawGlow(ctx, 'silver', 0, -64, 72, 0.26);
    } else {
      // Hinged open glass dome lifted upward on twin brass struts + warm amber bath
      ctx.strokeStyle = '#df9e5a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-28, -32);
      ctx.lineTo(-28, -94);
      ctx.moveTo(28, -32);
      ctx.lineTo(28, -94);
      ctx.stroke();
      ctx.fillStyle = 'rgba(218, 240, 255, 0.14)';
      ctx.strokeStyle = 'rgba(255, 224, 152, 0.68)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-28, -94);
      ctx.quadraticCurveTo(0, -130, 28, -94);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = '#ffd97a';
        ctx.fillRect(-18 + i * 18 - 3, -14, 6, 8);
      }
      drawGlow(ctx, 'amber', 0, -60, 96, 0.3);
    }
  } else if (prop.kind === 'lunarCableDrain') {
    // Riveted cast-iron & verdigris bulkhead sluice draining braided silver fiber bundles into wet water ripples
    const hoodG = ctx.createLinearGradient(-34, -158, 34, -132);
    hoodG.addColorStop(0, '#2a3346');
    hoodG.addColorStop(1, '#141925');
    ctx.fillStyle = hoodG;
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 2.2;
    ctx.fillRect(-34, -154, 68, 24);
    ctx.strokeRect(-34, -154, 68, 24);

    // Brass corner rivets & louvered storm grate inside recessed bore
    ctx.fillStyle = '#df9e5a';
    for (const rx of [-28, 28]) {
      for (const ry of [-148, -136]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#0c101b';
    ctx.strokeStyle = '#6f809b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -138, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(130, 152, 182, 0.48)';
    ctx.lineWidth = 1.6;
    for (let gy = -150; gy <= -126; gy += 6) {
      ctx.beginPath();
      ctx.moveTo(-14, gy);
      ctx.lineTo(14, gy);
      ctx.stroke();
    }

    // Wet water ripples at drain foot
    for (let r = 0; r < 2; r++) {
      const rp = ((time * 0.65 + r * 0.5) % 1);
      ctx.strokeStyle = `rgba(142, 224, 240, ${(1 - rp) * 0.38})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, -2, 12 + rp * 26, 3 + rp * 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const sway = Math.sin(time * 1.9 + prop.x * 0.02) * 5;
    const cables = [-14, -5, 4, 13];
    for (let i = 0; i < cables.length; i++) {
      const cx0 = cables[i];
      const len = i === 1 ? 136 : i === 2 ? 124 : 146;
      const tipX = cx0 + sway + (i - 1.5) * 10;
      const tipY = -136 + len;
      ctx.strokeStyle = i % 2 === 0 ? '#7f98b8' : '#d6e8ff';
      ctx.lineWidth = i % 2 === 0 ? 4.4 : 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx0, -136);
      ctx.bezierCurveTo(cx0 + sway * 0.5, -90, cx0 - sway * 0.8 + (i - 1.5) * 6, -52, tipX, tipY);
      ctx.stroke();
      // Copper clamp collar mid-bundle
      ctx.fillStyle = '#b5794a';
      ctx.fillRect(cx0 - 3, -98, 6, 4);
    }

    // Dripping condensation bead
    const dropT = (time * 0.85 + prop.x * 0.03) % 1;
    ctx.fillStyle = `rgba(176, 236, 255, ${(1 - dropT) * 0.72})`;
    ctx.beginPath();
    ctx.arc(-4 + sway * 0.5, -24 + dropT * 22, 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Cold electric corona spark at frayed ends
    const spark = Math.sin(time * 7.4 + prop.x) > 0.65;
    if (spark) {
      drawGlow(ctx, 'silver', 6 + sway, -12, 48, 0.48);
      ctx.strokeStyle = '#e8f7ff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-2 + sway, -16);
      ctx.lineTo(10 + sway, -8);
      ctx.lineTo(4 + sway, -2);
      ctx.stroke();
    }
  } else if (prop.kind === 'lunarChalkMark') {
    // Weathered slate & tarnished-brass engineering bench tablet with parabolic schematic & chalk tallies
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 28, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Low iron tripod legs supporting angled slate plaque
    ctx.strokeStyle = '#8b6a46';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(-14, -18);
    ctx.moveTo(20, 0);
    ctx.lineTo(14, -18);
    ctx.stroke();

    ctx.fillStyle = '#141d29';
    ctx.strokeStyle = '#b5794a';
    ctx.lineWidth = 2;
    ctx.fillRect(-26, -46, 52, 30);
    ctx.strokeRect(-26, -46, 52, 30);

    // Chalk parabolic curve + tally group + pointing arrow etched on slate
    ctx.strokeStyle = 'rgba(220, 238, 255, 0.78)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-12, -31, 9, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    // Tally marks (||||/)
    for (let t = 0; t < 4; t++) {
      ctx.beginPath();
      ctx.moveTo(2 + t * 3.5, -39);
      ctx.lineTo(2 + t * 3.5, -31);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(14, -38);
    ctx.stroke();
    // Small chalk arrow toward observatory
    ctx.strokeStyle = 'rgba(255, 224, 152, 0.75)';
    ctx.beginPath();
    ctx.moveTo(-14, -22);
    ctx.lineTo(14, -22);
    ctx.lineTo(8, -26);
    ctx.moveTo(14, -22);
    ctx.lineTo(8, -18);
    ctx.stroke();
  }

  ctx.restore();
  return true;
}

export function drawLunarEastHouse(
  ctx: CanvasRenderingContext2D,
  h: HouseDeco,
  time: number,
  drawGlow: DrawGlowFn = noopGlow
): boolean {
  if (
    h.variant !== 'moonWorkshop' &&
    h.variant !== 'moonCell' &&
    h.variant !== 'dockShack' &&
    h.variant !== 'moonWindingTower'
  ) {
    return false;
  }

  ctx.save();
  if (h.variant === 'moonWorkshop') {
    // Armored ivory/graphite/copper optical workshop facade with rotating iris & warm doorway glow
    ctx.fillStyle = '#1c2231';
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2.6;
    ctx.fillRect(h.x, h.y - h.h, h.w, h.h);
    ctx.strokeRect(h.x, h.y - h.h, h.w, h.h);

    // Ceramic ivory vertical armor pilasters
    ctx.fillStyle = '#d9d3c8';
    ctx.fillRect(h.x + 8, h.y - h.h + 8, 16, h.h - 16);
    ctx.fillRect(h.x + h.w - 24, h.y - h.h + 8, 16, h.h - 16);

    // Arched brass observatory roof
    ctx.fillStyle = '#252c40';
    ctx.beginPath();
    ctx.moveTo(h.x - 16, h.y - h.h);
    ctx.quadraticCurveTo(h.x + h.w / 2, h.y - h.h - 76, h.x + h.w + 16, h.y - h.h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing amber workshop window contrasting cold lunar sky
    const winX = h.x + 56;
    const winY = h.y - 142;
    ctx.fillStyle = 'rgba(255, 198, 118, 0.34)';
    ctx.fillRect(winX, winY, 52, 48);
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2;
    ctx.strokeRect(winX, winY, 52, 48);
    ctx.fillStyle = 'rgba(255, 198, 118, 0.34)';
    ctx.fillRect(h.x + h.w - 108, winY, 52, 48);
    ctx.strokeRect(h.x + h.w - 108, winY, 52, 48);

    // Rotating oculus moon aperture window above door
    const ox = h.x + h.w / 2;
    const oy = h.y - h.h + 52;
    const pulse = 0.68 + Math.sin(time * 2.1) * 0.14;
    ctx.fillStyle = `rgba(148, 220, 255, ${pulse * 0.42})`;
    ctx.strokeStyle = '#e9e4da';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(ox, oy, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(time * 0.45);
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.moveTo(-26, 0);
    ctx.lineTo(26, 0);
    ctx.moveTo(0, -26);
    ctx.lineTo(0, 26);
    ctx.stroke();
    ctx.restore();

    // Armored arched doorway spilling warm workshop amber
    const dx = h.doorX ?? h.x + h.w / 2;
    const dg = ctx.createLinearGradient(dx, h.y - 100, dx, h.y);
    dg.addColorStop(0, '#3a2414');
    dg.addColorStop(1, '#0c0f18');
    ctx.fillStyle = dg;
    ctx.strokeStyle = '#e9e4da';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(dx, h.y - 78, 36, Math.PI, 0);
    ctx.lineTo(dx + 36, h.y);
    ctx.lineTo(dx - 36, h.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawGlow(ctx, 'amber', winX + 26, winY + 24, 72, 0.24);
    drawGlow(ctx, 'amber', h.x + h.w - 82, winY + 24, 72, 0.24);
    drawGlow(ctx, 'silver', ox, oy, 72, 0.22);
  } else if (h.variant === 'moonCell') {
    // Rich 2.5D lunar residential workshop facade: ashlar masonry courses, curved standing-seam copper roof,
    // verdigris patina, shuttered recessed windows with interior curtains, wall conduit & swinging bracket lamp
    const sideDepth = 24;
    const roofPeakOffset = 34;

    // Ground cast shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
    ctx.beginPath();
    ctx.ellipse(h.x + h.w * 0.5 + 8, h.y + 2, h.w * 0.56, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Receding 2.5D shaded side wall with masonry courses & conduit pipe
    const sideG = ctx.createLinearGradient(h.x + h.w, h.y - h.h, h.x + h.w + sideDepth, h.y);
    sideG.addColorStop(0, '#121826');
    sideG.addColorStop(1, '#090d16');
    ctx.fillStyle = sideG;
    ctx.beginPath();
    ctx.moveTo(h.x + h.w, h.y);
    ctx.lineTo(h.x + h.w + sideDepth, h.y - 10);
    ctx.lineTo(h.x + h.w + sideDepth, h.y - h.h + 12);
    ctx.lineTo(h.x + h.w, h.y - h.h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(182, 200, 224, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Side pipe + rosette vent
    ctx.strokeStyle = '#7e5838';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(h.x + h.w + 10, h.y - 12);
    ctx.lineTo(h.x + h.w + 10, h.y - h.h + 26);
    ctx.stroke();

    // Main shaded graphite ashlar facade
    const wallG = ctx.createLinearGradient(h.x, h.y - h.h, h.x, h.y);
    wallG.addColorStop(0, '#1f273a');
    wallG.addColorStop(0.65, '#171d2c');
    wallG.addColorStop(1, '#111622');
    ctx.fillStyle = wallG;
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 2.4;
    ctx.fillRect(h.x, h.y - h.h, h.w, h.h);
    ctx.strokeRect(h.x, h.y - h.h, h.w, h.h);

    // Subtle horizontal stone ashlar courses & staggered vertical joints
    ctx.strokeStyle = 'rgba(130, 152, 186, 0.14)';
    ctx.lineWidth = 1.1;
    let rowIdx = 0;
    for (let cy = h.y - 34; cy > h.y - h.h + 14; cy -= 22) {
      ctx.beginPath();
      ctx.moveTo(h.x + 12, cy);
      ctx.lineTo(h.x + h.w - 12, cy);
      ctx.stroke();
      const shift = (rowIdx % 2) * 26;
      for (let cx = h.x + 32 + shift; cx < h.x + h.w - 20; cx += 52) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx, Math.min(h.y - 26, cy + 22));
        ctx.stroke();
      }
      rowIdx++;
    }

    // Dressed stone plinth base with frost/verdigris base dampness
    const plinthG = ctx.createLinearGradient(h.x, h.y - 28, h.x, h.y);
    plinthG.addColorStop(0, '#2c354a');
    plinthG.addColorStop(1, '#1a2430');
    ctx.fillStyle = plinthG;
    ctx.fillRect(h.x - 5, h.y - 28, h.w + 10, 28);
    ctx.strokeStyle = '#7b8aa3';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(h.x - 5, h.y - 28, h.w + 10, 28);
    ctx.fillStyle = 'rgba(64, 128, 126, 0.18)';
    ctx.fillRect(h.x - 4, h.y - 11, h.w + 8, 11);

    // Corner ceramic-ivory pilasters with horizontal bronze collar bands
    for (const px of [h.x + 6, h.x + h.w - 16]) {
      ctx.fillStyle = 'rgba(233, 228, 218, 0.28)';
      ctx.fillRect(px, h.y - h.h + 10, 10, h.h - 38);
      ctx.fillStyle = '#b5794a';
      ctx.fillRect(px - 1, h.y - h.h + 10, 12, 4);
      ctx.fillRect(px - 1, h.y - 34, 12, 4);
    }

    // Exterior copper pressure pipe + analog dial gauge mounted beside door/windows
    const pipeX = h.x + 22;
    ctx.strokeStyle = '#9e6a3e';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(pipeX, h.y - 28);
    ctx.lineTo(pipeX, h.y - h.h + 30);
    ctx.lineTo(h.x + h.w - 22, h.y - h.h + 30);
    ctx.stroke();
    ctx.fillStyle = '#d9e8f6';
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(pipeX, h.y - 84, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#1b2232';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pipeX, h.y - 84);
    ctx.lineTo(pipeX + 4, h.y - 88);
    ctx.stroke();

    // Cold vapor chimney / brass vent pipe with cowl & steam puffs
    const ventX = h.x + h.w - 44;
    const ventTop = h.y - h.h - 54;
    ctx.fillStyle = '#2b3448';
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 1.8;
    ctx.fillRect(ventX, ventTop, 16, 42);
    ctx.strokeRect(ventX, ventTop, 16, 42);
    ctx.fillStyle = '#df9e5a';
    ctx.fillRect(ventX - 4, ventTop - 5, 24, 6);
    for (let k = 0; k < 3; k++) {
      const p = (time * 0.42 + k * 0.33 + h.x * 0.002) % 1;
      const sx = ventX + 8 + Math.sin(time * 1.4 + k * 2) * (6 + p * 12);
      const sy = ventTop - 10 - p * 46;
      ctx.fillStyle = `rgba(210, 232, 250, ${(1 - p) * 0.24})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 6 + p * 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sloped oxidized-copper standing-seam roof with curved eaves, verdigris highlights & eave brackets
    const roofG = ctx.createLinearGradient(h.x, h.y - h.h - roofPeakOffset, h.x, h.y - h.h + 4);
    roofG.addColorStop(0, '#3a6d6c');
    roofG.addColorStop(0.45, '#243a44');
    roofG.addColorStop(1, '#16222c');
    ctx.fillStyle = roofG;
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(h.x - 16, h.y - h.h + 4);
    ctx.quadraticCurveTo(h.x + 8, h.y - h.h - 14, h.x + 14, h.y - h.h - roofPeakOffset);
    ctx.lineTo(h.x + h.w + 18, h.y - h.h - 16);
    ctx.lineTo(h.x + h.w + 26, h.y - h.h + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Standing seams ribs across the copper roof
    ctx.strokeStyle = 'rgba(223, 158, 90, 0.45)';
    ctx.lineWidth = 1.6;
    const seamCount = Math.max(3, Math.floor(h.w / 34));
    for (let s = 1; s < seamCount; s++) {
      const u = s / seamCount;
      const topX = h.x + 14 + u * (h.w + 4);
      const topY = h.y - h.h - roofPeakOffset + u * 18;
      const botX = h.x - 10 + u * (h.w + 30);
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.lineTo(botX, h.y - h.h + 4);
      ctx.stroke();
    }
    // Under-eave decorative brackets
    ctx.fillStyle = '#9c6a42';
    for (let bx = h.x + 18; bx < h.x + h.w - 14; bx += 42) {
      ctx.fillRect(bx, h.y - h.h + 4, 5, 9);
    }

    // Recessed warm amber shuttered windows with interior curtain/tool silhouette & sills
    const cols = Math.max(1, Math.min(3, Math.floor((h.w - 46) / 72)));
    const winW = 32;
    const winH = 42;
    for (let c = 0; c < cols; c++) {
      const wx = h.x + ((c + 1) * h.w) / (cols + 1) - winW * 0.5;
      const wy = h.y - h.h + 46;
      const lit = (Math.floor(h.x) + c) % 3 !== 0;

      // Louvered side shutters
      ctx.fillStyle = '#1e2c36';
      ctx.strokeStyle = '#6f829a';
      ctx.lineWidth = 1.1;
      ctx.fillRect(wx - 9, wy + 2, 8, winH - 4);
      ctx.strokeRect(wx - 9, wy + 2, 8, winH - 4);
      ctx.fillRect(wx + winW + 1, wy + 2, 8, winH - 4);
      ctx.strokeRect(wx + winW + 1, wy + 2, 8, winH - 4);

      // Arched top window glass with interior depth
      if (lit) {
        const wg = ctx.createRadialGradient(wx + winW * 0.5, wy + winH * 0.45, 2, wx + winW * 0.5, wy + winH * 0.5, 28);
        wg.addColorStop(0, 'rgba(255, 224, 152, 0.72)');
        wg.addColorStop(1, 'rgba(218, 134, 62, 0.25)');
        ctx.fillStyle = wg;
      } else {
        ctx.fillStyle = '#0d1320';
      }
      ctx.fillRect(wx, wy, winW, winH);
      // Subtle interior curtain/spool silhouette inside lit window
      if (lit) {
        ctx.fillStyle = 'rgba(34, 22, 18, 0.45)';
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.quadraticCurveTo(wx + 9, wy + winH * 0.55, wx, wy + winH);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = lit ? '#df9e5a' : '#4a556a';
      ctx.lineWidth = 2;
      ctx.strokeRect(wx, wy, winW, winH);

      // Mullion cross + stone sill
      ctx.strokeStyle = '#1c2231';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx + winW * 0.5, wy);
      ctx.lineTo(wx + winW * 0.5, wy + winH);
      ctx.moveTo(wx, wy + winH * 0.5);
      ctx.lineTo(wx + winW, wy + winH * 0.5);
      ctx.stroke();
      ctx.fillStyle = '#4f5d74';
      ctx.fillRect(wx - 4, wy + winH, winW + 8, 5);
      if (lit) {
        drawGlow(ctx, 'amber', wx + winW * 0.5, wy + winH * 0.5, 64, 0.26);
      }
    }

    // Swinging wall-mounted lunar tube-lamp lantern on the left corner
    const lampSway = Math.sin(time * 1.9 + h.x * 0.02) * 0.14;
    ctx.strokeStyle = '#b5794a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(h.x, h.y - h.h + 52);
    ctx.lineTo(h.x - 16, h.y - h.h + 52);
    ctx.stroke();
    ctx.save();
    ctx.translate(h.x - 16, h.y - h.h + 52);
    ctx.rotate(lampSway);
    ctx.fillStyle = '#df9e5a';
    ctx.fillRect(-4, 0, 8, 4);
    ctx.fillStyle = '#ccecff';
    ctx.fillRect(-3.5, 4, 7, 12);
    ctx.strokeStyle = '#252c3f';
    ctx.lineWidth = 1;
    ctx.strokeRect(-3.5, 4, 7, 12);
    ctx.restore();
    drawGlow(ctx, 'silver', h.x - 16, h.y - h.h + 62, 46, 0.28);

    // Ornate arched door at ground level with transom glow & brass handle
    if (h.doorX !== undefined || h.w >= 150) {
      const dx = h.doorX ?? h.x + h.w * 0.5;
      ctx.fillStyle = '#262f42';
      ctx.fillRect(dx - 23, h.y - 6, 46, 6);
      ctx.fillStyle = '#0d121f';
      ctx.strokeStyle = '#c98c52';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(dx, h.y - 54, 18, Math.PI, 0);
      ctx.lineTo(dx + 18, h.y - 6);
      ctx.lineTo(dx - 18, h.y - 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Iron strap hinges & brass ring pull
      ctx.fillStyle = '#df9e5a';
      ctx.beginPath();
      ctx.arc(dx + 11, h.y - 32, 2.5, 0, Math.PI * 2);
      ctx.fill();
      drawGlow(ctx, 'silver', dx, h.y - 66, 36, 0.22);
    }

    // Diagonal silver service cables draped across facade
    ctx.strokeStyle = 'rgba(176, 218, 250, 0.44)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(h.x, h.y - h.h + 24);
    ctx.quadraticCurveTo(h.x + h.w * 0.5, h.y - h.h + 52, h.x + h.w, h.y - h.h + 18);
    ctx.stroke();
  } else if (h.variant === 'moonWindingTower') {
    // Cylindrical 2.5D lunar winding tower with curved foreshortened copper bands, catwalk balcony,
    // exposed upper rotating winch bay, ribbed cupola dome & spinning signal vane
    const cx = h.x + h.w * 0.5;
    const bodyTop = h.y - h.h;
    const grad = ctx.createLinearGradient(h.x, 0, h.x + h.w, 0);
    grad.addColorStop(0, '#101522');
    grad.addColorStop(0.24, '#242e45');
    grad.addColorStop(0.46, '#d8d2c7');
    grad.addColorStop(0.68, '#414b66');
    grad.addColorStop(1, '#0d111d');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2.4;
    ctx.fillRect(h.x, bodyTop, h.w, h.h);
    ctx.strokeRect(h.x, bodyTop, h.w, h.h);

    // Dressed stone flared base collar
    ctx.fillStyle = '#202738';
    ctx.strokeStyle = '#9c6a42';
    ctx.lineWidth = 2;
    ctx.fillRect(h.x - 8, h.y - 32, h.w + 16, 32);
    ctx.strokeRect(h.x - 8, h.y - 32, h.w + 16, 32);

    // Foreshortened elliptical brass hoops curving cleanly around cylinder girth
    for (let ry = h.y - 68; ry > bodyTop + 28; ry -= 64) {
      ctx.strokeStyle = '#b5794a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, ry, h.w * 0.52, 7.5, 0, 0, Math.PI);
      ctx.stroke();
      ctx.strokeStyle = '#f2c27c';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(cx, ry - 1, h.w * 0.5, 6.5, 0, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }

    // Mid-tower cantilevered iron catwalk balcony with tiny spindles
    const balcY = bodyTop + Math.min(130, h.h * 0.45);
    ctx.fillStyle = '#1d2434';
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2;
    ctx.fillRect(h.x - 14, balcY, h.w + 28, 7);
    ctx.strokeRect(h.x - 14, balcY, h.w + 28, 7);
    ctx.strokeStyle = '#a8b6ce';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(h.x - 12, balcY - 16);
    ctx.lineTo(h.x + h.w + 12, balcY - 16);
    for (let sx = h.x - 12; sx <= h.x + h.w + 12; sx += 11) {
      ctx.moveTo(sx, balcY);
      ctx.lineTo(sx, balcY - 16);
    }
    ctx.stroke();

    // Open upper mechanical winch bay revealing a rotating copper cable spool inside!
    const bayW = Math.min(46, h.w * 0.44);
    const bayY = bodyTop + 26;
    ctx.fillStyle = '#090d16';
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 2;
    ctx.fillRect(cx - bayW * 0.5, bayY, bayW, 48);
    ctx.strokeRect(cx - bayW * 0.5, bayY, bayW, 48);
    ctx.save();
    ctx.translate(cx, bayY + 24);
    ctx.rotate(time * 1.15 + h.x * 0.01);
    ctx.fillStyle = '#33425c';
    ctx.strokeStyle = '#e6eef8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#df9e5a';
    for (let a = 0; a < 4; a++) {
      const ang = (a * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang) * 14, Math.sin(ang) * 14);
      ctx.stroke();
    }
    ctx.restore();

    // Glowing glass vacuum tubes flanking upper gallery with brass caps
    const pulse = 0.65 + Math.sin(time * 2.8 + h.x * 0.01) * 0.2;
    for (const side of [-1, 1]) {
      const tx = cx + side * (h.w * 0.37);
      ctx.fillStyle = `rgba(155, 224, 255, ${0.76 * pulse})`;
      ctx.strokeStyle = '#e9e4da';
      ctx.lineWidth = 1.6;
      ctx.fillRect(tx - 5, bodyTop + 28, 10, 44);
      ctx.strokeRect(tx - 5, bodyTop + 28, 10, 44);
      ctx.fillStyle = '#df9e5a';
      ctx.fillRect(tx - 7, bodyTop + 24, 14, 5);
      ctx.fillRect(tx - 7, bodyTop + 72, 14, 5);
      drawGlow(ctx, 'silver', tx, bodyTop + 48, 56, 0.3 * pulse);
    }

    // Brass ribbed cupola dome crowned with lantern finial & rotating resonance vane
    const domeR = h.w * 0.54;
    const domeG = ctx.createRadialGradient(cx - 12, bodyTop - 24, 6, cx, bodyTop, domeR * 1.15);
    domeG.addColorStop(0, '#f3c684');
    domeG.addColorStop(0.5, '#9d683b');
    domeG.addColorStop(1, '#221a1a');
    ctx.fillStyle = domeG;
    ctx.strokeStyle = '#e9e4da';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, bodyTop + 4, domeR, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dome meridian seam ribs
    ctx.strokeStyle = 'rgba(255, 232, 194, 0.38)';
    ctx.lineWidth = 1.4;
    for (const rxScale of [-0.6, -0.25, 0.25, 0.6]) {
      ctx.beginPath();
      ctx.ellipse(cx, bodyTop + 4, Math.abs(rxScale) * domeR, domeR, 0, Math.PI, 0);
      ctx.stroke();
    }

    // Lantern cupola + spire + rotating cup vane
    const spireBaseY = bodyTop - domeR + 4;
    ctx.fillStyle = '#252c3f';
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 1.8;
    ctx.fillRect(cx - 10, spireBaseY - 14, 20, 14);
    ctx.strokeRect(cx - 10, spireBaseY - 14, 20, 14);
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, spireBaseY - 14);
    ctx.lineTo(cx, spireBaseY - 54);
    ctx.stroke();
    // Spinning anemometer cross-arms
    const vaneW = Math.cos(time * 2.1 + h.x) * 14;
    ctx.strokeStyle = '#e9e4da';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - vaneW, spireBaseY - 38);
    ctx.lineTo(cx + vaneW, spireBaseY - 38);
    ctx.stroke();
    ctx.fillStyle = '#9fe2ff';
    ctx.beginPath();
    ctx.arc(cx, spireBaseY - 56, 5.2, 0, Math.PI * 2);
    ctx.fill();
    drawGlow(ctx, 'silver', cx, spireBaseY - 56, 92, 0.38 * pulse);

    // Sweeping cable catenaries fanning off to adjacent rooftops
    ctx.strokeStyle = 'rgba(168, 222, 255, 0.46)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(h.x, bodyTop + 42);
    ctx.quadraticCurveTo(h.x - 140, bodyTop + 120, h.x - 280, bodyTop + 96);
    ctx.moveTo(h.x + h.w, bodyTop + 42);
    ctx.quadraticCurveTo(h.x + h.w + 150, bodyTop + 126, h.x + h.w + 300, bodyTop + 88);
    ctx.stroke();

    // Door arch at base with keystone
    const dx = h.doorX ?? cx;
    ctx.fillStyle = '#0c101a';
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(dx, h.y - 62, 26, Math.PI, 0);
    ctx.lineTo(dx + 26, h.y);
    ctx.lineTo(dx - 26, h.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e9e4da';
    ctx.fillRect(dx - 4, h.y - 91, 8, 9);
    drawGlow(ctx, 'amber', dx, h.y - 42, 68, 0.22);
  } else if (h.variant === 'dockShack') {
    // Weathered timber & verdigris boathouse on damp stone pilings with hanging fishing net & swaying dock lantern
    ctx.fillStyle = '#241e1a';
    ctx.strokeStyle = '#9c7852';
    ctx.lineWidth = 2.2;
    ctx.fillRect(h.x, h.y - h.h, h.w, h.h);
    ctx.strokeRect(h.x, h.y - h.h, h.w, h.h);

    // Horizontal weathered timber clapboard seams
    ctx.strokeStyle = 'rgba(12, 16, 22, 0.55)';
    ctx.lineWidth = 1.2;
    for (let py = h.y - 18; py > h.y - h.h + 10; py -= 16) {
      ctx.beginPath();
      ctx.moveTo(h.x + 4, py);
      ctx.lineTo(h.x + h.w - 4, py);
      ctx.stroke();
    }

    // Sloped slate/patina gabled roof with ridge cap & eave overhang
    const roofG = ctx.createLinearGradient(h.x, h.y - h.h - 38, h.x, h.y - h.h);
    roofG.addColorStop(0, '#2c4c52');
    roofG.addColorStop(1, '#15252b');
    ctx.fillStyle = roofG;
    ctx.strokeStyle = '#9c7852';
    ctx.beginPath();
    ctx.moveTo(h.x - 16, h.y - h.h + 2);
    ctx.lineTo(h.x + h.w / 2, h.y - h.h - 36);
    ctx.lineTo(h.x + h.w + 16, h.y - h.h + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Draped rope net along the side gable
    ctx.strokeStyle = 'rgba(182, 166, 134, 0.35)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(h.x + 12, h.y - h.h + 18);
    ctx.quadraticCurveTo(h.x + 28, h.y - h.h + 56, h.x + 48, h.y - h.h + 22);
    ctx.moveTo(h.x + 16, h.y - h.h + 32);
    ctx.quadraticCurveTo(h.x + 30, h.y - h.h + 62, h.x + 44, h.y - h.h + 34);
    ctx.stroke();

    const dx = h.doorX ?? h.x + h.w / 2;
    ctx.fillStyle = '#091217';
    ctx.strokeStyle = '#8ec8cc';
    ctx.lineWidth = 2.4;
    ctx.fillRect(dx - 34, h.y - 108, 68, 108);
    ctx.strokeRect(dx - 34, h.y - 108, 68, 108);

    // Swaying dock lantern hanging over door arch
    const lSway = Math.sin(time * 1.7 + h.x) * 3.5;
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dx, h.y - 134);
    ctx.lineTo(dx + lSway, h.y - 122);
    ctx.stroke();
    const glow = ctx.createRadialGradient(dx + lSway, h.y - 118, 2, dx + lSway, h.y - 118, 36);
    glow.addColorStop(0, 'rgba(130, 224, 222, 0.82)');
    glow.addColorStop(1, 'rgba(130, 224, 222, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(dx + lSway, h.y - 118, 36, 0, Math.PI * 2);
    ctx.fill();
    drawGlow(ctx, 'silver', dx + lSway, h.y - 118, 92, 0.36);
  }
  ctx.restore();
  return true;
}

/**
 * Draws subtle animated background lunar apprentices/tuners tending cables and lamps
 * in Barrio de las Cuerdas and Taller de los Hilos so the district feels inhabited.
 */
export function drawLunarAmbientCitizens(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  drawGlow: DrawGlowFn
): void {
  const rid = state.room.id;
  if (rid !== 'barrio_cuerdas' && rid !== 'taller_hilos') return;
  const floorY = state.room.platforms[0]?.y ?? state.room.height - 80;
  const citizens =
    rid === 'barrio_cuerdas'
      ? [
          { x: 430, y: floorY, kind: 'tuner', span: 68, speed: 0.55, facing: 1 },
          { x: 1120, y: floorY - 210, kind: 'lantern', span: 44, speed: 0.42, facing: -1 },
          { x: 1680, y: floorY, kind: 'splicer', span: 0, speed: 0, facing: -1 },
          { x: 1470, y: floorY, kind: 'spinner', span: 0, speed: 0, facing: 1 },
        ]
      : [
          { x: 340, y: floorY, kind: 'spooler', span: 54, speed: 0.48, facing: 1 },
          { x: 960, y: floorY, kind: 'tuner', span: 48, speed: 0.52, facing: -1 },
        ];

  const t = state.time;
  for (const c of citizens) {
    const walkWave = c.span > 0 ? Math.sin(t * c.speed + c.x * 0.01) : 0;
    const drawX = c.x + walkWave * c.span;
    const facing = c.span > 0 ? (Math.cos(t * c.speed + c.x * 0.01) >= 0 ? 1 : -1) : c.facing;
    const walking = c.span > 0 && Math.abs(Math.cos(t * c.speed + c.x * 0.01)) > 0.14;
    const stepPhase = walking ? t * 6.5 : 0;
    const bob = walking ? Math.abs(Math.sin(stepPhase)) * -2.2 : Math.sin(t * 2.2 + c.x * 0.02) * 1.3;
    const crouch = c.kind === 'splicer' ? 5 : 0;

    if (c.kind === 'spinner') {
      // the thread she winds climbs to the mast's pulley (the mast stands at 1560, 300 tall)
      const mastTop = { x: 1560, y: c.y - 300 };
      const wx = drawX + 12;
      const wy = c.y - 30;
      ctx.save();
      ctx.strokeStyle = `rgba(226, 236, 248, ${0.45 + Math.sin(t * 9) * 0.1})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo((wx + mastTop.x) * 0.5, (wy + mastTop.y) * 0.5 + 14, mastTop.x, mastTop.y);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(drawX, c.y);
    ctx.scale(facing, 1);

    // Soft contact ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 15, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.86;

    // Articulated chitin legs & copper-buckled boots
    const stride = walking ? Math.sin(stepPhase) * 5.5 : 0;
    ctx.strokeStyle = '#141925';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -14 + crouch);
    ctx.lineTo(-4 - stride, -1);
    ctx.moveTo(4, -14 + crouch);
    ctx.lineTo(4 + stride, -1);
    ctx.stroke();

    // Segmented rear carapace abdomen peeking under cloak tail
    ctx.fillStyle = '#252d3e';
    ctx.strokeStyle = '#8fa4c4';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(-9, -15 + bob + crouch, 9, 6.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Layered guild coat with copper hem trim & flowing scarf
    const coatG = ctx.createLinearGradient(0, -40, 0, -4);
    coatG.addColorStop(0, '#2a3348');
    coatG.addColorStop(1, '#141926');
    ctx.fillStyle = coatG;
    ctx.strokeStyle = '#b5794a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-11, -37 + bob + crouch);
    ctx.lineTo(-14 - stride * 0.25, -4 + crouch * 0.5);
    ctx.lineTo(13 + stride * 0.25, -4 + crouch * 0.5);
    ctx.lineTo(10, -37 + bob + crouch);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Leather & brass tool satchel strapped diagonally across torso
    ctx.fillStyle = '#6c4932';
    ctx.fillRect(-10, -23 + bob + crouch, 10, 9);
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(-10, -23 + bob + crouch, 10, 9);

    // Ivory guild scarf collar & trailing scarf tail
    const scarfSway = Math.sin(t * 3.4 + c.x) * 3 + (walking ? -4 : 0);
    ctx.fillStyle = '#dcd6ca';
    ctx.strokeStyle = '#1b2232';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-9, -39 + bob + crouch);
    ctx.quadraticCurveTo(-18 + scarfSway, -35 + bob + crouch, -21 + scarfSway, -24 + bob + crouch);
    ctx.lineTo(-13 + scarfSway * 0.6, -24 + bob + crouch);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c98c52';
    ctx.fillRect(-10, -41 + bob + crouch, 20, 6);

    // Porcelain-hooded beetle mask & brass optical visor goggles with cyan lens glint
    ctx.fillStyle = '#e8e2d6';
    ctx.strokeStyle = '#1c2231';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, -49 + bob + crouch, 9.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Tiny twin antennae
    ctx.strokeStyle = '#9aa8c4';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-2, -57 + bob + crouch);
    ctx.quadraticCurveTo(-6, -63 + bob + crouch, -10, -61 + bob + crouch);
    ctx.moveTo(2, -57 + bob + crouch);
    ctx.quadraticCurveTo(6, -63 + bob + crouch, 10, -61 + bob + crouch);
    ctx.stroke();
    // Brass goggle rim + glowing cyan optic lens
    ctx.fillStyle = '#b5794a';
    ctx.beginPath();
    ctx.arc(4.5, -50 + bob + crouch, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9ae2ff';
    ctx.beginPath();
    ctx.arc(5, -50 + bob + crouch, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Guild prop animation
    if (c.kind === 'tuner') {
      const armWave = Math.sin(t * 3.8 + c.x) * 4;
      ctx.strokeStyle = '#df9e5a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(7, -33 + bob);
      ctx.lineTo(21, -46 + armWave);
      ctx.stroke();
      // U-shaped silver tuning fork ringing gently
      ctx.strokeStyle = '#d6f0ff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(21, -46 + armWave);
      ctx.lineTo(21, -54 + armWave);
      ctx.moveTo(18, -54 + armWave);
      ctx.lineTo(18, -62 + armWave);
      ctx.moveTo(24, -54 + armWave);
      ctx.lineTo(24, -62 + armWave);
      ctx.stroke();
    } else if (c.kind === 'lantern') {
      const sway = Math.sin(t * 2.1) * 4.5;
      ctx.strokeStyle = '#b5794a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(7, -33 + bob);
      ctx.lineTo(22, -48 + bob);
      ctx.lineTo(22 + sway * 0.4, -29 + bob);
      ctx.stroke();
      ctx.fillStyle = '#ffd996';
      ctx.beginPath();
      ctx.arc(22 + sway * 0.4, -26 + bob, 4.2, 0, Math.PI * 2);
      ctx.fill();
      drawGlow(ctx, 'amber', drawX + facing * (22 + sway * 0.4), c.y - 26 + bob, 48, 0.26);
    } else if (c.kind === 'splicer') {
      // Kneeling beside a glowing cut ground cable splice with occasional cold blue arc spark
      ctx.strokeStyle = '#9fe0ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(10, -24 + bob + crouch);
      ctx.lineTo(22, -6);
      ctx.stroke();
      ctx.strokeStyle = '#8fa8c8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(16, -2);
      ctx.lineTo(36, -2);
      ctx.stroke();
      if (Math.sin(t * 9.2 + c.x) > 0.55) {
        drawGlow(ctx, 'silver', drawX + facing * 24, c.y - 5, 34, 0.36);
        ctx.fillStyle = '#eef8ff';
        ctx.beginPath();
        ctx.arc(24, -5, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (c.kind === 'spinner') {
      // a silver-thread hood, and a winding wheel that turns with the wheel of the east
      const crank = t * 2.2;
      ctx.fillStyle = '#dfe6f0';
      ctx.strokeStyle = '#8d9bb4';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-9.5, -50 + bob);
      ctx.quadraticCurveTo(-8, -61, 3, -58.5);
      ctx.quadraticCurveTo(11, -56.5, 9.5, -48);
      ctx.quadraticCurveTo(3, -53, -9.5, -50);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#c98c52';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(7, -33 + bob);
      ctx.lineTo(18, -26);
      ctx.stroke();
      ctx.strokeStyle = '#d6e8ff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(18, -24, 8, 0, Math.PI * 2);
      for (let s = 0; s < 6; s++) {
        const a = crank + (s * Math.PI) / 3;
        ctx.moveTo(18, -24);
        ctx.lineTo(18 + Math.cos(a) * 8, -24 + Math.sin(a) * 8);
      }
      ctx.stroke();
      ctx.fillStyle = '#c98c52';
      ctx.beginPath();
      ctx.arc(18, -24, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const crank = t * 2.6;
      ctx.strokeStyle = '#c98c52';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(7, -32 + bob);
      ctx.lineTo(18, -24);
      ctx.stroke();
      ctx.strokeStyle = '#9ac8e8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(18, -24, 7.5, 0, Math.PI * 2);
      ctx.moveTo(18, -24);
      ctx.lineTo(18 + Math.cos(crank) * 7.5, -24 + Math.sin(crank) * 7.5);
      ctx.stroke();
    }

    ctx.restore();
  }
}

/**
 * Renders El Coro de Plata with crystal-clear combat readability:
 * - Warm safe-zone floor gaps & vertical telegraph lanes for Lanzas de Frecuencia
 * - Glass stasis dome around the sleeping Moon Child (NEVER hit!) with ripple flash when warded
 * - Live pulsing energy cables connecting each active Song Ring to the cradle dome
 * - Prominent glowing target reticles on orbiting Song Rings (gold-cyan when EXPUESTO!)
 * - Clear anticipation charge ring before expanding shockwaves
 * - Golden Break Ring & slash counter arc during Berceuse tether
 * - Armored Melchor climbing the hydraulic rope tower with plasma cable-cutter in Phase 2
 */
export function drawMoonChoirBoss(
  ctx: CanvasRenderingContext2D,
  boss: BossState,
  time: number,
  playerX: number,
  playerY: number,
  drawGlow: DrawGlowFn = noopGlow
): void {
  const cx = boss.x + boss.w * 0.5;
  const dropY = boss.choirCradleDropY ?? 0;
  const cy = (boss.choirCradleY ?? boss.floorY - 195) + dropY;
  const beatPulse = Math.max(0, 1 - (boss.choirBeatPhase ?? 0) * 1.9);
  const vuln = Boolean(boss.choirShieldOpen);
  const hasDiapason = Boolean(boss.choirHasDiapason);
  const brokenCables = boss.choirBrokenCables ?? 0;
  const cradleTilt = boss.choirCradleTilt ?? 0;
  // The cradle leans toward the pilgrim: the song has noticed them
  const leanX = boss.active && !boss.defeated ? Math.max(-26, Math.min(26, (playerX - cx) * 0.055)) : 0;
  const acx = cx + leanX;

  // 1) Safe-zone warm floor glow during Lanzas de Frecuencia (shows clearly where to stand!)
  if (boss.choirSafeZones && !boss.defeated) {
    for (const sz of boss.choirSafeZones) {
      const a = Math.min(1, sz.timer / 0.45) * 0.28;
      ctx.save();
      const sg = ctx.createLinearGradient(0, boss.floorY - 120, 0, boss.floorY);
      sg.addColorStop(0, 'rgba(255, 214, 132, 0)');
      sg.addColorStop(1, `rgba(255, 214, 132, ${a})`);
      ctx.fillStyle = sg;
      ctx.fillRect(sz.x, boss.floorY - 120, sz.w, 120);
      ctx.fillStyle = `rgba(255, 224, 152, ${a * 2.1})`;
      ctx.fillRect(sz.x + 6, boss.floorY - 5, sz.w - 12, 4);
      ctx.restore();
    }
  }

  // 2) Vertical laser telegraph lanes for Lanzas de Frecuencia
  if (boss.choirTelegraphLanes && !boss.defeated) {
    for (const lane of boss.choirTelegraphLanes) {
      const p = 1 - lane.timer / Math.max(0.01, lane.maxTimer);
      ctx.save();
      ctx.fillStyle = `rgba(148, 222, 255, ${0.08 + p * 0.18})`;
      ctx.fillRect(lane.x - lane.w * 0.5, 50, lane.w, boss.floorY - 50);
      ctx.strokeStyle = `rgba(232, 246, 255, ${0.32 + p * 0.58})`;
      ctx.lineWidth = 1.6 + p * 1.4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(lane.x, 50);
      ctx.lineTo(lane.x, boss.floorY);
      ctx.stroke();
      ctx.setLineDash([]);
      // Floor lock reticle
      ctx.strokeStyle = `rgba(255, 118, 132, ${0.45 + p * 0.5})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(lane.x, boss.floorY - 4, lane.w * (0.62 - p * 0.14), 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3) Phase 2 Frost Pools on the floor (clear crystalline windup spikes before freezing)
  if (boss.choirFrostPools) {
    for (const pool of boss.choirFrostPools) {
      const isWindup = pool.windup > 0;
      const alpha = isWindup ? 0.38 + Math.sin(time * 22) * 0.2 : Math.min(1, pool.life / 0.8);
      ctx.save();
      ctx.fillStyle = isWindup
        ? `rgba(148, 206, 255, ${alpha * 0.26})`
        : `rgba(195, 232, 255, ${alpha * 0.62})`;
      ctx.strokeStyle = isWindup
        ? `rgba(255, 214, 152, ${alpha * 0.85})`
        : `rgba(236, 248, 255, ${alpha * 0.95})`;
      ctx.lineWidth = isWindup ? 2 : 3;
      ctx.beginPath();
      ctx.roundRect(pool.x, boss.floorY - 9, pool.w, 13, 5);
      ctx.fill();
      ctx.stroke();
      if (!isWindup) {
        // Sharp ice crystal teeth showing clearly NOT to step here
        ctx.fillStyle = `rgba(232, 246, 255, ${alpha * 0.85})`;
        for (let sx = pool.x + 14; sx < pool.x + pool.w - 10; sx += 24) {
          ctx.beginPath();
          ctx.moveTo(sx - 6, boss.floorY - 6);
          ctx.lineTo(sx, boss.floorY - 22 - (Math.sin(sx) * 4));
          ctx.lineTo(sx + 6, boss.floorY - 6);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  // 4) Expanding silver sound shockwaves (high contrast white leading edge!)
  if (boss.expandingCuts) {
    for (const cut of boss.expandingCuts) {
      ctx.save();
      if (cut.telegraphTimer > 0) {
        const p = 1 - cut.telegraphTimer / Math.max(0.01, cut.maxTelegraph);
        ctx.strokeStyle = `rgba(255, 224, 158, ${0.35 + p * 0.5})`;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.arc(cut.x, cut.y, cut.radius + p * 34, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const fade = Math.max(0.2, 1 - cut.radius / cut.maxRadius);
        ctx.strokeStyle = `rgba(110, 195, 255, ${fade * 0.55})`;
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(cut.x, cut.y, cut.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(245, 250, 255, ${fade * 0.96})`;
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.arc(cut.x, cut.y, cut.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 4.1) Coda: the master cables lash to where the pilgrim stands
  drawChoirCableLashes(ctx, boss, time, drawGlow);

  // 4.2) Phase 2 Pentagrama Cortante: 5 horizontal silver staff lines with 2 safe vertical gaps
  if (boss.choirPentagram && boss.choirPentagram.active && !boss.defeated) {
    const pg = boss.choirPentagram;
    const isTele = pg.telegraph > 0;
    const alpha = isTele ? 0.34 + Math.sin(time * 24) * 0.2 : 0.92;
    const left = boss.arenaMinX;
    const right = boss.arenaMaxX;
    ctx.save();
    for (let li = 0; li < 5; li++) {
      const ly = pg.ys[li] ?? boss.floorY - 40 - li * 48;
      // Draw line segments skipping the 2 safe vertical gaps
      const gaps = [...pg.gaps].sort((a, b) => a.x - b.x);
      let cursor = left;
      for (const g of gaps) {
        if (g.x > cursor) {
          ctx.strokeStyle = isTele
            ? `rgba(170, 222, 255, ${alpha * 0.65})`
            : `rgba(235, 248, 255, ${alpha})`;
          ctx.lineWidth = isTele ? 2 : 7;
          ctx.beginPath();
          ctx.moveTo(cursor, ly);
          ctx.lineTo(g.x, ly);
          ctx.stroke();
          if (!isTele) {
            ctx.strokeStyle = '#6ec8ff';
            ctx.lineWidth = 12;
            ctx.globalAlpha = 0.25;
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
        cursor = Math.max(cursor, g.x + g.w);
      }
      if (cursor < right) {
        ctx.strokeStyle = isTele
          ? `rgba(170, 222, 255, ${alpha * 0.65})`
          : `rgba(235, 248, 255, ${alpha})`;
        ctx.lineWidth = isTele ? 2 : 7;
        ctx.beginPath();
        ctx.moveTo(cursor, ly);
        ctx.lineTo(right, ly);
        ctx.stroke();
      }
    }
    // Highlight the two vertical safe corridors on the floor
    for (const g of pg.gaps) {
      ctx.fillStyle = `rgba(255, 218, 142, ${isTele ? 0.16 : 0.12})`;
      ctx.fillRect(g.x, pg.ys[4] - 26, g.w, boss.floorY - (pg.ys[4] - 26));
    }
    ctx.restore();
  }

  // 4.4) Phase 2 Sweeping Lens Beam from the projector
  if (boss.choirLensBeam && boss.choirLensBeam.active && !boss.defeated) {
    const lb = boss.choirLensBeam;
    const ox = cx;
    const oy = boss.floorY - 138;
    const isTele = lb.telegraph > 0;
    const halfSpread = isTele ? 18 : 34;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(lb.x - halfSpread, boss.floorY);
    ctx.lineTo(lb.x + halfSpread, boss.floorY);
    ctx.closePath();
    ctx.fillStyle = isTele ? 'rgba(155, 218, 255, 0.16)' : 'rgba(220, 246, 255, 0.56)';
    ctx.fill();
    ctx.strokeStyle = isTele ? 'rgba(255, 214, 142, 0.65)' : '#ffffff';
    ctx.lineWidth = isTele ? 1.8 : 3;
    ctx.stroke();
    drawGlow(ctx, isTele ? 'amber' : 'silver', lb.x, boss.floorY - 10, isTele ? 42 : 78, isTele ? 0.25 : 0.58);
    ctx.restore();
  }

  // 4.6) Interactive Melchor Anchor beside the scaffold (slash to help Melchor cut faster!)
  if (boss.choirMelchorAnchor && boss.choirMelchorAnchor.active && !boss.defeated) {
    const anc = boss.choirMelchorAnchor;
    const pulse = 0.62 + Math.sin(time * 12) * 0.28;
    ctx.save();
    ctx.translate(anc.x, anc.y);
    ctx.strokeStyle = '#ffd97a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 20 + pulse * 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff0c4';
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(13, 0);
    ctx.lineTo(0, 13);
    ctx.lineTo(-13, 0);
    ctx.closePath();
    ctx.fill();
    drawGlow(ctx, 'amber', 0, 0, 56, 0.45 * pulse);
    ctx.restore();
  }

  // 4.8) Entry: the dome's light gathers on the cradle while the rings take it one by one
  if ((boss.choirIntroTimer ?? 0) > 0 && !boss.defeated) {
    const p = 1 - Math.min(1, (boss.choirIntroTimer ?? 0) / 3.2);
    ctx.save();
    const beamG = ctx.createLinearGradient(cx, boss.floorY, cx, 40);
    beamG.addColorStop(0, `rgba(218, 244, 255, ${0.12 + p * 0.3})`);
    beamG.addColorStop(0.6, `rgba(160, 212, 255, ${p * 0.1})`);
    beamG.addColorStop(1, 'rgba(130, 198, 255, 0)');
    ctx.fillStyle = beamG;
    ctx.beginPath();
    ctx.moveTo(cx - 46, 40);
    ctx.lineTo(cx + 46, 40);
    ctx.lineTo(cx + (150 + p * 120), boss.floorY);
    ctx.lineTo(cx - (150 + p * 120), boss.floorY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 4.9) Echo Manifestation Flash (Voice / Step / Silence weakening the Coro at start)
  if ((boss.choirEchoFlashTimer ?? 0) > 0 && boss.choirEchoes && boss.choirEchoes.length > 0 && !boss.defeated) {
    const ef = Math.min(1, (boss.choirEchoFlashTimer ?? 0) / 1.4);
    for (let i = 0; i < boss.choirEchoes.length; i++) {
      const ek = boss.choirEchoes[i];
      const ang = (i / Math.max(1, boss.choirEchoes.length)) * Math.PI * 2 + time * 1.4;
      const ex = cx + Math.cos(ang) * (110 + (1 - ef) * 30);
      const ey = cy + Math.sin(ang) * (72 + (1 - ef) * 18);
      const key = ek === 'voice' ? 'crimson' : ek === 'step' ? 'jade' : 'silver';
      drawGlow(ctx, key, ex, ey, 68 * ef + 18, 0.55 * ef);
    }
  }

  // 5) Melchor beside his scaffold in the verse, up on it cutting cables in the coda (full sprite!)
  if (boss.choirMelchor && boss.active && !boss.defeated) {
    const m = boss.choirMelchor;
    const faceDir = m.x < cx ? 1 : -1;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(faceDir, 1);
    drawMelchor(ctx, time, Math.sin(time * 2.6) * 1.5, m.cutting, drawGlow);
    if (m.cutting) {
      // Bright plasma arc snapping the cable!
      ctx.strokeStyle = '#a2e4ff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(14, -42);
      ctx.lineTo(54 + Math.sin(time * 48) * 9, -56);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      drawGlow(ctx, 'silver', 50, -54, 48, 0.52);
    }
    ctx.restore();
  }

  // 6) Diegetic beat pulse + anticipation charge ring around the cradle, leaning toward the pilgrim.
  // The boy sleeps in the cradle until the Coro breaks and he wakes; then the cradle is empty.
  const dying = boss.move === 'mcBroken' ? Math.max(0, boss.koTimer / 2.8) : 1;
  const childInCradle = boss.choirChildPresent !== false && !boss.defeated;
  if (!boss.defeated && childInCradle) {
    ctx.save();
    ctx.globalAlpha = dying;
    const baseR = 88 + beatPulse * 22 + (vuln ? 20 : 0);
    const halo = ctx.createRadialGradient(acx, cy, 18, acx, cy, baseR * 1.55);
    halo.addColorStop(
      0,
      vuln ? 'rgba(255, 224, 152, 0.34)' : 'rgba(155, 210, 255, 0.24)'
    );
    halo.addColorStop(1, 'rgba(130, 180, 240, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(acx, cy, baseR * 1.55, 0, Math.PI * 2);
    ctx.fill();

    // Anticipation charge ring before shockwave release
    if ((boss.choirChargeRing ?? 0) > 0) {
      const cr = boss.choirChargeRing ?? 0;
      ctx.strokeStyle = `rgba(255, 224, 158, ${0.4 + cr * 0.55})`;
      ctx.lineWidth = 3 + cr * 3;
      ctx.beginPath();
      ctx.arc(acx, cy, 165 - cr * 105, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Optimal-beat annular flash (amplified golden ring with Diapasón de Plata!)
    if ((boss.choirBeatPhase ?? 1) < (hasDiapason ? 0.24 : 0.16)) {
      ctx.strokeStyle = hasDiapason
        ? `rgba(255, 226, 120, ${0.85 * beatPulse})`
        : `rgba(255, 238, 188, ${0.42 * beatPulse})`;
      ctx.lineWidth = hasDiapason ? 5 : 2.5;
      ctx.beginPath();
      ctx.arc(acx, cy, baseR + 18 + (1 - beatPulse) * 20, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = vuln
      ? `rgba(255, 226, 152, ${0.62 + beatPulse * 0.35})`
      : `rgba(170, 210, 250, ${0.32 + beatPulse * 0.35})`;
    ctx.lineWidth = vuln ? 3 : 2;
    ctx.beginPath();
    ctx.arc(acx, cy, baseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 7) Tactical Berceuse tether anchored to origin ring with midpoint glowing knot (slash or dash through!)
  if (boss.choirBerceuseActive && !boss.defeated) {
    const px = playerX + 14;
    const py = playerY + 24;
    const originNode = boss.choirBerceuseOriginId
      ? boss.choirNodes?.find((n) => n.id === boss.choirBerceuseOriginId && n.shatteredTimer <= 0)
      : undefined;
    const ax = originNode ? originNode.x : cx;
    const ay = originNode ? originNode.y : cy;
    const kx = boss.choirBerceuseKnot?.x ?? (ax + px) * 0.5;
    const ky = boss.choirBerceuseKnot?.y ?? (ay + py) * 0.5;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 224, 158, ${0.64 + Math.sin(time * 18) * 0.28})`;
    ctx.lineWidth = 3.2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.setLineDash([]);

    // Glowing midpoint knot (dash through or slash to snap!)
    ctx.fillStyle = '#fff0b8';
    ctx.strokeStyle = '#ff9d4a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(kx, ky, 11 + Math.sin(time * 16) * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawGlow(ctx, 'amber', kx, ky, 46, 0.42);

    // Progress ring around pilgrim
    ctx.strokeStyle = 'rgba(255, 232, 178, 0.32)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(px, py, 40, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ffd98e';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(px, py, 40, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (boss.choirBerceuseProgress ?? 0));
    ctx.stroke();

    // Diamond hit notches (only 1 with Diapasón!)
    const needed = hasDiapason ? 1 : 2;
    for (let k = 0; k < needed; k++) {
      const lit = k < Math.max(0, needed - (boss.choirBerceuseHits ?? 0));
      const nx = px + (needed === 1 ? 0 : k === 0 ? -7 : 7);
      ctx.beginPath();
      ctx.moveTo(nx, py - 56);
      ctx.lineTo(nx + 5, py - 50);
      ctx.lineTo(nx, py - 44);
      ctx.lineTo(nx - 5, py - 50);
      ctx.closePath();
      ctx.fillStyle = lit ? '#ffe2a6' : 'rgba(255, 226, 166, 0.22)';
      ctx.fill();
    }
    ctx.restore();
  }

  // 8) Master tension cables + the glass stasis dome protecting the sleeping Moon Child
  ctx.save();
  // 4 master cables carry the song: taut and humming while whole; each snaps at a quarter of the
  // Coro's life and hangs loose from the ceiling, sparking. Nothing is left hanging from thin air.
  const cableOffsets = [-42, -22, 22, 42];
  const fighting = boss.active && !boss.defeated;
  for (let i = 0; i < cableOffsets.length; i++) {
    const ox = cableOffsets[i];
    const topX = cx + ox;
    if (boss.defeated) {
      // cut stubs: a dull end at the ceiling, a bent end on the cradle
      ctx.strokeStyle = 'rgba(110, 125, 152, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(topX, 50);
      ctx.lineTo(topX, 84);
      ctx.moveTo(acx + ox, cy - 30);
      ctx.lineTo(acx + ox + Math.sin(cradleTilt) * 10, cy - 10);
      ctx.stroke();
    } else if (i < brokenCables) {
      const sway = Math.sin(time * 3.1 + i * 1.9) * 14;
      // dead silver: no copper left in it, and a frayed end
      ctx.strokeStyle = 'rgba(196, 206, 224, 0.7)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(topX, 50);
      ctx.quadraticCurveTo(topX + sway * 0.5, cy * 0.55, topX + sway, cy - 68);
      ctx.stroke();
      if (Math.sin(time * 9 + i * 2.4) > 0.72) {
        drawGlow(ctx, 'silver', topX + sway, cy - 66, 40, 0.5);
        ctx.strokeStyle = '#eef7ff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(topX + sway, cy - 68);
        ctx.lineTo(topX + sway + 7, cy - 78);
        ctx.lineTo(topX + sway + 3, cy - 88);
        ctx.stroke();
      }
      // the cradle's severed stub, bent by the list
      ctx.strokeStyle = 'rgba(150, 162, 186, 0.5)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(acx + ox, cy - 30);
      ctx.lineTo(acx + ox + Math.sin(cradleTilt) * 12, cy - 12);
      ctx.stroke();
    } else {
      const hum = fighting ? 0.78 + Math.sin(time * 14 + i * 1.7) * 0.16 : 0.5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(223, 158, 90, ${hum * 0.85})`;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(topX, 50);
      ctx.lineTo(acx + ox, cy - 30);
      ctx.stroke();
      ctx.strokeStyle = `rgba(238, 247, 255, ${hum * 0.5})`;
      ctx.lineWidth = 1;
      ctx.stroke();
      // copper clamp where it lands on the ceiling
      ctx.fillStyle = '#c98c52';
      ctx.fillRect(topX - 4, 50, 8, 6);
    }
  }

  // Concentric brass & silver cradle hoop (MUST stay a single ellipse when empty/defeated!)
  ctx.strokeStyle = boss.defeated ? '#6f7e9a' : '#dbe9fb';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(acx, cy + 4, 48, 18, boss.defeated ? 0 : cradleTilt, 0, Math.PI * 2);
  ctx.stroke();

  if (childInCradle) {
    drawMoonChildNpc(
      ctx,
      {
        id: 'cradle_moon_child',
        name: 'El Niño de la Luna',
        title: '',
        x: acx,
        y: cy + 16,
        facing: 1,
        visual: 'moonChild',
        introLines: [],
        repeatLines: [],
        hostileLines: [],
      },
      time,
      0
    );
  }

  // Translucent protective dome: the child is shielded, and nothing in the fight asks otherwise
  if (!boss.defeated && childInCradle) {
    const wardFlash = boss.choirChildGuardFlash ?? 0;
    const domeR = 62 + wardFlash * 12;
    const domeG = ctx.createRadialGradient(acx, cy - 10, 14, acx, cy - 10, domeR);
    domeG.addColorStop(0, `rgba(210, 238, 255, ${0.06 + wardFlash * 0.28})`);
    domeG.addColorStop(0.82, `rgba(148, 212, 255, ${0.14 + wardFlash * 0.32})`);
    domeG.addColorStop(1, `rgba(232, 246, 255, ${0.42 + wardFlash * 0.45})`);
    ctx.save();
    ctx.globalAlpha = dying;
    ctx.fillStyle = domeG;
    ctx.beginPath();
    ctx.arc(acx, cy - 10, domeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = wardFlash > 0 ? '#ffffff' : 'rgba(182, 224, 255, 0.56)';
    ctx.lineWidth = wardFlash > 0 ? 3.2 : 1.6;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // 8.2) El Ojo de la Lente: the projector's mirror watches the pilgrim while the Coro sings
  if (boss.active && !boss.defeated) {
    drawChoirLensEye(ctx, boss, cx, boss.floorY - 151.6, playerX, playerY, time, beatPulse, drawGlow);
  }

  // 8.4) The lullaby breaking: filaments fall, La Nota climbs out of the cradle with its chord
  if (boss.move === 'mcBroken' && !boss.defeated) {
    drawChoirOutro(ctx, acx, cy, time, Math.min(1, 1 - Math.max(0, boss.koTimer) / 2.8));
  }

  // 9) Live energy cables & orbiting Song Rings: the targets of the Coro. Dormant and dim while
  //    the cradle is empty (the boy has not climbed yet)
  if (boss.choirNodes && !boss.defeated) {
    // Entry: the rings take the light one at a time, half a second apart, and flash as they do
    const introLive = (boss.choirIntroTimer ?? 0) > 0;
    const introAge = 3.2 - (boss.choirIntroTimer ?? 0);
    const introLit = introLive ? Math.min(5, Math.floor(introAge / 0.5) + 1) : 5;
    for (let ni = 0; ni < boss.choirNodes.length; ni++) {
      const node = boss.choirNodes[ni];
      if (node.shatteredTimer > 0) continue;

      if (childInCradle) {
        // Energy cable curving cleanly from each Song Ring straight into the protective dome
        ctx.save();
        const midX = (node.x + cx) * 0.5;
        const midY = (node.y + cy) * 0.5 - 18 + Math.sin(time * 6 + node.wobble) * 6;
        ctx.strokeStyle = vuln ? 'rgba(255, 222, 138, 0.72)' : 'rgba(138, 214, 255, 0.48)';
        ctx.lineWidth = vuln ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(node.x, node.y);
        ctx.quadraticCurveTo(midX, midY, acx, cy - 10);
        ctx.stroke();
        ctx.restore();
      }

      if (introLive && childInCradle && introAge - ni * 0.5 >= 0 && introAge - ni * 0.5 < 0.16) {
        drawGlow(ctx, 'silver', node.x, node.y, 130, 0.7);
      }
      // (one save for both paths: a leaked save here would drift every later draw off-screen)
      ctx.save();
      ctx.translate(node.x, node.y);
      if (!childInCradle || ni >= introLit) {
        // Dormant silver hoop, cold and unlit
        ctx.strokeStyle = 'rgba(150, 170, 198, 0.42)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, node.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      const flash = node.hitFlash > 0;
      const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, node.radius * 2.1);
      glow.addColorStop(
        0,
        flash
          ? 'rgba(255, 255, 255, 0.96)'
          : vuln
            ? 'rgba(255, 224, 142, 0.78)'
            : 'rgba(138, 218, 255, 0.54)'
      );
      glow.addColorStop(1, 'rgba(120, 185, 245, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, node.radius * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Solid luminous core: silver vs chord differentiated!
      const isChord = node.kind === 'chord';
      ctx.fillStyle = flash ? '#ffffff' : vuln ? '#ffe6a8' : isChord ? '#9ed8ff' : '#d6eeff';
      ctx.beginPath();
      ctx.arc(0, 0, node.radius * (isChord ? 0.56 : 0.44), 0, Math.PI * 2);
      ctx.fill();

      // Thick brass/silver hoop (double hoop for chord rings!)
      ctx.strokeStyle = flash ? '#ffffff' : vuln ? '#ffd670' : isChord ? '#f0c878' : '#eef5ff';
      ctx.lineWidth = vuln ? 6 : isChord ? 6 : 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, node.radius + beatPulse * 4, 0, Math.PI * 2);
      ctx.stroke();
      if (isChord) {
        ctx.strokeStyle = flash ? '#ffffff' : 'rgba(138, 218, 255, 0.85)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, node.radius * 0.72, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Retinue ticks turning with the beat
      ctx.save();
      ctx.rotate(time * (vuln ? 2.6 : 1.1) + node.wobble);
      ctx.strokeStyle = vuln ? '#ffe49e' : isChord ? '#f0c878' : '#8ad6ff';
      ctx.lineWidth = isChord ? 2.6 : 2;
      const rr = node.radius + 9 + beatPulse * 3;
      const segs = isChord ? 6 : 4;
      for (let k = 0; k < segs; k++) {
        ctx.beginPath();
        ctx.arc(0, 0, rr, k * ((Math.PI * 2) / segs) - 0.22, k * ((Math.PI * 2) / segs) + 0.22);
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    }
  }

  // 10) Subtle in-world diegetic hint / Melchor status cue above the cradle
  if (!boss.defeated && boss.active) {
    const cue = boss.choirStatusBanner && boss.choirStatusBanner.timer > 0 ? boss.choirStatusBanner.text : null;
    if (cue) {
      ctx.save();
      ctx.font = '600 13.5px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10, 18, 34, 0.78)';
      const w = ctx.measureText(cue).width + 26;
      ctx.beginPath();
      ctx.roundRect(acx - w * 0.5, cy - 224, w, 28, 6);
      ctx.fill();
      ctx.strokeStyle = vuln ? '#ffd97a' : '#9ad4ff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = vuln ? '#fff0c4' : '#e8f4ff';
      ctx.fillText(cue, acx, cy - 205);
      ctx.restore();
    }
  }

  // 11) Shatter flash when breaking the final note
  if ((boss.choirBrokenFlash ?? 0) > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(232, 244, 255, ${(boss.choirBrokenFlash ?? 0) * 0.45})`;
    ctx.fillRect(boss.arenaMinX - 200, 0, boss.arenaMaxX - boss.arenaMinX + 400, boss.floorY + 200);
    ctx.restore();
  }
}

/**
 * Suspended Lunar Pogo Nodes (Diapasones Suspendidos):
 * Ethereal brass-and-porcelain tuning-fork orbs floating over chasms.
 * Connected harmonic filaments pulse toward any 'harmonicSeal' gate matching their circuitId.
 */
export function drawLunarPogoNodes(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  drawGlow: DrawGlowFn
): void {
  const nodes = state.room.pogoNodes;
  if (!nodes || nodes.length === 0) return;

  const t = state.time;

  // 1) Draw Harmonic Circuit filaments linking circuit nodes to their matching sealed/opened harmonic gate
  for (const gate of state.room.gates) {
    if (gate.variant !== 'harmonicSeal' || !gate.circuitId) continue;
    const circuitNodes = nodes.filter((n) => n.circuitId === gate.circuitId);
    const gateOpened = state.openedGates.has(gate.id);
    const gx = gate.x + gate.w * 0.5;
    for (let i = 0; i < circuitNodes.length; i++) {
      const n = circuitNodes[i];
      const st = state.pogoNodeStates?.[n.id];
      const nx = st?.x ?? n.x;
      const ny = st?.y ?? n.y;
      const active = gateOpened || (st?.activeTimer ?? 0) > 0;
      const gy = gate.y + gate.h * (0.28 + (i / Math.max(1, circuitNodes.length - 1)) * 0.44);
      const midX = (nx + gx) * 0.5;
      const midY = (ny + gy) * 0.5 - 24;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.quadraticCurveTo(midX, midY, gx, gy);
      if (active) {
        ctx.strokeStyle = gateOpened ? 'rgba(159, 228, 255, 0.25)' : 'rgba(255, 228, 152, 0.72)';
        ctx.lineWidth = gateOpened ? 1.4 : 2.6;
        ctx.stroke();
        // Traveling resonance spark pulse toward the gate lock
        if (!gateOpened) {
          const u = (t * 1.15 + i * 0.31) % 1;
          const omt = 1 - u;
          const px = omt * omt * nx + 2 * omt * u * midX + u * u * gx;
          const py = omt * omt * ny + 2 * omt * u * midY + u * u * gy;
          ctx.fillStyle = '#fff5cf';
          ctx.beginPath();
          ctx.arc(px, py, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.setLineDash([5, 7]);
        ctx.strokeStyle = 'rgba(148, 182, 224, 0.28)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
  }

  // 2) Draw each suspended Diapasón resonator node + motion rail
  for (let idx = 0; idx < nodes.length; idx++) {
    const n = nodes[idx];
    const st = state.pogoNodeStates?.[n.id];
    const nx = st?.x ?? n.x;
    const ny = st?.y ?? n.y;
    const bounce = st?.bounce ?? 0;
    const active = (st?.activeTimer ?? 0) > 0;
    const r = n.radius;

    // Motion track guide rail if node travels along X or Y
    if (n.moveRange && n.moveRange > 0 && (n.moveAxis === 'x' || n.moveAxis === 'y')) {
      const dx = n.moveAxis === 'x' ? n.moveRange : 0;
      const dy = n.moveAxis === 'y' ? n.moveRange : 0;
      ctx.save();
      ctx.strokeStyle = 'rgba(168, 210, 245, 0.26)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(n.x - dx, n.y - dy);
      ctx.lineTo(n.x + dx, n.y + dy);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const end of [-1, 1] as const) {
        ctx.fillStyle = '#c98c52';
        ctx.strokeStyle = '#1b2232';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(n.x + dx * end, n.y + dy * end, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    drawGlow(ctx, active ? 'amber' : 'silver', nx, ny, 56 + bounce * 26, active ? 0.34 : 0.18);

    ctx.save();
    ctx.translate(nx, ny);
    const scaleY = 1 - bounce * 0.16;
    const scaleX = 1 + bounce * 0.16;
    ctx.scale(scaleX, scaleY);

    // Expanding shockwave aura when pogo-struck or harmonized
    if (bounce > 0.02) {
      ctx.strokeStyle = `rgba(176, 236, 255, ${bounce * 0.85})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r + (1 - bounce) * 28, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Outer 2.5D rotating harmonic gimbal ring
    ctx.save();
    ctx.rotate(t * (active ? 2.1 : 0.9) + idx * 0.7);
    ctx.strokeStyle = active ? '#ffd97a' : 'rgba(172, 214, 248, 0.72)';
    ctx.lineWidth = active ? 2.4 : 1.7;
    for (let s = 0; s < 3; s++) {
      const a0 = s * ((Math.PI * 2) / 3) + 0.18;
      const a1 = (s + 1) * ((Math.PI * 2) / 3) - 0.18;
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, a0, a1);
      ctx.stroke();
    }
    ctx.restore();

    // Turned copper-bronze lower cradle & stem
    ctx.fillStyle = '#c98c52';
    ctx.strokeStyle = '#181e2c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, r * 0.35, r * 0.38, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Curved U-shaped silver tuning-fork prongs cradling the core (upward acoustic mouth)
    const vib = bounce > 0 ? Math.sin(t * 48) * bounce * 2.4 : Math.sin(t * 4 + idx) * 0.5;
    ctx.strokeStyle = active ? '#fff4d0' : '#dcecff';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.58 - vib, -r * 0.62);
    ctx.quadraticCurveTo(-r * 0.66, r * 0.36, 0, r * 0.38);
    ctx.quadraticCurveTo(r * 0.66, r * 0.36, r * 0.58 + vib, -r * 0.62);
    ctx.stroke();

    // Bronze collar ring beads on prong tips
    ctx.fillStyle = '#e5a463';
    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      ctx.arc(side * (r * 0.58 + vib), -r * 0.62, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Inner glowing crystal orb core
    const coreG = ctx.createRadialGradient(-3, -3, 1.5, 0, 0, r * 0.58);
    if (active) {
      coreG.addColorStop(0, '#ffffff');
      coreG.addColorStop(0.45, '#ffe49e');
      coreG.addColorStop(1, '#5fb8e8');
    } else {
      coreG.addColorStop(0, '#eef7ff');
      coreG.addColorStop(0.55, '#86ccf2');
      coreG.addColorStop(1, '#264468');
    }
    ctx.fillStyle = coreG;
    ctx.beginPath();
    ctx.arc(0, -1, r * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = active ? '#fff4d0' : '#a8d8f8';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Crisp upward pogo chevron inside crystal orb (intuitive affordance!)
    ctx.strokeStyle = active ? '#2b3a50' : '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4.5, 2.5);
    ctx.lineTo(0, -3);
    ctx.lineTo(4.5, 2.5);
    ctx.stroke();

    ctx.restore();
  }
}
