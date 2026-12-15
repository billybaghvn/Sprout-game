import React, {useEffect, useState} from 'react';
import {
  ArrowLeft,
  Check,
  Cookie,
  Heart,
  Home,
  Lock,
  ShoppingBag,
  Sparkles,
  PawPrint,
  Star,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {CRITTERS, getBondProgress, getCritterById} from '../data/creatures';
import {t} from '../data/i18n';
import {CritterId, PlayerSaveData, ReactionType} from '../types/game';
import {soundEngine} from '../utils/audio';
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
}

// Per-critter theme for roster card (warm cozy vector palette)
const CRITTER_CARD_THEME: Record<CritterId, {bg: string; accent: string; shadow: string}> = {
  momo: {bg: '#FFF4CC', accent: '#E87A3E', shadow: '#F5D8A0'},
  pip: {bg: '#E4F5E1', accent: '#4CAF50', shadow: '#C8E8C0'},
  bubu: {bg: '#FFF4CC', accent: '#C58547', shadow: '#F5E0A0'},
  kiko: {bg: '#E1F2FE', accent: '#3BA99C', shadow: '#C0E8F0'},
  lumi: {bg: '#E8E0FE', accent: '#7A68A6', shadow: '#D8D0F0'},
  sora: {bg: '#FDE8E1', accent: '#D8A27A', shadow: '#F5D0C8'},
  puff: {bg: '#FCE7F3', accent: '#EC4899', shadow: '#F5D0D8'},
  toto: {bg: '#FFF4CC', accent: '#D48A3B', shadow: '#F5D8A0'},
};

export const SanctuaryScreen: React.FC<SanctuaryScreenProps> = ({
  save,
  onBack,
  onOpenShop,
  onPetCritter,
  onFeedCritter,
  onSelectHomeCompanion,
}) => {
  const lang = save.language;
  const [selectedId, setSelectedId] = useState<CritterId>(save.activeCompanionId);
  const [reaction, setReaction] = useState<ReactionType>('idle');
  const [speech, setSpeech] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const selectedConfig = getCritterById(selectedId);
  const selectedProg = save.critters[selectedId];
  const bond = getBondProgress(selectedProg.bondXp);
  const isHomeCompanion = save.activeCompanionId === selectedId;

  useEffect(() => {
    setReaction('idle');
    setSpeech(null);
    setNotice(null);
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

  return (
    <div className="relative z-0 isolate min-h-[100dvh] w-full flex flex-col bg-[#FFF8E7] text-[#4A2E1B] overflow-x-hidden">
      <CozyBackdrop variant="sanctuary" />

      {/* Top Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-safe pt-3 pb-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="cozy-btn-sm min-h-[44px] px-3.5 bg-[#FFFDF5] text-sm font-bold text-[#4A2E1B] inline-flex items-center gap-2 hover:bg-[#FFF4CC] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2.6} />
          <span>{t(lang, 'backHome')}</span>
        </button>

        <div className="text-center min-w-0">
          <h1 className="cozy-title-stroke text-lg sm:text-2xl font-bold truncate">
            {t(lang, 'sanctuaryTitle')}
          </h1>
        </div>

        <div className="min-h-[44px] px-3.5 rounded-xl bg-[#E4F5E1] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] inline-flex items-center gap-2 text-xs sm:text-sm font-mono-num font-bold text-[#4A2E1B]">
          <Sparkles className="w-4 h-4 text-[#4CAF50] shrink-0" strokeWidth={2.5} />
          <span>{save.treats}</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pb-8 pb-safe grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Care Stage */}
        <section className="lg:col-span-7 cozy-card bg-[#FFFDF5] p-5 sm:p-6 flex flex-col items-center text-center">
          {/* Speech / Level-up Toast */}
          <div className="min-h-[52px] w-full flex flex-col items-center justify-center mb-1">
            <AnimatePresence mode="wait">
              {notice ? (
                <motion.div
                  key={notice}
                  initial={{opacity: 0, y: 6}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0}}
                  className="rounded-xl bg-[#FFF4CC] border-[2.5px] border-[#4A2E1B] text-[#4A2E1B] px-4 py-2 text-xs sm:text-sm font-bold"
                >
                  {notice}
                </motion.div>
              ) : speech ? (
                <motion.div
                  key={speech}
                  initial={{opacity: 0, y: 8, scale: 0.94}}
                  animate={{opacity: 1, y: 0, scale: 1}}
                  exit={{opacity: 0}}
                  className="relative rounded-2xl bg-[#FFF4CC] border-[2.5px] border-[#4A2E1B] text-[#4A2E1B] px-4 py-2 text-xs sm:text-sm font-bold shadow-[0_3px_0_#4A2E1B]"
                >
                  {speech}
                </motion.div>
              ) : (
                <p className="text-xs font-bold text-[#755038]">
                  {selectedProg.unlocked
                    ? t(lang, 'tapCompanionHint')
                    : `${t(lang, 'lockedLabel')} · ${getUnlockText(selectedId)}`}
                </p>
              )}
            </AnimatePresence>
          </div>

          {/* Interactive Critter — pedestal with soft shadow */}
          <div className="relative flex flex-col items-center">
            <div
              className="absolute bottom-1 left-1/2 -translate-x-1/2 w-[68%] h-3 rounded-full pointer-events-none"
              style={{
                background: `radial-gradient(ellipse at center, #4A2E1B26 0%, transparent 70%)`,
                transform: 'translateZ(0) scale(1)',
                willChange: 'transform',
              }}
              aria-hidden="true"
            />
            <div className="animate-critter-breathe">
              <CritterPuppet
                id={selectedId}
                reaction={reaction}
                size={216}
                locked={!selectedProg.unlocked}
                onTap={selectedProg.unlocked ? () => triggerReaction() : undefined}
              />
            </div>
          </div>

          {/* Identity & Bond Meter */}
          <div className="mt-2 w-full max-w-md space-y-2">
            <div className="flex items-center justify-center gap-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#4A2E1B]">
                {selectedConfig.name[lang]}
              </h2>
              {isHomeCompanion && (
                <Home className="w-5 h-5 text-[#E87A3E]" strokeWidth={2.6} aria-label={t(lang, 'alreadyHomeBtn')} />
              )}
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[#755038]">
              {selectedConfig.title[lang]} · {selectedConfig.bio[lang]}
            </p>

            {selectedProg.unlocked ? (
              <div className="pt-2 space-y-1.5 text-left">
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
            <div className="mt-5 w-full max-w-md space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => triggerReaction()}
                  className="cozy-btn min-h-[48px] bg-[#FDE8E1] text-sm font-bold text-[#4A2E1B] inline-flex items-center justify-center gap-2 hover:bg-[#FBD7CB] cursor-pointer"
                >
                  <Heart className="w-4 h-4 text-[#E85D4A] fill-[#F48B82]" strokeWidth={2.5} />
                  <span>{t(lang, 'petAction')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleFeed}
                  className="cozy-btn min-h-[48px] bg-[#4CAF50] text-[#FFFDF5] text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#3F9A43] cursor-pointer"
                >
                  <Cookie className="w-4 h-4" strokeWidth={2.5} />
                  <span>{t(lang, 'feedAction')}</span>
                </button>
              </div>

              {/* Set as Main Home Screen Companion */}
              <button
                type="button"
                onClick={handleSetHome}
                disabled={isHomeCompanion}
                className={`w-full min-h-[48px] text-sm font-bold inline-flex items-center justify-center gap-2 ${
                  isHomeCompanion
                    ? 'rounded-xl bg-[#FFF4CC] text-[#4A2E1B] border-[2.5px] border-[#4A2E1B] cursor-default'
                    : 'cozy-btn bg-[#E87A3E] text-[#FFFDF5] hover:bg-[#D6692F] cursor-pointer'
                }`}
              >
                {isHomeCompanion ? <Check className="w-4 h-4" strokeWidth={2.8} /> : <Home className="w-4 h-4" strokeWidth={2.5} />}
                <span>
                  {isHomeCompanion ? t(lang, 'alreadyHomeBtn') : t(lang, 'setAsHomeBtn')}
                </span>
              </button>
            </div>
          )}

          {/* Companion Match-3 Skill & Unlockable Funny Reactions */}
          <div className="mt-6 w-full pt-5 border-t-[2.5px] border-[#4A2E1B]/15 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#755038]">
                {t(lang, 'skillLabel')}
              </div>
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

            <div className="space-y-2">
              <div className="text-xs font-bold text-[#755038]">
                {t(lang, 'expressionsTitle')}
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
                      className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold ${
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
          </div>
        </section>

        {/* Right: All 8 Woodland Critters Roster */}
        <section className="lg:col-span-5 space-y-3">
          <p className="text-xs sm:text-sm font-bold text-[#4A2E1B] bg-[#FFFDF5] border-2 border-[#4A2E1B] rounded-xl px-3.5 py-2">
            {t(lang, 'sanctuarySubtitle')}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3">
            {CRITTERS.map((c) => {
              const prog = save.critters[c.id];
              const isSelected = c.id === selectedId;
              const isActiveHome = save.activeCompanionId === c.id;
              const theme = CRITTER_CARD_THEME[c.id];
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
                  className={`relative rounded-2xl p-3 text-left transition-transform duration-150 flex flex-col items-center cursor-pointer gpu-layer ${
                    isSelected
                      ? 'border-[3px] scale-[1.02] bg-[#FFF4CC]'
                      : 'cozy-btn hover:-translate-y-0.5 active:translate-y-[1px] bg-[#FFFDF5]'
                  }`}
                  style={{
                    borderColor: isSelected ? theme.accent : 'var(--cozy-border)',
                  }}
                >
                  {/* Active home badge — pill with icon */}
                  {isActiveHome && (
                    <span
                      title={t(lang, 'alreadyHomeBtn')}
                      className="absolute top-2 right-2 z-10 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold leading-none"
                      style={{
                        backgroundColor: theme.accent,
                        color: '#FFFDF5',
                        border: '2px solid #4A2E1B',
                        boxShadow: '0 1px 0 #4A2E1B',
                      }}
                    >
                      <Home className="w-3 h-3" strokeWidth={2.8} aria-hidden="true" />
                      <span className="hidden sm:inline">{t(lang, 'sanctuaryActiveBadge')}</span>
                    </span>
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

                  {/* Portrait pedestal: themed bg + soft ground shadow */}
                  <div
                    className="relative rounded-xl w-full flex items-end justify-center pt-1 pb-0 overflow-hidden bg-[#F5ECD3]"
                    style={{
                      border: `2px solid ${isSelected ? theme.accent : '#4A2E1B22'}`,
                      minHeight: 104,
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
                        size={88}
                        locked={!unlocked}
                        interactive={false}
                      />
                    </div>
                    {/* Lock overlay veil for locked critters */}
                    {!unlocked && (
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background: 'linear-gradient(to bottom, transparent 40%, rgba(74,46,27,0.08))',
                        }}
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  <div className="mt-2 text-center w-full min-w-0">
                    <p className="font-display text-base font-bold text-[#4A2E1B] truncate">
                      {c.name[lang]}
                    </p>
                    <p className="text-[11px] font-bold truncate leading-tight" style={{color: unlocked ? '#755038' : '#9A5A2E'}}>
                      {unlocked
                        ? `${t(lang, 'bondLevel')} ${prog.bondLevel}`
                        : getUnlockText(c.id)}
                    </p>
                  </div>

                  {/* Bond micro-bar */}
                  {unlocked && (
                    <div className="mt-1.5 w-full h-1.5 rounded-full overflow-hidden bg-[#F5ECD3]" style={{border: '1px solid #4A2E1B33'}}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(prog.bondLevel / 5) * 100}%`,
                          backgroundColor: theme.accent,
                          willChange: 'transform',
                        }}
                      />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
