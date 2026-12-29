import type { NoiseFunction2D } from 'simplex-noise';

/** Deterministic PRNG (Mulberry32) so all procedural art is consistent across frames and reloads. */
export function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fractal Brownian Motion built on simplex-noise for organic ink washes, dunes, and stone grain. */
export function fbm(
  noise: NoiseFunction2D,
  x: number,
  y: number,
  octaves = 4,
  lacunarity = 2.05,
  gain = 0.5
): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise(x * freq, y * freq);
    norm += amp;
    amp *= gain;
    freq *= lacunarity;
  }
  return sum / norm;
}

export interface MaterialPatterns {
  obsidian: CanvasPattern | null;
  basalt: CanvasPattern | null;
  bone: CanvasPattern | null;
  paperGrain: CanvasPattern | null;
}

export interface CachedPropCanvas {
  canvas: HTMLCanvasElement;
  anchorX: number;
  anchorY: number;
}
