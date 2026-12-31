import type { BossState, MistCloudState } from '../types';
import type { DrawGlowFn } from './types';

/** Draw a curved Chinese dao saber with punched holes along the sharp edge */
export function drawPerforatedDaoSaber(
  ctx: CanvasRenderingContext2D,
  length: number,
  poisoned: boolean,
  flash: boolean,
  time: number,
  isSon = false,
  whip = 0
): void {
  const s = isSon ? 0.78 : 1.0;
  const L = length * s;
  ctx.save();

  // Subtle emerald poison sheen trailing off the blade holes
  if (poisoned && !flash) {
    ctx.save();
    ctx.globalAlpha = 0.36 + Math.sin(time * 9) * 0.1;
    ctx.strokeStyle = '#3ef08e';
    ctx.lineWidth = isSon ? 9 : 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(L * 0.2, 0);
    ctx.quadraticCurveTo(L * 0.65, -L * 0.08, L * 1.0, -L * 0.24);
    ctx.stroke();
    ctx.restore();
  }

  // Curved steel blade body
  ctx.fillStyle = flash ? '#ffffff' : poisoned ? '#d2ebe0' : '#96a2a8';
  ctx.strokeStyle = flash ? '#ffffff' : poisoned ? '#2e9e61' : '#262f33';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -3.5 * s);
  ctx.quadraticCurveTo(L * 0.55, -5.5 * s, L * 0.92, -13 * s);
  ctx.quadraticCurveTo(L * 1.04, -18 * s, L * 0.88, -21 * s);
  ctx.quadraticCurveTo(L * 0.52, -12 * s, 0, -7 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Razor edge glint along the curved spine
  if (!flash) {
    ctx.strokeStyle = poisoned ? 'rgba(218, 255, 236, 0.85)' : 'rgba(235, 244, 248, 0.7)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(L * 0.14, -7 * s);
    ctx.quadraticCurveTo(L * 0.56, -12.5 * s, L * 0.89, -19.5 * s);
    ctx.stroke();
  }

  // Punched circular holes along the sharp blade edge
  const holes = isSon ? 3 : 4;
  for (let i = 0; i < holes; i++) {
    const u = 0.28 + (i / holes) * 0.54;
    const hx = L * u;
    const hy = -6 * s - u * u * 11 * s;
    ctx.fillStyle = poisoned && !flash ? '#3ef08e' : '#101518';
    ctx.beginPath();
    ctx.arc(hx, hy, (isSon ? 2.1 : 2.6) * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gilded Chinese disk guard & wrapped hilt + velocity-reactive crimson tassel
  if (!flash) {
    ctx.fillStyle = '#c89e4e';
    ctx.fillRect(-3.5, -9 * s, 5.5, 11 * s);
    ctx.fillStyle = '#1b1a1f';
    ctx.fillRect(-16 * s, -4.5 * s, 13 * s, 4.5 * s);
    const tasselLag = Math.max(-10, Math.min(10, whip * 0.55));
    ctx.strokeStyle = '#c92a3d';
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16 * s, -2 * s);
    ctx.quadraticCurveTo(
      -23 * s,
      3 * s + Math.sin(time * 9 + (isSon ? 1.4 : 0)) * 2.5 + tasselLag * 0.4,
      -28 * s - Math.abs(tasselLag) * 0.4,
      8 * s + tasselLag
    );
    ctx.stroke();
  }
  ctx.restore();
}

export function drawMistClouds(
  ctx: CanvasRenderingContext2D,
  clouds: MistCloudState[],
  time: number
): void {
  for (const mc of clouds) {
    const fadeIn = Math.min(1, (mc.maxLife - mc.life) / 0.25);
    const fadeOut = Math.min(1, mc.life / 0.65);
    const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
    if (alpha <= 0.01) continue;

    ctx.save();
    ctx.translate(mc.x, mc.y);
    for (let i = 0; i < 6; i++) {
      const ang = mc.phase * 0.45 + (i / 6) * Math.PI * 2;
      const ox = Math.cos(ang) * mc.radius * 0.34;
      const oy = Math.sin(ang * 0.8 + time * 1.4) * mc.radius * 0.14 - i * 3;
      const r = mc.radius * (0.48 + (i % 3) * 0.16);
      const grad = ctx.createRadialGradient(ox, oy, 2, ox, oy, r);
      grad.addColorStop(0, `rgba(92, 245, 156, ${0.3 * alpha})`);
      grad.addColorStop(0.55, `rgba(34, 155, 88, ${0.19 * alpha})`);
      grad.addColorStop(1, 'rgba(12, 58, 34, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = `rgba(148, 255, 196, ${0.65 * alpha})`;
    for (let i = 0; i < 4; i++) {
      const px = Math.sin(time * 2.1 + i * 2.3 + mc.phase) * mc.radius * 0.55;
      const py = -((time * 22 + i * 16) % (mc.radius * 0.85));
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawExpandingCuts(
  ctx: CanvasRenderingContext2D,
  b: BossState,
  time: number,
  drawGlow: DrawGlowFn
): void {
  const cuts = b.expandingCuts;
  if (!cuts || cuts.length === 0) return;

  for (const cut of cuts) {
    ctx.save();
    ctx.translate(cut.x, cut.y);

    if (cut.telegraphTimer > 0) {
      // Apparition phase: crisp glowing spatial fracture cuts gather around her!
      const prog = 1 - Math.max(0, cut.telegraphTimer) / Math.max(0.01, cut.maxTelegraph);
      const pulse = 0.55 + prog * 0.45;
      drawGlow(ctx, 'jade', 0, 0, cut.radius * 1.9, 0.48 * pulse);

      // Converging inner ring
      ctx.strokeStyle = `rgba(248, 224, 114, ${0.86 * pulse})`;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, cut.radius, cut.seedAngle + time * 4, cut.seedAngle + time * 4 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 8 appearing tapered spatial blade-cut streaks radiating & crisscrossing around origin
      for (let i = 0; i < 8; i++) {
        const a = cut.seedAngle + (i * Math.PI) / 4 + prog * 0.52;
        const innerR = 14;
        const outerR = cut.radius * (1.28 + (i % 2) * 0.48);
        const nx = -Math.sin(a) * (1.8 + prog * 1.5);
        const ny = Math.cos(a) * (1.8 + prog * 1.5);
        const mx = Math.cos(a) * (innerR + (outerR - innerR) * 0.45);
        const my = Math.sin(a) * (innerR + (outerR - innerR) * 0.45);
        ctx.fillStyle = i % 2 === 0 ? `rgba(128, 255, 190, ${0.9 * pulse})` : `rgba(255, 244, 184, ${0.85 * pulse})`;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
        ctx.lineTo(mx + nx, my + ny);
        ctx.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
        ctx.lineTo(mx - nx, my - ny);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      continue;
    }

    // Active expanding spatial blade-cut ring!
    const distFade = Math.max(0, Math.min(1, (cut.maxRadius - cut.radius) / 260));
    const dashFade = cut.dodgedByDash ? 0.36 : 1.0;
    const alpha = distFade * dashFade;
    if (alpha <= 0.02) {
      ctx.restore();
      continue;
    }

    // Outer dashed anticipation edge (18px ahead) so dash timing is super readable
    ctx.strokeStyle = `rgba(248, 226, 128, ${0.42 * alpha})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, cut.radius + 18, time * 2.4, time * 2.4 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Wide luminous emerald cut aura along wavefront
    ctx.globalAlpha = 0.32 * alpha;
    ctx.strokeStyle = '#38e889';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(0, 0, cut.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Sharp main cutting ring
    ctx.globalAlpha = 0.88 * alpha;
    ctx.strokeStyle = '#8fffc4';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(0, 0, cut.radius, 0, Math.PI * 2);
    ctx.stroke();

    // White razor steel core
    ctx.globalAlpha = 0.94 * alpha;
    ctx.strokeStyle = '#f6fff9';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, cut.radius, 0, Math.PI * 2);
    ctx.stroke();

    // 10 orbiting tapered crescent spatial blade-cuts slicing along the expanding ring!
    const spin = cut.seedAngle + cut.radius * 0.008;
    const blades = 10;
    for (let i = 0; i < blades; i++) {
      const a = spin + (i * Math.PI * 2) / blades;
      const bx = Math.cos(a) * cut.radius;
      const by = Math.sin(a) * cut.radius;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(a + Math.PI * 0.5 + (i % 2 === 0 ? 0.36 : -0.36));

      ctx.globalAlpha = 0.86 * alpha;
      ctx.fillStyle = i % 2 === 0 ? '#5effa8' : '#f7e182';
      ctx.beginPath();
      ctx.moveTo(-36, -5);
      ctx.quadraticCurveTo(0, 9, 36, -5);
      ctx.quadraticCurveTo(0, 1.5, -36, -5);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-26, -3);
      ctx.quadraticCurveTo(0, 6, 26, -3);
      ctx.quadraticCurveTo(0, 2, -26, -3);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}

/** Build a tapered crescent ribbon polygon along [ang0, ang1] for organic sword trails */
function traceTaperedCrescent(
  ctx: CanvasRenderingContext2D,
  radius: number,
  ang0: number,
  ang1: number,
  maxWidth: number,
  steps = 20
): void {
  const outerX: number[] = [];
  const outerY: number[] = [];
  const innerX: number[] = [];
  const innerY: number[] = [];

  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const ang = ang0 + (ang1 - ang0) * u;
    // Needle-thin at tail (u=0), thick sweeping belly toward leading tip (u~0.75), razor point at head (u=1)
    const belly = Math.sin(Math.pow(u, 0.72) * Math.PI);
    const halfW = maxWidth * (0.04 + 0.96 * belly) * 0.5;
    const rOut = radius + halfW * 0.68;
    const rIn = Math.max(4, radius - halfW * 1.15);
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    outerX.push(c * rOut);
    outerY.push(s * rOut);
    innerX.push(c * rIn);
    innerY.push(s * rIn);
  }

  ctx.beginPath();
  ctx.moveTo(outerX[0], outerY[0]);
  for (let i = 1; i <= steps; i++) {
    ctx.lineTo(outerX[i], outerY[i]);
  }
  for (let i = steps; i >= 0; i--) {
    ctx.lineTo(innerX[i], innerY[i]);
  }
  ctx.closePath();
}

function drawSlashRibbons(ctx: CanvasRenderingContext2D, b: BossState): void {
  const ribbons = b.slashRibbons;
  if (!ribbons || ribbons.length === 0) return;

  for (const sr of ribbons) {
    const t = Math.max(0, Math.min(1, sr.life / sr.maxLife));
    if (t <= 0.01) continue;
    const elapsedFrac = 1 - t;

    // Rapid whip-in sweep over first 20% of lifetime, then trailing tail catches up!
    const headFrac = Math.min(1, elapsedFrac / 0.2);
    const headEase = 1 - Math.pow(1 - headFrac, 3);
    const tailFrac = Math.max(0, (elapsedFrac - 0.16) / 0.84);
    const tailEase = tailFrac * tailFrac;

    const curHead = sr.startAng + (sr.endAng - sr.startAng) * headEase;
    const curTail = sr.startAng + (sr.endAng - sr.startAng) * tailEase * 0.88;
    if (Math.abs(curHead - curTail) < 0.04) continue;

    // Slight radial expansion as the shockwave slash dissipates
    const r = sr.radius + elapsedFrac * 12;
    const w = sr.width * (0.45 + 0.75 * t);

    ctx.save();
    ctx.translate(sr.x, sr.y);
    if (sr.flip) ctx.scale(-1, 1);
    if (sr.tilt) ctx.rotate(sr.tilt);
    ctx.scale(1, sr.scaleY ?? 0.86);

    // 1) Outer luminous mist bloom crescent
    ctx.globalAlpha = 0.34 * t;
    ctx.fillStyle = sr.glowColor ?? '#2fd87b';
    traceTaperedCrescent(ctx, r, curTail, curHead, w * 2.15, 18);
    ctx.fill();

    // 2) Main sharp colored blade-wind crescent
    ctx.globalAlpha = 0.9 * t;
    ctx.fillStyle = sr.color;
    traceTaperedCrescent(ctx, r + 1.5, curTail, curHead, w * 1.18, 20);
    ctx.fill();

    // 3) Razor white-jade steel core along the outer leading rim
    ctx.globalAlpha = 0.95 * t;
    ctx.fillStyle = '#f6fff9';
    traceTaperedCrescent(ctx, r + w * 0.2, curTail + (curHead - curTail) * 0.18, curHead, Math.max(2.2, w * 0.42), 16);
    ctx.fill();

    // 4) Fine inner wind-shear slipstream filament trailing inside the arc
    ctx.globalAlpha = 0.56 * t;
    ctx.strokeStyle = sr.color;
    ctx.lineWidth = Math.max(1.2, w * 0.16);
    ctx.lineCap = 'round';
    const anticlockwise = curHead < curTail;
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      Math.max(10, r - w * 0.72),
      curTail + (curHead - curTail) * 0.12,
      curHead - (curHead - curTail) * 0.08,
      anticlockwise
    );
    ctx.stroke();

    // 5) Venom mist droplets & sparks flung off the perforated saber holes along the wake
    const seed = sr.seed ?? 1.7;
    ctx.fillStyle = sr.color;
    for (let k = 0; k < 6; k++) {
      const kf = 0.18 + (k / 6) * 0.78;
      const kang = curTail + (curHead - curTail) * kf;
      const drift = elapsedFrac * (16 + (k % 3) * 9) + Math.sin(seed + k * 2.1) * 4;
      const kr = r + ((k % 2 === 0 ? 1 : -1) * w * 0.35) + drift;
      ctx.globalAlpha = 0.72 * t * (1 - k * 0.07);
      ctx.beginPath();
      ctx.arc(Math.cos(kang) * kr, Math.sin(kang) * kr, Math.max(1.2, (3.2 - k * 0.25) * t), 0, Math.PI * 2);
      ctx.fill();
    }

    // 6) Leading razor flare spark at the blade tip
    const tipX = Math.cos(curHead) * (r + w * 0.16);
    const tipY = Math.sin(curHead) * (r + w * 0.16);
    ctx.globalAlpha = 0.96 * t;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(tipX, tipY, Math.max(2, w * 0.32), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function drawBladeTipTrails(ctx: CanvasRenderingContext2D, b: BossState): void {
  const trails = b.bladeTrails;
  if (!trails) return;

  const renderRibbon = (pts: { x: number; y: number; alpha: number }[], color: string, core: string, maxW: number) => {
    if (pts.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const u = i / (pts.length - 1);
      const a = Math.max(0, Math.min(1, p1.alpha)) * u;
      if (a <= 0.02) continue;

      ctx.globalAlpha = a * 0.48;
      ctx.strokeStyle = color;
      ctx.lineWidth = maxW * u;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = core;
      ctx.lineWidth = Math.max(1.2, maxW * 0.38 * u);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
  };

  renderRibbon(trails.son, b.yellowPhase ? '#f4d86c' : '#3ef08e', '#e8fff3', 6.5);
  renderRibbon(trails.mother, b.yellowPhase ? '#f7e48d' : '#7affb8', '#ffffff', 8.5);
}

function drawArticulatedSaberArm(
  ctx: CanvasRenderingContext2D,
  shoulderX: number,
  shoulderY: number,
  angle: number,
  angVel: number,
  length: number,
  flash: boolean,
  time: number,
  isSon: boolean,
  respectFade: number
): void {
  const upperLen = isSon ? 11.5 : 13.5;
  const foreLen = isSon ? 12.5 : 14.5;
  // Natural martial elbow bend + angular velocity whip so swings snap & follow through fluidly
  const whip = Math.max(-0.55, Math.min(0.55, angVel * 0.024));
  const bend = Math.sin(angle * 0.9) * 0.44 + (isSon ? -0.22 : 0.18) - whip * 0.42;
  const elbowX = shoulderX + Math.cos(angle - bend * 0.65) * upperLen;
  const elbowY = shoulderY + Math.sin(angle - bend * 0.65) * upperLen;
  const wristAngle = angle + bend * 0.28 + whip * 0.35;
  const wristX = elbowX + Math.cos(wristAngle) * foreLen;
  const wristY = elbowY + Math.sin(wristAngle) * foreLen;

  ctx.save();
  ctx.globalAlpha *= respectFade;

  // Chitin upper arm
  ctx.strokeStyle = flash ? '#ffffff' : isSon ? '#18211f' : '#25332f';
  ctx.lineWidth = isSon ? 5.2 : 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY);
  ctx.lineTo(elbowX, elbowY);
  ctx.stroke();

  // Armored forearm vambrace
  ctx.save();
  ctx.translate(elbowX, elbowY);
  ctx.rotate(wristAngle);
  if (!flash) {
    ctx.fillStyle = isSon ? '#39454b' : '#55656e';
    ctx.strokeStyle = '#c89e4e';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.roundRect(-1.5, -3.6, foreLen + 2, 7.2, 2.6);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-1.5, -3.6, foreLen + 2, 7.2, 2.6);
    ctx.fill();
  }
  ctx.restore();

  // Perforated Dao saber rotating gracefully from wrist with velocity lag
  ctx.translate(wristX, wristY);
  ctx.rotate(wristAngle + bend * 0.16 + whip * 0.32);
  drawPerforatedDaoSaber(ctx, length, true, flash, time, isSon, whip * 8);
  ctx.restore();
}

function drawArmoredLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  phaseOff: number,
  legPhase: number,
  moveVx: number,
  moveVy: number,
  crouch: number,
  kneel: number,
  airborne: number,
  footOffsetY: number,
  flash: boolean,
  isBack: boolean
): void {
  const speedRatio = Math.min(1, Math.abs(moveVx) / 170);
  const lungeSplit = Math.min(1, Math.max(0, (Math.abs(moveVx) - 260) / 280));
  const stride =
    (Math.sin(legPhase + phaseOff) * 14 * (1 - lungeSplit * 0.65) +
      (isBack ? -15 : 14) * lungeSplit) *
    speedRatio;
  // Real foot lift during forward swing phase so legs step crisply instead of sliding
  const stepLift = Math.max(0, Math.cos(legPhase + phaseOff)) * 9.5 * speedRatio * (1 - lungeSplit * 0.55);

  // Tuck spring hind legs gracefully during leaps, extend slightly on descent
  const airTuck = airborne * (moveVy < 0 ? 16 : 6.5);
  const kneeX = hipX - 18 + stride * 0.44 - crouch * 6 - airborne * 4.5;
  const kneeY = 1 - crouch * 11.5 + kneel * 11 - airTuck * 0.55 - stepLift * 0.45;
  const footX = hipX + 6 + stride - airborne * (isBack ? 8 : 3);
  const footY = footOffsetY - airTuck - stepLift;

  // Muscular chitin femur & spring tibia
  ctx.strokeStyle = flash ? '#ffffff' : isBack ? '#141c1a' : '#22312c';
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(hipX, 8);
  ctx.lineTo(kneeX, kneeY);
  ctx.lineTo(footX, footY);
  ctx.stroke();

  if (flash) return;

  // Armored iron thigh plate & shin greave
  ctx.strokeStyle = isBack ? '#343e44' : '#53626b';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(hipX - 3, 6);
  ctx.lineTo(kneeX, kneeY);
  ctx.stroke();

  ctx.strokeStyle = isBack ? '#2c353a' : '#4a5760';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(kneeX + 2, kneeY + 3);
  ctx.lineTo(footX - 1, footY - 4);
  ctx.stroke();

  // Articulated brass-rimmed knee guard
  ctx.fillStyle = isBack ? '#3a4348' : '#65757e';
  ctx.strokeStyle = '#c89e4e';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(kneeX, kneeY, 5.2, 4.2, -0.35 - crouch * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Articulated clawed steel sabaton that tilts naturally during steps & leaps
  const footPitch = airborne * (moveVy > 0 ? 0.35 : -0.25) - (stepLift / 10) * 0.22;
  ctx.save();
  ctx.translate(footX, footY);
  ctx.rotate(footPitch);
  ctx.fillStyle = '#333d42';
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.lineTo(9, 1);
  ctx.lineTo(-1, 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLayeredPauldron(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tilt: number,
  flash: boolean,
  isBack: boolean
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  for (let i = 0; i < 3; i++) {
    const py = i * 4.5 - 3;
    const pw = 11 - i * 1.4;
    ctx.fillStyle = flash ? '#ffffff' : isBack ? '#2c353a' : i === 0 ? '#5c6b73' : '#414d54';
    ctx.strokeStyle = flash ? '#ffffff' : i === 0 ? '#c89e4e' : '#182024';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-pw * 0.5, py, pw, 5.2, 2.2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawFleaBody(
  ctx: CanvasRenderingContext2D,
  b: BossState,
  time: number,
  drawGlow: DrawGlowFn,
  isGhost = false
): void {
  const cx = b.x + b.w * 0.5;
  const floorY = b.y + b.h;
  const crouch = b.crouch ?? 0;
  const kneel = b.kneelBlend ?? 0;
  const airborne = Math.max(0, Math.min(1, (b.floorY - floorY) / 28));
  const flash = !isGhost && b.hitFlashTimer > 0;
  const breath = Math.sin(time * 4.6) * 2.1;
  const strideBounce = isGhost ? 0 : (b.strideBounce ?? 0);
  const bodyY = floorY - 46 + crouch * 14 + kneel * 18 + breath * 0.55 + strideBounce;
  const spinning = (b.spinAngle ?? 0) > 0.5;
  const sqX = b.squashX ?? 1;
  const sqY = b.squashY ?? 1;
  const spinForeshorten = spinning ? 0.72 + 0.28 * Math.cos((b.spinPhase ?? 0) * 1.15) : 1;

  ctx.save();
  ctx.translate(cx, bodyY);

  // Ground shadow (softly shrinks while airborne)
  if (!isGhost) {
    const shadowScale = Math.max(0.35, 1 - (b.floorY - floorY) / 260);
    ctx.fillStyle = `rgba(0,0,0,${0.52 * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(0, b.floorY - bodyY + 2, 36 * shadowScale, 8.5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Luminous golden/yellow protection barrier during yellow-phase attacks!
  if (!isGhost && b.yellowPhase) {
    ctx.save();
    const deflectBoost = (b.deflectFlashTimer ?? 0) > 0 ? 1.35 : 1.0;
    const pulse = (0.76 + Math.sin(time * 16) * 0.14) * deflectBoost;
    drawGlow(ctx, 'amber', 0, -6, 86, Math.min(0.65, 0.46 * pulse));
    ctx.strokeStyle = `rgba(248, 218, 98, ${Math.min(1, 0.9 * pulse)})`;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(0, -6, 50, 58, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 246, 192, ${Math.min(1, 0.65 * pulse)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -6, 56, time * 5, time * 5 + Math.PI * 1.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -6, 56, time * 5 + Math.PI, time * 5 + Math.PI * 2.25);
    ctx.stroke();
    ctx.restore();
  }

  // Distinct rotating octagonal Jade-Steel Seal during Unbreakable Cuts stance!
  if (!isGhost && b.move === 'mfUnbreakableCuts' && b.invulnerable) {
    ctx.save();
    ctx.translate(0, -6);
    drawGlow(ctx, 'jade', 0, 0, 92, 0.45);
    for (let ring = 0; ring < 2; ring++) {
      ctx.save();
      ctx.rotate((ring === 0 ? 1 : -1) * time * 1.8 + ring * (Math.PI / 4));
      ctx.strokeStyle = ring === 0 ? 'rgba(116, 255, 186, 0.85)' : 'rgba(248, 224, 114, 0.78)';
      ctx.lineWidth = ring === 0 ? 2.4 : 1.8;
      const r = ring === 0 ? 60 : 48;
      ctx.beginPath();
      for (let k = 0; k <= 4; k++) {
        const a = (k * Math.PI) / 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // Explicit yellow-pause telegraph before Giro Mortal final sweep!
  if (!isGhost && b.move === 'mfDeathSpin' && b.moveStage === 'active' && b.yellowPauseDone) {
    ctx.save();
    const pPulse = 0.78 + Math.sin(time * 24) * 0.2;
    drawGlow(ctx, 'jade', 0, -4, 62, 0.45 * pPulse);
    ctx.strokeStyle = `rgba(110, 255, 176, ${pPulse})`;
    ctx.lineWidth = 2.8;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.arc(0, -4, 54, -time * 4, -time * 4 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Midair grab counterplay aura (strike in air to stun!)
  if (!isGhost && b.move === 'mfGrabLeap' && b.moveStage === 'active' && !b.grabHitDone) {
    drawGlow(ctx, 'crimson', 0, 10, 56, 0.56);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 92, 118, ${0.72 + Math.sin(time * 20) * 0.2})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 4, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Coiled leg spring aura during Agarre windup
  if (!isGhost && b.move === 'mfGrabLeap' && b.moveStage === 'windup') {
    drawGlow(ctx, 'jade', 0, floorY - bodyY - 4, 42, 0.46);
  }

  // Whirlwind rotating sword-wheel tapered crescents when spinning rapidly!
  if (!isGhost && spinning) {
    const sp = b.spinPhase ?? time * 24;
    ctx.save();
    ctx.translate(0, -6);
    ctx.rotate(0.14);
    ctx.scale(1, 0.38);
    ctx.globalAlpha = 0.56;
    ctx.fillStyle = b.yellowPhase ? '#f7dc74' : '#6effb0';
    traceTaperedCrescent(ctx, 72, sp, sp + Math.PI * 1.45, 18, 18);
    ctx.fill();
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = '#effff6';
    traceTaperedCrescent(ctx, 64, sp + 0.3, sp + Math.PI * 1.25, 8, 14);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(0, -4);
    ctx.rotate(-0.18);
    ctx.scale(1, 0.36);
    ctx.globalAlpha = 0.52;
    ctx.fillStyle = b.yellowPhase ? '#8fffc4' : '#e8fff3';
    traceTaperedCrescent(ctx, 60, -sp, -sp + Math.PI * 1.35, 14, 16);
    ctx.fill();
    ctx.restore();
  }

  const leanTilt = (b.danceLean ?? 0) * 0.72 + (b.bodyTilt ?? 0);
  ctx.rotate(leanTilt);
  ctx.scale(
    b.facing * sqX * spinForeshorten * (1 + crouch * 0.08),
    sqY * (1 - crouch * 0.11)
  );

  // Flowing tattered cloak/cape behind the flea (smooth quadratic Bezier world-relative ribbon)
  if (!isGhost && b.capePoints && b.capePoints.length >= 3) {
    ctx.save();
    ctx.scale(1 / (spinForeshorten * sqX), 1 / sqY);
    ctx.scale(b.facing, 1);
    const pts = b.capePoints;
    const rel = pts.map((pt) => ({ x: pt.x - cx, y: pt.y - bodyY }));

    // Emerald inner silk lining
    ctx.fillStyle = flash ? '#ffffff' : '#1f3b31';
    ctx.beginPath();
    ctx.moveTo(rel[0].x, rel[0].y - 6);
    for (let i = 1; i < rel.length - 1; i++) {
      const mx = (rel[i].x + rel[i + 1].x) * 0.5;
      const my = (rel[i].y + rel[i + 1].y) * 0.5 - 2;
      ctx.quadraticCurveTo(rel[i].x, rel[i].y - 2, mx, my);
    }
    const last = rel[rel.length - 1];
    ctx.lineTo(last.x, last.y - 2);
    ctx.lineTo(last.x - 4, last.y + 22);
    for (let i = rel.length - 1; i >= 1; i--) {
      const prev = rel[i - 1];
      const mx = (rel[i].x + prev.x) * 0.5;
      const my = (rel[i].y + prev.y) * 0.5 + 19 + i * 1.9;
      ctx.quadraticCurveTo(rel[i].x, rel[i].y + 19 + i * 1.9, mx, my);
    }
    ctx.closePath();
    ctx.fill();

    // Obsidian outer cape with subtle jade trim
    ctx.fillStyle = flash ? '#ffffff' : '#141d1b';
    ctx.strokeStyle = flash ? '#ffffff' : '#396e57';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(rel[0].x, rel[0].y - 9);
    for (let i = 1; i < rel.length - 1; i++) {
      const mx = (rel[i].x + rel[i + 1].x) * 0.5;
      const my = (rel[i].y + rel[i + 1].y) * 0.5 - 5;
      ctx.quadraticCurveTo(rel[i].x, rel[i].y - 5, mx, my);
    }
    ctx.lineTo(last.x, last.y - 4);
    ctx.lineTo(last.x - 6, last.y + 15);
    for (let i = rel.length - 1; i >= 1; i--) {
      const prev = rel[i - 1];
      const mx = (rel[i].x + prev.x) * 0.5;
      const my = (rel[i].y + prev.y) * 0.5 + 13 + i * 1.7;
      ctx.quadraticCurveTo(rel[i].x, rel[i].y + 13 + i * 1.7, mx, my);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  const mAngle = b.motherAngle ?? 0.25 + Math.sin(time * 5.2) * 0.08;
  const sAngle = b.sonAngle ?? -0.55 + Math.cos(time * 5.2) * 0.08;
  const mVel = isGhost ? 0 : (b.motherVel ?? 0);
  const sVel = isGhost ? 0 : (b.sonVel ?? 0);
  const respectFade = b.move === 'mfRespect' ? Math.max(0, 1 - (b.respectTimer ?? 0) * 0.5) : 1;

  // Back hind leg (armored)
  drawArmoredLeg(
    ctx,
    -8,
    Math.PI,
    b.legPhase,
    b.vx,
    b.vy,
    crouch,
    kneel,
    airborne,
    floorY - bodyY - 2,
    flash,
    true
  );

  // Back shoulder pauldron & articulated Son saber arm
  if (!isGhost) {
    drawLayeredPauldron(ctx, -8, -16 + breath * 0.2, -0.25 + sAngle * 0.22, flash, true);
  }
  drawArticulatedSaberArm(ctx, -5, -8 + breath * 0.25, sAngle, sVel, 48, flash, time, true, respectFade);

  // Hunched flea thorax & curved abdomen (subtly articulates with crouch/leap)
  const abdTilt = -0.42 - crouch * 0.16 + airborne * 0.14;
  ctx.fillStyle = flash ? '#ffffff' : isGhost ? '#2b8a5a' : '#182120';
  ctx.strokeStyle = flash ? '#ffffff' : '#354f44';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(-10, 7 + crouch * 2, 17, 22, abdTilt, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Layered chitin-steel abdomen tasset plates (hip armor!)
  if (!flash) {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#3a464c' : '#293237';
      ctx.strokeStyle = '#c89e4e';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(-12 + i * 3, 2 + i * 7 + crouch * 1.5, 13 - i * 1.4, 5.2, -0.32 - crouch * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Thorax body + Lamellar Chest Cuirass
  const thoraxTilt = 0.22 + (b.danceLean ?? 0) * 0.2;
  ctx.fillStyle = flash ? '#ffffff' : isGhost ? '#34a36b' : '#1c2625';
  ctx.strokeStyle = flash ? '#ffffff' : '#375247';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(2, -8 + breath * 0.2, 15.5, 19.5, thoraxTilt, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    const armorGrad = ctx.createLinearGradient(-10, -22, 16, 8);
    armorGrad.addColorStop(0, '#6a7a82');
    armorGrad.addColorStop(0.55, '#3b464d');
    armorGrad.addColorStop(1, '#1d2428');
    ctx.fillStyle = armorGrad;
    ctx.strokeStyle = '#c89e4e';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-8, -21 + breath * 0.2, 23, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#38c77a';
    ctx.lineWidth = 1.2;
    for (const ly of [-14, -7, 0]) {
      ctx.beginPath();
      ctx.moveTo(-6, ly + breath * 0.2);
      ctx.lineTo(13, ly + breath * 0.2);
      ctx.stroke();
    }

    ctx.fillStyle = '#c89e4e';
    ctx.fillRect(-10, 2 + breath * 0.2, 26, 4.5);
    ctx.fillStyle = '#4be38f';
    ctx.beginPath();
    ctx.arc(6, 4.2 + breath * 0.2, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Velocity-responsive crimson waist sash
    const sashDrag = Math.max(-16, Math.min(16, -b.vx * b.facing * 0.025));
    const sashLift = Math.max(-10, Math.min(10, -b.vy * 0.015));
    ctx.strokeStyle = '#b92639';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7, 5 + breath * 0.2);
    ctx.quadraticCurveTo(
      -17 + sashDrag * 0.5,
      14 + Math.sin(time * 9) * 3 + sashLift * 0.4,
      -24 + sashDrag,
      23 + Math.cos(time * 7.5) * 3 + sashLift
    );
    ctx.stroke();
  }

  // Front armored hind leg
  drawArmoredLeg(
    ctx,
    4,
    0,
    b.legPhase,
    b.vx,
    b.vy,
    crouch,
    kneel,
    airborne,
    floorY - bodyY - 2,
    flash,
    false
  );

  // Iconic Circular Tubular Metal Helmet with Riveted Brass Bands & Many Perforated Holes!
  ctx.save();
  const headBob = Math.sin(time * 4.6 - 0.7) * 1.4;
  ctx.translate(4, -30 + kneel * 8 + headBob * 0.55 + crouch * 2);
  ctx.rotate(0.14 + (b.danceLean ?? 0) * 0.16 + (b.headTilt ?? 0));
  if (!flash) {
    const hg = ctx.createLinearGradient(-15, -18, 17, 18);
    hg.addColorStop(0, '#96a4aa');
    hg.addColorStop(0.5, '#4c575c');
    hg.addColorStop(1, '#22282b');
    ctx.fillStyle = hg;
  } else {
    ctx.fillStyle = '#ffffff';
  }
  ctx.strokeStyle = flash ? '#ffffff' : '#181e21';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-14.5, -17.5, 29, 35, 6);
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    ctx.fillStyle = '#b99148';
    ctx.fillRect(-15.5, -18.5, 31, 4.2);
    ctx.fillRect(-15.5, 14.5, 31, 4.2);
    ctx.fillStyle = '#adbac0';
    ctx.fillRect(-15, -15.5, 30, 2);
    ctx.fillRect(-15, 13, 30, 2);

    const stunSquint = b.move === 'mfStunned' ? 0.55 : 1;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const hx = -9 + col * 6 + (row % 2 === 1 ? 1.5 : 0);
        const hy = -9 + row * 9;
        const isEyePort = row === 1 && (col === 2 || col === 3);
        ctx.fillStyle = isEyePort ? '#6effb0' : '#080e0c';
        ctx.beginPath();
        if (isEyePort) {
          ctx.ellipse(hx, hy, 3.0, 2.9 * stunSquint, 0, 0, Math.PI * 2);
        } else {
          ctx.arc(hx, hy, 2.3, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    }
    if (!isGhost) drawGlow(ctx, 'jade', 6, 0, 24, 0.42);
  }
  ctx.restore();

  // Front layered shoulder pauldron (follows arm elevation!)
  drawLayeredPauldron(ctx, 8, -15 + breath * 0.25, 0.16 + mAngle * 0.22, flash, false);

  // Articulated Front arm & Mother Saber (毒雾子母刀 - Mǔ dāo)
  drawArticulatedSaberArm(ctx, 10, -8 + breath * 0.25, mAngle, mVel, 54, flash, time, false, respectFade);

  // Floating paired sabers gently descending after defeat (respect!)
  if (!isGhost && b.move === 'mfRespect' && !b.defeated) {
    const hoverY = -50 + Math.sin(time * 3.5) * 6;
    drawGlow(ctx, 'jade', 0, hoverY, 56, 0.52);
    ctx.save();
    ctx.translate(-6, hoverY);
    ctx.rotate(-0.45);
    drawPerforatedDaoSaber(ctx, 48, true, false, time, false);
    ctx.restore();
    ctx.save();
    ctx.translate(6, hoverY + 8);
    ctx.rotate(0.55);
    drawPerforatedDaoSaber(ctx, 44, true, false, time, true);
    ctx.restore();
  }

  ctx.restore();
}

export function drawMistFleaBoss(
  ctx: CanvasRenderingContext2D,
  b: BossState,
  time: number,
  drawGlow: DrawGlowFn
): void {
  // Render expanding spatial blade-cut waves behind/around the arena
  drawExpandingCuts(ctx, b, time, drawGlow);

  // Subtle afterimage mist ghosts matching exact mid-slash pose during fast dashes & spins
  for (const g of b.mistGhosts ?? []) {
    ctx.save();
    ctx.globalAlpha = g.alpha * 0.42;
    drawFleaBody(
      ctx,
      {
        ...b,
        x: g.x,
        y: g.y,
        facing: g.facing,
        spinAngle: g.spin,
        motherAngle: g.motherAngle ?? b.motherAngle,
        sonAngle: g.sonAngle ?? b.sonAngle,
        crouch: g.crouch ?? b.crouch,
        danceLean: g.danceLean ?? b.danceLean,
        bodyTilt: g.bodyTilt ?? b.bodyTilt,
      },
      time,
      drawGlow,
      true
    );
    ctx.restore();
  }

  // Continuous glowing blade-tip motion ribbons behind her body
  drawBladeTipTrails(ctx, b);

  drawFleaBody(ctx, b, time, drawGlow, false);

  // Render tapered crescent slash ribbons in world space!
  drawSlashRibbons(ctx, b);

  // Brief stun halo stars/wisps when player interrupts Agarre Peligroso midair!
  if (b.move === 'mfStunned') {
    const cx = b.x + b.w * 0.5;
    const ty = b.y - 12;
    ctx.save();
    ctx.strokeStyle = '#9dffcb';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 3; i++) {
      const a = time * 6 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 20, ty + Math.sin(a) * 6, 3.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}
