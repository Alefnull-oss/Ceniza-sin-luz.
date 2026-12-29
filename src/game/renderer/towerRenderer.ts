import type { BossState, EnemyState, PropDeco } from '../types';
import { drawSeedOfLife } from './fungalRenderer';
import type { BellRuntimeState, DrawGlowFn, RenderState } from './types';

/**
 * LA ATALAYA DE LA ESTRELLA LEJANA — Acto 1.5 renderer.
 *
 * Everything the spire shows is drawn from here:
 *  - interior masonry WALLS (not an open sky) with lancet windows the white
 *    roots press against, kneeling statues and Seed-of-Life medallions
 *  - the apex dome rendered as a 2.5D vault whose tentacles breach the oculus
 *  - the spire's own silver floors, doors, husks and chains
 *  - infected acolytes / chimeWisps and the Campanario boss
 */

/** Ivory cordyceps stalks bursting out of an infected host (head, hood, armour crack). */
function drawCordycepsStalks(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  count: number,
  height: number,
  time: number,
  seed: number,
  alpha = 1,
  spread = 10
): void {
  ctx.save();
  ctx.lineCap = 'round';
  const denom = Math.max(1, count - 1);
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : (i - denom / 2) / denom;
    const baseX = ox + t * spread * 2;
    const h = height * (0.72 + ((i * 37 + seed * 11) % 5) * 0.09);
    const lean = t * 0.9 + Math.sin(time * 0.9 + seed + i * 1.7) * 0.12;
    ctx.strokeStyle = `rgba(244, 240, 230, ${0.92 * alpha})`;
    ctx.lineWidth = 2.6 - Math.abs(t) * 1.1;
    ctx.beginPath();
    ctx.moveTo(baseX, oy);
    ctx.quadraticCurveTo(baseX + lean * 10, oy - h * 0.55, baseX + lean * 22, oy - h);
    ctx.stroke();
    // club-shaped spore tip
    ctx.fillStyle = `rgba(250, 247, 240, ${0.95 * alpha})`;
    ctx.beginPath();
    ctx.ellipse(baseX + lean * 22, oy - h, 3.4, 5.2, lean * 0.5, 0, Math.PI * 2);
    ctx.fill();
    // pale spore halo around the tip
    ctx.fillStyle = `rgba(236, 232, 222, ${0.22 * alpha})`;
    ctx.beginPath();
    ctx.arc(baseX + lean * 22, oy - h, 7.5, 0, Math.PI * 2);
    ctx.fill();
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.moveTo(baseX + lean * 8, oy - h * 0.5);
      ctx.quadraticCurveTo(
        baseX + lean * 8 + (i % 4 === 0 ? 7 : -7),
        oy - h * 0.58,
        baseX + lean * 10 + (i % 4 === 0 ? 9 : -9),
        oy - h * 0.7
      );
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A thick pale root-tentacle hanging from its anchor, ringed and swaying. */
function drawTendril(
  ctx: CanvasRenderingContext2D,
  len: number,
  width: number,
  time: number,
  phase: number,
  alpha: number
): void {
  const sway = Math.sin(time * 0.45 + phase) * len * 0.07;
  const curl = Math.cos(time * 0.33 + phase * 1.3) * len * 0.05;
  ctx.save();
  ctx.lineCap = 'round';
  const segs = 10;
  for (let s = 0; s < segs; s++) {
    const u0 = s / segs;
    const u1 = (s + 1) / segs;
    const bend = Math.sin(u0 * 2.6 + phase) * width * 0.35;
    const x0 = bend + sway * u0 * u0;
    const x1 = Math.sin(u1 * 2.6 + phase) * width * 0.35 + sway * u1 * u1;
    const y0 = u0 * len;
    const y1 = u1 * len;
    const lit = 0.8 + 0.2 * Math.sin(time * 0.8 + s * 0.9 + phase);
    ctx.strokeStyle = `rgba(240, 236, 228, ${alpha * lit})`;
    ctx.lineWidth = width * (1 - u0 * 0.74);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    if (s % 2 === 0) {
      ctx.strokeStyle = `rgba(150, 142, 134, ${alpha * 0.5})`;
      ctx.lineWidth = width * (1 - u0 * 0.74) * 0.22;
      ctx.beginPath();
      ctx.moveTo(x0 - width * (1 - u0 * 0.74) * 0.5, y0);
      ctx.lineTo(x0 + width * (1 - u0 * 0.74) * 0.5, y0);
      ctx.stroke();
    }
    // side rootlets
    if (s === 3 || s === 6) {
      ctx.strokeStyle = `rgba(244, 240, 232, ${alpha * 0.85})`;
      ctx.lineWidth = width * 0.16;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + width * 0.9, y0 - 6, x0 + width * 1.5, y0 + 14);
      ctx.stroke();
    }
  }
  // curled tapered tip
  const tipX = Math.sin(2.6 + phase) * width * 0.35 + sway;
  ctx.strokeStyle = `rgba(246, 243, 236, ${alpha})`;
  ctx.lineWidth = width * 0.26;
  ctx.beginPath();
  ctx.moveTo(tipX, len);
  ctx.quadraticCurveTo(tipX + curl * 2, len + 10, tipX + curl * 3 + width * 0.4, len + 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders the spire's interior WALLS as the backdrop: cold ashlar masonry,
 * kneeling statues in lancet niches, Seed-of-Life medallions and lancet
 * windows where the false stars are seen through the glass and the white
 * roots of the Distant Star press against the panes.
 * Everything is anchored to the room's real floor line so the niches stand ON
 * the floor the player walks, whatever the camera does.
 */
export function drawTowerBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderState
): void {
  const roomId = state.room.id;
  const isApex = roomId === 'atalaya_cupula';
  const isArena = roomId === 'atalaya_trono';
  const t = state.time;
  const pxFar = -state.cameraX * 0.14;
  const pxMid = -state.cameraX * 0.28;
  const pxDome = -state.cameraX * 0.5;

  // Main floor line on screen: lowest wide solid platform of the room
  let floorWorldY = state.room.height;
  for (const p of state.room.platforms) {
    if (!p.oneWay && p.w >= 400 && p.y > 300 && p.y < floorWorldY) floorWorldY = p.y;
  }
  const floorY = Math.min(height + 60, floorWorldY - state.cameraY);
  const bayH = 400;
  const topY = floorY - bayH;
  const botY = floorY - 6;

  // 1. Interior liturgical slate-stone wash (walls: near-opaque so the open sky is gone)
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  if (isApex) {
    grad.addColorStop(0, '#141a28');
    grad.addColorStop(0.45, '#111624');
    grad.addColorStop(0.78, '#0b0e18');
    grad.addColorStop(1, '#06070c');
  } else {
    grad.addColorStop(0, '#0e1119');
    grad.addColorStop(0.45, '#121724');
    grad.addColorStop(0.8, '#090b12');
    grad.addColorStop(1, '#05060a');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 2. Ashlar masonry courses with staggered joints (anchored to the floor line)
  ctx.save();
  ctx.strokeStyle = 'rgba(160, 174, 200, 0.075)';
  ctx.lineWidth = 1;
  for (let y = floorY - 46; y > -60; y -= 54) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(130, 144, 172, 0.055)';
  let row = 0;
  for (let y = floorY - 46; y > -60; y -= 54, row++) {
    const offset = ((row % 2) * 70 + pxFar) % 140;
    for (let x = offset - 140; x < width; x += 140) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 54);
      ctx.stroke();
    }
  }
  // Damp silver sheen creeping from the top of the vault
  const sheen = ctx.createLinearGradient(0, 0, 0, height * 0.6);
  sheen.addColorStop(0, 'rgba(150, 170, 205, 0.1)');
  sheen.addColorStop(1, 'rgba(150, 170, 205, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, width, height * 0.6);
  ctx.restore();

  // 3. Far wall bays: lancet niches with kneeling choristers alternating with lancet windows
  const bayW = 300;
  const startFar = Math.floor(-pxFar / bayW) * bayW - bayW;
  ctx.save();
  for (let wx = startFar; wx < -pxFar + width + bayW; wx += bayW) {
    const sx = wx + pxFar;
    const seed = Math.abs(Math.round(wx / bayW));
    const cx = sx + bayW * 0.5;
    const half = 62;

    // Recessed pointed-arch bay shadow
    ctx.fillStyle = 'rgba(4, 5, 9, 0.78)';
    ctx.beginPath();
    ctx.moveTo(cx - half, botY);
    ctx.lineTo(cx - half, topY + 70);
    ctx.quadraticCurveTo(cx, topY - 48, cx + half, topY + 70);
    ctx.lineTo(cx + half, botY);
    ctx.closePath();
    ctx.fill();
    // Pillar edges flanking the bay
    ctx.strokeStyle = 'rgba(196, 206, 226, 0.2)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - half - 4, botY);
    ctx.lineTo(cx - half - 4, topY + 70);
    ctx.quadraticCurveTo(cx, topY - 58, cx + half + 4, topY + 70);
    ctx.lineTo(cx + half + 4, botY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(220, 228, 244, 0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (seed % 2 === 0) {
      // --- NICHE: a kneeling chorister carved in silver-stone, head bowed
      ctx.fillStyle = 'rgba(22, 27, 42, 1)';
      ctx.fillRect(cx - half + 8, botY - 170, (half - 8) * 2, 170);
      ctx.fillStyle = 'rgba(120, 130, 156, 0.5)';
      ctx.beginPath();
      ctx.moveTo(cx - 32, botY - 44);
      ctx.quadraticCurveTo(cx - 36, botY - 108, cx - 6, botY - 144);
      ctx.quadraticCurveTo(cx + 24, botY - 136, cx + 28, botY - 84);
      ctx.lineTo(cx + 32, botY - 44);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(150, 160, 184, 0.6)';
      ctx.beginPath();
      ctx.arc(cx + 4, botY - 150, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(16, 20, 32, 1)';
      ctx.beginPath();
      ctx.arc(cx + 9, botY - 150, 6, 0, Math.PI * 2);
      ctx.fill();
      // Rim light from the window side
      ctx.strokeStyle = 'rgba(236, 242, 252, 0.6)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + 28, botY - 84);
      ctx.lineTo(cx + 32, botY - 44);
      ctx.moveTo(cx + 12, botY - 160);
      ctx.quadraticCurveTo(cx + 20, botY - 154, cx + 17, botY - 142);
      ctx.stroke();
      // Pale hyphae growing over the statue — the infection has reached the spire
      ctx.strokeStyle = 'rgba(238, 234, 226, 0.34)';
      ctx.lineWidth = 1.2;
      for (let k = 0; k < 4; k++) {
        const hx = cx - 18 + k * 12;
        const sw = Math.sin(t * 0.7 + k * 1.9 + seed) * 3;
        ctx.beginPath();
        ctx.moveTo(hx, botY - 40);
        ctx.quadraticCurveTo(hx + sw, botY - 80, hx + sw * 1.6 + (k % 2 ? 8 : -6), botY - 120 - k * 6);
        ctx.stroke();
      }
      // Vigil candle at the statue's feet
      ctx.fillStyle = 'rgba(255, 214, 160, 0.9)';
      ctx.beginPath();
      ctx.ellipse(cx - 42, botY - 24, 2.4, 5.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 196, 120, 0.14)';
      ctx.beginPath();
      ctx.arc(cx - 42, botY - 24, 24, 0, Math.PI * 2);
      ctx.fill();
      // Seed of Life medallion in the arch head
      drawSeedOfLife(ctx, cx, topY + 14, 11, 'rgba(214, 224, 242, 0.5)', 1.1, 0, 1);
    } else {
      // --- LANCET WINDOW: false stars behind the glass, white roots pressing on the panes
      const gg = ctx.createLinearGradient(0, topY + 30, 0, botY);
      gg.addColorStop(0, 'rgba(196, 212, 240, 0.26)');
      gg.addColorStop(0.6, 'rgba(150, 170, 205, 0.14)');
      gg.addColorStop(1, 'rgba(90, 104, 136, 0.06)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.moveTo(cx - 36, botY);
      ctx.lineTo(cx - 36, topY + 64);
      ctx.quadraticCurveTo(cx, topY - 10, cx + 36, topY + 64);
      ctx.lineTo(cx + 36, botY);
      ctx.closePath();
      ctx.fill();
      // Stars: tiny Seeds of Life that twinkle without blinking (they never sleep)
      for (let k = 0; k < 4; k++) {
        const stx = cx - 14 + ((k * 37 + seed * 13) % 30);
        const sty = botY - 50 - k * 72 - ((seed * 7) % 18);
        const tw = 0.5 + Math.sin(t * 1.4 + k * 1.1 + seed) * 0.25;
        drawSeedOfLife(ctx, stx, sty, 4.5 + (k % 2), `rgba(240, 244, 252, ${tw})`, 0.9, t * 0.1 * (k % 2 ? 1 : -1), 1);
      }
      // Roots pressing against the outside of the glass
      ctx.strokeStyle = 'rgba(236, 236, 232, 0.3)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + 36, botY - 10);
      ctx.bezierCurveTo(cx + 10, botY - 120, cx + 30, topY + 150, cx - 6, topY + 70);
      ctx.moveTo(cx + 2, botY - 170);
      ctx.quadraticCurveTo(cx - 22, botY - 130, cx - 30, botY - 70);
      ctx.stroke();
      // Silver frame & mullions
      ctx.strokeStyle = 'rgba(196, 206, 228, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 36, botY);
      ctx.lineTo(cx - 36, topY + 64);
      ctx.quadraticCurveTo(cx, topY - 10, cx + 36, topY + 64);
      ctx.lineTo(cx + 36, botY);
      ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(210, 220, 240, 0.35)';
      ctx.beginPath();
      ctx.moveTo(cx - 12, botY);
      ctx.lineTo(cx - 12, topY + 76);
      ctx.moveTo(cx + 12, botY);
      ctx.lineTo(cx + 12, topY + 76);
      ctx.moveTo(cx - 34, topY + 150);
      ctx.lineTo(cx + 34, topY + 150);
      ctx.moveTo(cx - 34, topY + 240);
      ctx.lineTo(cx + 34, topY + 240);
      ctx.moveTo(cx - 34, botY - 60);
      ctx.lineTo(cx + 34, botY - 60);
      ctx.stroke();
      // Pale light pooling on the sill
      ctx.fillStyle = 'rgba(190, 206, 236, 0.08)';
      ctx.fillRect(cx - half, botY - 4, half * 2, 6);
    }
  }
  ctx.restore();

  // 4. Mid plane: massive buttress ribs with pointed arches, banners and hyphae curtains
  const ribSpacing = 380;
  const startMid = Math.floor(-pxMid / ribSpacing) * ribSpacing - ribSpacing;
  const springY = floorY - 450;
  const apexY = springY - 120;
  ctx.save();
  for (let wx = startMid; wx < -pxMid + width + ribSpacing; wx += ribSpacing) {
    const sx = wx + pxMid;
    const seed = Math.abs(Math.round(wx / ribSpacing));
    // Vault rib: vertical band curving into a pointed arch toward the next rib
    ctx.fillStyle = 'rgba(8, 10, 16, 0.86)';
    ctx.beginPath();
    ctx.moveTo(sx - 20, floorY);
    ctx.lineTo(sx - 20, springY);
    ctx.quadraticCurveTo(sx + ribSpacing * 0.5, apexY - 60, sx + ribSpacing + 20, springY);
    ctx.lineTo(sx + ribSpacing + 20, springY + 26);
    ctx.quadraticCurveTo(sx + ribSpacing * 0.5, apexY + 40, sx + 20, springY + 14);
    ctx.lineTo(sx + 20, floorY);
    ctx.closePath();
    ctx.fill();
    // Silvered edges of the rib
    ctx.strokeStyle = 'rgba(206, 216, 236, 0.3)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sx - 20, floorY);
    ctx.lineTo(sx - 20, springY);
    ctx.quadraticCurveTo(sx + ribSpacing * 0.5, apexY - 60, sx + ribSpacing + 20, springY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(150, 160, 184, 0.22)';
    ctx.beginPath();
    ctx.moveTo(sx + 20, floorY);
    ctx.lineTo(sx + 20, springY + 14);
    ctx.quadraticCurveTo(sx + ribSpacing * 0.5, apexY + 40, sx + ribSpacing - 20, springY + 26);
    ctx.stroke();

    // Capital medallion at the spring of the arch
    drawSeedOfLife(ctx, sx, springY + 30, 13, 'rgba(226, 232, 246, 0.55)', 1.2, 0, 1);

    // Hanging Seed banner between ribs (alternate bays) — dark silver cloth, pale emblem
    if (seed % 2 === 1) {
      const bx = sx + ribSpacing * 0.5;
      const sway = Math.sin(t * 0.9 + seed) * 6;
      const bTop = springY + 60;
      const bBot = springY + 270;
      const bg = ctx.createLinearGradient(0, bTop, 0, bBot);
      bg.addColorStop(0, 'rgba(112, 122, 150, 0.7)');
      bg.addColorStop(0.5, 'rgba(44, 50, 70, 0.72)');
      bg.addColorStop(1, 'rgba(16, 19, 30, 0.6)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(bx - 20, bTop);
      ctx.lineTo(bx + 20, bTop);
      ctx.lineTo(bx + 18 + sway * 0.6, bBot - 36);
      ctx.lineTo(bx + sway, bBot);
      ctx.lineTo(bx - 18 + sway * 0.6, bBot - 36);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(220, 228, 244, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
      // Banner pole
      ctx.strokeStyle = 'rgba(205, 214, 232, 0.6)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(bx - 28, bTop);
      ctx.lineTo(bx + 28, bTop);
      ctx.stroke();
      drawSeedOfLife(ctx, bx + sway * 0.4, bTop + 70, 10, 'rgba(246, 249, 255, 0.7)', 1.1, 0, 1);
    }

    // White hyphae curtains hanging from every arch — the bloom is already inside
    ctx.lineCap = 'round';
    for (let k = 1; k <= 4; k++) {
      const hx = sx + 40 + ((ribSpacing - 80) / 5) * k;
      const sag = 60 + ((k * 23 + seed * 17) % 9) * 12;
      const sw = Math.sin(t * 0.7 + k * 1.1 + seed) * 4;
      ctx.strokeStyle = `rgba(236, 234, 228, ${0.14 + (k % 2) * 0.06})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(hx, springY - 20);
      ctx.quadraticCurveTo(hx + sw * 0.5, springY - 20 + sag * 0.6, hx + sw + (k % 2 === 0 ? 14 : -14), springY - 20 + sag);
      ctx.stroke();
      ctx.fillStyle = 'rgba(244, 242, 236, 0.35)';
      ctx.beginPath();
      ctx.arc(hx + sw + (k % 2 === 0 ? 14 : -14), springY - 20 + sag, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 5. Slow drifting pale spores (the false stars shed white dust indoors)
  ctx.save();
  for (let i = 0; i < 18; i++) {
    const sx = (((i * 113 - state.cameraX * 0.36 + Math.sin(t * 0.55 + i * 1.4) * 24) % width) + width) % width;
    const sy = (((height - ((t * (8 + (i % 5) * 2.4) + i * 67) % (height * 0.96))) % height) + height) % height;
    const a = 0.1 + Math.sin(t * 1.7 + i * 1.3) * 0.08;
    ctx.fillStyle = `rgba(246, 244, 238, ${Math.max(0.04, a)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.2 + (i % 3) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 6. Apex: the 2.5D dome with its blazing Seed oculus and tentacles breaching the vault
  if (isApex) {
    const ox = 820 + pxDome;
    const oy = 40;
    // Vault ribs converging on the oculus
    ctx.save();
    ctx.lineCap = 'round';
    for (let k = 0; k < 9; k++) {
      const u = k / 8;
      const ex = ox - 620 + u * 1240;
      ctx.strokeStyle = 'rgba(214, 224, 244, 0.26)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.quadraticCurveTo(ox + (ex - ox) * 0.35, oy + 30, ex, floorY - 160);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(10, 12, 20, 0.5)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.quadraticCurveTo(ox + (ex - ox) * 0.35, oy + 36, ex, floorY - 160);
      ctx.stroke();
    }
    // Concentric dome rings
    for (let r = 1; r <= 3; r++) {
      ctx.strokeStyle = `rgba(180, 192, 216, ${0.2 - r * 0.04})`;
      ctx.lineWidth = 2.5 - r * 0.5;
      ctx.beginPath();
      ctx.ellipse(ox, oy, 170 * r, 60 * r, 0, 0, Math.PI);
      ctx.stroke();
    }
    ctx.restore();

    // Tentacles pouring through the oculus, descending toward the altar
    ctx.save();
    ctx.translate(ox, oy + 10);
    for (let k = 0; k < 5; k++) {
      ctx.save();
      ctx.translate((k - 2) * 26, 0);
      ctx.rotate((k - 2) * 0.2 + Math.sin(t * 0.3 + k) * 0.03);
      drawTendril(ctx, floorY * (0.42 + (k % 2) * 0.1), 40 - Math.abs(k - 2) * 5, t, k * 1.3, 0.42);
      ctx.restore();
    }
    ctx.restore();

    // The blazing Seed-of-Life oculus — the Distant Star's "eye"
    const oGlow = ctx.createRadialGradient(ox, oy, 6, ox, oy, 150);
    oGlow.addColorStop(0, `rgba(246, 249, 255, ${0.5 + Math.sin(t * 0.9) * 0.08})`);
    oGlow.addColorStop(0.4, 'rgba(214, 226, 248, 0.16)');
    oGlow.addColorStop(1, 'rgba(214, 226, 248, 0)');
    ctx.fillStyle = oGlow;
    ctx.beginPath();
    ctx.arc(ox, oy, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(240, 246, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(ox, oy, 34, 0, Math.PI * 2);
    ctx.fill();
    drawSeedOfLife(ctx, ox, oy, 46, 'rgba(250, 252, 255, 0.9)', 2, t * 0.05, 1);
    drawSeedOfLife(ctx, ox, oy, 46, 'rgba(168, 199, 216, 0.7)', 1.2, -t * 0.03 + Math.PI / 6, 0.8);
    drawSeedOfLife(ctx, ox, oy, 70, 'rgba(226, 234, 246, 0.4)', 1.4, 0, 1);
  }

  // 7. Arena: the great cracked bell that once answered, hanging behind the rose window
  if (isArena) {
    const bx = 880 + pxDome;
    const by = floorY - 360;
    const phase2 = state.boss?.phase === 2 && !state.boss.defeated;
    ctx.save();
    ctx.strokeStyle = 'rgba(150, 160, 184, 0.5)';
    ctx.lineWidth = 6;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.moveTo(bx, -10);
    ctx.lineTo(bx, by - 150);
    ctx.stroke();
    ctx.setLineDash([]);
    const bg = ctx.createLinearGradient(bx - 150, 0, bx + 150, 0);
    bg.addColorStop(0, 'rgba(28, 32, 46, 0.92)');
    bg.addColorStop(0.35, 'rgba(140, 152, 178, 0.8)');
    bg.addColorStop(0.62, 'rgba(72, 80, 104, 0.85)');
    bg.addColorStop(1, 'rgba(16, 18, 28, 0.94)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(bx - 44, by - 150);
    ctx.quadraticCurveTo(bx, by - 172, bx + 44, by - 150);
    ctx.quadraticCurveTo(bx + 70, by - 60, bx + 150, by + 20);
    ctx.quadraticCurveTo(bx, by + 60, bx - 150, by + 20);
    ctx.quadraticCurveTo(bx - 70, by - 60, bx - 44, by - 150);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 238, 250, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Crack glowing with the child's echo
    ctx.strokeStyle = phase2 ? 'rgba(246, 244, 238, 0.9)' : 'rgba(226, 234, 246, 0.6)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(bx - 20, by - 150);
    ctx.lineTo(bx + 6, by - 110);
    ctx.lineTo(bx - 10, by - 70);
    ctx.lineTo(bx + 14, by - 20);
    ctx.stroke();
    drawSeedOfLife(ctx, bx, by - 50, 26, 'rgba(240, 246, 255, 0.6)', 1.6, 0, 1);
    // Clapper
    ctx.fillStyle = 'rgba(200, 208, 224, 0.8)';
    ctx.beginPath();
    ctx.arc(bx, by + 36, 14, 0, Math.PI * 2);
    ctx.fill();
    if (phase2) {
      ctx.save();
      ctx.translate(bx, by - 70);
      drawCordycepsStalks(ctx, 0, 40, 5, 70, t, 4, 0.9, 30);
      ctx.restore();
    }
    ctx.restore();
  }

  // 8. Bottom shade so the floor plane reads as the nearest wall
  const shade = ctx.createLinearGradient(0, floorY - 60, 0, height);
  shade.addColorStop(0, 'rgba(4, 5, 9, 0)');
  shade.addColorStop(1, 'rgba(4, 5, 9, 0.55)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, floorY - 60, width, height - floorY + 60);
}

/**
 * Renders bespoke religious silver & Seed of Life props for the tower dungeon.
 */
export function drawTowerProp(
  ctx: CanvasRenderingContext2D,
  prop: PropDeco,
  time: number,
  drawGlow: DrawGlowFn
): boolean {
  switch (prop.kind) {
    case 'seedRoseWindow': {
      const r = 92;
      drawGlow(ctx, 'silver', 0, 0, r * 1.9, 0.32 + Math.sin(time * 0.9) * 0.05);
      // Recessed gothic silver stone surround
      const rg = ctx.createRadialGradient(0, -10, 8, 0, 0, r);
      rg.addColorStop(0, 'rgba(232, 238, 250, 0.32)');
      rg.addColorStop(0.45, 'rgba(130, 148, 178, 0.16)');
      rg.addColorStop(1, 'rgba(16, 19, 28, 0.9)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Double filigreed silver bezel rings
      ctx.strokeStyle = '#d3dae8';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(168, 184, 212, 0.65)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r - 9, 0, Math.PI * 2);
      ctx.stroke();

      // Twelve radial liturgical lead spokes
      ctx.strokeStyle = 'rgba(218, 224, 236, 0.35)';
      ctx.lineWidth = 1.25;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r * 0.62), Math.sin(a) * (r * 0.62));
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
      }

      // Central Seed of Life sacred geometry motif
      drawSeedOfLife(ctx, 0, 0, r * 0.31, '#e8eef8', 1.65, time * 0.06, 0.92);
      drawSeedOfLife(ctx, 0, 0, r * 0.31, '#b8cae8', 0.95, -time * 0.03 + Math.PI / 6, 0.45);
      return true;
    }

    case 'silverPillar': {
      // Fluted cracked silver marble column with Seed of Life capital
      const pg = ctx.createLinearGradient(-22, 0, 22, 0);
      pg.addColorStop(0, '#444b5e');
      pg.addColorStop(0.32, '#cfd6e4');
      pg.addColorStop(0.58, '#8d96ad');
      pg.addColorStop(1, '#262b38');
      ctx.fillStyle = pg;
      ctx.fillRect(-20, -320, 40, 320);

      // Ornate pedestal base & capital
      ctx.fillStyle = '#aeb6c8';
      ctx.fillRect(-30, -24, 60, 24);
      ctx.fillRect(-32, -338, 64, 18);
      ctx.strokeStyle = '#e7edf7';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-28, -22, 56, 20);
      ctx.strokeRect(-30, -336, 60, 14);

      // Cracks & Seed of Life medallion on shaft
      ctx.strokeStyle = 'rgba(20, 22, 32, 0.7)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-10, -240);
      ctx.lineTo(-2, -214);
      ctx.lineTo(8, -196);
      ctx.moveTo(-2, -214);
      ctx.lineTo(-14, -192);
      ctx.stroke();

      drawSeedOfLife(ctx, 0, -140, 11, '#eef3fb', 1.15, 0, 0.78);
      drawSeedOfLife(ctx, 0, -278, 9, '#d6dfee', 1.0, 0, 0.6);
      return true;
    }

    case 'silverBellArch': {
      // Tall pointed silver cathedral arch framing a carved crest bell
      ctx.strokeStyle = '#bfc8dc';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(-78, 0);
      ctx.lineTo(-78, -205);
      ctx.quadraticCurveTo(-78, -320, 0, -372);
      ctx.quadraticCurveTo(78, -320, 78, -205);
      ctx.lineTo(78, 0);
      ctx.stroke();

      ctx.strokeStyle = '#edf2fa';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-72, 0);
      ctx.lineTo(-72, -202);
      ctx.quadraticCurveTo(-72, -310, 0, -360);
      ctx.quadraticCurveTo(72, -310, 72, -202);
      ctx.lineTo(72, 0);
      ctx.stroke();

      // Small decorative keystone bell with Seed of Life ring
      drawSeedOfLife(ctx, 0, -305, 12, 'rgba(232, 238, 250, 0.75)', 1.1, time * 0.05);
      ctx.fillStyle = '#9aa6be';
      ctx.beginPath();
      ctx.moveTo(-12, -284);
      ctx.quadraticCurveTo(-11, -300, 0, -304);
      ctx.quadraticCurveTo(11, -300, 12, -284);
      ctx.lineTo(17, -268);
      ctx.lineTo(-17, -268);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#eef2fa';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      return true;
    }

    case 'silverCenser': {
      const sway = Math.sin(time * 0.9 + prop.x * 0.02) * 8;
      ctx.strokeStyle = 'rgba(205, 214, 232, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -140);
      ctx.quadraticCurveTo(sway * 0.4, -70, sway, -12);
      ctx.stroke();

      ctx.translate(sway, 0);
      drawGlow(ctx, 'silver', 0, 8, 42, 0.34 + Math.sin(time * 3 + prop.x) * 0.08);
      // Ornate silver censer lantern body
      ctx.fillStyle = '#bcc6db';
      ctx.strokeStyle = '#eff4fb';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(12, -2);
      ctx.lineTo(9, 14);
      ctx.lineTo(0, 24);
      ctx.lineTo(-9, 14);
      ctx.lineTo(-12, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing pale star core
      ctx.fillStyle = '#f8fbff';
      ctx.beginPath();
      ctx.arc(0, 4, 4.2, 0, Math.PI * 2);
      ctx.fill();
      return true;
    }

    case 'kneelingReliquary': {
      // Shrouded kneeling silver-stone pilgrim statue with candle & miniature bell
      ctx.fillStyle = '#1f2330';
      ctx.strokeStyle = '#b9c4da';
      ctx.lineWidth = 1.6;
      // Plinth
      ctx.fillRect(-30, -18, 60, 18);
      ctx.strokeRect(-30, -18, 60, 18);
      // Bowed cloak figure
      ctx.beginPath();
      ctx.moveTo(-22, -18);
      ctx.quadraticCurveTo(-24, -68, -2, -96);
      ctx.quadraticCurveTo(18, -86, 20, -48);
      ctx.lineTo(24, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Hooded head bowed in prayer
      ctx.beginPath();
      ctx.arc(2, -98, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tiny glowing halo seed behind bowed statue
      drawSeedOfLife(ctx, -2, -98, 9.5, 'rgba(224, 234, 250, 0.55)', 0.9, 0);
      // Small lit vigil flame in front hands
      drawGlow(ctx, 'amber', 22, -52, 26, 0.55 + Math.sin(time * 7 + prop.x) * 0.12);
      ctx.fillStyle = '#ffd59e';
      ctx.beginPath();
      ctx.ellipse(22, -54, 2.8, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      return true;
    }

    case 'seedBanner': {
      const sway = Math.sin(time * 1.4 + prop.x * 0.015) * 9;
      ctx.strokeStyle = '#ced6e6';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -190);
      ctx.moveTo(-28, -172);
      ctx.lineTo(28, -172);
      ctx.stroke();

      const bg = ctx.createLinearGradient(0, -172, 0, -45);
      bg.addColorStop(0, '#cfd6e5');
      bg.addColorStop(0.55, '#5b657d');
      bg.addColorStop(1, '#1e2230');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(-22, -170);
      ctx.lineTo(22, -170);
      ctx.lineTo(24 + sway * 0.65, -72);
      ctx.lineTo(0 + sway, -38);
      ctx.lineTo(-22 + sway * 0.55, -72);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#eef3fc';
      ctx.lineWidth = 1.25;
      ctx.stroke();
      drawSeedOfLife(ctx, sway * 0.3, -120, 9.5, '#f6f9ff', 1.15, 0, 0.9);
      return true;
    }

    case 'distantFungalRoots': {
      // Towering white fungal roots looming in the misty horizon beyond the dome
      ctx.save();
      drawGlow(ctx, 'silver', 0, -90, 260, 0.35 + Math.sin(time * 0.6) * 0.08);
      ctx.lineCap = 'round';
      const rootCount = 9;
      for (let i = 0; i < rootCount; i++) {
        const spread = (i - (rootCount - 1) / 2) * 58;
        const sway = Math.sin(time * 0.55 + i * 1.1) * 14;
        ctx.strokeStyle = `rgba(232, 236, 246, ${0.22 + (i % 3) * 0.08})`;
        ctx.lineWidth = 12 - Math.abs(i - 4) * 1.4;
        ctx.beginPath();
        ctx.moveTo(spread * 1.1, 220);
        ctx.bezierCurveTo(
          spread * 0.8 + sway,
          60,
          spread * 1.35 - sway,
          -95,
          spread * 0.55 + sway * 0.6,
          -240
        );
        ctx.stroke();

        // Delicate pale spore tendrils branching out
        ctx.strokeStyle = 'rgba(246, 249, 255, 0.25)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(spread * 0.85 + sway * 0.5, -35);
        ctx.quadraticCurveTo(spread * 1.25, -90, spread * 1.4 + sway, -145);
        ctx.stroke();
      }
      ctx.restore();
      return true;
    }

    // ---------------------------------------------------------------- Act 1.5 props
    case 'seedInlay': {
      // Seed of Life inlaid flush into the silver floor (flattened perspective)
      ctx.save();
      ctx.translate(0, -2);
      ctx.scale(1, 0.34);
      drawSeedOfLife(ctx, 0, 0, 48, 'rgba(226, 232, 246, 0.55)', 2.4, 0, 1);
      ctx.strokeStyle = 'rgba(226, 232, 246, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 96, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(190, 202, 224, 0.07)';
      ctx.beginPath();
      ctx.ellipse(0, -2, 98, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      return true;
    }

    case 'wallHyphae': {
      // Ivory hyphae creeping across the masonry, feeding on the silver
      ctx.save();
      ctx.lineCap = 'round';
      for (let k = 0; k < 7; k++) {
        const spread = (k - 3) * 16;
        const len = 120 + ((k * 53) % 90);
        const sw = Math.sin(time * 0.6 + k * 1.9) * 4;
        ctx.strokeStyle = `rgba(236, 232, 224, ${0.16 + (k % 2) * 0.1})`;
        ctx.lineWidth = 1.5 + (k % 3) * 0.5;
        ctx.beginPath();
        ctx.moveTo(spread * 0.4, 0);
        ctx.bezierCurveTo(spread + sw, -len * 0.3, spread * 1.6 - sw, -len * 0.7, spread * 1.2 + sw, -len);
        ctx.stroke();
        // Branch
        if (k % 2 === 0) {
          ctx.beginPath();
          ctx.moveTo(spread * 1.1, -len * 0.55);
          ctx.quadraticCurveTo(spread * 1.7, -len * 0.62, spread * 2.1 + sw, -len * 0.82);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(246, 243, 236, 0.5)';
        ctx.beginPath();
        ctx.arc(spread * 1.2 + sw, -len, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      drawGlow(ctx, 'ivory', 0, -90, 70, 0.12);
      ctx.restore();
      return true;
    }

    case 'hangingChain': {
      // Long link chain descending from the vault, ending in an empty bell-yoke
      const len = 250;
      const sway = Math.sin(time * 0.8 + prop.x * 0.03) * 6;
      ctx.save();
      ctx.strokeStyle = '#7d879e';
      ctx.lineWidth = 3;
      const links = 10;
      for (let i = 0; i < links; i++) {
        const u = i / links;
        const lx = sway * u * u;
        const ly = -len + u * len;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 5, 12, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#dce4f2';
      ctx.lineWidth = 1;
      for (let i = 0; i < links; i++) {
        const u = i / links;
        ctx.beginPath();
        ctx.ellipse(sway * u * u, -len + u * len, 5, 12, 0, Math.PI * 0.9, Math.PI * 1.9);
        ctx.stroke();
      }
      // Empty yoke where a bell used to hang
      ctx.fillStyle = '#9aa6be';
      ctx.strokeStyle = '#eef2fa';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sway - 16, 0);
      ctx.lineTo(sway + 16, 0);
      ctx.lineTo(sway + 10, 14);
      ctx.lineTo(sway - 10, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return true;
    }

    case 'bellRack': {
      // Wooden-and-silver rack of five hand bells in descending size
      ctx.fillStyle = '#2a2f40';
      ctx.fillRect(-46, -90, 92, 8);
      ctx.fillRect(-46, -90, 6, 90);
      ctx.fillRect(40, -90, 6, 90);
      for (let i = 0; i < 5; i++) {
        const bx = -34 + i * 17;
        const r = 10 - i * 1.3;
        const sway = Math.sin(time * 1.6 + i) * 1.5;
        ctx.strokeStyle = 'rgba(205, 214, 232, 0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(bx, -82);
        ctx.lineTo(bx + sway, -82 + 18 - r);
        ctx.stroke();
        ctx.fillStyle = i % 2 ? '#dfe6f5' : '#b9c4da';
        ctx.beginPath();
        ctx.moveTo(bx - r * 0.4 + sway, -82 + 14 - r);
        ctx.quadraticCurveTo(bx + sway, -82 + 8 - r, bx + r * 0.4 + sway, -82 + 14 - r);
        ctx.lineTo(bx + r + sway, -82 + 18);
        ctx.quadraticCurveTo(bx + sway, -82 + 22, bx - r + sway, -82 + 18);
        ctx.closePath();
        ctx.fill();
      }
      return true;
    }

    case 'infectedHusk': {
      // A chorister the white bloom took mid-note: still standing, head bowed, stalks out of the nape
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 22, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGlow(ctx, 'ivory', 4, -84, 44, 0.28 + Math.sin(time * 1.1 + prop.x * 0.01) * 0.06);
      // Robe
      const rg = ctx.createLinearGradient(-18, -60, 18, 0);
      rg.addColorStop(0, '#5b6478');
      rg.addColorStop(0.5, '#2a3040');
      rg.addColorStop(1, '#141824');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(-13, -62);
      ctx.lineTo(13, -62);
      ctx.lineTo(20, 0);
      ctx.lineTo(-21, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(190, 200, 220, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Folded hands holding a silent hymnal
      ctx.fillStyle = '#8d96ad';
      ctx.fillRect(-10, -50, 16, 10);
      // Head bowed, hood collapsed
      ctx.fillStyle = '#d6dde9';
      ctx.beginPath();
      ctx.moveTo(-12, -62);
      ctx.quadraticCurveTo(-14, -86, 4, -88);
      ctx.quadraticCurveTo(16, -84, 13, -62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Stalks from the nape
      drawCordycepsStalks(ctx, -4, -84, 4, 34 + (prop.x % 7), time, 2, 1, 7);
      // Shoulders of the robe — mycelium veins
      ctx.strokeStyle = 'rgba(238, 234, 226, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-10, -60);
      ctx.lineTo(-4, -48);
      ctx.lineTo(2, -54);
      ctx.moveTo(8, -58);
      ctx.lineTo(10, -44);
      ctx.stroke();
      ctx.restore();
      return true;
    }

    case 'greatChain': {
      // Colossal chain of the great bell, snapped, with the broken crown still hanging
      const len = 300;
      const sway = Math.sin(time * 0.5 + prop.x * 0.01) * 10;
      ctx.save();
      ctx.strokeStyle = '#59627a';
      ctx.lineWidth = 9;
      const links = 7;
      for (let i = 0; i < links; i++) {
        const u = i / links;
        ctx.beginPath();
        ctx.ellipse(sway * u * u, u * len, 11, 24, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#e2e9f6';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < links; i++) {
        const u = i / links;
        ctx.beginPath();
        ctx.ellipse(sway * u * u, u * len, 11, 24, 0, Math.PI * 0.95, Math.PI * 1.9);
        ctx.stroke();
      }
      // Broken crown of the great bell
      const bx = sway;
      const bg = ctx.createLinearGradient(bx - 60, 0, bx + 60, 0);
      bg.addColorStop(0, '#2d3448');
      bg.addColorStop(0.4, '#a6b2c9');
      bg.addColorStop(0.7, '#5e6a84');
      bg.addColorStop(1, '#1a1f2c');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(bx - 20, len - 6);
      ctx.lineTo(bx + 20, len - 6);
      ctx.lineTo(bx + 58, len + 44);
      ctx.lineTo(bx + 24, len + 36);
      ctx.lineTo(bx - 8, len + 52);
      ctx.lineTo(bx - 30, len + 30);
      ctx.lineTo(bx - 58, len + 46);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#eef3fb';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      drawSeedOfLife(ctx, bx, len + 22, 12, 'rgba(236, 242, 252, 0.7)', 1.1, 0, 1);
      ctx.restore();
      return true;
    }

    case 'domeTendril': {
      // A white tentacle that has breached the dome wall and hangs into the room, alive
      ctx.save();
      drawGlow(ctx, 'ivory', 0, 140, 150, 0.14);
      ctx.rotate(Math.sin(time * 0.25 + prop.x * 0.01) * 0.05);
      drawTendril(ctx, 300, 34, time, prop.x * 0.013, 0.92);
      ctx.restore();
      return true;
    }

    default:
      return false;
  }
}

/**
 * Renders interactive resonant Sacred Bells embossed with the Seed of Life.
 * Slashing a bell tolls a silver harmonic wave that freezes nearby enemies!
 */
export function drawSacredBells(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  drawGlow: DrawGlowFn
): void {
  const bells = state.room.bells;
  if (!bells || bells.length === 0) return;

  for (const bell of bells) {
    const rt: BellRuntimeState = state.bellStates?.[bell.id] ?? {
      cooldownTimer: 0,
      ringTimer: 0,
      ringMaxTime: 1.1,
      swingAngle: 0,
      swingVel: 0,
    };
    const ready = rt.cooldownTimer <= 0;

    // Expanding Seed of Life shockwave ring when struck!
    if (rt.ringTimer > 0) {
      const progress = 1 - rt.ringTimer / rt.ringMaxTime;
      const alpha = (1 - progress) * 0.82;
      const waveR = bell.radius + progress * Math.min(bell.stunRadius, 360);
      ctx.save();
      ctx.translate(bell.x, bell.y);
      ctx.strokeStyle = `rgba(220, 234, 255, ${alpha})`;
      ctx.lineWidth = 4.5 * (1 - progress * 0.7);
      ctx.beginPath();
      ctx.arc(0, 0, waveR, 0, Math.PI * 2);
      ctx.stroke();
      drawSeedOfLife(ctx, 0, 0, waveR * 0.36, '#eef4ff', 1.6, progress * 0.65, alpha * 0.75);
      ctx.restore();
    }

    // Chain suspension from ceiling
    if (bell.hanging) {
      ctx.strokeStyle = ready ? '#c9d4e8' : '#586075';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.moveTo(bell.x, bell.chainTopY ?? 40);
      ctx.lineTo(bell.x + Math.sin(rt.swingAngle) * 18, bell.y - bell.radius + 6);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.save();
    ctx.translate(bell.x, bell.y);
    ctx.rotate(rt.swingAngle);

    if (ready) {
      const pulse = 0.36 + Math.sin(state.time * 3.4 + bell.x * 0.01) * 0.12;
      drawGlow(ctx, 'silver', 0, 2, bell.radius * 2.1, pulse);
    }

    // Ornate flared silver cathedral bell body
    const bg = ctx.createLinearGradient(-bell.radius, 0, bell.radius, 0);
    bg.addColorStop(0, ready ? '#5a6680' : '#2a2e3a');
    bg.addColorStop(0.32, ready ? '#edf2fa' : '#656c7e');
    bg.addColorStop(0.62, ready ? '#9aa8c4' : '#3d4354');
    bg.addColorStop(1, ready ? '#3b4358' : '#1b1e27');
    ctx.fillStyle = bg;

    ctx.beginPath();
    ctx.moveTo(-bell.radius * 0.42, -bell.radius * 0.78);
    ctx.quadraticCurveTo(0, -bell.radius * 1.05, bell.radius * 0.42, -bell.radius * 0.78);
    ctx.quadraticCurveTo(bell.radius * 0.62, 0, bell.radius * 0.94, bell.radius * 0.56);
    ctx.quadraticCurveTo(0, bell.radius * 0.84, -bell.radius * 0.94, bell.radius * 0.56);
    ctx.quadraticCurveTo(-bell.radius * 0.62, 0, -bell.radius * 0.42, -bell.radius * 0.78);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = ready ? '#f6f9ff' : '#586075';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Bell rim clapper sphere hanging below
    ctx.fillStyle = ready ? '#ffe3b2' : '#4d5261';
    ctx.beginPath();
    ctx.arc(0, bell.radius * 0.76, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ready ? '#ffffff' : '#333845';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Glowing Seed of Life emblem embossed right across the bell waist!
    drawSeedOfLife(
      ctx,
      0,
      -bell.radius * 0.06,
      bell.radius * 0.25,
      ready ? '#ffffff' : '#70788c',
      ready ? 1.4 : 1.0,
      0,
      ready ? 0.95 : 0.45
    );

    ctx.restore();

    // Subtle diegetic cooldown arc ring around recharging bells
    if (!ready) {
      const pct = 1 - Math.max(0, Math.min(1, rt.cooldownTimer / bell.cooldown));
      ctx.strokeStyle = 'rgba(176, 198, 232, 0.5)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(bell.x, bell.y, bell.radius + 10, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      ctx.stroke();
    }
  }
}

/**
 * Draws the Act 1.5 tower enemies — both already infected by the white bloom:
 * - 'acolyte' (Silver-masked pilgrim carrying a bell-halberd, stalks out of the hood)
 * - 'chimeWisp' (Hovering porcelain Seed-of-Life bell construct wrapped in hyphae)
 */
export function drawTowerEnemy(
  ctx: CanvasRenderingContext2D,
  e: EnemyState,
  time: number,
  drawGlow: DrawGlowFn
): boolean {
  const flash = e.hitFlashTimer > 0;
  const telegraph = e.state === 'telegraph';
  const attacking = e.state === 'attack';
  const stunned = (e.stunTimer ?? 0) > 0;

  if (e.kind === 'acolyte') {
    ctx.save();
    ctx.scale(e.facing, 1);
    // Ground contact shadow
    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    ctx.beginPath();
    ctx.ellipse(0, e.h * 0.5, 22, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Swinging liturgical silver-slate robe
    const bob = stunned ? 0 : Math.sin(e.animTime * 9) * 2.5;
    const rg = ctx.createLinearGradient(-16, -e.h * 0.4, 16, e.h * 0.5);
    rg.addColorStop(0, flash ? '#ffffff' : stunned ? '#a8bdd8' : '#d5dce8');
    rg.addColorStop(0.45, flash ? '#ffffff' : '#3a4256');
    rg.addColorStop(1, flash ? '#ffffff' : '#141722');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(-12, -e.h * 0.25 + bob);
    ctx.lineTo(12, -e.h * 0.25 + bob);
    ctx.lineTo(18, e.h * 0.48);
    ctx.lineTo(-19, e.h * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = flash ? '#fff' : telegraph ? '#ff8b78' : '#cad4e8';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Pale mycelium veins crawling over the robe's shoulder
    ctx.strokeStyle = 'rgba(240, 236, 228, 0.5)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-8, -e.h * 0.24 + bob);
    ctx.lineTo(-3, -e.h * 0.1 + bob);
    ctx.lineTo(2, -e.h * 0.14 + bob);
    ctx.moveTo(6, -e.h * 0.22 + bob);
    ctx.lineTo(9, -e.h * 0.06 + bob);
    ctx.stroke();

    // Ornate cracked silver bell-hood mask
    ctx.fillStyle = flash ? '#fff' : '#dce3f0';
    ctx.beginPath();
    ctx.moveTo(-11, -e.h * 0.25 + bob);
    ctx.lineTo(-8, -e.h * 0.48 + bob);
    ctx.lineTo(0, -e.h * 0.62 + bob);
    ctx.lineTo(10, -e.h * 0.46 + bob);
    ctx.lineTo(11, -e.h * 0.25 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crack in the bell-hood — the stalks come out of here
    ctx.strokeStyle = 'rgba(20, 22, 32, 0.8)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(2, -e.h * 0.6 + bob);
    ctx.lineTo(5, -e.h * 0.5 + bob);
    ctx.lineTo(3, -e.h * 0.42 + bob);
    ctx.stroke();

    // Glowing eye slit
    drawGlow(ctx, stunned ? 'silver' : telegraph ? 'amber' : 'silver', 5, -e.h * 0.37 + bob, 14, 0.72);
    ctx.fillStyle = stunned ? '#cde4ff' : telegraph ? '#ffd28a' : '#f4f8ff';
    ctx.fillRect(2, -e.h * 0.4 + bob, 7, 3.2);

    // The infection: ivory stalks sprouting from the hood crown
    drawGlow(ctx, 'ivory', 0, -e.h * 0.78 + bob, 22, 0.3);
    drawCordycepsStalks(ctx, 1, -e.h * 0.6 + bob, 3, 22, time, e.originX % 5, 1, 5);

    // Long silver bell-halberd raised on telegraph, swept forward on attack
    ctx.save();
    ctx.translate(6, -6 + bob);
    const wAngle = stunned ? 0.55 : telegraph ? -1.35 : attacking ? 0.85 : -0.45 + Math.sin(e.animTime * 4) * 0.1;
    ctx.rotate(wAngle);
    ctx.strokeStyle = '#d4dceb';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-10, 22);
    ctx.lineTo(26, -34);
    ctx.stroke();
    // Bell-head mace at tip
    ctx.fillStyle = flash ? '#fff' : '#e6edf7';
    ctx.beginPath();
    ctx.arc(27, -36, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    if (stunned) {
      drawSeedOfLife(ctx, 0, -e.h * 0.66, 11, '#e8f2ff', 1.25, time * 2.4, 0.9);
    }
    return true;
  }

  if (e.kind === 'chimeWisp') {
    const hover = stunned ? 0 : Math.sin(time * 3.1 + e.originX * 0.04) * 5;
    ctx.save();
    ctx.translate(0, hover);
    drawGlow(ctx, stunned ? 'silver' : telegraph ? 'amber' : 'silver', 0, 0, stunned ? 42 : 34, 0.46);
    drawGlow(ctx, 'ivory', 0, -6, 26, 0.3 + Math.sin(time * 2.2 + e.originX) * 0.08);

    // Rotating outer Seed of Life ring halo
    drawSeedOfLife(ctx, 0, 0, 12, flash ? '#fff' : stunned ? '#a8d2ff' : '#dce6f8', 1.15, stunned ? 0 : time * 0.9, 0.85);

    // White hyphae filaments radiating from the porcelain bell (infection)
    ctx.strokeStyle = `rgba(240, 236, 228, ${0.5 + Math.sin(time * 3 + e.originX) * 0.15})`;
    ctx.lineWidth = 1;
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 + time * 0.35;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
      ctx.quadraticCurveTo(Math.cos(a) * 20, Math.sin(a) * 20 + 3, Math.cos(a + 0.5) * 26, Math.sin(a + 0.5) * 26);
      ctx.stroke();
    }

    // Central floating porcelain-silver bell core
    const bg = ctx.createRadialGradient(-3, -5, 2, 0, 0, 16);
    bg.addColorStop(0, flash ? '#ffffff' : '#f4f8ff');
    bg.addColorStop(0.6, flash ? '#ffffff' : '#96a6c4');
    bg.addColorStop(1, flash ? '#ffffff' : '#2a3142');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-8, -12);
    ctx.quadraticCurveTo(0, -20, 8, -12);
    ctx.lineTo(14, 9);
    ctx.quadraticCurveTo(0, 16, -14, 9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = telegraph ? '#ffd28a' : '#f2f6ff';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Glowing clapper pupil
    ctx.fillStyle = telegraph ? '#ffe29c' : '#e6f0ff';
    ctx.beginPath();
    ctx.arc(0, 10, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Stalk crown on top of the bell
    drawCordycepsStalks(ctx, 0, -14, 3, 14, time, e.originX % 3, 0.95, 4);
    ctx.restore();

    if (stunned) {
      ctx.strokeStyle = 'rgba(208, 232, 255, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
    return true;
  }

  return false;
}

/**
 * Renders the Act 1.5 climax boss: "Campanario de la Estrella Lejana"
 * Towering silver knight with cracked armor, cathedral halo helm,
 * a colossal Bell-Hammer embossed with Seed of Life geometry — and the
 * white bloom bursting out of the cracks once Phase 2 begins.
 */
export function drawBellKnightBoss(
  ctx: CanvasRenderingContext2D,
  boss: BossState,
  time: number,
  drawGlow: DrawGlowFn
): void {
  const cx = boss.x + boss.w / 2;
  const cy = boss.y + boss.h / 2;
  const flash = boss.hitFlashTimer > 0;
  const p2 = boss.phase === 2;
  const stunned = (boss.stunTimer ?? 0) > 0;
  const windup = boss.moveStage === 'windup' && boss.move !== 'idle' && boss.move !== 'stalk';
  const move = boss.move;

  ctx.save();
  // Grounded arena shadow
  ctx.fillStyle = 'rgba(0,0,0,0.62)';
  const groundDist = Math.max(0, boss.floorY - (boss.y + boss.h));
  const shScale = Math.max(0.45, 1 - groundDist / 380);
  ctx.beginPath();
  ctx.ellipse(cx, boss.floorY + 2, 68 * shScale, 12 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(cx, cy);
  if (move === 'ko') {
    const t = Math.max(0, boss.koTimer / 2.2);
    ctx.globalAlpha = t;
    ctx.translate((Math.random() - 0.5) * 6, (1 - t) * 18);
  }
  ctx.scale(boss.facing, 1);

  const bob = stunned ? Math.sin(time * 22) * 1.5 : Math.sin(boss.animTime * (p2 ? 5.2 : 3.2)) * 3.5;

  // Dramatic starlight aura radiating behind cracked silver armor in Phase 2
  drawGlow(ctx, p2 ? 'amber' : 'silver', 0, -18 + bob, p2 ? 148 : 118, p2 ? 0.56 : 0.34);
  if (p2) drawGlow(ctx, 'ivory', 0, -40 + bob, 120, 0.28 + Math.sin(time * 2.4) * 0.08);

  // Tattered liturgical silver-ivory cape billowing behind knight
  const capeSway = Math.sin(time * 4.5 + boss.legPhase) * 12;
  ctx.fillStyle = flash ? '#fff' : '#262c3d';
  ctx.beginPath();
  ctx.moveTo(-22, -46 + bob);
  ctx.quadraticCurveTo(-68 - capeSway * 0.4, 8 + bob, -62 - capeSway, 70);
  ctx.lineTo(-24 - capeSway * 0.4, 58);
  ctx.lineTo(-8, 72);
  ctx.lineTo(14, 18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = p2 ? '#ffd28c' : '#9aa9c4';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Giant articulated silver greaves
  const stride = Math.sin(boss.legPhase) * 14 * (Math.abs(boss.vx) > 20 ? 1 : 0.15);
  for (const side of [-1, 1]) {
    const lx = side * 16 + side * stride;
    ctx.fillStyle = flash ? '#fff' : '#77839d';
    ctx.strokeStyle = '#e8eef8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(lx - 11, 22 + bob);
    ctx.lineTo(lx + 11, 22 + bob);
    ctx.lineTo(lx + 14, 76);
    ctx.lineTo(lx - 13, 76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Broad sculpted cracked silver cuirass torso
  const cg = ctx.createLinearGradient(-38, -50, 40, 28);
  cg.addColorStop(0, flash ? '#ffffff' : '#f2f6ff');
  cg.addColorStop(0.42, flash ? '#ffffff' : '#97a4bf');
  cg.addColorStop(0.85, flash ? '#ffffff' : '#3d4558');
  cg.addColorStop(1, flash ? '#ffffff' : '#1b202e');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(-34, -46 + bob);
  ctx.lineTo(34, -46 + bob);
  ctx.lineTo(26, 26 + bob);
  ctx.lineTo(0, 36 + bob);
  ctx.lineTo(-26, 26 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = flash ? '#fff' : p2 ? '#ffdfa8' : '#eef3fc';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Embossed Seed of Life breastplate seal
  drawSeedOfLife(ctx, 0, -12 + bob, 14, p2 ? '#ffe3b2' : '#eef4ff', 1.45, 0, 0.92);

  // Armor fissure cracks glowing pale-white / warm gold as damage mounts
  if (boss.crackLevel >= 1 || p2) {
    ctx.strokeStyle = p2 ? '#fff4d6' : '#d8e8ff';
    ctx.lineWidth = p2 ? 2.4 : 1.5;
    ctx.beginPath();
    ctx.moveTo(-22, -32 + bob);
    ctx.lineTo(-6, -10 + bob);
    ctx.lineTo(14, 14 + bob);
    ctx.moveTo(22, -30 + bob);
    ctx.lineTo(6, -16 + bob);
    ctx.lineTo(-16, 18 + bob);
    ctx.stroke();
  }

  // The bloom: ivory stalks pushing out of the fissures in Phase 2
  if (p2) {
    drawGlow(ctx, 'ivory', 0, -30 + bob, 60, 0.3 + Math.sin(time * 3) * 0.08);
    ctx.save();
    ctx.translate(0, 0);
    drawCordycepsStalks(ctx, -14, -30 + bob, 3, 30, time, 7, 1, 7);
    drawCordycepsStalks(ctx, 16, -18 + bob, 2, 24, time, 3, 0.9, 6);
    ctx.restore();
  }

  // Towering flared gothic silver pauldrons
  for (const side of [-1, 1]) {
    ctx.fillStyle = flash ? '#fff' : '#cfd8e8';
    ctx.strokeStyle = '#eef4ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(side * 24, -46 + bob);
    ctx.quadraticCurveTo(side * 56, -54 + bob, side * 52, -16 + bob);
    ctx.lineTo(side * 24, -18 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Cathedral Crown-Helm with sacred silver halo behind it
  drawSeedOfLife(ctx, 0, -68 + bob, 18, p2 ? '#ffe2ab' : '#dce8ff', 1.3, time * (p2 ? 0.8 : 0.25), 0.72);
  ctx.fillStyle = flash ? '#fff' : '#dfe7f5';
  ctx.strokeStyle = '#f8fbff';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-18, -44 + bob);
  ctx.lineTo(-19, -76 + bob);
  ctx.lineTo(-7, -96 + bob);
  ctx.lineTo(0, -106 + bob);
  ctx.lineTo(7, -96 + bob);
  ctx.lineTo(19, -76 + bob);
  ctx.lineTo(18, -44 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing vertical visor eye slit + fracture crack
  drawGlow(ctx, p2 ? 'amber' : 'silver', 6, -68 + bob, p2 ? 28 : 20, 0.9);
  ctx.fillStyle = p2 ? '#fff4d4' : '#e6f2ff';
  ctx.fillRect(3, -80 + bob, 5, 22);
  ctx.fillRect(-1, -71 + bob, 13, 4);

  // Phase 2: the helm splits — only the echo of a crying child remains inside
  if (p2 || move === 'childWail') {
    const wail = move === 'childWail' ? 1 : 0;
    ctx.strokeStyle = 'rgba(20, 22, 30, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -98 + bob);
    ctx.lineTo(-2, -86 + bob);
    ctx.lineTo(-8, -76 + bob);
    ctx.lineTo(0, -64 + bob);
    ctx.stroke();
    drawGlow(ctx, 'ivory', -4, -80 + bob, 22 + wail * 14, 0.55 + wail * 0.4 + Math.sin(time * 5) * 0.1);
    ctx.fillStyle = `rgba(250, 248, 244, ${0.55 + wail * 0.4})`;
    ctx.beginPath();
    ctx.ellipse(-4, -80 + bob, 5.5, 8, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(40, 40, 48, 0.75)';
    ctx.beginPath();
    ctx.arc(-6, -83 + bob, 1.2, 0, Math.PI * 2);
    ctx.arc(-2, -83 + bob, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40, 40, 48, 0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(-4, -76 + bob, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    drawCordycepsStalks(ctx, 4, -100 + bob, 3, 26, time, 5, 1, 6);
  }

  // Colossal Bell-Hammer with Seed of Life emblem!
  let targetHammer = boss.hammerAngle ?? (windup ? -1.4 : -0.4);
  if (move === 'sporeCall') targetHammer = boss.moveStage === 'windup' ? -2.4 : -2.6;
  if (move === 'grandCarillon') targetHammer = boss.moveStage === 'windup' ? -1.8 : 1.25;
  ctx.save();
  ctx.translate(18, -14 + bob);
  ctx.rotate(targetHammer);

  // Chain links trailing from the haft back to the knight's gauntlet
  ctx.strokeStyle = '#4e5669';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(-4, 20);
  ctx.lineTo(-4, 44);
  ctx.stroke();
  ctx.setLineDash([]);

  // Long engraved silver haft
  ctx.fillStyle = '#4e5669';
  ctx.strokeStyle = '#dce4f2';
  ctx.lineWidth = 1.8;
  ctx.fillRect(-6, -124, 12, 166);
  ctx.strokeRect(-6, -124, 12, 166);

  // Massive Cathedral Bell Hammerhead
  ctx.translate(0, -118);
  const hGrad = ctx.createLinearGradient(-34, -22, 34, 22);
  hGrad.addColorStop(0, flash ? '#fff' : '#535e78');
  hGrad.addColorStop(0.35, flash ? '#fff' : '#f2f6ff');
  hGrad.addColorStop(0.7, flash ? '#fff' : '#8d9cb8');
  hGrad.addColorStop(1, flash ? '#fff' : '#2d3447');
  ctx.fillStyle = hGrad;
  ctx.beginPath();
  ctx.moveTo(-22, -26);
  ctx.quadraticCurveTo(0, -34, 22, -26);
  ctx.lineTo(38, 18);
  ctx.quadraticCurveTo(0, 32, -38, 18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = p2 ? '#ffdfa8' : '#ffffff';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Seed of Life relief stamped right onto the Bell Hammerhead!
  drawSeedOfLife(ctx, 0, -2, 13.5, p2 ? '#fff4d4' : '#ffffff', 1.5, 0, 0.96);

  ctx.restore(); // end hammer
  ctx.restore(); // end boss

  if (stunned) {
    drawSeedOfLife(ctx, cx, boss.y - 26, 20, '#d8ecff', 1.8, time * 3.0, 0.95);
  }
}

/**
 * Draws El Vigía de la Cúpula — the last cantor of the spire.
 * A moth singer wrapped in his own torn silver wings, a cracked bell-hood
 * with white stalks growing out of it, and a face that blazes because the
 * Distant Star is speaking through it. He trembles, and he never stops.
 */
export function drawTowerMadmanNpc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  time: number,
  drawGlow: DrawGlowFn
): void {
  const pulse = 0.65 + Math.sin(time * 5.2) * 0.35;
  const shiver = Math.sin(time * 18) * 0.9;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, -2, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  drawGlow(ctx, 'silver', 0, -70, 64, 0.36 + pulse * 0.26);

  // Torn moth wings draped like a cloak (two pairs), fluttering feebly
  const flap = Math.sin(time * 2.4) * 0.07 + Math.sin(time * 29) * 0.02;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 7, -64 + shiver * 0.4);
    ctx.rotate(side * (0.48 + flap));
    const wg = ctx.createLinearGradient(0, 0, side * 44, -30);
    wg.addColorStop(0, 'rgba(190, 198, 216, 0.9)');
    wg.addColorStop(0.6, 'rgba(120, 130, 154, 0.75)');
    wg.addColorStop(1, 'rgba(50, 56, 74, 0.6)');
    ctx.fillStyle = wg;
    ctx.strokeStyle = 'rgba(236, 240, 248, 0.7)';
    ctx.lineWidth = 1.1;
    // Upper wing with torn trailing edge
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(side * 20, -40, side * 46, -38);
    ctx.lineTo(side * 42, -24);
    ctx.lineTo(side * 48, -12);
    ctx.lineTo(side * 38, -2);
    ctx.lineTo(side * 30, 10);
    ctx.lineTo(side * 6, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Lower wing
    ctx.fillStyle = 'rgba(92, 100, 122, 0.7)';
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.quadraticCurveTo(side * 22, 18, side * 28, 46);
    ctx.lineTo(side * 14, 40);
    ctx.lineTo(side * 4, 50);
    ctx.lineTo(0, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Veins
    ctx.strokeStyle = 'rgba(40, 44, 58, 0.55)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(side * 30, -30);
    ctx.moveTo(0, 4);
    ctx.lineTo(side * 40, -14);
    ctx.moveTo(0, 10);
    ctx.lineTo(side * 22, 30);
    ctx.stroke();
    // Eye-spot: a tiny Seed of Life on each upper wing
    drawSeedOfLife(ctx, side * 24, -20, 5, 'rgba(240, 246, 255, 0.6)', 0.8, 0, 1);
    ctx.restore();
  }

  // Mantle over the robe (layered)
  const g = ctx.createLinearGradient(-22, -88, 22, 0);
  g.addColorStop(0, '#eef3fb');
  g.addColorStop(0.55, '#6a748c');
  g.addColorStop(1, '#1d2230');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.quadraticCurveTo(-28, -58, -4, -92);
  ctx.quadraticCurveTo(18, -80, 22, -32);
  ctx.lineTo(24, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#edf2fc';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Mantle fold lines
  ctx.strokeStyle = 'rgba(30, 34, 48, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-10, -60);
  ctx.quadraticCurveTo(-6, -30, -14, -2);
  ctx.moveTo(8, -56);
  ctx.quadraticCurveTo(10, -28, 16, -2);
  ctx.stroke();

  // Thin arm holding a small hand-bell against his chest
  ctx.strokeStyle = '#d6dde9';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -58);
  ctx.quadraticCurveTo(-22, -46, -24, -30 + Math.sin(time * 2.2) * 2);
  ctx.stroke();
  ctx.fillStyle = '#e6ecf6';
  ctx.strokeStyle = '#f8fbff';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-30, -28);
  ctx.quadraticCurveTo(-24, -34, -18, -28);
  ctx.lineTo(-15, -14);
  ctx.quadraticCurveTo(-24, -10, -33, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  drawSeedOfLife(ctx, -24, -22, 2.6, 'rgba(90, 100, 120, 0.8)', 0.7, 0, 1);

  // Bell-shaped hood tilted upward toward the Distant Star, rim cracked
  ctx.fillStyle = '#dfe6f5';
  ctx.strokeStyle = '#f6f9ff';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-16, -80);
  ctx.quadraticCurveTo(-14, -108, 6, -112);
  ctx.quadraticCurveTo(24, -106, 22, -82);
  ctx.quadraticCurveTo(4, -76, -16, -80);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(24, 28, 40, 0.75)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(2, -112);
  ctx.lineTo(7, -102);
  ctx.lineTo(1, -94);
  ctx.stroke();

  // White stalks growing out of the hood crack — the Star is inside him too
  drawGlow(ctx, 'ivory', 2, -112, 24, 0.3 + pulse * 0.15);
  drawCordycepsStalks(ctx, 2, -108, 3, 24, time, 4, 0.95, 5);

  // Antennae trembling from the crown
  ctx.strokeStyle = 'rgba(230, 236, 248, 0.8)';
  ctx.lineWidth = 1.2;
  for (const side of [-1, 1]) {
    const tw = Math.sin(time * 23 + side) * 4;
    ctx.beginPath();
    ctx.moveTo(side * 6, -110);
    ctx.quadraticCurveTo(side * 18 + tw, -134, side * 26 + tw * 1.6, -146);
    ctx.stroke();
    ctx.fillStyle = 'rgba(244, 247, 253, 0.9)';
    ctx.beginPath();
    ctx.arc(side * 26 + tw * 1.6, -146, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eerily blazing pale face illuminated from inside!
  drawGlow(ctx, 'silver', 10, -93, 32, 0.6 + pulse * 0.35);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(10, -94, 7.5, 10, -0.15, 0, Math.PI * 2);
  ctx.fill();
  // Faint suggestion of a mouth frozen mid-note
  ctx.strokeStyle = 'rgba(120, 130, 150, 0.55)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(12, -88, 2.2, 3.2, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Tiny Seed of Life halo faintly orbiting behind his trembling head
  drawSeedOfLife(ctx, -2, -96, 15, '#e8f2ff', 1.1, time * 0.85, 0.55 + pulse * 0.3);

  // Spores he breathes out, orbiting slowly
  for (let i = 0; i < 5; i++) {
    const a = time * 0.6 + i * 1.26;
    const px = Math.cos(a) * (20 + i * 3);
    const py = -70 + Math.sin(a * 1.3) * 26;
    ctx.fillStyle = `rgba(246, 244, 238, ${0.35 + Math.sin(time * 2 + i) * 0.2})`;
    ctx.beginPath();
    ctx.arc(px, py, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
