import {AchievementDef, BackgroundId, BackgroundItem, EggItem} from '../types/game';

export const BACKGROUNDS: BackgroundItem[] = [
  {
    id: 'grove_default',
    name: {vi: 'Phòng Nắng & Đồi Xanh', en: 'Sunlit Striped Study'},
    description: {
      vi: 'Tường sọc kem ấm áp cùng khung cửa sổ nhìn ra đồi cỏ chồi non phẳng.',
      en: 'Warm cream striped wall with a sunny window overlooking flat green hills.',
    },
    themeVariant: 'grove_default',
    accentColor: '#4CAF50',
    price: 0,
    particleColor: '#4CAF50',
  },
  {
    id: 'twilight_default',
    name: {vi: 'Đồi Tím Hoàng Hôn', en: 'Pastel Dusk Meadow'},
    description: {
      vi: 'Bầu trời tím nhạt tối giản với trăng lưỡi liềm và thảm cỏ xanh dịu mắt.',
      en: 'Minimal pastel lavender dusk with crescent moon and soft meadow hills.',
    },
    themeVariant: 'twilight_default',
    accentColor: '#8B5CF6',
    price: 0,
    particleColor: '#FDE047',
  },
  {
    id: 'cherry_blossom',
    name: {vi: 'Đồi Hoa Đào Phẳng', en: 'Sakura Vector Hills'},
    description: {
      vi: 'Nền hồng đào pastel cùng tán cây tròn viền nâu và cánh hoa 2D nhẹ nhàng.',
      en: 'Soft sakura pastel hills with brown-outlined canopies and 2D drifting petals.',
    },
    themeVariant: 'cherry_blossom',
    accentColor: '#F472B6',
    price: 120,
    particleColor: '#F472B6',
  },
  {
    id: 'autumn_maple',
    name: {vi: 'Góc Gỗ Mùa Thu', en: 'Cozy Autumn Wood'},
    description: {
      vi: 'Vách gỗ nhạt ấm cúng kết hợp tán lá cam cáo Sprout và đồi vàng mật.',
      en: 'Warm light-wood trim paired with fox-orange autumn puffs and honey hills.',
    },
    themeVariant: 'autumn_maple',
    accentColor: '#E87A3E',
    price: 160,
    particleColor: '#E87A3E',
  },
  {
    id: 'starlight_lake',
    name: {vi: 'Hồ Sao Xanh Pastel', en: 'Pastel Starlight Pond'},
    description: {
      vi: 'Nền trời xanh phấn phẳng với hồ nước hình khối và các ngôi sao bốn cánh.',
      en: 'Flat pastel sky blue scene with geometric pond, crescent moon, and 2D stars.',
    },
    themeVariant: 'starlight_lake',
    accentColor: '#38BDF8',
    price: 220,
    particleColor: '#FDE047',
  },
];

export function getBackgroundById(id: BackgroundId): BackgroundItem {
  return BACKGROUNDS.find((bg) => bg.id === id) ?? BACKGROUNDS[0];
}

export const PET_EGGS: EggItem[] = [
  {
    id: 'moss_egg',
    name: {vi: 'Trứng Rêu Xanh', en: 'Mossy Grove Egg'},
    description: {
      vi: 'Ấp nở linh thú rừng đáng yêu (có cơ hội nở Thỏ Mây Puff). Nếu trùng sẽ tặng +60 XP Thân Thiết & 3 Quả Rừng!',
      en: 'Hatches a forest critter (chance for Puff the Cloud Bunny). Duplicates grant +60 Bond XP & 3 Treats!',
    },
    price: 110,
    shellColor: '#56B870',
    spotColor: '#D9F99D',
    glowColor: '#6EE7B7',
    pool: ['pip', 'bubu', 'kiko', 'puff', 'momo'],
  },
  {
    id: 'honey_egg',
    name: {vi: 'Trứng Mật Vàng', en: 'Golden Honey Egg'},
    description: {
      vi: 'Tỉ lệ cao nở linh thú độc quyền từ trứng: Thỏ Mây Puff hoặc Nhím Hổ Phách Toto!',
      en: 'High chance to hatch egg-exclusive critters: Puff the Cloud Bunny or Toto the Amber Hedgehog!',
    },
    price: 200,
    shellColor: '#E89B2D',
    spotColor: '#FEF3C7',
    glowColor: '#FDE047',
    pool: ['puff', 'toto', 'lumi', 'bubu', 'kiko'],
  },
  {
    id: 'starlight_egg',
    name: {vi: 'Trứng Ánh Sao Huyền Thoại', en: 'Starlight Mythic Egg'},
    description: {
      vi: 'Ưu tiên nở ra linh thú bạn CHƯA SỞ HỮU (bao gồm Sora, Lumi, Puff và Toto)!',
      en: 'Prioritizes hatching a critter you DO NOT OWN yet (including Sora, Lumi, Puff & Toto)!',
    },
    price: 320,
    shellColor: '#7A68A6',
    spotColor: '#BAE6FD',
    glowColor: '#C4B5FD',
    pool: ['puff', 'toto', 'sora', 'lumi', 'kiko', 'bubu', 'pip'],
    guaranteedNew: true,
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_100_matches',
    title: {vi: '100 Viên Ngọc Đầu Tiên', en: 'First 100 Matches'},
    description: {
      vi: 'Ghép và xóa tổng cộng 100 viên ngọc trong bàn chơi.',
      en: 'Match and clear a total of 100 forest gems.',
    },
    target: 100,
    rewardCoins: 80,
    rewardTreats: 3,
    getProgress: (save) => save.totalMatches,
  },
  {
    id: 'tutorial_graduate',
    title: {vi: 'Tốt Nghiệp Khu Vườn', en: 'Grove Graduate'},
    description: {
      vi: 'Hoàn thành cả 3 màn Hướng dẫn cơ chế Match-3.',
      en: 'Complete all 3 interactive Match-3 Tutorial stages.',
    },
    target: 3,
    rewardCoins: 90,
    rewardTreats: 4,
    getProgress: (save) =>
      [1, 2, 3].filter((id) => Boolean(save.levels[id]?.completed)).length,
  },
  {
    id: 'all_critters',
    title: {vi: 'Sưu Tập Trọn Bộ Linh Thú', en: 'All Critters Collected'},
    description: {
      vi: 'Mở khóa và đón đủ cả 8 linh thú về Khu Chăm Sóc.',
      en: 'Unlock and welcome all 8 woodland critters into your Sanctuary.',
    },
    target: 8,
    rewardCoins: 250,
    rewardTreats: 10,
    getProgress: (save) => Object.values(save.critters).filter((c) => c.unlocked).length,
  },
  {
    id: 'streak_10_days',
    title: {vi: 'Chuỗi 10 Ngày Gắn Bó', en: '10-Day Streak'},
    description: {
      vi: 'Ghé thăm khu vườn và chăm sóc linh thú 10 ngày liên tiếp.',
      en: 'Visit your grove and care for critters 10 days in a row.',
    },
    target: 10,
    rewardCoins: 300,
    rewardTreats: 10,
    getProgress: (save) => save.loginStreak,
  },
  {
    id: 'special_master',
    title: {vi: 'Bậc Thầy Nổ Phép Thuật', en: 'Special Gem Maestro'},
    description: {
      vi: 'Kích hoạt tổng cộng 25 viên nổ đặc biệt (Tia, Bom, Cầu Vồng).',
      en: 'Detonate 25 special power-up gems across your runs.',
    },
    target: 25,
    rewardCoins: 120,
    rewardTreats: 4,
    getProgress: (save) => save.totalSpecialsTriggered,
  },
  {
    id: 'egg_hatcher',
    title: {vi: 'Người Ấp Trứng May Mắn', en: 'First Egg Hatched'},
    description: {
      vi: 'Mua và ấp nở thành công ít nhất 1 quả Trứng Linh Thú trong Cửa Hàng.',
      en: 'Purchase and hatch at least 1 Pet Egg from the Grove Shop.',
    },
    target: 1,
    rewardCoins: 75,
    rewardTreats: 4,
    getProgress: (save) => save.eggsHatched,
  },
  {
    id: 'bond_lv5',
    title: {vi: 'Tình Bạn Cấp Tối Đa', en: 'Soulmate Bond Lv.5'},
    description: {
      vi: 'Nâng Cấp Thân Thiết của ít nhất 1 linh thú lên Cấp 5.',
      en: 'Raise any woodland critter to maximum Bond Level 5.',
    },
    target: 5,
    rewardCoins: 150,
    rewardTreats: 6,
    getProgress: (save) =>
      Math.max(1, ...Object.values(save.critters).map((c) => c.bondLevel)),
  },
  {
    id: 'style_collector',
    title: {vi: 'Nghệ Nhân Trang Trí', en: 'Grove Decorator'},
    description: {
      vi: 'Sở hữu ít nhất 3 hình nền khu vườn khác nhau trong Cửa Hàng.',
      en: 'Own at least 3 different grove backgrounds in your collection.',
    },
    target: 3,
    rewardCoins: 110,
    rewardTreats: 4,
    getProgress: (save) => save.ownedBackgrounds.length,
  },
];
