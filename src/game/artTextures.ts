import { createNoise2D, type NoiseFunction2D } from 'simplex-noise';
import type { Biome, PropDeco } from './types';
import { bakeGlowSprite, bakePaperGrain, bakeSkyWash, bakeStoneTexture } from './textures/materials';
import { createSeededRandom, type CachedPropCanvas, type MaterialPatterns } from './textures/noise';
import { bakePropCanvas, bakeSteleCanvas } from './textures/propsBakery';

export { createSeededRandom, fbm, type MaterialPatterns } from './textures/noise';

/**
 * Offscreen procedural fine-art asset bakery powered by Rough.js and Simplex Noise.
 * All heavy hand-inked cross-hatching, engraving strokes, and organic noise textures
 * are baked once into offscreen canvases so runtime rendering stays at a silky 60 FPS.
 */
export class ArtTextureLibrary {
  public readonly noise: NoiseFunction2D;
  public readonly grainNoise: NoiseFunction2D;
  private patterns: MaterialPatterns | null = null;
  private skyWashes = new Map<Biome, HTMLCanvasElement>();
  private propCache = new Map<string, CachedPropCanvas>();
  private steleCache = new Map<string, CachedPropCanvas>();
  private paperCanvas: HTMLCanvasElement | null = null;
  private vignetteGlowCache = new Map<string, HTMLCanvasElement>();

  constructor() {
    this.noise = createNoise2D(createSeededRandom(1337));
    this.grainNoise = createNoise2D(createSeededRandom(9001));
  }

  public getPatterns(ctx: CanvasRenderingContext2D): MaterialPatterns {
    if (this.patterns) return this.patterns;

    const obsidianCanvas = bakeStoneTexture(this.noise, 192, 192, '#08090f', '#151824', '#394058', 11, 'obsidian');
    const basaltCanvas = bakeStoneTexture(this.noise, 160, 160, '#171925', '#272b3c', '#6c7490', 23, 'basalt');
    const boneCanvas = bakeStoneTexture(this.noise, 160, 96, '#272226', '#463f3d', '#cfc4b0', 37, 'bone');
    this.paperCanvas = bakePaperGrain(this.grainNoise, 256, 256);

    this.patterns = {
      obsidian: ctx.createPattern(obsidianCanvas, 'repeat'),
      basalt: ctx.createPattern(basaltCanvas, 'repeat'),
      bone: ctx.createPattern(boneCanvas, 'repeat'),
      paperGrain: ctx.createPattern(this.paperCanvas, 'repeat'),
    };
    return this.patterns;
  }

  public getPaperGrainCanvas(): HTMLCanvasElement {
    if (!this.paperCanvas) {
      this.paperCanvas = bakePaperGrain(this.grainNoise, 256, 256);
    }
    return this.paperCanvas;
  }

  public getSkyWash(biome: Biome): HTMLCanvasElement {
    const cached = this.skyWashes.get(biome);
    if (cached) return cached;
    const c = bakeSkyWash(this.noise, biome);
    this.skyWashes.set(biome, c);
    return c;
  }

  public getGlowSprite(key: string, rgb: string): HTMLCanvasElement {
    const cached = this.vignetteGlowCache.get(key);
    if (cached) return cached;
    const c = bakeGlowSprite(rgb);
    this.vignetteGlowCache.set(key, c);
    return c;
  }

  public getBakedProp(kind: PropDeco['kind']): CachedPropCanvas | null {
    const cached = this.propCache.get(kind);
    if (cached) return cached;
    const res = bakePropCanvas(kind);
    if (!res) return null;
    this.propCache.set(kind, res);
    return res;
  }

  public getBakedStele(
    kind: 'stele' | 'echo' | 'monument' | 'reliquary' | 'brassLog' | 'starLoom' | 'mesoStele',
    read: boolean
  ): CachedPropCanvas {
    const key = `${kind}_${read ? 'r' : 'u'}`;
    const cached = this.steleCache.get(key);
    if (cached) return cached;
    const res = bakeSteleCanvas(kind, read);
    this.steleCache.set(key, res);
    return res;
  }
}
