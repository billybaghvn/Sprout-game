import React, {useEffect, useState} from 'react';
import {Coins, Gift, Sparkles, X} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {getCritterById} from '../data/creatures';
import {t} from '../data/i18n';
import {BoosterType, CritterId, PlayerSaveData} from '../types/game';
import {soundEngine} from '../utils/audio';
import {CritterPuppet} from './CritterPuppet';

export interface ChestRewardResult {
  success: boolean;
  coins?: number;
  treats?: number;
  booster?: BoosterType;
  unlockedCritterId?: CritterId;
}

interface ChestModalProps {
  save: PlayerSaveData;
  onOpenChest: (useFree: boolean) => ChestRewardResult;
  onTriggerRewardBurst: (x: number, y: number, kind: 'coins' | 'treats' | 'mixed') => void;
  onClose: () => void;
}

const ChestSvg: React.FC<{isOpen: boolean; isShaking: boolean}> = ({isOpen, isShaking}) => (
  <motion.svg
    viewBox="0 0 140 120"
    className="w-36 h-32 overflow-visible"
    animate={
      isShaking
        ? {
            rotate: [0, -10, 10, -12, 12, -6, 6, 0],
            scale: [1, 1.06, 0.96, 1.1, 0.96, 1.12, 1],
          }
        : isOpen
          ? {scale: [1, 1.12, 1], y: [0, -6, 0]}
          : {y: [0, -4, 0]}
    }
    transition={
      isShaking
        ? {duration: 0.85, ease: 'easeInOut'}
        : isOpen
          ? {duration: 0.4}
          : {duration: 2.2, repeat: Infinity, ease: 'easeInOut'}
    }
    aria-hidden="true"
  >
    {/* Ground shadow */}
    <ellipse cx="70" cy="112" rx="48" ry="8" fill="#4A2E1B" opacity="0.2" />
    {/* Chest Base */}
    <rect
      x="22"
      y="54"
      width="96"
      height="54"
      rx="12"
      fill="#C87D4B"
      stroke="#4A2E1B"
      strokeWidth="4.5"
    />
    <rect x="28" y="62" width="84" height="10" rx="4" fill="#9E5B30" />
    {/* Chest Lid */}
    <motion.g
      animate={isOpen ? {y: -20, rotate: -14} : {y: 0, rotate: 0}}
      style={{originX: '24px', originY: '54px'}}
    >
      <path
        d="M18 54 C18 28 36 18 70 18 C104 18 122 28 122 54 Z"
        fill="#E89B54"
        stroke="#4A2E1B"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <rect
        x="36"
        y="20"
        width="12"
        height="34"
        fill="#FDE047"
        stroke="#4A2E1B"
        strokeWidth="3"
      />
      <rect
        x="92"
        y="20"
        width="12"
        height="34"
        fill="#FDE047"
        stroke="#4A2E1B"
        strokeWidth="3"
      />
    </motion.g>
    {/* Acorn Lock Emblem */}
    <circle cx="70" cy="60" r="13" fill="#FDE047" stroke="#4A2E1B" strokeWidth="3.8" />
    <circle cx="70" cy="60" r="5" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="2.2" />
  </motion.svg>
);

export const ChestModal: React.FC<ChestModalProps> = ({
  save,
  onOpenChest,
  onTriggerRewardBurst,
  onClose,
}) => {
  const lang = save.language;
  const [phase, setPhase] = useState<'idle' | 'shaking' | 'opened'>('idle');
  const [reward, setReward] = useState<ChestRewardResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const freeCount = save.chestsReady;
  const progressMod = save.winsSinceLastChest % 5;

  const triggerOpen = (useFree: boolean, e: React.MouseEvent) => {
    if (phase === 'shaking') return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const res = onOpenChest(useFree);
    if (!res.success) {
      soundEngine.playInvalidSwap();
      setErrorMsg(t(lang, 'notEnoughCoins'));
      window.setTimeout(() => setErrorMsg(null), 2200);
      return;
    }

    setErrorMsg(null);
    setReward(res);
    setPhase('shaking');
    soundEngine.playTap();
    window.setTimeout(() => soundEngine.playTap(), 280);
    window.setTimeout(() => soundEngine.playTap(), 560);

    window.setTimeout(() => {
      setPhase('opened');
      soundEngine.playRainbowBurst();
      soundEngine.playCoinGain();
      onTriggerRewardBurst(rect.left + rect.width / 2, rect.top, 'mixed');
    }, 860);
  };

  const boosterName = (b: BoosterType) => {
    if (b === 'paw') return t(lang, 'boosterPaw');
    if (b === 'cross') return t(lang, 'boosterCross');
    return t(lang, 'boosterShuffle');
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
        className="w-full sm:max-w-md rounded-t-[24px] sm:rounded-[24px] bg-[#FFF8E7] border-[3px] border-[#4A2E1B] text-[#4A2E1B] shadow-[0_6px_0_#4A2E1B] overflow-hidden pb-safe"
      >
        <div className="flex items-center justify-between gap-3 bg-[#E8C59E] border-b-[3px] border-[#4A2E1B] px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold truncate">{t(lang, 'acornChestTitle')}</h2>
            <p className="text-xs font-semibold text-[#4A2E1B]/80 mt-0.5 leading-snug">
              {t(lang, 'acornChestSub')}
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

        <div className="p-6 flex flex-col items-center text-center space-y-5 relative">
          {/* Starburst Flash when opened */}
          <AnimatePresence>
            {phase === 'opened' && (
              <motion.div
                initial={{scale: 0.2, opacity: 1}}
                animate={{scale: 2.2, opacity: 0}}
                transition={{duration: 0.55, ease: 'easeOut'}}
                style={{willChange: 'transform, opacity', transform: 'translateZ(0)'}}
                className="absolute top-16 w-36 h-36 rounded-full bg-[#FDE047]/65 border-4 border-[#4A2E1B] pointer-events-none"
              />
            )}
          </AnimatePresence>

          <ChestSvg isOpen={phase === 'opened'} isShaking={phase === 'shaking'} />

          {/* Progress bar toward next free chest */}
          <div className="w-full max-w-xs space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[#755038]">{t(lang, 'chestProgressLabel')}</span>
              <span className="font-mono-num text-[#E87A3E]">{progressMod}/5</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#F5ECD3] border-2 border-[#4A2E1B] overflow-hidden">
              <div
                className="h-full w-full bg-[#4CAF50] rounded-full transition-transform duration-300 ease-out"
                style={{
                  transform: `translate3d(${(progressMod / 5) * 100 - 100}%, 0, 0) translateZ(0)`,
                  willChange: 'transform',
                }}
              />
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-[#FDE8E1] border-2 border-[#4A2E1B] px-3 py-2 text-xs font-bold text-[#9A2E20]">
              {errorMsg}
            </div>
          )}

          {/* Reward Reveal Card */}
          {phase === 'opened' && reward && (
            <motion.div
              initial={{scale: 0.7, opacity: 0, y: 12}}
              animate={{scale: 1, opacity: 1, y: 0}}
              className="w-full rounded-2xl bg-[#FFFDF5] border-[2.5px] border-[#4A2E1B] shadow-[0_4px_0_#4A2E1B] p-4 space-y-3"
            >
              <p className="text-xs font-bold text-[#E87A3E]">{t(lang, 'chestRewardTitle')}</p>
              {reward.unlockedCritterId && (
                <div className="flex flex-col items-center gap-1">
                  <CritterPuppet id={reward.unlockedCritterId} reaction="superDance" size={84} />
                  <span className="font-display text-base font-bold text-[#4CAF50]">
                    {getCritterById(reward.unlockedCritterId).name[lang]}!
                  </span>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-mono-num font-bold">
                {reward.coins && reward.coins > 0 && (
                  <span className="inline-flex items-center gap-1 bg-[#FFF4CC] border-2 border-[#4A2E1B] rounded-xl px-3 py-1.5">
                    <Coins className="w-4 h-4 text-[#E87A3E]" strokeWidth={2.5} />+{reward.coins}
                  </span>
                )}
                {reward.treats && reward.treats > 0 && (
                  <span className="inline-flex items-center gap-1 bg-[#E4F5E1] border-2 border-[#4A2E1B] rounded-xl px-3 py-1.5 text-[#245A27]">
                    <Sparkles className="w-4 h-4 text-[#4CAF50]" strokeWidth={2.5} />+{reward.treats}
                  </span>
                )}
                {reward.booster && (
                  <span className="inline-flex items-center gap-1 bg-[#FDE8E1] border-2 border-[#4A2E1B] rounded-xl px-3 py-1.5 font-sans">
                    <Gift className="w-4 h-4 text-[#E87A3E]" strokeWidth={2.5} />+1 {boosterName(reward.booster)}
                  </span>
                )}
              </div>
            </motion.div>
          )}

          {/* Action Buttons */}
          <div className="w-full space-y-2.5">
            {freeCount > 0 && (
              <button
                type="button"
                disabled={phase === 'shaking'}
                onClick={(e) => triggerOpen(true, e)}
                className="cozy-btn w-full min-h-[50px] bg-[#4CAF50] text-[#FFFDF5] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#3F9A43] cursor-pointer disabled:opacity-60"
              >
                <Gift className="w-5 h-5" strokeWidth={2.5} />
                <span>
                  {t(lang, 'openFreeChestBtn')} ({freeCount})
                </span>
              </button>
            )}

            <button
              type="button"
              disabled={phase === 'shaking'}
              onClick={(e) => triggerOpen(false, e)}
              className="cozy-btn w-full min-h-[48px] bg-[#E87A3E] text-[#FFFDF5] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#D6692F] cursor-pointer disabled:opacity-60"
            >
              <Coins className="w-4 h-4" strokeWidth={2.5} />
              <span>{t(lang, 'openPaidChestBtn')}</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
