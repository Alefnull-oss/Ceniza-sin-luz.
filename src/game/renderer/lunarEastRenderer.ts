import type { BossState, HouseDeco, NpcDef, PropDeco } from '../types';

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
  options?: { moonChoirDefeated?: boolean }
): boolean {
  if (
    prop.kind !== 'silverWireReel' &&
    prop.kind !== 'silverSpool' &&
    prop.kind !== 'watchStepChime' &&
    prop.kind !== 'sunkenBoat' &&
    prop.kind !== 'silenceBowl' &&
    prop.kind !== 'brokenMoonProjector' &&
    prop.kind !== 'silverRopeScaffold' &&
    prop.kind !== 'condenserColumn' &&
    prop.kind !== 'draftingTable' &&
    prop.kind !== 'brassAstrolabe' &&
    prop.kind !== 'relayDish' &&
    prop.kind !== 'tubeLamp' &&
    prop.kind !== 'controlConsole'
  ) {
    return false;
  }

  // Note: worldRenderer.drawProp already applies translate(prop.x, prop.y) and scale(flip * s, s)
  ctx.save();

  if (prop.kind === 'silverWireReel') {
    // Armored graphite & brass winch frame holding a gleaming fiber-silver coil
    ctx.fillStyle = '#1c202c';
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2.4;
    ctx.fillRect(-26, -8, 52, 8);
    ctx.strokeRect(-26, -8, 52, 8);

    ctx.strokeStyle = '#b5794a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-22, -6);
    ctx.lineTo(-4, -60);
    ctx.moveTo(22, -6);
    ctx.lineTo(4, -60);
    ctx.stroke();

    ctx.fillStyle = '#1e2636';
    ctx.strokeStyle = '#e9e4da';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -36, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const pulse = 0.55 + Math.sin(time * 2.5 + prop.x * 0.02) * 0.25;
    for (let r = 7; r <= 17; r += 5) {
      ctx.strokeStyle = r === 17 ? '#e5f2ff' : `rgba(138, 206, 248, ${pulse + 0.2})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -36, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Small brass gauge hub
    ctx.fillStyle = '#df9e5a';
    ctx.beginPath();
    ctx.arc(0, -36, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Taut fiber cable trailing overhead
    ctx.strokeStyle = `rgba(165, 222, 255, ${0.42 + pulse * 0.2})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(14, -50);
    ctx.lineTo(66, -150);
    ctx.stroke();
  } else if (prop.kind === 'silverSpool') {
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
  } else if (prop.kind === 'condenserColumn') {
    // Tall glowing glass cryo-lunar condenser flanked by copper ribs & Melchor's dual vials
    const pulse = 0.68 + Math.sin(time * 2.3 + prop.x * 0.015) * 0.2;
    // Armored ivory base & cap
    ctx.fillStyle = '#252a38';
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2;
    ctx.fillRect(-28, -16, 56, 16);
    ctx.strokeRect(-28, -16, 56, 16);
    ctx.fillStyle = '#e9e4da';
    ctx.fillRect(-24, -148, 48, 14);
    ctx.strokeRect(-24, -148, 48, 14);

    // Tall cyan glass vacuum tube
    const glass = ctx.createLinearGradient(-16, 0, 16, 0);
    glass.addColorStop(0, `rgba(110, 185, 232, ${0.28 * pulse})`);
    glass.addColorStop(0.5, `rgba(218, 244, 255, ${0.65 * pulse})`);
    glass.addColorStop(1, `rgba(92, 162, 212, ${0.28 * pulse})`);
    ctx.fillStyle = glass;
    ctx.fillRect(-15, -134, 30, 118);
    ctx.strokeStyle = 'rgba(220, 242, 255, 0.7)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-15, -134, 30, 118);

    // Floating energy core & rising bubble
    const coreY = -74 + Math.sin(time * 3.1 + prop.x) * 22;
    ctx.fillStyle = `rgba(145, 228, 255, ${0.75 * pulse})`;
    ctx.beginPath();
    ctx.arc(0, coreY, 6, 0, Math.PI * 2);
    ctx.fill();

    // Brass coil rings wrapping the cylinder
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 2.6;
    for (const ry of [-44, -76, -108]) {
      ctx.beginPath();
      ctx.moveTo(-20, ry);
      ctx.lineTo(20, ry);
      ctx.stroke();
    }

    // Dual crimson & lunar vials mounted at the base (matching Melchor's suit!)
    ctx.fillStyle = '#ff4b5e';
    ctx.fillRect(-24, -44, 5, 24);
    ctx.fillStyle = '#f4f7fc';
    ctx.fillRect(19, -44, 5, 24);
    // Copper crown fin on top
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -148);
    ctx.lineTo(0, -168);
    ctx.stroke();
    ctx.fillStyle = '#92d8ff';
    ctx.beginPath();
    ctx.arc(0, -170, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'draftingTable') {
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
  } else if (prop.kind === 'brassAstrolabe') {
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
  } else if (prop.kind === 'relayDish') {
    // Armored optical signal dish angled toward El Ocular Mayor
    ctx.fillStyle = '#1e2332';
    ctx.strokeStyle = '#9ca6ba';
    ctx.lineWidth = 2;
    ctx.fillRect(-16, -24, 32, 24);
    ctx.strokeRect(-16, -24, 32, 24);
    ctx.strokeStyle = '#b5794a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(0, -64);
    ctx.stroke();

    ctx.save();
    ctx.translate(0, -72);
    ctx.rotate(-0.48 + Math.sin(time * 0.7 + prop.x * 0.01) * 0.06);
    ctx.fillStyle = '#e9e4da';
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 28, Math.PI * 0.15, Math.PI * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Signal antenna emitter
    ctx.strokeStyle = '#252a38';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, 26);
    ctx.stroke();
    const blink = 0.55 + 0.45 * Math.sin(time * 4 + prop.x);
    ctx.fillStyle = `rgba(130, 224, 255, ${blink})`;
    ctx.beginPath();
    ctx.arc(0, 28, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (prop.kind === 'tubeLamp') {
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
  } else if (prop.kind === 'controlConsole') {
    // Armored ivory-and-copper telemetry console with live oscilloscope waveform & dual vials
    ctx.fillStyle = '#1f2432';
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 2.2;
    ctx.fillRect(-34, -48, 68, 48);
    ctx.strokeRect(-34, -48, 68, 48);

    // Ceramic ivory upper hood
    ctx.fillStyle = '#e9e4da';
    ctx.beginPath();
    ctx.moveTo(-38, -48);
    ctx.lineTo(-28, -82);
    ctx.lineTo(28, -82);
    ctx.lineTo(38, -48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing dark-blue CRT oscilloscope screen with animated sine wave
    ctx.fillStyle = '#081b2a';
    ctx.fillRect(-24, -76, 48, 24);
    ctx.strokeStyle = '#80d2ff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= 44; i += 4) {
      const ox = -22 + i;
      const oy = -64 + Math.sin(i * 0.35 + time * 4.5 + prop.x * 0.02) * 7;
      if (i === 0) ctx.moveTo(ox, oy);
      else ctx.lineTo(ox, oy);
    }
    ctx.stroke();

    // Copper toggle dials + dual crimson/silver indicator lights
    ctx.fillStyle = '#ff4b5e';
    ctx.fillRect(-22, -36, 7, 16);
    ctx.fillStyle = '#f4f7fc';
    ctx.fillRect(-10, -36, 7, 16);
    ctx.fillStyle = '#df9e5a';
    ctx.beginPath();
    ctx.arc(12, -28, 6, 0, Math.PI * 2);
    ctx.arc(24, -28, 4, 0, Math.PI * 2);
    ctx.fill();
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
  } else if (prop.kind === 'silenceBowl') {
    // Honed stone-and-copper acoustic basin with shimmering harmonic water rings
    ctx.fillStyle = '#222b36';
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-30, -22);
    ctx.lineTo(30, -22);
    ctx.lineTo(20, 0);
    ctx.lineTo(-20, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(128, 224, 236, 0.72)';
    ctx.beginPath();
    ctx.ellipse(0, -22, 25, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let k = 0; k < 2; k++) {
      const rip = 6 + ((time * 10 + k * 10) % 20);
      ctx.strokeStyle = `rgba(224, 250, 255, ${Math.max(0, 1 - rip / 26) * 0.72})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, -22, rip, rip * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (prop.kind === 'brokenMoonProjector') {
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
    }
    ctx.restore();
  } else if (prop.kind === 'silverRopeScaffold') {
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
  }

  ctx.restore();
  return true;
}

export function drawLunarEastHouse(
  ctx: CanvasRenderingContext2D,
  h: HouseDeco,
  time: number
): boolean {
  if (h.variant !== 'moonWorkshop' && h.variant !== 'moonCell' && h.variant !== 'dockShack') {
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
  } else if (h.variant === 'moonCell') {
    ctx.fillStyle = '#181e2d';
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 2.2;
    ctx.fillRect(h.x, h.y - h.h, h.w, h.h);
    ctx.strokeRect(h.x, h.y - h.h, h.w, h.h);
  } else if (h.variant === 'dockShack') {
    ctx.fillStyle = '#252126';
    ctx.strokeStyle = '#9c7852';
    ctx.lineWidth = 2.2;
    ctx.fillRect(h.x, h.y - h.h, h.w, h.h);
    ctx.strokeRect(h.x, h.y - h.h, h.w, h.h);

    ctx.fillStyle = '#1a2c32';
    ctx.beginPath();
    ctx.moveTo(h.x - 14, h.y - h.h);
    ctx.lineTo(h.x + h.w / 2, h.y - h.h - 32);
    ctx.lineTo(h.x + h.w + 14, h.y - h.h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const dx = h.doorX ?? h.x + h.w / 2;
    ctx.fillStyle = '#0a1418';
    ctx.strokeStyle = '#8ec8cc';
    ctx.lineWidth = 2.4;
    ctx.fillRect(dx - 34, h.y - 108, 68, 108);
    ctx.strokeRect(dx - 34, h.y - 108, 68, 108);

    const glow = ctx.createRadialGradient(dx, h.y - 120, 2, dx, h.y - 120, 34);
    glow.addColorStop(0, 'rgba(130, 224, 222, 0.72)');
    glow.addColorStop(1, 'rgba(130, 224, 222, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(dx, h.y - 120, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return true;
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
  playerY: number
): void {
  const cx = boss.x + boss.w * 0.5;
  const cy = boss.choirCradleY ?? boss.floorY - 195;
  const beatPulse = Math.max(0, 1 - (boss.choirBeatPhase ?? 0) * 1.9);
  const vuln = Boolean(boss.choirShieldOpen);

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

  // 5) Melchor beside his scaffold in the verse, up on it cutting cables in the coda
  if (boss.choirMelchor && boss.active && !boss.defeated) {
    const m = boss.choirMelchor;
    const faceDir = m.x < cx ? 1 : -1;
    ctx.save();
    ctx.translate(m.x, m.y);
    // Sized to the engineer the pilgrim talks to, not a miniature
    ctx.scale(faceDir * 1.32, 1.32);
    // Ceramic ivory suit + copper shoulder trim + dual vials (matches drawMelchor!)
    ctx.fillStyle = '#3a3f4c';
    ctx.fillRect(-19, -48, 9, 22);
    ctx.fillStyle = '#ff4b5e';
    ctx.fillRect(-17, -44, 3, 9);
    ctx.fillStyle = '#f4f7fc';
    ctx.fillRect(-13.5, -44, 3, 9);
    ctx.fillStyle = '#e9e4da';
    ctx.strokeStyle = '#1c1f2a';
    ctx.lineWidth = 2;
    ctx.fillRect(-10, -48, 20, 34);
    ctx.strokeRect(-10, -48, 20, 34);
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-10, -48, 20, 12);
    ctx.beginPath();
    ctx.arc(0, -58, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8ad6ff';
    ctx.fillRect(-5, -61, 11, 5);
    if (m.cutting) {
      // Bright plasma arc snapping the cable!
      ctx.strokeStyle = '#a2e4ff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(10, -34);
      ctx.lineTo(42 + Math.sin(time * 48) * 8, -46);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  // 6) Diegetic beat pulse + anticipation charge ring around the projector/cradle
  // The boy sleeps in the cradle until the Coro breaks; afterwards he is awake beside it
  const childInCradle = boss.choirChildPresent !== false && !boss.defeated && boss.move !== 'mcBroken';
  if (!boss.defeated && childInCradle) {
    ctx.save();
    const baseR = 88 + beatPulse * 22 + (vuln ? 20 : 0);
    const halo = ctx.createRadialGradient(cx, cy, 18, cx, cy, baseR * 1.55);
    halo.addColorStop(
      0,
      vuln ? 'rgba(255, 224, 152, 0.34)' : 'rgba(155, 210, 255, 0.24)'
    );
    halo.addColorStop(1, 'rgba(130, 180, 240, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, baseR * 1.55, 0, Math.PI * 2);
    ctx.fill();

    // Anticipation charge ring before shockwave release
    if ((boss.choirChargeRing ?? 0) > 0) {
      const cr = boss.choirChargeRing ?? 0;
      ctx.strokeStyle = `rgba(255, 224, 158, ${0.4 + cr * 0.55})`;
      ctx.lineWidth = 3 + cr * 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 165 - cr * 105, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = vuln
      ? `rgba(255, 226, 152, ${0.62 + beatPulse * 0.35})`
      : `rgba(170, 210, 250, ${0.32 + beatPulse * 0.35})`;
    ctx.lineWidth = vuln ? 3 : 2;
    ctx.beginPath();
    ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 7) Berceuse lullaby tether pulling player inward + crisp slash-to-break arc
  if (boss.choirBerceuseActive && !boss.defeated) {
    const px = playerX + 14;
    const py = playerY + 24;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 224, 158, ${0.55 + Math.sin(time * 18) * 0.3})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.setLineDash([]);

    // Progress ring around pilgrim showing clearly to slash twice to snap free!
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

    // Two notches: one goes dark with each cut that snaps the thread
    for (let k = 0; k < 2; k++) {
      const lit = k < Math.max(0, 2 - (boss.choirBerceuseHits ?? 0));
      const nx = px + (k === 0 ? -7 : 7);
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

  // 8) Silver cradle cables + glass stasis dome protecting the sleeping Moon Child
  ctx.save();
  ctx.strokeStyle = boss.defeated ? 'rgba(130, 145, 175, 0.3)' : 'rgba(223, 158, 90, 0.65)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - 34, 50);
  ctx.lineTo(cx - 34, cy - 30);
  ctx.moveTo(cx + 34, 50);
  ctx.lineTo(cx + 34, cy - 30);
  ctx.stroke();

  // Concentric brass & silver cradle hoop
  ctx.strokeStyle = boss.defeated ? '#6f7e9a' : '#dbe9fb';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 48, 18, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (childInCradle) {
    drawMoonChildNpc(
      ctx,
      {
        id: 'cradle_moon_child',
        name: 'El Niño de la Luna',
        title: '',
        x: cx,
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
    const domeG = ctx.createRadialGradient(cx, cy - 10, 14, cx, cy - 10, domeR);
    domeG.addColorStop(0, `rgba(210, 238, 255, ${0.06 + wardFlash * 0.28})`);
    domeG.addColorStop(0.82, `rgba(148, 212, 255, ${0.14 + wardFlash * 0.32})`);
    domeG.addColorStop(1, `rgba(232, 246, 255, ${0.42 + wardFlash * 0.45})`);
    ctx.fillStyle = domeG;
    ctx.beginPath();
    ctx.arc(cx, cy - 10, domeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = wardFlash > 0 ? '#ffffff' : 'rgba(182, 224, 255, 0.56)';
    ctx.lineWidth = wardFlash > 0 ? 3.2 : 1.6;
    ctx.stroke();
  }
  ctx.restore();

  // 9) Live energy cables & orbiting Song Rings: the targets of the Coro. Dormant and dim while
  //    the cradle is empty (the boy has not climbed yet)
  if (boss.choirNodes && !boss.defeated) {
    for (const node of boss.choirNodes) {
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
        ctx.quadraticCurveTo(midX, midY, cx, cy - 10);
        ctx.stroke();
        ctx.restore();
      }

      // (one save for both paths: a leaked save here would drift every later draw off-screen)
      ctx.save();
      ctx.translate(node.x, node.y);
      if (!childInCradle) {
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

      // Solid luminous core: a ring you can hit, not a thin wireframe
      ctx.fillStyle = flash ? '#ffffff' : vuln ? '#ffe6a8' : '#b8e2ff';
      ctx.beginPath();
      ctx.arc(0, 0, node.radius * 0.48, 0, Math.PI * 2);
      ctx.fill();

      // Thick brass/silver hoop
      ctx.strokeStyle = flash ? '#ffffff' : vuln ? '#ffd670' : '#eef5ff';
      ctx.lineWidth = vuln ? 6 : 5;
      ctx.beginPath();
      ctx.arc(0, 0, node.radius + beatPulse * 4, 0, Math.PI * 2);
      ctx.stroke();

      // Retinue ticks turning with the beat
      ctx.save();
      ctx.rotate(time * (vuln ? 2.6 : 1.1) + node.wobble);
      ctx.strokeStyle = vuln ? '#ffe49e' : '#8ad6ff';
      ctx.lineWidth = 2;
      const rr = node.radius + 9 + beatPulse * 3;
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.arc(0, 0, rr, k * (Math.PI / 2) - 0.25, k * (Math.PI / 2) + 0.25);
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
      ctx.roundRect(cx - w * 0.5, cy - 224, w, 28, 6);
      ctx.fill();
      ctx.strokeStyle = vuln ? '#ffd97a' : '#9ad4ff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = vuln ? '#fff0c4' : '#e8f4ff';
      ctx.fillText(cue, cx, cy - 205);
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
