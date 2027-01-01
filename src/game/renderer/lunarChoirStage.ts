import type { BossState } from '../types';
import type { DrawGlowFn } from './types';

type Ctx = CanvasRenderingContext2D;

const TAU = Math.PI * 2;

/** Cracks across the projector's mirror, one for each master cable that has snapped. */
const MIRROR_CRACKS: [number, number][][] = [
  [
    [-39, -4],
    [-25, 1],
    [-13, -3],
  ],
  [
    [36, 22],
    [25, 12],
    [21, 4],
  ],
  [
    [-14, -37],
    [-10, -24],
    [-4, -14],
  ],
  [
    [16, -36],
    [13, -24],
    [20, -13],
  ],
];

/**
 * El Ojo de la Lente — the projector's mirror is an iris that turns to the pilgrim while the Coro
 * sings: the fight is being watched. It opens through the entry intro, blinks on the beat, and
 * takes one crack for every master cable that snaps. (Drawn in the projector's local frame.)
 */
export function drawChoirLensEye(
  ctx: Ctx,
  boss: BossState,
  ex: number,
  ey: number,
  playerX: number,
  playerY: number,
  time: number,
  beatPulse: number,
  drawGlow: DrawGlowFn
): void {
  const broken = Math.min(4, boss.choirBrokenCables ?? 0);
  const intro = boss.choirIntroTimer ?? 0;
  const dying = boss.move === 'mcBroken' ? Math.max(0, boss.koTimer / 2.8) : 1;
  const introOpen = boss.active ? Math.min(1, Math.max(0, (3.2 - intro) / 2.2)) : 1;
  const blink =
    boss.active && boss.move !== 'mcBroken' ? Math.min(1, Math.max(0, (beatPulse - 0.72) / 0.28)) * 0.8 : 0;
  const open = introOpen * dying * (1 - blink);
  const coda = boss.phase === 2;

  ctx.save();
  ctx.translate(ex, ey);

  // The projector guttering: once three cables are gone its light stutters
  if (broken >= 3 && dying > 0) {
    ctx.fillStyle = `rgba(20, 26, 40, ${(0.2 + 0.16 * Math.sin(time * 37) + 0.08 * Math.sin(time * 91)) * dying})`;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, TAU);
    ctx.fill();
  }

  // Iris well recessed in the mirror
  ctx.fillStyle = '#141a28';
  ctx.beginPath();
  ctx.arc(0, 0, 25, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = coda ? 'rgba(255, 214, 140, 0.8)' : 'rgba(170, 214, 250, 0.75)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Iris threads
  ctx.save();
  ctx.rotate(time * (coda ? 0.5 : 0.2));
  ctx.strokeStyle = coda ? 'rgba(255, 214, 140, 0.35)' : 'rgba(138, 214, 255, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ctx.moveTo(Math.cos(a) * 11, Math.sin(a) * 11);
    ctx.lineTo(Math.cos(a) * 23, Math.sin(a) * 23);
  }
  ctx.stroke();
  ctx.restore();

  // The pupil turns to the pilgrim
  const dx = playerX - ex;
  const dy = playerY - ey;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const px = (dx / dist) * 12;
  const py = (dy / dist) * 12;
  const pupilR = 9 + beatPulse * 2.5 + broken * 0.5;
  ctx.fillStyle = '#05070d';
  ctx.beginPath();
  ctx.arc(px, py, pupilR, 0, TAU);
  ctx.fill();
  ctx.fillStyle = coda ? 'rgba(255, 226, 152, 0.85)' : 'rgba(138, 214, 255, 0.8)';
  ctx.beginPath();
  ctx.arc(px, py, pupilR * 0.42, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(px - 3.5, py - 3.5, 1.8, 0, TAU);
  ctx.fill();

  // Lid: the mirror surface itself, closing over the well (clipped to the iris, so only its
  // curved edge shows — a slit when it blinks, nothing when the eye is open)
  const lidY = -37.5 + (1 - open) * 62.5;
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 25, 0, TAU);
  ctx.clip();
  ctx.fillStyle = '#d8ecff';
  ctx.strokeStyle = '#f4faff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-26, -60);
  ctx.lineTo(-26, lidY);
  ctx.quadraticCurveTo(0, lidY + 9, 26, lidY);
  ctx.lineTo(26, -60);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Cracks across the mirror
  if (broken > 0) {
    ctx.strokeStyle = `rgba(70, 84, 110, ${0.9 * dying})`;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < broken; i++) {
      const crack = MIRROR_CRACKS[i];
      ctx.beginPath();
      crack.forEach(([x, y], j) => (j === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
    }
  }
  ctx.restore();

  drawGlow(ctx, coda ? 'amber' : 'silver', ex, ey, 84, (coda ? 0.3 : 0.22) * dying);
}

/**
 * Coda: the master cables lash from the ceiling to where the pilgrim stands. Aimed two beats ahead
 * (a dashed line, the cable drawn back), then snapped for an instant.
 */
export function drawChoirCableLashes(ctx: Ctx, boss: BossState, time: number, drawGlow: DrawGlowFn): void {
  const whips = boss.choirCableWhips;
  if (!whips || whips.length === 0 || boss.defeated) return;
  for (const wp of whips) {
    if (wp.telegraph > 0) {
      const p = 1 - wp.telegraph / Math.max(0.01, wp.maxTelegraph);
      ctx.save();
      ctx.setLineDash([9, 7]);
      ctx.lineDashOffset = -time * 60;
      ctx.strokeStyle = `rgba(255, 224, 152, ${0.3 + p * 0.45})`;
      ctx.lineWidth = 1.6 + p * 1.4;
      ctx.beginPath();
      ctx.moveTo(wp.x0, wp.y0);
      ctx.lineTo(wp.x1, wp.y1);
      ctx.stroke();
      ctx.setLineDash([]);
      // where it will land
      ctx.strokeStyle = `rgba(255, 118, 132, ${0.35 + p * 0.5})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(wp.x1, wp.y1, 22 - p * 6, 0, TAU);
      ctx.stroke();
      // the cable drawn back to strike
      const side = wp.x1 >= wp.x0 ? -1 : 1;
      const back = 40 + p * 44;
      ctx.strokeStyle = 'rgba(223, 158, 90, 0.9)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(wp.x0, wp.y0);
      ctx.quadraticCurveTo(wp.x0 + side * back, wp.y0 + back * 0.35, wp.x0 + side * back * 0.4, wp.y0 + back);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(238, 247, 255, 0.95)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(wp.x0, wp.y0);
      ctx.quadraticCurveTo((wp.x0 + wp.x1) * 0.5 + Math.sin(time * 40) * 14, (wp.y0 + wp.y1) * 0.5, wp.x1, wp.y1);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(223, 158, 90, 0.9)';
      ctx.lineWidth = 2;
      ctx.stroke();
      drawGlow(ctx, 'amber', wp.x1, wp.y1, 70, 0.6);
      ctx.restore();
    }
  }
}

/**
 * The lullaby breaking: the cables come down as falling filaments and La Nota climbs out of the
 * cradle, alone, with its chord sounding around it. `frac` runs 0→1 over the 2.8 s of the descent.
 */
export function drawChoirOutro(ctx: Ctx, acx: number, cy: number, time: number, frac: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const fx = acx - 80 + i * 20 + Math.sin(time * 2 + i) * 6;
    const fy = cy + 30 + frac * (120 + (i % 3) * 46) + Math.sin(time * 3 + i) * 8;
    ctx.strokeStyle = `rgba(214, 235, 255, ${(1 - frac) * 0.7})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.quadraticCurveTo(fx + 6, fy + 14, fx - 2, fy + 30);
    ctx.stroke();
  }

  const nx = acx;
  const ny = cy - 10 - frac * 150;
  const haloA = Math.min(1, frac * 2.2);
  const halo = ctx.createRadialGradient(nx, ny, 4, nx, ny, 54);
  halo.addColorStop(0, `rgba(255, 236, 176, ${0.5 * haloA})`);
  halo.addColorStop(1, 'rgba(255, 214, 132, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(nx, ny, 54, 0, TAU);
  ctx.fill();
  // Its chord, three strings sounding in turn
  for (let k = 0; k < 3; k++) {
    const ph = (time * 2.6 + k / 3) % 1;
    ctx.strokeStyle = `rgba(255, 226, 152, ${(1 - ph) * 0.5 * haloA})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(nx, ny, 18 + ph * 30, 0, TAU);
    ctx.stroke();
  }
  // The note: head, stem, flag
  ctx.fillStyle = '#fff6d8';
  ctx.strokeStyle = '#ffae3d';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(nx - 3, ny + 8, 5.5, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(nx + 2.4, ny + 8);
  ctx.lineTo(nx + 2.4, ny - 16);
  ctx.quadraticCurveTo(nx + 14, ny - 10, nx + 9, ny - 1);
  ctx.stroke();
  ctx.restore();
}
