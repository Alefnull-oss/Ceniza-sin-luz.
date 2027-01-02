import type { Platform } from '../types';
import { drawCircularRingMotif, drawGrecaBand } from './act2Renderer';
import { drawLunarEastBackdrop } from './lunarBackdrops';
import { paintMoonAshlarFrieze } from './lunarCraft';
import { drawSaltMirrorBackdrop } from './saltRenderer';
import type { RenderState } from './types';

/**
 * Act 2 — floors and walls.
 *
 * Floors: every platform kind of the crimson caves, the Mesoamerican ant city and Melchor's lunar
 * commune gets real masonry (staggered ashlar, mortar, bevels, cracks, carved reliefs, crystal seams)
 * painted once into a cached tile; only the living details (top lip, pulsing veins, crystals) are
 * redrawn each frame.
 *
 * Backdrops: three parallax planes anchored to the room's real floor and ceiling lines, so statues,
 * niches, stalagmites and terraces sit *on* the floor the player walks instead of on screen fractions.
 */

type Ctx = CanvasRenderingContext2D;

const ACT2_FLOOR_KINDS: ReadonlySet<string> = new Set([
  'crimsonstone',
  'mesostone',
  'antbridge',
  'crimsonbrick',
  'moonashlar',
  'cedarwood',
  'bathstone',
  'sanctuaryStone',
  'saltcrust',
]);

/** Deterministic 0..1 hash for per-block variation (stable across frames). */
function hash2(i: number, j: number, seed = 0): number {
  let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(seed | 0, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function tint(hex: string, delta: number, alpha = 1): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + delta)));
  return `rgba(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)},${alpha})`;
}

const TILE_CACHE = new Map<string, HTMLCanvasElement>();

function cachedTile(key: string, w: number, h: number, paint: (g: Ctx) => void): HTMLCanvasElement | null {
  let tile = TILE_CACHE.get(key);
  if (tile) return tile;
  if (!(w > 0 && h > 0 && w <= 4400 && h <= 1500)) return null;
  const scale = w * h <= 260000 ? 2 : 1;
  tile = document.createElement('canvas');
  tile.width = Math.ceil(w * scale);
  tile.height = Math.ceil(h * scale);
  const g = tile.getContext('2d');
  if (!g) return null;
  g.scale(scale, scale);
  paint(g);
  if (TILE_CACHE.size > 240) TILE_CACHE.clear();
  TILE_CACHE.set(key, tile);
  return tile;
}

// ───────────────────────────── masonry painter ─────────────────────────────

interface AshlarOpts {
  base: string;
  mortar: string;
  blockW: number;
  courseH: number;
  seed: number;
  /** Extra top-lightening for faces facing the braziers */
  lit?: number;
}

/** Staggered ashlar with mortar joints, bevels, per-block tone variation, cracks and stains. */
function paintAshlar(g: Ctx, w: number, h: number, o: AshlarOpts): void {
  const { base, mortar, blockW, courseH, seed } = o;
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);

  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, `rgba(255,255,255,${o.lit ?? 0.05})`);
  grad.addColorStop(0.4, 'rgba(255,255,255,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.26)');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  const rows = Math.ceil(h / courseH);
  for (let r = 0; r < rows; r++) {
    const y = r * courseH;
    const rowH = Math.min(courseH, h - y);
    if (rowH <= 0) break;
    const stagger = (r % 2) * blockW * 0.5 + hash2(r, 0, seed) * blockW * 0.4;
    let x = -stagger;
    let k = 0;
    while (x < w) {
      const bw = blockW * (0.62 + hash2(r, k, seed) * 0.76);
      const x0 = Math.max(0, x);
      const x1 = Math.min(w, x + bw);
      const delta = (hash2(r, k, seed + 7) - 0.5) * 18;
      g.fillStyle = tint(base, delta);
      g.fillRect(x0, y, x1 - x0, rowH);
      // bevels
      g.fillStyle = 'rgba(255,255,255,0.075)';
      g.fillRect(x0, y, x1 - x0, 1);
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.fillRect(x0, y + rowH - 1, x1 - x0, 1);
      if (x > 0) {
        g.fillStyle = mortar;
        g.fillRect(x, y, 1.5, rowH);
        g.fillStyle = 'rgba(255,255,255,0.045)';
        g.fillRect(x + 1.5, y, 1, rowH);
      }
      // wear: a crack or a mineral stain on some blocks
      const s = hash2(r, k, seed + 31);
      const bwDrawn = x1 - x0;
      if (bwDrawn > 34 && rowH > 16) {
        if (s > 0.88) {
          g.strokeStyle = 'rgba(0,0,0,0.42)';
          g.lineWidth = 1;
          g.beginPath();
          const cx = x0 + bwDrawn * (0.3 + hash2(r, k, seed + 3) * 0.4);
          g.moveTo(cx, y + 2);
          g.lineTo(cx + 4 - hash2(r, k, seed + 5) * 8, y + rowH * 0.5);
          g.lineTo(cx + 2 - hash2(r, k, seed + 9) * 6, y + rowH - 3);
          g.stroke();
        } else if (s < 0.11) {
          g.fillStyle = 'rgba(0,0,0,0.16)';
          g.beginPath();
          g.ellipse(x0 + bwDrawn * 0.5, y + rowH * 0.55, bwDrawn * 0.32, rowH * 0.3, 0, 0, Math.PI * 2);
          g.fill();
        }
      }
      x += bw;
      k++;
    }
    if (r < rows - 1) {
      g.fillStyle = mortar;
      g.fillRect(0, y + courseH - 1, w, 1.5);
    }
  }
}

function paintGlyph(g: Ctx, x: number, y: number, color: string, seed: number): void {
  // Mesoamerican bar-and-dot numeral carved into a block
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = 1.6;
  const dots = 1 + Math.floor(hash2(seed, 1, 77) * 4);
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + 14, y);
  g.stroke();
  for (let i = 0; i < dots; i++) {
    g.beginPath();
    g.arc(x + 4 + i * 4, y - 4, 1.4, 0, Math.PI * 2);
    g.fill();
  }
}

function paintCrescent(g: Ctx, cx: number, cy: number, r: number, color: string): void {
  g.save();
  g.fillStyle = color;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.arc(cx + r * 0.45, cy - r * 0.1, r * 0.82, 0, Math.PI * 2, true);
  g.fill('evenodd');
  g.restore();
}

function paintAntSeal(g: Ctx, cx: number, cy: number, r: number, color: string): void {
  g.save();
  g.strokeStyle = color;
  g.lineWidth = 1.3;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.stroke();
  // three body segments + three leg pairs + antennae
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(cx - r * 0.45, cy + r * 0.1, r * 0.22, r * 0.3, 0.3, 0, Math.PI * 2);
  g.ellipse(cx, cy, r * 0.17, r * 0.2, 0, 0, Math.PI * 2);
  g.ellipse(cx + r * 0.3, cy - r * 0.12, r * 0.22, r * 0.18, -0.2, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  for (const sgn of [-1, 1]) {
    g.moveTo(cx - r * 0.1, cy + sgn * r * 0.1);
    g.lineTo(cx - r * 0.05, cy + sgn * r * 0.55);
    g.moveTo(cx + r * 0.05, cy + sgn * r * 0.05);
    g.lineTo(cx + r * 0.18, cy + sgn * r * 0.5);
    g.moveTo(cx + r * 0.4, cy - r * 0.22);
    g.lineTo(cx + r * 0.62, cy - r * 0.6);
  }
  g.stroke();
  g.restore();
}

// ───────────────────────────── platform tiles ─────────────────────────────

function paintPlatform(
  g: Ctx,
  w: number,
  h: number,
  kind: string,
  isCenote: boolean,
  seed: number,
  variant = ''
): void {
  if (kind === 'crimsonstone') {
    paintAshlar(g, w, h, { base: '#1a0b11', mortar: '#070304', blockW: 74, courseH: 30, seed, lit: 0.04 });
    // veta glass seams meander between the blocks
    g.lineWidth = 1.6;
    for (let i = 0, x = 40 + hash2(seed, 3) * 60; x < w - 30; i++, x += 150 + hash2(seed, i, 9) * 120) {
      if (h < 36) break;
      const pts: Array<[number, number]> = [];
      let px = x;
      let py = 4;
      while (py < h - 4) {
        pts.push([px, py]);
        py += 18 + hash2(seed, i, Math.round(py)) * 16;
        px += (hash2(seed, i, Math.round(py) + 50) - 0.5) * 26;
      }
      g.strokeStyle = 'rgba(140,27,44,0.55)';
      g.lineWidth = 3.2;
      g.beginPath();
      pts.forEach(([qx, qy], j) => (j === 0 ? g.moveTo(qx, qy) : g.lineTo(qx, qy)));
      g.stroke();
      g.strokeStyle = 'rgba(226,68,82,0.42)';
      g.lineWidth = 1.1;
      g.stroke();
    }
    // mineral bloom: dark coppery stains near the top
    for (let i = 0, x = 20 + hash2(seed, 11) * 90; x < w - 20; i++, x += 210 + hash2(seed, i, 13) * 160) {
      g.fillStyle = 'rgba(120,52,40,0.12)';
      g.beginPath();
      g.ellipse(x, 14, 26 + hash2(seed, i, 15) * 18, 7, 0, 0, Math.PI * 2);
      g.fill();
    }
  } else if (kind === 'mesostone') {
    const base = isCenote ? '#1d2a30' : '#262328';
    paintAshlar(g, w, h, { base, mortar: isCenote ? '#0b1215' : '#0d0c0f', blockW: 66, courseH: 26, seed, lit: 0.07 });
    if (h >= 44 && w >= 60) {
      // talud-tablero reliefs along the upper course
      const panelY = 20;
      const panelH = Math.min(26, h - 28);
      const panelW = 86;
      for (let i = 0, x = 12 + hash2(seed, 17) * 20; x < w - panelW - 10; i++, x += panelW + 16) {
        g.fillStyle = isCenote ? 'rgba(8,18,22,0.85)' : 'rgba(14,12,16,0.85)';
        g.fillRect(x, panelY, panelW, panelH);
        g.strokeStyle = isCenote ? 'rgba(110,184,178,0.3)' : 'rgba(214,150,92,0.3)';
        g.lineWidth = 1.4;
        g.strokeRect(x + 0.5, panelY + 0.5, panelW - 1, panelH - 1);
        g.strokeStyle = isCenote ? 'rgba(110,184,178,0.14)' : 'rgba(214,150,92,0.14)';
        g.strokeRect(x + 4.5, panelY + 3.5, panelW - 9, panelH - 7);
        drawCircularRingMotif(
          g,
          x + panelW * 0.5,
          panelY + panelH * 0.5,
          Math.min(9, panelH * 0.32),
          isCenote ? 'rgba(122,212,202,0.34)' : 'rgba(224,160,96,0.36)',
          1.1
        );
        g.fillStyle = isCenote ? 'rgba(122,212,202,0.3)' : 'rgba(224,160,96,0.32)';
        g.fillRect(x + 7, panelY + panelH * 0.5 - 1, 4, 2);
        g.fillRect(x + panelW - 11, panelY + panelH * 0.5 - 1, 4, 2);
      }
      if (w > 150) {
        drawGrecaBand(g, 10, h - 18, w - 20, 10, isCenote ? 'rgba(104,178,172,0.2)' : 'rgba(208,140,84,0.22)');
      }
    }
    // carved numerals & patina
    const glyphColor = isCenote ? 'rgba(104,196,186,0.26)' : 'rgba(230,176,112,0.24)';
    for (let i = 0, x = 30 + hash2(seed, 23) * 50; x < w - 24; i++, x += 170 + hash2(seed, i, 25) * 200) {
      const gy = h >= 44 ? 58 + hash2(seed, i, 27) * Math.max(1, h - 72) : 12 + hash2(seed, i, 27) * Math.max(1, h - 22);
      if (gy < h - 6) paintGlyph(g, x, gy, glyphColor, seed + i);
    }
    for (let i = 0, x = 60 + hash2(seed, 31) * 120; x < w - 30; i++, x += 260 + hash2(seed, i, 33) * 240) {
      // damp streaks (jade in the cenote, ochre in the city)
      g.fillStyle = isCenote ? 'rgba(80,150,140,0.08)' : 'rgba(190,110,60,0.06)';
      const sw = 6 + hash2(seed, i, 35) * 10;
      g.fillRect(x, 14, sw, Math.max(0, h - 20));
    }
  } else if (kind === 'crimsonbrick') {
    paintAshlar(g, w, h, { base: '#421519', mortar: '#17080a', blockW: 40, courseH: 17, seed, lit: 0.08 });
    // ant-seals stamped on every so-many bricks + copper course band
    for (let i = 0, x = 26 + hash2(seed, 41) * 30; x < w - 20; i++, x += 96 + hash2(seed, i, 43) * 120) {
      const cy = h >= 40 ? 34 + hash2(seed, i, 45) * Math.max(1, h - 50) : 9;
      paintAntSeal(g, x, cy, 5.5, 'rgba(236,152,96,0.34)');
    }
    if (h >= 44) {
      g.fillStyle = 'rgba(196,112,64,0.22)';
      g.fillRect(0, 18, w, 2);
      g.fillStyle = 'rgba(0,0,0,0.2)';
      g.fillRect(0, 20, w, 1);
    }
  } else if (kind === 'moonashlar') {
    paintAshlar(g, w, h, { base: '#34394a', mortar: '#10131c', blockW: 60, courseH: 26, seed, lit: 0.1 });
    // silvered seams: the dust of Melchor's projector settled in the mortar
    g.lineWidth = 1;
    for (let r = 1, y = 26; y < h; r++, y += 26) {
      g.fillStyle = 'rgba(214,226,244,0.14)';
      g.fillRect(0, y - 1, w, 1);
    }
    for (let i = 0, x = 30 + hash2(seed, 51) * 40; x < w - 24; i++, x += 118 + hash2(seed, i, 53) * 90) {
      // below the frieze band (24–48), which is carved per room
      const cy = h >= 60 ? 62 + hash2(seed, i, 55) * Math.max(1, h - 78) : h >= 44 ? 40 + hash2(seed, i, 55) * Math.max(1, h - 56) : 10 + hash2(seed, i, 55) * 4;
      paintCrescent(g, x, cy, 6.5 + hash2(seed, i, 57) * 2.5, 'rgba(226,236,248,0.5)');
    }
    if (h >= 44) {
      g.fillStyle = 'rgba(226,236,248,0.2)';
      g.fillRect(0, 19, w, 1.5);
      g.fillStyle = 'rgba(0,0,0,0.26)';
      g.fillRect(0, 20.5, w, 1);
    }
    // The frieze that tells this room from the next: spools, weave, steps, niches or cycles
    paintMoonAshlarFrieze(g, w, h, variant, seed);
  } else if (kind === 'saltcrust') {
    // The crust of the Mar de Sal: pale plates of salt with hairline cracks and a wet sheen.
    // It is a mirror while it is whole: the sky's light sits on top of it.
    // No ashlar here: the crust is poured in long slabs whose joints are hairline-fine
    const base = g.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, '#c6cbd5');
    base.addColorStop(0.25, '#b5bbc7');
    base.addColorStop(1, '#8f95a4');
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    const course = 46;
    for (let r = 0, y = 7; y < h; r++, y += course) {
      const rowH = Math.min(course, h - y);
      g.fillStyle = tint('#b5bbc7', (hash2(r, 2, seed) - 0.5) * 9);
      g.fillRect(0, y, w, rowH);
      g.fillStyle = 'rgba(70, 76, 92, 0.24)';
      g.fillRect(0, y, w, 1);
      for (let x = -hash2(r, 0, seed) * 260 + 120 * r; x < w; x += 220 + hash2(r, Math.round(x), seed) * 160) {
        g.fillRect(x, y, 1, rowH);
      }
    }
    // hairline cracks wandering across the plates
    g.strokeStyle = 'rgba(60, 66, 84, 0.4)';
    g.lineWidth = 0.9;
    for (let i = 0, x = 40 + hash2(seed, 61) * 50; x < w - 30; i++, x += 130 + hash2(seed, i, 63) * 90) {
      const y0 = 12 + hash2(seed, i, 65) * Math.max(1, h - 30);
      g.beginPath();
      g.moveTo(x, y0);
      g.lineTo(x + 12, y0 + 9);
      g.lineTo(x + 7, y0 + 19);
      g.lineTo(x + 22, y0 + 30);
      g.stroke();
    }
    // the sheen along the top: this is where the mirror is
    g.fillStyle = 'rgba(255,255,255,0.3)';
    g.fillRect(0, 0, w, 3);
    g.fillStyle = 'rgba(40,46,60,0.28)';
    g.fillRect(0, 3, w, 2);
    for (let i = 0, x = 20 + hash2(seed, 67) * 60; x < w - 10; i++, x += 90 + hash2(seed, i, 69) * 110) {
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(x, 9 + hash2(seed, i, 71) * Math.max(1, h - 22), 3, 1.5);
    }
  } else if (kind === 'antbridge') {
    // Woven causeway: twin cables, chitin brackets, individual slats and rope lashings
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(0, 12, w, 4);
    for (const cy of [9, 13]) {
      g.strokeStyle = '#2a1814';
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(0, cy);
      g.lineTo(w, cy);
      g.stroke();
      g.strokeStyle = 'rgba(154,92,60,0.6)';
      g.lineWidth = 0.9;
      for (let x = 4; x < w; x += 7) {
        g.beginPath();
        g.moveTo(x, cy - 1.2);
        g.lineTo(x + 3, cy + 1.2);
        g.stroke();
      }
    }
    let x = 0;
    let k = 0;
    while (x < w) {
      const pw = Math.min(w - x, 15 + hash2(k, 1, seed) * 8);
      const shade = 40 + hash2(k, 2, seed) * 26;
      g.fillStyle = `rgb(${shade + 60},${shade + 14},${shade - 12})`;
      g.fillRect(x + 1, 0, pw - 2, 9);
      g.fillStyle = 'rgba(255,220,170,0.28)';
      g.fillRect(x + 1, 0, pw - 2, 1.2);
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.fillRect(x + 1, 7.6, pw - 2, 1.4);
      x += pw;
      k++;
    }
    // chitin brackets hanging under the cables
    for (let bx = 24 + hash2(seed, 61) * 20; bx < w - 16; bx += 54) {
      g.strokeStyle = '#9c563a';
      g.lineWidth = 1.8;
      g.beginPath();
      g.arc(bx, 13, 9, 0, Math.PI);
      g.stroke();
      g.fillStyle = '#edc086';
      g.beginPath();
      g.arc(bx, 3.6, 1.9, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#9c563a';
    g.fillRect(0, 0, w, 2.6);
    g.fillStyle = '#ebb87c';
    g.fillRect(0, 0, w, 1.2);
  } else if (kind === 'cedarwood') {
    // Warm hinoki/cedar bathhouse timber planks with grain streaks, bevels and brass dowels
    g.fillStyle = '#3b2419';
    g.fillRect(0, 0, w, h);
    const plankH = h <= 26 ? h : 18;
    const rows = Math.ceil(h / plankH);
    for (let r = 0; r < rows; r++) {
      const py = r * plankH;
      const rh = Math.min(plankH, h - py);
      const stagger = (r % 2) * 58 + hash2(r, 2, seed) * 24;
      let px = -stagger;
      let k = 0;
      while (px < w) {
        const pw = 104 + hash2(r, k, seed + 5) * 62;
        const x0 = Math.max(0, px);
        const x1 = Math.min(w, px + pw);
        const tone = (hash2(r, k, seed + 11) - 0.5) * 18;
        g.fillStyle = tint('#5c3926', tone);
        g.fillRect(x0, py, x1 - x0, rh);
        // subtle wood grain lines
        g.strokeStyle = 'rgba(28, 14, 9, 0.24)';
        g.lineWidth = 1;
        for (let gy = py + 4; gy < py + rh - 2; gy += 5) {
          g.beginPath();
          g.moveTo(x0, gy);
          g.bezierCurveTo(
            x0 + (x1 - x0) * 0.35,
            gy + (hash2(r, k, gy) - 0.5) * 2.4,
            x0 + (x1 - x0) * 0.7,
            gy - (hash2(r, k, gy + 7) - 0.5) * 2.4,
            x1,
            gy
          );
          g.stroke();
        }
        // top highlight & plank gap
        g.fillStyle = 'rgba(244, 198, 142, 0.14)';
        g.fillRect(x0, py, x1 - x0, 1.2);
        g.fillStyle = 'rgba(20, 10, 6, 0.58)';
        g.fillRect(x0, py + rh - 1.2, x1 - x0, 1.2);
        if (px > 0) {
          g.fillRect(px, py, 1.6, rh);
          // brass join dowels
          g.fillStyle = 'rgba(218, 168, 106, 0.5)';
          g.fillRect(px - 4, py + 4, 2, 2);
          g.fillRect(px + 3, py + rh - 6, 2, 2);
        }
        px += pw;
        k++;
      }
    }
    const shade = g.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, 'rgba(255, 214, 160, 0.08)');
    shade.addColorStop(1, 'rgba(12, 6, 4, 0.38)');
    g.fillStyle = shade;
    g.fillRect(0, 0, w, h);
  } else if (kind === 'bathstone') {
    // Honed warm jade-slate bath tiles with copper inlay band & damp mineral sheen
    paintAshlar(g, w, h, { base: '#2c3d3f', mortar: '#121b1d', blockW: 54, courseH: 22, seed, lit: 0.11 });
    // horizontal copper trim course near top
    if (h >= 36) {
      g.fillStyle = 'rgba(218, 164, 102, 0.36)';
      g.fillRect(0, 15, w, 2);
      g.fillStyle = 'rgba(14, 22, 24, 0.45)';
      g.fillRect(0, 17, w, 1);
    }
    // subtle carved wave medallions along thick walls/decks
    for (let i = 0, x = 36 + hash2(seed, 47) * 40; x < w - 28; i++, x += 126 + hash2(seed, i, 51) * 90) {
      if (h < 42) break;
      const my = 38 + hash2(seed, i, 53) * Math.max(1, h - 54);
      g.strokeStyle = 'rgba(154, 224, 210, 0.2)';
      g.lineWidth = 1.2;
      g.beginPath();
      g.arc(x, my, 8, Math.PI, 0);
      g.arc(x + 12, my, 8, Math.PI, 0);
      g.stroke();
    }
  } else if (kind === 'sanctuaryStone') {
    // 3D-matched subterranean sanctuary masonry: clean dark slate-obsidian stone (#0d1613) with carved jade inlay (#1b3328)
    paintAshlar(g, w, h, { base: '#0d1613', mortar: '#050a08', blockW: 78, courseH: 30, seed, lit: 0.05 });
    if (h >= 36) {
      g.fillStyle = '#1b3328';
      g.fillRect(0, 14, w, 4);
      g.fillStyle = 'rgba(82, 255, 161, 0.16)';
      g.fillRect(0, 14, w, 1.2);
      g.fillStyle = 'rgba(5, 10, 8, 0.65)';
      g.fillRect(0, 18, w, 1.5);
    }
  }
}

export function drawAct2Platform(ctx: Ctx, p: Platform, state: RenderState): boolean {
  const kind = p.kind;
  if (!ACT2_FLOOR_KINDS.has(kind)) return false;
  const isCenote = state.room.biome === 'cenote';
  // The lunar ashlar is carved per room: the room id belongs in the tile's key
  const variant = kind === 'moonashlar' ? state.room.id : '';
  const seed = Math.round(p.x * 0.37 + p.y * 0.11);
  const w = Math.round(p.w);
  const h = Math.round(p.h);

  ctx.save();
  const key = `${kind}|${isCenote ? 'c' : 'n'}|${variant}|${w}x${h}|${seed}`;
  const tile = cachedTile(key, w, h, (g) => paintPlatform(g, w, h, kind, isCenote, seed, variant));
  if (tile) {
    ctx.drawImage(tile, p.x, p.y, p.w, p.h);
  } else {
    ctx.translate(p.x, p.y);
    paintPlatform(ctx, w, h, kind, isCenote, seed, variant);
    ctx.translate(-p.x, -p.y);
  }

  // ── living details (redrawn each frame) ──
  const topLip = p.y > 0 && h >= 12 && kind !== 'antbridge';
  if (topLip) {
    if (kind === 'crimsonstone') {
      ctx.fillStyle = '#381520';
      ctx.fillRect(p.x, p.y, p.w, 7);
      ctx.fillStyle = '#a83444';
      ctx.fillRect(p.x, p.y, p.w, 2.6);
      ctx.fillStyle = '#f2a49f';
      ctx.fillRect(p.x, p.y, p.w, 1.2);
      // chipped notches along the lip
      for (let i = 0, x = p.x + 24 + hash2(seed, 71) * 40; x < p.x + p.w - 12; i++, x += 90 + hash2(seed, i, 73) * 140) {
        ctx.fillStyle = 'rgba(10,4,6,0.75)';
        ctx.fillRect(x, p.y, 5 + hash2(seed, i, 75) * 5, 3);
      }
      // veta crystals sprouting from the surface
      if (h >= 20) {
        for (let i = 0, x = p.x + 50 + hash2(seed, 81) * 90; x < p.x + p.w - 30; i++, x += 230 + hash2(seed, i, 83) * 260) {
          const ch = 7 + hash2(seed, i, 85) * 10;
          ctx.fillStyle = '#8c1b2c';
          ctx.beginPath();
          ctx.moveTo(x - 4, p.y + 1);
          ctx.lineTo(x - 1, p.y - ch);
          ctx.lineTo(x + 3, p.y + 1);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ff6b74';
          ctx.beginPath();
          ctx.moveTo(x - 1.5, p.y + 1);
          ctx.lineTo(x - 1, p.y - ch);
          ctx.lineTo(x + 0.5, p.y + 1);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#8c1b2c';
          ctx.beginPath();
          ctx.moveTo(x + 2, p.y + 1);
          ctx.lineTo(x + 6, p.y - ch * 0.55);
          ctx.lineTo(x + 8, p.y + 1);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else if (kind === 'mesostone') {
      ctx.fillStyle = isCenote ? '#2c4146' : '#3a3438';
      ctx.fillRect(p.x, p.y, p.w, 9);
      ctx.fillStyle = isCenote ? '#549a94' : '#b86c48';
      ctx.fillRect(p.x, p.y + 7, p.w, 2);
      ctx.fillStyle = isCenote ? '#a6e2dc' : '#e2cda8';
      ctx.fillRect(p.x, p.y, p.w, 2);
    } else if (kind === 'crimsonbrick') {
      ctx.fillStyle = '#5a1d22';
      ctx.fillRect(p.x, p.y, p.w, 7);
      ctx.fillStyle = '#c9703f';
      ctx.fillRect(p.x, p.y + 5, p.w, 2);
      ctx.fillStyle = '#f0c087';
      ctx.fillRect(p.x, p.y, p.w, 1.6);
    } else if (kind === 'moonashlar') {
      ctx.fillStyle = '#4a5066';
      ctx.fillRect(p.x, p.y, p.w, 8);
      ctx.fillStyle = '#c9d3e2';
      ctx.fillRect(p.x, p.y + 6, p.w, 2);
      ctx.fillStyle = '#f4f7fc';
      ctx.fillRect(p.x, p.y, p.w, 2);
      // copper course line under the lip: the cornice that binds the east's ashlar
      ctx.fillStyle = 'rgba(223, 158, 90, 0.6)';
      ctx.fillRect(p.x, p.y + 8, p.w, 1.5);
    } else if (kind === 'saltcrust') {
      // The salt's lip: white, with the shadow line the mirror keeps under its sheen
      ctx.fillStyle = '#e9edf3';
      ctx.fillRect(p.x, p.y, p.w, 9);
      ctx.fillStyle = '#8a90a0';
      ctx.fillRect(p.x, p.y + 7, p.w, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(p.x, p.y, p.w, 2.6);
    } else if (kind === 'cedarwood') {
      ctx.fillStyle = '#6e432b';
      ctx.fillRect(p.x, p.y, p.w, 6);
      ctx.fillStyle = '#d49a62';
      ctx.fillRect(p.x, p.y + 4.5, p.w, 1.5);
      ctx.fillStyle = '#f2cfa0';
      ctx.fillRect(p.x, p.y, p.w, 1.6);
    } else if (kind === 'bathstone') {
      ctx.fillStyle = '#385254';
      ctx.fillRect(p.x, p.y, p.w, 8);
      ctx.fillStyle = '#98dfd0';
      ctx.fillRect(p.x, p.y + 6, p.w, 2);
      ctx.fillStyle = '#e0f8f2';
      ctx.fillRect(p.x, p.y, p.w, 1.8);
    } else if (kind === 'sanctuaryStone') {
      ctx.fillStyle = '#1b3328';
      ctx.fillRect(p.x, p.y, p.w, 8);
      ctx.fillStyle = '#2d5844';
      ctx.fillRect(p.x, p.y + 6, p.w, 2);
      ctx.fillStyle = 'rgba(82, 255, 161, 0.44)';
      ctx.fillRect(p.x, p.y, p.w, 1.6);

      // Cantilevered stone corbel brackets under one-way sanctuary perches
      if (p.oneWay) {
        ctx.fillStyle = '#111a17';
        ctx.strokeStyle = 'rgba(82, 255, 161, 0.28)';
        ctx.lineWidth = 1.2;
        for (const side of [-1, 1]) {
          const bx = side < 0 ? p.x + 12 : p.x + p.w - 12;
          ctx.beginPath();
          ctx.moveTo(bx, p.y + p.h);
          ctx.lineTo(bx + side * 20, p.y + p.h);
          ctx.lineTo(bx, p.y + p.h + 16);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      // 3D-matched tiered carved jade ritual dais (#1b3328) centered flush on the arena dueling floor
      if (state.room.id === 'camara_niebla_venenosa' && !p.oneWay && p.w >= 1000 && p.y >= 680) {
        const cx = 980;
        const daisGlow = ctx.createRadialGradient(cx, p.y - 6, 20, cx, p.y - 6, 300);
        daisGlow.addColorStop(0, `rgba(60, 232, 138, ${0.22 + Math.sin(state.time * 2.1) * 0.05})`);
        daisGlow.addColorStop(0.55, 'rgba(30, 128, 76, 0.1)');
        daisGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = daisGlow;
        ctx.fillRect(cx - 320, p.y - 160, 640, 175);

        // Lower beveled jade dais tier (matches 3D CylinderGeometry 2.6..3.05m #1b3328)
        ctx.fillStyle = '#152920';
        ctx.beginPath();
        ctx.moveTo(cx - 275, p.y + 4);
        ctx.lineTo(cx - 256, p.y - 6);
        ctx.lineTo(cx + 256, p.y - 6);
        ctx.lineTo(cx + 275, p.y + 4);
        ctx.closePath();
        ctx.fill();

        // Upper jade ritual platform rim (smooth visual elevation, zero hitbox snag)
        ctx.fillStyle = '#1b3328';
        ctx.beginPath();
        ctx.moveTo(cx - 236, p.y - 4);
        ctx.lineTo(cx - 220, p.y - 13);
        ctx.lineTo(cx + 220, p.y - 13);
        ctx.lineTo(cx + 236, p.y - 4);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(82, 255, 161, 0.56)';
        ctx.fillRect(cx - 220, p.y - 13, 440, 1.8);
        ctx.fillStyle = 'rgba(60, 232, 138, 0.28)';
        ctx.fillRect(cx - 256, p.y - 6, 512, 1.4);
      }
    }
  }

  // pulsing light inside the seams (crimson veta / moon dust)
  if (h >= 36 && w >= 40 && (kind === 'crimsonstone' || kind === 'moonashlar' || kind === 'saltcrust')) {
    const pulse = 0.22 + Math.sin(state.time * 1.7 + p.x * 0.013) * 0.12;
    ctx.strokeStyle =
      kind === 'crimsonstone'
        ? `rgba(255,96,108,${pulse})`
        : kind === 'saltcrust'
          ? `rgba(255,255,255,${pulse * 0.5})`
          : `rgba(226,236,248,${pulse * 0.8})`;
    ctx.lineWidth = 1;
    for (let i = 0, x = p.x + 44 + hash2(seed, 3) * 60; x < p.x + p.w - 30; i++, x += 150 + hash2(seed, i, 9) * 120) {
      ctx.beginPath();
      ctx.moveTo(x, p.y + 9);
      ctx.lineTo(x + 5, p.y + Math.min(h - 6, 30));
      ctx.lineTo(x - 3, p.y + Math.min(h - 6, 54));
      ctx.stroke();
    }
  }

  ctx.restore();
  return true;
}

// ───────────────────────────── backdrop ─────────────────────────────

/** Screen-space ground line for a parallax layer, tracking the real floor line proportionally. */
function layerGround(base: number, floorY: number, k: number): number {
  return base + (floorY - base) * k;
}

/** A round-headed (semicircular) doorway standing on `baseY`. */
function archPath(ctx: Ctx, x: number, baseY: number, w: number, h: number): void {
  const rad = Math.min(w / 2, h);
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.lineTo(x, baseY - h + rad);
  ctx.arc(x + w / 2, baseY - h + rad, rad, Math.PI, 0);
  ctx.lineTo(x + w, baseY);
  ctx.closePath();
}

export function drawAct2Backdrop(ctx: Ctx, width: number, height: number, state: RenderState): void {
  if (drawLunarEastBackdrop(ctx, width, height, state)) return;
  if (drawSaltMirrorBackdrop(ctx, width, height, state)) return;
  const room = state.room;
  const biome = room.biome;
  const camX = state.cameraX;
  const camY = state.cameraY;
  const time = state.time;

  // Real floor & ceiling lines of this room
  let floorWorldY = room.height;
  for (const p of room.platforms) {
    if (!p.oneWay && p.w >= 400 && p.y > 300 && p.y < floorWorldY) floorWorldY = p.y;
  }
  let ceilBottom = -200;
  for (const p of room.platforms) {
    if (!p.oneWay && p.w >= 600 && p.y <= 0) ceilBottom = Math.max(ceilBottom, p.y + p.h);
  }
  const floorY = floorWorldY - camY;
  const ceilY = ceilBottom - camY;
  const base = height * 0.8;
  const farG = layerGround(base, floorY, 0.25);
  const midG = layerGround(base, floorY, 0.55);
  const farCeil = layerGround(height * 0.05, ceilY, 0.25);
  const midCeil = layerGround(height * 0.05, ceilY, 0.55);

  ctx.save();

  if (biome === 'crimsonCaves') {
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#09050b');
    bg.addColorStop(0.45, '#190a12');
    bg.addColorStop(0.82, '#291018');
    bg.addColorStop(1, '#31131b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const warm = ctx.createRadialGradient(width * 0.5, height * 0.88, 40, width * 0.5, height * 0.78, width * 0.72);
    warm.addColorStop(0, 'rgba(214,72,62,0.14)');
    warm.addColorStop(0.55, 'rgba(130,32,46,0.08)');
    warm.addColorStop(1, 'rgba(20,8,12,0)');
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, width, height);

    // Far: the aqueduct viaducts the ants built to carry warm water (0.14x)
    const p0 = -(camX * 0.14) % 520;
    for (let x = p0 - 520; x < width + 520; x += 520) {
      ctx.fillStyle = '#12070d';
      ctx.beginPath();
      ctx.moveTo(x, farG + 60);
      ctx.lineTo(x, farG - 250);
      ctx.quadraticCurveTo(x + 260, farG - 390, x + 520, farG - 250);
      ctx.lineTo(x + 520, farG + 60);
      ctx.lineTo(x + 440, farG + 60);
      ctx.lineTo(x + 440, farG - 190);
      ctx.quadraticCurveTo(x + 260, farG - 300, x + 80, farG - 190);
      ctx.lineTo(x + 80, farG + 60);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(170,60,58,0.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const flicker = 0.72 + Math.sin(time * 2.5 + x * 0.04) * 0.22;
      ctx.fillStyle = `rgba(244,174,96,${0.5 * flicker})`;
      ctx.beginPath();
      ctx.arc(x + 260, farG - 230, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mid: the cavern wall — layered rock shelves, carved niches with ant reliefs, veta seams (0.3x)
    const p2 = -(camX * 0.3) % 420;
    for (let x = p2 - 420; x < width + 420; x += 420) {
      // bulging strata shelves stacked from the ground up to the vault
      for (let s = 0; s < 5; s++) {
        const sy = midG - 70 - s * 92;
        const bulge = 26 + Math.sin(s * 1.7 + x * 0.01) * 14;
        ctx.fillStyle = s % 2 === 0 ? '#1c0b12' : '#230d15';
        ctx.beginPath();
        ctx.moveTo(x - 420, sy + 80);
        ctx.quadraticCurveTo(x - 210, sy - bulge, x, sy);
        ctx.quadraticCurveTo(x + 210, sy + bulge, x + 420, sy - 20);
        ctx.lineTo(x + 420, sy + 160);
        ctx.lineTo(x - 420, sy + 160);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(150,52,58,0.1)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x - 420, sy + 80);
        ctx.quadraticCurveTo(x - 210, sy - bulge, x, sy);
        ctx.quadraticCurveTo(x + 210, sy + bulge, x + 420, sy - 20);
        ctx.stroke();
      }
      // niche with a kneeling ant-relief, lit by a candle
      const nx = x + 200;
      const ng = midG - 150;
      ctx.fillStyle = '#0b0509';
      archPath(ctx, nx - 34, ng, 68, 92);
      ctx.fill();
      ctx.strokeStyle = 'rgba(190,88,78,0.22)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(190,120,96,0.3)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(nx - 7, ng - 30, 7, 9, 0.3, 0, Math.PI * 2);
      ctx.ellipse(nx + 4, ng - 34, 4.5, 5.5, 0, 0, Math.PI * 2);
      ctx.ellipse(nx + 12, ng - 40, 5.5, 5, -0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(nx - 16, ng - 22);
      ctx.lineTo(nx - 20, ng - 4);
      ctx.moveTo(nx - 8, ng - 22);
      ctx.lineTo(nx - 8, ng - 4);
      ctx.moveTo(nx + 2, ng - 26);
      ctx.lineTo(nx + 4, ng - 6);
      ctx.stroke();
      const cf = 0.7 + Math.sin(time * 6 + x) * 0.2;
      ctx.fillStyle = `rgba(255,196,120,${0.7 * cf})`;
      ctx.beginPath();
      ctx.arc(nx + 20, ng - 22, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,170,90,${0.1 * cf})`;
      ctx.beginPath();
      ctx.arc(nx + 20, ng - 22, 22, 0, Math.PI * 2);
      ctx.fill();

      // glowing veta seam crossing the wall
      const pulse = 0.6 + Math.sin(time * 1.9 + x * 0.025) * 0.2;
      ctx.strokeStyle = `rgba(226,68,82,${0.3 * pulse})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 40, midG - 10);
      ctx.lineTo(x + 70, midG - 120);
      ctx.lineTo(x + 60, midG - 230);
      ctx.lineTo(x + 98, midG - 350);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,140,130,${0.16 * pulse})`;
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Stalagmite clusters rooted on the floor (0.6x) and a stalactite fringe hanging from the vault
    const p3 = -(camX * 0.6) % 620;
    for (let x = p3 - 620; x < width + 620; x += 620) {
      ctx.fillStyle = '#14080d';
      for (const [dx, hh, ww] of [
        [0, 118, 44],
        [48, 74, 30],
        [-40, 58, 26],
      ] as const) {
        ctx.beginPath();
        ctx.moveTo(x + dx - ww / 2, floorY + 40);
        ctx.quadraticCurveTo(x + dx - ww * 0.2, floorY - hh * 0.6, x + dx, floorY - hh);
        ctx.quadraticCurveTo(x + dx + ww * 0.25, floorY - hh * 0.5, x + dx + ww / 2, floorY + 40);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(220,80,86,0.2)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x - 6, floorY - 96);
      ctx.lineTo(x - 14, floorY + 10);
      ctx.stroke();
    }
    for (let i = 0; i < 18; i++) {
      const sx = ((i * 173 - camX * 0.8) % (width + 120) + width + 120) % (width + 120) - 60;
      const len = 40 + ((i * 37) % 70);
      ctx.fillStyle = '#0d060a';
      ctx.beginPath();
      ctx.moveTo(sx - 12, ceilY - 2);
      ctx.lineTo(sx + 12, ceilY - 2);
      ctx.lineTo(sx + 2, ceilY + len);
      ctx.closePath();
      ctx.fill();
    }

    // Floating warm cavern embers
    for (let i = 0; i < 20; i++) {
      const mx = ((i * 197 + time * 14 - camX * 0.25) % (width + 80) + width + 80) % (width + 80) - 40;
      const my = ((i * 131 - time * (16 + (i % 4) * 5)) % height + height) % height;
      const alpha = 0.18 + Math.sin(time * 2.4 + i) * 0.12;
      ctx.fillStyle = i % 3 === 0 ? `rgba(250,198,126,${alpha})` : `rgba(240,96,108,${alpha})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1.4 + (i % 2) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome === 'cenote') {
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#071620');
    bg.addColorStop(0.45, '#0b2532');
    bg.addColorStop(0.85, '#08202c');
    bg.addColorStop(1, '#04121b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Skylight oculus shaft down to the water
    const oculusX = width * 0.5 - (camX - 520) * 0.07;
    const beam = ctx.createLinearGradient(oculusX, 0, oculusX, height * 0.96);
    beam.addColorStop(0, 'rgba(176,246,248,0.36)');
    beam.addColorStop(0.48, 'rgba(72,192,202,0.18)');
    beam.addColorStop(1, 'rgba(28,118,134,0.02)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(oculusX - 135, 0);
    ctx.lineTo(oculusX + 135, 0);
    ctx.lineTo(oculusX + 310, height);
    ctx.lineTo(oculusX - 310, height);
    ctx.closePath();
    ctx.fill();

    // Far: carved limestone terraces & sunken shrines (0.2x)
    const p1 = -(camX * 0.2) % 420;
    for (let x = p1 - 420; x < width + 420; x += 420) {
      ctx.fillStyle = '#071b24';
      ctx.fillRect(x + 18, farG - 120, 150, 200);
      ctx.fillRect(x + 44, farG - 170, 98, 52);
      ctx.fillStyle = 'rgba(104,192,186,0.14)';
      ctx.fillRect(x + 44, farG - 170, 98, 4);
      drawCircularRingMotif(ctx, x + 93, farG - 74, 28, 'rgba(122,214,206,0.16)', 1.2);
      ctx.fillStyle = 'rgba(166,238,242,0.1)';
      ctx.fillRect(x + 318, farCeil, 5, farG - farCeil);
    }

    // Mid: karst shelves with jade rims, drip stains and vines hanging from the vault (0.3x)
    const p2 = -(camX * 0.3) % 380;
    for (let x = p2 - 380; x < width + 380; x += 380) {
      for (let s = 0; s < 4; s++) {
        const sy = midG - 40 - s * 96;
        const bulge = 18 + Math.sin(s * 2.1 + x * 0.01) * 12;
        ctx.fillStyle = s % 2 === 0 ? '#0b2029' : '#0d2630';
        ctx.beginPath();
        ctx.moveTo(x - 380, sy + 70);
        ctx.quadraticCurveTo(x - 190, sy - bulge, x, sy);
        ctx.quadraticCurveTo(x + 190, sy + bulge, x + 380, sy - 10);
        ctx.lineTo(x + 380, sy + 150);
        ctx.lineTo(x - 380, sy + 150);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(104,192,186,0.12)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x - 380, sy + 70);
        ctx.quadraticCurveTo(x - 190, sy - bulge, x, sy);
        ctx.quadraticCurveTo(x + 190, sy + bulge, x + 380, sy - 10);
        ctx.stroke();
      }
      for (let d = 0; d < 3; d++) {
        ctx.fillStyle = 'rgba(6,22,28,0.5)';
        const dx = x + 60 + d * 110;
        ctx.fillRect(dx, midCeil, 3, midG - 80 - midCeil);
      }
      const sway = Math.sin(time * 0.9 + x * 0.02) * 9;
      ctx.strokeStyle = 'rgba(66,140,128,0.42)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x + 215, midCeil);
      ctx.quadraticCurveTo(x + 215 + sway, midCeil + 140, x + 210 + sway * 1.3, midCeil + 290);
      ctx.moveTo(x + 258, midCeil);
      ctx.quadraticCurveTo(x + 258 - sway, midCeil + 120, x + 264 - sway, midCeil + 240);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(66,140,128,0.22)';
      ctx.beginPath();
      ctx.moveTo(x + 90, midCeil);
      ctx.quadraticCurveTo(x + 84 + sway, midCeil + 160, x + 96 + sway, midCeil + 330);
      ctx.stroke();
    }

    // Water-mist hugging the pool
    const mist = ctx.createLinearGradient(0, floorY - 140, 0, floorY);
    mist.addColorStop(0, 'rgba(154,248,238,0)');
    mist.addColorStop(1, 'rgba(154,248,238,0.1)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, floorY - 140, width, 140);

    for (let i = 0; i < 18; i++) {
      const mx = ((i * 211 + Math.sin(time + i) * 28 - camX * 0.2) % (width + 80) + width + 80) % (width + 80) - 40;
      const my = ((i * 119 - time * (9 + (i % 3) * 4)) % height + height) % height;
      ctx.fillStyle = `rgba(154,248,238,${0.2 + Math.sin(time * 2 + i) * 0.1})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1.5 + (i % 2) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome === 'antCity' || biome === 'moonCommune' || biome === 'moonObservatory') {
    const isMoon = biome === 'moonCommune' || biome === 'moonObservatory';
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    if (isMoon) {
      bg.addColorStop(0, '#070a12');
      bg.addColorStop(0.45, '#121824');
      bg.addColorStop(0.85, '#1f2432');
      bg.addColorStop(1, '#272c3a');
    } else {
      bg.addColorStop(0, '#0a070d');
      bg.addColorStop(0.45, '#190e15');
      bg.addColorStop(0.85, '#29141a');
      bg.addColorStop(1, '#31161b');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const horizon = ctx.createLinearGradient(0, farG - 80, 0, farG + 200);
    if (isMoon) {
      horizon.addColorStop(0, 'rgba(200,216,236,0)');
      horizon.addColorStop(1, 'rgba(190,208,232,0.14)');
    } else {
      horizon.addColorStop(0, 'rgba(220,118,66,0)');
      horizon.addColorStop(1, 'rgba(218,92,58,0.18)');
    }
    ctx.fillStyle = horizon;
    ctx.fillRect(0, farG - 80, width, 280);

    // Far: stepped pyramids and glowing circular hive towers (0.16x)
    const p1 = -(camX * 0.16) % 580;
    for (let x = p1 - 580; x < width + 580; x += 580) {
      ctx.fillStyle = isMoon ? '#0e1119' : '#150b11';
      for (let tier = 0; tier < 5; tier++) {
        const tw = 260 - tier * 42;
        const tx = x + 28 + tier * 21;
        const ty = farG - (tier + 1) * 52;
        ctx.fillRect(tx, ty, tw, 54);
        ctx.fillStyle = isMoon ? 'rgba(200,216,236,0.1)' : 'rgba(214,146,86,0.12)';
        ctx.fillRect(tx, ty, tw, 2);
        ctx.fillStyle = isMoon ? '#0e1119' : '#150b11';
      }
      const rotX = x + 412;
      const rotY = farG - 190;
      ctx.fillStyle = isMoon ? '#10141d' : '#190e14';
      ctx.fillRect(rotX - 88, rotY, 176, 260);
      ctx.beginPath();
      ctx.arc(rotX, rotY, 102, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isMoon ? 'rgba(214,226,244,0.2)' : 'rgba(222,148,92,0.18)';
      ctx.lineWidth = 2;
      ctx.stroke();
      const flicker = 0.72 + Math.sin(time * 2.1 + x * 0.03) * 0.16;
      ctx.fillStyle = isMoon ? `rgba(226,236,248,${0.3 * flicker})` : `rgba(244,152,82,${0.32 * flicker})`;
      ctx.beginPath();
      ctx.arc(rotX, rotY, 26, 0, Math.PI * 2);
      ctx.arc(rotX - 48, rotY + 84, 12, 0, Math.PI * 2);
      ctx.arc(rotX + 48, rotY + 84, 12, 0, Math.PI * 2);
      ctx.arc(rotX, rotY + 128, 10, 0, Math.PI * 2);
      ctx.fill();
      drawCircularRingMotif(ctx, rotX, rotY, 60, isMoon ? 'rgba(214,226,244,0.18)' : 'rgba(214,108,78,0.18)', 1.2);
    }

    // Mid: the monumental back wall — arched rotunda doors with lanterns, greca cornice, banners (0.3x)
    const p2 = -(camX * 0.3) % 300;
    const wallTop = midCeil;
    for (let x = p2 - 300; x < width + 300; x += 300) {
      ctx.fillStyle = isMoon ? '#161a25' : '#1f0f16';
      ctx.fillRect(x, wallTop, 300, midG - wallTop + 60);
      // ashlar courses on the back wall
      ctx.strokeStyle = isMoon ? 'rgba(214,226,244,0.05)' : 'rgba(222,146,96,0.05)';
      ctx.lineWidth = 1;
      for (let wy = midG - 30; wy > wallTop; wy -= 40) {
        ctx.beginPath();
        ctx.moveTo(x, wy);
        ctx.lineTo(x + 300, wy);
        ctx.stroke();
      }
      // arched door
      const dx = x + 150;
      ctx.fillStyle = '#070407';
      archPath(ctx, dx - 46, midG, 92, 150);
      ctx.fill();
      ctx.strokeStyle = isMoon ? 'rgba(226,236,248,0.26)' : 'rgba(232,164,100,0.28)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.strokeStyle = isMoon ? 'rgba(226,236,248,0.12)' : 'rgba(232,164,100,0.14)';
      ctx.lineWidth = 1.2;
      archPath(ctx, dx - 54, midG, 108, 162);
      ctx.stroke();
      const lf = 0.7 + Math.sin(time * 4.2 + x) * 0.18;
      ctx.fillStyle = isMoon ? `rgba(226,236,248,${0.6 * lf})` : `rgba(255,186,112,${0.68 * lf})`;
      ctx.beginPath();
      ctx.arc(dx - 62, midG - 74, 3, 0, Math.PI * 2);
      ctx.arc(dx + 62, midG - 74, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isMoon ? `rgba(200,216,236,${0.1 * lf})` : `rgba(255,170,90,${0.1 * lf})`;
      ctx.beginPath();
      ctx.arc(dx - 62, midG - 74, 24, 0, Math.PI * 2);
      ctx.arc(dx + 62, midG - 74, 24, 0, Math.PI * 2);
      ctx.fill();
      // carved seal above the arch
      drawCircularRingMotif(ctx, dx, midG - 186, 18, isMoon ? 'rgba(226,236,248,0.22)' : 'rgba(224,160,96,0.22)', 1.3);
      if (isMoon) paintCrescent(ctx, dx, midG - 186, 9, 'rgba(226,236,248,0.3)');
      else paintAntSeal(ctx, dx, midG - 186, 10, 'rgba(224,160,96,0.28)');
      // banner
      const sway = Math.sin(time * 1.3 + x * 0.01) * 2;
      ctx.fillStyle = isMoon ? '#2a3142' : '#5a161e';
      ctx.beginPath();
      ctx.moveTo(x + 36, wallTop + 20);
      ctx.lineTo(x + 62, wallTop + 20);
      ctx.lineTo(x + 62 + sway, wallTop + 150);
      ctx.lineTo(x + 49 + sway, wallTop + 136);
      ctx.lineTo(x + 36 + sway, wallTop + 150);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isMoon ? 'rgba(226,236,248,0.32)' : 'rgba(240,170,96,0.36)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    // greca cornice along the back wall
    drawGrecaBand(ctx, -40, midG - 250, width + 80, 12, isMoon ? 'rgba(226,236,248,0.14)' : 'rgba(224,160,96,0.16)');

    if (isMoon) {
      // The projected moon: a pale, cratered disc hovering in the vault above the plaza
      const moonX = 1780 - camX * 0.75;
      const moonY = midCeil + 190;
      const mr = 96;
      const halo = ctx.createRadialGradient(moonX, moonY, mr * 0.4, moonX, moonY, mr * 2.4);
      halo.addColorStop(0, 'rgba(226,236,248,0.2)');
      halo.addColorStop(1, 'rgba(226,236,248,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(moonX - mr * 2.4, moonY - mr * 2.4, mr * 4.8, mr * 4.8);
      const mg = ctx.createRadialGradient(moonX - 24, moonY - 28, 10, moonX, moonY, mr);
      mg.addColorStop(0, '#ffffff');
      mg.addColorStop(0.7, '#e3eaf6');
      mg.addColorStop(1, '#aebdd8');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(moonX, moonY, mr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(160,176,204,0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(150,166,194,0.38)';
      for (const [dx, dy, r] of [
        [-30, -22, 14],
        [26, -34, 9],
        [38, 20, 17],
        [-14, 40, 10],
        [-46, 26, 7],
        [6, 4, 6],
      ] as const) {
        ctx.beginPath();
        ctx.arc(moonX + dx, moonY + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // The projector's light: a soft moon column rising from the plaza to the vault
      const mx = 1780 - camX * 0.75;
      const col = ctx.createLinearGradient(mx - 180, 0, mx + 180, 0);
      col.addColorStop(0, 'rgba(226,236,248,0)');
      col.addColorStop(0.5, `rgba(226,236,248,${0.1 + Math.sin(time * 0.8) * 0.02})`);
      col.addColorStop(1, 'rgba(226,236,248,0)');
      ctx.fillStyle = col;
      ctx.fillRect(mx - 180, midCeil, 360, midG - midCeil);
    }

    // Near: hanging causeways with lantern garlands from the vault (0.28x)
    const p3 = -(camX * 0.28) % 640;
    for (let x = p3 - 640; x < width + 640; x += 640) {
      ctx.strokeStyle = isMoon ? 'rgba(150,162,184,0.36)' : 'rgba(92,52,48,0.44)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, midCeil + 80);
      ctx.quadraticCurveTo(x + 320, midCeil + 170, x + 640, midCeil + 80);
      ctx.stroke();
      for (let i = 1; i < 6; i++) {
        const u = i / 6;
        const lx = x + u * 640;
        const ly = (1 - u) * (1 - u) * (midCeil + 80) + 2 * (1 - u) * u * (midCeil + 170) + u * u * (midCeil + 80);
        const tw = 0.7 + Math.sin(time * 3.1 + i + x * 0.02) * 0.25;
        ctx.fillStyle = isMoon ? `rgba(226,236,248,${0.5 * tw})` : `rgba(255,192,112,${0.46 * tw})`;
        ctx.beginPath();
        ctx.arc(lx, ly + 8, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Drifting motes: silver dust under the moon, warm sparks in the city
    for (let i = 0; i < 16; i++) {
      const mx = ((i * 191 + Math.sin(time * 0.6 + i) * 20 - camX * 0.22) % (width + 80) + width + 80) % (width + 80) - 40;
      const my = ((i * 127 - time * (6 + (i % 3) * 3)) % height + height) % height;
      ctx.fillStyle = isMoon ? `rgba(226,236,248,${0.16 + Math.sin(time * 1.5 + i) * 0.08})` : `rgba(244,170,100,${0.14 + Math.sin(time * 2 + i) * 0.08})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1.3 + (i % 2) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome === 'bathhouse') {
    // ── Interior Bathhouse Pavilion: sunless misty bamboo ravine outside + warm shoji & split-bamboo interior walls ──
    const winTop = Math.max(ceilY + 48, floorY - 560);
    const winBot = floorY - 118;
    const winH = Math.max(180, winBot - winTop);
    const dadoTop = winBot - 18;

    // 1. Exterior subterranean bamboo ravine visible through circular maru-mado windows (cool twilight mist — NO sun!)
    const ravine = ctx.createLinearGradient(0, winTop - 20, 0, winBot + 20);
    ravine.addColorStop(0, '#091216');
    ravine.addColorStop(0.35, '#132428');
    ravine.addColorStop(0.72, '#213d3b');
    ravine.addColorStop(1, '#2b4d47');
    ctx.fillStyle = ravine;
    ctx.fillRect(0, 0, width, height);

    // Misty rocky cavern ridges in the distance
    const ridge1 = -(camX * 0.08) % 520;
    ctx.fillStyle = '#182d30';
    ctx.beginPath();
    ctx.moveTo(-40, winBot + 60);
    for (let x = ridge1 - 520; x < width + 560; x += 130) {
      const hOff = 148 + Math.sin(x * 0.011 + 1.2) * 58 + Math.cos(x * 0.023) * 30;
      ctx.lineTo(x, winBot - hOff);
    }
    ctx.lineTo(width + 120, winBot + 60);
    ctx.closePath();
    ctx.fill();

    // Soft cascading mineral waterfall in the misty ravine
    const wfX = width * 0.38 - camX * 0.08;
    const wfGrad = ctx.createLinearGradient(0, winBot - 185, 0, winBot - 20);
    wfGrad.addColorStop(0, 'rgba(182, 232, 224, 0.34)');
    wfGrad.addColorStop(1, 'rgba(128, 198, 190, 0.06)');
    ctx.fillStyle = wfGrad;
    ctx.fillRect(wfX - 7, winBot - 175, 14, 155);
    ctx.fillStyle = 'rgba(220, 248, 242, 0.22)';
    for (let i = 0; i < 4; i++) {
      const wy = winBot - 170 + ((time * 40 + i * 38) % 140);
      ctx.fillRect(wfX - 4 + (i % 2) * 4, wy, 2.5, 16);
    }

    // Cool jade valley mist & swaying exterior bamboo grove silhouettes
    const mist1 = ctx.createLinearGradient(0, winBot - 135, 0, winBot + 10);
    mist1.addColorStop(0, 'rgba(144, 198, 188, 0)');
    mist1.addColorStop(0.6, 'rgba(144, 198, 188, 0.2)');
    mist1.addColorStop(1, 'rgba(174, 212, 198, 0.26)');
    ctx.fillStyle = mist1;
    ctx.fillRect(0, winBot - 135, width, 145);

    const bamb = -(camX * 0.2) % 210;
    ctx.save();
    for (let x = bamb - 210; x < width + 210; x += 210) {
      for (let s = 0; s < 3; s++) {
        const bx = x + 36 + s * 24;
        const sway = Math.sin(time * 0.85 + bx * 0.03) * 4.5;
        ctx.strokeStyle = s === 1 ? 'rgba(18, 42, 34, 0.88)' : 'rgba(28, 58, 46, 0.7)';
        ctx.lineWidth = s === 1 ? 6 : 4;
        ctx.beginPath();
        ctx.moveTo(bx, winBot + 24);
        ctx.quadraticCurveTo(bx + sway * 0.5, winTop + winH * 0.5, bx + sway, winTop - 20);
        ctx.stroke();
        ctx.fillStyle = 'rgba(28, 58, 46, 0.72)';
        for (let l = 0; l < 4; l++) {
          const ly = winTop + 42 + l * 64;
          const lx = bx + sway * (1 - l * 0.22);
          ctx.beginPath();
          ctx.ellipse(lx + (l % 2 === 0 ? 12 : -12), ly, 16, 3.8, l % 2 === 0 ? -0.3 : 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // Soft pale-jade fireflies drifting through the bamboo mist outside
    for (let i = 0; i < 10; i++) {
      const fx = (((i * 213 + Math.sin(time * 0.7 + i) * 26 - camX * 0.16) % (width + 60)) + width + 60) % (width + 60) - 30;
      const fy = winTop + 30 + ((i * 67 + Math.cos(time * 0.9 + i * 2) * 18) % Math.max(80, winH - 60));
      const pulse = 0.25 + Math.sin(time * 2.6 + i * 1.7) * 0.2;
      ctx.fillStyle = `rgba(196, 246, 214, ${pulse})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Interior Bathhouse Wall: Mesoamerican volcanic stucco & carved greca bays blended with stone-ring windows overlooking the bamboo ravine
    // Upper Mesoamerican talud-tablero cornice & cedar ceiling header
    ctx.fillStyle = '#1b110d';
    ctx.fillRect(0, 0, width, winTop);
    ctx.fillStyle = '#3b261e';
    ctx.fillRect(0, winTop - 22, width, 22);
    ctx.fillStyle = 'rgba(226, 178, 120, 0.3)';
    ctx.fillRect(0, winTop - 22, width, 2);
    drawGrecaBand(ctx, -40, winTop - 16, width + 80, 12, 'rgba(222, 162, 98, 0.32)');

    const bayW = 360;
    const baseBayIdx = Math.floor((camX * 0.45) / bayW) - 1;
    const bp = -(camX * 0.45) % bayW;
    const startOffset = bp > 0 ? bp - bayW : bp;

    for (let b = 0; startOffset + b * bayW < width + bayW; b++) {
      const bayIdx = baseBayIdx + b;
      const x = startOffset + b * bayW;
      const isWindowBay = ((bayIdx % 2) + 2) % 2 === 0;

      if (!isWindowBay) {
        // Bay Type A: Warm Mesoamerican terracotta-stucco wall with recessed talud-tablero niche, circular stone glyph & woven crimson tapestry
        const plaster = ctx.createLinearGradient(0, winTop, 0, dadoTop);
        plaster.addColorStop(0, '#30221c');
        plaster.addColorStop(0.5, '#422e25');
        plaster.addColorStop(1, '#291d18');
        ctx.fillStyle = plaster;
        ctx.fillRect(x, winTop, bayW, dadoTop - winTop);

        // Recessed Mesoamerican basalt talud-tablero relief panel
        const nx = x + 44;
        const ny = winTop + 30;
        const nw = bayW - 88;
        const nh = Math.max(120, dadoTop - ny - 22);
        ctx.fillStyle = '#241a18';
        ctx.strokeStyle = 'rgba(214, 152, 92, 0.42)';
        ctx.lineWidth = 2.4;
        ctx.fillRect(nx, ny, nw, nh);
        ctx.strokeRect(nx, ny, nw, nh);
        drawGrecaBand(ctx, nx + 10, ny + 8, nw - 20, 14, 'rgba(222, 162, 98, 0.3)');
        drawGrecaBand(ctx, nx + 10, ny + nh - 22, nw - 20, 14, 'rgba(134, 206, 184, 0.24)');

        // Centered Mesoamerican carved basalt & jade circular medallion inside the niche
        const mcx = nx + nw * 0.5;
        const mcy = ny + nh * 0.48;
        ctx.fillStyle = '#1b2626';
        ctx.beginPath();
        ctx.arc(mcx, mcy, 38, 0, Math.PI * 2);
        ctx.fill();
        drawCircularRingMotif(ctx, mcx, mcy, 40, 'rgba(222, 164, 98, 0.56)', 2);
        drawCircularRingMotif(ctx, mcx, mcy, 24, 'rgba(136, 214, 192, 0.45)', 1.5);

        // Woven Mesoamerican crimson-and-ochre bath tapestry hanging beside the relief
        const tx = x + bayW - 62;
        const ty = ny + 26;
        ctx.fillStyle = '#7e1e2b';
        ctx.strokeStyle = '#c89258';
        ctx.lineWidth = 1.4;
        ctx.fillRect(tx, ty, 30, 86);
        ctx.strokeRect(tx, ty, 30, 86);
        ctx.fillStyle = '#d89a56';
        ctx.fillRect(tx + 5, ty + 14, 20, 4);
        ctx.fillRect(tx + 5, ty + 68, 20, 4);
        ctx.fillStyle = '#6ec4b2';
        ctx.beginPath();
        ctx.moveTo(tx + 15, ty + 30);
        ctx.lineTo(tx + 23, ty + 43);
        ctx.lineTo(tx + 15, ty + 56);
        ctx.lineTo(tx + 7, ty + 43);
        ctx.closePath();
        ctx.fill();
      } else {
        // Bay Type B: Warm terracotta-limestone wall pierced by a circular Mesoamerican carved stone window overlooking the bamboo ravine
        const cx = x + bayW * 0.5;
        const cy = winTop + winH * 0.44;
        const wr = Math.min(bayW * 0.34, winH * 0.35);

        const plaster = ctx.createLinearGradient(0, winTop, 0, dadoTop);
        plaster.addColorStop(0, '#32241d');
        plaster.addColorStop(0.5, '#463228');
        plaster.addColorStop(1, '#2b1e19');
        ctx.fillStyle = plaster;
        ctx.beginPath();
        ctx.rect(x, winTop, bayW, dadoTop - winTop);
        ctx.arc(cx, cy, wr, 0, Math.PI * 2, true);
        ctx.fill('evenodd');

        // Subtle stone & bamboo frame bars across the circular opening
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, wr, 0, Math.PI * 2);
        ctx.clip();
        ctx.strokeStyle = 'rgba(46, 34, 28, 0.72)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx - wr, cy + wr * 0.3);
        ctx.lineTo(cx + wr, cy + wr * 0.3);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(72, 108, 78, 0.55)';
        ctx.lineWidth = 2.6;
        for (const vx of [-wr * 0.42, wr * 0.42]) {
          ctx.beginPath();
          ctx.moveTo(cx + vx, cy - wr);
          ctx.lineTo(cx + vx, cy + wr);
          ctx.stroke();
        }
        ctx.restore();

        // Thick Mesoamerican carved stone & copper ring surround matching the circular bathhouse doorway
        ctx.strokeStyle = '#3a2b28';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(cx, cy, wr + 2, 0, Math.PI * 2);
        ctx.stroke();
        drawCircularRingMotif(ctx, cx, cy, wr + 9, 'rgba(218, 158, 94, 0.62)', 1.8);
      }
    }

    // Lower wall below windows: carved volcanic bathstone blocks & Mesoamerican greca dado with light bamboo inlay trim
    const stoneDado = ctx.createLinearGradient(0, dadoTop, 0, height);
    stoneDado.addColorStop(0, '#2c2524');
    stoneDado.addColorStop(0.32, '#212928');
    stoneDado.addColorStop(1, '#141918');
    ctx.fillStyle = stoneDado;
    ctx.fillRect(0, dadoTop, width, height - dadoTop);

    // Ashlar limestone joints & jade-inlaid Mesoamerican greca band
    const blockStep = 64;
    const blockShift = -(camX * 0.45) % blockStep;
    ctx.strokeStyle = 'rgba(14, 12, 12, 0.55)';
    ctx.lineWidth = 2;
    for (let sx = blockShift - blockStep; sx < width + blockStep; sx += blockStep) {
      ctx.beginPath();
      ctx.moveTo(sx, dadoTop + 34);
      ctx.lineTo(sx, height);
      ctx.stroke();
    }
    ctx.fillStyle = '#5a3825';
    ctx.fillRect(0, dadoTop - 4, width, 11);
    ctx.fillStyle = 'rgba(242, 198, 142, 0.34)';
    ctx.fillRect(0, dadoTop - 4, width, 2);
    ctx.fillStyle = '#243434';
    ctx.fillRect(0, dadoTop + 7, width, 28);
    drawGrecaBand(ctx, -40, dadoTop + 14, width + 80, 14, 'rgba(214, 158, 96, 0.36)');

    // Foreground carved cedar-and-stone pilasters & suspended Mesoamerican copper censers
    for (let b = 0; startOffset + b * bayW < width + bayW; b++) {
      const x = startOffset + b * bayW;
      const pg = ctx.createLinearGradient(x - 20, 0, x + 20, 0);
      pg.addColorStop(0, '#180f0c');
      pg.addColorStop(0.35, '#462d22');
      pg.addColorStop(0.7, '#301e17');
      pg.addColorStop(1, '#140c0a');
      ctx.fillStyle = pg;
      ctx.fillRect(x - 20, 0, 40, height);
      // Carved stone-and-bamboo column inlay
      ctx.fillStyle = 'rgba(196, 140, 86, 0.34)';
      ctx.fillRect(x - 4, winTop, 8, dadoTop - winTop);
      ctx.fillStyle = 'rgba(104, 166, 128, 0.3)';
      ctx.fillRect(x - 1, winTop + 14, 2, Math.max(40, dadoTop - winTop - 28));
      ctx.fillStyle = 'rgba(224, 168, 108, 0.34)';
      ctx.fillRect(x - 18, winTop - 4, 36, 6);

      // Suspended Mesoamerican copper-and-jade censer sconce near top of each bay
      const lx = x + bayW * 0.5;
      const ly = winTop + 26 + Math.sin(time * 1.4 + x * 0.02) * 1.8;
      ctx.strokeStyle = '#1b110d';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(lx, winTop - 4);
      ctx.lineTo(lx, ly - 10);
      ctx.stroke();
      const lGlow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 62);
      lGlow.addColorStop(0, 'rgba(255, 206, 134, 0.36)');
      lGlow.addColorStop(1, 'rgba(255, 180, 96, 0)');
      ctx.fillStyle = lGlow;
      ctx.beginPath();
      ctx.arc(lx, ly, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c47b46';
      ctx.strokeStyle = '#3a2216';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(lx - 11, ly - 4);
      ctx.lineTo(lx + 11, ly - 4);
      ctx.lineTo(lx + 7, ly + 8);
      ctx.lineTo(lx - 7, ly + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd590';
      ctx.beginPath();
      ctx.arc(lx, ly - 7, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Drifting warm indoor steam ribbons
    ctx.save();
    for (let i = 0; i < 8; i++) {
      const sx = (((i * 230 + Math.sin(time * 0.55 + i) * 34 - camX * 0.3) % (width + 180)) + width + 180) % (width + 180) - 90;
      const sy = winBot + 40 - ((time * (14 + (i % 3) * 5) + i * 70) % 260);
      const sg = ctx.createRadialGradient(sx, sy, 8, sx, sy, 84);
      sg.addColorStop(0, 'rgba(244, 240, 232, 0.14)');
      sg.addColorStop(1, 'rgba(244, 240, 232, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 88, 36, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (biome === 'mistSanctuary') {
    // ── Exact 3D MistFleaIntroScene Sanctuary Backdrop: abyssal #040b08 void, #111a17 stone columns & swirling #3ce88a emerald mist ──
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#040b08');
    bg.addColorStop(0.45, '#05110c');
    bg.addColorStop(0.84, '#081a13');
    bg.addColorStop(1, '#05100c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Emerald sanctuary point-light bloom matching 3D mistLight (0x3ce88a) over the central dais
    const camCenter = camX + width * 0.5;
    const auraX = width * 0.5 + (980 - camCenter) * 0.78;
    const auraY = Math.min(height * 0.72, floorY - 120);
    const sanctuaryGlow = ctx.createRadialGradient(auraX, auraY, 24, auraX, auraY, width * 0.56);
    sanctuaryGlow.addColorStop(0, `rgba(60, 232, 138, ${0.18 + Math.sin(time * 1.8) * 0.03})`);
    sanctuaryGlow.addColorStop(0.48, 'rgba(27, 88, 56, 0.11)');
    sanctuaryGlow.addColorStop(1, 'rgba(4, 11, 8, 0)');
    ctx.fillStyle = sanctuaryGlow;
    ctx.fillRect(0, 0, width, height);

    // Far sanctuary depth fog & distant stone columns (0.2x parallax)
    const farSpan = 360;
    const farOff = -((camX * 0.2) % farSpan);
    for (let x = farOff - farSpan; x < width + farSpan; x += farSpan) {
      const colW = 48;
      const cg = ctx.createLinearGradient(x - colW * 0.5, 0, x + colW * 0.5, 0);
      cg.addColorStop(0, '#050c09');
      cg.addColorStop(0.45, '#0b1611');
      cg.addColorStop(1, '#050b08');
      ctx.fillStyle = cg;
      ctx.fillRect(x - colW * 0.5, farCeil - 20, colW, farG - farCeil + 110);
    }

    // Soft subterranean emerald fog horizon blending seamlessly into the floor behind the 6 columns
    const fogHorizon = ctx.createLinearGradient(0, floorY - 260, 0, floorY + 20);
    fogHorizon.addColorStop(0, 'rgba(5, 17, 12, 0)');
    fogHorizon.addColorStop(0.65, 'rgba(9, 26, 19, 0.48)');
    fogHorizon.addColorStop(1, 'rgba(13, 30, 23, 0.85)');
    ctx.fillStyle = fogHorizon;
    ctx.fillRect(0, floorY - 260, width, 280);

    const colAnchors = [240, 520, 810, 1130, 1420, 1680];
    const baseTop = Math.min(midCeil, floorY - 580);
    const colBottom = floorY + 8;
    for (let i = 0; i < colAnchors.length; i++) {
      const wx = width * 0.5 + (colAnchors[i] - camCenter) * 0.78;
      const colW = i === 0 || i === 5 ? 74 : 62;
      const colH = Math.max(240, colBottom - baseTop);

      // Smooth 3D-matched cylindrical stone pillar (#111a17 with soft emerald rim light)
      const rimDir = wx < auraX ? 1 : -1;
      const pg = ctx.createLinearGradient(wx - colW * 0.5, 0, wx + colW * 0.5, 0);
      pg.addColorStop(0, '#09100d');
      pg.addColorStop(0.36, '#111a17');
      pg.addColorStop(0.68, '#16241e');
      pg.addColorStop(1, '#09110e');
      ctx.fillStyle = pg;
      ctx.fillRect(wx - colW * 0.5, baseTop, colW, colH);

      // Subtle stepped stone plinth base grounded in floor mist
      ctx.fillStyle = '#13221b';
      ctx.fillRect(wx - colW * 0.58, colBottom - 18, colW * 1.16, 18);

      // Emerald rim highlight facing the glowing mist sanctuary center (matches 3D rim light 0x52ffa1)
      const rimX = rimDir > 0 ? wx + colW * 0.5 - 2 : wx - colW * 0.5;
      ctx.fillStyle = 'rgba(82, 255, 161, 0.2)';
      ctx.fillRect(rimX, baseTop + 10, 2, colH - 18);
    }

    // Soft swirling emerald mist wisps along the sanctuary floor & midair (matching 3D createSoftMistTexture)
    const floorMist = ctx.createLinearGradient(0, floorY - 125, 0, floorY + 12);
    floorMist.addColorStop(0, 'rgba(60, 232, 138, 0)');
    floorMist.addColorStop(0.65, 'rgba(54, 218, 128, 0.11)');
    floorMist.addColorStop(1, 'rgba(82, 255, 161, 0.18)');
    ctx.fillStyle = floorMist;
    ctx.fillRect(0, floorY - 125, width, 137);

    ctx.save();
    for (let i = 0; i < 16; i++) {
      const mx =
        (((i * 193 + Math.sin(time * 0.72 + i * 1.3) * 44 - camX * 0.35) % (width + 160)) + width + 160) %
          (width + 160) -
        80;
      const my = floorY - 22 - ((i * 37 + Math.sin(time * 0.9 + i) * 18) % 210);
      const r = 34 + (i % 4) * 14;
      const mg = ctx.createRadialGradient(mx, my, 2, mx, my, r);
      const a = 0.08 + Math.sin(time * 1.8 + i) * 0.035;
      mg.addColorStop(0, `rgba(135, 255, 186, ${a})`);
      mg.addColorStop(0.55, `rgba(54, 218, 128, ${a * 0.45})`);
      mg.addColorStop(1, 'rgba(14, 72, 42, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.ellipse(mx, my, r * 1.25, r * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}
