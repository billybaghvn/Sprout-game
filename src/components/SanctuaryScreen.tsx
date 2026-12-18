import React, {useEffect, useState} from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  Cookie,
  Eye,
  EyeOff,
  Heart,
  Home,
  Lock,
  Moon,
  Shirt,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {CRITTERS, getBondProgress, getCritterById} from '../data/creatures';
import {t} from '../data/i18n';
import {CritterId, PlayerSaveData, ReactionType} from '../types/game';
import {soundEngine} from '../utils/audio';
import {
  getEffectiveLobbyCritters,
  getEquippedOutfitId,
  getOutfitById,
  getOutfitsForCritter,
  getTotalStars,
  isOutfitUnlocked,
} from '../utils/storage';
import {CozyBackdrop} from './CozyBackdrop';
import {CritterPuppet} from './CritterPuppet';
import {GemIcon} from './GemTile';

interface SanctuaryScreenProps {
  save: PlayerSaveData;
  onBack: () => void;
  onOpenShop: () => void;
  onPetCritter: (id: CritterId) => {leveledUp: boolean; newLevel: number};
  onFeedCritter: (id: CritterId) => {success: boolean; leveledUp: boolean; newLevel: number};
  onSelectHomeCompanion: (id: CritterId) => void;
  onToggleLobbyCritter?: (id: CritterId) => {added: boolean; limitReached?: boolean; isMain?: boolean};
  onUnlockOutfit: (
    critterId: CritterId,
    outfitId: string
  ) => {success: boolean; reason?: 'coins' | 'stars'};
  onEquipOutfit: (critterId: CritterId, outfitId: string) => void;
}

const CRITTER_STAGE_THEME: Record<
  CritterId,
  {
    bgLight: string;
    bgDark: string;
    pedestalLight: string;
    pedestalDark: string;
    accent: string;
  }
> = {
  momo: {
    bgLight: '#FFF4CC',
    bgDark: '#362B1E',
    pedestalLight: '#F5D8A0',
    pedestalDark: '#4D3B27',
    accent: '#E87A3E',
  },
  pip: {
    bgLight: '#E4F5E1',
    bgDark: '#1F3326',
    pedestalLight: '#C8E8C0',
    pedestalDark: '#2A4733',
    accent: '#4CAF50',
  },
  bubu: {
    bgLight: '#FFF4CC',
    bgDark: '#352A1D',
    pedestalLight: '#F5E0A0',
    pedestalDark: '#4B3A26',
    accent: '#C58547',
  },
  kiko: {
    bgLight: '#E1F2FE',
    bgDark: '#1D2F38',
    pedestalLight: '#C0E8F0',
    pedestalDark: '#27404D',
    accent: '#3BA99C',
  },
  lumi: {
    bgLight: '#E8E0FE',
    bgDark: '#29223B',
    pedestalLight: '#D8D0F0',
    pedestalDark: '#3B3054',
    accent: '#7A68A6',
  },
  sora: {
    bgLight: '#FDE8E1',
    bgDark: '#382522',
    pedestalLight: '#F5D0C8',
    pedestalDark: '#4F342F',
    accent: '#D8A27A',
  },
  puff: {
    bgLight: '#FCE7F3',
    bgDark: '#382231',
    pedestalLight: '#F5D0D8',
    pedestalDark: '#4F3044',
    accent: '#EC4899',
  },
  toto: {
    bgLight: '#FFF4CC',
    bgDark: '#36291D',
    pedestalLight: '#F5D8A0',
    pedestalDark: '#4B3826',
    accent: '#D48A3B',
  },
};

export const SanctuaryScreen: React.FC<SanctuaryScreenProps> = ({
  save,
  onBack,
  onOpenShop,
  onPetCritter,
  onFeedCritter,
  onSelectHomeCompanion,
  onToggleLobbyCritter,
  onUnlockOutfit,
  onEquipOutfit,
}) => {
  const lang = save.language;
  const [selectedId, setSelectedId] = useState<CritterId>(save.activeCompanionId);
  const [drawerTab, setDrawerTab] = useState<'critters' | 'wardrobe'>('critters');
  const [stagePreviewTheme, setStagePreviewTheme] = useState<'light' | 'dark'>(
    save.theme ?? 'light'
  );
  const [previewOutfitId, setPreviewOutfitId] = useState<string>(() =>
    getEquippedOutfitId(save, save.activeCompanionId)
  );
  const [reaction, setReaction] = useState<ReactionType>('idle');
  const [speech, setSpeech] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const selectedConfig = getCritterById(selectedId);
  const selectedProg = save.critters[selectedId];
  const bond = getBondProgress(selectedProg.bondXp);
  const isHomeCompanion = save.activeCompanionId === selectedId;
  const stageTheme = CRITTER_STAGE_THEME[selectedId];
  const totalStars = getTotalStars(save);
  const lobbyCritterIds = getEffectiveLobbyCritters(save);
  const isInLobby = lobbyCritterIds.includes(selectedId);

  const equippedOutfitId = getEquippedOutfitId(save, selectedId);
  const critterOutfits = getOutfitsForCritter(selectedId);
  const previewOutfitDef =
    critterOutfits.find((o) => o.id === previewOutfitId) ?? critterOutfits[0];
  const previewUnlocked = isOutfitUnlocked(save, previewOutfitDef.id);
  const isPreviewDifferent = previewOutfitDef.id !== equippedOutfitId;

  useEffect(() => {
    setStagePreviewTheme(save.theme ?? 'light');
  }, [save.theme]);

  useEffect(() => {
    setReaction('idle');
    setSpeech(null);
    setNotice(null);
    setPreviewOutfitId(getEquippedOutfitId(save, selectedId));
  }, [selectedId]);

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

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const triggerReaction = (forcedType?: ReactionType) => {
    if (!selectedProg.unlocked) return;
    const unlockedReactions = selectedConfig.reactions.filter(
      (r) => r.unlockBondLevel <= selectedProg.bondLevel
    );
    const chosen =
      (forcedType && unlockedReactions.find((r) => r.type === forcedType)) ||
      unlockedReactions[Math.floor(Math.random() * unlockedReactions.length)];

    setReaction(chosen.type);
    const quotes = chosen.quotes[lang];
    setSpeech(quotes[Math.floor(Math.random() * quotes.length)]);

    if (chosen.type === 'giggle') soundEngine.playCritterChirp('giggle');
    else if (chosen.type === 'sneeze') soundEngine.playCritterChirp('sneeze');
    else soundEngine.playCritterChirp('happy');

    const res = onPetCritter(selectedId);
    if (res.leveledUp) {
      soundEngine.playCritterChirp('levelUp');
      const newlyUnlockedReaction = selectedConfig.reactions.find(
        (r) => r.unlockBondLevel === res.newLevel
      );
      setNotice(
        newlyUnlockedReaction
          ? `${t(lang, 'bondLevelUp')} Lv.${res.newLevel} · ${t(lang, 'unlockedNewReaction')} ${newlyUnlockedReaction.label[lang]}`
          : `${t(lang, 'bondLevelUp')} Lv.${res.newLevel}`
      );
    }
  };

  const handleFeed = () => {
    if (!selectedProg.unlocked) return;
    const res = onFeedCritter(selectedId);
    if (!res.success) {
      soundEngine.playInvalidSwap();
      setNotice(t(lang, 'notEnoughTreats'));
      return;
    }

    soundEngine.playCritterChirp('eat');
    setReaction('eat');
    setSpeech(t(lang, 'sanctuaryFeedSpeech'));

    if (res.leveledUp) {
      soundEngine.playCritterChirp('levelUp');
      setNotice(`${t(lang, 'bondLevelUp')} Lv.${res.newLevel}`);
    }
  };

  const handleSetHome = () => {
    if (!selectedProg.unlocked || isHomeCompanion) return;
    soundEngine.playSpecialCreate();
    onSelectHomeCompanion(selectedId);
    setReaction('cheer');
    setSpeech(t(lang, 'sanctuarySetHomeSpeech'));
  };

  const handleOutfitAction = () => {
    if (!selectedProg.unlocked) return;
    if (previewUnlocked) {
      if (previewOutfitDef.id === equippedOutfitId) return;
      soundEngine.playSpecialCreate();
      onEquipOutfit(selectedId, previewOutfitDef.id);
      setReaction('happy');
      setNotice(t(lang, 'wardrobeEquippedToast'));
      return;
    }
    const res = onUnlockOutfit(selectedId, previewOutfitDef.id);
    if (!res.success) {
      soundEngine.playInvalidSwap();
      setNotice(
        res.reason === 'stars' ? t(lang, 'wardrobeNeedStars') : t(lang, 'wardrobeNeedCoins')
      );
      return;
    }
    soundEngine.playCoinGain();
    soundEngine.playCritterChirp('levelUp');
    setReaction('cheer');
    setNotice(t(lang, 'wardrobeUnlockedToast'));
  };

  const getUnlockText = (id: CritterId) => {
    const cfg = getCritterById(id);
    if (cfg.unlockRequirement.type === 'level') {
      return `${t(lang, 'unlockByLevel')} ${cfg.unlockRequirement.value}`;
    }
    if (cfg.unlockRequirement.type === 'stars') {
      return `${t(lang, 'unlockByStars')} ${cfg.unlockRequirement.value} ${t(lang, 'starsCount')}`;
    }
    if (cfg.unlockRequirement.type === 'egg') {
      return t(lang, 'unlockByEgg');
    }
    return '';
  };

  const isStageNight = stagePreviewTheme === 'dark';

  return (
    <div className="relative z-0 isolate min-h-[100dvh] w-full flex flex-col bg-[#FFF8E7] text-[#4A2E1B] overflow-x-hidden">
      <CozyBackdrop variant="sanctuary" />

      {/* Top Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-3 sm:px-6 pt-safe pt-3 pb-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label={t(lang, 'backHome')}
          className="cozy-btn-sm min-h-[42px] px-3 bg-[#FFFDF5] text-xs sm:text-sm font-bold text-[#4A2E1B] inline-flex items-center gap-1.5 hover:bg-[#FFF4CC] cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2.6} aria-hidden="true" />
          <span className="hidden sm:inline">{t(lang, 'backHome')}</span>
        </button>

        <div className="text-center min-w-0 flex-1 px-1">
          <h1 className="cozy-title-stroke text-[15px] sm:text-2xl font-extrabold leading-tight">
            {t(lang, 'sanctuaryWardrobeTitle')}
          </h1>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div className="min-h-[36px] sm:min-h-[38px] px-2 sm:px-2.5 rounded-xl bg-[#FFF4CC] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] inline-flex items-center gap-1 text-[11px] sm:text-xs font-mono-num font-bold text-[#4A2E1B]">
            <Coins className="w-3.5 h-3.5 text-[#E87A3E] shrink-0" strokeWidth={2.5} />
            <span>{save.dewCoins}</span>
          </div>
          <div className="min-h-[36px] sm:min-h-[38px] px-2 sm:px-2.5 rounded-xl bg-[#E4F5E1] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] inline-flex items-center gap-1 text-[11px] sm:text-xs font-mono-num font-bold text-[#4A2E1B]">
            <Sparkles className="w-3.5 h-3.5 text-[#4CAF50] shrink-0" strokeWidth={2.5} />
            <span>{save.treats}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 pb-8 pb-safe grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Spotlight Stage & Care Controls */}
        <section className="lg:col-span-7 cozy-card bg-[#FFFDF5] p-4 sm:p-6 flex flex-col items-center text-center min-w-0">
          {/* Spotlight Stage Backdrop */}
          <div
            className="relative w-full rounded-[22px] border-[3px] border-[#4A2E1B] overflow-hidden px-3 pt-3 pb-4 flex flex-col items-center transition-colors duration-200"
            style={{
              backgroundColor: isStageNight ? stageTheme.bgDark : stageTheme.bgLight,
            }}
          >
            {/* Stage top controls: Previewing Pill + Day/Night Stage Toggle */}
            <div className="w-full flex items-center justify-between gap-2 mb-1 z-10">
              <div className="min-w-0 flex items-center gap-1.5">
                {isPreviewDifferent ? (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] truncate"
                    style={{
                      backgroundColor: '#FFFDF5',
                      color: '#4A2E1B',
                    }}
                  >
                    <Shirt className="w-3.5 h-3.5 text-[#E87A3E] shrink-0" strokeWidth={2.5} />
                    <span className="truncate">
                      {t(lang, 'wardrobePreviewing')}: {t(lang, previewOutfitDef.nameKey)}
                    </span>
                  </span>
                ) : (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold border-2 border-[#4A2E1B]"
                    style={{
                      backgroundColor: isStageNight ? '#28221E' : '#FFFDF5',
                      color: isStageNight ? '#F6EFE4' : '#4A2E1B',
                    }}
                  >
                    <Shirt className="w-3.5 h-3.5 text-[#E87A3E] shrink-0" strokeWidth={2.5} />
                    <span>
                      {t(
                        lang,
                        (getOutfitById(equippedOutfitId)?.nameKey ??
                          'wardrobeDefaultLabel') as Parameters<typeof t>[1]
                      )}
                    </span>
                  </span>
                )}
              </div>

              <button
                type="button"
                data-testid="stage-theme-toggle"
                onClick={() => {
                  soundEngine.playTap();
                  setStagePreviewTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
                }}
                aria-label={
                  isStageNight ? t(lang, 'stagePreviewDay') : t(lang, 'stagePreviewNight')
                }
                className="min-h-[34px] px-2.5 rounded-full border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer shrink-0"
                style={{
                  backgroundColor: isStageNight ? '#332B26' : '#FFFDF5',
                  color: isStageNight ? '#FDE047' : '#4A2E1B',
                }}
              >
                {isStageNight ? (
                  <Moon className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-[#E87A3E] shrink-0" strokeWidth={2.5} />
                )}
                <span>
                  {isStageNight ? t(lang, 'stagePreviewNight') : t(lang, 'stagePreviewDay')}
                </span>
              </button>
            </div>

            {/* Speech / Level-up Toast */}
            <div className="min-h-[44px] w-full flex flex-col items-center justify-center z-10">
              <AnimatePresence mode="wait">
                {notice ? (
                  <motion.div
                    key={notice}
                    initial={{opacity: 0, y: 6}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0}}
                    style={{
                      backgroundColor: '#FFF4CC',
                      color: '#4A2E1B',
                    }}
                    className="rounded-xl border-[2.5px] border-[#4A2E1B] px-3.5 py-1.5 text-xs sm:text-sm font-bold shadow-[0_2px_0_#4A2E1B]"
                  >
                    {notice}
                  </motion.div>
                ) : speech ? (
                  <motion.div
                    key={speech}
                    initial={{opacity: 0, y: 8, scale: 0.94}}
                    animate={{opacity: 1, y: 0, scale: 1}}
                    exit={{opacity: 0}}
                    style={{
                      backgroundColor: '#FFFDF5',
                      color: '#4A2E1B',
                    }}
                    className="relative rounded-2xl border-[2.5px] border-[#4A2E1B] px-4 py-1.5 text-xs sm:text-sm font-bold shadow-[0_3px_0_#4A2E1B]"
                  >
                    {speech}
                  </motion.div>
                ) : (
                  <p
                    className="text-xs font-bold"
                    style={{color: isStageNight ? '#C2B5A5' : '#755038'}}
                  >
                    {selectedProg.unlocked
                      ? t(lang, 'tapCompanionHint')
                      : `${t(lang, 'lockedLabel')} · ${getUnlockText(selectedId)}`}
                  </p>
                )}
              </AnimatePresence>
            </div>

            {/* Pedestal Stage */}
            <div className="relative flex flex-col items-center mt-1 pb-2 w-full">
              {/* Decorative floor stage dais */}
              <div
                className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[78%] max-w-[270px] h-8 rounded-[50%] border-[2.5px] border-[#4A2E1B] pointer-events-none"
                style={{
                  backgroundColor: isStageNight
                    ? stageTheme.pedestalDark
                    : stageTheme.pedestalLight,
                }}
                aria-hidden="true"
              />
              {/* Soft ground shadow directly beneath feet */}
              <div
                className="absolute bottom-2.5 left-1/2 -translate-x-1/2 w-[48%] max-w-[165px] h-3.5 rounded-full pointer-events-none"
                style={{
                  backgroundColor: isStageNight
                    ? 'rgba(18, 15, 13, 0.55)'
                    : 'rgba(74, 46, 27, 0.22)',
                }}
                aria-hidden="true"
              />
              <div className={`relative z-10 ${selectedProg.unlocked ? 'animate-critter-breathe' : ''}`}>
                <CritterPuppet
                  id={selectedId}
                  accessoryId={selectedId === 'momo' ? save.equippedAccessoryId : 'none'}
                  outfitId={previewOutfitDef.id}
                  reaction={reaction}
                  size={176}
                  locked={!selectedProg.unlocked}
                  onTap={selectedProg.unlocked ? () => triggerReaction() : undefined}
                />
              </div>
            </div>
          </div>

          {/* Unlockable Funny Reactions — right below the Stage so you always see the critter react */}
          <div className="mt-3 w-full max-w-md text-left space-y-1.5">
            <div className="text-[11px] font-bold text-[#755038] flex items-center justify-between">
              <span>{t(lang, 'expressionsTitle')}</span>
              <span className="text-[10px] font-semibold opacity-80">
                {selectedConfig.reactions.filter((r) => selectedProg.unlocked && selectedProg.bondLevel >= r.unlockBondLevel).length}/
                {selectedConfig.reactions.length}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {selectedConfig.reactions.map((r) => {
                const unlocked =
                  selectedProg.unlocked && selectedProg.bondLevel >= r.unlockBondLevel;
                return (
                  <button
                    key={r.type}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => triggerReaction(r.type)}
                    className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold ${
                      unlocked
                        ? 'cozy-btn-sm bg-[#FFF4CC] text-[#4A2E1B] hover:bg-[#FCE9A6] cursor-pointer'
                        : 'bg-[#F5ECD3] text-[#755038]/60 border-2 border-[#4A2E1B]/30 cursor-not-allowed'
                    }`}
                  >
                    {unlocked ? r.label[lang] : `Lv.${r.unlockBondLevel}`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Preview Outfit Unlock / Equip Bar (shown whenever previewing or in wardrobe) */}
          {selectedProg.unlocked && (isPreviewDifferent || drawerTab === 'wardrobe') && (
            <div className="mt-3 w-full max-w-md">
              <button
                type="button"
                data-testid="wardrobe-action-btn"
                onClick={handleOutfitAction}
                disabled={previewUnlocked && !isPreviewDifferent}
                className={`w-full min-h-[46px] text-sm font-bold inline-flex items-center justify-center gap-2 ${
                  previewUnlocked && !isPreviewDifferent
                    ? 'rounded-xl bg-[#E4F5E1] text-[#245A27] border-[2.5px] border-[#4A2E1B] cursor-default'
                    : previewUnlocked
                      ? 'cozy-btn bg-[#4CAF50] text-[#FFFDF5] hover:bg-[#3F9A43] cursor-pointer'
                      : 'cozy-btn bg-[#FDE047] text-[#4A2E1B] hover:bg-[#FACC15] cursor-pointer'
                }`}
              >
                {previewUnlocked ? (
                  !isPreviewDifferent ? (
                    <>
                      <Check className="w-4 h-4" strokeWidth={2.8} />
                      <span>
                        {t(lang, 'equippedBtn')} · {t(lang, previewOutfitDef.nameKey)}
                      </span>
                    </>
                  ) : (
                    <>
                      <Shirt className="w-4 h-4" strokeWidth={2.6} />
                      <span>
                        {t(lang, 'equipBtn')} {t(lang, previewOutfitDef.nameKey)}
                      </span>
                    </>
                  )
                ) : (
                  <>
                    {previewOutfitDef.unlockType === 'stars' ? (
                      <Star className="w-4 h-4 fill-[#E87A3E] text-[#4A2E1B]" strokeWidth={2.4} />
                    ) : (
                      <Coins className="w-4 h-4 text-[#4A2E1B]" strokeWidth={2.4} />
                    )}
                    <span>
                      {t(lang, 'wardrobeUnlockBtn')} {t(lang, previewOutfitDef.nameKey)} ·{' '}
                      {previewOutfitDef.cost}{' '}
                      {previewOutfitDef.unlockType === 'stars'
                        ? t(lang, 'wardrobeStarsReq')
                        : t(lang, 'dewCoins')}
                    </span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Identity & Bond Meter */}
          <div className="mt-3 w-full max-w-md space-y-2">
            <div className="flex items-center justify-center gap-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#4A2E1B]">
                {selectedConfig.name[lang]}
              </h2>
              {isHomeCompanion && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E87A3E] text-[#FFFDF5] border-2 border-[#4A2E1B] px-2 py-0.5 text-[10px] font-bold">
                  <Home className="w-3 h-3" strokeWidth={2.6} aria-hidden="true" />
                  <span>{t(lang, 'sanctuaryActiveBadge')}</span>
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[#755038]">
              {selectedConfig.title[lang]} · {selectedConfig.bio[lang]}
            </p>

            {selectedProg.unlocked ? (
              <div className="pt-1 space-y-1.5 text-left">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#E87A3E]">
                    {bond.isMax
                      ? t(lang, 'maxBond')
                      : `${t(lang, 'bondLevel')} ${bond.level}/5`}
                  </span>
                  <span className="font-mono-num text-[#755038]">
                    {bond.isMax
                      ? 'MAX'
                      : `${bond.currentInLevel}/${bond.neededForNext} XP`}
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-[#F5ECD3] border-2 border-[#4A2E1B] overflow-hidden">
                  <div
                    className="h-full w-full rounded-full bg-[#4CAF50] transition-transform duration-300 ease-out"
                    style={{
                      transform: `translate3d(${(bond.isMax ? 100 : Math.round((bond.currentInLevel / bond.neededForNext) * 100)) - 100}%, 0, 0) translateZ(0)`,
                      willChange: 'transform',
                    }}
                  />
                </div>
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                <div className="rounded-2xl bg-[#FFF4CC] border-[2.5px] border-[#4A2E1B] px-4 py-3 flex items-center justify-center gap-2 text-sm font-bold text-[#4A2E1B]">
                  <Lock className="w-4 h-4 shrink-0 text-[#E87A3E]" strokeWidth={2.5} />
                  <span>{getUnlockText(selectedId)}</span>
                </div>
                {selectedConfig.unlockRequirement.type === 'egg' && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      onOpenShop();
                    }}
                    className="cozy-btn w-full min-h-[46px] bg-[#E87A3E] text-[#FFFDF5] text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#D6692F] cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" strokeWidth={2.5} />
                    <span>{t(lang, 'shop')}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Interactive Care Controls */}
          {selectedProg.unlocked && (
            <div data-testid="sanctuary-care-controls" className="mt-4 w-full max-w-md space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => triggerReaction()}
                  className="cozy-btn min-h-[46px] bg-[#FDE8E1] text-sm font-bold text-[#4A2E1B] inline-flex items-center justify-center gap-2 hover:bg-[#FBD7CB] cursor-pointer"
                >
                  <Heart className="w-4 h-4 text-[#E85D4A] fill-[#F48B82]" strokeWidth={2.5} />
                  <span>{t(lang, 'petAction')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleFeed}
                  className="cozy-btn min-h-[46px] bg-[#4CAF50] text-[#FFFDF5] text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#3F9A43] cursor-pointer"
                >
                  <Cookie className="w-4 h-4" strokeWidth={2.5} />
                  <span>{t(lang, 'feedAction')}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleSetHome}
                  disabled={isHomeCompanion}
                  className={`w-full min-h-[46px] text-sm font-bold inline-flex items-center justify-center gap-2 ${
                    isHomeCompanion
                      ? 'rounded-xl bg-[#FFF4CC] text-[#4A2E1B] border-[2.5px] border-[#4A2E1B] cursor-default'
                      : 'cozy-btn bg-[#E87A3E] text-[#FFFDF5] hover:bg-[#D6692F] cursor-pointer'
                  }`}
                >
                  {isHomeCompanion ? (
                    <Check className="w-4 h-4" strokeWidth={2.8} />
                  ) : (
                    <Home className="w-4 h-4" strokeWidth={2.5} />
                  )}
                  <span className="truncate">
                    {isHomeCompanion ? t(lang, 'activePartnerBtn') : t(lang, 'setAsActivePartnerBtn')}
                  </span>
                </button>

                {onToggleLobbyCritter && (
                  <button
                    type="button"
                    data-testid="sanctuary-lobby-toggle"
                    disabled={isHomeCompanion}
                    onClick={() => {
                      const res = onToggleLobbyCritter(selectedId);
                      if (res.limitReached) {
                        soundEngine.playInvalidSwap();
                        setNotice(t(lang, 'loftGuestLimitToast'));
                      } else {
                        soundEngine.playCritterChirp(res.added ? 'happy' : 'giggle');
                      }
                    }}
                    title={isHomeCompanion ? t(lang, 'loftGuestMainLockedHint') : undefined}
                    className={`w-full min-h-[46px] text-sm font-bold inline-flex items-center justify-center gap-2 ${
                      isHomeCompanion
                        ? 'rounded-xl bg-[#E4F5E1]/70 text-[#245A27] border-[2.5px] border-[#4A2E1B]/50 cursor-default'
                        : isInLobby
                          ? 'cozy-btn bg-[#E4F5E1] text-[#245A27] hover:bg-[#D1EDD0] cursor-pointer'
                          : 'cozy-btn bg-[#FFFDF5] text-[#755038] hover:bg-[#FFF4CC] cursor-pointer'
                    }`}
                  >
                    {isInLobby ? (
                      <Eye className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                    ) : (
                      <EyeOff className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                    )}
                    <span className="truncate">
                      {isInLobby ? t(lang, 'showInLoftBtn') : t(lang, 'toggleLoftGuestOn')}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Companion Match-3 Skill */}
          <div className="mt-5 w-full pt-4 border-t-[2.5px] border-[#4A2E1B]/15 text-left">
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#755038]">{t(lang, 'skillLabel')}</div>
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 shrink-0 rounded-xl bg-[#FFF8E7] p-1.5 border-2 border-[#4A2E1B]">
                  <GemIcon gem={selectedConfig.skill.chargeGem} />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#E87A3E]">
                    {selectedConfig.skill.name[lang]}
                  </p>
                  <p className="text-xs font-medium text-[#755038] leading-relaxed mt-0.5">
                    {selectedConfig.skill.description[lang]}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Segmented Critters & Wardrobe Drawer */}
        <section className="lg:col-span-5 space-y-3 min-w-0">
          {/* Segmented Drawer Switcher */}
          <div className="cozy-card bg-[#FFFDF5] p-1.5 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              data-testid="sanctuary-tab-critters"
              onClick={() => {
                soundEngine.playTap();
                setDrawerTab('critters');
              }}
              className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-transform duration-150 cursor-pointer ${
                drawerTab === 'critters'
                  ? 'bg-[#E87A3E] text-[#FFFDF5] border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B]'
                  : 'text-[#755038] hover:bg-[#FFF4CC]'
              }`}
            >
              <Heart className="w-4 h-4 shrink-0" strokeWidth={2.5} />
              <span>{t(lang, 'tabCritters')}</span>
            </button>

            <button
              type="button"
              data-testid="sanctuary-tab-wardrobe"
              onClick={() => {
                soundEngine.playTap();
                setDrawerTab('wardrobe');
              }}
              className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-transform duration-150 cursor-pointer ${
                drawerTab === 'wardrobe'
                  ? 'bg-[#E87A3E] text-[#FFFDF5] border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B]'
                  : 'text-[#755038] hover:bg-[#FFF4CC]'
              }`}
            >
              <Shirt className="w-4 h-4 shrink-0" strokeWidth={2.5} />
              <span>{t(lang, 'tabCritterWardrobe')}</span>
            </button>
          </div>

          <AnimatePresence mode="wait">
            {drawerTab === 'critters' ? (
              <motion.div
                key="drawer-critters"
                initial={{opacity: 0, y: 8}}
                animate={{opacity: 1, y: 0}}
                exit={{opacity: 0, y: -6}}
                transition={{duration: 0.16, ease: 'easeOut'}}
                style={{willChange: 'transform, opacity'}}
                className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3"
              >
                {CRITTERS.map((c) => {
                  const prog = save.critters[c.id];
                  const isSelected = c.id === selectedId;
                  const isActiveHome = save.activeCompanionId === c.id;
                  const isCardInLobby = lobbyCritterIds.includes(c.id);
                  const cTheme = CRITTER_STAGE_THEME[c.id];
                  const unlocked = prog.unlocked;

                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={unlocked ? c.name[lang] : `${c.name[lang]}, ${getUnlockText(c.id)}`}
                      onClick={() => {
                        soundEngine.playTap();
                        setSelectedId(c.id);
                      }}
                      className={`relative rounded-2xl p-2.5 text-left transition-transform duration-150 flex flex-col items-center cursor-pointer gpu-layer ${
                        isSelected
                          ? 'border-[3px] scale-[1.02] bg-[#FFF4CC]'
                          : 'cozy-btn hover:-translate-y-0.5 active:translate-y-[1px] bg-[#FFFDF5]'
                      }`}
                      style={{
                        borderColor: isSelected ? cTheme.accent : 'var(--cozy-border)',
                      }}
                    >
                      {isActiveHome && (
                        <span
                          title={t(lang, 'alreadyHomeBtn')}
                          className="absolute top-2 right-2 z-10 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold leading-none"
                          style={{
                            backgroundColor: cTheme.accent,
                            color: '#FFFDF5',
                            border: '2px solid #4A2E1B',
                            boxShadow: '0 1px 0 #4A2E1B',
                          }}
                        >
                          <Home className="w-3 h-3" strokeWidth={2.8} aria-hidden="true" />
                          <span className="hidden sm:inline">{t(lang, 'sanctuaryActiveBadge')}</span>
                        </span>
                      )}
                      {!isActiveHome && unlocked && isCardInLobby && (
                        <span
                          title={t(lang, 'showInLoftBtn')}
                          className="absolute top-2.5 right-2.5 z-10 w-3 h-3 rounded-full bg-[#4CAF50] border-2 border-[#4A2E1B]"
                        />
                      )}
                      {!unlocked && !isActiveHome && (
                        <span
                          className="absolute top-2 right-2 z-10 inline-flex items-center justify-center w-6 h-6 rounded-full"
                          style={{
                            backgroundColor: '#F5ECD3',
                            border: '2px solid #4A2E1B',
                            color: '#755038',
                          }}
                        >
                          <Lock className="w-3.5 h-3.5" strokeWidth={2.5} aria-hidden="true" />
                        </span>
                      )}

                      <div
                        className="relative rounded-xl w-full flex items-end justify-center pt-1 pb-0 overflow-hidden bg-[#F5ECD3]"
                        style={{
                          border: `2px solid ${isSelected ? cTheme.accent : '#4A2E1B22'}`,
                          minHeight: 96,
                        }}
                      >
                        <div
                          className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full pointer-events-none"
                          style={{
                            width: '62%',
                            height: 8,
                            backgroundColor: 'rgba(74,46,27,0.18)',
                            transform: 'translateZ(0)',
                          }}
                          aria-hidden="true"
                        />
                        <div className={unlocked ? 'animate-critter-breathe' : ''}>
                          <CritterPuppet
                            id={c.id}
                            accessoryId={c.id === 'momo' ? save.equippedAccessoryId : 'none'}
                            size={84}
                            locked={!unlocked}
                            interactive={false}
                          />
                        </div>
                        {!unlocked && (
                          <div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                              background:
                                'linear-gradient(to bottom, transparent 40%, rgba(74,46,27,0.08))',
                            }}
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      <div className="mt-2 text-center w-full min-w-0">
                        <p className="font-display text-base font-bold text-[#4A2E1B] truncate">
                          {c.name[lang]}
                        </p>
                        <p
                          className="text-[11px] font-bold truncate leading-tight"
                          style={{color: unlocked ? '#755038' : '#9A5A2E'}}
                        >
                          {unlocked
                            ? `${t(lang, 'bondLevel')} ${prog.bondLevel}`
                            : getUnlockText(c.id)}
                        </p>
                      </div>

                      {unlocked && (
                        <div
                          className="mt-1.5 w-full h-1.5 rounded-full overflow-hidden bg-[#F5ECD3]"
                          style={{border: '1px solid #4A2E1B33'}}
                        >
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${(prog.bondLevel / 5) * 100}%`,
                              backgroundColor: cTheme.accent,
                              willChange: 'transform',
                            }}
                          />
                        </div>
                      )}
                    </button>
                  );
                })}
              </motion.div>
            ) : (
              <motion.div
                key={`drawer-wardrobe-${selectedId}`}
                initial={{opacity: 0, y: 8}}
                animate={{opacity: 1, y: 0}}
                exit={{opacity: 0, y: -6}}
                transition={{duration: 0.16, ease: 'easeOut'}}
                style={{willChange: 'transform, opacity'}}
                className="space-y-3"
              >
                <div className="rounded-xl bg-[#FFFDF5] border-2 border-[#4A2E1B] px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-bold text-[#4A2E1B]">
                  <span className="truncate">
                    {selectedConfig.name[lang]} · {t(lang, 'tabCritterWardrobe')}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#E87A3E] font-mono-num shrink-0">
                    <Star className="w-3.5 h-3.5 fill-[#FDE047] text-[#4A2E1B]" strokeWidth={2.2} />
                    <span>{totalStars}</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {critterOutfits.map((outfit) => {
                    const isOwned = isOutfitUnlocked(save, outfit.id);
                    const isEquipped = equippedOutfitId === outfit.id;
                    const isPreviewing = previewOutfitDef.id === outfit.id;

                    return (
                      <button
                        key={outfit.id}
                        type="button"
                        data-testid={`outfit-card-${outfit.id}`}
                        aria-pressed={isPreviewing}
                        onClick={() => {
                          soundEngine.playTap();
                          setPreviewOutfitId(outfit.id);
                        }}
                        className={`relative rounded-2xl p-2.5 flex flex-col items-center text-center transition-transform duration-150 cursor-pointer gpu-layer ${
                          isPreviewing
                            ? 'border-[3px] scale-[1.02] bg-[#FFF4CC]'
                            : 'cozy-btn bg-[#FFFDF5] hover:-translate-y-0.5'
                        }`}
                        style={{
                          borderColor: isPreviewing ? outfit.accentColor : 'var(--cozy-border)',
                        }}
                      >
                        {isEquipped && (
                          <span
                            className="absolute top-2 right-2 z-10 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold bg-[#4CAF50] text-[#FFFDF5] border-2 border-[#4A2E1B]"
                          >
                            <Check className="w-2.5 h-2.5" strokeWidth={3} />
                            <span>{t(lang, 'equippedBtn')}</span>
                          </span>
                        )}
                        {!isOwned && (
                          <span className="absolute top-2 right-2 z-10 inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#F5ECD3] border-2 border-[#4A2E1B] text-[#755038]">
                            <Lock className="w-3.5 h-3.5" strokeWidth={2.5} aria-hidden="true" />
                          </span>
                        )}

                        <div
                          className="w-full rounded-xl bg-[#F5ECD3] flex items-center justify-center py-2 border-2"
                          style={{
                            borderColor: isPreviewing ? outfit.accentColor : '#4A2E1B22',
                            minHeight: 84,
                          }}
                        >
                          <CritterPuppet
                            id={selectedId}
                            outfitId={outfit.id}
                            size={70}
                            locked={!selectedProg.unlocked}
                            interactive={false}
                          />
                        </div>

                        <p className="mt-2 font-display text-sm font-bold text-[#4A2E1B] truncate w-full">
                          {t(lang, outfit.nameKey)}
                        </p>

                        <div className="mt-1">
                          {isEquipped ? (
                            <span className="text-[11px] font-bold text-[#245A27]">
                              {t(lang, 'equippedBtn')}
                            </span>
                          ) : isOwned ? (
                            <span className="text-[11px] font-bold text-[#755038]">
                              {t(lang, 'ownedLabel')}
                            </span>
                          ) : outfit.unlockType === 'stars' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF4CC] border border-[#4A2E1B] px-2 py-0.5 text-[10px] font-mono-num font-bold text-[#4A2E1B]">
                              <Star className="w-3 h-3 fill-[#FDE047] text-[#4A2E1B]" strokeWidth={2.2} />
                              <span>
                                {outfit.cost} {t(lang, 'wardrobeStarsReq')}
                              </span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF4CC] border border-[#4A2E1B] px-2 py-0.5 text-[10px] font-mono-num font-bold text-[#4A2E1B]">
                              <Coins className="w-3 h-3 text-[#E87A3E]" strokeWidth={2.4} />
                              <span>{outfit.cost}</span>
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>
    </div>
  );
};
