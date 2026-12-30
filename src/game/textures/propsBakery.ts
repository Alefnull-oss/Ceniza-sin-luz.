import rough from 'roughjs';
import type { PropDeco } from '../types';
import type { CachedPropCanvas } from './noise';

/** Bakes intricate Rough.js woodcut-engraved architectural props onto offscreen canvases. */
export function bakePropCanvas(kind: PropDeco['kind']): CachedPropCanvas | null {
  let w = 160;
  let h = 280;
  let anchorX = 80;
  let anchorY = 260;

  if (kind === 'ribArch') {
    w = 300;
    h = 300;
    anchorX = 150;
    anchorY = 286;
  } else if (kind === 'pillar') {
    w = 110;
    h = 310;
    anchorX = 55;
    anchorY = 290;
  } else if (kind === 'brokenPillar') {
    w = 110;
    h = 180;
    anchorX = 55;
    anchorY = 160;
  } else if (kind === 'statue') {
    w = 130;
    h = 160;
    anchorX = 65;
    anchorY = 148;
  } else if (kind === 'cairn') {
    w = 90;
    h = 90;
    anchorX = 45;
    anchorY = 80;
  } else if (kind === 'bonePile') {
    w = 130;
    h = 70;
    anchorX = 65;
    anchorY = 60;
  } else {
    return null;
  }

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rc = rough.canvas(c);

  ctx.save();
  ctx.translate(anchorX, anchorY);

  if (kind === 'ribArch') {
    rc.path('M -120 0 Q -86 -225 0 -258 Q 86 -225 120 0 L 98 0 Q 70 -198 0 -226 Q -70 -198 -98 0 Z', {
      seed: 701,
      roughness: 1.8,
      fill: '#1b1c26',
      fillStyle: 'solid',
      stroke: '#3c3e4f',
      strokeWidth: 1.8,
    });
    rc.path('M -112 -4 Q -80 -216 0 -248 Q 80 -216 112 -4', {
      seed: 702,
      roughness: 1.6,
      stroke: 'rgba(239,231,214,0.28)',
      strokeWidth: 2.2,
    });
    rc.path('M -98 -2 Q -68 -198 0 -226 Q 68 -198 98 -2 L 84 -2 Q 58 -182 0 -210 Q -58 -182 -84 -2 Z', {
      seed: 703,
      roughness: 1.4,
      fill: 'rgba(10,11,16,0.75)',
      fillStyle: 'hachure',
      hachureAngle: -42,
      hachureGap: 6,
      stroke: 'rgba(200,192,178,0.16)',
      strokeWidth: 0.8,
    });
    for (let i = -3; i <= 3; i++) {
      const y = -45 - Math.abs(i) * 44;
      const x = i * 24;
      rc.line(x - 10, y - 4, x + 10, y + 6, {
        seed: 710 + i,
        roughness: 1.1,
        stroke: 'rgba(239,231,214,0.16)',
        strokeWidth: 1,
      });
    }
  } else if (kind === 'pillar' || kind === 'brokenPillar') {
    const ph = kind === 'pillar' ? 260 : 126;
    if (kind === 'pillar') {
      rc.rectangle(-20, -ph, 40, ph, {
        seed: 801,
        roughness: 1.3,
        fill: '#141621',
        fillStyle: 'solid',
        stroke: '#3c4154',
        strokeWidth: 1.5,
      });
    } else {
      rc.polygon(
        [
          [-20, 0],
          [-20, -ph],
          [-11, -ph - 12],
          [0, -ph + 6],
          [9, -ph - 18],
          [20, -ph + 2],
          [20, 0],
        ],
        {
          seed: 802,
          roughness: 1.5,
          fill: '#141621',
          fillStyle: 'solid',
          stroke: '#3c4154',
          strokeWidth: 1.5,
        }
      );
    }
    rc.rectangle(1, -ph + 14, 18, ph - 28, {
      seed: 803,
      roughness: 1.1,
      fill: 'rgba(6,7,11,0.68)',
      fillStyle: 'cross-hatch',
      hachureGap: 5,
      stroke: 'none',
    });
    for (const fx of [-12, -4, 4, 12]) {
      rc.line(fx, -ph + 18, fx, -14, {
        seed: 810 + fx,
        roughness: 0.9,
        stroke: fx < 0 ? 'rgba(182,198,218,0.22)' : 'rgba(8,9,14,0.65)',
        strokeWidth: 1,
      });
    }
    rc.rectangle(-28, -16, 56, 16, {
      seed: 820,
      roughness: 1.3,
      fill: '#232635',
      fillStyle: 'solid',
      stroke: '#586078',
      strokeWidth: 1.3,
    });
    if (kind === 'pillar') {
      rc.rectangle(-30, -ph, 60, 16, {
        seed: 821,
        roughness: 1.3,
        fill: '#26293a',
        fillStyle: 'solid',
        stroke: '#727b96',
        strokeWidth: 1.3,
      });
      rc.arc(0, -ph + 8, 22, 14, Math.PI, 0, false, {
        seed: 822,
        roughness: 1,
        stroke: 'rgba(239,231,214,0.24)',
        strokeWidth: 1,
      });
    }
    ctx.strokeStyle = 'rgba(218,224,238,0.34)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-19, -16);
    ctx.lineTo(-19, -ph + 12);
    ctx.stroke();
  } else if (kind === 'statue') {
    rc.path('M -32 0 L -28 -74 Q -18 -114 0 -122 Q 18 -114 28 -74 L 32 0 Z', {
      seed: 901,
      roughness: 1.7,
      fill: '#171923',
      fillStyle: 'solid',
      stroke: '#494e62',
      strokeWidth: 1.6,
    });
    rc.path('M -24 -12 L -14 -72 Q 0 -92 14 -72 L 24 -12 Z', {
      seed: 902,
      roughness: 1.4,
      fill: 'rgba(6,7,11,0.55)',
      fillStyle: 'hachure',
      hachureAngle: 72,
      hachureGap: 6,
      stroke: 'rgba(239,231,214,0.16)',
      strokeWidth: 0.9,
    });
    rc.path('M -18 -56 Q 0 -46 18 -56 L 22 -42 Q 0 -30 -22 -42 Z', {
      seed: 903,
      roughness: 1.3,
      fill: 'rgba(116,28,36,0.55)',
      fillStyle: 'solid',
      stroke: 'rgba(216,154,86,0.28)',
      strokeWidth: 1,
    });
    rc.ellipse(0, -78, 28, 36, {
      seed: 904,
      roughness: 1.2,
      fill: '#5a5a63',
      fillStyle: 'solid',
      stroke: '#9fa2ad',
      strokeWidth: 1.2,
    });
    ctx.fillStyle = '#090a10';
    ctx.beginPath();
    ctx.ellipse(-5, -79, 2.8, 4.8, 0, 0, Math.PI * 2);
    ctx.ellipse(5, -79, 2.8, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,11,16,0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-5, -74);
    ctx.lineTo(-6, -60);
    ctx.moveTo(5, -74);
    ctx.lineTo(6, -60);
    ctx.stroke();
    rc.rectangle(-36, -12, 72, 12, {
      seed: 905,
      roughness: 1.2,
      fill: '#232532',
      fillStyle: 'solid',
      stroke: '#60667a',
      strokeWidth: 1.2,
    });
  } else if (kind === 'cairn') {
    const stones = [
      { w: 46, h: 15, y: -8 },
      { w: 34, h: 13, y: -21 },
      { w: 22, h: 11, y: -33 },
      { w: 12, h: 10, y: -43 },
    ];
    stones.forEach((st, i) => {
      rc.ellipse(0, st.y, st.w, st.h, {
        seed: 950 + i * 7,
        roughness: 1.6,
        fill: i % 2 === 0 ? '#20222f' : '#292c3c',
        fillStyle: 'solid',
        stroke: '#727890',
        strokeWidth: 1.2,
      });
    });
    ctx.strokeStyle = 'rgba(216,154,86,0.52)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-4, -9);
    ctx.lineTo(0, -13);
    ctx.lineTo(4, -9);
    ctx.lineTo(0, -5);
    ctx.closePath();
    ctx.stroke();
  } else if (kind === 'bonePile') {
    for (let i = -2; i <= 2; i++) {
      rc.ellipse(i * 14, -5 - Math.abs(i % 2) * 5, 34, 9, {
        seed: 980 + i * 5,
        roughness: 1.7,
        fill: '#302e35',
        fillStyle: 'solid',
        stroke: '#9a9389',
        strokeWidth: 1,
      });
    }
    rc.ellipse(10, -16, 22, 20, {
      seed: 990,
      roughness: 1.3,
      fill: '#9c9589',
      fillStyle: 'solid',
      stroke: '#dfd5c3',
      strokeWidth: 1.2,
    });
    ctx.fillStyle = '#0b0c12';
    ctx.beginPath();
    ctx.ellipse(6, -16, 2.5, 3.2, 0, 0, Math.PI * 2);
    ctx.ellipse(14, -16, 2.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return { canvas: c, anchorX, anchorY };
}

/** Helper to draw the 7-circle Seed of Life motif onto a canvas context. */
function strokeSeedOfLifeMotif(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  strokeStyle: string,
  lineWidth: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Bakes ornate Rough.js lore steles (blind pilgrims) and Starmaker brass/glass artifacts. */
export function bakeSteleCanvas(
  kind: 'stele' | 'echo' | 'monument' | 'reliquary' | 'brassLog' | 'starLoom' | 'mesoStele',
  read: boolean
): CachedPropCanvas {
  const isLoom = kind === 'starLoom';
  const isReliq = kind === 'reliquary';
  const isBrass = kind === 'brassLog';
  const isMeso = kind === 'mesoStele';
  const h = kind === 'monument' || isLoom ? 138 : isReliq || isMeso ? 112 : 96;
  const w = kind === 'monument' || isLoom ? 84 : isReliq ? 64 : isBrass ? 60 : isMeso ? 54 : 44;
  const cw = w + 48;
  const ch = h + 46;
  const anchorX = cw / 2;
  const anchorY = ch - 14;

  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext('2d');
  if (!ctx) return { canvas: c, anchorX, anchorY };
  const rc = rough.canvas(c);

  ctx.save();
  ctx.translate(anchorX, anchorY);

  if (isReliq) {
    // Starmaker Specimen Reliquary: brass tripod pedestal + cracked bell-jar + preserved spore-flower
    const rim = read ? 'rgba(168,192,210,0.52)' : 'rgba(222,190,130,0.92)';
    const glass = read ? 'rgba(180,204,224,0.10)' : 'rgba(224,236,248,0.18)';

    // Stepped bronze base
    rc.rectangle(-28, -10, 56, 10, {
      seed: 1201,
      roughness: 1.0,
      fill: '#231e1b',
      fillStyle: 'solid',
      stroke: rim,
      strokeWidth: 1.4,
    });
    rc.path('M -20 -10 L -14 -34 L 14 -34 L 20 -10 Z', {
      seed: 1202,
      roughness: 1.0,
      fill: '#2e2722',
      fillStyle: 'solid',
      stroke: rim,
      strokeWidth: 1.3,
    });

    // Brass tray & glass bell-jar housing
    rc.rectangle(-26, -38, 52, 6, {
      seed: 1203,
      roughness: 0.9,
      fill: '#463827',
      fillStyle: 'solid',
      stroke: rim,
      strokeWidth: 1.3,
    });
    rc.path('M -22 -38 L -22 -84 Q -22 -106 0 -106 Q 22 -106 22 -84 L 22 -38 Z', {
      seed: 1204,
      roughness: 0.9,
      fill: glass,
      fillStyle: 'solid',
      stroke: read ? 'rgba(202,216,230,0.38)' : 'rgba(232,240,248,0.72)',
      strokeWidth: 1.4,
    });

    // Inner preserved white star-flower stalk
    ctx.strokeStyle = read ? 'rgba(218,220,214,0.5)' : '#f2efe6';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -39);
    ctx.quadraticCurveTo(-5, -56, 0, -73);
    ctx.stroke();

    // Seed of Life sigil glowing inside the bell-jar
    strokeSeedOfLifeMotif(
      ctx,
      0,
      -74,
      6.5,
      read ? 'rgba(186,204,220,0.45)' : 'rgba(248,242,226,0.92)',
      1.0
    );

    // Finial brass ring at crown
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -110, 4.2, 0, Math.PI * 2);
    ctx.stroke();

    // Thin curved white filament roots spilling down over the base
    ctx.strokeStyle = read ? 'rgba(220,218,210,0.3)' : 'rgba(242,238,228,0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-16, -38);
    ctx.quadraticCurveTo(-24, -22, -20, -4);
    ctx.moveTo(15, -38);
    ctx.quadraticCurveTo(22, -20, 26, -3);
    ctx.stroke();
  } else if (isBrass) {
    // Starmaker Brass Lectern & Pinned Star-Chart Folio
    const rim = read ? 'rgba(168,186,202,0.52)' : 'rgba(226,192,130,0.92)';

    // Heavy iron tripod base
    rc.polygon(
      [
        [-22, 0],
        [-14, -10],
        [14, -10],
        [22, 0],
      ],
      {
        seed: 1221,
        roughness: 1.1,
        fill: '#201c1a',
        fillStyle: 'solid',
        stroke: rim,
        strokeWidth: 1.3,
      }
    );
    // Fluted brass column
    rc.rectangle(-5, -62, 10, 52, {
      seed: 1222,
      roughness: 0.9,
      fill: '#3c3024',
      fillStyle: 'solid',
      stroke: rim,
      strokeWidth: 1.2,
    });
    // Tilted open parchment & brass astrolabe folio
    rc.polygon(
      [
        [-28, -56],
        [-12, -82],
        [28, -74],
        [16, -48],
      ],
      {
        seed: 1223,
        roughness: 0.9,
        fill: '#dfd5c0',
        fillStyle: 'solid',
        stroke: rim,
        strokeWidth: 1.6,
      }
    );
    // Brass spine crease
    ctx.strokeStyle = '#6f5534';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -52);
    ctx.lineTo(8, -78);
    ctx.stroke();
    // Tiny Seed of Life chart diagram on the right page
    strokeSeedOfLifeMotif(
      ctx,
      11,
      -65,
      3.8,
      read ? 'rgba(92,82,66,0.5)' : 'rgba(130,90,46,0.85)',
      0.85
    );
    // Fine ink lines on the left page
    ctx.strokeStyle = 'rgba(42,36,28,0.6)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 3; i++) {
      const oy = -70 + i * 6;
      ctx.beginPath();
      ctx.moveTo(-16 + i * 2, oy);
      ctx.lineTo(-4 + i * 2, oy + 2);
      ctx.stroke();
    }
    // Small brass armillary arc behind lectern
    ctx.strokeStyle = read ? 'rgba(170,188,204,0.34)' : 'rgba(222,190,130,0.72)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, -76, 18, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  } else if (isLoom) {
    // Starmaker Star-Loom: tall gilded frame with vertical silver threads & central Seed of Life core
    const rim = read ? 'rgba(168,192,210,0.52)' : 'rgba(226,196,136,0.92)';

    // Stepped bronze & obsidian plinth
    rc.rectangle(-36, -12, 72, 12, {
      seed: 1241,
      roughness: 1.0,
      fill: '#1f1b1d',
      fillStyle: 'solid',
      stroke: rim,
      strokeWidth: 1.4,
    });
    // Twin curved harp-like brass uprights forming a loom arch
    rc.path('M -28 -12 Q -38 -68 -20 -116 Q 0 -138 20 -116 Q 38 -68 28 -12 Z', {
      seed: 1242,
      roughness: 0.9,
      fill: 'rgba(14,16,26,0.52)',
      fillStyle: 'solid',
      stroke: rim,
      strokeWidth: 2.0,
    });
    // Crossbars
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-29, -38);
    ctx.lineTo(29, -38);
    ctx.moveTo(-24, -104);
    ctx.lineTo(24, -104);
    ctx.stroke();

    // Taut shimmering silk threads strung vertically across the loom
    ctx.strokeStyle = read ? 'rgba(202,214,226,0.34)' : 'rgba(244,238,224,0.74)';
    ctx.lineWidth = 1.0;
    for (let sx = -18; sx <= 18; sx += 6) {
      ctx.beginPath();
      ctx.moveTo(sx, -104);
      ctx.lineTo(sx, -12);
      ctx.stroke();
    }

    // Floating circular Seed of Life seal suspended in the loom center
    ctx.fillStyle = read ? '#161b26' : '#f2ede0';
    ctx.beginPath();
    ctx.arc(0, -72, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    strokeSeedOfLifeMotif(
      ctx,
      0,
      -72,
      7.4,
      read ? 'rgba(166,188,208,0.58)' : 'rgba(42,36,28,0.88)',
      1.0
    );
  } else if (isMeso) {
    // Mesoamerican carved stepped limestone stele with concentric glyph ring & scarlet/turquoise inlay
    const rim = read ? 'rgba(166, 178, 174, 0.56)' : 'rgba(222, 168, 108, 0.92)';
    rc.rectangle(-30, -12, 60, 12, {
      seed: 1301,
      roughness: 1.1,
      fill: '#2a2729',
      fillStyle: 'solid',
      stroke: rim,
      strokeWidth: 1.4,
    });
    rc.path('M -22 -12 L -20 -96 L -10 -108 L 10 -108 L 20 -96 L 22 -12 Z', {
      seed: 1302,
      roughness: 1.3,
      fill: '#201d21',
      fillStyle: 'solid',
      stroke: rim,
      strokeWidth: 1.6,
    });
    // Recessed Mesoamerican circular sun/hive emblem
    ctx.strokeStyle = read ? 'rgba(168, 194, 188, 0.42)' : '#e6a866';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -72, 12, 0, Math.PI * 2);
    ctx.arc(0, -72, 6.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = read ? 'rgba(128, 160, 156, 0.55)' : '#d9384a';
    ctx.beginPath();
    ctx.arc(0, -72, 3, 0, Math.PI * 2);
    ctx.fill();
    // Stepped fret glyph carvings down the shaft
    ctx.strokeStyle = read ? 'rgba(148, 172, 166, 0.35)' : 'rgba(98, 196, 184, 0.78)';
    ctx.lineWidth = 1.4;
    for (let gy = -46; gy <= -22; gy += 12) {
      ctx.beginPath();
      ctx.moveTo(-12, gy);
      ctx.lineTo(-4, gy);
      ctx.lineTo(-4, gy + 5);
      ctx.lineTo(4, gy + 5);
      ctx.lineTo(4, gy);
      ctx.lineTo(12, gy);
      ctx.stroke();
    }
  } else {
    // Classic blind-pilgrim carved stone stele / echo / monument
    rc.path(
      `M ${-w / 2} 0 L ${-w / 2 + 5} ${-h + 20} Q 0 ${-h - 14} ${w / 2 - 5} ${-h + 20} L ${w / 2} 0 Z`,
      {
        seed: kind === 'monument' ? 1101 : 1102,
        roughness: 1.5,
        fill: '#1b1d28',
        fillStyle: 'solid',
        stroke: read ? 'rgba(138,144,164,0.52)' : 'rgba(239,231,214,0.78)',
        strokeWidth: 1.6,
      }
    );
    rc.path(
      `M ${-w / 2 + 8} -6 L ${-w / 2 + 10} ${-h + 26} Q 0 ${-h + 2} ${w / 2 - 10} ${-h + 26} L ${w / 2 - 8} -6 Z`,
      {
        seed: 1105,
        roughness: 1.2,
        fill: 'rgba(6,7,11,0.55)',
        fillStyle: 'hachure',
        hachureGap: 6,
        stroke: read ? 'rgba(168,199,216,0.22)' : 'rgba(216,154,86,0.42)',
        strokeWidth: 0.9,
      }
    );
    rc.rectangle(-w / 2 - 8, -8, w + 16, 8, {
      seed: 1106,
      roughness: 1.2,
      fill: '#282b3a',
      fillStyle: 'solid',
      stroke: '#6c7288',
      strokeWidth: 1.2,
    });
    ctx.strokeStyle = read ? 'rgba(168,199,216,0.36)' : 'rgba(239,231,214,0.88)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-10, -h + 28);
    ctx.quadraticCurveTo(0, -h + 18, 10, -h + 28);
    ctx.quadraticCurveTo(0, -h + 38, -10, -h + 28);
    ctx.stroke();
    ctx.fillStyle = read ? 'rgba(168,199,216,0.35)' : '#d89a56';
    ctx.beginPath();
    ctx.arc(0, -h + 28, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = read ? 'rgba(168,199,216,0.28)' : 'rgba(168,199,216,0.82)';
    ctx.lineWidth = 1.4;
    const rows = kind === 'monument' ? 5 : 3;
    for (let i = 0; i < rows; i++) {
      const y = -h + 46 + i * 11;
      ctx.beginPath();
      ctx.moveTo(-w * 0.25, y);
      ctx.lineTo(w * (i % 2 === 0 ? 0.26 : 0.14), y);
      ctx.stroke();
    }
  }

  ctx.restore();
  return { canvas: c, anchorX, anchorY };
}
