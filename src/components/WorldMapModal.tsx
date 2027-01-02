import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import rough from 'roughjs';
import { getSaltSeaMapLabel } from '../game/act2Progress';
import { WORLD_ROOMS } from '../game/world';
import type { HudSnapshot } from '../game/types';

interface WorldMapModalProps {
  hud: HudSnapshot;
  onClose: () => void;
}

/**
 * Hand-inked cartographic world map ("Carta de Sal Negra") rendered via Rough.js
 * with connecting room passages, hatched chambers, and compass rose.
 */
export function WorldMapModal({ hud, onClose }: WorldMapModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const visited = new Set(hud.visitedRooms);
  const rooms = Object.values(WORLD_ROOMS);

  const minMapX = Math.min(0, ...rooms.map((r) => r.mapX));
  const maxMapX = Math.max(14, ...rooms.map((r) => r.mapX + r.mapW - 1));
  const colCount = maxMapX - minMapX + 1;
  const minMapY = Math.min(0, ...rooms.map((r) => r.mapY));
  const maxMapY = Math.max(2, ...rooms.map((r) => r.mapY + r.mapH - 1));
  const rowCount = maxMapY - minMapY + 1;
  const cellW = 54;
  const cellH = 52;
  const padX = 28;
  const padY = 26;
  const mapW = colCount * cellW + padX * 2;
  const mapH = rowCount * cellH + padY * 2 + 10;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = mapW * dpr;
    canvas.height = mapH * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Dark parchment/obsidian cartography surface
    ctx.fillStyle = '#0c0d14';
    ctx.fillRect(0, 0, mapW, mapH);

    const rc = rough.canvas(canvas);

    // Faint cartographic rhumb/grid hairlines
    ctx.strokeStyle = 'rgba(239,231,214,0.045)';
    ctx.lineWidth = 1;
    for (let gx = padX; gx <= mapW - padX; gx += cellW) {
      ctx.beginPath();
      ctx.moveTo(gx, padY - 12);
      ctx.lineTo(gx, mapH - padY + 6);
      ctx.stroke();
    }
    for (let gy = padY; gy <= mapH - padY; gy += cellH) {
      ctx.beginPath();
      ctx.moveTo(padX - 10, gy);
      ctx.lineTo(mapW - padX + 10, gy);
      ctx.stroke();
    }

    // Double hand-inked map frame
    rc.rectangle(10, 10, mapW - 20, mapH - 20, {
      seed: 42,
      roughness: 1.4,
      stroke: 'rgba(239,231,214,0.28)',
      strokeWidth: 1.2,
    });
    rc.rectangle(15, 15, mapW - 30, mapH - 30, {
      seed: 43,
      roughness: 1.1,
      stroke: 'rgba(185,38,53,0.32)',
      strokeWidth: 0.9,
    });

    // Subtle hand-inked compass rose in top-right void
    const crx = mapW - 56;
    const cry = 52;
    rc.circle(crx, cry, 34, {
      seed: 71,
      roughness: 1.2,
      stroke: 'rgba(239,231,214,0.22)',
      strokeWidth: 0.9,
    });
    rc.line(crx, cry - 22, crx, cry + 22, { seed: 72, roughness: 0.8, stroke: 'rgba(216,154,86,0.45)', strokeWidth: 1 });
    rc.line(crx - 22, cry, crx + 22, cry, { seed: 73, roughness: 0.8, stroke: 'rgba(239,231,214,0.28)', strokeWidth: 1 });
    ctx.fillStyle = 'rgba(239,231,214,0.45)';
    ctx.font = '600 9px "Cinzel", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', crx, cry - 25);

    // Draw inked passage connector lines between visited rooms and adjacent rooms
    const drawnPairs = new Set<string>();
    for (const r of rooms) {
      if (!visited.has(r.id)) continue;
      const rx = padX + (r.mapX - minMapX) * cellW + (r.mapW * cellW) / 2;
      const ry = padY + (r.mapY - minMapY) * cellH + (r.mapH * cellH) / 2;
      const links = [...r.exits, ...(r.doors ?? [])];
      for (const ex of links) {
        const dest = WORLD_ROOMS[ex.targetRoom];
        if (!dest) continue;
        const pairKey = [r.id, dest.id].sort().join('--');
        if (drawnPairs.has(pairKey)) continue;
        drawnPairs.add(pairKey);
        const dx = padX + (dest.mapX - minMapX) * cellW + (dest.mapW * cellW) / 2;
        const dy = padY + (dest.mapY - minMapY) * cellH + (dest.mapH * cellH) / 2;
        rc.line(rx, ry, dx, dy, {
          seed: pairKey.length * 19,
          roughness: 1.3,
          stroke: visited.has(dest.id) ? 'rgba(239,231,214,0.34)' : 'rgba(168,199,216,0.16)',
          strokeWidth: 1.2,
          strokeLineDash: visited.has(dest.id) ? undefined : [4, 4],
        });
      }
    }

    // Draw hand-inked cross-hatched chambers
    for (const r of rooms) {
      const isVisited = visited.has(r.id);
      const isCurrent = hud.roomId === r.id;
      const x = padX + (r.mapX - minMapX) * cellW + 4;
      const y = padY + (r.mapY - minMapY) * cellH + 5;
      const w = r.mapW * cellW - 8;
      const h = r.mapH * cellH - 10;
      const hasLitBrazier = r.braziers.some((b) => hud.litBraziers.includes(b.id));
      const isAct2Crimson = r.biome === 'crimsonCaves' || r.biome === 'antCity';
      const isCenote = r.biome === 'cenote';
      const isMoon = r.biome === 'moonCommune' || r.biome === 'moonObservatory';
      const isBathhouse = r.biome === 'bathhouse';
      const isBambooForest = r.biome === 'bambooForest';
      const isBambooCity = r.biome === 'bambooCity';
      const isMistSanctuary = r.biome === 'mistSanctuary';

      rc.rectangle(x, y, w, h, {
        seed: r.id.length * 13 + r.mapX * 7,
        roughness: isVisited ? 1.4 : 1.0,
        fill: isCurrent
          ? 'rgba(150, 32, 46, 0.35)'
          : isVisited
            ? isMistSanctuary
              ? 'rgba(20, 62, 44, 0.48)'
              : r.isBossRoom
                ? 'rgba(130, 50, 38, 0.32)'
                : isMoon
                  ? 'rgba(150, 160, 186, 0.42)'
                  : isBathhouse
                    ? 'rgba(116, 108, 72, 0.46)'
                    : isBambooCity
                      ? 'rgba(156, 98, 52, 0.42)'
                      : isBambooForest
                        ? 'rgba(42, 98, 62, 0.44)'
                        : isCenote
                          ? 'rgba(26, 94, 102, 0.38)'
                          : isAct2Crimson
                            ? 'rgba(92, 24, 34, 0.42)'
                            : r.isSecret
                              ? 'rgba(42, 62, 82, 0.34)'
                              : 'rgba(30, 34, 48, 0.65)'
            : 'rgba(16, 17, 25, 0.5)',
        fillStyle: isVisited ? 'hachure' : 'solid',
        hachureAngle: isCurrent ? -35 : 42,
        hachureGap: isCurrent ? 5.5 : 8.5,
        stroke: isCurrent
          ? '#efe7d6'
          : isVisited
            ? isMistSanctuary
              ? '#4be38f'
              : r.isBossRoom
                ? '#d89a56'
                : isMoon
                  ? '#dde6f4'
                  : isBathhouse
                    ? '#8dd8c2'
                    : isBambooCity
                      ? '#f2be7a'
                      : isBambooForest
                        ? '#7ad195'
                        : isCenote
                          ? '#64ccc4'
                          : isAct2Crimson
                            ? '#b84252'
                            : r.isSecret
                              ? '#a8c7d8'
                              : '#7c8299'
            : '#2c2f3f',
        strokeWidth: isCurrent ? 2.2 : 1.25,
        strokeLineDash: isVisited ? undefined : [4, 4],
      });

      if (isVisited) {
        ctx.fillStyle = '#efe7d6';
        ctx.font = r.mapW === 1 ? '600 8px "Cinzel", Georgia, serif' : '600 9.5px "Cinzel", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(r.name.split(' ').slice(0, 2).join(' '), x + w / 2, y + h / 2 + (r.isBossRoom ? -5 : 1));

        if (r.isBossRoom) {
          const isTowerBoss = r.bossKind === 'bellKnight';
          const isKabutoBoss = r.bossKind === 'kabutoWarden';
          const isFleaBoss = r.bossKind === 'mistFlea';
          const isMoonChoirBoss = r.bossKind === 'moonChoir';
          const isSovereignBoss = r.bossKind === 'sovereign';
          const defeated = isTowerBoss
            ? hud.towerBossDefeated
            : isKabutoBoss
              ? hud.bambooBossDefeated
              : isFleaBoss
                ? hud.fleaBossDefeated
                : isMoonChoirBoss
                  ? hud.moonChoirDefeated
                  : isSovereignBoss
                    ? hud.sovereignDefeated
                    : hud.bossDefeated;
          ctx.fillStyle = defeated ? '#a8c7d8' : isFleaBoss ? '#4be38f' : isMoonChoirBoss ? '#d7e7fc' : isSovereignBoss ? '#f4f7fc' : '#e09a52';
          ctx.font = 'italic 8.5px "Lora", Georgia, serif';
          ctx.fillText(
            defeated
              ? isKabutoBoss
                ? 'Paso abierto'
                : isFleaBoss
                  ? 'Sables obtenidos'
                  : isMoonChoirBoss
                    ? 'Nana rota'
                    : isSovereignBoss
                      ? 'Oído'
                      : 'Liberada'
              : isTowerBoss
                ? 'Jefe · Campanario'
                : isKabutoBoss
                  ? 'Jefe · Kurokabu'
                  : isFleaBoss
                    ? 'Opcional · Pulga'
                    : isMoonChoirBoss
                      ? 'Jefe · Coro'
                      : isSovereignBoss
                        ? 'Jefe · El Oidor'
                        : 'Jefe · Nana',
            x + w / 2,
            y + h / 2 + 10
          );
        }
      }

      if (hasLitBrazier) {
        ctx.fillStyle = '#e09a52';
        ctx.beginPath();
        ctx.arc(x + 12, y + 12, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      if (isCurrent) {
        ctx.fillStyle = '#d93746';
        ctx.strokeStyle = '#efe7d6';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(x + w - 12, y + 12, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Eastern frontier marker for Act 2.5 (Mar de Sal)
    const saltLabel = getSaltSeaMapLabel(hud);
    const frontierX = mapW - padX - 8;
    const frontierY = padY + (2 - minMapY) * cellH + cellH * 0.5;
    ctx.save();
    ctx.textAlign = 'right';
    ctx.font = '600 10px "Cinzel", Georgia, serif';
    ctx.fillStyle = saltLabel.ready ? '#dceeff' : 'rgba(218, 232, 250, 0.72)';
    ctx.fillText(saltLabel.title, frontierX, frontierY - 7);
    ctx.font = 'italic 9px "Lora", Georgia, serif';
    ctx.fillStyle = saltLabel.ready ? '#90e8c6' : '#a8bdd8';
    ctx.fillText(saltLabel.subtitle, frontierX, frontierY + 8);
    ctx.restore();
  }, [
    hud.act2Beat0Seen,
    hud.aqueductGateOpened,
    hud.bambooBossDefeated,
    hud.boatRecovered,
    hud.bossDefeated,
    hud.echoSilence,
    hud.echoStep,
    hud.echoVoice,
    hud.fleaBossDefeated,
    hud.laNotaFound,
    hud.litBraziers,
    hud.moonChoirDefeated,
    hud.roomId,
    hud.saltSeaReady,
    hud.sovereignDefeated,
    hud.tideReaderReady,
    hud.towerBossDefeated,
    hud.visitedRooms,
    mapH,
    mapW,
    minMapX,
    minMapY,
    rooms,
    visited,
  ]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#030306]/84"
      role="dialog"
      aria-modal="true"
      aria-label="Mapa del Desierto Negro"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[960px] border border-[#efe7d6]/30 bg-[#0b0c12] p-6 sm:p-8 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#efe7d6]/15 pb-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl tracking-[0.14em] text-[#efe7d6]">
              Carta de Sal Negra
            </h2>
            <p className="font-body text-xs sm:text-sm text-[#9a968e] mt-1">
              {hud.visitedRooms.length} / {rooms.length} cámaras descubiertas · {hud.tabletsReadCount}/{hud.totalTablets} estelas · {hud.relicsFound}/{hud.totalRelics} reliquias
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="font-display px-4 py-2 text-xs tracking-[0.14em] uppercase border border-[#efe7d6]/35 text-[#efe7d6] hover:bg-[#8e1c28] hover:border-[#e05b62] transition-colors"
          >
            Cerrar
          </button>
        </div>

        <div className="mt-5 overflow-x-auto">
          <canvas
            ref={canvasRef}
            className="w-full min-w-[640px] h-auto block"
            style={{ aspectRatio: `${mapW} / ${mapH}` }}
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-6 text-xs text-[#9a968e] font-body">
          <span>Sello rojo: posición actual</span>
          <span>Ámbar: brasero de descanso</span>
          <span>Trazo azul: cámara secreta</span>
        </div>
      </motion.div>
    </motion.div>
  );
}
