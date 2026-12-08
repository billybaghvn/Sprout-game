import React, {useEffect, useMemo, useState} from 'react';
import {
  Award,
  Calendar,
  Coins,
  Globe,
  Heart,
  Infinity as InfinityIcon,
  Map,
  Package,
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
import {CritterId, PlayerSaveData, ReactionType} from '../types/game';
import {soundEngine} from '../utils/audio';
import {getHighestCompletedLevel, getTodayKey, getTotalStars} from '../utils/storage';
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
  onOpenChest: () => void;
  onOpenLoginStreak: () => void;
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
  onOpenChest,
  onOpenLoginStreak,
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
  const [heartPopFor, setHeartPopFor] = useState<CritterId | null>(null);
  const [roommateReactions, setRoommateReactions] = useState<
    Partial<Record<CritterId, ReactionType>>
  >({});
  const [nappingCritter, setNappingCritter] = useState<CritterId | null>(null);

  const highestCleared = getHighestCompletedLevel(save);
  const nextLevelId = Math.min(12, highestCleared + 1);
  const nextLevel = getLevelById(nextLevelId);
  const totalStars = getTotalStars(save);

  const claimableQuests = save.dailyQuests.filter(
    (q) => !q.claimed && q.progress >= q.target
  ).length;
  const claimableAchievements = ACHIEVEMENTS.filter(
    (a) => !save.claimedAchievements.includes(a.id) && a.getProgress(save) >= a.target
  ).length;
  const canClaimLoginToday =
    save.loginRewardLastClaimDate !== getTodayKey() && save.loginRewardClaimedDay < 7;

  // Up to 2-3 unlocked roommates alongside the main companion
  const roommates = useMemo(() => {
    return CRITTERS.filter(
      (c) => c.id !== companion.id && save.critters[c.id]?.unlocked
    ).slice(0, 2);
  }, [companion.id, save.critters]);

  // Periodic gentle Zzz nap toggle on one of the roommates
  useEffect(() => {
    if (roommates.length === 0) return;
    const cycle = () => {
      const pick = roommates[Math.floor(Math.random() * roommates.length)];
      setNappingCritter((prev) => (prev ? null : pick.id));
    };
    const timer = window.setInterval(cycle, 5500);
    return () => window.clearInterval(timer);
  }, [roommates]);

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
    setHeartPopFor(companion.id);
    window.setTimeout(() => setHeartPopFor((p) => (p === companion.id ? null : p)), 950);

    if (chosen.type === 'sneeze') soundEngine.playCritterChirp('sneeze');
    else soundEngine.playSproutTap();

    onCompanionTapped();
  };

  const handleTapRoommate = (cid: CritterId) => {
    const critter = getCritterById(cid);
    const line = critter.reactions[0]?.quotes[lang]?.[0] ?? `${critter.name[lang]} ♥`;
    setNappingCritter((prev) => (prev === cid ? null : prev));
    setRoommateReactions((prev) => ({...prev, [cid]: 'bounce'}));
    setHeartPopFor(cid);
    setSpeech(line);
    soundEngine.playSproutTap();
    window.setTimeout(() => {
      setRoommateReactions((prev) => ({...prev, [cid]: 'idle'}));
      setHeartPopFor((p) => (p === cid ? null : p));
    }, 900);
  };

  useEffect(() => {
    if (reaction === 'idle') return;
    const timer = window.setTimeout(() => setReaction('idle'), 950);
    return () => window.clearTimeout(timer);
  }, [reaction]);

  useEffect(() => {
    if (!speech) return;
    const timer = window.setTimeout(() => setSpeech(null), 3000);
    return () => window.clearTimeout(timer);
  }, [speech]);

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden flex flex-col justify-between bg-[#FFF8E7] text-[#4A2E1B]">
      {/* Cozy 2D Vector Backdrop */}
      <CozyBackdrop
        variant={homeBg.themeVariant}
        showParticles={save.highGraphics && save.showAmbientParticles}
        particleColor={homeBg.particleColor}
        dimAmount={save.backgroundDim}
      />

      {/* Top HUD Bar */}
      <header
        className="relative z-20 w-full max-w-5xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2"
        style={{paddingTop: 'max(12px, env(safe-area-inset-top))'}}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#FFF4CC] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] flex items-center justify-center shrink-0">
            <svg viewBox="0 0 32 32" className="w-5 h-5" aria-hidden="true">
              <path d="M16 27V14" stroke="#4A2E1B" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M16 16C16 10 21 6 27 7C27 13 22 17 16 16Z" fill="#4CAF50" stroke="#4A2E1B" strokeWidth="2.4" strokeLinejoin="round" />
              <path d="M16 18C16 12 11 8 5 9C5 15 10 19 16 18Z" fill="#86EFAC" stroke="#4A2E1B" strokeWidth="2.4" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="leading-tight min-w-0">
            <h1 className="cozy-title-stroke text-lg sm:text-xl font-bold tracking-tight truncate">
              {t(lang, 'appName')}
            </h1>
            <div className="flex items-center gap-1.5 text-[11px] font-mono-num font-bold">
              <span className="inline-flex items-center gap-0.5 bg-[#FFF4CC] border-2 border-[#4A2E1B] rounded-lg px-1.5 py-0.5">
                <Star className="w-3 h-3 fill-[#FDE047] text-[#4A2E1B]" strokeWidth={2.2} />
                {totalStars}
              </span>
              <span className="inline-flex items-center gap-0.5 bg-[#FDE8E1] border-2 border-[#4A2E1B] rounded-lg px-1.5 py-0.5">
                <Coins className="w-3 h-3 text-[#E87A3E]" strokeWidth={2.5} />
                {save.dewCoins}
              </span>
              <span className="hidden xs:inline-flex items-center gap-0.5 bg-[#E4F5E1] border-2 border-[#4A2E1B] rounded-lg px-1.5 py-0.5">
                <Sparkles className="w-3 h-3 text-[#4CAF50]" strokeWidth={2.5} />
                {save.treats}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton language={lang} variant="compact" />
          <button
            type="button"
            onClick={onToggleLanguage}
            className="cozy-btn-sm min-h-[40px] px-2.5 bg-[#FFFDF5] text-xs font-bold text-[#4A2E1B] inline-flex items-center gap-1 hover:bg-[#FFF4CC] cursor-pointer"
          >
            <Globe className="w-4 h-4 text-[#E87A3E]" strokeWidth={2.5} />
            <span>{lang === 'vi' ? 'VI' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={t(lang, 'soundLabel')}
            className="cozy-btn-sm min-h-[40px] min-w-[40px] bg-[#FFFDF5] text-[#4A2E1B] flex items-center justify-center hover:bg-[#FFF4CC] cursor-pointer"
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
            className="cozy-btn-sm min-h-[40px] min-w-[40px] bg-[#E8C59E] text-[#4A2E1B] flex items-center justify-center hover:bg-[#D5A876] cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[#4A2E1B]" strokeWidth={2.6} />
          </button>
        </div>
      </header>

      {/* Center 65-70% Interactive Cozy Room */}
      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 flex items-center justify-between">
        {/* Left Compact Side Rail (Quests, 7-Day Login, Achievements) */}
        <div className="flex flex-col gap-2.5 z-20">
          <button
            type="button"
            onClick={onOpenQuests}
            title={t(lang, 'dailyQuests')}
            aria-label={t(lang, 'dailyQuests')}
            className="relative cozy-btn-sm w-12 h-12 bg-[#FFFDF5] hover:bg-[#E4F5E1] flex items-center justify-center cursor-pointer"
          >
            <Award className="w-5 h-5 text-[#4CAF50]" strokeWidth={2.5} />
            {claimableQuests > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#E85D4A] border-2 border-[#4A2E1B] text-[#FFFDF5] font-mono-num text-[10px] font-bold flex items-center justify-center">
                {claimableQuests}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenLoginStreak}
            title={t(lang, 'loginStreakTitle')}
            aria-label={t(lang, 'loginStreakTitle')}
            className="relative cozy-btn-sm w-12 h-12 bg-[#FFF4CC] hover:bg-[#FCE9A6] flex items-center justify-center cursor-pointer"
          >
            <Calendar className="w-5 h-5 text-[#E87A3E]" strokeWidth={2.5} />
            {canClaimLoginToday && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#E85D4A] border-2 border-[#4A2E1B]" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAchievements}
            title={t(lang, 'achievements')}
            aria-label={t(lang, 'achievements')}
            className="relative cozy-btn-sm w-12 h-12 bg-[#FFFDF5] hover:bg-[#FFF4CC] flex items-center justify-center cursor-pointer"
          >
            <Trophy className="w-5 h-5 text-[#E87A3E]" strokeWidth={2.5} />
            {claimableAchievements > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#E85D4A] border-2 border-[#4A2E1B] text-[#FFFDF5] font-mono-num text-[10px] font-bold flex items-center justify-center">
                {claimableAchievements}
              </span>
            )}
          </button>
        </div>

        {/* Interactive Living Room Stage */}
        <section className="flex-1 h-full flex flex-col items-center justify-center relative px-2">
          {/* Speech Bubble */}
          <div className="h-12 flex items-end justify-center mb-1 w-full max-w-xs z-20">
            <AnimatePresence mode="wait">
              {speech ? (
                <motion.div
                  key={speech}
                  initial={{opacity: 0, y: 8, scale: 0.92}}
                  animate={{opacity: 1, y: 0, scale: 1}}
                  exit={{opacity: 0, y: -6, scale: 0.94}}
                  transition={{duration: 0.16}}
                  className="rounded-2xl bg-[#FFFDF5] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] text-[#4A2E1B] px-3.5 py-1.5 text-xs sm:text-sm font-bold text-center"
                >
                  {speech}
                </motion.div>
              ) : (
                <motion.p
                  key="hint"
                  initial={{opacity: 0}}
                  animate={{opacity: 1}}
                  exit={{opacity: 0}}
                  className="text-[11px] font-bold text-[#4A2E1B] bg-[#FFF4CC]/95 border-2 border-[#4A2E1B] rounded-full px-3 py-0.5 text-center"
                >
                  {t(lang, 'roomHint')}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          {/* Room Floor Mat & Living Critters */}
          <div className="relative w-full max-w-md h-64 sm:h-72 flex items-end justify-center pb-5">
            {/* Cozy Woven Rug */}
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[88%] max-w-[340px] h-16 rounded-full bg-[#FFF4CC]/85 border-[3px] border-[#4A2E1B] shadow-[0_4px_0_#4A2E1B]/40 pointer-events-none" />
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[72%] max-w-[280px] h-10 rounded-full border-2 border-dashed border-[#E87A3E]/55 pointer-events-none" />

            {/* Left Roommate */}
            {roommates[0] && (
              <motion.div
                className="relative z-10 -mr-4 mb-2"
                animate={
                  save.highGraphics
                    ? {x: [-6, 8, -6], y: [0, -3, 0]}
                    : undefined
                }
                transition={{duration: 6.2, repeat: Infinity, ease: 'easeInOut'}}
              >
                {nappingCritter === roommates[0].id && (
                  <motion.span
                    animate={{opacity: [0.3, 1, 0.3], y: [0, -8, -14]}}
                    transition={{duration: 2.2, repeat: Infinity}}
                    className="absolute -top-4 right-1 font-display text-xs font-bold text-[#4A2E1B] bg-[#FFFDF5] border-2 border-[#4A2E1B] rounded-lg px-1.5 py-0.5 pointer-events-none"
                  >
                    Zzz
                  </motion.span>
                )}
                {heartPopFor === roommates[0].id && (
                  <motion.span
                    initial={{scale: 0.4, y: 0, opacity: 1}}
                    animate={{scale: 1.2, y: -26, opacity: 0}}
                    className="absolute -top-5 left-1/2 -translate-x-1/2 text-base pointer-events-none"
                  >
                    ❤️
                  </motion.span>
                )}
                <CritterPuppet
                  id={roommates[0].id}
                  reaction={roommateReactions[roommates[0].id] ?? 'idle'}
                  size={104}
                  onTap={() => handleTapRoommate(roommates[0].id)}
                />
              </motion.div>
            )}

            {/* Main Companion (Sprout) */}
            <motion.div
              className="relative z-20"
              animate={save.highGraphics ? {y: [0, -4, 0]} : undefined}
              transition={{duration: 3.4, repeat: Infinity, ease: 'easeInOut'}}
            >
              {heartPopFor === companion.id && (
                <motion.span
                  initial={{scale: 0.4, y: 0, opacity: 1}}
                  animate={{scale: 1.3, y: -32, opacity: 0}}
                  className="absolute -top-4 left-1/2 -translate-x-1/2 text-xl pointer-events-none"
                >
                  ❤️
                </motion.span>
              )}
              <CritterPuppet
                id={companion.id}
                reaction={reaction}
                accessoryId={companion.id === 'momo' ? save.equippedAccessoryId : 'none'}
                size={172}
                onTap={handleTapCompanion}
              />
            </motion.div>

            {/* Right Roommate */}
            {roommates[1] && (
              <motion.div
                className="relative z-10 -ml-4 mb-2"
                animate={
                  save.highGraphics
                    ? {x: [6, -8, 6], y: [0, -3, 0]}
                    : undefined
                }
                transition={{duration: 7.0, repeat: Infinity, ease: 'easeInOut'}}
              >
                {nappingCritter === roommates[1].id && (
                  <motion.span
                    animate={{opacity: [0.3, 1, 0.3], y: [0, -8, -14]}}
                    transition={{duration: 2.2, repeat: Infinity}}
                    className="absolute -top-4 left-1 font-display text-xs font-bold text-[#4A2E1B] bg-[#FFFDF5] border-2 border-[#4A2E1B] rounded-lg px-1.5 py-0.5 pointer-events-none"
                  >
                    Zzz
                  </motion.span>
                )}
                {heartPopFor === roommates[1].id && (
                  <motion.span
                    initial={{scale: 0.4, y: 0, opacity: 1}}
                    animate={{scale: 1.2, y: -26, opacity: 0}}
                    className="absolute -top-5 left-1/2 -translate-x-1/2 text-base pointer-events-none"
                  >
                    ❤️
                  </motion.span>
                )}
                <CritterPuppet
                  id={roommates[1].id}
                  reaction={roommateReactions[roommates[1].id] ?? 'idle'}
                  size={104}
                  onTap={() => handleTapRoommate(roommates[1].id)}
                />
              </motion.div>
            )}
          </div>

          {/* Companion Nameplate */}
          <div className="inline-flex items-center gap-2 bg-[#FFFDF5] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] rounded-2xl px-4 py-1.5">
            <span className="font-display text-base sm:text-lg font-bold text-[#4A2E1B]">
              {companion.name[lang]}
            </span>
            <span className="text-xs font-bold text-[#755038]">
              · {t(lang, 'bondLevel')}{' '}
              <span className="font-mono-num text-[#E87A3E]">{bond.level}</span>
            </span>
          </div>
        </section>

        {/* Right Compact Side Rail (Acorn Chest, Level Map, Endless) */}
        <div className="flex flex-col gap-2.5 z-20">
          <button
            type="button"
            onClick={onOpenChest}
            title={t(lang, 'acornChestTitle')}
            aria-label={t(lang, 'acornChestTitle')}
            className="relative cozy-btn-sm w-12 h-12 bg-[#FFF4CC] hover:bg-[#FCE9A6] flex items-center justify-center cursor-pointer"
          >
            <Package className="w-5 h-5 text-[#E87A3E]" strokeWidth={2.5} />
            {save.chestsReady > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#4CAF50] border-2 border-[#4A2E1B] text-[#FFFDF5] font-mono-num text-[10px] font-bold flex items-center justify-center">
                {save.chestsReady}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenLevels}
            title={t(lang, 'levelsMap')}
            aria-label={t(lang, 'levelsMap')}
            className="cozy-btn-sm w-12 h-12 bg-[#E1F2FE] hover:bg-[#CBE7FB] flex items-center justify-center cursor-pointer"
          >
            <Map className="w-5 h-5 text-[#4A2E1B]" strokeWidth={2.5} />
          </button>

          <button
            type="button"
            onClick={onPlayEndless}
            title={t(lang, 'endlessMode')}
            aria-label={t(lang, 'endlessMode')}
            className="cozy-btn-sm w-12 h-12 bg-[#E4F5E1] hover:bg-[#D1EDD0] flex items-center justify-center cursor-pointer"
          >
            <InfinityIcon className="w-5 h-5 text-[#4CAF50]" strokeWidth={2.6} />
          </button>
        </div>
      </main>

      {/* Bottom Dock: Sanctuary + Hero PLAY CTA + Shop/Wardrobe */}
      <footer
        className="relative z-20 mx-auto w-full max-w-[min(100vw,36rem)] box-border flex items-stretch gap-2"
        style={{
          padding: '0 12px calc(18px + env(safe-area-inset-bottom, 16px)) 12px',
        }}
      >
        <button
          type="button"
          onClick={onOpenSanctuary}
          title={t(lang, 'sanctuary')}
          aria-label={t(lang, 'sanctuary')}
          style={{flex: '0 0 74px'}}
          className="cozy-btn min-h-[60px] bg-[#FDE8E1] hover:bg-[#FBD7CB] flex flex-col items-center justify-center px-1.5 py-1.5 cursor-pointer"
        >
          <Heart className="w-5 h-5 fill-[#F48B82] text-[#4A2E1B] shrink-0" strokeWidth={2.4} />
          <span className="text-[11px] leading-tight font-bold text-[#4A2E1B] mt-1 whitespace-nowrap">
            {t(lang, 'sanctuary')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onPlayNextLevel(nextLevelId)}
          className="cozy-btn flex-1 min-w-0 min-h-[64px] bg-[#E87A3E] text-[#FFFDF5] px-3.5 py-2.5 hover:bg-[#D6692F] flex items-center justify-between gap-2 cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0 text-left">
            <div className="w-10 h-10 rounded-xl bg-[#FFFDF5] border-2 border-[#4A2E1B] text-[#E87A3E] flex items-center justify-center shrink-0">
              <Play className="w-5 h-5 fill-current" strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <div className="font-display text-base sm:text-lg font-bold leading-tight truncate">
                {nextLevel.isTutorial
                  ? `${t(lang, 'startTutorial')} ${nextLevelId}/3`
                  : `${t(lang, 'playLevel')} ${nextLevelId}`}
              </div>
              <div className="text-[11px] font-bold text-[#FFF8E7] truncate">
                {nextLevel.title[lang]}
              </div>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenShop}
          title={t(lang, 'shop')}
          aria-label={t(lang, 'shop')}
          style={{flex: '0 0 74px'}}
          className="cozy-btn min-h-[60px] bg-[#FFF4CC] hover:bg-[#FCE9A6] flex flex-col items-center justify-center px-1.5 py-1.5 cursor-pointer"
        >
          <ShoppingBag className="w-5 h-5 text-[#E87A3E] shrink-0" strokeWidth={2.5} />
          <span className="text-[11px] leading-tight font-bold text-[#4A2E1B] mt-1 whitespace-nowrap">
            {t(lang, 'shop')}
          </span>
        </button>
      </footer>
    </div>
  );
};
