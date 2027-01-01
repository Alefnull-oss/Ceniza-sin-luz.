import type { PropDeco } from '../types';
import type { DrawGlowFn } from './types';

type Ctx = CanvasRenderingContext2D;

const TAU = Math.PI * 2;
const SILVER = 'rgba(226, 236, 248,';
const COPPER = 'rgba(223, 158, 90,';

/** Deterministic 0..1 hash, stable across frames and independent of the tile's screen origin. */
function h2(i: number, j: number, seed = 0): number {
  let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(seed | 0, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Contact shadow: what separates an object standing on the ground from a sticker on the wall.
 * Drawn in the prop's local frame (origin at its feet).
 */
export function groundContactShadow(ctx: Ctx, rx: number, ry = 4.5, alpha = 0.38): void {
  ctx.fillStyle = `rgba(4, 6, 12, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(0, 1.5, rx, ry, 0, 0, TAU);
  ctx.fill();
}

/** Copper inlays at the joints of the two upper courses: the ashlar of the east is bound with copper. */
function copperJoints(g: Ctx, w: number, seed: number, top: number, bot: number): void {
  g.fillStyle = `${COPPER} 0.34)`;
  for (let x = 18 + h2(seed, 3, 91) * 30; x < w - 14; x += 44 + h2(seed, x | 0, 93) * 44) {
    g.fillRect(x, top + 4, 1.6, 7);
    g.fillRect(x, bot - 11, 1.6, 7);
  }
}

function pointOnQuad(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, t: number): [number, number] {
  const u = 1 - t;
  return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1];
}

const CYCLE_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

/**
 * The lunar wall, carved per room. The same silvered ashlar runs through the whole east; what tells
 * the pilgrim which room they are in is the frieze under the cornice, carved with each room's trade:
 * the Barrio's spools, the Taller's weave, the Escalera's twenty-seven steps, the Celda's echo
 * niches and the Ocular's cycle panels. Painted once into the platform's cached tile.
 */
export function paintMoonAshlarFrieze(g: Ctx, w: number, h: number, variant: string, seed: number): void {
  if (h < 60 || w < 160) return;
  const top = 24;
  const bot = 48;
  const midY = 36;

  // Recessed band under the cornice
  const band = g.createLinearGradient(0, top, 0, bot);
  band.addColorStop(0, 'rgba(6, 9, 16, 0.64)');
  band.addColorStop(1, 'rgba(6, 9, 16, 0.3)');
  g.fillStyle = band;
  g.fillRect(0, top, w, bot - top);
  g.fillStyle = 'rgba(255, 255, 255, 0.05)';
  g.fillRect(0, top, w, 1);
  g.fillStyle = 'rgba(0, 0, 0, 0.34)';
  g.fillRect(0, bot, w, 1.5);
  g.fillStyle = `${COPPER} 0.42)`;
  g.fillRect(0, bot + 2, w, 1.2);

  g.save();
  if (variant === 'barrio_cuerdas') {
    // Bobinas empotradas: the spools the silver is wound on, threaded one to the next
    copperJoints(g, w, seed, top, bot);
    for (let x = 36; x < w - 30; x += 96) {
      g.fillStyle = 'rgba(6, 9, 16, 0.55)';
      g.beginPath();
      g.arc(x, midY, 9.5, 0, TAU);
      g.fill();
      g.strokeStyle = `${COPPER} 0.55)`;
      g.lineWidth = 1.2;
      g.stroke();
      for (const r of [2.5, 5, 7.5]) {
        g.strokeStyle = `${SILVER} ${r === 7.5 ? 0.5 : 0.28})`;
        g.lineWidth = 1;
        g.beginPath();
        g.arc(x, midY, r, 0, TAU);
        g.stroke();
      }
      g.fillStyle = `${COPPER} 0.7)`;
      g.beginPath();
      g.arc(x, midY, 1.4, 0, TAU);
      g.fill();
      // the taut thread leaving this spool toward the next, with a small sag
      const nx = Math.min(w - 26.5, x + 96);
      g.strokeStyle = `${SILVER} 0.36)`;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x + 9.5, midY);
      g.quadraticCurveTo((x + nx) * 0.5, midY + 4.5, nx - 9.5, midY);
      g.stroke();
      // copper staples holding the thread to the stone
      g.fillStyle = `${COPPER} 0.5)`;
      for (const t of [0.3, 0.7]) {
        const [sx, sy] = pointOnQuad(x + 9.5, midY, (x + nx) * 0.5, midY + 4.5, nx - 9.5, midY, t);
        g.fillRect(sx - 1, sy - 2.5, 2, 5);
      }
    }
  } else if (variant === 'taller_hilos') {
    // El telar: a diamond weave across the band, copper at every crossing
    copperJoints(g, w, seed, top, bot);
    g.strokeStyle = `${SILVER} 0.2)`;
    g.lineWidth = 1;
    for (let x = -24; x < w; x += 24) {
      g.beginPath();
      g.moveTo(x, bot - 2);
      g.lineTo(x + 24, top + 2);
      g.stroke();
      g.beginPath();
      g.moveTo(x, top + 2);
      g.lineTo(x + 24, bot - 2);
      g.stroke();
    }
    g.fillStyle = `${COPPER} 0.62)`;
    for (let x = -12; x < w; x += 24) {
      g.beginPath();
      g.arc(x + 12, midY, 1.6, 0, TAU);
      g.fill();
    }
  } else if (variant === 'escalera_vigilia' && w / 27 >= 12) {
    // El friso de los veintisiete peldaños: each mark climbs a little higher than the last
    const pitch = w / 27;
    g.font = '600 9px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    for (let i = 1; i <= 27; i++) {
      const x = (i - 0.5) * pitch;
      const rise = 7 + ((i - 1) * 19) / 26;
      const major = i % 9 === 0;
      // a tread carved into the band, each one a little higher than the last
      g.fillStyle = `${SILVER} ${major ? 0.2 : 0.09})`;
      g.fillRect(x - pitch * 0.42, bot - rise, pitch * 0.84, rise);
      g.fillStyle = major ? `${COPPER} 0.9)` : `${SILVER} ${i % 3 === 0 ? 0.6 : 0.34})`;
      g.fillRect(x - pitch * 0.42, bot - rise, pitch * 0.84, major ? 2.5 : 1.5);
      if (major) {
        g.fillStyle = `${COPPER} 0.78)`;
        g.fillText(String(i), x, bot + 12);
      }
    }
    g.textAlign = 'start';
  } else if (variant === 'celda_oyentes') {
    // Nichos de eco: an arched listening niche with a crescent in it, and the echo leaving it
    for (let x = 44; x < w - 40; x += 104) {
      g.fillStyle = 'rgba(5, 8, 15, 0.62)';
      g.beginPath();
      g.moveTo(x - 11, bot - 3);
      g.lineTo(x - 11, midY - 1);
      g.arc(x, midY - 1, 11, Math.PI, 0);
      g.lineTo(x + 11, bot - 3);
      g.closePath();
      g.fill();
      g.strokeStyle = `${SILVER} 0.22)`;
      g.lineWidth = 1;
      g.stroke();
      g.fillStyle = `${SILVER} 0.5)`;
      g.beginPath();
      g.arc(x - 1, midY + 1, 4.6, 0, TAU);
      g.arc(x + 1.2, midY + 0.4, 4, 0, TAU, true);
      g.fill('evenodd');
      for (const r of [16, 22]) {
        g.strokeStyle = `${SILVER} ${r === 16 ? 0.3 : 0.15})`;
        g.beginPath();
        g.arc(x, midY, r, -0.6, 0.6);
        g.stroke();
      }
    }
  } else if (variant === 'ocular_mayor') {
    // Paneles de ciclo: the telescope's turning cycles, numbered, one panel after another
    let k = 0;
    for (let x = 28; x + 150 <= w - 20; x += 170, k++) {
      g.fillStyle = 'rgba(5, 8, 15, 0.5)';
      g.fillRect(x, top + 3, 150, bot - top - 7);
      g.strokeStyle = `${COPPER} 0.5)`;
      g.lineWidth = 1;
      g.strokeRect(x + 0.5, top + 3.5, 149, bot - top - 8);
      const ax = x + 20;
      g.strokeStyle = `${SILVER} 0.55)`;
      g.beginPath();
      g.arc(ax, midY, 6.5, 0, TAU);
      g.stroke();
      g.strokeStyle = `${COPPER} 0.6)`;
      g.beginPath();
      g.moveTo(ax - 9, midY);
      g.lineTo(ax + 9, midY);
      g.moveTo(ax, midY - 9);
      g.lineTo(ax, midY + 9);
      g.stroke();
      g.font = '700 10px Georgia, serif';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillStyle = `${SILVER} 0.6)`;
      g.fillText(CYCLE_NUMERALS[k % CYCLE_NUMERALS.length], x + 38, midY + 0.5);
      for (let t = 0; t < 7; t++) {
        g.fillStyle = `${SILVER} ${t === 3 ? 0.5 : 0.25})`;
        g.fillRect(x + 62 + t * 11, midY - (t === 3 ? 4 : 2.5), 1.5, t === 3 ? 8 : 5);
      }
    }
    g.textAlign = 'start';
    g.textBaseline = 'alphabetic';
  } else {
    copperJoints(g, w, seed, top, bot);
  }
  g.restore();
}

// ───────────────────────────── furniture ─────────────────────────────

/**
 * Melchor's eastern furniture speaks one language: taut silver thread, ivory ceramic and copper.
 * The pieces that came from another vocabulary were redrawn into it — the relay dish is a copper
 * listening horn, the oscilloscope console a tuning slate, the glass condenser an ivory alembic.
 * Same role, same silence, other material.
 */
export function drawLunarCraftProp(
  ctx: Ctx,
  prop: PropDeco,
  time: number,
  drawGlow: DrawGlowFn,
  player?: { x: number; y: number; active: boolean }
): boolean {
  switch (prop.kind) {
    case 'copperLantern':
      ctx.save();
      drawCopperLantern(ctx, time, prop.x, drawGlow);
      ctx.restore();
      return true;
    case 'relayDish':
      ctx.save();
      drawListeningHorn(ctx, time, prop.x, drawGlow);
      ctx.restore();
      return true;
    case 'controlConsole':
      ctx.save();
      drawTuningSlate(ctx, time, prop.x, drawGlow);
      ctx.restore();
      return true;
    case 'condenserColumn':
      ctx.save();
      drawIvoryAlembic(ctx, time, prop.x, drawGlow);
      ctx.restore();
      return true;
    case 'lunarMast':
      ctx.save();
      drawThreadMast(ctx, prop, time, drawGlow, player);
      ctx.restore();
      return true;
    default:
      return false;
  }
}

function rivets(ctx: Ctx, points: [number, number][], r = 1.7): void {
  ctx.fillStyle = '#df9e5a';
  for (const [x, y] of points) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
}

/** A candle in a copper and ivory lantern on an iron post: the warm stop on a cold street. */
function drawCopperLantern(ctx: Ctx, time: number, seedX: number, drawGlow: DrawGlowFn): void {
  groundContactShadow(ctx, 13, 4, 0.42);
  // basalt plinth with a brass edge (the bounce pad's bollards)
  ctx.fillStyle = '#252a38';
  ctx.strokeStyle = '#c98c52';
  ctx.lineWidth = 1.4;
  ctx.fillRect(-9, -7, 18, 7);
  ctx.strokeRect(-9, -7, 18, 7);
  // iron post, lit on one side
  ctx.fillStyle = '#1c2231';
  ctx.strokeStyle = '#3d475c';
  ctx.lineWidth = 1;
  ctx.fillRect(-2, -104, 4, 97);
  ctx.strokeRect(-2, -104, 4, 97);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fillRect(-2, -104, 1, 97);
  ctx.fillStyle = '#c98c52';
  ctx.fillRect(-4, -60, 8, 3);
  // copper hook
  ctx.strokeStyle = '#df9e5a';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -104);
  ctx.quadraticCurveTo(0, -114, 12, -114);
  ctx.stroke();

  // the lantern swings from the hook
  const sway = Math.sin(time * 1.6 + seedX * 0.05) * 2.4;
  ctx.save();
  ctx.translate(12 + sway * 0.3, -114);
  ctx.rotate(sway * 0.035);
  ctx.strokeStyle = '#8b6a46';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 7);
  ctx.stroke();
  // top cap
  ctx.fillStyle = '#b5794a';
  ctx.strokeStyle = '#df9e5a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-8, 9);
  ctx.lineTo(8, 9);
  ctx.lineTo(5, 13);
  ctx.lineTo(-5, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // ivory glass, candle inside; the panes are darker at the edges
  const glass = ctx.createLinearGradient(-7, 0, 7, 0);
  glass.addColorStop(0, '#d9a45c');
  glass.addColorStop(0.5, '#ffe9b8');
  glass.addColorStop(1, '#d9a45c');
  ctx.fillStyle = glass;
  ctx.fillRect(-7, 13, 14, 18);
  const flick = 0.86 + Math.sin(time * 9 + seedX) * 0.1 + Math.sin(time * 23.7 + seedX * 0.3) * 0.04;
  ctx.fillStyle = 'rgba(255, 170, 70, 0.5)';
  ctx.beginPath();
  ctx.arc(0, 25, 3.6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff6dc';
  ctx.beginPath();
  ctx.moveTo(0, 28);
  ctx.quadraticCurveTo(2.2, 23, 0, 17.5 - (flick - 0.86) * 10);
  ctx.quadraticCurveTo(-2.2, 23, 0, 28);
  ctx.fill();
  // copper ribs over the glass
  ctx.strokeStyle = '#9c6a42';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-7, 13);
  ctx.lineTo(-7, 31);
  ctx.moveTo(7, 13);
  ctx.lineTo(7, 31);
  ctx.moveTo(0, 13);
  ctx.lineTo(0, 31);
  ctx.stroke();
  // ceramic base, its lower half in shade
  const baseG = ctx.createLinearGradient(0, 31, 0, 38);
  baseG.addColorStop(0, '#e9e4da');
  baseG.addColorStop(1, '#a9a396');
  ctx.fillStyle = baseG;
  ctx.strokeStyle = '#c98c52';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-8, 31);
  ctx.lineTo(8, 31);
  ctx.lineTo(5, 38);
  ctx.lineTo(-5, 38);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  drawGlow(ctx, 'amber', 12, -96, 150, 0.46 * (0.92 + 0.08 * Math.sin(time * 9 + seedX)));
  drawGlow(ctx, 'amber', 12, -96, 52, 0.3);
}

/**
 * A copper listening horn on a riveted plinth, its mouth covered with a drum skin and aimed up at
 * El Ocular. It hums back what the Coro sings; a soft pulse leaves the skin every few seconds.
 */
function drawListeningHorn(ctx: Ctx, time: number, seedX: number, drawGlow: DrawGlowFn): void {
  groundContactShadow(ctx, 18, 4.5, 0.4);
  const baseG = ctx.createLinearGradient(0, -24, 0, 0);
  baseG.addColorStop(0, '#2a3244');
  baseG.addColorStop(1, '#141925');
  ctx.fillStyle = baseG;
  ctx.strokeStyle = '#c98c52';
  ctx.lineWidth = 1.8;
  ctx.fillRect(-16, -24, 32, 24);
  ctx.strokeRect(-16, -24, 32, 24);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.fillRect(-16, -10, 32, 10);
  rivets(ctx, [[-11, -5], [11, -5], [0, -19]]);
  // copper stem with a knee joint
  ctx.strokeStyle = '#b5794a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(2, -52);
  ctx.lineTo(0, -66);
  ctx.stroke();
  ctx.strokeStyle = '#f2c07a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-1, -24);
  ctx.lineTo(1, -52);
  ctx.stroke();
  ctx.fillStyle = '#df9e5a';
  ctx.beginPath();
  ctx.arc(2, -52, 4, 0, TAU);
  ctx.fill();

  // the horn
  ctx.save();
  ctx.translate(0, -70);
  ctx.rotate(-0.5 + Math.sin(time * 0.7 + seedX * 0.01) * 0.04);
  const bellG = ctx.createLinearGradient(-20, 0, 20, 0);
  bellG.addColorStop(0, '#8a5a36');
  bellG.addColorStop(0.45, '#e2a262');
  bellG.addColorStop(1, '#9c6638');
  ctx.fillStyle = bellG;
  ctx.strokeStyle = '#df9e5a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-5, 14);
  ctx.quadraticCurveTo(-10, -2, -26, -22);
  ctx.lineTo(26, -22);
  ctx.quadraticCurveTo(10, -2, 5, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // mouth: ivory drum skin in a copper rim
  ctx.fillStyle = '#f4ead8';
  ctx.beginPath();
  ctx.ellipse(0, -22, 26, 8, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.beginPath();
  ctx.ellipse(0, -20, 26, 5, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#9aa8c4';
  ctx.beginPath();
  ctx.arc(3, -22, 4, 0, TAU);
  ctx.arc(5, -22.6, 3.4, 0, TAU, true);
  ctx.fill('evenodd');
  // a soft pulse leaving the skin
  const t = (time * 0.45 + seedX * 0.01) % 1;
  ctx.strokeStyle = `${SILVER} ${(1 - t) * 0.5})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, -22 - 8 - t * 20, 26 + t * 8, 8 + t * 3, 0, 0, TAU);
  ctx.stroke();
  // tuning pins on the throat
  ctx.fillStyle = '#141925';
  for (const px of [-3, 3]) ctx.fillRect(px - 0.8, 6, 1.6, 6);
  ctx.restore();

  // silver thread lashing the horn to its plinth
  ctx.strokeStyle = `${SILVER} 0.5)`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-15, -22);
  ctx.quadraticCurveTo(-24, -54, -20, -92);
  ctx.stroke();
  drawGlow(ctx, 'silver', 0, -92, 64, 0.2);
}

/**
 * Melchor's tuning slate: the chalkboard of the Común, standing on a riveted cabinet. A stave with
 * a note that walks its five lines — the five rings — and a copper toggle under it.
 */
function drawTuningSlate(ctx: Ctx, time: number, seedX: number, drawGlow: DrawGlowFn): void {
  groundContactShadow(ctx, 30, 5, 0.4);
  ctx.fillStyle = '#1f2432';
  ctx.strokeStyle = '#c98c52';
  ctx.lineWidth = 2.2;
  ctx.fillRect(-34, -48, 68, 48);
  ctx.strokeRect(-34, -48, 68, 48);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.fillRect(-34, -24, 68, 24);
  rivets(ctx, [[-29, -5], [29, -5], [-29, -43], [29, -43]], 1.5);
  // ceramic ivory hood
  ctx.fillStyle = '#e9e4da';
  ctx.strokeStyle = '#252a38';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-38, -48);
  ctx.lineTo(-28, -82);
  ctx.lineTo(28, -82);
  ctx.lineTo(38, -48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(20, 26, 40, 0.12)';
  ctx.fillRect(-27, -52, 54, 4);
  // the slate
  ctx.fillStyle = '#0c1f30';
  ctx.fillRect(-24, -76, 48, 24);
  ctx.strokeStyle = '#c98c52';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-24, -76, 48, 24);
  const lines = [-70, -66.5, -63, -59.5, -56];
  ctx.strokeStyle = `${SILVER} 0.3)`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const ly of lines) {
    ctx.moveTo(-21, ly);
    ctx.lineTo(21, ly);
  }
  ctx.stroke();
  const step = Math.floor(time * 1.8 + seedX * 0.01) % 16;
  const nx = -19 + step * 2.5;
  const ny = lines[step % 5];
  ctx.fillStyle = '#eef7ff';
  ctx.beginPath();
  ctx.arc(nx, ny + 1, 2.6, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#eef7ff';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(nx + 2.3, ny + 1);
  ctx.lineTo(nx + 2.3, ny - 7);
  ctx.stroke();
  // copper toggle and the crimson & lunar indicator vials
  ctx.fillStyle = '#ff4b5e';
  ctx.fillRect(-22, -36, 7, 16);
  ctx.fillStyle = '#f4f7fc';
  ctx.fillRect(-10, -36, 7, 16);
  ctx.fillStyle = '#df9e5a';
  ctx.beginPath();
  ctx.arc(12, -28, 6, 0, TAU);
  ctx.arc(24, -28, 4, 0, TAU);
  ctx.fill();
  drawGlow(ctx, 'silver', 0, -64, 60, 0.16);
  drawGlow(ctx, 'crimson', -18, -28, 22, 0.16);
}

/**
 * An alembic of turned ivory ceramic bound with copper hoops, where the silver is cooled. A small
 * round window shows the cold light working inside; silver thread cools wound around its belly.
 */
function drawIvoryAlembic(ctx: Ctx, time: number, seedX: number, drawGlow: DrawGlowFn): void {
  groundContactShadow(ctx, 28, 5, 0.42);
  ctx.fillStyle = '#252a38';
  ctx.strokeStyle = '#df9e5a';
  ctx.lineWidth = 2;
  ctx.fillRect(-28, -16, 56, 16);
  ctx.strokeRect(-28, -16, 56, 16);
  rivets(ctx, [[-21, -5], [21, -5]]);
  // body: a lathe-turned profile, lit from the upper left
  const bodyG = ctx.createRadialGradient(-14, -104, 6, 0, -84, 70);
  bodyG.addColorStop(0, '#f4efe6');
  bodyG.addColorStop(0.55, '#e9e4da');
  bodyG.addColorStop(1, '#b9b3a6');
  ctx.fillStyle = bodyG;
  ctx.strokeStyle = '#252a38';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-12, -150);
  ctx.quadraticCurveTo(-16, -134, -22, -128);
  ctx.quadraticCurveTo(-32, -108, -30, -78);
  ctx.quadraticCurveTo(-28, -36, -14, -20);
  ctx.lineTo(14, -20);
  ctx.quadraticCurveTo(28, -36, 30, -78);
  ctx.quadraticCurveTo(32, -108, 22, -128);
  ctx.quadraticCurveTo(16, -134, 12, -150);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // the lower half of the belly in shade
  ctx.fillStyle = 'rgba(20, 26, 40, 0.16)';
  ctx.beginPath();
  ctx.moveTo(-30, -78);
  ctx.quadraticCurveTo(-28, -36, -14, -20);
  ctx.lineTo(14, -20);
  ctx.quadraticCurveTo(28, -36, 30, -78);
  ctx.closePath();
  ctx.fill();
  // the cold light working inside, behind a copper bezel
  const pulse = 0.68 + Math.sin(time * 2.3 + seedX * 0.015) * 0.2;
  const beadY = -86 + Math.sin(time * 3.1 + seedX) * 7;
  ctx.fillStyle = `rgba(145, 228, 255, ${0.55 * pulse})`;
  ctx.beginPath();
  ctx.arc(0, -86, 9, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#c98c52';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = `rgba(200, 240, 255, ${0.8 * pulse})`;
  ctx.beginPath();
  ctx.arc(0, beadY, 3.2, 0, TAU);
  ctx.fill();
  // copper hoops
  ctx.strokeStyle = '#c98c52';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-27, -50);
  ctx.lineTo(27, -50);
  ctx.moveTo(-30, -84);
  ctx.lineTo(30, -84);
  ctx.moveTo(-27, -118);
  ctx.lineTo(27, -118);
  ctx.stroke();
  // silver thread cooling, wound around the belly
  ctx.strokeStyle = `${SILVER} ${0.5 + pulse * 0.2})`;
  ctx.lineWidth = 1.3;
  for (const o of [-8, -2, 4]) {
    ctx.beginPath();
    ctx.moveTo(-29, -66 + o);
    ctx.quadraticCurveTo(0, -50 + o, 29, -70 + o);
    ctx.stroke();
  }
  // copper crown
  ctx.fillStyle = '#b5794a';
  ctx.strokeStyle = '#df9e5a';
  ctx.lineWidth = 1.6;
  ctx.fillRect(-14, -158, 28, 8);
  ctx.strokeRect(-14, -158, 28, 8);
  ctx.strokeStyle = '#df9e5a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -158);
  ctx.lineTo(0, -168);
  ctx.stroke();
  ctx.fillStyle = '#92d8ff';
  ctx.beginPath();
  ctx.arc(0, -170, 3.2, 0, TAU);
  ctx.fill();
  // Melchor's two vials racked at the foot
  ctx.strokeStyle = '#df9e5a';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#ff4b5e';
  ctx.fillRect(-24, -44, 5, 24);
  ctx.strokeRect(-24, -44, 5, 24);
  ctx.fillStyle = '#f4f7fc';
  ctx.fillRect(19, -44, 5, 24);
  ctx.strokeRect(19, -44, 5, 24);

  drawGlow(ctx, 'silver', 0, -86, 104, 0.2 + pulse * 0.08);
  drawGlow(ctx, 'crimson', -22, -32, 30, 0.16);
  drawGlow(ctx, 'ivory', 22, -32, 30, 0.14);
}

/**
 * A winding mast of the Barrio: graphite and copper, a pulley at its top, and the silver threads
 * strung from it to the roofs it serves. They hum when the pilgrim walks beneath them.
 */
function drawThreadMast(
  ctx: Ctx,
  prop: PropDeco,
  time: number,
  drawGlow: DrawGlowFn,
  player?: { x: number; y: number; active: boolean }
): void {
  const top = -300;
  groundContactShadow(ctx, 16, 4.5, 0.42);
  // pole with copper bands
  ctx.fillStyle = '#1c2231';
  ctx.strokeStyle = '#3d475c';
  ctx.lineWidth = 1;
  ctx.fillRect(-3, top, 6, -top);
  ctx.strokeRect(-3, top, 6, -top);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fillRect(-3, top, 1, -top);
  ctx.fillStyle = '#c98c52';
  for (let y = -30; y > top; y -= 60) ctx.fillRect(-4, y, 8, 3);
  // basalt bollard at the foot
  ctx.fillStyle = '#252a38';
  ctx.strokeStyle = '#c98c52';
  ctx.lineWidth = 1.6;
  ctx.fillRect(-11, -14, 22, 14);
  ctx.strokeRect(-11, -14, 22, 14);
  rivets(ctx, [[-7, -4], [7, -4]]);
  // pulley
  ctx.save();
  ctx.translate(0, top);
  ctx.rotate(time * 0.25);
  ctx.strokeStyle = '#df9e5a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, TAU);
  ctx.moveTo(-9, 0);
  ctx.lineTo(9, 0);
  ctx.moveTo(0, -9);
  ctx.lineTo(0, 9);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#92d8ff';
  ctx.beginPath();
  ctx.arc(0, top, 2.6, 0, TAU);
  ctx.fill();
  drawGlow(ctx, 'silver', 0, top, 40, 0.22);

  // the threads
  const anchors = prop.threadAnchors ?? [];
  const s = prop.scale ?? 1;
  for (let k = 0; k < anchors.length; k++) {
    const [ex, ey] = anchors[k];
    const midX = ex * 0.5;
    const midY = (top + ey) * 0.5 + 22;
    let proximity = 0;
    if (player?.active) {
      const mx = prop.x + (prop.flip ? -1 : 1) * midX * s;
      const my = prop.y + midY * s;
      proximity = Math.max(0, 1 - Math.hypot(player.x - mx, player.y - my) / 260);
    }
    const vib = Math.sin(time * 22 + k * 1.7) * (1.2 + proximity * 2.6);
    ctx.strokeStyle = `${SILVER} ${0.5 + proximity * 0.3})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, top);
    ctx.quadraticCurveTo(midX, midY + vib, ex, ey);
    ctx.stroke();
    // a bead of light running along the thread toward the roof
    const u = (time * 0.3 + k * 0.5) % 1;
    const [bx, by] = pointOnQuad(0, top, midX, midY + vib, ex, ey, u);
    ctx.fillStyle = 'rgba(238, 247, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(bx, by, 2, 0, TAU);
    ctx.fill();
  }
}
