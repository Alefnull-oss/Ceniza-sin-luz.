import type { EnemyState, HouseDeco, NpcAnimState, NpcDef, Platform, PropDeco } from '../types';
import type { DrawGlowFn, RenderState } from './types';
import { drawSurfaceRipples } from './swimRenderer';

export function drawCircularRingMotif(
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

export function drawGrecaBand(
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
      const isBath = state.room.biome === 'bathhouse';
      const grad = ctx.createLinearGradient(0, wz.y, 0, wz.y + wz.h);
      if (isBath) {
        grad.addColorStop(0, 'rgba(116, 224, 200, 0.62)');
        grad.addColorStop(0.32, 'rgba(56, 158, 150, 0.78)');
        grad.addColorStop(1, 'rgba(24, 62, 68, 0.94)');
      } else {
        grad.addColorStop(0, 'rgba(54, 192, 198, 0.5)');
        grad.addColorStop(0.28, 'rgba(20, 122, 138, 0.68)');
        grad.addColorStop(1, 'rgba(5, 34, 48, 0.92)');
      }
      const inCarvedBed = state.room.biome === 'bambooForest' || state.room.biome === 'bambooCity';
      if (inCarvedBed) {
        // Stream / koi pond inside carved stone: an opaque bed keeps the bamboo backdrop from showing through
        ctx.fillStyle = '#0b2226';
        ctx.fillRect(wz.x, wz.y, wz.w, wz.h);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(wz.x, wz.y, wz.w, wz.h);

      drawGlow(ctx, isBath ? 'amber' : 'silver', wz.x + wz.w * 0.5, wz.y + 18, isBath ? 380 : 340, isBath ? 0.28 : 0.3);

      ctx.save();
      ctx.beginPath();
      ctx.rect(wz.x, wz.y, wz.w, wz.h);
      ctx.clip();

      const shaftGrad = ctx.createLinearGradient(wz.x + wz.w * 0.5, wz.y, wz.x + wz.w * 0.5, wz.y + wz.h);
      shaftGrad.addColorStop(0, isBath ? 'rgba(255, 228, 178, 0.28)' : 'rgba(182, 248, 246, 0.24)');
      shaftGrad.addColorStop(1, 'rgba(58, 186, 196, 0)');
      ctx.fillStyle = shaftGrad;
      ctx.beginPath();
      ctx.moveTo(wz.x + wz.w * 0.36, wz.y);
      ctx.lineTo(wz.x + wz.w * 0.64, wz.y);
      ctx.lineTo(wz.x + wz.w * 0.74, wz.y + wz.h);
      ctx.lineTo(wz.x + wz.w * 0.26, wz.y + wz.h);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = isBath ? 'rgba(246, 232, 200, 0.42)' : 'rgba(188, 248, 244, 0.36)';
      ctx.lineWidth = 1.6;
      for (let rx = wz.x + 36; rx < wz.x + wz.w - 36; rx += 92) {
        const shift = Math.sin(t * 2.2 + rx * 0.03) * 14;
        ctx.beginPath();
        ctx.ellipse(rx + shift, wz.y + 22, 26, 4.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.strokeStyle = isBath ? 'rgba(232, 250, 242, 0.88)' : 'rgba(202, 250, 246, 0.82)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let sx = wz.x; sx <= wz.x + wz.w; sx += 26) {
        const wave = Math.sin(sx * 0.03 + t * 2.4) * (isBath ? 2.4 : 3.5);
        if (sx === wz.x) ctx.moveTo(sx, wz.y + wave);
        else ctx.lineTo(sx, wz.y + wave);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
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
    kind !== 'antMarketStall' &&
    kind !== 'explodedAntHusk' &&
    kind !== 'hangingLantern' &&
    kind !== 'clayPots' &&
    kind !== 'redBannerPole' &&
    kind !== 'mesoColumn' &&
    kind !== 'crystalClusterBig' &&
    kind !== 'hangingRoots' &&
    kind !== 'crimsonShrine' &&
    kind !== 'moonProjector' &&
    kind !== 'moonBanner' &&
    kind !== 'moonChalk' &&
    kind !== 'bambooPlanter' &&
    kind !== 'bambooSpout'
  ) {
    return false;
  }

  if (kind === 'antMarketStall') {
    // Kan's stall: meso stone counter under a woven crimson awning, wares hanging from the beam
    const sway = Math.sin(time * 1.3 + prop.x * 0.02) * 1.5;
    drawGlow(ctx, 'amber', 0, -58, 96, 0.4);
    ctx.strokeStyle = '#3a2519';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-62, 0);
    ctx.lineTo(-62, -104);
    ctx.moveTo(62, 0);
    ctx.lineTo(62, -104);
    ctx.stroke();
    // Awning
    const awning = ctx.createLinearGradient(0, -112, 0, -84);
    awning.addColorStop(0, '#b92635');
    awning.addColorStop(1, '#5c0e18');
    ctx.fillStyle = awning;
    ctx.strokeStyle = '#1b060a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-72, -100);
    ctx.lineTo(72, -100);
    ctx.lineTo(62, -84);
    for (let i = 0; i < 8; i++) {
      const x0 = 62 - i * 17;
      ctx.quadraticCurveTo(x0 - 8.5, -78, x0 - 17, -84);
    }
    ctx.lineTo(-62, -84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(239, 231, 214, 0.35)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(-72 + i * 18, -100);
      ctx.lineTo(-62 + i * 17, -84);
      ctx.stroke();
    }
    // Beam + hanging wares (a mask, a roll of cloth, a string of Naureis)
    ctx.strokeStyle = '#5c4034';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-62, -82);
    ctx.lineTo(62, -82);
    ctx.stroke();
    ctx.strokeStyle = '#c88c52';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-30, -82);
    ctx.lineTo(-30 + sway, -62);
    ctx.moveTo(0, -82);
    ctx.lineTo(0 + sway, -64);
    ctx.moveTo(28, -82);
    ctx.lineTo(28 + sway, -60);
    ctx.stroke();
    ctx.fillStyle = '#e9e4da';
    ctx.strokeStyle = '#9a948a';
    ctx.beginPath();
    ctx.ellipse(-30 + sway, -54, 6.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8e1c28';
    ctx.fillRect(-4 + sway, -64, 8, 18);
    ctx.strokeStyle = '#e0a56a';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(28 + sway, -54 + i * 4.5, 2.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Counter: crimson brick base with a stone top
    ctx.fillStyle = '#4a2a2a';
    ctx.strokeStyle = '#1b060a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.rect(-56, -34, 112, 34);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6c4f42';
    for (let i = 0; i < 7; i++) ctx.fillRect(-52 + i * 16, -28, 12, 5);
    for (let i = 0; i < 6; i++) ctx.fillRect(-46 + i * 16, -20, 12, 5);
    ctx.fillStyle = '#a88a72';
    ctx.fillRect(-62, -40, 124, 7);
    ctx.strokeStyle = '#3a2519';
    ctx.strokeRect(-62, -40, 124, 7);
    // Goods on the counter: clay pots + a little stack of coins
    ctx.fillStyle = '#8e5a3c';
    ctx.strokeStyle = '#3a2519';
    ctx.lineWidth = 1;
    for (const [px, r] of [
      [-34, 6],
      [-18, 5],
      [40, 6.5],
    ] as const) {
      ctx.beginPath();
      ctx.ellipse(px, -46, r, r + 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#f2c272';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(12, -41 - i * 2, 6, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#8e5a3c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-62, 0);
    ctx.lineTo(-62, -40);
    ctx.moveTo(62, 0);
    ctx.lineTo(62, -40);
    ctx.stroke();
    return true;
  }

  if (kind === 'moonProjector') {
    // Melchor's lunar projector: a copper tripod gimbal aiming a pale glass disc at the vault
    const pulse = 0.8 + Math.sin(time * 1.6) * 0.12;
    drawGlow(ctx, 'silver', 0, -120, 96 * pulse, 0.5);
    // light column rising toward the projected moon
    const col = ctx.createLinearGradient(0, -430, 0, -60);
    col.addColorStop(0, 'rgba(226,236,248,0.02)');
    col.addColorStop(1, `rgba(226,236,248,${0.16 * pulse})`);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(-14, -64);
    ctx.lineTo(-48, -430);
    ctx.lineTo(48, -430);
    ctx.lineTo(14, -64);
    ctx.closePath();
    ctx.fill();
    // tripod
    ctx.strokeStyle = '#6b4730';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(0, -46);
    ctx.moveTo(22, 0);
    ctx.lineTo(0, -46);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -46);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(226,236,248,0.22)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // copper column with gear rings
    ctx.fillStyle = '#9c6a3c';
    ctx.fillRect(-7, -118, 14, 74);
    ctx.fillStyle = '#c98c52';
    ctx.fillRect(-7, -118, 4, 74);
    ctx.fillStyle = '#5a3a26';
    ctx.fillRect(5, -118, 2, 74);
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2;
    for (const gy of [-58, -84]) {
      ctx.beginPath();
      ctx.arc(0, gy, 12, 0, Math.PI * 2);
      ctx.stroke();
    }
    // fuel vials: crimson veta + pale moon dust
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#ff4b5e';
    ctx.fillRect(-20, -73, 6, 22);
    ctx.strokeRect(-20, -73, 6, 22);
    ctx.fillStyle = '#f4f7fc';
    ctx.fillRect(14, -73, 6, 22);
    ctx.strokeRect(14, -73, 6, 22);
    // gimbal ring & glass disc
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -140, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -140, 52, 0, Math.PI * 2);
    ctx.stroke();
    const dg = ctx.createRadialGradient(-10, -152, 4, 0, -144, 40);
    dg.addColorStop(0, '#ffffff');
    dg.addColorStop(0.6, '#dfe8f6');
    dg.addColorStop(1, '#9fb3d4');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.ellipse(0, -144, 36, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(160,180,210,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-30, -144);
    ctx.lineTo(30, -144);
    ctx.moveTo(0, -173);
    ctx.lineTo(0, -115);
    ctx.stroke();
    ctx.fillStyle = 'rgba(140,160,190,0.55)';
    ctx.beginPath();
    ctx.arc(0, -146, 9, 0, Math.PI * 2);
    ctx.arc(3, -147, 8, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    return true;
  }

  if (kind === 'moonBanner') {
    const wave = Math.sin(time * 2.1 + prop.x * 0.03) * 6;
    ctx.strokeStyle = '#5a5f70';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -130);
    ctx.stroke();
    ctx.fillStyle = '#c9d3e2';
    ctx.fillRect(-17, -130, 34, 6);
    ctx.fillStyle = '#dfe6f2';
    ctx.strokeStyle = '#f4f7fc';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-13, -124);
    ctx.lineTo(13, -124);
    ctx.lineTo(11 + wave, -36);
    ctx.lineTo(wave, -52);
    ctx.lineTo(-11 + wave, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7c88a6';
    ctx.beginPath();
    ctx.arc(wave * 0.4, -86, 8, 0, Math.PI * 2);
    ctx.arc(wave * 0.4 + 4, -87, 7, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.strokeStyle = 'rgba(124,136,166,0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(wave * 0.6, -62);
    ctx.lineTo(wave * 0.6, -46);
    ctx.stroke();
    return true;
  }

  if (kind === 'moonChalk') {
    // Melchor's chalkboard: copper-framed slate with moon phases and sums
    ctx.strokeStyle = '#6b4730';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(-12, -58);
    ctx.moveTo(18, 0);
    ctx.lineTo(12, -58);
    ctx.stroke();
    ctx.fillStyle = '#1a1d28';
    ctx.fillRect(-34, -104, 68, 50);
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(-34, -104, 68, 50);
    ctx.strokeStyle = 'rgba(226,236,248,0.75)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      const px = -23 + i * 15;
      ctx.beginPath();
      ctx.arc(px, -88, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(226,236,248,0.75)';
      ctx.beginPath();
      if (i === 1) ctx.arc(px, -88, 5, Math.PI * 0.5, Math.PI * 1.5);
      else if (i === 2) ctx.arc(px, -88, 5, 0, Math.PI * 2);
      if (i > 0) ctx.fill();
    }
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-27, -70 + i * 7);
      ctx.lineTo(-27 + 20 + i * 9, -70 + i * 7);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(18, -68, 10, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(226,236,248,0.8)';
    ctx.beginPath();
    ctx.arc(18 + 10, -68, 1.6, 0, Math.PI * 2);
    ctx.fill();
    return true;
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

  if (kind === 'bambooPlanter') {
    const sway = Math.sin(time * 1.35 + prop.x * 0.03) * 2.4;
    drawGlow(ctx, 'amber', 0, -64, 58, 0.14);

    // Optional woven bamboo trellis screen behind larger planters
    if ((prop.scale ?? 1) >= 1.02) {
      ctx.fillStyle = 'rgba(34, 48, 36, 0.84)';
      ctx.strokeStyle = '#5c4128';
      ctx.lineWidth = 2.5;
      ctx.fillRect(-30, -114, 60, 96);
      ctx.strokeRect(-30, -114, 60, 96);
      // Vertical bamboo slats on the screen
      ctx.strokeStyle = 'rgba(136, 178, 122, 0.38)';
      ctx.lineWidth = 2;
      for (let sx = -24; sx <= 24; sx += 8) {
        ctx.beginPath();
        ctx.moveTo(sx, -112);
        ctx.lineTo(sx, -20);
        ctx.stroke();
      }
      // Horizontal lashed cedar crossbars
      ctx.strokeStyle = '#8b6844';
      ctx.lineWidth = 2.2;
      for (const sy of [-92, -62, -34]) {
        ctx.beginPath();
        ctx.moveTo(-30, sy);
        ctx.lineTo(30, sy);
        ctx.stroke();
      }
    }

    // Bamboo stalks (back-to-front) with segmented nodes & leaf clusters
    const stalks = [
      { bx: -14, h: 108, w: 5.5, lean: -5, col: '#2d6844', hi: '#5ea873' },
      { bx: 12, h: 102, w: 5.2, lean: 6, col: '#317049', hi: '#68b47c' },
      { bx: -5, h: 132, w: 6.4, lean: -2, col: '#3c8557', hi: '#78c98b' },
      { bx: 5, h: 122, w: 6.0, lean: 3, col: '#35794e', hi: '#6dbf82' },
      { bx: 18, h: 82, w: 4.5, lean: 8, col: '#2b613f', hi: '#589c6c' },
    ];
    for (let i = 0; i < stalks.length; i++) {
      const s = stalks[i];
      const tipX = s.bx + s.lean + sway * (0.7 + i * 0.1);
      const tipY = -18 - s.h;
      const midX = s.bx + (tipX - s.bx) * 0.45;
      const midY = -18 - s.h * 0.5;

      const grad = ctx.createLinearGradient(s.bx - s.w * 0.5, 0, s.bx + s.w * 0.5, 0);
      grad.addColorStop(0, '#1d442b');
      grad.addColorStop(0.45, s.hi);
      grad.addColorStop(1, s.col);
      ctx.strokeStyle = grad;
      ctx.lineWidth = s.w;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.moveTo(s.bx, -18);
      ctx.quadraticCurveTo(midX, midY, tipX, tipY);
      ctx.stroke();

      // Bamboo node rings every ~24px
      ctx.strokeStyle = '#bce8be';
      ctx.lineWidth = 1.6;
      const segs = Math.floor(s.h / 24);
      for (let k = 1; k <= segs; k++) {
        const t = k / (segs + 0.35);
        const nx = (1 - t) * (1 - t) * s.bx + 2 * (1 - t) * t * midX + t * t * tipX;
        const ny = (1 - t) * (1 - t) * -18 + 2 * (1 - t) * t * midY + t * t * tipY;
        ctx.beginPath();
        ctx.moveTo(nx - s.w * 0.62, ny);
        ctx.lineTo(nx + s.w * 0.62, ny);
        ctx.stroke();

        // Pointed bamboo leaf clusters at upper nodes
        if (k >= 2) {
          const dir = (k + i) % 2 === 0 ? 1 : -1;
          for (let lf = 0; lf < 3; lf++) {
            const ang = dir * (0.35 + lf * 0.36) + sway * 0.015;
            const len = 14 + ((k + lf) % 3) * 4;
            ctx.save();
            ctx.translate(nx, ny);
            ctx.rotate(ang);
            ctx.fillStyle = lf === 1 ? '#64b879' : '#3a8455';
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(dir * len * 0.5, -3.4, dir * len, -0.5);
            ctx.quadraticCurveTo(dir * len * 0.45, 2.8, 0, 0);
            ctx.fill();
            ctx.restore();
          }
        }
      }
    }

    // Moss & river pebbles inside planter top
    ctx.fillStyle = '#335d42';
    ctx.beginPath();
    ctx.ellipse(0, -18, 22, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6c7c77';
    for (const px of [-13, -4, 6, 14]) {
      ctx.beginPath();
      ctx.ellipse(px, -18.5, 4.2, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Carved dark-jade stone & cedar-trimmed planter box
    const boxGrad = ctx.createLinearGradient(-24, -18, 24, 0);
    boxGrad.addColorStop(0, '#2e3836');
    boxGrad.addColorStop(0.5, '#3f4b48');
    boxGrad.addColorStop(1, '#252d2b');
    ctx.fillStyle = boxGrad;
    ctx.strokeStyle = '#8b6a46';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-24, -18, 48, 18);
    ctx.strokeRect(-24, -18, 48, 18);
    // Rim & carved horizontal trim
    ctx.fillStyle = '#4f5d58';
    ctx.fillRect(-27, -21, 54, 5);
    ctx.strokeRect(-27, -21, 54, 5);
    ctx.strokeStyle = 'rgba(140, 210, 168, 0.32)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-18, -9);
    ctx.lineTo(18, -9);
    ctx.stroke();
    return true;
  }

  if (kind === 'bambooSpout') {
    const flow = (time * 3.8) % 1;
    drawGlow(ctx, 'silver', -26, -18, 64, 0.3);

    // Carved mossy bathstone plinth on deck edge
    ctx.fillStyle = '#2d3735';
    ctx.strokeStyle = '#687d76';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-16, -16, 40, 16);
    ctx.strokeRect(-16, -16, 40, 16);
    ctx.fillStyle = '#3b6a4b';
    ctx.fillRect(-15, -18, 38, 4);

    // Vertical bamboo riser pipe behind
    ctx.fillStyle = '#397b50';
    ctx.strokeStyle = '#1d442b';
    ctx.lineWidth = 1.4;
    ctx.fillRect(6, -66, 11, 50);
    ctx.strokeRect(6, -66, 11, 50);
    // Support bamboo fork legs
    ctx.strokeStyle = '#498f60';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-6, -16);
    ctx.lineTo(-4, -46);
    ctx.moveTo(18, -16);
    ctx.lineTo(11, -56);
    ctx.stroke();

    // Node bands on riser
    ctx.strokeStyle = '#b9e8be';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(5, -34);
    ctx.lineTo(18, -34);
    ctx.moveTo(5, -52);
    ctx.lineTo(18, -52);
    ctx.stroke();

    // Tilted horizontal bamboo kakehi spout pouring left into the thermal pool
    ctx.save();
    ctx.translate(14, -56);
    ctx.rotate(-0.24);
    const spoutGrad = ctx.createLinearGradient(0, -6, 0, 6);
    spoutGrad.addColorStop(0, '#78c98a');
    spoutGrad.addColorStop(0.55, '#3b8254');
    spoutGrad.addColorStop(1, '#204b30');
    ctx.fillStyle = spoutGrad;
    ctx.strokeStyle = '#183a24';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(6, -6);
    ctx.lineTo(-48, -5);
    ctx.lineTo(-42, 5);
    ctx.lineTo(6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Twine lashing & bamboo nodes on chute
    ctx.strokeStyle = '#c89e66';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-18, -6);
    ctx.lineTo(-18, 6);
    ctx.moveTo(-2, -6.5);
    ctx.lineTo(-2, 6.5);
    ctx.stroke();
    ctx.restore();

    // Animated warm mineral water stream arcing from (-33, -43) into the pool (-44, 6)
    ctx.strokeStyle = 'rgba(130, 240, 224, 0.72)';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-31, -43);
    ctx.quadraticCurveTo(-43, -24, -44, 8);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(225, 255, 250, 0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -flow * 26;
    ctx.beginPath();
    ctx.moveTo(-31, -43);
    ctx.quadraticCurveTo(-43, -24, -44, 8);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pool surface splash ring & steam curl
    const splashR = 6 + Math.sin(time * 7) * 2;
    ctx.strokeStyle = 'rgba(166, 248, 236, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-44, 7, splashR * 1.5, 2.6, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(222, 252, 246, 0.34)';
    for (let s = 0; s < 3; s++) {
      const sy = 2 - ((flow + s * 0.33) % 1) * 28;
      const sx = -44 + Math.sin(time * 2.5 + s * 2) * 5;
      ctx.beginPath();
      ctx.arc(sx, sy, 4 + s * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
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
  if (variant !== 'antCircular' && variant !== 'mesoPyramid' && variant !== 'aqueductArch' && variant !== 'bathhouse') {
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
  } else if (variant === 'bathhouse') {
    // Enterable Mesoamerican stucco-and-jade bathhouse pavilion ("Termas de la Veta") with circular carved doorway & low stepped steam vent
    const doorX = house.doorX ?? cx;
    if (hasWarmLight) {
      drawGlow(ctx, 'amber', cx, y - h * 0.48, w * 0.72, 0.36 + Math.sin(time * 1.9) * 0.04);
      drawGlow(ctx, 'silver', cx, topY + 4, w * 0.4, 0.16);
    }

    // Gentle rising thermal steam curling from the low stepped roof vent
    ctx.save();
    ctx.strokeStyle = 'rgba(240, 236, 224, 0.28)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const u = ((time * 0.22 + i * 0.26) % 1 + 1) % 1;
      const sx = cx + (i - 1.5) * 18 + Math.sin(u * 5 + i) * 9;
      const sy = topY + 12 - u * 64;
      ctx.globalAlpha = Math.sin(u * Math.PI) * 0.52;
      ctx.beginPath();
      ctx.moveTo(sx, sy + 14);
      ctx.lineTo(sx + Math.sin(u * 7 + i) * 8, sy - 10);
      ctx.stroke();
    }
    ctx.restore();

    // Carved Mesoamerican limestone & jade foundation plinth flush with ground y
    ctx.fillStyle = '#262b2c';
    ctx.strokeStyle = 'rgba(136, 206, 194, 0.44)';
    ctx.lineWidth = 1.6;
    ctx.fillRect(x + 6, y - 20, w - 12, 20);
    ctx.strokeRect(x + 6, y - 20, w - 12, 20);
    drawGrecaBand(ctx, x + 14, y - 16, w - 28, 10, 'rgba(164, 218, 198, 0.26)');

    // Main Mesoamerican terracotta-stucco & limestone walls
    const wallTop = topY + 48;
    const wg = ctx.createLinearGradient(x + 14, 0, x + w - 14, 0);
    wg.addColorStop(0, '#2a1c17');
    wg.addColorStop(0.25, '#4c3227');
    wg.addColorStop(0.75, '#3e271e');
    wg.addColorStop(1, '#241713');
    ctx.fillStyle = wg;
    ctx.fillRect(x + 14, wallTop, w - 28, y - 20 - wallTop);
    ctx.strokeStyle = 'rgba(218, 166, 108, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x + 14, wallTop, w - 28, y - 20 - wallTop);

    // Mesoamerican talud-tablero upper stone frieze band with carved greca reliefs
    ctx.fillStyle = '#2c2220';
    ctx.fillRect(x + 14, wallTop, w - 28, 30);
    ctx.strokeStyle = 'rgba(224, 162, 96, 0.5)';
    ctx.strokeRect(x + 14, wallTop, w - 28, 30);
    drawGrecaBand(ctx, x + 22, wallTop + 6, w - 44, 16, 'rgba(232, 174, 106, 0.44)');

    // Circular carved jade-and-stone windows flanking the central portal
    for (const wx of [x + 56, x + w - 56]) {
      const wy = y - 82;
      const wg2 = ctx.createRadialGradient(wx, wy, 2, wx, wy, 20);
      wg2.addColorStop(0, 'rgba(255, 224, 160, 0.8)');
      wg2.addColorStop(1, 'rgba(136, 208, 188, 0.36)');
      ctx.fillStyle = wg2;
      ctx.beginPath();
      ctx.arc(wx, wy, 18, 0, Math.PI * 2);
      ctx.fill();
      drawCircularRingMotif(ctx, wx, wy, 21, 'rgba(218, 162, 98, 0.72)', 2.4);
      // Simple stone cross-mullion
      ctx.strokeStyle = '#312018';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx - 16, wy);
      ctx.lineTo(wx + 16, wy);
      ctx.moveTo(wx, wy - 16);
      ctx.lineTo(wx, wy + 16);
      ctx.stroke();
    }

    // Stepped Mesoamerican stone cornice & low flat-topped thermal vent monitor (stays clear of overhead platforms!)
    ctx.fillStyle = '#322928';
    ctx.strokeStyle = '#c4905c';
    ctx.lineWidth = 1.6;
    ctx.fillRect(x + 4, wallTop - 16, w - 8, 16);
    ctx.strokeRect(x + 4, wallTop - 16, w - 8, 16);
    ctx.fillStyle = '#253230';
    ctx.fillRect(x + 28, wallTop - 32, w - 56, 16);
    ctx.strokeRect(x + 28, wallTop - 32, w - 56, 16);
    // Low steam monitor vent on crown
    ctx.fillStyle = '#2c221d';
    ctx.fillRect(cx - 46, topY + 6, 92, 16);
    ctx.strokeRect(cx - 46, topY + 6, 92, 16);
    ctx.fillStyle = 'rgba(255, 204, 134, 0.48)';
    ctx.fillRect(cx - 34, topY + 10, 68, 7);
    ctx.fillStyle = '#1e2c2a';
    ctx.fillRect(cx - 56, topY, 112, 8);
    ctx.strokeRect(cx - 56, topY, 112, 8);

    // Small bamboo accents tucked into stone planters at the porch corners
    for (const bx of [x + 24, x + w - 24]) {
      ctx.fillStyle = '#3a6e4b';
      ctx.fillRect(bx - 2, y - 48, 3, 28);
      ctx.fillRect(bx + 3, y - 42, 2.5, 22);
      ctx.fillStyle = '#2a3332';
      ctx.fillRect(bx - 6, y - 24, 14, 8);
    }

    // Circular carved stone entrance portal matching the circular exit arch inside Termas de la Veta
    const archCy = y - 54;
    const archR = 42;
    ctx.fillStyle = '#110a08';
    ctx.beginPath();
    ctx.arc(doorX, archCy, archR + 4, 0, Math.PI * 2);
    ctx.fill();
    // Warm amber-jade interior glow inside the round threshold
    const doorGlow = ctx.createRadialGradient(doorX, archCy + 8, 6, doorX, archCy, archR);
    doorGlow.addColorStop(0, 'rgba(255, 204, 134, 0.72)');
    doorGlow.addColorStop(0.65, 'rgba(196, 118, 66, 0.42)');
    doorGlow.addColorStop(1, 'rgba(116, 208, 188, 0.24)');
    ctx.fillStyle = doorGlow;
    ctx.beginPath();
    ctx.arc(doorX, archCy, archR - 2, 0, Math.PI * 2);
    ctx.fill();
    // Flattened bottom threshold steps meeting y=900 cleanly
    ctx.fillStyle = '#2c2426';
    ctx.fillRect(doorX - 48, y - 16, 96, 16);
    ctx.strokeStyle = '#c8925a';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(doorX - 48, y - 16, 96, 16);

    // Thick carved circular stone arch ring & concentric Mesoamerican glyph ring
    ctx.strokeStyle = '#5c463d';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(doorX, archCy, archR + 2, Math.PI * 0.74, Math.PI * 2.26);
    ctx.stroke();
    drawCircularRingMotif(ctx, doorX, archCy, archR + 9, 'rgba(224, 160, 94, 0.74)', 1.8);
    ctx.fillStyle = '#332928';
    ctx.fillRect(doorX - 48, y - 34, 18, 18);
    ctx.fillRect(doorX + 30, y - 34, 18, 18);

    // Short parted Mesoamerican crimson-and-ochre cloth valance tucked under the top curve of the circular doorway
    const cSway = Math.sin(time * 2.0) * 1.8;
    ctx.fillStyle = '#8b202e';
    ctx.strokeStyle = 'rgba(236, 190, 128, 0.7)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(doorX - 24, archCy - 26);
    ctx.quadraticCurveTo(doorX, archCy - 36, doorX + 24, archCy - 26);
    ctx.lineTo(doorX + 22 + cSway, archCy - 12);
    ctx.quadraticCurveTo(doorX + cSway, archCy - 18, doorX - 22 + cSway, archCy - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Flanking Mesoamerican jade-and-copper pedestal braziers outside the circular portal
    for (const side of [-1, 1]) {
      const lx = doorX + side * 58;
      const ly = y - 34;
      drawGlow(ctx, 'amber', lx, ly - 8, 34, 0.42);
      ctx.fillStyle = '#312624';
      ctx.fillRect(lx - 6, ly, 12, 14);
      ctx.fillStyle = '#b47444';
      ctx.fillRect(lx - 8, ly - 4, 16, 5);
      ctx.fillStyle = '#f8c878';
      ctx.beginPath();
      ctx.ellipse(lx, ly - 8 + Math.sin(time * 4 + side) * 1.2, 4.5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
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

  if (e.kind === 'crystalScarab') {
    // Rolling veta scarab: a faceted crystal boulder (`w: 46, h: 44`) that cracks open, dizzy, after its roll
    const dizzy = e.state === 'recover';
    const rolling = e.state === 'attack';
    const spin = e.x * 0.085 + e.animTime * (rolling ? 9 : 1.5);
    const wob = dizzy ? Math.sin(e.animTime * 14) * 0.22 : 0;
    const jitter = telegraph ? Math.sin(e.animTime * 40) * 1.6 : 0;
    ctx.save();
    ctx.translate(jitter, dizzy ? 4 : 0);

    ctx.fillStyle = 'rgba(0,0,0,0.44)';
    ctx.beginPath();
    ctx.ellipse(0, 21, 22, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!flash) drawGlow(ctx, 'crimson', 0, 0, telegraph ? 46 : 30, telegraph ? 0.75 : dizzy ? 0.3 : 0.45);

    // Legs — tucked in while rolling, splayed when dizzy
    if (!rolling) {
      ctx.strokeStyle = flash ? '#fff' : '#1b1015';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      const spread = dizzy ? 1.6 : 1;
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const ly = -8 + i * 8;
          ctx.beginPath();
          ctx.moveTo(side * 14, ly);
          ctx.lineTo(side * (18 + 5 * spread), ly + 6 * spread);
          ctx.lineTo(side * (20 + 8 * spread), 18);
          ctx.stroke();
        }
      }
    }

    ctx.rotate(spin + wob);
    const R = 18;
    const n = 7;
    const angs: number[] = [];
    for (let k = 0; k < n; k++) angs.push((k * Math.PI * 2) / n + 0.3 + Math.sin(k * 5.1) * 0.12);
    for (let k = 0; k < n; k++) {
      const a0 = angs[k];
      const a1 = angs[(k + 1) % n];
      const light = 0.5 + 0.5 * Math.cos((a0 + a1) / 2 + 2.3);
      ctx.fillStyle = flash
        ? '#fff'
        : `rgb(${Math.round(96 + 150 * light)},${Math.round(18 + 92 * light)},${Math.round(30 + 90 * light)})`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a0) * R, Math.sin(a0) * R);
      ctx.lineTo(Math.cos(a1) * R, Math.sin(a1) * R);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = flash ? '#fff' : '#2a0a10';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let k = 0; k <= n; k++) {
      const a = angs[k % n];
      if (k === 0) ctx.moveTo(Math.cos(a) * R, Math.sin(a) * R);
      else ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R);
    }
    ctx.stroke();
    // facet seams + the scarab silhouette at the core
    ctx.strokeStyle = flash ? '#fff' : 'rgba(255,190,190,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let k = 0; k < n; k++) {
      const a = angs[k];
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R);
    }
    ctx.stroke();
    ctx.fillStyle = flash ? '#fff' : dizzy ? '#f6d9a2' : '#3a0a12';
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    if (dizzy && !flash) {
      // pale underside showing: the soft belly is the opening
      ctx.fillStyle = 'rgba(246,217,162,0.55)';
      ctx.beginPath();
      ctx.arc(0, 0, R - 2, 0.2, Math.PI - 0.2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(-6, -8, 4, 2.4, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Dizzy stars orbiting the cracked shell
    if (dizzy && !flash) {
      for (let i = 0; i < 3; i++) {
        const a = e.animTime * 5 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = `rgba(255,236,170,${0.5 + Math.sin(a * 3) * 0.2})`;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 16, -26 + Math.sin(a) * 5, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return true;
  }

  if (e.kind === 'loomAutomaton') {
    // Expressive articulated brass-and-ivory weaver automaton with 2-jointed legs,
    // snapping shuttle pincers, ratcheted bobbin abdomen & vibrating cuttable silver tripwire (`w: 42, h: 34`)
    const whip = e.state === 'attack';
    const pull = telegraph;
    const stun = (e.stunTimer ?? 0) > 0;
    const crouch = pull ? 4.5 : stun ? 6.5 : 0;
    const bodyPitch = pull ? -0.22 : whip ? 0.16 : stun ? 0.24 : Math.sin(e.animTime * 4.5) * 0.03;

    // World-space stretched silver tripwire & anchored floor stake (visually legible & cuttable!)
    if (e.tetherActive && e.tetherX !== undefined && e.tetherY !== undefined) {
      const rx = e.tetherX - (e.x + e.w * 0.5);
      const ry = e.tetherY - (e.y + e.h * 0.5);
      const snareHot = (e.snareTimer ?? 0) > 0;
      const strum = Math.sin(e.animTime * 46) * (pull ? 2.6 : snareHot ? 3.4 : 1.2);
      const midX = rx * 0.5;
      const midY = ry * 0.5 + strum;

      // Outer filament glow + taut core + warning tension beads
      ctx.strokeStyle = snareHot ? 'rgba(255, 214, 110, 0.42)' : 'rgba(143, 212, 250, 0.38)';
      ctx.lineWidth = snareHot ? 7 : 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(midX, midY, rx, ry);
      ctx.stroke();

      ctx.strokeStyle = snareHot ? '#ffe89e' : '#e6f6ff';
      ctx.lineWidth = snareHot ? 2.8 : 2.1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(midX, midY, rx, ry);
      ctx.stroke();

      for (const u of [0.33, 0.67]) {
        const bx = 2 * (1 - u) * u * midX + u * u * rx;
        const by = 2 * (1 - u) * u * midY + u * u * ry;
        ctx.fillStyle = snareHot ? '#ffd97a' : '#8fd4fa';
        ctx.beginPath();
        ctx.arc(bx, by, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Anchored copper piton stake hammered into ground
      ctx.fillStyle = '#242b3c';
      ctx.strokeStyle = '#df9e5a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(rx - 5, ry - 8);
      ctx.lineTo(rx + 5, ry - 8);
      ctx.lineTo(rx, ry + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.save();
    ctx.scale(e.facing, 1);

    // Contact shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 17, 20, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!flash) drawGlow(ctx, pull ? 'amber' : 'silver', 0, -2, pull ? 46 : 30, pull ? 0.56 : 0.25);

    // 4 multi-jointed 2-bone brass arachnid legs (femur up -> riveted brass knee -> needle foot on ground)
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const side of [-1, 1] as const) {
      for (let li = 0; li < 2; li++) {
        const phase = e.animTime * (whip ? 24 : pull ? 16 : 9) + li * 2.2 + (side < 0 ? 0 : Math.PI * 0.7);
        const stride = stun ? 0 : Math.sin(phase) * (whip ? 7 : 4.5);
        const lift = stun ? 0 : Math.max(0, -Math.cos(phase)) * (whip ? 5 : 3);
        const hipX = side * (8 + li * 4);
        const hipY = 1 + crouch * 0.5;
        const kneeX = side * (19 + li * 5) + stride * 0.3;
        const kneeY = -10 + crouch * 0.7 - li * 2 - lift * 0.5;
        const footX = side * (22 + li * 5) + stride;
        const footY = 17 - lift;

        ctx.strokeStyle = flash ? '#fff' : '#1b2231';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(hipX, hipY);
        ctx.lineTo(kneeX, kneeY);
        ctx.lineTo(footX, footY);
        ctx.stroke();

        ctx.strokeStyle = flash ? '#fff' : '#c98c52';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Brass knee hinge rivet
        if (!flash) {
          ctx.fillStyle = '#ffe2ab';
          ctx.beginPath();
          ctx.arc(kneeX, kneeY, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Pitch & squash chassis rig
    ctx.translate(0, crouch);
    ctx.rotate(bodyPitch);
    if (pull) ctx.scale(1.1, 0.9);
    else if (whip) ctx.scale(1.15, 0.87);

    // Segmented armored copper & ivory rear abdomen housing filament spool
    ctx.fillStyle = flash ? '#fff' : '#252d3f';
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-9, -3, 12, 10, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Geared silver bobbin spinning atop abdomen
    ctx.save();
    ctx.translate(-9, -14);
    ctx.rotate(stun ? 0 : e.animTime * (pull ? 15 : whip ? 22 : 4.2));
    ctx.fillStyle = flash ? '#fff' : '#1b2232';
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = pull ? '#ffe49e' : '#9fe2ff';
    ctx.lineWidth = 1.5;
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -6.5, Math.sin(a) * -6.5);
      ctx.lineTo(Math.cos(a) * 6.5, Math.sin(a) * 6.5);
      ctx.stroke();
    }
    ctx.restore();

    // Ivory porcelain thorax shield
    const bodyG = ctx.createLinearGradient(-4, -12, 14, 10);
    bodyG.addColorStop(0, flash ? '#fff' : '#f0ebe1');
    bodyG.addColorStop(1, flash ? '#fff' : '#aba496');
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = '#181e2c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(5, -1, 13, 10.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Articulated copper shuttle pincers snapping in front!
    const snap = stun ? 0.35 : pull ? 0.45 : whip ? -0.15 : Math.sin(e.animTime * 8) * 0.1;
    if (!flash) {
      for (const s of [-1, 1] as const) {
        ctx.save();
        ctx.translate(15, 2);
        ctx.rotate(s * (0.3 + snap));
        ctx.fillStyle = '#c98c52';
        ctx.strokeStyle = '#181e2c';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.quadraticCurveTo(10, -s * 5, 13, 0);
        ctx.lineTo(0, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Glowing optical visor eye + crimson fuel vial accent
    ctx.fillStyle = flash ? '#fff' : stun ? '#5f738e' : pull ? '#ffd97a' : '#8ad6ff';
    ctx.beginPath();
    ctx.arc(11, -3, 3.8, 0, Math.PI * 2);
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = '#ff4b5e';
      ctx.fillRect(-3, -6, 3.5, 8);
    }

    // Dizzy stars when thread is cut & automaton stunned
    if (stun && !flash) {
      for (let k = 0; k < 3; k++) {
        const a = e.animTime * 5.2 + (k * Math.PI * 2) / 3;
        ctx.fillStyle = '#ffe89c';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 14, -22 + Math.sin(a) * 4, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return true;
  }

  if (e.kind === 'tuningMoth') {
    // Expressive banking lunar resonance moth with split-prong tuning-fork wings,
    // holographic wing membranes, segmented silk tail & feathered antennae (`w: 40, h: 32`)
    const stun = (e.stunTimer ?? 0) > 0;
    const dive = e.state === 'attack';
    const flapSpeed = stun ? 3.5 : telegraph ? 38 : dive ? 28 : 16;
    const flap = Math.sin(e.animTime * flapSpeed);
    const tilt = stun ? Math.sin(e.animTime * 8) * 0.25 : (e.tiltAngle ?? 0);

    ctx.save();
    ctx.scale(e.facing, 1);
    ctx.rotate(tilt * e.facing);

    if (!flash) drawGlow(ctx, telegraph ? 'amber' : 'silver', 0, 0, telegraph ? 52 : 34, telegraph ? 0.58 : 0.3);

    // Expanding standing-wave acoustic ring during telegraph charge
    if (telegraph && !flash) {
      const waveR = 18 + ((e.animTime * 48) % 24);
      ctx.strokeStyle = `rgba(255, 224, 152, ${Math.max(0.15, 1 - (waveR - 18) / 24)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, waveR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Twin vibrating split-prong steel tuning-fork wings with translucent iridescent membranes & afterimage trails
    for (const side of [-1, 1] as const) {
      ctx.save();
      ctx.rotate(side * (0.26 + flap * 0.48));
      // Translucent shimmering resonance membrane
      ctx.fillStyle = flash ? '#fff' : telegraph ? 'rgba(255, 222, 138, 0.32)' : 'rgba(155, 226, 255, 0.28)';
      ctx.strokeStyle = flash ? '#fff' : 'rgba(218, 244, 255, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.quadraticCurveTo(side * 16, -24, side * 26, -16);
      ctx.quadraticCurveTo(side * 22, -4, 0, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Split tuning-fork metallic tines
      ctx.strokeStyle = flash ? '#fff' : stun ? '#7f93ad' : '#e4f3ff';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(side * 10, -16, side * 19, -22);
      ctx.moveTo(side * 7, -9);
      ctx.quadraticCurveTo(side * 18, -11, side * 25, -14);
      ctx.stroke();

      // Brass wing-node jewel
      if (!flash) {
        ctx.fillStyle = telegraph ? '#ffd97a' : '#df9e5a';
        ctx.beginPath();
        ctx.arc(side * 15, -12, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Articulated 3-segment curved silk abdomen trailing smoothly with flutter
    const tailWag = Math.sin(e.animTime * 9) * 2.4;
    if (!flash) {
      for (let seg = 2; seg >= 0; seg--) {
        const sx = -7 - seg * 4.5;
        const sy = 3 + seg * 1.6 + tailWag * (seg * 0.35);
        ctx.fillStyle = seg % 2 === 0 ? '#243044' : '#d8d2c6';
        ctx.strokeStyle = '#181e2c';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 5.2 - seg * 0.8, 4 - seg * 0.6, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Slender ivory & brushed-copper thorax
    const bodyG = ctx.createRadialGradient(2, -1, 2, 0, 1, 11);
    bodyG.addColorStop(0, flash ? '#fff' : '#f4efe6');
    bodyG.addColorStop(1, flash ? '#fff' : '#a8a296');
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = '#1c2232';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(2, 1, 9.5, 6.8, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#df9e5a';
    ctx.fillRect(-1, -5, 5, 11);

    // Feathered crescent antennae reacting to airflow
    if (!flash) {
      const antFlutter = Math.sin(e.animTime * 12) * 2;
      ctx.strokeStyle = '#cfe4f8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(8, -4);
      ctx.quadraticCurveTo(15, -13 + antFlutter, 20, -14 + antFlutter);
      ctx.moveTo(9, -1);
      ctx.quadraticCurveTo(16, -7 - antFlutter, 21, -7 - antFlutter);
      ctx.stroke();
    }

    // Large faceted optic eye
    ctx.fillStyle = stun ? '#6c809e' : telegraph ? '#ffd97a' : '#8ad6ff';
    ctx.beginPath();
    ctx.arc(8, 0, 3.1, 0, Math.PI * 2);
    ctx.fill();

    // Dizzy stars orbiting head when grounded/stunned by sacred bell
    if (stun && !flash) {
      for (let k = 0; k < 3; k++) {
        const a = e.animTime * 5.5 + (k * Math.PI * 2) / 3;
        ctx.fillStyle = '#ffe89c';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 14, -14 + Math.sin(a) * 4, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return true;
  }

  if (e.kind === 'prismaticSentinel') {
    // Articulated hydraulic beetle-golem with rotating dorsal crystal prism core and
    // swivel-arm concave lunar-glass counter-mirror shield (`w: 48, h: 46`)
    const lunge = e.state === 'attack';
    const stun = (e.stunTimer ?? 0) > 0;
    const vuln = e.state === 'recover' || stun;
    const charge = e.mirrorCharge ?? 0;
    const shieldLit = telegraph || charge > 0;
    const braceCrouch = telegraph ? 3.5 : vuln ? 4.5 : 0;

    ctx.save();
    ctx.scale(e.facing, 1);

    ctx.fillStyle = 'rgba(0,0,0,0.44)';
    ctx.beginPath();
    ctx.ellipse(0, 22, 24, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!flash) {
      drawGlow(ctx, shieldLit ? 'amber' : 'silver', 6, -2, shieldLit ? 58 : 36, shieldLit ? 0.62 : 0.28);
    }

    // 4 heavy hydraulic brass piston legs (2-segment articulated struts)
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const lx of [-15, -5, 7]) {
      const phase = e.animTime * (lunge ? 20 : 7) + lx * 0.4;
      const step = stun || telegraph ? 0 : Math.sin(phase) * 4.5;
      const lift = stun || telegraph ? 0 : Math.max(0, -Math.cos(phase)) * 3.5;
      const kneeX = lx - 2 + step * 0.4;
      const kneeY = 14 + braceCrouch * 0.4 - lift * 0.5;
      const footX = lx + step;
      const footY = 22 - lift;
      ctx.strokeStyle = flash ? '#fff' : '#181e2c';
      ctx.lineWidth = 4.8;
      ctx.beginPath();
      ctx.moveTo(lx, 7 + braceCrouch);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();
      ctx.strokeStyle = flash ? '#fff' : '#b5794a';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }

    ctx.translate(0, braceCrouch);

    // Exposed glowing faceted dorsal prism core perched atop the spine (critical weakpoint for Pogo!)
    const crystalColor = flash ? '#fff' : stun ? '#ff7c88' : charge > 0 ? '#ffe49e' : '#8ce4ff';
    ctx.save();
    ctx.translate(-3, -18);
    ctx.rotate(stun ? -0.35 : Math.sin(e.animTime * 3.2) * 0.14);
    ctx.fillStyle = crystalColor;
    ctx.strokeStyle = '#eef8ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(9, -2);
    ctx.lineTo(0, 7);
    ctx.lineTo(-9, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Heavy armored graphite carapace with exposed rear power cell
    const hullG = ctx.createRadialGradient(-2, -4, 4, -4, 0, 20);
    hullG.addColorStop(0, flash ? '#fff' : '#323d56');
    hullG.addColorStop(1, flash ? '#fff' : '#141926');
    ctx.fillStyle = hullG;
    ctx.strokeStyle = '#df9e5a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-4, 0, 18, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing vulnerable rear power cell (critical weakpoint when flanking behind!)
    ctx.fillStyle = flash ? '#fff' : vuln || !telegraph ? '#ffd97a' : '#8ad6ff';
    ctx.strokeStyle = '#181e2c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-19, -2, 5.5, 9.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Articulated brass boom arm supporting the concave lunar-glass counter-mirror shield
    ctx.strokeStyle = flash ? '#fff' : '#c98c52';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(6, -4);
    ctx.lineTo(vuln ? 10 : 17, vuln ? 4 : -1);
    ctx.stroke();

    ctx.save();
    ctx.translate(vuln ? 11 : 18, vuln ? 5 : -1);
    ctx.rotate(vuln ? 0.42 : telegraph ? -0.06 : 0);
    const sg = ctx.createLinearGradient(-4, -22, 12, 22);
    sg.addColorStop(0, '#f4faff');
    sg.addColorStop(0.45, charge > 0 ? '#ffe5a8' : '#a4deff');
    sg.addColorStop(1, '#3b5878');
    ctx.fillStyle = flash ? '#fff' : sg;
    ctx.strokeStyle = shieldLit ? '#ffd97a' : '#e9e4da';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 21, -Math.PI * 0.46, Math.PI * 0.46);
    ctx.quadraticCurveTo(6, 0, Math.cos(-Math.PI * 0.46) * 21, Math.sin(-Math.PI * 0.46) * 21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rainbow prismatic caustic shimmer streaks inside mirror when charged!
    if (!flash && (charge > 0 || telegraph)) {
      ctx.strokeStyle = 'rgba(255, 228, 148, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(6, -11);
      ctx.lineTo(13, -3);
      ctx.moveTo(7, 4);
      ctx.lineTo(14, 11);
      ctx.stroke();
    }
    ctx.restore();

    // Refractive prismatic cone telegraph right before firing tri-beam orbs
    if (telegraph && !flash) {
      const coneG = ctx.createLinearGradient(18, 0, 92, 0);
      coneG.addColorStop(0, charge > 0 ? 'rgba(255, 224, 132, 0.44)' : 'rgba(182, 234, 255, 0.34)');
      coneG.addColorStop(1, 'rgba(155, 224, 255, 0)');
      ctx.fillStyle = coneG;
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(92, -32);
      ctx.lineTo(92, 32);
      ctx.closePath();
      ctx.fill();
    }

    if (stun && !flash) {
      for (let k = 0; k < 3; k++) {
        const a = e.animTime * 5.2 + (k * Math.PI * 2) / 3;
        ctx.fillStyle = '#a8e6ff';
        ctx.beginPath();
        ctx.arc(-3 + Math.cos(a) * 14, -34 + Math.sin(a) * 4, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
    return true;
  }

  if (e.kind === 'moonAcolyte') {
    // Lunar convert: silver-tabarded ant bearing a pale moon-disc staff (`w: 40, h: 58`)
    const breath = Math.sin(e.animTime * 4) * 1.4;
    const robeSway = Math.sin(e.animTime * 5.2) * 3;
    const lift = telegraph ? -10 : e.state === 'recover' ? 6 : 0;
    ctx.save();
    ctx.scale(e.facing, 1);

    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 28, 16, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const rGrad = ctx.createLinearGradient(-14, -14, 14, 24);
    rGrad.addColorStop(0, flash ? '#fff' : '#3a4054');
    rGrad.addColorStop(1, flash ? '#fff' : '#161a24');
    ctx.fillStyle = rGrad;
    ctx.strokeStyle = flash ? '#fff' : '#8c99b8';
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
      // pale stole with the crescent of the Común
      ctx.fillStyle = '#e6ecf6';
      ctx.fillRect(-10, -14 + breath, 20, 4.5);
      ctx.fillRect(-3.5, -9 + breath, 7, 30);
      ctx.fillStyle = '#7c88a6';
      ctx.beginPath();
      ctx.arc(0, 4 + breath, 4.2, 0, Math.PI * 2);
      ctx.arc(1.8, 3.6 + breath, 3.6, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
    }

    ctx.fillStyle = flash ? '#fff' : '#20242f';
    ctx.beginPath();
    ctx.ellipse(2, -20 + breath, 9.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = flash ? '#fff' : '#a4b0c8';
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
      drawGlow(ctx, 'silver', 17, -36 + breath + lift, telegraph ? 36 : 20, telegraph ? 0.9 : 0.5);
      ctx.fillStyle = telegraph ? '#ffffff' : '#cfe6ff';
      ctx.beginPath();
      ctx.arc(6.5, -21 + breath, 2.4, 0, Math.PI * 2);
      ctx.fill();

      // copper staff crowned by the moon disc
      ctx.strokeStyle = '#6f6a62';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(14, 24);
      ctx.lineTo(17, -32 + breath + lift);
      ctx.stroke();
      ctx.strokeStyle = '#c9d3e2';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(17, -36 + breath + lift, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = telegraph ? '#ffffff' : '#e6ecf6';
      ctx.beginPath();
      ctx.arc(17, -36 + breath + lift, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(140,160,190,0.7)';
      ctx.beginPath();
      ctx.arc(17, -36 + breath + lift, 5.5, Math.PI * 0.5, Math.PI * 1.5);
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
    // Iridescent jade/teal aquatic swimmer of cenote pools & canals (`w: 44, h: 30`): swims on the
    // surface with paddling legs, folded wings and a wake; hovers only when over dry ground
    const swimming = e.swimSurfaceY !== undefined;
    const blend = e.swimBlend ?? (swimming ? 1 : 0);
    const surfaceRel = swimming ? (e.swimSurfaceY as number) - (e.y + e.h * 0.5) : 0;
    const bob = Math.sin(e.animTime * (4.2 - blend * 1.4)) * (3.6 - blend * 2.0);
    const flap = Math.sin(e.animTime * (22 - blend * 15)) * (9.5 - blend * 7.0);
    const swimPhase = e.animTime * (6.2 + blend * 2.0);
    if (swimming) {
      // Wake: ripples around the body and two trailing lines on the water
      ctx.save();
      ctx.translate(0, surfaceRel);
      drawSurfaceRipples(ctx, 0, 0, e.animTime, 30, 0.42 * blend, '#bff6f9', 1.25);
      ctx.strokeStyle = `rgba(200, 250, 246, ${0.46 * blend})`;
      ctx.lineWidth = 1.3;
      for (const off of [-3, 3]) {
        ctx.beginPath();
        ctx.moveTo(-e.facing * 14, off);
        ctx.quadraticCurveTo(-e.facing * 30, off * 2 + Math.sin(e.animTime * 4.2) * 1.4, -e.facing * 52, off * 3);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.save();
    ctx.translate(0, bob);
    ctx.scale(e.facing, 1);
    ctx.rotate(e.swimPitch ?? (swimming ? -0.03 : 0));

    drawGlow(ctx, 'silver', 0, 0, 34, telegraph ? 0.55 : 0.28);

    // Four thin legs: paddling smoothly under the surface while swimming, dangling while hovering
    if (!flash) {
      ctx.strokeStyle = 'rgba(160, 236, 228, 0.75)';
      ctx.lineWidth = 1.1;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const baseX = -9 + i * 6;
        const sweep = Math.sin(swimPhase + i * 1.55) * (1.5 + blend * 3.2);
        ctx.globalAlpha = 0.85 - blend * 0.25;
        ctx.beginPath();
        ctx.moveTo(baseX, 5);
        ctx.lineTo(baseX + 3 + sweep * 0.4, surfaceRel - bob + 6);
        ctx.lineTo(baseX - 3 + sweep, surfaceRel - bob + 11);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Translucent gossamer water-skimmer wings (smoothly fold along the back as blend approaches 1)
    if (!flash) {
      ctx.fillStyle = 'rgba(138, 240, 232, 0.34)';
      ctx.strokeStyle = 'rgba(196, 252, 248, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(-6 - blend * 3, -10 + blend * 3 + flap * 0.5, 16, 6 - blend * 2, -0.35 - blend * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(4 - blend * 7, -8 + blend * 2 - flap * 0.5, 14, 5 - blend * 1.5, 0.25 + blend * 0.2, 0, Math.PI * 2);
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
  if (
    npc.visual !== 'antCitizen' &&
    npc.visual !== 'antZealot' &&
    npc.visual !== 'antMerchant' &&
    npc.visual !== 'moonConvert' &&
    npc.visual !== 'moonEngineer' &&
    npc.visual !== 'stagBeetle'
  ) {
    return false;
  }

  if (npc.visual === 'moonEngineer') {
    drawMelchor(ctx, time, breath, animKind === 'talking', drawGlow);
    return true;
  }

  if (npc.visual === 'stagBeetle') {
    drawStagBeetle(
      ctx,
      time,
      breath,
      facing,
      tilt,
      lookPitch,
      eyeGazeX,
      eyeGazeY,
      lookAtPlayer,
      animKind === 'talking',
      isHostile,
      drawGlow
    );
    return true;
  }

  const isConvert = npc.visual === 'moonConvert';
  const isZealot = npc.visual === 'antZealot';
  const isMerchant = npc.visual === 'antMerchant';
  const isTalking = animKind === 'talking';
  const twitch =
    Math.sin(time * (isTalking ? 10 : 4.2) + npc.x * 0.04) * (isTalking ? 4.0 : 2.2) +
    antennaePerp * 6;
  const gesture = isTalking ? Math.sin(time * 8 + npc.x) : Math.sin(time * 2 + npc.x) * 0.28;

  if (!isHostile) {
    drawGlow(ctx, isConvert || isMerchant ? 'silver' : isZealot ? 'crimson' : 'amber', 0, -40, 44, isMerchant ? 0.3 : isConvert ? 0.22 : isZealot ? 0.26 : 0.18);
  }

  ctx.save();
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  // The merchant carries a bulging coin pouch that swings as he talks
  if (isMerchant) {
    const pouchSwing = Math.sin(time * (isTalking ? 7 : 2.2) + npc.x) * 3;
    ctx.save();
    ctx.translate(-16, -30 + breath * 0.6);
    ctx.rotate(0.3 + pouchSwing * 0.04);
    ctx.fillStyle = '#6b4a2e';
    ctx.strokeStyle = '#c88c52';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-3, -6);
    ctx.quadraticCurveTo(-12, 4, -8, 13);
    ctx.quadraticCurveTo(0, 17, 8, 13);
    ctx.quadraticCurveTo(12, 4, 3, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#e0a56a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4, -6);
    ctx.lineTo(4, -6);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = isConvert ? '#2d3140' : isZealot ? '#3b111a' : '#2f201c';
  ctx.strokeStyle = isConvert ? '#7c88a6' : isZealot ? '#982c3c' : '#6c4f42';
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

  ctx.fillStyle = isConvert ? '#3a3f52' : isZealot ? '#691826' : '#614232';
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

  ctx.fillStyle = isConvert ? '#e6ecf6' : isZealot ? '#d68f4c' : isMerchant ? '#e0a56a' : '#64a89e';
  ctx.fillRect(-10, -44 + breath, 20, 4);
  if (isMerchant) {
    // Copper balance scale held out: the merchant's badge of office
    ctx.strokeStyle = '#6c4836';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(19, -28 + breath - gesture * 2);
    ctx.lineTo(26, -52 + breath - gesture * 2);
    ctx.stroke();
    ctx.strokeStyle = '#c88c52';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(16, -52 + breath - gesture * 2);
    ctx.lineTo(36, -52 + breath - gesture * 2);
    ctx.stroke();
    for (const sx of [16, 36]) {
      ctx.beginPath();
      ctx.moveTo(sx, -52 + breath - gesture * 2);
      ctx.lineTo(sx - 3, -42 + breath - gesture * 2);
      ctx.moveTo(sx, -52 + breath - gesture * 2);
      ctx.lineTo(sx + 3, -42 + breath - gesture * 2);
      ctx.stroke();
      ctx.fillStyle = '#b5794a';
      ctx.beginPath();
      ctx.ellipse(sx, -41 + breath - gesture * 2, 4.5, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2c272';
    ctx.beginPath();
    ctx.arc(16, -44.5 + breath - gesture * 2, 2.2, 0, Math.PI * 2);
    ctx.arc(36, -44.5 + breath - gesture * 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (isConvert) {
    // the Común's crescent stamped on the breast
    ctx.fillStyle = '#7c88a6';
    ctx.beginPath();
    ctx.arc(0, -30 + breath, 4.4, 0, Math.PI * 2);
    ctx.arc(2, -30.5 + breath, 3.8, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    // and a small moon disc carried on the back
    ctx.fillStyle = '#e6ecf6';
    ctx.beginPath();
    ctx.arc(-17, -24 + breath * 0.6, 4, 0, Math.PI * 2);
    ctx.fill();
    // and a spool of silver thread at the belt
    ctx.save();
    ctx.translate(-12, -12 + breath * 0.4);
    ctx.rotate(-0.25 + Math.sin(time * 2.2 + npc.x) * 0.05);
    ctx.fillStyle = '#e6ecf6';
    ctx.strokeStyle = '#7c88a6';
    ctx.lineWidth = 1;
    ctx.fillRect(-3.5, -4, 7, 9);
    ctx.strokeRect(-3.5, -4, 7, 9);
    ctx.strokeStyle = '#9aa8c4';
    ctx.beginPath();
    for (const ly of [-2.2, 0, 2.2]) {
      ctx.moveTo(-3.5, ly);
      ctx.lineTo(3.5, ly);
    }
    ctx.stroke();
    ctx.fillStyle = '#b5794a';
    ctx.fillRect(-4.5, -5, 9, 1.8);
    ctx.fillRect(-4.5, 4.2, 9, 1.8);
    ctx.restore();
  }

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

  ctx.strokeStyle = isConvert ? '#a4b0c8' : isZealot ? '#b86872' : '#a88a72';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-3, -10);
  ctx.lineTo(-9, -21 - twitch * 0.4);
  ctx.lineTo(-16, -18 - twitch * 0.2);
  ctx.moveTo(4, -10);
  ctx.lineTo(10, -22 - twitch * 0.4);
  ctx.lineTo(17, -19 - twitch * 0.2);
  ctx.stroke();

  ctx.fillStyle = isConvert ? '#262b38' : isZealot ? '#2a131a' : '#3a261f';
  ctx.strokeStyle = '#0d080a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10.5, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (isConvert) {
    // A hood of woven silver thread over the crown (the convert dresses for the east)
    ctx.fillStyle = '#dfe6f0';
    ctx.strokeStyle = '#8d9bb4';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-11.2, -1.5);
    ctx.quadraticCurveTo(-10, -15.5, 2, -13.5);
    ctx.quadraticCurveTo(11.5, -11.5, 11, -2.5);
    ctx.quadraticCurveTo(5, -8.5, -11.2, -1.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(140, 158, 186, 0.6)';
    ctx.beginPath();
    ctx.moveTo(-8, -4.5);
    ctx.quadraticCurveTo(-6, -12, 2, -11.5);
    ctx.moveTo(-10, -2);
    ctx.quadraticCurveTo(-8.5, -10.5, 0, -13);
    ctx.stroke();
    ctx.fillStyle = '#b5794a';
    ctx.beginPath();
    ctx.arc(-10.4, -2.6, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (isMerchant) {
    // Wide copper merchant's hat with a coin on the band
    ctx.fillStyle = '#b5794a';
    ctx.strokeStyle = '#5c3a22';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, -8, 19, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-9, -9);
    ctx.quadraticCurveTo(-7, -18, 0, -17);
    ctx.quadraticCurveTo(8, -17, 9, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f2c272';
    ctx.beginPath();
    ctx.arc(0, -11, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  const mOpen = isTalking ? Math.abs(Math.sin(time * 16 + npc.x)) * 2 : 0;
  ctx.strokeStyle = '#d4c2ae';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(3, 8);
  ctx.lineTo(6 + mOpen, 12);
  ctx.moveTo(7, 8);
  ctx.lineTo(10 + mOpen, 12);
  ctx.stroke();

  ctx.fillStyle = isConvert ? (isHostile ? '#e63345' : '#cfe6ff') : isHostile || isZealot ? '#e63345' : '#f2c272';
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

/**
 * Maestro Kuwagata — Japanese stag beetle (kuwagata-mushi) bathhouse keeper who settled in the
 * Mesoamerican ant city long ago. Glossy mahogany carapace & elytra shell, prominent curved
 * serrated mandibles, Mesoamerican crimson-and-jade bath apron, and a cedar water ladle.
 */
function drawStagBeetle(
  ctx: CanvasRenderingContext2D,
  time: number,
  breath: number,
  facing: 1 | -1,
  tilt: number,
  lookPitch: number,
  eyeGazeX: number,
  eyeGazeY: number,
  lookAtPlayer: boolean,
  isTalking: boolean,
  isHostile: boolean,
  drawGlow: DrawGlowFn
): void {
  const gesture = isTalking ? Math.sin(time * 7.5) : Math.sin(time * 1.9) * 0.25;
  const mandibleSpread = isTalking ? Math.abs(Math.sin(time * 11)) * 0.14 : Math.sin(time * 1.6) * 0.03;

  if (!isHostile) {
    drawGlow(ctx, 'amber', 0, -44, 52, 0.24);
  }

  ctx.save();
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  // Glossy dark-mahogany elytra (beetle wing shell) arching behind the torso
  const shellGrad = ctx.createLinearGradient(-22, -52, -4, -10);
  shellGrad.addColorStop(0, '#5c2a1d');
  shellGrad.addColorStop(0.55, '#331611');
  shellGrad.addColorStop(1, '#1a0b09');
  ctx.fillStyle = shellGrad;
  ctx.strokeStyle = '#9e5d3c';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(-10, -30 + breath * 0.6, 13, 19, -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Specular carapace sheen along wing case
  ctx.strokeStyle = 'rgba(244, 194, 146, 0.34)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(-13, -34 + breath * 0.6, 9, Math.PI * 1.05, Math.PI * 1.55);
  ctx.stroke();

  // Sturdy beetle legs with tarsi
  ctx.strokeStyle = '#1b0d0b';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  for (const [lx0, lx1] of [
    [-9, -14],
    [-2, -4],
    [4, 6],
    [10, 14],
  ]) {
    ctx.beginPath();
    ctx.moveTo(lx0, -14);
    ctx.lineTo(lx1, 0);
    ctx.stroke();
  }

  // Broad armored prothorax & torso
  const torsoGrad = ctx.createLinearGradient(-12, -54, 12, -12);
  torsoGrad.addColorStop(0, '#4d2319');
  torsoGrad.addColorStop(0.6, '#2a120e');
  torsoGrad.addColorStop(1, '#180a08');
  ctx.fillStyle = torsoGrad;
  ctx.strokeStyle = '#120706';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-12, -50 + breath);
  ctx.quadraticCurveTo(-16, -28, -13, -11);
  ctx.lineTo(13, -11);
  ctx.quadraticCurveTo(16, -28, 12, -50 + breath);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Mesoamerican crimson-and-jade bathhouse apron & woven ochre sash
  ctx.fillStyle = '#7e1e2c';
  ctx.strokeStyle = '#d49a5a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-10, -34 + breath);
  ctx.lineTo(11, -34 + breath);
  ctx.lineTo(13, -8);
  ctx.lineTo(-9, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Jade waist sash & stepped Mesoamerican trim
  ctx.fillStyle = '#4f9c88';
  ctx.fillRect(-12, -37 + breath, 24, 5);
  ctx.fillStyle = '#e2b270';
  ctx.fillRect(-6, -15, 13, 3);

  // Forearm holding a carved cedar bathwater ladle (gourd/wooden dipper)
  ctx.strokeStyle = '#24100d';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(9, -40 + breath);
  ctx.quadraticCurveTo(18, -34 + breath, 20, -28 + breath - gesture * 3);
  ctx.stroke();
  // Ladle handle & cup
  ctx.strokeStyle = '#9c683d';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(15, -23 + breath - gesture * 2);
  ctx.lineTo(29, -48 + breath - gesture * 3);
  ctx.stroke();
  ctx.fillStyle = '#b47846';
  ctx.strokeStyle = '#4c2c18';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(30, -51 + breath - gesture * 3, 5, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head + iconic Japanese stag beetle (kuwagata) serrated mandibles
  ctx.save();
  ctx.translate(1, -60 + breath);
  ctx.rotate(lookPitch * 0.45 + (isTalking ? Math.sin(time * 9) * 0.04 : 0));

  // Elbowed (geniculate) beetle antennae
  ctx.strokeStyle = '#b8825a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(4, -6);
  ctx.lineTo(10, -14);
  ctx.lineTo(14, -12);
  ctx.moveTo(-4, -6);
  ctx.lineTo(-10, -14);
  ctx.lineTo(-13, -11);
  ctx.stroke();

  // Upper & lower curved stag-beetle mandibles (horns/antlers) sweeping forward & upward
  for (const [mDir, mScale, spread] of [
    [-1, 0.88, -mandibleSpread],
    [1, 1.0, mandibleSpread],
  ] as const) {
    ctx.save();
    ctx.translate(6, mDir === 1 ? -4 : -8);
    ctx.rotate(spread + (mDir === -1 ? -0.22 : 0.05));
    ctx.scale(mScale, mScale);
    ctx.fillStyle = '#2d1410';
    ctx.strokeStyle = '#b8764a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -2.5);
    ctx.quadraticCurveTo(18, -12, 27, -2);
    ctx.quadraticCurveTo(21, -2, 16, -5);
    // Iconic inner kuwagata antler tooth
    ctx.lineTo(13, -1);
    ctx.lineTo(10, -4);
    ctx.quadraticCurveTo(5, 1, 0, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Wide polished chestnut-mahogany beetle head shield
  const headGrad = ctx.createLinearGradient(-12, -10, 12, 10);
  headGrad.addColorStop(0, '#5a281c');
  headGrad.addColorStop(0.55, '#331510');
  headGrad.addColorStop(1, '#1a0a08');
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = '#0d0606';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12.5, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Gloss highlight on carapace forehead
  ctx.strokeStyle = 'rgba(246, 198, 152, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(-2, -3, 7, Math.PI * 1.1, Math.PI * 1.75);
  ctx.stroke();

  // Warm expressive amber eyes
  ctx.fillStyle = isHostile ? '#e63345' : '#f5c676';
  ctx.beginPath();
  ctx.ellipse(4 + eyeGazeX * 0.7, 0.5 + eyeGazeY * 0.8, 2.6, 3.0, 0, 0, Math.PI * 2);
  ctx.ellipse(9 + eyeGazeX * 0.5, 0.5 + eyeGazeY * 0.8, 2.0, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (lookAtPlayer && !isHostile) {
    ctx.fillStyle = '#fff8e8';
    ctx.beginPath();
    ctx.arc(4.5 + eyeGazeX, 0.2 + eyeGazeY, 0.95, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Melchor — the Común de la Luna's engineer. Origin at the feet. Ivory armoured plates over a dark
 * under-suit, a rounded helmet with three lit horizontal slits and a crest fin, copper tubing feeding
 * two vials (crimson veta fuel + pale moon dust), and a copper staff crowned by a small moon lantern.
 */
export function drawMelchor(
  ctx: CanvasRenderingContext2D,
  time: number,
  breath: number,
  isTalking: boolean,
  drawGlow: DrawGlowFn
): void {
  const ivory = '#e9e4da';
  const ivoryHi = '#fbf8f2';
  const dark = '#1c1f2a';
  const copper = '#b5794a';
  const copperHi = '#df9e5a';
  ctx.save();
  ctx.translate(0, breath * 0.4);

  const plate = (x: number, y: number, w: number, h: number, r: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#9a948a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();
  };

  // Legs: dark under-suit, ivory greaves, copper knees, ivory boots
  ctx.fillStyle = dark;
  ctx.fillRect(-9, -24, 7, 24);
  ctx.fillRect(2, -24, 7, 24);
  plate(-12, -18, 10, 12, 3, ivory);
  plate(2, -18, 10, 12, 3, ivory);
  ctx.fillStyle = copper;
  ctx.beginPath();
  ctx.arc(-6.5, -21, 3, 0, Math.PI * 2);
  ctx.arc(6.5, -21, 3, 0, Math.PI * 2);
  ctx.fill();
  plate(-14, -6, 12, 6, 2, ivoryHi);
  plate(2, -6, 12, 6, 2, ivoryHi);

  // Torso under-suit with articulated abdominal segments
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-8, -52);
  ctx.lineTo(8, -52);
  ctx.lineTo(10, -22);
  ctx.lineTo(-10, -22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b2f3b';
  for (let i = 0; i < 3; i++) ctx.fillRect(-9, -31 - i * 4, 18, 2.6);

  // Backpack with the two vials, and the tubes running up to the helmet
  plate(-22, -50, 11, 26, 3, '#3a3f4c');
  ctx.strokeStyle = copperHi;
  ctx.lineWidth = 1;
  ctx.fillStyle = '#ff4b5e';
  ctx.fillRect(-20, -46, 3.5, 11);
  ctx.strokeRect(-20, -46, 3.5, 11);
  ctx.fillStyle = '#f4f7fc';
  ctx.fillRect(-15.5, -46, 3.5, 11);
  ctx.strokeRect(-15.5, -46, 3.5, 11);
  ctx.strokeStyle = 'rgba(230,224,214,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-18, -50);
  ctx.quadraticCurveTo(-28, -58, -20, -68);
  ctx.moveTo(-15, -48);
  ctx.quadraticCurveTo(-30, -54, -23, -66);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,75,94,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-18.5, -50);
  ctx.quadraticCurveTo(-27, -58, -20.5, -67);
  ctx.stroke();

  // Chest plate with centre ridge and copper vents
  ctx.fillStyle = ivory;
  ctx.strokeStyle = '#a8a296';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-12, -56);
  ctx.quadraticCurveTo(0, -60, 12, -56);
  ctx.lineTo(13, -36);
  ctx.quadraticCurveTo(0, -30, -13, -36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120,112,100,0.6)';
  ctx.beginPath();
  ctx.moveTo(0, -58);
  ctx.lineTo(0, -32);
  ctx.stroke();
  ctx.fillStyle = copper;
  for (let i = 0; i < 3; i++) ctx.fillRect(-9 + i * 6.5, -44, 3.5, 4);

  // Pauldrons with copper rims
  ctx.fillStyle = ivory;
  ctx.strokeStyle = '#a8a296';
  ctx.beginPath();
  ctx.ellipse(-15, -52, 8, 7, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(15, -52, 8, 7, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = copperHi;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(-15, -52, 8, Math.PI * 0.8, Math.PI * 1.9);
  ctx.arc(15, -52, 8, Math.PI * 1.1, Math.PI * 2.2);
  ctx.stroke();

  // Arms: dark under-suit, ivory gauntlets (right hand holds the staff)
  ctx.strokeStyle = dark;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-18, -50);
  ctx.lineTo(-21, -32);
  ctx.lineTo(-16, -17);
  ctx.moveTo(18, -50);
  ctx.lineTo(23, -36);
  ctx.lineTo(24, -26);
  ctx.stroke();
  plate(-22, -22, 10, 10, 3, ivory);
  plate(19, -29, 10, 11, 3, ivory);
  ctx.fillStyle = copper;
  ctx.beginPath();
  ctx.arc(-17, -12.5, 1.4, 0, Math.PI * 2);
  ctx.arc(-13, -11.5, 1.4, 0, Math.PI * 2);
  ctx.arc(24, -17, 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Helmet
  const hy = -72 + breath * 0.6;
  drawGlow(ctx, 'silver', 2, hy, 30, isTalking ? 0.42 : 0.32);
  ctx.fillStyle = ivoryHi;
  ctx.strokeStyle = '#a8a296';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(2, hy, 11, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // crest fin
  ctx.fillStyle = ivory;
  ctx.beginPath();
  ctx.moveTo(-2, hy - 11);
  ctx.lineTo(1, hy - 24);
  ctx.lineTo(6, hy - 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // jaw plate
  ctx.fillStyle = '#d9d3c8';
  ctx.beginPath();
  ctx.moveTo(-9, hy + 5);
  ctx.lineTo(13, hy + 5);
  ctx.lineTo(10, hy + 13);
  ctx.lineTo(-6, hy + 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // three lit slits
  const slits: Array<[number, number]> = [
    [-4, 16],
    [0, 14],
    [4, 11],
  ];
  for (const [sy, w] of slits) {
    ctx.fillStyle = '#0b0d12';
    ctx.fillRect(2 - w / 2, hy + sy - 1.2, w, 2.4);
    ctx.fillStyle = `rgba(170,206,255,${0.72 + Math.sin(time * 2.4) * 0.14})`;
    ctx.fillRect(3 - w / 2, hy + sy - 0.5, w - 2, 0.9);
  }
  // side sensors
  ctx.strokeStyle = copper;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-7, hy - 8);
  ctx.lineTo(-13, hy - 14);
  ctx.moveTo(11, hy - 8);
  ctx.lineTo(16, hy - 13);
  ctx.stroke();
  ctx.fillStyle = '#ffbdc0';
  ctx.beginPath();
  ctx.arc(-13.5, hy - 14.5, 1.3, 0, Math.PI * 2);
  ctx.arc(16.5, hy - 13.5, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Staff crowned by the lunar lantern
  const raise = isTalking ? Math.sin(time * 3) * 1.5 : 0;
  const ly = -72 + raise;
  ctx.strokeStyle = '#7e563e';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(26, 2);
  ctx.lineTo(26, ly + 4);
  ctx.stroke();
  drawGlow(ctx, 'silver', 26, ly, 22, 0.6);
  ctx.strokeStyle = copperHi;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(26, ly, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f4f7fc';
  ctx.beginPath();
  ctx.arc(26, ly, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(140,160,190,0.7)';
  ctx.beginPath();
  ctx.arc(26, ly, 5.5, Math.PI * 0.5, Math.PI * 1.5);
  ctx.fill();

  ctx.restore();
}
