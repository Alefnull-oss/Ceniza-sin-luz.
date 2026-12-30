import type { RoomDef } from '../types';

export const UPPER_ROOMS: Pick<
  Record<'santuario_ojos' | 'observatorio_roto' | 'nido_estelar', RoomDef>,
  'santuario_ojos' | 'observatorio_roto' | 'nido_estelar'
> = {
  santuario_ojos: {
    id: 'santuario_ojos',
    name: 'Observatorio del Horizonte',
    subtitle: 'Cristal suspendido sobre el mar de sal negra',
    biome: 'sanctuary',
    width: 1920,
    height: 960,
    mapX: 11,
    mapY: 1,
    mapW: 2,
    mapH: 1,
    ambientLight: 0.5,
    starDensity: 1.5,
    music: 'observatory',
    platforms: [
      // Left boundary with passage y=450..700 back to Cuna del Llanto
      { x: -40, y: 0, w: 60, h: 450, kind: 'obsidian' },
      { x: -40, y: 700, w: 60, h: 280, kind: 'obsidian' },
      // Right boundary with hidden cracked conservatory seal y=490..700 -> Invernadero de los Huéspedes
      { x: 1900, y: 0, w: 60, h: 490, kind: 'obsidian' },
      { x: 1900, y: 700, w: 60, h: 280, kind: 'obsidian' },
      // Continuous observatory marble/bone floor
      { x: -40, y: 700, w: 2000, h: 280, kind: 'bone' },

      // Wing 1 (West Vestibule): Scholarly mezzanine overlooking the entrance brazier
      { x: 110, y: 555, w: 280, h: 22, kind: 'bone', oneWay: true },

      // Wing 2 (Central Meridian Rotunda): Raised astrolabe plinth supporting the brass telescope (x=720..1040)
      { x: 720, y: 676, w: 320, h: 24, kind: 'basalt' },

      // Symmetrical observatory balconies spiraling up toward the dome oculus (x=730..1030)
      { x: 520, y: 560, w: 185, h: 22, kind: 'bone', oneWay: true },
      { x: 1055, y: 560, w: 185, h: 22, kind: 'bone', oneWay: true },
      { x: 590, y: 425, w: 195, h: 22, kind: 'bone', oneWay: true },
      { x: 975, y: 425, w: 195, h: 22, kind: 'bone', oneWay: true },
      { x: 635, y: 285, w: 175, h: 22, kind: 'bone', oneWay: true },
      { x: 950, y: 285, w: 175, h: 22, kind: 'bone', oneWay: true },
      { x: 790, y: 150, w: 180, h: 22, kind: 'silk', oneWay: true },

      // Wing 3 (East Relic Alcove): Elevated astronomical pedestal dais
      { x: 1410, y: 610, w: 260, h: 90, kind: 'basalt' },

      // Ceiling with central oculus opening x=730..1030 up to Nido Estelar
      { x: -40, y: -40, w: 770, h: 80, kind: 'obsidian' },
      { x: 1030, y: -40, w: 930, h: 80, kind: 'obsidian' },
    ],
    breakableWalls: [
      {
        id: 'wall_santuario_micelio',
        x: 1884,
        y: 490,
        w: 36,
        h: 210,
        hp: 2,
        maxHp: 2,
        orientation: 'vertical',
      },
    ],
    spikes: [],
    exits: [
      {
        id: 'exit_santuario_to_camara',
        x: -20,
        y: 450,
        w: 45,
        h: 250,
        targetRoom: 'camara_arana',
        targetX: 1455,
        targetY: 645,
        direction: 'left',
      },
      {
        id: 'exit_santuario_to_nido',
        x: 730,
        y: -15,
        w: 300,
        h: 50,
        targetRoom: 'nido_estelar',
        targetX: 865,
        targetY: 640,
        direction: 'up',
      },
      {
        id: 'exit_santuario_to_micelio',
        x: 1902,
        y: 490,
        w: 45,
        h: 210,
        targetRoom: 'invernadero_micelio',
        targetX: 85,
        targetY: 645,
        direction: 'right',
      },
    ],
    loreTablets: [
      {
        id: 'lore_santuario_1',
        x: 250,
        y: 555,
        title: 'Eco del Observatorio',
        subtitle: 'Bitácora de latón · Ala oeste',
        kind: 'brassLog',
        lines: [
          'Desde esta bóveda medimos la altura exacta de cada hilo colgado sobre la sal.',
          'Al este sellamos el antiguo invernadero: las esporas blancas comenzaron a abrir ojos propios.',
          'Mucho más abajo, tras las fosas de sal y la galería hundida, dicen que la piedra aún guarda un calor extraño.',
        ],
      },
    ],
    braziers: [
      { id: 'brazier_santuario', x: 245, y: 700, name: 'Brasero del Observatorio' },
    ],
    pickups: [
      {
        id: 'pickup_relic_ojos',
        x: 1540,
        y: 552,
        kind: 'relic',
        name: 'Ojo de Porcelana',
        description: 'Reliquia sagrada. En su pupila no se refleja la arena, sino un jardín lejano.',
        lore: ['Antes del desierto negro, las estrellas eran verdaderas y ardían en silencio.'],
      },
    ],
    gates: [],
    enemies: [],
    props: [
      // West Vestibule: clean scholar desk & flanking column (well clear of brazier at x=245)
      { x: 420, y: 700, kind: 'observatoryDesk', scale: 1.05 },
      { x: 500, y: 700, kind: 'pillar', scale: 1.35 },
      // East Relic Alcove: symmetrical guardians flanking the raised dais (x=1410..1670)
      { x: 1280, y: 700, kind: 'pillar', scale: 1.35 },
      { x: 1360, y: 700, kind: 'statue', scale: 1.15 },
      { x: 1735, y: 700, kind: 'statue', scale: 1.15, flip: true },
      // Hanging false-star probes spaced evenly across the upper dome
      { x: 470, y: 120, kind: 'hangingEye', scale: 1.1 },
      { x: 1290, y: 115, kind: 'hangingEye', scale: 1.1 },
      { x: 1620, y: 135, kind: 'hangingEye', scale: 0.95 },
    ],
  },

  observatorio_roto: {
    id: 'observatorio_roto',
    name: 'Mirador del Hueso',
    subtitle: 'Torre de vigilancia rota sobre el horizonte de sal',
    biome: 'sky',
    width: 1720,
    height: 880,
    mapX: 3,
    mapY: 0,
    mapW: 2,
    mapH: 1,
    isSecret: true,
    ambientLight: 0.52,
    starDensity: 1.85,
    music: 'observatory',
    platforms: [
      { x: -40, y: 0, w: 60, h: 900, kind: 'obsidian' },
      // Right boundary with hidden cracked wall y=490..700 -> Osario del Micelio Blanco
      { x: 1700, y: 0, w: 60, h: 490, kind: 'obsidian' },
      { x: 1700, y: 700, w: 60, h: 200, kind: 'obsidian' },
      // Floor with descent shaft x=180..380 back to Dunas Origen
      { x: -40, y: 700, w: 220, h: 200, kind: 'basalt' },
      { x: 380, y: 700, w: 1380, h: 200, kind: 'basalt' },
      { x: 185, y: 696, w: 190, h: 20, kind: 'silk', oneWay: true },
      // Central astrolabe telescope deck
      { x: 640, y: 668, w: 300, h: 32, kind: 'basalt' },
      // Cohesive ascending conservatory walkways toward the east upper balcony
      { x: 990, y: 565, w: 185, h: 22, kind: 'bone', oneWay: true },
      { x: 1215, y: 455, w: 195, h: 22, kind: 'bone', oneWay: true },
      { x: 1440, y: 355, w: 215, h: 24, kind: 'bone', oneWay: true },
      // Ceiling
      { x: -40, y: -40, w: 1800, h: 75, kind: 'obsidian' },
    ],
    breakableWalls: [
      {
        id: 'wall_obs_osario',
        x: 1684,
        y: 490,
        w: 36,
        h: 210,
        hp: 3,
        maxHp: 3,
        orientation: 'vertical',
      },
    ],
    spikes: [],
    exits: [
      {
        id: 'exit_obs_to_origen',
        x: 180,
        y: 830,
        w: 200,
        h: 50,
        targetRoom: 'dunas_origen',
        targetX: 315,
        targetY: 225,
        direction: 'down',
      },
      {
        id: 'exit_obs_to_osario',
        x: 1702,
        y: 490,
        w: 45,
        h: 210,
        targetRoom: 'osario_cordyceps',
        targetX: 85,
        targetY: 645,
        direction: 'right',
      },
    ],
    loreTablets: [
      {
        id: 'lore_obs_1',
        x: 525,
        y: 700,
        title: 'Lente Agrietada',
        subtitle: 'Cuaderno de latón',
        kind: 'brassLog',
        lines: [
          'No están tan lejos como dicen. Una de ellas parpadeó y dejó caer polvo blanco.',
          'Detrás del muro este enterramos los primeros cuerpos que germinaron.',
        ],
      },
    ],
    braziers: [],
    pickups: [
      {
        id: 'pickup_mask_2',
        x: 1545,
        y: 295,
        kind: 'maskShard',
        name: 'Máscara de los Altos',
        description: 'Tu vitalidad máxima aumenta en una máscara completa (+1 HP).',
      },
    ],
    gates: [],
    enemies: [
      { id: 'e_obs_1', kind: 'moth', x: 1090, y: 315 },
    ],
    props: [
      // Ruined west shaft framing
      { x: 90, y: 700, kind: 'brokenPillar', scale: 1.35 },
      { x: 425, y: 700, kind: 'lanternPost', scale: 1.1 },
      // East annex scholarly alcove (spaced cleanly away from telescope deck x=640..940)
      { x: 1125, y: 700, kind: 'observatoryDesk', scale: 1.05 },
      { x: 1320, y: 700, kind: 'pillar', scale: 1.35 },
      { x: 1510, y: 700, kind: 'statue', scale: 1.15, flip: true },
      // Symmetrical hanging probes
      { x: 310, y: 95, kind: 'hangingEye', scale: 1.2 },
      { x: 820, y: 85, kind: 'hangingEye', scale: 1.3 },
      { x: 1380, y: 95, kind: 'hangingEye', scale: 1.2 },
    ],
  },

  nido_estelar: {
    id: 'nido_estelar',
    name: 'Bóveda de los Falsos Astros',
    subtitle: 'Donde las estrellas duermen colgadas de hilos',
    biome: 'sky',
    width: 1760,
    height: 880,
    mapX: 11,
    mapY: 0,
    mapW: 2,
    mapH: 1,
    ambientLight: 0.62,
    starDensity: 2.2,
    music: 'observatory',
    platforms: [
      { x: -40, y: 0, w: 60, h: 900, kind: 'obsidian' },
      { x: 1740, y: 0, w: 60, h: 900, kind: 'obsidian' },
      // Main terrace floor with central oculus opening x=730..1030 down to Santuario
      { x: -40, y: 700, w: 770, h: 200, kind: 'bone' },
      { x: 1030, y: 700, w: 770, h: 200, kind: 'bone' },
      { x: 730, y: 696, w: 300, h: 20, kind: 'silk', oneWay: true },
      // West elevated relic shrine terrace
      { x: 485, y: 625, w: 155, h: 22, kind: 'bone', oneWay: true },
      { x: 185, y: 565, w: 265, h: 24, kind: 'bone', oneWay: true },
      // East stepped monument dais
      { x: 1255, y: 625, w: 340, h: 75, kind: 'bone' },
      // Ascending silk platforms leading up to the torn ceiling & Act II Atalaya
      { x: 640, y: 455, w: 185, h: 20, kind: 'silk', oneWay: true },
      { x: 890, y: 315, w: 190, h: 20, kind: 'silk', oneWay: true },
      { x: 750, y: 185, w: 260, h: 20, kind: 'bone', oneWay: true },
      // Ceiling with central torn oculus opening x=740..1020 up to Atalaya de la Estrella Lejana
      { x: -40, y: -40, w: 780, h: 70, kind: 'obsidian' },
      { x: 1020, y: -40, w: 780, h: 70, kind: 'obsidian' },
    ],
    breakableWalls: [],
    spikes: [],
    exits: [
      {
        id: 'exit_nido_to_santuario',
        x: 730,
        y: 830,
        w: 300,
        h: 50,
        targetRoom: 'santuario_ojos',
        targetX: 865,
        targetY: 85,
        direction: 'down',
      },
      {
        id: 'exit_nido_to_atalaya',
        x: 740,
        y: -15,
        w: 280,
        h: 55,
        targetRoom: 'atalaya_portal',
        targetX: 880,
        targetY: 645,
        direction: 'up',
      },
    ],
    loreTablets: [
      {
        id: 'lore_nido_final',
        x: 1425,
        y: 625,
        title: 'El Corazón del Firmamento',
        subtitle: 'Telar mayor del falso cielo',
        kind: 'starLoom',
        lines: [
          'Has alcanzado los hilos que sostienen la mentira del desierto negro.',
          'Cada falsa estrella es una espora o una memoria dormida, aguardando a quien sepa romper la noche.',
          'El primer velo ha caído. Más allá de la sal, el verdadero cielo aún respira.',
        ],
      },
    ],
    braziers: [],
    pickups: [
      {
        id: 'pickup_relic_estrella',
        x: 315,
        y: 505,
        kind: 'relic',
        name: 'Crisálida de Falsa Luz',
        description: 'Reliquia primordial. Al tocarla, todas las falsas estrellas parpadean al unísono.',
        lore: ['No eran astros: eran los párpados de un mundo que temía despertar.'],
      },
    ],
    gates: [],
    enemies: [],
    props: [
      // West terrace: cairn & celestial orrery positioned well clear of relic shrine
      { x: 120, y: 700, kind: 'cairn', scale: 1.2 },
      { x: 350, y: 700, kind: 'celestialOrrery', scale: 1.15 },
      // East monument dais: flanking statues standing beside the dais, never behind the monument
      { x: 1175, y: 700, kind: 'statue', scale: 1.25 },
      { x: 1655, y: 700, kind: 'statue', scale: 1.25, flip: true },
      // Symmetrical dome crown of stitched false stars
      { x: 260, y: 110, kind: 'hangingEye', scale: 1.45 },
      { x: 560, y: 95, kind: 'hangingEye', scale: 1.35 },
      { x: 880, y: 78, kind: 'hangingEye', scale: 1.85 },
      { x: 1200, y: 95, kind: 'hangingEye', scale: 1.35 },
      { x: 1500, y: 110, kind: 'hangingEye', scale: 1.45 },
    ],
  },
};
