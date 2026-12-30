import type { BossState, ProjectileState } from '../types';
import type { DrawGlowFn } from './types';

function drawKabutoBody(
  ctx: CanvasRenderingContext2D,
  b: BossState,
  time: number,
  drawGlow: DrawGlowFn,
  isGhost = false
): void {
  const f = b.facing;
  const flash = !isGhost && b.hitFlashTimer > 0;
  const crouch = b.crouch ?? 0;
  const kneel = b.kneelBlend ?? 0;
  const thrust = b.spearThrust ?? 0;
  const bowDraw = b.bowDraw ?? 0;
  const breath = Math.sin(time * 3.8 + (b.legPhase ?? 0) * 0.1) * 2.4;
  const weapon = b.weapon ?? 'spear';

  const cx = b.x + b.w * 0.5;
  const floorY = b.y + b.h;
  const bodyY = floorY - 58 + crouch * 20 + kneel * 24 + breath * 0.7;

  ctx.save();
  ctx.translate(cx, bodyY);

  // Grounded elliptical shadow
  if (!isGhost && floorY >= b.floorY - 14) {
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, floorY - bodyY + 2, 46 + kneel * 10, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dynamic tilt & squash-stretch for lively weight!
  const squashX = 1 + crouch * 0.12 - Math.abs(thrust) * 0.06;
  const squashY = 1 - crouch * 0.14 + Math.abs(thrust) * 0.05;
  ctx.rotate((b.bodyTilt ?? 0) * 0.65);
  ctx.scale(f * squashX, squashY);

  // ── 0) Glossy arched beetle carapace (elytra wing-case) peeking behind armor ──
  if (!flash) {
    const eg = ctx.createRadialGradient(-26, -18, 4, -22, -6, 36);
    eg.addColorStop(0, '#3a4664');
    eg.addColorStop(0.55, '#191e2c');
    eg.addColorStop(1, '#0c0e14');
    ctx.fillStyle = eg;
    ctx.strokeStyle = '#090b10';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-20, -4, 18, 30, -0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(182, 212, 238, 0.34)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-22, -8, 12, Math.PI * 0.68, Math.PI * 1.44);
    ctx.stroke();
  }

  // ── 1) Articulated rear & front legs with suneate shin-plates & clawed waraji feet ──
  const drawLeg = (hipX: number, phaseOffset: number, shade: string, rim: string) => {
    const walkAmp = Math.min(1, Math.abs(b.vx) / 140);
    const swing = Math.sin(b.legPhase + phaseOffset) * 19 * walkAmp;
    const lift = Math.max(0, Math.cos(b.legPhase + phaseOffset)) * 11 * walkAmp;
    const kneeX = hipX + swing * 0.45 + 11;
    const kneeY = 22 + crouch * 8 + kneel * 16 - lift * 0.6;
    const footX = hipX + swing - kneel * 12;
    const footY = Math.min(floorY - bodyY - lift, floorY - bodyY);

    ctx.strokeStyle = flash ? '#ffffff' : shade;
    ctx.lineWidth = 11.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, 14);
    ctx.lineTo(kneeX, kneeY);
    ctx.stroke();
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(kneeX, kneeY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    if (!flash && !isGhost) {
      // Gold-riveted knee cap (tateage) & vertical suneate strips
      ctx.fillStyle = '#24293b';
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(kneeX, kneeY, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(kneeX + 2, kneeY + 4);
      ctx.lineTo(footX + 2, footY - 2);
      ctx.stroke();
      // Clawed beetle waraji foot
      ctx.fillStyle = '#e6decb';
      ctx.fillRect(footX - 6, footY - 4, 15, 4);
      ctx.fillStyle = '#151822';
      ctx.beginPath();
      ctx.moveTo(footX + 8, footY - 3);
      ctx.lineTo(footX + 15, footY);
      ctx.lineTo(footX + 8, footY + 1);
      ctx.closePath();
      ctx.fill();
    }
  };
  drawLeg(-15, Math.PI, '#191c27', '#b88c4b');
  drawLeg(14, 0, '#2a2e40', '#e8b96a');

  // ── 2) Multi-plate crimson kusazuri armor tassets with gold rivets & silk lacing ──
  const tassetSway = -b.vx * 0.025 + Math.sin(time * 5) * 3;
  for (let p = -1; p <= 2; p++) {
    const px = p * 14 - 8;
    const sway = tassetSway * (0.65 + p * 0.12);
    ctx.fillStyle = flash ? '#fff' : p % 2 === 0 ? '#7c1c28' : '#962231';
    ctx.strokeStyle = flash ? '#fff' : '#180d14';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(px - 7, 5);
    ctx.lineTo(px + 9, 5);
    ctx.lineTo(px + 12 + sway, 31);
    ctx.lineTo(px - 9 + sway, 31);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!flash) {
      ctx.strokeStyle = '#e0a960';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px - 7 + sway * 0.4, 14);
      ctx.lineTo(px + 10 + sway * 0.4, 14);
      ctx.moveTo(px - 8 + sway * 0.8, 24);
      ctx.lineTo(px + 11 + sway * 0.8, 24);
      ctx.stroke();
      ctx.fillStyle = '#f5d28c';
      ctx.beginPath();
      ctx.arc(px + 1 + sway * 0.2, 9, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Obi waist rope sash with front bow knot
  if (!flash) {
    ctx.fillStyle = '#d4a259';
    ctx.fillRect(-26, 2, 52, 6);
    ctx.fillStyle = '#c83444';
    ctx.beginPath();
    ctx.arc(10, 5, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // ── 3) Iridescent urushi-lacquered samurai cuirass (dō) + gold mon crest ──
  const cg = ctx.createRadialGradient(-8, -24, 4, 0, -6, 46);
  cg.addColorStop(0, flash ? '#ffffff' : '#4d5878');
  cg.addColorStop(0.5, flash ? '#ffffff' : '#1e2333');
  cg.addColorStop(1, flash ? '#ffffff' : '#0e1018');
  ctx.fillStyle = cg;
  ctx.strokeStyle = flash ? '#fff' : b.invulnerable ? '#f5cf84' : '#0c0d14';
  ctx.lineWidth = b.invulnerable && !isGhost ? 2.8 : 2.2;
  ctx.beginPath();
  ctx.ellipse(0, -10, 31, 33, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    // Specular rim along cuirass ridge
    ctx.strokeStyle = b.invulnerable ? 'rgba(255,226,158,0.85)' : '#e0a960';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -10, 27, -2.2, -0.45);
    ctx.stroke();
    // Braided crimson odoshi lacing tiers
    ctx.strokeStyle = '#c83444';
    ctx.lineWidth = 2.6;
    for (const ry of [-18, -8, 1]) {
      ctx.beginPath();
      ctx.moveTo(-24, ry);
      ctx.quadraticCurveTo(0, ry + 7, 24, ry - 1);
      ctx.stroke();
    }
    // Gold bamboo-leaf circular mon emblem etched on breastplate!
    ctx.strokeStyle = '#f2c97d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(10, -14, 7.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f2c97d';
    ctx.beginPath();
    ctx.ellipse(10, -14, 4.5, 1.8, -0.6, 0, Math.PI * 2);
    ctx.ellipse(10, -14, 4.5, 1.8, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rear arm / armored gauntlet supporting weapon shaft
  if (!isGhost) {
    ctx.save();
    ctx.translate(10, -18);
    ctx.strokeStyle = flash ? '#fff' : '#262b3d';
    ctx.lineWidth = 8.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(14 + thrust * 24, 12);
    ctx.stroke();
    ctx.fillStyle = flash ? '#fff' : '#d4a259';
    ctx.beginPath();
    ctx.arc(15 + thrust * 24, 12, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Layered curved samurai shoulder pauldron (sode)
  ctx.save();
  ctx.translate(-12, -26);
  ctx.rotate(-0.2 + thrust * 0.18);
  for (let row = 0; row < 3; row++) {
    ctx.fillStyle = flash ? '#fff' : row === 0 ? '#2b3246' : row === 1 ? '#202636' : '#181c28';
    ctx.strokeStyle = flash ? '#fff' : '#e0a960';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-19, -11 + row * 9, 36, 10, 3);
    ctx.fill();
    ctx.stroke();
  }
  if (!flash) {
    ctx.strokeStyle = '#c83444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -6); ctx.lineTo(-12, 14);
    ctx.moveTo(6, -6); ctx.lineTo(6, 14);
    ctx.stroke();
  }
  ctx.restore();

  // ── 4) Horned Kabutomushi Head, Neck Shikoro & Menpo Mandible Guard ──
  ctx.save();
  ctx.translate(6, -35 + kneel * 10);
  ctx.rotate(kneel * 0.58 + thrust * 0.14 - crouch * 0.1);

  // Protective layered rear neck guard (shikoro)
  if (!flash) {
    ctx.fillStyle = '#24293b';
    ctx.strokeStyle = '#d4a259';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(-28, 12);
    ctx.lineTo(-12, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Chitin head dome with lacquer gradient
  const hg = ctx.createRadialGradient(-4, -9, 2, 0, 0, 23);
  hg.addColorStop(0, flash ? '#fff' : '#434c69');
  hg.addColorStop(0.65, flash ? '#fff' : '#1b2030');
  hg.addColorStop(1, flash ? '#fff' : '#0f1119');
  ctx.fillStyle = hg;
  ctx.strokeStyle = flash ? '#fff' : '#0b0c12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(2, -6, 21, 17.5, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crimson samurai cheek/mandible plate (menpo)
  if (!flash) {
    ctx.fillStyle = '#8b1f2d';
    ctx.strokeStyle = '#e0a960';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.lineTo(22, 1);
    ctx.lineTo(17, 10);
    ctx.lineTo(0, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Iconic forked Japanese Rhinoceros Beetle Y-horn with gold collar!
  ctx.fillStyle = flash ? '#fff' : '#161a26';
  ctx.strokeStyle = flash ? '#fff' : '#e0a960';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(10, -14);
  ctx.quadraticCurveTo(36, -30, 50, -58);
  ctx.lineTo(56, -69);
  ctx.lineTo(45, -62);
  ctx.lineTo(40, -72);
  ctx.lineTo(36, -55);
  ctx.quadraticCurveTo(22, -31, 4, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (!flash) {
    // Small secondary dorsal thoracic crest horn!
    ctx.beginPath();
    ctx.moveTo(-6, -20);
    ctx.quadraticCurveTo(-12, -36, -4, -44);
    ctx.quadraticCurveTo(-2, -32, 2, -21);
    ctx.fill();
    ctx.stroke();
  }

  // Determined glowing amber eye (honorable guardian!)
  if (!isGhost) {
    drawGlow(ctx, 'amber', 14, -7, 16, 0.58);
    ctx.fillStyle = b.phase === 2 ? '#ffe4a4' : '#f2c272';
    ctx.beginPath();
    ctx.ellipse(14, -7, 4.8, 3.3, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff9ec';
    ctx.beginPath();
    ctx.arc(15.4, -8, 1.4, 0, Math.PI * 2);
    ctx.fill();
    // Crisp determined brow plate
    ctx.strokeStyle = '#d4a259';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(9, -11);
    ctx.lineTo(20, -10);
    ctx.stroke();
  }
  ctx.restore();

  // ── 5) Animated Weapons: Jumonji-Yari Cross-Spear OR Laminated Yumi Bow ──
  if (weapon === 'spear') {
    const spearAngle =
      kneel > 0.35
        ? -Math.PI * 0.48
        : b.invulnerable
          ? -0.92
          : -0.06 + Math.sin(time * 3.5) * 0.05;
    const ext = thrust * 56;

    ctx.save();
    ctx.translate(ext * 0.6, -6 + kneel * 12);
    ctx.rotate(spearAngle);

    // Lacquered oak shaft with spiral rattan grip wraps
    ctx.strokeStyle = flash ? '#fff' : '#6f422b';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-66, 0);
    ctx.lineTo(78, 0);
    ctx.stroke();
    if (!flash) {
      ctx.strokeStyle = '#2a1810';
      ctx.lineWidth = 2.4;
      for (let gx = -24; gx <= 12; gx += 10) {
        ctx.beginPath();
        ctx.moveTo(gx, -4);
        ctx.lineTo(gx + 5, 4);
        ctx.stroke();
      }
      ctx.strokeStyle = '#e8b96a';
      ctx.lineWidth = 3.2;
      for (const gx of [-12, 34, 68]) {
        ctx.beginPath();
        ctx.moveTo(gx, -4.5);
        ctx.lineTo(gx, 4.5);
        ctx.stroke();
      }
      // Flowing crimson braided tassel beneath cross-guard
      const ts = Math.sin(time * 12) * 8;
      ctx.strokeStyle = '#c83444';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(68, 3);
      ctx.quadraticCurveTo(56, 17 + ts * 0.4, 44, 27 + ts);
      ctx.stroke();
    }

    // Gleaming Jumonji-Yari cross-spear crescent wings!
    const blg = ctx.createLinearGradient(72, -10, 134, 0);
    blg.addColorStop(0, flash ? '#fff' : '#f2f6ff');
    blg.addColorStop(0.58, flash ? '#fff' : '#adc2d8');
    blg.addColorStop(1, flash ? '#fff' : '#ffffff');
    ctx.fillStyle = blg;
    ctx.strokeStyle = '#151924';
    ctx.lineWidth = 1.4;
    // Cross-guard wings
    ctx.beginPath();
    ctx.moveTo(74, -22);
    ctx.quadraticCurveTo(84, -8, 84, 0);
    ctx.quadraticCurveTo(84, 8, 74, 22);
    ctx.lineTo(78, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Main hammered steel spearhead
    ctx.beginPath();
    ctx.moveTo(74, -8);
    ctx.lineTo(136, 0);
    ctx.lineTo(74, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    // Tall asymmetric Japanese Yumi Bow with laminated lacquer & rattan wraps
    const pull = bowDraw;
    ctx.save();
    ctx.translate(14, -10);
    const localAim = b.aimAngle !== undefined ? Math.atan2(Math.sin(b.aimAngle), Math.abs(Math.cos(b.aimAngle))) : 0;
    ctx.rotate(localAim * 0.45);

    const stringX = -8 - pull * 28;
    ctx.strokeStyle = 'rgba(246,238,220,0.92)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(6, -58 + pull * 6);
    ctx.lineTo(stringX, 0);
    ctx.lineTo(6, 50 - pull * 6);
    ctx.stroke();

    ctx.strokeStyle = flash ? '#fff' : '#85222c';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6, -58 + pull * 6);
    ctx.quadraticCurveTo(35 - pull * 4, -20, 22, 0);
    ctx.quadraticCurveTo(30 - pull * 4, 26, 6, 50 - pull * 6);
    ctx.stroke();
    ctx.strokeStyle = '#e8b96a';
    ctx.lineWidth = 2.4;
    for (const wy of [-34, -8, 8, 30]) {
      ctx.beginPath();
      ctx.moveTo(22, wy);
      ctx.lineTo(27, wy);
      ctx.stroke();
    }

    if (pull > 0.08 && !isGhost) {
      drawGlow(ctx, 'amber', stringX + 48, 0, 24, 0.58 * pull);
      ctx.strokeStyle = '#e8c484';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(stringX, 0);
      ctx.lineTo(stringX + 66, 0);
      ctx.stroke();
      ctx.fillStyle = '#fff5dc';
      ctx.beginPath();
      ctx.moveTo(stringX + 66, -5);
      ctx.lineTo(stringX + 79, 0);
      ctx.lineTo(stringX + 66, 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Front gauntlet hand gripping foreground side
  if (!isGhost) {
    ctx.fillStyle = flash ? '#fff' : '#262b3d';
    ctx.strokeStyle = flash ? '#fff' : '#e0a960';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(4 + thrust * 16, -6 + kneel * 10, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawKabutoWardenBoss(
  ctx: CanvasRenderingContext2D,
  b: BossState,
  time: number,
  drawGlow: DrawGlowFn
): void {
  // 1) Afterimages during high-speed lunges and leaps
  for (const img of b.afterimages ?? []) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, img.alpha * 0.45);
    const ghost: BossState = {
      ...b,
      x: img.x,
      y: img.y,
      facing: img.facing,
      weapon: img.weapon,
      crouch: img.crouch,
      hitFlashTimer: 0,
    };
    drawKabutoBody(ctx, ghost, time, drawGlow, true);
    ctx.restore();
  }

  // 2) Flowing physics-driven crimson samurai scarf trail
  const pts = b.scarfPoints;
  if (pts && pts.length > 1) {
    ctx.save();
    ctx.strokeStyle = '#c83444';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < pts.length - 1; i++) {
      ctx.lineWidth = Math.max(3, 14 - i * 1.4);
      ctx.beginPath();
      ctx.moveTo(pts[i].x, pts[i].y);
      ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#f2c272';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y + 2);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y + 2);
    ctx.stroke();
    ctx.restore();
  }

  // 3) Main articulated body
  drawKabutoBody(ctx, b, time, drawGlow, false);

  // 4) Clear diegetic INVULNERABLE / DODGE-ONLY golden parry ring!
  if (b.active && !b.defeated && b.invulnerable && b.move !== 'kbYield') {
    const cx = b.x + b.w * 0.5;
    const cy = b.y + b.h * 0.48;
    const pulse = 1 + Math.sin(time * 9) * 0.08;
    const flashBoost = (b.deflectFlashTimer ?? 0) > 0 ? 0.55 : 0;
    drawGlow(ctx, 'amber', cx, cy, 86 * pulse, 0.34 + flashBoost * 0.6);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * 0.9);
    ctx.strokeStyle = `rgba(242,194,114,${0.62 + flashBoost * 0.38})`;
    ctx.lineWidth = 2.4 + flashBoost * 2.5;
    ctx.setLineDash([12, 9]);
    ctx.beginPath();
    ctx.arc(0, 0, 62 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}

/** Draw crisp feathered arrows, vertical arrow-rain warning lanes & crimson spear waves */
export function drawKabutoProjectile(
  ctx: CanvasRenderingContext2D,
  pr: ProjectileState,
  time: number,
  drawGlow: DrawGlowFn
): boolean {
  if (pr.style !== 'arrow' && pr.style !== 'arrowRain' && pr.style !== 'spearWave') return false;

  if (pr.style === 'arrow' || pr.style === 'arrowRain') {
    const angle = pr.angle ?? Math.atan2(pr.vy, pr.vx);
    if (pr.tell !== undefined && pr.tell > 0) {
      // Crisp dashed vermilion sightline telegraph so players can cleanly dodge!
      const len = pr.style === 'arrowRain' ? (pr.floorY ?? 740) - pr.y : 720;
      const pulse = 0.5 + 0.5 * Math.sin(time * 24);
      ctx.save();
      ctx.strokeStyle = `rgba(242,194,114,${0.48 + pulse * 0.38})`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(pr.x, pr.y);
      ctx.lineTo(pr.x + Math.cos(angle) * len, pr.y + Math.sin(angle) * len);
      ctx.stroke();
      ctx.setLineDash([]);
      if (pr.style === 'arrowRain') {
        drawGlow(ctx, 'amber', pr.x, pr.floorY ?? 740, 26, 0.45 + pulse * 0.25);
        ctx.strokeStyle = '#f2c272';
        ctx.beginPath();
        ctx.ellipse(pr.x, (pr.floorY ?? 740) - 4, 18, 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return true;
    }

    // Motion ribbon trail
    if (pr.trail && pr.trail.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(242,194,114,0.48)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pr.trail[0].x, pr.trail[0].y);
      for (const pt of pr.trail) ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.restore();
    }

    drawGlow(ctx, 'amber', pr.x, pr.y, 18, 0.48);
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(angle);
    // Bamboo shaft
    ctx.strokeStyle = '#f0d8a8';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();
    // Steel tip
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(12, -4.5);
    ctx.lineTo(24, 0);
    ctx.lineTo(12, 4.5);
    ctx.closePath();
    ctx.fill();
    // Vermilion fletching feathers
    ctx.fillStyle = '#c83444';
    ctx.beginPath();
    ctx.moveTo(-24, -1);
    ctx.lineTo(-14, -7);
    ctx.lineTo(-10, -1);
    ctx.moveTo(-24, 1);
    ctx.lineTo(-14, 7);
    ctx.lineTo(-10, 1);
    ctx.fill();
    ctx.restore();
    return true;
  }

  // Spear ground crescent wave — jump or dash through!
  const dir = Math.sign(pr.vx || 1);
  const fy = pr.floorY ?? pr.y + 34;
  drawGlow(ctx, 'crimson', pr.x, fy - 28, 42, 0.45);
  ctx.save();
  ctx.translate(pr.x, fy);
  ctx.scale(dir, 1);
  const wg = ctx.createLinearGradient(-16, -60, 22, 0);
  wg.addColorStop(0, 'rgba(242,194,114,0.9)');
  wg.addColorStop(0.55, 'rgba(200,52,68,0.88)');
  wg.addColorStop(1, 'rgba(200,52,68,0.08)');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.quadraticCurveTo(10, -28, 4, -58);
  ctx.quadraticCurveTo(26, -24, 18, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fff3d4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.quadraticCurveTo(18, -28, 6, -56);
  ctx.stroke();
  ctx.restore();
  return true;
}
