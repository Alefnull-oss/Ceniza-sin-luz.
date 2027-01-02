import type { RoomDef } from '../types';
import { SALT_BOAT_SHUT_LINES } from './sovereignLore';

export type SaltRoomId = 'espejos_de_sal';

/**
 * The Mar de Sal — white salt mirrors where the true sky is seen and nothing can be hidden.
 * The final boss of Act 2 holds the trial for the melody here: El Oidor de la Cuna.
 */
export const SALT_ROOMS: Record<SaltRoomId, RoomDef> = {
  espejos_de_sal: {
    id: 'espejos_de_sal',
    name: 'Espejos de Sal',
    subtitle: 'El Mar de Sal · donde nada se esconde',
    biome: 'saltFlats',
    width: 2400,
    height: 900,
    mapX: 28,
    mapY: 1,
    mapW: 2,
    mapH: 1,
    isBossRoom: true,
    bossKind: 'sovereign',
    bossSpawn: { x: 1250, y: 700, arenaMinX: 180, arenaMaxX: 2220, floorY: 700 },
    // The true sky over white salt: the brightest room under the false stars
    ambientLight: 0.82,
    starDensity: 0.6,
    music: 'sovereignBoss',
    platforms: [
      // Left wall with the landing where the boat is tied (opening y=500..700)
      { x: -40, y: 0, w: 60, h: 500, kind: 'saltcrust' },
      { x: -40, y: 700, w: 60, h: 200, kind: 'saltcrust' },
      // No ceiling: the flat is open to the true sky
      // The salt floor, whole and mirroring
      { x: -40, y: 700, w: 2480, h: 200, kind: 'saltcrust' },
      // Right shore: the east, where the cradle sleeps under the seal
      { x: 2400, y: 0, w: 60, h: 900, kind: 'saltcrust' },
      // Two low crystalline shelves at the edges of the arena (a breath, never a refuge)
      { x: 300, y: 540, w: 220, h: 22, kind: 'moonWalkway', oneWay: true },
      { x: 1880, y: 540, w: 220, h: 22, kind: 'moonWalkway', oneWay: true },
    ],
    breakableWalls: [],
    spikes: [],
    exits: [
      {
        id: 'exit_sal_to_embarcadero',
        x: -20,
        y: 500,
        w: 45,
        h: 200,
        targetRoom: 'embarcadero_hundido',
        targetX: 1600,
        targetY: 605,
        direction: 'left',
      },
    ],
    doors: [],
    loreTablets: [
      {
        id: 'lore_sal_salineros',
        x: 330,
        y: 700,
        title: 'Carta de los Salineros',
        subtitle: 'Escrita en tiza sobre la costra',
        kind: 'monument',
        lines: [
          '«Guardamos el silencio de la sal para que el llanto no se devore a sí mismo. Todo lo que se oye aquí queda escrito en los espejos.»',
          '«El verdadero cielo respira más allá de la sal, y aquí se le ve. Por eso venimos a oír, no a mirar.»',
          '«Si un juez de los que Serán cruza hacia ti, no le mientas: la sal te repite.»',
        ],
      },
    ],
    braziers: [{ id: 'brazier_sal', x: 150, y: 700, name: 'Farol de la Orilla' }],
    pickups: [],
    gates: [],
    enemies: [],
    npcs: [],
    props: [
      // The boat that carried the pilgrim across, tied at the landing
      { x: 96, y: 700, kind: 'sunkenBoat', scale: 1.05, flip: true },
      // The Semilla de la Vida, inlaid in the salt under the arena: the seal of the cradle
      { x: 1250, y: 700, kind: 'seedInlay', scale: 2.1 },
      { x: 640, y: 700, kind: 'seedInlay', scale: 1.0 },
      { x: 1860, y: 700, kind: 'seedInlay', scale: 1.0 },
      // Two silver columns of the court at the eastern shore
      { x: 2280, y: 700, kind: 'silverPillar', scale: 1.0 },
      { x: 2360, y: 700, kind: 'silverPillar', scale: 0.82 },
    ],
  },
};

/** The crossing itself: the last boat of the sunken dock, boarded once Zazil has readied it */
export const SALT_CROSSING_DOOR = {
  id: 'door_embarcadero_to_sal',
  x: 1600,
  y: 530,
  w: 84,
  h: 130,
  label: 'Zarpar · Mar de Sal',
  targetRoom: 'espejos_de_sal' as const,
  targetX: 120,
  targetY: 645,
  requiresSaltSeaReady: true,
  shutLines: SALT_BOAT_SHUT_LINES,
};
