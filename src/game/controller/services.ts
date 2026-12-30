import type { HotSpringDef } from '../types';
import type { ControllerContext } from './types';

/**
 * Termas de la Veta — a paid hot spring. The pilgrim and the Explorer soak side by side and chat:
 * casual camaraderie that leans on the fourth wall without breaking it (the same tone as a city
 * that has no doors). The world is frozen while the dialogue runs, so the two simply sit in the
 * water; `endHotSpring` puts them back on the bank when it ends.
 */

const SPRING_FIRST_LINES = [
  'Ah. Así que esto era “agua caliente”. Llevaba toda la travesía oyendo hablar de las termas del Hormiguero, y nadie me dijo que había que pagar por sentarse.',
  'Vale cada Naurei. No lo digas muy alto: el letrero de cobre se pone celoso cuando alguien disfruta.',
  '¿No te parece raro que estemos justo aquí juntos? Yo conozco a cien viajeros que habrían pagado por este puesto. Ninguno apareció. Tú sí, y ni siquiera preguntaste dónde quedaba.',
  'Mira esa ciudad, allá arriba. Sin una sola puerta. Llevan siglos sin poner una puerta, y nadie dice nada. Y si dices algo, te miran como si el raro fueras tú.',
  'Hasta hoy no te había visto beber agua. Me lo estaba guardando para el final del viaje: “el día que el peregrino beba, se acaba todo”. Menudo susto me llevé en la orilla.',
  'Si no supiera que es casualidad, pensaría que alguien nos lleva de la mano. Un peregrino rojo y un explorador con farol, siempre a diez pasos el uno del otro, siempre en el mismo sitio. Casualidad, claro.',
  'Bueno. El agua está caliente, la noche no baja hasta aquí y el letrero no viene a cobrarnos dos veces. Yo diría que nos va bien.',
  'Cuando quieras seguir, sigo contigo. No es que tenga otro sitio al que ir. Es que prefiero este.',
];

const SPRING_FIRST_LINES_NO_DRINK = [
  ...SPRING_FIRST_LINES.slice(0, 4),
  '¿Sabes qué es lo raro? Que en todo el viaje no te he visto comer ni beber nada. Yo tampoco, así que no lo digo en voz alta: solo lo anoto.',
  ...SPRING_FIRST_LINES.slice(5),
];

const SPRING_REPEAT_LINES: string[][] = [
  [
    'Otra vez las termas. El letrero ya casi me saluda.',
    '¿Sigues sin preguntarte por qué nos encontramos siempre aquí los dos? Yo sí me lo pregunto. Luego me da pereza y lo dejo estar.',
    'El agua sigue caliente. La ciudad sigue sin puertas. Algunas cosas se pueden agradecer.',
  ],
  [
    'Veinte Naureis mejor gastados aquí que en un sombrero de paja. No se lo digas al mercader: me regala un bollo y después me lo cobra.',
    '¿A ti también te pasa que las ciudades te parecen hechas grandes y luego se olvidan de llenarlas? Todas tienen plaza y ninguna tiene gente.',
    'Si un día desaparezco, búscame aquí. Es lo más parecido a un sitio fijo que tengo.',
  ],
  [
    '¿No te parece curioso que el agua esté caliente si aquí no baja el fuego? Tengo una teoría. Es larga, y no la vas a oír.',
    'Nosotros dos, sentados, sin hablar. Como si nos conociéramos de antes de empezar.',
    'Qué bien se está. Qué bien se está siempre aquí, la verdad.',
  ],
];

function springVisitIndex(ctx: ControllerContext, spring: HotSpringDef): number {
  let count = 0;
  for (let i = 0; i < SPRING_REPEAT_LINES.length; i++) {
    if (ctx.talkedNpcs.has(`spring_visit_${spring.id}_${i}`)) count += 1;
  }
  return count;
}

/** Rotates the repeat-visit flags so successive soaks cycle through the repeat line sets. */
function recordSpringVisit(ctx: ControllerContext, spring: HotSpringDef): void {
  const firstKey = `spring_first_${spring.id}`;
  if (!ctx.talkedNpcs.has(firstKey)) {
    ctx.talkedNpcs.add(firstKey);
    return;
  }
  const index = springVisitIndex(ctx, spring);
  if (index >= SPRING_REPEAT_LINES.length - 1) {
    for (let i = 0; i < SPRING_REPEAT_LINES.length; i++) ctx.talkedNpcs.delete(`spring_visit_${spring.id}_${i}`);
  } else {
    ctx.talkedNpcs.add(`spring_visit_${spring.id}_${index}`);
  }
}

export function buildHotSpringLines(ctx: ControllerContext, spring: HotSpringDef): string[] {
  if (!ctx.talkedNpcs.has(`spring_first_${spring.id}`)) {
    return ctx.talkedNpcs.has('first_drink_done') ? SPRING_FIRST_LINES : SPRING_FIRST_LINES_NO_DRINK;
  }
  return SPRING_REPEAT_LINES[springVisitIndex(ctx, spring) % SPRING_REPEAT_LINES.length];
}

export function startHotSpring(ctx: ControllerContext, spring: HotSpringDef): void {
  const p = ctx.player;
  const comp = ctx.companion;
  ctx.clearInputs();

  if (!ctx.explorerRecruited || !comp || !comp.active) {
    ctx.audio.setDialogueDuck(true);
    ctx.activeDialogue = {
      npcId: 'spring_sign',
      name: 'Letrero de cobre',
      title: spring.name,
      visual: 'antCitizen',
      lines: [
        '«TERMAS PARA DOS. SIN EXCEPCIONES.»',
        'Debajo, en letra más pequeña: «Sí, tú también, el de la capa roja. Vuelve con compañía.»',
      ],
      lineIndex: 0,
      isSilent: true,
    };
    ctx.emitHud();
    return;
  }

  if (ctx.naureis < spring.cost) {
    ctx.audio.setDialogueDuck(true);
    ctx.activeDialogue = {
      npcId: 'spring_sign',
      name: 'Letrero de cobre',
      title: spring.name,
      visual: 'antCitizen',
      lines: [
        `«${spring.cost} NAUREIS POR PAREJA.»`,
        'El letrero no se inmuta. Los letreros nunca se inmutan.',
      ],
      lineIndex: 0,
      isSilent: true,
    };
    ctx.emitHud();
    return;
  }

  ctx.naureis -= spring.cost;
  ctx.hotSpringReturn = {
    springId: spring.id,
    playerX: p.x,
    playerY: p.y,
    explorerX: comp.x,
    explorerY: comp.y,
  };
  // Seat both in the water; the world is frozen during the dialogue, so they simply stay there
  p.x = spring.seatPlayerX;
  p.y = spring.waterY - 20;
  p.vx = 0;
  p.vy = 0;
  p.soaking = true;
  p.facing = 1;
  p.hp = p.maxHp;
  p.lucidez = p.maxLucidez;
  comp.x = spring.seatExplorerX;
  comp.y = spring.waterY + 10;
  comp.vx = 0;
  comp.vy = 0;
  comp.soaking = true;
  comp.swimming = false;
  comp.waterSurfaceY = spring.waterY;
  comp.facing = -1;
  comp.action = 'idle';

  ctx.audio.playSplash(0.6);
  ctx.burstParticles(spring.x, spring.waterY, 14, '#f3c9a4', 110, 120, 'spark');

  const lines = buildHotSpringLines(ctx, spring);
  recordSpringVisit(ctx, spring);

  ctx.audio.setDialogueDuck(true);
  ctx.activeDialogue = {
    npcId: 'companion',
    name: 'El explorador',
    title: 'En las termas',
    visual: 'firstPilgrim',
    lines,
    lineIndex: 0,
  };
  ctx.persistSave();
  ctx.emitHud();
}

/** Puts the pilgrim and the Explorer back on the bank where they were before soaking. */
export function endHotSpring(ctx: ControllerContext): void {
  const ret = ctx.hotSpringReturn;
  if (!ret) return;
  const p = ctx.player;
  const comp = ctx.companion;
  p.x = ret.playerX;
  p.y = ret.playerY;
  p.vx = 0;
  p.vy = 0;
  p.soaking = false;
  if (comp) {
    comp.x = ret.explorerX;
    comp.y = ret.explorerY;
    comp.soaking = false;
    comp.vx = 0;
    comp.vy = 0;
  }
  ctx.hotSpringReturn = null;
  ctx.emitHud();
}
