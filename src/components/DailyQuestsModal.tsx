import React, {useEffect} from 'react';
import {Calendar, Check, Gift, Trophy, X} from 'lucide-react';
import {motion} from 'motion/react';
import {GEM_NAMES, t} from '../data/i18n';
import {DailyQuest, Language} from '../types/game';

interface DailyQuestsModalProps {
  language: Language;
  quests: DailyQuest[];
  onClaim: (questId: string, origin?: {x: number; y: number}) => void;
  onOpenLoginStreak?: () => void;
  onOpenAchievements?: () => void;
  onClose: () => void;
}

export const DailyQuestsModal: React.FC<DailyQuestsModalProps> = ({
  language,
  quests,
  onClaim,
  onOpenLoginStreak,
  onOpenAchievements,
  onClose,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const describeQuest = (q: DailyQuest) => {
    if (q.type === 'matchGems' && q.gem) {
      return `${t(language, 'questMatchGems')} · ${GEM_NAMES[q.gem][language]}`;
    }
    if (q.type === 'triggerSpecials') return t(language, 'questTriggerSpecials');
    if (q.type === 'careCritter') return t(language, 'questCareCritter');
    return t(language, 'questWinLevels');
  };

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
        className="w-full sm:max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] bg-[#FFF8E7] border-[3px] border-[#4A2E1B] text-[#4A2E1B] shadow-[0_6px_0_#4A2E1B] pb-safe"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-[#E8C59E] border-b-[3px] border-[#4A2E1B] px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#4A2E1B]">{t(language, 'questsTitle')}</h2>
            <p className="text-xs font-semibold text-[#4A2E1B]/80 mt-0.5">{t(language, 'questsSubtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(language, 'closeBtn')}
            className="cozy-btn-sm min-h-[44px] min-w-[44px] flex items-center justify-center bg-[#FFFDF5] text-[#4A2E1B] hover:bg-[#FFF4CC] cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={2.6} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-3">
          {quests.map((q) => {
            const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
            const canClaim = !q.claimed && q.progress >= q.target;

            return (
              <div
                key={q.id}
                className="rounded-2xl bg-[#FFFDF5] border-[2.5px] border-[#4A2E1B] p-3.5 shadow-[0_3px_0_#4A2E1B] flex items-center justify-between gap-4"
              >
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-bold text-[#4A2E1B] truncate">
                      {describeQuest(q)}
                    </p>
                    <span className="font-mono-num text-xs font-bold text-[#755038] shrink-0">
                      {Math.min(q.progress, q.target)}/{q.target}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#F5ECD3] border-2 border-[#4A2E1B] overflow-hidden">
                    <div
                      className="h-full w-full rounded-full bg-[#4CAF50] transition-transform duration-300 ease-out"
                      style={{
                        transform: `translate3d(${pct - 100}%, 0, 0) translateZ(0)`,
                        willChange: 'transform',
                      }}
                    />
                  </div>
                  <p className="text-xs text-[#E87A3E] font-bold font-mono-num">
                    +{q.rewardTreats} {t(language, 'treatsCount')} · +{q.rewardCoins} {t(language, 'dewCoins')}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!canClaim}
                  onClick={(e) => onClaim(q.id, {x: e.clientX, y: e.clientY})}
                  className={`min-h-[44px] px-4 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    q.claimed
                      ? 'rounded-xl bg-[#E4F5E1] text-[#2B6B2E] border-2 border-[#4A2E1B] cursor-default'
                      : canClaim
                        ? 'cozy-btn-sm bg-[#E87A3E] text-[#FFFDF5] hover:bg-[#D6692F] cursor-pointer'
                        : 'rounded-xl bg-[#F5ECD3] text-[#755038] border-2 border-[#4A2E1B]/45 cursor-not-allowed'
                  }`}
                >
                  {q.claimed ? (
                    <>
                      <Check className="w-4 h-4" strokeWidth={2.8} />
                      <span>{t(language, 'claimed')}</span>
                    </>
                  ) : (
                    <>
                      <Gift className="w-4 h-4" strokeWidth={2.5} />
                      <span>{t(language, 'claimReward')}</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}

          {(onOpenLoginStreak || onOpenAchievements) && (
            <div className="pt-2 grid grid-cols-2 gap-2.5">
              {onOpenLoginStreak && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenLoginStreak();
                  }}
                  className="cozy-btn-sm min-h-[42px] px-3 bg-[#FFF4CC] hover:bg-[#FCE9A6] text-xs font-bold text-[#4A2E1B] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Calendar className="w-4 h-4 text-[#E87A3E]" strokeWidth={2.5} />
                  <span className="truncate">{t(language, 'loginStreakTitle')}</span>
                </button>
              )}
              {onOpenAchievements && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAchievements();
                  }}
                  className="cozy-btn-sm min-h-[42px] px-3 bg-[#E4F5E1] hover:bg-[#D1EDD0] text-xs font-bold text-[#4A2E1B] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trophy className="w-4 h-4 text-[#E87A3E]" strokeWidth={2.5} />
                  <span className="truncate">{t(language, 'achievements')}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
