import React, {useEffect} from 'react';
import {Check, Coins, Gift, Sparkles, Star, X} from 'lucide-react';
import {motion} from 'motion/react';
import {t} from '../data/i18n';
import {BoosterType, PlayerSaveData} from '../types/game';
import {soundEngine} from '../utils/audio';
import {getTodayKey} from '../utils/storage';
import {CritterPuppet} from './CritterPuppet';

export interface LoginDayReward {
  day: number;
  coins: number;
  treats: number;
  booster?: BoosterType;
  exclusiveAccessory?: boolean;
}

export const LOGIN_STREAK_REWARDS: LoginDayReward[] = [
  {day: 1, coins: 40, treats: 2},
  {day: 2, coins: 60, treats: 2, booster: 'shuffle'},
  {day: 3, coins: 80, treats: 3},
  {day: 4, coins: 100, treats: 3, booster: 'paw'},
  {day: 5, coins: 120, treats: 4},
  {day: 6, coins: 150, treats: 4, booster: 'cross'},
  {day: 7, coins: 250, treats: 6, exclusiveAccessory: true},
];

interface LoginStreakModalProps {
  save: PlayerSaveData;
  onClaimToday: (origin?: {x: number; y: number}) => void;
  onClose: () => void;
}

export const LoginStreakModal: React.FC<LoginStreakModalProps> = ({
  save,
  onClaimToday,
  onClose,
}) => {
  const lang = save.language;
  const today = getTodayKey();
  const claimedDay = save.loginRewardClaimedDay;
  const canClaimToday =
    save.loginRewardLastClaimDate !== today && claimedDay < LOGIN_STREAK_REWARDS.length;
  const nextDay = Math.min(7, claimedDay + 1);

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
        className="w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] bg-[#FFF8E7] border-[3px] border-[#4A2E1B] text-[#4A2E1B] shadow-[0_6px_0_#4A2E1B] pb-safe"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-[#E8C59E] border-b-[3px] border-[#4A2E1B] px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold truncate">
              {t(lang, 'loginStreakTitle')}
            </h2>
            <p className="text-xs font-semibold text-[#4A2E1B]/80 mt-0.5 leading-snug">
              {t(lang, 'loginStreakSub')}
            </p>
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

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {LOGIN_STREAK_REWARDS.map((item) => {
              const isClaimed = item.day <= claimedDay;
              const isCurrent = canClaimToday && item.day === nextDay;
              const isDay7 = item.day === 7;

              return (
                <div
                  key={item.day}
                  className={`rounded-2xl border-[2.5px] border-[#4A2E1B] p-3 flex flex-col items-center text-center justify-between gap-1.5 ${
                    isDay7 ? 'col-span-2 bg-[#FFF4CC]' : 'bg-[#FFFDF5]'
                  } ${
                    isCurrent
                      ? 'ring-[3px] ring-[#E87A3E] shadow-[0_4px_0_#4A2E1B]'
                      : isClaimed
                        ? 'opacity-75 bg-[#E4F5E1]'
                        : ''
                  }`}
                >
                  <div className="flex items-center gap-1 text-xs font-bold">
                    <span>
                      {t(lang, 'dayLabel')} {item.day}
                    </span>
                    {isClaimed && <Check className="w-3.5 h-3.5 text-[#4CAF50]" strokeWidth={3} />}
                  </div>

                  {isDay7 ? (
                    <div className="flex items-center gap-2">
                      <CritterPuppet id="momo" accessoryId="star_glasses" size={56} />
                      <div className="text-left text-[11px] font-bold space-y-0.5">
                        <div className="inline-flex items-center gap-1 text-[#E87A3E]">
                          <Star className="w-3.5 h-3.5 fill-[#FDE047] text-[#4A2E1B]" />
                          <span>{t(lang, 'exclusiveStreakBadge')}</span>
                        </div>
                        <div className="font-mono-num flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-0.5">
                            <Coins className="w-3.5 h-3.5 text-[#E87A3E]" strokeWidth={2.5} />+{item.coins}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[#245A27]">
                            <Sparkles className="w-3.5 h-3.5 text-[#4CAF50]" strokeWidth={2.5} />+{item.treats}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-1.5 text-xs font-mono-num font-bold">
                        <Coins className="w-4 h-4 text-[#E87A3E]" strokeWidth={2.5} />
                        <span>+{item.coins}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] font-mono-num font-bold text-[#245A27]">
                        <Sparkles className="w-3.5 h-3.5 text-[#4CAF50]" strokeWidth={2.5} />
                        <span>+{item.treats}</span>
                        {item.booster && <span>· +1 Boost</span>}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {canClaimToday ? (
            <button
              type="button"
              onClick={(e) => {
                soundEngine.playVictory();
                onClaimToday({x: e.clientX, y: e.clientY});
              }}
              className="cozy-btn w-full min-h-[50px] bg-[#E87A3E] text-[#FFFDF5] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#D6692F] cursor-pointer"
            >
              <Gift className="w-5 h-5" strokeWidth={2.5} />
              <span>{t(lang, 'claimTodayBtn')}</span>
            </button>
          ) : (
            <div className="rounded-xl bg-[#E4F5E1] border-2 border-[#4A2E1B] px-4 py-3 text-center text-xs font-bold text-[#245A27]">
              {t(lang, 'alreadyClaimedToday')}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
