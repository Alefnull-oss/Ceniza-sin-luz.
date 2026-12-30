import type { EnemyState, HouseDeco, NpcAnimState, NpcDef, Platform, PropDeco } from '../types';
import type { DrawGlowFn, RenderState } from './types';

function drawCircularRingMotif(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  stroke: string,
  lineWidth = 1.4
): void {
  ctx.save();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62);
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGrecaBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  const step = Math.max(18, h * 2.2);
  ctx.beginPath();
  for (let gx = x + 4; gx < x + w - step * 0.6; gx += step) {
    ctx.moveTo(gx, y + h);
    ctx.lineTo(gx, y);
    ctx.lineTo(gx + step * 0.55, y);
    ctx.lineTo(gx + step * 0.55, y + h * 0.65);
    ctx.lineTo(gx + step * 0.25, y + h * 0.65);
    ctx.lineTo(gx + step * 0.25, y + h * 0.3);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawAct2Backdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderState
): void {
  const biome = state.room.biome;
  const camX = state.cameraX;
  const camY = state.cameraY;
  const time = state.time;

  ctx.save();

  if (biome === 'crimsonCaves') {
    // Rich multi-layered subterranean cavern with warm amber-copper haze & mineral crystal veins
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#09050b');
    bgGrad.addColorStop(0.45, '#190a12');
    bgGrad.addColorStop(0.82, '#291018');
    bgGrad.addColorStop(1, '#31131b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle deep chasm warmth glow
    const warmGrad = ctx.createRadialGradient(width * 0.5, height * 0.88, 40, width * 0.5, height * 0.78, width * 0.72);
    warmGrad.addColorStop(0, 'rgba(214, 72, 62, 0.14)');
    warmGrad.addColorStop(0.55, 'rgba(130, 32, 46, 0.08)');
    warmGrad.addColorStop(1, 'rgba(20, 8, 12, 0)');
    ctx.fillStyle = warmGrad;
    ctx.fillRect(0, 0, width, height);

    // Far monumental subterranean vault arches & aqueduct viaducts (0.14x parallax)
    const p0 = -(camX * 0.14) % 520;
    ctx.fillStyle = '#12070d';
    for (let x = p0 - 520; x < width + 520; x += 520) {
      ctx.beginPath();
      ctx.moveTo(x, height);
      ctx.lineTo(x, height * 0.22);
      ctx.quadraticCurveTo(x + 260, height * 0.02, x + 520, height * 0.22);
      ctx.lineTo(x + 520, height);
      ctx.lineTo(x + 448, height);
      ctx.lineTo(x + 448, height * 0.34);
      ctx.quadraticCurveTo(x + 260, height * 0.12, x + 72, height * 0.34);
      ctx.lineTo(x + 72, height);
      ctx.closePath();
      ctx.fill();

      // Distant hanging lantern dots along far aqueduct spans
      const flicker = 0.72 + Math.sin(time * 2.5 + x * 0.04) * 0.22;
      ctx.fillStyle = `rgba(244, 174, 96, ${0.42 * flicker})`;
      ctx.beginPath();
      ctx.arc(x + 260, height * 0.26, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#12070d';
    }

    // Midground crystal-veined stalactites, waterfall streaks & distant crystal spires (0.3x parallax)
    const p2 = -(camX * 0.3) % 360;
    for (let x = p2 - 360; x < width + 360; x += 360) {
      ctx.fillStyle = '#1c0b12';
      ctx.beginPath();
      ctx.moveTo(x + 24, 0);
      ctx.lineTo(x + 58, height * 0.29);
      ctx.lineTo(x + 82, height * 0.18);
      ctx.lineTo(x + 104, 0);
      ctx.closePath();
      ctx.fill();

      // Distant waterfall mist column
      const flowShift = (time * 38) % 90;
      const wfGrad = ctx.createLinearGradient(x + 148, 0, x + 148, height);
      wfGrad.addColorStop(0, 'rgba(196, 128, 122, 0.05)');
      wfGrad.addColorStop(0.6, 'rgba(218, 148, 136, 0.09)');
      wfGrad.addColorStop(1, 'rgba(180, 92, 92, 0.03)');
      ctx.fillStyle = wfGrad;
      ctx.fillRect(x + 142, height * 0.24, 14, height * 0.76);
      ctx.fillStyle = 'rgba(255, 212, 200, 0.1)';
      ctx.fillRect(x + 146, height * 0.24 + flowShift * 3, 4, 34);

      // Glowing clustered crystal ridge in midground
      const pulse = 0.62 + Math.sin(time * 1.9 + x * 0.025) * 0.18;
      ctx.fillStyle = `rgba(188, 36, 56, ${0.3 * pulse})`;
      ctx.beginPath();
      ctx.moveTo(x + 218, height);
      ctx.lineTo(x + 240, height * 0.64);
      ctx.lineTo(x + 260, height * 0.76);
      ctx.lineTo(x + 278, height * 0.58);
      ctx.lineTo(x + 298, height);
      ctx.closePath();
      ctx.fill();

      // Mineral highlight veins inside pillar
      ctx.strokeStyle = `rgba(244, 132, 114, ${0.24 * pulse})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 58, height * 0.04);
      ctx.quadraticCurveTo(x + 68, height * 0.16, x + 56, height * 0.27);
      ctx.stroke();
    }

    // Floating warm cavern embers drifting slowly upward
    for (let i = 0; i < 20; i++) {
      const mx = ((i * 197 + time * 14 - camX * 0.25) % (width + 80) + width + 80) % (width + 80) - 40;
      const my = ((i * 131 - time * (16 + (i % 4) * 5)) % height + height) % height;
      const alpha = 0.18 + Math.sin(time * 2.4 + i) * 0.12;
      ctx.fillStyle = i % 3 === 0 ? `rgba(250, 198, 126, ${alpha})` : `rgba(240, 96, 108, ${alpha})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1.4 + (i % 2) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome === 'cenote') {
    // Deep serene limestone karst cenote with layered jade water-mist and daylight oculus shafts
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#071620');
    bgGrad.addColorStop(0.45, '#0b2532');
    bgGrad.addColorStop(0.85, '#08202c');
    bgGrad.addColorStop(1, '#04121b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Overhead skylight oculus shaft + secondary slanted light rays
    const oculusX = width * 0.5 - (camX - 520) * 0.07;
    const beamGrad = ctx.createLinearGradient(oculusX, 0, oculusX, height * 0.96);
    beamGrad.addColorStop(0, 'rgba(176, 246, 248, 0.36)');
    beamGrad.addColorStop(0.48, 'rgba(72, 192, 202, 0.18)');
    beamGrad.addColorStop(1, 'rgba(28, 118, 134, 0.02)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(oculusX - 135, 0);
    ctx.lineTo(oculusX + 135, 0);
    ctx.lineTo(oculusX + 310, height);
    ctx.lineTo(oculusX - 310, height);
    ctx.closePath();
    ctx.fill();

    // Distant carved limestone terraces & circular sunken shrines (0.2x parallax)
    const p1 = -(camX * 0.2) % 420;
    for (let x = p1 - 420; x < width + 420; x += 420) {
      ctx.fillStyle = '#071b24';
      ctx.fillRect(x + 18, height * 0.36, 150, height * 0.64);
      ctx.fillRect(x + 44, height * 0.26, 98, height * 0.11);
      ctx.fillStyle = 'rgba(104, 192, 186, 0.12)';
      ctx.fillRect(x + 44, height * 0.26, 98, 4);
      drawCircularRingMotif(ctx, x + 93, height * 0.5, 28, 'rgba(122, 214, 206, 0.14)', 1.2);

      // Gentle falling water droplet ribbon
      ctx.fillStyle = 'rgba(166, 238, 242, 0.1)';
      ctx.fillRect(x + 318, 0, 5, height);

      // Hanging vines / roots swaying slowly
      const sway = Math.sin(time * 0.9 + x * 0.02) * 9;
      ctx.strokeStyle = 'rgba(66, 140, 128, 0.42)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x + 215, 0);
      ctx.quadraticCurveTo(x + 215 + sway, height * 0.24, x + 210 + sway * 1.3, height * 0.54);
      ctx.moveTo(x + 258, 0);
      ctx.quadraticCurveTo(x + 258 - sway, height * 0.2, x + 264 - sway, height * 0.42);
      ctx.stroke();
    }

    // Drifting bioluminescent jade water motes
    for (let i = 0; i < 18; i++) {
      const mx = ((i * 211 + Math.sin(time + i) * 28 - camX * 0.2) % (width + 80) + width + 80) % (width + 80) - 40;
      const my = ((i * 119 - time * (9 + (i % 3) * 4)) % height + height) % height;
      ctx.fillStyle = `rgba(154, 248, 238, ${0.2 + Math.sin(time * 2 + i) * 0.1})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1.5 + (i % 2) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome === 'antCity') {
    // Monumental subterranean Mesoamerican & Circular Hive metropolis
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#0a070d');
    bgGrad.addColorStop(0.45, '#190e15');
    bgGrad.addColorStop(0.85, '#29141a');
    bgGrad.addColorStop(1, '#31161b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Warm horizon bounce glow from hundreds of distant city braziers
    const horizonGlow = ctx.createLinearGradient(0, height * 0.55, 0, height);
    horizonGlow.addColorStop(0, 'rgba(220, 118, 66, 0)');
    horizonGlow.addColorStop(1, 'rgba(218, 92, 58, 0.18)');
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(0, height * 0.55, width, height * 0.45);

    // Far skyline: stepped pyramids & glowing circular hive towers (0.16x parallax)
    const p1 = -(camX * 0.16) % 580;
    const parallaxY = -(camY * 0.05);
    for (let x = p1 - 580; x < width + 580; x += 580) {
      const baseY = height * 0.96 + parallaxY;
      // Stepped pyramid silhouette with subtle warm rim light
      ctx.fillStyle = '#150b11';
      for (let tier = 0; tier < 5; tier++) {
        const tw = 260 - tier * 42;
        const tx = x + 28 + tier * 21;
        const ty = baseY - (tier + 1) * 52;
        ctx.fillRect(tx, ty, tw, 54);
        ctx.fillStyle = 'rgba(214, 146, 86, 0.12)';
        ctx.fillRect(tx, ty, tw, 2);
        ctx.fillStyle = '#150b11';
      }

      // Colossal circular rotunda silhouette with lantern rings
      const rotX = x + 412;
      const rotY = height * 0.54 + parallaxY;
      ctx.fillStyle = '#190e14';
      ctx.fillRect(rotX - 88, rotY, 176, height - rotY + 40);
      ctx.beginPath();
      ctx.arc(rotX, rotY, 102, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(222, 148, 92, 0.18)';
      ctx.lineWidth = 2;
      ctx.stroke();

      const flicker = 0.72 + Math.sin(time * 2.1 + x * 0.03) * 0.16;
      ctx.fillStyle = `rgba(244, 152, 82, ${0.32 * flicker})`;
      ctx.beginPath();
      ctx.arc(rotX, rotY, 26, 0, Math.PI * 2);
      ctx.arc(rotX - 48, rotY + 84, 12, 0, Math.PI * 2);
      ctx.arc(rotX + 48, rotY + 84, 12, 0, Math.PI * 2);
      ctx.arc(rotX, rotY + 128, 10, 0, Math.PI * 2);
      ctx.fill();
      drawCircularRingMotif(ctx, rotX, rotY, 60, 'rgba(214, 108, 78, 0.18)', 1.2);
    }

    // Suspended rope-and-stone causeways with tiny lantern garlands (0.28x parallax)
    const p2 = -(camX * 0.28) % 640;
    for (let x = p2 - 640; x < width + 640; x += 640) {
      ctx.strokeStyle = 'rgba(92, 52, 48, 0.44)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, height * 0.42);
      ctx.quadraticCurveTo(x + 320, height * 0.51, x + 640, height * 0.42);
      ctx.stroke();
      for (let i = 1; i < 6; i++) {
        const u = i / 6;
        const lx = x + u * 640;
        const ly = (1 - u) * (1 - u) * (height * 0.42) + 2 * (1 - u) * u * (height * 0.51) + u * u * (height * 0.42);
        const tw = 0.7 + Math.sin(time * 3.1 + i + x * 0.02) * 0.25;
        ctx.fillStyle = `rgba(255, 192, 112, ${0.46 * tw})`;
        ctx.beginPath();
        ctx.arc(lx, ly + 8, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.restore();
}

export function drawWaterZones(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  drawGlow: DrawGlowFn
): void {
  const zones = state.room.waterZones;
  if (!zones || zones.length === 0) return;

  const t = state.time;

  for (const wz of zones) {
    ctx.save();
    if (wz.kind === 'river') {
      const grad = ctx.createLinearGradient(0, wz.y, 0, wz.y + wz.h);
      grad.addColorStop(0, 'rgba(154, 42, 56, 0.62)');
      grad.addColorStop(0.35, 'rgba(84, 22, 34, 0.78)');
      grad.addColorStop(1, 'rgba(26, 8, 16, 0.92)');
      ctx.fillStyle = grad;
      ctx.fillRect(wz.x, wz.y, wz.w, wz.h);

      const dir = (wz.flowVx ?? 280) >= 0 ? 1 : -1;
      const speed = Math.abs(wz.flowVx ?? 280) * 0.65;
      ctx.save();
      ctx.beginPath();
      ctx.rect(wz.x, wz.y, wz.w, wz.h);
      ctx.clip();

      ctx.strokeStyle = 'rgba(248, 166, 154, 0.5)';
      ctx.lineWidth = 2;
      const spacing = 110;
      const offset = (t * speed * dir) % spacing;
      for (let x = wz.x - spacing + offset; x < wz.x + wz.w + spacing; x += spacing) {
        const yMid = wz.y + 18 + Math.sin(x * 0.04 + t * 5) * 4;
        ctx.beginPath();
        ctx.moveTo(x - 16 * dir, yMid - 5);
        ctx.lineTo(x, yMid);
        ctx.lineTo(x - 16 * dir, yMid + 5);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(232, 198, 188, 0.25)';
        ctx.beginPath();
        ctx.moveTo(x - 42, wz.y + 38);
        ctx.lineTo(x + 14, wz.y + 38);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(248, 166, 154, 0.5)';
      }

      ctx.strokeStyle = 'rgba(255, 206, 192, 0.78)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let sx = wz.x; sx <= wz.x + wz.w; sx += 24) {
        const wave = Math.sin(sx * 0.045 - t * 7.5 * dir) * 3;
        if (sx === wz.x) ctx.moveTo(sx, wz.y + wave);
        else ctx.lineTo(sx, wz.y + wave);
      }
      ctx.stroke();
      ctx.restore();
    } else {
      const grad = ctx.createLinearGradient(0, wz.y, 0, wz.y + wz.h);
      grad.addColorStop(0, 'rgba(54, 192, 198, 0.5)');
      grad.addColorStop(0.28, 'rgba(20, 122, 138, 0.68)');
      grad.addColorStop(1, 'rgba(5, 34, 48, 0.92)');
      ctx.fillStyle = grad;
      ctx.fillRect(wz.x, wz.y, wz.w, wz.h);

      drawGlow(ctx, 'silver', wz.x + wz.w * 0.5, wz.y + 24, 340, 0.3);

      ctx.save();
      ctx.beginPath();
      ctx.rect(wz.x, wz.y, wz.w, wz.h);
      ctx.clip();

      const shaftGrad = ctx.createLinearGradient(wz.x + wz.w * 0.5, wz.y, wz.x + wz.w * 0.5, wz.y + wz.h);
      shaftGrad.addColorStop(0, 'rgba(182, 248, 246, 0.24)');
      shaftGrad.addColorStop(1, 'rgba(58, 186, 196, 0)');
      ctx.fillStyle = shaftGrad;
      ctx.beginPath();
      ctx.moveTo(wz.x + wz.w * 0.36, wz.y);
      ctx.lineTo(wz.x + wz.w * 0.64, wz.y);
      ctx.lineTo(wz.x + wz.w * 0.74, wz.y + wz.h);
      ctx.lineTo(wz.x + wz.w * 0.26, wz.y + wz.h);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(188, 248, 244, 0.36)';
      ctx.lineWidth = 1.6;
      for (let rx = wz.x + 36; rx < wz.x + wz.w - 36; rx += 92) {
        const shift = Math.sin(t * 2.2 + rx * 0.03) * 14;
        ctx.beginPath();
        ctx.ellipse(rx + shift, wz.y + 22, 26, 4.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(202, 250, 246, 0.82)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let sx = wz.x; sx <= wz.x + wz.w; sx += 26) {
        const wave = Math.sin(sx * 0.03 + t * 2.8) * 3.5;
        if (sx === wz.x) ctx.moveTo(sx, wz.y + wave);
        else ctx.lineTo(sx, wz.y + wave);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}

export function drawAct2Platform(
  ctx: CanvasRenderingContext2D,
  p: Platform,
  state: RenderState
): boolean {
  if (p.kind !== 'crimsonstone' && p.kind !== 'mesostone' && p.kind !== 'antbridge') {
    return false;
  }

  ctx.save();

  if (p.kind === 'crimsonstone') {
    ctx.fillStyle = '#150a0f';
    ctx.fillRect(p.x, p.y, p.w, p.h);

    if (p.h >= 36) {
      ctx.strokeStyle = 'rgba(180, 44, 62, 0.2)';
      ctx.lineWidth = 1.2;
      for (let sy = p.y + 26; sy < p.y + p.h - 10; sy += 32) {
        ctx.beginPath();
        ctx.moveTo(p.x + 6, sy);
        ctx.lineTo(p.x + p.w - 6, sy + 4);
        ctx.stroke();
      }
      // Subtle glowing mineral veins embedded in the stone
      ctx.strokeStyle = 'rgba(226, 68, 82, 0.38)';
      ctx.lineWidth = 1.5;
      for (let vx = p.x + 64; vx < p.x + p.w - 40; vx += 148) {
        ctx.beginPath();
        ctx.moveTo(vx, p.y + 8);
        ctx.lineTo(vx + 14, p.y + Math.min(p.h - 8, 46));
        ctx.lineTo(vx + 4, p.y + Math.min(p.h - 4, 82));
        ctx.stroke();
      }
    }

    if (p.h >= 20 && p.y > 0) {
      ctx.fillStyle = '#381520';
      ctx.fillRect(p.x, p.y, p.w, 11);
      ctx.fillStyle = '#a83444';
      ctx.fillRect(p.x, p.y, p.w, 3.4);
      ctx.fillStyle = '#f2a49f';
      ctx.fillRect(p.x, p.y, p.w, 1.4);
    }
  } else if (p.kind === 'mesostone') {
    const isCenote = state.room.biome === 'cenote';
    ctx.fillStyle = isCenote ? '#172329' : '#201e23';
    ctx.fillRect(p.x, p.y, p.w, p.h);

    if (p.h >= 48) {
      // Talud-tablero carved relief panels with Mesoamerican greca borders
      for (let bx = p.x + 24; bx < p.x + p.w - 68; bx += 136) {
        const pw = Math.min(104, p.x + p.w - bx - 14);
        const ph = Math.min(54, p.h - 28);
        if (pw > 36 && ph > 24) {
          ctx.fillStyle = isCenote ? '#0f181d' : '#141318';
          ctx.fillRect(bx, p.y + 18, pw, ph);
          ctx.strokeStyle = isCenote ? 'rgba(110, 184, 178, 0.24)' : 'rgba(208, 152, 92, 0.26)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bx, p.y + 18, pw, ph);
          drawCircularRingMotif(
            ctx,
            bx + pw * 0.5,
            p.y + 18 + ph * 0.5,
            Math.min(13, ph * 0.34),
            isCenote ? 'rgba(122, 212, 202, 0.34)' : 'rgba(218, 154, 88, 0.34)',
            1.1
          );
        }
      }
      if (p.w > 180) {
        drawGrecaBand(
          ctx,
          p.x + 12,
          p.y + p.h - 20,
          p.w - 24,
          12,
          isCenote ? 'rgba(104, 178, 172, 0.16)' : 'rgba(198, 134, 84, 0.18)'
        );
      }
    }

    if (p.h >= 20 && p.y > 0) {
      ctx.fillStyle = isCenote ? '#2c4146' : '#3a3438';
      ctx.fillRect(p.x, p.y, p.w, 14);
      ctx.fillStyle = isCenote ? '#549a94' : '#b86c48';
      ctx.fillRect(p.x, p.y + 11, p.w, 3);
      ctx.fillStyle = isCenote ? '#a6e2dc' : '#e2cda8';
      ctx.fillRect(p.x, p.y, p.w, 2.5);
    }
  } else {
    // 'antbridge': carved copper-ringed timber causeway with stepped brackets
    ctx.fillStyle = '#33201b';
    ctx.fillRect(p.x, p.y, p.w, 11);
    ctx.fillStyle = '#9c563a';
    ctx.fillRect(p.x, p.y, p.w, 4);
    ctx.fillStyle = '#ebb87c';
    ctx.fillRect(p.x, p.y, p.w, 1.4);

    // Individual woven plank seams
    ctx.strokeStyle = 'rgba(20, 10, 10, 0.45)';
    ctx.lineWidth = 1.2;
    for (let px = p.x + 18; px < p.x + p.w - 10; px += 18) {
      ctx.beginPath();
      ctx.moveTo(px, p.y);
      ctx.lineTo(px, p.y + 11);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(218, 144, 86, 0.62)';
    ctx.lineWidth = 1.8;
    for (let rx = p.x + 28; rx < p.x + p.w - 22; rx += 56) {
      ctx.beginPath();
      ctx.arc(rx, p.y + 16, 10, Math.PI, 0, true);
      ctx.stroke();
      ctx.fillStyle = '#edc086';
      ctx.beginPath();
      ctx.arc(rx, p.y + 5.5, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
  return true;
}

export function drawAct2Prop(
  ctx: CanvasRenderingContext2D,
  prop: PropDeco,
  time: number,
  drawGlow: DrawGlowFn,
  crimsonGateExploded = false
): boolean {
  const kind = prop.kind;
  if (
    kind !== 'crimsonVein' &&
    kind !== 'crimsonCrystal' &&
    kind !== 'aqueductSpout' &&
    kind !== 'cenoteReed' &&
    kind !== 'mesoSteleProp' &&
    kind !== 'circularArch' &&
    kind !== 'antBrazier' &&
    kind !== 'explodedAntHusk' &&
    kind !== 'hangingLantern' &&
    kind !== 'clayPots' &&
    kind !== 'redBannerPole' &&
    kind !== 'mesoColumn' &&
    kind !== 'crystalClusterBig' &&
    kind !== 'hangingRoots' &&
    kind !== 'crimsonShrine'
  ) {
    return false;
  }

  if (kind === 'explodedAntHusk') {
    if (!crimsonGateExploded) return true;
    drawGlow(ctx, 'crimson', 0, -18, 56, 0.22);
    ctx.fillStyle = '#1b0d13';
    ctx.strokeStyle = '#92293a';
    ctx.lineWidth = 1.4;
    const shards = [
      { x: -34, y: -4, rx: 16, ry: 7, rot: -0.24 },
      { x: -8, y: -8, rx: 19, ry: 9, rot: 0.14 },
      { x: 26, y: -5, rx: 15, ry: 6, rot: 0.35 },
      { x: 4, y: -3, rx: 11, ry: 5, rot: -0.42 },
    ];
    for (const sh of shards) {
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, sh.rx, sh.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(220, 64, 82, 0.44)';
    ctx.lineWidth = 1.2;
    for (let i = -1; i <= 1; i++) {
      const sway = Math.sin(time * 2.2 + i * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(i * 18, -10);
      ctx.quadraticCurveTo(i * 18 + sway, -32, i * 18 - sway, -54);
      ctx.stroke();
    }
    return true;
  }

  if (kind === 'crimsonCrystal' || kind === 'crystalClusterBig') {
    const isBig = kind === 'crystalClusterBig';
    const pulse = 0.78 + Math.sin(time * 2.4 + prop.x * 0.03) * 0.22;
    drawGlow(ctx, 'crimson', 0, isBig ? -54 : -34, (isBig ? 102 : 68) * pulse, isBig ? 0.58 : 0.48);
    const shards = isBig
      ? [
          { x: -24, h: 54, w: 12, rot: -0.42 },
          { x: -10, h: 88, w: 16, rot: -0.14 },
          { x: 4, h: 102, w: 18, rot: 0.08 },
          { x: 20, h: 68, w: 13, rot: 0.36 },
        ]
      : [
          { x: -12, h: 36, w: 9, rot: -0.28 },
          { x: 0, h: 58, w: 12, rot: 0.04 },
          { x: 13, h: 42, w: 10, rot: 0.3 },
        ];
    for (const sh of shards) {
      ctx.save();
      ctx.translate(sh.x, 0);
      ctx.rotate(sh.rot);
      const g = ctx.createLinearGradient(-sh.w, -sh.h, sh.w, 0);
      g.addColorStop(0, '#ff8088');
      g.addColorStop(0.45, '#bf2236');
      g.addColorStop(1, '#3b0913');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#ffb2b6';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-sh.w * 0.5, 0);
      ctx.lineTo(-sh.w * 0.36, -sh.h * 0.72);
      ctx.lineTo(0, -sh.h);
      ctx.lineTo(sh.w * 0.42, -sh.h * 0.68);
      ctx.lineTo(sh.w * 0.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Inner facet highlight
      ctx.fillStyle = 'rgba(255, 224, 218, 0.25)';
      ctx.beginPath();
      ctx.moveTo(-sh.w * 0.25, -sh.h * 0.12);
      ctx.lineTo(0, -sh.h * 0.92);
      ctx.lineTo(sh.w * 0.08, -sh.h * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    return true;
  }

  if (kind === 'crimsonVein') {
    const pulse = 0.75 + Math.sin(time * 2.0 + prop.x * 0.05) * 0.2;
    drawGlow(ctx, 'crimson', 0, -32, 46, 0.34 * pulse);
    ctx.strokeStyle = '#8e1b2c';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 6, 0);
      ctx.quadraticCurveTo(i * 12, -26, i * 16 + Math.sin(i + time) * 3, -52 + Math.abs(i) * 8);
      ctx.stroke();
      ctx.fillStyle = '#e6394e';
      ctx.beginPath();
      ctx.arc(i * 16 + Math.sin(i + time) * 3, -52 + Math.abs(i) * 8, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    return true;
  }

  if (kind === 'aqueductSpout') {
    ctx.fillStyle = '#2a262c';
    ctx.strokeStyle = '#aa9d8e';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-18, -68, 36, 68);
    ctx.strokeRect(-18, -68, 36, 68);
    ctx.fillStyle = '#3f383e';
    ctx.fillRect(-10, -54, 34, 18);
    ctx.strokeRect(-10, -54, 34, 18);
    // Copper collar rim
    ctx.fillStyle = '#b97848';
    ctx.fillRect(19, -56, 6, 22);
    // Cascading water stream falling below spout ledge
    const flow = (time * 90) % 24;
    const wg = ctx.createLinearGradient(16, -36, 22, 68);
    wg.addColorStop(0, 'rgba(228, 146, 152, 0.85)');
    wg.addColorStop(1, 'rgba(146, 36, 52, 0.34)');
    ctx.fillStyle = wg;
    ctx.fillRect(14, -36, 10, 104);
    ctx.strokeStyle = 'rgba(255, 222, 218, 0.58)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(19, -36 + (flow % 18));
    ctx.lineTo(19, 10 + (flow % 18));
    ctx.moveTo(19, 28 + (flow % 18));
    ctx.lineTo(19, 60 + (flow % 12));
    ctx.stroke();
    return true;
  }

  if (kind === 'hangingLantern') {
    const sway = Math.sin(time * 1.5 + prop.x * 0.03) * 5;
    ctx.strokeStyle = '#5c4034';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(sway * 0.5, 42, sway, 84);
    ctx.stroke();
    drawGlow(ctx, 'amber', sway, 98, 74, 0.5);
    ctx.fillStyle = '#2d1c16';
    ctx.strokeStyle = '#c88c52';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sway - 12, 86);
    ctx.lineTo(sway + 12, 86);
    ctx.lineTo(sway + 9, 110);
    ctx.lineTo(sway - 9, 110);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffcb74';
    ctx.beginPath();
    ctx.ellipse(sway, 98, 5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    return true;
  }

  if (kind === 'hangingRoots') {
    const sway = Math.sin(time * 0.8 + prop.x * 0.04) * 6;
    ctx.strokeStyle = '#3b2c2a';
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.lineWidth = i === 0 ? 3.4 : 2.1;
      const len = 72 + Math.abs(i % 2) * 38 + (i === 0 ? 28 : 0);
      ctx.beginPath();
      ctx.moveTo(i * 11, 0);
      ctx.quadraticCurveTo(i * 14 + sway * 0.6, len * 0.5, i * 10 + sway * 1.1, len);
      ctx.stroke();
    }
    return true;
  }

  if (kind === 'clayPots') {
    const pots = [
      { x: -16, rx: 11, ry: 13, c: '#7a4532' },
      { x: 6, rx: 15, ry: 18, c: '#915239' },
      { x: 24, rx: 9, ry: 11, c: '#6d3e2d' },
    ];
    for (const pot of pots) {
      ctx.fillStyle = pot.c;
      ctx.strokeStyle = '#1d100c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(pot.x, -pot.ry, pot.rx, pot.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#472519';
      ctx.fillRect(pot.x - pot.rx * 0.55, -pot.ry * 2 - 2, pot.rx * 1.1, 6);
      // Painted Mesoamerican stripe
      ctx.strokeStyle = '#e0a96e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pot.x - pot.rx * 0.85, -pot.ry);
      ctx.lineTo(pot.x + pot.rx * 0.85, -pot.ry);
      ctx.stroke();
    }
    return true;
  }

  if (kind === 'redBannerPole') {
    const wave = Math.sin(time * 2.4 + prop.x * 0.03) * 6;
    ctx.strokeStyle = '#4f382e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -124);
    ctx.stroke();
    ctx.fillStyle = '#c88c4e';
    ctx.fillRect(-16, -124, 32, 6);
    ctx.fillStyle = '#8b1f2c';
    ctx.strokeStyle = '#df9d5c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12, -118);
    ctx.lineTo(12, -118);
    ctx.lineTo(10 + wave, -38);
    ctx.lineTo(wave, -52);
    ctx.lineTo(-10 + wave, -38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawCircularRingMotif(ctx, wave * 0.35, -88, 7, '#edc282', 1.2);
    return true;
  }

  if (kind === 'mesoColumn') {
    ctx.fillStyle = '#2d282c';
    ctx.strokeStyle = '#9c8672';
    ctx.lineWidth = 1.4;
    // Plinth
    ctx.fillRect(-24, -18, 48, 18);
    ctx.strokeRect(-24, -18, 48, 18);
    // Shaft with vertical flutes
    ctx.fillStyle = '#242024';
    ctx.fillRect(-17, -148, 34, 130);
    ctx.strokeRect(-17, -148, 34, 130);
    ctx.strokeStyle = 'rgba(208, 152, 92, 0.25)';
    ctx.beginPath();
    ctx.moveTo(-7, -142);
    ctx.lineTo(-7, -24);
    ctx.moveTo(7, -142);
    ctx.lineTo(7, -24);
    ctx.stroke();
    // Carved capital
    ctx.fillStyle = '#3c3336';
    ctx.strokeStyle = '#c49668';
    ctx.fillRect(-26, -164, 52, 16);
    ctx.strokeRect(-26, -164, 52, 16);
    drawCircularRingMotif(ctx, 0, -90, 9, 'rgba(222, 156, 86, 0.56)', 1.2);
    return true;
  }

  if (kind === 'crimsonShrine') {
    const pulse = 0.8 + Math.sin(time * 2.5 + prop.x * 0.04) * 0.2;
    drawGlow(ctx, 'crimson', 0, -56, 72 * pulse, 0.44);
    drawGlow(ctx, 'amber', 0, -48, 44, 0.3);
    // Stepped stone altar base
    ctx.fillStyle = '#2a2226';
    ctx.strokeStyle = '#b4825a';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-38, -14, 76, 14);
    ctx.fillRect(-28, -32, 56, 18);
    ctx.strokeRect(-38, -14, 76, 14);
    ctx.strokeRect(-28, -32, 56, 18);
    // Circular halo backing
    drawCircularRingMotif(ctx, 0, -64, 28, 'rgba(218, 154, 88, 0.72)', 2);
    // Offering crystal sitting on altar
    ctx.fillStyle = '#d93245';
    ctx.strokeStyle = '#ffaba8';
    ctx.beginPath();
    ctx.moveTo(0, -82);
    ctx.lineTo(10, -56);
    ctx.lineTo(0, -34);
    ctx.lineTo(-10, -56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return true;
  }

  if (kind === 'cenoteReed') {
    const sway = Math.sin(time * 1.6 + prop.x * 0.04) * 5;
    for (let i = -1; i <= 1; i++) {
      const h = i === 0 ? 78 : 56;
      ctx.strokeStyle = '#2d6e66';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(i * 8, 0);
      ctx.quadraticCurveTo(i * 10 + sway * 0.5, -h * 0.5, i * 13 + sway, -h);
      ctx.stroke();
      ctx.fillStyle = i === 0 ? '#74e6dc' : '#4fb5ae';
      ctx.beginPath();
      ctx.ellipse(i * 13 + sway, -h, 4, 8, 0.1 * sway, 0, Math.PI * 2);
      ctx.fill();
    }
    return true;
  }

  if (kind === 'mesoSteleProp') {
    ctx.fillStyle = '#262329';
    ctx.strokeStyle = '#ab987f';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-18, -82, 36, 82);
    ctx.strokeRect(-18, -82, 36, 82);
    ctx.fillStyle = '#383238';
    ctx.fillRect(-24, -12, 48, 12);
    ctx.fillRect(-22, -88, 44, 8);
    drawCircularRingMotif(ctx, 0, -54, 11, 'rgba(222, 156, 88, 0.74)', 1.2);
    return true;
  }

  if (kind === 'circularArch') {
    drawGlow(ctx, 'amber', 0, -76, 92, 0.28);
    ctx.fillStyle = '#110b11';
    ctx.beginPath();
    ctx.arc(0, -74, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#655046';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(0, -74, 54, Math.PI * 0.75, Math.PI * 2.25);
    ctx.stroke();
    drawCircularRingMotif(ctx, 0, -74, 62, 'rgba(224, 158, 92, 0.62)', 1.6);
    ctx.fillStyle = '#2b2428';
    ctx.fillRect(-62, -26, 22, 26);
    ctx.fillRect(40, -26, 22, 26);
    return true;
  }

  if (kind === 'antBrazier') {
    const flick = Math.sin(time * 9 + prop.x * 0.04) * 3;
    drawGlow(ctx, 'amber', 0, -52, 98, 0.48);
    drawGlow(ctx, 'crimson', 0, -48, 56, 0.28);
    ctx.fillStyle = '#281e1b';
    ctx.strokeStyle = '#c48650';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-16, -10, 32, 10);
    ctx.fillRect(-7, -36, 14, 26);
    ctx.beginPath();
    ctx.moveTo(-22, -46);
    ctx.lineTo(-14, -32);
    ctx.lineTo(14, -32);
    ctx.lineTo(22, -46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#d63644';
    ctx.beginPath();
    ctx.moveTo(-12, -46);
    ctx.quadraticCurveTo(0, -78 + flick, 12, -46);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8c474';
    ctx.beginPath();
    ctx.moveTo(-6, -46);
    ctx.quadraticCurveTo(0, -64 - flick * 0.5, 6, -46);
    ctx.closePath();
    ctx.fill();
    return true;
  }

  return false;
}

export function drawAct2House(
  ctx: CanvasRenderingContext2D,
  house: HouseDeco,
  time: number,
  drawGlow: DrawGlowFn
): boolean {
  const { x, y, w, h, variant, hasWarmLight } = house;
  if (variant !== 'antCircular' && variant !== 'mesoPyramid' && variant !== 'aqueductArch') {
    return false;
  }

  const topY = y - h;
  const cx = x + w * 0.5;
  ctx.save();

  if (variant === 'antCircular') {
    // 2.5D Monumental circular rotunda with stepped plinth, balcony railings, jade/copper inlays & warm openings
    const R = Math.min(w * 0.48, h * 0.44);
    const cy = Math.min(y - R * 1.12, topY + R + 18);

    if (hasWarmLight) {
      drawGlow(ctx, 'amber', cx, cy, R * 1.25, 0.3 + Math.sin(time * 1.8 + x) * 0.05);
    }

    // Grounded stepped foundation plinth flush with `y`
    ctx.fillStyle = '#1b1418';
    ctx.strokeStyle = 'rgba(204, 146, 92, 0.38)';
    ctx.lineWidth = 2;
    ctx.fillRect(x + 22, y - 34, w - 44, 34);
    ctx.strokeRect(x + 22, y - 34, w - 44, 34);

    // Cylindrical tower base with 2.5D left/right shading
    const bodyGrad = ctx.createLinearGradient(x + 36, 0, x + w - 36, 0);
    bodyGrad.addColorStop(0, '#130c11');
    bodyGrad.addColorStop(0.28, '#2d1f23');
    bodyGrad.addColorStop(0.68, '#24181d');
    bodyGrad.addColorStop(1, '#100a0e');
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(x + 36, cy, w - 72, y - 34 - cy);
    ctx.strokeRect(x + 36, cy, w - 72, y - 34 - cy);

    // Upper circular dome facade
    const domeGrad = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.3, R * 0.12, cx, cy, R);
    domeGrad.addColorStop(0, '#3e292b');
    domeGrad.addColorStop(0.62, '#24161b');
    domeGrad.addColorStop(1, '#120a0f');
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(218, 158, 98, 0.44)';
    ctx.stroke();

    // Concentric carved Mesoamerican rings + jade accent dots
    drawCircularRingMotif(ctx, cx, cy, R * 0.8, 'rgba(222, 158, 92, 0.42)', 1.8);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.fillStyle = 'rgba(104, 184, 172, 0.56)';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * R * 0.8, cy + Math.sin(a) * R * 0.8, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Main illuminated circular archway + flanking windows
    const portalOffsets = [
      { ox: 0, oy: 0, r: R * 0.36, lit: true },
      { ox: -R * 0.54, oy: R * 0.42, r: R * 0.17, lit: true },
      { ox: R * 0.54, oy: R * 0.42, r: R * 0.17, lit: true },
    ];
    for (const po of portalOffsets) {
      ctx.fillStyle = po.lit && hasWarmLight ? 'rgba(242, 146, 78, 0.28)' : '#0a070b';
      ctx.beginPath();
      ctx.arc(cx + po.ox, cy + po.oy, po.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(226, 172, 112, 0.54)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Ground-level arched doorway grounded cleanly on plinth
    ctx.fillStyle = hasWarmLight ? 'rgba(232, 128, 66, 0.22)' : '#090609';
    ctx.beginPath();
    ctx.arc(cx, y - 34, 34, Math.PI, 0);
    ctx.lineTo(cx + 34, y);
    ctx.lineTo(cx - 34, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(218, 162, 102, 0.48)';
    ctx.stroke();

    // Swaying crimson ritual banners
    for (const side of [-1, 1]) {
      const bx = cx + side * (R * 0.82);
      const wave = Math.sin(time * 2.2 + bx) * 4;
      ctx.fillStyle = '#821c2a';
      ctx.beginPath();
      ctx.moveTo(bx - 10, cy + 10);
      ctx.lineTo(bx + 10, cy + 10);
      ctx.lineTo(bx + 8 + wave, cy + 92);
      ctx.lineTo(bx + wave, cy + 78);
      ctx.lineTo(bx - 8 + wave, cy + 92);
      ctx.closePath();
      ctx.fill();
    }
  } else if (variant === 'mesoPyramid') {
    // Stepped talud-tablero Mesoamerican pyramid with twin carved staircases, lintel temple & sun portal
    const tiers = 5;
    const tierH = h / tiers;
    if (hasWarmLight) {
      drawGlow(ctx, 'crimson', cx, topY + 60, w * 0.42, 0.28);
      drawGlow(ctx, 'amber', cx, y - h * 0.4, w * 0.25, 0.2);
    }
    for (let t = 0; t < tiers; t++) {
      const ratio = 1 - t * 0.14;
      const tw = w * ratio;
      const tx = cx - tw * 0.5;
      const ty = y - (t + 1) * tierH;
      const tg = ctx.createLinearGradient(tx, ty, tx + tw, ty);
      tg.addColorStop(0, '#171216');
      tg.addColorStop(0.35, '#35282c');
      tg.addColorStop(0.7, '#291f24');
      tg.addColorStop(1, '#140f14');
      ctx.fillStyle = tg;
      ctx.strokeStyle = 'rgba(214, 156, 94, 0.36)';
      ctx.lineWidth = 1.6;
      ctx.fillRect(tx, ty, tw, tierH);
      ctx.strokeRect(tx, ty, tw, tierH);
      // Tablero cornice bar + subtle greca strip
      ctx.fillStyle = '#4e3a36';
      ctx.fillRect(tx - 5, ty, tw + 10, 10);
      drawGrecaBand(ctx, tx + 16, ty + 18, tw - 32, Math.min(20, tierH * 0.32), 'rgba(212, 152, 92, 0.22)');
    }

    // Twin central stepped staircase balustrades (alfardas) leading down to `y`
    const stairHalf = w * 0.11;
    ctx.fillStyle = '#261f24';
    ctx.strokeStyle = 'rgba(222, 166, 104, 0.46)';
    ctx.beginPath();
    ctx.moveTo(cx - stairHalf * 0.55, topY + tierH * 0.8);
    ctx.lineTo(cx + stairHalf * 0.55, topY + tierH * 0.8);
    ctx.lineTo(cx + stairHalf, y);
    ctx.lineTo(cx - stairHalf, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Horizontal stone steps along staircase
    ctx.strokeStyle = 'rgba(232, 194, 146, 0.2)';
    ctx.lineWidth = 1.2;
    for (let sy = topY + tierH; sy < y; sy += 16) {
      const frac = (sy - (topY + tierH * 0.8)) / (y - (topY + tierH * 0.8));
      const sw = stairHalf * (0.55 + frac * 0.45);
      ctx.beginPath();
      ctx.moveTo(cx - sw + 4, sy);
      ctx.lineTo(cx + sw - 4, sy);
      ctx.stroke();
    }

    // Grand central circular sun-calendar portal
    ctx.fillStyle = hasWarmLight ? 'rgba(236, 134, 72, 0.2)' : '#0c080c';
    ctx.beginPath();
    ctx.arc(cx, y - h * 0.42, Math.min(68, w * 0.12), 0, Math.PI * 2);
    ctx.fill();
    drawCircularRingMotif(ctx, cx, y - h * 0.42, Math.min(74, w * 0.13), 'rgba(226, 164, 98, 0.6)', 2);
  } else {
    // 'aqueductArch': Giant vaulted Mesoamerican stone sluice aqueduct with voussoirs & copper cornice
    const arches = Math.max(2, Math.round(w / 170));
    const span = w / arches;
    const bg = ctx.createLinearGradient(x, topY, x, y);
    bg.addColorStop(0, '#2a2226');
    bg.addColorStop(1, '#161116');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, topY);
    ctx.lineTo(x + w, topY);
    ctx.lineTo(x + w, y);
    for (let i = arches - 1; i >= 0; i--) {
      const ax0 = x + i * span + 22;
      const ax1 = x + (i + 1) * span - 22;
      const mid = (ax0 + ax1) * 0.5;
      ctx.lineTo(ax1, y);
      ctx.lineTo(ax1, topY + h * 0.44);
      ctx.arc(mid, topY + h * 0.44, (ax1 - ax0) * 0.5, 0, Math.PI, true);
      ctx.lineTo(ax0, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 152, 96, 0.38)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Copper cornice trim & greca motif along upper aqueduct deck
    ctx.fillStyle = 'rgba(208, 128, 76, 0.48)';
    ctx.fillRect(x, topY + 12, w, 5);
    drawGrecaBand(ctx, x + 16, topY + 26, w - 32, 16, 'rgba(218, 164, 102, 0.22)');
  }

  ctx.restore();
  return true;
}

export function drawAct2Enemy(
  ctx: CanvasRenderingContext2D,
  e: EnemyState,
  time: number,
  drawGlow: DrawGlowFn
): boolean {
  const flash = e.hitFlashTimer > 0;
  const telegraph = e.state === 'telegraph';
  const attacking = e.state === 'attack';

  if (e.kind === 'crimsonGate') {
    const charges = e.frenzyCharges ?? 0;
    const rage = charges > 0 ? charges / 3 : 0;
    const shudder = charges > 0 ? Math.sin(time * (18 + charges * 12)) * (1.2 + charges * 1.4) : 0;

    ctx.save();
    ctx.translate(shudder, 0);
    drawGlow(ctx, 'crimson', -12, 0, 78 + charges * 24, 0.36 + rage * 0.45);

    ctx.strokeStyle = flash ? '#fff' : '#2e161d';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (const yOff of [-58, -22, 22, 58]) {
      ctx.beginPath();
      ctx.moveTo(8, yOff);
      ctx.lineTo(28, yOff + (yOff < 0 ? -12 : 12));
      ctx.stroke();
    }

    ctx.fillStyle = flash ? '#ffffff' : '#261017';
    ctx.strokeStyle = flash ? '#ffffff' : '#852234';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-12, -74, 46, 148, 16);
    ctx.fill();
    ctx.stroke();

    const shieldGrad = ctx.createLinearGradient(-34, -76, 8, 76);
    shieldGrad.addColorStop(0, flash ? '#ffffff' : charges >= 2 ? '#8c1b2c' : '#4a1b24');
    shieldGrad.addColorStop(0.55, flash ? '#ffffff' : '#2b121a');
    shieldGrad.addColorStop(1, flash ? '#ffffff' : '#12080d');
    ctx.fillStyle = shieldGrad;
    ctx.strokeStyle = flash ? '#ffffff' : charges >= 1 ? '#ff6470' : '#b85662';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-18, 0, 17, 74, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!flash) {
      ctx.strokeStyle = charges > 0 ? 'rgba(255, 86, 98, 0.72)' : 'rgba(182, 128, 126, 0.42)';
      ctx.lineWidth = 1.6;
      for (let ry = -52; ry <= 52; ry += 26) {
        ctx.beginPath();
        ctx.moveTo(-30, ry);
        ctx.quadraticCurveTo(-18, ry - 8, -4, ry);
        ctx.stroke();
      }
      if (charges >= 1) {
        ctx.strokeStyle = charges === 2 ? '#ff8b94' : '#ff4658';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-26, -34);
        ctx.lineTo(-15, -14);
        ctx.lineTo(-24, 12);
        if (charges >= 2) {
          ctx.moveTo(-14, -14);
          ctx.lineTo(-6, 36);
          ctx.moveTo(-28, 32);
          ctx.lineTo(-12, 48);
        }
        ctx.stroke();
      }
      const eyeGlow = 0.65 + Math.sin(time * (4 + charges * 10)) * 0.3;
      ctx.fillStyle = `rgba(255, 72, 86, ${eyeGlow})`;
      ctx.beginPath();
      ctx.ellipse(-22, -26, 3.6, 5.2, 0.15, 0, Math.PI * 2);
      ctx.ellipse(-22, 26, 3.6, 5.2, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return true;
  }

  if (e.kind === 'shieldAnt') {
    // Distinct armored phalanx ant carrying a thick curved front carapace shield (`w: 50, h: 66`)
    const breath = Math.sin(e.animTime * 4.5) * 1.2;
    const braced = telegraph || e.state === 'patrol';
    ctx.save();
    ctx.scale(e.facing, 1);

    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 32, 24, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Six sturdy articulated ant legs
    const stride = Math.sin(e.animTime * (attacking ? 16 : 8)) * 4.5;
    ctx.strokeStyle = flash ? '#fff' : '#180d12';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    for (const lx of [-13, -2, 8]) {
      ctx.beginPath();
      ctx.moveTo(lx, 12);
      ctx.lineTo(lx - stride * 0.4, 22);
      ctx.lineTo(lx + stride * 0.45, 32);
      ctx.stroke();
    }

    // Gaster abdomen with copper stripe band
    ctx.fillStyle = flash ? '#fff' : '#2c151c';
    ctx.strokeStyle = flash ? '#fff' : '#9c4e48';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-14, 2 + breath, 12, 11, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Armored thorax & shoulder plate
    ctx.fillStyle = flash ? '#fff' : '#3a1d24';
    ctx.beginPath();
    ctx.ellipse(0, -6 + breath, 13, 15, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crested ant head peeking above the shield
    ctx.fillStyle = flash ? '#fff' : '#221217';
    ctx.beginPath();
    ctx.ellipse(5, -20 + breath, 9.5, 8.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Heavy curved front carapace shield (`x > 10`) that blocks frontal sword strikes
    const shieldShift = attacking ? 8 : braced ? 2 : 0;
    const sg = ctx.createLinearGradient(8, -28, 28, 28);
    sg.addColorStop(0, flash ? '#fff' : '#6e3232');
    sg.addColorStop(0.5, flash ? '#fff' : '#3c181e');
    sg.addColorStop(1, flash ? '#fff' : '#180a0e');
    ctx.fillStyle = sg;
    ctx.strokeStyle = flash ? '#fff' : '#e0a268';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(10 + shieldShift, -28 + breath);
    ctx.quadraticCurveTo(29 + shieldShift, 0 + breath, 10 + shieldShift, 28 + breath);
    ctx.lineTo(18 + shieldShift, 22 + breath);
    ctx.quadraticCurveTo(33 + shieldShift, 0 + breath, 18 + shieldShift, -22 + breath);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!flash) {
      drawCircularRingMotif(ctx, 18 + shieldShift, -1 + breath, 6.5, 'rgba(238, 178, 106, 0.72)', 1.2);
      ctx.fillStyle = telegraph ? '#ff9488' : '#ff5660';
      ctx.beginPath();
      ctx.arc(9, -22 + breath, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return true;
  }

  if (e.kind === 'crystalMite') {
    // Fast erratic crystal-encrusted leaping beetle (`w: 30, h: 24`)
    const scurry = Math.sin(e.animTime * 22) * 3;
    ctx.save();
    ctx.scale(e.facing, 1);

    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 11, 13, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Quick skittering legs
    ctx.strokeStyle = flash ? '#fff' : '#241218';
    ctx.lineWidth = 2;
    for (const lx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(lx, 3);
      ctx.lineTo(lx + scurry * 0.4, 11);
      ctx.stroke();
    }

    // Domed beetle shell
    ctx.fillStyle = flash ? '#fff' : '#3a1420';
    ctx.strokeStyle = flash ? '#fff' : '#d64556';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 1, 13, 9, 0, Math.PI, 0);
    ctx.lineTo(13, 6);
    ctx.lineTo(-13, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Translucent ruby crystal cluster sprouting from its back
    if (!flash) {
      drawGlow(ctx, 'crimson', 0, -6, 20, telegraph ? 0.72 : 0.42);
      ctx.fillStyle = telegraph ? '#ff9ea0' : '#ff4b5e';
      ctx.beginPath();
      ctx.moveTo(-7, -2);
      ctx.lineTo(-9, -15);
      ctx.lineTo(-2, -6);
      ctx.lineTo(2, -18);
      ctx.lineTo(8, -4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffd69a';
      ctx.beginPath();
      ctx.arc(8, 0, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return true;
  }

  if (e.kind === 'cenoteSkimmer') {
    // Iridescent jade/teal aquatic hoverer gliding over cenote pools & canals (`w: 44, h: 30`)
    const bob = Math.sin(e.animTime * 4.6) * 4;
    const flap = Math.sin(e.animTime * 28) * 10;
    ctx.save();
    ctx.translate(0, bob);
    ctx.scale(e.facing, 1);

    drawGlow(ctx, 'silver', 0, 0, 34, telegraph ? 0.55 : 0.28);

    // Translucent gossamer water-skimmer wings
    if (!flash) {
      ctx.fillStyle = 'rgba(138, 240, 232, 0.34)';
      ctx.strokeStyle = 'rgba(196, 252, 248, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(-6, -10 + flap * 0.5, 16, 6, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(4, -8 - flap * 0.5, 14, 5, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Streamlined jade-indigo carapace body
    ctx.fillStyle = flash ? '#fff' : '#164d56';
    ctx.strokeStyle = flash ? '#fff' : '#80e6dc';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Trailing bioluminescent tail filaments
    if (!flash) {
      ctx.strokeStyle = 'rgba(128, 244, 232, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-16, 2);
      ctx.quadraticCurveTo(-24, 6 + bob * 0.5, -30, 2 - bob * 0.5);
      ctx.stroke();

      // Luminous spore sac under belly + glowing teal eye
      ctx.fillStyle = telegraph ? '#ffe89c' : '#7ef4ea';
      ctx.beginPath();
      ctx.arc(0, 8, telegraph ? 5.2 : 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dffef9';
      ctx.beginPath();
      ctx.arc(11, -2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return true;
  }

  if (e.kind === 'crimsonBrute') {
    // Polished hulking crystal-scarred warrior ant (`w: 54, h: 72`)
    const breath = Math.sin(e.animTime * 4.2) * 1.4;
    ctx.save();
    ctx.scale(e.facing, 1);

    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 34, 26, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const stride = Math.sin(e.animTime * (attacking ? 18 : 10)) * 6;
    ctx.strokeStyle = flash ? '#fff' : '#1b1015';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    for (const lx of [-13, 0, 12]) {
      ctx.beginPath();
      ctx.moveTo(lx, 12);
      ctx.lineTo(lx - stride * 0.4, 24);
      ctx.lineTo(lx + stride * 0.5, 34);
      ctx.stroke();
    }

    // Segmented gaster with bronze rim highlight
    const gGrad = ctx.createRadialGradient(-14, -2, 3, -11, 2, 16);
    gGrad.addColorStop(0, flash ? '#fff' : '#5e232e');
    gGrad.addColorStop(1, flash ? '#fff' : '#240f16');
    ctx.fillStyle = gGrad;
    ctx.strokeStyle = flash ? '#fff' : '#aa424c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-12, 2 + breath, 15, 13, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Broad muscular thorax + shoulder plating
    ctx.fillStyle = flash ? '#fff' : '#3d1924';
    ctx.beginPath();
    ctx.ellipse(5, -4 + breath, 16, 17, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!flash) {
      drawGlow(ctx, 'crimson', -4, -24, 38, telegraph ? 0.85 : 0.44);
      // Multi-faceted glowing crimson crystal horns erupting from carapace
      ctx.fillStyle = telegraph ? '#ff8e92' : '#d6293d';
      ctx.strokeStyle = '#ffbdc0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-12, -14);
      ctx.lineTo(-19, -35);
      ctx.lineTo(-5, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-3, -16);
      ctx.lineTo(3, -39);
      ctx.lineTo(10, -17);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Copper shoulder collar band
      ctx.strokeStyle = '#d49a5c';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(10, -4 + breath, 11, -0.9, 1.1);
      ctx.stroke();
    }

    // Armored head + heavy serrated mandibles
    ctx.fillStyle = flash ? '#fff' : '#221016';
    ctx.beginPath();
    ctx.ellipse(18, -10 + breath, 11.5, 10, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!flash) {
      ctx.strokeStyle = '#e0cbb8';
      ctx.lineWidth = 2.6;
      const snap = telegraph ? 5.5 : attacking ? 4.5 : 0;
      ctx.beginPath();
      ctx.moveTo(26, -7 + breath);
      ctx.lineTo(37, -12 - snap + breath);
      ctx.moveTo(26, -3 + breath);
      ctx.lineTo(36, 4 + snap * 0.5 + breath);
      ctx.stroke();

      ctx.fillStyle = telegraph ? '#ff9498' : '#f23648';
      ctx.beginPath();
      ctx.arc(22, -13 + breath, 2.9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return true;
  }

  if (e.kind === 'antZealot') {
    // Polished hooded ceremonial ant caster with waving cloak hem & swinging censer staff (`w: 40, h: 58`)
    const breath = Math.sin(e.animTime * 4) * 1.4;
    const robeSway = Math.sin(e.animTime * 5.2) * 3;
    ctx.save();
    ctx.scale(e.facing, 1);

    ctx.fillStyle = 'rgba(0,0,0,0.44)';
    ctx.beginPath();
    ctx.ellipse(0, 28, 17, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flowing layered ceremonial robes
    const rGrad = ctx.createLinearGradient(-14, -14, 14, 24);
    rGrad.addColorStop(0, flash ? '#fff' : '#631624');
    rGrad.addColorStop(1, flash ? '#fff' : '#2d0b14');
    ctx.fillStyle = rGrad;
    ctx.strokeStyle = flash ? '#fff' : '#c84b58';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -14 + breath);
    ctx.lineTo(-16 + robeSway * 0.5, 25);
    ctx.lineTo(15 + robeSway * 0.5, 25);
    ctx.lineTo(10, -14 + breath);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!flash) {
      // Decorative Mesoamerican copper sash & vertical stole
      ctx.fillStyle = '#df9e5a';
      ctx.fillRect(-10, -14 + breath, 20, 4.5);
      ctx.fillStyle = '#9c2434';
      ctx.fillRect(-3.5, -9 + breath, 7, 30);
      drawCircularRingMotif(ctx, 0, 4 + breath, 4.5, '#f0be7a', 1);
    }

    // Hooded head silhouette + curved antennae
    ctx.fillStyle = flash ? '#fff' : '#211016';
    ctx.beginPath();
    ctx.ellipse(2, -20 + breath, 9.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = flash ? '#fff' : '#a85a64';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -27 + breath);
    ctx.lineTo(-6, -37 + breath);
    ctx.lineTo(-13, -33 + breath);
    ctx.moveTo(5, -27 + breath);
    ctx.lineTo(11, -37 + breath);
    ctx.lineTo(17, -32 + breath);
    ctx.stroke();

    if (!flash) {
      drawGlow(ctx, 'crimson', 17, -14 + breath, telegraph ? 34 : 18, telegraph ? 0.88 : 0.45);
      ctx.fillStyle = telegraph ? '#ffae8c' : '#ff5264';
      ctx.beginPath();
      ctx.arc(6.5, -21 + breath, 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Ornate copper ring staff with hovering crimson ember crystal
      ctx.strokeStyle = '#7e563e';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(14, 24);
      ctx.lineTo(17, -22 + breath);
      ctx.stroke();
      ctx.strokeStyle = '#df9e5a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(17, -25 + breath, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = telegraph ? '#ffbc96' : '#ff4b5e';
      ctx.beginPath();
      ctx.moveTo(17, -32 + breath);
      ctx.lineTo(21, -25 + breath);
      ctx.lineTo(17, -18 + breath);
      ctx.lineTo(13, -25 + breath);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
    return true;
  }

  return false;
}

export function drawAct2Npc(
  ctx: CanvasRenderingContext2D,
  npc: NpcDef,
  time: number,
  breath: number,
  facing: 1 | -1,
  isHostile: boolean,
  animKind: NpcAnimState['kind'],
  tilt: number,
  lookPitch: number,
  eyeGazeX: number,
  eyeGazeY: number,
  lookAtPlayer: boolean,
  antennaePerp: number,
  drawGlow: DrawGlowFn
): boolean {
  if (npc.visual !== 'antCitizen' && npc.visual !== 'antZealot') {
    return false;
  }

  const isZealot = npc.visual === 'antZealot';
  const isTalking = animKind === 'talking';
  const twitch =
    Math.sin(time * (isTalking ? 10 : 4.2) + npc.x * 0.04) * (isTalking ? 4.0 : 2.2) +
    antennaePerp * 6;
  const gesture = isTalking ? Math.sin(time * 8 + npc.x) : Math.sin(time * 2 + npc.x) * 0.28;

  if (!isHostile) {
    drawGlow(ctx, isZealot ? 'crimson' : 'amber', 0, -40, 44, isZealot ? 0.26 : 0.18);
  }

  ctx.save();
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  ctx.fillStyle = isZealot ? '#3b111a' : '#2f201c';
  ctx.strokeStyle = isZealot ? '#982c3c' : '#6c4f42';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(-15, -24 + breath * 0.6, 13, 11, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#150d10';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-8, -14);
  ctx.lineTo(-12, 0);
  ctx.moveTo(-2, -14);
  ctx.lineTo(-3, 0);
  ctx.moveTo(4, -14);
  ctx.lineTo(5, 0);
  ctx.moveTo(9, -14);
  ctx.lineTo(12, 0);
  ctx.stroke();

  ctx.fillStyle = isZealot ? '#691826' : '#614232';
  ctx.strokeStyle = '#120a0e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-10, -48 + breath);
  ctx.quadraticCurveTo(-15, -28, -12, -10);
  ctx.lineTo(12, -10);
  ctx.quadraticCurveTo(15, -28, 10, -48 + breath);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isZealot ? '#d68f4c' : '#64a89e';
  ctx.fillRect(-10, -44 + breath, 20, 4);

  ctx.strokeStyle = '#150d10';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(8, -38 + breath);
  ctx.quadraticCurveTo(18, -34 + breath, 19, -28 + breath - gesture * 5);
  ctx.stroke();

  if (isZealot) {
    ctx.strokeStyle = '#6c4836';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(19, 0);
    ctx.lineTo(20, -56 + breath - gesture * 3);
    ctx.stroke();
    ctx.fillStyle = '#e63547';
    ctx.beginPath();
    ctx.arc(20, -60 + breath - gesture * 3, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(0, -58 + breath);
  ctx.rotate(lookPitch * 0.56 + (isTalking ? Math.sin(time * 10) * 0.04 : 0));

  ctx.strokeStyle = isZealot ? '#b86872' : '#a88a72';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-3, -10);
  ctx.lineTo(-9, -21 - twitch * 0.4);
  ctx.lineTo(-16, -18 - twitch * 0.2);
  ctx.moveTo(4, -10);
  ctx.lineTo(10, -22 - twitch * 0.4);
  ctx.lineTo(17, -19 - twitch * 0.2);
  ctx.stroke();

  ctx.fillStyle = isZealot ? '#2a131a' : '#3a261f';
  ctx.strokeStyle = '#0d080a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10.5, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const mOpen = isTalking ? Math.abs(Math.sin(time * 16 + npc.x)) * 2 : 0;
  ctx.strokeStyle = '#d4c2ae';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(3, 8);
  ctx.lineTo(6 + mOpen, 12);
  ctx.moveTo(7, 8);
  ctx.lineTo(10 + mOpen, 12);
  ctx.stroke();

  ctx.fillStyle = isHostile || isZealot ? '#e63345' : '#f2c272';
  ctx.beginPath();
  ctx.ellipse(3 + eyeGazeX * 0.8, -1 + eyeGazeY * 0.9, 2.5, 3.1, 0, 0, Math.PI * 2);
  ctx.ellipse(8 + eyeGazeX * 0.6, -1 + eyeGazeY * 0.9, 2.0, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (lookAtPlayer && !isHostile) {
    ctx.fillStyle = '#fff5e4';
    ctx.beginPath();
    ctx.arc(3.4 + eyeGazeX, -1.2 + eyeGazeY, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();
  return true;
}
