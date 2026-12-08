import React, {useEffect, useState} from 'react';
import {
  Award,
  Coins,
  Globe,
  Heart,
  Infinity as InfinityIcon,
  Map,
  Play,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {CRITTERS, getBondProgress, getCritterById} from '../data/creatures';
import {t} from '../data/i18n';
import {getLevelById} from '../data/levels';
import {ACHIEVEMENTS, getBackgroundById} from '../data/shopAndAchievements';
import {PlayerSaveData, ReactionType} from '../types/game';
import {soundEngine} from '../utils/audio';
import {getHighestCompletedLevel, getTotalStars} from '../utils/storage';
import {CozyBackdrop} from './CozyBackdrop';
import {CritterPuppet} from './CritterPuppet';
import {PWAInstallButton} from './PWAInstallButton';

interface HomeScreenProps {
  save: PlayerSaveData;
  onPlayNextLevel: (levelId: number) => void;
  onPlayEndless: () => void;
  onOpenSanctuary: () => void;
  onOpenLevels: () => void;
  onOpenQuests: () => void;
  onOpenAchievements: () => void;
  onOpenShop: () => void;
  onOpenAccount: () => void;
  onToggleLanguage: () => void;
  onToggleSound: () => void;
  onCompanionTapped: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  save,
  onPlayNextLevel,
  onPlayEndless,
  onOpenSanctuary,
  onOpenLevels,
  onOpenQuests,
  onOpenAchievements,
  onOpenShop,
  onOpenAccount,
  onToggleLanguage,
  onToggleSound,
  onCompanionTapped,
}) => {
  const lang = save.language;
  const companion = getCritterById(save.activeCompanionId);
  const companionProgress = save.critters[companion.id];
  const bond = getBondProgress(companionProgress.bondXp);
  const homeBg = getBackgroundById(save.homeBackgroundId);

  const [reaction, setReaction] = useState<ReactionType>('idle');
  const [speech, setSpeech] = useState<string | null>(null);

  const highestCleared = getHighestCompletedLevel(save);
  const nextLevelId = Math.min(12, highestCleared + 1);
  const nextLevel = getLevelById(nextLevelId);
  const totalStars = getTotalStars(save);
  const unlockedCount = CRITTERS.filter((c) => save.critters[c.id]?.unlocked).length;
  const claimableQuests = save.dailyQuests.filter(
    (q) => !q.claimed && q.progress >= q.target
  ).length;
  const claimableAchievements = ACHIEVEMENTS.filter(
    (a) => !save.claimedAchievements.includes(a.id) && a.getProgress(save) >= a.target
  ).length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPlayNextLevel(nextLevelId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nextLevelId, onPlayNextLevel]);

  const handleTapCompanion = () => {
    const unlockedReactions = companion.reactions.filter(
      (r) => r.unlockBondLevel <= companionProgress.bondLevel
    );
    const chosen = unlockedReactions[Math.floor(Math.random() * unlockedReactions.length)];
    const quotes = chosen.quotes[lang];
    const line = quotes[Math.floor(Math.random() * quotes.length)];

    setReaction(chosen.type);
    setSpeech(line);
    if (chosen.type === 'giggle') soundEngine.playCritterChirp('giggle');
    else if (chosen.type === 'sneeze') soundEngine.playCritterChirp('sneeze');
    else soundEngine.playCritterChirp('happy');

    onCompanionTapped();
  };

  useEffect(() => {
    if (reaction === 'idle') return;
    const timer = window.setTimeout(() => setReaction('idle'), 950);
    return () => window.clearTimeout(timer);
  }, [reaction]);

  useEffect(() => {
    if (!speech) return;
    const timer = window.setTimeout(() => setSpeech(null), 3200);
    return () => window.clearTimeout(timer);
  }, [speech]);

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden flex flex-col bg-[#FFF8E7] text-[#4A2E1B]">
      {/* Cozy 2D Vector Backdrop */}
      <CozyBackdrop
        variant={homeBg.themeVariant}
        showParticles={save.highGraphics && save.showAmbientParticles}
        particleColor={homeBg.particleColor}
        dimAmount={save.backgroundDim}
      />

      {/* Wooden Top Utility Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-safe pt-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#FFF4CC] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] flex items-center justify-center shrink-0">
            <svg viewBox="0 0 32 32" className="w-6 h-6" aria-hidden="true">
              <path d="M16 27V14" stroke="#4A2E1B" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M16 16C16 10 21 6 27 7C27 13 22 17 16 16Z" fill="#4CAF50" stroke="#4A2E1B" strokeWidth="2.4" strokeLinejoin="round" />
              <path d="M16 18C16 12 11 8 5 9C5 15 10 19 16 18Z" fill="#86EFAC" stroke="#4A2E1B" strokeWidth="2.4" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="leading-tight min-w-0">
            <h1 className="cozy-title-stroke text-xl sm:text-2xl font-bold tracking-tight truncate">
              {t(lang, 'appName')}
            </h1>
            <p className="text-[11px] font-bold text-[#4A2E1B] bg-[#FFF4CC] border-2 border-[#4A2E1B] rounded-lg px-2 py-0.5 inline-block truncate">
              {t(lang, 'appSubtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <PWAInstallButton language={lang} variant="compact" />
          <button
            type="button"
            onClick={onToggleLanguage}
            className="cozy-btn-sm min-h-[42px] px-3 bg-[#FFFDF5] text-xs font-bold text-[#4A2E1B] inline-flex items-center gap-1.5 hover:bg-[#FFF4CC] whitespace-nowrap cursor-pointer"
          >
            <Globe className="w-4 h-4 text-[#E87A3E]" strokeWidth={2.5} />
            <span>{lang === 'vi' ? 'VI' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={t(lang, 'soundLabel')}
            className="cozy-btn-sm min-h-[42px] min-w-[42px] bg-[#FFFDF5] text-[#4A2E1B] flex items-center justify-center hover:bg-[#FFF4CC] cursor-pointer"
          >
            {save.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#4CAF50]" strokeWidth={2.6} />
            ) : (
              <VolumeX className="w-4 h-4 text-[#755038]" strokeWidth={2.6} />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAccount}
            aria-label={t(lang, 'accountBackup')}
            className="cozy-btn-sm min-h-[42px] min-w-[42px] sm:px-3.5 bg-[#E8C59E] text-[#4A2E1B] inline-flex items-center justify-center gap-1.5 hover:bg-[#D5A876] cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[#4A2E1B]" strokeWidth={2.6} />
            <span className="hidden sm:inline text-xs font-bold whitespace-nowrap">
              {t(lang, 'accountBackup')}
            </span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 pb-safe flex flex-col lg:grid lg:grid-cols-12 lg:items-center gap-6">
        {/* Hero Interactive Companion */}
        <section className="flex-1 lg:col-span-7 flex flex-col items-center justify-center text-center relative py-2">
          {/* Stats Pill Strip */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm font-bold mb-3">
            <span className="inline-flex items-center gap-1 font-mono-num bg-[#FFF4CC] border-[2.5px] border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] rounded-xl px-2.5 py-1">
              <Star className="w-4 h-4 fill-[#FDE047] text-[#4A2E1B]" strokeWidth={2.2} />
              {totalStars}
            </span>
            <span className="inline-flex items-center gap-1 font-mono-num bg-[#FDE8E1] border-[2.5px] border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] rounded-xl px-2.5 py-1">
              <Coins className="w-4 h-4 text-[#E87A3E]" strokeWidth={2.5} />
              {save.dewCoins}
            </span>
            <span className="inline-flex items-center gap-1 font-mono-num bg-[#E4F5E1] border-[2.5px] border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] rounded-xl px-2.5 py-1">
              <Sparkles className="w-4 h-4 text-[#4CAF50]" strokeWidth={2.5} />
              {save.treats} {t(lang, 'treatsCount')}
            </span>
            <span className="font-mono-num bg-[#FFFDF5] border-[2.5px] border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] rounded-xl px-2.5 py-1">
              {unlockedCount}/{CRITTERS.length} {t(lang, 'unlockedCritters')}
            </span>
          </div>

          {/* Speech Bubble */}
          <div className="h-14 flex items-end justify-center mb-1 w-full max-w-xs">
            <AnimatePresence mode="wait">
              {speech ? (
                <motion.div
                  key={speech}
                  initial={{opacity: 0, y: 8, scale: 0.92}}
                  animate={{opacity: 1, y: 0, scale: 1}}
                  exit={{opacity: 0, y: -6, scale: 0.94}}
                  transition={{duration: 0.16}}
                  className="relative rounded-2xl bg-[#FFFDF5] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] text-[#4A2E1B] px-4 py-2 text-xs sm:text-sm font-bold"
                >
                  {speech}
                </motion.div>
              ) : (
                <motion.p
                  key="hint"
                  initial={{opacity: 0}}
                  animate={{opacity: 1}}
                  exit={{opacity: 0}}
                  className="text-xs font-bold text-[#4A2E1B] bg-[#FFF4CC] border-2 border-[#4A2E1B] rounded-full px-3.5 py-1"
                >
                  {t(lang, 'tapCompanionHint')}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          {/* Interactive Sprout / Critter Puppet */}
          <div className="relative my-1">
            <CritterPuppet
              id={companion.id}
              reaction={reaction}
              size={215}
              onTap={handleTapCompanion}
            />
          </div>

          <div className="mt-2 inline-flex flex-col items-center bg-[#FFFDF5] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] rounded-2xl px-5 py-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#4A2E1B]">
              {companion.name[lang]}
            </h2>
            <p className="text-xs sm:text-sm font-bold text-[#755038]">
              {companion.title[lang]} · {t(lang, 'bondLevel')}{' '}
              <span className="font-mono-num text-[#E87A3E]">{bond.level}</span>
            </p>
          </div>
        </section>

        {/* Action Console */}
        <section className="lg:col-span-5 w-full max-w-md mx-auto lg:max-w-none space-y-3 pb-2">
          {/* Active Companion Skill Preview */}
          <div className="hidden sm:block cozy-card bg-[#FFFDF5] p-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-[#755038]">
              <span>{t(lang, 'skillLabel')}</span>
              <span className="text-[#E87A3E]">{companion.skill.name[lang]}</span>
            </div>
            <p className="text-xs font-semibold text-[#4A2E1B] leading-relaxed">
              {companion.skill.description[lang]}
            </p>
          </div>

          {/* Primary Play CTA */}
          <button
            type="button"
            onClick={() => onPlayNextLevel(nextLevelId)}
            className="cozy-btn w-full min-h-[60px] bg-[#E87A3E] text-[#FFFDF5] px-5 py-3.5 hover:bg-[#D6692F] flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0 text-left">
              <div className="w-10 h-10 rounded-xl bg-[#FFFDF5] border-2 border-[#4A2E1B] text-[#E87A3E] flex items-center justify-center shrink-0">
                <Play className="w-5 h-5 fill-current" strokeWidth={2.5} />
              </div>
              <div className="min-w-0">
                <div className="font-display text-lg font-bold leading-tight truncate">
                  {nextLevel.isTutorial
                    ? `${t(lang, 'startTutorial')} ${nextLevelId}/3`
                    : `${t(lang, 'playLevel')} ${nextLevelId}`}
                </div>
                <div className="text-xs font-bold text-[#FFF8E7] truncate">
                  {nextLevel.title[lang]}
                </div>
              </div>
            </div>
            <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-lg bg-[#FFFDF5] text-[#4A2E1B] border-2 border-[#4A2E1B] shrink-0">
              Lv.{nextLevelId}
            </span>
          </button>

          {/* Primary Destinations (Sanctuary + Endless) */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenSanctuary}
              className="cozy-btn min-h-[58px] bg-[#FDE8E1] px-3.5 py-3 text-left hover:bg-[#FBD7CB] flex items-center gap-2.5 cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-[#FFFDF5] border-2 border-[#4A2E1B] text-[#E85D4A] flex items-center justify-center shrink-0">
                <Heart className="w-5 h-5 fill-[#F48B82]" strokeWidth={2.5} />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#4A2E1B] truncate">
                  {t(lang, 'sanctuary')}
                </div>
                <div className="text-[11px] font-bold text-[#755038] font-mono-num">
                  {unlockedCount}/{CRITTERS.length}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onPlayEndless}
              className="cozy-btn min-h-[58px] bg-[#E4F5E1] px-3.5 py-3 text-left hover:bg-[#D1EDD0] flex items-center gap-2.5 cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-[#FFFDF5] border-2 border-[#4A2E1B] text-[#4CAF50] flex items-center justify-center shrink-0">
                <InfinityIcon className="w-5 h-5" strokeWidth={2.6} />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#4A2E1B] truncate">
                  {t(lang, 'endlessMode')}
                </div>
                <div className="text-[11px] font-bold text-[#755038] font-mono-num truncate">
                  {save.endlessBestScore > 0 ? save.endlessBestScore.toLocaleString() : '—'}
                </div>
              </div>
            </button>
          </div>

          {/* Feature Hub Row */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenShop}
              className="cozy-btn min-h-[52px] bg-[#FFF4CC] px-3.5 py-2.5 text-left hover:bg-[#FCE9A6] flex items-center gap-2.5 cursor-pointer"
            >
              <ShoppingBag className="w-4.5 h-4.5 text-[#E87A3E] shrink-0" strokeWidth={2.6} />
              <span className="text-xs sm:text-sm font-bold text-[#4A2E1B] truncate">
                {t(lang, 'shop')}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenAchievements}
              className="cozy-btn min-h-[52px] bg-[#FFFDF5] px-3.5 py-2.5 text-left hover:bg-[#FFF4CC] flex items-center gap-2.5 cursor-pointer"
            >
              <Trophy className="w-4.5 h-4.5 text-[#E87A3E] shrink-0" strokeWidth={2.6} />
              <span className="text-xs sm:text-sm font-bold text-[#4A2E1B] truncate">
                {t(lang, 'achievements')}
              </span>
              {claimableAchievements > 0 && (
                <span className="ml-auto font-mono-num text-[11px] font-bold bg-[#E87A3E] text-[#FFFDF5] border-2 border-[#4A2E1B] px-1.5 py-0.5 rounded-md shrink-0">
                  +{claimableAchievements}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenQuests}
              className="cozy-btn min-h-[52px] bg-[#FFFDF5] px-3.5 py-2.5 text-left hover:bg-[#E4F5E1] flex items-center gap-2.5 cursor-pointer"
            >
              <Award className="w-4.5 h-4.5 text-[#4CAF50] shrink-0" strokeWidth={2.6} />
              <span className="text-xs sm:text-sm font-bold text-[#4A2E1B] truncate">
                {t(lang, 'dailyQuests')}
              </span>
              {claimableQuests > 0 && (
                <span className="ml-auto font-mono-num text-[11px] font-bold bg-[#4CAF50] text-[#FFFDF5] border-2 border-[#4A2E1B] px-1.5 py-0.5 rounded-md shrink-0">
                  +{claimableQuests}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenLevels}
              className="cozy-btn min-h-[52px] bg-[#E1F2FE] px-3.5 py-2.5 text-left hover:bg-[#CBE7FB] flex items-center gap-2.5 cursor-pointer"
            >
              <Map className="w-4.5 h-4.5 text-[#4A2E1B] shrink-0" strokeWidth={2.6} />
              <span className="text-xs sm:text-sm font-bold text-[#4A2E1B] truncate">
                {t(lang, 'levelsMap')}
              </span>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
