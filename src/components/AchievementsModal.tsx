import React, {useEffect} from 'react';
import {Check, Coins, Flame, Gift, Sparkles, Trophy, X} from 'lucide-react';
import {motion} from 'motion/react';
import {t} from '../data/i18n';
import {ACHIEVEMENTS} from '../data/shopAndAchievements';
import {AchievementId, PlayerSaveData} from '../types/game';

interface AchievementsModalProps {
  save: PlayerSaveData;
  onClaim: (id: AchievementId, origin?: {x: number; y: number}) => void;
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  save,
  onClaim,
  onClose,
}) => {
  const lang = save.language;
  const completedCount = ACHIEVEMENTS.filter((a) => a.getProgress(save) >= a.target).length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-[rgba(45,28,16,0.55)] sm:p-4"
    >
      <motion.div
        initial={{opacity: 0, y: 20}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
        className="w-full sm:max-w-xl max-h-[90dvh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] bg-[#FFF8E7] border-[3px] border-[#4A2E1B] text-[#4A2E1B] shadow-[0_6px_0_#4A2E1B] pb-safe"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-[#E8C59E] border-b-[3px] border-[#4A2E1B] px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#4A2E1B] shrink-0" strokeWidth={2.5} />
              <h2 className="font-display text-xl font-bold truncate text-[#4A2E1B]">
                {t(lang, 'achievementsTitle')}
              </h2>
            </div>
            <p className="text-xs font-semibold text-[#4A2E1B]/80 mt-0.5">{t(lang, 'achievementsSubtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'closeBtn')}
            className="cozy-btn-sm min-h-[44px] min-w-[44px] flex items-center justify-center bg-[#FFFDF5] text-[#4A2E1B] hover:bg-[#FFF4CC] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" strokeWidth={2.6} />
          </button>
        </div>

        {/* Summary Strip */}
        <div className="px-6 pt-4 pb-1 flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-[#4A2E1B]">
          <span className="font-mono-num px-3 py-1.5 rounded-xl bg-[#FFF4CC] border-2 border-[#4A2E1B]">
            {t(lang, 'unlockedCountLabel')}: {completedCount}/{ACHIEVEMENTS.length}
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono-num px-3 py-1.5 rounded-xl bg-[#FDE8E1] border-2 border-[#4A2E1B] text-[#4A2E1B]">
            <Flame className="w-4 h-4 text-[#E87A3E] shrink-0" strokeWidth={2.5} />
            {save.loginStreak} {t(lang, 'streakDays')}
          </span>
        </div>

        {/* Achievements List */}
        <div className="px-6 py-4 space-y-3">
          {ACHIEVEMENTS.map((ach) => {
            const current = ach.getProgress(save);
            const reached = current >= ach.target;
            const claimed = save.claimedAchievements.includes(ach.id);
            const pct = Math.min(100, Math.round((current / ach.target) * 100));

            return (
              <div
                key={ach.id}
                className="rounded-2xl bg-[#FFFDF5] border-[2.5px] border-[#4A2E1B] p-3.5 shadow-[0_3px_0_#4A2E1B] flex items-center justify-between gap-4"
              >
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#4A2E1B] truncate">
                      {ach.title[lang]}
                    </h3>
                    <span className="font-mono-num text-xs font-bold text-[#755038] shrink-0">
                      {Math.min(current, ach.target)}/{ach.target}
                    </span>
                  </div>
                  <p className="text-xs text-[#755038] leading-snug">
                    {ach.description[lang]}
                  </p>
                  <div className="h-2.5 w-full rounded-full bg-[#F5ECD3] border-2 border-[#4A2E1B] overflow-hidden">
                    <div
                      className={`h-full w-full rounded-full transition-transform duration-300 ease-out ${
                        reached ? 'bg-[#E87A3E]' : 'bg-[#4CAF50]'
                      }`}
                      style={{
                        transform: `translate3d(${pct - 100}%, 0, 0) translateZ(0)`,
                        willChange: 'transform',
                      }}
                    />
                  </div>
                  <div className="flex items-center gap-3 text-xs font-mono-num font-bold pt-0.5">
                    <span className="inline-flex items-center gap-1 text-[#B9621C]">
                      <Coins className="w-3.5 h-3.5" strokeWidth={2.5} />+{ach.rewardCoins}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#2E7D32]">
                      <Sparkles className="w-3.5 h-3.5" strokeWidth={2.5} />+{ach.rewardTreats}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!reached || claimed}
                  onClick={(e) => onClaim(ach.id, {x: e.clientX, y: e.clientY})}
                  className={`min-h-[44px] px-4 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    claimed
                      ? 'rounded-xl bg-[#E4F5E1] text-[#2B6B2E] border-2 border-[#4A2E1B] cursor-default'
                      : reached
                        ? 'cozy-btn-sm bg-[#E87A3E] text-[#FFFDF5] hover:bg-[#D6692F] cursor-pointer'
                        : 'rounded-xl bg-[#F5ECD3] text-[#755038] border-2 border-[#4A2E1B]/45 cursor-not-allowed'
                  }`}
                >
                  {claimed ? (
                    <>
                      <Check className="w-4 h-4" strokeWidth={2.8} />
                      <span>{t(lang, 'claimed')}</span>
                    </>
                  ) : (
                    <>
                      <Gift className="w-4 h-4" strokeWidth={2.5} />
                      <span>{t(lang, 'claimReward')}</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};
