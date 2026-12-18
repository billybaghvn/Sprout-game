export type Language = 'vi' | 'en';

export type BgmTrackId =
  | 'music_box_nap'
  | 'sunbeam_loft'
  | 'rainy_window'
  | 'acorn_waltz'
  | 'starlight_lullaby'
  | 'honey_tea_time'
  | 'firefly_meadow'
  | 'maple_breeze'
  | 'berry_picnic'
  | 'moonlit_pond';

export type BoosterType = 'paw' | 'cross' | 'shuffle';

export type BoosterInventory = Record<BoosterType, number>;

export type GemType = 'leaf' | 'acorn' | 'berry' | 'blossom' | 'mushroom' | 'amber';

export type SpecialType = 'none' | 'row' | 'col' | 'bomb' | 'rainbow';

export type CritterId = 'momo' | 'pip' | 'bubu' | 'lumi' | 'kiko' | 'sora' | 'puff' | 'toto';

export type BackgroundId =
  | 'grove_default'
  | 'twilight_default'
  | 'cherry_blossom'
  | 'autumn_maple'
  | 'starlight_lake';

export type AccessoryId =
  | 'none'
  | 'leaf_beret'
  | 'acorn_crown'
  | 'cozy_scarf'
  | 'star_glasses';

export interface PassiveBuff {
  extraMoves?: number;
  coinBonusPct?: number;
  skillChargeBoostPct?: number;
}

export type EggId = 'moss_egg' | 'honey_egg' | 'starlight_egg';

export type DecorZone = 'wall' | 'floor';

export type DecorItemId =
  | 'fox_portrait'
  | 'wood_clock'
  | 'bunting_flags'
  | 'wall_shelf'
  | 'fairy_lights'
  | 'round_rug'
  | 'cozy_cushion'
  | 'sprout_plant'
  | 'acorn_bowl'
  | 'mini_table'
  | 'cardboard_box'
  | 'floor_lamp';

export interface DecorItemDef {
  id: DecorItemId;
  zone: DecorZone;
  name: Record<Language, string>;
  cozyPoints: number;
  price: number;
  widthPx: number;
  heightPx: number;
  defaultX: number; // percentage 0..100
  defaultY: number; // percentage 0..100
  isFlatFloor?: boolean; // rugs/flat mats stay beneath walking pets
  isPetFavorite?: boolean; // pets wander near rugs/cushions
}

export interface PlacedDecorItem {
  id: DecorItemId;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
}

export type AchievementId =
  | 'first_100_matches'
  | 'all_critters'
  | 'streak_10_days'
  | 'tutorial_graduate'
  | 'special_master'
  | 'bond_lv5'
  | 'egg_hatcher'
  | 'style_collector';

export type ReactionType =
  | 'idle'
  | 'bounce'
  | 'giggle'
  | 'spin'
  | 'blush'
  | 'sneeze'
  | 'eat'
  | 'superDance'
  | 'cheer'
  | 'curious'
  | 'focused'
  | 'shocked'
  | 'smug'
  | 'happy';

export type GameScreen = 'home' | 'levels' | 'playing' | 'sanctuary';

export type PlayMode = 'campaign' | 'endless';

export type ThemeMode = 'light' | 'dark';

export type TutorialKind =
  | 'match3'
  | 'specials'
  | 'sunbeam'
  | 'bomb'
  | 'moss'
  | 'rainbow'
  | 'special_combo'
  | 'booster_hint';

export interface BoardCell {
  id: string;
  row: number;
  col: number;
  gem: GemType;
  special: SpecialType;
  moss: boolean;
  isMatched?: boolean;
  isNew?: boolean;
}

export interface CritterSkillConfig {
  id:
    | 'acornBombs'
    | 'sproutConvert'
    | 'honeySmash'
    | 'lanternCross'
    | 'dewSplash'
    | 'starPrism'
    | 'cloudStripers'
    | 'amberDiagonal';
  chargeGem: GemType;
  baseChargeNeeded: number;
  name: Record<Language, string>;
  description: Record<Language, string>;
}

export interface CritterReactionDef {
  type: ReactionType;
  unlockBondLevel: number;
  label: Record<Language, string>;
  quotes: Record<Language, string[]>;
}

export interface CritterConfig {
  id: CritterId;
  name: Record<Language, string>;
  title: Record<Language, string>;
  bio: Record<Language, string>;
  primaryColor: string;
  accentColor: string;
  unlockRequirement: {
    type: 'starter' | 'level' | 'stars' | 'egg';
    value: number;
  };
  skill: CritterSkillConfig;
  reactions: CritterReactionDef[];
}

export interface CritterProgress {
  id: CritterId;
  unlocked: boolean;
  bondXp: number;
  bondLevel: number; // 1 to 5
  mood: number; // 0 to 100
  petCount: number;
  feedCount: number;
  lastInteractedAt: number;
}

export interface LevelObjective {
  type: 'score' | 'collect' | 'moss' | 'specials';
  gem?: GemType;
  target: number;
}

export interface LevelConfig {
  id: number;
  isTutorial?: boolean;
  tutorialKind?: TutorialKind;
  title: Record<Language, string>;
  subtitle: Record<Language, string>;
  moves: number;
  gemTypes: GemType[];
  objectives: LevelObjective[];
  starThresholds: [number, number, number];
  rewardTreats: number;
  rewardCoins: number;
  mossPositions?: [number, number][];
}

export interface LevelProgress {
  completed: boolean;
  stars: number;
  bestScore: number;
}

export interface DailyQuest {
  id: string;
  type: 'matchGems' | 'triggerSpecials' | 'careCritter' | 'winLevels';
  gem?: GemType;
  target: number;
  progress: number;
  rewardTreats: number;
  rewardCoins: number;
  claimed: boolean;
}

export interface BackgroundItem {
  id: BackgroundId;
  name: Record<Language, string>;
  description: Record<Language, string>;
  themeVariant: BackgroundId;
  accentColor: string;
  price: number;
  particleColor: string;
  buff?: PassiveBuff;
  buffLabel?: Record<Language, string>;
}

export interface AccessoryItem {
  id: AccessoryId;
  name: Record<Language, string>;
  description: Record<Language, string>;
  price: number;
  exclusive?: boolean;
  buff: PassiveBuff;
  buffLabel: Record<Language, string>;
}

export interface EggItem {
  id: EggId;
  name: Record<Language, string>;
  description: Record<Language, string>;
  price: number;
  shellColor: string;
  spotColor: string;
  glowColor: string;
  pool: CritterId[];
  guaranteedNew?: boolean;
}

export interface AchievementDef {
  id: AchievementId;
  title: Record<Language, string>;
  description: Record<Language, string>;
  target: number;
  rewardCoins: number;
  rewardTreats: number;
  getProgress: (save: PlayerSaveData) => number;
}

export interface PlayerSaveData {
  version: number;
  playerName: string;
  createdAt: string;
  lastSavedAt: string;
  lastExportedAt: string | null;
  hasSeenTutorialBackupWarning: boolean;
  language: Language;
  theme?: ThemeMode;
  hasCompletedOnboarding?: boolean;
  winStreak?: number;
  soundEnabled: boolean;
  musicEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
  bgmTrack: BgmTrackId;
  autoNextBgm: boolean;
  bgmShuffle: boolean;
  bgmRepeatOne: boolean;
  hapticsEnabled: boolean;
  highGraphics: boolean;
  treats: number;
  dewCoins: number;
  boosters: BoosterInventory;
  endlessBestScore: number;
  activeCompanionId: CritterId;
  lobbyCritterIds?: CritterId[];
  levels: Record<number, LevelProgress>;
  critters: Record<CritterId, CritterProgress>;
  dailyQuestDate: string;
  dailyQuests: DailyQuest[];
  totalMatches: number;
  totalSpecialsTriggered: number;
  loginStreak: number;
  lastLoginDate: string;
  ownedBackgrounds: BackgroundId[];
  homeBackgroundId: BackgroundId;
  boardBackgroundId: BackgroundId;
  ownedAccessories: AccessoryId[];
  equippedAccessoryId: AccessoryId;
  winsSinceLastChest: number;
  chestsReady: number;
  loginRewardClaimedDay: number;
  loginRewardLastClaimDate: string | null;
  backgroundDim: number;
  showAmbientParticles: boolean;
  eggsHatched: number;
  claimedAchievements: AchievementId[];
  ownedDecor: DecorItemId[];
  placedDecor: PlacedDecorItem[];
  claimedCozyMilestones: number[];
  completedWishIds?: string[];
  seenFeatureTours?: string[];
  triedCritterSkills?: CritterId[];
}

export interface SignedSaveEnvelope {
  app: 'LumiGrove' | 'SproutMatch';
  schemaVersion: number;
  exportedAt: string;
  checksum: string;
  data: PlayerSaveData;
}
