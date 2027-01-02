import type { RenderState } from './types';

/**
 * The Mar de Sal. White salt mirrors under the true sky: the only place in the world where the
 * real stars are seen whole, low over the horizon, breathing. The sky is painted translucent so
 * the baked wash and the light shafts beneath it stay visible; everything the salt holds is
 * drawn here — the far mirrors, the seed constellation and the long breathing glow of the east.
 */
type Ctx = CanvasRenderingContext2D;

function hash(i: number, j: number): number {
  const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawSaltMirrorBackdrop(ctx: Ctx, w: number, h: number, state: RenderState): boolean {
  if (state.room.biome !== 'saltFlats') return false;
  const camX = state.cameraX;
  const camY = state.cameraY;
  const time = state.time;

  let floorWorldY = state.room.height;
  for (const p of state.room.platforms) {
    if (!p.oneWay && p.w >= 400 && p.y > 300 && p.y < floorWorldY) floorWorldY = p.y;
  }
  const floorScreen = floorWorldY - camY;
  const horizon = floorScreen - 210;

  ctx.save();

  // ══════════════════ 0) THE TRUE SKY, BREATHING ══════════════════
  // A wide pale glow low in the east: the true sky inhales and exhales, slowly
  const breath = 0.5 + 0.5 * Math.sin(time * 0.42);
  const eastX = w * 0.72 - camX * 0.04;
  const glow = ctx.createRadialGradient(eastX, horizon + 40, 10, eastX, horizon + 40, w * 0.9);
  glow.addColorStop(0, `rgba(214, 230, 250, ${0.2 + breath * 0.12})`);
  glow.addColorStop(0.35, `rgba(160, 190, 226, ${0.1 + breath * 0.05})`);
  glow.addColorStop(1, 'rgba(120, 150, 190, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, floorScreen);

  // Sky wash over the salt: deeper at the zenith, clear at the horizon
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 60);
  sky.addColorStop(0, 'rgba(8, 13, 28, 0.55)');
  sky.addColorStop(0.55, 'rgba(22, 40, 70, 0.32)');
  sky.addColorStop(1, 'rgba(120, 148, 186, 0.08)');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon + 60);

  // True stars: fixed, steady, more of them toward the zenith; the camera barely moves them
  ctx.fillStyle = 'rgba(240, 246, 255, 0.85)';
  for (let i = 0; i < 110; i++) {
    const sx = ((hash(i, 3) * 2600 - camX * 0.05) % (w + 40) + w + 40) % (w + 40) - 20;
    const band = Math.pow(hash(i, 7), 1.6);
    const sy = band * (horizon + 10);
    const tw = 0.55 + 0.45 * Math.sin(time * (0.6 + hash(i, 11) * 1.4) + i);
    const r = 0.6 + hash(i, 13) * 1.1;
    ctx.globalAlpha = (0.25 + band * 0.55) * tw;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // ══════════════════ 1) THE SEED CONSTELLATION ══════════════════
  // Low on the horizon, above the seal in the salt: the Semilla de la Vida drawn in stars
  const seedX = state.room.width * 0.5 - camX * 0.1;
  const seedY = horizon - 124;
  const seedR = 74;
  const centres: Array<[number, number]> = [[0, 0]];
  for (let k = 0; k < 6; k++) {
    const ang = (k / 6) * Math.PI * 2 - Math.PI / 2;
    centres.push([Math.cos(ang) * seedR * 0.5, Math.sin(ang) * seedR * 0.5]);
  }
  // the rings, faint as breath, drawn in the sky
  ctx.strokeStyle = `rgba(226, 238, 255, ${0.1 + breath * 0.06})`;
  ctx.lineWidth = 1.2;
  for (const [ox, oy] of centres) {
    ctx.beginPath();
    ctx.arc(seedX + ox, seedY + oy, seedR * 0.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // and the stars that keep them: brighter as the sky breathes in
  for (const [ox, oy] of centres) {
    for (let j = 0; j < 7; j++) {
      const a = (j / 7) * Math.PI * 2 + time * 0.02 + ox * 0.01;
      const s = (1.3 + hash(j, ox + 40) * 1.1) * (0.8 + breath * 0.4);
      ctx.fillStyle = `rgba(236, 244, 255, ${0.55 + 0.35 * Math.sin(time * 0.7 + j * 1.3)})`;
      ctx.beginPath();
      ctx.arc(seedX + ox + Math.cos(a) * seedR * 0.5, seedY + oy + Math.sin(a) * seedR * 0.5, s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ══════════════════ 2) THE FAR MIRRORS ══════════════════
  // Sheets of salt reach to the horizon; each nearer one is paler and carries the sky's colour
  const sheets = 6;
  for (let s = 0; s < sheets; s++) {
    const t = s / (sheets - 1);
    const y0 = horizon + t * t * (floorScreen - horizon) * 0.92;
    const y1 = horizon + (t + 0.18) * (t + 0.18) * (floorScreen - horizon) * 0.92;
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, `rgba(${170 - t * 50}, ${188 - t * 40}, ${212 - t * 30}, ${0.16 + t * 0.2})`);
    g.addColorStop(1, `rgba(${236 - t * 20}, ${242 - t * 12}, ${248}, ${0.5 + t * 0.3})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, w, y1 - y0 + 1);
    // the seam of each sheet: a line of light, wobbling like water
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.3 + t * 0.4})`;
    ctx.lineWidth = 1 + t;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 24) {
      const wy = y0 + Math.sin((x + camX * (0.1 + t * 0.2)) * 0.02 + time * (0.5 + t)) * (1.5 + t * 2);
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  // Far salt pillars of the court's shore, at the east: the columns where the boat lands
  const pillarX = state.room.width - 120 - camX * 0.3;
  if (pillarX > -80 && pillarX < w + 80) {
    ctx.fillStyle = 'rgba(196, 206, 222, 0.5)';
    ctx.fillRect(pillarX, horizon - 150, 26, 150);
    ctx.fillRect(pillarX + 70, horizon - 120, 20, 120);
    ctx.fillStyle = 'rgba(236, 242, 250, 0.5)';
    ctx.fillRect(pillarX, horizon - 150, 6, 150);
    ctx.fillRect(pillarX + 70, horizon - 120, 5, 120);
  }

  // Drifting salt dust, white and slow, in the two nearest planes
  for (let i = 0; i < 26; i++) {
    const depth = hash(i, 19);
    const mx = ((i * 173 + Math.sin(time * 0.3 + i) * 30 - camX * (0.2 + depth * 0.3) - time * (6 + depth * 10)) % (w + 80) + w + 80) % (w + 80) - 40;
    const my = horizon + ((i * 97 + time * (3 + depth * 5)) % Math.max(1, floorScreen - horizon));
    ctx.fillStyle = `rgba(255, 255, 255, ${0.18 + Math.sin(time * 1.2 + i) * 0.1 + depth * 0.15})`;
    ctx.beginPath();
    ctx.arc(mx, my, 1 + depth * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return true;
}
