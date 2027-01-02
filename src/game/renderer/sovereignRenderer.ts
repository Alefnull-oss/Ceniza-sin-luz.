import type { BossState } from '../types';
import type { DrawGlowFn } from './types';
import { drawSeedOfLife } from './fungalRenderer';
import { groundContactShadow } from './lunarCraft';
import {
  NAIL_R,
  SOVEREIGN_HIP_Y,
  SOVEREIGN_SLAP_LOW_TOP,
  SOVEREIGN_SLAP_TOP,
  SOVEREIGN_THORAX_Y,
  SOVEREIGN_TENTACLE_HEIGHT,
  SOVEREIGN_WAVE_HEIGHT,
  getSovereignSlapRect,
  getSovereignSphere,
} from '../sovereignGeom';

/**
 * El Oidor de la Cuna, drawn: a stick insect standing tall on two legs, his knees higher than
 * his hips. Silver shingles cover him from the helmet down, one plate over the next with a
 * groove between; a crystal sphere sits on his head; a silver sun crest radiates behind the
 * body; wide pauldrons engraved with stars hold a white cape carrying the Semilla de la Vida;
 * false stars hang from him on threads and white tentacles grow out of the joints.
 * The salt under him is a mirror: he is drawn twice, once the right way up and once beneath.
 */
type Ctx = CanvasRenderingContext2D;
type Glow = DrawGlowFn;

const SILVER_HI = '#eef2f8';
const SILVER = '#c3ccd9';
const SILVER_MID = '#98a3b6';
const SILVER_DK = '#566074';
const GROOVE = '#1c2230';
const UNDER = '#2a3040';
const CLOTH = '#f5f7fb';
const CLOTH_SHADE = '#d0d7e3';
const CLOTH_EDGE = '#a9b3c4';
const STAR = '#ecf2fc';
const THREAD = 'rgba(226, 236, 248, 0.55)';
const TENTACLE = '#f4f1ea';

const noopGlow: Glow = () => {};

/** The salt is a mirror: his reflection is drawn here first, then faded through its own mask */
let mirrorCanvas: HTMLCanvasElement | null = null;

function mix(hex: string, k: number): string {
  if (k <= 0) return hex;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const m = (c: number): number => Math.round(c + (255 - c) * k);
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}

function stroke(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

/** A four-point star: the shape the false stars are drawn as */
function star4(ctx: Ctx, x: number, y: number, r: number, rot: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = rot + (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.34;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/** A five-point star, engraved: the motif of the pauldrons */
function star5(ctx: Ctx, x: number, y: number, r: number, rot: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.42;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/** A silver sun: a disc and a slow wheel of rays, drawn behind the body (the crest) */
function drawSilverSun(ctx: Ctx, cx: number, cy: number, k: number, time: number, droop: number): void {
  ctx.save();
  ctx.translate(cx, cy + droop);
  const rot = time * 0.05;
  ctx.globalAlpha *= 0.52;
  for (let layer = 0; layer < 2; layer++) {
    const count = layer === 0 ? 12 : 12;
    for (let i = 0; i < count; i++) {
      const a = rot + ((i + layer * 0.5) * Math.PI * 2) / count;
      const len = (layer === 0 ? 92 + Math.sin(time * 0.8 + i) * 6 : 56 + Math.sin(time * 0.8 + i * 2) * 4) - droop * 0.3;
      const w = layer === 0 ? 9 : 7;
      const tipX = Math.cos(a) * len;
      const tipY = Math.sin(a) * len;
      const nx = -Math.sin(a) * w;
      const ny = Math.cos(a) * w;
      const g = ctx.createLinearGradient(0, 0, tipX, tipY);
      g.addColorStop(0, mix(layer === 0 ? '#f2f5fa' : '#dfe6f1', k));
      g.addColorStop(0.55, `rgba(195, 204, 217, ${layer === 0 ? 0.5 : 0.36})`);
      g.addColorStop(1, 'rgba(195, 204, 217, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(-nx, -ny);
      ctx.closePath();
      ctx.fill();
      if (layer === 0) {
        // the spine of the long blade
        stroke(ctx, 0, 0, tipX * 0.92, tipY * 0.92, 1, `rgba(255,255,255,${0.35 - k * 0.3})`);
      }
    }
  }
  ctx.globalAlpha /= 0.52;
  const disc = ctx.createRadialGradient(-7, -7, 2, 0, 0, 28);
  disc.addColorStop(0, mix('#ffffff', k));
  disc.addColorStop(0.5, mix(SILVER, k));
  disc.addColorStop(1, mix(SILVER_MID, k));
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = mix(GROOVE, k * 0.5);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Shingles: plates laid one over the next, a groove between each. `lost` plates are missing
 * (the dark under the armour shows, and a crack runs from it); the grooves glow while open.
 */
function drawShingles(ctx: Ctx, w: number, bandH: number, overlap: number, count: number, lost: boolean[], glow: number, k: number, time: number, columnLen: number): void {
  // The plates meet at the thorax: their spacing follows the column's real length
  const step = Math.max(6, (columnLen - bandH) / Math.max(1, count - 1));
  for (let i = count - 1; i >= 0; i--) {
    // from the hip up: i = 0 is the lowest plate
    const y = -i * step;
    const bw = w - i * 1.2;
    if (lost[i]) {
      // the plate is gone: the dark under the armour, and the crack that took it
      ctx.fillStyle = mix(UNDER, k * 0.4);
      ctx.beginPath();
      ctx.roundRect(-bw / 2, y - bandH, bw, bandH + overlap, [0, 0, 7, 7]);
      ctx.fill();
      ctx.strokeStyle = mix(GROOVE, k * 0.3);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-bw * 0.3, y - bandH);
      ctx.lineTo(-bw * 0.1, y - bandH * 0.55);
      ctx.lineTo(bw * 0.2, y - bandH * 0.4);
      ctx.lineTo(bw * 0.32, y - 2);
      ctx.stroke();
      continue;
    }
    const g = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
    g.addColorStop(0, mix(SILVER_MID, k));
    g.addColorStop(0.42, mix(SILVER_HI, k));
    g.addColorStop(1, mix(SILVER, k));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, y - bandH, bw, bandH + overlap, [0, 0, 7, 7]);
    ctx.fill();
    // the groove under this plate: dark, or lit from inside when the armour has come apart
    if (glow > 0) {
      const a = (0.45 + Math.sin(time * 14) * 0.3) * glow;
      ctx.strokeStyle = `rgba(255, 236, 190, ${a})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-bw / 2 + 3, y + 1);
      ctx.lineTo(bw / 2 - 3, y + 1);
      ctx.stroke();
    }
    ctx.strokeStyle = mix(GROOVE, k * 0.5);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-bw / 2 + 2, y);
    ctx.lineTo(bw / 2 - 2, y);
    ctx.stroke();
    // the bevel of the plate's lip
    ctx.strokeStyle = `rgba(255,255,255,${0.35 - k * 0.3})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-bw / 2 + 4, y - bandH + 4);
    ctx.lineTo(bw / 2 - 4, y - bandH + 4);
    ctx.stroke();
  }
}

interface ArmPose {
  a1: number;
  a2: number;
}

/** One arm: a long upper segment, a forearm in a bracer, three claws at the wrist */
function drawArm(ctx: Ctx, sx: number, sy: number, pose: ArmPose, f: number, far: boolean, k: number): void {
  const L1 = 78;
  const L2 = 88;
  const ex = sx + Math.cos(pose.a1) * L1 * f;
  const ey = sy + Math.sin(pose.a1) * L1;
  const a2 = pose.a1 + pose.a2;
  const wx = ex + Math.cos(a2) * L2 * f;
  const wy = ey + Math.sin(a2) * L2;
  const c1 = mix(far ? SILVER_MID : SILVER, k);
  const c2 = mix(far ? SILVER_DK : SILVER_MID, k);
  stroke(ctx, sx, sy, ex, ey, 9, c2);
  stroke(ctx, sx, sy, ex, ey, 5.5, c1);
  // the bracer: two little shingles over the forearm
  const bx = ex + Math.cos(a2) * 16 * f;
  const by = ey + Math.sin(a2) * 16;
  stroke(ctx, ex, ey, bx, by, 8, c2);
  stroke(ctx, ex, ey, bx, by, 5, c1);
  stroke(ctx, ex, ey, wx, wy, 6, c2);
  stroke(ctx, ex, ey, wx, wy, 3.2, c1);
  // elbow and wrist joints
  ctx.fillStyle = mix(SILVER_HI, k);
  ctx.beginPath();
  ctx.arc(ex, ey, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(wx, wy, 4, 0, Math.PI * 2);
  ctx.fill();
  // three claws
  for (const d of [-0.5, 0, 0.5]) {
    stroke(ctx, wx, wy, wx + Math.cos(a2 + d) * 13 * f, wy + Math.sin(a2 + d) * 13, 2, c1);
  }
}

/** One leg: a long femur up and back to a knee above the hip, a tibia down to the foot */
function drawLeg(ctx: Ctx, hipX: number, hipY: number, kneeX: number, kneeY: number, footX: number, footY: number, far: boolean, k: number): void {
  const c1 = mix(far ? SILVER_MID : SILVER, k);
  const c2 = mix(far ? SILVER_DK : SILVER_MID, k);
  stroke(ctx, hipX, hipY, kneeX, kneeY, 8, c2);
  stroke(ctx, hipX, hipY, kneeX, kneeY, 4.6, c1);
  // knee: a joint with a small silver sun
  stroke(ctx, kneeX, kneeY, footX, footY, 6.5, c2);
  stroke(ctx, kneeX, kneeY, footX, footY, 3.6, c1);
  ctx.fillStyle = mix(SILVER_HI, k);
  ctx.beginPath();
  ctx.arc(kneeX, kneeY, 6, 0, Math.PI * 2);
  ctx.fill();
  star5(ctx, kneeX, kneeY, 3.4, 0, mix(SILVER_MID, k));
  // the foot: two toes forward, one back
  const f = footX > kneeX ? 1 : -1;
  stroke(ctx, footX, footY, footX + 12 * f, footY + 1, 3, c1);
  stroke(ctx, footX, footY, footX + 7 * f, footY - 6, 2.4, c1);
  stroke(ctx, footX, footY, footX - 9 * f, footY + 1, 2.4, c2);
}

/** The helmet: plates of silver laid one over the next from the back of the head round to the front */
function drawHelmet(ctx: Ctx, hx: number, hy: number, f: number, k: number, platesLost: number): void {
  const R = 17;
  ctx.fillStyle = mix(SILVER_MID, k);
  ctx.beginPath();
  ctx.ellipse(hx, hy, R, R * 0.86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(hx, hy);
  ctx.scale(f, 1);
  ctx.lineCap = 'butt';
  // angles in the flipped frame: 0 = front, -π/2 = up, π = back
  for (let i = 0; i < 5; i++) {
    const back = i < platesLost;
    const a0 = Math.PI - 0.1 - i * 0.36;
    const a1 = a0 - 1.75;
    if (back) {
      ctx.strokeStyle = mix(UNDER, k * 0.3);
    } else {
      ctx.strokeStyle = mix(i % 2 === 0 ? SILVER : SILVER_HI, k);
    }
    ctx.lineWidth = 7.4;
    ctx.beginPath();
    ctx.arc(0, 0, R - 4 - i * 0.2, a1, a0, false);
    ctx.stroke();
    if (!back) {
      ctx.strokeStyle = `rgba(20, 26, 38, ${0.5 - k * 0.3})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, R - 4 - i * 0.2, a0 - 0.03, a0 + 0.03, false);
      ctx.stroke();
    }
  }
  ctx.restore();
  // the face: a dark wedge at the front, with the glint of an eye
  ctx.fillStyle = mix('#141a26', k * 0.2);
  ctx.beginPath();
  ctx.moveTo(hx + f * 17, hy - 2);
  ctx.lineTo(hx + f * 7, hy - 7);
  ctx.lineTo(hx + f * 7, hy + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8f4ff';
  ctx.beginPath();
  ctx.arc(hx + f * 11, hy - 2, 1.3, 0, Math.PI * 2);
  ctx.fill();
  // mandibles
  stroke(ctx, hx + f * 12, hy + 7, hx + f * 19, hy + 10, 2, mix(SILVER_MID, k));
  stroke(ctx, hx + f * 12, hy + 9, hx + f * 18, hy + 14, 1.6, mix(SILVER_MID, k));
}

/** The crystal sphere: clear, with the false star caught inside it, and its light when it charges */
function drawSphere(ctx: Ctx, x: number, y: number, charge: number, cracks: number, time: number, glow: Glow): void {
  const r = 24;
  glow(ctx, 'silver', x, y, 54 + charge * 40 + Math.sin(time * 3) * 4, 0.55 + charge * 0.35);
  const g = ctx.createRadialGradient(x - 8, y - 9, 2, x, y, r);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.3, `rgba(214,232,252,${0.42 + charge * 0.3})`);
  g.addColorStop(0.8, `rgba(150,184,224,${0.3 + charge * 0.25})`);
  g.addColorStop(1, 'rgba(90,122,164,0.6)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // the rim
  ctx.strokeStyle = 'rgba(238, 246, 255, 0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, y, r - 0.8, 0, Math.PI * 2);
  ctx.stroke();
  // the false star it holds: the Distant Star, caught in the crystal
  const sx = x + Math.sin(time * 0.7) * 6;
  const sy = y + Math.cos(time * 0.9) * 4;
  star4(ctx, sx, sy, 6 + charge * 5, time * 0.3, `rgba(255, 243, 196, ${0.75 + charge * 0.25})`);
  // specular highlight
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.ellipse(x - 9, y - 11, 5, 2.6, -0.6, 0, Math.PI * 2);
  ctx.fill();
  // a reflection of the salt below
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r - 5, 0.35, 1.25);
  ctx.stroke();
  if (charge > 0) {
    for (let i = 0; i < 6; i++) {
      const a = time * 2 + (i * Math.PI) / 3;
      stroke(ctx, x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4), x + Math.cos(a) * (r + 14 + charge * 8), y + Math.sin(a) * (r + 14 + charge * 8), 1.5, `rgba(255,255,255,${0.5 * charge})`);
    }
  }
  // cracks from the blows that broke it
  ctx.strokeStyle = `rgba(20, 28, 44, ${0.55 + Math.min(1, cracks) * 0.3})`;
  ctx.lineWidth = 1.2;
  for (let c = 0; c < cracks; c++) {
    const a0 = c * 2.2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a0) * (r - 1), y + Math.sin(a0) * (r - 1));
    ctx.lineTo(x + Math.cos(a0 + 0.3) * (r * 0.6), y + Math.sin(a0 + 0.3) * (r * 0.6));
    ctx.lineTo(x + Math.cos(a0 - 0.2) * (r * 0.35), y + Math.sin(a0 - 0.2) * (r * 0.35));
    ctx.lineTo(x + Math.cos(a0 + 0.5) * (r * 0.1), y + Math.sin(a0 + 0.5) * (r * 0.1));
    ctx.stroke();
  }
}

/** The poses of the four arms, by what he is doing (order: upper near, upper far, lower near, lower far) */
function armPoses(b: BossState, time: number): ArmPose[] {
  const idle = Math.sin(time * 1.6) * 0.08;
  const poses: ArmPose[] = [
    { a1: -0.42 + idle, a2: 1.4 },
    { a1: -0.26 - idle, a2: 1.25 },
    { a1: 1.2, a2: 0.25 },
    { a1: 1.3, a2: 0.2 },
  ];
  const set = (i: number, a1: number, a2: number): void => {
    poses[i] = { a1, a2 };
  };
  switch (b.move) {
    case 'svAudience':
      // a pilgrim's greeting: one open hand raised, the others at rest
      set(0, -1.3 + idle, -0.3);
      set(1, -0.26, 1.25);
      set(2, 1.2, 0.25);
      set(3, 1.3, 0.2);
      break;
    case 'svScreech': {
      if (b.moveStage === 'windup') {
        const c = b.sovereignScreechCharge ?? 0;
        set(0, -0.42 + c * 3.0, 1.4 - c * 1.9);
        set(1, -0.26 + c * 3.1, 1.25 - c * 1.7);
        set(2, 1.2 + c * 1.6, 0.25 - c * 0.8);
        set(3, 1.3 + c * 1.55, 0.2 - c * 0.75);
      } else {
        const q = Math.max(0, 1 - b.moveTimer * 2.2);
        set(0, -0.75 - q * 0.6, 1.4 - q * 1.2);
        set(1, -0.5 - q * 0.5, 1.25 - q * 1.0);
        set(2, 1.2 - q * 0.75, 0.25 + q * 0.5);
        set(3, 1.3, 0.2);
      }
      break;
    }
    case 'svStagger':
      set(0, 1.3 + Math.sin(time * 24) * 0.12, 0.5);
      set(1, 1.35 - Math.sin(time * 24) * 0.12, 0.45);
      set(2, 1.45, 0.3);
      set(3, 1.5, 0.3);
      break;
    case 'svCharge':
      if (b.moveStage === 'windup') {
        set(0, 2.5, 0.4);
        set(1, 2.7, 0.35);
        set(2, 2.6, 0.3);
        set(3, 2.8, 0.3);
      } else {
        const j = Math.sin(b.legPhase) * 0.1;
        set(0, 2.75 + j, 0.35);
        set(1, 2.95 - j, 0.3);
        set(2, 2.65 - j, 0.3);
        set(3, 2.85 + j, 0.25);
      }
      break;
    case 'svSlapFlurry': {
      const active = (b.sovereignSlapIndex ?? 0) % 4;
      const high = Boolean(b.sovereignSlapHigh);
      for (let i = 0; i < 4; i++) {
        if (i !== active) {
          set(i, i < 2 ? -0.4 : 0.8, -0.6);
        }
      }
      const stage = b.sovereignSlapStage;
      const t = b.sovereignSlapTimer ?? 0;
      if (stage === 'windup') {
        const q = Math.min(1, t / (b.phase === 2 ? 0.24 : 0.28));
        set(active, high ? -0.5 - q * 0.9 : -0.9 - q * 0.5, -0.15);
      } else if (stage === 'active') {
        const q = Math.min(1, t / 0.14);
        const start = high ? -1.4 : -1.4;
        const end = high ? 0.12 : 1.2;
        set(active, start + (end - start) * q, high ? -0.05 : 0.05);
      } else {
        set(active, high ? 0.3 : 1.1, 0.2);
      }
      break;
    }
    case 'svAuraSlam':
      if (b.moveStage === 'windup') {
        const a = b.sovereignAura ?? 0;
        set(0, -0.55 - a * 1.45, -0.3);
        set(1, -0.35 - a * 1.5, -0.3);
        set(2, 0.95 - a * 2.85, -0.25);
        set(3, 1.1 - a * 2.9, -0.25);
      } else {
        const a = b.sovereignAura ?? 0;
        set(0, -1.9 + (1 - a) * 3.3, 0.05);
        set(1, -1.85 + (1 - a) * 3.4, 0.05);
        set(2, -1.9 + (1 - a) * 3.5, 0.05);
        set(3, -1.8 + (1 - a) * 3.55, 0.05);
      }
      break;
    case 'svTentacles':
      set(0, 0.5, 0.6);
      set(1, 0.4, 0.6);
      set(2, 1.0, 0.5);
      set(3, 1.2, 0.4);
      break;
    case 'svMirrorWalk':
      if (b.sovereignMirror?.phase === 'rise') {
        set(0, -0.9, -0.3);
        set(1, -0.7, -0.3);
        set(2, 0.3, 0.3);
        set(3, 0.5, 0.3);
      } else {
        set(0, 1.4, 0.4);
        set(1, 1.5, 0.4);
        set(2, 1.5, 0.3);
        set(3, 1.6, 0.3);
      }
      break;
    case 'svSentence':
      // the sentence: every arm thrown wide, the body at its full height
      set(0, -0.95 + Math.sin(time * 2) * 0.05, -0.05);
      set(1, -0.8, 0.05);
      set(2, 0.35, 0.0);
      set(3, 0.5, 0.0);
      break;
    default:
      break;
  }
  return poses;
}

/** The figure: everything of him, at the pose he is in. Drawn twice for the mirror. */
function drawFigure(ctx: Ctx, b: BossState, time: number, k: number, glow: Glow): void {
  const f = b.facing;
  const cx = b.x + b.w * 0.5;
  const lean = b.sovereignLean ?? 0;
  const kneel = b.sovereignKneel ?? 0;
  const run = Math.min(1, Math.abs(b.vx) / 300);
  const wob = b.move === 'svStagger' ? Math.sin(time * 24) * 4 : 0;
  const sway = Math.sin(time * 1.4) * 2;
  // the slam stoops him, so the long arms reach the salt
  const stoop = b.move === 'svAuraSlam' && b.moveStage !== 'windup' ? 1 - Math.max(0, (b.sovereignAura ?? 0)) * 0.2 : 0;
  const hipX = cx - f * 4 + f * lean * 14 + wob * 0.3;
  const hipY = b.floorY - SOVEREIGN_HIP_Y + kneel * 84 + lean * 10 + stoop * 30 + Math.abs(Math.sin(b.legPhase)) * run * 6;
  const thoraxX = cx + f * lean * 34 + f * stoop * 16 + wob;
  const thoraxY = b.floorY - SOVEREIGN_THORAX_Y + kneel * 88 + lean * 30 + stoop * 34 + sway;
  const sp = getSovereignSphere(b);
  const sphereX = sp.x + f * stoop * 10 + wob;
  const sphereY = sp.y + kneel * 88 + stoop * 34 + sway;
  const hx = sphereX - f * 4;
  const hy = sphereY + 30;
  const plates = b.sovereignPlates ?? 0;
  // the plates come off from the top down
  const lost = [plates >= 3, plates >= 1, plates >= 4, plates >= 2];
  const grooveGlow = Math.min(1, (b.sovereignGroovesOpen ?? 0) * 2.5);
  const poses = armPoses(b, time);

  // ── 1. The silver sun crest, behind everything
  drawSilverSun(ctx, thoraxX - f * 14, thoraxY - 22, k, time, kneel * 60 + lean * 14);

  // ── 2. The cape: cloth from the pauldrons down the back, with the Semilla de la Vida
  {
    const pts = b.sovereignCapePoints ?? [];
    const aFrontX = thoraxX + f * 14;
    const aFrontY = thoraxY - 36;
    const aBackX = thoraxX - f * 34;
    const aBackY = thoraxY - 28;
    const hem = pts.map((p) => ({ x: p.x + (thoraxX - cx), y: p.y + kneel * 54 }));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(aFrontX, aFrontY);
    for (let i = 0; i < hem.length; i++) {
      const p = hem[i];
      if (i === 0) ctx.lineTo(p.x, p.y);
      else {
        const q = hem[i - 1];
        ctx.quadraticCurveTo(q.x, q.y, (q.x + p.x) * 0.5, (q.y + p.y) * 0.5);
      }
    }
    ctx.lineTo(aBackX, aBackY);
    ctx.closePath();
    const g = ctx.createLinearGradient(aFrontX, 0, aBackX, 0);
    g.addColorStop(0, mix(CLOTH_SHADE, k));
    g.addColorStop(0.45, mix(CLOTH, k));
    g.addColorStop(1, mix('#e4e9f1', k));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = mix(CLOTH_EDGE, k);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // folds
    ctx.strokeStyle = `rgba(150, 160, 178, ${0.4 - k * 0.3})`;
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const p = hem[i];
      if (!p) continue;
      ctx.beginPath();
      ctx.moveTo(aFrontX + (aBackX - aFrontX) * (i / 4), aFrontY + 6);
      ctx.quadraticCurveTo((aFrontX + p.x) * 0.5, (aFrontY + p.y) * 0.5, p.x, p.y - 2);
      ctx.stroke();
    }
    // the Semilla de la Vida on the cloth, clipped to it
    ctx.clip();
    ctx.save();
    ctx.translate(cx - f * 66, b.floorY - 160 + kneel * 54);
    ctx.scale(0.75, 1);
    drawSeedOfLife(ctx, 0, 0, 24, `rgba(146, 158, 180, ${0.72 - k * 0.3})`, 1.6, 0, 1);
    ctx.restore();
    ctx.restore();
  }

  // ── 3. The far leg, the far arms
  const stride = (i: number): { x: number; y: number } => {
    const ph = b.legPhase + i * Math.PI;
    return { x: Math.sin(ph) * 36 * f * run, y: -Math.max(0, Math.cos(ph)) * 22 * run };
  };
  {
    const s1 = stride(1);
    const kneeY = hipY - 98 - lean * 26 + kneel * 66;
    drawLeg(ctx, hipX - f * 4, hipY, hipX - f * (52 + s1.x * 0.25), kneeY, cx + f * 58 + s1.x, b.floorY - 3 + s1.y, true, k);
  }
  drawArm(ctx, thoraxX - f * 8, thoraxY - 22, poses[1], f, true, k);
  drawArm(ctx, thoraxX - f * 8, thoraxY + 8, poses[3], f, true, k);

  // ── 4. The far pauldron
  drawPauldron(ctx, thoraxX - f * 26, thoraxY - 28, f, true, k);

  // ── 5. The body: shingles from the hip to the thorax
  {
    const dx = thoraxX - hipX;
    const dy = thoraxY + 20 - hipY;
    const len = Math.hypot(dx, dy);
    const ang = Math.atan2(dx, -dy);
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(ang);
    // the dark under-armour core, so the gaps between plates have a body behind them
    ctx.fillStyle = mix(UNDER, k * 0.3);
    ctx.beginPath();
    ctx.roundRect(-20, -len - 6, 40, len + 10, 8);
    ctx.fill();
    drawShingles(ctx, 42, 22, 7, 5, lost, grooveGlow, k, time, len);
    // the grooves at the sides glow too, when open
    if (grooveGlow > 0) {
      ctx.strokeStyle = `rgba(255, 236, 190, ${0.5 * grooveGlow})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-18, 4);
      ctx.lineTo(-18, -len + 6);
      ctx.moveTo(18, 4);
      ctx.lineTo(18, -len + 6);
      ctx.stroke();
    }
    ctx.restore();
    // the thorax: a broader plate with a sun engraved
    ctx.save();
    ctx.translate(thoraxX, thoraxY);
    ctx.rotate(ang);
    const g = ctx.createLinearGradient(-24, 0, 24, 0);
    g.addColorStop(0, mix(SILVER_MID, k));
    g.addColorStop(0.45, mix(SILVER_HI, k));
    g.addColorStop(1, mix(SILVER, k));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = mix(GROOVE, k * 0.5);
    ctx.lineWidth = 1.2;
    for (const yy of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(-23, yy);
      ctx.lineTo(23, yy);
      ctx.stroke();
    }
    if (grooveGlow > 0) {
      ctx.strokeStyle = `rgba(255, 236, 190, ${0.55 * grooveGlow})`;
      ctx.lineWidth = 2.2;
      for (const yy of [-14, 0, 14]) {
        ctx.beginPath();
        ctx.moveTo(-21, yy);
        ctx.lineTo(21, yy);
        ctx.stroke();
      }
    }
    star5(ctx, f * 8, -18, 5, 0, mix(SILVER_MID, k));
    ctx.restore();
  }

  // ── 6. The near leg
  {
    const s0 = stride(0);
    const kneeY = hipY - 98 - lean * 26 + kneel * 66;
    drawLeg(ctx, hipX, hipY, hipX - f * (40 + s0.x * 0.25), kneeY, cx + f * 28 + s0.x, b.floorY - 3 + s0.y, false, k);
  }

  // ── 7. The antennae, the helmet, the sphere
  for (const d of [0, 1]) {
    const a = -2.4 + d * 0.34 + Math.sin(time * 1.8 + d) * 0.08;
    const tipX = hx - f * 10 + Math.cos(a) * 74 * f;
    const tipY = hy - 8 + Math.sin(a) * 74;
    ctx.strokeStyle = mix(SILVER_MID, k);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(hx - f * 6, hy - 10);
    ctx.quadraticCurveTo(hx - f * 10 + Math.cos(a - 0.3) * 40 * f, hy - 8 + Math.sin(a - 0.3) * 46, tipX, tipY);
    ctx.stroke();
  }
  drawHelmet(ctx, hx, hy, f, k, Math.min(2, plates));
  drawSphere(ctx, sphereX, sphereY, b.sovereignScreechCharge ?? 0, (b.sovereignStaggerCount ?? 0) + ((b.sovereignSphereHits ?? 0) > 0 ? 1 : 0), time, glow);

  // ── 8. The near pauldron and the near arms
  drawPauldron(ctx, thoraxX + f * 24, thoraxY - 30, f, false, k);
  drawArm(ctx, thoraxX + f * 10, thoraxY - 20, poses[0], f, false, k);
  drawArm(ctx, thoraxX + f * 10, thoraxY + 10, poses[2], f, false, k);

  // ── 9. White tentacles out of the joints
  const roots = [
    { x: thoraxX + f * 2, y: thoraxY - 34 },
    { x: thoraxX - f * 14, y: thoraxY - 26 },
    { x: hipX + f * 6, y: hipY - 6 },
    { x: hipX - f * 34, y: hipY - 84 + kneel * 50 },
    { x: hipX - f * 44, y: hipY - 84 - lean * 24 + kneel * 50 },
    { x: hx - f * 10, y: hy - 8 },
  ];
  roots.forEach((r, i) => {
    const wave = Math.sin(time * 1.7 + i * 1.9) * 9;
    const ex = r.x - f * (26 + (i % 3) * 12) + wave;
    const ey = r.y - 44 - (i % 3) * 12;
    const c1x = r.x - f * 6 + wave * 0.3;
    const c1y = r.y - 30;
    for (const [w, col] of [
      [4.2, 'rgba(244, 241, 234, 0.35)'],
      [2.6, mix(TENTACLE, k)],
    ] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.quadraticCurveTo(c1x, c1y, ex, ey);
      ctx.stroke();
    }
    // a curling tip
    ctx.strokeStyle = mix(TENTACLE, k);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.quadraticCurveTo(ex + f * 10, ey - 12, ex + f * 4 + Math.sin(time * 2.3 + i) * 6, ey - 22);
    ctx.stroke();
  });

  // ── 10. False stars hanging from him on threads
  const anchors = [
    { x: thoraxX - f * 14 + Math.cos(time * 0.05 + 1.2) * 96, y: thoraxY - 22 + Math.sin(time * 0.05 + 1.2) * 96 },
    { x: thoraxX - f * 14 + Math.cos(time * 0.05 + 2.6) * 104, y: thoraxY - 22 + Math.sin(time * 0.05 + 2.6) * 104 },
    { x: thoraxX + f * 34, y: thoraxY - 30 },
    { x: thoraxX - f * 36, y: thoraxY - 28 },
    { x: thoraxX + f * 34, y: thoraxY - 30 },
    { x: hipX - f * 34, y: hipY - 84 - lean * 24 + kneel * 50 },
    { x: hipX + f * 24, y: b.floorY - 3 },
    { x: hx - f * 48, y: hy - 52 },
    { x: hx + f * 20, y: hy - 60 },
    { x: hipX + f * 8, y: hipY - 2 },
  ];
  anchors.forEach((a, i) => {
    const len = 22 + (i % 3) * 9;
    const swayX = Math.sin(time * 2.1 + i * 1.3) * 5 - b.vx * 0.04;
    const swayY = Math.cos(time * 1.7 + i) * 2;
    const sx = a.x + swayX;
    const sy = a.y + len + swayY;
    ctx.strokeStyle = THREAD;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(sx, sy);
    ctx.stroke();
    star4(ctx, sx, sy + 4, 6 + (i % 2) * 2, time * 0.2 + i, mix(STAR, k));
  });
}

/** Wide silver shoulder plate with a star engraved, and a small sun on its edge */
function drawPauldron(ctx: Ctx, x: number, y: number, f: number, far: boolean, k: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(f, 1);
  const g = ctx.createLinearGradient(-26, -12, 26, 12);
  g.addColorStop(0, mix(far ? SILVER_MID : SILVER, k));
  g.addColorStop(0.5, mix(SILVER_HI, k));
  g.addColorStop(1, mix(SILVER_MID, k));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-24, 6);
  ctx.quadraticCurveTo(-14, -14, 8, -12);
  ctx.quadraticCurveTo(26, -10, 28, 4);
  ctx.quadraticCurveTo(12, 12, -24, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = mix(GROOVE, k * 0.5);
  ctx.lineWidth = 1.3;
  ctx.stroke();
  star5(ctx, 4, -2, 6.5, 0, mix(SILVER_MID, k));
  // the groove of its lower shingle
  ctx.strokeStyle = mix(GROOVE, k * 0.5);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-18, 3);
  ctx.quadraticCurveTo(4, 9, 24, 2);
  ctx.stroke();
  ctx.fillStyle = mix(SILVER_HI, k);
  ctx.beginPath();
  ctx.arc(-14, -2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Seed-marks on the salt where the rain will come down */
function drawSeedMark(ctx: Ctx, x: number, floorY: number, pulse: number, size: number): void {
  const a = 0.3 + pulse * 0.6;
  ctx.save();
  ctx.translate(x, floorY - 2);
  ctx.scale(1, 0.34);
  // the dark of the joint, then the light inside it: readable on white salt
  ctx.strokeStyle = `rgba(34, 42, 62, ${0.45 + pulse * 0.3})`;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, size, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = `rgba(255, 255, 255, ${a})`;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = `rgba(255, 255, 255, ${a * 0.8})`;
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * size * 0.5, Math.sin(ang) * size * 0.5, size * 0.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = `rgba(255, 255, 255, ${pulse * 0.5})`;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // the thread of light it comes down on
  if (pulse > 0.25) {
    // the thread of light the nail comes down on, edged in shadow
    const g = ctx.createLinearGradient(0, floorY - 170, 0, floorY);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.7, `rgba(255,255,255,${(pulse - 0.25) * 0.5})`);
    g.addColorStop(1, `rgba(255,255,255,${(pulse - 0.25) * 0.9})`);
    ctx.fillStyle = g;
    ctx.fillRect(x - 1.6, floorY - 170, 3.2, 170);
    ctx.fillStyle = `rgba(40, 50, 70, ${(pulse - 0.25) * 0.35})`;
    ctx.fillRect(x - 3, floorY - 170, 1.2, 170);
    ctx.fillRect(x + 1.8, floorY - 170, 1.2, 170);
  }
}

/** The court's hazards: threads and nails, the marks, the waves, the tentacles, the mirror */
function drawHazards(ctx: Ctx, b: BossState, time: number, glow: Glow): void {
  const cx = b.x + b.w * 0.5;
  const f = b.facing;
  const sp = getSovereignSphere(b);

  // Marks on the salt
  for (const m of b.sovereignMarks ?? []) drawSeedMark(ctx, m.x, b.floorY, 1 - Math.max(0, m.timer) / Math.max(0.01, m.max), 17);

  // Threads of light and the nails on them
  const crestX = sp.x - f * 6;
  const crestY = sp.y + 14;
  for (const n of b.sovereignNails ?? []) {
    if (n.state === 'thread') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(crestX, crestY);
      ctx.quadraticCurveTo((crestX + n.x) * 0.5, (crestY + n.y) * 0.5 + 14, n.x, n.y);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(226, 236, 248, 0.2)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  for (const n of b.sovereignNails ?? []) {
    if (n.state === 'stuck') {
      const a = Math.max(0, n.life / 2.6);
      ctx.save();
      ctx.globalAlpha = a * 0.8;
      ctx.translate(n.x, n.y - 5);
      ctx.rotate(Math.PI / 2);
      drawNail(ctx, 0, 0, 0.55, time, glow, false);
      ctx.restore();
      continue;
    }
    if (n.state === 'rain' && n.delay > 0) continue;
    ctx.save();
    ctx.translate(n.x, n.y);
    // the trail: light, then the nail
    if (n.state === 'rain') {
      const sp2 = Math.hypot(n.vx, n.vy);
      const tx = (n.vx / Math.max(1, sp2)) * 30;
      const ty = (n.vy / Math.max(1, sp2)) * 30;
      const g = ctx.createLinearGradient(-tx, -ty, 0, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(240,246,255,0.6)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-tx, -ty);
      ctx.lineTo(0, 0);
      ctx.stroke();
    }
    drawNail(ctx, 0, 0, n.state === 'rain' ? 1 : 0.9, time, glow, true);
    ctx.restore();
  }

  // The shockwaves running out of the slam
  for (const w of b.sovereignWaves ?? []) {
    const H = SOVEREIGN_WAVE_HEIGHT;
    const x = w.x;
    // the shadow the crest throws on the salt, then the crest itself: white at the tip
    ctx.fillStyle = 'rgba(40, 50, 70, 0.28)';
    ctx.beginPath();
    ctx.moveTo(x - w.dir * 64, b.floorY + 1);
    ctx.lineTo(x - w.dir * 30, b.floorY - H * 0.8);
    ctx.lineTo(x + w.dir * 4, b.floorY - H * 1.1);
    ctx.lineTo(x + w.dir * 22, b.floorY - H * 0.5);
    ctx.lineTo(x + w.dir * 64, b.floorY + 1);
    ctx.closePath();
    ctx.fill();
    const g = ctx.createLinearGradient(0, b.floorY - H * 1.25, 0, b.floorY);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(240, 246, 255, 0.9)');
    g.addColorStop(1, 'rgba(170, 190, 220, 0.5)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - w.dir * 46, b.floorY);
    ctx.lineTo(x - w.dir * 10, b.floorY - H * 0.75);
    ctx.lineTo(x + w.dir * 4, b.floorY - H * 1.2);
    ctx.lineTo(x + w.dir * 16, b.floorY - H * 0.5);
    ctx.lineTo(x + w.dir * 44, b.floorY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // the crack it runs along, bright behind it
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x - w.dir * 150, b.floorY + 1);
    ctx.lineTo(x, b.floorY + 1);
    ctx.stroke();
    // salt thrown up
    for (let i = 0; i < 7; i++) {
      const d = (i - 3) * 9;
      ctx.fillStyle = `rgba(255,255,255,${0.75 - Math.abs(d) * 0.06})`;
      ctx.beginPath();
      ctx.arc(x + d * w.dir, b.floorY - H * (0.35 + (i % 3) * 0.3), 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // White tentacles out of the salt
  for (const t of b.sovereignTentacles ?? []) {
    if (t.timer > 0) {
      drawSeedMark(ctx, t.x, b.floorY, 0.4 + 0.6 * (1 - t.timer / 1.1), 30);
      continue;
    }
    const grow = Math.min(1, Math.max(0, t.erupted) / 0.14);
    const shrink = t.erupted < 0.6 ? 1 : Math.max(0, 1 - (t.erupted - 0.6) / 0.3);
    const h = SOVEREIGN_TENTACLE_HEIGHT * grow * shrink;
    if (h <= 2) continue;
    const bend = Math.sin(time * 20) * 8;
    glow(ctx, 'silver', t.x, b.floorY - h * 0.5, h * 0.7, 0.3);
    ctx.strokeStyle = 'rgba(244, 241, 234, 0.4)';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(t.x, b.floorY + 2);
    ctx.quadraticCurveTo(t.x - bend, b.floorY - h * 0.55, t.x + bend, b.floorY - h);
    ctx.stroke();
    for (const [w, a] of [
      [10, 1],
      [5, 1],
    ] as const) {
      ctx.strokeStyle = `rgba(244, 241, 234, ${a})`;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    // two side tendrils
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(t.x, b.floorY - h * 0.45);
    ctx.quadraticCurveTo(t.x - 16, b.floorY - h * 0.6, t.x - 20 - bend, b.floorY - h * 0.8);
    ctx.moveTo(t.x, b.floorY - h * 0.6);
    ctx.quadraticCurveTo(t.x + 16, b.floorY - h * 0.72, t.x + 18 + bend, b.floorY - h * 0.9);
    ctx.stroke();
    // the tip: a seed of light
    star4(ctx, t.x + bend, b.floorY - h, 6, time * 0.4, 'rgba(255, 255, 255, 0.9)');
  }

  // The mirror walk: ripples where he sinks, a shimmer where he will come up
  const m = b.sovereignMirror;
  if (m) {
    if (m.phase === 'sink' || m.phase === 'rise') {
      const q = m.timer / m.max;
      for (let i = 0; i < 3; i++) {
        const r = 30 + ((q + i * 0.33) % 1) * 70;
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.5 * (1 - ((q + i * 0.33) % 1))})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(m.phase === 'sink' ? cx : m.x, b.floorY - 2, r, r * 0.26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    if (m.phase === 'wait') {
      const q = m.timer / m.max;
      ctx.save();
      ctx.translate(m.x, b.floorY - 3);
      ctx.scale(1, 0.3);
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 70);
      g.addColorStop(0, `rgba(255,255,255,${0.5 + q * 0.4})`);
      g.addColorStop(1, 'rgba(226, 236, 248, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 70, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(255,255,255,${0.5 + q * 0.5})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 44 + Math.sin(time * 10) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      // a column of light rises where he will come up
      const col = ctx.createLinearGradient(0, b.floorY - 200, 0, b.floorY);
      col.addColorStop(0, 'rgba(255,255,255,0)');
      col.addColorStop(1, `rgba(255,255,255,${0.12 + q * 0.4})`);
      ctx.fillStyle = col;
      ctx.fillRect(m.x - 34, b.floorY - 200, 68, 200);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + time * 2;
        star4(ctx, m.x + Math.cos(a) * 40, b.floorY - 14 - q * 120 - (i % 2) * 14, 3.5, a, 'rgba(255,255,255,0.7)');
      }
    }
  }

  // The arc of the swipe being readied, and its smear when it lands
  if (b.move === 'svSlapFlurry') {
    const r = getSovereignSlapRect(b);
    const t = b.sovereignSlapTimer ?? 0;
    if (b.sovereignSlapStage === 'windup') {
      const q = Math.min(1, t / (b.phase === 2 ? 0.24 : 0.28));
      const g = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0);
      g.addColorStop(0, `rgba(255, 236, 190, ${0.16 * q + 0.04})`);
      g.addColorStop(1, 'rgba(255, 236, 190, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = `rgba(255, 236, 190, ${0.5 * q})`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 5]);
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.setLineDash([]);
    } else if (b.sovereignSlapStage === 'active') {
      const fcx = b.x + b.w * 0.5;
      const midY = r.y + r.h * 0.5;
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.6 - i * 0.18})`;
        ctx.lineWidth = 4 - i;
        ctx.beginPath();
        ctx.arc(fcx, midY, r.w - 8 - i * 16, b.facing > 0 ? -0.7 : Math.PI - 0.7, b.facing > 0 ? 0.7 : Math.PI + 0.7);
        ctx.stroke();
      }
    }
  }

  // The aura of the unbreakable stance, and the shimmer of the sentence
  const aura = b.sovereignAura ?? 0;
  if (aura > 0.01) {
    const sp2 = getSovereignSphere(b);
    const cy = b.floorY - 150;
    for (let i = 0; i < 3; i++) {
      const r = 74 + i * 26 + Math.sin(time * 9 + i) * 5;
      ctx.strokeStyle = `rgba(226, 240, 255, ${aura * (0.5 - i * 0.12)})`;
      ctx.lineWidth = 2.5 - i * 0.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 1.9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    glow(ctx, 'silver', cx, cy, 150, aura * 0.5);
    glow(ctx, 'silver', sp2.x, sp2.y, 80, aura * 0.6);
  }
}

function drawNail(ctx: Ctx, x: number, y: number, s: number, time: number, glow: Glow, lit: boolean): void {
  const L = 26 * s;
  const W = 6.5 * s;
  if (lit) glow(ctx, 'silver', x, y, 22, 0.6);
  ctx.rotate(-Math.PI / 2);
  // luminous nail: a slender diamond, brightest at the point
  const g = ctx.createLinearGradient(-L / 2, 0, L / 2, 0);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.6, 'rgba(240, 246, 255, 1)');
  g.addColorStop(1, `rgba(198, 216, 240, ${lit ? 1 : 0.6})`);
  // the shadow edge of the nail, so it reads against the pale sky
  ctx.strokeStyle = `rgba(60, 74, 104, ${lit ? 0.6 : 0.3})`;
  ctx.lineWidth = 1;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-L / 2, 0);
  ctx.lineTo(0, -W / 2);
  ctx.lineTo(L / 2, 0);
  ctx.lineTo(0, W / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // the head
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-L / 2 - 2.5, -W * 0.8, 4, W * 1.6);
  if (lit) star4(ctx, -L / 2, 0, 4, time * 0.5, 'rgba(255,255,255,0.85)');
}

export function drawSovereignBoss(ctx: Ctx, b: BossState, time: number, drawGlow: Glow = noopGlow): void {
  ensureSovereign(b);
  const cx = b.x + b.w * 0.5;
  const k = b.hitFlashTimer > 0 ? 0.72 : 0;
  const m = b.sovereignMirror;
  const sunk = m?.phase === 'wait';
  const sinkOffset = m?.phase === 'sink' ? (m.timer / m.max) * 270 : m?.phase === 'rise' ? (1 - m.timer / m.max) * 270 : 0;

  ctx.save();
  // His shadow on the salt
  if (!sunk) {
    ctx.save();
    ctx.translate(cx, b.floorY + 2);
    groundContactShadow(ctx, 46, 5, 0.34);
    ctx.restore();
  }

  // The mirror image, faded through its own mask so the salt keeps its crust
  if (!sunk && sinkOffset === 0 && typeof document !== 'undefined') {
    const W = 400;
    const H = 170;
    if (!mirrorCanvas) {
      mirrorCanvas = document.createElement('canvas');
      mirrorCanvas.width = W;
      mirrorCanvas.height = H;
    }
    const g2 = mirrorCanvas.getContext('2d');
    if (g2) {
      g2.clearRect(0, 0, W, H);
      g2.save();
      g2.translate(W / 2 - cx, b.floorY);
      g2.scale(1, -1);
      drawFigure(g2, b, time, 0, noopGlow);
      g2.restore();
      g2.globalCompositeOperation = 'destination-in';
      const mask = g2.createLinearGradient(0, 0, 0, H);
      mask.addColorStop(0, 'rgba(0,0,0,0.26)');
      mask.addColorStop(1, 'rgba(0,0,0,0)');
      g2.fillStyle = mask;
      g2.fillRect(0, 0, W, H);
      g2.globalCompositeOperation = 'source-over';
      ctx.drawImage(mirrorCanvas, cx - W / 2, b.floorY);
    }
  }

  drawHazards(ctx, b, time, drawGlow);

  // The figure: clipped by the salt while he walks through the mirror
  if (!sunk) {
    ctx.save();
    if (sinkOffset > 0) {
      ctx.beginPath();
      ctx.rect(cx - 400, b.floorY - 1200, 800, 1200);
      ctx.clip();
      ctx.translate(0, sinkOffset);
    }
    drawFigure(ctx, b, time, k, drawGlow);
    ctx.restore();
  }
  ctx.restore();

  // The sentence given, or read: a brief hint over the arena, in the world's voice
  if (b.sovereignBanner && b.sovereignBanner.timer > 0 && b.active && !b.defeated) {
    const cue = b.sovereignBanner.text;
    const sp = getSovereignSphere(b);
    ctx.save();
    ctx.font = '600 13.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10, 18, 34, 0.78)';
    const w = ctx.measureText(cue).width + 26;
    ctx.beginPath();
    ctx.roundRect(sp.x - w * 0.5, sp.y - 64, w, 28, 6);
    ctx.fill();
    ctx.strokeStyle = '#dfe9f6';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#eef4fc';
    ctx.fillText(cue, sp.x, sp.y - 45);
    ctx.restore();
  }
}

function ensureSovereign(b: BossState): void {
  b.sovereignNails ??= [];
  b.sovereignMarks ??= [];
  b.sovereignWaves ??= [];
  b.sovereignTentacles ??= [];
  b.sovereignCapePoints ??= [];
}

export const SOVEREIGN_RENDER_COLORS = { SILVER, CLOTH, TENTACLE, STAR } as const;
