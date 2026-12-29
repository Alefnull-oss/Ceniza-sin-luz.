import type { RoomDef } from '../types';

export const NEST_ROOMS: Pick<
  Record<'puente_costillas' | 'pasaje_seda' | 'camara_arana', RoomDef>,
  'puente_costillas' | 'pasaje_seda' | 'camara_arana'
> = {
  puente_costillas: {
    id: 'puente_costillas',
    name: 'Calzada de las Costillas',
    subtitle: 'El esqueleto que cruza la noche',
    biome: 'ribs',
    width: 2240,
    height: 920,
    mapX: 7,
    mapY: 1,
    mapW: 2,
    mapH: 1,
    ambientLight: 0.36,
    starDensity: 1.2,
    music: 'desert',
    platforms: [
      // Left wall with entry opening y=430..660
      { x: -40, y: 0, w: 60, h: 430, kind: 'obsidian' },
      { x: -40, y: 660, w: 60, h: 290, kind: 'obsidian' },
      // Left ledge
      { x: -40, y: 660, w: 500, h: 280, kind: 'obsidian' },
      // Wide dashable chasm bridge ribs (220px gap easily cleared by dash OR midair stone)
      { x: 640, y: 635, w: 230, h: 32, kind: 'bone' },
      // Center rib platform with shortcut down to Pasaje de Seda (x=1040..1200)
      { x: 960, y: 660, w: 80, h: 280, kind: 'bone' },
      { x: 1200, y: 660, w: 1080, h: 280, kind: 'bone' },
      // Upper safety stepping bone
      { x: 1120, y: 515, w: 185, h: 24, kind: 'bone', oneWay: true },
      // Ceiling
      { x: -40, y: -40, w: 2320, h: 90, kind: 'obsidian' },
      // Right boundary with boss entrance y=430..660
      { x: 2220, y: 0, w: 60, h: 430, kind: 'obsidian' },
    ],
    breakableWalls: [],
    spikes: [
      { x: 460, y: 840, w: 500, h: 24, orientation: 'up', pogoable: true },
    ],
    exits: [
      {
        id: 'exit_puente_to_vigia',
        x: -20,
        y: 430,
        w: 45,
        h: 230,
        targetRoom: 'ruina_vigia',
        targetX: 2005,
        targetY: 645,
        direction: 'left',
      },
      {
        id: 'exit_puente_to_camara',
        x: 2205,
        y: 430,
        w: 45,
        h: 230,
        targetRoom: 'camara_arana',
        targetX: 110,
        targetY: 645,
        direction: 'right',
      },
      {
        id: 'exit_puente_to_seda',
        x: 1040,
        y: 880,
        w: 160,
        h: 50,
        targetRoom: 'pasaje_seda',
        targetX: 780,
        targetY: 130,
        direction: 'down',
        gateId: 'gate_puente_seda',
      },
    ],
    loreTablets: [
      {
        id: 'lore_puente_1',
        x: 1380,
        y: 660,
        title: 'Marca de Seda',
        subtitle: 'Hueso ennegrecido',
        kind: 'stele',
        lines: [
          'Si oyes una nana entre los huesos, no mires atrás.',
          'La plaga escarlata aún respira en la cuna.',
        ],
      },
    ],
    braziers: [
      { id: 'brazier_puente', x: 1640, y: 660, name: 'Brasero de las Costillas' },
    ],
    npcs: [
      {
        id: 'npc_explorador_dunas',
        name: 'El explorador',
        title: 'Araña errante de la lámpara',
        x: 1840,
        y: 660,
        facing: -1,
        visual: 'firstPilgrim',
        interior: false,
        isRecruitableExplorer: true,
        introLines: [
          '¡Ey! Te dije que nos veríamos en las dunas. Por aquí la arena huele peor cada día… es la plaga escarlata.',
          'Adelante anida una vieja criatura enferma. Mi lámpara arde largo y quema lo bastante para abrir paso.',
          'Si me das una reliquia para el viaje, marcharé a tu lado y te ayudaré a abrir paso en la oscuridad.',
        ],
        repeatLines: [
          'Mi lámpara está lista cuando quieras. Con una reliquia me sumo a tu marcha.',
        ],
        postBossLines: [
          '¡No puede ser… acabaste con la araña de la cuna sin siquiera llamarme!',
          'El aire de todo este puente ya no huele tan podrido. De verdad le diste descanso a esa pobre criatura.',
          'Aun así, si quieres compañía para explorar los secretos y el observatorio, con una reliquia te sigo encantado.',
        ],
        hostileLines: [
          'Hmph… aunque me caigan mal los Starmakers, tampoco quiero que esa cosa escarlata nos coma a todos.',
          'Si tienes una reliquia, te sigo igual. Trato de camino.',
        ],
        hostilePrompt: 'Pactar',
      },
    ],
    pickups: [],
    gates: [
      {
        id: 'gate_puente_seda',
        x: 1040,
        y: 660,
        w: 160,
        h: 26,
        leverX: 980,
        leverY: 660,
        label: 'Compuerta de Seda',
      },
    ],
    enemies: [
      { id: 'e_puente_1', kind: 'crawler', x: 1340, y: 620, patrolMinX: 1210, patrolMaxX: 1560 },
      { id: 'e_puente_2', kind: 'moth', x: 750, y: 410 },
    ],
    props: [
      { x: 260, y: 660, kind: 'ribArch', scale: 1.45 },
      { x: 760, y: 635, kind: 'ribArch', scale: 1.6 },
      { x: 1420, y: 660, kind: 'ribArch', scale: 1.5 },
      { x: 1980, y: 660, kind: 'webStrand', scale: 1.25 },
      { x: 2070, y: 660, kind: 'cocoon', scale: 1.1 },
      { x: 1080, y: 120, kind: 'hangingEye', scale: 1.2 },
      { x: 1850, y: 100, kind: 'hangingEye', scale: 0.95 },
    ],
  },

  pasaje_seda: {
    id: 'pasaje_seda',
    name: 'Galería de Seda Negra',
    subtitle: 'El telar debajo de la cuna',
    biome: 'nest',
    width: 1840,
    height: 860,
    mapX: 7,
    mapY: 2,
    mapW: 2,
    mapH: 1,
    isSecret: true,
    ambientLight: 0.28,
    starDensity: 0.55,
    music: 'depths',
    platforms: [
      // Left entry from Fosa de Sal
      { x: -40, y: 0, w: 60, h: 470, kind: 'obsidian' },
      { x: -40, y: 710, w: 60, h: 190, kind: 'obsidian' },
      // Right wall
      { x: 1820, y: 0, w: 60, h: 900, kind: 'obsidian' },
      // Ceiling opening x=700..860 up to Puente de Costillas
      { x: -40, y: -40, w: 740, h: 80, kind: 'obsidian' },
      { x: 860, y: -40, w: 1020, h: 80, kind: 'obsidian' },
      // Floor
      { x: -40, y: 710, w: 1920, h: 190, kind: 'obsidian' },
      // Climbable silk platforms up to shortcut
      { x: 640, y: 585, w: 160, h: 24, kind: 'silk', oneWay: true },
      { x: 750, y: 455, w: 160, h: 24, kind: 'silk', oneWay: true },
      { x: 640, y: 325, w: 160, h: 24, kind: 'silk', oneWay: true },
      { x: 710, y: 195, w: 160, h: 24, kind: 'silk', oneWay: true },
      // East altar dais
      { x: 1290, y: 600, w: 300, h: 110, kind: 'basalt' },
    ],
    breakableWalls: [],
    spikes: [
      { x: 980, y: 690, w: 220, h: 20, orientation: 'up', pogoable: true },
    ],
    exits: [
      {
        id: 'exit_seda_to_fosa',
        x: -20,
        y: 470,
        w: 50,
        h: 240,
        targetRoom: 'fosa_sal',
        targetX: 1660,
        targetY: 655,
        direction: 'left',
      },
      {
        id: 'exit_seda_to_puente',
        x: 700,
        y: -15,
        w: 160,
        h: 50,
        targetRoom: 'puente_costillas',
        targetX: 1120,
        targetY: 605,
        direction: 'up',
      },
    ],
    loreTablets: [
      {
        id: 'lore_seda_1',
        x: 340,
        y: 710,
        title: 'Nana Rota',
        subtitle: 'Seda gris',
        kind: 'echo',
        lines: [
          '«Duerme, no mires las perlas del aire…»',
          'El resto del hilo se perdió en ceniza.',
        ],
      },
    ],
    braziers: [],
    pickups: [
      {
        id: 'pickup_mask_1',
        x: 1440,
        y: 540,
        kind: 'maskShard',
        name: 'Máscara de Hueso Puro',
        description: 'Tu vitalidad máxima aumenta en una máscara completa (+1 HP).',
      },
    ],
    gates: [],
    enemies: [
      { id: 'e_seda_1', kind: 'weaver', x: 520, y: 670, patrolMinX: 300, patrolMaxX: 880 },
      { id: 'e_seda_2', kind: 'weaver', x: 1100, y: 540, patrolMinX: 980, patrolMaxX: 1220 },
      { id: 'e_seda_3', kind: 'moth', x: 1180, y: 310 },
    ],
    props: [
      { x: 220, y: 120, kind: 'cocoon', scale: 1.3 },
      { x: 480, y: 90, kind: 'webStrand', scale: 1.4 },
      { x: 960, y: 80, kind: 'cocoon', scale: 1.5 },
      { x: 1560, y: 110, kind: 'webStrand', scale: 1.2 },
      { x: 1440, y: 600, kind: 'statue', scale: 1.0 },
    ],
  },

  camara_arana: {
    id: 'camara_arana',
    name: 'Cuna del Llanto',
    subtitle: 'El nido bajo las falsas estrellas',
    biome: 'nest',
    width: 1560,
    height: 860,
    mapX: 9,
    mapY: 1,
    mapW: 2,
    mapH: 1,
    isBossRoom: true,
    ambientLight: 0.34,
    starDensity: 1.4,
    music: 'boss',
    platforms: [
      // Left wall (entrance y=450..700)
      { x: -40, y: 0, w: 60, h: 450, kind: 'obsidian' },
      { x: -40, y: 700, w: 60, h: 200, kind: 'obsidian' },
      // Amphitheater arena floor
      { x: -40, y: 700, w: 1640, h: 200, kind: 'obsidian' },
      // Optional high silk side ledges for breathing / dodging
      { x: 210, y: 545, w: 165, h: 20, kind: 'silk', oneWay: true },
      { x: 1185, y: 545, w: 165, h: 20, kind: 'silk', oneWay: true },
      // Ceiling
      { x: -40, y: -40, w: 1640, h: 90, kind: 'obsidian' },
      // Right wall (opens after boss defeat!)
      { x: 1540, y: 0, w: 60, h: 450, kind: 'obsidian' },
      { x: 1540, y: 700, w: 60, h: 200, kind: 'obsidian' },
    ],
    breakableWalls: [],
    spikes: [],
    exits: [
      {
        id: 'exit_camara_to_puente',
        x: -20,
        y: 450,
        w: 45,
        h: 250,
        targetRoom: 'puente_costillas',
        targetX: 2140,
        targetY: 605,
        direction: 'left',
      },
      {
        id: 'exit_camara_to_santuario',
        x: 1525,
        y: 450,
        w: 45,
        h: 250,
        targetRoom: 'santuario_ojos',
        targetX: 90,
        targetY: 645,
        direction: 'right',
        requiresBossDefeated: true,
      },
    ],
    loreTablets: [],
    braziers: [],
    pickups: [
      {
        id: 'shrine_double_jump',
        x: 780,
        y: 625,
        kind: 'doubleJumpShrine',
        name: 'Hilo del Falso Cielo',
        description: 'Desbloquea el Doble Salto. Alcanza la Bóveda de los Falsos Astros y el Mirador del Hueso.',
        ability: 'doubleJump',
      },
    ],
    gates: [],
    enemies: [],
    props: [
      { x: 340, y: 700, kind: 'ribArch', scale: 1.65 },
      { x: 780, y: 700, kind: 'ribArch', scale: 2.05 },
      { x: 1220, y: 700, kind: 'ribArch', scale: 1.65 },
      { x: 300, y: 700, kind: 'webStrand', scale: 1.2 },
      { x: 780, y: 80, kind: 'cocoon', scale: 1.5 },
      { x: 1260, y: 700, kind: 'webStrand', scale: 1.2 },
      { x: 420, y: 120, kind: 'hangingEye', scale: 1.15 },
      { x: 1140, y: 115, kind: 'hangingEye', scale: 1.15 },
      { x: 640, y: 170, kind: 'hangingEye', scale: 0.75 },
      { x: 930, y: 165, kind: 'hangingEye', scale: 0.75 },
    ],
    bossSpawn: {
      x: 1090,
      y: 700,
      arenaMinX: 110,
      arenaMaxX: 1450,
      floorY: 700,
    },
  },
};
