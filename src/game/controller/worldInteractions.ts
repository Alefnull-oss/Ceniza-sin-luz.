import { rectsOverlap } from '../physics';
import type { CompanionState, PickupItem, RoomId } from '../types';
import { restoreCompanion } from './companionSystem';
import type { ControllerContext } from './types';

function buildCompanionDialogue(
  ctx: ControllerContext,
  comp: CompanionState
): { title: string; lines: string[] } {
  if (ctx.bossDefeated && !ctx.talkedNpcs.has('companion_post_boss')) {
    ctx.talkedNpcs.add('companion_post_boss');
    const wearNote =
      comp.hp <= 2 || comp.action === 'ko'
        ? 'Ay… esa bestia me dio un par de zarpazos que casi me doblan las patas, y el aceite de mi lámpara quedó tiritando, pero valió cada chispa.'
        : comp.action === 'tired'
          ? 'Uf… dame un segundo para recuperar el aliento. Saltar y barrer con esta lámpara pesada sí que cansa.'
          : 'Para haber empezado charlando en una aldea vacía, vaya dúo que hacemos con tu mandoble y mi lámpara.';
    return {
      title: 'Victoria sobre la cuna',
      lines: [
        '¡Por todas las cenizas… cayó! Todavía siento el zumbido de esos hilos en las seis patas.',
        'Esa pobre criatura sufría bajo la plaga escarlata, atrapada en su propia cuna. Al menos nuestra llama y tu filo le dieron descanso.',
        wearNote,
        'El portón del este hacia el observatorio ya está abierto. Cuando quieras, sígueme para ver qué oculta el horizonte.',
      ],
    };
  }

  if (comp.action === 'ko') {
    return {
      title: 'Magullado y agotado',
      lines: [
        'Ugh… mis patas todavía están entumecidas por ese golpe. Necesito unos instantes en el suelo antes de volver a saltar.',
        'Si pasamos por algún brasero encendido, su calor me devolverá las fuerzas en seguida.',
      ],
    };
  }

  if (comp.action === 'tired') {
    return {
      title: 'Recuperando el aliento',
      lines: [
        'Dame un respiro… uff… estirar las patas como resorte para seguirte el doble salto me deja sin aire.',
        'Ya casi recupero el ritmo. En un momento vuelvo a agitar la lámpara.',
      ],
    };
  }

  if (comp.hp <= 2) {
    return {
      title: 'Caparazón herido',
      lines: [
        'Recibí varios golpes duros en el camino… siento el caparazón agrietado.',
        'No te preocupes, sigo en pie mientras quede una brasa en mi lámpara, aunque un descanso en un brasero no me vendría nada mal.',
      ],
    };
  }

  if (ctx.bossDefeated) {
    const postRoomLines: Partial<Record<RoomId, string[]>> = {
      camara_arana: [
        'Sin los gritos de la araña, esta cuna parece casi en paz… aunque esas perlas colgantes arriba me siguen dando escalofríos.',
      ],
      observatorio_roto: [
        'Qué calma tan fría entre estos bronces rotos… y si escuchas bien detrás del muro del fondo, parece crujir algo seco y vivo a la vez.',
      ],
      santuario_ojos: [
        'Vaya cristalera… desde aquí se ve todo el mar de sal negra. Ese telescopio apunta justo hacia las falsas estrellas.',
      ],
      nido_estelar: [
        'Míralas de cerca… no son estrellas de verdad. Son ojos cosidos con hilos sobre nuestras cabezas.',
        'Pase lo que pase, llegamos hasta el corazón de la bóveda juntos, hermano de ceniza.',
      ],
      osario_cordyceps: [
        '¡Puaj! ¿Ves esos caparazones huecos? Algo blanco les reventó desde dentro y floreció igual que las estrellas del cielo…',
        'No respires muy hondo el polvillo pálido. Mi lámpara chirría cada vez que una de esas esporas roza la llama.',
      ],
      invernadero_micelio: [
        'Los Starmakers no tallaban vidrio ni piedra… ¡cultivaban esto dentro de insectos vivos!',
        'Siento la piel bajo mi caparazón erizada. Tomemos lo que haya que tomar y no miremos demasiado tiempo a los bulbos blancos.',
      ],
      atalaya_vestibulo: [
        '¡Tanta plata y tanto silencio sagrado! Esas campanas vibran incluso si nadie las toca.',
        'Prueba a golpear una con tu mandoble cuando los acólitos se acerquen: su eco congela el aire.',
      ],
      atalaya_ascenso: [
        'Qué vértigo entre estas cornisas de seda y púas de plata… ¡pero el sonido del coro allá arriba nos está llamando!',
      ],
      atalaya_trono: [
        'Una armadura enorme agrietada… y ese martillo es una campana entera. ¡Cuidado con sus saltos!',
      ],
      atalaya_cupula: [
        'Mira hacia fuera de la cúpula… esas raíces blancas gigantes se alzan hacia la estrella lejana.',
        'Y ese vigía habla como si le ardiera la cabeza… no dejes que su melodía te atrape.',
      ],
    };
    return {
      title: 'Compañero de Lámpara',
      lines: postRoomLines[ctx.room.id] ?? [
        'Después de vencer a la araña de la cuna, hasta el viento de sal se siente distinto.',
        'Sigue adelante, yo cubro tu espalda y salto tras de ti en cuanto tomes altura.',
      ],
    };
  }

  const roomLines: Partial<Record<RoomId, string[]>> = {
    dunas_origen: [
      'A cielo abierto el viento apaga cualquier antorcha común, pero el bronce de mi lámpara resiste.',
      'Si subes a los salientes altos con el doble salto, estirar mis patas me cuesta algo de aliento, ¡pero te sigo!',
    ],
    ruina_vigia: [
      'Estas columnas rotas crujen cuando salto de una a otra. Vigila las polillas desde arriba.',
    ],
    puente_costillas: [
      'Estos huesos gigantes… ¿qué clase de criatura tuvo costillas del tamaño de una avenida?',
    ],
    camara_arana: [
      'Qué silencio más denso… prepara tu filo, la dueña de esta cuna está muy cerca.',
    ],
    fosa_sal: [
      'Aquí abajo el aire es espeso y frío. Qué bueno que mi lámpara alumbra entre tanta sal.',
    ],
    pasaje_seda: [
      'Cuánta seda negra… mis patas se sienten nerviosas aquí abajo, pero no me separo.',
    ],
    cripta_olvidada: [
      'Tumbas viejas y sellos olvidados. Caminemos con tiento.',
    ],
    observatorio_roto: [
      'Desde este mirador las falsas estrellas casi nos rozan el capuchón… qué sensación tan extraña.',
    ],
    osario_cordyceps: [
      'Esos insectos muertos tienen tallos blancos saliendo de la nuca… ¡brillan exactamente igual que las estrellas falsas!',
    ],
    invernadero_micelio: [
      'Celdas de cultivo… aquí fue donde los Starmakers aprendieron a convertir huéspedes en luceros muertos.',
    ],
  };

  return {
    title: 'Compañero de Lámpara',
    lines: roomLines[ctx.room.id] ?? [
      'Aquí sigo, hermano de ceniza. Mi llama arde contigo mientras me queden fuerzas.',
    ],
  };
}

export function updatePickups(ctx: ControllerContext): void {
  const p = ctx.player;
  for (const item of ctx.room.pickups) {
    if (ctx.collectedPickups.has(item.id)) continue;
    if (item.id === 'shrine_double_jump' && ctx.room.id === 'camara_arana' && !ctx.bossDefeated) continue;
    if (item.id === 'pickup_nail_atalaya' && ctx.room.id === 'atalaya_trono' && !ctx.towerBossDefeated) continue;
    const box = { x: item.x - 24, y: item.y - 24, w: 48, h: 48 };
    if (rectsOverlap(p, box)) {
      collectItem(ctx, item);
    }
  }
}

export function collectItem(ctx: ControllerContext, item: PickupItem): void {
  ctx.collectedPickups.add(item.id);
  ctx.audio.playDiscovery();
  ctx.burstParticles(item.x, item.y, 26, '#efe7d6', 220, -40, 'soul');

  if (item.kind === 'dashShrine') ctx.player.hasDash = true;
  else if (item.kind === 'doubleJumpShrine') ctx.player.hasDoubleJump = true;
  else if (item.kind === 'maskShard') {
    ctx.player.maxHp += 1;
    ctx.player.hp = ctx.player.maxHp;
  } else if (item.kind === 'vesselShard') {
    ctx.player.maxLucidez += 33;
    ctx.player.lucidez = ctx.player.maxLucidez;
  } else if (item.kind === 'nailSeal') {
    ctx.player.nailDamage += 6;
  } else if (item.kind === 'relic') {
    ctx.relicsFound += 1;
  }

  ctx.activeDiscovery = {
    title: item.name,
    subtitle:
      item.kind === 'dashShrine' || item.kind === 'doubleJumpShrine'
        ? 'Habilidad Despertada'
        : item.kind === 'relic'
          ? 'Reliquia del Desierto'
          : 'Bendición de Sal',
    description: item.description,
    kind: item.kind,
  };
  ctx.clearInputs();
  ctx.persistSave();
  ctx.emitHud();
}

export function updateInteractables(ctx: ControllerContext): void {
  const px = ctx.player.x + ctx.player.w / 2;
  const py = ctx.player.y + ctx.player.h / 2;
  let found: ControllerContext['nearbyInteractable'] = null;

  for (const tab of ctx.room.loreTablets) {
    if (Math.hypot(px - tab.x, py - (tab.y - 40)) < 76) {
      const label =
        tab.kind === 'reliquary'
          ? 'Examinar'
          : tab.kind === 'brassLog'
            ? 'Consultar'
            : tab.kind === 'starLoom'
              ? 'Escuchar'
              : tab.kind === 'bellAltar'
                ? 'Leer salterio'
                : 'Leer';
      found = {
        x: tab.x,
        y: tab.y,
        label,
        action: () => {
          ctx.readTablets.add(tab.id);
          ctx.activeLore = tab;
          ctx.clearInputs();
          ctx.audio.playTabletOpen();
          ctx.persistSave();
          ctx.emitHud();
        },
      };
      break;
    }
  }

  if (!found && ctx.room.npcs) {
    for (const npc of ctx.room.npcs) {
      if (npc.isRecruitableExplorer && ctx.explorerRecruited) continue;
      const dist = Math.hypot(px - npc.x, py - (npc.y - 44));
      const isStarmaker = ctx.starmakerChoice === 'yes';

      // Trigger one-time surprised hop animation + tiny bug chirp when player first enters NPC's view
      const existingAnim = ctx.npcAnims[npc.id];
      if (!isStarmaker && dist < 145 && !existingAnim?.triggeredSurprise) {
        ctx.npcAnims[npc.id] = {
          kind: 'surprised',
          timer: 0.55,
          triggeredSurprise: true,
        };
        ctx.audio.playNpcVoice(npc.visual, 'surprised');
      }

      if (dist < 88) {
        const hasAskedAlready = ctx.starmakerChoice !== 'none';
        const promptLabel = npc.opensDomeScene
          ? 'Escuchar al Vigía'
          : isStarmaker
            ? npc.hostilePrompt ?? 'Hablar'
            : npc.isRecruitableExplorer
              ? 'Reclutar / Hablar'
              : 'Hablar';
        found = {
          x: npc.x,
          y: npc.y,
          label: promptLabel,
          action: () => {
            const alreadyTalked = ctx.talkedNpcs.has(npc.id);
            ctx.talkedNpcs.add(npc.id);
            ctx.clearInputs();
            ctx.player.facing = npc.x >= px ? 1 : -1;

            if (npc.opensDomeScene) {
              ctx.openDomeScene();
              return;
            }

            ctx.audio.setDialogueDuck(true);

            if (npc.isRecruitableExplorer) {
              const availableRelics = Math.max(0, ctx.relicsFound - ctx.relicsSpent);
              ctx.npcAnims[npc.id] = {
                kind: 'talking',
                timer: 0,
                triggeredSurprise: true,
              };
              ctx.audio.playNpcVoice(npc.visual, 'normal');

              const introPool =
                ctx.bossDefeated && npc.postBossLines && npc.postBossLines.length > 0
                  ? npc.postBossLines
                  : alreadyTalked
                    ? npc.repeatLines
                    : npc.introLines;

              if (availableRelics >= 1) {
                ctx.activeDialogue = {
                  npcId: npc.id,
                  name: npc.name,
                  title: ctx.bossDefeated ? 'Asombrado por tu victoria' : npc.title,
                  visual: npc.visual,
                  lines: introPool,
                  lineIndex: 0,
                  options: [
                    {
                      id: 'opt_recruit_yes',
                      label: 'Dar 1 reliquia (Reclutar)',
                      recruitsExplorer: true,
                      nextSubtitle: 'Compañero de Lámpara',
                      nextLines: [
                        'Un trato justo, hermano de ceniza. Siento el calor de tu reliquia en el bronce de mi lámpara.',
                        'Iré a tu lado por las dunas y los santuarios. Cuando barra con la llama, los enemigos arderán despacio.',
                      ],
                    },
                    {
                      id: 'opt_recruit_no',
                      label: 'Ahora no',
                      nextLines: [
                        'Como gustes. Mantendré la llama viva junto al puente hasta que me necesites.',
                      ],
                    },
                  ],
                };
              } else {
                ctx.activeDialogue = {
                  npcId: npc.id,
                  name: npc.name,
                  title: ctx.bossDefeated ? 'Asombrado por tu victoria' : npc.title,
                  visual: npc.visual,
                  lines: [
                    ...introPool,
                    'No llevas reliquias libres ahora mismo. Busca alguna en los salientes altos de las Dunas, en la Ruina del Vigía o en el Observatorio y vuelve conmigo.',
                  ],
                  lineIndex: 0,
                };
              }
            } else if (isStarmaker) {
              const silentPilgrim = Boolean(npc.special);
              ctx.npcAnims[npc.id] = {
                kind: silentPilgrim ? 'silent' : 'hostile',
                timer: 0.45,
                triggeredSurprise: true,
              };
              ctx.audio.playNpcVoice(npc.visual, silentPilgrim ? 'silent' : 'hostile');
              ctx.activeDialogue = {
                npcId: npc.id,
                name: npc.name,
                title: silentPilgrim ? 'Silencio absoluto' : 'Vecino hostil',
                visual: npc.visual,
                lines: silentPilgrim
                  ? ['...', 'El Último Peregrino mantiene la mirada baja bajo la venda. Ya no te dirigirá la palabra.']
                  : npc.hostileLines,
                lineIndex: 0,
                isHostile: true,
                isSilent: silentPilgrim,
              };
            } else if (ctx.bossDefeated && npc.postBossLines && npc.postBossLines.length > 0) {
              ctx.npcAnims[npc.id] = {
                kind: 'talking',
                timer: 0,
                triggeredSurprise: true,
              };
              ctx.audio.playNpcVoice(npc.visual, 'normal');
              ctx.activeDialogue = {
                npcId: npc.id,
                name: npc.name,
                title: 'Agradecido por el descanso',
                visual: npc.visual,
                lines: npc.postBossLines,
                lineIndex: 0,
              };
            } else if (npc.question && !hasAskedAlready) {
              ctx.npcAnims[npc.id] = {
                kind: 'talking',
                timer: 0,
                triggeredSurprise: true,
              };
              ctx.audio.playNpcVoice(npc.visual, 'normal');
              ctx.activeDialogue = {
                npcId: npc.id,
                name: npc.name,
                title: npc.title,
                visual: npc.visual,
                lines: npc.introLines,
                lineIndex: 0,
                options: npc.question.options,
              };
            } else {
              ctx.npcAnims[npc.id] = {
                kind: 'talking',
                timer: 0,
                triggeredSurprise: true,
              };
              ctx.audio.playNpcVoice(npc.visual, 'normal');
              ctx.activeDialogue = {
                npcId: npc.id,
                name: npc.name,
                title: npc.title,
                visual: npc.visual,
                lines: alreadyTalked ? npc.repeatLines : npc.introLines,
                lineIndex: 0,
              };
            }

            ctx.persistSave();
            ctx.emitHud();
          },
        };
        break;
      }
    }
  }

  if (!found) {
    for (const b of ctx.room.braziers) {
      if (Math.hypot(px - b.x, py - (b.y - 32)) < 82) {
        found = {
          x: b.x,
          y: b.y,
          label: 'Descansar',
          action: () => {
            ctx.litBraziers.add(b.id);
            ctx.player.hp = ctx.player.maxHp;
            ctx.player.lucidez = Math.max(ctx.player.lucidez, 66);
            ctx.player.checkpointRoom = ctx.room.id;
            ctx.player.checkpointX = b.x - 14;
            ctx.player.checkpointY = b.y - ctx.player.h - 2;
            restoreCompanion(ctx);
            ctx.audio.playBrazier();
            ctx.spawnParticle(b.x, b.y - 42, 0, 0, 56, 0.55, '#d89a56', 0, 'ring');
            ctx.burstParticles(b.x, b.y - 42, 16, '#efe7d6', 140, -60, 'soul');
            ctx.persistSave();
            ctx.emitHud();
          },
        };
        break;
      }
    }
  }

  if (!found && ctx.companion && ctx.companion.active) {
    const bossFighting = Boolean(
      ctx.boss && ctx.boss.active && !ctx.boss.defeated && ctx.boss.move !== 'ko'
    );
    const comp = ctx.companion;
    if (!bossFighting && Math.hypot(px - comp.x, py - (comp.y - 42)) < 94) {
      found = {
        x: comp.x,
        y: comp.y,
        label: ctx.bossDefeated && !ctx.talkedNpcs.has('companion_post_boss') ? 'Hablar' : 'Charlar',
        action: () => {
          ctx.clearInputs();
          ctx.player.facing = comp.x >= px ? 1 : -1;
          comp.facing = px >= comp.x ? 1 : -1;
          comp.action = 'talk';
          ctx.audio.setDialogueDuck(true);
          ctx.audio.playNpcVoice('firstPilgrim', 'normal');
          const { title, lines } = buildCompanionDialogue(ctx, comp);
          ctx.activeDialogue = {
            npcId: 'companion',
            name: 'El explorador',
            title,
            visual: 'firstPilgrim',
            lines,
            lineIndex: 0,
          };
          ctx.persistSave();
          ctx.emitHud();
        },
      };
    }
  }

  if (!found) {
    for (const g of ctx.room.gates) {
      if (!ctx.openedGates.has(g.id) && Math.hypot(px - g.leverX, py - (g.leverY - 20)) < 72) {
        const isSeedDoor = g.variant === 'seedDoor';
        found = {
          x: g.leverX,
          y: g.leverY,
          // La Atalaya's Great Seed Door is rung open with its campanilla, not levered
          label: isSeedDoor ? 'Tañer campanilla' : 'Abrir atajo',
          action: () => {
            ctx.openedGates.add(g.id);
            if (isSeedDoor) {
              ctx.audio.playSacredBell(0.85, 1.0);
              ctx.audio.playSacredBell(1.12, 0.7);
              ctx.audio.playBossSlam();
              ctx.burstParticles(g.x + g.w * 0.5, g.y + g.h * 0.5, 26, '#eef4ff', 220, 40, 'seed');
            } else {
              ctx.audio.playWallCrack(true);
            }
            ctx.shakeTrauma = 0.45;
            ctx.persistSave();
            ctx.emitHud();
          },
        };
        break;
      }
    }
  }

  ctx.nearbyInteractable = found;
}

export function checkExits(ctx: ControllerContext): void {
  const p = ctx.player;
  for (const exit of ctx.room.exits) {
    if (exit.requiresBossDefeated && !ctx.bossDefeated) continue;
    if (exit.requiresTowerBossDefeated && !ctx.towerBossDefeated) continue;
    if (rectsOverlap(p, exit)) {
      ctx.transition = {
        active: true,
        stage: 'out',
        targetRoom: exit.targetRoom,
        targetX: exit.targetX,
        targetY: exit.targetY,
      };
      break;
    }
  }
}
