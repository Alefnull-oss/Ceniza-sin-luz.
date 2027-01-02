import type { RoomDef, RoomId } from './types';
import { ACT2_ROOMS } from './world/act2Rooms';
import { BAMBOO_ROOMS } from './world/bambooRooms';
import { DESERT_ROOMS } from './world/desertRooms';
import { FUNGAL_ROOMS } from './world/fungalRooms';
import { LUNAR_EAST_ROOMS } from './world/lunarEastRooms';
import { MIST_GROTTO_ROOMS } from './world/mistGrottoRooms';
import { SALT_ROOMS } from './world/saltRooms';
import { NEST_ROOMS } from './world/nestRooms';
import { TOWN_ROOMS } from './world/townRooms';
import { TOWER_ROOMS } from './world/towerRooms';
import { UPPER_ROOMS } from './world/upperRooms';

export const WORLD_ROOMS: Record<RoomId, RoomDef> = {
  ...TOWN_ROOMS,
  ...DESERT_ROOMS,
  ...NEST_ROOMS,
  ...UPPER_ROOMS,
  ...FUNGAL_ROOMS,
  ...TOWER_ROOMS,
  ...ACT2_ROOMS,
  ...LUNAR_EAST_ROOMS,
  ...BAMBOO_ROOMS,
  ...MIST_GROTTO_ROOMS,
  ...SALT_ROOMS,
};

export const TOTAL_ROOMS = Object.keys(WORLD_ROOMS).length;

export const TOTAL_RELICS =
  Object.values(WORLD_ROOMS).reduce(
    (sum, room) => sum + room.pickups.filter((p) => p.kind === 'relic').length,
    0
  ) + 1; // +1 for the sentient weapon relic 毒雾子母刀 (Dú wù zǐ mǔ dāo)

export const TOTAL_TABLETS = Object.values(WORLD_ROOMS).reduce(
  (sum, room) => sum + room.loreTablets.length,
  0
);

export function getRoom(id: RoomId): RoomDef {
  return WORLD_ROOMS[id];
}
