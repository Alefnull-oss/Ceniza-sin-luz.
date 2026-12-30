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

  // 1. Interior liturgical slate-stone wash (open sky dome in the apex!)
  if (isApex) {
    // Open observatory dome night wash — translucent so skyRenderer's false-star eyes shine clearly
    const domeWash = ctx.createLinearGradient(0, 0, 0, height);
    domeWash.addColorStop(0, state.domeWatcherKilled ? 'rgba(3,5,10,0.42)' : 'rgba(6,9,17,0.28)');
    domeWash.addColorStop(0.55, state.domeWatcherKilled ? 'rgba(5,7,14,0.46)' : 'rgba(8,12,22,0.34)');
    domeWash.addColorStop(1, 'rgba(4,5,9,0.72)');
    ctx.fillStyle = domeWash;
    ctx.fillRect(0, 0, width, height);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#0e1119');
    grad.addColorStop(0.45, '#121724');
    grad.addColorStop(0.8, '#090b12');
    grad.addColorStop(1, '#05060a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  if (!isApex) {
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

  // 3.5 Colossal carved stone celestial mandala halo (restrained Asura's Wrath relief behind nave vaults)
  const mandalaCx = width * 0.5 + (pxFar * 0.45);
  const mandalaCy = Math.max(150, floorY - 360);
  ctx.save();
  ctx.translate(mandalaCx, mandalaCy);
  ctx.strokeStyle = 'rgba(176, 192, 220, 0.1)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, 290, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(218, 228, 246, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 260, 0, Math.PI * 2);
  ctx.arc(0, 0, 212, 0, Math.PI * 2);
  ctx.stroke();
  // Carved radial stone spokes & triangular lotus cusps
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 190, Math.sin(a) * 190);
    ctx.lineTo(Math.cos(a) * 290, Math.sin(a) * 290);
    ctx.stroke();
    if (i % 2 === 0) {
      const aL = a - 0.09;
      const aR = a + 0.09;
      ctx.beginPath();
      ctx.moveTo(Math.cos(aL) * 260, Math.sin(aL) * 260);
      ctx.lineTo(Math.cos(a) * 318, Math.sin(a) * 318);
      ctx.lineTo(Math.cos(aR) * 260, Math.sin(aR) * 260);
      ctx.stroke();
    }
  }
  drawSeedOfLife(ctx, 0, 0, 86, 'rgba(204, 218, 242, 0.12)', 1.8, 0, 1);
  ctx.restore();

  // 4. Mid plane: massive stepped Neo-Gothic buttress ribs with pointed arches, banners and hyphae curtains
  const ribSpacing = 380;
  const startMid = Math.floor(-pxMid / ribSpacing) * ribSpacing - ribSpacing;
  const springY = floorY - 450;
  const apexY = springY - 120;
  ctx.save();
  for (let wx = startMid; wx < -pxMid + width + ribSpacing; wx += ribSpacing) {
    const sx = wx + pxMid;
    const seed = Math.abs(Math.round(wx / ribSpacing));
    // Stepped Neo-Gothic buttress plinth at base of rib
    ctx.fillStyle = 'rgba(12, 15, 24, 0.9)';
    ctx.fillRect(sx - 30, floorY - 38, 60, 38);
    ctx.strokeStyle = 'rgba(186, 198, 222, 0.24)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(sx - 30, floorY - 38, 60, 38);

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
    // Silvered double Gothic molding edges of the rib
    ctx.strokeStyle = 'rgba(206, 216, 236, 0.34)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sx - 20, floorY);
    ctx.lineTo(sx - 20, springY);
    ctx.quadraticCurveTo(sx + ribSpacing * 0.5, apexY - 60, sx + ribSpacing + 20, springY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(150, 160, 184, 0.24)';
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

  // 4.5 World-locked Cámara del Contrapeso machinery inside Nave del Carrillón shaft
  if (roomId === 'atalaya_ascenso') {
    const sx = 1920 - state.cameraX;
    const syTop = 40 - state.cameraY;
    const syBot = 860 - state.cameraY;
    ctx.save();
    // Recessed dark stone flue interior
    ctx.fillStyle = 'rgba(6, 8, 14, 0.85)';
    ctx.fillRect(sx, syTop, 140, syBot - syTop);
    // Vertical counterweight iron guide tracks running floor-to-ceiling
    ctx.strokeStyle = 'rgba(148, 164, 194, 0.38)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx + 28, syTop);
    ctx.lineTo(sx + 28, syBot);
    ctx.moveTo(sx + 112, syTop);
    ctx.lineTo(sx + 112, syBot);
    ctx.stroke();
    // Horizontal cross-ties / ladder rungs etched along the stone backwall
    ctx.strokeStyle = 'rgba(128, 142, 170, 0.2)';
    ctx.lineWidth = 2;
    for (let ry = syTop + 60; ry < syBot - 20; ry += 56) {
      ctx.beginPath();
      ctx.moveTo(sx + 28, ry);
      ctx.lineTo(sx + 112, ry);
      ctx.stroke();
    }
    // Giant spoked stone-and-silver belfry pulley wheel near the ceiling vault
    const wx = sx + 70;
    const wy = 132 - state.cameraY;
    ctx.strokeStyle = 'rgba(196, 210, 232, 0.44)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(wx, wy, 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.sin(t * 0.35) * 0.04;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.cos(a) * 48, wy + Math.sin(a) * 48);
      ctx.stroke();
    }
    drawSeedOfLife(ctx, wx, wy, 14, 'rgba(220, 232, 248, 0.5)', 1.2, 0, 1);

    // Massive carved stone counterweight slab suspended slowly in the shaft
    const cwY = 620 + Math.sin(t * 0.42) * 18 - state.cameraY;
    ctx.strokeStyle = 'rgba(182, 196, 224, 0.42)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(wx - 44, wy);
    ctx.lineTo(wx - 44, cwY);
    ctx.moveTo(wx + 44, wy);
    ctx.lineTo(wx + 44, cwY);
    ctx.stroke();
    ctx.fillStyle = '#1f2536';
    ctx.strokeStyle = '#9aa8c4';
    ctx.lineWidth = 1.6;
    ctx.fillRect(wx - 36, cwY, 72, 92);
    ctx.strokeRect(wx - 36, cwY, 72, 92);
    drawSeedOfLife(ctx, wx, cwY + 46, 13, 'rgba(210, 224, 244, 0.45)', 1.1, 0, 1);

    // Gothic pointed stone framing around west entry arch (y=520..700) & east exit arch (y=440..600)
    const westY = 520 - state.cameraY;
    const eastY = 440 - state.cameraY;
    ctx.strokeStyle = 'rgba(210, 222, 242, 0.5)';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(sx - 40, westY - 8, 40, 8);
    ctx.strokeRect(sx + 140, eastY - 8, 40, 8);
    ctx.restore();
  }
  } // end !isApex standard tower wall masonry

  // 5. Slow drifting pale spores (heavy near-frozen air in post-execution dome)
  ctx.save();
  const sporeSpeed = isApex && state.domeWatcherKilled ? 0.16 : 1;
  for (let i = 0; i < 18; i++) {
    const sx = (((i * 113 - state.cameraX * 0.36 + Math.sin(t * 0.55 * sporeSpeed + i * 1.4) * 24) % width) + width) % width;
    const sy = (((height - ((t * sporeSpeed * (8 + (i % 5) * 2.4) + i * 67) % (height * 0.96))) % height) + height) % height;
    const a = 0.1 + Math.sin(t * 1.7 + i * 1.3) * 0.08;
    ctx.fillStyle = `rgba(246, 244, 238, ${Math.max(0.04, a)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.2 + (i % 3) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 6. Apex: 2.5D open observatory dome matching TowerDomeScene 3D animation!
  if (isApex) {
    const ox = 820 + pxDome;
    const oy = 38;
    const railY = floorY - 72;
    const dead = Boolean(state.domeWatcherKilled);
    const pScreenX = state.player.x + state.player.w * 0.5 - state.cameraX;
    const pScreenY = state.player.y + 18 - state.cameraY;

    // 6a. Looming colossal white fungal roots rising OUTSIDE the dome in cool blue-black mist
    ctx.save();
    for (let r = 0; r < 6; r++) {
      const rx = ox - 560 + r * 224 + Math.sin(r * 2.1) * 32;
      const sway = dead ? Math.sin(t * 0.12 + r) * 1.2 : Math.sin(t * 0.42 + r * 1.3) * 7;
      const rootW = 24 + (r % 3) * 7;
      const topR = floorY - 370 - (r % 2) * 85;
      ctx.strokeStyle = dead ? 'rgba(182, 190, 208, 0.24)' : 'rgba(232, 230, 224, 0.34)';
      ctx.lineWidth = rootW;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rx, railY + 20);
      ctx.bezierCurveTo(
        rx - 28 + sway * 0.4,
        railY - 120,
        rx + 36 + sway,
        topR + 90,
        rx + sway * 1.2,
        topR
      );
      ctx.stroke();
      // Faint rootlet branches
      ctx.lineWidth = rootW * 0.28;
      ctx.beginPath();
      ctx.moveTo(rx + 6, railY - 160);
      ctx.quadraticCurveTo(rx + 56, railY - 220, rx + 78 + sway, railY - 260);
      ctx.stroke();
    }

    // Horizon mist sitting just outside the balustrade
    const rimMist = ctx.createLinearGradient(0, railY - 90, 0, railY + 24);
    rimMist.addColorStop(0, 'rgba(6, 9, 17, 0)');
    rimMist.addColorStop(0.65, 'rgba(8, 12, 22, 0.65)');
    rimMist.addColorStop(1, 'rgba(5, 7, 13, 0.92)');
    ctx.fillStyle = rimMist;
    ctx.fillRect(0, railY - 90, width, 114);
    ctx.restore();

    // 6b. 3 motionless peripheral dark watcher silhouettes flanking the outer edges
    ctx.save();
    for (const wx of [ox - 540, ox - 365, ox + 455]) {
      ctx.fillStyle = 'rgba(12, 15, 24, 0.85)';
      ctx.beginPath();
      ctx.moveTo(wx - 15, floorY);
      ctx.quadraticCurveTo(wx - 18, floorY - 58, wx - 4, floorY - 94);
      ctx.quadraticCurveTo(wx + 12, floorY - 88, wx + 15, floorY);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(wx, floorY - 102, 10, 0, Math.PI * 2);
      ctx.fill();
      // Faint watchful pinpoint eye dot if domeWatcherKilled, or pale rim
      ctx.fillStyle = dead ? 'rgba(220, 232, 250, 0.72)' : 'rgba(160, 174, 200, 0.25)';
      ctx.beginPath();
      ctx.arc(wx + (pScreenX >= wx ? 3 : -3), floorY - 103, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 6c. Open silver balustrade railing with stepped Neo-Gothic buttress pilasters
    ctx.save();
    ctx.fillStyle = '#090b13';
    ctx.fillRect(0, railY + 46, width, floorY - railY + 30);
    ctx.strokeStyle = 'rgba(182, 194, 218, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, railY);
    ctx.quadraticCurveTo(ox, railY + 12, width, railY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(130, 142, 168, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, railY + 48);
    ctx.lineTo(width, railY + 48);
    ctx.stroke();
    const balStart = Math.floor(-pxMid / 38) * 38;
    for (let bx = balStart; bx < -pxMid + width + 40; bx += 38) {
      const sx = bx + pxMid;
      ctx.strokeStyle = 'rgba(148, 160, 186, 0.32)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(sx, railY + 2);
      ctx.lineTo(sx, railY + 48);
      ctx.stroke();
    }
    // Stepped Neo-Gothic stone pilasters anchoring the circular dome ribs to the balustrade
    for (let k = 0; k < 9; k++) {
      const u = k / 8;
      const ex = ox - 740 + u * 1480;
      ctx.fillStyle = '#181e2d';
      ctx.strokeStyle = 'rgba(192, 206, 232, 0.44)';
      ctx.lineWidth = 1.6;
      ctx.fillRect(ex - 11, railY - 10, 22, floorY - railY + 12);
      ctx.strokeRect(ex - 11, railY - 10, 22, floorY - railY + 12);
    }
    ctx.restore();

    // 6c.5 Colossal carved stone celestial mandala ring framing the dome horizon (matches 3D TowerDomeScene!)
    ctx.save();
    ctx.translate(ox, floorY - 290);
    ctx.strokeStyle = dead ? 'rgba(154, 168, 196, 0.14)' : 'rgba(196, 212, 238, 0.2)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(0, 0, 285, Math.PI * 1.02, Math.PI * 1.98);
    ctx.stroke();
    ctx.strokeStyle = dead ? 'rgba(154, 168, 196, 0.18)' : 'rgba(224, 234, 250, 0.26)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 254, Math.PI * 1.0, Math.PI * 2.0);
    ctx.stroke();
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI + (i / 12) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 230, Math.sin(a) * 230);
      ctx.lineTo(Math.cos(a) * 316, Math.sin(a) * 316);
      ctx.stroke();
    }
    ctx.restore();

    // 6d. Curved 2.5D dome vault ribs converging smoothly on the Seed oculus apex
    ctx.save();
    ctx.lineCap = 'round';
    for (let k = 0; k < 9; k++) {
      const u = k / 8;
      const ex = ox - 740 + u * 1480;
      ctx.strokeStyle = dead ? 'rgba(154, 168, 196, 0.22)' : 'rgba(214, 224, 244, 0.34)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.quadraticCurveTo(ox + (ex - ox) * 0.42, oy + 46, ex, railY);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(10, 12, 20, 0.58)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.quadraticCurveTo(ox + (ex - ox) * 0.42, oy + 50, ex, railY);
      ctx.stroke();
    }
    for (let r = 1; r <= 3; r++) {
      ctx.strokeStyle = `rgba(180, 192, 216, ${0.22 - r * 0.04})`;
      ctx.lineWidth = 2.6 - r * 0.5;
      ctx.beginPath();
      ctx.ellipse(ox, oy, 200 * r, 68 * r, 0, 0, Math.PI);
      ctx.stroke();
    }
    ctx.restore();

    // 6e. Hanging silver liturgical chain-bells flanking the dome vault
    ctx.save();
    for (const [bxOff, bLen] of [
      [-280, 155],
      [280, 170],
    ]) {
      const bx = ox + bxOff;
      const swing = dead ? 0 : Math.sin(t * 0.7 + bxOff) * 4;
      ctx.strokeStyle = 'rgba(176, 188, 214, 0.42)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(bx, oy + 20);
      ctx.lineTo(bx + swing, oy + bLen);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = dead ? 'rgba(98, 108, 130, 0.65)' : 'rgba(166, 178, 204, 0.78)';
      ctx.beginPath();
      ctx.moveTo(bx + swing - 11, oy + bLen);
      ctx.quadraticCurveTo(bx + swing, oy + bLen - 12, bx + swing + 11, oy + bLen);
      ctx.lineTo(bx + swing + 18, oy + bLen + 26);
      ctx.quadraticCurveTo(bx + swing, oy + bLen + 33, bx + swing - 18, oy + bLen + 26);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 6f. Thick white ringed tentacles breaching down from the oculus apex
    ctx.save();
    ctx.translate(ox, oy + 8);
    for (let k = 0; k < 5; k++) {
      ctx.save();
      ctx.translate((k - 2) * 30, 0);
      ctx.rotate((k - 2) * 0.19 + (dead ? 0 : Math.sin(t * 0.3 + k) * 0.03));
      drawTendril(
        ctx,
        floorY * (0.43 + (k % 2) * 0.09),
        42 - Math.abs(k - 2) * 5,
        dead ? 0 : t,
        k * 1.3,
        dead ? 0.28 : 0.46
      );
      ctx.restore();
    }
    ctx.restore();

    // 6g. The Seed-of-Life Oculus aperture overhead
    const oGlow = ctx.createRadialGradient(ox, oy, 6, ox, oy, dead ? 115 : 165);
    oGlow.addColorStop(
      0,
      dead ? 'rgba(176, 194, 224, 0.22)' : `rgba(246, 249, 255, ${0.52 + Math.sin(t * 0.9) * 0.08})`
    );
    oGlow.addColorStop(0.45, dead ? 'rgba(130, 148, 180, 0.08)' : 'rgba(214, 226, 248, 0.18)');
    oGlow.addColorStop(1, 'rgba(214, 226, 248, 0)');
    ctx.fillStyle = oGlow;
    ctx.beginPath();
    ctx.arc(ox, oy, dead ? 115 : 165, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dead ? 'rgba(180, 196, 224, 0.48)' : 'rgba(240, 246, 255, 0.92)';
    ctx.beginPath();
    ctx.arc(ox, oy, 32, 0, Math.PI * 2);
    ctx.fill();
    drawSeedOfLife(ctx, ox, oy, 46, dead ? 'rgba(186, 200, 224, 0.45)' : 'rgba(250, 252, 255, 0.9)', 2, dead ? 0 : t * 0.05, 1);
    drawSeedOfLife(ctx, ox, oy, 46, 'rgba(168, 199, 216, 0.6)', 1.2, dead ? Math.PI / 6 : -t * 0.03 + Math.PI / 6, dead ? 0.38 : 0.8);

    // 6h. Post-execution: unblinking gossamer false-star EYES locked fixedly onto the Pilgrim!
    if (dead) {
      ctx.save();
      for (let i = 0; i < 16; i++) {
        const u = (i + 0.5) / 16;
        const ex = ox - 580 + u * 1160 + Math.sin(i * 3.1) * 28;
        const ey = 68 + ((i * 53) % 190);
        const er = 7 + (i % 3) * 2.2;
        const ang = Math.atan2(pScreenY - ey, pScreenX - ex);

        ctx.strokeStyle = 'rgba(220, 228, 244, 0.16)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(ex, 0);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        ctx.fillStyle = 'rgba(235, 242, 255, 0.9)';
        ctx.beginPath();
        ctx.ellipse(ex, ey, er, er * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#06080f';
        ctx.beginPath();
        ctx.arc(ex + Math.cos(ang) * er * 0.34, ey + Math.sin(ang) * er * 0.24, er * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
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

      // Subtle carved outer radiating stone relief spokes around the rose window
      ctx.strokeStyle = 'rgba(182, 196, 224, 0.28)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        const outer = i % 2 === 0 ? r + 26 : r + 15;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r + 3), Math.sin(a) * (r + 3));
        ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
        ctx.stroke();
      }

      // Central Seed of Life sacred geometry motif
      drawSeedOfLife(ctx, 0, 0, r * 0.31, '#e8eef8', 1.65, time * 0.06, 0.92);
      drawSeedOfLife(ctx, 0, 0, r * 0.31, '#b8cae8', 0.95, -time * 0.03 + Math.PI / 6, 0.45);
      return true;
    }

    case 'silverPillar': {
      // Fluted Neo-Gothic silver marble column with stepped lotus-stone pedestal & capital
      const pg = ctx.createLinearGradient(-22, 0, 22, 0);
      pg.addColorStop(0, '#444b5e');
      pg.addColorStop(0.32, '#cfd6e4');
      pg.addColorStop(0.58, '#8d96ad');
      pg.addColorStop(1, '#262b38');
      ctx.fillStyle = pg;
      ctx.fillRect(-20, -320, 40, 320);

      // Vertical carved fluting grooves
      ctx.strokeStyle = 'rgba(20, 24, 38, 0.45)';
      ctx.lineWidth = 1.6;
      for (const fx of [-10, 0, 10]) {
        ctx.beginPath();
        ctx.moveTo(fx, -312);
        ctx.lineTo(fx, -28);
        ctx.stroke();
      }

      // Stepped lotus-style plinth base & capital
      ctx.fillStyle = '#aeb6c8';
      ctx.fillRect(-34, -14, 68, 14);
      ctx.fillRect(-28, -28, 56, 14);
      ctx.fillRect(-34, -342, 68, 12);
      ctx.fillRect(-28, -330, 56, 12);
      ctx.strokeStyle = '#e7edf7';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(-32, -13, 64, 12);
      ctx.strokeRect(-26, -27, 52, 12);
      ctx.strokeRect(-32, -340, 64, 10);

      // Cracks & Seed of Life relief medallions on shaft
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
      // Tall pointed double-archivolt Neo-Gothic cathedral arch with subtle radiating crest
      ctx.strokeStyle = 'rgba(182, 196, 224, 0.24)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -305, 42, Math.PI, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i <= 6; i++) {
        const a = Math.PI + (i / 6) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 28, -305 + Math.sin(a) * 28);
        ctx.lineTo(Math.cos(a) * 52, -305 + Math.sin(a) * 52);
        ctx.stroke();
      }

      ctx.strokeStyle = '#bfc8dc';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(-78, 0);
      ctx.lineTo(-78, -205);
      ctx.quadraticCurveTo(-78, -320, 0, -372);
      ctx.quadraticCurveTo(78, -320, 78, -205);
      ctx.lineTo(78, 0);
      ctx.stroke();

      // Stepped pier plinth bases
      ctx.fillStyle = '#252c3f';
      ctx.strokeStyle = '#cfd8eb';
      ctx.lineWidth = 1.3;
      ctx.fillRect(-89, -18, 22, 18);
      ctx.strokeRect(-89, -18, 22, 18);
      ctx.fillRect(67, -18, 22, 18);
      ctx.strokeRect(67, -18, 22, 18);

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
  const activeAtk = boss.moveStage === 'active' && boss.move !== 'idle' && boss.move !== 'stalk';
  const move = boss.move;
  const isMoving = Math.abs(boss.vx) > 20;

  // Expressive living motion (breathing, sway, anticipation, recoil, tremor)
  const breathFreq = p2 ? 4.4 : 2.5;
  const breath = Math.sin(time * breathFreq + boss.animTime * 0.6);
  const bob = stunned
    ? Math.sin(time * 24) * 1.8
    : breath * (p2 ? 3.8 : 2.6) + (windup ? 5.5 : 0) - (activeAtk ? 4.5 : 0);
  const torsoTilt = stunned
    ? 0.14 + Math.sin(time * 20) * 0.04
    : windup
      ? -0.14
      : activeAtk
        ? 0.16
        : (boss.vx / 480) * 0.12 + Math.sin(time * 1.7) * 0.032;
  const headTilt = stunned
    ? 0.22 + Math.sin(time * 16) * 0.05
    : windup
      ? -0.09
      : p2
        ? Math.sin(time * 3.1) * 0.075
        : Math.sin(time * 1.5 + 0.9) * 0.04;
  const hitRecoil = flash ? -5.5 : 0;
  const p2Tremor = p2 && !flash ? Math.sin(time * 29) * 0.9 : 0;
  const strideAmt = isMoving ? 1 : 0.08;
  const stride = Math.sin(boss.legPhase) * 16 * strideAmt;
  const kneeLift = Math.max(0, Math.cos(boss.legPhase)) * 7 * strideAmt;
  const kneeLiftBack = Math.max(0, -Math.cos(boss.legPhase)) * 7 * strideAmt;
  const shoulderCounterBob = Math.cos(time * breathFreq) * 2.0;

  ctx.save();
  // Grounded arena shadow with subtle breathing scale
  ctx.fillStyle = 'rgba(0,0,0,0.68)';
  const groundDist = Math.max(0, boss.floorY - (boss.y + boss.h));
  const shScale = Math.max(0.42, 1 - groundDist / 380);
  ctx.beginPath();
  ctx.ellipse(
    cx,
    boss.floorY + 3,
    (74 + breath * 2.5) * shScale,
    13 * shScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.translate(cx + hitRecoil * boss.facing + p2Tremor, cy);
  if (move === 'ko') {
    const t = Math.max(0, Math.min(1, boss.koTimer / 3.0));
    const kneel = Math.min(1, (1 - t) * 3.8);
    ctx.translate(Math.sin(time * 26) * 2.2 * kneel, kneel * 22);
    ctx.rotate(boss.facing * kneel * 0.14);
  }
  ctx.scale(boss.facing, 1);

  // Pure eerie white / pale silver starlight aura (no orange/amber in Phase 2)
  drawGlow(ctx, p2 ? 'ivory' : 'silver', 0, -18 + bob, p2 ? 172 : 122, p2 ? 0.62 : 0.34);
  if (p2) {
    drawGlow(ctx, 'ivory', 0, -48 + bob, 134, 0.34 + Math.sin(time * 2.9) * 0.09);
  }

  // Far-side billowing liturgical cape (2.5D depth behind legs)
  const capeSway = Math.sin(time * (p2 ? 5.4 : 3.6) + boss.legPhase) * (10 + (isMoving ? 10 : 3));
  const capeWhip = Math.cos(time * 2.7) * 5;
  ctx.fillStyle = flash ? '#fff' : '#181c28';
  ctx.beginPath();
  ctx.moveTo(-24, -44 + bob);
  ctx.bezierCurveTo(-56 - capeSway * 0.35, -8 + bob, -76 - capeSway * 0.75, 28 + bob * 0.4, -70 - capeSway, 74);
  ctx.lineTo(-48 - capeSway * 0.6, 62 + capeWhip * 0.4);
  ctx.lineTo(-34 - capeSway * 0.4, 77);
  ctx.lineTo(-14 - capeSway * 0.25, 63);
  ctx.lineTo(12, 20 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = p2 ? 'rgba(244, 248, 255, 0.78)' : '#697691';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Inner pale tattered lining strip for depth
  if (!flash) {
    ctx.strokeStyle = p2 ? 'rgba(255, 255, 255, 0.62)' : 'rgba(182, 198, 224, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-28, -36 + bob);
    ctx.quadraticCurveTo(-56 - capeSway * 0.4, 18 + bob * 0.4, -52 - capeSway * 0.8, 66);
    ctx.stroke();
  }

  // Far-side articulated leg (recessed darker silver for 2.5D depth)
  const drawGreave = (xOff: number, lift: number, isNear: boolean): void => {
    const hipY = 18 + bob * 0.7;
    const kneeY = 46 - lift * 0.55 + bob * 0.35;
    const footY = 76 - lift;

    // Thigh cuisse
    ctx.fillStyle = flash ? '#fff' : isNear ? '#7f8da9' : '#434b5f';
    ctx.strokeStyle = flash ? '#fff' : isNear ? '#eef4ff' : '#8d9cb8';
    ctx.lineWidth = isNear ? 1.8 : 1.4;
    ctx.beginPath();
    ctx.moveTo(xOff - 10, hipY);
    ctx.lineTo(xOff + 10, hipY);
    ctx.lineTo(xOff + 11, kneeY);
    ctx.lineTo(xOff - 9, kneeY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sculpted greave shin with central ridge
    ctx.fillStyle = flash ? '#fff' : isNear ? '#96a5c2' : '#4d566c';
    ctx.beginPath();
    ctx.moveTo(xOff - 9, kneeY);
    ctx.lineTo(xOff + 11, kneeY);
    ctx.lineTo(xOff + 13, footY - 8);
    ctx.lineTo(xOff - 10, footY - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!flash && isNear) {
      ctx.strokeStyle = p2 ? '#ffffff' : 'rgba(240, 246, 255, 0.78)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(xOff + 3, kneeY + 3);
      ctx.lineTo(xOff + 4, footY - 10);
      ctx.stroke();
    }

    // Flared gothic knee-cop (poleyn)
    ctx.fillStyle = flash ? '#fff' : isNear ? '#cfd8ea' : '#657087';
    ctx.beginPath();
    ctx.moveTo(xOff - 11, kneeY - 6);
    ctx.lineTo(xOff + 12, kneeY - 5);
    ctx.lineTo(xOff + 15, kneeY + 4);
    ctx.lineTo(xOff + 2, kneeY + 9);
    ctx.lineTo(xOff - 12, kneeY + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Armored sabaton foot pointing forward
    ctx.fillStyle = flash ? '#fff' : isNear ? '#b6c3db' : '#535d73';
    ctx.beginPath();
    ctx.moveTo(xOff - 11, footY - 8);
    ctx.lineTo(xOff + 12, footY - 8);
    ctx.lineTo(xOff + 22, footY);
    ctx.lineTo(xOff - 12, footY + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  drawGreave(-14 - stride * 0.88, kneeLiftBack, false);
  drawGreave(14 + stride * 0.88, kneeLift, true);

  // Upper body pivot for breathing, anticipation crouch, and attack lean
  ctx.save();
  ctx.translate(0, 20 + bob);
  ctx.rotate(torsoTilt);
  ctx.translate(0, -20);

  // Far-side flared gothic pauldron (behind torso for 2.5D layering)
  ctx.save();
  ctx.translate(-26, -34 + shoulderCounterBob);
  ctx.rotate(-0.08 + (windup ? -0.18 : 0));
  ctx.fillStyle = flash ? '#fff' : '#697690';
  ctx.strokeStyle = flash ? '#fff' : p2 ? '#f4f8ff' : '#c4d0e6';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(6, -12);
  ctx.quadraticCurveTo(-24, -22, -28, 12);
  ctx.lineTo(-10, 18);
  ctx.lineTo(8, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Layered armored faulds / tassets skirt plates hanging from waist
  const fauldSway = Math.sin(time * 3.1 + boss.legPhase) * (isMoving ? 4.5 : 1.5);
  for (let i = -2; i <= 2; i++) {
    const fx = i * 10;
    const isEdge = Math.abs(i) === 2;
    ctx.fillStyle = flash ? '#fff' : i < 0 ? '#525d75' : isEdge ? '#7f8ca7' : '#a8b5cf';
    ctx.strokeStyle = flash ? '#fff' : p2 ? '#f4f8ff' : '#dce6f7';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(fx - 6, 16);
    ctx.lineTo(fx + 6, 16);
    ctx.lineTo(fx + 7 + fauldSway * 0.4, 38 - Math.abs(i) * 2.5);
    ctx.lineTo(fx - 5 + fauldSway * 0.4, 38 - Math.abs(i) * 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!flash) {
      ctx.fillStyle = p2 ? '#ffffff' : '#e8f0ff';
      ctx.beginPath();
      ctx.arc(fx + fauldSway * 0.25, 32 - Math.abs(i) * 2, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sculpted 2.5D cracked silver cuirass torso (with dark far flank for cylindrical volume)
  const cg = ctx.createLinearGradient(-34, -50, 38, 28);
  cg.addColorStop(0, flash ? '#ffffff' : '#262d3f');
  cg.addColorStop(0.28, flash ? '#ffffff' : '#6e7c97');
  cg.addColorStop(0.62, flash ? '#ffffff' : '#eef4ff');
  cg.addColorStop(0.86, flash ? '#ffffff' : '#9aa8c4');
  cg.addColorStop(1, flash ? '#ffffff' : '#40485d');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(-31, -46);
  ctx.lineTo(31, -48);
  ctx.lineTo(34, -20);
  ctx.lineTo(24, 22);
  ctx.lineTo(0, 30);
  ctx.lineTo(-24, 22);
  ctx.lineTo(-32, -18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = flash ? '#fff' : p2 ? '#ffffff' : '#eef3fc';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Beveled chest ridge & sternal shading for 2.5D relief
  if (!flash) {
    ctx.fillStyle = 'rgba(22, 27, 40, 0.34)';
    ctx.beginPath();
    ctx.moveTo(-31, -46);
    ctx.lineTo(-10, -47);
    ctx.lineTo(-12, 24);
    ctx.lineTo(-24, 22);
    ctx.lineTo(-32, -18);
    ctx.closePath();
    ctx.fill();

    // Ribbed armored belt / waist cinch
    ctx.fillStyle = '#333b4f';
    ctx.strokeStyle = p2 ? '#f4f8ff' : '#cfd9ec';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-25, 13, 50, 7);
    ctx.strokeRect(-25, 13, 50, 7);
  }

  // Gorget collar ring framing neck
  ctx.fillStyle = flash ? '#fff' : '#8594b0';
  ctx.strokeStyle = flash ? '#fff' : '#f4f8ff';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(2, -46, 20, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Embossed Seed of Life breastplate seal (offset slightly forward for 2.5D turn)
  drawSeedOfLife(ctx, 5, -15, 14.5, p2 ? '#ffffff' : '#eef4ff', 1.5, p2 ? time * 0.16 : 0, 0.94);

  // Armor fissure cracks glowing pale-white in Phase 2
  if (boss.crackLevel >= 1 || p2) {
    ctx.save();
    if (p2) {
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 12;
    }
    ctx.strokeStyle = p2 ? '#ffffff' : '#d8e8ff';
    ctx.lineWidth = p2 ? 2.6 : 1.5;
    ctx.beginPath();
    ctx.moveTo(-20, -34);
    ctx.lineTo(-5, -12);
    ctx.lineTo(14, 10);
    ctx.moveTo(22, -32);
    ctx.lineTo(8, -15);
    ctx.lineTo(-14, 15);
    ctx.moveTo(6, -15);
    ctx.lineTo(18, -2);
    ctx.stroke();
    ctx.restore();
  }

  // Pale cordyceps bloom stalks erupting out of fissures in Phase 2
  if (p2) {
    drawGlow(ctx, 'ivory', 4, -30, 68, 0.36 + Math.sin(time * 3.4) * 0.1);
    drawCordycepsStalks(ctx, -14, -32, 3, 34, time, 7, 1, 7);
    drawCordycepsStalks(ctx, 18, -20, 2, 26, time, 3, 0.9, 6);
  }

  // Cathedral Crown-Helm with sacred rotating halo & animated head tilt
  ctx.save();
  ctx.translate(2, -46);
  ctx.rotate(headTilt);

  drawSeedOfLife(
    ctx,
    -1,
    -24,
    p2 ? 24 : 19,
    p2 ? '#ffffff' : '#dce8ff',
    p2 ? 1.55 : 1.3,
    time * (p2 ? 0.92 : 0.25),
    p2 ? 0.92 : 0.74
  );

  // Spire finials flanking the crown
  ctx.fillStyle = flash ? '#fff' : '#c8d3e8';
  ctx.strokeStyle = flash ? '#fff' : '#f8fbff';
  ctx.lineWidth = 1.5;
  for (const fx of [-18, 17]) {
    ctx.beginPath();
    ctx.moveTo(fx - 3, -30);
    ctx.lineTo(fx + Math.sign(fx) * 3, -52);
    ctx.lineTo(fx + 4, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Main spire-cone crown helm matching 3D TowerBossIntroScene
  const hg = ctx.createLinearGradient(-18, -42, 18, 0);
  hg.addColorStop(0, flash ? '#fff' : '#4a556e');
  hg.addColorStop(0.5, flash ? '#fff' : '#eef4ff');
  hg.addColorStop(1, flash ? '#fff' : '#96a5c2');
  ctx.fillStyle = hg;
  ctx.strokeStyle = flash ? '#fff' : '#f8fbff';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-17, 2);
  ctx.lineTo(-19, -30);
  ctx.lineTo(-9, -48);
  ctx.lineTo(0, -66);
  ctx.lineTo(9, -48);
  ctx.lineTo(19, -30);
  ctx.lineTo(17, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Horizontal gothic crown band
  if (!flash) {
    ctx.strokeStyle = p2 ? '#ffffff' : '#9fb0ce';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-19, -28);
    ctx.lineTo(19, -28);
    ctx.stroke();
  }

  // Glowing cross-slit visor (pure blazing white in Phase 2)
  drawGlow(ctx, 'ivory', 6, -22, p2 ? 36 : 22, p2 ? 0.96 : 0.85);
  ctx.fillStyle = p2 ? '#ffffff' : '#e6f2ff';
  ctx.fillRect(3, -34, 5.5, 22);
  ctx.fillRect(-1, -25, 13.5, 4);

  // Phase 2: fractured helm revealing the echo of a crying child inside
  if (p2 || move === 'childWail') {
    const wail = move === 'childWail' ? 1 : 0;
    ctx.strokeStyle = 'rgba(20, 24, 34, 0.88)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-11, -50);
    ctx.lineTo(-2, -39);
    ctx.lineTo(-8, -28);
    ctx.lineTo(0, -16);
    ctx.stroke();
    drawGlow(ctx, 'ivory', -4, -33, 24 + wail * 16, 0.62 + wail * 0.36 + Math.sin(time * 5.2) * 0.1);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.65 + wail * 0.35})`;
    ctx.beginPath();
    ctx.ellipse(-4, -33, 5.6, 8.2, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(30, 34, 46, 0.82)';
    ctx.beginPath();
    ctx.arc(-6, -36, 1.25, 0, Math.PI * 2);
    ctx.arc(-2, -36, 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 34, 46, 0.78)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-4, -29, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    drawCordycepsStalks(ctx, 4, -56, 3, 28, time, 5, 1, 6);
  }
  ctx.restore(); // end helm

  // Near-side tiered gothic pauldron with rivets & pale stalks
  ctx.save();
  ctx.translate(25, -36 - shoulderCounterBob * 0.7);
  ctx.rotate(0.06 + (windup ? -0.22 : activeAtk ? 0.16 : 0));
  ctx.fillStyle = flash ? '#fff' : '#dce6f5';
  ctx.strokeStyle = flash ? '#fff' : '#ffffff';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-6, -13);
  ctx.quadraticCurveTo(30, -24, 30, 14);
  ctx.lineTo(12, 22);
  ctx.lineTo(-4, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Second overlapping lower pauldron lame
  ctx.fillStyle = flash ? '#fff' : '#9fb0cc';
  ctx.beginPath();
  ctx.moveTo(-2, 6);
  ctx.quadraticCurveTo(28, 2, 28, 20);
  ctx.lineTo(8, 26);
  ctx.lineTo(-4, 17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (!flash) {
    ctx.fillStyle = p2 ? '#ffffff' : '#f4f8ff';
    ctx.beginPath();
    ctx.arc(8, -2, 1.8, 0, Math.PI * 2);
    ctx.arc(19, 4, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p2) {
    drawCordycepsStalks(ctx, 14, -14, 2, 24, time, 11, 0.85, 5);
  }
  ctx.restore();

  // Colossal Bell-Hammer with Seed of Life emblem & articulated gauntlet grip
  let targetHammer = boss.hammerAngle ?? (windup ? -1.45 : -0.4);
  if (move === 'sporeCall') targetHammer = boss.moveStage === 'windup' ? -2.42 : -2.62;
  if (move === 'grandCarillon') targetHammer = boss.moveStage === 'windup' ? -1.85 : 1.28;
  ctx.save();
  ctx.translate(18, -14);
  ctx.rotate(targetHammer);

  // Linked 2.5D chain hanging from lower haft
  ctx.strokeStyle = '#6f7c96';
  ctx.lineWidth = 2.1;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(-4, 26 + i * 8, 2.5, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Long engraved silver haft
  ctx.fillStyle = flash ? '#fff' : '#434b5f';
  ctx.strokeStyle = flash ? '#fff' : '#e6eefc';
  ctx.lineWidth = 1.8;
  ctx.fillRect(-6, -128, 12, 174);
  ctx.strokeRect(-6, -128, 12, 174);

  // Gauntleted hand clasping the haft
  ctx.fillStyle = flash ? '#fff' : '#bcc8df';
  ctx.strokeStyle = flash ? '#fff' : '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-9, -12, 18, 14, 4);
  ctx.fill();
  ctx.stroke();

  // Secondary gauntlet supporting further up the haft
  ctx.fillStyle = flash ? '#fff' : '#8594b0';
  ctx.beginPath();
  ctx.roundRect(-8, -42, 16, 12, 3);
  ctx.fill();
  ctx.stroke();

  // Massive Cathedral Bell Hammerhead with flared lip
  ctx.translate(0, -122);
  if (p2) {
    drawGlow(ctx, 'ivory', 0, -2, 68, 0.36 + Math.sin(time * 4.2) * 0.1);
  }
  const hGrad = ctx.createLinearGradient(-38, -26, 38, 26);
  hGrad.addColorStop(0, flash ? '#fff' : '#3d465b');
  hGrad.addColorStop(0.32, flash ? '#fff' : '#f4f8ff');
  hGrad.addColorStop(0.68, flash ? '#fff' : '#96a5c2');
  hGrad.addColorStop(1, flash ? '#fff' : '#252b3b');
  ctx.fillStyle = hGrad;
  ctx.beginPath();
  ctx.moveTo(-22, -28);
  ctx.quadraticCurveTo(0, -37, 22, -28);
  ctx.lineTo(39, 17);
  ctx.quadraticCurveTo(0, 34, -39, 17);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = p2 ? '#ffffff' : '#f4f8ff';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Bell clapper rim lip under the bell
  ctx.strokeStyle = p2 ? '#ffffff' : '#c8d6ef';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.quadraticCurveTo(0, 34, 34, 21);
  ctx.moveTo(-34, 21);
  ctx.quadraticCurveTo(0, 37, 34, 21);
  ctx.stroke();

  // Seed of Life relief stamped right onto the Bell Hammerhead
  drawSeedOfLife(ctx, 0, -2, 14.5, '#ffffff', 1.6, p2 ? time * 0.25 : 0, 0.98);

  ctx.restore(); // end hammer
  ctx.restore(); // end upper body pivot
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
  drawGlow: DrawGlowFn,
  killed = false
): void {
  if (killed) {
    ctx.save();
    ctx.translate(x, y);
    // Torn silver wings splayed flat & motionless on the stone floor
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 12, -8);
      ctx.rotate(side * 0.14);
      ctx.fillStyle = 'rgba(84, 92, 114, 0.72)';
      ctx.strokeStyle = 'rgba(176, 186, 208, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(side * 24, -14, side * 42, -4);
      ctx.lineTo(side * 34, 6);
      ctx.lineTo(side * 6, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // Folded crumpled silver-slate mantle resting motionless
    ctx.fillStyle = '#2b3144';
    ctx.strokeStyle = '#9aa6c0';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-6, -10, 34, 12, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8b96ae';
    ctx.beginPath();
    ctx.moveTo(-36, -6);
    ctx.quadraticCurveTo(-10, -24, 24, -10);
    ctx.lineTo(28, -2);
    ctx.lineTo(-34, -2);
    ctx.closePath();
    ctx.fill();
    // Slashed cracked empty bell-hood resting beside robe (no face glow)
    ctx.fillStyle = '#b4bfd6';
    ctx.strokeStyle = '#232838';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(28, -11, 12, Math.PI * 0.9, Math.PI * 2.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Deep diagonal sword cleave scar & wilted fungal stalks
    ctx.strokeStyle = '#18141c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, -18);
    ctx.lineTo(36, -6);
    ctx.stroke();
    // Dropped silent small silver hand-bell beside him
    ctx.fillStyle = '#c8d0e0';
    ctx.strokeStyle = '#626c84';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-48, -4);
    ctx.quadraticCurveTo(-42, -13, -36, -4);
    ctx.lineTo(-34, 0);
    ctx.lineTo(-50, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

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
