import type { RenderState } from './types';
import { getSovereignSphere } from '../sovereignGeom';

export class DynamicLightingPass {
  private cachedVignette: { w: number; h: number; lowHp: boolean; grad: CanvasGradient } | null = null;
  private lightCanvas: HTMLCanvasElement | null = null;
  private lightCtx: CanvasRenderingContext2D | null = null;

  public drawDynamicLighting(ctx: CanvasRenderingContext2D, w: number, h: number, state: RenderState): void {
    const lw = Math.max(160, Math.round(w * 0.25));
    const lh = Math.max(90, Math.round(h * 0.25));
    if (!this.lightCanvas || this.lightCanvas.width !== lw || this.lightCanvas.height !== lh) {
      this.lightCanvas = document.createElement('canvas');
      this.lightCanvas.width = lw;
      this.lightCanvas.height = lh;
      this.lightCtx = this.lightCanvas.getContext('2d');
    }
    const lctx = this.lightCtx;
    if (!lctx || !this.lightCanvas) return;

    const sx = lw / w;
    const sy = lh / h;

    const isDeadDome = state.room.id === 'atalaya_cupula' && Boolean(state.domeWatcherKilled);
    const postWatcherDark =
      Boolean(state.domeWatcherKilled) &&
      (state.room.biome === 'tower' ||
        state.room.biome === 'sky' ||
        state.room.biome === 'sanctuary' ||
        state.room.biome === 'desert' ||
        state.room.biome === 'ruins' ||
        state.room.biome === 'ribs');
    const baseGloom =
      state.room.biome === 'depths'
        ? 0.34
        : state.room.biome === 'crimsonCaves'
          ? 0.3
          : state.room.biome === 'nest'
            ? 0.28
            : state.room.biome === 'tower' || state.room.biome === 'cenote'
              ? 0.22
              : state.room.biome === 'antCity' || state.room.biome === 'moonCommune' || state.room.biome === 'moonObservatory'
                ? 0.2
                : state.room.biome === 'bathhouse'
                  ? 0.14
                  : state.room.biome === 'bambooCity'
                    ? 0.08
                    : state.room.biome === 'bambooForest'
                      ? 0.12
                      : state.room.biome === 'mistSanctuary'
                        ? 0.24
                        : state.room.biome === 'saltFlats'
                          ? 0.07
                          : 0.16;
    const gloom = isDeadDome ? 0.38 : postWatcherDark ? Math.max(baseGloom, 0.31) : baseGloom;
    lctx.globalCompositeOperation = 'source-over';
    lctx.fillStyle = `rgb(${Math.round(255 - gloom * 160)},${Math.round(255 - gloom * 165)},${Math.round(255 - gloom * 135)})`;
    lctx.fillRect(0, 0, lw, lh);

    lctx.globalCompositeOperation = 'lighter';
    const addLight = (wx: number, wy: number, radius: number, color: string) => {
      const px = (wx - state.cameraX) * sx;
      const py = (wy - state.cameraY) * sy;
      const r = radius * sx;
      const g = lctx.createRadialGradient(px, py, 1, px, py, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.fillRect(px - r, py - r, r * 2, r * 2);
    };

    addLight(
      state.player.x + state.player.w / 2,
      state.player.y + 20,
      isDeadDome ? 220 : postWatcherDark ? 235 : 260,
      isDeadDome || postWatcherDark ? 'rgba(182,202,226,0.34)' : 'rgba(255,212,200,0.48)'
    );
    for (const b of state.room.braziers) {
      if (state.litBraziers.has(b.id)) {
        const flick = 1 + Math.sin(state.time * 8 + b.x) * 0.08;
        addLight(b.x, b.y - 46, 360 * flick, 'rgba(255,198,132,0.85)');
      }
    }
    for (const p of state.room.pickups) {
      if (!state.collectedPickups.has(p.id)) {
        addLight(p.x, p.y, 190, 'rgba(210,224,255,0.52)');
      }
    }
    for (const h of state.room.houses ?? []) {
      if (h.variant === 'cathedral') {
        const pulse = 1 + Math.sin(state.time * 1.45) * 0.06;
        addLight(h.x + h.w * 0.5, h.y - h.h * 0.62, 540 * pulse, 'rgba(255,204,126,0.72)');
      } else if (h.hasWarmLight) {
        const flick = 1 + Math.sin(state.time * 5 + h.x) * 0.06;
        addLight(h.x + h.w * 0.5, h.y - h.h * 0.4, 290 * flick, 'rgba(255,186,112,0.52)');
      }
    }
    for (const n of state.room.npcs ?? []) {
      if (n.special) {
        if (n.visual === 'towerMadman' && state.domeWatcherKilled) continue;
        addLight(n.x, n.y - 62, 230, state.starmakerChoice === 'yes' ? 'rgba(180,76,82,0.28)' : 'rgba(210,224,250,0.52)');
      } else if (n.visual === 'firstPilgrim') {
        addLight(n.x, n.y - 62, 210, 'rgba(255,196,120,0.46)');
      } else if (n.visual === 'moonEngineer') {
        addLight(n.x, n.y - 66, 240, 'rgba(214,226,244,0.5)');
      }
    }
    if (state.room.biome === 'fungal') {
      for (const prop of state.room.props) {
        if (prop.kind === 'cordycepsHusk' || prop.kind === 'brokenIncubator') {
          const pulse = 0.92 + Math.sin(state.time * 1.8 + prop.x * 0.02) * 0.08;
          addLight(prop.x, prop.y - 68, 230 * pulse, 'rgba(232,236,246,0.44)');
        } else if (prop.kind === 'hangingCordyceps') {
          const pulse = 0.9 + Math.sin(state.time * 1.5 + prop.x * 0.03) * 0.1;
          addLight(prop.x, prop.y + 38, 210 * pulse, 'rgba(236,240,248,0.42)');
        }
      }
    }
    if (state.room.biome === 'tower') {
      for (const bell of state.room.bells ?? []) {
        const rt = state.bellStates?.[bell.id];
        const ringBoost = rt && rt.ringTimer > 0 ? 1.55 : 1.0;
        addLight(bell.x, bell.y, 240 * ringBoost, 'rgba(208,226,255,0.62)');
      }
      for (const prop of state.room.props) {
        if (prop.kind === 'seedRoseWindow') {
          addLight(prop.x, prop.y, 440, 'rgba(202,220,250,0.52)');
        }
      }
    }
    if (
      state.room.biome === 'crimsonCaves' ||
      state.room.biome === 'cenote' ||
      state.room.biome === 'antCity' ||
      state.room.biome === 'moonCommune' ||
      state.room.biome === 'moonObservatory' ||
      state.room.biome === 'bathhouse'
    ) {
      const isBath = state.room.biome === 'bathhouse';
      for (const wz of state.room.waterZones ?? []) {
        if (wz.kind === 'cenote') {
          addLight(
            wz.x + wz.w * 0.5,
            wz.y + 40,
            isBath ? 560 : 480,
            isBath ? 'rgba(132,232,208,0.52)' : 'rgba(116,228,224,0.44)'
          );
          if (isBath) {
            addLight(wz.x + wz.w * 0.25, wz.y - 60, 340, 'rgba(255,198,136,0.42)');
            addLight(wz.x + wz.w * 0.75, wz.y - 60, 340, 'rgba(255,198,136,0.42)');
          }
        }
      }
      for (const prop of state.room.props) {
        if (prop.kind === 'crimsonCrystal' || prop.kind === 'crimsonVein') {
          addLight(prop.x, prop.y - 34, 185, 'rgba(232,54,74,0.46)');
        } else if (prop.kind === 'antBrazier') {
          addLight(prop.x, prop.y - 52, 230, 'rgba(255,168,94,0.56)');
        } else if (prop.kind === 'circularArch') {
          addLight(prop.x, prop.y - 72, 210, 'rgba(238,156,96,0.34)');
        } else if (prop.kind === 'moonProjector') {
          const pulse = 1 + Math.sin(state.time * 1.6) * 0.05;
          addLight(prop.x, prop.y - 140, 330 * pulse, 'rgba(226,236,248,0.6)');
          addLight(prop.x, prop.y - 20, 200, 'rgba(200,216,236,0.3)');
        } else if (prop.kind === 'moonBanner') {
          addLight(prop.x, prop.y - 86, 120, 'rgba(226,236,248,0.3)');
        } else if (prop.kind === 'brokenMoonProjector' && !state.moonChoirDefeated && !(state.boss?.kind === 'moonChoir' && state.boss.defeated)) {
          addLight(prop.x, prop.y - 128, 360, 'rgba(182,226,255,0.58)');
          addLight(prop.x, prop.y - 48, 220, 'rgba(255,176,98,0.28)');
        } else if (prop.kind === 'condenserColumn') {
          const pulse = 0.92 + Math.sin(state.time * 2.4 + prop.x * 0.03) * 0.08;
          addLight(prop.x, prop.y - 86, 150 * pulse, 'rgba(138,214,255,0.36)');
          addLight(prop.x, prop.y - 52, 150, 'rgba(255,174,104,0.22)');
        } else if (prop.kind === 'draftingTable') {
          addLight(prop.x, prop.y - 68, 250, 'rgba(255,204,132,0.52)');
          addLight(prop.x + 18, prop.y - 52, 150, 'rgba(142,216,255,0.3)');
        } else if (prop.kind === 'brassAstrolabe') {
          addLight(prop.x, prop.y - 98, 240, 'rgba(232,188,118,0.44)');
          addLight(prop.x, prop.y - 98, 145, 'rgba(148,210,246,0.36)');
        } else if (prop.kind === 'relayDish') {
          const pulse = 0.9 + Math.sin(state.time * 1.9 + prop.x * 0.02) * 0.1;
          addLight(prop.x, prop.y - 92, 140 * pulse, 'rgba(200,220,244,0.24)');
        } else if (prop.kind === 'tubeLamp') {
          addLight(prop.x, prop.y - 96, 225, 'rgba(148,220,255,0.46)');
          addLight(prop.x, prop.y - 96, 120, 'rgba(255,196,126,0.24)');
        } else if (prop.kind === 'controlConsole') {
          addLight(prop.x, prop.y - 64, 120, 'rgba(200,220,244,0.2)');
          addLight(prop.x, prop.y - 28, 90, 'rgba(255,96,112,0.2)');
        } else if (prop.kind === 'copperLantern') {
          const flick = 0.94 + Math.sin(state.time * 9 + prop.x) * 0.06;
          addLight(prop.x + 12, prop.y - 96, 230 * flick, 'rgba(255,196,126,0.5)');
        } else if (prop.kind === 'lunarMast') {
          addLight(prop.x, prop.y - 300, 90, 'rgba(200,220,244,0.2)');
        } else if (prop.kind === 'silenceBowl') {
          addLight(prop.x, prop.y - 18, 175, 'rgba(130,224,228,0.48)');
        } else if (prop.kind === 'sunkenBoat') {
          addLight(prop.x + 68, prop.y - 36, 180, 'rgba(170,228,232,0.52)');
        }
      }
      for (const node of state.room.pogoNodes ?? []) {
        const st = state.pogoNodeStates?.[node.id];
        const nx = st?.x ?? node.x;
        const ny = st?.y ?? node.y;
        const active = (st?.activeTimer ?? 0) > 0;
        const boost = active ? 1.35 : 0.95;
        addLight(nx, ny, 195 * boost, active ? 'rgba(255,224,144,0.62)' : 'rgba(148,218,255,0.48)');
      }
      for (const e of state.enemies) {
        if (e.kind === 'crimsonGate' && e.state !== 'ko') {
          const boost = 1 + (e.frenzyCharges ?? 0) * 0.28;
          addLight(e.x + e.w * 0.35, e.y + e.h * 0.5, 220 * boost, 'rgba(240,56,74,0.54)');
        }
      }
    }
    if (state.room.biome === 'bambooForest' || state.room.biome === 'bambooCity' || state.room.biome === 'cenote') {
      for (const prop of state.room.props) {
        if (prop.kind === 'stoneLantern') {
          addLight(prop.x, prop.y - 58, 260, 'rgba(255,212,138,0.62)');
        } else if (prop.kind === 'chochinString') {
          addLight(prop.x, prop.y, 340, 'rgba(255,198,118,0.48)');
        } else if (prop.kind === 'dangoStall') {
          addLight(prop.x, prop.y - 78, 280, 'rgba(255,198,122,0.58)');
        } else if (prop.kind === 'lanternPole') {
          addLight(prop.x + 28, prop.y - (prop.height ?? 310) + 56, 220, 'rgba(255,204,126,0.52)');
        } else if (prop.kind === 'crimsonCaveCrystal') {
          const pulse = 0.88 + Math.sin(state.time * 2.2 + prop.x * 0.05) * 0.12;
          addLight(prop.x, prop.y - 18, 200 * pulse, 'rgba(235, 58, 76, 0.44)');
        }
      }
    }
    if (state.room.biome === 'mistSanctuary') {
      const pulse = 1 + Math.sin(state.time * 2.0) * 0.06;
      addLight(1040, 620, 560 * pulse, 'rgba(60, 232, 138, 0.44)');
    }
    if (state.boss && !state.boss.defeated) {
      if (state.boss.kind === 'bellKnight') {
        const isP2 = state.boss.phase === 2;
        addLight(
          state.boss.x + state.boss.w / 2,
          state.boss.y + 58,
          isP2 ? 380 : 320,
          isP2 ? 'rgba(255,222,164,0.62)' : 'rgba(210,228,255,0.56)'
        );
      } else if (state.boss.kind === 'kabutoWarden') {
        addLight(
          state.boss.x + state.boss.w / 2,
          state.boss.y + 52,
          state.boss.invulnerable ? 360 : 280,
          state.boss.invulnerable ? 'rgba(242,194,114,0.72)' : 'rgba(255,218,162,0.52)'
        );
      } else if (state.boss.kind === 'mistFlea') {
        addLight(
          state.boss.x + state.boss.w / 2,
          state.boss.y + 42,
          state.boss.yellowPhase ? 350 : 320,
          state.boss.yellowPhase ? 'rgba(245, 214, 114, 0.64)' : 'rgba(75, 227, 143, 0.56)'
        );
      } else if (state.boss.kind === 'moonChoir') {
        addLight(
          state.boss.x + state.boss.w / 2,
          state.boss.choirCradleY ?? state.boss.floorY - 195,
          state.boss.choirShieldOpen ? 460 : 390,
          state.boss.choirShieldOpen ? 'rgba(225, 245, 255, 0.72)' : 'rgba(196, 224, 252, 0.54)'
        );
      } else if (state.boss.kind === 'sovereign') {
        // The sphere on his head lights the salt: brighter while it charges, hard while he holds
        const sphere = getSovereignSphere(state.boss);
        const charge = state.boss.sovereignScreechCharge ?? 0;
        const aura = state.boss.sovereignAura ?? 0;
        addLight(sphere.x, sphere.y, 300 + charge * 140 + aura * 90, charge > 0.05 ? 'rgba(240, 248, 255, 0.68)' : aura > 0.05 ? 'rgba(226, 240, 255, 0.6)' : 'rgba(200, 220, 250, 0.5)');
      } else {
        addLight(state.boss.x + state.boss.w / 2, state.boss.y + 44, 300, 'rgba(255,232,208,0.48)');
      }
    }

    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(this.lightCanvas, 0, 0, w, h);
    ctx.restore();
  }

  public drawVignette(ctx: CanvasRenderingContext2D, width: number, height: number, lowHp: boolean): void {
    if (
      !this.cachedVignette ||
      this.cachedVignette.w !== width ||
      this.cachedVignette.h !== height ||
      this.cachedVignette.lowHp !== lowHp
    ) {
      const vig = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.34,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.78
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(0.75, lowHp ? 'rgba(65,12,18,0.28)' : 'rgba(5,4,9,0.26)');
      vig.addColorStop(1, lowHp ? 'rgba(92,14,20,0.68)' : 'rgba(3,3,6,0.7)');
      this.cachedVignette = { w: width, h: height, lowHp, grad: vig };
    }
    ctx.fillStyle = this.cachedVignette.grad;
    ctx.fillRect(0, 0, width, height);
  }
}
