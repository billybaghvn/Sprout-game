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
    name: {en: 'Sprout'},
    title: {en: 'Sprout Fox'},
    bio: {
      en: 'Playful little fox with a sprout-topped acorn cap who loves crowned strawberries and candy jars.',
    },
    primaryColor: '#E87A3E',
    accentColor: '#4CAF50',
    unlockRequirement: {type: 'starter', value: 0},
    skill: {
      id: 'acornBombs',
      chargeGem: 'acorn',
      baseChargeNeeded: 10,
      name: {en: 'Acorn Bomb Drop'},
      description: {
        en: 'Drops & detonates 2 Acorn Bombs in 3×3 blasts (3 bombs at higher Bond).',
      },
    },
    reactions: [
      {
        type: 'bounce',
        unlockBondLevel: 1,
        label: {en: 'Happy Hop'},
        quotes: {
          en: ['Hehe! Ready to match some gems?', 'Whoa, my acorn hat almost bounced off!'],
        },
      },
      {
        type: 'giggle',
        unlockBondLevel: 1,
        label: {en: 'Tickle Giggle'},
        quotes: {
          en: ['Ack, that tickles so much!', 'Stop poking my tummy, hehe!'],
        },
      },
      {
        type: 'blush',
        unlockBondLevel: 2,
        label: {en: 'Shy Blush'},
        quotes: {
          en: ['Your head pats are so warm...', 'You are my favorite friend in the grove!'],
        },
      },
      {
        type: 'spin',
        unlockBondLevel: 3,
        label: {en: 'Tail-Chase Spin'},
        quotes: {
          en: ['Wait, where did my fluffy tail go?!', 'So dizzy... I see spinning acorns!'],
        },
      },
      {
        type: 'sneeze',
        unlockBondLevel: 4,
        label: {en: 'Petal Sneeze'},
        quotes: {
          en: ['Ah... CHOO! Flower petals everywhere!', 'Tickly nose alert—achoo!'],
        },
      },
      {
        type: 'superDance',
        unlockBondLevel: 5,
        label: {en: 'Golden Grove Dance'},
        quotes: {
          en: ['Watch my starlight victory wiggle!', 'Best grove partners forever!'],
        },
      },
    ],
  },
  {
    id: 'pip',
    name: {en: 'Pip'},
    title: {en: 'Mossy Sprout'},
    bio: {
      en: 'A tiny sprite born from morning dew whose sprout leaf wiggles whenever it gets excited.',
    },
    primaryColor: '#56B870',
    accentColor: '#F3D26B',
    unlockRequirement: {type: 'level', value: 2},
    skill: {
      id: 'sproutConvert',
      chargeGem: 'leaf',
      baseChargeNeeded: 10,
      name: {en: 'Sprout Bloom'},
      description: {
        en: 'Transforms 4–6 random gems into your current target gem or Dewdrop Leaves.',
      },
    },
    reactions: [
      {
        type: 'bounce',
        unlockBondLevel: 1,
        label: {en: 'Sprout Boing'},
        quotes: {
          en: ['Boing! The sunshine feels amazing!', 'I grew a whole millimeter today!'],
        },
      },
      {
        type: 'giggle',
        unlockBondLevel: 1,
        label: {en: 'Leaf Wiggle'},
        quotes: {
          en: ['Teehee, my sprout is waving at you!', 'Boop me again, please!'],
        },
      },
      {
        type: 'blush',
        unlockBondLevel: 2,
        label: {en: 'Rosy Bud'},
        quotes: {
          en: ['Oh my, my cheeks turned berry red!', 'Thanks for brightening my moss!'],
        },
      },
      {
        type: 'spin',
        unlockBondLevel: 3,
        label: {en: 'Leaf Helicopter'},
        quotes: {
          en: ['Whoosh! I am taking off into the canopy!', 'Sprout helicopter engage!'],
        },
      },
      {
        type: 'sneeze',
        unlockBondLevel: 4,
        label: {en: 'Dewdrop Poot'},
        quotes: {
          en: ['Peep! I sneezed a mini rainbow mist!', 'Sprout sneeze incoming!'],
        },
      },
      {
        type: 'superDance',
        unlockBondLevel: 5,
        label: {en: 'Springtime Twirl'},
        quotes: {
          en: ['The whole meadow is blooming with us!', 'Maximum sprout sparkle unlocked!'],
        },
      },
    ],
  },
  {
    id: 'bubu',
    name: {en: 'Bubu'},
    title: {en: 'Honey Bearcub'},
    bio: {
      en: 'A chubby bear cub obsessed with forest honey who happily smashes tricky vines for friends.',
    },
    primaryColor: '#C58547',
    accentColor: '#F5B83D',
    unlockRequirement: {type: 'stars', value: 7},
    skill: {
      id: 'honeySmash',
      chargeGem: 'amber',
      baseChargeNeeded: 11,
      name: {en: 'Honey Paw Smash'},
      description: {
        en: 'Smashes a 3×3 zone prioritizing moss/goals and grants +1 bonus move!',
      },
    },
    reactions: [
      {
        type: 'bounce',
        unlockBondLevel: 1,
        label: {en: 'Belly Bounce'},
        quotes: {
          en: ['Boing! My belly holds ten jars of honey!', 'Got any forest treats for Bubu?'],
        },
      },
      {
        type: 'giggle',
        unlockBondLevel: 1,
        label: {en: 'Honey Giggle'},
        quotes: {
          en: ['Hehe, right behind the ears!', 'Bear hug time!'],
        },
      },
      {
        type: 'blush',
        unlockBondLevel: 2,
        label: {en: 'Sweet Blushing'},
        quotes: {
          en: ['I will share half my favorite honey jar with you!', 'You are sweeter than honey!'],
        },
      },
      {
        type: 'spin',
        unlockBondLevel: 3,
        label: {en: 'Roly-Poly Roll'},
        quotes: {
          en: ['Rolling, rolling... boop, hit a mossy stump!', 'Bear ball mode activated!'],
        },
      },
      {
        type: 'sneeze',
        unlockBondLevel: 4,
        label: {en: 'Honey Bubble Sneeze'},
        quotes: {
          en: ['Achoo! Golden honey bubbles everywhere!', 'Sticky sparkle sneeze!'],
        },
      },
      {
        type: 'superDance',
        unlockBondLevel: 5,
        label: {en: 'Honey Bear Boogie'},
        quotes: {
          en: ['Wiggle left, wiggle right, honey time!', 'Bubu is unstoppable today!'],
        },
      },
    ],
  },
  {
    id: 'kiko',
    name: {en: 'Kiko'},
    title: {en: 'Dewdrop Frog'},
    bio: {
      en: 'A cheerful teal frog wearing a tiny mushroom cap who sings along with every combo cascade.',
    },
    primaryColor: '#3BA99C',
    accentColor: '#E56B6F',
    unlockRequirement: {type: 'level', value: 5},
    skill: {
      id: 'dewSplash',
      chargeGem: 'berry',
      baseChargeNeeded: 10,
      name: {en: 'Dewdrop Splash'},
      description: {
        en: 'Splashes 6–8 water droplets clearing moss tiles and target gems across the board.',
      },
    },
    reactions: [
      {
        type: 'bounce',
        unlockBondLevel: 1,
        label: {en: 'Super Ribbit Leap'},
        quotes: {
          en: ['Ribbit! Almost touched the treetops!', 'Refreshing morning dew!'],
        },
      },
      {
        type: 'giggle',
        unlockBondLevel: 1,
        label: {en: 'Puffy Cheek Ribbit'},
        quotes: {
          en: ['Puffy cheeks... POP! Hehe!', 'Let me sing you a forest chorus!'],
        },
      },
      {
        type: 'blush',
        unlockBondLevel: 2,
        label: {en: 'Mushroom Cap Peek'},
        quotes: {
          en: ['Peeking under my mushroom hat... peekaboo!', 'You really like my singing?'],
        },
      },
      {
        type: 'spin',
        unlockBondLevel: 3,
        label: {en: 'Lilypad Backflip'},
        quotes: {
          en: ['360 lilypad backflip—nailed the landing!', 'Ten out of ten style points!'],
        },
      },
      {
        type: 'sneeze',
        unlockBondLevel: 4,
        label: {en: 'Bubble Pop Sneeze'},
        quotes: {
          en: ['Ribbit... CHOO! Ten bubbles floating up!', 'Oops, splashed the screen!'],
        },
      },
      {
        type: 'superDance',
        unlockBondLevel: 5,
        label: {en: 'Raindrop Concert'},
        quotes: {
          en: ['Ribbit-la-la! Maestro Kiko takes the stage!', 'Combos drumming like summer rain!'],
        },
      },
    ],
  },
  {
    id: 'lumi',
    name: {en: 'Lumi'},
    title: {en: 'Lantern Owl'},
    bio: {
      en: 'A starry-eyed owlet whose feathers glow softly at dusk, spotting hidden match lines with ease.',
    },
    primaryColor: '#7A68A6',
    accentColor: '#F6C95E',
    unlockRequirement: {type: 'stars', value: 16},
    skill: {
      id: 'lanternCross',
      chargeGem: 'blossom',
      baseChargeNeeded: 11,
      name: {en: 'Lantern Crossbeam'},
      description: {
        en: 'Fires twin golden beams clearing an entire row and column in a giant cross.',
      },
    },
    reactions: [
      {
        type: 'bounce',
        unlockBondLevel: 1,
        label: {en: 'Sparkle Flutter'},
        quotes: {
          en: ['Hoo-hoo! Forest lanterns are glowing bright!', 'The stars look magical tonight!'],
        },
      },
      {
        type: 'giggle',
        unlockBondLevel: 1,
        label: {en: 'Curious Head Tilt'},
        quotes: {
          en: ['Hoo? Was that a chin scratch?', 'Puffing up into a round feather ball!'],
        },
      },
      {
        type: 'blush',
        unlockBondLevel: 2,
        label: {en: 'Starry Blink'},
        quotes: {
          en: ['My eyes are sparkling just for you!', 'Thank you for visiting the twilight glade!'],
        },
      },
      {
        type: 'spin',
        unlockBondLevel: 3,
        label: {en: 'Moonlight Loop'},
        quotes: {
          en: ['Swoosh! Looping right past the fireflies!', 'Silent owl aerobatics!'],
        },
      },
      {
        type: 'sneeze',
        unlockBondLevel: 4,
        label: {en: 'Stardust Sneeze'},
        quotes: {
          en: ['Hoo... CHOO! Stardust sparkles everywhere!', 'A firefly tickled my beak!'],
        },
      },
      {
        type: 'superDance',
        unlockBondLevel: 5,
        label: {en: 'Firefly Waltz'},
        quotes: {
          en: ['Every firefly is waltzing with us!', 'Lumi shines brightest by your side!'],
        },
      },
    ],
  },
  {
    id: 'sora',
    name: {en: 'Sora'},
    title: {en: 'Starlight Fawn'},
    bio: {
      en: 'A mythical forest fawn with blossoming antlers who channels the rarest Rainbow Prism magic.',
    },
    primaryColor: '#D8A27A',
    accentColor: '#7BC9E8',
    unlockRequirement: {type: 'stars', value: 24},
    skill: {
      id: 'starPrism',
      chargeGem: 'mushroom',
      baseChargeNeeded: 12,
      name: {en: 'Starlight Prism'},
      description: {
        en: 'Spawns a Rainbow Prism Orb (plus a Sunbeam Striper at Bond Lv.3+).',
      },
    },
    reactions: [
      {
        type: 'bounce',
        unlockBondLevel: 1,
        label: {en: 'Breeze Prance'},
        quotes: {
          en: ['Every step leaves glowing blossoms behind!', 'The grove feels peaceful with you here.'],
        },
      },
      {
        type: 'giggle',
        unlockBondLevel: 1,
        label: {en: 'Playful Ear Flick'},
        quotes: {
          en: ['Hehe, the chimes on my antlers are ringing!', 'Can you hear the woodland bells?'],
        },
      },
      {
        type: 'blush',
        unlockBondLevel: 2,
        label: {en: 'Gentle Nuzzle'},
        quotes: {
          en: ['You are the kindest grove keeper!', 'Starlight will always guide our sanctuary.'],
        },
      },
      {
        type: 'spin',
        unlockBondLevel: 3,
        label: {en: 'Prism Pirouette'},
        quotes: {
          en: ['Seven colors swirling in harmony!', 'Ancient woodland magic awakened!'],
        },
      },
      {
        type: 'sneeze',
        unlockBondLevel: 4,
        label: {en: 'Aurora Sneeze'},
        quotes: {
          en: ['Ah... CHOO! Oops, summoned a mini aurora!', 'Still majestic, right?'],
        },
      },
      {
        type: 'superDance',
        unlockBondLevel: 5,
        label: {en: 'Astral Grove Anthem'},
        quotes: {
          en: ['The entire sanctuary celebrates with you!', 'Starlight bond at full radiance!'],
        },
      },
    ],
  },
  {
    id: 'puff',
    name: {en: 'Puff'},
    title: {en: 'Cloud Bunny'},
    bio: {
      en: 'A fluffy cloud-soft bunny hatched from a magic egg who loves bouncing and conjuring Sunbeam Stripers.',
    },
    primaryColor: '#F5D5E0',
    accentColor: '#93C5FD',
    unlockRequirement: {type: 'egg', value: 1},
    skill: {
      id: 'cloudStripers',
      chargeGem: 'blossom',
      baseChargeNeeded: 9,
      name: {en: 'Cloudbeam Gust'},
      description: {
        en: 'Turns 2–3 gems on the board into Sunbeam Stripers ready to sweep rows & columns!',
      },
    },
    reactions: [
      {
        type: 'bounce',
        unlockBondLevel: 1,
        label: {en: 'Fluffy Cloud Hop'},
        quotes: {
          en: ['Boing boing! Look at my floppy ears fly!', 'Softer than a morning cloud!'],
        },
      },
      {
        type: 'giggle',
        unlockBondLevel: 1,
        label: {en: 'Ear-Wiggle Giggle'},
        quotes: {
          en: ['Hehe, are you tickling my long ears?', 'Cloud bunnies love pats!'],
        },
      },
      {
        type: 'blush',
        unlockBondLevel: 2,
        label: {en: 'Cotton Puff Blush'},
        quotes: {
          en: ['Thank you for hatching me!', 'Being with you is warmer than sunshine!'],
        },
      },
      {
        type: 'spin',
        unlockBondLevel: 3,
        label: {en: 'Cotton Swirl'},
        quotes: {
          en: ['Whoosh! Turning into a spinning cloud puff!', 'Dizzy but super fun!'],
        },
      },
      {
        type: 'sneeze',
        unlockBondLevel: 4,
        label: {en: 'Star-Puff Sneeze'},
        quotes: {
          en: ['Peep... CHOO! Pink stardust everywhere!', 'Fluffy nose tickles!'],
        },
      },
      {
        type: 'superDance',
        unlockBondLevel: 5,
        label: {en: 'Skybeam Bunny Dance'},
        quotes: {
          en: ['Hopping into the rainbow clouds!', 'Maximum fluff power activated!'],
        },
      },
    ],
  },
  {
    id: 'toto',
    name: {en: 'Toto'},
    title: {en: 'Amber Hedgehog'},
    bio: {
      en: 'A cozy amber hedgehog wearing an autumn maple leaf who rolls diagonally across the board clearing gems.',
    },
    primaryColor: '#D48A3B',
    accentColor: '#E05A52',
    unlockRequirement: {type: 'egg', value: 1},
    skill: {
      id: 'amberDiagonal',
      chargeGem: 'amber',
      baseChargeNeeded: 10,
      name: {en: 'Amber Cross Roll'},
      description: {
        en: 'Rolls through both glowing X-diagonals across the center of the board!',
      },
    },
    reactions: [
      {
        type: 'bounce',
        unlockBondLevel: 1,
        label: {en: 'Maple Leaf Hop'},
        quotes: {
          en: ['My quills are super soft, promise!', 'Time for a cozy woodland roll!'],
        },
      },
      {
        type: 'giggle',
        unlockBondLevel: 1,
        label: {en: 'Acorn Snuggle'},
        quotes: {
          en: ['Teehee, booping my nose tickles!', 'Got any crunchy berries for Toto?'],
        },
      },
      {
        type: 'blush',
        unlockBondLevel: 2,
        label: {en: 'Cozy Quill Blush'},
        quotes: {
          en: ['Toto adores hanging out with you!', 'My maple leaf is blushing bright red!'],
        },
      },
      {
        type: 'spin',
        unlockBondLevel: 3,
        label: {en: 'Turbo Hedgehog Roll'},
        quotes: {
          en: ['Zoom zoom! Amber tumble-ball incoming!', 'Faster than the autumn breeze!'],
        },
      },
      {
        type: 'sneeze',
        unlockBondLevel: 4,
        label: {en: 'Autumn Leaf Sneeze'},
        quotes: {
          en: ['Ah... CHOO! Golden maple leaves everywhere!', 'Breezy autumn tickles!'],
        },
      },
      {
        type: 'superDance',
        unlockBondLevel: 5,
        label: {en: 'Golden Harvest Spin'},
        quotes: {
          en: ['Roll left, hop right, combo time!', 'Toto is unstoppable!'],
        },
      },
    ],
  },
];

export function getCritterById(id: string): CritterConfig {
  return CRITTERS.find((c) => c.id === id) ?? CRITTERS[0];
}
