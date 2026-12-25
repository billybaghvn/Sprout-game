import React, {useEffect} from 'react';
import {Check, Coins, Sparkles, X} from 'lucide-react';
import {motion} from 'motion/react';
import {COZY_GOAL} from '../data/decorItems';
import {t} from '../data/i18n';
import {Language} from '../types/game';

export interface CozyMilestoneDef {
  points: number;
  coins: number;
  title: Record<Language, string>;
}

export const COZY_MILESTONES: CozyMilestoneDef[] = [
  {points: 50, coins: 40, title: {en: 'Warm Welcome'}},
  {points: 100, coins: 75, title: {en: 'Snug Nook'}},
  {points: 175, coins: 120, title: {en: 'Comfy Loft'}},
  {points: 250, coins: 180, title: {en: 'Dreamy Studio'}},
  {points: 300, coins: 300, title: {en: 'Master Cozy Loft'}},
];

interface CozyMilestonesModalProps {
  language: Language;
  cozyScore: number;
  claimedMilestones: number[];
  onClaim: (points: number, origin?: {x: number; y: number}) => void;
  onClose: () => void;
}

export const CozyMilestonesModal: React.FC<CozyMilestonesModalProps> = ({
  language,
  cozyScore,
  claimedMilestones,
  onClaim,
  onClose,
}) => {
  const pct = Math.min(100, Math.round((cozyScore / COZY_GOAL) * 100));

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
        className="w-full sm:max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] bg-[var(--cozy-modal-bg)] border-[3px] border-[var(--cozy-border)] text-[var(--cozy-ink)] shadow-[0_6px_0_var(--cozy-border)] pb-safe"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-[var(--cozy-modal-header)] border-b-[3px] border-[var(--cozy-border)] px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold text-[var(--cozy-ink)]">
              {t(language, 'cozyMilestonesTitle')}
            </h2>
            <p className="text-xs font-semibold text-[var(--cozy-ink-soft)] mt-0.5 leading-snug">
              {t(language, 'cozyMilestonesSub')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(language, 'closeBtn')}
            className="cozy-btn-sm min-h-[44px] min-w-[44px] flex items-center justify-center bg-[#FFFDF5] text-[#4A2E1B] hover:bg-[#FFF4CC] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" strokeWidth={2.6} />
          </button>
        </div>

        <div className="px-5 py-5 space-y-4">
          {/* Overall Cozy Meter */}
          <div className="rounded-2xl bg-[#FFFDF5] border-[2.5px] border-[#4A2E1B] p-3.5 shadow-[0_3px_0_#4A2E1B] space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 text-[#E87A3E]">
                <Sparkles className="w-4 h-4" strokeWidth={2.5} />
                {t(language, 'cozyLabel')}
              </span>
              <span className="font-mono-num text-[#4A2E1B]">
                {cozyScore} / {COZY_GOAL}
              </span>
            </div>
            <div className="h-3.5 w-full rounded-full bg-[#F5ECD3] border-2 border-[#4A2E1B] overflow-hidden">
              <div
                className="h-full w-full rounded-full bg-gradient-to-r from-[#FDE047] to-[#E87A3E] transition-transform duration-300 ease-out"
                style={{
                  transform: `translate3d(${pct - 100}%, 0, 0) translateZ(0)`,
                  willChange: 'transform',
                }}
              />
            </div>
          </div>

          {/* Milestones List */}
          <div className="space-y-2.5">
            {COZY_MILESTONES.map((m) => {
              const reached = cozyScore >= m.points;
              const claimed = claimedMilestones.includes(m.points);
              const canClaim = reached && !claimed;

              return (
                <div
                  key={m.points}
                  className={`rounded-2xl border-[2.5px] border-[#4A2E1B] p-3.5 shadow-[0_3px_0_#4A2E1B] flex items-center justify-between gap-3 ${
                    claimed
                      ? 'bg-[#E4F5E1]'
                      : canClaim
                        ? 'bg-[#FFF4CC]'
                        : 'bg-[#FFFDF5]'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-mono-num text-xs font-extrabold px-2 py-0.5 rounded-lg bg-[#FFF8E7] border-2 border-[#4A2E1B] text-[#E87A3E] shrink-0">
                        {m.points} Cozy
                      </span>
                      <span className="text-sm font-bold text-[#4A2E1B] leading-tight">
                        {m.title[language]}
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-1 text-xs font-mono-num font-bold text-[#755038]">
                      <Coins className="w-3.5 h-3.5 text-[#E87A3E]" strokeWidth={2.5} />
                      <span>
                        +{m.coins} {t(language, 'dewCoins')}
                      </span>
                    </div>
                  </div>

                  {claimed ? (
                    <span className="min-h-[38px] px-3 rounded-xl bg-[#FFFDF5] text-[#245A27] border-2 border-[#4A2E1B] text-xs font-bold inline-flex items-center gap-1 shrink-0">
                      <Check className="w-3.5 h-3.5" strokeWidth={2.8} />
                      <span>{t(language, 'cozyClaimedLabel')}</span>
                    </span>
                  ) : canClaim ? (
                    <button
                      type="button"
                      onClick={(e) => onClaim(m.points, {x: e.clientX, y: e.clientY})}
                      className="cozy-btn-sm min-h-[40px] px-3.5 bg-[#E87A3E] text-[#FFFDF5] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#D6692F] cursor-pointer shrink-0"
                    >
                      <Coins className="w-3.5 h-3.5" strokeWidth={2.5} />
                      <span>
                        {t(language, 'cozyClaimBtn')} +{m.coins}
                      </span>
                    </button>
                  ) : (
                    <span className="min-h-[38px] px-3 rounded-xl bg-[#F5ECD3] text-[#755038] border-2 border-[#4A2E1B]/40 text-xs font-bold inline-flex items-center shrink-0">
                      {t(language, 'cozyLockedLabel')}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
