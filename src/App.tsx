import {useCallback, useEffect, useState} from 'react';
import {AccountModal} from './components/AccountModal';
import {AchievementsModal} from './components/AchievementsModal';
import {DailyQuestsModal} from './components/DailyQuestsModal';
import {HomeScreen} from './components/HomeScreen';
import {LevelSelectScreen} from './components/LevelSelectScreen';
import {Match3Screen} from './components/Match3Screen';
import {OfflineIndicator} from './components/PWAInstallButton';
import {SanctuaryScreen} from './components/SanctuaryScreen';
import {ShopModal} from './components/ShopModal';
import {getBondLevelFromXp} from './data/creatures';
import {ACHIEVEMENTS} from './data/shopAndAchievements';
import {
  AchievementId,
  BackgroundId,
  CritterId,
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
  loadSaveFromLocalStorage,
  persistSaveToLocalStorage,
} from './utils/storage';

export default function App() {
  const [save, setSave] = useState<PlayerSaveData>(() => loadSaveFromLocalStorage());
  const [screen, setScreen] = useState<GameScreen>('home');
  const [playMode, setPlayMode] = useState<PlayMode>('campaign');
  const [activeLevelId, setActiveLevelId] = useState<number>(1);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showQuestsModal, setShowQuestsModal] = useState(false);
  const [showAchievementsModal, setShowAchievementsModal] = useState(false);
  const [showShopModal, setShowShopModal] = useState(false);

  useEffect(() => {
    soundEngine.soundEnabled = save.soundEnabled;
    soundEngine.hapticsEnabled = save.hapticsEnabled;
    document.documentElement.lang = save.language;
    persistSaveToLocalStorage(save);
  }, [save]);

  const updateSave = useCallback((updater: (prev: PlayerSaveData) => PlayerSaveData) => {
    setSave((prev) => updater(prev));
  }, []);

  const incrementCareQuest = (prev: PlayerSaveData): PlayerSaveData => ({
    ...prev,
    dailyQuests: prev.dailyQuests.map((q) =>
      q.type === 'careCritter' ? {...q, progress: Math.min(q.target, q.progress + 1)} : q
    ),
  });

  const handleHomeCompanionTap = useCallback(() => {
    updateSave((prev) => {
      const id = prev.activeCompanionId;
      const cur = prev.critters[id];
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
  }, [updateSave]);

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

      const candidate: PlayerSaveData = {
        ...save,
        treats: save.treats + result.treatsEarned,
        dewCoins: save.dewCoins + result.coinsEarned,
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
    (questId: string) => {
      soundEngine.playSpecialCreate();
      updateSave((prev) => {
        const target = prev.dailyQuests.find((q) => q.id === questId);
        if (!target || target.claimed || target.progress < target.target) return prev;
        return {
          ...prev,
          treats: prev.treats + target.rewardTreats,
          dewCoins: prev.dewCoins + target.rewardCoins,
          dailyQuests: prev.dailyQuests.map((q) =>
            q.id === questId ? {...q, claimed: true} : q
          ),
        };
      });
    },
    [updateSave]
  );

  const handleClaimAchievement = useCallback(
    (achId: AchievementId) => {
      const def = ACHIEVEMENTS.find((a) => a.id === achId);
      if (!def) return;
      soundEngine.playVictory();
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
    [updateSave]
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

  return (
    <div className="min-h-[100dvh] w-full bg-[#FFF8E7] text-[#4A2E1B]">
      {screen === 'home' && (
        <HomeScreen
          save={save}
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
          onOpenAchievements={() => {
            soundEngine.playTap();
            setShowAchievementsModal(true);
          }}
          onOpenShop={() => {
            soundEngine.playTap();
            setShowShopModal(true);
          }}
          onOpenAccount={() => {
            soundEngine.playTap();
            setShowAccountModal(true);
          }}
          onToggleLanguage={() => {
            soundEngine.playTap();
            updateSave((prev) => ({
              ...prev,
              language: prev.language === 'vi' ? 'en' : 'vi',
            }));
          }}
          onToggleSound={() => {
            updateSave((prev) => ({...prev, soundEnabled: !prev.soundEnabled}));
          }}
          onCompanionTapped={handleHomeCompanionTap}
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
        />
      )}

      {screen === 'playing' && (
        <Match3Screen
          save={save}
          mode={playMode}
          levelId={activeLevelId}
          onExitHome={() => {
            soundEngine.playTap();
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
          onClaimQuest={handleClaimQuest}
          onMatchEvent={handleMatchEvent}
          onLevelVictory={handleLevelVictory}
          onEndlessFinished={handleEndlessFinished}
        />
      )}

      {showQuestsModal && (
        <DailyQuestsModal
          language={save.language}
          quests={save.dailyQuests}
          onClaim={handleClaimQuest}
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
          onUpdateBgTuning={(patch) => updateSave((prev) => ({...prev, ...patch}))}
          onHatchEgg={handleHatchEgg}
        />
      )}

      {showAccountModal && (
        <AccountModal
          save={save}
          onClose={() => setShowAccountModal(false)}
          onUpdateSettings={(patch) => updateSave((prev) => ({...prev, ...patch}))}
          onExportBackup={handleExportBackup}
          onRestoreBackup={handleRestoreBackup}
        />
      )}

      <OfflineIndicator language={save.language} />
    </div>
  );
}
