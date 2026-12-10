import {BoosterType, DecorItemDef, DecorItemId, PlacedDecorItem, PlayerSaveData} from '../types/game';

export const COZY_GOAL = 300;

export const WALL_Y_MIN = 8;
export const WALL_Y_MAX = 38;
export const FLOOR_Y_MIN = 47;
export const FLOOR_Y_MAX = 90;
export const ROOM_X_MIN = 9;
export const ROOM_X_MAX = 91;

export const DECOR_ITEMS: DecorItemDef[] = [
  // Wall items (5)
  {
    id: 'fox_portrait',
    zone: 'wall',
    name: {vi: 'Tranh Khung Cáo', en: 'Fox Portrait'},
    cozyPoints: 25,
    price: 0,
    widthPx: 62,
    heightPx: 62,
    defaultX: 68,
    defaultY: 22,
  },
  {
    id: 'wood_clock',
    zone: 'wall',
    name: {vi: 'Đồng Hồ Gỗ', en: 'Wood Clock'},
    cozyPoints: 20,
    price: 70,
    widthPx: 54,
    heightPx: 66,
    defaultX: 82,
    defaultY: 20,
  },
  {
    id: 'bunting_flags',
    zone: 'wall',
    name: {vi: 'Dây Cờ Tam Giác', en: 'Bunting Flags'},
    cozyPoints: 20,
    price: 60,
    widthPx: 118,
    heightPx: 44,
    defaultX: 52,
    defaultY: 11,
  },
  {
    id: 'wall_shelf',
    zone: 'wall',
    name: {vi: 'Kệ Gỗ Treo Tường', en: 'Wall Shelf'},
    cozyPoints: 30,
    price: 90,
    widthPx: 92,
    heightPx: 54,
    defaultX: 74,
    defaultY: 29,
  },
  {
    id: 'fairy_lights',
    zone: 'wall',
    name: {vi: 'Đèn Dây Ấm', en: 'Fairy Lights'},
    cozyPoints: 35,
    price: 110,
    widthPx: 124,
    heightPx: 46,
    defaultX: 30,
    defaultY: 10,
  },

  // Floor items (7)
  {
    id: 'round_rug',
    zone: 'floor',
    name: {vi: 'Thảm Tròn Ấm', en: 'Round Rug'},
    cozyPoints: 25,
    price: 0,
    widthPx: 136,
    heightPx: 64,
    defaultX: 52,
    defaultY: 70,
    isFlatFloor: true,
    isPetFavorite: true,
  },
  {
    id: 'cozy_cushion',
    zone: 'floor',
    name: {vi: 'Gối Nằm Êm', en: 'Cozy Cushion'},
    cozyPoints: 20,
    price: 0,
    widthPx: 72,
    heightPx: 46,
    defaultX: 31,
    defaultY: 74,
    isFlatFloor: true,
    isPetFavorite: true,
  },
  {
    id: 'sprout_plant',
    zone: 'floor',
    name: {vi: 'Chậu Cây Mầm', en: 'Sprout Pot'},
    cozyPoints: 25,
    price: 65,
    widthPx: 58,
    heightPx: 74,
    defaultX: 84,
    defaultY: 54,
  },
  {
    id: 'acorn_bowl',
    zone: 'floor',
    name: {vi: 'Bát Hạt Dẻ', en: 'Acorn Bowl'},
    cozyPoints: 15,
    price: 50,
    widthPx: 54,
    heightPx: 42,
    defaultX: 66,
    defaultY: 79,
  },
  {
    id: 'mini_table',
    zone: 'floor',
    name: {vi: 'Bàn Gỗ Mini', en: 'Mini Wood Table'},
    cozyPoints: 35,
    price: 120,
    widthPx: 84,
    heightPx: 70,
    defaultX: 74,
    defaultY: 58,
  },
  {
    id: 'cardboard_box',
    zone: 'floor',
    name: {vi: 'Hộp Giấy Cozy', en: 'Cozy Box'},
    cozyPoints: 20,
    price: 55,
    widthPx: 68,
    heightPx: 56,
    defaultX: 20,
    defaultY: 60,
    isPetFavorite: true,
  },
  {
    id: 'floor_lamp',
    zone: 'floor',
    name: {vi: 'Đèn Cây Ấm', en: 'Floor Lamp'},
    cozyPoints: 40,
    price: 140,
    widthPx: 56,
    heightPx: 112,
    defaultX: 88,
    defaultY: 66,
  },
];

export interface LoftWishDef {
  id: string;
  itemId: DecorItemId;
  rewardBooster: BoosterType;
}

export const LOFT_WISHES: LoftWishDef[] = [
  {id: 'wish_acorn_bowl', itemId: 'acorn_bowl', rewardBooster: 'paw'},
  {id: 'wish_cardboard_box', itemId: 'cardboard_box', rewardBooster: 'cross'},
  {id: 'wish_bunting_flags', itemId: 'bunting_flags', rewardBooster: 'shuffle'},
  {id: 'wish_sprout_plant', itemId: 'sprout_plant', rewardBooster: 'paw'},
  {id: 'wish_wood_clock', itemId: 'wood_clock', rewardBooster: 'cross'},
  {id: 'wish_wall_shelf', itemId: 'wall_shelf', rewardBooster: 'shuffle'},
  {id: 'wish_fairy_lights', itemId: 'fairy_lights', rewardBooster: 'paw'},
  {id: 'wish_mini_table', itemId: 'mini_table', rewardBooster: 'cross'},
  {id: 'wish_floor_lamp', itemId: 'floor_lamp', rewardBooster: 'shuffle'},
];

export interface ActiveLoftWish extends LoftWishDef {
  item: DecorItemDef;
}

export function getActiveLoftWish(save: PlayerSaveData): ActiveLoftWish | null {
  const clearedCount = Object.values(save.levels).filter((l) => l.completed).length;
  if (clearedCount < 1) return null;
  const completedSet = new Set(save.completedWishIds ?? []);
  const placedSet = new Set(save.placedDecor.map((p) => p.id));
  for (const wish of LOFT_WISHES) {
    if (!completedSet.has(wish.id) && !placedSet.has(wish.itemId)) {
      return {...wish, item: getDecorItemById(wish.itemId)};
    }
  }
  return null;
}

export const STARTER_OWNED_DECOR: DecorItemId[] = [
  'fox_portrait',
  'round_rug',
  'cozy_cushion',
];

export const STARTER_PLACED_DECOR: PlacedDecorItem[] = [
  {id: 'fox_portrait', x: 68, y: 22},
  {id: 'round_rug', x: 52, y: 70},
  {id: 'cozy_cushion', x: 31, y: 74},
];

export function getDecorItemById(id: DecorItemId): DecorItemDef {
  return DECOR_ITEMS.find((item) => item.id === id) ?? DECOR_ITEMS[0];
}

export function clampDecorCoords(
  id: DecorItemId,
  x: number,
  y: number
): {x: number; y: number} {
  const def = getDecorItemById(id);
  const clampedX = Math.min(ROOM_X_MAX, Math.max(ROOM_X_MIN, x));
  const clampedY =
    def.zone === 'wall'
      ? Math.min(WALL_Y_MAX, Math.max(WALL_Y_MIN, y))
      : Math.min(FLOOR_Y_MAX, Math.max(FLOOR_Y_MIN, y));
  return {
    x: Math.round(clampedX * 10) / 10,
    y: Math.round(clampedY * 10) / 10,
  };
}

export function calculateCozyScore(placed: PlacedDecorItem[]): number {
  const uniqueIds = new Set(placed.map((p) => p.id));
  let total = 0;
  uniqueIds.forEach((id) => {
    total += getDecorItemById(id).cozyPoints;
  });
  return total;
}
