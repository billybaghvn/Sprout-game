import React, {useEffect, useMemo, useState} from 'react';
import {Bomb, Check, Coins, Flame, Footprints, Lock, Play, Star, Sun, X, Zap} from 'lucide-react';
import {motion} from 'motion/react';
import {CRITTERS, getCritterById} from '../data/creatures';
import {GEM_NAMES, t} from '../data/i18n';
import {CritterId, LevelConfig, PlayerSaveData} from '../types/game';
import {soundEngine} from '../utils/audio';
import {
  normalizePreLevelBoosters,
  PRE_LEVEL_BOOSTER_COSTS,
  PreLevelBoosterKind,
  SelectedPreBoosters,
} from '../utils/storage';
import {CritterPuppet} from './CritterPuppet';
import {GemIcon} from './GemTile';

export interface PreLevelConfirmPayload {
  levelId: number;
  critterId: CritterId;
  selectedPreBoosters: SelectedPreBoosters;
  sessionId: number;
}

interface PreLevelModalProps {
  save: PlayerSaveData;
  level: LevelConfig;
  onClose: () => void;
  onConfirm: (payload: PreLevelConfirmPayload) => void;
  onPurchasePreBooster: (kind: PreLevelBoosterKind) => boolean;
}

type Difficulty = 'easy' | 'medium' | 'hard';

function getLevelDifficulty(level: LevelConfig): Difficulty {
  if (level.id >= 16 || level.objectives.length >= 3) return 'hard';
  if (level.id <= 3 || (level.gemTypes.length <= 4 && level.objectives.length <= 2)) {
    return 'easy';
  }
  return 'medium';
}

// Which critter skill best fits this level's goals? Pure: never locked critters.
export function getRecommendedCritter(
  level: LevelConfig,
  unlockedCritterIds: CritterId[]
): CritterId | null {
  const unlocked = new Set(unlockedCritterIds);
  const candidates = CRITTERS.filter((c) => unlocked.has(c.id));
  if (candidates.length === 0) return null;

  const collectGems = new Set(
    level.objectives
      .filter((o) => o.type === 'collect' && o.gem)
      .map((o) => o.gem as string)
  );
  const hasMoss = level.objectives.some((o) => o.type === 'moss');
  const hasSpecials = level.objectives.some((o) => o.type === 'specials');
  const hasScore = level.objectives.some((o) => o.type === 'score');

  const mossBonus: Partial<Record<CritterId, number>> = {
    kiko: 45,
    bubu: 35,
    momo: 25,
    lumi: 20,
    toto: 15,
  };
  const specialsBonus: Partial<Record<CritterId, number>> = {
    puff: 45,
    sora: 35,
    lumi: 25,
    momo: 20,
    toto: 15,
  };
  const scoreBonus: Partial<Record<CritterId, number>> = {
    momo: 30,
    sora: 25,
    kiko: 20,
    lumi: 20,
  };

  let best: CritterId | null = null;
  let bestScore = -Infinity;
  for (const critter of candidates) {
    let score = 0;
    if (collectGems.has(critter.skill.chargeGem)) score += 50;
    if (level.gemTypes.includes(critter.skill.chargeGem)) score += 12;
    else score -= 60;
    if (hasMoss) score += mossBonus[critter.id] ?? 0;
    if (hasSpecials) score += specialsBonus[critter.id] ?? 0;
    if (hasScore) score += scoreBonus[critter.id] ?? 0;
    if (score > bestScore) {
      bestScore = score;
      best = critter.id;
    }
  }
  return best;
}

const BOOSTER_DEFS: Array<{
  kind: PreLevelBoosterKind;
  nameKey: 'preBoosterSunbeam' | 'preBoosterBomb' | 'preBoosterExtraMoves';
  descKey: 'preBoosterSunbeamDesc' | 'preBoosterBombDesc' | 'preBoosterExtraMovesDesc';
  Icon: typeof Sun;
}> = [
  {kind: 'sunbeam', nameKey: 'preBoosterSunbeam', descKey: 'preBoosterSunbeamDesc', Icon: Sun},
  {kind: 'bomb', nameKey: 'preBoosterBomb', descKey: 'preBoosterBombDesc', Icon: Bomb},
  {
    kind: 'extraMoves',
    nameKey: 'preBoosterExtraMoves',
    descKey: 'preBoosterExtraMovesDesc',
    Icon: Footprints,
  },
];

export const PreLevelModal: React.FC<PreLevelModalProps> = ({
  save,
  level,
  onClose,
  onConfirm,
  onPurchasePreBooster,
}) => {
  const lang = save.language;
  const levelProg = save.levels[level.id];
  const winStreak = Math.max(0, save.winStreak ?? 0);
  const difficulty = getLevelDifficulty(level);
  const difficultyKey =
    difficulty === 'easy'
      ? 'preLevelDifficultyEasy'
      : difficulty === 'hard'
        ? 'preLevelDifficultyHard'
        : 'preLevelDifficultyMedium';

  const inventory = useMemo(
    () => normalizePreLevelBoosters(save.preLevelBoosters),
    [save.preLevelBoosters]
  );
  const unlockedIds = useMemo(
    () => CRITTERS.filter((c) => save.critters[c.id]?.unlocked).map((c) => c.id),
    [save.critters]
  );
  const recommendedId = useMemo(
    () => getRecommendedCritter(level, unlockedIds),
    [level, unlockedIds]
  );

  const [selectedCritterId, setSelectedCritterId] = useState<CritterId>(() => {
    if (recommendedId) return recommendedId;
    if (unlockedIds.includes(save.activeCompanionId)) return save.activeCompanionId;
    return unlockedIds[0] ?? 'momo';
  });
  const [selectedBoosters, setSelectedBoosters] = useState<SelectedPreBoosters>({
    sunbeam: false,
    bomb: false,
    extraMoves: false,
  });

  const selectedCritter = getCritterById(selectedCritterId);
  const titleText = level.title[lang].replace(/^Level\s*\d+\s*·\s*/, '');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleToggleBooster = (kind: PreLevelBoosterKind) => {
    const owned = inventory[kind] > 0;
    if (owned) {
      soundEngine.playTap();
      setSelectedBoosters((prev) => ({...prev, [kind]: !prev[kind]}));
      return;
    }
    if (onPurchasePreBooster(kind)) {
      soundEngine.playCoinGain();
      setSelectedBoosters((prev) => ({...prev, [kind]: true}));
    } else {
      soundEngine.playTap();
    }
  };

  const handlePlay = () => {
    soundEngine.playTap();
    onConfirm({
      levelId: level.id,
      critterId: selectedCritterId,
      selectedPreBoosters: selectedBoosters,
      sessionId: Date.now(),
    });
  };


  return (
    <motion.div
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      exit={{opacity: 0}}
      onClick={onClose}
      className="cozy-modal-backdrop fixed inset-0 z-[120] flex items-center justify-center p-3"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`Level ${level.id}`}
        initial={{opacity: 0, scale: 0.94, y: 16}}
        animate={{opacity: 1, scale: 1, y: 0}}
        exit={{opacity: 0, scale: 0.96, y: 10}}
        transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
        onClick={(e) => e.stopPropagation()}
        className="cozy-card pre-level-panel pre-level-scroll w-full max-w-md overflow-y-auto bg-[var(--cozy-modal-bg)] text-[var(--cozy-ink)] px-4 pt-4"
        style={{paddingBottom: 'calc(16px + env(safe-area-inset-bottom, 16px))'}}
      >
        {/* Header: Level X + difficulty + earned stars + lanterns + close */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-block text-[11px] font-extrabold text-[#245A27] bg-[#E4F5E1] border-2 border-[var(--cozy-border)] rounded-lg px-2 py-0.5">
                Level {String(level.id).padStart(2, '0')}
              </span>
              <span
                className={`inline-block text-[11px] font-extrabold border-2 border-[var(--cozy-border)] rounded-lg px-2 py-0.5 ${
                  difficulty === 'easy'
                    ? 'text-[#245A27] bg-[#E4F5E1]'
                    : difficulty === 'hard'
                      ? 'text-[#9A2E20] bg-[#FDE8E1]'
                      : 'text-[#7A4A00] bg-[#FFF4CC]'
                }`}
              >
                {t(lang, difficultyKey)}
              </span>
              {levelProg?.completed && (
                <span className="inline-flex items-center gap-0.5 bg-[#FFF4CC] border-2 border-[var(--cozy-border)] rounded-lg px-1.5 py-0.5">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-3.5 h-3.5 ${
                        s <= (levelProg.stars ?? 0)
                          ? 'fill-[#FDE047] text-[#4A2E1B]'
                          : 'text-[var(--cozy-ink)]/25'
                      }`}
                      strokeWidth={2.2}
                    />
                  ))}
                </span>
              )}
              {winStreak > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#9A2E20] bg-[#FDE8E1] border-2 border-[var(--cozy-border)] rounded-lg px-2 py-0.5">
                  <Flame className="w-3.5 h-3.5 text-[#E87A3E]" strokeWidth={2.5} />
                  {t(lang, 'cozyLanternsLabel')} ×{Math.min(winStreak, 3)}
                </span>
              )}
            </div>
            <h3 className="font-display text-lg font-bold leading-snug mt-1.5 truncate">
              {titleText}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'closeBtn')}
            className="cozy-btn-sm min-w-[44px] min-h-[44px] bg-[#FFFDF5] hover:bg-[#FFF4CC] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5 text-[#4A2E1B]" strokeWidth={2.6} />
          </button>
        </div>

        {/* Goals + moves */}
        <div className="mt-3 rounded-2xl bg-[var(--cozy-card-butter)] border-[2.5px] border-[var(--cozy-border)] px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[var(--cozy-ink-soft)]">
              {t(lang, 'objectivesLabel')}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-extrabold bg-[#FFFDF5] border-2 border-[var(--cozy-border)] rounded-lg px-2 py-0.5">
              <span className="font-mono-num">{level.moves}</span>
              <span>{t(lang, 'moves')}</span>
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {level.objectives.map((obj, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFFDF5] border-2 border-[var(--cozy-border)] px-2.5 py-1 text-xs font-bold"
              >
                {obj.type === 'collect' && obj.gem ? (
                  <>
                    <span className="w-4 h-4 shrink-0">
                      <GemIcon gem={obj.gem} highGraphics={false} className="w-4 h-4" />
                    </span>
                    <span>
                      {obj.target} {GEM_NAMES[obj.gem][lang]}
                    </span>
                  </>
                ) : obj.type === 'moss' ? (
                  <>
                    <span className="w-3.5 h-3.5 rounded bg-[#4CAF50] border border-[var(--cozy-border)] shrink-0" />
                    <span>
                      {obj.target} {t(lang, 'objMoss')}
                    </span>
                  </>
                ) : obj.type === 'specials' ? (
                  <>
                    <Zap className="w-4 h-4 text-[#E87A3E] shrink-0" strokeWidth={2.5} />
                    <span>
                      {obj.target} {t(lang, 'objSpecials')}
                    </span>
                  </>
                ) : (
                  <>
                    <Star
                      className="w-4 h-4 fill-[#FDE047] text-[#4A2E1B] shrink-0"
                      strokeWidth={2.2}
                    />
                    <span>
                      {obj.target.toLocaleString()} {t(lang, 'objScore')}
                    </span>
                  </>
                )}
              </span>
            ))}
          </div>
        </div>

        {/* Critter picker */}
        <div className="mt-3.5">
          <div className="text-xs font-extrabold text-[var(--cozy-ink-soft)]">
            {t(lang, 'preLevelChooseCritter')}
          </div>
          <div className="grid grid-cols-4 gap-2 mt-2">
            {CRITTERS.map((critter) => {
              const unlocked = save.critters[critter.id]?.unlocked ?? false;
              const isSelected = unlocked && selectedCritterId === critter.id;
              const isRecommended = recommendedId === critter.id;
              return (
                <button
                  key={critter.id}
                  type="button"
                  data-testid={`pre-critter-${critter.id}`}
                  disabled={!unlocked}
                  aria-pressed={isSelected}
                  aria-label={`${critter.name[lang]}${unlocked ? '' : ` · ${t(lang, 'lockedLabel')}`}`}
                  onClick={() => {
                    if (!unlocked) return;
                    soundEngine.playTap();
                    setSelectedCritterId(critter.id);
                  }}
                  className={`relative rounded-2xl border-[2.5px] px-1 pt-2 pb-1.5 flex flex-col items-center gap-0.5 transition-transform ${
                    isSelected
                      ? 'bg-[#FFF4CC] border-[var(--cozy-border)] shadow-[0_3px_0_var(--cozy-border)] ring-[3px] ring-[#FDE047]'
                      : unlocked
                        ? 'bg-[#FFFDF5] border-[var(--cozy-border)]/50 hover:bg-[#FFF4CC]/60 cursor-pointer'
                        : 'bg-[#FFFDF5] border-[var(--cozy-border)]/50 opacity-70 cursor-not-allowed'
                  }`}
                >
                  {isRecommended && (
                    <span className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap text-[8px] font-extrabold leading-none bg-[#4CAF50] text-[#FFFDF5] border-2 border-[var(--cozy-border)] rounded-full px-1.5 py-0.5">
                      {t(lang, 'preLevelRecommended')}
                    </span>
                  )}
                  {!unlocked && (
                    <span className="absolute top-1 right-1 z-10 w-5 h-5 rounded-full bg-[#FFF4CC] border-2 border-[var(--cozy-border)] flex items-center justify-center">
                      <Lock className="w-3 h-3 text-[#755038]" strokeWidth={2.8} />
                    </span>
                  )}
                  <CritterPuppet
                    id={critter.id}
                    reaction={isSelected ? 'happy' : 'idle'}
                    accessoryId={
                      critter.id === 'momo' && unlocked ? save.equippedAccessoryId : 'none'
                    }
                    size={48}
                    locked={!unlocked}
                    interactive={false}
                  />
                  <span className="text-[11px] font-extrabold leading-tight max-w-full truncate">
                    {critter.name[lang]}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] leading-snug text-[var(--cozy-ink-soft)]">
            <span className="font-extrabold text-[#E87A3E]">
              {selectedCritter.name[lang]} · {selectedCritter.skill.name[lang]}
            </span>{' '}
            — {selectedCritter.skill.description[lang]}
          </p>
        </div>

        {/* Pre-level boosters */}
        <div className="mt-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-extrabold text-[var(--cozy-ink-soft)]">
              {t(lang, 'preLevelBoostersTitle')}
            </span>
            <span className="text-[10px] font-bold text-[var(--cozy-ink-soft)] text-right">
              {t(lang, 'preLevelBoostersHint')}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-3">
            {BOOSTER_DEFS.map(({kind, nameKey, descKey, Icon}) => {
              const owned = inventory[kind];
              const hasOwned = owned > 0;
              const isSelected = selectedBoosters[kind];
              const cost = PRE_LEVEL_BOOSTER_COSTS[kind];
              const canAfford = save.dewCoins >= cost;
              return (
                <button
                  key={kind}
                  type="button"
                  data-testid={`pre-booster-${kind}`}
                  aria-pressed={isSelected}
                  disabled={!hasOwned && !canAfford}
                  onClick={() => handleToggleBooster(kind)}
                  className={`relative rounded-2xl border-[2.5px] px-2 py-2.5 flex flex-col items-center gap-1 text-center transition-transform ${
                    isSelected
                      ? 'bg-[#FDE047] text-[#4A2E1B] border-[var(--cozy-border)] shadow-[0_3px_0_var(--cozy-border)] ring-[3px] ring-[#4CAF50]'
                      : hasOwned
                        ? 'bg-[#FFFDF5] border-[var(--cozy-border)]/60 hover:bg-[#FFF4CC]/70 cursor-pointer'
                        : canAfford
                          ? 'bg-[#FFFDF5] border-[var(--cozy-border)]/60 hover:bg-[#FFF4CC]/70 cursor-pointer opacity-90'
                          : 'bg-[#FFFDF5] border-[var(--cozy-border)]/40 opacity-50 cursor-not-allowed'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-[#4CAF50] border-2 border-[var(--cozy-border)] text-[#FFFDF5] flex items-center justify-center">
                      <Check className="w-3 h-3" strokeWidth={3.2} />
                    </span>
                  )}
                  <span
                    className={`absolute -top-2 -right-2 min-w-[22px] h-[20px] px-1 rounded-full border-2 border-[var(--cozy-border)] font-mono-num text-[10px] font-extrabold flex items-center justify-center gap-0.5 leading-none ${
                      hasOwned ? 'bg-[#4CAF50] text-[#FFFDF5]' : 'bg-[#FFF4CC] text-[#4A2E1B]'
                    }`}
                  >
                    {hasOwned ? (
                      `×${owned}`
                    ) : (
                      <>
                        <Coins className="w-3 h-3 text-[#E87A3E]" strokeWidth={2.6} />
                        {cost}
                      </>
                    )}
                  </span>
                  <Icon className="w-6 h-6 text-[#E87A3E]" strokeWidth={2.4} />
                  <span className="font-display text-[13px] font-extrabold leading-tight">
                    {t(lang, nameKey)}
                  </span>
                  <span className="text-[9.5px] font-bold leading-tight opacity-75">
                    {hasOwned || isSelected ? t(lang, descKey) : t(lang, 'preLevelTapToBuy')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Play CTA */}
        <button
          type="button"
          data-testid="pre-level-play-btn"
          onClick={handlePlay}
          className="cozy-btn w-full min-h-[54px] mt-4 bg-[#E87A3E] hover:bg-[#D6692F] text-[#FFFDF5] font-display text-lg font-extrabold tracking-wide inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Play className="w-5 h-5 fill-current shrink-0" strokeWidth={2.5} />
          <span>
            {t(lang, 'preLevelPlayBtn')} · Level {String(level.id).padStart(2, '0')}
          </span>
        </button>
      </motion.div>
    </motion.div>
  );
};

