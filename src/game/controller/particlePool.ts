import type { Particle } from '../types';
import { PARTICLE_POOL_SIZE } from './types';

export class ParticlePool {
  public readonly items: Particle[];
  private cursor = 0;

  constructor(size = PARTICLE_POOL_SIZE) {
    this.items = Array.from({ length: size }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 2,
      color: '#efe7d6',
      gravity: 0,
      kind: 'dust',
    }));
  }

  public spawn(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    life: number,
    color: string,
    gravity = 0,
    kind: Particle['kind'] = 'dust'
  ): void {
    const p = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % this.items.length;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.life = life;
    p.maxLife = life;
    p.color = color;
    p.gravity = gravity;
    p.kind = kind;
  }

  public burst(
    x: number,
    y: number,
    count: number,
    color: string,
    speed = 190,
    gravity = 280,
    kind: Particle['kind'] = 'spark'
  ): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.3 + Math.random() * 0.85);
      this.spawn(
        x,
        y,
        Math.cos(a) * spd,
        Math.sin(a) * spd - 40,
        2.2 + Math.random() * 3.5,
        0.25 + Math.random() * 0.35,
        color,
        gravity,
        kind
      );
    }
  }

  public update(dt: number): void {
    for (let i = 0; i < this.items.length; i++) {
      const pt = this.items[i];
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
  }
}
