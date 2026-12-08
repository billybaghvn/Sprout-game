import {CritterConfig} from '../types/game';

export const BOND_LEVEL_THRESHOLDS = [0, 40, 110, 220, 380];

export function getBondLevelFromXp(xp: number): number {
  let lvl = 1;
  for (let i = 1; i < BOND_LEVEL_THRESHOLDS.length; i++) {
    if (xp >= BOND_LEVEL_THRESHOLDS[i]) {
      lvl = i + 1;
    }
  }
  return Math.min(5, lvl);
}

export function getBondProgress(xp: number): {
  level: number;
  currentInLevel: number;
  neededForNext: number;
  isMax: boolean;
} {
  const level = getBondLevelFromXp(xp);
  if (level >= 5) {
    return {level: 5, currentInLevel: 1, neededForNext: 1, isMax: true};
  }
  const prev = BOND_LEVEL_THRESHOLDS[level - 1];
  const next = BOND_LEVEL_THRESHOLDS[level];
  return {
    level,
    currentInLevel: xp - prev,
    neededForNext: next - prev,
    isMax: false,
  };
}

export const CRITTERS: CritterConfig[] = [
  {
    id: 'momo',
    name: {vi: 'Sprout', en: 'Sprout'},
    title: {vi: 'Cáo Chồi Non', en: 'Sprout Fox'},
    bio: {
      vi: 'Tinh nghịch, đội mũ hạt dẻ có chồi xanh và rất mê dâu tây vương miện cùng kẹo ngọt.',
      en: 'Playful little fox with a sprout-topped acorn cap who loves crowned strawberries and candy jars.',
    },
    primaryColor: '#E87A3E',
    accentColor: '#4CAF50',
    unlockRequirement: {type: 'starter', value: 0},
    skill: {
      id: 'acornBombs',
      chargeGem: 'acorn',
      baseChargeNeeded: 10,
      name: {vi: 'Mưa Bom Hạt Dẻ', en: 'Acorn Bomb Drop'},
      description: {
        vi: 'Thả 2 Bom Hạt Dẻ xuống bàn cờ (tăng lên 3 bom ở Cấp Thân Thiết cao).',
        en: 'Drops 2 Acorn Bombs onto the board (scales up to 3 bombs at higher Bond levels).',
      },
    },
    reactions: [
      {
        type: 'bounce',
        unlockBondLevel: 1,
        label: {vi: 'Nhảy tưng tưng', en: 'Happy Hop'},
        quotes: {
          vi: ['Hihi! Chơi xếp ngọc đi nào!', 'Mũ hạt dẻ của tớ sắp rơi kìa!'],
          en: ['Hehe! Ready to match some gems?', 'Whoa, my acorn hat almost bounced off!'],
        },
      },
      {
        type: 'giggle',
        unlockBondLevel: 1,
        label: {vi: 'Cười nhột bụng', en: 'Tickle Giggle'},
        quotes: {
          vi: ['Á nhột quá đi mất!', 'Đừng chọc bụng tớ nữa hihi!'],
          en: ['Ack, that tickles so much!', 'Stop poking my tummy, hehe!'],
        },
      },
      {
        type: 'blush',
        unlockBondLevel: 2,
        label: {vi: 'Ngại ngùng thả tim', en: 'Shy Blush'},
        quotes: {
          vi: ['Cậu vuốt đầu êm quá à...', 'Tớ thích ở cạnh cậu nhất khu rừng!'],
          en: ['Your head pats are so warm...', 'You are my favorite friend in the grove!'],
        },
      },
      {
        type: 'spin',
        unlockBondLevel: 3,
        label: {vi: 'Xoay đuôi chóng mặt', en: 'Tail-Chase Spin'},
        quotes: {
          vi: ['Ủa cái đuôi chạy đâu mất tiêu rồi?!', 'Chóng mặt quá... thấy toàn hạt dẻ!'],
          en: ['Wait, where did my fluffy tail go?!', 'So dizzy... I see spinning acorns!'],
        },
      },
      {
        type: 'sneeze',
        unlockBondLevel: 4,
        label: {vi: 'Hắt hơi cánh hoa', en: 'Petal Sneeze'},
        quotes: {
          vi: ['Hắt... XÌ! Bay hết phấn hoa rồi!', 'Mũi tớ ngứa quá, ắt xì!'],
          en: ['Ah... CHOO! Flower petals everywhere!', 'Tickly nose alert—achoo!'],
        },
      },
      {
        type: 'superDance',
        unlockBondLevel: 5,
        label: {vi: 'Vũ điệu Rừng Vàng', en: 'Golden Grove Dance'},
        quotes: {
          vi: ['Xem tớ múa gọi sao lấp lánh nè!', 'Đôi bạn thân nhất khu vườn lên sân khấu!'],
          en: ['Watch my starlight victory wiggle!', 'Best grove partners forever!'],
        },
      },
    ],
  },
  {
    id: 'pip',
    name: {vi: 'Pip', en: 'Pip'},
    title: {vi: 'Mầm Rêu Xanh', en: 'Mossy Sprout'},
    bio: {
      vi: 'Sinh vật bé xíu nở ra từ sương sớm, mỗi lần vui là chiếc lá trên đầu rung rinh.',
      en: 'A tiny sprite born from morning dew whose sprout leaf wiggles whenever it gets excited.',
    },
    primaryColor: '#56B870',
    accentColor: '#F3D26B',
    unlockRequirement: {type: 'level', value: 2},
    skill: {
      id: 'sproutConvert',
      chargeGem: 'leaf',
      baseChargeNeeded: 10,
      name: {vi: 'Phép Nảy Mầm', en: 'Sprout Bloom'},
      description: {
        vi: 'Biến 4–6 viên ngọc ngẫu nhiên thành loại ngọc đang cần thu thập hoặc Lá Sương.',
        en: 'Transforms 4–6 random gems into your current target gem or Dewdrop Leaves.',
      },
    },
    reactions: [
      {
        type: 'bounce',
        unlockBondLevel: 1,
        label: {vi: 'Nảy mầm phấn khích', en: 'Sprout Boing'},
        quotes: {
          vi: ['Boing! Nắng hôm nay ấm quá!', 'Tớ cao thêm được 1 milimét rồi đó!'],
          en: ['Boing! The sunshine feels amazing!', 'I grew a whole millimeter today!'],
        },
      },
      {
        type: 'giggle',
        unlockBondLevel: 1,
        label: {vi: 'Rung lá khúc khích', en: 'Leaf Wiggle'},
        quotes: {
          vi: ['Hí hí, lá tớ đang vẫy tay với cậu nè!', 'Chạm nữa đi, thích lắm!'],
          en: ['Teehee, my sprout is waving at you!', 'Boop me again, please!'],
        },
      },
      {
        type: 'blush',
        unlockBondLevel: 2,
        label: {vi: 'Nở nụ hoa hồng', en: 'Rosy Bud'},
        quotes: {
          vi: ['Ngại quá, má tớ đỏ như trái dâu rồi!', 'Cảm ơn vì đã tưới nắng cho tớ!'],
          en: ['Oh my, my cheeks turned berry red!', 'Thanks for brightening my moss!'],
        },
      },
      {
        type: 'spin',
        unlockBondLevel: 3,
        label: {vi: 'Chong chóng lá', en: 'Leaf Helicopter'},
        quotes: {
          vi: ['Vù vù! Tớ sắp bay lên ngọn cây rồi!', 'Chong chóng Pip cất cánh!'],
          en: ['Whoosh! I am taking off into the canopy!', 'Sprout helicopter engage!'],
        },
      },
      {
        type: 'sneeze',
        unlockBondLevel: 4,
        label: {vi: 'Bắn giọt sương', en: 'Dewdrop Poot'},
        quotes: {
          vi: ['Píp! Bắn ra cầu vồng sương rồi kìa!', 'Hắt xì ra toàn lá non!'],
          en: ['Peep! I sneezed a mini rainbow mist!', 'Sprout sneeze incoming!'],
        },
      },
      {
        type: 'superDance',
        unlockBondLevel: 5,
        label: {vi: 'Lễ hội Mùa Xuân', en: 'Springtime Twirl'},
        quotes: {
          vi: ['Cả khu vườn đang nở hoa theo nhịp nhảy!', 'Pip siêu cấp đáng yêu đây!'],
          en: ['The whole meadow is blooming with us!', 'Maximum sprout sparkle unlocked!'],
        },
      },
    ],
  },
  {
    id: 'bubu',
    name: {vi: 'Bubu', en: 'Bubu'},
    title: {vi: 'Gấu Mật Tròn', en: 'Honey Bearcub'},
    bio: {
      vi: 'Gấu con bụng tròn mê mật ong rừng, hơi lười nhưng sẵn sàng đập tan dây leo giúp bạn.',
      en: 'A chubby bear cub obsessed with forest honey who happily smashes tricky vines for friends.',
    },
    primaryColor: '#C58547',
    accentColor: '#F5B83D',
    unlockRequirement: {type: 'stars', value: 7},
    skill: {
      id: 'honeySmash',
      chargeGem: 'amber',
      baseChargeNeeded: 11,
      name: {vi: 'Cú Vỗ Mật Ong', en: 'Honey Paw Smash'},
      description: {
        vi: 'Phá sạch vùng 3×3 ở khu vực nhiều rêu/mục tiêu nhất và tặng thêm +1 lượt đi!',
        en: 'Smashes a 3×3 zone prioritizing moss/goals and grants +1 bonus move!',
      },
    },
    reactions: [
      {
        type: 'bounce',
        unlockBondLevel: 1,
        label: {vi: 'Bụng núng nính', en: 'Belly Bounce'},
        quotes: {
          vi: ['Bộp bộp! Bụng tớ đựng được 10 hũ mật đó!', 'Có quả rừng nào cho Bubu không?'],
          en: ['Boing! My belly holds ten jars of honey!', 'Got any forest treats for Bubu?'],
        },
      },
      {
        type: 'giggle',
        unlockBondLevel: 1,
        label: {vi: 'Cười híp mắt', en: 'Honey Giggle'},
        quotes: {
          vi: ['Khà khà, gãi đúng chỗ ngứa rồi!', 'Vui quá đi, muốn ôm một cái!'],
          en: ['Hehe, right behind the ears!', 'Bear hug time!'],
        },
      },
      {
        type: 'blush',
        unlockBondLevel: 2,
        label: {vi: 'Chia sẻ mật ngọt', en: 'Sweet Blushing'},
        quotes: {
          vi: ['Tớ chia cho cậu nửa hũ mật yêu thích luôn!', 'Cậu tốt với Bubu quá à!'],
          en: ['I will share half my favorite honey jar with you!', 'You are sweeter than honey!'],
        },
      },
      {
        type: 'spin',
        unlockBondLevel: 3,
        label: {vi: 'Lăn tròn như bánh', en: 'Roly-Poly Roll'},
        quotes: {
          vi: ['Lăn lăn lăn... ôi đụng gốc cây rồi!', 'Gấu tròn biến hình thành quả bóng!'],
          en: ['Rolling, rolling... boop, hit a mossy stump!', 'Bear ball mode activated!'],
        },
      },
      {
        type: 'sneeze',
        unlockBondLevel: 4,
        label: {vi: 'Hắt hơi bong bóng mật', en: 'Honey Bubble Sneeze'},
        quotes: {
          vi: ['Hắt xì! Bay ra bong bóng vàng óng nè!', 'Bọt mật ngọt bay tứ tung rồi!'],
          en: ['Achoo! Golden honey bubbles everywhere!', 'Sticky sparkle sneeze!'],
        },
      },
      {
        type: 'superDance',
        unlockBondLevel: 5,
        label: {vi: 'Điệu nhảy Gấu Mật', en: 'Honey Bear Boogie'},
        quotes: {
          vi: ['Lắc bên trái, lắc bên phải, ăn mật nào!', 'Bubu sẵn sàng phá đảo mọi màn chơi!'],
          en: ['Wiggle left, wiggle right, honey time!', 'Bubu is unstoppable today!'],
        },
      },
    ],
  },
  {
    id: 'kiko',
    name: {vi: 'Kiko', en: 'Kiko'},
    title: {vi: 'Ếch Sương Mai', en: 'Dewdrop Frog'},
    bio: {
      vi: 'Chú ếch xanh đội mũ nấm nhỏ, thích nhảy trên lá sen và hát đệm mỗi khi bạn ăn combo.',
      en: 'A cheerful teal frog wearing a tiny mushroom cap who sings along with every combo cascade.',
    },
    primaryColor: '#3BA99C',
    accentColor: '#E56B6F',
    unlockRequirement: {type: 'level', value: 5},
    skill: {
      id: 'dewSplash',
      chargeGem: 'berry',
      baseChargeNeeded: 10,
      name: {vi: 'Vũ Điệu Giọt Sương', en: 'Dewdrop Splash'},
      description: {
        vi: 'Bắn 6–8 tia nước xóa các ô rêu và viên ngọc mục tiêu trên khắp bàn cờ.',
        en: 'Splashes 6–8 water droplets clearing moss tiles and target gems across the board.',
      },
    },
    reactions: [
      {
        type: 'bounce',
        unlockBondLevel: 1,
        label: {vi: 'Nhảy cóc siêu cao', en: 'Super Ribbit Leap'},
        quotes: {
          vi: ['Ộp ộp! Nhảy cao tận đám mây luôn!', 'Mưa sương mát quá đi!'],
          en: ['Ribbit! Almost touched the treetops!', 'Refreshing morning dew!'],
        },
      },
      {
        type: 'giggle',
        unlockBondLevel: 1,
        label: {vi: 'Phồng má ộp ộp', en: 'Puffy Cheek Ribbit'},
        quotes: {
          vi: ['Phồng má nè... BỤP! Hihi!', 'Kiko hát tặng cậu bài ca rừng xanh nhé!'],
          en: ['Puffy cheeks... POP! Hehe!', 'Let me sing you a forest chorus!'],
        },
      },
      {
        type: 'blush',
        unlockBondLevel: 2,
        label: {vi: 'Đội mũ che mặt', en: 'Mushroom Cap Peek'},
        quotes: {
          vi: ['Trốn dưới mũ nấm chút xíu... ú òa!', 'Cậu khen tớ hát hay hả? Ngại ghê!'],
          en: ['Peeking under my mushroom hat... peekaboo!', 'You really like my singing?'],
        },
      },
      {
        type: 'spin',
        unlockBondLevel: 3,
        label: {vi: 'Nhào lộn lá sen', en: 'Lilypad Backflip'},
        quotes: {
          vi: ['Lộn nhào 360 độ tiếp đất hoàn hảo!', '10 điểm nghệ thuật cho Kiko!'],
          en: ['360 lilypad backflip—nailed the landing!', 'Ten out of ten style points!'],
        },
      },
      {
        type: 'sneeze',
        unlockBondLevel: 4,
        label: {vi: 'Thổi bong bóng nước', en: 'Bubble Pop Sneeze'},
        quotes: {
          vi: ['Ộp... XÌ! Mười quả bong bóng bay lên kìa!', 'Ối, làm ướt màn hình mất rồi!'],
          en: ['Ribbit... CHOO! Ten bubbles floating up!', 'Oops, splashed the screen!'],
        },
      },
      {
        type: 'superDance',
        unlockBondLevel: 5,
        label: {vi: 'Hòa nhạc Đêm Mưa', en: 'Raindrop Concert'},
        quotes: {
          vi: ['Ộp-la-la! Nhạc trưởng Kiko khai màn!', 'Combo nổ rộn ràng như tiếng mưa!'],
          en: ['Ribbit-la-la! Maestro Kiko takes the stage!', 'Combos drumming like summer rain!'],
        },
      },
    ],
  },
  {
    id: 'lumi',
    name: {vi: 'Lumi', en: 'Lumi'},
    title: {vi: 'Cú Đèn Lồng', en: 'Lantern Owl'},
    bio: {
      vi: 'Cú nhỏ mắt to phát sáng dịu nhẹ trong hoàng hôn, luôn tìm thấy nước đi bí mật giúp bạn.',
      en: 'A starry-eyed owlet whose feathers glow softly at dusk, spotting hidden match lines with ease.',
    },
    primaryColor: '#7A68A6',
    accentColor: '#F6C95E',
    unlockRequirement: {type: 'stars', value: 16},
    skill: {
      id: 'lanternCross',
      chargeGem: 'blossom',
      baseChargeNeeded: 11,
      name: {vi: 'Tia Sáng Chữ Thập', en: 'Lantern Crossbeam'},
      description: {
        vi: 'Phóng luồng sáng quét sạch toàn bộ 1 hàng ngang và 1 cột dọc trung tâm.',
        en: 'Fires twin golden beams clearing an entire row and column in a giant cross.',
      },
    },
    reactions: [
      {
        type: 'bounce',
        unlockBondLevel: 1,
        label: {vi: 'Vỗ cánh lấp lánh', en: 'Sparkle Flutter'},
        quotes: {
          vi: ['Hú hú! Ánh đèn rừng đã sẵn sàng!', 'Đêm nay sao sáng quá cậu ơi!'],
          en: ['Hoo-hoo! Forest lanterns are glowing bright!', 'The stars look magical tonight!'],
        },
      },
      {
        type: 'giggle',
        unlockBondLevel: 1,
        label: {vi: 'Nghiêng đầu tò mò', en: 'Curious Head Tilt'},
        quotes: {
          vi: ['Hú? Cậu vừa gãi cằm tớ đúng không?', 'Xù lông tròn vo luôn rồi nè!'],
          en: ['Hoo? Was that a chin scratch?', 'Puffing up into a round feather ball!'],
        },
      },
      {
        type: 'blush',
        unlockBondLevel: 2,
        label: {vi: 'Chớp mắt lung linh', en: 'Starry Blink'},
        quotes: {
          vi: ['Đôi mắt tớ đang lấp lánh vì cậu đó!', 'Cảm ơn cậu đã chơi cùng Lumi!'],
          en: ['My eyes are sparkling just for you!', 'Thank you for visiting the twilight glade!'],
        },
      },
      {
        type: 'spin',
        unlockBondLevel: 3,
        label: {vi: 'Lượn vòng ánh trăng', en: 'Moonlight Loop'},
        quotes: {
          vi: ['Vù! Lượn một vòng quanh đèn lồng!', 'Nhìn tớ bay siêu êm nè!'],
          en: ['Swoosh! Looping right past the fireflies!', 'Silent owl aerobatics!'],
        },
      },
      {
        type: 'sneeze',
        unlockBondLevel: 4,
        label: {vi: 'Hắt hơi bụi sao', en: 'Stardust Sneeze'},
        quotes: {
          vi: ['Hú... XÌ! Bụi sao rơi đầy khu vườn rồi!', 'Một hạt đom đóm bay vào mũi tớ!'],
          en: ['Hoo... CHOO! Stardust sparkles everywhere!', 'A firefly tickled my beak!'],
        },
      },
      {
        type: 'superDance',
        unlockBondLevel: 5,
        label: {vi: 'Vũ khúc Đom Đóm', en: 'Firefly Waltz'},
        quotes: {
          vi: ['Cả bầy đom đóm đang nhảy cùng chúng ta!', 'Lumi tỏa sáng rực rỡ nhất đêm nay!'],
          en: ['Every firefly is waltzing with us!', 'Lumi shines brightest by your side!'],
        },
      },
    ],
  },
  {
    id: 'sora',
    name: {vi: 'Sora', en: 'Sora'},
    title: {vi: 'Hươu Ánh Sao', en: 'Starlight Fawn'},
    bio: {
      vi: 'Linh thú huyền thoại với cặp sừng nở hoa ánh trăng, mang đến phép màu Cầu Vồng mạnh nhất.',
      en: 'A mythical forest fawn with blossoming antlers who channels the rarest Rainbow Prism magic.',
    },
    primaryColor: '#D8A27A',
    accentColor: '#7BC9E8',
    unlockRequirement: {type: 'stars', value: 24},
    skill: {
      id: 'starPrism',
      chargeGem: 'mushroom',
      baseChargeNeeded: 12,
      name: {vi: 'Lăng Kính Cầu Vồng', en: 'Starlight Prism'},
      description: {
        vi: 'Tạo ngay 1 Viên Cầu Vồng Lăng Kính (và thêm 1 Tia Nắng ở Cấp Thân Thiết 3+).',
        en: 'Spawns a Rainbow Prism Orb (plus a Sunbeam Striper at Bond Lv.3+).',
      },
    },
    reactions: [
      {
        type: 'bounce',
        unlockBondLevel: 1,
        label: {vi: 'Nhảy nhẹ như gió', en: 'Breeze Prance'},
        quotes: {
          vi: ['Bước chân tớ để lại những bông hoa phát sáng!', 'Khu vườn thật yên bình khi có cậu.'],
          en: ['Every step leaves glowing blossoms behind!', 'The grove feels peaceful with you here.'],
        },
      },
      {
        type: 'giggle',
        unlockBondLevel: 1,
        label: {vi: 'Vẫy tai tinh nghịch', en: 'Playful Ear Flick'},
        quotes: {
          vi: ['Hihi, hoa trên sừng tớ rung chuông kìa!', 'Cậu thích nghe tiếng chuông gió không?'],
          en: ['Hehe, the chimes on my antlers are ringing!', 'Can you hear the woodland bells?'],
        },
      },
      {
        type: 'blush',
        unlockBondLevel: 2,
        label: {vi: 'Cúi đầu thân thiện', en: 'Gentle Nuzzle'},
        quotes: {
          vi: ['Cậu là người giữ vườn tuyệt vời nhất!', 'Ánh sao sẽ luôn bảo vệ khu vườn của chúng ta.'],
          en: ['You are the kindest grove keeper!', 'Starlight will always guide our sanctuary.'],
        },
      },
      {
        type: 'spin',
        unlockBondLevel: 3,
        label: {vi: 'Xoay vòng cầu vồng', en: 'Prism Pirouette'},
        quotes: {
          vi: ['Bảy sắc ánh sáng xoay quanh chúng mình!', 'Phép màu khu vườn đang tỏa sáng!'],
          en: ['Seven colors swirling in harmony!', 'Ancient woodland magic awakened!'],
        },
      },
      {
        type: 'sneeze',
        unlockBondLevel: 4,
        label: {vi: 'Hắt hơi cực quang', en: 'Aurora Sneeze'},
        quotes: {
          vi: ['Át... XÌ! Ôi tớ lỡ gọi cầu vồng mini rồi!', 'Đáng yêu quá mà đúng không?'],
          en: ['Ah... CHOO! Oops, summoned a mini aurora!', 'Still majestic, right?'],
        },
      },
      {
        type: 'superDance',
        unlockBondLevel: 5,
        label: {vi: 'Khúc ca Rừng Thần', en: 'Astral Grove Anthem'},
        quotes: {
          vi: ['Mọi sinh vật trong khu vườn cùng chúc mừng cậu!', 'Sức mạnh Ánh Sao đạt đỉnh cao!'],
          en: ['The entire sanctuary celebrates with you!', 'Starlight bond at full radiance!'],
        },
      },
    ],
  },
  {
    id: 'puff',
    name: {vi: 'Puff', en: 'Puff'},
    title: {vi: 'Thỏ Mây Bồng Bềnh', en: 'Cloud Bunny'},
    bio: {
      vi: 'Bé thỏ bông trắng muốt nở từ Trứng Phép Thuật, thích nhún nhảy trên mây hồng và tạo Tia Nắng.',
      en: 'A fluffy cloud-soft bunny hatched from a magic egg who loves bouncing and conjuring Sunbeam Stripers.',
    },
    primaryColor: '#F5D5E0',
    accentColor: '#93C5FD',
    unlockRequirement: {type: 'egg', value: 1},
    skill: {
      id: 'cloudStripers',
      chargeGem: 'blossom',
      baseChargeNeeded: 9,
      name: {vi: 'Cơn Gió Tia Nắng', en: 'Cloudbeam Gust'},
      description: {
        vi: 'Biến 2–3 viên ngọc trên bàn thành Tia Nắng ngang/dọc sẵn sàng quét bàn!',
        en: 'Turns 2–3 gems on the board into Sunbeam Stripers ready to sweep rows & columns!',
      },
    },
    reactions: [
      {
        type: 'bounce',
        unlockBondLevel: 1,
        label: {vi: 'Nhảy bông gòn', en: 'Fluffy Cloud Hop'},
        quotes: {
          vi: ['Boing boing! Tai tớ bay phấp phới kìa!', 'Mềm như kẹo bông luôn đó!'],
          en: ['Boing boing! Look at my floppy ears fly!', 'Softer than a morning cloud!'],
        },
      },
      {
        type: 'giggle',
        unlockBondLevel: 1,
        label: {vi: 'Cười rung tai', en: 'Ear-Wiggle Giggle'},
        quotes: {
          vi: ['Hihi, cậu đang gãi tai dài của tớ hả?', 'Thỏ mây thích được vuốt lắm!'],
          en: ['Hehe, are you tickling my long ears?', 'Cloud bunnies love pats!'],
        },
      },
      {
        type: 'blush',
        unlockBondLevel: 2,
        label: {vi: 'Cuộn tròn bông xù', en: 'Cotton Puff Blush'},
        quotes: {
          vi: ['Cảm ơn cậu đã ấp trứng cho Puff nha!', 'Ở cạnh cậu ấm hơn cả nắng mai!'],
          en: ['Thank you for hatching me!', 'Being with you is warmer than sunshine!'],
        },
      },
      {
        type: 'spin',
        unlockBondLevel: 3,
        label: {vi: 'Lốc xoáy kẹo bông', en: 'Cotton Swirl'},
        quotes: {
          vi: ['Vù vù! Biến thành cục mây xoay tròn!', 'Chóng mặt mà vui quá đi!'],
          en: ['Whoosh! Turning into a spinning cloud puff!', 'Dizzy but super fun!'],
        },
      },
      {
        type: 'sneeze',
        unlockBondLevel: 4,
        label: {vi: 'Hắt hơi sao hồng', en: 'Star-Puff Sneeze'},
        quotes: {
          vi: ['Píp... XÌ! Bay ra cả bầu trời sao hồng!', 'Lông mũi tớ hơi nhột hihi!'],
          en: ['Peep... CHOO! Pink stardust everywhere!', 'Fluffy nose tickles!'],
        },
      },
      {
        type: 'superDance',
        unlockBondLevel: 5,
        label: {vi: 'Vũ điệu Mây Hồng', en: 'Skybeam Bunny Dance'},
        quotes: {
          vi: ['Nhảy lên mây đón cầu vồng nào!', 'Puff siêu cấp bồng bềnh xuất chiêu!'],
          en: ['Hopping into the rainbow clouds!', 'Maximum fluff power activated!'],
        },
      },
    ],
  },
  {
    id: 'toto',
    name: {vi: 'Toto', en: 'Toto'},
    title: {vi: 'Nhím Hổ Phách', en: 'Amber Hedgehog'},
    bio: {
      vi: 'Chú nhím nhỏ ấm áp đội chiếc lá phong đỏ, cuộn tròn lăn xéo qua bàn cờ để gom ngọc siêu nhanh.',
      en: 'A cozy amber hedgehog wearing an autumn maple leaf who rolls diagonally across the board clearing gems.',
    },
    primaryColor: '#D48A3B',
    accentColor: '#E05A52',
    unlockRequirement: {type: 'egg', value: 1},
    skill: {
      id: 'amberDiagonal',
      chargeGem: 'amber',
      baseChargeNeeded: 10,
      name: {vi: 'Lăn Chéo Hổ Phách', en: 'Amber Cross Roll'},
      description: {
        vi: 'Cuộn tròn quét sạch 2 đường chéo hình chữ X xuyên qua tâm bàn cờ!',
        en: 'Rolls through both glowing X-diagonals across the center of the board!',
      },
    },
    reactions: [
      {
        type: 'bounce',
        unlockBondLevel: 1,
        label: {vi: 'Bật lò xo lá phong', en: 'Maple Leaf Hop'},
        quotes: {
          vi: ['Gai tớ mềm xèo à, đừng sợ nhé!', 'Lăn một vòng cho khỏe chân nào!'],
          en: ['My quills are super soft, promise!', 'Time for a cozy woodland roll!'],
        },
      },
      {
        type: 'giggle',
        unlockBondLevel: 1,
        label: {vi: 'Khúc khích ôm hạt', en: 'Acorn Snuggle'},
        quotes: {
          vi: ['Hí hí, cậu chọc mũi tớ buồn cười quá!', 'Cho Toto thêm quả rừng đi!'],
          en: ['Teehee, booping my nose tickles!', 'Got any crunchy berries for Toto?'],
        },
      },
      {
        type: 'blush',
        unlockBondLevel: 2,
        label: {vi: 'Xù lông ngại ngùng', en: 'Cozy Quill Blush'},
        quotes: {
          vi: ['Toto quý cậu nhiều lắm luôn đó!', 'Chiếc lá trên đầu tớ đang đỏ lên kìa!'],
          en: ['Toto adores hanging out with you!', 'My maple leaf is blushing bright red!'],
        },
      },
      {
        type: 'spin',
        unlockBondLevel: 3,
        label: {vi: 'Bóng nhím siêu tốc', en: 'Turbo Hedgehog Roll'},
        quotes: {
          vi: ['Vút vút! Quả cầu hổ phách lăn tới đây!', 'Nhanh hơn cả gió mùa thu!'],
          en: ['Zoom zoom! Amber tumble-ball incoming!', 'Faster than the autumn breeze!'],
        },
      },
      {
        type: 'sneeze',
        unlockBondLevel: 4,
        label: {vi: 'Hắt hơi lá vàng', en: 'Autumn Leaf Sneeze'},
        quotes: {
          vi: ['Hắt... XÌ! Rụng đầy lá phong vàng rồi!', 'Trời thu se lạnh quá đi!'],
          en: ['Ah... CHOO! Golden maple leaves everywhere!', 'Breezy autumn tickles!'],
        },
      },
      {
        type: 'superDance',
        unlockBondLevel: 5,
        label: {vi: 'Vũ điệu Mùa Thu', en: 'Golden Harvest Spin'},
        quotes: {
          vi: ['Lăn bên trái, bật bên phải, nổ combo thôi!', 'Toto đã sẵn sàng phá đảo bàn ngọc!'],
          en: ['Roll left, hop right, combo time!', 'Toto is unstoppable!'],
        },
      },
    ],
  },
];

export function getCritterById(id: string): CritterConfig {
  return CRITTERS.find((c) => c.id === id) ?? CRITTERS[0];
}
