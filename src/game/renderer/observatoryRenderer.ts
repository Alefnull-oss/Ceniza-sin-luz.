import type { RenderState } from './types';

/**
 * 2.5D panoramic glass-domed Observatory vista rendered behind platforms/props
 * in `santuario_ojos`, `observatorio_roto`, and `nido_estelar`.
 */
export function drawObservatoryBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderState
): void {
  const roomId = state.room.id;
  const isPostBoss = roomId === 'santuario_ojos';
  const isApex = roomId === 'nido_estelar';
  const isBroken = roomId === 'observatorio_roto';
  const t = state.time;
  const parX = state.cameraX * 0.08;
  const parY = state.cameraY * 0.04;

  ctx.save();

  // 1. Deep 2.5D panoramic celestial sky seen through the giant conservatory dome
  const vistaGrad = ctx.createLinearGradient(0, 0, 0, height);
  if (isApex) {
    vistaGrad.addColorStop(0, '#070a18');
    vistaGrad.addColorStop(0.36, '#14203c');
    vistaGrad.addColorStop(0.7, '#222b44');
    vistaGrad.addColorStop(1, '#0d101c');
  } else if (isPostBoss) {
    vistaGrad.addColorStop(0, '#080d1b');
    vistaGrad.addColorStop(0.4, '#16243d');
    vistaGrad.addColorStop(0.72, '#272f42');
    vistaGrad.addColorStop(1, '#10121c');
  } else {
    vistaGrad.addColorStop(0, '#0b0917');
    vistaGrad.addColorStop(0.44, '#1d1b30');
    vistaGrad.addColorStop(0.74, '#32202a');
    vistaGrad.addColorStop(1, '#110d14');
  }
  ctx.fillStyle = vistaGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle etched constellation threads connecting outer stars beyond the glass
  ctx.save();
  ctx.strokeStyle = isApex
    ? 'rgba(206, 224, 246, 0.14)'
    : isPostBoss
      ? 'rgba(186, 212, 236, 0.10)'
      : 'rgba(218, 178, 168, 0.09)';
  ctx.lineWidth = 0.9;
  const nodes: [number, number][] = [
    [width * 0.14 - parX * 0.25, height * 0.22 - parY * 0.2],
    [width * 0.28 - parX * 0.25, height * 0.14 - parY * 0.2],
    [width * 0.39 - parX * 0.25, height * 0.27 - parY * 0.2],
    [width * 0.66 - parX * 0.25, height * 0.18 - parY * 0.2],
    [width * 0.79 - parX * 0.25, height * 0.12 - parY * 0.2],
    [width * 0.88 - parX * 0.25, height * 0.29 - parY * 0.2],
  ];
  ctx.beginPath();
  ctx.moveTo(nodes[0][0], nodes[0][1]);
  ctx.lineTo(nodes[1][0], nodes[1][1]);
  ctx.lineTo(nodes[2][0], nodes[2][1]);
  ctx.moveTo(nodes[3][0], nodes[3][1]);
  ctx.lineTo(nodes[4][0], nodes[4][1]);
  ctx.lineTo(nodes[5][0], nodes[5][1]);
  ctx.stroke();
  for (const [nx, ny] of nodes) {
    ctx.fillStyle = 'rgba(239, 231, 214, 0.42)';
    ctx.beginPath();
    ctx.arc(nx, ny, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Eclipsed false sun / moon + luminous corona
  const sunX = width * 0.51 - parX * 0.42;
  const sunY = height * (isApex ? 0.24 : 0.29) - parY * 0.36;
  const haloGrad = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, width * 0.36);
  if (isApex) {
    haloGrad.addColorStop(0, 'rgba(234, 240, 250, 0.34)');
    haloGrad.addColorStop(0.28, 'rgba(154, 188, 224, 0.16)');
    haloGrad.addColorStop(1, 'rgba(16, 24, 44, 0)');
  } else if (isPostBoss) {
    haloGrad.addColorStop(0, 'rgba(218, 232, 245, 0.30)');
    haloGrad.addColorStop(0.3, 'rgba(132, 168, 204, 0.14)');
    haloGrad.addColorStop(1, 'rgba(20, 30, 50, 0)');
  } else {
    haloGrad.addColorStop(0, 'rgba(232, 184, 152, 0.26)');
    haloGrad.addColorStop(0.35, 'rgba(154, 62, 74, 0.12)');
    haloGrad.addColorStop(1, 'rgba(20, 14, 24, 0)');
  }
  ctx.fillStyle = haloGrad;
  ctx.fillRect(0, 0, width, height);

  // Eclipse core & hairline brass corona ring
  const sunR = Math.min(width, height) * (isApex ? 0.095 : 0.082);
  ctx.fillStyle = '#070a12';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isBroken ? 'rgba(218, 128, 112, 0.52)' : 'rgba(208, 226, 244, 0.56)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Giant 2.5D rotating celestial armillary astrolabe rings outside the glass
  ctx.save();
  ctx.translate(sunX, sunY);
  const ringRadii = [width * 0.16, width * 0.225, width * 0.29];
  ringRadii.forEach((r, idx) => {
    ctx.save();
    ctx.rotate(t * (idx % 2 === 0 ? 0.032 : -0.022) + idx * 0.85);
    ctx.scale(1, 0.35 + idx * 0.095);
    ctx.strokeStyle = isBroken
      ? `rgba(182, 136, 114, ${0.24 - idx * 0.04})`
      : `rgba(194, 174, 132, ${0.28 - idx * 0.05})`;
    ctx.lineWidth = idx === 0 ? 2.2 : 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    if (idx === 1) {
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6));
        ctx.lineTo(Math.cos(a) * (r + 6), Math.sin(a) * (r + 6));
        ctx.stroke();
      }
    }
    // Orbiting brass planetoid bead
    const beadA = t * (0.14 - idx * 0.03) + idx * 2.1;
    ctx.fillStyle = isBroken ? 'rgba(220, 152, 126, 0.72)' : 'rgba(232, 206, 154, 0.78)';
    ctx.beginPath();
    ctx.arc(Math.cos(beadA) * r, Math.sin(beadA) * r, 4.2 - idx * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();

  // Distant sea of obsidian dunes, ruined viaduct arches & leaning observatory spires
  const drawVistaLayer = (
    baseY: number,
    amp: number,
    color: string,
    speed: number,
    spires: number[]
  ) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width + 40; x += 36) {
      const wx = x + state.cameraX * speed;
      const y =
        baseY +
        Math.sin(wx * 0.004) * amp +
        Math.cos(wx * 0.0018 + baseY * 0.02) * amp * 0.65;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Distant leaning ruined observatory spires rising from the mist
    for (const sx of spires) {
      const tx = ((sx - state.cameraX * speed * 1.15) % (width + 420) + (width + 420)) % (width + 420) - 210;
      const th = 78 + (sx % 7) * 19;
      const tw = 16 + (sx % 3) * 8;
      ctx.save();
      ctx.translate(tx, baseY + 12);
      ctx.rotate(((sx % 5) - 2) * 0.032);
      ctx.fillStyle = color;
      ctx.fillRect(-tw / 2, -th, tw, th + 130);
      ctx.beginPath();
      ctx.arc(0, -th, tw * 0.65, Math.PI, 0);
      ctx.fill();
      ctx.restore();
    }
  };

  if (!isApex) {
    drawVistaLayer(height * 0.56 - parY * 0.2, 20, isPostBoss ? '#152034' : '#241722', 0.14, [180, 560, 940, 1290]);
    drawVistaLayer(height * 0.67 - parY * 0.34, 28, isPostBoss ? '#0f1625' : '#181018', 0.28, [80, 420, 790, 1120]);
  } else {
    // High above the clouds in Nido Estelar: distant cloud banks & silhouette of sister domes
    drawVistaLayer(height * 0.72 - parY * 0.22, 24, '#11182c', 0.14, [240, 720, 1180]);
  }

  // Atmospheric silver/ash mist band outside the conservatory panes
  const fogGrad = ctx.createLinearGradient(0, height * 0.48, 0, height * 0.86);
  fogGrad.addColorStop(0, 'rgba(180, 204, 228, 0)');
  fogGrad.addColorStop(0.55, isBroken ? 'rgba(188, 126, 122, 0.10)' : 'rgba(164, 194, 224, 0.12)');
  fogGrad.addColorStop(1, 'rgba(8, 10, 16, 0.42)');
  ctx.fillStyle = fogGrad;
  ctx.fillRect(0, height * 0.45, width, height * 0.45);

  // Volumetric moonlight rays slanting through the glass dome
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 4; i++) {
    const bx = ((i * 390 + 110 - state.cameraX * 0.22) % (width + 440) + (width + 440)) % (width + 440) - 200;
    const beamGrad = ctx.createLinearGradient(bx, 0, bx - 140, height * 0.86);
    beamGrad.addColorStop(0, isBroken ? 'rgba(218, 174, 162, 0.06)' : 'rgba(202, 226, 248, 0.075)');
    beamGrad.addColorStop(1, 'rgba(160, 190, 220, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx + 86, 0);
    ctx.lineTo(bx - 120, height * 0.88);
    ctx.lineTo(bx - 210, height * 0.88);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Converging silver threads in Nido Estelar's upper dome
  if (isApex) {
    ctx.save();
    ctx.strokeStyle = 'rgba(232, 226, 214, 0.11)';
    ctx.lineWidth = 1;
    const apexX = width * 0.5 - state.cameraX * 0.12;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(apexX + i * 24, 0);
      ctx.quadraticCurveTo(apexX + i * 68, height * 0.34, apexX + i * 115, height * 0.72);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Ornate wrought-iron & tarnished-brass conservatory dome ribs (2.5D foreground parallax)
  const archSpan = 360;
  const parallaxX = state.cameraX * 0.48;
  const startArch = Math.floor(parallaxX / archSpan) * archSpan - archSpan;
  const ribDark = isBroken ? '#221c22' : '#1b202e';
  const brassTrim = isBroken ? 'rgba(176, 132, 98, 0.34)' : 'rgba(192, 168, 122, 0.38)';
  const mullionCol = isBroken ? 'rgba(54, 42, 48, 0.84)' : 'rgba(44, 52, 72, 0.85)';

  for (let ax = startArch; ax < parallaxX + width + archSpan * 1.5; ax += archSpan) {
    const sx = ax - parallaxX;

    // Main vertical gothic conservatory stanchion
    ctx.fillStyle = ribDark;
    ctx.fillRect(sx - 7, 0, 14, height);
    ctx.strokeStyle = brassTrim;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sx - 5, 0);
    ctx.lineTo(sx - 5, height);
    ctx.stroke();

    // Pointed conservatory lancet arch overhead
    ctx.strokeStyle = ribDark;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(sx, height * 0.33);
    ctx.quadraticCurveTo(sx + archSpan * 0.22, height * 0.05, sx + archSpan * 0.5, -18);
    ctx.quadraticCurveTo(sx + archSpan * 0.78, height * 0.05, sx + archSpan, height * 0.33);
    ctx.stroke();

    // Inner brass arch filigree
    ctx.strokeStyle = brassTrim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx + 6, height * 0.33);
    ctx.quadraticCurveTo(sx + archSpan * 0.24, height * 0.08, sx + archSpan * 0.5, -8);
    ctx.quadraticCurveTo(sx + archSpan * 0.76, height * 0.08, sx + archSpan - 6, height * 0.33);
    ctx.stroke();

    // Delicate rose-tracery medallion in arch spandrel
    const medX = sx + archSpan * 0.5;
    const medY = height * 0.16;
    ctx.strokeStyle = mullionCol;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(medX, medY, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = brassTrim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(medX, medY, 11, 0, Math.PI * 2);
    ctx.stroke();

    // Horizontal glazing transoms + vertical slender mullions
    ctx.strokeStyle = mullionCol;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, height * 0.33);
    ctx.lineTo(sx + archSpan, height * 0.33);
    ctx.moveTo(sx, height * 0.56);
    ctx.lineTo(sx + archSpan, height * 0.56);
    ctx.moveTo(sx + archSpan * 0.5, height * 0.33);
    ctx.lineTo(sx + archSpan * 0.5, height * 0.76);
    ctx.stroke();

    // Fine fracture spiderwebs on broken glass panes (stronger in observatorio_roto)
    if (isBroken || Math.abs(Math.round(ax)) % (archSpan * 2) === 0) {
      ctx.strokeStyle = 'rgba(218, 236, 250, 0.24)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(sx + archSpan * 0.26, height * 0.33);
      ctx.lineTo(sx + archSpan * 0.35, height * 0.44);
      ctx.lineTo(sx + archSpan * 0.41, height * 0.41);
      ctx.lineTo(sx + archSpan * 0.48, height * 0.53);
      if (isBroken) {
        ctx.moveTo(sx + archSpan * 0.35, height * 0.44);
        ctx.lineTo(sx + archSpan * 0.28, height * 0.52);
      }
      ctx.stroke();
    }
  }

  // Carved stone conservatory wainscot sill along the lower perimeter
  const sillY = height * 0.74;
  const sillGrad = ctx.createLinearGradient(0, sillY, 0, height);
  sillGrad.addColorStop(0, 'rgba(10, 12, 18, 0.0)');
  sillGrad.addColorStop(0.25, 'rgba(14, 16, 26, 0.58)');
  sillGrad.addColorStop(1, 'rgba(6, 7, 12, 0.88)');
  ctx.fillStyle = sillGrad;
  ctx.fillRect(0, sillY, width, height - sillY);

  ctx.restore();
}

/**
 * Draws properly grounded world-space observatory centerpieces:
 * - Meridian Brass Refractor Telescope mounted squarely on its raised plinth (`santuario_ojos` / `observatorio_roto`)
 * - Grand Celestial Thread Loom Arch behind the oculus (`nido_estelar`)
 */
export function drawObservatoryInteriorProps(
  ctx: CanvasRenderingContext2D,
  state: RenderState
): void {
  const roomId = state.room.id;
  if (roomId === 'nido_estelar') {
    drawCelestialLoomArch(ctx, state);
    return;
  }

  const isPostBoss = roomId === 'santuario_ojos';
  // Match the exact raised plinth centers & top Y coordinates in upperRooms.ts!
  const baseX = isPostBoss ? 880 : 790;
  const floorY = isPostBoss ? 676 : 668;

  ctx.save();
  ctx.translate(baseX, floorY);

  // Subtle wall-projected celestial degree arc behind the telescope
  ctx.strokeStyle = isPostBoss ? 'rgba(182, 206, 228, 0.14)' : 'rgba(206, 152, 134, 0.12)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, -116, 138, -Math.PI * 0.88, -Math.PI * 0.12);
  ctx.stroke();

  // Heavy riveted stone-and-brass meridian pedestal anchored squarely onto floorY
  ctx.fillStyle = '#1b1d28';
  ctx.strokeStyle = '#585e74';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-48, 0);
  ctx.lineTo(-34, -22);
  ctx.lineTo(34, -22);
  ctx.lineTo(48, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Brass tripod struts rising from pedestal to azimuth yoke
  ctx.strokeStyle = '#473a2f';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-28, -22);
  ctx.lineTo(0, -114);
  ctx.lineTo(28, -22);
  ctx.moveTo(0, -114);
  ctx.lineTo(0, -22);
  ctx.stroke();

  // Geared brass azimuth circle & vernier dial
  ctx.strokeStyle = '#c49d62';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -116, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#241e19';
  ctx.beginPath();
  ctx.arc(0, -116, 10, 0, Math.PI * 2);
  ctx.fill();

  // Angled brass refractor barrel aiming out through the glass dome
  ctx.translate(0, -116);
  ctx.rotate(isPostBoss ? -0.42 : -0.58);

  // Brass counterweight rod
  ctx.strokeStyle = '#8b6f47';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.lineTo(0, 44);
  ctx.stroke();
  ctx.fillStyle = '#b89156';
  ctx.beginPath();
  ctx.arc(0, 44, 8, 0, Math.PI * 2);
  ctx.fill();

  const tubeGrad = ctx.createLinearGradient(0, -20, 0, 20);
  tubeGrad.addColorStop(0, '#d2ad74');
  tubeGrad.addColorStop(0.42, '#785e40');
  tubeGrad.addColorStop(1, '#291f17');
  ctx.fillStyle = tubeGrad;
  ctx.strokeStyle = '#0c0a09';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-82, -9);
  ctx.lineTo(138, -21);
  ctx.lineTo(138, 21);
  ctx.lineTo(-82, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Small parallel finder scope on top
  ctx.fillStyle = '#8c7048';
  ctx.fillRect(-16, -26, 74, 7);

  // Polished brass rings along barrel
  ctx.strokeStyle = '#e0be84';
  ctx.lineWidth = 4;
  for (const rx of [-38, 16, 72, 132]) {
    const hw = 9 + ((rx + 82) / 220) * 12;
    ctx.beginPath();
    ctx.moveTo(rx, -hw);
    ctx.lineTo(rx, hw);
    ctx.stroke();
  }

  // Objective lens glint
  ctx.fillStyle = isPostBoss ? '#bee2f7' : '#d8aeb6';
  ctx.beginPath();
  ctx.ellipse(140, 0, 5.5, 19, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCelestialLoomArch(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const cx = 880;
  const floorY = 700;
  const t = state.time;

  ctx.save();
  ctx.translate(cx, floorY);

  // Twin slender bone-and-brass loom pillars framing the central oculus opening
  for (const side of [-1, 1]) {
    const px = side * 195;
    ctx.fillStyle = '#181c2a';
    ctx.fillRect(px - 10, -340, 20, 340);
    ctx.strokeStyle = 'rgba(202, 178, 132, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(px - 10, -340, 20, 340);
  }

  // Overhead astrolabe crown ring spanning the two pillars
  ctx.strokeStyle = 'rgba(202, 178, 132, 0.44)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -355, 196, Math.PI, 0);
  ctx.stroke();

  // Gently swaying silver silk threads rising from the loom arch into the ceiling stars
  ctx.strokeStyle = 'rgba(232, 226, 214, 0.18)';
  ctx.lineWidth = 1;
  for (let i = -4; i <= 4; i++) {
    const x0 = i * 38;
    const sway = Math.sin(t * 0.9 + i * 0.7) * 6;
    ctx.beginPath();
    ctx.moveTo(x0, -355 - Math.sqrt(Math.max(0, 196 * 196 - x0 * x0)) * 0.45);
    ctx.quadraticCurveTo(x0 + sway, -540, x0 * 1.25, -700);
    ctx.stroke();
  }

  ctx.restore();
}
