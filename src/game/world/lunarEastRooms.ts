import type { PickupItem, RoomDef } from '../types';

const coin = (id: string, x: number, y: number, amount: number): PickupItem => ({
  id,
  x,
  y,
  kind: 'naurei',
  name: 'Naureis',
  description: 'Moneda de cobre del Hormiguero, con una hormiga acuñada.',
  amount,
});

export type LunarEastRoomId =
  | 'barrio_cuerdas'
  | 'taller_hilos'
  | 'escalera_vigilia'
  | 'celda_oyentes'
  | 'ocular_mayor'
  | 'embarcadero_hundido';

export const LUNAR_EAST_ROOMS: Pick<Record<LunarEastRoomId, RoomDef>, LunarEastRoomId> = {
  // 1) Barrio de las Cuerdas — moon-silver district east of Común de la Luna
  barrio_cuerdas: {
    id: 'barrio_cuerdas',
    name: 'Barrio de las Cuerdas',
    subtitle: 'Alambres de plata que zumban con la respiración del este',
    biome: 'moonCommune',
    width: 2800,
    height: 960,
    mapX: 22,
    mapY: 2,
    mapW: 2,
    mapH: 1,
    ambientLight: 0.64,
    starDensity: 0.08,
    music: 'moonStrings',
    houses: [
      { id: 'h_cuerdas_workshop', x: 1200, y: 760, w: 320, h: 220, variant: 'moonWorkshop', hasWarmLight: true, doorX: 1360 },
      { id: 'h_cuerdas_rot_e', x: 2140, y: 760, w: 360, h: 260, variant: 'antCircular', hasWarmLight: false },
    ],
    platforms: [
      // Left wall opening y=560..760 back to Común de la Luna
      { x: -40, y: 0, w: 60, h: 560, kind: 'moonashlar' },
      { x: -40, y: 760, w: 60, h: 240, kind: 'moonashlar' },
      // Right wall opening y=560..760 east to Escalera de Vigilia
      { x: 2740, y: 0, w: 80, h: 560, kind: 'moonashlar' },
      { x: 2740, y: 760, w: 80, h: 240, kind: 'moonashlar' },
      // Ceiling
      { x: -40, y: -40, w: 2880, h: 90, kind: 'moonashlar' },
      // Main street floor
      { x: -40, y: 760, w: 2880, h: 220, kind: 'moonashlar' },
      // Taut silver-wire elevated rooftop walkways
      { x: 360, y: 590, w: 300, h: 22, kind: 'silverledge', oneWay: true },
      { x: 760, y: 470, w: 290, h: 22, kind: 'silverledge', oneWay: true },
      { x: 1620, y: 575, w: 290, h: 22, kind: 'silverledge', oneWay: true },
      { x: 1990, y: 455, w: 300, h: 22, kind: 'silverledge', oneWay: true },
    ],
    bouncePads: [
      { id: 'bp_cuerdas_1', x: 520, y: 746, w: 120, power: 820 },
      { id: 'bp_cuerdas_2', x: 1730, y: 746, w: 120, power: 840 },
    ],
    breakableWalls: [],
    spikes: [],
    exits: [
      {
        id: 'exit_cuerdas_to_comun',
        x: -20,
        y: 560,
        w: 45,
        h: 200,
        targetRoom: 'comun_lunar',
        targetX: 3060,
        targetY: 705,
        direction: 'left',
      },
      {
        id: 'exit_cuerdas_to_escalera',
        x: 2725,
        y: 560,
        w: 45,
        h: 200,
        targetRoom: 'escalera_vigilia',
        targetX: 90,
        targetY: 1125,
        direction: 'right',
      },
    ],
    doors: [
      {
        id: 'door_cuerdas_to_taller',
        x: 1320,
        y: 630,
        w: 84,
        h: 130,
        label: 'Entrar · Taller de Hilos de Plata',
        targetRoom: 'taller_hilos',
        targetX: 220,
        targetY: 705,
      },
    ],
    loreTablets: [
      {
        id: 'lore_cuerdas_ritmo',
        x: 910,
        y: 470,
        title: 'Estela de la Cuerda Tensa',
        subtitle: 'Grabada con marcas de pulso',
        kind: 'mesoStele',
        lines: [
          '«Templamos hilo de plata sobre los techos para oír si el viento traía frío antes de que bajara a la plaza.»',
          '«Desde la noche en que el proyector brilló por primera vez, las cuerdas vibran solas cada veintisiete pasos. Nadie las toca.»',
          '«Dicen los viejos tejedores que el pavimento recuerda los talones pacientes y los devuelve más alto.»',
        ],
      },
    ],
    braziers: [{ id: 'brazier_cuerdas', x: 240, y: 760, name: 'Brasero de las Cuerdas' }],
    pickups: [
      coin('coin_cuerdas_west', 490, 568, 8),
      coin('coin_cuerdas_east', 2140, 433, 10),
      coin('coin_cuerdas_floor', 1940, 738, 8),
    ],
    gates: [],
    enemies: [
      { id: 'e_cuerdas_acolyte_1', kind: 'moonAcolyte', x: 760, y: 702, patrolMinX: 650, patrolMaxX: 1020 },
      { id: 'e_cuerdas_acolyte_2', kind: 'moonAcolyte', x: 2240, y: 702, patrolMinX: 2040, patrolMaxX: 2560 },
      { id: 'e_cuerdas_scarab_1', kind: 'crystalScarab', x: 1840, y: 531, patrolMinX: 1640, patrolMaxX: 1900 },
    ],
    npcs: [
      {
        id: 'npc_hiladora_naya',
        name: 'Hiladora Naya',
        title: 'Guardiana de los Alambres',
        x: 1120,
        y: 760,
        visual: 'moonConvert',
        facing: 1,
        introLines: [
          '¿Oyes cómo cantan los hilos sobre el tejado? Antes solo servían para colgar lámparas.',
          'Cuando el niño tararea, todas las cuerdas del barrio contestan la misma nota que le falta. Nadie sabe quién empieza.',
          'Si quieres ver cómo trenzan la plata, la puerta del Taller de Hilos está abierta aquí al lado.',
        ],
        repeatLines: [
          'Al este sube la Escalera de Vigilia. Veintisiete peldaños hasta el Ocular Mayor.',
        ],
        hostileLines: [
          'Los hilos tiemblan cuando pasas cerca… Melchor tenía razón sobre el olor de tu capa.',
        ],
      },
      {
        // Awake under the wires until the pilgrim has told him how a place sounds (two scenes,
        // see choirLore.ts). Then he climbs to the Ocular, asleep, and leaves the Barrio.
        id: 'npc_nino_luna',
        name: 'El Niño de la Luna',
        title: 'Larva nacida la primera noche del espejo',
        x: 1510,
        y: 760,
        visual: 'moonChild',
        facing: -1,
        hidesWithFlag: 'nino_luna_listened',
        introLines: [
          '*(Está sentado al pie de la antena, con la cabeza ladeada hacia los alambres. No te mira: escucha.)*',
          '¿Tú vienes de lejos? A mí me gusta cuando alguien me cuenta un lugar. Así puedo dormirlo esta noche.',
          '¿Cómo suena el este? Yo solo conozco el de las cuerdas: zumban cuando respiro.',
        ],
        repeatLines: [
          'Cuando cierre los ojos lo voy a soñar. Así duermo los lugares: de día los oigo, de noche los sueño.',
        ],
        hostileLines: [
          '*(No se aparta. Tantea el suelo junto a él, como quien ofrece un sitio a alguien que no ve.)*',
        ],
      },
    ],
    props: [
      { x: 140, y: 760, kind: 'silverWireReel', scale: 1.05 },
      { x: 320, y: 760, kind: 'moonBanner', scale: 1.05 },
      { x: 480, y: 760, kind: 'tubeLamp', scale: 1.0 },
      { x: 680, y: 760, kind: 'silverSpool', scale: 0.95 },
      { x: 860, y: 760, kind: 'relayDish', scale: 1.0 },
      { x: 1050, y: 760, kind: 'watchStepChime', scale: 1.0 },
      { x: 1210, y: 760, kind: 'tubeLamp', scale: 0.95 },
      { x: 1620, y: 760, kind: 'silverWireReel', scale: 1.0, flip: true },
      { x: 1920, y: 760, kind: 'condenserColumn', scale: 0.92 },
      { x: 2040, y: 760, kind: 'moonBanner', scale: 1.1 },
      { x: 2340, y: 760, kind: 'relayDish', scale: 1.08, flip: true },
      { x: 2480, y: 760, kind: 'silverSpool', scale: 1.05 },
      { x: 2630, y: 760, kind: 'tubeLamp', scale: 1.0 },
      { x: 540, y: 50, kind: 'hangingLantern', scale: 1.05 },
      { x: 1480, y: 50, kind: 'hangingLantern', scale: 1.1 },
      { x: 2260, y: 50, kind: 'hangingLantern', scale: 1.05 },
    ],
  },

  // 2) Taller de Hilos — cozy indoor mini-room entered from Barrio de las Cuerdas
  taller_hilos: {
    id: 'taller_hilos',
    name: 'Taller de Hilos de Plata',
    subtitle: 'Bobinas, tiza y los planos del gran espejo',
    biome: 'moonCommune',
    width: 1500,
    height: 860,
    mapX: 22,
    mapY: 3,
    mapW: 1,
    mapH: 1,
    ambientLight: 0.72,
    starDensity: 0,
    music: 'moonStrings',
    platforms: [
      { x: -40, y: 0, w: 60, h: 860, kind: 'moonashlar' },
      { x: 1480, y: 0, w: 60, h: 860, kind: 'moonashlar' },
      { x: -40, y: -40, w: 1580, h: 95, kind: 'moonashlar' },
      { x: -40, y: 760, w: 1580, h: 120, kind: 'moonashlar' },
      // Work loft shelf
      { x: 640, y: 580, w: 460, h: 22, kind: 'silverledge', oneWay: true },
    ],
    breakableWalls: [],
    spikes: [],
    exits: [],
    doors: [
      {
        id: 'door_taller_to_cuerdas',
        x: 180,
        y: 630,
        w: 84,
        h: 130,
        label: 'Salir · Barrio de las Cuerdas',
        targetRoom: 'barrio_cuerdas',
        targetX: 1350,
        targetY: 705,
      },
    ],
    loreTablets: [
      {
        id: 'lore_taller_espejo',
        x: 870,
        y: 580,
        title: 'Pliego de Pulido',
        subtitle: 'Notas al margen de Melchor',
        kind: 'mesoStele',
        lines: [
          '«El espejo cóncavo debía reflejar únicamente la rueda pálida. No está diseñado para amplificar voces.»',
          '«Sin embargo, cuando la larva duerme debajo del haz, la plata recoge algo que está DETRÁS de la Luna, no en ella.»',
          '«Si alguna vez canta la nana entera, hay que cortar los cables aunque se rompa la lente.»',
        ],
      },
    ],
    braziers: [{ id: 'brazier_taller', x: 390, y: 760, name: 'Lámpara del Taller' }],
    pickups: [
      coin('coin_taller_shelf', 980, 558, 12),
      {
        id: 'pickup_vessel_taller',
        x: 1240,
        y: 700,
        kind: 'vesselShard',
        name: 'Carrete de Plata Muda',
        description: 'Aumenta permanentemente tu reserva de Lucidez (+33). Guardado en aceite frío por el tejedor.',
      },
    ],
    gates: [],
    enemies: [],
    npcs: [
      {
        id: 'npc_tejedor_olin',
        name: 'Tejedor Olin',
        title: 'Artesano de los Aros',
        x: 980,
        y: 760,
        visual: 'moonConvert',
        facing: -1,
        introLines: [
          'Pasa sin hacer ruido, viajero. Aquí trenzamos las cuerdas que sostienen el Ocular Mayor.',
          'Yo mismo limé los cinco aros de plata. Nunca entendí por qué Melchor pidió que sonaran en la menor.',
          '«Porque es el tono en el que las madres callan», me contestó. Yo no supe qué decir.',
        ],
        repeatLines: [
          'Cinco aros limé, y ninguno suena igual cuando el niño duerme encima. Ve a saber qué oye.',
        ],
        hostileLines: [
          'No vayas a romper los carretes… los necesitamos aunque la lente se quiebre.',
        ],
      },
    ],
    props: [
      { x: 222, y: 760, kind: 'circularArch', scale: 1.0 },
      { x: 470, y: 760, kind: 'draftingTable', scale: 1.05 },
      { x: 635, y: 760, kind: 'silverWireReel', scale: 1.08 },
      { x: 890, y: 760, kind: 'controlConsole', scale: 0.95 },
      { x: 1050, y: 760, kind: 'silverSpool', scale: 1.0 },
      { x: 1170, y: 760, kind: 'moonChalk', scale: 1.05 },
      { x: 1320, y: 760, kind: 'silverWireReel', scale: 0.95, flip: true },
      { x: 690, y: 580, kind: 'brassAstrolabe', scale: 0.85 },
      { x: 1075, y: 580, kind: 'tubeLamp', scale: 0.88 },
      { x: 480, y: 55, kind: 'hangingLantern', scale: 1.05 },
      { x: 960, y: 55, kind: 'hangingLantern', scale: 1.05 },
    ],
  },

  // 3) Escalera de Vigilia — 27-step climb to El Ocular Mayor
  escalera_vigilia: {
    id: 'escalera_vigilia',
    name: 'Escalera de Vigilia',
    subtitle: 'Veintisiete peldaños entre el Común y el gran ojo de plata',
    biome: 'moonObservatory',
    width: 1800,
    height: 1280,
    mapX: 24,
    mapY: 1,
    mapW: 1,
    mapH: 2,
    ambientLight: 0.56,
    starDensity: 0.24,
    music: 'moonStrings',
    platforms: [
      // Left wall: lower opening y=980..1180 back to Barrio de las Cuerdas
      { x: -40, y: 0, w: 60, h: 980, kind: 'moonashlar' },
      { x: -40, y: 1180, w: 60, h: 140, kind: 'moonashlar' },
      // Right wall: upper opening y=260..460 east to Ocular Mayor
      { x: 1740, y: 0, w: 80, h: 260, kind: 'moonashlar' },
      { x: 1740, y: 460, w: 80, h: 860, kind: 'moonashlar' },
      // Ceiling & Floor
      { x: -40, y: -40, w: 1880, h: 90, kind: 'moonashlar' },
      { x: -40, y: 1180, w: 1880, h: 140, kind: 'moonashlar' },
      // Climbing terraces marking the 27 vigil steps
      { x: 340, y: 1050, w: 340, h: 22, kind: 'silverledge', oneWay: true },
      { x: 820, y: 925, w: 360, h: 22, kind: 'silverledge', oneWay: true },
      { x: 240, y: 780, w: 460, h: 24, kind: 'moonashlar', oneWay: true }, // holds door to Celda de Oyentes
      { x: 880, y: 690, w: 340, h: 22, kind: 'silverledge', oneWay: true },
      { x: 460, y: 560, w: 340, h: 22, kind: 'silverledge', oneWay: true },
      // Top terrace (Step 27) leading to Ocular Mayor
      { x: 960, y: 460, w: 840, h: 28, kind: 'moonashlar' },
    ],
    bells: [
      { id: 'bell_vigilia_9', x: 990, y: 810, radius: 22, stunRadius: 210, stunDuration: 2.2, cooldown: 3.0, pitch: 0.92, hanging: true, chainTopY: 50 },
      { id: 'bell_vigilia_18', x: 630, y: 455, radius: 22, stunRadius: 210, stunDuration: 2.2, cooldown: 3.0, pitch: 1.18, hanging: true, chainTopY: 50 },
    ],
    breakableWalls: [],
    spikes: [],
    exits: [
      {
        id: 'exit_escalera_to_cuerdas',
        x: -20,
        y: 980,
        w: 45,
        h: 200,
        targetRoom: 'barrio_cuerdas',
        targetX: 2660,
        targetY: 705,
        direction: 'left',
      },
      {
        id: 'exit_escalera_to_ocular',
        x: 1725,
        y: 260,
        w: 45,
        h: 200,
        targetRoom: 'ocular_mayor',
        targetX: 95,
        targetY: 695,
        direction: 'right',
      },
    ],
    doors: [
      {
        id: 'door_escalera_to_celda',
        x: 340,
        y: 650,
        w: 84,
        h: 130,
        label: 'Entrar · Celda de los Oyentes',
        targetRoom: 'celda_oyentes',
        targetX: 1180,
        targetY: 685,
      },
    ],
    loreTablets: [
      {
        id: 'lore_escalera_27',
        x: 1180,
        y: 460,
        title: 'Peldaño Vigésimo Séptimo',
        subtitle: 'Sin número grabado',
        kind: 'mesoStele',
        lines: [
          '«Cada paso cuenta una sílaba de la nana. El veintisiete no tiene marca porque ahí termina la mitad que conocemos.»',
          '«Quien cruce el arco hacia el Ocular oirá la respuesta antes de ver la cuna.»',
        ],
      },
    ],
    braziers: [
      { id: 'brazier_escalera_top', x: 1460, y: 460, name: 'Brasero del Peldaño 27' },
    ],
    pickups: [
      coin('coin_escalera_mid', 1040, 668, 10),
      coin('coin_escalera_low', 480, 1028, 8),
    ],
    gates: [],
    enemies: [
      { id: 'e_esc_acolyte_1', kind: 'moonAcolyte', x: 960, y: 867, patrolMinX: 840, patrolMaxX: 1140 },
      { id: 'e_esc_acolyte_2', kind: 'moonAcolyte', x: 610, y: 502, patrolMinX: 480, patrolMaxX: 760 },
    ],
    props: [
      { x: 220, y: 1180, kind: 'watchStepChime', scale: 1.0 },
      { x: 770, y: 1180, kind: 'condenserColumn', scale: 1.0 },
      { x: 1380, y: 1180, kind: 'condenserColumn', scale: 1.08, flip: true },
      { x: 1000, y: 925, kind: 'watchStepChime', scale: 0.95 },
      { x: 1130, y: 925, kind: 'tubeLamp', scale: 0.92 },
      { x: 560, y: 780, kind: 'moonBanner', scale: 0.95 },
      { x: 950, y: 690, kind: 'relayDish', scale: 0.92 },
      { x: 1080, y: 460, kind: 'brassAstrolabe', scale: 1.0 },
      { x: 1320, y: 460, kind: 'watchStepChime', scale: 1.1 },
      { x: 1620, y: 460, kind: 'moonBanner', scale: 1.15 },
      { x: 380, y: 50, kind: 'hangingLantern', scale: 1.05 },
      { x: 1200, y: 50, kind: 'hangingLantern', scale: 1.1 },
    ],
  },

  // 4) Celda de los Oyentes — quiet listening mini-room entered from Escalera de Vigilia
  celda_oyentes: {
    id: 'celda_oyentes',
    name: 'Celda de los Oyentes',
    subtitle: 'Una cámara circular para oír sin mirar arriba',
    biome: 'moonObservatory',
    width: 1400,
    height: 820,
    mapX: 23,
    mapY: 1,
    mapW: 1,
    mapH: 1,
    ambientLight: 0.58,
    starDensity: 0.3,
    music: 'moonStrings',
    platforms: [
      { x: -40, y: 0, w: 60, h: 820, kind: 'moonashlar' },
      { x: 1380, y: 0, w: 60, h: 820, kind: 'moonashlar' },
      { x: -40, y: -40, w: 1480, h: 90, kind: 'moonashlar' },
      { x: -40, y: 740, w: 1480, h: 120, kind: 'moonashlar' },
      { x: 420, y: 590, w: 460, h: 22, kind: 'silverledge', oneWay: true },
    ],
    breakableWalls: [],
    spikes: [],
    exits: [],
    doors: [
      {
        id: 'door_celda_to_escalera',
        x: 1160,
        y: 610,
        w: 84,
        h: 130,
        label: 'Salir · Escalera de Vigilia',
        targetRoom: 'escalera_vigilia',
        targetX: 380,
        targetY: 725,
      },
    ],
    loreTablets: [
      {
        id: 'lore_celda_oyentes',
        x: 650,
        y: 740,
        title: 'Cuaderno de los Oyentes',
        subtitle: 'Costumbres de la vigilia',
        kind: 'mesoStele',
        lines: [
          '«Uno: no mires directamente los ojos de arriba mientras el espejo gira.»',
          '«Dos: si una canción empieza a mecerte, corta el aire antes de cerrar los párpados.»',
          '«Tres: recuerda que el niño nunca pidió este coro. Solo sueña lo que la plata le repite.»',
        ],
      },
    ],
    braziers: [{ id: 'brazier_celda', x: 1020, y: 740, name: 'Brasero de Vigilia' }],
    pickups: [
      coin('coin_celda_top', 500, 568, 10),
      {
        id: 'pickup_relic_diapason',
        x: 650,
        y: 530,
        kind: 'relic',
        name: 'Diapasón de Plata',
        description: 'Pequeña horquilla lunar afinada en la mitad que falta de la nana. Vibra cuando algo escucha.',
      },
    ],
    gates: [],
    enemies: [],
    npcs: [
      {
        id: 'npc_oyente_tlaloc',
        name: 'Oyente Tlaloc',
        title: 'Escucha del Ocular',
        x: 420,
        y: 740,
        visual: 'moonConvert',
        facing: 1,
        introLines: [
          'Shh… pon la mano sobre el cuenco. ¿Lo sientes? El agua ya no tiembla como antes.',
          'Cada vez que Melchor enciende el espejo grande, alguien muy lejos baja la cabeza para escuchar.',
          'Dicen que la mitad que falta no se canta: se sueña. Por eso nadie quiere que el niño despierte de golpe.',
        ],
        repeatLines: [
          'Arriba cantan cinco aros y una cuna. Si alguna vez subes, escucha antes de tocar nada.',
        ],
        hostileLines: [
          'Tu capa huele al hilo viejo… pero incluso tú necesitas callar antes de cruzar esa puerta.',
        ],
      },
    ],
    props: [
      { x: 260, y: 740, kind: 'silenceBowl', scale: 1.1 },
      { x: 520, y: 740, kind: 'moonBanner', scale: 0.95 },
      { x: 760, y: 740, kind: 'controlConsole', scale: 1.0 },
      { x: 890, y: 740, kind: 'silverSpool', scale: 1.0 },
      { x: 1200, y: 740, kind: 'circularArch', scale: 1.0 },
      { x: 470, y: 590, kind: 'tubeLamp', scale: 0.9 },
      { x: 820, y: 590, kind: 'brassAstrolabe', scale: 1.05 },
      { x: 700, y: 50, kind: 'hangingLantern', scale: 1.05 },
    ],
  },

  // 5) El Ocular Mayor — mandatory Act 2 rhythm boss arena (El Coro de Plata)
  ocular_mayor: {
    id: 'ocular_mayor',
    name: 'El Ocular Mayor',
    subtitle: 'La cúpula de plata donde duerme el eco que nadie cantó',
    biome: 'moonObservatory',
    width: 1920,
    height: 900,
    mapX: 25,
    mapY: 1,
    mapW: 2,
    mapH: 1,
    isBossRoom: true,
    bossKind: 'moonChoir',
    bossSpawn: { x: 960, y: 750, arenaMinX: 160, arenaMaxX: 1760, floorY: 750 },
    ambientLight: 0.52,
    starDensity: 0.36,
    music: 'moonChoirBoss',
    platforms: [
      // Left wall opening y=550..750 back to Escalera de Vigilia
      { x: -40, y: 0, w: 60, h: 550, kind: 'moonashlar' },
      { x: -40, y: 750, w: 60, h: 190, kind: 'moonashlar' },
      // Right sealed wall (the eastern arch toward the Mar de Sal is still closed)
      { x: 1860, y: 0, w: 80, h: 940, kind: 'moonashlar' },
      // Ceiling
      { x: -40, y: -40, w: 2000, h: 90, kind: 'moonashlar' },
      // Arena floor
      { x: -40, y: 750, w: 2000, h: 190, kind: 'moonashlar' },
      // Side rope scaffolds where Melchor climbs during Phase 2 ("Coda")
      { x: 240, y: 495, w: 220, h: 20, kind: 'silverledge', oneWay: true },
      { x: 1460, y: 495, w: 220, h: 20, kind: 'silverledge', oneWay: true },
      // Flanking aerial reach ledges framing the Moon Child stasis dome (clear view of all Song Rings!)
      { x: 590, y: 610, w: 195, h: 20, kind: 'silverledge', oneWay: true },
      { x: 1135, y: 610, w: 195, h: 20, kind: 'silverledge', oneWay: true },
    ],
    breakableWalls: [],
    spikes: [],
    exits: [
      {
        id: 'exit_ocular_to_escalera',
        x: -20,
        y: 550,
        w: 45,
        h: 200,
        targetRoom: 'escalera_vigilia',
        targetX: 1650,
        targetY: 405,
        direction: 'left',
      },
    ],
    loreTablets: [],
    braziers: [{ id: 'brazier_ocular', x: 180, y: 750, name: 'Brasero del Ocular' }],
    pickups: [],
    gates: [],
    enemies: [],
    npcs: [
      {
        id: 'npc_melchor_ocular',
        name: 'Melchor',
        title: 'Ingeniero de la Luna Naciente',
        x: 340,
        y: 750,
        visual: 'moonEngineer',
        facing: 1,
        // Staged from worldInteractions (empty cradle → boy asleep in it → after the Coro)
        hideWhileBossFight: true,
        introLines: [
          'El niño subió dormido y la plata lo hizo suyo. Mira cómo lo mece.',
          'No le hagas nada. El canto no está en él: está en los cinco aros que giran a su alrededor. Rompe los aros y la nana se quiebra.',
          'Golpea cuando brillen, al compás. Si algo empieza a arrullarte, córtalo de un tajo. Y cuando la canción crezca, yo corto cables: entonces los aros quedan blandos.',
        ],
        repeatLines: [
          'Los aros aguardan. Cuando quieras.',
        ],
        hostileLines: [
          'Hazlo por el niño o hazlo por ti, pero no dejes que esa canción termine sola.',
        ],
        question: {
          options: [
            {
              id: 'opt_start_choir',
              label: 'Romper el coro de plata',
              tone: 'warning',
              startsMoonChoir: true,
              nextLines: [
                'Ahora. Escucha el hueco entre nota y nota: ahí es donde se golpea.',
              ],
            },
            {
              id: 'opt_wait_choir',
              label: 'Escuchar un momento más',
              tone: 'normal',
              nextLines: [
                'Tómate un respiro. Los aros aguardan.',
              ],
            },
          ],
        },
      },
      {
        // Awake after the Coro: the exchange and the Nota (choirLore.ts)
        id: 'npc_nino_ocular',
        name: 'El Niño de la Luna',
        title: 'Larva del primer espejo',
        x: 1040,
        y: 750,
        visual: 'moonChild',
        facing: -1,
        requiresFlag: 'moon_choir_broken',
        introLines: [
          '*(Parpadea como quien sale de un agua muy larga. Te mira la capa, no la cara.)*',
          'Un señor de casco dice que rompiste la nana sin tocarme. Gracias. No sé bien por qué, pero gracias.',
          'La nota que solté… cuídala. Es lo único que he cantado en la vida.',
        ],
        repeatLines: [
          '¿Otra nana? No. Prefiero que me cuenten lugares.',
        ],
        hostileLines: [
          '*(Se sienta junto a la cuna rota, de espaldas a todo, y se pone a escuchar las cuerdas.)*',
        ],
      },
    ],
    props: [
      { x: 110, y: 750, kind: 'condenserColumn', scale: 0.98 },
      { x: 270, y: 750, kind: 'silverRopeScaffold', scale: 1.0 },
      { x: 520, y: 750, kind: 'moonBanner', scale: 1.0 },
      { x: 645, y: 750, kind: 'controlConsole', scale: 0.95 },
      { x: 960, y: 750, kind: 'brokenMoonProjector', scale: 1.1 },
      { x: 1275, y: 750, kind: 'controlConsole', scale: 0.95, flip: true },
      { x: 1400, y: 750, kind: 'moonBanner', scale: 1.0, flip: true },
      { x: 1570, y: 750, kind: 'silverRopeScaffold', scale: 1.0, flip: true },
      { x: 1760, y: 750, kind: 'condenserColumn', scale: 0.98, flip: true },
      { x: 960, y: 50, kind: 'hangingLantern', scale: 1.15 },
    ],
  },

  // 6) Embarcadero Hundido — flooded dock mini-room entered via door in Barrio de los Canales (Beat 4 boat)
  embarcadero_hundido: {
    id: 'embarcadero_hundido',
    name: 'Embarcadero Hundido',
    subtitle: 'Muelle sumergido donde aún flota la última barca hacia el Mar de Sal',
    biome: 'cenote',
    width: 1800,
    height: 920,
    mapX: 18,
    mapY: 4,
    mapW: 1,
    mapH: 1,
    ambientLight: 0.56,
    starDensity: 0.08,
    music: 'cenote',
    platforms: [
      { x: -40, y: 0, w: 60, h: 920, kind: 'mesostone' },
      { x: 1780, y: 0, w: 60, h: 920, kind: 'mesostone' },
      { x: -40, y: -40, w: 1880, h: 95, kind: 'mesostone' },
      // Deep flooded floor
      { x: -40, y: 840, w: 1880, h: 120, kind: 'mesostone' },
      // West arrival dock
      { x: -40, y: 660, w: 460, h: 180, kind: 'mesostone' },
      // Mid stone pier
      { x: 760, y: 660, w: 280, h: 180, kind: 'mesostone' },
      // East boat dock
      { x: 1320, y: 660, w: 520, h: 180, kind: 'mesostone' },
      // Overhead rope-bridge shortcut
      { x: 520, y: 525, w: 240, h: 22, kind: 'antbridge', oneWay: true },
      { x: 1040, y: 525, w: 260, h: 22, kind: 'antbridge', oneWay: true },
    ],
    waterZones: [
      { id: 'wz_emb_w', x: 420, y: 700, w: 340, h: 140, kind: 'cenote', flowVx: 135 },
      { id: 'wz_emb_e', x: 1040, y: 700, w: 280, h: 140, kind: 'cenote', flowVx: -90 },
    ],
    breakableWalls: [],
    spikes: [],
    exits: [],
    doors: [
      {
        id: 'door_embarcadero_to_canales',
        x: 180,
        y: 530,
        w: 84,
        h: 130,
        label: 'Salir · Barrio de los Canales',
        targetRoom: 'barrio_canales',
        targetX: 690,
        targetY: 725,
      },
    ],
    loreTablets: [
      {
        id: 'lore_embarcadero_sal',
        x: 900,
        y: 660,
        title: 'Registro del Muelle Oriental',
        subtitle: 'Pintura lavada por la sal',
        kind: 'mesoStele',
        lines: [
          '«Dos rumbos salen de esta costa. El de la sal se navega. El otro, el de la danza, solo se cuenta.»',
          '«Aquí dejamos la última barca amarrada con brea. Solo espera a alguien que traiga la nota correcta.»',
        ],
      },
    ],
    braziers: [{ id: 'brazier_embarcadero', x: 340, y: 660, name: 'Farol del Muelle Hundido' }],
    pickups: [
      coin('coin_emb_mid', 640, 503, 10),
      coin('coin_emb_east', 1170, 503, 10),
      {
        id: 'pickup_boat_key',
        x: 1580,
        y: 605,
        kind: 'boatKey',
        name: 'La Última Barca',
        description: 'Llave de brea y remo de la última barca del muelle. La noche que la amarraron nadie volvió a cantar aquí.',
      },
    ],
    gates: [],
    enemies: [
      { id: 'e_emb_skimmer_1', kind: 'cenoteSkimmer', x: 580, y: 685, patrolMinX: 450, patrolMaxX: 730 },
      { id: 'e_emb_skimmer_2', kind: 'cenoteSkimmer', x: 1180, y: 685, patrolMinX: 1060, patrolMaxX: 1300 },
    ],
    props: [
      { x: 222, y: 660, kind: 'circularArch', scale: 1.0 },
      { x: 1580, y: 660, kind: 'sunkenBoat', scale: 1.15 },
      { x: 820, y: 660, kind: 'cenoteReed', scale: 1.1 },
      { x: 1380, y: 660, kind: 'cenoteReed', scale: 1.05, flip: true },
      { x: 590, y: 55, kind: 'hangingRoots', scale: 1.25 },
      { x: 1180, y: 55, kind: 'hangingLantern', scale: 1.05 },
    ],
  },
};
