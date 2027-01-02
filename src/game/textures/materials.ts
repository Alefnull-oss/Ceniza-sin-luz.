import rough from 'roughjs';
import type { NoiseFunction2D } from 'simplex-noise';
import type { Biome } from '../types';
import { createSeededRandom, fbm } from './noise';

/** Creates a fine-art cotton paper / charcoal engraving grain overlay tile. */
export function bakePaperGrain(grainNoise: NoiseFunction2D, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const img = ctx.createImageData(w, h);
  const data = img.data;
  const rand = createSeededRandom(5512);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const n = fbm(grainNoise, x * 0.06, y * 0.06, 3);
      const fine = (rand() - 0.5) * 0.48;
      const fiber = Math.sin(y * 0.72 + n * 5) * 0.08;
      const v = Math.max(0, Math.min(255, Math.round(128 + (n * 0.35 + fine + fiber) * 95)));
      const idx = (y * w + x) * 4;
      data[idx] = v;
      data[idx + 1] = Math.max(0, v - 2);
      data[idx + 2] = Math.max(0, v - 6);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  ctx.strokeStyle = 'rgba(235, 224, 204, 0.09)';
  ctx.lineWidth = 0.6;
  for (let i = 0; i < 42; i++) {
    const sx = rand() * w;
    const sy = rand() * h;
    const len = 10 + rand() * 34;
    const ang = (rand() - 0.5) * 0.4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    ctx.stroke();
  }

  return c;
}

/** Bakes carved stone / strata / cross-hatched ink masonry patterns using Simplex Noise + Rough.js. */
export function bakeStoneTexture(
  noise: NoiseFunction2D,
  w: number,
  h: number,
  baseColor: string,
  midColor: string,
  edgeColor: string,
  seed: number,
  kind: 'obsidian' | 'basalt' | 'bone'
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, w, h);

  const step = 4;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const n = fbm(noise, (x + seed * 17) * 0.032, (y + seed * 29) * 0.055, 3);
      if (n > 0.04) {
        ctx.fillStyle = midColor;
        ctx.globalAlpha = Math.min(0.45, n * 0.85);
        ctx.fillRect(x, y, step, step);
      }
    }
  }
  ctx.globalAlpha = 1;

  const rc = rough.canvas(c);
  const rand = createSeededRandom(seed * 97);

  if (kind === 'obsidian') {
    for (let i = 0; i < 6; i++) {
      const y0 = (i / 6) * h + rand() * 14;
      rc.line(0, y0, w, y0 + (rand() - 0.5) * 16, {
        seed: seed + i * 7,
        roughness: 2.2,
        bowing: 1.8,
        stroke: 'rgba(130,145,178,0.16)',
        strokeWidth: 0.9,
      });
    }
    for (let i = 0; i < 5; i++) {
      const sx = rand() * w;
      const sy = rand() * h;
      rc.path(
        `M ${sx} ${sy} L ${sx + (rand() - 0.5) * 32} ${sy + 18 + rand() * 24} L ${sx + (rand() - 0.5) * 44} ${sy + 48 + rand() * 22}`,
        {
          seed: seed + 100 + i,
          roughness: 1.4,
          stroke: 'rgba(200,208,226,0.1)',
          strokeWidth: 0.8,
        }
      );
    }
  } else if (kind === 'basalt') {
    const rows = 4;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const offset = (r % 2) * (w / 4);
      rc.line(0, y, w, y, {
        seed: seed + r * 5,
        roughness: 1.3,
        stroke: 'rgba(8,9,14,0.58)',
        strokeWidth: 1.4,
      });
      for (let b = 0; b < 3; b++) {
        const bx = (offset + b * (w / 2)) % w;
        rc.line(bx, y, bx, y + rh, {
          seed: seed + r * 11 + b,
          roughness: 1.1,
          stroke: 'rgba(8,9,14,0.45)',
          strokeWidth: 1.1,
        });
      }
    }
    for (let i = 0; i < 24; i++) {
      const hx = rand() * w;
      const hy = rand() * h;
      ctx.strokeStyle = edgeColor;
      ctx.globalAlpha = 0.08 + rand() * 0.08;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx + 10 + rand() * 14, hy - 8 - rand() * 8);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else {
    for (let i = 0; i < 16; i++) {
      const y = rand() * h;
      rc.line(0, y, w, y + (rand() - 0.5) * 6, {
        seed: seed + i * 13,
        roughness: 1.2,
        stroke: i % 3 === 0 ? 'rgba(239,231,214,0.18)' : 'rgba(12,10,14,0.34)',
        strokeWidth: 0.9,
      });
    }
  }

  return c;
}

/** Generates a lush painterly ink-wash atmospheric nebula sky per biome using Simplex Noise. */
export function bakeSkyWash(noise: NoiseFunction2D, biome: Biome): HTMLCanvasElement {
  const w = 640;
  const h = 360;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const palette: Record<
    Biome,
    { top: [number, number, number]; mid: [number, number, number]; low: [number, number, number]; cloud: [number, number, number]; accent: [number, number, number] }
  > = {
    town: { top: [8, 9, 17], mid: [20, 21, 34], low: [44, 31, 32], cloud: [78, 82, 108], accent: [168, 96, 56] },
    desert: { top: [5, 5, 10], mid: [14, 15, 25], low: [28, 22, 29], cloud: [62, 68, 92], accent: [120, 42, 48] },
    ruins: { top: [5, 6, 11], mid: [15, 18, 29], low: [29, 25, 34], cloud: [72, 82, 108], accent: [112, 54, 48] },
    ribs: { top: [6, 6, 10], mid: [19, 17, 24], low: [34, 28, 30], cloud: [88, 82, 86], accent: [130, 52, 48] },
    nest: { top: [5, 4, 8], mid: [18, 12, 20], low: [34, 19, 24], cloud: [78, 56, 68], accent: [142, 48, 42] },
    depths: { top: [3, 4, 7], mid: [8, 11, 18], low: [16, 19, 28], cloud: [44, 54, 76], accent: [76, 64, 84] },
    sanctuary: { top: [6, 8, 14], mid: [18, 22, 34], low: [34, 34, 44], cloud: [94, 112, 138], accent: [138, 102, 72] },
    sky: { top: [8, 9, 16], mid: [22, 24, 38], low: [42, 36, 46], cloud: [118, 128, 152], accent: [160, 88, 76] },
    fungal: { top: [7, 8, 14], mid: [18, 20, 30], low: [30, 32, 42], cloud: [142, 148, 166], accent: [212, 210, 204] },
    tower: { top: [7, 10, 18], mid: [18, 23, 38], low: [30, 36, 52], cloud: [152, 168, 198], accent: [198, 216, 244] },
    crimsonCaves: { top: [9, 4, 9], mid: [25, 8, 15], low: [44, 12, 22], cloud: [92, 34, 48], accent: [196, 36, 56] },
    cenote: { top: [6, 16, 24], mid: [12, 34, 46], low: [14, 48, 62], cloud: [64, 148, 164], accent: [122, 226, 220] },
    antCity: { top: [10, 7, 13], mid: [26, 13, 20], low: [44, 18, 26], cloud: [108, 56, 60], accent: [212, 126, 72] },
    moonCommune: { top: [9, 12, 20], mid: [24, 32, 44], low: [52, 54, 66], cloud: [150, 170, 196], accent: [226, 236, 248] },
    moonObservatory: { top: [6, 9, 18], mid: [18, 25, 42], low: [40, 48, 66], cloud: [162, 186, 218], accent: [224, 240, 255] },
    bathhouse: { top: [12, 16, 22], mid: [26, 36, 44], low: [52, 48, 44], cloud: [148, 178, 172], accent: [232, 164, 98] },
    bambooForest: { top: [10, 26, 26], mid: [20, 52, 46], low: [36, 74, 58], cloud: [110, 178, 146], accent: [226, 186, 122] },
    bambooCity: { top: [16, 30, 36], mid: [34, 62, 58], low: [58, 78, 62], cloud: [148, 192, 164], accent: [242, 190, 114] },
    mistSanctuary: { top: [4, 11, 8], mid: [5, 17, 12], low: [8, 22, 17], cloud: [22, 86, 54], accent: [60, 232, 138] },
    // The Mar de Sal: the true sky, clearer and paler than the moon's, breathing over white salt
    saltFlats: { top: [8, 13, 30], mid: [30, 48, 82], low: [104, 126, 164], cloud: [124, 142, 176], accent: [240, 246, 255] },
  };

  const p = palette[biome];
  const img = ctx.createImageData(w, h);
  const data = img.data;
  const seedOffset = biome.length * 13.7;

  for (let y = 0; y < h; y++) {
    const ty = y / h;
    const br = ty < 0.55 ? p.top[0] + (p.mid[0] - p.top[0]) * (ty / 0.55) : p.mid[0] + (p.low[0] - p.mid[0]) * ((ty - 0.55) / 0.45);
    const bg = ty < 0.55 ? p.top[1] + (p.mid[1] - p.top[1]) * (ty / 0.55) : p.mid[1] + (p.low[1] - p.mid[1]) * ((ty - 0.55) / 0.45);
    const bb = ty < 0.55 ? p.top[2] + (p.mid[2] - p.top[2]) * (ty / 0.55) : p.mid[2] + (p.low[2] - p.mid[2]) * ((ty - 0.55) / 0.45);

    for (let x = 0; x < w; x++) {
      const tx = x / w;
      const warp = fbm(noise, tx * 2.4 + seedOffset, ty * 1.8, 3);
      const cloudVal = Math.max(0, fbm(noise, tx * 3.1 + warp * 0.9 + seedOffset, ty * 2.6 - warp * 0.45, 4) + 0.14);
      const horizonBand = Math.exp(-Math.pow((ty - 0.68) * 3.8, 2));
      const mist = cloudVal * (0.28 + horizonBand * 0.46);
      const accentVal = Math.max(0, fbm(noise, tx * 2.2 - seedOffset, ty * 2.1 + 7.2, 3) - 0.05) * horizonBand * 0.6;

      const idx = (y * w + x) * 4;
      data[idx] = Math.min(255, Math.round(br + p.cloud[0] * mist + p.accent[0] * accentVal));
      data[idx + 1] = Math.min(255, Math.round(bg + p.cloud[1] * mist + p.accent[1] * accentVal));
      data[idx + 2] = Math.min(255, Math.round(bb + p.cloud[2] * mist + p.accent[2] * accentVal));
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const rand = createSeededRandom(biome.charCodeAt(0) * 313 + 7);
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 6; i++) {
    const gx = rand() * w;
    const gy = h * (0.22 + rand() * 0.5);
    const gr = 90 + rand() * 140;
    const grad = ctx.createRadialGradient(gx, gy, 4, gx, gy, gr);
    const col = i % 2 === 0 ? p.cloud : p.accent;
    grad.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},0.16)`);
    grad.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
  }

  if (biome === 'town' || biome === 'desert' || biome === 'sanctuary' || biome === 'sky' || biome === 'ruins') {
    ctx.globalCompositeOperation = 'source-over';
    const rc = rough.canvas(c);
    const cx = w * 0.52;
    const cy = h * 0.34;
    const r = biome === 'sky' ? 148 : 118;
    rc.circle(cx, cy, r * 2, {
      seed: 441,
      roughness: 1.5,
      stroke: 'rgba(239,231,214,0.065)',
      strokeWidth: 0.9,
    });
    rc.circle(cx, cy, r * 1.48, {
      seed: 442,
      roughness: 1.2,
      stroke: 'rgba(168,199,216,0.055)',
      strokeWidth: 0.7,
    });
    ctx.strokeStyle = 'rgba(239,231,214,0.05)';
    ctx.lineWidth = 0.7;
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * (r * 0.74), cy + Math.sin(ang) * (r * 0.74));
      ctx.lineTo(cx + Math.cos(ang) * (r * 1.06), cy + Math.sin(ang) * (r * 1.06));
      ctx.stroke();
    }
  }

  return c;
}

export function bakeGlowSprite(rgb: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(48, 48, 1, 48, 48, 48);
    g.addColorStop(0, `rgba(${rgb},0.92)`);
    g.addColorStop(0.28, `rgba(${rgb},0.36)`);
    g.addColorStop(0.65, `rgba(${rgb},0.09)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 96, 96);
  }
  return c;
}
