import type { CrumbleRuntimeState, HouseDeco, NpcDef, Platform, PropDeco, RoomDef } from '../types';
import type { DrawGlowFn, RenderState } from './types';

type Ctx = CanvasRenderingContext2D;

/** Subtle red volumetric god-ray shafts cast from crimson vein crystals in cave ceilings */
function drawRedVeinShafts(
  ctx: Ctx,
  w: number,
  h: number,
  cameraX: number,
  time: number,
  density: number,
  alphaScale = 1
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const count = Math.max(2, Math.round(density));
  for (let i = 0; i < count; i++) {
    const seed = i * 1.73 + 0.4;
    const baseFrac = (i + 0.35 + Math.sin(seed * 4.1) * 0.14) / count;
    const rx = ((((baseFrac - cameraX * 0.00014) % 1) + 1) % 1) * w;
    const rw = 42 + (i % 3) * 26;
    const pulse = 0.72 + Math.sin(time * (0.65 + i * 0.13) + seed) * 0.28;
    const alpha = (0.045 + (i % 2) * 0.022) * pulse * alphaScale;
    const angle = 0.16 + ((i % 3) - 1) * 0.09 + Math.sin(time * 0.25 + seed) * 0.02;

    ctx.save();
    ctx.translate(rx, -10);
    ctx.rotate(angle);
    const rg = ctx.createLinearGradient(0, 0, 0, h * 0.92);
    rg.addColorStop(0, `rgba(255, 86, 102, ${alpha * 1.35})`);
    rg.addColorStop(0.32, `rgba(218, 44, 68, ${alpha * 0.78})`);
    rg.addColorStop(0.76, `rgba(164, 24, 48, ${alpha * 0.22})`);
    rg.addColorStop(1, 'rgba(120, 14, 34, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(-rw * 0.5, 0, rw, h * 0.92);
    ctx.restore();

    // Small glowing crimson vein crystal peeking from the fissure where the ray starts
    const cx = rx;
    const cy = 18 + (i % 3) * 14;
    const glowR = 36 + pulse * 14;
    const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, glowR);
    cg.addColorStop(0, `rgba(255, 118, 128, ${0.42 * alphaScale * pulse})`);
    cg.addColorStop(0.45, `rgba(208, 36, 62, ${0.18 * alphaScale * pulse})`);
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.fillRect(cx - glowR, cy - glowR, glowR * 2, glowR * 2);

    ctx.fillStyle = '#c82b44';
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - 10);
    ctx.lineTo(cx + 2, cy + 12);
    ctx.lineTo(cx + 8, cy - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff98a4';
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy - 8);
    ctx.lineTo(cx + 1, cy + 6);
    ctx.lineTo(cx + 3, cy - 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Draw subtle crimson vein god-rays over emerald cenote parkour caverns too */
export function drawCenoteCrimsonRays(
  ctx: Ctx,
  w: number,
  h: number,
  state: RenderState
): void {
  if (state.room.id !== 'cenote_canales_altos' && state.room.id !== 'cenote_gruta_verde') return;
  drawRedVeinShafts(ctx, w, h, state.cameraX, state.time, 4, 0.92);
}

/** Subterranean karst cave backdrop with vaulted rock ceiling, stalactites, fissure light & crimson vein crystal rays (NO sun/moon!) */
export function drawBambooBackdrop(
  ctx: Ctx,
  w: number,
  h: number,
  state: RenderState
): boolean {
  const biome = state.room.biome;
  if (biome !== 'bambooForest' && biome !== 'bambooCity') return false;
  const isCity = biome === 'bambooCity';
  const t = state.time;

  // Deep subterranean jade-slate cavern wall wash
  const cave = ctx.createLinearGradient(0, 0, 0, h);
  if (isCity) {
    cave.addColorStop(0, '#091114');
    cave.addColorStop(0.18, '#102024');
    cave.addColorStop(0.54, '#1a3334');
    cave.addColorStop(0.84, '#243c38');
    cave.addColorStop(1, '#121d1b');
  } else {
    cave.addColorStop(0, '#060f11');
    cave.addColorStop(0.2, '#0d1f20');
    cave.addColorStop(0.58, '#15312e');
    cave.addColorStop(0.86, '#1f3e35');
    cave.addColorStop(1, '#0d1a17');
  }
  ctx.fillStyle = cave;
  ctx.fillRect(0, 0, w, h);

  // Subtle distant karst limestone archways framing the underground hall
  ctx.fillStyle = isCity ? 'rgba(13, 24, 26, 0.72)' : 'rgba(9, 20, 20, 0.78)';
  const archSpan = 460;
  const archOff = -((state.cameraX * 0.08) % archSpan);
  for (let ax = archOff - archSpan; ax < w + archSpan; ax += archSpan) {
    const pillarW = 58;
    ctx.fillRect(ax - pillarW * 0.5, 0, pillarW, h);
    // Faint vertical rock strata shading on distant cave pillars
    ctx.fillStyle = 'rgba(72, 128, 114, 0.08)';
    ctx.fillRect(ax - pillarW * 0.25, 0, 12, h);
    ctx.fillStyle = isCity ? 'rgba(13, 24, 26, 0.72)' : 'rgba(9, 20, 20, 0.78)';
    // Overhead limestone vault rib connecting pillars
    ctx.beginPath();
    ctx.moveTo(ax, 0);
    ctx.lineTo(ax + archSpan, 0);
    ctx.lineTo(ax + archSpan, 130);
    ctx.quadraticCurveTo(ax + archSpan * 0.5, 42, ax, 130);
    ctx.closePath();
    ctx.fill();
  }

  // Far misty underground ridge / subterranean terrace silhouettes
  ctx.fillStyle = isCity ? 'rgba(18, 36, 36, 0.65)' : 'rgba(12, 30, 28, 0.7)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 60; x += 60) {
    const wx = x + state.cameraX * 0.05;
    const ridge = h * 0.58 + Math.sin(wx * 0.0028) * 52 + Math.cos(wx * 0.0069) * 22;
    ctx.lineTo(x, ridge);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Natural cool emerald-ivory light fissures filtering down from high cavern cracks
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const fissures = isCity ? [0.22, 0.52, 0.79] : [0.18, 0.44, 0.72, 0.91];
  for (let i = 0; i < fissures.length; i++) {
    const fx = ((((fissures[i] - state.cameraX * 0.00012) % 1) + 1) % 1) * w;
    const fw = 54 + (i % 2) * 34;
    const pulse = 0.8 + Math.sin(t * 0.5 + i * 2.1) * 0.2;
    ctx.save();
    ctx.translate(fx, -12);
    ctx.rotate(0.11 + (i % 2 === 0 ? -0.05 : 0.04));
    const fg = ctx.createLinearGradient(0, 0, 0, h * 0.95);
    fg.addColorStop(0, `rgba(196, 240, 224, ${0.11 * pulse})`);
    fg.addColorStop(0.45, `rgba(116, 198, 174, ${0.06 * pulse})`);
    fg.addColorStop(1, 'rgba(72, 148, 128, 0)');
    ctx.fillStyle = fg;
    ctx.fillRect(-fw * 0.5, 0, fw, h * 0.95);
    ctx.restore();
  }
  ctx.restore();

  // Subtle crimson vein crystal god-rays alongside natural fissure illumination
  drawRedVeinShafts(ctx, w, h, state.cameraX, t, isCity ? 3 : 4, isCity ? 0.78 : 0.95);

  // Two parallax layers of swaying giant cavern bamboo stalks (reaching up into cave mist)
  const layers = [
    { parallax: 0.14, spacing: 112, width: 10, color: 'rgba(18, 48, 38, 0.64)', leaf: 'rgba(42, 98, 70, 0.5)' },
    { parallax: 0.27, spacing: 148, width: 15, color: 'rgba(26, 66, 48, 0.74)', leaf: 'rgba(64, 128, 86, 0.54)' },
  ];
  for (const layer of layers) {
    const offset = -((state.cameraX * layer.parallax) % layer.spacing);
    for (let sx = offset - layer.spacing; sx < w + layer.spacing; sx += layer.spacing) {
      const idx = Math.round((sx + state.cameraX * layer.parallax) / layer.spacing);
      const sway = Math.sin(t * 0.85 + idx * 1.7) * 9;
      const stalkX = sx + Math.sin(idx * 4.3) * 26;
      ctx.strokeStyle = layer.color;
      ctx.lineWidth = layer.width;
      ctx.beginPath();
      ctx.moveTo(stalkX, h);
      ctx.quadraticCurveTo(stalkX + sway * 0.4, h * 0.5, stalkX + sway, 0);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(130, 196, 136, 0.22)';
      ctx.lineWidth = 2;
      for (let ny = h - 70; ny > 54; ny -= 78) {
        const frac = 1 - ny / h;
        const nx = stalkX + sway * frac * frac;
        ctx.beginPath();
        ctx.moveTo(nx - layer.width * 0.58, ny);
        ctx.lineTo(nx + layer.width * 0.58, ny);
        ctx.stroke();
      }
      ctx.fillStyle = layer.leaf;
      const lx = stalkX + sway * 0.6;
      const ly = h * (0.24 + ((Math.abs(idx) * 37) % 34) / 100);
      for (let l = -1; l <= 1; l++) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(l * 0.55 + Math.sin(t * 1.3 + idx) * 0.08);
        ctx.beginPath();
        ctx.ellipse(24, 0, 26, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // Far cozy city silhouettes (lantern windows peeking behind mist in bambooCity)
  if (isCity) {
    const houseSpacing = 220;
    const hOff = -((state.cameraX * 0.22) % houseSpacing);
    for (let hx = hOff - houseSpacing; hx < w + houseSpacing; hx += houseSpacing) {
      const idx = Math.round((hx + state.cameraX * 0.22) / houseSpacing);
      const bh = 95 + (Math.abs(idx * 53) % 62);
      const by = h * 0.78;
      ctx.fillStyle = 'rgba(16, 28, 28, 0.76)';
      ctx.fillRect(hx + 24, by - bh, 118, bh);
      // Distant curved roof silhouette
      ctx.beginPath();
      ctx.moveTo(hx + 8, by - bh + 4);
      ctx.quadraticCurveTo(hx + 83, by - bh - 34, hx + 158, by - bh + 4);
      ctx.closePath();
      ctx.fill();
      // Warm glowing distant shoji pinpricks
      ctx.fillStyle = `rgba(255, 206, 128, ${0.28 + Math.sin(t * 1.8 + idx) * 0.06})`;
      ctx.fillRect(hx + 46, by - bh + 22, 18, 24);
      ctx.fillRect(hx + 88, by - bh + 22, 18, 24);
      ctx.fillRect(hx + 46, by - bh + 56, 18, 22);
    }
  }

  // Heavy underground karst ceiling overhang + layered stalactites & dangling roots
  const ceilGrad = ctx.createLinearGradient(0, 0, 0, 124);
  ceilGrad.addColorStop(0, '#070b0d');
  ceilGrad.addColorStop(0.6, '#101d1d');
  ceilGrad.addColorStop(1, 'rgba(16, 29, 29, 0)');
  ctx.fillStyle = ceilGrad;
  ctx.fillRect(0, 0, w, 124);

  const stalSpacing = 68;
  const sOff = -((state.cameraX * 0.34) % stalSpacing);
  ctx.fillStyle = '#0c1618';
  ctx.beginPath();
  ctx.moveTo(-stalSpacing, 0);
  for (let sx = sOff - stalSpacing; sx < w + stalSpacing * 2; sx += stalSpacing) {
    const idx = Math.round((sx + state.cameraX * 0.34) / stalSpacing);
    const len = 34 + (Math.abs(idx * 41) % 58);
    const baseY = 18 + (Math.abs(idx * 17) % 16);
    ctx.lineTo(sx - 20, baseY);
    ctx.lineTo(sx, baseY + len);
    ctx.lineTo(sx + 22, baseY);
  }
  ctx.lineTo(w + stalSpacing * 2, 0);
  ctx.closePath();
  ctx.fill();

  // Drifting bamboo leaves, cavern fireflies & soft pink blossoms (in city/forest)
  for (let i = 0; i < 26; i++) {
    const px = (((i * 197 - t * (16 + (i % 5) * 6) - state.cameraX * 0.25) % (w + 80)) + w + 80) % (w + 80) - 40;
    const py = (((i * 113 + t * (11 + (i % 4) * 5)) % (h + 60)) + h + 60) % (h + 60) - 30;
    if (i % 5 === 0) {
      // Soft glowing cave firefly / crimson ember speck
      const glow = 0.35 + Math.sin(t * 3.1 + i * 1.9) * 0.25;
      ctx.fillStyle = i % 10 === 0 ? `rgba(255, 118, 128, ${glow})` : `rgba(255, 224, 152, ${glow})`;
      ctx.beginPath();
      ctx.arc(px, py, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * 1.15 + i * 0.8);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 198, 210, 0.52)' : 'rgba(138, 210, 142, 0.44)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Gentle warm/emerald mist hugging the cavern floor
  const mist = ctx.createLinearGradient(0, h * 0.72, 0, h);
  mist.addColorStop(0, 'rgba(180,224,200,0)');
  mist.addColorStop(1, isCity ? 'rgba(232,196,138,0.14)' : 'rgba(98,176,150,0.15)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, h * 0.72, w, h * 0.28);

  return true;
}

/** Draw Japanese & emerald cenote platform surfaces, stilts, and crumbling states */
export function drawBambooPlatform(
  ctx: Ctx,
  p: Platform,
  time: number,
  crumbleState?: CrumbleRuntimeState,
  room?: Pick<RoomDef, 'waterZones'>
): boolean {
  if (
    p.kind !== 'mossystone' &&
    p.kind !== 'bamboobridge' &&
    p.kind !== 'japanesewood' &&
    p.kind !== 'tatamistone'
  ) {
    return false;
  }

  // Grounded cedar / bamboo support stilts extending cleanly downward to supportsToY
  if (typeof p.supportsToY === 'number' && p.supportsToY > p.y + p.h) {
    const isBamboo = p.kind === 'bamboobridge';
    const postColor = isBamboo ? '#4d7c4c' : '#583824';
    const edgeColor = isBamboo ? '#1d2d1d' : '#26170e';
    const posts: number[] =
      p.w <= 150
        ? [p.x + 18, p.x + p.w - 18]
        : [p.x + 22, p.x + p.w * 0.5, p.x + p.w - 22];

    ctx.save();
    for (const px of posts) {
      ctx.fillStyle = postColor;
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 1.4;
      ctx.fillRect(px - 5, p.y + p.h - 2, 10, p.supportsToY - (p.y + p.h) + 4);
      ctx.strokeRect(px - 5, p.y + p.h - 2, 10, p.supportsToY - (p.y + p.h) + 4);
      // Rope binding / stone foot collar
      ctx.fillStyle = isBamboo ? '#a4804e' : '#3a423e';
      ctx.fillRect(px - 7, p.supportsToY - 12, 14, 12);
      ctx.fillRect(px - 6, p.y + p.h + 4, 12, 5);
    }
    // Subtle diagonal bracing beneath wide elevated wood balconies
    if (posts.length >= 2) {
      ctx.strokeStyle = postColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(posts[0], p.y + p.h + 42);
      ctx.lineTo(posts[0] + 28, p.y + p.h);
      const last = posts[posts.length - 1];
      ctx.moveTo(last, p.y + p.h + 42);
      ctx.lineTo(last - 28, p.y + p.h);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Handle dynamic crumbling mossy ledges
  let ox = 0;
  let oy = 0;
  if (p.crumble && crumbleState) {
    if (crumbleState.stage === 'gone') {
      const pulse = 0.25 + Math.sin(time * 6 + p.x) * 0.14;
      ctx.save();
      ctx.strokeStyle = `rgba(128, 224, 158, ${pulse})`;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([7, 6]);
      ctx.strokeRect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
      ctx.restore();
      return true;
    }
    if (crumbleState.stage === 'shaking') {
      ox = Math.sin(time * 58 + p.x) * 3.2;
      oy = Math.cos(time * 67 + p.y) * 1.8;
    }
  }

  ctx.save();
  ctx.translate(ox, oy);

  if (p.kind === 'mossystone') {
    const g = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
    g.addColorStop(0, p.crumble ? '#45614f' : '#3a5448');
    g.addColorStop(0.25, p.crumble ? '#303b35' : '#2b3a36');
    g.addColorStop(1, '#182120');
    ctx.fillStyle = g;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.strokeStyle = p.crumble && crumbleState?.stage === 'shaking' ? '#e6b87c' : '#111716';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
    // Lush emerald moss cap
    ctx.fillStyle = p.crumble ? '#69b879' : '#53a66f';
    ctx.fillRect(p.x, p.y, p.w, Math.min(8, p.h));
    ctx.fillStyle = p.crumble ? '#a4e8ac' : '#84d896';
    for (let mx = p.x + 8; mx < p.x + p.w - 8; mx += 22) {
      const tuft = 3 + Math.sin(mx * 0.13) * 2;
      ctx.beginPath();
      ctx.ellipse(mx, p.y + 2, 10, tuft, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distinct fracture fault lines on crumbling ledges
    if (p.crumble) {
      ctx.strokeStyle = crumbleState?.stage === 'shaking' ? 'rgba(255, 214, 138, 0.78)' : 'rgba(14, 22, 18, 0.72)';
      ctx.lineWidth = crumbleState?.stage === 'shaking' ? 2.2 : 1.7;
      for (let bx = p.x + 24; bx < p.x + p.w - 16; bx += 36) {
        ctx.beginPath();
        ctx.moveTo(bx, p.y + 2);
        ctx.lineTo(bx - 5, p.y + p.h * 0.48);
        ctx.lineTo(bx + 6, p.y + p.h - 2);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
      for (let bx = p.x + 36; bx < p.x + p.w; bx += 54) {
        ctx.beginPath();
        ctx.moveTo(bx, p.y + 8);
        ctx.lineTo(bx, p.y + p.h);
        ctx.stroke();
      }
    }
    ctx.restore();
    return true;
  }

  if (p.kind === 'bamboobridge') {
    ctx.fillStyle = '#6da665';
    ctx.strokeStyle = '#1b2c19';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(210,248,176,0.36)';
    ctx.fillRect(p.x + 4, p.y + 3, p.w - 8, 4);
    for (let sx = p.x + 24; sx < p.x + p.w - 10; sx += 34) {
      ctx.fillStyle = '#9c7848';
      ctx.fillRect(sx, p.y, 4, p.h);
    }
    const plankBottom = p.y + p.h;
    // A plank resting right on a pool is a raft: bamboo pontoon logs float on the surface
    // instead of dangling roots into the water. Only when nothing grounds it (no supportsToY).
    const pontoon = room?.waterZones?.find(
      (wz) =>
        wz.x + 8 < p.x + p.w && wz.x + wz.w - 8 > p.x && wz.y >= plankBottom - 4 && wz.y <= plankBottom + 40
    );
    if (pontoon) {
      const floats = p.w <= 150 ? [p.x + 34, p.x + p.w - 34] : [p.x + 40, p.x + p.w * 0.5, p.x + p.w - 40];
      for (const fx of floats) {
        ctx.strokeStyle = '#3f6f3c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(fx, plankBottom - 2);
        ctx.lineTo(fx, pontoon.y - 3);
        ctx.stroke();
        ctx.fillStyle = '#7db06a';
        ctx.strokeStyle = '#24381f';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(fx, pontoon.y + 1, 26, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#9c7848';
        ctx.fillRect(fx - 12, pontoon.y - 4, 3, 10);
        ctx.fillRect(fx + 9, pontoon.y - 4, 3, 10);
      }
    } else {
      ctx.strokeStyle = 'rgba(84,166,104,0.52)';
      ctx.lineWidth = 2;
      for (let vx = p.x + 22; vx < p.x + p.w - 18; vx += 64) {
        const sway = Math.sin(time * 2.2 + vx * 0.04) * 4;
        ctx.beginPath();
        ctx.moveTo(vx, p.y + p.h);
        ctx.quadraticCurveTo(vx + sway, p.y + p.h + 14, vx + sway * 1.4, p.y + p.h + 24);
        ctx.stroke();
      }
    }
    ctx.restore();
    return true;
  }

  if (p.kind === 'japanesewood') {
    const wg = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
    wg.addColorStop(0, '#966242');
    wg.addColorStop(1, '#4f301e');
    ctx.fillStyle = wg;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.strokeStyle = '#25150c';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = 'rgba(242,194,114,0.24)';
    ctx.fillRect(p.x, p.y, p.w, 3);
    // Low balcony rail notches on one-way balconies
    if (p.oneWay) {
      ctx.strokeStyle = '#633c25';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(p.x + 4, p.y - 12);
      ctx.lineTo(p.x + p.w - 4, p.y - 12);
      for (let rx = p.x + 12; rx < p.x + p.w - 6; rx += 34) {
        ctx.moveTo(rx, p.y);
        ctx.lineTo(rx, p.y - 12);
      }
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  // tatamistone — warm honed Japanese courtyard stone
  const tg = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
  tg.addColorStop(0, '#5a625c');
  tg.addColorStop(0.22, '#3d4542');
  tg.addColorStop(1, '#232927');
  ctx.fillStyle = tg;
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.strokeStyle = '#181d1c';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = 'rgba(235,232,216,0.22)';
  ctx.fillRect(p.x, p.y, p.w, 3);
  ctx.strokeStyle = 'rgba(0,0,0,0.26)';
  for (let x = p.x + 64; x < p.x + p.w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, p.y + 3);
    ctx.lineTo(x, p.y + Math.min(p.h, 36));
    ctx.stroke();
  }
  ctx.restore();
  return true;
}

/** Elastic bamboo spring drum bounce pads for Act 2 parkour */
export function drawBambooBouncePads(
  ctx: Ctx,
  state: RenderState,
  drawGlow: DrawGlowFn
): void {
  const pads = state.room.bouncePads;
  if (!pads || pads.length === 0) return;

  for (const pad of pads) {
    const compress = state.bounceStates?.[pad.id]?.compress ?? 0;
    const bounceDip = compress * 12;
    const cx = pad.x + pad.w * 0.5;
    const topY = pad.y + bounceDip;
    const baseY = pad.y + 22;

    ctx.save();
    if (pad.kind === 'lunarWire') {
      // Ornate bolted stone-and-brass tension bollards, coiled copper dampers, and vibrating standing-wave harmonic wire
      const vib = compress > 0.01 ? Math.sin(state.time * 58) * compress * 12 : Math.sin(state.time * 5.2 + pad.x) * 1.4;
      const wireY = pad.y + 8 + bounceDip;
      drawGlow(ctx, 'silver', cx, wireY, 72 + compress * 40, 0.32 + compress * 0.36);

      // Left & right bolted basalt & riveted brass tension bollards + coiled springs
      for (const side of [-1, 1] as const) {
        const bx = side < 0 ? pad.x - 5 : pad.x + pad.w - 9;
        const springX = side < 0 ? pad.x + 9 : pad.x + pad.w - 15;
        ctx.fillStyle = '#1b2232';
        ctx.strokeStyle = '#df9e5a';
        ctx.lineWidth = 2;
        ctx.fillRect(bx, pad.y - 1, 14, 22);
        ctx.strokeRect(bx, pad.y - 1, 14, 22);
        // Brass top acorn finial & mounting flange
        ctx.fillStyle = '#c98c52';
        ctx.beginPath();
        ctx.arc(bx + 7, pad.y - 2, 4.2, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(bx - 2, pad.y + 18, 18, 4);

        // Coiled copper damper spring
        ctx.strokeStyle = '#e3b06b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let k = 0; k <= 3; k++) {
          const sx = springX + k * 2;
          const sy = pad.y + 6 + (k % 2 === 0 ? 0 : 7);
          if (k === 0) ctx.moveTo(sx, pad.y + 9);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }

      // Outer luminous harmonic standing-wave aura (3-node sine shimmer)
      ctx.strokeStyle = 'rgba(138, 224, 255, 0.45)';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(pad.x + 12, pad.y + 10);
      ctx.quadraticCurveTo(cx, wireY + vib, pad.x + pad.w - 12, pad.y + 10);
      ctx.stroke();

      // Secondary braided silver filament + core taut cord
      ctx.strokeStyle = 'rgba(182, 236, 255, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      const segs = 10;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const sx = pad.x + 12 + u * (pad.w - 24);
        const sag = 4 * u * (1 - u) * (wireY + vib - (pad.y + 10));
        const wave = Math.sin(u * Math.PI * 3) * (1.8 + compress * 6) * Math.sin(state.time * 24);
        if (i === 0) ctx.moveTo(sx, pad.y + 10);
        else ctx.lineTo(sx, pad.y + 10 + sag + wave);
      }
      ctx.stroke();

      ctx.strokeStyle = '#f2f9ff';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pad.x + 12, pad.y + 10);
      ctx.quadraticCurveTo(cx, wireY + vib, pad.x + pad.w - 12, pad.y + 10);
      ctx.stroke();

      // Harmonic glowing pitch nodes + central brass fret clasp & upward chevron cue
      for (const u of [0.25, 0.5, 0.75]) {
        const nx = pad.x + 12 + u * (pad.w - 24);
        const ny = (1 - u) * (1 - u) * (pad.y + 10) + 2 * (1 - u) * u * (wireY + vib) + u * u * (pad.y + 10);
        ctx.fillStyle = u === 0.5 ? '#df9e5a' : '#bfeaff';
        ctx.beginPath();
        ctx.arc(nx, ny, u === 0.5 ? 4.4 : 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      const glowA = 0.65 + Math.sin(state.time * 4.5 + pad.x) * 0.25;
      ctx.strokeStyle = `rgba(218, 244, 255, ${glowA})`;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(cx - 8, wireY - 9);
      ctx.lineTo(cx, wireY - 15);
      ctx.lineTo(cx + 8, wireY - 9);
      ctx.stroke();

      ctx.restore();
      continue;
    }

    drawGlow(ctx, 'silver', cx, pad.y + 4, 48 + compress * 26, 0.24 + compress * 0.28);

    // Side coiled hemp tension anchors
    ctx.strokeStyle = '#8b6a3e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pad.x + 8, topY + 6);
    ctx.lineTo(pad.x + 4, baseY);
    ctx.moveTo(pad.x + pad.w - 8, topY + 6);
    ctx.lineTo(pad.x + pad.w - 4, baseY);
    ctx.stroke();

    // Base stone plinth
    ctx.fillStyle = '#2d3b36';
    ctx.fillRect(pad.x + 2, baseY - 4, pad.w - 4, 8);

    // Curved jade-gold elastic bamboo drum cushion
    const drumG = ctx.createLinearGradient(0, topY - 4, 0, baseY - 4);
    drumG.addColorStop(0, '#9ef0b2');
    drumG.addColorStop(0.45, '#4da36d');
    drumG.addColorStop(1, '#26593a');
    ctx.fillStyle = drumG;
    ctx.strokeStyle = '#183322';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(pad.x, topY, pad.w, Math.max(8, 16 - bounceDip * 0.5), 7);
    ctx.fill();
    ctx.stroke();

    // Subtle upward chevron emblem etched onto the pad
    const glowA = 0.65 + Math.sin(state.time * 4.2 + pad.x) * 0.25;
    ctx.strokeStyle = `rgba(232, 255, 224, ${glowA})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 10, topY + 9);
    ctx.lineTo(cx, topY + 3);
    ctx.lineTo(cx + 10, topY + 9);
    ctx.stroke();

    ctx.restore();
  }
}

/** Curved Japanese tiled roof helper (kawara eaves!) */
function drawKawaraRoof(ctx: Ctx, cx: number, y: number, w: number, h: number, accent = '#e0a960'): void {
  const half = w * 0.5;
  const rg = ctx.createLinearGradient(0, y - h, 0, y + 6);
  rg.addColorStop(0, '#2c3742');
  rg.addColorStop(0.65, '#1b222a');
  rg.addColorStop(1, '#10141a');
  ctx.fillStyle = rg;
  ctx.strokeStyle = '#0c0f14';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - half - 22, y + 8);
  ctx.quadraticCurveTo(cx - half * 0.55, y - h * 0.25, cx - half * 0.22, y - h);
  ctx.lineTo(cx + half * 0.22, y - h);
  ctx.quadraticCurveTo(cx + half * 0.55, y - h * 0.25, cx + half + 22, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - half * 0.26, y - h);
  ctx.lineTo(cx + half * 0.26, y - h);
  ctx.stroke();
}

/** Draw Japanese town houses & grand Sanmon gatehouse */
export function drawJapaneseHouse(ctx: Ctx, house: HouseDeco, time: number, drawGlow: DrawGlowFn): boolean {
  const v = house.variant;
  if (
    v !== 'jpGatehouse' &&
    v !== 'jpTeahouse' &&
    v !== 'jpMachiya' &&
    v !== 'jpPagoda' &&
    v !== 'jpWorkshop'
  ) {
    return false;
  }

  const cx = house.x + house.w * 0.5;
  const baseY = house.y;
  const bodyH = house.h * 0.62;

  ctx.save();
  if (v === 'jpPagoda') {
    const tiers = 3;
    const tierH = house.h / 3.4;
    for (let i = 0; i < tiers; i++) {
      const tw = house.w * (0.86 - i * 0.19);
      const ty = baseY - i * tierH;
      ctx.fillStyle = '#382722';
      ctx.fillRect(cx - tw * 0.42, ty - tierH * 0.72, tw * 0.84, tierH * 0.72);
      if (house.hasWarmLight) {
        drawGlow(ctx, 'amber', cx, ty - tierH * 0.36, tw * 0.65, 0.38);
        ctx.fillStyle = 'rgba(255,212,138,0.78)';
        ctx.fillRect(cx - tw * 0.28, ty - tierH * 0.58, tw * 0.56, tierH * 0.38);
        // Lattice grid
        ctx.strokeStyle = '#3d251a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx, ty - tierH * 0.58);
        ctx.lineTo(cx, ty - tierH * 0.2);
        ctx.moveTo(cx - tw * 0.28, ty - tierH * 0.39);
        ctx.lineTo(cx + tw * 0.28, ty - tierH * 0.39);
        ctx.stroke();
      }
      drawKawaraRoof(ctx, cx, ty - tierH * 0.66, tw, tierH * 0.44);
    }
    const spireBase = baseY - tiers * tierH + tierH * 0.1;
    ctx.strokeStyle = '#e0a960';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, spireBase);
    ctx.lineTo(cx, spireBase - 54);
    ctx.stroke();
    // Small brass rings on pagoda finial
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.moveTo(cx - 7, spireBase - 14 - r * 11);
      ctx.lineTo(cx + 7, spireBase - 14 - r * 11);
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  if (v === 'jpGatehouse') {
    ctx.fillStyle = '#a4262b';
    ctx.fillRect(house.x + 28, baseY - 220, 42, 220);
    ctx.fillRect(house.x + house.w - 70, baseY - 220, 42, 220);
    ctx.fillStyle = '#292e30';
    ctx.fillRect(house.x + 20, baseY - 22, 58, 22);
    ctx.fillRect(house.x + house.w - 78, baseY - 22, 58, 22);
    ctx.fillStyle = '#2d1c16';
    ctx.fillRect(house.x + 12, baseY - 228, house.w - 24, 24);
    ctx.fillStyle = '#c83444';
    ctx.fillRect(house.x + 22, baseY - 196, house.w - 44, 16);
    for (const lx of [house.x + 110, house.x + house.w - 110]) {
      const sway = Math.sin(time * 2.1 + lx) * 3;
      ctx.strokeStyle = '#251812';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, baseY - 180);
      ctx.lineTo(lx + sway, baseY - 168);
      ctx.stroke();
      drawGlow(ctx, 'amber', lx + sway, baseY - 150, 72, 0.52);
      ctx.fillStyle = '#ffcb74';
      ctx.beginPath();
      ctx.ellipse(lx + sway, baseY - 150, 14, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#72231e';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    drawKawaraRoof(ctx, cx, baseY - 226, house.w + 30, 62);
    ctx.fillStyle = '#382520';
    ctx.fillRect(cx - 110, baseY - 318, 220, 48);
    ctx.fillStyle = 'rgba(255,214,142,0.68)';
    ctx.fillRect(cx - 72, baseY - 306, 144, 26);
    drawKawaraRoof(ctx, cx, baseY - 314, 340, 56);
    ctx.restore();
    return true;
  }

  // Standard Japanese Machiya / Teahouse / Workshop with timber framing
  const wallX = house.x + 20;
  const wallW = house.w - 40;
  ctx.fillStyle = v === 'jpTeahouse' ? '#3d2c24' : '#352a25';
  ctx.fillRect(wallX, baseY - bodyH, wallW, bodyH);
  // Stone foundation plinth
  ctx.fillStyle = '#3d4542';
  ctx.fillRect(wallX - 6, baseY - 14, wallW + 12, 14);
  // Timber corner columns
  ctx.fillStyle = '#241812';
  ctx.fillRect(wallX, baseY - bodyH, 9, bodyH);
  ctx.fillRect(wallX + wallW - 9, baseY - bodyH, 9, bodyH);

  if (house.hasWarmLight) {
    const winCount = v === 'jpTeahouse' ? 3 : 2;
    const winW = (wallW - 60) / winCount;
    for (let i = 0; i < winCount; i++) {
      const wx = wallX + 20 + i * (winW + 10);
      const wy = baseY - bodyH + 26;
      const wh = bodyH * 0.56;
      drawGlow(ctx, 'amber', wx + winW * 0.5, wy + wh * 0.5, 92, 0.36);
      ctx.fillStyle = 'rgba(255,214,144,0.82)';
      ctx.fillRect(wx, wy, winW, wh);
      ctx.strokeStyle = '#3d251a';
      ctx.lineWidth = 2;
      ctx.strokeRect(wx, wy, winW, wh);
      ctx.beginPath();
      ctx.moveTo(wx + winW * 0.5, wy);
      ctx.lineTo(wx + winW * 0.5, wy + wh);
      ctx.moveTo(wx, wy + wh * 0.5);
      ctx.lineTo(wx + winW, wy + wh * 0.5);
      ctx.stroke();
    }
  }

  if (v === 'jpTeahouse' || v === 'jpWorkshop') {
    const sway = Math.sin(time * 2.3 + house.x) * 3;
    const nc = v === 'jpTeahouse' ? '#244a5c' : '#8b3a2e';
    for (let n = 0; n < 3; n++) {
      const nx = cx - 42 + n * 30;
      ctx.fillStyle = nc;
      ctx.beginPath();
      ctx.moveTo(nx, baseY - 76);
      ctx.lineTo(nx + 24, baseY - 76);
      ctx.lineTo(nx + 24 + sway, baseY - 40);
      ctx.lineTo(nx + sway, baseY - 40);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(240, 224, 188, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(nx + 7 + sway * 0.4, baseY - 64, 10, 10);
    }
  }

  drawKawaraRoof(ctx, cx, baseY - bodyH + 6, house.w, house.h * 0.38);
  const lx = house.x + house.w - 42;
  const ly = baseY - bodyH + 34;
  ctx.strokeStyle = '#241812';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lx, baseY - bodyH + 6);
  ctx.lineTo(lx, ly - 12);
  ctx.stroke();
  drawGlow(ctx, 'amber', lx, ly, 48, 0.46);
  ctx.fillStyle = '#ffd080';
  ctx.beginPath();
  ctx.ellipse(lx, ly, 9, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  return true;
}

/** Draw Japanese & green cenote props (richly grounded, zero floating!) */
export function drawBambooProp(ctx: Ctx, prop: PropDeco, time: number, drawGlow: DrawGlowFn): boolean {
  const k = prop.kind;

  if (k === 'toriiGate') {
    ctx.strokeStyle = '#1d0d0e';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#bd2a2e';
    ctx.fillRect(-58, -172, 16, 172);
    ctx.fillRect(42, -172, 16, 172);
    ctx.fillStyle = '#292e30';
    ctx.fillRect(-62, -20, 24, 20);
    ctx.fillRect(38, -20, 24, 20);
    ctx.fillStyle = '#bd2a2e';
    ctx.fillRect(-76, -138, 152, 14);
    ctx.fillStyle = '#c83434';
    ctx.beginPath();
    ctx.moveTo(-90, -174);
    ctx.quadraticCurveTo(0, -162, 90, -174);
    ctx.lineTo(86, -158);
    ctx.quadraticCurveTo(0, -148, -86, -158);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a1e22';
    ctx.beginPath();
    ctx.moveTo(-92, -178);
    ctx.quadraticCurveTo(0, -166, 92, -178);
    ctx.lineTo(90, -172);
    ctx.quadraticCurveTo(0, -160, -90, -172);
    ctx.closePath();
    ctx.fill();
    return true;
  }

  if (k === 'stoneLantern') {
    drawGlow(ctx, 'amber', 0, -56, 82, 0.45 + Math.sin(time * 5 + prop.x) * 0.06);
    ctx.fillStyle = '#6c7570';
    ctx.fillRect(-16, -12, 32, 12);
    ctx.fillRect(-8, -46, 16, 34);
    ctx.fillRect(-18, -50, 36, 6);
    ctx.fillStyle = '#ffe09c';
    ctx.fillRect(-10, -68, 20, 18);
    ctx.strokeStyle = '#3c4240';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-10, -68, 20, 18);
    ctx.fillStyle = '#5a635e';
    ctx.beginPath();
    ctx.moveTo(-26, -68);
    ctx.lineTo(0, -88);
    ctx.lineTo(26, -68);
    ctx.closePath();
    ctx.fill();
    return true;
  }

  if (k === 'bambooGrove') {
    for (let i = -2; i <= 2; i++) {
      const sway = Math.sin(time * 1.1 + prop.x * 0.01 + i) * 7;
      const bx = i * 18;
      const h = 210 + (Math.abs(i) % 2) * 55;
      ctx.strokeStyle = i % 2 === 0 ? '#4d8a55' : '#65ab68';
      ctx.lineWidth = 9 - Math.abs(i);
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.quadraticCurveTo(bx + sway * 0.4, -h * 0.5, bx + sway, -h);
      ctx.stroke();
      ctx.fillStyle = 'rgba(138,214,142,0.72)';
      ctx.beginPath();
      ctx.ellipse(bx + sway + 16, -h + 24, 18, 5, 0.3, 0, Math.PI * 2);
      ctx.ellipse(bx + sway - 14, -h + 44, 16, 4.5, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    return true;
  }

  if (k === 'shishiOdoshi') {
    const cycle = (time * 0.7 + prop.x * 0.01) % 3.2;
    const tilt = cycle > 2.6 ? 0.52 * Math.sin(((cycle - 2.6) / 0.6) * Math.PI) : -0.18;
    ctx.fillStyle = '#4e5852';
    ctx.beginPath();
    ctx.ellipse(0, -10, 28, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5ebda8';
    ctx.beginPath();
    ctx.ellipse(0, -12, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#60422b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(0, -42);
    ctx.stroke();
    ctx.save();
    ctx.translate(0, -40);
    ctx.rotate(tilt);
    ctx.fillStyle = '#7bb86a';
    ctx.fillRect(-32, -5, 64, 10);
    ctx.restore();
    return true;
  }

  if (k === 'sakuraTree') {
    const sway = Math.sin(time * 0.8 + prop.x * 0.02) * 5;
    ctx.strokeStyle = '#462c28';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8, -70, 6, -135);
    ctx.stroke();
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(2, -98);
    ctx.lineTo(-42, -142);
    ctx.moveTo(4, -108);
    ctx.lineTo(48, -148);
    ctx.stroke();
    const puffs = [
      { x: -38 + sway, y: -152, r: 42 },
      { x: 10 + sway, y: -168, r: 50 },
      { x: 52 + sway, y: -146, r: 38 },
    ];
    for (const pf of puffs) {
      ctx.fillStyle = 'rgba(244,168,188,0.88)';
      ctx.beginPath();
      ctx.arc(pf.x, pf.y, pf.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,222,232,0.58)';
      ctx.beginPath();
      ctx.arc(pf.x - 10, pf.y - 12, pf.r * 0.56, 0, Math.PI * 2);
      ctx.fill();
    }
    return true;
  }

  if (k === 'lanternPole') {
    const h = prop.height ?? 310;
    ctx.fillStyle = '#38403c';
    ctx.fillRect(-12, -14, 24, 14);
    ctx.fillStyle = '#4f3220';
    ctx.fillRect(-6, -h, 12, h - 10);
    ctx.fillStyle = '#2d1c12';
    ctx.fillRect(-20, -h, 40, 8);
    ctx.fillRect(-8, -h - 8, 16, 8);
    // Hanging lantern on side bracket
    const sway = Math.sin(time * 2.1 + prop.x * 0.04) * 3;
    ctx.strokeStyle = '#2a1a12';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(6, -h + 26);
    ctx.lineTo(28, -h + 26);
    ctx.lineTo(28 + sway, -h + 44);
    ctx.stroke();
    drawGlow(ctx, 'amber', 28 + sway, -h + 56, 56, 0.44);
    ctx.fillStyle = '#ffcf7d';
    ctx.beginPath();
    ctx.ellipse(28 + sway, -h + 56, 10, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    return true;
  }

  if (k === 'chochinString') {
    // Anchored overhead lantern garland (no floating ends!)
    const span = (prop.width ?? 420) * 0.5;
    // Vertical anchor guy-ropes down to poles or building eaves when prop.height is provided
    if (prop.height && prop.height > 20) {
      ctx.strokeStyle = '#4a301e';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-span, -20);
      ctx.lineTo(-span, prop.height);
      ctx.moveTo(span, -20);
      ctx.lineTo(span, prop.height);
      ctx.stroke();
      // Stone base blocks
      ctx.fillStyle = '#3c4542';
      ctx.fillRect(-span - 10, prop.height - 12, 20, 12);
      ctx.fillRect(span - 10, prop.height - 12, 20, 12);
    }
    ctx.strokeStyle = '#2d231d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-span, -20);
    ctx.quadraticCurveTo(0, 22, span, -20);
    ctx.stroke();
    const count = Math.max(5, Math.round((span * 2) / 62));
    for (let i = 0; i < count; i++) {
      const u = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      const lx = u * (span - 22);
      const ly = -20 + (1 - u * u) * 32 + Math.sin(time * 2.4 + i) * 3;
      drawGlow(ctx, 'amber', lx, ly + 12, 42, 0.36);
      ctx.fillStyle = i % 2 === 0 ? '#ffd080' : '#ff9868';
      ctx.beginPath();
      ctx.ellipse(lx, ly + 12, 9, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a1a14';
      ctx.fillRect(lx - 5, ly - 1, 10, 3);
      ctx.fillRect(lx - 5, ly + 23, 10, 3);
    }
    return true;
  }

  if (k === 'teaCart') {
    ctx.fillStyle = '#6c4228';
    ctx.fillRect(-38, -42, 76, 36);
    ctx.fillStyle = '#482818';
    ctx.fillRect(-44, -46, 88, 6);
    ctx.strokeStyle = '#2b1b12';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-22, -6, 9, 0, Math.PI * 2);
    ctx.arc(22, -6, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#384644';
    ctx.beginPath();
    ctx.arc(-8, -56, 10, 0, Math.PI * 2);
    ctx.fill();
    for (let s = 0; s < 3; s++) {
      const st = (time * 0.9 + s * 0.33) % 1;
      ctx.fillStyle = `rgba(244,248,244,${(1 - st) * 0.42})`;
      ctx.beginPath();
      ctx.arc(-8 + Math.sin(time * 2 + s) * 8, -68 - st * 48, 6 + st * 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#b92c34';
    ctx.beginPath();
    ctx.moveTo(-48, -98);
    ctx.lineTo(48, -98);
    ctx.lineTo(42, -84);
    ctx.lineTo(-42, -84);
    ctx.closePath();
    ctx.fill();
    return true;
  }

  if (k === 'dangoStall') {
    // Bustling steaming dango & ramen yatai street stall!
    ctx.fillStyle = '#4d2f1e';
    ctx.fillRect(-62, -118, 8, 118);
    ctx.fillRect(54, -118, 8, 118);
    // Warm cedar counter & cloth skirt
    ctx.fillStyle = '#73482b';
    ctx.fillRect(-64, -46, 128, 46);
    ctx.fillStyle = '#24485c';
    ctx.fillRect(-58, -36, 116, 36);
    // Countertop plank
    ctx.fillStyle = '#a46e46';
    ctx.fillRect(-70, -52, 140, 8);
    // Bowls & tricolored dango tray
    ctx.fillStyle = '#f0e6d2';
    ctx.fillRect(-38, -60, 22, 8);
    ctx.fillStyle = '#f8a8b8';
    ctx.beginPath(); ctx.arc(14, -58, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2efe2';
    ctx.beginPath(); ctx.arc(22, -58, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#84c878';
    ctx.beginPath(); ctx.arc(30, -58, 4, 0, Math.PI * 2); ctx.fill();
    // Rising steam wisps from ramen pot
    for (let s = 0; s < 3; s++) {
      const st = (time * 0.8 + s * 0.34) % 1;
      ctx.fillStyle = `rgba(248,244,234,${(1 - st) * 0.42})`;
      ctx.beginPath();
      ctx.arc(-27 + Math.sin(time * 2.2 + s) * 7, -68 - st * 44, 6 + st * 8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Red awning roof & swaying noren flaps
    ctx.fillStyle = '#9e262d';
    ctx.beginPath();
    ctx.moveTo(-76, -112);
    ctx.lineTo(76, -112);
    ctx.lineTo(66, -132);
    ctx.lineTo(-66, -132);
    ctx.closePath();
    ctx.fill();
    const sway = Math.sin(time * 2.1 + prop.x) * 2.5;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#a8343a' : '#d65242';
      ctx.beginPath();
      ctx.moveTo(-58 + i * 30, -112);
      ctx.lineTo(-32 + i * 30, -112);
      ctx.lineTo(-32 + i * 30 + sway, -90);
      ctx.lineTo(-58 + i * 30 + sway, -90);
      ctx.closePath();
      ctx.fill();
    }
    // Warm hanging lanterns flanking stall
    for (const lx of [-58, 58]) {
      drawGlow(ctx, 'amber', lx, -82, 46, 0.48);
      ctx.fillStyle = '#ffd27f';
      ctx.beginPath();
      ctx.ellipse(lx, -82, 8, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Small wooden stools beside stall
    ctx.fillStyle = '#6c4228';
    ctx.fillRect(-44, -18, 18, 6);
    ctx.fillRect(-42, -12, 4, 12);
    ctx.fillRect(-32, -12, 4, 12);
    ctx.fillRect(26, -18, 18, 6);
    ctx.fillRect(28, -12, 4, 12);
    ctx.fillRect(38, -12, 4, 12);
    return true;
  }

  if (k === 'indigoClothRack') {
    // Drying indigo / ivory / vermilion dyed textiles swaying gently!
    ctx.strokeStyle = '#5c3c24';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-56, 0); ctx.lineTo(-48, -128);
    ctx.moveTo(56, 0); ctx.lineTo(48, -128);
    ctx.moveTo(-58, -124); ctx.lineTo(58, -124);
    ctx.stroke();
    const cloths = [
      { x: -38, w: 22, h: 92, c: '#264f6d' },
      { x: -10, w: 24, h: 102, c: '#e8dfcd' },
      { x: 20, w: 22, h: 86, c: '#9e323c' },
    ];
    for (let i = 0; i < cloths.length; i++) {
      const cl = cloths[i];
      const sway = Math.sin(time * 2.0 + prop.x * 0.02 + i * 1.1) * 7;
      ctx.fillStyle = cl.c;
      ctx.beginPath();
      ctx.moveTo(cl.x, -122);
      ctx.lineTo(cl.x + cl.w, -122);
      ctx.quadraticCurveTo(cl.x + cl.w + sway * 0.6, -122 + cl.h * 0.55, cl.x + cl.w + sway, -122 + cl.h);
      ctx.lineTo(cl.x + sway, -122 + cl.h);
      ctx.quadraticCurveTo(cl.x + sway * 0.6, -122 + cl.h * 0.55, cl.x, -122);
      ctx.closePath();
      ctx.fill();
    }
    return true;
  }

  if (k === 'sakeBarrels') {
    // Stacked komodaru cedar barrels tied in braided straw
    const barrels = [
      { x: -20, y: -20 },
      { x: 18, y: -20 },
      { x: -1, y: -50 },
    ];
    for (const b of barrels) {
      ctx.fillStyle = '#c8b48e';
      ctx.strokeStyle = '#382a1e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(b.x - 16, b.y - 16, 32, 32, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#5c422c';
      ctx.fillRect(b.x - 16, b.y - 10, 32, 4);
      ctx.fillRect(b.x - 16, b.y + 6, 32, 4);
      ctx.fillStyle = '#a4262b';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    return true;
  }

  if (k === 'teaBench') {
    // Crimson-draped outdoor tea bench with wooden tray
    ctx.fillStyle = '#4e301e';
    ctx.fillRect(-42, -22, 6, 22);
    ctx.fillRect(36, -22, 6, 22);
    ctx.fillStyle = '#a82c36';
    ctx.fillRect(-48, -28, 96, 12);
    ctx.fillStyle = '#3a2216';
    ctx.fillRect(-14, -33, 28, 5);
    ctx.fillStyle = '#e8dfd0';
    ctx.fillRect(-10, -40, 7, 7);
    ctx.fillRect(3, -40, 7, 7);
    return true;
  }

  if (k === 'bonsaiStand') {
    ctx.fillStyle = '#4d5450';
    ctx.fillRect(-18, -24, 36, 24);
    ctx.fillStyle = '#2e4c56';
    ctx.fillRect(-20, -34, 40, 10);
    ctx.strokeStyle = '#4a3226';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.quadraticCurveTo(-12, -52, 8, -68);
    ctx.stroke();
    ctx.fillStyle = '#3f7e52';
    ctx.beginPath();
    ctx.ellipse(10, -70, 18, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(-10, -56, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    return true;
  }

  if (k === 'crimsonCaveCrystal') {
    // Small glowing crimson vein crystal cluster emitting a subtle angled red ray!
    const pulse = 0.78 + Math.sin(time * 2.2 + prop.x * 0.05) * 0.22;
    drawGlow(ctx, 'crimson', 0, -14, 68 * pulse, 0.42);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rg = ctx.createLinearGradient(0, -18, 42, -168);
    rg.addColorStop(0, `rgba(255, 86, 104, ${0.12 * pulse})`);
    rg.addColorStop(1, 'rgba(200, 32, 54, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(-10, -12);
    ctx.lineTo(10, -12);
    ctx.lineTo(68, -168);
    ctx.lineTo(12, -168);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const shards = [
      { x: -10, h: 24, a: -0.32, w: 6 },
      { x: 0, h: 36, a: 0.06, w: 8 },
      { x: 11, h: 22, a: 0.36, w: 6 },
    ];
    for (const s of shards) {
      ctx.save();
      ctx.translate(s.x, 0);
      ctx.rotate(s.a);
      ctx.fillStyle = '#a61c34';
      ctx.beginPath();
      ctx.moveTo(-s.w, 0);
      ctx.lineTo(0, -s.h);
      ctx.lineTo(s.w, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff8a98';
      ctx.beginPath();
      ctx.moveTo(-s.w * 0.35, -2);
      ctx.lineTo(0, -s.h + 4);
      ctx.lineTo(s.w * 0.22, -4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    return true;
  }

  if (k === 'koiBridge') {
    // Grounded recessed stone-rimmed koi pond with swimming koi + arched vermilion drum bridge!
    const w = prop.width ?? 220;
    const hw = w * 0.5;
    // Stone coping rim flush with ground line (y = 0)
    ctx.fillStyle = '#384440';
    ctx.fillRect(-hw - 10, -4, w + 20, 18);
    // Shimmering recessed emerald koi water
    const wg = ctx.createLinearGradient(0, 0, 0, 22);
    wg.addColorStop(0, '#2a8078');
    wg.addColorStop(1, '#143d3b');
    ctx.fillStyle = wg;
    ctx.fillRect(-hw, 0, w, 18);
    // Animated swimming koi fish!
    for (let i = 0; i < 4; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const kx = Math.sin(time * (0.55 + i * 0.14) + i * 1.9) * (hw - 26);
      const ky = 7 + (i % 2) * 13 + Math.sin(time * 0.7 + i) * 2;
      ctx.save();
      ctx.translate(kx, ky);
      ctx.scale(dir, 1);
      ctx.fillStyle = i % 3 === 0 ? '#f06244' : i % 3 === 1 ? '#f8f0dc' : '#f2ad4c';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Gentle water lily floating flush on surface
    ctx.fillStyle = '#3fa86e';
    ctx.beginPath();
    ctx.ellipse(-hw + 32, 2, 16, 4.5, 0, 0.2, Math.PI * 2 - 0.15);
    ctx.fill();
    // Arched vermilion Japanese taiko bridge crossing cleanly over the pond
    ctx.strokeStyle = '#a4262b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-hw - 4, 0);
    ctx.quadraticCurveTo(0, -44, hw + 4, 0);
    ctx.stroke();
    ctx.strokeStyle = '#5c3c24';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-hw + 2, -2);
    ctx.quadraticCurveTo(0, -38, hw - 2, -2);
    ctx.stroke();
    // Curved railing posts + handrail
    ctx.strokeStyle = '#c83434';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-hw, -22);
    ctx.quadraticCurveTo(0, -68, hw, -22);
    ctx.stroke();
    for (let u = -0.8; u <= 0.85; u += 0.4) {
      const px = u * hw;
      const deckY = -2 - (1 - u * u) * 20;
      ctx.fillStyle = '#a4262b';
      ctx.fillRect(px - 3, deckY - 22, 6, 22);
      ctx.fillStyle = '#e0a960';
      ctx.beginPath();
      ctx.arc(px, deckY - 23, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return true;
  }

  if (k === 'woodenArchBridge') {
    // Full-span arched wooden bridge grounded on river banks with piers & railings
    const w = prop.width ?? 540;
    const hw = w * 0.5;
    // Support piers down into stream bed
    ctx.fillStyle = '#4a2e1d';
    for (const px of [-hw * 0.55, 0, hw * 0.55]) {
      ctx.fillRect(px - 7, -18, 14, 72);
    }
    // Arched plank deck
    ctx.strokeStyle = '#6c4228';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(-hw - 12, 0);
    ctx.quadraticCurveTo(0, -46, hw + 12, 0);
    ctx.stroke();
    ctx.strokeStyle = '#9a643e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-hw - 12, -4);
    ctx.quadraticCurveTo(0, -50, hw + 12, -4);
    ctx.stroke();
    // Twin curved wooden railings & posts
    ctx.strokeStyle = '#78482e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-hw, -34);
    ctx.quadraticCurveTo(0, -82, hw, -34);
    ctx.stroke();
    for (let u = -0.9; u <= 0.92; u += 0.3) {
      const px = u * hw;
      const py = -(1 - u * u) * 26;
      ctx.fillStyle = '#5c3620';
      ctx.fillRect(px - 3, py - 38, 6, 38);
      ctx.fillStyle = '#d4a25e';
      ctx.fillRect(px - 4, py - 40, 8, 4);
    }
    return true;
  }

  if (k === 'hangingMossCurtain') {
    const h = prop.height ?? 110;
    ctx.strokeStyle = 'rgba(72, 162, 102, 0.72)';
    ctx.lineWidth = 2.6;
    for (let i = -3; i <= 3; i++) {
      const vx = i * 14;
      const len = h * (0.62 + ((Math.abs(i * 19) % 4) * 0.14));
      const sway = Math.sin(time * 1.4 + prop.x * 0.02 + i) * 5;
      ctx.beginPath();
      ctx.moveTo(vx, 0);
      ctx.quadraticCurveTo(vx + sway * 0.5, len * 0.5, vx + sway, len);
      ctx.stroke();
      ctx.fillStyle = 'rgba(130, 218, 148, 0.75)';
      ctx.beginPath();
      ctx.arc(vx + sway, len, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return true;
  }

  if (k === 'carpBanner') {
    ctx.strokeStyle = '#645242';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -185);
    ctx.stroke();
    const drawFish = (y: number, color: string, len: number) => {
      const wave = Math.sin(time * 4.2 + y * 0.05) * 9;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, y - 8);
      ctx.quadraticCurveTo(len * 0.5, y - 14 + wave * 0.4, len, y + wave);
      ctx.lineTo(len + 12, y - 10 + wave);
      ctx.lineTo(len + 6, y + wave);
      ctx.lineTo(len + 12, y + 10 + wave);
      ctx.quadraticCurveTo(len * 0.5, y + 14 + wave * 0.4, 0, y + 8);
      ctx.closePath();
      ctx.fill();
    };
    drawFish(-160, '#d84248', 54);
    drawFish(-124, '#4482a8', 42);
    return true;
  }

  if (k === 'norenArch') {
    ctx.strokeStyle = '#5c3c26';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-46, 0);
    ctx.lineTo(-46, -110);
    ctx.lineTo(46, -110);
    ctx.lineTo(46, 0);
    ctx.stroke();
    const sway = Math.sin(time * 2.5 + prop.x) * 3;
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#2b5968';
      ctx.beginPath();
      ctx.moveTo(-40 + i * 28, -104);
      ctx.lineTo(-16 + i * 28, -104);
      ctx.lineTo(-16 + i * 28 + sway, -64);
      ctx.lineTo(-40 + i * 28 + sway, -64);
      ctx.closePath();
      ctx.fill();
    }
    return true;
  }

  if (k === 'bambooFence' || k === 'woodBridgeRail') {
    ctx.strokeStyle = k === 'bambooFence' ? '#6ca862' : '#78482e';
    ctx.lineWidth = 6;
    for (let x = -56; x <= 56; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, -46);
      ctx.stroke();
    }
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-66, -34);
    ctx.lineTo(66, -34);
    ctx.moveTo(-66, -16);
    ctx.lineTo(66, -16);
    ctx.stroke();
    return true;
  }

  if (k === 'weaponRack') {
    ctx.strokeStyle = '#4e3120';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-36, 0);
    ctx.lineTo(-28, -56);
    ctx.moveTo(36, 0);
    ctx.lineTo(28, -56);
    ctx.moveTo(-34, -40);
    ctx.lineTo(34, -40);
    ctx.stroke();
    ctx.strokeStyle = '#a4724a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-46, -44);
    ctx.lineTo(48, -44);
    ctx.stroke();
    return true;
  }

  if (k === 'cenoteWaterfall') {
    const h = 880;
    const wg = ctx.createLinearGradient(-34, 0, 34, 0);
    wg.addColorStop(0, 'rgba(92,226,196,0.06)');
    wg.addColorStop(0.28, 'rgba(138,244,228,0.44)');
    wg.addColorStop(0.5, 'rgba(222,255,250,0.58)');
    wg.addColorStop(0.72, 'rgba(138,244,228,0.44)');
    wg.addColorStop(1, 'rgba(92,226,196,0.06)');
    ctx.fillStyle = wg;
    ctx.fillRect(-32, 0, 64, h);
    ctx.strokeStyle = 'rgba(235,255,252,0.52)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 6; i++) {
      const sy = ((time * (260 + i * 32) + i * 140) % h);
      const sx = -22 + i * 9;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, Math.min(h, sy + 72));
      ctx.stroke();
    }
    return true;
  }

  if (k === 'cenoteLily') {
    const bob = Math.sin(time * 2.1 + prop.x * 0.03) * 2.5;
    ctx.fillStyle = '#3da36c';
    ctx.beginPath();
    ctx.ellipse(0, bob, 26, 7, 0, 0.25, Math.PI * 2 - 0.15);
    ctx.lineTo(0, bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8c8d8';
    ctx.beginPath();
    ctx.ellipse(0, bob - 5, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe59c';
    ctx.beginPath();
    ctx.arc(0, bob - 6, 3, 0, Math.PI * 2);
    ctx.fill();
    return true;
  }

  return false;
}

/** Draw rich, detailed insect anatomy + layered Japanese clothing for beetle NPCs */
function drawDetailedBeetleFigure(
  ctx: Ctx,
  variant: NpcDef['visual'],
  x: number,
  y: number,
  facing: 1 | -1,
  time: number,
  drawGlow: DrawGlowFn,
  walkingPhase = 0,
  tintOverride?: string
): void {
  const isChild = variant === 'beetleChild';
  const isGuard = variant === 'kabutoGuard';
  const scale = isChild ? 0.72 : isGuard ? 1.38 : 1.02;
  const bob = walkingPhase > 0
    ? Math.abs(Math.sin(walkingPhase * 2)) * -3.5
    : Math.sin(time * (isChild ? 4.8 : 2.6) + x * 0.05) * (isChild ? 2.8 : 1.5);
  const breathe = Math.sin(time * 2.2 + x * 0.04) * 0.6;

  const kimono =
    tintOverride ??
    (variant === 'beetleTeaMaster'
      ? '#2d626a'
      : variant === 'beetleArtisan'
        ? '#784830'
        : variant === 'beetleMerchant'
          ? '#8b2e3c'
          : variant === 'beetleChild'
            ? '#4f8c5c'
            : isGuard
              ? '#1b202d'
              : '#425270');

  const haori =
    variant === 'beetleTeaMaster'
      ? '#1d3c44'
      : variant === 'beetleArtisan'
        ? '#3f2e24'
        : variant === 'beetleMerchant'
          ? '#4b1a24'
          : isGuard
            ? '#7c2028'
            : '#28324a';

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 21, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);

  // Glossy curved beetle elytra (wing-case shell) protruding behind kimono!
  ctx.fillStyle = '#181c26';
  ctx.strokeStyle = '#0d1016';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(-10, -28, 12, 22, -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Specular carapace sheen along wing case
  ctx.strokeStyle = 'rgba(182, 210, 232, 0.34)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-11, -30, 8, Math.PI * 0.72, Math.PI * 1.48);
  ctx.stroke();

  // Articulated insect legs / sandals stepping cleanly
  const legSwing = walkingPhase > 0 ? Math.sin(walkingPhase) * 6 : 0;
  ctx.strokeStyle = '#1b1f29';
  ctx.lineWidth = 3.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -12);
  ctx.lineTo(-7 - legSwing, -3);
  ctx.lineTo(-3 - legSwing, -1);
  ctx.moveTo(6, -12);
  ctx.lineTo(7 + legSwing, -3);
  ctx.lineTo(12 + legSwing, -1);
  ctx.stroke();
  // White tabi socks & straw waraji strap
  ctx.fillStyle = '#dfd8c8';
  ctx.fillRect(-9 - legSwing, -4, 6, 3);
  ctx.fillRect(5 + legSwing, -4, 6, 3);

  // Layered kimono robe base
  ctx.fillStyle = kimono;
  ctx.strokeStyle = '#12161f';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-15, -6);
  ctx.lineTo(-13, -46);
  ctx.lineTo(13, -46);
  ctx.lineTo(16, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle decorative hem wave / gold trim pattern
  ctx.strokeStyle = isGuard ? '#e0a960' : 'rgba(232, 206, 152, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-14, -12);
  ctx.quadraticCurveTo(0, -16, 15, -12);
  ctx.stroke();

  // White/cream kimono collar V-lapels
  ctx.strokeStyle = '#ebe2cf';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-4, -46);
  ctx.lineTo(5, -32);
  ctx.lineTo(9, -46);
  ctx.stroke();

  // Haori outer coat jacket shoulders & flowing lapels
  ctx.fillStyle = haori;
  ctx.strokeStyle = '#11141c';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-15, -45);
  ctx.lineTo(-2, -45);
  ctx.lineTo(-3, -18);
  ctx.lineTo(-16, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Artisan apron / shopkeeper maekake
  if (variant === 'beetleArtisan' || variant === 'beetleMerchant') {
    ctx.fillStyle = variant === 'beetleArtisan' ? '#243c4c' : '#2c2220';
    ctx.fillRect(-10, -24, 20, 18);
    ctx.strokeStyle = '#e0c08a';
    ctx.lineWidth = 1;
    ctx.strokeRect(-8, -22, 16, 14);
  }

  // Knotted Obi sash + obijime cord
  ctx.fillStyle = isGuard ? '#b82c36' : variant === 'beetleChild' ? '#e8c468' : '#d89f54';
  ctx.fillRect(-14, -27 + breathe * 0.4, 28, 7.5);
  ctx.strokeStyle = '#241812';
  ctx.lineWidth = 1;
  ctx.strokeRect(-14, -27 + breathe * 0.4, 28, 7.5);
  ctx.fillStyle = '#efe6d0';
  ctx.fillRect(-4, -26 + breathe * 0.4, 8, 5.5);

  // Guard layered samurai armor shoulder plates (sode)
  if (isGuard) {
    ctx.fillStyle = '#212636';
    ctx.strokeStyle = '#d8a65c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-18, -46, 12, 18, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-18, -40); ctx.lineTo(-6, -40);
    ctx.moveTo(-18, -34); ctx.lineTo(-6, -34);
    ctx.stroke();
  }

  // Sleeved arm + articulated beetle hand
  const armSway = Math.sin(time * 2.4 + x * 0.05) * 0.08 + (walkingPhase > 0 ? Math.sin(walkingPhase) * 0.2 : 0);
  ctx.save();
  ctx.translate(4, -39);
  ctx.rotate(armSway);
  ctx.fillStyle = kimono;
  ctx.beginPath();
  ctx.roundRect(-4, -3, 18, 13, 5);
  ctx.fill();
  ctx.strokeStyle = '#151822';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#222634';
  ctx.beginPath();
  ctx.arc(14, 3, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head + chitinous face plate + species horns/antennae + blinking eyes!
  const headNod = Math.sin(time * 2.1 + x) * 0.05;
  ctx.save();
  ctx.translate(1, -55 + breathe);
  ctx.rotate(headNod);

  // Antennae / whiskers bobbing gently
  if (!isGuard) {
    const antWave = Math.sin(time * 3.8 + x) * 3;
    ctx.strokeStyle = '#262b38';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(4, -9);
    ctx.quadraticCurveTo(10, -21, 16 + antWave, -22);
    ctx.moveTo(-2, -10);
    ctx.quadraticCurveTo(-8, -20, -14 - antWave * 0.6, -19);
    ctx.stroke();
  }

  // Glossy dark chitin beetle head
  const hg = ctx.createRadialGradient(-3, -4, 2, 0, 0, 15);
  hg.addColorStop(0, '#3e475e');
  hg.addColorStop(0.65, '#1e2230');
  hg.addColorStop(1, '#101219');
  ctx.fillStyle = hg;
  ctx.strokeStyle = '#0d1016';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 13.5, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Guard rhinoceros horn & gold crest
  if (isGuard) {
    ctx.fillStyle = '#1d2230';
    ctx.strokeStyle = '#e0a960';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(4, -7);
    ctx.quadraticCurveTo(18, -18, 28, -36);
    ctx.lineTo(22, -26);
    ctx.lineTo(32, -28);
    ctx.quadraticCurveTo(19, -14, 9, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawGlow(ctx, 'amber', 6, -1, 18, 0.45);
  } else if (variant === 'beetleArtisan') {
    // Sturdy stag mandibles
    ctx.strokeStyle = '#2d2320';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(9, 4); ctx.quadraticCurveTo(19, 2, 16, -5);
    ctx.stroke();
  } else if (variant === 'beetleMerchant') {
    // Small curled bronze horn
    ctx.strokeStyle = '#d4a25e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(6, -6); ctx.quadraticCurveTo(15, -14, 18, -22);
    ctx.stroke();
  }

  // Expressive blinking eyes
  const blink = Math.sin(time * 0.9 + x * 0.13) > 0.96;
  ctx.fillStyle = isGuard ? '#ffd27f' : '#f2ca80';
  if (blink) {
    ctx.fillRect(3, -1.5, 6, 1.5);
  } else {
    ctx.beginPath();
    ctx.ellipse(6.5, -1.5, 3, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#151822';
    ctx.beginPath();
    ctx.arc(7.5, -1.5, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Traditional woven sedge kasa hat on citizen/artisan/merchant for authentic silhouette!
  if (variant === 'beetleCitizen' || variant === 'beetleArtisan' || variant === 'beetleMerchant') {
    ctx.fillStyle = variant === 'beetleMerchant' ? '#c9a66b' : '#b28f57';
    ctx.strokeStyle = '#4e3920';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-24, -6);
    ctx.quadraticCurveTo(0, -24, 24, -6);
    ctx.quadraticCurveTo(0, -1, -24, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (variant === 'beetleTeaMaster') {
    // Soft pale cloth headscarf
    ctx.fillStyle = '#d8dfd8';
    ctx.beginPath();
    ctx.ellipse(-2, -10, 12, 4.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Signature handheld props!
  if (variant === 'beetleTeaMaster') {
    // Lacquered serving tray + steaming matcha cup
    ctx.fillStyle = '#3b2016';
    ctx.fillRect(8, -32, 22, 4);
    ctx.fillStyle = '#ece3d0';
    ctx.fillRect(14, -40, 9, 8);
    ctx.fillStyle = 'rgba(244,248,244,0.48)';
    ctx.beginPath();
    ctx.arc(18 + Math.sin(time * 3) * 3, -48 - ((time * 14) % 12), 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 'beetleArtisan') {
    // Wooden carpenter mallet
    ctx.strokeStyle = '#73482b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(15, -32); ctx.lineTo(22, -52);
    ctx.stroke();
    ctx.fillStyle = '#a47449';
    ctx.fillRect(16, -56, 14, 7);
  } else if (variant === 'beetleMerchant') {
    // Glowing shop lantern on short staff
    drawGlow(ctx, 'amber', 22, -46, 36, 0.45);
    ctx.strokeStyle = '#4e3220';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(16, -24); ctx.lineTo(22, -62);
    ctx.stroke();
    ctx.fillStyle = '#ffd27f';
    ctx.beginPath();
    ctx.ellipse(22, -48, 6.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 'beetleChild') {
    // Spinning paper pinwheel!
    ctx.strokeStyle = '#8b6440';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, -30); ctx.lineTo(20, -54);
    ctx.stroke();
    ctx.save();
    ctx.translate(20, -54);
    ctx.rotate(time * 4.5);
    for (let p = 0; p < 4; p++) {
      ctx.rotate(Math.PI * 0.5);
      ctx.fillStyle = p % 2 === 0 ? '#e85a68' : '#f4d278';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(9, -3); ctx.lineTo(6, 5); ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (isGuard) {
    // Ceremonial cross-spear (jumonji-yari)
    ctx.strokeStyle = '#6f422b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(16, -98);
    ctx.stroke();
    ctx.fillStyle = '#eef4ff';
    ctx.beginPath();
    ctx.moveTo(12, -96);
    ctx.lineTo(16, -124);
    ctx.lineTo(20, -96);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c83444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, -94);
    ctx.lineTo(24, -94);
    ctx.stroke();
  }

  ctx.restore();
}

/** Animated background strolling beetle citizens making ciudad_bambu feel bustling & alive! */
export function drawBambooAmbientCitizens(
  ctx: Ctx,
  state: RenderState,
  drawGlow: DrawGlowFn
): void {
  const id = state.room.id;
  if (id !== 'ciudad_bambu' && id !== 'bosque_bambu') return;

  const t = state.time;
  const walkers =
    id === 'ciudad_bambu'
      ? [
          { minX: 460, maxX: 980, y: 760, speed: 34, phase: 0.4, v: 'beetleCitizen' as const, tint: '#3c5a6c' },
          { minX: 1080, maxX: 1580, y: 760, speed: 28, phase: 2.1, v: 'beetleTeaMaster' as const, tint: '#466a58' },
          { minX: 1960, maxX: 2560, y: 760, speed: 40, phase: 1.2, v: 'beetleChild' as const, tint: '#6e8c48' },
          { minX: 2480, maxX: 3060, y: 760, speed: 30, phase: 3.7, v: 'beetleCitizen' as const, tint: '#6b4858' },
          { minX: 1895, maxX: 2140, y: 760, speed: 36, phase: 5.0, v: 'beetleMerchant' as const, tint: '#643a2e' },
        ]
      : [
          { minX: 1480, maxX: 1700, y: 740, speed: 24, phase: 0.9, v: 'beetleCitizen' as const, tint: '#3c584e' },
        ];

  ctx.save();
  ctx.globalAlpha = 0.72;
  for (const w of walkers) {
    const span = w.maxX - w.minX;
    const cycle = (t * w.speed + w.phase * 120) % (span * 2);
    const goingRight = cycle < span;
    const x = goingRight ? w.minX + cycle : w.maxX - (cycle - span);
    drawDetailedBeetleFigure(
      ctx,
      w.v,
      x,
      w.y,
      goingRight ? 1 : -1,
      t,
      drawGlow,
      t * 6.5 + w.phase,
      w.tint
    );
  }
  ctx.restore();
}

/** Draw lively, richly detailed Japanese beetle NPCs */
export function drawJapaneseNpc(
  ctx: Ctx,
  npc: NpcDef,
  time: number,
  drawGlow: DrawGlowFn
): boolean {
  const v = npc.visual;
  if (
    v !== 'kabutoGuard' &&
    v !== 'beetleCitizen' &&
    v !== 'beetleTeaMaster' &&
    v !== 'beetleArtisan' &&
    v !== 'beetleChild' &&
    v !== 'beetleMerchant'
  ) {
    return false;
  }
  drawDetailedBeetleFigure(ctx, v, npc.x, npc.y, npc.facing, time, drawGlow, 0);
  return true;
}
