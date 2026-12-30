import type { RoomDef } from '../types';

export type Act2RoomId =
  | 'umbral_escarlata'
  | 'cuevas_carmesies'
  | 'cenote_escarlata'
  | 'acueducto_sangre'
  | 'galerias_vetas'
  | 'ciudad_hormigas'
  | 'barrio_canales'
  | 'santuario_hormiguero'
  | 'comun_lunar';

export const ACT2_ROOMS: Pick<Record<Act2RoomId, RoomDef>, Act2RoomId> = {
  // 1) Deep subterranean breach east of Galería de Seda Negra (no white mycelium nearby!)
  umbral_escarlata: {
    id: 'umbral_escarlata',
    name: 'El Umbral Escarlata',
    subtitle: 'Una grieta honda donde la roca exhala vapor tibio',
    biome: 'crimsonCaves',
    width: 2400,
    height: 920,
    mapX: 9,
    mapY: 2,
    mapW: 2,
    mapH: 1,
    ambientLight: 0.42,
    starDensity: 0.06,
    music: 'crimsonCaves',
    platforms: [
      // Left boundary with opening y=470..700 back to Galería de Seda Negra
      { x: -40, y: 0, w: 60, h: 470, kind: 'obsidian' },
      { x: -40, y: 700, w: 60, h: 240, kind: 'obsidian' },
      // Right boundary with archway y=480..700 sealed until the living ant-door explodes
      { x: 2340, y: 0, w: 80, h: 480, kind: 'crimsonstone' },
      { x: 2340, y: 700, w: 80, h: 240, kind: 'crimsonstone' },
      // Ceiling
      { x: -40, y: -40, w: 2480, h: 90, kind: 'crimsonstone' },
      // Main stepped subterranean pit floor
      { x: -40, y: 700, w: 2480, h: 240, kind: 'crimsonstone' },
      // Stone entry transition lip from the silk pit
      { x: 0, y: 700, w: 280, h: 240, kind: 'obsidian' },
      // Elevated crystal ledges for vertical angles & Harkenbell resonance
      { x: 480, y: 565, w: 260, h: 24, kind: 'crimsonstone', oneWay: true },
      { x: 960, y: 455, w: 290, h: 24, kind: 'antbridge', oneWay: true },
      { x: 1470, y: 550, w: 280, h: 24, kind: 'crimsonstone', oneWay: true },
      { x: 1860, y: 450, w: 210, h: 24, kind: 'antbridge', oneWay: true },
    ],
    breakableWalls: [],
    spikes: [
      { x: 640, y: 680, w: 150, h: 20, orientation: 'up', pogoable: true },
      { x: 1320, y: 680, w: 140, h: 20, orientation: 'up', pogoable: true },
    ],
    exits: [
      {
        id: 'exit_umbral_to_pasaje',
        x: -20,
        y: 470,
        w: 45,
        h: 230,
        targetRoom: 'pasaje_seda',
        targetX: 1735,
        targetY: 655,
        direction: 'left',
      },
      {
        id: 'exit_umbral_to_cuevas',
        x: 2310,
        y: 480,
        w: 55,
        h: 220,
        targetRoom: 'cuevas_carmesies',
        targetX: 85,
        targetY: 505,
        direction: 'right',
        requiresCrimsonGateExploded: true,
      },
    ],
    loreTablets: [
      {
        id: 'lore_umbral_puerta',
        x: 1120,
        y: 700,
        title: 'Estela del Cerramiento',
        subtitle: 'Grabado con manos temblorosas',
        kind: 'mesoStele',
        lines: [
          '«Sellamos el pozo oeste cuando el aire de arriba empezó a helar los caparazones.»',
          '«Ella pidió cubrir el arco con su propia frente para que no entrara el frío. Dijo que el calor rojo la hacía sentir menos sola.»',
          '«No golpees su testa con hierro: lleva demasiadas noches sin dormir, y ciertos bronces agudos despiertan su fiebre.»',
        ],
      },
    ],
    braziers: [
      { id: 'brazier_umbral', x: 320, y: 700, name: 'Brasero de la Grieta Roja' },
    ],
    pickups: [
      {
        id: 'pickup_vessel_act2_1',
        x: 1105,
        y: 398,
        kind: 'vesselShard',
        name: 'Corazón de Veta Carmesí',
        description: 'Aumenta permanentemente tu reserva de Lucidez. El cristal tibio parece latir contra tu pecho.',
      },
    ],
    gates: [],
    enemies: [
      { id: 'e_umbral_mite_1', kind: 'crystalMite', x: 560, y: 676, patrolMinX: 430, patrolMaxX: 625 },
      { id: 'e_umbral_brute_1', kind: 'crimsonBrute', x: 860, y: 628, patrolMinX: 800, patrolMaxX: 1120 },
      { id: 'e_umbral_shield_1', kind: 'shieldAnt', x: 1580, y: 634, patrolMinX: 1480, patrolMaxX: 1840 },
      { id: 'e_umbral_gate_boss', kind: 'crimsonGate', x: 2220, y: 542 },
    ],
    props: [
      { x: 110, y: 50, kind: 'hangingRoots', scale: 1.2 },
      { x: 210, y: 700, kind: 'ribArch', scale: 1.2 },
      { x: 430, y: 700, kind: 'crimsonVein', scale: 1.2 },
      { x: 600, y: 565, kind: 'crystalClusterBig', scale: 0.9 },
      { x: 790, y: 50, kind: 'hangingRoots', scale: 1.1 },
      { x: 930, y: 700, kind: 'crimsonCrystal', scale: 1.25 },
      { x: 1250, y: 700, kind: 'clayPots', scale: 1.0 },
      { x: 1380, y: 50, kind: 'hangingLantern', scale: 1.05 },
      { x: 1590, y: 550, kind: 'antBrazier', scale: 1.0 },
      { x: 1750, y: 700, kind: 'crimsonVein', scale: 1.35, flip: true },
      { x: 1960, y: 450, kind: 'redBannerPole', scale: 0.95 },
      { x: 2040, y: 700, kind: 'crystalClusterBig', scale: 1.15 },
      { x: 2240, y: 700, kind: 'explodedAntHusk', scale: 1.15 },
    ],
  },

  // 2) Vast Crimson Crystal Caverns with rushing Aqueduct Rivers + shafts to Cenote & Galerías de Vetas
  cuevas_carmesies: {
    id: 'cuevas_carmesies',
    name: 'Las Cuevas Carmesíes',
    subtitle: 'Vetas tibias y acueductos subterráneos',
    biome: 'crimsonCaves',
    width: 3200,
    height: 1120,
    mapX: 11,
    mapY: 2,
    mapW: 2,
    mapH: 2,
    ambientLight: 0.48,
    starDensity: 0.04,
    music: 'crimsonCaves',
    houses: [
      { id: 'h_cuevas_arch_1', x: 540, y: 960, w: 680, h: 290, variant: 'aqueductArch', hasWarmLight: false },
      { id: 'h_cuevas_arch_2', x: 2040, y: 960, w: 640, h: 280, variant: 'aqueductArch', hasWarmLight: true },
    ],
    platforms: [
      // Left wall with opening y=380..580 back to El Umbral Escarlata
      { x: -40, y: 0, w: 60, h: 380, kind: 'crimsonstone' },
      { x: -40, y: 580, w: 60, h: 580, kind: 'crimsonstone' },
      // Right wall: upper exit y=450..650 (Acueducto de Sangre) & lower exit y=740..940 (Galerías de Vetas)
      { x: 3140, y: 0, w: 80, h: 450, kind: 'crimsonstone' },
      { x: 3140, y: 650, w: 80, h: 90, kind: 'crimsonstone' },
      { x: 3140, y: 940, w: 80, h: 220, kind: 'crimsonstone' },
      // Ceiling
      { x: -40, y: -40, w: 3280, h: 90, kind: 'crimsonstone' },
      // Riverbed floor split by Cenote sinkhole drop at x=1320..1580
      { x: -40, y: 960, w: 1360, h: 200, kind: 'crimsonstone' },
      { x: 1580, y: 960, w: 1660, h: 200, kind: 'crimsonstone' },
      // West arrival terrace (NPC exiled worker stands safely at y=580)
      { x: -40, y: 580, w: 460, h: 380, kind: 'crimsonstone' },
      // Dry stepping islands & canal piers above the rushing river
      { x: 520, y: 800, w: 190, h: 160, kind: 'mesostone' },
      { x: 930, y: 790, w: 220, h: 170, kind: 'mesostone' },
      // Elevated woven bridges across the cavern vault
      { x: 460, y: 560, w: 290, h: 24, kind: 'antbridge', oneWay: true },
      { x: 880, y: 490, w: 290, h: 24, kind: 'antbridge', oneWay: true },
      { x: 1290, y: 620, w: 320, h: 24, kind: 'antbridge', oneWay: true },
      // Central stone arch overlooking the Cenote plunge
      { x: 1640, y: 785, w: 280, h: 175, kind: 'mesostone' },
      { x: 1700, y: 565, w: 360, h: 24, kind: 'antbridge', oneWay: true },
      { x: 2140, y: 490, w: 290, h: 24, kind: 'antbridge', oneWay: true },
      { x: 2360, y: 795, w: 260, h: 165, kind: 'mesostone' },
      // East upper landing to Acueducto de Sangre
      { x: 2740, y: 650, w: 460, h: 60, kind: 'mesostone' },
      // East lower landing to Galerías de Vetas
      { x: 2760, y: 940, w: 460, h: 180, kind: 'crimsonstone' },
      { x: 2480, y: 825, w: 200, h: 24, kind: 'antbridge', oneWay: true },
    ],
    waterZones: [
      { id: 'wz_cuevas_w', x: 420, y: 895, w: 900, h: 65, kind: 'river', flowVx: 275 },
      { id: 'wz_cuevas_e', x: 1580, y: 895, w: 780, h: 65, kind: 'river', flowVx: -215 },
    ],
    breakableWalls: [],
    spikes: [
      { x: 2190, y: 470, w: 120, h: 20, orientation: 'up', pogoable: true },
    ],
    exits: [
      {
        id: 'exit_cuevas_to_umbral',
        x: -20,
        y: 380,
        w: 45,
        h: 200,
        targetRoom: 'umbral_escarlata',
        targetX: 2140,
        targetY: 645,
        direction: 'left',
      },
      {
        id: 'exit_cuevas_to_acueducto',
        x: 3125,
        y: 450,
        w: 45,
        h: 200,
        targetRoom: 'acueducto_sangre',
        targetX: 85,
        targetY: 475,
        direction: 'right',
      },
      {
        id: 'exit_cuevas_to_galerias',
        x: 3125,
        y: 740,
        w: 45,
        h: 200,
        targetRoom: 'galerias_vetas',
        targetX: 85,
        targetY: 545,
        direction: 'right',
      },
      {
        id: 'exit_cuevas_to_cenote',
        x: 1320,
        y: 1090,
        w: 260,
        h: 40,
        targetRoom: 'cenote_escarlata',
        targetX: 1230,
        targetY: 130,
        direction: 'down',
      },
    ],
    loreTablets: [
      {
        id: 'lore_cuevas_rio',
        x: 1040,
        y: 790,
        title: 'Registro del Acueducto',
        subtitle: 'Tablilla húmeda junto a la corriente',
        kind: 'mesoStele',
        lines: [
          '«Cuando las raíces blancas apagaron las linternas del norte, los ríos de veta roja nos dieron agua tibia.»',
          '«El agua empuja hacia el pozo del cenote en el centro. Al principio el zumbido marea, pero después el frío desaparece.»',
        ],
      },
    ],
    braziers: [
      { id: 'brazier_cuevas_1', x: 175, y: 580, name: 'Brasero de la Garganta Roja' },
      { id: 'brazier_cuevas_2', x: 2890, y: 650, name: 'Brasero del Salto Escarlata' },
    ],
    pickups: [
      {
        id: 'pickup_relic_act2_1',
        x: 1020,
        y: 430,
        kind: 'relic',
        name: 'Sello de Cobre de las Cuevas',
        description: 'Moneda circular grabada con siete ríos convergentes. Los viajeros del sur la entregan como ofrenda.',
      },
      {
        id: 'pickup_qc_cuevas',
        x: 1890,
        y: 505,
        kind: 'questCrystal',
        name: 'Cristal de Veta (Cuevas)',
        description: 'Cristal tibio y translúcido encargado por el Marcador Ixbal en la Ciudad de las Hormigas.',
      },
    ],
    gates: [],
    enemies: [
      { id: 'e_cuevas_mite_1', kind: 'crystalMite', x: 610, y: 776, patrolMinX: 530, patrolMaxX: 690 },
      { id: 'e_cuevas_shield_1', kind: 'shieldAnt', x: 1760, y: 719, patrolMinX: 1650, patrolMaxX: 1880 },
      { id: 'e_cuevas_zealot_1', kind: 'antZealot', x: 1840, y: 507, patrolMinX: 1720, patrolMaxX: 2010 },
      { id: 'e_cuevas_brute_1', kind: 'crimsonBrute', x: 2440, y: 723, patrolMinX: 2370, patrolMaxX: 2560 },
      { id: 'e_cuevas_mite_2', kind: 'crystalMite', x: 2920, y: 916, patrolMinX: 2790, patrolMaxX: 3090 },
      { id: 'e_cuevas_scarab_1', kind: 'crystalScarab', x: 2800, y: 896, patrolMinX: 2780, patrolMaxX: 3120 },
    ],
    npcs: [
      {
        id: 'npc_hormiga_exiliada',
        name: 'Obrera Ixchel',
        title: 'Ciudadana de la Ciudad Hormiga',
        x: 315,
        y: 580,
        visual: 'antCitizen',
        facing: -1,
        introLines: [
          'Espera… ¿vienes desde el arco sellado? ¿Entonces… mi hermana ya no está allí?',
          'No era ninguna guardiana, viajero. Solo vendía vasijas de barro cerca del canal. Cuando empezó la helada pálida, se ofreció voluntaria para tapar la grieta.',
          'Decía que las vetas le calmaban el temblor de las patas. No me atreví a ir a ver cómo cambiaba su voz.',
          'Si bajas por el pozo del centro llegarás al cenote antiguo. Si sigues al este, encontrarás las galerías y nuestra ciudad.',
        ],
        repeatLines: [
          'La ciudad circular queda hacia el este, cruzando los acueductos.',
          'Dile a quien encuentres que no la olvidé. Solo tenía miedo de volver a pasar frío.',
        ],
        hostileLines: [
          'Por favor… no descargues ese rencor sobre quienes solo intentamos sobrevivir.',
        ],
        moonLines: [
          '¿Ya conociste al de la armadura blanca, allá donde acaba el canal? Dice que arriba hay un espejo que mira sin hambre.',
          'No sé si creerle… pero anoche soñé con una luz fría y, por primera vez, no temblé.',
        ],
      },
    ],
    props: [
      { x: 110, y: 580, kind: 'clayPots', scale: 1.0 },
      { x: 380, y: 580, kind: 'crimsonCrystal', scale: 1.2 },
      { x: 540, y: 800, kind: 'aqueductSpout', scale: 1.05 },
      { x: 760, y: 50, kind: 'hangingRoots', scale: 1.25 },
      { x: 1005, y: 490, kind: 'hangingLantern', scale: 1.0 },
      { x: 1120, y: 790, kind: 'aqueductSpout', scale: 1.0, flip: true },
      { x: 1380, y: 50, kind: 'hangingLantern', scale: 1.15 },
      { x: 1680, y: 785, kind: 'crystalClusterBig', scale: 1.15 },
      { x: 1790, y: 565, kind: 'redBannerPole', scale: 0.95 },
      { x: 1980, y: 50, kind: 'hangingRoots', scale: 1.3 },
      { x: 2420, y: 795, kind: 'mesoColumn', scale: 1.1 },
      { x: 2560, y: 795, kind: 'aqueductSpout', scale: 1.05, flip: true },
      { x: 2820, y: 650, kind: 'mesoSteleProp', scale: 1.0 },
      { x: 2980, y: 650, kind: 'redBannerPole', scale: 1.0 },
      { x: 3000, y: 940, kind: 'crimsonVein', scale: 1.25 },
    ],
  },

  // 3) Serene turquoise Mesoamerican Cenote sinkhole pool far beneath the crimson caverns
  cenote_escarlata: {
    id: 'cenote_escarlata',
    name: 'El Cenote Escarlata',
    subtitle: 'Agua honda donde aún duerme la quietud antigua',
    biome: 'cenote',
    width: 2680,
    height: 1020,
    mapX: 11,
    mapY: 4,
    mapW: 2,
    mapH: 1,
    ambientLight: 0.62,
    starDensity: 0.14,
    music: 'cenote',
    houses: [
      { id: 'h_cenote_rot', x: 2180, y: 650, w: 380, h: 240, variant: 'antCircular', hasWarmLight: true },
      { id: 'h_cenote_pyr', x: 190, y: 650, w: 310, h: 200, variant: 'mesoPyramid', hasWarmLight: false },
    ],
    platforms: [
      { x: -40, y: 0, w: 60, h: 1060, kind: 'mesostone' },
      { x: 2620, y: 0, w: 80, h: 1060, kind: 'mesostone' },
      // Ceiling with sinkhole shaft x=1100..1360 back up to Cuevas Carmesíes
      { x: -40, y: -40, w: 1140, h: 100, kind: 'mesostone' },
      { x: 1360, y: -40, w: 1360, h: 100, kind: 'mesostone' },
      // Deep cenote limestone floor
      { x: -40, y: 960, w: 2760, h: 100, kind: 'mesostone' },
      // Carved stepped terraces flanking the cenote basin
      { x: -40, y: 650, w: 580, h: 310, kind: 'mesostone' },
      { x: 2140, y: 650, w: 560, h: 310, kind: 'mesostone' },
      // Stepping stones & climbing platforms across the pool & back up the shaft
      { x: 760, y: 740, w: 180, h: 24, kind: 'mesostone', oneWay: true },
      { x: 1110, y: 675, w: 240, h: 24, kind: 'antbridge', oneWay: true },
      { x: 1560, y: 730, w: 200, h: 24, kind: 'mesostone', oneWay: true },
      { x: 1130, y: 520, w: 210, h: 24, kind: 'antbridge', oneWay: true },
      { x: 1090, y: 360, w: 210, h: 24, kind: 'antbridge', oneWay: true },
      { x: 1150, y: 205, w: 210, h: 24, kind: 'antbridge', oneWay: true },
      // Upper carved overlooks
      { x: 520, y: 490, w: 280, h: 24, kind: 'mesostone', oneWay: true },
      { x: 1740, y: 470, w: 280, h: 24, kind: 'mesostone', oneWay: true },
    ],
    waterZones: [
      { id: 'wz_cenote_main', x: 540, y: 690, w: 1600, h: 270, kind: 'cenote', flowVx: 0 },
    ],
    breakableWalls: [],
    spikes: [],
    exits: [
      {
        id: 'exit_cenote_to_cuevas',
        x: 1100,
        y: -15,
        w: 260,
        h: 50,
        targetRoom: 'cuevas_carmesies',
        targetX: 1450,
        targetY: 560,
        direction: 'up',
      },
    ],
    loreTablets: [
      {
        id: 'lore_cenote_agua',
        x: 340,
        y: 650,
        title: 'Estela del Agua quieta',
        subtitle: 'Caliza húmeda bañada en turquesa',
        kind: 'mesoStele',
        lines: [
          '«Antes de que los mercaderes del este nos hablaran del cristal rojo, bajábamos aquí a descansar sin miedo.»',
          '«El agua no promete salvación ni fiebre. Solo lava la ceniza de los ojos y nos deja oír el silencio.»',
        ],
      },
    ],
    braziers: [
      { id: 'brazier_cenote', x: 165, y: 650, name: 'Brasero del Ojo de Agua' },
    ],
    pickups: [
      {
        id: 'pickup_mask_cenote',
        x: 645,
        y: 430,
        kind: 'maskShard',
        name: 'Máscara de Jade del Cenote',
        description: 'Aumenta permanentemente tu salud máxima (+1 HP). Aún huele a lluvia limpia.',
      },
      {
        id: 'pickup_qc_cenote',
        x: 2420,
        y: 590,
        kind: 'questCrystal',
        name: 'Cristal de Veta (Cenote)',
        description: 'Cristal sumergido en la terraza oriental. Brilla con un pulso cálido bajo el agua jade.',
      },
    ],
    gates: [],
    enemies: [
      { id: 'e_cenote_skimmer_1', kind: 'cenoteSkimmer', x: 930, y: 610, patrolMinX: 650, patrolMaxX: 1200 },
      { id: 'e_cenote_skimmer_2', kind: 'cenoteSkimmer', x: 1580, y: 590, patrolMinX: 1320, patrolMaxX: 1960 },
      { id: 'e_cenote_zealot_1', kind: 'antZealot', x: 1850, y: 412, patrolMinX: 1755, patrolMaxX: 1975 },
      { id: 'e_cenote_mite_1', kind: 'crystalMite', x: 2290, y: 626, patrolMinX: 2170, patrolMaxX: 2490 },
    ],
    props: [
      { x: 110, y: 60, kind: 'hangingRoots', scale: 1.35 },
      { x: 420, y: 60, kind: 'hangingRoots', scale: 1.4 },
      { x: 250, y: 650, kind: 'cenoteReed', scale: 1.2 },
      { x: 495, y: 650, kind: 'cenoteReed', scale: 1.05 },
      { x: 640, y: 60, kind: 'hangingRoots', scale: 1.5 },
      { x: 850, y: 740, kind: 'clayPots', scale: 0.95 },
      { x: 1220, y: 675, kind: 'antBrazier', scale: 0.95 },
      { x: 1640, y: 730, kind: 'cenoteReed', scale: 1.15 },
      { x: 1840, y: 60, kind: 'hangingRoots', scale: 1.45 },
      { x: 2195, y: 650, kind: 'cenoteReed', scale: 1.25 },
      { x: 2280, y: 650, kind: 'crimsonShrine', scale: 0.9 },
      { x: 2520, y: 650, kind: 'mesoColumn', scale: 1.1 },
    ],
  },

  // 4) Great Subterranean Aqueduct crossing with opposing water currents
  acueducto_sangre: {
    id: 'acueducto_sangre',
    name: 'Acueducto de las Compuertas',
    subtitle: 'Canales de piedra labrada rumbo a la ciudad',
    biome: 'crimsonCaves',
    width: 2880,
    height: 980,
    mapX: 13,
    mapY: 2,
    mapW: 2,
    mapH: 1,
    ambientLight: 0.5,
    starDensity: 0.05,
    music: 'crimsonCaves',
    houses: [
      { id: 'h_acue_1', x: 180, y: 540, w: 620, h: 240, variant: 'aqueductArch', hasWarmLight: true },
      { id: 'h_acue_2', x: 1680, y: 540, w: 340, h: 240, variant: 'antCircular', hasWarmLight: true },
      { id: 'h_acue_3', x: 960, y: 880, w: 940, h: 260, variant: 'aqueductArch', hasWarmLight: false },
    ],
    platforms: [
      // Left wall opening y=340..540 back to Cuevas Carmesíes
      { x: -40, y: 0, w: 60, h: 340, kind: 'crimsonstone' },
      { x: -40, y: 540, w: 60, h: 480, kind: 'crimsonstone' },
      // Right wall opening y=380..580 to Ciudad de las Hormigas
      { x: 2820, y: 0, w: 80, h: 380, kind: 'crimsonstone' },
      { x: 2820, y: 580, w: 80, h: 440, kind: 'crimsonstone' },
      // Ceiling
      { x: -40, y: -40, w: 2960, h: 90, kind: 'crimsonstone' },
      // Bottom riverbed floor
      { x: -40, y: 880, w: 2960, h: 140, kind: 'crimsonstone' },
      // Upper entry viaduct
      { x: -40, y: 540, w: 1120, h: 48, kind: 'mesostone' },
      // Central sluice island
      { x: 1320, y: 690, w: 380, h: 190, kind: 'mesostone' },
      // East upper viaduct approaching the city gate
      { x: 1660, y: 540, w: 1200, h: 48, kind: 'mesostone' },
      // Suspended woven bridges spanning the sluice chamber
      { x: 1080, y: 485, w: 280, h: 24, kind: 'antbridge', oneWay: true },
      { x: 1420, y: 415, w: 260, h: 24, kind: 'antbridge', oneWay: true },
      { x: 2140, y: 425, w: 260, h: 24, kind: 'antbridge', oneWay: true },
      // Lower stepping piers along the return current
      { x: 460, y: 745, w: 240, h: 24, kind: 'antbridge', oneWay: true },
      { x: 860, y: 730, w: 230, h: 24, kind: 'antbridge', oneWay: true },
      { x: 2040, y: 730, w: 240, h: 24, kind: 'antbridge', oneWay: true },
    ],
    waterZones: [
      { id: 'wz_acue_top', x: 40, y: 482, w: 1000, h: 58, kind: 'river', flowVx: 320 },
      { id: 'wz_acue_bot_w', x: 60, y: 820, w: 1260, h: 60, kind: 'river', flowVx: -260 },
      { id: 'wz_acue_bot_e', x: 1700, y: 820, w: 1120, h: 60, kind: 'river', flowVx: 245 },
    ],
    breakableWalls: [],
    spikes: [],
    exits: [
      {
        id: 'exit_acueducto_to_cuevas',
        x: -20,
        y: 340,
        w: 45,
        h: 200,
        targetRoom: 'cuevas_carmesies',
        targetX: 3045,
        targetY: 580,
        direction: 'left',
      },
      {
        id: 'exit_acueducto_to_ciudad',
        x: 2805,
        y: 380,
        w: 45,
        h: 200,
        targetRoom: 'ciudad_hormigas',
        targetX: 90,
        targetY: 705,
        direction: 'right',
      },
    ],
    loreTablets: [
      {
        id: 'lore_acueducto_1',
        x: 1510,
        y: 690,
        title: 'Estela de los Canales',
        subtitle: 'Advertencia de los ingenieros',
        kind: 'mesoStele',
        lines: [
          '«Las corrientes superiores empujan hacia los arcos circulares de la ciudad. Las inferiores arrastran sedimentos a las vetas bajas.»',
          '«Mercaderes de los valles lejanos remontan estas mismas esclusas buscando polvo rojo para sus aldeas.»',
        ],
      },
    ],
    braziers: [
      { id: 'brazier_acueducto', x: 2560, y: 540, name: 'Brasero de la Compuerta Oriental' },
    ],
    pickups: [
      {
        id: 'pickup_nail_act2_1',
        x: 1550,
        y: 355,
        kind: 'nailSeal',
        name: 'Sello de Cobre Templado',
        description: 'Aumenta permanentemente el daño de tu mandoble (+6). Grabado con muescas circulares.',
      },
    ],
    gates: [],
    enemies: [
      { id: 'e_acue_shield_1', kind: 'shieldAnt', x: 640, y: 474, patrolMinX: 420, patrolMaxX: 960 },
      { id: 'e_acue_zealot_1', kind: 'antZealot', x: 1450, y: 632, patrolMinX: 1345, patrolMaxX: 1640 },
      { id: 'e_acue_skimmer_1', kind: 'cenoteSkimmer', x: 1120, y: 675, patrolMinX: 780, patrolMaxX: 1290 },
      { id: 'e_acue_brute_1', kind: 'crimsonBrute', x: 2050, y: 468, patrolMinX: 1850, patrolMaxX: 2410 },
      { id: 'e_acue_mite_1', kind: 'crystalMite', x: 2140, y: 706, patrolMinX: 2060, patrolMaxX: 2240 },
    ],
    props: [
      { x: 180, y: 540, kind: 'aqueductSpout', scale: 1.0 },
      { x: 520, y: 540, kind: 'mesoColumn', scale: 1.0 },
      { x: 940, y: 50, kind: 'hangingLantern', scale: 1.1 },
      { x: 1380, y: 690, kind: 'clayPots', scale: 1.0 },
      { x: 1620, y: 690, kind: 'antBrazier', scale: 1.0 },
      { x: 1920, y: 540, kind: 'redBannerPole', scale: 1.05 },
      { x: 2220, y: 425, kind: 'hangingLantern', scale: 0.95 },
      { x: 2660, y: 540, kind: 'circularArch', scale: 1.0 },
    ],
  },

  // 5) NEW — Galerías de Vetas: Deep crystal-mining shafts & timber scaffolding connecting caves to Barrio de Canales
  galerias_vetas: {
    id: 'galerias_vetas',
    name: 'Galerías de Vetas',
    subtitle: 'Excavaciones donde el cristal tibio reemplaza a la leña',
    biome: 'crimsonCaves',
    width: 2740,
    height: 980,
    mapX: 13,
    mapY: 3,
    mapW: 2,
    mapH: 1,
    ambientLight: 0.45,
    starDensity: 0.03,
    music: 'crimsonCaves',
    houses: [
      { id: 'h_gal_arch', x: 860, y: 890, w: 660, h: 260, variant: 'aqueductArch', hasWarmLight: true },
      { id: 'h_gal_rot', x: 1960, y: 640, w: 340, h: 250, variant: 'antCircular', hasWarmLight: true },
    ],
    platforms: [
      // Left wall opening y=410..610 back to Cuevas Carmesíes
      { x: -40, y: 0, w: 60, h: 410, kind: 'crimsonstone' },
      { x: -40, y: 610, w: 60, h: 410, kind: 'crimsonstone' },
      // Right wall opening y=460..660 to Barrio de Canales
      { x: 2680, y: 0, w: 80, h: 460, kind: 'crimsonstone' },
      { x: 2680, y: 660, w: 80, h: 360, kind: 'crimsonstone' },
      // Ceiling
      { x: -40, y: -40, w: 2820, h: 90, kind: 'crimsonstone' },
      // Main mine basin floor
      { x: -40, y: 890, w: 2820, h: 130, kind: 'crimsonstone' },
      // Entry shelf west
      { x: -40, y: 610, w: 410, h: 280, kind: 'crimsonstone' },
      // Mining scaffold tiers
      { x: 520, y: 640, w: 280, h: 24, kind: 'antbridge', oneWay: true },
      { x: 880, y: 545, w: 310, h: 24, kind: 'antbridge', oneWay: true },
      { x: 1240, y: 445, w: 290, h: 24, kind: 'antbridge', oneWay: true },
      { x: 1580, y: 585, w: 280, h: 24, kind: 'antbridge', oneWay: true },
      // High eastern crystal vault shelf (holds quest crystal)
      { x: 1940, y: 395, w: 420, h: 24, kind: 'mesostone', oneWay: true },
      // East exit terrace
      { x: 1940, y: 640, w: 780, h: 250, kind: 'mesostone' },
      // Mid river piers
      { x: 640, y: 760, w: 220, h: 130, kind: 'mesostone' },
      { x: 1280, y: 760, w: 260, h: 130, kind: 'mesostone' },
    ],
    waterZones: [
      { id: 'wz_gal_river', x: 370, y: 830, w: 1570, h: 60, kind: 'river', flowVx: 230 },
    ],
    breakableWalls: [],
    spikes: [
      { x: 1020, y: 525, w: 110, h: 20, orientation: 'up', pogoable: true },
    ],
    exits: [
      {
        id: 'exit_galerias_to_cuevas',
        x: -20,
        y: 410,
        w: 45,
        h: 200,
        targetRoom: 'cuevas_carmesies',
        targetX: 3045,
        targetY: 880,
        direction: 'left',
      },
      {
        id: 'exit_galerias_to_canales',
        x: 2665,
        y: 460,
        w: 45,
        h: 200,
        targetRoom: 'barrio_canales',
        targetX: 90,
        targetY: 745,
        direction: 'right',
      },
    ],
    loreTablets: [
      {
        id: 'lore_galerias_1',
        x: 1410,
        y: 760,
        title: 'Cuaderno de Veta',
        subtitle: 'Notas escritas con polvo rojizo',
        kind: 'mesoStele',
        lines: [
          '«Tres días sin ver el techo pálido y mis manos dejaron de sangrar de frío. Solo arden un poco al cerrar el puño.»',
          '«Los enviados del sur llegaron en silencio a cambiar sal por esquirlas rojas. Dicen que en sus tierras también levantan altares a este calor.»',
        ],
      },
    ],
    braziers: [
      { id: 'brazier_galerias', x: 220, y: 610, name: 'Brasero de los Mineros' },
    ],
    pickups: [
      {
        id: 'pickup_relic_galerias',
        x: 1385,
        y: 385,
        kind: 'relic',
        name: 'Ámbar de Minero',
        description: 'Esquirla roja endurecida envuelta en hilo de cobre. Quienes la cargan dicen olvidar el nombre de su miedo.',
      },
      {
        id: 'pickup_qc_galerias',
        x: 2150,
        y: 335,
        kind: 'questCrystal',
        name: 'Cristal de Veta (Galerías)',
        description: 'Cristal sin pulir de las galerías profundas. Su interior zumba como una respiración tibia.',
      },
    ],
    gates: [],
    enemies: [
      { id: 'e_gal_mite_1', kind: 'crystalMite', x: 600, y: 616, patrolMinX: 530, patrolMaxX: 760 },
      { id: 'e_gal_shield_1', kind: 'shieldAnt', x: 1350, y: 694, patrolMinX: 1290, patrolMaxX: 1480 },
      { id: 'e_gal_brute_1', kind: 'crimsonBrute', x: 2210, y: 568, patrolMinX: 2010, patrolMaxX: 2490 },
      { id: 'e_gal_zealot_1', kind: 'antZealot', x: 2060, y: 337, patrolMinX: 1965, patrolMaxX: 2295 },
      { id: 'e_gal_mite_2', kind: 'crystalMite', x: 700, y: 736, patrolMinX: 655, patrolMaxX: 820 },
    ],
    props: [
      { x: 130, y: 610, kind: 'clayPots', scale: 1.05 },
      { x: 310, y: 610, kind: 'crystalClusterBig', scale: 1.1 },
      { x: 520, y: 50, kind: 'hangingRoots', scale: 1.25 },
      { x: 720, y: 760, kind: 'aqueductSpout', scale: 0.95 },
      { x: 980, y: 50, kind: 'hangingLantern', scale: 1.1 },
      { x: 1280, y: 445, kind: 'redBannerPole', scale: 0.9 },
      { x: 1680, y: 585, kind: 'crimsonCrystal', scale: 1.15 },
      { x: 1990, y: 395, kind: 'crystalClusterBig', scale: 1.2 },
      { x: 2310, y: 395, kind: 'antBrazier', scale: 0.95 },
      { x: 2460, y: 640, kind: 'mesoColumn', scale: 1.05 },
      { x: 2560, y: 640, kind: 'crimsonVein', scale: 1.2 },
    ],
  },

  // 6) Monumental Mesoamerican x Circular Ant Metropolis with Marcador Ixbal quest
  ciudad_hormigas: {
    id: 'ciudad_hormigas',
    name: 'Ciudad de las Hormigas',
    subtitle: 'Rotundas circulares y pirámides de ceniza roja',
    biome: 'antCity',
    width: 3920,
    height: 1080,
    mapX: 15,
    mapY: 2,
    mapW: 3,
    mapH: 2,
    ambientLight: 0.56,
    starDensity: 0.08,
    music: 'antCity',
    houses: [
      { id: 'h_city_rot_w', x: 240, y: 900, w: 460, h: 460, variant: 'antCircular', hasWarmLight: true },
      { id: 'h_city_arch_l', x: 820, y: 900, w: 560, h: 250, variant: 'aqueductArch', hasWarmLight: true },
      { id: 'h_city_pyr', x: 1540, y: 900, w: 820, h: 560, variant: 'mesoPyramid', hasWarmLight: true },
      { id: 'h_city_arch_r', x: 2420, y: 900, w: 380, h: 240, variant: 'aqueductArch', hasWarmLight: false },
      { id: 'h_city_rot_e', x: 2880, y: 900, w: 480, h: 480, variant: 'antCircular', hasWarmLight: true },
    ],
    platforms: [
      // Left wall opening y=560..760 back to Acueducto de las Compuertas
      { x: -40, y: 0, w: 60, h: 560, kind: 'mesostone' },
      { x: -40, y: 760, w: 60, h: 360, kind: 'mesostone' },
      // Right wall opening y=560..760 to Barrio de Canales
      { x: 3860, y: 0, w: 80, h: 560, kind: 'mesostone' },
      { x: 3860, y: 760, w: 80, h: 360, kind: 'mesostone' },
      // Ceiling with grand pyramid ascent opening x=1790..2110 up to Santuario Hormiguero
      { x: -40, y: -40, w: 1830, h: 100, kind: 'mesostone' },
      { x: 2110, y: -40, w: 1850, h: 100, kind: 'mesostone' },
      // Main grand plaza floor at y=900 (all houses & NPCs rest flush here!)
      { x: -40, y: 900, w: 4000, h: 220, kind: 'mesostone' },
      // West arrival terrace flush with left exit
      { x: -40, y: 760, w: 280, h: 140, kind: 'crimsonbrick' },
      // East departure terrace flush with right exit
      { x: 3600, y: 760, w: 340, h: 140, kind: 'crimsonbrick' },
      // Circular tiered walkways & bridges across the metropolis
      { x: 420, y: 690, w: 360, h: 24, kind: 'antbridge', oneWay: true },
      { x: 960, y: 635, w: 420, h: 24, kind: 'antbridge', oneWay: true },
      { x: 1480, y: 720, w: 340, h: 24, kind: 'mesostone', oneWay: true },
      { x: 1750, y: 545, w: 420, h: 24, kind: 'antbridge', oneWay: true },
      { x: 1760, y: 365, w: 400, h: 24, kind: 'antbridge', oneWay: true },
      { x: 1820, y: 215, w: 280, h: 24, kind: 'antbridge', oneWay: true },
      { x: 2240, y: 685, w: 360, h: 24, kind: 'antbridge', oneWay: true },
      { x: 2740, y: 620, w: 360, h: 24, kind: 'antbridge', oneWay: true },
      { x: 3200, y: 660, w: 360, h: 24, kind: 'antbridge', oneWay: true },
    ],
    breakableWalls: [],
    spikes: [],
    exits: [
      {
        id: 'exit_ciudad_to_acueducto',
        x: -20,
        y: 560,
        w: 45,
        h: 200,
        targetRoom: 'acueducto_sangre',
        targetX: 2740,
        targetY: 475,
        direction: 'left',
      },
      {
        id: 'exit_ciudad_to_canales',
        x: 3845,
        y: 560,
        w: 45,
        h: 200,
        targetRoom: 'barrio_canales',
        targetX: 90,
        targetY: 525,
        direction: 'right',
      },
      {
        id: 'exit_ciudad_to_santuario',
        x: 1790,
        y: -15,
        w: 320,
        h: 50,
        targetRoom: 'santuario_hormiguero',
        targetX: 1200,
        targetY: 785,
        direction: 'up',
      },
    ],
    loreTablets: [
      {
        id: 'lore_ciudad_hormiga',
        x: 1960,
        y: 900,
        title: 'Estela de los Anillos',
        subtitle: 'Oración tallada en la pirámide central',
        kind: 'mesoStele',
        lines: [
          '«Levantamos arcos redondos porque los ángulos rectos dejan entrar el viento blanco.»',
          '«Afuera cuentan que otros pueblos al otro lado del desierto también queman piedra roja en sus fogatas. Nos reconforta saber que no somos los únicos buscando calor.»',
        ],
      },
    ],
    braziers: [
      { id: 'brazier_ciudad_plaza', x: 1620, y: 900, name: 'Brasero de la Gran Pirámide' },
      { id: 'brazier_ciudad_este', x: 3440, y: 900, name: 'Brasero de los Canales' },
    ],
    pickups: [
      {
        id: 'pickup_relic_ciudad',
        x: 2920,
        y: 560,
        kind: 'relic',
        name: 'Disco Solar Carmesí',
        description: 'Reliquia circular de cobre bruñido usada durante las vigilias nocturnas de la colmena.',
      },
    ],
    gates: [],
    enemies: [
      { id: 'e_city_shield_1', kind: 'shieldAnt', x: 1090, y: 569, patrolMinX: 985, patrolMaxX: 1320 },
      { id: 'e_city_zealot_1', kind: 'antZealot', x: 1940, y: 487, patrolMinX: 1785, patrolMaxX: 2110 },
      { id: 'e_city_brute_1', kind: 'crimsonBrute', x: 2840, y: 548, patrolMinX: 2765, patrolMaxX: 3040 },
      { id: 'e_city_mite_1', kind: 'crystalMite', x: 3320, y: 636, patrolMinX: 3225, patrolMaxX: 3500 },
      { id: 'e_city_scarab_1', kind: 'crystalScarab', x: 640, y: 856, patrolMinX: 460, patrolMaxX: 900 },
    ],
    npcs: [
      {
        id: 'npc_ant_constructora',
        name: 'Arquitecta Citlali',
        title: 'Maestra de Arcos Circulares',
        x: 560,
        y: 900,
        visual: 'antCitizen',
        facing: -1,
        introLines: [
          'Bienvenido a nuestra colmena circular, viajero de capa roja.',
          'Diseñamos cada túnel sin esquinas para que el calor de los braseros gire sin perderse. Desde que las estrellas del cielo empezaron a enfriar la piedra, nadie duerme sin una brasa cerca.',
          'A veces las paredes crujen más fuerte que antes… pero mientras nos mantengamos juntos, al menos no estamos solos en la oscuridad.',
        ],
        repeatLines: [
          'Sube por las pasarelas de la pirámide central para llegar al santuario superior.',
          'Al este se extiende el Barrio de los Canales, donde aún descansan los viajeros que llegan de lejos.',
        ],
        hostileLines: [
          'No rompas los arcos que tanto nos costó levantar…',
        ],
        moonLines: [
          'Melchor pidió permiso para levantar su espejo en una plaza nueva, al este del barrio.',
          'Diseñé yo las peanas de plata: por primera vez un arco que no sirve para guardarse del frío, sino para mirar.',
        ],
      },
      {
        id: 'npc_ant_marcador',
        name: 'Marcador Ixbal',
        title: 'Escriba de la Veta',
        x: 1120,
        y: 900,
        visual: 'antZealot',
        facing: 1,
        introLines: [
          'Oh… disculpa que esté tan revuelto, forastero. Esta noche debía grabar la Marca de la Veta en una voluntaria que ya no soporta el frío…',
          '¡Y por las siete antenas, dejé olvidados mis tres Cristales de Veta abajo, en las Cuevas Carmesíes, las Galerías y el Cenote!',
          'No puedo abandonar el altar ni dejarla temblando sola. Tú y tu compañero parecéis ágiles… ¿podríais bajar a buscarlos?',
        ],
        repeatLines: [
          'Las tres esquirlas quedaron en las Cuevas Carmesíes, las Galerías de Vetas y la terraza oriental del Cenote.',
        ],
        hostileLines: [
          'Entiendo… supongo que tampoco es fácil mirar estas piedras desde fuera.',
        ],
        moonLines: [
          'El ingeniero de blanco dice que la Marca de la Veta es un anzuelo. ¡Por las siete antenas!',
          'Yo solo quería que Teya dejara de temblar… pero desde que subió a mirar su luna, ya no me pide el sello.',
        ],
      },
      {
        id: 'npc_ant_voluntaria',
        name: 'Aprendiz Teya',
        title: 'Vecina de la Plaza',
        x: 1245,
        y: 900,
        visual: 'antCitizen',
        facing: -1,
        introLines: [
          'No me mires así, viajero… sé que duele un poco los primeros días.',
          'Pero el invierno que baja de las estrellas blancas es peor. Dicen que con el sello tibio en el pecho ya no sueñas con los ojos del cielo.',
        ],
        repeatLines: [
          'Ixbal se pone nervioso cuando falta algo. Esperaré aquí junto al brasero.',
        ],
        hostileLines: [
          'No quiero pelear… solo quiero dejar de sentir tanto frío.',
        ],
        moonLines: [
          'Melchor me dejó mirar por su aparato. Vi algo redondo y pálido, muy lejos, que no me pedía nada.',
          'Ya no sueño con los ojos del cielo, viajero. Sueño con esa rueda quieta.',
        ],
      },
      {
        id: 'npc_ant_fanatico_plaza',
        name: 'Orador Rojo',
        title: 'Voz de la Vigilia',
        x: 2560,
        y: 900,
        visual: 'antZealot',
        facing: -1,
        introLines: [
          'La luz blanca allá arriba prometió silencio y nos dejó huesos vacíos.',
          'Algunos comerciantes que cruzan el desierto juran que en otros reinos distantes también prenden lámparas escarlata cuando cae la niebla.',
          '¿Duele a veces la fiebre? Sí… pero preferimos arder un poco antes que volver a quedarnos helados.',
        ],
        repeatLines: [
          'Pregúntale al peregrino del Barrio de los Canales. Él viene de tierras lejanas donde también honran la veta.',
        ],
        hostileLines: [
          'Entonces vete hacia el frío si tanto te agrada el silencio blanco.',
        ],
        moonLines: [
          '¡Hereje de plata! Predica un espejo muerto para robarles el calor a mis hermanos.',
          '¡La veta arde; su luna no calienta ni una sola antena!',
        ],
      },
    ],
    props: [
      { x: 140, y: 760, kind: 'circularArch', scale: 1.05 },
      { x: 380, y: 900, kind: 'clayPots', scale: 1.05 },
      { x: 680, y: 900, kind: 'redBannerPole', scale: 1.15 },
      { x: 960, y: 900, kind: 'mesoColumn', scale: 1.1 },
      { x: 1185, y: 900, kind: 'crimsonShrine', scale: 1.1 },
      { x: 1440, y: 900, kind: 'hangingLantern', scale: 1.0 },
      { x: 1740, y: 900, kind: 'circularArch', scale: 1.2 },
      { x: 2180, y: 900, kind: 'circularArch', scale: 1.2 },
      { x: 2380, y: 900, kind: 'redBannerPole', scale: 1.1 },
      { x: 2740, y: 900, kind: 'mesoColumn', scale: 1.15 },
      { x: 3040, y: 900, kind: 'clayPots', scale: 1.05 },
      { x: 3280, y: 900, kind: 'redBannerPole', scale: 1.1 },
      { x: 3680, y: 760, kind: 'circularArch', scale: 1.05 },
      { x: 1840, y: 60, kind: 'hangingLantern', scale: 1.15 },
      { x: 2070, y: 60, kind: 'hangingLantern', scale: 1.15 },
    ],
  },

  // 7) NEW — Barrio de los Canales: Inhabited canal district with distant-land pilgrim
  barrio_canales: {
    id: 'barrio_canales',
    name: 'Barrio de los Canales',
    subtitle: 'Pasadizos sobre el agua donde llegan peregrinos de lejos',
    biome: 'antCity',
    width: 2840,
    height: 1020,
    mapX: 18,
    mapY: 2,
    mapW: 2,
    mapH: 2,
    ambientLight: 0.54,
    starDensity: 0.06,
    music: 'antCity',
    houses: [
      { id: 'h_can_rot_w', x: 260, y: 940, w: 380, h: 360, variant: 'antCircular', hasWarmLight: true },
      { id: 'h_can_pyr', x: 960, y: 590, w: 460, h: 320, variant: 'mesoPyramid', hasWarmLight: true },
      { id: 'h_can_rot_e', x: 1780, y: 940, w: 440, h: 380, variant: 'antCircular', hasWarmLight: true },
      { id: 'h_can_arch', x: 2280, y: 940, w: 420, h: 260, variant: 'aqueductArch', hasWarmLight: true },
    ],
    platforms: [
      // Left wall: upper exit y=390..590 (Ciudad Hormigas), lower exit y=620..820 (Galerías de Vetas)
      { x: -40, y: 0, w: 60, h: 390, kind: 'mesostone' },
      { x: -40, y: 590, w: 60, h: 30, kind: 'mesostone' },
      { x: -40, y: 820, w: 60, h: 240, kind: 'mesostone' },
      // Right wall opening y=415..615 to the Común de la Luna
      { x: 2780, y: 0, w: 80, h: 415, kind: 'mesostone' },
      { x: 2780, y: 615, w: 80, h: 445, kind: 'crimsonbrick' },
      // Ceiling
      { x: -40, y: -40, w: 2900, h: 90, kind: 'mesostone' },
      // Canal basin floor
      { x: -40, y: 940, w: 2900, h: 120, kind: 'mesostone' },
      // West upper & lower docks
      { x: -40, y: 590, w: 360, h: 42, kind: 'mesostone' },
      { x: -40, y: 820, w: 360, h: 120, kind: 'mesostone' },
      // Central dry canal promenade & elevated pilgrim balcony
      { x: 520, y: 780, w: 460, h: 160, kind: 'mesostone' },
      { x: 940, y: 590, w: 820, h: 48, kind: 'mesostone' },
      // East landing & elevated bridge
      { x: 1840, y: 775, w: 480, h: 165, kind: 'mesostone' },
      { x: 2340, y: 615, w: 440, h: 325, kind: 'mesostone' },
      // Connecting woven causeways
      { x: 420, y: 520, w: 360, h: 24, kind: 'antbridge', oneWay: true },
      { x: 1840, y: 500, w: 320, h: 24, kind: 'antbridge', oneWay: true },
    ],
    waterZones: [
      { id: 'wz_can_w', x: 320, y: 855, w: 200, h: 85, kind: 'cenote', flowVx: 0 },
      { id: 'wz_can_mid', x: 980, y: 855, w: 860, h: 85, kind: 'river', flowVx: 185 },
      { id: 'wz_can_e', x: 2320, y: 855, w: 20, h: 85, kind: 'cenote', flowVx: 0 },
    ],
    breakableWalls: [],
    spikes: [],
    exits: [
      {
        id: 'exit_canales_to_ciudad',
        x: -20,
        y: 390,
        w: 45,
        h: 200,
        targetRoom: 'ciudad_hormigas',
        targetX: 3770,
        targetY: 705,
        direction: 'left',
      },
      {
        id: 'exit_canales_to_galerias',
        x: -20,
        y: 620,
        w: 45,
        h: 200,
        targetRoom: 'galerias_vetas',
        targetX: 2595,
        targetY: 590,
        direction: 'left',
      },
      {
        id: 'exit_canales_to_comun',
        x: 2765,
        y: 415,
        w: 45,
        h: 200,
        targetRoom: 'comun_lunar',
        targetX: 90,
        targetY: 555,
        direction: 'right',
      },
    ],
    loreTablets: [
      {
        id: 'lore_canales_mapa',
        x: 2540,
        y: 615,
        title: 'Registro del Embarcadero',
        subtitle: 'Nombres de lugares lejanos',
        kind: 'mesoStele',
        lines: [
          '«Salinas del Sur, el Valle de Cobre, las Cuevas del Ámbar: en cada embarcadero llegaron viajeros pidiendo una brasa roja.»',
          '«Nadie recuerda cuándo empezó a extenderse la devoción por la veta. Solo que la gente deja de llorar por el cielo vacío.»',
        ],
      },
    ],
    braziers: [
      { id: 'brazier_canales', x: 700, y: 780, name: 'Brasero del Embarcadero' },
    ],
    pickups: [
      {
        id: 'pickup_vessel_canales',
        x: 2000,
        y: 440,
        kind: 'vesselShard',
        name: 'Gota de Cobre y Veta',
        description: 'Aumenta permanentemente tu reserva de Lucidez (+33). Traída en un barquito desde el este.',
      },
    ],
    gates: [],
    enemies: [
      { id: 'e_can_skimmer_1', kind: 'cenoteSkimmer', x: 1240, y: 760, patrolMinX: 1040, patrolMaxX: 1740 },
      { id: 'e_can_shield_1', kind: 'shieldAnt', x: 1960, y: 709, patrolMinX: 1860, patrolMaxX: 2220 },
      { id: 'e_can_zealot_1', kind: 'antZealot', x: 1960, y: 442, patrolMinX: 1865, patrolMaxX: 2110 },
      { id: 'e_can_skimmer_2', kind: 'cenoteSkimmer', x: 430, y: 715, patrolMinX: 340, patrolMaxX: 520 },
      { id: 'e_can_acolyte_1', kind: 'moonAcolyte', x: 2500, y: 557, patrolMinX: 2400, patrolMaxX: 2700 },
    ],
    npcs: [
      {
        id: 'npc_ant_botera',
        name: 'Botera Zazil',
        title: 'Cuidadora de los Canales',
        x: 820,
        y: 780,
        visual: 'antCitizen',
        facing: -1,
        introLines: [
          'Cuidado con el agua del canal central: parece tranquila, pero tira fuerte hacia el este.',
          'Antes pasaban barcas cargadas de trigo y cerámica. Ahora casi todos piden esquirlas de cristal para calentar las casas de abajo.',
        ],
        repeatLines: [
          'Arriba, en el balcón de la pirámide, descansa un peregrino que cruzó el desierto de cobre.',
        ],
        hostileLines: [
          'Cuídate cerca del agua… no hace falta pelear aquí.',
        ],
        moonLines: [
          'Medio barrio sube al Común de la Luna a oír al forastero de blanco. El otro medio ya no le habla.',
          'Yo solo quiero que el agua siga corriendo y que nadie apague nada.',
        ],
      },
      {
        id: 'npc_peregrino_cobre',
        name: 'Peregrino de Cobre',
        title: 'Viajero de las Tierras Orientales',
        x: 1520,
        y: 590,
        visual: 'antCitizen',
        facing: -1,
        introLines: [
          '¿Tú también vienes de las dunas del oeste, pequeño manto rojo? Qué extraño… llevas otra mirada.',
          'Creíamos que el culto a la veta roja era solo cosa de estas hormigas, pero en los pueblos de allá lejos también veneran el carmesí.',
          'No lo hacen por maldad. Cuando la noche dura demasiado y el cielo solo ofrece silencio frío, la gente se agarra a cualquier cosa que dé calor… aunque le queme las manos poco a poco.',
        ],
        repeatLines: [
          'En otras tierras también cantan al cristal rojo. Es triste lo mucho que se parecen los pueblos cuando tienen miedo.',
        ],
        hostileLines: [
          'He caminado demasiado lejos para levantar armas contra otro viajero.',
        ],
        moonLines: [
          'En el este adoran la sal, en el oeste el cristal rojo… y ahora aquí, un espejo lejano.',
          'Melchor al menos no promete calor: promete verdad. Es la primera oferta honesta que oigo en este mundo.',
        ],
      },
    ],
    props: [
      { x: 120, y: 590, kind: 'circularArch', scale: 0.95 },
      { x: 590, y: 780, kind: 'clayPots', scale: 1.0 },
      { x: 900, y: 780, kind: 'redBannerPole', scale: 1.0 },
      { x: 1080, y: 590, kind: 'crimsonShrine', scale: 1.05 },
      { x: 1360, y: 590, kind: 'mesoColumn', scale: 1.05 },
      { x: 1680, y: 590, kind: 'hangingLantern', scale: 1.0 },
      { x: 2080, y: 775, kind: 'aqueductSpout', scale: 1.0, flip: true },
      { x: 2420, y: 615, kind: 'antBrazier', scale: 1.0 },
      { x: 2660, y: 615, kind: 'redBannerPole', scale: 1.1 },
    ],
  },

  // 8) Monumental upper sanctuary overlooking the circular city
  santuario_hormiguero: {
    id: 'santuario_hormiguero',
    name: 'Santuario del Hormiguero Rojo',
    subtitle: 'La cúspide circular donde arde la última fogata',
    biome: 'antCity',
    width: 2440,
    height: 960,
    mapX: 15,
    mapY: 1,
    mapW: 3,
    mapH: 1,
    ambientLight: 0.6,
    starDensity: 0.14,
    music: 'antCity',
    houses: [
      { id: 'h_sant_pyr_l', x: 180, y: 840, w: 460, h: 360, variant: 'mesoPyramid', hasWarmLight: false },
      { id: 'h_sant_rot', x: 840, y: 840, w: 760, h: 520, variant: 'antCircular', hasWarmLight: true },
      { id: 'h_sant_pyr_r', x: 1800, y: 840, w: 460, h: 360, variant: 'mesoPyramid', hasWarmLight: false },
    ],
    platforms: [
      { x: -40, y: 0, w: 60, h: 1000, kind: 'mesostone' },
      { x: 2380, y: 0, w: 80, h: 1000, kind: 'mesostone' },
      { x: -40, y: -40, w: 2520, h: 100, kind: 'mesostone' },
      // Floor with center descent opening x=1060..1380 back down to Ciudad de las Hormigas
      { x: -40, y: 840, w: 1100, h: 160, kind: 'crimsonbrick' },
      { x: 1380, y: 840, w: 1100, h: 160, kind: 'crimsonbrick' },
      // Central altar dais bridge over the descent opening
      { x: 1020, y: 745, w: 400, h: 24, kind: 'antbridge', oneWay: true },
      { x: 460, y: 635, w: 320, h: 24, kind: 'antbridge', oneWay: true },
      { x: 1660, y: 635, w: 320, h: 24, kind: 'antbridge', oneWay: true },
      { x: 960, y: 495, w: 520, h: 24, kind: 'mesostone', oneWay: true },
    ],
    breakableWalls: [],
    spikes: [],
    exits: [
      {
        id: 'exit_santuario_to_ciudad',
        x: 1060,
        y: 925,
        w: 320,
        h: 45,
        targetRoom: 'ciudad_hormigas',
        targetX: 1950,
        targetY: 270,
        direction: 'down',
      },
    ],
    loreTablets: [
      {
        id: 'lore_santuario_hormiga',
        x: 1220,
        y: 495,
        title: 'Estela de la Plegaria Roja',
        subtitle: 'Grabada con un punzón quebrado',
        kind: 'mesoStele',
        lines: [
          '«Sabemos que las vetas nos quiebran las articulaciones con el paso de las estaciones.»',
          '«Sabemos que las voces de los ancianos suenan cada vez más parecidas.»',
          '«Pero quienes bajan al cenote vuelven hablando de ojos inmóviles sobre el agua. Nadie se atreve a apagar la fogata.»',
        ],
      },
    ],
    braziers: [
      { id: 'brazier_santuario_hormiga', x: 760, y: 840, name: 'Brasero de la Vigilia Alta' },
    ],
    pickups: [
      {
        id: 'pickup_mask_santuario',
        x: 620,
        y: 575,
        kind: 'maskShard',
        name: 'Máscara de los Anillos Rojos',
        description: 'Aumenta permanentemente tu salud máxima (+1 HP). Ligera como papel endurecido al fuego.',
      },
      {
        id: 'pickup_relic_santuario',
        x: 1820,
        y: 575,
        kind: 'relic',
        name: 'Incensario Circular',
        description: 'Pequeño braserillo tallado que aún exhala un humo rojizo y dulce.',
      },
    ],
    gates: [],
    enemies: [
      { id: 'e_sant_shield_1', kind: 'shieldAnt', x: 560, y: 774, patrolMinX: 400, patrolMaxX: 720 },
      { id: 'e_sant_zealot_1', kind: 'antZealot', x: 1620, y: 782, patrolMinX: 1470, patrolMaxX: 1840 },
      { id: 'e_sant_brute_1', kind: 'crimsonBrute', x: 1120, y: 423, patrolMinX: 980, patrolMaxX: 1410 },
    ],
    npcs: [
      {
        id: 'npc_sacerdote_rojo',
        name: 'Custodio Ahau',
        title: 'Guardián del Altar Superior',
        x: 1220,
        y: 745,
        visual: 'antZealot',
        facing: -1,
        introLines: [
          'Perdona mi voz ronca, viajero… la fiebre ya lleva dos cosechas conmigo.',
          'Muchos allá afuera creen que cantamos al carmesí por orgullo. No entienden que solo nos aferramos a él para no congelarnos bajo la mirada del cielo.',
          'No te pido que te arrodilles ante nuestra fogata. Solo… no la apagues sin ofrecernos otra luz primero.',
        ],
        repeatLines: [
          'Descansa cuanto quieras junto al brasero antes de seguir tu camino.',
        ],
        hostileLines: [
          'Si apagas nuestra fogata, solo quedará el silencio frío de arriba.',
        ],
        moonLines: [
          'Si su luna es verdad, nuestra fogata es solo una hoguera de miedo. Si es mentira, la habremos apagado por un espejo.',
          'No sé qué esperar, viajero. Pero no dejes que nadie te diga qué mirar.',
        ],
      },
    ],
    props: [
      { x: 340, y: 840, kind: 'redBannerPole', scale: 1.2 },
      { x: 960, y: 840, kind: 'mesoColumn', scale: 1.15 },
      { x: 1480, y: 840, kind: 'mesoColumn', scale: 1.15 },
      { x: 1220, y: 745, kind: 'crimsonShrine', scale: 1.15 },
      { x: 1080, y: 60, kind: 'hangingLantern', scale: 1.15 },
      { x: 1360, y: 60, kind: 'hangingLantern', scale: 1.15 },
      { x: 2100, y: 840, kind: 'redBannerPole', scale: 1.2 },
      { x: 1960, y: 840, kind: 'clayPots', scale: 1.05 },
    ],
  },
  // 9) Común de la Luna — the birth of a new faith: Melchor's communal plaza lit by a projected moon
  comun_lunar: {
    id: 'comun_lunar',
    name: 'Común de la Luna',
    subtitle: 'Una plaza nueva donde se alaba un espejo lejano',
    biome: 'moonCommune',
    width: 3200,
    height: 960,
    mapX: 20,
    mapY: 2,
    mapW: 2,
    mapH: 1,
    ambientLight: 0.68,
    starDensity: 0.02,
    music: 'moonCommune',
    houses: [
      { id: 'h_comun_rot', x: 560, y: 760, w: 420, h: 200, variant: 'antCircular', hasWarmLight: false },
    ],
    platforms: [
      // Left wall opening y=415..615 back to the Barrio de los Canales
      { x: -40, y: 0, w: 60, h: 415, kind: 'moonashlar' },
      { x: -40, y: 615, w: 60, h: 345, kind: 'moonashlar' },
      { x: 3140, y: 0, w: 100, h: 960, kind: 'moonashlar' },
      // Ceiling
      { x: -40, y: -40, w: 3280, h: 100, kind: 'crimsonbrick' },
      // Main plaza floor
      { x: -40, y: 760, w: 3280, h: 200, kind: 'moonashlar' },
      // West entry terrace flush with the canals
      { x: -40, y: 615, w: 420, h: 145, kind: 'moonashlar' },
      // Communal dais carrying the moon projector
      { x: 1480, y: 700, w: 560, h: 60, kind: 'moonashlar' },
      { x: 1250, y: 730, w: 210, h: 24, kind: 'moonashlar', oneWay: true },
      { x: 2060, y: 730, w: 210, h: 24, kind: 'moonashlar', oneWay: true },
      // Side galleries
      { x: 540, y: 600, w: 300, h: 24, kind: 'moonashlar', oneWay: true },
      { x: 2380, y: 600, w: 320, h: 24, kind: 'moonashlar', oneWay: true },
      // Melchor's balcony (chalkboard + copper moon relic)
      { x: 2560, y: 470, w: 480, h: 24, kind: 'moonashlar', oneWay: true },
    ],
    breakableWalls: [],
    spikes: [],
    exits: [
      {
        id: 'exit_comun_to_canales',
        x: -20,
        y: 415,
        w: 45,
        h: 200,
        targetRoom: 'barrio_canales',
        targetX: 2740,
        targetY: 555,
        direction: 'left',
      },
    ],
    loreTablets: [
      {
        id: 'lore_comun_acta',
        x: 1540,
        y: 700,
        title: 'Acta del Común',
        subtitle: 'Grabada en plata sobre caliza',
        kind: 'mesoStele',
        lines: [
          '«Nosotros, obreras y soldados de la colmena, fundamos este Común para mirar juntos hacia arriba sin pedir calor a cambio.»',
          '«Melchor de la armadura blanca será nuestro Ingeniero hasta que la Luna se apague o hasta que dejemos de tener preguntas.»',
          '«La fogata de la veta seguirá ardiendo en la ciudad. Nadie la apagará: solo dejaremos de temerle al frío.»',
        ],
      },
      {
        id: 'lore_comun_pizarra',
        x: 2720,
        y: 470,
        title: 'Pizarra de Melchor',
        subtitle: 'Números de cobre y tiza',
        kind: 'mesoStele',
        lines: [
          '«Ciclo n.º 29: el disco menguó un sexto. Repite cada 27 pasos de vigilia. No parpadea: responde.»',
          '«Las estrellas cosidas pierden pulso cuando el disco crece. La Luna no fue hecha por manos de Starmaker: es anterior a ellos, y les sobrevivirá.»',
          '«El frío de la ceniza baja de los ojos falsos, no de la rueda pálida. Nota: preguntar a la colmena si las antenas sueñan.»',
        ],
      },
    ],
    braziers: [{ id: 'brazier_comun', x: 1120, y: 760, name: 'Brasero de Plata del Común' }],
    pickups: [
      {
        id: 'pickup_relic_comun',
        x: 2840,
        y: 420,
        kind: 'relic',
        name: 'Luna de Cobre',
        description: 'Disco de cobre pulido que reproduce la rueda pálida. Aún huele a aceite de salinas y a tiza.',
      },
    ],
    gates: [],
    enemies: [
      { id: 'e_comun_scarab_1', kind: 'crystalScarab', x: 820, y: 716, patrolMinX: 640, patrolMaxX: 1040 },
    ],
    npcs: [
      {
        id: 'npc_melchor',
        name: 'Melchor',
        title: 'Ingeniero de la Luna Naciente',
        x: 1900,
        y: 700,
        visual: 'moonEngineer',
        facing: -1,
        introLines: [
          'Ah… un visitante que camina en dos patas y huele a ceniza. No temas a mis vigías: solo desconfían de quien trae el calor rojo de la veta.',
          'Mira hacia arriba, forastero. ¿Ves esa rueda pálida? No es una estrella cosida ni un ojo que acecha. Es la Luna. Yo la traje aquí.',
          'Estudié a los que tejieron astros falsos. Aprendí a medir la luz que llega de verdad a través de la ceniza: un solo cuerpo, redondo, que calla y que vuelve cada noche.',
          'Este traje me mantiene vivo en los pozos fríos donde aún se ve el cielo. Y este proyector la reproduce para mis hermanos hormiga, que nacieron sin techo y sin luna.',
          'Los de la veta roja prometen calor. Yo no prometo calor: prometo verdad. ¿Y tú? ¿Qué es para ti la Luna?',
        ],
        repeatLines: [
          'La Luna crece y mengua, pero nunca miente. Cuando la niebla baja, vuelve. Eso enseño a mis oyentes.',
          'Mis vigías olfatean la veta en quien pasa. Diles que vienes de mi parte… si es que vienes de mi parte.',
        ],
        hostileLines: [
          'Tú… tú cosiste esos ojos muertos que aterrorizan a las hormigas. Reconozco el hilo de la Estrella Lejana en tu capa.',
          'No apartes la mirada. Mira la Luna. Mira lo que un Starmaker nunca pudo dar: una luz que no se apaga cuando dejas de cantarle.',
        ],
        hostilePrompt: 'Observar al ingeniero',
      },
      {
        id: 'npc_oyente_balam',
        name: 'Oyente Balam',
        title: 'Obrero convertido',
        x: 1660,
        y: 700,
        visual: 'moonConvert',
        facing: 1,
        introLines: [
          'Antes cantaba a la veta como todos. Luego subí a escuchar al de blanco.',
          'No es que la veta mintiera. Es que la Luna no pide nada: ni sello, ni fiebre, ni entregar a mi hermana a una grieta.',
          'El Orador Rojo dice que estamos perdidos. Pero duermo sin brasero y ya no me tiemblan las antenas.',
        ],
        repeatLines: ['La rueda pálida vuelve cada noche. Yo subo a mirarla cada noche.'],
        hostileLines: ['Tú cosiste los ojos del cielo. Balam no te responde. La Luna tampoco.'],
      },
      {
        id: 'npc_oyente_ix',
        name: 'Oyente Ix',
        title: 'Primera nacida del Común',
        x: 1980,
        y: 700,
        visual: 'moonConvert',
        facing: -1,
        introLines: [
          '¡Mira, mira! Yo soy la primera larva que eclosionó bajo la Luna.',
          'Melchor dice que no nací sin cielo: nací con un cielo nuevo, pequeño y plateado, que cabe en una plaza.',
          'Cuando sea grande quiero medir estrellas de verdad, como él.',
        ],
        repeatLines: ['¿Tú también vienes a mirar la Luna? Yo le cuento mis cosas. Melchor dice que está bien.'],
        hostileLines: ['El de blanco dice que no hay malas preguntas, pero tú me das miedo. Me voy junto al proyector.'],
      },
    ],
    props: [
      { x: 1780, y: 700, kind: 'moonProjector', scale: 1.0 },
      { x: 1300, y: 760, kind: 'moonBanner', scale: 1.1 },
      { x: 2220, y: 760, kind: 'moonBanner', scale: 1.1, flip: true },
      { x: 2600, y: 470, kind: 'moonChalk', scale: 1.0 },
      { x: 1470, y: 760, kind: 'mesoColumn', scale: 1.05 },
      { x: 2050, y: 760, kind: 'mesoColumn', scale: 1.05 },
      { x: 380, y: 760, kind: 'crystalClusterBig', scale: 1.0 },
      { x: 1020, y: 760, kind: 'crystalClusterBig', scale: 0.9, flip: true },
      { x: 1240, y: 760, kind: 'clayPots', scale: 1.0 },
      { x: 2460, y: 760, kind: 'clayPots', scale: 1.0 },
      { x: 2320, y: 760, kind: 'moonBanner', scale: 0.95 },
      { x: 420, y: 50, kind: 'hangingRoots', scale: 1.2 },
      { x: 980, y: 50, kind: 'hangingRoots', scale: 1.1 },
      { x: 2300, y: 50, kind: 'hangingLantern', scale: 1.0 },
    ],
  },
};
