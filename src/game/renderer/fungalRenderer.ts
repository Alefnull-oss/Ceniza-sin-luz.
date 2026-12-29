import type { PropDeco } from '../types';
import type { DrawGlowFn, RenderState } from './types';

export interface WatchTarget {
  x: number;
  y: number;
  active: boolean;
}

/**
 * Draws the exact 7-circle sacred geometry motif ("Seed of Life"):
 * one central circle surrounded by six overlapping circles of equal radius,
 * forming a luminous six-petal rosette at the center.
 */
export function drawSeedOfLife(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  strokeStyle: string,
  lineWidth = 1.15,
  rotation = 0,
  alpha = 1
): void {
  if (radius <= 0.4 || alpha <= 0.01) return;
  ctx.save();
  ctx.translate(cx, cy);
  if (rotation !== 0) ctx.rotate(rotation);
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;

  // Center circle
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Six surrounding overlapping circles at equal radial distance
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * radius, Math.sin(a) * radius, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws an unsettling pale eye that stares directly toward the target point.
 * Eyelids subtly slant inward into a silent, hateful glare as proximity/disturbance rises.
 */
function drawWatchfulEye(
  ctx: CanvasRenderingContext2D,
  eyeX: number,
  eyeY: number,
  targetX: number,
  targetY: number,
  rx: number,
  ry: number,
  time: number,
  seed: number,
  glare: number,
  drawGlow?: DrawGlowFn,
  isWorldSpace = true
): void {
  // Rare, unnatural synchronized-feeling blink
  const blinkCycle = Math.sin(time * 0.48 + seed * 1.9);
  const openAmt = blinkCycle > 0.965 ? 0.14 : 1;

  const dx = targetX - eyeX;
  const dy = targetY - eyeY;
  const dist = Math.hypot(dx, dy) || 1;
  const maxShiftX = rx * 0.42;
  const maxShiftY = ry * 0.34;
  const gazeX = (dx / dist) * Math.min(1, dist / 240) * maxShiftX;
  const gazeY = (dy / dist) * Math.min(1, dist / 240) * maxShiftY;

  // Subtle hateful tension tremor when player intrudes closely
  const jitter = glare > 0.35 ? Math.sin(time * 28 + seed * 7.3) * 0.55 * glare : 0;

  if (drawGlow && isWorldSpace) {
    drawGlow(ctx, glare > 0.55 ? 'crimson' : 'ivory', eyeX, eyeY, rx * 3.4, 0.24 + glare * 0.2);
  }

  ctx.save();
  ctx.translate(eyeX + jitter, eyeY);
  ctx.scale(1, openAmt);

  // Outer pale sclera shaped slightly narrowed in silent fury
  const lidPinch = glare * ry * 0.24;
  ctx.beginPath();
  ctx.moveTo(-rx, lidPinch * 0.25);
  ctx.quadraticCurveTo(0, -ry + lidPinch, rx, -lidPinch * 0.1);
  ctx.quadraticCurveTo(0, ry - lidPinch * 0.35, -rx, lidPinch * 0.25);
  ctx.closePath();

  const scleraGrad = ctx.createRadialGradient(gazeX * 0.3, gazeY * 0.3, 0.5, 0, 0, rx);
  scleraGrad.addColorStop(0, '#faf6ec');
  scleraGrad.addColorStop(0.75, '#ddd6c7');
  scleraGrad.addColorStop(1, glare > 0.4 ? '#8f474e' : '#85807b');
  ctx.fillStyle = scleraGrad;
  ctx.fill();

  // Clip interior iris/veins/pupil to eyelid shape
  ctx.save();
  ctx.clip();

  // Faint crimson irritation veins creeping from the outer corners
  if (glare > 0.18) {
    ctx.strokeStyle = `rgba(148, 36, 46, ${0.22 + glare * 0.42})`;
    ctx.lineWidth = 0.85;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * rx * 0.95, 0);
      ctx.quadraticCurveTo(side * rx * 0.65, -ry * 0.28, side * rx * 0.46, -ry * 0.08);
      ctx.moveTo(side * rx * 0.95, ry * 0.12);
      ctx.quadraticCurveTo(side * rx * 0.68, ry * 0.26, side * rx * 0.5, ry * 0.08);
      ctx.stroke();
    }
  }

  // Pale bone-amber iris ring locked onto the player
  const irisR = Math.max(2.2, ry * 0.68);
  ctx.fillStyle = glare > 0.5 ? '#c79b74' : '#cfc5ad';
  ctx.beginPath();
  ctx.arc(gazeX, gazeY, irisR, 0, Math.PI * 2);
  ctx.fill();

  // Narrow, unblinking hostile vertical-slit pupil
  const pupilW = Math.max(1.0, irisR * (0.34 - glare * 0.1));
  const pupilH = Math.max(2.2, irisR * 0.92);
  ctx.fillStyle = '#07080d';
  ctx.beginPath();
  ctx.ellipse(gazeX, gazeY, pupilW, pupilH, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cold wet specular pinpoint reflecting the false starlight
  ctx.fillStyle = '#fffdf8';
  ctx.beginPath();
  ctx.arc(gazeX - irisR * 0.24, gazeY - irisR * 0.26, Math.max(0.8, rx * 0.09), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Crisp upper & lower dark eyelids angled slightly inward (silent glare)
  ctx.strokeStyle = glare > 0.4 ? '#2b0d14' : '#11121a';
  ctx.lineWidth = Math.max(1.3, rx * 0.14);
  ctx.beginPath();
  ctx.moveTo(-rx * 1.08, -lidPinch * 0.45);
  ctx.quadraticCurveTo(0, -ry + lidPinch * 1.15, rx * 1.08, lidPinch * 0.15);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(18, 16, 22, 0.72)';
  ctx.lineWidth = Math.max(0.9, rx * 0.08);
  ctx.beginPath();
  ctx.moveTo(-rx, lidPinch * 0.25);
  ctx.quadraticCurveTo(0, ry - lidPinch * 0.35, rx, -lidPinch * 0.1);
  ctx.stroke();

  ctx.restore();
}

/**
 * Atmospheric vaulted-ossuary & shattered-conservatory backdrop for secret infected rooms.
 * Features hanging white silk-mycelium veils, cracked glass mullions, Seed-of-Life floating
 * spores, and silent alcoves of hostile eyes staring straight at the player.
 */
export function drawFungalBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderState
): void {
  const t = state.time;
  const parX = state.cameraX * 0.14;
  const isGreenhouse = state.room.id === 'invernadero_micelio';
  const playerScreenX = state.player.x + state.player.w * 0.5 - state.cameraX;
  const playerScreenY = state.player.y + state.player.h * 0.38 - state.cameraY;

  ctx.save();

  // Deep clinical-slate, bone-mist & cold-obsidian cavern wash
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#05060b');
  bg.addColorStop(0.32, isGreenhouse ? '#0f1420' : '#0e1019');
  bg.addColorStop(0.68, isGreenhouse ? '#1a202d' : '#181924');
  bg.addColorStop(1, '#08090e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Giant etched Seed-of-Life celestial glass rose faintly looming in the far background
  ctx.save();
  const roseX = width * 0.5 - (state.cameraX * 0.05) % 240;
  const roseY = height * 0.28;
  drawSeedOfLife(
    ctx,
    roseX,
    roseY,
    Math.min(width, height) * 0.145,
    isGreenhouse ? 'rgba(218, 224, 232, 0.09)' : 'rgba(232, 224, 210, 0.065)',
    1.5,
    t * 0.015,
    1
  );
  ctx.restore();

  // Far recessed conservatory ribs & shattered glass panes (in greenhouse)
  if (isGreenhouse) {
    const paneW = 140;
    const pStart = Math.floor((state.cameraX * 0.09) / paneW) * paneW - paneW;
    ctx.strokeStyle = 'rgba(130, 148, 168, 0.12)';
    ctx.lineWidth = 1.2;
    for (let px = pStart; px < state.cameraX * 0.09 + width + paneW; px += paneW) {
      const sx = px - state.cameraX * 0.09;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, height * 0.85);
      ctx.stroke();
      for (let py = height * 0.18; py < height * 0.72; py += 120) {
        ctx.beginPath();
        ctx.moveTo(sx, py);
        ctx.lineTo(sx + paneW, py);
        ctx.stroke();
      }
    }
  }

  // Distant vaulted stone arches draped with heavy mycelial curtains & staring alcove eyes
  const archSpan = 300;
  const startArch = Math.floor(parX / archSpan) * archSpan - archSpan;
  for (let ax = startArch; ax < parX + width + archSpan * 1.5; ax += archSpan) {
    const sx = ax - parX;
    const archSeed = Math.abs(Math.round(ax / archSpan));

    // Recessed dark stone arch shadow
    ctx.fillStyle = 'rgba(9, 10, 16, 0.65)';
    ctx.beginPath();
    ctx.moveTo(sx + 18, height);
    ctx.lineTo(sx + 18, height * 0.3);
    ctx.quadraticCurveTo(sx + archSpan * 0.5, height * 0.08, sx + archSpan - 18, height * 0.3);
    ctx.lineTo(sx + archSpan - 18, height);
    ctx.closePath();
    ctx.fill();

    // Thick vaulted stone rib
    ctx.strokeStyle = 'rgba(30, 34, 48, 0.94)';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(sx, height);
    ctx.lineTo(sx, height * 0.28);
    ctx.quadraticCurveTo(sx + archSpan * 0.5, height * 0.04, sx + archSpan, height * 0.28);
    ctx.lineTo(sx + archSpan, height);
    ctx.stroke();

    // Pale ivory rim highlight along inner arch edge
    ctx.strokeStyle = 'rgba(222, 220, 212, 0.11)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Branching bone-white fungal hyphae veils festooned across each arch
    ctx.strokeStyle = 'rgba(232, 232, 226, 0.16)';
    ctx.lineWidth = 1.15;
    for (let k = 1; k <= 5; k++) {
      const hx = sx + (archSpan / 6) * k;
      const sag = 28 + ((k * 23 + archSeed * 17) % 52);
      const sway = Math.sin(t * 0.7 + k * 1.1 + archSeed) * 3.5;
      ctx.beginPath();
      ctx.moveTo(sx + archSpan * 0.5, height * 0.12);
      ctx.quadraticCurveTo(hx + sway * 0.5, height * 0.25 + sag, hx + sway + (k % 2 === 0 ? 16 : -16), height * 0.48 + sag);
      ctx.stroke();
    }

    // Silent watchful eyes peering out from the dark alcoves of every arch, locked onto the player
    if (!state.isTitle) {
      const alcoveEyeX = sx + archSpan * 0.5;
      const alcoveEyeY = height * 0.27 + (archSeed % 2 === 0 ? 16 : -6);
      const eyeDist = Math.hypot(playerScreenX - alcoveEyeX, playerScreenY - alcoveEyeY);
      const glare = Math.max(0.28, Math.min(1, 1.05 - eyeDist / 680));
      drawWatchfulEye(
        ctx,
        alcoveEyeX,
        alcoveEyeY,
        playerScreenX,
        playerScreenY,
        14,
        7.5,
        t,
        archSeed * 3.7 + 1,
        glare,
        undefined,
        false
      );

      // Pair of smaller peering eyes hidden deeper in the shadows of alternate arches
      if (archSeed % 2 === 1) {
        drawWatchfulEye(
          ctx,
          alcoveEyeX - 46,
          height * 0.42,
          playerScreenX,
          playerScreenY,
          8.5,
          4.5,
          t,
          archSeed * 5.1 + 2,
          Math.max(0.22, glare * 0.85),
          undefined,
          false
        );
        drawWatchfulEye(
          ctx,
          alcoveEyeX + 42,
          height * 0.39,
          playerScreenX,
          playerScreenY,
          7.5,
          4.0,
          t,
          archSeed * 7.3 + 4,
          Math.max(0.22, glare * 0.85),
          undefined,
          false
        );
      }
    }
  }

  // Soft ghostly bone-white spore mist pooling near the lower vault
  const mist = ctx.createLinearGradient(0, height * 0.52, 0, height);
  mist.addColorStop(0, 'rgba(226, 228, 234, 0)');
  mist.addColorStop(0.62, 'rgba(218, 222, 230, 0.11)');
  mist.addColorStop(1, 'rgba(10, 11, 16, 0.72)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, height * 0.52, width, height * 0.48);

  // Slow rising luminescent Seed-of-Life fungal spore particles (exact 7-circle geometry)
  for (let i = 0; i < 24; i++) {
    const sx = (((i * 113 - state.cameraX * 0.24 + Math.sin(t * 0.55 + i * 1.4) * 28) % width) + width) % width;
    const sy = (((height - ((t * (10 + (i % 5) * 2.8) + i * 71) % (height * 0.94))) % height) + height) % height;
    const pulse = 0.22 + Math.sin(t * 1.8 + i * 1.7) * 0.14;
    const r = 2.6 + (i % 4) * 1.35;
    const rot = t * (i % 2 === 0 ? 0.28 : -0.22) + i * 0.6;
    drawSeedOfLife(
      ctx,
      sx,
      sy,
      r,
      i % 5 === 0 ? '#f6e7c6' : '#f0ede4',
      0.85 + (i % 3) * 0.12,
      rot,
      Math.max(0.1, pulse)
    );
  }

  // Subtle fine glowing spore specks floating alongside the Seed of Life rosettes
  for (let i = 0; i < 20; i++) {
    const sx = (((i * 89 - state.cameraX * 0.3 + Math.cos(t * 0.7 + i * 2.1) * 18) % width) + width) % width;
    const sy = (((height - ((t * (16 + (i % 4) * 4) + i * 53) % height)) % height) + height) % height;
    const pulse = 0.24 + Math.sin(t * 2.6 + i) * 0.18;
    ctx.fillStyle = `rgba(246, 242, 232, ${Math.max(0.08, pulse)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.1 + (i % 2) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws a world-space cluster of hostile eyes embedded in the sealed room's stone walls
 * and fungal webbing that open and lock onto the player without a single word of text.
 */
export function drawFungalWatcherEyes(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  drawGlow: DrawGlowFn
): void {
  if (state.room.biome !== 'fungal' || state.isTitle) return;
  const px = state.player.x + state.player.w * 0.5;
  const py = state.player.y + state.player.h * 0.35;
  const t = state.time;

  const isGreenhouse = state.room.id === 'invernadero_micelio';
  const watchers = isGreenhouse
    ? [
        { x: 165, y: 270, rx: 14, ry: 7.5, seed: 11 },
        { x: 430, y: 215, rx: 11, ry: 6, seed: 12 },
        { x: 690, y: 175, rx: 16, ry: 8.5, seed: 13 },
        { x: 1090, y: 185, rx: 15, ry: 8, seed: 14 },
        { x: 1310, y: 255, rx: 12, ry: 6.5, seed: 15 },
        { x: 1615, y: 245, rx: 17, ry: 9, seed: 16 },
        { x: 1485, y: 390, rx: 11, ry: 6, seed: 17 },
      ]
    : [
        { x: 195, y: 240, rx: 13, ry: 7, seed: 21 },
        { x: 520, y: 185, rx: 16, ry: 8.5, seed: 22 },
        { x: 960, y: 195, rx: 18, ry: 9.5, seed: 23 },
        { x: 1245, y: 285, rx: 12, ry: 6.5, seed: 24 },
        { x: 1525, y: 220, rx: 15, ry: 8, seed: 25 },
      ];

  for (const w of watchers) {
    const dist = Math.hypot(px - w.x, py - w.y);
    const glare = Math.max(0.32, Math.min(1, 1.15 - dist / 540));

    // Faint pale fungal socket tendrils cradling each staring eye
    ctx.save();
    ctx.strokeStyle = `rgba(228, 224, 214, ${0.18 + glare * 0.2})`;
    ctx.lineWidth = 1.1;
    for (let k = -1; k <= 1; k += 2) {
      ctx.beginPath();
      ctx.moveTo(w.x + k * w.rx * 0.85, w.y);
      ctx.quadraticCurveTo(w.x + k * (w.rx + 18), w.y - 10, w.x + k * (w.rx + 28), w.y - 26);
      ctx.moveTo(w.x + k * w.rx * 0.72, w.y + 4);
      ctx.quadraticCurveTo(w.x + k * (w.rx + 12), w.y + 18, w.x + k * (w.rx + 22), w.y + 30);
      ctx.stroke();
    }
    ctx.restore();

    drawWatchfulEye(ctx, w.x, w.y, px, py, w.rx, w.ry, t, w.seed, glare, drawGlow, true);
  }
}

/**
 * Draws detailed white-star infected insect husks, hanging fungal corpses,
 * spore clusters, broken glass incubators, and observatory furniture.
 */
export function drawSpecialProp(
  ctx: CanvasRenderingContext2D,
  prop: PropDeco,
  time: number,
  drawGlow: DrawGlowFn,
  playerLook?: WatchTarget
): boolean {
  // Compute target in prop's local coordinate space (accounting for scale and horizontal flip)
  const s = prop.scale ?? 1;
  const localTarget = playerLook?.active
    ? {
        x: ((playerLook.x - prop.x) / s) * (prop.flip ? -1 : 1),
        y: (playerLook.y - prop.y) / s,
      }
    : undefined;

  switch (prop.kind) {
    case 'cordycepsHusk':
      drawCordycepsHusk(ctx, prop.x, time, drawGlow, localTarget);
      return true;
    case 'hangingCordyceps':
      drawHangingCordyceps(ctx, prop.x, time, drawGlow, localTarget);
      return true;
    case 'myceliumCluster':
      drawMyceliumCluster(ctx, prop.x, time, drawGlow);
      return true;
    case 'brokenIncubator':
      drawBrokenIncubator(ctx, prop.x, time, drawGlow, localTarget);
      return true;
    case 'celestialOrrery':
      drawCelestialOrrery(ctx, time, drawGlow);
      return true;
    case 'observatoryDesk':
      drawObservatoryDesk(ctx, time, drawGlow);
      return true;
    default:
      return false;
  }
}

/**
 * Highly detailed calcified insect carcass overtaken by the pale distant star:
 * segmented chitin plates, torn veined wings, splayed jointed legs, open hollow eyes
 * weeping white veins, and tall branching stalks crowned with Seed-of-Life halos and
 * hateful staring eyes that track the player.
 */
function drawCordycepsHusk(
  ctx: CanvasRenderingContext2D,
  seedX: number,
  time: number,
  drawGlow: DrawGlowFn,
  localTarget?: { x: number; y: number }
): void {
  // Spreading mycelial root mat and creeping white veins anchoring the corpse to the bone floor
  ctx.fillStyle = 'rgba(226, 224, 218, 0.20)';
  ctx.beginPath();
  ctx.ellipse(0, -1, 46, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(236, 232, 222, 0.36)';
  ctx.lineWidth = 1.25;
  for (const side of [-1, 1]) {
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.moveTo(side * (12 + r * 6), -3);
      ctx.quadraticCurveTo(side * (26 + r * 11), -8 + r * 3, side * (42 + r * 12), 1);
      ctx.stroke();
    }
  }

  // Torn, translucent ash-moth / beetle wing remnants fanning behind the carapace
  ctx.save();
  ctx.fillStyle = 'rgba(182, 188, 200, 0.14)';
  ctx.strokeStyle = 'rgba(218, 222, 230, 0.34)';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(-4, -22);
  ctx.quadraticCurveTo(-30, -44, -46, -26);
  ctx.lineTo(-34, -20);
  ctx.lineTo(-42, -12);
  ctx.quadraticCurveTo(-24, -10, -4, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wing veins
  ctx.strokeStyle = 'rgba(228, 226, 218, 0.2)';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(-6, -20);
  ctx.lineTo(-38, -26);
  ctx.moveTo(-8, -18);
  ctx.lineTo(-32, -16);
  ctx.stroke();
  ctx.restore();

  // Articulated curled chitin legs encased in pale fungal dust
  const legs = [
    { hx: -20, hy: -10, kx: -31, ky: -16, fx: -37, fy: 0 },
    { hx: -10, hy: -9, kx: -19, ky: -18, fx: -26, fy: 0 },
    { hx: 1, hy: -9, kx: -5, ky: -16, fx: -10, fy: 0 },
    { hx: 10, hy: -10, kx: 19, ky: -18, fx: 25, fy: 0 },
    { hx: 18, hy: -11, kx: 28, ky: -15, fx: 34, fy: 0 },
  ];
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const lg of legs) {
    ctx.strokeStyle = '#333642';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(lg.hx, lg.hy);
    ctx.lineTo(lg.kx, lg.ky);
    ctx.lineTo(lg.fx, lg.fy);
    ctx.stroke();

    // Pale calcified edge highlight & swollen fungal knee joint
    ctx.strokeStyle = '#b9b6ae';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.fillStyle = '#ece8de';
    ctx.beginPath();
    ctx.arc(lg.kx, lg.ky, 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hollowed segmented abdomen (overlapping armored plates)
  const abGrad = ctx.createLinearGradient(-34, -28, 4, -4);
  abGrad.addColorStop(0, '#191b26');
  abGrad.addColorStop(0.55, '#2b2e3c');
  abGrad.addColorStop(1, '#181a24');
  ctx.fillStyle = abGrad;
  ctx.strokeStyle = '#a8aab4';
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.ellipse(-14, -15, 22, 13, -0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Abdomen plate ridge lines & cracked fissures leaking pale white spores
  ctx.strokeStyle = 'rgba(232, 228, 218, 0.44)';
  ctx.lineWidth = 1.1;
  for (const sx of [-24, -16, -8]) {
    ctx.beginPath();
    ctx.moveTo(sx, -26);
    ctx.quadraticCurveTo(sx - 4, -15, sx + 1, -4);
    ctx.stroke();
  }

  // Segmented thorax carapace
  ctx.fillStyle = '#252836';
  ctx.strokeStyle = '#b8b6b0';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(6, -18, 12, 10.5, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head shell (slightly split open where the crown bursts out)
  ctx.fillStyle = '#2d3140';
  ctx.strokeStyle = '#ccc8be';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(20, -19, 12.5, 10.5, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Curved serrated mandibles & limp drooping antenna
  ctx.strokeStyle = '#c8c2b4';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(30, -15);
  ctx.quadraticCurveTo(37, -12, 39, -6);
  ctx.moveTo(27, -11);
  ctx.quadraticCurveTo(33, -7, 35, -3);
  ctx.stroke();

  ctx.strokeStyle = '#8b8882';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(22, -28);
  ctx.quadraticCurveTo(34, -36, 41, -24);
  ctx.stroke();

  // Hollow weeping eye socket on the dead husk
  ctx.fillStyle = '#08090e';
  ctx.beginPath();
  ctx.ellipse(23, -20, 3.0, 4.0, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 238, 228, 0.72)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(23, -16);
  ctx.quadraticCurveTo(22, -10, 20, -6);
  ctx.stroke();

  // Calcified white branching fruiting stalks bursting from thorax & split crown
  const stalks = [
    { sx: 16, sy: -26, cx: 28, cy: -66, ex: 20, ey: -108, r: 9.8, hasEye: true, halo: true },
    { sx: 4, sy: -26, cx: -16, cy: -62, ex: -22, ey: -94, r: 7.8, hasEye: true, halo: false },
    { sx: -16, sy: -23, cx: -35, cy: -52, ex: -42, ey: -74, r: 5.8, hasEye: false, halo: false },
    { sx: 21, sy: -24, cx: 43, cy: -48, ex: 45, ey: -76, r: 6.2, hasEye: false, halo: false },
  ];

  for (let i = 0; i < stalks.length; i++) {
    const st = stalks[i];
    const sway = Math.sin(time * 1.15 + seedX * 0.02 + i * 1.4) * 2.8;
    const tipX = st.ex + sway;
    const tipY = st.ey;

    // Outer fibrous bone-white stalk
    ctx.strokeStyle = '#d4cfc2';
    ctx.lineWidth = 4.0 - i * 0.45;
    ctx.beginPath();
    ctx.moveTo(st.sx, st.sy);
    ctx.quadraticCurveTo(st.cx + sway * 0.4, st.cy, tipX, tipY);
    ctx.stroke();

    // Inner bright ivory spine & delicate fungal collar rings
    ctx.strokeStyle = '#fcfaf4';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    const midX = (st.sx + 2 * (st.cx + sway * 0.4) + tipX) * 0.25;
    const midY = (st.sy + 2 * st.cy + tipY) * 0.25;
    ctx.strokeStyle = 'rgba(182, 176, 162, 0.72)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(midX, midY, 4.2 - i * 0.4, 1.8, 0.2, 0, Math.PI * 2);
    ctx.stroke();

    // Small lateral sprouting bud along main stalk
    if (i === 0) {
      const bx = midX - 9;
      const by = midY - 11;
      ctx.strokeStyle = '#ebe7dc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.fillStyle = '#f8f5ed';
      ctx.beginPath();
      ctx.arc(bx, by, 3.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sacred Seed-of-Life crown halo radiating silently around the primary false-star bulb
    if (st.halo) {
      drawSeedOfLife(
        ctx,
        tipX,
        tipY,
        st.r * 0.92,
        'rgba(246, 240, 224, 0.42)',
        0.95,
        time * 0.24 + seedX * 0.01,
        1
      );
    }

    // Spore bulb glow
    drawGlow(ctx, 'ivory', tipX, tipY, st.r * 4.4, 0.42);

    if (st.hasEye) {
      const tx = localTarget ? localTarget.x : tipX + 60;
      const ty = localTarget ? localTarget.y : tipY + 20;
      const dist = localTarget ? Math.hypot(localTarget.x - tipX, localTarget.y - tipY) : 320;
      const glare = Math.max(0.32, Math.min(1, 1.12 - dist / 420));
      drawWatchfulEye(
        ctx,
        tipX,
        tipY,
        tx,
        ty,
        st.r * 1.25,
        st.r * 0.78,
        time,
        seedX * 0.05 + i * 3.1,
        glare,
        drawGlow,
        true
      );
    } else {
      ctx.fillStyle = '#f4f0e6';
      ctx.strokeStyle = '#b4aea2';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.ellipse(tipX, tipY, st.r * 1.18, st.r * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}

/**
 * Suspended dead insect cocoon overtaken by white star-mycelium,
 * with protruding curled chitin legs, tattered wings, Seed-of-Life spore aura,
 * and a staring bulb eye peering down at the intruder.
 */
function drawHangingCordyceps(
  ctx: CanvasRenderingContext2D,
  seedX: number,
  time: number,
  drawGlow: DrawGlowFn,
  localTarget?: { x: number; y: number }
): void {
  const sway = Math.sin(time * 0.85 + seedX * 0.015) * 6;

  // Twin woven silk-mycelium anchor cables descending from the vaulted ceiling
  ctx.strokeStyle = 'rgba(238, 236, 228, 0.36)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-4, -190);
  ctx.quadraticCurveTo(-2, -95, sway, -22);
  ctx.moveTo(5, -190);
  ctx.quadraticCurveTo(3, -95, sway, -22);
  ctx.stroke();

  ctx.save();
  ctx.translate(sway, 0);

  // Tattered pale wings pinned downward along the suspended carcass
  ctx.fillStyle = 'rgba(182, 188, 200, 0.13)';
  ctx.strokeStyle = 'rgba(222, 220, 212, 0.3)';
  ctx.lineWidth = 1.0;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 10, -14);
    ctx.quadraticCurveTo(side * 28, -2, side * 24, 24);
    ctx.lineTo(side * 12, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Curled dead insect legs clutching inward beneath the fungal shroud
  ctx.strokeStyle = '#333642';
  ctx.lineWidth = 2.0;
  for (let i = 0; i < 3; i++) {
    const ly = -16 + i * 9;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 11, ly);
      ctx.lineTo(side * 19, ly + 4);
      ctx.lineTo(side * 14, ly + 11);
      ctx.stroke();
    }
  }

  // Segmented calcified hanging husk wrapped in pale fungal bands
  ctx.fillStyle = '#232632';
  ctx.strokeStyle = '#dedad0';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, -6, 15, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(240, 236, 226, 0.48)';
  ctx.lineWidth = 1.2;
  for (const by of [-15, -5, 5]) {
    ctx.beginPath();
    ctx.moveTo(-13, by);
    ctx.quadraticCurveTo(0, by + 5, 13, by);
    ctx.stroke();
  }

  // Downward-sprouting fruiting tendrils crowned with false-star bulbs
  const tendrils = [
    { dx: -15, len: 42, r: 5.5, isEye: false },
    { dx: 0, len: 58, r: 8.8, isEye: true },
    { dx: 15, len: 38, r: 5.0, isEye: false },
  ];
  for (let i = 0; i < tendrils.length; i++) {
    const td = tendrils[i];
    const tipX = td.dx + Math.sin(time * 1.4 + i) * 2;
    const tipY = td.len;
    ctx.strokeStyle = '#ece8de';
    ctx.lineWidth = td.isEye ? 3.0 : 2.1;
    ctx.beginPath();
    ctx.moveTo(td.dx * 0.5, 12);
    ctx.quadraticCurveTo(td.dx, td.len * 0.58, tipX, tipY);
    ctx.stroke();

    if (td.isEye) {
      drawSeedOfLife(
        ctx,
        tipX,
        tipY,
        td.r * 0.96,
        'rgba(248, 242, 228, 0.46)',
        0.95,
        -time * 0.2 + seedX * 0.01,
        1
      );
      drawGlow(ctx, 'ivory', tipX, tipY, td.r * 4.6, 0.5);
      const tx = localTarget ? localTarget.x - sway : tipX;
      const ty = localTarget ? localTarget.y : tipY + 180;
      const dist = localTarget ? Math.hypot(tx - tipX, ty - tipY) : 340;
      const glare = Math.max(0.35, Math.min(1, 1.15 - dist / 460));
      drawWatchfulEye(ctx, tipX, tipY, tx, ty, td.r * 1.32, td.r * 0.8, time, seedX * 0.04 + 9, glare, drawGlow, true);
    } else {
      drawGlow(ctx, 'ivory', tipX, tipY, td.r * 3.8, 0.42);
      ctx.fillStyle = '#f5f2ea';
      ctx.beginPath();
      ctx.ellipse(tipX, tipY, td.r * 1.18, td.r * 0.86, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawMyceliumCluster(
  ctx: CanvasRenderingContext2D,
  seedX: number,
  time: number,
  drawGlow: DrawGlowFn
): void {
  const stalks = [
    { x: -18, h: 36, r: 4.6 },
    { x: -6, h: 58, r: 6.4 },
    { x: 9, h: 44, r: 5.2 },
    { x: 20, h: 30, r: 4.2 },
  ];
  ctx.fillStyle = 'rgba(228, 226, 220, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, -2, 32, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < stalks.length; i++) {
    const s = stalks[i];
    const sw = Math.sin(time * 1.3 + seedX * 0.02 + i) * 2.2;
    ctx.strokeStyle = '#e5e2da';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(s.x * 0.45, 0);
    ctx.quadraticCurveTo(s.x, -s.h * 0.55, s.x + sw, -s.h);
    ctx.stroke();

    if (i === 1) {
      drawSeedOfLife(
        ctx,
        s.x + sw,
        -s.h,
        s.r * 0.85,
        'rgba(246, 240, 224, 0.4)',
        0.85,
        time * 0.22 + seedX * 0.01,
        1
      );
    }

    drawGlow(ctx, 'ivory', s.x + sw, -s.h, s.r * 3.8, 0.36);
    ctx.fillStyle = '#f3f0e8';
    ctx.beginPath();
    ctx.arc(s.x + sw, -s.h, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBrokenIncubator(
  ctx: CanvasRenderingContext2D,
  seedX: number,
  time: number,
  drawGlow: DrawGlowFn,
  localTarget?: { x: number; y: number }
): void {
  // Tarnished brass pedestal base with rivets
  ctx.fillStyle = '#232024';
  ctx.strokeStyle = '#b4925e';
  ctx.lineWidth = 1.6;
  ctx.fillRect(-38, -16, 76, 16);
  ctx.strokeRect(-38, -16, 76, 16);
  ctx.fillStyle = '#dfc088';
  for (const rx of [-28, -14, 0, 14, 28]) {
    ctx.beginPath();
    ctx.arc(rx, -8, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Scattered shattered glass shards at the foot of the pedestal
  ctx.fillStyle = 'rgba(202, 224, 240, 0.35)';
  for (const sx of [-48, -42, 40, 49]) {
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + 5, -7);
    ctx.lineTo(sx + 9, 0);
    ctx.closePath();
    ctx.fill();
  }

  // Shattered glass bell-jar silhouette with jagged fissures
  ctx.fillStyle = 'rgba(186, 214, 232, 0.12)';
  ctx.strokeStyle = 'rgba(220, 234, 246, 0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-31, -16);
  ctx.lineTo(-31, -82);
  ctx.lineTo(-16, -62);
  ctx.lineTo(-3, -94);
  ctx.lineTo(13, -68);
  ctx.lineTo(31, -84);
  ctx.lineTo(31, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glass crack lines
  ctx.strokeStyle = 'rgba(232, 244, 252, 0.34)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-16, -62);
  ctx.lineTo(-10, -40);
  ctx.lineTo(-18, -26);
  ctx.moveTo(13, -68);
  ctx.lineTo(8, -44);
  ctx.stroke();

  // Faintly glowing white cluster erupting out of the broken glass bell-jar
  ctx.save();
  ctx.translate(0, -16);
  drawMyceliumCluster(ctx, seedX, time, drawGlow);
  if (localTarget) {
    const dist = Math.hypot(localTarget.x, localTarget.y + 62);
    const glare = Math.max(0.3, Math.min(1, 1.05 - dist / 420));
    drawWatchfulEye(ctx, -6, -58, localTarget.x, localTarget.y + 16, 7.2, 4.4, time, seedX * 0.03 + 5, glare, drawGlow, true);
  }
  ctx.restore();
}

function drawCelestialOrrery(
  ctx: CanvasRenderingContext2D,
  time: number,
  drawGlow: DrawGlowFn
): void {
  // Carved bone pedestal
  ctx.fillStyle = '#1f222e';
  ctx.strokeStyle = '#8b8a84';
  ctx.lineWidth = 1.5;
  ctx.fillRect(-26, -34, 52, 34);
  ctx.strokeRect(-26, -34, 52, 34);

  const cx = 0;
  const cy = -68;
  drawGlow(ctx, 'amber', cx, cy, 46, 0.36);

  ctx.strokeStyle = '#c49d62';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(0, cy + 24);
  ctx.stroke();

  // Tilted rotating brass rings
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * (0.45 - i * 0.14) + i * 1.1);
    ctx.scale(1, 0.45 + i * 0.15);
    ctx.strokeStyle = i === 0 ? '#dfb97e' : '#a88a58';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 24 - i * 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = '#f5eedc';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawObservatoryDesk(
  ctx: CanvasRenderingContext2D,
  time: number,
  drawGlow: DrawGlowFn
): void {
  // Dark wood/basalt drafting table
  ctx.fillStyle = '#241e1d';
  ctx.strokeStyle = '#5c4e48';
  ctx.lineWidth = 1.5;
  ctx.fillRect(-38, -36, 76, 8);
  ctx.strokeRect(-38, -36, 76, 8);
  ctx.fillRect(-32, -28, 7, 28);
  ctx.fillRect(25, -28, 7, 28);

  // Unrolled parchment star-chart & brass dividers
  ctx.fillStyle = '#dcd2be';
  ctx.fillRect(-24, -40, 30, 4);

  // Warm brass desk candle
  const flick = 0.85 + Math.sin(time * 9) * 0.15;
  drawGlow(ctx, 'amber', 18, -50, 36 * flick, 0.48);
  ctx.fillStyle = '#cfc5b2';
  ctx.fillRect(15, -46, 6, 10);
  ctx.fillStyle = '#ffcf7a';
  ctx.beginPath();
  ctx.ellipse(18, -50, 2.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
}
