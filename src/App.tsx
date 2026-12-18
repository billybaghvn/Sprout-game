import {useCallback, useEffect, useRef, useState} from 'react';
import {App as CapacitorApp} from '@capacitor/app';
import {Capacitor} from '@capacitor/core';
import {AnimatePresence, motion} from 'motion/react';
import {Smartphone} from 'lucide-react';
import sproutTitleImg from './assets/fox-states/fox_happy.svg';
import {t} from './data/i18n';
import {AccountModal} from './components/AccountModal';
import {AchievementsModal} from './components/AchievementsModal';
import {ChestModal, ChestRewardResult} from './components/ChestModal';
import {COZY_MILESTONES, CozyMilestonesModal} from './components/CozyMilestonesModal';
import {DailyQuestsModal} from './components/DailyQuestsModal';
import {
  FeatureSpotlightOverlay,
  SpotlightStepSpec,
} from './components/FeatureSpotlightOverlay';
import {FlyingRewardsOverlay, RewardBurst} from './components/FlyingRewardsOverlay';
import {HomeScreen} from './components/HomeScreen';
import {LevelSelectScreen} from './components/LevelSelectScreen';
import {LOGIN_STREAK_REWARDS, LoginStreakModal} from './components/LoginStreakModal';
import {Match3Screen} from './components/Match3Screen';
import {PreLevelConfirmPayload, PreLevelModal} from './components/PreLevelModal';
import {MusicBoxModal} from './components/MusicBoxModal';
import {OfflineIndicator} from './components/PWAInstallButton';
import {SanctuaryScreen} from './components/SanctuaryScreen';
import {ShopModal} from './components/ShopModal';
import {getBondLevelFromXp} from './data/creatures';
import {getLevelById} from './data/levels';
import {
  calculateCozyScore,
  clampDecorCoords,
  getActiveLoftWish,
  getDecorItemById,
} from './data/decorItems';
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
  getEffectiveLobbyCritters,
  getOutfitById,
  getTodayKey,
  getTotalStars,
  loadSaveFromLocalStorage,
  MAX_LOBBY_CRITTERS,
  normalizePreLevelBoosters,
  persistSaveToLocalStorage,
  PRE_LEVEL_BOOSTER_COSTS,
  PreLevelBoosterKind,
  SelectedPreBoosters,
  syncEquippedOutfitsCache,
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
    hasCompletedOnboarding: true,
    winStreak: 0,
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
  const [shopHighlightDecorId, setShopHighlightDecorId] = useState<DecorItemId | null>(null);
  const [wishCelebrationSeq, setWishCelebrationSeq] = useState(0);
  const [showChestModal, setShowChestModal] = useState(false);
  const [showLoginStreakModal, setShowLoginStreakModal] = useState(false);
  const [showCozyModal, setShowCozyModal] = useState(false);
  const [showMusicBoxModal, setShowMusicBoxModal] = useState(false);
  const [showMusicPopover, setShowMusicPopover] = useState(false);
  const [preLevelTargetId, setPreLevelTargetId] = useState<number | null>(null);
  const [pendingPreLevelSession, setPendingPreLevelSession] =
    useState<PreLevelConfirmPayload | null>(null);
  const [onboardingStep, setOnboardingStep] = useState<1 | 2>(1);
  const [onboardingName, setOnboardingName] = useState(() =>
    save.playerName === 'Grove Keeper' ? '' : save.playerName
  );
  const [showTitleScreen, setShowTitleScreen] = useState(() => !isDemo);
  const [splashExiting, setSplashExiting] = useState(false);
  const [exitToastVisible, setExitToastVisible] = useState(false);
  const [pendingCoinBurst, setPendingCoinBurst] = useState<number | null>(null);
  const [rewardBursts, setRewardBursts] = useState<RewardBurst[]>([]);
  const [tourStepIdx, setTourStepIdx] = useState(0);
  const burstIdRef = useRef(0);
  const lastBackPressRef = useRef(0);
  const match3BackHandlerRef = useRef<(() => boolean) | null>(null);
  const levelSelectBackHandlerRef = useRef<(() => boolean) | null>(null);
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
    } else {
      syncEquippedOutfitsCache(save.equippedOutfits);
    }
  }, [save, isDemo]);

  useEffect(() => {
    soundEngine.setGameplayDuck(screen === 'playing');
  }, [screen]);

  useEffect(() => {
    soundEngine.setOnTrackAutoChange((nextTrack) => {
      setSave((prev) => (prev.bgmTrack === nextTrack ? prev : {...prev, bgmTrack: nextTrack}));
    });
    return () => soundEngine.setOnTrackAutoChange(null);
  }, []);

  // Try auto-starting BGM when entering Loft; if Web autoplay is blocked, unlock silently on first tap
  useEffect(() => {
    if (showTitleScreen && !splashExiting) return;
    let cancelled = false;
    let fallbackAttached = false;

    const onFirstTap = () => {
      soundEngine.unlockAndStartMusic();
    };

    void soundEngine.tryAutoStartMusic().then((running) => {
      if (cancelled || running) return;
      fallbackAttached = true;
      window.addEventListener('pointerdown', onFirstTap, {once: true, capture: true});
    });

    return () => {
      cancelled = true;
      if (fallbackAttached) {
        window.removeEventListener('pointerdown', onFirstTap, {capture: true});
      }
    };
  }, [showTitleScreen, splashExiting]);

  // Auto-Splash: hold ~1400ms (600ms reduced motion) then fade out smoothly in ~260ms
  useEffect(() => {
    if (!showTitleScreen) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const holdMs = reduced ? 600 : 1400;
    let fadeTimer: number | undefined;
    const holdTimer = window.setTimeout(() => {
      setSplashExiting(true);
      fadeTimer = window.setTimeout(() => {
        setShowTitleScreen(false);
      }, 260);
    }, holdMs);

    return () => {
      window.clearTimeout(holdTimer);
      if (fadeTimer !== undefined) window.clearTimeout(fadeTimer);
    };
  }, [showTitleScreen]);

  useEffect(() => {
    setTourStepIdx(0);
  }, [screen]);

  // Best-effort portrait lock on supporting mobile browsers/PWAs (native Android locked in AndroidManifest)
  useEffect(() => {
    try {
      const orientation = window.screen?.orientation as
        | {lock?: (orientation: string) => Promise<void>}
        | undefined;
      void orientation?.lock?.('portrait')?.catch?.(() => {});
    } catch {
      // Ignore unsupported orientation lock errors (e.g. desktop / iOS Safari)
    }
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
    if (!save.hasCompletedOnboarding) {
      soundEngine.playTap();
      setSave((prev) => ({...prev, hasCompletedOnboarding: true}));
      return;
    }
    if (showMusicPopover) {
      setShowMusicPopover(false);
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
      setShopHighlightDecorId(null);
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
    if (preLevelTargetId !== null) {
      setPreLevelTargetId(null);
      return;
    }
    if (screen === 'playing') {
      match3BackHandlerRef.current?.();
      return;
    }
    if (screen === 'levels' && levelSelectBackHandlerRef.current?.()) {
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
      const activeWish = getActiveLoftWish(save);
      const willFulfillWish =
        Boolean(activeWish && activeWish.itemId === decorId) &&
        !save.placedDecor.some((p) => p.id === decorId) &&
        (save.ownedDecor.includes(decorId) || save.dewCoins >= def.price);

      updateSave((prev) => {
        if (!prev.ownedDecor.includes(decorId)) return prev;
        if (prev.placedDecor.some((p) => p.id === decorId)) return prev;
        const nextPlaced = [...prev.placedDecor, {id: decorId, x: clamped.x, y: clamped.y}];
        const wishNow = getActiveLoftWish(prev);
        if (wishNow && wishNow.itemId === decorId) {
          const prevCompleted = prev.completedWishIds ?? [];
          const nextCompleted = prevCompleted.includes(wishNow.id)
            ? prevCompleted
            : [...prevCompleted, wishNow.id];
          return {
            ...prev,
            placedDecor: nextPlaced,
            completedWishIds: nextCompleted,
            boosters: {
              ...prev.boosters,
              [wishNow.rewardBooster]: (prev.boosters[wishNow.rewardBooster] ?? 0) + 1,
            },
          };
        }
        return {
          ...prev,
          placedDecor: nextPlaced,
        };
      });

      if (willFulfillWish) {
        soundEngine.playCritterChirp('levelUp');
        setWishCelebrationSeq((s) => s + 1);
      }
    },
    [save, updateSave]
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
      updateSave((prev) => {
        const currentLobby = getEffectiveLobbyCritters(prev);
        const nextLobby = [id, ...currentLobby.filter((cid) => cid !== id)].slice(
          0,
          MAX_LOBBY_CRITTERS
        );
        return {
          ...prev,
          activeCompanionId: id,
          lobbyCritterIds: prev.lobbyCritterIds ? nextLobby : prev.lobbyCritterIds,
        };
      });
    },
    [updateSave]
  );

  const handleToggleLobbyCritter = useCallback(
    (critterId: CritterId): {added: boolean; limitReached?: boolean; isMain?: boolean} => {
      if (critterId === save.activeCompanionId) {
        return {added: true, isMain: true};
      }
      if (!save.critters[critterId]?.unlocked) {
        return {added: false};
      }
      const current = getEffectiveLobbyCritters(save);
      if (current.includes(critterId)) {
        const nextList = current.filter((id) => id !== critterId);
        updateSave((prev) => ({
          ...prev,
          lobbyCritterIds: nextList,
        }));
        return {added: false};
      }
      if (current.length >= MAX_LOBBY_CRITTERS) {
        return {added: false, limitReached: true};
      }
      const nextList = [...current, critterId];
      updateSave((prev) => ({
        ...prev,
        lobbyCritterIds: nextList,
      }));
      return {added: true};
    },
    [save, updateSave]
  );

  const handleUnlockOutfit = useCallback(
    (
      critterId: CritterId,
      outfitId: string
    ): {success: boolean; reason?: 'coins' | 'stars'} => {
      if (outfitId === 'default') {
        updateSave((prev) => ({
          ...prev,
          equippedOutfits: {...(prev.equippedOutfits ?? {}), [critterId]: 'default'},
        }));
        return {success: true};
      }
      const def = getOutfitById(outfitId);
      if (!def || def.critterId !== critterId) return {success: false};

      const owned = save.unlockedOutfits ?? [];
      if (owned.includes(outfitId)) {
        updateSave((prev) => ({
          ...prev,
          equippedOutfits: {...(prev.equippedOutfits ?? {}), [critterId]: outfitId},
        }));
        return {success: true};
      }

      if (def.unlockType === 'coins') {
        if (save.dewCoins < def.cost) return {success: false, reason: 'coins'};
        updateSave((prev) => {
          if (prev.dewCoins < def.cost) return prev;
          const prevOwned = prev.unlockedOutfits ?? [];
          if (prevOwned.includes(outfitId)) {
            return {
              ...prev,
              equippedOutfits: {...(prev.equippedOutfits ?? {}), [critterId]: outfitId},
            };
          }
          return {
            ...prev,
            dewCoins: prev.dewCoins - def.cost,
            unlockedOutfits: [...prevOwned, outfitId],
            equippedOutfits: {...(prev.equippedOutfits ?? {}), [critterId]: outfitId},
          };
        });
        return {success: true};
      }

      if (def.unlockType === 'stars') {
        const stars = getTotalStars(save);
        if (stars < def.cost) return {success: false, reason: 'stars'};
        updateSave((prev) => {
          if (getTotalStars(prev) < def.cost) return prev;
          const prevOwned = prev.unlockedOutfits ?? [];
          return {
            ...prev,
            unlockedOutfits: prevOwned.includes(outfitId) ? prevOwned : [...prevOwned, outfitId],
            equippedOutfits: {...(prev.equippedOutfits ?? {}), [critterId]: outfitId},
          };
        });
        return {success: true};
      }

      return {success: false};
    },
    [save, updateSave]
  );

  const handleEquipOutfit = useCallback(
    (critterId: CritterId, outfitId: string) => {
      updateSave((prev) => {
        if (outfitId !== 'default') {
          const def = getOutfitById(outfitId);
          const owned = prev.unlockedOutfits ?? [];
          if (!def || def.critterId !== critterId || !owned.includes(outfitId)) return prev;
        }
        return {
          ...prev,
          equippedOutfits: {...(prev.equippedOutfits ?? {}), [critterId]: outfitId},
        };
      });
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
        winStreak: (save.winStreak ?? 0) + 1,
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

  const getClearedLevelCount = useCallback(
    (levels: PlayerSaveData['levels']) =>
      Object.values(levels).filter((prog) => prog.completed).length,
    []
  );

  // First-time Level 1 (FTUE) goes straight in; every other entry opens the prep modal.
  const requestCampaignLevel = useCallback(
    (id: number) => {
      soundEngine.playTap();
      if (id === 10) {
        updateSave((prev) => {
          const seen = prev.seenFeatureTours ?? [];
          if (seen.includes('lv10_free_paw')) return prev;
          return {
            ...prev,
            seenFeatureTours: [...seen, 'lv10_free_paw'],
            boosters:
              prev.boosters.paw > 0
                ? prev.boosters
                : {...prev.boosters, paw: 1},
          };
        });
      }
      const clearedCount = getClearedLevelCount(save.levels);
      if (id === 1 && clearedCount === 0) {
        startCampaignLevel(id);
        return;
      }
      setPreLevelTargetId(id);
    },
    [getClearedLevelCount, save.levels, startCampaignLevel, updateSave]
  );

  const handleMarkCritterSkillTried = useCallback(
    (critterId: CritterId) => {
      updateSave((prev) => {
        const tried = prev.triedCritterSkills ?? [];
        if (tried.includes(critterId)) return prev;
        return {...prev, triedCritterSkills: [...tried, critterId]};
      });
    },
    [updateSave]
  );

  const handleEquipCritterAndTryNext = useCallback(
    (critterId: CritterId, nextLevelId: number) => {
      handleSelectHomeCompanion(critterId);
      requestCampaignLevel(nextLevelId);
    },
    [handleSelectHomeCompanion, requestCampaignLevel]
  );

  // Quick-buy a pre-level booster with Dew Coins (adds to its inventory count).
  const handlePurchasePreBooster = useCallback(
    (kind: PreLevelBoosterKind) => {
      const cost = PRE_LEVEL_BOOSTER_COSTS[kind];
      if (save.dewCoins < cost) return false;
      updateSave((prev) => {
        if (prev.dewCoins < cost) return prev;
        const inv = normalizePreLevelBoosters(prev.preLevelBoosters);
        return {
          ...prev,
          dewCoins: prev.dewCoins - cost,
          preLevelBoosters: {...inv, [kind]: inv[kind] + 1},
        };
      });
      return true;
    },
    [save.dewCoins, updateSave]
  );

  // Deduct selected pre-level boosters from inventory exactly once, at the
  // first valid swap. Because this only runs at movesUsed === 1, exiting earlier
  // never loses anything (full refund rule).
  const handleConsumePreBoosters = useCallback(
    (selected: SelectedPreBoosters) => {
      updateSave((prev) => {
        const inv = normalizePreLevelBoosters(prev.preLevelBoosters);
        const nextInv = {...inv};
        let changed = false;
        (Object.keys(selected) as PreLevelBoosterKind[]).forEach((kind) => {
          if (selected[kind] && nextInv[kind] > 0) {
            nextInv[kind] -= 1;
            changed = true;
          }
        });
        return changed ? {...prev, preLevelBoosters: nextInv} : prev;
      });
    },
    [updateSave]
  );

  const handleConfirmPreLevel = useCallback(
    (payload: PreLevelConfirmPayload) => {
      setPendingPreLevelSession(payload);
      setPreLevelTargetId(null);
      setPlayMode('campaign');
      setActiveLevelId(payload.levelId);
      setScreen('playing');
    },
    []
  );

  const startEndless = useCallback(() => {
    soundEngine.playTap();
    setPlayMode('endless');
    setScreen('playing');
  }, []);

  const handleResetWinStreak = useCallback(() => {
    updateSave((prev) => (prev.winStreak ? {...prev, winStreak: 0} : prev));
  }, [updateSave]);

  const handleSkipOnboarding = useCallback(() => {
    soundEngine.playTap();
    updateSave((prev) => ({...prev, hasCompletedOnboarding: true}));
  }, [updateSave]);

  const handleFinishOnboarding = useCallback(
    (playLevel1: boolean) => {
      const trimmed = onboardingName.trim();
      updateSave((prev) => ({
        ...prev,
        playerName: trimmed || prev.playerName || 'Grove Keeper',
        hasCompletedOnboarding: true,
      }));
      if (playLevel1) {
        startCampaignLevel(1);
      } else {
        soundEngine.playTap();
      }
    },
    [onboardingName, startCampaignLevel, updateSave]
  );

  const skipFadeTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (skipFadeTimerRef.current !== null) {
        window.clearTimeout(skipFadeTimerRef.current);
      }
    };
  }, []);

  const handleEnterFromTitle = useCallback(() => {
    if (!showTitleScreen || splashExiting) return;
    soundEngine.unlockAndStartMusic();
    setSplashExiting(true);
    skipFadeTimerRef.current = window.setTimeout(() => {
      setShowTitleScreen(false);
    }, 250);
  }, [showTitleScreen, splashExiting]);

  return (
    <div className="min-h-[100dvh] w-full bg-[#FFF8E7] text-[#4A2E1B]">
      <AnimatePresence mode="wait">
        <motion.div
          key={screen}
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.14, ease: [0.22, 1, 0.36, 1]}}
          style={{willChange: 'opacity'}}
          className={screen === 'sanctuary' ? 'min-h-[100dvh] w-full' : 'h-[100dvh] w-full overflow-hidden'}
        >
          {screen === 'home' && (
        <HomeScreen
          save={save}
          showMusicPopover={showMusicPopover}
          onToggleMusicPopover={() => setShowMusicPopover((v) => !v)}
          onCloseMusicPopover={() => setShowMusicPopover(false)}
          pendingCoinBurst={pendingCoinBurst}
          onConsumePendingCoinBurst={handleConsumePendingCoinBurst}
          onPlayNextLevel={requestCampaignLevel}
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
            setShopHighlightDecorId(null);
            setShowShopModal(true);
          }}
          onOpenShopForDecor={(decorId) => {
            soundEngine.playTap();
            setShopHighlightDecorId(decorId);
            setShowShopModal(true);
          }}
          wishCelebrationSeq={wishCelebrationSeq}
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
          onToggleLobbyCritter={handleToggleLobbyCritter}
          onSelectHomeCompanion={handleSelectHomeCompanion}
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
            setShopHighlightDecorId(null);
            setShowShopModal(true);
          }}
          onPetCritter={handlePetCritter}
          onFeedCritter={handleFeedCritter}
          onSelectHomeCompanion={handleSelectHomeCompanion}
          onToggleLobbyCritter={handleToggleLobbyCritter}
          onUnlockOutfit={handleUnlockOutfit}
          onEquipOutfit={handleEquipOutfit}
        />
      )}

      {screen === 'levels' && (
        <LevelSelectScreen
          save={save}
          onBack={() => {
            soundEngine.playTap();
            setScreen('home');
          }}
          onSelectLevel={requestCampaignLevel}
          onPlayEndless={startEndless}
          onOpenChest={() => {
            soundEngine.playTap();
            setShowChestModal(true);
          }}
          onRegisterBackHandler={(fn) => {
            levelSelectBackHandlerRef.current = fn;
          }}
        />
      )}

      {screen === 'playing' && (
        <Match3Screen
          save={save}
          mode={playMode}
          levelId={activeLevelId}
          preLevelCritterId={pendingPreLevelSession?.critterId ?? null}
          preLevelBoosters={pendingPreLevelSession?.selectedPreBoosters ?? null}
          preLevelSessionId={pendingPreLevelSession?.sessionId ?? null}
          onConsumePreBoosters={handleConsumePreBoosters}
          onExitHome={(earnedCoins?: number) => {
            soundEngine.playTap();
            setPendingPreLevelSession(null);
            if (earnedCoins && earnedCoins > 0) {
              setPendingCoinBurst(earnedCoins);
            }
            setScreen('home');
          }}
          onOpenSanctuary={() => {
            soundEngine.playTap();
            setPendingPreLevelSession(null);
            setScreen('sanctuary');
          }}
          onStartNextLevel={requestCampaignLevel}
          onReplayLevel={requestCampaignLevel}
          onToggleHighGraphics={() => {
            updateSave((prev) => ({...prev, highGraphics: !prev.highGraphics}));
          }}
          onUseBooster={handleUseBooster}
          onTriggerRewardBurst={triggerRewardBurst}
          onMatchEvent={handleMatchEvent}
          onLevelVictory={handleLevelVictory}
          onWinStreakReset={handleResetWinStreak}
          onEndlessFinished={handleEndlessFinished}
          onMarkCritterSkillTried={handleMarkCritterSkillTried}
          onEquipCritterAndTryNext={handleEquipCritterAndTryNext}
          onRegisterBackHandler={(fn) => {
            match3BackHandlerRef.current = fn;
          }}
        />
      )}
        </motion.div>
      </AnimatePresence>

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
          onClose={() => {
            setShowShopModal(false);
            setShopHighlightDecorId(null);
          }}
          onBuyBackground={handleBuyBackground}
          onEquipBackground={handleEquipBackground}
          onBuyAccessory={handleBuyAccessory}
          onEquipAccessory={handleEquipAccessory}
          onBuyDecor={handleBuyDecor}
          highlightDecorId={shopHighlightDecorId}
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

      {/* 5-Star Progressive Feature Onboarding Tours */}
      {(() => {
        const hasBlockingUi =
          isDemo ||
          showTitleScreen ||
          !save.hasCompletedOnboarding ||
          showAccountModal ||
          showQuestsModal ||
          showAchievementsModal ||
          showShopModal ||
          showChestModal ||
          showLoginStreakModal ||
          showCozyModal ||
          showMusicBoxModal ||
          showMusicPopover ||
          preLevelTargetId !== null;
        if (hasBlockingUi) return null;

        const lang = save.language;
        const seen = save.seenFeatureTours ?? [];
        const clearedCount = getClearedLevelCount(save.levels);
        const unlockedCount = Object.values(save.critters).filter((c) => c.unlocked).length;

        let activeTour: {id: string; steps: SpotlightStepSpec[]} | null = null;
        if (screen === 'home') {
          if (clearedCount === 0 && !seen.includes('tour_loft_intro')) {
            activeTour = {
              id: 'tour_loft_intro',
              steps: [
                {
                  targetTestId: 'music-box-btn',
                  title: t(lang, 'tourMusicTitle'),
                  body: t(lang, 'tourMusicBody'),
                },
                {
                  targetTestId: 'play-btn',
                  title: t(lang, 'tourPlayTitle'),
                  body: t(lang, 'tourPlayBody'),
                  allowTargetClick: true,
                },
              ],
            };
          } else if (clearedCount >= 1 && !seen.includes('tour_lv1_shop_decor')) {
            activeTour = {
              id: 'tour_lv1_shop_decor',
              steps: [
                {
                  targetTestId: 'shop-btn',
                  title: t(lang, 'tourShopTitle'),
                  body: t(lang, 'tourShopBody'),
                },
                {
                  targetTestId: 'decorate-btn',
                  title: t(lang, 'tourDecorTitle'),
                  body: t(lang, 'tourDecorBody'),
                },
              ],
            };
          } else if (clearedCount >= 2 && !seen.includes('tour_lv2_sanctuary')) {
            activeTour = {
              id: 'tour_lv2_sanctuary',
              steps: [
                {
                  targetTestId: 'sanctuary-btn',
                  title: t(lang, 'tourSanctuaryTitle'),
                  body: t(lang, 'tourSanctuaryBody'),
                  allowTargetClick: true,
                },
              ],
            };
          } else if (clearedCount >= 3 && !seen.includes('tour_lv3_quests_chest')) {
            activeTour = {
              id: 'tour_lv3_quests_chest',
              steps: [
                {
                  targetTestId: 'quests-btn',
                  title: t(lang, 'tourQuestsTitle'),
                  body: t(lang, 'tourQuestsBody'),
                },
                {
                  targetTestId: 'chest-btn',
                  title: t(lang, 'tourChestTitle'),
                  body: t(lang, 'tourChestBody'),
                },
              ],
            };
          } else if (clearedCount >= 5 && !seen.includes('tour_lv5_endless')) {
            const steps: SpotlightStepSpec[] = [
              {
                targetTestId: 'endless-btn',
                title: t(lang, 'tourEndlessTitle'),
                body: t(lang, 'tourEndlessBody'),
              },
            ];
            if (unlockedCount >= 2) {
              steps.push({
                targetTestId: 'loft-guests-btn',
                title: t(lang, 'tourGuestsTitle'),
                body: t(lang, 'tourGuestsBody'),
              });
            }
            activeTour = {id: 'tour_lv5_endless', steps};
          }
        } else if (screen === 'sanctuary') {
          if (!seen.includes('tour_wardrobe_inside')) {
            activeTour = {
              id: 'tour_wardrobe_inside',
              steps: [
                {
                  targetTestId: 'sanctuary-care-controls',
                  title: t(lang, 'tourSanctuaryCareTitle'),
                  body: t(lang, 'tourSanctuaryCareBody'),
                },
                {
                  targetTestId: 'sanctuary-tab-wardrobe',
                  title: t(lang, 'tourWardrobeTitle'),
                  body: t(lang, 'tourWardrobeBody'),
                  allowTargetClick: true,
                },
              ],
            };
          }
        }

        if (!activeTour) return null;
        const clampedIdx = Math.min(tourStepIdx, activeTour.steps.length - 1);
        const step = activeTour.steps[clampedIdx];
        const finishTour = () => {
          const finishedId = activeTour!.id;
          setTourStepIdx(0);
          updateSave((prev) => {
            const curSeen = prev.seenFeatureTours ?? [];
            if (curSeen.includes(finishedId)) return prev;
            return {...prev, seenFeatureTours: [...curSeen, finishedId]};
          });
        };

        return (
          <FeatureSpotlightOverlay
            language={lang}
            activeStep={step}
            stepIndex={clampedIdx}
            totalSteps={activeTour.steps.length}
            onNext={() => {
              if (clampedIdx < activeTour!.steps.length - 1) {
                setTourStepIdx(clampedIdx + 1);
              } else {
                finishTour();
              }
            }}
            onSkip={finishTour}
          />
        );
      })()}

      {/* Portrait Orientation Guard (Mobile Touch Landscape Only) */}
      <div
        data-testid="landscape-guard"
        className="landscape-mobile-guard fixed inset-0 z-[250] flex-col items-center justify-center cozy-wall-bg text-[var(--cozy-ink)] p-6 text-center gap-4 select-none"
      >
        <div className="cozy-card bg-[var(--cozy-modal-bg)] p-6 max-w-sm w-full flex flex-col items-center gap-3">
          <div className="w-16 h-16 rounded-2xl bg-[#FFF4CC] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] flex items-center justify-center">
            <Smartphone className="w-8 h-8 text-[#E87A3E] -rotate-90" strokeWidth={2.4} />
          </div>
          <h2 className="font-display text-xl font-bold text-[var(--cozy-ink)]">
            {t(save.language, 'rotateToPortraitTitle')}
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-[var(--cozy-ink-soft)] leading-relaxed">
            {t(save.language, 'rotateToPortraitDesc')}
          </p>
        </div>
      </div>
      {exitToastVisible && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[180] rounded-2xl bg-[#4A2E1B] text-[#FFFDF5] border-2 border-[#FFF8E7] shadow-[0_3px_0_#2D1C10] px-4 py-2 text-xs font-bold whitespace-nowrap pointer-events-none"
        >
          {t(save.language, 'pressBackAgainToExit')}
        </div>
      )}

      <AnimatePresence>
        {!showTitleScreen && !save.hasCompletedOnboarding && (
          <motion.div
            key="ftue-onboarding"
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.2}}
            className="fixed inset-0 z-[190] flex items-center justify-center bg-[rgba(45,28,16,0.55)] px-4 pt-[max(16px,env(safe-area-inset-top))] pb-[max(16px,env(safe-area-inset-bottom))]"
          >
            <motion.div
              initial={{opacity: 0, scale: 0.94, y: 12}}
              animate={{opacity: 1, scale: 1, y: 0}}
              exit={{opacity: 0, scale: 0.95, y: 8}}
              transition={{duration: 0.2, ease: 'easeOut'}}
              style={{willChange: 'transform, opacity'}}
              className="cozy-card w-full max-w-sm bg-[var(--cozy-modal-bg)] border-[3px] border-[var(--cozy-border)] text-[var(--cozy-ink)] p-5 sm:p-6 text-center space-y-4"
            >
              <div className="flex justify-center">
                <motion.div
                  animate={{rotate: [0, -6, 6, -4, 0], y: [0, -4, 0]}}
                  transition={{duration: 2.2, repeat: Infinity, ease: 'easeInOut'}}
                  style={{willChange: 'transform'}}
                  className="w-24 h-24 rounded-3xl bg-[var(--cozy-card-butter)] border-[2.5px] border-[var(--cozy-border)] shadow-[0_3px_0_var(--cozy-border)] flex items-center justify-center p-2.5"
                >
                  <img
                    src={sproutTitleImg}
                    alt={t(save.language, 'appName')}
                    className="w-full h-full object-contain pointer-events-none"
                  />
                </motion.div>
              </div>

              {onboardingStep === 1 ? (
                <>
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl font-bold text-[var(--cozy-ink)] leading-tight">
                      {t(save.language, 'onboardingStep1Title')}
                    </h2>
                    <p className="text-xs sm:text-sm font-bold text-[var(--cozy-ink-soft)]">
                      {t(save.language, 'onboardingStep1Sub')}
                    </p>
                  </div>

                  <input
                    type="text"
                    maxLength={20}
                    value={onboardingName}
                    onChange={(e) => setOnboardingName(e.target.value)}
                    placeholder={t(save.language, 'onboardingNamePlaceholder')}
                    aria-label={t(save.language, 'playerNameLabel')}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--cozy-card)] border-[2.5px] border-[var(--cozy-border)] px-3.5 py-2 text-sm font-bold text-[var(--cozy-ink)] placeholder:text-[var(--cozy-ink-soft)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--cozy-fox)]"
                  />

                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleSkipOnboarding}
                      className="cozy-btn min-h-[46px] px-4 bg-[var(--cozy-card)] text-[var(--cozy-ink-soft)] font-bold text-sm hover:bg-[var(--cozy-card-butter)] cursor-pointer"
                    >
                      {t(save.language, 'onboardingSkipBtn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTap();
                        setOnboardingStep(2);
                      }}
                      className="cozy-btn flex-1 min-h-[46px] bg-[#E87A3E] text-[#FFFDF5] font-bold text-sm hover:bg-[#D6692F] cursor-pointer"
                    >
                      {t(save.language, 'onboardingContinueBtn')}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl font-bold text-[var(--cozy-ink)] leading-tight">
                      {t(save.language, 'onboardingStep2Title')}
                    </h2>
                    <p className="text-xs sm:text-sm font-bold text-[var(--cozy-ink-soft)]">
                      {t(save.language, 'onboardingStep2Sub')}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleFinishOnboarding(true)}
                      className="cozy-btn w-full min-h-[48px] bg-[#E87A3E] text-[#FFFDF5] font-bold text-sm hover:bg-[#D6692F] cursor-pointer"
                    >
                      {t(save.language, 'onboardingPlayLevel1Btn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFinishOnboarding(false)}
                      className="cozy-btn w-full min-h-[44px] bg-[var(--cozy-card)] text-[var(--cozy-ink)] font-bold text-sm hover:bg-[var(--cozy-card-butter)] cursor-pointer"
                    >
                      {t(save.language, 'onboardingExploreLoftBtn')}
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {preLevelTargetId !== null && (
          <PreLevelModal
            save={save}
            level={getLevelById(preLevelTargetId)}
            onClose={() => setPreLevelTargetId(null)}
            onConfirm={handleConfirmPreLevel}
            onPurchasePreBooster={handlePurchasePreBooster}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showTitleScreen && (
          <motion.div
            key="auto-splash"
            data-testid="studio-splash"
            role="button"
            tabIndex={0}
            aria-label={t(save.language, 'studioName')}
            initial={{opacity: 1, scale: 1}}
            animate={
              splashExiting
                ? {opacity: 0, scale: 1.03}
                : {opacity: 1, scale: 1}
            }
            exit={{opacity: 0}}
            transition={{duration: 0.26, ease: 'easeOut'}}
            onClick={handleEnterFromTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleEnterFromTitle();
              }
            }}
            style={{
              willChange: 'opacity, transform',
              pointerEvents: splashExiting ? 'none' : 'auto',
            }}
            className="fixed inset-0 z-[200] flex flex-col items-center justify-center cozy-wall-bg text-[var(--cozy-ink)] px-6 pt-[max(32px,env(safe-area-inset-top))] pb-[max(36px,env(safe-area-inset-bottom))] select-none cursor-pointer"
          >
            <div className="flex flex-col items-center justify-center gap-5 text-center max-w-sm">
              {/* Tiny Desk Foundry Neo-Cozy Vector Logo */}
              <motion.div
                initial={{opacity: 0, scale: 0.9, y: 10}}
                animate={{opacity: 1, scale: 1, y: 0}}
                transition={{duration: 0.36, ease: 'easeOut'}}
                style={{willChange: 'transform, opacity'}}
                className="w-40 h-40 sm:w-44 sm:h-44 rounded-[32px] bg-[var(--cozy-card)] border-[3px] border-[var(--cozy-border)] shadow-[0_6px_0_var(--cozy-border)] flex items-center justify-center p-3.5"
              >
                <svg
                  viewBox="0 0 160 160"
                  className="w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  {/* Warm backdrop badge */}
                  <circle cx="80" cy="78" r="62" fill="#FFF4CC" stroke="#4A2E1B" strokeWidth="3.5" />
                  {/* Lamp warm light cone */}
                  <polygon
                    points="62,56 30,104 94,104"
                    fill="#FDE047"
                    opacity="0.34"
                    className="animate-foundry-lamp"
                  />
                  {/* Desk Lamp */}
                  <path
                    d="M36 106 L36 62 Q36 46 54 44 L66 44"
                    fill="none"
                    stroke="#4A2E1B"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  <rect x="28" y="102" width="20" height="7" rx="3.5" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="3" />
                  <path
                    d="M52 40 L76 40 L84 56 L46 56 Z"
                    fill="#E87A3E"
                    stroke="#4A2E1B"
                    strokeWidth="3.5"
                    strokeLinejoin="round"
                  />
                  <ellipse cx="65" cy="56" rx="10" ry="3.5" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2.5" />
                  {/* Potted Sprout on the Desk */}
                  <path
                    d="M96 86 L122 86 L118 106 L100 106 Z"
                    fill="#E8C59E"
                    stroke="#4A2E1B"
                    strokeWidth="3.5"
                    strokeLinejoin="round"
                  />
                  <rect x="94" y="81" width="30" height="7" rx="3" fill="#D5A876" stroke="#4A2E1B" strokeWidth="3" />
                  <path d="M109 81 Q109 64 111 56" stroke="#4A2E1B" strokeWidth="3.8" strokeLinecap="round" />
                  <path
                    d="M110 66 C122 52 136 56 132 68 C128 76 116 74 110 66 Z"
                    fill="#63C76A"
                    stroke="#4A2E1B"
                    strokeWidth="3.2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M109 68 C97 54 84 60 88 71 C92 78 103 75 109 68 Z"
                    fill="#4CAF50"
                    stroke="#4A2E1B"
                    strokeWidth="3.2"
                    strokeLinejoin="round"
                  />
                  {/* Tiny Wooden Desk */}
                  <rect x="20" y="106" width="120" height="12" rx="5" fill="#D5A876" stroke="#4A2E1B" strokeWidth="3.8" />
                  <rect x="30" y="118" width="10" height="22" rx="3" fill="#B9733C" stroke="#4A2E1B" strokeWidth="3.5" />
                  <rect x="120" y="118" width="10" height="22" rx="3" fill="#B9733C" stroke="#4A2E1B" strokeWidth="3.5" />
                  <rect x="52" y="118" width="56" height="8" rx="3" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="3" />
                </svg>
              </motion.div>

              <motion.div
                initial={{opacity: 0, y: 8}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.36, delay: 0.08, ease: 'easeOut'}}
                style={{willChange: 'transform, opacity'}}
                className="space-y-1"
              >
                <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[var(--cozy-ink-soft)]">
                  {t(save.language, 'studioPresents')}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wider text-[var(--cozy-ink)]">
                  {t(save.language, 'studioName')}
                </h1>
              </motion.div>

              <p className="text-xs font-bold text-[var(--cozy-ink-soft)] opacity-75">
                {t(save.language, 'tapToSkip')}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
