import type { RoomDef } from '../types';

export const FUNGAL_ROOMS: Pick<
  Record<'osario_cordyceps' | 'invernadero_micelio', RoomDef>,
  'osario_cordyceps' | 'invernadero_micelio'
> = {
  osario_cordyceps: {
    id: 'osario_cordyceps',
    name: 'Osario del Micelio Blanco',
    subtitle: 'Donde los huéspedes muertos florecieron hacia el cielo',
    biome: 'fungal',
    width: 1660,
    height: 880,
    mapX: 5,
    mapY: 0,
    mapW: 2,
    mapH: 1,
    isSecret: true,
    ambientLight: 0.44,
    starDensity: 0.65,
    music: 'fungal',
    platforms: [
      // Left boundary with passage y=490..700 back to Mirador del Hueso
      { x: -40, y: 0, w: 60, h: 490, kind: 'obsidian' },
      { x: -40, y: 700, w: 60, h: 200, kind: 'obsidian' },
      // Right solid wall
      { x: 1640, y: 0, w: 60, h: 900, kind: 'obsidian' },
      // Ceiling
      { x: -40, y: -40, w: 1740, h: 80, kind: 'obsidian' },
      // Main ossuary floor
      { x: -40, y: 700, w: 1740, h: 200, kind: 'bone' },
      // Elevated bone shelves draped in white fungal mycelium
      { x: 470, y: 580, w: 200, h: 24, kind: 'bone', oneWay: true },
      { x: 760, y: 475, w: 220, h: 24, kind: 'bone', oneWay: true },
      { x: 1180, y: 585, w: 320, h: 115, kind: 'basalt' },
    ],
    breakableWalls: [],
    spikes: [
      { x: 540, y: 680, w: 260, h: 20, orientation: 'up', pogoable: true },
    ],
    exits: [
      {
        id: 'exit_osario_to_obs',
        x: -20,
        y: 490,
        w: 45,
        h: 210,
        targetRoom: 'observatorio_roto',
        targetX: 1615,
        targetY: 645,
        direction: 'left',
      },
    ],
    loreTablets: [
      {
        id: 'lore_osario_micelio',
        x: 920,
        y: 700,
        title: 'Archivo del Primer Injerto',
        subtitle: 'Urna sellada de los Starmakers',
        kind: 'reliquary',
        lines: [
          '«No encendimos fuego en el cielo. Cultivamos la Flor Pálida dentro de caparazones silenciosos.»',
          '«Cuando el brote blanco alcanza la cabeza del huésped, emerge una perla inmóvil que nunca parpadea.»',
          '«Sellamos este osario cuando los muertos comenzaron a mirar todos hacia el mismo punto.»',
        ],
      },
    ],
    braziers: [],
    pickups: [
      {
        id: 'pickup_relic_espora',
        x: 1340,
        y: 525,
        kind: 'relic',
        name: 'Espora de Estrella Pálida',
        description: 'Reliquia fúngica. Un bulbo calcificado de la estrella lejana que imita la luz de los falsos astros.',
        lore: ['Los Starmakers cosechaban estas coronas blancas de insectos consumidos para colgarlas en la bóveda.'],
      },
    ],
    gates: [],
    enemies: [
      { id: 'e_osario_1', kind: 'sentinel', x: 870, y: 340 },
    ],
    props: [
      // White star-parasitized insect husks & spore clusters
      { x: 230, y: 700, kind: 'cordycepsHusk', scale: 1.15 },
      { x: 420, y: 700, kind: 'myceliumCluster', scale: 1.1 },
      { x: 570, y: 580, kind: 'myceliumCluster', scale: 0.92 },
      { x: 870, y: 475, kind: 'cordycepsHusk', scale: 1.0, flip: true },
      { x: 1090, y: 700, kind: 'cordycepsHusk', scale: 1.3 },
      { x: 1470, y: 585, kind: 'myceliumCluster', scale: 1.05 },
      // Dead insects suspended from the ceiling overtaken by white star-fungus
      { x: 350, y: 120, kind: 'hangingCordyceps', scale: 1.15 },
      { x: 760, y: 95, kind: 'hangingCordyceps', scale: 1.3 },
      { x: 1290, y: 110, kind: 'hangingCordyceps', scale: 1.2 },
    ],
  },

  invernadero_micelio: {
    id: 'invernadero_micelio',
    name: 'Invernadero de los Huéspedes',
    subtitle: 'Laboratorio secreto donde nacen las falsas estrellas',
    biome: 'fungal',
    width: 1780,
    height: 900,
    mapX: 13,
    mapY: 1,
    mapW: 2,
    mapH: 1,
    isSecret: true,
    ambientLight: 0.48,
    starDensity: 0.9,
    music: 'fungal',
    platforms: [
      // Left wall with passage y=490..700 back to Observatorio del Horizonte
      { x: -40, y: 0, w: 60, h: 490, kind: 'obsidian' },
      { x: -40, y: 700, w: 60, h: 220, kind: 'obsidian' },
      // Right solid wall (white mycelium conservatory stays isolated from Act 2)
      { x: 1760, y: 0, w: 60, h: 920, kind: 'obsidian' },
      // Ceiling
      { x: -40, y: -40, w: 1860, h: 80, kind: 'obsidian' },
      // Main laboratory conservatory floor
      { x: -40, y: 700, w: 1860, h: 220, kind: 'bone' },
      // Elevated specimen catwalks & central cultivation dais
      { x: 410, y: 575, w: 200, h: 22, kind: 'silk', oneWay: true },
      { x: 720, y: 465, w: 300, h: 24, kind: 'bone', oneWay: true },
      { x: 1120, y: 575, w: 200, h: 22, kind: 'silk', oneWay: true },
      { x: 1360, y: 605, w: 280, h: 95, kind: 'basalt' },
    ],
    breakableWalls: [],
    spikes: [],
    exits: [
      {
        id: 'exit_micelio_to_santuario',
        x: -20,
        y: 490,
        w: 45,
        h: 210,
        targetRoom: 'santuario_ojos',
        targetX: 1815,
        targetY: 645,
        direction: 'left',
      },
    ],
    loreTablets: [
      {
        id: 'lore_invernadero_1',
        x: 870,
        y: 465,
        title: 'Cosecha del Firmamento',
        subtitle: 'Telar estelar de los Starmakers',
        kind: 'starLoom',
        lines: [
          '«Cada falsa estrella sobre la aldea fue antes el brote blanco de un huésped dormido.»',
          '«La estrella lejana les promete eternidad; vacía sus alas, alza su tallo y los corona con luz fría.»',
          '«Cuando las campanas callaron, la corona pálida aprendió a celebrar su propia victoria.»',
        ],
      },
    ],
    braziers: [],
    pickups: [
      {
        id: 'pickup_vessel_2',
        x: 510,
        y: 515,
        kind: 'vesselShard',
        name: 'Cáliz de Micelio Blanco',
        description: 'Tu reserva de Lucidez aumenta permanentemente. Un residuo luminoso palpita en su interior.',
      },
      {
        id: 'pickup_relic_filamento',
        x: 1500,
        y: 545,
        kind: 'relic',
        name: 'Corona de Huésped',
        description: 'Reliquia sagrada de los Starmakers. Zarcillos blancos calcificados que aún zumban como un coro.',
        lore: ['Quien acepta el injerto blanco siente un júbilo terrible antes de quedar inmóvil mirando el techo.'],
      },
    ],
    gates: [],
    enemies: [],
    props: [
      // Shattered glass specimen incubators and colonized bug husks
      { x: 240, y: 700, kind: 'brokenIncubator', scale: 1.15 },
      { x: 520, y: 700, kind: 'cordycepsHusk', scale: 1.15 },
      { x: 760, y: 700, kind: 'myceliumCluster', scale: 1.2 },
      { x: 960, y: 700, kind: 'brokenIncubator', scale: 1.2 },
      { x: 1180, y: 700, kind: 'cordycepsHusk', scale: 1.25, flip: true },
      { x: 1680, y: 700, kind: 'myceliumCluster', scale: 1.1 },
      // Overhead constellation of white cordyceps-infected hanging insects
      { x: 310, y: 115, kind: 'hangingCordyceps', scale: 1.15 },
      { x: 640, y: 95, kind: 'hangingCordyceps', scale: 1.35 },
      { x: 980, y: 85, kind: 'hangingCordyceps', scale: 1.4 },
      { x: 1380, y: 105, kind: 'hangingCordyceps', scale: 1.2 },
    ],
  },
};
