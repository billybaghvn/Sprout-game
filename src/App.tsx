import {useCallback, useEffect, useRef, useState} from 'react';
import {App as CapacitorApp} from '@capacitor/app';
import {Capacitor} from '@capacitor/core';
import {AnimatePresence, motion} from 'motion/react';
import sproutTitleImg from './assets/fox-states/fox_happy.svg';
import {t} from './data/i18n';
import {AccountModal} from './components/AccountModal';
import {AchievementsModal} from './components/AchievementsModal';
import {ChestModal, ChestRewardResult} from './components/ChestModal';
import {COZY_MILESTONES, CozyMilestonesModal} from './components/CozyMilestonesModal';
import {DailyQuestsModal} from './components/DailyQuestsModal';
import {FlyingRewardsOverlay, RewardBurst} from './components/FlyingRewardsOverlay';
import {HomeScreen} from './components/HomeScreen';
import {LevelSelectScreen} from './components/LevelSelectScreen';
import {LOGIN_STREAK_REWARDS, LoginStreakModal} from './components/LoginStreakModal';
import {Match3Screen} from './components/Match3Screen';
import {MusicBoxModal} from './components/MusicBoxModal';
import {OfflineIndicator} from './components/PWAInstallButton';
import {SanctuaryScreen} from './components/SanctuaryScreen';
import {ShopModal} from './components/ShopModal';
import {getBondLevelFromXp} from './data/creatures';
import {calculateCozyScore, clampDecorCoords, getDecorItemById} from './data/decorItems';
import {ACHIEVEMENTS} from './data/shopAndAchievements';
import {
  AccessoryId,
  AchievementId,
  BackgroundId,
  BoosterType,
  CritterId,
  DecorItemId,
  EggItem,
  GameScreen,
  GemType,
  PlayMode,
  PlayerSaveData,
} from './types/game';
import {soundEngine} from './utils/audio';
import {
  evaluateCritterUnlocks,
  exportAccountBackupFile,
  getTodayKey,
  loadSaveFromLocalStorage,
  persistSaveToLocalStorage,
} from './utils/storage';

function getDemoQueryParams(): {
  isDemo: boolean;
  initialScreen: GameScreen;
  initialLevel: number;
} {
  if (typeof window === 'undefined') {
    return {isDemo: false, initialScreen: 'home', initialLevel: 1};
  }
  const params = new URLSearchParams(window.location.search);
  const isDemo = params.get('demo') === '1';
  const reqScreen = params.get('screen');
  const initialScreen: GameScreen =
    isDemo && (reqScreen === 'playing' || reqScreen === 'home' || reqScreen === 'sanctuary')
      ? reqScreen
      : 'home';
  const parsedLevel = Number(params.get('level') || '6');
  const initialLevel = Number.isFinite(parsedLevel) && parsedLevel >= 1 ? parsedLevel : 6;
  return {isDemo, initialScreen, initialLevel};
}

function createDemoSaveData(): PlayerSaveData {
  const base = loadSaveFromLocalStorage();
  return {
    ...base,
    language: 'en',
    highGraphics: true,
    dewCoins: 620,
    treats: 18,
    hasSeenTutorialBackupWarning: true,
    levels: {
      1: {completed: true, stars: 3, bestScore: 1400},
      2: {completed: true, stars: 3, bestScore: 1900},
      3: {completed: true, stars: 3, bestScore: 2200},
      4: {completed: true, stars: 3, bestScore: 2600},
      5: {completed: true, stars: 3, bestScore: 3100},
    },
    activeCompanionId: 'momo',
    ownedDecor: [
      'fox_portrait',
      'round_rug',
      'cozy_cushion',
      'sprout_plant',
      'fairy_lights',
      'bunting_flags',
      'wall_shelf',
    ],
    placedDecor: [
      {id: 'cozy_cushion', x: 25, y: 74},
      {id: 'bunting_flags', x: 50, y: 12},
    ],
    critters: {
      ...base.critters,
      momo: {...base.critters.momo, unlocked: true, bondLevel: 2, bondXp: 60},
      pip: {...base.critters.pip, unlocked: true, bondLevel: 1},
      bubu: {...base.critters.bubu, unlocked: true, bondLevel: 1},
    },
  };
}

export default function App() {
  const [{isDemo, initialScreen, initialLevel}] = useState(() => getDemoQueryParams());
  const [save, setSave] = useState<PlayerSaveData>(() =>
    isDemo ? createDemoSaveData() : loadSaveFromLocalStorage()
  );
  const [screen, setScreen] = useState<GameScreen>(initialScreen);
  const [playMode, setPlayMode] = useState<PlayMode>('campaign');
  const [activeLevelId, setActiveLevelId] = useState<number>(initialLevel);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showQuestsModal, setShowQuestsModal] = useState(false);
  const [showAchievementsModal, setShowAchievementsModal] = useState(false);
  const [showShopModal, setShowShopModal] = useState(false);
  const [showChestModal, setShowChestModal] = useState(false);
  const [showLoginStreakModal, setShowLoginStreakModal] = useState(false);
  const [showCozyModal, setShowCozyModal] = useState(false);
  const [showMusicBoxModal, setShowMusicBoxModal] = useState(false);
  const [showTitleScreen, setShowTitleScreen] = useState(() => !isDemo);
  const [exitToastVisible, setExitToastVisible] = useState(false);
  const [pendingCoinBurst, setPendingCoinBurst] = useState<number | null>(null);
  const [rewardBursts, setRewardBursts] = useState<RewardBurst[]>([]);
  const burstIdRef = useRef(0);
  const lastBackPressRef = useRef(0);
  const match3BackHandlerRef = useRef<(() => boolean) | null>(null);
  const backActionRef = useRef<() => void>(() => {});

  const triggerRewardBurst = useCallback(
    (
      originX: number,
      originY: number,
      kind: 'coins' | 'treats' | 'mixed',
      target?: {x: number; y: number}
    ) => {
      burstIdRef.current += 1;
      const bid = burstIdRef.current;
      setRewardBursts((prev) => [
        ...prev.slice(-4),
        {id: bid, originX, originY, kind, targetX: target?.x, targetY: target?.y},
      ]);
      window.setTimeout(() => {
        setRewardBursts((prev) => prev.filter((b) => b.id !== bid));
      }, 1100);
    },
    []
  );

  useEffect(() => {
    soundEngine.syncAudioSettings({
      soundEnabled: save.soundEnabled,
      musicEnabled: save.musicEnabled,
      sfxVolume: save.sfxVolume,
      musicVolume: save.musicVolume,
      bgmTrack: save.bgmTrack,
      autoNextBgm: save.autoNextBgm,
      bgmShuffle: save.bgmShuffle,
      bgmRepeatOne: save.bgmRepeatOne,
      hapticsEnabled: save.hapticsEnabled,
    });
    document.documentElement.lang = save.language;
    const activeTheme = save.theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = activeTheme;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', activeTheme === 'dark' ? '#1B1715' : '#FFF8E7');
    }
    if (!isDemo) {
      persistSaveToLocalStorage(save);
    }
  }, [save, isDemo]);

  useEffect(() => {
    soundEngine.setOnTrackAutoChange((nextTrack) => {
      setSave((prev) => (prev.bgmTrack === nextTrack ? prev : {...prev, bgmTrack: nextTrack}));
    });
    return () => soundEngine.setOnTrackAutoChange(null);
  }, []);

  // Auto-start BGM on first user gesture anywhere in the app
  useEffect(() => {
    const unlock = () => {
      soundEngine.unlockAndStartMusic();
    };
    window.addEventListener('pointerdown', unlock, {once: true, passive: true});
    window.addEventListener('keydown', unlock, {once: true, passive: true});
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    if (!exitToastVisible) return;
    const timer = window.setTimeout(() => setExitToastVisible(false), 2000);
    return () => window.clearTimeout(timer);
  }, [exitToastVisible]);

  backActionRef.current = () => {
    if (showTitleScreen) {
      void CapacitorApp.exitApp().catch(() => {});
      return;
    }
    if (showMusicBoxModal) {
      setShowMusicBoxModal(false);
      return;
    }
    if (showLoginStreakModal) {
      setShowLoginStreakModal(false);
      return;
    }
    if (showAchievementsModal) {
      setShowAchievementsModal(false);
      return;
    }
    if (showQuestsModal) {
      setShowQuestsModal(false);
      return;
    }
    if (showShopModal) {
      setShowShopModal(false);
      return;
    }
    if (showChestModal) {
      setShowChestModal(false);
      return;
    }
    if (showCozyModal) {
      setShowCozyModal(false);
      return;
    }
    if (showAccountModal) {
      setShowAccountModal(false);
      return;
    }
    if (screen === 'playing') {
      match3BackHandlerRef.current?.();
      return;
    }
    if (screen === 'levels' || screen === 'sanctuary') {
      soundEngine.playTap();
      setScreen('home');
      return;
    }
    const now = Date.now();
    if (now - lastBackPressRef.current < 2000) {
      void CapacitorApp.exitApp().catch(() => {});
    } else {
      lastBackPressRef.current = now;
      setExitToastVisible(true);
    }
  };

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let handle: {remove: () => Promise<void>} | null = null;
    void CapacitorApp.addListener('backButton', () => {
      backActionRef.current();
    })
      .then((h) => {
        handle = h;
      })
      .catch(() => {});
    return () => {
      void handle?.remove().catch(() => {});
    };
  }, []);

  const updateSave = useCallback((updater: (prev: PlayerSaveData) => PlayerSaveData) => {
    setSave((prev) => updater(prev));
  }, []);

  const incrementCareQuest = (prev: PlayerSaveData): PlayerSaveData => ({
    ...prev,
    dailyQuests: prev.dailyQuests.map((q) =>
      q.type === 'careCritter' ? {...q, progress: Math.min(q.target, q.progress + 1)} : q
    ),
  });

  const handleHomeCritterTap = useCallback(
    (id: CritterId) => {
      updateSave((prev) => {
        const cur = prev.critters[id];
        if (!cur) return prev;
        const nextXp = cur.bondXp + 3;
        const nextWithXp: PlayerSaveData = {
          ...prev,
          critters: {
            ...prev.critters,
            [id]: {
              ...cur,
              bondXp: nextXp,
              bondLevel: getBondLevelFromXp(nextXp),
              petCount: cur.petCount + 1,
              mood: Math.min(100, cur.mood + 3),
              lastInteractedAt: Date.now(),
            },
          },
        };
        return incrementCareQuest(nextWithXp);
      });
    },
    [updateSave]
  );

  const handleBuyDecor = useCallback(
    (decorId: DecorItemId, price: number): boolean => {
      if (save.ownedDecor.includes(decorId)) return true;
      if (save.dewCoins < price) return false;
      updateSave((prev) => {
        if (prev.ownedDecor.includes(decorId) || prev.dewCoins < price) return prev;
        return {
          ...prev,
          dewCoins: prev.dewCoins - price,
          ownedDecor: [...prev.ownedDecor, decorId],
        };
      });
      return true;
    },
    [save.dewCoins, save.ownedDecor, updateSave]
  );

  const handlePlaceDecor = useCallback(
    (decorId: DecorItemId) => {
      const def = getDecorItemById(decorId);
      const clamped = clampDecorCoords(decorId, def.defaultX, def.defaultY);
      updateSave((prev) => {
        if (!prev.ownedDecor.includes(decorId)) return prev;
        if (prev.placedDecor.some((p) => p.id === decorId)) return prev;
        return {
          ...prev,
          placedDecor: [...prev.placedDecor, {id: decorId, x: clamped.x, y: clamped.y}],
        };
      });
    },
    [updateSave]
  );

  const handleMoveDecor = useCallback(
    (decorId: DecorItemId, x: number, y: number) => {
      const clamped = clampDecorCoords(decorId, x, y);
      updateSave((prev) => ({
        ...prev,
        placedDecor: prev.placedDecor.map((p) =>
          p.id === decorId ? {id: decorId, x: clamped.x, y: clamped.y} : p
        ),
      }));
    },
    [updateSave]
  );

  const handleRemoveDecor = useCallback(
    (decorId: DecorItemId) => {
      updateSave((prev) => ({
        ...prev,
        placedDecor: prev.placedDecor.filter((p) => p.id !== decorId),
      }));
    },
    [updateSave]
  );

  const handlePetCritter = useCallback(
    (id: CritterId) => {
      const cur = save.critters[id];
      const oldLevel = cur.bondLevel;
      const nextXp = cur.bondXp + 6;
      const newLevel = getBondLevelFromXp(nextXp);

      updateSave((prev) => {
        const c = prev.critters[id];
        const xp = c.bondXp + 6;
        return incrementCareQuest({
          ...prev,
          critters: {
            ...prev.critters,
            [id]: {
              ...c,
              bondXp: xp,
              bondLevel: getBondLevelFromXp(xp),
              petCount: c.petCount + 1,
              mood: Math.min(100, c.mood + 6),
              lastInteractedAt: Date.now(),
            },
          },
        });
      });

      return {leveledUp: newLevel > oldLevel, newLevel};
    },
    [save.critters, updateSave]
  );

  const handleFeedCritter = useCallback(
    (id: CritterId) => {
      if (save.treats <= 0) {
        return {success: false, leveledUp: false, newLevel: save.critters[id].bondLevel};
      }
      const cur = save.critters[id];
      const oldLevel = cur.bondLevel;
      const nextXp = cur.bondXp + 28;
      const newLevel = getBondLevelFromXp(nextXp);

      updateSave((prev) => {
        if (prev.treats <= 0) return prev;
        const c = prev.critters[id];
        const xp = c.bondXp + 28;
        return incrementCareQuest({
          ...prev,
          treats: prev.treats - 1,
          critters: {
            ...prev.critters,
            [id]: {
              ...c,
              bondXp: xp,
              bondLevel: getBondLevelFromXp(xp),
              feedCount: c.feedCount + 1,
              mood: 100,
              lastInteractedAt: Date.now(),
            },
          },
        });
      });

      return {success: true, leveledUp: newLevel > oldLevel, newLevel};
    },
    [save.critters, save.treats, updateSave]
  );

  const handleSelectHomeCompanion = useCallback(
    (id: CritterId) => {
      updateSave((prev) => ({...prev, activeCompanionId: id}));
    },
    [updateSave]
  );

  const handleMatchEvent = useCallback(
    (stats: {gemsCleared: Partial<Record<GemType, number>>; specialsTriggered: number}) => {
      const totalMatchedNow = Object.values(stats.gemsCleared).reduce((a, b) => a + (b ?? 0), 0);
      updateSave((prev) => ({
        ...prev,
        totalMatches: prev.totalMatches + totalMatchedNow,
        totalSpecialsTriggered: prev.totalSpecialsTriggered + stats.specialsTriggered,
        dailyQuests: prev.dailyQuests.map((q) => {
          if (q.type === 'matchGems' && q.gem) {
            const add = stats.gemsCleared[q.gem] ?? 0;
            return add > 0 ? {...q, progress: Math.min(q.target, q.progress + add)} : q;
          }
          if (q.type === 'triggerSpecials' && stats.specialsTriggered > 0) {
            return {
              ...q,
              progress: Math.min(q.target, q.progress + stats.specialsTriggered),
            };
          }
          return q;
        }),
      }));
    },
    [updateSave]
  );

  const handleLevelVictory = useCallback(
    (result: {
      levelId: number;
      score: number;
      stars: number;
      treatsEarned: number;
      coinsEarned: number;
      isTutorial: boolean;
    }) => {
      const existing = save.levels[result.levelId];
      const nextLevels = {
        ...save.levels,
        [result.levelId]: {
          completed: true,
          stars: Math.max(existing?.stars ?? 0, result.stars),
          bestScore: Math.max(existing?.bestScore ?? 0, result.score),
        },
      };

      const isFirstClear = !existing?.completed;
      const boosterKeys: BoosterType[] = ['paw', 'cross', 'shuffle'];
      const giftBooster = boosterKeys[result.levelId % boosterKeys.length];
      const nextWinsSinceChest = save.winsSinceLastChest + 1;
      const earnedChest = nextWinsSinceChest >= 5 ? 1 : 0;

      const candidate: PlayerSaveData = {
        ...save,
        treats: save.treats + result.treatsEarned,
        dewCoins: save.dewCoins + result.coinsEarned,
        winsSinceLastChest: nextWinsSinceChest % 5,
        chestsReady: save.chestsReady + earnedChest,
        boosters: isFirstClear
          ? {
              ...save.boosters,
              [giftBooster]: (save.boosters[giftBooster] ?? 0) + 1,
            }
          : save.boosters,
        levels: nextLevels,
        dailyQuests: save.dailyQuests.map((q) =>
          q.type === 'winLevels' ? {...q, progress: Math.min(q.target, q.progress + 1)} : q
        ),
      };

      const evaluated = evaluateCritterUnlocks(candidate);

      setSave(evaluated.nextSave);

      return {newlyUnlocked: evaluated.newlyUnlocked, shouldShowBackupAlert: false};
    },
    [save]
  );

  const handleEndlessFinished = useCallback(
    (finalScore: number, treatsEarned: number, coinsEarned: number) => {
      const isNewBest = finalScore > save.endlessBestScore;
      updateSave((prev) => ({
        ...prev,
        treats: prev.treats + treatsEarned,
        dewCoins: prev.dewCoins + coinsEarned,
        endlessBestScore: Math.max(prev.endlessBestScore, finalScore),
      }));
      return {isNewBest};
    },
    [save.endlessBestScore, updateSave]
  );

  const handleClaimQuest = useCallback(
    (questId: string, origin?: {x: number; y: number}) => {
      soundEngine.playCoinGain();
      if (origin) {
        triggerRewardBurst(origin.x, origin.y, 'mixed');
      } else if (typeof window !== 'undefined') {
        triggerRewardBurst(window.innerWidth * 0.5, window.innerHeight * 0.5, 'mixed');
      }
      const boosterKeys: BoosterType[] = ['paw', 'cross', 'shuffle'];
      const giftBooster = boosterKeys[Math.floor(Math.random() * boosterKeys.length)];
      updateSave((prev) => {
        const target = prev.dailyQuests.find((q) => q.id === questId);
        if (!target || target.claimed || target.progress < target.target) return prev;
        return {
          ...prev,
          treats: prev.treats + target.rewardTreats,
          dewCoins: prev.dewCoins + target.rewardCoins,
          boosters: {
            ...prev.boosters,
            [giftBooster]: (prev.boosters[giftBooster] ?? 0) + 1,
          },
          dailyQuests: prev.dailyQuests.map((q) =>
            q.id === questId ? {...q, claimed: true} : q
          ),
        };
      });
    },
    [triggerRewardBurst, updateSave]
  );

  const handleClaimAchievement = useCallback(
    (achId: AchievementId, origin?: {x: number; y: number}) => {
      const def = ACHIEVEMENTS.find((a) => a.id === achId);
      if (!def) return;
      soundEngine.playCoinGain();
      soundEngine.playVictory();
      if (origin) {
        triggerRewardBurst(origin.x, origin.y, 'coins');
      } else if (typeof window !== 'undefined') {
        triggerRewardBurst(window.innerWidth * 0.5, window.innerHeight * 0.5, 'coins');
      }
      updateSave((prev) => {
        if (prev.claimedAchievements.includes(achId)) return prev;
        if (def.getProgress(prev) < def.target) return prev;
        return {
          ...prev,
          dewCoins: prev.dewCoins + def.rewardCoins,
          treats: prev.treats + def.rewardTreats,
          claimedAchievements: [...prev.claimedAchievements, achId],
        };
      });
    },
    [triggerRewardBurst, updateSave]
  );

  const handleUseBooster = useCallback(
    (type: BoosterType, coinCost: number): boolean => {
      const freeCount = save.boosters[type] ?? 0;
      if (freeCount > 0) {
        updateSave((prev) => ({
          ...prev,
          boosters: {
            ...prev.boosters,
            [type]: Math.max(0, (prev.boosters[type] ?? 0) - 1),
          },
        }));
        return true;
      }
      if (save.dewCoins >= coinCost) {
        updateSave((prev) => ({
          ...prev,
          dewCoins: Math.max(0, prev.dewCoins - coinCost),
        }));
        return true;
      }
      return false;
    },
    [save.boosters, save.dewCoins, updateSave]
  );

  const handleBuyBackground = useCallback(
    (bgId: BackgroundId, price: number): boolean => {
      if (save.ownedBackgrounds.includes(bgId)) return true;
      if (save.dewCoins < price) return false;
      updateSave((prev) => {
        if (prev.ownedBackgrounds.includes(bgId) || prev.dewCoins < price) return prev;
        return {
          ...prev,
          dewCoins: prev.dewCoins - price,
          ownedBackgrounds: [...prev.ownedBackgrounds, bgId],
          homeBackgroundId: bgId,
        };
      });
      return true;
    },
    [save.dewCoins, save.ownedBackgrounds, updateSave]
  );

  const handleEquipBackground = useCallback(
    (target: 'home' | 'board', bgId: BackgroundId) => {
      updateSave((prev) => {
        if (!prev.ownedBackgrounds.includes(bgId)) return prev;
        return target === 'home'
          ? {...prev, homeBackgroundId: bgId}
          : {...prev, boardBackgroundId: bgId};
      });
    },
    [updateSave]
  );

  const handleBuyAccessory = useCallback(
    (accId: AccessoryId, price: number): boolean => {
      if (save.ownedAccessories.includes(accId)) return true;
      if (save.dewCoins < price) return false;
      updateSave((prev) => {
        if (prev.ownedAccessories.includes(accId) || prev.dewCoins < price) return prev;
        return {
          ...prev,
          dewCoins: prev.dewCoins - price,
          ownedAccessories: [...prev.ownedAccessories, accId],
          equippedAccessoryId: accId,
        };
      });
      return true;
    },
    [save.dewCoins, save.ownedAccessories, updateSave]
  );

  const handleEquipAccessory = useCallback(
    (accId: AccessoryId) => {
      updateSave((prev) => {
        if (!prev.ownedAccessories.includes(accId)) return prev;
        return {...prev, equippedAccessoryId: accId};
      });
    },
    [updateSave]
  );

  const handleOpenChest = useCallback(
    (useFree: boolean): ChestRewardResult => {
      const CHEST_COST = 80;
      if (useFree && save.chestsReady <= 0) return {success: false};
      if (!useFree && save.dewCoins < CHEST_COST) return {success: false};

      const boosterPool: BoosterType[] = ['paw', 'cross', 'shuffle'];
      const chosenBooster = boosterPool[Math.floor(Math.random() * boosterPool.length)];
      const coins = 45 + Math.floor(Math.random() * 55);
      const treats = 2 + Math.floor(Math.random() * 3);

      const lockedCritters = (Object.keys(save.critters) as CritterId[]).filter(
        (cid) => !save.critters[cid]?.unlocked
      );
      const unlockedCritterId =
        lockedCritters.length > 0 && Math.random() < 0.25
          ? lockedCritters[Math.floor(Math.random() * lockedCritters.length)]
          : undefined;

      updateSave((prev) => {
        if (useFree && prev.chestsReady <= 0) return prev;
        if (!useFree && prev.dewCoins < CHEST_COST) return prev;

        const nextCritters = {...prev.critters};
        if (unlockedCritterId && nextCritters[unlockedCritterId]) {
          nextCritters[unlockedCritterId] = {
            ...nextCritters[unlockedCritterId],
            unlocked: true,
            mood: 100,
          };
        }

        return {
          ...prev,
          chestsReady: useFree ? Math.max(0, prev.chestsReady - 1) : prev.chestsReady,
          dewCoins: (useFree ? prev.dewCoins : prev.dewCoins - CHEST_COST) + coins,
          treats: prev.treats + treats,
          boosters: {
            ...prev.boosters,
            [chosenBooster]: (prev.boosters[chosenBooster] ?? 0) + 1,
          },
          critters: nextCritters,
        };
      });

      return {
        success: true,
        coins,
        treats,
        booster: chosenBooster,
        unlockedCritterId,
      };
    },
    [save.chestsReady, save.critters, save.dewCoins, updateSave]
  );

  const handleClaimLoginToday = useCallback(
    (origin?: {x: number; y: number}) => {
      const today = getTodayKey();
      if (save.loginRewardLastClaimDate === today) return;
      const nextDay = Math.min(7, save.loginRewardClaimedDay + 1);
      const def = LOGIN_STREAK_REWARDS.find((r) => r.day === nextDay);
      if (!def) return;

      if (origin) triggerRewardBurst(origin.x, origin.y, 'mixed');
      updateSave((prev) => {
        if (prev.loginRewardLastClaimDate === today) return prev;
        const ownedAcc = new Set(prev.ownedAccessories);
        if (def.exclusiveAccessory) ownedAcc.add('star_glasses');

        return {
          ...prev,
          dewCoins: prev.dewCoins + def.coins,
          treats: prev.treats + def.treats,
          boosters: def.booster
            ? {
                ...prev.boosters,
                [def.booster]: (prev.boosters[def.booster] ?? 0) + 1,
              }
            : prev.boosters,
          ownedAccessories: Array.from(ownedAcc),
          equippedAccessoryId: def.exclusiveAccessory
            ? 'star_glasses'
            : prev.equippedAccessoryId,
          loginRewardClaimedDay: nextDay,
          loginRewardLastClaimDate: today,
        };
      });
    },
    [save.loginRewardClaimedDay, save.loginRewardLastClaimDate, triggerRewardBurst, updateSave]
  );

  const handleHatchEgg = useCallback(
    (egg: EggItem): {success: boolean; critterId?: CritterId; isNew?: boolean} => {
      if (save.dewCoins < egg.price) return {success: false};

      const unownedInPool = egg.pool.filter((cid) => !save.critters[cid]?.unlocked);
      let chosenId: CritterId;
      if (egg.guaranteedNew && unownedInPool.length > 0) {
        chosenId = unownedInPool[Math.floor(Math.random() * unownedInPool.length)];
      } else if (unownedInPool.length > 0 && Math.random() < 0.72) {
        chosenId = unownedInPool[Math.floor(Math.random() * unownedInPool.length)];
      } else {
        chosenId = egg.pool[Math.floor(Math.random() * egg.pool.length)];
      }

      const isNew = !save.critters[chosenId]?.unlocked;

      updateSave((prev) => {
        if (prev.dewCoins < egg.price) return prev;
        const cur = prev.critters[chosenId];
        const nextXp = isNew ? cur.bondXp : cur.bondXp + 60;
        return {
          ...prev,
          dewCoins: prev.dewCoins - egg.price,
          treats: isNew ? prev.treats : prev.treats + 3,
          eggsHatched: prev.eggsHatched + 1,
          critters: {
            ...prev.critters,
            [chosenId]: {
              ...cur,
              unlocked: true,
              bondXp: nextXp,
              bondLevel: getBondLevelFromXp(nextXp),
              mood: 100,
              lastInteractedAt: Date.now(),
            },
          },
        };
      });

      return {success: true, critterId: chosenId, isNew};
    },
    [save.critters, save.dewCoins, updateSave]
  );

  const handleExportBackup = useCallback(() => {
    soundEngine.playSpecialCreate();
    setSave((prev) => exportAccountBackupFile(prev));
  }, []);

  const handleRestoreBackup = useCallback((restored: PlayerSaveData) => {
    soundEngine.playVictory();
    setSave(restored);
  }, []);

  const handleClaimCozyMilestone = useCallback(
    (points: number, origin?: {x: number; y: number}) => {
      const milestone = COZY_MILESTONES.find((m) => m.points === points);
      if (!milestone) return;
      const currentCozy = calculateCozyScore(save.placedDecor);
      if (currentCozy < points || save.claimedCozyMilestones.includes(points)) return;

      soundEngine.playCoinGain();
      if (typeof window !== 'undefined') {
        const ox = origin?.x ?? window.innerWidth * 0.5;
        const oy = origin?.y ?? window.innerHeight * 0.5;
        triggerRewardBurst(ox, oy, 'coins', {x: 42, y: 26});
      }

      updateSave((prev) => {
        if (prev.claimedCozyMilestones.includes(points)) return prev;
        if (calculateCozyScore(prev.placedDecor) < points) return prev;
        return {
          ...prev,
          dewCoins: prev.dewCoins + milestone.coins,
          claimedCozyMilestones: [...prev.claimedCozyMilestones, points],
        };
      });
    },
    [save.claimedCozyMilestones, save.placedDecor, triggerRewardBurst, updateSave]
  );

  const handleConsumePendingCoinBurst = useCallback(
    (walletRect: {x: number; y: number}) => {
      setPendingCoinBurst((amount) => {
        if (!amount || amount <= 0) return null;
        if (typeof window !== 'undefined') {
          soundEngine.playCoinGain();
          triggerRewardBurst(
            window.innerWidth * 0.5,
            window.innerHeight * 0.58,
            'coins',
            walletRect
          );
        }
        return null;
      });
    },
    [triggerRewardBurst]
  );

  const startCampaignLevel = useCallback((id: number) => {
    soundEngine.playTap();
    setPlayMode('campaign');
    setActiveLevelId(id);
    setScreen('playing');
  }, []);

  const startEndless = useCallback(() => {
    soundEngine.playTap();
    setPlayMode('endless');
    setScreen('playing');
  }, []);

  const handleEnterFromTitle = useCallback(() => {
    if (!showTitleScreen) return;
    soundEngine.unlockAndStartMusic();
    setShowTitleScreen(false);
  }, [showTitleScreen]);

  return (
    <div className="min-h-[100dvh] w-full bg-[#FFF8E7] text-[#4A2E1B]">
      {screen === 'home' && (
        <HomeScreen
          save={save}
          pendingCoinBurst={pendingCoinBurst}
          onConsumePendingCoinBurst={handleConsumePendingCoinBurst}
          onPlayNextLevel={startCampaignLevel}
          onPlayEndless={startEndless}
          onOpenSanctuary={() => {
            soundEngine.playTap();
            setScreen('sanctuary');
          }}
          onOpenLevels={() => {
            soundEngine.playTap();
            setScreen('levels');
          }}
          onOpenQuests={() => {
            soundEngine.playTap();
            setShowQuestsModal(true);
          }}
          onOpenShop={() => {
            soundEngine.playTap();
            setShowShopModal(true);
          }}
          onOpenChest={() => {
            soundEngine.playTap();
            setShowChestModal(true);
          }}
          onOpenAccount={() => {
            soundEngine.playTap();
            setShowAccountModal(true);
          }}
          onOpenCozyMilestones={() => setShowCozyModal(true)}
          onOpenMusicBox={() => setShowMusicBoxModal(true)}
          onToggleMusic={() => {
            setSave((prev) => {
              const nextEnabled = !prev.musicEnabled;
              if (nextEnabled) {
                soundEngine.musicEnabled = true;
                soundEngine.unlockAndStartMusic();
              }
              return {...prev, musicEnabled: nextEnabled};
            });
          }}
          onNextBgmTrack={() => {
            const nextTrack = soundEngine.pickNextTrack(1);
            soundEngine.musicEnabled = true;
            soundEngine.unlockAndStartMusic();
            setSave((prev) => ({...prev, bgmTrack: nextTrack, musicEnabled: true}));
          }}
          onToggleSound={() => {
            updateSave((prev) => ({...prev, soundEnabled: !prev.soundEnabled}));
          }}
          onCritterTapped={handleHomeCritterTap}
          onPlaceDecor={handlePlaceDecor}
          onMoveDecor={handleMoveDecor}
          onRemoveDecor={handleRemoveDecor}
          onBuyDecor={handleBuyDecor}
        />
      )}

      {screen === 'sanctuary' && (
        <SanctuaryScreen
          save={save}
          onBack={() => {
            soundEngine.playTap();
            setScreen('home');
          }}
          onOpenShop={() => {
            soundEngine.playTap();
            setShowShopModal(true);
          }}
          onPetCritter={handlePetCritter}
          onFeedCritter={handleFeedCritter}
          onSelectHomeCompanion={handleSelectHomeCompanion}
        />
      )}

      {screen === 'levels' && (
        <LevelSelectScreen
          save={save}
          onBack={() => {
            soundEngine.playTap();
            setScreen('home');
          }}
          onSelectLevel={startCampaignLevel}
          onPlayEndless={startEndless}
          onOpenChest={() => {
            soundEngine.playTap();
            setShowChestModal(true);
          }}
        />
      )}

      {screen === 'playing' && (
        <Match3Screen
          save={save}
          mode={playMode}
          levelId={activeLevelId}
          onExitHome={(earnedCoins?: number) => {
            soundEngine.playTap();
            if (earnedCoins && earnedCoins > 0) {
              setPendingCoinBurst(earnedCoins);
            }
            setScreen('home');
          }}
          onOpenSanctuary={() => {
            soundEngine.playTap();
            setScreen('sanctuary');
          }}
          onStartNextLevel={startCampaignLevel}
          onToggleHighGraphics={() => {
            updateSave((prev) => ({...prev, highGraphics: !prev.highGraphics}));
          }}
          onUseBooster={handleUseBooster}
          onTriggerRewardBurst={triggerRewardBurst}
          onMatchEvent={handleMatchEvent}
          onLevelVictory={handleLevelVictory}
          onEndlessFinished={handleEndlessFinished}
          onRegisterBackHandler={(fn) => {
            match3BackHandlerRef.current = fn;
          }}
        />
      )}

      {showQuestsModal && (
        <DailyQuestsModal
          language={save.language}
          quests={save.dailyQuests}
          onClaim={handleClaimQuest}
          onOpenLoginStreak={() => setShowLoginStreakModal(true)}
          onOpenAchievements={() => setShowAchievementsModal(true)}
          onClose={() => setShowQuestsModal(false)}
        />
      )}

      {showAchievementsModal && (
        <AchievementsModal
          save={save}
          onClaim={handleClaimAchievement}
          onClose={() => setShowAchievementsModal(false)}
        />
      )}

      {showShopModal && (
        <ShopModal
          save={save}
          onClose={() => setShowShopModal(false)}
          onBuyBackground={handleBuyBackground}
          onEquipBackground={handleEquipBackground}
          onBuyAccessory={handleBuyAccessory}
          onEquipAccessory={handleEquipAccessory}
          onBuyDecor={handleBuyDecor}
          onUpdateBgTuning={(patch) => updateSave((prev) => ({...prev, ...patch}))}
          onEquipCompanion={handleSelectHomeCompanion}
          onHatchEgg={handleHatchEgg}
        />
      )}

      {showCozyModal && (
        <CozyMilestonesModal
          language={save.language}
          cozyScore={calculateCozyScore(save.placedDecor)}
          claimedMilestones={save.claimedCozyMilestones}
          onClaim={handleClaimCozyMilestone}
          onClose={() => setShowCozyModal(false)}
        />
      )}

      {showChestModal && (
        <ChestModal
          save={save}
          onOpenChest={handleOpenChest}
          onTriggerRewardBurst={triggerRewardBurst}
          onClose={() => setShowChestModal(false)}
        />
      )}

      {showLoginStreakModal && (
        <LoginStreakModal
          save={save}
          onClaimToday={handleClaimLoginToday}
          onClose={() => setShowLoginStreakModal(false)}
        />
      )}

      {showAccountModal && (
        <AccountModal
          save={save}
          onClose={() => setShowAccountModal(false)}
          onUpdateSettings={(patch) => updateSave((prev) => ({...prev, ...patch}))}
          onOpenMusicBox={() => setShowMusicBoxModal(true)}
          onExportBackup={handleExportBackup}
          onRestoreBackup={handleRestoreBackup}
        />
      )}

      {showMusicBoxModal && (
        <MusicBoxModal
          save={save}
          onUpdateSettings={(patch) => updateSave((prev) => ({...prev, ...patch}))}
          onClose={() => setShowMusicBoxModal(false)}
        />
      )}

      <FlyingRewardsOverlay bursts={rewardBursts} />
      <OfflineIndicator language={save.language} />
      {exitToastVisible && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[180] rounded-2xl bg-[#4A2E1B] text-[#FFFDF5] border-2 border-[#FFF8E7] shadow-[0_3px_0_#2D1C10] px-4 py-2 text-xs font-bold whitespace-nowrap pointer-events-none"
        >
          {t(save.language, 'pressBackAgainToExit')}
        </div>
      )}

      <AnimatePresence>
        {showTitleScreen && (
          <motion.div
            key="title-screen"
            role="button"
            tabIndex={0}
            aria-label={`${t(save.language, 'appName')} - ${t(save.language, 'tapToEnter')}`}
            initial={{opacity: 1}}
            exit={{opacity: 0, transition: {duration: 0.28, ease: 'easeOut'}}}
            onClick={handleEnterFromTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleEnterFromTitle();
              }
            }}
            style={{willChange: 'opacity'}}
            className="fixed inset-0 z-[200] flex flex-col items-center justify-between cozy-wall-bg text-[#4A2E1B] px-6 pt-[max(32px,env(safe-area-inset-top))] pb-[max(36px,env(safe-area-inset-bottom))] select-none cursor-pointer"
          >
            <div className="flex-1 flex flex-col items-center justify-center gap-5 text-center max-w-sm">
              <motion.div
                animate={{y: [0, -7, 0]}}
                transition={{duration: 2.6, repeat: Infinity, ease: 'easeInOut'}}
                style={{willChange: 'transform'}}
                className="w-40 h-40 sm:w-48 sm:h-48 rounded-[32px] bg-[#FFFDF5] border-[3px] border-[#4A2E1B] shadow-[0_6px_0_#4A2E1B] flex items-center justify-center p-4"
              >
                <img
                  src={sproutTitleImg}
                  alt={t(save.language, 'appName')}
                  className="w-full h-full object-contain pointer-events-none"
                />
              </motion.div>

              <div className="space-y-1.5">
                <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#4A2E1B]">
                  {t(save.language, 'appName')}
                </h1>
                <p className="text-sm font-bold text-[#755038]">
                  {t(save.language, 'appSubtitle')}
                </p>
              </div>
            </div>

            <motion.p
              animate={{opacity: [1, 0.35, 1]}}
              transition={{duration: 1.6, repeat: Infinity, ease: 'easeInOut'}}
              style={{willChange: 'opacity'}}
              className="font-display text-lg font-bold tracking-wide text-[#E87A3E] pb-4"
            >
              {t(save.language, 'tapToEnter')}
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
