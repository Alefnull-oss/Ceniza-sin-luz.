import { ArtTextureLibrary, fbm } from '../artTextures';
import { drawBambooBackdrop } from './bambooRenderer';
import type { AshMote, DrawGlowFn, FalseStar, GodRay, RenderState, SkyAssets } from './types';

export function createSkyAssets(): SkyAssets {
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const tints = ['#efe7d6', '#e7dec9', '#d2e1ea', '#e8cba2', '#e8c4be'];
  const stars: FalseStar[] = Array.from({ length: 138 }, (_, i) => ({
    x: rand(),
    y: rand() * 0.72,
    size: 0.9 + Math.pow(rand(), 2.1) * 3.3,
    depth: 0.08 + rand() * 0.58,
    phase: rand() * Math.PI * 2,
    blinkCooldown: 2 + rand() * 8,
    blinkTimer: 0,
    hasThread: i % 3 === 0 || rand() > 0.68,
    tint: tints[Math.floor(rand() * tints.length)],
  }));

  const godRays: GodRay[] = Array.from({ length: 5 }, (_, i) => ({
    x: 0.14 + i * 0.19 + (rand() - 0.5) * 0.05,
    width: 68 + rand() * 96,
    angle: 0.24 + (rand() - 0.5) * 0.08,
    alpha: 0.032 + rand() * 0.038,
    speed: 0.22 + rand() * 0.25,
    phase: rand() * Math.PI * 2,
  }));

  const ashMotes: AshMote[] = Array.from({ length: 64 }, (_, i) => ({
    x: rand(),
    y: rand(),
    s: 1 + rand() * 2.4,
    speedX: -0.014 - rand() * 0.034,
    speedY: 0.008 + rand() * 0.02,
    phase: rand() * Math.PI * 2,
    warm: i % 9 === 0,
  }));

  return { stars, godRays, ashMotes };
}

export function drawSkyBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: RenderState,
  art: ArtTextureLibrary
): void {
  if (drawBambooBackdrop(ctx, w, h, state)) return;
  const wash = art.getSkyWash(state.room.biome);
  ctx.drawImage(wash, 0, 0, w, h);

  const mistGrad = ctx.createLinearGradient(0, h * 0.45, 0, h);
  mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
  mistGrad.addColorStop(0.55, `rgba(116,126,154,${0.035 + state.room.ambientLight * 0.045})`);
  mistGrad.addColorStop(1, 'rgba(10,10,16,0.24)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, h * 0.45, w, h * 0.55);

  if (
    state.domeWatcherKilled &&
    (state.room.biome === 'town' ||
      state.room.biome === 'desert' ||
      state.room.biome === 'ruins' ||
      state.room.biome === 'ribs' ||
      state.room.biome === 'sanctuary' ||
      state.room.biome === 'sky' ||
      state.room.biome === 'tower')
  ) {
    ctx.fillStyle = 'rgba(2, 3, 7, 0.34)';
    ctx.fillRect(0, 0, w, h);
  }
}

export function drawGodRays(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: RenderState,
  godRays: GodRay[]
): void {
  if (state.room.biome === 'depths' || state.room.biome === 'bathhouse') return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const intensity =
    (state.room.biome === 'sky' || state.room.biome === 'sanctuary' ? 1.5 : 0.95) *
    (state.domeWatcherKilled ? 0.25 : 1);

  for (const ray of godRays) {
    const sway = Math.sin(state.time * ray.speed + ray.phase) * 0.02;
    const rx = (((ray.x + sway - state.cameraX * 0.00018) % 1) + 1) % 1 * w;
    const rw = ray.width * (0.9 + Math.sin(state.time * 0.5 + ray.phase) * 0.12);
    const a = ray.alpha * intensity * (0.75 + Math.sin(state.time * 0.7 + ray.phase) * 0.25);

    ctx.save();
    ctx.translate(rx, -40);
    ctx.rotate(ray.angle);
    const g = ctx.createLinearGradient(0, 0, 0, h * 1.15);
    g.addColorStop(0, `rgba(232,226,214,${a})`);
    g.addColorStop(0.55, `rgba(168,199,216,${a * 0.52})`);
    g.addColorStop(1, 'rgba(168,199,216,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-rw / 2, 0, rw, h * 1.25);
    ctx.restore();
  }
  ctx.restore();
}

export function drawFalseStars(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: RenderState,
  stars: FalseStar[],
  drawGlow: DrawGlowFn
): void {
  const isDome = state.room.id === 'atalaya_cupula';
  const watchPlayer =
    Boolean(state.domeWatcherKilled) &&
    (isDome ||
      state.room.biome === 'town' ||
      state.room.biome === 'tower' ||
      state.room.biome === 'sky' ||
      state.room.biome === 'sanctuary' ||
      state.room.biome === 'desert' ||
      state.room.biome === 'ruins' ||
      state.room.biome === 'ribs');
  const density = isDome || watchPlayer ? Math.max(1.0, state.room.starDensity) : state.room.starDensity;
  const truth = state.starTruthLevel;
  const count = Math.min(stars.length, Math.floor(stars.length * Math.min(1, density * 0.72)));
  const playerScreenX = state.player.x + state.player.w * 0.5 - state.cameraX;
  const playerScreenY = state.player.y + 18 - state.cameraY;

  for (let i = 0; i < count; i++) {
    const s = stars[i];
    const sway = watchPlayer
      ? Math.sin(state.time * 0.15 + s.phase) * 0.4
      : Math.sin(state.time * (0.45 + s.depth * 0.6) + s.phase) * (2.5 + s.depth * 6);
    const px = ((s.x * w - state.cameraX * s.depth * 0.22 + sway) % (w + 40) + (w + 40)) % (w + 40) - 20;
    const py = s.y * h - state.cameraY * s.depth * 0.06;

    const blinkWave = Math.sin(state.time * (0.6 + (i % 7) * 0.14) + s.phase * 3.1);
    const isBlinking = watchPlayer ? false : blinkWave > 0.94;
    const scaleY = isBlinking ? 0.12 : 1;

    const pulse = watchPlayer
      ? 0.86 + Math.sin(state.time * 0.45 + s.phase) * 0.06
      : 0.58 + Math.sin(state.time * (1.2 + s.depth) + s.phase) * 0.28;
    const alpha = Math.min(0.96, pulse * (0.55 + s.depth * 0.45));

    if (s.hasThread && (isDome || watchPlayer || truth >= 1 || s.size > 2.0 || state.room.biome === 'nest' || state.room.biome === 'sky')) {
      const threadAlpha = (0.045 + truth * 0.042 + (state.room.biome === 'sky' || isDome || watchPlayer ? 0.09 : 0)) * alpha;
      ctx.strokeStyle = `rgba(232,226,214,${threadAlpha})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(px - sway * 0.42, 0);
      ctx.quadraticCurveTo(px - sway * 0.1, py * 0.5, px, py);
      ctx.stroke();
    }

    const haloR = s.size * (isDome || watchPlayer ? 5.2 : 4.1 + (truth >= 2 ? 1.5 : 0));
    drawGlow(
      ctx,
      isDome || watchPlayer ? 'silver' : i % 11 === 0 ? 'crimson' : 'ivory',
      px,
      py,
      haloR,
      alpha * (i % 11 === 0 && !isDome && !watchPlayer ? 0.34 : 0.52)
    );

    ctx.save();
    ctx.translate(px, py);

    if (s.size > 2.3 && !isBlinking && !watchPlayer) {
      const flare = s.size * (3.2 + Math.sin(state.time * 2 + s.phase) * 0.6);
      ctx.strokeStyle = `rgba(239,231,214,${alpha * 0.36})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-flare, 0);
      ctx.lineTo(flare, 0);
      ctx.moveTo(0, -flare * 0.72);
      ctx.lineTo(0, flare * 0.72);
      ctx.stroke();
    }

    ctx.scale(1, scaleY);
    ctx.fillStyle = isDome || watchPlayer ? '#ebf2ff' : s.tint;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    if (
      isDome ||
      (watchPlayer && s.size > 1.35) ||
      (s.size > 2.0 && (truth >= 1 || state.room.biome === 'nest' || state.room.biome === 'sky'))
    ) {
      const rx = isDome || watchPlayer ? Math.max(2.7, s.size * 1.5) : s.size * 1.4;
      const ry = isDome || watchPlayer ? Math.max(1.65, s.size * 0.9) : s.size * 0.85;
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      let lookX = Math.sin(state.time * 0.3 + s.phase) * 0.65;
      let lookY = 0;
      if (watchPlayer) {
        const ang = Math.atan2(playerScreenY - py, playerScreenX - px);
        lookX = Math.cos(ang) * rx * 0.34;
        lookY = Math.sin(ang) * ry * 0.34;
      }
      ctx.fillStyle = '#06080f';
      ctx.beginPath();
      ctx.arc(lookX, lookY, isDome || watchPlayer ? Math.max(1.0, s.size * 0.42) : s.size * 0.34, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.arc(0, 0, s.size * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawParallaxDunes(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: RenderState,
  art: ArtTextureLibrary
): void {
  if (state.room.biome === 'town') {
    drawRuinedBugCitySkyline(ctx, w, h, state);
    return;
  }

  const isPlagueZone = state.room.biome === 'nest' || state.room.biome === 'ribs';
  const layers = [
    { depth: 0.06, yBase: 0.56, amp: 84, freq: 0.0017, color: isPlagueZone ? '#1c121b' : '#161826', ridge: isPlagueZone ? 'rgba(196,62,76,0.28)' : 'rgba(182,204,224,0.22)', seed: 1.2 },
    { depth: 0.13, yBase: 0.65, amp: 64, freq: 0.0024, color: isPlagueZone ? '#150d15' : '#10121d', ridge: isPlagueZone ? 'rgba(176,46,62,0.2)' : 'rgba(168,199,216,0.16)', seed: 4.5 },
    { depth: 0.22, yBase: 0.74, amp: 48, freq: 0.0033, color: '#0d0b14', ridge: 'rgba(196,58,68,0.16)', seed: 8.1 },
    { depth: 0.34, yBase: 0.83, amp: 36, freq: 0.0044, color: '#08080e', ridge: isPlagueZone ? 'rgba(216,66,78,0.16)' : 'rgba(216,154,86,0.12)', seed: 12.6 },
  ];

  // Faint scarlet plague horizon haze drifting over the outer dunes & ribs
  if (state.room.biome === 'desert' || state.room.biome === 'ruins' || isPlagueZone) {
    const ph = ctx.createLinearGradient(0, h * 0.42, 0, h * 0.86);
    ph.addColorStop(0, 'rgba(140, 24, 38, 0)');
    ph.addColorStop(0.55, isPlagueZone ? 'rgba(150, 26, 42, 0.16)' : 'rgba(128, 36, 48, 0.08)');
    ph.addColorStop(1, 'rgba(18, 8, 12, 0)');
    ctx.fillStyle = ph;
    ctx.fillRect(0, h * 0.42, w, h * 0.44);
  }

  const showRuins =
    state.room.biome === 'desert' ||
    state.room.biome === 'ruins' ||
    state.room.biome === 'ribs' ||
    state.room.biome === 'sanctuary';

  layers.forEach((layer, li) => {
    const offset = state.cameraX * layer.depth;
    ctx.beginPath();
    ctx.moveTo(-24, h + 24);
    for (let x = -24; x <= w + 48; x += 18) {
      const wx = (x + offset) * layer.freq;
      const n = fbm(art.noise, wx, layer.seed, 3);
      const y = h * layer.yBase + n * layer.amp * 1.6;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w + 48, h + 24);
    ctx.closePath();
    ctx.fillStyle = layer.color;
    ctx.fill();

    ctx.strokeStyle = layer.ridge;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    if (showRuins && li === 0) {
      drawDistantSpireSilhouettes(ctx, w, h, state.cameraX * 0.1);
    }
    if (showRuins && li === 1) {
      drawDistantMistBand(ctx, w, h * 0.69, 100, state.time, 0.12);
    }
  });
}

function drawRuinedBugCitySkyline(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: RenderState
): void {
  const { cameraX, time } = state;

  // Soft dusk amber & deep-rose atmospheric glow crowning Aldea de la Ceniza (matches intro sky)
  const dusk = ctx.createLinearGradient(0, h * 0.24, 0, h * 0.88);
  dusk.addColorStop(0, 'rgba(62, 58, 92, 0)');
  dusk.addColorStop(0.45, 'rgba(156, 66, 82, 0.14)');
  dusk.addColorStop(0.72, 'rgba(230, 152, 86, 0.16)');
  dusk.addColorStop(1, 'rgba(22, 20, 32, 0)');
  ctx.fillStyle = dusk;
  ctx.fillRect(0, h * 0.24, w, h * 0.66);

  // Layer 1: Monumental Grand Central Cathedral, flanking cathedrals, domes & watch-spires
  // Positioned smoothly in slow parallax so the skyline echoes the exact intro vista!
  const skyOff = cameraX * 0.055;
  const centerX = w * 0.52 - skyOff + 115;
  const cliffBaseY = h * 0.72;

  // Helper: draw gothic cathedral / dome / spire matching buildRuinedCity in intro/models.ts
  const drawCathedral = (cx: number, baseY: number, cw: number, ch: number, isGrand: boolean) => {
    const naveH = ch * 0.44;
    // Lower nave base with subtle 2.5D side shadow plane
    ctx.fillStyle = '#1f2538';
    ctx.fillRect(cx - cw * 0.56, baseY - naveH, cw * 1.12, naveH + 140);
    ctx.fillStyle = '#131624';
    ctx.fillRect(cx + cw * 0.18, baseY - naveH, cw * 0.38, naveH + 140);

    // Flying buttresses flanking both sides
    ctx.strokeStyle = '#141726';
    ctx.lineWidth = isGrand ? 7 : 5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * cw * 0.9, baseY);
      ctx.quadraticCurveTo(cx + side * cw * 0.86, baseY - ch * 0.32, cx + side * cw * 0.52, baseY - ch * 0.46);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(186, 202, 228, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.strokeStyle = '#141726';
      ctx.lineWidth = isGrand ? 7 : 5;

      // Flanking pinnacle turret
      const tx = cx + side * cw * 0.56;
      const tw = cw * 0.28;
      ctx.fillStyle = '#232940';
      ctx.fillRect(tx - tw * 0.5, baseY - ch * 0.66, tw, ch * 0.66 + 40);
      ctx.fillStyle = '#121522';
      ctx.beginPath();
      ctx.moveTo(tx - tw * 0.62, baseY - ch * 0.66);
      ctx.lineTo(tx, baseY - ch * 0.92);
      ctx.lineTo(tx + tw * 0.62, baseY - ch * 0.66);
      ctx.closePath();
      ctx.fill();
    }

    // Central soaring shell bell-tower & carapace dome
    const tw = cw * 0.72;
    ctx.fillStyle = '#252b42';
    ctx.fillRect(cx - tw * 0.5, baseY - ch * 0.8, tw, ch * 0.8 + 40);
    // 2.5D shaded right side
    ctx.fillStyle = '#171b2b';
    ctx.fillRect(cx + tw * 0.12, baseY - ch * 0.8, tw * 0.38, ch * 0.8 + 40);

    // Moonlit rim along tower crest
    ctx.strokeStyle = 'rgba(196, 210, 232, 0.18)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(cx - tw * 0.5, baseY - ch * 0.8, tw, ch * 0.8);

    // Brushed brass decorative cornice band
    ctx.fillStyle = 'rgba(176, 138, 86, 0.52)';
    ctx.fillRect(cx - tw * 0.58, baseY - ch * 0.45, tw * 1.16, 4.5);

    // Soaring domed shell
    ctx.fillStyle = '#21273b';
    ctx.beginPath();
    ctx.moveTo(cx - tw * 0.54, baseY - ch * 0.78);
    ctx.quadraticCurveTo(cx - tw * 0.44, baseY - ch * 1.08, cx, baseY - ch * 1.16);
    ctx.quadraticCurveTo(cx + tw * 0.44, baseY - ch * 1.08, cx + tw * 0.54, baseY - ch * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(196, 212, 236, 0.2)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Spire needle crowning the dome
    ctx.fillStyle = '#111421';
    ctx.beginPath();
    ctx.moveTo(cx - 5, baseY - ch * 1.13);
    ctx.lineTo(cx, baseY - ch * (isGrand ? 1.42 : 1.32));
    ctx.lineTo(cx + 5, baseY - ch * 1.13);
    ctx.closePath();
    ctx.fill();

    // Iconic glowing amber ROSE WINDOW with brass ring & warm radial halo
    const roseY = baseY - ch * 0.56;
    const roseR = isGrand ? 22 : 13;
    const rosePulse = 0.85 + Math.sin(time * 1.4 + cx * 0.01) * 0.12;
    const halo = ctx.createRadialGradient(cx, roseY, 2, cx, roseY, roseR * 5.2);
    halo.addColorStop(0, `rgba(255, 206, 128, ${0.42 * rosePulse})`);
    halo.addColorStop(0.45, `rgba(240, 162, 82, ${0.14 * rosePulse})`);
    halo.addColorStop(1, 'rgba(240, 162, 82, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(cx - roseR * 5.2, roseY - roseR * 5.2, roseR * 10.4, roseR * 10.4);

    ctx.fillStyle = `rgba(255, 204, 122, ${0.86 * rosePulse})`;
    ctx.beginPath();
    ctx.arc(cx, roseY, roseR, 0, Math.PI * 2);
    ctx.fill();

    // Gothic rose tracery spokes
    ctx.strokeStyle = '#1e1918';
    ctx.lineWidth = isGrand ? 2 : 1.4;
    ctx.beginPath();
    ctx.arc(cx, roseY, roseR, 0, Math.PI * 2);
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2;
      ctx.moveTo(cx, roseY);
      ctx.lineTo(cx + Math.cos(a) * roseR, roseY + Math.sin(a) * roseR);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(216, 164, 96, 0.82)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, roseY, roseR + 1.5, 0, Math.PI * 2);
    ctx.stroke();
  };

  // Flanking domed towers & watch-spires matching the intro horizon
  const drawMinorTower = (cx: number, baseY: number, tw: number, th: number, kind: 'dome' | 'spire') => {
    ctx.fillStyle = '#1b2032';
    if (kind === 'dome') {
      ctx.fillRect(cx - tw * 0.5, baseY - th * 0.72, tw, th * 0.72 + 120);
      ctx.fillStyle = '#121623';
      ctx.fillRect(cx + tw * 0.14, baseY - th * 0.72, tw * 0.36, th * 0.72 + 120);
      ctx.fillStyle = '#1e2438';
      ctx.beginPath();
      ctx.moveTo(cx - tw * 0.54, baseY - th * 0.7);
      ctx.quadraticCurveTo(cx, baseY - th * 1.18, cx + tw * 0.54, baseY - th * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#10131e';
      ctx.beginPath();
      ctx.moveTo(cx - 4, baseY - th * 0.94);
      ctx.lineTo(cx, baseY - th * 1.24);
      ctx.lineTo(cx + 4, baseY - th * 0.94);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(cx - tw * 0.5, baseY + 120);
      ctx.lineTo(cx - tw * 0.16, baseY - th);
      ctx.lineTo(cx, baseY - th * 1.24);
      ctx.lineTo(cx + tw * 0.16, baseY - th);
      ctx.lineTo(cx + tw * 0.5, baseY + 120);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(186, 204, 228, 0.14)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Warm distant lancet windows (few still burning in the silent city)
    for (let i = 0; i < 3; i++) {
      const pulse = 0.5 + Math.sin(time * 1.6 + cx * 0.03 + i * 1.9) * 0.25;
      const wy = baseY - th * (0.28 + i * 0.18);
      ctx.fillStyle = `rgba(244, 178, 96, ${0.58 * pulse})`;
      ctx.beginPath();
      ctx.ellipse(cx + (i - 1) * tw * 0.16, wy, 2.8, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // Solid base cliff ridge behind the distant citadel
  ctx.fillStyle = '#111422';
  ctx.fillRect(0, cliffBaseY - 12, w, h * 0.35);

  // Subtle carved fortification battlements along the cliff terrace rim
  ctx.fillStyle = '#181c2c';
  for (let mx = -40; mx < w + 60; mx += 48) {
    const bx = mx - (skyOff % 48);
    ctx.fillRect(bx, cliffBaseY - 22, 26, 12);
  }

  // Far cathedral skyline (wrapped gently so the vista stays rich across the wide city)
  const skylineAnchors = [centerX - 640, centerX, centerX + 760];
  for (const ax of skylineAnchors) {
    if (ax < -520 || ax > w + 520) continue;
    drawMinorTower(ax - 320, cliffBaseY, 54, 195, 'spire');
    drawMinorTower(ax - 230, cliffBaseY, 72, 225, 'dome');
    drawCathedral(ax - 128, cliffBaseY, 92, 240, false);
    drawCathedral(ax, cliffBaseY, 124, 305, true);
    drawCathedral(ax + 126, cliffBaseY, 88, 228, false);
    drawMinorTower(ax + 225, cliffBaseY, 70, 212, 'dome');
    drawMinorTower(ax + 318, cliffBaseY, 52, 185, 'spire');

    // Gossamer silk bridge-cables connecting upper spires across the twilight sky
    ctx.strokeStyle = 'rgba(182, 196, 220, 0.22)';
    ctx.lineWidth = 1.0;
    const cables: [number, number, number, number][] = [
      [ax - 230, cliffBaseY - 205, ax - 128, cliffBaseY - 210],
      [ax - 128, cliffBaseY - 215, ax, cliffBaseY - 275],
      [ax, cliffBaseY - 275, ax + 126, cliffBaseY - 205],
      [ax + 126, cliffBaseY - 200, ax + 225, cliffBaseY - 188],
    ];
    for (const [x1, y1, x2, y2] of cables) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) * 0.5, Math.min(y1, y2) + 46, x2, y2);
      ctx.stroke();
    }
  }

  // Layer 2: Soft dusk mist band separating grand cathedrals from upper stone viaduct
  drawDistantMistBand(ctx, w, h * 0.63, 86, time, 0.14);

  // Layer 2B: Two tiered multi-arch stone viaduct aqueducts with swaying cocoon lanterns
  const drawViaductTier = (yTop: number, deckH: number, spanW: number, depth: number, archH: number, alpha: number, color: string) => {
    const off = cameraX * depth;
    const count = Math.ceil(w / spanW) + 3;
    const startIdx = Math.floor(off / spanW) - 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let k = 0; k < count; k++) {
      const i = startIdx + k;
      const ax = i * spanW - off;
      // Deck slab with moonlit top highlight
      ctx.fillStyle = color;
      ctx.fillRect(ax, yTop, spanW + 1, deckH);
      ctx.fillStyle = 'rgba(188, 202, 224, 0.18)';
      ctx.fillRect(ax, yTop, spanW + 1, 2);
      // Pillar + beveled 2.5D side shadow
      ctx.fillStyle = color;
      ctx.fillRect(ax, yTop + deckH, spanW * 0.22, archH + 140);
      ctx.fillStyle = 'rgba(6, 7, 13, 0.48)';
      ctx.fillRect(ax + spanW * 0.16, yTop + deckH, spanW * 0.06, archH + 140);
      // Gothic pointed arch spandrel cutout silhouette
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(ax + spanW * 0.22, yTop + deckH);
      ctx.lineTo(ax + spanW, yTop + deckH);
      ctx.lineTo(ax + spanW, yTop + deckH + archH * 0.62);
      ctx.quadraticCurveTo(ax + spanW * 0.61, yTop + deckH + archH * 0.04, ax + spanW * 0.22, yTop + deckH + archH * 0.62);
      ctx.closePath();
      ctx.fill();

      // Swaying amber cocoon lantern inside alternating arches
      if (Math.abs(i) % 2 === 0) {
        const lx = ax + spanW * 0.61 + Math.sin(time * 1.15 + i * 1.4) * 3;
        const ly = yTop + deckH + archH * 0.48;
        ctx.strokeStyle = 'rgba(220,214,200,0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ax + spanW * 0.61, yTop + deckH + 6);
        ctx.lineTo(lx, ly);
        ctx.stroke();

        ctx.fillStyle = 'rgba(244, 188, 112, 0.72)';
        ctx.beginPath();
        ctx.arc(lx, ly, 3.1, 0, Math.PI * 2);
        ctx.fill();
        const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 24);
        lg.addColorStop(0, 'rgba(244, 184, 102, 0.32)');
        lg.addColorStop(1, 'rgba(244, 184, 102, 0)');
        ctx.fillStyle = lg;
        ctx.fillRect(lx - 24, ly - 24, 48, 48);
      }
    }
    ctx.restore();
  };

  drawViaductTier(h * 0.54, 14, 128, 0.11, 56, 0.92, '#141826');
  drawViaductTier(h * 0.65, 16, 152, 0.18, 66, 0.96, '#0e111d');

  // Layer 3: Mid-near terraced village dwellings with peaked carapace roofs, warm lit doors & smoking chimneys
  const nearOff = cameraX * 0.25;
  const nearSpan = w + 560;
  const roofs = [
    { x: 0, w: 112, h: 120, domed: false, smoke: true },
    { x: 132, w: 88, h: 96, domed: true, smoke: false },
    { x: 248, w: 136, h: 138, domed: false, smoke: true },
    { x: 420, w: 94, h: 108, domed: true, smoke: false },
    { x: 548, w: 124, h: 128, domed: false, smoke: true },
    { x: 716, w: 96, h: 92, domed: true, smoke: false },
    { x: 856, w: 138, h: 146, domed: false, smoke: true },
    { x: 1044, w: 106, h: 114, domed: true, smoke: false },
    { x: 1196, w: 92, h: 100, domed: false, smoke: true },
  ];

  const baseNear = h * 0.86;
  ctx.fillStyle = '#090b14';
  ctx.fillRect(0, baseNear - 10, w, h * 0.22);

  for (const r of roofs) {
    const mx = (((r.x - nearOff) % nearSpan) + nearSpan) % nearSpan - 200;
    // Slight 2.5D side shadow face on village silhouette
    ctx.fillStyle = '#0d101b';
    ctx.fillRect(mx, baseNear - r.h + 44, r.w * 0.72, r.h + 30);
    ctx.fillStyle = '#080912';
    ctx.fillRect(mx + r.w * 0.72, baseNear - r.h + 44, r.w * 0.28, r.h + 30);

    // Peaked/domed shell roof
    ctx.fillStyle = '#0b0e18';
    ctx.beginPath();
    ctx.moveTo(mx - 8, baseNear - r.h + 48);
    if (r.domed) {
      ctx.quadraticCurveTo(mx + r.w * 0.45, baseNear - r.h - 24, mx + r.w + 6, baseNear - r.h + 48);
    } else {
      ctx.lineTo(mx + r.w * 0.42, baseNear - r.h - 14);
      ctx.lineTo(mx + r.w + 8, baseNear - r.h + 48);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 200, 224, 0.12)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Crooked chimney drifting pale ash smoke plume
    if (r.smoke) {
      const chX = mx + r.w * 0.72;
      const chY = baseNear - r.h + 6;
      ctx.fillStyle = '#090b14';
      ctx.fillRect(chX - 5, chY - 24, 10, 30);
      for (let p = 0; p < 3; p++) {
        const cyc = (time * 0.22 + p * 0.33 + r.x * 0.01) % 1;
        const sx = chX + cyc * 18 + Math.sin(time * 0.9 + p + r.x) * 6;
        const sy = chY - 26 - cyc * 52;
        ctx.fillStyle = `rgba(190, 184, 182, ${Math.sin(cyc * Math.PI) * 0.14})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 5 + cyc * 11, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Lit arched hearth window / doorway glowing warmly inside an empty dwelling
    const f = 0.65 + Math.sin(time * 1.9 + r.x * 0.08) * 0.22;
    ctx.fillStyle = `rgba(240, 168, 86, ${f * 0.56})`;
    ctx.fillRect(mx + r.w * 0.36, baseNear - r.h * 0.5, 6.5, 11);
    ctx.fillStyle = `rgba(240, 168, 86, ${f * 0.12})`;
    ctx.beginPath();
    ctx.arc(mx + r.w * 0.36 + 3, baseNear - r.h * 0.5 + 5, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gentle golden ash sparks drifting quietly through the deserted skyline
  for (let i = 0; i < 16; i++) {
    const fx = (((i * 117 - cameraX * 0.3 + Math.sin(time * 0.45 + i * 2) * 34) % w) + w) % w;
    const fy = h * (0.48 + ((i * 37) % 34) / 100) + Math.sin(time * 0.8 + i * 1.7) * 20;
    const fa = 0.2 + Math.sin(time * 2.1 + i * 2.4) * 0.16;
    ctx.fillStyle = `rgba(244, 206, 134, ${Math.max(0.05, fa)})`;
    ctx.beginPath();
    ctx.arc(fx, fy, 1.5 + (i % 2) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDistantSpireSilhouettes(ctx: CanvasRenderingContext2D, w: number, h: number, offset: number): void {
  const span = w + 520;
  const spires = [
    { x: 140, w: 38, h: 215, arch: false },
    { x: 460, w: 120, h: 165, arch: true },
    { x: 880, w: 46, h: 255, arch: false },
    { x: 1240, w: 94, h: 185, arch: true },
    { x: 1580, w: 34, h: 200, arch: false },
  ];

  for (const sp of spires) {
    const mx = (((sp.x - offset) % span) + span) % span - 240;
    const baseY = h * 0.72;
    const topY = baseY - sp.h;

    ctx.fillStyle = '#0d0f18';
    ctx.beginPath();
    ctx.moveTo(mx, baseY + 140);
    ctx.lineTo(mx + sp.w * 0.12, topY + 34);
    ctx.lineTo(mx + sp.w * 0.5, topY);
    ctx.lineTo(mx + sp.w * 0.88, topY + 38);
    ctx.lineTo(mx + sp.w, baseY + 140);
    ctx.closePath();
    ctx.fill();

    if (sp.arch) {
      ctx.fillStyle = '#090b12';
      ctx.beginPath();
      ctx.moveTo(mx + sp.w * 0.34, baseY);
      ctx.lineTo(mx + sp.w * 0.34, topY + 72);
      ctx.quadraticCurveTo(mx + sp.w * 0.5, topY + 46, mx + sp.w * 0.66, topY + 72);
      ctx.lineTo(mx + sp.w * 0.66, baseY);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(216,138,76,0.22)';
      ctx.fillRect(mx + sp.w * 0.45, topY + 46, 3, 18);
    }

    ctx.strokeStyle = 'rgba(186,208,228,0.16)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(mx + sp.w * 0.12, topY + 34);
    ctx.lineTo(mx + sp.w * 0.5, topY);
    ctx.stroke();
  }
}

function drawDistantMistBand(
  ctx: CanvasRenderingContext2D,
  w: number,
  yCenter: number,
  height: number,
  time: number,
  alpha: number
): void {
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const mx = (((i * 0.34 + time * 0.008 * (i % 2 === 0 ? 1 : -0.7)) % 1.4) + 1.4) % 1.4 * w - w * 0.2;
    const g = ctx.createRadialGradient(mx, yCenter, 12, mx, yCenter, height * 2.8);
    g.addColorStop(0, `rgba(148,162,190,${alpha})`);
    g.addColorStop(1, 'rgba(148,162,190,0)');
    ctx.fillStyle = g;
    ctx.fillRect(mx - height * 3, yCenter - height, height * 6, height * 2);
  }
  ctx.restore();
}

export function drawForegroundAsh(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  ashMotes: AshMote[]
): void {
  for (const a of ashMotes) {
    const x = (((a.x + time * a.speedX) % 1) + 1) % 1;
    const y = (((a.y + time * a.speedY + Math.sin(time * 0.8 + a.phase) * 0.01) % 1) + 1) % 1;
    if (y > 0.8) continue;
    ctx.fillStyle = a.warm ? 'rgba(224,104,76,0.38)' : 'rgba(222,218,210,0.22)';
    ctx.beginPath();
    ctx.ellipse(x * w, y * h, a.s * 1.9, a.s * 0.58, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}
