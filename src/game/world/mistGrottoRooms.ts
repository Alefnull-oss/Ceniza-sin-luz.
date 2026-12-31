import type { PickupItem, RoomDef } from '../types';

const coin = (id: string, x: number, y: number, amount: number): PickupItem => ({
  id,
  x,
  y,
  kind: 'naurei',
  name: 'Naureis',
  description: 'Moneda de cobre pulido arrastrada por las corrientes del cenote hacia el abismo.',
  amount,
});

export type MistGrottoRoomId =
  | 'foso_esmeralda'
  | 'galeria_raices_verdes'
  | 'camara_niebla_venenosa';

export const MIST_GROTTO_ROOMS: Record<MistGrottoRoomId, RoomDef> = {
  // 1) Vertical sinkhole shaft opening straight beneath cenote_gruta_verde ("es un agujero")
  foso_esmeralda: {
    id: 'foso_esmeralda',
    name: 'Foso Esmeralda',
    subtitle: 'La sima oculta bajo la Gruta de las Cascadas',
    biome: 'cenote',
    width: 1960,
    height: 1320,
    mapX: 13,
    mapY: 6,
    mapW: 2,
    mapH: 1,
    isSecret: true,
    ambientLight: 0.62,
    starDensity: 0.05,
    music: 'cenoteParkour',
    platforms: [
      // Left solid karst cliff
      { x: -40, y: 0, w: 60, h: 1360, kind: 'mossystone' },
      // Right wall split with doorway opening y=920..1120 to Galería de la Niebla Jade
      { x: 1900, y: 0, w: 80, h: 920, kind: 'mossystone' },
      { x: 1900, y: 1120, w: 80, h: 240, kind: 'mossystone' },
      // Ceiling split by sinkhole drop shaft x=760..1000 matching cenote_gruta_verde
      { x: -40, y: -40, w: 800, h: 90, kind: 'mossystone' },
      { x: 1000, y: -40, w: 1000, h: 90, kind: 'mossystone' },
      // Solid floor basin
      { x: -40, y: 1120, w: 2040, h: 240, kind: 'mossystone' },

      // West landing shelf & vertical return ascent path (left wall → top shaft)
      { x: 760, y: 215, w: 240, h: 22, kind: 'bamboobridge', oneWay: true },
      { x: 470, y: 370, w: 210, h: 22, kind: 'bamboobridge', oneWay: true },
      { x: 780, y: 505, w: 190, h: 24, kind: 'mossystone', oneWay: true, id: 'cr_foso_1', crumble: true, crumbleDelay: 0.65 },
      { x: 1060, y: 610, w: 190, h: 22, kind: 'bamboobridge', oneWay: true },
      { x: 640, y: 745, w: 220, h: 24, kind: 'mossystone', oneWay: true },
      { x: 320, y: 890, w: 240, h: 22, kind: 'bamboobridge', oneWay: true, supportsToY: 1120 },
      { x: 1090, y: 885, w: 180, h: 24, kind: 'mossystone', oneWay: true, id: 'cr_foso_2', crumble: true, crumbleDelay: 0.62 },
      // East exit ridge & raised lore overlook
      { x: 1380, y: 950, w: 240, h: 22, kind: 'bamboobridge', oneWay: true, supportsToY: 1120 },
      { x: 1480, y: 770, w: 240, h: 22, kind: 'mossystone', oneWay: true },
      // Safe entry floor island in the emerald pool
      { x: 720, y: 1020, w: 280, h: 100, kind: 'mossystone' },
      { x: 1580, y: 1120, w: 380, h: 200, kind: 'mossystone' },
    ],
    bouncePads: [
      { id: 'bp_foso_bottom', x: 744, y: 998, w: 72, power: 920 },
      { id: 'bp_foso_mid', x: 660, y: 723, w: 72, power: 900 },
      { id: 'bp_foso_high', x: 492, y: 348, w: 72, power: 880 },
    ],
    waterZones: [
      { id: 'wz_foso_west', x: 20, y: 1030, w: 700, h: 90, kind: 'cenote', flowVx: 0 },
      { id: 'wz_foso_east', x: 1000, y: 1030, w: 580, h: 90, kind: 'cenote', flowVx: 60 },
    ],
    breakableWalls: [],
    spikes: [
      { x: 1120, y: 1100, w: 150, h: 20, orientation: 'up', pogoable: true },
    ],
    exits: [
      {
        id: 'exit_foso_to_gruta',
        x: 760,
        y: -15,
        w: 240,
        h: 50,
        targetRoom: 'cenote_gruta_verde',
        targetX: 1030,
        targetY: 858,
        direction: 'up',
      },
      {
        id: 'exit_foso_to_galeria',
        x: 1885,
        y: 920,
        w: 55,
        h: 200,
        targetRoom: 'galeria_raices_verdes',
        targetX: 88,
        targetY: 675,
        direction: 'right',
      },
    ],
    loreTablets: [
      {
        id: 'lore_foso_esmeralda',
        x: 1600,
        y: 770,
        title: 'Aviso del Pozo Jade',
        subtitle: 'Inscripción antigua grabada en cedro húmedo',
        kind: 'bambooScroll',
        lines: [
          'Humo en el fondo,\ndos filos perforados:\nduerme el espíritu.',
          '«Más allá de la raíz ahogada reposan 毒雾子母刀: los sables madre-hijo de niebla venenosa.»',
          '«No obedecen a quien solo busca poder. Primero deberás medir tu filo contra el avatar que viste su yelmo agujereado.»',
        ],
      },
    ],
    braziers: [],
    pickups: [
      coin('coin_foso_1', 575, 340, 10),
      coin('coin_foso_2', 1155, 580, 12),
      coin('coin_foso_3', 1495, 920, 10),
      coin('coin_foso_4', 860, 990, 14),
    ],
    gates: [],
    enemies: [
      { id: 'e_foso_skimmer_1', kind: 'cenoteSkimmer', x: 340, y: 1010, patrolMinX: 90, patrolMaxX: 660 },
      { id: 'e_foso_skimmer_2', kind: 'cenoteSkimmer', x: 1320, y: 1010, patrolMinX: 1040, patrolMaxX: 1520 },
      { id: 'e_foso_mite_1', kind: 'crystalMite', x: 820, y: 996, patrolMinX: 740, patrolMaxX: 960 },
    ],
    props: [
      { x: 180, y: 50, kind: 'hangingMossCurtain', height: 180 },
      { x: 320, y: 50, kind: 'cenoteWaterfall', scale: 1.4 },
      { x: 520, y: 50, kind: 'hangingRoots', scale: 1.75 },
      { x: 1120, y: 50, kind: 'cenoteWaterfall', scale: 1.3 },
      { x: 1380, y: 50, kind: 'hangingMossCurtain', height: 165 },
      { x: 1620, y: 50, kind: 'hangingRoots', scale: 1.6 },
      { x: 240, y: 1030, kind: 'cenoteLily', scale: 1.2 },
      { x: 1220, y: 1030, kind: 'cenoteLily', scale: 1.1 },
      { x: 780, y: 1020, kind: 'crimsonCaveCrystal', scale: 0.95 },
      { x: 1500, y: 770, kind: 'crimsonCaveCrystal', scale: 0.72 },
      { x: 1710, y: 1120, kind: 'stoneLantern', scale: 1.05 },
      { x: 1800, y: 1120, kind: 'crimsonCaveCrystal', scale: 0.85 },
    ],
  },

  // 2) Sunken Jade-Poison Ruin Hall with checkpoint brazier before the optional boss arena
  galeria_raices_verdes: {
    id: 'galeria_raices_verdes',
    name: 'Galería de la Niebla Jade',
    subtitle: 'Corredor de acero viejo y esporas esmeralda',
    biome: 'cenote',
    width: 2460,
    height: 940,
    mapX: 15,
    mapY: 6,
    mapW: 2,
    mapH: 1,
    isSecret: true,
    ambientLight: 0.56,
    starDensity: 0.04,
    music: 'depths',
    platforms: [
      // Left wall split opening y=540..740 back to Foso Esmeralda
      { x: -40, y: 0, w: 60, h: 540, kind: 'mossystone' },
      { x: -40, y: 740, w: 60, h: 240, kind: 'mossystone' },
      // Right wall split opening y=540..740 into Santuario de la Niebla Venenosa
      { x: 2400, y: 0, w: 80, h: 540, kind: 'mossystone' },
      { x: 2400, y: 740, w: 80, h: 240, kind: 'mossystone' },
      // Ceiling & main floor
      { x: -40, y: -40, w: 2540, h: 86, kind: 'mossystone' },
      { x: -40, y: 740, w: 2540, h: 240, kind: 'mossystone' },

      // West ruined archway ledges
      { x: 340, y: 590, w: 220, h: 22, kind: 'bamboobridge', oneWay: true, supportsToY: 740 },
      { x: 670, y: 475, w: 200, h: 24, kind: 'mossystone', oneWay: true, id: 'cr_gal_1', crumble: true, crumbleDelay: 0.55 },
      { x: 960, y: 550, w: 240, h: 22, kind: 'bamboobridge', oneWay: true, supportsToY: 740 },
      { x: 1320, y: 490, w: 210, h: 24, kind: 'mossystone', oneWay: true, id: 'cr_gal_2', crumble: true, crumbleDelay: 0.55 },
      // Pre-boss sanctum terrace
      { x: 1680, y: 575, w: 220, h: 22, kind: 'bamboobridge', oneWay: true, supportsToY: 740 },
    ],
    bouncePads: [
      { id: 'bp_gal_1', x: 568, y: 718, w: 72, power: 820 },
    ],
    waterZones: [],
    breakableWalls: [],
    spikes: [
      { x: 740, y: 720, w: 190, h: 20, orientation: 'up', pogoable: true },
      { x: 1360, y: 720, w: 160, h: 20, orientation: 'up', pogoable: true },
    ],
    exits: [
      {
        id: 'exit_gal_to_foso',
        x: -20,
        y: 540,
        w: 45,
        h: 200,
        targetRoom: 'foso_esmeralda',
        targetX: 1815,
        targetY: 1055,
        direction: 'left',
      },
      {
        id: 'exit_gal_to_flea_arena',
        x: 2385,
        y: 540,
        w: 55,
        h: 200,
        targetRoom: 'camara_niebla_venenosa',
        targetX: 140,
        targetY: 660,
        direction: 'right',
      },
    ],
    loreTablets: [
      {
        id: 'lore_gal_pulga',
        x: 1980,
        y: 740,
        title: 'Estela del Yelmo Perforado',
        subtitle: 'Advertencia antes del santuario',
        kind: 'bambooScroll',
        lines: [
          'Cuando el filo brille en oro, retrocede y espera su pausa.',
          'Cuando la pulga salte desde la sombra para apuñalarte en el aire, golpéala antes de que caiga.',
          'Solo quien resiste la niebla esmeralda merece empuñar 毒雾子母刀.',
        ],
      },
      {
        id: 'lore_gal_discipulos',
        x: 2245,
        y: 740,
        title: 'Estela de los Discípulos Lejanos',
        subtitle: 'Grabado por una caravana que cruzó el mar',
        kind: 'bambooScroll',
        lines: [
          'Lejos, lejos de aquí,\nal otro lado del mar:\nsaltan igual que aquí.',
          '«En una tierra cuya orilla no conocemos hay escuelas donde se repite la danza del acero perforado: paso a paso, cada estación, ante un yelmo vacío que nunca responde.»',
          '«Sus seguidores jamás vieron al Avatar. Aprendieron de sombras suyas, de pulgas que beben niebla y saltan con dos filos. Y ensayan igual, aunque nadie les corrija.»',
          '«El Avatar no pide fe ni la acepta. Solo pide que nadie baile mal en su presencia.»',
        ],
      },
    ],
    braziers: [
      { id: 'brazier_galeria_niebla', x: 2115, y: 740, name: 'Brasero de la Niebla Jade' },
    ],
    pickups: [
      coin('coin_gal_1', 450, 560, 10),
      coin('coin_gal_2', 770, 445, 12),
      coin('coin_gal_3', 1080, 520, 12),
      coin('coin_gal_4', 1790, 545, 16),
      {
        id: 'pickup_mask_galeria_niebla',
        x: 1425,
        y: 446,
        kind: 'maskShard',
        name: 'Máscara de Escama Esmeralda',
        description: 'Aumenta permanentemente tu salud máxima (+1 HP). Hallada entre raíces impregnadas de veneno antiguo.',
      },
    ],
    gates: [],
    enemies: [
      { id: 'e_gal_scarab_1', kind: 'crystalScarab', x: 1090, y: 696, patrolMinX: 950, patrolMaxX: 1320 },
      { id: 'e_gal_mite_1', kind: 'crystalMite', x: 460, y: 716, patrolMinX: 180, patrolMaxX: 540 },
      { id: 'e_gal_mite_2', kind: 'crystalMite', x: 1760, y: 716, patrolMinX: 1560, patrolMaxX: 1920 },
    ],
    props: [
      { x: 120, y: 46, kind: 'hangingRoots', scale: 1.5 },
      { x: 300, y: 740, kind: 'crimsonCaveCrystal', scale: 0.9 },
      { x: 510, y: 46, kind: 'hangingMossCurtain', height: 145 },
      { x: 850, y: 46, kind: 'cenoteWaterfall', scale: 1.2 },
      { x: 1180, y: 740, kind: 'crimsonCaveCrystal', scale: 0.8 },
      { x: 1260, y: 46, kind: 'hangingRoots', scale: 1.65 },
      { x: 1620, y: 46, kind: 'hangingMossCurtain', height: 150 },
      { x: 1900, y: 740, kind: 'stoneLantern', scale: 1.0 },
      { x: 2220, y: 740, kind: 'crimsonCaveCrystal', scale: 0.95 },
      { x: 2310, y: 740, kind: 'toriiGate', scale: 0.95 },
    ],
  },

  // 3) Grand Optional Boss Arena — The Flea Avatar of 毒雾子母刀 (Dú wù zǐ mǔ dāo)
  camara_niebla_venenosa: {
    id: 'camara_niebla_venenosa',
    name: 'Santuario de la Niebla Venenosa',
    subtitle: 'Morada del espíritu de 毒雾子母刀',
    biome: 'mistSanctuary',
    width: 1820,
    height: 860,
    mapX: 17,
    mapY: 6,
    mapW: 2,
    mapH: 1,
    isSecret: true,
    isBossRoom: true,
    bossKind: 'mistFlea',
    bossSpawn: {
      x: 1180,
      y: 626,
      arenaMinX: 180,
      arenaMaxX: 1640,
      floorY: 720,
    },
    ambientLight: 0.52,
    starDensity: 0,
    music: 'mistFleaBoss',
    platforms: [
      // Left wall split opening y=520..720 back to Galería de la Niebla Jade
      { x: -40, y: 0, w: 60, h: 520, kind: 'sanctuaryStone' },
      { x: -40, y: 720, w: 60, h: 180, kind: 'sanctuaryStone' },
      // Solid right sanctuary stone wall enclosing the chamber
      { x: 1760, y: 0, w: 100, h: 900, kind: 'sanctuaryStone' },
      // High vaulted cavern ceiling
      { x: -40, y: -40, w: 1920, h: 86, kind: 'sanctuaryStone' },
      // Broad smooth carved sanctuary dueling floor
      { x: -40, y: 720, w: 1920, h: 180, kind: 'sanctuaryStone' },
      // Subtle carved jade-stone sanctuary perches for dodging Giro Mortal sweeps
      { x: 380, y: 525, w: 180, h: 20, kind: 'sanctuaryStone', oneWay: true },
      { x: 1260, y: 525, w: 180, h: 20, kind: 'sanctuaryStone', oneWay: true },
    ],
    breakableWalls: [],
    spikes: [],
    exits: [
      {
        id: 'exit_flea_arena_to_galeria',
        x: -20,
        y: 520,
        w: 45,
        h: 200,
        targetRoom: 'galeria_raices_verdes',
        targetX: 2310,
        targetY: 675,
        direction: 'left',
      },
    ],
    loreTablets: [],
    braziers: [],
    pickups: [],
    gates: [],
    enemies: [],
    props: [],
  },
};
