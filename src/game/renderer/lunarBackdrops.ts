import type { RenderState } from './types';

type Ctx = CanvasRenderingContext2D;

/** Deterministic pseudo-random helper for stable starfields & rivets across frames. */
function hash1(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Shared drifting lunar frost/ionized dust climate for Melchor's eastern sector.
 * Keeps every room feeling cold, electrified, and alive with subtle warm-vs-cold contrast.
 */
function drawLunarAtmosphere(
  ctx: Ctx,
  w: number,
  h: number,
  camX: number,
  time: number,
  density: number,
  warmTone = false
): void {
  // Soft drifting cold mist bands along the lower third
  for (let i = 0; i < 3; i++) {
    const mx = ((i * 520 - camX * (0.1 + i * 0.04) + time * (11 + i * 4)) % (w + 680) + (w + 680)) % (w + 680) - 340;
    const my = h * (0.7 + i * 0.09);
    const mg = ctx.createRadialGradient(mx, my, 20, mx, my, 280);
    mg.addColorStop(0, warmTone ? 'rgba(220,175,115,0.055)' : 'rgba(155,205,235,0.065)');
    mg.addColorStop(1, 'rgba(120,170,210,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(mx - 280, my - 120, 560, 240);
  }

  // Drifting crystalline frost & ionized silver motes
  for (let i = 0; i < density; i++) {
    const speed = 8 + (i % 5) * 4;
    const drift = Math.sin(time * 0.55 + i * 1.9) * 28;
    const px = ((i * 197 + drift - camX * (0.14 + (i % 3) * 0.07)) % (w + 80) + (w + 80)) % (w + 80) - 40;
    const py = ((i * 139 + time * speed) % (h + 40) + (h + 40)) % (h + 40) - 20;
    const r = 1.0 + (i % 3) * 0.75;
    const twinkle = 0.24 + 0.22 * Math.sin(time * 2.1 + i * 1.3);
    if (warmTone && i % 3 === 0) {
      ctx.fillStyle = `rgba(255,206,138,${twinkle})`;
    } else if (i % 7 === 0) {
      ctx.fillStyle = `rgba(148,220,255,${twinkle * 1.25})`;
    } else {
      ctx.fillStyle = `rgba(228,238,252,${twinkle})`;
    }
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Crisp background starfield framed inside glass domes & observatory slits. */
function drawCrispStars(ctx: Ctx, w: number, h: number, camX: number, time: number, count: number, maxY: number): void {
  for (let i = 0; i < count; i++) {
    const sx = ((hash1(i * 3.1) * (w + 260) - camX * 0.03) % (w + 260) + (w + 260)) % (w + 260) - 130;
    const sy = hash1(i * 7.7) * maxY;
    const size = hash1(i * 11.3) > 0.85 ? 2.1 : hash1(i * 13.7) > 0.4 ? 1.3 : 0.8;
    const a = 0.28 + 0.55 * (0.5 + 0.5 * Math.sin(time * (1.2 + hash1(i * 5.9) * 2.2) + i));
    ctx.fillStyle = i % 9 === 0 ? `rgba(175,220,255,${a})` : `rgba(244,247,255,${a})`;
    ctx.beginPath();
    ctx.arc(sx, sy, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Distant crisp silver Moon (real celestial orb framed cleanly through glass). */
function drawRealMoonDisc(ctx: Ctx, mx: number, my: number, r: number, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  const halo = ctx.createRadialGradient(mx, my, r * 0.6, mx, my, r * 3.1);
  halo.addColorStop(0, 'rgba(202,226,255,0.28)');
  halo.addColorStop(0.5, 'rgba(130,175,230,0.09)');
  halo.addColorStop(1, 'rgba(80,120,185,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(mx, my, r * 3.1, 0, Math.PI * 2);
  ctx.fill();

  const disc = ctx.createRadialGradient(mx - r * 0.24, my - r * 0.24, r * 0.1, mx, my, r);
  disc.addColorStop(0, '#fbfdff');
  disc.addColorStop(0.68, '#d9e5f5');
  disc.addColorStop(1, '#8fa6c8');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(mx, my, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(116,136,168,0.28)';
  ctx.beginPath();
  ctx.arc(mx - r * 0.28, my - r * 0.15, r * 0.19, 0, Math.PI * 2);
  ctx.arc(mx + r * 0.3, my + r * 0.12, r * 0.23, 0, Math.PI * 2);
  ctx.arc(mx + r * 0.1, my - r * 0.42, r * 0.12, 0, Math.PI * 2);
  ctx.arc(mx - r * 0.15, my + r * 0.44, r * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Mechanical rotating brass/silver astrolabe ring used across Melchor's tech rooms. */
function drawBgAstrolabe(ctx: Ctx, cx: number, cy: number, radius: number, time: number, alpha = 0.32): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;

  // Outer fixed graduated bezel
  ctx.strokeStyle = '#df9e5a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const inner = i % 3 === 0 ? radius - 14 : radius - 8;
    ctx.strokeStyle = i % 6 === 0 ? '#94d2f6' : '#c98c52';
    ctx.lineWidth = i % 6 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
    ctx.stroke();
  }

  // Slowly rotating tilted inner gimbal rings
  ctx.save();
  ctx.rotate(time * 0.08);
  ctx.strokeStyle = '#d6e3f5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 0.78, radius * 0.28, 0.32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.rotate(-time * 0.06);
  ctx.strokeStyle = '#b5794a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 0.62, radius * 0.24, -0.68, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Inner optical core ring
  ctx.strokeStyle = '#89cef5';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.26, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

/**
 * Renders distinct, high-craft technological backdrops for each of the 5 eastern lunar rooms.
 * Returns true if it handled the room backdrop; false lets act2Surfaces fall back to default.
 */
export function drawLunarEastBackdrop(
  ctx: Ctx,
  w: number,
  h: number,
  state: RenderState
): boolean {
  const id = state.room.id;
  if (
    id !== 'comun_lunar' &&
    id !== 'barrio_cuerdas' &&
    id !== 'taller_hilos' &&
    id !== 'escalera_vigilia' &&
    id !== 'celda_oyentes' &&
    id !== 'ocular_mayor'
  ) {
    return false;
  }

  const camX = state.cameraX;
  const camY = state.cameraY;
  const time = state.time;

  let floorWorldY = state.room.height;
  for (const p of state.room.platforms) {
    if (!p.oneWay && p.w >= 400 && p.y > 300 && p.y < floorWorldY) floorWorldY = p.y;
  }
  const floorY = floorWorldY - camY;

  ctx.save();

  // ══════════════════ 0) COMÚN DE LA LUNA (PLAZA OBSERVATORIO DE TRANSICIÓN) ══════════════════
  // Bridges the warm stone edge of the Ant Canals cleanly into Melchor's silver-and-copper
  // observatory plaza beneath a vaulted skylight framing his projected pale Moon.
  if (id === 'comun_lunar') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#060a14');
    bg.addColorStop(0.42, '#10192b');
    bg.addColorStop(0.84, '#192234');
    bg.addColorStop(1, '#1e2636');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle warm copper-amber glow lingering from the western canals fading quickly into lunar night
    const westWarmth = ctx.createLinearGradient(0, 0, w * 0.45, 0);
    westWarmth.addColorStop(0, `rgba(180,92,62,${Math.max(0, 0.14 - (camX / 2400) * 0.12)})`);
    westWarmth.addColorStop(1, 'rgba(180,92,62,0)');
    ctx.fillStyle = westWarmth;
    ctx.fillRect(0, 0, w * 0.45, h);

    drawCrispStars(ctx, w, h, camX, time, 46, h * 0.52);

    // Far parallax vaulted silver colonnade & subtle distant astrolabe silhouette (0.16x)
    const p1 = -(camX * 0.16) % 480;
    for (let x = p1 - 480; x < w + 480; x += 480) {
      ctx.fillStyle = '#0d1422';
      ctx.fillRect(x + 48, floorY - 360, 32, 400);
      ctx.fillRect(x + 360, floorY - 360, 32, 400);
      ctx.strokeStyle = 'rgba(165,198,236,0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + 220, floorY - 360, 156, Math.PI, 0);
      ctx.stroke();

      // Quiet recessed circular silver window in each arch
      ctx.fillStyle = 'rgba(14,22,38,0.85)';
      ctx.beginPath();
      ctx.arc(x + 220, floorY - 260, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(223,158,90,0.22)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    drawBgAstrolabe(ctx, 1780 - camX * 0.45, floorY - 270, 210, time * 0.45, 0.24);

    // Midground ashlar wall & vaulted copper ribs framing the plaza (0.35x)
    const p2 = -(camX * 0.35) % 420;
    for (let x = p2 - 420; x < w + 420; x += 420) {
      ctx.strokeStyle = 'rgba(195,204,222,0.14)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(x, floorY + 20);
      ctx.quadraticCurveTo(x + 210, -70, x + 420, floorY + 20);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(223,158,90,0.24)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // Melchor's projected Moon hovering cleanly above the projector dais (x = 1780)
    const moonX = 1780 - camX * 0.85;
    const moonY = Math.max(115, floorY - 430);
    const col = ctx.createLinearGradient(moonX - 160, moonY, moonX + 160, floorY);
    col.addColorStop(0, `rgba(218,236,255,${0.14 + Math.sin(time * 0.9) * 0.025})`);
    col.addColorStop(0.75, 'rgba(162,208,248,0.06)');
    col.addColorStop(1, 'rgba(162,208,248,0)');
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(moonX - 88, moonY);
    ctx.lineTo(moonX + 88, moonY);
    ctx.lineTo(moonX + 170, floorY);
    ctx.lineTo(moonX - 170, floorY);
    ctx.closePath();
    ctx.fill();
    drawRealMoonDisc(ctx, moonX, moonY, 82, 0.95);

    // Subtle overhead tensioned silver wires leading east toward Barrio de las Cuerdas
    const wireOff = -(camX * 0.5) % 360;
    ctx.strokeStyle = 'rgba(182,222,250,0.26)';
    ctx.lineWidth = 1.4;
    for (let x = wireOff - 360; x < w + 360; x += 360) {
      const sag = 34 + Math.sin(time * 1.8 + x * 0.01) * 3;
      ctx.beginPath();
      ctx.moveTo(x, floorY - 470);
      ctx.quadraticCurveTo(x + 180, floorY - 470 + sag, x + 360, floorY - 470);
      ctx.stroke();
    }

    drawLunarAtmosphere(ctx, w, h, camX, time, 20, false);
    ctx.restore();
    return true;
  }

  // ══════════════════ 1) BARRIO DE LAS CUERDAS ══════════════════
  // High-tech aerial transit viaduct of copper trusses, relay towers, vibrating silver fiber cables
  // and glass vacuum-tube lanterns under a vast arched lunar greenhouse vault.
  if (id === 'barrio_cuerdas') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#040914');
    bg.addColorStop(0.36, '#0b1628');
    bg.addColorStop(0.75, '#132138');
    bg.addColorStop(1, '#182436');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    drawCrispStars(ctx, w, h, camX, time, 62, h * 0.62);
    drawRealMoonDisc(ctx, w * 0.78 - camX * 0.04, h * 0.22, 54, 0.92);

    // Distant silhouette of El Ocular Mayor dome rising to the east!
    const domeX = w * 0.92 - camX * 0.09;
    ctx.fillStyle = '#091220';
    ctx.beginPath();
    ctx.arc(domeX, floorY - 120, 210, Math.PI, 0);
    ctx.lineTo(domeX + 210, floorY + 80);
    ctx.lineTo(domeX - 210, floorY + 80);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(155,208,245,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(domeX, floorY - 120, 210, Math.PI, 0);
    ctx.stroke();
    // Slanted cyan searchlight beam rising from the distant dome
    const beamG = ctx.createLinearGradient(domeX - 30, floorY - 300, domeX - 260, -80);
    beamG.addColorStop(0, 'rgba(165,222,255,0.16)');
    beamG.addColorStop(1, 'rgba(165,222,255,0)');
    ctx.fillStyle = beamG;
    ctx.beginPath();
    ctx.moveTo(domeX - 45, floorY - 290);
    ctx.lineTo(domeX - 10, floorY - 290);
    ctx.lineTo(domeX - 230, -40);
    ctx.lineTo(domeX - 360, -40);
    ctx.closePath();
    ctx.fill();

    // Far parallax copper & steel relay pylons (0.18x)
    const p1 = -(camX * 0.18) % 360;
    for (let x = p1 - 360; x < w + 360; x += 360) {
      ctx.fillStyle = '#0b1524';
      ctx.fillRect(x + 60, floorY - 380, 18, 420);
      ctx.fillRect(x + 42, floorY - 290, 54, 10);
      ctx.fillRect(x + 30, floorY - 350, 78, 8);
      // Cross bracing
      ctx.strokeStyle = 'rgba(181,121,74,0.26)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 44, floorY - 290);
      ctx.lineTo(x + 96, floorY - 210);
      ctx.moveTo(x + 96, floorY - 290);
      ctx.lineTo(x + 44, floorY - 210);
      ctx.stroke();
      // Pulsing cyan relay beacon
      const pulse = 0.55 + 0.4 * Math.sin(time * 2.4 + x * 0.02);
      ctx.fillStyle = `rgba(130,218,255,${pulse})`;
      ctx.beginPath();
      ctx.arc(x + 69, floorY - 386, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(130,218,255,${pulse * 0.22})`;
      ctx.beginPath();
      ctx.arc(x + 69, floorY - 386, 20, 0, Math.PI * 2);
      ctx.fill();
    }

    // Midground arched titanium glasshouse ribs spanning overhead (0.34x)
    const p2 = -(camX * 0.34) % 440;
    for (let x = p2 - 440; x < w + 440; x += 440) {
      ctx.strokeStyle = 'rgba(205,198,186,0.16)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(x, floorY + 20);
      ctx.quadraticCurveTo(x + 220, -90, x + 440, floorY + 20);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(223,158,90,0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Vertical suspended glowing glass vacuum conduit
      ctx.strokeStyle = 'rgba(135,205,248,0.18)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 220, -20);
      ctx.lineTo(x + 220, floorY - 240);
      ctx.stroke();
    }

    // Live vibrating taut silver fiber-optic cables anchored to world height (relative to floorY, NOT fixed screen Y!)
    const cables = [
      { dy: -560, sag: 52, freq: 3.1, color: 'rgba(205,232,255,0.48)' },
      { dy: -460, sag: 68, freq: 2.3, color: 'rgba(223,158,90,0.34)' },
      { dy: -365, sag: 46, freq: 3.8, color: 'rgba(138,214,255,0.36)' },
    ];
    for (const c of cables) {
      const cy = floorY + c.dy;
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 1.6;
      const segW = 340;
      const off = -(camX * 0.48) % segW;
      for (let x = off - segW; x < w + segW; x += segW) {
        const vib = Math.sin(time * c.freq + x * 0.01) * 5;
        ctx.beginPath();
        ctx.moveTo(x, cy);
        ctx.quadraticCurveTo(x + segW * 0.5, cy + c.sag + vib, x + segW, cy);
        ctx.stroke();
        // Travelling harmonic light packet pulsing along the cable
        const t = ((time * 0.35 + (x * 0.001)) % 1 + 1) % 1;
        const bx = x + t * segW;
        const by = (1 - t) * (1 - t) * cy + 2 * (1 - t) * t * (cy + c.sag + vib) + t * t * cy;
        ctx.fillStyle = 'rgba(215,244,255,0.85)';
        ctx.beginPath();
        ctx.arc(bx, by, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawLunarAtmosphere(ctx, w, h, camX, time, 28, false);
    ctx.restore();
    return true;
  }

  // ══════════════════ 2) TALLER DE HILOS (COZY HIGH-TECH WORKSHOP INTERIOR) ══════════════════
  if (id === 'taller_hilos') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#101624');
    bg.addColorStop(0.55, '#192030');
    bg.addColorStop(1, '#141926');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Steel-paneled engineering back wall with warm copper rivets
    const panelW = 240;
    const pOff = -(camX * 0.85) % panelW;
    for (let x = pOff - panelW; x < w + panelW; x += panelW) {
      ctx.fillStyle = '#181e2c';
      ctx.fillRect(x + 4, 52, panelW - 8, floorY - 52);
      ctx.strokeStyle = 'rgba(223,158,90,0.2)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 6, 56, panelW - 12, floorY - 60);
      // Insulated copper & cyan conduits along the wall
      ctx.fillStyle = '#9c6638';
      ctx.fillRect(x, 128, panelW, 7);
      ctx.fillStyle = 'rgba(135,212,250,0.28)';
      ctx.fillRect(x, 144, panelW, 4);
    }

    // Large glowing blueprint chalkboard pinned on the wall (parabolic mirror & harmonic wave diagram)
    const bpX = 560 - camX * 0.9;
    const bpY = Math.max(95, floorY - 410);
    ctx.fillStyle = '#0c1f30';
    ctx.strokeStyle = '#c98c52';
    ctx.lineWidth = 4;
    ctx.fillRect(bpX, bpY, 390, 210);
    ctx.strokeRect(bpX, bpY, 390, 210);
    // Blueprint grid
    ctx.strokeStyle = 'rgba(140,210,248,0.14)';
    ctx.lineWidth = 1;
    for (let gx = bpX + 26; gx < bpX + 390; gx += 26) {
      ctx.beginPath();
      ctx.moveTo(gx, bpY);
      ctx.lineTo(gx, bpY + 210);
      ctx.stroke();
    }
    for (let gy = bpY + 26; gy < bpY + 210; gy += 26) {
      ctx.beginPath();
      ctx.moveTo(bpX, gy);
      ctx.lineTo(bpX + 390, gy);
      ctx.stroke();
    }
    // Parabolic mirror lens & converging rays schematic
    ctx.strokeStyle = 'rgba(232,244,255,0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bpX + 110, bpY + 105, 58, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bpX + 110, bpY + 105, 48, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(140,214,255,0.45)';
    ctx.stroke();
    // Converging optical ray
    ctx.strokeStyle = 'rgba(255,204,132,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(bpX + 34, bpY + 72);
    ctx.lineTo(bpX + 168, bpY + 105);
    ctx.lineTo(bpX + 34, bpY + 138);
    ctx.stroke();
    // Animated harmonic sine wave diagram
    ctx.strokeStyle = 'rgba(155,232,255,0.82)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 150; i += 6) {
      const wx = bpX + 215 + i;
      const wy = bpY + 105 + Math.sin(i * 0.085 + time * 2.4) * 32;
      if (i === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.stroke();

    // Skylight cool lunar shaft contrasting warm tungsten lamps
    const skyX = 360 - camX * 0.7;
    const beam = ctx.createLinearGradient(skyX, 0, skyX + 100, floorY);
    beam.addColorStop(0, 'rgba(165,220,255,0.2)');
    beam.addColorStop(1, 'rgba(165,220,255,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(skyX - 65, 0);
    ctx.lineTo(skyX + 65, 0);
    ctx.lineTo(skyX + 200, floorY);
    ctx.lineTo(skyX - 110, floorY);
    ctx.closePath();
    ctx.fill();

    // Warm overhead amber tungsten work-glow
    for (const lx of [480, 960]) {
      const sx = lx - camX;
      const wg = ctx.createRadialGradient(sx, 110, 12, sx, 210, 290);
      wg.addColorStop(0, 'rgba(255,198,122,0.24)');
      wg.addColorStop(1, 'rgba(255,165,80,0)');
      ctx.fillStyle = wg;
      ctx.fillRect(sx - 290, 0, 580, 520);
    }

    drawLunarAtmosphere(ctx, w, h, camX, time, 22, true);
    ctx.restore();
    return true;
  }

  // ══════════════════ 3) ESCALERA DE VIGILIA (VERTICAL ASTRONOMICAL SHAFT) ══════════════════
  if (id === 'escalera_vigilia') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#030815');
    bg.addColorStop(0.45, '#0b1930');
    bg.addColorStop(1, '#15243b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    drawCrispStars(ctx, w, h, camX, time, 74, h * 0.8);

    // Tall vertical diagonal skylight opening showing night sky
    const slitX = w * 0.52 - camX * 0.08;
    const slit = ctx.createLinearGradient(slitX, 0, slitX, h);
    slit.addColorStop(0, 'rgba(182,226,255,0.26)');
    slit.addColorStop(0.6, 'rgba(115,180,235,0.09)');
    slit.addColorStop(1, 'rgba(65,120,185,0)');
    ctx.fillStyle = slit;
    ctx.beginPath();
    ctx.moveTo(slitX - 110, 0);
    ctx.lineTo(slitX + 110, 0);
    ctx.lineTo(slitX + 260, h);
    ctx.lineTo(slitX - 240, h);
    ctx.closePath();
    ctx.fill();

    // Giant interlocking revolving brass-and-silver astrolabes anchoring the vertical ascent
    // The great astrolabe-bell of the stair: one enormous form across the shaft, not a whisper of one
    drawBgAstrolabe(ctx, 900 - camX * 0.35, 560 - camY * 0.35, 310, time, 0.62);
    drawBgAstrolabe(ctx, 640 - camX * 0.5, 920 - camY * 0.45, 190, -time * 0.8, 0.46);

    // Dual hydraulic counterweight pistons moving slowly up & down in the shaft
    for (const [bx, phase] of [[310, 0], [1420, Math.PI]] as const) {
      const sx = bx - camX * 0.55;
      // Vertical steel guide rails with horizontal tie braces
      ctx.strokeStyle = 'rgba(205,215,232,0.38)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(sx - 24, 0);
      ctx.lineTo(sx - 24, h);
      ctx.moveTo(sx + 24, 0);
      ctx.lineTo(sx + 24, h);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(181,121,74,0.28)';
      ctx.lineWidth = 2;
      for (let ry = 40; ry < h; ry += 110) {
        ctx.beginPath();
        ctx.moveTo(sx - 24, ry);
        ctx.lineTo(sx + 24, ry);
        ctx.stroke();
      }

      // Sliding armored brass counterweight block anchored onto the rails
      const wy = h * 0.48 + Math.sin(time * 0.45 + phase) * 180;
      ctx.fillStyle = '#252c3d';
      ctx.strokeStyle = '#df9e5a';
      ctx.lineWidth = 2.4;
      ctx.fillRect(sx - 28, wy - 44, 56, 88);
      ctx.strokeRect(sx - 28, wy - 44, 56, 88);
      // Mounting collars clamping onto vertical rails
      ctx.fillStyle = '#c98c52';
      ctx.fillRect(sx - 32, wy - 38, 64, 6);
      ctx.fillRect(sx - 32, wy + 32, 64, 6);
      ctx.fillStyle = 'rgba(138,216,255,0.68)';
      ctx.fillRect(sx - 12, wy - 18, 24, 10);
      ctx.fillStyle = 'rgba(255,88,104,0.58)';
      ctx.fillRect(sx - 12, wy + 6, 24, 10);
    }

    // Illuminated step tick marks anchored to world height (counting the 27 vigil steps)
    for (let i = 1; i <= 27; i++) {
      const ty = floorY - i * 31;
      if (ty < -20 || ty > h + 20) continue;
      const major = i % 9 === 0;
      ctx.fillStyle = major ? 'rgba(223,158,90,0.72)' : i % 3 === 0 ? 'rgba(223,158,90,0.44)' : 'rgba(162,216,250,0.32)';
      ctx.fillRect(w * 0.14, ty, major ? 42 : i % 3 === 0 ? 28 : 16, major ? 3.5 : 2.2);
      ctx.fillRect(w * 0.86 - (major ? 42 : i % 3 === 0 ? 28 : 16), ty, major ? 42 : i % 3 === 0 ? 28 : 16, major ? 3.5 : 2.2);
      if (major) {
        ctx.save();
        ctx.font = '600 11px Georgia, serif';
        ctx.fillStyle = 'rgba(235,196,136,0.78)';
        ctx.fillText(String(i), w * 0.14 + 48, ty + 4);
        ctx.textAlign = 'right';
        ctx.fillText(String(i), w * 0.86 - 48, ty + 4);
        ctx.restore();
      }
    }

    drawLunarAtmosphere(ctx, w, h, camX, time, 32, false);
    ctx.restore();
    return true;
  }

  // ══════════════════ 4) CELDA DE LOS OYENTES (ANECHOIC PARABOLIC LISTENING CHAMBER) ══════════════════
  if (id === 'celda_oyentes') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#040a16');
    bg.addColorStop(0.5, '#0c1b2e');
    bg.addColorStop(1, '#102438');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const rcx = 700 - camX * 0.9;
    const rcy = 340 - camY * 0.4;

    // Open curved glass oculus revealing deep stars & calm crescent moon
    ctx.save();
    ctx.beginPath();
    ctx.arc(rcx, rcy - 40, 290, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#030814';
    ctx.fillRect(rcx - 300, rcy - 340, 600, 600);
    drawCrispStars(ctx, w, h, camX, time, 54, h * 0.72);
    drawRealMoonDisc(ctx, rcx + 70, rcy - 140, 42, 0.9);
    ctx.restore();

    // Ribbed concentric brass parabolic sound-reflector rings framing the chamber
    for (let r = 110; r <= 390; r += 68) {
      const pulse = 0.3 + 0.1 * Math.sin(time * 1.4 - r * 0.018);
      ctx.strokeStyle = r === 246 ? `rgba(140,224,250,${pulse + 0.12})` : `rgba(223,158,90,${pulse})`;
      ctx.lineWidth = r === 314 ? 4 : 1.8;
      ctx.beginPath();
      ctx.arc(rcx, rcy - 10, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Soft expanding sonar ripple pulsing outward from the listening bowl center
    const waveR = 40 + ((time * 42) % 340);
    const waveA = Math.max(0, 1 - waveR / 380) * 0.28;
    ctx.strokeStyle = `rgba(142,232,250,${waveA})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(rcx, rcy + 140, waveR, 0, Math.PI * 2);
    ctx.stroke();

    // Hidden harmonic inscriptions revealed once the player resonates the silence bowl!
    if (state.npcFlags?.has('celda_bowl_revealed')) {
      const pulse = 0.65 + Math.sin(time * 2.2) * 0.2;
      ctx.save();
      ctx.strokeStyle = `rgba(154,234,255,${pulse * 0.72})`;
      ctx.fillStyle = `rgba(226,248,255,${pulse * 0.85})`;
      ctx.lineWidth = 1.6;
      // Five horizontal staff lines & illuminated tuning marks across the curved chamber
      for (let s = 0; s < 5; s++) {
        const sy = rcy - 120 + s * 16;
        ctx.beginPath();
        ctx.moveTo(rcx - 190, sy);
        ctx.quadraticCurveTo(rcx, sy + Math.sin(time * 1.4 + s) * 4, rcx + 190, sy);
        ctx.stroke();
      }
      // 5 golden/cyan note nodes corresponding to the 5 rings of the choir (la menor)
      const noteOffsets = [[-130, 1], [-65, 3], [0, 2], [65, 0], [130, 4]];
      for (const [nx, lineIdx] of noteOffsets) {
        const ny = rcy - 120 + lineIdx * 16;
        ctx.beginPath();
        ctx.arc(rcx + nx, ny, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(rcx + nx, ny, 10 + Math.sin(time * 3 + nx) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.font = 'italic 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(232,248,255,${pulse * 0.82})`;
      ctx.fillText('«No despiertes al que sueña la mitad que falta.»', rcx, rcy - 34);
      ctx.restore();
    }

    drawLunarAtmosphere(ctx, w, h, camX, time, 22, false);
    ctx.restore();
    return true;
  }

  // ══════════════════ 5) EL OCULAR MAYOR (GRAND TECHNOLOGICAL OBSERVATORY CATHEDRAL) ══════════════════
  if (id === 'ocular_mayor') {
    const boss = state.boss?.kind === 'moonChoir' ? state.boss : null;
    const defeated = Boolean(boss?.defeated || state.moonChoirDefeated);
    const phase2 = Boolean(boss && boss.phase === 2 && !defeated);
    const beatPulse = boss && !defeated ? Math.max(0, 1 - (boss.choirBeatPhase ?? 0) * 2.2) : 0;

    // Deep atmospheric dome night gradient (shifts slightly warmer/electric during Phase 2 chorus!)
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    if (phase2) {
      bg.addColorStop(0, '#070a1c');
      bg.addColorStop(0.45, '#121d38');
      bg.addColorStop(0.85, '#1a2744');
      bg.addColorStop(1, '#182238');
    } else if (defeated) {
      bg.addColorStop(0, '#040710');
      bg.addColorStop(0.55, '#0b1424');
      bg.addColorStop(1, '#111c2d');
    } else {
      bg.addColorStop(0, '#030815');
      bg.addColorStop(0.48, '#0c1a30');
      bg.addColorStop(0.88, '#14243b');
      bg.addColorStop(1, '#192536');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cx = 960 - camX;
    const cy = 415 - camY * 0.45;

    // Massive curved dome opening revealing vivid starfield & distant Moon
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy + 40, 560, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = '#030813';
    ctx.fill();
    ctx.clip();
    drawCrispStars(ctx, w, h, camX, time, 96, h * 0.78);
    drawRealMoonDisc(ctx, cx + 220, cy - 230, 62, defeated ? 0.96 : 0.86);
    // Volumetric lunar beam pouring from the open dome shutter straight onto the cradle
    if (!defeated) {
      const col = ctx.createLinearGradient(cx, cy - 520, cx, floorY);
      col.addColorStop(0, phase2 ? `rgba(170,224,255,${0.26 + beatPulse * 0.14})` : `rgba(195,228,255,${0.2 + beatPulse * 0.1})`);
      col.addColorStop(0.65, `rgba(130,192,248,${0.12 + beatPulse * 0.08})`);
      col.addColorStop(1, 'rgba(130,192,248,0)');
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(cx - 120, cy - 520);
      ctx.lineTo(cx + 120, cy - 520);
      ctx.lineTo(cx + 340, floorY);
      ctx.lineTo(cx - 340, floorY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Titanium & copper curved observatory dome ribs framing the arena
    for (let i = -3; i <= 3; i++) {
      ctx.strokeStyle = i === 0 ? 'rgba(223,158,90,0.42)' : 'rgba(205,212,226,0.22)';
      ctx.lineWidth = Math.abs(i) === 3 ? 14 : 6;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 40, Math.max(40, Math.abs(i) * 185), 560, 0, Math.PI, 0);
      ctx.stroke();
    }
    // Outer brass dome ring arch
    ctx.strokeStyle = defeated ? 'rgba(145,156,178,0.4)' : 'rgba(223,158,90,0.58)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy + 40, 560, Math.PI, 0);
    ctx.stroke();

    // Rotating colossal brass-and-silver aperture iris centered directly behind the cradle!
    if (!defeated) {
      // The dome's iris goes dim as the master cables snap: the arena dies with the Coro
      const worn = 1 - Math.min(4, boss?.choirBrokenCables ?? 0) * 0.17;
      drawBgAstrolabe(ctx, cx, floorY - 210, 270 + beatPulse * 14, time * (phase2 ? 1.8 : 0.75), (phase2 ? 0.56 : 0.4) * worn);
      // Radial aperture shutter blades reacting subtly to boss phase
      ctx.save();
      ctx.translate(cx, floorY - 210);
      ctx.rotate(time * (phase2 ? 0.35 : 0.1));
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i / 8) * Math.PI * 2);
        ctx.fillStyle = 'rgba(28,36,54,0.62)';
        ctx.strokeStyle = phase2 ? 'rgba(148,224,255,0.42)' : 'rgba(223,158,90,0.34)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(155, -18);
        ctx.lineTo(245, -42);
        ctx.lineTo(245, 22);
        ctx.lineTo(155, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    } else {
      // Quiet, crooked broken iris after defeat — Melchor will NOT repair it in Act 2
      drawBgAstrolabe(ctx, cx, floorY - 210, 260, 0.4, 0.22);
    }

    // Symmetrical floor power conduits feeding the central projector from left & right towers
    for (const side of [-1, 1]) {
      const tx = cx + side * 610;
      // Glowing cyan glass conduit pipe hugging the lower wall
      ctx.strokeStyle = defeated ? 'rgba(110,130,155,0.28)' : phase2 ? 'rgba(130,224,255,0.58)' : 'rgba(130,208,248,0.36)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(tx, floorY - 260);
      ctx.lineTo(tx, floorY - 38);
      ctx.lineTo(cx + side * 95, floorY - 38);
      ctx.stroke();

      // Secondary copper pressure pipe
      ctx.strokeStyle = 'rgba(223,158,90,0.42)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tx + side * 14, floorY - 240);
      ctx.lineTo(tx + side * 14, floorY - 24);
      ctx.lineTo(cx + side * 80, floorY - 24);
      ctx.stroke();

      // Side cryo-condenser wall towers with glowing crimson/silver vials
      ctx.fillStyle = '#192030';
      ctx.strokeStyle = '#9ca6ba';
      ctx.lineWidth = 2;
      ctx.fillRect(tx - 24, floorY - 300, 48, 300);
      ctx.strokeRect(tx - 24, floorY - 300, 48, 300);
      // Glowing dual vials (matching Melchor's armor backpack!)
      if (!defeated) {
        ctx.fillStyle = '#ff4b5e';
        ctx.fillRect(tx - 13, floorY - 240, 8, 92);
        ctx.fillStyle = '#dbeeff';
        ctx.fillRect(tx + 5, floorY - 240, 8, 92);
      }
    }

    // Subtle glowing beat-ring along the observatory floor
    if (boss?.active && !defeated) {
      const floorGlow = ctx.createRadialGradient(cx, floorY, 20, cx, floorY, 440 + beatPulse * 140);
      floorGlow.addColorStop(0, phase2 ? `rgba(140,224,255,${0.22 + beatPulse * 0.14})` : `rgba(170,218,255,${0.14 + beatPulse * 0.1})`);
      floorGlow.addColorStop(1, 'rgba(100,150,220,0)');
      ctx.fillStyle = floorGlow;
      ctx.fillRect(cx - 580, floorY - 120, 1160, 140);
    }

    drawLunarAtmosphere(ctx, w, h, camX, time, phase2 ? 44 : 30, false);
    ctx.restore();
    return true;
  }

  return false;
}
