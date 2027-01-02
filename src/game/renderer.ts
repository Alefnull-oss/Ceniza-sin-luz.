import { ArtTextureLibrary } from './artTextures';
import {
  drawChildFacedSpiderBoss,
  drawEnemy,
  drawParticles,
  drawProjectiles,
} from './renderer/entitiesRenderer';
import { DynamicLightingPass } from './renderer/lightingRenderer';
import {
  drawBambooAmbientCitizens,
  drawBambooBouncePads,
  drawCenoteCrimsonRays,
} from './renderer/bambooRenderer';
import { drawKabutoWardenBoss } from './renderer/kabutoRenderer';
import { drawSovereignBoss } from './renderer/sovereignRenderer';
import { drawLunarAmbientCitizens, drawLunarPogoNodes, drawMoonChoirBoss } from './renderer/lunarEastRenderer';
import { drawMistClouds, drawMistFleaBoss } from './renderer/mistFleaRenderer';
import { drawDashGhost, drawPlayer } from './renderer/playerRenderer';
import {
  createSkyAssets,
  drawFalseStars,
  drawForegroundAsh,
  drawGodRays,
  drawParallaxDunes,
  drawSkyBackdrop,
} from './renderer/skyRenderer';
import {
  drawObservatoryBackdrop,
  drawObservatoryInteriorProps,
} from './renderer/observatoryRenderer';
import { drawFungalBackdrop } from './renderer/fungalRenderer';
import {
  drawBellKnightBoss,
  drawSacredBells,
  drawTowerBackdrop,
} from './renderer/towerRenderer';
import { drawWaterZones } from './renderer/act2Renderer';
import { drawAct2Backdrop } from './renderer/act2Surfaces';
import {
  drawCompanion,
  drawNpc,
  drawRuinedHouse,
  drawRuinedHouseForeground,
} from './renderer/townRenderer';
import type { GlowKey, RenderState, SkyAssets } from './renderer/types';
import {
  drawBraziers,
  drawBreakableWalls,
  drawDropHatchPrompt,
  drawExitHints,
  drawFungalWatcherEyes,
  drawGates,
  drawInteractPrompt,
  drawLoreTablets,
  drawPickup,
  drawPlatforms,
  drawProp,
  drawSpikes,
} from './renderer/worldRenderer';
import { drawHotSpringBasin } from './renderer/swimRenderer';
import type { NpcDef } from './types';

export type { RenderState } from './renderer/types';

export class GameRenderer {
  private art = new ArtTextureLibrary();
  private sky: SkyAssets = createSkyAssets();
  private lighting = new DynamicLightingPass();

  private drawGlow = (
    ctx: CanvasRenderingContext2D,
    key: GlowKey,
    x: number,
    y: number,
    radius: number,
    alpha = 1
  ): void => {
    const rgb =
      key === 'amber'
        ? '224,154,78'
        : key === 'silver'
          ? '168,199,216'
          : key === 'crimson'
            ? '196,46,56'
            : key === 'jade'
              ? '75,227,143'
              : '239,231,214';
    const sprite = this.art.getGlowSprite(key, rgb);
    const prev = ctx.globalAlpha;
    ctx.globalAlpha = prev * alpha;
    ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
    ctx.globalAlpha = prev;
  };

  public render(ctx: CanvasRenderingContext2D, width: number, height: number, state: RenderState): void {
    const patterns = this.art.getPatterns(ctx);
    ctx.save();

    // 1. Painterly Simplex-Noise Ink-Wash Sky Backdrop
    drawSkyBackdrop(ctx, width, height, state, this.art);

    const isBamboo = state.room.biome === 'bambooForest' || state.room.biome === 'bambooCity';
    const isMistSanctuary = state.room.biome === 'mistSanctuary';

    // 2. Volumetric Celestial Light Shafts
    if (!isBamboo && !isMistSanctuary) {
      drawGodRays(ctx, width, height, state, this.sky.godRays);
    }

    // 3. The "False Stars" (hidden in the peaceful godless bamboo valley & underground Mist Sanctuary!)
    if (!isBamboo && !isMistSanctuary) {
      drawFalseStars(ctx, width, height, state, this.sky.stars, this.drawGlow);
    }

    const isObservatory =
      state.room.id === 'santuario_ojos' ||
      state.room.id === 'observatorio_roto' ||
      state.room.id === 'nido_estelar';
    const isFungal = state.room.biome === 'fungal';
    const isTower = state.room.biome === 'tower';
    const isAct2 =
      state.room.biome === 'crimsonCaves' ||
      state.room.biome === 'cenote' ||
      state.room.biome === 'antCity' ||
      state.room.biome === 'moonCommune' ||
      state.room.biome === 'moonObservatory' ||
      state.room.biome === 'bathhouse' ||
      state.room.biome === 'saltFlats' ||
      isMistSanctuary;

    // 4. Multi-Plane Backdrop: 2.5D Glass Observatory, Tower Belfry, Act 2 Caverns/Cenote/City, Fungal Cavern, Bamboo Valley, or Obsidian Dunes
    if (isBamboo) {
      // already rendered in drawSkyBackdrop via drawBambooBackdrop
    } else if (isObservatory) {
      drawObservatoryBackdrop(ctx, width, height, state);
    } else if (isTower) {
      drawTowerBackdrop(ctx, width, height, state);
    } else if (isAct2) {
      drawAct2Backdrop(ctx, width, height, state);
      drawCenoteCrimsonRays(ctx, width, height, state);
    } else if (isFungal) {
      drawFungalBackdrop(ctx, width, height, state);
    } else {
      drawParallaxDunes(ctx, width, height, state, this.art);
    }

    // World Space Transform
    ctx.save();
    ctx.translate(
      Math.round(-state.cameraX + state.shakeX),
      Math.round(-state.cameraY + state.shakeY)
    );

    if (isObservatory) {
      drawObservatoryInteriorProps(ctx, state);
    }

    const playerLook = {
      x: state.player.x + state.player.w / 2,
      y: state.player.y + 18,
      active: !state.isTitle,
    };

    // 4.8 Silent hateful watcher eyes embedded in sealed fungal vaults
    drawFungalWatcherEyes(ctx, state, this.drawGlow);

    // 5. Background Ruined Houses (town hub) & Architectural Props
    for (const house of state.room.houses ?? []) {
      drawRuinedHouse(ctx, house, state.time, this.drawGlow);
    }
    for (const prop of state.room.props) {
      drawProp(
        ctx,
        prop,
        state.time,
        state.starTruthLevel,
        this.art,
        this.drawGlow,
        playerLook,
        state.crimsonGateExploded,
        Boolean(state.moonChoirDefeated || (state.boss?.kind === 'moonChoir' && state.boss.defeated)),
        state.npcFlags,
        state.collectedPickups
      );
    }

    // 6. Room Exit Glow Hints
    drawExitHints(ctx, state);

    // 7. Textured Carved Platforms, Terrain, Bounce Pads & Aquatic Currents / Cenote Pools
    drawPlatforms(ctx, state, patterns);
    drawBambooBouncePads(ctx, state, this.drawGlow);
    drawWaterZones(ctx, state, this.drawGlow);
    drawBambooAmbientCitizens(ctx, state, this.drawGlow);
    drawLunarAmbientCitizens(ctx, state, this.drawGlow);
    // 7.5 Hot spring basins (steaming stone pools with a copper sign)
    for (const spring of state.room.hotSprings ?? []) {
      drawHotSpringBasin(ctx, spring, state.time, this.drawGlow);
    }

    // 8. Breakable Walls
    drawBreakableWalls(ctx, state, this.drawGlow);

    // 9. Shortcut Gates & Levers
    drawGates(ctx, state);

    // 10. Spikes
    drawSpikes(ctx, state);

    // 11. Lore Steles, Braziers & Sacred Resonant Bells
    drawLoreTablets(ctx, state, this.art, this.drawGlow);
    drawBraziers(ctx, state, this.drawGlow);
    drawSacredBells(ctx, state, this.drawGlow);
    drawLunarPogoNodes(ctx, state, this.drawGlow);

    // 12. Pickups & Ability Shrines
    for (const p of state.room.pickups) {
      if (state.collectedPickups.has(p.id)) continue;
      if (p.id === 'shrine_double_jump' && state.room.id === 'camara_arana' && !state.bossDefeated) {
        continue;
      }
      if (p.id === 'pickup_nail_atalaya' && state.room.id === 'atalaya_trono' && !state.towerBossDefeated) {
        continue;
      }
      if (p.id === 'pickup_relic_diapason' && !state.npcFlags?.has('celda_bowl_revealed')) {
        continue;
      }
      if (p.kind === 'questCrystal' && !state.questMarkAccepted) {
        continue;
      }
      // Loose coins don't drift through the title-screen tableau
      if (p.kind === 'naurei' && state.isTitle) continue;
      drawPickup(ctx, p, state.time, this.drawGlow);
    }

    // 13. Enemies
    for (const e of state.enemies) {
      drawEnemy(ctx, e, state.time, this.drawGlow);
    }

    // 14. Bosses: Nana del Abismo (Act I), Campanario de la Estrella Lejana (Act 1.5), Kurokabu & Espíritu de la Pulga (Act II)
    if (state.boss) {
      if (state.boss.kind === 'kabutoWarden' && (state.boss.active || state.boss.defeated)) {
        drawKabutoWardenBoss(ctx, state.boss, state.time, this.drawGlow);
      } else if (state.boss.kind === 'mistFlea' && !state.boss.defeated) {
        drawMistFleaBoss(ctx, state.boss, state.time, this.drawGlow);
      } else if (state.boss.kind === 'moonChoir') {
        drawMoonChoirBoss(ctx, state.boss, state.time, state.player.x, state.player.y, this.drawGlow);
      } else if (state.boss.kind === 'sovereign') {
        drawSovereignBoss(ctx, state.boss, state.time, this.drawGlow);
      } else if (!state.boss.defeated) {
        if (state.boss.kind === 'bellKnight') {
          drawBellKnightBoss(ctx, state.boss, state.time, this.drawGlow);
        } else {
          drawChildFacedSpiderBoss(ctx, state.boss, state.time, this.drawGlow);
        }
      }
    }
    if (state.mistClouds && state.mistClouds.length > 0) {
      drawMistClouds(ctx, state.mistClouds, state.time);
    }

    // 14.5 Town NPCs: indoor bugs rendered behind foreground house door frames
    const npcVisible = (npc: NpcDef): boolean => {
      if (npc.id === 'npc_kurokabu_guard' && state.boss?.kind === 'kabutoWarden' && (state.boss.active || state.boss.defeated)) {
        return false;
      }
      if (npc.hidesWithFlag && state.npcFlags?.has(npc.hidesWithFlag)) return false;
      if (npc.hideWhileBossFight && state.boss?.active && !state.boss.defeated) return false;
      return !npc.requiresFlag || Boolean(state.npcFlags?.has(npc.requiresFlag));
    };
    for (const npc of state.room.npcs ?? []) {
      if (!npc.interior || !npcVisible(npc)) continue;
      drawNpc(ctx, npc, state.time, state.starmakerChoice, this.drawGlow, state.npcAnims?.[npc.id], playerLook, state.domeWatcherKilled);
    }
    for (const house of state.room.houses ?? []) {
      drawRuinedHouseForeground(ctx, house);
    }
    for (const npc of state.room.npcs ?? []) {
      if (npc.interior || !npcVisible(npc)) continue;
      if (npc.isRecruitableExplorer && state.explorerRecruited) continue;
      drawNpc(ctx, npc, state.time, state.starmakerChoice, this.drawGlow, state.npcAnims?.[npc.id], playerLook, state.domeWatcherKilled);
    }

    // 14.8 Active Spider-like Explorer Companion
    if (state.companion && state.companion.active) {
      drawCompanion(ctx, state.companion, state.time, this.drawGlow);
    }

    // 15. Dash Ghosts & Protagonist
    for (const g of state.dashGhosts) {
      drawDashGhost(ctx, g.x, g.y, g.facing, g.alpha);
    }
    const pilgrimX = state.player.x + state.player.w * 0.5;
    const soakSpring = state.player.soaking
      ? (state.room.hotSprings ?? []).find((sp) => Math.abs(sp.x - pilgrimX) <= sp.w * 0.5 + 20)
      : undefined;
    drawPlayer(ctx, state.player, state.time, this.art, this.drawGlow, soakSpring?.waterY);

    // 16. Projectiles
    drawProjectiles(ctx, state.projectiles, state.time, this.drawGlow);

    // 17. Pooled Particle System
    drawParticles(ctx, state.particles);

    // 18. Diegetic World-Space Interact / Drop-Through Prompt
    if (state.nearbyInteractable && !state.isTitle) {
      drawInteractPrompt(
        ctx,
        state.nearbyInteractable.x,
        state.nearbyInteractable.y,
        state.nearbyInteractable.label,
        state.time
      );
    } else if (!state.isTitle) {
      drawDropHatchPrompt(ctx, state);
    }

    ctx.restore(); // end world space

    // 19. Subtle Dynamic Atmospheric Lightmap
    this.lighting.drawDynamicLighting(ctx, width, height, state);

    // 20. Foreground Drifting Ash & Embers (omitted inside underground Mist Sanctuary)
    if (!isMistSanctuary) {
      drawForegroundAsh(ctx, width, height, state.time, this.sky.ashMotes);
    }

    // 21. Fine-Art Cotton Paper / Charcoal Grain Overlay
    if (patterns.paperGrain) {
      ctx.save();
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = 0.085;
      ctx.fillStyle = patterns.paperGrain;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // 22. Atmospheric Painterly Edge Vignette
    const lowHp = state.player.hp <= 1 && !state.isTitle;
    this.lighting.drawVignette(ctx, width, height, lowHp);

    // Room transition fade
    if (state.fadeAlpha > 0.01) {
      ctx.fillStyle = `rgba(4,4,7,${Math.min(1, state.fadeAlpha)})`;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.restore();
  }
}
