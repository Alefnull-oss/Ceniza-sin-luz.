import { ArtTextureLibrary, fbm } from '../artTextures';
import type { PickupItem, PropDeco } from '../types';
import { drawFungalWatcherEyes, drawSeedOfLife, drawSpecialProp, type WatchTarget } from './fungalRenderer';
import { drawTowerProp } from './towerRenderer';
import { drawTownProp } from './townRenderer';
import type { DrawGlowFn, RenderState } from './types';

export { drawFungalWatcherEyes };

export function drawProp(
  ctx: CanvasRenderingContext2D,
  prop: PropDeco,
  time: number,
  truth: number,
  art: ArtTextureLibrary,
  drawGlow: DrawGlowFn,
  playerLook?: WatchTarget
): void {
  const s = prop.scale ?? 1;
  ctx.save();
  ctx.translate(prop.x, prop.y);
  if (prop.flip) ctx.scale(-s, s);
  else ctx.scale(s, s);

  const baked = art.getBakedProp(prop.kind);
  if (baked) {
    ctx.drawImage(baked.canvas, -baked.anchorX, -baked.anchorY);
    ctx.restore();
    return;
  }

  if (prop.kind === 'banner') {
    ctx.strokeStyle = '#3f4356';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -148);
    ctx.stroke();
    ctx.fillStyle = '#8b92a8';
    ctx.beginPath();
    ctx.moveTo(0, -162);
    ctx.lineTo(5, -146);
    ctx.lineTo(-5, -146);
    ctx.closePath();
    ctx.fill();

    const wind = fbm(art.noise, prop.x * 0.01, time * 0.9, 2);
    const sway = 10 + wind * 26;
    const g = ctx.createLinearGradient(0, -142, 42 + sway, -44);
    g.addColorStop(0, '#781922');
    g.addColorStop(0.55, '#4b1119');
    g.addColorStop(1, '#22090d');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -140);
    ctx.quadraticCurveTo(22 + sway * 0.4, -134, 44 + sway, -118);
    ctx.lineTo(36 + sway * 1.18, -82);
    ctx.lineTo(42 + sway * 1.35, -48);
    ctx.lineTo(22 + sway * 0.9, -68);
    ctx.lineTo(12 + sway * 0.55, -52);
    ctx.lineTo(0, -78);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(216,154,86,0.44)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(239,231,214,0.34)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(15 + sway * 0.28, -104, 6, 3.5, 0.1, 0, Math.PI * 2);
    ctx.stroke();
  } else if (prop.kind === 'cocoon') {
    ctx.strokeStyle = 'rgba(220,218,210,0.28)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -250);
    ctx.lineTo(0, -28);
    ctx.stroke();
    const sway = Math.sin(time * 1.1 + prop.x * 0.03) * 4.5;
    ctx.translate(sway, 0);
    drawGlow(ctx, 'amber', 0, 0, 34, 0.14 + Math.sin(time * 2 + prop.x) * 0.05);
    const cg = ctx.createRadialGradient(-4, -8, 2, 0, 0, 28);
    cg.addColorStop(0, '#3e3d4c');
    cg.addColorStop(1, '#191a24');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(0, 0, 19, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(239,231,214,0.3)';
    ctx.lineWidth = 1;
    for (let i = -20; i <= 20; i += 8) {
      ctx.beginPath();
      ctx.moveTo(-15, i);
      ctx.quadraticCurveTo(0, i + 6, 15, i + 2);
      ctx.stroke();
    }
  } else if (prop.kind === 'webStrand') {
    const sway = Math.sin(time * 0.7 + prop.x * 0.01) * 9;
    ctx.strokeStyle = 'rgba(232,226,214,0.16)';
    ctx.lineWidth = 0.95;
    for (let row = 0; row < 5; row++) {
      const y0 = -380 + row * 68;
      ctx.beginPath();
      ctx.moveTo(-132, y0);
      ctx.quadraticCurveTo(sway, y0 + 62 + row * 12, 132, y0 + 20);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(232,226,214,0.11)';
    ctx.beginPath();
    ctx.moveTo(-132, -380);
    ctx.quadraticCurveTo(-20, -140, -60, 0);
    ctx.moveTo(132, -360);
    ctx.quadraticCurveTo(22, -135, 64, 0);
    ctx.stroke();
  } else if (prop.kind === 'hangingEye') {
    const sway = Math.sin(time * 0.9 + prop.x * 0.01) * 9;
    ctx.strokeStyle = `rgba(239,231,214,${0.22 + truth * 0.06})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(0, -210);
    ctx.lineTo(sway, 0);
    ctx.stroke();

    const blink = Math.sin(time * 0.7 + prop.x * 0.025) > 0.92 ? 0.16 : 1;
    drawGlow(ctx, 'ivory', sway, 0, 42, 0.52);

    ctx.save();
    ctx.translate(sway, 0);
    ctx.scale(1, blink);
    ctx.fillStyle = '#efe7d6';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d89a56';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.fillStyle = '#090a10';
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.2, 5.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (
    prop.kind === 'lanternPost' ||
    prop.kind === 'signpost' ||
    prop.kind === 'marketStall' ||
    prop.kind === 'bench' ||
    prop.kind === 'fountain' ||
    prop.kind === 'emptyTable' ||
    prop.kind === 'hangingCage' ||
    prop.kind === 'noticeBoard' ||
    prop.kind === 'broomWall'
  ) {
    drawTownProp(ctx, prop.kind, time, prop.x, drawGlow);
  } else if (drawTowerProp(ctx, prop, time, drawGlow)) {
    // rendered by towerRenderer
  } else {
    drawSpecialProp(ctx, prop, time, drawGlow, playerLook);
  }

  ctx.restore();
}

export function drawExitHints(ctx: CanvasRenderingContext2D, state: RenderState): void {
  for (const exit of state.room.exits) {
    // Do not telegraph secret exits hidden behind an unbroken breakable wall
    const blockedByWall = state.room.breakableWalls.some(
      (w) =>
        !state.brokenWalls.has(w.id) &&
        Math.abs(w.x + w.w * 0.5 - (exit.x + exit.w * 0.5)) < 60 &&
        w.y < exit.y + exit.h &&
        w.y + w.h > exit.y
    );
    if (blockedByWall) continue;

    if (exit.requiresBossDefeated && !state.bossDefeated) {
      ctx.save();
      ctx.fillStyle = 'rgba(239,231,214,0.12)';
      ctx.fillRect(exit.x - 10, exit.y, 18, exit.h);
      ctx.strokeStyle = 'rgba(239,231,214,0.48)';
      ctx.lineWidth = 1.5;
      for (let y = exit.y; y < exit.y + exit.h; y += 20) {
        ctx.beginPath();
        ctx.moveTo(exit.x - 10, y);
        ctx.lineTo(exit.x + 8, y + 18);
        ctx.moveTo(exit.x + 8, y);
        ctx.lineTo(exit.x - 10, y + 18);
        ctx.stroke();
      }
      ctx.restore();
      continue;
    }
    if (exit.requiresTowerBossDefeated && !state.towerBossDefeated) {
      ctx.save();
      ctx.fillStyle = 'rgba(180,206,240,0.14)';
      ctx.fillRect(exit.x, exit.y, exit.w, exit.h);
      ctx.strokeStyle = 'rgba(220,234,255,0.58)';
      ctx.lineWidth = 2;
      ctx.strokeRect(exit.x, exit.y + exit.h - 10, exit.w, 10);
      drawSeedOfLife(ctx, exit.x + exit.w * 0.5, exit.y + exit.h + 24, 15, '#d8e8ff', 1.2, state.time * 0.4, 0.7);
      ctx.restore();
      continue;
    }
    const pulse = 0.24 + Math.sin(state.time * 2.1 + exit.x) * 0.09;
    let g: CanvasGradient;
    if (exit.direction === 'right') {
      g = ctx.createLinearGradient(exit.x + exit.w, 0, exit.x - 74, 0);
    } else if (exit.direction === 'left') {
      g = ctx.createLinearGradient(exit.x, 0, exit.x + 74, 0);
    } else if (exit.direction === 'up') {
      g = ctx.createLinearGradient(0, exit.y, 0, exit.y + 92);
    } else {
      g = ctx.createLinearGradient(0, exit.y + exit.h, 0, exit.y - 80);
    }
    g.addColorStop(0, `rgba(182,208,228,${pulse})`);
    g.addColorStop(1, 'rgba(182,208,228,0)');
    ctx.fillStyle = g;
    ctx.fillRect(exit.x - 36, exit.y - 24, exit.w + 72, exit.h + 48);
  }
}

export function drawPlatforms(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  patterns: ReturnType<ArtTextureLibrary['getPatterns']>
): void {
  for (const p of state.room.platforms) {
    if (p.kind === 'obsidian') {
      ctx.fillStyle = patterns.obsidian ?? '#090a0f';
      ctx.fillRect(p.x, p.y, p.w, p.h);

      if (p.h >= 24 && p.y > 0) {
        const isTown = state.room.biome === 'town';
        ctx.fillStyle = isTown ? '#262b3d' : '#1b1e2c';
        ctx.fillRect(p.x, p.y, p.w, 18);
        ctx.fillStyle = isTown ? '#454c62' : '#34394d';
        ctx.fillRect(p.x, p.y, p.w, 6);
        ctx.fillStyle = isTown ? '#c4c7d0' : '#b4bccf';
        ctx.fillRect(p.x, p.y, p.w, 2);

        if (isTown) {
          ctx.strokeStyle = 'rgba(10, 12, 18, 0.45)';
          ctx.lineWidth = 1.4;
          for (let sx = p.x + 12; sx < p.x + p.w - 12; sx += 38) {
            ctx.beginPath();
            ctx.moveTo(sx, p.y + 2);
            ctx.lineTo(sx, p.y + 18);
            ctx.stroke();
          }
        }

        ctx.fillStyle = '#53586e';
        for (let sx = p.x + 24; sx < p.x + p.w - 24; sx += 76) {
          const h = 3 + ((sx * 13) % 5);
          ctx.beginPath();
          ctx.ellipse(sx, p.y + 1, h * 1.9, h * 0.55, 0, Math.PI, 0);
          ctx.fill();
          if ((sx + p.y) % 3 === 0) {
            const sw = Math.sin(state.time * 2.1 + sx * 0.03) * 3;
            ctx.strokeStyle = 'rgba(154,148,140,0.42)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(sx + 6, p.y);
            ctx.quadraticCurveTo(sx + 6 + sw * 0.6, p.y - 8, sx + 8 + sw, p.y - 16);
            ctx.stroke();
          }
        }
      }
    } else if (p.kind === 'basalt') {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.w, p.y);
      ctx.lineTo(p.x + p.w - 3, p.y + p.h * 0.66);
      ctx.lineTo(p.x + p.w * 0.78, p.y + p.h + 13);
      ctx.lineTo(p.x + p.w * 0.52, p.y + p.h + 5);
      ctx.lineTo(p.x + p.w * 0.25, p.y + p.h + 16);
      ctx.lineTo(p.x + 4, p.y + p.h * 0.72);
      ctx.closePath();
      ctx.fillStyle = patterns.basalt ?? '#1b1d28';
      ctx.fill();

      const ug = ctx.createLinearGradient(0, p.y, 0, p.y + p.h + 14);
      ug.addColorStop(0, 'rgba(0,0,0,0)');
      ug.addColorStop(1, 'rgba(4,4,8,0.68)');
      ctx.fillStyle = ug;
      ctx.fill();

      ctx.strokeStyle = '#3f455b';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#68708a';
      ctx.fillRect(p.x + 1, p.y, p.w - 2, 5);
      ctx.fillStyle = '#dfe5f4';
      ctx.fillRect(p.x + 2, p.y, p.w - 4, 1.8);
      ctx.restore();
    } else if (p.kind === 'bone') {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.w, p.y);
      ctx.lineTo(p.x + p.w - 6, p.y + p.h + 7);
      ctx.lineTo(p.x + p.w * 0.5, p.y + p.h + 2);
      ctx.lineTo(p.x + 6, p.y + p.h + 9);
      ctx.closePath();
      ctx.fillStyle = patterns.bone ?? '#2e292b';
      ctx.fill();
      ctx.strokeStyle = 'rgba(239,231,214,0.34)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#d3c8b6';
      ctx.fillRect(p.x, p.y, p.w, 5);
      ctx.fillStyle = '#f5eee0';
      ctx.fillRect(p.x, p.y, p.w, 1.8);
      ctx.restore();
    } else if (p.kind === 'silk') {
      ctx.strokeStyle = 'rgba(239,231,214,0.28)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(p.x + 10, p.y);
      ctx.lineTo(p.x + 10, p.y - 52);
      ctx.moveTo(p.x + p.w - 10, p.y);
      ctx.lineTo(p.x + p.w - 10, p.y - 52);
      ctx.stroke();
      ctx.fillStyle = 'rgba(220,224,234,0.22)';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo(p.x + p.w / 2, p.y + 11, p.x + p.w, p.y);
      ctx.lineTo(p.x + p.w, p.y + 5);
      ctx.quadraticCurveTo(p.x + p.w / 2, p.y + 15, p.x, p.y + 5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(239,231,214,0.84)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + 2);
      ctx.quadraticCurveTo(p.x + p.w / 2, p.y + 7, p.x + p.w, p.y + 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = patterns.basalt ?? '#24232d';
      ctx.fillRect(p.x, p.y, p.w, p.h);
    }

    // Subtle bone-white cordyceps hyphae creeping along platforms inside secret fungal zones
    if (state.room.biome === 'fungal' && p.y > 0 && p.h >= 20 && p.w >= 120) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 236, 228, 0.42)';
      ctx.lineWidth = 1.3;
      for (let fx = p.x + 36; fx < p.x + p.w - 36; fx += 92) {
        const lean = Math.sin(state.time * 1.3 + fx * 0.04) * 2.5;
        ctx.beginPath();
        ctx.moveTo(fx, p.y + 1);
        ctx.quadraticCurveTo(fx + lean * 0.5, p.y - 8, fx + lean, p.y - 14);
        ctx.stroke();
        ctx.fillStyle = '#f2efe6';
        ctx.beginPath();
        ctx.arc(fx + lean, p.y - 14, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

export function drawBreakableWalls(ctx: CanvasRenderingContext2D, state: RenderState, drawGlow: DrawGlowFn): void {
  for (const wall of state.room.breakableWalls) {
    if (state.brokenWalls.has(wall.id)) continue;
    const dmgRatio = 1 - Math.max(0, wall.hp) / Math.max(1, wall.maxHp);
    const pulse = 0.22 + Math.sin(state.time * 2.4 + wall.x * 0.03) * 0.08 + dmgRatio * 0.2;
    ctx.save();

    // Subtle cool-ash/scarlet depth crevice glow peeking from between collapsed stones
    drawGlow(
      ctx,
      dmgRatio > 0.3 ? 'crimson' : 'ivory',
      wall.x + wall.w / 2,
      wall.y + wall.h / 2,
      Math.max(wall.w, wall.h) * 0.58,
      pulse * 0.45
    );

    // Recessed dark gap cavity behind the rubble pile
    ctx.fillStyle = '#090a10';
    ctx.fillRect(wall.x + 2, wall.y + 2, wall.w - 4, wall.h - 4);

    if (wall.orientation === 'vertical') {
      // Stacked irregular basalt rubble chunks & wedged broken arch stones
      const stones = [
        { ox: 0.12, oy: 0.02, rx: 0.46, ry: 0.15, tilt: -0.18, c: '#232635' },
        { ox: 0.56, oy: 0.1, rx: 0.42, ry: 0.14, tilt: 0.24, c: '#191b27' },
        { ox: 0.2, oy: 0.22, rx: 0.52, ry: 0.16, tilt: 0.14, c: '#2a2d3f' },
        { ox: 0.58, oy: 0.36, rx: 0.48, ry: 0.15, tilt: -0.22, c: '#1e202f' },
        { ox: 0.14, oy: 0.48, rx: 0.54, ry: 0.16, tilt: 0.1, c: '#2d3042' },
        { ox: 0.5, oy: 0.62, rx: 0.5, ry: 0.17, tilt: -0.12, c: '#202230' },
        { ox: 0.18, oy: 0.76, rx: 0.56, ry: 0.18, tilt: 0.2, c: '#2c2f40' },
        { ox: 0.55, oy: 0.89, rx: 0.48, ry: 0.15, tilt: -0.15, c: '#181a24' },
      ];
      // Snapped iron / timber bracing rods protruding through debris
      ctx.strokeStyle = '#5d4a3d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wall.x - 4, wall.y + wall.h * 0.28);
      ctx.lineTo(wall.x + wall.w + 8, wall.y + wall.h * 0.34);
      ctx.moveTo(wall.x + wall.w + 6, wall.y + wall.h * 0.68);
      ctx.lineTo(wall.x - 6, wall.y + wall.h * 0.62);
      ctx.stroke();

      for (let i = 0; i < stones.length; i++) {
        // Hide a stone if heavily damaged to show crumbling progress
        if (dmgRatio >= 0.6 && (i === 2 || i === 5)) continue;
        if (dmgRatio >= 0.3 && i === 4) continue;
        const st = stones[i];
        const sx = wall.x + wall.w * st.ox + (dmgRatio * (i % 2 === 0 ? -2 : 2));
        const sy = wall.y + wall.h * st.oy;
        const sw = Math.max(10, wall.w * st.rx);
        const sh = Math.max(14, wall.h * st.ry);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(st.tilt);
        ctx.fillStyle = st.c;
        ctx.beginPath();
        ctx.moveTo(-sw * 0.7, -sh * 0.4);
        ctx.lineTo(-sw * 0.2, -sh * 0.75);
        ctx.lineTo(sw * 0.68, -sh * 0.45);
        ctx.lineTo(sw * 0.82, sh * 0.22);
        ctx.lineTo(sw * 0.3, sh * 0.75);
        ctx.lineTo(-sw * 0.62, sh * 0.56);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(206, 212, 224, 0.32)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // Moonlit top edge bevel
        ctx.strokeStyle = 'rgba(232, 236, 245, 0.46)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-sw * 0.58, -sh * 0.38);
        ctx.lineTo(-sw * 0.18, -sh * 0.7);
        ctx.lineTo(sw * 0.52, -sh * 0.44);
        ctx.stroke();
        ctx.restore();
      }
      // Small scree mound at the base
      ctx.fillStyle = '#252838';
      ctx.beginPath();
      ctx.moveTo(wall.x - 14, wall.y + wall.h);
      ctx.lineTo(wall.x + wall.w * 0.5, wall.y + wall.h - 22);
      ctx.lineTo(wall.x + wall.w + 18, wall.y + wall.h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(182, 188, 206, 0.28)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Subtle white cordyceps tendrils creeping from behind sealed fungal walls
      if (wall.id.includes('micelio') || wall.id.includes('osario')) {
        ctx.strokeStyle = 'rgba(242, 239, 230, 0.55)';
        ctx.lineWidth = 1.5;
        for (let k = 0; k < 4; k++) {
          const ty = wall.y + wall.h * (0.2 + k * 0.2);
          const sway = Math.sin(state.time * 1.6 + k * 1.4) * 2.5;
          ctx.beginPath();
          ctx.moveTo(wall.x + 6, ty);
          ctx.quadraticCurveTo(wall.x - 10, ty - 6 + sway, wall.x - 16, ty - 14 + sway);
          ctx.stroke();
          ctx.fillStyle = 'rgba(245, 242, 234, 0.8)';
          ctx.beginPath();
          ctx.arc(wall.x - 16, ty - 14 + sway, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      // Horizontal collapsed floor rubble spanning an opening (e.g., Fosa de Sal shaft)
      const count = 7;
      const span = wall.w / count;
      // Snapped support beams across pit
      ctx.strokeStyle = '#534136';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(wall.x - 8, wall.y + wall.h * 0.45);
      ctx.lineTo(wall.x + wall.w * 0.56, wall.y + wall.h * 0.62);
      ctx.moveTo(wall.x + wall.w * 0.42, wall.y + wall.h * 0.52);
      ctx.lineTo(wall.x + wall.w + 8, wall.y + wall.h * 0.38);
      ctx.stroke();

      for (let i = 0; i < count; i++) {
        if (dmgRatio >= 0.6 && (i === 2 || i === 4)) continue;
        if (dmgRatio >= 0.3 && i === 3) continue;
        const bx = wall.x + i * span + span * 0.5;
        const by = wall.y + wall.h * (0.4 + ((i * 19) % 3) * 0.14);
        const rw = span * 0.78;
        const rh = wall.h * (0.44 + ((i * 7) % 2) * 0.18);
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate((i % 2 === 0 ? 1 : -1) * 0.14);
        ctx.fillStyle = i % 2 === 0 ? '#2b2e40' : '#1f2230';
        ctx.beginPath();
        ctx.moveTo(-rw, -rh * 0.5);
        ctx.lineTo(-rw * 0.25, -rh);
        ctx.lineTo(rw * 0.85, -rh * 0.62);
        ctx.lineTo(rw, rh * 0.45);
        ctx.lineTo(rw * 0.22, rh * 0.85);
        ctx.lineTo(-rw * 0.78, rh * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(208, 214, 228, 0.38)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        // Dusty pale top highlight signifying weak crumbling debris
        ctx.strokeStyle = 'rgba(239, 231, 214, 0.54)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-rw * 0.82, -rh * 0.46);
        ctx.lineTo(-rw * 0.2, -rh * 0.92);
        ctx.lineTo(rw * 0.72, -rh * 0.58);
        ctx.stroke();
        ctx.restore();
      }
      // Subtle falling ash wisps drifting downward between rubble cracks
      for (let k = 0; k < 3; k++) {
        const drop = (state.time * 0.9 + k * 0.37) % 1;
        const px = wall.x + wall.w * (0.25 + k * 0.25);
        const py = wall.y + wall.h - 2 + drop * 28;
        ctx.fillStyle = `rgba(218, 212, 200, ${(1 - drop) * 0.45})`;
        ctx.beginPath();
        ctx.arc(px, py, 2.2 - drop, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

export function drawGates(ctx: CanvasRenderingContext2D, state: RenderState): void {
  for (const gate of state.room.gates) {
    const opened = state.openedGates.has(gate.id);
    if (!opened) {
      ctx.fillStyle = '#332c31';
      ctx.fillRect(gate.x, gate.y, gate.w, gate.h);
      ctx.strokeStyle = '#c9bfae';
      ctx.lineWidth = 1.6;
      for (let x = gate.x + 14; x < gate.x + gate.w; x += 26) {
        ctx.beginPath();
        ctx.moveTo(x, gate.y);
        ctx.lineTo(x, gate.y + gate.h);
        ctx.stroke();
      }
    }
    ctx.save();
    ctx.translate(gate.leverX, gate.leverY);
    ctx.fillStyle = '#3e3f4e';
    ctx.fillRect(-11, -8, 22, 8);
    ctx.strokeStyle = opened ? '#a8c7d8' : '#d89a56';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(opened ? 13 : -13, -32);
    ctx.stroke();
    ctx.fillStyle = opened ? '#efe7d6' : '#d89a56';
    ctx.beginPath();
    ctx.arc(opened ? 13 : -13, -32, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawSpikes(ctx: CanvasRenderingContext2D, state: RenderState): void {
  for (const sp of state.room.spikes) {
    const step = 16;
    const count = Math.max(1, Math.floor(sp.w / step));
    for (let i = 0; i < count; i++) {
      const bx = sp.x + i * step;
      ctx.fillStyle = '#191a24';
      ctx.beginPath();
      ctx.moveTo(bx, sp.y + sp.h);
      ctx.lineTo(bx + step * 0.5, sp.y - 3);
      ctx.lineTo(bx + step, sp.y + sp.h);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(220,228,242,0.62)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx + 2, sp.y + sp.h - 2);
      ctx.lineTo(bx + step * 0.5, sp.y - 2);
      ctx.stroke();
    }
  }
}

export function drawLoreTablets(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  art: ArtTextureLibrary,
  drawGlow: DrawGlowFn
): void {
  for (const tab of state.room.loreTablets) {
    const read = state.readTablets.has(tab.id);
    const isBellAltar = tab.kind === 'bellAltar';
    const isStarmakerArtifact =
      tab.kind === 'reliquary' || tab.kind === 'brassLog' || tab.kind === 'starLoom' || isBellAltar;
    ctx.save();
    ctx.translate(tab.x, tab.y);
    const glowAlpha = read ? 0.16 : 0.36 + Math.sin(state.time * 2.4 + tab.x) * 0.1;
    const glowY = tab.kind === 'starLoom' ? -72 : tab.kind === 'reliquary' || isBellAltar ? -70 : -52;
    drawGlow(ctx, read || isBellAltar ? 'silver' : isStarmakerArtifact ? 'ivory' : 'amber', 0, glowY, 76, glowAlpha);

    if (tab.kind === 'bellAltar') {
      // Ornate silver bell-lectern altar with Seed of Life emblem
      ctx.fillStyle = '#252b3b';
      ctx.strokeStyle = read ? '#8b99b2' : '#e6eefc';
      ctx.lineWidth = 1.8;
      ctx.fillRect(-20, -10, 40, 10);
      ctx.strokeRect(-20, -10, 40, 10);
      ctx.fillRect(-6, -66, 12, 56);
      ctx.strokeRect(-6, -66, 12, 56);
      ctx.fillStyle = read ? '#3d465c' : '#d5dfef';
      ctx.beginPath();
      ctx.moveTo(-26, -62);
      ctx.lineTo(-14, -84);
      ctx.lineTo(14, -84);
      ctx.lineTo(26, -62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawSeedOfLife(
        ctx,
        0,
        -73,
        9.5,
        read ? 'rgba(182,206,224,0.34)' : '#ffffff',
        1.1,
        state.time * (read ? 0.1 : 0.32),
        1
      );
      ctx.restore();
      continue;
    }

    const baked = art.getBakedStele(tab.kind, read);
    ctx.drawImage(baked.canvas, -baked.anchorX, -baked.anchorY);

    // Subtle rotating Seed-of-Life aura behind unread/active Starmaker artifacts
    if (tab.kind === 'reliquary' || tab.kind === 'starLoom') {
      drawSeedOfLife(
        ctx,
        0,
        tab.kind === 'starLoom' ? -72 : -74,
        tab.kind === 'starLoom' ? 11 : 7.5,
        read ? 'rgba(182,206,224,0.22)' : 'rgba(248,240,218,0.52)',
        0.95,
        state.time * (read ? 0.08 : 0.28),
        1
      );
    }
    ctx.restore();
  }
}

export function drawBraziers(ctx: CanvasRenderingContext2D, state: RenderState, drawGlow: DrawGlowFn): void {
  for (const b of state.room.braziers) {
    const lit = state.litBraziers.has(b.id);
    ctx.save();
    ctx.translate(b.x, b.y);

    if (lit) {
      const flicker = 0.88 + Math.sin(state.time * 7.8 + b.x) * 0.12;
      drawGlow(ctx, 'amber', 0, -52, 162 * flicker, 0.58);
      drawGlow(ctx, 'crimson', 0, -48, 88 * flicker, 0.28);
    }

    ctx.fillStyle = '#21222d';
    ctx.fillRect(-18, -8, 36, 8);
    ctx.fillRect(-5, -42, 10, 34);
    ctx.strokeStyle = '#6c7084';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-24, -42);
    ctx.lineTo(-14, -26);
    ctx.lineTo(14, -26);
    ctx.lineTo(24, -42);
    ctx.closePath();
    ctx.fillStyle = '#242530';
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#53576b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-18, -26);
    ctx.quadraticCurveTo(0, -14, 18, -26);
    ctx.stroke();

    if (lit) {
      const f = Math.sin(state.time * 10.5 + b.x) * 4.5;
      ctx.fillStyle = '#b4342e';
      ctx.beginPath();
      ctx.moveTo(-15, -40);
      ctx.quadraticCurveTo(-8, -72 + f, 0, -86 + f * 0.5);
      ctx.quadraticCurveTo(10, -68 - f, 15, -40);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#df984b';
      ctx.beginPath();
      ctx.moveTo(-10, -40);
      ctx.quadraticCurveTo(-3, -64 + f * 0.7, 0, -72 + f * 0.4);
      ctx.quadraticCurveTo(6, -58 - f * 0.6, 10, -40);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f5eedc';
      ctx.beginPath();
      ctx.moveTo(-5, -40);
      ctx.quadraticCurveTo(0, -56 - f * 0.4, 5, -40);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawPickup(
  ctx: CanvasRenderingContext2D,
  p: PickupItem,
  time: number,
  drawGlow: DrawGlowFn
): void {
  const bob = Math.sin(time * 2.8 + p.x * 0.02) * 6;
  ctx.save();
  ctx.translate(p.x, p.y + bob);

  const color =
    p.kind === 'dashShrine' || p.kind === 'doubleJumpShrine'
      ? '#a8c7d8'
      : p.kind === 'maskShard'
        ? '#efe7d6'
        : p.kind === 'vesselShard'
          ? '#90c2d8'
          : p.kind === 'nailSeal'
            ? '#e04f56'
            : '#d89a56';

  const r = p.kind.includes('Shrine') ? 62 : 44;
  const glowKey =
    p.kind === 'dashShrine' || p.kind === 'doubleJumpShrine' || p.kind === 'vesselShard'
      ? 'silver'
      : p.kind === 'nailSeal'
        ? 'crimson'
        : p.kind === 'maskShard'
          ? 'ivory'
          : 'amber';
  drawGlow(ctx, glowKey, 0, 0, r, 0.76);

  ctx.save();
  ctx.rotate(time * 0.7);
  ctx.strokeStyle = 'rgba(239,231,214,0.34)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = color;
  ctx.strokeStyle = '#08090e';
  ctx.lineWidth = 2;

  if (p.kind === 'maskShard') {
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#08090e';
    ctx.beginPath();
    ctx.ellipse(-4, -2, 2.5, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(4, -2, 2.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'vesselShard') {
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#efe7d6';
    ctx.beginPath();
    ctx.arc(-3, -4, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'nailSeal') {
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.lineTo(7, -8);
    ctx.lineTo(4, -5);
    ctx.lineTo(9, 2);
    ctx.lineTo(4, 6);
    ctx.lineTo(6, 13);
    ctx.lineTo(0, 20);
    ctx.lineTo(-6, 13);
    ctx.lineTo(-4, 6);
    ctx.lineTo(-9, 2);
    ctx.lineTo(-4, -5);
    ctx.lineTo(-7, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(14, 0);
    ctx.lineTo(0, 19);
    ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#08090e';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawInteractPrompt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  time: number
): void {
  const bob = Math.sin(time * 4.2) * 4;
  ctx.save();
  ctx.translate(x, y - 114 + bob);
  ctx.font = '600 13px "Cinzel", Georgia, serif';
  const text = `[E] ${label}`;
  const m = ctx.measureText(text);
  const pw = m.width + 26;
  ctx.fillStyle = 'rgba(7,8,13,0.88)';
  ctx.strokeStyle = 'rgba(224,162,92,0.68)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-pw / 2, -15, pw, 30, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#efe7d6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}
