import {CRITTERS, getBondLevelFromXp} from '../data/creatures';
import type {TranslationKey} from '../data/i18n';
import {
  clampDecorCoords,
  DECOR_ITEMS,
  STARTER_OWNED_DECOR,
  STARTER_PLACED_DECOR,
} from '../data/decorItems';
import {
  AccessoryId,
  AchievementId,
  BackgroundId,
  BgmTrackId,
  BoosterInventory,
  CritterId,
  CritterProgress,
  DailyQuest,
  DecorItemId,
  PlacedDecorItem,
  PlayerSaveData,
  SignedSaveEnvelope,
} from '../types/game';

const STORAGE_KEY = 'lumigrove_player_save_v1';
const SAVE_VERSION = 2;

// Pre-level boosters (picked in PreLevelModal, consumed on first valid swap).
// Kept here (outside types/game.ts) and merged into PlayerSaveData below.
export type PreLevelBoosterKind = 'sunbeam' | 'bomb' | 'extraMoves';

export interface PreLevelBoosterInventory {
  sunbeam: number;
  bomb: number;
  extraMoves: number;
}

export interface SelectedPreBoosters {
  sunbeam: boolean;
  bomb: boolean;
  extraMoves: boolean;
}

export const DEFAULT_PRE_LEVEL_BOOSTERS: Readonly<PreLevelBoosterInventory> = {
  sunbeam: 1,
  bomb: 1,
  extraMoves: 1,
};

export const EMPTY_SELECTED_PRE_BOOSTERS: Readonly<SelectedPreBoosters> = {
  sunbeam: false,
  bomb: false,
  extraMoves: false,
};

export const PRE_LEVEL_BOOSTER_KINDS: PreLevelBoosterKind[] = ['sunbeam', 'bomb', 'extraMoves'];

export const PRE_LEVEL_BOOSTER_COSTS: Record<PreLevelBoosterKind, number> = {
  sunbeam: 40,
  bomb: 50,
  extraMoves: 30,
};

export function normalizePreLevelBoosters(
  raw: Partial<PreLevelBoosterInventory> | null | undefined
): PreLevelBoosterInventory {
  const readCount = (value: unknown, fallback: number): number => {
    if (value === undefined || value === null) return fallback;
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : fallback;
  };
  return {
    sunbeam: readCount(raw?.sunbeam, DEFAULT_PRE_LEVEL_BOOSTERS.sunbeam),
    bomb: readCount(raw?.bomb, DEFAULT_PRE_LEVEL_BOOSTERS.bomb),
    extraMoves: readCount(raw?.extraMoves, DEFAULT_PRE_LEVEL_BOOSTERS.extraMoves),
  };
}

declare module '../types/game' {
  interface PlayerSaveData {
    preLevelBoosters?: PreLevelBoosterInventory;
    unlockedOutfits?: string[];
    equippedOutfits?: Record<string, string>;
  }
}

export type OutfitVisualStyle =
  | 'default'
  | 'sprout_crown'
  | 'leaf_cape'
  | 'cozy_scarf'
  | 'flower_halo'
  | 'starry_nightcap'
  | 'honey_apron';

export interface CritterOutfitDef {
  id: string;
  critterId: CritterId;
  style: OutfitVisualStyle;
  nameKey: TranslationKey;
  unlockType: 'free' | 'coins' | 'stars';
  cost: number;
  accentColor: string;
}

const STYLE_ACCENTS: Record<OutfitVisualStyle, string> = {
  default: '#E8C59E',
  sprout_crown: '#FDE047',
  leaf_cape: '#4CAF50',
  cozy_scarf: '#E87A3E',
  flower_halo: '#F472B6',
  starry_nightcap: '#8B5CF6',
  honey_apron: '#F59E0B',
};

const STYLE_NAME_KEYS: Record<OutfitVisualStyle, TranslationKey> = {
  default: 'wardrobeDefaultLabel',
  sprout_crown: 'outfitSproutCrown',
  leaf_cape: 'outfitLeafCape',
  cozy_scarf: 'outfitCozyScarf',
  flower_halo: 'outfitFlowerHalo',
  starry_nightcap: 'outfitStarryNightcap',
  honey_apron: 'outfitHoneyApron',
};

const CRITTER_OUTFIT_PLAN: Record<
  CritterId,
  Array<{style: OutfitVisualStyle; unlockType: 'coins' | 'stars'; cost: number}>
> = {
  momo: [
    {style: 'sprout_crown', unlockType: 'coins', cost: 60},
    {style: 'leaf_cape', unlockType: 'coins', cost: 110},
    {style: 'cozy_scarf', unlockType: 'stars', cost: 6},
  ],
  pip: [
    {style: 'flower_halo', unlockType: 'coins', cost: 60},
    {style: 'leaf_cape', unlockType: 'coins', cost: 110},
    {style: 'sprout_crown', unlockType: 'stars', cost: 6},
  ],
  bubu: [
    {style: 'honey_apron', unlockType: 'coins', cost: 60},
    {style: 'cozy_scarf', unlockType: 'coins', cost: 110},
    {style: 'starry_nightcap', unlockType: 'stars', cost: 8},
  ],
  kiko: [
    {style: 'flower_halo', unlockType: 'coins', cost: 60},
    {style: 'leaf_cape', unlockType: 'coins', cost: 110},
    {style: 'sprout_crown', unlockType: 'stars', cost: 8},
  ],
  lumi: [
    {style: 'starry_nightcap', unlockType: 'coins', cost: 60},
    {style: 'cozy_scarf', unlockType: 'coins', cost: 110},
    {style: 'sprout_crown', unlockType: 'stars', cost: 9},
  ],
  sora: [
    {style: 'cozy_scarf', unlockType: 'coins', cost: 60},
    {style: 'starry_nightcap', unlockType: 'coins', cost: 110},
    {style: 'flower_halo', unlockType: 'stars', cost: 10},
  ],
  puff: [
    {style: 'flower_halo', unlockType: 'coins', cost: 60},
    {style: 'honey_apron', unlockType: 'coins', cost: 110},
    {style: 'starry_nightcap', unlockType: 'stars', cost: 10},
  ],
  toto: [
    {style: 'leaf_cape', unlockType: 'coins', cost: 60},
    {style: 'honey_apron', unlockType: 'coins', cost: 110},
    {style: 'sprout_crown', unlockType: 'stars', cost: 12},
  ],
};

export const CRITTER_OUTFITS: CritterOutfitDef[] = CRITTERS.flatMap((critter) => {
  const defaultEntry: CritterOutfitDef = {
    id: 'default',
    critterId: critter.id,
    style: 'default',
    nameKey: STYLE_NAME_KEYS.default,
    unlockType: 'free',
    cost: 0,
    accentColor: STYLE_ACCENTS.default,
  };
  const extras: CritterOutfitDef[] = CRITTER_OUTFIT_PLAN[critter.id].map((spec) => ({
    id: `${critter.id}_${spec.style}`,
    critterId: critter.id,
    style: spec.style,
    nameKey: STYLE_NAME_KEYS[spec.style],
    unlockType: spec.unlockType,
    cost: spec.cost,
    accentColor: STYLE_ACCENTS[spec.style],
  }));
  return [defaultEntry, ...extras];
});

const OUTFIT_BY_ID = new Map<string, CritterOutfitDef>(
  CRITTER_OUTFITS.filter((o) => o.id !== 'default').map((o) => [o.id, o])
);

export function getOutfitsForCritter(critterId: CritterId): CritterOutfitDef[] {
  return CRITTER_OUTFITS.filter((o) => o.critterId === critterId);
}

export function getOutfitById(outfitId: string | undefined): CritterOutfitDef | null {
  if (!outfitId || outfitId === 'default') return null;
  return OUTFIT_BY_ID.get(outfitId) ?? null;
}

export function isOutfitUnlocked(save: PlayerSaveData, outfitId: string): boolean {
  if (outfitId === 'default') return true;
  return Array.isArray(save.unlockedOutfits) && save.unlockedOutfits.includes(outfitId);
}

export function getEquippedOutfitId(save: PlayerSaveData, critterId: CritterId): string {
  const id = save.equippedOutfits?.[critterId];
  if (!id || id === 'default') return 'default';
  const def = OUTFIT_BY_ID.get(id);
  if (!def || def.critterId !== critterId) return 'default';
  return isOutfitUnlocked(save, id) ? id : 'default';
}

let equippedOutfitsCache: Record<string, string> = {};
const outfitCacheListeners = new Set<() => void>();

export function syncEquippedOutfitsCache(equipped: Record<string, string> | undefined): void {
  const next: Record<string, string> = {};
  if (equipped && typeof equipped === 'object') {
    for (const [k, v] of Object.entries(equipped)) {
      if (typeof v === 'string' && v !== 'default') {
        next[k] = v;
      }
    }
  }
  const prevKeys = Object.keys(equippedOutfitsCache);
  const nextKeys = Object.keys(next);
  if (
    prevKeys.length === nextKeys.length &&
    nextKeys.every((k) => equippedOutfitsCache[k] === next[k])
  ) {
    return;
  }
  equippedOutfitsCache = next;
  outfitCacheListeners.forEach((fn) => fn());
}

export function getEquippedOutfitsSnapshot(): Record<string, string> {
  return equippedOutfitsCache;
}

export function subscribeEquippedOutfits(listener: () => void): () => void {
  outfitCacheListeners.add(listener);
  return () => {
    outfitCacheListeners.delete(listener);
  };
}

export const MAX_LOBBY_CRITTERS = 5;

export function getEffectiveLobbyCritters(save: PlayerSaveData): CritterId[] {
  const mainId: CritterId = save.critters[save.activeCompanionId]?.unlocked
    ? save.activeCompanionId
    : 'momo';

  if (Array.isArray(save.lobbyCritterIds)) {
    const result: CritterId[] = [mainId];
    for (const id of save.lobbyCritterIds) {
      if (id !== mainId && save.critters[id]?.unlocked && !result.includes(id)) {
        result.push(id);
        if (result.length >= MAX_LOBBY_CRITTERS) break;
      }
    }
    return result;
  }

  const unlockedOthers = CRITTERS.filter(
    (c) => c.id !== mainId && save.critters[c.id]?.unlocked
  ).map((c) => c.id);
  return [mainId, ...unlockedOthers.slice(0, 3)];
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDaysBetween(prevDateKey: string, nextDateKey: string): number {
  const [py, pm, pd] = prevDateKey.split('-').map(Number);
  const [ny, nm, nd] = nextDateKey.split('-').map(Number);
  if (!py || !pm || !pd || !ny || !nm || !nd) return 0;
  const prevMs = Date.UTC(py, pm - 1, pd);
  const nextMs = Date.UTC(ny, nm - 1, nd);
  return Math.round((nextMs - prevMs) / (1000 * 60 * 60 * 24));
}

export function createDailyQuestsForDate(dateKey: string): DailyQuest[] {
  const seed = dateKey.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const gemPool = ['acorn', 'leaf', 'berry', 'blossom', 'amber'] as const;
  const gemOfDay = gemPool[seed % gemPool.length];
  return [
    {
      id: `q-match-${dateKey}`,
      type: 'matchGems',
      gem: gemOfDay,
      target: 24,
      progress: 0,
      rewardTreats: 3,
      rewardCoins: 45,
      claimed: false,
    },
    {
      id: `q-special-${dateKey}`,
      type: 'triggerSpecials',
      target: 3,
      progress: 0,
      rewardTreats: 4,
      rewardCoins: 60,
      claimed: false,
    },
    {
      id: `q-care-${dateKey}`,
      type: 'careCritter',
      target: 3,
      progress: 0,
      rewardTreats: 3,
      rewardCoins: 40,
      claimed: false,
    },
    {
      id: `q-win-${dateKey}`,
      type: 'winLevels',
      target: 2,
      progress: 0,
      rewardTreats: 5,
      rewardCoins: 75,
      claimed: false,
    },
  ];
}

export function createInitialSaveData(): PlayerSaveData {
  const nowIso = new Date().toISOString();
  const today = getTodayKey();
  const critters = {} as Record<CritterId, CritterProgress>;

  for (const c of CRITTERS) {
    critters[c.id] = {
      id: c.id,
      unlocked: c.unlockRequirement.type === 'starter',
      bondXp: 0,
      bondLevel: 1,
      mood: 85,
      petCount: 0,
      feedCount: 0,
      lastInteractedAt: Date.now(),
    };
  }

  return {
    version: SAVE_VERSION,
    playerName: 'Grove Keeper',
    createdAt: nowIso,
    lastSavedAt: nowIso,
    lastExportedAt: null,
    hasSeenTutorialBackupWarning: false,
    language: 'en',
    theme: 'light',
    hasCompletedOnboarding: false,
    winStreak: 0,
    soundEnabled: true,
    musicEnabled: true,
    musicVolume: 0.55,
    sfxVolume: 0.8,
    bgmTrack: 'sunbeam_loft',
    autoNextBgm: true,
    bgmShuffle: false,
    bgmRepeatOne: false,
    hapticsEnabled: true,
    highGraphics: true,
    treats: 5,
    dewCoins: 160,
    boosters: {paw: 1, cross: 1, shuffle: 1},
    preLevelBoosters: {...DEFAULT_PRE_LEVEL_BOOSTERS},
    endlessBestScore: 0,
    activeCompanionId: 'momo',
    levels: {},
    critters,
    dailyQuestDate: today,
    dailyQuests: createDailyQuestsForDate(today),
    totalMatches: 0,
    totalSpecialsTriggered: 0,
    loginStreak: 1,
    lastLoginDate: today,
    ownedBackgrounds: ['grove_default', 'twilight_default'],
    homeBackgroundId: 'grove_default',
    boardBackgroundId: 'twilight_default',
    ownedAccessories: ['none'],
    equippedAccessoryId: 'none',
    winsSinceLastChest: 0,
    chestsReady: 1,
    loginRewardClaimedDay: 0,
    loginRewardLastClaimDate: null,
    backgroundDim: 0.52,
    showAmbientParticles: true,
    eggsHatched: 0,
    claimedAchievements: [],
    ownedDecor: [...STARTER_OWNED_DECOR],
    placedDecor: STARTER_PLACED_DECOR.map((item) => ({...item})),
    claimedCozyMilestones: [],
    completedWishIds: [],
    unlockedOutfits: [],
    equippedOutfits: {},
    seenFeatureTours: [],
    triedCritterSkills: [],
  };
}

export function getTotalStars(save: PlayerSaveData): number {
  return Object.values(save.levels).reduce((sum, lvl) => sum + (lvl.stars || 0), 0);
}

export function getHighestCompletedLevel(save: PlayerSaveData): number {
  let max = 0;
  for (const [idStr, prog] of Object.entries(save.levels)) {
    const id = Number(idStr);
    if (prog.completed && id > max) max = id;
  }
  return max;
}

export function evaluateCritterUnlocks(save: PlayerSaveData): {
  nextSave: PlayerSaveData;
  newlyUnlocked: CritterId[];
} {
  const totalStars = getTotalStars(save);
  const maxCleared = getHighestCompletedLevel(save);
  const newlyUnlocked: CritterId[] = [];
  const nextCritters = {...save.critters};

  for (const c of CRITTERS) {
    const current = nextCritters[c.id];
    if (!current || current.unlocked) continue;
    let shouldUnlock = false;
    if (c.unlockRequirement.type === 'starter') shouldUnlock = true;
    if (c.unlockRequirement.type === 'level' && maxCleared >= c.unlockRequirement.value) {
      shouldUnlock = true;
    }
    if (c.unlockRequirement.type === 'stars' && totalStars >= c.unlockRequirement.value) {
      shouldUnlock = true;
    }
    if (shouldUnlock) {
      nextCritters[c.id] = {...current, unlocked: true, mood: 95};
      newlyUnlocked.push(c.id);
    }
  }

  if (newlyUnlocked.length === 0) {
    return {nextSave: save, newlyUnlocked};
  }

  let nextLobbyCritterIds = save.lobbyCritterIds;
  if (Array.isArray(save.lobbyCritterIds)) {
    const nextList = [...save.lobbyCritterIds];
    for (const newId of newlyUnlocked) {
      if (nextList.length >= MAX_LOBBY_CRITTERS) break;
      if (!nextList.includes(newId)) {
        nextList.push(newId);
      }
    }
    nextLobbyCritterIds = nextList;
  }

  return {
    nextSave: {...save, critters: nextCritters, lobbyCritterIds: nextLobbyCritterIds},
    newlyUnlocked,
  };
}

export function normalizeSaveData(raw: Partial<PlayerSaveData>): PlayerSaveData {
  const base = createInitialSaveData();
  const today = getTodayKey();

  const mergedCritters = {...base.critters};
  if (raw.critters) {
    for (const c of CRITTERS) {
      const inc = raw.critters[c.id];
      if (inc) {
        const xp = Math.max(0, Number(inc.bondXp) || 0);
        mergedCritters[c.id] = {
          id: c.id,
          unlocked: Boolean(inc.unlocked) || c.unlockRequirement.type === 'starter',
          bondXp: xp,
          bondLevel: getBondLevelFromXp(xp),
          mood: Math.min(100, Math.max(20, Number(inc.mood) || 80)),
          petCount: Math.max(0, Number(inc.petCount) || 0),
          feedCount: Math.max(0, Number(inc.feedCount) || 0),
          lastInteractedAt: Number(inc.lastInteractedAt) || Date.now(),
        };
      }
    }
  }

  const sameDay =
    raw.dailyQuestDate === today &&
    Array.isArray(raw.dailyQuests) &&
    raw.dailyQuests.length > 0;

  const dailyQuests: DailyQuest[] = sameDay
    ? raw.dailyQuests!.map((q) => ({
        ...q,
        rewardCoins: typeof q.rewardCoins === 'number' ? q.rewardCoins : 50,
      }))
    : createDailyQuestsForDate(today);

  // Update consecutive login streak safely
  let loginStreak = Math.max(1, Number(raw.loginStreak) || 1);
  const prevLoginDate = typeof raw.lastLoginDate === 'string' ? raw.lastLoginDate : today;
  const dayDiff = getDaysBetween(prevLoginDate, today);
  if (dayDiff === 1) {
    loginStreak += 1;
  } else if (dayDiff > 1) {
    loginStreak = 1;
  }

  const validBgs: BackgroundId[] = [
    'grove_default',
    'twilight_default',
    'cherry_blossom',
    'autumn_maple',
    'starlight_lake',
  ];
  const rawOwned = Array.isArray(raw.ownedBackgrounds) ? raw.ownedBackgrounds : [];
  const ownedSet = new Set<BackgroundId>(['grove_default', 'twilight_default']);
  rawOwned.forEach((bg) => {
    if (validBgs.includes(bg)) ownedSet.add(bg);
  });
  const ownedBackgrounds = Array.from(ownedSet);

  const homeBackgroundId: BackgroundId =
    raw.homeBackgroundId && ownedSet.has(raw.homeBackgroundId)
      ? raw.homeBackgroundId
      : 'grove_default';

  const boardBackgroundId: BackgroundId =
    raw.boardBackgroundId && ownedSet.has(raw.boardBackgroundId)
      ? raw.boardBackgroundId
      : 'twilight_default';

  const validTracks: BgmTrackId[] = [
    'music_box_nap',
    'sunbeam_loft',
    'rainy_window',
    'acorn_waltz',
    'starlight_lullaby',
    'honey_tea_time',
    'firefly_meadow',
    'maple_breeze',
    'berry_picnic',
    'moonlit_pond',
  ];
  const legacyTrackMap: Record<string, BgmTrackId> = {
    morning_acorn: 'sunbeam_loft',
    cozy_desk: 'starlight_lullaby',
    starlight_tea: 'starlight_lullaby',
    rainy_grove: 'rainy_window',
  };
  const rawTrackStr = typeof raw.bgmTrack === 'string' ? raw.bgmTrack : '';
  const mappedTrack = legacyTrackMap[rawTrackStr] ?? (rawTrackStr as BgmTrackId);
  const bgmTrack: BgmTrackId = validTracks.includes(mappedTrack) ? mappedTrack : 'sunbeam_loft';

  const rawBoosters = raw.boosters as Partial<BoosterInventory> | undefined;
  const boosters: BoosterInventory = {
    paw: Math.max(0, Number(rawBoosters?.paw ?? base.boosters.paw)),
    cross: Math.max(0, Number(rawBoosters?.cross ?? base.boosters.cross)),
    shuffle: Math.max(0, Number(rawBoosters?.shuffle ?? base.boosters.shuffle)),
  };

  const preLevelBoosters = normalizePreLevelBoosters(raw.preLevelBoosters);

  const validAccessories: AccessoryId[] = [
    'none',
    'leaf_beret',
    'acorn_crown',
    'cozy_scarf',
    'star_glasses',
  ];
  const rawAcc = Array.isArray(raw.ownedAccessories) ? raw.ownedAccessories : [];
  const accSet = new Set<AccessoryId>(['none']);
  rawAcc.forEach((a) => {
    if (validAccessories.includes(a)) accSet.add(a);
  });
  const ownedAccessories = Array.from(accSet);
  const equippedAccessoryId: AccessoryId =
    raw.equippedAccessoryId && accSet.has(raw.equippedAccessoryId)
      ? raw.equippedAccessoryId
      : 'none';

  const validDecorIds = new Set<DecorItemId>(DECOR_ITEMS.map((d) => d.id));
  const rawOwnedDecor = Array.isArray(raw.ownedDecor) ? raw.ownedDecor : [];
  const ownedDecorSet = new Set<DecorItemId>(STARTER_OWNED_DECOR);
  rawOwnedDecor.forEach((id) => {
    if (validDecorIds.has(id)) ownedDecorSet.add(id);
  });
  const ownedDecor = Array.from(ownedDecorSet);

  let placedDecor: PlacedDecorItem[];
  if (Array.isArray(raw.placedDecor)) {
    const seen = new Set<DecorItemId>();
    placedDecor = [];
    for (const p of raw.placedDecor) {
      if (!p || !validDecorIds.has(p.id) || !ownedDecorSet.has(p.id) || seen.has(p.id)) continue;
      seen.add(p.id);
      const clamped = clampDecorCoords(p.id, Number(p.x) || 50, Number(p.y) || 60);
      placedDecor.push({id: p.id, x: clamped.x, y: clamped.y});
    }
  } else {
    placedDecor = STARTER_PLACED_DECOR.map((item) => ({...item}));
  }

  const hasExistingProgress =
    typeof raw.lastSavedAt === 'string' ||
    Number(raw.totalMatches ?? 0) > 0 ||
    Object.values(raw.levels ?? {}).some((lvl) => Boolean(lvl?.completed));

  const hasCompletedOnboarding =
    typeof raw.hasCompletedOnboarding === 'boolean'
      ? raw.hasCompletedOnboarding
      : hasExistingProgress;

  const winStreak = Math.max(0, Math.floor(Number(raw.winStreak ?? 0)) || 0);

  const unlockedOutfitSet = new Set<string>();
  if (Array.isArray(raw.unlockedOutfits)) {
    for (const id of raw.unlockedOutfits) {
      if (typeof id === 'string' && OUTFIT_BY_ID.has(id)) {
        unlockedOutfitSet.add(id);
      }
    }
  }
  const unlockedOutfits = Array.from(unlockedOutfitSet);

  const equippedOutfits: Record<string, string> = {};
  if (raw.equippedOutfits && typeof raw.equippedOutfits === 'object') {
    for (const c of CRITTERS) {
      const candidate = raw.equippedOutfits[c.id];
      if (typeof candidate === 'string' && candidate !== 'default') {
        const def = OUTFIT_BY_ID.get(candidate);
        if (def && def.critterId === c.id && unlockedOutfitSet.has(candidate)) {
          equippedOutfits[c.id] = candidate;
        }
      }
    }
  }

  const activeCompanionId: CritterId =
    raw.activeCompanionId && mergedCritters[raw.activeCompanionId]?.unlocked
      ? raw.activeCompanionId
      : 'momo';

  let lobbyCritterIds: CritterId[] | undefined;
  if (Array.isArray(raw.lobbyCritterIds)) {
    const sanitized: CritterId[] = [activeCompanionId];
    for (const cid of raw.lobbyCritterIds) {
      if (
        typeof cid === 'string' &&
        cid !== activeCompanionId &&
        mergedCritters[cid as CritterId]?.unlocked &&
        !sanitized.includes(cid as CritterId)
      ) {
        sanitized.push(cid as CritterId);
        if (sanitized.length >= MAX_LOBBY_CRITTERS) break;
      }
    }
    lobbyCritterIds = sanitized;
  }

  const normalized: PlayerSaveData = {
    ...base,
    ...raw,
    version: SAVE_VERSION,
    language: 'en',
    theme: raw.theme === 'dark' ? 'dark' : 'light',
    hasCompletedOnboarding,
    winStreak,
    soundEnabled: raw.soundEnabled !== false,
    musicEnabled: raw.musicEnabled !== false,
    musicVolume:
      typeof raw.musicVolume === 'number'
        ? Math.min(1, Math.max(0, raw.musicVolume))
        : base.musicVolume,
    sfxVolume:
      typeof raw.sfxVolume === 'number'
        ? Math.min(1, Math.max(0, raw.sfxVolume))
        : base.sfxVolume,
    bgmTrack,
    autoNextBgm: raw.autoNextBgm !== false,
    bgmShuffle: Boolean(raw.bgmShuffle),
    bgmRepeatOne: Boolean(raw.bgmRepeatOne),
    hapticsEnabled: raw.hapticsEnabled !== false,
    highGraphics: raw.highGraphics !== false,
    treats: Math.max(0, Number(raw.treats ?? base.treats)),
    dewCoins: Math.max(0, Number(raw.dewCoins ?? base.dewCoins)),
    boosters,
    preLevelBoosters,
    endlessBestScore: Math.max(0, Number(raw.endlessBestScore ?? 0)),
    activeCompanionId,
    lobbyCritterIds,
    levels: raw.levels && typeof raw.levels === 'object' ? raw.levels : {},
    critters: mergedCritters,
    dailyQuestDate: today,
    dailyQuests,
    loginStreak,
    lastLoginDate: today,
    ownedBackgrounds,
    homeBackgroundId,
    boardBackgroundId,
    ownedAccessories,
    equippedAccessoryId,
    winsSinceLastChest: Math.max(0, Number(raw.winsSinceLastChest ?? 0)),
    chestsReady: Math.max(0, Number(raw.chestsReady ?? base.chestsReady)),
    loginRewardClaimedDay: Math.min(7, Math.max(0, Number(raw.loginRewardClaimedDay ?? 0))),
    loginRewardLastClaimDate:
      typeof raw.loginRewardLastClaimDate === 'string' ? raw.loginRewardLastClaimDate : null,
    backgroundDim:
      typeof raw.backgroundDim === 'number'
        ? Math.min(0.85, Math.max(0.25, raw.backgroundDim))
        : 0.52,
    showAmbientParticles: raw.showAmbientParticles !== false,
    eggsHatched: Math.max(0, Number(raw.eggsHatched) || 0),
    claimedAchievements: Array.isArray(raw.claimedAchievements)
      ? (raw.claimedAchievements as AchievementId[])
      : [],
    ownedDecor,
    placedDecor,
    claimedCozyMilestones: Array.isArray(raw.claimedCozyMilestones)
      ? raw.claimedCozyMilestones.filter((n): n is number => typeof n === 'number')
      : [],
    completedWishIds: Array.isArray(raw.completedWishIds)
      ? raw.completedWishIds.filter((id): id is string => typeof id === 'string')
      : [],
    unlockedOutfits,
    equippedOutfits,
    seenFeatureTours: Array.isArray(raw.seenFeatureTours)
      ? raw.seenFeatureTours.filter((id): id is string => typeof id === 'string')
      : [],
    triedCritterSkills: Array.isArray(raw.triedCritterSkills)
      ? (raw.triedCritterSkills.filter((id): id is CritterId =>
          CRITTERS.some((c) => c.id === id)
        ) as CritterId[])
      : [],
  };

  return evaluateCritterUnlocks(normalized).nextSave;
}

export function loadSaveFromLocalStorage(): PlayerSaveData {
  try {
    const rawStr = localStorage.getItem(STORAGE_KEY);
    if (!rawStr) {
      const init = createInitialSaveData();
      syncEquippedOutfitsCache(init.equippedOutfits);
      return init;
    }
    const parsed = JSON.parse(rawStr) as Partial<PlayerSaveData>;
    const normalized = normalizeSaveData(parsed);
    syncEquippedOutfitsCache(normalized.equippedOutfits);
    return normalized;
  } catch {
    const init = createInitialSaveData();
    syncEquippedOutfitsCache(init.equippedOutfits);
    return init;
  }
}

export function persistSaveToLocalStorage(save: PlayerSaveData): void {
  syncEquippedOutfitsCache(save.equippedOutfits);
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...save,
        lastSavedAt: new Date().toISOString(),
      })
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function computeChecksum(payload: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function exportAccountBackupFile(save: PlayerSaveData): PlayerSaveData {
  const exportedAt = new Date().toISOString();
  const updatedSave: PlayerSaveData = {
    ...save,
    lastExportedAt: exportedAt,
    lastSavedAt: exportedAt,
  };
  const serializedData = JSON.stringify(updatedSave);
  const envelope: SignedSaveEnvelope = {
    app: 'SproutMatch',
    schemaVersion: SAVE_VERSION,
    exportedAt,
    checksum: computeChecksum(serializedData),
    data: updatedSave,
  };

  const blob = new Blob([JSON.stringify(envelope, null, 2)], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const dateTag = getTodayKey().replace(/-/g, '');
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `sproutmatch-account-${dateTag}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  persistSaveToLocalStorage(updatedSave);
  return updatedSave;
}

export function parseAndValidateBackupFile(content: string): {
  valid: boolean;
  data?: PlayerSaveData;
} {
  try {
    const parsed = JSON.parse(content) as Partial<SignedSaveEnvelope>;
    if (
      (parsed.app !== 'LumiGrove' && parsed.app !== 'SproutMatch') ||
      !parsed.data ||
      typeof parsed.checksum !== 'string'
    ) {
      return {valid: false};
    }
    const expected = computeChecksum(JSON.stringify(parsed.data));
    if (expected !== parsed.checksum) {
      return {valid: false};
    }
    return {
      valid: true,
      data: normalizeSaveData(parsed.data),
    };
  } catch {
    return {valid: false};
  }
}
